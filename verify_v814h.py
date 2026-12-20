# -*- coding: utf-8 -*-
"""v814h 검증 — 24시 고객 앱(talk.html) 폴드·전 규격 100dvh · 하단 안드로이드 네비 바 안전 여백 ·
   폴더 반원 아크 정상 흐름(더보기 알약 ↔ 레키 겹침 0) · 음성 실패 안내 1곳 + 실제 원인 표시 · 재시도

  ① 전 규격 100% 전면 노출: .tr-root max-width 760 제한 해제 · 100svh/100dvh + visualViewport --root-h
  ② 하단 안드로이드 3버튼 네비 바(||| ○ <) 안전 여백: 독(#inputBar.tr-dock) padding-bottom
     max(12px, env(safe-area-inset-bottom,12px)) · Android(TWA) env 0 실기기 대비 48px 최소 확보
     → 48px 가상 하단 네비 바에서도 [만능 카메라·톡으로 말하기·말로 다 한다] 3버튼 100% 노출(잘림 0)
     (CDP Emulation.setSafeAreaInsetsOverride 로 env(safe-area-inset-bottom)=48/60px 도 실제 반영 확인)
  ③ «만능·서류 · 더보기 ›» 검은 알약 ↔ 레키 아이콘·말풍선 겹침 0px: #folderArc 정상 흐름(flex item · relative)
     · 고정(expanded) 상태에서도 아크 열면 앱 모니터 잠시 접어 자리 확보 → 닫으면 원복 · 5아이콘 온전
  ④ 대표 4구간: 360×780 · 412×900 · 674×841 · 841×674 — 로컬 + LIVE=1 모두 pageerror 0 · 가로 넘침 0
  ⑤ 음성 실패 안내: 레키 아래 중복 문구 제거 → 입력창 위 주황 바 1곳만 · error.name 실제 원인 괄호 표시
     [다시 말로 하기] → 이전 실패 플래그(0원 모드·끊긴 스트림) 정리 후 새 getUserMedia({audio:true})·새 위치 요청
  ⑥ v814g (특이사항 300px 키보드·1km 단위·전면 서명 패드·최대 확장·핀치 줌) 회귀는 verify_v814g.py 별도
  사용: python3 verify_v814h.py          (로컬)
        LIVE=1 python3 verify_v814h.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814h'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8895
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815b&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815b&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
NAV_H = 48

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1200]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

NAV_JS = """() => { let d = document.getElementById('testNavBar'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'testNavBar'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;z-index:2147483000;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:18px;background:rgba(15,23,42,.80);color:#fff;font:800 12px/1 Pretendard,sans-serif;letter-spacing:1px';
  d.textContent = '|||   ○   <   가상 48px 하단 네비 바';
  document.body.appendChild(d); return true; }"""

MEAS = r"""() => {
  const q = s => document.querySelector(s);
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left*10)/10, t: Math.round(b.top*10)/10, r: Math.round(b.right*10)/10, b: Math.round(b.bottom*10)/10, w: Math.round(b.width*10)/10, h: Math.round(b.height*10)/10 }; };
  const ov = (a, b) => { if (!a || !b) return 0; const x = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)); const y = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); return Math.round(x * y); };
  const root = q('#talkRoot'), app = q('#appPane'), chat = q('#chatPane'), ib = q('#inputBar'), gz = q('#gzBar');
  const arc = q('#folderArc'), more = q('#folderArcMore'), rek = q('#rekkiBadge'), head = q('.tr-chat-head'), bub = q('#bubbles');
  const cs = getComputedStyle(root), ibcs = getComputedStyle(ib), arcCs = getComputedStyle(arc);
  const nav = q('#testNavBar'); const navR = nav ? R(nav) : null;
  const btns = Array.from(document.querySelectorAll('#inputBar .tr-bar-btns > button')).map(e => {
    const b = e.getBoundingClientRect(); const cx = b.left + b.width/2, cy = b.top + b.height/2;
    const hit = document.elementFromPoint(cx, cy);
    const r = { id: e.id, tx: e.innerText.trim().replace(/\s+/g, ' '), l: Math.round(b.left*10)/10, t: Math.round(b.top*10)/10, r: Math.round(b.right*10)/10, b: Math.round(b.bottom*10)/10, w: Math.round(b.width*10)/10, h: Math.round(b.height*10)/10,
      hit: !!(hit && (hit === e || e.contains(hit))), ovx: getComputedStyle(e).overflow };
    return Object.assign(r, { ovNav: ov(r, navR) });
  });
  const A = arc.hidden ? null : R(arc), M = (arc.hidden || !more) ? null : R(more), RK = R(rek), HD = R(head);
  const chatR = R(chat), gzR = R(gz);
  return {
    iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth,
    vv: window.visualViewport ? Math.round(window.visualViewport.height) : null,
    root: R(root), rootCw: root.clientWidth, rootSw: root.scrollWidth, rootMaxW: cs.maxWidth, rootCssH: cs.height, rootPadB: cs.paddingBottom,
    app: R(app), chat: chatR, head: HD, bub: R(bub), gz: gzR, input: R(ib), ibPadB: ibcs.paddingBottom, ibPadT: ibcs.paddingTop,
    dockClass: ib.className, btns, nav: navR,
    arc: A, arcCssPos: arcCs.position, arcH: A ? Math.round(A.h) : 0, arcCompact: arc.classList.contains('is-compact'),
    more: M, rek: RK, headR: HD,
    ovMoreRek: ov(M, RK), ovMoreHead: ov(M, HD), ovArcRek: ov(A, RK), ovArcHead: ov(A, HD), ovMoreBub: ov(M, R(bub)),
    arcItems: arc.hidden ? [] : Array.from(arc.querySelectorAll('.tr-arc-item')).map(e => { const b = e.getBoundingClientRect(); return { tx: e.innerText.trim().replace(/\s+/g, ' '), l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), h: Math.round(b.height) }; }),
    arcOpen: !!(window.__talkArc && window.__talkArc.open), arcFit: window.__talkArcFit || null, arcLayout: window.__talkArcLayout || null,
    dockH: window.__talkDockH || null, mode: root.getAttribute('data-mode'), cls: root.className,
    status: (q('#rekkiStatus') || {}).textContent || '', android: document.documentElement.classList.contains('rk-android')
  };
}"""


def btns_ok(m, label=''):
    """3버튼이 48px 가상 네비 바 위에 100% 노출(잘림 0 · 가로 넘침 0 · 터치 가능)"""
    if len(m['btns']) != 3:
        return False
    ids = [b['id'] for b in m['btns']]
    if ids != ['photoBtn', 'micBtn', 'contBtn']:
        return False
    lim = m['ih'] - NAV_H
    for b in m['btns']:
        if not (b['b'] <= lim + 0.6 and b['t'] >= 0 and b['l'] >= -0.5 and b['r'] <= m['iw'] + 0.6 and b['h'] >= 36 and b['hit'] and b['ovNav'] == 0):
            return False
    return True


def arc_ok(m):
    """아크 정상 흐름 + 알약↔레키·머리줄·말풍선 겹침 0 + 아크 온전 + 5아이콘 화면 안"""
    if not m['arcOpen'] or not m['arc'] or not m['more']:
        return False
    if m['arcCssPos'] not in ('relative', 'static'):
        return False
    if m['arcH'] < 150:   # 아크 온전(168px)
        return False
    if m['arc']['t'] < m['headR']['b'] - 0.6:   # 머리줄(레키) 보다 아래에서 시작
        return False
    if m['ovMoreRek'] or m['ovMoreHead'] or m['ovArcRek'] or m['ovArcHead'] or m['ovMoreBub']:
        return False
    if not (m['more']['l'] >= 0 and m['more']['r'] <= m['iw'] + 0.6 and m['more']['b'] <= m['gz']['t'] + 0.6 and m['more']['h'] >= 24):
        return False
    if len(m['arcItems']) != 5:
        return False
    for it in m['arcItems']:
        if not (it['l'] >= 0 and it['r'] <= m['iw'] + 0.6 and it['t'] >= m['headR']['b'] - 0.6 and it['b'] <= m['gz']['t'] + 0.6 and it['h'] >= 24):
            return False
    return True


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'aiResp': None,
          'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/cctv' in u and '/api/cctv-map' not in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []}, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, url):
        pg.goto(url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2400)

    def btn_row(m):
        return {'btns': [(b['tx'], b['b'], b['hit']) for b in m['btns']], 'ih': m['ih'], 'ih-48': m['ih'] - NAV_H, 'padB': m['ibPadB'], 'dockH': m['dockH']}

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []
        res_table = {}

        # ══════════════════════ 0. 버전 태그·정적 마커 ══════════════════════
        ctx0 = new_ctx(br, 412, 900)
        pg0 = ctx0.new_page()
        pg0.on('pageerror', lambda e: errs.append('V0:' + str(e)[:240]))
        goto(pg0, base_url)
        v0 = pg0.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = '', tm = '', tc = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); } catch (e) {}
          const iMk = tc.lastIndexOf('v814h —'); const iEnd = iMk >= 0 ? tc.indexOf('/* ══', iMk + 8) : -1; const block = iMk >= 0 ? tc.slice(iMk, iEnd > iMk ? iEnd : undefined) : '';
          if (block && !window.__cssBlur) window.__cssBlur = block;
          const dock = document.getElementById('inputBar');
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v815b'"),
            core: sw.includes("'./talk.html?v=815b'") && sw.includes("'./assets/talk-mode.css?v=815b'") && sw.includes("'./assets/talk-mode.js?v=815b'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815b'") && sw.includes("'./assets/rk-cctv-v813.js?v=815b'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=815b'") && sw.includes("'./assets/boot/h/cctv-sheet.html?v=815b'"),
            note: sw.indexOf('v814h — ') >= 0,
            bundle: tm.includes('assets/rk-cctv-v813.css?v=815b') && tm.includes('assets/rk-cctv-v813.js?v=815b') && tm.includes('assets/boot/h/cctv-sheet.html?v=815b'),
            dockClass: dock.className, android: document.documentElement.classList.contains('rk-android'),
            rootMaxW: getComputedStyle(document.getElementById('talkRoot')).maxWidth,
            marks: {
              cssFull: /\.tr-root\{[^}]*max-width:none/.test(tc) && /\.tr-root\{[^}]*width:100%/.test(tc),
              cssDvh: tc.includes('height:100svh') && tc.includes('height:100dvh'),
              cssSafe: tc.includes('env(safe-area-inset-bottom') && tc.includes('.tr-inputbar.tr-dock') && tc.includes('--dock-safe-b') && tc.includes('html.rk-android'),
              cssArcFlow: /\.tr-arc\{[^}]*position:relative/.test(block),
              cssCause: tc.includes('.tr-vfb-cause'),
              jsAndroid: tm.includes('rk-android'), jsArc: tm.includes('function arcEnsureSpace') && tm.includes('function arcLayoutSync') && tm.includes('arcRestoreAfterClose'),
              jsDock: tm.includes('chatFloor') && tm.includes('hh + ARC_H'),
              jsVoice: tm.includes('function vfbCauseLabel') && tm.includes('function geoRetryFresh') && tm.includes('vfbState.forceFresh') && tm.includes('exitZeroCost(true)'),
              blur0: !/backdrop-filter\s*:/.test(block.replace(/\/\*[\s\S]*?\*\//g, ''))
            } }; }""")
        _blk = v0.get('marks', {})
        # v814h 새 CSS 블록에 blur 추가 0 (주석 제외 원문은 페이지에서 다시 읽음)
        css_blk_pg = pg0.evaluate("""async () => { const tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); const i = tc.lastIndexOf('v814h —'); const ie = i >= 0 ? tc.indexOf('/* ══', i + 8) : -1; return i >= 0 ? tc.slice(i, ie > i ? ie : undefined) : ''; }""")
        _strip = re.sub(r'/\*.*?\*/', '', css_blk_pg, flags=re.S)
        _blur = re.search(r'backdrop-filter\s*:', _strip) is not None
        v0['marks']['blur0'] = (not _blur) and ('v814h —' in css_blk_pg)
        check('v814h-0 버전 태그: talk.html·talk-mode.css/js?v=814h · rk-talk-cam-v803?v=814h · sw CACHE rekka-24h-v814h + CORE + v814h 주석 · cctvroom 번들 v814h · 100% 폭·100svh/100dvh·독 48px safe·아크 정상흐름·원인표시·재시도 마커 · 새 CSS blur 추가 0(발열 0)',
              'talk-mode.js?v=815b' in v0['js'] and 'talk-mode.css?v=815b' in v0['css'] and 'rk-talk-cam-v803.js?v=815b' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815b' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and v0['android'] and 'tr-dock' in v0['dockClass'] and v0['rootMaxW'] == 'none'
              and all(v0['marks'].values()), v0)
        ctx0.close()

        # ══════════════════════ 1~4. 대표 4구간 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            pg.evaluate(NAV_JS); pg.wait_for_timeout(120)
            m = pg.evaluate(MEAS)
            perrs = len([e for e in errs if e.startswith(tag)])
            ovx_ok = (m['sw'] <= m['iw'] + 1) and (m['rootSw'] <= m['rootCw'] + 1) and (m['bodySw'] <= m['iw'] + 1)
            fullw_ok = abs(m['root']['l']) <= 0.6 and abs(m['root']['r'] - m['iw']) <= 0.6 and abs(m['root']['w'] - m['iw']) <= 0.6 and m['rootMaxW'] == 'none'
            h_ok = abs(m['root']['h'] - m['ih']) <= 1 and m['vv'] == m['ih'] and abs(m['rootCssH'] and float(m['rootCssH'].replace('px', '')) - m['ih']) <= 1
            check('v814h-1%s %s: pageerror 0 · 가로 넘침 0 · 100%% 폭(폭 %d = 화면 %d · max-width none) · 100dvh 높이(%d = visualViewport %s)' % (tag, name, m['root']['w'], m['iw'], m['root']['h'], m['vv']),
                  perrs == 0 and ovx_ok and fullw_ok and h_ok,
                  {'sw': m['sw'], 'iw': m['iw'], 'root': m['root'], 'maxW': m['rootMaxW'], 'rootCssH': m['rootCssH'], 'vv': m['vv'], 'errs': [e for e in errs if e.startswith(tag)][:2]})
            ok2 = btns_ok(m) and abs(float(m['ibPadB'].replace('px', '')) - 48) <= 1 and abs(m['root']['b'] - m['ih']) <= 1
            check('v814h-2%s %s: 48px 가상 하단 네비 바 위에 3버튼 100%% 노출(잘림 0 · bottom ≤ %d · 실제 화면 밀림 0) · 독 padding-bottom %s · 터치 가능(hit)' % (tag, name, m['ih'] - NAV_H, m['ibPadB']),
                  ok2, btn_row(m))
            res_table[name] = {'overflowX': m['sw'] - m['iw'], 'dockBottom': round(m['btns'][0]['b'], 1) if m['btns'] else None,
                               'navBarTop': m['ih'] - NAV_H, 'padB': m['ibPadB'], 'pageerror': perrs}
            pg.screenshot(path='%s/%s.png' % (SHOTS, name))
            check('v814h 캡처 %s 저장(기본 + 가상 48px 네비 바)' % name, os.path.getsize('%s/%s.png' % (SHOTS, name)) > 15000, os.path.getsize('%s/%s.png' % (SHOTS, name)))

            # ── 고정(expanded) 상태: 하단 독 잘림 0 + 아크 정상 흐름(겹침 0) ──
            pg.evaluate("() => window.__talk.applyGrabZone('pin')"); pg.wait_for_timeout(750)
            mp = pg.evaluate(MEAS)
            ok4 = btns_ok(mp) and perrs == 0 and (mp['sw'] <= mp['iw'] + 1) and abs(mp['root']['b'] - mp['ih']) <= 1
            check('v814h-4%s %s: 고정(expanded, 앱 화면 큼) 상태에서도 하단 3버튼 잘림 0(chat-floor 에 머리줄 포함) · 가로 넘침 0' % (tag, name),
                  ok4, btn_row(mp))
            pg.evaluate("() => window.__talk.openFolderArc(1, true)"); pg.wait_for_timeout(950)
            ma = pg.evaluate(MEAS)
            check('v814h-3%s %s: «만능·서류 · 더보기 ›» 알약 ↔ 레키·머리줄·말풍선 겹침 0px · 아크 정상 흐름(relative) · 높이 %dpx 온전 · 5아이콘 화면 안 · 독 3버튼 유지' % (tag, name, ma['arcH']),
                  arc_ok(ma) and btns_ok(ma) and (ma['sw'] <= ma['iw'] + 1),
                  {'pos': ma['arcCssPos'], 'arcH': ma['arcH'], 'more': ma['more'], 'rek': ma['rek'], 'head': ma['headR'], 'gz': ma['gz'],
                   'ovMoreRek': ma['ovMoreRek'], 'ovMoreHead': ma['ovMoreHead'], 'ovArcRek': ma['ovArcRek'], 'ovArcHead': ma['ovArcHead'], 'ovMoreBub': ma['ovMoreBub'],
                   'arcFit': ma['arcFit'], 'compact': ma['arcCompact'], 'items': [(i['tx'], i['t'], i['b']) for i in ma['arcItems']]})
            res_table[name]['pillOverlap'] = max(ma['ovMoreRek'], ma['ovMoreHead'], ma['ovArcRek'], ma['ovArcHead'], ma['ovMoreBub'])
            res_table[name]['arcH'] = ma['arcH']
            pg.screenshot(path='%s/%s_아크열림.png' % (SHOTS, name.replace('01_', '05_').replace('02_', '06_').replace('03_', '07_').replace('04_', '08_')))
            pg.evaluate("() => window.__talk.closeFolderArc(true)"); pg.wait_for_timeout(750)
            mc = pg.evaluate(MEAS)
            check('v814h-3%s-close %s: 아크 닫으면 앱 모니터 높이 원복(%d → %d) · 아크 숨김 · 3버튼 유지' % (tag, name, ma['app']['h'], mc['app']['h']),
                  (not mc['arcOpen']) and abs(mc['app']['h'] - mp['app']['h']) <= 3 and btns_ok(mc), {'closed_app': mc['app']['h'], 'pin_app': mp['app']['h'], 'restore': mc.get('arcFit')})

            # 기본(자동) 상태 아크 열림도 겹침 0
            pg.evaluate("() => window.__talk.applyGrabZone('auto')"); pg.wait_for_timeout(600)
            pg.evaluate("() => window.__talk.openFolderArc(0, true)"); pg.wait_for_timeout(800)
            mf = pg.evaluate(MEAS)
            check('v814h-3%s-b %s: 기본(자동) 상태 아크(출동·CCTV) 열림도 알약↔레키 겹침 0 · 아크 온전(%dpx) · 3버튼 유지' % (tag, name, mf['arcH']),
                  arc_ok(mf) and btns_ok(mf), {'arcH': mf['arcH'], 'ov': max(mf['ovMoreRek'], mf['ovMoreHead'], mf['ovArcRek'], mf['ovArcHead'], mf['ovMoreBub']), 'fit': mf['arcFit']})
            pg.evaluate("() => window.__talk.closeFolderArc(true)"); pg.wait_for_timeout(300)
            res_table[name]['pageerror'] = len([e for e in errs if e.startswith(tag)])
            ctx.close()

        # ══════════════════════ 5. safe-area env 48 / 60px (CDP) ══════════════════════
        ctx5 = new_ctx(br, 412, 900)
        pg5 = ctx5.new_page()
        pg5.on('pageerror', lambda e: errs.append('SAFE:' + str(e)[:200]))
        goto(pg5, base_url)
        pg5.evaluate(NAV_JS); pg5.wait_for_timeout(100)
        try:
            cdp = ctx5.new_cdp_session(pg5)
            cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 0, 'left': 0, 'bottom': 48, 'right': 0}})
            pg5.wait_for_timeout(250)
            sa48 = pg5.evaluate(MEAS)
            cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 0, 'left': 0, 'bottom': 60, 'right': 0}})
            pg5.wait_for_timeout(250)
            sa60 = pg5.evaluate(MEAS)
            cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 0, 'left': 0, 'bottom': 0, 'right': 0}})
            pg5.wait_for_timeout(250)
            sa0 = pg5.evaluate(MEAS)
            check('v814h-5 CDP env(safe-area-inset-bottom) 반영: 48px→독 padding %s · 60px→%s(>48 이면 env 우선) · 0px(TWA 실기기)→Android 최소 48px %s · 세 경우 모두 3버튼 잘림 0'
                  % (sa48['ibPadB'], sa60['ibPadB'], sa0['ibPadB']),
                  abs(float(sa48['ibPadB'].replace('px', '')) - 48) <= 1 and abs(float(sa60['ibPadB'].replace('px', '')) - 60) <= 0.6 and abs(float(sa0['ibPadB'].replace('px', '')) - 48) <= 1
                  and btns_ok(sa48) and btns_ok(sa60) and btns_ok(sa0) and len([e for e in errs if e.startswith('SAFE')]) == 0,
                  {'pad48': sa48['ibPadB'], 'pad60': sa60['ibPadB'], 'pad0': sa0['ibPadB'], 'b48': [b['b'] for b in sa48['btns']], 'b60': [b['b'] for b in sa60['btns']]})
        except Exception as ex:
            check('v814h-5 CDP env(safe-area-inset-bottom) 반영', False, 'CDP err: ' + str(ex)[:200])
        # 100dvh: visualViewport 높이 변화(주소창/태스크바) 동기화 — vv 820 → 독 바닥 820-48
        pg5.evaluate("""() => { window.__vvOrigDesc = Object.getOwnPropertyDescriptor(window.visualViewport, 'height'); try { Object.defineProperty(window.visualViewport, 'height', { value: 820, configurable: true }); } catch (e) {} window.dispatchEvent(new Event('resize')); }""")
        pg5.wait_for_timeout(350)
        vvd = pg5.evaluate(MEAS)
        ok_dvh = abs(vvd['root']['h'] - 820) <= 1 and btns_ok(vvd) and abs(vvd['btns'][0]['b'] - (820 - NAV_H)) <= 1
        check('v814h-5b visualViewport 높이 820(주소창·태스크바 변화) → --root-h 동기화로 root 높이 %s · 3버튼 bottom %s ≤ 820-48=772' % (vvd['root']['h'], [b['b'] for b in vvd['btns']]),
              ok_dvh, {'root': vvd['root'], 'ih': vvd['ih'], 'btns': [(b['b'], b['hit']) for b in vvd['btns']], 'padB': vvd['ibPadB']})
        ctx5.close()

        # ══════════════════════ 6~8. 음성 실패 안내 1곳 + 원인 + 재시도 ══════════════════════
        ctx6 = new_ctx(br, 412, 900)
        pg6 = ctx6.new_page()
        pg6.on('pageerror', lambda e: errs.append('VOICE:' + str(e)[:200]))
        goto(pg6, base_url)
        pg6.evaluate("""() => {
          window.__geoHookCalls = 0; window.__geoHookOpts = null;
          try { navigator.geolocation.getCurrentPosition = function (ok, err, opts) { window.__geoHookCalls++; window.__geoHookOpts = opts || null;
              try { ok({ coords: { latitude: 37.3345, longitude: 126.8636, accuracy: 8 }, timestamp: Date.now() }); } catch (e) {} }; } catch (e) {}
          window.__gumHookCalls = 0; window.__gumFail = 'NotAllowedError'; window.__gumLastC = null;
          const md = navigator.mediaDevices; const prev = md.getUserMedia.bind(md);
          md.getUserMedia = function (c) { window.__gumHookCalls++; window.__gumLastC = c;
            if (window.__gumFail) { const n = window.__gumFail; const m = (n === 'NotAllowedError') ? 'Permission denied' : 'Could not start audio source';
              return Promise.reject(new DOMException(m, n)); }
            return prev(c); };
          return true; }""")
        pg6.click('#micBtn'); pg6.wait_for_timeout(900)
        VCHK = r"""() => { const q = s => document.querySelector(s);
          const tx = q('#voiceFallbackTx'), bar = q('#voiceFallbackBar'), small = tx ? tx.querySelector('small.tr-vfb-cause') : null;
          const st = q('#rekkiStatus');
          const vis = Array.from(document.querySelectorAll('body *')).filter(e => /음성이 잠시 안 돼요/.test(e.textContent || '') && !Array.from(e.children).some(c => /음성이 잠시 안 돼요/.test(c.textContent || '')) && !!(e.offsetWidth || e.offsetHeight));
          const cs = small ? getComputedStyle(small) : null, cp = tx ? getComputedStyle(tx) : null;
          const br = bar.getBoundingClientRect(), ib = q('#inputBar').getBoundingClientRect();
          return { barHidden: bar.hidden, barVisible: !!(bar.offsetWidth || bar.offsetHeight), barTop: Math.round(br.top), barBottom: Math.round(br.bottom), inputTop: Math.round(ib.top),
            tx: tx ? tx.textContent : '', small: small ? small.textContent : null, smallFs: cs ? parseFloat(cs.fontSize) : null, txFs: cp ? parseFloat(cp.fontSize) : null,
            visCount: vis.length, visTexts: vis.map(e => (e.textContent || '').trim().slice(0, 90)), status: st ? st.textContent : '',
            statusHasMsg: !!(st && /음성이 잠시 안 돼요/.test(st.textContent || '')),
            vfb: window.__talkVoiceFallback || null, micErr: window.__talkMicErr || null, gum: window.__gumHookCalls, lastC: window.__gumLastC,
            rec: window.__talk.state.rec, cont: window.__talk.state.continuous, retry: window.__talkVoiceRetry || 0,
            geo: window.__talkGeoRetry || null, geoCalls: window.__geoHookCalls, geoOpts: window.__geoHookOpts,
            zero: window.__talkZeroMode || null, zeroLS: (() => { try { return localStorage.getItem('rk_zero_mode_v1'); } catch (e) { return null; } })(),
            reused: window.__talkMicReused || 0, fbShown: window.__talkVoiceFallbackShow === true, stateZero: window.__talk.state.zeroMode === true }; }"""
        v1 = pg6.evaluate(VCHK)
        ok_v1 = ((not v1['barHidden']) and v1['barVisible'] and '음성이 잠시 안 돼요' in v1['tx'] and v1['small'] and 'NotAllowedError' in v1['small'] and '크롬 권한 확인' in v1['small']
                 and v1['smallFs'] is not None and v1['txFs'] is not None and v1['smallFs'] < v1['txFs']
                 and v1['visCount'] == 1 and ('음성이 잠시 안 돼요' in v1['visTexts'][0]) and (not v1['statusHasMsg']) and ('음성이 잠시 안 돼요' not in v1['status'])
                 and v1['vfb'] and v1['vfb'].get('shown') is True and v1['vfb'].get('reason') == 'mic-denied'
                 and v1['barBottom'] <= v1['inputTop'] + 1 and v1['gum'] == 1)
        check('v814h-6 Mic NotAllowedError → 입력창 위 주황 [다시 말로 하기] 바 «1곳»에만 표시(음성이 잠시 안 돼요 문구 요소 %d개 · 레키 아래 상태줄 중복 0: «%s») · 원인 괄호 «%s» 작게(%.1fpx < %.1fpx) · 바가 입력창 위(barBottom %d ≤ inputTop %d)'
              % (v1['visCount'], v1['status'], v1['small'], v1['smallFs'] or 0, v1['txFs'] or 0, v1['barBottom'], v1['inputTop']),
              ok_v1, v1)
        pg6.screenshot(path=SHOTS + '/09_음성실패_원인표시_412x900.png')
        check('v814h 캡처 09 저장(음성 실패 — 입력창 위 주황 바 1곳 + 실제 원인 괄호)', os.path.getsize(SHOTS + '/09_음성실패_원인표시_412x900.png') > 10000, os.path.getsize(SHOTS + '/09_음성실패_원인표시_412x900.png'))

        # 재시도: 0원 모드 실패 플래그를 심어 두고 → [다시 말로 하기] → 새 getUserMedia({audio:true}) · 새 위치 요청 · 플래그 정리 · 녹음 시작
        pg6.evaluate("() => { try { window.__talk.state.zeroMode = true; window.__talk.state.zeroReason = 'quota'; localStorage.setItem('rk_zero_mode_v1', JSON.stringify({ at: Date.now(), reason: 'quota' })); window.__talkZeroMode = { on: true, reason: 'quota', at: Date.now() }; } catch (e) {} }")
        pg6.wait_for_timeout(200)
        zpre = pg6.evaluate("() => ({ zero: { on: window.__talk.state.zeroMode === true, reason: window.__talk.state.zeroReason || '' }, ls: (() => { try { return localStorage.getItem('rk_zero_mode_v1'); } catch (e) { return null; } })() })")
        pg6.evaluate("() => { window.__gumFail = null; }")
        gum_before = pg6.evaluate("() => window.__gumHookCalls")
        pg6.click('#voiceRetryBtn'); pg6.wait_for_timeout(1700)
        v2 = pg6.evaluate(VCHK)
        ok_v2 = (zpre['zero'] and zpre['zero'].get('on') is True and zpre['ls'] is not None and zpre['zero'].get('reason') == 'quota'
                 and v2['barHidden'] is True and v2['visCount'] == 0 and v2['gum'] > gum_before and v2['lastC'] and (v2['lastC'].get('audio') is not None)
                 and v2['geoCalls'] >= 1 and v2['geoOpts'] and v2['geoOpts'].get('maximumAge') == 0
                 and v2['geo'] and v2['geo'].get('ok') is True
                 and v2['retry'] == 1 and v2['zero'] and v2['zero'].get('on') is False and v2['zeroLS'] is None and v2['stateZero'] is False
                 and v2['rec'] is True and v2['reused'] == 0 and v2['fbShown'] is False)
        check('v814h-7 [다시 말로 하기] → 새 getUserMedia({audio:true}) 재시도(calls %s→%s · constraints %s) · 새 위치 요청(getCurrentPosition calls %s · maximumAge 0 · ok) · 0원 모드 실패 플래그 정리(LS %s→null) · 녹음 시작(rec %s) · 재사용 0 · 바 숨김'
              % (gum_before, v2['gum'], (v2['lastC'] or {}).get('audio'), v2['geoCalls'], str(zpre['ls'])[:30], v2['rec']),
              ok_v2, {'v1gum': gum_before, 'v2gum': v2['gum'], 'lastC': v2['lastC'], 'geo': v2['geo'], 'geoOpts': v2['geoOpts'], 'zero': v2['zero'], 'zeroLS': v2['zeroLS'], 'vfb': v2['vfb'], 'rec': v2['rec'], 'cont': v2['cont'], 'retry': v2['retry'], 'reused': v2['reused'], 'barHidden': v2['barHidden']})

        # 녹음 종료 후 두 번째 실패(NotReadableError) — 원인 «다른 앱 마이크 사용 중» 1곳
        pg6.evaluate("() => { try { window.__talk.stopRec('tap'); } catch (e) {} }")
        pg6.wait_for_timeout(900)
        pg6.evaluate("() => { if (window.__talk.state.continuous) window.__talk.setContinuous(false); }")
        pg6.wait_for_timeout(700)
        pg6.evaluate("() => { window.__gumFail = 'NotReadableError'; }")
        pg6.click('#micBtn'); pg6.wait_for_timeout(900)
        v3 = pg6.evaluate(VCHK)
        ok_v3 = ((not v3['barHidden']) and v3['visCount'] == 1 and v3['small'] and 'NotReadableError' in v3['small'] and '다른 앱 마이크 사용 중' in v3['small']
                 and (not v3['statusHasMsg']) and v3['vfb'] and v3['vfb'].get('cause') and 'NotReadableError' in v3['vfb'].get('cause'))
        check('v814h-8 Mic NotReadableError → 같은 1곳 주황 바에 «%s» · 레키 아래 중복 0 · cause %s' % (v3['small'], (v3['vfb'] or {}).get('cause')),
              ok_v3, {'visCount': v3['visCount'], 'tx': v3['tx'], 'small': v3['small'], 'status': v3['status'], 'vfb': v3['vfb']})
        pg6.evaluate("() => { window.__gumFail = null; }")
        pg6.click('#voiceRetryBtn'); pg6.wait_for_timeout(1200)
        v4 = pg6.evaluate(VCHK)
        check('v814h-8b 두 번째 [다시 말로 하기]도 성공(실패 캐시 없음) — 바 숨김 %s · 녹음 중 %s · gum %s · geo %s' % (v4['barHidden'], v4['rec'], v4['gum'], v4['geoCalls']),
              v4['barHidden'] is True and v4['rec'] is True and v4['gum'] > v3['gum'], {'gum': v4['gum'], 'geo': v4['geoCalls'], 'vfb': v4['vfb'], 'zero': v4['zero']})
        pg6.evaluate("() => { try { window.__talk.stopRec('tap'); if (window.__talk.state.continuous) window.__talk.setContinuous(false); } catch (e) {} }")
        pg6.wait_for_timeout(500)
        ctx6.close()

        # ══════════════════════ LIVE CDN sha256 ══════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814h-11 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
