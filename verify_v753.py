# -*- coding: utf-8 -*-
"""v751 검수 — ① 상태 규칙(RK3D.resolve) ② 열 가지 클립이 실제로 그려지는지 ③ 대문 자동 전환 ④ 콘솔 오류."""
import sys, json
sys.path.insert(0, '.')
from _pw import launch
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:8899/index.html'
OUT = 'shots/v753'

RULES = """() => {
  var R = RK3D.resolve, out = {};
  var pin = function(k, on) { document.body.classList.toggle('rk-karaoke', k === 'karaoke' ? on : false); };
  var s = document.getElementById('rkr-state') || (function(){ var d=document.createElement('div'); d.id='rkr-state'; document.body.appendChild(d); return d; })();

  var v = document.getElementById('rk-vs');
  v.setAttribute('data-st', 'idle'); v.removeAttribute('data-rk-mood');
  s.classList.remove('on'); document.body.classList.remove('rk-karaoke');
  out.idle = R('idle', '');
  out.think = R('think', '');
  out.answer = R('answer', '');
  out.answer_happy = R('answer', 'happy');
  v.setAttribute('data-rk-mood', 'sad'); out.sad = R('idle', '');
  v.setAttribute('data-rk-mood', 'empathy'); out.empathy = R('idle', '');
  v.setAttribute('data-rk-mood', 'joy'); out.joy = R('idle', '');
  v.setAttribute('data-rk-mood', 'hear'); out.hear = R('idle', '');
  v.removeAttribute('data-rk-mood');
  document.body.classList.add('rk-karaoke'); out.karaoke = R('idle', '');
  document.body.classList.remove('rk-karaoke');
  s.classList.add('on'); out.music = R('idle', '');
  s.classList.remove('on');
  return out;
}"""

READ = """() => {
  var v = document.getElementById('rk-vs'); var a = []; var g = [];
  if (v) v.querySelectorAll('video.vs-hero-3d').forEach(function (x) {
    if (x.classList.contains('on')) a.push((x.getAttribute('src') || '').split('/').pop().split('?')[0].replace('rekki-3d-', '').replace('.webm', ''));
  });
  document.querySelectorAll('#rk-gate .gt-rk-box video.rk3dv').forEach(function (x) {
    if (x.classList.contains('is-on')) g.push((x.getAttribute('src') || '').split('/').pop().split('?')[0].replace('rekki-3d-', '').replace('.webm', ''));
  });
  return {room: a, gate: g};
}"""


def main():
    errs = []
    fails = []
    with sync_playwright() as p:
        b = launch(p)
        ctx = b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True,
                            user_agent='Mozilla/5.0 (Linux; Android 13; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        pg = ctx.new_page()
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.goto(URL, wait_until='load')
        pg.wait_for_timeout(6000)
        # 허용 안내 창이 뜨면 닫는다(레키 그림이 가리지 않게)
        for t in ['나중에 할게요', '닫기', '확인']:
            try:
                b0 = pg.get_by_text(t, exact=True).first
                if b0 and b0.is_visible():
                    b0.click(timeout=1500)
                    pg.wait_for_timeout(600)
            except Exception:
                pass
        print('BOOT', json.dumps(pg.evaluate("""() => ({alpha: RK3D.state().alpha, clips: RK3D.clips.length,
            rk: !!window.rkRekki3D, gateVids: document.querySelectorAll('#rk-gate .gt-rk-box video.rk3dv').length})"""), ensure_ascii=False))
        pg.screenshot(path=OUT + '/01_gate.png')

        rules = pg.evaluate(RULES)
        exp = {'idle': 'idle-listen', 'think': 'thinking', 'answer': 'speaking', 'answer_happy': 'happy',
               'sad': 'sad', 'empathy': 'empathy', 'joy': 'happy', 'hear': 'perk-up',
               'karaoke': 'karaoke', 'music': 'music'}
        for k, want in exp.items():
            got = rules.get(k)
            ok = got == want
            print(('PASS' if ok else 'FAIL'), 'rule', k, '=>', got, '(want', want + ')')
            if not ok:
                fails.append(k)

        # 상담방 열고 클립 하나씩 그려 확인
        pg.evaluate("() => { try { rkVsOpen && rkVsOpen(); } catch(e){} }")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=OUT + '/02_room_auto.png')
        for key in ['idle-listen', 'perk-up', 'thinking', 'speaking', 'happy', 'empathy', 'sad', 'idle-low']:
            pg.evaluate("(k) => { RK3D.clear(); RK3D.flash('room', k, 120000); }", key)
            pg.wait_for_timeout(900)
            got = pg.evaluate(READ)
            ok = key in got['room']
            print(('PASS' if ok else 'FAIL'), 'clip', key, '=>', got['room'])
            if not ok:
                fails.append('clip:' + key)
            pg.screenshot(path=OUT + '/10_room_%s.png' % key)

        # 대문 자동 전환 — 음악 → 노래방 → 시무룩
        pg.evaluate("() => { var v=document.getElementById('rk-vs'); if(v) v.hidden=true; }")
        pg.wait_for_timeout(900)
        for name, js, want in [
            ('gate_music', "() => { var s=document.getElementById('rkr-state'); s.classList.add('on'); }", 'music'),
            ('gate_karaoke', "() => { document.getElementById('rkr-state').classList.remove('on'); document.body.classList.add('rk-karaoke'); }", 'karaoke'),
            ('gate_idle', "() => { document.body.classList.remove('rk-karaoke'); document.getElementById('rkr-state').classList.remove('on'); }", 'idle-listen'),
            ('gate_idle_low', "() => {}", 'idle-low'),
        ]:
            pg.evaluate(js)
            pg.wait_for_timeout(1600 if name != 'gate_idle_low' else 14000)
            got = pg.evaluate(READ)
            ok = want in got['gate']
            print(('PASS' if ok else 'FAIL'), name, '=>', got['gate'], 'want', want)
            if not ok:
                fails.append(name)
            pg.screenshot(path=OUT + '/20_%s.png' % name)

        play = pg.evaluate("""() => { var out=[];
            document.querySelectorAll('#rk-gate .gt-rk-box video.rk3dv').forEach(function(x){
              if (x.classList.contains('is-on')) out.push({k:(x.getAttribute('src')||'').split('/').pop(), paused:x.paused,
                t:+x.currentTime.toFixed(2), rs:x.readyState, w:x.videoWidth, h:x.videoHeight}); });
            return out; }""")
        print('GATE PLAYING', json.dumps(play, ensure_ascii=False))
        print('ERRORS', json.dumps(errs[:10], ensure_ascii=False), 'count', len(errs))
        print('FAILS', json.dumps(fails, ensure_ascii=False))
        ctx.close(); b.close()


if __name__ == '__main__':
    main()
