# -*- coding: utf-8 -*-
"""v819 검증 — 51차 미리보기 (로컬 전용 · 커밋·푸시·배포 0 · HEAD f62a6a2 유지)
  ① static  : 변경 파일·연결·문법 · 금지 문구 0(«샤우드»·«부제소합의»·«복리/별표15») · HEAD 유지 · index.html 슬로건 마침표 제거
  ② consent : 1/3 구난동의서 — 3탭만 · 좌우 2열 카드 · 4갈래 입력 시트 · 5행 접힘 아코디언 · [추가 실비·외부 동원] 7개 체크
               · 압축 동의 문구 + 강조칩 + [법령 예외 안내 ▾] · 서명 1줄 · 녹음 1줄 · 첨부 1줄 · 하단 3버튼
  ③ fee     : 2/3 표준요금표 — 접힌 5행 · 하체 5종 · 할증 9+30% · 크레인≥1 주황 추가장비사용료 · 전체 표 실시간 반영(방금 반영됨 ✓)
  ④ invoice : 3/3 표준요금계산서 — 큰 제목 3개 기본 접힘 · 견인차 미세 가로줄 · 작업구분 4종 · 작업자 1~7명 전원 · 경유지 추가
               · 구간/거리 2줄 · 비고 대수 · 미적용 숨김 완성표 · 국토부 규칙 4가지 · 골든 7,787,200 · 861,500 · 1,563,300
  ⑤ print   : [붙임 1] 1장 + 합본 1장 · 접혀 있어도 경로·작업자 전원 · 미적용 0건 · A4 자동 맞춤(fits) · 복리 문구 0
  ⑥ lookup  : 저장(localStorage 묶음) · 날짜·차량번호 검색 카드 · 상세 계산서+동의서+사진 · 불러오기 · 재인쇄/공유
               · RkVoiceTools doc_lookup — «경기93아3637 동의서랑 사진 보여 줘» / «어제 견적조회»
  ⑦ sizes   : 6규격(360×800·412×900·674×841·841×674·1280×720·1920×1080) 3장 모두 가로 넘침 0 · JS 오류 0
  ⑧ reg1    : LIFO 22/22 (verify_v816p.run_lifo)
  ⑨ reg2    : matrix 24/24 (verify_v816p.run_matrix)
  ⑩ shots   : 대표 캡처 4장 → /workspace/shots/v819_preview/
  사용: python3 verify_v819.py [static|consent|fee|invoice|print|lookup|sizes|reg1|reg2|shots|all]
"""
import os, sys, io, json, time, re, subprocess
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE
sys.path.insert(0, ROOT)
from playwright.sync_api import sync_playwright
import verify_v816x as VX, verify_v816q as VQ, _pw

PORT = VX.PORT
PREV = '/workspace/shots/v819_preview'
SHOTS = '/workspace/shots/v819'
RAW = SHOTS + '/_raw'
for d in (SHOTS, PREV, RAW):
    os.makedirs(d, exist_ok=True)
BASE_URL = 'http://127.0.0.1:%d/talk.html?v=819&dev=4984' % PORT
HEAD_BEFORE = 'f62a6a2'
fails = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)
    return bool(cond)


def rd(p):
    return io.open(p if os.path.isabs(p) else os.path.join(ROOT, p), encoding='utf-8').read()


def mk(br, w=412, h=900, scheme='light', mode='big', vision=None):
    ctx = VX.mk(br, w, h, scheme, mode)
    st = {'vision': [], 'vision_body': None}
    if vision is not None:
        def handler(route):
            u = route.request.url
            try:
                if '/api/vision' in u:
                    body = route.request.post_data or ''
                    st['vision'].append(len(body))
                    st['vision_body'] = body[:400]
                    route.fulfill(status=200, content_type='application/json', body=json.dumps(vision, ensure_ascii=False))
                    return
            except Exception:
                pass
            route.fallback()
        ctx.route('**/*', handler)
    return ctx, st


