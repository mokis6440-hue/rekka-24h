# -*- coding: utf-8 -*-
"""v906 (100·102번) — #rkOrb 구슬 레키 통합 6규격 실검증 + 캡처 저장
사용: python3 verify_v906_orb100.py            → 6규격 전체 검증 + 캡처
      python3 verify_v906_orb100.py 412x915    → 한 규격만
산출: /workspace/shots/v906_orb100_102/*.png + verify_result_v906.json
검증 항목:
  ① 홈 기본 도크 (중복 0 · 옛 왼쪽 알약 0 · 글씨 겹침 0 · 100%)
  ② 홈 드래그 → 빈 도크 «렉카연대 레키와 함께» 표시 & 복귀 시 숨김 · 홈 카드 점프/쓸어넘김 따라붙기/대기 복귀
  ③ 구 올스타 15종 → #rkOrb 모션 누락 0 (목록 대조) · 순환 18종 전부 적용
  ④ 1:1 채팅방 — 옛 파란 트럭 0 · 상단 도크 안착(100%) · 새 답변 시 말풍선 아래/옆 빈 공간 이동(글씨 가림 0) · 글씨 자동 회피
  ⑤ 레키톡톡방 도크 안착(85%) · 새 메시지 시 가장자리 밀착
  ⑥ 드래그 반응(윙크+wiggle+말풍선) · 크기(홈/채팅/음성 100%, 톡방·화면 띄운 상태 85%, 드래그·답변 시 확대)
  + 1:1 음성 대화방 — 중복 0 · 가운데 무대 도크에 #rkOrb 하나만(100%)
  + pageerror 0 · console.error 0 · 가로 넘침 0
"""
import os, sys, json, time, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v906-orb100'
OUT = '/workspace/shots/v906_orb100_102'
SPECS = {'412x915': (412, 915), '412x790': (412, 790), '360x800': (360, 800), '360x700': (360, 700), '1280x720': (1280, 720), '1920x1080': (1920, 1080)}
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']
INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "if(!sessionStorage.getItem('rk906_seed')){sessionStorage.setItem('rk906_seed','1');localStorage.removeItem('rk906_orb_v1');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk846_theme_v1');"
        "localStorage.removeItem('rk815t_receipt_v1');localStorage.removeItem('rk872_nav_app_v1');"
        "localStorage.removeItem('rk101_profile_v1');}}catch(e){}")
REPLY = '네 확인했어요. 곧 출장 기사님을 보내드릴게요. 안전한 곳에 계세요.'
# 구 v905 rk-v905-allstar.js ITEMS 15종 (git 7ac9ab6 원문 그대로)
OLD15 = [
    {'id': 'transform', 'label': '로봇→렉카트럭 변신', 'src': 'assets/rekki-mascot/rekki_transform.webm'},
    {'id': 'handstand', 'label': '한손 물구나무+손가락 V', 'src': 'assets/rekki-mascot/02_handstand_v.webm'},
    {'id': 'cap', 'label': '렉카연대 로고 모자', 'src': 'assets/rekki-mascot/rekki_cap_official.webp'},
    {'id': 'crane', 'label': '크레인 번쩍', 'src': 'assets/rekki-mascot/rekki_crane_lift.webp'},
    {'id': 'wrench', 'label': '스패너 정비 영웅', 'src': 'assets/rekki-mascot/rekki_wrench_hero.webp'},
    {'id': 'blush', 'label': '분홍 볼 손하트', 'src': 'assets/rekki-mascot/rekki_blush_heart.webp'},
    {'id': 'winkheart', 'label': '하트 눈 윙크', 'src': 'assets/rekki-mascot/rekki_wink_heart_eyes.webp'},
    {'id': 'wave', 'label': '공식 인사', 'src': 'assets/rekki-mascot/01_wave_greet.webm'},
    {'id': 'wink', 'label': '윙크', 'src': 'assets/rekki-mascot/10_wink.webm'},
    {'id': 'cheer', 'label': '응원', 'src': 'assets/rekki-mascot/04_cheer_beacon.webm'},
    {'id': 'run', 'label': '출동 달리기', 'src': 'assets/rekki-mascot/02_run_dispatch.webm'},
    {'id': 'sunglasses', 'label': '선글라스', 'src': 'assets/rekki-mascot/rekki_sunglasses.webp'},
    {'id': 'rockstar', 'label': '락스타', 'src': 'assets/rekki-mascot/rockstar.webp'},
    {'id': 'lounging', 'label': '누워 쉬기', 'src': 'assets/rekki-mascot/rekki_lounging.webp'},
    {'id': 'thinking', 'label': '생각 중', 'src': 'assets/rekki-mascot/rekki_thinking.webp'},
]
OVERLAP_JS = """()=>{var s=window.__rkOrb.state(); var r=s.rect; var out=[];
  var sels='#bubbles .tr-bub, #bubbles .rk71-time, #bubbles .rk71-date, .rk71-head .rk71-id-tx > *, .rk71-head .rk71-back, .rk71-head .rk71-hbtn, #inputBar, .rk71-deck > *, .rk71-tray.is-on, .rk71-pluspop.is-on, .rk71-expand.is-on, .rk900-bub, .rk900-mname, .rk900-mtime, .rk900-rhd-name, .rk900-rhd-sub, .rk900-rhd .rk900-callbtn, .rk900-rhd .rk900-icb, .rk900-comp, .rk900-notice, .rk900-rail, .rk900-dc, .rk900-mini, .rk900-minipill';
  function clipRect(e){var rc=e.getBoundingClientRect(); var x0=rc.left,y0=rc.top,x1=rc.right,y1=rc.bottom; var p=e.parentElement;
    while(p && p!==document.body && p!==document.documentElement){var cs=getComputedStyle(p); if(/(hidden|scroll|auto|clip)/.test(cs.overflowX+cs.overflowY)){var pr=p.getBoundingClientRect(); x0=Math.max(x0,pr.left); y0=Math.max(y0,pr.top); x1=Math.min(x1,pr.right); y1=Math.min(y1,pr.bottom);} p=p.parentElement;}
    return {left:x0,top:y0,right:x1,bottom:y1,width:x1-x0,height:y1-y0};}
  var sp=window.__rkOrb.state(); var vw=sp.view;
  document.querySelectorAll(sels).forEach(function(e){var b=clipRect(e); if(b.width<2||b.height<2) return; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<0.02) return;
    if (vw==='tm' && e.closest && e.closest('#talkRoot, #appPane, #chatPane') && !e.closest('#rk900Root')) return;
    var ox=Math.min(r.x+r.w,b.right)-Math.max(r.x,b.left); var oy=Math.min(r.y+r.h,b.bottom)-Math.max(r.y,b.top);
    if(ox>0.5&&oy>0.5) out.push({cls:(e.className||e.tagName||'').toString().slice(0,36), ox:Math.round(ox), oy:Math.round(oy), rect:[b.left,b.top,b.width,b.height].map(Math.round)});});
  return out;}"""
