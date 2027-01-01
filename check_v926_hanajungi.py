# -*- coding: utf-8 -*-
"""check_v926_hanajungi.py — v926 «내 레키폼 · (주)하나전기» 로컬 검증 (실서버·배포 0)
   로컬 정적 서버: /workspace/tmp/wt-v926-hanajungi
   규격: 412×915 · 360×700 · 1280×720
   · 권한: ① 비회원 ② 타인(010-1111-2222) → 카드 없음  ③ 본인(010-2215-6150·목진석) → 카드 표시
           ④ 관리자(PIN 4984) → 카드 표시
   · 본인: 수정·저장 → 새로고침 유지 → hanajungi/index.html 실제 반영 → 기본값 복원
   · 가로 넘침 0 · pageerror 0 · console.error 0
   캡처: /workspace/shots/hanajungi_myinfo_preview/ (3장 고정 이름)
"""
import os, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v926_work/tmp')
os.makedirs('/workspace/tmp/v926_work/tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v926-hanajungi'
OUT = '/workspace/shots/hanajungi_myinfo_preview'
RESULT = '/workspace/tmp/v926_work/verify_v926_hanajungi_result.json'
os.makedirs(OUT, exist_ok=True)
os.makedirs('/workspace/tmp/v926_work', exist_ok=True)

OUT_EXTRA = '/workspace/shots/hanajungi_myinfo_preview_extra'
os.makedirs(OUT_EXTRA, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass

srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=926hlocal' % PORT
HANA = 'http://127.0.0.1:%d/hanajungi/index.html' % PORT

UA = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}
EXTERNAL = []

def route_h(route):
    r = route.request; u = r.url
    if u.startswith('http://127.0.0.1'):
        return route.continue_()
    EXTERNAL.append(u.split('?')[0][:120])
    if r.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS, body='')
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS,
        body=json.dumps({'ok': True, 'items': [], 'count': 0, 'total': 0, 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '', 'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False, 'city': '경기도', 'gu': '시흥시', 'name': '목감동'}, ensure_ascii=False))

def init_for(kind):
    prof = ''
    if kind == 'owner':
        prof = "localStorage.setItem('rk101_profile_v1', JSON.stringify({nick:'목진석',name:'목진석',phone:'010-2215-6150',badge:'member'}));"
    elif kind == 'other':
        prof = "localStorage.setItem('rk101_profile_v1', JSON.stringify({nick:'김고객',name:'김고객',phone:'010-1111-2222',badge:'member'}));"
    elif kind == 'admin':
        prof = "localStorage.setItem('rk_admin_key_v1','4984');"
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');localStorage.setItem('rk866_alert_on_v1','0');"
            "if(!localStorage.getItem('rk926h_seeded_v1')){localStorage.removeItem('rk_rekiform_hanajungi_v1');localStorage.removeItem('rk101_profile_v1');localStorage.removeItem('rk_admin_key_v1');"
            + prof + "localStorage.setItem('rk926h_seeded_v1','1');}}catch(e){}")

HELP = r"""
window.__h = {
  vis: function(el){ if(!el) return false; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && r.width>1 && r.height>1; },
  R: function(el){ if(!el) return null; var r=el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; },
  over: function(root){ var vw=innerWidth, out=[]; var els=(root||document).querySelectorAll('*');
    for(var i=0;i<els.length;i++){ var e=els[i]; if(!window.__h.vis(e)) continue; var r=e.getBoundingClientRect(); if(!(r.right>vw+1.5 || r.left<-1.5)) continue;
      var clip=false, p=e.parentElement;
      while(p){ var cs=getComputedStyle(p); if(cs.overflowX!=='visible'){ var pr=p.getBoundingClientRect(); if(pr.right<=vw+1.5 && pr.left>=-1.5){ clip=true; break; } } if(p===document.body||p===document.documentElement) break; p=p.parentElement; }
      if(clip) continue;
      var cn=(e.className&&e.className.baseVal!==undefined?e.className.baseVal:String(e.className||''));
      out.push((e.id?'#'+e.id:'.'+(cn.split(' ')[0]||e.tagName))+' '+Math.round(r.left)+'..'+Math.round(r.right)); if(out.length>=6) break; }
    return out; }
};
"""

R = []
SHOTS = []

def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:700]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:480]), flush=True)
    return ok

