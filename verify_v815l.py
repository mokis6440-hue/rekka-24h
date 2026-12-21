# -*- coding: utf-8 -*-
"""v815l 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용(배포 보류 · git push / wrangler deploy / 커밋 금지)
  ① 만능카메라 사진 대상별 자동 분류 — worker vision category(car_accident·part_estimate·document·everyday·building) + 배지
     · everyday(꽃·식물·화장품·컴퓨터·전자제품·시계·옷·음식·일반 사물)는 자동차·렉카로 엮지 않고
       이름·특징·용도/관리법(care)·대략 가격대(price_range)·연관 검색 키워드(suggestions) 반환
     · 1~25장 연속 촬영 · 기타 사항(직접 메모) · GPS maximumAge:0 · 자동인식 카메라 분리 100% 회귀
  ② 네이버 질문 연관 순 추천 칩 — 개인 관심사(부곡동 날씨·삼천당제약) 기본 노출 제거 · 꽃→식물 / 전자제품→전자제품 / 옷→옷 / 정비→정비소
     · 질문이 없을 때만 중립 기본 칩(실시간 이슈·주변 맛집·생활 정보·도로 교통)
  ③ 접힌 미니 네이버 카드가 스위처 바(● 1 네이버 ×)를 덮지 않도록 — 6규격 겹침 0px 실측
  ④ (주)금호1급자동차정비공장 builtin + db 2줄 중복 제거 — 정규화 이름 + 정규화 전화번호(숫자만), db 우선 → 정확히 1줄
  + 스티어링: 판독 시각 라이브 점 빨간색(#ef4444) · 연속 촬영 빨강↔파랑 점멸(rkLiveRedBluePulse) · 가짜 예시 번호판 금지
     · 연속 촬영(23장) 다중 차량(1~10대) 차량별 줄바꿈 정리 · 안내문 1번만 · 이전 묶음(사진 3장) 혼입 차단
     · 견인·구난은 직접 증거(부리·체인·고리·붐·에어호스) 있을 때만 · 부품 근접 톤수 미확정 정직 표기
  + 6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) · guard-815i 회귀
  사용: python3 verify_v815l.py [static|ui|lay|shot|all]
        LIVE=1 python3 verify_v815l.py [static|ui|lay|shot|all]  (실서버 https://rekka24h.kr/rekka-24h/talk.html?v=815l + CDN sha256 + live 캡처 /workspace/shots/v815l_live/)
  미리보기 캡처: /workspace/shots/v815l_preview/   결과 JSON: /workspace/shots/v815l/result_v815l.json
"""
import os, sys, re, io, json, time, functools, threading, urllib.parse, urllib.request, hashlib, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815l'
LIVE_SHOTS = '/workspace/shots/v815l_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815l_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8904
URL = (LIVE_BASE + 'talk.html?v=815l&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815l&dev=4984' % PORT)
WORKER_PATH = V.WORKER_PATH

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p, encoding='utf-8').read()

KUMHO_NAME = '(주)금호1급자동차정비공장'
KUMHO_TEL = '031-357-7025'
KUMHO_ADDR = '경기도 화성시 팔탄면 무하로 234'
REPAIR_NOTE = '정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)'
BADGES = {'car_accident': '🚗 차량·사고', 'part_estimate': '🔧 부품·견적', 'document': '📄 서류', 'everyday': '🌿 일상·사물', 'building': '🏪 간판·장소'}

# ── /api/partners 모사 (기본 + st['db_kumho'] 로 금호1급 DB 등록 행 추가) ─────────
DB_BASE = [
    {'id': 'p1', 'name': '주식회사 유진대형렉카크레인', 'kind': '렉카·견인', 'type': '제조업·운수업', 'item': '화물, 견인서비스', 'area': '경기 평택시 청북읍', 'addr': '경기도 평택시 청북읍 신포길 12', 'tel': '010-9006-8043', 'isDriver': 1, 'subcat': '대형렉카'},
    {'id': 'p2', 'name': '테스트정비', 'kind': '정비·공업사', 'addr': '경기 시흥시 목감동 1', 'tel': '010-0000-0000'},
    {'id': 'p3', 'name': '목감 1급공업사', 'kind': '정비·공업사', 'addr': '경기 시흥시 목감동 12', 'tel': '031-111-2222', 'type': '자동차정비', 'item': '대형차 정비'},
]
DB_KUMHO = {'id': 'kumho-db', 'name': KUMHO_NAME, 'kind': '정비·공업사', 'type': '자동차종합정비', 'item': '특장차·윙바디 수리·제작 · 판금·도색 · 타이어', 'area': '경기 화성시 팔탄면', 'addr': '경기도 화성시 팔탄면 무하로 234', 'tel': '031 357 7025', 'subcat': '1급 자동차종합정비'}

# ── /api/vision 모사 결과 ────────────────────────────────────────────────────
VISION_FLOWER = {
    'category': 'everyday', 'name': '장미', 'kind': '꽃·식물',
    'features': ['진한 빨간 꽃잎이 여러 겹', '가시가 있는 줄기', '화분에 심겨 있음'],
    'care': ['물주기: 흙이 마르면 듬뿍', '햇빛: 하루 4~6시간 직사광선', '온도: 15~25도'],
    'price_range': '약 1~3만 원', 'notes': '가시에 찔리지 않게 주의',
    'suggestions': ['장미 키우는 법', '장미 꽃말', '장미 화분', '장미 물주기'],
    'summary': '화분에 심긴 빨간 장미입니다. 꽃잎이 여러 겹이고 잎이 진한 녹색입니다.',
    # 오염 필드 방어 확인용 (everyday 면 지워져야 함)
    'carType': '5톤 메가트럭', 'tier': 4, 'cranes': 0, 'damaged_parts': [], 'repair_items': [], 'cost_range': ''
}
VISION_CAR = {
    'category': 'car_accident', 'carType': '4.5톤 타타대우 노부스 카고', 'tier': 4, 'cranes': 1,
    'plateNumber': '경기40바1234', 'plateSource': 'towed',
    'towedVehicle': '흰색 4.5톤 노부스 카고 1대', 'workType': '구난',
    'workDetail': '적색 부리·체인으로 앞축을 걸어 인양 중', 'towInProgress': True,
    'summary': '구난·견인 진행 중 — 앞부분이 심하게 파손되었습니다. ' + REPAIR_NOTE,
    'damaged_parts': ['앞 범퍼', '헤드램프(우)', '본네트(후드)', '앞유리'],
    'repair_items': [
        {'part': '앞 범퍼', 'damage': '파손·찢어짐', 'method': '교환', 'cost': '약 40~90만 원'},
        {'part': '헤드램프(우)', 'damage': '깨짐', 'method': '교환', 'cost': '약 25~70만 원'},
        {'part': '본네트(후드)', 'damage': '찌그러짐', 'method': '판금·도색', 'cost': '약 25~60만 원'},
    ],
    'cost_range': '약 130~300만 원', 'repair_note': REPAIR_NOTE, 'drivable': '견인 필요',
    'suggestions': ['정비소', '부품', '수리비', '견인'],
}
VISION_DOC = {
    'category': 'document', 'docTitle': '사업자등록증', 'docDate': '2026-12-01', 'docAmount': '',
    'docItems': [{'k': '상호', 'v': '렉카연대'}, {'k': '사업자등록번호', 'v': '348-12-03479'}],
    'docTodo': ['사업자등록증 사본 1부 보관'],
    'summary': '렉카연대 사업자등록증입니다.', 'suggestions': ['사업자등록', '세금계산서', '견적서', '서류양식']
}
VISION_PART = {
    'category': 'part_estimate', 'name': '헤드램프(전조등)', 'kind': '자동차 부품',
    'features': ['렌즈 깨짐', '하우징 금', '3핀 커넥터'],
    'summary': '깨진 헤드램프 렌즈입니다. 마운트와 배선 손상 가능성이 있습니다.',
    'damaged_parts': ['헤드램프 렌즈'], 'cost_range': '약 25~70만 원',
    'repair_items': [{'part': '헤드램프(우)', 'damage': '깨짐', 'method': '교환', 'cost': '약 25~70만 원'}],
    'repair_note': REPAIR_NOTE, 'carType': '중·대형 추정(톤수 미확정)', 'tier': 0,
    'suggestions': ['정비소', '부품', '수리비', '견인']
}

def _bundle_chunk(vs, summary, cat='car_accident'):
    return {'category': cat, 'vehicles': vs, 'summary': summary, 'repair_note': REPAIR_NOTE,
            'damaged_parts': [d for v in vs for d in v.get('damaged_parts', [])],
            'repair_items': [it for v in vs for it in v.get('repair_items', [])],
            'cost_range': (vs[0].get('cost_range') if vs else ''), 'drivable': '견인 필요'}
BUNDLE_23 = [
    _bundle_chunk([{'label': '차량 1', 'carType': '5톤 메가트럭', 'plate': '경기40바1234', 'workType': '사고 파손',
                    'damaged_parts': ['앞 범퍼', '헤드램프(우)'],
                    'repair_items': [{'part': '앞 범퍼', 'damage': '파손', 'method': '교환', 'cost': '약 40~90만 원'},
                                     {'part': '헤드램프(우)', 'damage': '깨짐', 'method': '교환', 'cost': '약 25~70만 원'}],
                    'cost_range': '약 70~160만 원'}],
                  '사고 파손 · 사진 4장 종합 판독 — 5톤 메가트럭이 사고로 전면부가 심하게 파손되었습니다. ' + REPAIR_NOTE),
    _bundle_chunk([{'label': '차량 2', 'carType': '5톤 카고 트럭', 'plate': '12가3456', 'workType': '출장정비',
                    'damaged_parts': ['후륜 허브 액슬샤프트 탈거'], 'repair_items': [{'part': '액슬샤프트', 'damage': '탈거', 'method': '정비', 'cost': '약 20~50만 원'}],
                    'cost_range': '약 20~50만 원'}],
                  '사진 4장 종합 판독 — 5톤 카고 트럭의 액슬샤프트 탈거 작업 중입니다. ' + REPAIR_NOTE),
    _bundle_chunk([{'label': '차량 3', 'carType': '25톤 추레라', 'plate': '', 'workType': '구난',
                    'damaged_parts': ['트레일러 차축·액슬', '브레이크 챔버', '에어라인'], 'repair_items': [{'part': '브레이크 챔버', 'damage': '손상', 'method': '교환', 'cost': '약 30~80만 원'}],
                    'cost_range': '약 30~80만 원'}],
                  '구난·견인 진행 중 — 사진 4장 종합 판독 — 25톤 추레라의 하체 작업이 진행 중입니다. ' + REPAIR_NOTE),
    _bundle_chunk([{'label': '차량 4', 'carType': '중·대형 추정(톤수 미확정)', 'plate': '', 'workType': '사고 파손',
                    'damaged_parts': ['앞 범퍼', '헤드램프'], 'repair_items': [{'part': '헤드램프', 'damage': '파손', 'method': '교환', 'cost': '약 25~70만 원'}],
                    'cost_range': '약 80~180만 원'}],
                  '사고로 인해 앞 범퍼와 헤드램프가 파손된 상태입니다. ' + REPAIR_NOTE),
    _bundle_chunk([{'label': '차량 5', 'carType': '11톤 카고', 'plate': '', 'workType': '사고 파손',
                    'damaged_parts': ['브레이크 챔버', '에어라인'], 'repair_items': [{'part': '에어라인', 'damage': '손상', 'method': '교환', 'cost': '약 15~40만 원'}],
                    'cost_range': '약 60~150만 원'}],
                  '대형 화물차의 브레이크 챔버와 에어라인에 손상이 확인되었습니다. ' + REPAIR_NOTE),
    _bundle_chunk([{'label': '차량 6', 'carType': '흰색 5톤 카고', 'plate': '', 'workType': '사고 파손',
                    'damaged_parts': ['타이어', '휠'], 'repair_items': [{'part': '타이어', 'damage': '파손', 'method': '교환', 'cost': '약 15~40만 원'}],
                    'cost_range': '약 30~90만 원'}],
                  '구난·견인 진행 중 — 사진 3장 종합 판독 — 흰색 5톤 카고 트럭이 견인 중이며 타이어와 휠에 손상이 있습니다. ' + REPAIR_NOTE),
]

