# -*- coding: utf-8 -*-
"""verify_v921.py — v921 (77번 드라이브 모드 · 하이 레키 호출어 · 163번 호출어 미니팝업 · 164번 말로 직행) 로컬 검증
   규격: 412×915 · 360×700 · 1280×720 · 1920×1080 (+ 안전 폴백 412 · 호출어 FakeSR 412)
   미리보기 PNG: /workspace/shots/v921_preview/
   사용: python3 verify_v921.py [worktree]
"""
import os, sys, json, time, re, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v921_work/tmp')
os.makedirs('/workspace/tmp/v921_work/tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v921-drive77'
OUT = '/workspace/shots/v921_preview'
os.makedirs(OUT, exist_ok=True)
RESULT_JSON = os.path.join(HERE, 'verify_result_v921.json')

FEEDBACK_LINE = '아, 그건 개선 사항에 반영해서 진행할 수 있도록 도와드릴게요!'
GUIDE0 = '«하이 레키»라고 말하면 레키가 대답해요.'
GUIDE1 = '출동접수는 버튼 한 번이면 돼요.'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True
    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=921verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if '/api/dispatch/list' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'count': 0}))
    if '/api/cctv' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'total': 0}))
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '',
                                          'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False},
                                         ensure_ascii=False))


INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.setItem('rk_admin_key_v1','4984');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
        "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")

FAKE_SR = r"""
try{
  window.__srList=[];
  function FakeSR(){ this.lang=''; this.continuous=false; this.interimResults=false; this.maxAlternatives=1; this.started=false; this.stopped=false; window.__srList.push(this); }
  FakeSR.prototype.start=function(){ this.started=true; window.__srStarted=(window.__srStarted||0)+1; };
  FakeSR.prototype.stop=function(){ this.stopped=true; window.__srStopped=(window.__srStopped||0)+1; };
  FakeSR.prototype.abort=function(){ this.stopped=true; };
  window.SpeechRecognition=FakeSR; window.webkitSpeechRecognition=FakeSR;
  window.__fireSR=function(text, isFinal){
    var inst=window.__srList[window.__srList.length-1]; if(!inst||typeof inst.onresult!=='function') return false;
    var alt={transcript:text, confidence:0.9}; var row=[alt]; row.isFinal=(isFinal!==false);
    inst.onresult({resultIndex:0, results:[row]}); return true;
  };
  window.__vib=[];
  try{ var __ov=navigator.vibrate?navigator.vibrate.bind(navigator):null; navigator.vibrate=function(p){ window.__vib.push(p); try{ return __ov?__ov(p):true; }catch(e){ return false; } }; }catch(e){}
  window.__wlReq=0; window.__wlRel=0; window.__wlType='';
  var fakeSent={ released:false, addEventListener:function(n,f){ this['_'+n]=f; }, release:function(){ window.__wlRel++; fakeSent.released=true; if(fakeSent._release){ try{ fakeSent._release(); }catch(e){} } return Promise.resolve(); } };
  Object.defineProperty(navigator,'wakeLock',{ configurable:true, get:function(){ return { request:function(type){ window.__wlReq++; window.__wlType=type; return Promise.resolve(fakeSent); } }; } });
}catch(e){}
"""

FALLBACK_OFF = r"""
try{ Object.defineProperty(navigator,'wakeLock',{ configurable:true, get:function(){ return undefined; } }); }catch(e){}
try{ Object.defineProperty(navigator,'mediaSession',{ configurable:true, get:function(){ return undefined; } }); }catch(e){}
try{ window.SpeechRecognition=undefined; window.webkitSpeechRecognition=undefined; }catch(e){}
"""

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:480]), flush=True)
    return ok


def newpage(ctx, errs):
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV921 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1400)
    return pg


def mk(br, w, h, admin=True, extra=''):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3345, 'longitude': 126.8634},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT + "\n" + extra)
    ctx.route('**/*', handle)
    errs = []
    pg = newpage(ctx, errs)
    return ctx, pg, errs


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(p)
    return p


def st(pg, expr="window.__rkV921.status()"):
    return pg.evaluate("()=>" + expr)


HELP = r"""
window.__v921h = {
  vis: function(el){ if(!el) return false; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && r.width>1 && r.height>1; },
  rect: function(el){ var r=el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; },
  btns: function(root){ var out=[], list=root.querySelectorAll('button, a'); for(var i=0;i<list.length;i++){ var b=list[i]; if(!this.vis(b)) continue; var q=this.rect(b); q.id=b.id||''; q.t=(b.textContent||'').replace(/\s+/g,' ').trim().slice(0,20); out.push(q); } return out; },
  overlap: function(a,b){ var ox=Math.min(a.r,b.r)-Math.max(a.x,b.x), oy=Math.min(a.b,b.b)-Math.max(a.y,b.y); return (ox>1 && oy>1) ? Math.round(ox*oy) : 0; },
  anyOverlap: function(list){ var out=[]; for(var i=0;i<list.length;i++) for(var j=i+1;j<list.length;j++){ var ov=this.overlap(list[i],list[j]); if(ov>0) out.push([list[i].id||list[i].t, list[j].id||list[j].t, ov]); } return out; }
};
"""


def add_help(pg):
    pg.evaluate(HELP)


def hud_geo(pg):
    return pg.evaluate(r"""()=>{ const app=document.getElementById('rkV921App'); const r=app.getBoundingClientRect();
      const b=window.__v921h.btns(app);
      return {open: !app.hidden && app.classList.contains('is-on'), w:Math.round(r.width), h:Math.round(r.height),
        sw: document.documentElement.scrollWidth, asw: app.scrollWidth, vw: innerWidth, vh: innerHeight, btns: b, overlap: window.__v921h.anyOverlap(b)}; }""")


def go_back(pg, wait=850):
    pg.go_back()
    pg.wait_for_timeout(wait)


