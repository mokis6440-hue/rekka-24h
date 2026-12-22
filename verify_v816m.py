# -*- coding: utf-8 -*-
"""v816m 검증 — 33차 미리보기(로컬 전용 · 커밋·배포 0건)
  ① 앱 안 «사용설명서»(rk-v816m.css/js) — 승인 시안 01 그대로: 밝은 유리 · 3D WebP · Pretendard
     · 필수 권한 3가지 + [권한 한 번에 확인] → v816l 권한 팝업(3가지)
     · 전체 공개 목차 21개(홈 10 + 상단 바·폴더·음성 11) + 실시간·음성 핵심 2 — [자세히 ›] = guide/<slug>.html
     · 🔒 관리자 전용 설명서(잠금) — PIN 4984 전/후(전: 내용 0 · 오답 거부 · 후: 전용 안내 5개)
  ② 홈페이지 상세 가이드 guide/index.html + 공개 21 + 핵심 2 = 24쪽 — 링크 전수 200 OK · 구버전 문자열(v794 등) 0 · 관리자 상세 노출 0
     · 모든 화면 자산은 16:9 정방향(1280×720) · 회전/잘림 0
  ③ 고급 팜플렛 PNG · 살아 움직이는 MP4(10~15초 · H.264/yuv420p) · 대표 캡처 4종
  ④ 6규격 × 큰글씨/스마트 × 라이트/다크 = 24/24 PASS · FAIL 0
  사용: python3 verify_v816m.py [static|guide|manual|admin|matrix|shots|all]
         LIVE=1 python3 verify_v816m.py [static|guide|manual|admin|matrix|shots|live|all]
         (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=816m + CDN sha256 + sw.js CACHE 폴링)
  산출물: /workspace/shots/v816m_preview/ · /workspace/shots/v816m/result_v816m.json
          LIVE /workspace/shots/v816m_live/ (대표 라이브 캡처 2장 + result_v816m_live.json)
"""
import os, sys, io, json, time, threading, functools, re, subprocess, urllib.request, urllib.parse, html, hashlib, glob
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE
sys.path.insert(0, ROOT)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import verify_v807i as base, verify_v815g as V, verify_v815l as VL, _pw

PORT = 8995
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
LIVE_SHOTS = '/workspace/shots/v816m_live'
PREV_LOCAL = '/workspace/shots/v816m_preview'
SHOTS = LIVE_SHOTS if LIVE else '/workspace/shots/v816m'
PREV = LIVE_SHOTS if LIVE else PREV_LOCAL
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
VPS = [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
GUIDE = os.path.join(ROOT, 'guide')
BASE_URL = (LIVE_BASE + 'talk.html?v=816m&dev=4984') if LIVE else ('http://127.0.0.1:%d/talk.html?v=816m&dev=4984' % PORT)
HEAD_BEFORE = '8366ebd'
HDR = {'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'}
APP_ROOT = LIVE_BASE if LIVE else ('http://127.0.0.1:%d/' % PORT)


def deploy_files():
    """이번 33차 v816m 배포 파일 목록 (저장소 상대경로)."""
    fs = ['talk.html', 'sw.js', 'assets/rk-v816m.css', 'assets/rk-v816m.js', 'verify_v816m.py']
    fs += ['assets/fonts/rk-pretendard-%s.woff2' % w for w in ('500', '600', '700', '900')]
    for dp, dn, fn in os.walk(GUIDE):
        for f in fn:
            fs.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))
    return sorted(fs)
FONT900 = '/workspace/fonts/NotoSansKR-900.ttf'
FB = '/workspace/tmp/render-billing/fonts'

SLUGS_HOME = ['signup', 'notice-tv', 'dispatch', 'camera', 'fare', 'youtube', 'cctv', 'docscan', 'manual', 'feedback']
SLUGS_UI = ['map', 'consent', 'feedoc', 'weather', 'rekki-talk', 'move', 'multi', 'karaoke', 'naver', 'life', 'official']
SLUGS_CORE = ['livenews', 'voice-room']
SLUGS = SLUGS_HOME + SLUGS_UI + SLUGS_CORE
ADMIN_BANNED = ['ERP 등록', '물류 관제', '청구/정산', '내 작업일보', '전국 관제', '라이드 ERP', '회원결재', '회원 정산']
fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)


def rd(p):
    return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()


_httpd = None
def ensure_server():
    global _httpd
    if _httpd is None:
        _httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=_httpd.serve_forever, daemon=True).start()
    return _httpd


def http_get(url):
    try:
        rq = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        r = urllib.request.urlopen(rq, timeout=20)
        data = r.read()
        return r.status, len(data), data
    except Exception as e:
        return 0, 0, b''


def wait(pg, expr, tries=80, step=150):
    for _ in range(tries):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False


def mk_ctx(br, w=412, h=900, scheme='light', mode='big', perms=None, st=None):
    mobile = (w < 900)
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=(perms if perms is not None else ['geolocation', 'microphone']),
                         geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul', color_scheme=scheme,
                         locale='ko-KR',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36'
                                     if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'))
    st = st if st is not None else {}
    hnd = VL.make_h(st)
    for pat in V.PATTERNS:
        ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    if mode in ('big', 'smart'):
        ctx.add_init_script("try{localStorage.setItem('rk_ui_mode_v1','%s');}catch(e){}" % mode)
    return ctx, st


def open_app(br, w=412, h=900, scheme='light', mode='big', perms=None, st=None, clear_admin=True):
    ctx, st = mk_ctx(br, w, h, scheme, mode, perms, st)
    if clear_admin:
        ctx.add_init_script("try{localStorage.removeItem('rk_admin_key_v1');}catch(e){}")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE_URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=(90000 if LIVE else 60000))
    ok = wait(pg, "()=>!!(window.__talk && window.__talk.openView && window.__rk816m && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", (140 if LIVE else 100), (250 if LIVE else 200))
    pg.wait_for_timeout(500)
    return ctx, pg, errs, st, ok


