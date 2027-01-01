# -*- coding: utf-8 -*-
"""verify_v933.py — v933 (268번) «내 정보» 카드 고정 + 중복 제거 + 권한 허용 1~8 연락처 + 시각 단순화 로컬 검증
   규격: 412×915 · 360×700 · 1280×720  (실클릭 · 3색 신호등 · 고정 카드 · 아바타 즉시 반영)
   미리보기 PNG: /workspace/shots/v933_268_preview/
   사용: python3 verify_v933.py
"""
import os, sys, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v933_work/tmp')
os.makedirs('/workspace/tmp/v933_work/tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v933-268-myinfo'
OUT = '/workspace/shots/v933_268_preview'
os.makedirs(OUT, exist_ok=True)
RESULT_JSON = os.path.join(HERE, 'verify_result_v933.json')


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, *a):
        pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=933verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}

NET = {'ext': []}


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    NET['ext'].append(url[:120])
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'count': 0, 'total': 0, 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none',
                                          'command': '', 'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False},
                                         ensure_ascii=False))


INIT_ADMIN = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
              "localStorage.setItem('rk_admin_key_v1','4984');"
              "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
              "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
              "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")
INIT_GUEST = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
              "localStorage.removeItem('rk_admin_key_v1');"
              "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
              "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
              "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")

HELP = r"""
window.__v933h = {
  vis: function(el){ if(!el) return false; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && r.width>1 && r.height>1; },
  rect: function(el){ if(!el) return null; var r=el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; },
  rgb: function(s){ var m=String(s||'').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m? [+m[1],+m[2],+m[3]] : null; }
};
"""

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:700]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:520]), flush=True)
    return ok


def st(pg):
    return pg.evaluate("()=>window.__rk933.state()")


def st931(pg):
    return pg.evaluate("()=>window.__rk931.state()")