HOME_OVERLAP_JS = """()=>{var s=window.__rkOrb.state(); var r=s.rect; var out=[];
  var sels='.rk103-talk-lb, .rk103-talk-sub, .rk103-talk-ico, .rk103-row .rk103-btn, .tr-pf-card.is-c .tr-pf-lb b, .tr-pf-card.is-c .rk848-bar, .rk103-badge .rk-orb-docktx';
  document.querySelectorAll(sels).forEach(function(e){var b=e.getBoundingClientRect(); if(b.width<2||b.height<2) return; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<0.02) return;
    var ox=Math.min(r.x+r.w,b.right)-Math.max(r.x,b.left); var oy=Math.min(r.y+r.h,b.bottom)-Math.max(r.y,b.top);
    if(ox>0.5&&oy>0.5) out.push({cls:(e.className||e.tagName||'').toString().slice(0,36), ox:Math.round(ox), oy:Math.round(oy)});});
  return out;}"""
OVERFLOW_JS = "()=>({sw:document.documentElement.scrollWidth, iw:window.innerWidth, bsw:document.body?document.body.scrollWidth:0})"
SWIPE = """(dx)=>{var d=document.getElementById('pfDeck'); var r=d.getBoundingClientRect(); var x=r.x+r.width/2, y=r.y+r.height*0.45;
  var o={bubbles:true, pointerId:11, pointerType:'touch', isPrimary:true};
  d.dispatchEvent(new PointerEvent('pointerdown', Object.assign({clientX:x, clientY:y, button:0}, o)));
  for(var i=1;i<=8;i++) d.dispatchEvent(new PointerEvent('pointermove', Object.assign({clientX:x+dx*i/8, clientY:y}, o)));
  window.dispatchEvent(new PointerEvent('pointerup', Object.assign({clientX:x+dx, clientY:y, button:0}, o)));}"""

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass

def card_spot_js():
    return """()=>{var c=document.querySelector('#pfDeck .tr-pf-card.is-c'); if(!c) return null; var r=c.getBoundingClientRect(); var tb=c.querySelector('.tr-pf-lb b'); var cy = tb? (function(){var t=tb.getBoundingClientRect(); return t.top+t.height/2;})() : (r.top+r.height*0.78); return {x:r.left+r.width*0.92, y:cy, key:c.getAttribute('data-pf'), w:r.width, h:r.height, l:r.left, t:r.top, title: tb?tb.textContent:''};}"""

class V:
    def __init__(self): self.rows=[]; self.per_spec={}
    def check(self, spec, name, ok, detail=''):
        self.rows.append({'spec':spec,'name':name,'ok':bool(ok),'detail':str(detail)[:300]})
        if not ok: print('  FAIL', spec, name, '→', str(detail)[:300], flush=True)
        return ok
    def summary(self):
        ok=sum(1 for r in self.rows if r['ok']); tot=len(self.rows)
        return ok, tot

def wait(pg, js, timeout=10.0, poll=0.12):
    t0=time.time()
    while time.time()-t0 < timeout:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(int(poll*1000))
    return False

def drag(pg, x0, y0, x1, y1, steps=14, hold=0, shot_mid=None, mid_eval=None):
    pg.mouse.move(x0, y0); pg.mouse.down()
    for i in range(1, steps+1):
        pg.mouse.move(x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps); pg.wait_for_timeout(16)
    mid = None
    if mid_eval:
        pg.wait_for_timeout(60); mid = pg.evaluate(mid_eval)
    if shot_mid:
        pg.screenshot(path=shot_mid)
    if hold: pg.wait_for_timeout(hold)
    pg.mouse.up()
    return mid