# ══════════════════════════════════════════════════════════════════════════════
# A. static
# ══════════════════════════════════════════════════════════════════════════════
def static_checks(out):
    print('\n=== A. 정적 — 파일 · sw v816m · 구버전/관리자 문자열 0 · 16:9 자산 ===', flush=True)
    need = ['assets/rk-v816m.css', 'assets/rk-v816m.js', 'talk.html', 'sw.js'] \
        + ['assets/fonts/rk-pretendard-%s.woff2' % w for w in ('500', '600', '700', '900')] \
        + ['guide/assets/guide.css', 'guide/index.html'] + ['guide/%s.html' % s for s in SLUGS] \
        + ['guide/assets/shots/%s.webp' % n for n in ('home', 'cctv', 'route', 'fee', 'simpfee', 'docset', 'multi', 'reel', 'signup', 'dispatch', 'karaoke', 'life', 'manual', 'voice', 'voice_doc', 'daily', 'feedback')]
    miss = [f for f in need if not os.path.exists(os.path.join(ROOT, f))]
    check('A1 필수 파일 존재 — rk-v816m.css/js · Pretendard 4 · guide 24쪽 · 16:9 화면 17장', not miss, miss[:5])
    th = rd('talk.html')
    check('A2 talk.html — v816m css/js 연결', 'assets/rk-v816m.css?v=816m' in th and 'assets/rk-v816m.js?v=816m' in th)
    sw = rd('sw.js')
    check("A3 sw.js — CACHE 'rekka-24h-v816m' · CORE 에 rk-v816m · fonts · guide/index.html",
          "var CACHE = 'rekka-24h-v816m'" in sw and './assets/rk-v816m.css?v=816m' in sw and './assets/rk-v816m.js?v=816m' in sw
          and './assets/fonts/rk-pretendard-900.woff2' in sw and './guide/index.html' in sw)
    # guide html checks
    gfiles = sorted(f for f in os.listdir(GUIDE) if f.endswith('.html'))
    check('A4 guide HTML 24쪽 (index + 21 + 2)', len(gfiles) == 24 and 'index.html' in gfiles and all((s + '.html') in gfiles for s in SLUGS), len(gfiles))
    stale, banned, bad_place = [], [], []
    for f in gfiles:
        s = io.open(os.path.join(GUIDE, f), encoding='utf-8').read()
        for m in re.finditer(r'(?<![A-Za-z0-9])v\d{2,4}[a-z]?(?![A-Za-z0-9])', s):
            stale.append((f, m.group(0)))
        for w in ADMIN_BANNED:
            if w in s:
                banned.append((f, w))
        for w in ('순천봉산', 'v783-cctv-live', '서서울영업소'):
            if w in s:
                bad_place.append((f, w))
        for w in ('v794', 'v783', 'v770'):
            if w in s:
                stale.append((f, w))
    check('A5 guide 24쪽 구버전 문자열(v794 등) 0건', not stale, stale[:5])
    check('A6 guide 24쪽 관리자 상세·PIN 문자열 0건 (공개 HTML 노출 금지)', not banned, banned[:5])
    check('A7 guide 24쪽 어색한 지명/옛 캡처(순천봉산·v783-cctv-live·서서울영업소) 0건', not bad_place, bad_place[:5])
    cctv = rd('guide/cctv.html')
    check('A8 guide/cctv.html — «서해안선 순산터널» 정정 · «최신 신기능» 메뉴(구버전 v794 0) · 실시간 도로 영상',
          '서해안선 순산터널' in cctv and '최신 신기능' in cctv and 'v794' not in cctv)
    nav_ok = all('최신 신기능' in rd(os.path.join('guide', f)) for f in gfiles)
    check('A9 guide 24쪽 모두 상단 메뉴 «최신 신기능»', nav_ok)
    # 16:9 screens
    badratio = []
    for n in ('home', 'cctv', 'route', 'fee', 'simpfee', 'docset', 'multi', 'reel', 'signup', 'dispatch', 'karaoke', 'life', 'manual', 'voice', 'voice_doc', 'daily', 'feedback'):
        p = os.path.join(GUIDE, 'assets', 'shots', n + '.webp')
        try:
            im = Image.open(p)
            if im.size != (1280, 720):
                badratio.append((n, im.size))
        except Exception as e:
            badratio.append((n, str(e)[:40]))
    check('A10 guide 화면 자산 17장 — 모두 1280×720 (16:9 정방향 · 가로)', not badratio, badratio[:4])
    css = rd('guide/assets/guide.css')
    sf_rot = re.search(r'\.screen-frame[^{]*\{[^}]*rotate', css)
    check('A11 guide.css — 화면 프레임(.screen-frame) 회전 0 · 16:9 aspect-ratio · contain',
          (not sf_rot) and 'aspect-ratio:16/9' in css and 'object-fit:contain' in css, bool(sf_rot))
    # app manual strings
    mjs = rd('assets/rk-v816m.js')
    miss_slug = [s for s in SLUGS if ("'" + s + "'") not in mjs]
    check('A12 rk-v816m.js — 공개 21+2 slug 모두 정의', not miss_slug, miss_slug[:5])
    check('A13 rk-v816m.js — 옛 지명·구버전 캡처 0', all(w not in mjs for w in ('순천봉산', 'v783-cctv-live')))
    # mp4 / pamphlet
    mp4 = PREV_LOCAL + '/04_사용설명서_안내_미리보기_v816m.mp4'
    png = PREV_LOCAL + '/03_렉카연대_24시_최신_팜플렛_v816m.png'
    okm = os.path.exists(mp4) and os.path.exists(png) and os.path.getsize(png) > 300000
    check('A14 팜플렛 PNG · MP4 존재', okm, {'png': os.path.getsize(png) if os.path.exists(png) else 0, 'mp4': os.path.getsize(mp4) if os.path.exists(mp4) else 0})
    if os.path.exists(mp4):
        try:
            pr = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,pix_fmt,width,height,r_frame_rate','-show_entries','format=duration','-of','json', mp4], capture_output=True, text=True)
            j = json.loads(pr.stdout)
            st = j['streams'][0]; dur = float(j['format']['duration'])
            out['mp4'] = {'codec': st.get('codec_name'), 'pix': st.get('pix_fmt'), 'w': st.get('width'), 'h': st.get('height'), 'dur': dur}
            check('A15 MP4 ffprobe — H.264 · yuv420p · 1280×720 · 10~15초',
                  st.get('codec_name') == 'h264' and st.get('pix_fmt') == 'yuv420p' and st.get('width') == 1280 and st.get('height') == 720 and 10.0 <= dur <= 15.0, out['mp4'])
        except Exception as e:
            check('A15 MP4 ffprobe — H.264 · yuv420p · 1280×720 · 10~15초', False, repr(e)[:120])
    if os.path.exists(png):
        im = Image.open(png)
        out['pamphlet'] = im.size
        check('A16 팜플렛 PNG — A4 세로 비율(1240×1754)', abs(im.size[0] / im.size[1] - 1240 / 1754) < 0.01, im.size)
    if LIVE:
        try:
            depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
            dmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s', depc], text=True).strip()
            cf = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
            stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
            mods = [l[3:].strip() for l in stt.splitlines() if l and not l.startswith('??')]
            exp = deploy_files()
            out['deploy_commit'] = depc; out['commit_files'] = cf
            check('A17 LIVE 배포 커밋 반영 — %s (%s) · 커밋 파일 = 기대 %d종' % (depc, dmsg[:60], len(exp)),
                  ('v816m' in dmsg) and (depc != HEAD_BEFORE) and sorted(cf) == exp, {'msg': dmsg[:140], 'cf': len(cf), 'exp': len(exp),
                  'missing': [f for f in exp if f not in cf][:5], 'extra': [f for f in cf if f not in exp][:5]})
            check('A18 LIVE 커밋 — talk.html·sw.js·rk-v816m.css/js·Pretendard 4·guide 56·verify_v816m.py 만 포함 · worker.js/index.html 등 무관 파일 0 · 작업트리 추적 수정 0',
                  sorted(cf) == exp and len(mods) == 0 and not any(('worker' in f or f == 'index.html' or 'rk-v816l' in f) for f in cf), {'mods': mods[:6]})
        except Exception as e:
            check('A17 LIVE 배포 커밋 확인', False, str(e)[:140])