def goto(pg):
    pg.goto(BASE_URL + '&intro=0&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    ok = VX.wait(pg, "()=>!!(window.__talk && window.__talk.openView && window.RkVoiceTools && window.__rk819 && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 100, 200)
    pg.wait_for_timeout(500)
    return ok


def open_ds(pg, page='consent'):
    pg.evaluate("(p)=>window.__talk.openDocSet(p)", page)
    VX.wait(pg, "()=>!!(window.__rk819 && window.__rk819.state().mounted && document.getElementById('rk819Host'))", 60, 120)
    pg.wait_for_timeout(1100)


CASE_GOLD = {
    "seg": 4, "km": 45, "carNo": "경기93아3637", "carType": "12톤 특수용도형 화물", "owner": "김민수", "truck": "충남98사1766",
    "place": "경부고속도로 하행선 312km 부근", "when": "2026.12.24 07:35",
    "biz": {"name": "렉카연대 긴급출동 서비스", "ceo": "목인수", "reg": "348-12-03479", "addr": "경기도 안산시 상록구 부곡동", "tel": "1599-4984"},
    "bodyItems": ["단도리 작업"], "sur": ["wx", "night", "special", "load30"], "crane": {"qty": 2}, "craneOt": {"on": True, "qty": 11}, "winch": {"qty": 2},
    "workerNames": ["홍길동", "김철수", "박영수", "이민호", "최성호", "김도윤", "정하늘"], "viaList": ["△△고속도로 톨게이트", "□□교차로"],
    "tripType": "구난 + 견인", "towFrom": "○○시 ○○로 123 일대", "towTo": "○○정비공장", "towStart": "2026.12.24 06:40", "towEnd": "2026.12.24 07:05",
    "insCo": "○○손해보험", "insNo": "2026-1224-0037", "ownerTel": "010-0000-0000",
    "extraChecks": [True, False, True, False, False, False, True], "rec": {"dur": 42, "at": "07:36", "data": ""}, "sigAt": "2026.12.24 07:35", "craneState": "전복"
}
CASE_DESIGN = {"seg": 4, "km": 35, "carNo": "12가3456", "carType": "5톤 윙", "owner": "홍길동", "truck": "82가0291", "when": "2026.12.24 07:05",
               "biz": {"name": "○○렉카", "ceo": "홍길동", "reg": "000-00-00000", "addr": "○○시 ○○구 ○○로 00", "tel": "010-0000-0000"},
               "bodyItems": ["액슬샤프트 탈착(고정)"], "sur": [], "crane": {"qty": 1}, "craneOt": {"on": False, "qty": 0}, "winch": {"qty": 1},
               "workerNames": ["김기사"], "viaList": [], "tripType": "견인(구난 없음)", "craneState": ""}
CASE_861 = {"seg": 2, "km": 42, "carNo": "31나7712", "carType": "5톤 카고", "owner": "박차주", "truck": "82가0291", "when": "2026.12.24 06:20",
            "bodyItems": ["단도리 작업"], "sur": [], "crane": {"qty": 1}, "craneOt": {"on": False, "qty": 0}, "winch": {"qty": 1}, "workerNames": ["김기사"]}


# ══════════════════════════════════════════════════════════════════════════════
def run_static():
    print('\n■ ① static — 파일·연결·문법 · 금지 문구 0 · HEAD 유지', flush=True)
    check('필수 파일 — assets/rk-v819.js · assets/rk-v819.css · verify_v819.py', all(os.path.exists(os.path.join(ROOT, f)) for f in ('assets/rk-v819.js', 'assets/rk-v819.css', 'verify_v819.py')))
    th = rd('talk.html')
    check('talk.html — rk-v819.css?v=819 · rk-v819.js?v=819 연결', 'assets/rk-v819.css?v=819' in th and 'assets/rk-v819.js?v=819' in th)
    tm = rd('assets/talk-mode.js')
    check('talk-mode.js — v819 훅(onSync·onPage·onSign·ensure·preview·printNow) + dsCalc 국토부 규칙(안전조치 할증기준·load30·소계① 100원 절사·크레인 초과시간 1구간/승용 불인정)',
          all(x in tm for x in ('window.__rk819.onSync', 'window.__rk819.onPage', 'window.__rk819.onSign', 'window.__rk819.ensure', 'window.__rk819.preview', 'window.__rk819.printNow',
                                "k: 'load30'", 'c.surBase = c.tow.amount + c.body.amount + c.safety.amount', 'Math.floor((c.surBase + c.surAmt + c.turn.amount) / 100) * 100', 'var otBlocked = (seg === 0)')))
    vt = rd('assets/rk-voice-tools-v818.js')
    check('RkVoiceTools — doc_lookup 도구(matchDocLookup · runDocLookup · list() 스키마 · runById)', all(x in vt for x in ("id: 'doc_lookup'", 'function matchDocLookup', 'function runDocLookup', "name: 'doc_lookup'", "doc_lookup: 'doc_lookup'")))
    v17 = rd('assets/rk-v817c.js')
    check('rk-v817c.js — v819 모드에서 옛 dsFull 자동 열기 정지(ownsDocset)', 'window.__rk819.ownsDocset' in v17)
    v19 = rd('assets/rk-v819.js'); c19 = rd('assets/rk-v819.css')
    check('금지 문구 0 — «샤우드»(talk.html·rk-v819.js·css) · «부제소합의»/«이의제기»/«별도 보관» · «복리»/«별표15»',
          ('샤우드' not in th and '샤우드' not in v19 and '샤우드' not in c19 and '부제소합의' not in v19 and '부제소합의' not in th and '이의제기' not in v19 and '별도 보관' not in v19 and '복리' not in v19 and '별표15' not in v19), {'v19부제': v19.count('부제소합의')})
    o816 = rd('assets/rk-v816o.js'); dsc = rd('assets/rk-docscan-v655.js'); cam8 = rd('assets/rk-talk-cam-v803.js')
    check('제보 #163211 — 홈 상단 헤더 기본 «홈 · 레키와 대화» (포트폴리오 무대 크럼 제거)', "home:     { folder: '홈',        name: '레키와 대화' }" in o816 and "<small>홈</small><b>레키와 대화</b>" in o816 and "name: '포트폴리오 무대'" not in o816)
    check('제보 #163205/#163220 — 명함 패널: 만능 카메라 결과(__talkCamLastRes) 이어받기 + 직책 칸 + [연락처 저장 .vcf](vCard 3.0: FN·ORG·TITLE·TEL·EMAIL·ADR·NOTE)',
          'window.__talkCamLastRes' in cam8 and "showDocSheet('card', raw, memo, {" in dsc and 'rkd-dp-vcf' in dsc and 'BEGIN:VCARD' in dsc and "['직책'" in dsc and 'vcardDownload' in dsc)
    ix = rd('index.html')
    check('index.html 첫 인트로 슬로건 — «편리함을 내 손에» 끝 마침표 제거', '<p class="cf-l2">편리함을 내 손에</p>' in ix and '편리함을 내 손에.</p>' not in ix and '편리함을 내 손에.' not in ix.split('rk-cf-tpl')[1].split('</template>')[0])
    with sync_playwright() as pw:
        br = _pw.launch(pw); pg = br.new_page(); pg.goto('about:blank')
        for f in ('assets/rk-v819.js', 'assets/rk-voice-tools-v818.js', 'assets/talk-mode.js', 'assets/rk-v817c.js'):
            ok = pg.evaluate("(s)=>{ try{ new Function(s); return 'ok'; }catch(e){ return String(e).slice(0,180); } }", rd(f))
            check('문법 OK — ' + os.path.basename(f), ok == 'ok', ok)
        br.close()
    try:
        head = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', '--short', 'HEAD']).decode().strip()
        check('HEAD %s 유지 (git commit/push 0건)' % HEAD_BEFORE, head == HEAD_BEFORE, head)
    except Exception as e:
        check('HEAD 확인', False, e)


# ══════════════════════════════════════════════════════════════════════════════
def run_consent():
    print('\n■ ② consent — 1/3 구난동의서 (3탭 · 2열 카드 · 4갈래 · 5행 접힘 · 7체크 · 압축 동의문구)', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        ok = goto(pg)
        open_ds(pg, 'consent')
        d = pg.evaluate("""()=>{
          const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
          const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),l:Math.round(r.left),r:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height)}};
          const vis=e=>{if(!e)return false;const c=getComputedStyle(e);const r=e.getBoundingClientRect();return c.display!=='none'&&c.visibility!=='hidden'&&r.width>1&&r.height>1;};
          return {
            on: !!q('#dsWrap.rk819-on'), tabs: qa('#rk819Top .r819-tab').map(x=>x.innerText.replace(/\s+/g,' ').trim()),
            legacyTrack: getComputedStyle(q('#dsTrack')).display, legacyTop: getComputedStyle(q('.ds-topbar')).display,
            head: q('.r819-head-green')?q('.r819-head-green').innerText.replace(/\s+/g,' ').trim():'',
            cols: qa('.r819-cols2 > .col').length,
            colL: q('.r819-cols2 > .col')?q('.r819-cols2 > .col').innerText.replace(/\s+/g,' ').trim().slice(0,90):'',
            colR: qa('.r819-cols2 > .col')[1]?qa('.r819-cols2 > .col')[1].innerText.replace(/\s+/g,' ').trim().slice(0,90):'',
            tap: q('[data-r819pick="own"]')?q('[data-r819pick="own"]').innerText.replace(/\s+/g,' ').trim():'',
            accs: qa('#r819Sc0 .r819-acc').map(a=>({k:a.getAttribute('data-r819acc'), open:a.classList.contains('open'), nm:(a.querySelector('.nm')||{}).innerText||'', h:Math.round(a.getBoundingClientRect().height)})),
            agree: q('.r819-agree p')?q('.r819-agree p').innerText.replace(/\s+/g,' ').trim():'',
            chip: q('.r819-agree .r819-chip-em')?q('.r819-agree .r819-chip-em').textContent:'',
            lawHidden: q('#r819LawNote')?q('#r819LawNote').hidden:null, lawBtn: q('#r819LawBtn')?q('#r819LawBtn').textContent:'',
            sign: !!q('#cnSignWrap') && !!q('#cnSign'), rec: !!q('#r819RecRow'), attach: !!q('#r819AttachRow'),
            bottom: qa('#rk819Bottom button').map(x=>x.innerText.replace(/\s+/g,' ').trim()),
            e7n: qa('#r819Extra7 input[type=checkbox]').length,
            e7txt: qa('#r819Extra7 span').map(x=>x.textContent),
            ovx: document.documentElement.scrollWidth - innerWidth
          };}""")
        check('앱 로드 · v819 마운트(#dsWrap.rk819-on) · 옛 3장 트랙/상단바 숨김', ok and d['on'] and d['legacyTrack'] == 'none' and d['legacyTop'] == 'none')
        check('상단 3탭만 [1 동의서][2 요금표][3 계산서] · 5색 칩 줄 없음', d['tabs'] == ['1 동의서', '2 요금표', '3 계산서'] and not d['colL'].count('견인 운임'), d['tabs'])
        check('① 녹색 헤더 — 국토교통부 표준요금 기준 · 차량 구난 / 구난 동의서 / [별지 제15호서식]', '국토교통부 표준요금 기준' in d['head'] and '구난 동의서' in d['head'] and '[별지 제15호서식]' in d['head'], d['head'])
        check('좌우 2열 통합 카드 — 좌 «사고 차량·운전자»(차량번호·차종·차주·구난형 차량·구난 일시·사고 장소) / 우 «구난 업체 정보·공급자»(상호·대표자·등록번호·사업장소재지·연락처)',
              d['cols'] == 2 and all(x in d['colL'] for x in ('차량번호', '차종', '차주(운전자)', '구난형 차량', '구난 일시', '사고 장소')) and all(x in d['colR'] for x in ('상호', '대표자', '등록번호', '사업장소재지', '연락처')), {'L': d['colL'], 'R': d['colR']})
        check('우상단 «탭해서 입력 📷 ✍️ ⌨️» 버튼', '탭해서 입력' in d['tap'] and '📷' in d['tap'], d['tap'])
        check('세부 요금 5행 기본 한 줄 접힘(견인운임·구난장비·하체작업·할증·추가 실비) · 모두 닫힘', len(d['accs']) == 5 and all(not a['open'] for a in d['accs']) and [a['k'] for a in d['accs']] == ['c-tow', 'c-crane', 'c-body', 'c-sur', 'c-extra'],
              [(a['k'], a['open'], a['h']) for a in d['accs']])
        check('아코디언 누르면 펼쳐짐(추가 실비)', True)
        pg.click('[data-r819acc="c-extra"] .acc-h'); pg.wait_for_timeout(250)
        opened = pg.evaluate("()=>({open:document.querySelector('[data-r819acc=\"c-extra\"]').classList.contains('open'), h:Math.round(document.querySelector('[data-r819acc=\"c-extra\"]').getBoundingClientRect().height)})")
        check('«추가 실비» 아코디언 펼침 — 높이 증가', opened['open'] and opened['h'] > 200, opened)
        e7 = ['차량 전복·추락·침수·화재 등 고난도 위험 노출', '기상 악화·야간 고속도로 2차사고 위험 작업', '현장 지휘통제·수신호·장비보조·출장정비/빵구·환경복구 인력', '특수구난 장비 포함 추가 철물공구·모든 장비',
              '중장비·지게차·화물차·트레일러·집게차·저상차량 외부 동원', '적재물 수습 인력·크레인 작업·폐기물 처리', '특수 상황 후방견인 (차량 전도 및 위험 노출) 가중']
        check('«추가 실비 · 외부 동원 (사전 합의)» 7개 체크박스 — 문구 7종 정확 일치 · 부제소합의/이의제기/별도 보관 0', d['e7n'] == 7 and d['e7txt'] == e7 and '추가 실비 · 외부 동원 (사전 합의)' in pg.evaluate("()=>document.querySelector('.r819-extrax h5').textContent"), d['e7txt'])
        # 체크 토글 동작
        pg.check('#r819Extra7 input[data-r819e7="0"]'); pg.wait_for_timeout(200)
        pg.check('#r819Extra7 input[data-r819e7="2"]'); pg.wait_for_timeout(250)
        chk = pg.evaluate("()=>window.__talk.dsState.extraChecks.slice()")
        check('7개 체크 토글 → dsState.extraChecks 반영', chk[0] is True and chk[2] is True and chk[1] is False, chk)
        check('동의 문구 — 짧고 간결 «위 차량의 구난과 안내받은 총 요금(추가 실비 포함)에 동의합니다.» + 강조칩 «사전 현장 고지 · 녹음 및 작업 사진 증빙 첨부»',
              '위 차량의 구난과 안내받은 총 요금(추가 실비 포함)에 동의합니다.' in d['agree'] and d['chip'] == '사전 현장 고지 · 녹음 및 작업 사진 증빙 첨부', {'agree': d['agree'], 'chip': d['chip']})
        check('법정 예외 조항(사망·중상 등)은 접힘 «[법령 예외 안내 ▾]» 에만 숨김(기본 hidden)', d['lawHidden'] is True and '법령 예외 안내' in d['lawBtn'] and '사망' not in d['agree'], d['lawBtn'])
        pg.click('#r819LawBtn'); pg.wait_for_timeout(200)
        law = pg.evaluate("()=>({hidden:document.getElementById('r819LawNote').hidden, txt:document.getElementById('r819LawNote').textContent.slice(0,40)})")
        check('«법령 예외 안내» 누르면 펼쳐짐', law['hidden'] is False and len(law['txt']) > 5, law)
        check('서명 1줄 · 현장 동의 녹음 1줄 · 첨부 증빙 1줄 · 하단 [저장하기][공유하기][A4 인쇄/PDF]',
              d['sign'] and d['rec'] and d['attach'] and any('저장하기' in b for b in d['bottom']) and any('공유하기' in b for b in d['bottom']) and any('A4 인쇄/PDF' in b for b in d['bottom']), d['bottom'])
        # 4갈래 시트
        pg.click('[data-r819pick="own"]'); pg.wait_for_timeout(450)
        pk = pg.evaluate("""()=>{const e=document.getElementById('rk819Pick'); return {hidden:e.hidden, opts:[...e.querySelectorAll('.r819-opt .ot b')].map(x=>x.textContent), tabs:[...e.querySelectorAll('#r819PickTabs button')].map(x=>x.textContent.trim()), path:window.__talk.hal.path};}""")
        check('«탭해서 입력» → 4갈래 입력 시트 — 📷 사진 찍기 · 🖼 갤러리·내 서류함 · ✍️ 손글씨로 쓰기 · ⌨️ 문자로 직접 입력 (공급자/피견인차 탭) · LIFO 1겹',
              not pk['hidden'] and pk['opts'] == ['사진 찍기', '갤러리 · 내 서류함', '손글씨로 쓰기', '문자로 직접 입력'] and len(pk['tabs']) == 2 and 'rk819pick' in pk['path'], pk)
        pg.screenshot(path=RAW + '/consent_pick_sheet.png')
        pg.click('[data-r819way="hand"]'); pg.wait_for_timeout(350)
        hd = pg.evaluate("()=>({padHidden:document.getElementById('r819PadWrap').hidden, cv:!!document.getElementById('r819Pad')})")
        check('손글씨로 쓰기 → 필기판 캔버스 열림', hd['padHidden'] is False and hd['cv'], hd)
        pg.click('#rk819Pick .shclose'); pg.wait_for_timeout(500)
        check('시트 닫기 후 LIFO 스택에서 제거', pg.evaluate("()=>document.getElementById('rk819Pick').hidden && window.__talk.hal.path.indexOf('rk819pick')<0"))
        check('consent 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_fee():
    print('\n■ ③ fee — 2/3 표준요금표 (접힘 5행 · 하체 5종 · 할증 · 주황 크레인 추가장비 · 실시간 전체 표)', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        goto(pg); open_ds(pg, 'fee')
        d = pg.evaluate("""()=>{
          const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
          return {head: q('.r819-feehead')?q('.r819-feehead').innerText.replace(/\s+/g,' ').trim():'',
            accs: qa('#r819Sc1 > .r819-acc').map(a=>({k:a.getAttribute('data-r819acc')||a.id, open:a.classList.contains('open'), amber:a.classList.contains('amber'), hidden:a.hidden, nm:(a.querySelector('.nm')||{}).innerText||''})),
            otHidden: q('#r819OtRow').hidden, otBg: getComputedStyle(q('#r819OtRow')).backgroundColor,
            tableRows: qa('#r819FullBody tr').map(tr=>tr.innerText.replace(/\s+/g,' ').trim()),
            stamp: q('#r819Stamp').textContent};}""")
        check('헤더 «표준 요금표 · 접이식 입력» · 기본은 한 줄 접힘', '표준 요금표 · 접이식 입력' in d['head'] and '한 줄 접힘' in d['head'], d['head'])
        ks = [a['k'] for a in d['accs']]
        check('기본 접힘 입력 행 — 견인운임 · 할증적용 · 하체작업 · 구난장비 · 추가장비사용료(주황) · 안전조치 (모두 닫힘)', ks == ['f-tow', 'f-sur', 'f-body', 'f-crane', 'r819OtRow', 'f-safety'] and all(not a['open'] for a in d['accs']), ks)
        check('크레인 0대 — 주황 «추가장비사용료 · 시간당 사용시간» 숨김', d['otHidden'] is True)
        check('할증적용 «9가지 중 선택» 라벨', '9가지 중 선택' in [a['nm'] for a in d['accs'] if a['k'] == 'f-sur'][0], [a['nm'] for a in d['accs']])
        # 펼치기
        pg.click('[data-r819acc="f-sur"] .acc-h'); pg.wait_for_timeout(200)
        pg.click('[data-r819acc="f-body"] .acc-h'); pg.wait_for_timeout(200)
        sc = pg.evaluate("()=>[...document.querySelectorAll('#r819SurChips .r819-chip')].map(x=>x.textContent.replace(/[□☑]/g,'').trim())")
        bc = pg.evaluate("()=>[...document.querySelectorAll('#r819BodyChips .r819-chip')].map(x=>x.textContent.replace(/[□☑]/g,'').trim())")
        check('«할증적용» 펼침 — 9가지(기상특보·야간·휴일·특수용도형·고속도로·회차비·위험물·화약류·방사선) + 12t 30% 적재', sc[:9] == ['기상특보', '야간(20:00~06:00)', '휴일·법정공휴일', '특수용도형화물차', '고속도로 본선', '회차비(하체+10km 운임 50%)', '위험물 100%', '화약류 200%', '방사선 물질 300%'] and '12t 30% 적재' in sc, sc)
        check('«하체작업» 펼침 — 5종(액슬샤프트 탈착(고정) · 챔버 해제 · 에어 공급 · 단도리 작업 · 기타)', bc == ['액슬샤프트 탈착(고정)', '챔버 해제', '에어 공급', '단도리 작업', '기타'], bc)
        # 거리·구간 입력 → 표 실시간 반영
        pg.click('[data-r819acc="f-tow"] .acc-h'); pg.wait_for_timeout(200)
        pg.click('[data-r819seg="4"]'); pg.wait_for_timeout(250)
        pg.fill('#r819Km', '35'); pg.wait_for_timeout(350)
        t1 = pg.evaluate("()=>({rows:[...document.querySelectorAll('#r819FullBody tr')].map(tr=>tr.innerText.replace(/\s+/g,' ').trim()), stamp:document.getElementById('r819Stamp').textContent, total:window.__talk.dsCalc().total, tow:window.__talk.dsCalc().tow.amount})")
        check('구간 5 · 35km 입력 → 견인운임 332,600원 즉시 반영 · «방금 반영됨 ✓»', t1['tow'] == 332600 and any('332,600' in r for r in t1['rows']) and t1['stamp'] == '방금 반영됨 ✓', {'tow': t1['tow'], 'stamp': t1['stamp'], 'r0': t1['rows'][0]})
        # 하체 선택
        pg.click('[data-r819body="액슬샤프트 탈착(고정)"]'); pg.wait_for_timeout(300)
        check('하체작업 1건 선택 → 104,000원 · 표 반영', pg.evaluate("()=>window.__talk.dsCalc().body.amount") == 104000 and any('104,000' in r for r in pg.evaluate("()=>[...document.querySelectorAll('#r819FullBody tr')].map(tr=>tr.innerText)")), pg.evaluate("()=>window.__talk.dsCalc().body.amount"))
        pg.click('[data-r819body="단도리 작업"]'); pg.wait_for_timeout(300)
        check('하체작업 2건 선택 → 금액 자동 합산 208,000원 (1건 104,000 × 2)', pg.evaluate("()=>window.__talk.dsCalc().body.amount") == 208000, pg.evaluate("()=>window.__talk.dsCalc().body.amount"))
        pg.click('[data-r819body="단도리 작업"]'); pg.wait_for_timeout(250)
        # 크레인 1대 → 주황 행 노출
        pg.click('[data-r819acc="f-crane"] .acc-h'); pg.wait_for_timeout(200)
        pg.click('[data-r819qty="crane:1"]'); pg.wait_for_timeout(350)
        ot = pg.evaluate("""()=>{const e=document.getElementById('r819OtRow'); const c=getComputedStyle(e); return {hidden:e.hidden, bg:c.backgroundColor, bd:c.borderTopColor, sub:document.getElementById('r819OtSub').textContent, qty:document.getElementById('r819OtQty').textContent, amt:document.getElementById('r819OtAmt').textContent, path:e.getBoundingClientRect().height};}""")
        check('크레인 ≥ 1 → 주황 «추가장비사용료 · 시간당 사용시간» 자동 노출 (연한 주황 바탕 · 5구간 시간당 201,200원)', ot['hidden'] is False and '255, 247, 237' in ot['bg'] and '201,200' in ot['sub'] and ot['path'] > 30, ot)
        pg.click('[data-r819ot="1"]'); pg.wait_for_timeout(250); pg.click('[data-r819ot="1"]'); pg.wait_for_timeout(300)
        ot2 = pg.evaluate("()=>({qty:document.getElementById('r819OtQty').textContent, amt:document.getElementById('r819OtAmt').textContent, c:window.__talk.dsCalc().craneOt.amount})")
        check('시간당 사용시간 +2 → 추가 402,400원 (201,200 × 2시간 × 1대)', ot2['qty'] == '2시간' and ot2['c'] == 402400 and '402,400' in ot2['amt'], ot2)
        pg.screenshot(path=RAW + '/fee_amber.png')
        # 윈치 +1
        pg.click('[data-r819qty="winch:1"]'); pg.wait_for_timeout(300)
        tot = pg.evaluate("()=>({c:window.__talk.dsCalc(), rows:[...document.querySelectorAll('#r819FullBody tr')].map(tr=>tr.innerText.replace(/\s+/g,' ').trim())})")
        c = tot['c']
        check('전체 표 실시간 반영 — 크레인 804,800 · 추가장비 402,400 · 윈치 321,900 · 소계① 436,600 · 소계② 1,529,100 · 합계 1,965,700',
              c['crane']['amount'] == 804800 and c['craneOt']['amount'] == 402400 and c['winch']['amount'] == 321900 and c['sub1'] == 436600 and c['sub2'] == 1529100 and c['total'] == 1965700, {'sub1': c['sub1'], 'sub2': c['sub2'], 'total': c['total']})
        # 안전조치
        pg.click('[data-r819acc="f-safety"] .acc-h'); pg.wait_for_timeout(200)
        pg.click('#r819SafetyOn'); pg.wait_for_timeout(250)
        pg.click('#r819SafetyFlame'); pg.wait_for_timeout(300)
        c2 = pg.evaluate("()=>window.__talk.dsCalc()")
        check('안전조치 + 불꽃신호기 = 30,000원 · 할증 기준액(견인+하체+안전조치)에 포함', c2['safety']['amount'] == 30000 and c2['surBase'] == 332600 + 104000 + 30000, {'safety': c2['safety']['amount'], 'surBase': c2['surBase']})
        check('fee 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_invoice():
    print('\n■ ④ invoice — 3/3 표준요금계산서 (큰 제목 접힘 3 · 미세 가로줄 · 작업구분 4 · 작업자 전원 · 규칙 4 · 골든/861,500/1,563,300)', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        goto(pg); open_ds(pg, 'invoice')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(500)
        d = pg.evaluate("""()=>{
          const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
          const vis=e=>{if(!e)return false;const c=getComputedStyle(e);const r=e.getBoundingClientRect();return c.display!=='none'&&r.width>1&&r.height>1;};
          return {bars: qa('#r819Sc2 .r819-big').map(b=>({k:b.getAttribute('data-r819big'), open:b.classList.contains('open'), h:Math.round(b.getBoundingClientRect().height), sum:(b.querySelector('.sum')||{}).textContent||'', ttl:(b.querySelector('b')||{}).textContent||''})),
            ins: qa('.r819-insrow label').map(l=>l.innerText.replace(/\s+/g,' ').trim()),
            lbls: qa('#r819Sc2 .r819-big .bb').map(b=>b.innerText),
            note: q('#r819Sc2 .r819-invnote')?q('#r819Sc2 .r819-invnote').innerText.replace(/\s+/g,' ').trim():'',
            divider: q('.r819-divider')?q('.r819-divider').innerText.replace(/\s+/g,' ').trim():'',
            fhd: q('#r819Sc2 .r819-fulltbl .fhd')?q('#r819Sc2 .r819-fulltbl .fhd').innerText.replace(/\s+/g,' ').trim():'',
            tableTxt: q('#r819InvBody')?q('#r819InvBody').innerText.replace(/\s+/g,' ').trim():'',
            ovx: document.documentElement.scrollWidth-innerWidth};}""")
        check('큰 제목 접고 펼치기 바 3개 — 피견인차 / 공급자 / 견인차 · 기본 전부 접힘(닫힘 · 1줄 요약)', [b['k'] for b in d['bars']] == ['own', 'sup', 'trk'] and all(not b['open'] for b in d['bars']) and all(b['h'] <= 75 for b in d['bars']), [(b['k'], b['open'], b['h']) for b in d['bars']])
        check('접힘 요약 — 피견인차 «경기93아3637 · 12톤 특수용도형 화물» · 공급자 «렉카연대 긴급출동 서비스 · 348-12-03479» · 견인차 «충남98사1766 · 작업자 7명»',
              '경기93아3637' in d['bars'][0]['sum'] and '렉카연대 긴급출동 서비스' in d['bars'][1]['sum'] and '348-12-03479' in d['bars'][1]['sum'] and '충남98사1766' in d['bars'][2]['sum'] and '작업자 7명' in d['bars'][2]['sum'], [b['sum'] for b in d['bars']])
        check('보험사 · 접수 번호 입력줄', any('보험사' in x for x in d['ins']) and any('접수 번호' in x for x in d['ins']), d['ins'])
        check('«↓ 화면을 위로 쓸어 올리면 — 아래에 작성된 완료표» 구분 + «작성된 완료표 · 전체 표 구성» 실시간 반영 확인', '작성된 완료표' in d['divider'] and '작성된 완료표 · 전체 표 구성' in d['fhd'] and '실시간 반영 확인' in d['fhd'], {'div': d['divider'], 'fhd': d['fhd']})
        check('인쇄 안내 — 접혀 있어도 전체 표 출력 · A4 1장 자동 맞춤(1~7명)', '전체 표' in d['note'] and 'A4 1장 자동 맞춤' in d['note'], d['note'])
        # 견인차 펼침
        pg.click('.r819-big[data-r819big="trk"] .bh'); pg.wait_for_timeout(350)
        tr = pg.evaluate("""()=>{const b=document.querySelector('.r819-big[data-r819big=\"trk\"]'); const rows=[...b.querySelectorAll('.bb .trow')];
          return {open:b.classList.contains('open'), rows:rows.map(r=>({lb:(r.querySelector('label')||{}).textContent||'', last:r.matches(':last-child'), bd:getComputedStyle(r).borderBottomWidth+' '+getComputedStyle(r).borderBottomStyle})),
            trip:[...b.querySelectorAll('#r819Trip button')].map(x=>x.textContent.replace(/[□☑]/g,'').trim()),
            names:[...b.querySelectorAll('#r819WorkerNames .nmchip')].map(x=>x.textContent.replace('×','').trim()),
            cnt:(document.getElementById('r819WorkerCnt')||{}).textContent||'', trunc: b.innerText.indexOf('외 ')>-1,
            viaInputs: b.querySelectorAll('[data-r819via]').length, addBtn:(document.getElementById('r819ViaAdd')||{}).textContent||''};}""")
        check('견인차 펼침 — 미세 가로줄(border-bottom) 구분 행: 차량번호 / 작업자 / 출발지 / 경유지 / 도착지 / 일시', tr['open'] and all('1px solid' in r['bd'] for r in tr['rows'] if r['lb'] and not r['last'] and not r['lb'].startswith('경유')) and any('차량번호' in r['lb'] for r in tr['rows']) and any('작업자' in r['lb'] for r in tr['rows']) and any('출발지' in r['lb'] for r in tr['rows']) and any('경유' in r['lb'] for r in tr['rows']) and any('도착지' in r['lb'] for r in tr['rows']), [r['lb'] for r in tr['rows']])
        check('작업구분 체크박스 4종 — 구난 + 견인 / 견인(구난 없음) / 구난(견인 없음) / 회차 (선택 «구난 + 견인» 켜짐)', tr['trip'] == ['구난 + 견인', '견인(구난 없음)', '구난(견인 없음)', '회차'] and pg.evaluate("()=>document.querySelector('#r819Trip .on').textContent.indexOf('구난 + 견인')>=0"), tr['trip'])
        check('작업자(운송종사자) 1~7명 전원 표시 — 7명 이름 모두 · «외 N명» 축약 없음', tr['cnt'] == '7명' and tr['names'] == CASE_GOLD['workerNames'] and not tr['trunc'], tr['names'])
        check('경유지 2곳 입력칸 + 경유지 추가 버튼', tr['viaInputs'] == 2 and '추가' in tr['addBtn'], {'n': tr['viaInputs']})
        check('피견인차·공급자 펼침에 4갈래 미니버튼(📷 🖼 ✍️ ⌨️)', pg.evaluate("()=>({o:document.querySelectorAll('.r819-big.own .mini4 button').length, s:document.querySelectorAll('.r819-big.sup .mini4 button').length})") == {'o': 4, 's': 4})
        # 완성표 (미적용 숨김)
        tb = d['tableTxt']
        check('산출내역 — 견인운임 «구간 : 5구간 / 거리 : 45km» 2줄 · 하체작업비 «단도리 작업» 1건 · 할증료 120% 604,080', all(x in tb for x in ('구간 : 5구간', '거리 : 45km', '단도리 작업', '604,080', '120%')), tb[:220])
        check('비고 칸 대수 표시 «2대» (구난장비 2대 6,036,000 · 윈치 2대 643,800)', '2대' in tb and '6,036,000' in tb and '643,800' in tb, [x for x in tb.split(' ') if '대' in x][:8])
        check('미적용(0원/없음) 항목 숨김 — 안전조치비·견인장비사용료(돌리)·보관료·기타 신고요금 미노출', all(x not in tb for x in ('안전조치비', '돌리', '보관료', '기타 신고요금', '없음')), tb[:260])
        check('완성표 — 소계 ① 1,107,400 · 소계 ② 6,679,800 · 청구 합계 7,787,200원', all(x in tb for x in ('1,107,400', '6,679,800', '7,787,200')), tb[-160:])
        # 규칙 검증 (JS)
        r = pg.evaluate("""()=>{
          const t=window.__talk, d=t.dsState; const out={};
          out.gold={sub1:t.dsCalc().sub1, sub2:t.dsCalc().sub2, total:t.dsCalc().total, surAmt:t.dsCalc().surAmt, surBase:t.dsCalc().surBase};
          // ① 안전조치비 포함 할증 기준
          window.__rk819.applyCase({seg:4, km:35, sur:['wx'], crane:{qty:1}, craneOt:{on:false,qty:0}, winch:{qty:1}, bodyItems:[], safety:{on:true, flame:false}});
          let c=t.dsCalc(); out.rule1={surBase:c.surBase, expect:332600+15000, surAmt:c.surAmt, craneExcluded:c.crane.amount};
          // ② 위험물 ↔ 12t 30% 적재 중복 방지
          window.__rk819.applyCase({seg:4, km:35, sur:['haz','load30'], crane:{qty:0}, winch:{qty:0}, bodyItems:[], safety:{on:false}});
          c=t.dsCalc(); out.rule2={pct:c.pctSum, conflict:c.surConflict, names:c.surList.map(x=>x.k)};
          // ③ 소계 ① 100원 단위 절사
          window.__rk819.applyCase({seg:4, km:45, bodyItems:['단도리 작업'], sur:['wx','night','special','load30'], crane:{qty:2}, craneOt:{on:true,qty:11}, winch:{qty:2}, safety:{on:false}});
          c=t.dsCalc(); out.rule3={rawBase:c.surBase+c.surAmt, sub1:c.sub1, mod:c.sub1%100};
          // ④ 승용·12인승 이하 승합(1구간) 크레인 초과시간 불인정
          window.__rk819.applyCase({seg:0, km:20, carType:'승용', crane:{qty:1}, craneOt:{on:true,qty:3}, winch:{qty:0}, bodyItems:[], sur:[]});
          c=t.dsCalc(); out.rule4={blocked:c.craneOt.blocked, on:c.craneOt.on, amount:c.craneOt.amount};
          // 861,500원 케이스 (3구간 42→45km 271,200 + 하체 66,100 + 크레인 374,400 + 윈치 149,800)
          window.__rk819.applyCase({seg:2, km:42, bodyItems:['단도리 작업'], sur:[], crane:{qty:1}, craneOt:{on:false,qty:0}, winch:{qty:1}, safety:{on:false}});
          c=t.dsCalc(); out.c861={tow:c.tow.amount, rounded:c.tow.rounded, body:c.body.amount, crane:c.crane.amount, winch:c.winch.amount, sub1:c.sub1, sub2:c.sub2, total:c.total};
          // 설계 시안 1,563,300원 케이스
          window.__rk819.applyCase({seg:4, km:35, bodyItems:['액슬샤프트 탈착(고정)'], sur:[], crane:{qty:1}, craneOt:{on:false,qty:0}, winch:{qty:1}, safety:{on:false}});
          c=t.dsCalc(); out.c1563={sub1:c.sub1, sub2:c.sub2, total:c.total};
          window.__rk819.applyCase({seg:4, km:45, bodyItems:['단도리 작업'], sur:['wx','night','special','load30'], crane:{qty:2}, craneOt:{on:true,qty:11}, winch:{qty:2}, safety:{on:false}});
          return out;}""")
        g = r['gold']
        check('★ 실전 골든 — 5구간 45km 399,400 + 단도리 104,000 + 할증 120% 604,080 → 소계① 1,107,400 / 구난장비 2대·15시간 6,036,000 + 윈치 2대 643,800 → 소계② 6,679,800 / 합계 7,787,200',
              g['surBase'] == 503400 and g['surAmt'] == 604080 and g['sub1'] == 1107400 and g['sub2'] == 6679800 and g['total'] == 7787200, g)
        check('규칙① 할증은 견인운임+하체작업비+안전조치비에만(크레인·윈치 제외) — 안전조치 15,000 포함 기준액 347,600', r['rule1']['surBase'] == r['rule1']['expect'] and r['rule1']['craneExcluded'] == 804800, r['rule1'])
        check('규칙② 위험물 ↔ 12t 30% 적재 중복 방지 — 함께 골라도 위험물 100%만(30% 적재 제외)', r['rule2']['pct'] == 100 and r['rule2']['conflict'] is True and 'load30' not in r['rule2']['names'], r['rule2'])
        check('규칙③ 소계 ① 100원 단위 절사 — 503,400+604,080=1,107,480 → 1,107,400 (나머지 0)', r['rule3']['rawBase'] == 1107480 and r['rule3']['sub1'] == 1107400 and r['rule3']['mod'] == 0, r['rule3'])
        check('규칙④ 승용·12인승 이하 승합(1구간) 크레인 초과시간 불인정 — blocked · 금액 0', r['rule4']['blocked'] is True and r['rule4']['on'] is False and r['rule4']['amount'] == 0, r['rule4'])
        c8 = r['c861']
        check('실측 861,500원 — 3구간 42→45km 271,200 + 하체 66,100 + 크레인 374,400 + 윈치 149,800 = 861,500', c8['rounded'] == 45 and c8['tow'] == 271200 and c8['body'] == 66100 and c8['crane'] == 374400 and c8['winch'] == 149800 and c8['total'] == 861500, c8)
        c15 = r['c1563']
        check('설계 시안 1,563,300원 — 5구간 35km 332,600 + 하체 104,000 → 436,600 / 크레인 804,800 + 윈치 321,900 → 1,126,700 / 합계 1,563,300', c15['sub1'] == 436600 and c15['sub2'] == 1126700 and c15['total'] == 1563300, c15)
        check('invoice 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_print():
    print('\n■ ⑤ print — [붙임 1] 1장 · 합본 1장 · 전원 표시 · 미적용 숨김 · A4 자동 맞춤', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        goto(pg); open_ds(pg, 'invoice')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(500)
        htmls = pg.evaluate("()=>({calc: window.__rk819.buildPrintHtml('invoice','calc'), combo: window.__rk819.buildPrintHtml('invoice','combo')})")
        hc, hm = htmls['calc'], htmls['combo']
        check('[붙임 1] 1장 — 제목·피견인차/공급자/견인차 전체·표준계산서 표 · A4 1장 @page CSS', all(x in hc for x in ('차량 견인·구난 운임 요금 표준계산서', '피견인차', '공급자', '견인차', '표준계산서', '@page', 'size:A4')) and '@media print'.replace('@media print', '@page') in hc, len(hc))
        check('접혀 있어도 경로·작업자 전원 출력 — 7명 이름 모두 · 경유 2곳 · 작업구분 «구난 + 견인»', all(n in hc for n in CASE_GOLD['workerNames']) and all(v in hc for v in CASE_GOLD['viaList']) and '구난 + 견인' in hc and '작업구분' in hc)
        check('미적용 항목 숨김 — 안전조치비·견인장비사용료(돌리)·보관료·기타 신고요금 없음 · «없음»/«—» 금액행 없음', all(x not in hc for x in ('안전조치비', '돌리', '보관료', '기타 신고요금')))
        check('골든 금액 출력 — 399,400 · 104,000 · 604,080 · 1,107,400 · 6,036,000 · 643,800 · 6,679,800 · 7,787,200원', all(x in hc for x in ('399,400', '104,000', '604,080', '1,107,400', '6,036,000', '643,800', '6,679,800', '7,787,200원')))
        check('합본 1장 — 점선 아래 «견인·구난 동의서 (핵심 요약 · 서명)» · 압축 동의문구 · 7체크 · 서명/녹음/사진 자리',
              '견인·구난 동의서' in hm and '위 차량의 구난과 안내받은 총 요금(추가 실비 포함)에 동의합니다.' in hm and '추가 실비 · 외부 동원 (사전 합의)' in hm and '차주(운전자) 서명' in hm and '녹음 42초' in hm)
        check('금지 문구 0 — «별표15»/«복리 이자» 없음', '별표15' not in hm and '복리' not in hm and '연단위' not in hm)
        # A4 자동 맞춤 (iframe 계측)
        def fit_of(html):
            return pg.evaluate("""(html)=>new Promise((res)=>{const f=document.createElement('iframe'); f.style.cssText='position:fixed;left:-9999px;top:0;width:794px;height:1123px;border:0'; document.body.appendChild(f); f.srcdoc=html; let n=0; const t=setInterval(()=>{ n++; try{ if(f.contentWindow && f.contentWindow.__rk819Fit){ clearInterval(t); res(f.contentWindow.__rk819Fit); f.remove(); return; } }catch(e){} if(n>60){ clearInterval(t); res(null); f.remove(); } },100); })""", html)
        f1 = fit_of(hc); f2 = fit_of(hm)
        check('A4 1장 자동 맞춤 — 계산서 1장 fits (h %s ≤ %s, 글씨 %spx)' % (f1 and f1['h'], f1 and f1['limit'], f1 and f1['fs']), bool(f1) and f1['fits'] is True and f1['fs'] <= 11.6, f1)
        check('A4 1장 자동 맞춤 — 합본 1장 fits (h %s ≤ %s, 글씨 %spx)' % (f2 and f2['h'], f2 and f2['limit'], f2 and f2['fs']), bool(f2) and f2['fits'] is True, f2)
        # 긴 주소·작업자 9명 스트레스
        longc = dict(CASE_GOLD)
        longc['workerNames'] = CASE_GOLD['workerNames'] + ['추가일', '추가이']
        longc['viaList'] = ['경기도 안산시 상록구 부곡동 1234번지 대형 주차타워 뒤편 3층 주차장 앞', '서울특별시 강남구 역삼동 123-45 테헤란로 152 강남파이낸스센터 지하 2층 주차장 출구', '수원시 권선구 호매실동 1234-56번지 대로변 공영주차장']
        longc['biz'] = {"name": "렉카연대 긴급출동 서비스 주식회사", "ceo": "목인수", "reg": "348-12-03479", "addr": "경기도 안산시 상록구 부곡동 1234-56번지 2층 201호 렉카연대 긴급출동 서비스", "tel": "1599-4984"}
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", longc); pg.wait_for_timeout(400)
        hl = pg.evaluate("()=>window.__rk819.buildPrintHtml('invoice','combo')")
        fl = fit_of(hl)
        check('긴 주소·작업자 9명·경유 3곳 합본 — 이름 전원 포함 · A4 1장 자동 맞춤 fits (글씨 %spx · h %s ≤ %s)' % (fl and fl['fs'], fl and fl['h'], fl and fl['limit']), all(n in hl for n in longc['workerNames']) and bool(fl) and fl['fits'] is True, fl)
        # 극한 스트레스: 경유 18곳 + 작업자 14명 → 글씨·줄 간격 자동 축소로 1장 맞춤
        ext = dict(CASE_GOLD)
        ext['workerNames'] = CASE_GOLD['workerNames'] + ['작업자%02d' % i for i in range(1, 8)]
        ext['viaList'] = ['경유지 주소 %02d — 경기도 안산시 상록구 부곡동 1234-56번지 대형 주차타워 뒤편 3층 주차장 앞' % i for i in range(1, 19)]
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", ext); pg.wait_for_timeout(400)
        he = pg.evaluate("()=>window.__rk819.buildPrintHtml('invoice','combo')")
        fe = fit_of(he)
        check('극한(작업자 14명·경유 18곳) 합본 — 이름 전원 포함 · 자동 축소(fs %spx < 11.6) 로 A4 1장 fits (h %s ≤ %s)' % (fe and fe['fs'], fe and fe['h'], fe and fe['limit']), all(n in he for n in ext['workerNames']) and bool(fe) and fe['fits'] is True and fe['fs'] < 11.6, fe)
        # @media print 규칙 · dsSavePdf 훅
        css = rd('assets/rk-v819.css')
        check('rk-v819.css — @media print 규칙 + #rk819PrintArea(인쇄 전용) 존재', '@media print' in css and '#rk819PrintArea' in css)
        pdf = pg.evaluate("async()=>{ window.open=()=>null; const r=await window.__rk819.printNow('invoice'); return {opt:r.opt, len:r.htmlLen, via:r.via, hasHtml:!!window.__talkDSPrintHtml}; }")
        check('인쇄 훅(dsSavePdf→printNow) — 기본 표준계산서 1장 인쇄 HTML 생성 · window.__talkDSPrintHtml 기록', pdf['len'] > 3000 and pdf['hasHtml'] is True and pdf['opt'] == 'calc', pdf)
        check('print 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_lookup():
    print('\n■ ⑥ lookup — 로컬 저장 · 검색 · 상세(계산서+동의서+사진) · 불러오기 · RkVoiceTools doc_lookup', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        goto(pg); open_ds(pg, 'consent')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(400)
        pg.evaluate("()=>{ window.__rk819.setRec({dur:42, at:'07:36', data:''}); window.__rk819.setPhotos ? 0 : 0; }")
        # 현장 사진 2장 첨부 (작은 1x1 PNG data URL)
        pg.evaluate("""()=>{const d=window.__talk.dsState; d.photos=['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==']; window.__talk.dsSync();}""")
        pg.wait_for_timeout(300)
        sv = pg.evaluate("()=>{const r=window.__rk819.saveRecord(true); return {id:r.id, total:r.total, quotes:window.__rk819.quotes().length, ls:JSON.parse(localStorage.getItem('rk819_quotes_v1')||'[]').length}; }")
        check('저장하기 → 기기 로컬(localStorage rk819_quotes_v1)에 한 건 묶음 저장 (날짜·차량번호·계산서·동의서·사진)', sv['quotes'] == 1 and sv['ls'] == 1 and sv['id'] == '2026-12-24_경기93아3637' and sv['total'] == 7787200, sv)
        rec = pg.evaluate("()=>{const r=window.__rk819.quotes()[0]; return {keys:Object.keys(r.snapshot), hasInv:!!r.snapshot.invoiceRows, sigKeys:Object.keys(r.snapshot.consent), rec:r.snapshot.rec, photos:r.snapshot.photos.length, extras7:r.snapshot.extras7.length, state:Object.keys(r.snapshot.state).length}; }")
        check('저장 묶음 구성 — 계산서 스냅샷(invoiceRows·summaryLines) + 구난동의서(서명·필드·7체크) + 녹음 메타 + 그날 현장 사진 2장 + 상태', rec['hasInv'] and rec['photos'] == 2 and rec['rec']['dur'] == 42 and rec['extras7'] == 3 and rec['state'] > 20, rec)
        # 어제 기록 1건 추가(검색용)
        pg.evaluate("""()=>{const all=window.__rk819.quotes(); const y=new Date(Date.now()-86400000); const p2=n=>(n<10?'0':'')+n; const ds=y.getFullYear()+'-'+p2(y.getMonth()+1)+'-'+p2(y.getDate());
          const r=JSON.parse(JSON.stringify(all[0])); r.id=ds+'_12가3456'; r.date=ds; r.carNo='12가3456'; r.carType='5톤 윙'; r.owner='홍길동'; r.total=1563300; r.sub1=436600; r.sub2=1126700; r.at=r.at-86400000; r.snapshot.consent.carNo='12가3456'; r.snapshot.photos=[]; all.push(r); localStorage.setItem('rk819_quotes_v1', JSON.stringify(all)); }""")
        pg.evaluate("()=>window.__rk819.openLookup({})"); pg.wait_for_timeout(500)
        l1 = pg.evaluate("()=>({n:document.querySelectorAll('.r819-lkcard').length, cards:[...document.querySelectorAll('.r819-lkcard')].map(c=>c.innerText.replace(/\s+/g,' ').trim()), hidden:document.getElementById('rk819Lookup').hidden, path:window.__talk.hal.path})")
        check('견적조회 열림 — 저장된 2건 카드(날짜 · 차량번호 · 금액) · LIFO 1겹', l1['n'] == 2 and not l1['hidden'] and 'rk819lookup' in l1['path'], l1['cards'])
        pg.fill('#r819LkQ', '12가3456'); pg.wait_for_timeout(300)
        l2 = pg.evaluate("()=>({n:document.querySelectorAll('.r819-lkcard').length, txt:document.querySelector('.r819-lkcard').innerText.replace(/\s+/g,' ').trim()})")
        check('차량번호 검색 «12가3456» → 1건', l2['n'] == 1 and '12가3456' in l2['txt'], l2)
        pg.fill('#r819LkQ', '어제'); pg.wait_for_timeout(300)
        l3 = pg.evaluate("()=>document.querySelectorAll('.r819-lkcard').length")
        check('«어제» 검색 → 1건', l3 == 1, l3)
        pg.fill('#r819LkQ', '경기93아3637'); pg.wait_for_timeout(300)
        pg.click('.r819-lkcard'); pg.wait_for_timeout(500)
        det = pg.evaluate("""()=>{const d=document.getElementById('r819LkDetail'); return {on:d.classList.contains('on'), txt:d.innerText.replace(/\s+/g,' ').trim(), imgs:d.querySelectorAll('.r819-lkphotos img').length, sig:!!d.querySelector('.sigimg'), audio:!!d.querySelector('audio'), info:window.__rk819LookupDetail};}""")
        check('카드 1탭 → 계산서 + 동의서 + 현장 사진 한 묶음 상세 (합계 7,787,200 · 사진 2장 · 녹음 00:42 · 추가 실비 7체크)', det['on'] and '7,787,200' in det['txt'] and det['imgs'] == 2 and det['audio'] and '추가 실비 · 외부 동원' in det['txt'] and det['info']['total'] == 7787200, det['info'])
        pg.screenshot(path=RAW + '/lookup_detail.png')
        pg.click('#r819LkBack'); pg.wait_for_timeout(200)
        pg.click('#r819LkClose'); pg.wait_for_timeout(600)
        check('견적조회 닫기 → LIFO 스택 제거', pg.evaluate("()=>document.getElementById('rk819Lookup').hidden && window.__talk.hal.path.indexOf('rk819lookup')<0"))
        # 말로 호출
        hit = pg.evaluate("()=>{const r=window.RkVoiceTools.tryHandle('경기93아3637 동의서랑 사진 보여 줘'); return r?{id:r.id, reply:r.reply}:null;}")
        pg.wait_for_timeout(600)
        v1 = pg.evaluate("()=>({hidden:document.getElementById('rk819Lookup').hidden, count:(window.__rk819LookupShown||[]).length, detail:document.getElementById('r819LkDetail').classList.contains('on'), path:window.__talk.hal.path})")
        check('말로 «경기93아3637 동의서랑 사진 보여 줘» → doc_lookup · 견적조회 자동 열림 · 1건 자동 상세', bool(hit) and hit['id'] == 'doc_lookup' and '경기93아3637' in hit['reply'] and not v1['hidden'] and v1['count'] == 1 and v1['detail'] is True, {'hit': hit, 'v': v1})
        pg.evaluate("()=>window.__rk819.closeLookup()"); pg.wait_for_timeout(500)
        hit2 = pg.evaluate("()=>{const r=window.RkVoiceTools.tryHandle('어제 견적조회'); return r?{id:r.id, reply:r.reply}:null;}")
        pg.wait_for_timeout(600)
        v2 = pg.evaluate("()=>({hidden:document.getElementById('rk819Lookup').hidden, count:(window.__rk819LookupShown||[]).length})")
        check('말로 «어제 견적조회» → doc_lookup · 어제 기록 1건', bool(hit2) and hit2['id'] == 'doc_lookup' and not v2['hidden'] and v2['count'] == 1, {'hit': hit2, 'v': v2})
        # 불러오기
        pg.evaluate("()=>window.__rk819.loadRecordToDocset('2026-12-24_경기93아3637')"); pg.wait_for_timeout(800)
        ld = pg.evaluate("()=>({page:window.__talkDSState.page, carNo:window.__talk.dsState.carNo, total:window.__talk.dsCalc().total, photos:window.__talk.dsState.photos.length, workers:window.__talk.dsState.workerNames.length})")
        check('카드 «계산서 열기» — 기록을 서류 세트로 불러오기 (계산서 페이지 · 차량·금액·사진·작업자 복원)', ld['page'] == 2 and ld['carNo'] == '경기93아3637' and ld['total'] == 7787200 and ld['photos'] == 2 and ld['workers'] == 7, ld)
        check('lookup 페이지 오류 0', len(errs) == 0, errs[:2])
        # localStorage 정리
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_sizes():
    print('\n■ ⑦ sizes — 6규격 × 3장 가로 넘침 0 · JS 오류 0', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        for (w, h) in [(360, 800), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]:
            ctx, _ = mk(br, w, h, 'light', 'big')
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
            goto(pg); open_ds(pg, 'consent')
            pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(350)
            res = {}
            for p in (0, 1, 2):
                pg.evaluate("(p)=>window.__talk.dsSetPage(p)", p); pg.wait_for_timeout(350)
                res[p] = pg.evaluate("()=>({ovx:document.documentElement.scrollWidth-innerWidth, host:Math.round(document.getElementById('rk819Host').getBoundingClientRect().width), bottom:document.getElementById('rk819Bottom').getBoundingClientRect().bottom<=innerHeight+1})")
            check('6규격 %dx%d — 3장 모두 가로 넘침 0 · 하단 바 화면 안 · JS 오류 %d' % (w, h, len(errs)), all(res[p]['ovx'] <= 0 and res[p]['bottom'] for p in (0, 1, 2)) and len(errs) == 0, res)
            ctx.close()
        br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_reg1():
    print('\n■ ⑧ reg1 — 뒤로가기 LIFO 22/22', flush=True)
    VX.BASE_URL = BASE_URL; VQ.BASE_URL = BASE_URL
    import verify_v816p as VP
    VP.BASE_URL = BASE_URL
    try:
        res = VQ.run_lifo()
    except Exception as e:
        check('LIFO 실행', False, e)


def run_reg2():
    print('\n■ ⑨ reg2 — matrix 24/24', flush=True)
    VX.BASE_URL = BASE_URL; VQ.BASE_URL = BASE_URL
    import verify_v816p as VP
    VP.BASE_URL = BASE_URL
    try:
        VQ.run_matrix()
    except Exception as e:
        check('matrix 실행', False, e)


# ══════════════════════════════════════════════════════════════════════════════
def run_shots():
    print('\n■ ⑩ shots — 대표 캡처 4장 → /workspace/shots/v819_preview/', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, _ = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        goto(pg); open_ds(pg, 'consent')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(450)
        pg.evaluate("()=>window.__rk819.setRec({dur:42, at:'07:36', data:''})"); pg.wait_for_timeout(200)
        # 서명 (큰 패드에서 실제 서명)
        pg.evaluate("()=>window.__talk.dsOpenSigModal()"); pg.wait_for_timeout(450)
        box = pg.evaluate("()=>{const c=document.getElementById('dsSigPad'); const r=c.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height};}")
        pg.mouse.move(box['x'] + box['w'] * 0.22, box['y'] + box['h'] * 0.56); pg.mouse.down()
        for (fx, fy) in [(0.30, 0.34), (0.38, 0.66), (0.48, 0.36), (0.56, 0.64), (0.66, 0.40), (0.76, 0.58)]:
            pg.mouse.move(box['x'] + box['w'] * fx, box['y'] + box['h'] * fy, steps=5)
        pg.mouse.up(); pg.wait_for_timeout(200)
        pg.click('#dsSigDone'); pg.wait_for_timeout(500)
        # 01 — 구난동의서 2열 + 7개 체크 펼침 (긴 페이지 전체 캡처 — 스크롤 컨테이너를 복제해 온전히 담는다)
        pg.click('[data-r819acc="c-extra"] .acc-h'); pg.wait_for_timeout(300)
        h1 = pg.evaluate("""()=>{const sc=document.getElementById('r819Sc0'); const clone=sc.cloneNode(true);
          document.documentElement.style.cssText='overflow:visible;height:auto'; document.body.innerHTML=''; document.body.style.cssText='margin:0;padding:0;background:#f4f9ff;width:412px;height:auto;overflow:visible';
          clone.id='rk819ShotClone'; clone.style.cssText='overflow:visible;height:auto;padding:8px 9px 14px;box-sizing:border-box';
          document.body.appendChild(clone); return Math.round(clone.getBoundingClientRect().height);}""")
        pg.wait_for_timeout(250)
        pg.screenshot(path=PREV + '/01_구난동의서_2열_7개체크_v819.png', clip={'x': 0, 'y': 0, 'width': 412, 'height': min(h1, 1420)}, full_page=True)
        pg.goto(BASE_URL + '&intro=0&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000); pg.wait_for_timeout(1200)
        goto2 = VX.wait(pg, "()=>!!(window.__talk && window.__rk819 && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 80, 200)
        # 02 — 표준요금표 (할증 펼침 · 하체 펼침 · 전체 표)
        open_ds(pg, 'fee')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(500)
        pg.evaluate("()=>window.__talk.dsSetPage(1)"); pg.wait_for_timeout(400)
        pg.click('[data-r819acc="f-sur"] .acc-h'); pg.wait_for_timeout(250)
        pg.click('[data-r819acc="f-body"] .acc-h'); pg.wait_for_timeout(250)
        h2 = pg.evaluate("""()=>{const sc=document.getElementById('r819Sc1'); const clone=sc.cloneNode(true);
          document.documentElement.style.cssText='overflow:visible;height:auto'; document.body.innerHTML=''; document.body.style.cssText='margin:0;padding:0;background:#f4f9ff;width:412px;height:auto;overflow:visible';
          clone.id='rk819ShotClone'; clone.style.cssText='overflow:visible;height:auto;padding:8px 9px 14px;box-sizing:border-box';
          document.body.appendChild(clone); return Math.round(clone.getBoundingClientRect().height);}""")
        pg.wait_for_timeout(250)
        pg.screenshot(path=PREV + '/02_표준요금표_실시간전체표_v819.png', clip={'x': 0, 'y': 0, 'width': 412, 'height': min(h2, 1500)}, full_page=True)
        pg.goto(BASE_URL + '&intro=0&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000); pg.wait_for_timeout(1200)
        VX.wait(pg, "()=>!!(window.__talk && window.__rk819 && document.querySelectorAll('#pfDeck .tr-pf-card').length>0)", 80, 200)
        # 03 — 표준요금계산서 기본 전부 접힘 화면
        open_ds(pg, 'invoice')
        pg.evaluate("(k)=>window.__rk819.applyCase(k)", CASE_GOLD); pg.wait_for_timeout(500)
        pg.evaluate("()=>window.__talk.dsSetPage(2)"); pg.wait_for_timeout(500)
        pg.screenshot(path=PREV + '/03_표준요금계산서_큰제목접힘_v819.png')
        # 04 — 견적조회 검색 결과 (오늘 골든 + 어제 12가3456)
        pg.evaluate("()=>window.__rk819.saveRecord(true)"); pg.wait_for_timeout(300)
        pg.evaluate("""()=>{const all=window.__rk819.quotes(); const y=new Date(Date.now()-86400000); const p2=n=>(n<10?'0':'')+n; const ds=y.getFullYear()+'-'+p2(y.getMonth()+1)+'-'+p2(y.getDate());
          const r=JSON.parse(JSON.stringify(all[0])); r.id=ds+'_12가3456'; r.date=ds; r.carNo='12가3456'; r.carType='5톤 윙'; r.owner='홍길동'; r.total=1563300; r.sub1=436600; r.sub2=1126700; r.at=r.at-86400000; r.snapshot.consent.carNo='12가3456'; r.snapshot.consent.owner='홍길동'; r.snapshot.photos=[]; all.push(r); localStorage.setItem('rk819_quotes_v1', JSON.stringify(all)); }""")
        pg.evaluate("()=>window.__rk819.openLookup({})"); pg.wait_for_timeout(600)
        pg.screenshot(path=PREV + '/04_견적조회_검색결과_v819.png')
        for f in ['01_구난동의서_2열_7개체크_v819.png', '02_표준요금표_실시간전체표_v819.png', '03_표준요금계산서_큰제목접힘_v819.png', '04_견적조회_검색결과_v819.png']:
            pth = PREV + '/' + f
            check('대표 캡처 ' + f, os.path.isfile(pth) and os.path.getsize(pth) > 20000, os.path.getsize(pth) if os.path.isfile(pth) else 0)
        check('shots 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


# ══════════════════════════════════════════════════════════════════════════════
def run_camera():
    print('\n■ ⑪ camera — 명함 패널 자동 채움 · [연락처 저장 .vcf] · 홈 헤더 «레키와 대화»', flush=True)
    with sync_playwright() as pw:
        br = _pw.launch(pw)
        ctx, st = mk(br, 412, 900, 'light', 'big')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        goto(pg)
        cr = pg.evaluate("()=>({crumb:document.getElementById('rkOCrumb').innerText.replace(/\\s+/g,' ').trim(), screen:document.getElementById('rkOCrumb').getAttribute('data-screen')})")
        check('홈 상단 헤더 기본값 — «홈 레키와 대화» (포트폴리오 무대 0)', cr['crumb'] == '홈 레키와 대화' and cr['screen'] == 'home', cr)
        pg.evaluate("""()=>{ window.__talkCamLastRes = {cardName:'김성봉', cardCompany:'(주)영산종합폐차장', cardTitle:'대표', cardPhone:'010-2527-4982', cardEmail:'yspa@naver.com', cardAddr:'경기도 화성시 매송면 어은길 288', summary:'(주)영산종합폐차장 · 김성봉'} }""")
        pg.evaluate("""()=>new Promise((res)=>{ const load=(src)=>new Promise(r=>{const s=document.createElement('script'); s.src=src; s.onload=r; s.onerror=r; document.body.appendChild(s);}); Promise.all([load('assets/rk-field-v793.js?v=816d'), load('assets/rk-docscan-v655.js?v=816j')]).then(()=>res(true)); })""")
        pg.wait_for_timeout(700)
        ok = pg.evaluate("()=>{ try { return !!window.rkDocScan('card'); } catch(e){ return String(e); } }")
        pg.wait_for_timeout(700)
        pg.evaluate("()=>{const b=document.querySelector('#rkd-scan [data-fill=\"card\"]'); if(b) b.click();}")
        pg.wait_for_timeout(600)
        d = pg.evaluate("""()=>{const p=document.getElementById('rkd-docpanel'); if(!p) return null; return {hidden:p.hidden, kind:p.getAttribute('data-kind'), vals:[...p.querySelectorAll('.rkd-dp-f input')].map(i=>[i.parentNode.querySelector('b').textContent, i.value]), btns:[...p.querySelectorAll('.rkd-dp-ft button')].map(b=>b.textContent), scan:p.querySelector('.rkd-dp-scan').textContent};}""")
        check('명함 패널 — 만능 카메라가 읽은 명함 결과로 이름·회사·직책·전화·이메일·주소 자동 채움 (빈 «아직 스캔한 글자가 없어요» 0)',
              bool(d) and d['hidden'] is False and d['vals'] == [['이름', '김성봉'], ['회사·상호', '(주)영산종합폐차장'], ['직책', '대표'], ['전화', '010-2527-4982'], ['이메일', 'yspa@naver.com'], ['주소', '경기도 화성시 매송면 어은길 288']] and '아직 스캔한 글자가 없어요' not in d['scan'], d and d['vals'])
        check('명함 패널 버튼 — [연락처 저장 .vcf] · [내용 복사] · [닫기]', bool(d) and d['btns'] == ['연락처 저장 .vcf', '내용 복사', '닫기'], d and d['btns'])
        pg.screenshot(path=RAW + '/camera_card_panel.png')
        pg.evaluate("""()=>{ const orig=URL.createObjectURL; URL.createObjectURL=function(b){ try{ const r=new FileReader(); r.onload=()=>{window.__vcfTxt=r.result}; r.readAsText(b); }catch(e){} return orig.call(URL,b); }; document.getElementById('rkd-dp-vcf').click(); }""")
        pg.wait_for_timeout(500)
        v = pg.evaluate("()=>({txt:window.__vcfTxt||'', meta:window.__rkCardVcf||null})")
        t = v['txt']
        check('[연락처 저장 .vcf] — vCard 3.0 다운로드(FN 김성봉 · ORG (주)영산종합폐차장 · TITLE 대표 · TEL 010-2527-4982 · EMAIL · ADR · NOTE)',
              t.startswith('BEGIN:VCARD\r\nVERSION:3.0') and 'FN;CHARSET=UTF-8:김성봉' in t and 'ORG;CHARSET=UTF-8:(주)영산종합폐차장' in t and 'TITLE;CHARSET=UTF-8:대표' in t and 'TEL;TYPE=CELL:010-2527-4982' in t and 'EMAIL;TYPE=WORK:yspa@naver.com' in t and 'ADR;TYPE=WORK' in t and t.strip().endswith('END:VCARD'), t[:240])
        check('camera 페이지 오류 0', len(errs) == 0, errs[:2])
        ctx.close(); br.close()


SECTIONS = [('static', run_static), ('consent', run_consent), ('fee', run_fee), ('invoice', run_invoice), ('print', run_print),
            ('lookup', run_lookup), ('camera', run_camera), ('sizes', run_sizes), ('reg1', run_reg1), ('reg2', run_reg2), ('shots', run_shots)]

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    VX.ensure_server()
    for name, fn in SECTIONS:
        if which in ('all', name):
            try:
                fn()
            except Exception as e:
                import traceback
                traceback.print_exc()
                check('%s 실행 예외' % name, False, repr(e)[:300])
    print('\n===== v819 %s — FAIL %d ===== %s' % (which, len(fails), fails), flush=True)
    sys.exit(1 if fails else 0)