def mk_page(br, VW, VH, errs):
    IS_PHONE = VW < 900
    ctx = br.new_context(viewport={'width':VW,'height':VH}, device_scale_factor=2 if IS_PHONE else 1, has_touch=IS_PHONE, is_mobile=IS_PHONE,
        user_agent=(UA_AND if IS_PHONE else None), geolocation={'latitude':37.3868,'longitude':126.8636},
        permissions=['geolocation','camera','microphone'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT)
    def f200(body='{}'):
        return lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=body)
    ctx.route('**cloudflareinsights.com/**', lambda r: r.fulfill(status=200, content_type='text/plain', body=''))
    ctx.route('**rekka-ai-proxy.mokis6440.workers.dev/**', f200(json.dumps({'ok':True,'reply':REPLY}, ensure_ascii=False)))
    ctx.route('**/api/geo/where**', f200(json.dumps({'ok':True,'name':'목감동','gu':'시흥시','city':'시흥시'}, ensure_ascii=False)))
    ctx.route('**/api/**', f200('{"ok":true,"items":[]}'))
    ctx.route('**tile.openstreetmap.org/**', lambda r: r.abort())
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:300]))
    pg.on('console', lambda m: errs.append('CONSOLE '+str(m.text)[:200]) if m.type=='error' else None)
    return ctx, pg

