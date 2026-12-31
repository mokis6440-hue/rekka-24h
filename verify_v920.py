# -*- coding: utf-8 -*-
"""verify_v920.py — v920 (128·129) 앱 안 통합 제작소 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: shots/v920_preview/
    01_studio_video_412.png · 02_studio_avatar_412.png · 03_studio_saved_412.png · 04_studio_video_360.png
   사용: python3 verify_v920.py [worktree]
"""
import os, sys, json, time, re, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v920_tmp')
os.makedirs('/workspace/tmp/v920_tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = sys.argv[1] if len(sys.argv) > 1 else '/workspace/tmp/wt-v920-studio'
OUT = os.path.join(HERE, 'shots', 'v920_preview')
os.makedirs(OUT, exist_ok=True)
RESULT_JSON = os.path.join(HERE, 'verify_result_v920.json')

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}
GENERIC = json.dumps({'ok': True, 'items': [], 'total': 0, 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '',
                      'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False,
                      'city': '경기도', 'gu': '시흥시', 'name': '목감동'}, ensure_ascii=False)


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H, body=GENERIC)


def init_script():
    return ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
            "localStorage.setItem('rk_admin_key_v1','4984');"
            "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
            "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
            "localStorage.setItem('rk866_alert_on_v1','0');"
            "if(!sessionStorage.getItem('rk920_cleared')){sessionStorage.setItem('rk920_cleared','1');"
            "localStorage.removeItem('rk920_studio_v1');}"
            "}catch(e){}")


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Srv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True
    def handle_error(self, *a): pass


srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/talk.html?v=920verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:440]), flush=True)
    return ok


def mk(br, w, h, admin=True):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3868, 'longitude': 126.8635},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(init_script())
    ctx.route('**/*', handle)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV920 && !!window.__rk907 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1600)
    return ctx, pg, errs


def shot(pg, name):
    try:
        pg.evaluate("()=>{ const t=document.getElementById('rkV920Toast'); if(t) t.classList.remove('is-on'); }")
        pg.wait_for_timeout(280)
    except Exception:
        pass
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(name)
    return p


def go_back(pg, wait=700):
    pg.go_back()
    pg.wait_for_timeout(wait)


def st(pg):
    return pg.evaluate("()=>window.__rkV920.state()")


def wait_ready(pg):
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV920 && !!window.__rk907 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(1600)


def scroll_result(pg, tab):
    pg.evaluate("""(tab)=>{
      const el=document.getElementById('rkV920Result'+tab.charAt(0).toUpperCase()+tab.slice(1));
      const b=document.getElementById('rkV920Body');
      if(el&&b){ const top=el.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop; b.scrollTop = Math.max(0, top - 4); }
    }""", tab)
    pg.wait_for_timeout(400)


def geom(pg):
    return pg.evaluate("""()=>{
      const app=document.getElementById('rkV920App'); const body=document.getElementById('rkV920Body');
      const hd=document.querySelector('#rkV920App .rk920-hd'); const tabs=[...document.querySelectorAll('#rkV920App .rk920-tab')].map(b=>{const r=b.getBoundingClientRect(); return {t:b.textContent.replace(/\\s+/g,' ').trim(), x:Math.round(r.x), r:Math.round(r.right), w:Math.round(r.width), h:Math.round(r.height)};});
      const panes=[...document.querySelectorAll('#rkV920App .rk920-pane:not([hidden])')].map(p=>p.getAttribute('data-v920-pane'));
      return {vw:innerWidth, vh:innerHeight, sw:document.documentElement.scrollWidth, bw:document.body.scrollWidth,
        appW:Math.round(app.getBoundingClientRect().width), appH:Math.round(app.getBoundingClientRect().height), appSw:app.scrollWidth,
        bodySw:body?body.scrollWidth:0, bodyCw:body?body.clientWidth:0, tabs, panes,
        hd: hd? {x:Math.round(hd.getBoundingClientRect().x), r:Math.round(hd.getBoundingClientRect().right), h:Math.round(hd.getBoundingClientRect().height)}:null};
    }""")


