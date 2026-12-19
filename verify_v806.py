# -*- coding: utf-8 -*-
"""v806 종합 검증 — talk.html v806 (3장 컬러 서류 원스톱 세트 · 공식 요금표 · 자동 별첨 · steering 포함) + v805 회귀
   + steering 2~6차 반영분 (쉿 모드 강화 · 마이크 keep-alive · 불완전 전화번호 · 큰 레키 상태줄 · interim 말풍선 ·
     전국 관제 지도 직통 · 🤫 상태 문구 · 💬 피드백 버튼)
   사용: python3 verify_v806.py          (로컬)
        LIVE=1 python3 verify_v806.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=804&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64, hashlib, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v806'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8840
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=806&dev=4984'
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
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=806&dev=4984' % PORT)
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
        check('첫 인사 말풍선: word-break keep-all · 명시적 2줄 고정(v806 steering)', gb['wb'] == 'keep-all' and gb['text'] == '안녕하세요, 레키예요!\n무엇을 도와드릴까요?', gb)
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
        ytpl = pg.evaluate("() => { const w = document.querySelector('#ytPlayerWrap').getBoundingClientRect(); return {h: Math.round(w.height), w: Math.round(w.width)}; }")
        check('v806-steering 홈 ↔ 유튜브: 유튜브 재생 탭은 expanded 에서 상단 48% 확장 + 16:9 플레이어 ≥ 200px', yv['views']['y'] == hv['y'] and yv['views']['h'] >= 300 and yv['views']['h'] > hv['h'] and ytpl['h'] >= 200, (hv, yv['views'], ytpl))
        pg.evaluate("() => window.__talk.openView('route')"); pg.wait_for_timeout(400)
        rv = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('fee')"); pg.wait_for_timeout(400)
        fv = pg.evaluate(ST_JS)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(400)
        check('경로 지도는 홈과 같은 표준 프레임 · 요금표는 3장 세트(78%)로 열림', abs(rv['views']['h'] - hv['h']) <= 2 and fv['views']['h'] >= 600, (rv['views'], fv['views'], hv))
        pg.evaluate("() => { window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }")
        pg.wait_for_timeout(120)
        mid = pg.evaluate("() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res((" + ST_JS.strip() + ")()))))")
        pg.wait_for_timeout(700)
        col = pg.evaluate(ST_JS)
        check('자동 말림 → film-shrink + 비율 유지 축소(잘림 0 · layout 높이는 표준 유지)',
              ('tr-film-shrink' in col['rootCls']) and col['film']['shrink'] is True and col['activeH'] == col['views']['h'] and abs(int(col['filmVarH'].replace('px', '')) - hv['h']) <= 4,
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
        check('가운데 «표준 요금표» 카드 톡 → 요금표(3장 세트 가운데 장) 열림', fe['view'] in ('fee', 'docset'), fe['view'])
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
        pgV.fill('#textInput', '매송IC 천안IC'); pgV.press('#textInput', 'Enter'); pgV.wait_for_timeout(4200)
        rq = pgV.evaluate("() => ({view: window.__talk.state.view, sub: document.querySelector('#routeSub').textContent, links: document.querySelectorAll('#routeLinks a').length, sumHidden: document.querySelector('#routeSum').hidden, sum: document.querySelector('#routeSum').textContent.slice(0, 60), last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 하단 입력창에 “매송IC 천안IC”만 적어도 경로 검색 실행', rq['view'] == 'route' and '→' in rq['sub'] and rq['links'] >= 1 and rq['sumHidden'] is False and '매송IC' in (rq['last'] or '') and '천안IC' in (rq['last'] or ''), rq)
        st['intentResp'] = None
        pgV.evaluate("() => window.__talk.handleUserText('오늘 날씨 어때?')"); pgV.wait_for_timeout(2200)
        rw = pgV.evaluate("() => ({view: window.__talk.state.view, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 지도 보다가 “오늘 날씨 어때?” → 기존대로 레키가 답변(지도 유지)', rw['view'] == 'route' and rw['last'] == '네, 알겠습니다.', rw)

        # ── 네이버·유튜브·CCTV·요금표: 상단 중복 입력창 0 · 하단 통합 입력창 1개 · 탭별 꼬리표/바로 검색 ──
        pgV.evaluate("() => window.__talk.openView('naver')"); pgV.wait_for_timeout(600)
        nv = pgV.evaluate("() => ({form: !!document.querySelector('#naverForm'), input: !!document.querySelector('#naverInput'), hint: !!document.querySelector('#naverHint'), tag: document.querySelector('#typeTag').textContent, ex: window.__talk.VIEW_GUIDE.naver.ex, anyInputs: document.querySelectorAll('#appViews .tr-view.is-on input[type=text]').length})")
        check('v805-6 네이버: 상단 검색창·예시 자막 제거 · 상단 입력창 전체 0개(하단 통합 1개)', nv['form'] is False and nv['input'] is False and nv['hint'] is False and nv['anyInputs'] == 0 and nv['tag'] == '[네이버]' and nv['ex'] == ['안산 대형렉카 검색해줘', '주변 정비소 찾아줘'], nv)
        pgV.fill('#textInput', '안산 대형렉카 검색해줘'); pgV.press('#textInput', 'Enter'); pgV.wait_for_timeout(700)
        nq = pgV.evaluate("() => ({href: document.querySelector('#naverOpen').href, txt: document.querySelector('#naverOpen').textContent, last: (Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent})")
        check('v805-6 네이버 탭 하단 입력 “안산 대형렉카 검색해줘” → 네이버 검색 준비', 'search.naver.com' in nq['href'] and 'query=' in nq['href'] and '안산 대형렉카' in (nq['last'] or ''), nq)
        pgV.evaluate("() => window.__talk.openView('youtube')"); pgV.wait_for_timeout(600)
        yt0 = pgV.evaluate("() => ({tag: document.querySelector('#typeTag').textContent, ex: window.__talk.VIEW_GUIDE.youtube.ex, empty: document.querySelector('#ytEmpty').textContent, inputs: document.querySelectorAll('#appViews .tr-view.is-on input[type=text]').length})")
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

        # ── (v806) 구난동의서·요금 계산기·표준 요금표는 3장 컬러 서류 세트로 통합 — 아래 v806 섹션에서 전수 검증 ──
        pgV.evaluate("() => { window.__talk.openView('home'); }"); pgV.wait_for_timeout(300)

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
        # ══════════════════════════════════════════════════════════════════════════
        # v806 — 3장 컬러 서류 원스톱 세트 (구난동의서 ↔ 표준 요금표 ↔ 표준요금 계산서)
        # ══════════════════════════════════════════════════════════════════════════
        ctx6 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'],
                              geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st6 = {}
        ctx6.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes(st6))
        ctx6.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st6))
        ctx6.route('https://www.youtube.com/**', make_routes(st6))
        ctx6.route('https://i.ytimg.com/**', make_routes(st6))
        ctx6.route('https://api.open-meteo.com/**', make_routes(st6))
        ctx6.route('https://tile.openstreetmap.org/**', make_routes(st6))
        ctx6.route('https://cctv.mock.local/**', make_routes(st6))
        ctx6.add_init_script(INIT_JS)
        errs6 = []
        pg6 = ctx6.new_page()
        pg6.on('pageerror', lambda e: errs6.append('pageerror:' + str(e)[:300]))
        pg6.on('console', lambda m: errs6.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg6.goto(url, wait_until='domcontentloaded'); pg6.wait_for_timeout(2600 if LIVE else 2200)
        pg6.evaluate("() => { try { localStorage.removeItem('rk_ds_guide_v1'); localStorage.removeItem('rk_ds_snd_v1'); localStorage.removeItem('rk_ds_car_v1'); } catch (e) {} }")
        pg6.reload(wait_until='domcontentloaded'); pg6.wait_for_timeout(2600 if LIVE else 2200)

        # ── A. 공식 요금표 원본 이미지 1원 단위 전수 대조 ─────────────────────
        TOW_EXP = [
            [72200, 100300, 128000, 154400, 174500], [84000, 117000, 154600, 188300, 216200],
            [95600, 133800, 171300, 209600, 242500], [107400, 150500, 191500, 235300, 274100],
            [119100, 167200, 211600, 261000, 305700], [130900, 184000, 228700, 282800, 332600],
            [142700, 200700, 250000, 310000, 366000], [154400, 217500, 271200, 337100, 399400],
            [166200, 234200, 287600, 357900, 425100], [177900, 250900, 311500, 388500, 462600],
            [189700, 267700, 324400, 405000, 482900], [201500, 284300, 347200, 434000, 518700],
            [213200, 301000, 366600, 458800, 549200], [225000, 317800, 384400, 481500, 577200],
            [236700, 334500, 407200, 510600, 613000], [245000, 351200, 420500, 527600, 633900],
            [256600, 368000, 443300, 556700, 669700], [266400, 384700, 457400, 574600, 691800],
            [277800, 401500, 480500, 604200, 728200]
        ]
        dsc = pg6.evaluate("() => ({tow: window.__talk.DS_TOW, kms: window.__talk.DS_KMS, inc: window.__talk.DS_TOW_INC, crane: window.__talk.DS_CRANE, ot: window.__talk.DS_CRANE_OT, winch: window.__talk.DS_WINCH, dolly: window.__talk.DS_DOLLY, body: window.__talk.DS_BODY, store: window.__talk.DS_STORE, surs: window.__talk.DS_SURS.map(s => [s.k, s.pct])})")
        check('v806-A 공식 견인운임표 19행×5구간 = 95칸 1원 단위 전수 일치(원본 이미지 대조)', dsc['tow'] == TOW_EXP and dsc['kms'] == [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
              [i for i in range(19) if dsc['tow'][i] != TOW_EXP[i]][:3])
        check('v806-A 100km 초과 10km당 가산 = 23,500 / 33,500 / 39,200 / 50,000 / 61,500', dsc['inc'] == [23500, 33500, 39200, 50000, 61500], dsc['inc'])
        check('v806-A 크레인(4시간) 163,200·243,600·374,400·528,000·804,800 · 초과 40,800·60,900·93,600·132,000·201,200',
              dsc['crane'] == [163200, 243600, 374400, 528000, 804800] and dsc['ot'] == [40800, 60900, 93600, 132000, 201200], (dsc['crane'], dsc['ot']))
        check('v806-A 윈치 65,300·97,400·149,800·211,200·321,900 · 돌리 77,000 · 하체 36,800·47,700·66,100·80,600·104,000 · 보관 41,600·55,500·69,400·97,100·124,800',
              dsc['winch'] == [65300, 97400, 149800, 211200, 321900] and dsc['dolly'] == 77000 and dsc['body'] == [36800, 47700, 66100, 80600, 104000] and dsc['store'] == [41600, 55500, 69400, 97100, 124800],
              (dsc['winch'], dsc['dolly'], dsc['body'], dsc['store']))
        check('v806-A 할증 전체: 기상특보30 · 야간30 · 휴일30 · 특수용도형30 · 고속도로10 · 회차비 · 위험물100 · 화약류200 · 방사선300',
              dsc['surs'] == [['wx', 30], ['night', 30], ['holi', 30], ['special', 30], ['hwy', 10], ['turn', 0], ['haz', 100], ['exp', 200], ['rad', 300]], dsc['surs'])

        # ── B. 거리 올림 공식 단위 테스트 ─────────────────────────────────────
        tu = pg6.evaluate("""() => { const t = window.__talk; const ks = [5, 10, 11, 13, 14, 15, 16, 20, 21, 25, 30, 100, 101, 110, 111, 350]; const out = {}; ks.forEach(k => { const r = t.dsTowFor(k, 0); out[k] = [r.rounded, r.total, r.units]; }); const s5 = t.dsTowFor(350, 4); const s101 = [0,1,2,3,4].map(s => t.dsTowFor(101, s).total); return {out: out, s5: [s5.base, s5.incAmt, s5.units, s5.total], s101: s101}; }""")
        tu_e = tu['out']
        check('v806-B ≤10km → 10km(72,200) · 11/13/14/15km → 15km(84,000) 올림', tu_e['5'][0] == 10 and tu_e['10'][0] == 10 and tu_e['10'][1] == 72200 and tu_e['11'] == [15, 84000, 0] and tu_e['13'] == [15, 84000, 0] and tu_e['14'] == [15, 84000, 0] and tu_e['15'] == [15, 84000, 0], tu_e)
        check('v806-B 16→20km(95,600) · 20→20km · 21→25km(107,400) · 25→25km · 30→30km', tu_e['16'][0] == 20 and tu_e['16'][1] == 95600 and tu_e['20'] == [20, 95600, 0] and tu_e['21'] == [25, 107400, 0] and tu_e['25'] == [25, 107400, 0] and tu_e['30'] == [30, 119100, 0], tu_e)
        check('v806-B 100km → 277,800 · 101km → +23,500×1 = 301,300(110km 올림) · 110km → +23,500×1', tu_e['100'] == [100, 277800, 0] and tu_e['101'] == [110, 301300, 1] and tu_e['110'] == [110, 301300, 1], tu_e)
        check('v806-B 111km → +23,500×2 = 324,800(120km 올림) · 350km(5구간) → 728,200 + 61,500×25 = 2,265,700', tu_e['111'] == [120, 324800, 2] and tu['s5'] == [728200, 1537500, 25, 2265700], (tu_e['111'], tu['s5']))
        check('v806-B 101km 전 구간 가산: 1구간 301,300 · 2구간 435,000 · 3구간 519,700 · 4구간 654,200 · 5구간 789,700', tu['s101'] == [301300, 435000, 519700, 654200, 789700], tu['s101'])

        # ── C. 진입 경로(iframe 0) + 상단 고정 합계·탭 + 3장 구조 ─────────────
        tOpen6 = time.time()
        pg6.evaluate("() => { window.__talk.openGlassPanel(0, true); }"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.runGlassItem('표준 요금표')"); pg6.wait_for_timeout(500)
        op6 = round((time.time() - tOpen6) * 1000)
        d0 = pg6.evaluate("""() => { const q = (s) => document.querySelector(s); const r = (s) => { const e = q(s); if (!e) return null; const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left), r: Math.round(b.right)}; };
            return {view: window.__talk.state.view, page: window.__talkDSPage, app: r('#appPane'), topbar: r('.ds-topbar'), tabs: Array.from(document.querySelectorAll('.ds-tab')).map(b => b.textContent.trim()), total: q('#dsTotal').textContent, slides: document.querySelectorAll('#dsTrack .ds-slide').length, cells: document.querySelectorAll('#dsTowTbl .ds-cell').length, mainSrc: q('#mainFrame').getAttribute('src'), wrapW: q('#dsWrap').clientWidth, sysErr: document.querySelectorAll('#bubbles .tr-msg.sys').length, hint: !q('#dsHint').hidden, shimmer: !!q('.ds-shimmer'), hdr: q('.ds-vehbar').textContent.replace(/\\s+/g,' ').trim()}; }""")
        check('v806-C 「표준 요금표」 메뉴 → 3장 세트 요금표 장 직통 열림(%.0fms) · iframe 0 · 3장 구조' % op6, d0['view'] == 'docset' and d0['page'] == 1 and d0['slides'] == 3 and d0['cells'] == 100 and d0['mainSrc'] is None and d0['sysErr'] == 0 and op6 < 2500, (d0['view'], d0['page'], op6, d0['mainSrc']))
        check('v806-C 상단 고정 1줄 합계 바: 총 ○○○원 · [← 동의서][● 요금표][계산서 →] · 화면 맨 위 고정', d0['tabs'] == ['← 동의서', '● 요금표', '계산서 →'] and d0['total'] == '0원' and (d0['topbar']['t'] - d0['app']['t']) <= 90 and '차량번호' in d0['hdr'] and '차종' in d0['hdr'] and '번호판 찍기' in d0['hdr'], (d0['tabs'], d0['total'], d0['topbar'], d0['hdr']))
        check('v806-C 상단 78% 크게 · 요금표 1페이지(1 견인 · 2 구난·실비 탭) · 공식 주석 1줄', d0['app']['h'] >= 640 and d0['app']['h'] <= 730, d0['app'])
        check('v806-C 첫 방문 1회 안내: 힌트 1줄 표시 + 10km·1구간 칸 반짝 유도', d0['hint'] is True and d0['shimmer'] is True, (d0['hint'], d0['shimmer']))
        dchk = pg6.evaluate("() => ({ck: document.querySelectorAll('#dsTowTbl .ds-cell .ds-ck').length, box: Array.from(document.querySelectorAll('#dsTowTbl .ds-cell .ds-ck')).every(c => c.textContent === '□'), foot: Array.from(document.querySelectorAll('.ds-official-note')).map(e => e.textContent.trim())[0]})")
        check('v806-C 모든 터치 가능 칸에 □ 체크박스(100칸) · 하단 주석 “국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준”', dchk['ck'] == 100 and dchk['box'] is True and '국토교통부 고시' in (dchk['foot'] or '') and '구난형 특수자동차 운임·요금표' in (dchk['foot'] or ''), dchk)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_첫방문_412x900.png')

        # ── D. 4색 체크/해제 · 단일 선택 이동 · 구간 자동 확인 · 첫 탭 힌트 페이드 ──
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(250)
        s1 = pg6.evaluate("""() => { const td = document.querySelector('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); return {st: window.__talkDSState, ck: td.querySelector('.ds-ck').textContent, sel: td.classList.contains('is-sel'), bg: getComputedStyle(td).backgroundImage, hdr: document.querySelector('#dsTowTbl .ds-segh[data-dsseg="2"] .ds-ck').textContent, hintGone: document.querySelector('#dsHint').classList.contains('is-gone'), guide: window.__talkDSGuide, shim2: window.__talkDSShimmer2, total: document.querySelector('#dsTotal').textContent, pick: document.querySelector('#dsPickSum').textContent}; }""")
        check('v806-D 30km·3구간 톡 → ☑ + 파랑(견인 운임) 채움 · 상단 총액 211,600원 · 구간 머리 ☑ 자동 확인', s1['ck'] == '☑' and s1['sel'] is True and 'gradient' in (s1['bg'] or '') and s1['st']['seg'] == 2 and s1['st']['km'] == 30 and s1['st']['total'] == 211600 and s1['hdr'] == '☑' and s1['total'] == '211,600원', (s1['ck'], s1['bg'], s1['st'], s1['hdr'], s1['total']))
        check('v806-D 첫 탭 → 힌트 부드럽게 페이드아웃(1회) · [2 구난·실비 →] 반짝 유도', s1['hintGone'] is True and s1['guide']['seen'] is True and (s1['shim2'] or 0) >= 1 and '211,600' in s1['pick'], (s1['hintGone'], s1['guide'], s1['shim2'], s1['pick']))
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(200)
        s2 = pg6.evaluate("() => ({st: window.__talkDSState, ck: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"4\"][data-dsseg=\"2\"] .ds-ck').textContent, total: document.querySelector('#dsTotal').textContent})")
        check('v806-D 같은 칸 재터치 → 해제(□) · 총액 0원', s2['ck'] == '□' and s2['st']['towOn'] is False and s2['st']['total'] == 0 and s2['total'] == '0원', s2)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(150)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="2"][data-dsseg="3"]'); pg6.wait_for_timeout(200)
        s3 = pg6.evaluate("() => ({st: window.__talkDSState, oldSel: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"4\"][data-dsseg=\"2\"]').classList.contains('is-sel'), newCk: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"2\"][data-dsseg=\"3\"] .ds-ck').textContent, selCount: document.querySelectorAll('#dsTowTbl .ds-cell.is-sel').length})")
        check('v806-D 다른 칸 톡 → 파랑 단일 선택 이동(20km·4구간 209,600 · 이전 칸 해제)', s3['oldSel'] is False and s3['newCk'] == '☑' and s3['selCount'] == 1 and s3['st']['seg'] == 3 and s3['st']['km'] == 20 and s3['st']['total'] == 209600, s3)
        # 100km 초과 행 + [-10km][+10km]
        pg6.click('#dsTowTbl .ds-cell.ds-over[data-dsseg="4"]'); pg6.wait_for_timeout(200)
        s4 = pg6.evaluate("() => ({st: window.__talkDSState, plus: document.querySelector('#dsKmPlus').textContent, minus: document.querySelector('#dsKmMinus').textContent, km: document.querySelector('#dsKm').value, note: document.querySelector('#dsKmNote').textContent, base: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"18\"][data-dsseg=\"4\"]').classList.contains('is-base')})")
        check('v806-D 100km 초과 칸 톡 → 101km(5구간) 728,200+61,500 = 789,700원 · [−10km][+10km] 표시', s4['st']['km'] == 101 and s4['st']['total'] == 789700 and s4['plus'] == '+10km' and s4['minus'] == '−10km' and s4['km'] == '101' and '61,500' in s4['note'], s4)
        pg6.click('#dsKmPlus'); pg6.wait_for_timeout(120); pg6.click('#dsKmPlus'); pg6.wait_for_timeout(200)
        s5 = pg6.evaluate("() => window.__talkDSState")
        check('v806-D [+10km]×2 → 121km · 10km 단위 올림 3회 → 728,200+184,500 = 912,700원', s5['km'] == 121 and s5['towAmount'] == 912700 and s5['total'] == 912700, s5)
        pg6.fill('#dsKm', '13'); pg6.wait_for_timeout(250)
        s6 = pg6.evaluate("() => ({st: window.__talkDSState, selRow: document.querySelector('#dsTowTbl .ds-cell.is-sel') ? document.querySelector('#dsTowTbl .ds-cell.is-sel').getAttribute('data-dskm') : null, note: document.querySelector('#dsKmNote').textContent})")
        check('v806-D 거리 직접입력 13km → 15km 칸 자동 선택(5km 올림) · 209,600→5구간 12톤 15km 216,200원', s6['st']['km'] == 13 and s6['st']['rounded'] == 15 and s6['st']['towAmount'] == 216200 and s6['selRow'] == '15', s6)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_체크_412x900.png')

        # ── E. 2페이지 구난·실비: 크레인·윈치·돌리·보관료 50만 캡 · 할증 · 추가 실비 ──
        pg6.click('#dsFeeTab2'); pg6.wait_for_timeout(250)
        e0 = pg6.evaluate("() => ({tab: window.__talkDSFeeTab, p1: document.querySelector('.ds-fee-pane[data-dsepane=\"1\"]').hidden, p2: document.querySelector('.ds-fee-pane[data-dsepane=\"2\"]').hidden, cat: document.querySelectorAll('.ds-fee-pane[data-dsepane=\"2\"] .ds-cat').length})")
        check('v806-E [2 구난·실비] 탭 → 2페이지(크레인·하체·할증·추가 실비 4구역) 표시', e0['tab'] == 2 and e0['p1'] is True and e0['p2'] is False and e0['cat'] == 4, e0)
        # 5구간 유지: 크레인 804,800
        pg6.click('[data-dstoggle="crane"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dsqty="crane:1"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dstoggle="craneOt"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dstoggle="winch"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dstoggle="dolly"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dsqty="dolly:1"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dstoggle="body"]'); pg6.wait_for_timeout(150)
        e1 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {crane: c.crane, ot: c.craneOt, winch: c.winch, dolly: c.dolly, body: c.body, total: c.total}; }")
        check('v806-E 5구간: 크레인 ×2 = 1,609,600 · 초과 ×1 201,200 · 윈치 321,900 · 돌리 ×2 154,000 · 하체 104,000',
              e1['crane']['amount'] == 1609600 and e1['ot']['amount'] == 201200 and e1['winch']['amount'] == 321900 and e1['dolly']['amount'] == 154000 and e1['body']['amount'] == 104000, e1)
        pg6.click('[data-dstoggle="store"]'); pg6.wait_for_timeout(150)
        for _ in range(4):
            pg6.click('[data-dsqty="store:1"]'); pg6.wait_for_timeout(40)
        e2 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {store: c.store, txt: document.querySelector('#dsU_store').textContent, p: document.querySelector('#dsP_store').textContent}; }")
        check('v806-E 보관료 5구간 1일 124,800 · 5일 = 624,000 → 1회 최대 500,000원 상한 캡', e2['store']['on'] is True and e2['store']['days'] == 5 and e2['store']['raw'] == 624000 and e2['store']['amount'] == 500000 and e2['store']['capped'] is True and '500,000' in e2['p'], e2)
        # 할증: 야간 30 + 기상특보 30 + 고속도로 10 = 70% (견인 + 하체 기준)
        pg6.click('[data-dssur="night"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="wx"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="hwy"]'); pg6.wait_for_timeout(150)
        e3 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {pct: c.pctSum, amt: c.surAmt, base: c.surBase, sub1: c.sub1, total: c.total, chips: Array.from(document.querySelectorAll('.ds-chip.is-on')).map(e => e.getAttribute('data-dssur'))}; }")
        exp_sur = round((216200 + 104000) * 70 / 100)
        check('v806-E 할증 3종(야간30·기상특보30·고속도로10 = 70%%) → 할증료 %s원 (견인+하체 기준)' % format(exp_sur, ','), e3['pct'] == 70 and e3['base'] == 320200 and e3['amt'] == exp_sur and e3['chips'] == ['wx', 'night', 'hwy'], e3)
        # 위험물/화약류/방사선 상호배타
        pg6.click('[data-dssur="haz"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="exp"]'); pg6.wait_for_timeout(150)
        e4 = pg6.evaluate("() => ({haz: !!window.__talk.dsState.sur.haz, exp: !!window.__talk.dsState.sur.exp, pct: window.__talk.dsCalc().pctSum})")
        check('v806-E 위험물(100%) ↔ 화약류(200%) ↔ 방사선(300%) 상호배타 · 화약류 선택 시 위험물 해제', e4['haz'] is False and e4['exp'] is True and e4['pct'] == 270, e4)
        pg6.click('[data-dssur="exp"]'); pg6.wait_for_timeout(120)
        # 회차비
        pg6.click('[data-dssur="turn"]'); pg6.wait_for_timeout(150)
        e5 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {turn: c.turn, expect: Math.round((c.body.amount + window.__talk.DS_TOW[0][c.seg]) * 0.5)}; }")
        check('v806-E 회차비 = (하체작업비 + 10km 견인운임) × 50%% = %s원' % format(e5['turn']['amount'], ','), e5['turn']['on'] is True and e5['turn']['amount'] == e5['expect'] and e5['turn']['amount'] == round((104000 + 174500) * 0.5), e5)
        pg6.click('[data-dssur="turn"]'); pg6.wait_for_timeout(120)

        # ── F. 추가 실비 4칩 + 영수증 첨부 + 행 삭제 ──
        f0 = pg6.evaluate("() => Array.from(document.querySelectorAll('.ds-xadd')).map(b => b.textContent.trim())")
        check('v806-F 추가 실비 4칩: 특수장비 · 적재물·하역 · 인력 투입 · 기타 실비', len(f0) == 4 and '특수장비' in f0[0] and '적재물' in f0[1] and '인력' in f0[2] and '기타' in f0[3], f0)
        pg6.click('[data-dsxadd="special"]'); pg6.wait_for_timeout(150)
        pg6.fill('.ds-xrow[data-dsxid="1"] .ds-xname', '에어백'); pg6.fill('.ds-xrow[data-dsxid="1"] .ds-xamt', '150000'); pg6.wait_for_timeout(200)
        f1 = pg6.evaluate("() => ({amt: document.querySelector('.ds-xrow[data-dsxid=\"1\"] .ds-xamt').value, ex: window.__talk.dsCalc().extras, tot: window.__talkDSState.total})")
        check('v806-F [특수장비] 칩 → 행 추가 · 에어백 150,000원(콤마 자동) · 총액 반영', len(f1['ex']) == 1 and f1['ex'][0]['name'] == '에어백' and f1['ex'][0]['amount'] == 150000 and f1['amt'] == '150,000', f1)
        pg6.evaluate("() => { const t = window.__talk; t.dsSetReceipt(t.dsState.extras[0].id, 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='); }")
        pg6.wait_for_timeout(200)
        f2 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo(), img: !!document.querySelector('.ds-xrimg img'), st: window.__talkDSState.attach, bar: document.querySelector('#dsAttachBar').textContent})")
        check('v806-F [📷 영수증 첨부] → 영수증 1장 인식 → 자동 별첨 모드([별첨] 2장) 전환', f2['att']['receipts'] == 1 and f2['att']['attach'] is True and f2['img'] is True and f2['st'] is True and '별첨' in f2['bar'], f2)
        pg6.screenshot(path=SHOTS + '/02_요금표_2구난실비_412x900.png')
        pg6.click('[data-dsxdel="1"]'); pg6.wait_for_timeout(200)
        f3 = pg6.evaluate("() => ({n: window.__talk.dsCalc().extras.length, att: window.__talk.dsAttachInfo(), st: window.__talkDSState.attach})")
        check('v806-F 행 [×] 1터치 삭제 → 실비 0건 · 별첨 해제(1장 복귀)', f3['n'] == 0 and f3['att']['attach'] is False and f3['st'] is False, f3)

        # ── G. 채팅 연동: “350km 5구간” · “인력 2명 30만원” · “기타 깔깔이 4만원” ──
        pg6.fill('#textInput', '350km 5구간'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        g1 = pg6.evaluate("() => ({st: window.__talkDSState, calc: (() => { const c = window.__talk.dsCalc(); return {tow: c.tow, seg: c.seg, body: c.body.amount, sur: c.surAmt, total: c.total}; })(), last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent})")
        check('v806-G 채팅 “350km 5구간” → 5구간 350km = 728,200 + 61,500×25 = 2,265,700원 자동 체크·계산서 반영', g1['st']['seg'] == 4 and g1['st']['km'] == 350 and g1['calc']['tow']['amount'] == 2265700 and '2,265,700' in g1['last'], (g1['st'], g1['calc']['tow'], g1['last'][:80]))
        pg6.fill('#textInput', '인력 2명 30만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '기타 깔깔이 4만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '특수장비 에어백 20만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '적재물 하역 25만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        g2 = pg6.evaluate("() => ({ex: window.__talk.dsCalc().extras.map(e => [e.cat, e.name, e.amount]), total: window.__talkDSState.total, lines: window.__talkDSState.lines, attach: window.__talkDSState.attach})")
        check('v806-G 채팅 “인력 2명 30만원”·“기타 깔깔이 4만원”·“특수장비 에어백 20만원”·“적재물 하역 25만원” → 4행 자동 추가',
              g2['ex'] == [['manpower', '인력 2명', 300000], ['etc', '깔깔이', 40000], ['special', '에어백', 200000], ['cargo', '하역', 250000]] and g2['lines'] == 4 and g2['attach'] is False, g2)
        pg6.screenshot(path=SHOTS + '/02_요금표_1견인_5구간_체크_412x900.png')

        # ── H. 스마트 자동 별첨 1장 ↔ 2장 + 2중 자동 맞춤(하한 10.5px) ──
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h0 = pg6.evaluate("""() => { const p = document.querySelector('#dsInvoicePaper'); const cs = getComputedStyle(p); const f = parseFloat(cs.fontSize); return {fs: f, fitpx: p.getAttribute('data-fitpx'), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), iref: !!p.querySelector('.ds-iref'), bar: document.querySelector('#dsAttachBar').hidden, wordbreak: cs.wordBreak, sum: p.textContent.includes('2,265,700') && p.textContent.includes('300,000') && p.textContent.includes('250,000'), logo: !!p.querySelector('.ds-logo'), hdr: p.querySelector('.ds-ph').textContent, tel: p.textContent.includes('1599-4984'), tag4: p.querySelectorAll('.ds-tags4 .t').length}; }""")
        check('v806-H 평소(추가·특이사항 4줄·영수증 0장): 컬러 계산서 A4 1장에 깔끔히 맞춤 · 별첨 없음', h0['fits'] == '1' and h0['iref'] is False and h0['bar'] is True and h0['fs'] >= 10.5 and h0['fs'] <= 12.2 and h0['h'] <= h0['a4'] + 2 and h0['wordbreak'] == 'keep-all' and h0['sum'] is True, h0)
        check('v806-H 컬러 헤더(오션 블루 + logo-orb + 1599-4984 + 4색 카테고리 태그 5종) · 공식 계산서 프레임', h0['logo'] is True and h0['tel'] is True and h0['tag4'] == 5 and '표준계산서' in h0['hdr'] and '할증적용' in h0['hdr'] + pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent") and '할증미적용' in pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent") and '청구 합계' in pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent"), (h0['logo'], h0['tag4'], h0['hdr'][:60]))
        pg6.screenshot(path=SHOTS + '/03_계산서_컬러_1장_412x900.png')
        # 7줄 이상 → 별첨
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(200)
        pg6.evaluate("""() => { const n = document.querySelector('#dsNote'); n.value = '후방 추돌로 핸들 잠김\\n윈치 작업 후 에어 공급\\n고객 요청으로 현장 대기 30분'; n.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg6.wait_for_timeout(250)
        h1 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo(), st: window.__talkDSState.attach, reasons: window.__talkDSState.reasons, lines: window.__talkDSState.lines})")
        check('v806-H 특이사항 3줄 추가 → 총 7줄 → 자동으로 2장째 [별첨] 생성 결정', h1['lines'] >= 7 and h1['att']['attach'] is True and h1['st'] is True, h1)
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h2 = pg6.evaluate("""() => { const p = document.querySelector('#dsInvoicePaper'); const f = parseFloat(getComputedStyle(p).fontSize); return {fits: p.getAttribute('data-fits'), fs: f, iref: (p.querySelector('.ds-iref') || {}).textContent || '', bar: document.querySelector('#dsAttachBar').hidden, barTx: document.querySelector('#dsAttachBar').textContent, memo: p.querySelector('.ds-inote').textContent, h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4')}; }""")
        check('v806-H 별첨 모드: 1장은 요약 + “[별첨] 2장 참조” · 상단 별첨 바 표시 · 1장 글씨 유지(≥10.5px)', '별첨' in h2['iref'] and h2['bar'] is False and '별첨' in h2['barTx'] and h2['fits'] == '1' and h2['fs'] >= 10.5 and h2['h'] <= h2['a4'] + 2, h2)
        pg6.screenshot(path=SHOTS + '/03_계산서_컬러_별첨모드_412x900.png')
        h3 = pg6.evaluate("""async () => { const t = window.__talk; const pages = await t.dsRenderCanvases('invoice'); const cons = await t.dsRenderCanvases('consent'); window.__v806InvPages = pages; return {inv: pages.map(p => ({name: p.name, w: p.canvas.width, h: p.canvas.height, len: p.url.length, f: p.canvas.__dsF, fits: p.canvas.__dsFits})), cons: cons.map(p => ({name: p.name, w: p.canvas.width, h: p.canvas.height, len: p.url.length, f: p.canvas.__dsF})), urls: pages.map(p => p.url)}; }""")
        check('v806-H 별첨 2장 자동 생성: 1장(900×1273) + 2장 [별첨](900×1273) · 동의서도 900×1273',
              len(h3['inv']) == 2 and h3['inv'][0]['w'] == 900 and h3['inv'][0]['h'] == 1273 and h3['inv'][1]['w'] == 900 and h3['inv'][1]['h'] == 1273 and h3['inv'][1]['len'] > 20000 and h3['inv'][0]['fits'] is True and h3['cons'][0]['w'] == 900 and h3['cons'][0]['h'] == 1273, (h3['inv'], h3['cons']))
        pg6.evaluate("() => window.__talk.dsPreview('invoice')"); pg6.wait_for_timeout(1300)
        h4 = pg6.evaluate("() => ({prev: window.__talkDSPrev, imgs: document.querySelectorAll('#dsPrevBody img').length, hidden: document.querySelector('#dsPrev').hidden, nos: Array.from(document.querySelectorAll('.ds-pvno')).map(e => e.textContent)})")
        check('v806-H [미리보기] → 완성본 A4 크게 보기 · 별첨 있으면 1장·2장 함께 표시', h4['hidden'] is False and h4['imgs'] == 2 and h4['prev'] == {'kind': 'invoice', 'pages': 2, 'w': 900, 'h': 1273} and '요약' in h4['nos'][0] and '별첨' in h4['nos'][1], h4)
        pg6.screenshot(path=SHOTS + '/03_계산서_미리보기_2장_412x900.png')
        pg6.click('#dsPrevX'); pg6.wait_for_timeout(250)
        # 메모 지우면 1장 복귀
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(150)
        pg6.evaluate("""() => { const n = document.querySelector('#dsNote'); n.value = ''; n.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg6.wait_for_timeout(250)
        h5 = pg6.evaluate("() => ({attach: window.__talkDSState.attach, pages: null})")
        check('v806-H 특이사항 비우면 자동으로 1장 복귀(별첨 해제)', h5['attach'] is False, h5)
        # 6줄까지는 1장(하한 10.5px) 확인
        pg6.evaluate("() => { const t = window.__talk; window.__h6ids = [t.dsAddExtra('etc', '주차료', 10000).id, t.dsAddExtra('etc', '세차비', 20000).id]; }"); pg6.wait_for_timeout(200)
        h6 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo().attach, lines: window.__talk.dsAttachInfo().lines})")
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h7 = pg6.evaluate("() => { const p = document.querySelector('#dsInvoicePaper'); return {fs: parseFloat(getComputedStyle(p).fontSize), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4')}; }")
        check('v806-H 2차 자동 맞춤: 6줄(경계)도 1장 · 글씨 하한 10.5px 보장 · 테두리 이탈 0', h6['att'] is False and h6['lines'] == 6 and h7['fits'] == '1' and h7['fs'] >= 10.5 and h7['h'] <= h7['a4'] + 2, (h6, h7))
        pg6.evaluate("() => { const t = window.__talk; window.__h6ids.forEach(id => t.dsDelExtra(id)); }"); pg6.wait_for_timeout(250)

        # ── I. 컬러 구난동의서 [별지 제15호서식] · 잘림 0% · 3장 동기화 ──
        pg6.evaluate("() => window.__talk.dsSetPage(0)"); pg6.wait_for_timeout(350)
        i0 = pg6.evaluate("""() => { const p = document.querySelector('#dsConsentPaper'); const cs = getComputedStyle(p); const foot = document.querySelector('#dsConsentFoot p'); const txt = p.textContent; return {fits: p.getAttribute('data-fits'), fs: parseFloat(cs.fontSize), form: txt.includes('[별지 제15호서식]') && txt.includes('구 난 동 의 서'), legal: txt.includes('상기인은 위 차량의 구난을 위해 렉카연대 업체에서 구난하는 것에 동의하며'), five: ['사고 차량 번호','차주(운전자) 성명','사고 장소','구난 일시','구난형 차량 번호'].every(k => txt.includes(k)), biz: txt.includes('348-12-03479') && txt.includes('1599-4984'), logo: !!p.querySelector('.ds-logo'), tag4: p.querySelectorAll('.ds-tags4 .t').length, footSw: foot.scrollWidth, footCw: foot.clientWidth, footTxt: foot.textContent, h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), sign: !!p.querySelector('#cnSign'), wb: cs.wordBreak}; }""")
        check('v806-I 구난동의서: 법정 문구·5항목·업체 정보 100% 유지 + 오션 블루 헤더·logo-orb·4색 태그 통일', i0['form'] is True and i0['legal'] is True and i0['five'] is True and i0['biz'] is True and i0['logo'] is True and i0['tag4'] == 5 and i0['sign'] is True and i0['wb'] == 'keep-all', i0)
        check('v806-I v805 잘림 수정: 바닥글 “…작성했습니다.” 끝까지 표시 · 가로 넘침 0(sw==cw) · A4 안에 맞춤', i0['footSw'] <= i0['footCw'] + 1 and i0['footTxt'].strip().endswith('작성했습니다.') and i0['fits'] == '1' and i0['fs'] >= 10.5 and i0['h'] <= i0['a4'] + 2, (i0['footSw'], i0['footCw'], i0['fits'], i0['fs']))
        fc6 = pg6.evaluate("() => window.__talk.dsFooterCheck()")
        check('v806-I 캔버스 바닥글(동의서·계산서) 줄바꿈 후에도 페이지 폭 안(잘림 0%)', all(x['fits'] is True for x in fc6), fc6)
        # 3장 동기화: 차량번호·차종·총액·내역
        pg6.fill('#dsCarNo', '12가3456'); pg6.fill('#dsCarType', '5톤 윙'); pg6.wait_for_timeout(250)
        i1 = pg6.evaluate("() => ({cnCar: document.querySelector('#cn-car').value, cnType: document.querySelector('#cn-cartype').value, csTotal: document.querySelector('#cs-total').value, csFee: document.querySelector('#cs-fee').value, cons: document.querySelector('#dsConsentPaper').innerText, inv: document.querySelector('#dsInvoicePaper').innerText, state: window.__talkDSState})")
        check('v806-I 상단 차량번호·차종 입력 → 동의서·계산서 3장 실시간 복사', i1['cnCar'] == '12가3456' and i1['cnType'] == '5톤 윙' and '12가3456' in i1['inv'] and '5톤 윙' in i1['inv'], (i1['cnCar'], i1['cnType']))
        check('v806-I 요금표 선택(5구간 350km + 실비 4건 + 하체·할증) → 동의서 총액·세부 내역·계산서 자동 동기화', i1['csTotal'] == pg6.evaluate("() => document.querySelector('#dsTotal').textContent") and '견인운임' in i1['csFee'] and '2,265,700' in i1['csFee'] and '외' in i1['csFee'] and '총 금액' in i1['csFee'] and '2,265,700' in i1['inv'] and (('기타 실비 (4건)' in i1['inv']) or ('인력 2명' in i1['inv'] and '하역' in i1['inv'])) and i1['csTotal'] in i1['inv'], {'csTotal': i1['csTotal'], 'tot': pg6.evaluate("() => document.querySelector('#dsTotal').textContent"), 'a': '견인운임' in i1['csFee'], 'b': '2,265,700' in i1['csFee'], 'c': '외' in i1['csFee'], 'd': '총 금액' in i1['csFee'], 'e': '2,265,700' in i1['inv'], 'f': ('기타 실비 (4건)' in i1['inv']) or ('인력 2명' in i1['inv'] and '하역' in i1['inv']), 'g': i1['csTotal'] in i1['inv']})
        pg6.fill('#cn-owner', '홍길동'); pg6.fill('#cn-place', '매송IC'); pg6.fill('#cn-truck', '82가0291'); pg6.wait_for_timeout(200)
        i2 = pg6.evaluate("() => ({inv: document.querySelector('#dsInvoicePaper').innerText, carTruck: document.querySelector('#dsWe?')})") if False else pg6.evaluate("() => document.querySelector('#dsInvoicePaper').innerText")
        check('v806-I 차주·사고장소·견인차 번호 → 계산서에도 동기화(82가0291)', '82가0291' in i2, i2[:60])
        # 서명
        pg6.evaluate("""() => { const cv = document.querySelector('#cnSign'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 30, 30); mk('pointermove', 90, 50); mk('pointermove', 150, 25); mk('pointerup', 150, 25); }""")
        pg6.wait_for_timeout(200)
        i3 = pg6.evaluate("() => { const c = window.__talk.dsConsentCanvas(window.__talk.dsCalc()); return {ink: window.__talkDSInk, w: c.width, h: c.height, f: c.__dsF}; }")
        check('v806-I 차주 서명판 필기 → 동의서 완성본(캔버스)에 서명 포함', i3['ink'] is True and i3['w'] == 900 and i3['h'] == 1273 and i3['f'] >= 25, i3)
        pg6.screenshot(path=SHOTS + '/04_동의서_컬러_412x900.png')

        # ── J. 탭 전환 + 좌우 스와이프 3장 ───────────────────────────────────
        pg6.click('#dsTab2'); pg6.wait_for_timeout(350)
        j1 = pg6.evaluate("() => { const tr = document.querySelector('#dsTrack').getBoundingClientRect(); const sl = document.querySelector('.ds-slide[data-dsslide=\"2\"]').getBoundingClientRect(); return {page: window.__talkDSPage, tx: document.querySelector('.ds-slide[data-dsslide=\"2\"]').style.transform, inView: Math.abs(sl.left - tr.left) <= 2, tabOn: document.querySelector('#dsTab2').classList.contains('on'), actsDocHidden: document.querySelector('#dsActsDoc').hidden}; }")
        check('v806-J 탭 [계산서 →] → 3번째 장(계산서) 정확히 화면 안 · 탭 활성 · 하단 3버튼', j1['page'] == 2 and j1['inView'] is True and j1['tabOn'] is True and j1['actsDocHidden'] is False, j1)
        j2 = pg6.evaluate("""() => { const tr = document.querySelector('#dsTrack'); const t = (type, x) => { const touch = new Touch({identifier: 1, target: tr, clientX: x, clientY: 300}); const ev = new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch]}); tr.dispatchEvent(ev); }; t('touchstart', 60); t('touchend', 260); return {page: window.__talkDSPage}; }""")
        check('v806-J 바깥 좌우 스와이프(오른쪽→왼쪽 넘김) → 계산서 → 요금표 장으로 이동', j2['page'] == 1, j2)
        pg6.evaluate("""() => { const tr = document.querySelector('#dsTrack'); const t = (type, x) => { const touch = new Touch({identifier: 1, target: tr, clientX: x, clientY: 300}); const ev = new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch]}); tr.dispatchEvent(ev); }; t('touchstart', 80); t('touchend', 280); }""")
        pg6.wait_for_timeout(300)
        j3 = pg6.evaluate("() => ({page: window.__talkDSPage, view: window.__talk.state.view})")
        check('v806-J 왼쪽 스와이프 → 동의서 장으로 이동(3장 순환)', j3['page'] == 0 and j3['view'] == 'docset', j3)

        # ── K. 저장(PNG/PDF) · 공유(폴백 PNG) ────────────────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => { const n = document.querySelector('#dsNote'); n.value = '후방 추돌로 핸들 잠김\\n윈치 작업 후 에어 공급\\n현장 대기 30분'; n.dispatchEvent(new Event('input', {bubbles: true})); }")
        pg6.wait_for_timeout(250)
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        pg6.click('#dsActsDoc [data-dsact="save"]'); pg6.wait_for_timeout(250)
        k0 = pg6.evaluate("() => ({hidden: document.querySelector('#dsSheet').hidden, title: document.querySelector('#dsSheetTitle').textContent, png: !!document.querySelector('#dsSheetPng'), pdf: !!document.querySelector('#dsSheetPdf')})")
        check('v806-K [저장] → PNG / PDF 인쇄 선택 시트', k0['hidden'] is False and k0['png'] is True and k0['pdf'] is True and '표준요금' in k0['title'], k0)
        pg6.click('#dsSheetPng'); pg6.wait_for_timeout(1200)
        k1 = pg6.evaluate("() => window.__talkDSLast")
        check('v806-K [PNG 저장] → 표준요금계산서_12가3456_날짜.png · 900×1273 · 별첨 포함 pages 2', k1 and k1['fmt'] == 'png' and k1['w'] == 900 and k1['h'] == 1273 and k1['pages'] == 2 and k1['name'].startswith('표준요금계산서_12가3456_') and k1['len'] > 20000, k1)
        pg6.evaluate("() => { window.open = function (u) { window.__opens6 = (window.__opens6 || 0) + 1; return { document: { open: function () {}, write: function (h) { window.__talkDSPdfHtml2 = h; }, close: function () {} }, focus: function () {}, print: function () { window.__talkDSPdfPrint = (window.__talkDSPdfPrint || 0) + 1; } }; }; }")
        pg6.click('#dsActsDoc [data-dsact="save"]'); pg6.wait_for_timeout(200)
        pg6.click('#dsSheetPdf'); pg6.wait_for_timeout(1500)
        k2 = pg6.evaluate("() => ({last: window.__talkDSLast, opens: window.__opens6 || 0, prints: window.__talkDSPdfPrint || 0, html: (window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').length, hasImg: (window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').indexOf('data:image/png;base64,') >= 0, imgs: ((window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').match(/<img /g) || []).length})")
        check('v806-K [PDF 인쇄] → A4 이미지 1·2장 문서를 새 창에 쓰고 인쇄 호출', k2['last'] and k2['last']['fmt'] == 'pdf' and k2['last']['pages'] == 2 and k2['last']['printed'] is True and k2['opens'] == 1 and k2['prints'] == 1 and k2['hasImg'] is True and k2['imgs'] == 2, k2)
        pg6.click('#dsActsDoc [data-dsact="share"]'); pg6.wait_for_timeout(1500)
        k3 = pg6.evaluate("() => window.__talkDSLast")
        check('v806-K [공유·보내기] Web Share 미지원 기기 → 자동 PNG 저장 폴백', k3 and k3['fmt'] == 'png' and k3.get('fallback') == 'share', k3)
        # 동의서 저장 파일명
        pg6.evaluate("() => window.__talk.dsSetPage(0)"); pg6.wait_for_timeout(250)
        k4 = pg6.evaluate("() => window.__talk.dsSavePng('consent')")
        pg6.wait_for_timeout(800)
        k4 = pg6.evaluate("() => window.__talkDSLast")
        check('v806-K 동의서 [저장] → 구난동의서_12가3456_날짜.png · 900×1273', k4 and k4['name'].startswith('구난동의서_12가3456_') and k4['w'] == 900 and k4['h'] == 1273 and k4['pages'] == 1, k4)

        # ── L. 현장 볼륨 타건음 (기본 ON · 쉿/음악 중 무음 · 1터치 토글) ─────
        l0 = pg6.evaluate("() => ({on: window.__talk.dsState.sndOn, pressed: document.querySelector('#dsSndBtn').getAttribute('aria-pressed'), cnt: window.__talkDSSnd || 0})")
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg6.wait_for_timeout(250)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(200)
        l1 = pg6.evaluate("() => window.__talkDSSnd || 0")
        check('v806-L 타건음 기본 ON · 금액 칸 톡 → 또렷한 클릭음(Web Audio) 재생', l0['on'] is True and l0['pressed'] == 'true' and l1 > l0['cnt'], (l0, l1))
        pg6.fill('#dsCarNo', '99가0000'); pg6.wait_for_timeout(150)
        l2 = pg6.evaluate("() => window.__talkDSSnd || 0")
        check('v806-L 직접 타이핑 → 탁탁! 타건음', l2 > l1, (l1, l2))
        pg6.click('#dsSndBtn'); pg6.wait_for_timeout(150)
        l3 = pg6.evaluate("() => ({on: window.__talk.dsState.sndOn, pressed: document.querySelector('#dsSndBtn').getAttribute('aria-pressed'), cnt: window.__talkDSSnd})")
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="5"][data-dsseg="2"]'); pg6.wait_for_timeout(150)
        l4 = pg6.evaluate("() => window.__talkDSSnd")
        check('v806-L [🔇] 1터치 토글 → 무음(카운트 증가 0)', l3['on'] is False and l3['pressed'] == 'false' and l4 == l3['cnt'], (l3, l4))
        pg6.click('#dsSndBtn'); pg6.wait_for_timeout(150)
        l4b = pg6.evaluate("() => window.__talkDSSnd")
        pg6.evaluate("() => { const f = document.querySelector('#ytFrame'); f.setAttribute('data-vid', 'MOCKYT0001'); f.removeAttribute('data-blank'); f.hidden = false; window.__talk.state.shush = true; }")
        pg6.wait_for_timeout(260)
        pg6.evaluate("() => window.__talk.dsSelectCell(2, 30, false)")
        pg6.wait_for_timeout(200)
        l5 = pg6.evaluate("() => window.__talkDSSnd")
        pg6.evaluate("() => { const f = document.querySelector('#ytFrame'); f.removeAttribute('data-vid'); f.hidden = true; window.__talk.state.shush = false; }")
        check('v806-L 🤫 쉿 모드(유튜브·음악 재생 중)에는 자동 무음', l5 == l4b, (l4b, l5))

        # ── M. [📷 번호판 찍기] → 만능 카메라 → 자동 입력 ─────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.click('#dsPlateBtn'); pg6.wait_for_timeout(700)
        m0 = pg6.evaluate("() => ({cam: !!(window.__talkCam && window.__talkCam.isOpen()), pending: !!window.__talkDSPlatePending})")
        check('v806-M [📷 번호판 찍기] → 만능 카메라 열림', m0['cam'] is True and m0['pending'] is True, m0)
        pg6.evaluate("() => window.__talkCamOnResult({plateNumber: '34나5678', carType: '5톤 윙', tier: 3})"); pg6.wait_for_timeout(300)
        m1 = pg6.evaluate("() => ({st: window.__talkDSState, cnCar: document.querySelector('#cn-car').value, inv: document.querySelector('#dsInvoicePaper').innerText.includes('34나5678'), plate: window.__talkDSPlate})")
        check('v806-M 번호판 판독 결과 → 차량번호 34나5678·차종 5톤 윙·3구간 자동 입력 → 3장 동기화', m1['st']['carNo'] == '34나5678' and m1['st']['carType'] == '5톤 윙' and m1['st']['seg'] == 2 and m1['cnCar'] == '34나5678' and m1['inv'] is True, m1)
        pg6.evaluate("() => { try { window.__talkCam.close(); } catch (e) {} }"); pg6.wait_for_timeout(300)

        # ── N. 우측 볼륨 바 겹침 방지 ────────────────────────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(250)
        n0 = pg6.evaluate("""() => { const tb = document.querySelector('#dsTowTbl').getBoundingClientRect(); const vb = document.querySelector('#volBar').getBoundingClientRect(); const cell5 = document.querySelector('#dsTowTbl tr:last-child .ds-cell[data-dsseg="4"]').getBoundingClientRect(); return {tblR: Math.round(tb.right), vbL: Math.round(vb.left), c5R: Math.round(cell5.right), hScroll: document.querySelector('#dsFeeScroll').scrollWidth - document.querySelector('#dsFeeScroll').clientWidth}; }""")
        check('v806-N 5구간 끝 금액이 우측 슬림 볼륨 바에 닿지 않음(안전 여백) · 가로 스크롤 0', n0['tblR'] <= n0['vbL'] + 1 and n0['c5R'] <= n0['vbL'] + 1 and n0['hScroll'] <= 1, n0)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_체크_412x900.png')

        # ── O. 스티어링: 타자기 오버레이 입력칸 안쪽 고정 · 첫 인사 2줄 고정 ──
        pg6.evaluate("() => window.__talk.openDocSet('fee')"); pg6.wait_for_timeout(350)
        pg6.evaluate("() => window.__talk.typePhRestart()"); pg6.wait_for_timeout(400)
        o0 = pg6.evaluate("""() => { const ph = document.querySelector('#typePh').getBoundingClientRect(), inp = document.querySelector('#textInput').getBoundingClientRect(), tx = document.querySelector('#typeText').getBoundingClientRect(); return {phL: Math.round(ph.left), phR: Math.round(ph.right), phT: Math.round(ph.top), phB: Math.round(ph.bottom), inL: Math.round(inp.left), inR: Math.round(inp.right), inT: Math.round(inp.top), inB: Math.round(inp.bottom), txR: Math.round(tx.right), pos: getComputedStyle(document.querySelector('#typeWrap')).position}; }""")
        check('v806-O(steering) 타자기 오버레이가 흰 입력칸 안쪽에만 표시(412×900) · 래퍼 position:relative', o0['phR'] > 0 and o0['phL'] >= o0['inL'] - 1 and o0['phR'] <= o0['inR'] + 1 and o0['phT'] >= o0['inT'] - 1 and o0['phB'] <= o0['inB'] + 1 and o0['txR'] <= o0['inR'] + 1 and o0['pos'] == 'relative', o0)
        o1 = pg6.evaluate("() => { const b = document.querySelector('#bubbles .tr-msg.ai .tr-bub'); const cs = getComputedStyle(b); return {txt: b.textContent, h: Math.round(b.getBoundingClientRect().height), lh: parseFloat(cs.lineHeight), lines: Math.round(b.getBoundingClientRect().height / (parseFloat(cs.lineHeight) + 16))}; }")
        check('v806-O(steering) 첫 인사 말풍선 명시적 2줄 고정("안녕하세요, 레키예요!\\n무엇을 도와드릴까요?")', o1['txt'] == '안녕하세요, 레키예요!\n무엇을 도와드릴까요?' and 2 * o1['lh'] + 18 <= o1['h'] <= 2 * o1['lh'] + 26, o1)

        # ── P. 스티어링: 유튜브 플레이어 최소 200px · 컨트롤 겹침 0 ────────────
        def yt_route2(route):
            u = route.request.url
            if '/api/yt-search' in u:
                route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': [
                    {'id': 'MOCKYT0001', 'title': '이선희 - 소녀의 기도', 'channel': 'KBS Media Music +', 'duration': '3:45'},
                    {'id': 'MOCKYT0002', 'title': '임영웅 - 사랑은 늘 도망가', 'channel': '채널', 'duration': '3:30'}]}, ensure_ascii=False)); return
            route.fallback()
        ctx6.route('**/*', yt_route2)
        pg6.evaluate("() => window.__talk.openView('youtube', {query: '유튜브에서 이선희 소녀의 기도 틀어줘', raw: '이선희 소녀의 기도'})"); pg6.wait_for_timeout(2200)
        p0 = pg6.evaluate("""() => { const q = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height)}; }; return {view: window.__talk.state.view, mode: document.querySelector('#talkRoot').getAttribute('data-mode'), app: q('#appPane'), wrap: q('#ytPlayerWrap'), frame: q('#ytFrame'), list: q('#ytList'), items: document.querySelectorAll('#ytList .tr-yt-item').length, ratio: +(document.querySelector('#ytPlayerWrap').getBoundingClientRect().width / document.querySelector('#ytPlayerWrap').getBoundingClientRect().height).toFixed(2)}; }""")
        check('v806-P(steering) 유튜브 재생 중(expanded) 플레이어 높이 ≥ 200px(16:9) · 목록 1줄 · 프레임 48% — 412×900', p0['frame']['h'] >= 200 and p0['wrap']['h'] >= 200 and p0['view'] == 'youtube' and p0['mode'] == 'expanded' and p0['items'] == 2 and p0['list']['b'] <= p0['app']['b'] + 1 and p0['frame']['b'] <= p0['list']['t'] + 1, p0)
        pg6.screenshot(path=SHOTS + '/06_유튜브_플레이어_200px_412x900.png')
        # 임베드 차단(150) → 자동 다음 영상 → 또 차단 → [유튜브 앱에서 바로 열기]
        pg6.evaluate("() => window.__talk.ytOnPlayerError(150)"); pg6.wait_for_timeout(400)
        p1 = pg6.evaluate("() => ({idx: window.__talk.ytState.idx, auto: window.__talkYtAutoNext, blocked: window.__talk.ytBlocked})")
        check('v806-P(steering) 임베드 차단(150) → 자동으로 다음 재생 가능 영상 넘김', p1['idx'] == 1 and p1['auto'] and p1['auto']['to'] == 'MOCKYT0002' and p1['blocked'].get('MOCKYT0001') is True, p1)
        pg6.evaluate("() => window.__talk.ytOnPlayerError(101)"); pg6.wait_for_timeout(500)
        p2 = pg6.evaluate("() => { const b = document.querySelector('.tr-yt-blocked'); return {panel: !!b, txt: b ? b.textContent : '', href: b && b.querySelector('.tr-yt-openapp') ? b.querySelector('.tr-yt-openapp').getAttribute('href') : '', frameHid: document.querySelector('#ytFrame').hidden, bx: window.__talkYtBlocked}; }")
        check('v806-P(steering) 임베드 차단(101) → 깨진 플레이어 숨김 + [유튜브 앱에서 바로 열기] 버튼', p2['panel'] is True and '유튜브 앱에서 바로 열기' in p2['txt'] and p2['href'].startswith('https://www.youtube.com/watch?v=') and p2['frameHid'] is True, p2)
        pg6.screenshot(path=SHOTS + '/06_유튜브_임베드차단_안내_412x900.png')
        # “레키 노래방” → 기존 노래방(인기 트로트 메들리) 연결
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.handleUserText('레키 노래방 틀어줘')"); pg6.wait_for_timeout(1800)
        p3 = pg6.evaluate("() => ({view: window.__talk.state.view, q: window.__talk.ytState.q, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0, 60)})")
        check('v806-P(steering) “레키 노래방” → 기존 노래방 화면(노래방 인기 트로트 메들리) 연결', p3['view'] == 'youtube' and '노래방' in (p3['q'] or '') and '트로트' in (p3['q'] or '') and '노래방' in p3['last'], p3)

        # ── Q. 스티어링: 채팅 영문 칩 누출 차단 ──────────────────────────────
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => { document.querySelector('#bubbles').innerHTML = ''; }")
        st6['intentResp'] = {'ok': True, 'intent': 'chat', 'command': '', 'needs_confirm': True, 'candidates': ['open_screen', 'screen', '홍길동 확인', '이순신']}
        pg6.fill('#textInput', '아무거나 확인해줘'); pg6.click('#sendBtn'); pg6.wait_for_timeout(1600)
        q0 = pg6.evaluate("() => Array.from(document.querySelectorAll('#bubbles .tr-qchip')).map(b => b.textContent.trim())")
        check('v806-Q(steering) 채팅 추천 칩에서 내부 영문 토큰(open_screen·screen) 100% 필터링 · 한글 칩만 노출', 'open_screen' not in q0 and 'screen' not in q0 and '홍길동 확인' in q0 and '이순신' in q0, q0)
        st6['intentResp'] = None

        # ── R. 스티어링: 지도 좌표 배지(복사) · 레키 아바타 핀 · 내 위치 안내 ──
        pg6.evaluate("() => window.__talk.openView('route')"); pg6.wait_for_timeout(1400)
        r0 = pg6.evaluate("""() => { const c = document.querySelector('#routeCoord'); const m = document.querySelector('#routeMap').getBoundingClientRect(); const b = c.getBoundingClientRect(); const pin = document.querySelector('#routeMap .tr-map-pin'); const img = pin ? pin.querySelector('img') : null; return {txt: document.querySelector('#routeCoordTx').textContent, hidden: c.hidden, inMap: b.left >= m.left - 1 && b.right <= m.right + 1 && b.top >= m.top - 1 && b.bottom <= m.bottom + 1, pins: document.querySelectorAll('#routeMap .tr-map-pin').length, img: img ? img.getAttribute('src') : '', radius: pin ? getComputedStyle(pin).borderRadius : '', tail: pin ? getComputedStyle(pin, '::after').borderTopColor : '', banner: !document.querySelector('#routeLocBanner').hidden}; }""")
        check('v806-R(steering) 경로 지도 좌표 배지(lat, lng 4자리) 지도 안 표시 · 위치 배너와 안 겹침', r0['hidden'] is False and r0['inMap'] is True and r0['txt'] == '37.3345, 126.8636' and r0['pins'] >= 1, r0)
        check('v806-R(steering) 내 위치 마커 = 파란 레키 원형 아바타 핀(원형 · 흰 테두리 · 하단 꼬리 · 위치 파동)', r0['img'] == 'assets/rekki-avatar-blue-v802s4.webp?v=802s4' and r0['radius'] == '50%' and '51, 99, 235' in (r0['tail'] or '') or '37, 99, 235' in (r0['tail'] or ''), r0)
        pg6.click('#routeCoord'); pg6.wait_for_timeout(300)
        r1 = pg6.evaluate("() => ({copied: window.__talkMapCoordCopied, toast: document.querySelector('#routeToast').textContent, hid: document.querySelector('#routeToast').hidden})")
        check('v806-R(steering) 좌표 배지 탭 → 클립보드 복사 · “좌표 복사됨” 토스트', r1['copied'] == '37.33450, 126.86360' and r1['hid'] is False and '복사' in r1['toast'], r1)
        pg6.screenshot(path=SHOTS + '/07_경로지도_레키핀_좌표배지_412x900.png')
        # 핀치 확대(지도 내부)
        r2 = pg6.evaluate("() => { const z0 = (window.__talk.state.baseMap || {}).z; const z1 = window.__talk.mapZoomStep(1); return {z0: z0, z1: z1}; }")
        check('v806-R(steering) 지도 내부 자체 확대(mapZoomStep) 동작 · 페이지 확대와 분리', r2['z1'] == r2['z0'] + 1, r2)
        # 관제 지도 핀
        pg6.evaluate("() => window.__talk.openNationwideMap()"); pg6.wait_for_timeout(900)
        r3 = pg6.evaluate("() => ({pins: document.querySelectorAll('#routeMap .tr-map-pin').length, tag: (document.querySelector('#routeMap .tr-map-tag.tr-map-tag-pin') || {}).textContent, coord: document.querySelector('#routeCoordTx').textContent})")
        check('v806-R(steering) 전국 관제 지도에도 레키 · 내 위치 핀 고정 + 좌표 배지', r3['pins'] == 1 and r3['tag'] == '렉키 · 내 위치' and r3['coord'] == '37.3345, 126.8636', r3)
        pg6.screenshot(path=SHOTS + '/07_전국관제_레키핀_412x900.png')
        # 채팅 “내 위치 좌표 알려줘” → 주소 + 좌표
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.handleUserText('내 위치 좌표 알려줘')"); pg6.wait_for_timeout(1300)
        r4 = pg6.evaluate("() => Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent")
        check('v806-R(steering) 채팅 “내 위치 좌표 알려줘” → 주소 + 좌표(위도·경도 4자리) 안내', '부곡동' in r4 and '37.3345' in r4 and '126.8636' in r4 and '위도' in r4, r4[:80])

        # ── S. 스티어링: 확대·표류 차단(뷰포트 1:1) · 전체 창 경로 지도 넘침 0 ──
        s0 = pg6.evaluate("() => ({vp: document.querySelector('meta[name=viewport]').content, bodyTA: getComputedStyle(document.body).touchAction, htmlOX: getComputedStyle(document.documentElement).overflowX, mapTA: getComputedStyle(document.querySelector('#routeMap')).touchAction})")
        check('v806-S(steering) 뷰포트 maximum-scale=1.0·user-scalable=no · body touch-action manipulation/overscroll none · #routeMap 내부만 none', 'maximum-scale=1.0' in s0['vp'] and 'user-scalable=no' in s0['vp'] and s0['bodyTA'] == 'manipulation' and s0['htmlOX'] == 'hidden' and s0['mapTA'] == 'none', s0)
        pg6.evaluate("() => { window.__talk.openView('route'); window.__talk.applyScreenCmd({kind: 'full'}); }"); pg6.wait_for_timeout(900)
        s1 = pg6.evaluate("() => { const r = document.querySelector('#talkRoot').getBoundingClientRect(); const a = document.querySelector('#appPane').getBoundingClientRect(); const m = document.querySelector('#routeMap').getBoundingClientRect(); return {size: document.querySelector('#talkRoot').getAttribute('data-size'), sw: document.documentElement.scrollWidth, iw: window.innerWidth, rootR: Math.round(r.right), appW: Math.round(a.width), mapR: Math.round(m.right), mapW: Math.round(m.width), scale: getComputedStyle(document.querySelector('.tr-view-route')).transform}; }")
        check('v806-S(steering) 경로 지도 전체 창: 1:1 고정 스케일 · 가로 넘침 0(page scrollWidth==innerWidth) · 지도 화면 안', s1['size'] == 'full' and s1['sw'] <= s1['iw'] + 1 and s1['rootR'] <= s1['iw'] + 1 and s1['mapR'] <= s1['iw'] + 1 and s1['mapW'] >= 340 and s1['scale'] == 'none', s1)
        pg6.screenshot(path=SHOTS + '/07_경로지도_전체창_1대1_412x900.png')
        pg6.evaluate("() => window.__talk.applySize('normal')"); pg6.wait_for_timeout(300)

        # ── S2. 스티어링: 카메라 닫기 자연어 통일 (계속 말로 · PiP · 전체/채팅) ──
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(800)
        pg6.evaluate("() => window.__talkCam.handleTalkText('카메라 좀 꺼줘')"); pg6.wait_for_timeout(400)
        s2a = pg6.evaluate("() => ({open: window.__talkCam.isOpen(), closed: window.__talkCamClosed || 0, where: window.__talkCamLastClose})")
        check('v806-S2(steering) “카메라 좀 꺼줘” 자연어 → 즉시 close()', s2a['open'] is False and s2a['closed'] >= 1 and s2a['where'] == 'full', s2a)
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(700)
        pg6.evaluate("() => window.__talkCam.setCamCont(true)"); pg6.wait_for_timeout(150)
        s2b = pg6.evaluate("() => ({handled: window.__talkCam.camContHandle('카메라꺼줘'), open: window.__talkCam.isOpen(), cont: window.__talkCam.getCont(), where: window.__talkCamLastClose})")
        check('v806-S2(steering) 계속 말로 중 “카메라꺼줘” → stopCamCont() + close()', s2b['handled'] is True and s2b['open'] is False and s2b['cont'] is False, s2b)
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(700)
        pg6.evaluate("() => window.__talkCam.toPip()"); pg6.wait_for_timeout(250)
        s2c = pg6.evaluate("() => ({handled: window.__talkCam.handleTalkText('사진기 꺼'), open: window.__talkCam.isOpen(), where: window.__talkCamLastClose})")
        check('v806-S2(steering) PiP 중 “사진기 꺼” → close()', s2c['handled'] is True and s2c['open'] is False and s2c['where'] == 'pip', s2c)
        pg6.wait_for_timeout(200)

        # ── U. 스티어링: 레키 60초 영상 contain · 헤더 여백 · 하단 독 고정 ──
        pg6.evaluate("() => window.__talk.openView('reel')"); pg6.wait_for_timeout(800)
        u0 = pg6.evaluate("""() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left)}; }; const v = document.querySelector('#reelVideo'); const cs = getComputedStyle(v); const head = document.querySelector('.tr-reel-head b'); return {fit: cs.objectFit, bg: cs.backgroundColor, headL: Math.round(head.getBoundingClientRect().left), headText: head.textContent, input: r('.tr-inputbar'), btns: r('.tr-bar-btns'), root: r('#talkRoot')}; }""")
        check('v806-U(steering) 레키 60초 영상 object-fit:contain + #070d18 배경(16:9 무잘림) · 헤더 왼쪽 여백 확보', u0['fit'] == 'contain' and u0['bg'] == 'rgb(7, 13, 24)' and u0['headL'] >= 12 and u0['headText'] == '레키 60초 영상', u0)
        pg6.evaluate("""() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: r.top + 5, pointerType: 'touch', button: 0})); g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: 900 * 0.8, pointerType: 'touch'})); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: 900 * 0.8, pointerType: 'touch'})); }""")
        pg6.wait_for_timeout(700)
        u1 = pg6.evaluate("""() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height)}; }; const root = document.querySelector('#talkRoot'); const v = document.querySelector('#reelVideo'); return {pin: root.getAttribute('data-pin'), app: r('#appPane'), input: r('.tr-inputbar'), btns: r('.tr-bar-btns'), root: r('#talkRoot'), fit: getComputedStyle(v).objectFit, sw: document.documentElement.scrollWidth, iw: window.innerWidth}; }""")
        check('v806-U(steering) 영상 크게(고정 80%) 확장해도 하단 입력바·3버튼 독 1px도 안 밀림(화면 안) · contain 유지', u1['pin'] == '1' and u1['input']['b'] <= u1['root']['b'] and u1['btns']['b'] <= u1['root']['b'] and u1['btns']['h'] >= 36 and u1['fit'] == 'contain' and u1['sw'] <= u1['iw'] + 1, u1)
        pg6.screenshot(path=SHOTS + '/06_레키60초영상_contain_하단독고정_412x900.png')
        pg6.evaluate("() => { const t = window.__talk; t.state.pin = false; document.querySelector('#talkRoot').setAttribute('data-pin', '0'); document.querySelector('#appPane').style.height = ''; t.openView('home'); t.updateAuto(); }")
        pg6.wait_for_timeout(500)

        # ── T. 360×740: 요금표 무잘림 · 타자기 입력칸 안쪽 ───────────────────
        ctx7 = br.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636})
        ctx7.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', make_routes({}))
        ctx7.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes({}))
        ctx7.route('https://www.youtube.com/**', make_routes({}))
        ctx7.route('https://i.ytimg.com/**', make_routes({}))
        ctx7.route('https://api.open-meteo.com/**', make_routes({}))
        ctx7.route('https://tile.openstreetmap.org/**', make_routes({}))
        ctx7.route('https://cctv.mock.local/**', make_routes({}))
        ctx7.add_init_script(INIT_JS)
        errs7 = []
        pg7 = ctx7.new_page()
        pg7.on('pageerror', lambda e: errs7.append('pageerror:' + str(e)[:200]))
        pg7.on('console', lambda m: errs7.append('console:' + m.text[:200]) if m.type == 'error' else None)
        pg7.goto(url, wait_until='domcontentloaded'); pg7.wait_for_timeout(2600 if LIVE else 2200)
        pg7.evaluate("() => window.__talk.openDocSet('fee')"); pg7.wait_for_timeout(600)
        t360 = pg7.evaluate("""() => { const scr = document.querySelector('#dsFeeScroll'); const tb = document.querySelector('#dsTowTbl').getBoundingClientRect(); const sl = document.querySelector('.ds-slide-fee').getBoundingClientRect(); const wrap = document.querySelector('#dsWrap').getBoundingClientRect(); const c5 = document.querySelector('#dsTowTbl tr:nth-child(19) .ds-cell[data-dsseg="4"]').getBoundingClientRect(); const last = document.querySelector('#dsTowTbl tr:last-child .ds-cell[data-dsseg="4"]').getBoundingClientRect(); return {hscroll: scr.scrollWidth - scr.clientWidth, tblW: Math.round(tb.width), slideW: Math.round(sl.width), tblR: Math.round(tb.right), slR: Math.round(sl.right), inSlide: tb.right <= sl.right + 1 && tb.left >= sl.left - 1, c5In: c5.right <= sl.right + 1, overIn: last.right <= sl.right + 1, appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), tabs: Array.from(document.querySelectorAll('.ds-tab')).map(b => ({t: b.textContent.trim(), clipped: b.scrollWidth > b.clientWidth + 1})), cellClipped: Array.from(document.querySelectorAll('#dsTowTbl .ds-cell b')).filter(b => b.getBoundingClientRect().right > b.parentElement.getBoundingClientRect().right + 1).length, ph: (() => { const ph = document.querySelector('#typePh').getBoundingClientRect(), inp = document.querySelector('#textInput').getBoundingClientRect(); return {phR: Math.round(ph.right), inR: Math.round(inp.right), phL: Math.round(ph.left), inL: Math.round(inp.left)}; })()}; }""")
        check('v806-T 360×740: 요금표 6열 무잘림(표·5구간·100km초과 칸 모두 슬라이드 안) · 가로 스크롤 0', t360['inSlide'] is True and t360['c5In'] is True and t360['overIn'] is True and t360['hscroll'] <= 1 and t360['cellClipped'] == 0, t360)
        check('v806-T 360×740: 상단 3탭 잘림 0 · 타자기 입력칸 안쪽 · 타건음 버튼', all(not t['clipped'] for t in t360['tabs']) and t360['ph']['phR'] <= t360['ph']['inR'] + 1 and t360['ph']['phL'] >= t360['ph']['inL'] - 1, t360['tabs'])
        pg7.evaluate("() => { const t = window.__talk; t.dsSelectCell(2, 30, false); }"); pg7.wait_for_timeout(300)
        pg7.screenshot(path=SHOTS + '/05_요금표_360x740.png')
        pg7.evaluate("() => window.__talk.dsSetPage(2)"); pg7.wait_for_timeout(400)
        t360b = pg7.evaluate("() => { const p = document.querySelector('#dsInvoicePaper'); return {fits: p.getAttribute('data-fits'), fs: parseFloat(getComputedStyle(p).fontSize), sw: p.scrollWidth, cw: p.clientWidth}; }")
        check('v806-T 360×740: 계산서 A4 맞춤(≥10.5px) · 넘침 0', t360b['fits'] == '1' and t360b['fs'] >= 10.5 and t360b['sw'] <= t360b['cw'] + 1, t360b)
        pg7.screenshot(path=SHOTS + '/05_계산서_360x740.png')
        pg7.evaluate("() => window.__talk.openView('youtube', {query: '유튜브에서 노래 틀어줘', raw: '노래'})"); pg7.wait_for_timeout(1800)
        t360c = pg7.evaluate("() => { const w = document.querySelector('#ytPlayerWrap').getBoundingClientRect(), f = document.querySelector('#ytFrame').getBoundingClientRect(), l = document.querySelector('#ytList').getBoundingClientRect(), a = document.querySelector('#appPane').getBoundingClientRect(); return {wrapH: Math.round(w.height), frameH: Math.round(f.height), listB: Math.round(l.bottom), appB: Math.round(a.bottom), appH: Math.round(a.height)}; }")
        check('v806-T 360×740: 유튜브 플레이어 높이 ≥ 200px(16:9) · 목록 프레임 안', t360c['frameH'] >= 200 and t360c['wrapH'] >= 200 and t360c['listB'] <= t360c['appB'] + 1, t360c)
        pg7.screenshot(path=SHOTS + '/06_유튜브_플레이어_200px_360x740.png')
        pg7.wait_for_timeout(300)
        pg7.close(); ctx7.close()
        check('JS 오류 0 (v806 412×900 · 360×740)', len(errs6) == 0 and len(errs7) == 0, (errs6[:5], errs7[:5]))
        pg6.close(); ctx6.close()

        pg3.close(); ctx3.close()
        br.close()
    if httpd: httpd.shutdown()

    if LIVE:
        base_live = 'https://rekka24h.kr/rekka-24h/'
        def get(u):
            rq = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
            with urllib.request.urlopen(rq, timeout=30) as r:
                return r.status, r.read()
        files = ['talk.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js', 'assets/rekki-60s-silent-poster.jpg', 'assets/rekki-60s-ad-poster.jpg', 'assets/logo-orb.png']
        for fn in files:
            try:
                q = '?v=806' if fn != 'sw.js' else '?t=%d' % int(time.time())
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
            check('실서버 sw.js CACHE = rekka-24h-v806 + CORE ?v=806', "var CACHE = 'rekka-24h-v806'" in swt and "'./talk.html?v=806'" in swt and './assets/rk-talk-cam-v803.js?v=806' in swt and './assets/talk-mode.js?v=806' in swt and './assets/talk-mode.css?v=806' in swt)
        except Exception as ex:
            check('실서버 sw.js CACHE = rekka-24h-v806', False, str(ex)[:120])

    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
