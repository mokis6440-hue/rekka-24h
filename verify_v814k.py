# -*- coding: utf-8 -*-
"""v814k 검증 — 24시 고객 앱(talk.html)
  ① AR 사진 판독 집중 뷰 object-fit:cover — 사진 위(상태바 아래)·4버튼 바로 위 검은 레터박스 0
     · 스테이지 = 화면 상단 ~ 4버튼 띠 위(박스 vh-66px) · object-position:left bottom(하단 타임마크 보존)
     · paLayoutCap cover 기준: 분석 카드가 보이는 사진 안쪽 우측 상단(4버튼·타임마크 겹침 0)
  ② HUD 자막 띠 글자 겹침 0 — 원인: 같은 자리에 .tr-hud(레키 답변)와 #shushCap(🤫 자막 띠)가 동시 표시
     → HUD 가 맡으면 shushCap 숨김 · 두 줄 즉시 비우고 활성 줄 단일 텍스트 노드로 교체(교차 페이드 0)
  ③ 만능카메라 «이 글자를 어느 문서에 넣을까요»: 5열 — 1열 위/아래 2분할(표준요금표·구난동의서)
     + 세금계산서 · 내 차 등록 · 명함 · 사업자등록증(탭 → 내 차 정보 → 견인 업체 suOcrExtract 파싱 반영)
     + «사진 찍기 · 갤러리에서 고르기» 위 여백(헤더 아래 잘림 0) · 360/412 단일 줄·잘림 0
  사용: python3 verify_v814k.py          (로컬)
        LIVE=1 python3 verify_v814k.py   (실서버 + CDN sha256 + 캡처)
"""
import os, sys, re, time, json, hashlib, threading, functools, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v814k'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8898
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815b&dev=4984&now=1'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=815b&dev=4984&now=1' % PORT

