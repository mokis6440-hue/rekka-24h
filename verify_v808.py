# -*- coding: utf-8 -*-
"""v808 밤샘 통합 업그레이드 검증 (10개 확정 항목 + steering 4건)
   ① 2안 하단 유리 반원 아크 메뉴 · ② 입력칸 [🔊/🔇] 타건음 + «무음» close 오발동 차단
   ③ 도로 CCTV 기본/마지막 좌표 즉시 조회 · ④ 홈 «내 모음» 위 빈 여백 제거
   ⑤ 요약 1줄+«차량 차량번호» 중복 제거+[⤢ 크게 보기] · ⑥ [고정/자동/말림] 입력창 바로 위
   ⑦ 하체작업 5개 세부 칩 · ⑧ 입력창 경계까지 확장(~88.7%)+채팅 시작 0.2s 말아올림
   ⑨ 좌우 스와이프(유리 폴더 탭·멀티 페이지·서류·홈) · ⑩ 순환 첫인사+«레키» 통일
   S1 음성 중 유튜브 pause 금지·덕킹·재개 · S2 음성 턴 chat-logs voice:1 · S3 미니 바 유튜브 썸네일 덮개 제거 · S4 음악 중 voiceFallback 오발동 보강 · S5 미니 바 버튼 38px
   사용: python3 verify_v808.py          (로컬)
        LIVE=1 python3 verify_v808.py   (실서버)
"""
import os, sys, time, json, threading, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v808'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8867
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=811b&dev=4984'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:600]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

def touch_swipe_js(sel, x1, x2, y=500):
    return """(() => { const g=document.querySelector(%s); const mk=(t,x,y)=>new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[new Touch({identifier:1,target:g,clientX:x,clientY:y})],changedTouches:[new Touch({identifier:1,target:g,clientX:x,clientY:y})]}); g.dispatchEvent(mk('touchstart',%d,%d)); g.dispatchEvent(mk('touchend',%d,%d)); })()""" % (json.dumps(sel), x1, y, x2, y + 4)

