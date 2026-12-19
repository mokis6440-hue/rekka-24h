# -*- coding: utf-8 -*-
"""v807j 긴급 핫픽스 검증 — 키보드 집중 모드(kb-open) P0 버그 수정
   · #dsNote(특이사항 메모)·동의서/계산서 입력칸·#dsFull 전면 개방 입력칸에 포커스가 있으면
     visualViewport 가 줄어도 kb-open(.tr-app display:none)이 켜지지 않고 글이 써진다.
   · #textInput 포커스 + visualViewport 축소 시에는 기존대로 kb-open === true (회귀).
   사용: python3 verify_v807j.py          (로컬)
        LIVE=1 python3 verify_v807j.py   (실서버)
"""
import os, sys, time, threading, functools, hashlib, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v807j'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8846
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=807j&dev=4984'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

TS = base.TS
H = base.H
make_routes = base.make_routes
INIT_JS = base.INIT_JS

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)

# visualViewport.height 를 v 로 고정하고 resize 이벤트를 보낸다 (실폰 키보드 올라옴 모의)
SET_VV = """(v) => { try { Object.defineProperty(window.visualViewport, 'height', {get: () => v, configurable: true}); } catch (e) {} window.dispatchEvent(new Event('resize')); if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize')); }"""
CLR_VV = """() => { try { delete window.visualViewport.height; } catch (e) { try { Object.defineProperty(window.visualViewport, 'height', {get: () => 900, configurable: true}); } catch (e2) {} } window.dispatchEvent(new Event('resize')); if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize')); }"""
ST_KB = """() => { const R = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), disp: getComputedStyle(e).display}; }; return {kb: window.__talkKbOpen, cls: document.querySelector('#talkRoot').className, hasKbCls: document.querySelector('#talkRoot').classList.contains('kb-open'), active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '', rootH: Math.round(document.querySelector('#talkRoot').getBoundingClientRect().height), app: R('#appPane'), note: R('#dsNote'), full: R('#dsFull'), vvH: Math.round(window.visualViewport.height), view: window.__talk.state.view, page: window.__talk.dsState ? window.__talk.dsState.page : -1}; }"""