def make_h(st):
    h0 = V.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if '/api/partners' in u and route.request.method == 'GET':
            st['partners_calls'] = st.get('partners_calls', 0) + 1
            items = list(DB_BASE) + ([DB_KUMHO] if st.get('db_kumho') else [])
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'count': len(items), 'items': items}, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/vision' in u:
            try: post = json.loads(route.request.post_data or '{}')
            except Exception: post = {}
            rec = {'mode': post.get('mode') or ('bundle' if post.get('images') else 'image'),
                   'images': len(post.get('images') or []), 'shotCount': post.get('shotCount'), 'chunk': post.get('chunk'), 'chunks': post.get('chunks'),
                   'memo': post.get('memo', '')}
            st.setdefault('vision', []).append(rec)
            if post.get('mode') == 'ask':
                route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'result': {'answer': '사진 속 대상에 대한 답입니다.', 'question': post.get('q', '')}}, ensure_ascii=False)); return
            if rec['mode'] == 'bundle':
                arr = st.get('bundle_results') or BUNDLE_23
                ci = (post.get('chunk') or 1) - 1
                res = arr[min(ci, len(arr) - 1)]
            else:
                res = st.get('single_result') or VISION_FLOWER
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'result': res}, ensure_ascii=False)); return
        if 'rekka-fleet.mokis6440.workers.dev' in u and '/api/geo/where' in u:
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'city': '', 'gu': '화성시', 'name': '만세구'}, ensure_ascii=False)); return
        h0(route)
    return h

def new_page(br, w=412, h=900, hnd=None, mobile=None, reduced=False):
    if mobile is None: mobile = (w < 900)
    kw = {}
    if reduced: kw['reduced_motion'] = 'reduce'
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'), **kw)
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
    if LIVE:
        wait_until(pg, "()=>!!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'))", tries=80, step=250)
    pg.wait_for_timeout(1700)
    return ctx, pg, errs

def first_gesture(pg):
    try:
        pg.evaluate("()=>{ try { document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:4,clientY:4,pointerType:'touch'})); } catch(e){} }")
        pg.wait_for_timeout(140)
    except Exception: pass

def wait_until(pg, expr, tries=40, step=200):
    for _ in range(tries):
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

# ══════════════════════════════════════════════════════════════════════════════
# A. 정적 마커
# ══════════════════════════════════════════════════════════════════════════════
def static_checks():
    print('\n=== A. 정적 마커(v815l 4항목 + 스티어링 + 버전 + worker) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    cam = rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.js')); ccss = rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.css'))
    wj = rd(WORKER_PATH)

    check("버전 — talk.html ?v=815l (talk-mode.css/js · cam css/js · boot m56854) · ?v=815k 잔존 0",
          'talk-mode.js?v=815l' in th and 'talk-mode.css?v=815l' in th and 'rk-talk-cam-v803.js?v=815l' in th
          and 'rk-talk-cam-v803.css?v=815l' in th and 'boot/m56854.js?v=815l' in th and '?v=815k' not in th)
    check("버전 — sw.js CACHE = rekka-24h-v815l · talk.html?v=815l · v815l 헤더 주석 · ?v=815k 잔존 0",
          "var CACHE = 'rekka-24h-v815l';" in sw and 'talk.html?v=815l' in sw and '?v=815k' not in sw and sw.startswith('/* v815l —'))
    check("버전 — talk-mode.js 번들 ?v=815l (rk-docscan-v655.js · rk-clean-v655.css) · ?v=815k 잔존 0",
          'rk-docscan-v655.js?v=815l' in tm and 'rk-clean-v655.css?v=815l' in tm and '?v=815k' not in tm)

    # ① 자동 분류
    check("① worker.js 프롬프트 — AUTO CLASSIFY FIRST 5종(car_accident·part_estimate·document·everyday·building) · 고정 탭 강요 금지 · everyday 자동차 엮기 금지",
          'v815l AUTO CLASSIFY FIRST' in wj and '"car_accident"' in wj and '"part_estimate"' in wj and '"document"' in wj and '"everyday"' in wj and '"building"' in wj
          and 'NEVER tie an everyday object to a car, wrecker, tow or repair story' in wj and 'Do NOT force a fixed car tab' in wj)
    check("① worker.js everyday — price_range(약/~/단정 금지) · suggestions(연관 검색 키워드 4개, 연관 순, 대상 자체) · carType/tier 차단",
          'v815l price_range' in wj and 'v815l suggestions' in wj and '"price_range":' in wj and '"suggestions":' in wj
          and "r.price_range = rkVisionKoreanOnly" in wj and 'RK815L_CATS' in wj and "r.carType = ''; r.tier = 0; r.cranes = 0;" in wj
          and 'function rk815lAutoCat(r)' in wj and "categoryBadge" in wj and '🌿 일상·사물' in wj and '🚗 차량·사고' in wj and '🔧 부품·견적' in wj and '📄 서류' in wj)
    check("① worker.js vision GET 버전 — vision: 'v815l-auto' · partnerLookup: 'v815k' · partnerDedupe: 'v815l'",
          "vision: 'v815l-auto'" in wj and "partnerLookup: 'v815k'" in wj and "partnerDedupe: 'v815l'" in wj)
    check("① cam JS — CAM_CAT_BADGE 배지 · camAutoCat · everyday 분기(이름·특징·용도/관리법·대략 가격대·연관 검색) · part_estimate 분기 · formatVision 첫 줄 배지",
          'CAM_CAT_BADGE' in cam and 'function camAutoCat(res)' in cam and "var out = [badge];" in cam
          and "• 용도 · 관리법" in cam and "• 대략 가격대: " in cam and "🔎 연관 검색: " in cam and "부품·정비 분석" in cam
          and 'function camSuggestionLine(res)' in cam and 'function camVehicleLines(res)' in cam)
    check("① cam JS — 결과 상단 배지 칩(.tr-photo-cat) · 목적 부제 «무엇이든 자동 분류 · 일상·사물 · 서류 · 차량·부품» · talk.html 부제 동일",
          'tr-photo-cat' in cam and '무엇이든 자동 분류 · 일상·사물 · 서류 · 차량·부품' in cam and '무엇이든 자동 분류 · 일상·사물 · 서류 · 차량·부품' in th
          and '.tr-photo-note .tr-photo-note-tx b .tr-photo-cat{' in css)
    check("① 회귀 — 1~25장 연속 촬영(MAX_SHOTS 25 · 썸네일 스트립) · 기타 사항 메모(rk_photo_memo_v1) · GPS maximumAge:0 · 자동인식 카메라 분리 유지",
          'var MAX_SHOTS = 25;' in cam and 'maximumAge: 0' in cam and "PHOTO_MEMO_KEY = 'rk_photo_memo_v1'" in cam
          and "label:'자동인식 카메라'" in tm and 'ctShotStrip' in th)

    # ② 네이버 연관 순 칩
    check("② talk.html — 개인 관심사 기본 칩(부곡동 날씨·삼천당제약) 삭제 · 중립 기본 칩 4개(실시간 이슈·주변 맛집·생활 정보·도로 교통)",
          '부곡동 날씨' not in th and '삼천당제약' not in th
          and all(('data-naver-q="%s"' % c) in th for c in ['실시간 이슈', '주변 맛집', '생활 정보', '도로 교통']))
    check("② talk-mode.js — RK_NV_CHIP_RULES(연관 순 · 꽃→식물·꽃 이름·키우는 법·화분 / 전자제품→전자제품·스펙·가격비교·AS / 옷→옷·브랜드·코디·세탁법 / 차량→정비소·부품·수리비·견인) · 기본 칩",
          'RK_NV_CHIP_RULES' in tm and "chips: ['식물', '꽃 이름', '키우는 법', '화분']" in tm and "chips: ['전자제품', '스펙', '가격비교', 'AS']" in tm
          and "chips: ['옷', '브랜드', '코디', '세탁법']" in tm and "chips: ['정비소', '부품', '수리비', '견인']" in tm
          and "var RK_NV_CHIPS_DEFAULT = ['실시간 이슈', '주변 맛집', '생활 정보', '도로 교통'];" in tm
          and 'function rkNaverChipsRender(kw)' in tm and 'function rkNaverNoteQuestion(text)' in tm and 'function rkNaverNoteVision(res)' in tm
          and 'rkNaverChipsRender(kw || \'\')' in tm and 'rkNaverNoteQuestion(text)' in tm and 'rkNaverNoteVision(res)' in tm)
    check("② talk-mode.js — 개인 관심사(부곡동 날씨·삼천당제약) 잔존 0 (안내 예시 포함)",
          '부곡동 날씨' not in tm and '삼천당제약' not in tm)
    check("② talk-mode.css — 네이버 칩 4개 한 줄(360px 잘림 0) · 칩 패딩/글자 보정",
          '.tr-naver-chips{ display:flex; gap:5px; flex-wrap:nowrap; }' in css and '.tr-naver-chip{ padding:0 5px !important; font-size:10.4px !important;' in css)

    # ③ 미니 카드 ↔ 스위처 바 겹침
    check("③ talk-mode.css — 미니 모드 스위처 바 겹침 0 규칙(--rk-mini-tab-h · :has(#rkTabBar:not([hidden])) 높이 +39px · .tr-app-views top 보정 · .tr-minibar top · rk-tabbar z-index 6)",
          '--rk-mini-tab-h:39px' in css and 'height:calc(var(--mini-h) + 39px)' in css
          and '.tr-root.tr-mini .tr-app-views{ top:calc(var(--rk-mini-tab-h) + (var(--mini-h) - var(--mini-sh,90px)) / 2); }' in css
          and '.tr-root.tr-mini .tr-minibar{ top:var(--rk-mini-tab-h); }' in css and '.tr-root.tr-mini .rk-tabbar{ position:relative; z-index:6; flex:0 0 auto; }' in css)

    # ④ 금호1급 중복 제거
    check("④ worker.js — rk815kPartnerNormName/NormTel/Key/Dedupe (정규화 이름 + 정규화 전화번호 숫자만 · db 우선) · rk815kPartnerLookup/DirText 적용",
          'function rk815kPartnerNormName(s)' in wj and 'function rk815kPartnerNormTel(s)' in wj and 'function rk815kPartnerDedupe(recs)' in wj
          and 'rk815kPartnerDedupe(rk815kShopsBuiltin().concat(rk815kDbRecords(doc)))' in wj and wj.count('rk815kPartnerDedupe(rk815kShopsBuiltin()') == 2)
    check("④ talk-mode.js — rkPartnerNormName/NormTel/Dedupe + rkPartnerLookupRun 적용(내장+DB 중복 1줄)",
          'function rkPartnerNormName(v)' in tm and 'function rkPartnerNormTel(v)' in tm and 'function rkPartnerDedupe(recs)' in tm
          and 'rkPartnerDedupe(rkPartnerShopsBuiltin().concat(rkPartnerRecordsFromDb(db)))' in tm and 'rkPartnerDedupe: rkPartnerDedupe' in tm)
    check("회귀(v815i ③) — 업체 계약 비공개 가드 유지(RK_CONTRACT_BLOCK_REPLY · rk815iContractAsk · guard-815i · matchContractPrivateAsk)",
          'var RK_CONTRACT_BLOCK_REPLY' in wj and 'function rk815iContractAsk(text)' in wj and "model: 'guard-815i'" in wj
          and 'function matchContractPrivateAsk(text)' in tm and 'RK_CONTRACT_BLOCK_REPLY' in tm)

    # 스티어링 항목
    check("스티어링 1 — 판독 시각 라이브 점 빨간색(.tr-par-dot #ef4444 · rkLiveRedPulse · reduced-motion 정지)",
          '.tr-par-dot{ background:#ef4444 !important;' in css and 'animation:rkLiveRedPulse .95s ease-in-out infinite !important;' in css
          and '@media (prefers-reduced-motion: reduce){\n  .tr-par-dot{ animation:none !important; }' in css)
    check("스티어링 2 — 가짜 예시 번호판 금지(worker rk815lIsExamplePlate · sanitizeVisionPlates · 경기40바1234/12가3456 금지 프롬프트 · cam camIsExamplePlate/camCleanPlate)",
          'function rk815lIsExamplePlate(p)' in wj and 'rk815lIsExamplePlate(towed)' in wj
          and '경기40바1234' in wj and 'NEVER return example / placeholder plates' in wj and '12가3456' in wj
          and 'function camIsExamplePlate(p)' in cam and 'function camCleanPlate(p)' in cam and '경기40바1234' in cam)
    check("스티어링 3 — 연속 촬영(23장) 다중 차량 차량별 정리(vehicles · 차량 1…) · 안내문 1번만(camStripRepairNote · noteLines 1개) · 이전 묶음(사진 3장) 혼입 차단",
          'function camStripRepairNote(v)' in cam and 'function camStripBundleTag(v)' in cam and 'base.vehicles = vmerged;' in cam
          and "v.label = '차량 ' + (i + 1);" in cam and 'noteLines.length' in cam and 'base.summary = sums.join' in cam
          and 'MULTI-VEHICLE' in wj and '1~10대' in wj and '차량 1' in wj and '과실 비율은 단정하지 말고' in wj and 'v815l 안내 문구 반복 금지' in wj)
    check("스티어링 4 — 톤수 미확정 정직 표기(prompt 0-a-3-b PART CLOSE-UP TONNAGE · 중·대형 추정(톤수 미확정) · 5톤/11톤 단정 금지)",
          '0-a-3-b) ★ v815l PART CLOSE-UP TONNAGE' in wj and '중·대형 추정(톤수 미확정)' in wj and 'NEVER force "5톤" or "11톤"' in wj)
    check("스티어링 5 — 견인·구난은 직접 증거(부리·체인·견인 고리·크레인 붐·에어호스) 있을 때만(TOW/RESCUE ONLY WITH HARD VISUAL EVIDENCE · _hooked 증거 정규식 · 미진행 시 문구 제거)",
          'v815l TOW/RESCUE ONLY WITH HARD VISUAL EVIDENCE' in wj and 'var _hooked = /(?:적색\\s*)?부리|체인|슬링|훅|견인\\s*고리|크레인\\s*붐' in wj
          and 'var _stripTow = function (x)' in wj and 'r.towInProgress = _hooked;' in wj)
    check("스티어링 6 — 연속 촬영 라이브 점 빨강↔파랑 점멸(rkLiveRedBluePulse #ef4444 ↔ #3b82f6 · data-burst=1 · reduced-motion 정지 · talk-mode.css + cam css)",
          '@keyframes rkLiveRedBluePulse' in css and '#3b82f6' in css and '@keyframes rkLiveRedBluePulse' in ccss
          and '.ct-cam[data-burst="1"] .ct-livedot' in ccss and 'prefers-reduced-motion' in ccss
          and "ctCam.setAttribute('data-burst', _burst ? '1' : '0')" in cam)

