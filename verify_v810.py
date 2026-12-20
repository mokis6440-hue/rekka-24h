# -*- coding: utf-8 -*-
"""v810 검증 — 4묶음
  ① 상단 네이비 바 오른쪽 끝 [↻] 새로고침 — 412×900·360×780 겹침/잘림 0 · 1탭 «확인»(2.6초) → 2탭 SW 갱신·캐시 삭제·location.replace(?r=)
  ② 하이브리드 음성 — Whisper 직통(녹음 중 SpeechRecognition 미사용 · 취소/무음은 /api/stt 미전송 0원) ·
     「듣고 있어요…」 13/14초 안전 가드 · 빈 인식 2회 연속 연속 대화 자동 종료 ·
     음악/미디어 재생 중 연속 대화 자동 재시작 잠금(1탭 [톡으로 말하기]로만) · 유튜브 playVideo 자동 복구
  ③ 레키 응답 가속(워커 v810) — 프롬프트 캐싱(고정 SYSTEM_PROMPT 맨 앞 · 동적 정보 뒤) · SSE 스트림(첫 문장 즉시 표시 + 기존 JSON 폴백)
  ④ 유튜브 뷰 스피커(#volFab) ↔ 유튜브 ⚙️·우측 음악 막대 교차 면적 0px² (412×900·360×780)
   사용: python3 verify_v810.py          (로컬)
        LIVE=1 python3 verify_v810.py   (실서버)
"""
import os, sys, time, json, re, threading, functools, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v810'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8873
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=811b&dev=4984'
WORKER_BASE = 'https://rekka-ai-proxy.mokis6440.workers.dev/'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:700]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def wait_for(pg, js, timeout_ms=4000, step=120):
    t0 = time.time()
    while (time.time() - t0) * 1000 < timeout_ms:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return False

REFRESH_JS = r"""() => {
  const q = s => document.querySelector(s);
  const rect = e => { const b = e.getBoundingClientRect(); return {l:b.left, t:b.top, r:b.right, b:b.bottom, w:b.width, h:b.height}; };
  const bar = q('.tr-appbar'), sc = q('#appbarScroll'), btn = q('#refreshBtn');
  if (!bar || !sc || !btn) return { missing: true };
  const B = rect(bar), S = rect(sc), R = rect(btn);
  const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  /* 스크롤 영역 밖으로 잘린 부분은 보이지 않으므로, 칩의 «보이는 부분» = 칩 ∩ 스크롤 클립 */
  const clip = e => { const c = rect(e); return { l: Math.max(c.l, S.l), r: Math.min(c.r, S.r), t: Math.max(c.t, S.t), b: Math.min(c.b, S.b) }; };
  const targets = [['#homeBtn', q('#homeBtn')], ['#favBtn', q('#favBtn')]];
  let chipWorst = 0, chipName = '';
  Array.from(document.querySelectorAll('.tr-chips .tr-chip')).forEach(c => {
    const v = clip(c); if (v.r <= v.l || v.b <= v.t) return;
    const a = inter(R, v); if (a > chipWorst) { chipWorst = a; chipName = c.textContent.trim(); }
  });
  let otherWorst = 0, otherName = '';
  targets.forEach(([sel, el]) => { if (!el) return; const a = inter(R, rect(el)); if (a > otherWorst) { otherWorst = a; otherName = sel; } });
  const cs = getComputedStyle(btn), scs = getComputedStyle(sc);
  const topEl = document.elementFromPoint(R.l + R.w / 2, R.t + R.h / 2);
  return { bar: B, scroll: S, btn: R, btnTxt: btn.textContent.trim(), inBar: btn.parentNode === bar,
    clip: { l: Math.max(0, Math.min(S.l, B.l) - 0), r: Math.min(S.r, B.r) },
    chipOverlap: chipWorst, chipName, otherOverlap: otherWorst, otherName,
    barH: Math.round(B.h), barOverflow: getComputedStyle(bar).overflowX, scrollOverflow: scs.overflowX,
    scrollW: sc.scrollWidth, clientW: sc.clientWidth, docSW: document.documentElement.scrollWidth, iw: innerWidth,
    btnInside: R.l >= B.l && R.r <= B.r + 0.5 && R.t >= B.t - 0.5 && R.b <= B.b + 0.5,
    btnRightGap: +(B.r - R.r).toFixed(1), radius: cs.borderRadius,
    topId: topEl ? (topEl.id || topEl.className || topEl.tagName) : '', arm: btn.classList.contains('is-arm'),
    w: Math.round(R.w), h: Math.round(R.h), visible: cs.display !== 'none' && cs.visibility !== 'hidden' && R.w > 0 && R.h > 0 };
}"""

YT_VOL_JS = r"""() => {
  const q = s => document.querySelector(s);
  const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const fab = q('#volFab'), bar = q('#volBar'), mb = q('#musicBar'), mv = q('#musicBarVol'), yt = q('#ytFrame'), views = q('#appViews'), pill = q('#pillTabs'), head = q('.tr-view-youtube.is-on .tr-view-head') || q('.tr-view-youtube .tr-view-head'), sub = q('#ytSub');
  if (!mb || !mv || !yt) return { missing: true };
  const M = r(mb), V0 = r(mv), Y = r(yt), V = r(views), P = r(pill), H = head ? r(head) : null, B = bar ? r(bar) : {l:0,t:0,r:0,b:0,w:0,h:0}, SB = sub ? r(sub) : null;
  const gear = { l: Y.r - 52, t: Y.t + 6, r: Y.r - 6, b: Y.t + 50 };
  return { mb: M, mv: V0, bar: B, yt: Y, views: V, pill: P, head: H, sub: SB, gear,
    mbHidden: mb.hidden, vbHidden: bar ? bar.hidden : true, fabHidden: fab ? fab.hidden : true, fabDisp: fab ? getComputedStyle(fab).display : 'none', fabW: fab ? Math.round(r(fab).w) : 0, volDisp: mv ? getComputedStyle(mv).display : 'none',
    mbBtns: Array.from(mb.querySelectorAll('button')).map(b => b.textContent.trim()),
    ovGear: Math.round(inter(M, gear)), ovMusic: 0, ovYt: Math.round(inter(M, Y)), ovPill: Math.round(inter(M, P)),
    ovSub: SB ? Math.round(inter(M, SB)) : -1,
    inBar: V0.l >= M.l - 0.5 && V0.r <= M.r + 0.5 && V0.t >= M.t - 0.5 && V0.b <= M.b + 0.5,
    inViews: M.t >= V.t - 0.5 && M.b <= V.b + 0.5 && M.l >= V.l && M.r <= V.r + 0.5,
    mbW: Math.round(M.w), mbRightGap: Math.round(innerWidth - M.r), mvW: Math.round(V0.w), mvH: Math.round(V0.h),
    box: window.__talkVolBarBox, view: window.__talk.state.view, mode: q('#talkRoot').getAttribute('data-mode'),
    rootCls: q('#talkRoot').className, iw: innerWidth };
}"""

