# -*- coding: utf-8 -*-
"""v809b 검증 — 최소 UI 패치 2건
  ① 🌐 ENG 알약(#rkpb-lang-btn) 겹침 0 — talk.html 메인 대화 화면에서는 숨김(정품 오버레이 body.talk-ext-open 일 때만 표시)
     · 412×900 · 360×780 에서 입력바(#inputBar·#textInput·#typeSndBtn·#photoBtn·#micBtn·#contBtn·#gzBar) 교차 면적 0px²
     · 4+1 CCTV(#cctv-sheet) · 단톡방(#rkmsg) · 원링크(#rk-ol) 오버레이에서 보일 때 핵심 버튼과 겹침 0px²
     · i18n 유지: 전국관제 머리줄 🌐(#rkpb-lang) → 언어 시트 → English 전환·rk_lang_v1 저장·talk.html 번역 확인
  ② 노래방 조작 줄(#rkk-bar .rkk-ctl) 2줄 자연 배치 — flex-wrap: wrap + white-space: nowrap
     · 412×900 · 360×780 에서 2줄 · 버튼 글자 세로 꺾임 0(각 span 1줄) · 잘림/넘침 0 · 버튼끼리 겹침 0
   사용: python3 verify_v809b.py          (로컬)
        LIVE=1 python3 verify_v809b.py   (실서버)
"""
import os, sys, time, json, threading, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v809b'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8871
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=811b&dev=4984'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:900]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

ENG_JS = r"""() => {
  const b = document.getElementById('rkpb-lang-btn');
  if (!b) return { exists: false };
  const cs = getComputedStyle(b); const rc = b.getBoundingClientRect();
  const vis = cs.display !== 'none' && cs.visibility !== 'hidden' && rc.width > 0 && rc.height > 0;
  const ids = ['inputBar', 'textInput', 'sendBtn', 'typeSndBtn', 'photoBtn', 'micBtn', 'contBtn', 'gzBar'];
  let worst = 0; const det = {};
  for (const id of ids) {
    const el = document.getElementById(id); if (!el) { continue; }
    const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) { det[id] = 0; continue; }
    const x = Math.max(0, Math.min(rc.right, r.right) - Math.max(rc.left, r.left));
    const y = Math.max(0, Math.min(rc.bottom, r.bottom) - Math.max(rc.top, r.top));
    const a = (vis ? x * y : 0); det[id] = Math.round(a); if (a > worst) worst = a;
  }
  return { exists: true, vis, display: cs.display, inHd: b.classList.contains('in-hd'),
    parent: b.parentNode === document.body ? 'BODY' : ((b.parentNode && (b.parentNode.id || b.parentNode.className)) || ''),
    rect: [Math.round(rc.left), Math.round(rc.top), Math.round(rc.right), Math.round(rc.bottom)],
    worst: Math.round(worst), det, ext: document.body.classList.contains('talk-ext-open'), extStack: window.__talk.extState() };
}"""

OVL_JS = r"""(sel) => {
  const root = document.querySelector(sel); if (!root) return { none: true };
  const b = document.getElementById('rkpb-lang-btn'); if (!b) return { nolang: true };
  const cs = getComputedStyle(b); const rc = b.getBoundingClientRect();
  const vis = cs.display !== 'none' && cs.visibility !== 'hidden' && rc.width > 0 && rc.height > 0;
  const els = Array.from(root.querySelectorAll('button,a,input,select,textarea,[role="button"]')).filter(el => {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  });
  let worst = 0, wName = '';
  if (vis) for (const el of els) {
    const r = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rc.right, r.right) - Math.max(rc.left, r.left));
    const y = Math.max(0, Math.min(rc.bottom, r.bottom) - Math.max(rc.top, r.top));
    const a = x * y; if (a > worst) { worst = a; wName = (el.id || el.getAttribute('aria-label') || el.className || el.textContent || '').trim().slice(0, 28); }
  }
  const top = vis ? document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2) : null;
  const topId = top ? (top.id || top.className || top.tagName) : '';
  return { vis, rect: [Math.round(rc.left), Math.round(rc.top), Math.round(rc.right), Math.round(rc.bottom)],
    buttons: els.length, worst: Math.round(worst), wName, top: String(topId).slice(0, 40),
    ext: document.body.classList.contains('talk-ext-open'), stack: window.__talk.extState() };
}"""

