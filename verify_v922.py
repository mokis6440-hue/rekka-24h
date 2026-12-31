#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""verify_v922.py — v922 정리 묶음 (166 · 167 · 168 · 169) 로컬 검증
   412×915 · 360×700 · 1280×720 / pageerror 0 · console.error 0 · 가로 넘침 0
   외부 요청은 전부 모의 응답(실과금 0) · 로컬 파일만 읽는다.
"""
import os, sys, json, time, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v922_work/tmp')
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
SHOT_DIR = os.path.join(HERE, 'shots', 'v922_preview')
os.makedirs(SHOT_DIR, exist_ok=True)
os.makedirs(os.environ['TMPDIR'], exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True; allow_reuse_address = True
    def handle_error(self, *a): pass
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=922verify' % PORT

UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}

def handle(route):
    req = route.request; url = req.url
    if url.startswith('http://127.0.0.1'): return route.continue_()
    if req.method == 'OPTIONS': return route.fulfill(status=204, headers=CORS_H, body='')
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
        body=json.dumps({'ok': True, 'items': [], 'count': 0, 'total': 0, 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none',
                         'command': '', 'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False}, ensure_ascii=False))

INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.setItem('rk_admin_key_v1','4984');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
        "localStorage.removeItem('rk816l_perm_later_v1');localStorage.removeItem('rk920_saved_v1');"
        "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")

def mk(br, w, h, extra='', perms=None):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3345, 'longitude': 126.8634},
                         permissions=(['geolocation'] if perms is None else perms), locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT + "\n" + extra)
    ctx.route('**/*', handle)
    errs = []
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1400)
    return ctx, pg, errs

RES = []
def check(name, ok, detail=None):
    RES.append({'name': name, 'ok': bool(ok), 'detail': detail})
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ('  :: ' + str(detail)[:420])), flush=True)

def shot(pg, fname):
    p = os.path.join(SHOT_DIR, fname)
    pg.screenshot(path=p)
    print('SHOT ' + p, flush=True)
    return p

MYINFO_JS = r"""()=>{
  const conn = document.getElementById('rk916Conn');
  const r = conn.getBoundingClientRect(); const cs = getComputedStyle(conn);
  const em = conn.querySelector('.rk916-hd em'); const er = em.getBoundingClientRect();
  const rg = document.createRange(); rg.selectNodeContents(em); const tr = rg.getBoundingClientRect();
  const rows = [...conn.querySelectorAll('.rk916-connrow')].map(b=>{const q=b.getBoundingClientRect(); return {k:b.getAttribute('data-conn'), x:Math.round(q.x), y:Math.round(q.y), w:Math.round(q.width), h:Math.round(q.height), r:Math.round(q.right),
     sw:b.scrollWidth, cw:b.clientWidth, lbSW:(b.querySelector('.rk916-connlb')||{}).scrollWidth, lbCW:(b.querySelector('.rk916-connlb')||{}).clientWidth};});
  const folds = [...document.querySelectorAll('#rkHubHubBody > .rk916-fold')].map(c=>{const q=c.getBoundingClientRect(); const hd=c.querySelector('.rk916-foldhd'); const hq=hd?hd.getBoundingClientRect():null;
     return {k:c.getAttribute('data-rk916-fold'), open:c.classList.contains('is-open'), h:Math.round(q.height), txt: hd?hd.innerText.replace(/\s+/g,' ').trim():''};});
  const body = document.getElementById('rkHubHubBody');
  const allTxt = body.innerText.replace(/\s+/g,' ');
  return {vw: innerWidth, sw: document.documentElement.scrollWidth, conn:{x:Math.round(r.x), w:Math.round(r.width), r:Math.round(r.right), h:Math.round(r.height), padL:cs.paddingLeft, padR:cs.paddingRight},
    em:{txt:em.textContent.trim(), r:Math.round(er.right), tr:Math.round(tr.right), sw:em.scrollWidth, cw:em.clientWidth, connR:Math.round(r.right), fs:getComputedStyle(em).fontSize},
    rows, folds, permsEl: !!document.getElementById('rk101Perms'), permChips: document.querySelectorAll('.rkhub-perm, .rkhub-perms').length,
    dupPerm: /마이크\s*허용/.test(allTxt) || /위치\s*허용/.test(allTxt) || /카메라\s*허용/.test(allTxt),
    connVisible: !!(conn && conn.getBoundingClientRect().height > 30), connOpen: !conn.classList.contains('rk916-fold'),
    bodyH: body.scrollHeight, vh: innerHeight, foldCnt: folds.length, text: allTxt.slice(0,260)};
}"""

def run_myinfo_166(br):
    print('\n== A. 412×915 — 166 내 정보 (6박스 · 4칸 온전 · 중복 0 · 소분류 접힘) ==', flush=True)
    P = '[A 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
        pg.wait_for_function("()=>{ const c=document.getElementById('rk916Conn'); const p=document.getElementById('rk101Profile'); return p && !p.hidden && c && c.querySelectorAll('.rk916-connrow').length===6; }", timeout=9000)
        pg.wait_for_timeout(900)
        m = pg.evaluate(MYINFO_JS)
        rws = m['rows']
        row1 = [x for x in rws if x['y'] == rws[0]['y']]; row2 = [x for x in rws if x['y'] != rws[0]['y'] and abs(x['y'] - rws[3]['y']) < 2] if len(rws) >= 6 else []
        check(P + '166-1 필수 연결 6칸 = 위 3칸 + 아래 3칸(2줄×3열) 컴팩트 박스', len(rws) == 6 and len(row1) == 3 and len(row2) == 3 and row2[0]['y'] > row1[0]['y'] + 30, rws)
        check(P + '166-2 좌우 여백 줄여 꽉 채움(박스 폭 100px↑ · 카드 안쪽 좌우 8px) · 박스 안 글자 잘림 0',
              all(x['w'] >= 100 and x['h'] >= 62 and x['sw'] <= x['cw'] + 1 for x in rws) and m['conn']['padL'] == '8px' and m['conn']['padR'] == '8px'
              and (rws[-1]['r'] >= m['conn']['r'] - 12), (rws[:1], rws[-1:], m['conn']))
        check(P + '166-3 «가입 필수 4칸» 끝 잘림 0 (머리줄 오른쪽 여유 ≥ 6px · 글자 폭이 상자 안)',
              m['em']['sw'] <= m['em']['cw'] + 1 and m['em']['tr'] <= m['conn']['r'] - 6 and m['em']['txt'] == '가입 필수 4칸', m['em'])
        check(P + '166-4 프로필 카드 안 중복 권한 3칩(마이크 허용·위치 허용·카메라 허용) 삭제',
              (not m['permsEl']) and m['permChips'] == 0 and (not m['dupPerm']), (m['permsEl'], m['permChips'], m['dupPerm']))
        check(P + '166-5 중요 항목(6박스)은 기본 펼침 유지', m['connVisible'] and m['connOpen'], (m['connVisible'], m['connOpen']))
        foldd = m['folds']
        need = ['내 서류함', '세무 알림함', '내 프로필', '프로필 아바타', '보유 차량 · 사업자', '피드백 · 불편사항', '연락처 · 내 기록', '화면 설정']
        names = [f['k'] for f in foldd]
        check(P + '166-6 부가 소분류 기본 접기(제목 줄만 · 펼치기 버튼) — ' + '/'.join(need[:4]),
              all(x in names for x in need) and all((not f['open']) and f['h'] <= 76 and ('펼치기' in f['txt'] or '접기' in f['txt']) for f in foldd) and len(foldd) >= 10, foldd[:6])
        # 펼치기 → 누르면 펼쳐진다
        pg.evaluate("()=>{ const b=[...document.querySelectorAll('#rkHubHubBody .rk916-foldhd')].find(h=>/내 서류함/.test(h.textContent)); b && b.click(); }")
        pg.wait_for_timeout(400)
        m2 = pg.evaluate("()=>{ const c=document.getElementById('rk916DocsCard'); const q=c.getBoundingClientRect(); return {open:c.classList.contains('is-open'), h:Math.round(q.height), txt:c.innerText.replace(/\\s+/g,' ').slice(0,60), other:(document.getElementById('rk916TaxCard')||{className:''}).className}; }")
        check(P + '166-7 «내 서류함» 제목 줄 1탭 → 펼쳐짐(높이 76px↑ · 내용 보임) · 다른 소분류는 그대로 접힘', m2['open'] and m2['h'] > 90 and '내 서류함' in m2['txt'] and 'is-open' not in m2['other'], m2)
        pg.evaluate("()=>{ const b=[...document.querySelectorAll('#rkHubHubBody .rk916-foldhd')].find(h=>/내 서류함/.test(h.textContent)); b && b.click(); }")
        pg.wait_for_timeout(300)
        m3 = pg.evaluate("()=>{ const c=document.getElementById('rk916DocsCard'); return {open:c.classList.contains('is-open'), h:Math.round(c.getBoundingClientRect().height)}; }")
        check(P + '166-8 한 번 더 누르면 다시 접힘', (not m3['open']) and m3['h'] <= 76, m3)
        check(P + '166-9 412 가로 넘침 0 · pageerror 0 · console.error 0', m['sw'] <= m['vw'] + 1 and len(errs) == 0, (m['sw'], m['vw'], errs[:4]))
        # 펼침 상태(접힘 기본)를 화면에 보이게 다시 6박스 기본 상태로 (위에서 되돌림)
        shot(pg, '01_myinfo_6box_412.png')
    finally:
        ctx.close()

    print('\n== B. 360×700 · 1280×720 — 166 내 정보 ==', flush=True)
    for (w, h, fn) in [(360, 700, '02_myinfo_6box_360.png'), (1280, 720, None)]:
        P = '[B %d] ' % w
        ctx, pg, errs = mk(br, w, h)
        try:
            pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
            pg.wait_for_function("()=>{ const c=document.getElementById('rk916Conn'); const p=document.getElementById('rk101Profile'); return p && !p.hidden && c && c.querySelectorAll('.rk916-connrow').length===6; }", timeout=9000)
            pg.wait_for_timeout(900)
            m = pg.evaluate(MYINFO_JS)
            rws = m['rows']
            r1 = [x for x in rws if x['y'] == rws[0]['y']]; r2 = [x for x in rws if x['y'] == rws[3]['y']] if len(rws) >= 6 else []
            ok3 = len(rws) == 6 and len(r1) == 3 and len(r2) == 3 and r2[0]['y'] > r1[0]['y'] + 25
            okfit = all(x['sw'] <= x['cw'] + 1 and x['r'] <= m['conn']['r'] - 6 for x in rws) and m['em']['sw'] <= m['em']['cw'] + 1 and m['em']['tr'] <= m['conn']['r'] - 6
            check(P + '166-10 %d — 3×2 박스 유지 · 글자 잘림 0 · «가입 필수 4칸» 온전 · 가로 넘침 0' % w,
                  ok3 and okfit and m['sw'] <= m['vw'] + 1 and (not m['dupPerm']) and m['foldCnt'] >= 10,
                  {'rows': rws[:6], 'em': m['em'], 'sw': m['sw'], 'vw': m['vw']})
            check(P + '166-11 %d — pageerror 0 · console.error 0' % w, len(errs) == 0, errs[:4])
            if fn: shot(pg, fn)
        finally:
            ctx.close()

def run_studio_168(br):
    print('\n== C. 412×915 — 168① 제작소 영상·이미지 칩 글자 잘림 0 ==', flush=True)
    P = '[C 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        pg.evaluate("()=>{ window.__rkV920.open('video'); }")
        pg.wait_for_timeout(900)
        chk = pg.evaluate(r"""()=>{ const list=[...document.querySelectorAll('#rkV920App .rk920-ex')].filter(b=>b.getBoundingClientRect().width>1);
          const bad=list.filter(b=>b.scrollWidth>b.clientWidth+1 || /…/.test(b.textContent));
          const full=list.some(b=>b.textContent.trim()==='바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사');
          return {n:list.length, bad:bad.map(b=>b.textContent.trim().slice(0,40)), full, sample:list.slice(0,3).map(b=>b.textContent.trim())}; }""")
        check(P + '168-1 영상 탭 예시 칩 = 글자 잘림 0 · 말줄임 없음 · «바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사» 전체 표시', chk['n'] == 3 and len(chk['bad']) == 0 and chk['full'], chk)
        shot(pg, '03_studio_video_chips_412.png')
        # 칩 1탭 → 프롬프트 전체 입력
        pg.evaluate("()=>{ const b=[...document.querySelectorAll('#rkV920App .rk920-ex')].find(b=>/바퀴 4개/.test(b.textContent)); b && b.click(); }")
        pg.wait_for_timeout(400)
        pv = pg.evaluate("()=>document.getElementById('rkV920PromptVideo').value")
        check(P + '168-1b 예시 칩 1탭 → 프롬프트에 전체 문장 입력', pv == '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사', pv)
        # 이미지 탭 칩
        pg.evaluate("()=>{ window.__rkV920.setTab('image'); }")
        pg.wait_for_timeout(500)
        chk2 = pg.evaluate(r"""()=>{ const list=[...document.querySelectorAll('#rkV920App .rk920-ex')].filter(b=>b.getBoundingClientRect().width>1);
          const bad=list.filter(b=>b.scrollWidth>b.clientWidth+1 || /…/.test(b.textContent));
          const r=list.map(b=>{const q=b.getBoundingClientRect(); return {r:Math.round(q.right), t:b.textContent.trim().slice(0,24)};});
          return {n:list.length, bad:bad.length, out:r.filter(x=>x.r>innerWidth), sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '168-1c 이미지 탭 예시 칩도 글자 잘림 0 · 화면 밖 넘침 0', chk2['n'] >= 1 and chk2['bad'] == 0 and len(chk2['out']) == 0 and chk2['sw'] <= chk2['vw'] + 1, chk2)

        # ── 168② 아바타/결과 삭제 2회 확인 안내 — 가시성 · 유지 시간(9초) ──
        pg.evaluate("()=>{ window.__rkV920.setTab('video'); }")
        pg.wait_for_timeout(400)
        pg.fill('#rkV920PromptVideo', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사')
        pg.evaluate("()=>{ window.__rkV920.generate('video'); }")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>{ window.__rkV920.finishNow(); }")
        pg.wait_for_timeout(700)
        armed = pg.evaluate("()=>{ const b=document.querySelector('#rkV920ResultVideo [data-v920-act=\"del\"]'); if(!b) return null; b.click(); return true; }")
        pg.wait_for_timeout(500)
        d1 = pg.evaluate(r"""()=>{ const b=document.querySelector('#rkV920ResultVideo [data-v920-act="del"]'); const r=b.getBoundingClientRect(); const cs=getComputedStyle(b); const vr=b.closest('#rkV920App').getBoundingClientRect();
            return {txt:b.textContent.replace(/\s+/g,' ').trim(), arm:b.classList.contains('is-arm'), bg:cs.backgroundColor, fs:cs.fontSize, h:Math.round(r.height), vis:(r.width>1&&r.height>1&&r.bottom>0&&r.top<innerHeight), toast:(window.__rkV920.state().lastToast||{}).text||''}; }""")
        check(P + '168-2 결과 삭제 1번째 → 빨간 «한 번 더 누르면 삭제돼요 · 9초 안에» 무장 · 화면 안에 보임(높이 54px↑ · 빨간색)',
              d1['arm'] and '한 번 더' in d1['txt'] and d1['bg'] in ('rgb(239, 68, 68)', 'rgb(220, 38, 38)') and d1['h'] >= 54 and d1['vis'], d1)
        check(P + '168-2b 무장 안내 토스트도 4초 넘게 유지되도록 긴 문구로 표시', '한 번 더' in d1['toast'] and '9초' in d1['toast'], d1['toast'])
        pg.wait_for_timeout(4300)
        d2 = pg.evaluate("()=>({armed: !!window.__rkV920.state().result.video.deleteArmed, txt:(document.querySelector('#rkV920ResultVideo [data-v920-act=\"del\"]')||{}).textContent||''})")
        check(P + '168-2c 4.3초 지나도 아직 무장 유지(기존 3.6초 → 9초로 늘림)', d2['armed'] and '한 번 더' in d2['txt'], d2)
        pg.click('#rkV920ResultVideo [data-v920-act="del"]')
        pg.wait_for_timeout(500)
        d3 = pg.evaluate("()=>({res: window.__rkV920.state().result.video, deleted: window.__rkV920.state().stats.deleted})")
        check(P + '168-2d 2번째 누르면 결과 삭제', d3['res'] is None and d3['deleted'] >= 1, d3)
        # 보관함 삭제 무장 표시
        pg.evaluate("()=>{ const r=window.__rkV920.state().result.video; }")
        pg.evaluate("()=>{ window.__rkV920.setTab('video'); }")
        pg.wait_for_timeout(200)
        pg.fill('#rkV920PromptVideo', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사')
        pg.evaluate("()=>{ window.__rkV920.generate('video'); }")
        pg.wait_for_timeout(400); pg.evaluate("()=>{ window.__rkV920.finishNow(); }"); pg.wait_for_timeout(500)
        pg.evaluate("()=>{ window.__rkV920.saveResult('video'); }"); pg.wait_for_timeout(300)
        pg.evaluate("()=>{ window.__rkV920.setTab('saved'); }"); pg.wait_for_timeout(500)
        s1 = pg.evaluate("()=>{ const b=document.querySelector('#rkV920SavedList [data-v920-sact=\"del\"]'); if(!b) return null; b.click(); return b.textContent; }")
        pg.wait_for_timeout(400)
        s2 = pg.evaluate(r"""()=>{ const b=document.querySelector('#rkV920SavedList [data-v920-sact="del"]'); if(!b) return null; const cs=getComputedStyle(b); return {txt:b.textContent.replace(/\s+/g,' ').trim(), arm:b.classList.contains('is-arm'), bg:cs.backgroundColor, h:Math.round(b.getBoundingClientRect().height)}; }""")
        check(P + '168-2e 보관함 삭제 무장도 «한 번 더 누르면 삭제» 빨간 강조(펄스)로 보임', s2 and s2['arm'] and '한 번 더' in s2['txt'] and s2['bg'] in ('rgb(239, 68, 68)', 'rgb(220, 38, 38)'), (s1, s2))
        pg.wait_for_timeout(4200)
        s3 = pg.evaluate("()=>({arm:window.__rkV920.state().savedArm})")
        check(P + '168-2f 보관함 무장도 4.2초 뒤 유지', bool(s3['arm']), s3)
        check(P + '168-2g 제작소 pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

    print('\n== C2. 360×700 · 1280×720 — 168① 칩 넘침 0 ==', flush=True)
    for (w, h) in [(360, 700), (1280, 720)]:
        ctx, pg, errs = mk(br, w, h)
        try:
            pg.evaluate("()=>{ window.__rkV920.open('video'); }"); pg.wait_for_timeout(800)
            c = pg.evaluate(r"""()=>{ const list=[...document.querySelectorAll('#rkV920App .rk920-ex')].filter(b=>b.getBoundingClientRect().width>1);
              const bad=list.filter(b=>b.scrollWidth>b.clientWidth+1 || b.getBoundingClientRect().right>innerWidth).length;
              return {n:list.length, bad, sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
            check('[C2 %d] 168-1 칩 잘림 0 · 가로 넘침 0 · 오류 0' % w, c['n'] >= 3 and c['bad'] == 0 and c['sw'] <= c['vw'] + 1 and len(errs) == 0, (c, errs[:3]))
        finally:
            ctx.close()

def run_lifo_later_cctv(br):
    print('\n== D. 412×915 — 168③ ≡전체 → 통합 제작소 LIFO 복귀 · 167 옛 관제/삭제 항목 ==', flush=True)
    P = '[D 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        r = pg.evaluate("()=>window.__rk823.openAll()")
        pg.wait_for_timeout(600)
        a0 = pg.evaluate(r"""()=>{ const a=document.getElementById('rk823All'); const tiles=[...a.querySelectorAll('.rk823-tile')].map(b=>b.innerText.replace(/\s+/g,' ').trim()); return {open:!a.hidden, n:tiles.length, old:tiles.filter(t=>/공개 라이브 전국관제|전국 관제 지도|바로출동 지도|^.*전국 관제 상황실$|^📡 전국 관제$/.test(t)), hasOld:(/공개 라이브 전국관제|전국 관제 지도|바로출동 지도/.test(a.innerText)), stack:window.__talk.rkStack.map(x=>x.key)}; }""")
        check(P + '≡ 전체 120칸 · 옛 전국관제/바로출동 지도 타일 0', a0['open'] and a0['n'] == 120 and len(a0['old']) == 0 and (not a0['hasOld']), a0)
        pg.evaluate("()=>{ const t=[...document.querySelectorAll('#rk823All .rk823-tile')].find(b=>/통합 제작소/.test(b.innerText)); t && t.click(); }")
        pg.wait_for_timeout(800)
        s1 = pg.evaluate("()=>({studio:window.__rkV920.state().open, allOpen:!document.getElementById('rk823All').hidden, stack:window.__talk.rkStack.map(x=>x.key)})")
        check(P + '168-3a ≡전체 «통합 제작소» 타일 → 제작소 열림 · ≡전체는 밑에 그대로(스택 rk823all → v920studio)', s1['studio'] and s1['allOpen'] and s1['stack'] == ['rk823all', 'v920studio'], s1)
        pg.go_back(); pg.wait_for_timeout(700)
        s2 = pg.evaluate("()=>({studio:window.__rkV920.state().open, allOpen:!document.getElementById('rk823All').hidden, stack:window.__talk.rkStack.map(x=>x.key)})")
        check(P + '168-3b 뒤로가기 1번 → 제작소 닫힘 · ≡전체 메뉴 그대로 복귀(LIFO)', (not s2['studio']) and s2['allOpen'] and s2['stack'] == ['rk823all'], s2)
        pg.go_back(); pg.wait_for_timeout(700)
        s3 = pg.evaluate("()=>({allOpen:!document.getElementById('rk823All').hidden, stack:window.__talk.rkStack.map(x=>x.key), view:window.__talk.state.view})")
        check(P + '168-3c 뒤로가기 한 번 더 → ≡전체 닫고 홈', (not s3['allOpen']) and s3['stack'] == [] and s3['view'] == 'home', s3)
        check(P + 'pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

    print('\n== E. 412×915 — 168⑤ 음성방 마이크 안내 «나중에» 후 반복 노출 금지 ==', flush=True)
    P = '[E 412] '
    ctx, pg, errs = mk(br, 412, 915, perms=[])
    try:
        pg.wait_for_timeout(600)
        pp = lambda: pg.evaluate("()=>({on: window.__rk816l.permIsOpen(), later: window.__rk816l.permLater(), title:(document.getElementById('rkpTitle')||{}).textContent})")
        pg.evaluate("()=>document.getElementById('micBtn').click()"); pg.wait_for_timeout(400); p1 = pp()
        check(P + '168-5a 마이크 권한 없음 → [톡으로 말하기] 누르면 마이크 안내 팝업', p1['on'] and p1['title'] == '마이크 권한이 필요해요', p1)
        pg.evaluate("()=>document.getElementById('rk816lPermLater').click()"); pg.wait_for_timeout(300); p2 = pp()
        check(P + '168-5b «나중에» → 팝업 닫힘 + «나중에» 선택 저장(mic:1)', (not p2['on']) and p2['later'].get('mic') == 1, p2)
        pg.evaluate("()=>document.getElementById('micBtn').click()"); pg.wait_for_timeout(600); p3 = pp()
        check(P + '168-5c 다시 눌러도 같은 마이크 안내가 또 뜨지 않는다(반복 노출 0)', p3['on'] is False, p3)
        pg.evaluate("()=>document.getElementById('photoBtn').click()"); pg.wait_for_timeout(400); p4 = pp()
        check(P + '168-5d 카메라 안내는 따로 그대로 동작(종류별 분리)', p4['on'] and p4['title'] == '카메라 권한이 필요해요', p4)
        check(P + '168-5e pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

    print('\n== F. 412×915 — 168⑥ CCTV 빈 화면 «↻ 다시 시도» 버튼 중복 제거 ==', flush=True)
    P = '[F 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        pg.evaluate("()=>{ try{ window.__talk.openGenuineCctv(''); }catch(e){} }")
        pg.wait_for_function("()=>{ const o=document.getElementById('rk900ListRe'); return !!(o && o.getBoundingClientRect().width>1); }", timeout=12000)
        pg.wait_for_timeout(600)
        c = pg.evaluate(r"""()=>{ const ov=document.getElementById('rk900ListOv');
          const btns=[...document.querySelectorAll('button')].filter(b=>/다시 시도/.test(b.textContent)&&b.getBoundingClientRect().width>1&&getComputedStyle(b).display!=='none').map(b=>b.id||b.className);
          const tiles=[...document.querySelectorAll('#cctv-room .rkc-rt .rkc-rt-st')].filter(x=>x.getBoundingClientRect().width>1).map(x=>x.textContent.trim());
          const reAll=(document.body.innerText.match(/↻\s*다시 시도/g)||[]).length;
          const full=document.body.innerText.replace(/\s+/g,' ');
          return {ov:!!ov && !ov.hidden, ovTxt: ov?ov.innerText.replace(/\s+/g,' '):'', btns, tiles, reAll, note:(document.getElementById('cctv-listnote')||{}).textContent||''}; }""")
        check(P + '168-6a 빈 화면에 «↻ 다시 시도» 버튼은 위 오버레이 1곳뿐(중복 버튼 0)', c['ov'] and c['btns'] == ['rk900ListRe'] and c['reAll'] == 1, c)
        check(P + '168-6b 4+1 각 칸·목록 안내줄에는 재시도 버튼 문구 반복 0(«목록 응답 지연» 안내만)', all(('다시 시도' not in t) and ('↻' not in t) for t in c['tiles']) and ('↻' not in c['note']) and ('다시 시도' not in c['note']), (c['tiles'], c['note']))
        check(P + '168-6c pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

def run_dispatch_169(br):
    print('\n== G. 412×915 · 360×700 — 168⑦ 출동접수 뒤로가기 홈 복귀 · 전화번호 겹침 0 · 169 옛 접수 구성 삭제 ==', flush=True)
    for (w, h) in [(412, 915), (360, 700)]:
        P = '[G %d] ' % w
        ctx, pg, errs = mk(br, w, h)
        try:
            pg.evaluate("()=>window.__talk.openView('home',{raw:''})")
            pg.wait_for_timeout(600)
            pg.evaluate("""()=>{ const c=[...document.querySelectorAll('.tr-pf-card')].find(x=>x.getAttribute('data-pf')==='wipdispatch'); if(c){ try{ window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('wipdispatch')); }catch(e){} c.classList.add('is-c'); c.click(); } }""")
            pg.wait_for_timeout(1500)
            o = pg.evaluate(r"""()=>{ const gn=document.getElementById('goNow'); const g=window.__goNow||{};
              const visTxt=document.body.innerText.replace(/\s+/g,' ');
              const telEls=[...document.querySelectorAll('a,button,div,span')].filter(e=>/1599-4984/.test(e.textContent||'') && e.children.length===0 && e.getBoundingClientRect().width>1 && e.getBoundingClientRect().height>0 && getComputedStyle(e).display!=='none').map(e=>{const q=e.getBoundingClientRect(); return {id:e.id, cls:String(e.className).slice(0,30), t:(e.textContent||'').trim().slice(0,20), x:Math.round(q.x), y:Math.round(q.y), r:Math.round(q.right), b:Math.round(q.bottom)};});
              return {rk67: window.__rk67.state(), gnOpen: !!g.open, gnHidden: gn?gn.hidden:null, stack: window.__talk.rkStack.map(x=>x.key), view: window.__talk.state.view,
                oldDom: {gnTop:!!document.querySelector('#goNow .gn-top'), gnBottom:!!document.querySelector('#goNow .gn-bottom'), gnSheet:!!document.getElementById('gnSheet'), gnChips:!!document.getElementById('gnChips'), gnSubmit:!!document.getElementById('gnSubmit'), gnTel:!!document.getElementById('gnTel')},
                telEls, sw: document.documentElement.scrollWidth, vw: innerWidth}; }""")
            check(P + '168-7a 출동접수 카드 1탭 → 현행 3:7(#rk67) 열림 · 스택 gn → rk67', o['rk67']['open'] and o['rk67']['stage'] == 0 and o['gnOpen'] and o['stack'][-2:] == ['gn', 'rk67'], (o['rk67'], o['stack']))
            check(P + '169-1 #goNow 안 옛 구성(바로출동 헤더·CCTV/증상칩/미니챗·옛 접수 카드) 실제 제거(DOM 0)', all(not v for v in o['oldDom'].values()), o['oldDom'])
            check(P + '168-7b 출동접수 화면에 전화번호(1599-4984) 겹침 0 — 옛 헤더 전화표시 제거', len(o['telEls']) == 0, o['telEls'])
            if w == 412: shot(pg, '04_dispatch_3to7_412.png')
            pg.go_back(); pg.wait_for_timeout(900)
            b = pg.evaluate("()=>({rk67: window.__rk67.state().open, gn: !!(window.__goNow&&window.__goNow.open), gnHidden: document.getElementById('goNow').hidden, stack: window.__talk.rkStack.map(x=>x.key), view: window.__talk.state.view, homeOn: (function(){ const h=document.querySelector('.tr-view[data-view=home]'); if(!h) return false; const r=h.getBoundingClientRect(); const cs=getComputedStyle(h); return cs.display!=='none' && cs.visibility!=='hidden' && r.width>100 && r.height>100; })(), sw: document.documentElement.scrollWidth, vw: innerWidth})")
            check(P + '168-7c 첫 화면에서 뒤로가기 1번 → 출동접수 닫고 홈 복귀(옛 바로출동 지도 잔존 0 · 스택 [])', (not b['rk67']) and (not b['gn']) and b['gnHidden'] and b['stack'] == [] and b['view'] == 'home' and b['homeOn'], b)
            check(P + '168-7d 홈에서 겹침·가로 넘침 0 · pageerror 0 · console.error 0', b['sw'] <= b['vw'] + 1 and len(errs) == 0, (b['sw'], errs[:4]))
            # 옛 24시 접수 버튼 DOM/핸들러 실제 제거
            old24 = pg.evaluate("()=>({go:!!document.getElementById('rk816sCallGo'), tel:!!document.getElementById('rk816sCall'), wrap:!!document.getElementById('rk816sCallWrap'), oldCells:(document.getElementById('rk816sCallWrap')||{children:[]}).querySelectorAll?.('.rk816s-call-tel,.rk816s-call-go')?.length ?? -1, bar:!!document.querySelector('#rk816sCallWrap .rk848-bar'), bodyHas:(/24시\\s*접수/.test(document.body.innerText))})")
            check(P + '169-2 옛 «24시 접수» 버튼(#rk816sCallGo · #rk816sCall) DOM·핸들러 삭제 · 홈 1599-4984 막대는 유지', (not old24['go']) and (not old24['tel']) and old24['wrap'] and old24['bar'] and old24['oldCells'] == 0 and (not old24['bodyHas']), old24)
        finally:
            ctx.close()

    print('\n== H. 412×915 — 169 옛 출동 멀티 세트(바로출동 지도 페이지)·rk817d 삭제 확인 ==', flush=True)
    P = '[H 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        h = pg.evaluate(r"""()=>{ const t=window.__talk; const rc=window.__rk817c;
          const res = { rk817d: typeof window.__rk817d, pages: (rc.mpages||[]).map(p=>p.key), hasNation:(typeof rc.openNation), homeSets: Object.keys((t.state&&t.HOME_SETS)||{}) };
          const ok = t.runHomeSet('dispatch');
          return Object.assign(res, {ok:ok, view: t.state.view, mm: t.mm?{n:t.mm.n, layout:t.mm.layout.slice(), set:t.mm.set}:null, page: rc.multiPage? rc.multiPage():null});
        }""")
        pg.wait_for_timeout(1200)
        h2 = pg.evaluate(r"""()=>({view: window.__talk.state.view, mm: window.__talk.mm?{layout:window.__talk.mm.layout.slice(), set:window.__talk.mm.set}:null, page: window.__rk817c.multiPage? window.__rk817c.multiPage():null,
            gonowTile: document.querySelectorAll('.tr-mm-tile[data-kind="gonow"]').length, nationBtn: !!document.getElementById('rk817cNationBtn'), note:(document.getElementById('mmNote')||{}).textContent||'', sub:(document.getElementById('mmSub')||{}).textContent||'', multi: window.__rk817cMulti||null, gnOpen: !!(window.__goNow&&window.__goNow.open)})""")
        check(P + '169-3 옛 «바로출동 지도(2/3)» 멀티 페이지 삭제 → 멀티 모니터는 CCTV 2장(cctv4·cctv6)뿐 · gonow 타일·[전국 관제] 알약 0',
              h['pages'] == ['cctv4', 'cctv6'] and h['hasNation'] == 'undefined' and h2['gonowTile'] == 0 and (not h2['nationBtn']) and h2['gnOpen'] is False
              and (h2['multi'] or {}).get('total') == 2, (h, h2))
        check(P + '169-4 멀티 모니터 «CCTV 4칸»으로 정상 진입(1/2 표시 · 옛 자동 2/3 이동 없음)', h2['view'] == 'multi' and h2['page'] == 0 and '1/2' in (h2['note'] or h2['sub'] or ''), h2)
        check(P + '169-5 rk-v817d(진입 시 2/3 바로출동 강제 이동) 스크립트 제거됨', h['rk817d'] == 'undefined', h['rk817d'])
        # 말로 «출동접수 해줘» → 현행 3:7
        pg.evaluate("()=>window.__talk.openView('home',{raw:''})")
        pg.wait_for_timeout(500)
        rv = pg.evaluate("()=>{ const r=window.__rkV921.routeVoice('출동접수 해줘'); return r?{intent:r.intent}:null; }")
        pg.wait_for_timeout(2400)
        st2 = pg.evaluate("()=>({rk67: window.__rk67.state().open, gn: !!(window.__goNow&&window.__goNow.open), stack: window.__talk.rkStack.map(x=>x.key), last: (window.__rkV921.state().lastRoute||{}).intent, ok: (window.__rkV921.state().lastRoute||{}).ok, view: window.__talk.state.view})")
        check(P + '169-6 말로 «출동접수 해줘» → 옛 멀티 세트 대신 현행 3:7(#rk67) 직행', (rv or {}).get('intent') == 'dispatch' and st2['last'] == 'dispatch' and st2['ok'] is True and st2['rk67'] and st2['gn'] and st2['view'] != 'multi', (rv, st2))
        check(P + '169-7 rk-v921-drive 말 명령 라우터 동작 · pageerror 0 · console.error 0', len(errs) == 0, errs[:4])
    finally:
        ctx.close()

def run_admin_167(br):
    print('\n== I. 412×915 · 360×700 · 1280×720 — 167 전국관제 이전 화면 삭제 · v918 새 관제 지도만 ==', flush=True)
    for (w, h, fn) in [(412, 915, '05_admin_map_only_412.png'), (360, 700, None), (1280, 720, None)]:
        P = '[I %d] ' % w
        ctx, pg, errs = mk(br, w, h)
        try:
            # 옛 진입점/함수 삭제 확인
            old = pg.evaluate(r"""()=>({ openPublic: typeof window.__talk.openPublicBoard, openNation: typeof window.__talk.openNationwideMap, drawNation: typeof window.__talk.drawNationwideMap,
                routeBarObs: !!document.getElementById('routeBarObs'), rkpb: !!document.getElementById('rkpb-root'), rkPub: typeof window.RK_PUB,
                pubBundle: !!(window.__talkLazyBundles && window.__talkLazyBundles.pub),
                g1: (function(){ try{ return window.__talk.runGlassItem('공개 라이브 전국관제'); }catch(e){ return 'ERR'; } })(),
                g2: (function(){ try{ return window.__talk.runGlassItem('전국 관제'); }catch(e){ return 'ERR'; } })(),
                g3: (function(){ try{ return window.__talk.runGlassItem('전국 관제 상황실'); }catch(e){ return 'ERR'; } })(),
                rkpbAfter: !!document.getElementById('rkpb-root'),
                oldTitle: /전국 도로 한눈에 보기/.test(document.body.innerText) })""")
            pg.wait_for_timeout(500)
            old2 = pg.evaluate("()=>({rkpbAfter:!!document.getElementById('rkpb-root'), sw:document.documentElement.scrollWidth, vw:innerWidth})")
            check(P + '167-1 옛 공개 라이브 전국관제·전국 관제 지도 함수/번들/진입점 삭제(열기 0 · #rkpb-root 0)',
                  old['openPublic'] == 'undefined' and old['openNation'] == 'undefined' and old['drawNation'] == 'undefined' and (not old['routeBarObs']) and (not old['rkpb']) and old['rkPub'] == 'undefined'
                  and (not old['pubBundle']) and old['g1'] is False and old['g2'] is False and old['g3'] is False and (not old2['rkpbAfter']) and (not old['oldTitle']), (old, old2))
            ok = pg.evaluate("()=>{ const r=window.__rkV918.open('map'); return r; }")
            pg.wait_for_timeout(1300)
            v = pg.evaluate(r"""()=>{ const s=window.__rkV918.state(); const app=document.getElementById('rkV918App'); const r=app.getBoundingClientRect();
              const provs=document.querySelectorAll('#rkV918Svg .v918-prov').length; const legend=[...document.querySelectorAll('#rkV918Legend span')].map(x=>x.textContent.trim());
              const oldVisible = ['rk870Root','rk907Ctrl','rk866Control','rk907Drv'].filter(id=>{ const e=document.getElementById(id); if(!e) return false; const cs=getComputedStyle(e); const q=e.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && q.width>1 && q.height>1; });
              const txt=app.innerText.replace(/\s+/g,' ');
              return {s:{open:s.open, tab:s.tab, admin:s.admin, provinces:s.geo?s.geo.provinces:null, provPaths:s.geo?s.geo.provPaths:null}, hidden:app.hidden, provs, legend, w:Math.round(r.width), h:Math.round(r.height), cardTxt:(document.getElementById('rkV918CustCard')||{}).textContent||'',
                oldVisible, has17:/17개 시·도/.test(txt), hasOldTitle:/공개 라이브 전국관제|전국 도로 한눈에/.test(txt), sw:document.documentElement.scrollWidth, vw:innerWidth, entries:s.entries, appSw:app.scrollWidth}; }""")
            check(P + '167-2 v918 새 전국 관제 지도(17개 시·도)만 열림 · 옛 상황실 화면(3층·전국관제·기사관제) 보임 0',
                  ok is True and v['s']['open'] and v['s']['admin'] and v['s']['provinces'] == 17 and v['provs'] == 17 and v['legend'] == ['출장정비', '빵구', '응급출동', '대형차']
                  and len(v['oldVisible']) == 0 and not v['hidden'] and (not v['hasOldTitle']), (ok, v))
            check(P + '167-3 새 관제 지도 꽉 참 · 가로 넘침 0(%d)' % w, v['sw'] <= v['vw'] + 1 and v['appSw'] <= v['vw'] + 1 and v['w'] >= min(w, 412) - 2, (v['sw'], v['vw'], v['w']))
            check(P + '167-4 pageerror 0 · console.error 0 (%d)' % w, len(errs) == 0, errs[:4])
            if fn: shot(pg, fn)
            # 내 정보 진입 버튼(관리자 메뉴) → v918 열기 유지
            if w == 412:
                pg.evaluate("()=>window.__rkV918.close()"); pg.wait_for_timeout(500)
                pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
                pg.wait_for_function("()=>!!document.getElementById('rkV918AdminBtn')", timeout=6000)
                pg.wait_for_timeout(400)
                en = pg.evaluate("()=>{ const b=document.getElementById('rkV918AdminBtn'); return {txt:b?b.textContent.replace(/\\s+/g,' ').trim():'', vis:!!(b&&b.getBoundingClientRect().height>0), card:(b&&b.closest('.rk916-fold'))?b.closest('.rk916-fold').getAttribute('data-rk916-fold'):'' }; }")
                pg.evaluate("()=>document.getElementById('rkV918AdminBtn').click()"); pg.wait_for_timeout(900)
                op = pg.evaluate("()=>{ const a=document.getElementById('rkV918App'); return !!(a && !a.hidden); }")
                check(P + '167-5 내 정보 «관리자 전용 메뉴» 안 «전국 관제 지도·상황실» 버튼 유지 → 새 지도 열림', '전국 관제 지도' in en['txt'] and op is True, (en, op))
                # 옛 «내 출동 관제» 카드의 버튼은 새 v918 로 연결
                g918 = pg.evaluate("()=>{ try{ return window.__rk91.go('전국 관제 상황실'); }catch(e){ return 'ERR:'+e.message; } }")
                pg.wait_for_timeout(600)
                t918 = pg.evaluate("()=>{ const s=window.__rkV918.state(); return {open:s.open, tab:s.tab}; }")
                check(P + '167-6 «전국 관제 상황실» 열기 → 옛 화면 대신 v918 상황실 탭', g918 is True and t918['open'] and t918['tab'] == 'room', (g918, t918))
        finally:
            ctx.close()

def run_regression(br):
    print('\n== J. 회귀 — v918~v921 핵심 모듈 · 화면 (412) ==', flush=True)
    P = '[J 412] '
    ctx, pg, errs = mk(br, 412, 915)
    try:
        api = pg.evaluate("()=>({rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rkV918:!!window.__rkV918, rk913:!!window.__rk913, rk909:!!window.__rk909Admin, rk866:!!window.__rk866, rk907:!!window.__rk907, rk823:!!window.__rk823, rk817c:!!window.__rk817c, rk860k:!!window.__rk860k, rk860z:!!window.__rk860z, rk816l:!!window.__rk816l, rk921:!!window.__rkV921, rk920:!!window.__rkV920})")
        check(P + 'v909~v921 핵심 모듈 로드 유지', all(api.values()), api)
        home = pg.evaluate("()=>({cards:document.querySelectorAll('#pfDeck .tr-pf-card').length, wip:!!document.querySelector('#pfDeck .tr-pf-card[data-pf=\"wipdispatch\"]'), bar:!!document.querySelector('#rk816sCallWrap .rk848-bar'), nav:document.querySelectorAll('#rkBottomNav button, .rk-nav button, [data-nav]').length, sw:document.documentElement.scrollWidth, vw:innerWidth})")
        check(P + '홈 카드·출동접수 카드·1599-4984 막대 유지 · 가로 넘침 0', home['cards'] >= 5 and home['wip'] and home['bar'] and home['sw'] <= home['vw'] + 1, home)
        # v916 내 정보 API + v918 진입 버튼
        pg.evaluate("()=>{ try{ window.__rk101.openProfile(); }catch(e){} }")
        pg.wait_for_function("()=>{ const p=document.getElementById('rk101Profile'); return p && !p.hidden && !!(window.__rk907 && document.getElementById('rk907SitCard')) && !!document.getElementById('rkV918AdminBtn'); }", timeout=9000)
        v = pg.evaluate("()=>{ const s=window.__rk916.state(); return {keys:Object.keys(s||{}).length, adminBtn:!!document.getElementById('rkV918AdminBtn'), menuBtns:document.querySelectorAll('#rk909AdminMenu .rk909-adm-btn').length, sit:!!document.getElementById('rk907SitCard'), foldSit:(document.getElementById('rk907SitCard')||{}).getAttribute?document.getElementById('rk907SitCard').getAttribute('data-rk916-fold'):null}; }")
        check(P + '내 정보 v916 상태 API · 관리자 메뉴 4버튼 · 지금 돌아가는 상황 카드 유지', v['keys'] > 0 and v['adminBtn'] and v['menuBtns'] >= 4 and v['sit'], v)
        pg.evaluate("()=>{ try{ window.__rk101.close && window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(400)
        # 도로 CCTV 3탭
        pg.evaluate("()=>window.__talk.openView('cctv',{raw:''})")
        pg.wait_for_timeout(2500)
        c17 = pg.evaluate("()=>({cctvOn: !!(window.__rk869&&window.__rk869.state().on), bar: document.querySelectorAll('#rk917CctvBar .rk917-cbtn').length, tabs: window.__rk917? window.__rk917.state().cctv.tabs.map(t=>t.t).slice(0,3):[]})")
        check(P + 'v917 도로 CCTV 3탭(고속도로·전용도로·시내도로) + 녹화·캡처·설정 3버튼 유지', c17['cctvOn'] and c17['bar'] == 3 and c17['tabs'] == ['고속도로', '전용도로', '시내도로'], c17)
        pg.evaluate("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(500)
        # rk-v857/rk860k CCTV 접고 펼치기(살아 있어야 할 기능)
        k = pg.evaluate("()=>!!(window.__rk860k && typeof window.__rk860k.toggleFold === 'function' && typeof window.__rk860k.state === 'function' && !window.__rk860k.tryAdminPin)")
        check(P + 'v860k 도로 CCTV 접기 유지(공개 전국관제 전용 코드만 삭제)', k, k)
        check(P + '회귀 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()

    print('\n== K. 1280×720 · 360×700 — 회귀 화면 넘침 0 ==', flush=True)
    for (w, h) in [(1280, 720), (360, 700)]:
        ctx, pg, errs = mk(br, w, h)
        try:
            pg.wait_for_timeout(600)
            pg.evaluate("()=>window.__talk.openView('home',{raw:''})"); pg.wait_for_timeout(500)
            s = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, vw:innerWidth, cards:document.querySelectorAll('#pfDeck .tr-pf-card').length})")
            pg.evaluate("()=>{ window.__rkV920.open('video'); }"); pg.wait_for_timeout(700)
            s2 = pg.evaluate("()=>({sw:document.documentElement.scrollWidth, vw:innerWidth})")
            pg.evaluate("()=>window.__rkV920.close()"); pg.wait_for_timeout(300)
            check('[K %d] 홈·제작소 가로 넘침 0 · 오류 0' % w, s['sw'] <= s['vw'] + 1 and s2['sw'] <= s2['vw'] + 1 and len(errs) == 0 and s['cards'] >= 5, (s, s2, errs[:3]))
        finally:
            ctx.close()

if __name__ == '__main__':
    t0 = time.time()
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=ARGS)
        try:
            run_myinfo_166(br)
            run_studio_168(br)
            run_lifo_later_cctv(br)
            run_dispatch_169(br)
            run_admin_167(br)
            run_regression(br)
        finally:
            br.close()
    pas = sum(1 for r in RES if r['ok']); fail = len(RES) - pas
    out = {'version': 'v922', 'time': time.strftime('%Y-%m-%d %H:%M:%S'), 'pass': pas, 'fail': fail, 'total': len(RES), 'results': RES, 'elapsed': round(time.time() - t0, 1)}
    with open(os.path.join(HERE, 'verify_result_v922.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n==== v922 PASS %d / FAIL %d (total %d) · %.1fs ====' % (pas, fail, len(RES), time.time() - t0), flush=True)
    if fail:
        print('FAILED:')
        for r in RES:
            if not r['ok']: print(' - ' + r['name'])
    sys.exit(1 if fail else 0)