def gen_and_wait(pg, tab, timeout=12000):
    cap = tab.capitalize()
    pg.wait_for_function("()=>{const g=window.__rkV920.state().gen; return g.on && g.tab==='%s';}" % tab, timeout=4000)
    mid = {}
    try:
        pg.wait_for_function("()=>{const g=window.__rkV920.state().gen; return g.on && g.pct>=18 && g.pct<=92;}", timeout=4000)
        mid = pg.evaluate("""(tab)=>{ const c=tab.charAt(0).toUpperCase()+tab.slice(1); const f=document.getElementById('rkV920ProgFill'+c), p=document.getElementById('rkV920ProgPct'+c), s=document.getElementById('rkV920ProgStep'+c), pr=document.getElementById('rkV920Prog'+c);
          return {pct: window.__rkV920.state().gen.pct, step: s?s.textContent:'', pctTx:p?p.textContent:'', width:f?f.style.width:'', vis: pr?!pr.hidden:false}; }""", tab)
    except Exception as e:
        mid = {'err': str(e)[:120]}
    pg.wait_for_function("()=>{const s=window.__rkV920.state(); return !s.gen.on && !!s.result['%s'] && !!document.getElementById('rkV920Result%s') && !document.getElementById('rkV920Result%s').hidden;}" % (tab, cap, cap), timeout=timeout)
    pg.wait_for_timeout(450)
    return mid


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 진입점 · 4탭 · 영상/아바타/이미지/문서 · 저장/공유 · 음성 훅 · LIFO
# ══════════════════════════════════════════════════════════════════════════════
def run_main_412(br):
    print('\n== A. 412×915 통합 제작소 ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915, admin=True)
    try:
        s0 = st(pg)
        # ── 진입점 ② 자체 보관함 상단 · ③ 도구 시트 ──
        check(P + '진입점 ② 자체 보관함 상단 «🎨 통합 제작소» 바 주입', s0['entries']['vaultBtn'] is True, s0['entries'])
        ent = pg.evaluate("""()=>{
          const vb=document.getElementById('rkV920VaultBtn'); const lg=document.getElementById('rkV920PlusLegacyBtn');
          const ro=vb?vb.getBoundingClientRect():null;
          return {vbTxt:vb?vb.textContent.replace(/\\s+/g,' ').trim():'', vbInVault:!!(vb&&vb.closest('#rk101Vault .rk101-sheet')),
            lgTxt:lg?lg.textContent.replace(/\\s+/g,' ').trim():'', lgInPlus:!!(lg&&lg.closest('#rk816sPlusMenu .rk816s-pm-rows')),
            pmRows:document.querySelectorAll('#rk816sPlusMenu .rk816s-pmrow').length,
            oldRows:[!!document.getElementById('chatTransBtn'),!!document.getElementById('typeSndBtn'),!!document.getElementById('chatMoreBtn')],
            pop:!!document.getElementById('rk71PlusPop') };
        }""")
        check(P + '자체 보관함 바 = 보관함 시트 안 «🎨 통합 제작소» 버튼 1개(중복 이모지 0)', ent['vbInVault'] and '통합 제작소' in ent['vbTxt'] and ent['vbTxt'].count('🎨') == 1, ent)
        check(P + '옛 더보기 시트 = «🎨 통합 제작소» 1줄 + 기존 3줄(투명·타건음·화면높이) 유지', ent['lgInPlus'] and '통합 제작소' in ent['lgTxt'] and ent['pmRows'] == 4 and all(ent['oldRows']), ent)

        # ── 진입점 ① 홈 «≡ 전체» 메뉴 타일 ──
        pg.evaluate("()=>{ try{ window.__rk823.openAll(); }catch(e){ const b=document.getElementById('rk823AllBtn'); if(b) b.click(); } }")
        pg.wait_for_function("()=>{ const a=document.getElementById('rk823All'); return a && !a.hidden; }", timeout=6000)
        pg.wait_for_timeout(700)
        tile = pg.evaluate("""()=>{
          const ts=[...document.querySelectorAll('#rk823All .rk823-tile')];
          const me=ts.find(b=>/통합 제작소/.test(b.textContent));
          const r=me?me.getBoundingClientRect():null;
          return {n:ts.length, has:!!me, txt:me?me.textContent.replace(/\\s+/g,' ').trim():'', first:/통합 제작소/.test((ts[0]||{}).textContent||''), mark: me?me.getAttribute('data-v920tile'):'',
            vis: r? (r.top>=0 && r.bottom<=innerHeight && r.width>40):false, rk834:!!document.querySelector('#rk823All [data-rk834tile="1"]'), rk840:!!document.querySelector('#rk823All [data-rk840tile="1"]')};
        }""")
        check(P + '홈 «≡ 전체» 메뉴 맨 위 «🎨 통합 제작소» 타일 1개 추가(기존 타일 수 유지·첫 화면 보임)', tile['has'] and tile['first'] and '통합 제작소' in tile['txt'] and tile['n'] >= 120 and tile['vis'], tile)
        check(P + '전체 메뉴 기존 늘어난 타일(홈 위젯·스마트 차량) 유지', tile['rk834'] and tile['rk840'] and tile['mark'] == '1', tile)
        # 타일 탭 → 오버레이 열림
        pg.evaluate("()=>{ const ts=[...document.querySelectorAll('#rk823All .rk823-tile')]; const me=ts.find(b=>/통합 제작소/.test(b.textContent)); me.click(); }")
        pg.wait_for_function("()=>window.__rkV920.state().open===true", timeout=5000)
        pg.wait_for_timeout(600)
        s1 = st(pg)
        check(P + '«전체» 타일 탭 → 통합 제작소 전체 화면 오버레이 열림(영상 탭 · LIFO 스택 1겹)', s1['open'] and s1['tab'] == 'video' and s1['stack'][-1:] == ['v920studio'], (s1['tab'], s1['stack']))
        check(P + '오버레이 = 화면 꽉 찬 전체 화면(412×915)', pg.evaluate("()=>{const a=document.getElementById('rkV920App'); const r=a.getBoundingClientRect(); return Math.round(r.width)===412 && Math.round(r.height)===915 && !a.hidden;}"), geom(pg))
        go_back(pg, 800)
        s2 = st(pg)
        check(P + '뒤로가기 1번(LIFO) → 통합 제작소만 닫히고 전체 메뉴도 닫힘(홈 유지)', s2['open'] is False and not s2['stack'] and pg.evaluate("()=>{const a=document.getElementById('rk823All'); return !a || a.hidden;}") and pg.evaluate("()=>location.pathname.endsWith('talk.html')"), (s2['open'], s2['stack']))

        # ── 진입점 ② 자체 보관함 상단 바 탭 → 오버레이 → 뒤로가기 복귀(보관함 유지) ──
        pg.evaluate("()=>{ window.__rk101.openVault(); }")
        pg.wait_for_function("()=>{ const v=document.getElementById('rk101Vault'); return v && !v.hidden; }", timeout=6000)
        pg.wait_for_timeout(500)
        vbgeo = pg.evaluate("""()=>{ const v=document.getElementById('rk101Vault'); const b=document.getElementById('rkV920VaultBtn'); const r=b.getBoundingClientRect(); const vr=v.getBoundingClientRect(); const hd=v.querySelector('.rk101-hd').getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), inside:(r.top>=hd.bottom-2 && r.bottom<=vr.bottom && r.left>=vr.left && r.right<=vr.right), topNear: r.top - hd.bottom}; }""")
        check(P + '자체 보관함 상단 바 — 헤더 바로 아래 화면 꽉 찬 큰 버튼(높이 48px↑)', vbgeo['inside'] and vbgeo['w'] >= 320 and vbgeo['h'] >= 48 and vbgeo['topNear'] >= 0 and vbgeo['topNear'] <= 12, vbgeo)
        shot(pg, '07_vault_entry_412.png')
        pg.click('#rkV920VaultBtn')
        pg.wait_for_function("()=>window.__rkV920.state().open===true", timeout=5000)
        pg.wait_for_timeout(500)
        s3 = st(pg)
        check(P + '자체 보관함 «통합 제작소» 바 탭 → 오버레이 열림', s3['open'] is True and s3['stack'][-1:] == ['v920studio'], s3['stack'])
        go_back(pg, 800)
        s4 = st(pg)
        vaultStill = pg.evaluate("()=>{ const v=document.getElementById('rk101Vault'); return !!v && !v.hidden; }")
        check(P + '뒤로가기 1번 → 제작소 닫히고 자체 보관함 화면 그대로 복귀(143 LIFO)', s4['open'] is False and vaultStill is True, (s4['open'], vaultStill, s4['stack']))
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(500)

        # ── 진입점 ③ 채팅·음성 도구 시트 (+) ──
        pg.evaluate("()=>{ try{ window.__rk816o.openChat(); }catch(e){} }")
        pg.wait_for_timeout(1100)
        pg.evaluate("()=>{ const cp=document.getElementById('chatPane'); cp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }")
        pg.wait_for_function("()=>document.documentElement.classList.contains('rk71-min')", timeout=6000)
        pg.wait_for_timeout(700)
        check(P + '진입점 ③ 채팅·음성 도구 시트(+) 안에 «🎨 통합 제작소» 버튼 주입', pg.evaluate("()=>{ const p=document.getElementById('rk71PlusPop'); const b=document.getElementById('rkV920PlusBtn'); return !!p && !!b && p.contains(b) && b.textContent.includes('통합 제작소'); }"), st(pg)['entries'])
        pg.click('#rk71PlusBtn')
        pg.wait_for_timeout(550)
        plus = pg.evaluate("""()=>{ const pop=document.getElementById('rk71PlusPop'); const pv=document.getElementById('rkV920PlusBtn'); const m=pop; const r=pv?pv.getBoundingClientRect():null; const cs=pop?getComputedStyle(pop):null;
            const items=[...pop.querySelectorAll('.rk71-plus-item')].map(x=>x.textContent.replace(/\\s+/g,' ').trim());
            return {menuOn: pop.classList.contains('is-on') && cs.display!=='none', vis: r? (r.width>=280 && r.height>=48 && r.top>=0 && r.bottom<=innerHeight):false, txt:pv?pv.textContent.replace(/\\s+/g,' ').trim():'', items:items.length, hasOld:['만능 카메라','사진','표준 요금표','견적서','청구서'].every(x=>items.some(t=>t.includes(x)))}; }""")
        check(P + '도구 시트(+) 열림 — «🎨 통합 제작소» 큼직한 한 줄(화면 안) + 기존 기능 버튼 그대로', plus['menuOn'] and plus['vis'] and '통합 제작소' in plus['txt'] and plus['items'] >= 11 and plus['hasOld'], plus)
        shot(pg, '08_plus_sheet_412.png')
        pg.click('#rkV920PlusBtn')
        pg.wait_for_function("()=>window.__rkV920.state().open===true", timeout=5000)
        pg.wait_for_timeout(500)
        check(P + '도구 시트 «통합 제작소» 탭 → 오버레이 열림 + 시트 닫힘', st(pg)['open'] is True and pg.evaluate("()=>!document.getElementById('rk71PlusPop').classList.contains('is-on')"), st(pg)['stack'])
        go_back(pg, 700)
        check(P + '도구 시트 진입 뒤로가기 → 오버레이 닫힘(대화방 유지)', st(pg)['open'] is False and pg.evaluate("()=>document.documentElement.classList.contains('rk816t-chat90')"), st(pg)['open'])
        pg.evaluate("()=>{ try{ window.__rk816o.closeChat(); }catch(e){} }")
        pg.wait_for_timeout(650)

        # ── 4탭 전환 ──
        pg.evaluate("()=>window.__rkV920.open('video')")
        pg.wait_for_timeout(600)
        tabs = pg.evaluate("""()=>[...document.querySelectorAll('#rkV920App .rk920-tab')].map(b=>({t:b.textContent.replace(/\\s+/g,' ').trim(), on:b.classList.contains('is-on'), sel:b.getAttribute('aria-selected'), r:Math.round(b.getBoundingClientRect().right)}))""")
        tab_labels = [''.join(ch for ch in t['t'] if '가' <= ch <= '힣') for t in tabs]
        check(P + '4종 탭 «영상 · 아바타 · 이미지 · 문서» 한 줄(412 안 · 영상 기본 선택)', len(tabs) == 4 and tab_labels == ['영상', '아바타', '이미지', '문서'] and tabs[0]['on'] and all(t['r'] <= 412 for t in tabs), tabs)
        view_ok = True
        for tb in ['avatar', 'image', 'doc', 'video']:
            pg.click('#rkV920App .rk920-tab[data-v920-tab="%s"]' % tb)
            pg.wait_for_timeout(280)
            v = pg.evaluate("""()=>{ const p=document.querySelector('#rkV920App .rk920-pane:not([hidden])'); return {tab: window.__rkV920.state().tab, pane:p?p.getAttribute('data-v920-pane'):''}; }""")
            if v['tab'] != tb or v['pane'] != tb:
                view_ok = False
                check(P + '탭 전환 ' + tb, False, v)
        check(P + '4탭 전환 모두 해당 패널만 보임(영상→아바타→이미지→문서→영상)', view_ok)

        # ══ 영상 128 ══
        vdom = pg.evaluate("""()=>{
          const eng=[...document.querySelectorAll('#rkV920App [data-v920-engine]')].map(b=>({id:b.getAttribute('data-v920-engine'), t:b.textContent.replace(/\\s+/g,' ').trim(), on:b.classList.contains('is-on')}));
          return {eng, pill:[...document.querySelectorAll('#rkV920App [data-v920-pane="video"] .rk920-pill')].map(x=>x.textContent.trim()),
            lens:[...document.querySelectorAll('#rkV920App [data-v920-len]')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()),
            ratios:[...document.querySelectorAll('#rkV920App [data-v920-ratio]')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()),
            ph:document.getElementById('rkV920PromptVideo').placeholder,
            go:document.getElementById('rkV920GoVideo').textContent.replace(/\\s+/g,' ').trim()};
        }""")
        check(P + '128 영상 — 길이(5초/10초) · 비율(9:16 세로/16:9 가로/1:1 정사각) 선택 버튼', len(vdom['lens']) == 2 and '5초' in vdom['lens'][0] and '10초' in vdom['lens'][1] and len(vdom['ratios']) == 3 and '9:16 세로' in vdom['ratios'][0] and '16:9 가로' in vdom['ratios'][1] and '1:1 정사각' in vdom['ratios'][2], (vdom['lens'], vdom['ratios']))
        engtxt = ' | '.join(e['t'] for e in vdom['eng'])
        check(P + '128 멀티 엔진 후보 3사 표시 — Gemini Omni(Veo 3.1) · Kling 4.0 · Seedance 2.5 · «병렬 비교 기본» · 기본 3사 모두 선택',
              len(vdom['eng']) == 3 and 'Gemini Omni' in engtxt and 'Veo 3.1' in engtxt and 'Kling 4.0' in engtxt and 'Seedance 2.5' in engtxt and any('병렬 비교 기본' in x for x in vdom['pill']) and all(e['on'] for e in vdom['eng']), vdom['eng'])
        check(P + '128 무료/유료 크레딧 배지 구분(무료 크레딧 · 유료 크레딧)', '무료 크레딧' in engtxt and '유료 크레딧' in engtxt, engtxt)
        check(P + '128 프롬프트 예시 문구 «바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사»', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사' in vdom['ph'], vdom['ph'])
        # 예시 칩 탭 → 프롬프트 채움
        pg.click('#rkV920App .rk920-ex[data-v920-extext^="바퀴 4개 달린 파란 레키"]')
        pg.wait_for_timeout(260)
        exv = pg.evaluate("()=>document.getElementById('rkV920PromptVideo').value")
        check(P + '예시 칩 1탭 → 프롬프트 자동 입력', exv == '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사', exv)
        # 빈 프롬프트 검증
        pg.fill('#rkV920PromptVideo', '')
        pg.click('#rkV920GoVideo')
        pg.wait_for_timeout(350)
        check(P + '빈 프롬프트로 [영상 만들기] → 진행 안 하고 안내 토스트', st(pg)['gen']['on'] is False and '한 줄로 적어' in (st(pg)['lastToast'] or {}).get('text', ''), st(pg)['lastToast'])
        # 길이·비율·엔진 토글
        pg.fill('#rkV920PromptVideo', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사')
        pg.click('#rkV920App [data-v920-len="10"]')
        pg.click('#rkV920App [data-v920-ratio="16:9"]')
        pg.wait_for_timeout(220)
        ov1 = st(pg)['opts']['video']
        gosub1 = pg.evaluate("()=>document.getElementById('rkV920GoVideoSub').textContent")
        check(P + '길이 10초 · 비율 16:9 탭 → 옵션·버튼 안내 즉시 반영', ov1['len'] == 10 and ov1['ratio'] == '16:9' and '10초' in gosub1 and '16:9' in gosub1, (ov1['len'], ov1['ratio'], gosub1))
        pg.click('#rkV920App [data-v920-engine="kling"]')
        pg.wait_for_timeout(220)
        ov2 = st(pg)['opts']['video']
        check(P + '엔진 후보 1개 끄기(Kling) → 2사 병렬 비교로 바뀜', ov2['engines'] == ['gemini', 'seedance'] and '2사 병렬 비교' in pg.evaluate("()=>document.getElementById('rkV920GoVideoSub').textContent"), ov2['engines'])
        # 마지막 하나는 못 끔
        pg.click('#rkV920App [data-v920-engine="gemini"]')
        pg.click('#rkV920App [data-v920-engine="seedance"]')
        pg.wait_for_timeout(250)
        check(P + '엔진 최소 1개 유지(마지막 후보는 끄지 않고 안내)', st(pg)['opts']['video']['engines'] == ['seedance'], st(pg)['opts']['video']['engines'])
        # 원복: 5초 · 9:16 · 3사
        pg.click('#rkV920App [data-v920-engine="gemini"]')
        pg.click('#rkV920App [data-v920-engine="kling"]')
        pg.click('#rkV920App [data-v920-len="5"]')
        pg.click('#rkV920App [data-v920-ratio="9:16"]')
        pg.wait_for_timeout(260)
        ov3 = st(pg)['opts']['video']
        check(P + '원복 — 5초 · 9:16 세로 · 3사 병렬 비교', ov3['len'] == 5 and ov3['ratio'] == '9:16' and ov3['engines'] == ['gemini', 'kling', 'seedance'], ov3)

        # 만들기 → 진행률 → 결과
        pg.evaluate("()=>{ window.__rkV920.clearSaved(); }")
        pg.click('#rkV920GoVideo')
        mid = gen_and_wait(pg, 'video')
        midok = mid.get('vis') is True and mid.get('pct', 0) >= 18 and mid.get('pct', 0) <= 92 and mid.get('width') == str(mid.get('pct')) + '%' and mid.get('pctTx') == str(mid.get('pct')) + '%' and len(mid.get('step', '')) > 1
        check(P + '128 [영상 만들기] → 진행률 바 시뮬레이션(진행 중 % · 단계 문구 · 바 너비 일치)', midok, mid)
        rv = st(pg)['result']['video']
        check(P + '128 결과 미리보기 카드 — 5초 · 9:16 세로 · 3사 병렬 비교 후보', rv and rv['len'] == 5 and rv['ratio'] == '9:16' and len(rv['candidates']) == 3 and rv['hasImg'] and rv['imgLen'] > 5000, rv)
        cands = rv['candidates'] if rv else []
        check(P + '128 후보별 무료/유료 크레딧 배지 구분(추천 Gemini 무료 · Kling 유료 · Seedance 유료)',
              len(cands) == 3 and cands[0]['credit'] == 'free' and cands[0]['creditLabel'] == '무료 크레딧' and cands[1]['credit'] == 'paid' and cands[1]['creditLabel'] == '유료 크레딧' and cands[2]['credit'] == 'paid' and cands[2]['creditLabel'] == '유료 크레딧' and cands[0]['tag'] == '추천', cands)
        domv = pg.evaluate("""()=>{
          const r=document.getElementById('rkV920ResultVideo'); const img=r.querySelector('img'); const t=r.textContent.replace(/\\s+/g,' ');
          const acts=[...r.querySelectorAll('[data-v920-act]')].map(b=>({a:b.getAttribute('data-v920-act'), t:b.textContent.replace(/\\s+/g,' ').trim(), h:Math.round(b.getBoundingClientRect().height)}));
          return { imgOk: !!img && img.complete && img.naturalWidth>0, imgW: img?img.naturalWidth:0, imgH: img?img.naturalHeight:0,
            hasFree:t.includes('무료 크레딧'), hasPaid:t.includes('유료 크레딧'), hasZero:t.includes('실과금 0원'), hasSim:t.includes('미리보기 시뮬레이션'), hasParallel:t.includes('병렬 비교'),
            text:t.slice(0,320), acts};
        }""")
        check(P + '128 미리보기 그림 실제 표시(캔버스 9:16) · 배지 «무료 크레딧»·«유료 크레딧»·«실과금 0원»·«미리보기 시뮬레이션»',
              domv['imgOk'] and domv['imgW'] == 360 and domv['imgH'] == 640 and domv['hasFree'] and domv['hasPaid'] and domv['hasZero'] and domv['hasSim'] and domv['hasParallel'], domv)
        acts = domv['acts']
        check(P + '원터치 1→2→3 버튼 — ① 보관함 저장 ② 레키톡 보내기 ③ 다시 만들기 + 삭제(큰 버튼 44px↑)',
              [a['a'] for a in acts] == ['save', 'send', 'again', 'del'] and '보관함 저장' in acts[0]['t'] and '레키톡 보내기' in acts[1]['t'] and '다시 만들기' in acts[2]['t'] and acts[0]['h'] >= 54 and acts[1]['h'] >= 48 and acts[2]['h'] >= 48 and acts[3]['h'] >= 42, acts)
        scroll_result(pg, 'video')
        shot(pg, '01_studio_video_412.png')

        # ── 보관함 저장 (localStorage + 자체 보관함 연계) ──
        pg.click('#rkV920ResultVideo [data-v920-act="save"]')
        pg.wait_for_timeout(700)
        sS = st(pg)
        ls = pg.evaluate("()=>{ try{ const j=JSON.parse(localStorage.getItem('rk920_studio_v1')||'null'); const it=j&&j.items&&j.items[0]; return j? {v:j.v, n:j.items.length, tab:it.tab, title:it.title, img:(it.img||'').slice(0,22), imgLen:(it.img||'').length, saved:it.saved, id:it.id}:null; }catch(e){ return null; } }")
        check(P + '저장 ① 결과 «보관함에 저장» → localStorage rk920_studio_v1 영속 저장(그림·제목·옵션)',
              sS['result']['video']['saved'] is True and sS['savedCount'] == 1 and ls and ls['v'] == 1 and ls['n'] == 1 and ls['tab'] == 'video' and ls['img'].startswith('data:image/') and ls['imgLen'] > 5000, (ls, sS['savedCount']))
        check(P + '저장 ② 저장 직후 토스트 «보관함에 저장했어요 · 자체 보관함 목록에 추가»', '보관함에 저장' in (sS['lastToast'] or {}).get('text', ''), sS['lastToast'])
        check(P + '저장 ③ 버튼이 «✅ 보관함에 저장됨»으로 바뀜', '저장됨' in pg.evaluate("()=>document.querySelector('#rkV920ResultVideo [data-v920-act=\\\"save\\\"]').textContent"), pg.evaluate("()=>document.querySelector('#rkV920ResultVideo [data-v920-act=\\\"save\\\"]').textContent"))
        try:
            pg.wait_for_function("()=>{ try{ return window.__rk101.state().vault.totalCount>=1; }catch(e){ return false; } }", timeout=6000)
            vlink = pg.evaluate("()=>{ const v=window.__rk101.state().vault; const it=(v.items||[]).find(x=>/통합|레키/.test(x.name||'')); return {n:v.totalCount, it}; }")
            vnames = pg.evaluate("()=>window.__rk101.state().vault.items.map(x=>x.name)")
        except Exception as e:
            vlink = {'err': str(e)[:120]}
            vnames = []
        check(P + '저장 ④ 자체 보관함 목록 연계 — 보관함에 «🎨 …» 영상 항목 추가됨', any('통합' in vn or '레키' in vn for vn in vnames) or (vlink.get('n', 0) >= 1), (vlink, vnames))

        # ── 레키톡 보내기 ──
        pg.click('#rkV920ResultVideo [data-v920-act="send"]')
        pg.wait_for_timeout(600)
        sSend = st(pg)
        check(P + '공유 «레키톡 보내기» → 전송 시뮬레이션·토스트 + 보낸 표시(저장 항목에도 반영)',
              sSend['result']['video']['sent'] is True and (sSend['lastSend'] or {}).get('to') == '레키톡' and '레키톡으로 보냈어요' in (sSend['lastToast'] or {}).get('text', '') and sSend['saved'][0]['sent'] is True and '보냄' in pg.evaluate("()=>document.querySelector('#rkV920ResultVideo [data-v920-act=\\\"send\\\"]').textContent"), (sSend['lastSend'], sSend['lastToast']))

        # ── 다시 만들기 ──
        old_id = sSend['result']['video']['id']
        pg.click('#rkV920ResultVideo [data-v920-act="again"]')
        mid2 = gen_and_wait(pg, 'video')
        rv2 = st(pg)['result']['video']
        check(P + '«다시 만들기» → 같은 옵션으로 다시 진행률 → 새 결과 카드(새 ID · 저장 항목은 그대로)',
              rv2 and rv2['id'] != old_id and st(pg)['stats']['generated'] == 2 and st(pg)['savedCount'] == 1 and rv2['saved'] is False, (rv2 and rv2['id'], old_id, st(pg)['stats']))

        # ── 삭제(2회 확인) ──
        pg.click('#rkV920ResultVideo [data-v920-act="del"]')
        pg.wait_for_timeout(400)
        d1 = st(pg)['result']['video']
        del1txt = pg.evaluate("()=>document.querySelector('#rkV920ResultVideo [data-v920-act=\\\"del\\\"]').textContent.replace(/\\s+/g,' ').trim()")
        pg.click('#rkV920ResultVideo [data-v920-act="del"]')
        pg.wait_for_timeout(500)
        d2 = st(pg)
        check(P + '삭제 2회 확인 — 1번째엔 «한 번 더 누르면 삭제» 무장, 2번째에 결과 지움(+빈 결과 숨김)',
              d1 and d1['deleteArmed'] is True and '한 번 더' in del1txt and d2['result']['video'] is None and d2['stats']['deleted'] == 1 and pg.evaluate("()=>{ const r=document.getElementById('rkV920ResultVideo'); const s=document.querySelector('#rkV920App [data-v920-stage=\\\"video\\\"]'); return r.hidden && s.hidden; }"), (del1txt, d2['result']['video'], d2['stats']))

        # ══ 아바타 129 ══
        pg.click('#rkV920App .rk920-tab[data-v920-tab="avatar"]')
        pg.wait_for_timeout(420)
        av0 = pg.evaluate("""()=>{
          const chips=[...document.querySelectorAll('#rkV920App [data-v920-chip]')].map(b=>({k:b.getAttribute('data-v920-chip'), t:b.textContent.replace(/\\s+/g,' ').trim(), on:b.classList.contains('is-on'), h:Math.round(b.getBoundingClientRect().height)}));
          const img=document.getElementById('rkV920ComboImg');
          return {chips, combo:document.getElementById('rkV920ComboTx').textContent, promptOut:document.getElementById('rkV920ComboPrompt').textContent,
            imgSrc:(img.getAttribute('src')||'').slice(0,22), imgLen:(img.getAttribute('src')||'').length, imgOk: img.complete && img.naturalWidth>0, imgW:img.naturalWidth};
        }""")
        avtxt = ' | '.join(c['t'] for c in av0['chips'])
        check(P + '129 아바타 — 세부 지시 칩 6종(바퀴 4개 · 모자 · 조교 완장 · 손 포즈 · 손 각도 · 배경 투명)',
              len(av0['chips']) == 6 and all(x in avtxt for x in ['바퀴 4개', '모자', '조교 완장', '손 포즈', '손 각도', '배경 투명']) and all(c['h'] >= 42 for c in av0['chips']), av0['chips'])
        check(P + '129 조합 미리보기 — 기본 «바퀴 4개 · 오른손 번쩍 인사 · 손 각도 45°» + 캔버스 그림 표시',
              '바퀴 4개' in av0['combo'] and '손 각도 45°' in av0['combo'] and av0['imgOk'] and av0['imgW'] == 480 and av0['imgSrc'].startswith('data:image/'), av0)
        # 모자 · 완장 · 손 각도 · 손 포즈 · 배경 투명 → 조합 미리보기 즉시 변경
        pg.click('#rkV920App [data-v920-chip="hat"]')
        pg.click('#rkV920App [data-v920-chip="armband"]')
        pg.wait_for_timeout(250)
        av1 = pg.evaluate("()=>({combo:document.getElementById('rkV920ComboTx').textContent, img:document.getElementById('rkV920ComboImg').getAttribute('src'), chips:window.__rkV920.state().opts.avatar.chips, prompt:document.getElementById('rkV920ComboPrompt').textContent})")
        check(P + '모자 · 조교 완장 칩 탭 → 조합 미리보기 문구·그림 즉시 바뀜', '모자' in av1['combo'] and '조교 완장' in av1['combo'] and av1['chips']['hat'] and av1['chips']['armband'] and av1['img'] != pg.evaluate("()=>document.getElementById('rkV920ComboImg').getAttribute('data-first')||''") and '모자' in av1['prompt'], av1['combo'])
        first_img = av1['img']
        pg.click('#rkV920App [data-v920-chip="handAngle"]')
        pg.wait_for_timeout(250)
        av2 = st(pg)['opts']['avatar']['chips']
        combo2 = pg.evaluate("()=>document.getElementById('rkV920ComboTx').textContent")
        check(P + '손 각도 칩 탭 → 45°→90° 순환 + 조합 미리보기 갱신', av2['handAngle'] == 90 and '손 각도 90°' in combo2 and pg.evaluate("()=>document.getElementById('rkV920ComboImg').getAttribute('src')") != first_img, (av2, combo2))
        pg.click('#rkV920App [data-v920-chip="handPose"]')
        pg.wait_for_timeout(250)
        av3 = st(pg)['opts']['avatar']['chips']
        combo3 = pg.evaluate("()=>document.getElementById('rkV920ComboTx').textContent")
        check(P + '손 포즈 칩 탭 → 오른손 번쩍 인사 → 왼손 안내 순환', av3['handPose'] == 'guide_l' and '왼손 안내' in combo3, (av3, combo3))
        pg.click('#rkV920App [data-v920-chip="transparentBg"]')
        pg.wait_for_timeout(250)
        combo4 = pg.evaluate("()=>document.getElementById('rkV920ComboTx').textContent")
        check(P + '배경 투명 칩 탭 → 조합 «배경 투명»', st(pg)['opts']['avatar']['chips']['transparentBg'] is True and '배경 투명' in combo4, combo4)
        # 아바타도 바퀴 4개 칩 유지 확인
        check(P + '칩 «바퀴 4개» 켜짐 유지(기본)', st(pg)['opts']['avatar']['chips']['wheels4'] is True, st(pg)['opts']['avatar']['chips'])
        pg.fill('#rkV920PromptAvatar', '파란색 몸통에 웃는 표정')
        pg.click('#rkV920GoAvatar')
        midA = gen_and_wait(pg, 'avatar')
        ra = st(pg)['result']['avatar']
        check(P + '129 [아바타 만들기] → 진행률 → 조합 그대로 미리보기 카드(모자·완장·왼손·90°·투명)',
              ra and ra['chips']['hat'] and ra['chips']['armband'] and ra['chips']['handPose'] == 'guide_l' and ra['chips']['handAngle'] == 90 and ra['chips']['transparentBg'] is True and ra['hasImg'] and '배경 투명' in ra['combo'] and ra['credit'] == 'free', (ra and ra['combo'], midA))
        scroll_result(pg, 'avatar')
        shot(pg, '02_studio_avatar_412.png')
        pg.click('#rkV920ResultAvatar [data-v920-act="save"]')
        pg.wait_for_timeout(650)
        check(P + '아바타 결과 «보관함 저장» → 저장 2개', st(pg)['savedCount'] == 2, st(pg)['savedCount'])

        # ══ 이미지 ══
        pg.click('#rkV920App .rk920-tab[data-v920-tab="image"]')
        pg.wait_for_timeout(380)
        itpls = pg.evaluate("""()=>[...document.querySelectorAll('#rkV920App [data-v920-tpl]')].map(b=>({id:b.getAttribute('data-v920-tpl'), t:b.textContent.replace(/\\s+/g,' ').trim(), on:b.classList.contains('is-on'), h:Math.round(b.getBoundingClientRect().height)}))""")
        check(P + '이미지 — 빠른 템플릿 3종(홍보 카드 · 스티커 · 현장 설명) 큰 타일', len(itpls) == 3 and all(x in ' | '.join(b['t'] for b in itpls) for x in ['홍보 카드', '스티커', '현장 설명']) and itpls[0]['on'] and all(b['h'] >= 70 for b in itpls), itpls)
        pg.click('#rkV920App [data-v920-tpl="sticker"]')
        pg.wait_for_timeout(220)
        pg.fill('#rkV920PromptImage', '엄지척하는 파란 레키 스티커 «출동 준비 완료!»')
        pg.click('#rkV920GoImage')
        midI = gen_and_wait(pg, 'image')
        ri = st(pg)['result']['image']
        domi = pg.evaluate("()=>{ const r=document.getElementById('rkV920ResultImage'); const img=r.querySelector('img'); const t=r.textContent.replace(/\\s+/g,' '); return {imgOk:!!img&&img.complete&&img.naturalWidth>0, imgW:img?img.naturalWidth:0, imgH:img?img.naturalHeight:0, free:t.includes('무료 크레딧'), zero:t.includes('실과금 0원'), hasTpl:t.includes('스티커')}; }")
        check(P + '이미지 [스티커] 템플릿 선택 → 프롬프트 → 진행률 → 미리보기 카드(무료 크레딧 · 실과금 0)',
              ri and ri['template'] == 'sticker' and ri['tplName'] == '스티커' and '스티커' in ri['title'] and domi['imgOk'] and domi['imgW'] == 420 and domi['imgH'] == 420 and domi['free'] and domi['zero'] and domi['hasTpl'], (ri, domi))
        pg.click('#rkV920ResultImage [data-v920-act="save"]')
        pg.wait_for_timeout(650)
        check(P + '이미지 결과 «보관함 저장» → 저장 3개', st(pg)['savedCount'] == 3, st(pg)['savedCount'])

        # ══ 문서 ══
        pg.click('#rkV920App .rk920-tab[data-v920-tab="doc"]')
        pg.wait_for_timeout(420)
        dtp = pg.evaluate("""()=>[...document.querySelectorAll('#rkV920App [data-v920-doctype]')].map(b=>({id:b.getAttribute('data-v920-doctype'), t:b.textContent.replace(/\\s+/g,' ').trim(), on:b.classList.contains('is-on'), w:Math.round(b.getBoundingClientRect().width), r:Math.round(b.getBoundingClientRect().right)}))""")
        check(P + '문서 — 종류 4종(견적서 · 청구서 · 명세서 · 안내문) 한 줄 · 412 안', len(dtp) == 4 and all(x in ' | '.join(b['t'] for b in dtp) for x in ['견적서', '청구서', '명세서', '안내문']) and all(b['r'] <= 412 for b in dtp) and dtp[0]['on'], dtp)
        pg.click('#rkV920App [data-v920-doctype="bill"]')
        pg.wait_for_timeout(180)
        b1 = st(pg)['opts']['doc']['type']
        pg.click('#rkV920App [data-v920-doctype="quote"]')
        pg.wait_for_timeout(180)
        check(P + '문서 종류 탭 전환(청구서 → 견적서)', b1 == 'bill' and st(pg)['opts']['doc']['type'] == 'quote', b1)
        pg.fill('#rkV920PromptDoc', '87더9902 견인 150,000원, 시흥시 목감동 → 서울 강남구')
        pg.click('#rkV920GoDoc')
        midD = gen_and_wait(pg, 'doc')
        rd = st(pg)['result']['doc']
        domd = pg.evaluate("""()=>{
          const r=document.getElementById('rkV920ResultDoc'); const cards=[...r.querySelectorAll('.rk920-draft')].map(c=>({id:c.getAttribute('data-v920-draft'), hd:c.querySelector('.rk920-drafthd').textContent.replace(/\\s+/g,' ').trim(), tx:c.querySelector('.rk920-drafttx').textContent, on:c.classList.contains('is-on'), h:Math.round(c.getBoundingClientRect().height)}));
          const img=r.querySelector('img'); const t=r.textContent.replace(/\\s+/g,' ');
          return {cards, n:cards.length, uniqueTexts:new Set(cards.map(c=>c.tx)).size, imgOk:!!img&&img.complete&&img.naturalWidth>0, zero:t.includes('실과금 0원'), free:t.includes('무료 크레딧'), paid:t.includes('유료 크레딧'), has3:t.includes('Claude')&&t.includes('Gemini')&&t.includes('GPT')};
        }""")
        check(P + '문서 3사 병렬 초안 비교 — Claude · Gemini · GPT 카드 3장(초안 문구 모두 다름)', domd['n'] == 3 and domd['uniqueTexts'] == 3 and domd['has3'] and domd['imgOk'] and domd['zero'], domd)
        hd0 = domd['cards'][0]['hd'] if domd['n'] else ''
        hd1 = domd['cards'][1]['hd'] if domd['n'] > 1 else ''
        hd2 = domd['cards'][2]['hd'] if domd['n'] > 2 else ''
        check(P + '문서 초안 카드별 무료/유료 크레딧 배지(Claude 유료 · Gemini 무료 · GPT 유료)',
              'Claude' in hd0 and '유료 크레딧' in hd0 and 'Gemini' in hd1 and '무료 크레딧' in hd1 and 'GPT' in hd2 and '유료 크레딧' in hd2, (hd0, hd1, hd2))
        check(P + '문서 초안에 입력한 요청 내용 반영(87더9902 · 견인 150,000원)', '87더9902' in (domd['cards'][0]['tx'] if domd['n'] else ''), (domd['cards'][0]['tx'][:120] if domd['n'] else ''))
        check(P + '문서 결과 상단 «견적서 · 실과금 0원» · 첫 초안(Claude) 기본 선택', rd and rd['docType'] == 'quote' and rd['selected'] == 'claude' and '견적서' in rd['title'] and domd['cards'][0]['on'], (rd and rd['title'], rd and rd['selected']))
        # 다른 초안 선택 → 레키톡 보내기에 선택 초안 반영
        pg.click('#rkV920ResultDoc .rk920-draft[data-v920-draft="gemini"]')
        pg.wait_for_timeout(350)
        rd2 = st(pg)['result']['doc']
        seldom = pg.evaluate("()=>({on:document.querySelector('#rkV920ResultDoc .rk920-draft[data-v920-draft=\\\"gemini\\\"]').classList.contains('is-on'), sel:document.querySelector('#rkV920ResultDoc .rk920-draft[data-v920-draft=\\\"gemini\\\"] .rk920-sel').textContent})")
        check(P + '초안 카드 탭 → Gemini 초안 선택(✓ 선택됨 표시)', rd2['selected'] == 'gemini' and seldom['on'] and '선택됨' in seldom['sel'], (rd2['selected'], seldom))
        # 저장 → 자체 보관함 + 내 서류함(rk916Docs) 연계
        pg.click('#rkV920ResultDoc [data-v920-act="save"]')
        pg.wait_for_timeout(800)
        sD = st(pg)
        docs = pg.evaluate("()=>window.__rk916Docs.list().map(d=>({id:d.id, cat:d.cat, title:d.title, by:d.by, memoLen:(d.memo||'').length, img:(d.img||'').slice(0,22)}))")
        mydoc = [d for d in docs if d['by'] == 'rekki']
        check(P + '문서 «보관함 저장» → 저장 4개 + 내 서류함(rk916Docs)에 견적서 초안 자동 추가(by rekki · 그림 포함)',
              sD['savedCount'] == 4 and len(mydoc) == 1 and mydoc[0]['cat'] == '견적서' and '견적서' in mydoc[0]['title'] and mydoc[0]['img'].startswith('data:image/') and mydoc[0]['memoLen'] > 50, (sD['savedCount'], mydoc))
        # 레키톡 보내기 → 선택 초안으로 전송
        pg.click('#rkV920ResultDoc [data-v920-act="send"]')
        pg.wait_for_timeout(600)
        sDS = st(pg)
        check(P + '문서 «레키톡 보내기» → 선택한 Gemini 초안으로 전송 시뮬레이션(토스트)', sDS['result']['doc']['sent'] is True and (sDS['lastSend'] or {}).get('to') == '레키톡' and '렉카연대 견적 요약' in (sDS['lastSend'] or {}).get('draft', '') and '레키톡으로 보냈어요' in (sDS['lastToast'] or {}).get('text', ''), sDS['lastSend'])
        scroll_result(pg, 'doc')
        pg.wait_for_timeout(300)
        shot(pg, '09_studio_doc_412.png')

        # ── 저장 목록(보관함) 화면 ──
        pg.click('#rkV920SavedBtn')
        pg.wait_for_timeout(600)
        sv = pg.evaluate("""()=>{
          const cards=[...document.querySelectorAll('#rkV920SavedList .rk920-sc')].map(c=>({id:c.getAttribute('data-v920-saved'), t:c.textContent.replace(/\\s+/g,' ').trim().slice(0,120), img:!!c.querySelector('img'), imgOk:(()=>{const i=c.querySelector('img'); return i&&i.complete&&i.naturalWidth>0;})()}));
          const e=document.getElementById('rkV920SavedEmpty'); const n=document.getElementById('rkV920SavedN'); const sub=document.getElementById('rkV920SavedSub');
          return {tab:window.__rkV920.state().tab, cards, emptyHidden: e?e.hidden:null, n:n?n.textContent:'', sub:sub?sub.textContent:'', sw:document.documentElement.scrollWidth, vw:innerWidth};
        }""")
        check(P + '보관함 화면 — 저장된 제작물 4개 카드(썸네일 그림 표시 · 영상/아바타/이미지/문서)',
              sv['tab'] == 'saved' and len(sv['cards']) == 4 and all(c['imgOk'] for c in sv['cards']) and sv['emptyHidden'] is True and sv['n'] == '4' and sv['sw'] <= sv['vw'] + 1, sv)
        check(P + '보관함 머리 배지 «4» · 부제 «4개 · 이 폰에만 저장»', sv['n'] == '4' and '4개' in sv['sub'], (sv['n'], sv['sub']))
        shot(pg, '03_studio_saved_412.png')
        # 보관함에서 삭제(2회 확인) — 이미지 항목
        img_id = [x['id'] for x in st(pg)['saved'] if x['tab'] == 'image'][0]
        pg.evaluate("(id)=>{ document.querySelector('.rk920-sc[data-v920-saved=\"'+id+'\"] [data-v920-sact=\\\"del\\\"]').click(); }", img_id)
        pg.wait_for_timeout(400)
        arm = st(pg)['savedArm']
        armTxt = pg.evaluate("(id)=>document.querySelector('.rk920-sc[data-v920-saved=\"'+id+'\"] [data-v920-sact=\\\"del\\\"]').textContent", img_id)
        pg.evaluate("(id)=>{ document.querySelector('.rk920-sc[data-v920-saved=\"'+id+'\"] [data-v920-sact=\\\"del\\\"]').click(); }", img_id)
        pg.wait_for_timeout(500)
        sDel = st(pg)
        check(P + '보관함 카드 삭제 2회 확인 — 1번째 «한 번 더?» 무장 → 2번째에 저장 목록에서 제거(4→3)',
              arm == img_id and '한 번 더' in armTxt and sDel['savedCount'] == 3 and all(x['tab'] != 'image' for x in sDel['saved']) and sDel['stats']['deletedSaved'] == 1 and pg.evaluate("()=>document.querySelectorAll('#rkV920SavedList .rk920-sc').length") == 3, (arm, armTxt, sDel['savedCount']))
        # 보관함에서 레키톡 보내기
        vid_id = [x['id'] for x in st(pg)['saved'] if x['tab'] == 'video'][0]
        pg.evaluate("(id)=>{ document.querySelector('.rk920-sc[data-v920-saved=\"'+id+'\"] [data-v920-sact=\\\"send\\\"]').click(); }", vid_id)
        pg.wait_for_timeout(450)
        check(P + '보관함 카드 «레키톡 보내기» 동작', (st(pg)['lastSend'] or {}).get('to') == '레키톡' and '레키톡으로 보냈어요' in (st(pg)['lastToast'] or {}).get('text', ''), st(pg)['lastToast'])
        # 보관함 화면 뒤로 버튼 → 탭으로
        pg.click('#rkV920Back')
        pg.wait_for_timeout(500)
        check(P + '보관함 화면 [← 뒤로] → 제작 탭(마지막 탭)으로 복귀(닫힘 아님)', st(pg)['open'] is True and st(pg)['tab'] != 'saved', (st(pg)['open'], st(pg)['tab']))

        # ── 새로고침 유지(영속) ──
        pg.reload(wait_until='load', timeout=90000)
        wait_ready(pg)
        sR = st(pg)
        check(P + '새로고침 후 저장 목록 유지 — 보관함 배지 3 · localStorage 3개(영상·아바타·문서)',
              sR['savedCount'] == 3 and pg.evaluate("()=>document.getElementById('rkV920SavedN').textContent") == '3' and [x['tab'] for x in sR['saved']].count('doc') == 1, (sR['savedCount'], [x['tab'] for x in sR['saved']]))
        pg.evaluate("()=>window.__rkV920.open('saved')")
        pg.wait_for_timeout(700)
        sv2 = pg.evaluate("()=>{ const c=[...document.querySelectorAll('#rkV920SavedList .rk920-sc')]; return {n:c.length, imgs:c.every(x=>{const i=x.querySelector('img'); return i&&i.complete&&i.naturalWidth>0;}), txt:document.getElementById('rkV920SavedList').textContent.replace(/\\s+/g,' ').slice(0,200)}; }")
        docs2 = pg.evaluate("()=>window.__rk916Docs.list().filter(d=>d.by==='rekki').length")
        check(P + '새로고침 뒤 보관함 화면 — 카드 3개 그림 정상 표시 · 내 서류함 견적서도 유지',
              sv2['n'] == 3 and sv2['imgs'] and docs2 == 1, (sv2, docs2))
        pg.evaluate("()=>window.__rkV920.close()")
        pg.wait_for_timeout(500)

        # ── 음성 명령 훅 ──
        pv = pg.evaluate("()=>window.__rkV920.parseVoice('바퀴 4개 달린 레키 영상 만들어줘')")
        nv = pg.evaluate("()=>window.__rkV920.parseVoice('오늘 날씨 어때?')")
        check(P + '음성 파싱 «바퀴 4개 달린 레키 영상 만들어줘» → 영상 탭 · 프롬프트 «바퀴 4개 달린 레키» · 무관한 말은 통과',
              pv.get('handled') is True and pv.get('tab') == 'video' and '바퀴 4개 달린 레키' in pv.get('prompt', '') and nv.get('handled') is False, (pv, nv))
        pg.evaluate("()=>{ window.__talk.handleUserText('바퀴 4개 달린 레키 영상 만들어줘', {via:'voice'}); }")
        pg.wait_for_timeout(1000)
        sV = st(pg)
        vprompt = pg.evaluate("()=>document.getElementById('rkV920PromptVideo').value")
        vb = pg.evaluate("()=>{ const bs=[...document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub')]; const last=bs[bs.length-1]; return last? last.textContent.replace(/\\s+/g,' ').trim():''; }")
        check(P + '채팅·음성 발화 «…영상 만들어줘» → 제작소 영상 탭 자동 열림 + 프롬프트 자동 채움 + 레키 답변 말풍선',
              sV['open'] is True and sV['tab'] == 'video' and '바퀴 4개 달린 레키' in vprompt and (sV['lastVoice'] or {}).get('tab') == 'video' and '통합 제작소' in vb, (sV['tab'], vprompt, vb[:120]))
        pg.click('#rkV920Back')
        pg.wait_for_timeout(600)
        check(P + '[← 뒤로] 버튼 → 오버레이 닫힘(스택 정리)', st(pg)['open'] is False and 'v920studio' not in st(pg)['stack'], st(pg)['stack'])
        # 음성으로 아바타 조합 채우기
        pg.evaluate("()=>{ window.__talk.handleUserText('모자 쓰고 완장 찬 바퀴 4개 아바타 만들어줘', {via:'voice'}); }")
        pg.wait_for_timeout(900)
        svA = st(pg)
        check(P + '음성 «모자 쓰고 완장 찬 … 아바타 만들어줘» → 아바타 탭 · 모자/완장 칩 자동 켬',
              svA['open'] and svA['tab'] == 'avatar' and svA['opts']['avatar']['chips']['hat'] is True and svA['opts']['avatar']['chips']['armband'] is True and svA['opts']['avatar']['chips']['wheels4'] is True, svA['opts']['avatar']['chips'])
        pg.evaluate("()=>window.__rkV920.voice('토글')")  # noop
        pg.evaluate("()=>window.__rkV920.close()")
        pg.wait_for_timeout(450)
        # 음성으로 문서(초안) — 기존 «견적서 만들어줘» 위저드를 가로채지 않는다
        pre = pg.evaluate("()=>window.__rkV920.parseVoice('견적서 만들어줘')")
        pg.evaluate("()=>{ window.__talk.handleUserText('견적서 초안 만들어줘', {via:'text'}); }")
        pg.wait_for_timeout(900)
        svD = st(pg)
        check(P + '음성 «견적서 초안 만들어줘» → 문서 탭(견적서) · 일반 «견적서 만들어줘»는 가로채지 않음(회귀 0)',
              svD['open'] and svD['tab'] == 'doc' and svD['opts']['doc']['type'] == 'quote' and pre.get('handled') is False, (svD['tab'], pre))
        pg.evaluate("()=>window.__rkV920.close()")
        pg.wait_for_timeout(450)
        # v918 음성 훅이 그대로 동작(우리 훅이 가로채지 않음)
        pg.evaluate("()=>{ window.__talk.handleUserText('안 잡힌 거 있어?', {via:'text'}); }")
        pg.wait_for_timeout(900)
        v918 = pg.evaluate("()=>({last: window.__rkV918LastVoice||null, v920: window.__rkV920.state().lastVoice})")
        check(P + 'v918 음성 훅 유지 — «안 잡힌 거 있어?»는 제작소가 가로채지 않고 v918이 처리', v918['last'] and v918['last'].get('kind') == 'unassigned' and not st(pg)['open'], v918)

        # ── 가로 넘침 0 (전 탭 + 보관함) ──
        pg.evaluate("()=>window.__rkV920.open('video')")
        pg.wait_for_timeout(500)
        ov_ok = True
        for tb in ['video', 'avatar', 'image', 'doc', 'saved']:
            pg.evaluate("(t)=>window.__rkV920.setTab(t)", tb)
            pg.wait_for_timeout(320)
            g = geom(pg)
            if g['sw'] > g['vw'] + 1 or g['appSw'] > g['vw'] + 1 or g['bodySw'] > g['bodyCw'] + 1 or g['appW'] != 412:
                ov_ok = False
                check(P + '가로 넘침 0 (' + tb + ')', False, g)
                break
        check(P + '412 전 탭(영상·아바타·이미지·문서·보관함) 가로 넘침 0 · 화면 꽉 참', ov_ok)

        # ── 대화방 안에서 열기(143) — 방 유지 · 뒤로가기 1겹 복귀 ──
        pg.evaluate("()=>window.__rkV920.close()")
        pg.wait_for_timeout(450)
        pg.evaluate("()=>{ try{ window.__rk816o.openChat(); }catch(e){} }")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>{ const cp=document.getElementById('chatPane'); cp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }")
        pg.wait_for_timeout(900)
        chatOn = pg.evaluate("()=>document.documentElement.classList.contains('rk816t-chat90') || window.__rk816o.state && window.__rk816o.state().chatOpen")
        pg.evaluate("()=>window.__rkV920.open('video')")
        pg.wait_for_timeout(500)
        sRoom = st(pg)
        go_back(pg, 800)
        sRoom2 = st(pg)
        chatAfter = pg.evaluate("()=>document.documentElement.classList.contains('rk816t-chat90')")
        check(P + '143 대화방 안에서 전체 화면 오버레이로 열림(화면 전환 0 · 방 유지) → 뒤로가기 1번 복귀(LIFO 1겹)',
              bool(chatOn) and sRoom['open'] is True and sRoom2['open'] is False and 'v920studio' not in sRoom2['stack'] and chatAfter is True, (chatOn, sRoom['stack'], sRoom2['stack'], chatAfter))
        try:
            pg.evaluate("()=>{ try{ window.__rk816o.closeChat(); }catch(e){} }")
        except Exception:
            pass
        pg.wait_for_timeout(500)
        check(P + '412 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_360(br):
    print('\n== B. 360×700 ==', flush=True)
    P = '[360] '
    ctx, pg, errs = mk(br, 360, 700, admin=True)
    try:
        pg.evaluate("()=>window.__rkV920.open('video')")
        pg.wait_for_timeout(600)
        g = geom(pg)
        tab_ok = len(g['tabs']) == 4 and all(t['r'] <= 360 and t['w'] >= 70 and t['x'] >= 0 for t in g['tabs'])
        hd_ok = g['hd'] and g['hd']['r'] <= 360
        check(P + '360 헤더·4탭 한 줄 안에(잘림 0) · 가로 넘침 0', tab_ok and hd_ok and g['sw'] <= 361 and g['appSw'] <= 361 and g['bodySw'] <= g['bodyCw'] + 1 and g['appW'] == 360, g)
        pg.fill('#rkV920PromptVideo', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사')
        pg.click('#rkV920GoVideo')
        mid = gen_and_wait(pg, 'video')
        rv = st(pg)['result']['video']
        scroll_result(pg, 'video')
        g2 = pg.evaluate("""()=>{ const r=document.getElementById('rkV920ResultVideo'); const card=r.querySelector('.rk920-rescard'); const img=r.querySelector('img'); const cr=card.getBoundingClientRect(); const ir=img.getBoundingClientRect();
            return {cardW:Math.round(cr.width), cardR:Math.round(cr.right), imgW:Math.round(ir.width), imgH:Math.round(ir.height), imgOk:img.complete&&img.naturalWidth>0, sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '360 영상 결과 카드 — 화면 안 꽉 참(가로 넘침 0) · 9:16 미리보기 그림 정상', rv and rv['hasImg'] and g2['imgOk'] and g2['cardR'] <= 360 and g2['cardW'] >= 330 and g2['sw'] <= 361, (rv and rv['meta'], g2))
        shot(pg, '04_studio_video_360.png')
        # 나머지 탭 360 확인
        ok = True
        for tb in ['avatar', 'image', 'doc', 'saved']:
            pg.click('#rkV920App .rk920-tab[data-v920-tab="%s"]' % tb) if tb != 'saved' else pg.click('#rkV920SavedBtn')
            pg.wait_for_timeout(320)
            gg = geom(pg)
            if gg['sw'] > 361 or gg['appSw'] > 361 or gg['bodySw'] > gg['bodyCw'] + 1 or st(pg)['tab'] != tb:
                ok = False
                check(P + '360 ' + tb + ' 가로 넘침', False, gg)
                break
        check(P + '360 아바타·이미지·문서·보관함 탭 가로 넘침 0 · 탭 전환 정상', ok)
        # 360 아바타 칩 줄바꿈 확인(겹침·넘침 0)
        pg.click('#rkV920App .rk920-tab[data-v920-tab="avatar"]')
        pg.wait_for_timeout(320)
        av = pg.evaluate("""()=>{ const cs=[...document.querySelectorAll('#rkV920App [data-v920-chip]')].map(b=>{const r=b.getBoundingClientRect(); return {l:Math.round(r.left), r:Math.round(r.right), t:Math.round(r.top), b:Math.round(r.bottom)};});
            const img=document.getElementById('rkV920ComboImg').getBoundingClientRect(); return {cs, imgR:Math.round(img.right), imgW:Math.round(img.width), sw:document.documentElement.scrollWidth}; }""")
        check(P + '360 아바타 세부 칩 화면 안 줄바꿈 · 겹침 0 · 조합 그림 표시', all(c['l'] >= 0 and c['r'] <= 360 for c in av['cs']) and av['imgW'] >= 80 and av['imgR'] <= 360 and av['sw'] <= 361, av)
        check(P + '360 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  C. 1280×720
# ══════════════════════════════════════════════════════════════════════════════
def run_1280(br):
    print('\n== C. 1280×720 ==', flush=True)
    P = '[1280] '
    ctx, pg, errs = mk(br, 1280, 720, admin=True)
    try:
        pg.evaluate("()=>window.__rkV920.open('video')")
        pg.wait_for_timeout(600)
        g = geom(pg)
        check(P + '1280 전체 화면 꽉 참 · 가로 넘침 0 · 4탭 한 줄', g['appW'] == 1280 and g['appH'] == 720 and g['sw'] <= 1281 and g['appSw'] <= 1281 and len(g['tabs']) == 4, g)
        pg.fill('#rkV920PromptVideo', '바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사')
        pg.click('#rkV920GoVideo')
        gen_and_wait(pg, 'video')
        lay = pg.evaluate("""()=>{ const f=document.querySelector('#rkV920App [data-v920-pane="video"] .rk920-form').getBoundingClientRect(); const s=document.querySelector('#rkV920App [data-v920-pane="video"] .rk920-stage').getBoundingClientRect(); const card=document.querySelector('#rkV920ResultVideo .rk920-rescard').getBoundingClientRect(); const img=document.querySelector('#rkV920ResultVideo img');
            return {form:{x:Math.round(f.x), w:Math.round(f.width), r:Math.round(f.right)}, stage:{x:Math.round(s.x), w:Math.round(s.width), r:Math.round(s.right)}, card:{w:Math.round(card.width), h:Math.round(card.height)}, imgOk:img.complete&&img.naturalWidth>0, imgW:Math.round(img.getBoundingClientRect().width), sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '1280 2열 배치 — 왼쪽 입력(약 430) · 오른쪽 진행/결과 카드 · 미리보기 그림 표시 · 넘침 0',
              lay['stage']['x'] >= lay['form']['r'] - 2 and lay['form']['w'] >= 380 and lay['form']['w'] <= 450 and lay['card']['w'] >= 500 and lay['imgOk'] and lay['imgW'] >= 200 and lay['sw'] <= 1281, lay)
        shot(pg, '05_studio_video_1280.png')
        # 문서 3사 카드 3열 병렬
        pg.click('#rkV920App .rk920-tab[data-v920-tab="doc"]')
        pg.wait_for_timeout(400)
        pg.fill('#rkV920PromptDoc', '87더9902 견인 150,000원, 시흥시 목감동 → 서울 강남구')
        pg.click('#rkV920GoDoc')
        gen_and_wait(pg, 'doc')
        dr = pg.evaluate("""()=>{ const cs=[...document.querySelectorAll('#rkV920ResultDoc .rk920-draft')].map(c=>{const r=c.getBoundingClientRect(); return {x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height), r:Math.round(r.right)};});
            const st=document.querySelector('#rkV920App [data-v920-pane="doc"] .rk920-stage').getBoundingClientRect(); return {cs, stageR:Math.round(st.right), sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        same_row = len(dr['cs']) == 3 and abs(dr['cs'][0]['y'] - dr['cs'][1]['y']) < 2 and abs(dr['cs'][1]['y'] - dr['cs'][2]['y']) < 2 and dr['cs'][2]['r'] <= 1280 and all(c['w'] >= 150 for c in dr['cs'])
        check(P + '1280 문서 3사 초안 카드 3열 병렬(같은 줄 · 각 150px↑ · 넘침 0)', same_row and dr['sw'] <= 1281, dr)
        shot(pg, '06_studio_doc_1280.png')
        check(P + '1280 pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  D. 회귀 — v903~v918 핵심
# ══════════════════════════════════════════════════════════════════════════════
def run_regression(br):
    print('\n== D. 회귀 (v903·v915·v916·v917·v918) 412 ==', flush=True)
    P = '[회귀] '
    ctx, pg, errs = mk(br, 412, 915, admin=True)
    try:
        api = pg.evaluate("""()=>({rk903:!!window.__rk903, rk904:!!window.__rk904Hub, rk913:!!window.__rk913 && typeof window.__rk913.tryHandle==='function',
            rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rkV918:!!window.__rkV918,
            rk909:!!window.__rk909Admin, rk101:!!window.__rk101, rk823:!!window.__rk823, rk816s:!!window.__rk816s, rk816o:!!window.__rk816o})""")
        check(P + 'v903·904·913·915·916·917·918·909·101·823·816 모듈 모두 로드', all(api.values()), api)
        s15 = pg.evaluate("()=>{ try{ return Object.keys(window.__rk915.state()||{}).length; }catch(e){ return -1; } }")
        check(P + 'v915 상태 API 정상', s15 > 0, s15)
        v918 = pg.evaluate("()=>{ const s=window.__rkV918.state(); return {keys:Object.keys(s).length, queue:Array.isArray(s.queue), drafts:Array.isArray(s.drafts), calls:s.call?Object.keys(s.call).length:0, ver:window.__rkV918.ver}; }")
        check(P + 'v918 상태 API 정상(대기열·초안·통화 기록 · ver 918)', v918['keys'] > 5 and v918['queue'] and v918['drafts'] and v918['ver'] == '918', v918)
        v917 = pg.evaluate("()=>({ver:window.__rk917.ver, cctv:!!window.__rk917.state().cctv, tabs:window.__rk917.state().cctv.tabs.length})")
        check(P + 'v917 카메라·CCTV 모듈 유지(ver 917)', v917['ver'] == '917' and v917['cctv'], v917)
        # 내 정보 · 내 서류함 · 지금 돌아가는 상황 카드
        pg.evaluate("()=>{ window.__rk101.openProfile(); }")
        pg.wait_for_function("()=>{ const p=document.getElementById('rk101Profile'); return p && !p.hidden && !!(window.__rk907 && document.getElementById('rk907SitCard')); }", timeout=9000)
        pg.wait_for_timeout(500)
        v16 = pg.evaluate("""()=>{ const p=document.getElementById('rk101Profile'); return {profile:!(!p||p.hidden), docsApi:!!window.__rk916Docs, sit:!!document.getElementById('rk907SitCard'), menu:!!document.getElementById('rk909AdminMenu'), menuBtns:document.querySelectorAll('#rk909AdminMenu .rk909-adm-btn').length}; }""")
        check(P + 'v916 내 정보 · rk907 상황 카드 · rk909 관리자 메뉴 유지', v16['profile'] and v16['docsApi'] and v16['sit'] and v16['menu'] and v16['menuBtns'] >= 5, v16)
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(500)
        # 자체 보관함 화면 정상 열림 + 상단 제작소 바
        pg.evaluate("()=>{ window.__rk101.openVault(); }")
        pg.wait_for_function("()=>{ const v=document.getElementById('rk101Vault'); return v && !v.hidden; }", timeout=6000)
        pg.wait_for_timeout(450)
        vs = pg.evaluate("""()=>{ const v=document.getElementById('rk101Vault'); const b=document.getElementById('rkV920VaultBtn'); const br=b?b.getBoundingClientRect():null; return {open:!v.hidden, bar:!!b, barIn:(()=>{ if(!br) return false; const vr=v.getBoundingClientRect(); return br.top>=vr.top && br.bottom<=vr.bottom && br.right<=innerWidth; })(), head:!!v.querySelector('.rk101-hd'), addBtn:!!document.getElementById('rk101AddBtn'), x:!!document.getElementById('rk101VaultX'), sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '자체 보관함 화면 유지(헤더·추가·닫기 버튼) + 통합 제작소 바 화면 안 · 가로 넘침 0', vs['open'] and vs['bar'] and vs['barIn'] and vs['head'] and vs['addBtn'] and vs['x'] and vs['sw'] <= vs['vw'] + 1, vs)
        pg.evaluate("()=>{ try{ window.__rk101.close(); }catch(e){} }")
        pg.wait_for_timeout(450)
        # 전체 메뉴 — 기존 타일·늘어난 타일 + 새 타일 1개
        pg.evaluate("()=>{ try{ window.__rk823.openAll(); }catch(e){} }")
        pg.wait_for_timeout(700)
        allm = pg.evaluate("""()=>{ const ts=[...document.querySelectorAll('#rk823All .rk823-tile')]; const groups=[...document.querySelectorAll('#rk823All .rk823-grp')].length;
            return {open:!document.getElementById('rk823All').hidden, n:ts.length, groups, mine:ts.filter(b=>/통합 제작소/.test(b.textContent)).length, first:/통합 제작소/.test((ts[0]||{}).textContent||''), rk834:!!document.querySelector('#rk823All [data-rk834tile="1"]'), rk840:!!document.querySelector('#rk823All [data-rk840tile="1"]'), sw:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        check(P + '홈 «≡ 전체» 메뉴 유지 — 묶음·기존 타일·rk834/rk840 타일 그대로 + «통합 제작소» 1개만 추가 · 넘침 0',
              allm['open'] and allm['n'] >= 120 and allm['mine'] == 1 and allm['first'] and allm['rk834'] and allm['rk840'] and allm['sw'] <= allm['vw'] + 1, allm)
        pg.evaluate("()=>{ try{ window.__rk823.closeAll(); }catch(e){} }")
        pg.wait_for_timeout(600)
        # 채팅·음성 도구 시트(+) — 우리 한 줄 + 기존 기능 버튼 유지 · 옛 더보기 시트도 4줄 유지
        pm = pg.evaluate("""()=>{ const pop=document.getElementById('rk71PlusPop'); const items=[...pop.querySelectorAll('.rk71-plus-item')].map(x=>x.textContent.replace(/\\s+/g,' ').trim());
            const rows=[...document.querySelectorAll('#rk816sPlusMenu .rk816s-pmrow')]; return {pop:!!pop, mine:!!pop.querySelector('#rkV920PlusBtn'), items:items.length, hasOld:items.some(t=>t.includes('만능 카메라'))&&items.some(t=>t.includes('견적서')),
              rows:rows.length, ids:rows.map(r=>r.id)}; }""")
        check(P + '채팅·음성 도구 시트(+) — 기존 기능 버튼 유지 + «통합 제작소» 1개 · 옛 더보기 시트 4줄 유지', pm['mine'] and pm['items'] >= 11 and pm['hasOld'] and pm['rows'] == 4 and all(x in pm['ids'] for x in ['rkV920PlusLegacyBtn', 'chatTransBtn', 'typeSndBtn', 'chatMoreBtn']), pm)
        pg.wait_for_timeout(200)
        # v913·v904·v903 존재 + v918 «보내» 훅 가로채지 않음 확인은 main에서 완료
        k13 = pg.evaluate("()=>Object.keys(window.__rk913||{}).length")
        k04 = pg.evaluate("()=>Object.keys(window.__rk904Hub||{}).length")
        check(P + 'v913 출동접수 · v904 통합 음성 허브 모듈 유지', k13 > 0 and k04 > 0, (k13, k04))
        check(P + '회귀 pageerror 0 · console.error 0', len(errs) == 0, errs[:6])
    finally:
        ctx.close()


with sync_playwright() as pw:
    br = pw.chromium.launch(args=ARGS)
    try:
        run_main_412(br)
        run_360(br)
        run_1280(br)
        run_regression(br)
    finally:
        br.close()

ok = sum(1 for r in R if r['ok'])
fail = [r for r in R if not r['ok']]
print('\n══════════ v920 결과: %d PASS / %d FAIL (총 %d) ══════════' % (ok, len(fail), len(R)), flush=True)
for f in fail:
    print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:360], flush=True)
print('SHOTS:', SHOTS, flush=True)
try:
    json.dump({'ver': '920', 'pass': ok, 'fail': len(fail), 'total': len(R), 'shots': SHOTS, 'results': R}, open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
except Exception as e:
    print('result json fail', e)
sys.exit(0 if not fail else 1)
