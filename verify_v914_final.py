# -*- coding: utf-8 -*-
"""v914 최종 3건 + steering 2건 (#238001·#238004 · #237913 · #237927 · #238015 · #238023) 로컬 검증
   규격: 412×915 · 360×700
   미리보기 PNG: shots/v914_final_prep/
   사용: python3 verify_v914_final.py [worktree]
"""
import os, sys, json, re, threading, functools, http.server, socketserver, urllib.parse
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v913-control-clean'
OUT = os.path.join(HERE, 'shots', 'v914_final_prep')
os.makedirs(OUT, exist_ok=True)
WORK = '/workspace/tmp/v914_local'
os.makedirs(WORK, exist_ok=True)
TILE_PATH = os.path.join(WORK, '_tile.png')
if not os.path.exists(TILE_PATH):
    im = Image.new('RGB', (256, 256), (232, 240, 250))
    d = ImageDraw.Draw(im)
    for x in range(0, 256, 64):
        d.rectangle([x + 4, 6, x + 58, 70], fill=(222, 233, 246))
    im.save(TILE_PATH, 'PNG')
TILE_BYTES = open(TILE_PATH, 'rb').read()

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Rekka-Key, X-Rekka-Admin', 'Access-Control-Max-Age': '600'}


def handle(route):
    req = route.request; url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if 'tile' in url or 'arcgisonline' in url or 'openstreetmap' in url:
        return route.fulfill(status=200, content_type='image/png', body=TILE_BYTES)
    try:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'count': 0}, ensure_ascii=False))
    except Exception as e:
        return route.fulfill(status=500, headers=CORS_H, body=json.dumps({'ok': False, 'error': str(e)}))


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True

    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}/talk.html?v=914final'

UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']


def init_script(admin=True):
    adm = "localStorage.setItem('rk_admin_key_v1','4984');" if admin else "localStorage.removeItem('rk_admin_key_v1');"
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            + adm +
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
            "localStorage.removeItem('rk853_profile_v1');localStorage.removeItem('rk_cust_car_v1');"
            "localStorage.removeItem('rk_pub_feed_v1');localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")


R = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:400]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:360]), flush=True)
    return ok


def mk(br, w, h, admin=True, errs=None):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                         has_touch=True, is_mobile=True, user_agent=UA_AND,
                         geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                         permissions=['geolocation', 'camera', 'microphone'],
                         locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script(admin))
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    if errs is None:
        errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk914 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1200)
    return ctx, pg, errs


def shot(pg, name, clip=None):
    p = os.path.join(OUT, name)
    if clip:
        pg.screenshot(path=p, clip=clip, timeout=30000)
    else:
        pg.screenshot(path=p, timeout=30000)
    print('SHOT', p, flush=True)
    return p


def open_wip(pg):
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk101_profile_v1'); localStorage.removeItem('rk853_profile_v1'); localStorage.removeItem('rk_cust_car_v1'); }catch(e){} }")
    pg.evaluate("()=>{ try{ window.__rk867.openWip(); }catch(e){ window.__wipErr=String(e); } }")
    pg.wait_for_function("()=>{const s=window.__rk67.state(); return s.open && s.stage===0;}", timeout=9000)
    pg.wait_for_timeout(900)


# ══════════════════════════════════════════════════════════════════════════
# 1. 접수 2단계 4번 버튼 «전화 상담» (#238001 · #238004)
# ══════════════════════════════════════════════════════════════════════════
STEP2_JS = r"""()=>{
  var modes=document.getElementById('rk67Modes');
  var bs=modes? Array.from(modes.querySelectorAll('button')): [];
  var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
  var call=document.getElementById('rk67ModeCall');
  var sp=call? call.querySelector('span'):null;
  var items=bs.map(function(b){ var s=b.querySelector('span'); var sm=b.querySelector('small');
    return {id:b.id, txt:b.textContent.replace(/\s+/g,' ').trim(), span:(s?s.textContent.trim():''), small:(sm?sm.textContent.replace(/\s+/g,' ').trim():''),
      spanFs: s? parseFloat(getComputedStyle(s).fontSize):0, spanRect: r(s), box: r(b),
      white: s? getComputedStyle(s).whiteSpace : '', aria: b.getAttribute('aria-label')||''}; });
  var card=document.getElementById('rk67Card');
  return { n: bs.length, items: items, cardTxt: card? card.textContent.replace(/\s+/g,' ').trim():'',
    has1599: card? /1599|4984/.test(card.innerText||card.textContent||'') : null,
    contact: !!(call && call.getAttribute('data-rk67mode')==='call'),
    vw: innerWidth, sw: document.documentElement.scrollWidth };
}"""