def wait_ready(pg):
    pg.wait_for_function("()=>!!window.__talk && !!window.__rk933 && !!window.__rk931 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1000)


def mk(br, w, h, admin=True, extra=''):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3345, 'longitude': 126.8634},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script((INIT_ADMIN if admin else INIT_GUEST) + '\n' + HELP + '\n' + extra)
    ctx.route('**/*', handle)
    errs = []
    bad = []
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.on('response', lambda r: bad.append('%d %s' % (r.status, r.url[-70:])) if (r.url.startswith('http://127.0.0.1') and r.status >= 400) else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    wait_ready(pg)
    return ctx, pg, errs, bad


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(p)
    return p


def open_profile(pg):
    pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
    pg.wait_for_timeout(1500)


def hscroll(pg):
    return pg.evaluate("""()=>{ var d=document.documentElement, b=document.body;
      var over = Math.max(d.scrollWidth, b.scrollWidth) - d.clientWidth;
      var body = document.getElementById('rkHubHubBody');
      var over2 = body ? (body.scrollWidth - body.clientWidth) : 0;
      var pf = document.getElementById('rk101Profile');
      var over3 = pf ? (pf.scrollWidth - pf.clientWidth) : 0;
      return {doc: over, body: over2, profile: over3}; }""")


def chip_info(pg):
    return pg.evaluate("""()=>{ return [].slice.call(document.querySelectorAll('#rk931PermBar .rk931-perm-chip')).map(function(b){
      var cs=getComputedStyle(b), dot=b.querySelector('.rk931-perm-dot'), ds=getComputedStyle(dot), r=b.getBoundingClientRect(), tr=document.getElementById('rk931PermTrack').getBoundingClientRect();
      return { k:b.getAttribute('data-rk931-perm'), n:+b.getAttribute('data-n'), lb:(b.querySelector('.rk931-perm-lb')||{}).textContent,
        state:b.getAttribute('data-state'), bg:cs.backgroundColor, bd:cs.borderTopColor, fg:cs.color, dotBg:ds.backgroundColor, dotW:Math.round(dot.getBoundingClientRect().width),
        x:Math.round(r.x), r:Math.round(r.right), inView:(r.x>=tr.x-1 && r.right<=tr.right+1) };
    }); }""")


def visible_title_count(pg, text):
    return pg.evaluate("""(t)=>{ var n=0, root=document.getElementById('rkHubHubBody');
      var w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null); var x;
      while((x=w.nextNode())){ if(x.nodeValue.replace(/\\s+/g,' ').trim()===t){ var el=x.parentElement; if(window.__v933h.vis(el)) n++; } }
      return n; }""", text)


def expand_fold(pg, title):
    return pg.evaluate("""(t)=>{ var hds=[].slice.call(document.querySelectorAll('#rkHubHubBody .rk916-foldhd'));
      for(var i=0;i<hds.length;i++){ var b=hds[i].querySelector('b'); if(b && b.textContent.trim()===t){ var c=hds[i].parentNode; if(!c.classList.contains('is-open')) hds[i].click(); return true; } }
      return false; }""", title)


def avatar_live(pg):
    """맨 아래로 스크롤한 상태에서 «프로필 아바타» 아코디언 → 캐릭터 «레키» → 보이는 다른 아바타를 실클릭 → 위 고정 카드 아바타 즉시 변경 확인"""
    pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=b.scrollHeight; }")
    pg.wait_for_timeout(350)
    opened = expand_fold(pg, '프로필 아바타')
    pg.wait_for_timeout(500)
    mode = pg.evaluate("""()=>{ var b=document.querySelector('#rk101PfModes [data-avmode=\"rekki\"]'); if(!b) return false; b.click(); return true; }""")
    pg.wait_for_timeout(800)
    pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=b.scrollHeight; }")
    pg.wait_for_timeout(400)
    before = pg.evaluate("()=>{ var i=document.querySelector('#rk931IdAv img'); return i? i.getAttribute('src'):''; }")
    pick = pg.evaluate("""()=>{ var rail=document.getElementById('rk101PfIcons'); if(!rail) return {err:'no rail'};
      rail.scrollIntoView({block:'center'});
      var rr=rail.getBoundingClientRect();
      var els=[].slice.call(rail.querySelectorAll('.rk101-avs-item')).filter(function(e){ var r=e.getBoundingClientRect();
        return window.__v933h.vis(e) && r.width>10 && r.x>=rr.x+1 && r.right<=rr.right-1 && r.y>=rr.y-1 && r.bottom<=rr.bottom+1 && !e.classList.contains('is-on'); });
      if(!els.length) return {err:'none visible', total: rail.querySelectorAll('.rk101-avs-item').length, rr:[rr.x,rr.y,rr.width,rr.height]};
      var t=els[0], r=t.getBoundingClientRect();
      return {n: rail.querySelectorAll('.rk101-avs-item').length, icon:t.getAttribute('data-icon'), x:r.x+r.width/2, y:r.y+r.height/2}; }""")
    if pick.get('x'):
        pg.mouse.click(pick['x'], pick['y'])
    pg.wait_for_timeout(900)
    after = pg.evaluate("()=>{ var i=document.querySelector('#rk931IdAv img'); return i? i.getAttribute('src'):''; }")
    card_y = st(pg)['rect']['card']['y']
    return {'opened': opened, 'mode': mode, 'before': before, 'after': after, 'pick': pick, 'cardY': card_y}


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 전체 흐름 + 미리보기 4장
# ══════════════════════════════════════════════════════════════════════════════
def run_412(br):
    print('\n== A. 412×915 — 고정 카드 · 독립 스크롤 · 아바타 즉시 반영 · 권한 1~8 · 중복 0 · 미리보기 ==', flush=True)
    P = '[412] '
    ctx, pg, errs, bad = mk(br, 412, 915, admin=True)
    try:
        open_profile(pg)
        s = st(pg)
        s9 = st931(pg)
        check(P + '__rk933 로드 · 고정 영역 생성 · 카드가 #rk933TopFix 안으로 이동', s['topFix'] and s['cardInTopFix'] and s['moved'] >= 1, s)
        g = s['rect']
        check(P + '헤더 → 고정 카드 → 스크롤 본문 순서 (카드가 헤더 바로 아래·본문 위)', g['header']['b'] <= g['card']['y'] + 2 and g['card']['b'] <= g['body']['y'] + 2, g)
        check(P + '카드 flex-shrink 0 · 본문 overflow-y auto · 본문만 스크롤(높이 < 내용)', s['cardFlexShrink'] == '0' and s['body']['overflowY'] == 'auto' and s['body']['scrollHeight'] > s['body']['clientHeight'] + 100, (s['cardFlexShrink'], s['body']))

        # ── 권한 허용 1~8 기본 상태(3색)
        chips = chip_info(pg)
        check(P + '권한 허용 칩 8개 — 1 마이크 · 2 위치 · 3 유튜브 · 4 세금계산서 · 5 홈택스 · 6 네이버 · 7 구글 · 8 연락처',
              [(c['n'], c['lb']) for c in chips] == [(1, '마이크'), (2, '위치'), (3, '유튜브'), (4, '세금계산서'), (5, '홈택스'), (6, '네이버'), (7, '구글'), (8, '연락처')], [(c['n'], c['lb']) for c in chips])
        check(P + '권한 허용 도트 6px 통일', all(c['dotW'] == 6 for c in chips), [c['dotW'] for c in chips])
        ons = [c['lb'] for c in chips if c['state'] == 'on']
        check(P + '초기 상태 — 전부 파랑 아님(켜짐 < 8) · 대기(연황)/꺼짐(연분홍) 섞여 구분됨', len(ons) < 8 and len(set(c['state'] for c in chips)) >= 2, [(c['lb'], c['state']) for c in chips])
        byk = {c['k']: c for c in chips}
        m = byk['mic']; ge = byk['geo']; tx = byk['taxinv']; yt = byk['youtube']; cn = byk['contacts']
        check(P + '대기(연황) 칩 = #FFF8E1 바탕 · #F6C445 테두리 · #1F2937 글씨 · 황색 점',
              tx['state'] == 'wait' and tx['bg'] == 'rgb(255, 248, 225)' and tx['bd'] == 'rgb(246, 196, 69)' and tx['fg'] == 'rgb(31, 41, 55)', tx)
        check(P + '꺼짐(연분홍) 칩 = #FEF2F2 바탕 · #EF4444 테두리 · #B91C1C 글씨 · 빨간 점',
              yt['state'] == 'off' and yt['bg'] == 'rgb(254, 242, 242)' and yt['bd'] == 'rgb(239, 68, 68)' and yt['fg'] == 'rgb(185, 28, 28)', yt)
        check(P + '켜짐(허용) 칩 = #1D4ED8 바탕 · 흰 글씨 · 6px 점 (위치 geolocation 허용)',
              ge['state'] == 'on' and ge['bg'] == 'rgb(29, 78, 216)' and ge['fg'] == 'rgb(255, 255, 255)', ge)
        check(P + '8 연락처 칩 — 기본 대기(연황)', cn['state'] == 'wait' and cn['bg'] == 'rgb(255, 248, 225)', cn)

        # ── 권한 허용 바 시작 위치 «1 마이크»
        tr = st(pg)['track']
        c1 = chips[0]
        check(P + '권한 허용 바 시작 위치 scrollLeft=0 · «1 마이크» 가 왼쪽 첫 칸에 온전히 보임', tr['scrollLeft'] == 0 and c1['x'] >= 0 and c1['inView'], (tr, c1))
        shot(pg, '01_top_card_fixed_412.png')

        # ── 가로 스와이프 → 8 연락처
        pg.evaluate("()=>{ var t=document.getElementById('rk931PermTrack'); t.scrollLeft = t.scrollWidth; }")
        pg.wait_for_timeout(250)
        pg.evaluate("()=>{ var t=document.getElementById('rk931PermTrack'); t.scrollLeft = t.scrollWidth; }")
        pg.wait_for_timeout(500)
        chips2 = chip_info(pg)
        c8 = chips2[7]
        check(P + '권한 허용 바 오른쪽 스와이프 → «8 연락처» 칩 끝까지 보임', c8['inView'], (c8, st(pg)['track']))
        pg.locator('#rk931PermBar [data-rk931-perm="contacts"]').click()
        pg.wait_for_timeout(500)
        s2 = st931(pg)
        msg2 = s2['permMsg']
        check(P + '8 연락처 터치 → 허용(켜짐) 토글 · 저장 · 안내문', s2['perm'].get('contacts') == 'on' and s2['permSaved'].get('contacts') == 'on' and '연락처 연결됨' in msg2, (s2['perm'], s2['permSaved'], msg2))
        chip8 = chip_info(pg)[7]
        check(P + '8 연락처 켜짐 → 진파랑(#1D4ED8) · 흰 글씨', chip8['state'] == 'on' and chip8['bg'] == 'rgb(29, 78, 216)' and chip8['fg'] == 'rgb(255, 255, 255)', chip8)
        try:
            pg.wait_for_function("()=>{ var t=document.getElementById('rk101Toast'); return !t || !t.classList.contains('is-on'); }", timeout=6000)
        except Exception:
            pass
        pg.wait_for_timeout(200)
        shot(pg, '04_perm8_contact_412.png')
        # 다시 눌러 끄기 → 저장
        pg.locator('#rk931PermBar [data-rk931-perm="contacts"]').click()
        pg.wait_for_timeout(400)
        s3 = st931(pg)
        check(P + '8 연락처 다시 터치 → 꺼짐(연분홍) · 저장', s3['perm'].get('contacts') == 'off' and s3['permSaved'].get('contacts') == 'off' and chip_info(pg)[7]['bg'] == 'rgb(254, 242, 242)', (s3['perm'], s3['permSaved']))
        # 원위치(1 마이크)
        pg.evaluate("()=>{ var t=document.getElementById('rk931PermTrack'); t.scrollLeft = 0; }")
        pg.wait_for_timeout(300)

        # ── 스크롤 맨 아래 → 아바타 클릭 → 위 고정 카드 즉시 변경
        card_y0 = st(pg)['rect']['card']['y']
        pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop = b.scrollHeight; }")
        pg.wait_for_timeout(700)
        s4 = st(pg)
        check(P + '본문을 맨 아래까지 스크롤해도 위 신분증 카드는 그 자리(고정) · 헤더도 그대로', abs(s4['rect']['card']['y'] - card_y0) <= 1 and s4['rect']['card']['b'] <= s4['rect']['body']['y'] + 2 and s4['body']['scrollTop'] > 500, (card_y0, s4['rect'], s4['body']))
        # «프로필 아바타» 접힘 열기 → 캐릭터 «레키» 목록 펼침 → 다른 아바타 실클릭
        avr = avatar_live(pg)
        s5 = st(pg)
        check(P + '아바타 접힘 펼침 · 캐릭터 «레키» 목록 노출 · 다른 아바타 실클릭', avr['opened'] and avr['mode'] and avr['pick'].get('icon'), avr)
        check(P + '스크롤 맨 아래에서 아바타를 눌러도 화면을 올리지 않고 위 고정 카드 아바타가 바로 바뀜', bool(avr['after']) and avr['after'] != avr['before'], (avr['before'][:60], avr['after'][:60]))
        check(P + '아바타 바꾼 뒤에도 카드 위치 고정 유지', abs(avr['cardY'] - card_y0) <= 1 and abs(s5['rect']['card']['y'] - card_y0) <= 1, (card_y0, avr['cardY'], s5['rect']['card']))
        pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=b.scrollHeight; }")
        pg.wait_for_timeout(250)
        shot(pg, '02_scrolled_avatar_live_412.png')

        # ── 중복 정리: 연락처 · 내 기록
        pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=0; }")
        pg.wait_for_timeout(200)
        ok_c = expand_fold(pg, '연락처 · 내 기록')
        pg.wait_for_timeout(500)
        n_title = visible_title_count(pg, '연락처 · 내 기록')
        check(P + '연락처 · 내 기록 아코디언 펼침 — 같은 제목은 화면에 1개만(중복 0)', ok_c and n_title == 1, (ok_c, n_title))
        vcf = pg.evaluate("()=>{ var a=document.getElementById('rk101PfVcfBk'), b=document.getElementById('rk101PfVcfRs'), v=document.getElementById('rk101PfVault'); return {bk:window.__v933h.vis(a), rs:window.__v933h.vis(b), vault:window.__v933h.vis(v)}; }")
        check(P + '연락처 .vcf 백업·복원 · 내 기록 모아보기 그대로 보존', vcf['bk'] and vcf['rs'] and vcf['vault'], vcf)
        pg.evaluate("()=>{ var el=document.querySelector('#rkHubHubBody .rk910-contacts'); if(el && el.scrollIntoView) el.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(350)
        shot(pg, '03_dedup_sections_412.png')

        # ── 중복 정리: 보유 차량 · 사업자 1칸 통합
        n_veh_titles = pg.evaluate("""()=>{ var out=[]; [].slice.call(document.querySelectorAll('#rkHubHubBody .rk916-fold, #rkHubHubBody > .rk101-pcard')).forEach(function(c){
            if(!window.__v933h.vis(c)) return; var hd=c.querySelector(':scope > .rk916-foldhd b'); if(hd && window.__v933h.vis(hd)) out.push(hd.textContent.trim()); });
          return out; }""")
        check(P + '차량·사업자 칸은 «보유 차량 · 사업자» 1개만 (중복 «내 차량 · 내 사업자» 0)',
              n_veh_titles.count('보유 차량 · 사업자') == 1 and n_veh_titles.count('내 차량 · 내 사업자') == 0, n_veh_titles)
        s6 = st(pg)
        check(P + '«내 차량·사업자» 가입 버튼(#rkHubOpenJoin)은 보유 차량 카드 안으로 이동 · 옛 카드 숨김', s6['joinBtnInVeh'] and s6['joinMerged'] and s6['joinHidden'], (s6['joinBtnInVeh'], s6['joinMerged'], s6['joinHidden']))
        ok_v = expand_fold(pg, '보유 차량 · 사업자')
        pg.wait_for_timeout(500)
        vinfo = pg.evaluate("""()=>{ var v=document.getElementById('rk916VehCard'); var b=document.getElementById('rkHubOpenJoin'); var s=document.getElementById('rkHubSummary');
          return {open:v.classList.contains('is-open'), btn:window.__v933h.vis(b), sum:window.__v933h.vis(s), add:window.__v933h.vis(document.getElementById('rk916VehAdd')), hdVis: window.__v933h.vis(v.querySelector('.rk101-pcard-hd'))}; }""")
        check(P + '«보유 차량 · 사업자» 펼치면 차량 추가·요약·[가입] 버튼 모두 보임 · 안쪽 제목 중복 0', ok_v and vinfo['open'] and vinfo['btn'] and vinfo['sum'] and vinfo['add'] and vinfo['hdVis'] is False, vinfo)
        pg.evaluate("()=>{ var el=document.getElementById('rk916VehCard'); if(el.scrollIntoView) el.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(400)
        shot(pg, '05_vehicle_merged_412.png')
        # 실클릭: 가입 버튼 → 3단계 흐름 열림 → 뒤로
        pg.evaluate("()=>{ var el=document.getElementById('rkHubOpenJoin'); if(el.scrollIntoView) el.scrollIntoView({block:'center'}); }")
        pg.wait_for_timeout(300)
        pg.locator('#rkHubOpenJoin').click()
        pg.wait_for_timeout(700)
        flow = pg.evaluate("()=>({flow: !document.getElementById('rkHubFlow').hidden, body: document.getElementById('rkHubHubBody').hidden, fix: window.__v933h.vis(document.getElementById('rk933TopFix'))})")
        check(P + '통합된 [가입 · 내 차량·사업자] 버튼 클릭 → 3단계 흐름 열림 · 고정 카드 숨김', flow['flow'] and flow['body'] and flow['fix'] is False, flow)
        pg.go_back()
        pg.wait_for_timeout(800)
        back = pg.evaluate("()=>({flow: !document.getElementById('rkHubFlow').hidden, body: document.getElementById('rkHubHubBody').hidden, fix: window.__v933h.vis(document.getElementById('rk933TopFix'))})")
        check(P + '뒤로가기 → 3단계 흐름 닫힘 · 내 정보 본문·고정 카드 복귀(LIFO)', back['flow'] is False and back['body'] is False and back['fix'] is True, back)

        # ── 중복 정리: 피드백 · 불편사항 (관리자 = 접수된 민원함만)
        s7 = st(pg)
        fb = s7['fbCard']
        check(P + '관리자 모드 — «피드백 · 불편사항» 은 «접수된 민원함» 1개로만 · 글쓰기 칸 숨김 · 헤더 [불편사항] 알약 유지',
              fb is not None and not fb['hidden'] and fb['foldTitle'] == '접수된 민원함' and pg.evaluate("()=>window.__v933h.vis(document.getElementById('rk910FbPill'))") and pg.evaluate("()=>window.__v933h.vis(document.getElementById('rk916FbText'))") is False, fb)

        # ── 오류 · 넘침
        hs = hscroll(pg)
        check(P + '가로 넘침 0 (문서·본문·내 정보 화면)', hs['doc'] <= 0 and hs['body'] <= 1 and hs['profile'] <= 1, hs)
        check(P + 'pageerror 0 · console.error 0 · 로컬 404 0', len(errs) == 0 and len(bad) == 0, (errs[:4], bad[:4]))
        se = st(pg)
        check(P + '검증 중 오류 기록 0', len(se['errors']) == 0 and len(st931(pg)['errors']) == 0, (se['errors'], st931(pg)['errors']))
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_360(br):
    print('\n== B. 360×700 — 좁은 폰 ==', flush=True)
    P = '[360] '
    ctx, pg, errs, bad = mk(br, 360, 700, admin=True)
    try:
        open_profile(pg)
        s = st(pg); g = s['rect']
        check(P + '고정 카드 · 독립 스크롤', s['topFix'] and s['cardInTopFix'] and g['card']['b'] <= g['body']['y'] + 2 and s['body']['overflowY'] == 'auto', g)
        chips = chip_info(pg)
        c1 = chips[0]
        check(P + '권한 허용 8칸 · 시작 «1 마이크» scrollLeft 0', len(chips) == 8 and st(pg)['track']['scrollLeft'] == 0 and c1['inView'], (len(chips), st(pg)['track'], c1))
        check(P + '3색 신호등 — 대기/꺼짐/켜짐 섞임 · 도트 6px', len(set(c['state'] for c in chips)) >= 2 and all(c['dotW'] == 6 for c in chips), [(c['lb'], c['state']) for c in chips])
        pg.evaluate("()=>{ var t=document.getElementById('rk931PermTrack'); t.scrollLeft=t.scrollWidth; }")
        pg.wait_for_timeout(250)
        pg.evaluate("()=>{ var t=document.getElementById('rk931PermTrack'); t.scrollLeft=t.scrollWidth; }")
        pg.wait_for_timeout(500)
        c8 = chip_info(pg)[7]
        check(P + '스와이프 → «8 연락처» 보임', c8['inView'], c8)
        # 아바타 즉시 반영
        card_y0 = g['card']['y']
        pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=b.scrollHeight; }")
        pg.wait_for_timeout(500)
        s2 = st(pg)
        check(P + '맨 아래 스크롤에도 카드 고정', abs(s2['rect']['card']['y'] - card_y0) <= 1, (card_y0, s2['rect']['card']['y']))
        avr = avatar_live(pg)
        check(P + '맨 아래에서 아바타 클릭 → 위 카드 즉시 반영', bool(avr['after']) and avr['after'] != avr['before'], (avr['before'][:50], avr['after'][:50], avr['pick']))
        # 중복 정리
        expand_fold(pg, '연락처 · 내 기록')
        pg.wait_for_timeout(400)
        check(P + '연락처 · 내 기록 제목 1개만', visible_title_count(pg, '연락처 · 내 기록') == 1)
        check(P + '차량·사업자 1칸 통합', st(pg)['joinBtnInVeh'] and st(pg)['joinHidden'])
        hs = hscroll(pg)
        check(P + '가로 넘침 0', hs['doc'] <= 0 and hs['body'] <= 1 and hs['profile'] <= 1, hs)
        # 360 높이에서 고정 카드가 너무 커서 본문이 0 이 되지 않는지
        check(P + '본문 스크롤 영역 높이 ≥ 180px', s['body']['clientHeight'] >= 180, s['body'])
        check(P + 'pageerror 0 · console.error 0 · 로컬 404 0', len(errs) == 0 and len(bad) == 0, (errs[:3], bad[:3]))
        pg.screenshot(path=os.path.join(OUT, '_b_360.png'))
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  C. 1280×720
# ══════════════════════════════════════════════════════════════════════════════
def run_1280(br):
    print('\n== C. 1280×720 — PC ==', flush=True)
    P = '[1280] '
    ctx, pg, errs, bad = mk(br, 1280, 720, admin=True)
    try:
        open_profile(pg)
        s = st(pg); g = s['rect']
        check(P + '고정 카드 · 독립 스크롤', s['topFix'] and s['cardInTopFix'] and g['card']['b'] <= g['body']['y'] + 2 and s['body']['overflowY'] == 'auto', g)
        chips = chip_info(pg)
        check(P + '권한 허용 8칸 한 줄에 모두 보임 · 3색 구분 · 도트 6px', len(chips) == 8 and all(c['inView'] for c in chips) and len(set(c['state'] for c in chips)) >= 2 and all(c['dotW'] == 6 for c in chips), [(c['lb'], c['state'], c['inView']) for c in chips])
        pg.locator('#rk931PermBar [data-rk931-perm="contacts"]').click()
        pg.wait_for_timeout(450)
        check(P + '8 연락처 클릭 → 켜짐 · 저장', st931(pg)['perm'].get('contacts') == 'on' and st931(pg)['permSaved'].get('contacts') == 'on', st931(pg)['permSaved'])
        pg.locator('#rk931PermBar [data-rk931-perm="contacts"]').click()
        pg.wait_for_timeout(350)
        card_y0 = g['card']['y']
        pg.evaluate("()=>{ var b=document.getElementById('rkHubHubBody'); b.scrollTop=b.scrollHeight; }")
        pg.wait_for_timeout(500)
        s2 = st(pg)
        check(P + '맨 아래 스크롤에도 카드·헤더 고정', abs(s2['rect']['card']['y'] - card_y0) <= 1 and s2['body']['scrollTop'] > 300, (card_y0, s2['rect']['card']['y'], s2['body']['scrollTop']))
        avr = avatar_live(pg)
        check(P + '맨 아래에서 아바타 클릭 → 위 카드 즉시 반영', bool(avr['after']) and avr['after'] != avr['before'], (avr['before'][:50], avr['after'][:50], avr['pick']))
        expand_fold(pg, '연락처 · 내 기록')
        pg.wait_for_timeout(400)
        check(P + '연락처 · 내 기록 제목 1개만', visible_title_count(pg, '연락처 · 내 기록') == 1)
        check(P + '차량·사업자 1칸 통합', st(pg)['joinBtnInVeh'] and st(pg)['joinHidden'])
        hs = hscroll(pg)
        check(P + '가로 넘침 0', hs['doc'] <= 0 and hs['body'] <= 1 and hs['profile'] <= 1, hs)
        check(P + 'pageerror 0 · console.error 0 · 로컬 404 0', len(errs) == 0 and len(bad) == 0, (errs[:3], bad[:3]))
        pg.screenshot(path=os.path.join(OUT, '_c_1280.png'))
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  D. 일반 고객(비관리자) 412 — «피드백 · 불편사항» 중복 0
# ══════════════════════════════════════════════════════════════════════════════
def run_guest(br):
    print('\n== D. 412×915 일반 고객(관리자 아님) — 피드백 중복 0 ==', flush=True)
    P = '[일반] '
    ctx, pg, errs, bad = mk(br, 412, 915, admin=False)
    try:
        open_profile(pg)
        s = st(pg)
        check(P + '고정 카드 · 독립 스크롤', s['topFix'] and s['cardInTopFix'], s['rect'])
        fbv = pg.evaluate("()=>window.__v933h.vis(document.getElementById('rk916FbCard'))")
        pill = pg.evaluate("()=>window.__v933h.vis(document.getElementById('rk910FbPill'))")
        check(P + '«피드백 · 불편사항» 아래 카드 숨김 · 헤더 [불편사항] 알약만 보임(중복 0)', fbv is False and pill is True, (fbv, pill))
        check(P + '3색 구분 · 8칸 · 시작 «1 마이크»', len(chip_info(pg)) == 8 and st(pg)['track']['scrollLeft'] == 0 and len(set(c['state'] for c in chip_info(pg))) >= 2, [(c['lb'], c['state']) for c in chip_info(pg)])
        hs = hscroll(pg)
        check(P + '가로 넘침 0', hs['doc'] <= 0 and hs['body'] <= 1 and hs['profile'] <= 1, hs)
        check(P + 'pageerror 0 · console.error 0 · 로컬 404 0', len(errs) == 0 and len(bad) == 0, (errs[:3], bad[:3]))
        pg.screenshot(path=os.path.join(OUT, '_d_guest_412.png'))
    finally:
        ctx.close()


def main():
    with sync_playwright() as pw:
        br = pw.chromium.launch(headless=True, args=ARGS)
        try:
            run_412(br)
            run_360(br)
            run_1280(br)
            run_guest(br)
        finally:
            br.close()
    ok = sum(1 for r in R if r['ok'])
    print('\n==== RESULT %d/%d PASS ====' % (ok, len(R)))
    json.dump({'ver': 933, 'pass': ok, 'total': len(R), 'results': R, 'shots': SHOTS}, open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return 0 if ok == len(R) else 1


if __name__ == '__main__':
    sys.exit(main())
