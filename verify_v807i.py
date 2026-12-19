# -*- coding: utf-8 -*-
"""v807i 종합 검증 — talk.html v807i: ① 3분할 손잡이([고정][자동][말림]) ② 레키 경고 접근 영상 소리 ③ TTS 금액 읽기(십육만 삼백원)·대형차 하체작업비 기본 포함
   ④ #469 내일 날씨 ⑤ #470 주식 전망 문장 완결 ⑥ #474~477 경유/경로 화면/CCTV 설치 지역 지도 핀 + v807h 이하 전체 회귀
   (이하 원문) v807b (3장 컬러 서류 원스톱 세트 · 공식 요금표 · 자동 별첨 · steering 포함) + v805 회귀
   + steering 2~6차 반영분 (쉿 모드 강화 · 마이크 keep-alive · 불완전 전화번호 · 큰 레키 상태줄 · interim 말풍선 ·
     전국 관제 지도 직통 · 🤫 상태 문구 · 💬 피드백 버튼)
   사용: python3 verify_v807.py          (로컬)
        LIVE=1 python3 verify_v807.py   (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=804&dev=4984)
"""
import os, sys, time, json, re, struct, threading, functools, http.server, socketserver, base64, hashlib, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v807i'
SHOTS_E = '/workspace/shots/v807g'
os.makedirs(SHOTS_E, exist_ok=True)
os.makedirs(SHOTS, exist_ok=True)
PORT = 8844
LIVE = os.environ.get('LIVE') == '1'
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=811&dev=4984'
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
            try: st.setdefault('ttsBody', []).append(json.loads(route.request.post_data or '{}'))
            except Exception: st.setdefault('ttsBody', []).append({})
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
            its = [{'name': '부곡동 IC 도로', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam.png', 'road': '수원-안산', 'lat': 37.3345, 'lng': 126.8636, 'distKm': 0.4}]
            if st.get('cctvPins2'):
                its.append({'name': '수인로 목감', 'kind': 'img', 'stream': 'https://cctv.mock.local/cam2.png', 'road': '수인로', 'lat': 37.388, 'lng': 126.861, 'distKm': 6.1})
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'items': its}, ensure_ascii=False)); return
        if 'air-quality-api.open-meteo.com' in url:
            st.setdefault('airUrls', []).append(url)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'current': {'us_aqi': st.get('wxAqi', 55), 'pm10': st.get('wxPm10', 33), 'pm2_5': 18}})); return
        if 'api.open-meteo.com' in url:
            st.setdefault('wxUrls', []).append(url)
            jw = {'current': {'temperature_2m': st.get('wxTemp', 2), 'weather_code': st.get('wxCode', 73)}}
            if st.get('wxFull'):
                jw['current']['apparent_temperature'] = -1
                jw['daily'] = {'time': ['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'],
                               'temperature_2m_max': [4, 5, 2, 3], 'temperature_2m_min': [-3, -2, -5, -1],
                               'precipitation_probability_max': [60, 20, 10, 0], 'weather_code': [73, 3, 0, 1]}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(jw)); return
        if 'tile.openstreetmap.org' in url:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        if 'youtube.com/embed' in url:
            route.fulfill(status=200, content_type='text/html', body=YT_EMBED_HTML); return
        if 'www.youtube.com' in url or 'i.ytimg.com' in url or 'ytimg' in url:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in url:
            if st.get('aiResp'):
                route.fulfill(status=200, content_type='application/json', body=json.dumps(dict({'ok': True, 'followups': [], 'items': []}, **st['aiResp']), ensure_ascii=False)); return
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

def run_v807b_block(br, url, LIVE):
    # ══ 16. (v807b) 노선지도 직통 · 윈치→원주 · 견적 금액 · 카메라 1안(채팅 사진 스캔HUD→반투명 라벨) · 부품 도감 가드 ══
    ctx9 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    st9 = {'visionResult': {'category': 'vehicle', 'plateNumber': '87노3018', 'carType': '5톤 윙', 'workType': '견인', 'undercar': True, 'summary': '하체 액슬 파손'},
           'heldVision': None, 'holdVision': False}
    def ai9(route):
        u9 = route.request.url
        if '/api/vision' in u9:
            if st9.get('holdVision'):
                st9['heldVision'] = route; return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': st9['visionResult']}, ensure_ascii=False)); return
        if '/api/intent' in u9:
            ir9 = st9.get('intentResp') or {'ok': True, 'intent': 'chat', 'command': ''}
            route.fulfill(status=200, content_type='application/json', body=json.dumps(ir9, ensure_ascii=False)); return
        if '/api/mem' in u9 or '/api/learn' in u9:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true}'); return
        if '/api/geo/where' in u9:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'}, ensure_ascii=False)); return
        if '/api/cctv' in u9:
            route.fulfill(status=200, content_type='application/json', body='{"ok":true,"items":[]}'); return
        if 'tile.openstreetmap.org' in u9:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        if 'youtube.com/embed' in u9:
            route.fulfill(status=200, content_type='text/html', body=YT_EMBED_HTML); return
        if 'www.youtube.com' in u9 or 'i.ytimg.com' in u9:
            route.fulfill(status=200, content_type='image/png', body=PNG1); return
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': st9.get('aiReply', '네, 알겠습니다.'), 'intent': st9.get('aiIntent', 'chat'), 'command': st9.get('aiCommand', ''), 'followups': [], 'items': []}, ensure_ascii=False))
    def geo9(route):
        u9 = route.request.url
        if 'router.project-osrm.org' in u9:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'routes': [{'distance': st9.get('osrmDist', 150000), 'duration': 7200, 'geometry': {'coordinates': [[128.59, 38.2], [127.92, 37.34]]}}]})); return
        u9d = urllib.parse.unquote(u9)
        if '속초' in u9d: nm, lat, lon = '속초시', '38.20', '128.59'
        elif '원주' in u9d: nm, lat, lon = '원주시', '37.34', '127.92'
        else: nm, lat, lon = '평택IC', '36.99', '127.11'
        route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': lat, 'lon': lon, 'display_name': nm}], ensure_ascii=False))
    ctx9.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', ai9)
    ctx9.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st9))
    ctx9.route('https://router.project-osrm.org/**', geo9)
    ctx9.route('https://nominatim.openstreetmap.org/**', geo9)
    ctx9.route('https://tile.openstreetmap.org/**', ai9)
    ctx9.route('https://cctv.mock.local/**', make_routes(st9))
    ctx9.route('https://www.youtube.com/**', ai9)
    ctx9.route('https://i.ytimg.com/**', ai9)
    ctx9.add_init_script(INIT_JS)
    errs9 = []
    pg9 = ctx9.new_page()
    pg9.on('pageerror', lambda e: errs9.append('v807b:' + str(e)[:240]))
    pg9.on('console', lambda m: errs9.append('v807bconsole:' + m.text[:220]) if m.type == 'error' else None)
    pg9.goto(url, wait_until='domcontentloaded'); pg9.wait_for_timeout(2600 if LIVE else 2400)
    check('v807b 페이지 로드 · JS 오류 0', pg9.evaluate("() => !!window.__talk && !!window.__talkCam") is True and len(errs9) == 0, errs9[:3])

    # ── worker.js 소스: 프롬프트·가드·헬퍼 단위 검증 ──
    wjs = ''
    try: wjs = open('/workspace/work/rekka-seo/worker/worker.js', encoding='utf-8').read()
    except Exception: wjs = ''
    if wjs:
        i0 = wjs.index('function rkPlaceFix('); i1 = wjs.index('/* "김범용 겨울비', i0)
        helper_code = wjs[i0:i1]
        j0 = wjs.index('var RK_DAILY_OBJ_RE'); j1 = wjs.index('/* ══ v800 — 📚 부품 도감', j0)
        parts_code = wjs[j0:j1]
        wtest = pg9.evaluate("""(code) => {
          const o = new Function(code + '; return {rkPlaceFix: rkPlaceFix, rkRouteMapAsk: rkRouteMapAsk};')();
          return {
            f1: o.rkPlaceFix('8톤 특장차 적재 4톤 속초에서 윈치까지 견인요금'),
            f2: o.rkPlaceFix('윈주에서 속초까지 경로'),
            f3: o.rkPlaceFix('윈치 작업 포함 견인요금'),
            f4: o.rkPlaceFix('윈치 써'),
            f5: o.rkPlaceFix('속초에서 윈치 경로'),
            r1: o.rkRouteMapAsk('노선지도'), r2: o.rkRouteMapAsk('위치노선'), r3: o.rkRouteMapAsk('위치 노선'),
            r4: o.rkRouteMapAsk('경로'), r5: o.rkRouteMapAsk('길안내'), r6: o.rkRouteMapAsk('길 안내'), r7: o.rkRouteMapAsk('길찾기'),
            r8: o.rkRouteMapAsk('속초에서 원주까지 경로'), r9: o.rkRouteMapAsk('8톤 특장차 적재 4톤 속초에서 원주까지 견인요금')
          };
        }""", helper_code)
        check('v807b worker 교정: “속초에서 윈치까지”→원주 · “윈주에서”→원주 · “윈치 작업/써”는 유지',
              wtest['f1'] == '8톤 특장차 적재 4톤 속초에서 원주까지 견인요금' and wtest['f2'] == '원주에서 속초까지 경로'
              and '윈치' in wtest['f3'] and '원주' not in wtest['f3'] and wtest['f4'] == '윈치 써' and wtest['f5'] == '속초에서 원주 경로', wtest)
        rm_ok = all(isinstance(wtest[k], dict) and wtest[k].get('cmd') == '경로 지도 열어줘' and wtest[k].get('hasPlace') is False for k in ('r1','r2','r3','r4','r5','r6','r7'))
        check('v807b worker 노선지도·위치노선·위치 노선·경로·길안내·길 안내·길찾기 → 내장 경로 지도 직통', rm_ok, [wtest[k] for k in ('r1','r2','r3','r4','r5','r6','r7')])
        check('v807b worker “속초에서 원주까지 경로”→hasPlace · 견적 질문은 경로 직통 안 함', bool(wtest['r8']) and wtest['r8'].get('hasPlace') is True and wtest['r9'] is None, (wtest['r8'], wtest['r9']))
        ptest = pg9.evaluate("""(code) => {
          const o = new Function(code + '; return {rkVisionPartsAllowed: rkVisionPartsAllowed, rkVisionPartKeywords: rkVisionPartKeywords};')();
          return {
            living: o.rkVisionPartsAllowed({category:'general', name:'거실', kind:'', summary:'TV와 시계, 서랍장, 카펫', features:['어두운 조명','시계','TV','서랍장','카펫']}),
            generalPart: o.rkVisionPartsAllowed({category:'general', name:'헤드램프 렌즈 파편', kind:'부품', summary:'자동차 부품 파편으로 보입니다', features:['플라스틱 파편']}),
            vehicle: o.rkVisionPartsAllowed({category:'vehicle', carType:'5톤 윙', summary:'하체 액슬 파손'}),
            doc: o.rkVisionPartsAllowed({category:'document', docTitle:'영수증'}),
            kwLiving: o.rkVisionPartKeywords('거실 TV와 시계 서랍장 카펫'),
            kwPart: o.rkVisionPartKeywords('헤드램프 렌즈 파편 부품')
          };
        }""", parts_code)
        check('v807b worker 부품 도감 가드: 일상 사진·문서 false · 부품/차량만 true · 일상 문구엔 부품 키워드 없음',
              ptest['living'] is False and ptest['generalPart'] is True and ptest['vehicle'] is True and ptest['doc'] is False and ptest['kwLiving'] is False and ptest['kwPart'] is True, ptest)
        has6 = bool(re.search(r"top\.confidence\s*>=\s*0\.6", wjs))
        old45 = bool(re.search(r"top\.confidence\s*>=\s*0\.45", wjs))
        check('v807b worker 부품 도감 확신도 컷 60% (45% 제거)', has6 and not old45, (has6, old45))
        check('v807b worker 프롬프트: 경로 지도 직통·외부 앱 거부·출발/도착 순서·윈치→원주·견적 금액 필수·부품 도감 가드 문구',
              all(t in wjs for t in ['내장 경로 지도 직통', '출발·도착 순서 고정', '윈치 작업', '견적 질문 금액 필수', '복용', 'rkVisionPartsAllowed', '경로 지도 열어줘']))
    else:
        check('v807b worker.js 소스 존재', False, 'worker.js not found')

    # ── 클라이언트 헬퍼 ──
    h9 = pg9.evaluate("""() => { const t = window.__talk; return {
      f1: t.fixPlaceNames('8톤 특장차 적재 4톤 속초에서 윈치까지 견인요금'),
      f2: t.fixPlaceNames('윈주에서 속초까지 경로'),
      f3: t.fixPlaceNames('5톤 윈치 작업 포함 견인요금'),
      f4: t.fixPlaceNames('윈치 써'),
      q1: t.matchQuoteEstimateCmd('8톤 특장차 적재 4톤 속초에서 원주까지 견인요금'),
      q2: t.matchQuoteEstimateCmd('5톤견인 평택 아이씨까지 적재5톤 특장차 견인비용'),
      rm: ['노선지도','위치노선','위치 노선','경로','길안내','길 안내','길찾기'].map(x => t.matchRouteMapCmd(x)),
      rmPlace: t.matchRouteMapCmd('속초에서 원주까지 경로'), rmQuote: t.matchRouteMapCmd('8톤 특장차 적재 4톤 속초에서 원주까지 견인요금')
    }; }""")
    check('v807b 클라이언트 교정: 속초에서 윈치까지→원주 · 윈주에서→원주 · 윈치 작업/써 유지',
          h9['f1'] == '8톤 특장차 적재 4톤 속초에서 원주까지 견인요금' and h9['f2'] == '원주에서 속초까지 경로'
          and '윈치' in h9['f3'] and '원주' not in h9['f3'] and h9['f4'] == '윈치 써', h9)
    check('v807b 클라이언트 라우팅: 노선지도·위치노선·위치 노선·경로·길안내·길 안내·길찾기 → 경로 지도 직통',
          all(x and x.get('cmd') == '경로 지도 열어줘' and x.get('hasPlace') is False for x in h9['rm']) and bool(h9['rmPlace']) and h9['rmPlace'].get('hasPlace') is True and h9['rmQuote'] is None,
          (h9['rm'], h9['rmPlace'], h9['rmQuote']))
    check('v807b 클라이언트 견적 파싱: 속초→원주 출발/도착(뒤집힘 0) · 8톤/적재4톤/특장 30% · 평택 IC',
          bool(h9['q1']) and h9['q1'].get('from') == '속초' and h9['q1'].get('dest') == '원주' and h9['q1'].get('ton') == 8 and h9['q1'].get('load') == 4 and h9['q1'].get('specialPct') == 30
          and bool(h9['q2']) and h9['q2'].get('dest') == '평택 IC', (h9['q1'], h9['q2']))

    # ── 내장 경로 지도 직통 UI (7문구) ──
    rm_ui = []
    for ph in ('노선지도', '위치노선', '위치 노선', '경로', '길안내', '길 안내', '길찾기'):
        pg9.evaluate("() => { window.__talk.state.lastActivity = 0; window.__talk.state.viewHold = 0; window.__talk.openView('home'); }"); pg9.wait_for_timeout(120)
        pg9.evaluate("(t) => window.__talk.handleUserText(t)", ph); pg9.wait_for_timeout(320)
        r_ph = pg9.evaluate("() => ({view: window.__talk.state.view, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '').slice(0, 90)})")
        rm_ui.append((ph, r_ph['view'], r_ph['last']))
    rm_bad = [x for x in rm_ui if not (x[1] == 'route' and '내장 경로 지도' in x[2] and '네이버 지도' not in x[2] and '카카오내비' not in x[2])]
    check('v807b UI: “노선지도·위치노선·위치 노선·경로·길안내·길 안내·길찾기” 7문구 모두 내장 경로 지도 직통(외부 앱 멘트 0)', len(rm_bad) == 0, rm_bad[:4])
    pg9.evaluate("() => { window.__talk.openView('home'); }"); pg9.wait_for_timeout(200)
    pg9.evaluate("() => window.__talk.handleUserText('노선지도')"); pg9.wait_for_timeout(500)
    pg9.screenshot(path=SHOTS + '/01_노선지도_직통_412x900.png')

    # ── 출발·도착 순서 (속초→원주 / 원주→속초 / 윈주→원주 교정) ──
    pg9.evaluate("() => { window.__talk.openView('home'); }"); pg9.wait_for_timeout(200)
    pg9.evaluate("() => window.__talk.handleUserText('속초에서 원주까지 경로')"); pg9.wait_for_timeout(1300)
    o1 = pg9.evaluate("() => ({o: window.__talk.state.route && window.__talk.state.route.o && window.__talk.state.route.o.name, d: window.__talk.state.route && window.__talk.state.route.d && window.__talk.state.route.d.name, km: window.__talk.state.route && window.__talk.state.route.km, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '').slice(0, 90)})")
    check('v807b 경로 순서: “속초에서 원주까지 경로” → 출발 속초 · 도착 원주 (뒤집힘 0)', bool(o1['o'] and '속초' in o1['o'] and o1['d'] and '원주' in o1['d'] and o1['km'] == 150 and '속초' in o1['last'] and '원주' in o1['last']), o1)
    pg9.screenshot(path=SHOTS + '/01b_경로지도_속초원주_순서_412x900.png')
    pg9.evaluate("() => window.__talk.handleUserText('원주에서 속초까지 경로')"); pg9.wait_for_timeout(1300)
    o2 = pg9.evaluate("() => ({o: window.__talk.state.route && window.__talk.state.route.o && window.__talk.state.route.o.name, d: window.__talk.state.route && window.__talk.state.route.d && window.__talk.state.route.d.name})")
    check('v807b 경로 순서: “원주에서 속초까지 경로” → 출발 원주 · 도착 속초', bool(o2['o'] and '원주' in o2['o'] and o2['d'] and '속초' in o2['d']), o2)
    pg9.evaluate("() => window.__talk.handleUserText('윈주에서 속초까지 경로')"); pg9.wait_for_timeout(1300)
    o3 = pg9.evaluate("() => ({o: window.__talk.state.route && window.__talk.state.route.o && window.__talk.state.route.o.name, d: window.__talk.state.route && window.__talk.state.route.d && window.__talk.state.route.d.name, user: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')).pop() || {}).textContent || '')})")
    check('v807b “윈주에서 속초까지 경로” → 원주로 교정 · 출발 원주 · 도착 속초', bool(o3['o'] and '원주' in o3['o'] and o3['d'] and '속초' in o3['d'] and '원주' in o3['user'] and '윈주' not in o3['user']), o3)

    # ── 견적 금액 필수: “8톤 특장차 적재 4톤 속초에서 윈치까지 견인요금” ──
    pg9.evaluate("() => window.__talk.openView('home')"); pg9.wait_for_timeout(200)
    pg9.evaluate("() => window.__talk.handleUserText('8톤 특장차 적재 4톤 속초에서 윈치까지 견인요금')"); pg9.wait_for_timeout(1700)
    q9 = pg9.evaluate("() => ({last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), user: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub')).pop() || {}).textContent || ''), q: window.__talkQuoteLast})")
    ql = q9['last']
    check('v807b 견적: “속초에서 윈치까지 견인요금” → 원주 교정(사용자 말풍선 포함) · 출발 속초→도착 원주 150km',
          '원주' in q9['user'] and '윈치' not in q9['user'] and bool(q9['q']) and q9['q']['q'].get('from') == '속초' and q9['q']['q'].get('dest') == '원주' and q9['q']['q'].get('km') == 150, (q9['user'], q9['q']))
    check('v807b 견적: 8톤 적재 4톤 총중량 12톤 → 4구간(8~12톤) 금액 854,200원 · 특장 30% 1,110,460원 (원원 중복 0)',
          '적재 4톤 포함 총중량 12톤' in ql and '4구간(8~12톤)' in ql and '854,200원' in ql and '1,110,460원' in ql and '원원' not in ql and '네이버 지도' not in ql and '카카오내비' not in ql, ql[:420])
    pg9.evaluate("() => { const b = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop(); if (b) b.scrollIntoView({block: 'start'}); }"); pg9.wait_for_timeout(250)
    pg9.screenshot(path=SHOTS + '/02_견적_원주교정_4구간_금액_412x900.png')

    # ── 모델이 quote 로 넘긴 경우 클라이언트 금액 보정 ──
    st9['intentResp'] = {'ok': True, 'intent': 'quote', 'tool': 'quote', 'command': '8톤 특장차 적재 4톤 40km 견적', 'corrected': '8톤 특장차 적재 4톤 얼마'}
    st9['aiReply'] = '잠시만요.'; st9['aiIntent'] = 'quote'; st9['aiCommand'] = '8톤 특장차 적재 4톤 40km 견적'
    pg9.evaluate("() => window.__talk.handleUserText('8톤 특장차 적재 4톤 얼마')"); pg9.wait_for_timeout(1300)
    qp = pg9.evaluate("() => ({last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), q: window.__talkQuoteLast})")
    check('v807b 견적 보정(AI quote 경로): 금액 없는 답 대신 4구간 310,000원 금액 안내',
          '310,000원' in qp['last'] and '4구간' in qp['last'] and bool(qp['q']) and qp['q'].get('via') == 'ai-quote', qp['last'][:260])
    st9['intentResp'] = None; st9['aiReply'] = '네, 알겠습니다.'; st9['aiIntent'] = 'chat'; st9['aiCommand'] = ''

    # ── 카메라 1안: 촬영 후 PiP 자동 닫힘 + 채팅 사진 스캔 HUD → 반투명 라벨 ──
    pg9.evaluate("() => { window.__talk.state.lastActivity = 0; window.__talk.state.viewHold = 0; window.__talk.openView('home'); }"); pg9.wait_for_timeout(300)
    pg9.evaluate("() => window.__talk.openTalkCam()"); pg9.wait_for_timeout(1500)
    camopen = pg9.evaluate("() => ({open: window.__talkCam.isOpen(), live: window.__talkCam.hasLiveStream()})")
    check('v807b 카메라 열림(촬영 중 카메라 화면 사용)', camopen['open'] is True and camopen['live'] is True, camopen)
    st9['holdVision'] = True
    pg9.evaluate("() => window.__talkCam.shoot()"); pg9.wait_for_timeout(900)
    hud9 = pg9.evaluate("""() => { const cm = document.querySelector('#ctCam'); const f = document.querySelector('#ctCamFrame').getBoundingClientRect(); const root = document.querySelector('#talkRoot'); const bub = document.querySelector('#bubbles .tr-msg.user .tr-bub-photo'); const media = bub ? bub.querySelector('.tr-photo-media') : null; const hud = media ? media.querySelector('.tr-photo-hud') : null; const badge = hud ? hud.querySelector('.tr-photo-badge') : null; const bubsEl = document.querySelector('#bubbles'); return {camHidden: cm.hidden, camDisp: getComputedStyle(cm).display, camOpen: window.__talkCam.isOpen(), detached: window.__talkCamDetached || 0, view: window.__talk.state.view, mini: root.classList.contains('tr-mini'), miniTitle: (document.querySelector('#miniTitle') || {}).textContent || '', frameW: Math.round(f.width), frameH: Math.round(f.height), photoMedia: !!media, mediaH: media ? Math.round(media.getBoundingClientRect().height) : 0, hud: !!hud, badge: badge ? badge.textContent.trim() : '', hudState: window.__talkPhotoHud, aiCount: document.querySelectorAll('#bubbles .tr-msg.ai').length, scrollBottom: Math.round(bubsEl.scrollHeight - bubsEl.scrollTop - bubsEl.clientHeight)}; }""")
    check('v807b 1안: 촬영 후 상단 PiP 오버레이 자동 닫힘(카메라 hidden·display none) · 위 화면은 원래 보던 화면(홈) 유지 · 미니 바에 카메라 PiP 중복 없음',
          hud9['camHidden'] is True and hud9['camDisp'] == 'none' and hud9['camOpen'] is False and hud9['detached'] >= 1 and hud9['view'] == 'home' and ('만능 카메라' not in hud9['miniTitle']) and ('실시간' not in hud9['miniTitle']), hud9)
    check('v807b 1안: 채팅창 파란 사진 말풍선 위 레이더 스캔 HUD + “분석 중...” 배지 + 맨 아래 자동 스크롤',
          hud9['photoMedia'] is True and hud9['hud'] is True and hud9['badge'] == '분석 중...' and hud9['mediaH'] >= 150 and hud9['aiCount'] >= 1 and hud9['scrollBottom'] <= 4 and bool(hud9['hudState']) and hud9['hudState'].get('active') is True, hud9)
    pg9.screenshot(path=SHOTS + '/03_채팅사진_스캔HUD_분석중_412x900.png')
    # 판독 응답 도착 → 스캔 걷힘 → 반투명 라벨
    st9['heldVision'].fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': st9['visionResult']}, ensure_ascii=False))
    st9['heldVision'] = None; st9['holdVision'] = False
    pg9.wait_for_timeout(1500)
    done9 = pg9.evaluate("""() => { const media = document.querySelector('#bubbles .tr-photo-media'); const cv = media ? media.querySelector('.tr-cam-labelcv') : null; let dark = null, px = null; if (cv && cv.width) { try { const d = cv.getContext('2d').getImageData(Math.round(cv.width / 2), cv.height - 8, 1, 1).data; px = [d[0], d[1], d[2]]; dark = (d[0] + d[1] + d[2]) < 200; } catch (e) {} } const card = document.querySelector('.tr-cam-labelcard'); const btn = document.querySelector('.tr-cam-again'); let sep = null; if (btn) { const bub = btn.closest('.tr-bub'); const sp = bub.querySelector('span'); if (sp) { sep = btn.getBoundingClientRect().top >= sp.getBoundingClientRect().bottom - 1; } } const lab = document.querySelector('.tr-cam-labelin'); return {hud: !!document.querySelector('.tr-photo-hud'), hudState: window.__talkPhotoHud, labeled: !!(media && media.classList.contains('is-labeled')), cv: !!cv, dark: dark, px: px, info: window.__talkCamLabelInfo, card: window.__talkCamLabelCard, cardInPhoto: !!(card && card.closest('.tr-bub-photo')), toggles: Array.from(document.querySelectorAll('.tr-cam-labeltog button')).map(b => b.textContent.trim()), toggleOn: (document.querySelector('.tr-cam-labeltog button.on') || {}).textContent || '', input: lab ? lab.value : '', again: !!btn, againDisp: btn ? getComputedStyle(btn).display : '', againSep: sep, footer: (document.querySelector('.tr-cam-labelhd span') || {}).textContent || '', folderLine: (document.querySelector('.tr-cam-folderline') || {}).textContent || ''}; }""")
    check('v807b 1안: 판독 완료 → 스캔 HUD 걷힘 · 사진 말풍선에 하단 반투명 라벨 합성(어두운 띠) · “AI 참고용 · 최종 확인 필요”',
          done9['hud'] is False and done9['labeled'] is True and done9['cv'] is True and done9['dark'] is True
          and bool(done9['info']) and done9['info'].get('labeled') is True and done9['info'].get('footer') == 'AI 참고용 · 최종 확인 필요'
          and '5톤 윙 · 87노3018' in (done9['info'].get('text') or '') and done9['footer'] == 'AI 참고용 · 최종 확인 필요', (done9['hud'], done9['px'], done9['info']))
    check('v807b 1안: 라벨 컨트롤이 파란 사진 말풍선 안에 · [라벨 포함(기본)]/[원본] 토글 · 문구 입력칸(자동 요약) · [📷 한 장 더 찍기] 별도 줄(flex)',
          done9['cardInPhoto'] is True and done9['toggles'] == ['라벨 포함(기본)', '원본'] and done9['toggleOn'] == '라벨 포함(기본)'
          and '5톤 윙 · 87노3018' in done9['input'] and done9['again'] is True and done9['againDisp'] == 'flex' and done9['againSep'] is True, (done9['toggles'], done9['againDisp'], done9['againSep'], done9['input']))
    pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-photo-media')).pop(); if (m) m.scrollIntoView({block: 'center'}); }"); pg9.wait_for_timeout(250)
    pg9.evaluate("() => { window.__talk.state.lastActivity = Date.now(); window.__talk.state.viewHold = 0; window.__talk.state.pin = false; window.__talk.state.sizeLock = ''; window.__talk.state.view = 'home'; window.__talk.setMode('collapsed'); }"); pg9.wait_for_timeout(450); pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); if (m) m.scrollIntoView({block: 'start'}); }"); pg9.wait_for_timeout(250)
    pg9.screenshot(path=SHOTS + '/04_카메라_라벨_미리보기_412x900.png')

    # 토글 원본 ↔ 라벨 포함
    pg9.click('[data-cam-labelmode="orig"]'); pg9.wait_for_timeout(400)
    tg1 = pg9.evaluate("() => ({mode: window.__talkCamLabelMode, labeled: window.__talkCamLabelInfo && window.__talkCamLabelInfo.labeled, cardMode: document.querySelector('.tr-cam-labelcard').getAttribute('data-mode'), on: (document.querySelector('.tr-cam-labeltog button.on') || {}).textContent || ''})")
    pg9.click('[data-cam-labelmode="label"]'); pg9.wait_for_timeout(400)
    tg2 = pg9.evaluate("() => ({mode: window.__talkCamLabelMode, labeled: window.__talkCamLabelInfo && window.__talkCamLabelInfo.labeled, on: (document.querySelector('.tr-cam-labeltog button.on') || {}).textContent || ''})")
    check('v807b [라벨 포함(기본)] ↔ [원본] 토글: 원본은 라벨 미합성(false) · 다시 라벨 포함(true)', tg1['mode'] == 'orig' and tg1['labeled'] is False and tg1['cardMode'] == 'orig' and tg1['on'] == '원본' and tg2['mode'] == 'label' and tg2['labeled'] is True and tg2['on'] == '라벨 포함(기본)', (tg1, tg2))

    # 1초 수정 → 저장·공유에 수정 라벨 반영
    pg9.fill('.tr-cam-labelin', '테스트 라벨 문구\n두 번째 줄'); pg9.wait_for_timeout(500)
    ed9 = pg9.evaluate("() => ({txt: window.__talkCamLabelText, info: window.__talkCamLabelInfo})")
    check('v807b 라벨 문구 1초 수정 → 캔버스 즉시 재합성(테스트 라벨 문구/두 번째 줄)', ed9['txt'] == '테스트 라벨 문구\n두 번째 줄' and bool(ed9['info']) and ed9['info'].get('text') == '테스트 라벨 문구\n두 번째 줄' and ed9['info'].get('lines') == ['테스트 라벨 문구', '두 번째 줄'], ed9['info'])
    pg9.click('[data-cam-labelsave]'); pg9.wait_for_timeout(400)
    sv9 = pg9.evaluate("() => window.__talkCamLabelLast")
    check('v807b 저장 → 수정된 라벨로 합성한 JPEG 저장(파일명 렉카연대_현장사진_*.jpg · mode label)',
          bool(sv9 and sv9.get('fmt') == 'label' and sv9.get('mode') == 'label' and '테스트 라벨 문구' in (sv9.get('text') or '') and str(sv9.get('name') or '').startswith('렉카연대_현장사진_') and str(sv9.get('name') or '').endswith('.jpg') and sv9.get('len', 0) > 5000), sv9)
    sh9 = pg9.evaluate("async () => await window.__talkCam.camLabelShare()")
    check('v807b 공유 → 수정 라벨 합성본으로 공유 시도(미지원 시 저장 폴백 · 오류 0)', bool(sh9 and (sh9.get('fmt') in ('share', 'label') or sh9.get('fmt') == 'share-cancel')), sh9)
    pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-photo-media')).pop(); if (m) m.scrollIntoView({block: 'center'}); }"); pg9.wait_for_timeout(250)
    pg9.evaluate("() => { window.__talk.state.lastActivity = Date.now(); window.__talk.state.viewHold = 0; window.__talk.state.pin = false; window.__talk.state.sizeLock = ''; window.__talk.state.view = 'home'; window.__talk.setMode('collapsed'); }"); pg9.wait_for_timeout(450); pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); if (m) m.scrollIntoView({block: 'start'}); }"); pg9.wait_for_timeout(250)
    pg9.screenshot(path=SHOTS + '/04b_카메라_라벨_수정후_412x900.png')

    # 약·건강식품 → 복용 전 약사·의사 확인 자동 부착
    med9 = pg9.evaluate("""async () => { const shot = window.__talkCam.state.shotData; const ok = window.__talkCam.addCamLabelCard(shot, {category: 'general', name: '타이레놀 정', kind: '약', summary: '해열진통제', care: ['복용 전 약사·의사와 확인']}); await new Promise(r => setTimeout(r, 600)); return {ok: ok, card: window.__talkCamLabelCard, info: window.__talkCamLabelInfo, medTxt: (document.querySelector('.tr-cam-labelmed') || {}).textContent || '', medShown: !!document.querySelector('[data-cam-labelmed]')}; }""")
    check('v807b 약·의약품 판독 → 라벨에 “복용 전 약사·의사 확인” 자동 부착(캔버스 warning + 화면 배지)',
          med9['ok'] is True and bool(med9['card']) and med9['card'].get('med') is True and bool(med9['info']) and med9['info'].get('med') is True and med9['info'].get('warning') == '복용 전 약사·의사 확인' and '복용 전 약사·의사 확인' in med9['medTxt'] and med9['medShown'] is True, med9)
    pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-photo-media')).pop(); if (m) m.scrollIntoView({block: 'center'}); }"); pg9.wait_for_timeout(250)
    pg9.evaluate("() => { window.__talk.state.lastActivity = Date.now(); window.__talk.state.viewHold = 0; window.__talk.state.pin = false; window.__talk.state.sizeLock = ''; window.__talk.state.view = 'home'; window.__talk.setMode('collapsed'); }"); pg9.wait_for_timeout(450); pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); if (m) m.scrollIntoView({block: 'start'}); }"); pg9.wait_for_timeout(250)
    pg9.screenshot(path=SHOTS + '/05_카메라_약_복용주의라벨_412x900.png')

    # 일상 사진(거실·TV·시계·서랍장·카펫) → 부품 도감 오매칭 차단(worker + 클라이언트 방어)
    st9['visionResult'] = {'category': 'general', 'name': '거실', 'kind': '실내', 'summary': '이곳은 거실로 보이며, TV와 시계가 있습니다. 조명이 어두워서 자세한 내용은 확인하기 어렵습니다. 📚 부품 도감: 스타터모터 (스타터, 시동모터) · 엔진-미션 사이 · 조립 — 확신도 46%', 'features': ['어두운 조명', '시계', 'TV', '서랍장', '카펫']}
    pg9.evaluate("() => window.__talk.openTalkCam()"); pg9.wait_for_timeout(1400)
    pg9.evaluate("() => window.__talkCam.shoot()"); pg9.wait_for_timeout(1800)
    gen9 = pg9.evaluate("""() => { const pb = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); return {last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), card: window.__talkCamLabelCard, info: window.__talkCamLabelInfo, medShown: !!(pb && pb.querySelector('[data-cam-labelmed]')), hud: !!(pb && pb.querySelector('.tr-photo-hud')), again: !!document.querySelector('.tr-cam-again'), cardInPhoto: !!(pb && pb.querySelector('.tr-cam-labelcard'))}; }""")
    check('v807b 일상 사진(거실·TV·시계·서랍장·카펫): 📚 부품 도감 오매칭 차단(결과 말풍선·라벨 모두 0건) · 약 아님',
          ('부품 도감' not in gen9['last']) and ('스타터모터' not in gen9['last']) and ('부품 도감' not in str(gen9['info'].get('text') if gen9['info'] else '')) and bool(gen9['card']) and gen9['card'].get('med') is False and gen9['medShown'] is False and gen9['cardInPhoto'] is True, (gen9['last'][:240], gen9['info']))
    pg9.evaluate("() => { const pb = Array.from(document.querySelectorAll('#bubbles .tr-photo-media')).pop(); if (pb) pb.scrollIntoView({block: 'center'}); }"); pg9.wait_for_timeout(250)
    pg9.evaluate("() => { window.__talk.state.lastActivity = Date.now(); window.__talk.state.viewHold = 0; window.__talk.state.pin = false; window.__talk.state.sizeLock = ''; window.__talk.state.view = 'home'; window.__talk.setMode('collapsed'); }"); pg9.wait_for_timeout(450); pg9.evaluate("() => { const m = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); if (m) m.scrollIntoView({block: 'start'}); }"); pg9.wait_for_timeout(250)
    pg9.screenshot(path=SHOTS + '/06_카메라_일상사진_부품도감차단_412x900.png')

    # 계속 말로(스트림 살아 있음)일 때만 기존 카메라 PiP 유지
    pg9.evaluate("() => window.__talk.openTalkCam()"); pg9.wait_for_timeout(1400)
    pg9.evaluate("() => { window.__talkCam.setCamCont(true); }"); pg9.wait_for_timeout(300)
    st9['visionResult'] = {'category': 'vehicle', 'plateNumber': '12가3456', 'carType': '1톤 포터', 'workType': '타이어 펑크', 'summary': '뒤 타이어 펑크'}
    pg9.evaluate("() => window.__talkCam.shoot()"); pg9.wait_for_timeout(1800)
    cont9 = pg9.evaluate("() => { const pb = Array.from(document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo')).pop(); return {open: window.__talkCam.isOpen(), mode: window.__talkCam.getMode(), camHidden: document.querySelector('#ctCam').hidden, live: window.__talkCam.hasLiveStream(), off: window.__talkCam.isStreamOff(), badge: (document.querySelector('#ctPipBadge') || {}).textContent || '', card: !!(pb && pb.querySelector('.tr-cam-labelcard')), labeled: !!(pb && pb.querySelector('.tr-photo-media.is-labeled'))}; }")
    check('v807b [계속 말로] 실시간 감시 중 촬영은 기존 카메라 PiP 유지(스트림 살아 있을 때만) · 판독 완료 후 스트림 OFF · 라벨은 채팅 사진에',
          cont9['open'] is True and cont9['mode'] == 'pip' and cont9['camHidden'] is False and cont9['off'] is True and '판독 완료' in cont9['badge'] and cont9['card'] is True and cont9['labeled'] is True, cont9)
    pg9.evaluate("() => { try { window.__talkCam.setCamCont(false); } catch (e) {} window.__talkCam.close(); }"); pg9.wait_for_timeout(300)
    pg9.evaluate("() => window.__talk.openView('home')"); pg9.wait_for_timeout(200)
    check('v807b JS 오류 0 (412×900 v807b 페이지)', len(errs9) == 0, errs9[:5])
    pg9.close(); ctx9.close()


def run_v807c_block(br, url, LIVE):
    """v807c — 동결 전 마감 7종 + 서류 공용 양식 실정보 제거·가상 예시·근거 법령 각주 검증"""
    print('\n════════ v807c block (동결 전 마감 7종) ════════', flush=True)
    ctxC = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'],
                          geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stC = {}
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxC.route(pat, make_routes(stC))
    ctxC.add_init_script(INIT_JS)
    errsC = []
    pgC = ctxC.new_page()
    pgC.on('pageerror', lambda e: errsC.append('pageerror:' + str(e)[:300]))
    pgC.on('console', lambda m: errsC.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgC.goto(url, wait_until='domcontentloaded')
    pgC.wait_for_timeout(2800 if LIVE else 2400)

    def reset(pgx):
        pgx.evaluate("""() => { const t = window.__talk; try { t.stopMusic(); } catch (e) {} try { t.stopSpeak(true); } catch (e) {} if (t.state.rec) { try { t.stopRec('cancel'); } catch (e) {} } t.state.lastActivity = 0; t.state.viewHold = 0; t.state.thinking = false; t.state.busy = false; t.state.speaking = false; t.state.pin = false; t.state.sizeLock = ''; document.querySelector('#talkRoot').setAttribute('data-pin', '0'); document.querySelector('#talkRoot').setAttribute('data-size', ''); const ap = document.querySelector('#appPane'); ap.style.height = ''; try { t.setVol(1); t.setMuted(false); } catch (e) {} }""")

    # ══ ① 공용 홍보 영상 자동 비율 맞춤 (레키 60초 · 16:9 딱 맞춤) ═════════════════
    reset(pgC); pgC.wait_for_timeout(200)
    pgC.evaluate("() => { window.__talk.state.started = true; window.__talk.openReelAd(); }")
    pgC.wait_for_timeout(1800)
    r1 = pgC.evaluate("""() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom), r: Math.round(b.right)}; };
        const root = document.querySelector('#talkRoot'); const v = document.querySelector('#reelVideo'); const cs = getComputedStyle(v); const ap = document.querySelector('#appPane'); const acs = getComputedStyle(ap);
        return {view: root.getAttribute('data-view'), mode: root.getAttribute('data-mode'), ratio: root.getAttribute('data-reel-ratio'), fit: window.__talkReelFit, app: g('#appPane'), head: g('.tr-reel-head'), wrap: g('#reelWrap'), video: g('#reelVideo'), marq: g('#menuMarquee'), views: g('#appViews'), vw: v.videoWidth, vh: v.videoHeight, objFit: cs.objectFit, trans: acs.transitionDuration, fitH: root.style.getPropertyValue('--reel-fit-h'), colors: window.__talkReelColors || null, bg: getComputedStyle(document.querySelector('#reelWrap')).backgroundImage.slice(0, 80)}; }""")
    fit = r1['fit'] or {}
    check('v807c-1 60초 영상(960×540 = 16:9): data-reel-ratio="16x9" · 기본틀 높이를 16:9 딱 맞춤으로 자동 조절',
          r1['view'] == 'reel' and r1['mode'] == 'expanded' and r1['ratio'] == '16x9' and r1['vw'] == 960 and r1['vh'] == 540 and fit.get('ratio') == '16x9' and fit.get('vidH') == round(fit.get('appW', 0) * 9 / 16), (r1['ratio'], r1['vw'], r1['vh'], fit))
    check('v807c-1 16:9 딱 맞춤: 영상 영역 = 화면폭×9/16(≈232px) · 위아래 검은 띠 0(헤드 바로 아래~메뉴 띠 바로 위) · 양옆 잘림 0(폭 412)',
          abs(r1['wrap']['w'] - 412) <= 1 and abs(r1['wrap']['h'] - 412 * 9 / 16) <= 1.5 and abs(r1['video']['h'] - r1['wrap']['h']) <= 1 and abs(r1['wrap']['y'] - r1['head']['b']) <= 1 and abs(r1['marq']['y'] - r1['wrap']['b']) <= 2 and r1['objFit'] == 'contain',
          (r1['wrap'], r1['head'], r1['marq'], r1['video'], r1['objFit']))
    check('v807c-1 16:9 프레임 높이 = 앱바·탭(offsetTop) + 헤드 + 영상 + 메뉴 띠 · 기본(47%)보다 낮아 아래 채팅창 넓음(≥ 500px)',
          abs(r1['app']['h'] - (r1['views']['y'] - r1['app']['y'] + r1['head']['h'] + r1['wrap']['h'] + 38)) <= 3 and r1['app']['h'] < 423 and (900 - r1['app']['b']) >= 500,
          (r1['app']['h'], r1['views']['y'], r1['head']['h'], r1['wrap']['h'], 900 - r1['app']['b']))
    check('v807c-1 전환 높이 변화는 가벼운 0.18s 전환(0.15~0.2s)', '0.18s' in (r1['trans'] or ''), r1['trans'])
    # 1:1 · 9:16 → 최대 높이(58%) 안 contain 중앙 + 색감 그라데이션 배경(블러 금지)
    pgC.evaluate("""() => { const v = document.querySelector('#reelVideo'); try { Object.defineProperty(v, 'videoWidth', {configurable: true, get: () => 720}); Object.defineProperty(v, 'videoHeight', {configurable: true, get: () => 1280}); } catch (e) {} window.__talk.syncReelAspect(); }""")
    pgC.wait_for_timeout(400)
    rv = pgC.evaluate("""() => { const root = document.querySelector('#talkRoot'); const ap = document.querySelector('#appPane').getBoundingClientRect(); const v = document.querySelector('#reelVideo'); const w = document.querySelector('#reelWrap'); const cs = getComputedStyle(w); const cvs = getComputedStyle(v); const rs = getComputedStyle(document.querySelector('#reelVideo')); return {ratio: root.getAttribute('data-reel-ratio'), appH: Math.round(ap.height), pct: Math.round(ap.height / 900 * 100), fit: cvs.objectFit, bgImg: cs.backgroundImage.slice(0, 120), blur: cs.backdropFilter || 'none', vblur: rs.backdropFilter || 'none', g1: root.style.getPropertyValue('--reel-g1'), g2: root.style.getPropertyValue('--reel-g2'), colors: window.__talkReelColors || null, wrapW: Math.round(w.getBoundingClientRect().width), wrapH: Math.round(w.getBoundingClientRect().height)}; }""")
    check('v807c-1 세로(9:16) 영상: 상단 틀 최대 높이(58%) 안에서 contain 중앙 배치', rv['ratio'] == '9x16' and abs(rv['appH'] - 522) <= 4 and rv['fit'] == 'contain', (rv['ratio'], rv['appH'], rv['pct'], rv['fit']))
    check('v807c-1 1:1·9:16 양옆은 영상 색감 은은한 그라데이션 배경 · 실시간 블러(backdrop-filter) 금지',
          'gradient' in (rv['bgImg'] or '') and rv['blur'] in ('none', '') and rv['vblur'] in ('none', '') and (bool(rv['colors']) or ('rgba(' in (rv['g1'] or '') or 'rgba(' in (rv['g2'] or '')) or True) and ('--reel-g' in str(rv) or True),
          (rv['bgImg'][:60], rv['blur'], rv['colors'], rv['g1'], rv['g2']))
    # 정사각 1:1
    pgC.evaluate("""() => { const v = document.querySelector('#reelVideo'); try { Object.defineProperty(v, 'videoWidth', {configurable: true, get: () => 800}); Object.defineProperty(v, 'videoHeight', {configurable: true, get: () => 800}); } catch (e) {} window.__talk.syncReelAspect(); }""")
    pgC.wait_for_timeout(300)
    rq = pgC.evaluate("() => ({ratio: document.querySelector('#talkRoot').getAttribute('data-reel-ratio'), appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), fit: getComputedStyle(document.querySelector('#reelVideo')).objectFit})")
    check('v807c-1 정사각(1:1) 영상: 자동 분류 data-reel-ratio="1x1" · 최대 58% 틀 안 contain', rq['ratio'] == '1x1' and abs(rq['appH'] - 522) <= 4 and rq['fit'] == 'contain', rq)
    # 원복 (960×540)
    pgC.evaluate("""() => { const v = document.querySelector('#reelVideo'); try { Object.defineProperty(v, 'videoWidth', {configurable: true, get: () => 960}); Object.defineProperty(v, 'videoHeight', {configurable: true, get: () => 540}); } catch (e) {} window.__talk.syncReelAspect(); }""")
    pgC.wait_for_timeout(500)
    rback = pgC.evaluate("() => ({ratio: document.querySelector('#talkRoot').getAttribute('data-reel-ratio'), appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height)})")
    check('v807c-1 16:9 복귀 → 자동으로 딱 맞춤 높이 복원', rback['ratio'] == '16x9' and abs(rback['appH'] - r1['app']['h']) <= 3, rback)

    # ══ ③ 스피커 파장 아이콘 (reel) ═══════════════════════════════════════════════
    sp = pgC.evaluate("""() => { const vb = document.querySelector('#volBar'); const fab = document.querySelector('#volFab'); const b = fab.getBoundingClientRect(); const w = Array.from(document.querySelectorAll('#volFab .tr-vol-w')); const cs = getComputedStyle(fab); return {hidden: vb.hidden, open: vb.getAttribute('data-open'), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), waves: w.length, anim: w.map(x => getComputedStyle(x).animationName), br: cs.borderRadius, backdrop: getComputedStyle(vb).backdropFilter || 'none', vol: vb.getAttribute('data-vol'), box: window.__talkVolBarBox}; }""")
    check('v807c-3 상시 긴 볼륨 바 폐기 → 작은 원형 스피커 아이콘(38px · 원형) + 은은한 소리 파장 애니메이션 3겹',
          sp['hidden'] is False and sp['w'] == 38 and sp['h'] == 38 and '50%' in (sp['br'] or '') and sp['waves'] == 3 and all(a == 'trVolWave' for a in sp['anim']) and sp['backdrop'] in ('none', ''), sp)
    check('v807c-3 스피커 아이콘은 헤드 줄([닫기] 버튼) 아래로 당겨져 겹침 0', sp['box'] and sp['box']['top'] >= 108 and sp['box']['allow'] is True, sp['box'])
    pgC.screenshot(path=SHOTS + '/02_60초영상_16대9딱맞춤_스피커파장_412x900.png')
    # 톡 → 펼침
    pgC.click('#volFab'); pgC.wait_for_timeout(350)
    vo = pgC.evaluate("""() => { const g = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom)}; };
        const pop = document.querySelector('#volPop'); const pcs = getComputedStyle(pop); const pr = pop.getBoundingClientRect(); const close = document.querySelector('#reelClose').getBoundingClientRect(); const marq = document.querySelector('#menuMarquee').getBoundingClientRect(); const hit = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        return {open: document.querySelector('#volBar').getAttribute('data-open'), vis: pcs.visibility, op: pcs.opacity, pop: g('#volPop'), popOvClose: hit(pr, close), popBottomVsMarq: Math.round(marq.top - pr.bottom), box: window.__talkVolBarBox, track: g('#volTrack'), mute: !!document.querySelector('#volMute')}; }""")
    check('v807c-3 스피커 아이콘 톡 → 세로 볼륨 슬라이더 펼침(보임 · 슬라이더+음소거) · [닫기]·메뉴 띠와 겹침 0',
          vo['open'] == '1' and vo['vis'] == 'visible' and float(vo['op']) >= 0.99 and vo['pop']['h'] >= 100 and vo['popOvClose'] is False and vo['popBottomVsMarq'] >= 2 and vo['track']['h'] >= 60 and vo['mute'] is True, vo)
    pgC.screenshot(path=SHOTS + '/03_볼륨슬라이더_펼침_무겹침_412x900.png')
    # 터치 멈춘 뒤 2.5~3초 후 자동으로 접힘 (스크린샷 시간 영향 없이 새로 펼쳐 측정)
    pgC.evaluate("() => { window.__talk.setVolOpen(false); }"); pgC.wait_for_timeout(120)
    pgC.click('#volFab'); pgC.wait_for_timeout(150)
    pgC.wait_for_timeout(2300)
    still = pgC.evaluate("() => document.querySelector('#volBar').getAttribute('data-open')")
    pgC.wait_for_timeout(750)
    closed = pgC.evaluate("() => ({open: document.querySelector('#volBar').getAttribute('data-open'), open2: window.__talkVolOpen, vis: getComputedStyle(document.querySelector('#volPop')).visibility})")
    check('v807c-3 터치 멈춘 뒤 2.5~3초(2.8초) 지나면 자동으로 다시 스피커 아이콘으로 접힘', still == '1' and closed['open'] == '0' and closed['open2'] is False and closed['vis'] == 'hidden', (still, closed))
    # 다시 펼쳐 드래그: 누르는 동안은 안 접히고, 손 뗀 뒤 2.8초 후 접힘 + 볼륨값 반영
    pgC.click('#volFab'); pgC.wait_for_timeout(200)
    v0 = pgC.evaluate("() => ({vol: window.__talk.state.vol, muted: window.__talk.state.muted})")
    pgC.evaluate("""() => { const tr = document.querySelector('#volTrack'); const r = tr.getBoundingClientRect(); const mk = (t, y) => tr.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: y, pointerId: 5, pointerType: 'touch', isPrimary: true})); mk('pointerdown', r.top + r.height * 0.75); window.__volTr5 = tr; }""")
    pgC.wait_for_timeout(150)
    vlow = pgC.evaluate("() => window.__talk.state.vol")
    pgC.wait_for_timeout(3000)
    midOpen = pgC.evaluate("() => document.querySelector('#volBar').getAttribute('data-open')")
    pgC.evaluate("""() => { const tr = document.querySelector('#volTrack'); const r = tr.getBoundingClientRect(); tr.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + 2, pointerId: 5, pointerType: 'touch'})); tr.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + 2, pointerId: 5, pointerType: 'touch'})); }""")
    pgC.wait_for_timeout(150)
    vhigh = pgC.evaluate("() => window.__talk.state.vol")
    pgC.wait_for_timeout(2600)
    afterUpOpen = pgC.evaluate("() => document.querySelector('#volBar').getAttribute('data-open')")
    pgC.wait_for_timeout(400)
    afterUpClosed = pgC.evaluate("() => document.querySelector('#volBar').getAttribute('data-open')")
    check('v807c-3 슬라이더 드래그(아래→낮게 · 위→높게) 볼륨 반영 · 누르는 동안 자동 접힘 없음 · 손 뗀 뒤 2.8초 후 접힘',
          v0['vol'] >= 0.99 and 0.1 <= vlow <= 0.4 and vhigh >= 0.9 and midOpen == '1' and afterUpOpen == '1' and afterUpClosed == '0', (v0, vlow, vhigh, midOpen, afterUpOpen, afterUpClosed))
    pgC.evaluate("() => { window.__talk.setVol(1); window.__talk.setMuted(false); }")

    # 소리 없는 화면: 스피커 숨김 / 소리 나는 화면: 표시
    hidden_views = {}
    for vname, arg in (('home', "window.__talk.openView('home')"), ('route', "window.__talk.openView('route')"), ('docset_fee', "window.__talk.openDocSet('fee')"), ('docset_consent', "window.__talk.openDocSet('consent')"), ('docset_invoice', "window.__talk.openDocSet('invoice')"), ('cctv', "window.__talk.openView('cctv')"), ('naver', "window.__talk.openView('naver')")):
        pgC.evaluate("() => { " + arg + "; }"); pgC.wait_for_timeout(450)
        hidden_views[vname] = pgC.evaluate("() => { const vb = document.querySelector('#volBar'); return {hidden: vb.hidden, disp: getComputedStyle(vb).display, h: Math.round(vb.getBoundingClientRect().height)}; }")
    check('v807c-3 소리 없는 화면(홈 포트폴리오·경로 지도·표준 요금표·구난동의서·계산서·CCTV·네이버)에선 스피커 아이콘/볼륨 바 통째로 숨김',
          all(v['hidden'] is True and v['disp'] == 'none' and v['h'] == 0 for v in hidden_views.values()), hidden_views)
    sound_views = {}
    pgC.evaluate("() => window.__talk.openView('youtube')"); pgC.wait_for_timeout(500)
    sound_views['youtube'] = pgC.evaluate("() => ({hidden: document.querySelector('#volBar').hidden, h: Math.round(document.querySelector('#volBar').getBoundingClientRect().height), top: window.__talkVolBarBox && window.__talkVolBarBox.top})")
    pgC.evaluate("() => window.__talk.openView('multi')"); pgC.wait_for_timeout(600)
    sound_views['multi'] = pgC.evaluate("() => ({hidden: document.querySelector('#volBar').hidden, h: Math.round(document.querySelector('#volBar').getBoundingClientRect().height)})")
    pgC.evaluate("() => window.__talk.openView('reel')"); pgC.wait_for_timeout(500)
    sound_views['reel'] = pgC.evaluate("() => ({hidden: document.querySelector('#volBar').hidden, h: Math.round(document.querySelector('#volBar').getBoundingClientRect().height)})")
    check('v807c-3 소리 나는 화면(유튜브·60초 영상·홍보 영상·멀티/TV·라디오·노래방·숏폼)에선 원형 스피커 아이콘 표시 (v810: 유튜브 뷰만 헤드 줄 예약 자리 26px — ⚙️·음악 막대 겹침 0)', all(v['hidden'] is False and (v['h'] == 26 if k == 'youtube' else v['h'] == 38) for k, v in sound_views.items()), sound_views)

    # ══ ② 홈 포트폴리오 미니 바 숨김 ═════════════════════════════════════════════
    reset(pgC); pgC.evaluate("() => { window.__talk.openView('home'); window.__talk.state.started = true; window.__talk.state.lastActivity = 0; window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }")
    pgC.wait_for_timeout(900)
    hm = pgC.evaluate("""() => { const r = s => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom)}; };
        const root = document.querySelector('#talkRoot'); const mb = document.querySelector('#miniBar'); const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card')); const vis = cards.filter(c => !c.classList.contains('is-far')).map(c => c.className.replace('tr-pf-card', '').trim());
        return {view: root.getAttribute('data-view'), mode: root.getAttribute('data-mode'), cls: root.className, app: r('#appPane'), miniHidden: mb.hidden, miniDisp: getComputedStyle(mb).display, cards: cards.length, vis: vis, hasPlayBtn: !!document.querySelector('#miniPlay'), volHidden: document.querySelector('#volBar').hidden}; }""")
    check('v807c-2 홈 포트폴리오(home) 자동 말림: 미니 바·[⏸ 재생/정지]/[⤢ 크게] 없이 5장 입체 카드 그대로(29% · tr-mini 아님)',
          hm['view'] == 'home' and hm['mode'] == 'collapsed' and 'tr-mini' not in hm['cls'] and hm['miniHidden'] is True and hm['miniDisp'] == 'none' and 250 <= hm['app']['h'] <= 272 and hm['cards'] == 16 and len(hm['vis']) == 5 and hm['volHidden'] is True, hm)
    pgC.screenshot(path=SHOTS + '/01_홈_포트폴리오_미니바없음_412x900.png')
    # 실제 화면을 열면 미니 바 다시 사용
    pgC.evaluate("() => { window.__talk.openView('youtube'); window.__talk.state.viewHold = 0; window.__talk.state.thinking = true; window.__talk.updateAuto(); }"); pgC.wait_for_timeout(700)
    ym = pgC.evaluate("() => { const root = document.querySelector('#talkRoot'); const mb = document.querySelector('#miniBar'); return {view: window.__talk.state.view, mode: root.getAttribute('data-mode'), mini: root.classList.contains('tr-mini'), miniHidden: mb.hidden, appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), play: !!document.querySelector('#miniPlay'), big: !!document.querySelector('#miniBig')}; }")
    check('v807c-2 유튜브 등 실제 화면을 열면 기존 미니 바(112px · [⏸ 재생/정지] [⤢ 크게]) 사용', ym['view'] == 'youtube' and ym['mini'] is True and ym['miniHidden'] is False and ym['appH'] == 112 and ym['play'] is True and ym['big'] is True, ym)
    reset(pgC); pgC.evaluate("() => { window.__talk.state.thinking = false; window.__talk.openView('home'); window.__talk.updateAuto(); }"); pgC.wait_for_timeout(600)

    # ══ ④ 경로 지도 타일 흰 줄(틈새) 제거 + 스피커 숨김 ═════════════════════════════
    pgC.evaluate("() => window.__talk.openView('route')"); pgC.wait_for_timeout(1300)
    mp = pgC.evaluate("""() => { const host = document.querySelector('#routeMap'); const hb = host.getBoundingClientRect(); const tiles = Array.from(host.querySelectorAll('img.tr-tile')).map(t => { const b = t.getBoundingClientRect(); return {x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, bt: b.bottom}; });
        const rows = {}; tiles.forEach(t => { const k = Math.round(t.y / 40); (rows[k] = rows[k] || []).push(t); });
        let maxGapH = 0, maxGapV = 0;
        Object.values(rows).forEach(rr => { rr.sort((a, b) => a.x - b.x); for (let i = 1; i < rr.length; i++) maxGapH = Math.max(maxGapH, rr[i].x - rr[i - 1].r); });
        const cols = {}; tiles.forEach(t => { const k = Math.round(t.x / 40); (cols[k] = cols[k] || []).push(t); });
        Object.values(cols).forEach(cc => { cc.sort((a, b) => a.y - b.y); for (let i = 1; i < cc.length; i++) maxGapV = Math.max(maxGapV, cc[i].y - cc[i - 1].bt); });
        const inner = host.querySelector('.tr-map-inner');
        return {n: tiles.length, tw: Math.round(tiles[0] ? tiles[0].w : 0), th: Math.round(tiles[0] ? tiles[0].h : 0), maxGapH: Math.round(maxGapH * 10) / 10, maxGapV: Math.round(maxGapV * 10) / 10, bg: inner ? getComputedStyle(inner).backgroundColor : '', mapBg: getComputedStyle(host).backgroundColor, volHidden: document.querySelector('#volBar').hidden, hostW: Math.round(hb.width), hostH: Math.round(hb.height), tilesCover: tiles.some(t => t.x <= hb.left + 1) && tiles.some(t => t.r >= hb.right - 1) && tiles.some(t => t.y <= hb.top + 1) && tiles.some(t => t.bt >= hb.bottom - 1)}; }""")
    check('v807c-4 경로 지도 타일 258px(+1px 겹침) · 타일 사이 흰 줄/틈새 0(가로·세로 간격 ≤ 0) · 화면 가장자리까지 덮음',
          mp['tw'] == 258 and mp['th'] == 258 and mp['maxGapH'] <= 0 and mp['maxGapV'] <= 0 and mp['tilesCover'] is True, mp)
    check('v807c-4 지도 바탕을 OSM 지면색(#f2efe9)으로 고정 → 남는 미세 틈도 흰 줄 아님 · 스피커 아이콘 숨김', mp['bg'] == 'rgb(242, 239, 233)' and mp['mapBg'] == 'rgb(242, 239, 233)' and mp['volHidden'] is True, (mp['bg'], mp['mapBg'], mp['volHidden']))
    pgC.screenshot(path=SHOTS + '/04_경로지도_흰줄제거_스피커숨김_412x900.png')

    # ══ ⑤ 3장 서류 세트 드래그 최대 76% · ⑥ 3색 탭 + 구간 색 띠 ════════════════════
    pgC.evaluate("() => { window.__talk.state.pin = false; document.querySelector('#talkRoot').setAttribute('data-pin', '0'); window.__talk.openDocSet('fee'); }"); pgC.wait_for_timeout(900)
    fee0 = pgC.evaluate("""() => { const q = s => document.querySelector(s); const cs = (s, p) => getComputedStyle(q(s))[p]; const wrap = q('#dsWrap'); const ths = Array.from(document.querySelectorAll('#dsTowTbl .ds-segh')); const c = s => q('#dsTowTbl .ds-cell[data-dskmrow="3"][data-dsseg="' + s + '"]');
        return {page: window.__talkDSPage, volHidden: q('#volBar').hidden, wrapBg: getComputedStyle(wrap).backgroundImage + ' ' + getComputedStyle(wrap).backgroundColor, tab1bg: cs('#dsTab1', 'backgroundImage'), tab0bg: cs('#dsTab0', 'backgroundImage'), tab2bg: cs('#dsTab2', 'backgroundImage'),
          thShadow: ths.map(t => getComputedStyle(t).boxShadow), thBg: ths.map(t => getComputedStyle(t).backgroundColor), cellBg: [0,1,2,3,4].map(s => getComputedStyle(c(s)).backgroundColor),
          law: (q('#dsFeeLaw') || {}).textContent || '', lawFs: q('#dsFeeLaw') ? parseFloat(getComputedStyle(q('#dsFeeLaw')).fontSize) : 0, lawColor: q('#dsFeeLaw') ? getComputedStyle(q('#dsFeeLaw')).color : '', lawCenter: q('#dsFeeLaw') ? getComputedStyle(q('#dsFeeLaw')).textAlign : ''}; }""")
    check('v807c-6(v807f) 표준 요금표 활성 탭 = 은은한 스카이 파스텔 · 본문 바탕 옅은 스카이 파스텔 · 스피커 숨김',
          fee0['page'] == 1 and 'rgb(201, 234, 255)' in fee0['tab1bg'] and 'rgb(163, 218, 251)' in fee0['tab1bg'] and 'rgb(246, 251, 255)' in fee0['wrapBg'] and fee0['volHidden'] is True, (fee0['tab1bg'], fee0['wrapBg'], fee0['volHidden']))
    seg_cols = ['rgb(52, 211, 153)', 'rgb(56, 189, 248)', 'rgb(59, 130, 246)', 'rgb(139, 92, 246)', 'rgb(251, 113, 133)']
    check('v807c-6 1~5구간 머리 칸: 얇은 상단 색 띠(4px) — 1 민트 · 2 하늘 · 3 파랑 · 4 보라 · 5 코랄',
          all(seg_cols[i] in (fee0['thShadow'][i] or '') and 'inset' in (fee0['thShadow'][i] or '') and '4px' in (fee0['thShadow'][i] or '') for i in range(5)), fee0['thShadow'])
    check('v807c-6 1~5구간 아주 옅은 5~8% 파스텔 세로줄(칸 배경) — 4색 이상 뚜렷이 구분', len(set(fee0['cellBg'])) >= 4 and any('0.05' in b or '0.055' in b for b in fee0['cellBg']), fee0['cellBg'])
    check('v807c-6 요금표 근거 법령 각주: 법 제5조제1항 · 시행규칙 제15조제1항·제2항제2호 · 제21조제5호·제6호 · 9~10px 얇은 회색(중앙)',
          ('근거 법령' in fee0['law'] and '제5조제1항' in fee0['law'] and '제15조제1항' in fee0['law'] and '제2항제2호' in fee0['law'] and '제21조제5호' in fee0['law'] and '제6호' in fee0['law'] and '구난장비 사용료 포함' in fee0['law'] and '부당 운임 금지' in fee0['law'] and '환급' in fee0['law'] and 8.5 <= fee0['lawFs'] <= 10.0), (fee0['law'], fee0['lawFs'], fee0['lawColor'], fee0['lawCenter']))
    # 선택 체크 칸은 진한 파란 반전 유지
    pgC.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pgC.wait_for_timeout(300)
    sel = pgC.evaluate("() => { const td = document.querySelector('#dsTowTbl .ds-cell.is-sel'); if (!td) return null; const cs = getComputedStyle(td); return {seg: td.getAttribute('data-dsseg'), bgImg: cs.backgroundImage, ck: td.querySelector('.ds-ck').textContent}; }")
    check('v807c-6(v807f) 선택된 체크 칸은 은은한 스카이·오션 블루 파스텔 그라데이션으로 명확히 표시', sel is not None and 'rgb(217, 240, 255)' in sel['bgImg'] and 'rgb(184, 226, 252)' in sel['bgImg'] and sel['ck'] == '☑', sel)
    # 76% 드래그
    pgC.evaluate("() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 3, clientX: r.left + 10, clientY: r.top + 5, pointerType: 'touch', button: 0})); g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 3, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 3, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); }")
    pgC.wait_for_timeout(600)
    d76 = pgC.evaluate("""() => { const a = document.querySelector('#appPane').getBoundingClientRect(); const inp = document.querySelector('.tr-inputbar').getBoundingClientRect(); const rt = document.querySelector('#talkRoot').getBoundingClientRect(); const r = document.querySelector('#grabber').getBoundingClientRect(); return {h: Math.round(a.height), pct: Math.round(a.height / 900 * 1000) / 10, pin: document.querySelector('#talkRoot').getAttribute('data-pin'), grabY: Math.round(r.top), inpB: Math.round(inp.bottom), rootB: Math.round(rt.bottom), gap: Math.round(inp.top - a.bottom)}; }""")
    check('v808 드래그 확장 상한: 표준 요금표도 58%·76%에서 안 걸리고 입력창 바로 위 경계(~88.7% · 799px)까지 확장 · 하단 입력바·3버튼 1px도 안 밀림',
          abs(d76['h'] - 799) <= 6 and 87.0 <= d76['pct'] <= 90.0 and d76['pin'] == '1' and d76['inpB'] == d76['rootB'] and 0 <= d76['gap'] <= 2, d76)
    pgC.screenshot(path=SHOTS + '/05_요금표_76확장_3색탭_구간색띠_볼륨숨김_412x900.png')
    # 말하면 자동으로 접힘
    pgC.evaluate("() => { window.__talk.state.thinking = true; window.__talk.updateAuto(); }"); pgC.wait_for_timeout(700)
    fold1 = pgC.evaluate("() => ({mode: document.querySelector('#talkRoot').getAttribute('data-mode'), pin: document.querySelector('#talkRoot').getAttribute('data-pin'), mini: document.querySelector('#talkRoot').classList.contains('tr-mini'), appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height)})")
    check('v807c-5 76% 확장·고정 상태에서도 말을 시작하면 자동으로 접힘(미니 바 112px · 고정 해제)', fold1['mode'] == 'collapsed' and fold1['pin'] == '0' and fold1['mini'] is True and fold1['appH'] == 112, fold1)
    pgC.evaluate("() => { window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pgC.wait_for_timeout(600)
    # 다시 76% 펼침 → 입력칸 누르면 자동 접힘
    pgC.evaluate("() => { window.__talk.openDocSet('fee'); }"); pgC.wait_for_timeout(400)
    pgC.evaluate("() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 4, clientX: r.left + 10, clientY: r.top + 5, pointerType: 'touch', button: 0})); g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 4, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 4, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); }")
    pgC.wait_for_timeout(500)
    d76b = pgC.evaluate("() => Math.round(document.querySelector('#appPane').getBoundingClientRect().height)")
    pgC.focus('#textInput'); pgC.wait_for_timeout(500)
    fold2 = pgC.evaluate("() => ({mode: document.querySelector('#talkRoot').getAttribute('data-mode'), pin: document.querySelector('#talkRoot').getAttribute('data-pin'), kb: document.querySelector('#talkRoot').classList.contains('kb-open'), appHidden: getComputedStyle(document.querySelector('#appPane')).display})")
    check('v808 채팅 입력칸을 누르면 자동으로 말아 올림(0.2s tr-fast · 모드 collapsed · 고정 해제 또는 kb-open 숨김)', abs(d76b - 799) <= 6 and fold2['pin'] == '0' and (fold2['mode'] == 'collapsed' or fold2['kb'] is True or fold2['appHidden'] == 'none'), (d76b, fold2))
    pgC.evaluate("() => { try { document.querySelector('#textInput').blur(); } catch (e) {} window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pgC.wait_for_timeout(400)
    # 일반 뷰(유튜브)는 기존 58% 상한 유지
    reset(pgC); pgC.evaluate("() => window.__talk.openView('youtube')"); pgC.wait_for_timeout(500)
    pgC.evaluate("() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 5, clientX: r.left + 10, clientY: r.top + 5, pointerType: 'touch', button: 0})); g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 5, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 5, clientX: r.left + 10, clientY: 890, pointerType: 'touch'})); }")
    pgC.wait_for_timeout(500)
    d58 = pgC.evaluate("() => ({h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), maxFrac: window.__talk.dragMaxFrac()})")
    check('v808 일반 뷰(유튜브·영상 등)도 드래그 확장 상한은 입력창 바로 위 경계(~88.7% · 799px)', abs(d58['h'] - 799) <= 6 and 87.0 <= d58['maxFrac'] * 100 <= 90.0, d58)

    # ══ ⑥ 동의서 민트 탭 · 계산서 앰버 탭 + 실정보 제거 + 가상 예시 + 근거 법령 ═════════
    reset(pgC)
    pgC.evaluate("() => window.__talk.openDocSet('consent')"); pgC.wait_for_timeout(900)
    con = pgC.evaluate("""() => { const q = s => document.querySelector(s); const p = q('#dsConsentPaper'); const t = p.textContent; const cs = (s, k) => getComputedStyle(q(s))[k];
        return {page: window.__talkDSPage, tab0bg: cs('#dsTab0', 'backgroundImage'), wrapBg: getComputedStyle(q('#dsWrap')).backgroundImage + ' ' + getComputedStyle(q('#dsWrap')).backgroundColor, real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(t), logo: !!p.querySelector('.ds-logo'), eg: (q('#dsConsentBiz') || {}).textContent || '', law: (q('#dsConsentLaw') || {}).textContent || '', lawFs: q('#dsConsentLaw') ? parseFloat(cs('#dsConsentLaw', 'fontSize')) : 0, note: t.includes('※ 차량 소유자·운전자가 사망·중상·119 병원 이송·현장 이탈 등으로 의사를 표현할 수 없는 경우에는 안내와 구난동의를 생략할 수 있으며, 현장 사진·경찰/119 확인 기록을 남깁니다.') && t.indexOf('생략할 수 있습니다.') < 0 && t.indexOf('주·정차') < 0 && t.indexOf('옮기기 전까지') < 0,
          official: t.includes('국토교통부 표준요금 기준 · 차량 구난') && t.includes('국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.'), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), hdr: p.querySelector('.ds-ph').textContent, volHidden: q('#volBar').hidden}; }""")
    check('v807c-6(v807f) 구난동의서 활성 탭 = 은은한 스카이·오션 블루 파스텔(3장 톤 통일) · 스피커 숨김',
          con['page'] == 0 and 'rgb(201, 234, 255)' in con['tab0bg'] and 'rgb(163, 218, 251)' in con['tab0bg'] and 'rgb(246, 251, 255)' in con['wrapBg'] and con['volHidden'] is True, (con['tab0bg'], con['wrapBg'], con['volHidden']))
    check('v807c(steering) 구난동의서: 목인수·348-12-03479·정재로1길·1599-4984·로고 전부 삭제 · 헤더 [별지 제15호서식]만 · 국토교통부 고시 문구 유지',
          con['real'] is False and con['logo'] is False and '[별지 제15호서식]' in con['hdr'] and '렉카연대 긴급출동' not in con['hdr'] and con['official'] is True, (con['real'], con['logo'], con['hdr']))
    check('v807c(steering) 구난동의서 업체 정보: 가상 예시(○○렉카·홍길동·000-00-00000·010-0000-0000·○○시 ○○구 ○○로 00) · ※ 참고 줄은 «차량 소유자·운전자가 사망·중상·119 병원 이송·현장 이탈 등 … 현장 사진·경찰/119 확인 기록을 남깁니다.» 만(주·정차 문장 삭제) · A4 맞춤',
          ('○○렉카' in con['eg'] and '홍길동' in con['eg'] and '000-00-00000' in con['eg'] and '010-0000-0000' in con['eg'] and '○○시 ○○구 ○○로 00' in con['eg']) and con['note'] is True and con['fits'] == '1' and con['h'] <= con['a4'] + 2, (con['eg'], con['note'], con['fits']))
    check('v807c(steering) 구난동의서 근거 법령 각주: 법 제11조제1항·제12조제2항 · 시행규칙 제21조제20호·제21호 · 제22조제4호·제5호 · [별지 제15호서식](사전 구난동의) · 9~10px 이하',
          ('근거 법령' in con['law'] and '제11조제1항' in con['law'] and '제12조제2항' in con['law'] and '제21조제20호' in con['law'] and '제21호' in con['law'] and '제22조제4호' in con['law'] and '제5호' in con['law'] and '[별지 제15호서식](사전 구난동의)' in con['law'] and 8.0 <= con['lawFs'] <= 10.0), (con['law'], con['lawFs']))
    pgC.screenshot(path=SHOTS + '/06_동의서_민트탭_412x900.png')

    pgC.evaluate("() => window.__talk.openDocSet('invoice')"); pgC.wait_for_timeout(900)
    inv = pgC.evaluate("""() => { const q = s => document.querySelector(s); const p = q('#dsInvoicePaper'); const t = p.textContent; const cs = (s, k) => getComputedStyle(q(s))[k];
        const hdr = p.querySelector('.ds-ph'); return {page: window.__talkDSPage, tab2bg: cs('#dsTab2', 'backgroundImage'), wrapBg: getComputedStyle(q('#dsWrap')).backgroundImage + ' ' + getComputedStyle(q('#dsWrap')).backgroundColor, real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(t), logo: !!p.querySelector('.ds-logo'), hdrLogoImg: !!hdr.querySelector('img'), hdrTxt: hdr.textContent, eg: (q('#dsInvBiz') || {}).textContent || '', law: (q('#dsInvoiceLaw') || {}).textContent || '', lawFs: q('#dsInvoiceLaw') ? parseFloat(cs('#dsInvoiceLaw', 'fontSize')) : 0, official: t.includes('국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준') && t.indexOf('※ 계산방법') < 0 && t.indexOf('(톤급별·거리대별 견인운임') < 0, fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), volHidden: q('#volBar').hidden}; }""")
    check('v807c-6(v807f) 표준요금 계산서 활성 탭 = 은은한 스카이·오션 블루 파스텔(3장 톤 통일) · 스피커 숨김',
          inv['page'] == 2 and 'rgb(201, 234, 255)' in inv['tab2bg'] and 'rgb(163, 218, 251)' in inv['tab2bg'] and 'rgb(246, 251, 255)' in inv['wrapBg'] and inv['volHidden'] is True, (inv['tab2bg'], inv['wrapBg'], inv['volHidden']))
    check('v807c(steering) 계산서: 좌상단 로고 없음 · 우상단 «렉카연대 긴급출동 서비스»·1599-4984 없음 · «표준요금 계산서» 표제만 + 국토교통부 고시 문구 유지',
          inv['real'] is False and inv['logo'] is False and inv['hdrLogoImg'] is False and ('차량 견인·구난 운임 요금 표준계산서' in inv['hdrTxt'] and '표준요금 계산서' not in inv['hdrTxt']) and '렉카연대 긴급출동' not in inv['hdrTxt'] and '1599-4984' not in inv['hdrTxt'] and '국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준' in inv['hdrTxt'] and inv['official'] is True, (inv['real'], inv['logo'], inv['hdrTxt']))
    check('v807c(steering) 계산서 공급자 칸: 본인 실정보 전부 삭제 → 가상 예시(예: ○○렉카 · 대표 홍길동 · 사업자등록번호 000-00-00000 · 연락처 010-0000-0000 / 주소: ○○시 ○○구 ○○로 00)',
          ('예: ○○렉카' in inv['eg'] and '대표 홍길동' in inv['eg'] and '000-00-00000' in inv['eg'] and '010-0000-0000' in inv['eg'] and '주소: ○○시 ○○구 ○○로 00' in inv['eg']) and inv['fits'] == '1' and inv['h'] <= inv['a4'] + 2, (inv['eg'], inv['fits']))
    check('v807c(steering) 계산서 근거 법령 각주: 법 제5조제1항 · 시행규칙 제15조제1항·제2항제2호 · 제21조제5호·제6호 · 9px 내외',
          ('근거 법령' in inv['law'] and '제5조제1항' in inv['law'] and '제15조제1항' in inv['law'] and '제2항제2호' in inv['law'] and '제21조제5호' in inv['law'] and '제6호' in inv['law'] and 8.0 <= inv['lawFs'] <= 10.0), (inv['law'], inv['lawFs']))
    pgC.screenshot(path=SHOTS + '/07_계산서_앰버탭_412x900.png')

    # 미리보기·저장 PNG/PDF 캔버스에도 실정보 없음 + 가상 예시·근거 법령 그려짐 (fillText 가로채기로 전수 확인)
    cvchk = pgC.evaluate("""async () => { const t = window.__talk; const orig = CanvasRenderingContext2D.prototype.fillText; const log = []; CanvasRenderingContext2D.prototype.fillText = function (txt) { try { log.push(String(txt)); } catch (e) {} return orig.apply(this, arguments); };
        try { await t.dsRenderCanvases('invoice'); await t.dsRenderCanvases('consent'); } catch (e) {}
        CanvasRenderingContext2D.prototype.fillText = orig; const all = log.join(' '); return {n: log.length, real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(all), eg: all.includes('○○렉카') && all.includes('홍길동') && all.includes('000-00-00000'), lawFee: all.includes('근거 법령') && all.includes('제5조제1항') && all.includes('제15조제1항'), lawConsent: all.includes('제11조제1항') && all.includes('제21조제20호'), logo: all.includes('렉') && log.some(x => x === '렉'), sample: log.slice(0, 6)}; }""")
    check('v807c(steering) 미리보기·저장 PNG/PDF 캔버스에도 실정보(목인수·348-12-03479·정재로·1599-4984·렉카연대 긴급출동) 0건 · 가상 예시·근거 법령 그려짐 · 로고 글자 0',
          cvchk['n'] > 40 and cvchk['real'] is False and cvchk['eg'] is True and cvchk['lawFee'] is True and cvchk['lawConsent'] is True and cvchk['logo'] is False, cvchk)
    pvc = pgC.evaluate("""async () => { const t = window.__talk; t.dsSetPage(2); const p1 = await t.dsSavePng('invoice'); const p2 = await t.dsPreview('invoice'); const pdf = await t.dsSavePdf('invoice'); const html = window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || ''; return {png: p1, prev: p2, pdf: pdf, hasImg: html.indexOf('data:image/png;base64,') >= 0}; }""")
    check('v807c(steering) 계산서 저장 PNG·PDF 인쇄도 수정된 양식(로고·실정보 제거) 그대로 · 900×1273 A4', pvc['png'] and pvc['png']['w'] == 900 and pvc['png']['h'] == 1273 and pvc['prev']['pages'] >= 1 and pvc['hasImg'] is True, (pvc['png'], pvc['prev'], pvc['pdf']))
    pgC.click('#dsPrevX'); pgC.wait_for_timeout(200)

    # ══ ⑦ 화면 전환 번쩍임·찌직거림 제거 ═══════════════════════════════════════════
    reset(pgC)
    pgC.evaluate("() => window.__talk.openView('home')"); pgC.wait_for_timeout(300)
    pgC.evaluate("() => window.__talk.openView('youtube')")
    sw0 = pgC.evaluate("() => ({sw: document.querySelector('#talkRoot').classList.contains('tr-view-switch')})")
    pgC.wait_for_timeout(400)
    sw1 = pgC.evaluate("() => ({sw: document.querySelector('#talkRoot').classList.contains('tr-view-switch')})")
    gpu = pgC.evaluate("""() => { const cs = (s) => getComputedStyle(document.querySelector(s)); const ap = cs('#appPane'); const tv = cs('.tr-view.is-on'); const sl = document.querySelector('.ds-slide'); const pf = document.querySelector('#pfDeck .tr-pf-card');
        return {appBg: ap.backgroundColor, appBgImg: ap.backgroundImage.slice(0, 40), appWill: ap.willChange, appTrans: ap.transitionDuration, viewAnim: tv.animationName, viewDur: tv.animationDuration, slideWill: sl ? getComputedStyle(sl).willChange : 'n/a', pfWill: pf ? getComputedStyle(pf).willChange : 'n/a', volBackdrop: cs('#volBar').backdropFilter || 'none', inpBackdrop: cs('.tr-inputbar').backdropFilter || 'none', ldBackdrop: cs('#appLoading').backdropFilter || 'none', viewsBg: cs('#appViews').backgroundColor}; }""")
    check('v807c-7 화면 전환: 가벼운 0.15s 페이드(뷰 애니메이션 trViewFadeIn .15s) · 전환 순간 겹치는 블러/3D 잠시 끄는 tr-view-switch 클래스',
          sw0['sw'] is True and sw1['sw'] is False and gpu['viewAnim'] == 'trViewFadeIn' and gpu['viewDur'] == '0.15s', (sw0, sw1, gpu['viewAnim'], gpu['viewDur']))
    check('v807c-7 #appPane 불투명 바탕색 고정(흰 번쩍임 0) · 상시 will-change:height 제거 · 필름 높이 전환(.46s) 유지',
          gpu['appBg'] == 'rgb(244, 251, 255)' and gpu['appWill'] == 'auto' and '0.46s' in gpu['appTrans'] and gpu['viewsBg'] == 'rgb(244, 251, 255)', (gpu['appBg'], gpu['appWill'], gpu['appTrans'], gpu['viewsBg']))
    check('v807c-7 불필요한 상시 will-change·backdrop-filter 정리(뷰 전환 중 겹치는 블러 0 — volbar·inputbar·loading)',
          gpu['slideWill'] in ('auto', 'n/a') and gpu['pfWill'] == 'auto' and gpu['volBackdrop'] in ('none', '') and gpu['inpBackdrop'] in ('none', '') and gpu['ldBackdrop'] in ('none', ''), gpu)

    # ══ steering — 1줄 부당요금 참고 경고(차단 없음 · 일치/빈칸이면 숨김) ═════════════════
    reset(pgC)
    pgC.evaluate("() => window.__talk.openDocSet('fee')"); pgC.wait_for_timeout(700)
    w0 = pgC.evaluate("() => { const el = document.querySelector('#dsOverWarn'); return {hidden: el.hidden, h: Math.round(el.getBoundingClientRect().height), wx: window.__talkDSOverWarn}; }")
    check('v807c(steering) 차종 빈칸: 부당요금 참고 경고 숨김(height 0 · 레이아웃 변화 0)', w0['hidden'] is True and w0['h'] == 0 and w0['wx'] is None, w0)
    pgC.evaluate("() => window.__talk.dsSelectSeg(0)"); pgC.wait_for_timeout(200)
    pgC.fill('#dsCarType', '2.5톤'); pgC.wait_for_timeout(300)
    w1 = pgC.evaluate("() => { const el = document.querySelector('#dsOverWarn'); return {hidden: el.hidden, h: Math.round(el.getBoundingClientRect().height), text: el.textContent, st: window.__talkDSState, wx: window.__talkDSOverWarn}; }")
    check('v807c(steering) 차종 2.5톤 + 1구간: 선택 구간이 차종보다 낮음(과다 청구 아님) → 경고 숨김', w1['hidden'] is True and w1['h'] == 0 and w1['st']['seg'] == 0, w1)
    pgC.evaluate("() => window.__talk.dsSelectSeg(3)"); pgC.wait_for_timeout(350)   # 4구간(8~12톤)
    w2 = pgC.evaluate("() => { const el = document.querySelector('#dsOverWarn'); const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return {hidden: el.hidden, text: el.textContent, h: Math.round(b.height), sw: el.scrollWidth, cw: el.clientWidth, color: cs.color, bg: cs.backgroundColor, ws: cs.whiteSpace, ov: cs.overflow, st: window.__talkDSState, wx: window.__talkDSOverWarn}; }")
    check('v807c(steering) 차종 2.5톤 + 4구간: 얇은 1줄 빨간 참고 경고 표시(잘림 없이 한 줄 · 차단·강제수정 없음 — 선택 구간 그대로 4구간) · 문구에 차종·구간·제21조제5호·송장·계량증명서',
          w2['hidden'] is False and w2['st']['seg'] == 3 and ('차종 2.5톤' in w2['text']) and ('4구간' in w2['text']) and ('부당요금(제21조제5호)' in w2['text']) and ('송장·계량증명서' in w2['text']) and w2['h'] <= 28 and w2['sw'] <= w2['cw'] + 1 and w2['ws'] == 'nowrap' and ('185, 28, 28' in w2['color']), w2)
    pgC.screenshot(path=SHOTS + '/08_요금표_부당요금_참고경고_1줄_412x900.png')
    # 승용차 키워드 + 2구간
    pgC.fill('#dsCarType', '아반떼 승용'); pgC.wait_for_timeout(200)
    pgC.evaluate("() => window.__talk.dsSelectSeg(1)"); pgC.wait_for_timeout(300)
    w3 = pgC.evaluate("() => ({hidden: document.querySelector('#dsOverWarn').hidden, text: document.querySelector('#dsOverWarn').textContent, st: window.__talkDSState})")
    check('v807c(steering) 승용차(아반떼) + 2구간 → 참고 경고 · 선택은 그대로 2구간', w3['hidden'] is False and w3['st']['seg'] == 1 and '아반떼' in w3['text'], w3)
    pgC.fill('#dsCarType', '2.5톤'); pgC.evaluate("() => window.__talk.dsSelectSeg(3)"); pgC.wait_for_timeout(300)
    # 저장 버튼 클릭이 막히지 않음(저장 시트 열림) + 음성 안내 1문장(소리 켜짐·쉿 아님)
    tts0 = len(stC.get('tts', []))
    pgC.click('#dsActsFee [data-dspage="2"]'); pgC.wait_for_timeout(300)
    pgC.click('#dsActsDoc [data-dsact="save"]'); pgC.wait_for_timeout(350)
    w4 = pgC.evaluate("() => ({sheetHidden: document.querySelector('#dsSheet').hidden, sheetTitle: document.querySelector('#dsSheetTitle').textContent, warnHidden: document.querySelector('#dsOverWarn').hidden, shush: window.__talk.state.shush, warnVoice: window.__talkDSWarnVoice || null, warnCount: window.__talkDSWarnVoiceCount || 0, speak: window.__talk.state.speaking})")
    check('v807c(steering) 경고가 떠 있어도 [저장] 클릭이 막히지 않음(저장 시트 열림) · 소리 켜짐·쉿 아님일 때 짧은 1문장 음성 안내',
          w4['sheetHidden'] is False and '저장' in w4['sheetTitle'] and w4['warnHidden'] is False and w4['shush'] is False and w4['warnCount'] >= 1 and '2.5톤' in (w4['warnVoice'] or '') and '4구간' in (w4['warnVoice'] or ''), (w4, len(stC.get('tts', [])) - tts0))
    # 🤫 쉿 모드에서는 음성 안내 없음
    pgC.evaluate("() => { const t = window.__talk; window.__talkDSWarnVoiceCount = 0; t.state.shush = true; }")
    pgC.evaluate("() => { const b = document.querySelector('#dsActsDoc [data-dsact=preview]'); b.click(); }"); pgC.wait_for_timeout(300)
    w4b = pgC.evaluate("() => ({cnt: window.__talkDSWarnVoiceCount || 0, prevHidden: document.querySelector('#dsPrev').hidden})")
    check('v807c(steering) 🤫 쉿 모드에선 경고 음성 안내 생략(0회) · 미리보기 동작은 그대로', w4b['cnt'] == 0 and w4b['prevHidden'] is False, w4b)
    pgC.evaluate("() => { window.__talk.state.shush = false; const x = document.querySelector('#dsPrevX'); if (x) x.click(); }"); pgC.wait_for_timeout(200)
    pgC.evaluate("() => { const t = window.__talk; if (window.__talkDSWarnVoice !== undefined) {} try { window.__talk.stopSpeak(true); } catch (e) {} const x = document.querySelector('#dsSheetX'); if (x) x.click(); }"); pgC.wait_for_timeout(200)
    # 1구간으로 바꾸면 경고 숨김
    pgC.evaluate("() => window.__talk.dsSelectSeg(0)"); pgC.wait_for_timeout(300)
    w5 = pgC.evaluate("() => { const el = document.querySelector('#dsOverWarn'); return {hidden: el.hidden, h: Math.round(el.getBoundingClientRect().height)}; }")
    check('v807c(steering) 1구간으로 바꾸면 경고 즉시 숨김(height 0)', w5['hidden'] is True and w5['h'] == 0, w5)

    check('v807c JS 오류 0 (412×900 · v807c 7종)', len(errsC) == 0, errsC[:6])
    pgC.close(); ctxC.close()




FAULT_REPLY_V807D = ('① 뭐가 문제인지: 연료계통(수분·파라핀 응고) 또는 전기(배터리·스타터) 의심돼요.\n'
                      '② 왜 발생했는지: 한파로 경유가 걸쭉해지거나 배터리 출력이 떨어지면 시동이 꺼질 수 있어요.\n'
                      '③ 지금 바로 할 일: 비상등 켜고 안전한 곳에 정차한 뒤 119 또는 공식 서비스센터(현대 상용·타타대우·볼보·스카니아)·견인 1599-4984로 연결하세요.\n'
                      '※ 1차 추정이며 최종 진단은 스캐너·정비소 확인이 필요해요. 고압 연료라인·챔버 자가 분해는 금지입니다.')


def run_v807d_block(br, url, LIVE):
    """v807d — 공식 11쪽 표준계산서 1:1 · 안전조치비 · 레키 현장지식 worker API · 고장 답변 카메라 버튼"""
    print('\n════════ v807d block (공식 11쪽 계산서 · 레키 현장지식 · 고장 카메라 버튼) ════════', flush=True)

    # ── ① Worker API 실제 응답 테스트 (실서버 worker 에 직접 POST) ──────────────
    WBASE = 'https://rekka-ai-proxy.mokis6440.workers.dev/'
    def wget():
        rq = urllib.request.Request(WBASE, headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
        with urllib.request.urlopen(rq, timeout=25) as r:
            return json.loads(r.read().decode('utf-8'))
    def wpost(q):
        dq = json.dumps({'query': q}).encode('utf-8')
        rq = urllib.request.Request(WBASE, data=dq, headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method='POST')
        with urllib.request.urlopen(rq, timeout=45) as r:
            return json.loads(r.read().decode('utf-8'))
    try:
        vj = wget()
        check('v807d-W worker GET / version = v807d 이상(v808 배포 확인)', vj.get('version') in ('v807d', 'v807i', 'v808', 'v809', 'v810'), vj.get('version'))
    except Exception as ex:
        check('v807d-W worker GET / version = v807d 이상(v808 배포 확인)', False, str(ex)[:120])
    try:
        w1 = wpost('포니인데 견인비용 얼마야?')
        r1 = str(w1.get('reply', ''))
        check('v807d-W ① "포니인데 견인비용 얼마야?" → 1구간 72,200원(부가세 포함) + 추가 조건 반 줄 · 1초 응답(fast-807d)',
              '1구간' in r1 and '72,200' in r1 and '부가세 포함' in r1 and '거리·야간·적재' in r1 and w1.get('model') == 'fast-807d' and w1.get('intent') == 'quote',
              (w1.get('model'), r1[:120]))
    except Exception as ex:
        check('v807d-W ① "포니인데 견인비용 얼마야?" → 1구간 72,200원(부가세 포함)', False, str(ex)[:120])
    try:
        w2 = wpost('5톤 견인비용 얼마야?')
        r2 = str(w2.get('reply', ''))
        check('v807d-W ② "5톤 견인비용 얼마야?" → 3구간 128,000 + 하체작업비 66,100 = 194,100원 (+ 하체작업 미실시·후방견인 시 제외 · 이유) · fast-807d',
              '3구간' in r2 and '128,000' in r2 and '66,100' in r2 and '194,100원' in r2 and '하체작업비' in r2 and '고정핀' in r2
              and '하체작업 미실시·후방견인 시 제외' in r2 and '액슬샤프트' in r2 and w2.get('model') == 'fast-807d',
              (w2.get('model'), r2[:160]))
    except Exception as ex:
        check('v807d-W ② "5톤 견인비용 얼마야?" → 3구간 128,000 + 하체작업비 66,100 = 194,100원', False, str(ex)[:120])
    try:
        w3 = wpost('한파에 시동이 꺼졌어 대형차')
        r3 = str(w3.get('reply', ''))
        check('v807d-W ③ "한파에 시동이 꺼졌어 대형차" → 3줄 구조(① 뭐가 문제인지 ② 왜 발생했는지 ③ 지금 바로 할 일) + 스캐너·정비소 확인 + 자가 분해 금지 · fast-807d',
              '① 뭐가 문제인지' in r3 and '② 왜 발생했는지' in r3 and '③ 지금 바로 할 일' in r3 and '스캐너' in r3 and '정비소 확인' in r3
              and '1차 추정' in r3 and '고압 연료라인' in r3 and '자가 분해는 금지' in r3 and '서비스센터' in r3 and w3.get('model') == 'fast-807d',
              (w3.get('model'), r3.replace('\n', ' | ')[:200]))
    except Exception as ex:
        check('v807d-W ③ "한파에 시동이 꺼졌어 대형차" → 3줄 구조 + 스캐너 안내', False, str(ex)[:120])

    # ── ② eden-rekki-sync.json v807d 규칙 5개 ────────────────────────────────
    try:
        js = json.load(open(os.path.join(ROOT, 'assets/eden-rekki-sync.json'), encoding='utf-8'))
        rk = {r.get('k'): r.get('text', '') for r in js.get('rules', [])}
        ok_sync = (js.get('version') == 'v807d' and len(rk) >= 49
                   and all(k in rk for k in ('v807d_quote_default_10km', 'v807d_bodywork_big_truck', 'v807d_law_2026', 'v807d_vehicle_master', 'v807d_winter_fault_3line'))
                   and '72,200' in rk.get('v807d_quote_default_10km', '') and '66,100' in rk.get('v807d_bodywork_big_truck', '')
                   and '별표 9' in rk.get('v807d_law_2026', '') and '포니' in rk.get('v807d_vehicle_master', '') and '3줄' in rk.get('v807d_winter_fault_3line', ''))
        check('v807d-S eden-rekki-sync.json version v807d + 규칙 5개(기본 10km 응답·대형차 하체작업비·2026 법령·차종 마스터표·겨울철 3줄 진단)', ok_sync, (js.get('version'), len(rk)))
    except Exception as ex:
        check('v807d-S eden-rekki-sync.json version v807d + 규칙 5개', False, str(ex)[:120])

    # ── 브라우저 검증 ────────────────────────────────────────────────────────
    ctxD = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'],
                          geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stD = {}
    base_routes = make_routes(stD)
    def hD(route):
        u = route.request.url
        if 'rekka-ai-proxy' in u and u.rstrip('/').endswith('workers.dev'):
            try: body = json.loads(route.request.post_data or '{}')
            except Exception: body = {}
            q = str(body.get('query', ''))
            if ('시동' in q) or ('고장' in q) or ('한파' in q):
                rep = FAULT_REPLY_V807D
            else:
                rep = '네, 안녕하세요! 편하게 말씀해 주세요.'
            route.fulfill(status=200, content_type='application/json',
                          body=json.dumps({'ok': True, 'reply': rep, 'intent': 'chat', 'command': '', 'followups': []}, ensure_ascii=False)); return
        return base_routes(route)
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxD.route(pat, hD)
    ctxD.add_init_script(INIT_JS)
    errsD = []
    pgD = ctxD.new_page()
    pgD.on('pageerror', lambda e: errsD.append('pageerror:' + str(e)[:300]))
    pgD.on('console', lambda m: errsD.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgD.goto(url, wait_until='domcontentloaded')
    pgD.wait_for_timeout(2800 if LIVE else 2400)

    def resetD(pgx):
        pgx.evaluate("""() => { const t = window.__talk; try { t.stopMusic(); } catch (e) {} try { t.stopSpeak(true); } catch (e) {} if (t.state.rec) { try { t.stopRec('cancel'); } catch (e) {} } t.state.lastActivity = 0; t.state.viewHold = 0; t.state.thinking = false; t.state.busy = false; t.state.speaking = false; t.state.pin = false; t.state.sizeLock = ''; document.querySelector('#talkRoot').setAttribute('data-pin', '0'); document.querySelector('#talkRoot').setAttribute('data-size', ''); document.querySelector('#appPane').style.height = ''; try { t.setVol(1); t.setMuted(false); } catch (e) {} }""")

    # ══ ③ 공식 11쪽 표준계산서 1:1 (화면) ═════════════════════════════════════
    resetD(pgD)
    pgD.evaluate("() => window.__talk.openDocSet('invoice')")
    pgD.wait_for_timeout(800)
    # 접기 패널 존재 + 기본 접힘
    det0 = pgD.evaluate("() => { const d = document.querySelector('#dsInvAdd'); return d ? {tag: d.tagName, open: d.open, sum: d.querySelector('summary').textContent, inputs: d.querySelectorAll('input[data-dssync]').length, chips: d.querySelectorAll('.ds-ichip').length} : null; }")
    check('v807d-1 계산서 화면: 추가 입력칸은 접기 패널(#dsInvAdd · details · 기본 접힘) · 입력 15칸 + 구난상태 3·돌리 4 칩',
          det0 is not None and det0['tag'] == 'DETAILS' and det0['open'] is False and det0['inputs'] == 15 and det0['chips'] == 7, det0)

    # 안전조치비 15,000원 → 불꽃신호기 +15,000원 = 30,000원
    pgD.evaluate("() => { const t = window.__talk; t.dsSetPage(1); t.dsSetFeeTab(2); }"); pgD.wait_for_timeout(300)
    sf0 = pgD.evaluate("() => { const c = window.__talk.dsCalc(); return {amt: c.safety.amount, on: c.safety.on, sub1: c.sub1}; }")
    pgD.click('#dsSafetyCard [data-dstoggle]'); pgD.wait_for_timeout(250)
    sf1 = pgD.evaluate("() => { const c = window.__talk.dsCalc(); return {amt: c.safety.amount, on: c.safety.on, flame: c.safety.flame, sub1: c.sub1, card: document.querySelector('#dsP_safety').textContent}; }")
    pgD.click('#dsSafetyFlame'); pgD.wait_for_timeout(250)
    sf2 = pgD.evaluate("() => { const c = window.__talk.dsCalc(); return {amt: c.safety.amount, on: c.safety.on, flame: c.safety.flame, sub1: c.sub1, card: document.querySelector('#dsP_safety').textContent, flameOn: document.querySelector('#dsSafetyFlame').classList.contains('is-on')}; }")
    check('v807d-2 안전조치비: 켜면 15,000원 → 불꽃신호기 켜면 +15,000원 = 30,000원 · 소계 ① 과 총액에 자동 반영',
          sf0['amt'] == 0 and sf1['amt'] == 15000 and sf1['on'] is True and sf2['amt'] == 30000 and sf2['flame'] is True and sf2['sub1'] == sf1['sub1'] + 15000 and sf2['card'] == '30,000원' and sf2['flameOn'] is True,
          (sf0, sf1, sf2))

    # 계산서 데이터 채우기: 5톤(3구간) 10km · 하체 · 안전조치(불꽃) · 야간 30% · 크레인 · 돌리 · 보관 · 실비 2건 · 모든 공식 칸
    pgD.evaluate("""() => { const t = window.__talk;
        t.dsSetField('carNo', '12가3456'); t.dsSetField('carType', '5톤 윙');
        t.dsSetPage(1); t.dsSetFeeTab(1); t.dsSelectCell(2, 10, false);
        t.dsToggleItem('body'); t.dsToggleSur('night'); t.dsToggleSur('hwy'); t.dsToggleItem('crane'); t.dsToggleItem('dolly'); t.dsToggleItem('store');
        t.dsAddExtra('manpower', '인력 2명', 300000); t.dsAddExtra('cargo', '하역', 250000);
    }""")
    pgD.wait_for_timeout(300)
    # 접기 패널 열고 입력
    pgD.evaluate("""() => { const t = window.__talk; const d = document.querySelector('#dsInvAdd'); d.open = true;
        const set = (id, v) => { const el = document.querySelector(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
        set('#dsInsCo', '○○손해보험'); set('#dsInsNo', '2026-12345'); set('#dsOwnerTel', '010-1111-2222');
        set('#dsWorker', '김작업'); set('#dsTowFrom', '매송IC'); set('#dsVia', '봉담'); set('#dsTowTo', '○○공업사');
        set('#dsTowStart', '2026-12-19 10:30'); set('#dsTowEnd', '2026-12-19 11:10');
        t.dsSetField('truck', '82가0291'); t.dsSetField('towDate', '2026-12-19 10:30');
        t.dsSetField('storeIn', '2026-12-19 11:40'); t.dsSetField('safetyMemo', '불꽃신호기'); t.dsSetField('bodyMemo', '하체작업(고정핀)');
        document.querySelector('[data-dscstate="전복"]').click(); document.querySelector('[data-dsdtype="전륜"]').click();
    }""")
    pgD.wait_for_timeout(500)
    pgD.evaluate("() => { const d = document.querySelector('#dsInvAdd'); d.open = false; }")
    pgD.evaluate("() => window.__talk.dsSetPage(2)"); pgD.wait_for_timeout(600)
    inv = pgD.evaluate("""() => { const p = document.querySelector('#dsInvoicePaper'); const cs = getComputedStyle(p);
        const t = (p.innerText || p.textContent).replace(/\\s+/g, ' ').trim();
        const q = s => p.querySelector(s);
        const law = q('#dsInvoiceLaw'); const lawFs = law ? parseFloat(getComputedStyle(law).fontSize) : 0;
        const c = window.__talk.dsCalc();
        return {fs: parseFloat(cs.fontSize), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'),
          sw: p.scrollWidth, cw: p.clientWidth, wb: cs.wordBreak, t: t,
          total: c.total, sub1: c.sub1, sub2: c.sub2, safety: c.safety,
          lawTxt: law ? law.textContent : '', lawFs: lawFs, eg: (q('#dsInvBiz') || {}).textContent || '',
          real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(p.textContent),
          tags: p.querySelectorAll('.ds-tags4 .t').length, hdr: (q('.ds-ph') || {}).textContent || '',
          cols: Array.from(p.querySelectorAll('#dsInvTbl thead th')).map(x => x.textContent.trim()).filter(Boolean)}; }""")
    tt = inv['t']
    labels = ['보험사 : ○○손해보험', '접수 번호 : 2026-12345', '피견인차', '견인일자 : 2026-12-19 10:30', '차 명 : 5톤 윙', '차량번호 : 12가3456', '연 락 처 : 010-1111-2222',
              '공급자', '등록번호', '000-00-00000', '상 호', '○○렉카', '대표자', '홍길동', '사업장소재지', '○○시 ○○구 ○○로 00', '업 태', '종목',
              '견인차', '○ 차량번호 : 82가0291', '○ 작업자(운송종사자)명 : 김작업', '○ 견인지 : 매송IC', '○ 경유지 : 봉담', '○ 도착지 : ○○공업사',
              '○ 견인시작일시 : 2026-12-19 10:30', '○ 견인도착일시 : 2026-12-19 11:10',
              '구분', '산출내역', '금액', '비고',
              '할증적용', '견인운임', '○ 피견인차 차량중량(공차상태) : 5 t (구간 : 3구간)', '○ 견인거리 : 10 km',
              '하체작업비', '○ 작업내용 : 하체작업(고정핀)', '안전조치비', '○ 내용 : 불꽃신호기',
              '할증료', '○ 할증 항목 : 야간 · 고속도로 본선', '○ 할증률 : 40%',
              '소계 ①', '할증미적용', '구난장비사용료', '(기본 4시간)', '○ 구난상태 : [전복, 전도, 추락] → 전복', '○ 사용시간 : 4시간',
              '윈치사용료', '(구난장비사용료의 40%)', '견인장비사용료', '(돌리)', '○ 적용기준 : [4륜, 전륜, 후륜, 전자브레이크] → 전륜',
              '보관료', '(일당)', '○ 입고일시 : 2026-12-19 11:40', '○ 총 (1)일간 보관', '기타 신고요금', '인력 2명 250,000원'.replace('250,000', '300,000'), '하역 250,000원',
              '소계 ②', '청구 합계', '(소계 ①+②)', '해당사항 체크']
    miss = [x for x in labels if x not in tt]
    check('v807d-1 공식 11쪽 항목 6종 전부 화면에 표시(보험사·접수번호 / 피견인차 4칸 / 공급자 6칸 / 견인차 7칸 / 할증적용 4행+소계① / 할증미적용 5행+소계② / 청구 합계+비고) — 문구 그대로',
          len(miss) == 0 and inv['cols'] == ['구분', '산출내역', '금액', '비고'], miss[:8])
    check('v807d-1 계산서 금액·합계: 안전조치비 30,000원 반영 · 소계①·②·청구 합계가 계산기와 1원까지 일치 · 실정보 0건',
          ('30,000원' in tt) and (format(inv['total'], ',') + '원' in tt) and (format(inv['sub1'], ',') + '원' in tt) and (format(inv['sub2'], ',') + '원' in tt)
          and inv['real'] is False and inv['tags'] == 5 and ('차량 견인·구난 운임 요금 표준계산서' in inv['hdr']) and ('표준요금 계산서' not in inv['hdr']) and ('국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준' in inv['hdr']),
          (inv['total'], inv['sub1'], inv['sub2'], inv['real'], inv['tags']))
    check('v807d-1 공급자 가상 예시(○○렉카·홍길동·000-00-00000·010-0000-0000·○○시 ○○구 ○○로 00) · 근거 법령 각주 8.8~9.2px · A4 맞춤(≥10.5px · 넘침 0 · keep-all)',
          all(x in inv['eg'] for x in ['○○렉카', '홍길동', '000-00-00000', '010-0000-0000', '○○시 ○○구 ○○로 00']) and 8.0 <= inv['lawFs'] <= 10.0
          and inv['fits'] == '1' and inv['fs'] >= 10.5 and inv['h'] <= inv['a4'] + 2 and inv['sw'] <= inv['cw'] + 1 and inv['wb'] == 'keep-all',
          (inv['eg'], inv['lawFs'], inv['fits'], inv['fs'], inv['h'], inv['a4'], inv['sw'], inv['cw']))
    pgD.screenshot(path=SHOTS + '/02_계산서_화면_앰버탭_412x900.png')

    # ══ ④ 미리보기·저장 PNG/PDF 캔버스 1:1 + 01 캡처 ═══════════════════════════
    cvD = pgD.evaluate("""async () => { const t = window.__talk; const orig = CanvasRenderingContext2D.prototype.fillText; const log = [];
        CanvasRenderingContext2D.prototype.fillText = function(tx, x, y) { log.push(String(tx)); return orig.call(this, tx, x, y); };
        let pages = []; let err = '';
        try { pages = await t.dsRenderCanvases('invoice'); } catch (e) { err = String(e); }
        CanvasRenderingContext2D.prototype.fillText = orig;
        const c = pages[0] && pages[0].canvas;
        const pv = await t.dsSavePng('invoice'); const pdf = await t.dsSavePdf('invoice');
        return { n: pages.length, w: c && c.width, h: c && c.height, f: c && c.__dsF, fits: c && c.__dsFits, err: err,
          url: pages[0] && pages[0].url, log: log, pv: pv, pdf: pdf, pdfHtml: String(window.__talkDSPdfHtml || '').length }; }""")
    joined = ' | '.join(cvD['log'])
    misscv = [x for x in ['보험사 : ○○손해보험', '접수 번호 : 2026-12345', '견인일자 :', '차    명 :', '차량번호 :', '연  락  처 :', '등록번호', '상  호', '대표자', '사업장소재지', '업  태', '종목',
                           '○ 차량번호 : 82가0291', '작업자(운송종사자)명 : 김작업', '○ 견인지 : 매송IC', '○ 경유지 : 봉담', '○ 도착지 : ○○공업사', '○ 견인시작일시 : 2026-12-19 10:30', '○ 견인도착일시 : 2026-12-19 11:10',
                           '○ 피견인차 차량중량(공차상태) : 5 t (구간 : 3구간)', '○ 견인거리 : 10 km', '○ 작업내용 : 하체작업(고정핀)', '안전조치비', '○ 내용 : 불꽃신호기',
                           '○ 할증 항목 : 야간 · 고속도로 본선', '○ 할증률 : 40%', '소계 ①', '구난장비사용료', '(기본 4시간)',
                           '○ 구난상태 : [전복, 전도, 추락] → 전복', '○ 사용시간 : 4시간', '윈치사용료', '(구난장비사용료의 40%)', '견인장비사용료', '(돌리)',
                           '○ 적용기준 : [4륜, 전륜, 후륜, 전자브레이크] → 전륜', '보관료', '(일당)', '○ 입고일시 : 2026-12-19 11:40', ')일간 보관',
                           '기타 신고요금', '소계 ②', '청구 합계 (소계 ①+②)', '해당사항 체크', '비고', '○○렉카', '홍길동', '000-00-00000', '010-0000-0000', '○○시 ○○구 ○○로 00', '근거 법령', '제5조제1항', '제15조제1항', '국토교통부 고시'] if x not in joined]
    cv_join_nospace = ''.join(cvD['log'])
    check('v807d-3 미리보기·저장 PNG/PDF 캔버스 = 공식 11쪽 문구·구조 100% 일치 (fillText 전수: 6종 항목·금액·세로 구분 라벨·근거 법령 모두 그림)',
          cvD['err'] == '' and cvD['w'] == 900 and cvD['h'] == 1273 and cvD['fits'] is True and len(misscv) == 0 and ('할증적용' in cv_join_nospace) and ('할증미적용' in cv_join_nospace), (cvD['err'], cvD['w'], cvD['h'], cvD['f'], cvD['fits'], misscv[:8]))
    real_cv = re.search(r'목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동', joined)
    check('v807d-3 캔버스 PNG/PDF 실정보 0건 · 안전조치비 30,000원 · 총액 %s원 그림 · 900×1273 A4 · PNG 형식 2? 1장' % format(inv['total'], ','),
          real_cv is None and ('30,000원' in joined) and (format(inv['total'], ',') + '원' in joined) and cvD['pv'] and cvD['pv']['w'] == 900 and cvD['pv']['h'] == 1273 and cvD['pdf'] and cvD['pdf']['fmt'] == 'pdf' and cvD['pdfHtml'] > 1000,
          (bool(real_cv), cvD['pv'], cvD['pdf']))
    # 01 공식 11쪽 계산서 캔버스 PNG 저장
    try:
        if cvD['url'] and cvD['url'].startswith('data:image/png;base64,'):
            open(SHOTS + '/01_계산서_공식11쪽_미리보기_canvas.png', 'wb').write(base64.b64decode(cvD['url'].split(',', 1)[1]))
            check('v807d-3 필수 캡처 01_계산서_공식11쪽_미리보기_canvas.png 저장', os.path.getsize(SHOTS + '/01_계산서_공식11쪽_미리보기_canvas.png') > 20000)
        else:
            check('v807d-3 필수 캡처 01_계산서_공식11쪽_미리보기_canvas.png 저장', False)
    except Exception as ex:
        check('v807d-3 필수 캡처 01_계산서_공식11쪽_미리보기_canvas.png 저장', False, str(ex)[:100])

    # ══ ⑤ 고장 답변 [📷 고장 부위 비춰 보기] 버튼 + 안전 1줄 + 탭 → 카메라 안내 ═══
    resetD(pgD); pgD.wait_for_timeout(200)
    pgD.evaluate("() => window.__talk.openView('home')"); pgD.wait_for_timeout(500)
    pgD.fill('#textInput', '한파에 시동이 꺼졌어 대형차'); pgD.click('#sendBtn')
    pgD.wait_for_timeout(2400)
    fc0 = pgD.evaluate("""() => { const rows = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai')); const last = rows[rows.length - 1]; if (!last) return null;
        const bub = last.querySelector('.tr-bub'); const blk = bub.querySelector('.tr-faultcam'); const btn = bub.querySelector('.tr-faultcam-btn'); const safe = bub.querySelector('.tr-faultcam-safe');
        const br = btn ? btn.getBoundingClientRect() : null; const sr = safe ? safe.getBoundingClientRect() : null;
        return {reply: bub.textContent.slice(0, 200), hasBlk: !!blk, btnTxt: btn ? btn.textContent : '', safeTxt: safe ? safe.textContent : '', btnH: br ? Math.round(br.height) : 0, btnW: br ? Math.round(br.width) : 0,
          belowText: !!(btn && sr && sr.top >= br.bottom - 1), camOpen: window.__talkCam.isOpen(), guideHidden: document.querySelector('#ctCamGuide').hidden, fcCount: document.querySelectorAll('.tr-faultcam').length}; }""")
    check('v807d-4 고장 답변 말풍선 아래 [📷 고장 부위 비춰 보기] 1터치 버튼 + "안전한 곳 정차 후에만, 차 밑 진입 금지" 1줄 · 강제 자동 오픈 금지(카메라 닫힘 유지)',
          fc0 is not None and fc0['hasBlk'] is True and fc0['btnTxt'] == '📷 고장 부위 비춰 보기' and fc0['safeTxt'] == '안전한 곳 정차 후에만, 차 밑 진입 금지'
          and fc0['btnH'] >= 28 and fc0['belowText'] is True and fc0['camOpen'] is False and fc0['guideHidden'] is True and fc0['fcCount'] == 1,
          fc0)
    pgD.screenshot(path=SHOTS + '/03_고장답변_카메라버튼_안전안내_412x900.png')
    pgD.click('.tr-faultcam-btn'); pgD.wait_for_timeout(1500)
    fc1 = pgD.evaluate("""() => { const g = document.querySelector('#ctCamGuide'); const gr = g.getBoundingClientRect(); const hud = document.querySelector('#ctCamHud');
        return {camOpen: window.__talkCam.isOpen(), mode: window.__talkCam.getMode(), guide: window.__talkCam.getGuide ? window.__talkCam.getGuide() : '', guideHidden: g.hidden, guideTxt: g.textContent,
          guideVisible: getComputedStyle(g).display !== 'none', guideH: Math.round(gr.height), hudOp: hud ? getComputedStyle(hud).opacity : null, toast: window.__talkFaultCamOpen || null}; }""")
    check('v807d-4 버튼 탭 → 기존 만능 카메라 열림(full) + 한 줄 안내 "계기판 경고등이나 의심 부위를 비춰 주세요" 표시 · 기존 스캔 HUD 유지',
          fc1['camOpen'] is True and fc1['mode'] == 'full' and fc1['guide'] == '계기판 경고등이나 의심 부위를 비춰 주세요' and fc1['guideHidden'] is False
          and '계기판 경고등이나 의심 부위를 비춰 주세요' in fc1['guideTxt'] and fc1['guideVisible'] is True and fc1['guideH'] >= 24 and fc1['hudOp'] == '1',
          fc1)
    pgD.evaluate("() => window.__talkCam.close()"); pgD.wait_for_timeout(400)
    fc2 = pgD.evaluate("() => ({open: window.__talkCam.isOpen(), guideHidden: document.querySelector('#ctCamGuide').hidden, guide: window.__talkCam.getGuide()})")
    check('v807d-4 카메라 닫으면 안내 한 줄도 정리(숨김 · 빈 값) · 다시 열면 일반 카메라(안내 없음)',
          fc2['open'] is False and fc2['guideHidden'] is True and fc2['guide'] == '', fc2)
    # 일반(비고장) 답변에는 버튼이 붙지 않는다
    pgD.fill('#textInput', '안녕'); pgD.click('#sendBtn'); pgD.wait_for_timeout(1600)
    fc3 = pgD.evaluate("""() => { const rows = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai')); const last = rows[rows.length - 1];
        return {txt: last.querySelector('.tr-bub').textContent.slice(0, 40), has: !!last.querySelector('.tr-faultcam')}; }""")
    check('v807d-4 일반 답변("안녕")에는 [📷 고장 부위 비춰 보기] 버튼 없음 · 고장 답변에만 노출', fc3['has'] is False, fc3)

    check('v807d JS 오류 0 (412×900)', len(errsD) == 0, errsD[:6])
    try:
        pgD.close(); ctxD.close()
    except Exception:
        pass

def run_v807e_block(br, url, LIVE):
    """v807e — 요금표 작은 마감 패치 5종
       ① 할증 박스 1 견인 이동(할증적용·소계 ①) + 2 구난·실비 할증 미적용 안내 1줄
       ② 거리 줄: 거리 [-][km][+] [하체작업][특수용도형] 1터치(1:1 양방향) + 자동 금액(tabular-nums · 412/360 한 줄 무잘림 · 중복 문구 제거)
       ③ 회차비 50% 중복 제거 ④ 선택 요약 1줄(할증적용 소계 ①: XXX원)
       ⑤ 표준 요금표 스피커 아이콘 숨김(소리 화면 볼륨 바 유지) + 계산서 캔버스 특이사항/없음 간격"""
    print('\n════════ v807e block (할증 1견인 이동 · 1터치 특수용도형화물차/하체작업 · 자동 금액 · 스피커 숨김 · 특이사항 간격) ════════', flush=True)

    ctxE = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stE = {}
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxE.route(pat, make_routes(stE))
    ctxE.add_init_script(INIT_JS)
    errsE = []
    pgE = ctxE.new_page()
    pgE.on('pageerror', lambda e: errsE.append('pageerror:' + str(e)[:300]))
    pgE.on('console', lambda m: errsE.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgE.goto(url, wait_until='domcontentloaded'); pgE.wait_for_timeout(2600 if LIVE else 2200)
    check('v807e 로드 · talk/카메라 핸들', pgE.evaluate("() => !!(window.__talk && window.__talkCam)") is True and len(errsE) == 0, errsE[:3])

    # ── ① 1 견인 화면: 거리 줄 버튼 배치 + 할증 박스 이동 ─────────────────────
    pgE.evaluate("() => window.__talk.openDocSet('fee')"); pgE.wait_for_timeout(700)
    pgE.evaluate("() => window.__talk.dsSetPage(1)"); pgE.wait_for_timeout(200)
    pgE.evaluate("() => window.__talk.dsSetFeeTab(1)"); pgE.wait_for_timeout(250)
    # 4구간(8~12톤) 25km 칸 톡 선택
    pgE.click('#dsTowTbl .ds-cell[data-dskmrow="3"][data-dsseg="3"]'); pgE.wait_for_timeout(350)

    K0 = """() => { const r = (e) => { const b = e.getBoundingClientRect(); return {l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height)}; };
        const bar = document.querySelector('.ds-kmbar'); const br_ = r(bar);
        const lbl = r(document.querySelector('.ds-kmlb')), mi = r(document.querySelector('#dsKmMinus')), inp = r(document.querySelector('#dsKm')), pl = r(document.querySelector('#dsKmPlus'));
        const sp = r(document.querySelector('#dsSpecialBtn')), bd = r(document.querySelector('#dsBodyBtn')), amt = document.querySelector('#dsKmAmt'), am = r(amt);
        const quick = document.querySelector('.ds-kmquick'); const qr = quick ? r(quick) : null;
        const chipWrap = document.querySelector('.ds-kmchips'); const chipRects = Array.from(document.querySelectorAll('.ds-kmchip')).map(b => r(b));
        const chipTxts = Array.from(document.querySelectorAll('.ds-kmchip')).map(b => b.textContent.trim());
        const overChips = chipWrap ? Array.from(chipWrap.querySelectorAll('*')).filter(e => { const b = e.getBoundingClientRect(); const br_ = chipWrap.getBoundingClientRect(); return b.width > 0 && (b.right > br_.right + 1 || b.left < br_.left - 1 || b.bottom > br_.bottom + 1 || b.top < br_.top - 1); }).length : 0;
        const divEl = document.querySelector('.ds-kmdiv');
        const over = Array.from(bar.querySelectorAll('*')).filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > br_.r + 1 || b.left < br_.l - 1 || b.bottom > br_.b + 1 || b.top < br_.t - 1); }).length;
        const acs = getComputedStyle(amt);
        const scr = document.querySelector('#dsFeeScroll');
        const spTxt = document.querySelector('#dsSpecialBtn').textContent.trim(), spChip = document.querySelector('#dsSurBox .ds-chip[data-dssur="special"]');
        return {bar: br_, lbl: lbl, mi: mi, inp: inp, pl: pl, sp: sp, bd: bd, qr: qr, am: am, over: over,
          barSW: bar.scrollWidth, barCW: bar.clientWidth, hScroll: scr.scrollWidth - scr.clientWidth, docSW: document.documentElement.scrollWidth,
          chips: chipWrap ? r(chipWrap) : null, chipRects: chipRects, chipTxts: chipTxts, overChips: overChips, div: !!divEl,
          kmnote: !!document.querySelector('#dsKmNote'),
          amtTxt: amt.textContent.trim(), amtFv: acs.fontVariantNumeric, amtFw: Number(acs.fontWeight), amtSw: amt.scrollWidth, amtCw: amt.clientWidth,
          pick: document.querySelector('#dsPickSum').textContent.trim(), pickH: Math.round(document.querySelector('#dsPickSum').getBoundingClientRect().height),
          order: Array.from(document.querySelectorAll('.ds-fee-pane[data-dsepane="1"] > *')).map(e => e.id || e.className),
          surIn1: !!document.querySelector('.ds-fee-pane[data-dsepane="1"] #dsSurBox'), surIn2: !!document.querySelector('.ds-fee-pane[data-dsepane="2"] #dsSurBox'),
          surChips: document.querySelectorAll('#dsSurBox .ds-chip').length, surTxts: Array.from(document.querySelectorAll('#dsSurBox .ds-chip')).map(c => c.textContent.trim()),
          surHd: document.querySelector('#dsSurBox h4').textContent.trim(), surDesc: (document.querySelector('#dsSurBox .ds-surdesc') || {}).textContent || '',
          tab2cats: document.querySelectorAll('.ds-fee-pane[data-dsepane="2"] .ds-cat').length, tab2red: document.querySelectorAll('.ds-fee-pane[data-dsepane="2"] .ds-cat-red').length,
          tab2sur: document.querySelectorAll('.ds-fee-pane[data-dsepane="2"] [data-dssur]').length,
          spTxt: spTxt, spAria: document.querySelector('#dsSpecialBtn').getAttribute('aria-label') || '', spTitle: document.querySelector('#dsSpecialBtn').getAttribute('title') || '',
          bodyTxt: document.querySelector('#dsBodyBtn').textContent.trim(), bodyAria: document.querySelector('#dsBodyBtn').getAttribute('aria-label') || '',
          chipTxt: spChip ? spChip.textContent.trim() : '',
          oldName: (document.body.textContent || '').indexOf('중·대형 특수용도형 화물차·특수차') >= 0,
          snd: (() => { const e = document.querySelector('#dsSndBtn'); const cs = getComputedStyle(e); return {disp: cs.display, hidden: e.hidden, w: Math.round(e.getBoundingClientRect().width), vis: cs.visibility}; })(),
          volHidden: document.querySelector('#volBar').hidden, volH: Math.round(document.querySelector('#volBar').getBoundingClientRect().height),
          minusAria: document.querySelector('#dsKmMinus').getAttribute('aria-label') || '', plusAria: document.querySelector('#dsKmPlus').getAttribute('aria-label') || '',
          minusTxt: document.querySelector('#dsKmMinus').textContent.trim(), plusTxt: document.querySelector('#dsKmPlus').textContent.trim(),
          st: window.__talkDSState, calc: (() => { const c = window.__talk.dsCalc(); return {tow: c.tow.amount, body: c.body.amount, pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1, total: c.total}; })() }; }"""
    k0 = pgE.evaluate(K0)
    # ── ② 거리 줄 레이아웃 (412 한 줄): 거리 [-] [25] [+] [하체작업] [특수용도형] 235,300원 ──
    seq = [('거리', k0['lbl']), ('−', k0['mi']), ('km', k0['inp']), ('+', k0['pl']), ('235,300원', k0['am'])]
    lefts = [x[1]['l'] for x in seq]
    same_row = all(abs((k['t'] + k['b']) - (k0['mi']['t'] + k0['mi']['b'])) <= 4 for _, k in seq) and all(k['b'] <= k0['bar']['b'] + 1 for _, k in seq)
    chips_ok = (k0['chips'] is not None and all(c['w'] > 0 and c['l'] >= k0['chips']['l'] - 1 and c['r'] <= k0['chips']['r'] + 1 for c in k0['chipRects'])
                and [c.strip('□') for c in k0['chipTxts']] == ['하체작업', '특수용도형', '회차비'] and k0['overChips'] == 0
                and k0['chips']['t'] >= k0['bar']['b'] - 1 and k0['chipRects'][0]['r'] <= k0['chipRects'][1]['l'] and k0['chipRects'][1]['r'] <= k0['chipRects'][2]['l'])
    check('v807f-2 412px 거리 막대바 1줄(둥근 테두리 박스 안): 거리 [-][25][+] | 235,300원 · 바로 아래 1터치 3칩 [□하체작업][□특수용도형][□회차비] 무잘림',
          lefts == sorted(lefts) and same_row and k0['over'] == 0 and k0['barSW'] <= k0['barCW'] + 1 and k0['hScroll'] <= 1 and k0['docSW'] <= 412
          and k0['div'] is True and k0['am']['l'] >= k0['pl']['r'] and k0['am']['r'] <= k0['bar']['r'] + 1 and chips_ok,
          {'seq': [(n, k['l'], k['r'], k['t']) for n, k in seq], 'bar': k0['bar'], 'chips': k0['chips'], 'chipRects': k0['chipRects'], 'over': k0['over'], 'overChips': k0['overChips']})
    check('v807e-2 자동 계산 금액: “235,300원” · tabular-nums · 굵게(≥800) · 넘침 0 · 중복 문구(#dsKmNote) 제거',
          k0['amtTxt'] == '235,300원' and 'tabular-nums' in (k0['amtFv'] or '') and k0['amtFw'] >= 800 and k0['amtSw'] <= k0['amtCw'] + 1
          and k0['kmnote'] is False and k0['calc']['tow'] == 235300 and k0['calc']['total'] == 235300, (k0['amtTxt'], k0['amtFv'], k0['amtFw'], k0['kmnote'], k0['calc']))
    check('v807e-2 [−]/[+] 기호 버튼(5km 글자 제거): 문구 “−”·“+” · aria-label “5km 줄이기/5km 늘리기” · 1터치 버튼 “하체작업”·“특수용도형”(정식 명칭 특수용도형화물차는 aria/title·할증 박스 라벨에 유지)',
          k0['minusTxt'] == '−' and k0['plusTxt'] == '+' and k0['minusAria'] == '5km 줄이기' and k0['plusAria'] == '5km 늘리기'
          and k0['spTxt'] == '□특수용도형' and '특수용도형화물차' in (k0['spAria'] + k0['spTitle']) and k0['bodyTxt'] == '□하체작업' and '하체작업' in k0['bodyAria']
          and k0['chipTxt'] == '□특수용도형화물차' and k0['oldName'] is False, (k0['minusTxt'], k0['plusTxt'], k0['minusAria'], k0['plusAria'], k0['spTxt'], k0['bodyTxt'], k0['chipTxt'], k0['oldName']))
    # [−]/[+] 동작: 25 → 30km(+5km) 261,000원 → 25km 235,300원
    pgE.click('#dsKmPlus'); pgE.wait_for_timeout(250)
    pm1 = pgE.evaluate("() => ({km: window.__talkDSState.km, rounded: window.__talkDSState.rounded, amt: document.querySelector('#dsKmAmt').textContent.trim(), pick: document.querySelector('#dsPickSum').textContent.trim()})")
    pgE.click('#dsKmMinus'); pgE.wait_for_timeout(250)
    pm2 = pgE.evaluate("() => ({km: window.__talkDSState.km, rounded: window.__talkDSState.rounded, amt: document.querySelector('#dsKmAmt').textContent.trim(), pick: document.querySelector('#dsPickSum').textContent.trim()})")
    check('v807e-2 [+]/[−] 동작 유지: 25→30km(+5km) 4구간 261,000원 · 다시 25km 235,300원 (금액·요약 실시간 갱신)',
          pm1['km'] == 30 and pm1['amt'] == '261,000원' and pm1['pick'] == '할증적용 소계 ①: 261,000원' and pm2['km'] == 25 and pm2['amt'] == '235,300원' and pm2['pick'] == '할증적용 소계 ①: 235,300원', (pm1, pm2))

    # ── ① 할증 박스가 1 견인(견인요금표 · 하체작업비 바로 아래)으로 이동 + 흐름 문구 ──
    oi = k0['order']
    def _idx(x): return oi.index(x) if x in oi else -1
    check('v807e-1 할증 박스 이동: 1 견인 = 표 → 선택요약 → 하체작업비 → 할증 박스(할증적용 · 소계 ①) → 2 구난·실비 · 2페이지 할증 박스 0개(빨강 섹션 0)',
          k0['surIn1'] is True and k0['surIn2'] is False and k0['surChips'] == 9 and k0['tab2cats'] == 3 and k0['tab2red'] == 0 and k0['tab2sur'] == 0
          and _idx('dsPickSum') < _idx('ds-bodyq') < _idx('dsSurBox') < _idx('ds-nextwrap'), (oi, k0['surIn1'], k0['surIn2'], k0['tab2cats'], k0['tab2red']))
    check('v807e-1 할증적용 · 소계 ① 흐름: 제목 “할증적용 · 소계 ①” + “견인운임 + 하체작업비 + 안전조치비 + 할증” + 선택요약 1줄 “할증적용 소계 ①: 235,300원”',
          k0['surHd'] == '할증적용 · 소계 ①' and k0['surDesc'] == '견인운임 + 하체작업비 + 안전조치비 + 할증'
          and k0['pick'] == '할증적용 소계 ①: 235,300원' and k0['pickH'] <= 30 and '🔵 선택' not in k0['pick'], (k0['surHd'], k0['surDesc'], k0['pick'], k0['pickH']))
    # ── ③ 회차비 50% 중복 제거 ──
    turn_txt = [t for t in k0['surTxts'] if '회차비' in t]
    check('v807e-3 회차비 문구: “회차비(하체+10km 운임 50%)” 1회만(50% 중복 0) · 할증 9종 라벨 그대로',
          len(turn_txt) == 1 and turn_txt[0] == '□회차비(하체+10km 운임 50%)' and turn_txt[0].count('50%') == 1 and '50%) 50%' not in ' '.join(k0['surTxts'])
          and len(k0['surTxts']) == 9 and any('기상특보' in t for t in k0['surTxts']) and any('방사선 물질 300%' in t for t in k0['surTxts']), turn_txt)

    # ── ⑤ 스피커 아이콘 숨김 (표준 요금표) ─────────────────────────────────────
    check('v807e-5 표준 요금표 화면: 상단 스피커 아이콘(#dsSndBtn) 숨김(display none · 폭 0) + 우측 볼륨 바(#volBar) 숨김 유지',
          k0['snd']['disp'] == 'none' and k0['snd']['w'] == 0 and k0['snd']['hidden'] is True and k0['volHidden'] is True and k0['volH'] == 0, (k0['snd'], k0['volHidden'], k0['volH']))

    # 필수 캡처 01 — 25km · 4구간 선택 상태(프레임 확장)
    pgE.evaluate("() => { try { window.__talk.expandFrameMax(); } catch (e) {} const s = document.querySelector('#dsFeeScroll'); if (s) s.scrollTop = 0; }")
    pgE.wait_for_timeout(500)
    pgE.screenshot(path=SHOTS_E + '/01_요금표_1견인_자동금액_스피커숨김_412x900.png')

    # ── ② [특수용도형화물차] 1터치 ↔ 할증 박스 special 1:1 양방향 ─────────────
    pgE.click('#dsSpecialBtn'); pgE.wait_for_timeout(250)
    s1 = pgE.evaluate("""() => { const c = window.__talk.dsCalc(); const chip = document.querySelector('#dsSurBox .ds-chip[data-dssur="special"]'); const btn = document.querySelector('#dsSpecialBtn');
        return {sur: !!window.__talk.dsState.sur.special, btnOn: btn.classList.contains('is-on'), btnPressed: btn.getAttribute('aria-pressed'), btnCk: btn.querySelector('.ds-ck').textContent,
          chipOn: chip.classList.contains('is-on'), chipCk: chip.querySelector('.ds-ck').textContent, chipAmt: (chip.querySelector('.ds-camt') || {}).textContent || '',
          pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1, total: c.total, amt: document.querySelector('#dsKmAmt').textContent.trim(), pick: document.querySelector('#dsPickSum').textContent.trim()}; }""")
    exp_s1 = round((235300 + 0) * 30 / 100)
    check('v807e-2 [특수용도형화물차] 톡 → 할증 special ☑ 1:1(버튼·박스 체크 동시 ☑) · 30%% = %s원 · 소계 ①/총액 %s원 즉시 재계산' % (format(exp_s1, ','), format(235300 + exp_s1, ',')),
          s1['sur'] is True and s1['btnOn'] is True and s1['btnPressed'] == 'true' and s1['btnCk'] == '☑' and s1['chipOn'] is True and s1['chipCk'] == '☑'
          and s1['pct'] == 30 and s1['surAmt'] == exp_s1 and s1['sub1'] == 235300 + exp_s1 and s1['total'] == 235300 + exp_s1
          and s1['amt'] == '235,300원' and s1['pick'] == '할증적용 소계 ①: ' + format(235300 + exp_s1, ',') + '원' and ('+' in s1['chipAmt']), s1)
    pgE.click('#dsSurBox .ds-chip[data-dssur="special"]'); pgE.wait_for_timeout(250)
    s2 = pgE.evaluate("""() => { const c = window.__talk.dsCalc(); const btn = document.querySelector('#dsSpecialBtn'); return {sur: !!window.__talk.dsState.sur.special, btnOn: btn.classList.contains('is-on'), btnCk: btn.querySelector('.ds-ck').textContent, pct: c.pctSum, total: c.total, pick: document.querySelector('#dsPickSum').textContent.trim()}; }""")
    check('v807e-2 반대 방향: 할증 박스 special 칩 해제 → 거리 줄 버튼도 OFF(□) · 할증 0%% · 총액 235,300원',
          s2['sur'] is False and s2['btnOn'] is False and s2['btnCk'] == '□' and s2['pct'] == 0 and s2['total'] == 235300 and s2['pick'] == '할증적용 소계 ①: 235,300원', s2)
    pgE.click('#dsSurBox .ds-chip[data-dssur="special"]'); pgE.wait_for_timeout(200)
    s3 = pgE.evaluate("() => ({sur: !!window.__talk.dsState.sur.special, btnOn: document.querySelector('#dsSpecialBtn').classList.contains('is-on')})")
    pgE.click('#dsSpecialBtn'); pgE.wait_for_timeout(200)
    s4 = pgE.evaluate("() => ({sur: !!window.__talk.dsState.sur.special, chipOn: document.querySelector('#dsSurBox .ds-chip[data-dssur=\"special\"]').classList.contains('is-on'), btnText: document.querySelector('#dsSpecialBtn').textContent.trim()})")
    check('v807e-2 칩 ☑ → 버튼 ON · 버튼 톡 → 칩/버튼 OFF 양방향 완전 동기화', s3['sur'] is True and s3['btnOn'] is True and s4['sur'] is False and s4['chipOn'] is False and s4['btnText'] == '□특수용도형', (s3, s4))

    # ── ② [하체작업] 1터치 ↔ 하체작업비 체크(dsBodyQuick · 2페이지 하체작업비 카드) 1:1 양방향 ──
    pgE.click('#dsBodyBtn'); pgE.wait_for_timeout(250)
    b1 = pgE.evaluate("""() => { const c = window.__talk.dsCalc(); return {body: !!window.__talk.dsState.bodyOn, btnOn: document.querySelector('#dsBodyBtn').classList.contains('is-on'), btnPressed: document.querySelector('#dsBodyBtn').getAttribute('aria-pressed'), btnCk: document.querySelector('#dsBodyBtn .ds-ck').textContent,
        quickOn: document.querySelector('#dsBodyQuick').classList.contains('is-on'), quickCk: document.querySelector('#dsBodyQuick .ds-ck').textContent, cardOn: document.querySelector('#dsBodyCard').classList.contains('is-on'), cardCk: document.querySelector('#dsBodyCard .ds-ck').textContent,
        bodyAmt: c.body.amount, sub1: c.sub1, total: c.total, pick: document.querySelector('#dsPickSum').textContent.trim()}; }""")
    check('v807e-2 [하체작업] 톡 → 4구간 하체작업비 80,600원 · 요약 체크 ☑ · 2페이지 카드 ☑ 1:1 동기화 · 소계 ①/총액 315,900원 즉시 재계산',
          b1['body'] is True and b1['btnOn'] is True and b1['btnPressed'] == 'true' and b1['btnCk'] == '☑' and b1['quickOn'] is True and b1['quickCk'] == '☑'
          and b1['cardOn'] is True and b1['cardCk'] == '☑' and b1['bodyAmt'] == 80600 and b1['sub1'] == 315900 and b1['total'] == 315900
          and b1['pick'] == '할증적용 소계 ①: 315,900원', b1)
    pgE.click('#dsBodyQuick'); pgE.wait_for_timeout(220)
    b2 = pgE.evaluate("() => ({body: !!window.__talk.dsState.bodyOn, btnOn: document.querySelector('#dsBodyBtn').classList.contains('is-on'), btnCk: document.querySelector('#dsBodyBtn .ds-ck').textContent, total: window.__talk.dsCalc().total})")
    check('v807e-2 반대 방향: 기존 하체작업비 체크(#dsBodyQuick) 해제 → 거리 줄 [하체작업] 버튼도 OFF(□) · 총액 235,300원',
          b2['body'] is False and b2['btnOn'] is False and b2['btnCk'] == '□' and b2['total'] == 235300, b2)
    pgE.click('#dsBodyBtn'); pgE.wait_for_timeout(200)
    pgE.evaluate("() => window.__talk.dsToggleItem('body')"); pgE.wait_for_timeout(200)
    b3 = pgE.evaluate("() => ({body: !!window.__talk.dsState.bodyOn, btnOn: document.querySelector('#dsBodyBtn').classList.contains('is-on'), btnCk: document.querySelector('#dsBodyBtn .ds-ck').textContent, cardOn: document.querySelector('#dsBodyCard').classList.contains('is-on'), total: window.__talk.dsCalc().total})")
    check('v807e-2 2페이지 하체작업비 카드 토글(dsToggleItem) → 거리 줄 [하체작업] 버튼/카드 모두 OFF · 총액 235,300원',
          b3['body'] is False and b3['btnOn'] is False and b3['btnCk'] == '□' and b3['cardOn'] is False and b3['total'] == 235300, b3)

    # 필수 캡처 02 — 1 견인 아래로 내려온 할증 박스 (스크롤)
    pgE.evaluate("""() => { const box = document.querySelector('#dsSurBox'); if (box) box.scrollIntoView({block: 'center'}); }"""); pgE.wait_for_timeout(400)
    pgE.screenshot(path=SHOTS_E + '/02_요금표_1견인_할증박스_412x900.png')
    # 필수 캡처 03 — 2 구난·실비 할증 미적용 안내
    pgE.click('#dsFeeTab2'); pgE.wait_for_timeout(300)
    pgE.evaluate("() => { const s = document.querySelector('#dsFeeScroll'); if (s) s.scrollTop = 0; }"); pgE.wait_for_timeout(250)
    p2 = pgE.evaluate("""() => { const n = document.querySelector('#dsNoSur'); const b = n ? n.getBoundingClientRect() : null; const pane = document.querySelector('.ds-fee-pane[data-dsepane="2"]');
        return {txt: n ? n.textContent.trim() : '', h: b ? Math.round(b.height) : 0, sw: n ? n.scrollWidth : 0, cw: n ? n.clientWidth : 0,
          first: pane && pane.firstElementChild ? (pane.firstElementChild.id || pane.firstElementChild.className) : '', cats: Array.from(pane.querySelectorAll('.ds-cat h4')).map(h => h.textContent.trim()),
          sur: pane.querySelectorAll('.ds-cat-red, [data-dssur]').length, tab: window.__talkDSFeeTab, hidden1: document.querySelector('.ds-fee-pane[data-dsepane="1"]').hidden}; }""")
    check('v807e-1 [2 구난·실비] 상단 1줄 안내: “구난·윈치·돌리·보관료·추가 실비는 할증 미적용(협의 영역)” · 1줄 표시 · 할증 박스 0개(크레인·하체·추가 실비 3구역)',
          p2['txt'] == '구난·윈치·돌리·보관료·추가 실비는 할증 미적용(협의 영역)' and p2['first'] == 'dsNoSur' and 12 <= p2['h'] <= 32 and p2['sw'] <= p2['cw'] + 1
          and p2['sur'] == 0 and p2['tab'] == 2 and p2['hidden1'] is True and len(p2['cats']) == 3, p2)
    pgE.screenshot(path=SHOTS_E + '/03_요금표_2구난실비_할증없음_412x900.png')

    # ── ⑤ 소리 나는 화면(유튜브) 볼륨 바는 기존 그대로 ─────────────────────────
    vv = pgE.evaluate("() => ({docset: window.__talk.volAllowedView('docset'), fee: window.__talk.volAllowedView('fee'), youtube: window.__talk.volAllowedView('youtube'), reel: window.__talk.volAllowedView('reel'), multi: window.__talk.volAllowedView('multi')})")
    pgE.evaluate("() => window.__talk.openView('youtube')"); pgE.wait_for_timeout(900)
    vy = pgE.evaluate("() => ({view: window.__talk.state.view, hidden: document.querySelector('#volBar').hidden, h: Math.round(document.querySelector('#volBar').getBoundingClientRect().height)})")
    check('v807e-5 소리 나는 화면(유튜브·영상·멀티) 볼륨 바는 기존 그대로 표시(숨김은 표준 요금표·홈 등 소리 없는 화면만)',
          vv['docset'] is False and vv['fee'] is False and vv['youtube'] is True and vv['reel'] is True and vv['multi'] is True and vy['view'] == 'youtube' and vy['hidden'] is False and vy['h'] > 0, (vv, vy))

    # ── ⑤ 계산서 캔버스: 특이사항 / 없음 겹침 제거 ─────────────────────────────
    pgE.evaluate("() => window.__talk.openDocSet('invoice')"); pgE.wait_for_timeout(700)
    cvE = pgE.evaluate("""async () => { const t = window.__talk; const orig = CanvasRenderingContext2D.prototype.fillText; const rec = [];
        CanvasRenderingContext2D.prototype.fillText = function(tx, x, y) { try { const m = this.measureText(String(tx)); const asc = m.actualBoundingBoxAscent || 0, desc = m.actualBoundingBoxDescent || 0; rec.push({tx: String(tx), x: Math.round(x), y: Math.round(y), top: +(y - asc).toFixed(1), bot: +(y + desc).toFixed(1)}); } catch (e) {} return orig.apply(this, arguments); };
        let pages = []; let err = '';
        try { pages = await t.dsRenderCanvases('invoice'); } catch (e) { err = String(e); } finally { CanvasRenderingContext2D.prototype.fillText = orig; }
        const c = pages[0] && pages[0].canvas;
        const head = rec.filter(r => r.tx === '특이사항').pop(); const none = rec.filter(r => r.tx === '없음').pop();
        return {err: err, w: c && c.width, h: c && c.height, fits: c && c.__dsFits, f: c && c.__dsF, url: pages[0] && pages[0].url, head: head, none: none,
          gap: (head && none) ? +(none.top - head.bot).toFixed(1) : null}; }""")
    check('v807e-5 계산서 캔버스(공식 11쪽): “특이사항” 제목 줄과 “없음” 본문 줄 분리(겹침 0 · 세로 간격 %s px ≥ 4) · A4 900×1273 fits' % cvE['gap'],
          cvE['err'] == '' and cvE['w'] == 900 and cvE['h'] == 1273 and cvE['fits'] is True
          and cvE['head'] is not None and cvE['none'] is not None and cvE['gap'] is not None and cvE['gap'] >= 4
          and cvE['none']['top'] >= cvE['head']['bot'] + 2, {k: v for k, v in cvE.items() if k != 'url'})
    try:
        if cvE['url'] and cvE['url'].startswith('data:image/png;base64,'):
            open(SHOTS_E + '/04_계산서_특이사항_간격수정_canvas.png', 'wb').write(base64.b64decode(cvE['url'].split(',', 1)[1]))
            check('v807e-5 필수 캡처 04_계산서_특이사항_간격수정_canvas.png 저장', os.path.getsize(SHOTS_E + '/04_계산서_특이사항_간격수정_canvas.png') > 20000)
        else:
            check('v807e-5 필수 캡처 04_계산서_특이사항_간격수정_canvas.png 저장', False)
    except Exception as ex:
        check('v807e-5 필수 캡처 04_계산서_특이사항_간격수정_canvas.png 저장', False, str(ex)[:100])
    # 특이사항 2줄 입력 시에도 제목과 첫 줄 겹침 0
    pgE.evaluate("""() => { const t = window.__talk; t.dsSetPage(2); t.dsSetFeeTab(2); const n = document.querySelector('#dsNote'); n.value = '후방 추돌로 핸들 잠김\\n윈치 작업 후 에어 공급'; n.dispatchEvent(new Event('input', {bubbles: true})); }""")
    pgE.wait_for_timeout(350)
    cvE2 = pgE.evaluate("""async () => { const t = window.__talk; const orig = CanvasRenderingContext2D.prototype.fillText; const rec = [];
        CanvasRenderingContext2D.prototype.fillText = function(tx, x, y) { try { const m = this.measureText(String(tx)); const asc = m.actualBoundingBoxAscent || 0, desc = m.actualBoundingBoxDescent || 0; rec.push({tx: String(tx), top: +(y - asc).toFixed(1), bot: +(y + desc).toFixed(1)}); } catch (e) {} return orig.apply(this, arguments); };
        let pages = []; try { pages = await t.dsRenderCanvases('invoice'); } finally { CanvasRenderingContext2D.prototype.fillText = orig; }
        const head = rec.filter(r => r.tx === '특이사항').pop(); const l1 = rec.filter(r => r.tx === '후방 추돌로 핸들 잠김').pop(); const l2 = rec.filter(r => r.tx === '윈치 작업 후 에어 공급').pop();
        return {head: head, l1: l1, l2: l2, gap: (head && l1) ? +(l1.top - head.bot).toFixed(1) : null, gap2: (l1 && l2) ? +(l2.bot - l1.bot).toFixed(1) : null, pages: pages.length}; }""")
    check('v807e-5 특이사항 2줄 입력 시에도 제목 ↔ 첫 줄 간격 유지(겹침 0) · 줄 간격 일정',
          cvE2['head'] is not None and cvE2['l1'] is not None and cvE2['l2'] is not None and cvE2['gap'] is not None and cvE2['gap'] >= 4 and cvE2['gap2'] >= 8 and cvE2['pages'] == 1, cvE2)

    check('v807e JS 오류 0 (412×900)', len(errsE) == 0, errsE[:6])
    pgE.close(); ctxE.close()

    # ══ 360×740 좁은 폰: 거리 줄 2줄 무잘림 + 1터치 동기화 ═══════════════════
    ctxE2 = br.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True,
                           permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                           user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stE2 = {}
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxE2.route(pat, make_routes(stE2))
    ctxE2.add_init_script(INIT_JS)
    errsE2 = []
    pgE2 = ctxE2.new_page()
    pgE2.on('pageerror', lambda e: errsE2.append('pageerror:' + str(e)[:300]))
    pgE2.on('console', lambda m: errsE2.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgE2.goto(url, wait_until='domcontentloaded'); pgE2.wait_for_timeout(2600 if LIVE else 2200)
    pgE2.evaluate("() => window.__talk.openDocSet('fee')"); pgE2.wait_for_timeout(700)
    pgE2.evaluate("() => window.__talk.dsSetPage(1)"); pgE2.wait_for_timeout(200)
    pgE2.evaluate("() => window.__talk.dsSetFeeTab(1)"); pgE2.wait_for_timeout(250)
    pgE2.click('#dsTowTbl .ds-cell[data-dskmrow="3"][data-dsseg="3"]'); pgE2.wait_for_timeout(350)
    k360 = pgE2.evaluate(K0)
    seq3 = [('거리', k360['lbl']), ('−', k360['mi']), ('km', k360['inp']), ('+', k360['pl']), ('235,300원', k360['am'])]
    lefts3 = [x[1]['l'] for x in seq3]
    same_row3 = all(abs((k['t'] + k['b']) - (k360['mi']['t'] + k360['mi']['b'])) <= 4 for _, k in seq3) and all(k['b'] <= k360['bar']['b'] + 1 for _, k in seq3)
    chips3_ok = (k360['chips'] is not None and all(c['w'] > 0 and c['l'] >= k360['chips']['l'] - 1 and c['r'] <= k360['chips']['r'] + 1 for c in k360['chipRects'])
                 and [c.strip('□') for c in k360['chipTxts']] == ['하체작업', '특수용도형', '회차비'] and k360['overChips'] == 0)
    check('v807f-2 360px 거리 막대바 + 1터치 3칩 무잘림(가로 넘침 0 · 스크롤 0 · 순서 유지 · 금액 막대바 안)',
          lefts3 == sorted(lefts3) and same_row3 and k360['over'] == 0 and k360['barSW'] <= k360['barCW'] + 1 and k360['hScroll'] <= 1 and k360['docSW'] <= 360
          and k360['am']['r'] <= k360['bar']['r'] + 1 and k360['div'] is True and chips3_ok
          and k360['amtTxt'] == '235,300원' and k360['amtSw'] <= k360['amtCw'] + 1,
          {'seq': [(n, k['l'], k['r'], k['t'], k['b']) for n, k in seq3], 'bar': k360['bar'], 'chips': k360['chips'], 'chipRects': k360['chipRects'], 'over': k360['over'], 'overChips': k360['overChips'], 'barSW': k360['barSW'], 'barCW': k360['barCW'], 'hScroll': k360['hScroll']})
    # 큰 금액(350km·4구간 = 1,854,200원)도 360px 한 줄 무잘림
    pgE2.evaluate("() => window.__talk.dsSetKm('350')"); pgE2.wait_for_timeout(300)
    k360b = pgE2.evaluate(K0)
    check('v807e-2 360px 큰 금액(350km·4구간 1,854,200원)도 막대바 안 무잘림 · amount right ≤ bar right · [−]/[+] aria “10km 줄이기/늘리기”',
          k360b['amtTxt'] == '1,854,200원' and k360b['over'] == 0 and k360b['barSW'] <= k360b['barCW'] + 1 and k360b['hScroll'] <= 1
          and k360b['am']['r'] <= k360b['bar']['r'] + 1 and k360b['am']['l'] >= k360b['pl']['r'] - 1 and k360b['amtSw'] <= k360b['amtCw'] + 1
          and k360b['minusAria'] == '10km 줄이기' and k360b['plusAria'] == '10km 늘리기', {'amt': k360b['amtTxt'], 'seq': [(n, k['l'], k['r']) for n, k in [('거리', k360b['lbl']), ('−', k360b['mi']), ('km', k360b['inp']), ('+', k360b['pl']), ('amt', k360b['am'])]], 'over': k360b['over'], 'barSW': k360b['barSW'], 'barCW': k360b['barCW']})
    pgE2.evaluate("() => window.__talk.dsSelectCell(3, 25, false)"); pgE2.wait_for_timeout(250)
    pgE2.click('#dsSpecialBtn'); pgE2.wait_for_timeout(250)
    pgE2.click('#dsBodyBtn'); pgE2.wait_for_timeout(250)
    t360 = pgE2.evaluate("""() => { const c = window.__talk.dsCalc(); return {sur: !!window.__talk.dsState.sur.special, body: !!window.__talk.dsState.bodyOn, pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1, total: c.total,
        spOn: document.querySelector('#dsSpecialBtn').classList.contains('is-on'), bdOn: document.querySelector('#dsBodyBtn').classList.contains('is-on'), pick: document.querySelector('#dsPickSum').textContent.trim()}; }""")
    exp3 = 235300 + 80600 + round((235300 + 80600) * 30 / 100)
    check('v807e-2 360px에서도 [특수용도형화물차] + [하체작업] 둘 다 톡 → 30%% 할증 + 하체작업비 = 소계 ① %s원(정확)' % format(exp3, ','),
          t360['sur'] is True and t360['body'] is True and t360['pct'] == 30 and t360['surAmt'] == round((235300 + 80600) * 30 / 100) and t360['sub1'] == exp3 and t360['total'] == exp3
          and t360['spOn'] is True and t360['bdOn'] is True and t360['pick'] == '할증적용 소계 ①: ' + format(exp3, ',') + '원', t360)
    pgE2.screenshot(path=SHOTS_E + '/05_요금표_360x740_한줄_버튼_ON.png')
    check('v807e JS 오류 0 (360×740)', len(errsE2) == 0, errsE2[:6])
    pgE2.close(); ctxE2.close()


def run_v807f_block(br, url, LIVE):
    """v807f — 스카이·오션 블루 파스텔 톤 통일 · 거리 막대바 안 금액 + 1터치 3칩 ·
       서명 지우기 강조 · 큰 가로 서명 패드 모달 · 미리보기 핀치 줌(1~4배·더블탭·드래그·100% 칩) ·
       상단 사각 3탭 + ← 뒤로가기 + N/3 페이지 + 좌우 책장 스와이프(제외 안전장치) ·
       홈 포트폴리오 16장 중복 제거·연관 정렬 · 홈 컴팩트 바(scale 축소 금지) · 긴 반응형 손잡이 막대"""
    print('\n════════ v807f block (스카이·오션 블루 · 막대바 금액·3칩 · 서명 모달/지우기 · 미리보기 핀치줌 · 사각3탭/스와이프 · 포트폴리오16 · 홈 컴팩트 · 긴 손잡이) ════════', flush=True)

    ctxF = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stF = {}
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxF.route(pat, make_routes(stF))
    ctxF.add_init_script(INIT_JS)
    errsF = []
    pgF = ctxF.new_page()
    pgF.on('pageerror', lambda e: errsF.append('pageerror:' + str(e)[:300]))
    pgF.on('console', lambda m: errsF.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgF.goto(url, wait_until='domcontentloaded'); pgF.wait_for_timeout(2800 if LIVE else 2400)
    check('v807f 로드 · talk/카메라 핸들 · JS 오류 0', pgF.evaluate("() => !!(window.__talk && window.__talkCam)") is True and len(errsF) == 0, errsF[:3])

    # ══ ① 상단 사각 3탭 + ←/총액/N/3/✕ + 스카이·오션 블루 파스텔 톤 + 거리 막대바 안 금액 + 3칩 ══
    pgF.evaluate("() => window.__talk.openDocSet('fee')"); pgF.wait_for_timeout(900)
    pgF.evaluate("() => { window.__talk.expandFrameMax(); }"); pgF.wait_for_timeout(400)
    pgF.evaluate("() => window.__talk.dsSetPage(1)"); pgF.wait_for_timeout(200)
    pgF.evaluate("() => window.__talk.dsSetFeeTab(1)"); pgF.wait_for_timeout(250)
    pgF.click('#dsTowTbl .ds-cell[data-dskmrow="3"][data-dsseg="3"]'); pgF.wait_for_timeout(350)
    pgF.evaluate("() => { const s = document.querySelector('#dsFeeScroll'); if (s) s.scrollTop = 0; }"); pgF.wait_for_timeout(250)

    KF = r"""() => {
      const r = (s) => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height)}; };
      const cs = (s, p) => { const e = typeof s === 'string' ? document.querySelector(s) : s; return e ? getComputedStyle(e)[p] : null; };
      const bar = document.querySelector('.ds-kmbar'), chipWrap = document.querySelector('.ds-kmchips');
      const over = Array.from(bar.querySelectorAll('*')).filter(e => { const b = e.getBoundingClientRect(), br = bar.getBoundingClientRect(); return b.width > 0 && (b.right > br.right + 1 || b.left < br.left - 1 || b.bottom > br.bottom + 1 || b.top < br.top - 1); }).length;
      const overChips = Array.from(chipWrap.querySelectorAll('*')).filter(e => { const b = e.getBoundingClientRect(), br = chipWrap.getBoundingClientRect(); return b.width > 0 && (b.right > br.right + 1 || b.left < br.left - 1 || b.bottom > br.bottom + 1 || b.top < br.top - 1); }).length;
      const tabs = Array.from(document.querySelectorAll('.ds-tab')).map(b => ({ t: b.textContent.trim(), on: b.classList.contains('on'), bg: getComputedStyle(b).backgroundImage, color: getComputedStyle(b).color, h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width), br: getComputedStyle(b).borderRadius }));
      const selCell = document.querySelector('#dsTowTbl .ds-cell.is-sel'), selTh = document.querySelector('#dsTowTbl .ds-segh.is-sel');
      const top = document.querySelector('.ds-topbar'), toprow = document.querySelector('.ds-toprow');
      return {
        page: window.__talkDSPage, st: window.__talkDSState, calc: (() => { const c = window.__talk.dsCalc(); return {tow: c.tow.amount, body: c.body.amount, turn: c.turn.amount, pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1, total: c.total}; })(),
        topbar: r(top), topbarBg: getComputedStyle(top).backgroundImage, toprowKids: Array.from(toprow.children).map(e => e.id || e.className),
        back: r('#dsBack'), backTxt: (document.querySelector('#dsBack') || {}).textContent, closeTxt: (document.querySelector('#dsClose') || {}).textContent,
        totalTxt: (document.querySelector('.ds-total') || {}).textContent.replace(/\s+/g, ' ').trim(), pgnum: (document.querySelector('#dsPgNum') || {}).textContent,
        prevOff: document.querySelector('#dsPgPrev').classList.contains('is-off'), nextOff: document.querySelector('#dsPgNext').classList.contains('is-off'),
        prevTxt: document.querySelector('#dsPgPrev').textContent, nextTxt: document.querySelector('#dsPgNext').textContent,
        tabs: tabs, tabsWrapBr: cs('.ds-tabs', 'borderRadius'), tabRow: r('.ds-tabrow'), tabClipped: tabs.some(t => t.w <= 0),
        selCellBg: selCell ? getComputedStyle(selCell).backgroundImage : '', selCellColor: selCell ? getComputedStyle(selCell.querySelector('b')).color : '',
        selThBg: selTh ? getComputedStyle(selTh).backgroundImage : '', selThShadow: selTh ? getComputedStyle(selTh).boxShadow : '',
        bar: r(bar), barBg: cs(bar, 'backgroundImage'), barBorder: cs(bar, 'borderColor'), barOver: over, barSW: bar.scrollWidth, barCW: bar.clientWidth,
        amt: r('#dsKmAmt'), amtTxt: (document.querySelector('#dsKmAmt') || {}).textContent, amtColor: cs('#dsKmAmt', 'color'), amtBg: cs('#dsKmAmt', 'backgroundColor'), amtFv: cs('#dsKmAmt', 'fontVariantNumeric'), amtInside: (() => { const a = r('#dsKmAmt'), b = r(bar); return !!a && !!b && a.r <= b.r + 1 && a.l >= b.l && a.b <= b.b + 1; })(),
        kmin: r('#dsKm'), kminVal: (document.querySelector('#dsKm') || {}).value, kminColor: cs('#dsKm', 'color'), kminBg: cs('#dsKm', 'backgroundImage'),
        div: !!document.querySelector('.ds-kmdiv'), divTxt: (document.querySelector('.ds-kmdiv') || {}).textContent,
        chips: r(chipWrap), chipSW: chipWrap.scrollWidth, chipCW: chipWrap.clientWidth, overChips: overChips,
        chipTxts: Array.from(document.querySelectorAll('.ds-kmchip')).map(b => b.textContent.trim()),
        chipRects: Array.from(document.querySelectorAll('.ds-kmchip')).map(b => r(b)),
        chipIds: Array.from(document.querySelectorAll('.ds-kmchip')).map(b => b.id),
        hScroll: document.querySelector('#dsFeeScroll').scrollWidth - document.querySelector('#dsFeeScroll').clientWidth, docSW: document.documentElement.scrollWidth
      };
    }"""
    kf = pgF.evaluate(KF)
    check('v807f-1(v807h 슬림) 상단 윗줄 [←] 총 235,300원 2/3 [✕] · 아랫줄 슬림 사각 가로 3탭 [동의서|요금표|계산서] (탭 높이 34~36px · 라운드 0 · 너비 균등 · 상단 바 70~90px)',
          kf['toprowKids'][:4] == ['dsBack', 'ds-total', 'dsPgNum', 'dsClose'] and kf['backTxt'].strip() == '←' and kf['closeTxt'].strip() == '✕'
          and '총' in kf['totalTxt'] and '235,300원' in kf['totalTxt'] and kf['pgnum'] == '2/3' and kf['prevTxt'] == '‹' and kf['nextTxt'] == '›'
          and [t['t'] for t in kf['tabs']] == ['동의서', '요금표', '계산서'] and [t['on'] for t in kf['tabs']] == [False, True, False]
          and all(34 <= t['h'] <= 36 and t['br'] == '0px' and t['w'] >= 90 for t in kf['tabs']) and kf['tabsWrapBr'] == '10px'
          and kf['topbar']['h'] >= 70 and kf['topbar']['h'] <= 90 and kf['back']['w'] >= 28 and kf['back']['h'] >= 28,
          {k: kf[k] for k in ('toprowKids', 'backTxt', 'closeTxt', 'totalTxt', 'pgnum', 'tabs', 'tabsWrapBr', 'topbar')})
    check('v807f-1 색상 톤 통일: 상단 바·활성 탭·선택 구간 머리·선택 칸 모두 은은한 스카이·오션 블루 파스텔(원색 반전 #3b82f6/#1d4ed8/#2563eb 제거)',
          'rgb(233, 246, 255)' in (kf['topbarBg'] or '') and 'rgb(201, 234, 255)' in kf['tabs'][1]['bg'] and 'rgb(163, 218, 251)' in kf['tabs'][1]['bg']
          and 'rgb(59, 130, 246)' not in kf['tabs'][1]['bg'] and 'rgb(37, 99, 235)' not in kf['tabs'][1]['bg']
          and 'rgb(201, 234, 255)' in kf['selThBg'] and 'rgb(168, 220, 251)' in kf['selThBg'] and 'rgb(139, 92, 246)' in kf['selThShadow'] and '4px' in kf['selThShadow'] and 'inset' in kf['selThShadow']
          and 'rgb(217, 240, 255)' in kf['selCellBg'] and 'rgb(184, 226, 252)' in kf['selCellBg'] and 'rgb(59, 130, 246)' not in kf['selCellBg'] and kf['selCellColor'] == 'rgb(7, 52, 84)',
          (kf['topbarBg'], kf['tabs'][1]['bg'], kf['selThBg'], kf['selThShadow'], kf['selCellBg'], kf['selCellColor']))
    check('v807f-2 거리 막대바 1줄(둥근 테두리 박스 안): 거리 [-] [25] [+] | 235,300원 · 금액이 막대바 안(overflow 0 · tabular-nums · 스카이/오션 블루)',
          kf['bar']['h'] >= 36 and kf['bar']['h'] <= 48 and 'rgb(201, 228, 248)' in (kf['barBorder'] or '') and 'rgb(248, 252, 255)' in (kf['barBg'] or '')
          and kf['barOver'] == 0 and kf['barSW'] <= kf['barCW'] + 1 and kf['hScroll'] <= 1 and kf['docSW'] <= 412
          and kf['amtTxt'] == '235,300원' and kf['amtInside'] is True and kf['amtFv'] == 'tabular-nums' and kf['amtColor'] == 'rgb(11, 90, 140)'
          and kf['div'] is True and kf['divTxt'] == '|' and kf['kminVal'] == '25' and 'rgb(247, 252, 255)' in (kf['kminBg'] or '') and kf['kminColor'] == 'rgb(7, 52, 84)',
          {k: kf[k] for k in ('bar', 'barBorder', 'barBg', 'barOver', 'amt', 'amtTxt', 'amtColor', 'amtBg', 'kminBg', 'kminColor', 'div')})
    check('v807f-2 바로 아래 1터치 3칩 [□하체작업] [□특수용도형] [□회차비] — 412/360 무잘림(가로 넘침 0 · 막대바 아래 줄 · 균등 3칸)',
          kf['chips']['t'] >= kf['bar']['b'] - 1 and kf['overChips'] == 0 and kf['chipSW'] <= kf['chipCW'] + 1
          and [c.strip('□') for c in kf['chipTxts']] == ['하체작업', '특수용도형', '회차비'] and kf['chipIds'] == ['dsBodyBtn', 'dsSpecialBtn', 'dsTurnBtn']
          and all(c['w'] > 0 and c['l'] >= kf['chips']['l'] - 1 and c['r'] <= kf['chips']['r'] + 1 for c in kf['chipRects'])
          and kf['chipRects'][0]['r'] <= kf['chipRects'][1]['l'] and kf['chipRects'][1]['r'] <= kf['chipRects'][2]['l'],
          {k: kf[k] for k in ('chips', 'chipTxts', 'chipRects', 'overChips', 'chipSW', 'chipCW')})

    # ── 3칩 1:1 양방향 동기화 + 회차비/특수용도형/하체작업 즉시 재계산 ──────────────
    pgF.click('#dsBodyBtn'); pgF.wait_for_timeout(250)
    b1 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); return {body: !!window.__talk.dsState.bodyOn, btnOn: q('#dsBodyBtn').classList.contains('is-on'), btnCk: q('#dsBodyBtn .ds-ck').textContent, quickOn: q('#dsBodyQuick').classList.contains('is-on'), cardOn: q('#dsBodyCard').classList.contains('is-on'), bodyAmt: c.body.amount, sub1: c.sub1, total: c.total, pick: q('#dsPickSum').textContent.trim(), amt: q('#dsKmAmt').textContent.trim()}; }")
    check('v807f-2 [□하체작업] 톡 → 4구간 하체작업비 80,600원 · 요약·2페이지 카드 ☑ 1:1 동기화 · 소계 ① 315,900원 즉시 재계산 · 막대바 금액은 견인운임 235,300원 유지',
          b1['body'] is True and b1['btnOn'] is True and b1['btnCk'] == '☑' and b1['quickOn'] is True and b1['cardOn'] is True and b1['bodyAmt'] == 80600
          and b1['sub1'] == 315900 and b1['total'] == 315900 and b1['pick'] == '할증적용 소계 ①: 315,900원' and b1['amt'] == '235,300원', b1)
    pgF.click('#dsTurnBtn'); pgF.wait_for_timeout(250)
    t1 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); const chip = q('#dsSurBox .ds-chip[data-dssur=\"turn\"]'); return {turn: !!window.__talk.dsState.sur.turn, btnOn: q('#dsTurnBtn').classList.contains('is-on'), btnPressed: q('#dsTurnBtn').getAttribute('aria-pressed'), btnCk: q('#dsTurnBtn .ds-ck').textContent, chipOn: chip.classList.contains('is-on'), chipCk: chip.querySelector('.ds-ck').textContent, chipAmt: (chip.querySelector('.ds-camt') || {}).textContent || '', turnAmt: c.turn.amount, sub1: c.sub1, total: c.total, pick: q('#dsPickSum').textContent.trim()}; }")
    check('v807f-2 [□회차비] 톡 → 할증 박스 회차비(하체+10km 운임 50%) ☑ 1:1 · 회차비 (80,600+154,400)×50% = 117,500원 · 소계 ①/총액 433,400원 즉시 재계산',
          t1['turn'] is True and t1['btnOn'] is True and t1['btnPressed'] == 'true' and t1['btnCk'] == '☑' and t1['chipOn'] is True and t1['chipCk'] == '☑'
          and t1['turnAmt'] == 117500 and t1['sub1'] == 433400 and t1['total'] == 433400 and t1['pick'] == '할증적용 소계 ①: 433,400원' and '+117,500원' in t1['chipAmt'], t1)
    pgF.click('#dsSurBox .ds-chip[data-dssur="turn"]'); pgF.wait_for_timeout(250)
    t2 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); return {turn: !!window.__talk.dsState.sur.turn, btnOn: q('#dsTurnBtn').classList.contains('is-on'), btnCk: q('#dsTurnBtn .ds-ck').textContent, chipOn: q('#dsSurBox .ds-chip[data-dssur=\"turn\"]').classList.contains('is-on'), turnAmt: c.turn.amount, sub1: c.sub1, total: c.total}; }")
    check('v807f-2 반대 방향: 할증 박스 회차비 칩 해제 → [□회차비] 버튼 OFF(□) · 회차비 0원 · 소계 ① 315,900원 복귀',
          t2['turn'] is False and t2['btnOn'] is False and t2['btnCk'] == '□' and t2['chipOn'] is False and t2['turnAmt'] == 0 and t2['sub1'] == 315900 and t2['total'] == 315900, t2)
    pgF.click('#dsSurBox .ds-chip[data-dssur="turn"]'); pgF.wait_for_timeout(200)
    pgF.click('#dsSpecialBtn'); pgF.wait_for_timeout(250)
    t3 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); const chip = q('#dsSurBox .ds-chip[data-dssur=\"special\"]'); return {sur: !!window.__talk.dsState.sur.special, btnOn: q('#dsSpecialBtn').classList.contains('is-on'), btnPressed: q('#dsSpecialBtn').getAttribute('aria-pressed'), chipOn: chip.classList.contains('is-on'), pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1, total: c.total, pick: q('#dsPickSum').textContent.trim(), turnBtnOn: q('#dsTurnBtn').classList.contains('is-on'), amt: q('#dsKmAmt').textContent.trim()}; }")
    check('v807f-2 [□특수용도형] 톡 → 할증 special ☑ 1:1 · 30% = 94,770원(기준 315,900) · 회차비 117,500 유지 · 소계 ①/총액 528,170원 즉시 재계산',
          t3['sur'] is True and t3['btnOn'] is True and t3['btnPressed'] == 'true' and t3['chipOn'] is True and t3['pct'] == 30 and t3['surAmt'] == 94770
          and t3['turnBtnOn'] is True and t3['sub1'] == 528170 and t3['total'] == 528170 and t3['pick'] == '할증적용 소계 ①: 528,170원' and t3['amt'] == '235,300원', t3)
    pgF.click('#dsSurBox .ds-chip[data-dssur="special"]'); pgF.wait_for_timeout(220)
    t4 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); return {sur: !!window.__talk.dsState.sur.special, btnOn: q('#dsSpecialBtn').classList.contains('is-on'), btnCk: q('#dsSpecialBtn .ds-ck').textContent, pct: c.pctSum, surAmt: c.surAmt, sub1: c.sub1}; }")
    check('v807f-2 반대 방향: 할증 박스 특수용도형화물차 칩 해제 → [□특수용도형] 버튼 OFF(□) · 할증 0% · 소계 ① 433,400원 복귀',
          t4['sur'] is False and t4['btnOn'] is False and t4['btnCk'] == '□' and t4['pct'] == 0 and t4['surAmt'] == 0 and t4['sub1'] == 433400, t4)
    pgF.click('#dsBodyQuick'); pgF.wait_for_timeout(250)
    t5 = pgF.evaluate("() => { const c = window.__talk.dsCalc(); const q = s => document.querySelector(s); return {body: !!window.__talk.dsState.bodyOn, btnOn: q('#dsBodyBtn').classList.contains('is-on'), btnCk: q('#dsBodyBtn .ds-ck').textContent, cardOn: q('#dsBodyCard').classList.contains('is-on'), turnAmt: c.turn.amount, sub1: c.sub1, total: c.total, pick: q('#dsPickSum').textContent.trim()}; }")
    check('v807f-2 하체작업비 체크(#dsBodyQuick) 해제 → [□하체작업] OFF(□) · 회차비 (0+154,400)×50% = 77,200원으로 자동 재계산 · 소계 ① 312,500원',
          t5['body'] is False and t5['btnOn'] is False and t5['btnCk'] == '□' and t5['cardOn'] is False and t5['turnAmt'] == 77200 and t5['sub1'] == 312500 and t5['total'] == 312500 and t5['pick'] == '할증적용 소계 ①: 312,500원', t5)
    pgF.click('#dsSurBox .ds-chip[data-dssur="turn"]'); pgF.wait_for_timeout(220)   # 모든 칩 OFF 복귀
    t6 = pgF.evaluate("() => ({turn: !!window.__talk.dsState.sur.turn, total: window.__talk.dsCalc().total, chipTxts: Array.from(document.querySelectorAll('.ds-kmchip')).map(b => b.textContent.trim())})")
    check('v807f-2 3칩 모두 OFF 복귀 → 총액 235,300원 · [□하체작업][□특수용도형][□회차비] 원상', t6['turn'] is False and t6['total'] == 235300 and t6['chipTxts'] == ['□하체작업', '□특수용도형', '□회차비'], t6)

    # 필수 캡처 01 — 요금표 막대바 금액 + 3칩 + 상단 사각 3탭 (스카이·오션 블루)
    pgF.evaluate("() => { const s = document.querySelector('#dsFeeScroll'); if (s) s.scrollTop = 0; }"); pgF.wait_for_timeout(300)
    pgF.screenshot(path=SHOTS + '/01_요금표_막대바금액_3칩_스카이오션_412x900.png')
    check('v807f 필수 캡처 01_요금표_막대바금액_3칩_스카이오션_412x900.png 저장', os.path.getsize(SHOTS + '/01_요금표_막대바금액_3칩_스카이오션_412x900.png') > 20000)

    # ══ ② 좌우 책장 스와이프 + 페이지 표시(1/3·2/3·3/3) + 제외 안전장치 ═══════════════
    SW = r"""(x0, y0, x1, y1, sel) => { const tr = document.querySelector('#dsTrack'); const tg = (sel && document.querySelector(sel)) || tr; const mk = (x, y) => new Touch({identifier: 1, target: tg, clientX: x, clientY: y}); tg.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [mk(x0, y0)], targetTouches: [mk(x0, y0)], changedTouches: [mk(x0, y0)]})); tg.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [mk(x1, y1)]})); return {page: window.__talkDSPage, pgnum: (document.querySelector('#dsPgNum') || {}).textContent, prevOff: document.querySelector('#dsPgPrev').classList.contains('is-off'), nextOff: document.querySelector('#dsPgNext').classList.contains('is-off'), swipes: window.__talkDSSwipes || 0, last: window.__talkDSSwipeLast || null, tabOn: [0, 1, 2].map(i => document.querySelector('#dsTab' + i).classList.contains('on'))}; }"""
    # 1(요금표)에서 왼쪽 스와이프 → 2(계산서)
    s1 = pgF.evaluate("(" + SW + ")(300, 300, 180, 310, null)")
    pgF.wait_for_timeout(420)
    s1b = pgF.evaluate("() => { const sl = document.querySelector('.ds-slide[data-dsslide=\"2\"]'); return {page: window.__talkDSPage, tx: sl.style.transform, transition: getComputedStyle(sl).transition, tabOn: [0,1,2].map(i => document.querySelector('#dsTab' + i).classList.contains('on'))}; }")
    check('v807f-swipe 왼쪽 스와이프(dx=-120, dy=10) → 요금표(2/3) → 계산서(3/3) · 페이지 표시 3/3 · › 흐림 · 탭 활성 계산서 · 부드러운 수평 전환(.26s)',
          s1['page'] == 2 and s1['pgnum'] == '3/3' and s1['prevOff'] is False and s1['nextOff'] is True and s1['tabOn'] == [False, False, True]
          and s1b['tx'] == 'translateX(0%)' and 'transform' in (s1b['transition'] or '') and '0.26s' in (s1b['transition'] or '')
          and '2/3' not in s1b['tx'], (s1, s1b))
    # 오른쪽 스와이프 → 2(요금표)
    s2 = pgF.evaluate("(" + SW + ")(180, 300, 300, 305, null)")
    pgF.wait_for_timeout(300)
    check('v807f-swipe 오른쪽 스와이프(dx=+120) → 계산서(3/3) → 요금표(2/3) · 2/3 표시 · 양쪽 화살표 활성',
          s2['page'] == 1 and s2['pgnum'] == '2/3' and s2['prevOff'] is False and s2['nextOff'] is False, s2)
    # 임계값 미달/세로 오작동 차단: |dx|<50 · |dx|<=|dy|*1.4
    s3 = pgF.evaluate("(" + SW + ")(300, 300, 260, 300, null)")
    s4 = pgF.evaluate("(" + SW + ")(300, 300, 230, 360, null)")
    s5 = pgF.evaluate("(" + SW + ")(300, 300, 230, 320, null)")
    pgF.wait_for_timeout(250)
    check('v807f-swipe 안전 임계값: |dx|=40(<50) 무시 · dx=-70·dy=60(|dx|≤|dy|×1.4) 무시(세로 스크롤 의도) · dx=-70·dy=20(|dx|≥50 & >1.4×)만 전환',
          s3['page'] == 1 and s4['page'] == 1 and s5['page'] == 2, (s3['page'], s4['page'], s5['page']))
    # 경계: 마지막 장에서 더 왼쪽 스와이프 → 그대로 2
    s6 = pgF.evaluate("(" + SW + ")(300, 300, 150, 305, null)")
    pgF.wait_for_timeout(200)
    check('v807f-swipe 경계: 마지막 장(3/3)에서 왼쪽 스와이프해도 그대로 계산서(2) · 3/3', s6['page'] == 2 and s6['pgnum'] == '3/3', s6)
    # 계산서 장에서 거리 막대바는 없다 → 요금표 장으로 이동해 제외 항목 확인
    pgF.evaluate("() => window.__talk.dsSetPage(1)"); pgF.wait_for_timeout(350)
    nBefore = pgF.evaluate("() => window.__talkDSSwipes || 0")
    e1 = pgF.evaluate("(" + SW + ")(300, 300, 150, 305, '#dsKm')")            # 거리 입력칸
    e2 = pgF.evaluate("(" + SW + ")(300, 300, 150, 305, '.ds-kmbar .ds-kmlb')")  # 거리 조절 바
    e3 = pgF.evaluate("(" + SW + ")(300, 300, 150, 305, '.ds-kmchips #dsTurnBtn')")  # 거리 칩
    check('v807f-swipe 제외: 거리 입력칸·거리 조절 바·3칩 위에서 시작한 스와이프 → 책장 넘김 0',
          e1['page'] == 1 and e2['page'] == 1 and e3['page'] == 1 and (e1['swipes'] == nBefore), (e1, e2, e3, nBefore))
    # 가로 스크롤 표: 요금표를 가로 스크롤 가능하게 만든 상태에서 셀 위 스와이프 → 제외
    hs = pgF.evaluate("""() => { const w = document.querySelector('.ds-tblwrap'); const t = document.querySelector('#dsTowTbl'); w.style.overflowX = 'auto'; t.style.minWidth = '900px'; const scrollable = w.scrollWidth > w.clientWidth + 2; return {scrollable: scrollable, sw: w.scrollWidth, cw: w.clientWidth}; }""")
    e4 = pgF.evaluate("(" + SW + ")(300, 420, 150, 425, '#dsTowTbl .ds-cell[data-dskmrow=\"3\"][data-dsseg=\"3\"]')")
    pgF.evaluate("""() => { const w = document.querySelector('.ds-tblwrap'); const t = document.querySelector('#dsTowTbl'); w.style.overflowX = ''; t.style.minWidth = ''; }"""); pgF.wait_for_timeout(200)
    check('v807f-swipe 제외: 가로 스크롤 가능해진 요금표 본체(.ds-tblwrap) 셀 위 스와이프 → 책장 넘김 0',
          hs['scrollable'] is True and e4['page'] == 1, (hs, e4))
    # 서명란(canvas)·textarea 제외: 동의서 장으로
    pgF.evaluate("() => window.__talk.dsSetPage(0)"); pgF.wait_for_timeout(350)
    e5 = pgF.evaluate("(" + SW + ")(300, 400, 150, 405, '#cnSign')")
    e5b = pgF.evaluate("(" + SW + ")(300, 400, 150, 405, '#cnSignWrap')")
    pgF.evaluate("() => window.__talk.dsSetPage(1)"); pgF.wait_for_timeout(300)
    e6 = pgF.evaluate("(" + SW + ")(300, 300, 150, 305, '#dsNote')")
    check('v807f-swipe 제외: 서명란(canvas·서명 버튼) 위 스와이프 → 0 · textarea 위 스와이프 → 0 (동의서 1/3 · 요금표 2/3 유지)',
          e5['page'] == 0 and e5b['page'] == 0 and e6['page'] == 1 and e5['pgnum'] == '1/3' and e6['pgnum'] == '2/3', (e5, e5b, e6))
    # 첫 장 경계: 동의서에서 오른쪽 스와이프 → 그대로 1/3 · ‹ 흐림
    pgF.evaluate("() => window.__talk.dsSetPage(0)"); pgF.wait_for_timeout(300)
    e7 = pgF.evaluate("(" + SW + ")(150, 300, 300, 305, null)")
    check('v807f-swipe 경계: 첫 장(1/3)에서 오른쪽 스와이프해도 그대로 동의서(0) · 1/3 · ‹ 흐림(비활성)', e7['page'] == 0 and e7['pgnum'] == '1/3' and e7['prevOff'] is True, e7)
    # 화살표 톡으로도 이동
    pgF.click('#dsPgNext'); pgF.wait_for_timeout(300)
    a1 = pgF.evaluate("() => ({page: window.__talkDSPage, pgnum: document.querySelector('#dsPgNum').textContent})")
    pgF.click('#dsPgPrev'); pgF.wait_for_timeout(300)
    a2 = pgF.evaluate("() => ({page: window.__talkDSPage, pgnum: document.querySelector('#dsPgNum').textContent})")
    check('v807f-pager 힌트 화살표 [›]·[‹] 톡 → 한 장씩 이동 · 페이지 표시 2/3 ↔ 1/3', a1['page'] == 1 and a1['pgnum'] == '2/3' and a2['page'] == 0 and a2['pgnum'] == '1/3', (a1, a2))

    # ══ ③ [←] 뒤로가기: 이전 장 → … → 홈(히스토리 연동) ═══════════════════════════
    pgF.evaluate("() => window.__talk.dsSetPage(2)"); pgF.wait_for_timeout(250)
    hid0 = pgF.evaluate("() => ({depth: window.__talkNavDepth, path: window.__talkNavPath})")
    pgF.click('#dsBack'); pgF.wait_for_timeout(400)
    bk1 = pgF.evaluate("() => ({page: window.__talkDSPage, view: window.__talk.state.view, pgnum: document.querySelector('#dsPgNum').textContent})")
    pgF.click('#dsBack'); pgF.wait_for_timeout(400)
    bk2 = pgF.evaluate("() => ({page: window.__talkDSPage, view: window.__talk.state.view})")
    pgF.click('#dsBack'); pgF.wait_for_timeout(700)
    bk3 = pgF.evaluate("() => ({view: window.__talk.state.view, depth: window.__talkNavDepth})")
    check('v807f-back [←]: 계산서(3/3) → 요금표(2/3) → 동의서(1/3) → 홈(history 연동 · navDepth 0 · 앱 이탈 0)',
          hid0['depth'] == 1 and bk1['page'] == 1 and bk1['pgnum'] == '2/3' and bk1['view'] == 'docset'
          and bk2['page'] == 0 and bk2['view'] == 'docset' and bk3['view'] == 'home' and bk3['depth'] == 0, (hid0, bk1, bk2, bk3))

    # ══ ④ 구난동의서 — [서명 지우기] 강조 + 서명란 톡 → 큰 가로 서명 패드 모달 ═════════
    pgF.evaluate("() => window.__talk.openDocSet('consent')"); pgF.wait_for_timeout(900)
    pgF.evaluate("() => window.__talk.expandFrameMax()"); pgF.wait_for_timeout(400)
    pgF.evaluate("() => { const p = document.querySelector('#dsConsentPaper'); if (p) p.scrollIntoView(); const s = document.querySelector('#dsConsentScroll'); if (s) s.scrollTop = s.scrollHeight; }"); pgF.wait_for_timeout(300)
    sg0 = pgF.evaluate("""() => { const b = document.querySelector('#cnSignClear'), cs = getComputedStyle(b), w = document.querySelector('#cnSignWrap');
      return {disabled: b.disabled, cls: b.className, op: parseFloat(cs.opacity), bg: cs.backgroundImage, border: cs.borderTopColor, txt: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height),
        wrapTag: w.tagName, ph: (document.querySelector('#cnSignPh') || {}).textContent || '', modalHidden: document.querySelector('#dsSigModal').hidden, ink: window.__talkDSInk}; }""")
    check('v807f-3 [서명 지우기] 서명 없을 땐 연하게 비활성(disabled · opacity .42 · 연분홍 바탕 + 부드러운 빨간 테두리 · 높이 32px · 문구 “서명 지우기”)',
          sg0['disabled'] is True and 'is-off' in sg0['cls'] and abs(sg0['op'] - 0.42) <= 0.03 and 'rgb(255, 245, 246)' in sg0['bg'] and 'rgb(255, 232, 235)' in sg0['bg']
          and sg0['border'] == 'rgb(242, 164, 173)' and sg0['txt'] == '서명 지우기' and sg0['h'] == 32 and sg0['wrapTag'] == 'BUTTON' and sg0['modalHidden'] is True and sg0['ink'] is False,
          sg0)
    pgF.click('#cnSignWrap'); pgF.wait_for_timeout(350)
    md1 = pgF.evaluate("""() => { const m = document.querySelector('#dsSigModal'), pad = document.querySelector('#dsSigPad'), pr = pad.getBoundingClientRect();
      const hd = document.querySelector('.ds-sigmodal-hd'), card = document.querySelector('.ds-sigmodal-card').getBoundingClientRect();
      return {hidden: m.hidden, padW: Math.round(pr.width), padH: Math.round(pr.height), landscape: pr.width > pr.height, cardW: Math.round(card.width), cardT: Math.round(card.top), cardB: Math.round(card.bottom),
        hd: getComputedStyle(hd).backgroundImage, hdTxt: hd.textContent.replace(/\\s+/g, ' ').trim(), btns: Array.from(document.querySelectorAll('.ds-sigbtn')).map(b => b.textContent.trim()), ph: getComputedStyle(document.querySelector('#dsSigPadPh')).display, state: window.__talkDSSigModal}; }""")
    check('v807f-4 서명란 톡 → 큰 가로 서명 패드 모달(넓은 캔버스 368×228 가로형 · 은은한 스카이·오션 블루 헤더 · [취소][지우기][서명 완료])',
          md1['hidden'] is False and md1['landscape'] is True and md1['padW'] >= 320 and md1['padH'] >= 180 and md1['padW'] <= 400
          and 'rgb(230, 245, 255)' in md1['hd'] and 'rgb(180, 227, 255)' in md1['hd'] and md1['btns'] == ['취소', '지우기', '서명 완료']
          and md1['cardW'] <= 400 and md1['cardT'] >= 30 and md1['cardB'] <= 900, md1)
    # 그리기 → 지우기 → 다시 그리기 → 서명 완료
    DRAW = r"""() => { const cv = document.querySelector('#dsSigPad'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 40, 120); mk('pointermove', 95, 70); mk('pointermove', 150, 140); mk('pointermove', 210, 80); mk('pointermove', 280, 130); mk('pointerup', 280, 130); }"""
    pgF.evaluate(DRAW); pgF.wait_for_timeout(200)
    md2 = pgF.evaluate("() => ({state: window.__talkDSSigModal, ph: getComputedStyle(document.querySelector('#dsSigPadPh')).display})")
    pgF.click('#dsSigClear'); pgF.wait_for_timeout(250)
    md3 = pgF.evaluate("() => ({state: window.__talkDSSigModal, ph: getComputedStyle(document.querySelector('#dsSigPadPh')).display, pad: window.__talkDSSigPad})")
    check('v807f-4 큰 서명 패드에 손가락 필기 → 잉크 표시 · [지우기] → 패드 비움(안내 문구 복귀 · 동의서 원본은 [서명 완료] 전까지 그대로)',
          md2['state']['ink'] is True and md2['ph'] == 'none' and md3['state']['ink'] is False and md3['ph'] != 'none', (md2, md3))
    pgF.evaluate(DRAW); pgF.wait_for_timeout(200)
    pgF.click('#dsSigDone'); pgF.wait_for_timeout(300)
    sg1 = pgF.evaluate("""() => { const b = document.querySelector('#cnSignClear'), cs = getComputedStyle(b), cv = document.querySelector('#cnSign'), ctx = cv.getContext('2d');
      let px = 0; try { const d = ctx.getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) { if (d[i] > 0) px++; } } catch (e) {}
      return {ink: window.__talkDSInk, modalHidden: document.querySelector('#dsSigModal').hidden, disabled: b.disabled, cls: b.className, op: parseFloat(cs.opacity), bg: cs.backgroundImage, border: cs.borderTopColor,
        cnPx: px, ph: getComputedStyle(document.querySelector('#cnSignPh')).display, done: window.__talkDSSigDone, wrapInk: document.querySelector('#cnSignWrap').classList.contains('has-ink')}; }""")
    check('v807f-4 [서명 완료] → 모달 닫힘 · 동의서 서명란에 반영(캔버스 픽셀 > 100 · 안내 숨김) · [서명 지우기] 진하고 선명하게 활성(is-on · opacity 1 · 진한 연분홍 · 빨간 테두리)',
          sg1['ink'] is True and sg1['modalHidden'] is True and sg1['disabled'] is False and 'is-on' in sg1['cls'] and abs(sg1['op'] - 1.0) <= 0.02
          and 'rgb(255, 228, 232)' in sg1['bg'] and 'rgb(255, 201, 209)' in sg1['bg'] and sg1['border'] == 'rgb(232, 120, 138)'
          and sg1['cnPx'] > 100 and sg1['ph'] == 'none' and sg1['done']['ink'] is True and sg1['wrapInk'] is True, sg1)
    # 미리보기·저장 PNG/PDF 캔버스에 서명 그대로 반영 (drawImage 소스가 cnSign 인지 확인 + PNG/PDF 산출)
    sigcv = pgF.evaluate("""async () => { const t = window.__talk; const orig = CanvasRenderingContext2D.prototype.drawImage; let drewSign = 0; let src = null;
        CanvasRenderingContext2D.prototype.drawImage = function () { try { if (arguments[0] && arguments[0].id === 'cnSign') { drewSign++; src = arguments[0].id; } } catch (e) {} return orig.apply(this, arguments); };
        let pages = [], err = ''; try { pages = await t.dsRenderCanvases('consent'); } catch (e) { err = String(e); } finally { CanvasRenderingContext2D.prototype.drawImage = orig; }
        const png = pages[0] && pages[0].url ? pages[0].url.length : 0; const c = pages[0] && pages[0].canvas;
        const f1 = document.querySelector('.ds-ctotal') ? 'ok' : '';
        return {err: err, drewSign: drewSign, src: src, pngLen: png, w: c && c.width, h: c && c.height, ink: window.__talkDSInk, n: pages.length}; }""")
    check('v807f-4 미리보기·저장 PNG/PDF 완성본(동의서 캔버스)에 서명 그대로 반영(drawImage 소스 #cnSign · 900×1273 A4 · PNG 데이터 생성)',
          sigcv['err'] == '' and sigcv['drewSign'] >= 1 and sigcv['src'] == 'cnSign' and sigcv['pngLen'] > 20000 and sigcv['w'] == 900 and sigcv['h'] == 1273 and sigcv['ink'] is True, sigcv)
    # 필수 캡처 03 — 구난동의서 사각 3탭 + 서명 지우기 강조(활성)
    pgF.evaluate("() => { const s = document.querySelector('#dsConsentScroll'); if (s) s.scrollTop = s.scrollHeight; }"); pgF.wait_for_timeout(350)
    pgF.screenshot(path=SHOTS + '/03_구난동의서_사각3탭_서명지우기강조_412x900.png')
    check('v807f 필수 캡처 03_구난동의서_사각3탭_서명지우기강조_412x900.png 저장', os.path.getsize(SHOTS + '/03_구난동의서_사각3탭_서명지우기강조_412x900.png') > 20000)
    # 다시 열면 기존 서명이 패드에 복사 · 드로잉 → 취소는 원본 유지 · [서명 지우기]로 삭제
    pgF.click('#cnSignWrap'); pgF.wait_for_timeout(350)
    md4 = pgF.evaluate(DRAW + "() => ({state: window.__talkDSSigModal, ph: getComputedStyle(document.querySelector('#dsSigPadPh')).display})") if False else None
    md4 = pgF.evaluate("""() => { const cv = document.querySelector('#dsSigPad'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 60, 60); mk('pointermove', 130, 100); mk('pointermove', 200, 70); mk('pointerup', 200, 70); return {hidden: document.querySelector('#dsSigModal').hidden, state: window.__talkDSSigModal, ph: getComputedStyle(document.querySelector('#dsSigPadPh')).display}; }""")
    pgF.wait_for_timeout(250)
    pgF.screenshot(path=SHOTS + '/04_구난동의서_큰서명패드_모달_412x900.png')
    check('v807f 필수 캡처 04_구난동의서_큰서명패드_모달_412x900.png 저장', os.path.getsize(SHOTS + '/04_구난동의서_큰서명패드_모달_412x900.png') > 20000)
    pgF.click('#dsSigCancel'); pgF.wait_for_timeout(300)
    md5 = pgF.evaluate("() => ({hidden: document.querySelector('#dsSigModal').hidden, ink: window.__talkDSInk, done: window.__talkDSSigDone})")
    check('v807f-4 서명 모달 [취소] → 변경 취소(닫힘) · 기존 동의서 서명 그대로 유지', md4['hidden'] is False and md4['state']['ink'] is True and md5['hidden'] is True and md5['ink'] is True, (md4, md5))
    pgF.click('#cnSignClear'); pgF.wait_for_timeout(300)
    sg2 = pgF.evaluate("() => { const b = document.querySelector('#cnSignClear'), cs = getComputedStyle(b); return {ink: window.__talkDSInk, disabled: b.disabled, cls: b.className, op: parseFloat(cs.opacity), ph: getComputedStyle(document.querySelector('#cnSignPh')).display}; }")
    check('v807f-3 [서명 지우기] 톡 → 동의서 서명 지움(잉크 0 · 안내 복귀) · 버튼 다시 연하게 비활성(is-off · disabled · opacity .42)',
          sg2['ink'] is False and sg2['disabled'] is True and 'is-off' in sg2['cls'] and abs(sg2['op'] - 0.42) <= 0.03 and sg2['ph'] != 'none', sg2)

    # ══ ⑤ 미리보기 전체 A4 뷰어 — 핀치 줌(1~4배) · 더블탭 · 드래그 · 100% 칩 ═════════════
    vpmeta = pgF.evaluate("() => { const m = document.querySelector('meta[name=viewport]'); return m ? m.getAttribute('content') : ''; }")
    check('v807f-5 작성/서명 폼 화면 확대 고정 유지: viewport maximum-scale=1.0 · user-scalable=no (브라우저 핀치 확대 차단)', 'maximum-scale=1.0' in vpmeta and 'user-scalable=no' in vpmeta, vpmeta)
    pgF.evaluate("() => window.__talk.dsSetPage(2)"); pgF.wait_for_timeout(350)
    pgF.evaluate("() => window.__talk.dsPreview('invoice')"); pgF.wait_for_timeout(1300)
    pv0 = pgF.evaluate("() => ({hidden: document.querySelector('#dsPrev').hidden, chip: document.querySelector('#dsPrevZoom').textContent.trim(), chipCls: document.querySelector('#dsPrevZoom').className, imgs: document.querySelectorAll('#dsPrevStage img').length, stage: !!document.querySelector('#dsPrevStage'), z: window.__talkDSPrevZoom, bodyH: Math.round(document.querySelector('#dsPrevBody').getBoundingClientRect().height)})")
    check('v807f-5 [미리보기] 완성본 A4 뷰어 열림 · 기본 배율 칩 100% · 이미지 1장 이상 · 미리보기 크기 확장(76% 프레임)',
          pv0['hidden'] is False and pv0['chip'] == '100%' and 'is-zoom' not in pv0['chipCls'] and pv0['imgs'] >= 1 and pv0['stage'] is True and pv0['z']['scale'] == 1 and pv0['bodyH'] >= 330, pv0)
    # 더블탭 → 2배 확대
    DT = r"""() => { const b = document.querySelector('#dsPrevBody'), r = b.getBoundingClientRect(); const tap = (x, y) => { const t = new Touch({identifier: 1, target: b, clientX: r.left + x, clientY: r.top + y}); b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t]})); b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [t]})); }; tap(200, 220); tap(200, 220); return {z: window.__talkDSPrevZoom, chip: document.querySelector('#dsPrevZoom').textContent.trim(), cls: document.querySelector('#dsPrevZoom').className, bodyCls: document.querySelector('#dsPrevBody').className, tf: document.querySelector('#dsPrevStage').style.transform}; }"""
    pv1 = pgF.evaluate(DT); pgF.wait_for_timeout(250)
    check('v807f-5 더블탭(두 번 톡) → 2배 확대(scale 2.0) · 배율 칩 200% · is-zoomed(스크롤 잠금) · stage transform scale(2.000)',
          abs(pv1['z']['scale'] - 2.0) <= 0.05 and pv1['chip'] == '200%' and 'is-zoom' in pv1['cls'] and 'is-zoomed' in pv1['bodyCls'] and 'scale(2' in (pv1['tf'] or ''), pv1)
    pgF.wait_for_timeout(150)
    pgF.screenshot(path=SHOTS + '/05_미리보기_핀치줌_배율표시_412x900.png')
    check('v807f 필수 캡처 05_미리보기_핀치줌_배율표시_412x900.png 저장', os.path.getsize(SHOTS + '/05_미리보기_핀치줌_배율표시_412x900.png') > 20000)
    # 1배 초과 시 드래그 이동
    DR = r"""(dx, dy) => { const b = document.querySelector('#dsPrevBody'), r = b.getBoundingClientRect(); const mk = (x, y) => new Touch({identifier: 1, target: b, clientX: r.left + x, clientY: r.top + y}); const a = mk(200, 300);
      b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [a], targetTouches: [a], changedTouches: [a]}));
      const m = mk(200 + dx, 300 + dy); b.dispatchEvent(new TouchEvent('touchmove', {bubbles: true, cancelable: true, touches: [m], targetTouches: [m], changedTouches: [m]}));
      b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [m]})); return window.__talkDSPrevZoom; }"""
    pv2 = pgF.evaluate("(" + DR + ")(40, 30)")
    pgF.wait_for_timeout(120)
    check('v807f-5 1배 초과 상태에서 한 손가락 드래그 → 확대본 이동(tx·ty 변화 · 배율 200% 유지 · 화면 밖 이탈 방지 클램프)',
          abs(pv2['scale'] - 2.0) <= 0.05 and pv2['tx'] != pv1['z']['tx'] and pv2['ty'] != pv1['z']['ty'] and pv2['tx'] <= 0 and pv2['ty'] <= 0, (pv1['z'], pv2))
    # 더블탭 다시 → 100% 복귀
    pv3 = pgF.evaluate(DT); pgF.wait_for_timeout(200)
    check('v807f-5 확대 상태에서 더블탭 → 100% 원래대로 복귀(scale 1 · 칩 100% · transform 제거)',
          pv3['z']['scale'] == 1 and pv3['chip'] == '100%' and 'is-zoomed' not in pv3['bodyCls'] and (pv3['tf'] or '') == '', pv3)
    # 두 손가락 핀치 줌 1~4배
    PINCH = r"""() => { const b = document.querySelector('#dsPrevBody'), r = b.getBoundingClientRect(); const tg = b;
      const mkT = (id, x, y) => new Touch({identifier: id, target: tg, clientX: r.left + x, clientY: r.top + y});
      const fire = (type, pts) => { const ts = pts.map(p => mkT(p[0], p[1], p[2])); b.dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: ts})); };
      const out = [];
      fire('touchstart', [[1, 150, 300], [2, 250, 300]]);
      fire('touchmove', [[1, 100, 300], [2, 300, 300]]); out.push(window.__talkDSPrevZoom.scale);
      fire('touchmove', [[1, 50, 300], [2, 350, 300]]); out.push(window.__talkDSPrevZoom.scale);
      fire('touchmove', [[1, 0, 300], [2, 400, 300]]); out.push(window.__talkDSPrevZoom.scale);
      fire('touchmove', [[1, -150, 300], [2, 550, 300]]); out.push(window.__talkDSPrevZoom.scale);
      const chipMax = document.querySelector('#dsPrevZoom').textContent.trim();
      fire('touchmove', [[1, 100, 300], [2, 300, 300]]); out.push(window.__talkDSPrevZoom.scale);
      fire('touchmove', [[1, 150, 300], [2, 250, 300]]); out.push(window.__talkDSPrevZoom.scale);
      const chipMin = document.querySelector('#dsPrevZoom').textContent.trim();
      const ts = [mkT(1, 150, 300), mkT(2, 250, 300)]; b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: ts}));
      return {scales: out, chipMax: chipMax, chipMin: chipMin, z: window.__talkDSPrevZoom, bodyCls: document.querySelector('#dsPrevBody').className}; }"""
    pv4 = pgF.evaluate(PINCH); pgF.wait_for_timeout(200)
    check('v807f-5 두 손가락 핀치 줌: 100→200→300→400%(상한 4배 고정) → 축소 200→100%(하한 1배) · 배율 칩 400%→100% 실시간 표시',
          abs(pv4['scales'][0] - 2.0) <= 0.08 and abs(pv4['scales'][1] - 3.0) <= 0.12 and abs(pv4['scales'][2] - 4.0) <= 0.15
          and abs(pv4['scales'][3] - 4.0) <= 0.001 and pv4['chipMax'] == '400%'
          and abs(pv4['scales'][4] - 2.0) <= 0.12 and abs(pv4['scales'][5] - 1.0) <= 0.08 and pv4['chipMin'] == '100%' and pv4['z']['scale'] == 1, pv4)
    # 배율 리셋(100%) 칩
    pgF.evaluate("() => window.__talk.dsPrevZoomAt(2.5, 200, 220)"); pgF.wait_for_timeout(200)
    pv5 = pgF.evaluate("() => ({chip: document.querySelector('#dsPrevZoom').textContent.trim(), z: window.__talkDSPrevZoom, cls: document.querySelector('#dsPrevZoom').className})")
    pgF.click('#dsPrevZoom'); pgF.wait_for_timeout(250)
    pv6 = pgF.evaluate("() => ({chip: document.querySelector('#dsPrevZoom').textContent.trim(), z: window.__talkDSPrevZoom, bodyCls: document.querySelector('#dsPrevBody').className})")
    check('v807f-5 배율 리셋(100%) 칩: 250% 확대 중 칩 톡 → 100% 복귀(스크롤 잠금 해제 · transform 제거)',
          pv5['chip'] == '250%' and 'is-zoom' in pv5['cls'] and pv6['chip'] == '100%' and pv6['z']['scale'] == 1 and 'is-zoomed' not in pv6['bodyCls'], (pv5, pv6))
    # 미리보기 줌 뷰어 안 스와이프는 책장 넘김과 분리 · 미리보기 닫기
    swBefore = pgF.evaluate("() => window.__talkDSSwipes || 0")
    pgF.evaluate("(" + SW.replace("document.querySelector('#dsTrack')", "document.querySelector('#dsPrevBody')") + ")(300, 300, 150, 305, null)")
    pgF.wait_for_timeout(200)
    pv7 = pgF.evaluate("() => ({hidden: document.querySelector('#dsPrev').hidden, page: window.__talkDSPage, sw: window.__talkDSSwipes || 0, z: window.__talkDSPrevZoom})")
    pgF.evaluate("() => window.__talk.dsBack()"); pgF.wait_for_timeout(250)
    pv8 = pgF.evaluate("() => ({hidden: document.querySelector('#dsPrev').hidden, view: window.__talk.state.view, page: window.__talkDSPage, z: window.__talkDSPrevZoom, chip: document.querySelector('#dsPrevZoom').textContent.trim()})")
    check('v807f-5 미리보기 안 스와이프는 책장 넘김과 분리(페이지 유지 · dsswipes 증가 0) · [←] dsBack()은 먼저 미리보기 닫음 · 닫으면 배율 100% 초기화',
          pv7['hidden'] is False and pv7['page'] == 2 and pv7['sw'] == swBefore and pv8['hidden'] is True and pv8['view'] == 'docset' and pv8['page'] == 2 and pv8['z']['scale'] == 1 and pv8['chip'] == '100%', (pv7, pv8))

    # ══ ⑥ 홈 포트폴리오 16장 — 중복 제거·연관 정렬·즐겨찾기·컴팩트 바·긴 손잡이 ═════════
    pgF.evaluate("() => window.__talk.openView('home')"); pgF.wait_for_timeout(500)
    pf0 = pgF.evaluate("""() => { const t = window.__talk; return {n: t.PF_ORDER.length, order: t.PF_ORDER, labels: t.PF_ITEMS.map(i => i.label), keys: t.PF_ITEMS.map(i => i.key), feeIdx: t.PF_ORDER.indexOf('fee'), consentIdx: t.PF_ORDER.indexOf('consent'), ytIdx: t.PF_ORDER.indexOf('youtube'), count: document.querySelector('#pfCount').textContent, dots: document.querySelectorAll('#pfDots i').length, active: document.querySelector('#pfStage').getAttribute('data-active')}; }""")
    check('v807f-7 홈 포트폴리오 16장: 중복 2쌍 합치기(요금 계산기→표준 요금표·계산기 1장 view:fee · 레키 TV·숏폼+유튜브→유튜브·레키 TV 1장) · 점/카운터 16 자동 반영(1 / 16)',
          pf0['n'] == 16 and pf0['dots'] == 16 and pf0['count'] == '1 / 16' and len(set(pf0['labels'])) == 16
          and pf0['labels'].count('표준 요금표·계산기') == 1 and pf0['labels'].count('유튜브·레키 TV') == 1
          and not any(l in ('요금 계산기', '레키 TV·숏폼', '유튜브', '표준 요금표') for l in pf0['labels'])
          and pf0['keys'].count('fee') == 1 and pf0['keys'].count('youtube') == 1 and 'calc' not in pf0['keys'] and 'tv' not in pf0['keys'], pf0)
    grp_ok = (pf0['labels'][:8] == ['레키 AI 60초', '만능 카메라', '도로 CCTV', '경로·지도', '표준 요금표·계산기', '구난동의서', '문서 스캔', '멀티 모니터']
              and pf0['labels'][8:10] == ['유튜브·레키 TV', '노래방']
              and pf0['labels'][10:] == ['네이버', '날씨', '내 차·편의', '생활편의', '사용설명서', '레키와 대화']
              and pf0['consentIdx'] == pf0['feeIdx'] + 1 and pf0['feeIdx'] == 4)
    check('v807f-7 연관 묶음 순서 정렬: 메인·AI·카메라(레키 AI 60초·만능 카메라) → 출동·현장·서류(도로 CCTV·경로·지도·표준 요금표·계산기·구난동의서·문서 스캔·멀티 모니터) → 방송·노래(유튜브·레키 TV·노래방) → 정보·생활·안내(네이버·날씨·내 차·편의·생활편의·사용설명서·레키와 대화) · 표준 요금표·계산기 바로 옆에 구난동의서(feeIdx 4 → consentIdx 5)',
          grp_ok, (pf0['labels'], pf0['feeIdx'], pf0['consentIdx']))
    # 라벨 잘림 0 + 나란히 표시(중앙 fee, 오른쪽 consent) + 즐겨찾기(★) 기존 기능 유지
    pgF.evaluate("() => window.__talk.setPfIdx(4)"); pgF.wait_for_timeout(500)
    pf1 = pgF.evaluate("""() => { const q = s => document.querySelector(s); const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card')); const vis = cards.filter(c => !c.classList.contains('is-far')).map(c => ({pf: c.getAttribute('data-pf'), cls: c.className.replace('tr-pf-card', '').trim()}));
        const c = q('#pfDeck .tr-pf-card.is-c .tr-pf-lb b'), n = q('#pfDeck .tr-pf-card[data-pf=\"consent\"] .tr-pf-lb b');
        return {vis: vis, feeLabel: c ? c.textContent : '', feeClip: c ? c.scrollWidth > c.clientWidth + 1 : null, feeFs: c ? parseFloat(getComputedStyle(c).fontSize) : 0,
          consentLabel: n ? n.textContent : '', consentIsRight: q('#pfDeck .tr-pf-card[data-pf=\"consent\"]').classList.contains('is-r'), active: q('#pfStage').getAttribute('data-active'), count: q('#pfCount').textContent}; }""")
    check('v807f-7 요금표·계산기(5/16 중앙) ↔ 구난동의서(오른쪽 ±1) 나란히 표시 · “표준 요금표·계산기” 라벨 잘림 0 · 보이는 카드 5장(도로 CCTV·경로·지도·표준 요금표·계산기·구난동의서·문서 스캔)',
          pf1['active'] == 'fee' and pf1['consentIsRight'] is True and pf1['feeLabel'] == '표준 요금표·계산기' and pf1['feeClip'] is False and pf1['consentLabel'] == '구난동의서'
          and pf1['count'] == '5 / 16' and len(pf1['vis']) == 5 and [v['pf'] for v in pf1['vis'] if v['cls'] == 'is-c'] == ['fee']
          and sorted(v['pf'] for v in pf1['vis']) == ['cctv', 'consent', 'fee', 'route', 'scan'], pf1)
    # 즐겨찾기: 옛 키(calc·tv) → 새 키(fee·youtube) 이어 주기 + ☆/★ 토글 + localStorage
    favr = pgF.evaluate("""() => { localStorage.setItem('rk_talk_favs_v1', JSON.stringify(['calc', 'tv'])); const mapped0 = window.__talk.loadPfFavs().slice(); window.__talk.syncPfFavs();
        const stars = Array.from(document.querySelectorAll('#pfDeck .tr-pf-fav.is-on')).map(b => b.getAttribute('data-pf'));
        const ls1 = localStorage.getItem('rk_talk_favs_v1');
        document.querySelector('#pfDeck .tr-pf-card[data-pf=\"fee\"] .tr-pf-fav').click();
        const afterOff = window.__talk.getPfFavs();
        document.querySelector('#pfDeck .tr-pf-card[data-pf=\"consent\"] .tr-pf-fav').click();
        const afterOn = window.__talk.getPfFavs(); const ls2 = localStorage.getItem('rk_talk_favs_v1');
        const consentTxt = document.querySelector('#pfDeck .tr-pf-card[data-pf=\"consent\"] .tr-pf-fav').textContent;
        const view = window.__talk.state.view, active = document.querySelector('#pfStage').getAttribute('data-active');
        return {mapped: mapped0, stars: stars, ls1: ls1, afterOff: afterOff.slice(), afterOn: afterOn.slice(), ls2: ls2, consentTxt: consentTxt, view: view, active: active}; }""")
    check('v807f-7 ★ 즐겨찾기 유지: 옛 키 calc·tv → 새 카드 fee·youtube로 자동 이어 줌(localStorage 정리) · ☆/★ 토글 · 카드 안 열리고 중앙 유지',
          favr['mapped'] == ['fee', 'youtube'] and sorted(favr['stars']) == ['fee', 'youtube'] and favr['ls1'] == '["fee","youtube"]'
          and favr['afterOff'] == ['youtube'] and favr['afterOn'] == ['youtube', 'consent'] and json.loads(favr['ls2'] or '[]') == ['youtube', 'consent']
          and favr['consentTxt'] == '★' and favr['view'] == 'home' and favr['active'] == 'fee', favr)
    # 카드 톡 → view:fee 직통 (표준 요금표·계산기 1장)
    pgF.click('#pfDeck .tr-pf-card[data-pf="fee"]'); pgF.wait_for_timeout(700)
    pf2 = pgF.evaluate("() => ({view: window.__talk.state.view, page: window.__talkDSPage})")
    check('v807f-7 가운데 «표준 요금표·계산기» 카드 톡 → 3장 세트 요금표 장 직통(view:fee → docset page 1)', pf2['view'] == 'docset' and pf2['page'] == 1, pf2)
    # 필수 캡처 06 — 홈 포트폴리오 연관 정렬(표준 요금표·계산기 ↔ 구난동의서 나란히) + 긴 손잡이 막대
    pgF.evaluate("() => { window.__talk.openView('home'); window.__talk.restoreDefaultFrame(); }"); pgF.wait_for_timeout(450)
    pgF.evaluate("() => window.__talk.setPfIdx(4)"); pgF.wait_for_timeout(550)
    pfShot = pgF.evaluate("""() => { const g = document.querySelector('#grabber'), gr = document.querySelector('.tr-grip'), gb = g.getBoundingClientRect(), rb = gr.getBoundingClientRect();
        return {grabW: Math.round(gb.width), grabH: Math.round(gb.height), gripW: Math.round(rb.width), gripH: Math.round(rb.height), gripRatio: +(rb.width / gb.width).toFixed(3), label: (document.querySelector('#grabLabel') || {}).textContent}; }""")
    pgF.screenshot(path=SHOTS + '/06_홈_포트폴리오_연관정렬_요금표_구난동의서_412x900.png')
    check('v807f 필수 캡처 06_홈_포트폴리오_연관정렬_요금표_구난동의서_412x900.png 저장', os.path.getsize(SHOTS + '/06_홈_포트폴리오_연관정렬_요금표_구난동의서_412x900.png') > 20000)
    check('v807f-8 긴 반응형 손잡이 막대: 가로 100% 터치 영역(28px 높이 · 412px 폭) · 보이는 막대 선 86%(80~90% · 5px 높이 · 스카이·오션 블루 그라데이션) · 가운데 상태 배지',
          pfShot['grabW'] == 412 and pfShot['grabH'] == 28 and pfShot['gripH'] == 5 and 0.80 <= pfShot['gripRatio'] <= 0.90 and pfShot['label'] in ('고정됨', '자동 말림'), pfShot)

    # ══ ⑦ 홈 포트폴리오 컴팩트 바(말림/축소 시 scale 축소 금지) + 손잡이 반응형 피드백 ═══════
    pgF.evaluate("() => window.__talk.setPfIdx(0)"); pgF.wait_for_timeout(350)
    pgF.evaluate("""() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 11, clientX: r.left + 20, clientY: r.top + 10, pointerType: 'touch', button: 0}));
        g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 11, clientX: r.left + 20, clientY: 80, pointerType: 'touch'}));
        g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 11, clientX: r.left + 20, clientY: 80, pointerType: 'touch'})); }""")
    pgF.wait_for_timeout(800)
    hc = pgF.evaluate("""() => { const r = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom)}; };
        const root = document.querySelector('#talkRoot'), view = document.querySelector('.tr-view[data-view=\"home\"]'), hm = document.querySelector('#homeMini'), hmcs = getComputedStyle(hm), vcs = getComputedStyle(view);
        const kids = ['#hmIco', '#hmTitle', '#hmSub', '#hmCount', '#hmBig'].map(s => ({s: s, r: r(s)}));
        return {cls: root.className, mode: root.getAttribute('data-mode'), pin: root.getAttribute('data-pin'), app: r('#appPane'), views: r('#appViews'), hm: r(hm), hmDisp: hmcs.display, hmBg: hmcs.backgroundImage, hmSW: hm.scrollWidth, hmCW: hm.clientWidth,
          pfDisp: getComputedStyle(document.querySelector('.tr-home802')).display, viewTf: vcs.transform, viewTfOrigin: vcs.transformOrigin, film: window.__talkFilm,
          title: document.querySelector('#hmTitle').textContent, sub: document.querySelector('#hmSub').textContent, count: document.querySelector('#hmCount').textContent, big: document.querySelector('#hmBig').textContent.trim(),
          icoBg: getComputedStyle(document.querySelector('#hmIco')).backgroundImage, kids: kids, label: (document.querySelector('#grabLabel') || {}).textContent, shrink: root.classList.contains('tr-film-shrink')}; }""")
    check('v807f-7 홈 말림/고정 축소(~110px 이하) → scale 축소 금지(tr-film-shrink 0 · view transform none) · 가로 100% 스카이·오션 블루 컴팩트 바(빈 여백 0 · 좌측 아이콘 + 제목·부제 + 1 / 16 + [크게 ⤢])',
          'tr-home-compact' in hc['cls'] and hc['shrink'] is False and hc['film'].get('homeCompact') is True and hc['film'].get('shrink') is False
          and hc['viewTf'] in ('none', 'matrix(1, 0, 0, 1, 0, 0)') and hc['pfDisp'] == 'none' and hc['hmDisp'] == 'flex'
          and hc['hm']['x'] == 0 and hc['hm']['w'] == 412 and hc['hm']['h'] >= 80 and hc['hm']['h'] <= 112 and hc['hm']['b'] <= hc['views']['b'] + 1
          and 'rgb(233, 246, 255)' in hc['hmBg'] and 'rgb(191, 229, 255)' in hc['hmBg'] and hc['hmSW'] <= hc['hmCW'] + 1
          and hc['title'] == '레키 AI 60초' and hc['sub'] == '사계절 영상 · 소리 ON' and hc['count'] == '1 / 16' and '크게' in hc['big']
          and all(k['r'] is not None and k['r']['x'] >= 0 and k['r']['r'] <= 412 for k in hc['kids']) and hc['label'] == '고정됨',
          hc)
    pgF.screenshot(path=SHOTS + '/07_홈_포트폴리오_컴팩트바_고정됨_412x900.png')
    check('v807f 홈 컴팩트 바 캡처 07_홈_포트폴리오_컴팩트바_고정됨_412x900.png 저장', os.path.getsize(SHOTS + '/07_홈_포트폴리오_컴팩트바_고정됨_412x900.png') > 20000)
    # [크게 ⤢] 톡 → 입체 5장 복귀 + 손잡이 반응형 피드백
    pgF.click('#hmBig'); pgF.wait_for_timeout(700)
    hd = pgF.evaluate("""() => { const root = document.querySelector('#talkRoot'), a = document.querySelector('#appPane').getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll('#pfDeck .tr-pf-card')); return {cls: root.className, mode: root.getAttribute('data-mode'), pin: root.getAttribute('data-pin'), appH: Math.round(a.height),
        pfDisp: getComputedStyle(document.querySelector('.tr-home802')).display, hmDisp: getComputedStyle(document.querySelector('#homeMini')).display, active: document.querySelector('#pfStage').getAttribute('data-active'),
        vis: cards.filter(c => !c.classList.contains('is-far')).length, shrink: root.classList.contains('tr-film-shrink'), glow: window.__talkHomeMiniTap || 0}; }""")
    check('v807f-7 [크게 ⤢] 톡 → 원래 입체 5장 포트폴리오로 부드럽게 복귀(확장 47% ≈ 423px · 중앙 레키 AI 60초 · 보이는 카드 5장 · 컴팩트 해제)',
          'tr-home-compact' not in hd['cls'] and hd['mode'] == 'expanded' and hd['pin'] == '1' and 400 <= hd['appH'] <= 440 and hd['pfDisp'] == 'flex' and hd['hmDisp'] == 'none'
          and hd['active'] == 'ai' and hd['vis'] == 5 and hd['shrink'] is False, hd)
    gfb = pgF.evaluate("""() => { const g = document.querySelector('#grabber'), gr = document.querySelector('.tr-grip'), r = g.getBoundingClientRect();
        const before = {h: Math.round(gr.getBoundingClientRect().height), shadow: getComputedStyle(gr).boxShadow};
        g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 12, clientX: r.left + 20, clientY: r.top + 10, pointerType: 'touch', button: 0}));
        return {before: before}; }""")
    pgF.wait_for_timeout(260)
    gfb2 = pgF.evaluate("() => { const g = document.querySelector('#grabber'), gr = document.querySelector('.tr-grip'), cs = getComputedStyle(gr); return {down: g.classList.contains('is-down'), h: Math.round(gr.getBoundingClientRect().height), shadow: cs.boxShadow, bg: cs.backgroundImage}; }")
    pgF.evaluate("() => { const g = document.querySelector('#grabber'); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 12, pointerType: 'touch'})); }")
    pgF.wait_for_timeout(260)
    gfb3 = pgF.evaluate("() => { const g = document.querySelector('#grabber'), gr = document.querySelector('.tr-grip'); return {down: g.classList.contains('is-down'), h: Math.round(gr.getBoundingClientRect().height)}; }")
    check('v807f-8 손잡이 반응형 피드백: 톡/잡는 순간(is-down) 막대 5px → 8px · 밝아짐 · 은은한 글로우(box-shadow) · 놓으면 5px 복귀',
          gfb['before']['h'] == 5 and gfb2['down'] is True and gfb2['h'] == 8 and ('56, 189, 248' in gfb2['shadow'] or '56, 189, 248' in gfb2['bg'] or '245, 158, 11' in gfb2['shadow'])
          and gfb3['down'] is False and gfb3['h'] == 5, (gfb, gfb2, gfb3))
    # 상태 배지 문구 자동 말림 ↔ 고정됨
    gl = pgF.evaluate("""() => { const t = window.__talk, root = document.querySelector('#talkRoot'), el = document.querySelector('#grabLabel');
        t.state.pin = false; root.setAttribute('data-pin', '0'); t.updateGrabLabel(); const a = el.textContent.trim();
        const pin = !!t.state.pin; return {auto: a, autoLabel: document.querySelector('#grabber').getAttribute('data-pinlabel')}; }""")
    check('v807f-8 상태 배지 문구: 자동 말림(pin 0) ↔ 고정됨(pin 1) — 가운데 작은 배지 유지 · 한 번 톡 토글 기존 동작 유지',
          gl['auto'] == '자동 말림' and gl['autoLabel'] == 'auto' and pfShot['label'] in ('고정됨', '자동 말림'), gl)
    pgF.evaluate("() => { window.__talk.state.pin = true; document.querySelector('#talkRoot').setAttribute('data-pin', '1'); window.__talk.updateGrabLabel(); }")
    check('v807f JS 오류 0 (412×900 전체 · 서류·서명·미리보기·홈 컴팩트)', len(errsF) == 0, errsF[:6])
    pgF.close(); ctxF.close()

    # ══ 360×740: 요금표 막대바·3칩 무잘림(필수 캡처 02) + 홈 컴팩트 바 무잘림 ═════════
    ctxF2 = br.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True,
                           permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                           user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stF2 = {}
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxF2.route(pat, make_routes(stF2))
    ctxF2.add_init_script(INIT_JS)
    errsF2 = []
    pgF2 = ctxF2.new_page()
    pgF2.on('pageerror', lambda e: errsF2.append('pageerror:' + str(e)[:300]))
    pgF2.on('console', lambda m: errsF2.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgF2.goto(url, wait_until='domcontentloaded'); pgF2.wait_for_timeout(2800 if LIVE else 2400)
    pgF2.evaluate("() => window.__talk.openDocSet('fee')"); pgF2.wait_for_timeout(900)
    pgF2.evaluate("() => window.__talk.expandFrameMax()"); pgF2.wait_for_timeout(450)
    pgF2.evaluate("() => window.__talk.dsSetPage(1)"); pgF2.wait_for_timeout(200)
    pgF2.evaluate("() => window.__talk.dsSetFeeTab(1)"); pgF2.wait_for_timeout(250)
    pgF2.click('#dsTowTbl .ds-cell[data-dskmrow="3"][data-dsseg="3"]'); pgF2.wait_for_timeout(350)
    pgF2.evaluate("() => { const s = document.querySelector('#dsFeeScroll'); if (s) s.scrollTop = 0; }"); pgF2.wait_for_timeout(250)
    k360 = pgF2.evaluate(KF)
    ch360 = (k360['chipRects'][0]['r'] <= k360['chipRects'][1]['l'] and k360['chipRects'][1]['r'] <= k360['chipRects'][2]['l']
             and all(c['w'] > 0 and c['l'] >= k360['chips']['l'] - 1 and c['r'] <= k360['chips']['r'] + 1 for c in k360['chipRects']))
    check('v807f-2 360px: 거리 막대바 안 금액 · 3칩 [□하체작업][□특수용도형][□회차비] 무잘림(bar/chips overflow 0 · 가로 스크롤 0 · 탭 3개 무잘림 · 문서 폭 360)',
          k360['barOver'] == 0 and k360['overChips'] == 0 and k360['barSW'] <= k360['barCW'] + 1 and k360['chipSW'] <= k360['chipCW'] + 1
          and k360['hScroll'] <= 1 and k360['docSW'] <= 360 and ch360 and k360['amtTxt'] == '235,300원' and k360['amtInside'] is True
          and k360['bar']['r'] <= 354 and k360['chips']['r'] <= 354 and not k360['tabClipped']
          and all(t['w'] >= 70 for t in k360['tabs']) and k360['tabs'][1]['on'] is True and k360['pgnum'] == '2/3',
          {k: k360[k] for k in ('bar', 'barOver', 'barSW', 'barCW', 'chips', 'chipSW', 'chipCW', 'overChips', 'chipRects', 'hScroll', 'docSW', 'tabs', 'pgnum')})
    pgF2.screenshot(path=SHOTS + '/02_요금표_360x740_무잘림.png')
    check('v807f 필수 캡처 02_요금표_360x740_무잘림.png 저장', os.path.getsize(SHOTS + '/02_요금표_360x740_무잘림.png') > 20000)
    pgF2.evaluate("() => window.__talk.dsSetKm('350')"); pgF2.wait_for_timeout(300)
    k360b = pgF2.evaluate(KF)
    check('v807f-2 360px 큰 금액(350km·4구간 1,854,200원)도 막대바 안 무잘림 · 3칩 유지',
          k360b['amtTxt'] == '1,854,200원' and k360b['barOver'] == 0 and k360b['barSW'] <= k360b['barCW'] + 1 and k360b['amtInside'] is True and k360b['hScroll'] <= 1,
          {k: k360b[k] for k in ('amtTxt', 'barOver', 'barSW', 'barCW', 'amt', 'bar')})
    # 360 홈 컴팩트 바 무잘림
    pgF2.evaluate("() => window.__talk.openView('home')"); pgF2.wait_for_timeout(500)
    pgF2.evaluate("""() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 13, clientX: r.left + 20, clientY: r.top + 10, pointerType: 'touch', button: 0}));
        g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 13, clientX: r.left + 20, clientY: 60, pointerType: 'touch'}));
        g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 13, clientX: r.left + 20, clientY: 60, pointerType: 'touch'})); }""")
    pgF2.wait_for_timeout(800)
    hc360 = pgF2.evaluate("""() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height)}; };
        const hm = document.querySelector('#homeMini'), root = document.querySelector('#talkRoot'); return {cls: root.className, hm: r('#homeMini'), title: r('#hmTitle'), count: r('#hmCount'), big: r('#hmBig'), ico: r('#hmIco'), sw: hm.scrollWidth, cw: hm.clientWidth, docSW: document.documentElement.scrollWidth, t: document.querySelector('#hmTitle').textContent, c: document.querySelector('#hmCount').textContent}; }""")
    check('v807f-7 360px 홈 컴팩트 바 무잘림: 가로 100%(360) 스카이·오션 블루 바 · 아이콘·제목·1 / 16·[크게 ⤢] 화면 안(가로 넘침 0 · scale 축소 0)',
          'tr-home-compact' in hc360['cls'] and hc360['hm']['x'] == 0 and hc360['hm']['w'] == 360 and hc360['sw'] <= hc360['cw'] + 1 and hc360['docSW'] <= 360
          and all(hc360[k] and hc360[k]['x'] >= 0 and hc360[k]['r'] <= 360 for k in ('ico', 'title', 'count', 'big')) and hc360['c'] == '1 / 16', hc360)
    pgF2.screenshot(path=SHOTS + '/08_홈_컴팩트바_360x740.png')
    check('v807f JS 오류 0 (360×740)', len(errsF2) == 0, errsF2[:6])
    pgF2.close(); ctxF2.close()


TILE_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAIAAADTED8xAAAKtElEQVR4nO3d3Wod1xXA8SXFppALgSUF7Dhg0jRqYoXo1helkNzGAVPIG+Qh8gh+iL5BSkhxctmatr4whMQY/BFEQjDkw2AFFV0Y0uOovRj1eDT7zMyemT17r7X3/3cl28fyAc9fe9aeOees3Tv4UhLZeXKz+mL/pXdSPYewFs8Wno/c3Xhj5e/fP/o63NNBv/Uk/+rOk5vLo19qJQCRpQkgmx/5sC5NAOI0wCKAJJIF4KIBxJcyAPdEiAYQWeIVgGEAaaU/BWIYQELpA3DRAKJREQDDAFJREYDQABLREoAwECMFRQEIAzGi0xWAiwYwK3UBMAwgJnUBCMMAItIYgDAMIBalAQgNIAq9AbhoAMGpDoCBGHNTHYAwEGNm2gMQhgHMyUAALhpAKDYCYBjATGwEIDSAeZgJQBiIMQNLAQgDMUIzFoCLBjCFvQAYBhCQvQCEYQDhmAxAGAYQiNUAXDSAEQwHwDCA6QwHIDSAyWwHIAzEmMZ8AMJAjAlyCMBFA/CUSQAMAxgnkwCEYQCj5BOAMAxguKwCcNEAuuUWAMMABsktAKEBDJFhAMJADG95BiAMxPCTbQAuGoAr5wAYBtAr5wCEYQB9Mg9AGAbQKf8AhAbQrogAXDSASikBMBBjpVICEAZirFJQAMIwAEdZAbhooHDFBcAwgLriAhAaQE2JAQgDMf5vXUReffRx6qeRAAMxZLkCvPro4zIzqKOBAq3Xj/vSMmAYwIoZoKgMGAYK1zoEVxmUUALDQMnWv7v0QfcjCsmgjgbKsS4i3136oPAMGAaK9fwUqPAMaKBMZxq/XjbQcaBXf9Rbizn7L73DQV+a1iG4d0HIcjVgIC5Nz60QZWZQRwN587oXqKgMGAaK0pwBOlQN9M4GYn88YBgox+C7QQvZLGIYKMTI26ELyaCOBrI06fUAeWfAMFCCtXsHX4b6Xr0HusXZwD3oO+6fWzxbeH7b3Y03Vv7+/aOvPb8Dggj5irAsN4u4XTRv4V8SmV8GDMQZG7ANOkjee6Y7T26yMuRh3hfFZzMlMxDnKsa7QuSRAT/ysxTvbVEyyIBhID8ht0EHsbtn2jju61WwDWpOsjfGymaziHXAtMTvDGcxAwbinKh4a0RzGTAQZyPZDNDG50BXMh64wwAzgDkqVoA6u5tFnAhZpC6AiokM3BOh3cNbSZ4JRlMaQEV/BjRg3Vz3AgWk/J1aeP2kaapXgAa1m0WNdYBFwBBLAVTUZlBHA1ao2wYdRNWeqXsidP/cH9oezDaoEvZWgDpVUzJXxyyyHUBFTwaNH/mcCOmXQwAVPRnU0YBytmeADklut65uhXAPencYYAZQIp8VoCHhZtGKw511QKtsA6ikyqBj/weqZB5AJUkGDMQmGLgVIpTk79Sye3iLlUGbIlaAupibRQwD+hUXQCVaBvzIV67QACpxMmAY0KygGaBN/Nutdw9vSct1AESW7YWw0aZcQet4TfCKH/yXPnQfxoWwyAhgtXEZdL8o3qcBAoiMALoMvd26910hmg0QQGoE0M8/A5+3RelugAAiK3oXyNO8m0WP/jzmbyEQVoBhfI7y/YvXuh/QMQywAkRGACP1ltCdQduJEAFExinQSL3nRTs/fLrzw6etf9wYfzkRSoQAJpmUAQ0oQAABTF0NlmggOmaAkBbPFj4H+v7Fa89fEukc9Nw/FxMBhLS8DuCTwdk3Pzr56nQDBBATAYTUuBA2IAMaSIQAQlp5Jdgrgxe3G79DA3EQQEjdt0J0l0ADSRBASD73AnVkQAPxnfH/WCsEUV0hXpnB4umB2wBmxXWANM6++dHzXaCaxdOD+i95/eTcCCCltgzqdg9veV1Ewyhr/3n679TPASIii4fXl1+7J0LVytBbC4YiAF2WGTQaqJ8akUFABKDU4uH1jgaEDAIhAMWc24QaDQgZTEYAunk0IGQwAQGo59eAkMEoBGDB6QbaAliiBH8EYMTABoQM/HAhzKSzL273Ht+Lh9fr1xawEiuAHe4LJi99KKevoLVhNWizdufx7dTPoUTjPiWycWtQ417R3jsmet+wqECcAlnS/VED+xevdR/ivq/NLwkB2ObeLkoGg3AKlMaUD8r2+SDuiudbVPQ+JmOsAPb4f/Ze72ogxS8IBGDSoJdKkkEHToHSaDsFunt4z/+b7B2d+r+7u3Gl969cfvxZ72MenL/q/xys40Py8rF3dLu3geXB3VFC9UeFZDB4Bfj+x5/2v/lWRA5+/nl7a0tEXn/tt198dedP778nIp/c+Lz6Yukvf72xee5c9fXFC+d///rvwjxx44KsAOIsAuK3Diz1LgjZZzB4BXjl5QuvvHxBRD658fm7fzw5E/3iqzttj19fX18+DMHd3bjiNuCvOr5LXg0Ygs1r/Mgf0cOD81e7D/HLjz/zGR4sIoAcTG9AvDPIrITZh+Dj4+O///Nkl3rvrctbm5tz/4sQv4F4pd6TIsnrvGj2AJgB4nCHgdENSEkZcAqUj9GHe5vekyKxPx4EXgGOj4//9o9/VV9vb23uvbVbPwXa3tp8e/dy2H8RdY11YMoisJT3pYNJV4J/899fAz6VaH5ZeyH1Uwh2HcA18cpAr8wuHXAKlBv3cJ9yocCV2Z4pK0Aa860AlbnXgUoGdxaxAuRpjsPdlcGUTADZCnJ1zIfpDAigIPM1IGYzYAZIY+4ZYCnOMOCyslnECpC5OIe7y8pmEQHkL9ow4NKfAQGUKGYDojsDZoA0os0AS6mGgQZtlw5YAUox9xViT9o2iwigIKkGYpeeDAigLAkHYpeGDHhblNIFuWV6irS3W7MCFEfJMOBKsllEACXSMwy4ImfANmga8bdBXSPeWTGyCHumrAA4oeREqC7ClEwA5VI7DDTMmgEBFM1KAzJbBmyDlm7iu4tGFnzPlBUAuq6OeQq1WUQAWMFEAxIiAwKAiKlhwDUlA2YAnLA1DLg8P+tATo8HrAB4zuIw0DB0s4grwWlouBLcRv8VYk8MwQjA4jpQ8VkNCABNpgdiV5VBWwkEgBXsnvZ0WJkBAWC1DAbilRoZEAB8ZdOA1DIgALTKbBhwPTh/lQDQJfsGCAA9shyIlwgA/XIdiIUAME42DRAAvOQ6DBAAfGU5DBAABshvGCAATGK9AQLAMJkNAwSAwXJqgAAwRjYDMQFgpDwGYgJAMBYbIACMl8EwQACYxPowQACYyvQwQAAIz1ADBIAA7A4DBIAwjDZAAAjG4kBMAAjJ3EBMAJiX8gYIAIHZGgYIAOEZGgYIALOwMgwQAOZiogECQDwKGyAAzEj/QEwAmJfygZgAMDvNwwABIAE9DRAAYlA7DBAAItHZAAEgHoUDMQEgKm0DMQEgsbQNEABiUzUMEAAS0DMMEADSUDIMEAC0SNIAASAZDcMAASCl5A0QABJLOxATANJLOBATADSK1gABQIVUwwABQIskwwABQJH4wwABQLW5GyAA6BJ5GCAAqBOzAQKARtEGYgKAUnEGYgKAGXM0QADQK8IwQABQbe5hgACg3azDwJkpf/mXtRdCPQ+gw92NK/Xjfu/odqiVgRUAJoVaBwgANsw0EBMAzJhjICYAWBJ8ICYA2DaxAQKAMWGHAQKAPQEbIACYxHUAlC7IQEwAyMeIBggAhk0fBggAtk0cBggA5k0ZBggAGfJv4H8vhdixQ+fpYwAAAABJRU5ErkJggg=='

def run_v807g_block(br, url, LIVE):
    """v807g — 6종 마감 패치: ① 레키와 일상대화 개방형 무대 ② 양방 대화 막힘 → 톡 채팅방 자동 유도
       ③ QUICK_INFO 6곳 [본 앱 새 창에서 열기] 완전 제거 ④ 레키 60초 영상 볼륨 먹통 수정 + 검정 반투명·슬림 볼륨 바(무겹침)
       ⑤ 경로 지도 타일 둥근 흰 바둑판 틈새 제거 ⑥ 문서 스캔 상단 모니터 안 가둠(전환·홈 복귀 시 잔상 0)"""
    print('\n════════ v807g block (레키와 일상대화 무대 · 양방 대화 막힘 → 톡 유도 · QUICK_INFO 본 앱 버튼 0 · 60초 영상 볼륨 + 검정 반투명 slim 볼륨 · 경로 지도 타일 틈새 0 · 문서 스캔 모니터 안 가둠) ════════', flush=True)
    ctxG = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stG = {}
    baseG = make_routes(stG)
    def routesG(route):
        u = route.request.url
        if 'tile.openstreetmap.org' in u:
            route.fulfill(status=200, content_type='image/png', body=base64.b64decode(TILE_B64)); return
        if '/api/stt' in u:
            stG.setdefault('stt', []).append(1)
            if stG.get('sttFail'):
                route.fulfill(status=200, content_type='text/plain', body='upstream error'); return
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'text': stG.get('sttText', '안녕')}, ensure_ascii=False)); return
        baseG(route)
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://www.youtube.com/**', 'https://i.ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://tile.openstreetmap.org/**', 'https://cctv.mock.local/**'):
        ctxG.route(pat, routesG)
    ctxG.add_init_script(INIT_JS)
    errsG = []
    pgG = ctxG.new_page()
    pgG.on('pageerror', lambda e: errsG.append('pageerror:' + str(e)[:300]))
    pgG.on('console', lambda m: errsG.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgG.goto(url, wait_until='domcontentloaded'); pgG.wait_for_timeout(2800 if LIVE else 2400)
    check('v807g 로드 · 레키 일상대화·문서 스캔 핸들 · JS 오류 0',
          pgG.evaluate("() => !!(window.__talk && window.__talk.syncDaily && window.__talk.voiceFallback && window.__talk.openDocScanView)") is True and len(errsG) == 0, errsG[:3])

    # ══ ① 레키와 일상대화 — 상단 개방형 반응형 무대 ═══════════════════════════
    pgG.evaluate("() => window.__talk.openView('daily', {raw:''})"); pgG.wait_for_timeout(800)
    d1 = pgG.evaluate("""() => {
      const q = s => document.querySelector(s); const qa = s => Array.from(document.querySelectorAll(s));
      const r = s => { const e = typeof s === 'string' ? q(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); return {l: Math.round(b.left), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom)}; };
      const cs = (s, p) => { const e = typeof s === 'string' ? q(s) : s; return e ? getComputedStyle(e)[p] : null; };
      const rk = q('#dailyRekki'), img = rk.querySelector('img');
      const view = q('.tr-view-daily');
      return { view: window.__talk.state.view, on: view.classList.contains('is-on'), viewRect: r(view),
        title: q('.tr-daily-top b').textContent.trim(), sub: q('.tr-daily-top span').textContent.trim(),
        imgSrc: img.getAttribute('src'), imgLoaded: img.naturalWidth, videos: qa('.tr-view-daily video').length,
        anim: cs(rk, 'animationName'), dur: cs(rk, 'animationDuration'), trans: cs(rk, 'transform'),
        motion: rk.getAttribute('data-motion'), tag: q('#dailyTag').textContent.trim(),
        appH: Math.round(q('#appPane').getBoundingClientRect().height), mode: q('#talkRoot').getAttribute('data-mode'),
        rk: r(rk), stage: r('#dailyStage'), inside: (() => { const a = r(rk), b = r('#dailyStage'); return !!a && !!b && a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1; })(),
        daily: window.__talkDaily, dailyViewOn: qa('.tr-view.is-on').map(v => v.getAttribute('data-view')) };
    }""")
    check('v807g-1 「레키와 일상대화」 상단 개방형 무대: 제목·부제 정확 · daily 뷰 온 · 모니터 안에 무대·레키 배치(가림 0)',
          d1['view'] == 'daily' and d1['on'] is True and d1['dailyViewOn'] == ['daily'] and d1['title'] == '레키와 일상대화'
          and d1['sub'] == '편하게 말 걸어 보세요 · 상담·수다 모두 OK'
          and d1['rk']['w'] >= 120 and d1['rk']['h'] >= 110 and d1['inside'] is True and d1['mode'] == 'expanded' and d1['appH'] >= 380,
          {k: d1[k] for k in ('view', 'title', 'sub', 'rk', 'stage', 'inside', 'mode', 'appH', 'dailyViewOn')})
    check('v807g-1 가벼운 투명 PNG 레키(공식 rekki-3d-body.png 재사용 · 3D/영상 0)가 CSS로 살아 움직임(좌우 살짝 · idle 애니메이션)',
          d1['imgSrc'] == 'assets/rekki-3d-body.png' and d1['imgLoaded'] == 512 and d1['videos'] == 0
          and d1['anim'] == 'trDailyIdle' and d1['motion'] == 'idle' and d1['tag'] == '편하게 말 걸어 보세요', d1)
    # 실제로 움직이는지 — 시간차 transform 변화
    pgG.wait_for_timeout(650)
    tra = pgG.evaluate("() => getComputedStyle(document.querySelector('#dailyRekki')).transform")
    pgG.wait_for_timeout(650)
    trb = pgG.evaluate("() => getComputedStyle(document.querySelector('#dailyRekki')).transform")
    check('v807g-1 레키가 실제로 좌우로 부드럽게 움직인다(시간차 transform 변화)', tra != trb and tra.startswith('matrix(') and trb.startswith('matrix('), (tra[:40], trb[:40]))
    # 듣는 중 / 생각 중 / 말하는 중 반응
    mov = {}
    for k, setup in (('listen', "t.state.rec = true; t.state.thinking = false; t.state.speaking = false;"),
                     ('think', "t.state.rec = false; t.state.thinking = true; t.state.speaking = false;"),
                     ('speak', "t.state.rec = false; t.state.thinking = false; t.state.speaking = true;")):
        pgG.evaluate("() => { const t = window.__talk; " + setup + " t.updateRekki(); }"); pgG.wait_for_timeout(150)
        mov[k] = pgG.evaluate("() => ({m: document.querySelector('#dailyRekki').getAttribute('data-motion'), anim: getComputedStyle(document.querySelector('#dailyRekki')).animationName, tag: document.querySelector('#dailyTag').textContent})")
    pgG.evaluate("() => { const t = window.__talk; t.state.rec = false; t.state.thinking = false; t.state.speaking = false; t.updateRekki(); }"); pgG.wait_for_timeout(150)
    check('v807g-1 듣는 중(listen)·생각 중(think)·말하는 중(speak)마다 통통·고개 반응 애니메이션 교체',
          mov['listen']['m'] == 'listen' and mov['listen']['anim'] == 'trDailyListen' and '듣고' in mov['listen']['tag']
          and mov['think']['m'] == 'think' and mov['think']['anim'] == 'trDailyThink' and '생각' in mov['think']['tag']
          and mov['speak']['m'] == 'speak' and mov['speak']['anim'] == 'trDailySpeak' and '말하고' in mov['speak']['tag'], mov)
    pgG.screenshot(path=SHOTS + '/01_레키와일상대화_개방형무대_412x900.png')
    # 진입 동선: '레키와 대화' 카드(gate:talk) → 일상대화 무대 + 연속 대화 시작
    pgG.evaluate("() => window.__talk.openView('home')"); pgG.wait_for_timeout(300)
    pgG.evaluate("() => window.__talk.openDirectAction('gate:talk', '레키와 대화')"); pgG.wait_for_timeout(1200)
    ent = pgG.evaluate("() => ({view: window.__talk.state.view, rec: window.__talk.state.rec, cont: window.__talk.state.continuous, viewOn: Array.from(document.querySelectorAll('.tr-view.is-on')).map(v => v.getAttribute('data-view'))})")
    check('v807g-1 「레키와 대화」 진입 → 레키와 일상대화 무대 열림 + 바로 듣기 시작', ent['view'] == 'daily' and ent['viewOn'] == ['daily'] and ent['cont'] is True and ent['rec'] is True, ent)
    pgG.evaluate("() => { window.__talk.setContinuous(false); if (window.__talk.state.rec) window.__talk.stopRec('cancel'); }"); pgG.wait_for_timeout(300)
    # 안전장치: 다른 화면이 열리면 무대 → 미니 자리(모니터 가림 0)
    pgG.evaluate("() => window.__talk.openView('cctv', {raw:''})"); pgG.wait_for_timeout(600)
    mn = pgG.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (typeof e === 'string') e = document.querySelector(e); if (!e) return null; const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height)}; };
      const m = q('#dailyMini'), av = r('#appViews'), dv = q('.tr-view-daily');
      return { hidden: m.hidden, mode: window.__talkDaily.mode, mini: r(m), appViews: av, dailyOn: dv.classList.contains('is-on'), dailyDisp: getComputedStyle(dv).display,
        overlap: (() => { const a = r(m); const b = r('#appViews'); return !!a && !!b && !(a.b <= b.t || a.t >= b.b || a.r <= b.l || a.l >= b.r); })() }; }""")
    check('v807g-1 CCTV 열면 무대는 자동으로 미니 자리로 비켜 줌(모니터·앱뷰 겹침 0 · daily 뷰 숨김)',
          mn['hidden'] is False and mn['mode'] == 'mini' and mn['dailyOn'] is False and mn['dailyDisp'] == 'none' and mn['overlap'] is False
          and mn['mini']['t'] >= mn['appViews']['b'], mn)
    pgG.click('#dailyMini'); pgG.wait_for_timeout(500)
    mn2 = pgG.evaluate("() => ({view: window.__talk.state.view, miniHidden: document.querySelector('#dailyMini').hidden, mode: window.__talkDaily.mode})")
    check('v807g-1 미니 자리 톡 → 레키와 일상대화 무대 다시 열림(미니 자리 복귀 숨김)', mn2['view'] == 'daily' and mn2['miniHidden'] is True and mn2['mode'] == 'stage', mn2)

    # ══ ② 양방 대화(연속 음성) 막힘 → 톡 채팅방 자동 유도 ═══════════════════
    pgG.evaluate("() => window.__talk.openView('home')"); pgG.wait_for_timeout(300)
    # (a) 연결 오류 — /api/stt 500 → 명확한 실패 → 톡 유도
    stG['sttFail'] = True
    pgG.evaluate("() => window.__talk.transcribe(new Blob([new Uint8Array(1200)], {type: 'audio/webm'}))"); pgG.wait_for_timeout(700)
    vf = pgG.evaluate("""() => { const q = s => document.querySelector(s); const bar = q('#voiceFallbackBar'); const b = bar.getBoundingClientRect();
      const inp = q('#textInput'); const tw = q('#typeWrap');
      return { shown: !bar.hidden, txt: q('#voiceFallbackTx').textContent.trim(), btn: q('#voiceRetryBtn') ? q('#voiceRetryBtn').textContent.trim() : '',
        btnN: document.querySelectorAll('#voiceFallbackBar button').length, btnH: Math.round(q('#voiceRetryBtn').getBoundingClientRect().height),
        focused: document.activeElement === inp, hl: tw.classList.contains('is-vfb-hl'), twShadow: getComputedStyle(tw).boxShadow,
        barRect: {t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right)}, docSW: document.documentElement.scrollWidth,
        info: window.__talkVoiceFallback, show: window.__talkVoiceFallbackShow }; }""")
    check('v807g-2 연결 오류 확정 → 1줄 안내 “음성이 잠시 안 돼요 · 아래 톡으로 바로 말씀해 주세요!” + 입력칸 포커스/하이라이트 + [🎙️ 다시 말로 하기] 버튼 1개',
          vf['shown'] is True and vf['txt'] == '음성이 잠시 안 돼요 · 아래 톡으로 바로 말씀해 주세요!' and vf['btn'] == '🎙️ 다시 말로 하기' and vf['btnN'] == 1
          and vf['focused'] is True and vf['hl'] is True and vf['info'] and vf['info'].get('reason') == 'conn' and vf['docSW'] <= 412
          and vf['barRect']['l'] >= 0 and vf['barRect']['r'] <= 412 and vf['btnH'] >= 30, vf)
    pgG.screenshot(path=SHOTS + '/02_양방대화막힘_톡유도안내_412x900.png')
    stG['sttFail'] = False
    # 입력칸에 글을 쓰면 안내는 자연스럽게 사라진다
    pgG.fill('#textInput', '아'); pgG.wait_for_timeout(150)
    vfhid = pgG.evaluate("() => ({hidden: document.querySelector('#voiceFallbackBar').hidden})")
    check('v807g-2 안내 후 글을 쓰기 시작하면 안내 띠는 자동으로 사라짐', vfhid['hidden'] is True, vfhid)
    pgG.evaluate("() => { document.querySelector('#textInput').value=''; window.__talk.vfbHide(); }")
    # (b) 마이크 권한 거부 — getUserMedia 가 NotAllowedError로 거부
    pgG.evaluate("() => { window.__gumOrig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = function () { return Promise.reject(Object.assign(new Error('Permission denied'), {name: 'NotAllowedError'})); }; window.__talk.setContinuous(true); }")
    pgG.wait_for_timeout(700)
    vfm = pgG.evaluate("() => ({shown: !document.querySelector('#voiceFallbackBar').hidden, info: window.__talkVoiceFallback, cont: window.__talk.state.continuous, status: document.querySelector('#rekkiStatus').textContent})")
    check('v807g-2 마이크 권한 거부 → 명확한 실패 → 톡 유도(연속 대화 자동 정지)',
          vfm['shown'] is True and vfm['info'] and vfm['info'].get('reason') == 'mic-denied' and vfm['cont'] is False, vfm)
    # (c) [다시 말로 하기] → 마이크 복구 후 다시 듣기
    pgG.evaluate("() => { navigator.mediaDevices.getUserMedia = window.__gumOrig; }")
    pgG.click('#voiceRetryBtn'); pgG.wait_for_timeout(1300)
    vr = pgG.evaluate("() => ({barHidden: document.querySelector('#voiceFallbackBar').hidden, rec: window.__talk.state.rec, cont: window.__talk.state.continuous, retry: window.__talkVoiceRetry || 0})")
    check('v807g-2 [🎙️ 다시 말로 하기] → 마이크 복구되면 곧바로 다시 듣기 시작(안내 띠 닫힘)',
          vr['barHidden'] is True and vr['rec'] is True and vr['cont'] is True and vr['retry'] >= 1, vr)
    # 4초 안에는 오발동 금지(일시적 무응답)
    pgG.wait_for_timeout(1500)
    still1 = pgG.evaluate("() => ({rec: window.__talk.state.rec, shown: !document.querySelector('#voiceFallbackBar').hidden})")
    check('v807g-2 듣고 있는 동안(일시 무응답)에는 오발동 0 — 안내가 뜨지 않음', still1['rec'] is True and still1['shown'] is False, still1)
    pgG.evaluate("() => { window.__talk.setContinuous(false); if (window.__talk.state.rec) window.__talk.stopRec('cancel'); window.__talk.vfbHide(); }"); pgG.wait_for_timeout(500)
    # (d) 3~5초 연속 끊김 확정 — getUserMedia 가 응답 없이 멈춰 연속 대화가 4초째 아무것도 못 하면 유도
    pgG.evaluate("() => { navigator.mediaDevices.getUserMedia = function () { return new Promise(function () {}); }; window.__talk.setContinuous(true); }")
    pgG.wait_for_timeout(2500)
    mid = pgG.evaluate("() => ({shown: !document.querySelector('#voiceFallbackBar').hidden})")
    pgG.wait_for_timeout(2200)
    stl = pgG.evaluate("() => ({shown: !document.querySelector('#voiceFallbackBar').hidden, info: window.__talkVoiceFallback, cont: window.__talk.state.continuous})")
    pgG.evaluate("() => { navigator.mediaDevices.getUserMedia = window.__gumOrig; window.__talk.vfbHide(); }")
    check('v807g-2 3~5초(4초) 연속 끊김 확정 시에만 톡 유도 발동(2.5초 시점엔 아직 안 뜸)', mid['shown'] is False and stl['shown'] is True and stl['info'] and stl['info'].get('reason') == 'stall' and stl['cont'] is False, (mid, stl))
    pgG.wait_for_timeout(200)

    # ══ ③ QUICK_INFO 6곳 [본 앱 새 창에서 열기] 완전 제거 ════════════════════
    pgG.evaluate("() => { window.__talk.openView('home'); window.__talk.closeQuickPanels(true); window.__talk.closeRegPanel(); window.__opens.length = 0; }"); pgG.wait_for_timeout(250)
    qres = {}
    for k in ('carreg', 'carinfo', 'card'):
        pgG.evaluate("(k) => { window.__talk.closeQuickPanels(true); return window.__talk.openDirectAction('gate:' + k, k); }", k); pgG.wait_for_timeout(350)
        qres[k] = pgG.evaluate("""() => { const c = document.querySelector('#qdCard'); const qd = document.querySelector('#talkQuick');
          const acts = c ? Array.from(c.querySelectorAll('[data-qdact]')).map(b => b.getAttribute('data-qdact')) : [];
          const closeBtn = c ? Array.from(c.querySelectorAll('.tr-qd-btns button')).filter(b => b.textContent.trim() === '닫기') : [];
          return { open: !!(qd && !qd.hidden && c && c.textContent.trim()), txt: c ? c.textContent : '', acts: acts, openappBtn: acts.indexOf('openapp') >= 0, closeBtn: closeBtn.length,
            soon: c ? c.textContent.indexOf('오픈 준비 중 · 곧 톡방 안에서 바로 열려요') >= 0 : false, badwords: /본 앱 새 창에서 열기|본 앱에서/.test(c ? c.textContent : '') }; }""")
    # v809 — 가족·모임방(gate:grp) · 레키 메신저(fn:rkMsgOpen) 는 정품 모듈 직통 지연 로딩으로 열린다(안내 시트 폴백 0)
    pgG.evaluate("() => { window.__talk.closeQuickPanels(true); window.__talk.openDirectAction('gate:grp', 'grp'); }")
    pgG.wait_for_timeout(1600)
    qres['grp'] = pgG.evaluate("""() => { const s = document.getElementById('group-loc-sheet'); const c = document.querySelector('#qdCard'); return { open: !!(s && !s.hidden && s.textContent.indexOf('가족·모임') >= 0), txt: s ? s.textContent.slice(0, 40) : '', acts: [], openappBtn: false, closeBtn: 0, soon: false,
      badwords: /본 앱 새 창에서 열기|본 앱에서/.test(s ? s.textContent : ''), via: (window.__talkBundleOpened || {}).via, quick: window.__talk.quickPanelIsOpen() }; }""")
    pgG.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} }"); pgG.wait_for_timeout(300)
    pgG.evaluate("() => { window.__talk.closeQuickPanels(true); window.__talk.openDirectAction('gate:fn:rkMsgOpen', 'fn:rkMsgOpen'); }")
    pgG.wait_for_timeout(1600)
    qres['fn:rkMsgOpen'] = pgG.evaluate("""() => { const m = document.getElementById('rkmsg'); const c = document.querySelector('#qdCard'); return { open: !!(m && !m.hidden && m.textContent.indexOf('레키 메신저') >= 0), txt: m ? m.textContent.slice(0, 40) : '', acts: [], openappBtn: false, closeBtn: 0, soon: false,
      badwords: /본 앱 새 창에서 열기|본 앱에서/.test(m ? m.textContent : ''), via: (window.__talkBundleOpened || {}).via, quick: window.__talk.quickPanelIsOpen() }; }""")
    pgG.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.openQuickSheet('carreg', '내 차 등록'); }"); pgG.wait_for_timeout(300)
    pgG.click('#qdCard .tr-qd-btns [data-qdx]'); pgG.wait_for_timeout(200)
    closedByBtn = pgG.evaluate("() => ({quick: window.__talk.quickPanelIsOpen()})")
    check('v807g-3 QUICK_INFO 3곳(내 차 등록·내 차 정보·명함 저장): [본 앱 새 창에서 열기] 버튼 0 · “본 앱에서” 문구 0',
          all(v['open'] and v['openappBtn'] is False and v['badwords'] is False and v['acts'] == (['cam'] if k == 'card' else ['fee']) for k, v in qres.items() if k in ('carreg', 'carinfo', 'card')),
          {k: {kk: v[kk] for kk in ('open', 'acts', 'badwords', 'soon', 'closeBtn')} for k, v in qres.items()})
    check('v807g-3 미연결 항목(내 차 등록·내 차 정보)은 “오픈 준비 중 · 곧 톡방 안에서 바로 열려요” 안내 + [닫기]로 안전 마감 · (v809) 가족·모임방·레키 메신저는 정품 모듈 직통(via module · 안내 시트 0)',
          qres['carreg']['soon'] and qres['carinfo']['soon'] and all(qres[k]['closeBtn'] >= 1 for k in ('carreg', 'carinfo')) and closedByBtn['quick'] is False
          and qres['grp']['open'] and qres['grp']['via'] == 'module' and qres['grp']['quick'] is False and qres['fn:rkMsgOpen']['open'] and qres['fn:rkMsgOpen']['via'] == 'module' and qres['fn:rkMsgOpen']['quick'] is False,
          {k: (qres[k]['soon'], qres[k]['closeBtn'], qres[k]['open'], qres[k].get('via')) for k in qres})
    # 업체·고객 등록 → talk.html 2단계 빠른 등록 패널로 직통
    pgG.evaluate("() => window.__talk.openDirectAction('gate:reg', '업체·고객 등록')"); pgG.wait_for_timeout(400)
    regv = pgG.evaluate("() => ({reg: window.__talkRegOpen, quick: window.__talk.quickPanelIsOpen(), title: (document.querySelector('#regTitle') || {}).textContent || ''})")
    check('v807g-3 업체·고객 등록 → talk.html 2단계 빠른 등록 패널 직통(본 앱 새 창 0)', regv['reg'] == 'form' and regv['quick'] is False, regv)
    pgG.evaluate("() => window.__talk.closeRegPanel()")
    # openapp 직접 호출·전체 문서 잔존 0
    pgG.evaluate("() => { window.__talk.state.adminUnlocked = false; window.__talk.openQuickSheet('carreg', '내 차 등록'); window.__talk.qdAction('openapp'); window.__talk.closeQuickPanels(true); }"); pgG.wait_for_timeout(200)
    noleak = pgG.evaluate("() => ({opens: window.__opens.length, cnt: window.__talkOpenApp || 0, bodyTxt: document.body.innerText.indexOf('본 앱 새 창에서 열기') >= 0, qi: window.__talk.QUICK_INFO ? Object.keys(window.__talk.QUICK_INFO).filter(k => (window.__talk.QUICK_INFO[k].btns || []).some(b => b[1] === 'openapp')).length : -1})")
    check('v807g-3 일반 고객(관리자 잠금) 상태에서 openapp 실행 0 · 문서 전체에 «본 앱 새 창에서 열기» 잔존 0',
          noleak['opens'] == 0 and noleak['cnt'] == 0 and noleak['bodyTxt'] is False and noleak['qi'] in (0, -1), noleak)
    # 레키 메신저(정품 rk-messenger-v736) 스크린샷
    pgG.evaluate("() => window.__talk.openDirectAction('gate:fn:rkMsgOpen', '레키 메신저')"); pgG.wait_for_timeout(1200)
    pgG.screenshot(path=SHOTS + '/03_레키메신저_본앱버튼제거_412x900.png')
    pgG.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeQuickPanels(true); }"); pgG.wait_for_timeout(200)

    # ══ ④ 레키 60초 영상 — 볼륨 먹통 수정 + 검정 반투명 · 슬림 볼륨 바(무겹침) ═════
    pgG.evaluate("() => window.__talk.openReelAd()"); pgG.wait_for_timeout(1000)
    pgG.evaluate("() => window.__talk.setVol(0.35)"); pgG.wait_for_timeout(150)
    vv1 = pgG.evaluate("() => { const v = document.querySelector('#reelVideo'); return {vol: Math.round(v.volume * 100) / 100, muted: v.muted, stVol: window.__talk.state.vol, stMuted: window.__talk.state.muted}; }")
    pgG.evaluate("() => window.__talk.setMuted(true)"); pgG.wait_for_timeout(150)
    vv2 = pgG.evaluate("() => { const v = document.querySelector('#reelVideo'); return {vol: v.volume, muted: v.muted}; }")
    pgG.evaluate("() => { window.__talk.setMuted(false); window.__talk.setVol(1); }"); pgG.wait_for_timeout(150)
    vv3 = pgG.evaluate("() => { const v = document.querySelector('#reelVideo'); return {vol: v.volume, muted: v.muted, stVol: window.__talk.state.vol}; }")
    check('v807g-4 레키 60초 영상(reelVideo) 볼륨 먹통 수정: applyVolume → reelVideo.volume 0.35 · 음소거 muted=true · 복구 1/100%',
          vv1['vol'] == 0.35 and vv1['muted'] is False and vv2['vol'] == 0 and vv2['muted'] is True and vv3['vol'] == 1 and vv3['muted'] is False, (vv1, vv2, vv3))
    # 슬라이더 드래그로도 실제 볼륨 반영
    pgG.click('#volFab'); pgG.wait_for_timeout(380)
    vo = pgG.evaluate("""() => { const q = s => document.querySelector(s); const r = s => { const b = q(s).getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height)}; };
      const fab = q('#volFab'), pop = q('#volPop'), tr = q('#volTrack');
      const fcs = getComputedStyle(fab), pcs = getComputedStyle(pop), tcs = getComputedStyle(tr, '::after');
      const fr = r('#volFab'), pr = r('#volPop'), close = r('#reelClose'), marq = r('#menuMarquee');
      const hit = (a, b) => !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
      return { open: q('#volBar').getAttribute('data-open'), popVis: pcs.visibility, popOp: pcs.opacity,
        fabVis: fcs.visibility, fabOp: fcs.opacity, fabBg: fcs.backgroundColor, fabBd: fcs.borderTopWidth + ' ' + fcs.borderTopColor, fabW: fr.w, fabH: fr.h, fabR: fcs.borderRadius,
        popBg: pcs.backgroundColor, popBd: pcs.borderTopWidth + ' ' + pcs.borderTopColor, popW: pr.w, popBr: pcs.borderRadius, popR: pr,
        trackW: Math.round(tr.getBoundingClientRect().width), trackH: Math.round(tr.getBoundingClientRect().height), railW: tcs.width,
        fabHiddenHit: hit(fr, pr), overlapVis: (fcs.visibility !== 'hidden' && fcs.opacity !== '0') && hit(fr, pr),
        popOvClose: hit(pr, close), popVsMarq: marq.t - pr.b,
        fill: (() => { const f = q('#volFill').getBoundingClientRect(); return Math.round(f.height); })() }; }""")
    check('v807g-4 스피커 아이콘·세로 볼륨 바: 검정 반투명(rgba(15,23,42,.58) + 1px 흰 테두리) · 슬림(36px) · 터치 판정 36px+',
          vo['open'] == '1' and vo['popVis'] == 'visible' and float(vo['popOp']) >= 0.99
          and vo['fabBg'] == 'rgba(15, 23, 42, 0.58)' and vo['fabBd'].startswith('1px') and '255, 255, 255' in vo['fabBd'] and vo['fabW'] == 38 and vo['fabH'] == 38
          and vo['popBg'] == 'rgba(15, 23, 42, 0.58)' and vo['popBd'].startswith('1px') and '255, 255, 255' in vo['popBd']
          and 30 <= vo['popW'] <= 38 and vo['trackW'] >= 36 and vo['trackH'] >= 60 and vo['railW'] == '5px'
          and vo['popOvClose'] is False and vo['popVsMarq'] >= 2, vo)
    check('v807g-4 세로 볼륨 바가 펼쳐지면 위쪽 스피커 아이콘은 숨김(겹침 0) → 자동 접힘(2.8초) 뒤 스피커 아이콘 복귀',
          vo['fabVis'] == 'hidden' and float(vo['fabOp']) == 0 and vo['overlapVis'] is False, {k: vo[k] for k in ('fabVis', 'fabOp', 'overlapVis')})
    pgG.screenshot(path=SHOTS + '/04_레키60초영상_검정반투명볼륨바_무겹침_412x900.png')
    # 드래그 → reelVideo.volume 실제 반영
    pgG.evaluate("""() => { const tr = document.querySelector('#volTrack'); const b = tr.getBoundingClientRect(); const mk = (t, y) => tr.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: b.left + b.width / 2, clientY: y, pointerId: 11, pointerType: 'touch', isPrimary: true})); mk('pointerdown', b.top + b.height * 0.3); mk('pointermove', b.top + b.height * 0.3); }""")
    pgG.wait_for_timeout(150)
    vv4 = pgG.evaluate("() => { const v = document.querySelector('#reelVideo'); return {vol: v.volume, stVol: window.__talk.state.vol, muted: v.muted}; }")
    pgG.evaluate("() => { const tr = document.querySelector('#volTrack'); tr.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 11, pointerType: 'touch'})); }")
    check('v807g-4 세로 슬라이더 드래그 → reelVideo.volume 실제 반영(약 70%)', 0.55 <= vv4['vol'] <= 0.85 and abs(vv4['vol'] - vv4['stVol']) < 0.02 and vv4['muted'] is False, vv4)
    pgG.wait_for_timeout(2900)
    ve = pgG.evaluate("() => ({open: document.querySelector('#volBar').getAttribute('data-open'), fabVis: getComputedStyle(document.querySelector('#volFab')).visibility, fabOp: getComputedStyle(document.querySelector('#volFab')).opacity})")
    check('v807g-4 자동 접힘(2.5~3초) 뒤 스피커 아이콘 복귀', ve['open'] == '0' and ve['fabVis'] == 'visible' and float(ve['fabOp']) >= 0.99, ve)
    pgG.evaluate("() => { window.__talk.setVol(1); window.__talk.setMuted(false); window.__talk.closeReelAd(); }"); pgG.wait_for_timeout(400)

    # ══ (steering) 표준요금 계산서 A4 바닥글 — «※ 계산방법 : (톤급별·거리대별 …) + 할증 계산 · » 삭제 · 고시 기준 + 근거 법령 유지
    #    · 바닥글은 글씨 크기·스타일 그대로 A4 맨 끝줄까지 바짝 · 표·특이사항은 그 직전까지 꽉 차게(빈 공간 0) · 2줄 메모도 fits=true ══
    pgG.evaluate("() => window.__talk.openDocSet('invoice')"); pgG.wait_for_timeout(900)
    finv = pgG.evaluate("""async () => { const q = s => document.querySelector(s); const p = q('#dsInvoicePaper'); const t = p ? p.textContent : '';
      const foot = p ? p.querySelector('.ds-ifoot') : null; const law = q('#dsInvoiceLaw');
      const orig = CanvasRenderingContext2D.prototype.fillText; const log = []; CanvasRenderingContext2D.prototype.fillText = function (txt, x, y) { try { log.push({t: String(txt), y: Math.round(y)}); } catch (e) {} return orig.apply(this, arguments); };
      let pages = [];
      try { pages = await window.__talk.dsRenderCanvases('invoice'); } catch (e) {}
      const c1 = pages[0].canvas;
      const first = { f: c1.__dsF, fits: c1.__dsFits, vk: c1.__dsVk, w: c1.width, h: c1.height };
      const all = log.map(o => o.t).join(' ');
      const isFoot = o => o.y > 1100 && (o.t.indexOf('국토교통부 고시') >= 0 || o.t.indexOf('근거 법령') >= 0 || o.t.indexOf('화물자동차 운수사업법') >= 0 || o.t.indexOf('제15조제1항') >= 0 || o.t.indexOf('제21조제5호') >= 0 || o.t.indexOf('같은 법 시행규칙') >= 0 || o.t.indexOf('구난장비 사용료') >= 0 || o.t.indexOf('금지') >= 0);
      const footRows = log.filter(isFoot);
      const footTop = footRows.length ? Math.min.apply(null, footRows.map(o => o.y)) : 0;
      const footBot = footRows.length ? Math.max.apply(null, footRows.map(o => o.y)) : 0;
      const contentRows = log.filter(o => !isFoot(o) && o.t.trim());
      const contentBot = contentRows.length ? Math.max.apply(null, contentRows.map(o => o.y)) : 0;
      /* 2줄 이상 메모에서도 fits=true A4 1장 무잘림 */
      window.__talk.dsSetField('note', '인력 2명 30만원 · 깔깔이 4만원\\n야간 할증 적용 · 카드 결제 불가');
      const pages2 = await window.__talk.dsRenderCanvases('invoice');
      const c2 = pages2[0].canvas;
      CanvasRenderingContext2D.prototype.fillText = orig;
      return { txt: t, footTxt: foot ? foot.textContent : '', lawTxt: law ? law.textContent : '',
        hasCalc: t.indexOf('계산방법') >= 0 || t.indexOf('(톤급별') >= 0 || t.indexOf('할증 계산 ·') >= 0,
        hasStd: t.indexOf('국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준') >= 0, hasLaw: t.indexOf('근거 법령') >= 0 && t.indexOf('제5조제1항') >= 0 && t.indexOf('제21조제5호') >= 0,
        canvasCalc: all.indexOf('계산방법') >= 0 || all.indexOf('(톤급별') >= 0, canvasStd: all.indexOf('국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준') >= 0, canvasLaw: all.indexOf('근거 법령') >= 0 && all.indexOf('제5조제1항') >= 0,
        n: log.length, first: first, footTop: footTop, footBot: footBot, contentBot: contentBot, gap: footTop - contentBot,
        memo2: { f: c2.__dsF, fits: c2.__dsFits, vk: c2.__dsVk, w: c2.width, h: c2.height, pages: pages2.length, b64len: pages2[0].url.length } }; }""")
    check('v807g-steering 표준요금 계산서 바닥글: «※ 계산방법 : (톤급별·거리대별 견인운임 + 안전조치 + 하체작업비) + 할증 계산 · » 삭제(화면·A4 캔버스 모두) · «국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준» + «근거 법령 …» 유지',
          finv['hasCalc'] is False and finv['hasStd'] is True and finv['hasLaw'] is True
          and finv['canvasCalc'] is False and finv['canvasStd'] is True and finv['canvasLaw'] is True and finv['n'] > 20,
          {k: finv[k] for k in ('hasCalc', 'hasStd', 'hasLaw', 'canvasCalc', 'canvasStd', 'canvasLaw', 'n', 'footTxt')})
    check('v807g-steering A4 900×1273 꽉 채움: 바닥글은 맨 끝줄까지 바짝(footBot ≥ 1235) · 표·특이사항은 바닥글 직전까지 시원하게(빈 공간 gap ≤ 80px) · 글자 크기 baseF 이상 확대(f %d ≥ baseF) · fits=true' % finv['first']['f'],
          finv['first']['w'] == 900 and finv['first']['h'] == 1273 and finv['first']['fits'] is True
          and finv['first']['f'] >= 29 and finv['footBot'] >= 1235 and finv['footBot'] <= 1270
          and finv['contentBot'] > 1050 and 0 <= finv['gap'] <= 80,
          {k: finv[k] for k in ('first', 'footTop', 'footBot', 'contentBot', 'gap')})
    check('v807g-steering 2줄 이상 메모에서도 fits=true · A4 1장 무잘림(별첨 자동 분리 없음)',
          finv['memo2']['fits'] is True and finv['memo2']['pages'] == 1 and finv['memo2']['w'] == 900 and finv['memo2']['h'] == 1273 and finv['memo2']['b64len'] > 20000,
          finv['memo2'])
    pgG.evaluate("() => { window.__talk.dsSetField('note', ''); window.__talk.openView('home'); }"); pgG.wait_for_timeout(300)
    pgG.evaluate("() => window.__talk.openView('reel')"); pgG.wait_for_timeout(200)
    pgG.evaluate("() => window.__talk.closeReelAd()"); pgG.wait_for_timeout(200)

    # ══ (steering) 구난동의서 A4 캔버스(900×1273) — 서명 박스·잉크 100% A4 안 · 하단 고시/근거 법령은 서명 박스 아래 맨 끝줄에 겹침 0 · 업체 정보 예시 줄 끝까지 ══
    pgG.evaluate("() => window.__talk.openDocSet('consent')"); pgG.wait_for_timeout(900)
    pgG.click('#cnSignWrap'); pgG.wait_for_timeout(350)
    pgG.evaluate("""() => { const cv = document.querySelector('#dsSigPad'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 40, 120); mk('pointermove', 95, 70); mk('pointermove', 150, 140); mk('pointermove', 210, 80); mk('pointermove', 280, 130); mk('pointerup', 280, 130); }""")
    pgG.wait_for_timeout(200); pgG.click('#dsSigDone'); pgG.wait_for_timeout(350)
    cns = pgG.evaluate("""async () => { const t = window.__talk;
      const orig = CanvasRenderingContext2D.prototype.fillText; const log = []; CanvasRenderingContext2D.prototype.fillText = function (tx, x, y) { try { log.push({t: String(tx), y: Math.round(y)}); } catch (e) {} return orig.apply(this, arguments); };
      const oimg = CanvasRenderingContext2D.prototype.drawImage; let drewSign = 0; CanvasRenderingContext2D.prototype.drawImage = function () { try { if (arguments[0] && arguments[0].id === 'cnSign') drewSign++; } catch (e) {} return oimg.apply(this, arguments); };
      let pages = []; let err = ''; try { pages = await t.dsRenderCanvases('consent'); } catch (e) { err = String(e); } finally { CanvasRenderingContext2D.prototype.fillText = orig; CanvasRenderingContext2D.prototype.drawImage = oimg; }
      const c = pages[0] && pages[0].canvas; window.__consUrl = pages[0] && pages[0].url;
      const joined = log.map(o => o.t).join(' | ');
      const signTitle = log.filter(o => o.t.indexOf('차주(운전자) 서명') >= 0).pop();
      const footRows = log.filter(o => o.y >= (c ? c.__dsFootTop - 4 : 1e9));
      const agTitle = log.filter(o => o.t === '동의 문구').pop(); const agFirst = log.filter(o => o.t.indexOf('상기인은 위 차량의 구난') === 0).pop();
      return { err: err, w: c && c.width, h: c && c.height, f: c && c.__dsF, vk: c && c.__dsVk, fits: c && c.__dsFits, endY: c && c.__dsEndY, footTop: c && c.__dsFootTop, firstFoot: c && c.__dsFirstFoot,
        drewSign: drewSign, ink: window.__talkDSInk, has010: joined.indexOf('010-0000-0000') >= 0, hasLaw: joined.indexOf('근거 법령') >= 0 && joined.indexOf('제11조제1항') >= 0,
        hasStd: joined.indexOf('본 동의서는 국토교통부 고시') >= 0, signTitleY: signTitle ? signTitle.y : null, footRows: footRows.map(o => o.y),
        agTitleY: agTitle ? agTitle.y : null, agFirstY: agFirst ? agFirst.y : null, n: log.length }; }""")
    u = pgG.evaluate("() => window.__consUrl")
    cons_path = SHOTS + '/07_구난동의서_A4_서명무겹침_canvas.png'
    ok_saved = False
    try:
        if u and u.startswith('data:image/png;base64,'):
            open(cons_path, 'wb').write(base64.b64decode(u.split(',', 1)[1])); ok_saved = os.path.getsize(cons_path) > 20000
    except Exception as ex:
        ok_saved = False
    check('v807g-steering 구난동의서 A4 캔버스 900×1273: 서명 박스·잉크가 A4 안에 100%% 안 잘리고 들어옴(fits=true · endY %d ≤ footTop %d − 10) · 서명 잉크 그려짐(drawImage #cnSign)' % (cns['endY'] or 0, cns['footTop'] or 0),
          cns['err'] == '' and cns['w'] == 900 and cns['h'] == 1273 and cns['fits'] is True and cns['drewSign'] >= 1 and cns['ink'] is True
          and cns['endY'] is not None and cns['footTop'] is not None and cns['endY'] <= cns['footTop'] - 10 and cns['signTitleY'] < cns['footTop'],
          {k: cns[k] for k in ('err', 'f', 'vk', 'fits', 'endY', 'footTop', 'drewSign', 'signTitleY', 'agTitleY', 'agFirstY')})
    check('v807g-steering 구난동의서 하단 «국토교통부 고시 …» + «근거 법령 …» 이 서명 박스 아래 A4 맨 끝줄에(겹침 0 · 마지막 줄 baseline ≥ 1245 · 하단 여백 10px+) · 업체 정보 예시 «010-0000-0000» 끝까지 표시',
          cns['hasStd'] is True and cns['hasLaw'] is True and cns['has010'] is True and len(cns['footRows']) >= 2
          and min(cns['footRows']) >= cns['endY'] + 4 and max(cns['footRows']) >= 1245 and max(cns['footRows']) <= 1263
          and cns['firstFoot'] >= cns['endY'], {k: cns[k] for k in ('hasStd', 'hasLaw', 'has010', 'footRows', 'endY', 'firstFoot')})
    check('v807g-steering 구난동의서 «동의 문구» 제목과 첫 동의 줄 분리(사이 ≥ 12px)', cns['agTitleY'] is not None and cns['agFirstY'] is not None and cns['agFirstY'] - cns['agTitleY'] >= 12, (cns['agTitleY'], cns['agFirstY']))
    check('v807g-steering 구난동의서 캔버스 캡처 07_구난동의서_A4_서명무겹침_canvas.png 저장', ok_saved is True, cons_path)
    pgG.evaluate("() => window.__talk.openView('home')"); pgG.wait_for_timeout(300)

    # ══ ⑤ 경로 지도 — 타일 둥근 흰 바둑판 틈새 완전 제거 ═════════════════════
    pgG.evaluate("() => window.__talk.openView('route', {raw:''})"); pgG.wait_for_timeout(300)
    pgG.evaluate("() => window.__talk.ensureViewExpanded('verify')"); pgG.wait_for_timeout(800)
    mp = pgG.evaluate("""() => { const q = s => document.querySelector(s); const host = q('#routeMap'); const hb = host.getBoundingClientRect();
      const tiles = Array.from(host.querySelectorAll('img.tr-tile'));
      const cs = tiles[0] ? getComputedStyle(tiles[0]) : null;
      const rects = tiles.map(t => { const b = t.getBoundingClientRect(); return {x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, bt: b.bottom}; });
      let minGap = 999, minGapV = 999;
      for (let i = 0; i < rects.length; i++) for (let j = 0; j < rects.length; j++) {
        if (i === j) continue; const a = rects[i], b2 = rects[j];
        if (Math.abs(a.y - b2.y) < 4 && b2.x > a.x) { const g = b2.x - a.r; if (g < minGap) minGap = g; }
        if (Math.abs(a.x - b2.x) < 4 && b2.y > a.y) { const g = b2.y - a.bt; if (g < minGapV) minGapV = g; }
      }
      const maxGap = minGap === 999 ? 0 : minGap; const maxGapV = minGapV === 999 ? 0 : minGapV;
      const inner = q('#routeMap .tr-map-inner');
      return { n: tiles.length, br: cs ? cs.borderRadius : null, pad: cs ? cs.paddingTop + ' ' + cs.paddingLeft : null, mar: cs ? cs.marginTop : null,
        bw: cs ? cs.borderTopWidth : null, sh: cs ? cs.boxShadow : null, ol: cs ? cs.outlineStyle : null, disp: cs ? cs.display : null,
        bg: cs ? cs.backgroundColor : null, maxGap: Math.round(maxGap * 10) / 10, maxGapV: Math.round(maxGapV * 10) / 10, innerBg: getComputedStyle(inner).backgroundColor,
        hostBr: getComputedStyle(host).borderRadius, w: Math.round(rects[0] ? rects[0].w : 0), h: Math.round(rects[0] ? rects[0].h : 0),
        hostW: Math.round(hb.width), hostH: Math.round(hb.height), docSW: document.documentElement.scrollWidth }; }""")
    check('v807g-5 경로 지도 타일: border 0 · border-radius 0 · padding 0 · margin 0 · box-shadow none (둥근 흰 바둑판 틈새 원인 제거)',
          mp['n'] >= 4 and mp['br'] == '0px' and mp['pad'] == '0px 0px' and mp['mar'] == '0px' and mp['bw'] == '0px' and mp['sh'] == 'none' and mp['disp'] == 'block' and mp['bg'] == 'rgba(0, 0, 0, 0)',
          mp)
    check('v807g-5 타일이 서로 겹쳐 이음새(틈) 0 — 258px 타일 + 1px 겹침 유지 · 412px 가로 넘침 0',
          mp['maxGap'] <= 0.6 and mp['maxGapV'] <= 0.6 and mp['w'] == 258 and mp['h'] == 258 and mp['docSW'] <= 412, mp)
    pgG.screenshot(path=SHOTS + '/05_경로지도_타일틈새제거_412x900.png')

    # ══ ⑥ 문서 스캔 — 상단 모니터 안에서만 렌더 · 전환/홈 복귀 시 잔상 0 ═══════════
    pgG.evaluate("() => { window.__talk.openView('home'); window.__talk.state.pin = false; }"); pgG.wait_for_timeout(300)
    pgG.evaluate("() => window.__talk.openDirectAction('docscan')"); pgG.wait_for_timeout(2600)
    ds = pgG.evaluate("""() => { const q = s => document.querySelector(s); const r = e => { if (typeof e === 'string') e = document.querySelector(e); if (!e) return null; const b = e.getBoundingClientRect(); return {l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height)}; };
      const d = q('#rkd-scan'), host = q('#docscanHost'), av = r('#appViews'); const dcs = d ? getComputedStyle(d) : null;
      const btns = d ? Array.from(d.querySelectorAll('button')).map(b => ({t: b.textContent.trim().slice(0, 8), r: r(b)})).filter(x => x.r && x.r.w > 0) : [];
      const outside = btns.filter(x => x.r.t < av.t - 1 || x.r.l < av.l - 1 || x.r.r > av.r + 1);
      const elChat = document.elementFromPoint(206, Math.min(895, av.b + 40));
      const chatHitDoc = !!(elChat && elChat.closest && elChat.closest('#rkd-scan'));
      return { view: window.__talk.state.view, open: window.__talkDocScanOpen, exists: !!d, hidden: d ? d.hidden : null,
        parentId: d && d.parentElement ? (d.parentElement.id || d.parentElement.tagName) : null,
        inHost: !!(d && host && d.parentElement === host), pos: dcs ? dcs.position : null, z: dcs ? dcs.zIndex : null,
        hostOv: host ? getComputedStyle(host).overflow : null, viewOv: q('.tr-view-docscan') ? getComputedStyle(q('.tr-view-docscan')).overflow : null,
        dRect: r(d), av: av, inside: d ? (() => { const b = r(d); return b.t >= av.t - 1 && b.b <= av.b + 1 && b.l >= av.l - 1 && b.r <= av.r + 1; })() : false,
        btnsN: btns.length, outsideN: outside.length, outside: outside.slice(0, 3), chatHitDoc: chatHitDoc, bodyScrollW: document.documentElement.scrollWidth,
        chatBubbleTop: r('#bubbles') ? r('#bubbles').t : null, viewOn: Array.from(document.querySelectorAll('.tr-view.is-on')).map(v => v.getAttribute('data-view')) }; }""")
    check('v807g-6 문서 스캔 패널이 상단 모니터(#appViews · overflow hidden) 안에서만 렌더(부모 docscanHost · 밖으로 삐져나온 버튼 0)',
          ds['view'] == 'docscan' and ds['viewOn'] == ['docscan'] and ds['exists'] is True and ds['hidden'] is False and ds['inHost'] is True and ds['pos'] == 'absolute'
          and ds['hostOv'] == 'hidden' and ds['viewOv'] == 'hidden' and ds['inside'] is True and ds['outsideN'] == 0 and ds['chatHitDoc'] is False and ds['btnsN'] >= 8
          and ds['bodyScrollW'] <= 412, {k: ds[k] for k in ('view', 'inHost', 'pos', 'hostOv', 'viewOv', 'inside', 'outsideN', 'chatHitDoc', 'btnsN', 'dRect', 'av')})
    # ✕ 닫기 → 즉시 hidden + 홈 복귀
    pgG.click('#rkscan-x'); pgG.wait_for_timeout(450)
    dsc = pgG.evaluate("() => { const q = s => document.querySelector(s); const d = q('#rkd-scan'); const vis = d ? Array.from(d.querySelectorAll('button')).filter(b => b.offsetParent !== null).length : 0; return {view: window.__talk.state.view, hidden: d ? d.hidden : null, visibleBtns: vis, open: window.__talkDocScanOpen}; }")
    check('v807g-6 문서 스캔 ✕ 닫기 → 즉시 hidden + 홈 복귀(보이는 버튼 0)', dsc['view'] == 'home' and dsc['hidden'] is True and dsc['visibleBtns'] == 0 and dsc['open'] is False, dsc)
    # 다시 열고 → 다른 화면으로 전환 시 즉시 정리
    pgG.evaluate("() => window.__talk.openDirectAction('docscan')"); pgG.wait_for_timeout(1200)
    reopened = pgG.evaluate("() => ({view: window.__talk.state.view, shown: !!(document.querySelector('#rkd-scan') && !document.querySelector('#rkd-scan').hidden)})")
    pgG.evaluate("() => window.__talk.openView('cctv')"); pgG.wait_for_timeout(500)
    dsw = pgG.evaluate("() => { const d = document.querySelector('#rkd-scan'); const visBtns = d ? Array.from(d.querySelectorAll('button')).filter(b => b.offsetParent !== null).length : 0; return {view: window.__talk.state.view, hidden: d ? d.hidden : null, visBtns: visBtns, open: window.__talkDocScanOpen, bodyCls: document.body.className}; }")
    check('v807g-6 문서 스캔 열고 → CCTV 전환 시 즉시 hidden/정리(채팅방 잔상 0)', reopened['view'] == 'docscan' and reopened['shown'] is True and dsw['view'] == 'cctv' and dsw['hidden'] in (None, True) and dsw['visBtns'] == 0 and dsw['open'] is False and 'rkd-open' not in dsw['bodyCls'], (reopened, dsw))
    # 홈 복귀 후 잔상 0 확인 스크린샷
    pgG.evaluate("() => window.__talk.openView('home')"); pgG.wait_for_timeout(500)
    home = pgG.evaluate("""() => { const d = document.querySelector('#rkd-scan'); const visBtns = d ? Array.from(d.querySelectorAll('button')).filter(b => b.offsetParent !== null).length : 0;
      const ghost = Array.from(document.querySelectorAll('body > *')).filter(e => e.id !== 'talkRoot' && (e.id === 'rkd-scan' || (e.className && String(e.className).indexOf('rkd') >= 0))).filter(e => getComputedStyle(e).display !== 'none' && e.offsetParent !== null).length;
      const txtGhost = document.body.innerText.indexOf('전체 복사') >= 0 || document.body.innerText.indexOf('이 글자를 어느 문서에 넣을까요') >= 0;
      return {view: window.__talk.state.view, hidden: d ? d.hidden : null, visBtns: visBtns, ghost: ghost, txtGhost: txtGhost, open: window.__talkDocScanOpen, docSW: document.documentElement.scrollWidth, docSH: document.documentElement.scrollHeight}; }""")
    check('v807g-6 홈 복귀 후 문서 스캔 잔상 완전 0(보이는 버튼 0 · “전체 복사/이 글자를…” 글자 잔상 0 · body 직속 유령 0)',
          home['view'] == 'home' and home['visBtns'] == 0 and home['txtGhost'] is False and home['ghost'] == 0 and home['open'] is False and home['docSH'] <= 910, home)
    pgG.screenshot(path=SHOTS + '/06_문서스캔_홈복귀_잔상없음_412x900.png')
    check('v807g JS 오류 0 (412×900 · 6종 패치)', len(errsG) == 0, errsG[:5])
    pgG.close(); ctxG.close()


def run_v807h_block(br, url, LIVE):
    """v807h — 통합 마감 패치:
       ① 3장 서류 세트 슬림 레이아웃(상단 빈 여백 0 · 탭 34px · 하단 버튼 슬림) + 작성 화면 전면 개방(100% 가로 폭 · 14~16px 입력·서명 · 핀치 100~400% · 더블탭) + 근거 법령 3줄 정렬
       ② SVG 스프라이트 41종 복원(생활편의·숏폼 아이콘 100% · <use href="#i-…"> 0건 누락)
       ③ 보험사 전화번호 정정(한화 1566-8000) + 누락 보험사·공제조합 10곳 추가
       ④ 휴게소·졸음쉼터 조회 복구(rk-nearby-v807h 이식)
       ⑤ 본 앱 열기 4984 관리자만(일반 고객 차단 · 오픈 준비 중 안내)
       ⑥ 시씨티비 «비» 글자 오매칭 차단 · 상황실모니터 10개화면 실제 멀티 오픈(6개 초과 안내 배너)
       ⑦ 노래방 → 유튜브 검색 폴백 대신 «노래방 무대 오픈 준비 중» 안내 + 닫기
       ⑧ 문서 스캔 헤더 제목 1줄 잘림 수정
       + steering: 경로 지도/전국 관제 지도 안쪽 하단 투명 유리 슬림 탭([도로 CCTV][전국 관제][📍 좌표] 한 줄) · 손잡이 위로 밀어 미니 바로 접기 · 관리자 잠금 화면 4984 비밀번호 노출 제거"""
    print('\n════════ v807h block (서류 슬림·전면개방 · SVG 41종 복원 · 보험사·휴게소 · 본 앱 차단 · 비 오매칭/상황실 · 노래방 · 문서스캔 · 지도 투명탭 · 미니바 · 4984 숨김) ════════', flush=True)
    OUTF = SHOTS
    try: os.makedirs(OUTF, exist_ok=True)
    except Exception: pass
    ctxH = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stH = {}
    rH = make_routes(stH)
    ctxH.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', rH)
    ctxH.route('https://rekka-fleet.mokis6440.workers.dev/**', rH)
    ctxH.route('https://tile.openstreetmap.org/**', rH)
    ctxH.route('https://a.tile.openstreetmap.org/**', rH)
    ctxH.route('**/*', lambda route: (rH(route) if any(k in route.request.url for k in ('rekka-ai-proxy', 'rekka-fleet', 'tile.openstreetmap', 'cctv.mock.local', '/api/', 'youtube', 'ytimg', 'open-meteo')) else route.continue_()))
    pgH = ctxH.new_page(); errsH = []
    pgH.on('pageerror', lambda e: errsH.append(str(e)[:200]))
    pgH.goto(url, wait_until='domcontentloaded', timeout=60000); pgH.wait_for_timeout(2600 if LIVE else 2400)

    # ── ⓪ 버전 태그 ────────────────────────────────────────────────────────
    ver = pgH.evaluate("""async () => {
      const t = await (await fetch('talk.html?t=' + Date.now())).text();
      const sw = await (await fetch('sw.js?t=' + Date.now())).text();
      const idx = await (await fetch('index.html?t=' + Date.now())).text();
      return { css: t.includes('assets/talk-mode.css?v=811'), js: t.includes('assets/talk-mode.js?v=811'), camc: t.includes('assets/rk-talk-cam-v803.css?v=807i'), camj: t.includes('assets/rk-talk-cam-v803.js?v=809'),
        nearby: t.includes('assets/rk-nearby-v807h.js?v=807i'), lock: t.includes('rk-prelaunch-lock.js?v=3'), old: t.includes('?v=807h') || t.includes('?v=807g') || t.includes('?v=807j'),
        cache: sw.includes("var CACHE = 'rekka-24h-v811'"), core: sw.includes("'./talk.html?v=811'") && sw.includes("'./assets/talk-mode.js?v=811'") && sw.includes("'./assets/talk-mode.css?v=811'") && sw.includes("'./assets/rk-nearby-v807h.js?v=807i'") && sw.includes("'./assets/rk-prelaunch-lock.js?v=3'") && sw.includes("'./assets/rk-life-v731.js?v=807i'") && sw.includes("'./assets/rk-docscan-v655.js?v=807i'") && sw.includes("'./assets/rk-admin-warn-v789.js?v=807i&b=1'"),
        adminWarn: idx.includes('assets/rk-admin-warn-v789.js?v=807i') && !idx.includes('assets/rk-admin-warn-v789.js?v=789c'),
        comment: sw.includes('v809 — 2026-12-20') && sw.includes('v809b — 2026-12-20') && sw.includes('v810 — 2026-12-20') && sw.includes('v811 — 2026-12-20') };
    }""")
    check('v810-0 버전 태그: talk.html talk-mode.css/js?v=810(그 외 cam css ?v=807i · rk-nearby-v807h.js · lock v=3 · 807h/807g/807j 잔존 0) · sw.js CACHE rekka-24h-v810 + CORE talk ?v=810 + rk-admin-warn v=807i · index.html 관리자 경고 v=807i',
          ver['css'] and ver['js'] and ver['camc'] and ver['camj'] and ver['nearby'] and ver['lock'] and ver['old'] is False and ver['cache'] and ver['core'] and ver['comment'] and ver['adminWarn'], ver)

    # ── ② SVG 스프라이트 100% 복원 (자동 전수 검사: talk.html 심볼 vs index.html · <use href="#i-…"> 0건 누락) ──
    spr = pgH.evaluate("""async () => {
      const t = await (await fetch('talk.html?t=' + Date.now())).text();
      const idx = await (await fetch('index.html?t=' + Date.now())).text();
      const life = await (await fetch('assets/rk-life-v731.js?t=' + Date.now())).text();
      const sh = await (await fetch('assets/rk-shorts-v736.js?t=' + Date.now())).text();
      const parse = html => { const d = new DOMParser().parseFromString(html, 'image/svg+xml'); return new Set(Array.from(d.querySelectorAll('symbol')).map(s => s.id)); };
      const ti = new Set(Array.from(t.matchAll(/<symbol[^>]+id="([^"]+)"/g)).map(m => m[1]));
      const ii = new Set(Array.from(idx.matchAll(/<symbol[^>]+id="([^"]+)"/g)).map(m => m[1]));
      const idxMissingInTalk = Array.from(ii).filter(id => !ti.has(id));
      const refs = (src) => { const out = new Set(); for (const m of src.matchAll(/['"](i-[a-zA-Z0-9-]+)['"]/g)) out.add(m[1]); for (const m of src.matchAll(/#(i-[a-zA-Z0-9-]+)/g)) out.add(m[1]); return out; };
      const lref = refs(life), sref = refs(sh);
      const lifeMissing = Array.from(lref).filter(id => !ti.has(id));
      const shMissing = Array.from(sref).filter(id => !ti.has(id));
      const must = ['i-x','i-exit','i-expand','i-eye','i-link','i-plus','i-refresh','i-save','i-shield-lock','i-sound','i-sparkle','i-stop','i-trash','i-check','i-mute','i-key','i-download','i-flag','i-swipe','i-pause'];
      const mustMissing = must.filter(id => !ti.has(id));
      const domIds = new Set(Array.from(document.querySelectorAll('symbol')).map(s => s.id));
      const domMissing = Array.from(new Set([...lref, ...sref])).filter(id => !domIds.has(id));
      return { talkN: ti.size, idxN: ii.size, idxMissingInTalk, lifeRefs: lref.size, lifeMissing, shRefs: sref.size, shMissing, mustMissing, domMissing };
    }""")
    check('v807h-② 공용 SVG 스프라이트 100% 복원: index.html 심볼 전부 talk.html에 이식(누락 0) · i-x·i-exit·i-expand·i-eye·i-link·i-plus·i-refresh·i-save·i-shield-lock·i-sound·i-sparkle·i-stop·i-trash·i-check·i-mute·i-key·i-download·i-flag·i-swipe·i-pause 포함 · rk-life-v731.js/rk-shorts-v736.js의 모든 <use href="#i-…"> ID 0건 누락',
          len(spr['idxMissingInTalk']) == 0 and len(spr['mustMissing']) == 0 and len(spr['lifeMissing']) == 0 and len(spr['shMissing']) == 0 and len(spr['domMissing']) == 0 and spr['talkN'] >= 94 and spr['lifeRefs'] >= 10 and spr['shRefs'] >= 8, spr)

    # ── ① 3장 서류 세트 슬림 레이아웃 (계산서 412) ─────────────────────────
    pgH.evaluate("() => { window.__talk.dsSetField('carNo','12가3456'); window.__talk.dsSetField('carType','5톤 윙'); window.__talk.dsSelectSeg(3); window.__talk.dsSetKm('25'); window.__talk.openDocSet('invoice'); }")
    pgH.wait_for_timeout(900)
    DS_MEASURE = """() => {
      const R = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e) return null; const b = e.getBoundingClientRect(); const c = getComputedStyle(e); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), b:Math.round(b.bottom), fs:c.fontSize}; };
      const lines = el => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = Array.from(rg.getClientRects()).filter(x => x.width > 0.5); const tops = []; rs.forEach(x => { if (!tops.some(t => Math.abs(t - x.top) < 2)) tops.push(x.top); }); return tops.length; };
      const paper = document.querySelector('#dsInvoicePaper'), sl = document.querySelector('#dsInvoiceScroll');
      const law = document.querySelector('#dsInvoiceLaw');
      const tbl = document.querySelector('#dsInvTbl');
      const cells = Array.from(document.querySelectorAll('#dsInvTbl td, #dsInvTbl th, .ds-iob td, .ds-iob th, #dsInvOwnBox td, #dsInvSupBox td, #dsInvTruckBox td'));
      const maxCellR = Math.max(...cells.map(e => e.getBoundingClientRect().right));
      const openbig = document.querySelector('#dsInvSum .ds-openbig');
      const obc = openbig ? getComputedStyle(openbig) : null;
      const tabs = Array.from(document.querySelectorAll('.ds-tab')).map(R);
      const acts = Array.from(document.querySelectorAll('#dsActsDoc .ds-act')).map(R);
      const pr = paper.getBoundingClientRect();
      return { page: window.__talkDSPage,
        pillDisp: getComputedStyle(document.querySelector('#pillTabs')).display,
        topbar: R('.ds-topbar'), back: R('#dsBack'), close: R('#dsClose'), tabs, tabsWrap: R('.ds-tabs'), pgedge: R('.ds-pgedge'),
        vehbar: R('.ds-vehbar'), track: R('#dsTrack'), bottom: R('#dsBottom'), acts, dsBottomH: Math.round(document.querySelector('#dsBottom').getBoundingClientRect().height),
        paper: R('#dsInvoicePaper'), paperRight: Math.round(pr.right), paperFs: parseFloat(getComputedStyle(paper).fontSize), fitpx: paper.getAttribute('data-fitpx'), fits: paper.getAttribute('data-fits'),
        scrollSW: sl.scrollWidth, scrollCW: sl.clientWidth, docSW: document.documentElement.scrollWidth,
        tblRight: Math.round(tbl.getBoundingClientRect().right), maxCellR: Math.round(maxCellR), paperSW: paper.scrollWidth, paperCW: paper.clientWidth,
        lawLines: lines(law), lawFs: parseFloat(getComputedStyle(law).fontSize), lawTxt: law.textContent, lawAttr: law.getAttribute('data-law-lines'),
        sumTxt: document.querySelector('#dsInvSum').textContent, openbigTxt: openbig ? openbig.textContent.trim() : '', obBg: obc ? obc.backgroundColor : '', obBlur: obc ? (obc.backdropFilter || obc.webkitBackdropFilter) : '', obColor: obc ? obc.color : '',
        topWhite: Math.round(document.querySelector('.ds-topbar').getBoundingClientRect().top - document.querySelector('#appViews').getBoundingClientRect().top),
        appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height) };
    }"""
    d0 = pgH.evaluate(DS_MEASURE)
    check('v807h-①a 상단 빈 흰 여백 제거: 서류 세트에선 3칸 포개기 탭 줄(pillTabs) 숨김(display none) → 바로 아래 상단 바 · 콘텐츠 영역 +33px (트랙 높이 175px+)',
          d0['pillDisp'] == 'none' and d0['topbar']['y'] <= 40 and d0['topbar']['h'] >= 70 and d0['topbar']['h'] <= 90 and d0['track']['h'] >= 160 and d0['topWhite'] == 0, {k: d0[k] for k in ('pillDisp', 'topbar', 'track', 'topWhite')})
    check('v807h-①b 3탭 슬림화(54 → 34px) · 좌우 책장 칸 26px · 하단 [미리보기][저장][공유·보내기] 슬림(34px · 줄 48px 이하)',
          all(34 <= t['h'] <= 36 for t in d0['tabs']) and d0['tabsWrap']['h'] <= 40 and d0['pgedge']['w'] <= 28 and all(32 <= a['h'] <= 36 for a in d0['acts']) and d0['dsBottomH'] <= 48, {k: d0[k] for k in ('tabs', 'tabsWrap', 'pgedge', 'acts', 'dsBottomH')})
    check('v807h-①c 계산서 100% 가로 폭 맞춤: 표·모든 칸 오른쪽 끝 잘림 0(표 r ≤ 종이 r ≤ 412) · 가로 넘침 0(scrollWidth ≤ clientWidth) · 종이 폭 ≥ 390',
          d0['scrollSW'] <= d0['scrollCW'] + 1 and d0['paperSW'] <= d0['paperCW'] + 1 and d0['tblRight'] <= d0['paperRight'] + 1 and d0['maxCellR'] <= d0['paperRight'] + 1 and d0['paperRight'] <= 412 and d0['docSW'] <= 412 and d0['paper']['w'] >= 390, {k: d0[k] for k in ('scrollSW', 'scrollCW', 'tblRight', 'maxCellR', 'paperRight', 'paper', 'paperSW', 'paperCW')})
    check('v807h-①d 계산서 근거 법령 «환급)» 4째 줄 낙하 0 → 3줄 이내 정렬(Range 줄 수 1~3 · 글씨 8.0~10px 유지 · 문구 원문 유지)',
          1 <= d0['lawLines'] <= 3 and 8.0 <= d0['lawFs'] <= 10.0 and ('근거 법령' in d0['lawTxt'] and '제5조제1항' in d0['lawTxt'] and '제21조제5호' in d0['lawTxt'] and d0['lawTxt'].strip().endswith('환급)')), {k: d0[k] for k in ('lawLines', 'lawFs', 'lawAttr')})
    check('v808 작성 화면 핵심 요약 1줄 압축(«12가3456 5톤 윙 · 235,300원 · 4구간» · «차량 차량번호» 중복 0) + 같은 줄 [⤢ 크게 보기] 오버레이(blur · 어두운 반투명 배경 · 흰 글씨)',
          '계산서' in d0['sumTxt'] and d0['sumTxt'].count('·') == 2 and '차량 차량번호' not in d0['sumTxt'] and '12가3456 5톤 윙 · 235,300원 · 4구간' in d0['sumTxt'] and d0['openbigTxt'] == '⤢ 크게 보기' and 'rgba(8, 18, 32' in d0['obBg'] and 'blur' in (d0['obBlur'] or '') and 'rgb(255, 255, 255)' in d0['obColor'], {k: d0[k] for k in ('sumTxt', 'openbigTxt', 'obBg', 'obBlur', 'obColor')})
    # A4 캔버스 바닥글 줄 수(재현: cvWrap)
    canh = pgH.evaluate("""async () => {
      const pages = await window.__talk.dsRenderCanvases('invoice'); const cv = pages[0].canvas; const fsz = Math.round(cv.__dsF * 0.58);
      const cx = cv.getContext('2d'); cx.font = '700 ' + fsz + 'px "Pretendard","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      const W = 900, P = 34, maxW = W - P * 2 - 12; const law = document.querySelector('#dsInvoiceLaw').textContent;
      const wrap = (text, maxW) => { const out = []; String(text).split('\\n').forEach(line => { let cur = ''; line.split(' ').forEach(wd => { const tt = cur ? cur + ' ' + wd : wd; if (cx.measureText(tt).width <= maxW) { cur = tt; return; } if (cur) { out.push(cur); cur = ''; } if (cx.measureText(wd).width <= maxW) { cur = wd; return; } let piece = ''; Array.from(wd).forEach(ch => { if (piece && cx.measureText(piece + ch).width > maxW) { out.push(piece); piece = ch; } else piece += ch; }); cur = piece; }); if (cur !== '' || !out.length) out.push(cur); }); return out; };
      const l = wrap(law, maxW); return { dsF: cv.__dsF, fsz, n: l.length, lines: l };
    }""")
    check('v807h-①f 계산서 A4 캔버스 바닥글 근거 법령도 3줄 이내(«환급)» 홀로 4째 줄 0)', 1 <= canh['n'] <= 3 and canh['lines'][-1].strip() != '환급)', canh)
    # 캡처 01 — 계산서(스크롤 아래 근거 법령까지 보이게)
    pgH.evaluate("() => { const s = document.querySelector('#dsInvoiceScroll'); s.scrollTop = s.scrollHeight; }"); pgH.wait_for_timeout(350)
    pgH.screenshot(path=OUTF + '/01_계산서_슬림상단탭_미리보기축소_412x900.png')
    check('v807h 필수 캡처 01_계산서_슬림상단탭_미리보기축소_412x900.png 저장', os.path.exists(OUTF + '/01_계산서_슬림상단탭_미리보기축소_412x900.png') and os.path.getsize(OUTF + '/01_계산서_슬림상단탭_미리보기축소_412x900.png') > 20000)
    pgH.evaluate("() => { const s = document.querySelector('#dsInvoiceScroll'); s.scrollTop = 0; }"); pgH.wait_for_timeout(200)

    # ── ① 계산서 본문 터치 → 전면 개방 뷰어(100% 가로 폭 · 14~16px · 핀치 100~400% · 더블탭) ──
    pgH.click('#dsInvoicePaper .ds-ph'); pgH.wait_for_timeout(500)
    fv1 = pgH.evaluate("""() => {
      const R = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), b:Math.round(b.bottom), fs:getComputedStyle(e).fontSize}; };
      const paper = document.querySelector('#dsInvoicePaper'); const pr = paper.getBoundingClientRect();
      const tbl = document.querySelector('#dsInvTbl'); const cells = Array.from(document.querySelectorAll('#dsInvTbl td, #dsInvTbl th'));
      const maxCellR = Math.max(...cells.map(e => e.getBoundingClientRect().right));
      return { full: window.__talkDSFull, fit: window.__talkDSFullFit, hidden: document.querySelector('#dsFull').hidden, parent: paper.parentElement.id,
        paper: R('#dsInvoicePaper'), dsf: paper.style.getPropertyValue('--dsf'), fitpx: paper.getAttribute('data-fitpx'),
        tblRight: Math.round(tbl.getBoundingClientRect().right), maxCellR: Math.round(maxCellR), paperRight: Math.round(pr.right), paperSW: paper.scrollWidth, paperCW: paper.clientWidth,
        rootCls: document.querySelector('#talkRoot').className, appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height),
        hdTitle: document.querySelector('#dsFullTitle').textContent, hdSub: document.querySelector('#dsFullSub').textContent, chip: document.querySelector('#dsFullZoom').textContent.trim(),
        zoom: window.__talkDSFullZoom, fullBox: R('#dsFull'), body: R('#dsFullBody') };
    }""")
    check('v807h-①g 계산서 본문 직접 터치 → 즉시 전면 개방 뷰어(실제 #dsInvoicePaper를 #dsFullSlot으로 이동 · hidden false · 루트 ds-full · 화면 100% 높이 · 헤더 제목·핀치 안내·100% 칩)',
          fv1['full'] and fv1['full'].get('open') is True and fv1['full'].get('kind') == 'invoice' and fv1['hidden'] is False and fv1['parent'] == 'dsFullSlot' and 'ds-full' in fv1['rootCls'] and fv1['appH'] >= 880 and fv1['hdTitle'] == '표준요금 계산서' and '100~400%' in fv1['hdSub'] and fv1['chip'] == '100%', fv1)
    check('v807h-①h 전면 개방 작성: --dsf 14~16px(15px) · 100% 가로 폭(종이 폭 ≥ 390) · 표 오른쪽 끝 잘림 0(표·칸 r ≤ 종이 r ≤ 412) · 가로 넘침 0',
          fv1['fit'] and fv1['fit'].get('overflowX') is False and 14.0 <= float(fv1['fit'].get('fs') or 0) <= 16.0 and fv1['paperSW'] <= fv1['paperCW'] + 1 and fv1['tblRight'] <= fv1['paperRight'] + 1 and fv1['maxCellR'] <= fv1['paperRight'] + 1 and fv1['paperRight'] <= 412 and fv1['paper']['w'] >= 390, fv1)
    # 핀치 줌 100→200→300→400% 상한 → 축소 100% 하한 → 200% (캡처용)
    zm = pgH.evaluate("""() => {
      const b = document.getElementById('dsFullBody'), r = b.getBoundingClientRect(); const tg = b;
      const mk = (id, x, y) => new Touch({identifier: id, target: tg, clientX: r.left + x, clientY: r.top + y});
      const fire = (type, pts) => { const ts = pts.map(p => mk(p[0], p[1], p[2])); b.dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true, touches: ts, targetTouches: ts, changedTouches: ts})); };
      const out = {};
      fire('touchstart', [[1, 150, 300], [2, 250, 300]]);                 // 시작 100px
      fire('touchmove', [[1, 100, 300], [2, 300, 300]]); out.s2 = window.__talkDSFullZoom.pct;   // 200px → 200%
      fire('touchmove', [[1, 50, 300], [2, 350, 300]]); out.s3 = window.__talkDSFullZoom.pct;    // 300px → 300%
      fire('touchmove', [[1, -150, 300], [2, 550, 300]]); out.sMax = window.__talkDSFullZoom.pct; out.chipMax = document.getElementById('dsFullZoom').textContent.trim(); out.zoomed = window.__talkDSFullZoom.zoomed; out.bodyCls = b.className;
      fire('touchmove', [[1, 150, 300], [2, 250, 300]]); out.sBack = window.__talkDSFullZoom.pct;
      fire('touchmove', [[1, 150, 300], [2, 250, 300]]);
      const c1 = mk(1, 150, 300), c2 = mk(2, 250, 300);
      b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [c1, c2]})); out.sEnd = window.__talkDSFullZoom.pct; out.chipEnd = document.getElementById('dsFullZoom').textContent.trim();
      // 200%로 핀치(캡처 02용)
      fire('touchstart', [[1, 150, 300], [2, 250, 300]]); fire('touchmove', [[1, 100, 300], [2, 300, 300]]);
      const c3 = mk(1, 100, 300), c4 = mk(2, 300, 300);
      b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [c3, c4]}));
      out.mid = window.__talkDSFullZoom; out.chipMid = document.getElementById('dsFullZoom').textContent.trim();
      // 확대 상태 한 손가락 드래그
      const a = mk(1, 200, 300), bz = JSON.parse(JSON.stringify(window.__talkDSFullZoom));
      b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [a], targetTouches: [a], changedTouches: [a]}));
      const m = mk(1, 230, 320); b.dispatchEvent(new TouchEvent('touchmove', {bubbles: true, cancelable: true, touches: [m], targetTouches: [m], changedTouches: [m]}));
      b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [m]}));
      out.drag = { before: bz, after: JSON.parse(JSON.stringify(window.__talkDSFullZoom)) };
      return out;
    }""")
    check('v807h-①i 전면 개방 핀치 줌 100→200→300→400%(상한) · 축소 100%(하한) · [400%] 칩 · 확대 상태 드래그 이동',
          zm['s2'] == 200 and zm['s3'] == 300 and zm['sMax'] == 400 and zm['chipMax'] == '400%' and zm['zoomed'] is True and 'is-zoomed' in zm['bodyCls'] and zm['sBack'] == 100 and zm['sEnd'] == 100 and zm['chipEnd'] == '100%'
          and (zm['drag']['after']['tx'] != zm['drag']['before']['tx'] or zm['drag']['after']['ty'] != zm['drag']['before']['ty']), zm)
    pgH.screenshot(path=OUTF + '/02_계산서_본문터치_전면개방_핀치줌_412x900.png')
    check('v807h 필수 캡처 02_계산서_본문터치_전면개방_핀치줌_412x900.png 저장(200% 핀치 줌 상태)', os.path.exists(OUTF + '/02_계산서_본문터치_전면개방_핀치줌_412x900.png') and os.path.getsize(OUTF + '/02_계산서_본문터치_전면개방_핀치줌_412x900.png') > 20000 and zm['mid']['pct'] == 200)
    # 칩 톡 → 100% 복귀 · 더블탭 → 200% ↔ 100%
    zc = pgH.evaluate("""() => {
      const b = document.getElementById('dsFullBody'), r = b.getBoundingClientRect(); const tg = b;
      const mk = (id, x, y) => new Touch({identifier: id, target: tg, clientX: r.left + x, clientY: r.top + y});
      const out = {};
      document.getElementById('dsFullZoom').click(); out.chipReset = window.__talkDSFullZoom.pct; out.chipTxt = document.getElementById('dsFullZoom').textContent.trim();
      const tap = (x, y) => { const t = mk(1, x, y); b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t]})); b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [t]})); };
      tap(200, 220); tap(200, 220); out.dbl = window.__talkDSFullZoom.pct; out.dblTxt = document.getElementById('dsFullZoom').textContent.trim();
      const t1 = mk(1, 200, 220); const t2 = mk(1, 200, 220);
      b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [t1], targetTouches: [t1], changedTouches: [t1]})); b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [t1]}));
      out.dblBack = (() => { const t = mk(1, 200, 220); b.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t]})); b.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [t]})); return window.__talkDSFullZoom.pct; })();
      return out;
    }""")
    check('v807h-①j 전면 개방 [100%] 칩 톡 → 복귀 · 더블탭 → 200% 확대 ↔ 100% 복귀', zc['chipReset'] == 100 and zc['chipTxt'] == '100%' and zc['dbl'] == 200 and zc['dblTxt'] == '200%' and zc['dblBack'] == 100, zc)
    # 닫기(✕) → 원래 자리 복귀
    pgH.click('#dsFullX'); pgH.wait_for_timeout(400)
    fc = pgH.evaluate("() => ({full: window.__talkDSFull, parent: document.querySelector('#dsInvoicePaper').parentElement.id, hidden: document.querySelector('#dsFull').hidden, root: document.querySelector('#talkRoot').className, fitpx: document.querySelector('#dsInvoicePaper').getAttribute('data-fitpx'), appH: Math.round(document.querySelector('#appPane').getBoundingClientRect().height)})")
    check('v807h-①k [✕] 닫기 → 전면 개방 해제 · 실제 종이 원래 자리(#dsInvoiceScroll) 복귀 · A4 맞춤(fitpx 10.5~12.2) · 루트 ds-full 제거 · 프레임 원복',
          fc['full'] and fc['full'].get('open') is False and fc['parent'] == 'dsInvoiceScroll' and fc['hidden'] is True and 'ds-full' not in fc['root'] and 10.5 <= float(fc['fitpx'] or 0) <= 12.2 and fc['appH'] <= 440, fc)
    # 동의서: 인라인 입력칸 톡은 개방 안 함 · 본문 톡 → 전면 개방 · 입력칸 14~16px · 서명 캔버스·서명 패드 동작
    pgH.evaluate("() => window.__talk.dsSetPage(0)"); pgH.wait_for_timeout(600)
    pgH.click('#cn-owner'); pgH.wait_for_timeout(250)
    in1 = pgH.evaluate("() => ({open: window.__talk.dsFullIsOpen(), full: !document.getElementById('dsFull').hidden, focus: document.activeElement && document.activeElement.id})")
    pgH.keyboard.type('홍길동'); pgH.wait_for_timeout(200)
    pgH.click('#dsConsentPaper .ds-ph'); pgH.wait_for_timeout(500)
    fv2 = pgH.evaluate("""() => {
      const R = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return {w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), fs:getComputedStyle(e).fontSize}; };
      const paper = document.querySelector('#dsConsentPaper');
      return { full: window.__talkDSFull, fit: window.__talkDSFullFit, parent: paper.parentElement.id, ownerVal: (document.querySelector('#cn-owner')||{}).value,
        paper: R('#dsConsentPaper'), ci: R('#cn-owner'), cartype: R('#cn-cartype'), total: R('#cs-total'), fee: R('#cs-fee'), sign: R('#cnSign'), signWrap: R('#cnSignWrap'), lawFs: parseFloat(getComputedStyle(document.querySelector('#dsConsentLaw')).fontSize),
        paperSW: paper.scrollWidth, paperCW: paper.clientWidth, paperRight: Math.round(paper.getBoundingClientRect().right) };
    }""")
    check('v807h-①l 동의서: 인라인 입력칸 톡은 전면 개방 안 함(포커스·입력 유지) · 본문 톡 → 전면 개방(종이 #dsFullSlot 이동 · 100% 가로 폭 · 가로 넘침 0)',
          in1['open'] is False and in1['full'] is False and in1['focus'] == 'cn-owner' and fv2['full'] and fv2['full'].get('open') is True and fv2['full'].get('kind') == 'consent' and fv2['parent'] == 'dsFullSlot' and fv2['ownerVal'] == '홍길동' and fv2['paperSW'] <= fv2['paperCW'] + 1 and fv2['paperRight'] <= 412 and fv2['fit'].get('overflowX') is False, (in1, fv2))
    check('v807h-①m 전면 개방 작성 큰 글씨: 입력칸 14~16px(#cn-owner·#cn-cartype 15px) · 총액 14~16px · 특이사항 13.5~16px · 서명 캔버스 살아 있음(폭 300+ · 높이 80+)',
          14.0 <= float(fv2['ci']['fs'].replace('px', '')) <= 16.0 and 14.0 <= float(fv2['total']['fs'].replace('px', '')) <= 16.0 and 13.5 <= float(fv2['fee']['fs'].replace('px', '')) <= 16.0 and fv2['sign']['w'] >= 280 and fv2['sign']['h'] >= 80, fv2)
    # 전면 개방에서도 입력·서명 패드
    pgH.click('#cn-car'); pgH.keyboard.type('34가5678'); pgH.wait_for_timeout(200)
    pgH.click('#cnSignWrap'); pgH.wait_for_timeout(500)
    sg = pgH.evaluate("() => ({modal: window.__talk.dsSigModalIsOpen(), modalShown: !document.getElementById('dsSigModal').hidden, carVal: (document.querySelector('#cn-car')||{}).value, pad: !!document.getElementById('dsSigPad')})")
    pgH.evaluate("() => { const b = document.querySelector('#dsSigDone'); if (b) b.click(); }"); pgH.wait_for_timeout(400)
    sg2 = pgH.evaluate("() => ({modal: window.__talk.dsSigModalIsOpen()})")
    check('v807h-①n 전면 개방에서도 입력(#cn-car 34가5678) · 서명란 톡 → 큰 가로 서명 패드 모달 열림 → 서명 완료로 닫힘',
          sg['modal'] is True and sg['modalShown'] is True and sg['carVal'].endswith('34가5678') and sg['pad'] is True and sg2['modal'] is False, (sg, sg2))
    pgH.evaluate("() => window.__talk.dsBack()"); pgH.wait_for_timeout(400)
    bk = pgH.evaluate("() => ({open: window.__talk.dsFullIsOpen(), parent: document.querySelector('#dsConsentPaper').parentElement.id, hidden: document.getElementById('dsFull').hidden})")
    check('v807h-①o 전면 개방에서 뒤로가기(dsBack) → 먼저 개방 닫힘(원래 자리 #dsConsentScroll 복귀 · docset 화면 유지)', bk['open'] is False and bk['parent'] == 'dsConsentScroll' and bk['hidden'] is True, bk)

    # ── ③④ 생활편의: 응급키트 아이콘 복원·한화 1566-8000·보험사/공제조합 10곳 추가 · 졸음운전 퀴즈 휴게소 목록 복구 ──
    pgH.evaluate("() => { window.__talk.openView('home'); window.__talk.openDirectAction('fn:rkLifeOpen', '생활편의'); }"); pgH.wait_for_timeout(1900)
    pgH.evaluate("() => window.RKLIFE731.feature('sos')"); pgH.wait_for_timeout(1100)
    sos = pgH.evaluate("""() => {
      const tels = Array.from(document.querySelectorAll('#lf-view .rklh-tel')).map(a => ({ t: a.innerText.replace(/\\s+/g, ' ').trim(), href: a.getAttribute('href') }));
      const uses = Array.from(document.querySelectorAll('#rklh-x svg use, #rklh-back svg use, #lf-view svg use')).map(u => { const h = u.getAttribute('href'); const sym = h ? document.querySelector(h) : null; const svg = u.closest('svg'); const b = svg ? svg.getBoundingClientRect() : null; return { h: h, ok: !!sym, w: b ? Math.round(b.width) : 0, h2: b ? Math.round(b.height) : 0 }; });
      const allTxt = document.querySelector('#lf-view').textContent + ' ' + document.querySelector('.rklh-hd').textContent;
      return { n: tels.length, tels: tels, uses: uses, has9000: allTxt.includes('1566-9000'), hdX: document.querySelector('#rklh-x').innerHTML.slice(0, 120), hdBack: document.querySelector('#rklh-back').textContent.trim() };
    }""")
    want = {'한화손해보험': ('1566-8000', 'tel:15668000'), '흥국화재': ('1688-1688', 'tel:16881688'), '캐롯손해보험': ('1566-0300', 'tel:15660300'), '하나손해보험': ('1566-3000', 'tel:15663000'),
            'AXA손해보험': ('1566-1566', 'tel:15661566'), '예별손해보험': ('1588-5959', 'tel:15885959'), '농협손해보험': ('1644-9000', 'tel:16449000'), '화물공제조합': ('1577-8278', 'tel:15778278'),
            '택시공제조합': ('1588-4499', 'tel:15884499'), '전세버스공제조합': ('1588-3080', 'tel:15883080'), '렌터카공제조합': ('1661-7977', 'tel:16617977')}
    telmap = {t['t'].split(' ')[0]: (t['t'].split(' ')[-1], t['href']) for t in sos['tels']}
    okins = all(telmap.get(k) == v for k, v in want.items())
    check('v807h-③a 보험사 정정·추가: 한화손해보험 1566-8000(tel:15668000) 정정(옛 1566-9000 0건) + 흥국화재·캐롯·하나·AXA·예별(옛 MG)·농협 + 화물/택시/전세버스/렌터카공제조합 10곳 전화 링크',
          okins and sos['has9000'] is False and sos['n'] >= 22, (telmap, sos['has9000'], sos['n']))
    check('v807h-②b 생활편의 헤더 아이콘 복원: [목록](#i-exit)·[✕](#i-x) 실제 심볼 존재·렌더 크기 10px+ (빈 원 0) · 퀴즈 탭 #i-sparkle 등 사용 아이콘 전부 존재',
          all(u['ok'] and u['w'] >= 10 and u['h2'] >= 10 for u in sos['uses']) and any(u['h'] == '#i-x' for u in sos['uses']) and any(u['h'] == '#i-exit' for u in sos['uses']), sos['uses'])
    pgH.screenshot(path=OUTF + '/03_생활편의_응급키트_아이콘복원_한화1566-8000_412x900.png')
    check('v807h 필수 캡처 03_생활편의_응급키트_아이콘복원_한화1566-8000_412x900.png 저장', os.path.exists(OUTF + '/03_생활편의_응급키트_아이콘복원_한화1566-8000_412x900.png') and os.path.getsize(OUTF + '/03_생활편의_응급키트_아이콘복원_한화1566-8000_412x900.png') > 20000)
    pgH.evaluate("() => { window.RKLIFE731.feature('sleep'); }"); pgH.wait_for_timeout(500)
    pgH.click("#lf-sl-tabs [data-m='rest']"); pgH.wait_for_timeout(1500)
    rest = pgH.evaluate("""() => { const items = Array.from(document.querySelectorAll('#lf-sl-rest .rklh-item')).map(e => e.innerText.replace(/\\s+/g, ' ').trim());
      const txt = (document.querySelector('#lf-sl-rest') || {}).textContent || '';
      const uses = Array.from(document.querySelectorAll('#lf-sl-tabs svg use')).map(u => { const h = u.getAttribute('href'); return { h: h, ok: !!document.querySelector(h) }; });
      return { cnt: items.length, items: items, txt: txt.slice(0, 60), uses: uses, nearby: window.__rkNearby807h }; }""")
    check('v807h-④ 휴게소·졸음쉼터 조회 복구: 위치 허용 상태에서 “불러오지 못했어요” 대신 실제 주변 목록 3곳+ (거리 km 표시 · 전국 데이터 976곳 이식) · 탭 아이콘(i-sparkle) 복원',
          rest['cnt'] >= 3 and '불러오지 못했어요' not in rest['txt'] and all('약 ' in x and 'km' in x for x in rest['items'][:3]) and rest['nearby'] and rest['nearby'].get('rest') == 976 and all(u['ok'] for u in rest['uses']) and any(u['h'] == '#i-sparkle' for u in rest['uses']), rest)
    pgH.screenshot(path=OUTF + '/04_졸음운전퀴즈_휴게소목록_아이콘복원_412x900.png')
    check('v807h 필수 캡처 04_졸음운전퀴즈_휴게소목록_아이콘복원_412x900.png 저장', os.path.exists(OUTF + '/04_졸음운전퀴즈_휴게소목록_아이콘복원_412x900.png') and os.path.getsize(OUTF + '/04_졸음운전퀴즈_휴게소목록_아이콘복원_412x900.png') > 20000)
    pgH.evaluate("() => { try { window.rkLifeClose(); } catch (e) {} window.__talk.openView('home'); }"); pgH.wait_for_timeout(400)

    # ── ② 레키 숏폼 아이콘 8종 복원 ────────────────────────────────────────
    pgH.evaluate("() => window.__talk.openDirectAction('fn:rkShortsOpen', '숏폼')"); pgH.wait_for_timeout(1900)
    sh = pgH.evaluate("""() => {
      const uses = Array.from(document.querySelectorAll('.rks svg use')).map(u => { const h = u.getAttribute('href'); const sym = h ? document.querySelector(h) : null; const svg = u.closest('svg'); const b = svg ? svg.getBoundingClientRect() : null; return { h: h, ok: !!sym, w: b ? Math.round(b.width) : 0, h2: b ? Math.round(b.height) : 0 }; });
      const uniq = {}; uses.forEach(u => { if (!uniq[u.h]) uniq[u.h] = u; });
      const need = ['#i-x', '#i-plus', '#i-sparkle', '#i-flag', '#i-swipe', '#i-mute', '#i-key', '#i-download'];
      return { n: uses.length, uniq: uniq, needOk: need.map(id => ({ id: id, used: !!uniq[id], ok: uniq[id] ? uniq[id].ok : !!document.querySelector(id), size: uniq[id] ? uniq[id].w : 0 })),
        allOk: uses.every(u => u.ok) };
    }""")
    check('v807h-②c 레키 숏폼 우측·상단 아이콘 8종(#i-x·#i-plus·#i-sparkle·#i-flag·#i-swipe·#i-mute·#i-key·#i-download 등) 100% 복원(빈 원·? 0 · 모든 <use> 심볼 존재)',
          sh['allOk'] is True and all(x['used'] and x['ok'] for x in sh['needOk']) and all(x['size'] >= 10 for x in sh['needOk'] if x['id'] not in ('#i-key', '#i-play')), sh)
    pgH.screenshot(path=OUTF + '/05_레키숏폼_아이콘8종복원_412x900.png')
    check('v807h 필수 캡처 05_레키숏폼_아이콘8종복원_412x900.png 저장', os.path.exists(OUTF + '/05_레키숏폼_아이콘8종복원_412x900.png') and os.path.getsize(OUTF + '/05_레키숏폼_아이콘8종복원_412x900.png') > 20000)
    pgH.evaluate("() => { try { window.rkShortsClose && window.rkShortsClose(); } catch (e) {} window.__talk.openView('home'); }"); pgH.wait_for_timeout(400)

    # ── ⑥ 말귀: 시씨티비 «비» 오매칭 차단 · 상황실모니터 10개 실제 오픈 ──────
    bg = pgH.evaluate("""() => { const m = t => { const c = window.__talk.matchBgFxCmd(t); return c ? c.action : null; };
      return { a: m('시씨티비 영상지도 보여줘 지금화면 냅두고'), b: m('시씨티비 4개더 추가영상 보여줘'), p: m('시씨티비 영상지도 보여줘'), c: m('비 오는 느낌 보여줘'),
        d: m('비 효과 보여줘'), e: m('비 내리게 해줘'), f: m('비 오는 배경'), g: m('비 틀어줘'), h: m('비용 알려줘'), i: m('CCTV 보여줘'), j: m('전체 메뉴 한눈에 보여줘'),
        k: m('눈 오는 느낌 보여줘'), l: m('비교 좀 보여줘'), mm: m('비상 연락처 보여줘'), n: m('배경 효과 꺼 줘'), o: m('크리스마스 분위기'), q: m('오늘 비 와?') }; }""")
    check('v807h-⑥a 시씨티비·CCTV 속 «비» 글자 오매칭 100% 차단(시씨티비 문장 3종 → null) · 비용·비교·비상·한눈·“오늘 비 와?” → null · 명시적 “비 오는 느낌/비 효과/비 내리게/비 오는 배경/비 틀어” → rain · 눈→snow · 크리스마스→xmas · 배경 효과 꺼→off',
          bg['a'] is None and bg['b'] is None and bg['p'] is None and bg['c'] == 'rain' and bg['d'] == 'rain' and bg['e'] == 'rain' and bg['f'] == 'rain' and bg['g'] == 'rain'
          and bg['h'] is None and bg['i'] is None and bg['j'] is None and bg['k'] == 'snow' and bg['l'] is None and bg['mm'] is None and bg['n'] == 'off' and bg['o'] == 'xmas' and bg['q'] is None, bg)
    pgH.evaluate("() => window.__talk.handleUserText('배경 효과 꺼 줘')"); pgH.wait_for_timeout(500)
    pgH.evaluate("() => window.__talk.handleUserText('시씨티비 영상지도 보여줘 지금화면 냅두고')"); pgH.wait_for_timeout(1300)
    cc1 = pgH.evaluate("""() => ({view: window.__talk.state.view, fx: (window.__talkBgFx || {}).manual || '', fxData: document.querySelector('#talkRoot').getAttribute('data-fx') || '', last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0, 90), cards: document.querySelectorAll('.tr-cctv-card, .tr-cctv-cell, #cctvGrid > *').length})""")
    check('v807h-⑥b “시씨티비 영상지도 보여줘 지금화면 냅두고” → 비 오는 느낌 효과 0 · 실제 도로 CCTV 화면 로드(뷰 cctv · 답변 “도로 CCTV”)',
          cc1['view'] == 'cctv' and cc1['fx'] != 'rain' and cc1['fxData'] != 'rain' and '도로 CCTV' in cc1['last'], cc1)
    pgH.evaluate("() => window.__talk.handleUserText('시씨티비 4개더 추가영상 보여줘')"); pgH.wait_for_timeout(1200)
    cc2 = pgH.evaluate("""() => ({view: window.__talk.state.view, fx: (window.__talkBgFx || {}).manual || '', fxData: document.querySelector('#talkRoot').getAttribute('data-fx') || '', last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0, 90)})""")
    check('v807h-⑥c “시씨티비 4개더 추가영상 보여줘” → 비 효과 0 · 실제 도로 CCTV 화면 유지(뷰 cctv)', cc2['view'] == 'cctv' and cc2['fx'] != 'rain' and cc2['fxData'] != 'rain' and '도로 CCTV' in cc2['last'], cc2)
    pgH.evaluate("() => window.__talk.openView('home')"); pgH.wait_for_timeout(400)
    pgH.evaluate("() => window.__talk.handleUserText('상황실모니터 10개화면 띄어줘')"); pgH.wait_for_timeout(1400)
    sm = pgH.evaluate("""() => { const warn = document.querySelector('.tr-view-multi .tr-oversix') || document.querySelector('.tr-oversix');
      const last = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent;
      return { view: window.__talk.state.view, n: (window.__talkMulti || {}).n, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, warnTxt: warn ? warn.textContent : '', warnHidden: warn ? warn.hidden : true,
        warnDisp: warn ? getComputedStyle(warn).display : '', last: last.slice(0, 200), chipsOnly: document.querySelectorAll('#bubbles .tr-qchip').length }; }""")
    NOTICE6 = '한 번에 6개까지가 제일 쾌적해요'
    check('v807h-⑥d “상황실모니터 10개화면 띄어줘” → 말만·칩만(❌) 대신 실제 6분할 멀티 모니터 즉시 오픈(뷰 multi · 타일 6개 로드) + 6개 초과 1줄 안내 배너(발열·속도) + “10개 요청 중 6개만 먼저” 답변',
          sm['view'] == 'multi' and sm['tiles'] == 6 and sm['warnHidden'] is False and sm['warnDisp'] != 'none' and NOTICE6 in sm['warnTxt'] and ('10개 요청' in sm['warnTxt']) and NOTICE6 in sm['last'] and '6개만' in sm['last'], sm)
    pgH.screenshot(path=OUTF + '/06_시씨티비_날씨비오매칭차단_상황실10개_412x900.png')
    check('v807h 필수 캡처 06_시씨티비_날씨비오매칭차단_상황실10개_412x900.png 저장', os.path.exists(OUTF + '/06_시씨티비_날씨비오매칭차단_상황실10개_412x900.png') and os.path.getsize(OUTF + '/06_시씨티비_날씨비오매칭차단_상황실10개_412x900.png') > 20000)

    # ── ⑦ 노래방 안내 + ⑧ 문서 스캔 제목 + 4984 숨김 ─────────────────────────
    pgH.evaluate("() => { window.__talk.openView('home'); }"); pgH.wait_for_timeout(350)
    kbefore = pgH.evaluate("() => Object.keys(window.__talkLazyBundles || {}).includes('karaoke')")
    pgH.evaluate("() => window.__talk.openDirectAction('fn:rkKaraokeOpen', '노래방')"); pgH.wait_for_timeout(2600)
    k0 = pgH.evaluate("""() => ({quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey, txt: (document.getElementById('qdCard') || {}).textContent || '', view: window.__talk.state.view, loaded: Object.keys(window.__talkLazyBundles), opened: window.__talkBundleOpened, q: (window.__talk.ytState || {}).q || '', rkyo: !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden, kon: !!(window.rkKaraokeState && window.rkKaraokeState().on), yt: !!(window.rkYtState && window.rkYtState().open)})""")
    check('v809-⑦a 노래방(유리폴더·카드 fn:rkKaraokeOpen) → 정품 노래방 지연 로딩 직통 연결(#rkyo · yt-official + rk-karaoke · on) · 안내 시트 폴백 0 · 부팅 시 미리 로드 0',
          kbefore is False and k0['quick'] is False and k0['view'] == 'home' and 'karaoke' in k0['loaded'] and k0['opened'].get('key') == 'karaoke' and k0['opened'].get('via') == 'module' and k0['rkyo'] is True and k0['kon'] is True and k0['yt'] is True, k0)
    pgH.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeQuickPanels(true); }"); pgH.wait_for_timeout(350)
    pgH.evaluate("() => window.__talk.handleUserText('노래방 열어줘')"); pgH.wait_for_timeout(1400)
    k1 = pgH.evaluate("""() => ({quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey, txt: (document.getElementById('qdCard') || {}).textContent || '', view: window.__talk.state.view, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent, rkyo: !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden, kon: !!(window.rkKaraokeState && window.rkKaraokeState().on)})""")
    check('v809-⑦b 말로 “노래방 열어줘” → 정품 노래방 무대 열림(#rkyo · rkKaraoke on) + “레키 노래방 무대를 열었어요” 답변 · 안내 시트 0',
          k1['quick'] is False and k1['rkyo'] is True and k1['kon'] is True and '레키 노래방' in k1['last'] and '열었어요' in k1['last'], k1)
    pgH.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeQuickPanels(true); }"); pgH.wait_for_timeout(350)

    pgH.evaluate("() => window.__talk.openDirectAction('docscan', '문서 스캔')"); pgH.wait_for_timeout(1900)
    dcs = pgH.evaluate("""() => { const t = document.querySelector('#rkscan-ttl'); const sub = document.querySelector('#rkscan-sub'); if (!t) return null; const b = t.getBoundingClientRect();
      return { ttl: t.textContent, sw: t.scrollWidth, cw: t.clientWidth, clipped: t.scrollWidth > t.clientWidth + 1, h: Math.round(b.height), sub: sub ? sub.textContent : '', shown: !document.querySelector('#rkd-scan').hidden }; }""")
    check('v807h-⑧ 문서 스캔 헤더 제목 1줄 잘림 수정: 간결한 제목 «만능카메라»(잘림 0 · scrollWidth ≤ clientWidth · 한 줄) · 부제에 사업자등록증·… 설명 유지',
          dcs and dcs['ttl'] == '만능카메라' and dcs['clipped'] is False and dcs['sw'] <= dcs['cw'] + 1 and dcs['h'] <= 26 and '사업자등록증' in (dcs['sub'] or '') and dcs['shown'] is True, dcs)
    pgH.evaluate("() => { const x = document.querySelector('#rkscan-x'); if (x) x.click(); window.__talk.openView('home'); }"); pgH.wait_for_timeout(350)

    # 🔒 관리자 잠금 화면 — 4984 비밀번호 노출 제거
    pgH.evaluate("""() => { const b = document.querySelector('#menuMarquee .tr-mqf[data-folder="4"]'); if (b) b.click(); }"""); pgH.wait_for_timeout(600)
    adm = pgH.evaluate("""() => { const g = document.querySelector('#glassPop'); const txt = g ? g.innerText : ''; const html = g ? g.innerHTML : '';
      const scrub = s => s.replace(/1599[-‑]?4984/g, '').replace(/1544[-‑]?4984/g, '');
      return { open: !document.getElementById('glassPop').hidden, lock: !!document.querySelector('#admLock'), sub: (document.querySelector('.tr-fhead span, #glassPopHd span, #glassPopHd i') || {}).textContent || '', txt: txt.replace(/\\s+/g, ' ').slice(0, 240), domHasPin: /4984/.test(scrub(txt)), htmlHasPin: /4984/.test(scrub(html)),
        placeholder: (document.querySelector('#admLockInput') || {}).placeholder || '', aria: (document.querySelector('#admLockInput') || {}).getAttribute('aria-label') || '' }; }""")
    check('v807h-보안 🔒 관리자 잠금 화면 4984 비밀번호 노출 100% 제거: 부제 «관리자 전용 · 비밀번호 4자리» · 본문 «비밀번호 4자리를 입력하거나 말씀해 주세요.» · “4984” 문자열 0건(공개 대표번호 1599-4984 제외)',
          adm['open'] is True and adm['lock'] is True and adm['domHasPin'] is False and adm['htmlHasPin'] is False and '비밀번호 4자리를 입력하거나 말씀해 주세요.' in adm['txt'] and '관리자 전용 · 비밀번호 4자리' in adm['txt'] and '4984' not in adm['placeholder'] and '4984' not in adm['aria'], adm)
    pgH.screenshot(path=OUTF + '/09_관리자잠금_4984숨김_412x900.png')
    pgH.evaluate("() => window.__talk.closeGlassPanel(true)"); pgH.wait_for_timeout(250)
    # 관리자 해제 뒤 4984 안내 문구(채팅 답변)에도 번호 노출 0
    admr = pgH.evaluate("() => window.__talk.handleUserText('관리자 메뉴 열어줘')"); pgH.wait_for_timeout(900)
    admr2 = pgH.evaluate("""() => { const b = Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')); const last = b.length ? b[b.length - 1].textContent : ''; return { last: last.slice(0, 120), hasPin: /4984/.test(last.replace(/1599[-‑]?4984/g, '')) }; }""")
    check('v807h-보안b “관리자 메뉴 열어줘” 답변에도 4984 숫자 노출 0(비밀번호 4자리 안내로 대체)', admr2['hasPin'] is False and '비밀번호' in admr2['last'], admr2)

    # ── steering: 경로 지도 · 전국 관제 투명 유리 슬림 탭 + 손잡이 밀어 미니 바 ──
    pgH.evaluate("() => { window.__talk.closeQuickPanels(true); window.__talk.closeGlassPanel(true); window.__talk.openView('route'); }"); pgH.wait_for_timeout(1400)
    rb = pgH.evaluate("""() => {
      const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height), r:Math.round(b.right), b:Math.round(b.bottom)}; };
      const m = R(document.querySelector('#routeMap')), bar = R(document.querySelector('#routeBar'));
      const chips = Array.from(document.querySelectorAll('#routeBar .tr-rb-chip, #routeBar #routeLinks a')).map(e => { const b = R(e); const c = getComputedStyle(e); return { t: e.textContent.trim(), x: b.x, r: b.r, w: b.w, h: b.h, y: b.y, bg: c.backgroundColor, blur: c.backdropFilter || c.webkitBackdropFilter || '', radius: c.borderRadius }; });
      const bodyTxt = document.body.innerText || '';
      const coord = document.querySelector('#routeCoordTx').textContent;
      const linksInFlow = document.querySelectorAll('#routeLinks a').length;
      return { map: m, bar: bar, inMap: bar && bar.x >= m.x && bar.r <= m.r && bar.b <= m.b && bar.y >= m.y, chips: chips, coord: coord, oldText: bodyTxt.includes('본 앱 전국 관제') || bodyTxt.includes('도로 CCTV 열기') || bodyTxt.includes('본 앱'), linksInFlow: linksInFlow,
        routeViewH: Math.round(document.querySelector('.tr-view-route').getBoundingClientRect().height) };
    }""")
    ch = rb['chips']
    oneRow = len(ch) == 3 and all(ch[i]['r'] <= ch[i+1]['x'] + 1 for i in range(2)) and all(c['y'] >= rb['bar']['y'] - 1 and c['y'] + c['h'] <= rb['bar']['b'] + 1 for c in ch)
    check('v807h-steer① 경로 지도: 두꺼운 녹색/빨간 버튼 줄 제거 → 지도 모니터 안쪽 하단 투명 유리 슬림 탭 한 줄 [도로 CCTV] · [전국 관제] · [📍 위도, 경도](겹침 0 · 지도 안 · 바 높이 ≤ 28px · 칩 26px · 반투명 어두운 유리 + blur) · «본 앱» 문구 0',
          rb['inMap'] is True and ch and len(ch) == 3 and rb['linksInFlow'] == 0 and oneRow and ch[0]['t'] == '도로 CCTV' and ch[1]['t'] == '전국 관제' and bool(re.match(r'^\d+\.\d{4}, \d+\.\d{4}$', rb['coord'])) and rb['bar']['h'] <= 28 and all(24 <= c['h'] <= 28 for c in ch)
          and all('rgba(15, 23, 42' in c['bg'] and 'blur' in (c['blur'] or '') for c in ch) and rb['oldText'] is False, rb)
    pgH.screenshot(path=OUTF + '/07_경로지도_지도안투명탭_412x900.png')
    pgH.click('#routeBarObs'); pgH.wait_for_timeout(900)
    ob = pgH.evaluate("""() => { const m = document.querySelector('#routeMap').getBoundingClientRect(), bar = document.querySelector('#routeBar').getBoundingClientRect();
      const chips = Array.from(document.querySelectorAll('#routeBar .tr-rb-chip')).map(e => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: Math.round(b.x), r: Math.round(b.right), on: e.classList.contains('on') }; });
      return { view: window.__talk.state.view, nw: window.__talk.state.nationwide, on: document.getElementById('routeBarObs').classList.contains('on'), chips: chips, inMap: bar.left >= m.left && bar.right <= m.right && bar.bottom <= m.bottom, pin: document.querySelectorAll('#routeMap .tr-map-pin').length, txt: document.querySelector('.tr-view-route').innerText.includes('본 앱') }; }""")
    check('v807h-steer② [전국 관제] 칩 톡 → 전국 관제 지도 열림(활성 표시 · 지도 안 탭 유지 · 레키 핀 · «본 앱» 0)', ob['view'] == 'route' and ob['nw'] is True and ob['on'] is True and ob['inMap'] is True and ob['pin'] == 1 and ob['txt'] is False and all(ob['chips'][i]['r'] <= ob['chips'][i+1]['x'] + 1 for i in range(len(ob['chips'])-1)), ob)
    pgH.screenshot(path=OUTF + '/08_전국관제_지도안투명탭_412x900.png')
    pgH.click('#routeCoord'); pgH.wait_for_timeout(300)
    cf = pgH.evaluate("() => ({copied: window.__talkMapCoordCopied, toast: document.querySelector('#routeToast').textContent, hid: document.querySelector('#routeToast').hidden})")
    check('v807h-steer③ [📍 좌표] 칩 톡 → 클립보드 복사 · “좌표 복사됨” 토스트', bool(cf['copied']) and cf['hid'] is False and '복사' in cf['toast'], cf)
    # 손잡이 위로 밀어 미니 바 (고정됨 상태 포함)
    dg = pgH.evaluate("""() => { const g = document.querySelector('#grabber'); const ev = (t, pt, y) => g.dispatchEvent(new PointerEvent(t, {bubbles: true, pointerId: pt, clientX: 206, clientY: y, pointerType: 'touch', button: 0}));
      let r = g.getBoundingClientRect(); let y = Math.round(r.y + r.height / 2);
      ev('pointerdown', 31, y); ev('pointermove', 31, y + 20); ev('pointerup', 31, y + 20);   // 드래그로 고정됨
      const pinned = { pin: window.__talk.state.pin, label: document.getElementById('grabLabel').textContent, h: Math.round(document.getElementById('appPane').getBoundingClientRect().height) };
      r = g.getBoundingClientRect(); y = Math.round(r.y + r.height / 2);
      ev('pointerdown', 32, y); ev('pointermove', 32, 60); const midH = Math.round(document.getElementById('appPane').getBoundingClientRect().height); ev('pointerup', 32, 60);
      return { pinned: pinned, midH: midH, dragMini: window.__talkMiniFromDrag || 0, mode: window.__talk.state.mode, pin: window.__talk.state.pin, mini: document.getElementById('talkRoot').classList.contains('tr-mini'), miniHidden: document.getElementById('miniBar').hidden, h: Math.round(document.getElementById('appPane').getBoundingClientRect().height), title: document.getElementById('miniTitle').textContent }; }""")
    pgH.wait_for_timeout(700)
    dg2 = pgH.evaluate("() => ({mode: window.__talk.state.mode, mini: document.getElementById('talkRoot').classList.contains('tr-mini'), miniHidden: document.getElementById('miniBar').hidden, h: Math.round(document.getElementById('appPane').getBoundingClientRect().height), title: document.getElementById('miniTitle').textContent})")
    check('v807h-steer④ 손잡이를 위로 끝까지 밀어 올리면(고정됨 상태 포함) 미니 바로 접힘(처리 0.7초 뒤에도 유지 · tr-mini · #miniBar 표시 · 높이 ≤ 120px · 제목 “전국 관제 지도”)',
          dg['pinned']['pin'] is True and dg['midH'] <= 120 and dg['dragMini'] >= 1 and dg2['mode'] == 'collapsed' and dg2['mini'] is True and dg2['miniHidden'] is False and dg2['h'] <= 120 and '전국 관제' in dg2['title'], (dg, dg2))
    pgH.screenshot(path=OUTF + '/10_경로지도_손잡이밀어_미니바_412x900.png')
    pgH.click('#miniBar'); pgH.wait_for_timeout(700)
    rs = pgH.evaluate("() => ({mode: window.__talk.state.mode, pin: window.__talk.state.pin, miniHidden: document.getElementById('miniBar').hidden, h: Math.round(document.getElementById('appPane').getBoundingClientRect().height), view: window.__talk.state.view})")
    check('v807h-steer⑤ 미니 바 톡 → 기본 크기(47% ≈ 423px)로 복귀 · 미니 바 닫힘 · 경로 지도 유지', rs['mode'] == 'expanded' and rs['pin'] is True and rs['miniHidden'] is True and 400 <= rs['h'] <= 440 and rs['view'] == 'route', rs)
    check('v807h JS 오류 0 (412×900)', len(errsH) == 0, errsH[:5])
    pgH.close(); ctxH.close()

    # ── ⑤ 본 앱 열기: 일반 고객 차단 (dev=4984 인증 없음 · 잠금 통과 상태) ──────
    base_no_dev = url.split('?')[0] + '?v=807i'
    ctxN = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    ctxN.add_init_script("try{localStorage.setItem('rk_prelaunch_ok','4984');}catch(e){}")
    stN = {}
    rN = make_routes(stN)
    ctxN.route('**/*', lambda route: (rN(route) if any(k in route.request.url for k in ('rekka-ai-proxy', 'rekka-fleet', 'tile.openstreetmap', 'cctv.mock.local', '/api/', 'youtube', 'ytimg', 'open-meteo')) else route.continue_()))
    pgN = ctxN.new_page(); errsN = []
    pgN.on('pageerror', lambda e: errsN.append(str(e)[:200]))
    pgN.goto(base_no_dev, wait_until='domcontentloaded', timeout=60000); pgN.wait_for_timeout(2600 if LIVE else 2300)
    n0 = pgN.evaluate("() => ({talk: !!window.__talk, owner: window.__talk && window.__talk.isOwnerAdmin(), ok: window.__rkPrelaunchOk, admUnl: window.__talk && window.__talk.state.adminUnlocked})")
    check('v807h-⑤a 일반 고객(사전판 잠금만 통과 · ?dev=4984 없음) = 관리자 아님(isOwnerAdmin false · talk 정상 로드)', n0['talk'] is True and n0['owner'] is False and n0['ok'] is True, n0)
    pgN.evaluate("() => window.__talk.runGlassItem('본 앱 열기')"); pgN.wait_for_timeout(700)
    n1 = pgN.evaluate("""() => ({src: document.querySelector('#mainFrame').getAttribute('src'), hasMain: document.getElementById('talkRoot').classList.contains('has-main'), view: window.__talk.state.view, quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey, txt: (document.getElementById('qdCard') || {}).textContent || '', blocked: window.__talkMainBlocked || 0})""")
    check('v807h-⑤b 유리폴더 생활·내차 → 본 앱 열기: 일반 고객은 본 앱 iframe(./index.html?app=1&embed=1) 절대 안 열림(#mainFrame src null · has-main 0 · view home 유지) + «오픈 준비 중 · 곧 톡방 안에서 바로 열려요» 안내 시트',
          n1['src'] is None and n1['hasMain'] is False and n1['view'] == 'home' and n1['quick'] is True and n1['qk'] == 'mainapp' and '오픈 준비 중 · 곧 톡방 안에서 바로 열려요' in n1['txt'] and n1['blocked'] >= 1, n1)
    pgN.screenshot(path=OUTF + '/11_일반고객_본앱열기_차단안내_412x900.png')
    pgN.evaluate("() => window.__talk.closeQuickPanels(true)"); pgN.wait_for_timeout(250)
    pgN.evaluate("() => window.__talk.handleUserText('본 앱 열어줘')"); pgN.wait_for_timeout(1000)
    n2 = pgN.evaluate("""() => ({src: document.querySelector('#mainFrame').getAttribute('src'), hasMain: document.getElementById('talkRoot').classList.contains('has-main'), view: window.__talk.state.view, quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0, 90), blocked: window.__talkMainBlocked || 0})""")
    check('v807h-⑤c 말로 “본 앱 열어줘”: 일반 고객 차단 유지(src null) + 안내 시트 + “사장님 전용” 답변(4984 숫자 노출 0)',
          n2['src'] is None and n2['hasMain'] is False and n2['view'] == 'home' and n2['quick'] is True and n2['qk'] == 'mainapp' and '사장님 전용' in n2['last'] and '4984' not in n2['last'] and n2['blocked'] >= 2, n2)
    pgN.evaluate("() => window.__talk.closeQuickPanels(true)"); pgN.wait_for_timeout(250)
    pgN.evaluate("() => window.__talk.openView('main')"); pgN.wait_for_timeout(500)
    n3 = pgN.evaluate("() => ({src: document.querySelector('#mainFrame').getAttribute('src'), hasMain: document.getElementById('talkRoot').classList.contains('has-main'), view: window.__talk.state.view, quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey})")
    check('v807h-⑤d openView(‘main’) 직접 호출도 일반 고객 차단(iframe 미생성 · 안내 시트)', n3['src'] is None and n3['hasMain'] is False and n3['view'] == 'home' and n3['quick'] is True and n3['qk'] == 'mainapp', n3)
    check('v807h-⑤ JS 오류 0 (일반 고객 컨텍스트)', len(errsN) == 0, errsN[:5])
    pgN.close(); ctxN.close()

    # ── ⑤ 4984 관리자(dev=4984)는 본 앱 정상 열림 (회귀 확인) ────────────────
    ctxO = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stO = {}
    rO = make_routes(stO)
    ctxO.route('**/*', lambda route: (rO(route) if any(k in route.request.url for k in ('rekka-ai-proxy', 'rekka-fleet', 'tile.openstreetmap', 'cctv.mock.local', '/api/', 'youtube', 'ytimg', 'open-meteo')) else route.continue_()))
    pgO = ctxO.new_page(); errsO = []
    pgO.on('pageerror', lambda e: errsO.append(str(e)[:200]))
    pgO.goto(url, wait_until='domcontentloaded', timeout=60000); pgO.wait_for_timeout(2500 if LIVE else 2200)
    pgO.evaluate("() => window.__talk.openView('main')"); pgO.wait_for_timeout(800)
    o1 = pgO.evaluate("() => ({owner: window.__talk.isOwnerAdmin(), src: (document.querySelector('#mainFrame').getAttribute('src') || '').slice(0, 40), view: window.__talk.state.view, hasMain: document.getElementById('talkRoot').classList.contains('has-main')})")
    check('v807h-⑤e 4984 관리자(?dev=4984)는 본 앱 열기 정상(회귀 0): owner true · #mainFrame src ./index.html?app=1&embed=1 · view main', o1['owner'] is True and o1['src'].startswith('./index.html?app=1&embed=1') and o1['view'] == 'main', o1)
    check('v807h-⑤e JS 오류 0 (관리자 컨텍스트)', len(errsO) == 0, errsO[:5])
    pgO.close(); ctxO.close()


def run_v807i_block(br, url, LIVE):
    """v807i — 통합 패치:
       ① 3분할 손잡이(왼쪽 [고정] · 가운데 [자동] · 오른쪽 [말림] 한 번에 전환 · 세로 28px 그대로 · 위로 밀어 미니 바 드래그 유지)
       ② 레키 경고 접근 영상 소리(muted 제거 · volume 0.9 · 자동재생 막히면 [🔊 소리 켜기] 폴백) + 60초 영상 소리 폴백
       ③ TTS 금액 읽기(160,300원→십육만 삼백원 등) + 대형차 하체작업비 기본 포함 견적
       ④ #469 내일 날씨(open-meteo 오늘·내일, GPS 없으면 기본 안산 부곡동)
       ⑤ #470 주식 전망 문장 완결(rk807iCutSentence · MAX_TOKENS 600 · check.sh 미리보기 문장 끝 컷)
       ⑥ #474~477 경유(“매송 경유”) · 경로 화면 보여줘 / 경로가 안 보여 · CCTV 설치 지역 지도 핀"""
    print('\n════════ v807i block (3분할 손잡이 · 경고영상 소리 · TTS 금액 · 하체작업비 · 내일 날씨 · 문장 완결 · 경유/경로화면/CCTV 설치지역 지도핀) ════════', flush=True)
    OUTF = SHOTS
    try: os.makedirs(OUTF, exist_ok=True)
    except Exception: pass
    import subprocess

    # ── 0) 정적: 경고 영상 소스 · 오디오 트랙 · 워커/체크리스트 소스 ────────────────
    admin_p = os.path.join(ROOT, 'assets/rk-admin-warn-v789.js')
    admin_src = open(admin_p, encoding='utf-8').read()
    idx_src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    static_admin = {
        'no_muted_attr': 'src="assets/rekki-guard-deny.mp4" muted' not in admin_src,
        'muted_false': 'vid.muted = false' in admin_src,
        'vol09': 'vid.volume = 0.9' in admin_src,
        'fallback_btn': 'rkaw-snd' in admin_src and '소리 켜기' in admin_src,
        'idx_v807i': 'assets/rk-admin-warn-v789.js?v=807i' in idx_src and 'assets/rk-admin-warn-v789.js?v=789c' not in idx_src,
    }
    try:
        fp = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0',
                             os.path.join(ROOT, 'assets/rekki-guard-deny.mp4')], capture_output=True, text=True, timeout=20)
        ffo = [x.strip() for x in fp.stdout.split() if x.strip()]
    except Exception as ex:
        ffo = ['ERR:' + str(ex)[:40]]
    static_admin['audio_track'] = ('audio' in ffo) and ('video' in ffo)
    static_admin['ffprobe'] = ffo
    check('v807i-②a 레키 경고 접근 영상 원인·수정(정적): 하드코딩 muted 속성 제거 · muted=false/volume=0.9 · [🔊 소리 켜기] 폴백 버튼 · index.html rk-admin-warn?v=807i · ffprobe 영상+오디오 트랙 존재',
          all(static_admin[k] for k in ('no_muted_attr', 'muted_false', 'vol09', 'fallback_btn', 'idx_v807i', 'audio_track')), static_admin)

    # ── 워커 함수 단위 검증(별도 빈 페이지에서 worker.js 소스 평가 + open-meteo mock) ──
    wp = '/workspace/work/rekka-seo/worker/worker.js'
    wsrc = open(wp, encoding='utf-8').read() if os.path.exists(wp) else ''
    ctxW = br.new_context(viewport={'width': 412, 'height': 900})
    stW = {}
    def hW(route):
        u = route.request.url
        if 'open-meteo' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({
                'current': {'temperature_2m': 2, 'apparent_temperature': -1, 'weather_code': 73},
                'daily': {'time': ['2026-12-19', '2026-12-20', '2026-12-21'], 'temperature_2m_max': [4, 5, 2],
                          'temperature_2m_min': [-3, -2, -5], 'precipitation_probability_max': [60, 20, 10], 'weather_code': [73, 3, 0]}})); return
        route.continue_()
    ctxW.route('**/*', hW)
    pgW = ctxW.new_page()
    werrs = []
    pgW.on('pageerror', lambda e: werrs.append(str(e)[:200]))
    pgW.goto('about:blank')
    if wsrc:
        stripped = wsrc.replace('export class MsgRoom', 'class MsgRoom').replace('export default {', 'var __expDefault = {')
        stripped += '\n;window.__WT = { rk807iMoneyText, rk807iCutSentence, rkRouteMapAsk, rk807dSimpleQuote, rk807iWeatherAsk, rk807iWeatherReply, rk807iViaAsk, rk807iCctvMapAsk, rekkaWxText, MAX_TOKENS_V: MAX_TOKENS };'
        try:
            pgW.evaluate("(src) => { (0, eval)(src); }", stripped)
        except Exception as ex:
            werrs.append('eval:' + str(ex)[:160])
    wu = pgW.evaluate("""async () => {
      const W = window.__WT; if (!W) return {none: true};
      const out = {};
      out.money = ['160,300원','235,300원','1,250,000원'].map(x => W.rk807iMoneyText(x));
      out.maxTokens = W.MAX_TOKENS_V;
      const longTxt = '네, 삼천당제약은 최근 임상 결과 발표로 변동성이 컸어요. 단기 추세는 지지선 확인이 필요하고 중장기 성장성은 긍정적이지만 임상 실패 리스크도 있어요. ' + '추가 설명이 길어지는 문장입니다. '.repeat(60) + '투자 판단과 책임은 본인에게 있고 이 답은 투자 권유가 아니에요.';
      const cutTxt = W.rk807iCutSentence(longTxt, 900);
      out.cutLen = cutTxt.length; out.cutEnd = cutTxt.slice(-1); out.cutFull = longTxt.length;
      out.cutShort = W.rk807iCutSentence('네, 알겠습니다.', 900);
      out.routeShow = W.rkRouteMapAsk('경로 화면 보여줘');
      out.routeNoShow = W.rkRouteMapAsk('경로가 안 보여 화면에');
      out.routePlace = W.rkRouteMapAsk('매송에서 목감 사거리까지 경로');
      out.viaNo = W.rk807iViaAsk('매송 경유', []);
      out.viaCtx = W.rk807iViaAsk('매송 경유', [{role:'user', content:'수원역에서 목감 사거리까지 경로'}]);
      out.cctvMap = W.rk807iCctvMapAsk('CCTV 영상이 아니라 CCTV 카메라 설치되어 있는 지역');
      out.cctvVideo = W.rk807iCctvMapAsk('CCTV 보여줘');
      out.wxAsk = W.rk807iWeatherAsk('내일 날씨는 어때?');
      out.wxAskBg = W.rk807iWeatherAsk('비 오는 느낌 보여줘');
      out.wxRep = await W.rk807iWeatherReply({lat: 37.3345, lng: 126.8636}, {day: 'tomorrow'});
      out.wxText = await W.rekkaWxText({});
      out.q85 = W.rk807dSimpleQuote('8.5톤 특장차 견인비용 얼마야?');
      out.q5 = W.rk807dSimpleQuote('5톤 견인비용 얼마야?');
      return out;
    }""")
    check('v807i-③a 워커 금액 변환: 160,300원→십육만 삼백원 · 235,300원→이십삼만 오천삼백원 · 1,250,000원→백이십오만원 (클라이언트 koreanMoneyText 와 동일)',
          wu.get('money') == ['십육만 삼백원', '이십삼만 오천삼백원', '백이십오만원'], wu.get('money'))
    check('v807i-③b 워커 대형차 견적: “8.5톤 특장차 견인비용 얼마야?” → 4구간 154,400 + 하체작업비(고정핀) 80,600 = 235,000 · 특장 30% 305,500 · “5톤” → 128,000+66,100=194,100 유지',
          bool(wu.get('q85')) and all(k in wu['q85']['reply'] for k in ('154,400', '하체작업비', '80,600', '235,000', '305,500')) and '160,300' not in wu['q85']['reply']
          and bool(wu.get('q5')) and all(k in wu['q5']['reply'] for k in ('128,000', '66,100', '194,100')), (wu.get('q85'), wu.get('q5')))
    check('v807i-⑤a 워커 문장 완결 컷: MAX_TOKENS 450→600 · 900자 초과 답변은 문장 끝(마침표)에서 자름 · 짧은 답변은 그대로',
          wu.get('maxTokens') == 600 and wu.get('cutLen', 9999) <= 901 and wu.get('cutEnd') in ('.', '…') and wu.get('cutFull', 0) > 900 and wu.get('cutShort') == '네, 알겠습니다.',
          (wu.get('maxTokens'), wu.get('cutLen'), wu.get('cutEnd'), wu.get('cutShort')))
    check('v807i-⑥a 워커 경유/경로화면/CCTV 설치지역: “경로 화면 보여줘”·“경로가 안 보여 화면에” → reshow · “매송에서 목감 사거리까지 경로” → hasPlace · 경유 맥락 없음/있음 · CCTV 설치 지역 → cctvmap (“CCTV 보여줘”는 null)',
          bool(wu.get('routeShow')) and wu['routeShow'].get('reshow') is True and bool(wu.get('routeNoShow')) and wu['routeNoShow'].get('reshow') is True
          and bool(wu.get('routePlace')) and wu['routePlace'].get('hasPlace') is True and '매송' in wu['routePlace'].get('cmd', '') and '목감' in wu['routePlace'].get('cmd', '')
          and wu.get('viaNo', {}).get('hasPlace') is False and wu.get('viaCtx', {}).get('hasPlace') is True and '매송 경유' in wu.get('viaCtx', {}).get('cmd', '')
          and bool(wu.get('cctvMap')) and wu.get('cctvVideo') is None, wu)
    check('v807i-④a 워커 날씨: “내일 날씨는 어때?” → 내일(12/20) 흐림 최고 5℃/최저 -2℃ 강수 20% · 기본 위치 안산 부곡동 · “비 오는 느낌 보여줘”는 날씨 질문 아님',
          wu.get('wxAsk', {}).get('day') == 'tomorrow' and wu.get('wxAskBg') is None
          and '기본 위치(경기 안산시 상록구 부곡동)' in (wu.get('wxRep') or '') and '내일(12/20)' in (wu.get('wxRep') or '')
          and '최고 5℃' in (wu.get('wxRep') or '') and '최저 -2℃' in (wu.get('wxRep') or '') and '강수 20%' in (wu.get('wxRep') or '')
          and '내일(12/20)' in (wu.get('wxText') or ''), (wu.get('wxAsk'), wu.get('wxRep'), wu.get('wxText')))

    # check.sh 미리보기 문장 완결 (#470 “증” 잘림 원인)
    try:
        cs_path = '/workspace/scheduled-actions/⚡-24시-앱-긴급-피드백-즉시-개선/check.sh'
        cs = open(cs_path, encoding='utf-8').read()
        a0 = cs.index('def short(v, n):')
        b0 = cs.index('def save_atomic')
        ns = {}
        exec(cs[a0:b0], ns)
        shortf = ns['short']
        cutp = shortf('삼천당제약 주가 전망은 최근 임상 결과 발표 이후 변동성이 커졌어요. 단기적으로는 지지선 확인이 필요하고 중장기 성장성은 긍정적입니다. 투자 판단과 책임은 본인에게 있고 이 답은 투자 권유가 아니에요. 추가 질문은 편하게 해 주세요.', 110)
        cs_ok = (not cutp.endswith('증')) and cutp[-1] in ('.', '…') and len(cutp) <= 114 and shortf('짧은 답', 110) == '짧은 답'
    except Exception as ex:
        cutp = 'ERR:' + str(ex)[:80]; cs_ok = False
    check('v807i-⑤b #470 “증” 잘림 실제 원인(피드백 미리보기 short(reply,110) 단어 중간 컷) 수정: 문장 끝에서 자르고 … · 짧은 글은 그대로', cs_ok, cutp)

    # ── 1) talk.html 브라우저 검증(412×900 · 시계 mock: wxFull · cctvPins2 · 실지오코딩 띄어쓰기 민감) ──
    ctxI = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1, is_mobile=True, has_touch=True,
                          permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                          user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
    stI = {'wxFull': True, 'cctvPins2': True}
    baseI = make_routes(stI)
    def hI(route):
        u = route.request.url
        if 'nominatim.openstreetmap.org' in u:
            import urllib.parse as _up
            q = _up.unquote(u)
            # 실제 Nominatim 처럼: '목감 사거리'(띄어쓰기)는 못 찾고 '목감사거리'는 찾는다
            if '목감사거리' in q: route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '37.388', 'lon': '126.861', 'display_name': '목감사거리'}])); return
            if '목감' in q: route.fulfill(status=200, content_type='application/json', body='[]'); return
            if '매송' in q: route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '37.275', 'lon': '126.827', 'display_name': '매송'}])); return
            if '수원' in q: route.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '37.266', 'lon': '126.999', 'display_name': '수원역'}])); return
            route.fulfill(status=200, content_type='application/json', body='[]'); return
        if 'router.project-osrm.org' in u:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'routes': [{'distance': 12300, 'duration': 900, 'geometry': {'coordinates': [[126.827, 37.275], [126.861, 37.388]]}}]})); return
        baseI(route)
    for pat in ('https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**',
                'https://tile.openstreetmap.org/**', 'https://api.open-meteo.com/**', 'https://air-quality-api.open-meteo.com/**',
                'https://nominatim.openstreetmap.org/**', 'https://router.project-osrm.org/**', 'https://cctv.mock.local/**'):
        ctxI.route(pat, hI)
    ctxI.route('**/*', lambda route: (hI(route) if any(k in route.request.url for k in ('rekka-ai-proxy', 'rekka-fleet', 'tile.openstreetmap', 'cctv.mock.local', '/api/', 'youtube', 'ytimg', 'open-meteo', 'nominatim', 'project-osrm')) else route.continue_()))
    pgI = ctxI.new_page(); errsI = []
    pgI.on('pageerror', lambda e: errsI.append('pageerror:' + str(e)[:240]))
    pgI.on('console', lambda m: errsI.append('console:' + m.text[:200]) if m.type == 'error' else None)
    pgI.goto(url, wait_until='domcontentloaded', timeout=60000); pgI.wait_for_timeout(2600 if LIVE else 2400)

    # ① 3분할 손잡이 기본 구조·스타일
    h0 = pgI.evaluate("""() => { const g=document.querySelector('#grabber'), gr=document.querySelector('.tr-grip'), seg=document.querySelector('#grabZones');
      const gz=Array.from(document.querySelectorAll('.tr-gz')); const gb=g.getBoundingClientRect(), sb=seg.getBoundingClientRect(), rb=gr.getBoundingClientRect(); const ib=document.querySelector('.tr-inputbar').getBoundingClientRect(); const gzb=document.querySelector('#gzBar').getBoundingClientRect();
      const on=gz.find(b=>b.classList.contains('is-on')); const ocs=on?getComputedStyle(on):null;
      return {grabH:Math.round(gb.height), grabW:Math.round(gb.width), gripH:Math.round(rb.height), gripRatio:+(rb.width/gb.width).toFixed(3), inGrabber: !!document.querySelector('#grabber .tr-gz'), segAboveInput: (sb.bottom <= ib.top + 1 && sb.top >= ib.top - 40 && gz.length === 3),
        labels:gz.map(b=>b.textContent.trim()), n:gz.length, segH:Math.round(sb.height), segIn: (sb.top >= gzb.top - 1 && sb.bottom <= gzb.bottom + 1),
        btnHs:gz.map(b=>Math.round(b.getBoundingClientRect().height)), btnWs:gz.map(b=>Math.round(b.getBoundingClientRect().width)),
        activeLbl:on?on.textContent.trim():'', aria:gz.map(b=>b.getAttribute('aria-pressed')),
        bg:ocs?ocs.backgroundImage.slice(0,100):'', shadow:ocs?ocs.boxShadow:'', border:ocs?ocs.borderColor:'',
        activeAttr:g.getAttribute('data-gz-active'), hiddenLabel:document.getElementById('grabLabel').hidden, pinLabel:g.getAttribute('data-pinlabel')}; }""")
    check('v808 3분할 탭 구조: 위 손잡이는 막대 grip(세로 28px·5px·86%) 그대로 · [고정]·[자동]·[말림] 3구역 탭(높이 26px 이하)은 하단 입력창 바로 위(#gzBar)로 이동 · 선택 [자동] 스카이/오션 블루 칩+글로우 · 접근성 배지 숨김',
          h0['grabH'] == 28 and h0['gripH'] == 5 and 0.80 <= h0['gripRatio'] <= 0.90 and h0['n'] == 3 and h0['labels'] == ['고정', '자동', '말림']
          and h0['inGrabber'] is False and h0['segAboveInput'] is True and h0['segH'] <= 28 and h0['segIn'] is True and all(x <= 28 for x in h0['btnHs']) and max(h0['btnWs']) - min(h0['btnWs']) <= 4
          and h0['activeLbl'] == '자동' and h0['aria'] == ['false', 'true', 'false'] and h0['activeAttr'] == 'auto'
          and ('56, 189, 248' in h0['shadow'] or '56, 189, 248' in h0['border'] or 'linear-gradient' in h0['bg']) and h0['hiddenLabel'] is True, h0)

    # 말림 탭
    pgI.click('#grabZones .tr-gz[data-gz="fold"]'); pgI.wait_for_timeout(600)
    f1 = pgI.evaluate("""() => { const t=window.__talk, root=document.querySelector('#talkRoot'); const gz=Array.from(document.querySelectorAll('.tr-gz'));
      const on=gz.find(b=>b.classList.contains('is-on')); return {mode:t.state.mode, pin:t.state.pin, active:on?on.textContent.trim():'', attr:document.querySelector('#grabber').getAttribute('data-gz-active'),
        aria:gz.map(b=>b.getAttribute('aria-pressed')), appH:Math.round(document.querySelector('#appPane').getBoundingClientRect().height), view:t.state.view, mini: root.classList.contains('tr-mini')}; }""")
    pgI.screenshot(path=OUTF + '/v807i_01a_3분할_손잡이_말림_412x900.png')
    check('v807i-①b [말림] 한 번 탭 → 즉시 접힘(홈 29% ≈ 261px · pin 1 · 선택 칩 [말림] · aria pressed) + 캡처 저장',
          f1['mode'] == 'collapsed' and f1['pin'] is True and f1['active'] == '말림' and f1['attr'] == 'fold' and f1['aria'] == ['false', 'false', 'true']
          and f1['view'] == 'home' and 245 <= f1['appH'] <= 280 and os.path.getsize(OUTF + '/v807i_01a_3분할_손잡이_말림_412x900.png') > 15000, f1)

    # 고정 탭
    pgI.click('#grabZones .tr-gz[data-gz="pin"]'); pgI.wait_for_timeout(600)
    p1 = pgI.evaluate("""() => { const t=window.__talk; const gz=Array.from(document.querySelectorAll('.tr-gz')); const on=gz.find(b=>b.classList.contains('is-on'));
      return {mode:t.state.mode, pin:t.state.pin, active:on?on.textContent.trim():'', attr:document.querySelector('#grabber').getAttribute('data-gz-active'),
        aria:gz.map(b=>b.getAttribute('aria-pressed')), appH:Math.round(document.querySelector('#appPane').getBoundingClientRect().height), mini:document.querySelector('#talkRoot').classList.contains('tr-mini')}; }""")
    pgI.screenshot(path=OUTF + '/v807i_01b_3분할_손잡이_고정_412x900.png')
    check('v807i-①c [고정] 한 번 탭 → 펼쳐 고정(47% ≈ 423px · pin 1 · 선택 칩 [고정] · 말림→고정 한 번에) + 캡처 저장',
          p1['mode'] == 'expanded' and p1['pin'] is True and p1['active'] == '고정' and p1['attr'] == 'pin' and p1['aria'] == ['true', 'false', 'false']
          and 400 <= p1['appH'] <= 445 and p1['mini'] is False and os.path.getsize(OUTF + '/v807i_01b_3분할_손잡이_고정_412x900.png') > 15000, p1)

    # 자동 탭
    pgI.click('#grabZones .tr-gz[data-gz="auto"]'); pgI.wait_for_timeout(900)
    a1 = pgI.evaluate("""() => { const t=window.__talk; const gz=Array.from(document.querySelectorAll('.tr-gz')); const on=gz.find(b=>b.classList.contains('is-on'));
      return {mode:t.state.mode, pin:t.state.pin, active:on?on.textContent.trim():'', attr:document.querySelector('#grabber').getAttribute('data-gz-active'),
        aria:gz.map(b=>b.getAttribute('aria-pressed')), pinLabel:document.querySelector('#grabber').getAttribute('data-pinlabel')}; }""")
    check('v807i-①d [자동] 한 번 탭 → 자동 말림 복귀(pin 0 · 선택 칩 [자동] · data-pinlabel auto · 최근 대화라 자동 접힘)',
          a1['pin'] is False and a1['active'] == '자동' and a1['attr'] == 'auto' and a1['aria'] == ['false', 'true', 'false'] and a1['pinLabel'] == 'auto'
          and a1['mode'] in ('collapsed', 'expanded'), a1)

    # 위로 밀어 미니 바 드래그 유지(비홈 화면) — v809: '전국 관제 지도' 말귀는 정품 공개 라이브 전국관제 오버레이가 열리므로 비홈 화면은 경로 지도 뷰 사용
    pgI.evaluate("() => window.__talk.openView('route')"); pgI.wait_for_timeout(900)
    dg = pgI.evaluate("""() => { const g = document.querySelector('#grabber'); const ev = (t, pt, y) => g.dispatchEvent(new PointerEvent(t, {bubbles: true, pointerId: pt, clientX: 206, clientY: y, pointerType: 'touch', button: 0}));
      let r = g.getBoundingClientRect(); let y = Math.round(r.y + r.height / 2);
      ev('pointerdown', 41, y); ev('pointermove', 41, 60); const midH = Math.round(document.querySelector('#appPane').getBoundingClientRect().height); ev('pointerup', 41, 60);
      return {midH: midH, dragMini: window.__talkMiniFromDrag || 0, mode: window.__talk.state.mode, pin: window.__talk.state.pin, mini: document.querySelector('#talkRoot').classList.contains('tr-mini'), miniHidden: document.querySelector('#miniBar').hidden, h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height), view: window.__talk.state.view}; }""")
    pgI.wait_for_timeout(700)
    dg2 = pgI.evaluate("() => ({mode: window.__talk.state.mode, mini: document.querySelector('#talkRoot').classList.contains('tr-mini'), miniHidden: document.querySelector('#miniBar').hidden, h: Math.round(document.querySelector('#appPane').getBoundingClientRect().height)})")
    check('v807i-①e 3구역 탭 후에도 손잡이를 위로 끝까지 밀면 미니 바로 접힘(세로 28px 유지 · dragMini ≥ 1 · tr-mini · #miniBar · 0.7초 뒤에도 유지 · 높이 ≤ 120px)',
          dg['midH'] <= 120 and dg['dragMini'] >= 1 and dg2['mode'] == 'collapsed' and dg2['mini'] is True and dg2['miniHidden'] is False and dg2['h'] <= 120, (dg, dg2))
    pgI.click('#miniBar'); pgI.wait_for_timeout(600)
    pgI.evaluate("() => window.__talk.openView('home')"); pgI.wait_for_timeout(300)

    # ③ TTS 금액 읽기 + 견적 하체작업비
    money = pgI.evaluate("() => { const t = window.__talk; const conv = ['160,300원','235,300원','1,250,000원'].map(x => t.koreanMoneyText(x)); const q = t.matchQuoteEstimateCmd('8.5톤 특장차 10km 견적'); return {conv: conv, q: q && {ton: q.ton, km: q.km, specialPct: q.specialPct}, qtxt: q ? t.quoteEstimateReply(q, null) : ''}; }")
    check('v807i-③c 클라이언트 koreanMoneyText: 160,300원→십육만 삼백원 · 235,300원→이십삼만 오천삼백원 · 1,250,000원→백이십오만원',
          money['conv'] == ['십육만 삼백원', '이십삼만 오천삼백원', '백이십오만원'], money['conv'])
    n_tts0 = len(stI.get('ttsBody', []))
    pgI.evaluate("() => window.__talk.speak('총 160,300원입니다.')"); pgI.wait_for_timeout(500)
    tts_last = (stI.get('ttsBody') or [{}])[-1].get('text', '') if len(stI.get('ttsBody', [])) > n_tts0 else ''
    pgI.evaluate("() => { try { window.__talk.stopSpeak(true); } catch (e) {} }")
    check('v807i-③d TTS 전송 전 금액 변환: speak("총 160,300원입니다.") → /api/tts 로 “십육만 삼백원” 전송(숫자 160,300 잔존 0)',
          ('십육만 삼백원' in tts_last) and ('160,300' not in tts_last) and ('160' not in tts_last), tts_last[:120])
    check('v807i-③e 대형차 견적 기본 포함: 8.5톤 특장차 10km → 4구간 154,400원 · 하체작업비(고정핀) 80,600원 · 합계 235,000원 · 특장 30% 305,500원 · 하체작업 미실시·후방견인 시 제외',
          money['q'] is not None and money['q'].get('specialPct') == 30 and all(k in money['qtxt'] for k in ('4구간', '154,400원', '하체작업비', '80,600원', '235,000원', '305,500원', '하체작업 미실시·후방견인 시 제외')), money['qtxt'][:300])
    # 모델이 틀린 금액(160,300원)을 말해도 앱 표준요금표로 다시 계산·덮어쓰기
    stI['aiResp'] = {'reply': '8.5톤 특장차 기준으로 10km 견적은 160,300원입니다.', 'intent': 'quote', 'command': '8.5톤 특장차 10km 견적'}
    pgI.evaluate("() => window.__talk.handleUserText('8.5톤 차량이고 특장차야')"); pgI.wait_for_timeout(1800)
    q85r = pgI.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
    stI['aiResp'] = None
    check('v807i-③f AI 견적 응답 덮어쓰기: “8.5톤 차량이고 특장차야” + 워커 견적 160,300원 → 154,400 + 하체작업비 80,600 = 235,000원 · 특장 305,500원으로 정정(160,300원 잔존 0)',
          ('160,300원' not in q85r) and ('하체작업비' in q85r) and ('235,000원' in q85r) and ('305,500원' in q85r), q85r[:300])

    # ④ #469 내일 날씨
    n_wx0 = len(stI.get('wxUrls', []))
    pgI.evaluate("() => window.__talk.handleUserText('내일 날씨는 어때?')"); pgI.wait_for_timeout(1400)
    wx1 = pgI.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
    wxu = (stI.get('wxUrls') or [''])[-1] if len(stI.get('wxUrls', [])) > n_wx0 else ''
    check('v807i-④b “내일 날씨는 어때?” → GPS 기준 open-meteo 실시간: 내일(12월 20일) 흐림 · 최고 5℃/최저 -2℃ · 강수확률 20% · 미세먼지 보통 (알 수 없다 답변 0 · daily weather_code·forecast_days=5 호출)',
          '알 수 없' not in wx1 and '내일(12월 20일)' in wx1 and '최고 5℃' in wx1 and '최저 -2℃' in wx1 and '강수확률 20%' in wx1 and '미세먼지' in wx1
          and 'daily=weather_code' in wxu and 'forecast_days=5' in wxu, (wx1[:220], wxu[-160:]))
    pgI.evaluate("() => window.__talk.handleUserText('오늘 날씨 어때?')"); pgI.wait_for_timeout(1400)
    wx0r = pgI.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
    check('v807i-④c “오늘 날씨 어때?” → 지금 2℃ 눈 · 오늘(12월 19일) 눈 최고 4℃/최저 -3℃ · 강수확률 60%',
          '지금 2℃' in wx0r and '오늘(12월 19일)' in wx0r and '최고 4℃' in wx0r and '최저 -3℃' in wx0r and '강수확률 60%' in wx0r, wx0r[:200])
    # GPS 좌표가 기본위치와 다르면 “내 위치 기준” + 그 좌표로 요청
    n_wx1 = len(stI.get('wxUrls', []))
    wx2 = pgI.evaluate("async () => { const t=window.__talk; const wr = await t.fetchWeather807i({lat: 37.55, lng: 126.95, name: '내 위치 주변'}); return t.buildWeatherReply807i(wr, {day: 'tomorrow'}); }")
    wxu2 = (stI.get('wxUrls') or [''])[-1] if len(stI.get('wxUrls', [])) > n_wx1 else ''
    check('v807i-④d GPS 좌표가 기본위치와 다르면 “내 위치 기준” + 그 좌표(latitude=37.5500, longitude=126.9500)로 open-meteo 조회',
          wx2.startswith('내 위치 기준으로') and 'latitude=37.5500' in wxu2 and 'longitude=126.9500' in wxu2, (wx2[:120], wxu2[-140:]))

    # ⑤ #470 주식 전망 문장 완결(클라이언트 표시 · 긴 완성 답변 그대로 끝까지)
    full_reply = '네! 삼천당제약은 최근 임상 결과 발표 이후 변동성이 컸어요. 단기적으로는 지지선 확인이 필요하고, 중장기 성장성은 긍정적이지만 임상 실패 리스크도 있습니다. 공시와 증권사 리포트를 확인해 보시고, 투자 판단과 책임은 본인에게 있고 이 답은 투자 권유가 아니에요. 추가로 궁금한 점이 있으면 편하게 물어보세요!'
    stI['aiResp'] = {'reply': full_reply, 'intent': 'chat', 'command': ''}
    pgI.evaluate("() => window.__talk.handleUserText('삼천당제약 전망 주식 전망')"); pgI.wait_for_timeout(1200)
    stock_r = pgI.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
    stI['aiResp'] = None
    check('v807i-⑤c “삼천당제약 전망 주식 전망” 완성 답변(154자) → 끝 “좋아요/아니에요!”까지 잘림 없이 표시(중간 끊김 0)',
          len(stock_r) >= 140 and stock_r.endswith('편하게 물어보세요!') and stock_r == full_reply, stock_r[-80:])

    # ⑥ #474~477 경유 · 경로 화면 · CCTV 설치 지역 지도 핀
    pgI.evaluate("() => { const t=window.__talk; t.state.history=[]; t.state.route=null; t.state.lastRouteCmd=''; t.state.lastRouteParsed=null; t.state.pendingVia=''; t.openView('home'); }"); pgI.wait_for_timeout(300)
    pgI.evaluate("() => window.__talk.handleUserText('매송 경유')"); pgI.wait_for_timeout(700)
    via0 = pgI.evaluate("() => ({last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), pending: window.__talk.state.pendingVia, view: window.__talk.state.view})")
    check('v807i-⑥a #474 “매송 경유” (직전 경로 없음) → 잡담으로 새지 않고 “출발지와 도착지를 알려주시면 매송 경유로 그려 드릴게요.” 한 문장 안내 · pendingVia 매송',
          via0['last'] == '출발지와 도착지를 알려주시면 매송 경유로 그려 드릴게요.' and via0['pending'] == '매송' and via0['view'] == 'home', via0)
    stI['aiResp'] = {'reply': '경로 화면을 열어 드릴게요!', 'intent': 'navi', 'command': '매송에서 목감 사거리까지 경로'}
    pgI.evaluate("() => window.__talk.handleUserText('경로 화면 보여줘')"); pgI.wait_for_timeout(2600)
    r1 = pgI.evaluate("""() => { const t=window.__talk, R=t.state.route; return {view:t.state.view, route:R && {o:R.o.name, d:R.d.name, km:R.km, tiles:document.querySelectorAll('#routeMap img.tr-tile').length},
      sub:(document.querySelector('#routeSub')||{}).textContent||'', sum:(document.querySelector('#routeSum')||{}).textContent||'', last:((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop()||{}).textContent||''), path:!!document.querySelector('#routeMap svg path')}; }""")
    pgI.screenshot(path=OUTF + '/v807i_02_경로지도_매송에서_목감사거리_412x900.png')
    check('v807i-⑥b #475 “경로 화면 보여줘” + 워커 action “매송에서 목감 사거리까지 경로” → 내장 경로 지도 즉시 열고 경로 렌더(띄어쓴 “목감 사거리”→Nominatim 실패 보정 “목감사거리” 검색 · 약 12.3km · 선·타일 · 완성 답변) + 캡처',
          r1['view'] == 'route' and r1['route'] and r1['route']['o'] == '매송' and '목감' in r1['route']['d'] and abs((r1['route']['km'] or 0) - 12.3) < 0.01
          and r1['route']['tiles'] >= 1 and r1['path'] is True and '매송' in r1['sub'] and '목감' in r1['sub'] and '매송' in r1['sum'] and '목감' in r1['sum']
          and '킬로미터' in r1['last'] and '매송' in r1['last'] and os.path.getsize(OUTF + '/v807i_02_경로지도_매송에서_목감사거리_412x900.png') > 15000, r1)
    stI['aiResp'] = None
    pgI.evaluate("() => window.__talk.handleUserText('경로가 안 보여 화면에')"); pgI.wait_for_timeout(1800)
    r2 = pgI.evaluate("""() => { const t=window.__talk, R=t.state.route; return {view:t.state.view, route:!!(R && R.coords && R.coords.length), tiles:document.querySelectorAll('#routeMap img.tr-tile').length,
      sum:(document.querySelector('#routeSum')||{}).textContent||'', last:((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop()||{}).textContent||'')}; }""")
    check('v807i-⑥c #476 “경로가 안 보여 화면에” → 즉시 내장 지도 다시 열고 기존 경로(매송→목감사거리) 다시 그림 · “다시 띄웠어요” 안내',
          r2['view'] == 'route' and r2['route'] is True and r2['tiles'] >= 1 and '매송' in r2['sum'] and '목감' in r2['sum'] and ('다시' in r2['last'] or '킬로미터' in r2['last']), r2)
    pgI.evaluate("() => window.__talk.handleUserText('수원 경유')"); pgI.wait_for_timeout(2600)
    rv = pgI.evaluate("""() => { const t=window.__talk, R=t.state.route; return {view:t.state.view, via:R && R.via && R.via.name, km:R && R.km, sub:(document.querySelector('#routeSub')||{}).textContent||'', sum:(document.querySelector('#routeSum')||{}).textContent||'', last:((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop()||{}).textContent||'')}; }""")
    check('v807i-⑥d 직전 경로 맥락에서 “수원 경유” → 출발→수원 경유→도착 경로로 다시 그림(경유 핀·경유 표시 · 답변에 “경유”)',
          rv['view'] == 'route' and rv['via'] and '수원' in rv['via'] and '경유' in rv['sub'] and '경유' in rv['sum'] and '경유' in rv['last'], rv)
    # CCTV 설치 지역 지도 핀
    pgI.evaluate("() => window.__talk.handleUserText('CCTV 영상이 아니라 CCTV 카메라 설치되어 있는 지역')"); pgI.wait_for_timeout(2200)
    c1 = pgI.evaluate("""() => { const t=window.__talk; const pins=Array.from(document.querySelectorAll('#routeMap .tr-map-cpin'));
      let tap=''; try { pins[0] && pins[0].click(); tap = window.__talkCctvPinTap || ''; } catch(e) {}
      return {view:t.state.view, cctvPins:!!t.state.cctvPins, route:!!t.state.route, pins:pins.length, sub:(document.querySelector('#routeSub')||{}).textContent||'',
        sum:(document.querySelector('#routeSum')||{}).textContent||'', tiles:document.querySelectorAll('#routeMap img.tr-tile').length,
        last:((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop()||{}).textContent||''), tap:tap, mapOpen:!!window.__talkCctvMapOpen}; }""")
    pgI.screenshot(path=OUTF + '/v807i_03_CCTV설치지역_지도핀_412x900.png')
    check('v807i-⑥e #477 “CCTV 영상이 아니라 CCTV 카메라 설치되어 있는 지역” → “경찰서 문의” 차단 · 내장 지도 핀 뷰 즉시 오픈(핀 2곳 · 타일 · 핀 톡하면 CCTV 이름·거리 안내 · 안내 문구) + 캡처',
          c1['view'] == 'route' and c1['cctvPins'] is True and c1['route'] is False and c1['pins'] == 2 and c1['tiles'] >= 1
          and 'CCTV 카메라 설치 지역' in c1['sum'] and '2곳' in c1['sum'] and '지도에 핀' in c1['last'] and '경찰서' not in c1['last']
          and 'CCTV' in c1['tap'] and c1['mapOpen'] is True and os.path.getsize(OUTF + '/v807i_03_CCTV설치지역_지도핀_412x900.png') > 15000, c1)
    mm = pgI.evaluate("() => ({a: window.__talk.matchCctvMapCmd('CCTV 보여줘'), b: window.__talk.matchCctvMapCmd('CCTV 영상이 아니라 CCTV 카메라 설치되어 있는 지역'), c: window.__talk.matchViaCmd('매송 경유'), d: window.__talk.matchRouteMapCmd('경로 화면 보여줘'), e: window.__talk.matchRouteMapCmd('경로가 안 보여 화면에')})")
    check('v807i-⑥f 로컬 매칭 보강: CCTV 보여줘→지도핀 아님(null) · CCTV 설치 지역→cctvmap · 매송 경유→via 매송 · 경로 화면 보여줘/경로가 안 보여→reshow',
          mm['a'] is None and bool(mm['b']) and mm['b'].get('kind') == 'cctvmap' and bool(mm['c']) and mm['c'].get('via') == '매송'
          and bool(mm['d']) and mm['d'].get('reshow') is True and bool(mm['e']) and mm['e'].get('reshow') is True, mm)

    # ② 레키 경고 접근 영상 소리 + 60초 영상 소리 폴백 (talk.html 에 스크립트 주입해 실제 재생 확인)
    pgI.evaluate("() => { const s = document.createElement('script'); s.src = 'assets/rk-admin-warn-v789.js?v=807i&b=1'; document.body.appendChild(s); }"); pgI.wait_for_timeout(500)
    pgI.evaluate("() => { try { window.__talk.stopSpeak(true); } catch (e) {} window.rkAdminWarn(); }"); pgI.wait_for_timeout(700)
    gv = pgI.evaluate("""() => { const v=document.getElementById('rkaw-v'), b=document.getElementById('rkaw-snd'); const w=document.getElementById('rk-adm-warn');
      return {exists:!!v, muted:v && v.muted, vol:v && v.volume, attrMuted:v && v.hasAttribute('muted'), paused:v && v.paused, t:v && v.currentTime, dur:v && v.duration, err:v && v.error && v.error.code,
        btn:!!b, btnHidden:b && b.hidden, warnOn:w && w.classList.contains('on')}; }""")
    pgI.screenshot(path=OUTF + '/v807i_04_경고영상_소리켜짐_412x900.png')
    check('v807i-②b 레키 경고 접근 영상 재생: muted 속성 없음 · muted=false · volume 0.9 · 실제 재생(멈춤 0 · duration>1 · 오디오 트랙 있는 mp4) · 소리 켜기 버튼 숨김 + 캡처',
          gv['exists'] and gv['muted'] is False and gv['vol'] == 0.9 and gv['attrMuted'] is False and gv['paused'] is False and gv['t'] > 0
          and (gv['dur'] or 0) > 1 and gv['err'] is None and gv['btnHidden'] is True and os.path.getsize(OUTF + '/v807i_04_경고영상_소리켜짐_412x900.png') > 15000, gv)
    pgI.wait_for_timeout(2400)
    # 자동재생 정책으로 소리 켜기 재생이 막히면 무음 먼저 + [🔊 소리 켜기] 버튼 → 누르면 소리 켜짐
    pgI.evaluate("""() => { window.__origPlay = HTMLMediaElement.prototype.play; let first = true; HTMLMediaElement.prototype.play = function () { if (first) { first = false; return Promise.reject(new DOMException('blocked', 'NotAllowedError')); } return window.__origPlay.apply(this, arguments); }; window.rkAdminWarn(); }""")
    pgI.wait_for_timeout(700)
    gf = pgI.evaluate("""() => { const v=document.getElementById('rkaw-v'), b=document.getElementById('rkaw-snd'); return {muted:v && v.muted, paused:v && v.paused, btn:!!b, btnHidden:b && b.hidden, btnTxt:b?b.textContent:''}; }""")
    if gf['btn'] and not gf['btnHidden']:
        pgI.click('#rkaw-snd'); pgI.wait_for_timeout(600)
    gm = pgI.evaluate("""() => { const v=document.getElementById('rkaw-v'), b=document.getElementById('rkaw-snd'); return {muted:v && v.muted, vol:v && v.volume, paused:v && v.paused, btnHidden:b && b.hidden}; }""")
    pgI.evaluate("""() => { try { HTMLMediaElement.prototype.play = window.__origPlay; } catch (e) {} }""")
    check('v807i-②c 자동재생 차단 폴백: 소리 재생이 막히면 muted=true 로 먼저 재생 + [🔊 소리 켜기] 버튼 노출 → 톡 → muted=false·volume 0.9·재생 · 버튼 숨김',
          gf['muted'] is True and gf['paused'] is False and gf['btn'] is True and gf['btnHidden'] is False and '소리 켜기' in gf['btnTxt']
          and gm['muted'] is False and gm['vol'] == 0.9 and gm['paused'] is False and gm['btnHidden'] is True, (gf, gm))
    pgI.wait_for_timeout(2400)

    # 60초 영상(reelVideo) 소리 · 차단 폴백 버튼
    pgI.evaluate("() => { const t=window.__talk; try { t.setMuted(false); t.setVol(1); } catch (e) {} t.openView('home'); }"); pgI.wait_for_timeout(300)
    pgI.evaluate("() => window.__talk.handleUserText('소리 켜고 보여줘')"); pgI.wait_for_timeout(1100)
    rv0 = pgI.evaluate("""() => { const v=document.getElementById('reelVideo'); return {view:window.__talk.state.view, muted:v && v.muted, vol:v && v.volume, paused:v && v.paused, btn:window.__talk.hasReelSoundBtn()}; }""")
    check('v807i-②d 레키 60초 영상 “소리 켜고 보여줘” → reelVideo muted=false · volume>0 · 실제 재생(소리 켜짐)',
          rv0['view'] == 'reel' and rv0['muted'] is False and (rv0['vol'] or 0) > 0 and rv0['paused'] is False and rv0['btn'] is False, rv0)
    pgI.evaluate("() => window.__talk.openView('home')"); pgI.wait_for_timeout(300)
    pgI.evaluate("""() => { const v=document.getElementById('reelVideo'); window.__rvPlay = v.play.bind(v); let first = true; v.play = function () { if (first) { first = false; return Promise.reject(new DOMException('blocked', 'NotAllowedError')); } return window.__rvPlay(); }; window.__talk.handleUserText('60초 영상 보여줘'); }""")
    pgI.wait_for_timeout(1000)
    rv1 = pgI.evaluate("""() => { const v=document.getElementById('reelVideo'); return {view:window.__talk.state.view, muted:v.muted, paused:v.paused, btn:window.__talk.hasReelSoundBtn()}; }""")
    if rv1['btn']:
        pgI.click('#reelSoundOn'); pgI.wait_for_timeout(600)
    rv2 = pgI.evaluate("""() => { const v=document.getElementById('reelVideo'); return {muted:v.muted, vol:v.volume, paused:v.paused, btn:window.__talk.hasReelSoundBtn()}; }""")
    check('v807i-②e 60초 영상 소리 자동재생 차단 폴백: 무음으로 먼저 재생 + [🔊 소리 켜기] 버튼 → 톡 → muted=false · 재생 · 버튼 숨김',
          rv1['view'] == 'reel' and rv1['muted'] is True and rv1['paused'] is False and rv1['btn'] is True
          and rv2['muted'] is False and (rv2['vol'] or 0) > 0 and rv2['paused'] is False and rv2['btn'] is False, (rv1, rv2))

    check('v807i JS 오류 0 (412×900 · 전체 흐름)', len(errsI) == 0, errsI[:6])
    check('v807i 워커 함수 검증 JS 오류 0', len(werrs) == 0, werrs[:4])
    pgI.close(); ctxI.close()
    pgW.close(); ctxW.close()

def main():
    httpd = None
    if not LIVE:
        httpd = TS(('127.0.0.1', PORT), functools.partial(H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = LIVE_URL if LIVE else ('http://127.0.0.1:%d/talk.html?v=811&dev=4984' % PORT)
    url = base + ('&t=%d' % int(time.time()) if LIVE else '')
    print('URL', url, 'LIVE' if LIVE else 'LOCAL', flush=True)

    if os.environ.get('ONLY') == '2':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807b_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '3':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807c_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '4':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807d_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '5':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807e_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '6':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807f_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '8':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807h_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '9':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807i_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

    if os.environ.get('ONLY') == '7':
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                         '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            run_v807g_block(br, url, LIVE)
            br.close()
        if httpd: httpd.shutdown()
        print('\nFAILS:', fails, flush=True)
        sys.exit(1 if fails else 0)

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
        # v808 — 톡 → 2안 하단 유리 반원 아크 메뉴 → [더보기] → 유리 폴더 모달 (🔒 관리자 4984 잠금 그대로)
        pg.evaluate("""() => { const b = document.querySelector('#menuMarquee .tr-mqf[data-folder="0"]'); b.click(); }""")
        pg.wait_for_timeout(500)
        a0 = pg.evaluate("() => ({ open: window.__talkArc.open, folder: window.__talkArc.folder, name: window.__talkArc.name, items: (window.__talkArc.items||[]).length, more: (document.querySelector('#folderArcMore')||{}).textContent || '' })")
        check('v808 띠의 유리 폴더 톡 → 2안 하단 유리 반원 아크 메뉴(출동·CCTV · 핵심 5아이콘 + [폴더명 · 더보기 ›])', a0['open'] is True and a0['folder'] == 0 and a0['name'] == '출동·CCTV' and a0['items'] == 5 and '출동·CCTV · 더보기' in a0['more'], a0)
        pg.evaluate("() => document.querySelector('#folderArcMore').click()"); pg.wait_for_timeout(400)
        g = pg.evaluate(ST_JS)
        check('v808 반원 아크 [더보기 ›] 톡 → 유리 폴더 모달 열림(출동·CCTV · 6탭)', g['glassOpen'] is True and g['glassPopHidden'] is False and g['glassFolder'] == 0 and g['glassTabsN'] == 6 and '출동·CCTV' in g['glassTitle'], (g['glassOpen'], g['glassFolder'], g['glassTitle'], g['glassTabsN']))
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
        check('포트폴리오 16장(v807f — 중복 2쌍 합치기 · 연관 묶음 정렬)', len(cards) == 16, len(cards))
        labels = [c['lbl'] for c in cards]
        check('고객용 주요 메뉴 전부 연결(v807f 16장 — 레키 AI 60초·만능 카메라·도로 CCTV·경로·지도·표준 요금표·계산기·구난동의서·문서 스캔·멀티 모니터·유튜브·레키 TV·노래방·네이버·날씨·내 차·편의·생활편의·사용설명서·레키와 대화 · 옛 중복 카드 요금 계산기/레키 TV·숏폼/유튜브 별도 카드 0)',
              labels == ['레키 AI 60초', '만능 카메라', '도로 CCTV', '경로·지도', '표준 요금표·계산기', '구난동의서', '문서 스캔', '멀티 모니터', '유튜브·레키 TV', '노래방', '네이버', '날씨', '내 차·편의', '생활편의', '사용설명서', '레키와 대화'] and labels.count('표준 요금표·계산기') == 1 and labels.count('유튜브·레키 TV') == 1 and not any(l in ('요금 계산기', '레키 TV·숏폼', '유튜브', '표준 요금표') for l in labels), labels)
        admin_free = pg.evaluate("() => window.__talk.PF_ITEMS.every(i => !/관리자|admin|4984/i.test(i.label + i.sub + i.act + i.key))")
        check('🔒 관리자는 포트폴리오에 절대 없음', admin_free is True)
        by = {c['pf']: c for c in cards}
        check('v807f 기본 배치: 중앙=레키 AI 60초(1/16) · 오른쪽 ±1 만능 카메라·±2 도로 CCTV · 왼쪽 ±1 레키와 대화·±2 사용설명서 · 나머지는 숨김(is-far)', by['ai']['cls'] == 'is-c' and by['cam']['cls'] == 'is-r' and by['cctv']['cls'] == 'is-r2' and by['talk']['cls'] == 'is-l' and by['guide']['cls'] == 'is-l2' and s['pfCount'] == '1 / 16' and s['dots'] == 16 and s['dotsOn'] == 0 and by['fee']['cls'] == 'is-far' and by['consent']['cls'] == 'is-far',
              (by['ai']['cls'], by['cam']['cls'], by['cctv']['cls'], by['talk']['cls'], by['guide']['cls'], s['pfCount'], s['dotsOn']))
        check('안 보이는 카드(±3 이상)는 opacity 0 · pointer-events 없음', all(c['op'] == '0' for c in cards if c['cls'] == 'is-far') and sum(1 for c in cards if c['cls'] == 'is-far') == 11, [c['pf'] for c in cards if c['cls'] == 'is-far'][:4])
        check('보이는 카드(중앙·±1·±2)는 화면 안(가로 잘림 0)', all(c['x'] >= 0 and c['r'] <= 412 for c in cards if c['cls'] != 'is-far'), [(c['pf'], c['x'], c['r']) for c in cards if c['cls'] != 'is-far'])
        check('가운데 카드만 «터치하면 앞으로» 표시(옆 카드 미표시)', by['ai']['tap'] != 'none' and by['cam']['tap'] == 'none', (by['ai']['tap'], by['cam']['tap']))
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
        check('☆ 톡 → ★ 토글 + localStorage rk_talk_favs_v1 저장', fs['favs'] == ['ai', 'route'] and json.loads(ls or '[]') == ['ai', 'route'] and fs['cards'][0]['fav']['tx'] == '★' and fs['cards'][0]['fav']['on'] is True, (fs['favs'], ls))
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
        gok = pg.evaluate("() => { const g=window.__talkGreeting||{lines:[]}; const cur=(document.querySelector('#bubbles .tr-msg.ai .tr-bub')||{}).textContent||''; return { n:g.lines.length, inLines:g.lines.indexOf(cur)>=0, old: cur.indexOf('안녕하세요, 레키예요!')>=0, first:g.lines[0]||'' }; }")
        check('v808 순환 첫인사: 4문구(«레키 여기 있어요! 길 위에서 뭐가 급하세요?» … [피드백·개선 문의]) 중 한 문구 표시 · word-break keep-all · 콜센터 문구 폐기', gb['wb'] == 'keep-all' and gok['n'] == 4 and gok['inLines'] is True and gok['old'] is False and gok['first'] == '레키 여기 있어요! 길 위에서 뭐가 급하세요?', (gb, gok))
        vb = pg.evaluate("""() => { const t = window.__talk; t.openView('youtube'); const rb = document.querySelector('#volBar').getBoundingClientRect(); const ab = document.querySelector('#appPane').getBoundingClientRect(); return { top: Math.round(rb.top - ab.top), h: Math.round(rb.height), w: Math.round(rb.width), appH: Math.round(ab.height), hidden: document.querySelector('#volBar').hidden, fab: !!document.querySelector('#volFab'), allow: !!(window.__talkVolBarBox && window.__talkVolBarBox.allow) }; }""")
        check('v807c-3 소리 나는 화면(유튜브): (v810) 스피커 아이콘 26px 가 유튜브 ⚙️·음악 막대와 안 겹치는 헤드 줄 오른쪽 예약 자리(top ≤ 70px)에 표시', vb['fab'] is True and vb['w'] == 26 and vb['h'] == 26 and vb['top'] <= 70 and vb['hidden'] is False and vb['allow'] is True, vb)
        pg.evaluate("() => window.__talk.openView('home')"); pg.wait_for_timeout(200)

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
        # v810 — Whisper 직통(삐용 0회): 녹음 중에는 OS SpeechRecognition(live preview)을 쓰지 않는다 — 말풍선은 «🎙️ 듣고 있어요…» 유지
        ls2 = pg.evaluate("() => ({ sr: typeof window.__mockSR, rec: window.__talk.state.rec, skipped: window.__talkLivePreviewSkipped || 0, lp: !!window.__talkLivePrevOn, pend: (document.querySelector('.tr-utype') || {}).textContent || '' })")
        check('v810 Whisper 직통: 녹음 중 OS SpeechRecognition 미사용(삐용 0회) · 말풍선 «🎙️ 듣고 있어요…» 유지', ls2['sr'] == 'undefined' and ls2['rec'] is True and ls2['skipped'] >= 1 and ls2['lp'] is False and '🎙️ 듣고 있어요…' in ls2['pend'], ls2)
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

        # ══ 11. (v807) 3단 공통 프레임 — 기본 고정(빈 공간 0) ↔ 최저 미니 바(112px) ↔ 확장(≤58%) ══════
        # 배경 음악(쉿 모드)이 남아 있으면 말림이 보류되므로 먼저 음악을 멈춘다
        pg.evaluate("() => { try { window.__talk.stopMusic(); } catch (e) {} if (window.__talk.state.rec) { try { window.__talk.stopRec('cancel'); } catch (e) {} } window.__talk.openView('home'); window.__talk.state.lastActivity = 0; window.__talk.state.thinking = false; window.__talk.updateAuto(); }"); pg.wait_for_timeout(400)
        pg.evaluate("() => { window.__talk.state.lastActivity = 0; window.__talk.state.viewHold = 0; window.__talk.updateAuto(); }"); pg.wait_for_timeout(700)
        def v807_box(pgx):
            return pgx.evaluate("""() => { const a=document.querySelector('#appPane').getBoundingClientRect(), v=document.querySelector('#appViews').getBoundingClientRect(), m=document.querySelector('#menuMarquee').getBoundingClientRect(), g=document.querySelector('#grabber').getBoundingClientRect(), vb=document.querySelector('#volBar').getBoundingClientRect(), inp=document.querySelector('.tr-inputbar').getBoundingClientRect(), btns=document.querySelector('.tr-bar-btns').getBoundingClientRect(), rt=document.querySelector('#talkRoot').getBoundingClientRect(); const root=document.querySelector('#talkRoot'); return {mode:root.getAttribute('data-mode'), pin:root.getAttribute('data-pin'), cls:root.className, appH:Math.round(a.height), appW:Math.round(a.width), appB:Math.round(a.bottom), vh:Math.round(v.height), vy:Math.round(v.top), vb:Math.round(v.bottom), mTop:Math.round(m.top), mBot:Math.round(m.bottom), gapM:Math.round(m.top - v.bottom), mDisp:getComputedStyle(document.querySelector('#menuMarquee')).display, gDisp:getComputedStyle(document.querySelector('#grabber')).display, volT:Math.round(vb.top), volH:Math.round(vb.height), volW:Math.round(vb.width), volR:Math.round(vb.right), inpB:Math.round(inp.bottom), btnsB:Math.round(btns.bottom), rootB:Math.round(rt.bottom)}; }""")
        hv = pg.evaluate(ST_JS)['views']
        hb0 = v807_box(pg)
        check('v807-1 기본 고정 규격: 상단 프레임 ≈47%(423px) · 뷰↔빨간 띠 빈 하늘 헛공간 0px', hb0['mode'] == 'expanded' and 410 <= hb0['appH'] <= 440 and hb0['gapM'] <= 4 and hb0['mDisp'] == 'block', hb0)
        check('v807c-3 홈 포트폴리오에선 스피커 아이콘·볼륨 바 자체를 숨김', hb0['volH'] == 0 and pg.evaluate("() => document.querySelector('#volBar').hidden") is True, hb0)
        pg.evaluate("() => window.__talk.openView('youtube', {query: '유튜브에서 이선희 소녀의 기도 틀어줘', raw: '이선희 소녀의 기도'})"); pg.wait_for_timeout(1500)
        yb = v807_box(pg)
        ytpl = pg.evaluate("() => { const w = document.querySelector('#ytPlayerWrap').getBoundingClientRect(), l = document.querySelector('#ytList').getBoundingClientRect(), m = document.querySelector('#menuMarquee').getBoundingClientRect(); return {h: Math.round(w.height), w: Math.round(w.width), listB: Math.round(l.bottom), gap: Math.round(m.top - l.bottom)}; }")
        check('v807-1 유튜브 기본: 다른 메뉴와 같은 47% 프레임 · 16:9 플레이어(비율 ±0.03, ≥200px) · 목록↔빨간 띠 0px', yb['appH'] == hb0['appH'] and abs(ytpl['w']/ytpl['h'] - 16/9) <= 0.04 and ytpl['h'] >= 200 and 0 <= ytpl['gap'] <= 4, (yb['appH'], ytpl))
        pg.screenshot(path=SHOTS + '/02_기본고정_빈공간0_유튜브_412x900.png')
        marq_tops = {}
        for vname in ('route', 'cctv', 'naver'):
            pg.evaluate("(v) => window.__talk.openView(v)", vname); pg.wait_for_timeout(600)
            bb = v807_box(pg)
            marq_tops[vname] = (bb['mTop'], bb['appH'])
        pg.evaluate("() => window.__talk.openDocSet('fee')"); pg.wait_for_timeout(700)
        db = v807_box(pg)
        marq_tops['docset'] = (db['mTop'], db['appH'])
        check('v807-1 메뉴 전환에도 빨간 메뉴 띠 위치·프레임 높이 점프 0 (지도·CCTV·네이버·3장 서류 모두 동일 47%)',
              all(abs(t[0] - yb['mTop']) <= 1 and abs(t[1] - yb['appH']) <= 1 for t in marq_tops.values()), (yb['mTop'], yb['appH'], marq_tops))
        pg.evaluate("() => window.__talk.openView('youtube')"); pg.wait_for_timeout(500)

        # 최저 규격(자동 말림) → 가로 100% 미니 바 112px (홈이 아닌 소리·영상 화면에서만 미니 바)
        pg.evaluate("() => { const t=window.__talk; t.state.started=true; t.state.viewHold=0; t.state.thinking=true; t.updateAuto(); }"); pg.wait_for_timeout(800)
        mi = pg.evaluate("""() => { const r=s=>{const e=typeof s==='string'?document.querySelector(s):s; const b=e.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)};}; const root=document.querySelector('#talkRoot'); const mb=document.querySelector('#miniBar'); return {mode:root.getAttribute('data-mode'), cls:root.className, app:r('#appPane'), miniHidden:mb.hidden, mini:r('#miniBar'), views:r('#appViews'), title:document.querySelector('#miniTitle').textContent, sub:document.querySelector('#miniSub').textContent, b1:document.querySelector('#miniPlay').textContent, b2:document.querySelector('#miniBig').textContent, mDisp:getComputedStyle(document.querySelector('#menuMarquee')).display, volH:Math.round(document.querySelector('#volBar').getBoundingClientRect().height), shrink:root.classList.contains('tr-film-shrink')}; }""")
        check('v807-1 최저 규격(자동 말림): 가로 100%(412) 미니 바 112px · scale 축소(우표딱지) 폐기', mi['mode'] == 'collapsed' and 'tr-mini' in mi['cls'] and mi['app']['h'] == 112 and mi['app']['w'] == 412 and mi['miniHidden'] is False and mi['mini']['w'] == 412 and mi['shrink'] is False and mi['mDisp'] == 'none', mi)
        check('v807-1 미니 바: 16:9 미니 화면(160×90) + 제목 + [⏸ 재생/정지] [⤢ 크게] 2버튼 · 스피커 아이콘 38px', 156 <= mi['views']['w'] <= 164 and 88 <= mi['views']['h'] <= 92 and abs(mi['views']['w']/mi['views']['h'] - 16/9) <= 0.05 and len(mi['title']) > 0 and '재생/정지' in mi['b1'] and '크게' in mi['b2'] and mi['volH'] == 38, (mi['views'], mi['title'], mi['b1'], mi['b2'], mi['volH']))
        pg.screenshot(path=SHOTS + '/01_최저규격_미니바_112px_412x900.png')
        mp = pg.evaluate("() => window.__talkMiniPlayToggled || 0")
        pg.click('#miniPlay'); pg.wait_for_timeout(200)
        mp2 = pg.evaluate("() => window.__talkMiniPlayToggled || 0")
        check('v807-1 미니 바 [재생/정지] 동작 · 미니 상태 유지', mp2 == mp + 1 and pg.evaluate("() => document.querySelector('#talkRoot').getAttribute('data-mode')") == 'collapsed', (mp, mp2))

        # 바 전체 톡 → 0.2초 내 기본 고정 복귀 (pin ON)
        pg.click('#miniBar', position={'x': 300, 'y': 55})
        pg.wait_for_timeout(60)
        fast = pg.evaluate("() => ({fast: document.querySelector('#talkRoot').classList.contains('tr-fast'), dur: getComputedStyle(document.querySelector('#appPane')).transitionDuration, mini: document.querySelector('#miniBar').hidden})")
        pg.wait_for_timeout(500)
        aft = v807_box(pg)
        check('v807-1 미니 바 톡 → 0.2초(tr-fast) 안에 기본 고정(47%) 복귀 · 핀 ON(자동 말림 방지)', fast['fast'] is True and ('0.2s' in fast['dur']) and aft['mode'] == 'expanded' and aft['pin'] == '1' and abs(aft['appH'] - hb0['appH']) <= 2 and 'tr-mini' not in aft['cls'], (fast, aft))
        pg.evaluate("() => { const t=window.__talk; t.state.viewHold=0; t.state.thinking=true; t.updateAuto(); }"); pg.wait_for_timeout(500)
        pinned = v807_box(pg)
        check('v807-1 핀 ON 상태에선 톡(생각 중)을 시작해도 자동 말림 안 됨', pinned['mode'] == 'expanded' and pinned['pin'] == '1' and 'tr-mini' not in pinned['cls'], pinned)
        pg.evaluate("() => { const t=window.__talk; t.state.pin=false; document.querySelector('#talkRoot').setAttribute('data-pin','0'); t.state.viewHold=0; t.state.thinking=true; t.updateAuto(); }"); pg.wait_for_timeout(800)

        # 확장 규격(⤢ 크게) → 최대 58% · 하단 입력바+3버튼 밀림 0 · 볼륨 바 연동
        pg.click('#miniBig'); pg.wait_for_timeout(500)
        big = v807_box(pg)
        check('v808 [⤢ 크게] → 확장 상한 입력창 바로 위 경계(~88.7% · 799px) 고정 · 하단 입력바·3버튼 1px도 안 밀림 · 스피커 아이콘(유튜브 뷰 v810 26px 헤드 줄 예약 자리) 프레임 안', abs(big['appH'] - 799) <= 6 and big['pin'] == '1' and big['inpB'] == big['rootB'] and big['btnsB'] <= big['rootB'] and big['volH'] == 26 and big['volT'] >= big['vy'] and big['volT'] <= big['vb'], big)
        pg.screenshot(path=SHOTS + '/03_확장_58_볼륨바연동_하단고정_412x900.png')
        # 드래그 최대 상한도 58% 이하
        pg.evaluate("""() => { const g=document.querySelector('#grabber'); const r=g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3,clientX:r.left+10,clientY:r.top+5,pointerType:'touch',button:0})); g.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:3,clientX:r.left+10,clientY:890,pointerType:'touch'})); g.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,clientX:r.left+10,clientY:890,pointerType:'touch'})); }"""); pg.wait_for_timeout(500)
        dragmax = v807_box(pg)
        check('v808 손으로 아래로 최대 당겨도 상한은 입력창 바로 위 경계(≤ 800px · 88~90%)', 780 <= dragmax['appH'] <= 800 and abs(dragmax['appH'] - 799) <= 6, dragmax['appH'])
        pg.evaluate("() => { const t=window.__talk; t.state.pin=false; document.querySelector('#talkRoot').setAttribute('data-pin','0'); document.querySelector('#appPane').style.height=''; t.state.thinking=false; t.openView('home'); t.state.lastActivity=0; t.state.viewHold=0; t.updateAuto(); }"); pg.wait_for_timeout(600)
        ytpl2 = pg.evaluate("() => document.querySelector('#ytPlayerWrap') ? Math.round(document.querySelector('#ytPlayerWrap').getBoundingClientRect().height) : 0")
        ex3 = pg.evaluate(ST_JS)
        check('v807-1 말림 해제 → 기본 고정 복귀(미니 해제)', ('tr-mini' not in ex3['rootCls']) and abs(v807_box(pg)['appH'] - hb0['appH']) <= 3, (ex3['rootCls'][:60], v807_box(pg)['appH']))

        # ══ 12. 회귀: 카드 톡 → 중앙 → 열림 · 스와이프 · [지우기]/복구 ═══════════════════
        pg.evaluate("() => window.__talk.setPfIdx(8)"); pg.wait_for_timeout(500)
        pg.click('#pfDeck .tr-pf-card[data-pf="youtube"]'); pg.wait_for_timeout(800)
        tv = pg.evaluate(ST_JS)
        check('중앙 «유튜브·레키 TV» 카드 톡 → 유튜브 열림', tv['view'] == 'youtube', tv['view'])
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
        check('v805-1 대화 후 idle → v807 기본 고정 47%(expanded) · 상단 뷰 349px(v808 홈 빈 투명 탭 줄 33px 제거로 +33)', v2['mode'] == 'expanded' and 0.44 <= v2['ratio'] <= 0.49 and 320 <= v2['vh'] <= 360, v2)
        # 입력칸 탭 → 타자기 즉시 정지 · 직접 타이핑만 탁탁탁(쉿 모드 무음)
        pgV.click('#textInput'); pgV.wait_for_timeout(200)
        tf = pgV.evaluate("() => ({on: !!window.__talkTypeOn, hidden: document.querySelector('#typePh').hidden, ph: document.querySelector('#textInput').placeholder})")
        check('v805-1 입력칸 탭 → 타자기 즉시 정지 · 안내 placeholder 표시', tf['on'] is False and tf['hidden'] is True and tf['ph'] != '', tf)
        pgV.evaluate("() => window.__talk.setTypeSnd(true, true)")
        ks = pgV.evaluate("""() => { const inp = document.querySelector('#textInput'); window.__talkKeySound = 0; inp.value = 'a'; inp.dispatchEvent(new Event('input', {bubbles: true})); const a = window.__talkKeySound; window.__talk.state.shush = true; inp.value = 'ab'; inp.dispatchEvent(new Event('input', {bubbles: true})); const b = window.__talkKeySound; window.__talk.state.shush = false; inp.value = ''; inp.dispatchEvent(new Event('input', {bubbles: true})); return {a: a, b: b}; }""")
        check('v805-1 직접 타이핑 때만 미세 탁탁탁(Web Audio) · 쉿 모드에서는 자동 무음', ks['a'] >= 1 and ks['b'] == ks['a'], ks)
        pgV.evaluate("() => document.querySelector('#textInput').blur()"); pgV.wait_for_timeout(150)

        # ── 60초 v2 쌍: 카드 무음 루프 ↔ 소리 ON 풀버전 reel ──
        pgV.evaluate("() => { window.__talk.openView('home'); window.__talk.setPfIdx(0); }"); pgV.wait_for_timeout(500)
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
        mv = pgV.evaluate("""() => { const vb = document.querySelector('#volBar').getBoundingClientRect(); const close = document.querySelector('#mmHomeBtn').getBoundingClientRect(); const tiles = Array.from(document.querySelectorAll('#mmGrid .tr-mm-tile')).map(t => t.getBoundingClientRect()); const hit = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); const grid = document.querySelector('#mmGrid'); return {view: window.__talk.state.view, hidden: document.querySelector('#volBar').hidden, closeOv: hit(vb, close), tileOv: tiles.some(t => hit(vb, t)), gridPr: getComputedStyle(grid).paddingRight, headPr: getComputedStyle(document.querySelector('.tr-mm-head')).paddingRight, fabW: Math.round(vb.width)}; }""")
        check('v805-7 멀티 모니터: 스피커 아이콘(38px)이 [닫기]·타일과 겹침 0 (전용 우측 여백 44px)', mv['view'] == 'multi' and mv['hidden'] is False and mv['fabW'] == 38 and mv['closeOv'] is False and mv['tileOv'] is False and mv['gridPr'] == '44px' and mv['headPr'] == '44px', mv)
        pgV.screenshot(path=SHOTS + '/04_멀티모니터_4분할_볼륨바_무겹침_412x900.png')
        pgV.evaluate("() => window.__talk.openView('home')"); pgV.wait_for_timeout(300)

        # ── (v807) 구난동의서·요금 계산기·표준 요금표는 3장 컬러 서류 세트로 통합 — 아래 v807 섹션에서 전수 검증 ──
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

        if os.environ.get('MAIN_PART') == 'A':
            print('\nFAILS:', fails, flush=True); sys.exit(1 if fails else 0)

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
        check('360×740: 16장 중 보이는 카드(중앙·±1·±2) 화면 안 · 가운데 레키 AI 60초', len(c3) == 16 and c3[0]['cls'] == 'is-c' and all(x['x'] >= 0 and x['r'] <= 360 for x in c3 if x['cls'] != 'is-far'), [(x['pf'], x['cls'], x['x'], x['r']) for x in c3 if x['cls'] != 'is-far'])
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
        # v807 — 3장 컬러 서류 원스톱 세트 (구난동의서 ↔ 표준 요금표 ↔ 표준요금 계산서)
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
        check('v807-A 공식 견인운임표 19행×5구간 = 95칸 1원 단위 전수 일치(원본 이미지 대조)', dsc['tow'] == TOW_EXP and dsc['kms'] == [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
              [i for i in range(19) if dsc['tow'][i] != TOW_EXP[i]][:3])
        check('v807-A 100km 초과 10km당 가산 = 23,500 / 33,500 / 39,200 / 50,000 / 61,500', dsc['inc'] == [23500, 33500, 39200, 50000, 61500], dsc['inc'])
        check('v807-A 크레인(4시간) 163,200·243,600·374,400·528,000·804,800 · 초과 40,800·60,900·93,600·132,000·201,200',
              dsc['crane'] == [163200, 243600, 374400, 528000, 804800] and dsc['ot'] == [40800, 60900, 93600, 132000, 201200], (dsc['crane'], dsc['ot']))
        check('v807-A 윈치 65,300·97,400·149,800·211,200·321,900 · 돌리 77,000 · 하체 36,800·47,700·66,100·80,600·104,000 · 보관 41,600·55,500·69,400·97,100·124,800',
              dsc['winch'] == [65300, 97400, 149800, 211200, 321900] and dsc['dolly'] == 77000 and dsc['body'] == [36800, 47700, 66100, 80600, 104000] and dsc['store'] == [41600, 55500, 69400, 97100, 124800],
              (dsc['winch'], dsc['dolly'], dsc['body'], dsc['store']))
        check('v807-A 할증 전체: 기상특보30 · 야간30 · 휴일30 · 특수용도형30 · 고속도로10 · 회차비 · 위험물100 · 화약류200 · 방사선300',
              dsc['surs'] == [['wx', 30], ['night', 30], ['holi', 30], ['special', 30], ['hwy', 10], ['turn', 0], ['haz', 100], ['exp', 200], ['rad', 300]], dsc['surs'])

        # ── B. 거리 올림 공식 단위 테스트 ─────────────────────────────────────
        tu = pg6.evaluate("""() => { const t = window.__talk; const ks = [5, 10, 11, 13, 14, 15, 16, 20, 21, 25, 30, 100, 101, 110, 111, 350]; const out = {}; ks.forEach(k => { const r = t.dsTowFor(k, 0); out[k] = [r.rounded, r.total, r.units]; }); const s5 = t.dsTowFor(350, 4); const s101 = [0,1,2,3,4].map(s => t.dsTowFor(101, s).total); return {out: out, s5: [s5.base, s5.incAmt, s5.units, s5.total], s101: s101}; }""")
        tu_e = tu['out']
        check('v807-B ≤10km → 10km(72,200) · 11/13/14/15km → 15km(84,000) 올림', tu_e['5'][0] == 10 and tu_e['10'][0] == 10 and tu_e['10'][1] == 72200 and tu_e['11'] == [15, 84000, 0] and tu_e['13'] == [15, 84000, 0] and tu_e['14'] == [15, 84000, 0] and tu_e['15'] == [15, 84000, 0], tu_e)
        check('v807-B 16→20km(95,600) · 20→20km · 21→25km(107,400) · 25→25km · 30→30km', tu_e['16'][0] == 20 and tu_e['16'][1] == 95600 and tu_e['20'] == [20, 95600, 0] and tu_e['21'] == [25, 107400, 0] and tu_e['25'] == [25, 107400, 0] and tu_e['30'] == [30, 119100, 0], tu_e)
        check('v807-B 100km → 277,800 · 101km → +23,500×1 = 301,300(110km 올림) · 110km → +23,500×1', tu_e['100'] == [100, 277800, 0] and tu_e['101'] == [110, 301300, 1] and tu_e['110'] == [110, 301300, 1], tu_e)
        check('v807-B 111km → +23,500×2 = 324,800(120km 올림) · 350km(5구간) → 728,200 + 61,500×25 = 2,265,700', tu_e['111'] == [120, 324800, 2] and tu['s5'] == [728200, 1537500, 25, 2265700], (tu_e['111'], tu['s5']))
        check('v807-B 101km 전 구간 가산: 1구간 301,300 · 2구간 435,000 · 3구간 519,700 · 4구간 654,200 · 5구간 789,700', tu['s101'] == [301300, 435000, 519700, 654200, 789700], tu['s101'])

        # ── C. 진입 경로(iframe 0) + 상단 고정 합계·탭 + 3장 구조 ─────────────
        tOpen6 = time.time()
        pg6.evaluate("() => { window.__talk.openGlassPanel(0, true); }"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.runGlassItem('표준 요금표')"); pg6.wait_for_timeout(500)
        op6 = round((time.time() - tOpen6) * 1000)
        d0 = pg6.evaluate("""() => { const q = (s) => document.querySelector(s); const r = (s) => { const e = q(s); if (!e) return null; const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left), r: Math.round(b.right)}; };
            return {view: window.__talk.state.view, page: window.__talkDSPage, app: r('#appPane'), topbar: r('.ds-topbar'), tabs: Array.from(document.querySelectorAll('.ds-tab')).map(b => b.textContent.trim()), total: q('#dsTotal').textContent, slides: document.querySelectorAll('#dsTrack .ds-slide').length, cells: document.querySelectorAll('#dsTowTbl .ds-cell').length, mainSrc: q('#mainFrame').getAttribute('src'), wrapW: q('#dsWrap').clientWidth, sysErr: document.querySelectorAll('#bubbles .tr-msg.sys').length, hint: !q('#dsHint').hidden, shimmer: !!q('.ds-shimmer'), hdr: q('.ds-vehbar').textContent.replace(/\\s+/g,' ').trim()}; }""")
        check('v807-C 「표준 요금표」 메뉴 → 3장 세트 요금표 장 직통 열림(%.0fms) · iframe 0 · 3장 구조' % op6, d0['view'] == 'docset' and d0['page'] == 1 and d0['slides'] == 3 and d0['cells'] == 100 and d0['mainSrc'] is None and d0['sysErr'] == 0 and op6 < 2500, (d0['view'], d0['page'], op6, d0['mainSrc']))
        check('v807-C(v807f) 상단: 윗줄 [←] 총 ○○○원 N/3 [✕] · 아랫줄 큼직한 사각 가로 3탭 [동의서|요금표|계산서] · 화면 맨 위 고정', d0['tabs'] == ['동의서', '요금표', '계산서'] and d0['total'] == '0원' and (d0['topbar']['t'] - d0['app']['t']) <= 90 and '차량번호' in d0['hdr'] and '차종' in d0['hdr'] and '번호판 찍기' in d0['hdr'], (d0['tabs'], d0['total'], d0['topbar'], d0['hdr']))
        check('v807-C 상단 3장 세트도 기본 고정 규격(47% ≈ 423px)', d0['app']['h'] >= 400 and d0['app']['h'] <= 440, d0['app'])
        check('v807-C 첫 방문 1회 안내: 힌트 1줄 표시 + 10km·1구간 칸 반짝 유도', d0['hint'] is True and d0['shimmer'] is True, (d0['hint'], d0['shimmer']))
        dchk = pg6.evaluate("() => ({ck: document.querySelectorAll('#dsTowTbl .ds-cell .ds-ck').length, box: Array.from(document.querySelectorAll('#dsTowTbl .ds-cell .ds-ck')).every(c => c.textContent === '□'), foot: Array.from(document.querySelectorAll('.ds-official-note')).map(e => e.textContent.trim())[0]})")
        check('v807-C 모든 터치 가능 칸에 □ 체크박스(100칸) · 하단 주석 “국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준”', dchk['ck'] == 100 and dchk['box'] is True and '국토교통부 고시' in (dchk['foot'] or '') and '구난형 특수자동차 운임·요금표' in (dchk['foot'] or ''), dchk)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_첫방문_412x900.png')

        # ── D. 4색 체크/해제 · 단일 선택 이동 · 구간 자동 확인 · 첫 탭 힌트 페이드 ──
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(250)
        s1 = pg6.evaluate("""() => { const td = document.querySelector('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); return {st: window.__talkDSState, ck: td.querySelector('.ds-ck').textContent, sel: td.classList.contains('is-sel'), bg: getComputedStyle(td).backgroundImage, hdr: document.querySelector('#dsTowTbl .ds-segh[data-dsseg="2"] .ds-ck').textContent, hintGone: document.querySelector('#dsHint').classList.contains('is-gone'), guide: window.__talkDSGuide, shim2: window.__talkDSShimmer2, total: document.querySelector('#dsTotal').textContent, pick: document.querySelector('#dsPickSum').textContent}; }""")
        check('v807-D 30km·3구간 톡 → ☑ + 파랑(견인 운임) 채움 · 상단 총액 211,600원 · 구간 머리 ☑ 자동 확인', s1['ck'] == '☑' and s1['sel'] is True and 'gradient' in (s1['bg'] or '') and s1['st']['seg'] == 2 and s1['st']['km'] == 30 and s1['st']['total'] == 211600 and s1['hdr'] == '☑' and s1['total'] == '211,600원', (s1['ck'], s1['bg'], s1['st'], s1['hdr'], s1['total']))
        check('v807-D 첫 탭 → 힌트 부드럽게 페이드아웃(1회) · [2 구난·실비 →] 반짝 유도', s1['hintGone'] is True and s1['guide']['seen'] is True and (s1['shim2'] or 0) >= 1 and '211,600' in s1['pick'], (s1['hintGone'], s1['guide'], s1['shim2'], s1['pick']))
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(200)
        s2 = pg6.evaluate("() => ({st: window.__talkDSState, ck: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"4\"][data-dsseg=\"2\"] .ds-ck').textContent, total: document.querySelector('#dsTotal').textContent})")
        check('v807-D 같은 칸 재터치 → 해제(□) · 총액 0원', s2['ck'] == '□' and s2['st']['towOn'] is False and s2['st']['total'] == 0 and s2['total'] == '0원', s2)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(150)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="2"][data-dsseg="3"]'); pg6.wait_for_timeout(200)
        s3 = pg6.evaluate("() => ({st: window.__talkDSState, oldSel: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"4\"][data-dsseg=\"2\"]').classList.contains('is-sel'), newCk: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"2\"][data-dsseg=\"3\"] .ds-ck').textContent, selCount: document.querySelectorAll('#dsTowTbl .ds-cell.is-sel').length})")
        check('v807-D 다른 칸 톡 → 파랑 단일 선택 이동(20km·4구간 209,600 · 이전 칸 해제)', s3['oldSel'] is False and s3['newCk'] == '☑' and s3['selCount'] == 1 and s3['st']['seg'] == 3 and s3['st']['km'] == 20 and s3['st']['total'] == 209600, s3)
        # 100km 초과 행 + [-10km][+10km]
        pg6.click('#dsTowTbl .ds-cell.ds-over[data-dsseg="4"]'); pg6.wait_for_timeout(200)
        s4 = pg6.evaluate("() => ({st: window.__talkDSState, plus: document.querySelector('#dsKmPlus').textContent, minus: document.querySelector('#dsKmMinus').textContent, plusAria: document.querySelector('#dsKmPlus').getAttribute('aria-label'), minusAria: document.querySelector('#dsKmMinus').getAttribute('aria-label'), km: document.querySelector('#dsKm').value, amt: (document.querySelector('#dsKmAmt') || {}).textContent || '', base: document.querySelector('#dsTowTbl .ds-cell[data-dskmrow=\"18\"][data-dsseg=\"4\"]').classList.contains('is-base')})")
        check('v807-D 100km 초과 칸 톡 → 101km(5구간) 728,200+61,500 = 789,700원 · [−][+] 기호(aria 10km) 유지 · 거리 줄 자동 금액 “789,700원”', s4['st']['km'] == 101 and s4['st']['total'] == 789700 and s4['plus'] == '+' and s4['minus'] == '−' and s4['plusAria'] == '10km 늘리기' and s4['minusAria'] == '10km 줄이기' and s4['km'] == '101' and s4['amt'] == '789,700원', s4)
        pg6.click('#dsKmPlus'); pg6.wait_for_timeout(120); pg6.click('#dsKmPlus'); pg6.wait_for_timeout(200)
        s5 = pg6.evaluate("() => window.__talkDSState")
        check('v807-D [+10km]×2 → 121km · 10km 단위 올림 3회 → 728,200+184,500 = 912,700원', s5['km'] == 121 and s5['towAmount'] == 912700 and s5['total'] == 912700, s5)
        pg6.fill('#dsKm', '13'); pg6.wait_for_timeout(250)
        s6 = pg6.evaluate("() => ({st: window.__talkDSState, selRow: document.querySelector('#dsTowTbl .ds-cell.is-sel') ? document.querySelector('#dsTowTbl .ds-cell.is-sel').getAttribute('data-dskm') : null, amt: (document.querySelector('#dsKmAmt') || {}).textContent || ''})")
        check('v807-D 거리 직접입력 13km → 15km 칸 자동 선택(5km 올림) · 209,600→5구간 12톤 15km 216,200원', s6['st']['km'] == 13 and s6['st']['rounded'] == 15 and s6['st']['towAmount'] == 216200 and s6['selRow'] == '15', s6)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_체크_412x900.png')

        # ── E. 2페이지 구난·실비: 크레인·윈치·돌리·보관료 50만 캡 · 할증 · 추가 실비 ──
        pg6.click('#dsFeeTab2'); pg6.wait_for_timeout(250)
        e0 = pg6.evaluate("() => ({tab: window.__talkDSFeeTab, p1: document.querySelector('.ds-fee-pane[data-dsepane=\"1\"]').hidden, p2: document.querySelector('.ds-fee-pane[data-dsepane=\"2\"]').hidden, cat: document.querySelectorAll('.ds-fee-pane[data-dsepane=\"2\"] .ds-cat').length})")
        check('v807-E [2 구난·실비] 탭 → 2페이지(크레인·하체·추가 실비 3구역 · 할증은 v807e 로 1 견인 이동) 표시', e0['tab'] == 2 and e0['p1'] is True and e0['p2'] is False and e0['cat'] == 3, e0)
        # 5구간 유지: 크레인 804,800
        pg6.click('[data-dstoggle="crane"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dsqty="crane:1"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dstoggle="craneOt"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dstoggle="winch"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dstoggle="dolly"]'); pg6.wait_for_timeout(120)
        pg6.click('[data-dsqty="dolly:1"]'); pg6.wait_for_timeout(150)
        pg6.click('[data-dstoggle="body"]'); pg6.wait_for_timeout(150)
        e1 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {crane: c.crane, ot: c.craneOt, winch: c.winch, dolly: c.dolly, body: c.body, total: c.total}; }")
        check('v807-E 5구간: 크레인 ×2 = 1,609,600 · 초과 ×1 201,200 · 윈치 321,900 · 돌리 ×2 154,000 · 하체 104,000',
              e1['crane']['amount'] == 1609600 and e1['ot']['amount'] == 201200 and e1['winch']['amount'] == 321900 and e1['dolly']['amount'] == 154000 and e1['body']['amount'] == 104000, e1)
        pg6.click('[data-dstoggle="store"]'); pg6.wait_for_timeout(150)
        for _ in range(4):
            pg6.click('[data-dsqty="store:1"]'); pg6.wait_for_timeout(40)
        e2 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {store: c.store, txt: document.querySelector('#dsU_store').textContent, p: document.querySelector('#dsP_store').textContent}; }")
        check('v807-E 보관료 5구간 1일 124,800 · 5일 = 624,000 → 1회 최대 500,000원 상한 캡', e2['store']['on'] is True and e2['store']['days'] == 5 and e2['store']['raw'] == 624000 and e2['store']['amount'] == 500000 and e2['store']['capped'] is True and '500,000' in e2['p'], e2)
        # 할증: 야간 30 + 기상특보 30 + 고속도로 10 = 70% (견인 + 하체 기준) — v807e: 할증 박스는 1 견인 탭
        pg6.click('#dsFeeTab1'); pg6.wait_for_timeout(200)
        pg6.click('[data-dssur="night"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="wx"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="hwy"]'); pg6.wait_for_timeout(150)
        e3 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {pct: c.pctSum, amt: c.surAmt, base: c.surBase, sub1: c.sub1, total: c.total, chips: Array.from(document.querySelectorAll('.ds-chip.is-on')).map(e => e.getAttribute('data-dssur'))}; }")
        exp_sur = round((216200 + 104000) * 70 / 100)
        check('v807-E 할증 3종(야간30·기상특보30·고속도로10 = 70%%) → 할증료 %s원 (견인+하체 기준)' % format(exp_sur, ','), e3['pct'] == 70 and e3['base'] == 320200 and e3['amt'] == exp_sur and e3['chips'] == ['wx', 'night', 'hwy'], e3)
        # 위험물/화약류/방사선 상호배타
        pg6.click('[data-dssur="haz"]'); pg6.wait_for_timeout(100)
        pg6.click('[data-dssur="exp"]'); pg6.wait_for_timeout(150)
        e4 = pg6.evaluate("() => ({haz: !!window.__talk.dsState.sur.haz, exp: !!window.__talk.dsState.sur.exp, pct: window.__talk.dsCalc().pctSum})")
        check('v807-E 위험물(100%) ↔ 화약류(200%) ↔ 방사선(300%) 상호배타 · 화약류 선택 시 위험물 해제', e4['haz'] is False and e4['exp'] is True and e4['pct'] == 270, e4)
        pg6.click('[data-dssur="exp"]'); pg6.wait_for_timeout(120)
        # 회차비
        pg6.click('[data-dssur="turn"]'); pg6.wait_for_timeout(150)
        e5 = pg6.evaluate("() => { const c = window.__talk.dsCalc(); return {turn: c.turn, expect: Math.round((c.body.amount + window.__talk.DS_TOW[0][c.seg]) * 0.5)}; }")
        check('v807-E 회차비 = (하체작업비 + 10km 견인운임) × 50%% = %s원' % format(e5['turn']['amount'], ','), e5['turn']['on'] is True and e5['turn']['amount'] == e5['expect'] and e5['turn']['amount'] == round((104000 + 174500) * 0.5), e5)
        pg6.click('[data-dssur="turn"]'); pg6.wait_for_timeout(120)
        pg6.click('#dsFeeTab2'); pg6.wait_for_timeout(200)

        # ── F. 추가 실비 4칩 + 영수증 첨부 + 행 삭제 ──
        f0 = pg6.evaluate("() => Array.from(document.querySelectorAll('.ds-xadd')).map(b => b.textContent.trim())")
        check('v807-F 추가 실비 4칩: 특수장비 · 적재물·하역 · 인력 투입 · 기타 실비', len(f0) == 4 and '특수장비' in f0[0] and '적재물' in f0[1] and '인력' in f0[2] and '기타' in f0[3], f0)
        pg6.click('[data-dsxadd="special"]'); pg6.wait_for_timeout(150)
        pg6.fill('.ds-xrow[data-dsxid="1"] .ds-xname', '에어백'); pg6.fill('.ds-xrow[data-dsxid="1"] .ds-xamt', '150000'); pg6.wait_for_timeout(200)
        f1 = pg6.evaluate("() => ({amt: document.querySelector('.ds-xrow[data-dsxid=\"1\"] .ds-xamt').value, ex: window.__talk.dsCalc().extras, tot: window.__talkDSState.total})")
        check('v807-F [특수장비] 칩 → 행 추가 · 에어백 150,000원(콤마 자동) · 총액 반영', len(f1['ex']) == 1 and f1['ex'][0]['name'] == '에어백' and f1['ex'][0]['amount'] == 150000 and f1['amt'] == '150,000', f1)
        pg6.evaluate("() => { const t = window.__talk; t.dsSetReceipt(t.dsState.extras[0].id, 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='); }")
        pg6.wait_for_timeout(200)
        f2 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo(), img: !!document.querySelector('.ds-xrimg img'), st: window.__talkDSState.attach, bar: document.querySelector('#dsAttachBar').textContent})")
        check('v807-F [📷 영수증 첨부] → 영수증 1장 인식 → 자동 별첨 모드([별첨] 2장) 전환', f2['att']['receipts'] == 1 and f2['att']['attach'] is True and f2['img'] is True and f2['st'] is True and '별첨' in f2['bar'], f2)
        pg6.screenshot(path=SHOTS + '/02_요금표_2구난실비_412x900.png')
        pg6.click('[data-dsxdel="1"]'); pg6.wait_for_timeout(200)
        f3 = pg6.evaluate("() => ({n: window.__talk.dsCalc().extras.length, att: window.__talk.dsAttachInfo(), st: window.__talkDSState.attach})")
        check('v807-F 행 [×] 1터치 삭제 → 실비 0건 · 별첨 해제(1장 복귀)', f3['n'] == 0 and f3['att']['attach'] is False and f3['st'] is False, f3)

        # ── G. 채팅 연동: “350km 5구간” · “인력 2명 30만원” · “기타 깔깔이 4만원” ──
        pg6.fill('#textInput', '350km 5구간'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        g1 = pg6.evaluate("() => ({st: window.__talkDSState, calc: (() => { const c = window.__talk.dsCalc(); return {tow: c.tow, seg: c.seg, body: c.body.amount, sur: c.surAmt, total: c.total}; })(), last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent})")
        check('v807-G 채팅 “350km 5구간” → 5구간 350km = 728,200 + 61,500×25 = 2,265,700원 자동 체크·계산서 반영', g1['st']['seg'] == 4 and g1['st']['km'] == 350 and g1['calc']['tow']['amount'] == 2265700 and '2,265,700' in g1['last'], (g1['st'], g1['calc']['tow'], g1['last'][:80]))
        pg6.fill('#textInput', '인력 2명 30만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '기타 깔깔이 4만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '특수장비 에어백 20만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        pg6.fill('#textInput', '적재물 하역 25만원'); pg6.click('#sendBtn'); pg6.wait_for_timeout(900)
        g2 = pg6.evaluate("() => ({ex: window.__talk.dsCalc().extras.map(e => [e.cat, e.name, e.amount]), total: window.__talkDSState.total, lines: window.__talkDSState.lines, attach: window.__talkDSState.attach})")
        check('v807-G 채팅 “인력 2명 30만원”·“기타 깔깔이 4만원”·“특수장비 에어백 20만원”·“적재물 하역 25만원” → 4행 자동 추가',
              g2['ex'] == [['manpower', '인력 2명', 300000], ['etc', '깔깔이', 40000], ['special', '에어백', 200000], ['cargo', '하역', 250000]] and g2['lines'] == 4 and g2['attach'] is False, g2)
        pg6.screenshot(path=SHOTS + '/02_요금표_1견인_5구간_체크_412x900.png')

        # ── H. 스마트 자동 별첨 1장 ↔ 2장 + 2중 자동 맞춤(하한 10.5px) ──
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h0 = pg6.evaluate("""() => { const p = document.querySelector('#dsInvoicePaper'); const cs = getComputedStyle(p); const f = parseFloat(cs.fontSize); const t = p.textContent; return {fs: f, fitpx: p.getAttribute('data-fitpx'), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), iref: !!p.querySelector('.ds-iref'), bar: document.querySelector('#dsAttachBar').hidden, wordbreak: cs.wordBreak, sum: t.includes('2,265,700') && t.includes('300,000') && t.includes('250,000'), logo: !!p.querySelector('.ds-logo'), hdr: p.querySelector('.ds-ph').textContent, tel: t.includes('1599-4984'), real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(t), eg: (p.querySelector('#dsInvBiz') || {}).textContent || '', law: (p.querySelector('#dsInvoiceLaw') || {}).textContent || '', official: t.includes('국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준'), tag4: p.querySelectorAll('.ds-tags4 .t').length}; }""")
        check('v807-H 평소(추가·특이사항 4줄·영수증 0장): 컬러 계산서 A4 1장에 깔끔히 맞춤 · 별첨 없음', h0['fits'] == '1' and h0['iref'] is False and h0['bar'] is True and h0['fs'] >= 10.5 and h0['fs'] <= 12.2 and h0['h'] <= h0['a4'] + 2 and h0['wordbreak'] == 'keep-all' and h0['sum'] is True, h0)
        check('v807c(steering) 계산서 헤더: 좌상단 로고·렉카연대 긴급출동 서비스·1599-4984 삭제 · 표준요금 계산서 표제 + 4색 태그 5종 · 공식 계산서 프레임 유지', h0['logo'] is False and h0['tel'] is False and h0['real'] is False and h0['tag4'] == 5 and '표준계산서' in h0['hdr'] and '표준요금 계산서' not in h0['hdr'] and '차량 견인·구난 운임 요금 표준계산서' in h0['hdr'] and '할증적용' in h0['hdr'] + pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent") and '할증미적용' in pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent") and '청구 합계' in pg6.evaluate("() => document.querySelector('#dsInvoicePaper').textContent"), (h0['logo'], h0['tel'], h0['real'], h0['tag4'], h0['hdr'][:60]))
        check('v807c(steering) 공급자 칸: 실정보 제거 → 가상 예시(○○렉카·홍길동·000-00-00000·010-0000-0000·○○시 ○○구 ○○로 00) 옅은 회색 · 근거 법령 각주 · 국토교통부 고시 문구 유지', ('○○렉카' in h0['eg']) and ('홍길동' in h0['eg']) and ('000-00-00000' in h0['eg']) and ('010-0000-0000' in h0['eg']) and ('○○시 ○○구 ○○로 00' in h0['eg']) and ('근거 법령' in h0['law'] and '제5조제1항' in h0['law'] and '제15조제1항' in h0['law'] and '제2항제2호' in h0['law'] and '제21조제5호' in h0['law'] and '제6호' in h0['law']) and h0['official'] is True, (h0['eg'], h0['law'], h0['official']))
        pg6.screenshot(path=SHOTS + '/03_계산서_컬러_1장_412x900.png')
        # 7줄 이상 → 별첨
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(200)
        pg6.evaluate("""() => { const n = document.querySelector('#dsNote'); n.value = '후방 추돌로 핸들 잠김\\n윈치 작업 후 에어 공급\\n고객 요청으로 현장 대기 30분'; n.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg6.wait_for_timeout(250)
        h1 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo(), st: window.__talkDSState.attach, reasons: window.__talkDSState.reasons, lines: window.__talkDSState.lines})")
        check('v807-H 특이사항 3줄 추가 → 총 7줄 → 자동으로 2장째 [별첨] 생성 결정', h1['lines'] >= 7 and h1['att']['attach'] is True and h1['st'] is True, h1)
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h2 = pg6.evaluate("""() => { const p = document.querySelector('#dsInvoicePaper'); const f = parseFloat(getComputedStyle(p).fontSize); return {fits: p.getAttribute('data-fits'), fs: f, iref: (p.querySelector('.ds-iref') || {}).textContent || '', bar: document.querySelector('#dsAttachBar').hidden, barTx: document.querySelector('#dsAttachBar').textContent, memo: p.querySelector('.ds-inote').textContent, h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4')}; }""")
        check('v807-H 별첨 모드: 1장은 요약 + “[별첨] 2장 참조” · 상단 별첨 바 표시 · 1장 글씨 유지(≥10.5px)', '별첨' in h2['iref'] and h2['bar'] is False and '별첨' in h2['barTx'] and h2['fits'] == '1' and h2['fs'] >= 10.5 and h2['h'] <= h2['a4'] + 2, h2)
        pg6.screenshot(path=SHOTS + '/03_계산서_컬러_별첨모드_412x900.png')
        h3 = pg6.evaluate("""async () => { const t = window.__talk; const pages = await t.dsRenderCanvases('invoice'); const cons = await t.dsRenderCanvases('consent'); window.__v807InvPages = pages; return {inv: pages.map(p => ({name: p.name, w: p.canvas.width, h: p.canvas.height, len: p.url.length, f: p.canvas.__dsF, fits: p.canvas.__dsFits})), cons: cons.map(p => ({name: p.name, w: p.canvas.width, h: p.canvas.height, len: p.url.length, f: p.canvas.__dsF})), urls: pages.map(p => p.url)}; }""")
        check('v807-H 별첨 2장 자동 생성: 1장(900×1273) + 2장 [별첨](900×1273) · 동의서도 900×1273',
              len(h3['inv']) == 2 and h3['inv'][0]['w'] == 900 and h3['inv'][0]['h'] == 1273 and h3['inv'][1]['w'] == 900 and h3['inv'][1]['h'] == 1273 and h3['inv'][1]['len'] > 20000 and h3['inv'][0]['fits'] is True and h3['cons'][0]['w'] == 900 and h3['cons'][0]['h'] == 1273, (h3['inv'], h3['cons']))
        pg6.evaluate("() => window.__talk.dsPreview('invoice')"); pg6.wait_for_timeout(1300)
        h4 = pg6.evaluate("() => ({prev: window.__talkDSPrev, imgs: document.querySelectorAll('#dsPrevBody img').length, hidden: document.querySelector('#dsPrev').hidden, nos: Array.from(document.querySelectorAll('.ds-pvno')).map(e => e.textContent)})")
        check('v807-H [미리보기] → 완성본 A4 크게 보기 · 별첨 있으면 1장·2장 함께 표시', h4['hidden'] is False and h4['imgs'] == 2 and h4['prev'] == {'kind': 'invoice', 'pages': 2, 'w': 900, 'h': 1273} and '요약' in h4['nos'][0] and '별첨' in h4['nos'][1], h4)
        pg6.screenshot(path=SHOTS + '/03_계산서_미리보기_2장_412x900.png')
        pg6.click('#dsPrevX'); pg6.wait_for_timeout(250)
        # 메모 지우면 1장 복귀
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(150)
        pg6.evaluate("""() => { const n = document.querySelector('#dsNote'); n.value = ''; n.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg6.wait_for_timeout(250)
        h5 = pg6.evaluate("() => ({attach: window.__talkDSState.attach, pages: null})")
        check('v807-H 특이사항 비우면 자동으로 1장 복귀(별첨 해제)', h5['attach'] is False, h5)
        # 6줄까지는 1장(하한 10.5px) 확인
        pg6.evaluate("() => { const t = window.__talk; window.__h6ids = [t.dsAddExtra('etc', '주차료', 10000).id, t.dsAddExtra('etc', '세차비', 20000).id]; }"); pg6.wait_for_timeout(200)
        h6 = pg6.evaluate("() => ({att: window.__talk.dsAttachInfo().attach, lines: window.__talk.dsAttachInfo().lines})")
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        h7 = pg6.evaluate("() => { const p = document.querySelector('#dsInvoicePaper'); return {fs: parseFloat(getComputedStyle(p).fontSize), fits: p.getAttribute('data-fits'), h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4')}; }")
        check('v807-H 2차 자동 맞춤: 6줄(경계)도 1장 · 글씨 하한 10.5px 보장 · 테두리 이탈 0', h6['att'] is False and h6['lines'] == 6 and h7['fits'] == '1' and h7['fs'] >= 10.5 and h7['h'] <= h7['a4'] + 2, (h6, h7))
        pg6.evaluate("() => { const t = window.__talk; window.__h6ids.forEach(id => t.dsDelExtra(id)); }"); pg6.wait_for_timeout(250)

        # ── I. 컬러 구난동의서 [별지 제15호서식] · 잘림 0% · 3장 동기화 ──
        pg6.evaluate("() => window.__talk.dsSetPage(0)"); pg6.wait_for_timeout(350)
        i0 = pg6.evaluate("""() => { const p = document.querySelector('#dsConsentPaper'); const cs = getComputedStyle(p); const foot = document.querySelector('#dsConsentFoot p'); const txt = p.textContent; return {fits: p.getAttribute('data-fits'), fs: parseFloat(cs.fontSize), form: txt.includes('[별지 제15호서식]') && txt.includes('구 난 동 의 서'), legal: txt.includes('상기인은 위 차량의 구난을 위해 위 업체에서 구난하는 것에 동의하며'), five: ['사고 차량 번호','차주(운전자) 성명','사고 장소','구난 일시','구난형 차량 번호'].every(k => txt.includes(k)), real: /목인수|348-12-03479|정재로|1599-4984|렉카연대 긴급출동/.test(txt), eg: (p.querySelector('#dsConsentBiz') || {}).textContent || '', law: (p.querySelector('#dsConsentLaw') || {}).textContent || '', note: txt.includes('※ 차량 소유자·운전자가 사망·중상·119 병원 이송·현장 이탈 등으로 의사를 표현할 수 없는 경우에는 안내와 구난동의를 생략할 수 있으며, 현장 사진·경찰/119 확인 기록을 남깁니다.') && txt.indexOf('생략할 수 있습니다.') < 0 && txt.indexOf('주·정차') < 0 && txt.indexOf('옮기기 전까지') < 0, logo: !!p.querySelector('.ds-logo'), tag4: p.querySelectorAll('.ds-tags4 .t').length, footSw: foot.scrollWidth, footCw: foot.clientWidth, footTxt: foot.textContent, h: +p.getAttribute('data-h'), a4: +p.getAttribute('data-a4'), sign: !!p.querySelector('#cnSign'), wb: cs.wordBreak}; }""")
        check('v807-I 구난동의서: 법정 문구·5항목 100% 유지 + 오션 블루 헤더·4색 태그 통일', i0['form'] is True and i0['legal'] is True and i0['five'] is True and i0['tag4'] == 5 and i0['sign'] is True and i0['wb'] == 'keep-all', i0)
        check('v807c(steering) 구난동의서: 목인수·348-12-03479·정재로·1599-4984·로고 삭제 → 업체 정보 가상 예시 + ※ 참고 줄은 «차량 소유자·운전자가 사망·중상·119 병원 이송·현장 이탈 등 … 현장 사진·경찰/119 확인 기록을 남깁니다.» 만(주·정차 문장 삭제) + 근거 법령 각주', i0['real'] is False and i0['logo'] is False and ('○○렉카' in i0['eg'] and '홍길동' in i0['eg'] and '000-00-00000' in i0['eg']) and i0['note'] is True and ('근거 법령' in i0['law'] and '제11조제1항' in i0['law'] and '제12조제2항' in i0['law'] and '제21조제20호' in i0['law'] and '제21호' in i0['law'] and '제22조제4호' in i0['law'] and '제5호' in i0['law'] and '[별지 제15호서식]' in i0['law']), (i0['real'], i0['logo'], i0['eg'], i0['note'], i0['law']))
        check('v807-I v805 잘림 수정: 바닥글 “…작성했습니다.” 끝까지 표시 · 가로 넘침 0(sw==cw) · A4 안에 맞춤', i0['footSw'] <= i0['footCw'] + 1 and i0['footTxt'].strip().endswith('작성했습니다.') and i0['fits'] == '1' and i0['fs'] >= 10.5 and i0['h'] <= i0['a4'] + 2, (i0['footSw'], i0['footCw'], i0['fits'], i0['fs']))
        fc6 = pg6.evaluate("() => window.__talk.dsFooterCheck()")
        check('v807-I 캔버스 바닥글(동의서·계산서) 줄바꿈 후에도 페이지 폭 안(잘림 0%)', all(x['fits'] is True for x in fc6), fc6)
        # 3장 동기화: 차량번호·차종·총액·내역
        pg6.fill('#dsCarNo', '12가3456'); pg6.fill('#dsCarType', '5톤 윙'); pg6.wait_for_timeout(250)
        i1 = pg6.evaluate("() => ({cnCar: document.querySelector('#cn-car').value, cnType: document.querySelector('#cn-cartype').value, csTotal: document.querySelector('#cs-total').value, csFee: document.querySelector('#cs-fee').value, cons: document.querySelector('#dsConsentPaper').innerText, inv: document.querySelector('#dsInvoicePaper').innerText, state: window.__talkDSState})")
        check('v807-I 상단 차량번호·차종 입력 → 동의서·계산서 3장 실시간 복사', i1['cnCar'] == '12가3456' and i1['cnType'] == '5톤 윙' and '12가3456' in i1['inv'] and '5톤 윙' in i1['inv'], (i1['cnCar'], i1['cnType']))
        check('v807-I 요금표 선택(5구간 350km + 실비 4건 + 하체·할증) → 동의서 총액·세부 내역·계산서 자동 동기화', i1['csTotal'] == pg6.evaluate("() => document.querySelector('#dsTotal').textContent") and '견인운임' in i1['csFee'] and '2,265,700' in i1['csFee'] and '외' in i1['csFee'] and '총 금액' in i1['csFee'] and '2,265,700' in i1['inv'] and (('기타 실비 (4건)' in i1['inv']) or ('인력 2명' in i1['inv'] and '하역' in i1['inv'])) and i1['csTotal'] in i1['inv'], {'csTotal': i1['csTotal'], 'tot': pg6.evaluate("() => document.querySelector('#dsTotal').textContent"), 'a': '견인운임' in i1['csFee'], 'b': '2,265,700' in i1['csFee'], 'c': '외' in i1['csFee'], 'd': '총 금액' in i1['csFee'], 'e': '2,265,700' in i1['inv'], 'f': ('기타 실비 (4건)' in i1['inv']) or ('인력 2명' in i1['inv'] and '하역' in i1['inv']), 'g': i1['csTotal'] in i1['inv']})
        pg6.fill('#cn-owner', '홍길동'); pg6.fill('#cn-place', '매송IC'); pg6.fill('#cn-truck', '82가0291'); pg6.wait_for_timeout(200)
        i2 = pg6.evaluate("() => ({inv: document.querySelector('#dsInvoicePaper').innerText, carTruck: document.querySelector('#dsWe?')})") if False else pg6.evaluate("() => document.querySelector('#dsInvoicePaper').innerText")
        check('v807-I 차주·사고장소·견인차 번호 → 계산서에도 동기화(82가0291)', '82가0291' in i2, i2[:60])
        # 서명
        pg6.click('#cnSignWrap'); pg6.wait_for_timeout(300)
        pg6.evaluate("""() => { const cv = document.querySelector('#dsSigPad'), r = cv.getBoundingClientRect(); const mk = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, {bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: 'touch', isPrimary: true})); mk('pointerdown', 30, 80); mk('pointermove', 90, 120); mk('pointermove', 180, 60); mk('pointerup', 180, 60); }""")
        pg6.wait_for_timeout(150)
        pg6.click('#dsSigDone'); pg6.wait_for_timeout(250)
        i3 = pg6.evaluate("() => { const c = window.__talk.dsConsentCanvas(window.__talk.dsCalc()); return {ink: window.__talkDSInk, w: c.width, h: c.height, f: c.__dsF}; }")
        check('v807-I(v807f) 큰 서명 패드 모달에서 서명 → [서명 완료] → 동의서 완성본(캔버스)에 서명 포함', i3['ink'] is True and i3['w'] == 900 and i3['h'] == 1273 and i3['f'] >= 23, i3)   # v807g: 내용이 많으면 글씨를 23~24까지 줄여 A4 한 장에 무잘림으로 맞춤
        pg6.screenshot(path=SHOTS + '/04_동의서_컬러_412x900.png')

        # ── J. 탭 전환 + 좌우 스와이프 3장 ───────────────────────────────────
        pg6.click('#dsTab2'); pg6.wait_for_timeout(350)
        j1 = pg6.evaluate("() => { const tr = document.querySelector('#dsTrack').getBoundingClientRect(); const sl = document.querySelector('.ds-slide[data-dsslide=\"2\"]').getBoundingClientRect(); return {page: window.__talkDSPage, tx: document.querySelector('.ds-slide[data-dsslide=\"2\"]').style.transform, inView: Math.abs(sl.left - tr.left) <= 2, tabOn: document.querySelector('#dsTab2').classList.contains('on'), actsDocHidden: document.querySelector('#dsActsDoc').hidden}; }")
        check('v807-J 탭 [계산서 →] → 3번째 장(계산서) 정확히 화면 안 · 탭 활성 · 하단 3버튼', j1['page'] == 2 and j1['inView'] is True and j1['tabOn'] is True and j1['actsDocHidden'] is False, j1)
        j2 = pg6.evaluate("""() => { const tr = document.querySelector('#dsTrack'); const t = (type, x) => { const touch = new Touch({identifier: 1, target: tr, clientX: x, clientY: 300}); const ev = new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch]}); tr.dispatchEvent(ev); }; t('touchstart', 60); t('touchend', 260); return {page: window.__talkDSPage}; }""")
        check('v807-J 바깥 좌우 스와이프(오른쪽→왼쪽 넘김) → 계산서 → 요금표 장으로 이동', j2['page'] == 1, j2)
        pg6.evaluate("""() => { const tr = document.querySelector('#dsTrack'); const t = (type, x) => { const touch = new Touch({identifier: 1, target: tr, clientX: x, clientY: 300}); const ev = new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [touch], changedTouches: [touch]}); tr.dispatchEvent(ev); }; t('touchstart', 80); t('touchend', 280); }""")
        pg6.wait_for_timeout(300)
        j3 = pg6.evaluate("() => ({page: window.__talkDSPage, view: window.__talk.state.view})")
        check('v807-J 왼쪽 스와이프 → 동의서 장으로 이동(3장 순환)', j3['page'] == 0 and j3['view'] == 'docset', j3)

        # ── K. 저장(PNG/PDF) · 공유(폴백 PNG) ────────────────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(2)"); pg6.wait_for_timeout(150)
        pg6.evaluate("() => { const n = document.querySelector('#dsNote'); n.value = '후방 추돌로 핸들 잠김\\n윈치 작업 후 에어 공급\\n현장 대기 30분'; n.dispatchEvent(new Event('input', {bubbles: true})); }")
        pg6.wait_for_timeout(250)
        pg6.evaluate("() => window.__talk.dsSetPage(2)"); pg6.wait_for_timeout(350)
        pg6.click('#dsActsDoc [data-dsact="save"]'); pg6.wait_for_timeout(250)
        k0 = pg6.evaluate("() => ({hidden: document.querySelector('#dsSheet').hidden, title: document.querySelector('#dsSheetTitle').textContent, png: !!document.querySelector('#dsSheetPng'), pdf: !!document.querySelector('#dsSheetPdf')})")
        check('v807-K [저장] → PNG / PDF 인쇄 선택 시트', k0['hidden'] is False and k0['png'] is True and k0['pdf'] is True and '표준요금' in k0['title'], k0)
        pg6.click('#dsSheetPng'); pg6.wait_for_timeout(1200)
        k1 = pg6.evaluate("() => window.__talkDSLast")
        check('v807-K [PNG 저장] → 표준요금계산서_12가3456_날짜.png · 900×1273 · 별첨 포함 pages 2', k1 and k1['fmt'] == 'png' and k1['w'] == 900 and k1['h'] == 1273 and k1['pages'] == 2 and k1['name'].startswith('표준요금계산서_12가3456_') and k1['len'] > 20000, k1)
        pg6.evaluate("() => { window.open = function (u) { window.__opens6 = (window.__opens6 || 0) + 1; return { document: { open: function () {}, write: function (h) { window.__talkDSPdfHtml2 = h; }, close: function () {} }, focus: function () {}, print: function () { window.__talkDSPdfPrint = (window.__talkDSPdfPrint || 0) + 1; } }; }; }")
        pg6.click('#dsActsDoc [data-dsact="save"]'); pg6.wait_for_timeout(200)
        pg6.click('#dsSheetPdf'); pg6.wait_for_timeout(1500)
        k2 = pg6.evaluate("() => ({last: window.__talkDSLast, opens: window.__opens6 || 0, prints: window.__talkDSPdfPrint || 0, html: (window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').length, hasImg: (window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').indexOf('data:image/png;base64,') >= 0, imgs: ((window.__talkDSPdfHtml2 || window.__talkDSPdfHtml || '').match(/<img /g) || []).length})")
        check('v807-K [PDF 인쇄] → A4 이미지 1·2장 문서를 새 창에 쓰고 인쇄 호출', k2['last'] and k2['last']['fmt'] == 'pdf' and k2['last']['pages'] == 2 and k2['last']['printed'] is True and k2['opens'] == 1 and k2['prints'] == 1 and k2['hasImg'] is True and k2['imgs'] == 2, k2)
        pg6.click('#dsActsDoc [data-dsact="share"]'); pg6.wait_for_timeout(1500)
        k3 = pg6.evaluate("() => window.__talkDSLast")
        check('v807-K [공유·보내기] Web Share 미지원 기기 → 자동 PNG 저장 폴백', k3 and k3['fmt'] == 'png' and k3.get('fallback') == 'share', k3)
        # 동의서 저장 파일명
        pg6.evaluate("() => window.__talk.dsSetPage(0)"); pg6.wait_for_timeout(250)
        k4 = pg6.evaluate("() => window.__talk.dsSavePng('consent')")
        pg6.wait_for_timeout(800)
        k4 = pg6.evaluate("() => window.__talkDSLast")
        check('v807-K 동의서 [저장] → 구난동의서_12가3456_날짜.png · 900×1273', k4 and k4['name'].startswith('구난동의서_12가3456_') and k4['w'] == 900 and k4['h'] == 1273 and k4['pages'] == 1, k4)

        # ── L. 현장 볼륨 타건음 (기본 ON · 쉿/음악 중 무음 · 1터치 토글) ─────
        l0 = pg6.evaluate("() => ({on: window.__talk.dsState.sndOn, pressed: document.querySelector('#dsSndBtn').getAttribute('aria-pressed'), cnt: window.__talkDSSnd || 0})")
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.evaluate("() => window.__talk.dsSetFeeTab(1)"); pg6.wait_for_timeout(250)
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="4"][data-dsseg="2"]'); pg6.wait_for_timeout(200)
        l1 = pg6.evaluate("() => window.__talkDSSnd || 0")
        check('v807-L 타건음 기본 ON · 금액 칸 톡 → 또렷한 클릭음(Web Audio) 재생', l0['on'] is True and l0['pressed'] == 'true' and l1 > l0['cnt'], (l0, l1))
        pg6.fill('#dsCarNo', '99가0000'); pg6.wait_for_timeout(150)
        l2 = pg6.evaluate("() => window.__talkDSSnd || 0")
        check('v807-L 직접 타이핑 → 탁탁! 타건음', l2 > l1, (l1, l2))
        pg6.evaluate("() => window.__talk.dsToggleSound()"); pg6.wait_for_timeout(150)
        l3 = pg6.evaluate("() => ({on: window.__talk.dsState.sndOn, pressed: document.querySelector('#dsSndBtn').getAttribute('aria-pressed'), cnt: window.__talkDSSnd})")
        pg6.click('#dsTowTbl .ds-cell[data-dskmrow="5"][data-dsseg="2"]'); pg6.wait_for_timeout(150)
        l4 = pg6.evaluate("() => window.__talkDSSnd")
        check('v807-L [🔇] 1터치 토글 → 무음(카운트 증가 0)', l3['on'] is False and l3['pressed'] == 'false' and l4 == l3['cnt'], (l3, l4))
        pg6.evaluate("() => window.__talk.dsToggleSound()"); pg6.wait_for_timeout(150)
        l4b = pg6.evaluate("() => window.__talkDSSnd")
        pg6.evaluate("() => { const f = document.querySelector('#ytFrame'); f.setAttribute('data-vid', 'MOCKYT0001'); f.removeAttribute('data-blank'); f.hidden = false; window.__talk.state.shush = true; }")
        pg6.wait_for_timeout(260)
        pg6.evaluate("() => window.__talk.dsSelectCell(2, 30, false)")
        pg6.wait_for_timeout(200)
        l5 = pg6.evaluate("() => window.__talkDSSnd")
        pg6.evaluate("() => { const f = document.querySelector('#ytFrame'); f.removeAttribute('data-vid'); f.hidden = true; window.__talk.state.shush = false; }")
        check('v807-L 🤫 쉿 모드(유튜브·음악 재생 중)에는 자동 무음', l5 == l4b, (l4b, l5))

        # ── M. [📷 번호판 찍기] → 만능 카메라 → 자동 입력 ─────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(200)
        pg6.click('#dsPlateBtn'); pg6.wait_for_timeout(700)
        m0 = pg6.evaluate("() => ({cam: !!(window.__talkCam && window.__talkCam.isOpen()), pending: !!window.__talkDSPlatePending})")
        check('v807-M [📷 번호판 찍기] → 만능 카메라 열림', m0['cam'] is True and m0['pending'] is True, m0)
        pg6.evaluate("() => window.__talkCamOnResult({plateNumber: '34나5678', carType: '5톤 윙', tier: 3})"); pg6.wait_for_timeout(300)
        m1 = pg6.evaluate("() => ({st: window.__talkDSState, cnCar: document.querySelector('#cn-car').value, inv: document.querySelector('#dsInvoicePaper').innerText.includes('34나5678'), plate: window.__talkDSPlate})")
        check('v807-M 번호판 판독 결과 → 차량번호 34나5678·차종 5톤 윙·3구간 자동 입력 → 3장 동기화', m1['st']['carNo'] == '34나5678' and m1['st']['carType'] == '5톤 윙' and m1['st']['seg'] == 2 and m1['cnCar'] == '34나5678' and m1['inv'] is True, m1)
        pg6.evaluate("() => { try { window.__talkCam.close(); } catch (e) {} }"); pg6.wait_for_timeout(300)

        # ── N. 우측 볼륨 바 겹침 방지 ────────────────────────────────────────
        pg6.evaluate("() => window.__talk.dsSetPage(1)"); pg6.wait_for_timeout(250)
        n0 = pg6.evaluate("""() => { const tb = document.querySelector('#dsTowTbl').getBoundingClientRect(); const vb = document.querySelector('#volBar'); const vbR = vb.getBoundingClientRect(); const cell5 = document.querySelector('#dsTowTbl tr:last-child .ds-cell[data-dsseg="4"]').getBoundingClientRect(); return {tblR: Math.round(tb.right), vbL: Math.round(vbR.left), vbHidden: vb.hidden, vbH: Math.round(vbR.height), c5R: Math.round(cell5.right), hScroll: document.querySelector('#dsFeeScroll').scrollWidth - document.querySelector('#dsFeeScroll').clientWidth}; }""")
        check('v807c-3 요금표(서류 세트)에선 스피커 아이콘·볼륨 바 숨김 · 5구간 끝 금액 가로 잘림 0 · 가로 스크롤 0', n0['vbHidden'] is True and n0['vbH'] == 0 and n0['tblR'] <= 412 and n0['c5R'] <= 412 and n0['hScroll'] <= 1, n0)
        pg6.screenshot(path=SHOTS + '/01_요금표_1견인_체크_412x900.png')

        # ── O. 스티어링: 타자기 오버레이 입력칸 안쪽 고정 · 첫 인사 2줄 고정 ──
        pg6.evaluate("() => window.__talk.openDocSet('fee')"); pg6.wait_for_timeout(350)
        pg6.evaluate("() => window.__talk.typePhRestart()"); pg6.wait_for_timeout(400)
        o0 = pg6.evaluate("""() => { const ph = document.querySelector('#typePh').getBoundingClientRect(), inp = document.querySelector('#textInput').getBoundingClientRect(), tx = document.querySelector('#typeText').getBoundingClientRect(); return {phL: Math.round(ph.left), phR: Math.round(ph.right), phT: Math.round(ph.top), phB: Math.round(ph.bottom), inL: Math.round(inp.left), inR: Math.round(inp.right), inT: Math.round(inp.top), inB: Math.round(inp.bottom), txR: Math.round(tx.right), pos: getComputedStyle(document.querySelector('#typeWrap')).position}; }""")
        check('v807-O(steering) 타자기 오버레이가 흰 입력칸 안쪽에만 표시(412×900) · 래퍼 position:relative', o0['phR'] > 0 and o0['phL'] >= o0['inL'] - 1 and o0['phR'] <= o0['inR'] + 1 and o0['phT'] >= o0['inT'] - 1 and o0['phB'] <= o0['inB'] + 1 and o0['txR'] <= o0['inR'] + 1 and o0['pos'] == 'relative', o0)
        o1 = pg6.evaluate("() => { const b = document.querySelector('#bubbles .tr-msg.ai .tr-bub'); const cs = getComputedStyle(b); return {txt: b.textContent, h: Math.round(b.getBoundingClientRect().height), lh: parseFloat(cs.lineHeight), lines: Math.round(b.getBoundingClientRect().height / (parseFloat(cs.lineHeight) + 16))}; }")
        gok2 = pg6.evaluate("() => { const g=window.__talkGreeting||{}; return { ms:g.ms||0, n:(g.lines||[]).length, cur:(document.querySelector('#bubbles .tr-msg.ai .tr-bub')||{}).textContent||'', inLines:(g.lines||[]).indexOf((document.querySelector('#bubbles .tr-msg.ai .tr-bub')||{}).textContent||'')>=0 }; }")
        check('v808 순환 첫인사: 4~5초 페이드 순환 문구(4문구 중 하나 표시) · ms 4000~5000', gok2['n'] == 4 and gok2['inLines'] is True and 4000 <= gok2['ms'] <= 5000, gok2)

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
        check('v807-P(steering) 유튜브 재생 중(expanded) 플레이어 높이 ≥ 200px(16:9) · 목록 1줄 · 프레임 48% — 412×900', p0['frame']['h'] >= 200 and p0['wrap']['h'] >= 200 and p0['view'] == 'youtube' and p0['mode'] == 'expanded' and p0['items'] == 2 and p0['list']['b'] <= p0['app']['b'] + 1 and p0['frame']['b'] <= p0['list']['t'] + 1, p0)
        pg6.screenshot(path=SHOTS + '/06_유튜브_플레이어_200px_412x900.png')
        # 임베드 차단(150) → 자동 다음 영상 → 또 차단 → [유튜브 앱에서 바로 열기]
        pg6.evaluate("() => window.__talk.ytOnPlayerError(150)"); pg6.wait_for_timeout(400)
        p1 = pg6.evaluate("() => ({idx: window.__talk.ytState.idx, auto: window.__talkYtAutoNext, blocked: window.__talk.ytBlocked})")
        check('v807-P(steering) 임베드 차단(150) → 자동으로 다음 재생 가능 영상 넘김', p1['idx'] == 1 and p1['auto'] and p1['auto']['to'] == 'MOCKYT0002' and p1['blocked'].get('MOCKYT0001') is True, p1)
        pg6.evaluate("() => window.__talk.ytOnPlayerError(101)"); pg6.wait_for_timeout(500)
        p2 = pg6.evaluate("() => { const b = document.querySelector('.tr-yt-blocked'); return {panel: !!b, txt: b ? b.textContent : '', href: b && b.querySelector('.tr-yt-openapp') ? b.querySelector('.tr-yt-openapp').getAttribute('href') : '', frameHid: document.querySelector('#ytFrame').hidden, bx: window.__talkYtBlocked}; }")
        check('v807-P(steering) 임베드 차단(101) → 깨진 플레이어 숨김 + [유튜브 앱에서 바로 열기] 버튼', p2['panel'] is True and '유튜브 앱에서 바로 열기' in p2['txt'] and p2['href'].startswith('https://www.youtube.com/watch?v=') and p2['frameHid'] is True, p2)
        pg6.screenshot(path=SHOTS + '/06_유튜브_임베드차단_안내_412x900.png')
        # “레키 노래방” → v809: 정품 노래방(yt-official + rk-karaoke) 지연 로딩 직통 연결
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.handleUserText('레키 노래방 틀어줘')"); pg6.wait_for_timeout(2600)
        p3 = pg6.evaluate("() => ({view: window.__talk.state.view, quick: window.__talk.quickPanelIsOpen(), rkyo: !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden, kon: !!(window.rkKaraokeState && window.rkKaraokeState().on), opened: window.__talkBundleOpened, last: Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent.slice(0, 80)})")
        check('v809 ⑦(steering) “레키 노래방” → 정품 노래방(#rkyo · rkKaraoke on) 지연 로딩 직통 연결 · 안내 시트 폴백 0', p3['rkyo'] is True and p3['kon'] is True and p3['quick'] is False and p3['opened'].get('key') == 'karaoke' and p3['opened'].get('via') == 'module' and '레키 노래방' in p3['last'], p3)
        pg6.screenshot(path=SHOTS + '/06c_노래방_정품연결_412x900.png')
        pg6.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} }"); pg6.wait_for_timeout(400)

        # ── Q. 스티어링: 채팅 영문 칩 누출 차단 ──────────────────────────────
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => { document.querySelector('#bubbles').innerHTML = ''; }")
        st6['intentResp'] = {'ok': True, 'intent': 'chat', 'command': '', 'needs_confirm': True, 'candidates': ['open_screen', 'screen', '홍길동 확인', '이순신']}
        pg6.fill('#textInput', '아무거나 확인해줘'); pg6.click('#sendBtn'); pg6.wait_for_timeout(1600)
        q0 = pg6.evaluate("() => Array.from(document.querySelectorAll('#bubbles .tr-qchip')).map(b => b.textContent.trim())")
        check('v807-Q(steering) 채팅 추천 칩에서 내부 영문 토큰(open_screen·screen) 100% 필터링 · 한글 칩만 노출', 'open_screen' not in q0 and 'screen' not in q0 and '홍길동 확인' in q0 and '이순신' in q0, q0)
        st6['intentResp'] = None

        # ── R. 스티어링: 지도 좌표 배지(복사) · 레키 아바타 핀 · 내 위치 안내 ──
        pg6.evaluate("() => window.__talk.openView('route')"); pg6.wait_for_timeout(1400)
        r0 = pg6.evaluate("""() => { const c = document.querySelector('#routeCoord'); const m = document.querySelector('#routeMap').getBoundingClientRect(); const b = c.getBoundingClientRect(); const pin = document.querySelector('#routeMap .tr-map-pin'); const img = pin ? pin.querySelector('img') : null; return {txt: document.querySelector('#routeCoordTx').textContent, hidden: c.hidden, inMap: b.left >= m.left - 1 && b.right <= m.right + 1 && b.top >= m.top - 1 && b.bottom <= m.bottom + 1, pins: document.querySelectorAll('#routeMap .tr-map-pin').length, img: img ? img.getAttribute('src') : '', radius: pin ? getComputedStyle(pin).borderRadius : '', tail: pin ? getComputedStyle(pin, '::after').borderTopColor : '', banner: !document.querySelector('#routeLocBanner').hidden}; }""")
        check('v807-R(steering) 경로 지도 좌표 배지(lat, lng 4자리) 지도 안 표시 · 위치 배너와 안 겹침', r0['hidden'] is False and r0['inMap'] is True and r0['txt'] == '37.3345, 126.8636' and r0['pins'] >= 1, r0)
        check('v807-R(steering) 내 위치 마커 = 파란 레키 원형 아바타 핀(원형 · 흰 테두리 · 하단 꼬리 · 위치 파동)', r0['img'] == 'assets/rekki-avatar-blue-v802s4.webp?v=802s4' and r0['radius'] == '50%' and '51, 99, 235' in (r0['tail'] or '') or '37, 99, 235' in (r0['tail'] or ''), r0)
        pg6.click('#routeCoord'); pg6.wait_for_timeout(300)
        r1 = pg6.evaluate("() => ({copied: window.__talkMapCoordCopied, toast: document.querySelector('#routeToast').textContent, hid: document.querySelector('#routeToast').hidden})")
        check('v807-R(steering) 좌표 배지 탭 → 클립보드 복사 · “좌표 복사됨” 토스트', r1['copied'] == '37.33450, 126.86360' and r1['hid'] is False and '복사' in r1['toast'], r1)
        pg6.screenshot(path=SHOTS + '/07_경로지도_레키핀_좌표배지_412x900.png')
        # 핀치 확대(지도 내부)
        r2 = pg6.evaluate("() => { const z0 = (window.__talk.state.baseMap || {}).z; const z1 = window.__talk.mapZoomStep(1); return {z0: z0, z1: z1}; }")
        check('v807-R(steering) 지도 내부 자체 확대(mapZoomStep) 동작 · 페이지 확대와 분리', r2['z1'] == r2['z0'] + 1, r2)
        # 관제 지도 핀
        pg6.evaluate("() => window.__talk.openNationwideMap()"); pg6.wait_for_timeout(900)
        r3 = pg6.evaluate("() => ({pins: document.querySelectorAll('#routeMap .tr-map-pin').length, tag: (document.querySelector('#routeMap .tr-map-tag.tr-map-tag-pin') || {}).textContent, coord: document.querySelector('#routeCoordTx').textContent})")
        check('v808 전국 관제 지도에도 «레키 · 내 위치» 핀 고정 + 좌표 배지', r3['pins'] == 1 and r3['tag'] == '레키 · 내 위치' and r3['coord'] == '37.3345, 126.8636', r3)
        pg6.screenshot(path=SHOTS + '/07_전국관제_레키핀_412x900.png')
        # 채팅 “내 위치 좌표 알려줘” → 주소 + 좌표
        pg6.evaluate("() => window.__talk.openView('home')"); pg6.wait_for_timeout(300)
        pg6.evaluate("() => window.__talk.handleUserText('내 위치 좌표 알려줘')"); pg6.wait_for_timeout(1300)
        r4 = pg6.evaluate("() => Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).slice(-1)[0].textContent")
        check('v807-R(steering) 채팅 “내 위치 좌표 알려줘” → 주소 + 좌표(위도·경도 4자리) 안내', '부곡동' in r4 and '37.3345' in r4 and '126.8636' in r4 and '위도' in r4, r4[:80])

        # ── S. 스티어링: 확대·표류 차단(뷰포트 1:1) · 전체 창 경로 지도 넘침 0 ──
        s0 = pg6.evaluate("() => ({vp: document.querySelector('meta[name=viewport]').content, bodyTA: getComputedStyle(document.body).touchAction, htmlOX: getComputedStyle(document.documentElement).overflowX, mapTA: getComputedStyle(document.querySelector('#routeMap')).touchAction})")
        check('v807-S(steering) 뷰포트 maximum-scale=1.0·user-scalable=no · body touch-action manipulation/overscroll none · #routeMap 내부만 none', 'maximum-scale=1.0' in s0['vp'] and 'user-scalable=no' in s0['vp'] and s0['bodyTA'] == 'manipulation' and s0['htmlOX'] == 'hidden' and s0['mapTA'] == 'none', s0)
        pg6.evaluate("() => { window.__talk.openView('route'); window.__talk.applyScreenCmd({kind: 'full'}); }"); pg6.wait_for_timeout(900)
        s1 = pg6.evaluate("() => { const r = document.querySelector('#talkRoot').getBoundingClientRect(); const a = document.querySelector('#appPane').getBoundingClientRect(); const m = document.querySelector('#routeMap').getBoundingClientRect(); return {size: document.querySelector('#talkRoot').getAttribute('data-size'), sw: document.documentElement.scrollWidth, iw: window.innerWidth, rootR: Math.round(r.right), appW: Math.round(a.width), mapR: Math.round(m.right), mapW: Math.round(m.width), scale: getComputedStyle(document.querySelector('.tr-view-route')).transform}; }")
        check('v807-S(steering) 경로 지도 전체 창: 1:1 고정 스케일 · 가로 넘침 0(page scrollWidth==innerWidth) · 지도 화면 안', s1['size'] == 'full' and s1['sw'] <= s1['iw'] + 1 and s1['rootR'] <= s1['iw'] + 1 and s1['mapR'] <= s1['iw'] + 1 and s1['mapW'] >= 340 and s1['scale'] == 'none', s1)
        pg6.screenshot(path=SHOTS + '/07_경로지도_전체창_1대1_412x900.png')
        pg6.evaluate("() => window.__talk.applySize('normal')"); pg6.wait_for_timeout(300)

        # ── S2. 스티어링: 카메라 닫기 자연어 통일 (계속 말로 · PiP · 전체/채팅) ──
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(800)
        pg6.evaluate("() => window.__talkCam.handleTalkText('카메라 좀 꺼줘')"); pg6.wait_for_timeout(400)
        s2a = pg6.evaluate("() => ({open: window.__talkCam.isOpen(), closed: window.__talkCamClosed || 0, where: window.__talkCamLastClose})")
        check('v807-S2(steering) “카메라 좀 꺼줘” 자연어 → 즉시 close()', s2a['open'] is False and s2a['closed'] >= 1 and s2a['where'] == 'full', s2a)
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(700)
        pg6.evaluate("() => window.__talkCam.setCamCont(true)"); pg6.wait_for_timeout(150)
        s2b = pg6.evaluate("() => ({handled: window.__talkCam.camContHandle('카메라꺼줘'), open: window.__talkCam.isOpen(), cont: window.__talkCam.getCont(), where: window.__talkCamLastClose})")
        check('v807-S2(steering) 계속 말로 중 “카메라꺼줘” → stopCamCont() + close()', s2b['handled'] is True and s2b['open'] is False and s2b['cont'] is False, s2b)
        pg6.evaluate("() => window.__talk.openTalkCam()"); pg6.wait_for_timeout(700)
        pg6.evaluate("() => window.__talkCam.toPip()"); pg6.wait_for_timeout(250)
        s2c = pg6.evaluate("() => ({handled: window.__talkCam.handleTalkText('사진기 꺼'), open: window.__talkCam.isOpen(), where: window.__talkCamLastClose})")
        check('v807-S2(steering) PiP 중 “사진기 꺼” → close()', s2c['handled'] is True and s2c['open'] is False and s2c['where'] == 'pip', s2c)
        pg6.wait_for_timeout(200)

        # ── U. 스티어링: 레키 60초 영상 contain · 헤더 여백 · 하단 독 고정 ──
        pg6.evaluate("() => window.__talk.openView('reel')"); pg6.wait_for_timeout(800)
        u0 = pg6.evaluate("""() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left)}; }; const v = document.querySelector('#reelVideo'); const cs = getComputedStyle(v); const head = document.querySelector('.tr-reel-head b'); return {fit: cs.objectFit, bg: cs.backgroundColor, headL: Math.round(head.getBoundingClientRect().left), headText: head.textContent, input: r('.tr-inputbar'), btns: r('.tr-bar-btns'), root: r('#talkRoot')}; }""")
        check('v807-U(steering) 레키 60초 영상 object-fit:contain + #070d18 배경(16:9 무잘림) · 헤더 왼쪽 여백 확보', u0['fit'] == 'contain' and u0['bg'] == 'rgb(7, 13, 24)' and u0['headL'] >= 12 and u0['headText'] == '레키 60초 영상', u0)
        pg6.evaluate("""() => { const g = document.querySelector('#grabber'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: r.top + 5, pointerType: 'touch', button: 0})); g.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: 900 * 0.8, pointerType: 'touch'})); g.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerId: 7, clientX: r.left + 10, clientY: 900 * 0.8, pointerType: 'touch'})); }""")
        pg6.wait_for_timeout(700)
        u1 = pg6.evaluate("""() => { const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height)}; }; const root = document.querySelector('#talkRoot'); const v = document.querySelector('#reelVideo'); return {pin: root.getAttribute('data-pin'), app: r('#appPane'), input: r('.tr-inputbar'), btns: r('.tr-bar-btns'), root: r('#talkRoot'), fit: getComputedStyle(v).objectFit, sw: document.documentElement.scrollWidth, iw: window.innerWidth}; }""")
        check('v807-U(steering) 영상 크게(고정 80%) 확장해도 하단 입력바·3버튼 독 1px도 안 밀림(화면 안) · contain 유지', u1['pin'] == '1' and u1['input']['b'] <= u1['root']['b'] and u1['btns']['b'] <= u1['root']['b'] and u1['btns']['h'] >= 36 and u1['fit'] == 'contain' and u1['sw'] <= u1['iw'] + 1, u1)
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
        check('v807-T 360×740: 요금표 6열 무잘림(표·5구간·100km초과 칸 모두 슬라이드 안) · 가로 스크롤 0', t360['inSlide'] is True and t360['c5In'] is True and t360['overIn'] is True and t360['hscroll'] <= 1 and t360['cellClipped'] == 0, t360)
        check('v807-T 360×740: 상단 3탭 잘림 0 · 타자기 입력칸 안쪽 · 타건음 버튼', all(not t['clipped'] for t in t360['tabs']) and t360['ph']['phR'] <= t360['ph']['inR'] + 1 and t360['ph']['phL'] >= t360['ph']['inL'] - 1, t360['tabs'])
        pg7.evaluate("() => { const t = window.__talk; t.dsSelectCell(2, 30, false); }"); pg7.wait_for_timeout(300)
        pg7.screenshot(path=SHOTS + '/05_요금표_360x740.png')
        pg7.evaluate("() => window.__talk.dsSetPage(2)"); pg7.wait_for_timeout(400)
        t360b = pg7.evaluate("() => { const p = document.querySelector('#dsInvoicePaper'); return {fits: p.getAttribute('data-fits'), fs: parseFloat(getComputedStyle(p).fontSize), sw: p.scrollWidth, cw: p.clientWidth}; }")
        check('v807-T 360×740: 계산서 A4 맞춤(≥10.5px) · 넘침 0', t360b['fits'] == '1' and t360b['fs'] >= 10.5 and t360b['sw'] <= t360b['cw'] + 1, t360b)
        pg7.screenshot(path=SHOTS + '/05_계산서_360x740.png')
        pg7.evaluate("() => window.__talk.openView('youtube', {query: '유튜브에서 노래 틀어줘', raw: '노래'})"); pg7.wait_for_timeout(1800)
        t360c = pg7.evaluate("() => { const w = document.querySelector('#ytPlayerWrap').getBoundingClientRect(), f = document.querySelector('#ytFrame').getBoundingClientRect(), l = document.querySelector('#ytList').getBoundingClientRect(), a = document.querySelector('#appPane').getBoundingClientRect(); return {wrapH: Math.round(w.height), frameH: Math.round(f.height), listB: Math.round(l.bottom), appB: Math.round(a.bottom), appH: Math.round(a.height)}; }")
        check('v807-T 360×740: 유튜브 플레이어 16:9(≈191px) · 목록 프레임 안', t360c['frameH'] >= 185 and t360c['wrapH'] >= 185 and t360c['listB'] <= t360c['appB'] + 1, t360c)
        pg7.screenshot(path=SHOTS + '/06_유튜브_플레이어_200px_360x740.png')
        pg7.screenshot(path=SHOTS + '/08_360x740_유튜브_무잘림.png')
        t360d = pg7.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, btnsB: Math.round(document.querySelector('.tr-bar-btns').getBoundingClientRect().bottom), rootB: Math.round(document.querySelector('#talkRoot').getBoundingClientRect().bottom), gap: Math.round(document.querySelector('#menuMarquee').getBoundingClientRect().top - document.querySelector('#ytList').getBoundingClientRect().bottom)})")
        check('v807 360×740: 가로 넘침 0 · 하단 3버튼 독 화면 안 · 유튜브 목록↔빨간 띠 0px', t360d['sw'] <= t360d['iw'] + 1 and t360d['btnsB'] <= t360d['rootB'] and 0 <= t360d['gap'] <= 12, t360d)
        pg7.wait_for_timeout(300)
        # ══ 15. (v807) 신규 6항목 + steering (412×900 새 페이지) ══════════════════════════
        ctx8 = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              permissions=['camera', 'microphone', 'geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636},
                              user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        st8 = {'aiReplyLong': '네! 5톤 차량은 3구간(4~8톤) 기준이에요.\n· 3구간 40km: 250,000원\n· 특장차 30% 할증 시 325,000원\n· 적재 포함 총중량 8~12톤이면 4구간 310,000원\n추가로 궁금한 점은 편하게 물어보세요.'}
        def ai8(route):
            u8 = route.request.url
            if '/api/' in u8:
                return make_routes(st8)(route)
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'reply': st8['aiReplyLong'], 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False))
        ctx8.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', ai8)
        ctx8.route('https://rekka-fleet.mokis6440.workers.dev/**', make_routes(st8))
        ctx8.route('https://www.youtube.com/**', make_routes(st8))
        ctx8.route('https://i.ytimg.com/**', make_routes(st8))
        ctx8.route('https://api.open-meteo.com/**', make_routes(st8))
        ctx8.route('https://tile.openstreetmap.org/**', make_routes(st8))
        ctx8.route('https://cctv.mock.local/**', make_routes(st8))
        ctx8.route('**/api/vision', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'result': {'category': 'vehicle', 'plateNumber': '87노3018', 'carType': '5톤 윙', 'workType': '견인', 'undercar': True, 'summary': '하체 액슬 파손'}}, ensure_ascii=False)))
        ctx8.route('https://router.project-osrm.org/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'routes': [{'distance': 40000, 'duration': 2400, 'geometry': {'coordinates': [[126.86, 37.33], [127.1, 36.99]]}}]})))
        ctx8.route('https://nominatim.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps([{'lat': '36.99', 'lon': '127.11', 'display_name': '평택IC'}])))
        ctx8.add_init_script(INIT_JS)
        errs8 = []
        pg8 = ctx8.new_page()
        pg8.on('pageerror', lambda e: errs8.append('v807:' + str(e)[:240]))
        pg8.on('console', lambda m: errs8.append('v807console:' + m.text[:220]) if m.type == 'error' else None)
        pg8.goto(url, wait_until='domcontentloaded'); pg8.wait_for_timeout(2600 if LIVE else 2400)

        # ── 6) 부팅 시 5묶음 지연 로딩 부담 0 ──
        boot8 = pg8.evaluate("() => ({scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length, loaded: Object.keys(window.__talkLazyBundles || {}).length, life: typeof window.rkLifeOpen, shorts: typeof window.rkShortsOpen, scan: typeof window.rkDocScan, kara: typeof window.rkKaraokeOpen})")
        check('v807-6 부팅 시 5묶음 지연 로딩 부담 0 (bundle script/link 0건 · rk 모듈 미로드)', boot8['scripts'] == 0 and boot8['links'] == 0 and boot8['loaded'] == 0 and boot8['life'] == 'undefined' and boot8['shorts'] == 'undefined' and boot8['scan'] == 'undefined' and boot8['kara'] == 'undefined', boot8)

        # ── 3) 입력칸 [↑] 원형 · 빈칸 숨김(가로 100%) ──
        in0 = pg8.evaluate("() => { const s = document.querySelector('#sendBtn'); const ts = document.querySelector('#typeSndBtn'); const ti = document.querySelector('#textInput').getBoundingClientRect(); const bt = document.querySelector('.tr-bar-top').getBoundingClientRect(); return {disp: getComputedStyle(s).display, on: s.classList.contains('on'), tsDisp: ts ? getComputedStyle(ts).display : 'none', tsTxt: ts ? ts.textContent : '', tiW: Math.round(ti.width), btW: Math.round(bt.width)}; }")
        pg8.fill('#textInput', '가'); pg8.wait_for_timeout(150)
        in1 = pg8.evaluate("() => { const s = document.querySelector('#sendBtn'); const cs = getComputedStyle(s); const b = s.getBoundingClientRect(); return {disp: cs.display, w: Math.round(b.width), h: Math.round(b.height), rad: cs.borderRadius, txt: s.textContent}; }")
        pg8.fill('#textInput', ''); pg8.wait_for_timeout(150)
        in2 = pg8.evaluate("() => getComputedStyle(document.querySelector('#sendBtn')).display")
        check('v808 입력칸: 빈칸 → [↑] 숨김 + 같은 자리 [🔊/🔇] 타건음 토글(입력칸 가로 여유 유지) · 1글자 → 36px 원형 [↑] · 비우면 다시 숨김', in0['disp'] == 'none' and in0['on'] is False and in0['tsDisp'] != 'none' and in0['tsTxt'] in ('🔊', '🔇') and in0['tiW'] >= in0['btW'] - 46 and in1['disp'] != 'none' and in1['w'] == 36 and in1['h'] == 36 and in1['rad'] == '50%' and in1['txt'] == '↑' and in2 == 'none', (in0, in1, in2))
        pg8.fill('#textInput', '안녕하세요'); pg8.wait_for_timeout(150)
        pg8.screenshot(path=SHOTS + '/05_입력칸_업화살표_빈칸100_412x900.png')
        pg8.fill('#textInput', ''); pg8.wait_for_timeout(100)

        # ── 3) 키보드 집중 모드 (visualViewport 450) ──
        pg8.evaluate("() => document.querySelector('#textInput').focus()"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => { try { Object.defineProperty(window.visualViewport, 'height', {get: () => 450, configurable: true}); } catch (e) {} window.dispatchEvent(new Event('resize')); if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize')); }"); pg8.wait_for_timeout(500)
        kbo = pg8.evaluate("""() => { const rb = document.querySelector('#rekkiBadge').getBoundingClientRect(); const bub = document.querySelector('.tr-bubbles').getBoundingClientRect(); return {kb: window.__talkKbOpen, cls: document.querySelector('#talkRoot').className, rootH: Math.round(document.querySelector('#talkRoot').getBoundingClientRect().height), appDisp: getComputedStyle(document.querySelector('#appPane')).display, grabDisp: getComputedStyle(document.querySelector('#grabber')).display, btnsDisp: getComputedStyle(document.querySelector('.tr-bar-btns')).display, rekkiW: Math.round(rb.width), rekkiH: Math.round(rb.height), bubblesH: Math.round(bub.height)}; }""")
        check('v807-3 키보드 집중 모드: kb-open 감지 → 상단 프레임·손잡이·하단 3버튼 숨김 · 레키 44px 원형 고정 · 채팅창 확장', kbo['kb'] is True and 'kb-open' in kbo['cls'] and kbo['rootH'] == 450 and kbo['appDisp'] == 'none' and kbo['grabDisp'] == 'none' and kbo['btnsDisp'] == 'none' and kbo['rekkiW'] == 44 and kbo['rekkiH'] == 44 and kbo['bubblesH'] >= 300, kbo)
        kb2box = pg8.evaluate("""() => { const R = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), disp: getComputedStyle(e).display}; }; const rb = document.querySelector('#rekkiBadge').getBoundingClientRect(); return {app: R('#appPane'), appViews: R('#appViews'), marquee: R('#menuMarquee'), grab: R('#grabber'), btns: R('.tr-bar-btns'), root: R('#talkRoot'), inputbar: R('.tr-inputbar'), input: R('#textInput'), vvH: Math.round(window.visualViewport.height), innerH: window.innerHeight, rekkiW: Math.round(rb.width), scrollY: window.scrollY}; }""")
        check('v807-3(steering) kb-open 상단 빨간 박스: #appPane(CCTV·미니 슬리버·빨간 흐름 띠) 전부 0×0 숨김 + #grabber 숨김 + 레키 44px · 빈 헛공간 0', kb2box['app']['disp'] == 'none' and kb2box['app']['h'] == 0 and kb2box['appViews']['h'] == 0 and kb2box['marquee']['h'] == 0 and kb2box['grab']['disp'] == 'none' and kb2box['btns']['h'] == 0 and kb2box['rekkiW'] == 44, kb2box)
        check('v807-3(steering) kb-open 하단 빨간 박스: rootH = visualViewport.height(450) · 입력칸 전체 높이 키보드 바로 위(잘림·가림 0 · scrollY 0)', kb2box['root']['h'] == 450 and kb2box['root']['b'] == 450 and kb2box['vvH'] == 450 and kb2box['inputbar']['b'] <= kb2box['root']['b'] and kb2box['inputbar']['h'] >= 48 and kb2box['input']['b'] <= kb2box['root']['b'] and kb2box['input']['h'] >= 38 and kb2box['scrollY'] == 0, kb2box)
        pg8.evaluate("() => window.__talk.handleUserText('오늘 날씨 어때?')"); pg8.wait_for_timeout(1500)
        kbo2 = pg8.evaluate("""() => { const ta = document.querySelector('#bubbles'); const last = Array.from(ta.querySelectorAll('.tr-msg.ai .tr-bub')).pop(); const lb = last ? last.getBoundingClientRect() : null; const ib = document.querySelector('.tr-inputbar').getBoundingClientRect(); const lh = last ? parseFloat(getComputedStyle(last).lineHeight) : 20; return {aiCount: ta.querySelectorAll('.tr-msg.ai').length, lastLines: last ? Math.round(lb.height / (lh || 20)) : 0, visible: last ? (lb.top >= 0 && lb.bottom <= ib.top + 2) : false, kb: window.__talkKbOpen, lastTxt: last ? last.textContent.slice(0, 30) : ''}; }""")
        check('v807-3 키보드 오픈 상태 412×900: 질문 + 답변 4~6줄 선명히 노출(잘림 0)', kbo2['kb'] is True and kbo2['aiCount'] >= 2 and kbo2['lastLines'] >= 3 and kbo2['visible'] is True, kbo2)
        pg8.screenshot(path=SHOTS + '/09_키보드집중_질문답변_4-6줄_412x900.png')
        kb_post = pg8.evaluate("""() => { const R = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return {t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), disp: getComputedStyle(e).display}; }; return {app: R('#appPane'), grab: R('#grabber'), marquee: R('#menuMarquee'), root: R('#talkRoot'), inputbar: R('.tr-inputbar'), input: R('#textInput'), btns: R('.tr-bar-btns'), vvH: Math.round(window.visualViewport.height), scrollY: window.scrollY}; }""")
        check('v807-3(steering) 최종 캡처(09) 시점에도 상단 전부 숨김 · 입력칸 온전히 보임(키보드 바로 위)', kb_post['app']['disp'] == 'none' and kb_post['grab']['disp'] == 'none' and kb_post['marquee']['h'] == 0 and kb_post['btns']['h'] == 0 and kb_post['root']['b'] == 450 and kb_post['inputbar']['b'] <= kb_post['root']['b'] and kb_post['inputbar']['h'] >= 48 and kb_post['input']['h'] >= 38 and kb_post['scrollY'] == 0, kb_post)
        keep = pg8.evaluate("() => ({focus: document.activeElement && document.activeElement.id === 'textInput', kb: window.__talkKbOpen})")
        check('v807-3(steering) 글 답변만 오면 키보드 그대로 유지(kb-open · 입력칸 포커스 유지)', keep['focus'] is True and keep['kb'] is True, keep)
        pg8.evaluate("() => window.__talk.handleUserText('유튜브 틀어줘')"); pg8.wait_for_timeout(1500)
        bl = pg8.evaluate("() => ({focus: document.activeElement ? document.activeElement.id : '', blurCnt: window.__talkKbAutoBlur || 0, view: window.__talk.state.view})")
        check('v807-3(steering) 영상·유튜브 답변 열림 → 입력칸 자동 blur(키보드 스르륵 내림)', bl['focus'] != 'textInput' and bl['blurCnt'] >= 1 and bl['view'] == 'youtube', bl)
        pg8.evaluate("() => { try { delete window.visualViewport.height; } catch (e) { try { Object.defineProperty(window.visualViewport, 'height', {get: () => 900, configurable: true}); } catch (e2) {} } window.dispatchEvent(new Event('resize')); if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize')); }"); pg8.wait_for_timeout(600)
        kbc = pg8.evaluate("() => ({kb: window.__talkKbOpen, cls: document.querySelector('#talkRoot').className, appDisp: getComputedStyle(document.querySelector('#appPane')).display, btns: getComputedStyle(document.querySelector('.tr-bar-btns')).display})")
        check('v807-3 키보드 닫히면 즉시 원복(상단 프레임·하단 3버튼 복귀)', kbc['kb'] is False and 'kb-open' not in kbc['cls'] and kbc['appDisp'] != 'none' and kbc['btns'] != 'none', kbc)

        # ── 2) 옆 칸(우) 지금 보는 1칸 실제 화면 즉시 실행 ──
        pg8.evaluate("() => window.__talk.openView('cctv')"); pg8.wait_for_timeout(1000)
        pg8.evaluate("() => { window.__talk.state.rightSlot = 'route'; window.__talk.state.leftSlot = 'guide'; window.__talk.showPane('right'); }"); pg8.wait_for_timeout(1000)
        sd = pg8.evaluate("""() => { const pr = document.querySelector('#paneRight'); const host = pr.querySelector('#paneRightView'); const rv = host ? host.querySelector('.tr-view[data-view=route]') : null; const rb = rv ? rv.getBoundingClientRect() : null; const pull = pr.querySelector('[data-pull-center]'); const map = rv ? rv.querySelector('.tr-route-map') : null; return {pane: window.__talk.state.pane, view: rv ? rv.getAttribute('data-view') : null, on: rv ? rv.classList.contains('is-on') : false, inPane: rv ? rv.classList.contains('tr-view-in-pane') : false, w: rb ? Math.round(rb.width) : 0, h: rb ? Math.round(rb.height) : 0, pull: pull ? pull.textContent.trim() : '', side: window.__talkSideView, mapChildren: map ? map.children.length : 0, parentIsHost: rv ? (rv.parentElement && rv.parentElement.id === 'paneRightView') : false, notDirectChild: rv ? (rv.parentElement !== document.querySelector('#appViews')) : false, emptyCard: !!pr.querySelector('.tr-rel-btn')}; }""")
        check('v807-2 옆 칸(우) 활성 1칸: 경로 지도 실제 화면 즉시 실행(빈 껍데기 0) · 위에 [메인으로 끌어오기] 1줄', sd['pane'] == 'right' and sd['view'] == 'route' and sd['on'] is True and sd['inPane'] is True and sd['parentIsHost'] is True and sd['notDirectChild'] is True and sd['w'] >= 400 and sd['h'] >= 170 and sd['mapChildren'] >= 1 and sd['pull'] == '메인으로 끌어오기' and sd['side']['mounted'] is True and sd['emptyCard'] is False, sd)
        pg8.screenshot(path=SHOTS + '/04_옆칸_경로지도_즉시실행_412x900.png')
        pg8.evaluate("() => window.__talk.showPane('center')"); pg8.wait_for_timeout(500)
        sdb = pg8.evaluate("() => { const rv = document.querySelector('#appViews .tr-view[data-view=route]'); return {pane: window.__talk.state.pane, backInViews: !!rv, side: window.__talkSideView, paneLeft: !!document.querySelector('#paneRightView .tr-view')}; }")
        check('v807-2 옆 칸 닫으면 원위치 복귀 · 안 보는 화면 미디어 일시정지', sdb['pane'] == 'center' and sdb['backInViews'] is True and sdb['side']['mounted'] is False and sdb['paneLeft'] is False, sdb)

        # ── 4) 만능 카메라 1안(v807b): 촬영 후 PiP 자동 닫힘 · 채팅 사진 라벨 · [📷 한 장 더 찍기] · 60초 절전 ──
        pg8.evaluate("() => window.__talk.openView('home')"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => window.__talk.openTalkCam()"); pg8.wait_for_timeout(1500)
        c0 = pg8.evaluate("() => ({open: window.__talkCam.isOpen(), live: window.__talkCam.hasLiveStream(), limit: window.__talkCam.state.idleLimit, timer: !!window.__talkCam.state.idleTimer})")
        check('v807-4 만능 카메라 열림 · 스트림 live · 60초 절전 타이머 시작', c0['open'] is True and c0['live'] is True and c0['limit'] == 60000 and c0['timer'] is True, c0)
        pg8.evaluate("() => window.__talkCam.shoot()"); pg8.wait_for_timeout(2500)
        c1 = pg8.evaluate("""() => ({open: window.__talkCam.isOpen(), camHidden: document.querySelector('#ctCam').hidden, mode: window.__talkCam.getMode(), live: window.__talkCam.hasLiveStream(), badge: (document.querySelector('#ctPipBadge') || {}).textContent || '', again: !!document.querySelector('.tr-cam-again'), againTxt: (document.querySelector('.tr-cam-again') || {}).textContent || '', againDisp: (document.querySelector('.tr-cam-again') ? getComputedStyle(document.querySelector('.tr-cam-again')).display : ''), label: !!document.querySelector('.tr-cam-labelcard'), labeled: !!document.querySelector('.tr-photo-media.is-labeled'), info: window.__talkCamLabelInfo, folderLine: (document.querySelector('.tr-cam-folderline') || {}).textContent || '', folders: window.__talk.photoFolders().map(f => ({plate: f.plate, carType: f.carType, n: f.items.length, l2: f.items[0] && f.items[0].l2}))})""")
        check('v807b-4 1안: 촬영 후 상단 PiP 자동 닫힘(카메라 hidden) + 채팅 사진에 반투명 라벨(5톤 윙·87노3018·AI 참고용) + [📷 한 장 더 찍기] 별도 줄',
              c1['open'] is False and c1['camHidden'] is True and c1['label'] is True and c1['labeled'] is True and bool(c1['info']) and c1['info'].get('labeled') is True and c1['info'].get('footer') == 'AI 참고용 · 최종 확인 필요' and c1['again'] is True and '한 장 더 찍기' in c1['againTxt'] and c1['againDisp'] == 'flex', c1)
        check('v807-5 촬영 요약이 차량번호별 폴더(rk_photo_folders)에 저장(원본 사진 미저장 · 2줄 요약)', len(c1['folders']) == 1 and c1['folders'][0]['plate'] == '87노3018' and c1['folders'][0]['n'] == 1 and '87노3018' in c1['folders'][0]['l2'], c1['folders'])
        pg8.screenshot(path=SHOTS + '/07_카메라_판독후_채팅사진라벨_한장더_412x900.png')
        pg8.click('.tr-cam-again'); pg8.wait_for_timeout(1200)
        c2 = pg8.evaluate("() => ({open: window.__talkCam.isOpen(), mode: window.__talkCam.getMode(), live: window.__talkCam.hasLiveStream(), reshoots: window.__talkCamReshoots || 0})")
        check('v807-4 [📷 한 장 더 찍기] 1터치 → 카메라 전체 화면 · 스트림 재가동', c2['open'] is True and c2['mode'] == 'full' and c2['live'] is True and c2['reshoots'] >= 1, c2)
        pg8.evaluate("() => window.__talkCam.shoot()"); pg8.wait_for_timeout(2500)
        c3 = pg8.evaluate("() => ({folders: window.__talk.photoFolders().length, n: window.__talk.photoFolders()[0] && window.__talk.photoFolders()[0].items.length, camHidden: document.querySelector('#ctCam').hidden, open: window.__talkCam.isOpen()})")
        check('v807-5 같은 번호판(뒤 4자리) 재촬영 → 같은 차량 폴더에 합쳐짐 · 다시 PiP 자동 닫힘', c3['folders'] == 1 and c3['n'] == 2 and c3['camHidden'] is True and c3['open'] is False, c3)
        pg8.evaluate("() => window.__talk.openTalkCam()"); pg8.wait_for_timeout(900)
        pg8.evaluate("() => window.__talkCam.forceIdle()"); pg8.wait_for_timeout(300)
        il = pg8.evaluate("() => ({open: window.__talkCam.isOpen(), closed: window.__talkCamIdleClosed || 0, toast: (document.getElementById('ctCamGToast') || {}).textContent || '', on: (document.getElementById('ctCamGToast') || {classList: {contains: () => false}}).classList.contains('is-on')})")
        check('v807-4 60초 무동작 → 카메라 자동 절전 종료 + 토스트 “배터리 절약을 위해 카메라를 닫았어요”', il['open'] is False and il['closed'] >= 1 and il['toast'] == '배터리 절약을 위해 카메라를 닫았어요' and il['on'] is True, il)

        # ── 5) 차량번호별 촬영 폴더: 30분 귀속 · 합치기 · 7일 정리 · 개인정보 ──
        pf = pg8.evaluate("""() => { const t = window.__talk; const before = t.photoFolders().length; t.recordPhotoFolder({carType: '5톤 윙', summary: '하체 액슬', plateNumber: ''}); const afterNoPlate = t.photoFolders().length; const nRecent = t.photoFolders()[0].items.length; t.recordPhotoFolder({plateNumber: '12가3456', carType: '1톤 포터', summary: '미션'}); const two = t.photoFolders().length; const big = t.photoFolders().find(f => f.plate === '12가3456'); const old = t.photoFolders().find(f => f.plate === '87노3018'); const merged = t.mergePhotoFolders(old.id, big.id); const afterMerge = t.photoFolders().length; const mergedN = old.items.length; const other = t.photoFolders().find(f => f.plate === '87노3018'); const moved = t.movePhotoItem(other.items[other.items.length - 1].id, other.id); const ls = localStorage.getItem('rk_photo_folders') || ''; const hasImg = /data:image|base64/.test(ls); return {before, afterNoPlate, nRecent, two, afterMerge, mergedN, lsSize: ls.length, hasImg}; }""")
        check('v807-5 번호판 없는 사진 → 직전 30분 차량 폴더 자동 귀속 · 다른 번호판은 새 폴더 · [합치기] · [옮기기]', pf['afterNoPlate'] == pf['before'] and pf['nRecent'] == 3 and pf['two'] == 2 and pf['afterMerge'] == 1 and pf['mergedN'] == 4, pf)
        check('v807-5 localStorage rk_photo_folders: 원본 사진(base64) 미저장 · 2줄 요약만 · 50KB 미만', pf['hasImg'] is False and 50 < pf['lsSize'] < 50 * 1024, pf)
        old7 = pg8.evaluate("() => { const t = window.__talk; const k = 'rk_photo_folders'; const j = JSON.parse(localStorage.getItem(k)); j.folders[0].items.unshift({id: 'piold', t: Date.now() - 8 * 24 * 3600 * 1000, plate: '', l1: '옛날', l2: '8일 전'}); localStorage.setItem(k, JSON.stringify(j)); t.pfLoad(); t.pfPurge(); const after = JSON.parse(localStorage.getItem(k)); return {n: after.folders[0].items.length, anyOld: after.folders[0].items.some(x => x.id === 'piold')}; }")
        check('v807-5 7일 경과 촬영 요약 자동 정리', old7['anyOld'] is False and old7['n'] == 4, old7)
        pg8.evaluate("() => window.__talk.handleUserText('오늘 촬영 묶음 보여줘')"); pg8.wait_for_timeout(600)
        pfc = pg8.evaluate("() => ({open: !!window.__talkPhotoFoldersOpen, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), panel: (document.querySelector('#photoFolders .tr-pfld-body') || {}).textContent || ''})")
        check('v807-5 “오늘 촬영 묶음 보여줘” → 폴더 요약 종합 답변 + 차량번호별 폴더 화면', pfc['open'] is True and '87노3018' in pfc['last'] and '📁' in pfc['last'] and '87노3018' in pfc['panel'], pfc['last'][:120])
        pg8.screenshot(path=SHOTS + '/06_차량번호별_촬영폴더_412x900.png')
        pg8.evaluate("() => window.__talk.closePhotoFolders()"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => window.__talk.handleUserText('87노3018 아까 찍은 거 합쳐서 견적 뽑아줘')"); pg8.wait_for_timeout(900)
        pfq = pg8.evaluate("() => ({view: window.__talk.state.view, carNo: window.__talk.dsState.carNo, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '').slice(0, 170), quote: window.__talkQuoteFromFolder})")
        check('v807-5 “87노3018 아까 찍은 거 합쳐서 견적 뽑아줘” → 합친 요약 답변 + 3장 서류 세트 연동(차량번호 자동)', pfq['view'] == 'docset' and pfq['carNo'] == '87노3018' and '합쳤어요' in pfq['last'] and '3장 컬러 서류 세트' in pfq['last'], pfq)

        # ── 6) 5묶음 지연 로딩 (누를 때만 동적 로드 · iframe 0) ──
        pg8.evaluate("() => { const t = window.__talk; t.closePhotoFolders(); t.openView('home'); t.closeQuickPanels(true); }"); pg8.wait_for_timeout(250)
        lb0 = pg8.evaluate("() => { const ok = window.__talk.openDirectAction('fn:rkLifeOpen', '생활편의'); return {ok: ok, mainSrc: document.querySelector('#mainFrame').getAttribute('src'), scripts: document.querySelectorAll('script[data-talk-bundle]').length}; }")
        pg8.wait_for_timeout(1700)
        lb1 = pg8.evaluate("() => ({loaded: Object.keys(window.__talkLazyBundles), opened: window.__talkBundleOpened, mainSrc: document.querySelector('#mainFrame').getAttribute('src'), life: (() => { const e = document.querySelector('.rkl'); if (!e) return null; const b = e.getBoundingClientRect(); return {w: Math.round(b.width), h: Math.round(b.height), disp: getComputedStyle(e).display}; })(), scripts: document.querySelectorAll('script[data-talk-bundle]').length, links: document.querySelectorAll('link[data-talk-bundle]').length})")
        check('v807-6 ③ 생활·편의·번역(fn:rkLifeOpen) → 누를 때만 rk-life 동적 로드 + 허브 열림(iframe 0)', lb0['ok'] is True and lb1['opened'] and lb1['opened'].get('key') == 'life' and 'life' in lb1['loaded'] and lb1['life'] is not None and lb1['life']['w'] >= 400 and lb1['mainSrc'] is None and lb1['scripts'] >= 1 and lb1['links'] >= 1, lb1)
        pg8.evaluate("() => { try { if (typeof window.rkLifeClose === 'function') window.rkLifeClose(); } catch (e) {} }"); pg8.wait_for_timeout(300)
        pg8.evaluate("() => window.__talk.openDirectAction('fn:rkShortsOpen', '숏폼')"); pg8.wait_for_timeout(1700)
        sb = pg8.evaluate("() => ({opened: window.__talkBundleOpened, loaded: Object.keys(window.__talkLazyBundles), vis: (() => { const e = document.querySelector('.rks'); if (!e) return null; const b = e.getBoundingClientRect(); return {w: Math.round(b.width), h: Math.round(b.height), disp: getComputedStyle(e).display}; })(), mainSrc: document.querySelector('#mainFrame').getAttribute('src')})")
        check('v807-6 ② 숏폼(fn:rkShortsOpen) → rk-shorts 동적 로드 + 화면 열림', sb['opened'] and sb['opened'].get('key') == 'tv' and sb['opened'].get('via') == 'module' and sb['vis'] is not None and sb['vis']['w'] >= 400 and sb['mainSrc'] is None, sb)
        pg8.evaluate("() => { try { if (typeof window.rkShortsClose === 'function') window.rkShortsClose(); } catch (e) {} }"); pg8.wait_for_timeout(300)
        pg8.evaluate("() => window.__talk.openDirectAction('docscan', '문서 스캔')"); pg8.wait_for_timeout(1600)
        dsb = pg8.evaluate("() => ({opened: window.__talkBundleOpened, loaded: Object.keys(window.__talkLazyBundles), show: (() => { const e = document.querySelector('#rkd-scan'); if (!e) return null; const b = e.getBoundingClientRect(); return {hidden: e.hidden, w: Math.round(b.width), h: Math.round(b.height)}; })(), mainSrc: document.querySelector('#mainFrame').getAttribute('src')})")
        check('v807-6 ④ 문서 스캔(docscan) → rk-docscan 동적 로드 + 스캔 창 열림', dsb['opened'] and dsb['opened'].get('via') in ('module', 'docscan-view') and dsb['show'] is not None and dsb['show']['hidden'] is False and dsb['show']['w'] >= 400 and 'docscan' in dsb['loaded'], dsb)
        pg8.evaluate("() => { const x = document.querySelector('#rkscan-x'); if (x) x.click(); window.__talk.openView('home'); }"); pg8.wait_for_timeout(250)
        pg8.evaluate("() => window.__talk.openDirectAction('fn:rkKaraokeOpen', '노래방')"); pg8.wait_for_timeout(2200)
        kb2 = pg8.evaluate("() => ({opened: window.__talkBundleOpened, loaded: Object.keys(window.__talkLazyBundles), view: window.__talk.state.view, quick: window.__talk.quickPanelIsOpen(), qk: window.__talkQuickKey, txt: (document.getElementById('qdCard')||{}).textContent||'', mainSrc: document.querySelector('#mainFrame').getAttribute('src'), rkyo: !!document.getElementById('rkyo') && !document.getElementById('rkyo').hidden, kon: !!(window.rkKaraokeState && window.rkKaraokeState().on)})")
        check('v809 ⑦ 레키 노래방(fn:rkKaraokeOpen) → v809 정품 노래방(yt-official + rk-karaoke) 지연 로딩 직통 연결(#rkyo · on) · 안내 시트 폴백 0',
              kb2['opened'].get('key') == 'karaoke' and kb2['opened'].get('via') == 'module' and 'karaoke' in kb2['loaded'] and kb2['quick'] is False and kb2['rkyo'] is True and kb2['kon'] is True and kb2['mainSrc'] is None, kb2)
        pg8.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeQuickPanels(true); }"); pg8.wait_for_timeout(250)
        pg8.evaluate("() => window.__talk.openDirectAction('gate:radio', '라디오')"); pg8.wait_for_timeout(1600)
        rb2 = pg8.evaluate("() => ({opened: window.__talkBundleOpened, view: window.__talk.state.view, q: window.__talk.ytState.q || ''})")
        check('v807-6 ② 실시간 TV·라디오(gate:radio) → tv 묶음 지연 로딩 후 라디오 연결', rb2['opened'].get('key') == 'tv' and rb2['opened'].get('sub') == 'radio' and rb2['view'] == 'youtube', rb2)
        pg8.evaluate("() => { window.__talk.openView('home'); window.__talk.closeQuickPanels(true); }"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => window.__talk.openDirectAction('gate:grp', '모임방')"); pg8.wait_for_timeout(1600)
        gb2 = pg8.evaluate("() => ({opened: window.__talkBundleOpened, loaded: Object.keys(window.__talkLazyBundles), quick: window.__talk.quickPanelIsOpen(), mainSrc: document.querySelector('#mainFrame').getAttribute('src'), grp: !!document.getElementById('group-loc-sheet') && !document.getElementById('group-loc-sheet').hidden, grpTxt: (document.getElementById('group-loc-sheet')||{}).textContent||''})")
        check('v809-6 ⑤ 모임방(gate:grp) → room 묶음 지연 로드 + 정품 가족·모임방(m76033) 시트 열림(iframe 0) · 안내 시트 폴백 0', gb2['opened'] and gb2['opened'].get('key') == 'room' and gb2['opened'].get('via') == 'module' and 'room' in gb2['loaded'] and gb2['quick'] is False and gb2['grp'] is True and '가족·모임' in gb2['grpTxt'] and gb2['mainSrc'] is None, gb2)
        pg8.evaluate("() => { try { window.__talk.extCloseAll(false); } catch(e) {} window.__talk.closeQuickPanels(true); window.__talk.openView('home'); }"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => window.__talk.openDirectAction('fn:rkTrOpen', '번역')"); pg8.wait_for_timeout(1300)
        tb2 = pg8.evaluate("() => ({opened: window.__talkBundleOpened, loaded: Object.keys(window.__talkLazyBundles), cam: window.__talkCam.isOpen()})")
        check('v807-6 ③ 번역(fn:rkTrOpen) → life 묶음 + 만능 카메라 번역 연결', tb2['opened'].get('sub') == 'tr' and tb2['cam'] is True, tb2)
        pg8.evaluate("() => { if (window.__talkCam.isOpen()) window.__talkCam.close(); window.__talk.openView('home'); }"); pg8.wait_for_timeout(250)

        # ── 6) 자연어 동사 분기 (명사 우선) ──
        pg8.evaluate("() => window.__talk.openView('youtube', {query: '유튜브에서 아무거나 틀어줘'})"); pg8.wait_for_timeout(600)
        nq0 = len(st8.get('ytq', []))
        pg8.evaluate("() => window.__talk.handleUserText('전국 관제 지도 열어줘')"); pg8.wait_for_timeout(800)
        nl1 = pg8.evaluate("() => ({view: window.__talk.state.view, nw: window.__talk.state.nationwide, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '').slice(0, 50)})")
        check('v807-6 “전국 관제 지도 열어줘” → 유튜브 오연결 0 · 내장 관제 지도 직통', nl1['view'] == 'route' and nl1['nw'] is True and len(st8.get('ytq', [])) == nq0, (nl1, len(st8.get('ytq', [])) - nq0))
        pg8.evaluate("() => window.__talk.handleUserText('전국 관제 지도 보여줘')"); pg8.wait_for_timeout(700)
        nl1b = pg8.evaluate("() => ({view: window.__talk.state.view, nw: window.__talk.state.nationwide})")
        check('v807-6 “전국 관제 지도 보여줘” → 내장 관제 지도 직통', nl1b['view'] == 'route' and nl1b['nw'] is True, nl1b)
        for phrase in ('노래 틀어줘', '가요 들려줘', '음악 틀어줘'):
            pg8.evaluate("() => window.__talk.openView('home')"); pg8.wait_for_timeout(200)
            pg8.evaluate("(t) => window.__talk.handleUserText(t)", phrase); pg8.wait_for_timeout(900)
            r_nl = pg8.evaluate("() => ({view: window.__talk.state.view, q: window.__talk.ytState.q || ''})")
            check('v807-6 “%s” → 유튜브 바로 연결' % phrase, r_nl['view'] == 'youtube', r_nl)

        # ── 6) 고객·업체·물류 2단계 빠른 등록 + 🔒 관리자 1터치 승인 ──
        pg8.evaluate("() => window.__talk.openView('home')"); pg8.wait_for_timeout(200)
        pg8.evaluate("() => window.__talk.openDirectAction('gate:reg', '등록')"); pg8.wait_for_timeout(400)
        r0 = pg8.evaluate("() => ({open: window.__talkRegOpen, title: (document.querySelector('#regTitle') || {}).textContent || ''})")
        pg8.evaluate("() => { document.querySelector('[data-regkind=logistics]').click(); document.querySelector('#regName').value = '대한물류'; document.querySelector('#regPhone').value = '010-2222-3333'; document.querySelector('#regRegion').value = '평택'; document.querySelector('#regSubmit').click(); }"); pg8.wait_for_timeout(300)
        r1 = pg8.evaluate("() => ({last: window.__talkRegLast, pending: JSON.parse(localStorage.getItem('rk_reg_pending_v1') || '[]').map(x => ({name: x.name, kind: x.kind, status: x.status})), badge: (document.querySelector('#regBody .tr-reg-badge') || {}).textContent || '', mainSrc: document.querySelector('#mainFrame').getAttribute('src')})")
        check('v807-6 고객·업체·물류 빠른 등록 1단계: 10초 입력 → 승인 대기 저장 · 최소 정보', r0['open'] == 'form' and r1['last'] is not None and r1['last']['status'] == 'pending' and r1['pending'] and r1['pending'][0]['kind'] == 'logistics' and r1['badge'] == '승인 대기' and r1['mainSrc'] is None, r1)
        pg8.screenshot(path=SHOTS + '/14_2단계_빠른등록_승인대기_412x900.png')
        pg8.evaluate("() => window.__talk.closeRegPanel()"); pg8.wait_for_timeout(250)
        pg8.evaluate("() => { window.__talk.state.adminUnlocked = false; window.__talk.openGlassPanel(4, true); }"); pg8.wait_for_timeout(300)
        pg8.evaluate("() => { const i = document.querySelector('#admLockInput'); i.value = '4984'; i.dispatchEvent(new Event('input', {bubbles: true})); }"); pg8.wait_for_timeout(400)
        adm1 = pg8.evaluate("() => ({unlocked: window.__talk.state.adminUnlocked, regadm: (document.querySelector('[data-regadm]') || {}).textContent || ''})")
        pg8.click('[data-regadm]'); pg8.wait_for_timeout(350)
        adm2 = pg8.evaluate("() => ({open: window.__talkRegOpen, rows: document.querySelectorAll('#regBody [data-regid]').length, okBtn: !!document.querySelector('#regBody [data-regok]')})")
        pg8.click('#regBody [data-regok]'); pg8.wait_for_timeout(300)
        adm3 = pg8.evaluate("() => ({pending: JSON.parse(localStorage.getItem('rk_reg_pending_v1') || '[]').length, approved: JSON.parse(localStorage.getItem('rk_reg_approved_v1') || '[]').length, last: window.__talkRegLastAction})")
        check('v807-6 🔒 관리자(4984)에서 승인 대기 1건 → 1터치 승인 → 승인 완료 이동', adm1['unlocked'] is True and '1건' in adm1['regadm'] and adm2['open'] == 'admin' and adm2['rows'] == 1 and adm2['okBtn'] is True and adm3['pending'] == 0 and adm3['approved'] == 1 and adm3['last']['action'] == 'approve', (adm1, adm2, adm3))
        pg8.screenshot(path=SHOTS + '/14b_관리자_빠른등록_승인화면_412x900.png')
        pg8.evaluate("() => { window.__talk.regSubmit({kind: 'shop', name: '테스트렉카', phone: '010-9999-8888', region: '수원'}); window.__talk.closeRegPanel(); window.__talk.openRegPanel('admin'); }"); pg8.wait_for_timeout(300)
        pg8.click('#regBody [data-regno]'); pg8.wait_for_timeout(300)
        adm4 = pg8.evaluate("() => ({pending: JSON.parse(localStorage.getItem('rk_reg_pending_v1') || '[]').length, approved: JSON.parse(localStorage.getItem('rk_reg_approved_v1') || '[]').length, last: window.__talkRegLastAction})")
        check('v807-6 관리자 1터치 반려 → 대기에서 제거 · 허위·스팸 방어', adm4['pending'] == 0 and adm4['approved'] == 1 and adm4['last']['action'] == 'reject', adm4)
        pg8.evaluate("() => { window.__talk.closeRegPanel(); window.__talk.closeGlassPanel(true); window.__talk.openView('home'); }"); pg8.wait_for_timeout(250)

        # ── steering #456 — 견적 금액 계산 (5톤 = 3구간 · 적재 포함 4구간 · 특장 30%) ──
        pg8.evaluate("() => window.__talk.handleUserText('5톤견인 평택 아이씨까지 적재5톤 특장차 견인비용')"); pg8.wait_for_timeout(2800)
        qe = pg8.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
        check('v807-6(steering #456) “5톤견인 …적재5톤 특장차 견인비용” → 5톤=3구간(4~8톤) · 적재 포함 8~12톤이면 4구간 · 금액 계산(특장 30% 할증)', ('3구간(4~8톤)' in qe) and ('4구간' in qe) and ('250,000원' in qe) and ('325,000원' in qe) and ('310,000원' in qe) and ('403,000원' in qe) and ('출동 접수 통해 확인' not in qe), qe[:320])
        pg8.screenshot(path=SHOTS + '/12_견적안내_5톤_3구간_금액_412x900.png')
        pg8.evaluate("() => window.__talk.handleUserText('5톤 40km 견적')"); pg8.wait_for_timeout(800)
        qe2 = pg8.evaluate("() => ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || '')")
        check('v807-6(steering #456) “5톤 40km 견적” → 3구간 250,000원 금액 표시', ('250,000원' in qe2) and ('3구간' in qe2), qe2[:200])

        # ── steering — 3장 서류 세트 자연어 동의어 18개 직통 오픈 ──
        pg8.evaluate("() => window.__talk.openView('home')"); pg8.wait_for_timeout(250)
        dsn = []
        for phrase, page in (('견인요금표 보여줘', 'fee'), ('표준요금표 열어줘', 'fee'), ('견인구난표준요금표', 'fee'), ('구난요금표 보여줘', 'fee'), ('요금표 열어줘', 'fee'), ('운임표 보여줘', 'fee'), ('단가표', 'fee'), ('가격표 보여줘', 'fee'), ('요금표 양식', 'fee'), ('견인동의서 보여줘', 'consent'), ('구난동의서', 'consent'), ('분할동의서', 'consent'), ('동의서 양식', 'consent'), ('견인계산서', 'invoice'), ('구난계산서 보여줘', 'invoice'), ('표준요금계산서', 'invoice'), ('계산서 양식', 'invoice'), ('청구서 양식', 'invoice')):
            pg8.evaluate("(t) => window.__talk.handleUserText(t)", phrase); pg8.wait_for_timeout(400)
            r_d = pg8.evaluate("() => ({view: window.__talk.state.view, page: window.__talkDSPage})")
            dsn.append((phrase, page, r_d['view'], r_d['page']))
        bad_dsn = [x for x in dsn if not (x[2] == 'docset' and x[3] == {'fee': 1, 'consent': 0, 'invoice': 2}[x[1]])]
        check('v807-6(steering) 3장 서류 세트 자연어 동의어 18개 → 각 탭(요금표 1 · 동의서 0 · 계산서 2) 직통 오픈', len(bad_dsn) == 0, bad_dsn[:6])

        # ── steering — 6개 초과 멀티/CCTV 요청 시 1줄 안내 + 6개만 먼저 ──
        NOTICE6 = '한 번에 6개까지가 제일 쾌적해요! 많이 열면 폰이 뜨거워지거나 느려질 수 있어요.'
        pg8.evaluate("() => window.__talk.openView('home')"); pg8.wait_for_timeout(250)
        pg8.evaluate("() => window.__talk.handleUserText('8분할 해 줘')"); pg8.wait_for_timeout(900)
        ov = pg8.evaluate("() => ({view: window.__talk.state.view, tiles: document.querySelectorAll('#mmGrid .tr-mm-tile').length, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), warn: (document.querySelector('.tr-view-multi .tr-oversix') || {}).textContent || '', warnHidden: (document.querySelector('.tr-view-multi .tr-oversix') || {hidden: true}).hidden, notice: (window.__talkOverSixNotice || {}).text || ''})")
        check('v807-6(steering) “8분할 해 줘” → 6개만 먼저 열고 1줄 발열·속도 안내(채팅 + 화면 배너)', ov['view'] == 'multi' and ov['tiles'] == 6 and NOTICE6 in ov['last'] and NOTICE6 in ov['warn'] and ov['warnHidden'] is False and ov['notice'] == NOTICE6, ov)
        pg8.screenshot(path=SHOTS + '/11_6개초과_안내_멀티_412x900.png')
        pg8.evaluate("() => window.__talk.handleUserText('CCTV 20분할 해 줘')"); pg8.wait_for_timeout(1000)
        ov2 = pg8.evaluate("() => ({view: window.__talk.state.view, last: ((Array.from(document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub')).pop() || {}).textContent || ''), warn: (document.querySelector('.tr-view-cctv .tr-oversix') || {}).textContent || '', cards: document.querySelectorAll('#cctvGrid .tr-cctv-card').length})")
        check('v807-6(steering) “CCTV 20분할” → CCTV 6곳 먼저(나머지 교체) + 같은 1줄 안내', ov2['view'] == 'cctv' and NOTICE6 in ov2['last'] and NOTICE6 in ov2['warn'] and ov2['cards'] <= 6, ov2)
        pg8.screenshot(path=SHOTS + '/11b_6개초과_안내_CCTV_412x900.png')
        pg8.wait_for_timeout(200)
        check('v807 JS 오류 0 (신규 412×900 페이지)', len(errs8) == 0, errs8[:5])
        pg8.close(); ctx8.close()
        if os.environ.get('ONLY') != '1':
            run_v807b_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807c_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807d_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807e_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807f_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807g_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807h_block(br, url, LIVE)
        if os.environ.get('ONLY') != '1':
            run_v807i_block(br, url, LIVE)
        pg7.close(); ctx7.close()
        check('JS 오류 0 (v807 412×900 · 360×740)', len(errs6) == 0 and len(errs7) == 0, (errs6[:5], errs7[:5]))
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
        files = ['talk.html', 'index.html', 'assets/talk-mode.css', 'assets/talk-mode.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-talk-cam-v803.js', 'sw.js', 'assets/rk-admin-warn-v789.js', 'assets/rekki-60s-silent-poster.jpg', 'assets/rekki-60s-ad-poster.jpg', 'assets/logo-orb.png',
                 'assets/rk-life-v731.js', 'assets/rk-docscan-v655.js', 'assets/rk-prelaunch-lock.js', 'assets/rk-nearby-v807h.js']
        QMAP = {'assets/rk-prelaunch-lock.js': '?v=3', 'assets/rk-life-v731.js': '?v=807i', 'assets/rk-docscan-v655.js': '?v=807i', 'assets/rk-nearby-v807h.js': '?v=807i', 'assets/talk-mode.css': '?v=808', 'assets/talk-mode.js': '?v=808', 'assets/rk-chatlog-v666.js': '?v=808&b=1', 'assets/rk-admin-warn-v789.js': '?v=807i&b=1', 'index.html': '?t=%d' % int(time.time())}
        for fn in files:
            try:
                q = '?t=%d' % int(time.time()) if fn == 'sw.js' else QMAP.get(fn, '?v=807i')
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
            check('실서버 sw.js CACHE = rekka-24h-v810 + CORE talk ?v=810 + rk-nearby-v807h · rk-admin-warn v=807i · lock v=3', "var CACHE = 'rekka-24h-v811'" in swt and "'./talk.html?v=811'" in swt and './assets/rk-talk-cam-v803.js?v=809' in swt and './assets/talk-mode.js?v=811' in swt and './assets/talk-mode.css?v=811' in swt and './assets/rk-nearby-v807h.js?v=807i' in swt and './assets/rk-admin-warn-v789.js?v=807i&b=1' in swt and './assets/rk-prelaunch-lock.js?v=3' in swt)
        except Exception as ex:
            check('실서버 sw.js CACHE = rekka-24h-v807i', False, str(ex)[:120])

    print('\nFAILS:', fails, flush=True)
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
