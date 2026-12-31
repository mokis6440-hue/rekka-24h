# -*- coding: utf-8 -*-
"""verify_v923.py — v923 (178·180·181 전 업종 공통 뼈대 · 10개 업종 프리셋) 로컬 검증
   규격: 412×915 · 360×700 · 1280×720
   미리보기 PNG: /workspace/shots/v923_preview/
   사용: python3 verify_v923.py [worktree] [--sec=A|B|C] [--merge]
"""
import os, sys, json, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
os.environ.setdefault('TMPDIR', '/workspace/tmp/v923_work/tmp')
os.makedirs('/workspace/tmp/v923_work/tmp', exist_ok=True)
from playwright.sync_api import sync_playwright

HERE = '/workspace/tmp/wt-v923-presets'
for _a in sys.argv[1:]:
    if not _a.startswith('--'):
        HERE = _a
OUT = '/workspace/shots/v923_preview'
os.makedirs(OUT, exist_ok=True)
RESULT_JSON = os.path.join(HERE, 'verify_result_v923.json')

PRESET_IDS = ['wrecker', 'truck', 'garage', 'restaurant', 'beauty', 'academy', 'interior', 'estate', 'hospital', 'takson']
PRESET_LB = ['렉카·구난', '화물·운송', '공업사·정비', '식당·카페', '미용·네일·피부샵', '학원·헬스·PT', '인테리어·설비·청소', '부동산·숙박', '병원·상담 안내', '탁송·대리']
BLK = ['booking', 'chart', 'board', 'quote', 'photos', 'notice']
THEME_IDS = ['sky', 'mint', 'orange', 'violet']
THEME_HEX = ['#0ea5e9', '#10b981', '#f97316', '#7c3aed']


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
BASE = 'http://127.0.0.1:%d/talk.html?v=923verify' % PORT
UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required',
        '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']

CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '600'}


def handle(route):
    req = route.request
    url = req.url
    if url.startswith('http://127.0.0.1'):
        return route.continue_()
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS_H, body='')
    if '/api/dispatch/list' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'count': 0}))
    if '/api/cctv' in url:
        return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                             body=json.dumps({'ok': True, 'items': [], 'total': 0}))
    return route.fulfill(status=200, content_type='application/json; charset=utf-8', headers=CORS_H,
                         body=json.dumps({'ok': True, 'items': [], 'reply': '모의 답변', 'intent': 'chat', 'tool': 'none', 'command': '',
                                          'params': {}, 'confidence': 1, 'needs_confirm': False, 'candidates': [], 'fallback': False},
                                         ensure_ascii=False))


INIT = ("try{localStorage.setItem('rk_prelaunch_ok','4984');localStorage.setItem('rk_intro_seen_v1','1');"
        "localStorage.setItem('rk_admin_key_v1','4984');"
        "localStorage.removeItem('rk882_engine_v1');localStorage.removeItem('rk834_home_widgets_v1');"
        "localStorage.removeItem('rk_talk_favs_v1');localStorage.removeItem('rk101_profile_v1');"
        "localStorage.setItem('rk866_alert_on_v1','0');}catch(e){}")

HELP = r"""
window.__v923h = {
  vis: function(el){ if(!el) return false; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return cs.display!=='none' && cs.visibility!=='hidden' && parseFloat(cs.opacity)>0.05 && r.width>1 && r.height>1; },
  rect: function(el){ var r=el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)}; }
};
"""

R = []
SHOTS = []


def check(name, ok, detail=''):
    R.append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:600]})
    print(('  ok   ' if ok else '  FAIL ') + name + ('' if ok else '  -> ' + str(detail)[:480]), flush=True)
    return ok


def st(pg):
    return pg.evaluate("()=>window.__rkV923.state()")


def wait_ready(pg):
    pg.wait_for_function("()=>!!window.__talk && !!window.__rkV923 && !!window.__rkV921 && !document.getElementById('rkBootCurtain')", timeout=90000)
    pg.wait_for_timeout(900)


def mk(br, w, h, admin=True, extra=''):
    mobile = w < 900
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile,
                         user_agent=(UA_AND if mobile else None), geolocation={'latitude': 37.3345, 'longitude': 126.8634},
                         permissions=['geolocation'], locale='ko-KR', timezone_id='Asia/Seoul', color_scheme='light')
    ctx.add_init_script(INIT + "\n" + HELP + "\n" + extra)
    ctx.route('**/*', handle)
    errs = []
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console.error: ' + m.text[:260]) if m.type == 'error' else None)
    pg.goto(BASE, wait_until='load', timeout=90000)
    wait_ready(pg)
    return ctx, pg, errs


def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    SHOTS.append(p)
    return p


def add_help(pg):
    pg.evaluate(HELP)


def go_back(pg, wait=900):
    pg.go_back()
    pg.wait_for_timeout(wait)