def drag_grabber(pg, y_to=895, pid=3):
    pg.evaluate("""(y) => { const g=document.querySelector('#grabber'); const r=g.getBoundingClientRect(); const y0 = (r.height > 2 ? r.top + 5 : r.top); g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:%d,clientX:r.left+10,clientY:y0,pointerType:'touch',button:0})); g.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:%d,clientX:r.left+10,clientY:y,pointerType:'touch'})); g.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:%d,clientX:r.left+10,clientY:y,pointerType:'touch'})); }""" % (pid, pid, pid), y_to)


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=811b&dev=4984' % PORT)
    if LIVE: url += '&t=%d' % int(time.time())
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    st = {'logs': [], 'reqs': [], 'cctvUrls': []}
    def h(route):
        u = route.request.url
        if '/api/cctv' in u:
            st['cctvUrls'].append(u)
            its = [{'name': '[서해안선] 순산터널', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '서해안선', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.8},
                   {'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 1.2}]
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': its}, ensure_ascii=False)); return
        if '/api/chat-log' in u:
            try: st['logs'].append(json.loads(route.request.post_data or '{}'))
            except Exception: pass
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if route.request.method == 'POST' and 'rekka-ai-proxy.mokis6440.workers.dev' in u:
            try: st['reqs'].append({'url': u, 'body': json.loads(route.request.post_data or '{}')})
            except Exception: st['reqs'].append({'url': u, 'body': {}})
        base.make_routes(st)(route)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        for pat in ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                    'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                    'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**']:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        errs = []
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('console:' + m.text[:220]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2700 if LIVE else 2400)

        # ══ 0. 버전 ══
        v0 = pg.evaluate("""async () => { const js=(document.querySelector('script[src*="talk-mode.js"]')||{}).src||''; const css=(document.querySelector('link[href*="talk-mode.css"]')||{}).href||''; let sw=''; try { sw = await (await fetch('sw.js?t='+Date.now())).text(); } catch(e) {} return { js, css, talk: !!window.__talk, cache809: sw.includes(\"var CACHE = 'rekka-24h-v811b'\") }; }""")
        check('v811b-0 (v808 회귀) talk-mode.js?v=811b · talk-mode.css?v=811b 로드 · sw.js CACHE rekka-24h-v811b', v0['talk'] and 'talk-mode.js?v=811b' in v0['js'] and 'talk-mode.css?v=811b' in v0['css'] and v0['cache809'], v0)

        # ══ ⑩ 순환 첫인사 (첫 상호작용 전에 확인) ══
        g0 = pg.evaluate("""() => { const b=document.querySelector('#bubbles .tr-msg.ai[data-greet="1"] .tr-bub > span'); return { txt: b ? b.textContent : (document.querySelector('#bubbles .tr-msg.ai .tr-bub')||{}).textContent || '', g: window.__talkGreeting, cls: document.querySelector('#bubbles .tr-msg.ai').className }; }""")
        check('v808-⑩a 순환 첫인사 1번 문구 «레키 여기 있어요! 길 위에서 뭐가 급하세요?» · 4문구 · 4~5초(4500ms) · 콜센터 «안녕하세요, 레키예요!» 폐기',
              g0['txt'] == '레키 여기 있어요! 길 위에서 뭐가 급하세요?' and g0['g'] and len(g0['g']['lines']) == 4 and 4000 <= g0['g']['ms'] <= 5000
              and '안녕하세요, 레키예요!' not in g0['txt'] and g0['g']['lines'][3] == '불편한 점이나 개선사항은 [피드백·개선 문의]로 편하게 남겨 주세요!', g0)
        pg.wait_for_timeout(4300)
        g1 = pg.evaluate("() => ({ txt: document.querySelector('#bubbles .tr-msg.ai[data-greet=\"1\"] .tr-bub > span').textContent, g: window.__talkGreeting, ticks: window.__talkGreetTicks || 0 })")
        check('v808-⑩b 4.5초 뒤 다음 문구로 부드럽게 순환(페이드) — «무엇이든 물어보세요! 견인·요금·CCTV·일상 대화까지 다 돼요.»',
              g1['txt'] == '무엇이든 물어보세요! 견인·요금·CCTV·일상 대화까지 다 돼요.' and g1['ticks'] >= 1 and g1['g']['idx'] == 1, g1)

        # ══ ④ 홈 «내 모음» 위 빈 흰 여백 제거 ══
        hm = pg.evaluate("""() => { const R=s=>{const e=document.querySelector(s); const b=e.getBoundingClientRect(); return {t:Math.round(b.top), b:Math.round(b.bottom), h:Math.round(b.height)};}; return { pill: getComputedStyle(document.querySelector('#pillTabs')).display, bar: R('.tr-appbar'), home: R('#appViews'), homeInner: R('.tr-home802'), gap: Math.round(document.querySelector('#appViews').getBoundingClientRect().top - document.querySelector('.tr-appbar').getBoundingClientRect().bottom) }; }""")
        check('v808-④a 홈 «내 모음» 카드 위 빈 흰 여백 제거: 숨은 투명 탭 줄(pillTabs) display none · 앱바↔카드 사이 빈틈 0(≤2px)', hm['pill'] == 'none' and abs(hm['gap']) <= 2 and hm['bar']['b'] == hm['home']['t'], hm)
        pg.screenshot(path=SHOTS + '/06_내모음_여백정리_순환인사_412x900.png')
        check('v808 캡처 ⑥ 저장: 06_내모음_여백정리_순환인사_412x900.png', os.path.getsize(SHOTS + '/06_내모음_여백정리_순환인사_412x900.png') > 15000)

        # ══ ② 타건음 1터치 토글 + 야간 기본 OFF ══
        ts0 = pg.evaluate("""() => { localStorage.removeItem('rk_type_snd_v1'); window.__talkFakeHour = 2; window.__talk.typeSndLoad(); const night = { on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent }; window.__talkFakeHour = 14; window.__talk.typeSndLoad(); const day = { on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent }; window.__talkFakeHour = null; return { night, day }; }""")
        check('v808-②a 야간(02시) 기본 타건음 자동 OFF(🔇) · 주간(14시) 기본 ON(🔊)', ts0['night']['on'] is False and ts0['night']['txt'] == '🔇' and ts0['day']['on'] is True and ts0['day']['txt'] == '🔊', ts0)
        pg.evaluate("() => window.__talk.setTypeSnd(true, true)")
        empty0 = pg.evaluate("""() => { const s=document.querySelector('#sendBtn'), t=document.querySelector('#typeSndBtn'); const sr=s.getBoundingClientRect(), tr=t.getBoundingClientRect(), ti=document.querySelector('#textInput').getBoundingClientRect(), bt=document.querySelector('.tr-bar-top').getBoundingClientRect(); return { send: getComputedStyle(s).display, ts: getComputedStyle(t).display, tsTxt: t.textContent, tsW: Math.round(tr.width), tsH: Math.round(tr.height), tsR: Math.round(tr.right), btR: Math.round(bt.right), sameSlot: Math.abs(tr.right - bt.right) <= 8, tiW: Math.round(ti.width), btW: Math.round(bt.width) }; }""")
        check('v808-②b 빈 입력칸 우측 [↑] 자리에 작은 [🔊] 1터치 토글(36px 원형 · 보내기 숨김 · 입력칸 가로 여유 유지)',
              empty0['send'] == 'none' and empty0['ts'] != 'none' and empty0['tsTxt'] == '🔊' and empty0['tsW'] == 36 and empty0['tsH'] == 36 and empty0['sameSlot'] and empty0['tiW'] >= empty0['btW'] - 78, empty0)
        pg.fill('#textInput', '테스트'); pg.wait_for_timeout(160)
        typed1 = pg.evaluate("() => ({ send: getComputedStyle(document.querySelector('#sendBtn')).display, sendTxt: document.querySelector('#sendBtn').textContent, ts: getComputedStyle(document.querySelector('#typeSndBtn')).display, tsOff: document.querySelector('#typeSndBtn').classList.contains('is-off'), sendOn: document.querySelector('#sendBtn').classList.contains('on') })")
        check('v808-②c 글씨 입력 시 기존 [↑] 전송 버튼으로 전환(타건음 토글 숨김 · 추가 폭 0)', typed1['send'] != 'none' and typed1['sendTxt'] == '↑' and typed1['sendOn'] is True and typed1['ts'] == 'none' and typed1['tsOff'] is True, typed1)
        pg.fill('#textInput', ''); pg.wait_for_timeout(160)
        # 토글 + 타건음 카운트
        k0 = pg.evaluate("() => { window.__talkKeySound = 0; window.__talk.setTypeSnd(true, true); document.querySelector('#textInput').dispatchEvent(new Event('input', {bubbles:true})); const on = { t: document.querySelector('#typeSndBtn').textContent, cnt: window.__talkKeySound }; return on; }")
        pg.click('#typeSndBtn'); pg.wait_for_timeout(150)
        k1 = pg.evaluate("() => { window.__talkKeySound = 0; document.querySelector('#textInput').dispatchEvent(new Event('input', {bubbles:true})); return { on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent, aria: document.querySelector('#typeSndBtn').getAttribute('aria-pressed'), ls: localStorage.getItem('rk_type_snd_v1'), cnt: window.__talkKeySound }; }")
        pg.click('#typeSndBtn'); pg.wait_for_timeout(150)
        k2 = pg.evaluate("() => ({ on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent, ls: localStorage.getItem('rk_type_snd_v1') })")
        check('v808-②d [🔊/🔇] 1터치 토글: 켜면 타건음 카운트 증가 · 끄면 0(무음) · localStorage 기억(0/1) · 사용자가 켜면 주간/야간 저장값 존중',
              k0['cnt'] >= 1 and k0['t'] == '🔊' and k1['on'] is False and k1['cnt'] == 0 and k1['txt'] == '🔇' and k1['aria'] == 'false' and k1['ls'] == '0' and k2['on'] is True and k2['txt'] == '🔊' and k2['ls'] == '1', (k0, k1, k2))
        pg.evaluate("() => window.__talk.setTypeSnd(true, true)")
        # 스크린샷 ②: 홈 · 입력칸 🔇/🔊 · 하단 고정/자동/말림 3분할
        pg.evaluate("() => window.__talk.setTypeSnd(true, true)"); pg.wait_for_timeout(150)
        gz = pg.evaluate("""() => { const g=document.querySelector('#gzBar').getBoundingClientRect(), i=document.querySelector('.tr-inputbar').getBoundingClientRect(), c=document.querySelector('#chatPane').getBoundingClientRect(), gr=document.querySelector('#grabber').getBoundingClientRect(); const btns=Array.from(document.querySelectorAll('#grabZones .tr-gz')).map(b=>b.textContent.trim()); const inGrabber=!!document.querySelector('#grabber .tr-gz'); return { gzT:Math.round(g.top), gzB:Math.round(g.bottom), inpT:Math.round(i.top), chatB:Math.round(c.bottom), inGrabber, btns, grabH: Math.round(gr.height), grip: !!document.querySelector('#grabber .tr-grip') }; }""")
        check('v808-⑥ [고정]·[자동]·[말림] 3분할 탭이 하단 입력창 바로 위(#gzBar)로 이동 · 상단 손잡이의 위/아래 드래그 핸들(grip, 28px)은 그대로',
              gz['inGrabber'] is False and gz['btns'] == ['고정', '자동', '말림'] and abs(gz['gzB'] - gz['inpT']) <= 2 and 20 <= (gz['gzB'] - gz['gzT']) <= 36 and gz['grabH'] == 28 and gz['grip'] is True, gz)
        pg.screenshot(path=SHOTS + '/02_입력창_타건음토글_하단3분할_412x900.png')
        check('v808 캡처 ② 저장: 02_입력창_타건음토글_하단3분할_412x900.png', os.path.getsize(SHOTS + '/02_입력창_타건음토글_하단3분할_412x900.png') > 15000)

        # ══ ① 2안 하단 유리 반원 아크 메뉴 ══
        pg.evaluate("() => document.querySelector('#menuMarquee .tr-mqf[data-folder=\"0\"]').click()"); pg.wait_for_timeout(500)
        arc = pg.evaluate("""() => { const a=document.querySelector('#folderArc'), ar=a.getBoundingClientRect(), ch=document.querySelector('#chatPane').getBoundingClientRect(), g=document.querySelector('#gzBar').getBoundingClientRect(), ap=document.querySelector('#appPane').getBoundingClientRect();
            const items=Array.from(document.querySelectorAll('#folderArc .tr-arc-item')).map(b=>{const r=b.getBoundingClientRect(); return {lb:b.querySelector('.tr-arc-lb').textContent, x:Math.round(r.left), y:Math.round(r.top), r:Math.round(r.right), b:Math.round(r.bottom), ico: !!b.querySelector('.tr-arc-ico svg use')};});
            const more=document.querySelector('#folderArcMore'); const mr=more.getBoundingClientRect(); const ps=getComputedStyle(document.querySelector('#folderArcPanel'));
            return { open:!a.hidden, cls:a.className, arcT:Math.round(ar.top), arcB:Math.round(ar.bottom), chatT:Math.round(ch.top), gzT:Math.round(g.top), appB:Math.round(ap.bottom), inpT:Math.round(document.querySelector('.tr-inputbar').getBoundingClientRect().top), items, more:more.textContent.replace(/\\s+/g,' ').trim(), moreR:Math.round(mr.right), moreB:Math.round(mr.bottom), panelBg: ps.backgroundImage.slice(0,120), blur: (ps.backdropFilter||ps.webkitBackdropFilter||''), radius: ps.borderTopLeftRadius, state: window.__talkArc }; }""")
        check('v808-①a 유리 폴더 칩 톡 → 상단 모니터(#appPane)를 가리지 않고 채팅 영역 하단(입력창 바로 위)에서 클리핑된 반원 아크 + 핵심 5개 원형 아이콘 + [폴더명 · 더보기 ›] 캡슐',
              arc['open'] is True and len(arc['items']) == 5 and all(it['ico'] for it in arc['items']) and [it['lb'] for it in arc['items']] == ['도로 CCTV', '경로 지도', '멀티 모니터', '내 위치', '사고·돌발']
              and arc['arcT'] >= arc['appB'] - 1 and arc['arcB'] <= arc['inpT'] + 1 and arc['arcB'] <= arc['gzT'] + 2 and arc['more'] == '출동·CCTV · 더보기 ›' and arc['state']['open'] is True
              and 'gradient' in arc['panelBg'] and 'blur' in arc['blur'] and '50%' in arc['radius'], arc)
        check('v808-①b 반원 아크 아이콘 5개가 모두 채팅 영역 안(화면 밖 잘림 0) · 캡슐 버튼도 아크 안',
              5 == len(arc['items']) and all(it['x'] >= 0 and it['r'] <= 412 and it['y'] >= arc['chatT'] and it['b'] <= arc['inpT'] for it in arc['items']) and arc['moreR'] <= 412 and arc['moreB'] <= arc['inpT'], [(it['lb'], it['x'], it['r'], it['y'], it['b']) for it in arc['items']])
        pg.screenshot(path=SHOTS + '/01_반원아크_출동CCTV_412x900.png')
        check('v808 캡처 ① 저장: 01_반원아크_출동CCTV_412x900.png', os.path.getsize(SHOTS + '/01_반원아크_출동CCTV_412x900.png') > 15000)
        # 바깥 클릭 닫힘
        pg.evaluate("() => document.querySelector('#folderArcBd').click()"); pg.wait_for_timeout(250)
        a_closed = pg.evaluate("() => ({ hidden: document.querySelector('#folderArc').hidden, open: window.__talkArc.open })")
        check('v808-①c 반원 아크 바깥(스크림) 톡 → 닫힘', a_closed['hidden'] is True and a_closed['open'] is False, a_closed)
        # 다시 열고 [더보기] → 폴더 전체 목록 시트
        pg.evaluate("() => document.querySelector('#menuMarquee .tr-mqf[data-folder=\"0\"]').click()"); pg.wait_for_timeout(350)
        pg.evaluate("() => document.querySelector('#folderArcMore').click()"); pg.wait_for_timeout(400)
        gmore = pg.evaluate("() => ({ glassOpen: window.__talk.glassState.open, folder: window.__talk.glassState.folder, title: (document.querySelector('#glassPopHd')||{}).textContent||'', arcHidden: document.querySelector('#folderArc').hidden, cells: document.querySelectorAll('#glassPopBody .tr-glass-it, #glassPopBody button').length })")
        check('v808-①d [폴더명 · 더보기 ›] 톡 → 해당 폴더 전체 목록 시트(유리 폴더 팝오버) 열림 · 반원 아크 닫힘',
              gmore['glassOpen'] is True and gmore['folder'] == 0 and '출동·CCTV' in gmore['title'] and gmore['arcHidden'] is True and gmore['cells'] >= 5, gmore)
        # ⑨ 유리 폴더 탭 좌우 스와이프 (탭 전환)
        pg.evaluate(touch_swipe_js('#glassPop', 310, 170)); pg.wait_for_timeout(350)
        gsw = pg.evaluate("() => ({ folder: window.__talk.glassState.folder, sw: window.__talkGlassSwipe, swipes: window.__talkGlassSwipes || 0, title: (document.querySelector('#glassPopHd')||{}).textContent||'' })")
        check('v808-⑨a 유리 폴더 탭 좌우 스와이프(50px+) → 다음 탭(출동·CCTV → 만능·서류) 전환', gsw['folder'] == 1 and gsw['swipes'] >= 1 and gsw['sw'] and gsw['sw']['dir'] == 'left' and '만능' in gsw['title'], gsw)
        pg.evaluate("() => window.__talk.closeGlassPanel(true)"); pg.wait_for_timeout(250)
        # 폴더 1 만능·서류 아크 확인 (닫기 X 버튼)
        pg.evaluate("() => document.querySelector('#menuMarquee .tr-mqf[data-folder=\"1\"]').click()"); pg.wait_for_timeout(400)
        arc1 = pg.evaluate("() => { const it=Array.from(document.querySelectorAll('#folderArc .tr-arc-item .tr-arc-lb')).map(b=>b.textContent); return { open:!document.querySelector('#folderArc').hidden, items: it, more: document.querySelector('#folderArcMore').textContent.replace(/\\s+/g,' ').trim() }; }")
        pg.evaluate("() => document.querySelector('#folderArcX').click()"); pg.wait_for_timeout(220)
        arc1c = pg.evaluate("() => document.querySelector('#folderArc').hidden")
        check('v808-①e 폴더 «만능·서류» 아크: 표준요금계산서·만능 카메라·문서 스캔·번호판 인식·구난동의서 5개 + [✕] 닫기',
              arc1['open'] is True and len(arc1['items']) == 5 and arc1['more'] == '만능·서류 · 더보기 ›' and '구난동의서' in arc1['items'] and arc1c is True, (arc1, arc1c))

        # ══ ③ 도로 CCTV — 위치 실패에도 기본 좌표로 즉시 조회 ══
        st['cctvUrls'].clear()
        pg.evaluate("""() => { const c = window.__talk.cctvState; c.doc = null; c.rendered = false; c.loading = false; c.loadingP = null; c.lastPos = null; try { localStorage.removeItem('rk_cctv_pos_v1'); } catch(e){} c.pos = null;
            navigator.geolocation.getCurrentPosition = function(ok, fail){ setTimeout(function(){ try { fail(new Error('timeout')); } catch(e){} }, 30); }; }""")
        # 아크 아이콘 «도로 CCTV» 탭 → 화면 열림
        pg.evaluate("() => document.querySelector('#menuMarquee .tr-mqf[data-folder=\"0\"]').click()"); pg.wait_for_timeout(350)
        pg.evaluate("() => document.querySelector('#folderArc .tr-arc-item[data-arc=\"0\"]').click()"); pg.wait_for_timeout(1300)
        cv = pg.evaluate("""() => { const g=document.querySelector('#cctvGrid'); const cards=g.querySelectorAll('.tr-cctv-card, .tr-cctv-cell, [data-cctv]').length; return { view: window.__talk.state.view, cards: cards, txt: g.textContent.slice(0,80), pos: window.__talkCctvPos, emptyMsg: g.textContent.indexOf('주변 도로 CCTV가 없어요') >= 0, arcOpen: window.__talkArc.open }; }""")
        check('v808-③a 위치 조회 실패해도 기본 좌표(37.3345, 126.8636)로 즉시 /api/cctv 조회 → 실제 목록 로드(빈 화면 «주변 도로 CCTV가 없어요» 방지)',
              cv['view'] == 'cctv' and cv['cards'] >= 1 and cv['emptyMsg'] is False and cv['pos'] and abs(cv['pos']['lat'] - 37.3345) < 0.001 and abs(cv['pos']['lng'] - 126.8636) < 0.001
              and any('lat=37.33450' in u and 'lng=126.86360' in u for u in st['cctvUrls']) and cv['arcOpen'] is False, (cv, st['cctvUrls'][-2:]))
        pg.wait_for_timeout(700)
        pg.screenshot(path=SHOTS + '/03_도로CCTV_목록로드_412x900.png')
        check('v808 캡처 ③ 저장: 03_도로CCTV_목록로드_412x900.png', os.path.getsize(SHOTS + '/03_도로CCTV_목록로드_412x900.png') > 15000)
        # 탭 복귀 시 빈 목록이면 재조회
        n_before = len(st['cctvUrls'])
        pg.evaluate("() => { const c = window.__talk.cctvState; c.doc = { ok: true, items: [] }; c.rendered = true; window.__talk.openView('home'); }"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(1100)
        cv2 = pg.evaluate("() => ({ cards: document.querySelectorAll('#cctvGrid .tr-cctv-card, #cctvGrid .tr-cctv-cell, #cctvGrid [data-cctv]').length, emptyMsg: document.querySelector('#cctvGrid').textContent.indexOf('주변 도로 CCTV가 없어요') >= 0, view: window.__talk.state.view })")
        check('v808-③b 다른 탭 갔다 CCTV 로 돌아올 때 목록이 비어 있으면 마지막/기본 좌표로 즉시 재조회(빈 화면 방지)', len(st['cctvUrls']) > n_before and cv2['cards'] >= 1 and cv2['emptyMsg'] is False, (len(st['cctvUrls']), n_before, cv2))
        # ④ 다른 탭 갔다 돌아온 홈 «내 모음» 위 여백 0
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(500)
        hm2 = pg.evaluate("""() => { const R=s=>{const e=document.querySelector(s); const b=e.getBoundingClientRect(); return {t:Math.round(b.top), b:Math.round(b.bottom)};}; return { pill: getComputedStyle(document.querySelector('#pillTabs')).display, bar: R('.tr-appbar'), home: R('#appViews'), gap: Math.round(document.querySelector('#appViews').getBoundingClientRect().top - document.querySelector('.tr-appbar').getBoundingClientRect().bottom) }; }""")
        check('v808-④b 도로 CCTV 갔다 돌아온 «내 모음» 홈에도 빈 흰 여백 0 (pillTabs display none · 앱바↔카드 빈틈 0)', hm2['pill'] == 'none' and abs(hm2['gap']) <= 2 and hm2['bar']['b'] == hm2['home']['t'], hm2)

        # ══ ⑤ 요약 1줄 압축 + «차량 차량번호» 중복 제거 + [⤢ 크게 보기] 같은 줄 ══
        pg.evaluate("() => window.__talk.openDocSet('consent')"); pg.wait_for_timeout(900)
        s_c = pg.evaluate("""() => { const e=document.querySelector('#dsConsentSum'); const r=e.getBoundingClientRect(); const t=e.querySelector('.ds-sumtxt'); const b=e.querySelector('.ds-openbig'); const br=b.getBoundingClientRect(); const tr=t?t.getBoundingClientRect():null; const cs=getComputedStyle(e); return { page: window.__talkDSPage, txt: e.textContent, sum: t?t.textContent:'', btn: b.textContent.trim(), h: Math.round(r.height), wrap: cs.flexWrap, btnSameRow: tr ? Math.abs(tr.top - br.top) <= 14 : false, btnRight: Math.round(br.right), cardRight: Math.round(r.right), oneLine: t ? (t.getBoundingClientRect().height <= 20) : false, dup: e.textContent.indexOf('차량 차량번호') >= 0 }; }""")
        check('v808-⑤a 구난동의서 핵심 요약 1줄 «차량 미입력 · 0원 · 서명 전» · «차량 차량번호» 중복 제거 · 오른쪽 [⤢ 크게 보기] 같은 줄(~38px 확보)',
              s_c['txt'].replace('구난동의서', '') == '차량 미입력 · 0원 · 서명 전⤢ 크게 보기' and s_c['sum'] == '차량 미입력 · 0원 · 서명 전' and s_c['btn'] == '⤢ 크게 보기' and s_c['dup'] is False and s_c['wrap'] == 'nowrap' and s_c['btnSameRow'] and s_c['oneLine'] and s_c['h'] <= 46 and s_c['cardRight'] - s_c['btnRight'] <= 14, s_c)
        pg.screenshot(path=SHOTS + '/04_구난동의서_요약1줄_크게보기_412x900.png')
        check('v808 캡처 ④ 저장: 04_구난동의서_요약1줄_크게보기_412x900.png', os.path.getsize(SHOTS + '/04_구난동의서_요약1줄_크게보기_412x900.png') > 15000)
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(800)
        pg.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg.wait_for_timeout(300)
        s_i = pg.evaluate("""() => { const e=document.querySelector('#dsInvSum'); const r=e.getBoundingClientRect(); const t=e.querySelector('.ds-sumtxt'); const b=e.querySelector('.ds-openbig'); return { txt: e.textContent, sum: t?t.textContent:'', btn: b.textContent.trim(), h: Math.round(r.height), dup: e.textContent.indexOf('차량 차량번호') >= 0, oneLine: t ? t.getBoundingClientRect().height <= 20 : false }; }""")
        check('v808-⑤b 계산서 핵심 요약 1줄 «차량 미입력 · 0원 · 1구간» + [⤢ 크게 보기] (구간 라벨 유지)',
              s_i['sum'] == '차량 미입력 · 0원 · 1구간' and s_i['btn'] == '⤢ 크게 보기' and s_i['dup'] is False and s_i['oneLine'] and s_i['h'] <= 46, s_i)

        # ══ ⑦ 하체작업 체크 시에만 펼쳐지는 1줄 세부 칩 ══
        bc0 = pg.evaluate("() => { const c=document.querySelector('#dsBodyChips'); return { exists: !!c, hidden: c ? c.hidden : null, disp: c ? getComputedStyle(c).display : '' }; }")
        pg.click('#dsBodyBtn'); pg.wait_for_timeout(400)
        bc1 = pg.evaluate("""() => { const c=document.querySelector('#dsBodyChips'); const ch=Array.from(c.querySelectorAll('.ds-bodychip')); const rs=ch.map(b=>{const r=b.getBoundingClientRect(); return {lb:b.textContent.replace(/[□☑]/g,'').trim(), x:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), h:Math.round(r.height), w:Math.round(r.width)};}); return { hidden:c.hidden, disp:getComputedStyle(c).display, n:rs.length, rs, oneRow: new Set(rs.map(x=>x.t)).size === 1, inView: rs.every(x=>x.x>=0 && x.r<=412), labels: rs.map(x=>x.lb) }; }""")
        check('v808-⑦a 표준 요금표 1 견인: 하체작업 체크 전엔 세부 칩 숨김 → 체크 시에만 «액슬샤프트 · 쪼인트 탈착 · 에어 챔버 · 에어 단도리 · 기타 작업» 5개 칩 1줄로 펼침',
              bc0['exists'] is True and bc0['hidden'] is True and bc1['hidden'] is False and bc1['n'] == 5 and bc1['labels'] == ['액슬샤프트', '쪼인트 탈착', '에어 챔버', '에어 단도리', '기타 작업'] and bc1['oneRow'] and bc1['inView'] and 26 <= bc1['rs'][0]['h'] <= 30, (bc0, bc1))
        pg.evaluate("() => document.querySelector('#dsBodyChips .ds-bodychip[data-dsbodychip=\"에어 챔버\"]').click()"); pg.wait_for_timeout(450)
        bc2 = pg.evaluate("""() => { const iv=document.querySelector('#dsInvoicePaper').textContent; const chip=document.querySelector('#dsBodyChips .ds-bodychip[data-dsbodychip=\"에어 챔버\"]'); return { memo: window.__talk.dsState.bodyMemo, invHas: iv.indexOf('○ 작업내용') >= 0, invHasChip: iv.indexOf('○ 작업내용') >= 0 && iv.indexOf('에어 챔버') >= 0, on: chip.classList.contains('is-on'), aria: chip.getAttribute('aria-pressed'), bmIn: (document.querySelector('#dsBodyMemo')||{}).value, invSum: document.querySelector('#dsInvSum .ds-sumtxt').textContent }; }""")
        check('v808-⑦b 세부 칩 톡 → 선택 표시(☑) + 계산서 «하체작업비 ○ 작업내용 : 에어 챔버» 자동 동기화(+ 숨은 입력칸 동기화)',
              bc2['memo'] == '에어 챔버' and bc2['invHasChip'] and bc2['on'] is True and bc2['aria'] == 'true' and bc2['bmIn'] == '에어 챔버' and '36,800원' in bc2['invSum'], bc2)
        pg.screenshot(path=SHOTS + '/05_요금표_하체작업_5칩_412x900.png')
        check('v808 캡처 ⑤ 저장: 05_요금표_하체작업_5칩_412x900.png', os.path.getsize(SHOTS + '/05_요금표_하체작업_5칩_412x900.png') > 15000)
        # 하체작업 해제 → 칩 숨김 + 세부 선택 초기화
        pg.click('#dsBodyBtn'); pg.wait_for_timeout(400)
        bc3 = pg.evaluate("() => ({ hidden: document.querySelector('#dsBodyChips').hidden, memo: window.__talk.dsState.bodyMemo, bodyOn: window.__talk.dsState.bodyOn, invHas: document.querySelector('#dsInvoicePaper').textContent.indexOf('에어 챔버') >= 0 })")
        check('v808-⑦c 하체작업 체크 해제 → 세부 칩 다시 숨김 + 세부 선택 초기화(계산서에서도 제거)', bc3['hidden'] is True and bc3['memo'] == '' and bc3['bodyOn'] is False and bc3['invHas'] is False, bc3)
        pg.evaluate("() => window.__talk.dsSetPage(0)"); pg.wait_for_timeout(250)

        # ══ ⑧ 화면 아래 확장 — 입력창 바로 위 경계 + 채팅 시작 시 0.2s 자동 말아 올림 ══
        pg.evaluate("() => { const t=window.__talk; t.state.pin=false; t.state.sizeLock=''; t.openDocSet('fee'); }"); pg.wait_for_timeout(700)
        pg.evaluate("() => window.__talk.dsSetPage(1)"); pg.wait_for_timeout(250)
        drag_grabber(pg, 895); pg.wait_for_timeout(500)
        dm = pg.evaluate("""() => { const a=document.querySelector('#appPane').getBoundingClientRect(), i=document.querySelector('.tr-inputbar').getBoundingClientRect(), b=document.querySelector('.tr-bar-btns').getBoundingClientRect(), g=document.querySelector('#grabber').getBoundingClientRect(), root=document.querySelector('#talkRoot'); return { h:Math.round(a.height), pct:Math.round(a.height/900*1000)/10, appB:Math.round(a.bottom), inpT:Math.round(i.top), inpB:Math.round(i.bottom), btnsB:Math.round(b.bottom), rootB:Math.round(document.querySelector('#talkRoot').getBoundingClientRect().bottom), grabH:Math.round(g.height), deep:root.classList.contains('is-deep'), pin:root.getAttribute('data-pin'), gz:getComputedStyle(document.querySelector('#gzBar')).display, head:getComputedStyle(document.querySelector('.tr-chat-head')).display, dragMax: window.__talk.dragMaxPx() }; }""")
        check('v808-⑧a 드래그 확장 상한 = 채팅 입력창 바로 위 경계(~88.7% · appPane.bottom ≈ inputBar.top · 입력바·3버튼 1px도 안 밀림 · 서류도 동일)',
              abs(dm['appB'] - dm['inpT']) <= 2 and 87.0 <= dm['pct'] <= 90.0 and dm['appB'] <= dm['inpT'] + 1 and dm['inpB'] == dm['rootB'] and dm['btnsB'] <= dm['rootB'] and dm['pin'] == '1' and dm['deep'] is True, dm)
        pg.screenshot(path=SHOTS + '/07_깊은확장_입력창경계_412x900.png')
        # 단순 스크롤엔 안 움직임
        sc0 = pg.evaluate("() => { const b=document.querySelector('#bubbles'); const h=Math.round(document.querySelector('#appPane').getBoundingClientRect().height); b.scrollTop = 80; b.dispatchEvent(new Event('scroll', {bubbles:true})); return h; }")
        pg.wait_for_timeout(350)
        sc1 = pg.evaluate("() => ({ h:Math.round(document.querySelector('#appPane').getBoundingClientRect().height), mode: window.__talk.state.mode })")
        check('v808-⑧b 단순 스크롤(말풍선 스크롤)엔 화면이 말리지 않음(높이·모드 불변)', abs(sc1['h'] - sc0) <= 1 and sc1['mode'] == 'expanded', (sc0, sc1))
        # 입력칸 포커스 → 0.2s(tr-fast) 로 말아 올림
        pg.focus('#textInput')
        fast = pg.evaluate("() => ({ fast: document.querySelector('#talkRoot').classList.contains('tr-fast'), dur: getComputedStyle(document.querySelector('#appPane')).transitionDuration, fold: window.__talkFoldForChat })")
        pg.wait_for_timeout(320)
        fo = pg.evaluate("() => ({ mode: document.querySelector('#talkRoot').getAttribute('data-mode'), pin: document.querySelector('#talkRoot').getAttribute('data-pin'), h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), mini: document.querySelector('#talkRoot').classList.contains('tr-mini'), deep: document.querySelector('#talkRoot').classList.contains('is-deep') })")
        check('v808-⑧c 입력칸 포커스(채팅 시작) → 0.2s(tr-fast · transition-duration .2s) 로 부드럽게 말아 올림(미니 바 112px · 고정 해제 · is-deep 해제)',
              fast['fast'] is True and '0.2s' in fast['dur'] and fo['mode'] == 'collapsed' and fo['pin'] == '0' and fo['h'] == 112 and fo['mini'] is True and fo['deep'] is False, (fast, fo))
        pg.evaluate("() => { document.querySelector('#textInput').blur(); }")
        # [⤢ 크게] 도 같은 상한
        pg.evaluate("() => window.__talk.restoreDefaultFrame()"); pg.wait_for_timeout(450)
        pg.evaluate("() => window.__talk.expandFrameMax()"); pg.wait_for_timeout(450)
        ex = pg.evaluate("() => { const a=document.querySelector('#appPane').getBoundingClientRect(), i=document.querySelector('.tr-inputbar').getBoundingClientRect(); return { appB:Math.round(a.bottom), inpT:Math.round(i.top), pct:Math.round(a.height/900*1000)/10, pin: document.querySelector('#talkRoot').getAttribute('data-pin'), inpB: Math.round(i.bottom) }; }")
        check('v808-⑧d [⤢ 크게] 확장 refresh도 입력창 바로 위 경계(≈88.7%) · 하단 입력바 정상 고정', abs(ex['appB'] - ex['inpT']) <= 2 and 87.0 <= ex['pct'] <= 90.0 and ex['pin'] == '1' and ex['inpB'] == 900, ex)

        # ══ S1·S3·S4·S5 유튜브 미니 바 · 음성 중 음악 보호 ══
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)
        pg.evaluate("() => { const t=window.__talk; t.state.pin=false; document.querySelector('#talkRoot').setAttribute('data-pin','0'); t.state.viewHold=0; }")
        pg.evaluate("() => window.__talk.openView('youtube', {query: '이선희 소녀의 기도', raw: '이선희 소녀의 기도'})"); pg.wait_for_timeout(1800)
        yt0 = pg.evaluate("() => ({ view: window.__talk.state.view, vid: document.querySelector('#ytFrame').getAttribute('data-vid'), blank: document.querySelector('#ytFrame').getAttribute('data-blank'), hidden: document.querySelector('#ytFrame').hidden })")
        check('v808-S1 준비: 유튜브 재생 중(iframe data-vid · data-blank 없음)', yt0['view'] == 'youtube' and bool(yt0['vid']) and yt0['blank'] is None and yt0['hidden'] is False, yt0)
        pg.evaluate("() => { const t=window.__talk; t.state.started=true; t.state.viewHold=0; t.state.thinking=true; t.updateAuto(); }"); pg.wait_for_timeout(900)
        mini = pg.evaluate("""() => { const r=s=>{const e=document.querySelector(s); const b=e.getBoundingClientRect(); return {t:Math.round(b.top),l:Math.round(b.left),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)};}; const mb=document.querySelector('#miniBar'); const cs=getComputedStyle(mb); const bf=getComputedStyle(mb,'::before'); const b1=document.querySelector('#miniPlay'), b2=document.querySelector('#miniBig'); const c1=getComputedStyle(b1), c2=getComputedStyle(b2); const fr=document.querySelector('#ytFrame').getBoundingClientRect();
            return { mini: r('#miniBar'), bg: cs.backgroundColor, bgImg: cs.backgroundImage, beforeBg: bf.backgroundImage.slice(0,80), beforeLeft: bf.left, views: r('#appViews'), frame: {l:Math.round(fr.left), t:Math.round(fr.top), w:Math.round(fr.width)} ,
              b1: {h: Math.round(b1.getBoundingClientRect().height), fs: c1.fontSize, txt: b1.textContent.trim()}, b2: {h: Math.round(b2.getBoundingClientRect().height), fs: c2.fontSize, txt: b2.textContent.trim()}, mode: document.querySelector('#talkRoot').getAttribute('data-mode') }; }""")
        check('v808-S3 말림 미니 바 유튜브 썸네일 위 흰 반투명 덮개 제거(바 배경 transparent · 덮개 ::before 는 썸네일 오른쪽부터 시작 · 프레임 선명히 보임)',
              mini['mode'] == 'collapsed' and mini['bg'] == 'rgba(0, 0, 0, 0)' and mini['bgImg'] == 'none' and 'linear-gradient' in mini['beforeBg'] and int(mini['beforeLeft'].replace('px', '')) >= 170 and mini['frame']['w'] >= 120 and mini['views']['w'] == 160, mini)
        check('v808-S5 미니 바 [⏸ 재생/정지] · [⤢ 크게] 엄지 크기 38px(36~40) · 글씨 13px 확대 · 패딩 확대',
              mini['b1']['h'] == 38 and mini['b2']['h'] == 38 and mini['b1']['fs'] == '13px' and mini['b2']['fs'] == '13px' and '재생/정지' in mini['b1']['txt'] and '크게' in mini['b2']['txt'], mini['b1'], )
        pg.screenshot(path=SHOTS + '/08_말림미니바_유튜브_썸네일선명_버튼38_412x900.png')
        # S1: 음성 턴(녹음 시작 → 종료 → 턴 종료)에서 pauseVideo 금지 · setVolume 덕킹 · playVideo 재개
        pg.evaluate("() => { window.__talkYtCmds = []; window.__talk.state.thinking=false; }")
        pg.evaluate("() => window.__talk.startRec()"); pg.wait_for_timeout(650)
        rec1 = pg.evaluate("() => ({ rec: window.__talk.state.rec, cmds: (window.__talkYtCmds||[]).slice(), duck: window.__talkYtDuck })")
        pg.evaluate("() => window.__talk.stopRec('cancel')"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.finishTurn()")
        rest = pg.evaluate("() => ({ cmds: (window.__talkYtCmds||[]).slice(), duck: window.__talkYtDuck })")
        check('v808-S1a 마이크 녹음 시작·종료 때 유튜브 pauseVideo 호출 0 · 볼륨 덕킹(setVolume 25%)만 적용',
              rec1['rec'] is True and 'setVolume' in rec1['cmds'] and 'pauseVideo' not in rec1['cmds'] and rec1['duck']['ducked'] is True and rec1['duck']['pct'] == 25, rec1)
        check('v808-S1b 음성 턴 종료 후 자동 재개(playVideo) + 원래 볼륨(100%) 복구 — OS 가 일시정지시켰어도 되살아남 · pauseVideo 0',
              rest['cmds'].count('setVolume') >= 2 and 'playVideo' in rest['cmds'] and 'pauseVideo' not in rest['cmds'] and rest['duck'] and rest['duck']['ducked'] is False and rest['duck']['pct'] == 100, rest)
        # S4: 음악 재생 중 voiceFallback 워치독 오발동 방지
        s4a = pg.evaluate("""() => { const t=window.__talk; t.state.continuous = true; t.state.rec = false; t.state.thinking = false; t.state.busy = false; t.state.speaking = false; t.recState.stopping = false; window.__talk.vfbState.musicRetry = 0; window.__talkVfbMusicRetry = 0; t.vfbHide(); window.__talk.vfbWatchArm(500); return { music: t.isMusicPlaying(), continuous: t.state.continuous }; }""")
        pg.wait_for_timeout(750)
        s4b = pg.evaluate("() => ({ show: !!window.__talkVoiceFallbackShow, retry: window.__talkVfbMusicRetry || 0, continuous: window.__talk.state.continuous, rec: window.__talk.state.rec })")
        check('v808-S4a 음악 재생 중 연속 대화 워치독: 4초(단축 0.5초 모의) 만료를 끊김 확정으로 오판하지 않음 → 덕킹 후 듣기 재시도(musicRetry ≥ 1 · voiceFallback 미표시)',
              s4a['music'] is True and s4b['show'] is False and s4b['retry'] >= 1, (s4a, s4b))
        pg.evaluate("() => { const t=window.__talk; if (t.state.rec) t.stopRec('cancel'); t.setContinuous(false); t.vfbHide(); window.__talk.state.rec=false; window.__talk.state.thinking=false; window.__talk.state.busy=false; window.__talk.state.speaking=false; }"); pg.wait_for_timeout(200)
        # 음악이 아닐 때는 4초 워치독 정상 작동(기존 동작 유지)
        pg.evaluate("() => { const f=document.querySelector('#ytFrame'); f.setAttribute('data-blank','1'); }")
        pg.evaluate("""() => { const t=window.__talk; t.state.continuous=true; t.state.rec=false; t.state.thinking=false; t.state.busy=false; t.state.speaking=false; t.recState.stopping=false; t.vfbHide(); t.vfbWatchArm(450); }""")
        pg.wait_for_timeout(700)
        s4c = pg.evaluate("() => ({ show: !!window.__talkVoiceFallbackShow, txt: (document.querySelector('#voiceFallbackTx')||{}).textContent||'', reason: (window.__talkVoiceFallback||{}).reason })")
        pg.evaluate("() => { window.__talk.setContinuous(false); window.__talk.vfbHide(); const f=document.querySelector('#ytFrame'); f.removeAttribute('data-blank'); }"); pg.wait_for_timeout(250)
        check('v808-S4b (회귀) 음악이 멈춘 상태에선 기존처럼 유예시간 뒤 voiceFallback 안내 정상 표시', s4c['show'] is True and s4c['reason'] == 'stall', s4c)
        # 유튜브 정리
        pg.evaluate("() => { try { window.__talk.stopMusic(); } catch(e){} window.__talk.state.thinking=false; window.__talk.state.lastActivity=0; window.__talk.state.viewHold=0; window.__talk.openView('home'); }"); pg.wait_for_timeout(400)

        # ══ ⑨ 멀티 모니터 페이지 좌우 스와이프 ══
        pg.evaluate("() => window.__talk.openMulti(4)"); pg.wait_for_timeout(600)
        m0 = pg.evaluate("() => ({ n: window.__talk.mm.n, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, sub: (document.querySelector('#mmSub')||{}).textContent||'' })")
        pg.evaluate(touch_swipe_js('#mmGrid', 300, 170, 500)); pg.wait_for_timeout(450)
        m1 = pg.evaluate("() => ({ n: window.__talk.mm.n, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, page: window.__talkMultiPage })")
        pg.evaluate(touch_swipe_js('#mmGrid', 170, 300, 500)); pg.wait_for_timeout(450)
        m2 = pg.evaluate("() => ({ n: window.__talk.mm.n, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, page: window.__talkMultiPage })")
        check('v808-⑨b 멀티 모니터 페이지 좌우 스와이프(50px+): 4분할 → 왼쪽 스와이프 5분할 → 오른쪽 스와이프 4분할 전환(타일 수 일치)',
              m0['n'] == 4 and m1['n'] == 5 and m1['tiles'] == 5 and m1['page'] and m1['page']['n'] == 5 and m2['n'] == 4 and m2['tiles'] == 4, (m0, m1, m2))
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ══ ② 타건음 음성/텍스트 명령 + «닫아» 오발동 완전 차단 ══
        st['intentResp'] = {'ok': True, 'intent': 'close', 'command': '닫아', 'reply': '닫아드릴게요'}
        pg.evaluate("() => { window.__talk.state.view = 'home'; window.__talk.openView('docset'); }"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.handleUserText('무음', {via: 'voice'})"); pg.wait_for_timeout(650)
        v1 = pg.evaluate("() => ({ view: window.__talk.state.view, on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0,40), log: window.__talkChatLogLast })")
        check('v808-②e 음성 «무음» → 타건음 즉시 OFF(🔇) · 화면은 그대로(문서 세트 유지 · intent close «닫아» 오발동 0) · 로그 voice:1',
              v1['view'] == 'docset' and v1['on'] is False and v1['txt'] == '🔇' and '타건음 꺼' in v1['last'] and v1['log'] and v1['log']['voice'] == 1 and v1['log']['via'] == 'voice', v1)
        pg.evaluate("() => window.__talk.handleUserText('무음 해제', {via: 'voice'})"); pg.wait_for_timeout(550)
        v2 = pg.evaluate("() => ({ view: window.__talk.state.view, on: window.__talk.typeSnd.on, txt: document.querySelector('#typeSndBtn').textContent, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0,30) })")
        check('v808-②f 음성 «무음 해제» → 타건음 즉시 ON(🔊) · 화면 유지', v2['view'] == 'docset' and v2['on'] is True and v2['txt'] == '🔊' and '타건음 켰' in v2['last'], v2)
        pg.evaluate("() => window.__talk.handleUserText('글 쓸 때 소리 꺼줘', {via: 'voice'})"); pg.wait_for_timeout(500)
        v3 = pg.evaluate("() => ({ on: window.__talk.typeSnd.on, view: window.__talk.state.view })")
        check('v808-②g «글 쓸 때 소리 꺼줘» → 타건음 OFF · 화면 유지', v3['on'] is False and v3['view'] == 'docset', v3)
        pg.evaluate("() => window.__talk.handleUserText('긇쓸때 소리 켜줘', {via: 'voice'})"); pg.wait_for_timeout(500)
        v4 = pg.evaluate("() => ({ on: window.__talk.typeSnd.on, view: window.__talk.state.view })")
        check('v808-②h 오타 «긇쓸때» 포함 «긇쓸때 소리 켜줘» → 타건음 ON · 화면 유지', v4['on'] is True and v4['view'] == 'docset', v4)
        # «야간 무음» · «타건음 꺼줘» + applyIntent 가드 직접
        ap = pg.evaluate("""() => { const t=window.__talk; const m = ['야간 무음','타건음 꺼줘','긇쓸때 소리 꺼줘','타건음 켜줘','야간 무음 해제','닫아','화면 닫아'].map(x => [x, (t.matchTypeSoundCmd(x)||{}).on]); const a = t.applyIntent({intent:'close', command:'닫아'}, '야간 무음'); return { m, kind: a && a.kind, on: t.typeSnd.on, view: t.state.view }; }""")
        check('v808-②i 명령 인식(타건음 꺼줘·야간 무음·긇쓸때·타건음 켜줘·야간 무음 해제 ↔ 닫아·화면 닫아는 타건음 아님) · applyIntent 도 close 대신 타건음 우선',
              ap['m'] == [['야간 무음', False], ['타건음 꺼줘', False], ['긇쓸때 소리 꺼줘', False], ['타건음 켜줘', True], ['야간 무음 해제', True], ['닫아', None], ['화면 닫아', None]] and ap['kind'] == 'typesnd' and ap['on'] is False and ap['view'] == 'docset', ap)
        st['intentResp'] = None
        # «닫아» 자체는 기존처럼 닫힘(회귀 확인)
        pg.evaluate("() => window.__talk.handleUserText('닫아', {via: 'text'})"); pg.wait_for_timeout(700)
        closeOk = pg.evaluate("() => window.__talk.state.view")
        check('v808-②j (회귀) 그냥 «닫아» 는 기존대로 화면 닫기 동작(홈으로)', closeOk == 'home', closeOk)

        # ══ S2 음성 턴 chat-logs voice:1 (AI 경로 + 로컬 경로) ══
        st['logs'].clear(); st['reqs'].clear()
        st['aiResp'] = {'ok': True, 'reply': '네, 오늘도 안전운전하세요!', 'intent': 'chat', 'command': ''}
        pg.evaluate("() => window.__talk.handleUserText('오늘 기분 어때', {via: 'voice'})"); pg.wait_for_timeout(1100)
        ai_voice = [r for r in st['reqs'] if r['url'].rstrip('/').endswith('workers.dev') and r['body'].get('query')]
        pg.fill('#textInput', '안녕 반가워'); pg.evaluate("() => document.querySelector('#inputBar').requestSubmit()"); pg.wait_for_timeout(1100)
        ai_text = [r for r in st['reqs'] if r['url'].rstrip('/').endswith('workers.dev') and r['body'].get('query')]
        st['aiResp'] = None
        check('v808-S2a 음성 턴 AI 요청 payload 에 voice:1 · via:"voice" (텍스트 턴은 voice:0 · via:"text")',
              len(ai_voice) >= 1 and ai_voice[-1]['body'].get('voice') == 1 and ai_voice[-1]['body'].get('via') == 'voice'
              and len(ai_text) >= 2 and ai_text[-1]['body'].get('voice') == 0 and ai_text[-1]['body'].get('via') == 'text', (ai_voice[-1:] if ai_voice else [], ai_text[-1:] if ai_text else []))
        st['logs'].clear()
        pg.evaluate("() => window.__talk.handleUserText('타건음 켜줘', {via: 'voice'})"); pg.wait_for_timeout(600)
        lg = st['logs'][-1] if st['logs'] else None
        check('v808-S2b 앱이 직접 답한 음성 턴도 /api/chat-log 로 전송(voice:1 · via:"voice" · intent:"typesnd") · 텍스트 로컬 턴은 voice:0',
              lg is not None and lg.get('voice') == 1 and lg.get('via') == 'voice' and lg.get('intent') == 'typesnd' and lg.get('user') == '타건음 켜줘', lg)
        st['logs'].clear()
        pg.evaluate("() => window.__talk.handleUserText('타건음 꺼줘', {via: 'text'})"); pg.wait_for_timeout(600)
        lg2 = st['logs'][-1] if st['logs'] else None
        check('v808-S2c 텍스트 로컬 턴 기록: voice:0 · via:"rule"', lg2 is not None and lg2.get('voice') == 0 and lg2.get('via') == 'rule', lg2)
        pg.evaluate("() => window.__talk.setTypeSnd(true, true)")

        # ══ ⑩ «렉키» → «레키» 표시·음성 전면 통일 (음성 별칭 정규식 유지) ══
        rn = pg.evaluate("""async () => { const js = await (await fetch('assets/talk-mode.js?t=' + Date.now())).text(); const html = await (await fetch('talk.html?t=' + Date.now())).text(); const alias = js.indexOf('렉키') >= 0; return { mapTag: js.indexOf('레키 · 내 위치') >= 0, oldTag: js.indexOf('렉키 · 내 위치') >= 0, htmlOld: html.indexOf('렉키') >= 0, alias: alias }; }""")
        pg.evaluate("() => window.__talk.openNationwideMap()"); pg.wait_for_timeout(800)
        rtag = pg.evaluate("() => (document.querySelector('#routeMap .tr-map-tag.tr-map-tag-pin')||{}).textContent || ''")
        check('v808-⑩c «렉키» → «레키» 표시 통일: 지도 태그 «레키 · 내 위치» · 표시 문자열 «렉키 · 내 위치» 0 · talk.html 0 (음성 받아쓰기 별칭 정규식은 유지)',
              rtag == '레키 · 내 위치' and rn['mapTag'] and rn['oldTag'] is False and rn['htmlOld'] is False, (rtag, rn))
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ══ 서류 3장 스와이프 기존 유지(회귀) ══
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(800)
        pg.evaluate("() => window.__talk.dsSetPage(1)"); pg.wait_for_timeout(300)
        pg.evaluate("""() => { const tr=document.querySelector('#dsTrack'); const mk=(t,x,y)=>new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[new Touch({identifier:1,target:tr,clientX:x,clientY:y})],changedTouches:[new Touch({identifier:1,target:tr,clientX:x,clientY:y})]}); tr.dispatchEvent(mk('touchstart',320,300)); tr.dispatchEvent(mk('touchend',180,304)); }""")
        pg.wait_for_timeout(500)
        dsw = pg.evaluate("() => window.__talkDSPage")
        check('v808-⑨c (회귀) 서류 3장 좌우 스와이프(50px+) 기존대로 다음 장 전환', dsw == 2, dsw)

        # ══ JS 오류 0 ══
        check('v808 JS 오류 0 (pageerror/console error 없음)', len(errs) == 0, errs[:6])
        br.close()
    if httpd: httpd.shutdown()
    print('\nFAILS(%d): %s' % (len(fails), fails), flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