def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=811b&dev=4984' % PORT)
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'logs': [], 'reqs': [], 'stt': [], 'sttBodies': [], 'aiReqs': [], 'tts': [],
          'sttText': '안녕 반가워', 'aiResp': None, 'aiSSE': None, 'aiFailStream500': False, 'intentResp': None}

    def h(route):
        u = route.request.url
        if '/api/chat-log' in u:
            try: st['logs'].append(json.loads(route.request.post_data or '{}'))
            except Exception: pass
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/intent' in u:
            ir = st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': '', 'corrected': ''}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(ir, ensure_ascii=False)); return
        if '/api/stt' in u:
            st['stt'].append(u)
            try: st['sttBodies'].append(json.loads(route.request.post_data or '{}'))
            except Exception: st['sttBodies'].append({})
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': st.get('sttText', '안녕 반가워')}, ensure_ascii=False)); return
        if '/api/tts' in u:
            st['tts'].append(u)
            route.fulfill(status=200, content_type='audio/wav', body=base.WAV); return
        if '/api/yt-search' in u:
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '임영웅 겨울비는 내리고', 'channel': '렉카연대', 'duration': '4:00'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/dispatch/radar' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [], 'stats': {}, 'surge': False, 'members': {}})); return
        if '/api/messenger' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true,"items":[],"rooms":[],"notices":[],"messages":[],"data":[]}'); return
        if '/api/group' in u:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true,"room":null,"members":[],"items":[]}'); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u:
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: body = {}
            if route.request.method == 'POST' and '/api/' not in u:
                st['aiReqs'].append(body)
                if st.get('aiFailStream500') and body.get('stream'):
                    route.fulfill(status=500, content_type='application/json', body='{"error":"mock_500"}'); return
                if body.get('stream') and st.get('aiSSE'):
                    sse = st['aiSSE']
                    out = ''
                    for dt in sse.get('deltas', []):
                        out += 'event: delta\ndata: ' + json.dumps({'t': dt}, ensure_ascii=False) + '\n\n'
                    out += 'event: done\ndata: ' + json.dumps(sse['done'], ensure_ascii=False) + '\n\n'
                    route.fulfill(status=200, content_type='text/event-stream; charset=utf-8', body=out); return
                if st.get('aiResp'):
                    route.fulfill(status=200, content_type='application/json', body=json.dumps(dict({'ok': True, 'followups': [], 'items': []}, **st['aiResp']), ensure_ascii=False)); return
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
            if '/api/intent' in u or '/api/stt' in u:
                pass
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
        expect500 = [False]
        pg.on('console', lambda m: (errs.append('412:console:' + m.text[:220]) if (m.type == 'error' and not (expect500[0] and '500' in m.text)) else None))
        url = base_url + (('&t=%d' % int(time.time())) if LIVE else '')
        pg.goto(url, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2700 if LIVE else 2400)

        # ── 0. 버전 태그 ──
        v0 = pg.evaluate("""async () => {
          const js = (document.querySelector('script[src*="talk-mode.js"]') || {}).src || '';
          const css = (document.querySelector('link[href*="talk-mode.css"]') || {}).href || '';
          let sw = ''; try { sw = await (await fetch('sw.js?t=' + Date.now())).text(); } catch (e) {}
          return { js, css, talk: !!window.__talk,
            cache: sw.includes("var CACHE = 'rekka-24h-v811b'"),
            core: sw.includes("'./talk.html?v=811b'") && sw.includes("'./assets/talk-mode.js?v=811b'") && sw.includes("'./assets/talk-mode.css?v=811b'"),
            note: sw.indexOf('v811 — 2026-12-20') >= 0,
            scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length };
        }""")
        check('v811b-0 (v810 회귀) talk-mode.js?v=811b · talk-mode.css?v=811b 로드 · sw.js CACHE rekka-24h-v811b + CORE talk ?v=811b + 첫 화면 지연 묶음 0',
              v0['talk'] and 'talk-mode.js?v=811b' in v0['js'] and 'talk-mode.css?v=811b' in v0['css'] and v0['cache'] and v0['core'] and v0['note']
              and v0['scripts'] == 0 and v0['links'] == 0, v0)

        # ── 1. 상단 [↻] 새로고침 버튼 (412×900) ──
        rf = pg.evaluate(REFRESH_JS)
        check('v810-①a 412×900 상단 네이비 바 오른쪽 끝 [↻] 버튼: 약 32px(30~34×26~32) · 바 안에 온전히 · 오른쪽 끝 정렬 · 홈/★내모음/보이는 탭과 겹침 0px² · 가로 넘침 0',
              not rf.get('missing') and rf['visible'] and rf['btnTxt'] == '↻' and rf['inBar']
              and 28 <= rf['w'] <= 34 and 26 <= rf['h'] <= 32
              and rf['btnInside'] and -1 <= rf['btnRightGap'] <= 16
              and rf['chipOverlap'] == 0 and rf['otherOverlap'] == 0
              and rf['barOverflow'] == 'hidden' and rf['scrollOverflow'] == 'auto'
              and rf['docSW'] <= rf['iw'] and 34 <= rf['barH'] <= 36, rf)
        # 1탭 → «확인»(armed), 페이지 이동 없음
        pg.click('#refreshBtn'); pg.wait_for_timeout(180)
        arm1 = pg.evaluate("() => ({ arm: document.querySelector('#refreshBtn').classList.contains('is-arm'), txt: document.querySelector('#refreshBtn').textContent.trim(), armed: window.__talkRefreshArmed === true, href: location.href, run: window.__talkRefreshRun || 0 })")
        check('v810-①b [↻] 1탭 → 오터치 방지 «확인»(is-arm · 주황) 로 바뀌고 그 시점엔 새로고침/이동 없음(2탭 대기)',
              arm1['arm'] is True and arm1['txt'] == '확인' and arm1['armed'] is True and arm1['run'] == 0 and ('v=811' in arm1['href']), arm1)
        pg.wait_for_timeout(2850)
        arm2 = pg.evaluate("() => ({ arm: document.querySelector('#refreshBtn').classList.contains('is-arm'), txt: document.querySelector('#refreshBtn').textContent.trim(), armed: window.__talkRefreshArmed === true })")
        check('v810-①c «확인» 상태는 2.6초 뒤 자동 해제(«↻» 복귀 · armed 해제) — 안 누르면 새로고침 안 함', arm2['arm'] is False and arm2['txt'] == '↻' and arm2['armed'] is False, arm2)
        pg.screenshot(path=SHOTS + '/01_상단바_새로고침버튼_412x900.png')
        check('v810 캡처 01 저장: 01_상단바_새로고침버튼_412x900.png', os.path.getsize(SHOTS + '/01_상단바_새로고침버튼_412x900.png') > 15000)

        # 2탭 실행 (이동은 잠시 막고 캐시 삭제·URL 계산 확인)
        c0 = pg.evaluate("""async () => { window.__talkNoNav = true; try { const c = await caches.open('rk-test-v810'); await c.add('./sw.js'); } catch (e) { return { err: String(e) }; } return { keys: await caches.keys() }; }""")
        pg.click('#refreshBtn'); pg.wait_for_timeout(120)
        pg.click('#refreshBtn'); pg.wait_for_timeout(500)
        fr1 = pg.evaluate("""async () => ({ info: window.__talkRefreshInfo || null, keys: await caches.keys(), run: window.__talkRefreshRun || 0, href: location.href, st: window.__talk.state ? 'alive' : 'gone', url: window.__talkRefreshInfo && window.__talkRefreshInfo.url })""")
        info1 = fr1.get('info') or {}
        check('v810-①d [↻] 2탭 → caches 전체 삭제(미리 만든 rk-test-v810 포함) · SW update/unregister 호출 · location.replace 대상 = pathname + ?r=<시각>',
              c0.get('keys') is not None and 'rk-test-v810' in (c0.get('keys') or [])
              and 'rk-test-v810' in (info1.get('cachesBefore') or []) and 'rk-test-v810' in (info1.get('cachesDeleted') or [])
              and 'rk-test-v810' not in (fr1.get('keys') or [])
              and bool(re.match(r'^.*/talk\.html\?r=\d+$', str(info1.get('url') or '')))
              and fr1['run'] >= 1 and 'swFound' in info1 and 'swUpdated' in info1 and 'swUnregistered' in info1
              and ('v=811' in fr1['href']), (fr1, info1))
        pg.evaluate("() => { window.__talkNoNav = false; }")

        # ── 4. 유튜브 뷰 스피커 ↔ 유튜브 ⚙️·음악 막대 겹침 0 (412×900) ──
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        pg.wait_for_timeout(1900)
        pg.evaluate("() => { if (window.__talk.state.mode === 'collapsed') { try { window.__talk.restoreDefaultFrame(); } catch (e) {} } }")
        pg.wait_for_timeout(450)
        yv = pg.evaluate(YT_VOL_JS)
        check('v811b-④a 412×900 유튜브 뷰: 우측 벽 밀착 슬림 통합 막대(28px · right 0 · [🔊·🎵·⏸·✕]) · #volFab/#volBar 통째 숨김 · ⚙️·탭 줄·영상과 겹침 0px²',
              not yv.get('missing') and yv['view'] == 'youtube' and yv['mbHidden'] is False and yv['fabW'] == 0 and yv['vbHidden'] is True
              and yv['mbW'] == 28 and yv['mbRightGap'] == 0 and yv['mvW'] == 26 and yv['mvH'] == 26 and yv['inBar']
              and yv['ovGear'] == 0 and yv['ovPill'] == 0 and yv['ovSub'] == 0 and yv['inViews']
              and len(yv['mbBtns']) == 4 and yv['mbBtns'][0] == '🔊' and yv['mbBtns'][1] == '🎵' and yv['mbBtns'][2] in ('⏸','▶') and yv['mbBtns'][3] == '✕', yv)
        pg.screenshot(path=SHOTS + '/02_유튜브_스피커비겹침_음악막대_412x900.png')
        check('v810 캡처 02 저장: 02_유튜브_스피커비겹침_음악막대_412x900.png', os.path.getsize(SHOTS + '/02_유튜브_스피커비겹침_음악막대_412x900.png') > 15000)
        pg.click('#musicBarVol'); pg.wait_for_timeout(300)
        pop = pg.evaluate("() => { const mbv = document.querySelector('#musicBarVol'); return { muted: window.__talk.state.muted, txt: mbv.textContent.trim(), aria: mbv.getAttribute('aria-label') || '', vbHidden: document.querySelector('#volBar').hidden }; }")
        check('v811b-④b 유튜브 뷰 통합 막대 [🔊] 1탭 → 음소거(🔇 · state.muted true) · #volBar 숨김 유지', pop['muted'] is True and pop['txt'] == '🔇' and pop['vbHidden'] is True, pop)
        pg.click('#musicBarVol'); pg.wait_for_timeout(250)
        # 회귀: 다른 소리 화면(60초 영상)도 같은 슬림 통합 막대 하나로 통일
        pg.evaluate("() => window.__talk.openView('reel')"); pg.wait_for_timeout(700)
        rv = pg.evaluate("""() => { const mb = document.querySelector('#musicBar'), mv = document.querySelector('#musicBarVol'), vb = document.querySelector('#volBar'), r = mb.getBoundingClientRect(), v = mv.getBoundingClientRect(); return { hidden: mb.hidden, w: Math.round(r.width), rightGap: Math.round(innerWidth - r.right), mvW: Math.round(v.width), mvH: Math.round(v.height), vbHidden: vb.hidden, btns: Array.from(mb.querySelectorAll('button')).map(b => b.textContent.trim()) }; }""")
        pg.evaluate("() => { try { if (window.__talk.state.view === 'reel') window.__talk.openView('home'); } catch(e) {} }"); pg.wait_for_timeout(400)
        check('v811b-④c (회귀) 60초 영상도 우측 벽 밀착 슬림 통합 막대 28px · [🔊·🎵·⏸·✕] · #volBar 숨김', rv['hidden'] is False and rv['w'] == 28 and rv['rightGap'] == 0 and rv['mvW'] == 26 and rv['mvH'] == 26 and rv['vbHidden'] is True and rv['btns'][0] == '🔊' and rv['btns'][1] == '🎵' and rv['btns'][2] in ('⏸','▶') and rv['btns'][3] == '✕', rv)

        # ── 2. 하이브리드 음성 (412×900) ──
        pg.evaluate("() => { const t = window.__talk; if (t.state.rec) t.stopRec('cancel'); t.setContinuous(false); try { t.stopMusic(); } catch (e) {} t.openView('home'); t.state.thinking = false; t.state.busy = false; t.state.speaking = false; }")
        pg.wait_for_timeout(500)

        # 2-a. Whisper 직통 — 녹음 중 SpeechRecognition 미사용(삐용 0회)
        pg.evaluate("() => { window.__mockSR = undefined; window.__talkLivePreviewSkipped = 0; window.__talk.startRec(); }")
        pg.wait_for_timeout(500)
        wd = pg.evaluate("""() => ({ rec: window.__talk.state.rec, sr: typeof window.__mockSR, lp: !!window.__talkLivePrevOn, skipped: window.__talkLivePreviewSkipped || 0,
          bubble: (document.querySelector('.tr-utype') || {}).textContent || '', ph: document.querySelector('#textInput').placeholder, liveHidden: document.querySelector('#livePrev') ? document.querySelector('#livePrev').hidden : true })""")
        check('v810-②a (v811b) 녹음 시작(Whisper 직통): OS SpeechRecognition 생성/시작 0(삐용 0회) · 점선 말풍선 중복 0 · 입력칸 «말씀하시거나 직접 입력...»',
              wd['rec'] is True and wd['sr'] == 'undefined' and wd['lp'] is False and wd['skipped'] >= 1
              and wd['bubble'] == '' and wd['ph'] == '말씀하시거나 직접 입력...' and wd['liveHidden'] is True, wd)
        stt0 = len(st['stt'])
        pg.evaluate("() => window.__talk.stopRec('cancel')"); pg.wait_for_timeout(450)
        wd2 = pg.evaluate("() => ({ rec: window.__talk.state.rec, bubble: !!document.querySelector('.tr-utype'), ph: document.querySelector('#textInput').placeholder })")
        check('v810-②b 녹음 취소(cancel) → /api/stt 미전송(0원) · 「듣고 있어요…」 말풍선 정리', len(st['stt']) == stt0 and wd2['rec'] is False and wd2['bubble'] is False and '듣고 있어요' not in (wd2['ph'] or ''), (len(st['stt']), stt0, wd2))

        # 2-b. 무음(말 없음) → /api/stt 미전송(0원) · rAF 정지 상태 모사
        pg.evaluate("() => { window.__rafV810 = window.requestAnimationFrame; window.requestAnimationFrame = function () { return 0; }; window.__talk.startRec(); }")
        pg.wait_for_timeout(450)
        pg.evaluate("() => { window.__talk.recState.heard = false; window.__talk.recState.maxRms = 0; window.__talk.stopRec('tap'); }")
        pg.wait_for_timeout(600)
        sil = pg.evaluate("() => ({ stt: 0, rec: window.__talk.state.rec, lastSys: (Array.from(document.querySelectorAll('#bubbles .tr-msg.sys .tr-bub, #bubbles .tr-msg.sys')).slice(-1)[0] || {}).textContent || '' })")
        pg.evaluate("() => { window.requestAnimationFrame = window.__rafV810; }")
        check('v810-②c 무음(발화 없음) 종료 → /api/stt 미전송(0원 · 환각 과금 차단) · «녹음된 소리가 없어요» 안내',
              len(st['stt']) == stt0 and sil['rec'] is False and '녹음된 소리가 없어요' in sil['lastSys'], (len(st['stt']), stt0, sil))

        # 2-c. 말 있음 → Whisper 직통(/api/stt) 1회 전송 → 답변
        st['sttText'] = '안녕 반가워'; st['aiResp'] = {'ok': True, 'reply': '안녕하세요! 반가워요.', 'intent': 'chat', 'command': '', 'followups': []}
        pg.evaluate("() => window.__talk.startRec()"); pg.wait_for_timeout(500)
        pg.evaluate("() => { window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.08; window.__talk.stopRec('tap'); }")
        pg.wait_for_timeout(1500)
        ws = pg.evaluate("""() => ({ stt: window.__talkLastStt, ai: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '', rec: window.__talk.state.rec })""")
        sb = st['sttBodies'][-1] if st['sttBodies'] else {}
        check('v810-②d 말이 있으면 Whisper 직통: /api/stt 1회(data:audio/… base64) 전송 → 받아쓰기 → 레키 답변(스트림 요청 stream:true 포함)',
              len(st['stt']) == stt0 + 1 and str(sb.get('audio', '')).startswith('data:audio/') and len(str(sb.get('audio', ''))) > 200
              and ws['stt'] and ws['stt'].get('text') == '안녕 반가워' and '안녕하세요! 반가워요.' in ws['ai']
              and len(st['aiReqs']) >= 1 and st['aiReqs'][-1].get('stream') is True, (len(st['stt']), sb.keys(), ws['ai'][:40], st['aiReqs'][-1:]))

        # 2-d. 「듣고 있어요…」 안전 가드 (rAF 정지 + 0.7초 단축 가드)
        pg.evaluate("() => { window.__rafV810 = window.requestAnimationFrame; window.requestAnimationFrame = function () { return 0; }; window.__talkListenGuardMs = 700; window.__talkListenGuardFired = 0; window.__talk.startRec(); }")
        pg.wait_for_timeout(1900)
        gd = pg.evaluate("() => ({ rec: window.__talk.state.rec, fired: window.__talkListenGuardFired || 0, bubble: !!document.querySelector('.tr-utype'), ph: document.querySelector('#textInput').placeholder })")
        pg.evaluate("() => { window.requestAnimationFrame = window.__rafV810; window.__talkListenGuardMs = 0; }")
        check('v810-②e 「듣고 있어요…」 안전 타이머(기본 13초 · 단축 모사 0.7초): rAF·인식기가 멈춰도 자동 종료 → 말풍선·입력칸 안내 고착 0',
              gd['rec'] is False and gd['fired'] >= 1 and ('듣고 있어요' not in (gd['ph'] or '')), gd)
        pg.evaluate("() => { window.__talkListenBubbleGuardMs = 600; window.__talkListenBubbleGuardFired = 0; window.__talk.showLivePreview('사진으로 찍어 보여'); window.__talk.showRecListening(); }")
        pg.wait_for_timeout(950)
        bg = pg.evaluate("() => ({ fired: window.__talkListenBubbleGuardFired || 0, bubble: !!document.querySelector('.tr-utype'), ph: document.querySelector('#textInput').placeholder })")
        pg.evaluate("() => { window.__talkListenBubbleGuardMs = 0; }")
        check('v810-②f (v811b) 받아쓰기 점선 말풍선 안전 타이머(14초 · 단축 모사): 녹음 상태가 아니어도 응답 지연·멈춤 시 말풍선 자동 정리',
              bg['fired'] >= 1 and bg['bubble'] is False and ('듣고 있어요' not in (bg['ph'] or '')), bg)

        # 2-e. 무음·빈 인식 2회 연속 → 연속 대화 자동 종료 (조용한 상태 문구)
        pg.wait_for_timeout(200)
        pg.evaluate("() => { window.__rafV810 = window.requestAnimationFrame; window.requestAnimationFrame = function () { return 0; }; window.__talk.setContinuous(true); }")
        wait_for(pg, "() => window.__talk.state.rec === true", 3000)
        c1a = pg.evaluate("() => ({ rec: window.__talk.state.rec, cont: window.__talk.state.continuous, max: window.__talk.CONT_MAX_SILENT })")
        pg.evaluate("() => { window.__talk.recState.heard = false; window.__talk.stopRec('nospeech'); }")
        wait_for(pg, "() => window.__talk.state.rec === true && (window.__talkContEmpty && window.__talkContEmpty.count === 1)", 3500)
        c1b = pg.evaluate("() => ({ empty: window.__talkContEmpty, cont: window.__talk.state.continuous, rec: window.__talk.state.rec, status: document.querySelector('#rekkiStatus').textContent })")
        check('v810-②g 연속 대화 중 무음 1회 → 아직 유지(빈 인식 1/2) · 조용히 다시 듣기 시작',
              c1a['rec'] is True and c1a['max'] == 2 and c1b['empty'] and c1b['empty'].get('count') == 1 and c1b['empty'].get('max') == 2
              and c1b['cont'] is True and c1b['rec'] is True, (c1a, c1b))
        pg.evaluate("() => { window.__talk.recState.heard = false; window.__talk.stopRec('nospeech'); }")
        pg.wait_for_timeout(900)
        c1c = pg.evaluate("""() => ({ cont: window.__talk.state.continuous, off: window.__talkContAutoOff || null, rec: window.__talk.state.rec, stream: window.__talk.recState.stream,
          status: document.querySelector('#rekkiStatus').textContent, lastBub: (Array.from(document.querySelectorAll('#bubbles .tr-bub')).slice(-1)[0] || {}).textContent || '',
          stOver: (() => { const e = document.querySelector('#rekkiStatus'); return e.scrollWidth > e.clientWidth + 1; })(),
          contBtn: document.querySelector('#contBtn').classList.contains('on') })""")
        pg.wait_for_timeout(700)
        c1d = pg.evaluate("() => ({ rec: window.__talk.state.rec })")
        pg.evaluate("() => { window.requestAnimationFrame = window.__rafV810; }")
        check('v810-②h 무음 2회 연속(2/2) → 연속 대화 자동 종료 · 마이크 스트림 해제 · 다시 자동 시작 0 · 조용한 상태 문구(«연속 대화 멈췄어요 · 톡으로 말하기») · 말풍선 도배 0',
              c1c['cont'] is False and c1c['off'] and c1c['off'].get('reason') == 'nospeech' and c1c['off'].get('count', 0) >= 1
              and c1c['rec'] is False and c1d['rec'] is False and c1c['stream'] is None and c1c['contBtn'] is False
              and '연속 대화 멈췄어요' in c1c['status'] and c1c.get('stOver') is False and '아무 말씀이 없어' not in c1c['lastBub'], c1c)

        # 2-f. STT 빈 텍스트(에러/빈 인식) 2회 연속도 자동 종료
        st['sttText'] = ''
        pg.evaluate("() => { window.__talk.setContinuous(true); }")
        wait_for(pg, "() => window.__talk.state.rec === true", 3000)
        pg.wait_for_timeout(350)
        pg.evaluate("() => { window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.05; window.__talk.stopRec('tap'); }")
        wait_for(pg, "() => window.__talkContEmpty && window.__talkContEmpty.reason === 'empty' && window.__talkContEmpty.count === 1", 4000)
        pg.wait_for_timeout(300)
        wait_for(pg, "() => window.__talk.state.rec === true", 3000)
        pg.wait_for_timeout(350)
        pg.evaluate("() => { window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.05; window.__talk.stopRec('tap'); }")
        pg.wait_for_timeout(1500)
        e1 = pg.evaluate("() => ({ cont: window.__talk.state.continuous, off: window.__talkContAutoOff || null, empty: window.__talkContEmpty, rec: window.__talk.state.rec, status: document.querySelector('#rekkiStatus').textContent })")
        st['sttText'] = '안녕 반가워'
        check('v810-②i STT 빈 결과(무음/에러로 텍스트 없음) 2회 연속 → 연속 대화 자동 종료(조용한 상태 문구 · 말풍선 «잘 못 들었어요» 남발 0)',
              e1['cont'] is False and e1['off'] and e1['off'].get('reason') == 'empty' and e1['empty'] and e1['empty'].get('count') == 2
              and e1['rec'] is False and '연속 대화 멈췄어요' in e1['status'], e1)

        # 2-g. 음악 재생 중 연속 대화 자동 재시작 잠금 + 유튜브 재생 복구
        st['sttText'] = '오늘 기분 어때'; st['aiResp'] = {'ok': True, 'reply': '네, 기분 좋아요!', 'intent': 'chat', 'command': '', 'followups': []}
        pg.evaluate("() => { const t = window.__talk; t.setContinuous(false); t.stopMusic(); t.openView('home'); }")
        pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        pg.wait_for_timeout(1900)
        pg.evaluate("() => { if (window.__talk.state.mode === 'collapsed') { try { window.__talk.restoreDefaultFrame(); } catch (e) {} } window.__talkYtCmds = []; window.__talkYtResumed = null; window.__talkContMusicLock = null; window.__talkContMusicLocked = false; window.__talkContEmpty = null; window.__talkContAutoOff = null; window.__talk.setContinuous(true); }")
        pg.wait_for_timeout(800)
        m0 = pg.evaluate("() => ({ rec: window.__talk.state.rec, cont: window.__talk.state.continuous, duck: window.__talkYtDuck, cmds: (window.__talkYtCmds || []).slice(), media: window.__talk.mediaPlayingForVoice() })")
        check('v810-②j 음악 재생 중 [말로 다 한다] → 음악은 끊지 않고 볼륨 덕킹(25%)만 하고 듣기 시작(mediaPlayingForVoice true)',
              m0['rec'] is True and m0['cont'] is True and m0['media'] is True and m0['duck'] and m0['duck'].get('ducked') is True and m0['duck'].get('pct') == 25
              and 'setVolume' in m0['cmds'] and 'pauseVideo' not in m0['cmds'], m0)
        pg.evaluate("() => { window.__rafV810 = window.requestAnimationFrame; window.requestAnimationFrame = function () { return 0; }; window.__talk.recState.heard = false; window.__talk.stopRec('nospeech'); }")
        pg.wait_for_timeout(1100)
        m1 = pg.evaluate("""() => ({ locked: window.__talkContMusicLocked === true, lock: window.__talkContMusicLock || null, empty: window.__talkContEmpty || null,
          cont: window.__talk.state.continuous, rec: window.__talk.state.rec, status: document.querySelector('#rekkiStatus').textContent,
          cmds: (window.__talkYtCmds || []).slice(), duck: window.__talkYtDuck, resumed: window.__talkYtResumed || null,
          stOver: (() => { const e = document.querySelector('#rekkiStatus'); return e.scrollWidth > e.clientWidth + 1; })(),
          bubble: !!document.querySelector('.tr-utype'), ph: document.querySelector('#textInput').placeholder })""")
        pg.wait_for_timeout(900)
        m2 = pg.evaluate("() => ({ rec: window.__talk.state.rec, locked: window.__talkContMusicLocked === true })")
        check('v810-②k 음악 재생 중 연속 대화 자동 재시작 잠금: 무음 뒤에도 자동으로 다시 듣지 않음(rec false 유지 · lock 1+) · 상태 «음악 재생 중 · 톡으로 말하기» (잘림 0) · 「듣고 있어요…」 말풍선 정리',
              m1['locked'] is True and m1['lock'] and m1['lock'].get('count', 0) >= 1 and m1['cont'] is True and m1['rec'] is False and m2['rec'] is False and m2['locked'] is True
              and '음악 재생 중' in m1['status'] and m1.get('stOver') is False and m1['bubble'] is False and '듣고 있어요' not in (m1['ph'] or ''), (m1, m2))
        check('v810-②l 마이크 진입으로 멈췄을 수 있는 유튜브를 마이크 종료 시 playVideo 로 자동 복구 + 원음량(100%) 복구 · pauseVideo 0',
              'playVideo' in m1['cmds'] and 'pauseVideo' not in m1['cmds'] and m1['cmds'].count('setVolume') >= 2
              and m1['duck'] and m1['duck'].get('ducked') is False and m1['duck'].get('pct') == 100 and m1['resumed'] and m1['resumed'].get('count', 0) >= 1, (m1['cmds'], m1['duck'], m1['resumed']))
        pg.screenshot(path=SHOTS + '/03_연속대화_음악보호_말풍선정리_412x900.png')
        check('v810 캡처 03 저장: 03_연속대화_음악보호_말풍선정리_412x900.png', os.path.getsize(SHOTS + '/03_연속대화_음악보호_말풍선정리_412x900.png') > 15000)
        # 사용자가 [톡으로 말하기] 1탭 → 그 턴은 열린다
        pg.click('#micBtn'); pg.wait_for_timeout(800)
        m3 = pg.evaluate("() => ({ rec: window.__talk.state.rec, lockedVar: window.__talkContMusicLocked === true, duck: window.__talkYtDuck, cmds: (window.__talkYtCmds || []).slice(), cont: window.__talk.state.continuous })")
        check('v810-②m 잠금 중 [톡으로 말하기] 1탭 → 그 턴은 듣기 시작(rec true) · 다시 볼륨 덕킹(25%) · 연속 대화 설정은 유지',
              m3['rec'] is True and m3['lockedVar'] is False and m3['cont'] is True and m3['duck'] and m3['duck'].get('ducked') is True and 'setVolume' in m3['cmds'], m3)
        pg.evaluate("() => { window.requestAnimationFrame = window.__rafV810; window.__talk.recState.heard = true; window.__talk.recState.lastLoud = Date.now(); window.__talk.recState.maxRms = 0.06; window.__talk.stopRec('tap'); }")
        pg.wait_for_timeout(2900)
        m4 = pg.evaluate("() => ({ locked: window.__talkContMusicLocked === true, lock: window.__talkContMusicLock || null, rec: window.__talk.state.rec, cont: window.__talk.state.continuous, ai: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '', cmds: (window.__talkYtCmds || []).slice(), resumed: window.__talkYtResumed || null })")
        check('v810-②n 그 턴 답변 완료 후에도 음악 재생 중이면 다시 자동 재시작 잠금(rec false) · 답변 완료 때 playVideo 자동 복구 유지 · 답변 말풍선 정상',
              m4['locked'] is True and m4['rec'] is False and m4['cont'] is True and '네, 기분 좋아요!' in m4['ai']
              and m4['lock'] and m4['lock'].get('count', 0) >= 2 and 'playVideo' in m4['cmds'] and 'pauseVideo' not in m4['cmds']
              and m4['resumed'] and m4['resumed'].get('count', 0) >= 1, (m4['locked'], m4['rec'], m4['ai'][:40], m4['lock'], m4['cmds'], m4['resumed']))
        # 사용자가 음악 막대로 직접 일시정지(__talkMiniPaused)한 경우엔 playVideo 복구 금지
        pr = pg.evaluate("""() => { window.__talkYtCmds = []; window.__talkMiniPaused = true; const r = window.__talk.voiceYtResume('test-paused'); const cmds = (window.__talkYtCmds || []).slice(); window.__talkMiniPaused = false; return { r: r, cmds: cmds }; }""")
        check('v810-②o 사용자가 음악 막대로 직접 일시정지(__talkMiniPaused)한 유튜브는 자동 복구(playVideo)하지 않음', pr['r'] is False and 'playVideo' not in pr['cmds'], pr)
        # 음악을 끄면 잠금 해제 → 핸즈프리 자동 듣기 복귀
        pg.evaluate("() => { window.__talk.stopMusic(); }")
        pg.wait_for_timeout(1400)
        un = pg.evaluate("() => ({ cont: window.__talk.state.continuous, locked: window.__talkContMusicLocked === true, rec: window.__talk.state.rec, unlock: window.__talkContMusicUnlock || null, status: document.querySelector('#rekkiStatus').textContent })")
        pg.evaluate("() => { const t = window.__talk; if (t.state.rec) t.stopRec('cancel'); t.setContinuous(false); t.openView('home'); }")
        pg.wait_for_timeout(300)
        check('v810-②p 음악을 끄면(✕·정지) 음악 잠금 해제 → 핸즈프리 자동 듣기 재개', un['cont'] is True and un['locked'] is False and un['rec'] is True and un['unlock'] is not None, un)

        # ── 3. SSE 스트리밍 클라이언트 ──
        # 3-a. route 로 SSE 응답(delta 2 + done) → 첫 문장/최종 답변
        st['aiSSE'] = {'deltas': ['첫 문장이에요. ', '두 번째 문장이에요.'],
                       'done': {'fallback': False, 'reply': '첫 문장이에요. 두 번째 문장이에요.', 'intent': 'chat', 'command': '', 'params': {}, 'images': [], 'followups': ['더 물어보기'], 'model': 'gpt-4o-mini', 'usage': None}}
        pg.evaluate("() => { window.__talkStreamInfo = null; window.__talkStreamShownText = ''; window.__talkStreamPreview = 0; }")
        pg.evaluate("() => window.__talk.handleUserText('오늘 기분 어때')")
        pg.wait_for_timeout(1400)
        sse1 = pg.evaluate("""() => ({ info: window.__talkStreamInfo, shown: window.__talkStreamShownText || '', preview: window.__talkStreamPreview || 0,
          ai: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '',
          chips: Array.from(document.querySelectorAll('#bubbles .tr-chip, #bubbles [data-chip]')).map(x => x.textContent.trim()).slice(-4),
          typing: !!document.querySelector('.tr-type-tx'), streamReq: (window.__talkStreamProbe = null) })""")
        st['aiSSE'] = None
        check('v810-③a 클라이언트 SSE 수신: 요청 stream:true → event delta 2개 수신해 「레키가 생각 중」 말풍선에 첫 문장 즉시 표시 · event done 최종 JSON 으로 답변 말풍선·후속 칩 정상',
              len(st['aiReqs']) >= 1 and st['aiReqs'][-1].get('stream') is True
              and sse1['info'] and sse1['info'].get('used') is True and sse1['info'].get('deltas') == 2
              and '첫 문장이에요.' in sse1['shown'] and sse1['preview'] >= 1
              and sse1['ai'] == '첫 문장이에요. 두 번째 문장이에요.' and sse1['typing'] is False, (sse1['info'], sse1['shown'], sse1['ai']))

        # 3-b. 지연 스트림(첫 문장 먼저 표시되는지 시간 순서 확인) — fetch 를 페이지에서 모사
        pg.evaluate("""() => {
          window.__origFetchV810 = window.fetch; window.__talkStreamShownText = ''; window.__talkStreamInfo = null;
          window.fetch = function (url, opts) {
            try {
              if (String(url).indexOf('rekka-ai-proxy.mokis6440.workers.dev') >= 0 && opts && opts.body && String(opts.body).indexOf('"stream":true') >= 0) {
                const enc = new TextEncoder();
                const stt = new ReadableStream({ start(c) {
                  c.enqueue(enc.encode('event: delta\\ndata: {"t":"지금 바로 첫 문장이에요. "}\\n\\n'));
                  setTimeout(function () { try { c.enqueue(enc.encode('event: delta\\ndata: {"t":"잠시 뒤 두 번째 문장이에요."}\\n\\n')); } catch (e) {} }, 700);
                  setTimeout(function () { try { c.enqueue(enc.encode('event: done\\ndata: ' + JSON.stringify({ fallback: false, reply: '지금 바로 첫 문장이에요. 잠시 뒤 두 번째 문장이에요.', intent: 'chat', command: '', params: {}, images: [], followups: [], model: 'gpt-4o-mini' }) + '\\n\\n')); c.close(); } catch (e) {} }, 950);
                } });
                return Promise.resolve(new Response(stt, { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } }));
              }
            } catch (e) {}
            return window.__origFetchV810.apply(this, arguments);
          };
        }""")
        pg.evaluate("() => { window.__talk.handleUserText('시간차 스트림 테스트'); }")
        pg.wait_for_timeout(420)
        mid = pg.evaluate("""() => ({ busy: window.__talk.state.busy, shown: window.__talkStreamShownText || '', typ: (document.querySelector('.tr-type-tx') || {}).textContent || '',
          lastAi: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '' })""")
        pg.wait_for_timeout(1200)
        fin2 = pg.evaluate("""() => ({ busy: window.__talk.state.busy, shown: window.__talkStreamShownText || '', typ: (document.querySelector('.tr-type-tx') || {}).textContent || '',
          lastAi: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '' })""")
        pg.evaluate("() => { window.fetch = window.__origFetchV810; }")
        check('v810-③b 첫 문장 즉시 표시: 스트림이 아직 안 끝난 시점(0.42초)에 첫 문장이 말풍선에 이미 보이고 · 완료(1.0초+) 후 최종 답변 말풍선으로 교체',
              mid['busy'] is True and '지금 바로 첫 문장이에요.' in mid['shown'] and '지금 바로 첫 문장이에요.' in mid['typ'] and '두 번째' not in mid['typ']
              and fin2['busy'] is False and fin2['lastAi'] == '지금 바로 첫 문장이에요. 잠시 뒤 두 번째 문장이에요.', (mid, fin2))

        # 3-c. 스트림 실패(500) → 기존 비스트림 JSON 경로로 안전 폴백
        before_reqs = len(st['aiReqs'])
        expect500[0] = True
        st['aiFailStream500'] = True; st['aiResp'] = {'ok': True, 'reply': '비스트림 폴백 응답이에요.', 'intent': 'chat', 'command': '', 'followups': []}
        pg.evaluate("() => window.__talk.handleUserText('폴백 테스트')")
        pg.wait_for_timeout(1500)
        fb = pg.evaluate("() => ({ ai: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0] || {}).textContent || '', info: window.__talkStreamInfo || null })")
        newreqs = st['aiReqs'][before_reqs:]
        st['aiFailStream500'] = False; st['aiResp'] = None; expect500[0] = False
        check('v810-③c 스트림 실패(HTTP 500) → 기존 비스트림 JSON 경로로 안전 폴백(2번째 요청 stream 없음) → 정상 답변',
              '비스트림 폴백 응답이에요.' in fb['ai'] and len(newreqs) >= 2 and newreqs[0].get('stream') is True and not newreqs[1].get('stream'), (fb, [(r.get('stream'), r.get('query')) for r in newreqs]))

        # 3-d. 워커 소스 단위 확인 (프롬프트 캐싱 순서 · SSE · 버전) — eval + GET /
        wp = '/workspace/work/rekka-seo/worker/worker.js'
        wsrc = open(wp, encoding='utf-8').read() if os.path.exists(wp) else ''
        pgW = ctx.new_page(); werrs = []
        pgW.on('pageerror', lambda e: werrs.append(str(e)[:200]))
        pgW.goto('about:blank')
        wu = {}
        if wsrc:
            stripped = wsrc.replace('export class MsgRoom', 'class MsgRoom').replace('export default {', 'window.__expDefault = {')
            stripped += '\n;window.__WT = { rkPartialReplyText, buildMessages, rkFinalizeChat, rk809PhoneText, rk807iMoneyText, chatNorm };'
            try:
                pgW.evaluate("(src) => { (0, eval)(src); }", stripped)
                wu = pgW.evaluate("""() => {
                  const W = window.__WT;
                  const m1 = W.buildMessages({ query: '안녕', appMode: 'daily', locationName: '경기 안산시 부곡동', weatherText: '맑음', history: [{ role: 'user', content: '전 질문' }, { role: 'assistant', content: '전 답' }] });
                  const m2 = W.buildMessages({ query: '견인 요금', appMode: 'tow', locationName: '서울', history: [] });
                  const p1 = W.rkPartialReplyText('{"reply":"네, 알겠');
                  const p2 = W.rkPartialReplyText('{"intent":"chat","reply":"이선희 노래예요 \\u2014 좋아요!"}');
                  return { roles: m1.map(x => x.role), sys0Same: m1[0].content === m2[0].content, sys0IsPrompt: m1[0].content.indexOf('렉카연대 24시 상담비서') >= 0,
                    refBeforeUser: m1[m1.length - 2].role === 'system' && m1[m1.length - 2].content.indexOf('[참고 정보]') === 0 && m1[m1.length - 1].content === '안녕',
                    modeInTail: m1[m1.length - 2].content.indexOf('[지금은') >= 0 && m2[m2.length - 2].content.indexOf('견인차모드') >= 0,
                    histMid: m1[1].content === '전 질문' && m1[2].content === '전 답', p1, p2,
                    sseSrc: true };
                }""")
            except Exception as ex:
                werrs.append('eval:' + str(ex)[:200])
        check('v810-③d 워커 프롬프트 캐싱 구조: 맨 앞 system = 고정 SYSTEM_PROMPT(모드·위치 무관하게 동일) · history 뒤 [참고 정보 + 모드 지침] · 맨 끝 질문 · 스트림 reply 부분 추출기 정확',
              wsrc and not werrs and wu.get('roles') == ['system', 'user', 'assistant', 'system', 'user'] and wu.get('sys0Same') is True and wu.get('sys0IsPrompt') is True
              and wu.get('refBeforeUser') is True and wu.get('modeInTail') is True and wu.get('histMid') is True
              and wu.get('p1') == '네, 알겠' and wu.get('p2') == '이선희 노래예요 — 좋아요!', (werrs[:2], wu))
        check('v810-③e 워커 소스: stream:true 옵션 · text/event-stream · event delta/done · 기본 JSON 응답 유지 · version v810',
              ("wantStream" in wsrc) and ("text/event-stream" in wsrc) and ("event: " in wsrc) and ("rkFinalizeChat" in wsrc)
              and ("version: 'v810'" in wsrc) and ("rkChat" not in wsrc), '')
        pgW.close()
        try:
            rq = urllib.request.Request(WORKER_BASE, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=25) as r:
                vj = json.loads(r.read().decode('utf-8'))
            check('v810-③f 워커 GET / version = v810', vj.get('version') == 'v810', vj.get('version'))
        except Exception as ex:
            check('v810-③f 워커 GET / version = v810', False, str(ex)[:120])
        ctx.close()

        # ══════════════════════════ 360×780 ══════════════════════════
        ctx2 = new_ctx(br, 360, 780)
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('360:pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: errs.append('360:console:' + m.text[:220]) if m.type == 'error' else None)
        pg2.goto(base_url + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg2.wait_for_timeout(2700 if LIVE else 2400)
        rf2 = pg2.evaluate(REFRESH_JS)
        check('v810-①e 360×780 상단 [↻] 버튼: 약 32px · 바 안에 온전히 · 홈/★내모음/보이는 탭과 겹침 0px² · 가로 넘침 0',
              not rf2.get('missing') and rf2['visible'] and rf2['btnTxt'] == '↻' and rf2['inBar']
              and 28 <= rf2['w'] <= 34 and 26 <= rf2['h'] <= 32 and rf2['btnInside'] and -1 <= rf2['btnRightGap'] <= 16
              and rf2['chipOverlap'] == 0 and rf2['otherOverlap'] == 0 and rf2['docSW'] <= rf2['iw'] and 34 <= rf2['barH'] <= 36, rf2)
        pg2.screenshot(path=SHOTS + '/01b_상단바_새로고침버튼_360x780.png')
        pg2.evaluate("() => window.__talk.openView('youtube', { query: '유튜브에서 임영웅 겨울비는 내리고 틀어줘' })")
        pg2.wait_for_timeout(1900)
        pg2.evaluate("() => { if (window.__talk.state.mode === 'collapsed') { try { window.__talk.restoreDefaultFrame(); } catch (e) {} } }")
        pg2.wait_for_timeout(450)
        yv2 = pg2.evaluate(YT_VOL_JS)
        check('v811b-④d 360×780 유튜브 뷰: 우측 슬림 통합 막대 28px right 0 · #volFab/#volBar 숨김 · ⚙️·탭 줄·영상과 겹침 0px²',
              not yv2.get('missing') and yv2['mbHidden'] is False and yv2['fabW'] == 0 and yv2['vbHidden'] is True
              and yv2['mbW'] == 28 and yv2['mbRightGap'] == 0 and yv2['mvW'] == 26 and yv2['mvH'] == 26 and yv2['inBar']
              and yv2['ovGear'] == 0 and yv2['ovPill'] == 0 and yv2['ovSub'] == 0 and yv2['inViews'], yv2)
        pg2.screenshot(path=SHOTS + '/02b_유튜브_스피커비겹침_음악막대_360x780.png')
        ctx2.close()

        # ══════════════════════════ [↻] 실제 강제 새로고침(이동) · SW 해제 ══════════════════════════
        ctx3 = new_ctx(br, 412, 900)
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs.append('nav:pageerror:' + str(e)[:300]))
        pg3.on('console', lambda m: errs.append('nav:console:' + m.text[:220]) if m.type == 'error' else None)
        pg3.goto(base_url + (('&t=%d' % int(time.time())) if LIVE else ''), wait_until='domcontentloaded', timeout=60000)
        pg3.wait_for_timeout(2500 if LIVE else 2200)
        pg3.click('#refreshBtn'); pg3.wait_for_timeout(140)
        pg3.click('#refreshBtn')
        nav_ok = False
        try:
            pg3.wait_for_url(re.compile(r'talk\.html\?r=\d+'), timeout=10000)
            nav_ok = True
        except Exception:
            nav_ok = False
        pg3.wait_for_timeout(1600)
        nav = pg3.evaluate("() => ({ url: location.href, alive: !!window.__talk && !!window.__talk.aiChatFetch, btn: !!document.getElementById('refreshBtn') })")
        check('v810-①f [↻] 2탭 실제 실행 → location.replace(pathname + ?r=<시각>) 로 최신판 강제 재이동 · 새 페이지 정상 부팅(talk-mode v811 · [↻] 버튼 유지)',
              nav_ok and re.search(r'talk\.html\?r=\d+', nav['url']) is not None and nav['alive'] is True and nav['btn'] is True, (nav_ok, nav))
        # SW 등록이 가능한 환경이면 update/unregister 까지 실제 확인
        sw_reg = pg3.evaluate("async () => { try { if (!navigator.serviceWorker) return { skip: true }; const r = await navigator.serviceWorker.register('./sw.js'); return { ok: !!r }; } catch (e) { return { err: String(e && e.message || e).slice(0, 80) }; } }")
        sw_res = {'sw_reg': sw_reg}
        if sw_reg.get('ok'):
            got = wait_for(pg3, "async () => { try { const rs = await navigator.serviceWorker.getRegistrations(); return rs.length >= 1; } catch (e) { return false; } }", 8000, 300)
            info = pg3.evaluate("async () => { window.__talkNoNav = true; const info = await window.__talk.hardRefreshNow(); const rs = await navigator.serviceWorker.getRegistrations(); return { info, regs: rs.length }; }")
            sw_res.update({'got': got, 'info': info.get('info'), 'regsAfter': info.get('regs')})
            pg3.evaluate("() => { window.__talkNoNav = false; }")
        check('v810-①g SW 등록 환경: hardRefreshNow → 서비스워커 update·unregister 수행(등록 0개로) · 캐시 삭제 · ?r= URL',
              sw_reg.get('ok') is True and got is True and sw_res.get('info') and sw_res['info'].get('swFound', 0) >= 1 and sw_res['info'].get('swUpdated', 0) >= 1
              and sw_res['info'].get('swUnregistered', 0) >= 1 and sw_res.get('regsAfter') == 0, sw_res)
        ctx3.close()

        check('v810-JS 실행 중 pageerror/console error 0 (412×900 · 360×780 · 새로고침 이동)', len(errs) == 0, errs[:6])
        br.close()
    if httpd: httpd.shutdown()

    print('\nFAILS(%d): %s' % (len(fails), fails), flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