BASE_URL = None
def run_spec(spec, br, VV, do_shots=True):
    VW, VH = SPECS[spec]
    D = 84 if VW >= 900 else 72
    IS_PHONE = VW < 900
    errs = []
    ctx, pg = mk_page(br, VW, VH, errs)
    def S(): return pg.evaluate("()=>window.__rkOrb.state()")
    def shot(name):
        if do_shots: pg.screenshot(path=os.path.join(OUT, name % spec))
    # ═══ A. HOME ═══════════════════════════════════════════════════
    pg.goto(BASE_URL, wait_until='load', timeout=60000)
    wait(pg, "()=>window.__rkOrb && window.__rkOrb.state().view==='home'", 20)
    pg.wait_for_timeout(1400)
    s = S()
    VV.check(spec, '① 홈: view=home · 기본 도크 안착', s['view']=='home' and s['atDock'] and s['mode']=='dock', (s['view'], s['mode'], s['atDock']))
    VV.check(spec, '① 홈: 크기 100%% (%dpx)' % D, s['k']==1 and s['size']=='100' and abs(s['ring']-D)<=1, (s['k'], s['ring']))
    dc = pg.evaluate("""()=>{var b=document.getElementById('rk103Badge'); var r=b.getBoundingClientRect(); return {cx:r.x+r.width/2, cy:r.y+r.height/2, w:r.width, imgs:b.querySelectorAll('img,video').length, kids:b.children.length};}""")
    VV.check(spec, '① 홈: 구슬 중심 = 원형 도크 중심', abs(s['x']-dc['cx'])<=1.5 and abs(s['y']-dc['cy'])<=1.5, (s['x'], s['y'], dc['cx'], dc['cy']))
    VV.check(spec, '① 홈: 옛 올스타/정지 레키 0 (배지 안 img·video 0)', dc['imgs']==0, dc)
    dup = pg.evaluate("""()=>{var out=[]; document.querySelectorAll('#talkRoot img, #talkRoot video').forEach(function(e){var r=e.getBoundingClientRect(); if(r.width<10||r.height<10) return; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<0.05) return; var c=e.className||''; if(/rk103-badge|rk905-as|rk893|rk102-badge/.test(c) || (e.closest && e.closest('#rk103Badge'))) out.push(c);}); return out;}""")
    VV.check(spec, '① 홈: 배너 안 중복 레키 미디어 0', len(dup)==0, dup)
    pill = pg.evaluate("""()=>({with:document.querySelectorAll('.rk905-with').length, txHas:(document.querySelector('.rk103-talk-tx')? document.querySelector('.rk103-talk-tx').innerText:'').indexOf('함께')>=0, dockTxtAll:Array.from(document.querySelectorAll('#rk103Badge .rk-orb-docktx')).length})""")
    VV.check(spec, '① 홈: 옛 왼쪽 «렉카연대 레키와 함께» 알약 0', pill['with']==0 and not pill['txHas'], pill)
    VV.check(spec, '① 홈: 도크 글씨 (도크 안착 중) 숨김', (not s['dockTx'] or not s['dockTx']['vis']), s['dockTx'])
    ov = pg.evaluate(HOME_OVERLAP_JS)
    VV.check(spec, '① 홈: 글씨·버튼·카드 제목 겹침 0', len(ov)==0, ov)
    o = pg.evaluate(OVERFLOW_JS); VV.check(spec, '가로 넘침 0 (홈)', o['sw']<=o['iw']+1, o)
    shot('01_home_dock_%s.png')
    # ── ② 드래그 → 빈 도크 글씨 → 복귀
    tx = VW*0.22; ty = VH*0.33
    drag(pg, s['x'], s['y'], tx, ty)
    pg.wait_for_timeout(700)
    s2 = S()
    VV.check(spec, '② 홈 드래그: 도크 밖 자유 이동', (not s2['atDock']) and s2['mode']=='user' and abs(s2['x']-tx)<4 and abs(s2['y']-ty)<4, (s2['mode'], s2['x'], s2['y'], s2['away']))
    dt = pg.evaluate("""()=>{var t=document.getElementById('rk906DockTx'); if(!t) return null; var cs=getComputedStyle(t); var r=t.getBoundingClientRect(); return {disp:cs.display, txt:(t.innerText||'').replace(/\\s+/g,' ').trim(), w:r.width, h:r.height, vis: r.width>4&&r.height>4};}""")
    VV.check(spec, '② 빈 도크에 «렉카연대 레키와 함께» 표시', bool(dt and dt['txt']=='렉카연대 레키와 함께' and dt['vis'] and dt['disp']!='none'), dt)
    VV.check(spec, '② 도크 글씨가 도크 원 안에 있음', bool(dt and dt['w']<=dc['w'] and dt['h']<=dc['w']), (dt, dc['w']))
    shot('02_home_away_%s.png')
    # 복귀 (도크로 다시 끌기)
    drag(pg, s2['x'], s2['y'], dc['cx'], dc['cy'])
    pg.wait_for_timeout(700)
    s3 = S()
    dt2 = pg.evaluate("""()=>{var t=document.getElementById('rk906DockTx'); var cs=getComputedStyle(t); var r=t.getBoundingClientRect(); return {disp:cs.display, w:r.width, h:r.height, vis:r.width>4&&r.height>4};}""")
    VV.check(spec, '② 복귀: 도크 안착 + 글씨 즉시 숨김', s3['atDock'] and s3['mode']=='dock' and not dt2['vis'], (s3['mode'], s3['atDock'], dt2))
    shot('02_home_return_%s.png')
    # 도크 탭 복귀도 확인 (다시 밖으로 끌고 도크 탭)
    drag(pg, s3['x'], s3['y'], VW*0.24, VH*0.40); pg.wait_for_timeout(500)
    pg.evaluate("""()=>{var b=document.getElementById('rk103Badge'); var r=b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));}""")
    pg.wait_for_timeout(700)
    s4 = S()
    VV.check(spec, '② 빈 도크 탭 → 도크 복귀', s4['atDock'] and s4['mode']=='dock', (s4['mode'], s4['atDock']))
    # ── 홈 카드 점프 (①→다음 카드) · 쓸어넘김 따라붙기 · 대기 복귀
    pg.evaluate(SWIPE, -90); pg.wait_for_timeout(1100)
    s5 = S(); cs = pg.evaluate(card_spot_js())
    VV.check(spec, '② 홈 카드 선택 → 카드 오른쪽 자리로 자동 이동', s5['mode']=='card' and cs and abs(s5['x']-cs['x'])<=8 and abs(s5['y']-cs['y'])<=8, (s5['mode'], s5['x'], s5['y'], cs))
    VV.check(spec, '② 카드 이동 중 빈 도크 글씨 표시', bool(s5['dockTx'] and s5['dockTx']['vis']), s5['dockTx'])
    k1 = s5['cardKey']; st1 = s5['state']
    shot('03_home_card_a_%s.png')
    pg.wait_for_timeout(2200)
    pg.evaluate(SWIPE, -90); pg.wait_for_timeout(1100)
    s6 = S(); cs6 = pg.evaluate(card_spot_js())
    VV.check(spec, '② 다른 카드로 쓸어 넘김 → 새 카드 자리로 따라붙음(포즈 전환)', s6['mode']=='card' and s6['cardKey']!=k1 and cs6 and abs(s6['x']-cs6['x'])<=8 and abs(s6['y']-cs6['y'])<=8 and s6['state']!=st1, (k1, st1, s6['cardKey'], s6['state'], s6['x'], s6['y'], cs6))
    shot('03_home_card_b_%s.png')
    pg.wait_for_timeout(4700)   # CARD_HOLD_MS(4200)+여유 → 대기 복귀
    s7 = S()
    VV.check(spec, '② 카드 대기 끝 → 말로 다 한다 도크로 복귀', s7['mode']=='dock' and s7['atDock'] and not (s7['dockTx'] and s7['dockTx']['vis']), (s7['mode'], s7['atDock'], s7['dockTx']))
    # ═══ B. 1:1 채팅방 ══════════════════════════════════════════════
    pg.goto(BASE_URL, wait_until='load', timeout=60000)
    wait(pg, "()=>window.__rkOrb && window.__rkOrb.state().view==='home'", 20); pg.wait_for_timeout(900)
    pg.evaluate("()=>{document.getElementById('rk860vRekki').click();}")
    wait(pg, "()=>window.__rkOrb.state().view==='chat'", 8); pg.wait_for_timeout(900)
    c0 = S()
    hdr = pg.evaluate("""()=>{var R=e=>{var r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]};
      var img=document.querySelector('.rk71-id img'); var vis=function(e){if(!e) return false; var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); return r.width>2&&r.height>2&&cs.display!=='none'&&cs.visibility!=='hidden'&&Number(cs.opacity)>0.02;};
      var truck=Array.from(document.querySelectorAll('.rk71-head img, .rk71-head video')).filter(function(e){return vis(e) && /rekki-3d-base|rekki-avatar|truck/i.test(e.getAttribute('src')||'')});
      return {head:R(document.querySelector('.rk71-head')), imgDisp: img?getComputedStyle(img).display:'none', truckVis: truck.length, tx:R(document.querySelector('.rk71-id-tx')), back:R(document.querySelector('.rk71-back')), hb:R(document.querySelector('.rk71-hbtns'))};}""")
    VV.check(spec, '④ 채팅방: 옛 파란 트럭 프로필 0', hdr['truckVis']==0 and hdr['imgDisp']=='none', hdr)
    VV.check(spec, '④ 채팅방: 상단 도크 안착 (100%% %dpx)' % D, c0['view']=='chat' and c0['atDock'] and c0['k']==1 and abs(c0['ring']-D)<=1, (c0['view'], c0['atDock'], c0['k'], c0['ring']))
    VV.check(spec, '④ 채팅방: 도크=헤더 옛 프로필 자리', c0['dock'] and abs(c0['dock']['cx']-c0['x'])<=1.5 and abs(c0['dock']['cy']-c0['y'])<=1.5, c0['dock'])
    ov0 = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '④ 채팅방 도크: 글씨·버튼 겹침 0', len(ov0)==0, ov0)
    o = pg.evaluate(OVERFLOW_JS); VV.check(spec, '가로 넘침 0 (채팅방)', o['sw']<=o['iw']+1, o)
    shot('04_chat_dock_%s.png')
    # 도크 상태에서 화면(＋ 서랍-문서) 띄움 → 85% + 가장자리 밀착 이동
    pg.evaluate("()=>{document.getElementById('rk71PlusBtn').click();}")
    wait(pg, "()=>{var s=window.__rkOrb.state(); return s.screenUp && s.k===0.85 && !s.tween;}", 6); pg.wait_for_timeout(250)
    pd = S(); ovp = pg.evaluate(OVERLAP_JS)
    ed = pd['k'] == 0.85 and pd['screenUp'] and (pd['x'] <= 0.70*pd['ring']+3.5 or pd['x'] >= VW-0.70*pd['ring']-3.5 or pd['y'] <= 0.70*pd['ring']+3.5 or pd['y'] >= VH-0.70*pd['ring']-3.5)
    VV.check(spec, '⑥ 도크 대기 중 화면(＋문서) 띄움 → 85% + 도크를 떠나 가장자리 밀착', ed and len(ovp)==0 and (not pd['atDock']), (pd['k'], pd['x'], pd['y'], pd['ring'], pd['lastAuto'], ovp))
    shot('06b_chat_dock_to85_%s.png')
    pg.evaluate("()=>{document.getElementById('rk71PlusBtn').click();}"); pg.wait_for_timeout(900)
    # 답변 시 내려옴
    pg.fill('#textInput', '시흥 목감동인데 승용차 견인 가능할까요?')
    pg.wait_for_timeout(250)
    n0 = pg.evaluate("()=>document.querySelectorAll('#bubbles .tr-msg.ai').length")
    pg.evaluate("()=>{document.getElementById('sendBtn').click();}")
    wait(pg, "(n)=>document.querySelectorAll('#bubbles .tr-msg.ai').length>%d" % n0, 12)
    pg.wait_for_timeout(350)
    a1 = S()
    grow_ring = a1['ring']
    wait(pg, "()=>!window.__rkOrb.state().tween", 4)
    pg.wait_for_timeout(1100)   # is-answer(1.5s) 확대가 끝난 뒤 기본 크기 확인
    a1 = S(); ov1 = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '④ 새 답변 → 도크에서 말풍선 옆/아래 빈 공간으로 이동', a1['mode']=='auto' and a1['answerN']>=1 and (not a1['atDock']) and a1['lastAuto'] and a1['lastAuto'].get('why')=='answer', (a1['mode'], a1['answerN'], a1['lastAuto']))
    VV.check(spec, '④ 답변 안착: 글씨 가림 0', len(ov1)==0, ov1)
    VV.check(spec, '⑥ 답변 때 잠깐 확대(탄력) %d→%d→%d' % (D, grow_ring, a1['ring']), (grow_ring >= D*1.05 and grow_ring <= D*1.20 and abs(a1['ring']-D)<=1.2), (grow_ring, a1['ring']))
    inside = a1['rect']['x']>=0 and a1['rect']['y']>=0 and a1['rect']['x']+a1['rect']['w']<=VW+0.6 and a1['rect']['y']+a1['rect']['h']<=VH+0.6
    VV.check(spec, '④ 답변 안착: 화면 안(잘림 0)', inside, a1['rect'])
    shot('05_chat_answer_%s.png')
    # 두 번째 답변 → 다시 따라 내려감
    pg.fill('#textInput', '지금 바로 출발해 주세요'); pg.wait_for_timeout(250)
    n0 = pg.evaluate("()=>document.querySelectorAll('#bubbles .tr-msg.ai').length")
    pg.evaluate("()=>{document.getElementById('sendBtn').click();}")
    wait(pg, "(n)=>document.querySelectorAll('#bubbles .tr-msg.ai').length>%d" % n0, 12)
    pg.wait_for_timeout(350); wait(pg, "()=>!window.__rkOrb.state().tween", 4); pg.wait_for_timeout(600)
    a2 = S(); ov2 = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '④ 두 번째 답변도 빈 공간으로 재안착 (글씨 가림 0)', a2['answerN']>=2 and len(ov2)==0 and a2['y']>a1['y']-2, (a2['answerN'], a2['y'], a1['y'], ov2))
    shot('05_chat_answer2_%s.png')
    # 화면(＋ 서랍-문서) 띄운 85% + 가장자리 밀착
    pg.evaluate("()=>{document.getElementById('rk71PlusBtn').click();}")
    wait(pg, "()=>{var s=window.__rkOrb.state(); return s.screenUp && s.k===0.85 && !s.tween;}", 6); pg.wait_for_timeout(250)
    p1 = S(); ov3 = pg.evaluate(OVERLAP_JS)
    edge_ok = False
    if p1['k'] == 0.85:
        dd = p1['ring']
        m = 0.70*dd + 3
        edge_ok = (p1['x'] <= m + 0.5) or (p1['x'] >= VW - m - 0.5) or (p1['y'] <= m + 0.5) or (p1['y'] >= VH - m - 0.5)
    VV.check(spec, '⑥ 화면(＋서랍/문서) 띄운 상태 → 85%로 축소', p1['k']==0.85 and p1['size']=='85' and abs(p1['ring'] - D*0.85) <= 1.2 and p1['screenUp'], (p1['k'], p1['ring'], p1['screenUp']))
    VV.check(spec, '⑥ 85% 모드 → 가장자리 밀착 이동 + 글씨 가림 0', edge_ok and len(ov3)==0, (p1['x'], p1['y'], p1['ring'], p1['lastAuto'], ov3))
    shot('06_chat_screen85_%s.png')
    pg.evaluate("()=>{document.getElementById('rk71PlusBtn').click();}"); pg.wait_for_timeout(800)
    # 드래그 반응
    d6 = S()
    midjs = "()=>{var s=window.__rkOrb.state(); return {drag:s.drag, react:s.react, reacts:s.reacts, state:s.state, ring:s.ring, k:s.k};}"
    dmid = drag(pg, d6['x'], d6['y'], d6['x']-34, d6['y']+52, 16, 0, os.path.join(OUT, ('07_chat_drag_%s.png' % spec)) if do_shots else None, midjs)
    pg.wait_for_timeout(500)
    d7 = S()
    VV.check(spec, '⑥ 드래그 중 반응(윙크 얼굴 + wiggle + 말풍선)', bool(dmid and dmid['drag'] and dmid['react'] and dmid['state']=='wink' and dmid['reacts']>=1), dmid)
    VV.check(spec, '⑥ 드래그 중 잠깐 확대(탄력) %d→%d→%d' % (d6['ring'], (dmid or {}).get('ring', -1), d7['ring']), bool(dmid and dmid['ring'] >= D*1.05 and dmid['ring'] <= D*1.20 and abs(d7['ring']-D)<=1), (d6['ring'], dmid, d7['ring']))
    o = pg.evaluate(OVERFLOW_JS); VV.check(spec, '가로 넘침 0 (채팅 조작 후)', o['sw']<=o['iw']+1, o)
    ctx.close()

    # ═══ C. 1:1 음성 대화방 ═════════════════════════════════════════
    ctx, pg = mk_page(br, VW, VH, errs)
    pg.goto(BASE_URL, wait_until='load', timeout=60000)
    wait(pg, "()=>window.__rkOrb && window.__rkOrb.state().view==='home'", 20); pg.wait_for_timeout(1100)
    pg.evaluate("()=>document.getElementById('rk103Talk').click()")
    wait(pg, "()=>window.__rkOrb.state().view==='voice'", 8); pg.wait_for_timeout(1000)
    v0 = S()
    vd = pg.evaluate("""()=>{var R=e=>{if(!e) return null; var r=e.getBoundingClientRect(); return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)];};
      var vis=function(e){if(!e) return false; var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); return r.width>2&&r.height>2&&cs.display!=='none'&&cs.visibility!=='hidden'&&Number(cs.opacity)>0.02;};
      var hero=document.getElementById('rk104Hero'); var fb=document.getElementById('rk104HeroFb'), vd=document.getElementById('rk104HeroVid');
      return {hero:R(hero), fbVis:vis(fb), vidVis:vis(vd), halo:R(hero?hero.querySelector('.rk104-halo'):null)};}""")
    VV.check(spec, '음성 대화방: 가운데 정지 레키 0 (hero img/video 숨김)', (not vd['fbVis']) and (not vd['vidVis']), vd)
    VV.check(spec, '음성 대화방: 가운데 무대 도크에 #rkOrb 하나 (100%% %dpx)' % D, v0['view']=='voice' and v0['atDock'] and v0['k']==1 and abs(v0['ring']-D)<=1 and v0['dock'] and abs(v0['x']-v0['dock']['cx'])<=1.5, (v0['view'], v0['atDock'], v0['k'], v0['ring'], v0['dock']))
    # 음성 화면 안 보이는 레키(중복) 카운트: 큰 원(hero) 안에 보이는 img/video 는 0, 화면의 캐릭터는 #rkOrb 뿐
    dupv = pg.evaluate("""()=>{var out=[]; document.querySelectorAll('#rk104Root img, #rk104Root video').forEach(function(e){var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); if(r.width<8||r.height<8||cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<0.05) return;
      var cx=r.x+r.width/2, cy=r.y+r.height/2; var hit=document.elementFromPoint(cx,cy); var onScreen = !!(hit && (hit===e || e.contains(hit) || hit.contains(e)));
      if(!onScreen) return;
      out.push({id:e.id||'', cls:String(e.className||e.className.baseVal||'').slice(0,30), src:(e.getAttribute('src')||'').slice(0,50), rect:[r.x,r.y,r.width,r.height].map(Math.round), op:cs.opacity, anc:(e.parentElement&&(e.parentElement.id||e.parentElement.className))||''});}); return out;}""")
    VV.check(spec, '음성 대화방: 중복 레키 0 (보이는 레키 미디어 0)', len(dupv)==0, dupv)
    o = pg.evaluate(OVERFLOW_JS); VV.check(spec, '가로 넘침 0 (음성방)', o['sw']<=o['iw']+1, o)
    shot('08_voice_%s.png')
    # 음성 대화방 드래그 반응
    midjs = "()=>{var s=window.__rkOrb.state(); return {drag:s.drag, react:s.react, reacts:s.reacts, state:s.state, ring:s.ring};}"
    vmid = drag(pg, v0['x'], v0['y'], v0['x']+36, v0['y']+30, 16, 0, os.path.join(OUT, ('08_voice_drag_%s.png' % spec)) if do_shots else None, midjs)
    pg.wait_for_timeout(500)
    v1 = S()
    VV.check(spec, '음성 대화방: 손으로 끌면 반응(윙크+wiggle+확대)', bool(vmid and vmid['drag'] and vmid['state']=='wink' and vmid['ring'] >= D*1.05 and v1['reacts']>=1), (vmid, v1['reacts']))
    # 도크로 복귀
    drag(pg, v1['x'], v1['y'], v0['dock']['cx'], v0['dock']['cy']); pg.wait_for_timeout(700)
    v2 = S()
    VV.check(spec, '음성 대화방: 무대 도크로 복귀', v2['atDock'], (v2['mode'], v2['atDock']))
    ctx.close()

    # ═══ D. 레키톡톡방 ══════════════════════════════════════════════
    ctx, pg = mk_page(br, VW, VH, errs)
    pg.goto(BASE_URL, wait_until='load', timeout=60000)
    wait(pg, "()=>window.__rkOrb && window.__rkOrb.state().view==='home'", 20); pg.wait_for_timeout(1000)
    pg.evaluate("()=>{var b=document.querySelector('#rk101Tab .rk101-tb[data-tab=\"meet\"]'); if(b) b.click();}")
    wait(pg, "()=>window.__rkOrb.state().view==='tmList'", 8)
    pg.wait_for_timeout(900)
    tl = S()
    VV.check(spec, '레키톡톡방 목록: 85% + 가장자리 밀착', tl['k']==0.85 and abs(tl['ring']-D*0.85)<=1.2 and tl['mode']=='free', (tl['k'], tl['ring'], tl['mode'], tl['lastAuto']))
    ov = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '레키톡톡방 목록: 글씨 가림 0', len(ov)==0, ov)
    pg.evaluate("()=>{var t=window.__rk900tm; var r=t.rooms(); if(r&&r.length) t.openRoom(r[0].id);}")
    wait(pg, "()=>window.__rkOrb.state().view==='tm'", 8); pg.wait_for_timeout(1100)
    t0 = S()
    th = pg.evaluate("""()=>{var R=e=>{var r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]};
      var h=document.querySelector('.rk900-rhd'); var av=h.querySelector('.rk900-av'); var cs=av?getComputedStyle(av):null;
      return {head:R(h), avDisp: cs?cs.display:'none', avVis:(function(){if(!av) return false; var r=av.getBoundingClientRect(); return r.width>2&&r.height>2&&cs.display!=='none';})(), tx:R(h.querySelector('.rk900-rhd-tx')), back:R(h.querySelector('.rk900-icb')), name:R(h.querySelector('.rk900-rhd-name'))};}""")
    VV.check(spec, '⑤ 레키톡톡방: 상단 레키 자리 도크 안착 (85%% %dpx)' % round(D*0.85), t0['view']=='tm' and t0['atDock'] and t0['k']==0.85 and abs(t0['ring']-D*0.85)<=1.2, (t0['view'], t0['atDock'], t0['k'], t0['ring'], t0['dock']))
    VV.check(spec, '⑤ 레키톡톡방: 옛 상단 원형 아바타 숨김', (not th['avVis']), th)
    ovt = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '⑤ 레키톡톡방 도크: 글씨 겹침 0', len(ovt)==0, ovt)
    zt = pg.evaluate("()=>+getComputedStyle(document.getElementById('rkOrb')).zIndex")
    VV.check(spec, '⑤ 레키톡톡방: 구슬이 톡방 위(z-index)', zt > 2147481750, zt)
    o = pg.evaluate(OVERFLOW_JS); VV.check(spec, '가로 넘침 0 (톡방)', o['sw']<=o['iw']+1, o)
    shot('09_tm_room_%s.png')
    pg.evaluate("()=>{var t=window.__rk900tm; if(t&&t.sendText) t.sendText('테스트 메시지 보냅니다');}")
    pg.wait_for_timeout(500); wait(pg, "()=>{var s=window.__rkOrb.state(); return s.mode==='auto' && !s.tween;}", 5); pg.wait_for_timeout(400)
    t1 = S(); ovt2 = pg.evaluate(OVERLAP_JS)
    VV.check(spec, '⑤ 톡방 새 메시지 → 가장자리 빈 공간으로 밀착(글씨 가림 0)', t1['mode']=='auto' and len(ovt2)==0 and (t1['rect']['x']>=0 and t1['rect']['x']+t1['rect']['w']<=VW+0.6 and t1['rect']['y']>=0 and t1['rect']['y']+t1['rect']['h']<=VH+0.6), (t1['mode'], t1['lastAuto'], ovt2))
    shot('09_tm_msg_%s.png')
    ctx.close()

    return errs

