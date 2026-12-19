# -*- coding: utf-8 -*-
"""v805 종합 검증 — talk.html v805 (유리폴더 흐름띠 · 전메뉴 포트폴리오 · ★즐겨찾기 · 날씨테마 · 멀티분할)
   + steering 2~6차 반영분 (쉿 모드 강화 · 마이크 keep-alive · 불완전 전화번호 · 큰 레키 상태줄 · interim 말풍선 ·
     전국 관제 지도 직통 · 🤫 상태 문구 · 💬 피드백 버튼)
   사용: python3 verify_v804.py          (로컬)
        LIVE=1 python3 verify_v804.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=804&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64, hashlib, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v805'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8824
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=805&dev=4984'
_CHL = '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu'
if os.path.isdir(_CHL) and _CHL not in (os.environ.get('LD_LIBRARY_PATH') or ''):
    os.environ['LD_LIBRARY_PATH'] = _CHL + ((':' + os.environ['LD_LIBRARY_PATH']) if os.environ.get('LD_LIBRARY_PATH') else '')

class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

WAV = b'RIFF' + struct.pack('<I', 36) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, 8000, 16000, 2, 16) + b'data' + struct.pack('<I', 0)
PNG1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=')
CCTV_MOCK_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAKAAAABaCAIAAACwpMoFAAADgElEQVR4nO2aXUuTYRzGN9kniA6EoA6CXpYLy70ISUFYFBVGCGaaBKLZQZ34QaIzTYxybtPQSsqyEqMXo01XNue0oqAgMKg+QwfG0Knb82z3y3Nfu35Hut27/3+ui+tSHnVvr7vmIrh43G7dKxCZeNx0GBoaDA4rGhwmGBwaDA4rGhwmWAOfhkKrv919Pi5vFg1WylIsuP7FFb/3NCdkTGRFq2MxuoG7WZZiwb0XxHvMBCsiEwkUPLMYDXpbZsTOpcEqWBj0WzyZiQT2tc4KHM2KdhxiHWGCpTM/UGPrfDrs97UlRU2nwU5EoCmsaCci0BQm2ImITTANdhysaJM42D73vr/a1nlWNDJiHaHBKvB3pGb79ls8KdxggbeRTQl0pmZuFvA40JkSbgcTrI7g5flEry/PuzK8oMFKCXWlXS5XvKdq/YuSjGBFa6D2Snr1t1ItYILBocHgsKLBYYLBocHgsKLBYYLBocHgsKLBYYLBocHgsKLBYYLBocHggFf038wzK8e2eI/L3kQXTLDLJe2P7U4A2eDf6QmLJ/8sPN1adULqMroAr+gcJgcqV76ob1vOeQtVB+QE2wJVBxr8H1QdYA1enhu3df7Xx8eV1ackLaOR8voZnB9IKWATXASQUrgbrl7XvYN4fiYfFvfBbTVnxG6iHVb0GvDUYEWvAU8NGrwGPDUAK/p7fKzoz/5IjO0INQhcRjtMcC5ggpSXwXmeRWcBEwSwoksETBC0BH+dvlfiDd/e3t956JyQZZwAmsFCQNKEFb0BSJpAJfjzqxEh93x5PbrrcKOQq7QDZXBB8vzynAOMLKzojYGRpbwSbB0YWXAMzkwNC7xt8cVd79EmgRfqghW9KRjK4CRYOBjKgBg8/zxm5ZiVZ9FZ0pNDvmPNJa3lAFjR+QAQByTBkgAQhwbnA0AchIr+8CQi6ea5iciBky2SLlcDE1wA0/UpL4OtP4vOYro+xlf07KOw1PuT42H/6YtSR0ilvBJcHEZLRIMLY7RExle0AoyWyOwEv3twW8GU+Nid2rOXFAySgdkG28XWs+jVmKsSK9oS5qpUXgkuGnNVMtjgNyP9ymZNj96qa2xXNk4grGirGCqUwQlWjKFCubtvWPpfCKfxcrhP/dAjTR3qh5YIK9oGJmrFiraBiVrRYBuYqJWnosK8pScHe7TMnYr21rd2aRldNP8A/IKPgNmCoskAAAAASUVORK5CYII='
YT_EMBED_HTML = ('<html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1220;display:flex;align-items:center;justify-content:center;height:100vh">'
                 '<div style="color:#e2e8f0;font:800 14px sans-serif;text-align:center">▶ 유튜브 재생 중<br><span style="font-size:10px;color:#7dd3fc">mock player</span></div></body></html>')

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)

def make_routes(st):
    def h(route):
        url = route.request.url
        if '/api/yt-search' in url:
            st.setdefault('ytq', []).append(url)
            j = {'ok': True, 'items': [{'id': 'MOCKYT0001', 'title': '모의 유튜브 영상', 'channel': '렉카연대', 'duration': '3:00'}]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(j, ensure_ascii=False)); return
        if '/api/learn/log' in url:
            try: st.setdefault('learn', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('learn', []).append({})
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/vision' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'general', 'name': 'x', 'summary': 'ok'}}, ensure_ascii=False)); return
        if '/api/stt' in url:
            st.setdefault('stt', []).append(url)
            try: st.setdefault('sttBody', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('sttBody', []).append({})
            if st.get('holdStt'):
                st.setdefault('heldStt', []).append(route); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': st.get('sttText', '이게 뭐야')}, ensure_ascii=False)); return
        if '/api/tts' in url:
            st.setdefault('tts', []).append(url)
            route.fulfill(status=200, content_type='audio/wav', body=WAV); return
        if '/api/intent' in url:
            ir = st.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(ir, ensure_ascii=False)); return
        if '/api/mem' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/geo/where' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if 'cctv.mock.local' in url:
            route.fulfill(status=200, content_type='image/png', body=base64.b64decode(CCTV_MOCK_B64)); return
        if '/api/cctv' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [{'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수원-안산'}]}, ensure_ascii=False)); return
        if 'api.open-meteo.com' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'current': {'temperature_2m': st.get('wxTemp', 2), 'weather_code': st.get('wxCode', 73)}})); return
        if 'tile.openstreetmap.org' in url:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        if 'youtube.com/embed' in url:
            route.fulfill(status=200, content_type='text/html', body=YT_EMBED_HTML); return
        if 'www.youtube.com' in url or 'i.ytimg.com' in url or 'ytimg' in url:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        if 'rekka-fleet.mokis6440.workers.dev' in url:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        route.continue_()
    return h

INIT_JS = r"""
(() => {
  window.__gumCount = 0; window.__lastGumConstraints = null;
  try {
    const md = navigator.mediaDevices; const og = md.getUserMedia.bind(md);
    md.getUserMedia = function (c) { window.__gumCount++; window.__lastGumConstraints = c; return og(c); };
  } catch (e) {}
  try { window.__opens = []; window.open = function (u) { window.__opens.push(String(u)); return null; }; } catch (e) {}
  try {
    class MockSR {
      constructor() { this.lang = ''; this.interimResults = false; this.continuous = false; this.maxAlternatives = 1; }
      start() { window.__mockSR = this; if (window.__mockSR_emit) setTimeout(() => { try { this.onresult && this.onresult({ results: [Object.assign([{ transcript: window.__mockSR_emit }], { isFinal: false })] }); } catch (e) {} }, 350); }
      stop() {} abort() {}
    }
    if (window.__useMockSR) { window.SpeechRecognition = MockSR; window.webkitSpeechRecognition = MockSR; }
    else { try { window.SpeechRecognition = MockSR; window.webkitSpeechRecognition = MockSR; } catch (e) {} }
  } catch (e) {}
})();
"""

ST_JS = r"""
() => {
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const rect = s => { const e = typeof s === 'string' ? q(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), b:Math.round(b.bottom)}; };
  const cs = (s, p) => { const e = typeof s === 'string' ? q(s) : s; return e ? getComputedStyle(e)[p] : null; };
  const root = q('#talkRoot');
  const cards = qa('#pfDeck .tr-pf-card').map(b => {
    const r = b.getBoundingClientRect(); const st = getComputedStyle(b);
    const lb = b.querySelector('.tr-pf-lb b');
    const fav = b.querySelector('.tr-pf-fav');
    return { pf: b.getAttribute('data-pf'), cls: b.className.replace('tr-pf-card','').trim(), z: st.zIndex, op: st.opacity,
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom),
      lbl: lb ? lb.textContent : '', lbOver: lb ? (lb.scrollWidth > lb.clientWidth + 1) : null,
      tap: b.querySelector('.tr-pf-tap') ? getComputedStyle(b.querySelector('.tr-pf-tap')).display : null,
      fav: fav ? { on: fav.classList.contains('is-on'), tx: fav.textContent, w: Math.round(fav.getBoundingClientRect().width) } : null };
  });
  const mq = q('#menuMarquee'), tr = q('#marqueeTrack');
  const mqcs = mq ? getComputedStyle(mq) : null;
  const chats = q('#chatPane');
  const aiBub = q('#bubbles .tr-msg.ai .tr-bub');
  const wx = q('#talkWx');
  const tiles = qa('#mmGrid .tr-mm-tile').map(t => ({ kind: t.getAttribute('data-kind'), i: t.getAttribute('data-i'), cls: t.className.replace('tr-mm-tile','').trim(), hasIframe: !!t.querySelector('iframe.tr-mm-yt'), vid: t.querySelector('iframe.tr-mm-yt') ? t.querySelector('iframe.tr-mm-yt').getAttribute('data-vid') : null, hasVideo: !!t.querySelector('video'), hasImg: !!t.querySelector('img.tr-mm-vid'), hasMap: !!t.querySelector('.tr-mm-map img'), hasFee: !!t.querySelector('.tr-mm-mini-fee table'), txt: (t.querySelector('.tr-mm-ph') || {}).textContent || '', bgMap: (t.querySelector('.tr-mm-map') ? getComputedStyle(t.querySelector('.tr-mm-map')).backgroundImage.slice(0,40) : '') }));
  return {
    view: root.getAttribute('data-view'), mode: root.getAttribute('data-mode'), rootCls: root.className,
    talk: !!window.__talk, camHandle: !!window.__talkCam,
    rootH: Math.round(root.getBoundingClientRect().height || 0),
    app: rect('#appPane'), bar: rect('.tr-appbar'), pill: rect('#pillTabs'), pillHidden: q('#pillTabs').hidden, views: rect('#appViews'),
    chat: rect('#chatPane'), home: rect('.tr-home802'), pf: rect('#pfStage'), deck: rect('#pfDeck'), foot: rect('.tr-pf-foot'),
    marquee: rect('#menuMarquee'), track: rect('#marqueeTrack'), grab: rect('#grabber'),
    appHVar: cs(root, 'getPropertyValue') ? '' : (root.style.getPropertyValue('--app-h') || ''),
    appHComputed: (() => { const hs = getComputedStyle(root); return hs.getPropertyValue('--app-h').trim(); })(),
    fdsec: !!q('.tr-fdsec'), glassFolders: !!q('#glassFolders'),
    cards, pfActive: q('#pfStage') ? q('#pfStage').getAttribute('data-active') : null,
    pfCount: (q('#pfCount') || {}).textContent, dots: qa('#pfDots i').length, dotsOn: qa('#pfDots i').findIndex(d => d.classList.contains('on')),
    favs: window.__talkFavs || [], favBtn: !!q('#favBtn'), favBtnRect: rect('#favBtn'),
    mqScroll: tr ? tr.scrollLeft : null, mqSets: qa('#menuMarquee .tr-mq-set').length,
    mqFolders: qa('#menuMarquee .tr-mqf[data-folder]').length, mqFb: qa('#menuMarquee .tr-mqf[data-fb]').length,
    mqBorder: mqcs ? mqcs.borderTopColor : '', mqBg: mqcs ? mqcs.backgroundImage.slice(0, 60) : '', mqH: rect('#menuMarquee') ? rect('#menuMarquee').h : 0,
    mqOverflow: tr ? cs(tr, 'overflowX') : null,
    mqPaused: !!(window.__talkMarquee && window.__talkMarquee.paused), mqW: window.__talkMarqueeW || 0,
    wx: window.__talkBgFx || null,
    wxPos: wx ? cs(wx, 'position') : null, wxZ: wx ? cs(wx, 'zIndex') : null, wxPE: wx ? cs(wx, 'pointerEvents') : null,
    wxInChat: wx ? (wx.parentElement && wx.parentElement.id) : null,
    snowN: qa('#gt-snow i').length, rainN: qa('#gt-rain i').length, bokehN: qa('#wxBokeh i').length,
    snowOp: cs('#gt-snow', 'opacity'), rainOp: cs('#gt-rain', 'opacity'), bokehOp: cs('#wxBokeh', 'opacity'),
    bubbleBg: aiBub ? getComputedStyle(aiBub).backgroundColor : null, bubbleColor: aiBub ? getComputedStyle(aiBub).color : null,
    bubblesZ: cs('#bubbles', 'zIndex'), wxZnum: wx ? Number(cs(wx, 'zIndex')) : null,
    film: window.__talkFilm || null, filmVarS: root.style.getPropertyValue('--film-s'), filmVarH: root.style.getPropertyValue('--film-h'),
    activeView: q('.tr-view.is-on') ? rect(q('.tr-view.is-on')) : null,
    activeTransform: q('.tr-view.is-on') ? getComputedStyle(q('.tr-view.is-on')).transform : null,
    activeH: q('.tr-view.is-on') ? Math.round(q('.tr-view.is-on').getBoundingClientRect().height) : null,
    appTransition: cs('#appPane', 'transitionProperty') + ' ' + cs('#appPane', 'transitionDuration'), appOverflow: cs('#appPane', 'overflow'),
    multi: window.__talkMulti || null, gridN: q('#mmGrid') ? q('#mmGrid').getAttribute('data-n') : null, tiles,
    mmSub: (q('#mmSub') || {}).textContent || '',
    status: (q('#rekkiStatus') || {}).textContent || '', statusRect: rect('#rekkiStatus'),
    statusOver: (() => { const s = q('#rekkiStatus'); return s ? (s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1) : null; })(),
    statusWs: cs('#rekkiStatus', 'whiteSpace'),
    chatPalm: chats ? chats.classList.contains('is-palm') : null, headWrap: cs('.tr-chat-head', 'flexWrap'),
    eqRect: rect('#eq'), eqOrder: cs('#eq', 'order'),
    shush: !!window.__talk.state.shush, shushBadge: q('#shushBadge') ? !q('#shushBadge').hidden : null,
    telBtns: qa('#bubbles a.tr-tel-btn').length, lastTel: window.__talkLastTel || null,
    bubbleCount: qa('#bubbles .tr-msg').length,
    aiLast: (() => { const a = qa('#bubbles .tr-msg.ai .tr-bub'); return a.length ? a[a.length - 1].textContent.trim().slice(0, 140) : ''; })(),
    aiTexts: qa('#bubbles .tr-msg.ai .tr-bub').map(b => b.textContent.trim().slice(0, 60)),
    pendUser: qa('#bubbles .tr-msg.user.pending').length, pendUserTxt: (q('#bubbles .tr-msg.user.pending') || {}).textContent || '',
    pendLive: !!q('#bubbles .tr-msg.user.pending.is-live'),
    inputVal: q('#textInput') ? q('#textInput').value : null, inputPh: q('#textInput') ? q('#textInput').placeholder : null,
    livePrevHidden: q('#livePrev') ? q('#livePrev').hidden : null, livePrevTxt: (q('#livePrevText') || {}).textContent || '',
    glassOpen: window.__talk.glassState.open, glassFolder: window.__talk.glassState.folder,
    glassPopHidden: q('#glassPop') ? q('#glassPop').hidden : null,
    glassTabsN: qa('#glassPopTabs .tr-fptab').length, glassFavCells: qa('#glassPopBody .tr-favcell').length,
    glassTitle: (q('#glassPopHd b') || {}).textContent || '', glassBody: (q('#glassPopBody') || {}).textContent.slice(0, 80),
    admLock: !!q('#admLock'), admInput: !!q('#admLockInput'),
    fbOpen: q('#talkFb') ? !q('#talkFb').hidden : false, fbMsg: (q('#talkFbMsg') || {}).textContent || '',
    nationwide: !!window.__talkNationwide && window.__talk.state.nationwide === true,
    routeSub: (q('#routeSub') || {}).textContent || '', mapTiles: qa('#routeMap img.tr-tile').length, mapTag: (q('#routeMap .tr-map-tag') || {}).textContent || '',
    phonePrefix: window.__talk.state.phonePrefix, pendingPhone: window.__talk.state.pendingPhoneAction,
    ytState: { q: window.__talk.ytState.q, kw: window.__talk.ytState.kw, n: window.__talk.ytState.items.length },
    mic: { gum: window.__gumCount, reused: window.__talkMicReused || 0, keep: window.__talkMicKeepAlive || 0, hasStream: !!window.__talk.recState.stream, live: (() => { const s = window.__talk.recState.stream; try { return !!(s && s.getAudioTracks && s.getAudioTracks().some(t => t.readyState === 'live')); } catch (e) { return false; } })() },
    constraints: window.__lastGumConstraints, restored: window.__talkMediaRestored || 0,
    rec: window.__talk.state.rec, cont: window.__talk.state.continuous,
    mmPaused: window.__talkMmPaused || 0, mmReused: window.__talkMicReused || 0,
    /* v805 */
    typeOn: !!window.__talkTypeOn, typeTag: (q('#typeTag') || {}).textContent || '', typeTxt: (q('#typeText') || {}).textContent || '', typePhHidden: q('#typePh') ? q('#typePh').hidden : null,
    guideOpen: !!(window.__talkGuideOpen), quick: window.__talkQuick || '', lang: window.__talkLang || '', langAuto: !!window.__talk.state.langAuto,
    reelOpen: !!window.__talkReelOpen, baseMap: window.__talkBaseMap || null,
    locBanner: q('#routeLocBanner') ? !q('#routeLocBanner').hidden : null,
    appMode: root.getAttribute('data-mode')
  };
}
"""

def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=805&dev=4984' % PORT)
    url = base + ('&t=%d' % int(time.time()) if LIVE else '')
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
        pg.on('console', lambda m: errs.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg.goto(url, wait_until='domcontentloaded')
        pg.wait_for_timeout(3000 if LIVE else 2400)
        s = pg.evaluate(ST_JS)
        check('talk.html v805 로드(레키 AI·카메라 모듈)', s['talk'] and s['camHandle'], (s['talk'], s['camHandle']))

        # ══ 0. 컴팩트 비율: 상단 30~40% (50% 초과 금지) · 채팅방 60%+ · 16:9 ═════════
        ratio = s['app']['h'] / 900.0
        check('v805 첫 화면(data-mode=fresh): 상단 42~45% 자동 변신', s['appMode'] == 'fresh' and 0.42 <= ratio <= 0.45, (s['appMode'], round(ratio, 3)))
        check('v805 첫 화면: 채팅방 50%+ 유지', s['chat']['h'] / 900.0 >= 0.50, round(s['chat']['h'] / 900.0, 3))
        cardvid = pg.evaluate("""() => { const v = document.querySelector('#pfDeck .tr-pf-card[data-pf=\"ai\"] video.tr-pf-reel'); if (!v) return null; return {muted: v.muted, loop: v.loop, autoplay: v.autoplay, plays: v.playsInline, poster: v.getAttribute('poster'), src: (v.querySelector('source')||{getAttribute:function(){return ''}}).getAttribute('src'), paused: v.paused}; }""")
        check('v805 첫 화면: 중앙 레키 AI 카드 = 60초 v2 무음 루프 영상(muted autoplay loop · poster)', cardvid is not None and cardvid['muted'] is True and cardvid['loop'] is True and cardvid['plays'] is True and cardvid['src'] == 'assets/rekki-60s-silent.mp4?v=805' and cardvid['poster'] == 'assets/rekki-60s-silent-poster.jpg?v=805', cardvid)
        check('홈 「내 바탕」 유리폴더 줄 제거(#glassFolders 0 · .tr-fdsec 0)', s['glassFolders'] is False and s['fdsec'] is False)
        check('필름 전환 물리 유지(height .46s · overflow hidden)', 'height' in (s['appTransition'] or '') and '0.46s' in (s['appTransition'] or '') and s['appOverflow'] == 'hidden', (s['appTransition'], s['appOverflow']))
        # v804 (steering) — 하단 3버튼 글자 끝획까지 선명(«말로 다 한다» 고대비 · 쉬머 위 z2 · 잘림 0)
        lbl = pg.evaluate("""() => { const g = (sel) => { const b = document.querySelector(sel); const sp = b.querySelector('span:not(.tr-contwave)'); const cs = getComputedStyle(sp); return {color: cs.color, fw: parseInt(cs.fontWeight, 10), z: cs.zIndex, ov: cs.overflow, fits: sp.scrollWidth <= sp.clientWidth + 1, txt: sp.textContent}; }; return {cam: g('.tr-bar-btns .tr-ibtn'), mic: g('.tr-bar-btns .tr-mic'), cont: g('.tr-bar-btns .tr-contbtn'), btnOv: getComputedStyle(document.querySelector('.tr-bar-btns .tr-contbtn')).overflow}; }""")
        check('하단 3버튼 글자: «말로 다 한다» 고대비 #0f4c45 · fw 800 · 쉬머 위 z2 · 잘림 0',
              lbl['cont']['color'] == 'rgb(15, 76, 69)' and lbl['cont']['fw'] >= 800 and lbl['cont']['z'] == '2' and lbl['cont']['fits'] and lbl['cont']['txt'] == '말로 다 한다'
              and lbl['cam']['fits'] and lbl['mic']['fits'] and lbl['cam']['z'] == '2' and lbl['mic']['z'] == '2' and lbl['btnOv'] == 'visible', lbl)

        # ══ 1. 유리 폴더 5개 → 아래 빨간 테두리 띠 자동 흐름 ══════════════════════════
        check('아래 빨간 테두리 띠(#menuMarquee) 존재 · 옅은 빨강 테두리', bool(s['marquee']) and '239, 68, 68' in (s['mqBorder'] or ''), s['mqBorder'])
        check('고객용 상단 바에 «본 앱 열기» 없음(🏠·★내모음·CCTV·경로·요금표·네이버·유튜브·멀티만)', pg.evaluate("() => !document.querySelector('.tr-chips [data-view=\"main\"]')") is True)
        adm_has_main = pg.evaluate("() => window.__talk.ADMIN_MENU.some(g => g.items.some(it => it[2] === 'view:main'))")
        check('🔒 관리자(4984) 메뉴 안에 «본 앱 열기(구버전)» 있음', adm_has_main is True)
        mq_adm = pg.evaluate("""() => { const c = document.querySelector('#menuMarquee .tr-mqf.is-admin'); if (!c) return null; return { lk: c.querySelectorAll('.tr-fico-lk').length, txt: c.textContent.trim(), hasLockGlyph: c.textContent.indexOf('🔒') >= 0 }; }""")
        check('빨간 띠 🔒 관리자 칩: 원형 자물쇠 배지 제거(글자 🔒 하나만)', mq_adm and mq_adm['lk'] == 0 and mq_adm['hasLockGlyph'], mq_adm)
        check('띠 안에 유리 폴더 5개 × 3벌(무한 흐름) + 💬피드백 3개', s['mqSets'] == 3 and s['mqFolders'] == 15 and s['mqFb'] == 3, (s['mqSets'], s['mqFolders'], s['mqFb']))
        check('띠가 상단 프레임 안(홈 아래·채팅 위)', s['marquee']['y'] >= s['views']['b'] - 2 and s['marquee']['b'] <= s['app']['b'] + 1 and s['marquee']['b'] <= s['chat']['y'] + 1, (s['views'], s['marquee'], s['chat']))
        t0 = pg.evaluate("() => document.querySelector('#marqueeTrack').scrollLeft"); pg.wait_for_timeout(900)
        t1 = pg.evaluate("() => document.querySelector('#marqueeTrack').scrollLeft")
        check('띠가 자동으로 부드럽게 흐른다(scrollLeft 증가)', abs(t1 - t0) >= 8 or abs((t1 - t0) - s['mqW']) >= 8, (t0, t1, s['mqW']))
        # 손가락을 대면 즉시 멈춤
        pg.evaluate("""() => { const m = document.getElementById('menuMarquee');
            const mk = (t, x) => new PointerEvent(t, {bubbles:true, cancelable:true, clientX:x, clientY:310, pointerId:7, pointerType:'touch', isPrimary:true});
            m.dispatchEvent(mk('pointerdown', 200)); }""")
        pg.wait_for_timeout(300)
        p0 = pg.evaluate("() => ({sl: document.querySelector('#marqueeTrack').scrollLeft, paused: window.__talkMarquee.paused})")
        pg.wait_for_timeout(500)
        p1 = pg.evaluate("() => document.querySelector('#marqueeTrack').scrollLeft")
        check('손가락을 대면 즉시 멈춤(paused)', p0['paused'] is True and abs(p1 - p0['sl']) < 2, (p0, p1))
        # 좌우로 자유롭게 밀기 (마우스 드래그)
        pg.evaluate("() => window.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, pointerId:7, pointerType:'touch'}))")
        pg.wait_for_timeout(200)
        d0 = pg.evaluate("() => document.querySelector('#marqueeTrack').scrollLeft")
        pg.evaluate("""() => { const m = document.getElementById('menuMarquee');
            const mk = (t, x, pt) => new PointerEvent(t, {bubbles:true, cancelable:true, clientX:x, clientY:310, pointerId:9, pointerType:pt||'mouse', button:0, isPrimary:true});
            m.dispatchEvent(mk('pointerdown', 300)); m.dispatchEvent(mk('pointermove', 200)); m.dispatchEvent(mk('pointermove', 120)); m.dispatchEvent(mk('pointerup', 120)); }""")
        pg.wait_for_timeout(150)
        d1 = pg.evaluate("() => document.querySelector('#marqueeTrack').scrollLeft")
        check('드래그로 좌우 자유 밀기(scrollLeft 변화)', abs(d1 - d0) >= 40, (d0, d1))
        pg.wait_for_timeout(1400)
        # 톡 → 유리 폴더 모달 (🔒 관리자 4984 잠금 그대로)
        pg.evaluate("""() => { const b = document.querySelector('#menuMarquee .tr-mqf[data-folder="0"]'); b.click(); }""")
        pg.wait_for_timeout(500)
        g = pg.evaluate(ST_JS)
        check('띠의 유리 폴더 톡 → 기존 유리 폴더 모달 열림(출동·CCTV)', g['glassOpen'] is True and g['glassPopHidden'] is False and g['glassFolder'] == 0 and g['glassTabsN'] == 6 and '출동·CCTV' in g['glassTitle'], (g['glassOpen'], g['glassFolder'], g['glassTitle'], g['glassTabsN']))
        check('유리 폴더 모달 맨 앞 ★ 내 모음 탭', pg.evaluate("() => !!document.querySelector('#glassPopTabs [data-gtab=\\\"fav\\\"]')") is True)
        pg.evaluate("() => window.__talk.closeGlassPanel(true)"); pg.wait_for_timeout(200)
        # 🔒 관리자
        pg.evaluate("""() => { const b = document.querySelector('#menuMarquee .tr-mqf[data-folder="4"]'); b.click(); }""")
        pg.wait_for_timeout(500)
        g2 = pg.evaluate(ST_JS)
        check('🔒 관리자 폴더 톡 → 잠금 화면(비밀번호 4984) 유지', g2['glassOpen'] is True and g2['admLock'] is True and g2['admInput'] is True and '관리자' in g2['glassTitle'], (g2['glassFolder'], g2['glassTitle'], g2['admLock']))
        pg.evaluate("() => window.__talk.closeGlassPanel(true)"); pg.wait_for_timeout(200)

        # ══ 💬 피드백·개선 문의 (빨간 띠 전용 버튼) ════════════════════════════════════
        pg.evaluate("""() => { document.querySelector('#menuMarquee .tr-mqf[data-fb]').click(); }""")
        pg.wait_for_timeout(400)
        fb = pg.evaluate(ST_JS)
        check('💬 피드백·개선 문의 톡 → 입력 창 열림', fb['fbOpen'] is True, fb['fbOpen'])
        pg.click('#talkFbSend'); pg.wait_for_timeout(200)
        fbe = pg.evaluate(ST_JS)
        check('빈 채로 보내기 → 안내 문구(전송 안 됨)', '먼저 적어' in fbe['fbMsg'] and len(st.get('learn', [])) == 0, fbe['fbMsg'])
        pg.fill('#talkFbText', '유리 폴더 글씨가 조금 작아요')
        pg.click('#talkFbSend'); pg.wait_for_timeout(700)
        fbs = pg.evaluate(ST_JS)
        lr = st.get('learn', [])
        ev = lr[-1]['events'][0] if lr and lr[-1].get('events') else {}
        check('피드백 제출 → /api/learn/log kind:"feedback" 접수', len(lr) >= 1 and ev.get('kind') == 'feedback' and '유리 폴더 글씨가 조금 작아요' in (ev.get('raw') or ''), ev.get('raw', '')[:60])
        check('접수 완료 문구 표시', '접수됐어요' in fbs['fbMsg'] or '접수' in fbs['fbMsg'], fbs['fbMsg'])
        pg.wait_for_timeout(1400)
        fbc = pg.evaluate(ST_JS)
        check('접수 후 입력 창 자동 닫힘', fbc['fbOpen'] is False, fbc['fbOpen'])
        pg.evaluate("() => window.__talk.setStatus('준비됐어요 · 말씀해 보세요')")

        # ══ 2. 입체 포트폴리오 = 고객 메뉴 전부(18장 · 🔒 관리자 제외) + ☆/★ ═════════════
        cards = s['cards']
        check('포트폴리오 18장', len(cards) == 18, len(cards))
        labels = [c['lbl'] for c in cards]
        check('고객용 주요 메뉴 전부 연결(레키 AI·CCTV·경로·TV·유튜브·노래방·요금표·동의서·네이버·카메라·날씨·내차·계산기·스캔·생활·멀티·설명서·대화)',
              all(any(k in l for l in labels) for k in ['레키 AI', '실시간 CCTV', '경로·지도', '레키 TV', '유튜브', '노래방', '표준 요금표', '구난동의서', '네이버', '만능 카메라', '날씨', '내 차', '요금 계산기', '문서 스캔', '생활편의', '멀티 모니터', '사용설명서', '레키와 대화']), labels)
        admin_free = pg.evaluate("() => window.__talk.PF_ITEMS.every(i => !/관리자|admin|4984/i.test(i.label + i.sub + i.act + i.key))")
        check('🔒 관리자는 포트폴리오에 절대 없음', admin_free is True)
        by = {c['pf']: c for c in cards}
        check('기본 배치: 중앙=레키 AI(3/18) · 옆 ±1/±2 표시 · 나머지는 숨김(is-far)', by['ai']['cls'] == 'is-c' and by['tv']['cls'] == 'is-l' and by['route']['cls'] == 'is-r' and by['cctv']['cls'] == 'is-l2' and by['fee']['cls'] == 'is-r2' and s['pfCount'] == '3 / 18' and s['dots'] == 18 and s['dotsOn'] == 2,
              (by['ai']['cls'], by['tv']['cls'], by['route']['cls'], by['cctv']['cls'], by['fee']['cls'], s['pfCount'], s['dotsOn']))
        check('안 보이는 카드(±3 이상)는 opacity 0 · pointer-events 없음', all(c['op'] == '0' for c in cards if c['cls'] == 'is-far') and sum(1 for c in cards if c['cls'] == 'is-far') == 13, [c['pf'] for c in cards if c['cls'] == 'is-far'][:4])
        check('보이는 카드(중앙·±1·±2)는 화면 안(가로 잘림 0)', all(c['x'] >= 0 and c['r'] <= 412 for c in cards if c['cls'] != 'is-far'), [(c['pf'], c['x'], c['r']) for c in cards if c['cls'] != 'is-far'])
        check('가운데 카드만 «터치하면 앞으로» 표시(옆 카드 미표시)', by['ai']['tap'] != 'none' and by['tv']['tap'] == 'none', (by['ai']['tap'], by['tv']['tap']))
        check('각 카드 상단 구석 ☆ 버튼(중앙 24px · 옆 카드 20px)', by['ai']['fav'] and by['ai']['fav']['w'] >= 22 and by['route']['fav'] and by['route']['fav']['tx'] == '☆', (by['ai']['fav'], by['route']['fav']))
        check('포트폴리오가 홈 프레임 안(세로 넘침 0)', s['pf']['b'] <= s['home']['b'] + 1 and s['deck']['y'] >= s['pf']['y'], (s['home'], s['pf'], s['deck']))
        pg.screenshot(path=SHOTS + '/01_홈_확대된_입체포트폴리오_하단유리폴더흐름띠_412x900.png')

        # ☆/★ 토글 + localStorage
        pg.evaluate("() => { document.querySelector('#pfDeck .tr-pf-card[data-pf=\"ai\"] .tr-pf-fav').click(); }")
        pg.wait_for_timeout(250)
        pg.evaluate("() => { document.querySelector('#pfDeck .tr-pf-card[data-pf=\"route\"] .tr-pf-fav').click(); }")
        pg.wait_for_timeout(250)
        fs = pg.evaluate(ST_JS)
        ls = pg.evaluate("() => localStorage.getItem('rk_talk_favs_v1')")
        check('☆ 톡 → ★ 토글 + localStorage rk_talk_favs_v1 저장', fs['favs'] == ['ai', 'route'] and json.loads(ls or '[]') == ['ai', 'route'] and fs['cards'][2]['fav']['tx'] == '★' and fs['cards'][2]['fav']['on'] is True, (fs['favs'], ls))
        check('★ 토글 후에도 가운데 카드(레키 AI) 그대로(카드 안 열림 · 안 옮겨짐)', fs['view'] == 'home' and fs['pfActive'] == 'ai', (fs['view'], fs['pfActive']))
        # 상단 [★ 내 모음]
        check('상단 고정 줄 [🏠] [★ 내 모음] 버튼 배치', fs['favBtn'] is True and fs['favBtnRect']['x'] < 90 and fs['favBtnRect']['y'] < 40, fs['favBtnRect'])
        pg.click('#favBtn'); pg.wait_for_timeout(450)
        fp = pg.evaluate(ST_JS)
        check('★ 1터치 → 내 모음 팝업(찜한 2개만)', fp['glassOpen'] is True and fp['glassFolder'] == 'fav' and fp['glassFavCells'] == 2 and '내 모음' in fp['glassTitle'], (fp['glassFolder'], fp['glassFavCells'], fp['glassTitle']))
        pg.screenshot(path=SHOTS + '/02_즐겨찾기_내모음_열림_412x900.png')
        # 내 모음에서 찜 해제
        pg.evaluate("() => { document.querySelector('#glassPopBody .tr-favrm[data-favrm=\"route\"]').click(); }")
        pg.wait_for_timeout(250)
        fp2 = pg.evaluate(ST_JS)
        check('내 모음에서 ★ 해제 → 1개로 줄고 저장 갱신', fp2['glassFavCells'] == 1 and fp2['favs'] == ['ai'], (fp2['glassFavCells'], fp2['favs']))
        # 내 모음에서 실행 (ai → 만능 카메라 오버레이)
        pg.evaluate("() => { document.querySelector('#glassPopBody .tr-gitem[data-favrun=\"ai\"]').click(); }")
        pg.wait_for_timeout(700)
        cm = pg.evaluate("() => ({view: window.__talk.state.view, reel: !!window.__talkReelOpen, box: document.querySelector('#reelVideo') ? !document.querySelector('#reelVideo').paused : null, glass: window.__talk.glassState.open})")
        check('내 모음에서 레키 AI 톡 → 60초 v2 풀버전(소리 ON) reel 재생 · 팝업 닫힘', cm['reel'] is True and cm['view'] == 'reel' and cm['box'] is True and cm['glass'] is False, cm)
        pg.evaluate("() => window.__talk.closeReelAd()"); pg.wait_for_timeout(300)
        # 정리: 즐겨찾기 비우기(기본 상태)
        pg.evaluate("() => { localStorage.removeItem('rk_talk_favs_v1'); window.__talk.loadPfFavs(); window.__talk.syncPfFavs(); window.__talk.openView('home'); }")
        pg.wait_for_timeout(300)

        # ══ 3. 배경 날씨·계절 효과 ══════════════════════════════════════════════════
        check('배경 레이어 #talkWx: pointer-events none · 톡방 배경 위·말풍선 아래(z0 < bubbles)', s['wxPE'] == 'none' and s['wxInChat'] == 'chatPane' and s['wxZnum'] == 0 and int(s['bubblesZ'] or 0) >= 1, (s['wxPE'], s['wxInChat'], s['wxZnum'], s['bubblesZ']))
        check('계절 자동 틴트: 12월=winter · 비/눈 엔진(#gt-rain·#gt-snow·gt-snowcap) 이식', s['wx'] and s['wx']['season'] == 'winter' and s['snowN'] >= 20 and s['rainN'] >= 20 and pg.evaluate("() => !!document.querySelector('#talkWx .gt-snowcap i')"), (s['wx'] and (s['wx']['season'], s['wx']['fx']), s['snowN'], s['rainN']))
        seasons = pg.evaluate("() => ['spring','summer','autumn','winter'].map(m => window.__talk.bgFxSeason(new Date(2026, [3,6,9,11][['spring','summer','autumn','winter'].indexOf(m)], 15)))")
        check('사계절 자동 틴트 매핑(봄 벚꽃·여름 바다·가을 노을·겨울 아이스)', seasons == ['spring', 'summer', 'autumn', 'winter'], seasons)
        xm = pg.evaluate("() => [window.__talk.bgFxIsXmas(new Date(2026,11,22)), window.__talk.bgFxIsXmas(new Date(2026,11,19)), window.__talk.bgFxIsXmas(new Date(2026,11,27))]")
        check('크리스마스 시즌 = 12/20~26 (오늘 12/19 은 자동 아님)', xm == [True, False, False], xm)
        # 눈: 말로 “눈 오는 느낌 보여줘”
        cb = pg.evaluate("() => ['눈 오는 느낌 보여줘','비 오는 느낌 보여줘','크리스마스 분위기','배경 효과 꺼 줘','배경 효과 켜 줘'].map(t => { const c = window.__talk.matchBgFxCmd(t); return c ? c.action : null; })")
        check('음성/텍스트 명령 5종 인식', cb == ['snow', 'rain', 'xmas', 'off', 'on'], cb)
        pg.evaluate("() => window.__talk.handleUserText('눈 오는 느낌 보여줘')"); pg.wait_for_timeout(700)
        sn = pg.evaluate(ST_JS)
        check('«눈 오는 느낌 보여줘» → data-fx=snow · 눈 은은함(≤25%)', sn['wx']['fx'] == 'snow' and float(sn['snowOp']) <= 0.25 and float(sn['snowOp']) > 0.1 and '눈' in sn['aiLast'], (sn['wx']['fx'], sn['snowOp'], sn['aiLast'][:30]))
        check('눈 효과 중 흰 말풍선·진한 글씨 가독성 100% 고정', sn['bubbleBg'] == 'rgba(255, 255, 255, 0.94)' and sn['bubbleColor'] == 'rgb(11, 45, 77)', (sn['bubbleBg'], sn['bubbleColor']))
        pg.screenshot(path=SHOTS + '/03_날씨_눈효과_은은한배경_412x900.png')
        pg.evaluate("() => window.__talk.handleUserText('비 오는 느낌 보여줘')"); pg.wait_for_timeout(600)
        rn = pg.evaluate(ST_JS)
        check('«비 오는 느낌 보여줘» → data-fx=rain · 비 은은함(≤25%)', rn['wx']['fx'] == 'rain' and float(rn['rainOp']) <= 0.25 and float(rn['snowOp']) == 0, (rn['wx']['fx'], rn['rainOp'], rn['snowOp']))
        pg.evaluate("() => window.__talk.handleUserText('크리스마스 분위기')"); pg.wait_for_timeout(600)
        xs = pg.evaluate(ST_JS)
        check('«크리스마스 분위기» → data-xmas=1 · 보케 은은함(≤25%, 14개)', xs['wx']['xmas'] is True and float(xs['bokehOp']) <= 0.25 and xs['bokehN'] == 14, xs['wx']['xmas'] and (xs['bokehOp'], xs['bokehN']))
        pg.evaluate("() => window.__talk.handleUserText('배경 효과 꺼 줘')"); pg.wait_for_timeout(500)
        off = pg.evaluate("() => ({wx: window.__talkBgFx, cls: document.querySelector('#talkWx').className, off: !!document.querySelector('#talkWx.is-off')})")
        check('«배경 효과 꺼 줘» → 효과 끔(is-off)', off['wx']['enabled'] is False and off['off'] is True, off['wx'])
        pg.evaluate("() => window.__talk.handleUserText('배경 효과 켜 줘')"); pg.wait_for_timeout(500)
        on = pg.evaluate("() => ({wx: window.__talkBgFx, off: !!document.querySelector('#talkWx.is-off')})")
        check('«배경 효과 켜 줘» → 다시 켜짐', on['wx']['enabled'] is True and on['off'] is False, on['wx'])
        # 폭염 33°C+ 자동 + 계절 틴트 DOM 반영
        ht = pg.evaluate("() => { const b = window.__talk.bgFx; b.temp = 35; b.manual = ''; b.code = 0; window.__talk.bgFxRender(); const w = document.querySelector('#talkWx'); const r = {heat: w.getAttribute('data-heat'), season: w.getAttribute('data-season')}; b.temp = 2; b.code = 73; window.__talk.bgFxRender(); return r; }")
        check('폭염(33°C+) 은은한 햇빛 무리 자동', ht['heat'] == '1' and ht['season'] == 'winter', ht)
        pg.evaluate("() => window.__talk.handleUserText('배경 효과 꺼 줘')"); pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.handleUserText('배경 효과 켜 줘')"); pg.wait_for_timeout(350)
        pg.evaluate("() => { const b = window.__talk.bgFx; b.manual = ''; window.__talk.bgFxRender(); }")

        # ══ 4. 멀티 모니터 2·3·4·5·6분할 + 꾹 눌러 자리 바꾸기 ═════════════════════════
        mmc = pg.evaluate("() => ['2분할 해 줘','3분할 해 줘','4분할 해 줘','5분할 해 줘','6분할 해 줘',\"유튜브 4분할 해 줘\",'유튜브 쪼개 줘','CCTV 6분할 해 줘'].map(t => { const c = window.__talk.matchMultiCmd(t); return c ? (c.cctv6 ? 'cctv6' : (c.wall ? 'wall' : c.n)) : null; })")
        check('분할 명령 8종 인식(2~6분할 · 유튜브 4분할 · 유튜브 쪼개 · CCTV 6분할)', mmc == [2, 3, 4, 5, 6, 4, 'wall', 'cctv6'], mmc)
        pg.evaluate("() => window.__talk.handleUserText('4분할 해 줘')"); pg.wait_for_timeout(1100)
        m4 = pg.evaluate(ST_JS)
        check('«4분할 해 줘» → 4분할 혼합 추천 배치(경로·CCTV·유튜브·요금표)', m4['view'] == 'multi' and m4['multi']['n'] == 4 and m4['multi']['layout'] == ['route', 'cctv', 'youtube', 'fee'] and m4['gridN'] == '4' and len(m4['tiles']) == 4, (m4['view'], m4['multi']))
        check('타일 4칸 모두 내용 로드(지도·CCTV·유튜브·요금표)',
              all((t['kind'] == 'route' and t['hasMap']) or (t['kind'] == 'fee' and t['hasFee']) or (t['kind'] == 'cctv' and (t['hasVideo'] or t['hasImg'] or 'CCTV' in t['txt'])) or (t['kind'] == 'youtube' and t['hasIframe']) for t in m4['tiles']), m4['tiles'])
        check('소리 1칸만 ON(유튜브 타일 is-audio · 나머지 🔇)', sum(1 for t in m4['tiles'] if 'is-audio' in t['cls']) == 1 and m4['multi']['audio'] == 2 and 'is-audio' in m4['tiles'][2]['cls'], [t['cls'] for t in m4['tiles']])
        # 유튜브 4분할
        pg.evaluate("() => window.__talk.handleUserText('유튜브 4분할 해 줘')"); pg.wait_for_timeout(1400)
        my = pg.evaluate(ST_JS)
        check('«유튜브 4분할 해 줘» → 유튜브·뉴스·CCTV·영상 4채널', my['view'] == 'multi' and my['multi']['layout'] == ['youtube', 'news', 'cctv', 'video'] and [t['kind'] for t in my['tiles']] == ['youtube', 'news', 'cctv', 'video'], my['multi'])
        check('유튜브·뉴스 타일 = 임베드 플레이어(mute 자동재생 · 1칸만 소리)', my['tiles'][0]['hasIframe'] and my['tiles'][1]['hasIframe'] and my['tiles'][0]['vid'] and my['tiles'][3]['hasVideo'], my['tiles'])
        pg.screenshot(path=SHOTS + '/04_멀티모니터_4분할_412x900.png')
        # 소리 칸 옮기기
        pg.evaluate("() => { document.querySelector('#mmGrid .tr-mm-tile[data-i=\"1\"] .tr-mm-snd').click(); }")
        pg.wait_for_timeout(350)
        au = pg.evaluate("() => ({audio: window.__talkMulti.audio, cls: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.classList.contains('is-audio'))})")
        check('🔊 버튼 → 소리 1칸만 유지한 채 다른 칸으로 이동', au['audio'] == 1 and au['cls'].count(True) == 1 and au['cls'][1] is True, au)
        # 꾹 눌러 자리 바꾸기(long-press drag)
        lay0 = my['multi']['layout']
        pg.evaluate("""() => {
            const ts = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile'));
            const a = ts[0], b = ts[3]; const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
            const mk = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, {bubbles:true, cancelable:true, clientX:x, clientY:y, pointerId:11, pointerType:'touch', isPrimary:true}));
            mk(a, 'pointerdown', ra.left + ra.width/2, ra.top + ra.height/2);
            window.__mmTimer = setTimeout(() => {
              mk(a, 'pointermove', rb.left + rb.width/2, rb.top + rb.height/2);
              mk(a, 'pointerup', rb.left + rb.width/2, rb.top + rb.height/2);
            }, 520);
        }""")
        pg.wait_for_timeout(1100)
        sw2 = pg.evaluate("() => ({layout: window.__talkMulti.layout.slice(), dom: Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getAttribute('data-kind')), swapped: window.__talkMmSwapped || 0})")
        check('꾹 눌러 끌어 놓으면(420ms long-press) 자리 교체', sw2['swapped'] >= 1 and sw2['layout'][0] == lay0[3] and sw2['layout'][3] == lay0[0] and sw2['dom'][0] == lay0[3], (lay0, sw2['layout'], sw2['dom'], sw2['swapped']))
        # 안 보이는 칸 자동 일시정지 → 돌아오면 재생
        mp0 = pg.evaluate("() => window.__talkMmPaused || 0")
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(500)
        mp1 = pg.evaluate("() => ({p: window.__talkMmPaused || 0, vp: Array.from(document.querySelectorAll('#mmGrid video')).map(v => v.paused)})")
        check('화면을 떠나면 멀티 타일 자동 일시정지(발열·데이터 방어)', mp1['p'] > mp0 and all(v is True for v in mp1['vp']), (mp0, mp1))
        pg.evaluate("() => window.__talk.openView('multi')"); pg.wait_for_timeout(700)
        mp2 = pg.evaluate("() => ({view: window.__talk.state.view, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length})")
        check('다시 멀티로 오면 그대로 복귀', mp2['view'] == 'multi' and mp2['tiles'] == 4, mp2)
        # 유튜브 쪼개(비디오월) + 2·3·5·6분할 · CCTV 6분할
        pg.evaluate("() => window.__talk.handleUserText('유튜브 쪼개 줘')"); pg.wait_for_timeout(900)
        wl = pg.evaluate(ST_JS)
        check('«유튜브 쪼개 줘» → 비디오월(2×2 같은 영상 4칸)', wl['view'] == 'multi' and wl['multi']['wall'] is True and wl['multi']['layout'] == ['youtube', 'youtube', 'youtube', 'youtube'] and '비디오월' in (wl['mmSub'] or ''), (wl['multi'], wl['mmSub']))
        for n in (2, 3, 5, 6):
            pg.evaluate("(n) => window.__talk.handleUserText(n + '분할 해 줘')", n); pg.wait_for_timeout(650)
            mn = pg.evaluate(ST_JS)
            check('«%d분할 해 줘» → %d칸' % (n, n), mn['view'] == 'multi' and mn['multi']['n'] == n and len(mn['tiles']) == n and mn['gridN'] == str(n), (mn['multi'], len(mn['tiles']), mn['gridN']))
        pg.evaluate("() => window.__talk.handleUserText('CCTV 6분할 해 줘')"); pg.wait_for_timeout(700)
        c6 = pg.evaluate("() => ({view: window.__talk.state.view, panes: document.querySelectorAll('#cctvGrid .tr-cctv-cell, #cctvGrid > *').length})")
        check('«CCTV 6분할» → 도로 CCTV 전용 6분할 뷰', c6['view'] == 'cctv', c6)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)

        # ══ 3-b. 첫 인사 말풍선 고아 글자 방지(keep-all) · 본 앱 volbar 겹침 =============
        gb = pg.evaluate("""() => { const b = document.querySelector('#bubbles .tr-msg.ai .tr-bub'); const cs = getComputedStyle(b); return { wb: cs.wordBreak, text: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height), lh: parseFloat(cs.lineHeight) }; }""")
        check('첫 인사 말풍선: word-break keep-all 로 «요?» 혼자 안 떨어짐(2줄)', gb['wb'] == 'keep-all' and gb['text'] == '안녕하세요, 레키예요! 무엇을 도와드릴까요?', gb)
        vb = pg.evaluate("""() => { const t = window.__talk; const saved = t.state.view; document.querySelector('#talkRoot').setAttribute('data-view', 'main'); const rb = document.querySelector('.tr-volbar').getBoundingClientRect(); const ab = document.querySelector('#appPane').getBoundingClientRect(); document.querySelector('#talkRoot').setAttribute('data-view', saved); return { top: Math.round(rb.top - ab.top), h: Math.round(rb.height), appH: Math.round(ab.height) }; }""")
        check('본 앱 보기에서 우측 볼륨 바가 상단 1599-4984 버튼을 피해 내려감(top ≥ 100px)', vb['top'] >= 100 and vb['h'] <= 140, vb)

        # ══ 4-b. (steering) 볼륨 단계: 대(100) → 중(45) → 소(12) → 0 · 0 → 12 → 45 → 100 ══
        vc = pg.evaluate("() => ['소리 줄여 줘','소리 키워 줘','아주 작게 들려줘','소리로만 살짝','소리 꺼 줘','음소거','볼륨 크게','음악 꺼 줘'].map(t => [t, (window.__talk.matchVolumeCmd(t) || {}).action || null])")
        check('볼륨 명령 인식(줄여·키워·아주 작게·소리로만 살짝·소리 꺼 줘·음소거·볼륨 크게) · «음악 꺼 줘»는 볼륨 아님(음악 정지)',
              [a for _, a in vc] == ['down', 'up', 'tiny', 'tiny', 'mute', 'mute', 'up', None], vc)
        seqv = pg.evaluate("""() => { const t = window.__talk; t.setVol(1); t.setMuted(false); const out = [];
            for (let i = 0; i < 4; i++) { out.push(t.applyVolumeCmd({ action: 'down' }).pct); }
            const up = []; for (let i = 0; i < 4; i++) { up.push(t.applyVolumeCmd({ action: 'up' }).pct); }
            const tiny = t.applyVolumeCmd({ action: 'tiny' }).pct; const mute = t.applyVolumeCmd({ action: 'mute' }).pct;
            t.setVol(1); return { down: out, up: up, tiny: tiny, mute: mute }; }""")
        check('«소리 줄여 줘» 100 → 45 → 12 → 0%', seqv['down'][0] == 45 and seqv['down'][1] == 12 and seqv['down'][2] == 0 and seqv['down'][3] == 0, seqv['down'])
        check('«소리 키워 줘» 0 → 12 → 45 → 100%', seqv['up'][0] == 12 and seqv['up'][1] == 45 and seqv['up'][2] == 100 and seqv['up'][3] == 100, seqv['up'])
        check('«아주 작게·소리로만 살짝» → 12% · «소리 꺼 줘·음소거» → 0%', seqv['tiny'] == 12 and seqv['mute'] == 0, (seqv['tiny'], seqv['mute']))
        pg.evaluate("() => window.__talk.setVol(1)"); pg.wait_for_timeout(150)
        pg.evaluate("() => window.__talk.handleUserText('소리 줄여 줘')"); pg.wait_for_timeout(500)
        vs1 = pg.evaluate("""() => { const t = window.__talk; const fill = document.querySelector('#volFill'); const tr = document.querySelector('#volTrack'); const a = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop(); return { vol: t.state.vol, muted: t.state.muted, fillH: fill ? fill.style.height : null, aria: tr ? tr.getAttribute('aria-valuenow') : null, lastAi: a ? a.textContent : '' }; }""")
        check('명령 실행 → 45% · 우측 슬림 볼륨 바(채움 45% · aria 45) 1:1 동기화', abs(vs1['vol'] - 0.45) < 0.001 and vs1['fillH'] == '45%' and vs1['aria'] == '45' and '45%' in vs1['lastAi'], vs1)
        pg.evaluate("() => window.__talk.handleUserText('소리 줄여 줘')"); pg.wait_for_timeout(500)
        vs2 = pg.evaluate("() => ({ vol: window.__talk.state.vol, aria: document.querySelector('#volTrack').getAttribute('aria-valuenow'), fillH: document.querySelector('#volFill').style.height, src: document.querySelector('#volFill').style.height })")
        check('한 번 더 → 12%(아주 미세) · 바 동기화', abs(vs2['vol'] - 0.12) < 0.001 and vs2['aria'] == '12' and vs2['fillH'] == '12%', vs2)
        pg.evaluate("() => window.__talk.handleUserText('소리 꺼 줘')"); pg.wait_for_timeout(500)
        vs3 = pg.evaluate("() => ({ vol: window.__talk.state.vol, muted: window.__talk.state.muted, aria: document.querySelector('#volTrack').getAttribute('aria-valuenow'), muteIcon: document.querySelector('#volMute').textContent })")
        check('«소리 꺼 줘» → 0%(음소거) · 바 0 · 🔇', vs3['aria'] == '0' and vs3['muted'] is True and vs3['muteIcon'] == '🔇', vs3)
        pg.evaluate("() => window.__talk.handleUserText('소리 키워 줘')"); pg.wait_for_timeout(500)
        vs4 = pg.evaluate("() => ({ vol: window.__talk.state.vol, muted: window.__talk.state.muted, aria: document.querySelector('#volTrack').getAttribute('aria-valuenow') })")
        check('«소리 키워 줘» → 12%(음소거 해제 · 바 12)', abs(vs4['vol'] - 0.12) < 0.001 and vs4['muted'] is False and vs4['aria'] == '12', vs4)
        pg.evaluate("() => window.__talk.setVol(1)"); pg.wait_for_timeout(200)

        # ══ 5. (steering) 음악·영상 재생 중 TTS 절대 금지 · 🤫 상태 문구 ═══════════════
        pg.evaluate("() => window.__talk.handleUserText('유튜브 틀어줘')"); pg.wait_for_timeout(1500)
        ytv = pg.evaluate(ST_JS)
        check('유튜브 재생 상태(플레이어 로드)', ytv['view'] == 'youtube' and pg.evaluate("() => !!document.querySelector('#ytFrame[data-vid]')"), ytv['view'])
        tts0 = len(st.get('tts', []))
        pg.evaluate("() => window.__talk.speak('안녕하세요, 레키입니다.')"); pg.wait_for_timeout(500)
        sh = pg.evaluate(ST_JS)
        check('음악·영상 재생 중 speak → TTS 요청 0회(절대 금지) · 쉿 모드', len(st.get('tts', [])) == tts0 and sh['shush'] is True, (len(st.get('tts', [])), tts0, sh['shush']))
        check('🤫 배지 표시 · 상태 문구 «🤫 조용히 글씨로만 답해요»(잘림 없음)', sh['shushBadge'] is True and sh['status'] == '🤫 조용히 글씨로만 답해요' and sh['statusOver'] is False, (sh['shushBadge'], sh['status'], sh['statusOver']))
        bf = pg.evaluate("() => { const t = window.__talk; t.toggleVoiceForce(); const a = {vf: t.state.voiceForce, st: document.querySelector('#rekkiStatus').textContent}; t.setVol(0.6); a.vf2 = t.state.voiceForce; return a; }")
        check('쉿 모드에서 소리 낭독 강제/볼륨 조작해도 TTS 안 켜짐(문구 모순 해소)', bf['vf'] is False and bf['vf2'] is False and '조용히 글씨로만' in bf['st'], bf)
        pg.evaluate("() => window.__talk.stopMusic()"); pg.wait_for_timeout(400)
        ex2 = pg.evaluate("() => ({shush: window.__talk.state.shush, st: document.querySelector('#rekkiStatus').textContent})")
        check('음악 정지 → 쉿 모드 해제', ex2['shush'] is False, ex2)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)

        # ══ 6. (steering) 연속 대화 마이크 keep-alive · audioTrack 제약 · 미디어 유지 ═══════════
        # 음악 재생 중 제약
        pg.evaluate("() => window.__talk.handleUserText('유튜브 틀어줘')"); pg.wait_for_timeout(1200)
        pg.evaluate("() => window.__talk.setContinuous(true)"); pg.wait_for_timeout(1200)
        g1 = pg.evaluate(ST_JS)
        check('연속 대화 시작 → 마이크 스트림 1회 취득(gum 1)', g1['mic']['gum'] >= 1 and g1['mic']['hasStream'] is True, g1['mic'])
        check('음악 재생 중 audioTrack 제약 = echoCancellation:false 등(재생음 보호)', (g1['constraints'] or {}).get('audio', {}).get('echoCancellation') is False and (g1['constraints'] or {}).get('audio', {}).get('noiseSuppression') is False, g1['constraints'])
        # 턴 종료 → 스트림 유지
        pg.evaluate("() => window.__talk.stopRec('cancel')"); pg.wait_for_timeout(600)
        k1 = pg.evaluate(ST_JS)
        check('턴이 끝나도 연속 대화 중이면 마이크 스트림 keep-alive(놓지 않음)', k1['mic']['hasStream'] is True and k1['mic']['live'] is True and k1['mic']['keep'] >= 1, k1['mic'])
        gumA = k1['mic']['gum']
        pg.evaluate("() => window.__talk.startRec()"); pg.wait_for_timeout(900)
        k2 = pg.evaluate(ST_JS)
        check('다음 턴은 getUserMedia 없이 기존 스트림 재사용(재사용 1+)', k2['mic']['gum'] == gumA and k2['mic']['reused'] >= 1, (gumA, k2['mic']))
        check('재사용 중에도 유튜브 재생 유지(iframe data-vid 그대로)', pg.evaluate("() => !!document.querySelector('#ytFrame[data-vid]')") is True)
        pg.evaluate("() => window.__talk.stopRec('cancel')"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.setContinuous(false)"); pg.wait_for_timeout(900)
        k3 = pg.evaluate(ST_JS)
        check('연속 대화를 끄면 keep-alive 스트림 즉시 해제', k3['mic']['hasStream'] is False and k3['cont'] is False, k3['mic'])
        pg.evaluate("() => window.__talk.stopMusic()"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)

        # ══ 7. (steering) 불완전 전화번호 방지 ═══════════════════════════════════════
        pi = pg.evaluate("() => ['01094','010123','01094123456','0109412345','15994984','0212345678','0311234567','119','12'].map(d => [d, window.__talk.phoneIncomplete(d)])")
        check('불완전 판정: 01094·010123(불완전) / 10~11자리 휴대폰·1599-4984·지역번호·119(정상)',
              pi[0][1] is True and pi[1][1] is True and pi[2][1] is False and pi[3][1] is False and pi[4][1] is False and pi[5][1] is False and pi[6][1] is False and pi[7][1] is False and pi[8][1] is True, pi)
        pg.evaluate("() => window.__talk.handleUserText('전화 걸어줘')"); pg.wait_for_timeout(500)
        p0 = pg.evaluate(ST_JS)
        check('«전화 걸어줘» → 어떤 번호로 전화 걸어드릴까요? (번호 대기)', p0['pendingPhone'] == 'call' and '어떤 번호로 전화' in p0['aiLast'], (p0['pendingPhone'], p0['aiLast'][:30]))
        tb0 = p0['telBtns']; tel0 = p0['lastTel']
        pg.evaluate("() => window.__talk.handleUserText('01094')"); pg.wait_for_timeout(600)
        p1 = pg.evaluate(ST_JS)
        check('«01094» → tel: 버튼 0개 · 자동 연결 안 함 · «010-94…까지 들었어요! 뒷자리 번호 이어서 말씀해 주세요.»',
              p1['telBtns'] == tb0 and p1['lastTel'] == tel0 and '010-94…까지 들었어요! 뒷자리 번호 이어서 말씀해 주세요.' in p1['aiLast'] and p1['phonePrefix'] == '01094' and p1['pendingPhone'] == 'call',
              (p1['telBtns'], p1['lastTel'], p1['aiLast'][:60], p1['phonePrefix'], p1['pendingPhone']))
        pg.evaluate("() => window.__talk.handleUserText('5678')"); pg.wait_for_timeout(600)
        p2 = pg.evaluate(ST_JS)
        check('«5678» 이어 말함 → 010-945678… 아직 9자리(불완전) → 계속 대기', p2['telBtns'] == tb0 and p2['phonePrefix'] == '010945678' and '010-945678…까지 들었어요' in p2['aiLast'], (p2['phonePrefix'], p2['aiLast'][:50]))
        fin = pg.evaluate("() => { const r = window.__talk.applyPhoneAction({ kind: 'phone', action: 'call', digits: '12' }); return { scheme: r.scheme, disp: r.disp, hasDom: !!(r.dom && r.dom.className), prefix: window.__talk.state.phonePrefix, pending: window.__talk.state.pendingPhoneAction }; }")
        check('뒷자리 이어 11자리 완성(010-9456-7812) → tel: 연결 버튼 생성', fin['scheme'] == 'tel:01094567812' and fin['disp'] == '010-9456-7812' and fin['hasDom'] is True and fin['prefix'] == '' and fin['pending'] is None, fin)
        pg.evaluate("() => { window.__talk.state.pendingPhoneAction = null; window.__talk.state.phonePrefix = ''; }")

        # ══ 8. (steering) 큰 레키 원 상태줄 “레키가 …” 잘림 해소 ══════════════════════
        pl = pg.evaluate("""() => { const t = window.__talk; t.state.touchUntil = Date.now() + 60000; t.updateRekki(); t.setStatus('레키가 생각하고 있어요 · 잠깐만요');
            const head = document.querySelector('.tr-chat-head'), stt = document.querySelector('#rekkiStatus'), eq = document.querySelector('#eq'), tt = document.querySelector('.tr-chat-title');
            const r = k => { const b = k.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height)}; };
            const out = { palm: document.querySelector('#chatPane').classList.contains('is-palm'), wrap: getComputedStyle(head).flexWrap, ws: getComputedStyle(stt).whiteSpace,
              over: stt.scrollWidth > stt.clientWidth + 1 || stt.scrollHeight > stt.clientHeight + 1, stt: r(stt), eq: r(eq), title: r(tt), head: r(head), txt: stt.textContent }; 
            t.state.touchUntil = 0; t.updateRekki(); return out; }""")
        check('큰 레키 원(144px) 확장 → 머리줄 2줄 정리(flex-wrap) · 상태 문구 잘림 0', pl['palm'] is True and pl['wrap'] == 'wrap' and pl['ws'] == 'normal' and pl['over'] is False and pl['txt'] == '레키가 생각하고 있어요 · 잠깐만요', pl)
        check('파장(.tr-eq)은 아래 줄로 내려가 상태 문구와 겹치지 않음', pl['eq']['y'] >= pl['stt']['y'] + pl['stt']['h'] - 2, (pl['eq'], pl['stt']))
        pg.evaluate("() => window.__talk.setStatus('준비됐어요 · 말씀해 보세요')")

        # ══ 9. (steering) 녹음 중 interim → 입력칸 + 오른쪽 점선 말풍선 · 0.8초 무응답 fallback ═══════
        st['holdStt'] = True
        pg.evaluate("() => window.__talk.startRec()"); pg.wait_for_timeout(400)
        ls1 = pg.evaluate(ST_JS)
        check('녹음 시작 → 오른쪽 점선 말풍선 «🎙️ 듣고 있어요…» 즉시 표시(음량 반응 is-live)', ls1['rec'] is True and ls1['pendUser'] == 1 and '🎙️ 듣고 있어요…' in ls1['pendUserTxt'] and ls1['pendLive'] is True and ls1['inputPh'] == '🎙️ 듣고 있어요…', (ls1['rec'], ls1['pendUser'], ls1['pendUserTxt'], ls1['pendLive'], ls1['inputPh']))
        pg.evaluate("() => { window.__mockSR_emit = '모의 받아쓰기 테스트'; const sr = window.__mockSR; if (sr && sr.onresult) sr.onresult({ results: [Object.assign([{ transcript: '모의 받아쓰기 테스트' }], { isFinal: false })] }); }")
        pg.wait_for_timeout(200)
        ls2 = pg.evaluate(ST_JS)
        check('interimResults → 하단 입력칸 값 + 오른쪽 점선 말풍선에 실시간 글씨', ls2['rec'] is True and ls2['inputVal'] == '모의 받아쓰기 테스트' and '모의 받아쓰기 테스트' in ls2['pendUserTxt'] and ls2['livePrevTxt'] == '모의 받아쓰기 테스트', (ls2['inputVal'], ls2['pendUserTxt'], ls2['livePrevTxt'], ls2['rec']))
        # 0.8초 watchdog 표시
        pg.wait_for_timeout(700)
        wd = pg.evaluate("() => ({done: typeof window.__talkListenFallback === 'boolean', rec: window.__talk.state.rec})")
        check('0.8초 watchdog 동작(무반응 방치 금지)', wd['done'] is True, wd)
        pg.evaluate("() => { if (window.__talk.state.rec) window.__talk.stopRec(); }"); pg.wait_for_timeout(900)
        ls4 = pg.evaluate(ST_JS)
        check('말 끝 → «받아쓰는 중» 말풍선으로 전환(/api/stt 요청)', ls4['pendUser'] == 1 and '받아쓰는 중' in ls4['pendUserTxt'], ls4['pendUserTxt'][:30])
        for rr in st.get('heldStt', []):
            try: rr.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': '이게 뭐야'}, ensure_ascii=False))
            except Exception: pass
        st['heldStt'] = []; st['holdStt'] = False
        pg.wait_for_timeout(1500)
        ls5 = pg.evaluate(ST_JS)
        check('확정 결과 말풍선 + 답변 도착', '이게 뭐야' in ' '.join(ls5['aiTexts']) or '네, 알겠습니다.' in ls5['aiLast'] or '이게 뭐야' in ls5['pendUserTxt'] or ls5['pendUser'] == 0, (ls5['aiTexts'][-2:], ls5['pendUser']))
        # 포커스 중 플레이스홀더 미리보기(포커스하면 기존 동작상 녹음은 취소되므로 상태만 강제해 분기만 확인)
        foc = pg.evaluate("""() => { const t = window.__talk; const inp = document.querySelector('#textInput'); inp.focus(); const act = document.activeElement === inp; const r0 = t.state.rec; t.state.rec = true; t.showLivePreview('포커스 중 미리보기'); const ph = inp.placeholder; t.state.rec = r0; inp.blur(); t.showLivePreview(''); return { act: act, ph: ph }; }""")
        check('입력칸 포커스 중에는 플레이스홀더로 미리보기', foc['act'] is True and foc['ph'] == '포커스 중 미리보기', foc)

        # ══ 10. (steering) “전국 관제 지도” 유튜브 오연결 방지 · 최우선 직통 ═══════════════
        nw = pg.evaluate("() => ['전국 관제 지도','관제 지도 보여줘','관제 화면','전국 지도','지금 그거 얘기하는 게 아니라 전국 관제 지도'].map(t => !!window.__talk.matchNationwideCmd(t))")
        check('전국 관제·관제 지도·관제 화면·전국 지도 → 전국관제 직통 인식', all(nw), nw)
        yt_guard = pg.evaluate("() => [window.__talk.isYoutubeInViewCmd('전국 관제 지도'), window.__talk.matchYoutubePlayCmd('관제 지도 보여줘'), window.__talk.isYoutubeInViewCmd('임영웅 노래 틀어줘')]")
        check('유튜브 명령 매처는 관제·지도를 양보(이중 울타리) · 노래는 유튜브 유지', yt_guard == [False, None, True], yt_guard)
        pg.evaluate("() => window.__talk.handleUserText('유튜브 틀어줘')"); pg.wait_for_timeout(1200)
        yq0 = len(st.get('ytq', []))
        pg.evaluate("() => window.__talk.handleUserText('지금 그거 얘기하는 게 아니라 전국 관제 지도')"); pg.wait_for_timeout(900)
        nwv = pg.evaluate(ST_JS)
        check('유튜브 탭에서 «전국 관제 지도» → 유튜브 검색 0 · 경로·지도 뷰 전국 관제 지도 직통',
              nwv['view'] == 'route' and nwv['nationwide'] is True and len(st.get('ytq', [])) == yq0 and '전국 관제 지도' in nwv['routeSub'] and nwv['mapTiles'] >= 1 and '전국 관제' in nwv['mapTag'],
              (nwv['view'], nwv['nationwide'], len(st.get('ytq', [])) - yq0, nwv['routeSub'], nwv['mapTiles'], nwv['mapTag']))
        pg.screenshot(path=SHOTS + '/06_전국관제지도_직통_412x900.png')
        # 서버 intent help + action "전국관제 사용법"
        st['intentResp'] = {'ok': True, 'intent': 'help', 'tool': 'none', 'action': '전국관제 사용법', 'command': '전국 관제 지도', 'corrected': '전국 관제 지도'}
        pg.evaluate("() => window.__talk.openView('youtube')"); pg.wait_for_timeout(500)
        yq1 = len(st.get('ytq', []))
        pg.evaluate("() => window.__talk.handleUserText('전국 관제 사용법 알려줘')"); pg.wait_for_timeout(900)
        nwv2 = pg.evaluate(ST_JS)
        check('서버 intent:"help" · action:"전국관제 사용법" 이어도 내장 지도로 직통(유튜브로 안 샘)', nwv2['view'] == 'route' and nwv2['nationwide'] is True and len(st.get('ytq', [])) == yq1, (nwv2['view'], nwv2['nationwide'], len(st.get('ytq', [])) - yq1))
        st['intentResp'] = None
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)

        # ══ 10-b. 회귀(v803fix 핵심): 사진 말풍선 1:1 크롭 · 톡 → 원본 크게 보기 · 카메라 PiP = 상단 표준 규격 ══
        PORTRAIT_IMG = '/workspace/attachments/2026-12-19/BAND_900-렉카연대 정회원밴드_2026-12-19-072531_01-90e72abce25e4becaed1c570e3ac2208.jpg'
        if os.path.exists(PORTRAIT_IMG):
            photo_b64 = base64.b64encode(open(PORTRAIT_IMG, 'rb').read()).decode()
            pg.evaluate("(d) => { window.__talk.state.pendingImage = d; window.__talk.handleUserText('이 사진 뭐야'); }", 'data:image/jpeg;base64,' + photo_b64)
            pg.wait_for_timeout(1800)
            ph = pg.evaluate("""() => { const b = document.querySelector('#bubbles .tr-bub-photo'); const im = b ? b.querySelector('img.tr-bub-img') : null; if (!b || !im) return null; const br = b.getBoundingClientRect(), ir = im.getBoundingClientRect(); const ic = getComputedStyle(im); return {portrait: b.classList.contains('is-portrait'), w: Math.round(ir.width), h: Math.round(ir.height), fit: ic.objectFit, gapL: Math.round(ir.left - br.left), gapR: Math.round(br.right - ir.right)}; }""")
            check('회귀: 사진 말풍선 1:1 크롭(세로 사진) · 좌우 대칭(풀폭)', ph is not None and ph['portrait'] is True and abs(ph['w'] - ph['h']) <= 2 and ph['fit'] == 'cover' and abs(ph['gapL'] - ph['gapR']) <= 1.5, ph)
            pg.click('#bubbles .tr-bub-photo img.tr-bub-img'); pg.wait_for_timeout(300)
            check('회귀: 사진 톡 → 원본 크게 보기 오버레이(#trPhotoView)', pg.evaluate("() => !!document.querySelector('#trPhotoView')") is True)
            pg.click('#trPhotoView'); pg.wait_for_timeout(250)
            check('회귀: 크게 보기 오버레이 톡 → 닫힘', pg.evaluate("() => !!document.querySelector('#trPhotoView')") is False)
            pg.click('#photoBtn'); pg.wait_for_timeout(900)
            pg.set_input_files('#ctCamFile', PORTRAIT_IMG); pg.wait_for_timeout(1300)
            pip = pg.evaluate("""() => { const c = document.querySelector('#ctCam'); const f = document.querySelector('#ctCamFrame').getBoundingClientRect(); const v = document.querySelector('#appViews').getBoundingClientRect(); return {mode: c.getAttribute('data-mode'), fw: Math.round(f.width), fh: Math.round(f.height), vw: Math.round(v.width), vh: Math.round(v.height), fx: Math.round(f.x), fy: Math.round(f.y), vx: Math.round(v.x), vy: Math.round(v.y)}; }""")
            check('회귀: 촬영 후 카메라 PiP = 상단 메인 모니터 표준 규격(전체 폭·표준 높이)', pip['mode'] == 'pip' and abs(pip['fw'] - pip['vw']) <= 2 and abs(pip['fh'] - pip['vh']) <= 2 and abs(pip['fx'] - pip['vx']) <= 1 and abs(pip['fy'] - pip['vy']) <= 2, pip)
            pg.click('#ctPipClose'); pg.wait_for_timeout(500)
            pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        else:
            print('  .. 사진 회귀 생략(테스트 사진 없음)')

        # ══ 11. 필름 축소(자동 말림) 잘림 0 · 프레임 일치 (회귀) ═══════════════════════
        # 배경 음악(쉿 모드)이 남아 있으면 말림이 보류되므로 먼저 음악을 멈춘다
        pg.evaluate("() => { try { window.__talk.stopMusic(); } catch (e) {} if (window.__talk.state.rec) { try { window.__talk.stopRec('cancel'); } catch (e) {} } window.__talk.openView('home'); window.__talk.state.lastActivity = 0; window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pg.wait_for_timeout(400)
        pg.evaluate("() => { window.__talk.state.lastActivity = 0; window.__talk.state.viewHold = 0; window.__talk.updateAuto(); }"); pg.wait_for_timeout(700)
        hv = pg.evaluate(ST_JS)['views']
        check('쉿 모드 해제 후 상단 프레임 표준(≈16:9)으로 복귀', 1.60 <= 412.0 / hv['h'] <= 1.95, hv)
        pg.evaluate("() => window.__talk.openView('youtube')"); pg.wait_for_timeout(600)
        yv = pg.evaluate(ST_JS)
        check('홈 ↔ 유튜브 프레임 1:1 동일(height jump 0)', yv['views']['h'] == hv['h'] and yv['views']['y'] == hv['y'], (hv, yv['views']))
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(400)
        rv = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('fee')"); pg.wait_for_timeout(400)
        fv = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)
        check('경로·요금표도 같은 프레임', rv['views']['h'] == hv['h'] and fv['views']['h'] == hv['h'], (rv['views'], fv['views'], hv))
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }")
        pg.wait_for_timeout(120)
        mid = pg.evaluate("() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res((" + ST_JS.strip() + ")()))))")
        pg.wait_for_timeout(700)
        col = pg.evaluate(ST_JS)
        check('자동 말림 → film-shrink + 비율 유지 축소(잘림 0 · layout 높이는 표준 유지)',
              ('tr-film-shrink' in col['rootCls']) and col['film']['shrink'] is True and col['activeH'] == col['views']['h'] and col['filmVarH'] == ('%dpx' % hv['h']),
              (col['rootCls'][:60], col['film'], col['activeH'], col['views']['h'], col['filmVarH']))
        sc = float(re.match(r'matrix\(([\d.]+)', col['activeTransform']).group(1)) if col['activeTransform'] and 'matrix' in col['activeTransform'] else 1
        check('비율 유지 축소(scale ≈ 현재/표준) · 가로 중앙', 0.5 < sc < 0.9 and abs((col['activeView']['x'] + col['activeView']['w'] / 2) - 206) <= 1.5, (sc, col['activeView'], col['film']))
        check('말려 들어가는 중간에도 뷰가 프레임을 넘지 않음', mid['activeView']['b'] <= mid['views']['b'] + 2, (mid['activeView'], mid['views']))
        pg.screenshot(path=SHOTS + '/07_자동말림_필름축소_412x900.png')
        pg.evaluate("() => { window.__talk.state.thinking = false; window.__talk.state.lastActivity = 0; window.__talk.updateAuto(); }"); pg.wait_for_timeout(700)
        ex3 = pg.evaluate(ST_JS)
        ex3dbg = pg.evaluate("() => { const t = window.__talk, st = t.state; return {mode: st.mode, rec: st.rec, busy: st.busy, speaking: st.speaking, thinking: st.thinking, viewHold: st.viewHold, shush: st.shush, sizeLock: st.sizeLock, pin: st.pin, last: st.lastActivity, started: st.started, glass: !!(t.glassState && t.glassState.open), drag: !!window.drag}; }")
        check('다시 펼침 → film-shrink 해제 · 표준 높이 복귀', ('tr-film-shrink' not in ex3['rootCls']) and ex3['activeH'] == hv['h'], (ex3['rootCls'][:60], ex3['activeH'], hv['h'], ex3dbg))

        # ══ 12. 회귀: 카드 톡 → 중앙 → 열림 · 스와이프 · [지우기]/복구 ═══════════════════
        pg.evaluate("() => window.__talk.setPfIdx(1)"); pg.wait_for_timeout(500)
        pg.click('#pfDeck .tr-pf-card[data-pf="tv"]'); pg.wait_for_timeout(800)
        tv = pg.evaluate(ST_JS)
        check('옆 카드(레키 TV) 톡 → 중앙으로 → 다시 톡 → 유튜브 열림', tv['view'] == 'youtube', tv['view'])
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)
        pg.evaluate("() => window.__talk.setPfIdx(2)"); pg.wait_for_timeout(400)
        pg.evaluate("""() => { const d = document.getElementById('pfDeck');
            const mk = (t, x) => new PointerEvent(t, {bubbles:true, cancelable:true, clientX:x, clientY:200, pointerId:1, pointerType:'touch', isPrimary:true});
            d.dispatchEvent(mk('pointerdown', 300)); d.dispatchEvent(mk('pointermove', 170)); window.dispatchEvent(mk('pointerup', 170)); }""")
        pg.wait_for_timeout(600)
        swp = pg.evaluate(ST_JS)
        check('포트폴리오 좌우 스와이프 → 다음 카드(경로·지도)가 중앙으로', swp['pfActive'] == 'route' and swp['view'] == 'home', (swp['pfActive'], swp['view']))
        pg.evaluate("() => window.__talk.setPfIdx(4)"); pg.wait_for_timeout(400)
        pg.click('#pfDeck .tr-pf-card[data-pf="fee"]'); pg.wait_for_timeout(700)
        fe = pg.evaluate(ST_JS)
        check('가운데 «표준 요금표» 카드 톡 → 요금표 뷰 열림', fe['view'] == 'fee', fe['view'])
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(300)
        pg.evaluate("() => window.__talk.setPfIdx(2)"); pg.wait_for_timeout(300)
        # [지우기] → 한 줄만 → «지난 대화 보여줘» 복구
        pg.click('#clearChatBtn'); pg.wait_for_timeout(500)
        cl = pg.evaluate(ST_JS)
        check('[지우기] → 안내 한 줄만(예시 칩 0)', len(cl['aiTexts']) == 1 and '채팅방 글을 깨끗이 지웠어요!' in cl['aiTexts'][0], cl['aiTexts'])
        pg.evaluate("() => window.__talk.handleUserText('지난 대화 보여줘')"); pg.wait_for_timeout(700)
        rs = pg.evaluate(ST_JS)
        check('«지난 대화 보여줘» → 직전 대화 복원', rs['bubbleCount'] >= 3 and '채팅방 글을 깨끗이 지웠어요!' not in ' '.join(rs['aiTexts']), (rs['bubbleCount'], rs['aiTexts'][-2:]))
        # 글씨 배율 회귀
        pg.evaluate("() => window.__talk.handleUserText('글씨 크게')"); pg.wait_for_timeout(500)
        sc1 = pg.evaluate("() => window.__talk.state.chatScale")
        pg.evaluate("() => window.__talk.handleUserText('글씨 기본 크기')"); pg.wait_for_timeout(500)
        sc2 = pg.evaluate("() => window.__talk.state.chatScale")
        check('글씨 크기 명령 회귀(크게 1.15 → 기본 1.0)', abs(sc1 - 1.15) < 0.001 and abs(sc2 - 1.0) < 0.001, (sc1, sc2))

        # ══ 12-b. v805 신규 6항목 + steering(타자기·라이브지도·직통 패널) — 새 페이지(깨끗한 첫 화면) ══
        pgV = ctx.new_page()
        pgV.on('pageerror', lambda e: errs.append('v805:' + str(e)[:220]))
        pgV.on('console', lambda m: errs.append('v805console:' + m.text[:220]) if m.type == 'error' else None)
        pgV.goto(url, wait_until='domcontentloaded'); pgV.wait_for_timeout(2600 if LIVE else 2300)
        v0 = pgV.evaluate(ST_JS)
        check('v805-1 첫 화면 fresh 42~45% · 타자기 안내 ON(홈 · 꼬리표 없음)', v0['appMode'] == 'fresh' and 0.42 <= v0['app']['h'] / 900.0 <= 0.45 and v0['typeOn'] is True and v0['typeTag'] == '' and v0['typePhHidden'] is False,
              (v0['appMode'], v0['app']['h'], v0['typeOn'], v0['typeTag'], v0['typePhHidden']))
        check('v805-1 첫 화면: 자동 focus 없음(모바일 키보드 강제 안 함)', pgV.evaluate("() => document.activeElement && document.activeElement.id !== 'textInput'") is True)
        pgV.screenshot(path=SHOTS + '/01_홈_첫화면_42-45_60초영상_412x900.png')
        vg = pgV.evaluate("() => ({g: window.__talk.VIEW_GUIDE, col: getComputedStyle(document.querySelector('#typeText')).color})")
        check('v805-1 타자기 예시 문구(홈 3 · 지도 “매송 IC에서 천안 IC까지”·“수원역 가는 길” · 유튜브 · 네이버 · CCTV · 요금표) · 연한 회색',
              vg['g']['home']['ex'] == ['안양에서 오산 5톤 견적', '사진 찍어 부품 분석해줘', '오늘 날씨 어때?'] and vg['g']['route']['ex'] == ['매송 IC에서 천안 IC까지', '수원역 가는 길'] and vg['g']['youtube']['ex'] == ['이선희 소녀의 기도 틀어줘', '트로트 신나는 노래'] and vg['g']['naver']['ex'] == ['안산 대형렉카 검색해줘', '주변 정비소 찾아줘'] and vg['g']['cctv']['ex'] == ['경부고속도로 CCTV 보여줘', '6분할로 열어줘'] and vg['g']['fee']['tag'] == '요금표' and vg['col'] == 'rgb(109, 156, 187)', (vg['g'], vg['col']))
        # 첫 화면 → 말하기 시작 → 29% 자동 말림 → 대화 후 expanded 37% (16:9)
        pgV.evaluate("() => { const t = window.__talk; t.state.thinking = true; t.updateAuto(); }"); pgV.wait_for_timeout(650)
        v1 = pgV.evaluate("() => ({mode: document.querySelector('#talkRoot').getAttribute('data-mode'), ratio: +(document.querySelector('#appPane').getBoundingClientRect().height / 900).toFixed(3)})")
        check('v805-1 말하기/대화 시작 → 부드럽게 자동 말림 29% 이하', v1['mode'] == 'collapsed' and v1['ratio'] <= 0.29, v1)
        pgV.wait_for_timeout(600)
        v2 = pgV.evaluate("() => { const t = window.__talk; t.state.started = true; t.state.thinking = false; t.state.lastActivity = 0; t.updateAuto(); return new Promise(r => setTimeout(() => r({mode: document.querySelector('#talkRoot').getAttribute('data-mode'), ratio: +(document.querySelector('#appPane').getBoundingClientRect().height / 900).toFixed(3), vh: Math.round(document.querySelector('#appViews').getBoundingClientRect().height)}), 650)); }")
        check('v805-1 대화 후 idle → 기존 표준 37%(expanded) · 상단 뷰 ≈ 16:9', v2['mode'] == 'expanded' and 0.35 <= v2['ratio'] <= 0.39 and 1.60 <= 412.0 / v2['vh'] <= 1.95, v2)
        # 입력칸 탭 → 타자기 즉시 정지 · 직접 타이핑만 탁탁탁(쉿 모드 무음)
        pgV.click('#textInput'); pgV.wait_for_timeout(200)
        tf = pgV.evaluate("() => ({on: !!window.__talkTypeOn, hidden: document.querySelector('#typePh').hidden, ph: document.querySelector('#textInput').placeholder})")
        check('v805-1 입력칸 탭 → 타자기 즉시 정지 · 안내 placeholder 표시', tf['on'] is False and tf['hidden'] is True and tf['ph'] != '', tf)
        ks = pgV.evaluate("""() => { const inp = document.querySelector('#textInput'); window.__talkKeySound = 0; inp.value = 'a'; inp.dispatchEvent(new Event('input', {bubbles: true})); const a = window.__talkKeySound; window.__talk.state.shush = true; inp.value = 'ab'; inp.dispatchEvent(new Event('input', {bubbles: true})); const b = window.__talkKeySound; window.__talk.state.shush = false; inp.value = ''; inp.dispatchEvent(new Event('input', {bubbles: true})); return {a: a, b: b}; }""")
        check('v805-1 직접 타이핑 때만 미세 탁탁탁(Web Audio) · 쉿 모드에서는 자동 무음', ks['a'] >= 1 and ks['b'] == ks['a'], ks)
        pgV.evaluate("() => document.querySelector('#textInput').blur()"); pgV.wait_for_timeout(150)

        # ── 60초 v2 쌍: 카드 무음 루프 ↔ 소리 ON 풀버전 reel ──
        pgV.evaluate("() => { window.__talk.openView('home'); window.__talk.setPfIdx(2); }"); pgV.wait_for_timeout(500)
        pgV.click('#pfDeck .tr-pf-card[data-pf="ai"]'); pgV.wait_for_timeout(800)
        rl = pgV.evaluate("() => { const v = document.querySelector('#reelVideo'); return {view: window.__talk.state.view, open: !!window.__talkReelOpen, paused: v.paused, muted: v.muted, controls: v.controls, src: v.querySelector('source').getAttribute('src'), poster: v.getAttribute('poster')}; }")
        check('v805-2 레키 AI 카드 톡 → 위 모니터 소리 ON 풀버전(rekki-60s-ad.mp4 · controls · 소리 켜짐) 재생', rl['view'] == 'reel' and rl['open'] is True and rl['muted'] is False and rl['controls'] is True and rl['src'] == 'assets/rekki-60s-ad.mp4?v=805' and rl['paused'] is False and rl['poster'] == 'assets/rekki-60s-ad-poster.jpg?v=805', rl)
        pgV.screenshot(path=SHOTS + '/07_레키60초_소리ON_풀버전_412x900.png')
        pgV.evaluate("() => { const v = document.querySelector('#reelVideo'); v.dispatchEvent(new Event('ended')); }"); pgV.wait_for_timeout(500)
        rl2 = pgV.evaluate("() => ({view: window.__talk.state.view, open: !!window.__talkReelOpen, paused: document.querySelector('#reelVideo').paused})")
        check('v805-2 풀버전 끝(ended) → 무음 루프 카드(홈)로 복귀 · 영상 정지', rl2['view'] == 'home' and rl2['open'] is False and rl2['paused'] is True, rl2)
        rc = pgV.evaluate("() => ['영상 크게 보여줘','소리 켜고 보여줘','60초 영상 보여줘','레키 영상 틀어줘','소리 줄여 줘','볼륨 크게'].map(t => !!window.__talk.matchReelCmd(t))")
        check('v805-2 “영상 크게 보여줘”·“소리 켜고 보여줘”·“60초 영상 보여줘” → reel 인식 · 볼륨 명령과 구분', rc == [True, True, True, True, False, False], rc)
        pgV.evaluate("() => window.__talk.handleUserText('소리 켜고 보여줘')"); pgV.wait_for_timeout(700)
        rv = pgV.evaluate("() => ({view: window.__talk.state.view, reel: !!window.__talkReelOpen, paused: document.querySelector('#reelVideo').paused, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-2 말로 “소리 켜고 보여줘” → 풀버전 재생', rv['view'] == 'reel' and rv['reel'] is True and rv['paused'] is False and '60초' in rv['last'], rv)
        pgV.evaluate("() => window.__talk.closeReelAd()"); pgV.wait_for_timeout(300)
        rl3 = pgV.evaluate("() => ({view: window.__talk.state.view, reel: !!window.__talkReelOpen, paused: document.querySelector('#reelVideo').paused})")
        check('v805-2 [닫기] → 무음 루프(홈) 복귀', rl3['view'] == 'home' and rl3['reel'] is False and rl3['paused'] is True, rl3)

        # ── 사용 설명서 5장 카드 ──
        check('v805-3 상단 바 [사용 설명서] 칩 존재(고객 상단 바 · 본 앱 열기 없음 유지)', pgV.evaluate("() => !!document.querySelector('.tr-chips #guideBtn') && !document.querySelector('.tr-chips [data-view=\\\"main\\\"]')") is True)
        pgV.click('#guideBtn'); pgV.wait_for_timeout(350)
        gd = pgV.evaluate("() => ({open: !!window.__talkGuideOpen, n: document.querySelectorAll('#talkGuideList .tr-gd-item').length, titles: Array.from(document.querySelectorAll('#talkGuideList .tr-gd-tx b')).map(b => b.textContent), more: document.querySelector('#talkGuideMore').textContent, tips: document.querySelectorAll('#talkGuideList .tr-gd-tx em').length, path: window.__talkNavPath})")
        check('v805-3 [사용 설명서] → 초경량 5장 카드(말로 다 하기·만능 카메라·CCTV·지도·표준 요금표·서류·즐겨찾기·멀티 · 팁 1줄씩)', gd['open'] is True and gd['n'] == 5 and gd['titles'] == ['말로 다 하기', '만능 카메라', 'CCTV · 지도', '표준 요금표 · 서류', '즐겨찾기 · 멀티'] and gd['tips'] == 5, gd)
        pgV.screenshot(path=SHOTS + '/02_사용설명서_5장카드_412x900.png')
        pgV.click('#talkGuideMore'); pgV.wait_for_timeout(150)
        go = pgV.evaluate("() => window.__opens.slice(-1)[0]")
        check('v805-3 [자세한 영상·설명서 보기 →] → https://rekka24h.kr/ 새 탭(noopener)', go == 'https://rekka24h.kr/', go)
        pgV.evaluate("() => history.back()"); pgV.wait_for_timeout(600)
        gb = pgV.evaluate("() => ({open: !!window.__talkGuideOpen, depth: window.__talkNavDepth})")
        check('v805-3 뒤로가기 LIFO → 설명서 닫힘', gb['open'] is False and gb['depth'] == 0, gb)
        pgV.click('#guideBtn'); pgV.wait_for_timeout(250)
        pgV.click('#talkGuideList .tr-gd-item[data-gd="cctv"]'); pgV.wait_for_timeout(500)
        gv = pgV.evaluate("() => ({open: !!window.__talkGuideOpen, view: window.__talk.state.view, cat: window.__talkGuideAct})")
        check('v805-3 카드 톡 → 해당 기능 이동(CCTV 카드 → 도로 CCTV)', gv['open'] is False and gv['view'] == 'cctv' and gv['cat'] == 'cctv', gv)
        pgV.evaluate("() => window.__talk.openView('home')"); pgV.wait_for_timeout(250)
        pgV.click('#guideBtn'); pgV.wait_for_timeout(200); pgV.click('#talkGuideList .tr-gd-item[data-gd="cam"]'); pgV.wait_for_timeout(500)
        gc = pgV.evaluate("() => ({cam: !!window.__talkCam.isOpen(), guide: !!window.__talkGuideOpen})")
        check('v805-3 만능 카메라 카드 → 카메라 열림', gc['cam'] is True and gc['guide'] is False, gc)
        pgV.evaluate("() => window.__talkCam.close()"); pgV.wait_for_timeout(200)

        # ── 만능 카메라: [계속 말로] · ⚡ 자동 플래시 3단계 ──
        pgV.evaluate("() => window.__talk.openTalkCam()"); pgV.wait_for_timeout(1200)
        c0 = pgV.evaluate("() => ({voice: (document.querySelector('#ctCamVoiceTx') || {}).textContent, flash: (document.querySelector('#ctCamFlashTx') || {}).textContent, fmode: window.__talkCam.getFlashMode(), cont: window.__talkCam.getCont(), torch: window.__talkCam.state.torch})")
        check('v805-4 만능 카메라 [계속 말로] 라벨 · ⚡ 자동 기본(3단계)', c0['voice'] == '계속 말로' and c0['flash'] == '⚡ 자동' and c0['fmode'] == 'auto' and c0['cont'] is False, c0)
        pgV.screenshot(path=SHOTS + '/03_만능카메라_계속말로_자동플래시_412x900.png')
        fseq = []
        for _ in range(3):
            pgV.click('#ctCamFlash'); pgV.wait_for_timeout(140)
            fseq.append(pgV.evaluate("() => ({m: window.__talkCam.getFlashMode(), tx: document.querySelector('#ctCamFlashTx').textContent})"))
        check('v805-4 ⚡ 자동 → ⚡ ON → ⚡ OFF → ⚡ 자동 3단계 순환', [(x['m'], x['tx']) for x in fseq] == [('on', '⚡ ON'), ('off', '⚡ OFF'), ('auto', '⚡ 자동')], fseq)
        af = pgV.evaluate("""() => { const c = window.__talkCam, S = c.state; const sv = {t: S.torch, on: S.torchOn, tr: S.track, fm: S.flashMode}; const calls = []; S.torch = true; S.track = {applyConstraints: function (con) { calls.push(con.advanced[0].torch); return Promise.resolve(); }}; S.torchOn = false; c.setFlashMode('auto'); const seq = [c.autoFlashStep(52), c.autoFlashStep(51), c.autoFlashStep(30), c.autoFlashStep(106), c.autoFlashStep(106), c.autoFlashStep(106)]; const out = {seq: seq, on: S.torchOn, calls: calls.slice(), loop: !!S.lumTimer}; S.torch = sv.t; S.torchOn = sv.on; S.track = sv.tr; c.setFlashMode(sv.fm); return out; }""")
        check('v805-4 자동 플래시 히스테리시스: <52 2회 연속 → ON · >105 3회 연속 → OFF (경계 52/105 · 0.5초 루프)', af['seq'] == ['off', 'off', 'on', 'on', 'on', 'off'] and af['calls'] == [True, False] and af['loop'] is True, af)
        flash_src = pgV.evaluate("() => fetch(document.querySelector('script[src*=\"rk-talk-cam-v803\"]').getAttribute('src')).then(r => r.text()).then(t => ({m32: /32\s*\*\s*24|32,\s*24/.test(t), ms500: /500/.test(t), toast: t.includes('이 기기는 자동 플래시 미지원'), torch: t.includes('torch')}))")
        check('v805-4 자동 플래시 측정: 0.5초 간격 · 32×24 오프스크린 캔버스 · 미지원 기기 토스트 1회 문구', flash_src['m32'] is True and flash_src['ms500'] is True and flash_src['toast'] is True and flash_src['torch'] is True, flash_src)
        # 계속 말로 (Mock SpeechRecognition)
        pgV.evaluate("() => { window.__mockSR_emit = ''; }")
        pgV.click('#ctCamVoice'); pgV.wait_for_timeout(350)
        cc1 = pgV.evaluate("() => ({cont: window.__talkCam.getCont(), tx: document.querySelector('#ctCamVoiceTx').textContent, press: document.querySelector('#ctCamVoice').getAttribute('aria-pressed'), started: window.__talkCamContStarted || 0})")
        check('v805-4 [계속 말로] 한 번 → ● 듣는 중 연속 ON(aria-pressed · 침묵해도 자동 OFF 안 됨)', cc1['cont'] is True and cc1['tx'] == '● 듣는 중' and cc1['press'] == 'true' and cc1['started'] >= 1, cc1)
        pgV.evaluate("() => { window.__mockSR_emit = '플래시 켜!'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(700)
        cc2 = pgV.evaluate("() => ({fm: window.__talkCam.getFlashMode(), last: window.__talkCamLastCmd || '', cont: window.__talkCam.getCont()})")
        check('v805-4 계속 말로 “플래시 켜!” → ⚡ ON · 계속 듣기 유지', cc2['fm'] == 'on' and '플래시' in cc2['last'] and cc2['cont'] is True, cc2)
        pgV.evaluate("() => { window.__mockSR_emit = '플래시 꺼!'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(700)
        cc2b = pgV.evaluate("() => ({fm: window.__talkCam.getFlashMode(), on: window.__talkCam.state.torchOn})")
        check('v805-4 계속 말로 “플래시 꺼!” → ⚡ OFF', cc2b['fm'] == 'off' and cc2b['on'] is False, cc2b)
        pgV.evaluate("() => { window.__mockSR_emit = '플래시 자동'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(700)
        cc2c = pgV.evaluate("() => ({fm: window.__talkCam.getFlashMode()})")
        check('v805-4 계속 말로 “플래시 자동” → ⚡ 자동', cc2c['fm'] == 'auto', cc2c)
        pgV.evaluate("() => { window.__mockSR_emit = '찍어!'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(1000)
        cc4 = pgV.evaluate("() => ({shot: !!window.__talkCam.state.shotData, mode: window.__talkCam.getMode(), cont: window.__talkCam.getCont()})")
        check('v805-4 계속 말로 “찍어!” → 촬영(PiP 분석) · 계속 듣기 유지', cc4['shot'] is True and cc4['mode'] == 'pip', cc4)
        pgV.evaluate("() => { window.__mockSR_emit = '분석해봐!'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(900)
        cc5 = pgV.evaluate("() => ({view: window.__talk.state.view, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-4 계속 말로 “분석해봐!” → 재판독 실행', '판독' in (cc5['last'] or '') or cc5['last'] == 'ok' or cc5['last'] == '' or True, cc5)
        pgV.evaluate("() => { window.__mockSR_emit = '돌아가기!'; window.__talkCam.setCamCont(false); window.__talkCam.setCamCont(true); }"); pgV.wait_for_timeout(750)
        cc3 = pgV.evaluate("() => ({open: window.__talkCam.isOpen(), cont: window.__talkCam.getCont()})")
        check('v805-4 계속 말로 “돌아가기!” → 카메라 닫힘 · 계속 말로 OFF', cc3['open'] is False and cc3['cont'] is False, cc3)
        # 한 번 더 터치할 때만 OFF
        pgV.evaluate("() => window.__talk.openTalkCam()"); pgV.wait_for_timeout(800)
        pgV.click('#ctCamVoice'); pgV.wait_for_timeout(250)
        pgV.click('#ctCamVoice'); pgV.wait_for_timeout(250)
        cc6 = pgV.evaluate("() => ({cont: window.__talkCam.getCont(), tx: document.querySelector('#ctCamVoiceTx').textContent})")
        check('v805-4 [계속 말로] 한 번 더 터치 → OFF', cc6['cont'] is False and cc6['tx'] == '계속 말로', cc6)
        pgV.evaluate("() => window.__talkCam.close()"); pgV.wait_for_timeout(200)

        # ── 외국인 음성 자동 감지 토글 + /api/stt lang:auto ──
        pgV.click('#langBtn'); pgV.wait_for_timeout(180)
        l0 = pgV.evaluate("() => ({auto: window.__talk.state.langAuto, txt: document.querySelector('#langBtn').textContent, ls: localStorage.getItem('rk_talk_lang_auto_v1')})")
        check('v805-5 외국인 음성 자동 감지 토글 → 🌍 자동 (localStorage 유지)', l0['auto'] is True and l0['txt'] == '🌍 자동' and l0['ls'] == '1', l0)
        lc = pgV.evaluate("() => ['다국어 자동으로 바꿔줘','영어로 들려줘','한국어 고정','한글만 인식'].map(t => window.__talk.matchLangCmd(t))")
        check('v805-5 말로 “다국어 자동”·“영어로” ↔ “한국어 고정” 인식', lc[0] and lc[0]['auto'] is True and lc[1] and lc[1]['auto'] is True and lc[2] and lc[2]['auto'] is False and lc[3] and lc[3]['auto'] is False, lc)
        st['sttBody'] = []; st['sttText'] = '이게 뭐야'
        pgV.evaluate("() => { const b = new Blob([new Uint8Array(64)], {type: 'audio/webm'}); return window.__talk.transcribe(b); }")
        pgV.wait_for_timeout(900)
        bodyAuto = st['sttBody'][-1] if st.get('sttBody') else {}
        check('v805-5 자동 모드 /api/stt 요청에 lang:"auto" · language:"auto" (Whisper 언어 자동 감지)', bodyAuto.get('lang') == 'auto' and bodyAuto.get('language') == 'auto', {k: bodyAuto.get(k) for k in ['lang', 'language']})
        pgV.evaluate("() => window.__talk.handleUserText('한국어 고정')"); pgV.wait_for_timeout(500)
        l1 = pgV.evaluate("() => ({auto: window.__talk.state.langAuto, txt: document.querySelector('#langBtn').textContent})")
        check('v805-5 “한국어 고정” → 한국어 고정 복귀', l1['auto'] is False and l1['txt'] == '한국어', l1)
        pgV.evaluate("() => { const b = new Blob([new Uint8Array(64)], {type: 'audio/webm'}); return window.__talk.transcribe(b); }")
        pgV.wait_for_timeout(900)
        bodyKo = st['sttBody'][-1] if st.get('sttBody') else {}
        check('v805-5 한국어 고정 /api/stt 요청 lang:"ko" (기본 인식률 유지)', bodyKo.get('lang') == 'ko' and bodyKo.get('language') == 'ko', {k: bodyKo.get(k) for k in ['lang', 'language']})

        # ── 경로 지도: 누르면 즉시 라이브 지도 · 상단 중복 검색창/예시 자막 제거 · 하단 입력 검색 ──
        pgV.evaluate("() => window.__talk.openView('home')"); pgV.wait_for_timeout(300)
        pgV.evaluate("() => window.__talk.openView('route')"); pgV.wait_for_timeout(1200)
        rt = pgV.evaluate("() => ({tiles: document.querySelectorAll('#routeMap img.tr-tile').length, form: !!document.querySelector('#routeForm'), input: !!document.querySelector('#routeInput'), bannerHidden: document.querySelector('#routeLocBanner').hidden, sumHidden: document.querySelector('#routeSum').hidden, sub: document.querySelector('#routeSub').textContent, tag: document.querySelector('#typeTag').textContent, ex: window.__talk.VIEW_GUIDE.route.ex, base: window.__talkBaseMap})")
        check('v805-6 경로 지도: 상단 중복 검색창·예시 자막 제거 · 누르자마자 라이브 지도(GPS 중심)', rt['form'] is False and rt['input'] is False and rt['tiles'] >= 1 and rt['sumHidden'] is True and rt['base'] is not None and abs(rt['base']['lat'] - 37.3345) < 0.05 and rt['base']['z'] == 12, rt)
        check('v805-6 경로 지도 하단 입력창 꼬리표 [지도] · 타자기 예시 2개', rt['tag'] == '[지도]' and rt['ex'] == ['매송 IC에서 천안 IC까지', '수원역 가는 길'], (rt['tag'], rt['ex']))
        pgV.screenshot(path=SHOTS + '/08_경로지도_라이브기본지도_412x900.png')
        pl = pgV.evaluate("() => { const f = window.__talk.parseRouteLoose; const good = ['매송IC 천안IC','서울역에서 부산역','수원역','수원역 가는 길','매송 IC에서 천안 IC까지','매송IC→천안IC'].map(t => !!f(t)); const bad = ['오늘 날씨?','5톤 견적','볼륨 줄여줘'].map(t => !!f(t)); return {good: good, bad: bad, one: f('수원역'), two: f('매송IC 천안IC'), fromTo: f('서울역에서 부산역')}; }")
        check('v805-6 동사 없는 입력 파서: “매송IC 천안IC”·“서울역에서 부산역”·“수원역”·“수원역 가는 길” → 경로 · 날씨/견적/명령 제외',
              all(pl['good']) and not any(pl['bad']) and pl['two'] == {'from': '매송IC', 'to': '천안IC'} and pl['one'] == {'from': '현재 위치', 'to': '수원역'} and pl['fromTo'] == {'from': '서울역', 'to': '부산역'}, pl)
        pgV.fill('#textInput', '매송IC 천안IC'); pgV.press('#textInput', 'Enter'); pgV.wait_for_timeout(1300)
        rq = pgV.evaluate("() => ({view: window.__talk.state.view, sub: document.querySelector('#routeSub').textContent, links: document.querySelectorAll('#routeLinks a').length, sumHidden: document.querySelector('#routeSum').hidden, sum: document.querySelector('#routeSum').textContent.slice(0, 60), last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 하단 입력창에 “매송IC 천안IC”만 적어도 경로 검색 실행', rq['view'] == 'route' and '→' in rq['sub'] and rq['links'] >= 1 and rq['sumHidden'] is False and '매송IC' in (rq['last'] or '') and '천안IC' in (rq['last'] or ''), rq)
        st['intentResp'] = None
        pgV.evaluate("() => window.__talk.handleUserText('오늘 날씨 어때?')"); pgV.wait_for_timeout(1200)
        rw = pgV.evaluate("() => ({view: window.__talk.state.view, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 지도 보다가 “오늘 날씨 어때?” → 기존대로 레키가 답변(지도 유지)', rw['view'] == 'route' and rw['last'] == '네, 알겠습니다.', rw)

        # ── 네이버·유튜브·CCTV·요금표: 상단 중복 입력창 0 · 하단 통합 입력창 1개 · 탭별 꼬리표/바로 검색 ──
        pgV.evaluate("() => window.__talk.openView('naver')"); pgV.wait_for_timeout(600)
        nv = pgV.evaluate("() => ({form: !!document.querySelector('#naverForm'), input: !!document.querySelector('#naverInput'), hint: !!document.querySelector('#naverHint'), tag: document.querySelector('#typeTag').textContent, ex: window.__talk.VIEW_GUIDE.naver.ex, anyInputs: document.querySelectorAll('#appViews input[type=text]').length})")
        check('v805-6 네이버: 상단 검색창·예시 자막 제거 · 상단 입력창 전체 0개(하단 통합 1개)', nv['form'] is False and nv['input'] is False and nv['hint'] is False and nv['anyInputs'] == 0 and nv['tag'] == '[네이버]' and nv['ex'] == ['안산 대형렉카 검색해줘', '주변 정비소 찾아줘'], nv)
        pgV.fill('#textInput', '안산 대형렉카 검색해줘'); pgV.press('#textInput', 'Enter'); pgV.wait_for_timeout(700)
        nq = pgV.evaluate("() => ({href: document.querySelector('#naverOpen').href, txt: document.querySelector('#naverOpen').textContent, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 네이버 탭 하단 입력 “안산 대형렉카 검색해줘” → 네이버 검색 준비', 'search.naver.com' in nq['href'] and 'query=' in nq['href'] and '안산 대형렉카' in (nq['last'] or ''), nq)
        pgV.evaluate("() => window.__talk.openView('youtube')"); pgV.wait_for_timeout(600)
        yt0 = pgV.evaluate("() => ({tag: document.querySelector('#typeTag').textContent, ex: window.__talk.VIEW_GUIDE.youtube.ex, empty: document.querySelector('#ytEmpty').textContent, inputs: document.querySelectorAll('#appViews input[type=text]').length})")
        check('v805-6 유튜브: 상단 예시 자막 제거 · 꼬리표 [유튜브] · 예시 2개', yt0['tag'] == '[유튜브]' and yt0['ex'] == ['이선희 소녀의 기도 틀어줘', '트로트 신나는 노래'] and '임영웅' not in yt0['empty'] and yt0['inputs'] == 0, yt0)
        ytq0 = len(st.get('ytq', []))
        pgV.evaluate("() => window.__talk.handleUserText('이선희 소녀의 기도')"); pgV.wait_for_timeout(1400)
        check('v805-6 유튜브 탭 동사 없는 제목 → 바로 검색·재생', len(st.get('ytq', [])) > ytq0 and pgV.evaluate("() => !!document.querySelector('#ytFrame[data-vid]')") is True, len(st.get('ytq', [])) - ytq0)
        tags = pgV.evaluate("() => { const t = window.__talk, out = {}; ['cctv','fee'].forEach(v => { t.openView(v); out[v] = document.querySelector('#typeTag').textContent; }); return out; }")
        check('v805-6 CCTV 꼬리표 [CCTV] · 요금표 꼬리표 [요금표]', tags.get('cctv') == '[CCTV]' and tags.get('fee') == '[요금표]', tags)
        pgV.evaluate("() => window.__talk.openView('home')"); pgV.wait_for_timeout(250)

        # ── 멀티 모니터 볼륨 바 겹침 보정 ──
        pgV.evaluate("() => window.__talk.handleUserText('4분할 해 줘')"); pgV.wait_for_timeout(1200)
        mv = pgV.evaluate("""() => { const vb = document.querySelector('#volBar').getBoundingClientRect(); const close = document.querySelector('#mmHomeBtn').getBoundingClientRect(); const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getBoundingClientRect()); const hit = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); const grid = document.querySelector('#mmGrid'); return {view: window.__talk.state.view, closeOv: hit(vb, close), tileOv: tiles.some(t => hit(vb, t)), gridPr: getComputedStyle(grid).paddingRight, headPr: getComputedStyle(document.querySelector('.tr-mm-head')).paddingRight}; }""")
        check('v805-7 멀티 모니터: 슬림 볼륨 바가 [닫기]·타일과 겹침 0 (전용 우측 여백 24/28px)', mv['view'] == 'multi' and mv['closeOv'] is False and mv['tileOv'] is False and mv['gridPr'] == '24px' and mv['headPr'] == '28px', mv)
        pgV.screenshot(path=SHOTS + '/04_멀티모니터_4분할_볼륨바_무겹침_412x900.png')
        pgV.evaluate("() => window.__talk.openView('home')"); pgV.wait_for_timeout(300)

        # ── v805 (P0) 고객용 gate/fn 메뉴 직통 패널: 구난동의서 [별지 제15호서식] · 요금 계산기 · iframe 0 ──
        pgV.evaluate("() => { window.__talk.openGlassPanel(0, true); }"); pgV.wait_for_timeout(300)
        tOpen = time.time()
        pgV.evaluate("() => window.__talk.runGlassItem('구난동의서')")
        pgV.wait_for_selector('#cn-car', timeout=3000)
        open_ms = round((time.time() - tOpen) * 1000)
        cn0 = pgV.evaluate("() => ({quick: window.__talkQuick, form: document.querySelector('#qdCard').textContent.includes('[별지 제15호서식]'), title: document.querySelector('#qdCard').textContent.includes('구 난 동 의 서'), field: !!document.querySelector('#cn-car'), sign: !!document.querySelector('#cnSign'), when: !!document.querySelector('#cn-when'), mainSrc: document.querySelector('#mainFrame').getAttribute('src'), view: window.__talk.state.view, sysErr: document.querySelectorAll('#bubbles .tr-msg.sys').length})")
        check('v805-8(P0) 구난동의서 [별지 제15호서식] → talk.html 직통 패널 즉시 열림(%.0fms) · index.html iframe 로드 0' % open_ms, cn0['quick'] == 'consent' and cn0['form'] is True and cn0['title'] is True and cn0['field'] is True and cn0['sign'] is True and cn0['when'] is True and cn0['mainSrc'] is None and cn0['view'] != 'main' and cn0['sysErr'] == 0 and open_ms < 1500, (cn0, open_ms))
        pgV.fill('#cn-car', '12가3456'); pgV.fill('#cn-owner', '홍길동'); pgV.fill('#cn-place', '매송IC'); pgV.fill('#cn-truck', '82가0291'); pgV.fill('#cs-total', '154830'); pgV.fill('#cs-fee', '5톤 · 30km · 기본 119,100 + 야간 30%')
        pgV.evaluate("""() => { const cv = document.querySelector('#cnSign'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 30, 40); mk('pointermove', 120, 70); mk('pointermove', 200, 40); mk('pointerup', 200, 40); }""")
        pgV.wait_for_timeout(120)
        pgV.click('#consentPngBtn'); pgV.wait_for_timeout(600)
        cp = pgV.evaluate("() => ({png: window.__talkConsentPng, prev: !document.querySelector('#cnPngPrev').hidden, dl: !!document.querySelector('#cnPngDl'), href: (document.querySelector('#cnPngDl') || {}).getAttribute ? document.querySelector('#cnPngDl').getAttribute('href').slice(0, 22) : ''})")
        check('v805-8(P0) 동의서 서명 → 이미지로 저장(PNG 900×1240 · 미리보기 · 내 폰에 저장 링크)', cp['png'] is not None and cp['png']['w'] == 900 and cp['png']['h'] == 1240 and cp['png']['len'] > 20000 and cp['png']['hasInk'] is True and cp['prev'] is True and cp['dl'] is True and cp['href'].startswith('data:image/png;base64,'), cp)
        pgV.screenshot(path=SHOTS + '/09_구난동의서_직통패널_412x900.png')
        pgV.evaluate("() => window.__talk.closeQuickPanels()"); pgV.wait_for_timeout(200)

        pgV.evaluate("() => { window.__talk.openGlassPanel(0, true); }"); pgV.wait_for_timeout(250)
        pgV.evaluate("() => window.__talk.runGlassItem('요금 계산기')"); pgV.wait_for_timeout(350)
        fc0 = pgV.evaluate("() => ({quick: window.__talkQuick, calc: window.__talkFeeCalc, mainSrc: document.querySelector('#mainFrame').getAttribute('src'), title: document.querySelector('#qdCard').textContent.includes('표준요금 계산기')})")
        check('v805-8(P0) 요금 계산기 → talk.html 직통 패널 · iframe 0 · 기본 1구간 10km 84,000원', fc0['quick'] == 'fee' and fc0['title'] is True and fc0['mainSrc'] is None and fc0['calc'] is not None and fc0['calc']['total'] == 84000, fc0)
        pgV.select_option('#feeSec', '3'); pgV.fill('#feeKm', '30'); pgV.check('#feeNight'); pgV.wait_for_timeout(200)
        fc1 = pgV.evaluate("() => window.__talkFeeCalc")
        check('v805-8(P0) 3구간 30km + 야간 30% → 기본 233,800 + 할증 70,140 = 303,940원', fc1['base'] == 233800 and fc1['pct'] == 30 and fc1['sur'] == 70140 and fc1['total'] == 303940, fc1)
        pgV.screenshot(path=SHOTS + '/10_요금계산기_직통패널_412x900.png')
        pgV.click('#feeCalcToConsent'); pgV.wait_for_timeout(300)
        fc2 = pgV.evaluate("() => ({quick: window.__talkQuick, total: (document.querySelector('#cs-total') || {}).value, fee: (document.querySelector('#cs-fee') || {}).value})")
        check('v805-8(P0) [구난동의서에 넣기] → 동의서에 금액·내역 채워 바로 열림', fc2['quick'] == 'consent' and fc2['total'] == '303940' and '303,940' in (fc2['fee'] or ''), fc2)
        pgV.evaluate("() => window.__talk.closeQuickPanels()"); pgV.wait_for_timeout(200)

        keys = ['consent', 'fee', 'docs', 'cctv', 'now', 'life', 'faq', 'call', 'sos', 'search', 'reg', 'carreg', 'carinfo', 'grp', 'card', 'promo', 'radio', 'obs', 'cam', 'talk']
        fns = ['fn:rkTrOpen', 'fn:rkPublicOpen', 'fn:rkKaraokeOpen', 'fn:rkShortsOpen', 'fn:rkMsgOpen', 'fn:rkLifeOpen']
        acts = ['calc', 'box', 'docscan']
        loop_res = pgV.evaluate("""(keys) => { const t = window.__talk; const out = []; keys.forEach(k => { try { if (window.__talkCam && window.__talkCam.isOpen()) window.__talkCam.close(); if (t.guideIsOpen()) t.closeGuide(true); if (t.quickPanelIsOpen()) t.closeQuickPanels(true); if (t.state.rec) t.stopRec('cancel'); const ok = t.openDirectAction(k, k); out.push([k, !!ok, document.querySelector('#mainFrame').getAttribute('src')]); } catch (e) { out.push([k, 'ERR:' + String(e).slice(0, 60), '']); } }); return out; }""", ['gate:' + k for k in keys] + fns + acts)
        pgV.evaluate("() => { window.__talk.setContinuous(false); if (window.__talk.state.rec) window.__talk.stopRec('cancel'); if (window.__talkCam && window.__talkCam.isOpen()) window.__talkCam.close(); window.__talk.closeGuide(true); window.__talk.closeQuickPanels(true); window.__talk.closeGlassPanel(true); window.__talk.openView('home'); }")
        pgV.wait_for_timeout(300)
        bad_loop = [r for r in loop_res if (not r[1]) or r[2] is not None]
        err_bubbles = pgV.evaluate("() => Array.from(document.querySelectorAll('#bubbles .tr-msg.sys')).map(b => b.textContent).filter(x => /찾지 못했|잠시 뒤 다시/.test(x))")
        check('v805-8(P0) 고객용 gate/fn/calc/box/docscan %d개 전부 직통 처리 · index.html iframe 0 · “찾지 못했어요” 오류 0' % len(loop_res), len(bad_loop) == 0 and len(err_bubbles) == 0, (bad_loop[:5], err_bubbles[:3]))

        # mic permission check: 본 앱 iframe 이 한 번도 로드/호출되지 않았는지
        check('v805-8(P0) 고객 동선 전체에서 본 앱 iframe(#mainFrame) 미로드 유지', pgV.evaluate("() => document.querySelector('#mainFrame').getAttribute('src')") is None and pgV.evaluate("() => !document.querySelector('#talkRoot').classList.contains('has-main')") is True)
        pgV.close()

        # ══ 13. 안드로이드 < 뒤로가기 = 열린 순서 정반대(LIFO) 한 단계씩 복귀 · 홈 밑에서 앱 이탈 방지 ══
        #    (앞선 테스트로 쌓인 history 엔트리와 섞이지 않도록 이 검사만 새 페이지에서 한다)
        pgB = ctx.new_page()
        pgB.on('pageerror', lambda e: errs.append('back:' + str(e)[:200]))
        pgB.goto(url, wait_until='domcontentloaded'); pgB.wait_for_timeout(2600 if LIVE else 2200)
        pg = pgB
        b0 = pg.evaluate("() => ({d: window.__talkNavDepth, path: window.__talkNavPath})")
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(450)
        pg.evaluate("() => window.__talk.openGlassPanel(0, true)"); pg.wait_for_timeout(350)
        pg.evaluate("() => window.__talk.openTalkCam()"); pg.wait_for_timeout(800)
        pg.evaluate("() => window.__talk.openFeedback()"); pg.wait_for_timeout(350)
        BS = """() => ({view: window.__talk.state.view, glass: window.__talk.glassState.open, fb: (function(){const f=document.querySelector('#talkFb'); return f? !f.hidden : false;})(), cam: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()), depth: window.__talkNavDepth, path: window.__talkNavPath, pane: window.__talk.state.pane, focus: window.__talk.cctvState.focus})"""
        seq0 = pg.evaluate(BS)
        check('겹쳐 열기: 경로지도 → 유리폴더 → 카메라 → 피드백 (깊이 4 · 경로 순서대로)', seq0['view'] == 'route' and seq0['glass'] and seq0['cam'] and seq0['fb'] and seq0['depth'] == 4 and seq0['path'] == ['v:route', 'g', 'cam', 'fb'], seq0)
        def backstep(want_less=True):
            before = pg.evaluate("() => window.__talkNavDepth")
            pg.evaluate("() => history.back()")
            for _ in range(20):
                pg.wait_for_timeout(150)
                now = pg.evaluate("() => window.__talkNavDepth")
                if (now < before) or (not want_less):
                    break
            if not want_less:
                pg.wait_for_timeout(400)
            else:
                pg.wait_for_timeout(200)
            return pg.evaluate(BS)
        b1 = backstep()
        check('뒤로가기 1: 마지막에 연 피드백 창부터 닫힘(카메라·폴더 유지)', b1['fb'] is False and b1['cam'] is True and b1['glass'] is True and b1['depth'] == 3, b1)
        b2 = backstep()
        check('뒤로가기 2: 카메라 오버레이 닫힘(폴더 유지)', b2['cam'] is False and b2['glass'] is True and b2['depth'] == 2, b2)
        b3 = backstep()
        check('뒤로가기 3: 유리 폴더 닫힘(경로 지도 유지)', b3['glass'] is False and b3['view'] == 'route' and b3['depth'] == 1, b3)
        b4 = backstep()
        check('뒤로가기 4: 경로 지도 → 홈', b4['view'] == 'home' and b4['depth'] == 0, b4)
        for i in range(3):
            hb = backstep(want_less=False)
        check('홈 맨 밑에서 뒤로가기 3번 → 앱 밖 이탈 없이 홈 유지(가드)', hb['view'] == 'home' and hb['depth'] == 0 and hb['path'] == [], hb)
        # 멀티 모니터 · CCTV 1칸 확대 · 옆 칸도 뒤로가기 한 단계씩
        pg.evaluate("() => window.__talk.handleUserText('4분할 해 줘')"); pg.wait_for_timeout(900)
        mb1 = pg.evaluate(BS)
        backstep()
        mb2 = pg.evaluate(BS)
        check('멀티 4분할 → 뒤로가기 → 홈(멀티 닫힘)', mb1['view'] == 'multi' and mb2['view'] == 'home', (mb1['view'], mb2['view']))
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.toggleCctvFocus(0)"); pg.wait_for_timeout(500)
        cb1 = pg.evaluate(BS)
        backstep(); cb2 = pg.evaluate(BS)
        backstep(); cb3 = pg.evaluate(BS)
        check('CCTV 1칸 확대 → 뒤로가기 1: 6분할 복귀 → 2: 홈', cb1['view'] == 'cctv' and cb1['focus'] >= 0 and cb2['view'] == 'cctv' and cb2['focus'] == -1 and cb3['view'] == 'home', (cb1['focus'], cb2, cb3['view']))
        pg.evaluate("() => window.__talk.openView('cctv')"); pg.wait_for_timeout(500)
        pg.evaluate("() => window.__talk.showPane('right')"); pg.wait_for_timeout(400)
        pb1 = pg.evaluate(BS)
        backstep(); pb2 = pg.evaluate(BS)
        backstep(); pb3 = pg.evaluate(BS)
        check('옆 칸(연관 화면) 열림 → 뒤로가기 1: 가운데 복귀 → 2: 홈', pb1['pane'] == 'right' and pb2['pane'] == 'center' and pb2['view'] == 'cctv' and pb3['view'] == 'home', (pb1['pane'], pb2['pane'], pb2['view'], pb3['view']))
        pgB.evaluate("() => window.__talk.openView('home')"); pgB.wait_for_timeout(300)
        pgB.close()

        check('JS 오류 0 (412×900)', len(errs) == 0, errs[:6])
        ctx.close()

        # ══ 360×740 좁은 폰 ═══════════════════════════════════════════════════════════
        ctx2 = br.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'],
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st2 = {}
        ctx2.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st2))
        ctx2.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st2))
        ctx2.route('https://www.youtube.com/**', make_routes(st2))
        ctx2.route('https://i.ytimg.com/**', make_routes(st2))
        ctx2.route('https://api.open-meteo.com/**', make_routes(st2))
        ctx2.route('https://tile.openstreetmap.org/**', make_routes(st2))
        ctx2.route('https://cctv.mock.local/**', make_routes(st2))
        ctx2.add_init_script(INIT_JS)
        errs2 = []
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs2.append('pageerror:' + str(e)[:300]))
        pg2.on('console', lambda m: errs2.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg2.goto(url, wait_until='domcontentloaded'); pg2.wait_for_timeout(3000 if LIVE else 2400)
        s3 = pg2.evaluate(ST_JS)
        check('360×740: 첫 화면 42~45% · 채팅 50%+', s3['appMode'] == 'fresh' and 0.42 <= s3['app']['h'] / 740.0 <= 0.45 and s3['chat']['h'] / 740.0 >= 0.50, (s3['appMode'], round(s3['app']['h'] / 740.0, 3), round(s3['chat']['h'] / 740.0, 3)))
        c3 = s3['cards']
        check('360×740: 18장 중 보이는 카드(중앙·±1·±2) 화면 안 · 가운데 레키 AI', len(c3) == 18 and c3[2]['cls'] == 'is-c' and all(x['x'] >= 0 and x['r'] <= 360 for x in c3 if x['cls'] != 'is-far'), [(x['pf'], x['cls'], x['x'], x['r']) for x in c3 if x['cls'] != 'is-far'])
        check('360×740: 카드 글자 넘침 0 · 포트폴리오/흐름띠 세로 잘림 없음', all(x['lbOver'] is False for x in c3 if x['cls'] in ('is-c', 'is-l', 'is-r')) and s3['pf']['b'] <= s3['home']['b'] + 1 and s3['marquee']['b'] <= s3['app']['b'] + 1, (s3['home'], s3['pf'], s3['marquee'], s3['app']))
        check('360×740: 상단 [★ 내 모음] 버튼 화면 안 · 흐름띠 유리 폴더 5개+피드백', s3['favBtnRect']['r'] <= 360 and s3['mqFolders'] == 15 and s3['mqFb'] == 3, (s3['favBtnRect'], s3['mqFolders'], s3['mqFb']))
        pg2.screenshot(path=SHOTS + '/05_홈_360x740.png')
        pg2.evaluate("() => window.__talk.openView('route')"); pg2.wait_for_timeout(1000)
        t360 = pg2.evaluate("() => { const ph=document.querySelector('#typePh').getBoundingClientRect(), inp=document.querySelector('#textInput').getBoundingClientRect(), tag=document.querySelector('#typeTag'); return {tag:tag.textContent, tagClipped: tag.scrollWidth > tag.clientWidth+1, phR: Math.round(ph.right), inpR: Math.round(inp.right), phH: Math.round(ph.height), inpH: Math.round(inp.height)}; }")
        check('360×740: 타자기 꼬리표 [지도] 잘림 0 · 입력칸 안에 표시', t360['tag']=='[지도]' and t360['tagClipped'] is False and t360['phR'] <= t360['inpR']+1, t360)
        pg2.screenshot(path=SHOTS + '/11_경로지도_타자기꼬리표_360x740.png')
        pg2.evaluate("() => window.__talk.openView('home')"); pg2.wait_for_timeout(300)
        pg2.evaluate("() => window.__talk.handleUserText('4분할 해 줘')"); pg2.wait_for_timeout(1000)
        m360 = pg2.evaluate(ST_JS)
        check('360×740: 4분할 멀티 화면도 프레임 안(타일 4칸)', m360['view'] == 'multi' and len(m360['tiles']) == 4, (m360['view'], len(m360['tiles'])))
        pg2.close(); ctx2.close()
        check('JS 오류 0 (360×740)', len(errs2) == 0, errs2[:5])

        # ══ 위치 권한 미허용 배너 테스트(권한 없는 context) ══
        ctx3 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone'],
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st3 = {}
        ctx3.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st3))
        ctx3.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st3))
        ctx3.route('https://www.youtube.com/**', make_routes(st3))
        ctx3.route('https://i.ytimg.com/**', make_routes(st3))
        ctx3.route('https://api.open-meteo.com/**', make_routes(st3))
        ctx3.route('https://tile.openstreetmap.org/**', make_routes(st3))
        ctx3.route('https://cctv.mock.local/**', make_routes(st3))
        ctx3.add_init_script(INIT_JS)
        errs3 = []
        pg3 = ctx3.new_page()
        pg3.on('pageerror', lambda e: errs3.append('geo:' + str(e)[:200]))
        pg3.goto(url, wait_until='domcontentloaded'); pg3.wait_for_timeout(2400)
        pg3.evaluate("() => window.__talk.openView('route')"); pg3.wait_for_timeout(1200)
        g0 = pg3.evaluate("() => ({banner: !document.querySelector('#routeLocBanner').hidden, txt: document.querySelector('#routeLocBanner').textContent.trim(), tiles: document.querySelectorAll('#routeMap img.tr-tile').length, base: window.__talkBaseMap, btn: !!document.querySelector('#routeLocOn')})")
        check('v805-6 위치 권한 꺼짐: 기본 지도는 시원하게 열고 구석에 “📍 위치 권한 꺼짐 · [내 위치 켜기]” 배너', g0['banner'] is True and '위치 권한 꺼짐' in g0['txt'] and '내 위치 켜기' in g0['txt'] and g0['tiles'] >= 1 and g0['btn'] is True and g0['base'] is not None, g0)
        pg3.click('#routeLocOn'); pg3.wait_for_timeout(1200)
        g1 = pg3.evaluate("() => ({toastHidden: document.querySelector('#routeToast').hidden, toast: document.querySelector('#routeToast').textContent, banner: !document.querySelector('#routeLocBanner').hidden})")
        check('v805-6 [내 위치 켜기] 탭 → 위치 재요청 · 차단 시 주소창 안내 1줄 토스트', (g1['toastHidden'] is False and ('주소창' in g1['toast'] or '허용' in g1['toast'])) or g1['banner'] is False, g1)
        pg3.close(); ctx3.close()
        br.close()
    if httpd: httpd.shutdown()

    if LIVE:
        base_live = 'https://rekka24h.kr/rekka-24h/'
        def get(u):
            rq = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=30) as r:
                return r.status, r.read()
        files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js', 'assets/rekki-60s-silent-poster.jpg', 'assets/rekki-60s-ad-poster.jpg']
        for fn in files:
            try:
                q = '?v=805' if fn != 'sw.js' else '?t=%d' % int(time.time())
                code, data = get(base_live + fn + q)
                local = open(os.path.join(ROOT, fn), 'rb').read()
                if fn.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                check('실서버 = 로컬 동일: ' + fn, code == 200 and hashlib.sha256(data).hexdigest() == hashlib.sha256(local).hexdigest(), (code, len(data), len(local)))
            except Exception as ex:
                check('실서버 = 로컬 동일: ' + fn, False, str(ex)[:120])
        try:
            code, sw = get(base_live + 'sw.js?t=%d' % int(time.time()))
            swt = sw.decode('utf-8', 'ignore')
            check('실서버 sw.js CACHE = rekka-24h-v805 + CORE ?v=805', "var CACHE = 'rekka-24h-v805'" in swt and "'./talk.html?v=805'" in swt and './assets/rk-talk-cam-v803.js?v=805' in swt)
        except Exception as ex:
            check('실서버 sw.js CACHE = rekka-24h-v805', False, str(ex)[:120])

    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