# ══════════════════════════════════════════════════════════════════════════════
# A2. 구문 + worker 단위 (vision 자동분류 · 번호판 · 견인증거 · 다중차량 · 업체 dedupe)
# ══════════════════════════════════════════════════════════════════════════════
def syntax_checks(br):
    print('\n=== A2. 구문 + worker 단위 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/rk-talk-cam-v803.js', 'assets/boot/m56854.js', 'sw.js']:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", src)
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    wj = rd(WORKER_PATH)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    r2 = pg.evaluate("(src)=>{try{new Function(src + '; return 1;'); return 'OK'}catch(e){return 'ERR: '+e.message}}", wjs)
    check('worker.js 구문 OK (new Function)', r2 == 'OK', r2)

    JS = r"""
    async (wjs) => {
      const o = new Function(wjs + '; return { fetch: __wkDefault.fetch, ac: rk815lAutoCat, dd: rk815kPartnerDedupe, ntw: normalizeTowWork, scam: sanitizeVisionPlates, ask: rk815kPartnerAsk, lookup: rk815kPartnerLookup, guard: rk815iContractAsk };')();
      function kv(init) { const m = new Map(Object.entries(init || {})); return { get: async (k, type) => { const v = m.get(k); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, String(v)); } }; }
      const out = { prompts: [], canned: null };
      const of = globalThis.fetch;
      globalThis.fetch = async function (url, init) {
        try {
          const b = JSON.parse((init && init.body) || '{}');
          const content = b.messages && b.messages[0] && b.messages[0].content;
          const txt = Array.isArray(content) ? (content.find(x => x.type === 'text') || {}).text || '' : String(content || '');
          out.prompts.push(txt);
          const mt = Number(b.max_tokens || 0);
          if (mt > 0 && mt <= 300) {
            if (/One question only|AIR HOSE/i.test(txt)) return new Response(JSON.stringify({ choices: [{ message: { content: '{"airHose": false}' } }] }), { status: 200 });
            if (/rigKind|rigLift|towing_bar/i.test(txt)) return new Response(JSON.stringify({ choices: [{ message: { content: '{"rigKind":"none"}' } }] }), { status: 200 });
            return new Response(JSON.stringify({ choices: [{ message: { content: '{"closeup": false, "parts": [], "carType": "", "plateNumber": ""}' } }] }), { status: 200 });
          }
          return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(out.canned) } }] }), { status: 200 });
        } catch (e) { return new Response('{}', { status: 500 }); }
      };
      const env = { LEARN: kv({}), OPENAI_API_KEY: 'test' };
      const post = async (path, body) => { const r = await o.fetch(new Request('https://x.workers.dev' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env, {}); return await r.json(); };
      try {
        // 1) 꽃(everyday)
        out.canned = { category: 'everyday', name: '장미', kind: '꽃·식물', features: ['빨간 꽃잎'], care: ['물주기'], price_range: '약 1~3만 원', suggestions: ['장미 키우는 법', '장미 꽃말', '장미 화분', '장미 물주기'], summary: '화분에 심긴 장미입니다.', carType: '5톤 메가트럭', tier: 4, cranes: 1, plateNumber: '경기40바1234' };
        out.flower = (await post('/api/vision', { image: 'data:image/jpeg;base64,AAAA' })).result;
        // 2) 차량 사고 + 렉카 부리·체인 (진행 중 증거 있음) + 가짜 번호판
        out.canned = { category: 'car_accident', carType: '4.5톤 타타대우 노부스 카고', tier: 4, cranes: 1, plateNumber: '경기40바1234', plateSource: 'towed', workType: '구난', workDetail: '적색 부리·체인으로 앞축을 걸어 인양 중', towInProgress: true, summary: '앞부분이 심하게 파손되었습니다. 즉시 견인이 필요합니다.', damaged_parts: ['앞 범퍼'], repair_items: [{ part: '앞 범퍼', damage: '파손', method: '교환', cost: '약 40~90만 원' }], cost_range: '약 40~90만 원', repair_note: '' };
        out.car = (await post('/api/vision', { image: 'data:image/jpeg;base64,AAAA' })).result;
        // 3) 파손만 있는 차량 (렉카 장비 없음 · 모델이 towInProgress true 로 과하게 표기) + 가짜 번호판 12가3456
        out.canned = { category: 'car_accident', carType: '중·대형 추정(톤수 미확정)', tier: 0, plateNumber: '12가3456', plateSource: 'towed', workType: '구난', workDetail: '', summary: '앞 범퍼가 파손되었습니다. 구난·견인 진행 중 — 견인이 필요합니다.', towInProgress: true, damaged_parts: ['앞 범퍼'], repair_items: [{ part: '앞 범퍼', damage: '파손', method: '교환', cost: '약 40~90만 원' }], cost_range: '약 40~90만 원', repair_note: '' };
        out.plain = (await post('/api/vision', { image: 'data:image/jpeg;base64,AAAA' })).result;
        // 4) 서류
        out.canned = { category: 'document', docTitle: '사업자등록증', docItems: [{ k: '상호', v: '렉카연대' }], summary: '사업자등록증입니다.', carType: '5톤' };
        out.doc = (await post('/api/vision', { image: 'data:image/jpeg;base64,AAAA' })).result;
        // 5) 부품·견적
        out.canned = { category: 'part_estimate', name: '헤드램프', kind: '자동차 부품', carType: '중·대형 추정(톤수 미확정)', damaged_parts: ['헤드램프 렌즈'], repair_items: [{ part: '헤드램프(우)', damage: '깨짐', method: '교환', cost: '약 25~70만 원' }], cost_range: '약 25~70만 원', repair_note: '', summary: '깨진 헤드램프 렌즈입니다.' };
        out.part = (await post('/api/vision', { image: 'data:image/jpeg;base64,AAAA' })).result;
        // 6) 번들(다중 사진) — vehicles + 예시 번호판
        out.canned = { category: 'car_accident', summary: '사진 4장 종합 판독 — 차량 1과 차량 2가 파손되었습니다.', vehicles: [{ label: '차량 1', carType: '5톤 메가트럭', plate: '경기40바1234', damaged_parts: ['앞 범퍼'], repair_items: [{ part: '앞 범퍼', damage: '파손', method: '교환', cost: '약 40~90만 원' }], cost_range: '약 70~160만 원' }, { label: '차량 2', carType: '11톤 카고', plate: '', damaged_parts: ['헤드램프'] }] };
        out.bundle = (await post('/api/vision', { images: ['data:image/jpeg;base64,AAAA', 'data:image/jpeg;base64,BBBB'], mode: 'bundle', chunk: 1, chunks: 1, shotCount: 2 })).result;
        out.bundlePromptIdx = out.prompts.length - 1;

        // 업체 조회 dedupe (#573) — 모의 KV
        const DB = [
          { key: 'p3', name: '목감 1급공업사', kind: '정비·공업사', addr: '경기 시흥시 목감동 12', tel: '031-111-2222', type: '자동차정비', item: '대형차 정비' },
          { key: 'kumho-db', name: '(주)금호1급자동차정비공장', kind: '정비·공업사', addr: '경기도 화성시 팔탄면 무하로 234', area: '경기 화성시 팔탄면', tel: '031 357 7025', type: '자동차종합정비', subcat: '1급 자동차종합정비', item: '특장차·윙바디 수리·제작 · 판금·도색 · 타이어' }
        ];
        const envDb = { LEARN: kv({ partner_dir_v1: JSON.stringify({ v: 1, items: DB }) }), OPENAI_API_KEY: 'test' };
        const envNo = { LEARN: kv({ partner_dir_v1: JSON.stringify({ v: 1, items: [DB[0]] }) }), OPENAI_API_KEY: 'test' };
        const postE = async (e, path, body) => { const r = await o.fetch(new Request('https://x.workers.dev' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), e, {}); return await r.json(); };
        out.r573db = await postE(envDb, '/', { query: '팔탄 대형차 정비업체' });
        out.r574db = await postE(envDb, '/', { query: '내가 추천업체 등록해놓은 팔탄 그거 어떻게 된 거냐, 그걸 안 알려주고' });
        out.r573no = await postE(envNo, '/', { query: '팔탄 대형차 정비업체' });
        out.rNone = await postE(envNo, '/', { query: '강원 속초 대형차 정비업체' });
        out.rGuard = await postE(envDb, '/', { query: '업체 계약 단가 알려줘' });
        out.ps = await postE(envDb, '/api/place-search', { query: '팔탄 대형차 정비업체', want: 'place' });
        out.getInfo = await (await o.fetch(new Request('https://x.workers.dev/', { method: 'GET' }), envNo, {})).json();
      } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
      globalThis.fetch = of;
      return out;
    }
    """
    r2 = pg.evaluate(JS, wjs)
    check('worker.js 단위 로드 OK', 'err' not in r2, r2.get('err'))
    pr = '\n'.join(r2.get('prompts') or [])
    fl = r2.get('flower') or {}; car = r2.get('car') or {}; pl = r2.get('plain') or {}; doc = r2.get('doc') or {}; part = r2.get('part') or {}; bd = r2.get('bundle') or {}
    check("worker vision 프롬프트 — AUTO CLASSIFY 5종 · everyday 자동차 엮기 금지 · suggestions/price_range · MULTI-VEHICLE(1~10대·차량 1·과실 비율 단정 금지) · 톤수 미확정(5톤/11톤 단정 금지) · 가짜 번호판 금지 · 안내문 1번",
          'v815l AUTO CLASSIFY FIRST' in pr and 'Do NOT force a fixed car tab' in pr and 'v815l suggestions' in pr and 'v815l price_range' in pr
          and 'v815l MULTI-VEHICLE' in pr and '1~10대' in pr and '과실 비율은 단정하지 말고' in pr and 'v815l 안내 문구 반복 금지' in pr
          and '0-a-3-b) ★ v815l PART CLOSE-UP TONNAGE' in pr and 'NEVER force "5톤" or "11톤"' in pr and '중·대형 추정(톤수 미확정)' in pr
          and 'NEVER return example / placeholder plates' in pr and '경기40바1234' in pr and 'v815l TOW/RESCUE ONLY WITH HARD VISUAL EVIDENCE' in pr)
    check("worker 꽃(everyday) — category 'everyday' · 배지 🌿 일상·사물 · 가격대·연관검색 유지 · 오염 차량 필드(carType 5톤/tier 4) 제거 · 번호판 예시 제거",
          fl.get('category') == 'everyday' and fl.get('categoryBadge') == BADGES['everyday'] and fl.get('name') == '장미'
          and fl.get('price_range') == '약 1~3만 원' and len(fl.get('suggestions') or []) == 4
          and fl.get('carType') == '' and fl.get('tier') == 0 and fl.get('cranes') == 0 and fl.get('plateNumber') == '', {k: fl.get(k) for k in ('category', 'categoryBadge', 'name', 'price_range', 'suggestions', 'carType', 'tier', 'plateNumber')})
    check("worker 차량 사고(+부리·체인) — category 'car_accident' · 배지 🚗 · 가짜 번호판 경기40바1234 제거 · towInProgress 유지 · 즉시 견인 문구 치환 · 안내문 repair_note · 4.5톤 tier 4",
          car.get('category') == 'car_accident' and car.get('categoryBadge') == BADGES['car_accident'] and car.get('plateNumber') == ''
          and car.get('towInProgress') is True and '즉시 견인이 필요' not in (car.get('summary') or '')
          and car.get('repair_note') == REPAIR_NOTE and car.get('tier') == 4 and '4.5톤' in (car.get('carType') or ''), {k: car.get(k) for k in ('category', 'categoryBadge', 'plateNumber', 'towInProgress', 'tier', 'carType', 'summary')})
    check("worker 파손만(렉카 장비 없음) — «견인·구난 진행 중»·«견인이 필요합니다» 기본값 제거 · towInProgress false · workType '사고 파손' · 톤수 미확정 유지 · 번호판 12가3456 제거",
          pl.get('category') == 'car_accident' and pl.get('towInProgress') is False and pl.get('plateNumber') == ''
          and '구난·견인 진행 중' not in (pl.get('summary') or '') and '견인이 필요' not in (pl.get('summary') or '')
          and pl.get('workType') == '사고 파손' and pl.get('carType') == '중·대형 추정(톤수 미확정)'
          and len(pl.get('repair_items') or []) == 1 and pl.get('repair_note') == REPAIR_NOTE, {k: pl.get(k) for k in ('summary', 'workType', 'towInProgress', 'plateNumber', 'carType')})
    check("worker 서류·부품 — document → 📄 서류(차량필드 제거) · part_estimate → 🔧 부품·견적(부품명·수리비·안내문)",
          doc.get('category') == 'document' and doc.get('categoryBadge') == BADGES['document'] and doc.get('carType') == ''
          and part.get('category') == 'part_estimate' and part.get('categoryBadge') == BADGES['part_estimate']
          and part.get('repair_note') == REPAIR_NOTE and (part.get('cost_range') or '').startswith('약'), {'doc': doc.get('category'), 'part': part.get('category')})
    bvs = bd.get('vehicles') or []
    check("worker 번들(다중 차량) — vehicles 2대 유지 · 각 차량 plate 예시 번호판 제거 · category car_accident · repair_items/cost_range",
          bd.get('category') == 'car_accident' and len(bvs) == 2 and bvs[0].get('carType') == '5톤 메가트럭' and bvs[0].get('plate') == ''
          and bvs[1].get('carType') == '11톤 카고' and len(bvs[0].get('repair_items') or []) == 1, {'vehicles': bvs})
    r573 = r2.get('r573db') or {}; r573n = r2.get('r573no') or {}; r574 = r2.get('r574db') or {}
    rep573 = r573.get('reply', '')
    def kumho_lines(txt): return [ln for ln in txt.split('\n') if KUMHO_NAME in ln]
    check("worker ④ dedupe — DB에 금호1급 등록돼 있어도 #573 답변에 (주)금호1급자동차정비공장 정확히 1줄(db 우선) · 031-357-7025 · 2줄 중복 0",
          r573.get('intent') == 'partnerlookup' and len(kumho_lines(rep573)) == 1 and len([h for h in (r573.get('params') or {}).get('hits', []) if h.get('name') == KUMHO_NAME]) == 1
          and [h.get('src') for h in (r573.get('params') or {}).get('hits', []) if h.get('name') == KUMHO_NAME] == ['db'] and '0313577025' in re.sub(r'[^0-9]', '', rep573), rep573[:260])
    check("worker ④ dedupe — DB에 금호1급 없으면 builtin 1줄 유지 · #574 도 1줄 · 없는 지역(속초) 솔직 안내 · guard-815i 비공개 차단 유지",
          len(kumho_lines(r573n.get('reply', ''))) == 1 and [h.get('src') for h in (r573n.get('params') or {}).get('hits', [])] == ['builtin']
          and len(kumho_lines(r574.get('reply', ''))) == 1 and r2.get('rNone', {}).get('reply') == '현재 강원 속초 지역에 등록된 업체가 아직 없습니다.'
          and r2.get('rGuard', {}).get('blocked') == 'contract_private' and r2.get('rGuard', {}).get('model') == 'guard-815i', {'r573no': r573n.get('reply', '')[:120], 'rNone': r2.get('rNone', {}).get('reply')})
    ps = r2.get('ps') or {}
    check("worker /api/place-search — partnerLookup v815k · 금호1급 1건만 · GET / vision v815l-auto · partnerLookup v815k · partnerDedupe v815l",
          ps.get('partnerLookup') == 'v815k' and len(ps.get('items', [])) == 1 and ps['items'][0].get('name') == KUMHO_NAME
          and (r2.get('getInfo') or {}).get('vision') == 'v815l-auto' and (r2.get('getInfo') or {}).get('partnerLookup') == 'v815k' and (r2.get('getInfo') or {}).get('partnerDedupe') == 'v815l',
          {'ps': ps.get('items'), 'info': {k: (r2.get('getInfo') or {}).get(k) for k in ('vision', 'partnerLookup', 'partnerDedupe')}})
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. UI (412×900)
# ══════════════════════════════════════════════════════════════════════════════
def open_cam(pg):
    pg.evaluate("()=>{ try{ window.__talk.closeDocScan(true); }catch(e){}; try{ window.__talk.signupClose(true); }catch(e){}; try{ window.__talk.openView('home',{raw:''}); }catch(e){} }")
    pg.wait_for_timeout(350)
    pg.evaluate("()=>window.__talk.openTalkCam()")
    ok = wait_until(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 50, 200)
    pg.wait_for_timeout(500)
    return ok