def mk(br, w, h, kind, geo=True):
    mobile = w < 900
    kw = dict(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
              user_agent=(UA if mobile else None), locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    if geo:
        kw['geolocation'] = {'latitude': 37.3345, 'longitude': 126.8634}
        kw['permissions'] = ['geolocation', 'camera', 'microphone']
    else:
        kw['permissions'] = ['camera', 'microphone']
    ctx = br.new_context(**kw)
    pg = ctx.new_page()
    errs = {'page': [], 'console': []}
    pg.on('pageerror', lambda e: errs['page'].append(str(e)[:300]))
    pg.on('console', lambda m: errs['console'].append(m.text[:300]) if m.type == 'error' else None)
    ctx.route('**/*', lambda route: route.continue_() if route.request.url.startswith('http://127.0.0.1') else route_h(route))
    ctx.add_init_script(init_for(kind))
    pg.goto(BASE, wait_until='domcontentloaded')
    pg.wait_for_timeout(1700)
    pg.evaluate(HELP)
    return ctx, pg, errs

def open_profile(pg):
    pg.locator('.rk101-tb[data-tab=profile]:visible').first.click()
    pg.wait_for_function("()=>{const p=document.getElementById('rk101Profile'); return p && !p.hidden && document.querySelectorAll('#rk916Conn .rk916-connrow').length===7;}", timeout=14000)
    pg.wait_for_timeout(700)

def errs_ok(tag, errs, pg, w):
    sw = pg.evaluate("()=>document.documentElement.scrollWidth")
    over = pg.evaluate("()=>window.__h.over()")
    pg_err = [e for e in errs['page'] if e]
    con_err = [e for e in errs['console'] if e and 'ERR_FAILED' not in e and 'net::ERR' not in e and 'Failed to load resource' not in e]
    ok = len(pg_err) == 0 and len(con_err) == 0 and sw == w and len(over) == 0
    return check(tag + ' pageerror 0 · console.error 0 · 가로 넘침 0', ok,
                 {'page': pg_err[:3], 'console': con_err[:3], 'sw': sw, 'vw': w, 'over': over[:4]})

def card_state(pg):
    return pg.evaluate("""()=>{ const c=document.getElementById('rkV926HanaCard'); const api=window.__rkV926Hana?window.__rkV926Hana.state():null;
      const hd=c?c.querySelector('.rk916-foldhd'):null;
      return {exists:!!c, vis:window.__h.vis(c), foldOpen: c?c.classList.contains('is-open'):null, hdTxt: hd?hd.innerText.replace(/\\s+/g,' ').trim():null,
              text: c?c.innerText.replace(/\\s+/g,' ').trim():'', R: c?window.__h.R(c):null,
              api: api?{allowed:api.allowed, owner:api.owner, admin:api.admin, built:api.built, saved:api.saved, formOpen:api.formOpen, videoOpen:api.videoOpen, lastToast:api.lastToast, current:api.current}:null,
              ls: (function(){ try{ return localStorage.getItem('rk_rekiform_hanajungi_v1'); }catch(e){ return 'ERR'; } })() }; }""")

def hana_text(pg, sel):
    return pg.evaluate("(s)=>{ const e=document.querySelector(s); return e?e.innerText.replace(/\\s+/g,' ').trim():null; }", sel)

# ══════════════════════════════════════════════════════════════════════════════
with sync_playwright() as pw:
    br = pw.chromium.launch(args=ARGS)

    print('── A. 권한별 표시 (412×915)')
    for kind, should in (('guest', False), ('other', False), ('owner', True), ('admin', True)):
        ctx, pg, errs = mk(br, 412, 915, kind)
        open_profile(pg)
        st = card_state(pg)
        if should:
            check('[%s] 카드 표시 · 접힘 아코디언 자동 펼침' % kind, st['exists'] and st['vis'] and st['foldOpen'] is True and st['hdTxt'] and '내 레키폼 · (주)하나전기' in st['hdTxt'], st)
            check('[%s] 기본값 (주)하나전기 · 회장 목진석 · 010-2215-6150' % kind,
                  all(x in st['text'] for x in ['(주)하나전기 · 회장 목진석', '이랑숙', '631-81-02719', '031-271-0482', '010-2215-6150', '월~토 08:00 – 18:00 · 일요일 휴무', '호매실로90번길 24 프리마비즈타워 441호', '전기공사 출장전문 · 누전공사 · 승압공사 · 증설공사 · 조명공사 · 인테리어전기']), st['text'][:260])
            check('[%s] 버튼 4개 (수정·저장 / 페이지 열기 / 15초 영상 / 기본값 복원)' % kind,
                  all(pg.locator('#rkV926HanaCard ' + s).count() == 1 for s in ['#rkV926hEdit', '#rkV926hOpen', '#rkV926hVideo', '#rkV926hReset']))
        else:
            check('[%s] 카드 없음 · 레키폼 문구 0' % kind, (not st['exists']) and ('레키폼' not in (st['text'] or '')) and pg.locator('#rkV926HanaCard').count() == 0, st)
            body_txt = pg.evaluate("()=>{ const b=document.getElementById('rkHubHubBody'); return b?(b.innerText||''):''; }")
            check('[%s] 내 정보 본문에 하나전기·레키폼 노출 0' % kind, ('레키폼' not in body_txt) and ('하나전기' not in body_txt), body_txt[:120])
        errs_ok('[%s]' % kind, errs, pg, 412)
        ctx.close()

    print('── B. 본인 계정 412: 접기/펼치기 · 폼 · 영상 · 저장 · 새로고침 · 페이지 반영 · 복원')
    ctx, pg, errs = mk(br, 412, 915, 'owner')
    open_profile(pg)
    pg.evaluate("()=>{ const c=document.getElementById('rkV926HanaCard'); if(c) c.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(500)
    # 01 캡처
    p01 = os.path.join(OUT, '01_myinfo_rekiform_412.png')
    pg.screenshot(path=p01); SHOTS.append(p01); print('  SHOT ' + p01)

    # 접기 → 펼치기
    pg.click('#rkV926HanaCard .rk916-foldhd'); pg.wait_for_timeout(350)
    st_c = card_state(pg)
    check('제목 줄 탭 → 접힘 (본문 숨김)', st_c['foldOpen'] is False and pg.evaluate("()=>{ const l=document.getElementById('rkV926hList'); return l? !window.__h.vis(l):false; }"), st_c['foldOpen'])
    pg.click('#rkV926HanaCard .rk916-foldhd'); pg.wait_for_timeout(350)
    st_o = card_state(pg)
    check('한 번 더 탭 → 펼침', st_o['foldOpen'] is True and pg.evaluate("()=>window.__h.vis(document.getElementById('rkV926hList'))"), st_o['foldOpen'])

    # 폼 열기
    pg.click('#rkV926hEdit'); pg.wait_for_timeout(600)
    fst = pg.evaluate("""()=>{ const f=document.getElementById('rkV926hForm'); const ids=['name','ceo','chair','bizNo','tel','mobile','hours','addr','spec','intro'];
      const vals={}; ids.forEach(k=>{ const e=document.getElementById('rkV926hF_'+k); vals[k]= e?e.value:null; });
      const txt=f?f.innerText:''; return {open: f? !f.hidden:false, vals:vals, hasAcct: /계좌|비밀번호/.test(txt.replace(/계좌번호·비밀번호 칸은 없어요/g,'')), sw:document.documentElement.scrollWidth, over:window.__h.over(f), R:window.__h.R(f), sheetR:window.__h.R(f.querySelector('.rk926h-sheet')) }; }""")
    check('수정·저장 → 폼 열림 · 10개 칸 기본값 채움', fst['open'] and fst['vals']['name'] == '(주)하나전기' and fst['vals']['chair'] == '목진석' and fst['vals']['mobile'] == '010-2215-6150' and fst['vals']['bizNo'] == '631-81-02719' and fst['vals']['intro'], fst['vals'])
    check('폼에 계좌번호·비밀번호 입력칸 없음', (not fst['hasAcct']) and pg.locator('#rkV926hForm input, #rkV926hForm textarea').count() == 10)
    check('폼 열림 가로 넘침 0 · 시트 화면 안', len(fst['over']) == 0 and fst['sw'] == 412 and fst['sheetR']['w'] <= 412, fst)

    # 값 수정
    TEST = {
        'chair': '목진석 (수정 확인)',
        'mobile': '010-2215-7777',
        'tel': '031-271-0482',
        'hours': '월~토 09:00 – 19:00 · 일요일 휴무',
        'intro': '레키폼 저장 시험 문구입니다.\n둘째 줄 소개 문구도 바뀌어요.'
    }
    pg.fill('#rkV926hF_chair', TEST['chair'])
    pg.fill('#rkV926hF_mobile', TEST['mobile'])
    pg.fill('#rkV926hF_hours', TEST['hours'])
    pg.fill('#rkV926hF_intro', TEST['intro'])
    pg.wait_for_timeout(250)
    pg.evaluate("()=>{ const b=document.getElementById('rkV926hFormBody'); if(b) b.scrollTop=0; }")
    pg.wait_for_timeout(250)
    p02 = os.path.join(OUT, '02_myinfo_edit_modal_412.png')
    pg.screenshot(path=p02); SHOTS.append(p02); print('  SHOT ' + p02)

    pg.click('#rkV926hFormSave'); pg.wait_for_timeout(700)
    st_s = card_state(pg)
    saved_ls = None
    try: saved_ls = json.loads(st_s['ls'] or 'null')
    except Exception: saved_ls = None
    check('저장 → localStorage rk_rekiform_hanajungi_v1 기록', saved_ls is not None and saved_ls.get('chair') == TEST['chair'] and saved_ls.get('mobile') == TEST['mobile'] and saved_ls.get('hours') == TEST['hours'] and saved_ls.get('intro') == TEST['intro'], saved_ls)
    check('저장 → 폼 닫힘 · 카드 즉시 갱신 · 토스트', (st_s['api']['formOpen'] is False) and ('목진석 (수정 확인)' in st_s['text']) and ('010-2215-7777' in st_s['text']) and ('저장' in st_s['api']['lastToast']), {'toast': st_s['api']['lastToast'], 'text': st_s['text'][:200]})

    # 새로고침 유지
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(1700); pg.evaluate(HELP)
    open_profile(pg)
    st_r = card_state(pg)
    check('새로고침 후 저장값 유지 (카드)', st_r['exists'] and st_r['vis'] and st_r['api']['saved'] and ('목진석 (수정 확인)' in st_r['text']) and ('010-2215-7777' in st_r['text']) and ('월~토 09:00 – 19:00 · 일요일 휴무' in st_r['text']), st_r['text'][:220])
    errs_ok('본인 412 저장·새로고침', errs, pg, 412)

    # hanajungi 페이지 실제 반영
    hp = ctx.new_page()
    herrs = {'page': [], 'console': []}
    hp.on('pageerror', lambda e: herrs['page'].append(str(e)[:300]))
    hp.on('console', lambda m: herrs['console'].append(m.text[:300]) if m.type == 'error' else None)
    hp.goto(HANA, wait_until='domcontentloaded'); hp.wait_for_timeout(1500); hp.evaluate(HELP)
    hs = hp.evaluate("""()=>{ const q=(s)=>{ const e=document.querySelector(s); return e? e.textContent.replace(/\\s+/g,' ').trim() : null; };
      const cal=document.querySelector('.call-sub');
      return { saved: document.documentElement.getAttribute('data-rkf-saved'), title: document.title,
        chair: q('[data-rkf="chair"]'), mobileTxt: q('[data-rkf="mobile"]'), mobileHref: cal?cal.getAttribute('href'):null, mobileAria: cal?cal.getAttribute('aria-label'):null,
        hoursMain: q('[data-rkf="hoursMain"]'), hoursSub: q('[data-rkf="hoursSub"]'), hoursFull: q('[data-rkf="hoursFull"]'), hoursFullSub: q('[data-rkf="hoursFullSub"]'),
        intro: q('[data-rkf="intro"]'), introBr: document.querySelectorAll('[data-rkf="intro"] br').length,
        tel: q('[data-rkf="tel"]'), telHref: document.querySelector('.call-main').getAttribute('href'), name: q('.brand-name'),
        addrFull: q('[data-rkf="addrFull"]'), specFull: q('[data-rkf="specFull"]'), tags: [...document.querySelectorAll('[data-rkf="tags"] li')].map(x=>x.textContent.trim()),
        sw: document.documentElement.scrollWidth, over: window.__h.over(), errs: window.__rkfState ? 0 : 1 }; }""")
    check('hanajungi/index.html 저장값 자동 덮어쓰기 (회장·출장전화·영업시간·소개 2줄)', hs['saved'] == '1' and hs['chair'] == TEST['chair'] and hs['mobileTxt'] == TEST['mobile'] and hs['mobileHref'] == 'tel:01022157777' and '010-2215-7777' in (hs['mobileAria'] or '') and hs['hoursMain'] == '월~토 09:00 – 19:00' and hs['hoursSub'] == '일요일 휴무 · 방문접수 / 출장' and hs['hoursFull'] == '월~토 09:00 – 19:00' and hs['hoursFullSub'] == '일요일 휴무 · 방문접수 / 출장' and '레키폼 저장 시험 문구입니다.' in hs['intro'] and '둘째 줄 소개 문구도 바뀌어요.' in hs['intro'] and hs['introBr'] == 1, hs)
    check('hanajungi 기본 항목 유지 (대표전화·상호·주소·전문분야 6개)', hs['tel'] == '031-271-0482' and hs['telHref'] == 'tel:0312710482' and hs['name'] == '(주)하나전기' and '호매실로90번길 24 프리마비즈타워 441호' in (hs['addrFull'] or '') and len(hs['tags']) == 6, hs)
    check('hanajungi 반영 후 가로 넘침 0 · pageerror 0 · console.error 0', hs['sw'] == 412 and len(hs['over']) == 0 and not herrs['page'] and not [e for e in herrs['console'] if 'ERR_FAILED' not in e and 'net::ERR' not in e and 'Failed to load resource' not in e], {'sw': hs['sw'], 'over': hs['over'], 'page': herrs['page'], 'con': herrs['console']})
    # 03 캡처 — 연락처(문의·상담 안내) 영역: 바뀐 출장전화·회장·영업시간이 한 화면에
    hp.evaluate("()=>{ document.documentElement.style.scrollBehavior='auto'; const c=document.getElementById('contact'); if(c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY); }")
    hp.wait_for_timeout(700)
    p03 = os.path.join(OUT, '03_hanajungi_synced_412.png')
    hp.screenshot(path=p03); SHOTS.append(p03); print('  SHOT ' + p03)

    # 실시간(storage 이벤트): 다른 탭에서 저장 → 열려 있는 hanajungi 페이지 즉시 반영
    pg.evaluate("()=>{ window.__rkV926Hana.tick(); }")
    pg.click('#rkV926hEdit'); pg.wait_for_timeout(500)
    pg.fill('#rkV926hF_mobile', '010-2215-8888')
    pg.click('#rkV926hFormSave'); pg.wait_for_timeout(900)
    live_mob = hp.evaluate("()=>{ const e=document.querySelector('[data-rkf=\"mobile\"]'); return e? e.textContent.trim():null; }")
    check('다른 탭 저장 → 열려 있는 hanajungi 페이지 즉시 반영(storage)', live_mob == '010-2215-8888', live_mob)

    # 기본값 복원 (2회 확인)
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{ const c=document.getElementById('rkV926HanaCard'); if(c) c.scrollIntoView({block:'start'}); }")
    pg.click('#rkV926hReset'); pg.wait_for_timeout(350)
    st_a = card_state(pg)
    btn1 = pg.evaluate("()=>document.getElementById('rkV926hReset').textContent")
    check('기본값 복원 1차 탭 → 무장(한 번 더) · 아직 저장값 유지', st_a['ls'] is not None and '한 번 더' in btn1, {'btn': btn1, 'ls': bool(st_a['ls'])})
    pg.click('#rkV926hReset'); pg.wait_for_timeout(500)
    st_reset = card_state(pg)
    check('2차 탭 → 기본값 복원 (localStorage 삭제 · 카드 기본값)', (st_reset['ls'] is None) and st_reset['api']['saved'] is False and ('010-2215-6150' in st_reset['text']) and ('목진석' in st_reset['text']) and ('010-2215-7777' not in st_reset['text']) and ('기본값으로 되돌렸어요' in st_reset['api']['lastToast']), {'ls': st_reset['ls'], 'toast': st_reset['api']['lastToast'], 'text': st_reset['text'][:200]})
    hp.wait_for_timeout(500)
    hd = hp.evaluate("""()=>{ const q=(s)=>{ const e=document.querySelector(s); return e? e.textContent.trim(): null; }; return { saved: document.documentElement.getAttribute('data-rkf-saved'), chair:q('[data-rkf="chair"]'), mobile:q('[data-rkf="mobile"]'), href:document.querySelector('.call-sub').getAttribute('href'), hours:q('[data-rkf="hoursFull"]'), intro:q('[data-rkf="intro"]') }; }""")
    check('복원 → hanajungi 페이지도 기본값으로 복귀', hd['saved'] == '0' and hd['chair'] == '목진석' and hd['mobile'] == '010-2215-6150' and hd['href'] == 'tel:01022156150' and hd['hours'] == '월~토 08:00 – 18:00' and '출장전문부터 인테리어전기까지' in (hd['intro'] or ''), hd)
    errs_ok('본인 412 복원 후', errs, pg, 412)
    hp.close()
    ctx.close()

    print('── C. hanajungi 기본(저장 전) — 출장전화 010-2215-6150 · 010-4431 없음')
    ctx, pg, errs = mk(br, 412, 915, 'guest')
    pg.goto(HANA, wait_until='domcontentloaded'); pg.wait_for_timeout(1400); pg.evaluate(HELP)
    hd0 = pg.evaluate("""()=>{ const q=(s)=>{ const e=document.querySelector(s); return e? e.textContent.replace(/\\s+/g,' ').trim(): null; };
      return { saved: document.documentElement.getAttribute('data-rkf-saved'), mobile:q('[data-rkf="mobile"]'), href:document.querySelector('.call-sub').getAttribute('href'), aria:document.querySelector('.call-sub').getAttribute('aria-label'),
        hasOld: document.documentElement.innerHTML.indexOf('4431') >= 0, hasOldTel: document.documentElement.innerHTML.indexOf('44316150') >= 0,
        title: document.title, sw:document.documentElement.scrollWidth, over:window.__h.over(), h1: q('#hero-title'), lead: q('[data-rkf="intro"]'), leadBr: document.querySelectorAll('[data-rkf="intro"] br').length,
        tags: [...document.querySelectorAll('[data-rkf="tags"] li')].map(x=>x.textContent.trim()).join(' · ') }; }""")
    check('기본 출장전화 010-2215-6150 · tel:01022156150', hd0['saved'] == '0' and hd0['mobile'] == '010-2215-6150' and hd0['href'] == 'tel:01022156150' and '010-2215-6150' in (hd0['aria'] or ''), hd0)
    check('옛 번호 010-4431-6150 완전 제거', (not hd0['hasOld']) and (not hd0['hasOldTel']), hd0)
    check('기본 화면 렌더 그대로 (제목·소개·전문분야 6개 · 넘침 0)', hd0['title'].startswith('(주)하나전기 | 전기공사 출장전문·누전·승압·증설·조명·인테리어전기') and '출장전문부터 인테리어전기까지' in (hd0['lead'] or '') and hd0['leadBr'] == 1 and len(hd0['tags'].split(' · ')) == 6 and hd0['sw'] == 412 and len(hd0['over']) == 0, hd0)
    errs_ok('hanajungi 기본 412', errs, pg, 412)
    ctx.close()

    print('── D. 규격 360×700 · 1280×720 (본인) — 카드/폼/영상/폼 닫기 LIFO')
    for (w, h) in ((360, 700), (1280, 720)):
        ctx, pg, errs = mk(br, w, h, 'owner')
        open_profile(pg)
        st = card_state(pg)
        check('[%d] 카드 표시 · 펼침 · 화면 안' % w, st['exists'] and st['vis'] and st['foldOpen'] is True and st['R']['x'] >= -1 and st['R']['r'] <= w + 1, st['R'])
        errs_ok('[%d 내 정보]' % w, errs, pg, w)
        pg.evaluate("()=>{ document.documentElement.style.scrollBehavior='auto'; const c=document.getElementById('rkV926HanaCard'); if(c) c.scrollIntoView({block:'start'}); }"); pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT_EXTRA, 'card_%d.png' % w))
        pg.click('#rkV926hEdit'); pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT_EXTRA, 'form_%d.png' % w))
        fm = pg.evaluate("()=>{ const f=document.getElementById('rkV926hForm'); const sh=f.querySelector('.rk926h-sheet'); return { open: !f.hidden, over: window.__h.over(f), sw: document.documentElement.scrollWidth, sh: window.__h.R(sh), inputs:[...f.querySelectorAll('.rk926h-inp')].map(e=>window.__h.R(e)) }; }")
        check('[%d] 폼 열림 · 가로 넘침 0 · 칸 화면 안' % w, fm['open'] and len(fm['over']) == 0 and fm['sw'] == w and fm['sh']['x'] >= -1 and fm['sh']['r'] <= w + 1 and all(i['x'] >= 0 and i['r'] <= w + 1 for i in fm['inputs']), fm)
        errs_ok('[%d 폼]' % w, errs, pg, w)
        # 뒤로가기 LIFO 닫힘 (폼의 ← 버튼)
        pg.click('#rkV926hFormBack'); pg.wait_for_timeout(600)
        check('[%d] 폼 ← 닫기 → 닫힘' % w, pg.evaluate("()=>document.getElementById('rkV926hForm').hidden && !window.__rkV926Hana.state().formOpen"), pg.evaluate("()=>window.__rkV926Hana.state().formOpen"))
        # 15초 영상
        pg.click('#rkV926hVideo'); pg.wait_for_timeout(700)
        vd = pg.evaluate("()=>{ const m=document.getElementById('rkV926hVideoModal'); const v=document.getElementById('rkV926hVideoEl'); return { open: !m.hidden, src: v? v.getAttribute('src'):null, readyState: v?v.readyState:-1, over: window.__h.over(m), sw: document.documentElement.scrollWidth, vR: window.__h.R(v), mR: window.__h.R(m) }; }")
        check('[%d] 🎬 15초 영상 보기 → 모달 · 한전기 영상 연결 · 넘침 0' % w, vd['open'] and vd['src'] == 'hanajungi/hanajungi_promo_15s.mp4' and len(vd['over']) == 0 and vd['sw'] == w and vd['vR']['x'] >= -1 and vd['vR']['r'] <= w + 1, vd)
        pg.click('#rkV926hVideoBack'); pg.wait_for_timeout(500)
        check('[%d] 영상 ← 닫기 → 닫힘' % w, pg.evaluate("()=>document.getElementById('rkV926hVideoModal').hidden && !window.__rkV926Hana.state().videoOpen"))
        errs_ok('[%d 영상]' % w, errs, pg, w)
        # 페이지 열기 링크
        href = pg.get_attribute('#rkV926hOpen', 'href')
        check('[%d] 🌐 페이지 열기 → hanajungi/index.html (새 탭)' % w, href == 'hanajungi/index.html' and pg.get_attribute('#rkV926hOpen', 'target') == '_blank', href)
        ctx.close()

    br.close()

okN = sum(1 for x in R if x['ok'])
print('\n=== RESULT %d/%d PASS ===' % (okN, len(R)))
with open(RESULT, 'w', encoding='utf-8') as f:
    json.dump({'pass': okN, 'total': len(R), 'results': R, 'shots': SHOTS}, f, ensure_ascii=False, indent=1)
print('RESULT', RESULT)