# ══════════════════════════════════════════════════════════════════════════════
# B. guide link crawl + rendering
# ══════════════════════════════════════════════════════════════════════════════
def guide_checks(br, out, shot=True):
    print('\n=== B. 홈페이지 상세 가이드 — 링크 전수 200 OK · 렌더 검사 ===', flush=True)
    if not LIVE:
        ensure_server()
    gfiles = sorted(f for f in os.listdir(GUIDE) if f.endswith('.html'))
    total = 0
    broken = []
    checked = {}
    gbase = APP_ROOT + 'guide/'
    for f in gfiles:
        s = io.open(os.path.join(GUIDE, f), encoding='utf-8').read()
        refs = re.findall(r'(?:href|src)="([^"]+)"', s)
        for r in refs:
            if r.startswith(('http://', 'https://', 'tel:', 'mailto:', '#', 'data:')):
                continue
            base_url = gbase + f
            url = urllib.parse.urljoin(base_url, r.split('#')[0])
            if url in checked:
                code = checked[url]
            else:
                code, ln, _ = http_get(url + ('?cb=%d' % int(time.time() * 1000) if LIVE else ''))
                checked[url] = code
            total += 1
            if code != 200:
                broken.append((f, r, code))
    out['guide_links'] = {'total': total, 'unique': len(checked), 'broken': broken[:10]}
    check('B1 guide 24쪽 내부 링크 전수 200 OK (총 %d개 · 고유 %d)' % (total, len(checked)), len(broken) == 0 and total > 200, broken[:6])
    # 앱 자세히 › 23 링크 → 200
    app_bad = []
    for s in SLUGS:
        code, ln, data = http_get(gbase + s + '.html' + ('?cb=%d' % int(time.time() * 1000) if LIVE else ''))
        if code != 200 or ln < 3000:
            app_bad.append((s, code, ln))
    code, ln, data = http_get(gbase + 'index.html' + ('?cb=%d' % int(time.time() * 1000) if LIVE else ''))
    check('B2 앱 [자세히 ›] 21+2 링크(guide/<slug>.html) + guide/index.html 전수 200 OK', not app_bad and code == 200, app_bad[:5])
    # 핵심 페이지 렌더 검사 (1280·412)
    rctx = br.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, locale='ko-KR')
    rp = rctx.new_page()
    rerrs = []
    rp.on('pageerror', lambda e: rerrs.append(str(e)[:150]))
    bad_pages = []
    for s in ['index', 'cctv', 'voice-room', 'manual', 'dispatch', 'signup']:
        for (w, h) in ((1280, 900), (412, 900)):
            rp.set_viewport_size({'width': w, 'height': h})
            rp.goto(gbase + '%s.html' % s + ('?cb=%d' % int(time.time() * 1000) if LIVE else ''), wait_until='load', timeout=(60000 if LIVE else 30000))
            rp.wait_for_timeout(250)
            rp.evaluate("() => document.fonts.ready")
            d = rp.evaluate("""()=>{
              const imgs=[...document.images].map(i=>({ok:i.complete&&i.naturalWidth>0, nw:i.naturalWidth, nh:i.naturalHeight, r:(i.getBoundingClientRect().width/i.getBoundingClientRect().height)}));
              const sf=[...document.querySelectorAll('.screen-frame img')].map(i=>{const cs=getComputedStyle(i); const r=i.getBoundingClientRect(); return {tf:cs.transform, ratio:r.width/r.height, nw:i.naturalWidth, nh:i.naturalHeight};});
              const badclip=[]; document.querySelectorAll('.rel .rt b, .idx-card .rt b, .hcopy h1, .step h3, .fcard b, .float-chip b, .btn').forEach(e=>{ if(e.scrollWidth>e.clientWidth+1) badclip.push((e.className||e.tagName)+':'+Math.round(e.scrollWidth)+'>'+Math.round(e.clientWidth)); });
              return {sw:document.documentElement.scrollWidth, vw:innerWidth, badimg:imgs.filter(i=>!i.ok).length, sf, badclip};
            }""")
            if d['sw'] > d['vw'] + 1 or d['badimg'] or d['badclip'] or any(sf['tf'] != 'none' or abs(sf['ratio'] - 16 / 9) > 0.03 or sf['nw'] != 1280 or sf['nh'] != 720 for sf in d['sf']):
                bad_pages.append((s, w, d))
    check('B3 guide 핵심 6쪽 × 1280/412 — 가로 넘침 0 · 이미지 전부 로드 · 16:9 정방향(회전 없음) · 글씨 잘림 0', not bad_pages, bad_pages[:2])
    check('B4 guide 페이지 오류 0', len(rerrs) == 0, rerrs[:2])
    rctx.close()

    if shot:
        # 02_홈페이지_상세가이드_v816m.png — guide/cctv.html 전체 페이지 + 캡션 바
        c2 = br.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, locale='ko-KR')
        p2 = c2.new_page()
        p2.goto(APP_ROOT + 'guide/cctv.html' + ('?cb=%d' % int(time.time() * 1000) if LIVE else ''), wait_until='load', timeout=(60000 if LIVE else 30000))
        p2.wait_for_timeout(500)
        p2.evaluate("() => document.fonts.ready")
        # open first FAQ for a richer shot
        p2.evaluate("()=>{ var f=document.querySelector('details.faq'); if(f) f.open=true; }")
        p2.wait_for_timeout(200)
        raw = RAW + '/guide_cctv_full.png'
        p2.screenshot(path=raw, full_page=True)
        c2.close()
        im = Image.open(raw).convert('RGB')
        W, H = im.size
        CAP_H = 46
        cap = ('[LIVE] 실서버 rekka24h.kr/rekka-24h/guide/cctv.html · ' if LIVE else '') + '앱 사용설명서 [고속도로·국도 CCTV · 자세히 ›] → 홈페이지 상세 가이드 (guide/cctv.html) · 16:9 정방향 앱 화면'
        canvas = Image.new('RGB', (W, H + CAP_H), '#0f2743')
        canvas.paste(im, (0, 0))
        d = ImageDraw.Draw(canvas)
        fs = 16
        while True:
            f = ImageFont.truetype(fb(700), fs)
            if d.textlength(cap, font=f) <= W - 40 or fs <= 10:
                break
            fs -= 1
        d.rectangle([0, H, W, H + CAP_H - 1], fill='#0f2743')
        d.text((20, H + (CAP_H - fs) / 2 - 1), cap, fill='#ffffff', font=f)
        outp = PREV + ('/02_홈페이지_상세가이드_라이브.png' if LIVE else '/02_홈페이지_상세가이드_v816m.png')
        canvas.save(outp, optimize=True)
        out['shot02'] = outp
        print('  saved', outp, canvas.size, flush=True)


