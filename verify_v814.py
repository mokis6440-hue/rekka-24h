# -*- coding: utf-8 -*-
"""v814 검증 —
  ① [투명] ON 전용 반투명 유리 자판 2종(천지인 · 두벌식) + [기본 자판] 전환 + 실행 키 불빛점
     (전송/실행 파랑 #38bdf8 · 지우기/닫기 빨강 #ef4444 · blur 0 · 밝은 유리 0.30~0.34)
     · 투명 ON 마감: 5/20 카운트 줄 숨김 · 말풍선 5.5초 자동 페이드 · kb-open 바닥 여백 0 · 첫인사 숨김
  ② 구난동의서 정품 현장 동의 녹음 복원(m56854 · #cs-rec-btn · #cs-said · 파일 저장/공유) + 안내 1줄
     + PNG 녹음 완료 시각 각인
  ③ 모든 문서(동의서·요금표·계산서·가입·문서 스캔) 제목·소분류 형광 불빛 1규칙 · 3탭 활성 빨강 ● 점
     · #dsKmAmt 0원 아님 → 옅은 빨강(조금 길게 · 800)
  ④ CCTV 1줄 도구 바[●녹화][📷캡처][＋화면추가][↻새로고침] · 에러문구 1장 · 좌표 자동 폴백
     · 개별 톡 100% 전체화면(역순 복귀) · ＋ 화면 6칸
  ⑤ 경로 지도: 출발(파랑 링)/도착(빨강 링) 핀 + 톡 팝업 · 상단 요약 탭 박스(최대 3건·최신 적용순·
     ● 완료 불빛·[요금표]) · 매송→비봉 근거리+행정구역 우선 지오코딩 · fitBounds 패딩
  ⑥ 생활편의 LIFO 뒤로가기(하위 도구 → 목록 → 직전 화면) · 멀티 모니터 높이 변경 시 가로 100%
  사용: python3 verify_v814.py          (로컬)
        LIVE=1 python3 verify_v814.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8888
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814c&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814c&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_투명ON_유리자판_천지인_불빛점_412x900.png'
SHOT2 = SHOTS + '/02_투명ON_유리자판_두벌식_불빛점_412x900.png'
SHOT3 = SHOTS + '/03_구난동의서_협의비용_현장동의녹음_412x900.png'
SHOT4 = SHOTS + '/04_CCTV_하단1줄도구바_에러단일_412x900.png'
SHOT5 = SHOTS + '/05_CCTV_개별전체확대_구성유지_412x900.png'

MP4 = open(os.path.join(ROOT, 'assets/rekki-daily-motion.mp4'), 'rb').read()
CNM = ['순산터널', '수원IC', '매송IC', '비봉IC', '팔탄IC', '향남IC']
CCTV6 = [{'name': CNM[i], 'kind': 'mp4', 'stream': 'https://cctv.mock.local/cam%d.mp4' % i, 'road': '수원-안산', 'lat': 37.3345 + i * 0.002, 'lng': 126.8636 + i * 0.002, 'distKm': 0.4 + i} for i in range(6)]
OSRM = {'routes': [{'distance': 42000, 'duration': 2400, 'geometry': {'coordinates': [[126.95, 37.20], [127.02, 37.10], [127.11, 36.99]]}}]}
MAP4 = [{'name': '순산터널', 'stream': 'https://cctv.mock.local/cam0.mp4', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636}]

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=8000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

def has_cyan_glow(s):
    s = s or ''
    return '56, 189, 248' in s and '125, 211, 252' in s

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕 반갑습니다'}
    NOMI = {
        '천안': [{'lat': '36.99', 'lon': '127.11', 'display_name': '천안IC, 천안시, 충청남도'}],
        '비봉': [
            {'lat': '37.64', 'lon': '126.97', 'display_name': '비봉, 북한산, 은평구, 서울특별시', 'category': 'natural', 'type': 'peak'},
            {'lat': '37.23', 'lon': '126.87', 'display_name': '비봉면, 화성시, 경기도', 'category': 'place', 'type': 'village'},
        ],
        '팔탄': [{'lat': '37.16', 'lon': '126.89', 'display_name': '팔탄면, 화성시, 경기도', 'category': 'place', 'type': 'village'}],
        '향남': [{'lat': '37.13', 'lon': '126.92', 'display_name': '향남읍, 화성시, 경기도', 'category': 'place', 'type': 'village'}],
    }
    def h(route):
        u = route.request.url
        if '/api/cctv-map' in u or '/api/cctv' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': CCTV6}, ensure_ascii=False)); return
        if 'cctv.mock.local' in u:
            route.fulfill(status=200, content_type='video/mp4', body=MP4); return
        if 'router.project-osrm.org' in u:
            try:
                seg = u.split('/driving/')[1].split('?')[0]
                pts = [tuple(map(float, x.split(','))) for x in seg.split(';')]
            except Exception:
                pts = [(126.95, 37.2), (127.11, 36.99)]
            def hk(a, b):
                import math
                R0 = 6371.0; p1 = math.radians(a[1]); p2 = math.radians(b[1]); dp = p2 - p1; dl = math.radians(b[0] - a[0])
                hh = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
                return 2 * R0 * math.atan2(math.sqrt(hh), math.sqrt(1 - hh))
            dist = sum(hk(pts[i], pts[i + 1]) for i in range(len(pts) - 1)) * 1.25 * 1000.0
            geom = []
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]
                geom.append([a[0], a[1]]); geom.append([(a[0] + b[0]) / 2 + 0.004, (a[1] + b[1]) / 2 - 0.003])
            geom.append([pts[-1][0], pts[-1][1]])
            osrm = {'routes': [{'distance': dist, 'duration': dist / 1000.0 / 55.0 * 3600.0, 'geometry': {'coordinates': geom}}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(osrm)); return
        if 'nominatim.openstreetmap.org' in u:
            q = urllib.parse.unquote(u)
            for k, v in NOMI.items():
                if ('=' + urllib.parse.quote(k)) in q or ('q=' + k) in q or (k in q.split('&q=')[-1].split('&')[0]) or ('/' + k) in q:
                    route.fulfill(status=200, content_type='application/json', body=json.dumps(v, ensure_ascii=False)); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '37.20', 'lon': '126.95', 'display_name': '매송IC, 화성시, 경기도'}], ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']:
            ctx.route(pat, h)
        try:
            ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception:
            pass
        ctx.route('https://router.project-osrm.org/**', h)
        ctx.route('https://nominatim.openstreetmap.org/**', h)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def back(pg, wait=650):
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(wait)

    def nav(pg):
        return pg.evaluate("""() => ({ view: window.__talk.state.view, depth: window.__talkNavDepth, path: window.__talkNavPath,
          ext: window.__talk.extState ? window.__talk.extState() : null, alive: !!window.__talk,
          sheetHidden: (document.querySelector('#cctv-sheet') || {}).hidden, trans: document.querySelector('#talkRoot').getAttribute('data-chat-trans') })""")

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ A. 412×900 ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('A412:' + str(e)[:240]))
        goto(pg)
        pg.wait_for_timeout(2300)

        # ── 0. 버전 태그 ──
        v0 = pg.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          const m5 = Array.from(document.querySelectorAll('script[src*="m56854"]')).map(s => s.src);
          let sw = ''; let tm = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, m5, cache: sw.includes("var CACHE = 'rekka-24h-v814c'"),
            core: sw.includes("'./talk.html?v=814c'") && sw.includes("'./assets/talk-mode.css?v=814c'") && sw.includes("'./assets/talk-mode.js?v=814c'")
              && sw.includes("'./assets/rk-talk-cam-v803.css?v=814c'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=814c'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=814c'")
              && sw.includes("'./assets/rk-cctv-v813.js?v=814c'")
              && sw.includes("'./assets/rk-room-v773.js?v=814c'") && sw.includes("'./assets/rk-life-v731.js?v=814c'") && sw.includes("'./assets/boot/m56854.js?v=814c'"),
            note: sw.indexOf('v814 — ') >= 0 || sw.indexOf('v814b — ') >= 0,
            bundleCctv: tm.includes("assets/rk-cctv-v813.css?v=814c") && tm.includes("assets/rk-cctv-v813.js?v=814c") && tm.includes("assets/rk-room-v773.js?v=814c"),
            bundleLife: tm.includes("assets/rk-life-v731.js?v=814c") }; }""")
        check('v814-0a 버전 태그(v814b 판올림): talk.html·talk-mode.css/js?v=814c · rk-talk-cam-v803 css/js?v=814c · m56854.js?v=814 · sw CACHE rekka-24h-v814c + CORE + 주석 · 번들 쿼리 v814',
              'talk-mode.js?v=814c' in v0['js'] and 'talk-mode.css?v=814c' in v0['css'] and any('m56854.js?v=814c' in x for x in v0['m5'])
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundleCctv'] and v0['bundleLife'], v0)

        # ══════════════════════ ① 투명 모드 유리 자판 ══════════════════════
        g0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const gr = q('#bubbles .tr-msg[data-greet="1"]'); const root = q('#talkRoot');
          const before = gr ? cs(gr).display : null;
          root.classList.add('kb-open'); const during = gr ? cs(gr).display : null;
          root.classList.remove('kb-open');
          return { hasGreet: !!gr, before, during, head: !!q('.tr-chat-head') }; }""")
        check('v814-1a (steering) kb-open + 실제 대화 없음 → 기본 첫인사 말풍선 숨김(헤더 1줄만) · 평소엔 표시',
              g0['hasGreet'] and g0['before'] not in (None, 'none') and g0['during'] == 'none', g0)

        pg.evaluate("() => window.__talk.toggleChatTrans(true)")
        pg.wait_for_timeout(350)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        pg.focus('#textInput')
        pg.wait_for_timeout(350)
        k0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const root = q('#talkRoot'); const kb = q('#glassKb'); const inp = q('#textInput');
          if (!kb) return { missing: true };
          const kr = kb.getBoundingClientRect(), rr = root.getBoundingClientRect();
          const keys = Array.from(kb.querySelectorAll('.tr-gkb-k'));
          const texts = keys.map(k => k.textContent.trim());
          const tabs = Array.from(kb.querySelectorAll('.tr-gkb-tab')).map(b => ({ t: b.textContent.trim(), on: b.classList.contains('on') }));
          const enter = kb.querySelector('.tr-gkb-k.is-enter'), back = kb.querySelector('.tr-gkb-k.is-back');
          const ea = enter ? cs(enter, '::after') : null, ba = back ? cs(back, '::after') : null, xa = q('#gkbClose') ? cs(q('#gkbClose'), '::after') : null;
          const key0 = keys[0] ? cs(keys[0]) : null;
          const mini = q('#gkbNative');
          return { on: root.classList.contains('gkb-open'), kbHidden: kb.hidden, inputmode: inp.getAttribute('inputmode'),
            kbBottom: Math.round(kr.bottom), rootBottom: Math.round(rr.bottom), kbW: Math.round(kr.width), iw: innerWidth,
            texts, tabs, hasNative: !!mini, nativeTx: mini ? mini.textContent.trim() : '',
            enterAfter: ea ? { bg: ea.backgroundColor, bs: ea.boxShadow } : null,
            backAfter: ba ? { bg: ba.backgroundColor, bs: ba.boxShadow } : null,
            xAfter: xa ? { bg: xa.backgroundColor } : null,
            keyBg: key0 ? key0.backgroundColor : null, keyBc: key0 ? key0.borderColor : null,
            keyBf: key0 ? (key0.backdropFilter || key0.webkitBackdropFilter) : null, keyTs: key0 ? key0.textShadow : null, keyColor: key0 ? key0.color : null,
            bgLum: root.getAttribute('data-bg-lum'),
            gkbH: Math.round(kr.height), chatPb: Math.round(parseFloat(cs(q('#chatPane')).paddingBottom) || 0),
            pfFoot: cs(q('.tr-pf-foot')).display, layout: (window.__talkGkb || {}).layout }; }""")
        need_keys = ['ㅣ', 'ㆍ', 'ㅡ', 'ㄱㅋ', 'ㄴㄹ', 'ㄷㅌ', 'ㅂㅍ', 'ㅅㅎ', 'ㅈㅊ', 'ㅇㅁ']
        check('v814-1b (steering) 투명 ON에서 입력칸 톡 → 앱 자체 유리 자판(천지인 기본) 뜸 · inputmode=none(시스템 자판 차단) · 화면 하단 밀착 · '
              '상단 미니 바 [천지인·두벌식] + [기본 자판] + [✕]',
              k0.get('on') and not k0.get('kbHidden') and k0.get('inputmode') == 'none' and abs(k0['kbBottom'] - k0['rootBottom']) <= 1
              and k0['kbW'] >= 400 and all(x in k0['texts'] for x in need_keys) and k0['tabs'][:2] == [{'t': '천지인', 'on': True}, {'t': '두벌식', 'on': False}] and [x['t'] for x in k0['tabs'][2:]] == ['123', '기호', '영문']
              and k0['hasNative'] and k0['nativeTx'] == '기본 자판', k0)
        # v814b ⑤ — 배경 밝기 연동 글씨색: 밝은 홈 배경에선 짙은 네이비(rgb 6,32,58) / 어두우면 흰 글씨
        ok_keycol = (k0['keyColor'] == 'rgb(6, 32, 58)') if k0.get('bgLum') == 'light' else (k0['keyColor'] == 'rgb(255, 255, 255)')
        check('v814-1c 유리 키 스타일: 밝은 유리 rgba(14,36,68,0.34) + 흰 테두리 rgba(255,255,255,0.42) + 밝기 연동 글씨색(v814b) text-shadow · backdrop-filter none(발열 0)',
              k0['keyBg'] == 'rgba(14, 36, 68, 0.34)' and k0['keyBc'] == 'rgba(255, 255, 255, 0.42)' and k0['keyBf'] in (None, 'none')
              and ok_keycol and 'rgba(0, 6, 18' in (k0['keyTs'] or '') and k0['keyTs'] != 'none', k0)
        check('v814-1d 실행 버튼 불빛 점 ● — 전송/실행 파랑 #38bdf8(rgb 56,189,248) · 지우기/닫기 빨강 #ef4444(239,68,68)',
              k0['enterAfter'] and k0['enterAfter']['bg'] == 'rgb(56, 189, 248)' and '56, 189, 248' in k0['enterAfter']['bs']
              and k0['backAfter'] and k0['backAfter']['bg'] == 'rgb(239, 68, 68)' and '239, 68, 68' in k0['backAfter']['bs']
              and k0['xAfter'] and k0['xAfter']['bg'] == 'rgb(239, 68, 68)', k0)
        check('v814-1e 투명 ON에서 홈 5/20 카운트 줄(.tr-pf-foot)이 유리 자판·입력 박스와 겹치지 않게 숨김',
              k0['pfFoot'] == 'none' and k0['chatPb'] >= k0['gkbH'] - 4, k0)

        # 천지인 한글 조합: 안녕 / 쌍자음 / 지우기
        def key(act, val='', wait=70):
            pg.click('#glassKb .tr-gkb-k[data-gkba="%s"][data-gkbv="%s"]' % (act, val), force=True)
            pg.wait_for_timeout(wait)
        def clear_inp():
            pg.evaluate("() => { const t = document.querySelector('#textInput'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); }")
            pg.wait_for_timeout(120)
        for a, v in [('cj', 'm'), ('v', 'ㅣ'), ('v', 'ㆍ'), ('cj', 'n')]:
            key(a, v)
        pg.wait_for_timeout(800)
        for a, v in [('cj', 'n'), ('v', 'ㆍ'), ('v', 'ㆍ'), ('v', 'ㅣ'), ('cj', 'm')]:
            key(a, v)
        t1 = pg.evaluate("() => document.querySelector('#textInput').value")
        check('v814-1f 천지인 조합 엔진: ㅇㅁ + ㅣㆍ = 아 · ㄴㄹ = 안 · (간격 뒤) ㄴㄹ + ㆍㆍㅣ(ㅕ) + ㅇㅁ = 안녕', t1 == '안녕', t1)
        key('bs'); key('bs'); key('bs'); key('bs')
        t2 = pg.evaluate("() => document.querySelector('#textInput').value")
        clear_inp()
        key('cj', 'g'); key('cj', 'g'); key('v', 'ㅣ'); key('v', 'ㆍ')
        t3 = pg.evaluate("() => document.querySelector('#textInput').value")
        key('bs'); key('bs'); key('bs')
        t4 = pg.evaluate("() => document.querySelector('#textInput').value")
        check('v814-1g 천지인 지우기(←) — 받침·모음 낱자 순 삭제(4번에 안) · 같은 키 두 번 톡 = 둘째 글자(ㄱㅋ → ㅋ + ㅏ = 카) · 전부 지우면 빈 칸',
              t2 == '안' and t3 == '카' and t4 == '', {'t2': t2, 't3': t3, 't4': t4})
        clear_inp()
        for a, v in [('cj', 'm'), ('v', 'ㅣ'), ('v', 'ㆍ'), ('cj', 'n')]:
            key(a, v)
        pg.wait_for_timeout(800)
        for a, v in [('cj', 'n'), ('v', 'ㆍ'), ('v', 'ㆍ'), ('v', 'ㅣ'), ('cj', 'm')]:
            key(a, v)
        pg.wait_for_timeout(250)
        pg.screenshot(path=SHOT1)
        check('v814 캡처 01 저장: 01_투명ON_유리자판_천지인_불빛점_412x900.png', os.path.getsize(SHOT1) > 15000, os.path.getsize(SHOT1))

        # 두벌식 전환
        pg.click('#glassKb [data-gkbl="dubeol"]', force=True)
        pg.wait_for_timeout(250)
        clear_inp()
        d0 = pg.evaluate("""() => { const kb = document.querySelector('#glassKb'); const keys = Array.from(kb.querySelectorAll('.tr-gkb-k'));
          return { ls: localStorage.getItem('rk_glass_kb_layout_v1'), cls: kb.querySelector('#gkbKeys').className, active: (kb.querySelector('.tr-gkb-tab.on') || {}).textContent,
            dubKeys: keys.filter(k => k.getAttribute('data-gkba') == 'dub').length, val: document.querySelector('#textInput').value }; }""")
        for k in ['g', 'h', 'k', 't', 'j', 'd']:
            pg.click('#glassKb .tr-gkb-k[data-gkba="dub"][data-gkbv="%s"]' % k, force=True); pg.wait_for_timeout(70)
        d1 = pg.evaluate("() => document.querySelector('#textInput').value")
        pg.wait_for_timeout(200)
        pg.screenshot(path=SHOT2)
        check('v814-1h 두벌식(쿼티) 전환 · localStorage 저장 · 두벌식 조합(ㅎ+ㅗ+ㅏ→화 · ㅅ+ㅓ+ㅇ→성)',
              d0['ls'] == 'dubeol' and 'is-dub' in d0['cls'] and d0['active'] == '두벌식' and d0['dubKeys'] == 26 and d0['val'] == '' and d1 == '화성', (d0, d1))
        check('v814 캡처 02 저장: 02_투명ON_유리자판_두벌식_불빛점_412x900.png', os.path.getsize(SHOT2) > 15000, os.path.getsize(SHOT2))
        # shift 쌍자음 + 지우기
        pg.click('#glassKb .tr-gkb-k[data-gkba="shift"]'); pg.wait_for_timeout(50)
        pg.click('#glassKb .tr-gkb-k[data-gkba="dub"][data-gkbv="r"]'); pg.wait_for_timeout(60)
        pg.click('#glassKb .tr-gkb-k[data-gkba="dub"][data-gkbv="k"]'); pg.wait_for_timeout(60)
        d2 = pg.evaluate("() => document.querySelector('#textInput').value")
        check('v814-1i 두벌식 ⇧ + ㄱ = ㄲ(까)', d2 == '화성까', d2)

        # 기본 자판 전환 · 되돌아오기
        pg.click('#gkbNative'); pg.wait_for_timeout(250)
        n0 = pg.evaluate("""() => { const root = document.querySelector('#talkRoot'); const kb = document.querySelector('#glassKb'); const inp = document.querySelector('#textInput'); const back = document.querySelector('#gkbBackBtn');
          return { kbHidden: kb.hidden, gkbOpen: root.classList.contains('gkb-open'), native: root.classList.contains('gkb-native'),
            inputmode: inp.getAttribute('inputmode'), backHidden: back ? back.hidden : null, backTx: back ? back.textContent.trim() : '' }; }""")
        pg.click('#gkbBackBtn'); pg.wait_for_timeout(400)
        n1 = pg.evaluate("""() => { const root = document.querySelector('#talkRoot'); const kb = document.querySelector('#glassKb'); const inp = document.querySelector('#textInput'); const back = document.querySelector('#gkbBackBtn');
          return { kbHidden: kb.hidden, gkbOpen: root.classList.contains('gkb-open'), native: root.classList.contains('gkb-native'),
            inputmode: inp.getAttribute('inputmode'), backHidden: back ? back.hidden : null }; }""")
        check('v814-1j [기본 자판] → 유리 자판 숨김·readOnly 해제·inputmode=text(삼성 기본 키보드, v814b 판올림) · [⌨ 유리] 칩 → 유리 자판 되돌아옴',
              n0['kbHidden'] and not n0['gkbOpen'] and n0['native'] and n0['inputmode'] == 'text' and n0['backHidden'] is False and '유리' in n0['backTx']
              and not n1['kbHidden'] and n1['gkbOpen'] and not n1['native'] and n1['inputmode'] == 'none' and n1['backHidden'] is True, (n0, n1))
        pg.click('#gkbClose'); pg.wait_for_timeout(200)

        # 투명 ON 밝은 유리 톤 + kb-open 패딩 + 말풍선 자동 페이드
        pg.evaluate("() => { window.__talk.addBubble('ai', '밝은 유리 말풍선'); window.__talk.addBubble('user', '내 말'); }")
        pg.wait_for_timeout(200)
        t0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const gz = q('.tr-gz'), inp = q('#textInput'), ib = q('.tr-bar-btns .tr-ibtn'), cb = q('.tr-bar-btns .tr-contbtn'), ub = q('.tr-msg.user .tr-bub'), ab = q('.tr-msg.ai .tr-bub');
          const gl = e => e ? { bg: cs(e).backgroundColor, bc: cs(e).borderColor, bf: cs(e).backdropFilter || cs(e).webkitBackdropFilter, ts: cs(e).textShadow, color: cs(e).color, btw: cs(e).borderTopWidth } : null;
          const root = q('#talkRoot'); root.classList.add('kb-open');
          const pb = Math.round(parseFloat(cs(q('.tr-inputbar')).paddingBottom) || 0), rpb = Math.round(parseFloat(cs(root).paddingBottom) || 0);
          root.classList.remove('kb-open');
          return { gz: gl(gz), inp: gl(inp), ib: gl(ib), cb: gl(cb), ub: gl(ub), ab: gl(ab), pb, rpb }; }""")
        good = lambda x, bg: x and x['bg'] == bg and x['bc'] == 'rgba(255, 255, 255, 0.42)' and x['bf'] in (None, 'none')
        check('v814-1k (steering) 투명 ON 유리 톤 밝게: [고정/자동/말림] 0.32 · 입력칸 0.34 · 바닥 3버튼 0.32 · 말풍선 0.32 · 테두리 .42 · 흰 글씨 text-shadow · blur 0',
              good(t0['gz'], 'rgba(14, 36, 68, 0.32)') and good(t0['inp'], 'rgba(14, 36, 68, 0.34)') and good(t0['ib'], 'rgba(14, 36, 68, 0.32)')
              and good(t0['cb'], 'rgba(14, 36, 68, 0.32)') and good(t0['ub'], 'rgba(14, 36, 68, 0.32)') and good(t0['ab'], 'rgba(14, 36, 68, 0.32)')
              and 'rgba(0, 6, 18' in (t0['ub']['ts'] or '') and 'rgba(0, 6, 18' in (t0['inp']['ts'] or ''), t0)
        check('v814-1l kb-open 바닥 안전여백 0 · 입력바 패딩 6px — 입력창이 시스템 키보드 바로 위 선에 밀착',
              t0['pb'] == 6 and t0['rpb'] == 0, {'pb': t0['pb'], 'rpb': t0['rpb']})

        pg.wait_for_timeout(6300)
        f0 = pg.evaluate("""() => { const root = document.querySelector('#talkRoot'); const m = document.querySelector('#bubbles .tr-msg'); const cs = m ? getComputedStyle(m) : null;
          return { fade: root.classList.contains('tr-bub-fade'), op: cs ? parseFloat(cs.opacity) : null, tr: cs ? cs.transition : null }; }""")
        pg.evaluate("() => { const t = document.querySelector('#textInput'); t.value = '다시'; t.dispatchEvent(new Event('input', { bubbles: true })); }")
        pg.wait_for_timeout(1500)
        f1 = pg.evaluate("""() => { const root = document.querySelector('#talkRoot'); const m = document.querySelector('#bubbles .tr-msg'); return { fade: root.classList.contains('tr-bub-fade'), op: parseFloat(getComputedStyle(m).opacity) }; }""")
        check('v814-1m 투명 ON 말풍선 5~6초 무움직임 → 은은한 자동 페이드아웃(opacity ≤ .2) · 새 입력 시 즉시 재등장(opacity 1)',
              f0['fade'] and f0['op'] is not None and f0['op'] <= 0.2 and 'opacity' in (f0['tr'] or '') and (not f1['fade']) and f1['op'] >= 0.95, (f0, f1))
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} const t = document.querySelector('#textInput'); if (t) { t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } }")
        pg.evaluate("() => window.__talk.toggleChatTrans(false)")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { localStorage.removeItem('rk_glass_kb_layout_v1'); }")

        # ══════════════════════ ② 구난동의서 현장 동의 녹음 ══════════════════════
        pg.evaluate("() => window.__talk.openDocSet('consent')")
        pg.wait_for_timeout(1000)
        c0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const paper = q('#dsConsentPaper'); const rec = q('#dsConsentRec'); const guide = q('#cs-rec-guide'); const btn = q('#cs-rec-btn'); const said = q('#cs-said');
          const acts = Array.from(document.querySelectorAll('.ds-rec-acts .ds-rec-act')).map(b => ({ id: b.id, t: b.textContent.trim(), oc: (b.getAttribute('onclick') || '') }));
          const ph = q('#dsConsentPaper .ds-ph'), h4 = q('#dsConsentRec h4'), tag = q('#dsConsentPaper .ds-tags4 .t');
          const tab = q('#dsTab0.on') || q('.ds-tab.on'); const tabB = tab ? cs(tab, '::before') : null;
          const guideCs = guide ? cs(guide) : null;
          return { inPaper: !!(paper && rec && paper.contains(rec)), guide: guide ? guide.textContent.trim() : '',
            btn: btn ? { oc: btn.getAttribute('onclick') || '', t: btn.textContent.trim() } : null,
            saidTag: said ? said.tagName : null, saidHidden: said ? said.hidden : null,
            acts, audio: !!q('#cs-rec-audio'), live: !!q('#cs-rec-live'), state: !!q('#cs-state'), cap: !!q('#cs-rec-cap'),
            fnToggle: typeof window.consentRecToggle, fnDl: typeof window.consentRecDownload, fnSh: typeof window.consentRecShare, fnDict: typeof window.consentDictate,
            cnRec: typeof window.cnRec, micAudio: typeof window.rkMicAudio,
            phBs: ph ? cs(ph).boxShadow : null, phBw: ph ? cs(ph).borderTopWidth : null,
            h4Bs: h4 ? cs(h4).boxShadow : null, tagBs: tag ? cs(tag).boxShadow : null, guideBs: guideCs ? guideCs.boxShadow : null,
            tabBefore: tabB ? { w: tabB.width, h: tabB.height, bg: tabB.backgroundColor, bs: tabB.boxShadow } : null }; }""")
        check('v814-2a 구난동의서(docset 1/3) 안에 정품 현장 동의 녹음 UI 복원(m56854): #cs-rec-btn onclick=consentRecToggle · #cs-said textarea · '
              '파일 저장/공유/받아쓰기 · audio · live · state',
              c0['inPaper'] and c0['btn'] and c0['btn']['oc'] == 'consentRecToggle()' and c0['saidTag'] == 'TEXTAREA' and c0['audio'] and c0['live'] and c0['state'] and c0['cap']
              and [(a['t'], a['oc']) for a in c0['acts']] == [('녹음 파일 저장', 'consentRecDownload()'), ('녹음 공유', 'consentRecShare()'), ('말한 내용 받아쓰기', 'consentDictate()')]
              and c0['fnToggle'] == 'function' and c0['fnDl'] == 'function' and c0['fnSh'] == 'function' and c0['fnDict'] == 'function' and c0['cnRec'] == 'object' and c0['micAudio'] == 'function', c0)
        check('v814-2b 버튼 위 1줄 안내 가이드 = "차량번호 · 협의비용(합의 금액) · 목적지를 함께 말씀해 주세요" (형광 글로우)',
              c0['guide'] == '차량번호 · 협의비용(합의 금액) · 목적지를 함께 말씀해 주세요' and '56, 189, 248' in (c0['guideBs'] or ''), c0['guide'])
        check('v814-2c 모든 문서 제목·소분류 형광 불빛: 동의서 머리(.ds-ph)·소분류 h4(.ds-csec h4)·태그(.ds-tags4 .t) 모두 시안 글로우',
              '56, 189, 248' in (c0['phBs'] or '') and c0['phBw'] in ('1.5px', '1px') and '56, 189, 248' in (c0['h4Bs'] or '') and '56, 189, 248' in (c0['tagBs'] or ''), c0)
        check('v814-2d (steering) 문서 3탭 활성 .ds-tab.on 글씨 앞 빨강 ● 6px 불빛 점(#ef4444 글로우)',
              c0['tabBefore'] and c0['tabBefore']['w'] == '6px' and c0['tabBefore']['h'] == '6px' and c0['tabBefore']['bg'] == 'rgb(239, 68, 68)' and '239, 68, 68' in c0['tabBefore']['bs'], c0['tabBefore'])

        # 녹음 시작 → 1.2초 → 정지 → 파일/시각 저장
        pg.evaluate("() => document.querySelector('#dsConsentRec').scrollIntoView({ block: 'center' })")
        pg.wait_for_timeout(250)
        pg.click('#cs-rec-btn')
        wait_for(pg, "() => !!(window.cnRec && window.cnRec.mr && window.cnRec.mr.state === 'recording')", 6000)
        r0 = pg.evaluate("""() => { const b = document.querySelector('#cs-rec-btn'); return { on: b.classList.contains('on'), t: b.textContent, live: document.querySelector('#cs-rec-live').textContent, cs: document.querySelector('#cs-state').textContent }; }""")
        pg.wait_for_timeout(1300)
        pg.click('#cs-rec-btn')
        wait_for(pg, "() => !!(window.cnRec && window.cnRec.blob && window.cnRec.blob.size > 0 && window.cnRec.endedAt)", 6000)
        pg.wait_for_timeout(350)
        r1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const a = q('#cs-rec-audio'); const b = q('#cs-rec-btn'); const said = q('#cs-said');
          return { ended: window.cnRec.endedAt, size: window.cnRec.blob ? window.cnRec.blob.size : 0, audioHidden: a.hidden, src: a.getAttribute('src') || '',
            capHidden: q('#cs-rec-cap').hidden, cap: q('#cs-rec-cap').textContent, btnOn: b.classList.contains('on'), btnTx: b.textContent, saidHidden: said.hidden,
            live: q('#cs-rec-live').textContent, state: q('#cs-state').textContent, durMs: window.cnRec.durMs }; }""")
        check('v814-2e 현장 동의 녹음 실행: #cs-rec-btn 톡 → 녹음 중(.on · 빨간 점 애니) → 다시 톡 → 녹음 완료(파일·▶ 재생 audio·완료 시각) · 다시 녹음하기 버튼',
              r0['on'] and '녹음 중' in r0['live'] and r1['size'] > 0 and r1['audioHidden'] is False and r1['src'].startswith('blob:')
              and r1['capHidden'] is False and bool(r1['ended']) and (not r1['btnOn']) and '다시 녹음' in r1['btnTx'] and r1['saidHidden'] is False, (r0, r1))
        # PNG 녹음 완료 시각 각인
        p0 = pg.evaluate("""() => { const cv = window.__talk.dsConsentCanvas(); const stamp = window.__talkConsentRecStamp || '';
          return { ok: !!cv && cv.width === 900, stamp, ended: window.cnRec.endedAt, stampMatch: stamp === window.cnRec.endedAt }; }""")
        check('v814-2f 구난동의서 미리보기/저장 PNG 캔버스(dsConsentCanvas)에 녹음 완료 시각(cnRec.endedAt) 각인 연결',
              p0['ok'] and bool(p0['stamp']) and p0['stampMatch'], p0)
        pg.evaluate("() => { try { document.querySelector('#dsConsentRec').scrollIntoView({ block: 'end' }); } catch (e) {} }")
        pg.wait_for_timeout(300)
        pg.screenshot(path=SHOT3)
        check('v814 캡처 03 저장: 03_구난동의서_협의비용_현장동의녹음_412x900.png', os.path.getsize(SHOT3) > 15000, os.path.getsize(SHOT3))

        # #dsKmAmt 옅은 빨강 (0원 아님) · 0원이면 기존 그대로
        pg.evaluate("() => window.__talk.dsSetPage(1)")
        pg.wait_for_timeout(450)
        pg.evaluate("""() => { const inp = document.querySelector('#dsKm'); inp.value = '35'; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }""")
        pg.wait_for_timeout(450)
        k1 = pg.evaluate("""() => { const e = document.querySelector('#dsKmAmt'); const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
          return { t: e.textContent, zero: e.classList.contains('is-zero'), bg: cs.backgroundColor, bc: cs.borderTopColor, bw: cs.borderTopWidth, c: cs.color, fw: cs.fontWeight, w: Math.round(r.width), pl: cs.paddingLeft, pr: cs.paddingRight }; }""")
        pg.evaluate("""() => { const inp = document.querySelector('#dsKm'); inp.value = '0'; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }""")
        pg.wait_for_timeout(350)
        k2 = pg.evaluate("""() => { const e = document.querySelector('#dsKmAmt'); const cs = getComputedStyle(e); return { zero: e.classList.contains('is-zero'), bg: cs.backgroundColor, c: cs.color, t: e.textContent }; }""")
        check('v814-2g (steering) #dsKmAmt 0원 아님 → 옅은 빨강(rgba(254,226,226,.72) · 1.5px rgba(248,113,113,.65) · #b91c1c · 800 · 넓은 min-width/padding) · 0원은 기존대로',
              k1['t'] != '0원' and (not k1['zero']) and k1['bg'] == 'rgba(254, 226, 226, 0.72)' and k1['bc'] == 'rgba(248, 113, 113, 0.65)' and k1['bw'] in ('1.5px', '1px')
              and k1['c'] == 'rgb(185, 28, 28)' and k1['fw'] == '800' and k1['w'] >= 86 and k1['pl'] == '12px' and k1['pr'] == '12px'
              and k2['zero'] and k2['bg'] == 'rgb(241, 248, 254)' and k2['t'] == '0원', (k1, k2))

        # 가입 · 문서 스캔 형광 불빛
        pg.evaluate("() => { try { window.__talk.openDirectAction('gate:reg', '가입'); } catch (e) {} }")
        pg.wait_for_timeout(650)
        s0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const p = q('#signupPanel'); if (!p || p.hidden) return { open: false };
          const t = q('.tr-su-card .tr-pfld-hd b'), tab = q('.tr-su-tab.on'), st = q('.tr-su-steps li.on');
          return { open: true, tb: t ? cs(t).boxShadow : null, tab: tab ? cs(tab).boxShadow : null, st: st ? cs(st).boxShadow : null }; }""")
        check('v814-2h 가입(4갈래 세트) 제목·선택 탭·단계 배지 같은 형광 불빛 1규칙',
              s0.get('open') and '56, 189, 248' in (s0.get('tb') or '') and '56, 189, 248' in (s0.get('tab') or '') and '56, 189, 248' in (s0.get('st') or ''), s0)
        pg.evaluate("() => { const x = document.querySelector('#signupPanel .tr-pfld-x'); if (x) x.click(); }")
        pg.wait_for_timeout(250)
        pg.evaluate("() => { try { window.__talk.openDirectAction('gate:docscan', '문서 스캔'); } catch (e) {} }")
        wait_for(pg, "() => !!(document.querySelector('#rkd-scan') && !document.querySelector('#rkd-scan').hidden)", 7000)
        pg.wait_for_timeout(350)
        ds0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const h = q('#rkd-scan .rkd-hd b') || q('.rkd-hd b'); const ft = q('#rkd-scan .rkscan-fill-ttl');
          return { view: window.__talk.state.view, h: h ? cs(h).boxShadow : null, ft: ft ? cs(ft).boxShadow : null }; }""")
        check('v814-2i 문서 스캔 제목(.rkd-hd b)·소분류(.rkscan-fill-ttl) 같은 형광 불빛 1규칙',
              ds0['view'] == 'docscan' and '56, 189, 248' in (ds0['h'] or '') and '56, 189, 248' in (ds0['ft'] or ''), ds0)
        pg.evaluate("() => { const x = document.querySelector('#rkscan-x'); if (x) x.click(); }")
        pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(450)

        # ══════════════════════ ⑤ 경로 지도 (핀 역할·팝업·요약 탭 박스·지오코딩·패딩) ══════════════════════
        pg.evaluate("() => window.__talk.openView('route', { raw: '' })")
        pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.runRouteFromText('매송에서 비봉까지')")
        wait_for(pg, "() => window.__talk.routeHist().length >= 1 && document.querySelectorAll('#routeMap .tr-map-pin').length >= 2", 9000)
        pg.wait_for_timeout(1100)
        rh0 = pg.evaluate("""() => { const H = window.__talk.routeHist(); const R = H[H.length - 1];
          return { n: H.length, o: { n: R.o.name, lat: R.o.lat, lng: R.o.lng }, d: { n: R.d.name, lat: R.d.lat, lng: R.d.lng }, km: R.km, key: R.key }; }""")
        check('v814-3a 매송 → 비봉: Nominatim 후보 중 산봉우리(북한산 비봉 55km) 대신 출발지에서 가까운 행정구역 «비봉면»(화성시) 선택',
              rh0['d']['n'] == '비봉면' and abs(rh0['d']['lat'] - 37.23) < 0.01 and abs(rh0['d']['lng'] - 126.87) < 0.01, rh0)
        p0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null; const map = q('#routeMap'); const mr = map.getBoundingClientRect();
          const pins = Array.from(map.querySelectorAll('.tr-map-pin')).map(p => ({ rp: p.getAttribute('data-rp'), cls: p.className, bs: cs(p).boxShadow, left: p.style.left, top: p.style.top }));
          const tags = Array.from(map.querySelectorAll('.tr-map-tag')).map(t => ({ cls: t.className, txt: t.textContent.trim(), role: (t.querySelector('.tr-map-role') || {}).textContent || '',
            rect: (() => { const r = t.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; })() }));
          return { pins, tags, map: { l: mr.left, t: mr.top, r: mr.right, b: mr.bottom }, fit: window.__talk.state.routeFit }; }""")
        start_pin = [p for p in p0['pins'] if p['rp'] == 'o']
        end_pin = [p for p in p0['pins'] if p['rp'] == 'd']
        tags = p0['tags']
        tag_start = [t for t in tags if '출발' in t['role']]
        tag_end = [t for t in tags if '도착' in t['role']]
        inside = lambda r, m: r['l'] >= m['l'] - 1 and r['t'] >= m['t'] - 1 and r['r'] <= m['r'] + 1 and r['b'] <= m['b'] + 1
        check('v814-3b 출발 = 파란 링 «출발» 라벨 · 도착 = 빨간 링(239,68,68) «도착» 라벨 레키 핀',
              len(start_pin) == 1 and len(end_pin) == 1 and '239, 68, 68' in end_pin[0]['bs'] and '239, 68, 68' not in start_pin[0]['bs']
              and len(tag_start) == 1 and len(tag_end) == 1 and tag_start[0]['txt'] == '출발매송IC' and tag_end[0]['txt'] == '도착비봉면', (start_pin, end_pin, tags))
        check('v814-3c fitBounds 패딩(paddingTopLeft [44,52] · paddingBottomRight [44,48]) — 출발·도착 라벨 모두 지도 안에 완전히(잘림 0)',
              p0['fit'] and p0['fit'].get('pad') == {'l': 44, 't': 52, 'r': 44, 'b': 48}
              and all(inside(t['rect'], p0['map']) for t in tag_start + tag_end), (p0['fit'], tags, p0['map']))

        # 핀 톡 팝업
        pg.click('#routeMap .tr-map-pin[data-rp="o"]')
        pg.wait_for_timeout(250)
        pp0 = pg.evaluate("""() => { const p = document.querySelector('#routePinPop'); return p ? { t: p.textContent, role: (p.querySelector('.tp-role') || {}).textContent, cls: (p.querySelector('.tp-role') || {}).className } : null; }""")
        pg.click('#routeMap .tr-map-pin[data-rp="d"]')
        pg.wait_for_timeout(250)
        pp1 = pg.evaluate("""() => { const p = document.querySelector('#routePinPop'); return p ? { t: p.textContent, role: (p.querySelector('.tp-role') || {}).textContent } : null; }""")
        pg.click('#routePinPop .tp-x'); pg.wait_for_timeout(150)
        pp2 = pg.evaluate("() => !!document.querySelector('#routePinPop')")
        kmS = ('%g' % rh0['km'])
        check('v814-3d 핀 톡 반응: 출발 핀 → «출발 매송IC · 비봉면까지 약 ' + kmS + 'km · 약 N분» 미니 팝업 · 도착 핀 → «도착 비봉면 …» · [네이버/티맵 길안내] · ✕ 닫힘',
              pp0 and pp0['role'] == '출발' and '매송IC' in pp0['t'] and ('약 ' + kmS + 'km') in pp0['t'] and '분' in pp0['t'] and '네이버' in pp0['t'] and '티맵' in pp0['t']
              and pp1 and pp1['role'] == '도착' and '비봉면' in pp1['t'] and pp2 is False, (pp0, pp1, pp2))

        # 요약 바 = 탭 박스
        s1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const sum = q('#routeSum'); const sc = cs(sum); const dot = q('#routeSum .rs-dot'); const dc = dot ? cs(dot) : null; const dr = dot ? dot.getBoundingClientRect() : null;
          const chips = Array.from(sum.querySelectorAll('.rs-chip')).map(c => ({ txt: c.textContent.replace(/\\s+/g, ' ').trim(), on: c.classList.contains('on'),
            roles: Array.from(c.querySelectorAll('.rs-role')).map(r => r.textContent), meta: (c.querySelector('.rs-meta') || {}).textContent || '',
            fee: (c.querySelector('.rs-fee') || {}).textContent || '' }));
          return { hidden: sum.hidden, rc: document.querySelectorAll('.tr-routecard').length, bw: sc.borderTopWidth, bc: sc.borderTopColor, bs: sc.boxShadow, bf: sc.backdropFilter || sc.webkitBackdropFilter,
            dot: dc ? { w: Math.round(dr.width), h: Math.round(dr.height), bg: dc.backgroundColor, bs: dc.boxShadow, anim: dc.animationName } : null, chips }; }""")
        check('v814-3e (steering) 경로 지도 상단 요약 바 = 선명한 탭 박스(border 1.5px rgba(56,189,248,.88) + 시안 글로우) · 맨 앞 ● 완료 불빛(8px · opacity만 깜빡임 rk814DonePulse · blur 0)',
              (not s1['hidden']) and s1['bw'] in ('1.5px', '1px') and s1['bc'] == 'rgba(56, 189, 248, 0.88)' and '56, 189, 248' in s1['bs'] and s1['bf'] in (None, 'none')
              and s1['dot'] and s1['dot']['w'] == 8 and s1['dot']['h'] == 8 and s1['dot']['bg'] == 'rgb(56, 189, 248)' and '56, 189, 248' in s1['dot']['bs'] and s1['dot']['anim'] == 'rk814DonePulse', s1)
        check('v814-3f 요약 탭 칩: [출발 매송IC → 도착 비봉면 · 약 ' + kmS + 'km · 약 N분 | 요금표] 1건 · 현재 경로 .on · 채팅 안 중복 답변 카드(.tr-routecard) 0',
              s1['rc'] == 0 and len(s1['chips']) == 1 and s1['chips'][0]['on'] and s1['chips'][0]['roles'] == ['출발', '도착'] and '매송IC' in s1['chips'][0]['txt'] and '비봉면' in s1['chips'][0]['txt']
              and ('약 ' + kmS + 'km') in s1['chips'][0]['meta'] and '분' in s1['chips'][0]['meta'] and s1['chips'][0]['fee'] == '요금표', s1['chips'])

        # 최대 3건 · 최신 적용순 · 4번째 자동 삭제
        for q_ in ['매송에서 천안까지', '매송에서 팔탄까지', '매송에서 향남까지']:
            pg.evaluate("(q) => window.__talk.runRouteFromText(q)", q_)
            wait_for(pg, "() => document.querySelectorAll('#routeSum .rs-chip').length >= 1 && !document.querySelector('#routeMap .tr-map-msg')", 8000)
            pg.wait_for_timeout(650)
        s2 = pg.evaluate("""() => { const chips = Array.from(document.querySelectorAll('#routeSum .rs-chip')).map(c => ({ key: c.getAttribute('data-rskey'),
          txt: c.textContent.replace(/\\s+/g, ' ').trim(), on: c.classList.contains('on') })); return { chips, hist: window.__talk.routeHist().map(x => x.d.name), sub: document.querySelector('#routeSum .rs-sub').textContent }; }""")
        check('v814-3g 거리계산 탭 목록: 최신 적용순 최대 3건 — 4번째(향남)에서 가장 오래된 비봉 자동 삭제 · 삭제 확인 팝업 0 · 최신이 마지막(.on)',
              len(s2['chips']) == 3 and s2['hist'] == ['천안IC', '팔탄면', '향남읍'] and '비봉' not in ''.join(c['txt'] for c in s2['chips'])
              and '향남' in s2['chips'][2]['txt'] and s2['chips'][2]['on'] and '3건' in s2['sub'], s2)

        # 칩 톡 → 해당 경로 전환 + 최신 적용순으로 올림
        pg.click('#routeSum .rs-chip[data-rskey="%s"]' % s2['chips'][0]['key'])
        pg.wait_for_timeout(800)
        s3 = pg.evaluate("""() => { const chips = Array.from(document.querySelectorAll('#routeSum .rs-chip')).map(c => ({ txt: c.textContent.replace(/\\s+/g, ' ').trim(), on: c.classList.contains('on') }));
          return { chips, active: (window.__talkRouteActive || {}).key, routeD: window.__talk.state.route ? window.__talk.state.route.d.name : '' }; }""")
        check('v814-3h 탭 칩 톡 → 해당 경로(천안)로 즉시 전환(지도·요약 갱신) + 최신 적용순으로 맨 아래 이동(.on)',
              s3['routeD'] == '천안IC' and '천안' in s3['chips'][2]['txt'] and s3['chips'][2]['on'] and '향남' in s3['chips'][1]['txt'], s3)

        # [요금표] 1터치 거리 연동
        pg.click('#routeSum .rs-chip.on .rs-fee')
        pg.wait_for_timeout(1000)
        s4 = pg.evaluate("""() => { const q = s => document.querySelector(s); const amt = q('#dsKmAmt'); const cs = amt ? getComputedStyle(amt) : null;
          return { view: window.__talk.state.view, km: q('#dsKm') ? q('#dsKm').value : null, amt: amt ? amt.textContent : null, zero: amt ? amt.classList.contains('is-zero') : null,
            amtBg: cs ? cs.backgroundColor : null, fee: window.__talkRouteFee || null }; }""")
        expKm = str(round(s4['fee']['km'])) if s4.get('fee') else '?'
        check('v814-3i [요금표] 1터치 → 표준 요금표 거리 칸에 ' + expKm + ' 즉시 연동(금액 계산 · 옅은 빨강 배지 · 표준 요금표 화면)',
              s4['view'] == 'docset' and s4['fee'] and s4['km'] == expKm and s4['amt'] and '원' in s4['amt'] and s4['zero'] is False and s4['amtBg'] == 'rgba(254, 226, 226, 0.72)', s4)
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(450)

        # ══════════════════════ ④ CCTV (좌표 폴백 · 도구바 · 에러 1장 · 개별 100% · 6칸) ══════════════════════
        pg.evaluate("""() => { try { localStorage.setItem('rk_cctv_lastpos_v1', JSON.stringify({ lat: 36.8, lng: 127.2, label: '직전 성공 위치', at: Date.now() - 60000 })); } catch (e) {}
          try { navigator.geolocation.getCurrentPosition = function (ok, err) { setTimeout(function () { try { err && err({ code: 1, message: 'denied' }); } catch (e) {} }, 40); }; } catch (e) {} }""")
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden", 14000)
        wait_for(pg, "() => !!(window.__rkCctvGeoFb || null)", 6000)
        gf0 = pg.evaluate("() => ({ fb: window.__rkCctvGeoFb || null, pt: window.rkCctv && rkCctv.point ? { lat: rkCctv.point.lat, lng: rkCctv.point.lng, label: rkCctv.point.label, fallback: !!rkCctv.point.fallback } : null })")
        check('v814-4a 초기 로딩 지연(위치 실패) → 마지막 성공 좌표(rk_cctv_lastpos_v1) 자동 폴백(전체 0 방지)',
              gf0['fb'] and gf0['fb']['saved'] is True and abs(gf0['fb']['lat'] - 36.8) < 1e-6 and abs(gf0['fb']['lng'] - 127.2) < 1e-6
              and gf0['pt'] and gf0['pt']['fallback'] is True and abs(gf0['pt']['lat'] - 36.8) < 1e-6, gf0)
        back(pg)
        pg.evaluate("() => { try { localStorage.removeItem('rk_cctv_lastpos_v1'); window.__rkCctvGeoFb = null; } catch (e) {} }")
        pg.wait_for_timeout(1200)
        pg.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg, "() => !!document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden", 14000)
        wait_for(pg, "() => !!(window.__rkCctvGeoFb && window.__rkCctvGeoFb.saved === false) && !!window.rkCctv && !!window.rkCctv.point", 8000)
        gf1 = pg.evaluate("() => ({ fb: window.__rkCctvGeoFb || null, pt: window.rkCctv && rkCctv.point ? { lat: rkCctv.point.lat, lng: rkCctv.point.lng, label: rkCctv.point.label, fallback: !!rkCctv.point.fallback } : null })")
        check('v814-4b 저장 좌표가 없으면 부곡동 기본(37.3345, 126.8636) 자동 폴백',
              gf1['fb'] and gf1['fb']['saved'] is False and abs(gf1['fb']['lat'] - 37.3345) < 1e-6 and abs(gf1['fb']['lng'] - 126.8636) < 1e-6 and '부곡동' in (gf1['fb']['label'] or ''), gf1)
        okLive = wait_for(pg, "() => document.querySelectorAll('#cctv-room .rkc-rt.is-live').length >= 4", 12000)
        pg.wait_for_timeout(600)
        print('  [info] 4+1 live ok=%s' % okLive, flush=True)

        tb0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null;
          const tb = q('#rk814-cctvtools'); if (!tb) return { missing: true };
          const duo = q('#cctv-duo'), room = q('#cctv-room'); const r = tb.getBoundingClientRect(), dr = duo.getBoundingClientRect(), rr = room.getBoundingClientRect();
          const btns = Array.from(tb.querySelectorAll('.rk814-tbtn')).map(b => ({ id: b.id, t: b.textContent.replace(/\\s+/g, ' ').trim(), top: Math.round(b.getBoundingClientRect().top), h: Math.round(b.getBoundingClientRect().height) }));
          const dot = q('#rk814-rec .rk814-dot'); const dc = dot ? cs(dot) : null;
          return { afterDuo: duo.nextElementSibling === tb, beforeRoom: tb.nextElementSibling === room, bg: cs(tb).backgroundColor, bw: cs(tb).borderTopWidth,
            top: Math.round(r.top), bottom: Math.round(r.bottom), duoB: Math.round(dr.bottom), roomT: Math.round(rr.top), l: Math.round(r.left), r: Math.round(r.right), iw: innerWidth,
            btns, dot: dc ? { bg: dc.backgroundColor, w: Math.round(dot.getBoundingClientRect().width) } : null,
            recTx: q('#rk814-rec-tx') ? q('#rk814-rec-tx').textContent : '' }; }""")
        check('v814-4c 메인 CCTV 영상 바로 아래(빈 공간) 흰 배경 1줄 도구 바: [● 녹화] · [📷 캡처] · [＋ 화면 추가] · [↻ 새로고침] — #cctv-duo 바로 뒤·#cctv-room 바로 앞·한 줄',
              (not tb0.get('missing')) and tb0['afterDuo'] and tb0['beforeRoom'] and tb0['bg'] == 'rgb(255, 255, 255)'
              and [b['id'] for b in tb0['btns']] == ['rk814-rec', 'rk814-shot', 'rk814-add', 'rk814-refresh']
              and '녹화' in tb0['btns'][0]['t'] and '캡처' in tb0['btns'][1]['t'] and '화면 추가' in tb0['btns'][2]['t'] and '새로고침' in tb0['btns'][3]['t']
              and len(set(b['top'] for b in tb0['btns'])) == 1 and tb0['l'] >= 0 and tb0['r'] <= tb0['iw'] and tb0['dot']['bg'] == 'rgb(22, 163, 74)' and tb0['recTx'] == '녹화', tb0)

        # 녹화 중 점 선명 (rkCctv.rec 모의)
        pg.evaluate("() => { window.rkCctv.rec = {}; }")
        pg.wait_for_timeout(750)
        rc0 = pg.evaluate("""() => { const b = document.querySelector('#rk814-rec'); const d = document.querySelector('#rk814-rec .rk814-dot'); const cs = getComputedStyle(d); const bc = getComputedStyle(b);
          return { on: b.classList.contains('on'), tx: document.querySelector('#rk814-rec-tx').textContent, dotBg: cs.backgroundColor, dotBs: cs.boxShadow, anim: cs.animationName, bg: bc.backgroundColor, c: bc.color, pressed: b.getAttribute('aria-pressed') }; }""")
        pg.evaluate("() => { window.rkCctv.rec = null; }")
        pg.wait_for_timeout(700)
        rc1 = pg.evaluate("() => ({ on: document.querySelector('#rk814-rec').classList.contains('on'), tx: document.querySelector('#rk814-rec-tx').textContent, dotBg: getComputedStyle(document.querySelector('#rk814-rec .rk814-dot')).backgroundColor })")
        check('v814-4d [● 녹화] 중엔 빨간 불빛 점(#ef4444 · 깜박임) + «녹화 중» · 끄면 «녹화» 초록 점',
              rc0['on'] and rc0['tx'] == '녹화 중' and rc0['dotBg'] == 'rgb(239, 68, 68)' and '239, 68, 68' in rc0['dotBs'] and rc0['anim'] == 'rk814RecPulse' and rc0['pressed'] == 'true'
              and (not rc1['on']) and rc1['tx'] == '녹화' and rc1['dotBg'] == 'rgb(22, 163, 74)', (rc0, rc1))

        # 에러 문구 1장만
        pg.evaluate("""() => { const v = document.querySelector('#cctv-stage video, #cctv-pane1 video'); try { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (e0) {}
          const st = document.querySelector('#cctv-stage');
          st.insertAdjacentHTML('beforeend', '<div class="cctv-pane1-fallback"><div class="rk813-fb-box"><p>이 창의 실시간 영상이 지금은 어렵습니다.</p><button type="button" class="rk813-fb-again">↻ 다시 찾기</button></div></div>');
          st.insertAdjacentHTML('beforeend', '<div class="cctv-pane1-fallback"><div class="rk813-fb-box"><p>중복 안내문</p></div></div>');
          try { window.rkCctvState('1번 창 영상이 응답하지 않아 대표 화면으로 보여 드립니다 — [다시 찾기]를 눌러 주세요.'); } catch (e) {}
          try { const bl = document.querySelector('#cctv-blank'); if (bl) bl.hidden = false; } catch (e) {} }""")
        pg.wait_for_timeout(800)
        e0 = pg.evaluate("""() => { const q = s => document.querySelector(s);
          return { fbs: document.querySelectorAll('#cctv-stage .cctv-pane1-fallback').length, stHidden: q('#cctv-state').hidden, stTx: (q('#cctv-state-tx') || {}).textContent,
            blankHidden: q('#cctv-blank').hidden, fbTxt: (q('#cctv-stage .cctv-pane1-fallback p') || {}).textContent, fbBtn: !!q('#cctv-stage .rk813-fb-again') }; }""")
        check('v814-4e 메인 창 에러 안내문 딱 1장만 — 중복 폴백 박스 제거 · #cctv-state/#cctv-blank 숨김(2중 문구 0) · [다시 찾기] 버튼 유지',
              e0['fbs'] == 1 and e0['stHidden'] is True and e0['blankHidden'] is True and '어렵습니다' in (e0['fbTxt'] or '') and e0['fbBtn'], e0)
        pg.evaluate("() => { try { document.querySelectorAll('#cctv-stage .cctv-pane1-fallback').forEach(x => x.parentNode.removeChild(x)); window.rkCctvState(''); } catch (e) {} }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { const tb = document.querySelector('#rk814-cctvtools'); if (tb) tb.scrollIntoView({ block: 'center' }); }")
        pg.wait_for_timeout(350)
        pg.evaluate("""() => { const st = document.querySelector('#cctv-stage');
          st.insertAdjacentHTML('beforeend', '<div class="cctv-pane1-fallback"><div class="rk813-fb-box"><p>이 창의 실시간 영상이 지금은 어렵습니다.<br>아래 [다시 찾기]를 누르거나 2-1 목록에서 다른 CCTV를 골라 주세요.</p><button type="button" class="rk813-fb-again">↻ 다시 찾기</button></div></div>');
          try { window.rkCctvState('1번 창 영상이 응답하지 않아 대표 화면으로 보여 드립니다 — [다시 찾기]를 눌러 주세요.'); } catch (e) {} }""")
        pg.wait_for_timeout(400)
        pg.screenshot(path=SHOT4)
        check('v814 캡처 04 저장: 04_CCTV_하단1줄도구바_에러단일_412x900.png', os.path.getsize(SHOT4) > 15000, os.path.getsize(SHOT4))
        pg.evaluate("() => { try { document.querySelectorAll('#cctv-stage .cctv-pane1-fallback').forEach(x => x.parentNode.removeChild(x)); window.rkCctvState(''); } catch (e) {} }")
        pg.wait_for_timeout(300)

        # 개별 화면 톡 터치 → 100% 전체화면 확대
        pre_fs = pg.evaluate("""() => { const t = document.querySelector('#cctv-room .rkc-rt[data-k="0"]'); const r = t.getBoundingClientRect();
          const nm = t.querySelector('.rkc-rt-nm');
          return { w: Math.round(r.width), h: Math.round(r.height), nm: nm ? nm.textContent : '', fs: nm ? getComputedStyle(nm).fontSize : null, live: t.classList.contains('is-live') }; }""")
        pg.tap('#cctv-room .rkc-rt[data-k="0"]')
        pg.wait_for_timeout(550)
        fs0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const ov = q('#rk814-tilefs'); const t = q('#cctv-room .rkc-rt.rk814-in-fs');
          if (!ov || ov.hidden || !t) return { open: false, ovExists: !!ov };
          const r = t.getBoundingClientRect(); const nm = t.querySelector('.rkc-rt-nm'); const cs = getComputedStyle(t);
          return { open: true, k: t.getAttribute('data-k'), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), rt: Math.round(r.right), tp: Math.round(r.top), bt: Math.round(r.bottom),
            iw: innerWidth, ih: innerHeight, nm: nm ? nm.textContent : '', fs: nm ? getComputedStyle(nm).fontSize : null, tf: cs.transform, pos: cs.position,
            info: window.__rkCctvTileFs || null, path: window.__talkNavPath, ext: window.__talk.extState ? window.__talk.extState() : null, bar: (q('#rk814-tfs-nm') || {}).textContent || '',
            inRoom: !!t.closest('#cctv-room'), live: t.classList.contains('is-live'), xDot: (() => { const x = q('#rk814-tfs-x'); const a = x ? getComputedStyle(x, '::after') : null; return a ? a.backgroundColor : null; })() }; }""")
        ratio_ok = fs0.get('open') and abs((fs0['w'] / fs0['h']) - 16.0 / 9.0) < 0.08
        check('v814-4f 개별 화면 톡 → 100% 전체화면 확대(16:9 비율 유지 · 같은 타일 DOM 그대로 scale) · 화면 폭 ≥ 96% · 글씨 크기·LIVE·번호 구성 그대로 · 히스토리 x:cctv-tile-fs 추가 · [✕] 빨강 점',
              fs0.get('open') and fs0['k'] == '0' and fs0['w'] >= fs0['iw'] * 0.96 and fs0['l'] >= -1 and fs0['rt'] <= fs0['iw'] + 1 and fs0['tp'] >= 0 and fs0['bt'] <= fs0['ih'] + 1
              and ratio_ok and fs0['fs'] == pre_fs['fs'] and fs0['nm'] == pre_fs['nm'] and fs0['inRoom'] and fs0['pos'] == 'fixed'
              and any('cctv-tile-fs' in x for x in (fs0['path'] or [])) and any(x == 'cctv-tile-fs' for x in (fs0['ext'] or [])) and fs0['xDot'] == 'rgb(239, 68, 68)', (pre_fs, fs0))
        pg.screenshot(path=SHOT5)
        check('v814 캡처 05 저장: 05_CCTV_개별전체확대_구성유지_412x900.png', os.path.getsize(SHOT5) > 15000, os.path.getsize(SHOT5))
        back(pg)
        fs1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const t = q('#cctv-room .rkc-rt[data-k="0"]'); const r = t ? t.getBoundingClientRect() : null;
          return { ovHidden: q('#rk814-tilefs') ? q('#rk814-tilefs').hidden : null, inFs: !!q('.rkc-rt.rk814-in-fs'), inRoom: !!(t && t.closest('#cctv-room')),
            k: t ? t.getAttribute('data-k') : null, w: r ? Math.round(r.width) : 0, path: window.__talkNavPath, ext: window.__talk.extState ? window.__talk.extState() : null, sheetHidden: q('#cctv-sheet').hidden }; }""")
        check('v814-4g 뒤로가기 1번 → 원래 4+1 자리로 역순 복귀(오버레이 닫힘 · 타일 원위치 · 경로 정리 · CCTV 시트 유지)',
              fs1['ovHidden'] is True and fs1['inFs'] is False and fs1['inRoom'] and fs1['k'] == '0' and fs1['w'] < fs0['w'] * 0.7
              and not any('cctv-tile-fs' in x for x in (fs1['path'] or [])) and fs1['ext'] == ['cctv-sheet'] and fs1['sheetHidden'] is False, fs1)
        # 다시 열고 ✕ 닫기
        pg.tap('#cctv-room .rkc-rt[data-k="2"]')
        pg.wait_for_timeout(500)
        fs2 = pg.evaluate("() => ({ open: !document.querySelector('#rk814-tilefs').hidden, k: (document.querySelector('.rkc-rt.rk814-in-fs') || {}).getAttribute ? document.querySelector('.rkc-rt.rk814-in-fs').getAttribute('data-k') : null, path: window.__talkNavPath })")
        pg.click('#rk814-tfs-x')
        pg.wait_for_timeout(600)
        fs3 = pg.evaluate("() => ({ ovHidden: document.querySelector('#rk814-tilefs').hidden, inFs: !!document.querySelector('.rkc-rt.rk814-in-fs'), path: window.__talkNavPath, ext: window.__talk.extState ? window.__talk.extState() : null })")
        check('v814-4h 다른 타일(3번) 톡 → 확대 · [✕] 톡 → 원위치 복귀 + 히스토리 레이어 정리',
              fs2['open'] and fs2['k'] == '2' and any('cctv-tile-fs' in x for x in (fs2['path'] or []))
              and fs3['ovHidden'] is True and fs3['inFs'] is False and fs3['path'] == ['x:cctv-sheet'] and fs3['ext'] == ['cctv-sheet'], (fs2, fs3))

        # ＋ 화면 추가 → 6칸
        pg.click('#rk814-add')
        pg.wait_for_timeout(900)
        ad0 = pg.evaluate("""() => { const g = document.querySelector('#cctv-room'); const cells = g.querySelectorAll('.rkc-rt'); const r = g.getBoundingClientRect();
          const st = window.__rkRoom814add || null; const rowTops = Array.from(cells).map(c => Math.round(c.getBoundingClientRect().top));
          return { n: cells.length, wall: g.getAttribute('data-wall'), h: Math.round(r.height), add: st, rows: Array.from(new Set(rowTops)).length, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        pg.click('#rk814-add')
        pg.wait_for_timeout(600)
        ad1 = pg.evaluate("() => ({ n: document.querySelectorAll('#cctv-room .rkc-rt').length, toast: (window.__talkToastLast || '') })")
        check('v814-4i [＋ 화면 추가] → 4+1(4칸)에서 6칸(2×3 · data-wall=6 · 3줄)으로 확대 · 한 번 더 누르면 최대 6칸 안내',
              ad0['n'] == 6 and ad0['wall'] == '6' and ad0['add'] and ad0['add']['n'] == 6 and ad0['rows'] == 3 and ad0['sw'] <= ad0['iw'] + 1
              and ad1['n'] == 6 and '6칸' in ad1['toast'], (ad0, ad1))
        pg.evaluate("() => { try { window.rkRoomSet(true); } catch (e) {} }")
        pg.wait_for_timeout(800)
        ad2 = pg.evaluate("() => ({ n: document.querySelectorAll('#cctv-room .rkc-rt').length, wall: document.querySelector('#cctv-room').getAttribute('data-wall') })")
        check('v814-4j 4+1 기본(4칸) 복귀 확인', ad2['n'] == 4 and ad2['wall'] == '4', ad2)

        back(pg)
        pg.wait_for_timeout(700)
        sh2 = pg.evaluate("() => ({ sheetHidden: document.querySelector('#cctv-sheet').hidden, view: window.__talk.state.view, path: window.__talkNavPath, depth: window.__talkNavDepth })")
        check('v814-4k CCTV 뒤로가기 → 시트 닫힘 · 홈 · 앱 유지', sh2['sheetHidden'] is True and sh2['view'] == 'home' and sh2['depth'] == 0, sh2)

        # ══════════════════════ ⑥ 생활편의 LIFO 뒤로가기 ══════════════════════
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkLifeOpen', '생활편의')")
        wait_for(pg, "() => !!(document.querySelector('#rkl') && !document.querySelector('#rkl').hidden && document.querySelectorAll('#rkl .rklh-fcard').length >= 7)", 12000)
        pg.wait_for_timeout(450)
        l0 = pg.evaluate("""() => ({ open: !document.querySelector('#rkl').hidden, cards: document.querySelectorAll('#rkl .rklh-fcard').length, ttl: (document.querySelector('#rklh-ttl') || {}).textContent,
          tab: (document.querySelector('.rklh-tab.on') || {}).textContent, path: window.__talkNavPath, depth: window.__talkNavDepth, view: window.__talk.state.view })""")
        pg.click('#rkl .rklh-fcard[data-k="proof"]')
        pg.wait_for_timeout(600)
        l1 = pg.evaluate("""() => ({ open: !document.querySelector('#rkl').hidden, ttl: (document.querySelector('#rklh-ttl') || {}).textContent, hasSave: !!document.querySelector('#lf-proof-save'),
          guide: (document.querySelector('#rkl .rklh-note') || {}).textContent.slice(0, 40), path: window.__talkNavPath, depth: window.__talkNavDepth })""")
        check('v814-5a 생활편의 열기 → 허브 레이어 1겹(역순 스택) · 접촉사고 5초 증빙 열기(하위 도구 1겹 추가)',
              l0['open'] and l0['cards'] == 7 and '생활편의' in (l0['ttl'] or '') and l1['open'] and '접촉사고 5초 증빙' in (l1['ttl'] or '') and l1['hasSave']
              and any('rkl-hub' in x for x in (l0['path'] or [])) and len(l1['path']) == 2 and any('rkl-feat' in x for x in l1['path']), (l0, l1))
        back(pg, 700)
        l2 = pg.evaluate("""() => ({ open: !document.querySelector('#rkl').hidden, ttl: (document.querySelector('#rklh-ttl') || {}).textContent, cards: document.querySelectorAll('#rkl .rklh-fcard').length,
          lst: !!document.querySelector('#rkl .rklh-cards'), path: window.__talkNavPath, depth: window.__talkNavDepth, view: window.__talk.state.view })""")
        check('v814-5b 뒤로가기 1번(접촉사고 5초 증빙) → 하위 도구만 닫고 생활편의 목록 유지(7카드 · 목록 제목 · 스택 1겹)',
              l2['open'] and '생활편의' in (l2['ttl'] or '') and l2['cards'] == 7 and l2['lst'] and l2['depth'] == 1 and any('rkl-hub' in x for x in (l2['path'] or [])) and l2['view'] == 'home', l2)
        back(pg, 700)
        l3 = pg.evaluate("() => ({ open: !document.querySelector('#rkl').hidden, path: window.__talkNavPath, depth: window.__talkNavDepth, view: window.__talk.state.view, alive: !!window.__talk })")
        check('v814-5c 뒤로가기 2번(생활편의 목록) → 생활편의만 닫고 직전 화면(홈) 유지 · 스택 0 · 앱 유지',
              l3['open'] is False and l3['depth'] == 0 and l3['path'] == [] and l3['view'] == 'home' and l3['alive'], l3)

        # 탭 전환 + 하위 도구 역순
        pg.evaluate("() => window.__talk.openDirectAction('fn:rkLifeOpen', '생활편의')")
        wait_for(pg, "() => !document.querySelector('#rkl').hidden", 5000)
        pg.wait_for_timeout(350)
        pg.click('#rklh-tab-home'); pg.wait_for_timeout(350)
        t_1 = pg.evaluate("""() => ({ tab: (document.querySelector('.rklh-tab.on') || {}).getAttribute('data-tab'), cards: Array.from(document.querySelectorAll('#rkl .rklh-fcard')).map(c => c.getAttribute('data-k')), path: window.__talkNavPath, depth: window.__talkNavDepth })""")
        pg.click('#rkl .rklh-fcard'); pg.wait_for_timeout(500)
        t_2 = pg.evaluate("() => ({ ttl: (document.querySelector('#rklh-ttl') || {}).textContent, path: window.__talkNavPath, depth: window.__talkNavDepth })")
        back(pg, 700)
        t_3 = pg.evaluate("() => ({ open: !document.querySelector('#rkl').hidden, tab: (document.querySelector('.rklh-tab.on') || {}).getAttribute('data-tab'), cards: document.querySelectorAll('#rkl .rklh-fcard').length, depth: window.__talkNavDepth })")
        back(pg, 700)
        t_4 = pg.evaluate("() => ({ open: !document.querySelector('#rkl').hidden, tab: (document.querySelector('.rklh-tab.on') || {}).getAttribute('data-tab'), depth: window.__talkNavDepth, path: window.__talkNavPath })")
        back(pg, 700)
        t_5 = pg.evaluate("() => ({ open: !document.querySelector('#rkl').hidden, depth: window.__talkNavDepth, path: window.__talkNavPath })")
        check('v814-5d 탭 전환(주부·생활)도 스택 1겹 → 하위 도구 열기 → 뒤로: 도구 닫고 «주부·생활» 탭 목록 유지 → 뒤로: «운전·차량» 탭 복귀 → 뒤로: 생활편의 닫힘',
              t_1['tab'] == 'home' and 'proof' not in t_1['cards'] and t_1['depth'] == 2 and t_2['depth'] == 3 and '접촉사고' not in (t_2['ttl'] or '')
              and t_3['open'] and t_3['tab'] == 'home' and t_3['cards'] == 7 and t_3['depth'] == 2
              and t_4['open'] and t_4['tab'] == 'drive' and t_4['depth'] == 1 and t_5['open'] is False and t_5['depth'] == 0, (t_1, t_2, t_3, t_4, t_5))

        # ══════════════════════ 멀티 모니터 고무줄 높이 변경 = 가로 100% 유지 ══════════════════════
        pg.evaluate("() => window.__talk.openMulti(3, ['route', 'cctv', 'life'])")
        pg.wait_for_timeout(750)
        m0 = pg.evaluate("""() => { const v = document.querySelector('.tr-app-views > .tr-view[data-view="multi"]'); const g = document.querySelector('#mmGrid'); const cs = getComputedStyle(v);
          const vr = v.getBoundingClientRect(), gr = g.getBoundingClientRect(), ar = document.querySelector('#appPane').getBoundingClientRect();
          return { vw: Math.round(vr.width), gw: Math.round(gr.width), aw: Math.round(ar.width), iw: innerWidth, tf: cs.transform, shrink: document.querySelector('#talkRoot').classList.contains('tr-film-shrink'), h: Math.round(vr.height) }; }""")
        pg.evaluate("""() => { const ap = document.querySelector('#appPane'); window.__talk.state.pin = true; document.querySelector('#talkRoot').setAttribute('data-pin', '1');
          ap.style.height = '150px'; window.__talk.filmApply(); }""")
        pg.wait_for_timeout(300)
        m1 = pg.evaluate("""() => { const v = document.querySelector('.tr-app-views > .tr-view[data-view="multi"]'); const g = document.querySelector('#mmGrid'); const cs = getComputedStyle(v);
          const vr = v.getBoundingClientRect(), gr = g.getBoundingClientRect(), ar = document.querySelector('#appPane').getBoundingClientRect();
          return { vw: Math.round(vr.width), gw: Math.round(gr.width), aw: Math.round(ar.width), iw: innerWidth, tf: cs.transform, shrink: document.querySelector('#talkRoot').classList.contains('tr-film-shrink'),
            h: Math.round(vr.height), film: window.__talkFilm, fit: window.__talkMultiFit || null }; }""")
        pg.evaluate("""() => { const ap = document.querySelector('#appPane'); ap.style.height = '34%'; window.__talk.filmApply(); }""")
        pg.wait_for_timeout(300)
        m2 = pg.evaluate("""() => { const v = document.querySelector('.tr-app-views > .tr-view[data-view="multi"]'); const cs = getComputedStyle(v); const vr = v.getBoundingClientRect(), ar = document.querySelector('#appPane').getBoundingClientRect();
          return { vw: Math.round(vr.width), aw: Math.round(ar.width), tf: cs.transform, shrink: document.querySelector('#talkRoot').classList.contains('tr-film-shrink'), h: Math.round(vr.height) }; }""")
        check('v814-6a (steering) 멀티 모니터 고무줄 높이 변경(150px·34%): scale 축소 0(transform none · tr-film-shrink 0) · 가로가 컨테이너 폭 ≥96% 꽉 채움 · 높이만 변화 · map invalidateSize 반영',
              m0['vw'] >= m0['aw'] * 0.96 and m0['tf'] == 'none' and m1['vw'] >= m1['aw'] * 0.96 and m1['tf'] == 'none' and (not m1['shrink'])
              and m1['gw'] >= m1['aw'] * 0.96 and m1['h'] != m0['h'] and m1['film'] and m1['film'].get('multi') is True and m1['fit'] is not None
              and m2['vw'] >= m2['aw'] * 0.96 and m2['tf'] == 'none' and (not m2['shrink']), (m0, m1, m2))
        pg.evaluate("() => { const ap = document.querySelector('#appPane'); ap.style.height = ''; window.__talk.state.pin = false; document.querySelector('#talkRoot').setAttribute('data-pin', '0'); window.__talk.filmApply(); }")
        pg.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg.wait_for_timeout(400)

        o412 = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })")
        check('v814-A9 412×900 가로 넘침 0', o412['sw'] <= o412['iw'] + 1, o412)
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('B360:' + str(e)[:240]))
        pg3.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg3.wait_for_timeout(2300)
        pg3.evaluate("() => window.__talk.toggleChatTrans(true)")
        pg3.wait_for_timeout(300)
        pg3.focus('#textInput')
        pg3.wait_for_timeout(350)
        q0 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const kb = q('#glassKb'); const kr = kb ? kb.getBoundingClientRect() : null;
          const keys = Array.from((kb || document).querySelectorAll('.tr-gkb-k')); const r0 = keys[0] ? keys[0].getBoundingClientRect() : null;
          return { kb: kb && !kb.hidden, l: kr ? Math.round(kr.left) : 0, r: kr ? Math.round(kr.right) : 0, iw: innerWidth, kw: r0 ? Math.round(r0.width) : 0,
            sw: document.documentElement.scrollWidth, keyCount: keys.length }; }""")
        check('v814-360a 360×780 유리 자판(천지인) 화면 안 꽉 차게 · 키 최소폭 ≥ 72px · 가로 넘침 0',
              q0['kb'] and q0['l'] >= 0 and q0['r'] <= q0['iw'] and q0['kw'] >= 72 and q0['sw'] <= q0['iw'] + 1 and q0['keyCount'] >= 15, q0)
        pg3.click('#gkbClose'); pg3.wait_for_timeout(200)
        pg3.evaluate("() => window.__talk.toggleChatTrans(false)"); pg3.wait_for_timeout(250)
        pg3.evaluate("() => window.__talk.openDocSet('consent')")
        pg3.wait_for_timeout(900)
        q1 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const g = q('#cs-rec-guide'); const b = q('#cs-rec-btn'); const tab = q('.ds-tab.on'); const tb = tab ? getComputedStyle(tab, '::before') : null;
          return { guide: g ? g.textContent.trim() : '', gw: g ? Math.round(g.getBoundingClientRect().width) : 0, gsw: g ? g.scrollWidth : 0, gcw: g ? g.clientWidth : 0,
            btn: b ? Math.round(b.getBoundingClientRect().width) : 0, dot: tb ? tb.width : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814-360b 360×780 구난동의서: 가이드 1줄 잘림/넘침 0 · 녹음 버튼 폭 꽉 · 3탭 빨강 ● 점 · 가로 넘침 0',
              q1['guide'] == '차량번호 · 협의비용(합의 금액) · 목적지를 함께 말씀해 주세요' and q1['gsw'] <= q1['gcw'] + 1 and q1['btn'] >= 300 and q1['dot'] == '6px' and q1['sw'] <= q1['iw'] + 1, q1)
        pg3.evaluate("() => window.__talk.openView('route', { raw: '' })")
        pg3.wait_for_timeout(450)
        for q_ in ['매송에서 천안까지', '매송에서 팔탄까지', '매송에서 향남까지']:
            pg3.evaluate("(q) => window.__talk.runRouteFromText(q)", q_)
            wait_for(pg3, "() => document.querySelectorAll('#routeSum .rs-chip').length >= 1 && !document.querySelector('#routeMap .tr-map-msg')", 8000)
            pg3.wait_for_timeout(550)
        q2 = pg3.evaluate("""() => { const sum = document.querySelector('#routeSum'); const sr = sum.getBoundingClientRect();
          const chips = Array.from(sum.querySelectorAll('.rs-chip')).map(c => { const r = c.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; });
          return { n: chips.length, sl: Math.round(sr.left), sr: Math.round(sr.right), chips, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814-360c 360×780 경로 요약 탭 3건: 칩·[요금표] 모두 박스 안 · 가로 넘침 0',
              q2['n'] == 3 and all(c['l'] >= q2['sl'] - 1 and c['r'] <= q2['sr'] + 1 for c in q2['chips']) and q2['sw'] <= q2['iw'] + 1, q2)
        pg3.evaluate("() => window.__talk.openView('home', { raw: '' })")
        pg3.wait_for_timeout(350)
        pg3.evaluate("() => window.__talk.openDirectAction('gate:cctvroom', '4+1 실시간 CCTV')")
        wait_for(pg3, "() => !!document.querySelector('#cctv-map.leaflet-container') && !document.querySelector('#cctv-sheet').hidden", 14000)
        wait_for(pg3, "() => document.querySelectorAll('#cctv-room .rkc-rt.is-live').length >= 4", 12000)
        pg3.wait_for_timeout(600)
        q3 = pg3.evaluate("""() => { const tb = document.querySelector('#rk814-cctvtools'); if (!tb) return { missing: true }; const r = tb.getBoundingClientRect();
          const btns = Array.from(tb.querySelectorAll('.rk814-tbtn')); const tops = Array.from(new Set(btns.map(b => Math.round(b.getBoundingClientRect().top))));
          const over = btns.filter(b => b.scrollWidth > b.clientWidth + 1).length;
          return { w: Math.round(r.width), l: Math.round(r.left), rt: Math.round(r.right), iw: innerWidth, tops: tops.length, over, n: btns.length, sw: document.documentElement.scrollWidth }; }""")
        check('v814-360d 360×780 CCTV 1줄 도구 바: 4버튼 한 줄 · 글씨 잘림 0 · 가로 넘침 0',
              (not q3.get('missing')) and q3['l'] >= 0 and q3['rt'] <= q3['iw'] and q3['tops'] == 1 and q3['over'] == 0 and q3['n'] == 4 and q3['sw'] <= q3['iw'] + 1, q3)
        ctx3.close()

        check('v814-9 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

        # ══════════════════════ E. LIVE CDN sha256 ══════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'sw.js', 'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js',
                     'assets/rk-room-v773.js', 'assets/rk-life-v731.js', 'assets/rk-life-v731.css', 'assets/boot/m56854.js', 'index.html',
                     'assets/boot/h/cctv-sheet.html', 'assets/rekki-avatar-blue-v802s4.webp']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · sw.js · rk-cctv-v813 · rk-room-v773 · rk-life-v731 · m56854 · index.html · cctv-sheet',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