KARA_JS = r"""() => {
  const ctl = document.querySelector('#rkk-bar .rkk-ctl'); if (!ctl) return { none: true };
  const cr = ctl.getBoundingClientRect(); const cc = getComputedStyle(ctl);
  const all = Array.from(ctl.children);
  const kids = all.filter(el => el.getClientRects().length && getComputedStyle(el).display !== 'none').map(el => {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    const spans = Array.from(el.querySelectorAll('span,b')).filter(s => s.getClientRects().length && (s.textContent || '').trim());
    const multi = spans.filter(s => s.getClientRects().length > 1).map(s => s.textContent.trim().slice(0, 12));
    const maxSpanH = spans.reduce((m, s) => Math.max(m, s.getBoundingClientRect().height), 0);
    return { id: el.id || ('class:' + el.className), txt: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24),
      tag: el.tagName, r: [r.left, r.top, r.right, r.bottom], w: r.width, h: r.height, cy: r.top + r.height / 2,
      ws: cs.whiteSpace, flex: cs.flex, scrollH: el.scrollHeight, clientH: el.clientHeight, scrollW: el.scrollWidth, clientW: el.clientWidth,
      spanN: spans.length, multi, maxSpanH: Math.round(maxSpanH) };
  });
  /* 행 묶기: 세로 중심(cy) 이 12px 이내면 같은 줄 */
  const rows = []; const sorted = kids.slice().sort((a, b) => a.cy - b.cy);
  sorted.forEach(k => { const last = rows[rows.length - 1]; if (last && Math.abs(k.cy - last.cy) <= 12) { last.items.push(k.id); } else rows.push({ cy: k.cy, items: [k.id] }); });
  let pair = 0;
  for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
    const a = kids[i].r, b = kids[j].r;
    const x = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
    const y = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    pair = Math.max(pair, x * y);
  }
  const outside = kids.filter(k => k.r[0] < cr.left - 0.5 || k.r[2] > cr.right + 0.5).map(k => k.id);
  const wrapped = kids.filter(k => k.multi.length > 0 || (k.tag === 'BUTTON' && k.maxSpanH > 24)).map(k => k.id);
  return { ctlWrap: cc.flexWrap, ctlW: Math.round(cr.width), ctlH: Math.round(cr.height), ctlScrollW: ctl.scrollWidth, ctlClientW: ctl.clientWidth,
    rows: rows.map(r => r.items), nRows: rows.length, kids: kids.map(k => ({ id: k.id, txt: k.txt, r: k.r.map(Math.round), w: Math.round(k.w), h: Math.round(k.h), ws: k.ws, multi: k.multi, maxSpanH: k.maxSpanH, sw: k.scrollW, cw: k.clientW })),
    pairOverlap: Math.round(pair), outside, wrapped };
}"""