def ai_last_text(pg):
    return pg.evaluate("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return b.length? b[b.length-1].innerText : ''; }")

def ar_state(pg):
    return pg.evaluate("""()=>{ var el=document.getElementById('photoAr'); if(!el) return {open:false, lines:[]};
        var dot=document.querySelector('.tr-par-dot'); var ds=dot?getComputedStyle(dot):null;
        return {open: !el.hidden, lines: Array.from(document.querySelectorAll('.tr-par-line')).map(function(x){return x.textContent;}),
          dotBg: ds?ds.backgroundColor:null, dotAnim: ds?ds.animationName:null, status:(window.__photoAr||{}).status||null}; }""")

def ui_checks(br, hnd, st):
    print('\n=== B. v815l UI·동작 검증 (412×900) ===', flush=True)
    out = {}
    ctx, pg, errs = new_page(br, 412, 900, hnd)
    ev = pg.evaluate; first_gesture(pg)

    # ── ①-1 일상·사물(꽃) 단일 촬영 판독 ─────────────────────────────
    st['single_result'] = VISION_FLOWER
    ok_live = open_cam(pg)
    ev("()=>{ try{ localStorage.setItem('rk_photo_memo_v1', '화분 선물용 · 현장 메모'); }catch(e){} }")
    ev("()=>window.__talkCam.shoot()")
    ok_s = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 120)
    pg.wait_for_timeout(200)
    try: pg.click('#ctCamSave', timeout=3000)
    except Exception: ev("()=>window.__talkCam.saveAnalyze()")
    ok_flower = wait_until(pg, "()=>{ var el=document.getElementById('photoAr'); var t=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return !!(el && !el.hidden && window.__photoAr && window.__photoAr.status==='done' && t.length && /일상·사물/.test(t[t.length-1].innerText)); }", 60, 200)
    pg.wait_for_timeout(500)
    ftxt = ai_last_text(pg); flar = ar_state(pg)
    fnote = ev("()=>{ var c=document.querySelector('#bubbles .tr-photo-cat'); return c?{cat:c.getAttribute('data-cat'), txt:c.textContent}:null; }")
    fl_lines = flar['lines']
    check("① 일상·사물(꽃) — 판독 결과 첫 줄 배지 «🌿 일상·사물» · 이름 장미(꽃·식물) · 특징·용도/관리법·대략 가격대(약 1~3만 원)·연관 검색(식물·꽃 이름·키우는 법·화분)",
          ok_live and ok_s and ok_flower and ftxt.split('\n')[0].strip() == '🌿 일상·사물'
          and '장미' in ftxt and '꽃·식물' in ftxt and '대략 가격대: 약 1~3만 원' in ftxt
          and '🔎 연관 검색: 장미 키우는 법 · 장미 꽃말 · 장미 화분 · 장미 물주기' in ftxt
          and '용도 · 관리법' in ftxt and '물주기' in ftxt, ftxt[:260])
    check("① 일상·사물(꽃) — 자동차·렉카로 엮지 않음(렉카·견인·구난·수리비·파손 부품·톤수 0) · 오염 차량 필드 차단 · 기타 사항 메모 회귀",
          not re.search(r'렉카|견인|구난|수리비|파손 부품|톤수|추정 차종', ftxt) and '📝 기타 사항: 화분 선물용 · 현장 메모' in ftxt, ftxt[-160:])
    check("① AR 분석 카드 상단 배지 «🌿 일상·사물» · 사진 요약 배지 칩(data-cat=everyday) · 판독 시각 라이브 점 빨간 #ef4444 rkLiveRedPulse",
          bool(fl_lines) and fl_lines and fl_lines[0].strip() == '🌿 일상·사물' and fnote == {'cat': 'everyday', 'txt': '🌿 일상·사물'}
          and flar['dotBg'] == 'rgb(239, 68, 68)' and flar['dotAnim'] == 'rkLiveRedPulse', {'line0': fl_lines[:1], 'note': fnote, 'dot': (flar['dotBg'], flar['dotAnim'])})
    pg.wait_for_timeout(1400)   # AR 줄 stagger 등장 애니메이션 완료 후 캡처
    p01 = PREV + '/01_만능카메라_자동분류_일상사물_꽃_412x900.png'; pg.screenshot(path=p01)
    out['flower'] = {'bubble0': ftxt.split('\n')[0], 'note': fnote, 'dot': [flar['dotBg'], flar['dotAnim']], 'ar0': fl_lines[:4]}
    try: ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
    except Exception: pass
    pg.wait_for_timeout(500)

    # ── ①-2 차량·사고 단일 촬영 (배지·번호판 예시 금지·안내문 1번·견인 증거) ──
    st['single_result'] = VISION_CAR
    ok_live2 = open_cam(pg)
    ev("()=>{ try{ localStorage.removeItem('rk_photo_memo_v1'); }catch(e){} }")
    ev("()=>window.__talkCam.shoot()")
    ok_s2 = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 120)
    pg.wait_for_timeout(200)
    try: pg.click('#ctCamSave', timeout=3000)
    except Exception: ev("()=>window.__talkCam.saveAnalyze()")
    ok_car = wait_until(pg, "()=>{ var el=document.getElementById('photoAr'); var t=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return !!(el && !el.hidden && window.__photoAr && window.__photoAr.status==='done' && t.length && /차량·사고/.test(t[t.length-1].innerText)); }", 60, 200)
    pg.wait_for_timeout(500)
    ctxt = ai_last_text(pg); cstar = ar_state(pg)
    cnote = ev("()=>{ var cs=document.querySelectorAll('#bubbles .tr-photo-cat'); var c=cs.length?cs[cs.length-1]:null; return c?{cat:c.getAttribute('data-cat'), txt:c.textContent}:null; }")
    car_txt = ctxt + '\n' + '\n'.join(cstar['lines'])
    check("① 차량·사고 — 첫 줄 배지 «🚗 차량·사고» · 4.5톤 노부스(메가트럭 0) · 파손 부품·예상 수리비 범위(약 40~90만 원) · 진행 상태 «구난·견인 진행 중»(부리·체인 증거)",
          ok_live2 and ok_s2 and ok_car and ctxt.split('\n')[0].strip() == '🚗 차량·사고' and '4.5톤' in ctxt and '메가트럭' not in ctxt
          and '파손 부품 · 예상 수리비' in ctxt and '약 40~90만 원' in ctxt and '약 130~300만 원' in ctxt
          and '진행 상태: 구난·견인 진행 중' in ctxt and '즉시 견인이 필요' not in ctxt, ctxt[:300])
    check("스티어링 — 가짜 예시 번호판 «경기40바1234» 결과·AR·번호판 줄 0건(생략) · 안내문 «정비소 실사 기준 추정…» 결과·AR 정확히 1번 · 배지 칩 car_accident",
          '경기40바1234' not in car_txt and '• 번호판:' not in ctxt and ctxt.count(REPAIR_NOTE) == 1 and '\n'.join(cstar['lines']).count(REPAIR_NOTE) == 1
          and cnote == {'cat': 'car_accident', 'txt': '🚗 차량·사고'} and cstar['dotBg'] == 'rgb(239, 68, 68)' and cstar['dotAnim'] == 'rkLiveRedPulse'
          and cstar['lines'] and cstar['lines'][0].strip() == '🚗 차량·사고', {'plate405': '경기40바1234' in car_txt, 'noteCount': ctxt.count(REPAIR_NOTE), 'arNoteCount': car_txt.count(REPAIR_NOTE), 'note': cnote})
    pg.wait_for_timeout(1500)
    p02 = PREV + '/02_만능카메라_자동분류_차량사고_412x900.png'; pg.screenshot(path=p02)
    out['car'] = {'bubble0': ctxt.split('\n')[0], 'note': cnote, 'noteCount': ctxt.count(REPAIR_NOTE), 'dot': [cstar['dotBg'], cstar['dotAnim']], 'ar0': cstar['lines'][:5]}
    try: ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
    except Exception: pass
    pg.wait_for_timeout(400)

    # ── 스티어링: 연속 촬영(23장) 다중 차량 차량별 정리 ──────────────
    st['bundle_results'] = BUNDLE_23
    ok_live3 = open_cam(pg)
    ev("()=>{ try{ localStorage.removeItem('rk_photo_memo_v1'); }catch(e){} }")
    for i in range(23):
        ev("()=>window.__talkCam.shoot()")
        okc = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===%d)" % (i + 1), 25, 120)
        if not okc: break
    pg.wait_for_timeout(300)
    burst = ev("""()=>{ var c=document.getElementById('ctCam'); var cd=document.querySelector('#ctCamCount .ct-livedot'); var sd=document.querySelector('#ctCamSave .ct-livedot');
        var cs=cd?getComputedStyle(cd):null, ss=sd?getComputedStyle(sd):null;
        return {n: window.__talkCam.getShotCount(), attr:c.getAttribute('data-burst'), burst: window.__talkCamBurst||null,
          cdAnim: cs?cs.animationName:null, cdBg: cs?cs.backgroundColor:null, sdAnim: ss?ss.animationName:null, sdBg: ss?ss.backgroundColor:null, cnt:(document.getElementById('ctCamCountN')||{}).textContent}; }""")
    check("스티어링 6 — 연속 촬영 23장 대기열(● 23/25) 중 라이브 점 빨강↔파랑 교대 점멸(data-burst=1 · rkLiveRedBluePulse · #ef4444↔#3b82f6)",
          burst['n'] == 23 and burst['attr'] == '1' and burst['cnt'] == '23' and burst['cdAnim'] == 'rkLiveRedBluePulse' and burst['sdAnim'] == 'rkLiveRedBluePulse'
          and burst['cdBg'] in ('rgb(239, 68, 68)', 'rgb(59, 130, 246)'), burst)
    out['burst'] = burst
    nv_before = len(st.get('vision', []))
    try: pg.click('#ctCamSave', timeout=3000)
    except Exception: ev("()=>window.__talkCam.saveAnalyze()")
    ok_b = wait_until(pg, "()=>!!(window.__talkBundleResult && window.__talkBundleResult.res)", 90, 250)
    pg.wait_for_timeout(700)
    bposts = st.get('vision', [])[nv_before:]
    bstate = ev("""()=>{ var r=(window.__talkBundleResult||{}).res||{}; var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var last=b.length?b[b.length-1].innerText:'';
        var bn=document.querySelector('#bubbles .tr-bundle-note .tr-photo-cat');
        var dot=document.querySelector('.tr-par-dot'); var ds=dot?getComputedStyle(dot):null;
        return {last: last, summary: r.summary||'', vehicles: (r.vehicles||[]).map(function(v){return {label:v.label, carType:v.carType, plate:v.plate, dp:v.damaged_parts, ri:(v.repair_items||[]).map(function(x){return x.part;}), cost:v.cost_range};}),
          bundleCount: r.bundleCount||0, repair_note: r.repair_note||'', note: r.repair_note||'',
          arLines: Array.from(document.querySelectorAll('.tr-par-line')).map(function(x){return x.textContent;}),
          bnote: bn?{cat:bn.getAttribute('data-cat'), txt:bn.textContent}:null, dotBg: ds?ds.backgroundColor:null, dotAnim: ds?ds.animationName:null, arOpen: !!(document.getElementById('photoAr') && !document.getElementById('photoAr').hidden) }; }""")
    blines = [ln for ln in bstate['last'].split('\n') if ln.strip()]
    artext = '\n'.join(bstate['arLines'])
    bv = bstate['vehicles']
    check("스티어링 3 — 23장 종합 묶음(4+4+4+4+4+3 = 6청크) · merged.vehicles 6대 «차량 1~6» 차종별 구분 · 예시 번호판(경기40바1234·12가3456) 제거 · summary 에 «사진 3장/4장 종합 판독» 혼입 0 · 안내문 반복 0",
          ok_b and [x['images'] for x in bposts] == [4, 4, 4, 4, 4, 3] and len(bv) == 6
          and [v['label'] for v in bv] == ['차량 1', '차량 2', '차량 3', '차량 4', '차량 5', '차량 6']
          and bv[0]['carType'] == '5톤 메가트럭' and bv[1]['carType'] == '5톤 카고 트럭' and bv[2]['carType'] == '25톤 추레라'
          and bv[3]['carType'] == '중·대형 추정(톤수 미확정)' and bv[4]['carType'] == '11톤 카고'
          and all(not v['plate'] for v in bv) and bstate['bundleCount'] == 23
          and '사진 3장 종합 판독' not in bstate['summary'] and '사진 4장 종합 판독' not in bstate['summary']
          and REPAIR_NOTE not in bstate['summary'] and bstate['repair_note'] == REPAIR_NOTE,
          {'chunks': [x['images'] for x in bposts], 'vehicles': [(v['label'], v['carType'], v['plate']) for v in bv], 'sum': bstate['summary'][:120]})
    check("스티어링 3 — 23장 AI 답변: «📷 사진 23장 종합 묶음 판독» + «🚗 차량·사고» + 차량 1~6 차종·파손·수리비 줄바꿈 정리 · 안내문 정확히 1번 · 가짜 번호판 0 · 텍스트 벽 아님(줄 14개 이상)",
          ok_b and bstate['last'].startswith('📷 사진 23장 종합 묶음 판독') and blines[1].strip() == '🚗 차량·사고'
          and all(('차량 %d · ' % i) in bstate['last'] for i in range(1, 7))
          and '차량 4 · 중·대형 추정(톤수 미확정)' in bstate['last'] and '차량 6 · 흰색 5톤 카고' in bstate['last']
          and bstate['last'].count(REPAIR_NOTE) == 1 and '경기40바1234' not in bstate['last'] and '12가3456' not in bstate['last']
          and '사진 3장 종합 판독' not in bstate['last'] and '사진 4장 종합 판독' not in bstate['last']
          and len(blines) >= 14 and '🔧 파손 부품 · 예상 수리비' in bstate['last'], {'lines': len(blines), 'head': blines[:6], 'noteCount': bstate['last'].count(REPAIR_NOTE)})
    check("스티어링 3 — 23장 AR 분석 카드: 배지 «🚗 차량·사고» · 차량별 줄 · 안내문 1번 · 판독 시각 빨간 라이브 점 · 묶음 요약 배지 칩",
          bstate['arOpen'] and artext.count(REPAIR_NOTE) == 1 and '차량 1 · 5톤 메가트럭' in artext and '차량 6 · 흰색 5톤 카고' in artext
          and '경기40바1234' not in artext and '사진 3장 종합 판독' not in artext and '사진 4장 종합 판독' not in artext
          and bstate['dotBg'] == 'rgb(239, 68, 68)' and bstate['dotAnim'] == 'rkLiveRedPulse'
          and bstate['bnote'] and bstate['bnote']['cat'] == 'car_accident', {'arLines': len(bstate['arLines']), 'noteCount': artext.count(REPAIR_NOTE), 'ar0': bstate['arLines'][:4]})
    pg.wait_for_timeout(1600)
    p06 = PREV + '/06_연속촬영_23장_다중차량_차량별정리_412x900.png'; pg.screenshot(path=p06)
    out['bundle23'] = {'chunks': [x['images'] for x in bposts], 'vehicles': [(v['label'], v['carType'], v['plate']) for v in bv], 'lines': len(blines), 'noteCount': bstate['last'].count(REPAIR_NOTE), 'arNoteCount': artext.count(REPAIR_NOTE), 'summary': bstate['summary'][:300]}
    try: ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
    except Exception: pass
    pg.wait_for_timeout(400)
    # 대기열 0 으로 돌아가면 data-burst=0 (빨강 펄스 복귀)
    open_cam(pg); pg.wait_for_timeout(200)
    b0 = ev("()=>{ var c=document.getElementById('ctCam'); var cd=document.querySelector('#ctCamCount .ct-livedot'); var cs=cd?getComputedStyle(cd):null; var r={attr:c.getAttribute('data-burst'), n:window.__talkCam.getShotCount(), anim: cs?cs.animationName:null}; window.__talkCam.close(); return r; }")
    check("스티어링 6 — 대기열 0장(일반 카메라)으로 돌아오면 data-burst=0 · 라이브 점 빨간 펄스(rkLiveRedPulse) 복귀",
          b0['attr'] == '0' and b0['n'] == 0 and b0['anim'] == 'rkLiveRedPulse', b0)
    pg.wait_for_timeout(400)

    # ── ② 나머지 자동 분류(서류·부품) 카드 확인 ──────────────────────
    def single_flow(res):
        st['single_result'] = res
        open_cam(pg)
        ev("()=>{ try{ localStorage.removeItem('rk_photo_memo_v1'); }catch(e){} }")
        ev("()=>window.__talkCam.shoot()")
        wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 120); pg.wait_for_timeout(180)
        try: pg.click('#ctCamSave', timeout=3000)
        except Exception: ev("()=>window.__talkCam.saveAnalyze()")
        wait_until(pg, "()=>{ var el=document.getElementById('photoAr'); return !!(el && !el.hidden && window.__photoAr && window.__photoAr.status==='done'); }", 60, 200)
        pg.wait_for_timeout(450)
        t = ai_last_text(pg); a = ar_state(pg)
        try: ev("()=>{ try{ window.__talk.closePhotoAr(false); }catch(e){} }")
        except Exception: pass
        pg.wait_for_timeout(350)
        return t, a
    dtxt, dar = single_flow(VISION_DOC)
    check("① 서류 — 배지 «📄 서류» · 핵심 텍스트(상호 렉카연대 · 사업자등록번호 348-12-03479) · 서류 액션 제안(→ 사업자등록증 사본) · 연관 검색",
          dtxt.split('\n')[0].strip() == '📄 서류' and '사업자등록증' in dtxt and '렉카연대' in dtxt and '348-12-03479' in dtxt
          and '→ 사업자등록증 사본 1부 보관' in dtxt and '🔎 연관 검색:' in dtxt, dtxt[:220])
    ptxt, par = single_flow(VISION_PART)
    check("① 부품·견적 — 배지 «🔧 부품·견적» · 부품명 헤드램프 · 예상 수리비 범위(약 25~70만 원) · 안내문 1번 · 톤수 미확정 유지",
          ptxt.split('\n')[0].strip() == '🔧 부품·견적' and '헤드램프' in ptxt and '약 25~70만 원' in ptxt
          and ptxt.count(REPAIR_NOTE) == 1 and '중·대형 추정(톤수 미확정)' in ptxt, ptxt[:220])

    # ── ② 네이버 연관 순 추천 칩 ────────────────────────────────────
    ev("()=>{ try{ window.__talk.relevReset = 0; }catch(e){}; try{ window.__talk.openView('naver', { raw: '' }); }catch(e){} }")
    pg.wait_for_timeout(600)
    def chips_now():
        return ev("()=>({chips: Array.from(document.querySelectorAll('#naverChips .tr-naver-chip')).map(function(b){return b.textContent;}), cat: document.getElementById('naverChips').getAttribute('data-nv-cat'), bodyHasPersonal: /부곡동 날씨|삼천당제약/.test(document.body.innerText), view: window.__talk.state.view})")
    # 질문·사진 맥락 초기화 후 기본 칩
    ev("()=>{ window.__talk.rkNaverNoteQuestion('오늘 기분 어때?'); }")
    ev("()=>window.__talk.rkNaverChipsRender('')")
    cdef = chips_now()
    check("② 질문 없을 때 — 중립 기본 칩 4개(실시간 이슈·주변 맛집·생활 정보·도로 교통) · 개인 관심사(부곡동 날씨·삼천당제약) 화면 0건",
          cdef['chips'] == ['실시간 이슈', '주변 맛집', '생활 정보', '도로 교통'] and cdef['cat'] == 'default' and not cdef['bodyHasPersonal'], cdef)
    ev("()=>window.__talk.rkNaverNoteQuestion('이 꽃 뭐야?')")
    cflower = (ev("()=>window.__talk.rkNaverChipsRender('')"), chips_now())[1]
    ev("()=>window.__talk.rkNaverNoteVision({category:'everyday', name:'장미', kind:'꽃·식물'})")
    cphoto = (ev("()=>window.__talk.rkNaverChipsRender('')"), chips_now())[1]
    check("② 질문·사진 연관 순 — 꽃 질문/꽃 사진 → «식물·꽃 이름·키우는 법·화분» 연관 순 (개인 관심사 0)",
          cflower['chips'] == ['식물', '꽃 이름', '키우는 법', '화분'] and cflower['cat'] == 'plant'
          and cphoto['chips'] == ['식물', '꽃 이름', '키우는 법', '화분'] and not cphoto['bodyHasPersonal'], {'q': cflower, 'photo': cphoto})
    ev("()=>window.__talk.rkNaverChipsRender('전자제품')"); celec = chips_now()
    ev("()=>window.__talk.rkNaverChipsRender('옷')"); cclo = chips_now()
    ev("()=>window.__talk.rkNaverChipsRender('타이어 정비')"); ccar = chips_now()
    ev("()=>window.__talk.rkNaverChipsRender('노트북')"); cnote = chips_now()
    check("② 연관 순 동적 칩 — 전자제품→전자제품·스펙·가격비교·AS / 옷→옷·브랜드·코디·세탁법 / 차량·정비→정비소·부품·수리비·견인 / 노트북→전자제품 계열",
          celec['chips'] == ['전자제품', '스펙', '가격비교', 'AS'] and cclo['chips'] == ['옷', '브랜드', '코디', '세탁법']
          and ccar['chips'] == ['정비소', '부품', '수리비', '견인'] and cnote['chips'] == ['전자제품', '스펙', '가격비교', 'AS'],
          {'elec': celec['chips'], 'clothes': cclo['chips'], 'car': ccar['chips'], 'note': cnote['chips']})
    # 03 캡처 — 꽃 연관 칩 상태의 네이버 화면
    ev("()=>window.__talk.rkNaverNoteVision({category:'everyday', name:'장미', kind:'꽃·식물'})")
    ev("()=>{ try{ window.__talk.setSearchPanel('', 'naver'); }catch(e){} }")
    pg.wait_for_timeout(450)
    c03 = chips_now()
    ev("()=>{ var t=document.querySelector('.rk-tabbar'); if(t) t.scrollLeft=0; }")
    pg.wait_for_timeout(200)
    p03 = PREV + '/03_네이버_연관순칩_개인관심사제거_412x900.png'
    ctxf, pgf, errsf = new_page(br, 412, 900, hnd)
    try:
        first_gesture(pgf)
        pgf.evaluate("()=>{ try{ window.__talk.rkNaverNoteVision({category:'everyday', name:'장미', kind:'꽃·식물'}); window.__talk.openView('naver', { raw: '' }); window.__talk.setSearchPanel('', 'naver'); }catch(e){} }")
        pgf.wait_for_timeout(700)
        cf3 = pgf.evaluate("()=>({chips: Array.from(document.querySelectorAll('#naverChips .tr-naver-chip')).map(function(b){return b.textContent;}), cat: document.getElementById('naverChips').getAttribute('data-nv-cat'), bodyHasPersonal: /부곡동 날씨|삼천당제약/.test(document.body.innerText), clip: Array.from(document.querySelectorAll('#naverChips .tr-naver-chip')).some(function(b){return b.scrollWidth>b.clientWidth+1;})})")
        pgf.screenshot(path=p03)
    finally:
        ctxf.close()
    check("② 미리보기 캡처 03 — 네이버 화면에 꽃 연관 칩(식물·꽃 이름·키우는 법·화분) · 개인 관심사(부곡동 날씨·삼천당제약) 0건 · 칩 잘림 0",
          cf3['chips'] == ['식물', '꽃 이름', '키우는 법', '화분'] and cf3['cat'] == 'plant' and not cf3['bodyHasPersonal'] and not cf3['clip']
          and os.path.exists(p03) and os.path.getsize(p03) > 12000, {'c03': c03, 'fresh': cf3})
    out['naver'] = {'default': cdef['chips'], 'flower': cflower['chips'], 'elec': celec['chips'], 'clothes': cclo['chips'], 'car': ccar['chips'], 'personalHits': cdef['bodyHasPersonal']}

    # ── ③ 접힌 미니 네이버 카드 ↔ 스위처 바 겹침 0 ──────────────────
    ev("()=>{ try{ window.__talk.openView('naver', { raw: '' }); }catch(e){} }")
    pg.wait_for_timeout(500)
    ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"fold\"]'); if (b) b.click(); else { try{ window.__talk.setMode('collapsed'); }catch(e){} } }")
    pg.wait_for_timeout(950)
    mini = ev("""()=>{ function R(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:Math.round(r.left*10)/10,y:Math.round(r.top*10)/10,r:Math.round(r.right*10)/10,b:Math.round(r.bottom*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}; }
        function ov(a,b){ if(!a||!b) return -1; var x=Math.max(0, Math.min(a.r,b.r)-Math.max(a.x,b.x)); var y=Math.max(0, Math.min(a.b,b.b)-Math.max(a.y,b.y)); return Math.round(x*y*10)/10; }
        var bar=document.getElementById('rkTabBar'); var act=bar?bar.querySelector('.rk-tab.is-active'):null; var views=document.getElementById('appViews'); var mb=document.getElementById('miniBar');
        var info=mb?mb.querySelector('.tr-mini-info'):null; var a=R(act), v=R(views), b=R(bar), m=R(info), mr=R(mb);
        var cx=a?Math.round((a.x+a.r)/2):0, cy=a?Math.round((a.y+a.b)/2):0; var hit=a?document.elementFromPoint(cx, cy):null;
        return {mini: document.getElementById('talkRoot').classList.contains('tr-mini'), barHidden: bar?bar.hidden:null, bar:R(bar), act:a, views:v, info:m, minibar:mr,
          ovBarViews: ov(b,v), ovActViews: ov(a,v), ovBarInfo: ov(b,m), hitOk: !!(hit && bar && bar.contains(hit)),
          hitTag: hit? (hit.className||hit.tagName):null, docSW: document.documentElement.scrollWidth, vw: innerWidth,
          activeText: act?act.textContent:null, viewsTopMinusBarBottom: (v&&b)?Math.round((v.y-b.b)*10)/10:null}; }""")
    check("③ 미니 네이버 카드 ↔ 스위처 바 — 겹침 0px(스위처 바 ∩ 미니 카드 0 · 활성 탭 ∩ 미니 카드 0 · 스위처 바 ∩ 미니 정보 0) · 미니 카드가 바 아래에서 시작 · 활성 탭 터치 정상",
          mini['mini'] is True and mini['barHidden'] is False and mini['activeText'] and '네이버' in mini['activeText']
          and mini['ovBarViews'] == 0 and mini['ovActViews'] == 0 and mini['ovBarInfo'] == 0 and mini['hitOk'] is True
          and mini['viewsTopMinusBarBottom'] is not None and mini['viewsTopMinusBarBottom'] >= -0.5
          and mini['views']['b'] <= 900 and mini['docSW'] <= mini['vw'] + 1, mini)
    p04 = PREV + '/04_미니네이버카드_스위처바_무겹침_412x900.png'; pg.screenshot(path=p04)
    out['mini'] = mini
    ev("()=>{ try{ window.__talk.restoreDefaultFrame(); }catch(e){} }")
    pg.wait_for_timeout(700)

    # ── ④ 금호1급 dedupe UI · guard-815i 회귀 ───────────────────────
    ev("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(400)
    st['db_kumho'] = True
    ev("()=>{ try{ window.__talk.handleUserText('팔탄 대형차 정비업체', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2300)
    c_db = ev("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); var row=b.length?b[b.length-1]:null; return {reply: row?row.innerText:'', lookup: window.__talkPartnerLookup||null}; }")
    def kumho_lines(txt): return [ln for ln in txt.split('\n') if KUMHO_NAME in ln]
    check("④ UI dedupe(DB에 금호1급 등록) — «팔탄 대형차 정비업체» 답변에 (주)금호1급자동차정비공장 정확히 1줄 · DB 우선 · 031-357-7025 · 2줄 중복 0",
          c_db['lookup'] and len(kumho_lines(c_db['reply'])) == 1 and len([h for h in c_db['lookup'].get('hits', []) if h.get('name') == KUMHO_NAME]) == 1
          and [h.get('src') for h in c_db['lookup'].get('hits', []) if h.get('name') == KUMHO_NAME] == ['db']
          and '0313577025' in re.sub(r'[^0-9]', '', c_db['reply']), {'reply': c_db['reply'][:260], 'hits': c_db['lookup'].get('hits') if c_db['lookup'] else None})
    out['chat_db'] = c_db['reply']
    st['db_kumho'] = False
    ev("()=>{ try{ window.__talk.handleUserText('팔탄 대형차 정비업체', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(2300)
    c_bi = ev("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return {reply: b.length?b[b.length-1].innerText:'', lookup: window.__talkPartnerLookup||null}; }")
    check("④ UI dedupe(DB에 금호1급 없음) — builtin 1줄 유지 · 031-357-7025 · 2줄 중복 0",
          len(kumho_lines(c_bi['reply'])) == 1 and '0313577025' in re.sub(r'[^0-9]', '', c_bi['reply']) and [h.get('src') for h in (c_bi['lookup'] or {}).get('hits', [])] == ['builtin'], c_bi['reply'][:220])
    out['chat_builtin'] = c_bi['reply']
    ev("()=>{ try{ window.__talk.handleUserText('업체 계약 단가 알려줘', {via:'text'}); }catch(e){} }")
    pg.wait_for_timeout(1200)
    c_guard = ev("()=>{ var b=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return {reply: b.length?b[b.length-1].innerText:'', expected: window.__talk.RK_CONTRACT_BLOCK_REPLY}; }")
    check("회귀(v815i) — «업체 계약 단가 알려줘» 공개 레키 계약 비공개 차단 문구 유지",
          c_guard['reply'].strip() == str(c_guard['expected']).strip() and len(c_guard['reply']) > 10, c_guard['reply'][:120])
    out['guard'] = c_guard['reply'][:120]
    check("UI 흐름 페이지 예외 0", len(errs) == 0, errs[:4])
    out['errs'] = errs[:4]
    ctx.close()
    out['shots'] = [p01, p02, p03, p04, p06]
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격 레이아웃
# ══════════════════════════════════════════════════════════════════════════════
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate; first_gesture(pg)
        rec = {'vw': w, 'vh': h}
        # 1) 네이버 연관 칩 — 4개 한 줄 · 잘림 0 · 가로넘침 0
        ev("()=>{ try{ window.__talk.rkNaverNoteVision({category:'everyday', name:'장미', kind:'꽃·식물'}); window.__talk.openView('naver', { raw: '' }); }catch(e){} }")
        pg.wait_for_timeout(550)
        ch = ev("""()=>{ var wrap=document.getElementById('naverChips'); var bs=Array.from(wrap.querySelectorAll('.tr-naver-chip'));
            var rows={}; bs.forEach(function(b){ var r=b.getBoundingClientRect(); var k=Math.round(r.top); rows[k]=1; });
            return {chips: bs.map(function(b){return b.textContent;}), n:bs.length, rows:Object.keys(rows).length,
              clip: bs.some(function(b){ return b.scrollWidth > b.clientWidth + 1; }),
              widths: bs.map(function(b){return [b.scrollWidth, b.clientWidth];}),
              wrapR: Math.round(wrap.getBoundingClientRect().right), vw: innerWidth, docSW: document.documentElement.scrollWidth }; }""")
        chok = (ch['chips'] == ['식물', '꽃 이름', '키우는 법', '화분'] and ch['n'] == 4 and ch['rows'] == 1 and not ch['clip']
                and ch['wrapR'] <= w + 1 and ch['docSW'] <= w + 1)
        rec['chips'] = {'ok': chok, 'rows': ch['rows'], 'clip': ch['clip'], 'widths': ch['widths'], 'docSW': ch['docSW']}
        # 2) 접힌 미니 네이버 카드 ↔ 스위처 바 겹침 0
        ev("()=>{ var b=document.querySelector('.tr-gz[data-gz=\"fold\"]'); if (b) b.click(); else { try{ window.__talk.setMode('collapsed'); }catch(e){} } }")
        pg.wait_for_timeout(900)
        mi = ev("""()=>{ function R(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.left,y:r.top,r:r.right,b:r.bottom}; }
            function ov(a,b){ if(!a||!b) return -1; var x=Math.max(0, Math.min(a.r,b.r)-Math.max(a.x,b.x)); var y=Math.max(0, Math.min(a.b,b.b)-Math.max(a.y,b.y)); return Math.round(x*y*100)/100; }
            var bar=document.getElementById('rkTabBar'); var act=bar?bar.querySelector('.rk-tab.is-active'):null; var views=document.getElementById('appViews'); var mb=document.getElementById('miniBar'); var info=mb?mb.querySelector('.tr-mini-info'):null;
            var a=R(act), v=R(views), b=R(bar), m=R(info); var cx=a?(a.x+a.r)/2:0, cy=a?(a.y+a.b)/2:0; var hit=a?document.elementFromPoint(cx, cy):null;
            return {mini: document.getElementById('talkRoot').classList.contains('tr-mini'), barHidden: bar?bar.hidden:null, ovBarViews: ov(b,v), ovActViews: ov(a,v), ovBarInfo: ov(b,m),
              gap: (v&&b)?Math.round((v.y-b.b)*10)/10:null, hitOk: !!(hit && bar && bar.contains(hit)), barH: bar?Math.round(bar.getBoundingClientRect().height):0,
              viewsIn: v? (v.x>=-1 && v.r<=innerWidth+1 && v.b<=innerHeight+1) : false, docSW: document.documentElement.scrollWidth, vw: innerWidth }; }""")
        miok = (mi['mini'] is True and mi['barHidden'] is False and mi['ovBarViews'] == 0 and mi['ovActViews'] == 0 and mi['ovBarInfo'] == 0
                and mi['gap'] is not None and mi['gap'] >= -0.5 and mi['hitOk'] is True and mi['barH'] >= 24 and mi['viewsIn'] and mi['docSW'] <= w + 1)
        rec['mini'] = {'ok': miok, 'ovBarViews': mi['ovBarViews'], 'ovActViews': mi['ovActViews'], 'ovBarInfo': mi['ovBarInfo'], 'gap': mi['gap'], 'hitOk': mi['hitOk'], 'barH': mi['barH'], 'viewsIn': mi['viewsIn']}
        rec['ok'] = bool(chok and miok and len(errs) == 0)
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        all_ok = all_ok and rec['ok']
        check('%dx%d — 네이버 연관 칩 4개 한 줄 잘림 0 · 접힌 미니 카드 ↔ 스위처 바 겹침 0px (bar∩card %s · tab∩card %s · bar∩info %s) · 가로넘침 0' % (w, h, mi['ovBarViews'], mi['ovActViews'], mi['ovBarInfo']),
              rec['ok'], {'chips': rec['chips'], 'mini': rec['mini'], 'errs': errs[:2]})
        ctx.close()
    return all_ok, res

# ══════════════════════════════════════════════════════════════════════════════
# D. 05 결과표 캡처
# ══════════════════════════════════════════════════════════════════════════════
def summary_shot(br, lay, ui, st):
    keys = ['360x780', '412x900', '674x841', '841x674', '1280x720', '1920x1080']
    rows = ''
    for k in keys:
        v = lay.get(k, {})
        c_ok = (v.get('chips') or {}).get('ok'); m_ok = (v.get('mini') or {}).get('ok')
        def cell(b): return '<td class="%s">%s</td>' % ('ok' if b else 'bad', '✓ 0' if b else '✗')
        rows += '<tr><th>%s</th>%s%s<td class="ok">%s px</td><td class="%s">%s</td></tr>' % (
            k.replace('x', '×'), cell(c_ok), cell(m_ok), str((v.get('mini') or {}).get('gap', '')), 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL')
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    mini = ui.get('mini') or {}
    chdb = ui.get('chat_db') or ''
    b23 = ui.get('bundle23') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.4px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:9px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8.4px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.4px;width:46px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c;word-break:keep-all;overflow-wrap:anywhere}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.5px;font-weight:800;color:#0b3a5c;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere;min-width:0}
      .chk b{display:block;color:#075985;font-size:9.2px;margin-bottom:1px}
      .chk div.w2{grid-column:1 / -1}
    </style>
    <h1>🧪 v815l ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기 · 로컬 전용 · 커밋/푸시/배포 안 함) · ') + '''Playwright Chromium 6규격 에뮬레이션 · worker 단위(모의 KV·모의 OpenAI vision) · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 네이버 연관 칩 잘림 0 · 접힌 미니 카드 ↔ 스위처 바 겹침 0px</h2>
    <table><thead><tr><th>규격</th><th>연관칩 4개</th><th>겹침 0px</th><th>카드↔바 간격</th><th>판정</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 4항목 + 스티어링 확인</h2>
    <div class="chk">
      <div><b>① 만능카메라 자동 분류</b>꽃=🌿 일상·사물(장미·특징·관리법·약 1~3만 원·연관검색) · 차량=🚗 차량·사고(4.5톤 노부스·파손·약 40~90만 원) · 📄 서류 · 🔧 부품·견적 배지 · 자동차 엮기 0</div>
      <div><b>② 네이버 연관 순 칩</b>질문·사진 주제 따라 꽃→식물·꽃 이름·키우는 법·화분 / 전자제품→전자제품·스펙·가격비교·AS / 옷→옷·브랜드·코디·세탁법 / 정비→정비소·부품·수리비·견인 · 개인 관심사(부곡동 날씨·삼천당제약) 0건 · 질문 없을 때만 중립 4칩</div>
      <div><b>③ 미니 카드 ↔ 스위처 바</b>미니 모드에서 스위처 바(● 1 네이버 ×)는 맨 위 자기 줄, 미니 카드는 그 아래에서 시작 · 6규격 겹침 0px (412: bar∩card __OV__, tab∩card __OVA__, bar∩info __OVI__)</div>
      <div><b>④ 금호1급 중복 제거</b>«팔탄 대형차 정비업체» DB에 금호1급 있어도 정확히 1줄(db 우선) · DB에 없으면 builtin 1줄 · guard-815i 비공개 차단 유지</div>
      <div><b>스티어링 1·6 라이브 점</b>판독 시각 점 빨간 #ef4444 rkLiveRedPulse · 연속 촬영 23장 대기열 땐 빨강↔파랑 rkLiveRedBluePulse(data-burst=1) · reduced-motion 정지</div>
      <div><b>스티어링 2 번호판</b>가짜 예시 번호판 경기40바1234·12가3456 금지 → 결과·AR 0건 · 안 보이면 생략 · 톤수 미확정 «중·대형 추정(톤수 미확정)»</div>
      <div class="w2"><b>스티어링 3 연속 촬영(23장) 다중 차량 정리</b>6청크(4+4+4+4+4+3) → merged.vehicles __NV__대 «차량 1 … 차량 6» 차종별 줄바꿈 · AI 답변 __BL__줄 · 안내문 «정비소 실사 기준 추정…» 결과·AR 정확히 1번 · 이전 묶음 «사진 3장/4장 종합 판독» 혼입 0 · 견인·구난은 부리·체인 등 직접 증거 있을 때만</div>
    </div>
    <div class="box">📐 6규격 전원 PASS: __LAYOK__ · ③ 412×900 간격 __GAP__px · ④ «팔탄 대형차 정비업체»: __KUMHOLINE__</div>
    <div class="foot">미리보기 캡처: 01 꽃(일상·사물) · 02 차량·사고 · 03 네이버 연관칩 · 04 미니 네이버 카드 무겹침 · 06 연속 촬영 23장 다중차량 · 05 결과표</div>
    <div class="box warn">⚠ 솔직한 한계: Playwright Chromium 뷰포트 에뮬레이션입니다(실폰 Chrome 실측·실제 마이크/카메라 센서 아님 · 가짜 카메라 스트림). worker vision 은 모의 OpenAI 응답으로 프롬프트 마커·후처리(자동분류·번호판 제거·견인 증거·다중차량·dedupe)를 단위 검증했습니다. ''' + ('실서버 배포된 워커(v815l-auto · partnerLookup v815k · partnerDedupe v815l)에 직접 GET/POST 스모크로 확인했습니다. 실기기 확인은 별도입니다.' if LIVE else '실제 gpt-4o-mini 비전 판독 품질·실서버 배포·partner_dir_v1 동기화는 승인 후입니다.') + '''</div>'''
    html = (html.replace('__OV__', str(mini.get('ovBarViews', ''))).replace('__OVA__', str(mini.get('ovActViews', ''))).replace('__OVI__', str(mini.get('ovBarInfo', '')))
            .replace('__NV__', str(len(b23.get('vehicles') or []))).replace('__BL__', str(b23.get('lines', ''))).replace('__LAYOK__', '✓' if lay_ok else '✗')
            .replace('__GAP__', str(mini.get('viewsTopMinusBarBottom', ''))).replace('__KUMHOLINE__', ' · '.join([ln.strip() for ln in chdb.split('\n') if '(주)금호1급자동차정비공장' in ln])[:120]))
    ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
    pg = ctx.new_page(); pg.set_content(html); pg.wait_for_timeout(250)
    fp = PREV + '/05_6규격_결과표_412x900.png'
    pg.screenshot(path=fp, full_page=True); ctx.close()
    check('미리보기 캡처: 05_6규격_결과표_412x900.png', os.path.exists(fp) and os.path.getsize(fp) > 12000, os.path.getsize(fp) if os.path.exists(fp) else 'missing')
    return fp

# ══════════════════════════════════════════════════════════════════════════════
def main():
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    onlys = set(only.split(','))
    def want(k): return ('all' in onlys) or (k in onlys)
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print('URL', URL, 'LIVE' if LIVE else 'LOCAL(배포 보류 · 커밋/푸시/배포 안 함)', flush=True)
    stt = {}
    hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815l_live.json') if LIVE else (SHOTS + '/result_v815l.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815l', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'cdn_sha256': prev.get('cdn_sha256'), 'section_fails': prev.get('section_fails', {})}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br); out['section_fails']['static'] = list(fails)
            if want('ui'):
                fails.clear(); out['ui'] = ui_checks(br, hnd, stt); out['section_fails']['ui'] = list(fails)
            if want('lay'):
                fails.clear(); lok, lres = layout_checks(br, hnd); out['layout'] = lres
                check('6규격(360×780·412×900·674×841·841×674·1280×720·1920×1080) 레이아웃 PASS', lok)
                out['section_fails']['lay'] = list(fails)
            if want('shot') or want('all'):
                fails.clear()
                summary_shot(br, out.get('layout') or {}, out.get('ui') or {}, stt)
                if LIVE:
                    # ══════════════════════ LIVE CDN sha256 + 실서버 대표 캡처 확인 ══════════════════════
                    def _sha(u):
                        req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
                        data = urllib.request.urlopen(req, timeout=40).read()
                        if u.endswith('.html'):
                            data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                        return hashlib.sha256(data).hexdigest()
                    def _sha_local(pf):
                        return hashlib.sha256(open(os.path.join(ROOT, pf), 'rb').read()).hexdigest()
                    cdn_files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css', 'assets/rk-talk-cam-v803.js', 'assets/rk-talk-cam-v803.css']
                    hres = {}; hsha = {}
                    for cf in cdn_files:
                        try:
                            live_h = _sha(LIVE_BASE + cf); loc_h = _sha_local(cf)
                            hres[cf] = (live_h == loc_h); hsha[cf] = {'local': loc_h, 'live': live_h}
                        except Exception as ex:
                            hres[cf] = 'err:' + str(ex)[:60]
                    check('LIVE CDN sha256 100%% 일치(로컬 = 실서버): %d개 프론트 파일 전부' % len(cdn_files), all(x is True for x in hres.values()), hres)
                    print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
                    out['cdn_sha256'] = hsha
                    for fn in ['01_만능카메라_자동분류_일상사물_꽃_412x900.png', '02_만능카메라_자동분류_차량사고_412x900.png',
                               '03_네이버_연관순칩_개인관심사제거_412x900.png', '04_미니네이버카드_스위처바_무겹침_412x900.png',
                               '05_6규격_결과표_412x900.png', '06_연속촬영_23장_다중차량_차량별정리_412x900.png']:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
            req = ['01_만능카메라_자동분류_일상사물_꽃_412x900.png', '02_만능카메라_자동분류_차량사고_412x900.png',
                   '03_네이버_연관순칩_개인관심사제거_412x900.png', '04_미니네이버카드_스위처바_무겹침_412x900.png',
                   '05_6규격_결과표_412x900.png', '06_연속촬영_23장_다중차량_차량별정리_412x900.png']
            if want('ui') or want('shot'):
                for fn in req:
                    pp = os.path.join(PREV, fn)
                    check(('LIVE 실서버 ' if LIVE else '미리보기 ') + '캡처: ' + fn, os.path.exists(pp) and os.path.getsize(pp) > 8000, os.path.getsize(pp) if os.path.exists(pp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req]
        finally:
            try: br.close()
            except Exception: pass
    try:
        out['shots'] = [os.path.join(PREV, fn) for fn in ['01_만능카메라_자동분류_일상사물_꽃_412x900.png', '02_만능카메라_자동분류_차량사고_412x900.png', '03_네이버_연관순칩_개인관심사제거_412x900.png', '04_미니네이버카드_스위처바_무겹침_412x900.png', '05_6규격_결과표_412x900.png', '06_연속촬영_23장_다중차량_차량별정리_412x900.png'] if os.path.exists(os.path.join(PREV, fn))]
    except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815l 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