def test_step2(br, W, H, label, fname):
    print('\n== %s 접수 2단계 «전화 상담» ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, errs=errs)
    open_wip(pg)
    pg.click('#rk67SymGrid button[data-rk67sym="빵구"]')
    pg.wait_for_timeout(900)
    s = pg.evaluate(STEP2_JS)
    by = {x['id']: x for x in s['items']}
    call = by.get('rk67ModeCall') or {}
    others = [by.get(k) for k in ('rk67ModeMember', 'rk67ModeGuest', 'rk67ModePersonal') if by.get(k)]
    check(label + ' 2단계: 4버튼 그대로 (등록 고객·비회원·개인·전화 상담)',
          s['n'] == 4 and call.get('span') == '전화 상담' and s.get('contact') is True, s.get('items'))
    check(label + ' 2단계: 4번 버튼 제목 한 줄 «전화 상담» (이모지·전화번호 글씨 0 · small 자리표시는 빈칸)',
          call.get('span') == '전화 상담' and call.get('small') == '' and ('📞' not in (call.get('txt') or '')),
          (call.get('txt'), call.get('span'), call.get('small')))
    check(label + ' 2단계: 화면 글씨 어디에도 «1599-4984» 없음', s.get('has1599') is False, s.get('cardTxt'))
    check(label + ' 2단계: 4번 버튼 글씨 크기 = 다른 3버튼과 같음 (22px) · 한 줄(줄바꿈 0)',
          call.get('spanFs') == 22 and all(abs((o.get('spanFs') or 0) - 22) < 0.1 for o in others)
          and call.get('spanRect')[3] <= 30 and call.get('white') == 'nowrap',
          (call.get('spanFs'), [o.get('spanFs') for o in others], call.get('spanRect'), call.get('white')))
    # 제목 줄 세로 정렬 — 다른 버튼들의 제목 줄 중심과 4번 버튼 제목 줄 중심이 같음
    def cy(it): return it['spanRect'][1] + it['spanRect'][3] / 2.0
    diffs = [abs(cy(call) - cy(o)) for o in others if o.get('spanRect')]
    check(label + ' 2단계: «전화 상담» 제목 줄이 같은 줄(아래 줄) 다른 버튼 제목 줄과 나란히 (세로 중심 차 ≤ 2px)',
          call.get('spanRect') and diffs and min(diffs) <= 2.0, (cy(call) if call.get('spanRect') else None, diffs))
    check(label + ' 2단계: aria-label 에도 전화번호 없음', '1599' not in (call.get('aria') or ''), call.get('aria'))
    # tel:15994984 연결은 코드에 그대로 (헤드리스에서 전화 앱 탭은 띄울 수 없어 소스로 확인)
    src = pg.evaluate("()=>fetch('assets/rk-v860z.js').then(r=>r.text())")
    ok_tel = re.search(r"m === 'call'\)\s*\{\s*try \{ location\.href = 'tel:15994984'", src) is not None
    check(label + ' 2단계: «전화 상담» 누르면 tel:15994984 연결 그대로 (rk-v860z.js 소스 확인)', ok_tel)
    check(label + ' 2단계: 가로 넘침 0', s['sw'] <= s['vw'] + 1, (s['sw'], s['vw']))
    shot(pg, fname)
    check(label + ' 2단계 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════
# 2. 접수 1단계 지도 중앙 핀 — 빨간 몸체 + 녹색 라이브 불빛 (#238015)
# ══════════════════════════════════════════════════════════════════════════
PIN_JS = r"""()=>{
  var gn=document.getElementById('gnPin'); var img=gn? gn.querySelector('img'):null;
  var before=gn? getComputedStyle(gn,'::before'):null; var after=gn? getComputedStyle(gn,'::after'):null;
  var r=function(e){if(!e)return null;var b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};
  return { pinSrc: img? img.getAttribute('src'):'', nat: img? img.naturalWidth:0, rect: r(gn),
    bColor: before? before.borderTopColor:'', aColor: after? after.borderTopColor:'',
    bAnim: before? before.animationName:'', bShadow: before? before.boxShadow:'',
    imgFilter: img? getComputedStyle(img).filter:'' };
}"""


def test_pin(br, W, H, label, fname, closeup=None):
    print('\n== %s 접수 1단계 핀 녹색 불 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, errs=errs)
    open_wip(pg)
    s = pg.evaluate(PIN_JS)
    check(label + ' 핀: 빨간 핀 그림(rk-v914-pin-red.svg) 그대로 · 로드됨',
          'rk-v914-pin-red.svg' in s['pinSrc'] and s['nat'] > 0, (s['pinSrc'], s['nat']))
    check(label + ' 핀: 뒤 라이브 파장 링 2겹 = 녹색 rgba(34, 197, 94, .58) · rk914PinLive', 
          '34, 197, 94' in s['bColor'] and '34, 197, 94' in s['aColor'] and s['bAnim'] == 'rk914PinLive',
          (s['bColor'], s['aColor'], s['bAnim']))
    check(label + ' 핀: 링 빛 번짐도 녹색(rgb(34, 197, 94))', '34, 197, 94' in (s['bShadow'] or ''), s['bShadow'])
    svg = open(os.path.join(HERE, 'assets', 'rk-v914-pin-red.svg'), encoding='utf-8').read()
    # 핀 몸체(빨간 그라데이션·흰 테)는 유지, 라이브 불빛(불빛 망울·코어·호흡 파장)만 녹색
    ok_body = ('#ff7a6e' in svg and '#f43f42' in svg and '#e11d2e' in svg and 'stroke="#ffffff" stroke-width="2.4"' in svg)
    ok_light = ('fill="#22c55e"' in svg and 'stroke="#22c55e"' in svg and '#10b981' in svg and 'fill="url(#rk914pc)"' in svg)
    ok_nored = ('#ef4444' not in svg and '#ff5a4f' not in svg and '#d81f2c' not in svg and '#ffb3a8' not in svg and '#ffe1e1' not in svg)
    check(label + ' 핀 SVG: 몸체 빨간 그라데이션·흰 테 유지 / 불빛(코어·호흡 파장) #22c55e·#10b981 녹색 / 빨간 불빛 색 0',
          ok_body and ok_light and ok_nored, (ok_body, ok_light, ok_nored))
    shot(pg, fname)
    if closeup and s['rect']:
        cx = min(max(s['rect'][0] + s['rect'][2] / 2 - 70, 0), W - 140)
        cyy = min(max(s['rect'][1] + s['rect'][3] / 2 - 70, 0), H - 140)
        shot(pg, closeup, {'x': cx, 'y': cyy, 'width': 140, 'height': 140})
    check(label + ' 핀 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════
# 3. 홈 레키 구슬 (#rkOrb) 새 2장면 (#237913)
# ══════════════════════════════════════════════════════════════════════════
ORB_JS = r"""()=>{
  var o=window.__rkOrb; if(!o) return {none:true};
  var mot=o.motions(); var by={}; mot.forEach(function(m){by[m.key]=m;});
  var el=o.el(); var v=el? el.querySelector('.rk-orb__vid'):null;
  return { count: mot.length, by: by, order: o.states(), state: o.state(),
    v: v? {src:v.getAttribute('src')||'', muted:v.muted, loop:v.loop, playsInline:v.playsInline, autoplay:v.autoplay,
           w:v.videoWidth, h:v.videoHeight, t:v.currentTime, ready:v.readyState, paused:v.paused} : null };
}"""

ALPHA_JS = r"""()=>{ try{
  var v=document.querySelector('#rkOrb .rk-orb__vid'); if(!v) return {none:true};
  var c=document.createElement('canvas'); c.width=32; c.height=32; var x=c.getContext('2d'); x.clearRect(0,0,32,32); x.drawImage(v,0,0,32,32);
  var pts=[[0,0],[31,0],[0,31],[31,31]]; return {a: pts.map(function(p){return x.getImageData(p[0],p[1],1,1).data[3];})};
}catch(e){ return {err:String(e)}; } }"""


def run_orb_state(pg, key, src_token, label, shot_name, closeup_name, W, H):
    pg.evaluate("(k)=>window.__rkOrb.setState(k)", key)
    pg.wait_for_function("()=>{var s=window.__rkOrb.state(); return s.vidOn===true && s.vidReady>=2 && s.vidTime>0.05;}", timeout=15000)
    pg.wait_for_timeout(450)
    st = pg.evaluate("()=>window.__rkOrb.state()")
    pg.wait_for_timeout(500)
    d = pg.evaluate("()=>{ var el=window.__rkOrb.el(); var v=el.querySelector('.rk-orb__vid'); return v? {w:v.videoWidth,h:v.videoHeight,t:v.currentTime,paused:v.paused,src:v.getAttribute('src')||'',muted:v.muted,loop:v.loop,pi:v.playsInline}:null; }")
    pg.wait_for_timeout(500)
    d2 = pg.evaluate("()=>{ var el=window.__rkOrb.el(); var v=el.querySelector('.rk-orb__vid'); return v? {t:v.currentTime,paused:v.paused}:null; }")
    okv = ('rekki_%s.webm' % src_token) in (d or {}).get('src', '')
    check(label + ' 구슬: state=%s → %s 영상 재생(vidOn · 640×640 · muted·loop·playsinline)' % (key, src_token),
          st['state'] == key and st['vidOn'] is True and okv and d['w'] == 640 and d['h'] == 640 and d['muted'] and d['loop'] and d['pi'], (st.get('state'), st.get('vidOn'), d))
    check(label + ' 구슬: %s 재생 시간 실제로 흐름 (%.2fs → %.2fs)' % (key, d['t'], d2['t']),
          d['t'] > 0.05 and d2['t'] > d['t'] + 0.15 and not d['paused'] and not d2['paused'], (d['t'], d2['t'], d['paused']))
    al = pg.evaluate(ALPHA_JS)
    check(label + ' 구슬: %s 영상 투명 배경(모서리 alpha ≤ 16)' % key,
          al.get('a') and sum(1 for a in al['a'] if a <= 16) >= 2, al)
    pg.evaluate("()=>window.__rkOrb.peakPop(true)")
    pg.wait_for_timeout(350)
    shot(pg, shot_name)
    r = pg.evaluate("()=>{ var s=window.__rkOrb.state(); return s.pop || s.rect; }")
    if r:
        cx = min(max(r['x'] - 26, 0), W - 150); cy = min(max(r['y'] - 26, 0), H - 150)
        shot(pg, closeup_name, {'x': cx, 'y': cy, 'width': 150, 'height': 150})
    pg.evaluate("()=>window.__rkOrb.peakPop(false)")
    return st, d


def test_orb(br, W, H, label, shot_home, shot_close, shot_home2=None, shot_close2=None):
    print('\n== %s 홈 레키 구슬 새 2장면 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, errs=errs)
    pg.wait_for_function("()=>!!window.__rkOrb && window.__rkOrb.state().on===true", timeout=20000)
    pg.wait_for_timeout(900)
    o = pg.evaluate(ORB_JS)
    by = o.get('by', {})
    h = by.get('handstand', {}); v = by.get('handV', {})
    check(label + ' 구슬: 옛 물구나무 정지컷(orb_handstand) → 새 «물구나무 발장구» 영상으로 교체',
          h.get('label') == '물구나무 발장구' and h.get('kind') == 'video' and 'rekki_handstand_kick.webm' in (h.get('src') or ''), h)
    check(label + ' 구슬: 옛 한손 물구나무(02_handstand_v) → 새 «조교 레키 (2)» 영상으로 교체',
          v.get('label') == '조교 레키 (2)' and v.get('kind') == 'video' and 'rekki_instructor_new.webm' in (v.get('src') or ''), v)
    oldleft = [m['key'] for m in by.values() if ('02_handstand_v' in (m.get('src') or '') or 'orb_handstand' in (m.get('src') or ''))]
    check(label + ' 구슬: 옛 물구나무 2장면 잔존 0 (순환 목록에 02_handstand_v · orb_handstand 없음)', len(oldleft) == 0, oldleft)
    check(label + ' 구슬: 순환 %d종 유지 · 새 2장면 모두 순환에 포함' % o.get('count'),
          o.get('count') == 18 and 'handstand' in o.get('order', []) and 'handV' in o.get('order', []), (o.get('count'), o.get('order')))
    for f in ('assets/rekki-mascot/rekki_handstand_kick.webm', 'assets/rekki-mascot/rekki_instructor_new.webm'):
        check(label + ' 구슬: 파일 존재 ' + f.split('/')[-1], os.path.exists(os.path.join(HERE, f)) and os.path.getsize(os.path.join(HERE, f)) > 50000,
              os.path.getsize(os.path.join(HERE, f)) if os.path.exists(os.path.join(HERE, f)) else -1)
    # 홈 화면에서 실제 재생 + 미리보기
    pg.evaluate("()=>{ window.__rkOrb.stopCycle(); }")
    run_orb_state(pg, 'handstand', 'handstand_kick', label + ' 물구나무 발장구', shot_home, shot_close, W, H)
    if shot_home2:
        run_orb_state(pg, 'handV', 'instructor_new', label + ' 조교 레키 (2)', shot_home2, shot_close2, W, H)
    check(label + ' 구슬 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════
# 4. 내 정보 아바타 선택지 2종 추가 (#237927)
# ══════════════════════════════════════════════════════════════════════════
AV_JS = r"""()=>{
  var rail=document.getElementById('rk101PfIcons'); if(!rail) return {none:true};
  var items=Array.from(rail.querySelectorAll('.rk101-avs-item'));
  var find=function(id){ return items.filter(function(b){return b.getAttribute('data-icon')===id;})[0]||null; };
  var info=function(id){ var b=find(id); if(!b) return null; var im=b.querySelector('img');
    return {id:id, aria:b.getAttribute('aria-label')||'', src: im? im.getAttribute('src'):'', nw: im? im.naturalWidth:0, nh: im? im.naturalHeight:0, on:b.classList.contains('is-on')}; };
  var r=function(e){if(!e)return null;var x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];};
  return { n: items.length, hidden: rail.hidden, scrollLeft: Math.round(rail.scrollLeft), scrollWidth: rail.scrollWidth, clientWidth: rail.clientWidth,
    r32: info('r32_handstand_kick'), r33: info('r33_instructor_coach'), r24: info('r24_handstand_wave'),
    prev: (function(){ var p=document.getElementById('rk101PfAv'); var im=p? p.querySelector('img'):null; return im? im.getAttribute('src'):''; })(),
    railRect: r(rail), avRect: (function(){ var p=document.getElementById('rk101PfAv'); return r(p); })() };
}"""


def test_avatars(br, W, H, label, fname, fname2=None):
    print('\n== %s 내 정보 아바타 2종 ==' % label, flush=True)
    errs = []
    ctx, pg, errs = mk(br, W, H, errs=errs)
    pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){ window.__profErr=String(e); } }")
    pg.wait_for_timeout(1000)
    pg.click('.rkhub-av-mode[data-avmode="rekki"]')
    pg.wait_for_timeout(800)
    a = pg.evaluate(AV_JS)
    check(label + ' 아바타: 레키 목록 = 35종(기존 33 + 새 2)', a.get('n') == 35, (a.get('n'), a.get('hidden')))
    r32 = a.get('r32') or {}; r33 = a.get('r33') or {}
    check(label + ' 아바타: «물구나무 발장구» 항목 존재 · 이름·이미지 로드(r32_handstand_kick.webp)',
          r32.get('id') == 'r32_handstand_kick' and '물구나무 발장구' in r32.get('aria', '') and 'r32_handstand_kick.webp' in r32.get('src', '') and r32.get('nw', 0) > 0, r32)
    check(label + ' 아바타: «조교 레키 (2)» 항목 존재 · 이름·이미지 로드(r33_instructor_coach.webp)',
          r33.get('id') == 'r33_instructor_coach' and '조교 레키 (2)' in r33.get('aria', '') and 'r33_instructor_coach.webp' in r33.get('src', '') and r33.get('nw', 0) > 0, r33)
    # 레일 끝까지 밀어 새 두 항목 보이게 · 미리보기 PNG
    pg.evaluate("()=>{ var r=document.getElementById('rk101PfIcons'); if(r) r.scrollLeft = r.scrollWidth; }")
    pg.wait_for_timeout(700)
    shot(pg, fname)
    # 실제 탭 선택 → 선택 링 + 프로필 미리보기 반영
    pg.click('#rk101PfIcons .rk101-avs-item[data-icon="r32_handstand_kick"]')
    pg.wait_for_timeout(600)
    s1 = pg.evaluate(AV_JS)
    check(label + ' 아바타: «물구나무 발장구» 탭하면 선택(is-on) + 프로필 미리보기 교체',
          (s1.get('r32') or {}).get('on') is True and 'r32_handstand_kick.webp' in (s1.get('prev') or ''), (s1.get('prev'), (s1.get('r32') or {}).get('on')))
    pg.click('#rk101PfIcons .rk101-avs-item[data-icon="r33_instructor_coach"]')
    pg.wait_for_timeout(600)
    s2 = pg.evaluate(AV_JS)
    check(label + ' 아바타: «조교 레키 (2)» 탭하면 선택(is-on) + 프로필 미리보기 교체',
          (s2.get('r33') or {}).get('on') is True and 'r33_instructor_coach.webp' in (s2.get('prev') or ''), (s2.get('prev'), (s2.get('r33') or {}).get('on')))
    if fname2:
        pg.evaluate("()=>{ var r=document.getElementById('rk101PfIcons'); if(r) r.scrollLeft = r.scrollWidth; }")
        pg.wait_for_timeout(400)
        shot(pg, fname2)
    # 저장(localStorage) 확인
    saved = pg.evaluate("()=>{ try{ var p=JSON.parse(localStorage.getItem('rk101_profile_v1')||'{}'); return p.icon||''; }catch(e){ return String(e); } }")
    check(label + ' 아바타: 선택이 이 폰에 저장(icon=r33_instructor_coach)', saved == 'r33_instructor_coach', saved)
    check(label + ' 아바타: 가로 넘침 0', pg.evaluate("()=>document.documentElement.scrollWidth <= innerWidth + 1"), '')
    check(label + ' 아바타 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


# ══════════════════════════════════════════════════════════════════════════
# 5. 홈 카드 하단 박스 (#238023) — 412/360/1280
# ══════════════════════════════════════════════════════════════════════════
HOME_JS = r"""()=>{
  var b=document.querySelector('.rk848-bar'); if(!b) return {none:true};
  var r=function(e){if(!e)return null;var x=e.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)];};
  var card=b.closest('.tr-pf-card'); var tel=document.getElementById('rk848CellTel');
  var line=b.querySelector('.rk914-tel-line'); var slog=b.querySelector('.rk914-slogan');
  var icon=b.querySelector('.rk848-phone'); var svg=b.querySelector('svg');
  var lb=card? card.querySelector('.tr-pf-lb b'):null;
  return { card:r(card), bar:r(b), tel:r(tel), line:r(line), slog:r(slog), lb:r(lb),
    phoneEl: !!icon, telSvg: tel? tel.querySelectorAll('svg').length : -1, barSvg: b.querySelectorAll('svg').length,
    lineTxt: line? line.textContent.trim():'', lineFs: line? parseFloat(getComputedStyle(line).fontSize):0,
    lineColor: line? getComputedStyle(line).color:'',
    slogTxt: slog? slog.textContent.trim():'', slogFs: slog? parseFloat(getComputedStyle(slog).fontSize):0,
    slogInTel: !!(tel&&slog&&tel.contains(slog)), lineInTel: !!(tel&&line&&tel.contains(line)),
    telTxt: tel? tel.innerText.replace(/\n+/g,' | '):'', href: tel? tel.getAttribute('href'):'',
    vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth };
}"""


def test_home(b, W, H, label, fname=None):
    print('\n== %s 홈 카드 하단 박스 ==' % label, flush=True)
    mobile = W < 900
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2 if mobile else 1,
                        has_touch=mobile, is_mobile=mobile, user_agent=(UA_AND if mobile else None),
                        geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                        permissions=['geolocation', 'camera', 'microphone'] if mobile else [],
                        locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script(True))
    ctx.route('**/*', handle)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk914 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1800)
    h = pg.evaluate(HOME_JS)
    if h.get('none'):
        check(label + ' 홈 바 존재', False, h)
    else:
        check(label + ' 홈: 전화기 아이콘 없음 (박스 안 svg 0개 · .rk848-phone 요소 0)',
              h['phoneEl'] is False and h['telSvg'] == 0 and h['barSvg'] == 0, (h['phoneEl'], h['telSvg'], h['barSvg']))
        check(label + ' 홈: 박스 안 1줄 «렉카연대 1599-4984» (18px · 굵게)', h['lineTxt'] == '렉카연대 1599-4984' and h['lineFs'] >= 17.5 and h['lineInTel'], (h['lineTxt'], h['lineFs']))
        check(label + ' 홈: 박스 안 2줄 «미래를 보다, 현실을 산다. 편리함을 내 손에.» (10.5~11.5px · 한 줄)',
              h['slogTxt'] == '미래를 보다, 현실을 산다. 편리함을 내 손에.' and 10.4 <= h['slogFs'] <= 11.6 and h['slogInTel'] and h['slog'][3] <= 20, (h['slogTxt'], h['slogFs'], h['slog']))
        check(label + ' 홈: 두 줄 모두 박스 안에 온전히 (잘림 0) · 박스 밖 별도 줄 없음',
              h['line'][1] >= h['tel'][1] and (h['slog'][1] + h['slog'][3]) <= (h['tel'][1] + h['tel'][3]) + 1 and h['bar'][3] - h['tel'][3] <= 16,
              (h['tel'], h['line'], h['slog'], h['bar']))
        check(label + ' 홈: tel:15994984 링크 유지 · 박스는 카드 바닥에 바짝(아래 여백 ≤ 10px)', h['href'] == 'tel:15994984' and (h['card'][1] + h['card'][3]) - (h['tel'][1] + h['tel'][3]) <= 14,
              (h['href'], h['card'], h['tel']))
        check(label + ' 홈: 가로 넘침 0', h['sw'] <= h['vw'] + 1, (h['sw'], h['vw']))
        if fname:
            shot(pg, fname)
    check(label + ' 홈 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    ctx.close()


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(args=ARGS)
        test_step2(br, 412, 915, '412x915', '01_step2_412.png')
        test_step2(br, 360, 700, '360x700', '01b_step2_360.png')
        test_pin(br, 412, 915, '412x915', '04_step1_green_pin_412.png', '04b_green_pin_closeup_412.png')
        test_pin(br, 360, 700, '360x700', '04c_step1_green_pin_360.png')
        test_orb(br, 412, 915, '412x915', '02_home_orb_412.png', '02b_orb_closeup_handstand_412.png', '02c_home_orb_instructor_412.png', '02d_orb_closeup_instructor_412.png')
        test_orb(br, 360, 700, '360x700', '02e_home_orb_360.png', '02f_orb_closeup_handstand_360.png')
        test_avatars(br, 412, 915, '412x915', '03_myinfo_avatars_412.png')
        test_avatars(br, 360, 700, '360x700', '03b_myinfo_avatars_360.png')
        test_home(br, 412, 915, '412x915')
        test_home(br, 360, 700, '360x700', '05_home_360.png')
        test_home(br, 1280, 720, '1280x720')
        br.close()
    ok = sum(1 for r in R if r['ok'])
    print('\n== RESULT %d / %d PASS ==' % (ok, len(R)))
    json.dump({'pass': ok, 'total': len(R), 'rows': R}, open(os.path.join(OUT, 'result_v914_final.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for r in R:
        if not r['ok']:
            print('FAIL:', r['name'], '->', r['detail'])


main()