MOTION_JS = r"""() => {
  const cs = (el, ps) => getComputedStyle(el, ps || null);
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.display !== 'none' && s.visibility !== 'hidden'; };
  let bd = 0, bdEls = [];
  document.querySelectorAll('body *').forEach(el => { const s = cs(el); const f = s.backdropFilter || s.webkitBackdropFilter || '';
    if (f && f !== 'none' && vis(el)) { bd++; if (bdEls.length < 4) bdEls.push(el.className || el.id || el.tagName); } });
  const cloud = document.querySelector('.cloud'); const cloudF = cloud ? cs(cloud).filter : 'n/a';
  const tw = document.querySelector('.tr-typewrap'); const txt = document.querySelector('.tr-typewrap.is-live .tr-text');
  const after = tw ? cs(tw, '::after') : null;
  const foam = document.querySelector('.tr-foam i'), rain = document.querySelector('.gt-rain i'), snow = document.querySelector('.gt-snow i');
  const tv = document.querySelector('.tr-view.is-on');
  const fico = document.querySelector('.tr-fico-sm');
  const bokeh = document.querySelector('.tr-wx-bokeh i');
  return {
    bd, bdEls, cloudF,
    textAnim: txt ? cs(txt).animationName : 'none', afterAnim: after ? after.animationName : '',
    foamPS: foam ? cs(foam).animationPlayState : '', rainPS: rain ? cs(rain).animationPlayState : '', snowPS: snow ? cs(snow).animationPlayState : '',
    viewEase: tv ? cs(tv).transitionTimingFunction : '', appEase: cs(document.querySelector('#appPane')).transitionTimingFunction,
    appDur: cs(document.querySelector('#appPane')).transitionDuration,
    slideEase: (() => { const sl = document.querySelector('.ds-slide'); return sl ? cs(sl).transitionTimingFunction : 'n/a'; })(),
    ficoBF: fico ? (cs(fico).backdropFilter || cs(fico).webkitBackdropFilter || 'none') : 'n/a',
    bokehShadow: bokeh ? cs(bokeh).boxShadow : 'n/a',
    wxFx: (window.__talkBgFx && window.__talkBgFx.fx) || '' , wxElFx: (document.getElementById('talkWx') || {}).getAttribute ? document.getElementById('talkWx').getAttribute('data-fx') : '',
    vtSupported: typeof document.startViewTransition === 'function'
  };
}"""

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=811b&dev=4984' % PORT)
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'logs': [], 'reqs': [], 'ytq': [], 'cctvUrls': [], 'cctvPins2': True, 'aiResp': None, 'intentResp': None}
    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            try: st['logs'].append(json.loads(route.request.post_data or '{}'))
            except Exception: pass
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/yt-search' in u:
            st['ytq'].append(u)
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '임영웅 겨울비는 내리고', 'channel': '렉카연대', 'duration': '4:00'},
                                       {'id': 'MOCKYT0002', 'title': '임영웅 사랑은 늘 도망가', 'channel': '렉카연대', 'duration': '4:10'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/cctv' in u:
            st['cctvUrls'].append(u)
        if '/api/dispatch/radar' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [], 'stats': {'total': 0, 'assigned': 0, 'unassigned': 0, 'done_today': 0}, 'surge': False, 'members': {}}, ensure_ascii=False)); return
        if '/api/messenger' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [], 'rooms': [], 'notices': [], 'messages': [], 'data': []}, ensure_ascii=False)); return
        if '/api/group' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'room': None, 'members': [], 'items': []}, ensure_ascii=False)); return
        if route.request.method == 'POST' and 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/' not in u:
            try: st['reqs'].append({'url': u, 'body': json.loads(route.request.post_data or '{}')})
            except Exception: st['reqs'].append({'url': u, 'body': {}})
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════════ 412×900 ══════════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('412:pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('412:console:' + m.text[:220]) if m.type == 'error' else None)
        url = base_url + (('&t=%d' % int(time.time())) if LIVE else '')
        pg.goto(url, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2700 if LIVE else 2400)

        # ── 0. 버전 태그 ───────────────────────────────────────────────
        v0 = pg.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, talk: !!window.__talk,
            cache: sw.includes("var CACHE = 'rekka-24h-v811b'"),
            core: sw.includes("'./talk.html?v=811b'") && sw.includes("'./assets/talk-mode.js?v=811b'") && sw.includes("'./assets/talk-mode.css?v=811b'"),
            scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length };
        }""")
        check('v811b-0 (v809b 회귀) talk.html talk-mode.js?v=811b · talk-mode.css?v=811b 로드 · sw.js CACHE rekka-24h-v811b + CORE talk ?v=811b · 첫 화면 지연 묶음 로드 0',
              v0['talk'] and 'talk-mode.js?v=811b' in v0['js'] and 'talk-mode.css?v=811b' in v0['css'] and v0['cache'] and v0['core']
              and v0['scripts'] == 0 and v0['links'] == 0, v0)
        # ── ③④ flicker(가만히 있어도 번쩍임) 완화 · 60fps 모션(스프링 곡선) ──
        mo = pg.evaluate(MOTION_JS)
        check('v809b-③a 첫 화면(가만히) 상시 backdrop-filter 0개(.tr-fico-sm 블러 캐스케이드 수정) · .cloud 필터 blur 제거 · 보케 box-shadow 제거',
              mo['bd'] == 0 and mo['cloudF'] == 'none' and mo['ficoBF'] in ('none', 'n/a') and mo['bokehShadow'] == 'none', mo)
        fxNow = mo.get('wxElFx') or ''
        check('v809b-③b 입력칸 숨쉬기 = box-shadow 펄스 대신 정적 테두리 + ::after opacity 합성(trBarBreathGlow) · 안 보이는 거품/비/눈 애니메이션 일시정지(지금 날씨 효과 fx=' + str(fxNow) + ' 만 재생)',
              mo['textAnim'] == 'none' and mo['afterAnim'] == 'trBarBreathGlow' and mo['foamPS'] == 'paused'
              and mo['rainPS'] == ('running' if fxNow == 'rain' else 'paused')
              and mo['snowPS'] == ('running' if fxNow == 'snow' else 'paused'), mo)
        check('v809b-④a 주요 패널·뷰 전환 스프링 곡선 cubic-bezier(0.22, 1, 0.36, 1) 통일(.tr-view·#appPane(0.46s 유지)·.ds-slide)',
              'cubic-bezier(0.22, 1, 0.36, 1)' in mo['viewEase'] and mo['appEase'] == 'cubic-bezier(0.22, 1, 0.36, 1)' and '0.46s' in mo['appDur']
              and 'cubic-bezier(0.22, 1, 0.36, 1)' in mo['slideEase'], mo)

        # ── ① 전국관제 열었다 닫기 → rk-pub-v780 로드(ENG 알약 생성) 후 메인 화면 ──
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkPublicOpen', '공개 라이브 전국관제')")
        pg.wait_for_timeout(2800)
        pub = pg.evaluate("""() => { const r = document.getElementById('rkpb-root'); if (!r) return { none: true };
          const lg = r.querySelector('#rkpb-lang'); const lr = lg ? lg.getBoundingClientRect() : null;
          return { on: r.classList.contains('on'), langBtnInHd: !!lg, langRect: lr ? [Math.round(lr.left), Math.round(lr.top), Math.round(lr.right), Math.round(lr.bottom)] : null,
            ext: document.body.classList.contains('talk-ext-open'), stack: window.__talk.extState(),
            pill: (() => { const b = document.getElementById('rkpb-lang-btn'); if (!b) return null; const c = getComputedStyle(b); const rr = b.getBoundingClientRect();
              return { parent: b.parentNode === document.body ? 'BODY' : (b.parentNode.id || b.parentNode.className), inHd: b.classList.contains('in-hd'), display: c.display, w: Math.round(rr.width) }; })() };
        }""")
        check('v809b-A0 전국관제 오버레이 열림 → body.talk-ext-open · 머리줄 🌐 #rkpb-lang 버튼 존재 · ENG 알약은 머리줄 밖(in-hd 아님)',
              not pub.get('none') and pub['on'] is True and pub['langBtnInHd'] is True and pub['ext'] is True and 'rkpb-root' in pub['stack']
              and pub['pill'] and pub['pill']['parent'] == 'BODY' and pub['pill']['inHd'] is False, pub)
        vt1 = pg.evaluate("() => ({ sup: typeof document.startViewTransition === 'function', runs: window.__talkVTRuns || 0, vis: document.visibilityState, rm: matchMedia('(prefers-reduced-motion: reduce)').matches })")
        check('v809b-VT(a) 전국관제 오버레이 열기 → View Transitions API 경유(__talkVTRuns ≥ 1 · headless Chromium 지원) · reduced-motion 아님',
              vt1['sup'] is True and vt1['runs'] >= 1 and vt1['rm'] is False, vt1)
        # 닫기 → 메인 대화 화면
        pg.evaluate("() => window.__talk.extCloseTop()")
        pg.wait_for_timeout(600)
        e412 = pg.evaluate(ENG_JS)
        vt2 = pg.evaluate("() => ({ runs: window.__talkVTRuns || 0, sup: typeof document.startViewTransition === 'function' })")
        check('v809b-VT(b) 오버레이 닫기(extCloseTop) → View Transitions 경유(__talkVTRuns 증가) · 최종 DOM은 동기와 동일(닫힘)',
              (vt2['runs'] >= vt1['runs'] + 1) if vt2['sup'] else True, (vt1, vt2))
        check('v809b-①a 412×900 메인 대화 화면: ENG 알약(#rkpb-lang-btn) 숨김(display none) · body.talk-ext-open 해제 · 입력바·입력칸·[🔊/🔇]·[만능 카메라/톡으로 말하기/말로 다 한다]·[고정/자동/말림] 겹침 0px²',
              e412.get('exists') is True and e412['vis'] is False and e412['display'] == 'none' and e412['ext'] is False and e412['worst'] == 0
              and all(v == 0 for v in e412['det'].values()) and e412['det'].get('typeSndBtn') == 0, e412)

        # 캡처 01 — 유튜브 + 우측 음악 막대(05와 같은 상태) 에서 입력바 위 겹침 0
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        pg.wait_for_timeout(1900)
        pg.evaluate("() => { if (window.__talk.state.mode === 'collapsed') { try { window.__talk.restoreDefaultFrame(); } catch (e) {} } }")
        pg.wait_for_timeout(400)
        e412b = pg.evaluate(ENG_JS)
        mbv = pg.evaluate("() => ({ mbHidden: document.getElementById('musicBar').hidden, yt: window.__talk.ytIsActive(), rect: (() => { const r = document.getElementById('inputBar').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })() })")
        pg.screenshot(path=SHOTS + '/01_입력창_ENG비겹침_412x900.png')
        check('v809b 캡처 01 저장: 01_입력창_ENG비겹침_412x900.png (유튜브 재생·음악 막대 표시 상태에서도 ENG 알약 숨김 · 입력바 포함 겹침 0)',
              os.path.getsize(SHOTS + '/01_입력창_ENG비겹침_412x900.png') > 15000 and e412b['vis'] is False and e412b['worst'] == 0 and mbv['mbHidden'] is False and mbv['yt'] is True, (e412b, mbv))
        pg.click('#musicBarClose'); pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ── 오버레이에서 ENG 알약: 보이되 핵심 버튼과 겹침 0 ──
        # 4+1 CCTV
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        pg.wait_for_timeout(2600)
        for _ in range(14):
            if pg.evaluate("() => !!document.getElementById('cctv-sheet') && !document.getElementById('cctv-sheet').hidden"): break
            pg.wait_for_timeout(400)
        pg.wait_for_timeout(600)
        o_cctv = pg.evaluate(OVL_JS, '#cctv-sheet')
        
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        check('v809b-①b 4+1 CCTV 오버레이: ENG 알약 표시(body.talk-ext-open) · #cctv-sheet 핵심 버튼·입력칸과 겹침 0px²',
              o_cctv.get('vis') is True and o_cctv['ext'] is True and o_cctv['worst'] == 0, o_cctv)

        # 단톡방(레키 메신저)
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkMsgOpen', '레키 메신저')"); pg.wait_for_timeout(2200)
        o_msg = pg.evaluate(OVL_JS, '#rkmsg')
        
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        check('v809b-①c 단톡방(레키 메신저) 오버레이: ENG 알약 표시 · #rkmsg 핵심 버튼과 겹침 0px²',
              o_msg.get('vis') is True and o_msg['ext'] is True and o_msg['worst'] == 0, o_msg)

        # 원링크
        pg.evaluate("() => window.__talk.openDirectAction('gate:onelink', '출동 상황실')"); pg.wait_for_timeout(2000)
        o_ol = pg.evaluate(OVL_JS, '#rk-ol')
        
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(400)
        check('v809b-①d 원링크 출동 상황실 오버레이: ENG 알약 표시 · #rk-ol 핵심 버튼·입력칸과 겹침 0px²',
              o_ol.get('vis') is True and o_ol['ext'] is True and o_ol['worst'] == 0, o_ol)

        e412c = pg.evaluate(ENG_JS)
        check('v809b-①e 오버레이 모두 닫은 뒤 메인 화면 복귀 → ENG 알약 다시 숨김 · 입력바 겹침 0px²',
              e412c['vis'] is False and e412c['ext'] is False and e412c['worst'] == 0, e412c)

        # ── ② 노래방 412×900 ──
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkKaraokeOpen', '노래방')")
        pg.wait_for_timeout(3200)
        k412 = pg.evaluate(KARA_JS)
        rows412 = k412.get('rows') or []
        check('v809b-②a 412×900 노래방 조작 줄: flex-wrap wrap · 정확히 2줄(1줄 [마이크 켜기][에코] / 2줄 [가사 무대][반주 영상][노래 끝·점수]) · 버튼 5개 모두 표시',
              k412.get('ctlWrap') == 'wrap' and k412.get('nRows') == 2 and len(rows412) == 2
              and len(rows412[0]) == 2 and len(rows412[1]) == 3
              and {'rkk-mic', 'class:rkk-echo'} == set(rows412[0]) and {'rkk-lyr-btn', 'rkk-vid-btn', 'rkk-score-btn'} <= set(rows412[1]), k412)
        check('v809b-②b 412×900 노래방: 버튼 글자 세로 꺾임 0(white-space nowrap · 각 span 1줄) · 버튼끼리 겹침 0 · 컨테이너 밖 잘림 0 · 가로 넘침 0',
              k412.get('pairOverlap') == 0 and len(k412.get('outside') or []) == 0 and len(k412.get('wrapped') or []) == 0
              and all(k['ws'] == 'nowrap' for k in k412['kids'] if k['id'] != 'class:rkk-echo')
              and all(k['sw'] <= k['cw'] + 1 for k in k412['kids'])
              and k412['ctlScrollW'] <= k412['ctlClientW'] + 1
              and all(k['maxSpanH'] <= 24 for k in k412['kids'] if k['id'] != 'class:rkk-echo'), k412)
        pg.screenshot(path=SHOTS + '/02_노래방_2줄정렬_412x900.png')
        check('v809b 캡처 02 저장: 02_노래방_2줄정렬_412x900.png', os.path.getsize(SHOTS + '/02_노래방_2줄정렬_412x900.png') > 15000)

        # 가사 무대 끄기(라벨 «가사 무대» · [반주 영상] 숨김) 상태도 2줄 유지
        pg.evaluate("() => document.getElementById('rkk-lyr-btn').click()"); pg.wait_for_timeout(450)
        k412off = pg.evaluate(KARA_JS)
        pg.evaluate("() => document.getElementById('rkk-lyr-btn').click()"); pg.wait_for_timeout(450)
        k412on = pg.evaluate(KARA_JS)
        check('v809b-②c 가사 무대 끄기(«가사 무대»·[반주 영상] 숨김) ↔ 켜기(«가사 무대·켜짐») 모두 2줄 유지 · 세로 꺾임 0 · 겹침 0',
              k412off.get('nRows') == 2 and k412off.get('pairOverlap') == 0 and len(k412off.get('wrapped') or []) == 0
              and any(k['id'] == 'rkk-lyr-btn' and k['txt'] == '가사 무대' for k in k412off['kids'])
              and not any(k['id'] == 'rkk-vid-btn' for k in k412off['kids'])
              and k412on.get('nRows') == 2 and k412on.get('pairOverlap') == 0 and len(k412on.get('wrapped') or []) == 0
              and any(k['id'] == 'rkk-lyr-btn' and '가사 무대·켜짐' in k['txt'] for k in k412on['kids']), (k412off, k412on))
        # 노래방 닫힘 → ext 스택 비움 → ENG 알약 숨김
        pg.evaluate("() => window.__talk.extCloseTop()"); pg.wait_for_timeout(500)
        karc = pg.evaluate("() => ({ hidden: document.getElementById('rkyo').hidden, ext: window.__talk.extState(), cls: document.body.classList.contains('talk-ext-open') })")
        check('v809b-②d 노래방 닫기 → #rkyo hidden · ext 스택 비움 · talk-ext-open 해제', karc['hidden'] is True and karc['ext'] == [] and karc['cls'] is False, karc)

        # ── i18n 유지 확인(마지막에) — 전국관제 머리줄 🌐(#rkpb-lang) → 언어 시트 → English ──
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkPublicOpen', '공개 라이브 전국관제')")
        pg.wait_for_timeout(2200)
        pg.evaluate("() => document.querySelector('#rkpb-root #rkpb-lang').click()")
        pg.wait_for_timeout(400)
        ls0 = pg.evaluate("() => { const s = document.getElementById('rkpb-lang-sheet'); return { on: !!s && s.classList.contains('on'), items: s ? s.querySelectorAll('[data-lc]').length : 0 }; }")
        pg.evaluate("() => { const e = document.querySelector('#rkpb-lang-sheet [data-lc=\"en\"]'); if (e) e.click(); }")
        pg.wait_for_timeout(800)
        ls1 = pg.evaluate("""() => { const chip = document.querySelector('#appPane .tr-chip[data-view="cctv"]');
          return { lang: window.RK_PUB.lang(), saved: localStorage.getItem('rk_lang_v1'), chip: chip ? chip.textContent.trim() : '',
            sheetOn: document.getElementById('rkpb-lang-sheet').classList.contains('on'), bodyLang: document.documentElement.getAttribute('lang') }; }""")
        check('v809b-i18n 전국관제 머리줄 🌐 → 언어 시트 열림(5개 언어) → English 선택 → LANG=en·rk_lang_v1=en 저장·talk.html 상단 탭 번역(Road CCTV)·lang=en·시트 닫힘',
              ls0['on'] is True and ls0['items'] >= 4 and ls1['lang'] == 'en' and ls1['saved'] == 'en' and ls1['sheetOn'] is False
              and ls1['chip'] == 'Road CCTV' and ls1['bodyLang'] == 'en', (ls0, ls1))
        pg.evaluate("() => window.RK_PUB.setLang('ko')")
        pg.wait_for_timeout(500)
        ls2 = pg.evaluate("() => ({ lang: window.RK_PUB.lang(), saved: localStorage.getItem('rk_lang_v1') })")
        check('v809b-i18n2 한국어 선택 복귀 → LANG=ko · rk_lang_v1=ko (영→한 DOM 글자 복원은 v809 rk-pub-v780 모듈 자체 한계 — 이번 패치 무관, 손대지 않음)',
              ls2['lang'] == 'ko' and ls2['saved'] == 'ko', ls2)
        ctx.close()

        # ══════════════════════════ 360×780 ══════════════════════════
        ctx2 = new_ctx(br, 360, 780)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('360:pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: errs.append('360:console:' + m.text[:220]) if m.type == 'error' else None)
        pg2.goto(base_url + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg2.wait_for_timeout(2700 if LIVE else 2400)
        pg2.evaluate("() => window.__talk.openDirectAction('fn:rkPublicOpen', '공개 라이브 전국관제')")
        pg2.wait_for_timeout(2800)
        pg2.evaluate("() => window.__talk.extCloseTop()")
        pg2.wait_for_timeout(600)
        e360 = pg2.evaluate(ENG_JS)
        check('v809b-①f 360×780 메인 대화 화면: ENG 알약 숨김 · 입력바·입력칸·[🔊/🔇]·하단 3버튼·[고정/자동/말림] 겹침 0px²',
              e360.get('exists') is True and e360['vis'] is False and e360['worst'] == 0 and all(v == 0 for v in e360['det'].values()), e360)
        pg2.screenshot(path=SHOTS + '/01b_입력창_ENG비겹침_360x780.png')
        # 360 오버레이 확인(메신저·원링크·CCTV)
        pg2.evaluate("() => window.__talk.openDirectAction('fn:rkMsgOpen', '레키 메신저')"); pg2.wait_for_timeout(2200)
        o_msg360 = pg2.evaluate(OVL_JS, '#rkmsg')
        pg2.evaluate("() => window.__talk.extCloseTop()"); pg2.wait_for_timeout(400)
        pg2.evaluate("() => window.__talk.openDirectAction('gate:onelink', '출동 상황실')"); pg2.wait_for_timeout(2000)
        o_ol360 = pg2.evaluate(OVL_JS, '#rk-ol')
        pg2.evaluate("() => window.__talk.extCloseTop()"); pg2.wait_for_timeout(400)
        pg2.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')"); pg2.wait_for_timeout(2600)
        for _ in range(14):
            if pg2.evaluate("() => !!document.getElementById('cctv-sheet') && !document.getElementById('cctv-sheet').hidden"): break
            pg2.wait_for_timeout(400)
        pg2.wait_for_timeout(600)
        o_cctv360 = pg2.evaluate(OVL_JS, '#cctv-sheet')
        pg2.evaluate("() => window.__talk.extCloseTop()"); pg2.wait_for_timeout(400)
        check('v809b-①g 360×780 오버레이(4+1 CCTV·단톡방·원링크): ENG 알약 표시 · 핵심 버튼과 겹침 0px²',
              o_cctv360.get('vis') is True and o_cctv360['worst'] == 0 and o_msg360.get('vis') is True and o_msg360['worst'] == 0
              and o_ol360.get('vis') is True and o_ol360['worst'] == 0, (o_cctv360, o_msg360, o_ol360))
        pg2.evaluate("() => window.__talk.openDirectAction('fn:rkKaraokeOpen', '노래방')")
        pg2.wait_for_timeout(3200)
        k360 = pg2.evaluate(KARA_JS)
        rows360 = k360.get('rows') or []
        check('v809b-②e 360×780 노래방: flex-wrap wrap · 2줄([마이크 켜기][에코] / [가사 무대][반주 영상][노래 끝·점수]) · 세로 꺾임 0 · 겹침 0 · 잘림 0 · 가로 넘침 0',
              k360.get('ctlWrap') == 'wrap' and k360.get('nRows') == 2 and len(rows360) == 2
              and len(rows360[0]) == 2 and len(rows360[1]) == 3
              and k360.get('pairOverlap') == 0 and len(k360.get('outside') or []) == 0 and len(k360.get('wrapped') or []) == 0
              and all(k['ws'] == 'nowrap' for k in k360['kids'] if k['id'] != 'class:rkk-echo')
              and all(k['sw'] <= k['cw'] + 1 for k in k360['kids'])
              and k360['ctlScrollW'] <= k360['ctlClientW'] + 1
              and all(k['maxSpanH'] <= 24 for k in k360['kids'] if k['id'] != 'class:rkk-echo'), k360)
        pg2.screenshot(path=SHOTS + '/02b_노래방_2줄정렬_360x780.png')
        ctx2.close()

        # ══════════════════════════ reduced-motion 폴백 ══════════════════════════
        ctx3 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636}, reduced_motion='reduce',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**']:
            ctx3.route(pat, h)
        ctx3.add_init_script(base.INIT_JS)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('rm:pageerror:' + str(e)[:300]))
        pg3.on('console', lambda m: errs.append('rm:console:' + m.text[:220]) if m.type == 'error' else None)
        pg3.goto(base_url + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg3.wait_for_timeout(2700 if LIVE else 2400)
        pg3.evaluate("() => window.__talk.openDirectAction('fn:rkPublicOpen', '공개 라이브 전국관제')")
        pg3.wait_for_timeout(2800)
        rm1 = pg3.evaluate("() => ({ rm: matchMedia('(prefers-reduced-motion: reduce)').matches, runs: window.__talkVTRuns || 0, on: (document.getElementById('rkpb-root') || {}).classList ? document.getElementById('rkpb-root').classList.contains('on') : false, ext: document.body.classList.contains('talk-ext-open') })")
        pg3.evaluate("() => window.__talk.extCloseTop()")
        pg3.wait_for_timeout(600)
        rm2 = pg3.evaluate("() => ({ runs: window.__talkVTRuns || 0, on: document.getElementById('rkpb-root') ? document.getElementById('rkpb-root').classList.contains('on') : null, ext: document.body.classList.contains('talk-ext-open') })")
        check('v809b-VT(c) reduced-motion 이면 View Transitions 호출 0(__talkVTRuns 없음) · 오버레이 열기/닫기는 기존 동기 경로 그대로 동작',
              rm1['rm'] is True and rm1['runs'] == 0 and rm1['on'] is True and rm1['ext'] is True and rm2['runs'] == 0 and (rm2['on'] is False or rm2['on'] is None) and rm2['ext'] is False, (rm1, rm2))
        ctx3.close()

        check('v809b-JS 실행 중 pageerror/console error 0 (412×900 · 360×780 · reduced-motion)', len(errs) == 0, errs[:6])
        br.close()
    if httpd: httpd.shutdown()

    print('\nFAILS(%d): %s' % (len(fails), fails), flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
