# -*- coding: utf-8 -*-
"""v815d 검증 — 24시 고객 앱(talk.html)
  사장님 원문: "로딩시 나오는 중간 삭제" · "앱시작시" · "처음 나오는건 놔두고" → "이건 중간이야"(첨부 Screenshot_20261221_071400_Chrome.jpg = talk.html .rk-intro)
  → 중간 2초 브랜드 인트로(.rk-intro — 렉카연대 · 1599-4984 / 슬로건 / 좋은 아침 · 24시간 전국 출동 준비 완료) 완전 제거
  ① talk.html: head 판정 스크립트(rk-intro-on · rekka_intro_slot · __rkIntroPlan) 삭제 + #rkIntro DOM 삭제
  ② assets/talk-mode.js: initRkIntro 타이머 삭제(2.2s + 0.35s 페이드아웃) · 잡기 힌트 지연 2650→320ms · window.__talkIntro={shown:false,skipped:'removed',done:true}
  ③ assets/talk-mode.css: .rk-intro* (rk-intro-on/beam/core/logo/brand/msg/slogan 등) 완전 제거 → 공식 슬로건은 홈·대화방에 그대로 유지
  ④ 앱 첫 로드 0ms부터 인트로 오버레이 0 · 즉시 홈 화면 · 4규격(360×780 · 412×900 · 674×841 · 841×674) · pageerror 0
  ④ (steering «색상» → 3색 파스텔) 구난동의서 = 연민트(#ccfbf1→#99f6e4 · #5eead4 · #134e4a · #115e59) · 표준 요금표 = 기존 연하늘 유지 · 표준요금 계산서 배너 + 표 헤더(구분·산출내역·금액·비고) = 연보라(#ede9fe→#ddd6fe · #c4b5fd · #3b0764 · #4c1d95) · 저장/인쇄 PNG 캔버스(cvHeader 팔레트·표 헤더·별첨) 동일
  ⑤ (steering «막대사각으로 좀여유있게») 상단 항목 5개 태그(견인 운임·구난장비·하체·보관·할증·추가 실비) → 문서 가로 폭 100% 5등분 네모 막대 — .ds-tags4 display:grid repeat(5,1fr) · gap 5px · .t border-radius 7px · min-height 30px · 가운데 정렬 · word-break:keep-all · 360x780 잘림·겹침 0(구난동의서+표준요금 계산서) · PNG cvTagPills 5등분 동일
  ⑥ 미리보기 폴더 shots/v815d_preview/ 7종(412×900 동의서·계산서·저장PNG·360×780 소형폰 동의서·연하늘 유지·확장)
  ⑦ sw rekka-24h-v815d · LIVE CDN sha256
  사용: python3 verify_v815d.py          (로컬)
        LIVE=1 python3 verify_v815d.py   (실서버 + CDN sha256)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse, base64, io
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815d'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8899
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815d&dev=4984'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815d&dev=4984' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_첫로드_인트로없음_홈직통_412x900.png'
S02 = SHOTS + '/02_첫로드_인트로없음_홈직통_360x780.png'
S03 = SHOTS + '/03_첫로드_인트로없음_홈직통_674x841.png'
S04 = SHOTS + '/04_첫로드_인트로없음_홈직통_841x674.png'

fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:1400]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)


# 0ms~2600ms 타임라인 기록기 — 문서 시작 시점에 설치되어 첫 rAF부터 상태를 남긴다
REC = r"""
(() => {
  try {
    localStorage.setItem('rk_prelaunch_ok', '4984');
    /* v811b 조건(시간대 첫 접속)을 일부러 만들어 둔다 — 예전 코드라면 여기서 인트로가 떠야 한다 */
    localStorage.setItem('rekka_intro_slot', '2000-01-01_AM');
  } catch (e) {}
  window.__introSeq = [];
  const snap = () => {
    const q = s => document.querySelector(s);
    const intro = document.getElementById('rkIntro');
    const root = document.getElementById('talkRoot');
    const home = document.querySelector('.tr-view[data-view="home"]');
    const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    const r = root ? root.getBoundingClientRect() : null;
    const cs = root ? getComputedStyle(root) : null;
    let homeVis = false;
    if (home) { const c = getComputedStyle(home); const b = home.getBoundingClientRect();
      homeVis = c.display !== 'none' && c.visibility !== 'hidden' && parseFloat(c.opacity) > 0.5 && b.width > 50 && b.height > 50; }
    const al = document.getElementById('appLoading');
    window.__introSeq.push({
      t: Math.round(performance.now()), rs: document.readyState,
      hasIntroDom: !!intro, introN: document.querySelectorAll('#rkIntro, .rk-intro').length,
      htmlIntroOn: document.documentElement.classList.contains('rk-intro-on'),
      htmlIntroPm: document.documentElement.classList.contains('rk-intro-pm'),
      slot: (() => { try { return localStorage.getItem('rekka_intro_slot'); } catch (e) { return 'x'; } })(),
      plan: !!window.__rkIntroPlan,
      talkIntroShown: window.__talkIntro ? window.__talkIntro.shown : null,
      view: (window.__talk && window.__talk.state) ? window.__talk.state.view : null,
      rootDisp: cs ? cs.display : null, rootVis: cs ? cs.visibility : null, rootOp: cs ? cs.opacity : null,
      rootRect: r ? [Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height)] : null,
      homeVisible: homeVis, homeOn: home ? home.classList.contains('is-on') : null,
      topId: top ? (top.id || top.tagName) : null,
      topInRoot: !!(top && top.closest && top.closest('#talkRoot')),
      topInIntro: !!(top && top.closest && top.closest('#rkIntro, .rk-intro')),
      appLoadingHidden: al ? al.hidden : null
    });
  };
  const tick = () => { snap(); if (performance.now() < 2000) requestAnimationFrame(tick); };
  const iv = setInterval(() => { if (performance.now() < 2000) snap(); }, 50);
  requestAnimationFrame(tick);
})();
"""

FINAL_JS = r"""() => {
  const q = s => document.querySelector(s);
  const root = q('#talkRoot');
  const home = q('.tr-view[data-view="home"]');
  const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  const cs = root ? getComputedStyle(root) : null;
  const r = root ? root.getBoundingClientRect() : null;
  const hcs = home ? getComputedStyle(home) : null;
  const hr = home ? home.getBoundingClientRect() : null;
  const al = q('#appLoading');
  return {
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
    view: (window.__talk && window.__talk.state) ? window.__talk.state.view : null,
    hasIntroDom: !!document.getElementById('rkIntro'),
    introN: document.querySelectorAll('#rkIntro, .rk-intro, .rk-intro-beam, .rk-intro-logo, .rk-intro-slogan').length,
    htmlCls: document.documentElement.className,
    htmlIntroOn: document.documentElement.classList.contains('rk-intro-on'),
    htmlIntroPm: document.documentElement.classList.contains('rk-intro-pm'),
    slot: (() => { try { return localStorage.getItem('rekka_intro_slot'); } catch (e) { return 'x'; } })(),
    plan: !!window.__rkIntroPlan,
    ti: window.__talkIntro || null,
    rootDisp: cs ? cs.display : null, rootVis: cs ? cs.visibility : null, rootOp: cs ? cs.opacity : null,
    rootRect: r ? [Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height)] : null,
    homeDisp: hcs ? hcs.display : null, homeOp: hcs ? hcs.opacity : null, homeOn: home ? home.classList.contains('is-on') : null,
    homeRect: hr ? [Math.round(hr.top), Math.round(hr.left), Math.round(hr.width), Math.round(hr.height)] : null,
    topTag: top ? (top.id || top.tagName) : null,
    topInRoot: !!(top && top.closest && top.closest('#talkRoot')),
    topInIntro: !!(top && top.closest && top.closest('#rkIntro, .rk-intro')),
    appLoadingHidden: al ? al.hidden : null,
    bodyOverflowX: document.documentElement.scrollWidth - innerWidth
  };
}"""

# v815d (steering) — #dsKm(거리 입력칸) 넓힘 + 금액 칸(#dsKmAmt)과 같은 연한 빨강 통일
KM_JS = r"""() => {
  const q = s => document.querySelector(s);
  const R = e => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left * 10) / 10, r: Math.round(b.right * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, t: Math.round(b.top * 10) / 10, b: Math.round(b.bottom * 10) / 10 }; };
  const km = q('#dsKm'), amt = q('#dsKmAmt'), bar = q('.ds-kmbar');
  const C = e => { const s = getComputedStyle(e); return { bg: s.backgroundColor, bd: s.borderTopColor, col: s.color, caret: s.caretColor, fs: s.fontSize, anim: s.animationName, sh: s.boxShadow, radius: s.borderTopLeftRadius }; };
  return { km: km ? R(km) : null, amt: amt ? R(amt) : null, bar: bar ? R(bar) : null,
    barSW: bar ? bar.scrollWidth : null, barCW: bar ? bar.clientWidth : null,
    kmC: km ? C(km) : null, amtC: amt ? C(amt) : null,
    sw: document.documentElement.scrollWidth, iw: innerWidth, full: window.__talk.dsFullIsOpen(),
    active: document.activeElement ? document.activeElement.id : null, val: km ? km.value : null, amtVal: amt ? amt.value : null };
}"""


# v815d (steering) — 상단 항목 5개 태그 → 문서 가로 폭 100% 5등분 네모 막대
TAGS_JS = r"""(sel) => {
  const paper = document.querySelector(sel); if (!paper) return null;
  const box = paper.querySelector('.ds-tags4'); if (!box) return { none: true };
  const cs = getComputedStyle(box);
  const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const bb = R(box), pb = R(paper);
  const items = [...box.querySelectorAll('.t')].map(t => {
    const c = getComputedStyle(t), r = R(t);
    const rg = document.createRange(); rg.selectNodeContents(t); const tr = rg.getBoundingClientRect();
    return { txt: t.textContent.trim(), r, sw: t.scrollWidth, cw: t.clientWidth,
      fs: c.fontSize, br: c.borderTopLeftRadius, disp: c.display, wb: c.wordBreak, ta: c.textAlign,
      tr: { l: tr.left, r: tr.right, w: tr.width, h: tr.height } };
  });
  return { disp: cs.display, colVals: cs.gridTemplateColumns, cols: cs.gridTemplateColumns.split(' ').length,
    gap: cs.columnGap, box: bb, paper: pb, items, sw: document.documentElement.scrollWidth, iw: innerWidth };
}"""
TAG_LABELS = ['견인 운임', '구난장비', '하체·보관', '할증', '추가 실비']


def tiles_problems(m):
    if not m or m.get('none'): return ['no .ds-tags4']
    p = []
    if m.get('disp') != 'grid': p.append('display=' + str(m.get('disp')))
    if m.get('cols') != 5: p.append('cols=' + str(m.get('cols')))
    if m.get('gap') != '5px': p.append('gap=' + str(m.get('gap')))
    its = m.get('items') or []
    if len(its) != 5: return p + ['items=%d' % len(its)]
    if [x['txt'] for x in its] != TAG_LABELS: p.append('labels=' + str([x['txt'] for x in its]))
    ws = [x['r']['w'] for x in its]
    if max(ws) - min(ws) > 1.0: p.append('widths=%s' % [round(x, 1) for x in ws])
    tops = [x['r']['t'] for x in its]
    if max(tops) - min(tops) > 0.6: p.append('rows differ %s' % [round(x, 1) for x in tops])
    if abs(its[0]['r']['l'] - m['box']['l']) > 1.2: p.append('left gap %.1f' % (its[0]['r']['l'] - m['box']['l']))
    if abs(its[-1]['r']['r'] - m['box']['r']) > 1.2: p.append('right gap %.1f' % (m['box']['r'] - its[-1]['r']['r']))
    for i, it in enumerate(its):
        r = it['r']
        if i + 1 < len(its) and r['r'] > its[i + 1]['r']['l'] + 0.5: p.append('overlap %d' % i)
        if it['br'] != '7px': p.append('radius %s' % it['br'])
        if it['disp'] != 'flex': p.append('disp %s' % it['disp'])
        if it['wb'] != 'keep-all': p.append('word-break %s' % it['wb'])
        if it['ta'] != 'center': p.append('text-align %s' % it['ta'])
        if not (28 <= r['h'] <= 34): p.append('h %.1f' % r['h'])
        if it['sw'] > it['cw'] + 1: p.append('clip %s %s>%s' % (it['txt'], it['sw'], it['cw']))
        if it['tr']['l'] < r['l'] + 1.0 or it['tr']['r'] > r['r'] - 1.0: p.append('text out %s' % it['txt'])
        if abs((it['tr']['l'] + it['tr']['r']) / 2 - (r['l'] + r['r']) / 2) > 2.5: p.append('not centered %s' % it['txt'])
        if it['tr']['h'] > r['h']: p.append('text tol %s' % it['txt'])
    if m.get('sw', 0) > m.get('iw', 0) + 1: p.append('page overflowX %s>%s' % (m.get('sw'), m.get('iw')))
    return p


def tiles_brief(m):
    if not m or m.get('none'): return 'none'
    its = m.get('items') or []
    return {'grid': [m.get('disp'), m.get('cols'), m.get('gap')],
            'widths': [round(x['r']['w'], 1) for x in its], 'h': [round(x['r']['h'], 1) for x in its],
            'fs': [x['fs'] for x in its], 'br': [x['br'] for x in its],
            'sw': [x['sw'] for x in its], 'cw': [x['cw'] for x in its],
            'textW': [round(x['tr']['w'], 1) for x in its], 'overflowX': m.get('sw', 0) - m.get('iw', 0)}


def km_color_ok(m):
    c = m.get('kmC') or {}
    return (c.get('bg') == 'rgb(254, 242, 242)' and c.get('bd') == 'rgb(252, 165, 165)'
            and c.get('col') == 'rgb(185, 28, 28)' and c.get('caret') == 'rgb(185, 28, 28)')


def km_focus_ok(m):
    c = m.get('kmC') or {}
    sh = c.get('sh') or ''
    return (m.get('active') == 'dsKm' and c.get('anim') == 'dsInputGlowRed'
            and c.get('bg') == 'rgb(255, 248, 248)' and c.get('col') == 'rgb(185, 28, 28)'
            and c.get('bd') == 'rgb(248, 113, 113)'
            and ('248, 113, 113' in sh or '239, 68, 68' in sh) and '56, 189, 248' not in sh)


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
        pg.wait_for_timeout(1500)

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
          let sw = '', tm = '', tc = '', th = '';
          try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); th = await (await fetch('talk.html?t=' + Date.now())).text(); } catch (e) {}
          const iC = tc.lastIndexOf('v815c —'); const cblock = iC >= 0 ? tc.slice(iC) : '';
          const palSky = tm.includes("var CV_PAL_SKY = { c0: '#e0f2fe', c1: '#bae6fd', bd: '#7dd3fc', title: '#0f2942', sub: '#334155' };");
          const palMint = tm.includes("var CV_PAL_MINT = { c0: '#ccfbf1', c1: '#99f6e4', bd: '#5eead4', title: '#134e4a', sub: '#115e59' };");
          const palLav = tm.includes("var CV_PAL_LAV = { c0: '#ede9fe', c1: '#ddd6fe', bd: '#c4b5fd', title: '#3b0764', sub: '#4c1d95' };");
          const cvCall = tm.includes("'[별지 제15호서식]', '', when, null, CV_PAL_MINT);") && tm.includes("'국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준', '', '', '', null, CV_PAL_LAV);");
          const cvInvTbl = tm.includes("x.fillStyle = '#ede9fe'; x.fillRect(P, y, avail, hh);") && tm.includes("x.fillStyle = '#ede9fe'; x.fillRect(P, y, vcol, hh);") && tm.includes("x.strokeStyle = '#c4b5fd'; x.lineWidth = 1; x.strokeRect(P, y, avail, hh);") && tm.includes("x.fillStyle = '#3b0764'; x.font = '900 ' + Math.round(valF * 0.86) + 'px ' + FT;");
          const cvAttach = tm.includes("g.addColorStop(0, '#ede9fe'); g.addColorStop(1, '#ddd6fe');");
          const cvTags5 = tm.includes("var gap = 8, n = tags.length, colW = (maxW - gap * (n - 1)) / n;") && tm.includes("var hgt = Math.round(fsz * 1.7);");
          const cssMint = tc.includes('#dsWrap #dsConsentPaper .ds-ph{') && tc.includes('linear-gradient(135deg,#ccfbf1 0%,#99f6e4 100%)!important') && tc.includes('border:1.5px solid #5eead4!important') && tc.includes('#dsWrap #dsConsentPaper .ds-ph-l b,') && tc.includes('color:#134e4a!important') && tc.includes('#dsWrap #dsConsentPaper .ds-ph-l i,') && tc.includes('color:#115e59!important');
          const cssLav = tc.includes('#dsWrap #dsInvoicePaper .ds-ph{') && tc.includes('linear-gradient(135deg,#ede9fe 0%,#ddd6fe 100%)!important') && tc.includes('border:1.5px solid #c4b5fd!important') && tc.includes('#dsWrap #dsInvoicePaper .ds-ph-l b,') && tc.includes('color:#3b0764!important') && tc.includes('#dsWrap #dsInvoicePaper .ds-ph-l i,') && tc.includes('color:#4c1d95!important') && tc.includes('#dsWrap #dsInvoicePaper .ds-ioff thead th{ background:#ede9fe!important; color:#3b0764!important; border-color:#c4b5fd!important; }');
          const cssTiles = tc.includes('display:grid!important; grid-template-columns:repeat(5,1fr)!important; gap:5px!important;') && tc.includes('min-height:30px; padding:3px 2px;') && tc.includes('border-radius:7px!important') && tc.includes('text-align:center; white-space:normal; word-break:keep-all;');
          const hdLight = tc.includes('.ds-ph{display:flex;align-items:center;justify-content:space-between;gap:.45em;padding:.38em .45em;border-radius:.8em;color:#0f2942;')
            && tc.includes('background:linear-gradient(135deg,#e0f2fe 0%,#bae6fd 100%);border:1.5px solid #7dd3fc}')
            && tc.includes('.ds-ioff thead th{background:#e0f2fe;color:#0f2942;')
            && tc.includes('.ds-ph-l i{display:block;font-style:normal;font-size:.62em;font-weight:700;color:#334155')
            && palSky && palMint && palLav && cvCall && cvInvTbl && cvAttach && cvTags5 && cssMint && cssLav && cssTiles
            && !tm.includes("x.fillStyle = '#0d4a7a'; x.fillRect") && !tm.includes("g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.52, '#1f66d8')");
          return { js, css, camJs, camCss, hdLight, cssMint, cssLav, cssTiles, palMint, palLav, cvCall, cvInvTbl, cvAttach, cvTags5,
            cache: sw.includes("var CACHE = 'rekka-24h-v815d'") || sw.includes("var CACHE = 'rekka-24h-v816'"),
            oldCache: sw.includes("var CACHE = 'rekka-24h-v815c'"),
            core: sw.includes("'./talk.html?v=815d'") && sw.includes("'./assets/talk-mode.css?v=815d'") && sw.includes("'./assets/talk-mode.js?v=815d'")
              && sw.includes("'./assets/rk-talk-cam-v803.js?v=815d'"),
            swNote: sw.indexOf('v815d — 2026-12-21') >= 0,
            m568: th.includes('assets/boot/m56854.js?v=815d'),
            bundle: tm.includes('assets/rk-docscan-v655.js?v=815d') && tm.includes('assets/rk-clean-v655.css?v=815d') && tm.includes('assets/rk-cctv-v813.css?v=815d'),
            oldTag: th.includes('?v=815c') || th.includes('?v=815b'),
            htmlNoIntro: !th.includes('id="rkIntro"') && !th.includes('rk-intro-beam') && !th.includes('rk-intro-on') && !th.includes('rekka_intro_slot') && !th.includes('__rkIntroPlan'),
            jsNoIntro: !tm.includes('function initRkIntro') && !tm.includes("classList.add('rk-intro-on')") && !tm.includes("classList.contains('rk-intro-on')") && !tm.includes("getElementById('rkIntro')") && !tm.includes('rekka_intro_slot'),
            jsMarker: tm.includes("{ shown: false, skipped: 'removed', visible: false, fading: false, done: true, durationMs: 0, fadeMs: 0 }"),
            cssNoIntro: !tc.includes('.rk-intro{') && !tc.includes('html.rk-intro-on .rk-intro') && !tc.includes('.rk-intro-beam') && !tc.includes('.rk-intro-slogan') && !tc.includes('.rk-intro-logo'),
            cssV815cKept: !!cblock && cblock.includes('.ds-full-arrow{') && cblock.includes('.ds-full-pg{') && cblock.includes('@keyframes dsFullInR'),
            sloganKept: tm.includes('미래를 보다, 현실을 산다. 편리함을 내 손에.')
          }; }""")
        ok0 = ('talk-mode.js?v=815d' in v0['js'] and 'talk-mode.css?v=815d' in v0['css'] and 'rk-talk-cam-v803.js?v=815d' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815d' in v0['camCss']
               and v0['cache'] and not v0['oldCache'] and v0['core'] and v0['swNote'] and v0['m568'] and v0['bundle'] and not v0['oldTag']
               and v0['htmlNoIntro'] and v0['jsNoIntro'] and v0['jsMarker'] and v0['cssNoIntro'] and v0['cssV815cKept'] and v0['sloganKept']
               and v0['hdLight'])
        check('v815d-0 버전 태그·정적 마커: talk-mode.css/js?v=815d · rk-talk-cam-v803?v=815d · m56854?v=815d · sw CACHE rekka-24h-v815d + CORE + v815d 주석 · '
              'HTML/JS/CSS 에서 #rkIntro·rk-intro-on·rk-intro-*·rekka_intro_slot·initRkIntro·rkIntroPlan 0 · __talkIntro 마커 · '
              'v815c 좌우화살표 CSS·공식 슬로건 유지 · 3색 파스텔 헤더 CSS(동의서 연민트 #ccfbf1→#99f6e4·#5eead4·#134e4a·#115e59 / 계산서 연보라 #ede9fe→#ddd6fe·#c4b5fd·#3b0764·#4c1d95 + 표 헤더) · 캔버스 cvHeader 팔레트 CV_PAL_SKY/MINT/LAV·표 헤더·별첨·cvTagPills 5등분 · CSS 5등분 네모 막대(grid repeat(5,1fr)·gap 5px·radius 7px·min-height 30px·keep-all)',
              ok0, {k: v0[k] for k in ('cache', 'oldCache', 'core', 'swNote', 'm568', 'bundle', 'oldTag', 'htmlNoIntro', 'jsNoIntro', 'jsMarker', 'cssNoIntro', 'cssV815cKept', 'sloganKept', 'hdLight', 'cssMint', 'cssLav', 'cssTiles', 'palMint', 'palLav', 'cvCall', 'cvInvTbl', 'cvAttach', 'cvTags5')})
        ctx0.close()

        # ══════════════════════ 1. 4규격 — 첫 로드 0ms부터 인트로 0 · 즉시 홈 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            ctx = new_ctx(br, w, hh)
            ctx.add_init_script(REC)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            frames = []
            cdp = ctx.new_cdp_session(pg)
            t0 = [time.time() * 1000.0]

            def on_frame(ev, frames=frames, t0=t0, cdp=cdp, tag=tag):
                ts = float(ev.get('metadata', {}).get('timestamp', 0)) * 1000.0
                frames.append((int(round(ts - t0[0])), ev.get('data')))
                try: cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
                except Exception: pass
            cdp.on('Page.screencastFrame', on_frame)
            cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 70, 'maxWidth': w, 'maxHeight': hh, 'everyNthFrame': 1})
            t0[0] = time.time() * 1000.0
            pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='commit', timeout=60000)
            pg.wait_for_timeout(2100)
            seq = pg.evaluate('() => window.__introSeq || []')
            fin = pg.evaluate(FINAL_JS)
            cdp.send('Page.stopScreencast')
            # 첫 프레임 저장(증거) — 412 는 특히 처음 3프레임
            if w == 412 and frames:
                os.makedirs(SHOTS + '/frames_412', exist_ok=True)
                for i, (rel, data) in enumerate(frames[:6]):
                    if data:
                        open('%s/frames_412/%02d_%04dms.jpg' % (SHOTS, i, rel), 'wb').write(base64.b64decode(data))
            n = len(seq)
            any_intro_dom = any(s['hasIntroDom'] for s in seq) or any(s['introN'] > 0 for s in seq)
            any_intro_cls = any(s['htmlIntroOn'] or s['htmlIntroPm'] for s in seq)
            any_plan = any(s['plan'] for s in seq)
            any_top_intro = any(s['topInIntro'] for s in seq)
            slot_kept = all(s['slot'] == '2000-01-01_AM' for s in seq)
            # 본문(talkRoot)이 처음 그려진 첫 샘플
            first_body = next((s for s in seq if s['rootRect'] and s['rootRect'][2] >= w - 2), None)
            first_home = next((s for s in seq if s['view'] == 'home'), None)
            first_home_vis = next((s for s in seq if s['homeVisible']), None)
            first = seq[0] if seq else None
            live_dom_ok = (not any_intro_dom and not any_intro_cls and not any_plan and not any_top_intro and slot_kept
                           and first_body is not None and first_body['topInRoot'] and not first_body['topInIntro']
                           and first_home is not None and first_home['t'] <= 1500
                           and first_home_vis is not None and first_home_vis['t'] <= 1500)
            check('v815d-1%s %s: 첫 로드 0ms부터 인트로 오버레이 0 — 샘플 %d개(첫 샘플 %sms · ready %s) · #rkIntro/도트 0(%s · 노드 %s) · '
                  'html.rk-intro-on/-pm 0(%s) · __rkIntroPlan 0(%s) · rekka_intro_slot 덮어쓰기 0(%s) · 본문 첫 표시 %sms(top %s · talkRoot %s · intro %s · %sx%s) · '
                  '홈 표시 %sms(view home %sms) · 프레임 %d장' %
                  (tag, name, n, first['t'] if first else None, first['rs'] if first else None,
                   any_intro_dom, (first or {}).get('introN'), any_intro_cls, any_plan, slot_kept,
                   first_body['t'] if first_body else None, (first_body or {}).get('topId'), (first_body or {}).get('topInRoot'), (first_body or {}).get('topInIntro'),
                   (first_body or {}).get('rootRect', [None, None, None, None])[2] if first_body else None, (first_body or {}).get('rootRect', [None, None, None, None])[3] if first_body else None,
                   first_home_vis['t'] if first_home_vis else None, first_home['t'] if first_home else None, len(frames)),
                  live_dom_ok, {'first': first, 'first_body': first_body, 'first_home': first_home, 'first_home_vis': first_home_vis,
                                'any_intro_dom': any_intro_dom, 'any_intro_cls': any_intro_cls, 'any_plan': any_plan, 'slot_kept': slot_kept})
            ok_fin = (fin['view'] == 'home' and fin['hasIntroDom'] is False and fin['introN'] == 0
                      and not fin['htmlIntroOn'] and not fin['htmlIntroPm'] and not fin['plan']
                      and fin['slot'] == '2000-01-01_AM'
                      and fin['ti'] and fin['ti'].get('shown') is False and fin['ti'].get('skipped') == 'removed' and fin['ti'].get('done') is True and fin['ti'].get('durationMs') == 0
                      and fin['rootDisp'] != 'none' and fin['rootVis'] == 'visible' and float(fin['rootOp']) >= 0.99
                      and fin['rootRect'] and abs(fin['rootRect'][0]) <= 1 and abs(fin['rootRect'][1]) <= 1 and abs(fin['rootRect'][2] - w) <= 1 and abs(fin['rootRect'][3] - hh) <= 1
                      and fin['homeOn'] is True and fin['homeDisp'] != 'none' and float(fin['homeOp']) >= 0.99
                      and fin['topInRoot'] is True and fin['topInIntro'] is False and fin['appLoadingHidden'] is True
                      and fin['bodyOverflowX'] <= 1)
            check('v815d-2%s %s: 로드 직후 즉시 홈 화면 — view %s · talkRoot %s/%s/%s(%s) · home is-on %s(%s/%s, %s) · 정중앙 %s(talkRoot %s · intro %s) · '
                  '#appLoading 숨김 %s · __talkIntro %s · 가로 넘침 %s · pageerror %s' %
                  (tag, name, fin['view'], fin['rootDisp'], fin['rootVis'], fin['rootOp'], fin['rootRect'],
                   fin['homeOn'], fin['homeDisp'], fin['homeOp'], fin['homeRect'], fin['topTag'], fin['topInRoot'], fin['topInIntro'],
                   fin['appLoadingHidden'], fin['ti'], fin['bodyOverflowX'], len([e for e in errs if e.startswith(tag)])),
                  ok_fin, {'fin': fin})
            shot_path = {412: S01, 360: S02, 674: S03, 841: S04}[w]
            pg.wait_for_timeout(120)
            pg.screenshot(path=shot_path)

            # ── v815d (steering) — #dsKm 넓힘 + 금액 칸과 같은 연한 빨강 (기본 · 확장 요금표 둘 다) ──
            pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(900)
            kb = pg.evaluate(KM_JS)
            kb_w_ok = (52 <= kb['km']['w'] <= 56) if w <= 360 else (58 <= kb['km']['w'] <= 66)
            kb_ok = (kb_w_ok and kb['km']['r'] <= kb['amt']['l'] + 0.5 and km_color_ok(kb)
                     and kb['sw'] <= kb['iw'] + 1 and kb['barSW'] <= kb['barCW'] + 1 and kb['full'] is False)
            check('v815d-3%s %s: 기본 요금표 #dsKm 넓힘 + 금액 칸과 같은 빨강 — 폭 %s(%s~%s) · 높이 %s · 금액 간격 %s · bg %s · border %s · 글씨 %s · caret %s · 포커스 전 · 가로 넘침 %s/%s · kmbar %s≤%s' %
                  (tag, name, kb['km']['w'], 52 if w <= 360 else 58, 56 if w <= 360 else 66, kb['km']['h'], round(kb['amt']['l'] - kb['km']['r'], 1),
                   kb['kmC']['bg'], kb['kmC']['bd'], kb['kmC']['col'], kb['kmC']['caret'], kb['sw'], kb['iw'], kb['barSW'], kb['barCW']),
                  kb_ok, {'km': kb['km'], 'amt': kb['amt'], 'kmC': kb['kmC'], 'sw': kb['sw'], 'barSW': kb['barSW'], 'barCW': kb['barCW']})
            pg.click('#dsKm'); pg.wait_for_timeout(320)
            kbf = pg.evaluate(KM_JS)
            check('v815d-4%s %s: 기본 요금표 #dsKm 포커스 → 금액 칸과 같은 빨강 반짝 글로우 — active %s · animation %s · bg %s · 글씨 %s · box-shadow %s' %
                  (tag, name, kbf['active'], kbf['kmC']['anim'], kbf['kmC']['bg'], kbf['kmC']['col'], str(kbf['kmC']['sh'])[:70]),
                  km_focus_ok(kbf), {'active': kbf['active'], 'kmC': kbf['kmC']})
            if w == 412:
                pg.keyboard.type('376', delay=50); pg.wait_for_timeout(420)
                pg.screenshot(path=SHOTS + '/06_기본요금표_거리칸_빨강통일_412x900.png')
                pg.evaluate("() => { try { document.activeElement && document.activeElement.blur(); } catch (e) {} }"); pg.wait_for_timeout(140)
            pg.evaluate("() => { try { document.activeElement && document.activeElement.blur(); } catch (e) {} }"); pg.wait_for_timeout(140)
            pg.click('.ds-kmbar .ds-openbig'); pg.wait_for_timeout(880)
            kf = pg.evaluate(KM_JS)
            kf_w_ok = (52 <= kf['km']['w'] <= 56) if w <= 360 else (72 <= kf['km']['w'] <= 80)
            kf_ok = (kf['full'] is True and kf_w_ok and kf['km']['r'] <= kf['amt']['l'] + 0.5 and km_color_ok(kf)
                     and kf['sw'] <= kf['iw'] + 1 and kf['barSW'] <= kf['barCW'] + 1)
            check('v815d-5%s %s: 확장 요금표(100%% 풀화면) #dsKm 넓힘 + 같은 빨강 — full %s · 폭 %s(%s~%s) · 높이 %s · 금액 간격 %s · bg %s · border %s · 글씨 %s · 가로 넘침 %s/%s · kmbar %s≤%s' %
                  (tag, name, kf['full'], kf['km']['w'], 52 if w <= 360 else 72, 56 if w <= 360 else 80, kf['km']['h'], round(kf['amt']['l'] - kf['km']['r'], 1),
                   kf['kmC']['bg'], kf['kmC']['bd'], kf['kmC']['col'], kf['sw'], kf['iw'], kf['barSW'], kf['barCW']),
                  kf_ok, {'full': kf['full'], 'km': kf['km'], 'amt': kf['amt'], 'kmC': kf['kmC'], 'sw': kf['sw'], 'barSW': kf['barSW'], 'barCW': kf['barCW']})
            pg.click('#dsKm'); pg.wait_for_timeout(320)
            kff = pg.evaluate(KM_JS)
            check('v815d-6%s %s: 확장 요금표 #dsKm 포커스 → 빨강 반짝 글로우 — active %s · animation %s · bg %s · 글씨 %s · box-shadow %s' %
                  (tag, name, kff['active'], kff['kmC']['anim'], kff['kmC']['bg'], kff['kmC']['col'], str(kff['kmC']['sh'])[:70]),
                  km_focus_ok(kff) and kff['full'] is True, {'active': kff['active'], 'kmC': kff['kmC']})
            if w == 412:
                pg.screenshot(path=SHOTS + '/05_확장요금표_거리칸_빨강통일_412x900.png')
            res_table[name] = {'samples': n, 'frames': len(frames), 'pageerror': len([e for e in errs if e.startswith(tag)]),
                               'overflowX': fin['bodyOverflowX'], 'firstSampleMs': first['t'] if first else None,
                               'homeViewMs': first_home['t'] if first_home else None,
                               'kmBaseW': kb['km']['w'], 'kmFullW': kf['km']['w']}
            ctx.close()

        # ══════════════════════ 7. 3장 컬러 서류 헤더 3색 파스텔(연민트·연하늘·연보라) + 5등분 네모 막대 + PNG 대비 ══════════════════════
        def lum(rgb):
            def ch(v):
                v = v / 255.0
                return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
            return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])

        def contrast(a, b):
            la, lb = lum(a), lum(b)
            hi, lo = max(la, lb), min(la, lb)
            return (hi + 0.05) / (lo + 0.05)

        def png_stats(path):
            im = Image.open(path).convert('RGB')
            w, h = im.size
            # 1) 헤더 배너 영역(상단 P=34~130) — 밝기·대비
            reg = im.crop((40, 36, w - 40, 128))
            px = list(reg.getdata())
            # 가장 흔한(배경) 색 = 중앙값 근사
            from collections import Counter
            common = Counter(px).most_common(1)[0][0]
            # 텍스트(가장 어두운 픽셀)
            darkest = min(px, key=lambda c: c[0] + c[1] + c[2])
            # 2) 진한 남색(#0d4a7a=13,74,122) 배경 덩어리 = 한 줄에서 연속 60px 이상 같은 색 띠 (글씨 안티앨리어스 제외)
            maxrun = 0
            for yy in range(h):
                run = 0
                for xx in range(w):
                    c = im.getpixel((xx, yy))
                    if abs(c[0] - 13) <= 6 and abs(c[1] - 74) <= 6 and abs(c[2] - 122) <= 6:
                        run += 1
                        if run > maxrun: maxrun = run
                    else:
                        run = 0
            return {'size': [w, h], 'bg': common, 'dark': darkest, 'contrast': round(contrast(common, darkest), 2), 'darkNavyRun': maxrun, 'bgLum': round(lum(common), 3)}

        ctxH = new_ctx(br, 412, 900)
        pgH = ctxH.new_page()
        pgH.on('pageerror', lambda e: errs.append('H:' + str(e)[:240]))
        goto(pgH, base_url)
        pgH.evaluate("() => window.__talk.openDocSet('consent')"); pgH.wait_for_timeout(950)
        hdC = pgH.evaluate("""() => {
          const q=s=>document.querySelector(s);
          const C=e=>{ if(!e) return null; const s=getComputedStyle(e); return { bgImg:s.backgroundImage, bg:s.backgroundColor, bd:s.borderTopColor, col:s.color, bdw:s.borderTopWidth, sh:s.boxShadow, ts:s.textShadow }; };
          const ph=q('#dsConsentPaper .ds-ph');
          return { ph:C(ph), i:C(q('#dsConsentPaper .ds-ph-l i')), b:C(q('#dsConsentPaper .ds-ph-l b')), em:C(q('#dsConsentPaper .ds-ph-r em')), small:C(q('#dsConsentPaper .ds-ph-r small')),
                   title:(q('#dsConsentPaper .ds-ph-l b')||{}).textContent||'', sw:document.documentElement.scrollWidth, iw:innerWidth };
        }""")
        def ph_mint_ok(x):
            return (x and 'rgb(204, 251, 241)' in x['bgImg'] and 'rgb(153, 246, 228)' in x['bgImg']
                    and x['bd'] == 'rgb(94, 234, 212)' and x['col'] == 'rgb(19, 78, 74)')
        def ph_lav_ok(x):
            return (x and 'rgb(237, 233, 254)' in x['bgImg'] and 'rgb(221, 214, 254)' in x['bgImg']
                    and x['bd'] == 'rgb(196, 181, 253)' and x['col'] == 'rgb(59, 7, 100)')
        ok_hc = (ph_mint_ok(hdC['ph']) and hdC['i'] and hdC['i']['col'] == 'rgb(17, 94, 89)'
                 and hdC['b'] and hdC['b']['col'] == 'rgb(19, 78, 74)' and hdC['small'] and hdC['small']['col'] == 'rgb(19, 78, 74)'
                 and hdC['em'] and hdC['em']['col'] == 'rgb(19, 78, 74)'
                 and '56, 189, 248' not in (hdC['ph']['sh'] or '') and hdC['sw'] <= hdC['iw'] + 1)
        check('v815d-7 구난동의서 상단 배너 연민트 파스텔 — «%s» · bg %s · border %s(%s) · 제목 %s · 보조 %s · [별지] %s · 그림자 %s · 가로 넘침 %s/%s' %
              (hdC['title'], str(hdC['ph']['bgImg'])[:96], hdC['ph']['bd'], hdC['ph']['bdw'], hdC['b']['col'] if hdC['b'] else None,
               hdC['i']['col'] if hdC['i'] else None, hdC['small']['col'] if hdC['small'] else None, hdC['ph']['sh'], hdC['sw'], hdC['iw']),
              ok_hc, {'ph': hdC['ph'], 'i': hdC['i'], 'b': hdC['b'], 'em': hdC['em'], 'small': hdC['small']})
        tc412 = pgH.evaluate(TAGS_JS, '#dsConsentPaper')
        tp412 = tiles_problems(tc412)
        check('v815d-15 구난동의서 412x900 상단 항목 5개 태그 → 5등분 네모 막대 — grid %s(%s · gap %s) · 폭 %s · 높이 %s · 글씨 %s · radius %s · 넘침 %s/%s · 문제 %s' %
              (tc412.get('disp') if tc412 else None, tc412.get('colVals') if tc412 else None, tc412.get('gap') if tc412 else None,
               tiles_brief(tc412).get('widths') if tc412 else None, tiles_brief(tc412).get('h') if tc412 else None, tiles_brief(tc412).get('fs') if tc412 else None,
               tiles_brief(tc412).get('br') if tc412 else None, tiles_brief(tc412).get('sw') if tc412 else None, tiles_brief(tc412).get('cw') if tc412 else None, tp412),
              len(tp412) == 0, tiles_brief(tc412))
        pgH.screenshot(path=SHOTS + '/07_구난동의서_연민트_5등분막대_412x900.png')

        pgH.evaluate("() => window.__talk.openDocSet('invoice')"); pgH.wait_for_timeout(950)
        hdI = pgH.evaluate("""() => {
          const q=s=>document.querySelector(s);
          const C=e=>{ if(!e) return null; const s=getComputedStyle(e); return { bgImg:s.backgroundImage, bg:s.backgroundColor, bd:s.borderTopColor, col:s.color, sh:s.boxShadow }; };
          const ph=q('#dsInvoicePaper .ds-ph'); const th=q('#dsInvTbl thead th:nth-child(2)'); const ths=[...document.querySelectorAll('#dsInvTbl thead th')].map(C);
          return { ph:C(ph), title:(q('#dsInvoicePaper .ds-ph-l b')||{}).textContent||'', i:C(q('#dsInvoicePaper .ds-ph-l i')),
                   th:C(th), ths:ths, thTxt:(th||{}).textContent||'', sw:document.documentElement.scrollWidth, iw:innerWidth };
        }""")
        th_lav = [t for t in (hdI.get('ths') or []) if t and t['bg'] == 'rgb(237, 233, 254)' and t['col'] == 'rgb(59, 7, 100)' and t['bd'] == 'rgb(196, 181, 253)']
        ok_hi = (ph_lav_ok(hdI['ph']) and hdI['i'] and hdI['i']['col'] == 'rgb(76, 29, 149)'
                 and hdI['th'] and hdI['th']['bg'] == 'rgb(237, 233, 254)' and hdI['th']['col'] == 'rgb(59, 7, 100)' and hdI['th']['bd'] == 'rgb(196, 181, 253)'
                 and len(th_lav) == 5 and hdI['sw'] <= hdI['iw'] + 1)
        check('v815d-8 표준요금 계산서 상단 배너 + 표 헤더 연보라 파스텔 — «%s» · 배너 bg %s · border %s · 제목 %s · 보조 %s · 표 헤더 «%s» bg %s · 글씨 %s · border %s(5칸 %d) · 넘침 %s/%s' %
              (hdI['title'], str(hdI['ph']['bgImg'])[:90], hdI['ph']['bd'], hdI['ph']['col'], hdI['i']['col'] if hdI['i'] else None, hdI['thTxt'],
               hdI['th']['bg'] if hdI['th'] else None, hdI['th']['col'] if hdI['th'] else None, hdI['th']['bd'] if hdI['th'] else None, len(th_lav), hdI['sw'], hdI['iw']),
              ok_hi, {'ph': hdI['ph'], 'i': hdI['i'], 'th': hdI['th'], 'thLav': len(th_lav)})
        ti412 = pgH.evaluate(TAGS_JS, '#dsInvoicePaper')
        tp412i = tiles_problems(ti412)
        check('v815d-16 표준요금 계산서 412x900 상단 항목 5개 태그 → 5등분 네모 막대 — grid %s(%s · gap %s) · 폭 %s · 높이 %s · 글씨 %s · radius %s · 넘침 %s/%s · 문제 %s' %
              (ti412.get('disp') if ti412 else None, ti412.get('colVals') if ti412 else None, ti412.get('gap') if ti412 else None,
               tiles_brief(ti412).get('widths') if ti412 else None, tiles_brief(ti412).get('h') if ti412 else None, tiles_brief(ti412).get('fs') if ti412 else None,
               tiles_brief(ti412).get('br') if ti412 else None, tiles_brief(ti412).get('sw') if ti412 else None, tiles_brief(ti412).get('cw') if ti412 else None, tp412i),
              len(tp412i) == 0, tiles_brief(ti412))
        pgH.screenshot(path=SHOTS + '/08_표준요금계산서_연보라_5등분막대_412x900.png')

        # 표준 요금표(2/3) = 기존 연하늘 톤 유지 · ds-tags4 없음
        pgH.evaluate("() => window.__talk.openDocSet('fee')"); pgH.wait_for_timeout(750)
        feeChk = pgH.evaluate("() => ({ tags: document.querySelectorAll('#dsFeeWrap .ds-tags4').length, bg: getComputedStyle(document.querySelector('#dsFeeWrap .ds-feetab.on')||document.body).backgroundImage })")
        import re as _re
        _sky = _re.findall(r'rgb\((\d+), (\d+), (\d+)\)', feeChk['bg'] or '')
        _sky_ok = len(_sky) >= 2 and all(int(b) > int(r) + 20 and int(b) >= int(g) for r, g, b in _sky)
        check('v815d-17 표준 요금표(2/3) = 기존 연하늘 톤 유지 — ds-tags4 %d개(0) · 활성 탭 %s (하늘빛 %s)' % (feeChk['tags'], str(feeChk['bg'])[:70], _sky_ok),
              feeChk['tags'] == 0 and _sky_ok)
        pgH.screenshot(path=SHOTS + '/14_표준요금표_연하늘유지_412x900.png')

        # 저장/인쇄 PNG (캔버스 900×1273) — 동의서=연민트 · 계산서=연보라 헤더 + 글씨 대비
        png_js = """async (kind) => { const r = await window.__talk.dsRenderCanvases(kind); return r.map(function (x) { return { name: x.name, url: x.url }; }); }"""
        out_c = pgH.evaluate(png_js, 'consent')
        out_i = pgH.evaluate(png_js, 'invoice')
        p_c = SHOTS + '/09_PNG_구난동의서_연민트.png'
        p_i = SHOTS + '/10_PNG_표준요금계산서_연보라.png'
        open(p_c, 'wb').write(base64.b64decode(out_c[0]['url'].split(',', 1)[1]))
        open(p_i, 'wb').write(base64.b64decode(out_i[0]['url'].split(',', 1)[1]))
        st_c, st_i = png_stats(p_c), png_stats(p_i)
        bc, bi = st_c['bg'], st_i['bg']
        mint_ok = (bc[1] > bc[0] + 20 and bc[1] > bc[2] and bc[2] > bc[0])
        lav_ok = (bi[2] > bi[0] + 10 and bi[2] > bi[1] + 10 and abs(bi[0] - bi[1]) <= 15)
        check('v815d-9 구난동의서 저장/인쇄 PNG — %s · 헤더 배경 RGB %s(밝기 %.2f · 연민트 G최대 %s) · 글씨 최암 RGB %s · 대비 %.1f:1(≥4.5) · 진남색(#0d4a7a) 연속 띠 최대 %dpx(<60)' %
              (st_c['size'], st_c['bg'], st_c['bgLum'], mint_ok, st_c['dark'], st_c['contrast'], st_c['darkNavyRun']),
              st_c['bgLum'] >= 0.65 and st_c['contrast'] >= 4.5 and st_c['darkNavyRun'] < 60 and st_c['size'] == [900, 1273] and mint_ok, st_c)
        check('v815d-10 표준요금 계산서 저장/인쇄 PNG — %s · 헤더 배경 RGB %s(밝기 %.2f · 연보라 B최대 %s) · 글씨 최암 RGB %s · 대비 %.1f:1(≥4.5) · 진남색(#0d4a7a) 연속 띠 최대 %dpx(<60 · 표 헤더 포함)' %
              (st_i['size'], st_i['bg'], st_i['bgLum'], lav_ok, st_i['dark'], st_i['contrast'], st_i['darkNavyRun']),
              st_i['bgLum'] >= 0.65 and st_i['contrast'] >= 4.5 and st_i['darkNavyRun'] < 60 and st_i['size'] == [900, 1273] and lav_ok, st_i)

        # PNG 헤더 픽셀 샘플 — 동의서=연민트 · 계산서=연보라(밴드 가장자리·가운데)
        def px_at(path, x, y):
            return Image.open(path).convert('RGB').getpixel((x, y))
        px_c1, px_c2 = px_at(p_c, 60, 44), px_at(p_c, 450, 44)
        px_i1, px_i2 = px_at(p_i, 60, 44), px_at(p_i, 450, 44)
        mint_px_ok = all(p[1] > p[0] + 20 and p[1] >= p[2] for p in (px_c1, px_c2))
        lav_px_ok = all(p[2] > p[0] and p[2] > p[1] and abs(p[0] - p[1]) <= 15 for p in (px_i1, px_i2))
        check('v815d-18 PNG 헤더 픽셀 — 동의서 %s/%s 연민트 %s · 계산서 %s/%s 연보라 %s' %
              (px_c1, px_c2, mint_px_ok, px_i1, px_i2, lav_px_ok), mint_px_ok and lav_px_ok)
        ctxH.close()

        # ══════════════════════ 8. 360x780 소형폰 — 구난동의서(연민트)·계산서(연보라) 5등분 네모 막대 픽셀 확인 ══════════════════════
        ctxS = new_ctx(br, 360, 780)
        pgS = ctxS.new_page()
        pgS.on('pageerror', lambda e: errs.append('S:' + str(e)[:240]))
        goto(pgS, base_url)
        pgS.evaluate("() => window.__talk.openDocSet('consent')"); pgS.wait_for_timeout(950)
        ts360 = pgS.evaluate(TAGS_JS, '#dsConsentPaper')
        tsp360 = tiles_problems(ts360)
        check('v815d-19 360x780 구난동의서 5등분 네모 막대 — grid %s(%s · gap %s) · 폭 %s · 높이 %s · 글씨 %s · 텍스트폭 %s≤칸 %s · radius %s · 페이지 넘침 %s · 문제 %s' %
              (ts360.get('disp') if ts360 else None, ts360.get('colVals') if ts360 else None, ts360.get('gap') if ts360 else None,
               tiles_brief(ts360).get('widths') if ts360 else None, tiles_brief(ts360).get('h') if ts360 else None, tiles_brief(ts360).get('fs') if ts360 else None,
               tiles_brief(ts360).get('textW') if ts360 else None, tiles_brief(ts360).get('cw') if ts360 else None,
               tiles_brief(ts360).get('br') if ts360 else None, tiles_brief(ts360).get('overflowX') if ts360 else None, tsp360),
              len(tsp360) == 0, tiles_brief(ts360))
        pgS.screenshot(path=SHOTS + '/11_구난동의서_연민트_5등분막대_360x780.png')

        pgS.evaluate("() => window.__talk.openDocSet('invoice')"); pgS.wait_for_timeout(950)
        ti360 = pgS.evaluate(TAGS_JS, '#dsInvoicePaper')
        tip360 = tiles_problems(ti360)
        check('v815d-20 360x780 표준요금 계산서 5등분 네모 막대 — grid %s(%s · gap %s) · 폭 %s · 높이 %s · 글씨 %s · 텍스트폭 %s≤칸 %s · radius %s · 페이지 넘침 %s · 문제 %s' %
              (ti360.get('disp') if ti360 else None, ti360.get('colVals') if ti360 else None, ti360.get('gap') if ti360 else None,
               tiles_brief(ti360).get('widths') if ti360 else None, tiles_brief(ti360).get('h') if ti360 else None, tiles_brief(ti360).get('fs') if ti360 else None,
               tiles_brief(ti360).get('textW') if ti360 else None, tiles_brief(ti360).get('cw') if ti360 else None,
               tiles_brief(ti360).get('br') if ti360 else None, tiles_brief(ti360).get('overflowX') if ti360 else None, tip360),
              len(tip360) == 0, tiles_brief(ti360))
        pgS.screenshot(path=SHOTS + '/12_표준요금계산서_연보라_5등분막대_360x780.png')

        # 360 소형폰 확장(100% 풀화면) 구난동의서 — 5등분 막대 잘림·겹침 0
        pgS.evaluate("() => { const b = document.querySelector('#dsConsentSum .ds-openbig'); if (b) b.click(); }"); pgS.wait_for_timeout(850)
        tsf360 = pgS.evaluate(TAGS_JS, '#dsConsentPaper')
        tspf360 = tiles_problems(tsf360)
        full360 = pgS.evaluate("() => window.__talk.dsFullIsOpen ? window.__talk.dsFullIsOpen() : false")
        check('v815d-21 360x780 구난동의서 확장(100%% 풀화면) — full %s · 폭 %s · 높이 %s · 글씨 %s · 텍스트폭 %s≤칸 %s · 문제 %s' %
              (full360, tiles_brief(tsf360).get('widths') if tsf360 else None, tiles_brief(tsf360).get('h') if tsf360 else None,
               tiles_brief(tsf360).get('fs') if tsf360 else None, tiles_brief(tsf360).get('textW') if tsf360 else None,
               tiles_brief(tsf360).get('cw') if tsf360 else None, tspf360),
              len(tspf360) == 0 and full360 is True, tiles_brief(tsf360))
        pgS.screenshot(path=SHOTS + '/13_구난동의서_확장_연민트_5등분막대_360x780.png')
        ctxS.close()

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
            check('v815d-13 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        # 캡처 저장 확인
        for sp in (S01, S02, S03, S04, SHOTS + '/05_확장요금표_거리칸_빨강통일_412x900.png', SHOTS + '/06_기본요금표_거리칸_빨강통일_412x900.png',
                   SHOTS + '/07_구난동의서_연민트_5등분막대_412x900.png', SHOTS + '/08_표준요금계산서_연보라_5등분막대_412x900.png',
                   SHOTS + '/09_PNG_구난동의서_연민트.png', SHOTS + '/10_PNG_표준요금계산서_연보라.png',
                   SHOTS + '/11_구난동의서_연민트_5등분막대_360x780.png', SHOTS + '/12_표준요금계산서_연보라_5등분막대_360x780.png',
                   SHOTS + '/13_구난동의서_확장_연민트_5등분막대_360x780.png', SHOTS + '/14_표준요금표_연하늘유지_412x900.png'):
            check('v815d 캡처 확인: ' + os.path.basename(sp), os.path.exists(sp) and os.path.getsize(sp) > 15000, os.path.getsize(sp) if os.path.exists(sp) else 'missing')

        # 덤: 사장님 보고용 미리보기 폴더 shots/v815d_preview/ (412·360 4종 + 연하늘 유지 확인 1종)
        import shutil
        PREV = '/workspace/shots/v815d_preview'
        os.makedirs(PREV, exist_ok=True)
        for src, dst in ((SHOTS + '/07_구난동의서_연민트_5등분막대_412x900.png', '01_구난동의서_연민트_5등분막대_412x900.png'),
                         (SHOTS + '/08_표준요금계산서_연보라_5등분막대_412x900.png', '02_표준요금계산서_연보라_5등분막대_412x900.png'),
                         (SHOTS + '/10_PNG_표준요금계산서_연보라.png', '03_표준요금계산서_저장PNG_연보라.png'),
                         (SHOTS + '/11_구난동의서_연민트_5등분막대_360x780.png', '04_구난동의서_소형폰360_연민트_5등분막대_360x780.png'),
                         (SHOTS + '/14_표준요금표_연하늘유지_412x900.png', '05_표준요금표_연하늘유지_412x900.png'),
                         (SHOTS + '/09_PNG_구난동의서_연민트.png', '06_구난동의서_저장PNG_연민트.png'),
                         (SHOTS + '/13_구난동의서_확장_연민트_5등분막대_360x780.png', '07_구난동의서_확장_연민트_360x780.png')):
            if os.path.exists(src): shutil.copyfile(src, PREV + '/' + dst)
        check('v815d-22 미리보기 폴더 shots/v815d_preview/ 7종 저장', all(os.path.exists(PREV + '/' + f) and os.path.getsize(PREV + '/' + f) > 15000 for f in
              ('01_구난동의서_연민트_5등분막대_412x900.png', '02_표준요금계산서_연보라_5등분막대_412x900.png', '03_표준요금계산서_저장PNG_연보라.png',
               '04_구난동의서_소형폰360_연민트_5등분막대_360x780.png', '05_표준요금표_연하늘유지_412x900.png', '06_구난동의서_저장PNG_연민트.png', '07_구난동의서_확장_연민트_360x780.png')),
              sorted(os.listdir(PREV)))

        check('v815d-14 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:5])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()


if __name__ == '__main__':
    main()