def fb(w):
    return os.path.join(FB, '%d-Pretendard-%s.otf' % (w, {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'Bold', 900: 'Bold'}[w]))


# ══════════════════════════════════════════════════════════════════════════════
# C. manual UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
MANUAL_JS = r"""()=>{
  const q=s=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s));
  const m=document.getElementById('rk816mManual'); const g=document.getElementById('talkGuide');
  if(!m) return {exists:false};
  const rows=qa('#rk816mManual .m-row').map(a=>({slug:a.getAttribute('data-slug'), href:a.getAttribute('href'), target:a.getAttribute('target'), t:(a.querySelector('.m-tx b')||{}).textContent||'', detail:(a.querySelector('.m-detail')||{}).textContent||''}));
  const feats=qa('#rk816mManual .m-feat').map(a=>({slug:a.getAttribute('data-slug'), href:a.getAttribute('href'), target:a.getAttribute('target'), detail:(a.querySelector('.m-detail')||{}).textContent||'', t:(a.querySelector('.m-feat-t b')||{}).textContent||''}));
  const pc=qa('#rk816mManual .m-pchip').map(x=>x.textContent.trim());
  const lc=qa('#rk816mManual .m-lk-chips span').map(x=>x.textContent.trim());
  const ap=document.getElementById('rk816mAdminPanel');
  const gcs=g?getComputedStyle(g):null;
  return {exists:true, hidden:m.hidden, open:window.__rk816m.isOpen(), talkGuideHidden: g?g.hidden:null, guideDisplay: gcs?gcs.display:null,
    htmlClass: document.documentElement.className, talkGuideOpen: !!window.__talkGuideOpen,
    permTitle:(q('#rk816mManual .m-perm-t b')||{}).textContent||'', permSub:(q('#rk816mManual .m-perm-t span')||{}).textContent||'',
    permBtn:(q('#rk816mPermBtn')||{}).innerText||'', chips:pc, rows, feats,
    tocHead:(q('#rk816mManual .m-tochead b')||{}).textContent||'', tocCnt:(q('#rk816mManual .m-tochead .m-cnt')||{}).textContent||'',
    lockTitle:(q('#rk816mManual .m-lk-t b')||{}).textContent||'', lockChips:lc, unlockBtn:(q('#rk816mUnlockBtn')||{}).innerText||'',
    adminPanelHidden: ap?ap.hidden:null, adminPanelHtmlLen: ap?ap.innerHTML.length:null,
    manualText: m.innerText||'', foot:(q('#rk816mManual .m-foot')||{}).innerText||'',
    sw:document.documentElement.scrollWidth, vw:innerWidth};
}"""


