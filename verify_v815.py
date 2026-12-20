# -*- coding: utf-8 -*-
"""v815 검증 — 24시 고객 앱(talk.html)
  (목인수 님 최종 지시: «박스 지우라 한건 일단보류 — 확장문서 되기만 하면됨» · «터치시확장 뒤로가기 튕김»)
  ① 3장 컬러 서류(구난동의서 · 표준 요금표 · 표준요금 계산서) 모두 같은 «형광 불빛 [⤢ 크게 보기]»
     · 요금표: 빨간 금액 배지(#dsKmAmt)를 [+] 바로 옆 왼쪽으로 이동 + 우측 끝에 형광 불빛 [⤢ 크게 보기]
     · 탭하면 3장 모두 «확장 문서»(.ds-full) 100% 풀화면(상·하단 바 접힘 · 상태바 아래 ~ 화면 끝)
  ② 서류 기본 열림은 기존 상·하단 바 그대로(숨김 보류 — 회귀 확인)
  ③ [⤢ 크게 보기] · 종이 터치 확장 · 차주 서명 패드 열 때 history 1겹('dsf' · 'sig')
     · page.go_back() 1번 = 확장/서명만 닫히고 원래 서류 탭 유지(홈 튕김 0) · 2번 = 홈 복귀
  ④ 4규격(360×780 · 412×900 · 674×841 · 841×674) 전부에서 확장 문서 + 서명 패드 직접 열어 검증
     · 확장 문서: 잘림 0 · 가로 넘침 0 · 콘텐츠 높이 ≥ +200px · 하단 48px 가상 네비 바 안전(CDP env 48/60/0)
  ⑤ 기존 기능 무손실: 1km 거리 · 크레인 (사용대수) × 1대 · 번호판 찍기 · 특이사항 · 현장 동의 녹음 DOM ·
     컬러 A4 미리보기/저장/공유 · 핀치 줌(1x~3x) · 서명 패드 그리기/지우기/완료
  사용: python3 verify_v815.py          (로컬)
        LIVE=1 python3 verify_v815.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8894
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815d&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815d&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
NAV_H = 48
S01 = SHOTS + '/01_표준요금표_확장_100풀화면_412x900.png'
S02 = SHOTS + '/02_구난동의서_확장_100풀화면_412x900.png'
S03 = SHOTS + '/03_표준요금계산서_확장_100풀화면_412x900.png'
S04 = SHOTS + '/04_서명패드_폴드세로_674x841.png'
S05 = SHOTS + '/05_서명패드_폴드가로_841x674.png'
S06 = SHOTS + '/06_표준요금표_확장_소형폰_360x780.png'
S07 = SHOTS + '/07_확장뒤로가기1_요금표유지_412x900.png'
S08 = SHOTS + '/08_요금표_기본_형광버튼_금액왼쪽_412x900.png'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1100]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

NAV_JS = """() => { let d = document.getElementById('testNavBar'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'testNavBar'; d.setAttribute('aria-hidden', 'true');
  d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;z-index:2147483000;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:18px;background:rgba(15,23,42,.80);color:#fff;font:800 12px/1 Pretendard,sans-serif;letter-spacing:1px';
  d.textContent = '|||   ○   <   가상 48px 하단 네비 바';
  document.body.appendChild(d); return true; }"""

MEAS = r"""() => {
  const q = s => document.querySelector(s);
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return { t: Math.round(b.top*10)/10, b: Math.round(b.bottom*10)/10, l: Math.round(b.left*10)/10, r: Math.round(b.right*10)/10, w: Math.round(b.width*10)/10, h: Math.round(b.height*10)/10, display: cs.display, vis: cs.visibility }; };
  const ov = (a, b) => { if (!a || !b) return 0; const x = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)); const y = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); return Math.round(x * y); };
  const root = q('#talkRoot'), app = q('#appPane'), chat = q('#chatPane'), ib = q('#inputBar');
  const nav = q('#testNavBar'); const navR = nav ? R(nav) : null;
  const hitOf = e => { const b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width/2, b.top + b.height/2); return !!(h && (h === e || e.contains(h))); };
  const dockBtns = Array.from(document.querySelectorAll('#inputBar .tr-bar-btns > button')).map(e => { const r = R(e); return { id: e.id, r, hit: hitOf(e), ovNav: ov(r, navR) }; });
  const acts = q('#dsActsDoc');
  const bodyBtns = Array.from(document.querySelectorAll('#dsBottom .ds-acts:not([hidden]) .ds-act')).map(e => { const r = R(e); return { tx: e.innerText.trim().replace(/\s+/g,' '), r, hit: hitOf(e), ovNav: ov(r, navR) }; });
  const styled = e => { if (!e) return null; const cs = getComputedStyle(e), cb = getComputedStyle(e, '::before');
    return { txt: e.textContent.trim(), r: R(e), bg: cs.backgroundImage, bd: cs.borderTopColor, color: cs.color, sh: cs.boxShadow,
      bf: cs.backdropFilter || cs.webkitBackdropFilter, dotContent: cb.content, dotW: cb.width, dotH: cb.height, dotBg: cb.backgroundColor, dotSh: cb.boxShadow, display: cs.display, hit: hitOf(e) }; };
  const bar = q('.ds-kmbar');
  const km = (bar && bar.getClientRects().length) ? {
    bar: R(bar), sw: bar.scrollWidth, cw: bar.clientWidth,
    items: Array.from(bar.children).map(e => ({ id: e.id || (e.className || '').split(' ')[0], r: R(e), tx: (e.textContent || '').trim().slice(0, 24) })),
    amt: q('#dsKmAmt') ? { txt: (q('#dsKmAmt').value != null ? q('#dsKmAmt').value : q('#dsKmAmt').textContent), r: R(q('#dsKmAmt')), color: getComputedStyle(q('#dsKmAmt')).color, bg: getComputedStyle(q('#dsKmAmt')).backgroundColor, bd: getComputedStyle(q('#dsKmAmt')).borderTopColor } : null,
    plus: q('#dsKmPlus') ? R(q('#dsKmPlus')) : null,
    big: bar.querySelector('.ds-openbig') ? styled(bar.querySelector('.ds-openbig')) : null
  } : null;
  const modal = q('#dsSigModal'); const mcard = modal ? modal.querySelector('.ds-sigmodal-card') : null;
  const sigBtns = modal ? Array.from(modal.querySelectorAll('.ds-sigbtn')).map(e => { const r = R(e); return { id: e.id, r, hit: hitOf(e), ovNav: ov(r, navR) }; }) : [];
  const dss = window.__talkDSState || {};
  return {
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, rsW: root.scrollWidth, rCW: root.clientWidth,
    view: window.__talk.state.view, page: (window.__talk.dsState || {}).page, feeTab: dss.feeTab, total: dss.total, dsK: dss.km, towAmt: dss.towAmount,
    full: window.__talk.dsFullIsOpen(), fullKind: (window.__talkDSFull || {}).kind || '', rootClass: root.className,
    navPath: (window.__talkNavPath || []).slice(), navDepth: window.__talkNavDepth || 0,
    android: document.documentElement.classList.contains('rk-android'), nav: navR,
    root: R(root), app: R(app), appbar: R(q('.tr-appbar')), tabbar: R(q('#rkTabBar')), marquee: R(q('#menuMarquee')), chat: R(chat), inputbar: R(ib), grabber: R(q('#grabber')), hud: R(q('#hudSub')),
    topbar: R(q('.ds-topbar')), vehbar: R(q('.ds-vehbar')), track: R(q('#dsTrack')), bottom: R(q('#dsBottom')),
    feeScroll: q('#dsFeeScroll') ? { ch: q('#dsFeeScroll').clientHeight, sh: q('#dsFeeScroll').scrollHeight, sw: q('#dsFeeScroll').scrollWidth, cw: q('#dsFeeScroll').clientWidth } : null,
    consScroll: q('#dsConsentScroll') ? { ch: q('#dsConsentScroll').clientHeight, sw: q('#dsConsentScroll').scrollWidth, cw: q('#dsConsentScroll').clientWidth } : null,
    invScroll: q('#dsInvoiceScroll') ? { ch: q('#dsInvoiceScroll').clientHeight, sw: q('#dsInvoiceScroll').scrollWidth, cw: q('#dsInvoiceScroll').clientWidth } : null,
    fullEl: (q('#dsFull') && !q('#dsFull').hidden) ? R(q('#dsFull')) : null, fullHidden: q('#dsFull') ? q('#dsFull').hidden : null,
    fullHd: q('.ds-full-hd') ? R(q('.ds-full-hd')) : null,
    fullBody: q('#dsFullBody') ? { r: R(q('#dsFullBody')), ch: q('#dsFullBody').clientHeight, sh: q('#dsFullBody').scrollHeight, sw: q('#dsFullBody').scrollWidth, cw: q('#dsFullBody').clientWidth, padB: getComputedStyle(q('#dsFullBody')).paddingBottom } : null,
    fullTitle: (q('#dsFullTitle') || {}).textContent || '', fullSlotClass: q('#dsFullSlot') ? q('#dsFullSlot').className : '',
    feeWrapParent: q('#dsFeeWrap') ? (q('#dsFeeWrap').parentElement.id || q('#dsFeeWrap').parentElement.className) : null,
    consPaperParent: q('#dsConsentPaper') ? (q('#dsConsentPaper').parentElement.id || q('#dsConsentPaper').parentElement.className) : null,
    invPaperParent: q('#dsInvoicePaper') ? (q('#dsInvoicePaper').parentElement.id || q('#dsInvoicePaper').parentElement.className) : null,
    pgnum: (q('#dsPgNum') || {}).textContent || '', totalTxt: (q('#dsTotal') || {}).textContent || '',
    tabs: Array.from(document.querySelectorAll('.ds-tab')).map(e => ({ tx: e.textContent.trim(), on: e.classList.contains('on'), r: R(e) })),
    pgPrev: R(q('#dsPgPrev')), pgNext: R(q('#dsPgNext')), pgPrevOff: q('#dsPgPrev') ? q('#dsPgPrev').classList.contains('is-off') : null, pgNextOff: q('#dsPgNext') ? q('#dsPgNext').classList.contains('is-off') : null,
    dockBtns, bodyBtns,
    bigC: styled(q('#dsConsentSum .ds-openbig')), bigI: styled(q('#dsInvSum .ds-openbig')), km,
    sigOpen: !!(modal && !modal.hidden), sigModal: modal ? { r: R(modal), pos: getComputedStyle(modal).position, parentTag: modal.parentNode ? modal.parentNode.tagName : '' } : null,
    sigCard: mcard ? R(mcard) : null, sigPad: q('#dsSigPad') ? R(q('#dsSigPad')) : null, sigPadWrap: q('.ds-sigpad-wrap') ? R(q('.ds-sigpad-wrap')) : null, sigBtns,
    sigPadAttr: q('#dsSigPad') ? [q('#dsSigPad').width, q('#dsSigPad').height, q('#dsSigPad').clientWidth, q('#dsSigPad').clientHeight] : null,
    sigPadPhDisp: q('#dsSigPadPh') ? getComputedStyle(q('#dsSigPadPh')).display : null,
    sigInk: (window.__talkDSSigPad || {}).ink || false, sigDone: window.__talkDSSigDone || null,
    cnSignPhDisp: q('#cnSignPh') ? getComputedStyle(q('#cnSignPh')).display : null, cnSignClearDis: q('#cnSignClear') ? q('#cnSignClear').disabled : null,
    consRec: (() => { const b = q('#cs-rec-btn'); if (!b) return null; return { exists: true, txt: b.textContent.trim(), r: R(b), fn: typeof window.consentRecToggle, save: !!q('#cs-rec-save'), share: !!q('#cs-rec-share'), dict: !!q('#cs-rec-dict') }; })(),
    invActs: Array.from(document.querySelectorAll('#dsActsDoc .ds-act')).map(e => ({ tx: e.innerText.trim().replace(/\s+/g, ' '), r: R(e), shown: !e.closest('.ds-acts').hidden, hit: hitOf(e) })),
    sentDocOverflow: document.documentElement.scrollWidth - innerWidth
  };
}"""


def adam_ok(m):
    """확장 문서 100% 풀화면 기본 조건"""
    if not m:
        return False
    ih, iw = m['vh'], m['vw']
    full = m['fullEl']
    return (m['full'] is True and 'ds-full' in m['rootClass'].split() and full is not None
            and abs(full['t']) <= 1 and abs(full['l']) <= 1 and abs(full['r'] - iw) <= 1 and abs(full['b'] - ih) <= 1
            and abs(m['app']['t']) <= 1 and abs(m['app']['b'] - ih) <= 1 and abs(m['app']['h'] - ih) <= 1)


def bars_hidden_ok(m):
    for k in ('appbar', 'tabbar', 'marquee', 'chat', 'grabber'):
        e = m.get(k)
        if e and not (e['display'] == 'none' or e['h'] <= 0):
            return False
    ib = m.get('inputbar')
    if ib and ib['h'] > 0:
        return False
    return True


def bars_visible_ok(m):
    return (m['appbar'] and m['appbar']['display'] != 'none' and m['appbar']['h'] >= 25
            and m['tabbar'] and m['tabbar']['display'] != 'none' and m['tabbar']['h'] >= 20
            and m['marquee'] and m['marquee']['display'] != 'none' and m['marquee']['h'] >= 24
            and m['chat'] and m['chat']['display'] != 'none' and m['chat']['h'] >= 90
            and m['inputbar'] and m['inputbar']['h'] >= 90)


def dock_ok(m):
    if len(m['dockBtns']) != 3:
        return False
    lim = m['vh'] - NAV_H
    for b in m['dockBtns']:
        if not (b['r']['b'] <= lim + 0.6 and b['r']['t'] >= 0 and b['hit'] and b['ovNav'] == 0 and b['r']['h'] >= 36):
            return False
    return True


def glow_sig(g):
    """형광 불빛 [⤢ 크게 보기] 공통 서명 — 밝은 하늘빛 그라데이션 + 하늘빛 글로우 + ● 활성 점 + blur none"""
    if not g:
        return False
    return ('linear-gradient' in (g['bg'] or '') and ('217, 119, 6' in (g['bd'] or '') or '245, 158, 11' in (g['sh'] or ''))
            and '245, 158, 11' in (g['sh'] or '') and g['color'] == 'rgb(69, 26, 3)'
            and g['dotContent'] not in ('none', 'normal', '') and float(str(g['dotW']).replace('px', '') or 0) >= 5
            and ('234, 88, 12' in (g['dotSh'] or '') or '245, 158, 11' in (g['dotSh'] or '')) and g['bf'] in ('none', None)
            and g['hit'] and g['r']['h'] >= 26 and g['r']['w'] >= 60)


def glow_same(a, b):
    if not a or not b:
        return False
    return (a['bg'] == b['bg'] and a['bd'] == b['bd'] and a['sh'] == b['sh'] and a['color'] == b['color']
            and a['dotBg'] == b['dotBg'] and a['dotSh'] == b['dotSh'] and a['dotW'] == b['dotW'])


def sig_geom_ok(m):
    """서명 패드 전체화면 + 잘림 0 + 48px 네비 바 위 버튼"""
    if not m['sigOpen'] or not m['sigModal'] or not m['sigCard'] or not m['sigPad'] or not m['sigPadWrap']:
        return False
    vw, vh = m['vw'], m['vh']
    mod = m['sigModal']; card = m['sigCard']; pad = m['sigPad']; wrap = m['sigPadWrap']
    if not (mod['pos'] == 'fixed' and abs(mod['r']['t']) <= 1 and abs(mod['r']['b'] - vh) <= 1 and abs(mod['r']['l']) <= 1 and abs(mod['r']['r'] - vw) <= 1):
        return False
    if not (abs(card['t']) <= 1 and abs(card['b'] - vh) <= 1 and abs(card['l']) <= 1 and abs(card['r'] - vw) <= 1):
        return False
    if not (pad['l'] >= 0 and pad['r'] <= vw + 0.5 and pad['t'] >= 0 and pad['b'] <= vh + 0.5 and pad['w'] >= vw - 26 and pad['h'] >= vh * 0.55):
        return False
    if not (wrap['h'] >= vh * 0.55 and wrap['w'] >= vw - 26):
        return False
    if not (m['sigPadAttr'] and m['sigPadAttr'][0] > 0 and m['sigPadAttr'][1] > 0 and m['sigPadAttr'][3] > 0):
        return False
    if len(m['sigBtns']) != 3:
        return False
    lim = vh - NAV_H
    for b in m['sigBtns']:
        if not (b['r']['h'] >= 46 and b['r']['b'] <= lim + 0.6 and b['r']['t'] >= 0 and b['hit'] and b['ovNav'] == 0):
            return False
    return True


def draw_sig(pg, frac_lo=0.32, frac_hi=0.56):
    box = pg.evaluate("() => { const b = document.getElementById('dsSigPad').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }")
    pg.mouse.move(box['x'] + box['w'] * 0.14, box['y'] + box['h'] * 0.58)
    pg.mouse.down()
    for i in range(1, 14):
        pg.mouse.move(box['x'] + box['w'] * (0.14 + 0.66 * i / 13.0), box['y'] + box['h'] * (frac_hi if i % 2 else frac_lo), steps=2)
    pg.mouse.up()
    pg.wait_for_timeout(150)


def shot(pg, path):
    """가상 48px 네비 바 오버레이(#testNavBar)는 검증용이므로 캡처 직전에 잠시 숨긴다."""
    pg.evaluate("() => { const n = document.getElementById('testNavBar'); if (n) n.style.display = 'none'; }")
    pg.wait_for_timeout(90)
    pg.screenshot(path=path)
    pg.evaluate("() => { const n = document.getElementById('testNavBar'); if (n) n.style.display = 'flex'; }")
    pg.wait_for_timeout(40)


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
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/yt-search' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []})); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st['intentResp'], ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네', 'intent': 'chat', 'command': '', 'followups': [], 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, hh):
        ctx = br.new_context(viewport={'width': w, 'height': hh}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation', 'clipboard-read', 'clipboard-write'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**', 'https://photon.komoot.io/**']:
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
        glow_styles = {}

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
          const iMk = tc.lastIndexOf('v815 —'); const block = iMk >= 0 ? tc.slice(iMk) : '';
          const m568 = th.includes('assets/boot/m56854.js?v=815d');
          return { js, css, camJs, camCss, m568,
            cache: sw.includes("var CACHE = 'rekka-24h-v815d'"),
            core: sw.includes("'./talk.html?v=815d'") && sw.includes("'./assets/talk-mode.css?v=815d'") && sw.includes("'./assets/talk-mode.js?v=815d'")
              && sw.includes("'./assets/rk-docscan-v655.js?v=815d'") && sw.includes("'./assets/rk-clean-v655.css?v=815d'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815d'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=815d'"),
            note: sw.indexOf('v815 — ') >= 0,
            bundle: tm.includes('assets/rk-docscan-v655.js?v=815d') && tm.includes('assets/rk-clean-v655.css?v=815d') && tm.includes('assets/rk-cctv-v813.css?v=815d'),
            cssBlock: block,
            oldTag: th.includes('?v=814k'),
            marks: {
              cssFullHide: block.includes('.tr-root.ds-full .tr-appbar') && block.includes('.tr-root.ds-full .rk-tabbar') && block.includes('.tr-root.ds-full .tr-marquee') && block.includes('.tr-root.ds-full .tr-chat'),
              cssFullApp: block.includes('.tr-root.ds-full .tr-app') && block.includes('height:auto!important') && block.includes('max-height:none!important'),
              cssGlow: block.includes('#dsWrap .ds-openbig{') && block.includes('#dsWrap .ds-openbig::before') && block.includes('dsBigGlowDot') && block.includes('245,158,11') && block.includes('ea580c'),
              cssKm: block.includes('#dsWrap .ds-kmbar .ds-kmamt') && block.includes('margin-left:0!important') && block.includes('#dsWrap .ds-kmbar .ds-openbig') && block.includes('margin-left:auto!important'),
              cssFeeFull: block.includes('#dsFullSlot.is-fee'),
              cssSafe: block.includes('.ds-sigmodal-card') && block.includes('html.rk-android .ds-sigmodal-card') && block.includes('html.rk-android .ds-prev-ft') && block.includes('html.rk-android .ds-sheet-card'),
              jsFeeFull: tm.includes("kind !== 'consent' && kind !== 'invoice' && kind !== 'fee'") && tm.includes("kind === 'fee' ? (dsEls && dsEls.feeWrap)") && tm.includes("'표준 요금표 · 1 견인 / 2 구난·실비'"),
              jsFeeBtn: tm.includes('data-dsopenfull="1"') && tm.includes('ds-openbig ds-openbig-fee'),
              jsHist: tm.includes("if (seg === 'dsf')") && tm.includes("ovTouch('dsf', dsfOn)") && tm.includes("if (state.view === 'docset') deepOn = false;") && tm.includes('try { syncHistory(); } catch (eShF0) {}') && tm.includes('try { syncHistory(); } catch (eShF1) {}'),
              jsNoFocus: !tm.includes('dsFocusSync') && !tc.includes('ds-focus') && !tm.includes('ds-focus'),
              jsKeep: tm.includes('function dsSigModalIsOpen') && tm.includes("if (seg === 'sig')") && tm.includes('function matchShopRegCmd')
            } }; }""")
        _strip = re.sub(r'/\*.*?\*/', '', v0.get('cssBlock') or '', flags=re.S)
        v0['marks']['cssBlur0'] = ('v815 —' in (v0.get('cssBlock') or '')) and all(x.strip().lower().startswith('none') for x in re.findall(r'backdrop-filter\s*:\s*([^;}]+)', _strip))
        ok0 = ('talk-mode.js?v=815d' in v0['js'] and 'talk-mode.css?v=815d' in v0['css'] and 'rk-talk-cam-v803.js?v=815d' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815d' in v0['camCss'] and v0['m568']
               and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and (not v0['oldTag']) and all(v0['marks'].values()))
        check('v815-0 버전 태그: talk.html·talk-mode.css/js?v=815 · rk-talk-cam-v803?v=815 · m56854?v=815 · sw CACHE rekka-24h-v815 + CORE + v815 주석 · docscan/cctv 번들 v815 · 확장 풀화면·형광불빛·금액왼쪽·요금표 확장·history dsf·보류(no ds-focus) 마커 · blur 추가 0',
              ok0, {'marks': v0['marks'], 'js': v0['js'][-40:], 'css': v0['css'][-50:], 'cache': v0['cache'], 'core': v0['core'], 'note': v0['note'], 'bundle': v0['bundle'], 'm568': v0['m568'], 'oldTag': v0['oldTag']})
        ctx0.close()

        # ══════════════════════ 1. 4규격 — 기본(바 유지) · 확장 풀화면 · 뒤로가기 · 서명 패드 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            is412 = (w == 412 and hh == 900)
            is360 = (w == 360 and hh == 780)
            isfold = (w, hh) in ((674, 841), (841, 674))
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            pg.evaluate(NAV_JS); pg.wait_for_timeout(120)
            m0 = pg.evaluate("""() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth,
              rootSw: document.getElementById('talkRoot').scrollWidth, rootCw: document.getElementById('talkRoot').clientWidth })""")
            check('v815-1%s %s: 기본 화면 pageerror 0 · 가로 넘침 0 (문서 %d ≤ %d · root %d/%d)' % (tag, name, m0['sw'], m0['iw'], m0['rootSw'], m0['rootCw']),
                  m0['sw'] <= m0['iw'] + 1 and m0['bodySw'] <= m0['iw'] + 1 and m0['rootSw'] <= m0['rootCw'] + 1, m0)

            # ── 1-a. 서류 기본 열림: 기존 상·하단 바 그대로(보류) + 요금표 금액 왼쪽·형광 크게 보기 ──
            pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(1000)
            pg.evaluate("""() => { const n = document.getElementById('dsCarNo'), t = document.getElementById('dsCarType');
              if (n) { n.value = '12가3456'; n.dispatchEvent(new Event('input', { bubbles: true })); }
              if (t) { t.value = '5톤 윙'; t.dispatchEvent(new Event('input', { bubbles: true })); } }""")
            pg.wait_for_timeout(150)
            pg.evaluate("() => { try { window.__talk.dsSelectCell(1, 25, false); } catch (e) {} }"); pg.wait_for_timeout(350)
            base_fee = pg.evaluate(MEAS)
            check('v815-2%s %s: 서류 기본 열림 — 기존 상·하단 바 그대로(보류: 앱바 %s×%s · 스위처 %s×%s · 메뉴 띠 %s×%s · 채팅 %s×%s · 입력바 %s×%s) · 독 3버튼 48px 위 노출 · pgnum %s · 총액 %s' %
                  (tag, name, base_fee['appbar']['display'], base_fee['appbar']['h'], base_fee['tabbar']['display'], base_fee['tabbar']['h'],
                   base_fee['marquee']['display'], base_fee['marquee']['h'], base_fee['chat']['display'], base_fee['chat']['h'], base_fee['inputbar']['display'], base_fee['inputbar']['h'],
                   base_fee['pgnum'], base_fee['totalTxt']),
                  (not base_fee['full']) and bars_visible_ok(base_fee) and dock_ok(base_fee) and base_fee['view'] == 'docset' and base_fee['pgnum'] == '2/3'
                  and base_fee['total'] == 150500 and ('150,500' in base_fee['totalTxt']) and base_fee['navPath'] == ['v:docset'],
                  {'full': base_fee['full'], 'bars': [base_fee['appbar'], base_fee['tabbar'], base_fee['marquee'], base_fee['chat'], base_fee['inputbar']], 'dock': base_fee['dockBtns'], 'total': base_fee['total'], 'nav': base_fee['navPath']})
            km = base_fee['km'] or {}
            amt, plus, big = km.get('amt'), km.get('plus'), km.get('big')
            _bcy = (km.get('bar', {}).get('t', 0) + km.get('bar', {}).get('b', 0)) / 2.0 if km else 0
            _si = sorted(km.get('items') or [], key=lambda x: x['r']['l'])
            same_row = bool(km.get('items')) and all(abs((x['r']['t'] + x['r']['b']) / 2.0 - _bcy) <= 4 for x in km['items']) and all(_si[i + 1]['r']['l'] >= _si[i]['r']['r'] - 0.5 for i in range(len(_si) - 1)) if km.get('items') else False
            km_fit = bool(km) and km['sw'] <= km['cw'] + 1 and all(x['r']['l'] >= km['bar']['l'] - 0.5 and x['r']['r'] <= km['bar']['r'] + 0.5 for x in km['items'])
            check('v815-2%s-a %s: 표준 요금표 «거리 [−] [25] [+]» 줄 — 빨간 금액 배지 «%s»(%s)가 [+] 바로 옆 왼쪽(간격 %s · plus.r %s ≤ amt.l %s) · 우측 끝에 [⤢ 크게 보기] %s (%s~%s · bar.r %s) · 한 줄 · 잘림 0(sw %s≤cw %s)' %
                  (tag, name, (amt or {}).get('txt'), (amt or {}).get('color'), round((amt['r']['l'] - plus['r']) * 10) / 10 if amt and plus else None,
                   plus['r'] if plus else None, amt['r']['l'] if amt else None, (big or {}).get('txt'), (big or {}).get('r', {}).get('l') if big else None, (big or {}).get('r', {}).get('r') if big else None, km.get('bar', {}).get('r') if km else None,
                   km.get('sw') if km else None, km.get('cw') if km else None),
                  km_fit and same_row and amt and plus and big and (amt['txt'] == '150,500원') and (amt['color'] == 'rgb(185, 28, 28)')
                  and plus['r'] <= amt['r']['l'] + 0.6 and (amt['r']['l'] - plus['r']) <= 12
                  and amt['r']['r'] <= big['r']['l'] + 0.6 and big['r']['r'] >= km['bar']['r'] - 12 and big['r']['l'] >= km['bar']['l'] + (km['bar']['w'] * 0.45)
                  and big['txt'].startswith('⤢ 크게 보기'),
                  {'amt': amt, 'plus': plus, 'big': big, 'kmbar': km.get('bar'), 'items': km.get('items')})
            check('v815-2%s-b %s: 요금표 [⤢ 크게 보기]도 같은 형광 불빛(하늘빛 그라데이션 · 하늘빛 글로우 · ● 활성 점 %s×%s · blur %s)' %
                  (tag, name, (big or {}).get('dotW'), (big or {}).get('dotH'), (big or {}).get('bf')),
                  glow_sig(big), big)
            glow_styles[tag] = {'fee': big}
            if is412:
                shot(pg, S08)
                check('v815 캡처 08 저장: 08_요금표_기본_형광버튼_금액왼쪽_412x900.png', os.path.getsize(S08) > 15000, os.path.getsize(S08))

            # ── 1-b. [⤢ 크게 보기] → 확장 문서 100% 풀화면 1겹 ──
            baseH = base_fee['feeScroll']['ch']
            pg.click('.ds-kmbar .ds-openbig'); pg.wait_for_timeout(900)
            f = pg.evaluate(MEAS)
            fullHideOk = adam_ok(f) and bars_hidden_ok(f) and f['fullKind'] == 'fee' and f['fullTitle'].find('표준 요금표') >= 0
            gain = (f['fullBody']['ch'] if f['fullBody'] else 0) - baseH
            safe_ok = bool(f['fullBody']) and float(str(f['fullBody']['padB']).replace('px', '') or 0) >= 48
            check('v815-3%s %s: 요금표 [⤢ 크게 보기] → 확장 문서 100%% 풀화면 — 뷰어 %s (%s,%s~%s,%s · %s×%s) · 상·하단 바 접힘(앱바 %s×%s · 스위처 %s×%s · 메뉴 %s×%s · 채팅 %s×%s · 입력바 h %s) · 서류 본문 높이 %s → %s (+%s ≥ +200) · 하단 안전 패딩 %s · 가로 넘침 0(%s ≤ %s / body sw %s≤%s)' %
                  (tag, name, f['fullEl']['w'] if f['fullEl'] else None, f['fullEl']['l'] if f['fullEl'] else None, f['fullEl']['t'] if f['fullEl'] else None, f['fullEl']['r'] if f['fullEl'] else None, f['fullEl']['b'] if f['fullEl'] else None, f['fullEl']['w'] if f['fullEl'] else None, f['fullEl']['h'] if f['fullEl'] else None,
                   f['appbar']['display'], f['appbar']['h'], f['tabbar']['display'], f['tabbar']['h'], f['marquee']['display'], f['marquee']['h'], f['chat']['display'], f['chat']['h'], (f['inputbar'] or {}).get('h'),
                   baseH, f['fullBody']['ch'] if f['fullBody'] else None, gain, f['fullBody']['padB'] if f['fullBody'] else None, f['sw'], f['vw'], f['fullBody']['sw'] if f['fullBody'] else None, f['fullBody']['cw'] if f['fullBody'] else None),
                  fullHideOk and gain >= 200 and safe_ok and f['sw'] <= f['vw'] + 1 and f['fullBody']['sw'] <= f['fullBody']['cw'] + 1
                  and f['feeWrapParent'] == 'dsFullSlot' and 'is-fee' in f['fullSlotClass'] and f['navPath'] == ['v:docset', 'dsf'] and f['navDepth'] == 2
                  and f['fullBody']['r']['t'] >= f['fullHd']['b'] - 1 and abs(f['fullBody']['r']['b'] - f['vh']) <= 1,
                  {'fullEl': f['fullEl'], 'fullBody': f['fullBody'], 'bars': [f['appbar'], f['tabbar'], f['marquee'], f['chat'], f['grabber']], 'nav': f['navPath'], 'wrap': f['feeWrapParent'], 'slot': f['fullSlotClass'], 'baseH': baseH})
            if is412:
                shot(pg, S01)
                check('v815 캡처 01 저장: 01_표준요금표_확장_100풀화면_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01))
            if is360:
                shot(pg, S06)
                check('v815 캡처 06 저장: 06_표준요금표_확장_소형폰_360x780.png', os.path.getsize(S06) > 15000, os.path.getsize(S06))

            # ── 뒤로가기(1) = 확장만 닫힘 · 요금표 유지(홈 튕김 0) ──
            pg.go_back(); pg.wait_for_timeout(900)
            b1 = pg.evaluate(MEAS)
            back_ok = ((not b1['full']) and b1['fullHidden'] is True and b1['view'] == 'docset' and b1['pgnum'] == '2/3' and b1['page'] == 1
                       and b1['navPath'] == ['v:docset'] and b1['navDepth'] == 1 and 'ds-full' not in b1['rootClass'].split()
                       and bars_visible_ok(b1) and dock_ok(b1) and b1['feeWrapParent'] not in ('dsFullSlot',)
                       and abs(b1['feeScroll']['ch'] - baseH) <= 3)
            check('v815-4%s %s: 확장 → page.go_back() 1번 = 확장만 닫히고 요금표 유지(홈 튕김 0) — view %s · page %d · pgnum %s · nav %s · 상·하단 바 복귀(앱바 %s×%s · 스위처 %s×%s · 채팅 %s · 입력바 %s) · 독 3버튼 · 요금표 높이 %s(기본 %s)' %
                  (tag, name, b1['view'], b1['page'] or -1, b1['pgnum'], b1['navPath'], b1['appbar']['display'], b1['appbar']['h'], b1['tabbar']['display'], b1['tabbar']['h'], b1['chat']['h'], b1['inputbar']['h'], b1['feeScroll']['ch'], baseH),
                  back_ok, {'view': b1['view'], 'page': b1['page'], 'pgnum': b1['pgnum'], 'nav': b1['navPath'], 'full': b1['full'], 'bars': [b1['appbar'], b1['tabbar'], b1['marquee'], b1['chat']], 'wrap': b1['feeWrapParent']})
            if is412:
                shot(pg, S07)
                check('v815 캡처 07 저장: 07_확장뒤로가기1_요금표유지_412x900.png', os.path.getsize(S07) > 15000, os.path.getsize(S07))

            # ── 뒤로가기(2) = 홈 복귀 ──
            pg.go_back(); pg.wait_for_timeout(900)
            b2 = pg.evaluate(MEAS)
            check('v815-4%s-b %s: 이어서 page.go_back() 2번째 = 홈 복귀 — view %s · nav %s · 앱바/채팅 바 정상(%s/%s · %s/%s)' %
                  (tag, name, b2['view'], b2['navPath'], b2['appbar']['display'], b2['inputbar']['display'], b2['chat']['h'], b2['inputbar']['h']),
                  b2['view'] == 'home' and b2['navPath'] == [] and b2['navDepth'] == 0 and bars_visible_ok(b2) and dock_ok(b2),
                  {'view': b2['view'], 'nav': b2['navPath'], 'appbar': b2['appbar'], 'inputbar': b2['inputbar']})

            # ── 1-c. 동의서: 형광 크게 보기 → 확장 → 뒤로가기 · 종이 터치 확장 → 뒤로가기 · 서명 패드 → 뒤로가기 ──
            pg.evaluate("() => window.__talk.openDocSet('consent')"); pg.wait_for_timeout(900)
            c0 = pg.evaluate(MEAS)
            check('v815-5%s %s: 동의서 탭 — pgnum %s · [⤢ 크게 보기] 형광 불빛(하늘빛 그라데이션·글로우·● 점) · 현장 동의 녹음 %s · 서명란 %s · nav %s' %
                  (tag, name, c0['pgnum'], ('있음 «%s»' % (c0['consRec']['txt'][:12] if c0['consRec'] else '없음')), '있음' if c0['cnSignPhDisp'] is not None else '없음', c0['navPath']),
                  c0['view'] == 'docset' and c0['page'] == 0 and c0['pgnum'] == '1/3' and glow_sig(c0['bigC'])
                  and c0['consRec'] and c0['consRec']['exists'] and c0['consRec']['fn'] == 'function' and c0['consRec']['save'] and c0['consRec']['share'] and c0['consRec']['dict']
                  and c0['navPath'] == ['v:docset'] and bars_visible_ok(c0) and c0['sw'] <= c0['vw'] + 1,
                  {'bigC': c0['bigC'], 'rec': c0['consRec'], 'nav': c0['navPath']})
            glow_styles[tag]['consent'] = c0['bigC']
            cbaseH = c0['consScroll']['ch']
            pg.click('#dsConsentSum .ds-openbig'); pg.wait_for_timeout(850)
            cf = pg.evaluate(MEAS)
            cgain = (cf['fullBody']['ch'] if cf['fullBody'] else 0) - cbaseH
            check('v815-5%s-a %s: 동의서 [⤢ 크게 보기] → 확장 문서 100%% 풀화면 — 뷰어 %s×%s · 상·하단 바 접힘 · 본문 %s → %s (+%s) · #dsConsentPaper → %s · 제목 «%s» · nav %s' %
                  (tag, name, cf['fullEl']['w'] if cf['fullEl'] else None, cf['fullEl']['h'] if cf['fullEl'] else None, cbaseH, cf['fullBody']['ch'] if cf['fullBody'] else None, cgain, cf['consPaperParent'], cf['fullTitle'], cf['navPath']),
                  adam_ok(cf) and bars_hidden_ok(cf) and cf['fullKind'] == 'consent' and cf['consPaperParent'] == 'dsFullSlot' and cgain >= 200 and cf['navPath'] == ['v:docset', 'dsf']
                  and cf['sw'] <= cf['vw'] + 1 and cf['fullBody']['sw'] <= cf['fullBody']['cw'] + 1 and ('구난동의서' in cf['fullTitle']),
                  {'fullEl': cf['fullEl'], 'fullBody': cf['fullBody'], 'parent': cf['consPaperParent'], 'nav': cf['navPath'], 'bars': [cf['appbar'], cf['chat']]})
            if is412:
                shot(pg, S02)
                check('v815 캡처 02 저장: 02_구난동의서_확장_100풀화면_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02))
            pg.go_back(); pg.wait_for_timeout(900)
            cb = pg.evaluate(MEAS)
            check('v815-5%s-b %s: 동의서 확장 → 뒤로가기 1번 = 동의서 유지 — view %s · page %d · pgnum %s · nav %s · #dsConsentPaper 부모 %s · 바 복귀 %s/%s' %
                  (tag, name, cb['view'], cb['page'] or -1, cb['pgnum'], cb['navPath'], cb['consPaperParent'], cb['appbar']['display'], cb['chat']['h']),
                  (not cb['full']) and cb['view'] == 'docset' and cb['page'] == 0 and cb['pgnum'] == '1/3' and cb['navPath'] == ['v:docset'] and bars_visible_ok(cb)
                  and cb['consPaperParent'] != 'dsFullSlot', {'view': cb['view'], 'page': cb['page'], 'nav': cb['navPath'], 'parent': cb['consPaperParent']})

            # 종이 터치 확장 (본문 헤더 탭) → 뒤로가기
            pg.evaluate("""() => { const ph = document.querySelector('#dsConsentPaper .ds-ph'); if (ph) ph.scrollIntoView({ block: 'center' }); }"""); pg.wait_for_timeout(250)
            phbox = pg.evaluate("() => { const b = document.querySelector('#dsConsentPaper .ds-ph').getBoundingClientRect(); return { x: b.left + b.width * 0.35, y: b.top + b.height * 0.5 }; }")
            pg.mouse.click(phbox['x'], phbox['y']); pg.wait_for_timeout(850)
            ct = pg.evaluate(MEAS)
            check('v815-5%s-c %s: 동의서 종이 터치 확장 → 확장 문서 열림(1겹 nav %s) · 풀화면 %s×%s' %
                  (tag, name, ct['navPath'], ct['fullEl']['w'] if ct['fullEl'] else None, ct['fullEl']['h'] if ct['fullEl'] else None),
                  ct['full'] is True and ct['fullKind'] == 'consent' and ct['navPath'] == ['v:docset', 'dsf'] and adam_ok(ct) and bars_hidden_ok(ct), {'nav': ct['navPath'], 'full': ct['full'], 'kind': ct['fullKind']})
            pg.go_back(); pg.wait_for_timeout(900)
            ctb = pg.evaluate(MEAS)
            check('v815-5%s-d %s: 종이 터치 확장 → 뒤로가기 1번 = 동의서 유지 · 홈 튕김 0 — view %s · page %d · nav %s' %
                  (tag, name, ctb['view'], ctb['page'] or -1, ctb['navPath']),
                  (not ctb['full']) and ctb['view'] == 'docset' and ctb['page'] == 0 and ctb['navPath'] == ['v:docset'] and bars_visible_ok(ctb), {'view': ctb['view'], 'nav': ctb['navPath']})

            # 서명 패드 — 열기(1겹) → 뒤로가기(1) = 서명만 닫힘 · 동의서 유지
            pg.evaluate("() => { const w = document.getElementById('cnSignWrap'); if (w) w.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(250)
            pg.click('#cnSignWrap'); pg.wait_for_timeout(600)
            sg = pg.evaluate(MEAS)
            check('v815-6%s %s: 차주 서명 패드 열림 — 전체화면 fixed(%s %s,%s~%s,%s) · 패드 %s×%s(화면의 %d%%) · 잘림 0 · 버튼 3개 높이 %s≥46 · 48px 네비 위(bottom≤%s · hit) · nav %s' %
                  (tag, name, (sg['sigModal'] or {}).get('pos'),
                   (sg['sigModal'] or {}).get('r', {}).get('l'), (sg['sigModal'] or {}).get('r', {}).get('t'), (sg['sigModal'] or {}).get('r', {}).get('r'), (sg['sigModal'] or {}).get('r', {}).get('b'),
                   (sg['sigPad'] or {}).get('w'), (sg['sigPad'] or {}).get('h'), round((sg['sigPad']['h'] / sg['vh']) * 100) if sg['sigPad'] else 0,
                   [b['r']['h'] for b in sg['sigBtns']], sg['vh'] - NAV_H, sg['navPath']),
                  sg['sigOpen'] is True and sig_geom_ok(sg) and sg['navPath'] == ['v:docset', 'sig'] and sg['navDepth'] == 2, {'sigModal': sg['sigModal'], 'sigCard': sg['sigCard'], 'sigPad': sg['sigPad'], 'sigBtns': sg['sigBtns'], 'nav': sg['navPath']})
            pg.go_back(); pg.wait_for_timeout(800)
            sgb = pg.evaluate(MEAS)
            check('v815-6%s-a %s: 서명 패드 → 뒤로가기 1번 = 서명만 닫히고 동의서 유지(홈 튕김 0) — sigOpen %s · view %s · page %d · pgnum %s · nav %s · 바 복귀' %
                  (tag, name, sgb['sigOpen'], sgb['view'], sgb['page'] or -1, sgb['pgnum'], sgb['navPath']),
                  (not sgb['sigOpen']) and sgb['view'] == 'docset' and sgb['page'] == 0 and sgb['pgnum'] == '1/3' and sgb['navPath'] == ['v:docset'] and bars_visible_ok(sgb),
                  {'open': sgb['sigOpen'], 'view': sgb['view'], 'page': sgb['page'], 'nav': sgb['navPath']})

            # 서명 패드 다시 열어 그리기 · 지우기 · 완료
            pg.click('#cnSignWrap'); pg.wait_for_timeout(550)
            draw_sig(pg, 0.32, 0.56)
            d1 = pg.evaluate(MEAS)
            check('v815-6%s-b %s: 서명 패드에 손가락 서명 그리기 → 잉크 %s · 안내문 숨김(%s)' % (tag, name, d1['sigInk'], d1['sigPadPhDisp']),
                  d1['sigInk'] is True and d1['sigPadPhDisp'] == 'none', {'ink': d1['sigInk'], 'ph': d1['sigPadPhDisp']})
            if isfold:
                shot(pg, (S04 if w == 674 else S05))
                shotname = S04 if w == 674 else S05
                check('v815 캡처 %s 저장: %s' % (('04' if w == 674 else '05'), os.path.basename(shotname)), os.path.getsize(shotname) > 15000, os.path.getsize(shotname))
            pg.click('#dsSigClear'); pg.wait_for_timeout(250)
            d2 = pg.evaluate(MEAS)
            check('v815-6%s-c %s: [지우기] → 잉크 지움(ink %s) · 안내문 다시 표시(%s)' % (tag, name, d2['sigInk'], d2['sigPadPhDisp']),
                  d2['sigInk'] is False and d2['sigPadPhDisp'] != 'none', {'ink': d2['sigInk'], 'ph': d2['sigPadPhDisp']})
            draw_sig(pg, 0.30, 0.58)
            pg.click('#dsSigDone'); pg.wait_for_timeout(750)
            d3 = pg.evaluate(MEAS)
            check('v815-6%s-d %s: [서명 완료] → 서명 반영(sigDone.ink %s · cnSignPh %s · 동의서 서명 완료) · 서명 패드 닫힘 · nav %s · view %s page %d' %
                  (tag, name, (d3['sigDone'] or {}).get('ink'), d3['cnSignPhDisp'], d3['navPath'], d3['view'], d3['page'] or -1),
                  d3['sigOpen'] is False and (d3['sigDone'] or {}).get('ink') is True and d3['cnSignPhDisp'] == 'none' and d3['cnSignClearDis'] is False
                  and d3['view'] == 'docset' and d3['page'] == 0 and d3['navPath'] == ['v:docset'],
                  {'sigDone': d3['sigDone'], 'ph': d3['cnSignPhDisp'], 'nav': d3['navPath'], 'view': d3['view']})

            # ── 1-d. 계산서: 형광 크게 보기 → 확장 → 뒤로가기 · 종이 터치 확장 → 뒤로가기 ──
            pg.click('#dsTab2'); pg.wait_for_timeout(700)
            i0 = pg.evaluate(MEAS)
            check('v815-7%s %s: 계산서 탭 — pgnum %s · [⤢ 크게 보기] 형광 불빛 · 미리보기/저장/공유 3버튼 · nav %s' %
                  (tag, name, i0['pgnum'], i0['navPath']),
                  i0['view'] == 'docset' and i0['page'] == 2 and i0['pgnum'] == '3/3' and glow_sig(i0['bigI'])
                  and len(i0['invActs']) == 3 and all(x['shown'] and x['r']['h'] >= 30 for x in i0['invActs']) and i0['navPath'] == ['v:docset'] and bars_visible_ok(i0),
                  {'bigI': i0['bigI'], 'acts': i0['invActs'], 'nav': i0['navPath']})
            glow_styles[tag]['invoice'] = i0['bigI']
            ibaseH = i0['invScroll']['ch']
            pg.click('#dsInvSum .ds-openbig'); pg.wait_for_timeout(850)
            inf = pg.evaluate(MEAS)
            igain = (inf['fullBody']['ch'] if inf['fullBody'] else 0) - ibaseH
            check('v815-7%s-a %s: 계산서 [⤢ 크게 보기] → 확장 문서 100%% 풀화면 — 뷰어 %s×%s · 바 접힘 · 본문 %s → %s (+%s) · #dsInvoicePaper → %s · 제목 «%s» · nav %s' %
                  (tag, name, inf['fullEl']['w'] if inf['fullEl'] else None, inf['fullEl']['h'] if inf['fullEl'] else None, ibaseH, inf['fullBody']['ch'] if inf['fullBody'] else None, igain, inf['invPaperParent'], inf['fullTitle'], inf['navPath']),
                  adam_ok(inf) and bars_hidden_ok(inf) and inf['fullKind'] == 'invoice' and inf['invPaperParent'] == 'dsFullSlot' and igain >= 200 and inf['navPath'] == ['v:docset', 'dsf']
                  and inf['sw'] <= inf['vw'] + 1 and inf['fullBody']['sw'] <= inf['fullBody']['cw'] + 1 and ('계산서' in inf['fullTitle']),
                  {'fullEl': inf['fullEl'], 'fullBody': inf['fullBody'], 'parent': inf['invPaperParent'], 'nav': inf['navPath'], 'bars': [inf['appbar'], inf['chat']]})
            if is412:
                shot(pg, S03)
                check('v815 캡처 03 저장: 03_표준요금계산서_확장_100풀화면_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03))
            pg.go_back(); pg.wait_for_timeout(900)
            ib = pg.evaluate(MEAS)
            check('v815-7%s-b %s: 계산서 확장 → 뒤로가기 1번 = 계산서 유지 — view %s · page %d · pgnum %s · nav %s · #dsInvoicePaper 부모 %s · 바 복귀' %
                  (tag, name, ib['view'], ib['page'] or -1, ib['pgnum'], ib['navPath'], ib['invPaperParent']),
                  (not ib['full']) and ib['view'] == 'docset' and ib['page'] == 2 and ib['pgnum'] == '3/3' and ib['navPath'] == ['v:docset'] and bars_visible_ok(ib)
                  and ib['invPaperParent'] != 'dsFullSlot', {'view': ib['view'], 'page': ib['page'], 'nav': ib['navPath'], 'parent': ib['invPaperParent']})

            # 종이 터치 확장 → 뒤로가기
            pg.evaluate("""() => { const ph = document.querySelector('#dsInvoicePaper .ds-ph'); if (ph) ph.scrollIntoView({ block: 'center' }); }"""); pg.wait_for_timeout(250)
            iph = pg.evaluate("() => { const b = document.querySelector('#dsInvoicePaper .ds-ph').getBoundingClientRect(); return { x: b.left + b.width * 0.35, y: b.top + b.height * 0.5 }; }")
            pg.mouse.click(iph['x'], iph['y']); pg.wait_for_timeout(850)
            it = pg.evaluate(MEAS)
            check('v815-7%s-c %s: 계산서 종이 터치 확장 → 확장 문서 열림(nav %s) · 풀화면 %s×%s' %
                  (tag, name, it['navPath'], it['fullEl']['w'] if it['fullEl'] else None, it['fullEl']['h'] if it['fullEl'] else None),
                  it['full'] is True and it['fullKind'] == 'invoice' and it['navPath'] == ['v:docset', 'dsf'] and adam_ok(it) and bars_hidden_ok(it), {'nav': it['navPath'], 'full': it['full']})
            pg.go_back(); pg.wait_for_timeout(900)
            itb = pg.evaluate(MEAS)
            check('v815-7%s-d %s: 계산서 터치 확장 → 뒤로가기 1번 = 계산서 유지(홈 튕김 0) — view %s · page %d · nav %s' %
                  (tag, name, itb['view'], itb['page'] or -1, itb['navPath']),
                  (not itb['full']) and itb['view'] == 'docset' and itb['page'] == 2 and itb['pgnum'] == '3/3' and itb['navPath'] == ['v:docset'] and bars_visible_ok(itb),
                  {'view': itb['view'], 'nav': itb['navPath']})
            # 마지막: 뒤로가기 → 홈
            pg.go_back(); pg.wait_for_timeout(900)
            homeb = pg.evaluate(MEAS)
            check('v815-7%s-e %s: 계산서에서 뒤로가기 = 홈 복귀 — view %s · nav %s · 07-확장뒤로가기와 같은 2단계 순서(요금표 유지 → 홈)' % (tag, name, homeb['view'], homeb['navPath']),
                  homeb['view'] == 'home' and homeb['navPath'] == [] and bars_visible_ok(homeb) and dock_ok(homeb), {'view': homeb['view'], 'nav': homeb['navPath']})

            # 3장 형광 불빛 동일 여부
            gs = glow_styles[tag]
            check('v815-8%s %s: [⤢ 크게 보기] 3장(동의서·계산서·요금표) 같은 형광 불빛 스타일 — bg/bd/shadow/color/● 점 동일(%s)' %
                  (tag, name, glow_same(gs.get('consent'), gs.get('invoice')) and glow_same(gs.get('consent'), gs.get('fee'))),
                  glow_same(gs.get('consent'), gs.get('invoice')) and glow_same(gs.get('consent'), gs.get('fee')),
                  {'consent': {'bg': (gs.get('consent') or {}).get('bg', '')[:60], 'bd': (gs.get('consent') or {}).get('bd')}, 'fee': {'bg': (gs.get('fee') or {}).get('bg', '')[:60], 'bd': (gs.get('fee') or {}).get('bd')}})

            res_table[name] = {'pageerror': len([e for e in errs if e.startswith(tag)]), 'overflowX': max(m0['sw'] - m0['iw'], 0)}
            ctx.close()

        # ══════════════════════ 2. 기능 무손실 (412×900) ══════════════════════
        ctx2 = new_ctx(br, 412, 900)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('FN:' + str(e)[:240]))
        goto(pg2, base_url)
        pg2.evaluate(NAV_JS); pg2.wait_for_timeout(100)
        pg2.evaluate("() => window.__talk.openDocSet('fee')"); pg2.wait_for_timeout(900)
        fn = pg2.evaluate("""() => {
          const q = s => document.querySelector(s);
          const st = window.__talk.dsState, ds = st || {};
          return { km: st.km, feeTab: ds.feeTab, tab1On: q('#dsFeeTab1').classList.contains('on'), tab2On: q('#dsFeeTab2').classList.contains('on'),
            kmBtns: [q('#dsKmMinus'), q('#dsKmPlus')].map(e => ({ id: e.id, al: e.getAttribute('aria-label'), step: e.getAttribute('data-dsstep') })),
            kmVal: q('#dsKm').value, rows: q('#dsTowTbl') ? q('#dsTowTbl').querySelectorAll('tbody tr').length : 0,
            segs: (window.__talk.DS_SEGS || []).length, kms: (window.__talk.DS_KMS || []).slice(), inc: (window.__talk.DS_TOW_INC || []).slice(),
            plate: q('#dsPlateBtn') ? q('#dsPlateBtn').textContent.trim() : '', plateR: (() => { const b = q('#dsPlateBtn').getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width, h: b.height }; })(),
            note: !!q('#dsNote'), zoomFns: [typeof window.__talk.dsZoomApply, typeof window.__talk.dsZoomState],
            canvases: [typeof window.__talk.dsConsentCanvas, typeof window.__talk.dsInvoiceCanvasPage1],
            acts: Array.from(document.querySelectorAll('#dsActsFee .ds-act')).map(e => e.innerText.trim().replace(/\\s+/g, ' ')),
            zoomState: window.__talk.dsZoomState()
          }; }""")
        check('v815-FN1 표준 요금표 기본 — 1 견인 탭 · 1km 증감(−/+) aria «%s»·«%s» step %s · 거리 입력 %s · 표 %d행(%d구간 × %s) · 번호판 찍기 «%s» · 특이사항 #dsNote %s · 하단 [%s]' %
              (fn['kmBtns'][0]['al'], fn['kmBtns'][1]['al'], fn['kmBtns'][1]['step'], fn['kmVal'] or '(빈칸)', fn['rows'], fn['segs'], fn['kms'], fn['plate'], fn['note'], ' | '.join(fn['acts'])),
              fn['tab1On'] and (not fn['tab2On']) and fn['kmBtns'][0]['al'] == '1km 줄이기' and fn['kmBtns'][1]['al'] == '1km 늘리기' and fn['kmBtns'][1]['step'] == '1'
              and fn['rows'] == len(fn['kms']) + 1 and fn['segs'] == 5 and fn['kms'] == [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]
              and fn['plate'] and fn['plateR']['w'] > 30 and fn['plateR']['r'] <= 412 and fn['note'] and len(fn['acts']) == 2, fn)
        # 거리 1km 증감
        pg2.evaluate("() => window.__talk.dsSetKm(25)"); pg2.wait_for_timeout(250)
        k1 = pg2.evaluate("() => ({ km: window.__talk.dsState.km, tow: window.__talkDSState.towAmount, amt: document.getElementById('dsKmAmt').value })")
        pg2.click('#dsKmPlus'); pg2.wait_for_timeout(250)
        k2 = pg2.evaluate("() => ({ km: window.__talk.dsState.km, val: document.getElementById('dsKm').value })")
        pg2.click('#dsKmMinus'); pg2.wait_for_timeout(250)
        k3 = pg2.evaluate("() => ({ km: window.__talk.dsState.km, val: document.getElementById('dsKm').value })")
        check('v815-FN2 거리 1km 단위: dsSetKm(25) → km %s · 견인운임 %s · 금액 «%s» → [+] %s → [−] %s' % (k1['km'], k1['tow'], k1['amt'], k2['km'], k3['km']),
              k1['km'] == 25 and k2['km'] == 26 and k3['km'] == 25 and k2['val'] == '26' and k3['val'] == '25', {'k1': k1, 'k2': k2, 'k3': k3})
        # 1견인 25km 2구간 → 150,500
        pg2.evaluate("() => { try { window.__talk.dsSelectCell(1, 25, false); } catch (e) {} }"); pg2.wait_for_timeout(300)
        c1 = pg2.evaluate("() => ({ seg: window.__talk.dsState.seg, km: window.__talk.dsState.km, tow: window.__talk.dsState.towOn, total: window.__talkDSState.total, amt: document.getElementById('dsKmAmt').value })")
        check('v815-FN2b 1견인 25km 2구간 선택 → 구간 %s · km %s · 견인 %s · 금액 «%s» · 총액 %s' % (c1['seg'], c1['km'], c1['tow'], c1['amt'], c1['total']),
              c1['seg'] == 1 and c1['km'] == 25 and c1['tow'] is True and c1['amt'] == '150,500원' and c1['total'] == 150500, c1)
        # 2 구난·실비: 크레인 (사용대수) · × 1대
        pg2.click('#dsFeeTab2'); pg2.wait_for_timeout(350)
        f2 = pg2.evaluate("""() => { const q=s=>document.querySelector(s); const cn = q('.ds-card[data-dsitem="crane"] .ds-cn'); const u = q('#dsU_crane'); const qty = q('#dsQ_crane');
          return { tab2: q('#dsFeeTab2').classList.contains('on'), cn: cn ? cn.textContent.replace(/\\s+/g,' ').trim() : '', u: u ? u.textContent : '', qty: qty ? qty.textContent : '',
            on0: q('.ds-card[data-dsitem="crane"]').classList.contains('is-on') }; }""")
        pg2.click('.ds-card[data-dsitem="crane"] .ds-cardmain'); pg2.wait_for_timeout(300)
        f2b = pg2.evaluate("""() => { const q=s=>document.querySelector(s); return { on: q('.ds-card[data-dsitem="crane"]').classList.contains('is-on'), p: q('#dsP_crane').textContent, u: q('#dsU_crane').textContent, qty: q('#dsQ_crane').textContent, total: window.__talkDSState.total }; }""")
        pg2.evaluate("() => window.__talk.dsQtyStep('crane', 1)"); pg2.wait_for_timeout(250)
        f2c = pg2.evaluate("""() => ({ qty: document.getElementById('dsQ_crane').textContent, u: document.getElementById('dsU_crane').textContent, total: window.__talkDSState.total })""")
        check('v815-FN3 2 구난·실비 — «%s» · 단가 «%s» · 수량 %s → 체크 → %s · +1대 «%s» (× 2대) · 총액 %s' % (f2['cn'], f2['u'], f2['qty'], f2b['p'], f2c['u'], f2c['total']),
              f2['tab2'] and '크레인 (사용대수)' in f2['cn'] and f2['u'].endswith('× 1대') and f2['qty'] == '1' and f2b['on'] and f2b['qty'] == '1'
              and f2c['qty'] == '2' and f2c['u'].endswith('× 2대') and f2c['total'] > f2b['total'], {'f2': f2, 'f2b': f2b, 'f2c': f2c})
        # 특이사항 입력 → ds.note · 줄 수 표시
        pg2.evaluate("""() => { const n = document.getElementById('dsNote'); if (n) { n.value = '후방 추돌 · 핸들 잠김 윈치 작업'; n.dispatchEvent(new Event('input', { bubbles: true })); } }"""); pg2.wait_for_timeout(300)
        note = pg2.evaluate("() => ({ note: window.__talk.dsState.note, cnt: (document.getElementById('dsNoteCount') || {}).textContent || '' })")
        check('v815-FN4 특이사항 입력 → state.note «%s» · 줄 수 안내 «%s»' % (note['note'][:24], note['cnt'][:30]),
              note['note'] == '후방 추돌 · 핸들 잠김 윈치 작업' and '줄' in note['cnt'], note)
        # 핀치 줌 배관 (1x~3x)
        zm = pg2.evaluate("""() => { const sc = document.getElementById('dsFeeScroll'); const z = window.__talk.dsZoomApply(sc, 1.5); const st = window.__talk.dsZoomState().dsFeeScroll; return { z: z, st: st, hasInner: st.hasInner, touch: st.touchAction }; }""")
        pg2.evaluate("() => window.__talk.dsZoomResetAll()"); pg2.wait_for_timeout(150)
        zm2 = pg2.evaluate("() => window.__talk.dsZoomState().dsFeeScroll.z")
        check('v815-FN5 핀치 줌 배관: dsZoomApply(1.5) → %s (zoom %s · .ds-zoomin 있음 %s · touch-action «%s» — pan-x pan-y pinch-zoom = manipulation) → 초기화 %s' % (zm['z'], zm['st']['zoomCss'], zm['hasInner'], zm['touch'], zm2),
              abs(zm['z'] - 1.5) < 0.01 and zm['hasInner'] and (('pinch-zoom' in (zm['touch'] or '')) or zm['touch'] == 'manipulation') and zm2 == 1, zm)
        # 미리보기 (컬러 A4 캔버스)
        pg2.click('#dsTab2'); pg2.wait_for_timeout(500)
        try:
            pv = pg2.evaluate("""async () => { try { const r = await window.__talk.dsPreview('invoice'); return { ok: true, r: r, hidden: document.getElementById('dsPrev').hidden, imgs: document.querySelectorAll('#dsPrevStage img').length }; } catch (e) { return { ok: false, err: String(e) }; } }""")
        except Exception as ex:
            pv = {'ok': False, 'err': str(ex)[:100]}
        pg2.wait_for_timeout(200)
        check('v815-FN6 표준요금 계산서 미리보기(컬러 A4 캔버스): pages %s · %s×%s px · #dsPrev 표시(hidden %s) · 이미지 %s장' %
              ((pv.get('r') or {}).get('pages'), (pv.get('r') or {}).get('w'), (pv.get('r') or {}).get('h'), pv.get('hidden'), pv.get('imgs')),
              pv.get('ok') is True and (pv.get('r') or {}).get('pages', 0) >= 1 and (pv.get('r') or {}).get('w', 0) > 500 and pv.get('hidden') is False and pv.get('imgs', 0) >= 1, pv)
        pg2.evaluate("() => { const b = document.getElementById('dsPrevX'); if (b) b.click(); }"); pg2.wait_for_timeout(250)
        # 동의서: 현장 동의 녹음 DOM · 서명
        pg2.click('#dsTab0'); pg2.wait_for_timeout(500)
        cre = pg2.evaluate("""() => { const q=s=>document.querySelector(s); const b=q('#cs-rec-btn'); const w=q('#cnSignWrap');
          return { btn: b ? b.textContent.trim() : '', shown: b ? !!b.getClientRects().length : false, fn: typeof window.consentRecToggle, fn2: typeof window.consentRecDownload,
            save: !!q('#cs-rec-save'), share: !!q('#cs-rec-share'), dict: !!q('#cs-rec-dict'), audio: !!q('#cs-rec-audio'), signWrap: !!w,
            signBtn: q('#cnSignClear') ? q('#cnSignClear').textContent.trim() : '', txt: (q('#dsConsentPaper') || {}).textContent.includes('구 난 동 의 서') }; }""")
        check('v815-FN7 구난동의서 — «구 난 동 의 서» 문서 %s · 현장 동의 녹음 «%s» 표시 %s · consentRecToggle %s · 저장/공유/받아쓰기 %s/%s/%s · 서명란 %s' %
              (cre['txt'], cre['btn'], cre['shown'], cre['fn'], cre['save'], cre['share'], cre['dict'], cre['signWrap']),
              cre['txt'] and cre['shown'] and '녹음' in cre['btn'] and cre['fn'] == 'function' and cre['fn2'] == 'function' and cre['save'] and cre['share'] and cre['dict'] and cre['audio'] and cre['signWrap'], cre)
        # 저장/공유 버튼 및 함수
        pg2.click('#dsTab2'); pg2.wait_for_timeout(450)
        sv = pg2.evaluate("""() => { const q=s=>document.querySelector(s); return { acts: Array.from(document.querySelectorAll('#dsActsDoc .ds-act')).map(e => ({ t: e.innerText.trim().replace(/\\s+/g,' '), a: e.getAttribute('data-dsact'), shown: !e.closest('.ds-acts').hidden, h: Math.round(e.getBoundingClientRect().height) })),
          fns: [typeof window.__talk.dsSavePng, typeof window.__talk.dsSavePdf, typeof window.__talk.dsShare], png: typeof window.__talk.dsInvoiceCanvasPage1 }; }""")
        check('v815-FN8 계산서 하단 3버튼 %s · 저장·PDF·공유 함수 %s · 캔버스 렌더 %s' % ([a['t'] for a in sv['acts']], sv['fns'], sv['png']),
              len(sv['acts']) == 3 and [a['a'] for a in sv['acts']] == ['preview', 'save', 'share'] and all(a['shown'] and a['h'] >= 30 for a in sv['acts'])
              and sv['fns'] == ['function', 'function', 'function'] and sv['png'] == 'function', sv)
        ctx2.close()

        # ══════════════════════ 3. CDP safe-area env 48/60/0 (412×900) — 확장 문서 · 서명 패드 ══════════════════════
        ctx3 = new_ctx(br, 412, 900)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('SAFE:' + str(e)[:200]))
        goto(pg3, base_url)
        pg3.evaluate(NAV_JS); pg3.wait_for_timeout(100)
        try:
            cdp = ctx3.new_cdp_session(pg3)
            pg3.evaluate("() => window.__talk.openDocSet('consent')"); pg3.wait_for_timeout(800)
            pg3.evaluate("() => { const w = document.getElementById('cnSignWrap'); if (w) w.scrollIntoView({ block: 'center' }); }"); pg3.wait_for_timeout(250)
            pg3.click('#cnSignWrap'); pg3.wait_for_timeout(500)
            sa = {}
            for envv in (48, 60, 0):
                cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 0, 'left': 0, 'bottom': envv, 'right': 0}})
                pg3.wait_for_timeout(260)
                sa[envv] = pg3.evaluate("""() => { const q=s=>document.querySelector(s); const c=q('.ds-sigmodal-card'); const b=q('#dsSigDone'); const r=b.getBoundingClientRect();
                  const nav=q('#testNavBar').getBoundingClientRect(); const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
                  return { padB: getComputedStyle(c).paddingBottom, btnB: Math.round(r.bottom), navT: Math.round(nav.top), hit: !!(hit && (hit===b || b.contains(hit))), h: Math.round(r.height) }; }""")
            def _pk(v): return float(str(v).replace('px', '') or 0)
            ok48 = abs(_pk(sa[48]['padB']) - 48) <= 1 and sa[48]['btnB'] <= sa[48]['navT'] + 0.5 and sa[48]['hit'] and sa[48]['h'] >= 46
            ok60 = abs(_pk(sa[60]['padB']) - 60) <= 0.6 and sa[60]['btnB'] <= sa[60]['navT'] + 0.5 and sa[60]['hit']
            ok0 = abs(_pk(sa[0]['padB']) - 48) <= 1 and sa[0]['btnB'] <= sa[0]['navT'] + 0.5 and sa[0]['hit']
            check('v815-SAFE CDP env(safe-area-inset-bottom) 반영(서명 패드): 48px→패딩 %s · 60px→%s · 0px(TWA)→%s · [서명 완료] bottom %s/%s/%s ≤ 네비 상단 %s · hit %s' %
                  (sa[48]['padB'], sa[60]['padB'], sa[0]['padB'], sa[48]['btnB'], sa[60]['btnB'], sa[0]['btnB'], sa[48]['navT'], (sa[48]['hit'], sa[60]['hit'], sa[0]['hit'])),
                  ok48 and ok60 and ok0, sa)
            cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 0, 'left': 0, 'bottom': 0, 'right': 0}})
            pg3.wait_for_timeout(200)
            pg3.evaluate("() => window.__talk.dsCloseSigModal(true)"); pg3.wait_for_timeout(200)
            # 확장 문서 하단 안전 패딩
            pg3.click('#dsTab1'); pg3.wait_for_timeout(500)
            pg3.click('.ds-kmbar .ds-openbig'); pg3.wait_for_timeout(750)
            fb = pg3.evaluate("""() => { const b=document.getElementById('dsFullBody'); const cs=getComputedStyle(b); return { padB: cs.paddingBottom, sw: b.scrollWidth, cw: b.clientWidth }; }""")
            check('v815-SAFE-b 확장 문서 하단 안전 패딩: #dsFullBody padding-bottom %s(≥48) · 가로 넘침 0(%s≤%s)' % (fb['padB'], fb['sw'], fb['cw']),
                  _pk(fb['padB']) >= 48 and fb['sw'] <= fb['cw'] + 1, fb)
            pg3.go_back(); pg3.wait_for_timeout(700)
        except Exception as ex:
            check('v815-SAFE CDP env(safe-area-inset-bottom) 반영', False, 'CDP err: ' + str(ex)[:240])
        ctx3.close()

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
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-docscan-v655.js', 'assets/rk-clean-v655.css', 'sw.js']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v815-9 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        # 캡처 저장 확인
        for sp in (S01, S02, S03, S04, S05, S06, S07, S08):
            check('v815 캡처 확인: ' + os.path.basename(sp), os.path.exists(sp) and os.path.getsize(sp) > 15000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')

        check('v815-10 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:5])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
