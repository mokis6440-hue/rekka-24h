# -*- coding: utf-8 -*-
"""v814b 검증 — 24시 고객 앱(talk.html) 감성·실용 마감 패치 (실서버/로컬 공용)
  ① 레키 아바타 반응 팝아웃: 듣는 중·생각 중·말하는 중 원 밖 15%(translateY(-3px) scale(1.16) ·
     시안 링 글로우) → 완료 시 개집 들어가듯 탄성 복귀(cubic-bezier(0.34, 1.56, 0.64, 1)) · 이퀄라이저 파장 유지
  ② 반투명 유리 자판 타자음: 키 pointerdown → 기존 keyClickSound(중복 0) · [🔊/🔇] 토글 · 야간 22~07 자동 무음
  ③ AR 안경식 사진 판독 1화면 집중 뷰(#photoAr): 원본 풀 화면(contain · 잘림 0) · 우측 상단 반투명 분석 자막
     (판독 시각 YYYY.MM.DD HH:MM + 순수 분석 글 · 주간 화이트 / 야간 18~06 아이스 블루 · color .2s ease) ·
     하단 [📷 한 장 더 찍기][저장][공유][✕ 닫기] · 저장/공유 = Canvas 합성 1장 · 뒤로가기 1번 자막만 → 2번 닫고 홈 ·
     사진 라벨 하단 줄 잘림 / 사진 카드 우측 잘림 0
  ④ 레키 60초 영상 풀 화면 cover(object-position center 52%) + 우측 벽 밀착 초슬림 27px 통합 막대
     세로 볼륨 게이지(│) 실제 터치·드래그 0~100% · 시안/파랑 불빛 게이지 · 🔊 음소거 0%/복원
  ⑤ 반투명 배경 밝기 연동 글씨색(data-bg-lum · 8×8 샘플 + 뷰/시간대 폴백 · 1.2초 간격 · color .2s ease)
     + (steering) 투명 ON 홈은 컴팩트 부채꼴 유지(뷰가 열렸을 때만 100%) · 3/20 푸터·카드 글씨 겹침 0 ·
       유리 자판 아래 부채꼴 카드 가독성 보강
  사용: python3 verify_v814b.py          (로컬)
        LIVE=1 python3 verify_v814b.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, base64, tempfile, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw
from PIL import Image, ImageStat, ImageChops

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814b'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8889
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=814c&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=814c&dev=4984&now=1' % PORT

SHOT1 = SHOTS + '/01_레키_반응팝아웃_vs_복귀_412x900.png'
SHOT2 = SHOTS + '/02_AR사진판독_우측상단반투명자막_말풍선X_412x900.png'
SHOT3 = SHOTS + '/03_AR사진판독_뒤로가기1번_원본만남음_412x900.png'
SHOT4 = SHOTS + '/04_레키60초영상_풀화면_초슬림우측막대_412x900.png'
SHOT5 = SHOTS + '/05_투명ON_밝은배경_자동어두운글씨_412x900.png'

VISION = {'category': 'vehicle', 'plateNumber': '87노3018', 'carType': '5톤 윙', 'workType': '견인', 'undercar': True, 'summary': '하체 액슬 파손'}
MED_VISION = {'category': 'general', 'name': '타이레놀정', 'kind': '의약품', 'summary': '해열진통제 · 복용 전 약사 확인'}

fails = []

def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:600]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕하세요', 'holdVision': False, 'heldVision': None, 'visionRes': dict(VISION), 'aiResp': None, 'intentResp': None, 'logs': [], 'reqs': [], 'ytq': [], 'cctvUrls': [], 'cctvPins2': False}
    def h(route):
        u = route.request.url
        if '/api/vision' in u:
            if st.get('holdVision'):
                st['heldVision'] = route; return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': st['visionRes']}, ensure_ascii=False)); return
        if '/api/tts' in u:
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base.PNG1); return
        if '/api/cctv' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': []}, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def release_vision(result=None):
        r = st.get('heldVision')
        st['heldVision'] = None; st['holdVision'] = False
        if r:
            try:
                r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': result or st['visionRes']}, ensure_ascii=False))
            except Exception as ex:
                print('release_vision err', ex)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul', accept_downloads=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**',
                    'https://router.project-osrm.org/**', 'https://nominatim.openstreetmap.org/**']:
            ctx.route(pat, h)
        try:
            ctx.route('**/index.html?app=1*', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html><meta charset=utf-8><body>mock-app</body>'))
        except Exception:
            pass
        ctx.add_init_script(base.INIT_JS)
        return ctx

    def goto(pg):
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)

    def back(pg, wait=800):
        pg.evaluate("() => history.back()")
        pg.wait_for_timeout(wait)

    def nav(pg):
        return pg.evaluate("() => ({ view: window.__talk.state.view, depth: window.__talkNavDepth, path: window.__talkNavPath, alive: !!window.__talk })")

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
          const camJs = (document.querySelector('script[src*="rk-talk-cam-v803.js"]') || {}).src || '';
          const camCss = (document.querySelector('link[href*="rk-talk-cam-v803.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v814c'"),
            core: sw.includes("'./talk.html?v=814c'") && sw.includes("'./assets/talk-mode.css?v=814c'") && sw.includes("'./assets/talk-mode.js?v=814c'")
              && sw.includes("'./assets/rk-talk-cam-v803.css?v=814c'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=814c'"),
            note: sw.indexOf('v814c — ') >= 0 }; }""")
        check('v814b-0 버전 태그: talk.html·talk-mode.css/js?v=814c · rk-talk-cam-v803.css/js?v=814c · sw CACHE rekka-24h-v814c + CORE + 주석',
              'talk-mode.js?v=814c' in v0['js'] and 'talk-mode.css?v=814c' in v0['css']
              and 'rk-talk-cam-v803.js?v=814c' in v0['camJs'] and 'rk-talk-cam-v803.css?v=814c' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'], v0)

        sl0 = pg.evaluate("""() => { const e = document.getElementById('rkIntroSlogan'); const g = window.__talkGreeting || {}; const gi = document.getElementById('rkIntro');
          return { tx: e ? e.textContent.trim() : '', aria: gi ? gi.getAttribute('aria-label') : '', greet: g.lines || [], idx: (g.lines || []).indexOf('미래를 보다, 현실을 산다. 편리함을 내 손에.') }; }""")
        check('v814b-0b (steering) 공식 슬로건 통일: 2초 인트로 "미래를 보다, 현실을 산다. 편리함을 내 손에." 정확히 표시(aria 포함) · 순환 첫인사 문구에도 같은 슬로건 포함',
              sl0['tx'] == '미래를 보다, 현실을 산다. 편리함을 내 손에.' and '미래를 보다, 현실을 산다. 편리함을 내 손에.' in (sl0['aria'] or '')
              and sl0['idx'] >= 0, sl0)

        # ══════════════════════ ① 레키 아바타 반응 팝아웃 ══════════════════════
        rk_js = """() => { const b = document.getElementById('rekkiBadge'); const cs = getComputedStyle(b); const cp = document.getElementById('chatPane');
          const r = b.getBoundingClientRect(); const eq = document.querySelector('#bubEq') || document.getElementById('eq');
          return { state: b.getAttribute('data-state'), tr: cs.transform, ov: cs.overflow, sh: cs.boxShadow, tran: cs.transition,
            cls: cp.className, chatOv: getComputedStyle(cp).overflow, eqBars: eq ? eq.querySelectorAll('i').length : 0,
            rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } }; }"""
        pg.evaluate("() => { window.__talk.state.rec = false; window.__talk.state.thinking = false; window.__talk.state.speaking = false; document.getElementById('chatPane').classList.remove('is-rec','is-thinking','is-speaking'); window.__talk.updateRekki(); window.__talk.syncBlueChar(); }")
        pg.wait_for_timeout(600)
        a0 = pg.evaluate(rk_js)
        check('v814b-1a 평소(대기): 원형 프레임 안에 깔끔히 수납(overflow hidden · transform scale 1 · translateY 0) · 이퀄라이저 파장 유지(14줄기)',
              a0['state'] == 'idle' and a0['ov'] == 'hidden' and a0['tr'] in ('matrix(1, 0, 0, 1, 0, 0)', 'none') and a0['eqBars'] >= 14, a0)
        pg.evaluate("() => { const t = window.__talk; t.state.rec = true; document.getElementById('chatPane').classList.add('is-rec'); t.updateRekki(); t.syncBlueChar(); }")
        pg.wait_for_timeout(700)
        a1 = pg.evaluate(rk_js)
        check('v814b-1b 듣는 중(listen): overflow visible · translateY(-3px) scale(1.16) · 시안 링 글로우 · 탄성 cubic-bezier(0.34, 1.56, 0.64, 1)',
              a1['state'] == 'listen' and a1['ov'] == 'visible' and a1['tr'].startswith('matrix(1.16, 0, 0, 1.16, 0, -3)')
              and '125, 211, 252' in a1['sh'] and '56, 189, 248' in a1['sh'] and 'cubic-bezier(0.34, 1.56, 0.64, 1)' in a1['tran']
              and a1['chatOv'] == 'visible' and a1['rect']['w'] >= 48, a1)
        pg.screenshot(path=SHOTS + '/_tmp_01_react.png')
        pg.evaluate("() => { const t = window.__talk; t.state.rec = false; t.state.thinking = true; document.getElementById('chatPane').classList.remove('is-rec'); t.updateRekki(); t.syncBlueChar(); }")
        pg.wait_for_timeout(650)
        a2 = pg.evaluate(rk_js)
        check('v814b-1c 생각하는 중(think): is-thinking · data-state think · 같은 팝아웃(scale 1.16 · -3px) · 시안 글로우',
              a2['state'] == 'think' and 'is-thinking' in a2['cls'] and a2['tr'].startswith('matrix(1.16, 0, 0, 1.16, 0, -3)')
              and a2['ov'] == 'visible' and '56, 189, 248' in a2['sh'], a2)
        pg.evaluate("() => { const t = window.__talk; t.state.thinking = false; t.state.speaking = true; document.getElementById('chatPane').classList.add('is-speaking'); t.updateRekki(); t.syncBlueChar(); }")
        pg.wait_for_timeout(650)
        a3 = pg.evaluate(rk_js)
        check('v814b-1d 말하는 중(speak): 데이터 상태 speak · 팝아웃 유지(큰 손바닥 144px 에서도 translateY(-3px) scale(1.16)) · 시안 링 글로우',
              a3['state'] == 'speak' and a3['tr'].startswith('matrix(1.16, 0, 0, 1.16, 0, -3)') and a3['ov'] == 'visible'
              and a3['rect']['w'] >= 160 and '56, 189, 248' in a3['sh'], a3)
        pg.evaluate("() => { const t = window.__talk; t.state.speaking = false; document.getElementById('chatPane').classList.remove('is-speaking'); t.updateRekki(); t.syncBlueChar(); }")
        pg.wait_for_timeout(850)
        a4 = pg.evaluate(rk_js)
        check('v814b-1e 완료 → 개집 들어가듯 쏙 복귀: overflow hidden · transform scale 1 · translateY 0 · 기본 그림자 복귀 · 이퀄라이저 유지',
              a4['state'] == 'idle' and a4['ov'] == 'hidden' and a4['tr'] in ('matrix(1, 0, 0, 1, 0, 0)', 'none')
              and a4['eqBars'] >= 14 and 'cubic-bezier(0.34, 1.56, 0.64, 1)' in a4['tran'], a4)
        pg.screenshot(path=SHOTS + '/_tmp_01_back.png')
        try:
            i1 = Image.open(SHOTS + '/_tmp_01_react.png').convert('RGB').resize((412, 900))
            i2 = Image.open(SHOTS + '/_tmp_01_back.png').convert('RGB').resize((412, 900))
            comp = Image.new('RGB', (824, 900), (255, 255, 255)); comp.paste(i1, (0, 0)); comp.paste(i2, (412, 0)); comp.save(SHOT1)
        except Exception as ex:
            print('stitch01 err', ex)
        check('v814b 캡처 01 저장: 01_레키_반응팝아웃_vs_복귀_412x900.png', os.path.getsize(SHOT1) > 15000, os.path.getsize(SHOT1) if os.path.exists(SHOT1) else 0)

        # ══════════════════════ ② 유리 자판 타자음 ══════════════════════
        pg.evaluate("() => { window.__talk.toggleChatTrans(true); }")
        pg.wait_for_timeout(500)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} }")
        # (steering) 투명 ON → 입력칸 실제 탭 → 유리 자판(천지인) 즉시 표시
        hit0 = pg.evaluate("""() => { const inp = document.querySelector('#textInput'); const r = inp.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { hit: el ? (el.id || el.className || el.tagName) : 'none', isInput: !!(el && el.closest && el.closest('#textInput')), r: { t: Math.round(r.top), b: Math.round(r.bottom) } }; }""")
        pg.click('#textInput')
        pg.wait_for_timeout(450)
        tap0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const kb = q('#glassKb'); const root = q('#talkRoot'); const keys = kb ? Array.from(kb.querySelectorAll('.tr-gkb-k')).map(k => k.textContent.trim()) : [];
          return { on: root.classList.contains('gkb-open'), kbHidden: kb ? kb.hidden : null, kb: !!kb, layout: (window.__talkGkb || {}).layout,
            tabOn: kb && kb.querySelector('.tr-gkb-tab.on') ? kb.querySelector('.tr-gkb-tab.on').textContent : '', texts: keys,
            tapOpens: window.__talkGkbTapOpens || 0, inputmode: q('#textInput').getAttribute('inputmode'), active: document.activeElement === q('#textInput'), sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        need_keys0 = ['ㅣ', 'ㆍ', 'ㅡ', 'ㄱㅋ', 'ㄴㄹ', 'ㄷㅌ', 'ㅂㅍ', 'ㅅㅎ', 'ㅈㅊ', 'ㅇㅁ']
        check('v814b-2-tap (steering) 투명 ON → 입력칸 실제 탭(pg.click) → 유리 자판(천지인 기본) 화면 즉시 표시 · ㅣㆍㅡ·자음 키 모두 보임 · inputmode=none · 입력칸 위 가림 요소 0',
              hit0['isInput'] and tap0['kb'] and tap0['kbHidden'] is False and tap0['on'] is True and tap0['layout'] == 'cheonji' and tap0['tabOn'] == '천지인'
              and all(x in tap0['texts'] for x in need_keys0) and tap0['inputmode'] == 'none' and tap0['tapOpens'] >= 1 and tap0['sw'] <= tap0['iw'] + 1, (hit0, tap0))
        pg.click('#gkbClose'); pg.wait_for_timeout(220)
        pg.click('#textInput'); pg.wait_for_timeout(400)
        tap1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const kb = q('#glassKb'); const root = q('#talkRoot');
          return { on: root.classList.contains('gkb-open'), kbHidden: kb ? kb.hidden : null, tabOn: kb && kb.querySelector('.tr-gkb-tab.on') ? kb.querySelector('.tr-gkb-tab.on').textContent : '', tapOpens: window.__talkGkbTapOpens || 0, active: document.activeElement === q('#textInput') }; }""")
        check('v814b-2-tap2 유리 자판 [✕] 닫기 뒤 입력칸을 다시 탭해도(포커스 이벤트 없이 pointerdown/click) 유리 자판 천지인 재오픈',
              tap1['on'] is True and tap1['kbHidden'] is False and tap1['tabOn'] == '천지인' and tap1['tapOpens'] >= 2, tap1)
        dup = pg.evaluate("""() => { const inp = document.querySelector('#textInput'); const caret = document.querySelector('#gkbCaret'); const cs = caret ? getComputedStyle(caret) : null; const root = document.querySelector('#talkRoot');
          return { readOnly: inp.readOnly, inputmode: inp.getAttribute('inputmode'), focused: document.activeElement === inp, active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : 'none',
            gkbOpen: root.classList.contains('gkb-open'), caretDisp: cs ? cs.display : null, caretAnim: cs ? cs.animationName : null, caretW: caret ? Math.round(caret.getBoundingClientRect().width) : 0, caretH: caret ? Math.round(caret.getBoundingClientRect().height) : 0,
            caretLeft: caret ? Math.round(caret.getBoundingClientRect().left) : 0, inpRect: (() => { const r = inp.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) }; })(), caretInfo: window.__talkGkbCaret || null }; }""")
        check('v814b-2-b (steering) 이중 자판 0%: 유리 자판 모드에서 입력칸 readOnly=true + blur(활성 요소 아님) + inputmode=none → OS(삼성) 기본 자판 올라올 길 0 · 입력칸 끝에 깜빡이는 커서 |(2×18px · blink 애니메이션) 표시',
              dup['readOnly'] is True and dup['inputmode'] == 'none' and dup['focused'] is False and dup['gkbOpen'] is True
              and dup['caretDisp'] != 'none' and dup['caretAnim'] == 'trGkbCaretBlink' and 1 <= dup['caretW'] <= 3 and dup['caretH'] >= 14
              and dup['inpRect']['l'] <= dup['caretLeft'] <= dup['inpRect']['r'] and dup['caretInfo'] and dup['caretInfo']['shown'] is True, dup)
        pg.evaluate("() => { window.__talkFakeHour = 14; try { localStorage.removeItem('rk_type_snd_v1'); } catch (e) {} window.__talk.typeSndLoad(); window.__talkKeySound = 0; window.__talkGkbKeySnd = 0; const t = document.querySelector('#textInput'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); window.__talk.gkbRefresh && window.__talk.gkbRefresh(); }")
        pg.wait_for_timeout(150)
        caretA = pg.evaluate("() => Math.round(document.getElementById('gkbCaret').getBoundingClientRect().left)")
        pg.click('#glassKb .tr-gkb-k[data-gkba="cj"][data-gkbv="m"]', force=True)
        pg.wait_for_timeout(180)
        s0 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, gks: window.__talkGkbKeySnd || 0, on: window.__talk.typeSnd.on, night: window.__talkTypeSnd.night, val: document.querySelector('#textInput').value, caret: Math.round(document.getElementById('gkbCaret').getBoundingClientRect().left), info: window.__talkGkbCaret })")
        check('v814b-2a 주간·타건음 ON: 유리 자판 키 pointerdown 1탭 → 기존 채팅 타건음 1회 재생(합성 input 이중 재생 0) · 천지인 입력 정상(ㅇㅁ) · 깜빡이는 커서 | 가 글자 끝으로 이동',
              s0['ks'] == 1 and s0['gks'] == 1 and s0['on'] is True and s0['night'] is False and s0['val'] != '' and s0['caret'] > caretA and s0['info']['shown'] is True, (caretA, s0))
        pg.click('#glassKb .tr-gkb-k[data-gkba="v"][data-gkbv="ㅣ"]', force=True); pg.wait_for_timeout(90)
        pg.click('#glassKb .tr-gkb-k[data-gkba="v"][data-gkbv="ㆍ"]', force=True); pg.wait_for_timeout(160)
        s1 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, gks: window.__talkGkbKeySnd || 0, val: document.querySelector('#textInput').value, caret: Math.round(document.getElementById('gkbCaret').getBoundingClientRect().left), readOnly: document.querySelector('#textInput').readOnly })")
        check('v814b-2b 유리 자판 연속 탭마다 타건음 1:1(3탭 = 3회) · 커서 계속 따라감 · 입력칸 readOnly 유지',
              s1['ks'] == 3 and s1['gks'] == 3 and s1['caret'] >= s0['caret'] and s1['readOnly'] is True, s1)
        pg.evaluate("() => { window.__talk.setTypeSnd(false, true); window.__talkKeySound = 0; window.__talkGkbKeySnd = 0; }")
        pg.wait_for_timeout(80)
        pg.click('#glassKb .tr-gkb-k[data-gkba="cj"][data-gkbv="n"]', force=True)
        pg.wait_for_timeout(160)
        s2 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, gks: window.__talkGkbKeySnd || 0, on: window.__talk.typeSnd.on, btn: (document.getElementById('typeSndBtn') || {}).textContent, btnOff: (document.getElementById('typeSndBtn') || {}).className })")
        check('v814b-2c [🔊/🔇] 토글 OFF(setTypeSnd false) → 같은 유리 자판 탭도 무음(타건음 0회) · 키 입력 자체는 정상(탭 카운트 증가)',
              s2['ks'] == 0 and s2['gks'] == 1 and s2['on'] is False and s2['btn'] == '🔇' and 'is-muted' in s2['btnOff'], s2)
        pg.evaluate("() => { window.__talk.setTypeSnd(true, true); window.__talkKeySound = 0; }")
        pg.wait_for_timeout(80)
        pg.click('#glassKb .tr-gkb-k[data-gkba="cj"][data-gkbv="g"]', force=True)
        pg.wait_for_timeout(160)
        s3 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, on: window.__talk.typeSnd.on })")
        check('v814b-2d 토글 다시 ON → 유리 자판 탭 타건음 복귀', s3['ks'] == 1 and s3['on'] is True, s3)
        pg.evaluate("() => { try { localStorage.removeItem('rk_type_snd_v1'); } catch (e) {} window.__talkFakeHour = 23; window.__talk.typeSndLoad(); window.__talkKeySound = 0; window.__talkGkbKeySnd = 0; }")
        pg.wait_for_timeout(80)
        pg.click('#glassKb .tr-gkb-k[data-gkba="cj"][data-gkbv="d"]', force=True)
        pg.wait_for_timeout(160)
        s4 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, gks: window.__talkGkbKeySnd || 0, on: window.__talk.typeSnd.on, night: window.__talkTypeSnd.night, explicit: window.__talk.typeSnd.explicit })")
        check('v814b-2e 야간(23시) 자동 무음: 저장값 없음 → 타건음 자동 OFF · 유리 자판 탭해도 무음(기존 22~07 규칙 100% 동일)',
              s4['ks'] == 0 and s4['gks'] == 1 and s4['on'] is False and s4['night'] is True and s4['explicit'] is False, s4)
        pg.evaluate("() => { window.__talk.setTypeSnd(true, true); window.__talkKeySound = 0; }")
        pg.wait_for_timeout(80)
        pg.click('#glassKb .tr-gkb-k[data-gkba="cj"][data-gkbv="b"]', force=True)
        pg.wait_for_timeout(160)
        s5 = pg.evaluate("() => ({ ks: window.__talkKeySound || 0, on: window.__talk.typeSnd.on, explicit: window.__talk.typeSnd.explicit })")
        check('v814b-2f 야간이라도 사용자가 직접 켜면 저장값 존중 → 유리 자판 탭 타건음 재생', s5['ks'] == 1 and s5['on'] is True and s5['explicit'] is True, s5)
        # (steering) [기본 자판] 눌렀을 때만 readOnly 해제 + inputmode=text + focus → 삼성 기본 자판 · [⌨ 유리] 로 돌아오면 다시 readOnly+blur+유리 자판
        pg.click('#gkbNative'); pg.wait_for_timeout(450)
        nb0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const inp = q('#textInput'); const kb = q('#glassKb'); const back = q('#gkbBackBtn'); const root = q('#talkRoot');
          return { readOnly: inp.readOnly, inputmode: inp.getAttribute('inputmode'), focused: document.activeElement === inp, active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : 'none', gkbOn: root.classList.contains('gkb-open'), kbHidden: kb.hidden, native: (window.__talkGkb || {}).native, backHidden: back ? back.hidden : null, backTx: back ? back.textContent.trim() : '', caretDisp: getComputedStyle(q('#gkbCaret')).display }; }""")
        check('v814b-2-g (steering) [기본 자판] 버튼을 눌렀을 때만: readOnly=false + inputmode=text + 입력칸 focus(삼성 기본 자판 정상) · 유리 자판·커서 숨김 · [⌨ 유리] 칩 표시',
              nb0['readOnly'] is False and nb0['inputmode'] == 'text' and nb0['focused'] is True and nb0['gkbOn'] is False and nb0['kbHidden'] is True
              and nb0['native'] is True and nb0['backHidden'] is False and '유리' in nb0['backTx'] and nb0['caretDisp'] == 'none', nb0)
        pg.click('#gkbBackBtn'); pg.wait_for_timeout(650)
        nb1 = pg.evaluate("""() => { const q = s => document.querySelector(s); const inp = q('#textInput'); const root = q('#talkRoot');
          return { readOnly: inp.readOnly, inputmode: inp.getAttribute('inputmode'), focused: document.activeElement === inp, gkbOn: root.classList.contains('gkb-open'), kbHidden: q('#glassKb').hidden, native: (window.__talkGkb || {}).native, caretDisp: getComputedStyle(q('#gkbCaret')).display }; }""")
        check('v814b-2-h (steering) [⌨ 유리] 로 돌아오면: 다시 readOnly=true + blur + inputmode=none + 유리 자판(천지인) 복귀 + 커서 | 표시',
              nb1['readOnly'] is True and nb1['inputmode'] == 'none' and nb1['focused'] is False and nb1['gkbOn'] is True and nb1['kbHidden'] is False
              and nb1['native'] is False and nb1['caretDisp'] != 'none', nb1)
        pg.evaluate("() => { window.__talkFakeHour = 15; try { localStorage.removeItem('rk_type_snd_v1'); } catch (e) {} window.__talk.typeSndLoad(); try { delete window.__talkFakeHour; } catch (e) {} const t = document.querySelector('#textInput'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); }")
        pg.click('#gkbClose'); pg.wait_for_timeout(200)
        pg.evaluate("() => window.__talk.toggleChatTrans(false)"); pg.wait_for_timeout(300)

        # ══════════════════════ ③ AR 안경식 사진 판독 1화면 집중 뷰 ══════════════════════
        pg.evaluate("() => { window.__talkFakeHour = 14; window.__talk.openView('home'); }")
        pg.wait_for_timeout(300)
        st['holdVision'] = True; st['heldVision'] = None
        pg.click('#photoBtn')
        pg.wait_for_timeout(1100)
        try:
            pg.wait_for_function("() => window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream() && window.__talkCam.state && window.__talkCam.state.open", timeout=8000)
        except Exception:
            pass
        pg.evaluate("() => window.__talkCam.shoot()")
        pg.wait_for_timeout(650)
        ar0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; }; const cs = e => e ? getComputedStyle(e) : null;
          const el = q('#photoAr'); if (!el || el.hidden) return { hidden: true };
          const img = q('#photoArImg'), cap = q('#photoArCap'), bot = q('#photoArBot') || q('.tr-par-bot');
          const btns = Array.from(document.querySelectorAll('.tr-par-btn'));
          const hit = document.elementFromPoint(206, 450), hitB = document.elementFromPoint(206, 860);
          return { hidden: false, pos: cs(el).position, z: cs(el).zIndex, el: r(el), root: { w: innerWidth, h: innerHeight },
            img: r(img), imgFit: cs(img).objectFit, imgDisp: cs(img).display, imgNat: [img.naturalWidth, img.naturalHeight],
            cap: r(cap), capBg: cs(cap).backgroundColor, capBf: cs(cap).backdropFilter || cs(cap).webkitBackdropFilter, capColor: cs(cap).color, capMode: cap.getAttribute('data-mode'),
            capTran: cs(cap).transition, capAnim: cs(cap).animationName, lineAnim: (q('.tr-par-line') ? cs(q('.tr-par-line')).animationName : ''),
            capTx: cap.textContent.replace(/\\s+/g, ' ').trim(), timeTx: (q('#photoArTime') || {}).textContent || '',
            lines: Array.from(document.querySelectorAll('.tr-par-line')).map(x => x.textContent),
            btns: btns.map(b => ({ id: b.id, tx: b.textContent.trim(), ...r(b), sw: b.scrollWidth, cw: b.clientWidth })),
            bot: r(bot), hitTop: hit ? (hit.closest('#photoAr') ? 'photoAr' : (hit.className || hit.tagName)) : 'none',
            hitBot: hitB ? (hitB.closest('#photoAr') ? 'photoAr' : (hitB.className || hitB.tagName)) : 'none',
            state: window.__photoAr, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        caps_ok = (not ar0.get('hidden')) and ar0['pos'] == 'fixed' and int(ar0['z']) >= 90 and ar0['el']['w'] == 412 and ar0['el']['h'] == 900
        check('v814b-3a 사진 판독 중 → AR 안경식 1화면 집중 뷰(#photoAr): 화면 전체 덮음(fixed · z≥90) · 원본 사진 풀 화면(요소 412×900 · contain · 잘림 0) · 말풍선/부채꼴 위를 덮음',
              caps_ok and ar0['img']['w'] == 412 and ar0['img']['h'] == 900 and ar0['imgFit'] == 'contain' and ar0['imgDisp'] == 'block'
              and ar0['imgNat'][0] > 0 and ar0['hitTop'] == 'photoAr' and ar0['hitBot'] == 'photoAr' and ar0['sw'] <= ar0['iw'] + 1, {k: ar0.get(k) for k in ['hidden','pos','z','el','img','imgFit','imgNat','hitTop','hitBot','sw']})
        check('v814b-3b 우측 상단 반투명 유리 자막: 우측 상단 고정 · 반투명 배경(blur 0) · 흐르는 등장 애니메이션 · 판독 시각 YYYY.MM.DD HH:MM + 판독 중…',
              ar0['cap']['r'] <= 412 - 6 and ar0['cap']['t'] <= 60 and ar0['cap']['w'] <= 210 and 'rgba(' in ar0['capBg'] and ar0['capBf'] in (None, 'none')
              and ar0['capAnim'] == 'trParCapFlow' and ar0['capTran'] and 'color 0.2s' in ar0['capTran']
              and '판독 시각' in ar0['capTx'] and re.search(r'\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}', ar0['timeTx']) is not None
              and ar0['capMode'] == 'day' and ar0['capColor'] == 'rgb(255, 255, 255)' and '판독 중' in ar0['capTx'], {k: ar0.get(k) for k in ['cap','capBg','capBf','capColor','capMode','capTran','capAnim','capTx','timeTx']})
        bl = ar0['btns']
        check('v814b-3c 하단 1줄 버튼 [📷 한 장 더 찍기] · [저장] · [공유] · [✕ 닫기] — 한 줄 · 화면 안(가로 넘침 0) · 글씨 잘림 0',
              len(bl) == 4 and [b['tx'] for b in bl] == ['📷 한 장 더 찍기', '저장', '공유', '✕ 닫기']
              and len(set(b['t'] for b in bl)) == 1 and all(b['l'] >= 0 and b['r'] <= 412 and b['sw'] <= b['cw'] + 1 and b['h'] >= 38 for b in bl), bl)
        # 판독 완료 → 순수 분석 글
        release_vision()
        pg.wait_for_timeout(900)
        ar1 = pg.evaluate("""() => { const cap = document.querySelector('#photoArCap'); const el = document.querySelector('#photoAr');
          return { hidden: el.hidden, capTx: cap.textContent.replace(/\\s+/g, ' ').trim(), lines: Array.from(document.querySelectorAll('.tr-par-line')).map(x => x.textContent),
            time: (document.querySelector('#photoArTime') || {}).textContent || '', state: window.__photoAr,
            photoStill: (document.querySelector('#photoArImg') || {}).hidden === false, shot: (document.querySelector('#photoArImg') || {}).src || '' }; }""")
        joined = ' '.join(ar1['lines'])
        bad = any(x in ar1['capTx'] for x in ['📷', '판독 요약', '한 장 더', 'AI 참고용', '최종 확인'])
        check('v814b-3d 판독 완료 → 자막이 순수 분석 글만 표시(5톤 윙 · 87노3018 · 견인 · 하체 액슬 파손) + 판독 시각 유지 · 불필요한 UI 문구 0 · 원본 사진 그대로',
              ar1['state']['status'] == 'done' and '87노3018' in joined and '하체 액슬' in joined and '판독 시각' in ar1['capTx']
              and re.search(r'\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}', ar1['time']) is not None and (not bad) and ar1['photoStill'], ar1)
        pg.wait_for_timeout(500)
        pg.screenshot(path=SHOT2)
        check('v814b 캡처 02 저장: 02_AR사진판독_우측상단반투명자막_말풍선X_412x900.png', os.path.getsize(SHOT2) > 15000, os.path.getsize(SHOT2))
        # 야간 아이스 블루 자동 전환
        ar2 = pg.evaluate("""() => { window.__talkFakeHour = 21; window.__talk.refreshPhotoAr(); const cap = document.querySelector('#photoArCap'); const cs = getComputedStyle(cap);
          return { mode: cap.getAttribute('data-mode'), color: cs.color, time: document.querySelector('#photoArTime').textContent, tran: cs.transition }; }""")
        pg.wait_for_timeout(300)
        ar2b = pg.evaluate("() => ({ mode: document.querySelector('#photoArCap').getAttribute('data-mode'), color: getComputedStyle(document.querySelector('#photoArCap')).color, lineColor: getComputedStyle(document.querySelector('.tr-par-line')).color, time: document.querySelector('#photoArTime').textContent })")
        ar3 = pg.evaluate("() => { window.__talkFakeHour = 14; window.__talk.refreshPhotoAr(); return true; }")
        pg.wait_for_timeout(300)
        ar3b = pg.evaluate("() => ({ mode: document.querySelector('#photoArCap').getAttribute('data-mode'), color: getComputedStyle(document.querySelector('#photoArCap')).color, time: document.querySelector('#photoArTime').textContent })")
        check('v814b-3e 판독 자막 색 자동 전환: 야간(21시) data-mode=night · 아이스 블루 rgb(191,230,255) ↔ 주간(14시) 화이트 rgb(255,255,255) · transition color .2s ease',
              ar2['mode'] == 'night' and ar2b['color'] == 'rgb(191, 230, 255)' and ar2b['lineColor'] == 'rgb(191, 230, 255)'
              and ar3b['mode'] == 'day' and ar3b['color'] == 'rgb(255, 255, 255)' and 'color 0.2s' in (ar2['tran'] or ''), (ar2, ar2b, ar3b))
        # 저장 = 원본 + 우측 상단 반투명 분석 글 합성 1장
        save_path = SHOTS + '/_tmp_ar_save.jpg'
        dl_err = ''
        try:
            with pg.expect_download(timeout=8000) as dli:
                pg.click('#photoArSave')
            dl = dli.value
            dl.save_as(save_path)
            dl_name = dl.suggested_filename
        except Exception as ex:
            dl_err = str(ex); dl_name = ''
        pg.wait_for_timeout(300)
        sv = pg.evaluate("() => ({ last: window.__photoArLast, shot: document.querySelector('#photoArImg').src })")
        l = sv.get('last') or {}
        name_ok = re.match(r'^렉카연대_사진판독_\d{8}_\d{6}\.jpg$', dl_name or '') is not None
        # 원본 픽셀 대비 합성 영역 검증
        pix_ok = False; pix_extra = {}
        try:
            comp = Image.open(save_path).convert('RGB')
            raw = base64.b64decode(sv['shot'].split(',', 1)[1]); open('/tmp/_v814b_ori.png', 'wb').write(raw)
            ori = Image.open('/tmp/_v814b_ori.png').convert('RGB')
            W, H = comp.size
            bx = (int(l['x']), int(l['y']), int(l['x']) + int(l['capW']), int(l['y']) + int(l['capH']))
            mc = ImageStat.Stat(comp.crop(bx)).mean; mo = ImageStat.Stat(ori.crop(bx)).mean
            bright = sum(1 for px in comp.crop(bx).convert('L').getdata() if px > 210)
            bx2 = (0, int(H * 0.72), int(W * 0.3), int(H * 0.92))
            diff = ImageChops.difference(comp.crop(bx2), ori.crop(bx2)); md = sum(ImageStat.Stat(diff).mean) / 3.0
            lum_o = 0.2126 * mo[0] + 0.7152 * mo[1] + 0.0722 * mo[2]
            lum_c = 0.2126 * mc[0] + 0.7152 * mc[1] + 0.0722 * mc[2]
            pix_ok = (W == ori.size[0] and H == ori.size[1] and lum_c < lum_o - 15 and bright > 300 and md < 3.0)
            pix_extra = {'size': [W, H], 'capMeanOrig': [round(x) for x in mo], 'capMeanComp': [round(x) for x in mc], 'lumOrig': round(lum_o, 1), 'lumComp': round(lum_c, 1), 'bright': bright, 'otherDiff': round(md, 2)}
        except Exception as ex:
            pix_extra = {'err': str(ex)}
        check('v814b-3f [저장] → 원본 사진 + 우측 상단 반투명 분석 글 Canvas 합성 1장(JPEG) 저장: 파일명 렉카연대_사진판독_…jpg · 합성 영역만 어두운 유리+흰 글씨, 나머지는 원본과 동일',
              name_ok and os.path.exists(save_path) and os.path.getsize(save_path) > 15000 and l.get('kind') == 'save'
              and '87노3018' in ' '.join(l.get('lines') or []) and l.get('w', 0) > 0 and l.get('capW', 0) > 0 and pix_ok, {'dl': dl_name, 'err': dl_err, 'last': l, 'pix': pix_extra})
        # 공유 (파일 공유 미지원 환경 → 같은 합성 이미지 저장 폴백)
        share_path = SHOTS + '/_tmp_ar_share.jpg'
        try:
            with pg.expect_download(timeout=8000) as dli2:
                pg.click('#photoArShare')
            dli2.value.save_as(share_path); share_err = ''
        except Exception as ex:
            share_err = str(ex)
        pg.wait_for_timeout(350)
        sh = pg.evaluate("() => window.__photoArLast")
        check('v814b-3g [공유] → 같은 Canvas 합성 이미지 1장(파일 공유 지원 기기면 공유 시트 · 미지원이면 저장 폴백)',
              os.path.exists(share_path) and os.path.getsize(share_path) > 15000 and sh and sh.get('kind') in ('share-ok', 'share-fallback') and sh.get('w', 0) > 0,
              {'err': share_err, 'last': sh, 'size': os.path.getsize(share_path) if os.path.exists(share_path) else 0})
        # 뒤로가기 1번 → 자막만 사라지고 원본 사진만
        n0 = nav(pg)
        back(pg, 900)
        b1 = pg.evaluate("""() => { const el = document.querySelector('#photoAr'); const cap = document.querySelector('#photoArCap'); const img = document.querySelector('#photoArImg');
          const r = e => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
          return { elHidden: el.hidden, capHidden: cap.hidden, capDisp: getComputedStyle(cap).display, capCls: cap.className, capOp: parseFloat(getComputedStyle(cap).opacity), imgHidden: img.hidden, img: r(img),
            state: window.__photoAr, bot: Math.round(document.querySelector('.tr-par-bot').getBoundingClientRect().height) }; }""")
        n1 = nav(pg)
        check('v814b-3h 뒤로가기 1번(history LIFO) → 분석 글 자막만 쓱 사라지고 원본 사진만 깨끗하게 남음(집중 뷰 유지 · 사진 412×900 그대로)',
              (b1['capDisp'] == 'none' or b1['capOp'] <= 0.05) and b1['elHidden'] is False and b1['imgHidden'] is False
              and b1['img']['w'] == 412 and b1['img']['h'] == 900 and b1['state'] and b1['state']['open'] is True and b1['state']['cap'] is False
              and 'pa' in n1['path'] and 'pac' not in n1['path'], (b1, n0, n1))
        pg.wait_for_timeout(250)
        pg.screenshot(path=SHOT3)
        check('v814b 캡처 03 저장: 03_AR사진판독_뒤로가기1번_원본만남음_412x900.png', os.path.getsize(SHOT3) > 15000, os.path.getsize(SHOT3))
        # 뒤로가기 2번 → 닫고 홈 복귀
        back(pg, 950)
        b2 = pg.evaluate("""() => { const el = document.querySelector('#photoAr'); const deck = document.querySelector('#pfDeck'); const r = e => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), t: Math.round(b.top) }; };
          return { elHidden: el.hidden, state: window.__photoArOpen, view: window.__talk.state.view, deck: r(deck), homeOn: document.querySelector('.tr-view[data-view="home"]').classList.contains('is-on') }; }""")
        n2 = nav(pg)
        check('v814b-3i 뒤로가기 2번 → 집중 뷰 닫고 홈 복귀(홈 부채꼴 표시 · NAV 깊이 0 · 사진/자막 잔상 0)',
              b2['elHidden'] is True and b2['state'] is False and b2['view'] == 'home' and b2['homeOn'] is True and b2['deck']['w'] > 200 and n2['depth'] == 0 and n2['path'] == [], (b2, n2))
        # 사진 라벨 하단 줄 잘림 0 (4줄 + 주의 문구 강제) · 자동 라벨 결과
        lb = pg.evaluate("""async () => { const info0 = window.__talkCamLabelInfo; const shot = window.__v814bShot || (window.__v814bShot = document.querySelector('#bubbles .tr-bub-photo img.tr-bub-img') ? document.querySelector('#bubbles .tr-bub-photo img.tr-bub-img').src : '');
          const cv = document.createElement('canvas');
          const text = '첫째 줄: 5톤 윙 · 87노3018 · 견인\\n둘째 줄: 하체 액슬 파손 · 에어호스 연결 필요\\n셋째 줄: 안전조치비 · 불꽃신호기 포함\\n넷째 줄: 현장 요약이 아주 길어서 네 줄까지 넘치는 경우';
          const info = await new Promise(res => window.__talkCam.camLabelRender(cv, shot, text, true, true, () => res(window.__talkCamLabelInfo)));
          return { info0, info }; }""")
        i0 = lb.get('info0') or {}; i1 = lb.get('info') or {}
        def label_ok(i):
            return i and i.get('allInside') is True and i.get('bandTop', -1) >= 0 and i.get('bandH', 99999) <= i.get('h', 0) * 0.58 + 1 and i.get('lastLineBottom', 1e9) < i.get('footY', 0) - i.get('fs2', 0) * 0.6 and i.get('footY', 1e9) <= i.get('h', 0) - 2 and len(i.get('lines') or []) >= 1
        check('v814b-3j 사진 라벨 하단 줄 잘림 0: 자동 라벨 + 4줄·주의 문구 강제 라벨 모두 본문·주의·각주가 밴드 안에 들어옴(bandTop≥0 · lastLine < footY · bandH≤58%H)',
              label_ok(i0) and label_ok(i1) and len(i1.get('lines') or []) <= 5, {'auto': {k: i0.get(k) for k in ['lines','bandTop','bandH','lastLineBottom','footY','fs2','allInside']}, 'long': {k: i1.get(k) for k in ['lines','bandTop','bandH','lastLineBottom','footY','fs2','allInside']}})
        # 사진 카드 우측 잘림 0 (412)
        bc = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), t: Math.round(b.top), b: Math.round(b.bottom) }; };
          const bub = q('#bubbles .tr-bub-photo'), card = q('#bubbles .tr-cam-labelcard'), cv = q('#bubbles .tr-cam-labelcv'), bubEl = q('#bubbles');
          const btns = Array.from(document.querySelectorAll('#bubbles .tr-cam-labelcard button, #bubbles .tr-cam-labelcard textarea')).map(b => ({ r: Math.round(b.getBoundingClientRect().right), sw: b.scrollWidth, cw: b.clientWidth }));
          return { bub: r(bub), card: r(card), cv: r(cv), sw: bubEl.scrollWidth, cw: bubEl.clientWidth, iw: innerWidth, btns,
            cardSw: card ? card.scrollWidth : 0, cardCw: card ? card.clientWidth : 0 }; }""")
        check('v814b-3k 사진 카드 우측 잘림 0: 말풍선·라벨 카드·캔버스·버튼 모두 화면/말풍선 안 · #bubbles 가로 스크롤 0',
              bc['bub'] and bc['card'] and bc['bub']['r'] <= 412 - 10 and bc['card']['r'] <= bc['bub']['r'] - 4 and bc['cv']['r'] <= bc['bub']['r'] - 4
              and bc['sw'] <= bc['cw'] + 1 and bc['cardSw'] <= bc['cardCw'] + 1 and all(b['r'] <= bc['card']['r'] - 3 for b in bc['btns']), bc)
        # [📷 한 장 더 찍기] → 카메라 다시 열림
        shot_data = pg.evaluate("() => window.__v814bShot || ''")
        if not shot_data:
            shot_data = pg.evaluate("() => document.querySelector('#photoArImg') && document.querySelector('#photoArImg').src || ''")
        if not shot_data:
            shot_data = pg.evaluate("() => { const im = document.querySelector('#bubbles .tr-bub-photo img.tr-bub-img'); return im ? im.src : ''; }")
        pg.evaluate("(d) => window.__talk.openPhotoAr(d, { res: { category: 'vehicle', plateNumber: '87노3018', carType: '5톤 윙', workType: '견인', undercar: true, summary: '하체 액슬 파손' } })", shot_data)
        pg.wait_for_timeout(300)
        pg.click('#photoArAgain')
        pg.wait_for_timeout(700)
        ag = pg.evaluate("() => ({ arHidden: document.querySelector('#photoAr').hidden, camOpen: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()), view: window.__talk.state.view, again: window.__photoArAgain || 0, nav: window.__talkNavPath })")
        check('v814b-3l [📷 한 장 더 찍기] → 집중 뷰 닫고 만능 카메라 전체 촬영으로 복귀',
              ag['arHidden'] is True and ag['camOpen'] is True and ag['view'] == 'home' and ag['again'] >= 1 and 'pa' not in ag['nav'] and 'pac' not in ag['nav'], ag)
        pg.evaluate("() => { try { window.__talkCam.close(); } catch (e) {} }")
        pg.wait_for_timeout(350)
        # [✕ 닫기] → 닫고 홈 복귀
        pg.evaluate("(d) => window.__talk.openPhotoAr(d, { res: { category: 'vehicle', plateNumber: '87노3018', carType: '5톤 윙', workType: '견인', undercar: true, summary: '하체 액슬 파손' } })", shot_data)
        pg.wait_for_timeout(300)
        nopen = nav(pg)
        pg.click('#photoArClose')
        pg.wait_for_timeout(800)
        cl = nav(pg)
        chk = pg.evaluate("() => ({ elHidden: document.querySelector('#photoAr').hidden, open: window.__photoArOpen, view: window.__talk.state.view })")
        check('v814b-3m [✕ 닫기] → 집중 뷰 닫고 홈 복귀 · 히스토리 정리(2겹 → 0) · 잔상 0',
              nopen['path'][-2:] == ['pa', 'pac'] and chk['elHidden'] is True and chk['open'] is False and chk['view'] == 'home' and cl['depth'] == 0 and cl['path'] == [], (nopen, chk, cl))

        # ══════════════════════ ④ 레키 60초 영상 풀 화면 + 초슬림 우측 볼륨 막대 ══════════════════════
        try:
            delete_fake = pg.evaluate("() => { try { delete window.__talkFakeHour; } catch (e) {} window.__talkFakeHour = 15; return true; }")
        except Exception:
            pass
        pg.evaluate("() => { window.__talk.state.muted = false; window.__talk.setVol(0.8); window.__talk.openReelAd(); }")
        pg.wait_for_timeout(1100)
        rv0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height), cy: Math.round((b.top + b.bottom) / 2) }; }; const cs = e => e ? getComputedStyle(e) : null;
          const v = q('#reelVideo'), wrap = q('#reelWrap'), mb = q('#musicBar'), g = q('#musicBarGauge'), gf = q('#musicBarFill'), gk = q('#musicBarKnob'), vol = q('#musicBarVol'), note = q('#musicBarNote'), close = q('#reelClose'), app = q('#appPane'), root = q('#talkRoot');
          return { view: window.__talk.state.view, ratio: root.getAttribute('data-reel-ratio'), of: cs(v).objectFit, op: cs(v).objectPosition, v: r(v), wrap: r(wrap), nat: [v.videoWidth, v.videoHeight],
            mbHidden: mb.hidden, mb: r(mb), mbRight: Math.round(mb.getBoundingClientRect().right), mbW: Math.round(mb.getBoundingClientRect().width), mbDir: cs(mb).flexDirection, mbPos: cs(mb).position,
            g: r(g), gTouch: cs(g).touchAction, gH: Math.round(g.getBoundingClientRect().height), gAria: g.getAttribute('aria-valuenow'), gVol: g.getAttribute('data-vol'),
            gfH: Math.round(gf.getBoundingClientRect().height), gfW: Math.round(gf.getBoundingClientRect().width), gfStyleH: gf.style.height, gfBg: cs(gf).backgroundImage, gfSh: cs(gf).boxShadow, gkBottom: gk.style.bottom,
            volTx: vol.textContent, volFs: cs(vol).fontSize, noteDisp: cs(note).display, close: r(close), app: r(app),
            volBarDisp: cs(q('#volBar')).display, st: window.__talkVolState, sv: window.__talk.state.vol, muted: window.__talk.state.muted,
            vVol: v.volume, vMuted: v.muted, vPaused: v.paused }; }""")
        check('v814b-4a 60초 영상 풀 화면: object-fit cover · object-position center 52%(50% 52%) · 영상이 프레임을 위아래 꽉 채움(검은 여백 0) · 레키 얼굴·1599-4984 번호판 보임(cover 크롭)',
              rv0['view'] == 'reel' and rv0['of'] == 'cover' and rv0['op'] in ('50% 52%', 'center 52%') and rv0['nat'] == [960, 540]
              and abs(rv0['v']['t'] - rv0['wrap']['t']) <= 1 and abs(rv0['v']['b'] - rv0['wrap']['b']) <= 1 and rv0['v']['w'] == rv0['wrap']['w']
              and rv0['wrap']['h'] >= 200, {k: rv0.get(k) for k in ['view','of','op','v','wrap','nat']})
        check('v814b-4b 우측 벽 밀착 초슬림 통합 막대: right=412 · 폭 27px(26~28) · 세로 정렬 · 상단 [닫기] 버튼과 겹침 0 · 스피커 아이콘 작게(≤13px)',
              rv0['mbHidden'] is False and rv0['mbRight'] == 412 and 26 <= rv0['mbW'] <= 28 and rv0['mbDir'] == 'column'
              and rv0['close']['r'] <= rv0['mb']['l'] + 1 and float(rv0['volFs'].replace('px', '')) <= 13
              and rv0['mb']['t'] >= rv0['app']['t'] and rv0['mb']['b'] <= rv0['app']['b'], {k: rv0.get(k) for k in ['mbHidden','mbRight','mbW','mbDir','mb','close','volFs','app']})
        check('v814b-4c 세로 볼륨 게이지 바(│) 길게: 게이지 기둥 폭 ≤ 8px(터치 영역 18px) · 높이 ≥ 100px · 현재 볼륨만큼 시안/파랑 불빛으로 채움 · touch-action none · 초기 80%',
              rv0['gfW'] <= 8 and rv0['g']['w'] <= 18 and rv0['gH'] >= 100 and rv0['gTouch'] == 'none' and 24 <= int(rv0['gAria']) <= 85
              and abs(int(rv0['gAria']) - 80) <= 2 and abs(rv0['gfH'] - rv0['gH'] * 0.8) <= 6
              and '56, 189, 248' in rv0['gfSh'] and 'gradient' in rv0['gfBg'] and abs(rv0['vVol'] - 0.8) <= 0.03 and rv0['vPaused'] is False, {k: rv0.get(k) for k in ['g','gTouch','gH','gAria','gVol','gfH','gfStyleH','gfSh','vVol','vPaused','st']})
        # 드래그: pointerdown/pointermove 로 25% → 75% 끌기
        gx = rv0['g']['l'] + rv0['g']['w'] // 2
        gt, gb = rv0['g']['t'], rv0['g']['b']
        pg.mouse.move(gx, gb - int((gb - gt) * 0.25))
        pg.mouse.down()
        pg.wait_for_timeout(80)
        d1 = pg.evaluate("() => ({ sv: window.__talk.state.vol, st: window.__talkVolState, vVol: document.querySelector('#reelVideo').volume })")
        pg.mouse.move(gx, gb - int((gb - gt) * 0.78), steps=6)
        pg.wait_for_timeout(160)
        d2 = pg.evaluate("() => { const g = document.getElementById('musicBarGauge'), gf = document.getElementById('musicBarFill'); return { sv: window.__talk.state.vol, st: window.__talkVolState, vVol: document.querySelector('#reelVideo').volume, aria: g.getAttribute('aria-valuenow'), fill: gf.style.height, gfH: Math.round(gf.getBoundingClientRect().height), gH: Math.round(g.getBoundingClientRect().height), drags: window.__talkMusicGaugeDrags || 0 }; }")
        pg.mouse.up()
        pg.wait_for_timeout(120)
        check('v814b-4d 게이지 실제 터치·드래그(pointerdown/pointermove · touch-action none): 아래 25% → 위 78% 끌면 볼륨 0.25 → ~0.78 실시간 · 영상 volume · 게이지 높이 · aria 1:1',
              0.18 <= d1['sv'] <= 0.32 and 0.70 <= d2['sv'] <= 0.86 and 0.70 <= d2['vVol'] <= 0.86
              and abs(d2['gfH'] - d2['gH'] * d2['sv']) <= 7 and abs(int(d2['aria']) - round(d2['sv'] * 100)) <= 3 and d2['drags'] >= 1
              and d2['st']['eff'] == int(d2['aria']), (d1, d2))
        # 음소거 → 0% / 복원
        pg.click('#musicBarVol')
        pg.wait_for_timeout(350)
        m0 = pg.evaluate("""() => { const g = document.getElementById('musicBarGauge'), gf = document.getElementById('musicBarFill'), v = document.getElementById('reelVideo'), vb = document.getElementById('musicBarVol'); const cs = getComputedStyle;
          return { muted: window.__talk.state.muted, sv: window.__talk.state.vol, eff: window.__talkVolState.eff, aria: g.getAttribute('aria-valuenow'), gVol: g.getAttribute('data-vol'),
            fill: gf.style.height, gfH: Math.round(gf.getBoundingClientRect().height), vMuted: v.muted, vVol: v.volume, tx: vb.textContent, mutedCls: vb.classList.contains('is-muted') }; }""")
        pg.click('#musicBarVol')
        pg.wait_for_timeout(350)
        m1 = pg.evaluate("""() => { const g = document.getElementById('musicBarGauge'), gf = document.getElementById('musicBarFill'), v = document.getElementById('reelVideo'), vb = document.getElementById('musicBarVol');
          return { muted: window.__talk.state.muted, sv: window.__talk.state.vol, eff: window.__talkVolState.eff, aria: g.getAttribute('aria-valuenow'), gVol: g.getAttribute('data-vol'),
            fill: gf.style.height, gfH: Math.round(gf.getBoundingClientRect().height), gH: Math.round(g.getBoundingClientRect().height), vMuted: v.muted, vVol: v.volume, tx: vb.textContent }; }""")
        check('v814b-4e 🔊 음소거 탭 → 0%(게이지 0 · aria 0 · 🔇 · 영상 muted/volume 0) ↔ 다시 탭 → 이전 볼륨(~78%) 그대로 복원(게이지·영상 1:1)',
              m0['muted'] is True and m0['eff'] == 0 and m0['aria'] == '0' and m0['gVol'] == 'mute' and m0['fill'] == '0%' and m0['gfH'] <= 1
              and m0['vMuted'] is True and m0['vVol'] == 0 and m0['tx'] == '🔇' and m0['mutedCls'] is True
              and m1['muted'] is False and abs(m1['sv'] - d2['sv']) <= 0.03 and abs(m1['vVol'] - d2['sv']) <= 0.05 and abs(m1['aria'] and int(m1['aria']) - round(d2['sv'] * 100)) <= 3
              and abs(m1['gfH'] - m1['gH'] * d2['sv']) <= 7 and m1['tx'] == '🔊' and m1['vMuted'] is False, (m0, m1))
        # 음소거 중 드래그 → 즉시 해제하고 그 볼륨
        pg.click('#musicBarVol'); pg.wait_for_timeout(250)
        pg.mouse.move(gx, gb - int((gb - gt) * 0.55)); pg.mouse.down(); pg.wait_for_timeout(120); pg.mouse.up(); pg.wait_for_timeout(200)
        m2 = pg.evaluate("() => ({ muted: window.__talk.state.muted, sv: window.__talk.state.vol, vMuted: document.querySelector('#reelVideo').muted, vVol: document.querySelector('#reelVideo').volume, eff: window.__talkVolState.eff })")
        check('v814b-4f 음소거 상태에서 게이지를 끌면 즉시 음소거 해제 + 그 볼륨(~55%)으로 재생', m2['muted'] is False and 0.48 <= m2['sv'] <= 0.62 and abs(m2['vVol'] - m2['sv']) <= 0.04 and m2['eff'] == round(m2['sv'] * 100), m2)
        pg.wait_for_timeout(350)
        pg.screenshot(path=SHOT4)
        check('v814b 캡처 04 저장: 04_레키60초영상_풀화면_초슬림우측막대_412x900.png', os.path.getsize(SHOT4) > 15000, os.path.getsize(SHOT4))
        pg.evaluate("() => window.__talk.closeReelAd()")
        pg.wait_for_timeout(600)
        rv1 = pg.evaluate("() => ({ view: window.__talk.state.view, mbHidden: document.getElementById('musicBar').hidden })")
        check('v814b-4g 60초 영상 닫기 → 홈 복귀 · 통합 막대 숨김', rv1['view'] == 'home' and rv1['mbHidden'] is True, rv1)

        # ══════════════════════ ⑤ 반투명 배경 밝기 연동 글씨색 + (steering) 홈 컴팩트 ══════════════════════
        pg.evaluate("() => { window.__talkFakeHour = 14; window.__talk.openView('home'); window.__talk.toggleChatTrans(true); }")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} window.__talk.addBubble('ai', '밝은 배경에서 글씨가 짙은 네이비로 자동 전환돼요'); window.__talk.addBubble('user', '좋아요'); }")
        pg.wait_for_timeout(1700)
        t0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; }; const cs = (e, p) => e ? getComputedStyle(e, p || null) : null;
          const root = q('#talkRoot'), app = q('#appPane'), foot = q('.tr-pf-foot'), card = q('#pfDeck .tr-pf-card.is-c'), deck = q('#pfDeck'), gz = q('#gzBar'), inp = q('#inputBar');
          return { bgLum: root.getAttribute('data-bg-lum'), st: window.__talk.bgLumState(), bgOn: window.__talkBgLumOn, bg: window.__talkBgLum,
            app: r(app), root: r(root), foot: r(foot), footDisp: cs(foot).display, footTx: foot ? foot.textContent.replace(/\\s+/g, ' ').trim() : '', card: r(card), gz: r(gz), inp: r(inp),
            mainCard: card ? (card.querySelector('.tr-pf-lb b') || {}).textContent : '', deckOp: cs(deck).opacity,
            gzColor: cs(q('.tr-gz')).color, inpColor: cs(q('#textInput')).color, bubColor: cs(q('.tr-msg.ai .tr-bub')).color, uBubColor: cs(q('.tr-msg.user .tr-bub')).color,
            phColor: cs(q('#textInput'), '::placeholder').color, gzTran: cs(q('.tr-gz')).transition, bubTran: cs(q('.tr-msg.ai .tr-bub')).transition,
            hitInp: (() => { const e = q('#textInput').getBoundingClientRect(); const h = document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2); return !!(h && h.closest && h.closest('#textInput')); })(),
            sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814b-5a 투명 ON · 밝은 홈 배경(14시) → data-bg-lum=light 자동 판단(1.2초 간격 · 8×8/뷰 폴백) · 유리 [고정/자동/말림]·입력칸·말풍선 글씨 짙은 네이비 rgb(6,32,58) · transition color .2s ease',
              t0['bgLum'] == 'light' and t0['st']['level'] == 'light' and t0['st']['on'] is True and t0['st']['ms'] == 1200 and t0['st']['timer'] is True
              and t0['gzColor'] == 'rgb(6, 32, 58)' and t0['inpColor'] == 'rgb(6, 32, 58)' and t0['bubColor'] == 'rgb(6, 32, 58)' and t0['uBubColor'] == 'rgb(6, 32, 58)'
              and t0['phColor'] == 'rgb(54, 83, 110)' and 'color 0.2s' in (t0['gzTran'] or '') and 'color 0.2s' in (t0['bubTran'] or '') and t0['hitInp'] is True, {k: t0.get(k) for k in ['bgLum','st','bgOn','gzColor','inpColor','bubColor','uBubColor','phColor','gzTran','bubTran','hitInp']})
        check('v814b-5b (steering) 투명 ON 홈은 컴팩트 부채꼴 유지: .tr-app 높이 40~60%(세로 100% 늘어짐 0) · 가운데 레키 AI 60초 카드 기둥처럼 얇아짐 0(가로/세로 ≥ 0.38) · 얼굴 잘림 0',
              t0['app']['h'] <= t0['root']['h'] * 0.60 and t0['app']['h'] >= t0['root']['h'] * 0.40 and t0['mainCard'] == '레키 AI 60초'
              and (t0['card']['w'] / max(1, t0['card']['h'])) >= 0.38 and t0['card']['h'] <= t0['app']['h'] - 40 and t0['card']['t'] >= t0['app']['t'] + 20, {k: t0.get(k) for k in ['app','root','mainCard','card']})
        check('v814b-5c (steering) 홈 3/20 푸터·카드 글씨가 [고정/자동/말림/투명]·입력칸·바닥 3버튼과 겹침 0: 푸터 표시(3 / 20 · 좌우 스와이프 · 가운데 톡) · 푸터 아래끝 < 모드 줄 위끝 · 가로 넘침 0',
              t0['footDisp'] == 'flex' and '3 / 20' in t0['footTx'] and '좌우 스와이프' in t0['footTx'] and t0['foot'] and t0['foot']['b'] <= t0['gz']['t'] - 4
              and t0['foot']['b'] <= t0['inp']['t'] - 40 and t0['app']['b'] <= t0['gz']['t'] - 200 and t0['sw'] <= t0['iw'] + 1, {k: t0.get(k) for k in ['foot','footDisp','footTx','gz','inp','app','sw']})
        pg.screenshot(path=SHOT5)
        check('v814b 캡처 05 저장: 05_투명ON_밝은배경_자동어두운글씨_412x900.png', os.path.getsize(SHOT5) > 15000, os.path.getsize(SHOT5))
        # 유리 자판: 밝은 배경 자동 어두운 글씨 + 아래 부채꼴 카드 가독성 보강
        pg.focus('#textInput')
        pg.wait_for_timeout(600)
        k0 = pg.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => e ? getComputedStyle(e) : null; const kb = q('#glassKb'), key = q('.tr-gkb-k'), deck = q('.tr-pf-deck'), root = q('#talkRoot');
          return { bgLum: root.getAttribute('data-bg-lum'), keyColor: cs(key).color, keyBg: cs(key).backgroundColor, keyBf: cs(key).backdropFilter || cs(key).webkitBackdropFilter,
            keyTran: cs(key).transition, keyTs: cs(key).textShadow, gkbBg: cs(kb).backgroundImage, gkbBgColor: cs(kb).backgroundColor, deckOp: parseFloat(cs(deck).opacity),
            footDisp: cs(q('.tr-pf-foot')).display, kbH: Math.round(kb.getBoundingClientRect().height) }; }""")
        check('v814b-5d 유리 자판(천지인)도 밝은 배경 → 어두운 네이비 글씨 rgb(6,32,58) · transition color .2s · blur 0 · 자판 뒤 은은한 밝은 유리 판 + 부채꼴 카드 가라앉힘(가독성 보강)',
              k0['bgLum'] == 'light' and k0['keyColor'] == 'rgb(6, 32, 58)' and 'color 0.2s' in (k0['keyTran'] or '') and k0['keyBg'] == 'rgba(14, 36, 68, 0.34)'
              and k0['keyBf'] in (None, 'none') and 'rgba(240, 249, 255' in (k0['gkbBg'] or '') and k0['deckOp'] <= 0.3 and k0['footDisp'] == 'none', k0)
        # 어두운 배경 샘플(8×8 캔버스 블랙 이미지) → 흰 글씨 전환 → 1.2초 자동 타이머가 밝은 홈으로 복귀
        dk = pg.evaluate("""() => new Promise(res => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64);
          const im = document.createElement('img'); im.src = cv.toDataURL(); im.style.cssText = 'position:fixed;left:0;top:0;width:64px;height:64px;z-index:-1'; document.body.appendChild(im);
          im.onload = () => { const r = window.__talk.bgLumNow(im); const root = document.getElementById('talkRoot'); document.body.removeChild(im);
            setTimeout(() => { const key = document.querySelector('.tr-gkb-k'); const bub = document.querySelector('#bubbles .tr-msg.ai .tr-bub'); const dark = { r: r, attr: root.getAttribute('data-bg-lum'), keyColor: getComputedStyle(key).color, bubColor: getComputedStyle(bub).color, keyBg: getComputedStyle(key).backgroundColor };
              setTimeout(() => { res({ dark: dark, after: root.getAttribute('data-bg-lum'), afterColor: getComputedStyle(document.querySelector('.tr-gkb-k')).color, st: window.__talk.bgLumState() }); }, 1750); }, 420); }; });""")
        check('v814b-5e 어두운 배경(블랙 8×8 샘플 → lum≈0.2) = 흰 글씨 rgb(255,255,255) 자동 전환 · 이후 1.2초 간격 자동 판정이 밝은 홈 배경을 다시 읽어 어두운 네이비로 복귀 · blur 0',
              dk['dark']['r']['level'] == 'dark' and dk['dark']['attr'] == 'dark' and dk['dark']['keyColor'] == 'rgb(255, 255, 255)'
              and dk['dark']['bubColor'] == 'rgb(255, 255, 255)' and dk['dark']['keyBg'] == 'rgba(14, 36, 68, 0.34)'
              and dk['after'] == 'light' and dk['afterColor'] == 'rgb(6, 32, 58)' and dk['st']['on'] is True, dk)
        pg.click('#gkbClose'); pg.wait_for_timeout(200)
        # 투명 ON 에서 뷰가 열리면 100% 풀 높이 · 홈으로 오면 컴팩트
        pg.evaluate("() => window.__talk.openView('route')")
        pg.wait_for_timeout(700)
        tv1 = pg.evaluate("() => { const r = e => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height), b: Math.round(b.bottom) }; }; const root = document.querySelector('#talkRoot'); return { view: window.__talk.state.view, app: r(document.querySelector('#appPane')), root: r(root), sw: document.documentElement.scrollWidth, iw: innerWidth }; }")
        pg.evaluate("() => window.__talk.openView('home')")
        pg.wait_for_timeout(700)
        tv2 = pg.evaluate("() => { const r = e => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height) }; }; const root = document.querySelector('#talkRoot'); return { view: window.__talk.state.view, app: r(document.querySelector('#appPane')), root: r(root), sw: document.documentElement.scrollWidth, iw: innerWidth }; }")
        check('v814b-5f (steering) 투명 ON 에서 영상·지도·CCTV·서류 등 뷰가 열린 상태만 세로 100% 풀 높이(app=900) · 홈으로 오면 다시 컴팩트(≤60%) · 가로 넘침 0',
              tv1['view'] == 'route' and tv1['app']['h'] >= tv1['root']['h'] - 2 and tv2['view'] == 'home'
              and tv2['app']['h'] <= tv2['root']['h'] * 0.60 and tv1['sw'] <= tv1['iw'] + 1 and tv2['sw'] <= tv2['iw'] + 1, (tv1, tv2))
        pg.evaluate("() => { window.__talk.toggleChatTrans(false); try { delete window.__talkFakeHour; } catch (e) {} }")
        pg.wait_for_timeout(300)

        check('v814b-9 pageerror 0 (412 시나리오)', len(errs) == 0, errs[:6])
        ctx.close()

        # ══════════════════════ B. 360×780 ══════════════════════
        ctx3 = new_ctx(br, 360, 780)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('B360:' + str(e)[:240]))
        pg3.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg3.wait_for_timeout(2300)
        pg3.evaluate("() => { window.__talkFakeHour = 14; window.__talk.toggleChatTrans(true); }")
        pg3.wait_for_timeout(450)
        pg3.evaluate("() => { try { document.querySelectorAll('#bubbles .tr-msg').forEach(e => e.remove()); } catch (e) {} window.__talk.addBubble('ai', '360 폭 투명 홈 밝은 배경 자동 글씨색'); }")
        pg3.wait_for_timeout(1600)
        c0 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), r: Math.round(b.right) }; };
          const root = q('#talkRoot'), app = q('#appPane'), foot = q('.tr-pf-foot'), gz = q('#gzBar'), inp = q('#inputBar'), card = q('#pfDeck .tr-pf-card.is-c');
          return { bgLum: root.getAttribute('data-bg-lum'), app: r(app), root: r(root), foot: r(foot), gz: r(gz), inp: r(inp), card: r(card),
            footTx: (foot || {}).textContent ? foot.textContent.replace(/\\s+/g, ' ').trim() : '', bubColor: getComputedStyle(q('.tr-msg.ai .tr-bub')).color, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814b-360a 360×780 투명 ON 홈: 컴팩트 부채꼴(app ≤ 62%) · 3/20 푸터 정상 표시 · 모드 줄·입력칸과 겹침 0 · 밝은 배경 → 짙은 네이비 글씨 · 가로 넘침 0',
              c0['bgLum'] == 'light' and c0['app']['h'] <= c0['root']['h'] * 0.62 and '3 / 20' in c0['footTx'] and c0['foot']['b'] <= c0['gz']['t'] - 4
              and c0['bubColor'] == 'rgb(6, 32, 58)' and c0['card']['h'] <= c0['app']['h'] - 30 and c0['sw'] <= c0['iw'] + 1, {k: c0.get(k) for k in ['bgLum','app','root','foot','footTx','gz','card','bubColor','sw']})
        pg3.focus('#textInput'); pg3.wait_for_timeout(500)
        c1 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const cs = e => getComputedStyle(e); const kb = q('#glassKb'); const keys = Array.from(kb.querySelectorAll('.tr-gkb-k')); const k0 = keys[0]; const kr = kb.getBoundingClientRect(); const r0 = k0.getBoundingClientRect();
          return { on: !!q('#talkRoot').classList.contains('gkb-open'), kb: !kb.hidden, l: Math.round(kr.left), r: Math.round(kr.right), iw: innerWidth, kw: Math.round(r0.width), keyColor: cs(k0).color, sw: document.documentElement.scrollWidth, keyCount: keys.length, bgLum: q('#talkRoot').getAttribute('data-bg-lum') }; }""")
        check('v814b-360b 360×780 유리 자판: 화면 안 꽉 차게(키 폭 ≥ 72px · 가로 넘침 0) · 밝은 배경 자동 어두운 네이비 글씨',
              c1['on'] and c1['l'] >= 0 and c1['r'] <= c1['iw'] and c1['kw'] >= 72 and c1['keyColor'] == 'rgb(6, 32, 58)' and c1['sw'] <= c1['iw'] + 1 and c1['keyCount'] >= 15, c1)
        pg3.click('#gkbClose'); pg3.wait_for_timeout(200)
        pg3.evaluate("() => window.__talk.toggleChatTrans(false)"); pg3.wait_for_timeout(300)
        # 360 AR 집중 뷰
        pg3.evaluate("""() => { const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360; const x = cv.getContext('2d'); x.fillStyle = '#0a7a2a'; x.fillRect(0, 0, 480, 360); x.fillStyle = '#eaffea'; x.fillRect(40, 40, 200, 60);
          const d = cv.toDataURL('image/jpeg', 0.9); window.__v814bShot360 = d; window.__talk.openPhotoAr(d, { res: { category: 'vehicle', plateNumber: '87노3018', carType: '5톤 윙', workType: '견인', undercar: true, summary: '하체 액슬 파손' } }); }""")
        pg3.wait_for_timeout(700)
        c2 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
          const el = q('#photoAr'), cap = q('#photoArCap'), img = q('#photoArImg'), btns = Array.from(document.querySelectorAll('.tr-par-btn'));
          return { hidden: el.hidden, el: r(el), img: r(img), cap: r(cap), capTx: cap.textContent.replace(/\\s+/g, ' ').trim(), btns: btns.map(b => ({ tx: b.textContent.trim(), ...r(b), sw: b.scrollWidth, cw: b.clientWidth })),
            sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight }; }""")
        check('v814b-360c 360×780 AR 사진 판독 집중 뷰: 원본 풀 화면(360×780) · 자막 우측 상단 화면 안 · 하단 4버튼 한 줄 꽉 참(글씨 잘림 0 · 가로 넘침 0)',
              c2['hidden'] is False and c2['el'] == {'t': 0, 'b': 780, 'l': 0, 'r': 360, 'w': 360, 'h': 780} and c2['img']['w'] == 360 and c2['img']['h'] == 780
              and c2['cap']['r'] <= 360 - 6 and c2['cap']['w'] <= 190 and len(c2['btns']) == 4 and len(set(b['t'] for b in c2['btns'])) == 1
              and all(b['l'] >= 0 and b['r'] <= 360 and b['sw'] <= b['cw'] + 1 for b in c2['btns']) and c2['sw'] <= c2['iw'] + 1
              and '87노3018' in c2['capTx'], c2)
        pg3.evaluate("() => history.back()"); pg3.wait_for_timeout(750)
        pg3.evaluate("() => history.back()"); pg3.wait_for_timeout(850)
        c3 = pg3.evaluate("() => ({ elHidden: document.querySelector('#photoAr').hidden, open: window.__photoArOpen, view: window.__talk.state.view, depth: window.__talkNavDepth })")
        check('v814b-360d 360×780 AR 뒤로가기 2번 → 닫고 홈 복귀(깊이 0)', c3['elHidden'] is True and c3['open'] is False and c3['view'] == 'home' and c3['depth'] == 0, c3)
        # 360 사진 카드 우측 잘림 0
        c4 = pg3.evaluate("""async () => { const d = window.__v814bShot360; window.__talk.addBubble('user', '', { image: d }); await new Promise(r => setTimeout(r, 350));
          window.__talkCam.addCamLabelCard(d, { category: 'vehicle', plateNumber: '87노3018', carType: '5톤 윙', workType: '견인', undercar: true, summary: '하체 액슬 파손 · 에어호스 연결 필요 아주 긴 현장 요약 문장입니다' });
          await new Promise(r => setTimeout(r, 500));
          const q = s => document.querySelector(s); const g = e => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), t: Math.round(b.top), b: Math.round(b.bottom) }; };
          const rows = document.querySelectorAll('#bubbles .tr-bub-photo'); const bub = rows[rows.length - 1]; const card = bub.querySelector('.tr-cam-labelcard'); const cv = bub.querySelector('.tr-cam-labelcv'); const bubs = q('#bubbles');
          return { bub: g(bub), card: g(card), cv: g(cv), sw: bubs.scrollWidth, cw: bubs.clientWidth, cardSw: card.scrollWidth, cardCw: card.clientWidth, iw: innerWidth, docSw: document.documentElement.scrollWidth,
            btns: Array.from(card.querySelectorAll('button, textarea')).map(b => Math.round(b.getBoundingClientRect().right)), info: window.__talkCamLabelInfo }; }""")
        check('v814b-360e 360×780 사진 카드 우측 잘림 0: 말풍선·라벨 카드·캔버스·버튼 모두 말풍선/화면 안 · #bubbles 가로 스크롤 0 · 자동 라벨 하단 잘림 0',
              c4['bub']['r'] <= 360 - 8 and c4['card']['r'] <= c4['bub']['r'] - 4 and c4['cv']['r'] <= c4['bub']['r'] - 4 and c4['sw'] <= c4['cw'] + 1
              and c4['cardSw'] <= c4['cardCw'] + 1 and all(x <= c4['card']['r'] - 2 for x in c4['btns']) and c4['docSw'] <= 360 + 1
              and (c4['info'] or {}).get('allInside') is True, c4)
        # 360 60초 영상 cover + 슬림 막대
        pg3.evaluate("() => { window.__talk.state.muted = false; window.__talk.setVol(0.6); window.__talk.openReelAd(); }")
        pg3.wait_for_timeout(1000)
        c5 = pg3.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; }; const cs = e => getComputedStyle(e);
          const v = q('#reelVideo'), wrap = q('#reelWrap'), mb = q('#musicBar'), g = q('#musicBarGauge'), gf = q('#musicBarFill');
          return { view: window.__talk.state.view, of: cs(v).objectFit, op: cs(v).objectPosition, v: r(v), wrap: r(wrap), mb: r(mb), mbHidden: mb.hidden, g: r(g), gfW: Math.round(gf.getBoundingClientRect().width), gH: Math.round(g.getBoundingClientRect().height), touch: cs(g).touchAction, sw: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v814b-360f 360×780 60초 영상: cover(50% 52%)로 프레임 세로 꽉 채움 · 초슬림 막대 right=360 · 폭 27 · 게이지 길게(≥100) · 화면 안 · 가로 넘침 0',
              c5['view'] == 'reel' and c5['of'] == 'cover' and c5['op'] in ('50% 52%', 'center 52%') and abs(c5['v']['t'] - c5['wrap']['t']) <= 1 and abs(c5['v']['b'] - c5['wrap']['b']) <= 1
              and c5['mbHidden'] is False and c5['mb']['r'] == 360 and c5['mb']['w'] == 27 and c5['gfW'] <= 8 and c5['g']['w'] <= 18 and c5['gH'] >= 100 and c5['touch'] == 'none' and c5['sw'] <= c5['iw'] + 1, c5)
        pg3.evaluate("() => window.__talk.closeReelAd()"); pg3.wait_for_timeout(400)

        check('v814b-9b pageerror 0 (360 시나리오)', len([e for e in errs if e.startswith('B360')]) == 0, [e for e in errs if e.startswith('B360')][:4])
        ctx3.close()

        # ══════════════════════ C. LIVE CDN sha256 ══════════════════════
        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js',
                     'assets/rk-cctv-v813.css', 'assets/rk-cctv-v813.js', 'assets/rk-room-v773.js', 'assets/rk-life-v731.js', 'assets/boot/m56854.js',
                     'index.html', 'assets/boot/h/cctv-sheet.html', 'assets/rekki-avatar-blue-v802s4.webp']
            hres = {}
            for fp in files:
                try:
                    hres[fp] = (sha('https://rekka24h.kr/rekka-24h/' + fp) == sha_local(fp))
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:50]
            check('v814b-9c LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css/js · rk-talk-cam-v803.css/js · sw.js · rk-cctv-v813 · rk-room-v773 · rk-life-v731 · m56854 · index.html · cctv-sheet',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