def allstar_checks(br, VV):
    """③ 구 올스타 15종 → #rkOrb 누락 0 대조 (412x915 1회)"""
    ctx, pg = mk_page(br, 412, 915, [])
    pg.goto(BASE_URL, wait_until='load', timeout=60000)
    wait(pg, "()=>window.__rkOrb && window.__rkOrb.state().view==='home'", 20); pg.wait_for_timeout(800)
    src = pg.evaluate("()=>({old: window.__rkOrb.oldAllstar(), motions: window.__rkOrb.motions(), order: window.__rkOrb.states(), allstarFlag: window.__rk905AllStar})")
    oldmap = {x['id']: x for x in src['old']}
    matched = 0; rows = []
    for item in OLD15:
        m = oldmap.get(item['id'])
        ok = bool(m and m['mapped'] and m['inCycle'])
        matched += 1 if ok else 0
        rows.append({'old_id': item['id'], 'old_label': item['label'], 'orb_state': m['state'] if m else None, 'orb_src': m['src'] if m else '', 'mapped': ok})
    VV.check('ALL', '③ 구 올스타 15종 → #rkOrb 이관 (대조 %d/15)' % matched, matched == len(OLD15), [r for r in rows if not r['mapped']])
    VV.check('ALL', '③ 구 올스타 JS 제거 (rk-v905-allstar 없음 · 중지 플래그만)', src['allstarFlag'] is True, src['allstarFlag'])
    # 순환 18종 전부 적용되는지
    cyc = pg.evaluate("""()=>{var o=window.__rkOrb; o.stopCycle(); o.setState('base'); var seen=[], errs=[]; for (var i=0;i<o.states().length;i++){ var k=o.nextState(); var s=o.state(); seen.push(k); if (s.imgOn===false && s.vidOn===false) errs.push(k);} return {seen:seen, order:o.states(), errs:errs};}""")
    VV.check('ALL', '③ #rkOrb 순환 %d종 = 목록 %d종 전부' % (len(cyc['seen']), len(cyc['order'])), sorted(cyc['seen']) == sorted(cyc['order']) and len(cyc['seen']) == 18, cyc)
    pg.evaluate("()=>{window.__rkOrb.setState('base'); window.__rkOrb.startCycle();}")
    # 각 상태 자산 파일 실제 존재 확인 (디스크)
    srcs = pg.evaluate("()=>window.__rkOrb.motions().map(m=>({k:m.key, src:m.src, fb:m.fb||''}))")
    miss = []
    for mm in srcs:
        for u in ([mm['src']] + ([mm['fb']] if mm['fb'] else [])):
            if u and not os.path.exists(os.path.join(HERE, u.split('?')[0])): miss.append(mm['k']+':'+u)
    VV.check('ALL', '③ 모션 자산 파일 전부 존재 (%d종 · 누락 0)' % len(srcs), len(miss) == 0, miss)
    oldmiss = [o['src'] for o in OLD15 if not os.path.exists(os.path.join(HERE, o['src']))]
    VV.check('ALL', '③ 구 올스타 15종 원본 에셋 파일도 보존 (15/15)', len(oldmiss) == 0, oldmiss)
    ctx.close()
    return rows, src['motions']