def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = (LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=807j&dev=4984' % PORT)) + ('&t=%d' % int(time.time()) if LIVE else '')
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                     '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['camera', 'microphone', 'geolocation'],
                             geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st = {}
        ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st))
        ctx.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st))
        ctx.route('https://www.youtube.com/**', make_routes(st))
        ctx.route('https://i.ytimg.com/**', make_routes(st))
        ctx.route('https://api.open-meteo.com/**', make_routes(st))
        ctx.route('https://tile.openstreetmap.org/**', make_routes(st))
        ctx.route('https://cctv.mock.local/**', make_routes(st))
        ctx.add_init_script(INIT_JS)
        errs = []
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)[:300]))
        pg.on('console', lambda m: errs.append('console:' + m.text[:220]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded')
        pg.wait_for_timeout(2800 if LIVE else 2400)

        loaded = pg.evaluate("() => ({talk: !!window.__talk, kbFn: typeof window.__talk.detectKbMode, src: (document.querySelector('script[src*=\"talk-mode.js\"]')||{}).getAttribute ? document.querySelector('script[src*=\"talk-mode.js\"]').getAttribute('src') : ''})")
        check('v807j-0 talk.html 로드 · talk-mode.js?v=807j 로드', loaded['talk'] is True and loaded['kbFn'] == 'function' and 'talk-mode.js?v=807j' in (loaded['src'] or ''), loaded)

        # ══ ① 신규 P0 재현: 표준 요금표 → 특이사항 메모(#dsNote) 포커스 → keyboard(visualViewport 460) ══
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(700)
        pg.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg.wait_for_timeout(500)
        pre = pg.evaluate(ST_KB)
        check('v807j-1 표준 요금표 열림(docset page 1 · 2 구난·실비 탭) · #dsNote 표시', pre['view'] == 'docset' and pre['page'] == 1 and pre['note'] is not None and pre['note']['h'] > 0 and pre['note']['disp'] != 'none', pre)
        pg.click('#dsNote'); pg.wait_for_timeout(250)
        f1 = pg.evaluate("() => ({active: document.activeElement && document.activeElement.id, kb: window.__talkKbOpen})")
        check('v807j-2 #dsNote 터치 → 포커스 이동(activeElement=dsNote)', f1['active'] == 'dsNote' and f1['kb'] is False, f1)
        # 실폰 키보드 올라옴 모의: visualViewport 900 → 460
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(600)
        k1 = pg.evaluate(ST_KB)
        check('v807j-3 #dsNote 포커스 + vv 460(키보드 올라옴) → kb-open === false (.tr-app 안 입력칸은 키보드 집중 모드 금지)',
              k1['kb'] is False and k1['hasKbCls'] is False and k1['active'] == 'dsNote' and k1['vvH'] == 460, k1)
        check('v807j-4 키보드 올라와도 .tr-app 표시 유지(display none 아님 · 높이 > 0 · #dsNote 화면 안)',
              k1['app'] is not None and k1['app']['disp'] != 'none' and k1['app']['h'] >= 150 and k1['note'] is not None
              and k1['note']['disp'] != 'none' and k1['note']['h'] >= 30 and k1['note']['t'] >= 0 and k1['note']['b'] <= 460, k1)
        # 실제 입력
        pg.keyboard.type('후방 추돌 윈치 작업 테스트'); pg.wait_for_timeout(300)
        typed = pg.evaluate("() => ({val: document.querySelector('#dsNote').value, note: window.__talk.dsState.note, kb: window.__talkKbOpen, hasKb: document.querySelector('#talkRoot').classList.contains('kb-open'), appDisp: getComputedStyle(document.querySelector('#appPane')).display, cnt: (document.getElementById('dsNoteCount')||{}).textContent||''})")
        check('v807j-5 #dsNote 에 "후방 추돌 윈치 작업 테스트" 실제 입력 → 값·상태 유지(kb-open false · .tr-app 표시)',
              typed['val'] == '후방 추돌 윈치 작업 테스트' and typed['note'] == '후방 추돌 윈치 작업 테스트' and typed['kb'] is False and typed['hasKb'] is False and typed['appDisp'] != 'none', typed)
        shot = SHOTS + '/01_특이사항메모_키보드오픈_정상입력.png'
        pg.screenshot(path=shot)
        check('v807j-6 스크린샷 저장: shots/v807j/01_특이사항메모_키보드오픈_정상입력.png', os.path.isfile(shot) and os.path.getsize(shot) > 8000, (os.path.isfile(shot), os.path.getsize(shot) if os.path.isfile(shot) else 0))

        # ══ ② 다른 서류 입력칸(.tr-app 안): 차량번호 #dsCarNo ══
        pg.evaluate(CLR_VV); pg.wait_for_timeout(500)
        pg.click('#dsCarNo'); pg.wait_for_timeout(200)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(500)
        k2 = pg.evaluate(ST_KB)
        check('v807j-7 #dsCarNo 포커스 + vv 460 → kb-open false · .tr-app 표시 유지',
              k2['kb'] is False and k2['hasKbCls'] is False and k2['active'] == 'dsCarNo' and k2['app']['disp'] != 'none' and k2['app']['h'] > 0, k2)
        pg.evaluate(CLR_VV); pg.wait_for_timeout(400)

        # ══ ③ 전면 개방(#dsFull) 안 입력칸 ══
        pg.evaluate("() => window.__talk.dsSetPage(0)"); pg.wait_for_timeout(400)
        op = pg.evaluate("() => window.__talk.dsOpenFull('consent')"); pg.wait_for_timeout(600)
        foc = pg.evaluate("""() => { const slot = document.querySelector('#dsFullSlot'); const inp = slot ? slot.querySelector('input#cn-car, input#dsCarNo, input.ds-ci, input') : null; if (!inp) return {ok: false}; inp.focus(); return {ok: true, id: inp.id}; }""")
        pg.wait_for_timeout(200)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(500)
        k3 = pg.evaluate(ST_KB)
        check('v807j-8 #dsFull 전면 개방 안 입력칸 포커스 + vv 460 → kb-open false · #dsFull 표시 유지',
              op is True and foc['ok'] is True and k3['kb'] is False and k3['hasKbCls'] is False and k3['full'] is not None and k3['full']['disp'] != 'none' and k3['full']['h'] > 0 and k3['app']['disp'] != 'none' and k3['active'] in ('cn-car', 'dsCarNo'), (op, foc, k3))
        pg.evaluate(CLR_VV); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.dsCloseFull()"); pg.wait_for_timeout(400)

        # ══ ④ 기존 kb-open 회귀: #textInput 포커스 + vv 460 → kb-open true ══
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(500)
        pg.evaluate("() => document.querySelector('#textInput').focus()"); pg.wait_for_timeout(250)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(600)
        k4 = pg.evaluate(ST_KB)
        check('v807j-9 (회귀) #textInput 포커스 + vv 460 → kb-open === true · .tr-app display none · rootH 460',
              k4['kb'] is True and k4['hasKbCls'] is True and k4['active'] == 'textInput' and k4['app']['disp'] == 'none' and k4['rootH'] == 460, k4)
        pg.evaluate("() => document.querySelector('#textInput').blur()"); pg.wait_for_timeout(200)
        pg.evaluate(CLR_VV); pg.wait_for_timeout(600)
        k5 = pg.evaluate(ST_KB)
        check('v807j-10 (회귀) 키보드 닫히면 즉시 원복(kb-open false · .tr-app 복귀)',
              k5['kb'] is False and k5['hasKbCls'] is False and k5['app']['disp'] != 'none' and k5['app']['h'] > 0, k5)

        # ══ ⑤ 비포커스 상태(vv 만 줄어든 경우) · textInput 에서 #dsNote 로 넘어가는 경우 ══
        pg.evaluate("() => { window.__talk.openDocSet('fee'); window.__talk.dsSetFeeTab(2); }"); pg.wait_for_timeout(600)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(500)
        k6 = pg.evaluate(ST_KB)
        check('v807j-11 포커스 없는 상태에서 vv 만 460 으로 줄어도 kb-open 켜지지 않음(회전·주소창 변동 오탐 방지)', k6['kb'] is False and k6['hasKbCls'] is False and k6['app']['disp'] != 'none', k6)
        pg.evaluate(CLR_VV); pg.wait_for_timeout(300)
        # textInput → kb-open 켜짐 → (키보드 유지 상태로) #dsNote 로 포커스 이동 시 kb-open 꺼짐
        pg.evaluate("() => { window.__talk.openView('home'); }"); pg.wait_for_timeout(400)
        pg.evaluate("() => document.querySelector('#textInput').focus()"); pg.wait_for_timeout(200)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(500)
        on1 = pg.evaluate(ST_KB)
        pg.evaluate("() => { window.__talk.applyKbOpen(false); window.__talk.openDocSet('fee'); window.__talk.dsSetFeeTab(2); }"); pg.wait_for_timeout(600)
        pg.evaluate("() => document.querySelector('#dsNote').focus()"); pg.wait_for_timeout(400)
        pg.evaluate(SET_VV, 460); pg.wait_for_timeout(400)
        k7 = pg.evaluate(ST_KB)
        check('v807j-12 textInput kb-open 켜짐 → #dsNote 로 넘어가면 kb-open 꺼지고 .tr-app 다시 표시',
              on1['kb'] is True and k7['kb'] is False and k7['hasKbCls'] is False and k7['active'] == 'dsNote' and k7['app']['disp'] != 'none', (on1, k7))

        # ══ ⑥ steering — 계산서 파란 헤더(중복 배지 제거·제목 한 줄) · 예시 문구 2줄 · 피견인차/공급자 표 끝줄 정렬 ══
        INV_JS = """() => {
          const p = document.querySelector('#dsInvoicePaper'); if (!p) return null;
          const q = s => p.querySelector(s);
          const linesOf = el => { const r = document.createRange(); r.selectNodeContents(el); const ys = Array.from(r.getClientRects()).filter(x => x.width > 0).map(x => Math.round(x.top)); return new Set(ys).size; };
          const R = e => { const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width)}; };
          const hd = q('.ds-ph'); const ttl = hd.querySelector('.ds-ph-l b'); const iex = q('#dsInvBiz'); const spans = iex ? Array.from(iex.querySelectorAll('span')) : [];
          const own = q('#dsInvOwnBox'), sup = q('#dsInvSupBox');
          const cell = txt => Array.from(sup.querySelectorAll('td, th')).find(e => e.textContent.trim() === txt);
          const cRek = cell('○○렉카'), cJong = cell('구난형 특수자동차');
          const csJong = cJong ? getComputedStyle(cJong) : {};
          return {
            fits: p.getAttribute('data-fits'),
            hdrHasBadge: !!hd.querySelector('.ds-ph-r'), hdrTxt: hd.textContent,
            titleTxt: ttl.textContent, titleLines: linesOf(ttl), titleNowrap: getComputedStyle(ttl).whiteSpace === 'nowrap', titleOver: ttl.scrollWidth > ttl.clientWidth + 1, titleW: R(ttl).w, phW: R(hd).w,
            iexSpans: spans.length, iexSpanNowrap: spans.every(s => getComputedStyle(s).whiteSpace === 'nowrap'), iexLines: spans.length ? new Set(spans.map(s => Math.round(s.getBoundingClientRect().top))).size : 0,
            iexOver: iex ? iex.scrollWidth > iex.clientWidth + 1 : null, iexText: iex ? iex.textContent : '',
            ownB: Math.round(own.getBoundingClientRect().bottom), supB: Math.round(sup.getBoundingClientRect().bottom), ownH: R(own).h, supH: R(sup).h,
            rekLines: cRek ? linesOf(cRek) : 0, rekOver: cRek ? cRek.scrollWidth > cRek.clientWidth + 1 : null,
            jongLines: cJong ? linesOf(cJong) : 0, jongOver: cJong ? cJong.scrollWidth > cJong.clientWidth + 1 : null, jongWrap: csJong.overflowWrap, jongTxt: cJong ? cJong.textContent : ''
          };
        }"""
        pg.evaluate("() => window.__talk.dsSetPage(2)"); pg.wait_for_timeout(600)
        iv0 = pg.evaluate(INV_JS)
        check('v807j-13 계산서 파란 헤더: 오른쪽 중복 배지 «표준요금 계산서» 제거 · 제목 «차량 견인·구난 운임 요금 표준계산서» 한 줄(nowrap·넘침 0)',
              iv0 is not None and iv0['hdrHasBadge'] is False and '표준요금 계산서' not in iv0['hdrTxt'] and '차량 견인·구난 운임 요금 표준계산서' in iv0['hdrTxt'] and iv0['titleTxt'] == '차량 견인·구난 운임 요금 표준계산서' and iv0['titleLines'] == 1 and iv0['titleNowrap'] is True and iv0['titleOver'] is False and iv0['titleW'] <= iv0['phW'], iv0)
        check('v807j-14 공급자 예시 문구 2줄 고정 정렬(맨 끝 «로 00» 3줄째 낙하 0 · 넘침 0 · 2줄 모두 nowrap)',
              iv0 is not None and iv0['iexSpans'] == 2 and iv0['iexSpanNowrap'] is True and iv0['iexLines'] == 2 and iv0['iexOver'] is False and all(x in iv0['iexText'] for x in ['예: ○○렉카', '대표 홍길동', '000-00-00000', '010-0000-0000', '주소: ○○시 ○○구 ○○로 00']), iv0)
        check('v807j-15 피견인차·공급자 표 아래끝 높이 일치 · «○○렉카» 한 줄 · «구난형 특수자동차» 단어 경계 줄바꿈(어색한 글자 쪼개짐 0)',
              iv0 is not None and abs(iv0['ownB'] - iv0['supB']) <= 1 and iv0['rekLines'] == 1 and iv0['rekOver'] is False and iv0['jongLines'] <= 2 and iv0['jongOver'] is False and iv0['jongWrap'] == 'normal', iv0)
        pg.evaluate("() => window.__talk.dsOpenFull('invoice')"); pg.wait_for_timeout(700)
        iv1 = pg.evaluate(INV_JS)
        check('v807j-16 전면 개방(계산서)에서도 헤더 한 줄·배지 없음 · 예시 2줄 · 표 끝줄 정렬 유지(fits=1)',
              iv1 is not None and iv1['fits'] == '1' and iv1['hdrHasBadge'] is False and iv1['titleLines'] == 1 and iv1['titleOver'] is False and iv1['iexLines'] == 2 and iv1['iexOver'] is False and abs(iv1['ownB'] - iv1['supB']) <= 1 and iv1['rekLines'] == 1 and iv1['rekOver'] is False and iv1['jongLines'] <= 2 and iv1['jongOver'] is False, iv1)
        shot2 = SHOTS + '/02_계산서_헤더_공급자표_정렬.png'
        pg.screenshot(path=shot2)
        check('v807j-17 스크린샷 저장: shots/v807j/02_계산서_헤더_공급자표_정렬.png', os.path.isfile(shot2) and os.path.getsize(shot2) > 8000, (os.path.isfile(shot2), os.path.getsize(shot2) if os.path.isfile(shot2) else 0))
        pg.evaluate("() => window.__talk.dsCloseFull()"); pg.wait_for_timeout(300)

        check('v807j JS 오류 0', len(errs) == 0, errs[:5])
        pg.close(); ctx.close(); br.close()
    if httpd:
        httpd.shutdown()

    if LIVE:
        base_live = 'https://rekka24h.kr/rekka-24h/'
        def get(u):
            rq = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=30) as r:
                return r.status, r.read()
        for fn, q in [('talk.html', '?t=%d' % int(time.time())), ('assets/talk-mode.js', '?v=807j&b=2'), ('assets/talk-mode.css', '?v=807j&b=2'), ('sw.js', '?t=%d' % int(time.time()))]:
            try:
                code, data = get(base_live + fn + q)
                local = open(os.path.join(ROOT, fn), 'rb').read()
                if fn.endswith('.html'):
                    import re as _re
                    data = _re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                check('실서버 = 로컬 동일: ' + fn, code == 200 and hashlib.sha256(data).hexdigest() == hashlib.sha256(local).hexdigest(), (code, len(data), len(local)))
            except Exception as ex:
                check('실서버 = 로컬 동일: ' + fn, False, str(ex)[:120])
        try:
            code, sw = get(base_live + 'sw.js?t=%d' % int(time.time()))
            swt = sw.decode('utf-8', 'ignore')
            check("실서버 sw.js CACHE = rekka-24h-v807j + CORE talk.html?v=807j + talk-mode.js/css?v=807j&b=2",
                  "var CACHE = 'rekka-24h-v807j'" in swt and "'./talk.html?v=807j'" in swt and './assets/talk-mode.js?v=807j&b=2' in swt and './assets/talk-mode.css?v=807j&b=2' in swt)
        except Exception as ex:
            check('실서버 sw.js CACHE = rekka-24h-v807j', False, str(ex)[:120])

    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