def reset_home(pg):
    pg.evaluate("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(600)


def open_app(pg):
    pg.evaluate("()=>{ try{ window.__rkV923.open(); }catch(e){} }")
    pg.wait_for_timeout(600)


def body_top(pg):
    pg.evaluate("()=>{ const b=document.getElementById('rkV923Body'); if(b) b.scrollTop=0; }")
    pg.wait_for_timeout(150)


def toast_gone(pg):
    try:
        pg.wait_for_function("()=>{ const t=document.getElementById('rkV923Toast'); return !t || !t.classList.contains('is-on'); }", timeout=6000)
    except Exception:
        pass
    pg.wait_for_timeout(120)


def pill_center(pg):
    pg.evaluate("()=>{ const on=document.querySelector('#rkV923Pills .rk923-pill.is-on'); if(on && on.scrollIntoView) on.scrollIntoView({block:'nearest', inline:'center'}); }")
    pg.wait_for_timeout(120)


def select_pill(pg, pid):
    pg.locator('#rkV923Pills .rk923-pill[data-rk923-preset="%s"]' % pid).click()
    pg.wait_for_timeout(160)


# ══════════════════════════════════════════════════════════════════════════════
#  A. 412×915 — 전체 흐름 + 미리보기 01~04
# ══════════════════════════════════════════════════════════════════════════════
def run_a_412(br):
    print('\n== A. 412×915 전 업종 프리셋 · 미리보기 · 내 버튼 · 말로 명령 · XSS · 병원 · LIFO ==', flush=True)
    P = '[412] '
    ctx, pg, errs = mk(br, 412, 915)
    dialogs = []

    def _d(d):
        dialogs.append(d.message)
        try:
            d.dismiss()
        except Exception:
            pass
    pg.on('dialog', _d)
    try:
        add_help(pg)
        s0 = st(pg)
        check(P + '모듈 로드 — __rkV923 ver 923 · 기본 렉카·구난 · 열기 전 hidden · talk 훅 설치', s0['ver'] == '923' and s0['open'] is False and s0['preset'] == 'wrecker' and s0['hooked'] is True and s0['geom']['hidden'] is True, (s0['ver'], s0['preset'], s0['hooked']))
        presets = pg.evaluate("()=>window.__rkV923.presets()")
        blocks = pg.evaluate("()=>window.__rkV923.blocks()")
        themes = pg.evaluate("()=>window.__rkV923.themes()")
        check(P + '10개 업종 프리셋 정의 — 순서·이름 일치', [p['id'] for p in presets] == PRESET_IDS and [p['lb'] for p in presets] == PRESET_LB, [(p['id'], p['lb']) for p in presets])
        check(P + '공통 뼈대 위젯 블록 6종(예약·접수 / 고객·차트 / 출석·진행표 / 견적·요금 계산 / 사진 기록·앨범 / 알림 문자·홍보) — 10개 업종 모두 6블록', blocks == BLK and all(p['blockTypes'] == BLK and p['blocks'] == 6 for p in presets), (blocks, [p['blocks'] for p in presets]))
        check(P + '업종별 핵심 버튼 4~6개 · 상호 예시 10개 서로 다름 · 전용 주소 rekka24h.kr/@아이디 10개 서로 다름',
              all(4 <= len(p['buttons']) <= 6 for p in presets) and len(set(p['shop'] for p in presets)) == 10 and len(set(p['handle'] for p in presets)) == 10 and all(p['url'].startswith('rekka24h.kr/@') for p in presets),
              [(len(p['buttons']), p['shop'], p['url']) for p in presets])
        check(P + '테마 색 4종(하늘·민트·주황·보라) · 업종별 대표 색 테마 지정', [t['name'] for t in themes] == ['하늘', '민트', '주황', '보라'] and all(p['theme'] in THEME_IDS for p in presets), themes)
        check(P + '병원 프리셋만 EMR 안내 대상 · 나머지 9개는 EMR 안내 없음', [p['id'] for p in presets if p['emr']] == ['hospital'], [p['id'] for p in presets if p['emr']])

        # ── ≡ 전체 메뉴 타일 → 진입
        pg.click('#rk914HomeAll')
        pg.wait_for_timeout(900)
        tile = pg.evaluate(r"""()=>{ try{ window.__rkV923.ensureTile(); }catch(e){} const all=document.getElementById('rk823All');
            const ts=all? [...all.querySelectorAll('.rk823-tile')] : [];
            const mine=ts.filter(b=>/내 가게 앱 만들기/.test(b.textContent||''));
            const sub=mine[0]&&mine[0].querySelector('.sub')? mine[0].querySelector('.sub').textContent.trim():'';
            const idx=ts.indexOf(mine[0]);
            return {open: !!(all&&!all.hidden), n: ts.length, cnt: mine.length, txt: mine[0]? mine[0].textContent.replace(/\s+/g,' ').trim():'', attr: mine[0]? mine[0].getAttribute('data-rk923tile'):'', sub: sub, idx: idx,
              first: ts[0]? ts[0].textContent.replace(/\s+/g,' ').trim():'', has920: ts.some(b=>/통합 제작소/.test(b.textContent||''))}; }""")
        check(P + '≡ 전체 메뉴에 «내 가게 앱 만들기» 타일 1개 추가(기존 타일 120칸 이상 유지 · «통합 제작소» 첫 타일 그대로)', tile['open'] and tile['cnt'] == 1 and '내 가게 앱 만들기' in tile['txt'] and '전 업종 10개 프리셋' in tile['sub'] and tile['n'] >= 120 and tile['attr'] == '1' and '통합 제작소' in tile['first'] and tile['has920'] and tile['idx'] == 1, tile)
        pg.evaluate("()=>{ const ts=[...document.querySelectorAll('#rk823All .rk823-tile')]; const me=ts.find(b=>/내 가게 앱 만들기/.test(b.textContent||'')); if(me) me.click(); }")
        pg.wait_for_timeout(1000)
        s1 = st(pg)
        geo = pg.evaluate("()=>window.__v923h.rect(document.getElementById('rkV923App'))")
        hid = pg.evaluate("()=>document.getElementById('rkV923App').hidden")
        hd = pg.evaluate("()=>{ const b=document.querySelector('#rkV923App .rk923-hd-tx b'); const bk=document.getElementById('rkV923Back'); return {t:b?b.textContent:'', back: window.__v923h.vis(bk)}; }")
        check(P + '타일 탭 → 내 가게 앱 전체 화면 열림(기본 렉카·구난 · LIFO v923presets 1겹)', s1['open'] is True and s1['preset'] == 'wrecker' and s1['stack'][-1:] == ['v923presets'] and hid is False, (s1['open'], s1['preset'], s1['stack'], hid))
        check(P + '오버레이 412×915 꽉 참 · 제목 «내 가게 앱 만들기» · 뒤로 버튼 보임', geo['w'] == 412 and geo['h'] == 915 and '내 가게 앱 만들기' in hd['t'] and hd['back'], (geo, hd))

        # ── 상단 업종 알약 10개
        pills = pg.evaluate(r"""()=>[...document.querySelectorAll('#rkV923Pills .rk923-pill')].map(b=>({id:b.getAttribute('data-rk923-preset'), t:b.textContent.replace(/\s+/g,' ').trim(), on:b.classList.contains('is-on')}))""")
        check(P + '상단 업종 선택 가로 알약 10개(즉시 전환) — 순서·이름 일치 · 렉카·구난 선택', len(pills) == 10 and [x['id'] for x in pills] == PRESET_IDS and [x['t'] for x in pills] == PRESET_LB and pills[0]['on'] is True, pills)

        # ── 10개 업종 전부 전환·미리보기 갱신
        seen_shop = []
        for i, pid in enumerate(PRESET_IDS):
            select_pill(pg, pid)
            s = st(pg)
            pr = pg.evaluate(r"""()=>{ const el=document.getElementById('rkV923Preview'); const bs=[...el.querySelectorAll('.rk923-blk')]; const qb=[...el.querySelectorAll('.rk923-qbtn')];
                const sh=el.querySelector('.rk923-shopname'), hd=el.querySelector('.rk923-handle'), br=el.querySelector('.rk923-brand');
                return {preset:el.getAttribute('data-preset'), theme:el.getAttribute('data-theme'), shop: sh? sh.textContent:'', handle: hd? hd.textContent:'', brand: br? br.textContent.trim():'',
                  blocks: bs.length, types: bs.map(b=>b.getAttribute('data-blk')), qbtns: qb.length, call: (el.querySelector('.rk923-calltx')||{textContent:''}).textContent,
                  text: el.textContent.replace(/\s+/g,' ')}; }""")
            onpill = pg.evaluate(r"""(id)=>{ const on=[...document.querySelectorAll('#rkV923Pills .rk923-pill.is-on')]; return on.length===1 && on[0].getAttribute('data-rk923-preset')===id; }""", pid)
            p = presets[i]
            ok = (s['preset'] == pid and pr['preset'] == pid and pr['shop'] == p['shop'] and pr['handle'] == 'rekka24h.kr/@' + p['handle']
                  and pr['blocks'] == 6 and pr['types'] == BLK and pr['qbtns'] == len(p['buttons'])
                  and all(x in pr['text'] for x in p['buttons']) and p['shop'] in pr['text'] and ('rekka24h.kr/@' + p['handle']) in pr['text']
                  and '레키로 만든 앱' in pr['brand'] and '전화 연결' in pr['call'] and onpill)
            seen_shop.append(pr['shop'])
            check(P + '업종 전환 %d/10 «%s» → 1면 갱신(%s · 블록 6 · 핵심 버튼 %d + 전화 + 주소)' % (i + 1, p['lb'], p['shop'], len(p['buttons'])), ok, (pid, s['preset'], pr['preset'], pr['shop'], pr['blocks'], pr['types'], pr['qbtns'], pr['call'], onpill))
        check(P + '10개 업종 상호 예시 10개 모두 서로 다름(전환 시 1면 텍스트 갱신)', len(set(seen_shop)) == 10, seen_shop)

        # ── 미리보기 PNG 01~03
        select_pill(pg, 'restaurant')
        body_top(pg)
        toast_gone(pg)
        shot(pg, '01_preset_restaurant_412.png')
        check(P + '미리보기 01 저장 — 식당·카페(412)', os.path.exists(os.path.join(OUT, '01_preset_restaurant_412.png')), '')
        select_pill(pg, 'beauty')
        body_top(pg)
        toast_gone(pg)
        shot(pg, '02_preset_beauty_412.png')
        check(P + '미리보기 02 저장 — 미용·네일·피부샵(412)', os.path.exists(os.path.join(OUT, '02_preset_beauty_412.png')), '')
        select_pill(pg, 'interior')
        body_top(pg)
        toast_gone(pg)
        shot(pg, '03_preset_interior_412.png')
        check(P + '미리보기 03 저장 — 인테리어·설비·청소(412)', os.path.exists(os.path.join(OUT, '03_preset_interior_412.png')), '')
        select_pill(pg, 'restaurant')

        # ── 테마 색 4종 + 기본 복원
        sw = pg.evaluate(r"""()=>[...document.querySelectorAll('#rkV923Swatches .rk923-sw')].map(b=>({i:b.getAttribute('data-rk923-theme'), t:b.textContent.trim(), on:b.classList.contains('is-on')}))""")
        check(P + '테마 색 4종 버튼(하늘·민트·주황·보라) · 식당 기본색 주황 선택', len(sw) == 4 and [x['t'] for x in sw] == ['하늘', '민트', '주황', '보라'] and sw[2]['on'] is True, sw)
        th_ok = True
        th_det = []
        for i in range(4):
            pg.locator('#rkV923Swatches .rk923-sw[data-rk923-theme="%d"]' % i).click()
            pg.wait_for_timeout(140)
            q = pg.evaluate(r"""()=>{ const el=document.getElementById('rkV923Preview'); return {theme:el.getAttribute('data-theme'), ac:getComputedStyle(el).getPropertyValue('--ac').trim().toLowerCase()}; }""")
            s = st(pg)
            ok = q['theme'] == THEME_IDS[i] and q['ac'] == THEME_HEX[i] and s['theme'] == THEME_IDS[i]
            th_ok = th_ok and ok
            th_det.append((i, q, s['theme'], s['themeOverride']))
        check(P + '테마 색 4종 즉시 전환 — 미리보기 대표색(--ac·data-theme) 바로 바뀜', th_ok, th_det)
        pg.click('#rkV923Reset')
        pg.wait_for_timeout(300)
        sr = st(pg)
        check(P + '«기본 복원» 1탭 → 렉카·구난 · 기본 테마 · 나만의 버튼 0', sr['preset'] == 'wrecker' and sr['theme'] == 'sky' and sr['themeOverride'] is None and sr['customCount'] == 0 and '기본 화면' in (sr['lastToast'] or {}).get('text', ''), (sr['preset'], sr['theme'], sr['customCount'], sr['lastToast']))

        # ── 나만의 버튼 추가 + 영속 + 새로고침 유지 + 기본 복원
        select_pill(pg, 'restaurant')
        pg.fill('#rkV923BtnName', '김부장님 전화')
        pg.select_option('#rkV923BtnAct', 'phone')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(300)
        sc = st(pg)
        dom = pg.evaluate(r"""()=>{ const pv=document.getElementById('rkV923Preview'); const qbs=[...pv.querySelectorAll('.rk923-qbtn.is-custom')];
            const chips=[...document.querySelectorAll('#rkV923CustomList .rk923-cchip')];
            return {q: qbs.map(b=>({t:b.textContent.replace(/\s+/g,' ').trim(), act:b.getAttribute('data-act'), own: !!b.querySelector('.rk923-own')})),
              chips: chips.map(c=>c.textContent.replace(/\s+/g,' ').trim()), qbtnAll: pv.querySelectorAll('.rk923-qbtn').length}; }""")
        ls = pg.evaluate("()=>{ try{return JSON.parse(localStorage.getItem('rk923_store_v1')||'{}');}catch(e){return {};} }")
        acc = sc['acct']
        accs = ls.get('accounts', {}) if isinstance(ls, dict) else {}
        acc_row = accs.get(acc, {}) if isinstance(accs, dict) else {}
        rlist = (acc_row.get('custom', {}) or {}).get('restaurant', []) if isinstance(acc_row, dict) else []
        ls_ok = (acc_row.get('preset') == 'restaurant' and len(rlist) == 1 and rlist[0].get('name') == '김부장님 전화' and rlist[0].get('act') == 'phone')
        check(P + '나만의 버튼 추가 «김부장님 전화 · 전화» → 1면 핵심 버튼에 «내 버튼» 배지와 등장(핵심 5 + 내 버튼 1)',
              sc['customCount'] == 1 and sc['custom'][0]['name'] == '김부장님 전화' and sc['custom'][0]['act'] == 'phone'
              and len(dom['q']) == 1 and '김부장님 전화' in dom['q'][0]['t'] and dom['q'][0]['act'] == 'phone' and dom['q'][0]['own'] is True
              and dom['qbtnAll'] == 6 and any('김부장님 전화' in c and '전화' in c for c in dom['chips']), (sc['custom'], dom))
        check(P + '계정별 localStorage rk923_store_v1 영속 저장(accounts.%s · preset·custom)' % acc, ls.get('v') == 1 and ls_ok, (acc, ls))
        pg.fill('#rkV923BtnName', '김부장님 전화')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(250)
        sdup = st(pg)
        check(P + '같은 이름 중복 추가 차단(개수 유지 · 안내)', sdup['customCount'] == 1 and '같은 이름' in (sdup['lastToast'] or {}).get('text', ''), sdup['lastToast'])
        pg.fill('#rkV923BtnName', '')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(250)
        sem = st(pg)
        check(P + '빈 이름 추가 차단(개수 유지 · 안내)', sem['customCount'] == 1 and '버튼 이름' in (sem['lastToast'] or {}).get('text', ''), sem['lastToast'])
        pg.select_option('#rkV923BtnAct', 'guide')
        pg.fill('#rkV923BtnName', '영업시간 안내')
        pg.press('#rkV923BtnName', 'Enter')
        pg.wait_for_timeout(250)
        s2c = st(pg)
        check(P + 'Enter 키로도 버튼 추가(«영업시간 안내 · 안내» · 2개)', s2c['customCount'] == 2 and any(c['name'] == '영업시간 안내' and c['act'] == 'guide' for c in s2c['custom']), s2c['custom'])
        pg.locator('#rkV923CustomList [data-rk923-rm]').nth(1).click()
        pg.wait_for_timeout(250)
        sdel = st(pg)
        still = pg.evaluate("()=>[...document.querySelectorAll('#rkV923Preview .rk923-qbtn.is-custom')].map(b=>b.textContent).join(' ').includes('영업시간 안내')")
        check(P + '내 버튼 삭제(×) → 1개로 줄고 1면에서도 사라짐', sdel['customCount'] == 1 and sdel['custom'][0]['name'] == '김부장님 전화' and still is False, sdel['custom'])
        pg.locator('#rkV923Preview .rk923-qbtn.is-custom').first.click()
        pg.wait_for_timeout(250)
        qct = st(pg)
        check(P + '내 버튼 탭 → «김부장님 전화» 전화 연결 동작 안내(시뮬레이션)', qct['stats']['quick'] >= 1 and '김부장님 전화' in (qct['lastToast'] or {}).get('text', '') and '전화' in (qct['lastToast'] or {}).get('text', ''), qct['lastToast'])

        # 새로고침 영속 유지
        pg.reload(wait_until='load')
        wait_ready(pg)
        sr2 = st(pg)
        check(P + '새로고침 후 영속 유지 — 업종 «식당·카페» · 내 버튼 «김부장님 전화» 남아 있음', sr2['preset'] == 'restaurant' and sr2['customCount'] == 1 and sr2['custom'][0]['name'] == '김부장님 전화', (sr2['preset'], sr2['custom']))
        open_app(pg)
        dom2 = pg.evaluate(r"""()=>{ const on=[...document.querySelectorAll('#rkV923Pills .rk923-pill.is-on')]; const q=[...document.querySelectorAll('#rkV923Preview .rk923-qbtn.is-custom')]; return {on: on.map(b=>b.getAttribute('data-rk923-preset')), q: q.map(b=>b.textContent.replace(/\s+/g,' ').trim()), shop:(document.querySelector('#rkV923Preview .rk923-shopname')||{textContent:''}).textContent}; }""")
        check(P + '새로고침 후 열기 → 식당 알약 선택됨 · 1면에 «김부장님 전화» 내 버튼 그대로', dom2['on'] == ['restaurant'] and len(dom2['q']) == 1 and '김부장님 전화' in dom2['q'][0] and dom2['shop'] == '시흥 목감 순대국', dom2)
        body_top(pg)
        pill_center(pg)
        toast_gone(pg)
        shot(pg, '04_preset_custom_button_412.png')
        check(P + '미리보기 04 저장 — 나만의 버튼 추가·영속(412)', os.path.exists(os.path.join(OUT, '04_preset_custom_button_412.png')), '')

        # 기본 복원 + 새로고침 유지
        pg.click('#rkV923Reset')
        pg.wait_for_timeout(300)
        srst = st(pg)
        check(P + '«기본 복원» → 렉카·구난으로 복귀 · 내 버튼 0 · 미리보기 «렉카연대 24시 구난»', srst['preset'] == 'wrecker' and srst['customCount'] == 0 and '렉카연대 24시 구난' in srst['previewText'], (srst['preset'], srst['customCount']))
        pg.reload(wait_until='load')
        wait_ready(pg)
        srst2 = st(pg)
        check(P + '복원 상태도 새로고침 후 유지(렉카·구난 · 내 버튼 0)', srst2['preset'] == 'wrecker' and srst2['customCount'] == 0, (srst2['preset'], srst2['customCount']))
        open_app(pg)

        # ── 말로 명령 3종 (applyVoiceCommand)
        v1 = pg.evaluate("()=>window.__rkV923.applyVoiceCommand('식당으로 바꿔줘')")
        pg.wait_for_timeout(250)
        s_v1 = st(pg)
        check(P + '말로 명령 ① «식당으로 바꿔줘» → 식당·카페 1면으로 전환', v1.get('handled') is True and v1.get('kind') == 'preset' and v1.get('preset') == 'restaurant' and s_v1['preset'] == 'restaurant' and '식당·카페' in v1.get('reply', ''), v1)
        v2 = pg.evaluate("()=>window.__rkV923.applyVoiceCommand('‘김부장님 전화’ 버튼 추가해줘')")
        pg.wait_for_timeout(250)
        s_v2 = st(pg)
        check(P + '말로 명령 ② «‘김부장님 전화’ 버튼 추가해줘» → 전화 버튼 추가', v2.get('handled') is True and v2.get('kind') == 'add' and v2.get('button') == {'name': '김부장님 전화', 'act': 'phone'} and s_v2['customCount'] == 1 and s_v2['custom'][0]['name'] == '김부장님 전화' and s_v2['custom'][0]['act'] == 'phone', v2)
        v3 = pg.evaluate("()=>window.__rkV923.applyVoiceCommand('기본 화면으로 복원해줘')")
        pg.wait_for_timeout(250)
        s_v3 = st(pg)
        check(P + '말로 명령 ③ «기본 화면으로 복원해줘» → 렉카·구난 복원 · 내 버튼 0', v3.get('handled') is True and v3.get('kind') == 'reset' and s_v3['preset'] == 'wrecker' and s_v3['customCount'] == 0, v3)
        v4 = pg.evaluate("()=>window.__rkV923.applyVoiceCommand('오늘 날씨 어때')")
        check(P + '말로 명령 아님(«오늘 날씨 어때») → handled=false 로 다른 기능에 양보', v4.get('handled') is False and st(pg)['preset'] == 'wrecker', v4)
        pg.fill('#rkV923Voice', '미용실로 바꿔줘')
        pg.click('#rkV923VoiceGo')
        pg.wait_for_timeout(300)
        vu = st(pg)
        check(P + '말로 명령 입력칸 + [말로 실행] → «미용실로 바꿔줘» = 미용·네일·피부샵 전환', vu['preset'] == 'beauty' and pg.evaluate("()=>document.getElementById('rkV923Voice').value") == '', vu['preset'])
        pg.fill('#rkV923Voice', '기본 화면으로 복원해줘')
        pg.click('#rkV923VoiceGo')
        pg.wait_for_timeout(300)
        check(P + '말로 실행 «기본 화면으로 복원해줘» → 렉카·구난 복원', st(pg)['preset'] == 'wrecker', st(pg)['preset'])
        hook = pg.evaluate("()=>window.__talk.handleUserText('내 가게를 식당으로 바꿔줘')")
        pg.wait_for_timeout(600)
        shk = st(pg)
        check(P + '대화·음성 훅 — «내 가게를 식당으로 바꿔줘» 를 __rkV923 이 가로채 식당 전환', hook is True and shk['preset'] == 'restaurant', (hook, shk['preset']))
        pg.evaluate("()=>window.__rkV923.reset()")
        pg.wait_for_timeout(250)

        # ── XSS 이스케이프
        XSS1 = '<img src=x onerror=window.__v923xss=1>'
        select_pill(pg, 'restaurant')
        pg.fill('#rkV923BtnName', XSS1)
        pg.select_option('#rkV923BtnAct', 'guide')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(400)
        xs = pg.evaluate(r"""()=>{ const pv=document.getElementById('rkV923Preview'); const cl=document.getElementById('rkV923CustomList');
            const cb=[...pv.querySelectorAll('.rk923-qbtn.is-custom b')];
            return {xss: window.__v923xss===undefined? null: window.__v923xss, imgs: pv.querySelectorAll('img').length, rawImg: pv.innerHTML.indexOf('<img')>=0,
              chip: cl.textContent, qb: cb.map(b=>b.textContent)}; }""")
        XSS2 = '<img src=y onerror=window.__v923xss=2>'
        v_x = pg.evaluate("(t)=>window.__rkV923.applyVoiceCommand('‘'+t+'’ 버튼 추가해줘')", XSS2)
        pg.wait_for_timeout(350)
        xs2 = pg.evaluate(r"""()=>{ const pv=document.getElementById('rkV923Preview'); const cl=document.getElementById('rkV923CustomList');
            return {xss: window.__v923xss===undefined? null: window.__v923xss, imgs: pv.querySelectorAll('img').length, rawImg: pv.innerHTML.indexOf('<img')>=0, chip: cl.textContent}; }""")
        check(P + 'XSS 이스케이프(직접 입력) — <img onerror> 버튼 이름이 글자 그대로만 보임(실행 0 · img 0 · innerHTML 원문 없음)', xs['xss'] is None and xs['imgs'] == 0 and xs['rawImg'] is False and XSS1 in xs['chip'] and xs['qb'] == [XSS1], xs)
        check(P + 'XSS 이스케이프(말로 명령) — ‘<img onerror>’ 도 글자 그대로 · 실행 0 · img 0 · 대화상자 0', v_x.get('handled') is True and xs2['xss'] is None and xs2['imgs'] == 0 and xs2['rawImg'] is False and XSS2 in xs2['chip'] and dialogs == [], (v_x, xs2, dialogs))
        pg.evaluate("()=>window.__rkV923.reset()")
        pg.wait_for_timeout(250)

        # ── 병원 프리셋 EMR 안내
        select_pill(pg, 'hospital')
        sh = st(pg)
        emr = pg.evaluate(r"""()=>{ const e=document.getElementById('rkV923Emr'); const pv=document.getElementById('rkV923Preview'); if(!e) return null; const r=window.__v923h.rect(e); const b=pv.querySelector('.rk923-boundary'); return {vis:window.__v923h.vis(e), txt:e.textContent.replace(/\s+/g,' ').trim(), r:r, btxt: b? b.textContent.replace(/\s+/g,' ').trim():'', inVp: r.x>=0 && r.r<=412 && r.w>0}; }""")
        check(P + '병원·상담 안내 프리셋 → «EMR 외부 연동 필요» 안내 노출(화면 안)', sh['preset'] == 'hospital' and emr is not None and emr['vis'] is True and 'EMR' in emr['txt'] and '외부 공식 연동' in emr['txt'] and '필요' in emr['txt'] and emr['inVp'], (sh['preset'], emr))
        check(P + '외부 공식 연동 경계 안내(PG/VAN 카드 결제 · 세무신고 홈택스) 상시 표시', emr is not None and 'PG/VAN' in emr['btxt'] and '세무신고' in emr['btxt'] and '외부 공식 연동' in emr['btxt'], emr['btxt'] if emr else None)
        select_pill(pg, 'restaurant')
        check(P + '병원 외 업종에는 EMR 안내 없음', pg.evaluate("()=>!document.getElementById('rkV923Emr')"), st(pg)['preset'])
        select_pill(pg, 'hospital')

        # ── 설치·출시 안내 모달
        pg.click('#rkV923InfoQr')
        pg.wait_for_timeout(300)
        qr = pg.evaluate(r"""()=>{ const m=document.getElementById('rkV923Modal'); const c=m.querySelector('.rk923-modal-card'); const r=window.__v923h.rect(c); const tx=m.textContent.replace(/\s+/g,' '); return {open: !m.hidden, ttl: document.getElementById('rkV923ModalTtl').textContent, txt: tx, r:r}; }""")
        check(P + '하단 [QR·홈 아이콘 설치 안내 (무료)] 모달 — 무료①②/유료③(약 3.5만 원)·PWA·솔직한 안내 사실 그대로', qr['open'] is True and 'QR' in qr['ttl'] and '무료' in qr['ttl'] and 'PWA' in qr['txt'] and '약 3.5만 원' in qr['txt'] and '무료 ①' in qr['txt'] and '유료 ③' in qr['txt'] and '솔직한 안내' in qr['txt'] and '미리보기 단계' in qr['txt'] and qr['r']['r'] <= 412, qr)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)
        se = st(pg)
        check(P + 'Esc → 안내 모달만 닫히고 앱 유지(LIFO)', se['modal'] == '' and se['open'] is True and pg.evaluate("()=>document.getElementById('rkV923Modal').hidden"), (se['modal'], se['open']))
        pg.click('#rkV923InfoStore')
        pg.wait_for_timeout(300)
        stn = pg.evaluate(r"""()=>{ const m=document.getElementById('rkV923Modal'); return {open: !m.hidden, ttl: document.getElementById('rkV923ModalTtl').textContent, txt:m.textContent.replace(/\s+/g,' ')}; }""")
        check(P + '[Play Store 단독 출시 (유료 옵션 안내)] 모달 — 자체 개발자 계정 약 3.5만 원 + 심사 · 판매 전 안내만', stn['open'] is True and 'Play Store' in stn['ttl'] and '유료' in stn['ttl'] and '약 3.5만 원' in stn['txt'] and '판매 전' in stn['txt'] and '무료 대안' in stn['txt'], stn['ttl'])
        pg.click('#rkV923ModalX')
        pg.wait_for_timeout(250)
        check(P + '안내 모달 X 닫기 → 앱 유지 · 모달 닫힘', st(pg)['modal'] == '' and st(pg)['open'] is True, st(pg)['modal'])

        # ── 1면 버튼 · 문자 초안 복사 시뮬레이션
        pg.locator('#rkV923Preview .rk923-qbtn').first.click()
        pg.wait_for_timeout(250)
        qt = st(pg)
        check(P + '1면 핵심 버튼 탭 → 시뮬레이션 안내만(외부 연결·발송 0)', '미리보기' in (qt['lastToast'] or {}).get('text', '') and qt['stats']['quick'] >= 1, qt['lastToast'])
        pg.locator('#rkV923Preview [data-rk923-copy]').click()
        pg.wait_for_timeout(250)
        check(P + '알림 문자 «초안 복사» → 복사 시뮬레이션 안내(실발송 0)', '문자 초안' in (st(pg)['lastToast'] or {}).get('text', ''), st(pg)['lastToast'])

        # ── 뒤로가기 1번 LIFO → 앱만 닫히고 홈 유지
        before = st(pg)
        go_back(pg, 1000)
        sa = st(pg)
        aft = pg.evaluate("()=>({hidden: document.getElementById('rkV923App').hidden, cls: document.documentElement.classList.contains('rk923-open'), path: location.pathname.split('/').pop(), allHidden: (()=>{const a=document.getElementById('rk823All'); return !a||a.hidden;})()})")
        check(P + '뒤로가기 1번(LIFO) → 내 가게 앱만 닫힘 · 스택 비움 · talk.html 홈 유지', before['open'] is True and sa['open'] is False and aft['hidden'] is True and aft['cls'] is False and aft['path'] == 'talk.html' and 'v923presets' not in sa['stack'] and aft['allHidden'], (before['open'], sa['open'], sa['stack'], aft))

        # ── 기존 홈 회귀 0
        reset_home(pg)
        dock = pg.evaluate(r"""()=>{ const ids=['rk103Talk','rk103Cam','rk103Road','rk103Rekki']; const out={}; ids.forEach(function(i){ const e=document.getElementById(i); out[i]= e? window.__v923h.vis(e):false; }); const h=document.getElementById('rk914HomeAll'); out.rk914HomeAll = h? window.__v923h.vis(h):false; return out; }""")
        api = pg.evaluate("()=>({rk915:!!window.__rk915, rk916:!!window.__rk916, rk916Docs:!!window.__rk916Docs, rk917:!!window.__rk917, rkV918:!!window.__rkV918, rk913:!!window.__rk913, rk866:!!window.__rk866, rk823:!!window.__rk823, rk920:!!window.__rkV920, rk921:!!window.__rkV921})")
        check(P + '회귀: 홈 도크(말로 다 한다·카메라·로드뷰·레키톡)+≡전체 그대로 보임', all(dock.values()), dock)
        check(P + '회귀: v913/v915/v916/v917/v918/v920/v921 모듈 로드 유지', all(api.values()), api)
        ov = pg.evaluate("()=>({sw: document.documentElement.scrollWidth, vw: innerWidth})")
        check(P + '회귀: 홈 가로 넘침 0', ov['sw'] <= 412, ov)
        check(P + 'A pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  B. 360×700
# ══════════════════════════════════════════════════════════════════════════════
def run_b_360(br):
    print('\n== B. 360×700 — 가로 넘침 0 · 프리셋 · 내 버튼 · 안내 모달 ==', flush=True)
    P = '[360] '
    ctx, pg, errs = mk(br, 360, 700)
    try:
        add_help(pg)
        open_app(pg)
        g = pg.evaluate(r"""()=>{ const app=document.getElementById('rkV923App'); const b=document.getElementById('rkV923Body'); const r=app.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), sw:document.documentElement.scrollWidth, asw:app.scrollWidth, bsw:b.scrollWidth, vw:innerWidth, hidden:app.hidden}; }""")
        check(P + '앱 열림 · 360×700 꽉 참 · 가로 넘침 0(문서·앱·본문)', g['hidden'] is False and g['w'] == 360 and g['h'] == 700 and g['sw'] <= 360 and g['asw'] <= 360 and g['bsw'] <= 360, g)
        for pid in ['restaurant', 'hospital', 'takson']:
            select_pill(pg, pid)
            s = st(pg)
            check(P + '업종 전환 «%s» → 1면 갱신(%s)' % (s['presetName'], s['shop']), s['preset'] == pid and s['shop'] in s['previewText'] and s['url'] in s['previewText'], (s['preset'], s['shop']))
        select_pill(pg, 'hospital')
        emr = pg.evaluate(r"""()=>{ const e=document.getElementById('rkV923Emr'); if(!e) return null; const r=window.__v923h.rect(e); return {vis:window.__v923h.vis(e), r:r, txt:e.textContent.replace(/\s+/g,' ').trim()}; }""")
        check(P + '병원 EMR 안내 360 화면 안(가로 넘침 0)', emr is not None and emr['vis'] and 'EMR' in emr['txt'] and emr['r']['x'] >= 0 and emr['r']['r'] <= 360, emr)
        fit = pg.evaluate(r"""()=>{ const out=[]; const els=[...document.querySelectorAll('#rkV923App button, #rkV923App input, #rkV923App select')];
            for(const e of els){ if(e.closest('.rk923-pills')) continue; if(!window.__v923h.vis(e)) continue; const r=e.getBoundingClientRect(); if(r.left < -0.5 || r.right > 360.5) out.push({t:(e.textContent||e.id||'').replace(/\s+/g,' ').trim().slice(0,16), r:window.__v923h.rect(e)}); }
            return out; }""")
        check(P + '360 화면: 알약 가로 스크롤 밖 모든 버튼·입력·선택이 화면 안(넘침 0)', fit == [], fit)
        select_pill(pg, 'restaurant')
        pg.fill('#rkV923BtnName', '김부장님 전화')
        pg.select_option('#rkV923BtnAct', 'phone')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(250)
        check(P + '360 나만의 버튼 추가', st(pg)['customCount'] == 1 and st(pg)['custom'][0]['name'] == '김부장님 전화', st(pg)['custom'])
        ovb = pg.evaluate("()=>({sw: document.documentElement.scrollWidth, bsw: document.getElementById('rkV923Body').scrollWidth})")
        check(P + '360 내 버튼 추가 후에도 가로 넘침 0', ovb['sw'] <= 360 and ovb['bsw'] <= 360, ovb)
        pg.click('#rkV923InfoQr')
        pg.wait_for_timeout(300)
        mod = pg.evaluate(r"""()=>{ const m=document.getElementById('rkV923Modal'); const c=m.querySelector('.rk923-modal-card'); const r=c.getBoundingClientRect(); return {open:!m.hidden, r:{x:Math.round(r.x),r:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height)}, sw:document.documentElement.scrollWidth}; }""")
        check(P + '360 안내 모달 화면 안(넓이 꽉 · 가로 넘침 0)', mod['open'] and mod['r']['x'] >= 0 and mod['r']['r'] <= 360 and mod['sw'] <= 360, mod)
        pg.click('#rkV923ModalX')
        pg.wait_for_timeout(250)
        v = pg.evaluate("()=>window.__rkV923.applyVoiceCommand('식당으로 바꿔줘')")
        pg.wait_for_timeout(200)
        check(P + '360 말로 명령 «식당으로 바꿔줘»', v.get('handled') is True and st(pg)['preset'] == 'restaurant', v)
        pg.click('#rkV923Reset')
        pg.wait_for_timeout(250)
        check(P + '360 기본 복원', st(pg)['preset'] == 'wrecker' and st(pg)['customCount'] == 0, st(pg)['preset'])
        go_back(pg, 1000)
        sb = st(pg)
        check(P + '360 뒤로가기(LIFO) → 닫힘 · 홈 유지', sb['open'] is False and 'v923presets' not in sb['stack'] and pg.evaluate("()=>document.getElementById('rkV923App').hidden"), sb['stack'])
        hf = pg.evaluate("()=>({sw: document.documentElement.scrollWidth, home: !!(document.getElementById('rk914HomeAll') && window.__v923h.vis(document.getElementById('rk914HomeAll')))})")
        check(P + '360 닫은 뒤 홈 가로 넘침 0 · 홈 그대로', hf['sw'] <= 360 and hf['home'], hf)
        check(P + 'B pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


# ══════════════════════════════════════════════════════════════════════════════
#  C. 1280×720 — PC 2단 + 병원 EMR + 미리보기 05
# ══════════════════════════════════════════════════════════════════════════════
def run_c_1280(br):
    print('\n== C. 1280×720 — PC 2단(왼쪽 조작·오른쪽 미리보기) · 병원 EMR · 10개 전환 · 미리보기 05 ==', flush=True)
    P = '[1280] '
    ctx, pg, errs = mk(br, 1280, 720)
    try:
        add_help(pg)
        open_app(pg)
        g = pg.evaluate(r"""()=>{ const app=document.getElementById('rkV923App'); const r=app.getBoundingClientRect(); const b=document.getElementById('rkV923Body'); return {w:Math.round(r.width), h:Math.round(r.height), sw:document.documentElement.scrollWidth, asw:app.scrollWidth, bsw:b.scrollWidth, hidden:app.hidden}; }""")
        check(P + '앱 열림 · 1280×720 꽉 참 · 가로 넘침 0', g['hidden'] is False and g['w'] == 1280 and g['h'] == 720 and g['sw'] <= 1280 and g['asw'] <= 1280 and g['bsw'] <= 1280, g)
        lay = pg.evaluate(r"""()=>{ const R=e=>window.__v923h.rect(e); return {p:R(document.querySelector('.rk923-sec-presets')), t:R(document.querySelector('.rk923-sec-theme')), c:R(document.querySelector('.rk923-sec-custom')), i:R(document.querySelector('.rk923-sec-install')), v:R(document.querySelector('.rk923-sec-preview'))}; }""")
        check(P + 'PC 2단 레이아웃 — 왼쪽 조작(업종·테마·내 버튼·설치) / 오른쪽 내 가게 1면 미리보기', lay['p']['r'] <= lay['v']['x'] and lay['t']['r'] <= lay['v']['x'] and lay['c']['r'] <= lay['v']['x'] and lay['i']['r'] <= lay['v']['x'], lay)
        okall = True
        det = []
        for pid in PRESET_IDS:
            select_pill(pg, pid)
            s = st(pg)
            if not (s['preset'] == pid and s['shop'] in s['previewText'] and s['blockCount'] == 6):
                okall = False
                det.append((pid, s['preset'], s['shop']))
        check(P + 'PC 10개 업종 전부 전환·1면 갱신(블록 6)', okall, det)
        select_pill(pg, 'hospital')
        body_top(pg)
        toast_gone(pg)
        pg.wait_for_timeout(150)
        hp = pg.evaluate(r"""()=>{ const e=document.getElementById('rkV923Emr'); const r=e?window.__v923h.rect(e):null; const pv=document.getElementById('rkV923Preview'); const bs=[...pv.querySelectorAll('.rk923-blk')]; const r0=bs[0]?window.__v923h.rect(bs[0]):null, r1=bs[1]?window.__v923h.rect(bs[1]):null;
            return {emr: e? {vis:window.__v923h.vis(e), txt:e.textContent.replace(/\s+/g,' ').trim(), r:r, inVp: r.y>=0 && r.b<=720 && r.r<=1280} : null, blocks: bs.length, twoCol: !!(r0&&r1&&Math.abs(r0.y-r1.y)<=2 && r0.r <= r1.x), shop:(pv.querySelector('.rk923-shopname')||{textContent:''}).textContent, handle:(pv.querySelector('.rk923-handle')||{textContent:''}).textContent}; }""")
        check(P + 'PC 병원 프리셋 — «EMR 외부 연동 필요» 안내 첫 화면 안에 보임', hp['emr'] is not None and hp['emr']['vis'] and hp['emr']['inVp'] and 'EMR' in hp['emr']['txt'] and hp['shop'] == '목감 연세의원' and hp['handle'] == 'rekka24h.kr/@careclinic', hp)
        check(P + 'PC 위젯 블록 6개 2열 배치', hp['blocks'] == 6 and hp['twoCol'], (hp['blocks'], hp['twoCol']))
        shot(pg, '05_preset_hospital_1280.png')
        check(P + '미리보기 05 저장 — 병원·상담 안내(1280 PC)', os.path.exists(os.path.join(OUT, '05_preset_hospital_1280.png')), '')
        pg.click('#rkV923Swatches .rk923-sw[data-rk923-theme="0"]')
        pg.wait_for_timeout(200)
        check(P + 'PC 테마 색 전환(하늘)', st(pg)['theme'] == 'sky' and pg.evaluate("()=>getComputedStyle(document.getElementById('rkV923Preview')).getPropertyValue('--ac').trim()") == '#0ea5e9', st(pg)['theme'])
        pg.fill('#rkV923BtnName', '김부장님 전화')
        pg.select_option('#rkV923BtnAct', 'phone')
        pg.click('#rkV923AddBtn')
        pg.wait_for_timeout(250)
        check(P + 'PC 나만의 버튼 추가', st(pg)['customCount'] == 1, st(pg)['custom'])
        pg.click('#rkV923InfoStore')
        pg.wait_for_timeout(300)
        check(P + 'PC 유료 옵션 안내 모달', st(pg)['modal'] == 'store' and pg.evaluate("()=>document.getElementById('rkV923Modal').hidden") is False, st(pg)['modal'])
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(250)
        pg.click('#rkV923Reset')
        pg.wait_for_timeout(250)
        check(P + 'PC 기본 복원', st(pg)['preset'] == 'wrecker' and st(pg)['customCount'] == 0, st(pg)['preset'])
        go_back(pg, 1000)
        sa = st(pg)
        check(P + 'PC 뒤로가기(LIFO) → 닫힘 · 홈 유지', sa['open'] is False and 'v923presets' not in sa['stack'] and pg.evaluate("()=>location.pathname.split('/').pop()") == 'talk.html', (sa['open'], sa['stack']))
        reset_home(pg)
        hf = pg.evaluate("()=>({sw: document.documentElement.scrollWidth, home: !!(document.getElementById('rk914HomeAll') && window.__v923h.vis(document.getElementById('rk914HomeAll')))})")
        check(P + 'PC 닫은 뒤 홈 가로 넘침 0 · 홈 그대로', hf['sw'] <= 1280 and hf['home'], hf)
        check(P + 'C pageerror 0 · console.error 0', len(errs) == 0, errs[:5])
    finally:
        ctx.close()


SECS = [('A', run_a_412), ('B', run_b_360), ('C', run_c_1280)]
PART = None
MERGE_ONLY = False
for _a in sys.argv[1:]:
    if _a.startswith('--sec='):
        PART = _a.split('=', 1)[1]
    if _a == '--merge':
        MERGE_ONLY = True
WORK = '/workspace/tmp/v923_work'
os.makedirs(WORK, exist_ok=True)


def partial_path(sec):
    return os.path.join(WORK, 'verify_v923_part_%s.json' % sec)


if PART:
    _fn = dict(SECS)[PART]
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=ARGS)
        try:
            _fn(br)
        finally:
            br.close()
    ok = sum(1 for r in R if r['ok'])
    fail = [r for r in R if not r['ok']]
    print('\n[SEC %s] %d PASS / %d FAIL (총 %d)' % (PART, ok, len(fail), len(R)), flush=True)
    for f in fail:
        print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:400], flush=True)
    json.dump({'sec': PART, 'pass': ok, 'fail': len(fail), 'total': len(R), 'shots': SHOTS, 'results': R},
              open(partial_path(PART), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sys.exit(0 if not fail else 1)
else:
    import subprocess
    allR, allShots = [], []
    for sec, _f in SECS:
        if not MERGE_ONLY:
            try:
                if os.path.exists(partial_path(sec)):
                    os.remove(partial_path(sec))
            except Exception:
                pass
            rc = subprocess.run([sys.executable, os.path.abspath(__file__), HERE, '--sec=' + sec]).returncode
        else:
            rc = 0
        try:
            pj = json.load(open(partial_path(sec), encoding='utf-8'))
            allR.extend(pj.get('results', []))
            allShots.extend(pj.get('shots', []))
        except Exception as e:
            allR.append({'name': '[%s] 구획 실행' % sec, 'ok': False, 'detail': 'section did not finish (rc=%s, %s)' % (rc, e)})
            print('  FAIL [%s] 구획이 끝까지 실행되지 않음 (rc=%s)' % (sec, rc), flush=True)
    ok = sum(1 for r in allR if r['ok'])
    fail = [r for r in allR if not r['ok']]
    print('\n══════ v923 결과: %d PASS / %d FAIL (총 %d) ══════' % (ok, len(fail), len(allR)), flush=True)
    for f in fail:
        print('  FAIL ' + f['name'] + ' -> ' + f['detail'][:400], flush=True)
    print('SHOTS:', allShots, flush=True)
    try:
        json.dump({'ver': '923', 'pass': ok, 'fail': len(fail), 'total': len(allR), 'shots': allShots, 'results': allR},
                  open(RESULT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('RESULT_JSON:', RESULT_JSON, flush=True)
    except Exception as e:
        print('result json fail', e)
    sys.exit(0 if not fail else 1)