def reset_home(pg):
    pg.evaluate("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(700)


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 드라이브 HUD · WakeLock · MediaSession · 말하기 · LIFO · 미리보기 01
# ══════════════════════════════════════════════════════════════════════════════
def run_a_412(br):
    print('\n== A. 412×915 드라이브 모드 ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        add_help(pg)
        s0 = st(pg)
        check(P + '모듈 로드 __rkV921 ver 921 · handleUserText 훅 설치', s0['ver'] == '921' and s0['hooked'] is True, (s0['ver'], s0['hooked']))
        # ── 홈 1탭 진입 알약
        ent = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921HomeBtn'); const a=document.getElementById('rk914HomeAll'); const s=document.getElementById('rk860xSndBtn');
            const rb=window.__v921h.rect(b), ra=window.__v921h.rect(a), rs=s?window.__v921h.rect(s):null;
            return {on: b.classList.contains('is-on'), vis: window.__v921h.vis(b), txt:(b.textContent||'').replace(/\s+/g,' ').trim(), r:rb, ra:ra, rs:rs,
              ovAll: window.__v921h.overlap(rb, ra), ovSnd: rs?window.__v921h.overlap(rb, rs):0, inVp: rb.x>=0 && rb.r<=innerWidth && rb.y>=0 && rb.b<=innerHeight}; }""")
        check(P + '홈 «🚗 드라이브» 알약 1탭 진입 보임(412 화면 안)', ent['on'] and ent['vis'] and '드라이브' in ent['txt'] and ent['inVp'] and ent['r']['h'] >= 28, ent)
        check(P + '홈 알약이 «≡ 전체»·«🔔톡» 칩과 겹침 0', ent['ovAll'] == 0 and ent['ovSnd'] == 0, ent)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        s1 = st(pg)
        g = hud_geo(pg)
        check(P + '홈 알약 탭 → 드라이브 모드 전체 화면 열림(LIFO 스택 v921drive 1겹 · 상태 «호출 대기»)', s1['open'] is True and s1['stack'][-1:] == ['v921drive'] and s1['stateLabel'] == '호출 대기' and g['open'], (s1['stateLabel'], s1['stack'], g['open']))
        check(P + '드라이브 모드 412×915 꽉 참 · 가로 넘침 0', g['w'] == 412 and g['h'] == 915 and g['sw'] <= 412 and g['asw'] <= 412, g)
        ids = {b['id']: b for b in g['btns']}
        need = ['rkV921WakeBtn', 'rkV921Talk', 'rkV921Dispatch', 'rkV921Cctv', 'rkV921Map', 'rkV921End']
        check(P + '세로 버튼 6개 보임 (말하기·호출어 토글·출동접수·CCTV·지도·종료) · 전화/X 는 가로 전용(숨김)', all(k in ids for k in need) and 'rkV921Tel' not in ids and 'rkV921Close' not in ids and 'rkV921PrevMap' not in ids, list(ids.keys()))
        check(P + '모든 버튼 높이 ≥52px (운전 중 엄지 안전 크기)', len(ids) == 6 and all(b['h'] >= 52 for b in ids.values()), {k: (v['w'], v['h']) for k, v in ids.items()})
        check(P + '중앙 «말하기» 초대형 (높이 ≥140 · 너비 ≥360)', ids.get('rkV921Talk', {}).get('h', 0) >= 140 and ids.get('rkV921Talk', {}).get('w', 0) >= 360, ids.get('rkV921Talk'))
        d, c, m, e = ids.get('rkV921Dispatch', {}), ids.get('rkV921Cctv', {}), ids.get('rkV921Map', {}), ids.get('rkV921End', {})
        grid_ok = (abs(d.get('y', -1) - c.get('y', -2)) <= 2 and abs(m.get('y', -1) - e.get('y', -2)) <= 2 and d.get('x', 0) < c.get('x', 0)
                   and m.get('y', 0) > d.get('y', 0) and c.get('r', 999) <= 412 and e.get('r', 999) <= 412 and e.get('b', 999) <= 915)
        check(P + '하단 2×2 큰 버튼 (1줄 출동접수·CCTV / 2줄 지도·종료 · 화면 안)', grid_ok, (d, c, m, e))
        top = pg.evaluate(r"""()=>{ const q=(id)=>window.__v921h.rect(document.getElementById(id)); const n=document.getElementById('rkV921WakeNote');
            return {state:q('rkV921StateTx'), wake:q('rkV921WakeBtn'), note:n?n.textContent.replace(/\s+/g,' ').trim():''}; }""")
        check(P + '위쪽 레키 상태·호출어 배지 (상태 y<250)', top['state']['y'] < 250 and top['wake']['y'] < 250 and top['state']['h'] >= 24, top)
        check(P + '호출어 한계 안내 1줄 — «화면이 꺼지거나 다른 앱 위에서는…» + «플레이 스토어 네이티브 앱 단계에서 지원»', '화면이 꺼지거나 다른 앱 위에서는' in top['note'] and '플레이 스토어 네이티브 앱 단계에서 지원' in top['note'], top['note'])
        check(P + 'HUD 버튼 겹침 0', g['overlap'] == [], g['overlap'])

        # ── 화면 꺼짐 방지 (Screen Wake Lock) — 헤드리스는 거부되어도 안전 폴백
        wl = s1['wakeLock']
        badge = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921WlBadge'); return {txt:b.textContent.trim(), cls:b.className, d:b.getAttribute('data-wl')}; }""")
        wl_ok = wl['supported'] is True and ((wl['on'] and badge['d'] == 'on' and 'ON' in badge['txt']) or ((not wl['on']) and badge['d'] == 'off' and ('꺼짐' in badge['txt'] or '대기' in badge['txt'])))
        check(P + 'Screen Wake Lock: 지원 감지 + 상태 배지 일치 (요청→거부 시 안전 폴백·에러 0)', wl_ok and len(errs) == 0, (wl, badge))
        rq0 = st(pg)['wakeLock']['reReq']
        pg.evaluate("()=>{ document.dispatchEvent(new Event('visibilitychange')); }")
        pg.wait_for_timeout(500)
        s2 = st(pg)
        check(P + 'visibilitychange 시 화면 잠금 재요청(꺼져 있으면 재시도)', s2['wakeLock']['reReq'] >= rq0 and len(errs) == 0, (rq0, s2['wakeLock']))

        # ── Media Session (핸들 버튼)
        ms = s1['media']
        mb = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921MsBadge'); return {txt:b.textContent.trim(), d:b.getAttribute('data-ms')}; }""")
        check(P + 'Media Session: 메타데이터 + 핸들러 4종(play/pause/previoustrack/nexttrack)', ms['supported'] is True and ms['metadata'] is True and sorted(ms['handlers']) == ['nexttrack', 'pause', 'play', 'previoustrack'], ms)
        check(P + '핸들 버튼 배지 «연결됨»', mb['d'] == 'on' and '연결' in mb['txt'], mb)

        # 미리보기 01 (드라이브 HUD 412 — 호출 대기 상태)
        shot(pg, '01_drive_hud_412.png')

        # ── 다음/이전 안내 (nexttrack/prev)
        g1 = pg.evaluate("()=>window.__rkV921.mediaAction('nexttrack')")
        pg.wait_for_timeout(200)
        cap1 = pg.evaluate("()=>({cap:document.getElementById('rkV921Cap').textContent, guide:window.__rkV921.status().lastGuide})")
        g2 = pg.evaluate("()=>window.__rkV921.mediaAction('nexttrack')")
        pg.wait_for_timeout(150)
        cap2 = pg.evaluate("()=>document.getElementById('rkV921Cap').textContent")
        g3 = pg.evaluate("()=>window.__rkV921.mediaAction('previoustrack')")
        pg.wait_for_timeout(150)
        cap3 = pg.evaluate("()=>document.getElementById('rkV921Cap').textContent")
        check(P + '핸들 다음 버튼 = 다음 안내 문구 (캡션 표시) · 이전 버튼 = 이전 안내', g1['guide'] == GUIDE0 and cap1['cap'] == GUIDE0 and g2['guide'] == GUIDE1 and cap2 == GUIDE1 and g3['guide'] == GUIDE0 and cap3 == GUIDE0, (g1, cap1, g2, cap2, g3, cap3))

        # ── 핸들 play/pause = 음성 듣기 토글
        pg.evaluate("()=>window.__rkV921.mediaAction('play')")
        pg.wait_for_timeout(700)
        s3 = st(pg)
        st3 = pg.evaluate(r"""()=>{ const t=document.getElementById('rkV921StateTx'); const b=document.getElementById('rkV921Talk'); return {stateTx:t.textContent, cls:t.className, pressed:b.getAttribute('aria-pressed'), lb:document.getElementById('rkV921TalkLb').textContent, cont: !!(window.__talk.state&&window.__talk.state.continuous)}; }""")
        check(P + '핸들 play → 음성 듣기 시작 («듣는 중» · 말하기 눌림 · __talk 연속대화 ON)', s3['listening'] is True and s3['state'] == 'listening' and st3['stateTx'] == '듣는 중' and 'is-listening' in st3['cls'] and st3['pressed'] == 'true' and st3['cont'] is True, (s3['state'], st3))
        pg.evaluate("()=>window.__rkV921.mediaAction('pause')")
        pg.wait_for_timeout(1200)
        s4 = st(pg)
        st4 = pg.evaluate(r"""()=>({stateTx:document.getElementById('rkV921StateTx').textContent, pressed:document.getElementById('rkV921Talk').getAttribute('aria-pressed'), cont: !!(window.__talk.state&&window.__talk.state.continuous)})""")
        check(P + '핸들 pause → 듣기 멈춤 («호출 대기» · LIFO 스택 v921drive 만 남음)', s4['listening'] is False and s4['state'] == 'standby' and st4['stateTx'] == '호출 대기' and st4['pressed'] == 'false' and st4['cont'] is False and s4['stack'] == ['v921drive'], (s4['state'], st4, s4['stack']))

        # ── «말하기» 버튼 토글
        pg.click('#rkV921Talk')
        pg.wait_for_timeout(800)
        s5 = st(pg)
        lb5 = pg.evaluate("()=>document.getElementById('rkV921TalkLb').textContent")
        check(P + '«말하기» 탭 → 듣는 중(초록) · 버튼 «듣고 있어요»', s5['listening'] is True and s5['stateLabel'] == '듣는 중' and lb5 == '듣고 있어요', (s5['stateLabel'], lb5))
        pg.click('#rkV921Talk')
        pg.wait_for_timeout(1400)
        s6 = st(pg)
        hs = pg.evaluate("()=>({d: history.state&&history.state.d, len:'', stack: window.__rkV921.status().stack})")
        check(P + '«말하기» 다시 탭 → 호출 대기 복귀 · 히스토리 깊이 자가 보정', s6['listening'] is False and s6['stateLabel'] == '호출 대기' and s6['stack'] == ['v921drive'] and hs['d'] == 1, (s6['stateLabel'], hs))

        # ── 호출어 토글 버튼 기본 상태(실브라우저 SpeechRecognition 지원 감지)
        w0 = s6['wake']
        wbtn = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921WakeBtn'); return {pressed:b.getAttribute('aria-pressed'), dis:b.disabled, txt:b.textContent.trim()}; }""")
        check(P + '호출어 대기 토글 버튼(기본 OFF · «켜기») · SpeechRecognition 지원 감지', w0['supported'] is True and wbtn['pressed'] == 'false' and wbtn['dis'] is False and '켜기' in wbtn['txt'], (w0['supported'], wbtn))

        # ── LIFO 뒤로가기 1번 → 드라이브 모드만 닫힘
        go_back(pg, 900)
        s7 = st(pg)
        back = pg.evaluate(r"""()=>{ const a=document.getElementById('rkV921App'); return {hidden:a.hidden, on:a.classList.contains('is-on'), path:location.pathname.split('/').pop(), homeBtn: document.getElementById('rkV921HomeBtn').classList.contains('is-on')}; }""")
        check(P + '뒤로가기 1번(LIFO) → 드라이브 모드만 닫힘 · 홈 유지 · 진입 알약 복귀', s7['open'] is False and back['hidden'] is True and back['on'] is False and back['path'] == 'talk.html' and 'v921drive' not in s7['stack'] and back['homeBtn'] is True, (s7['open'], back, s7['stack']))
        check(P + 'A pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 412×915 — 163번 호출어 미니팝업(홈·드라이브 안팎) · 164번 말로 직행 라우터 · 피드백 미리 채움
# ══════════════════════════════════════════════════════════════════════════════
def run_b_412(br):
    print('\n== B. 412×915 호출어 미니팝업 · 말로 직행 · 피드백 ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        add_help(pg)

        def refresh():
            # 무거운 화면(카메라·지도·TV·CCTV…)을 거친 렌더러 메모리 누적을 끊는다 — 새 페이지(새 렌더러)
            try:
                pg.close()
            except Exception:
                pass
            np = newpage(ctx, errs)
            add_help(np)
            return np

        # ── 163 호출어 미니팝업 (홈 · 드라이브 모드 밖)
        r = pg.evaluate("()=>window.__rkV921.onWakeWord('하이 레키야')")
        pg.wait_for_timeout(600)
        s1 = st(pg)
        wp = pg.evaluate(r"""()=>{ const w=document.getElementById('rkV921Wake'); const card=w.querySelector('.rk921-wake-card'); const v=document.getElementById('rkV921WakeVid'); const i=document.getElementById('rkV921WakeImg');
            const r=window.__v921h.rect(w), c=window.__v921h.rect(card);
            return {on:w.classList.contains('is-on'), hidden:w.hidden, vis:window.__v921h.vis(w), r:r, c:c, vw:innerWidth, vh:innerHeight, sw:document.documentElement.scrollWidth,
              text:(document.getElementById('rkV921WakeBubble')||{}).textContent||'', vsrc:v?String(v.currentSrc||v.getAttribute('src')||v.src||''):'', isrc:i?String(i.getAttribute('src')||i.src||''):'',
              art: !!document.getElementById('rkV921WakeArt'), x: !!document.getElementById('rkV921WakeX'), tap: !!document.getElementById('rkV921WakeTap')}; }""")
        check(P + '163 호출어 감지(onWakeWord) → 밝은 미니팝업 쭉 나옴 + «네! 여기 있어요!» 말풍선', r is True and s1['popup']['on'] is True and wp['on'] and wp['vis'] and wp['text'] == '네! 여기 있어요!', (s1['popup'], wp['text']))
        check(P + '163 공식 레키 에셋 재사용 — 01_wave_greet.webm(인사) + 01_wave_greet.webp(포스터)', 'assets/rekki-mascot/01_wave_greet.webm' in wp['vsrc'] and 'assets/rekki-mascot/01_wave_greet.webp' in wp['isrc'] and wp['art'], (wp['vsrc'], wp['isrc']))
        check(P + '163 팝업 화면 안 · 가로 넘침 0', wp['r']['x'] >= 0 and wp['r']['r'] <= 412 and wp['r']['y'] >= 0 and wp['r']['b'] <= 915 and wp['sw'] <= 412 and wp['c']['w'] <= 412, wp)
        pg.wait_for_timeout(1000)
        s2 = st(pg)
        check(P + '163 레키 WebM 실제 재생(인사 동작) 또는 공식 이미지 표시', (s2['popup']['vidOk'] and s2['popup']['vidReady'] >= 2) or s2['popup']['imgOk'], s2['popup'])
        check(P + '163 팝업 = LIFO 스택 v921wake 1겹', 'v921wake' in s2['stack'], s2['stack'])
        shot(pg, '04_wake_popup_412.png')
        go_back(pg, 850)
        s3 = st(pg)
        check(P + '163 뒤로가기 1번(LIFO) → 미니팝업만 닫힘 · 홈 유지', s3['popup']['on'] is False and pg.evaluate("()=>document.getElementById('rkV921Wake').hidden") is True and 'v921wake' not in s3['stack'] and s3['open'] is False and pg.evaluate("()=>location.pathname.split('/').pop()") == 'talk.html', (s3['popup']['on'], s3['stack']))
        # 닫기 ✕ 버튼
        pg.wait_for_timeout(400)
        pg.evaluate("()=>window.__rkV921.onWakeWord('레키야')")
        pg.wait_for_timeout(500)
        pg.click('#rkV921WakeX')
        pg.wait_for_timeout(500)
        s4 = st(pg)
        check(P + '163 «✕ 닫기» 버튼 → 팝업 닫힘 · 스택 정리', s4['popup']['on'] is False and 'v921wake' not in s4['stack'] and pg.evaluate("()=>document.getElementById('rkV921Wake').hidden") is True, (s4['popup']['on'], s4['stack']))
        # 팝업 탭 → 음성 듣기로 전환
        pg.wait_for_timeout(400)
        pg.evaluate("()=>window.__rkV921.onWakeWord('하이 레키')")
        pg.wait_for_timeout(500)
        pg.click('#rkV921WakeTap')
        pg.wait_for_timeout(1100)
        s5 = st(pg)
        c5 = pg.evaluate("()=>({cont: !!(window.__talk.state&&window.__talk.state.continuous), rec: !!(window.__talk.state&&window.__talk.state.rec)})")
        check(P + '163 팝업 탭 → 팝업 닫히고 음성 듣기로 전환(연속대화 ON · 듣는 중)', s5['popup']['on'] is False and s5['listening'] is True and s5['state'] == 'listening' and c5['cont'] is True and s5['popup']['taps'] == 1, (s5['state'], c5, s5['popup']['taps']))
        pg.evaluate("()=>window.__rkV921.voiceToggle()")
        pg.wait_for_timeout(1300)
        s6 = st(pg)
        check(P + '음성 듣기 멈춤 → 호출 대기 · 음성 무대 스택 정리', s6['listening'] is False and s6['state'] == 'standby' and ('voice104' not in s6['stack']) and ('x:rko-room' not in s6['stack']), (s6['state'], s6['stack']))

        # ── 드라이브 모드 안 + 팝업: 뒤로가기 1번 = 팝업, 2번째 = HUD
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(700)
        pg.evaluate("()=>window.__rkV921.onWakeWord('하이 레키야')")
        pg.wait_for_timeout(600)
        s7 = st(pg)
        check(P + '드라이브 모드 안에서도 호출어 미니팝업 표시 (스택 v921drive→v921wake)', s7['open'] is True and s7['popup']['on'] is True and s7['stack'] == ['v921drive', 'v921wake'], s7['stack'])
        go_back(pg, 850)
        s8 = st(pg)
        check(P + '뒤로가기 1번 → 팝업만 닫힘(드라이브 모드 유지)', s8['open'] is True and s8['popup']['on'] is False and s8['stack'] == ['v921drive'], (s8['open'], s8['popup']['on'], s8['stack']))
        go_back(pg, 900)
        s9 = st(pg)
        check(P + '뒤로가기 2번째 → 드라이브 모드 닫힘', s9['open'] is False and s9['stack'] == [], (s9['open'], s9['stack']))

        # 새 페이지(새 렌더러)에서 계속 — 비디오 디코더 메모리 누적 방지
        pg = refresh()

        # ══ 164번: 말로 모든 기능 직행 ═════════════════════════════════════════
        # 카메라
        r = pg.evaluate("()=>window.__rkV921.routeVoice('사진 찍어줘')")
        pg.wait_for_timeout(1000)
        cam = pg.evaluate(r"""()=>{ const c=document.getElementById('ctCam'); const r=c?c.getBoundingClientRect():null; return {hidden:c?c.hidden:true, w:r?Math.round(r.width):0, stack:window.__rkV921.status().stack, route:window.__rkV921.status().lastRoute}; }""")
        check(P + '164 «사진 찍어줘» → 기존 통합 카메라 열림 (#ctCam · 스택 cam)', r['handled'] is True and r['intent'] == 'camera' and cam['hidden'] is False and cam['w'] > 300 and cam['route']['ok'] is True, (r, cam))
        pg.evaluate("()=>{ try{ window.__talkCam.close(); }catch(e){} }")
        pg.wait_for_timeout(700)
        # TV
        r = pg.evaluate("()=>window.__rkV921.routeVoice('TV 보고 싶어')")
        pg.wait_for_timeout(1100)
        tv = pg.evaluate("()=>({view: window.__talk.state.view, ok: window.__rkV921.status().lastRoute.ok})")
        check(P + '164 «TV 보고 싶어» → 기존 TV 뷰(공지사항 TV · view reel)', r['intent'] == 'tv' and tv['view'] == 'reel' and tv['ok'] is True, (r, tv))
        reset_home(pg)
        pg = refresh()
        # 지도
        r = pg.evaluate("()=>window.__rkV921.routeVoice('지도 열어줘')")
        pg.wait_for_timeout(1200)
        mp = pg.evaluate("()=>{ try{ const s=window.__rk872.state(); return {open:s.open, phase:s.phase, ok:window.__rkV921.status().lastRoute.ok}; }catch(e){ return String(e); } }")
        check(P + '164 «지도 열어줘» → 레키로드뷰 지도 열림 (__rk872.open)', r['intent'] == 'map' and mp['open'] is True and mp['ok'] is True, (r, mp))
        pg.evaluate("()=>{ try{ window.__rk872.close(); }catch(e){} }")
        pg.wait_for_timeout(800)
        # CCTV (TV 로 새지 않아야)
        r = pg.evaluate("()=>window.__rkV921.routeVoice('CCTV 보여줘')")
        pg.wait_for_timeout(1300)
        cv = pg.evaluate("()=>({view: window.__talk.state.view, stack: window.__rkV921.status().stack, ok: window.__rkV921.status().lastRoute.ok})")
        check(P + '164 «CCTV 보여줘» → 도로 CCTV(view cctv · TV 로 오분류 0)', r['intent'] == 'cctv' and cv['view'] == 'cctv' and cv['ok'] is True and 'view:cctv' in cv['stack'], (r['intent'], cv))
        reset_home(pg)
        pg = refresh()
        # 출동접수
        r = pg.evaluate("()=>window.__rkV921.routeVoice('출동접수 해줘')")
        pg.wait_for_timeout(1300)
        dp = pg.evaluate("()=>({view: window.__talk.state.view, ok: window.__rkV921.status().lastRoute.ok})")
        check(P + '164 «출동접수 해줘» → 출동접수 화면(view multi · runHomeSet dispatch)', r['intent'] == 'dispatch' and dp['view'] == 'multi' and dp['ok'] is True, (r['intent'], dp))
        reset_home(pg)
        pg = refresh()
        # 제작소 — __rkV920 있을 때
        st1 = pg.evaluate("()=>{ window.__rkV920={open:function(tab){ window.__v920tab=tab||''; return true; }}; return window.__rkV921.routeVoice('제작소 열어줘'); }")
        pg.wait_for_timeout(800)
        v920a = pg.evaluate("()=>({tab: window.__v920tab||'', ok: window.__rkV921.status().lastRoute.ok})")
        check(P + '164 «제작소 열어줘» → __rkV920.open(video) 호출(있을 때)', st1['intent'] == 'studio' and v920a['tab'] == 'video' and v920a['ok'] is True, (st1, v920a))
        pg.evaluate("()=>{ window.__v920tab=''; }")
        st2 = pg.evaluate("()=>window.__rkV921.routeVoice('영상 만들어줘')")
        pg.wait_for_timeout(800)
        v920b = pg.evaluate("()=>window.__v920tab||''")
        check(P + '164 «영상 만들어줘» → __rkV920.open 호출(영상 탭)', st2['intent'] == 'studio' and v920b == 'video', (st2, v920b))
        # 제작소 — __rkV920 없을 때 → 미지원 안내 + 피드백 미리 채움
        pg.evaluate("()=>{ try{ delete window.__rkV920; }catch(e){ window.__rkV920=undefined; } }")
        st3 = pg.evaluate("()=>window.__rkV921.routeVoice('영상 만들어줘')")
        pg.wait_for_timeout(1200)
        st3b = st(pg)
        fb3 = pg.evaluate("()=>{ const f=document.getElementById('talkFb'); const ta=document.getElementById('talkFbText'); return {vis: !!(f&&!f.hidden), val: ta?ta.value:'', sent: window.__talkFeedbackSent||null}; }")
        check(P + '164 제작소 없음(v920 미탑재) → 정직하게 미지원 안내 + 피드백 창 미리 채움(자동 전송 0)', st3b['lastRoute']['reply'] == FEEDBACK_LINE and fb3['vis'] is True and '영상 만들어줘' in fb3['val'] and fb3['sent'] is None, (st3b['lastRoute'], fb3))
        pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); if(f){ const x=f.querySelector('.tr-fb-x'); if(x) x.click(); } }""")
        pg.wait_for_timeout(700)

        # 미지원 명령 → «아, 그건 개선 사항에 반영해서…» + 기존 피드백 창 자동 오픈 · 말한 내용 미리 채움
        r = pg.evaluate("()=>window.__rkV921.routeVoice('드론 띄워줘')")
        pg.wait_for_timeout(1200)
        s10 = st(pg)
        fb = pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); const ta=document.getElementById('talkFbText'); const card=f?f.querySelector('.tr-fb-card'):null;
            const cr=card?window.__v921h.rect(card):null; const bs=[...document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub')]; const last=bs[bs.length-1];
            const sb=document.getElementById('talkFbSend'); let hit=''; let sendVis=false;
            if(sb){ const sr=sb.getBoundingClientRect(); const el=document.elementFromPoint(Math.round(sr.x+sr.width/2), Math.round(sr.y+sr.height/2)); hit= el? (el.id || el.tagName) : ''; sendVis = sr.bottom<=innerHeight && sr.top>=0 && sr.width>30 && (el===sb || sb.contains(el)); }
            const orb=document.getElementById('rkOrb');
            const vv=e=>{ if(!e) return false; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&r.width>1&&r.height>1; };
            const hitSelf=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); const el=document.elementFromPoint(Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)); return !!(el && (el===e || e.contains(el))); };
            const hbEl=document.getElementById('rkV921HomeBtn'), haEl=document.getElementById('rk914HomeAll');
            const mEl=document.getElementById('rkOModeBtn'), rEl=document.getElementById('rkORefreshBtn');
            const chrome={ fbon: document.documentElement.classList.contains('rk921-fbon'), hbVis: vv(hbEl), haVis: vv(haEl), modeVis: vv(mEl), refreshVis: vv(rEl), modeHit: hitSelf(mEl), refreshHit: hitSelf(rEl), homeOn: window.__rkV921.status().entries.homeOn };
            return {vis: !!(f&&!f.hidden), val: ta?ta.value:'', card: cr, vw:innerWidth, vh:innerHeight, sw:document.documentElement.scrollWidth, bubble: last?last.textContent.replace(/\s+/g,' ').trim():'',
              sent: window.__talkFeedbackSent||null, btnSend: !!(sb), sendVis: sendVis, hit: hit, orbHid: orb? orb.getAttribute('data-rk921-hid'):'', stack: window.__rkV921.status().stack, chrome: chrome}; }""")
        check(P + '164 미지원 «드론 띄워줘» → intent unsupported · 레키 «' + FEEDBACK_LINE + '» 말풍선', r['intent'] == 'unsupported' and r['reply'] == FEEDBACK_LINE and fb['bubble'] == FEEDBACK_LINE, (r, fb['bubble']))
        check(P + '164 기존 피드백 창(#talkFb) 자동 오픈 · 말한 내용 미리 채움', fb['vis'] is True and '드론 띄워줘' in fb['val'] and fb['btnSend'] is True and s10['fb']['prefilled'] == fb['val'], (fb['vis'], fb['val'][:120]))
        check(P + '164 자동 전송 금지 (보냄 기록 0 · 창 열린 채 유지)', fb['sent'] is None and s10['fb']['autoSent'] is False and fb['vis'] is True, (fb['sent'], s10['fb']))
        check(P + '164 피드백 창 화면 안 꽉 참 · 가로 넘침 0', fb['card'] is not None and fb['card']['w'] <= 412 and fb['card']['x'] >= 0 and fb['card']['r'] <= 412 and fb['card']['b'] <= 915 and fb['sw'] <= 412, fb)
        check(P + '164 «보내기» 버튼이 가려지지 않고 누를 수 있음 (레키 구슬 잠시 숨김)', fb['sendVis'] is True and fb['orbHid'] == '1', (fb['sendVis'], fb['hit'], fb['orbHid']))
        check(P + 'v921.1 피드백 오픈 동안 🚗 드라이브 · ≡ 전체 숨김 — 피드백 머리줄(가+ · ↻) 겹침 0px', fb['chrome']['fbon'] is True and fb['chrome']['hbVis'] is False and fb['chrome']['haVis'] is False and fb['chrome']['modeVis'] is True and fb['chrome']['refreshVis'] is True and fb['chrome']['modeHit'] is True and fb['chrome']['refreshHit'] is True and fb['chrome']['homeOn'] is False, fb['chrome'])
        shot(pg, '06_feedback_prefill_412.png')
        pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); if(f){ const x=f.querySelector('.tr-fb-x'); if(x) x.click(); } }""")
        pg.wait_for_timeout(800)
        orbBack = pg.evaluate("()=>{ const o=document.getElementById('rkOrb'); return o? (o.getAttribute('data-rk921-hid')||'') : 'no-orb'; }")
        check(P + '164 피드백 창 닫은 뒤 레키 구슬 원상 복구', orbBack == '', orbBack)
        backCh = pg.evaluate(r"""()=>{ const vv=e=>{ if(!e) return false; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&r.width>1&&r.height>1; };
            return {fbon: document.documentElement.classList.contains('rk921-fbon'), hbVis: vv(document.getElementById('rkV921HomeBtn')), haVis: vv(document.getElementById('rk914HomeAll')), homeOn: window.__rkV921.status().entries.homeOn}; }""")
        check(P + 'v921.1 피드백 닫으면 🚗 드라이브 · ≡ 전체 원상 복구', backCh['fbon'] is False and backCh['hbVis'] is True and backCh['haVis'] is True and backCh['homeOn'] is True, backCh)

        # 대화 훅 경로 (handleUserText) — 말로 한 것처럼
        pg.evaluate("()=>{ window.__talk.handleUserText('택시 불러줘', {via:'voice'}); }")
        pg.wait_for_timeout(1200)
        fb2 = pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); const ta=document.getElementById('talkFbText'); const bs=[...document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub')]; const last=bs[bs.length-1];
            return {vis: !!(f&&!f.hidden), val: ta?ta.value:'', bubble: last?last.textContent.replace(/\s+/g,' ').trim():'', route: window.__rkV921.status().lastRoute, sent: window.__talkFeedbackSent||null}; }""")
        check(P + '164 음성 흐름(handleUserText) «택시 불러줘» → 가로채 미지원 안내 + 피드백 미리 채움', fb2['vis'] is True and '택시 불러줘' in fb2['val'] and fb2['bubble'] == FEEDBACK_LINE and fb2['route']['intent'] == 'unsupported' and fb2['sent'] is None, fb2)
        pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); if(f){ const x=f.querySelector('.tr-fb-x'); if(x) x.click(); } }""")
        pg.wait_for_timeout(700)

        # 기존 앱이 아는 말은 가로채지 않는다 (무회귀)
        pa = pg.evaluate("()=>window.__rkV921.routeVoice('유튜브 틀어줘', {run:false})")
        pb = pg.evaluate("()=>window.__rkV921.routeVoice('안 잡힌 거 있어?', {run:false})")
        check(P + '164 앱이 아는 말(유튜브·«안 잡힌 거 있어?»)은 가로채지 않고 기존 처리로 넘김', pa.get('handled') is False and pb.get('handled') is False, (pa, pb))

        # 드라이브 모드 안에서 말로 직행 → «실행 중» 표시 후 HUD 닫고 해당 화면
        pg = refresh()
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(700)
        r = pg.evaluate("()=>window.__rkV921.routeVoice('CCTV 보여줘')")
        imm = pg.evaluate(r"""()=>({state: window.__rkV921.status().state, lab: window.__rkV921.status().stateLabel, tx: document.getElementById('rkV921StateTx').textContent, cls: document.getElementById('rkV921StateTx').className})""")
        check(P + '드라이브 모드 «실행 중» 상태 표시(호출 대기→듣는 중→실행 중)', imm['state'] == 'running' and imm['lab'] == '실행 중' and imm['tx'] == '실행 중' and 'is-running' in imm['cls'], imm)
        pg.wait_for_timeout(1400)
        s11 = st(pg)
        v11 = pg.evaluate("()=>({view: window.__talk.state.view, hidden: document.getElementById('rkV921App').hidden})")
        check(P + '말로 직행 실행 뒤 HUD 자동 닫힘 + CCTV 화면 · 스택 정리', s11['open'] is False and v11['view'] == 'cctv' and v11['hidden'] is True and 'v921drive' not in s11['stack'], (s11['open'], v11, s11['stack']))
        reset_home(pg)

        check(P + 'B pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  D. 412×915 — 음성방 1탭 진입 · v915~v918 무회귀 (새 렌더러에서)
# ══════════════════════════════════════════════════════════════════════════════
def run_d_room_reg(br):
    print('\n== D. 412×915 음성방 진입 · v915~v918 무회귀 ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        add_help(pg)
        # ══ 음성방 1탭 진입 알약
        pg.evaluate("()=>{ try{ window.__rk816lRoom.open('voice'); }catch(e){} }")
        pg.wait_for_timeout(1200)
        s12 = st(pg)
        rp = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921RoomBtn'); const rb=window.__v921h.rect(b); const room=document.getElementById('rk816lRoom');
            const bs=[]; room.querySelectorAll('button, a').forEach(function(x){ if(!window.__v921h.vis(x)) return; const q=window.__v921h.rect(x); q.id=x.id||''; bs.push(q); });
            let ov=[]; bs.forEach(function(q){ const o=window.__v921h.overlap(rb, q); if(o>0) ov.push([q.id, o]); });
            const info=document.getElementById('rk831Info'); const ir=info? window.__v921h.rect(info):null; const ovInfo = info? window.__v921h.overlap(rb, ir):0;
            const elAt=document.elementFromPoint(Math.round(rb.x+rb.w/2), Math.round(rb.y+rb.h/2));
            return {on:b.classList.contains('is-on'), vis:window.__v921h.vis(b), r:rb, txt:(b.textContent||'').replace(/\s+/g,' ').trim(), roomOn: room.classList.contains('is-on'), ov: ov, ovInfo: ovInfo, infoR: ir, hit:(elAt && elAt.closest && elAt.closest('#rkV921RoomBtn') ? 'rkV921RoomBtn' : (elAt? (elAt.id||elAt.tagName):'')), vw:innerWidth, vh:innerHeight}; }""")
        check(P + '음성방에서 «🚗 드라이브 모드» 알약 1탭 진입 보임(높이 48px)', s12['entries']['roomOn'] is True and rp['vis'] and rp['r']['h'] >= 44 and '드라이브' in rp['txt'] and rp['r']['r'] <= 412 and rp['r']['b'] <= 915, (s12['entries'], rp))
        check(P + '음성방 알약이 음성방 버튼들·하늘 시각 표시(#rk831Info)와 겹침 0 · 맨 위에서 눌림', rp['ov'] == [] and rp['ovInfo'] == 0 and rp['hit'] == 'rkV921RoomBtn' and rp['r']['y'] >= 56, rp)
        shot(pg, '05_room_entry_412.png')
        pg.click('#rkV921RoomBtn')
        pg.wait_for_timeout(800)
        s13 = st(pg)
        check(P + '음성방 알약 탭 → 드라이브 모드 열림(LIFO 맨 위 v921drive)', s13['open'] is True and s13['stack'][-1:] == ['v921drive'] and s13['entries']['roomOn'] is False, (s13['open'], s13['stack'], s13['entries']))
        go_back(pg, 900)
        s14 = st(pg)
        roomStill = pg.evaluate("()=>{ const r=window.__rk816lRoom.state(); return !!(r&&r.open); }")
        check(P + '뒤로가기 1번 → 드라이브 모드만 닫히고 음성방 유지(LIFO)', s14['open'] is False and roomStill is True and 'v921drive' not in s14['stack'], (s14['open'], roomStill, s14['stack']))
        pg.evaluate("()=>{ try{ window.__rk816lRoom.close(); }catch(e){} }")
        pg.wait_for_timeout(700)

        # ══ v915~v918 무회귀 (핵심)
        api = pg.evaluate("()=>({rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rkV918:!!window.__rkV918, rk913:!!window.__rk913, rk909:!!window.__rk909Admin, rk866:!!window.__rk866, rk823:!!window.__rk823})")
        check(P + '회귀: v915/v916/v917/v918/v913/v909/v866 모듈 로드 유지', all(api.values()), api)
        s15 = pg.evaluate("()=>{ try{ return Object.keys(window.__rk915.state()||{}).length; }catch(e){ return -1; } }")
        dock = pg.evaluate(r"""()=>{ const ids=['rk103Talk','rk103Cam','rk103Road','rk103Rekki']; const out={}; ids.forEach(function(i){ const e=document.getElementById(i); out[i]= e? window.__v921h.vis(e):false; }); const h=document.getElementById('rk914HomeAll'); out.rk914HomeAll = h? window.__v921h.vis(h):false; return out; }""")
        check(P + '회귀: 홈 도크(말로 다 한다·카메라·로드뷰·레키톡)+≡전체 그대로 보임', s15 > 0 and all(dock.values()), (s15, dock))
        pg.click('#rk914HomeAll')
        pg.wait_for_timeout(800)
        am = pg.evaluate(r"""()=>{ const a=document.getElementById('rk823All'); const pb=document.getElementById('rkV921HomeBtn'); return {open: !!(a&&!a.hidden), tiles: a? a.querySelectorAll('.rk823-tile').length:0, pillOn: pb.classList.contains('is-on')}; }""")
        check(P + '회귀: «≡ 전체» 메뉴 124칸 정상 열림 · 전체 메뉴 위에서는 드라이브 알약 숨김', am['open'] is True and am['tiles'] >= 120 and am['pillOn'] is False, am)
        pg.evaluate("()=>{ try{ window.__rk823.closeAll(); }catch(e){} }")
        pg.wait_for_timeout(700)
        pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
        pg.wait_for_timeout(900)
        pf = pg.evaluate(r"""()=>{ const p=document.getElementById('rk101Profile'); const b=document.getElementById('rkV918AdminBtn'); const btn=document.getElementById('rkV921HomeBtn'); const r=btn.getBoundingClientRect(); return {profile: !!(p&&!p.hidden), adminBtn: !!b, pillOn: btn.classList.contains('is-on'), pillVis: window.__v921h.vis(btn)}; }""")
        check(P + '회귀: 내 정보(프로필) · v918 관리자 진입 버튼 유지 · 프로필 화면에선 드라이브 알약 숨김', pf['profile'] is True and pf['adminBtn'] is True and pf['pillOn'] is False, pf)
        pg.evaluate("()=>{ try{ window.__rk101.close && window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(600)
        check(P + 'D pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  F. 412×915 — 가짜 SpeechRecognition + 가짜 WakeLock: 호출어 감지·진동·팝업·토글·화면유지 ON
# ══════════════════════════════════════════════════════════════════════════════
def run_f_fake_sr(br):
    print('\n== F. 412×915 호출어 감지(FakeSR) · WakeLock ON 경로 ==', flush=True)
    P = '[호출어] '
    ctx, pg, errs = mk(br, 412, 915, extra=FAKE_SR)
    try:
        add_help(pg)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        s1 = st(pg)
        wl = s1['wakeLock']
        badge = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921WlBadge'); return {txt:b.textContent.trim(), d:b.getAttribute('data-wl'), cls:b.className}; }""")
        wlreq = pg.evaluate("()=>({req: window.__wlReq, type: window.__wlType})")
        check(P + 'Screen Wake Lock 허용 환경 → 화면 꺼짐 방지 ON · 배지 «화면 켜짐 유지 ON»', wl['supported'] is True and wl['on'] is True and badge['d'] == 'on' and 'ON' in badge['txt'] and 'is-on' in badge['cls'] and wlreq['req'] >= 1 and wlreq['type'] == 'screen', (wl, badge, wlreq))
        check(P + '호출어 지원 감지 · 토글 버튼 활성', s1['wake']['supported'] is True, s1['wake'])
        pg.click('#rkV921WakeBtn')
        pg.wait_for_timeout(500)
        s2 = st(pg)
        wb = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921WakeBtn'); return {pressed:b.getAttribute('aria-pressed'), dis:b.disabled, txt:b.textContent.trim()}; }""")
        sr = pg.evaluate("()=>({n: window.__srList.length, started: window.__srList.length? window.__srList[window.__srList.length-1].started:false, lang: window.__srList.length? window.__srList[window.__srList.length-1].lang:'', cont: window.__srList.length? window.__srList[window.__srList.length-1].continuous:false})")
        check(P + '호출어 대기 토글 ON → 연속 인식 시작(ko-KR · continuous) · 버튼 «끄기»', s2['wake']['on'] is True and s2['wake']['active'] is True and wb['pressed'] == 'true' and '끄기' in wb['txt'] and sr['n'] >= 1 and sr['started'] and sr['lang'] == 'ko-KR' and sr['cont'] is True, (s2['wake'], wb, sr))
        # 평소 말은 호출어 아님
        pg.evaluate("()=>window.__fireSR('오늘 날씨 어때', true)")
        pg.wait_for_timeout(400)
        s3 = st(pg)
        check(P + '보통 말(«오늘 날씨 어때»)은 호출어로 안 잡음 (팝업 0 · hits 0)', s3['popup']['on'] is False and s3['wake']['hits'] == 0, (s3['popup']['on'], s3['wake']['hits']))
        # «하이 레키야» (중간 결과 interim)
        pg.evaluate("()=>window.__fireSR('하이 레키야', false)")
        pg.wait_for_timeout(650)
        s4 = st(pg)
        wp = pg.evaluate(r"""()=>{ const w=document.getElementById('rkV921Wake'); const r=window.__v921h.rect(w); return {on:w.classList.contains('is-on'), vis:window.__v921h.vis(w), r:r, vw:innerWidth, vh:innerHeight, sw:document.documentElement.scrollWidth, text:document.getElementById('rkV921WakeBubble').textContent, vib:(window.__vib||[]).length, vibl:(window.__vib||[])[0]||null}; }""")
        check(P + '«하이 레키야» 감지 → 진동 + 미니팝업 «네! 여기 있어요!» (hits 1)', s4['wake']['hits'] == 1 and s4['popup']['on'] is True and wp['on'] and wp['vis'] and wp['text'] == '네! 여기 있어요!' and '레키' in s4['wake']['lastPhrase'], (s4['wake'], s4['popup'], wp['text']))
        check(P + '호출어 감지 진동(navigator.vibrate) 호출', wp['vib'] >= 1, wp['vib'])
        check(P + '드라이브 모드 안 팝업 화면 안 · 가로 넘침 0', wp['r']['x'] >= 0 and wp['r']['r'] <= 412 and wp['r']['y'] >= 0 and wp['r']['b'] <= 915 and wp['sw'] <= 412, wp)
        pg.wait_for_timeout(900)
        s5 = st(pg)
        check(P + '팝업 레키 공식 WebM 재생(인사→눈짓) 또는 공식 이미지 표시', (s5['popup']['vidOk'] and s5['popup']['vidReady'] >= 2) or s5['popup']['imgOk'], s5['popup'])
        shot(pg, '07_wake_in_drive_412.png')
        # 중복 방지 (2.5초 안)
        pg.evaluate("()=>window.__fireSR('레키야', true)")
        pg.wait_for_timeout(300)
        s6 = st(pg)
        check(P + '같은 호출어 연속 감지 중복 방지(2.5초 안 hits 그대로)', s6['wake']['hits'] == 1, s6['wake']['hits'])
        # 뒤로가기 1번 → 팝업만 닫힘
        go_back(pg, 850)
        s7 = st(pg)
        check(P + '뒤로가기 1번 → 팝업만 닫힘(드라이브 모드 유지)', s7['popup']['on'] is False and s7['open'] is True and s7['stack'] == ['v921drive'], (s7['popup']['on'], s7['open'], s7['stack']))
        # «레키야» 다시 감지 → 팝업 → 탭 → 음성 듣기
        pg.wait_for_timeout(800)
        pg.evaluate("()=>window.__fireSR('레키야', true)")
        pg.wait_for_timeout(600)
        s8 = st(pg)
        check(P + '«레키야» 감지 → 다시 팝업 (hits 2)', s8['popup']['on'] is True and s8['wake']['hits'] == 2, (s8['popup']['on'], s8['wake']['hits']))
        pg.click('#rkV921WakeTap')
        pg.wait_for_timeout(1100)
        s9 = st(pg)
        c9 = pg.evaluate("()=>({cont: !!(window.__talk.state&&window.__talk.state.continuous)})")
        check(P + '팝업 탭 → 음성 듣기 전환(듣는 중 · 연속대화 ON) · HUD 유지', s9['popup']['on'] is False and s9['listening'] is True and s9['state'] == 'listening' and s9['open'] is True and c9['cont'] is True, (s9['state'], c9, s9['open']))
        # 말한 내용이 라우터로: «드론 띄워줘» 음성 인식 흐름
        pg.evaluate("()=>{ window.__talk.handleUserText('드론 띄워줘', {via:'voice'}); }")
        pg.wait_for_timeout(1500)
        s10 = st(pg)
        fb = pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); const ta=document.getElementById('talkFbText'); return {vis: !!(f&&!f.hidden), val: ta?ta.value:'', sent: window.__talkFeedbackSent||null}; }""")
        check(P + '듣는 중 «드론 띄워줘» → 미지원 안내 + 피드백 창 미리 채움 · HUD 닫힘', fb['vis'] is True and '드론 띄워줘' in fb['val'] and fb['sent'] is None and s10['open'] is False, (fb, s10['open'], s10['lastRoute']))
        pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); if(f){ const x=f.querySelector('.tr-fb-x'); if(x) x.click(); } }""")
        pg.wait_for_timeout(700)
        # HUD 다시 열어 정리: 호출어 끄기 · WakeLock 해제
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        s11 = st(pg)
        pg.click('#rkV921WakeBtn')
        pg.wait_for_timeout(500)
        s12 = st(pg)
        wb2 = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921WakeBtn'); return {pressed:b.getAttribute('aria-pressed'), txt:b.textContent.trim(), stopped: (window.__srStopped||0)}; }""")
        check(P + '호출어 대기 토글 OFF → 인식 중지 · 버튼 «켜기»', s11['wake']['on'] is True and s12['wake']['on'] is False and s12['wake']['active'] is False and wb2['pressed'] == 'false' and '켜기' in wb2['txt'] and wb2['stopped'] >= 1, (s12['wake'], wb2))
        go_back(pg, 900)
        s13 = st(pg)
        rel = pg.evaluate("()=>({rel: window.__wlRel, req: window.__wlReq})")
        check(P + '드라이브 모드 닫기 → 화면 꺼짐 방지 해제(release) · 호출어 OFF', s13['open'] is False and s13['wakeLock']['on'] is False and rel['rel'] >= 1 and s13['wake']['on'] is False, (s13['open'], s13['wakeLock'], rel))
        check(P + 'F pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  G. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_g_360(br):
    print('\n== G. 360×700 ==', flush=True)
    P = '[360] '
    ctx, pg, errs = mk(br, 360, 700)
    try:
        add_help(pg)
        ent = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921HomeBtn'); const a=document.getElementById('rk914HomeAll'); const rb=window.__v921h.rect(b), ra=window.__v921h.rect(a); return {on:b.classList.contains('is-on'), vis:window.__v921h.vis(b), r:rb, ov:window.__v921h.overlap(rb,ra)}; }""")
        check(P + '홈 알약 보임(360) · «≡ 전체» 와 겹침 0', ent['on'] and ent['vis'] and ent['ov'] == 0 and ent['r']['x'] >= 0, ent)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        g = hud_geo(pg)
        ids = {b['id']: b for b in g['btns']}
        check(P + '드라이브 모드 360×700 꽉 참 · 가로 넘침 0', g['open'] and g['w'] == 360 and g['h'] == 700 and g['sw'] <= 360 and g['asw'] <= 360, {k: g[k] for k in ('w', 'h', 'sw', 'asw')})
        need = ['rkV921WakeBtn', 'rkV921Talk', 'rkV921Dispatch', 'rkV921Cctv', 'rkV921Map', 'rkV921End']
        check(P + '버튼 6개 보임 · 모두 높이 ≥52px · 겹침 0', all(k in ids for k in need) and len(ids) == 6 and all(b['h'] >= 52 for b in ids.values()) and g['overlap'] == [], (list(ids.keys()), g['overlap'], {k: v['h'] for k, v in ids.items()}))
        check(P + '«말하기» 초대형(높이 ≥118 · 너비 ≥340)', ids.get('rkV921Talk', {}).get('h', 0) >= 118 and ids.get('rkV921Talk', {}).get('w', 0) >= 340, ids.get('rkV921Talk'))
        d, c, m, e = ids.get('rkV921Dispatch', {}), ids.get('rkV921Cctv', {}), ids.get('rkV921Map', {}), ids.get('rkV921End', {})
        grid_ok = abs(d.get('y', -1) - c.get('y', -2)) <= 2 and abs(m.get('y', -1) - e.get('y', -2)) <= 2 and m.get('y', 0) > d.get('y', 0) and c.get('r', 999) <= 360 and e.get('r', 999) <= 360 and e.get('b', 999) <= 700
        check(P + '하단 2×2 (출동접수·CCTV / 지도·종료) 화면 안', grid_ok, (d, c, m, e))
        top = pg.evaluate(r"""()=>({state: window.__v921h.rect(document.getElementById('rkV921StateTx')), wake: window.__v921h.rect(document.getElementById('rkV921WakeBtn')), note: document.getElementById('rkV921WakeNote').textContent})""")
        check(P + '위 상태·호출어 배지(y<230) · 안내 1줄 유지', top['state']['y'] < 230 and top['wake']['y'] < 230 and '플레이 스토어 네이티브 앱 단계에서 지원' in top['note'], top)
        shot(pg, '03_drive_hud_360.png')
        pg.evaluate("()=>window.__rkV921.onWakeWord('하이 레키야')")
        pg.wait_for_timeout(900)
        wp = pg.evaluate(r"""()=>{ const w=document.getElementById('rkV921Wake'); const r=window.__v921h.rect(w); return {on:w.classList.contains('is-on'), r:r, sw:document.documentElement.scrollWidth, vw:innerWidth, vh:innerHeight, s2: window.__v921h.rect(document.querySelector('#rkV921Wake .rk921-wake-card'))}; }""")
        check(P + '호출어 미니팝업 360 화면 안 · 가로 넘침 0', wp['on'] and wp['r']['x'] >= 0 and wp['r']['r'] <= 360 and wp['r']['y'] >= 0 and wp['r']['b'] <= 700 and wp['sw'] <= 360 and wp['s2']['w'] <= 360, wp)
        shot(pg, '08_wake_in_drive_360.png')
        go_back(pg, 850)
        s1 = st(pg)
        check(P + '뒤로가기 1번 → 팝업만 닫힘(HUD 유지)', s1['popup']['on'] is False and s1['open'] is True, (s1['popup']['on'], s1['open']))
        go_back(pg, 900)
        s2 = st(pg)
        check(P + '뒤로가기 → HUD 닫힘', s2['open'] is False and 'v921drive' not in s2['stack'], (s2['open'], s2['stack']))
        check(P + 'G pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  H. 1280×720 (가로: 지도·CCTV 미리보기 + 레키 상태 + 초대형 버튼 4개)
# ══════════════════════════════════════════════════════════════════════════════
def run_h_1280(br):
    print('\n== H. 1280×720 ==', flush=True)
    P = '[1280] '
    ctx, pg, errs = mk(br, 1280, 720)
    try:
        add_help(pg)
        ent = pg.evaluate(r"""()=>{ const b=document.getElementById('rkV921HomeBtn'); const a=document.getElementById('rk914HomeAll'); const rb=window.__v921h.rect(b), ra=window.__v921h.rect(a); return {on:b.classList.contains('is-on'), vis:window.__v921h.vis(b), r:rb, ov:window.__v921h.overlap(rb,ra)}; }""")
        check(P + '홈 알약 보임(1280) · «≡ 전체» 와 겹침 0', ent['on'] and ent['vis'] and ent['ov'] == 0, ent)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        g = hud_geo(pg)
        ids = {b['id']: b for b in g['btns']}
        check(P + '드라이브 모드 1280×720 꽉 참 · 가로 넘침 0', g['open'] and g['w'] == 1280 and g['h'] == 720 and g['sw'] <= 1280 and g['asw'] <= 1280, {k: g[k] for k in ('w', 'h', 'sw', 'asw')})
        need = ['rkV921Close', 'rkV921PrevMap', 'rkV921PrevCctv', 'rkV921WakeBtn', 'rkV921Talk', 'rkV921Dispatch', 'rkV921Cctv', 'rkV921Tel']
        check(P + '가로 버튼 8개 보임(미리보기 2 + 말하기·출동접수·CCTV·1599-4984 + X·호출어) · 세로 전용(지도·종료)은 숨김', all(k in ids for k in need) and 'rkV921Map' not in ids and 'rkV921End' not in ids and len(ids) == 8, list(ids.keys()))
        check(P + '모든 버튼 ≥52px · 초대형 (말하기 ≥96 · 출동접수/CCTV ≥92 · 전화 ≥92)', all(b['h'] >= 52 for b in ids.values()) and ids['rkV921Talk']['h'] >= 96 and ids['rkV921Dispatch']['h'] >= 92 and ids['rkV921Cctv']['h'] >= 92 and ids['rkV921Tel']['h'] >= 92, {k: (v['w'], v['h']) for k, v in ids.items()})
        check(P + '«1599-4984» 전화 버튼 tel: 링크 · 너비 ≥400', 'tel:15994984' in pg.evaluate("()=>document.getElementById('rkV921Tel').getAttribute('href')") and ids['rkV921Tel']['w'] >= 400, ids['rkV921Tel'])
        pm, pc, vo, tk = ids['rkV921PrevMap'], ids['rkV921PrevCctv'], ids['rkV921Talk'], ids['rkV921Talk']
        check(P + '좌측 지도·CCTV 미리보기 카드 2장 (높이 ≥300 · 합 너비 ≥600)', pm['h'] >= 300 and pc['h'] >= 300 and (pm['w'] + pc['w']) >= 600 and pc['x'] >= pm['r'] - 2, (pm, pc))
        check(P + '우측에 레키 상태·버튼 (미리보기 오른쪽 · 말하기 x > CCTV 카드 r)', tk['x'] > pc['r'] and ids['rkV921Dispatch']['x'] > pc['r'], (tk, pc))
        clk = pg.evaluate(r"""()=>{ const c=document.getElementById('rkV921Clock'); const s=document.getElementById('rkV921ClockSub'); const cs=getComputedStyle(c); return {t:c.textContent, sub:s.textContent, fs:parseFloat(cs.fontSize), vis:window.__v921h.vis(c)}; }""")
        check(P + '지도 카드 시계 HH:MM 큰 글씨(≥40px) · 날짜', re.match(r'^\d\d:\d\d$', clk['t']) is not None and clk['fs'] >= 40 and clk['vis'] and len(clk['sub']) > 3, clk)
        d, c2, tel = ids['rkV921Dispatch'], ids['rkV921Cctv'], ids['rkV921Tel']
        land_grid = abs(d['y'] - c2['y']) <= 2 and d['x'] < c2['x'] and tel['y'] > d['y'] and tel['w'] >= d['w'] + c2['w'] and tel['b'] <= 720
        check(P + '우측 버튼 배열: 말하기 → (출동접수 | CCTV) → 1599-4984 한 줄 · 화면 안', land_grid and tk['b'] <= d['y'], (tk, d, c2, tel))
        check(P + 'HUD 버튼 겹침 0', g['overlap'] == [], g['overlap'])
        shot(pg, '02_drive_hud_1280.png')
        # 미리보기 CCTV 카드 탭 → HUD 닫고 CCTV 화면
        pg.click('#rkV921PrevCctv')
        pg.wait_for_timeout(1500)
        s2 = st(pg)
        v2 = pg.evaluate("()=>({view: window.__talk.state.view, ok: window.__rkV921.status().lastRoute.ok})")
        check(P + 'CCTV 미리보기 카드 탭 → HUD 닫고 도로 CCTV 화면', s2['open'] is False and v2['view'] == 'cctv' and v2['ok'] is True and 'v921drive' not in s2['stack'], (s2['open'], v2, s2['stack']))
        reset_home(pg)
        # v921.1 피드백 시트(1280) — 🚗 드라이브 · ≡ 전체 숨김 · 피드백 머리줄(가+ · ↻) 겹침 0px · 닫으면 원복
        pg.evaluate("()=>window.__rkV921.feedbackPrefill('드론 띄워줘')")
        pg.wait_for_timeout(900)
        fch = pg.evaluate(r"""()=>{ const vv=e=>{ if(!e) return false; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&r.width>1&&r.height>1; };
            const hitSelf=e=>{ if(!e) return false; const r=e.getBoundingClientRect(); const el=document.elementFromPoint(Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)); return !!(el && (el===e || e.contains(el))); };
            const m=document.getElementById('rkOModeBtn'), rf=document.getElementById('rkORefreshBtn');
            return {fbon: document.documentElement.classList.contains('rk921-fbon'), fbOpen: !!(document.getElementById('talkFb') && !document.getElementById('talkFb').hidden), hbVis: vv(document.getElementById('rkV921HomeBtn')), haVis: vv(document.getElementById('rk914HomeAll')), modeVis: vv(m), refreshVis: vv(rf), modeHit: hitSelf(m), refreshHit: hitSelf(rf), homeOn: window.__rkV921.status().entries.homeOn}; }""")
        check(P + 'v921.1 피드백 오픈 동안 🚗 드라이브 · ≡ 전체 숨김 — 피드백 머리줄(가+ · ↻) 겹침 0px', fch['fbOpen'] is True and fch['fbon'] is True and fch['hbVis'] is False and fch['haVis'] is False and fch['modeVis'] is True and fch['refreshVis'] is True and fch['modeHit'] is True and fch['refreshHit'] is True and fch['homeOn'] is False, fch)
        shot(pg, '10_feedback_clean_1280.png')
        pg.evaluate("()=>{ try{ window.__talk.closeFeedback(); }catch(e){} }")
        pg.wait_for_timeout(900)
        fch2 = pg.evaluate("()=>{ const vv=e=>{ if(!e) return false; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0.05&&r.width>1&&r.height>1; }; return {fbon: document.documentElement.classList.contains('rk921-fbon'), hbVis: vv(document.getElementById('rkV921HomeBtn')), haVis: vv(document.getElementById('rk914HomeAll')), homeOn: window.__rkV921.status().entries.homeOn}; }")
        check(P + 'v921.1 피드백 닫으면 🚗 드라이브 · ≡ 전체 원상 복구', fch2['fbon'] is False and fch2['hbVis'] is True and fch2['haVis'] is True and fch2['homeOn'] is True, fch2)
        # 다시 열고 뒤로가기
        pg.evaluate("()=>window.__rkV921.open('t')")
        pg.wait_for_timeout(700)
        check(P + '가로 HUD 다시 열림', st(pg)['open'] is True)
        go_back(pg, 900)
        s3 = st(pg)
        check(P + '1280 뒤로가기 1번(LIFO) → HUD 닫힘', s3['open'] is False and 'v921drive' not in s3['stack'], (s3['open'], s3['stack']))
        check(P + 'H pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  I. 1920×1080 (TV급 가로)
# ══════════════════════════════════════════════════════════════════════════════
def run_i_1920(br):
    print('\n== I. 1920×1080 ==', flush=True)
    P = '[1920] '
    ctx, pg, errs = mk(br, 1920, 1080)
    try:
        add_help(pg)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        g = hud_geo(pg)
        ids = {b['id']: b for b in g['btns']}
        check(P + '드라이브 모드 1920×1080 꽉 참 · 가로 넘침 0', g['open'] and g['w'] == 1920 and g['h'] == 1080 and g['sw'] <= 1920 and g['asw'] <= 1920, {k: g[k] for k in ('w', 'h', 'sw', 'asw')})
        need = ['rkV921Close', 'rkV921PrevMap', 'rkV921PrevCctv', 'rkV921WakeBtn', 'rkV921Talk', 'rkV921Dispatch', 'rkV921Cctv', 'rkV921Tel']
        check(P + '가로 버튼 8개 · 모두 ≥52px · 겹침 0 · 미리보기 합 너비 ≥900', all(k in ids for k in need) and len(ids) == 8 and all(b['h'] >= 52 for b in ids.values()) and g['overlap'] == [] and (ids['rkV921PrevMap']['w'] + ids['rkV921PrevCctv']['w']) >= 900, (list(ids.keys()), g['overlap']))
        shot(pg, '09_drive_hud_1920.png')
        go_back(pg, 900)
        s1 = st(pg)
        check(P + '1920 뒤로가기 → HUD 닫힘', s1['open'] is False and 'v921drive' not in s1['stack'], (s1['open'], s1['stack']))
        check(P + 'I pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  J. 안전 폴백 (WakeLock·MediaSession·SpeechRecognition 없는 브라우저) 412×915
# ══════════════════════════════════════════════════════════════════════════════
def run_j_fallback(br):
    print('\n== J. 412×915 안전 폴백 (미지원 브라우저) ==', flush=True)
    P = '[폴백] '
    ctx, pg, errs = mk(br, 412, 915, extra=FALLBACK_OFF)
    try:
        add_help(pg)
        pg.click('#rkV921HomeBtn')
        pg.wait_for_timeout(800)
        s1 = st(pg)
        bd = pg.evaluate(r"""()=>{ const w=document.getElementById('rkV921WlBadge'), m=document.getElementById('rkV921MsBadge'), b=document.getElementById('rkV921WakeBtn');
            return {wl:{txt:w.textContent.trim(), d:w.getAttribute('data-wl'), cls:w.className}, ms:{txt:m.textContent.trim(), d:m.getAttribute('data-ms')}, wake:{txt:b.textContent.trim(), dis:b.disabled}}; }""")
        check(P + '미지원 환경 감지 — WakeLock·MediaSession·호출어 모두 supported=false · 에러 0', s1['open'] is True and s1['wakeLock']['supported'] is False and s1['media']['supported'] is False and s1['wake']['supported'] is False and len(errs) == 0, (s1['wakeLock'], s1['media']['supported'], s1['wake']['supported'], errs[:3]))
        check(P + '배지 정직 표시: «화면 유지 미지원» · «핸들 버튼 미지원» · 호출어 버튼 비활성 «미지원»', bd['wl']['d'] == 'unsupported' and '미지원' in bd['wl']['txt'] and bd['ms']['d'] == 'unsupported' and '미지원' in bd['ms']['txt'] and bd['wake']['dis'] is True and '미지원' in bd['wake']['txt'], bd)
        # 그래도 HUD 는 그대로 동작: 말하기 토글 → 뒤로가기
        pg.click('#rkV921Talk')
        pg.wait_for_timeout(800)
        s2 = st(pg)
        check(P + '미지원 브라우저에서도 «말하기» 정상 (듣는 중)', s2['listening'] is True and s2['state'] == 'listening', s2['state'])
        pg.click('#rkV921Talk')
        pg.wait_for_timeout(1300)
        s3 = st(pg)
        check(P + '«말하기» 다시 탭 → 호출 대기 복귀', s3['listening'] is False and s3['state'] == 'standby', s3['state'])
        # 미지원 명령 → 피드백(폴백 아님 · 기존 창)
        r = pg.evaluate("()=>window.__rkV921.routeVoice('드론 띄워줘')")
        pg.wait_for_timeout(1300)
        fb = pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); const ta=document.getElementById('talkFbText'); return {open: window.__rkV921.status().open, vis: !!(f&&!f.hidden), val: ta?ta.value:'', sent: window.__talkFeedbackSent||null}; }""")
        check(P + '폴백 환경에서도 미지원 명령 → HUD 닫고 피드백 창 미리 채움', r['intent'] == 'unsupported' and fb['open'] is False and fb['vis'] is True and '드론 띄워줘' in fb['val'] and fb['sent'] is None, fb)
        pg.evaluate(r"""()=>{ const f=document.getElementById('talkFb'); if(f){ const x=f.querySelector('.tr-fb-x'); if(x) x.click(); } }""")
        pg.wait_for_timeout(700)
        check(P + 'J pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


SECS = [('A', run_a_412), ('B', run_b_412), ('D', run_d_room_reg), ('F', run_f_fake_sr), ('G', run_g_360), ('H', run_h_1280), ('I', run_i_1920), ('J', run_j_fallback)]
PART = None
MERGE_ONLY = False
for _a in sys.argv[1:]:
    if _a.startswith('--sec='):
        PART = _a.split('=', 1)[1]
    if _a == '--merge':
        MERGE_ONLY = True
WORK = '/workspace/tmp/v921_work'
os.makedirs(WORK, exist_ok=True)


def partial_path(sec):
    return os.path.join(WORK, 'verify_v921_part_%s.json' % sec)


if PART:
    # 한 구획만 이 프로세스에서 실행(부모가 구획마다 새 프로세스로 띄워 렌더러 메모리 누적을 막는다)
    _fn = dict(SECS)[PART]
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=ARGS)
        try:
            _fn(br)
        finally:
            br.close()
    ok = sum(1 for r in R if r['ok'])
    fail = [r for r in R if not r['ok']]
    print('\n[SEC %s] %d PASS / %d FAIL (총 %d)' % (PART, ok, len(fail), len(R)), flush=True)
    for f in fail:
        print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:400], flush=True)
    json.dump({'sec': PART, 'pass': ok, 'fail': len(fail), 'total': len(R), 'shots': SHOTS, 'results': R},
              open(partial_path(PART), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sys.exit(0 if not fail else 1)
else:
    import subprocess
    allR, allShots = [], []
    for sec, _f in SECS:
        if not MERGE_ONLY:
            try:
                if os.path.exists(partial_path(sec)):
                    os.remove(partial_path(sec))
            except Exception:
                pass
            rc = subprocess.run([sys.executable, os.path.abspath(__file__), HERE, '--sec=' + sec]).returncode
        else:
            rc = 0
        try:
            pj = json.load(open(partial_path(sec), encoding='utf-8'))
            allR.extend(pj.get('results', []))
            allShots.extend(pj.get('shots', []))
        except Exception as e:
            allR.append({'name': '[%s] 구획 실행' % sec, 'ok': False, 'detail': 'section did not finish (rc=%s, %s)' % (rc, e)})
            print('  FAIL [%s] 구획이 끝까지 실행되지 않음 (rc=%s)' % (sec, rc), flush=True)
    ok = sum(1 for r in allR if r['ok'])
    fail = [r for r in allR if not r['ok']]
    print('\n══════ v921 결과: %d PASS / %d FAIL (총 %d) ══════' % (ok, len(fail), len(allR)), flush=True)
    for f in fail:
        print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:400], flush=True)
    print('SHOTS:', allShots, flush=True)
    try:
        json.dump({'ver': '921', 'pass': ok, 'fail': len(fail), 'total': len(allR), 'shots': allShots, 'results': allR},
                  open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('RESULT_JSON:', RESULT_JSON, flush=True)
    except Exception as e:
        print('result json fail', e)
    sys.exit(0 if not fail else 1)
