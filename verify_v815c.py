# -*- coding: utf-8 -*-
"""v815c 검증 — 24시 고객 앱(talk.html)
  사장님 원문: "요금표에 들어와서 좌우 스와이프 하게 되면 동의서도 우측으로 쓰면 동의서, 좌측으로 쓰면 표준요금표
               계산서 같이 볼 수 있게끔 좌우 스와이프 기능을 화면에다가 화살표로 표시를 해 주고,
               쓸어서 넘기면 전면 다 화면이 열려 있는 상태로 넘어가게끔."
  ① 100% 풀화면 확장 서류 뷰어(.ds-full) 좌·우 세로 중앙 가장자리 반투명 유리 화살표 ‹ / › (32px · 소형 28px · backdrop-filter none)
     + 상단 헤더 현재 위치 배지 #dsFullPg (1/3 · 2/3 · 3/3)
  ② 순서 고정: 구난동의서(0) ↔ 표준 요금표(1) ↔ 표준요금 계산서(2)
     · 요금표에서 우 스와이프(dx>0)/‹ 탭 → 동의서 · 좌 스와이프(dx<0)/› 탭 → 계산서 (100% 풀화면 유지)
     · 동의서는 ‹ 숨김(is-off), 계산서는 › 숨김(is-off)
  ③ 한 손가락 가로 스와이프(|dx|≥60 && |dx|>|dy|×1.4)만 전환
     · 제외: 두 손가락 핀치(scale>1.05 확대 포함) · 세로 스크롤 · input/textarea/select/button · 서명 패드 · resize 영역
     · 전환 시 짧은 슬라이드/페이드(.ds-in-r/.ds-in-l) · 새로 연 서류 맨 위(scrollTop=0)
  ④ ds-full 안에서 몇 번을 넘겨도 history 'dsf' 겹 1겹 — 뒤로가기 1번 = 확장만 닫히고 보던 서류 유지 · 2번 = 홈 복귀
  ⑤ 4규격(360×780 · 412×900 · 674×841 · 841×674) + LIVE CDN sha256
  사용: python3 verify_v815c.py          (로컬)
        LIVE=1 python3 verify_v815c.py   (실서버 + CDN sha256)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815c'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8895
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815c&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815c&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_확장_요금표_좌우화살표_412x900.png'
S02 = SHOTS + '/02_확장_스와이프후_동의서_412x900.png'
S03 = SHOTS + '/03_확장_스와이프후_계산서_412x900.png'
S04 = SHOTS + '/04_확장_요금표_소형폰_360x780.png'
S05 = SHOTS + '/05_확장_요금표_폴드세로_674x841.png'
S06 = SHOTS + '/06_뒤로가기1_확장닫힘_계산서유지_412x900.png'

fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1200]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)


MEAS = r"""() => {
  const q = s => document.querySelector(s);
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return { t: Math.round(b.top * 10) / 10, b: Math.round(b.bottom * 10) / 10, l: Math.round(b.left * 10) / 10, r: Math.round(b.right * 10) / 10,
      w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10,
      op: cs.opacity, vis: cs.visibility, pe: cs.pointerEvents, bg: cs.backgroundColor, bf: cs.backdropFilter || cs.webkitBackdropFilter,
      disp: cs.display, fs: cs.fontSize, anim: cs.animationName, color: cs.color, radius: cs.borderTopLeftRadius, z: cs.zIndex }; };
  const root = q('#talkRoot');
  const full = q('#dsFull');
  const body = q('#dsFullBody');
  const dsfull = window.__talkDSFull || {};
  const par = e => e && e.parentElement ? (e.parentElement.id || String(e.parentElement.className || '').slice(0, 40)) : null;
  return {
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    view: window.__talk.state.view, page: window.__talk.dsState.page,
    full: window.__talk.dsFullIsOpen(), kind: dsfull.kind || '', fullHidden: full ? full.hidden : null,
    dskindAttr: full ? (full.getAttribute('data-dskind') || '') : '', rootCls: root ? root.className : '',
    navPath: (window.__talkNavPath || []).slice(), navDepth: window.__talkNavDepth || 0,
    title: (q('#dsFullTitle') || {}).textContent || '', subDisp: q('#dsFullSub') ? getComputedStyle(q('#dsFullSub')).display : null,
    pg: (q('#dsFullPg') || {}).textContent || '', pgR: R(q('#dsFullPg')),
    prev: R(q('#dsFullPrev')), next: R(q('#dsFullNext')),
    prevOff: q('#dsFullPrev') ? q('#dsFullPrev').classList.contains('is-off') : null,
    nextOff: q('#dsFullNext') ? q('#dsFullNext').classList.contains('is-off') : null,
    prevAria: q('#dsFullPrev') ? q('#dsFullPrev').getAttribute('aria-disabled') : null,
    nextAria: q('#dsFullNext') ? q('#dsFullNext').getAttribute('aria-disabled') : null,
    prevTxt: q('#dsFullPrev') ? q('#dsFullPrev').textContent.trim() : '', nextTxt: q('#dsFullNext') ? q('#dsFullNext').textContent.trim() : '',
    fullR: R(full), hdR: R(q('.ds-full-hd')), bodyR: R(body),
    scrollTop: body ? Math.round(body.scrollTop) : null, bodySH: body ? body.scrollHeight : null, bodyCH: body ? body.clientHeight : null,
    slotCls: q('#dsFullSlot') ? q('#dsFullSlot').className : '',
    consParent: par(q('#dsConsentPaper')), feeParent: par(q('#dsFeeWrap')), invParent: par(q('#dsInvoicePaper')),
    pgnum: (q('#dsPgNum') || {}).textContent || '',
    zoom: window.__talk.dsFullZoomState ? window.__talk.dsFullZoomState() : null,
    zoomChip: q('#dsFullZoom') ? q('#dsFullZoom').textContent.trim() : '',
    pager: window.__talkDSFullPager || null,
    swipeStart: window.__talkDSFullSwipeStart || null, swipeLast: window.__talkDSFullSwipeLast || null,
    swipes: window.__talkDSFullSwipes || 0, swipeOk: window.__talkDSFullSwipeOk || 0,
    switchInfo: window.__talkDSFullSwitch || null,
    prevTblDisp: (() => { const t = q('#dsTowTbl'); return t ? getComputedStyle(t).display : null; })()
  };
}"""


def shot(pg, path):
    pg.screenshot(path=path)


def swipe(cdp, x0, y0, x1, y1, n=8, gap=16):
    """한 손가락 스와이프(CDP 실제 터치 파이프라인)"""
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0, 'id': 1}]})
    time.sleep(0.04)
    for i in range(1, n + 1):
        t = i / float(n)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * t, 'y': y0 + (y1 - y0) * t, 'id': 1}]})
        time.sleep(gap / 1000.0)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def pinch(cdp, cx, cy, d_from, d_to, n=12, gap=28):
    """두 손가락 핀치(CDP 실제 터치 파이프라인)"""
    def tp(d):
        return [{'x': cx - d, 'y': cy, 'id': 1}, {'x': cx + d, 'y': cy, 'id': 2}]
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': tp(d_from)})
    time.sleep(0.06)
    for i in range(1, n + 1):
        d = d_from + (d_to - d_from) * (i / float(n))
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': tp(d)})
        time.sleep(gap / 1000.0)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def safe_point(pg, x, y0):
    """확장 문서 본문(#dsFullBody) 안에서 입력칸·버튼·서명 패드·resize 영역이 아닌 안전한 터치 시작점.
    Chrome 터치 보정(touch adjustment: 가까운 입력칸으로 대상을 바꿔 잡음)을 피해 위아래 ±24px 여유까지 확인한다."""
    return pg.evaluate("""([x, y0]) => {
      const SEL = 'input, textarea, select, button, a, label, canvas, #cnSignWrap, #cnSignClear, .ds-signwrap, .ds-sig-pad, .ds-sigpad, #dsSigPad, #dsSigModal, #dsSheet, #dsNote, #dsFullPrev, #dsFullNext';
      const excl = tg => {
        if (!tg || !tg.closest) return true;
        if (tg.closest(SEL)) return true;
        let el = tg;
        while (el && el.id !== 'dsFullBody') {
          if (el.nodeType === 1) {
            const cs = getComputedStyle(el);
            if (cs && cs.resize && cs.resize !== 'none') return true;
            if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
          }
          el = el.parentElement;
        }
        return false;
      };
      const okAt = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('#dsFullBody') && !excl(e); };
      const h = innerHeight;
      for (let d = 0; d <= 320; d += 12) {
        const ys = d === 0 ? [y0] : [y0 + d, y0 - d];
        for (const yy of ys) {
          const y = Math.round(Math.max(70, Math.min(h - 24, yy)));
          if (okAt(x, y) && okAt(x, y - 12) && okAt(x, y + 12) && okAt(x, y - 24) && okAt(x, y + 24)) {
            const e = document.elementFromPoint(x, y);
            return { x: Math.round(x), y: y, tag: e.tagName, cls: String(e.className || '').slice(0, 30) };
          }
        }
      }
      return null;
    }""", [x, y0])


def body_swipe(pg, cdp, w, y0, right=True, dist=None, dy=0, n=8):
    """본문 안전한 지점에서 한 손가락 가로 스와이프(우: dx>0 / 좌: dx<0)"""
    x0 = int(w * (0.20 if right else 0.80))
    d = dist if dist is not None else max(170, int(w * 0.5))
    pt = safe_point(pg, x0, y0)
    if not pt:
        return None
    x1 = pt['x'] + (d if right else -d)
    x1 = max(6, min(w - 6, x1))
    swipe(cdp, pt['x'], pt['y'], x1, pt['y'] + dy, n=n)
    return pt


def alpha_of(bg):
    m = re.search(r'rgba?\(([^)]+)\)', bg or '')
    if not m:
        return None
    parts = [x.strip() for x in m.group(1).split(',')]
    if len(parts) < 4:
        return 1.0
    try:
        return float(parts[3])
    except Exception:
        return None


def arrows_state_ok(m):
    """화살표가 보여야 하는 상태(요금표 2/3): 좌·우 둘 다 보이고 반투명 유리 · blur none · 얇은 폭 · 세로 중앙 · 가장자리"""
    p, n = m.get('prev'), m.get('next')
    if not p or not n:
        return False
    vw, vh = m['vw'], m['vh']
    cy_l, cy_r = (p['t'] + p['b']) / 2.0, (n['t'] + n['b']) / 2.0
    al, ar = alpha_of(p['bg']), alpha_of(n['bg'])
    return (m['prevOff'] is False and m['nextOff'] is False and m['prevAria'] == 'false' and m['nextAria'] == 'false'
            and p['disp'] == 'flex' and n['disp'] == 'flex' and p['vis'] == 'visible' and n['vis'] == 'visible'
            and float(p['op']) >= 0.99 and float(n['op']) >= 0.99 and p['pe'] != 'none' and n['pe'] != 'none'
            and 26 <= p['w'] <= 34 and 26 <= n['w'] <= 34 and 54 <= p['h'] <= 90 and 54 <= n['h'] <= 90
            and abs(cy_l - vh / 2.0) <= 2.5 and abs(cy_r - vh / 2.0) <= 2.5
            and p['l'] <= 6 and p['r'] <= 60 and n['r'] >= vw - 6 and n['l'] >= vw - 60
            and p['bf'] in ('none', None) and n['bf'] in ('none', None)
            and al is not None and 0.12 <= al <= 0.6 and ar is not None and 0.12 <= ar <= 0.6
            and p['color'] == 'rgb(255, 255, 255)' and n['color'] == 'rgb(255, 255, 255)')


def arrow_off_ok(a):
    return bool(a) and float(a['op']) <= 0.05 and a['vis'] == 'hidden' and a['pe'] == 'none'


def arrow_on_ok(a):
    return bool(a) and float(a['op']) >= 0.99 and a['vis'] == 'visible' and a['pe'] != 'none'


def full_ok(m):
    f = m.get('fullR')
    return (m['full'] is True and 'ds-full' in (m['rootCls'] or '').split() and f is not None
            and abs(f['t']) <= 1 and abs(f['l']) <= 1 and abs(f['r'] - m['vw']) <= 1 and abs(f['b'] - m['vh']) <= 1)


def badge_ok(m, num, name_part):
    pg, hd = m.get('pgR'), m.get('hdR')
    if not pg or not hd:
        return False
    return (m['pg'] == num and name_part in m['title'] and pg['w'] >= 24 and pg['h'] >= 18 and pg['disp'] != 'none'
            and pg['vis'] == 'visible' and float(pg['op']) >= 0.99
            and pg['t'] >= hd['t'] - 1 and pg['b'] <= hd['b'] + 1 and pg['l'] >= hd['l'] and pg['r'] <= hd['r']
            and pw_ok(m, pg))


def pw_ok(m, pg):
    # 배지가 헤더 안에서 제목·100% 칩과 겹치지 않고 보임(가로 넘침 0)
    return m['sw'] <= m['vw'] + 1 and pg['w'] <= 60


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)
    st = {'ytq': [], 'intentResp': {'ok': True, 'intent': 'chat', 'command': '', 'confidence': 0.9, 'corrected': ''}}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if '/api/tts' in u: route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/yt-search' in u: route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []})); return
        if '/api/geo/where' in u: route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if '/api/intent' in u: route.fulfill(status=200, content_type='application/json', body=json.dumps(st['intentResp'], ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네', 'intent': 'chat', 'command': '', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, hh):
        ctx = br.new_context(viewport={'width': w, 'height': hh}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        pats = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**', 'https://photon.komoot.io/**']
        for pat in pats:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg, url):
        pg.goto(url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2300)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []
        res_table = {}

        # ══════════════════════ 0. 버전 태그 · 정적 마커 ══════════════════════
        ctx0 = new_ctx(br, 412, 900)
        pg0 = ctx0.new_page()
        pg0.on('pageerror', lambda e: errs.append('V0:' + str(e)[:240]))
        goto(pg0, base_url)
        v0 = pg0.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = '', tm = '', tc = '', th = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); th = await (await fetch('talk.html?t=' + Date.now())).text(); } catch (e) {}
          const iC = tc.lastIndexOf('v815c —'); const cblock = iC >= 0 ? tc.slice(iC) : '';
          return { js, css, camJs, camCss,
            cache: sw.includes("var CACHE = 'rekka-24h-v815c'"),
            core: sw.includes("'./talk.html?v=815c'") && sw.includes("'./assets/talk-mode.css?v=815c'") && sw.includes("'./assets/talk-mode.js?v=815c'")
              && sw.includes("'./assets/rk-docscan-v655.js?v=815c'") && sw.includes("'./assets/rk-clean-v655.css?v=815c'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815c'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=815c'"),
            swNote: sw.indexOf('v815c — 2026-12-21') >= 0,
            m568: th.includes('assets/boot/m56854.js?v=815c'),
            bundle: tm.includes('assets/rk-docscan-v655.js?v=815c') && tm.includes('assets/rk-clean-v655.css?v=815c') && tm.includes('assets/rk-cctv-v813.css?v=815c'),
            oldTag: th.includes('?v=815b'),
            html: {
              prev: th.includes('class="ds-full-arrow ds-full-prev" id="dsFullPrev"'),
              next: th.includes('class="ds-full-arrow ds-full-next" id="dsFullNext"'),
              pg: th.includes('class="ds-full-pg" id="dsFullPg"'),
              htmlPrevChar: th.includes('id="dsFullPrev"') && th.includes('>‹</button>') && th.includes('>›</button>')
            },
            cssBlock: cblock,
            cssMarks: {
              arrow: cblock.includes('.ds-full-arrow{') && cblock.includes('position:absolute') && cblock.includes('top:50%'),
              width: cblock.includes('width:32px') && cblock.includes('width:28px'),
              glass: cblock.includes('rgba(8,36,66,.32)') && cblock.includes('backdrop-filter:none'),
              off: cblock.includes('.ds-full-arrow.is-off{opacity:0;pointer-events:none;visibility:hidden}'),
              badge: cblock.includes('.ds-full-hd .ds-full-pg{'),
              anim: cblock.includes('@keyframes dsFullInR') && cblock.includes('@keyframes dsFullInL') && cblock.includes('.ds-full-slot.ds-in-r') && cblock.includes('.ds-full-slot.ds-in-l')
            },
            marks: {
              order: tm.includes("var DS_FULL_ORDER = ['consent', 'fee', 'invoice'];"),
              go: tm.includes('function dsFullGo(kind, opts)') && tm.includes('function dsFullStep(step, opts)') && tm.includes('function dsFullPagerUi()'),
              silent: tm.includes('try { dsCloseFull(true); } catch (eFg2) {}') && tm.includes('try { dsSetPage(ti); } catch (eFg3) {}'),
              top: tm.includes('var body = dsEls.fullBody; if (body) body.scrollTop = 0;'),
              d60: tm.includes('if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;'),
              one: tm.includes("if (!e.touches || e.touches.length !== 1) { dsFsw.multi = true; return; }"),
              zoomBlock: tm.includes('if (dsf.zoom && (dsf.zoom.scale > 1.05 || dsf.zoom.pinch)) return;') && tm.includes('if (dsf.zoom && dsf.zoom.scale > 1.05) return;'),
              excl: tm.includes('function dsFullSwipeExcluded(tg)') && tm.includes("tg.closest('input, textarea, select, button, a, label, canvas, #cnSignWrap, #cnSignClear, .ds-signwrap, .ds-sig-pad, .ds-sigpad, #dsSigPad, #dsSigModal, #dsSheet, #dsNote')") && tm.includes("cs.resize !== 'none'"),
              vertical: tm.includes('if (Math.abs(mdy) > 16 && Math.abs(mdy) > Math.abs(mdx) * 1.15) dsFsw.ok = false;'),
              arrowsClick: tm.includes("if (t.closest('#dsFullPrev')) { if (dsf.open) { dsClick('tok'); dsFullStep(-1, { dir: -1 }); } return; }") && tm.includes("if (t.closest('#dsFullNext')) { if (dsf.open) { dsClick('tok'); dsFullStep(1, { dir: 1 }); } return; }"),
              pagerUi: tm.includes("try { dsFullPagerUi(); } catch (ePgu0) {}") && tm.includes("try { dsFullPagerUi(); } catch (ePgu1) {}")
            } }; }""")
        cblock = v0.get('cssBlock') or ''
        strip = re.sub(r'/\*.*?\*/', '', cblock, flags=re.S)
        bf_vals = [x.strip().lower() for x in re.findall(r'backdrop-filter\s*:\s*([^;}]+)', strip)]
        blur0 = bool(bf_vals) and all(x.startswith('none') for x in bf_vals)
        ok0 = ('talk-mode.js?v=815c' in v0['js'] and 'talk-mode.css?v=815c' in v0['css'] and 'rk-talk-cam-v803.js?v=815c' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815c' in v0['camCss']
               and v0['cache'] and v0['core'] and v0['swNote'] and v0['m568'] and v0['bundle'] and not v0['oldTag']
               and all(v0['html'].values()) and all(v0['cssMarks'].values()) and blur0 and all(v0['marks'].values()))
        check('v815c-0 버전 태그·정적 마커: talk-mode.css/js?v=815c · rk-talk-cam-v803?v=815c · m56854?v=815c · sw CACHE rekka-24h-v815c + CORE + v815c 주석 · '
              'HTML 좌우화살표 #dsFullPrev/#dsFullNext/배지 #dsFullPg · CSS .ds-full-arrow(32/28px·rgba(8,36,66,.32)·is-off·ds-in-r/l·backdrop-filter none) · '
              'JS DS_FULL_ORDER·dsFullGo/Step/PagerUi·silent dsCloseFull(true)+dsSetPage·|dx|≥60 & >|dy|×1.4·1손가락·확대(>1.05) 차단·제외(input/textarea/select/button/canvas/resize)',
              ok0, {'marks': v0['marks'], 'cssMarks': v0['cssMarks'], 'html': v0['html'], 'blur0': blur0, 'bf': bf_vals[:4], 'js': v0['js'][-40:], 'css': v0['css'][-46:], 'cache': v0['cache'], 'core': v0['core'], 'swNote': v0['swNote'], 'm568': v0['m568'], 'bundle': v0['bundle'], 'oldTag': v0['oldTag']})
        ctx0.close()

        # ══════════════════════ 1. 4규격 — 화살표·스와이프·제외·history ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            is412 = (w == 412 and hh == 900)
            is360 = (w == 360 and hh == 780)
            is674 = (w == 674 and hh == 841)
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            m0 = pg.evaluate("() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth })")
            pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(950)
            pg.evaluate("() => window.__talk.dsSelectCell(1, 25, false)"); pg.wait_for_timeout(380)
            pg.click('.ds-kmbar .ds-openbig'); pg.wait_for_timeout(850)
            cdp = ctx.new_cdp_session(pg)

            # ── 1) 확장 요금표 + 좌우 화살표 + 배지 2/3 ──
            s0 = pg.evaluate(MEAS)
            badge0 = badge_ok(s0, '2/3', '표준 요금표')
            check('v815c-1%s %s: 확장 요금표 100%% 풀화면 — 좌우 화살표 ‹/› 보임(폭 %s/%s · 높이 %s · 세로중앙 %s/%s≈%s · 좌 %s~%s · 우 %s~%s · rgba α %.2f/%.2f · blur %s) · 배지 «%s»(%s) · feeWrap %s · nav %s(%s겹) · overflow %s≤%s' %
                  (tag, name, s0['prev']['w'] if s0['prev'] else None, s0['next']['w'] if s0['next'] else None, s0['prev']['h'] if s0['prev'] else None,
                   round((s0['prev']['t'] + s0['prev']['b']) / 2, 1) if s0['prev'] else None, round((s0['next']['t'] + s0['next']['b']) / 2, 1) if s0['next'] else None, hh / 2.0,
                   s0['prev']['l'] if s0['prev'] else None, s0['prev']['r'] if s0['prev'] else None, s0['next']['l'] if s0['next'] else None, s0['next']['r'] if s0['next'] else None,
                   alpha_of(s0['prev']['bg']) if s0['prev'] else 0, alpha_of(s0['next']['bg']) if s0['next'] else 0, (s0['prev'] or {}).get('bf'), s0['pg'], s0['title'],
                   s0['feeParent'], s0['navPath'], s0['navDepth'], s0['sw'], s0['vw']),
                  (full_ok(s0) and s0['kind'] == 'fee' and s0['page'] == 1 and s0['feeParent'] == 'dsFullSlot' and 'is-fee' in s0['slotCls']
                   and s0['dskindAttr'] == 'fee' and s0['navPath'] == ['v:docset', 'dsf'] and s0['navDepth'] == 2
                   and arrows_state_ok(s0) and badge0 and s0['prevTxt'] == '‹' and s0['nextTxt'] == '›' and s0['sw'] <= s0['vw'] + 1),
                  {'prev': s0['prev'], 'next': s0['next'], 'pg': s0['pg'], 'pgR': s0['pgR'], 'nav': s0['navPath'], 'slot': s0['slotCls'], 'zoom': s0['zoom'], 'pager': s0['pager']})
            if is412:
                shot(pg, S01)
            if is360:
                shot(pg, S04)
            if is674:
                shot(pg, S05)

            # ── 2) ‹ 탭: 요금표 → 동의서 (스크롤 내려 둔 채 → 맨 위로) ──
            pg.evaluate("() => { const b = document.getElementById('dsFullBody'); b.scrollTop = Math.min(280, Math.max(0, b.scrollHeight - b.clientHeight)); }"); pg.wait_for_timeout(200)
            before2 = pg.evaluate("() => document.getElementById('dsFullBody').scrollTop")
            pg.click('#dsFullPrev'); pg.wait_for_timeout(720)
            s1 = pg.evaluate(MEAS)
            check('v815c-2%s %s: ‹ 탭 → 구난동의서 (100%% 풀화면 유지) — kind %s · page %s · 배지 «%s» · 제목 «%s» · ‹ 숨김(op %.2f · %s · %s) · › 보임(%s) · scrollTop %s→%s · consPaper %s · slot «%s» · nav %s(%s겹)' %
                  (tag, name, s1['kind'], s1['page'], s1['pg'], s1['title'], float(s1['prev']['op']), s1['prev']['vis'], s1['prev']['pe'],
                   arrow_on_ok(s1['next']), round(before2), s1['scrollTop'], s1['consParent'], s1['slotCls'], s1['navPath'], s1['navDepth']),
                  (full_ok(s1) and s1['kind'] == 'consent' and s1['page'] == 0 and s1['consParent'] == 'dsFullSlot' and 'is-fee' not in s1['slotCls']
                   and s1['dskindAttr'] == 'consent' and s1['navPath'] == ['v:docset', 'dsf'] and s1['navDepth'] == 2
                   and arrow_off_ok(s1['prev']) and s1['prevOff'] is True and s1['prevAria'] == 'true' and arrow_on_ok(s1['next']) and s1['nextOff'] is False
                   and badge_ok(s1, '1/3', '구난동의서') and s1['scrollTop'] == 0 and before2 > 0 and s1['sw'] <= s1['vw'] + 1),
                  {'prev': s1['prev'], 'next': s1['next'], 'pg': s1['pg'], 'title': s1['title'], 'scrollTop': s1['scrollTop'], 'before': before2, 'nav': s1['navPath']})

            # ── 3) › 탭: 동의서 → 요금표 → 계산서 (계산서에서 › 숨김) ──
            pg.click('#dsFullNext'); pg.wait_for_timeout(620)
            s2 = pg.evaluate(MEAS)
            pg.click('#dsFullNext'); pg.wait_for_timeout(620)
            s3 = pg.evaluate(MEAS)
            check('v815c-3%s %s: › 탭 연속 — 동의서→요금표(kind %s · page %s · 배지 «%s» · 양쪽 화살표 %s/%s) → 계산서(kind %s · page %s · 배지 «%s» · › 숨김 %s · ‹ 보임 %s · invPaper %s) · nav %s(%s겹) · 가로 넘침 0' %
                  (tag, name, s2['kind'], s2['page'], s2['pg'], arrow_on_ok(s2['prev']), arrow_on_ok(s2['next']),
                   s3['kind'], s3['page'], s3['pg'], arrow_off_ok(s3['next']), arrow_on_ok(s3['prev']), s3['invParent'], s3['navPath'], s3['navDepth']),
                  (full_ok(s2) and s2['kind'] == 'fee' and s2['page'] == 1 and s2['feeParent'] == 'dsFullSlot' and arrows_state_ok(s2) and badge_ok(s2, '2/3', '표준 요금표')
                   and full_ok(s3) and s3['kind'] == 'invoice' and s3['page'] == 2 and s3['invParent'] == 'dsFullSlot' and s3['dskindAttr'] == 'invoice'
                   and arrow_off_ok(s3['next']) and s3['nextOff'] is True and s3['nextAria'] == 'true' and arrow_on_ok(s3['prev']) and s3['prevOff'] is False
                   and badge_ok(s3, '3/3', '계산서') and s3['navPath'] == ['v:docset', 'dsf'] and s3['navDepth'] == 2 and s3['sw'] <= s3['vw'] + 1),
                  {'s2': {'kind': s2['kind'], 'pg': s2['pg'], 'nav': s2['navPath']}, 's3': {'kind': s3['kind'], 'pg': s3['pg'], 'next': s3['next'], 'prev': s3['prev'], 'nav': s3['navPath']}})

            # ── 4) 마지막 장(계산서)에서 › 다시 눌러도 넘어가지 않음 · 첫 장(동의서)에서 ‹ 도 무시 ──
            cnt_before = s3['switchInfo']['count'] if s3.get('switchInfo') else 0
            pg.evaluate("() => document.getElementById('dsFullNext').click()"); pg.wait_for_timeout(350)
            s3b = pg.evaluate(MEAS)
            pg.evaluate("() => { window.__talk.dsFullStep(-1); window.__talk.dsFullStep(-1); }"); pg.wait_for_timeout(500)
            s1b = pg.evaluate(MEAS)
            pg.evaluate("() => document.getElementById('dsFullPrev').click()"); pg.wait_for_timeout(350)
            s1c = pg.evaluate(MEAS)
            check('v815c-4%s %s: 끝 장 가드 — 계산서에서 › 무시(계산서 유지 %s · count %s→%s) · 동의서에서 ‹ 무시(동의서 유지 %s) · 두 번 넘겨도 nav %s(%s겹)' %
                  (tag, name, s3b['kind'], cnt_before, (s3b.get('switchInfo') or {}).get('count'), s1c['kind'], s1c['navPath'], s1c['navDepth']),
                  (s3b['kind'] == 'invoice' and full_ok(s3b) and (s3b.get('switchInfo') or {}).get('count') == cnt_before
                   and s1b['kind'] == 'consent' and s1c['kind'] == 'consent' and full_ok(s1c) and s1c['navPath'] == ['v:docset', 'dsf'] and s1c['navDepth'] == 2),
                  {'s3b': s3b['kind'], 's1b': s1b['kind'], 's1c': s1c['kind'], 'nav': s1c['navPath']})

            # ── 5) 스와이프 4방향(시작: 동의서): 동의서→(좌) 요금표→(좌) 계산서→(우) 요금표→(우) 동의서 ──
            y_mid = int(hh * 0.56)
            sw_before = s1c['swipes']
            pg.evaluate("() => { const b = document.getElementById('dsFullBody'); b.scrollTop = Math.min(240, Math.max(0, b.scrollHeight - b.clientHeight)); }"); pg.wait_for_timeout(220)
            body_swipe(pg, cdp, w, y_mid, right=False, dy=4)    # 좌 스와이프: 동의서 → 요금표
            pg.wait_for_timeout(620)
            f1 = pg.evaluate(MEAS)
            pg.evaluate("() => { const b = document.getElementById('dsFullBody'); b.scrollTop = Math.min(240, Math.max(0, b.scrollHeight - b.clientHeight)); }"); pg.wait_for_timeout(220)
            body_swipe(pg, cdp, w, y_mid, right=False, dy=-4)   # 좌 스와이프: 요금표 → 계산서
            pg.wait_for_timeout(620)
            f2 = pg.evaluate(MEAS)
            if is412:
                shot(pg, S03)   # 스와이프(요금표→계산서) 직후 100% 풀화면 계산서
            body_swipe(pg, cdp, w, y_mid, right=True, dy=4)     # 우 스와이프: 계산서 → 요금표
            pg.wait_for_timeout(620)
            f3 = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, y_mid, right=True, dy=-4)    # 우 스와이프: 요금표 → 동의서
            pg.wait_for_timeout(620)
            f4 = pg.evaluate(MEAS)
            if is412:
                shot(pg, S02)   # 스와이프(요금표→동의서) 직후 100% 풀화면 동의서
            check('v815c-5%s %s: 좌우 스와이프 4방향 — 동의서→(좌) 요금표(kind %s · 배지 %s · dx %s · scrollTop %s) →(좌) 계산서(kind %s · 배지 %s · dx %s · scrollTop %s · › 숨김 %s) →(우) 요금표(%s · 배지 %s · dx %s) →(우) 동의서(%s · 배지 %s · ‹ 숨김 %s) · 100%% 풀화면 유지(%s) · swipes %s→%s · nav %s(%s겹)' %
                  (tag, name, f1['kind'], f1['pg'], (f1.get('swipeLast') or {}).get('dx'), f1['scrollTop'],
                   f2['kind'], f2['pg'], (f2.get('swipeLast') or {}).get('dx'), f2['scrollTop'], arrow_off_ok(f2['next']),
                   f3['kind'], f3['pg'], (f3.get('swipeLast') or {}).get('dx'),
                   f4['kind'], f4['pg'], arrow_off_ok(f4['prev']), full_ok(f4), sw_before, f4['swipes'], f4['navPath'], f4['navDepth']),
                  (f1['kind'] == 'fee' and f1['page'] == 1 and full_ok(f1) and badge_ok(f1, '2/3', '표준 요금표') and arrows_state_ok(f1) and f1['scrollTop'] == 0 and f1['feeParent'] == 'dsFullSlot'
                   and (f1.get('swipeLast') or {}).get('step') == 1 and (f1.get('swipeStart') or {}).get('kind') == 'consent'
                   and f2['kind'] == 'invoice' and f2['page'] == 2 and full_ok(f2) and badge_ok(f2, '3/3', '계산서') and arrow_off_ok(f2['next']) and arrow_on_ok(f2['prev']) and f2['scrollTop'] == 0 and f2['invParent'] == 'dsFullSlot'
                   and (f2.get('swipeLast') or {}).get('step') == 1 and (f2.get('swipeStart') or {}).get('kind') == 'fee'
                   and f3['kind'] == 'fee' and f3['page'] == 1 and full_ok(f3) and badge_ok(f3, '2/3', '표준 요금표') and arrows_state_ok(f3)
                   and (f3.get('swipeLast') or {}).get('step') == -1 and (f3.get('swipeStart') or {}).get('kind') == 'invoice'
                   and f4['kind'] == 'consent' and f4['page'] == 0 and full_ok(f4) and badge_ok(f4, '1/3', '구난동의서') and arrow_off_ok(f4['prev']) and arrow_on_ok(f4['next'])
                   and (f4.get('swipeLast') or {}).get('step') == -1 and (f4.get('swipeStart') or {}).get('kind') == 'fee'
                   and f4['navPath'] == ['v:docset', 'dsf'] and f4['navDepth'] == 2 and f4['swipes'] == sw_before + 4),
                  {'f1': {'kind': f1['kind'], 'last': f1.get('swipeLast'), 'st': f1['scrollTop']}, 'f2': {'kind': f2['kind'], 'last': f2.get('swipeLast'), 'st': f2['scrollTop']},
                   'f3': {'kind': f3['kind'], 'last': f3.get('swipeLast')}, 'f4': {'kind': f4['kind'], 'last': f4.get('swipeLast')}, 'nav': f4['navPath'], 'sw': f4['swipes']})

            # ── 6) 연속 스와이프 + 끝 장 가드: 동의서(우→무시) →(좌) 요금표 →(좌) 계산서 →(좌→무시) ──
            sw0 = f4['swipeOk']
            body_swipe(pg, cdp, w, y_mid, right=True)    # 동의서에서 우 스와이프(이전 장 없음) → 무시
            pg.wait_for_timeout(420)
            g1 = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, y_mid, right=False)   # 동의서 → 좌 스와이프 → 요금표
            pg.wait_for_timeout(560)
            g2 = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, y_mid, right=False)   # 요금표 → 좌 스와이프 → 계산서
            pg.wait_for_timeout(560)
            g3 = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, y_mid, right=False)   # 계산서에서 좌 스와이프(다음 장 없음) → 무시
            pg.wait_for_timeout(420)
            g4 = pg.evaluate(MEAS)
            check('v815c-6%s %s: 스와이프 연속·끝 장 가드 — 동의서 우 스와이프 무시(kind %s 유지 · 전환 %s=%s · 제스처 %s) · 동의서→(좌) 요금표(%s)→(좌) 계산서(%s) · 계산서 좌 스와이프 무시(%s 유지 · 전환 %s=%s) · 100%% 풀화면(%s) · nav %s(%s겹)' %
                  (tag, name, g1['kind'], sw0, g1['swipeOk'], g1['swipes'], g2['kind'], g3['kind'], g4['kind'], g3['swipeOk'], g4['swipeOk'], full_ok(g4), g4['navPath'], g4['navDepth']),
                  (g1['kind'] == 'consent' and full_ok(g1) and g1['swipeOk'] == sw0 and badge_ok(g1, '1/3', '구난동의서') and arrow_off_ok(g1['prev'])
                   and g2['kind'] == 'fee' and g2['swipeOk'] == sw0 + 1 and g3['kind'] == 'invoice' and full_ok(g3) and g3['swipeOk'] == sw0 + 2
                   and g4['kind'] == 'invoice' and full_ok(g4) and g4['swipeOk'] == g3['swipeOk'] and badge_ok(g4, '3/3', '계산서') and arrow_off_ok(g4['next'])
                   and g4['navPath'] == ['v:docset', 'dsf'] and g4['navDepth'] == 2),
                  {'g1': {'kind': g1['kind'], 'ok': g1['swipeOk'], 'sw': g1['swipes']}, 'g2': g2['kind'], 'g3': g3['kind'], 'g4': {'kind': g4['kind'], 'ok': g4['swipeOk'], 'sw': g4['swipes']}, 'sw0': sw0, 'nav': g4['navPath']})

            # 현재: 계산서. 우 스와이프 → 요금표에서 제외 조건 검사
            body_swipe(pg, cdp, w, y_mid, right=True)   # 계산서 → 요금표
            pg.wait_for_timeout(600)
            ex0 = pg.evaluate(MEAS)
            ex_sw = ex0['swipes']
            pg.evaluate("() => { const b = document.getElementById('dsFullBody'); b.scrollTop = 0; }"); pg.wait_for_timeout(250)
            # 5-a) 세로 스크롤(위로 쓸기) → 전환 금지
            pv0 = safe_point(pg, int(w * 0.5), int(hh * 0.72))
            swipe(cdp, pv0['x'], pv0['y'], pv0['x'] + 4, max(70, pv0['y'] - int(hh * 0.34)), n=8, gap=16)
            pg.wait_for_timeout(520)
            exv = pg.evaluate(MEAS)
            # 5-b) 짧은 가로(40px) → 전환 금지
            pg.evaluate("() => { document.getElementById('dsFullBody').scrollTop = 0; }"); pg.wait_for_timeout(200)
            body_swipe(pg, cdp, w, y_mid, right=False, dist=40, n=6)
            pg.wait_for_timeout(420)
            exs = pg.evaluate(MEAS)
            # 5-c) 대각선(가로 90 · 세로 90 → |dx| ≤ |dy|×1.4) → 전환 금지
            pd0 = safe_point(pg, int(w * 0.30), y_mid)
            swipe(cdp, pd0['x'], pd0['y'], min(w - 10, pd0['x'] + 90), min(hh - 10, pd0['y'] + 90), n=8)
            pg.wait_for_timeout(420)
            exd = pg.evaluate(MEAS)
            check('v815c-7%s %s: 스와이프 제외(전환 0) — 세로 스크롤(kind %s · scrollTop %s>0 · swipes %s) · 짧은 가로 40px(%s · %s) · 대각선 90/90(%s · %s) · 모두 요금표 유지' %
                  (tag, name, exv['kind'], exv['scrollTop'], exv['swipes'], exs['kind'], exs['swipes'], exd['kind'], exd['swipes']),
                  (exv['kind'] == 'fee' and exv['swipes'] == ex_sw and exv['scrollTop'] > 0 and full_ok(exv)
                   and exs['kind'] == 'fee' and exs['swipes'] == ex_sw and exd['kind'] == 'fee' and exd['swipes'] == ex_sw),
                  {'exv': {'kind': exv['kind'], 'st': exv['scrollTop'], 'sw': exv['swipes']}, 'exs': {'kind': exs['kind'], 'sw': exs['swipes']}, 'exd': {'kind': exd['kind'], 'sw': exd['swipes']}})

            # 5-d) 버튼·입력칸·텍스트영역에서 시작한 터치 → 전환 금지
            pg.evaluate("() => { document.getElementById('dsFullBody').scrollTop = 0; }"); pg.wait_for_timeout(250)
            def center(sel):
                return pg.evaluate("(s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, t: b.top }; }", sel)
            c_tab = center('#dsFeeTab1')
            swipe(cdp, c_tab['x'] + 40, c_tab['y'], c_tab['x'] - 60, c_tab['y'])
            pg.wait_for_timeout(420)
            c_amt = center('#dsKmAmt')
            swipe(cdp, c_amt['x'] + 40, c_amt['y'], c_amt['x'] - 60, c_amt['y'])
            pg.wait_for_timeout(420)
            c_minus = center('#dsKmMinus')
            swipe(cdp, c_minus['x'], c_minus['y'], c_minus['x'] - 70, c_minus['y'])
            pg.wait_for_timeout(420)
            exb = pg.evaluate(MEAS)
            # 2 구난·실비 탭의 특이사항 textarea(#dsNote)에서 시작 → 전환 금지
            pg.click('#dsFeeTab2'); pg.wait_for_timeout(420)
            c_note = center('#dsNote')
            swipe(cdp, c_note['x'] + 60, c_note['y'], c_note['x'] - 80, c_note['y'])
            pg.wait_for_timeout(420)
            ext = pg.evaluate(MEAS)
            pg.click('#dsFeeTab1'); pg.wait_for_timeout(380)
            check('v815c-8%s %s: 버튼·입력칸·텍스트영역 터치 제외 — 탭버튼 #dsFeeTab1(%s) · 금액 input #dsKmAmt(%s) · [−] 버튼 #dsKmMinus(%s) · 특이사항 textarea #dsNote(%s) 모두 요금표 유지 · swipes %s→%s · full %s' %
                  (tag, name, 'ok' if c_tab else None, 'ok' if c_amt else None, 'ok' if c_minus else None, 'ok' if c_note else None, ex_sw, ext['swipes'], full_ok(ext)),
                  (c_tab and c_amt and c_minus and c_note and c_note['h'] >= 30
                   and exb['kind'] == 'fee' and exb['swipes'] == ex_sw and ext['kind'] == 'fee' and ext['swipes'] == ex_sw and full_ok(ext)),
                  {'c_tab': c_tab, 'c_amt': c_amt, 'c_minus': c_minus, 'c_note': c_note, 'exb': exb['kind'], 'ext': ext['kind'], 'sw': ext['swipes']})

            # 5-e) 두 손가락 핀치 → 확대(scale>1.05) 중에는 한 손가락 스와이프도 전환 금지 → 100% 복귀 후 다시 전환 가능
            pg.evaluate("() => { document.getElementById('dsFullBody').scrollTop = 0; }"); pg.wait_for_timeout(250)
            pinch(cdp, int(w * 0.5), int(hh * 0.5), 26, 150, n=12)
            pg.wait_for_timeout(520)
            pz = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, int(hh * 0.5), right=False)   # 확대 중 한 손가락 스와이프 → 차단
            pg.wait_for_timeout(480)
            pzs = pg.evaluate(MEAS)
            pg.click('#dsFullZoom'); pg.wait_for_timeout(480)
            pzr = pg.evaluate(MEAS)
            body_swipe(pg, cdp, w, int(hh * 0.5), right=False)   # 100% 복귀 후 좌 스와이프 → 계산서
            pg.wait_for_timeout(620)
            pzw = pg.evaluate(MEAS)
            check('v815c-9%s %s: 핀치 확대 중 스와이프 차단 — 핀치 후 scale %.2f(>1.05) · kind %s 유지 · 확대 중 좌 스와이프 무시(kind %s · swipes %s) · [%s] 복귀 후 scale %.2f · 좌 스와이프 → %s(swipes %s) · nav %s(%s겹)' %
                  (tag, name, (pz.get('zoom') or {}).get('scale', 0), pz['kind'], pzs['kind'], pzs['swipes'], pzr['zoomChip'], (pzr.get('zoom') or {}).get('scale', 0),
                   pzw['kind'], pzw['swipes'], pzw['navPath'], pzw['navDepth']),
                  ((pz.get('zoom') or {}).get('scale', 0) > 1.05 and pz['kind'] == 'fee' and full_ok(pz) and ex_sw == pzs['swipes'] and pzs['kind'] == 'fee'
                   and abs((pzr.get('zoom') or {}).get('scale', 0) - 1) < 0.02 and pzr['zoomChip'] == '100%'
                   and pzw['kind'] == 'invoice' and full_ok(pzw) and pzw['swipes'] == ex_sw + 1 and pzw['navPath'] == ['v:docset', 'dsf'] and pzw['navDepth'] == 2),
                  {'pz': {'scale': (pz.get('zoom') or {}).get('scale'), 'kind': pz['kind']}, 'pzs': {'kind': pzs['kind'], 'sw': pzs['swipes']}, 'pzr': {'scale': (pzr.get('zoom') or {}).get('scale'), 'chip': pzr['zoomChip']}, 'pzw': {'kind': pzw['kind'], 'sw': pzw['swipes']}})

            # 5-f) 전환 애니메이션 클래스(짧은 슬라이드/페이드) — dsFullStep 직접 호출로 동기 확인
            an = pg.evaluate("() => { const r1 = window.__talk.dsFullStep(-1); const c1 = document.getElementById('dsFullSlot').className; const k1 = window.__talkDSFull.kind; const r2 = window.__talk.dsFullStep(1); const c2 = document.getElementById('dsFullSlot').className; const k2 = window.__talkDSFull.kind; return { r1: r1, c1: c1, k1: k1, r2: r2, c2: c2, k2: k2 }; }")
            pg.wait_for_timeout(420)
            an_after = pg.evaluate("() => document.getElementById('dsFullSlot').className")
            check('v815c-10%s %s: 전환 슬라이드/페이드 — 계산서→요금표 «%s»(ds-in-l 포함 %s) → 계산서 «%s»(ds-in-r 포함 %s) · 0.4초 뒤 클래스 정리 «%s»' %
                  (tag, name, an['c1'], 'ds-in-l' in an['c1'], an['c2'], 'ds-in-r' in an['c2'], an_after),
                  (an['r1'] is True and an['k1'] == 'fee' and 'ds-in-l' in an['c1'] and an['r2'] is True and an['k2'] == 'invoice' and 'ds-in-r' in an['c2']
                   and 'ds-in-' not in an_after),
                  an)

            # ── 6) history: 계산서 확장 상태에서 뒤로가기 1번 = 확장만 닫히고 계산서 유지 · 2번 = 홈 ──
            h0 = pg.evaluate(MEAS)
            pg.go_back(); pg.wait_for_timeout(850)
            h1 = pg.evaluate(MEAS)
            check('v815c-11%s %s: 스와이프 여러 번 뒤 뒤로가기 1번 = 확장만 닫힘 + 보던 계산서 유지(홈 튕김 0) — 확장 전 %s(%s) → 후 full %s · hidden %s · view %s · page %s · pgnum «%s» · nav %s(%s겹) · invPaper %s · feeWrap %s · root ds-full %s' %
                  (tag, name, h0['kind'], h0['pg'], h1['full'], h1['fullHidden'], h1['view'], h1['page'], h1['pgnum'], h1['navPath'], h1['navDepth'], h1['invParent'], h1['feeParent'],
                   ('ds-full' in h1['rootCls'].split())),
                  (h0['kind'] == 'invoice' and h0['navPath'] == ['v:docset', 'dsf'] and h0['navDepth'] == 2
                   and h1['full'] is False and h1['fullHidden'] is True and h1['view'] == 'docset' and h1['page'] == 2 and h1['pgnum'] == '3/3'
                   and h1['navPath'] == ['v:docset'] and h1['navDepth'] == 1 and 'ds-full' not in h1['rootCls'].split()
                   and h1['invParent'] != 'dsFullSlot' and h1['feeParent'] != 'dsFullSlot' and h1['consParent'] != 'dsFullSlot'
                   and h1['sw'] <= h1['vw'] + 1),
                  {'h0': {'kind': h0['kind'], 'nav': h0['navPath']}, 'h1': {'full': h1['full'], 'view': h1['view'], 'page': h1['page'], 'pgnum': h1['pgnum'], 'nav': h1['navPath'], 'invParent': h1['invParent']}})
            if is412:
                shot(pg, S06)
            pg.go_back(); pg.wait_for_timeout(850)
            h2 = pg.evaluate(MEAS)
            check('v815c-12%s %s: 뒤로가기 2번 = 홈 복귀 — view %s · nav %s(%s겹) · full %s' % (tag, name, h2['view'], h2['navPath'], h2['navDepth'], h2['full']),
                  (h2['view'] == 'home' and h2['navPath'] == [] and h2['full'] is False), {'view': h2['view'], 'nav': h2['navPath']})

            res_table[name] = {'pageerror': len([e for e in errs if e.startswith(tag)]), 'overflowX': max(m0['sw'] - m0['iw'], 0)}
            ctx.close()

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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v815c-13 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        # 캡처 저장 확인
        for sp in (S01, S02, S03, S04, S05):
            check('v815c 캡처 확인: ' + os.path.basename(sp), os.path.exists(sp) and os.path.getsize(sp) > 15000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')

        check('v815c-14 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:5])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