def main():
    global BASE_URL
    arg = sys.argv[1] if len(sys.argv) > 1 else 'all'
    os.makedirs(OUT, exist_ok=True)
    srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE)); PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE_URL = 'http://127.0.0.1:%d/talk.html?v=906v' % PORT
    VV = V()
    RES = os.path.join(OUT, 'verify_result_v906.json')
    prev = None
    if arg != 'all' and os.path.exists(RES):
        try: prev = json.load(open(RES, encoding='utf-8'))
        except Exception: prev = None
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=ARGS)
        oldrows, motions = allstar_checks(br, VV)
        specs = list(SPECS) if arg == 'all' else [arg]
        allerrs = {}
        for spec in specs:
            t0=time.time(); print('▶', spec, flush=True)
            errs = run_spec(spec, br, VV)
            allerrs[spec] = errs
            print('  done %s in %.1fs errs=%d' % (spec, time.time()-t0, len(errs)), flush=True)
        br.close()
    # 병합 (규격별 실행 누적)
    rows = VV.rows
    errors = dict(allerrs)
    if prev:
        rows = [r for r in prev.get('checks', []) if r['spec'] not in (arg, 'ALL')] + [r for r in rows if r['spec'] != 'ALL'] + [r for r in rows if r['spec'] == 'ALL']
        errors = {k: v for k, v in prev.get('errors', {}).items() if k != arg}
        errors.update(allerrs)
    tot_err = sum(len(v) for v in errors.values())
    VV.rows = [r for r in rows if not (r['spec']=='ALL' and 'pageerror' in r['name'])]
    VV.rows.append({'spec':'ALL','name':'pageerror 0 · console.error 0','ok': tot_err == 0, 'detail': json.dumps(errors, ensure_ascii=False)[:300]})
    ok, tot = VV.summary()
    print('\n===== RESULT: PASS %d / FAIL %d / TOTAL %d =====' % (ok, tot-ok, tot))
    res = {'pass': ok, 'fail': tot-ok, 'total': tot, 'errors': errors, 'old_allstar_map': oldrows, 'motions': motions, 'checks': VV.rows}
    with open(RES, 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