def manual_checks(br, out, shot=True):
    print('\n=== C. 앱 안 «사용설명서» — 필수 권한 3가지 · 21+2 목차 · 자세히 › 연결 ===', flush=True)
    ctx, pg, errs, st, ok = open_app(br, 412, 900, 'light', 'big', perms=[])
    try:
        pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
        pg.wait_for_timeout(700)
        M = pg.evaluate(MANUAL_JS)
        out['manual'] = {k: M.get(k) for k in ('hidden', 'open', 'talkGuideHidden', 'guideDisplay', 'htmlClass', 'tocHead', 'tocCnt', 'lockTitle', 'lockChips', 'permBtn', 'chips')}
        check('C1 [사용설명서] 열림 — v816m 매뉴얼 표시 · 옛 5장 카드 시각 숨김 · __talkGuideOpen 유지(뒤로가기 스택)',
              M.get('exists') and (not M.get('hidden')) and M.get('open') and M.get('talkGuideOpen') and M.get('guideDisplay') == 'none'
              and 'rk816m-open' in (M.get('htmlClass') or ''), M.get('guideDisplay'))
        check('C2 맨 위 «필수 권한 3가지» — 카메라·마이크·위치 3칩 + «[권한 한 번에 확인]» 버튼',
              M.get('permTitle') == '필수 권한 3가지' and M.get('chips') == ['📷카메라', '🎤마이크', '📍위치'] and '권한 한 번에 확인' in M.get('permBtn', ''),
              {'chips': M.get('chips'), 'btn': M.get('permBtn')})
        check('C3 «전체 공개 목차 21개» + 홈 노출 10 + 상단 바·폴더·음성 11 + 핵심 2 = 23항목',
              M.get('tocHead') == '전체 공개 목차' and M.get('tocCnt') == '21개' and len(M.get('rows', [])) == 21 and len(M.get('feats', [])) == 2
              and [r['slug'] for r in M['rows']] == SLUGS_HOME + SLUGS_UI and [f['slug'] for f in M['feats']] == SLUGS_CORE,
              {'rows': len(M.get('rows', [])), 'feats': len(M.get('feats', []))})
        href_bad = []
        for r in M.get('rows', []):
            if r.get('href') != 'guide/%s.html' % r['slug'] or r.get('target') != '_blank' or r.get('detail') != '자세히 ›':
                href_bad.append(r)
        for r in M.get('feats', []):
            if r.get('href') != 'guide/%s.html' % r['slug'] or r.get('target') != '_blank' or r.get('detail') != '자세히 ›':
                href_bad.append(r)
        check('C4 23항목 모두 [자세히 ›] = guide/<slug>.html · 새 탭(target=_blank)', not href_bad, href_bad[:3])
        check('C5 맨 아래 «🔒 관리자 전용 설명서 (잠금)» — 잠금 칩 5개 + «🔑 관리자 인증 후 열기»',
              '관리자 전용 설명서' in (M.get('lockTitle') or '') and '(잠금)' in (M.get('lockTitle') or '')
              and len(M.get('lockChips', [])) == 5 and all(c.startswith('🔒') for c in M.get('lockChips', []))
              and '관리자 인증 후 열기' in (M.get('unlockBtn') or ''), {'chips': M.get('lockChips'), 'btn': M.get('unlockBtn')})
        # D. 권한 팝업 연동
        pg.click('#rk816mPermBtn')
        pg.wait_for_timeout(500)
        P = pg.evaluate("()=>{ var p=document.getElementById('rk816lPerm'); return {on:!!(p&&p.classList.contains('is-on')), title:(document.querySelector('#rk816lPerm h2')||{}).textContent||'', txt:p?p.innerText:''}; }")
        check('C6 [권한 한 번에 확인] → v816l 권한 팝업(3가지: 카메라·마이크·위치)',
              P['on'] and P['title'] == '렉카연대 24시에 필요한 권한' and all(w in P['txt'] for w in ('카메라', '마이크', '위치')), P.get('title'))
        pg.evaluate("()=>{ try{ window.__rk816l.hidePerm(); }catch(e){} }")
        pg.wait_for_timeout(200)
        # close via 복귀
        pg.click('#rk816mBack')
        pg.wait_for_timeout(500)
        C = pg.evaluate("()=>({hidden:document.getElementById('rk816mManual').hidden, gHidden:document.getElementById('talkGuide').hidden, open:!!window.__talkGuideOpen, cls:document.documentElement.className})")
        check('C7 [복귀] → 매뉴얼 닫힘 · 옛 카드도 닫힘 · __talkGuideOpen=false · 클래스 해제',
              C['hidden'] and C['gHidden'] and (not C['open']) and 'rk816m-open' not in C['cls'], C)
        # 말로 제어 «사용설명서» → 열림
        pg.evaluate("()=>{ try{ window.__rk816l.applyUiAction('manual', {from:'test'}); }catch(e){} }")
        pg.wait_for_timeout(600)
        M2 = pg.evaluate(MANUAL_JS)
        check('C8 말로 제어 «사용설명서» → 매뉴얼 열림', M2.get('open') and not M2.get('hidden') and M2.get('talkGuideOpen'))
        check('C9 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()

    # 실제 클릭(자세히 ›) → 새 탭 guide/cctv.html 200
    ctx, pg, errs, st, ok = open_app(br, 412, 900, 'light', 'big', perms=[])
    try:
        pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>{ var s=document.getElementById('rk816mScroll'); if(s) s.scrollTop = 140; }")
        pg.wait_for_timeout(200)
        try:
            with ctx.expect_page(timeout=8000) as pinfo:
                pg.click('.m-row[data-slug="cctv"]')
            np = pinfo.value
            np.wait_for_load_state('domcontentloaded')
            title = np.title()
            url = np.url
            check('C10 목차 [고속도로·국도 CCTV · 자세히 ›] 클릭 → 새 탭 guide/cctv.html 열림(200) · 제목 확인',
                  '/guide/cctv.html' in url and '고속도로·국도 CCTV' in title, {'url': (url.replace(LIVE_BASE, '') if LIVE else url.split('127.0.0.1:%d' % PORT)[-1]), 'title': title[:40]})
            np.close()
        except Exception as e:
            check('C10 목차 [고속도로·국도 CCTV · 자세히 ›] 클릭 → 새 탭 guide/cctv.html 열림(200) · 제목 확인', False, repr(e)[:140])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# D. 관리자 잠금 PIN 전/후
# ══════════════════════════════════════════════════════════════════════════════
def admin_checks(br, out):
    print('\n=== D. 관리자 전용 설명서(잠금) — PIN 전/오답/정답(4984)/다시 잠금 ===', flush=True)
    ctx, pg, errs, st, ok = open_app(br, 412, 900, 'light', 'big', perms=[])
    try:
        pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
        pg.wait_for_timeout(600)
        B = pg.evaluate("""()=>{ const m=document.getElementById('rk816mManual'); const ap=document.getElementById('rk816mAdminPanel'); const t=m.innerText;
            return {apHidden:ap.hidden, apLen:ap.innerHTML.length, markers:['라이드 ERP','회원결재','물류·법인 출동 관제','전국 관제 지도'].filter(w=>t.indexOf(w)>=0), adminOk:window.__rk816m.adminOk()}; }""")
        out['admin_before'] = B
        check('D1 PIN 전 — 관리자 패널 숨김·빈 DOM · 전용 안내 문구 0 · adminOk=false', B['apHidden'] and B['apLen'] == 0 and not B['markers'] and (not B['adminOk']), B)
        pg.evaluate("()=>{ var s=document.getElementById('rk816mScroll'); if(s) s.scrollTop=s.scrollHeight; }")
        pg.wait_for_timeout(250)
        pg.click('#rk816mUnlockBtn')
        pg.wait_for_timeout(450)
        P = pg.evaluate("()=>{ var d=document.getElementById('rk816mPin'); return {on:!!(d&&!d.hidden), title:(d?d.innerText:'').slice(0,60)}; }")
        check('D2 [🔑 관리자 인증 후 열기] → PIN 입력 팝업 열림 («관리자 전용 설명서 (잠금)»)', P['on'] and '관리자 전용 설명서' in P['title'], P)
        pg.fill('#rk816mPinIn', '0000')
        pg.click('#rk816mPinGo')
        pg.wait_for_timeout(350)
        W = pg.evaluate("()=>{ var d=document.getElementById('rk816mPin'); var ap=document.getElementById('rk816mAdminPanel'); return {on:!!(d&&!d.hidden), st:(document.getElementById('rk816mPinSt')||{}).textContent||'', apHidden:ap.hidden, apLen:ap.innerHTML.length, adminOk:window.__rk816m.adminOk()}; }")
        check('D3 오답(0000) → 거부 문구 · 잠금 유지(패널 빈 DOM · adminOk=false)', W['on'] and '맞지 않' in W['st'] and W['apHidden'] and W['apLen'] == 0 and (not W['adminOk']), W)
        pg.fill('#rk816mPinIn', '4984')
        pg.click('#rk816mPinGo')
        pg.wait_for_timeout(700)
        A = pg.evaluate("""()=>{ const d=document.getElementById('rk816mPin'); const ap=document.getElementById('rk816mAdminPanel'); const t=ap.innerText;
            const items=[...ap.querySelectorAll('.m-adminlist li b')].map(x=>x.textContent.trim());
            return {pinHidden:!!(d&&d.hidden), apHidden:ap.hidden, apLen:ap.innerHTML.length, items, adminOk:window.__rk816m.adminOk(), lockOkHidden:document.getElementById('rk816mLkOk').hidden, btnHidden:document.getElementById('rk816mUnlockBtn').hidden, ls:(function(){try{return localStorage.getItem('rk_admin_key_v1')}catch(e){return ''}})()}; }""")
        out['admin_after'] = A
        check('D4 정답(4984) → PIN 닫힘 · 관리자 전용 안내 5개(ERP 등록·물류 관제·청구/정산·내 작업일보·전국 관제) 표시 · adminOk=true',
              A['pinHidden'] and (not A['apHidden']) and A['items'] == ['ERP 등록', '물류 관제', '청구/정산', '내 작업일보', '전국 관제'] and A['adminOk'] and A['ls'] == '4984' and (not A['lockOkHidden']) and A['btnHidden'], A['items'])
        pg.click('#rk816mRelock')
        pg.wait_for_timeout(350)
        R = pg.evaluate("()=>{ var ap=document.getElementById('rk816mAdminPanel'); return {apHidden:ap.hidden, apLen:ap.innerHTML.length, adminOk:window.__rk816m.adminOk(), btnHidden:document.getElementById('rk816mUnlockBtn').hidden, ls:(function(){try{return localStorage.getItem('rk_admin_key_v1')}catch(e){return ''}})()}; }")
        check('D5 [다시 잠그기] → 패널 숨김·DOM 비움 · adminOk=false · 열기 버튼 복귀', R['apHidden'] and R['apLen'] == 0 and (not R['adminOk']) and (not R['btnHidden']) and R['ls'] != '4984', R)
        check('D6 페이지 오류 0', len(errs) == 0, errs[:2])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
# E. 24 matrix
# ══════════════════════════════════════════════════════════════════════════════
MAT_JS = r"""()=>{
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}; }
  var m=document.getElementById('rk816mManual'); var out={vw:innerWidth, vh:innerHeight,
    ox: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth};
  if(!m||m.hidden){ out.closed=true; return out; }
  out.closed=false;
  var mr=R(m); out.mOut = (mr.l < -0.5 || mr.r > out.vw + 0.5);
  var panel=m.querySelector('.m-panel'); var pr=R(panel); out.panelIn = pr && pr.l >= -0.5 && pr.r <= out.vw + 0.5 && pr.w > 200;
  var sc=m.querySelector('.m-scroll'); out.scrollIn = sc ? (sc.scrollWidth <= sc.clientWidth + 1) : false;
  out.scrollH = sc ? sc.scrollHeight : 0;
  // appbar
  var ab=m.querySelector('.m-appbar'); var abr=R(ab); out.abIn = abr && abr.r <= out.vw + 0.5;
  var back=document.getElementById('rk816mBack'); var brr=R(back); out.backIn = brr && brr.r <= out.vw - 1 && brr.l >= 0;
  var abt=m.querySelector('.m-ab-t b'); out.abtClip = abt ? (abt.scrollWidth > abt.clientWidth + 1) : true;
  var abs=m.querySelector('.m-ab-t span'); out.absClip = abs ? (abs.scrollWidth > abs.clientWidth + 1) : false;
  // perm
  var pb=document.getElementById('rk816mPermBtn'); var pbr=R(pb); out.permBtnIn = pbr && pbr.l >= 0 && pbr.r <= out.vw + 0.5 && pbr.w >= 180;
  out.permBtnClip = pb ? (pb.scrollWidth > pb.clientWidth + 1) : true;
  // rows
  var badRow=[], rowClip=[], detOut=[];
  Array.from(m.querySelectorAll('.m-row')).forEach(function(a, i){
    var r=R(a); if(r.l < -0.5 || r.r > out.vw + 0.5) badRow.push(i);
    var b=a.querySelector('.m-tx b'), sp=a.querySelector('.m-tx span'), d=a.querySelector('.m-detail');
    if(b && b.scrollWidth > b.clientWidth + 1) rowClip.push(i+':b');
    if(sp && sp.scrollWidth > sp.clientWidth + 1) rowClip.push(i+':s');
    var dr=R(d); if(!dr || dr.r > r.r + 0.5 || dr.b > r.b + 0.5) detOut.push(i);
  });
  out.badRow=badRow; out.rowClip=rowClip; out.detOut=detOut; out.nRows=m.querySelectorAll('.m-row').length;
  // feats
  var badFeat=[];
  Array.from(m.querySelectorAll('.m-feat')).forEach(function(a,i){ var r=R(a); if(r.l<-0.5||r.r>out.vw+0.5) badFeat.push(i); var b=a.querySelector('.m-feat-t b'); if(b && b.scrollWidth>b.clientWidth+1) badFeat.push(i+':b'); var d=R(a.querySelector('.m-detail')); if(!d||d.r>r.r+0.5) badFeat.push(i+':d'); });
  out.badFeat=badFeat; out.nFeats=m.querySelectorAll('.m-feat').length;
  // lock
  var lk=document.getElementById('rk816mLock'); var lr=R(lk); out.lockIn = lr && lr.l >= -0.5 && lr.r <= out.vw + 0.5;
  var ub=document.getElementById('rk816mUnlockBtn'); var ur=R(ub); out.unlockIn = ur && ur.l >= 0 && ur.r <= out.vw + 0.5;
  out.lockClip = ub ? (ub.scrollWidth > ub.clientWidth + 1) : true;
  // theme
  var bg=getComputedStyle(m.querySelector('.m-bg')); out.bgImg = bg.backgroundImage;
  out.bgDark = out.bgImg.indexOf('rgb(11, 26, 44)') >= 0;
  out.bgLight = out.bgImg.indexOf('rgb(231, 242, 255)') >= 0;
  var firstRow=m.querySelector('.m-row .m-tx b'); var rc=firstRow ? getComputedStyle(firstRow).color : ''; out.rowColor = rc;
  var cm=rc.match(/(\d+), (\d+), (\d+)/); out.rowLum = cm ? (0.299*+cm[1]+0.587*+cm[2]+0.114*+cm[3])/255 : -1;
  return out;
}"""


def matrix(br, out):
    print('\n=== F. 6규격 × 큰글씨/스마트 × 라이트/다크 = 24 조합 ===', flush=True)
    res = []
    n = 0
    for (w, h) in VPS:
        for mode in ('big', 'smart'):
            for scheme in ('light', 'dark'):
                n += 1
                ctx, pg, errs, st, ok = open_app(br, w, h, scheme, mode, perms=['geolocation', 'microphone'])
                errs2 = []
                d = {}
                try:
                    pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
                    pg.wait_for_timeout(450)
                    d = pg.evaluate(MAT_JS)
                except Exception as e:
                    errs2.append(str(e)[:120])
                e = []
                if errs: e.append('pageerr:%s' % errs[0][:70])
                if errs2: e.append('eval:%s' % errs2[0][:70])
                if d.get('closed'): e.append('manual not open')
                if d.get('ox', 0) > 0: e.append('doc overflow=%s' % d.get('ox'))
                if d.get('mOut'): e.append('manual out')
                if not d.get('panelIn'): e.append('panel out')
                if not d.get('scrollIn'): e.append('scroll h-overflow')
                if not d.get('abIn'): e.append('appbar out')
                if not d.get('backIn'): e.append('back btn out')
                if d.get('abtClip'): e.append('title clip')
                if not d.get('permBtnIn'): e.append('perm btn out')
                if d.get('permBtnClip'): e.append('perm btn clip')
                if d.get('nRows') != 21: e.append('rows=%s' % d.get('nRows'))
                if d.get('badRow'): e.append('row out %s' % d.get('badRow')[:3])
                if d.get('rowClip'): e.append('row text clip %s' % d.get('rowClip')[:4])
                if d.get('detOut'): e.append('detail out %s' % d.get('detOut')[:3])
                if d.get('nFeats') != 2 or d.get('badFeat'): e.append('feat %s' % d.get('badFeat'))
                if not d.get('lockIn'): e.append('lock out')
                if not d.get('unlockIn'): e.append('unlock btn out')
                if d.get('lockClip'): e.append('unlock clip')
                if scheme == 'dark' and not (d.get('bgDark') and d.get('rowLum', 0) > 0.75): e.append('dark theme not applied bg=%s rowLum=%.2f' % (d.get('bgDark'), d.get('rowLum', -1)))
                if scheme == 'light' and not (d.get('bgLight') and d.get('rowLum', 1) < 0.35): e.append('light theme not applied bg=%s rowLum=%.2f' % (d.get('bgLight'), d.get('rowLum', -1)))
                okc = (len(e) == 0)
                res.append({'w': w, 'h': h, 'mode': mode, 'scheme': scheme, 'ok': okc, 'errs': e[:5], 'bgDark': d.get('bgDark'), 'rowLum': round(d.get('rowLum', -1), 2)})
                print('  [%02d/24] %4dx%-4d %-5s %-5s  %s%s' % (n, w, h, mode, scheme, 'PASS' if okc else 'FAIL', ('' if okc else ' — ' + '; '.join(e[:3]))), flush=True)
                if not okc:
                    try:
                        pg.screenshot(path=RAW + '/matrix_fail_%dx%d_%s_%s.png' % (w, h, mode, scheme))
                    except Exception:
                        pass
                ctx.close()
    npass = sum(1 for r in res if r['ok'])
    check('F 6규격 × 큰글씨/스마트 × 라이트/다크 = %d/24 PASS · FAIL %d' % (npass, 24 - npass), npass == 24 and len(res) == 24, [r for r in res if not r['ok']][:3])
    out['matrix'] = res


# ══════════════════════════════════════════════════════════════════════════════
# G. 대표 캡처 01 + 검증
# ══════════════════════════════════════════════════════════════════════════════
def caption_bar(im, text, h=46, bg=(15, 39, 67)):
    W = im.width
    canvas = Image.new('RGB', (W, im.height + h), bg)
    canvas.paste(im, (0, 0))
    d = ImageDraw.Draw(canvas)
    fs = 15
    while True:
        f = ImageFont.truetype(fb(700), fs)
        if d.textlength(text, font=f) <= W - 20 or fs <= 9:
            break
        fs -= 1
    d.text((11, im.height + (h - fs) / 2 - 1), text, fill=(255, 255, 255), font=f)
    return canvas


def make_shots(br, out):
    print('\n=== G. 대표 캡처 01_앱_사용설명서_v816m.png ===', flush=True)
    ctx, pg, errs, st, ok = open_app(br, 412, 900, 'light', 'big', perms=['geolocation', 'microphone'])
    try:
        pg.evaluate("()=>{ try{ window.__talk.openGuide(); }catch(e){} }")
        pg.wait_for_timeout(700)
        p_top = RAW + '/s01_top.png'; pg.screenshot(path=p_top)
        pg.evaluate("()=>{ var s=document.getElementById('rk816mScroll'); if(s) s.scrollTop = 600; }")
        pg.wait_for_timeout(350)
        p_mid = RAW + '/s01_mid.png'; pg.screenshot(path=p_mid)
        pg.evaluate("()=>{ var s=document.getElementById('rk816mScroll'); if(s) s.scrollTop = s.scrollHeight; }")
        pg.wait_for_timeout(350)
        p_bot = RAW + '/s01_bot.png'; pg.screenshot(path=p_bot)
    finally:
        ctx.close()
    caps = ['① 상단 — 필수 권한 3가지 · 전체 공개 목차 21개(홈 노출 10)',
            '② 중단 — 상단 바·폴더·음성 11개 (자세히 › = 홈페이지 상세)',
            '③ 하단 — 실시간·음성 핵심 2 · 관리자 전용 설명서(잠금)']
    ims = [caption_bar(Image.open(p).convert('RGB'), c) for p, c in zip((p_top, p_mid, p_bot), caps)]
    W_P, H_P, GAP, M = 412, 900, 8, 10
    W = M * 2 + W_P * 3 + GAP * 2
    H = M * 2 + H_P + 46
    canvas = Image.new('RGB', (W, H), '#e9f0f8')
    for i, im in enumerate(ims):
        x = M + i * (W_P + GAP)
        canvas.paste(im, (x, M))
    outp = PREV + ('/01_앱_사용설명서_라이브.png' if LIVE else '/01_앱_사용설명서_v816m.png')
    canvas.save(outp, optimize=True)
    out['shot01'] = outp
    if LIVE:
        need = ['01_앱_사용설명서_라이브.png', '02_홈페이지_상세가이드_라이브.png']
        stt = {f: (os.path.exists(os.path.join(PREV, f)) and os.path.getsize(os.path.join(PREV, f))) for f in need}
        out['deliverables'] = stt
        check('G1 LIVE 대표 라이브 캡처 2장 저장 (/workspace/shots/v816m_live) — 01 앱 사용설명서 · 02 홈페이지 상세 가이드', all(v and v > 5000 for v in stt.values()), stt)
    else:
        need = ['01_앱_사용설명서_v816m.png', '02_홈페이지_상세가이드_v816m.png', '03_렉카연대_24시_최신_팜플렛_v816m.png', '04_사용설명서_안내_미리보기_v816m.mp4']
        stt = {f: (os.path.exists(os.path.join(PREV, f)) and os.path.getsize(os.path.join(PREV, f))) for f in need}
        out['deliverables'] = stt
        check('G1 대표 산출물 4종 (/workspace/shots/v816m_preview) — 01 앱매뉴얼 · 02 상세가이드 · 03 팜플렛 · 04 MP4', all(v and v > 5000 for v in stt.values()), stt)


# ══════════════════════════════════════════════════════════════════════════════
# J. LIVE 확인 — 커밋 파일 · sw.js CACHE 폴링 · CDN sha256 일치 · 자세히 › 링크
# ══════════════════════════════════════════════════════════════════════════════
def _sha_live(f):
    rq = urllib.request.Request(LIVE_BASE + f + '?cb=%d' % int(time.time() * 1000), headers=HDR)
    data = urllib.request.urlopen(rq, timeout=40).read()
    if f.endswith('.html'):
        data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
    return hashlib.sha256(data).hexdigest(), len(data)


def _sha_local(f):
    return hashlib.sha256(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()


def live_checks(out):
    print('\n=== J. LIVE 확인 — 커밋 · sw.js CACHE · CDN sha256 · 200 OK ===', flush=True)
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h %s'], text=True).strip()
        depc = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%h', '--', 'talk.html'], text=True).strip()
        dmsg = subprocess.check_output(['git', '-C', ROOT, 'log', '-1', '--format=%s', depc], text=True).strip()
        cfiles = [f.strip() for f in subprocess.check_output(['git', '-C', ROOT, 'show', '--name-only', '--format=', depc], text=True).splitlines() if f.strip()]
        stt = subprocess.check_output(['git', '-C', ROOT, 'status', '--porcelain'], text=True)
        mods = [l[3:].strip() for l in stt.splitlines() if not l.startswith('??')]
    except Exception as ex:
        head = depc = dmsg = ''; cfiles = []; mods = ['err:' + str(ex)[:60]]
    out['git_head'] = head; out['deploy_commit'] = depc; out['commit_files'] = cfiles; out['worktree_modified'] = mods
    exp = deploy_files()
    check('J1 배포 커밋 — %s (%s) · HEAD %s · 커밋 파일 %d종 = 기대 %d종' % (depc, dmsg[:50], head[:60], len(cfiles), len(exp)),
          'v816m' in dmsg and sorted(cfiles) == exp, {'missing': [f for f in exp if f not in cfiles][:5], 'extra': [f for f in cfiles if f not in exp][:5]})
    check('J2 작업트리 추적 파일 수정 0 (커밋 후 clean)', len(mods) == 0, mods[:8])
    sw_ok = False; sw_head = ''; t0 = time.time()
    while time.time() - t0 < 360:
        try:
            swlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'sw.js?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
            sw_head = swlive[:120]
            if ("var CACHE = 'rekka-24h-v816m';" in swlive and swlive.count('var CACHE') == 1
                    and './assets/rk-v816m.css?v=816m' in swlive and './assets/rk-v816m.js?v=816m' in swlive
                    and './assets/fonts/rk-pretendard-900.woff2' in swlive and './guide/index.html' in swlive
                    and "var CACHE = 'rekka-24h-v816l'" not in swlive):
                sw_ok = True; break
        except Exception as ex:
            sw_head = 'err:' + str(ex)[:80]
        time.sleep(5)
    out['sw_cache_live'] = 'rekka-24h-v816m' if sw_ok else sw_head
    out['sw_poll_s'] = round(time.time() - t0, 1)
    check("J3 실서버 sw.js — CACHE 'rekka-24h-v816m' 단일 · CORE 에 rk-v816m.css/js · Pretendard · guide/index.html (반영 대기 %.0fs)" % (time.time() - t0), sw_ok, sw_head[:120])
    # CDN sha256 전수 일치 — talk.html · sw.js · css/js · Pretendard 4 · guide 56 · verify_v816m.py
    files = exp
    t1 = time.time(); hres = {}; hsha = {}
    while True:
        hres = {}; hsha = {}
        for f in files:
            try:
                lh, ln = _sha_live(f); fh = _sha_local(f)
                hres[f] = (lh == fh) and ln > 0; hsha[f] = {'local': fh, 'live': lh, 'len': ln}
            except Exception as ex:
                hres[f] = 'err:' + str(ex)[:60]
            time.sleep(0.06)
        ch_ok = sum(1 for f in files if hres.get(f) is True)
        if ch_ok == len(files) or time.time() - t1 > 280: break
        time.sleep(5)
    out['cdn_sha256'] = {k: v for k, v in hsha.items() if k in ('talk.html', 'sw.js', 'assets/rk-v816m.css', 'assets/rk-v816m.js', 'guide/index.html', 'guide/cctv.html', 'guide/voice-room.html', 'verify_v816m.py')}
    out['cdn_changed_match'] = '%d/%d' % (ch_ok, len(files))
    out['cdn_mismatch'] = [k for k in files if hres.get(k) is not True][:10]
    check('J4 CDN sha256 + HTTP 200 전수 일치(로컬 = 실서버) — 배포 자산 %d/%d (talk·sw·css/js·Pretendard4·guide56·verify)' % (ch_ok, len(files)),
          ch_ok == len(files), out['cdn_mismatch'])
    try:
        thlive = urllib.request.urlopen(urllib.request.Request(LIVE_BASE + 'talk.html?cb=%d' % int(time.time() * 1000), headers=HDR), timeout=30).read().decode('utf-8', 'replace')
        check('J5 실서버 talk.html — rk-v816m.css/js?v=816m 포함 · v816m 주석 존재',
              'assets/rk-v816m.css?v=816m' in thlive and 'assets/rk-v816m.js?v=816m' in thlive and 'v816m — 33차' in thlive, '')
    except Exception as ex:
        check('J5 실서버 talk.html 확인', False, str(ex)[:80])
    # 앱 [자세히 ›] 실서버 링크 23 + index 200 OK
    bad = []
    for s in ['index'] + SLUGS:
        code, ln, data = http_get(LIVE_BASE + 'guide/%s.html?cb=%d' % (s, int(time.time() * 1000)))
        if code != 200 or ln < 3000:
            bad.append((s, code, ln))
    out['live_guide_200'] = {'total': len(SLUGS) + 1, 'bad': bad}
    check('J6 실서버 guide/ 24쪽(index + 21+2) 전수 HTTP 200 — [자세히 ›] 실서버 링크 OK', not bad, bad[:5])
    return {'sw_cache_live': out.get('sw_cache_live'), 'cdn_changed_match': out.get('cdn_changed_match'), 'commit_files': cfiles, 'git_head': head}


# ══════════════════════════════════════════════════════════════════════════════
def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    out = {}
    rpath = (SHOTS + '/result_v816m_live.json') if LIVE else (SHOTS + '/result_v816m.json')
    if mode != 'all':
        try:
            prev = json.loads(io.open(rpath, encoding='utf-8').read())
            out.update({k: v for k, v in prev.items() if k not in ('fails',)})
        except Exception:
            pass
    if 'all' in mode or 'fails_by_part' not in out:
        out['fails_by_part'] = {}
    if not LIVE:
        ensure_server()
    print('v816m 검증 —', BASE_URL, ('| LIVE(실서버 rekka24h.kr 배포 검증)' if LIVE else '| LOCAL (로컬 미리보기 · 커밋/배포 0건)'), flush=True)
    t0 = time.time()
    if mode in ('static', 'all'):
        fails.clear(); static_checks(out); out['fails_by_part']['static'] = list(fails)
    need_browser = mode in ('all', 'guide', 'manual', 'admin', 'matrix', 'shots')
    if need_browser:
        try:
            with sync_playwright() as p:
                br = _pw.launch(p, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
                for key, fn in [('guide', lambda: guide_checks(br, out)), ('manual', lambda: manual_checks(br, out)),
                                ('admin', lambda: admin_checks(br, out)), ('matrix', lambda: matrix(br, out)), ('shots', lambda: make_shots(br, out))]:
                    if mode == 'all' or mode == key:
                        fails.clear()
                        try:
                            fn()
                        except Exception as e:
                            check('%s 실행' % key, False, repr(e)[:300])
                        out['fails_by_part'][key] = list(fails)
                br.close()
        except Exception as e:
            check('브라우저 실행', False, repr(e)[:300])
            out['fails_by_part'][mode] = list(fails)
    if LIVE and (mode == 'all' or mode == 'live'):
        fails.clear(); live_checks(out); out['fails_by_part']['live'] = list(fails)
    allfails = sorted(set(f for v in (out.get('fails_by_part') or {}).values() for f in v))
    m = out.get('matrix') or []
    if m:
        npass = sum(1 for r in m if r.get('ok'))
        print('\n===== v816m 결과: matrix %d/24 PASS · 전체 FAIL %d (%s %.1fs) =====' % (npass, len(allfails), mode, time.time() - t0), flush=True)
    else:
        print('\n===== v816m [%s] FAIL %d · 전체 누적 FAIL %d =====' % (mode, len(fails), len(allfails)), flush=True)
    out['fails'] = allfails
    out['fails_total'] = len(allfails)
    out['pass'] = (len(allfails) == 0)
    out['mode'] = 'LIVE(실서버)' if LIVE else 'LOCAL'
    out['at'] = time.strftime('%Y-%m-%d %H:%M KST')
    out['elapsed_s'] = round(time.time() - t0, 1)
    try:
        io.open(rpath, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1, default=str))
    except Exception:
        pass
    print('SECTION FAILS', {k: len(v) for k, v in out['fails_by_part'].items()}, flush=True)
    if allfails:
        for f in allfails:
            print('  FAILED:', f)
        sys.exit(1)


if __name__ == '__main__':
    main()
