# -*- coding: utf-8 -*-
"""v811b 검증 — 마감 5종
  ① 오전·오후 첫 접속 2초 브랜드 인트로(localStorage rekka_intro_slot · 같은 시간대/?track 등 0ms 통과 · 건너뛰기 없음)
  ② 반원 아크 25% 낮춤(168/174px) + 아이콘 5개·[더보기] 겹침/잘림 0(412·360) + 뒤 채팅 opacity 0.17 페이드/복귀
  ③ 레키 60초 영상 — 투명 1줄 오버레이(27px · rgba(15,23,42,.28)) + 넓어진 컨테이너 + 16:9 object-fit contain
  ④ 우측 벽 밀착 슬림 통합 미디어 막대 [🔊/🔇·🎵·⏸/▶·✕](width 28 · right 0 · 별도 #volFab 숨김) — 60초 영상·유튜브
  ⑤ 레키와 일상대화 — 듣는 중 「듣고 있어요」 노출 ≤2곳 · 점선 말풍선은 실제 받아쓰기 때만 · 입력칸 안내 유지 · 파란 원 잔선 제거
  사용: python3 verify_v811b.py          (로컬)
       LIVE=1 python3 verify_v811b.py   (실서버 + CDN sha256 대조 + 실서버 캡처 5장)
"""
import os, sys, time, json, re, threading, functools, urllib.request, hashlib, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v811b'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8875
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=812&dev=4984'
LOCAL_URL = 'http://127.0.0.1:%d/talk.html?v=812&dev=4984' % PORT