VPS = [
    ('01_작은폰_360x780', 360, 780),
    ('02_표준폰_412x900', 412, 900),
    ('03_폴드세로_674x841', 674, 841),
    ('04_폴드가로_841x674', 841, 674),
]
S01 = SHOTS + '/01_AR사진판독_cover_빈공간제거_412x900.png'
S02 = SHOTS + '/02_HUD자막_글자겹침0_412x900.png'
S03 = SHOTS + '/03_만능카메라_5열_2분할_사업자등록증_412x900.png'
S04 = SHOTS + '/04_만능카메라_5열_360x780.png'
AI_REPLY = '네, 잘 듣고 있어요. 레키가 듣고 있습니다.'
BIZ = ("사업자등록증\n법인명(단체명) 행복렉카\n대표자 성명 홍길동\n사업자등록번호 123-45-67890\n"
       "사업장소재지 경기도 안산시 상록구 부곡동 123\n업태 운수업\n종목 견인\n전화번호 031-123-4567")

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:900]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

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
            st['ytq'].append(u)
            q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('q', [''])[0]
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': ('이선희 - 소녀의 기도' if '이선희' in q else (q + ' 모의 영상')), 'channel': '렉카연대', 'duration': '3:00'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/geo/where' in u:
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if '/api/intent' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(st['intentResp'], ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            rep = {'ok': True, 'reply': AI_REPLY, 'intent': 'chat', 'command': '', 'followups': [], 'items': []}
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(rep, ensure_ascii=False)); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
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

    def px_stats(path, box):
        # box = (x, y, w, h) in CSS px of a 412x900 dpr2 shot
        try:
            from PIL import Image
            im = Image.open(path).convert('RGB')
            sx = im.width / float(viewport_w)
            x, y, w0, h0 = [int(round(v * sx)) for v in box]
            c = im.crop((x, y, x + max(1, w0), y + max(1, h0)))
            px = list(c.getdata())
            lum = [0.299*r + 0.587*g + 0.114*b for r, g, b in px]
            bright = sum(1 for v in lum if v > 200)
            dark = sum(1 for r, g, b in px if r < 12 and g < 20 and b < 28)
            return {'n': len(px), 'avg': round(sum(lum) / max(1, len(lum)), 1), 'bright': bright, 'dark': dark, 'max': round(max(lum), 1) if lum else 0}
        except Exception as ex:
            return {'err': str(ex)[:80]}

    viewport_w = 412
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
          let sw = '', tm = '', tc = '', th = '', ds = '', cl = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); tm = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text(); th = await (await fetch('talk.html?t=' + Date.now())).text(); ds = await (await fetch('assets/rk-docscan-v655.js?t=' + Date.now())).text(); cl = await (await fetch('assets/rk-clean-v655.css?t=' + Date.now())).text(); } catch (e) {}
          const iMk = tc.lastIndexOf('v814k —'); const iEnd = iMk >= 0 ? tc.indexOf('/* ══', iMk + 8) : -1; const block = iMk >= 0 ? tc.slice(iMk, iEnd > iMk ? iEnd : undefined) : '';
          return { js, css, camJs, camCss, cache: sw.includes("var CACHE = 'rekka-24h-v815b'"),
            core: sw.includes("'./talk.html?v=815b'") && sw.includes("'./assets/talk-mode.css?v=815b'") && sw.includes("'./assets/talk-mode.js?v=815b'")
              && sw.includes("'./assets/rk-docscan-v655.js?v=815b'") && sw.includes("'./assets/rk-clean-v655.css?v=815b'")
              && sw.includes("'./assets/rk-cctv-v813.css?v=815b'") && sw.includes("'./assets/rk-talk-cam-v803.js?v=815b'"),
            note: sw.indexOf('v814k — ') >= 0,
            bundle: tm.includes('assets/rk-docscan-v655.js?v=815b') && tm.includes('assets/rk-clean-v655.css?v=815b') && tm.includes('assets/rk-cctv-v813.css?v=815b'),
            cssBlock: block,
            marks: {
              jsCover: tm.includes('var sc = Math.max(vw / nw, vh / nh)') && tm.includes('cropR = Math.max(0, dw - vw)') && tm.includes('window.__photoArLayout = { cover: true'),
              jsHud: tm.includes('hudUTx.textContent = \\'\\';') && tm.includes('hudATx.textContent = \\'\\';') && tm.includes('txNode.appendChild(document.createTextNode(t))') && tm.includes('교차 페이드(160ms 지연·이중 줄) 제거'),
              jsShush: tm.includes('var hudBusy = false;') && tm.includes('if (hudBusy) { clearTimeout(showShushCaption._t)') && tm.includes('if (shushCap && !shushCap.hidden) { clearTimeout(showShushCaption._t)'),
              jsBiz: tm.includes('function rkSignupFillFromText(text)') && tm.includes('window.rkSignupFillFromText = rkSignupFillFromText') && tm.includes('window.__talkShopFromScan = {'),
              dsGrid: ds.includes('rkscan-docgrid') && ds.includes('data-fill="calc">표준요금표</button>') && ds.includes('data-fill="consent">구난동의서</button>')
                && ds.indexOf('data-fill="calc"') < ds.indexOf('data-fill="consent"') && ds.indexOf('data-fill="consent"') < ds.indexOf('data-fill="tax"')
                && ds.indexOf('data-fill="tax"') < ds.indexOf('data-fill="car"') && ds.indexOf('data-fill="car"') < ds.indexOf('data-fill="card"')
                && ds.indexOf('data-fill="card"') < ds.indexOf('data-fill="biz"') && ds.includes("kind === 'biz'") && ds.includes('window.rkSignupFillFromText(all)'),
              clGrid: cl.includes('.rkscan-docgrid') && cl.includes('rkscan-col1'),
              htmlNoOld: !th.includes('?v=814j')
            } }; }""")
        _strip = re.sub(r'/\*.*?\*/', '', v0.get('cssBlock') or '', flags=re.S)
        v0['marks']['cssV814k'] = ('v814k —' in (v0.get('cssBlock') or '')) and ('rkscan-docgrid' in (v0.get('cssBlock') or ''))
        v0['marks']['blur0'] = (re.search(r'backdrop-filter\s*:', _strip) is None)
        ok0 = ('talk-mode.js?v=815b' in v0['js'] and 'talk-mode.css?v=815b' in v0['css'] and 'rk-talk-cam-v803.js?v=815b' in v0['camJs'] and 'rk-talk-cam-v803.css?v=815b' in v0['camCss']
              and v0['cache'] and v0['core'] and v0['note'] and v0['bundle'] and all(v0['marks'].values()))
        check('v814k-0 버전 태그: talk.html·talk-mode.css/js?v=815b · rk-talk-cam-v803?v=815b · sw CACHE rekka-24h-v815 + CORE + v814k 주석 · docscan 번들 v814k · cover·HUD 단일노드·shushCap 배타·견인 업체 파싱 코드 · 새 CSS blur 추가 0',
              ok0, {'marks': v0['marks'], 'js': v0['js'][-40:], 'css': v0['css'][-50:], 'camJs': v0['camJs'][-50:], 'cache': v0['cache'], 'core': v0['core'], 'note': v0['note'], 'bundle': v0['bundle']})
        # CSS 직접 확인: .tr-par-img cover · .tr-par-stage 아래 66px · rkd-body padding-top 16
        cssm = pg0.evaluate("""async () => { const tc = await (await fetch('assets/talk-mode.css?t=' + Date.now())).text();
          const cv = tc.match(/\\.tr-par-img\\{[^}]*\\}/) || ['']; const sg = tc.match(/\\.tr-par-stage\\{[^}]*\\}/) || [''];
          return { img: cv[0], stage: sg[0], bodyTop: /tr-docscan-host #rkd-scan \\.rkd-body\\{[^}]*padding:16px 12px 14px/.test(tc) }; }""")
        check('v814k-0b CSS: .tr-par-img { object-fit:cover · object-position:left bottom } · .tr-par-stage 아래 여백 calc(env(safe-area)+66px)(4버튼 띠 자리 제외) · 만능카메라 본문 padding-top 16px',
              ('object-fit:cover !important' in cssm['img']) and ('object-position:left bottom !important' in cssm['img']) and ('66px' in cssm['stage']) and cssm['bodyTop'], cssm)
        ctx0.close()

        # ══════════════════════ 1. 4개 규격: pageerror 0 · 가로 넘침 0 ══════════════════════
        for idx, (name, w, hh) in enumerate(VPS):
            tag = name.split('_')[0]
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t=tag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            m = pg.evaluate("""() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth,
              rootSw: document.getElementById('talkRoot').scrollWidth, rootCw: document.getElementById('talkRoot').clientWidth })""")
            perrs = len([e for e in errs if e.startswith(tag)])
            check('v814k-1%s %s: pageerror 0 · 가로 넘침 0 (문서 %d ≤ 화면 %d · root %d/%d)' % (tag, name, m['sw'], m['iw'], m['rootSw'], m['rootCw']),
                  perrs == 0 and m['sw'] <= m['iw'] + 1 and m['bodySw'] <= m['iw'] + 1 and m['rootSw'] <= m['rootCw'] + 1, {'m': m, 'errs': [e for e in errs if e.startswith(tag)][:2]})
            res_table[name] = {'pageerror': perrs, 'overflowX': m['sw'] - m['iw']}
            ctx.close()

        # ══════════════════════ 2. AR 사진 판독 object-fit:cover ══════════════════════
        MAKE_AR = """(args) => {
          const w = args.w, h = args.h;
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
          c.fillStyle = '#3b6fd4'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#d94b3b'; c.fillRect(0, 0, w, Math.round(h * 0.3));
          c.fillStyle = '#ffffff'; c.font = '900 ' + Math.round(w * 0.03) + 'px sans-serif'; c.fillText('2026.12.20 (일) 18:53:14', Math.round(w * 0.022), h - Math.round(w * 0.07));
          c.font = '700 ' + Math.round(w * 0.022) + 'px sans-serif'; c.fillText('안산시 상록구 부곡동 · 렉카연대 24시 타임마크', Math.round(w * 0.022), h - Math.round(w * 0.02));
          window.__talk.openPhotoAr(cv.toDataURL('image/jpeg', 0.9), { res: { summary: '승용차 뒷바퀴 타이어가 펑크 난 상태로 보입니다. 차량을 안전한 곳으로 옮긴 뒤 점검을 권합니다.', workType: '기타', category: 'general' } });
          return true; }"""
        for (w, hh, ktag) in [(412, 900, '412'), (360, 780, '360')]:
            viewport_w = w
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t='AR' + ktag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            pg.evaluate(MAKE_AR, {'w': 720, 'h': 1280})
            pg.wait_for_timeout(900)
            pg.evaluate("() => { try { window.__talk.photoArLayout(); } catch (e) {} }")
            ar = pg.evaluate("""() => { const q=s=>document.querySelector(s); const R=e=>{ if(!e) return null; const b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; };
              const img=q('#photoArImg'), stg=q('.tr-par-stage'), cap=q('#photoArCap'), bot=q('.tr-par-bot'), cs=getComputedStyle(img), hd=q('#hudSub');
              return { fit: cs.objectFit, pos: cs.objectPosition, stage:R(stg), img:R(img), imgNat:[img.naturalWidth,img.naturalHeight], cap:R(cap), bot:R(bot), lay: window.__photoArLayout||null, vh: innerHeight, vw: innerWidth, state: window.__talk.photoArState() }; }""")
            L = ar['lay'] or {}
            check('v814k-2a[%s] AR 사진 판독: object-fit=cover(%s) · object-position 좌하단(%s) · 스테이지 상단 0 ~ 4버튼 띠 바로 위(간격 %dpx) — 상·하 검은 레터박스 0' % (ktag, ar['fit'], ar['pos'], ar['bot']['t'] - ar['stage']['b']),
                  ar['fit'] == 'cover' and ar['pos'].replace(' ', '') in ('0%100%', 'leftbottom') and ar['stage']['t'] == 0 and abs(ar['bot']['t'] - ar['stage']['b']) <= 1
                  and ar['stage']['h'] == ar['vh'] - (66 if w > 380 else 62) and ar['img'] == ar['stage'] and L.get('cover') is True and L.get('dispW') >= L.get('vw') and L.get('dispH') >= L.get('vh'),
                  {k: ar[k] for k in ['fit', 'pos', 'stage', 'img', 'bot', 'lay']})
            check('v814k-2b[%s] 분석 카드: 보이는 사진(스테이지) 안쪽 우측 상단 · 4버튼 띠 위(카드 아래 %d ≥ 0) · inside=%s · 글씨 잘림 0' % (ktag, (ar['bot']['t'] - 8) - ar['cap']['b'], L.get('inside')),
                  L.get('inside') is True and ar['cap']['t'] >= ar['stage']['t'] and ar['cap']['l'] >= 0 and ar['cap']['r'] <= w and ar['cap']['b'] <= ar['bot']['t'] - 1
                  and ar['cap']['r'] <= ar['stage']['r'] and ar['cap']['l'] >= ar['stage']['l'] and ('권합니다' in ''.join(ar['state'].get('lines') or [])),
                  {'cap': ar['cap'], 'stage': ar['stage'], 'lay': L, 'lines': ar['state'].get('lines')})
            shot = S01 if ktag == '412' else (SHOTS + '/01b_AR사진판독_cover_360x780.png')
            pg.screenshot(path=shot)
            # 픽셀: 상단 가장자리·4버튼 위 가장자리가 사진 색(검은 레터박스 #02060e 아님) · 좌하단 타임마크 흰 글씨 보존
            top = px_stats(shot, (4, 1, w - 8, 6))
            aboveBot = px_stats(shot, (4, ar['bot']['t'] - 8, w - 8, 6))
            stamp = px_stats(shot, (2, ar['bot']['t'] - 66, min(300, w - 4), 58))
            check('v814k-2c[%s] 픽셀 확인: 맨 위(상태바 아래) 평균밝기 %s(%d) · 4버튼 바로 위 평균밝기 %s(%d) — 검은 여백 0 · 하단 타임마크(좌하단 흰 글씨 %d px) 보존' % (ktag, top.get('avg'), top.get('dark', 0), aboveBot.get('avg'), aboveBot.get('dark', 0), stamp.get('bright', 0)),
                  top.get('avg', 0) > 60 and top.get('dark', 999) == 0 and aboveBot.get('avg', 0) > 60 and aboveBot.get('dark', 999) == 0 and stamp.get('bright', 0) > 40,
                  {'top': top, 'aboveBot': aboveBot, 'stamp': stamp})
            if ktag == '412':
                check('v814k 캡처 01 저장: 01_AR사진판독_cover_빈공간제거_412x900.png', os.path.getsize(S01) > 15000, os.path.getsize(S01))
                # 가로 사진(1280x720)도 cover · 위만 잘리고(하단 타임마크 보존) 카드 안전
                pg.evaluate("() => window.__talk.closePhotoAr(true)")
                pg.wait_for_timeout(350)
                pg.evaluate(MAKE_AR, {'w': 1280, 'h': 720})
                pg.wait_for_timeout(900)
                pg.evaluate("() => { try { window.__talk.photoArLayout(); } catch (e) {} }")
                ar2 = pg.evaluate("""() => { const q=s=>document.querySelector(s); const R=e=>{ if(!e) return null; const b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; };
                  return { stage:R(q('.tr-par-stage')), cap:R(q('#photoArCap')), bot:R(q('.tr-par-bot')), lay: window.__photoArLayout||null, vh: innerHeight, vw: innerWidth }; }""")
                L2 = ar2['lay'] or {}
                check('v814k-2d 가로 사진(1280x720) cover: dispW=%s≥vw · dispH=%s≥vh · 넘치는 쪽 잘림(cropR=%s · cropT=%s · 좌하단 고정 → 타임마크 보존) · 카드 스테이지 안쪽 · 4버튼 위 · inside=%s' % (L2.get('dispW'), L2.get('dispH'), L2.get('cropR'), L2.get('cropT'), L2.get('inside')),
                      L2.get('cover') is True and L2.get('dispW', 0) >= L2.get('vw', 1) and L2.get('dispH', 0) >= L2.get('vh', 1) and (L2.get('cropR', 0) + L2.get('cropT', 0)) > 0 and L2.get('cropT', 0) == 0
                      and ar2['cap']['b'] <= ar2['bot']['t'] - 1 and ar2['cap']['r'] <= ar2['stage']['r'] and L2.get('inside') is True,
                      {'lay': L2, 'cap': ar2['cap'], 'bot': ar2['bot'], 'stage': ar2['stage']})
                pg.evaluate("() => window.__talk.closePhotoAr(true)")
            ctx.close()
        viewport_w = 412

        # ══════════════════════ 3. HUD 자막 띠 글자 겹침 0 (유튜브 재생 중 일반 대화) ══════════════════════
        ctx = new_ctx(br, 412, 900)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('HUD:' + str(e)[:240]))
        goto(pg, base_url)
        pg.evaluate("""() => { window.__hudObs = { mut: 0, bothRows: 0, bothText: 0, shushShown: 0 };
          const h = document.querySelector('#hudSub'), u = document.querySelector('#hudUTx'), a = document.querySelector('#hudATx'), sc = document.querySelector('#shushCap');
          const tick = () => { const ud = u.textContent.length > 0, ad = a.textContent.length > 0;
            if (ud && ad) window.__hudObs.bothText++;
            if (getComputedStyle(document.querySelector('#hudU')).display !== 'none' && getComputedStyle(document.querySelector('#hudA')).display !== 'none') window.__hudObs.bothRows++;
            if (sc && !sc.hidden && h.classList.contains('on') && !h.hidden) window.__hudObs.shushShown++; };
          new MutationObserver(() => { window.__hudObs.mut++; tick(); }).observe(h, { childList: true, characterData: true, subtree: true, attributes: true });
        }""")
        def say(txt, wait_ms=1200):
            pg.evaluate("(t) => window.__talk.handleUserText(t, {via:'voice'})", txt)
            pg.wait_for_timeout(150)
            try:
                pg.wait_for_function("() => !window.__talk.state.busy", timeout=12000)
            except Exception:
                pass
            pg.wait_for_timeout(wait_ms)
        say('이선희 소녀의 기도 노래 틀어줘', 1800)
        say('내 말 들려?', 1000)
        hud = pg.evaluate("""() => { const q=s=>document.querySelector(s); const R=e=>{ if(!e) return null; const b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; };
          const h=q('#hudSub'), u=q('#hudUTx'), a=q('#hudATx'), sc=q('#shushCap'), cs=getComputedStyle(h), rs=getComputedStyle(q('#hudA'));
          const hr=R(h), cx=Math.round((hr.l+hr.r)/2), cy=Math.round((hr.t+hr.b)/2);
          const at = document.elementsFromPoint(cx, cy).map(e => (e.id||e.tagName));
          return { view: window.__talk.state.view, on: h.classList.contains('on'), hidden: h.hidden, phase: h.getAttribute('data-phase'), hr: hr,
            uTxt: u.textContent, aTxt: a.textContent, uKids: u.childNodes.length, aKids: a.childNodes.length, uDisp: getComputedStyle(q('#hudU')).display, aDisp: rs.display,
            rowTrans: rs.transitionDuration, bg: cs.backgroundImage, bf: cs.backdropFilter || cs.webkitBackdropFilter,
            scHidden: sc.hidden, scDisp: getComputedStyle(sc).display, scRect: R(sc), scTxt: q('#shushCapText').textContent,
            at: at, obs: window.__hudObs, talkHud: window.__talkHud || null, isYt: !!q('#ytFrame').getAttribute('data-vid') }; }""")
        check('v814k-3a HUD 자막 띠: 유튜브 열림 + “내 말 들려?” → HUD 한 줄(레키 · «%s») · 사용자 줄 빈칸 · 활성 줄만 표시(%s/%s) · 텍스트 노드 1개(a=%d u=%d)' % (hud['aTxt'][:40], hud['uDisp'], hud['aDisp'], hud['aKids'], hud['uKids']),
              hud['on'] is True and hud['phase'] == 'ai' and hud['aTxt'] == AI_REPLY and hud['uTxt'] == '' and hud['aDisp'] == 'flex' and hud['uDisp'] == 'none'
              and hud['aKids'] == 1 and hud['uKids'] == 0, {k: hud[k] for k in ['phase', 'uTxt', 'aTxt', 'uKids', 'aKids', 'uDisp', 'aDisp']})
        check('v814k-3b HUD 글자 겹침 0: 동시에 두 줄 표시 0회(bothRows=%d) · 두 줄에 글씨 동시 0회(bothText=%d) · 교차 페이드 transition 0(%s) · HUD 와 🤫 자막 띠 동시 표시 0회(shushShown=%d, #shushCap hidden=%s display=%s)' %
              (hud['obs']['bothRows'], hud['obs']['bothText'], hud['rowTrans'], hud['obs']['shushShown'], hud['scHidden'], hud['scDisp']),
              hud['obs']['bothRows'] == 0 and hud['obs']['bothText'] == 0 and hud['rowTrans'] in ('0s', '0s, 0s', '0s,0s') and hud['obs']['shushShown'] == 0
              and (hud['scHidden'] is True or hud['scDisp'] == 'none'), {'obs': hud['obs'], 'scHidden': hud['scHidden'], 'scDisp': hud['scDisp'], 'rowTrans': hud['rowTrans']})
        check('v814k-3c HUD 띠 한 자리에 한 줄만: #shushCap hidden=%s display=%s rect=%s(보이는 넓이 0) · 띠 배경 알파 .94/.98(뒤 화면 제목 비침 방지 · %s) · blur 0(%s)' % (hud['scHidden'], hud['scDisp'], hud['scRect'], (hud['bg'] or '')[:70], hud['bf']),
              (hud['scHidden'] is True or hud['scDisp'] == 'none') and (hud['scRect'] is None or hud['scRect']['h'] == 0) and ('.94' in hud['bg'] or '0.94' in hud['bg']) and hud['bf'] in ('none', None),
              {'scHidden': hud['scHidden'], 'scDisp': hud['scDisp'], 'scRect': hud['scRect'], 'bg': hud['bg'], 'bf': hud['bf']})
        pg.screenshot(path=S02)
        check('v814k 캡처 02 저장: 02_HUD자막_글자겹침0_412x900.png', os.path.getsize(S02) > 15000, os.path.getsize(S02))
        # 사용자→레키 즉시 교체 · 빠른 연속 교체에도 두 줄 동시 표시 0
        sw2 = pg.evaluate("""async () => { const q=s=>document.querySelector(s); const h=q('#hudSub'), u=q('#hudUTx'), a=q('#hudATx');
          window.__talk.hudShow('user', '테스트 사용자 말'); const mid1 = { u: u.textContent, a: a.textContent, uDisp: getComputedStyle(q('#hudU')).display, aDisp: getComputedStyle(q('#hudA')).display };
          window.__talk.hudShow('ai', '테스트 레키 답변'); const mid2 = { u: u.textContent, a: a.textContent, uDisp: getComputedStyle(q('#hudU')).display, aDisp: getComputedStyle(q('#hudA')).display };
          await new Promise(r => setTimeout(r, 220));
          const mid3 = { u: u.textContent, a: a.textContent, uKids: u.childNodes.length, aKids: a.childNodes.length };
          return { mid1, mid2, mid3, obs: window.__hudObs }; }""")
        check('v814k-3d 즉시 교체(지연 0): 사용자 줄 표시 중 레키 답변 오면 즉시 사용자 줄 비움 · 레키 줄 1줄만(«%s») · 220ms 뒤에도 한 줄만 · 동시 표시 %d회' % (sw2['mid2']['a'], sw2['obs']['bothRows'] + sw2['obs']['bothText']),
              sw2['mid1']['u'] == '테스트 사용자 말' and sw2['mid1']['uDisp'] == 'flex' and sw2['mid2']['u'] == '' and sw2['mid2']['a'] == '테스트 레키 답변'
              and sw2['mid2']['uDisp'] == 'none' and sw2['mid2']['aDisp'] == 'flex' and sw2['mid3']['a'] == '테스트 레키 답변' and sw2['mid3']['uKids'] == 0 and sw2['obs']['bothRows'] == 0 and sw2['obs']['bothText'] == 0, sw2)
        # HUD 가 내려간 뒤에는 🤫 자막 띠가 원래대로 동작(회귀 0)
        fb = pg.evaluate("""async () => { const q=s=>document.querySelector(s); window.__talk.hudHide(); await new Promise(r => setTimeout(r, 420));
          window.__talk.showShushCaption('🤫 조용히 글씨로만 답해요 테스트'); await new Promise(r => setTimeout(r, 100));
          const sc = q('#shushCap'); const r1 = { hidden: sc.hidden, disp: getComputedStyle(sc).display, txt: q('#shushCapText').textContent };
          window.__talk.exitShush('test'); return r1; }""")
        check('v814k-3e 회귀: HUD 가 내려간(홈 등) 뒤에는 #shushCap(🤫 자막 띠) 정상 표시(«%s» · hidden=%s)' % (fb['txt'], fb['hidden']),
              fb['hidden'] is False and fb['disp'] != 'none' and '조용히 글씨로만' in fb['txt'], fb)
        ctx.close()

        # ══════════════════════ 4. 만능카메라 — 5열 2분할 · 상단 여백 · 사업자등록증 → 견인 업체 ══════════════════════
        for (w, hh, ktag) in [(360, 780, '360'), (412, 900, '412')]:
            viewport_w = w
            ctx = new_ctx(br, w, hh)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, t='DS' + ktag: errs.append(t + ':' + str(e)[:240]))
            goto(pg, base_url)
            pg.evaluate("() => window.__talk.openTalkBundle('docscan')")
            for _ in range(70):
                if pg.evaluate("() => typeof window.rkDocScan === 'function'"):
                    break
                pg.wait_for_timeout(150)
            pg.wait_for_timeout(1100)
            pg.evaluate("() => { const ap=document.getElementById('appPane')||document.querySelector('.tr-app'); ap.style.height='62%'; }")
            pg.wait_for_timeout(700)
            dd = pg.evaluate("""() => { const q=s=>document.querySelector(s); const R=e=>{ if(!e) return null; const b=e.getBoundingClientRect(); return {t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width),h:Math.round(b.height)}; };
              const hd=q('#rkd-scan .rkd-hd'), bd=q('#rkd-scan .rkd-body'), cam=q('#rkscan-cam'), gal=q('#rkscan-gal'), grid=q('.rkscan-docgrid');
              const lines = e => { const r=document.createRange(); r.selectNodeContents(e); return Array.from(r.getClientRects()).filter(x=>x.width>2&&x.height>2).length; };
              const btns = Array.from(document.querySelectorAll('#rkscan-fill .rkd-btn'));
              return { view: window.__talk.state.view, host: q('#rkd-scan') && q('#rkd-scan').parentElement.id, hd: R(hd), cam: R(cam), gal: R(gal), gap: Math.round(cam.getBoundingClientRect().top - hd.getBoundingClientRect().bottom),
                hdPos: getComputedStyle(hd).position, hdZ: parseInt(getComputedStyle(hd).zIndex || '0', 10), hdBg: getComputedStyle(hd).backgroundColor, bdPad: getComputedStyle(bd).paddingTop, bdScroll: bd.scrollTop,
                grid: R(grid), gcols: getComputedStyle(grid).gridTemplateColumns.split(' ').length, cols: getComputedStyle(grid).gridTemplateColumns,
                order: btns.map(b => b.getAttribute('data-fill')), labels: btns.map(b => b.textContent.trim()),
                btns: btns.map(b => ({ txt: b.textContent.trim(), fill: b.getAttribute('data-fill'), r: R(b), sw: b.scrollWidth, cw: b.clientWidth, sh: b.scrollHeight, ch: b.clientHeight, lines: lines(b), ws: getComputedStyle(b).whiteSpace })),
                fillTtl: (q('.rkscan-fill-ttl')||{}).textContent || '' }; }""")
            okLab = all(b['lines'] == 1 and b['ws'] == 'nowrap' and b['sw'] <= b['cw'] + 1 and b['sh'] <= b['ch'] + 1 and b['r']['w'] > 20 and b['r']['l'] >= 8 and b['r']['r'] <= w - 8 for b in dd['btns'])
            check('v814k-4a[%s] 만능카메라: 상단 여백 — 헤더↔«사진 찍기/갤러리에서 고르기» 간격 %dpx(≥20) · 본문 padding-top %s · 헤더 불투명(%s · %s · z%s) · 스크롤 상단 %d' %
                  (ktag, dd['gap'], dd['bdPad'], dd['hdPos'], dd['hdBg'], dd['hdZ'], dd['bdScroll']),
                  dd['view'] == 'docscan' and dd['host'] == 'docscanHost' and dd['gap'] >= 20 and float(str(dd['bdPad']).replace('px', '') or 0) >= 14
                  and dd['hdBg'] in ('rgb(255, 255, 255)', 'rgba(255, 255, 255, 1)') and dd['hdPos'] in ('relative', 'sticky') and dd['hdZ'] >= 2, dd)
            check('v814k-4b[%s] 5열 배치: 1열 위/아래 2분할 «표준요금표»·«구난동의서» + «세금계산서»·«내 차 등록»·«명함»·«사업자등록증» (DOM 순서 %s · grid %d열 %s)' %
                  (ktag, dd['order'], dd['gcols'], dd['cols']),
                  dd['order'] == ['calc', 'consent', 'tax', 'car', 'card', 'biz'] and dd['labels'] == ['표준요금표', '구난동의서', '세금계산서', '내 차 등록', '명함', '사업자등록증']
                  and dd['gcols'] == 5 and dd['fillTtl'] == '이 글자를 어느 문서에 넣을까요', {'order': dd['order'], 'labels': dd['labels'], 'gcols': dd['gcols'], 'cols': dd['cols']})
            B = {b['fill']: b for b in dd['btns']}
            col1 = B['calc']['r']; col1b = B['consent']['r']
            right = [B[k]['r'] for k in ['tax', 'car', 'card', 'biz']]
            cond4 = (col1['b'] <= col1b['t'] + 1 and abs(col1['l'] - col1b['l']) <= 1 and abs(col1['w'] - col1b['w']) <= 1 and abs(col1['r'] - col1b['r']) <= 1
                     and all(abs(r['t'] - col1['t']) <= 1 for r in right) and all(r['l'] >= col1['r'] + 1 for r in right)
                     and all(right[i]['r'] <= right[i + 1]['l'] + 1 for i in range(3)) and len(set(r['l'] for r in right)) == 4
                     and abs(col1b['b'] - right[0]['b']) <= 1 and abs(col1['t'] - right[0]['t']) <= 1)
            check('v814k-4c[%s] 첫 열 위/아래 2분할(표준요금표 위 %d~%d / 구난동의서 아래 %d~%d 같은 폭 %d) + 옆 4칸 나란히(좌표 %s) 한 줄 · 줄바꿈/잘림 0 (scrollW≤clientW, lines=1)' %
                  (ktag, col1['t'], col1['b'], col1b['t'], col1b['b'], col1['w'], [r['l'] for r in right]),
                  cond4 and okLab, {'btns': dd['btns'], 'cond4': cond4, 'okLab': okLab})
            shot = S04 if ktag == '360' else None
            if shot:
                pg.screenshot(path=shot)
                check('v814k 캡처 04 저장: 04_만능카메라_5열_360x780.png', os.path.getsize(shot) > 15000, os.path.getsize(shot))
            if ktag == '412':
                pg.evaluate("""(t) => { const tx=document.querySelector('#rkscan-tx'); tx.value = t; const bd=document.querySelector('#rkscan-body'); bd.scrollTop = bd.scrollHeight; }""", BIZ)
                pg.wait_for_timeout(300)
                pg.screenshot(path=S03)
                pg.click('#rkscan-fill [data-fill="biz"]')
                pg.wait_for_timeout(900)
                biz = pg.evaluate("""() => { const q=s=>document.querySelector(s); const su=q('#signupPanel');
                  return { open: !!(su && !su.hidden), title: (q('#suTitle')||{}).textContent || '', tab: ((q('.tr-su-tab.on')||{}).textContent||'').trim(),
                    vals: su ? Array.from(su.querySelectorAll('[data-suf]')).reduce((o,i)=>{o[i.getAttribute('data-suf')]=i.value;return o;},{}) : null,
                    ocr: window.__talkSignupOcr || null, scan: window.__talkShopFromScan || null, ocrBox: (q('#suOcrBox')||{}).textContent || '',
                    isOcr: su ? Array.from(su.querySelectorAll('.tr-su-f.is-ocr')).map(x => x.getAttribute('data-suf-l')) : [],
                    view: window.__talk.state.view, scanOpen: !!window.__talkDocScanOpen, scanHidden: q('#rkd-scan') ? q('#rkd-scan').hidden : null }; }""")
                v = biz['vals'] or {}
                check('v814k-4d «사업자등록증» 탭 → 내 차 정보 → 견인 업체 탭으로 바로 연결(열림 %s · 제목 «%s» · 탭 «%s») · 스캔 글자 suOcrExtract 파싱 반영(상호 %s · 대표 %s · 연락처 %s · 지역 %s · 사업자번호 %s · 업종 %s)' %
                      (biz['open'], biz['title'], biz['tab'], v.get('name'), v.get('ceo'), v.get('tel'), v.get('area'), v.get('no'), v.get('kind')),
                      biz['open'] and biz['title'] == '내 차 정보' and '견인 업체' in biz['tab'] and biz['view'] == 'home' and biz['scanOpen'] is False
                      and v.get('name') == '행복렉카' and v.get('ceo') == '홍길동' and v.get('tel') == '031-123-4567' and v.get('area') == '경기 안산'
                      and v.get('no') == '123-45-67890' and '운수업' in (v.get('kind') or '') and '견인' in (v.get('kind') or ''),
                      {'v': v, 'open': biz['open'], 'title': biz['title'], 'tab': biz['tab'], 'view': biz['view'], 'scanOpen': biz['scanOpen']})
                check('v814k-4e «사업자등록증» 파싱 결과 6칸 자동 강조(.is-ocr %s) · «✅ 6개 칸 자동 입력 완료» 상자(%s) · __talkShopFromScan.applied=%s' %
                      (biz['isOcr'], biz['ocrBox'][:30], (biz['scan'] or {}).get('applied')),
                      sorted(biz['isOcr']) == ['area', 'ceo', 'kind', 'name', 'no', 'tel'] and '6개 칸 자동 입력 완료' in biz['ocrBox']
                      and sorted((biz['scan'] or {}).get('applied') or []) == ['area', 'ceo', 'kind', 'name', 'no', 'tel']
                      and (biz['ocr'] or {}).get('filled') and len(biz['ocr']['filled']) == 6, {'isOcr': biz['isOcr'], 'ocrBox': biz['ocrBox'], 'scan': biz['scan'], 'ocr': biz['ocr']})
                pg.screenshot(path=S03)
                check('v814k 캡처 03 저장: 03_만능카메라_5열_2분할_사업자등록증_412x900.png', os.path.getsize(S03) > 15000, os.path.getsize(S03))
            ctx.close()
        viewport_w = 412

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
            check('v814k-5 LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 수정 프론트 파일 전부' % len(files), all(x is True for x in hres.values()), hres)

        pep = [e for e in errs if any(e.startswith(p) for p in ('V0:', 'AR', 'HUD:', 'DS', '01', '02', '03', '04'))]
        check('v814k-6 pageerror 총 0 (전 컨텍스트)', len(errs) == 0, errs[:4])

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE ' + json.dumps(res_table, ensure_ascii=False), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