SHOT1 = SHOTS + '/01_인트로_2초_오전_412x900.png'
SHOT2 = SHOTS + '/02_반원아크_낮게밀착_뒤채팅페이드_412x900.png'
SHOT3 = SHOTS + '/03_레키60초영상_투명상단바_우측슬림막대_412x900.png'
SHOT4 = SHOTS + '/04_레키와일상대화_듣고있어요정리_412x900.png'
SHOT5 = SHOTS + '/05_유튜브_우측슬림통합막대_412x900.png'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=5000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else LOCAL_URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'sttText': '안녕 반가워', 'ytq': []}

    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        base.make_routes(st)(route)

    def new_ctx(br, w, h_, fixed_dt=None):
        ctx = br.new_context(viewport={'width': w, 'height': h_}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             timezone_id='Asia/Seoul',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**',
                    'https://api.open-meteo.com/**', 'https://cctv.mock.local/**', 'https://tile.openstreetmap.org/**']:
            ctx.route(pat, h)
        if fixed_dt:
            # 인트로 오전/오후 판정용 고정 시각(로컬 Asia/Seoul)
            if isinstance(fixed_dt, str):
                fixed_ms = int(datetime.datetime.fromisoformat(fixed_dt.replace('Z', '+00:00')).timestamp() * 1000)
            else:
                fixed_ms = int(fixed_dt)
            ctx.add_init_script("""(() => {
              const RD = Date; const FIX = %d;
              class MD extends RD { constructor(...a){ if (a.length === 0) super(FIX); else super(...a); } static now(){ return FIX; } }
              window.Date = MD;
            })();""" % fixed_ms)
        ctx.add_init_script(base.INIT_JS)
        return ctx

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        errs = []

        # ══════════════════════ 1. 인트로 — 오전 첫 접속 · 2초 유지 · 페이드 · 같은 시간대 0ms 통과 ══════════════════════
        # 2026-12-20 09:00:00 KST = 2026-12-20T00:00:00Z
        ctx = new_ctx(br, 412, 900, fixed_dt='2026-12-20T00:00:00Z')
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('intro:pageerror:' + str(e)[:220]))
        pg.goto(base_url + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(450)
        i1 = pg.evaluate("""() => { const e = document.querySelector('#rkIntro'), cs = getComputedStyle(e);
          const vis = [...e.querySelectorAll('.rk-intro-msg')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent.trim());
          return { display: cs.display, opacity: cs.opacity, plan: window.__rkIntroPlan || null, st: window.__talkIntro || null,
            slot: localStorage.getItem('rekka_intro_slot'), brand: (e.querySelector('.rk-intro-brand') || {}).textContent || '',
            msg: vis, buttons: e.querySelectorAll('button').length, img: (e.querySelector('img') || {}).getAttribute('src') || '', htmlCls: document.documentElement.className }; }""")
        check('v811b-1a 오전 첫 접속(09:00 KST): 인트로 즉시 표시 · 원조 레키 + «렉카연대 · 1599-4984» + 오전 문구 · [건너뛰기] 버튼 0 · rekka_intro_slot=YYYY-MM-DD_AM',
              i1['display'] == 'flex' and float(i1['opacity']) >= 0.99 and i1['plan'] and i1['plan']['show'] is True and i1['plan']['ampm'] == 'AM'
              and i1['slot'] == '2026-12-20_AM' and i1['brand'].strip() == '렉카연대 · 1599-4984' and len(i1['msg']) == 1
              and '좋은 아침' in i1['msg'][0] and i1['buttons'] == 0 and i1['img'].endswith('assets/rekki-home-logo.png'), i1)
        pg.screenshot(path=SHOT1)
        i2 = pg.evaluate("() => { const e = document.querySelector('#rkIntro'), cs = getComputedStyle(e); return { hidden: e.hidden, display: cs.display, opacity: cs.opacity, cls: e.className, st: window.__talkIntro || null }; }")
        check('v811b-1b 첫 접속(캡처 직후 ~1.2초): 인트로 아직 보임(최소 2.0초 유지 · 페이드 전 opacity 1)',
              i2['hidden'] is False and i2['display'] == 'flex' and float(i2['opacity']) >= 0.95 and i2['st'] and i2['st']['visible'] is True, i2)
        pg.wait_for_timeout(1900)
        i3 = pg.evaluate("() => { const e = document.querySelector('#rkIntro'); return { hidden: e.hidden, htmlCls: document.documentElement.className, st: window.__talkIntro || null }; }")
        check('v811b-1c 2.75초 시점: 0.35초 페이드아웃 완료 후 홈 진입(인트로 hidden · rk-intro-on 해제)',
              i3['hidden'] is True and 'rk-intro-on' not in i3['htmlCls'] and i3['st'] and i3['st']['done'] is True and i3['st']['fadeMs'] == 350, i3)
        check('v811b 캡처 01 저장: 01_인트로_2초_오전_412x900.png', os.path.getsize(SHOT1) > 15000)

        # 같은 시간대 재접속 → 0ms 즉시 통과(인트로 클래스/타이머 없음)
        pg.reload(wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(60)
        i4 = pg.evaluate("""() => { const e = document.querySelector('#rkIntro'), cs = getComputedStyle(e); return {
          plan: window.__rkIntroPlan || null, st: window.__talkIntro || null, display: cs.display, hidden: e.hidden,
          on: document.documentElement.classList.contains('rk-intro-on'), slot: localStorage.getItem('rekka_intro_slot') }; }""")
        check('v811b-1d 같은 시간대 재접속: 인트로 0ms 즉시 통과(plan.show=false · display none · html.rk-intro-on 없음 · 타이머 0)',
              i4['plan'] and i4['plan']['show'] is False and i4['display'] == 'none' and i4['on'] is False
              and i4['st'] and i4['st']['shown'] is False and i4['slot'] == '2026-12-20_AM', i4)
        ctx.close()

        # 긴급 딥링크(?track=) → 즉시 통과 + 슬롯 소모 안 함(다음 일반 접속에서 인트로 표시)
        ctxT = new_ctx(br, 412, 900, fixed_dt='2026-12-20T00:00:00Z')
        pgT = ctxT.new_page()
        pgT.goto(base_url + '&track=7711' + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgT.wait_for_timeout(80)
        t1 = pgT.evaluate("""() => { const e = document.querySelector('#rkIntro'); return { plan: window.__rkIntroPlan || null,
          display: getComputedStyle(e).display, on: document.documentElement.classList.contains('rk-intro-on'), slot: localStorage.getItem('rekka_intro_slot') }; }""")
        check('v811b-1e 긴급 딥링크 ?track= 즉시 통과(0ms) · 인트로 미표시 · 슬롯 미소모',
              t1['plan'] and t1['plan']['show'] is False and t1['plan']['deeplink'] is True and t1['display'] == 'none' and t1['on'] is False and t1['slot'] is None, t1)
        pgT.goto(base_url + (('&t=%d' % (int(time.time()) + 1)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgT.wait_for_timeout(350)
        t2 = pgT.evaluate("() => { const e = document.querySelector('#rkIntro'); return { on: document.documentElement.classList.contains('rk-intro-on'), display: getComputedStyle(e).display, slot: localStorage.getItem('rekka_intro_slot') }; }")
        check('v811b-1f ?track= 뒤 일반 접속은 그 시간대 첫 접속으로 인트로 정상 표시', t2['on'] is True and t2['display'] == 'flex' and t2['slot'] == '2026-12-20_AM', t2)
        ctxT.close()

        # 오후 첫 접속 — PM 슬롯 + 오후 문구
        ctxP = new_ctx(br, 412, 900, fixed_dt='2026-12-20T05:30:00Z')   # 14:30 KST
        pgP = ctxP.new_page()
        pgP.goto(base_url + (('&t=%d' % (int(time.time()) + 2)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgP.wait_for_timeout(400)
        pm = pgP.evaluate("""() => { const e = document.querySelector('#rkIntro'); const vis = [...e.querySelectorAll('.rk-intro-msg')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent.trim());
          return { display: getComputedStyle(e).display, plan: window.__rkIntroPlan || null, slot: localStorage.getItem('rekka_intro_slot'), msg: vis }; }""")
        check('v811b-1g 오후 첫 접속(14:30 KST): rekka_intro_slot=YYYY-MM-DD_PM · 오후 문구(«안전 운행 · 24시간 전국 출동 대기 중»)만 표시',
              pm['display'] == 'flex' and pm['plan'] and pm['plan']['ampm'] == 'PM' and pm['slot'] == '2026-12-20_PM'
              and len(pm['msg']) == 1 and '안전 운행' in pm['msg'][0], pm)
        ctxP.close()

        # ══════════════════════ 2. 반원 아크 — 25% 낮춤 · 겹침/잘림 0 · 뒤 채팅 페이드 (412 + 360) ══════════════════════
        ctxA = new_ctx(br, 412, 900)
        pgA = ctxA.new_page()
        pgA.on('pageerror', lambda e: errs.append('arc:pageerror:' + str(e)[:220]))
        pgA.goto(base_url + '&now=1' + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgA.wait_for_timeout(2800 if LIVE else 2400)
        # 뒤 채팅 말풍선이 아크 뒤로 비쳐 보이도록 문장 2개 추가
        pgA.evaluate("""() => { const t = window.__talk; t.addBubble('user', '표준요금계산서랑 구난동의서는 어디서 뽑아?'); t.addBubble('ai', '아래 만능·서류 유리 폴더를 톡 하면 반원 메뉴에서 바로 열려요.'); }""")
        pgA.wait_for_timeout(250)
        pgA.evaluate("() => window.__talk.openFolderArc(1, true)")
        pgA.wait_for_timeout(420)
        ARC_JS = r"""() => { const q = s => document.querySelector(s);
          const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const arc = r(q('#folderArc')), panel = r(q('#folderArcPanel')); const items = [...document.querySelectorAll('.tr-arc-item')]; const more = q('#folderArcMore');
          const rs = items.concat([more]).map(e => ({ lb: e.textContent.trim(), ...r(e) }));
          const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
          let ov = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) ov += inter(rs[i], rs[j]);
          const clip = rs.filter(e => e.x < 0 || e.r > innerWidth || e.y < arc.y - 0.5 || e.b > arc.b + 0.5 || !(e.x >= panel.x - 0.5 && e.r <= panel.r + 0.5 && e.y >= panel.y - 0.5 && e.b <= panel.b + 0.5)).map(e => e.lb);
          const b = q('#bubbles'), bc = getComputedStyle(b);
          return { arc, panel, more: r(more), items: rs, ov: Math.round(ov), clip, bubOp: parseFloat(bc.opacity), bubPE: bc.pointerEvents,
            bubTr: bc.transitionDuration, rootCls: q('#talkRoot').className, docSW: document.documentElement.scrollWidth, iw: innerWidth }; }"""
        a1 = pgA.evaluate(ARC_JS)
        check('v811b-2a 412 아크 높이 25% 낮춤(224→168 · 패널 232→174) · 아이콘 5개+[더보기] 겹침 0px² · 잘림 0 · 가로 넘침 0',
              a1['arc']['h'] == 168 and a1['panel']['h'] == 174 and len(a1['items']) == 6 and a1['ov'] == 0 and len(a1['clip']) == 0 and a1['docSW'] <= a1['iw'] + 1, a1)
        check('v811b-2b 412 아크 열림 동안 뒤 채팅 말풍선 opacity 0.16~0.20(0.17) · pointer-events none · transition 0.2s',
              0.16 <= a1['bubOp'] <= 0.20 and a1['bubPE'] == 'none' and '0.2s' in a1['bubTr'], a1)
        pgA.screenshot(path=SHOT2)
        check('v811b 캡처 02 저장: 02_반원아크_낮게밀착_뒤채팅페이드_412x900.png', os.path.getsize(SHOT2) > 15000)
        # 닫힘(✕) → 0.2s 뒤 opacity 1 복귀
        pgA.click('#folderArcX')
        pgA.wait_for_timeout(330)
        a2 = pgA.evaluate("() => { const b = document.querySelector('#bubbles'), c = getComputedStyle(b); return { op: parseFloat(c.opacity), pe: c.pointerEvents, arcHidden: document.querySelector('#folderArc').hidden, rootCls: document.querySelector('#talkRoot').className }; }")
        check('v811b-2c ✕ 닫힘 → 0.2s 만에 채팅 opacity 1 · pointer-events auto 복귀 · 아크 hidden · arc-open 해제',
              a2['op'] >= 0.99 and a2['pe'] == 'auto' and a2['arcHidden'] is True and 'arc-open' not in a2['rootCls'], a2)
        # 폴더 0 (출동·CCTV) 도 같은 컴팩트 아크로 겹침 0
        pgA.evaluate("() => window.__talk.openFolderArc(0, true)"); pgA.wait_for_timeout(350)
        a0 = pgA.evaluate(ARC_JS)
        check('v811b-2d 412 폴더 0(출동·CCTV) 아크도 동일 높이 · 겹침/잘림 0px', a0['arc']['h'] == 168 and a0['ov'] == 0 and len(a0['clip']) == 0, a0)
        pgA.evaluate("() => window.__talk.closeFolderArc(true)")
        ctxA.close()

        ctxA3 = new_ctx(br, 360, 780)
        pgA3 = ctxA3.new_page()
        pgA3.goto(base_url + '&now=1' + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgA3.wait_for_timeout(2500 if LIVE else 2200)
        pgA3.evaluate("() => window.__talk.openFolderArc(1, true)"); pgA3.wait_for_timeout(420)
        a3 = pgA3.evaluate(ARC_JS)
        check('v811b-2e 360×780 아크: 높이 168/174 · 아이콘 5개+[더보기] 겹침 0px² · 잘림 0 · 뒤 채팅 0.17',
              a3['arc']['h'] == 168 and a3['panel']['h'] == 174 and a3['ov'] == 0 and len(a3['clip']) == 0 and a3['docSW'] <= a3['iw'] + 1
              and 0.16 <= a3['bubOp'] <= 0.20, a3)
        ctxA3.close()

        # ══════════════════════ 3·4. 레키 60초 영상 + 우측 슬림 통합 막대 (412) ══════════════════════
        ctxR = new_ctx(br, 412, 900)
        pgR = ctxR.new_page()
        pgR.on('pageerror', lambda e: errs.append('reel:pageerror:' + str(e)[:220]))
        pgR.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 3)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgR.wait_for_timeout(2800 if LIVE else 2400)
        pgR.evaluate("() => window.__talk.handleUserText('레키 60초 영상 보여줘')")
        wait_for(pgR, "() => !document.querySelector('#musicBar').hidden && document.querySelector('#reelVideo').readyState >= 2", 7000)
        pgR.wait_for_timeout(900)
        REEL_JS = r"""() => { const q = s => document.querySelector(s);
          const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
          const view = r(q('.tr-view-reel')), head = r(q('.tr-reel-head')), wrap = r(q('#reelWrap')), vid = r(q('#reelVideo')), mb = r(q('#musicBar')), vb = q('#volBar'), vf = q('#volFab'), fab = r(vf);
          const hc = getComputedStyle(q('.tr-reel-head')); const vc = getComputedStyle(q('#reelVideo')); const mbc = getComputedStyle(q('#musicBar'));
          return { view, head, wrap, vid, mb, mbHid: q('#musicBar').hidden, mbRightGap: Math.round(innerWidth - mb.r), mbW: mb.w,
            mbBtns: [...q('#musicBar').querySelectorAll('button')].map(b => b.textContent.trim()), mbBg: mbc.backgroundColor,
            vbHidden: vb.hidden, vbDisp: getComputedStyle(vb).display, vfVisible: getComputedStyle(vf).display !== 'none' && fab.w > 0,
            hasBar: q('#talkRoot').classList.contains('has-media-bar'),
            ovFabBar: Math.round(inter(fab, mb)), ovCloseBar: Math.round(inter(r(q('#reelClose')), mb)),
            headH: head.h, headPos: hc.position, headBg: hc.backgroundColor, headTxt: q('.tr-reel-head').innerText.replace(/\s+/g, ' ').trim(),
            subDisp: getComputedStyle(q('#reelSub')).display,
            wrapGrow: wrap.h - 232, ratio: +(vid.w / vid.h).toFixed(3), fit: vc.objectFit,
            vidInside: vid.x >= wrap.x && vid.r <= wrap.r + 0.5 && vid.y >= wrap.y - 0.5 && vid.b <= wrap.b + 0.5,
            paused: q('#reelVideo').paused, iw: innerWidth }; }"""
        r1 = pgR.evaluate(REEL_JS)
        check('v811b-3a 레키 60초 영상: 상단 두꺼운 헤더 제거 → 영상 위끝 투명 1줄 오버레이(height 27≤32 · rgba(15,23,42,.28) · 제목+[닫기]만)',
              24 <= r1['headH'] <= 28 and r1['headPos'] == 'absolute' and r1['headBg'] == 'rgba(15, 23, 42, 0.28)'
              and '레키 60초 영상' in r1['headTxt'] and '닫기' in r1['headTxt'] and r1['subDisp'] == 'none', r1)
        check('v811b-3b 상단 띠가 빠진 만큼 영상 컨테이너 확장(랩 258px · +26px) · 16:9 비율 유지(1.776) · contain 무잘림 · 영상이 랩 안에 온전',
              r1['wrap']['h'] >= 250 and r1['wrapGrow'] >= 24 and abs(r1['ratio'] - 16 / 9) <= 0.02 and r1['fit'] == 'contain' and r1['vidInside'] is True, r1)
        check('v811b-4a 우측 통합 막대: width 28(28~30) · right 0 밀착 · 4버튼 [🔊/🔇·🎵·⏸/▶·✕] · #volBar 통째 숨김 · #volFab 겹침 0px² · [닫기]와 겹침 0',
              r1['mbHid'] is False and 28 <= r1['mbW'] <= 30 and r1['mbRightGap'] == 0 and len(r1['mbBtns']) == 4
              and r1['mbBtns'][0] in ('🔊', '🔇') and r1['mbBtns'][1] == '🎵' and r1['mbBtns'][2] in ('⏸', '▶') and r1['mbBtns'][3] == '✕'
              and r1['hasBar'] is True and r1['vbHidden'] is True and r1['vbDisp'] == 'none' and r1['vfVisible'] is False and r1['ovFabBar'] == 0 and r1['ovCloseBar'] == 0, r1)
        # 🔊 클릭 → 음소거 토글 1:1 작동
        v0 = pgR.evaluate("() => ({ muted: window.__talk.state.muted, txt: document.querySelector('#musicBarVol').textContent.trim(), reelMuted: document.querySelector('#reelVideo').muted })")
        pgR.click('#musicBarVol'); pgR.wait_for_timeout(180)
        v1 = pgR.evaluate("() => ({ muted: window.__talk.state.muted, txt: document.querySelector('#musicBarVol').textContent.trim(), reelMuted: document.querySelector('#reelVideo').muted, rm: document.querySelector('#reelVideo').muted })")
        pgR.click('#musicBarVol'); pgR.wait_for_timeout(180)
        v2 = pgR.evaluate("() => ({ muted: window.__talk.state.muted, txt: document.querySelector('#musicBarVol').textContent.trim(), reelMuted: document.querySelector('#reelVideo').muted })")
        check('v811b-4b 통합 막대 [🔊] 1탭 → 음소거(🔇 · state.muted · reelVideo.muted 1:1) · 다시 1탭 → 🔊 복귀',
              v0['muted'] is False and v0['txt'] == '🔊' and v1['muted'] is True and v1['txt'] == '🔇' and v1['reelMuted'] is True and v2['muted'] is False and v2['txt'] == '🔊' and v2['reelMuted'] is False, (v0, v1, v2))
        pgR.screenshot(path=SHOT3)
        check('v811b 캡처 03 저장: 03_레키60초영상_투명상단바_우측슬림막대_412x900.png', os.path.getsize(SHOT3) > 15000)

        # ══════════════════════ 5. 레키와 일상대화 — 듣는 중 중복 정리 + 파란 원 잔선 제거 ══════════════════════
        pgR.evaluate("() => window.__talk.openView('daily')")
        pgR.wait_for_timeout(450)
        pgR.evaluate("() => window.__talk.startRec()")
        pgR.wait_for_timeout(650)
        LSN_JS = r"""() => { const q = s => document.querySelector(s); const txt = document.body.innerText || '';
          const ring = q('.tr-daily-ring'), rc = getComputedStyle(ring);
          const bub = q('.tr-utype'); const st = q('#rekkiStatus'), sc = getComputedStyle(st); const eq = q('#eq'), eqc = getComputedStyle(eq);
          return { rec: window.__talk.state.rec, status: st.textContent.trim(), statusDisp: sc.display, statusNotice: st.classList.contains('is-notice'),
            statusAria: st.getAttribute('aria-label') || '', eqAria: eq.getAttribute('aria-label') || '', eqRole: eq.getAttribute('role'),
            tag: q('#dailyTag').textContent.trim(), ph: q('#textInput').placeholder, bub: bub ? bub.textContent.trim() : null,
            count: (txt.match(/듣고 있어요/g) || []).length, matches: [q('#dailyTag').textContent.trim(), st.textContent.trim()],
            isRec: q('#chatPane').classList.contains('is-rec'), eqAnim: eqc.animationName,
            ringDisp: rc.display, ringBorder: rc.borderTopWidth, ringOp: rc.opacity, ringAnim: rc.animationName,
            livePrevHidden: q('#livePrev').hidden }; }"""
        l1 = pgR.evaluate(LSN_JS)
        check('v811b-5a 일상대화 듣는 중: 「듣고 있어요」 노출 ≤2곳(무대 배지 1곳 + 헤더 문구는 숨김) · 입력칸 «말씀하시거나 직접 입력...» · 점선 말풍선 0 · 듣기 파장 활성',
              l1['rec'] is True and l1['tag'] == '듣고 있어요…' and '듣고 있어요' in l1['status'] and l1['count'] <= 2
              and l1['statusDisp'] == 'none' and l1['statusNotice'] is False and l1['isRec'] is True and l1['eqAnim'] == 'none'
              and l1['eqRole'] == 'img' and '레키 상태' in l1['eqAria']
              and l1['ph'] == '말씀하시거나 직접 입력...' and l1['bub'] is None and l1['livePrevHidden'] is True, l1)
        check('v811b-5b 레키 왼쪽 앞 볼 파란 원 잔선 제거(CSS 링 display none · border 0 · opacity 0 · animation none)',
              l1['ringDisp'] == 'none' and l1['ringBorder'] == '0px' and float(l1['ringOp']) == 0 and l1['ringAnim'] == 'none', l1)
        pgR.screenshot(path=SHOT4)
        check('v811b 캡처 04 저장: 04_레키와일상대화_듣고있어요정리_412x900.png', os.path.getsize(SHOT4) > 15000)
        # 실제 받아쓰기 글씨가 들어올 때만 점선 말풍선 표시
        pgR.evaluate("() => window.__talk.showLivePreview('사진으로 찍어 보여')")
        pgR.wait_for_timeout(250)
        l2 = pgR.evaluate("() => { const b = document.querySelector('.tr-utype'); return { bub: b ? b.textContent.trim() : null, hasDup: b ? /듣고 있어요/.test(b.textContent) : false }; }")
        check('v811b-5c 실제 받아쓰기 interim 글씨가 들어오면 그때만 오른쪽 점선 말풍선 표시(«사진으로 찍어 보여» · 듣고 있어요 중복 0)',
              l2['bub'] is not None and '사진으로 찍어 보여' in l2['bub'] and l2['hasDup'] is False, l2)
        pgR.evaluate("() => window.__talk.showLivePreview('')")
        pgR.wait_for_timeout(220)
        l3 = pgR.evaluate("() => { const b = document.querySelector('.tr-utype'); return { bub: b ? b.textContent.trim() : null }; }")
        check('v811b-5d 받아쓰기 글씨가 비면 점선 말풍선도 즉시 숨김(빈 안내 중복 0)', l3['bub'] is None, l3)
        pgR.evaluate("() => window.__talk.stopRec('cancel')")
        pgR.wait_for_timeout(450)
        l4 = pgR.evaluate("() => ({ rec: window.__talk.state.rec, ph: document.querySelector('#textInput').placeholder, bub: !!document.querySelector('.tr-utype') })")
        check('v811b-5e 녹음 취소 후 입력칸 안내 원복 · 점선 말풍선 0', l4['rec'] is False and '듣고 있어요' not in l4['ph'] and l4['bub'] is False, l4)

        # ══════════════════════ 6. 유튜브 뷰 — 우측 슬림 통합 막대 (412×900 + 캡처 05) ══════════════════════
        pgR.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        wait_for(pgR, "() => !!document.querySelector('#ytFrame').getAttribute('data-vid')", 6000)
        pgR.wait_for_timeout(900)
        YT_JS = r"""() => { const q = s => document.querySelector(s);
          const r = e => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) }; };
          const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.y, b.y));
          const mb = r(q('#musicBar')), yt = r(q('#ytFrame')), yv = q('#ytFrame'); const vb = q('#volBar'), vf = q('#volFab');
          const gear = { x: yt.r - 52, y: yt.y + 6, r: yt.r - 6, b: yt.y + 50 };
          return { mb, mbHid: q('#musicBar').hidden, mbW: mb.w, mbRightGap: Math.round(innerWidth - mb.r),
            mbBtns: [...q('#musicBar').querySelectorAll('button')].map(b => b.textContent.trim()),
            vbHidden: vb.hidden, vbDisp: getComputedStyle(vb).display, hasBar: q('#talkRoot').classList.contains('has-media-bar'),
            ovGear: Math.round(inter(gear, mb)), ovSplit: Math.round(inter(r(q('#ytSplitBtn')), mb)), ovMusic: Math.round(inter(r(q('#musicBar')), r(q('#ytFrame')))),
            yt, gear, iw: innerWidth }; }"""
        y1 = pgR.evaluate(YT_JS)
        check('v811b-4c 유튜브 뷰: 우측 벽 밀착 슬림 통합 막대(28px · right 0 · 4버튼) · #volBar 숨김 · ⚙️·[2분할] 겹침 0px²',
              y1['mbHid'] is False and 28 <= y1['mbW'] <= 30 and y1['mbRightGap'] == 0 and len(y1['mbBtns']) == 4
              and y1['mbBtns'][0] in ('🔊', '🔇') and y1['mbBtns'][1] == '🎵' and y1['mbBtns'][2] in ('⏸', '▶') and y1['mbBtns'][3] == '✕'
              and y1['hasBar'] is True and y1['vbHidden'] is True and y1['vbDisp'] == 'none' and y1['ovGear'] == 0 and y1['ovSplit'] == 0, y1)
        pgR.screenshot(path=SHOT5)
        check('v811b 캡처 05 저장: 05_유튜브_우측슬림통합막대_412x900.png', os.path.getsize(SHOT5) > 15000)
        pgR.evaluate("() => { try { window.__talk.stopMusic(); window.__talk.openView('home'); } catch (e) {} }")
        pgR.wait_for_timeout(300)
        ctxR.close()

        # ══════════════════════ 7. 360×780 통합 막대 겹침 0 ══════════════════════
        ctxR3 = new_ctx(br, 360, 780)
        pgR3 = ctxR3.new_page()
        pgR3.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 4)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgR3.wait_for_timeout(2500 if LIVE else 2200)
        pgR3.evaluate("() => window.__talk.handleUserText('레키 60초 영상 보여줘')")
        wait_for(pgR3, "() => !document.querySelector('#musicBar').hidden && document.querySelector('#reelVideo').readyState >= 2", 7000)
        pgR3.wait_for_timeout(500)
        r3 = pgR3.evaluate(REEL_JS)
        check('v811b-4d 360×780 60초 영상: 오버레이 27px · 랩 확장(+26px vs 16:9 영상) · 16:9 · 통합 막대 28px right 0 · #volBar 숨김 · 겹침 0',
              24 <= r3['headH'] <= 28 and (r3['wrap']['h'] - r3['vid']['h']) >= 20 and abs(r3['ratio'] - 16 / 9) <= 0.02 and 28 <= r3['mbW'] <= 30
              and r3['mbRightGap'] == 0 and r3['vbHidden'] is True and r3['ovFabBar'] == 0 and r3['ovCloseBar'] == 0, r3)
        ctxR3.close()

        # ══════════════════════ 8. steering 추가 — kb-open 상태바 여백 · «레키야» 호칭 · 입력칸 17px/placeholder ══════════════════════
        ctxK = new_ctx(br, 412, 900)
        pgK = ctxK.new_page()
        pgK.on('pageerror', lambda e: errs.append('kb:pageerror:' + str(e)[:220]))
        pgK.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 6)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgK.wait_for_timeout(2500 if LIVE else 2200)
        # «레키야» 호출 → 사용자를 레키라고 부르지 않음
        pgK.evaluate("() => window.__talk.handleUserText('레키야')")
        wait_for(pgK, "() => window.__talkWakeReply && document.querySelectorAll('#bubbles .tr-msg.ai').length > 0", 3000)
        pgK.wait_for_timeout(350)
        wk = pgK.evaluate("""() => { const ms = [...document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')]; const last = ms.length ? ms[ms.length - 1].textContent.trim() : '';
          return { reply: last, wake: window.__talkWakeReply || null, hasWrong: /레키!\\s*말씀하세요/.test(last) }; }""")
        check('v811b-7 «레키야» 호출 → «네, 말씀하세요!» (사용자를 «레키»라고 부르지 않음 · 잘못된 호칭 0)',
              wk['reply'] == '네, 말씀하세요!' and wk['wake'] and wk['wake']['reply'] == '네, 말씀하세요!' and wk['hasWrong'] is False, wk)
        av1 = pgK.evaluate("""() => { const rows = [...document.querySelectorAll('#bubbles .tr-msg.user')]; const row = rows[rows.length - 1]; const bub = row && row.querySelector('.tr-bub');
          const bb = document.querySelector('#bubbles');
          if (!bub) return { missing: true }; const br = bub.getBoundingClientRect(), rr = row.getBoundingClientRect();
          return { uav: document.querySelectorAll('.tr-uav').length, hasUav: document.querySelectorAll('.tr-msg.user.has-uav').length,
            bubW: Math.round(br.width), bubFont: parseFloat(getComputedStyle(bub).fontSize), inside: br.right <= rr.right + 0.5 && br.right <= innerWidth + 0.5,
            gapRight: Math.round(rr.right - br.right), rowRight: Math.round(rr.right),
            scrollOK: bb.scrollWidth <= bb.clientWidth + 1, docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v811b-10a (v812) 오른쪽 24px 사람 아이콘(👤) 삭제 — 카톡 방식 내 파란 말풍선이 오른쪽 끝까지(아이콘 0개 · 가로 폭 확보 · 넘침 0)',
              not av1.get('missing') and av1['uav'] == 0 and av1['hasUav'] == 0 and av1['gapRight'] <= 3 and av1['inside'] is True
              and av1['scrollOK'] is True and av1['docSW'] <= av1['iw'] + 1, av1)
        # 상태 문구 기본 숨김 · 레키 옆 idle 파장 · 오류/중요 안내만 표시 · aria-label 유지
        wv0 = pgK.evaluate("""() => { const q = s => document.querySelector(s); const st = q('#rekkiStatus'), sc = getComputedStyle(st); const eq = q('#eq'), ec = getComputedStyle(eq); const title = q('.tr-chat-title');
          const be = q('#bubEq'), bec = be ? getComputedStyle(be) : null; const bar = be ? be.querySelector('i') : null, bc = bar ? getComputedStyle(bar) : null;
          const firstAi = q('#bubbles .tr-msg.ai .tr-bub');
          return { statusDisp: sc.display, statusTxt: st.textContent.trim(), statusNotice: st.classList.contains('is-notice'), statusAria: st.getAttribute('aria-label') || '', titleAria: title.getAttribute('aria-label') || '',
            hdrEqDisp: ec.display, eqRole: eq.getAttribute('role'), eqAria: eq.getAttribute('aria-label') || '', eqBars: eq.querySelectorAll('i').length,
            bubEq: !!be, bubEqBars: be ? be.querySelectorAll('i').length : 0, bubEqAnim: bc ? bc.animationName : '', bubEqBg: bc ? bc.backgroundImage.slice(0, 60) : '', bubEqFilter: be ? (bec.backdropFilter || bec.webkitBackdropFilter || 'none') : '',
            inFirstBubble: !!(be && firstAi && firstAi.contains(be)), bubEqRect: (() => { if (!be) return null; const r = be.getBoundingClientRect(), br = firstAi.getBoundingClientRect(); return { h: Math.round(r.height), inside: r.left >= br.left - 1 && r.right <= br.right + 1 && r.top >= br.top - 1 && r.bottom <= br.bottom + 1 }; })() }; }""")
        check('v811b-11a (v812) 상단 «레키 ||||||» 파장 제거(헤더 슬림 · #eq display none) → 첫 레키 말풍선 안 14줄기 파란 파장(idle trEqIdle · backdrop-filter 0) · 상태 문구 기본 숨김 · aria-label 유지',
              wv0['statusDisp'] == 'none' and wv0['statusNotice'] is False and wv0['statusTxt'] == '준비됐어요 · 말씀해 보세요'
              and '레키 상태' in wv0['statusAria'] and '레키 상태' in wv0['titleAria'] and wv0['eqRole'] == 'img' and '레키 상태' in wv0['eqAria']
              and wv0['hdrEqDisp'] == 'none' and wv0['bubEq'] is True and wv0['bubEqBars'] == 14 and wv0['inFirstBubble'] is True
              and wv0['bubEqAnim'] == 'trEqIdle' and 'linear-gradient' in wv0['bubEqBg'] and wv0['bubEqFilter'] == 'none'
              and wv0['bubEqRect']['inside'] is True, wv0)
        pgK.evaluate("() => window.__talk.setStatus('음성이 잠시 안 돼요 · 아래 톡으로 말씀해 주세요')")
        pgK.wait_for_timeout(120)
        wv1 = pgK.evaluate("() => { const st = document.querySelector('#rekkiStatus'); const c = getComputedStyle(st); return { disp: c.display, notice: st.classList.contains('is-notice'), txt: st.textContent.trim(), aria: st.getAttribute('aria-label') || '' }; }")
        pgK.evaluate("() => window.__talk.setStatus('준비됐어요 · 말씀해 보세요')")
        pgK.wait_for_timeout(100)
        wv2 = pgK.evaluate("() => { const st = document.querySelector('#rekkiStatus'); return { disp: getComputedStyle(st).display, notice: st.classList.contains('is-notice') }; }")
        check('v811b-11b 오류/중요 안내(«음성이 잠시 안 돼요…»)일 때만 상태 문구가 짧게 표시 · 기본 상태로 돌아오면 즉시 숨김',
              wv1['disp'] == 'block' and wv1['notice'] is True and '음성이 잠시 안 돼요' in wv1['txt'] and '레키 상태' in wv1['aria']
              and wv2['disp'] == 'none' and wv2['notice'] is False, (wv1, wv2))
        # kb-open 상태(키보드 올라옴) 시뮬레이션 + 포커스
        kb = pgK.evaluate("""() => { const r = document.querySelector('#talkRoot'), h = document.querySelector('.tr-chat-head'), b = document.querySelector('#bubbles'), inp = document.querySelector('#textInput');
          r.classList.add('kb-open'); r.style.setProperty('--root-h', '520px'); inp.focus();
          const rc = getComputedStyle(r), hc = getComputedStyle(h), bc = getComputedStyle(b), ic = getComputedStyle(inp), pc = getComputedStyle(inp, '::placeholder');
          const hr = h.getBoundingClientRect(), ir = inp.getBoundingClientRect(), bub = document.querySelector('#bubbles .tr-bub');
          return { rootPT: parseFloat(rc.paddingTop), rootBg: rc.backgroundColor + '|' + rc.backgroundImage.slice(0, 30), headPT: parseFloat(hc.paddingTop), headTop: Math.round(hr.top), bubPT: parseFloat(bc.paddingTop),
            inpFont: parseFloat(ic.fontSize), inpH: Math.round(ir.height), inpLine: parseFloat(ic.lineHeight), phColor: pc.color, phOpacity: pc.opacity,
            bubbleFont: bub ? parseFloat(getComputedStyle(bub).fontSize) : null, inpScrollOK: inp.scrollHeight <= inp.clientHeight + 1, docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v811b-6 kb-open: 루트·채팅 헤더 padding-top ≥12px + 최상단 배경 확보 · 헤더가 상태바 아래로 내려감(겹침 0) · 말풍선 여백 8px',
              kb['rootPT'] >= 12 and kb['headPT'] >= 12 and kb['headTop'] >= 12 and kb['bubPT'] >= 8 and kb['docSW'] <= kb['iw'] + 1, kb)
        check('v811b-8a 빈 입력칸 18px · 높이 46px 여유(세로 잘림 0) · 말풍선 길이별 크기 적용(보통 15px) · 포커스 placeholder 투명(커서 겹침 0)',
              kb['inpFont'] == 18 and kb['inpH'] >= 44 and kb['inpScrollOK'] is True and kb['bubbleFont'] is not None and abs(kb['bubbleFont'] - 15) <= 0.2
              and (kb['phColor'] == 'rgba(0, 0, 0, 0)' or kb['phOpacity'] == '0'), kb)
        fsq = pgK.evaluate("""() => { const i = document.querySelector('#textInput'); const set = v => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); return { len: v.length, fs: parseFloat(getComputedStyle(i).fontSize), h: Math.round(i.getBoundingClientRect().height) }; };
          return [set('가'.repeat(12)), set('가'.repeat(13)), set('가'.repeat(26)), set('가'.repeat(27)), set('')]; }""")
        check('v811b-8c 입력칸 글 길이 자동: ≤12자 18px · 13~26자 15.5px · 27자+ 13.5px · 비우면 즉시 18px 복귀 · 높이 46px 고정',
              fsq[0]['fs'] == 18 and fsq[1]['fs'] == 15.5 and fsq[2]['fs'] == 15.5 and fsq[3]['fs'] == 13.5 and fsq[4]['fs'] == 18
              and all(x['h'] == 46 for x in fsq), fsq)
        ctxK.close()

        ctxK3 = new_ctx(br, 360, 780)
        pgK3 = ctxK3.new_page()
        pgK3.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 7)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgK3.wait_for_timeout(2400 if LIVE else 2100)
        kb3 = pgK3.evaluate("""() => { const r = document.querySelector('#talkRoot'), inp = document.querySelector('#textInput'); r.classList.add('kb-open'); inp.focus(); inp.value = '안양에서 오산 5톤 견적'; inp.dispatchEvent(new Event('input', { bubbles: true }));
          const ic = getComputedStyle(inp), ir = inp.getBoundingClientRect(); const h = document.querySelector('.tr-chat-head'), hr = h.getBoundingClientRect();
          return { inpFont: parseFloat(ic.fontSize), inpH: Math.round(ir.height), inpW: Math.round(ir.width), headPT: parseFloat(getComputedStyle(h).paddingTop), headTop: Math.round(hr.top),
            bubbleFont: parseFloat(getComputedStyle(document.querySelector('#bubbles .tr-bub')).fontSize), docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v811b-8b 360×780: 입력칸 13자→15.5px · 높이 46px · 폭 온전 · 헤더 top≥12 · 말풍선 15px · 가로 넘침 0',
              kb3['inpFont'] == 15.5 and kb3['inpH'] >= 44 and kb3['inpW'] >= 200 and kb3['headPT'] >= 12 and kb3['headTop'] >= 12
              and abs(kb3['bubbleFont'] - 15) <= 0.2 and kb3['docSW'] <= kb3['iw'] + 1, kb3)
        pgK3.evaluate("() => { document.querySelector('#talkRoot').classList.remove('kb-open'); window.__talk.addBubble('user', '안양에서 오산까지 5톤 윙 견적 좀 알려줘요'); }")
        pgK3.wait_for_timeout(250)
        av3 = pgK3.evaluate("""() => { const rows = [...document.querySelectorAll('#bubbles .tr-msg.user')]; const row = rows[rows.length - 1]; const bub = row.querySelector('.tr-bub'); const bb = document.querySelector('#bubbles');
          const br = bub.getBoundingClientRect(), rr = row.getBoundingClientRect();
          return { n: rows.length, uav: document.querySelectorAll('.tr-uav').length, hasUav: document.querySelectorAll('.has-uav').length, bubW: Math.round(br.width), bubFont: parseFloat(getComputedStyle(bub).fontSize), gapRight: Math.round(rr.right - br.right),
            inside: br.left >= rr.left - 0.5 && br.right <= rr.right + 0.5 && rr.right <= innerWidth + 0.5, scrollOK: bb.scrollWidth <= bb.clientWidth + 1, docSW: document.documentElement.scrollWidth, iw: innerWidth }; }""")
        check('v811b-10b (v812) 360×780 내 파란 말풍선(사람 아이콘 0): 오른쪽 끝 정렬 · 말풍선 폭 충분(≥180px) · 23자 말풍선 15px · 가로 넘침/잘림 0',
              av3['n'] >= 1 and av3['uav'] == 0 and av3['hasUav'] == 0 and av3['bubW'] >= 180 and av3['bubFont'] == 15 and av3['gapRight'] <= 3
              and av3['inside'] is True and av3['scrollOK'] is True and av3['docSW'] <= av3['iw'] + 1, av3)
        # 말풍선 글자 수별 자동 크기: ≤15자 17px · 16~60자 15px · 61자+ 13.5px (360·412 오버플로 0)
        bf = pgK3.evaluate("""() => { const t = window.__talk; const mk = s => { const row = t.addBubble('user', s); const bub = row.querySelector('.tr-bub'); const cs = getComputedStyle(bub); return { len: s.length, fs: parseFloat(cs.fontSize), tag: bub.getAttribute('data-fs'), w: Math.round(bub.getBoundingClientRect().width), h: Math.round(bub.getBoundingClientRect().height), sw: bub.scrollWidth, cw: bub.clientWidth }; };
          const short = mk('네!'), mid = mk('안양에서 오산까지 5톤 윙 견적 알려줘요'), long = mk('아래 만능·서류 유리 폴더를 톡 하면 반원 메뉴에서 표준요금계산서와 구난동의서를 바로 열 수 있어요 그리고 현장 사진도 한 장 더 찍어 보내 주세요');
          const bb = document.querySelector('#bubbles'); return { short, mid, long, docSW: document.documentElement.scrollWidth, iw: innerWidth, bbOK: bb.scrollWidth <= bb.clientWidth + 1 }; }""")
        check('v811b-12a 말풍선 글자 수별 자동 크기: «네!»(2자) 17px · 보통(23자) 15px · 긴 문장(70자+) 13.5px · 잘림/가로 넘침 0',
              bf['short']['len'] <= 15 and bf['short']['fs'] == 17 and bf['short']['tag'] == 'short'
              and 16 <= bf['mid']['len'] <= 60 and bf['mid']['fs'] == 15 and bf['mid']['tag'] == 'mid'
              and bf['long']['len'] >= 61 and bf['long']['fs'] == 13.5 and bf['long']['tag'] == 'long'
              and bf['docSW'] <= bf['iw'] + 1 and bf['bbOK'] is True and bf['long']['sw'] <= bf['long']['cw'] + 1, bf)
        ctxK3.close()

        # ══════════════════════ 13. «• 자동» 손잡이 자유 드래그(터치 즉시) + 시작 힌트 배지 ══════════════════════
        ctxA = new_ctx(br, 412, 900)
        pgA = ctxA.new_page()
        pgA.on('pageerror', lambda e: errs.append('grab:pageerror:' + str(e)[:220]))
        pgA.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 8)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgA.wait_for_timeout(650 if not LIVE else 900)
        h0 = pgA.evaluate("""() => { const g = document.querySelector('#grabber'), h = document.querySelector('#grabHint'), cs = getComputedStyle(h), ic = getComputedStyle(h.querySelector('i')), gr = h.getBoundingClientRect(), gb = g.getBoundingClientRect();
          return { hidden: h.hidden, on: h.classList.contains('is-on'), op: parseFloat(cs.opacity), txt: h.textContent.replace(/\\s+/g, ' ').trim(), font: parseFloat(cs.fontSize), h: Math.round(gr.height), w: Math.round(gr.width),
            above: (gr.top - (gb.top + gb.height / 2)) >= 10 && (gr.top - (gb.top + gb.height / 2)) <= 14, bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none', anim: ic.animationName, iter: ic.animationIterationCount,
            bg: cs.backgroundColor, ta: getComputedStyle(g).touchAction, gz: g.getAttribute('data-gz-active'), info: window.__talkGrabHint || null }; }""")
        check('v811b-13a (v812) 앱 시작 • 자동 모드: 1줄 슬림 반투명 힌트 «↕ 위아래로 밀어 조절» 표시(22px · 화살표 2회 바운스 · backdrop-filter 0 · 손잡이 선 바로 아래 10~12px — 위쪽 유리 칩 안 가림) · touch-action none',
              h0['hidden'] is False and h0['on'] is True and h0['op'] >= 0.9 and '위아래로 밀어 조절' in h0['txt'] and 20 <= h0['h'] <= 24
              and h0['above'] is True and h0['bf'] == 'none' and h0['anim'] == 'trGrabHintBounce' and h0['iter'] == '2'
              and h0['bg'].startswith('rgba(255, 255, 255') and h0['ta'] == 'none' and h0['gz'] == 'auto' and h0['info'] and h0['info']['shown'] is True, h0)
        # 첫 손잡이 터치 → 힌트 즉시 페이드아웃 + 자유 드래그(420 → 가까운 자동 기본 높이 43%로 스냅)
        dr1 = pgA.evaluate("""() => { const g = document.querySelector('#grabber'), r = g.getBoundingClientRect(), y0 = r.top + r.height / 2;
          const ev = (t, y) => g.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, clientX: 206, clientY: y, pointerType: 'touch', button: 0 }));
          ev('pointerdown', y0);
          const hDown = { hidden: document.querySelector('#grabHint').hidden, on: document.querySelector('#grabHint').classList.contains('is-on') };
          ev('pointermove', y0 + 10); ev('pointermove', 420);
          const mid = { h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), dragging: document.querySelector('#talkRoot').classList.contains('is-dragging'), dragH: Math.round(window.__talkDragH || 0) };
          ev('pointerup', 420);
          const imm = { snapCls: document.querySelector('#talkRoot').classList.contains('tr-snap'), snap: window.__talkSnap || null, tr: getComputedStyle(document.querySelector('#appPane')).transitionDuration };
          return { hDown, mid, imm, start: window.__talkDragStart || null }; }""")
        pgA.wait_for_timeout(480)
        dr1b = pgA.evaluate("""() => ({ h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), pin: window.__talk.state.pin, mode: window.__talk.state.mode, gz: document.querySelector('#grabber').getAttribute('data-gz-active'), style: document.querySelector('#appPane').style.height, snapCls: document.querySelector('#talkRoot').classList.contains('tr-snap') })""")
        check('v811b-13b 첫 터치 순간 힌트 페이드아웃 · 끊김 없이 손가락 따라 420px 자유 드래그 · 떼면 가까운 «자동 기본»(387px)로 0.26s 부드럽게 안착(• 자동 유지)',
              dr1['hDown']['hidden'] is False and dr1['hDown']['on'] is False and dr1['mid']['h'] >= 400 and dr1['mid']['dragging'] is True
              and dr1['imm']['snapCls'] is True and dr1['imm']['snap'] and dr1['imm']['snap']['target'] == 'base' and '0.26s' in dr1['imm']['tr']
              and abs(dr1b['h'] - 387) <= 2 and dr1b['pin'] is False and dr1b['mode'] == 'fresh' and dr1b['gz'] == 'auto' and dr1b['snapCls'] is False, (dr1, dr1b))
        # 아래로 크게(600px) → 가까운 «크게» 58%(522px)로 스냅 · 고정
        dr2 = pgA.evaluate("""() => { const g = document.querySelector('#grabber'), r = g.getBoundingClientRect(), y0 = r.top + r.height / 2;
          const ev = (t, y) => g.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 8, clientX: 206, clientY: y, pointerType: 'touch', button: 0 }));
          ev('pointerdown', y0); ev('pointermove', y0 + 10); ev('pointermove', 600); ev('pointerup', 600);
          return { snap: window.__talkSnap || null, snapCls: document.querySelector('#talkRoot').classList.contains('tr-snap') }; }""")
        pgA.wait_for_timeout(480)
        dr2b = pgA.evaluate("""() => ({ h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), pin: window.__talk.state.pin, mode: window.__talk.state.mode, gz: document.querySelector('#grabber').getAttribute('data-gz-active'), style: document.querySelector('#appPane').style.height })""")
        check('v811b-13c 자동 상태에서 아래로 600px 드래그 → 가까운 «크게 58%»(522px) 단에 부드럽게 스냅 · 고정 표시',
              dr2['snap'] and dr2['snap']['target'] == 'big' and dr2['snapCls'] is True and abs(dr2b['h'] - 522) <= 4 and dr2b['pin'] is True and dr2b['mode'] == 'expanded' and dr2b['gz'] == 'pin', (dr2, dr2b))
        ctxA.close()

        # 힌트 자동 2.8초 페이드아웃
        ctxH = new_ctx(br, 412, 900)
        pgH = ctxH.new_page()
        pgH.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 9)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgH.wait_for_timeout(500)
        hh1 = pgH.evaluate("() => ({ hidden: document.querySelector('#grabHint').hidden, on: document.querySelector('#grabHint').classList.contains('is-on'), info: window.__talkGrabHint || null })")
        pgH.wait_for_timeout(3400)
        hh2 = pgH.evaluate("() => ({ hidden: document.querySelector('#grabHint').hidden, on: document.querySelector('#grabHint').classList.contains('is-on'), op: parseFloat(getComputedStyle(document.querySelector('#grabHint')).opacity), info: window.__talkGrabHint || null })")
        check('v811b-13d 힌트는 약 2.8초 뒤 자동으로 부드럽게 페이드아웃(터치 없이도 사라짐)',
              hh1['hidden'] is False and hh1['on'] is True and hh2['on'] is False and hh2['hidden'] is True and hh2['op'] == 0, (hh1, hh2))
        ctxH.close()

        # 터치 이벤트 폴백(touchstart/move/end) — 위로 끝까지 밀면 «말림»으로 스냅
        ctxT = new_ctx(br, 360, 780)
        pgT = ctxT.new_page()
        pgT.on('pageerror', lambda e: errs.append('touch:pageerror:' + str(e)[:220]))
        pgT.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 10)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgT.wait_for_timeout(600)
        td = pgT.evaluate("""() => { const g = document.querySelector('#grabber'), r = g.getBoundingClientRect(), y0 = r.top + r.height / 2; const baseH = Math.round(document.querySelector('#appPane').getBoundingClientRect().height);
          try {
            const mk = (type, y, el, end) => { const tt = new Touch({ identifier: 77, target: g, clientX: 180, clientY: y });
              el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: end ? [] : [tt], targetTouches: end ? [] : [tt], changedTouches: [tt] })); };
            mk('touchstart', y0, g, false); mk('touchmove', y0 + 10, document, false); mk('touchmove', 110, document, false);
            const mid = { h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), dragging: document.querySelector('#talkRoot').classList.contains('is-dragging') };
            mk('touchend', 110, document, true);
            return { ok: true, baseH, mid, snap: window.__talkSnap || null, snapCls: document.querySelector('#talkRoot').classList.contains('tr-snap'), touchAction: getComputedStyle(g).touchAction };
          } catch (e) { return { ok: false, err: String(e) }; } }""")
        pgT.wait_for_timeout(480)
        td2 = pgT.evaluate("""() => ({ h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), pin: window.__talk.state.pin, mode: window.__talk.state.mode, gz: document.querySelector('#grabber').getAttribute('data-gz-active'), mini: document.querySelector('#talkRoot').classList.contains('tr-mini') })""")
        check('v811b-13e 모바일 터치 이벤트(touchstart/move/end) 폴백으로도 위로 자유 드래그 → «말림»(29%·226px) 단에 부드럽게 안착 · 360×780 · 끊김 0',
              td['ok'] is True and td['touchAction'] == 'none' and td['mid']['dragging'] is True and td['mid']['h'] < td['baseH'] - 80
              and td['snap'] and td['snap']['target'] == 'fold' and td['snapCls'] is True
              and abs(td2['h'] - 226) <= 3 and td2['mode'] == 'collapsed' and td2['gz'] == 'fold', (td, td2))
        ctxT.close()

        # pageerror 0
        check('v811b-8 pageerror 0 (전체 시나리오)', len(errs) == 0, errs[:6])

        # ══════════════════════ 9. 버전 태그 + LIVE CDN sha256 ══════════════════════
        ctxV = new_ctx(br, 412, 900)
        pgV = ctxV.new_page()
        pgV.goto(base_url + '&now=1' + (('&t=%d' % (int(time.time()) + 5)) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pgV.wait_for_timeout(1200 if LIVE else 800)
        v = pgV.evaluate("""async () => { const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, cache: sw.includes("var CACHE = 'rekka-24h-v812'"),
            core: sw.includes("'./talk.html?v=812'") && sw.includes("'./assets/talk-mode.css?v=812'") && sw.includes("'./assets/talk-mode.js?v=812'") && sw.includes("'./assets/rk-cctv-v812.css?v=812'"),
            note: sw.indexOf('v812 — ') >= 0, scripts: document.querySelectorAll('script[data-talk-bundle]').length }; }""")
        check('v811b-9a 버전 태그: talk.html?v=812 · talk-mode.css/js?v=812 · sw.js CACHE rekka-24h-v812 + CORE ?v=812 + 주석',
              'talk-mode.js?v=812' in v['js'] and 'talk-mode.css?v=812' in v['css'] and v['cache'] and v['core'] and v['note'] and v['scripts'] == 0, v)
        ctxV.close()

        if LIVE:
            def sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def sha_local(p):
                return hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()
            files = [('talk.html', 'talk.html'), ('assets/talk-mode.css', 'assets/talk-mode.css'), ('assets/talk-mode.js', 'assets/talk-mode.js'), ('sw.js', 'sw.js')]
            hres = {}
            for lp, rp in files:
                try:
                    hres[lp] = (sha('https://rekka24h.kr/rekka-24h/' + rp) == sha_local(lp))
                except Exception as ex:
                    hres[lp] = 'err:' + str(ex)[:60]
            check('v811b-9b LIVE CDN sha256 100% 일치(로컬 = 실서버): talk.html · talk-mode.css · talk-mode.js · sw.js',
                  all(x is True for x in hres.values()), hres)

        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        br.close()
        if httpd:
            httpd.shutdown()

if __name__ == '__main__':
    main()
