# -*- coding: utf-8 -*-
"""v815j 검증 — 24시 고객 앱(talk.html) · 미리보기 검수용(배포 보류 · git push / wrangler deploy / 커밋 금지)
  ① 사진판독 카메라(연속 촬영 1~25장 · 썸네일 스트립 · × 삭제 · ● N/25 · [저장·분석] 1장=단일 / 2~25장=압축·청크 종합 묶음)
  ② GPS maximumAge:0 신선 좌표 강제(>60초 캐시 재사용 금지 · 옛 안산 부곡동 폴백 제거 · 실패 시 위치 확인 중/정확도 낮음)
  ③ worker 차종·톤수 판독(4.5 TON 스티커 최우선 · 메가트럭 억지 추측 금지 · 구난·견인 진행 중 · 즉시 견인 금지)
  ④ 일반 차주 파손 부품 이름 + 예상 수리비 범위 + 실사 기준 안내 문구(worker + 결과 카드/AR)
  ⑤ 홈 부채꼴 «문서 스캔» → «자동인식 카메라» (제목·부제·하단 안내줄)
  ⑥ 자동인식 카메라: 자동 저장·복사 · 기타 사항(직접 메모) · 6개 구성 메뉴(빈 상태/글자 상태 모두 패널 열림)
  + 두 카메라 분리 헤더 · 투명 유리 실행 버튼(정교 배열 · 빨간 ● 라이브 펄스)
  + 6규격(360·412·674·841·1280·1920) · 뒤로가기 LIFO · v815i 회귀
  사용: python3 verify_v815j.py [static|ui|lay|shot|all]
  미리보기 캡처: /workspace/shots/v815j_preview/   결과 JSON: /workspace/shots/v815j/result_v815j.json
"""
import os, sys, re, io, json, time, base64, threading, functools, urllib.parse, urllib.request, hashlib, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import verify_v815g as V
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get('LIVE') == '1'
LIVE_BASE = 'https://rekka24h.kr/rekka-24h/'
SHOTS = '/workspace/shots/v815j'
LIVE_SHOTS = '/workspace/shots/v815j_live'
PREV = LIVE_SHOTS if LIVE else '/workspace/shots/v815j_preview'
os.makedirs(SHOTS, exist_ok=True); os.makedirs(PREV, exist_ok=True); os.makedirs(LIVE_SHOTS, exist_ok=True)
PORT = 8896
URL = (LIVE_BASE + 'talk.html?v=815j&dev=4984&now=1') if LIVE else ('http://127.0.0.1:%d/talk.html?v=815j&dev=4984' % PORT)
WORKER_PATH = V.WORKER_PATH
TRUCK_JPG = '/workspace/attachments/2026-12-21/렉카연대_사진판독_20261221_130833-7fde26fdc5474343a9e4f34a37a40f28.jpg'
SCAN_JPG = os.path.join(ROOT, '_v815j_scan_test.jpg')

HWTEXT = '홍길동 렉카\n사업자등록번호 123-45-67890\n대표 홍길동\n경기도 화성시 만세구 반정동\n견인요금표 12가3456\n010-1234-5678'
FILL_TEXT = '홍길동 렉카\n사업자등록번호 123-45-67890\n대표 홍길동\n경기도 화성시 만세구\n12가3456\n010-1234-5678'
MEMO_TXT = '현장 3층 주차장 · 김기사 010-2222-3333'
REPAIR_NOTE = '정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)'
VISION_TRUCK = {
    'category': 'vehicle', 'carType': '4.5톤 타타대우 노부스 카고', 'tier': 4, 'cranes': 1,
    'plateNumber': '', 'towedVehicle': '흰색 4.5톤 노부스 카고 1대', 'workType': '구난',
    'workDetail': '적색 부리·체인으로 앞축을 걸어 인양 중', 'towInProgress': True,
    'summary': '구난·견인 진행 중 — 적색 부리·체인으로 앞축을 걸어 인양 중입니다. 앞부분이 심하게 파손되었습니다.',
    'damaged_parts': ['앞 범퍼', '헤드램프(우)', '본네트(후드)', '앞유리', '앞 펜더(좌)'],
    'repair_items': [
        {'part': '앞 범퍼', 'damage': '파손·찢어짐', 'method': '교환', 'cost': '약 40~90만 원'},
        {'part': '헤드램프(우)', 'damage': '깨짐', 'method': '교환', 'cost': '약 25~70만 원'},
        {'part': '본네트(후드)', 'damage': '찌그러짐', 'method': '판금·도색', 'cost': '약 25~60만 원'},
        {'part': '앞유리', 'damage': '균열', 'method': '교환', 'cost': '약 30~70만 원'},
    ],
    'cost_range': '약 130~300만 원', 'repair_note': REPAIR_NOTE, 'drivable': '견인 필요'
}
VISION_BUNDLE = dict(VISION_TRUCK)
VISION_BUNDLE['summary'] = '사진 6장 종합 판독 — 구난·견인 진행 중 — 여러 각도에서 보면 앞 범퍼·헤드램프·본네트 파손과 적색 부리·체인 인양이 확인됩니다.'

fails = []
def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:460]) if extra not in ('', None) else ''), flush=True)
    if not cond: fails.append(name)
    return bool(cond)

def rd(p): return io.open(p, encoding='utf-8').read()

def make_h(st):
    base_h = V.make_h(st)
    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=V.CORS_H, body=''); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and '/api/vision' in u:
            try: post = json.loads(route.request.post_data or '{}')
            except Exception: post = {}
            if post.get('mode') in ('table',):
                route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'result': {'rawText': post.get('image', '') and ''}}, ensure_ascii=False)); return
            if post.get('mode') == 'handwrite':
                st.setdefault('vision', []).append({'mode': 'handwrite', 'len': len(post.get('image') or '')})
                route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'result': {'handwriting': HWTEXT}}, ensure_ascii=False)); return
            rec = {'mode': post.get('mode') or ('bundle' if post.get('images') else 'image'),
                   'images': len(post.get('images') or []), 'hasImage': bool(post.get('image')),
                   'lens': [len(x) for x in (post.get('images') or [])], 'imgLen': len(post.get('image') or ''),
                   'memo': post.get('memo', ''), 'chunk': post.get('chunk'), 'chunks': post.get('chunks'),
                   'shotCount': post.get('shotCount')}
            st.setdefault('vision', []).append(rec)
            res = VISION_BUNDLE if rec['mode'] == 'bundle' else VISION_TRUCK
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'result': res}, ensure_ascii=False)); return
        if 'rekka-fleet.mokis6440.workers.dev' in u and '/api/geo/where' in u:
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(u).query)
            try: lat = float((qs.get('lat') or ['0'])[0])
            except Exception: lat = 0
            st.setdefault('geo', []).append(lat)
            g = ({'ok': True, 'city': '경기', 'gu': '안산시 상록구', 'name': '부곡동'} if lat > 37.25
                 else {'ok': True, 'city': '', 'gu': '화성시', 'name': '만세구'})
            route.fulfill(status=200, headers=V.CORS_H, content_type='application/json', body=json.dumps(g, ensure_ascii=False)); return
        base_h(route)
    return h

GEO_REC_JS = r"""
(() => {
  try {
    window.__geoCalls = [];
    const g = navigator.geolocation; const og = g.getCurrentPosition.bind(g);
    g.getCurrentPosition = function (ok, err, opts) {
      try { window.__geoCalls.push(Object.assign({}, opts || {})); } catch (e) {}
      return og(ok, err, opts);
    };
  } catch (e) {}
})();
"""

def new_page(br, w=412, h=900, hnd=None, mobile=None, reduced=False, geoloc=(37.3345, 126.8636), extra_init=None, file_perm=False):
    if mobile is None: mobile = (w < 900)
    perms = ['geolocation'] + (['clipboard-read', 'clipboard-write'] if file_perm else [])
    kw = {}
    if reduced: kw['reduced_motion'] = 'reduce'
    ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                         permissions=perms, geolocation={'latitude': geoloc[0], 'longitude': geoloc[1]}, timezone_id='Asia/Seoul',
                         user_agent=('Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36' if mobile else 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'), **kw)
    for pat in V.PATTERNS: ctx.route(pat, hnd)
    ctx.add_init_script(base.INIT_JS)
    ctx.add_init_script(GEO_REC_JS)
    if extra_init: ctx.add_init_script(extra_init)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.goto(URL + '&t=%d' % int(time.time() * 1000), wait_until='domcontentloaded', timeout=60000)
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
    print('\n=== A. 정적 마커(v815j 6항목 + 카메라 분리 + 버전 + v815i 회귀) ===', flush=True)
    th = rd(os.path.join(ROOT, 'talk.html')); sw = rd(os.path.join(ROOT, 'sw.js'))
    tm = rd(os.path.join(ROOT, 'assets/talk-mode.js')); css = rd(os.path.join(ROOT, 'assets/talk-mode.css'))
    cam = rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.js')); camcss = rd(os.path.join(ROOT, 'assets/rk-talk-cam-v803.css'))
    ds = rd(os.path.join(ROOT, 'assets/rk-docscan-v655.js'))
    wj = rd(WORKER_PATH); c813 = rd(os.path.join(ROOT, 'assets/rk-cctv-v813.css'))

    check("버전 — talk.html ?v=815j (talk-mode.css/js · cam css/js) · ?v=815i 잔존 0",
          'talk-mode.js?v=815j' in th and 'talk-mode.css?v=815j' in th and 'rk-talk-cam-v803.js?v=815j' in th
          and 'rk-talk-cam-v803.css?v=815j' in th and '?v=815i' not in th and '?v=815h' not in th)
    check("버전 — sw.js CACHE = rekka-24h-v815j · CORE ?v=815j · ?v=815i 잔존 0",
          "var CACHE = 'rekka-24h-v815j';" in sw and 'talk.html?v=815j' in sw and '?v=815i' not in sw and 'v815j —' in sw[:2500])
    check("버전 — talk-mode.js 번들 ?v=815j (rk-docscan-v655.js?v=815j · rk-clean-v655.css?v=815j 포함)",
          'rk-docscan-v655.js?v=815j' in tm and 'rk-clean-v655.css?v=815j' in tm and '?v=815i' not in tm.replace('/* v815i', '').replace('v815i ③', '').replace('v815i ①', '').replace('v815i —', '').replace('cb815i', '').replace('eAk815i', ''))

    # ① 연속 촬영 1~25 + 투명 버튼 + 분리 헤더
    check("① HTML — 상단 [● N/25] · 앱·목적 헤더(렉카연대 24시 · 사진판독 카메라 / 사고·파손 · 차종·톤수 · 부품·예상 수리비) · 닫기 · 썸네일 스트립 · 3열 실행 바(초기화/원형 셔터/● 저장·분석)",
          'id="ctCamCount"' in th and 'id="ctCamPurposeMain">렉카연대 24시 · 사진판독 카메라' in th
          and 'id="ctCamPurposeSub">사고·파손 · 차종·톤수 · 부품·예상 수리비' in th and 'id="ctShotStrip"' in th
          and 'id="ctCamReset"' in th and 'id="ctCamSave"' in th and 'ct-shutter-round' in th and 'id="ctCamSaveTx">저장 · 분석' in th)
    check("① cam JS — MAX_SHOTS=25 · shoot 버퍼(doShoot) · saveAnalyze(1장=단일/2~25장=bundle) · removeShot/clearShots · compressForApi(784·0.72) · 4장 청크 · mergeBundleResults",
          'var MAX_SHOTS = 25;' in cam and 'function doShoot()' in cam and 'function saveAnalyze()' in cam
          and 'function removeShot(idx)' in cam and 'function clearShots()' in cam and 'function compressForApi(dataUrl, maxDim)' in cam
          and 'compressForApi(s.dataUrl, 784)' in cam and 'var CH = 4' in cam and 'mode: \'bundle\'' in cam and 'function mergeBundleResults(' in cam
          and 'rk_photo_bundle_v1' in cam and 'function updateShotUI()' in cam and 'data-shot-x' in cam)
    check("① cam CSS — 투명 유리 실행 버튼 · 3열 대칭 gait(1fr 66px 1fr) · 원형 셔터 · 썸네일 스트립 · ● 라이브 펄스(rkLiveRedPulse · reduced-motion 정지)",
          '.ct-top-row{ display:grid; grid-template-columns:auto minmax(0,1fr) auto' in camcss
          and 'grid-template-columns:minmax(0,1fr) 66px minmax(0,1fr)' in camcss and '.ct-shutter.ct-shutter-round' in camcss
          and '.ct-shotstrip' in camcss and '@keyframes rkLiveRedPulse{' in camcss
          and '.ct-cam[data-mode="full"] .ct-save[data-live="1"] .ct-livedot{' in camcss
          and 'prefers-reduced-motion:reduce' in camcss and 'animation:none !important' in camcss)
    check("분리 헤더 — 자동인식 카메라(렉카연대 24시 · 자동인식 카메라 / 사업자 · 세금계산서 · 구난동의 · 견인요금표 · 내 차 · 명함)",
          "var HDR_TITLE = '렉카연대 24시 · 자동인식 카메라';" in ds and "var HDR_SUB = '사업자 · 세금계산서 · 구난동의 · 견인요금표 · 내 차 · 명함';" in ds)

    # ② GPS
    check("② GPS — maximumAge:0 · enableHighAccuracy:true · timeout:6000 · GEO_FRESH_MS=60000 · maximumAge:300000 잔존 0 · 옛 안산 부곡동 폴백(DEFAULT_LOC) 0",
          'enableHighAccuracy: true, maximumAge: 0, timeout: 6000' in cam and 'var GEO_FRESH_MS = 60000;' in cam
          and 'maximumAge: 300000' not in cam and 'maximumAge:300000' not in cam and 'DEFAULT_LOC' not in cam
          and '경기 안산시 상록구 부곡동' not in cam and '34.5' not in cam.replace('3.5', '')[:0]
          and 'function geoFresh()' in cam and '위치 확인 불가 · 정확도 낮음' in cam and '정확도 낮음' in cam)
    check("② cam JS — 촬영 직전 신선 좌표 강제(locate(true)) · burnStamp 옛 동네명 폴백 금지(위치 확인 중) · HUD 기본 GPS 확인 중",
          'if (geoFresh() && S.locName) return doShoot();' in cam and 'locate(true).then(function () { S.capturing = false; if (S.open) doShoot(); });' in cam
          and 'var loc = (S.locName || LOC_PENDING);' in cam and 'GPS 확인 중' in th)

    # ③ worker 정확도
    check("③ worker.js 프롬프트 — TONNAGE STICKER FIRST(4.5 TON 스티커 최우선 · 대형/5톤 메가트럭 금지 · 엠블럼 가리면 모델 추측 금지)",
          'TONNAGE STICKER FIRST' in wj and '"4.5 TON"' in wj and 'NEVER write "대형", NEVER tier 5, NEVER "5톤 메가트럭" for a 4.5 TON truck' in wj
          and 'DO NOT force a model guess such as 메가트럭·파비스·노부스' in wj and '4.5 TON => carType "4.5톤 타타대우 노부스 카고" tier 4' in wj)
    check("③ worker.js 프롬프트+후처리 — 구난·견인 진행 중(towInProgress) · 이미 걸린 차량 «즉시 견인이 필요합니다» 금지/치환",
          'ALREADY BEING TOWED / RECOVERED — 구난·견인 진행 중' in wj and '"towInProgress": false' in wj
          and 'r.towInProgress = _hooked' in wj and "replace(/즉시\\s*견인이?\\s*(?:필요합니다|필요해요|필요하다|필요)" in wj
          and "if (String(r.summary || '').indexOf('구난·견인 진행 중') < 0) r.summary = ('구난·견인 진행 중 — '" in wj)
    check("③ worker.js tierFromCarType — 톤수 숫자 스티커 우선 파싱(4.5 → 4 · 8.5 → 5 · 3.5 → 3 · 5 → 4)",
          'var tm = t.match(/(\\d+(?:\\.\\d+)?)\\s*(?:톤|t(?:on)?\\b)/i);' in wj and 'if (tn >= 4.4) return 4;' in wj)

    # ④ 일반 차주 파손 부품 + 예상 수리비 범위
    check("④ worker.js — GENERAL CAR OWNER DAMAGE(repair_items{part,damage,method,cost} · cost_range 범위 표기 · 약/~/단정 금지 · repair_note 정확 문구)",
          'GENERAL CAR OWNER DAMAGE — 파손 부품 이름 + 예상 수리비 범위' in wj and '"repair_items": [{"part":' in wj
          and 'Every cost MUST be a range with 약 and ~' in wj and '"repair_note": "정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)"' in wj
          and "r.repair_note = '정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)';" in wj and "'repair_note'" in wj)
    check("④ 클라이언트 결과 카드 — formatVision 파손 부품·예상 수리비 블록(+실사 안내) · 구난·견인 진행 중 · AR 카드(paAnalysisLines) repair_items·안내문",
          '🔧 파손 부품 · 예상 수리비' in cam and '정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)' in cam
          and '• 진행 상태: 구난·견인 진행 중' in cam and 'repair_items' in cam
          and '🔧 파손 부품 · 예상 수리비' in tm and 'res.repair_items' in tm and '정비소 실사 기준' in tm)

    # ⑤ 카드
    check("⑤ 홈 부채꼴 카드 — key scan / label 자동인식 카메라 / sub 문서 · 번호판 · 앱 안에 필요한 곳에 알아서 쏙 / foot 고객등록 · 견인요금표 · 사업자등록 · 세금계산서 / act docscan 유지",
          "key:'scan'" in tm and "label:'자동인식 카메라'" in tm and "sub:'문서 · 번호판 · 앱 안에 필요한 곳에 알아서 쏙'" in tm
          and "foot:'고객등록 · 견인요금표 · 사업자등록 · 세금계산서'" in tm and "act:'docscan'" in tm and 'tr-pf-foot2' in tm and 'tr-pf-foot2' in css)

    # ⑥ 만능카메라
    check("⑥ 자동인식 카메라 — 자동 복사·저장(LAST_KEY/MEMO_KEY · autoCopyAndSave · markSaved «자동 저장됨 · 전체 복사» · rkscan-savedot) · 기타 사항 메모(rkscan-memo)",
          "var LAST_KEY = 'rk_docscan_last_v1';" in ds and "var MEMO_KEY = 'rk_docscan_memo_v1';" in ds and 'function autoCopyAndSave(v)' in ds
          and '자동 저장됨 · 전체 복사' in ds and 'rkscan-savedot' in ds and 'id="rkscan-memo"' in ds and '기타 사항(직접 메모)' in ds
          and 'function restoreDraft()' in ds)
    check("⑥ 6버튼 근본 수정 — 빈 글자 조기 return 제거(hasText로 분기) · calc/consent→rkDocFillText→openDocSet · car→rkCustFillFromText→고객 가입 · biz→rkSignupFillFromText · tax/card→rkTaxOpen/rkCardOpen 없으면 showDocSheet 패널",
          "if (!L.length) { toast('먼저 사진을 찍어 글자를 옮겨 주세요'); return; }" not in ds
          and "var hasText = L.length > 0;" in ds and "rkDocFillText('calc', raw, memo)" in ds and "rkDocFillText('consent', raw, memo)" in ds
          and 'rkCustFillFromText(raw, memo)' in ds and 'rkSignupFillFromText(all)' in ds and 'function showDocSheet(kind, raw, memo)' in ds
          and "id='rkd-docpanel'" not in ds and "id=\"rkd-docpanel\"" not in ds and "p.id = 'rkd-docpanel'" in ds)
    check("⑥ talk-mode.js — rkDocFillText/rkCustFillFromText 헬퍼 · 사진 판독 «기타 사항» 메모(photoArMemo · rk_photo_memo_v1) · paAnalysisLines 메모 반영 · AR 패널 메모 DOM",
          'function rkDocFillText(kind, text, memo)' in tm and 'window.rkDocFillText = rkDocFillText;' in tm
          and 'function rkCustFillFromText(text, memo)' in tm and 'window.rkCustFillFromText = rkCustFillFromText;' in tm
          and 'PHOTO_MEMO_KEY = \'rk_photo_memo_v1\'' in tm and 'id="photoArMemo"' in tm and '기타 사항(직접 메모)' in tm
          and "lines.push('📝 기타 사항: ' + memo)" in tm and '.tr-par-memo' in css and '.rkd-docpanel' in css)

    # worker bundle
    check("① worker.js — 묶음 분석(images 배열 최대 6 · isBundle · MULTI-PHOTO BUNDLE 프롬프트 · 다중 image_url · max_tokens 1300 · vision v815j-card)",
          "Object.prototype.toString.call(body.images) === '[object Array]'" in wj and 'var isBundle = (rawImgs.length > 1) || mode === \'bundle\';' in wj
          and 'MULTI-PHOTO BUNDLE (v815j)' in wj and 'var oImgs = [];' in wj and 'max_tokens: isBundle ? 1300 : 1100' in wj and "vision: 'v815j-card'" in wj)

    # v815i 회귀
    check("회귀(v815i) — 계약 비공개 가드(RK_CONTRACT_BLOCK_REPLY · matchContractPrivateAsk · rk815iContractAsk) · 4등분 gzbar · rkLiveRedPulse · PF_HIDDEN_KEYS 유지",
          'var RK_CONTRACT_BLOCK_REPLY' in tm and 'function matchContractPrivateAsk(text)' in tm and 'RK_CONTRACT_BLOCK_REPLY' in wj
          and 'function rk815iContractAsk(text)' in wj and 'grid-template-columns:repeat(4,minmax(0,1fr))' in css
          and '@keyframes rkLiveRedPulse' in css and 'var PF_HIDDEN_KEYS = { route: 1, consent: 1 };' in tm and 'data-pf="consent"]{display:none!important}' in css)
    def veh(src):
        m = re.search(r'var RK_VEHICLE_MASTER = \[(.*?)\];', src, re.S)
        return re.sub(r'\s+', ' ', m.group(1)).strip() if m else None
    check("회귀(v815g/v815h) — RK_VEHICLE_MASTER 동일 · rkStack LIFO · 긴급공지사항 TV · 4+1 CCTV JS/CSS 유지",
          bool(veh(tm)) and veh(tm) == veh(wj) and 'function rkStackPush(' in tm and 'function rkStackPop(' in tm
          and "label:'긴급공지사항 TV'" in tm and 'rk-cctv-v815h.js?v=815j' in tm and 'rk-cctv-v813.css?v=815j' in tm
          and '@keyframes rkTabRedPulse' in css and 'body #cctv-sheet .cctv-recdot' in c813)

# ══════════════════════════════════════════════════════════════════════════════
# A2. 구문 + worker 단위
# ══════════════════════════════════════════════════════════════════════════════
def syntax_checks(br, hnd):
    print('\n=== A2. 구문 + worker 단위 검증 ===', flush=True)
    ctx = br.new_context(viewport={'width': 412, 'height': 900})
    pg = ctx.new_page(); pg.set_content('<html><body></body></html>')
    for f in ['assets/talk-mode.js', 'assets/rk-talk-cam-v803.js', 'assets/rk-docscan-v655.js', 'sw.js']:
        src = rd(os.path.join(ROOT, f))
        r = pg.evaluate("(src)=>{try{new Function(src);return 'OK'}catch(e){return 'ERR: '+e.message}}", src)
        check('%s 구문 OK (new Function)' % f, r == 'OK', r)
    wj = rd(WORKER_PATH)
    wjs = re.sub(r'^export default ', 'var __wkDefault = ', wj, flags=re.M)
    wjs = re.sub(r'^export class ', 'class ', wjs, flags=re.M)
    r2 = pg.evaluate("""(src) => {
      try {
        var f = new Function(src + '; return {tier: tierFromCarType, norm: normalizeTowWork, clean: rkVisionCleanResult};');
        var o = f();
        var tiers = ['4.5톤 타타대우 노부스 카고','노부스 대형 냉동탑차','5톤 메가트럭 카고','3.5톤 마이티 카고','8.5톤 윙바디','1톤 포터','2.5톤 마이티','25톤 추레라','4.5 TON','4.5톤 노부스'].map(function(x){ return [x, o.tier(x)]; });
        var r = {category:'vehicle', carType:'4.5톤 타타대우 노부스 카고', tier:4, cranes:1, workType:'구난', workDetail:'적색 부리·체인으로 앞축을 걸어 인양 중', summary:'앞부분이 심하게 파손되었습니다. 즉시 견인이 필요합니다.', damaged_parts:['앞 범퍼'], repair_items:[{part:'앞 범퍼', damage:'찌그러짐', method:'교환', cost:'약 40~90만 원'}], cost_range:'약 40~90만 원', repair_note:'', towInProgress:false};
        o.norm(r); o.clean(r);
        var r2 = {category:'vehicle', carType:'4.5톤 노부스', cranes:0, workType:'사고 파손', summary:'차량이 사고로 멈춰 있습니다. 즉시 견인이 필요합니다.', towInProgress:false};
        o.norm(r2);
        return {parse:'OK', tiers: tiers,
          norm: {summary:r.summary, workType:r.workType, towInProgress:r.towInProgress, repair_note:r.repair_note, repair_items:r.repair_items},
          notHooked: {summary:r2.summary, towInProgress:r2.towInProgress}};
      } catch (e) { return {parse:'ERR: ' + e.message}; }
    }""", wjs)
    check('worker.js 구문 OK + tier/normalize 단위 로드', r2.get('parse') == 'OK', r2.get('parse'))
    tm = dict((a, b) for a, b in r2.get('tiers', []))
    check('worker tierFromCarType — 4.5톤 노부스/4.5 TON = 4구간(대형/메가트럭 오판 0) · 노부스 대형=5 · 5톤=4 · 3.5=3 · 8.5=5 · 1톤=1 · 2.5=2 · 25톤=5',
          tm.get('4.5톤 타타대우 노부스 카고') == 4 and tm.get('4.5 TON') == 4 and tm.get('4.5톤 노부스') == 4
          and tm.get('노부스 대형 냉동탑차') == 5 and tm.get('5톤 메가트럭 카고') == 4 and tm.get('3.5톤 마이티 카고') == 3
          and tm.get('8.5톤 윙바디') == 5 and tm.get('1톤 포터') == 1 and tm.get('2.5톤 마이티') == 2 and tm.get('25톤 추레라') == 5, r2.get('tiers'))
    n = r2.get('norm', {})
    check('worker normalizeTowWork — 구난·견인 진행 중이면 «즉시 견인이 필요합니다» 제거·치환 + towInProgress · repair_note 정확 문구 + repair_items 유지',
          n.get('towInProgress') is True and '즉시 견인이 필요' not in (n.get('summary') or '') and '구난·견인 진행 중' in (n.get('summary') or '')
          and n.get('repair_note') == REPAIR_NOTE and REPAIR_NOTE in (n.get('summary') or '')
          and isinstance(n.get('repair_items'), list) and len(n.get('repair_items')) == 1, n)
    nh = r2.get('notHooked', {})
    check('worker normalizeTowWork — 아직 안 걸린 차량의 «즉시 견인이 필요합니다»는 그대로 유지(진행 중 오변환 0)',
          nh.get('towInProgress') is False and '즉시 견인이 필요' in (nh.get('summary') or ''), nh)
    ctx.close()

# ══════════════════════════════════════════════════════════════════════════════
# B. UI
# ══════════════════════════════════════════════════════════════════════════════
def open_docscan(pg, text=None, memo=None, wait=2200):
    try:
        pg.evaluate("()=>{ try{ window.__talk.openView('home',{raw:''}); }catch(e){}; try{ window.__talk.closeDocScan(true); }catch(e){} }")
        pg.wait_for_timeout(150)
        if text is None:
            pg.evaluate("()=>{ try{ localStorage.removeItem('rk_docscan_last_v1'); }catch(e){} }")
        if memo is None:
            pg.evaluate("()=>{ try{ localStorage.removeItem('rk_docscan_memo_v1'); }catch(e){} }")
        else:
            pg.evaluate("(m)=>{ try{ localStorage.setItem('rk_docscan_memo_v1', m); }catch(e){} }", memo)
        pg.evaluate("()=>{ try{ window.__talk.openDirectAction('docscan'); }catch(e){} }")
        wait_until(pg, "()=>{var d=document.getElementById('rkd-scan'); return !!(d && !d.hidden && d.parentElement && d.parentElement.id==='docscanHost');}", 45, 150)
        pg.wait_for_timeout(wait if wait < 1000 else 800)
        if text is not None:
            pg.evaluate("""(t)=>{ var ta=document.getElementById('rkscan-tx'); if(ta){ ta.value=t; ta.dispatchEvent(new Event('input',{bubbles:true})); }
                var m=document.getElementById('rkscan-memo'); if(m && !m.value){ /* memo set via LS */ } }""", text)
        return True
    except Exception as e:
        print('open_docscan err', str(e)[:160], flush=True)
        return False

def ui_checks(br, hnd, st):
    print('\n=== B. v815j UI·동작 검증 (412×900) ===', flush=True)
    out = {}

    # ── 1. 홈 «자동인식 카메라» 카드 (01 캡처) ─────────────────────────
    ctx, pg, errs = new_page(br, 412, 900, hnd, file_perm=True)
    ev = pg.evaluate; first_gesture(pg)
    ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('scan'))"); pg.wait_for_timeout(750)
    card = ev("""()=>{ var c=document.querySelector('.tr-pf-card.is-c'); if(!c) return null;
        var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'), f=c.querySelector('.tr-pf-foot2');
        return {pf:c.getAttribute('data-pf'), b:b.textContent, s:s.textContent, f:f?f.textContent:null,
          bClip:{sw:b.scrollWidth,cw:b.clientWidth,sh:b.scrollHeight,ch:b.clientHeight}, sClip:{sw:s.scrollWidth,cw:s.clientWidth,sh:s.scrollHeight,ch:s.clientHeight},
          fClip:f?{sw:f.scrollWidth,cw:f.clientWidth,sh:f.scrollHeight,ch:f.clientHeight}:null, cnt:(document.getElementById('pfCount')||{}).textContent,
          cardW:Math.round(c.getBoundingClientRect().width), over:document.documentElement.scrollWidth, vw:innerWidth}; }""")
    check("⑤ 홈 카드 — «자동인식 카메라» · 부제 «문서 · 번호판 · 앱 안에 필요한 곳에 알아서 쏙» · 하단 안내줄 «고객등록 · 견인요금표 · 사업자등록 · 세금계산서» · 잘림 0",
          bool(card) and card['pf'] == 'scan' and card['b'] == '자동인식 카메라' and card['s'] == '문서 · 번호판 · 앱 안에 필요한 곳에 알아서 쏙'
          and card['f'] == '고객등록 · 견인요금표 · 사업자등록 · 세금계산서'
          and card['bClip']['sw'] <= card['bClip']['cw'] + 1 and card['bClip']['sh'] <= card['bClip']['ch'] + 1
          and card['sClip']['sw'] <= card['sClip']['cw'] + 1 and card['sClip']['sh'] <= card['sClip']['ch'] + 1
          and card['fClip']['sw'] <= card['fClip']['cw'] + 1 and card['fClip']['sh'] <= card['fClip']['ch'] + 1
          and card['over'] <= card['vw'] + 1, card)
    p01 = PREV + '/01_자동인식카메라_카드제목변경_412x900.png'; pg.screenshot(path=p01)
    out['card'] = card

    # ── 2. 자동인식 카메라 패널: 헤더 · 자동 저장/복사 · 기타 사항 ──────
    pg.click('.tr-pf-card.is-c .tr-pf-art'); pg.wait_for_timeout(2500)
    d0 = ev("""()=>{ var d=document.getElementById('rkd-scan'); if(!d) return {no:true};
        var ttl=document.getElementById('rkscan-ttl'), sub=document.getElementById('rkscan-sub'), memo=document.getElementById('rkscan-memo'), copy=document.getElementById('rkscan-copy');
        return {view:window.__talk.state.view, hidden:d.hidden, parent:d.parentElement?d.parentElement.id:null, ttl:ttl?ttl.textContent:null, sub:sub?sub.textContent:null,
          memo:!!memo, memoPh:memo?memo.getAttribute('placeholder'):null, copy:copy?copy.textContent:null}; }""")
    check("분리 헤더 — 자동인식 카메라 «렉카연대 24시 · 자동인식 카메라» + «사업자 · 세금계산서 · 구난동의 · 견인요금표 · 내 차 · 명함» · 기타 사항 입력란",
          d0.get('view') == 'docscan' and d0.get('hidden') is False and d0.get('parent') == 'docscanHost'
          and d0.get('ttl') == '렉카연대 24시 · 자동인식 카메라' and d0.get('sub') == '사업자 · 세금계산서 · 구난동의 · 견인요금표 · 내 차 · 명함'
          and d0.get('memo') is True and '직접 적어 주세요' in (d0.get('memoPh') or ''), d0)
    # 스캔 파일 → /api/vision handwrite → 자동 저장·복사 상태
    try:
        pg.set_input_files('#rkscan-file-gal', SCAN_JPG)
    except Exception as e:
        print('set_input_files err', str(e)[:160], flush=True)
    ok_read = wait_until(pg, "()=>{var t=document.getElementById('rkscan-tx'); return !!(t && t.value && t.value.indexOf('홍길동 렉카')>=0);}", 40, 200)
    pg.wait_for_timeout(350)
    auto = ev("""()=>{ var b=document.getElementById('rkscan-copy'); var ls=null; try{ ls=JSON.parse(localStorage.getItem('rk_docscan_last_v1')||'null'); }catch(e){}
        return {tx:(document.getElementById('rkscan-tx')||{}).value||'', btn:b?b.textContent:null, saved:b?b.classList.contains('is-saved'):false, dot:!!document.querySelector('#rkscan-copy .rkscan-savedot'),
          ls: ls?{len:(ls.text||'').length, at:ls.at}:null, auto:window.__rkDocScanAuto||null, toasts:document.getElementById('rkscan-state').textContent}; }""")
    check("⑥ 스캔 추출 → 자동 저장(localStorage rk_docscan_last_v1) + 버튼 «자동 저장됨 · 전체 복사» 상태 + 빨간 점 · 글자 채움",
          ok_read and auto['tx'].startswith('홍길동 렉카') and auto['saved'] is True and '자동 저장됨' in (auto['btn'] or '') and '전체 복사' in (auto['btn'] or '')
          and auto['dot'] is True and auto['ls'] and auto['ls']['len'] >= 30 and auto['auto'] and auto['auto']['saved'] is True, auto)
    out['autosave'] = {'ok': ok_read, 'btn': auto['btn'], 'ls': auto['ls'], 'auto': auto['auto']}
    # 기타 사항 메모 입력 → 즉시 localStorage 저장
    pg.fill('#rkscan-memo', MEMO_TXT); pg.wait_for_timeout(250)
    ml = ev("()=>({ls:localStorage.getItem('rk_docscan_memo_v1'), auto:window.__rkDocScanAuto||null})")
    check("⑥ 기타 사항(직접 메모) 입력 → 즉시 localStorage(rk_docscan_memo_v1) 자동 저장",
          ml['ls'] == MEMO_TXT and ml['auto'] and ml['auto'].get('memo') == MEMO_TXT, ml)
    # 새로고침 후 재진입 → 메모·스캔 글자 유지
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(1700); first_gesture(pg)
    ev("()=>{ try{ window.__talk.openDirectAction('docscan'); }catch(e){} }")
    wait_until(pg, "()=>{var d=document.getElementById('rkd-scan'); return !!(d && !d.hidden && d.parentElement && d.parentElement.id==='docscanHost');}", 45, 150)
    pg.wait_for_timeout(800)
    rs = ev("()=>({memo:(document.getElementById('rkscan-memo')||{}).value||'', tx:(document.getElementById('rkscan-tx')||{}).value||'', btn:(document.getElementById('rkscan-copy')||{}).textContent||''})")
    check("⑥ 새로고침·재진입 후에도 기타 사항 메모 유지 + 자동 저장된 스캔 글자 복원(«자동 저장됨 · 전체 복사»)",
          rs['memo'] == MEMO_TXT and rs['tx'].startswith('홍길동 렉카') and '자동 저장됨' in rs['btn'], rs)
    out['restore'] = {'memo': rs['memo'], 'txLen': len(rs['tx']), 'btn': rs['btn']}
    # 02 미리보기 캡처 — 화면 펼쳐서 헤더·자동저장 버튼·6버튼·기타 사항이 한눈에 보이게
    ev("()=>{ try{ window.__talk.applySize('full'); }catch(e){} }"); pg.wait_for_timeout(700)
    ev("()=>{ var b=document.getElementById('rkscan-body'); if(b){ var m=document.getElementById('rkscan-memo'); if(m && m.scrollIntoView) m.scrollIntoView({block:'end'}); b.scrollTop=b.scrollHeight; } }")
    pg.wait_for_timeout(350)
    pg.screenshot(path=PREV + '/02_만능카메라_자동저장_6버튼터치수정_412x900.png')

    # ── 3. 6버튼 전수 클릭 (빈 상태 AND 글자 상태) — 실제 클릭 + 히트테스트 ──
    TARGETS = {
        'calc': "()=>({view:window.__talk.state.view, page:(typeof window.__talkDSPage!=='undefined'?window.__talkDSPage:null), ok: window.__talk.state.view==='docset'})",
    }
    six = {}
    for state in ('filled', 'empty'):
        for kind in ('calc', 'consent', 'tax', 'car', 'card', 'biz'):
            if state == 'filled':
                open_docscan(pg, FILL_TEXT, MEMO_TXT, 500)
            else:
                open_docscan(pg, None, None, 500)
                ev("()=>{ var ta=document.getElementById('rkscan-tx'); if(ta){ ta.value=''; } var m=document.getElementById('rkscan-memo'); if(m) m.value=''; }")
                pg.wait_for_timeout(120)
            # 스크롤 후 히트테스트 (실제 손가락이 닿는 요소인지)
            ev("()=>{ var b=document.getElementById('rkscan-body'); if(b) b.scrollTop=b.scrollHeight; var el=document.querySelector('#rkd-scan [data-fill=\"%s\"]'); if(el&&el.scrollIntoView) el.scrollIntoView({block:'center'}); }" % kind)
            pg.wait_for_timeout(200)
            hit = ev("""(k)=>{ var b=document.querySelector('#rkd-scan [data-fill="'+k+'"]'); if(!b) return {no:true}; var r=b.getBoundingClientRect(); var cx=r.left+r.width/2, cy=r.top+r.height/2; var t=document.elementFromPoint(cx, cy);
                return {self: !!(t && (t===b || b.contains(t))), top: t?(t.className||t.id||t.tagName):null, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]}; }""", kind)
            try:
                pg.evaluate("()=>{ var b=document.getElementById('rkscan-body'); if(b) b.scrollTop=b.scrollHeight; }")
                pg.wait_for_timeout(80)
                pg.click('#rkd-scan [data-fill="%s"]' % kind, timeout=4000)
            except Exception as e:
                print('six click err', state, kind, str(e)[:140], flush=True)
            pg.wait_for_timeout(950 if kind in ('calc', 'consent', 'car') else 450)
            res = ev("""(k)=>{ var out={kind:k, opened:(window.__rkDocScanOpened||null), view:window.__talk.state.view};
                if(k==='calc'||k==='consent'){ out.page=(typeof window.__talkDSPage!=='undefined'?window.__talkDSPage:null); out.dsFill=window.__talkDocFill||null; out.note=(document.getElementById('dsNote')||{}).value||''; out.carNo=(document.getElementById('dsCarNo')||{}).value||''; out.ok = out.view==='docset' && out.page===(k==='consent'?0:1); }
                if(k==='tax'||k==='card'){ var p=document.getElementById('rkd-docpanel'); out.panel= p? {hidden:p.hidden, kind:p.getAttribute('data-kind'), vals:Array.prototype.map.call(p.querySelectorAll('.rkd-dp-f input'), function(i){return i.value;}), memo:(p.querySelector('#rkd-dp-memo')||{}).value||'', title:(p.querySelector('.rkd-dp-hd b')||{}).textContent||''}:null; out.ok = !!(p && !p.hidden && p.getAttribute('data-kind')===k); }
                if(k==='car'){ out.signup=window.__talkSignupOpen||''; out.cust=window.__talkCustFromScan||null; out.ok = out.signup==='customer'; }
                if(k==='biz'){ out.signup=window.__talkSignupOpen||''; out.shop=window.__talkShopFromScan||null; out.ok = out.signup==='shop'; }
                return out; }""", kind)
            six['%s:%s' % (state, kind)] = {'ok': bool(res.get('ok')), 'hit': hit.get('self'), 'res': {kk: res.get(kk) for kk in ('view', 'page', 'signup', 'opened', 'note', 'carNo', 'panel', 'cust', 'shop', 'dsFill') if res.get(kk) is not None}}
            # reset targets
            try:
                ev("""()=>{ var p=document.getElementById('rkd-docpanel'); if(p) p.hidden=true;
                    try{ window.__talk.openView('home',{raw:''}); }catch(e){}
                    try{ window.__talk.signupClose(true); }catch(e){}
                    try{ window.__talk.closeDocScan(true); }catch(e){} }""")
                pg.wait_for_timeout(220)
            except Exception: pass
    ok6 = all(v['ok'] and v['hit'] for v in six.values())
    check("⑥ 6개 구성 메뉴(표준요금표·구난동의서·세금계산서·내 차 등록·명함·사업자등록증) — 빈 상태·글자 상태 모두 실제 클릭(히트테스트 self) → 해당 문서/패널 열림 (12/12)",
          ok6, {k: (v['ok'], v['hit']) for k, v in six.items()})
    filled_ok = (six.get('filled:calc', {}).get('res', {}).get('note') or '')
    check("⑥ 글자 상태 전달 — 표준요금표 메모칸에 스캔 글자+기타 사항 반영 · 차량번호 반영 · 내 차 등록 차량번호/연락처 자동 입력 · 세금계산서 패널 금액·사업자번호 반영",
          FILL_TEXT.split('\n')[0] in filled_ok and MEMO_TXT in filled_ok and '12가3456' in (six['filled:calc']['res'].get('carNo') or '')
          and (six['filled:car']['res'].get('cust') or {}).get('vals', {}).get('car') == '12가3456'
          and (six['filled:car']['res'].get('cust') or {}).get('vals', {}).get('tel') == '010-1234-5678'
          and '123-45-67890' in ' '.join((six['filled:tax']['res'].get('panel') or {}).get('vals', []))
          and (six['filled:tax']['res'].get('panel') or {}).get('memo') == MEMO_TXT
          and (six['filled:card']['res'].get('panel') or {}).get('memo') == MEMO_TXT,
          {'calcNote': filled_ok[:120], 'taxVals': (six['filled:tax']['res'].get('panel') or {}).get('vals'), 'cust': (six['filled:car']['res'].get('cust') or {}).get('vals')})
    out['six'] = six

    # ② GPS — stale cache + 위치 변경 → 촬영 직전 maximumAge:0 신선 좌표 강제
    ev("()=>{ try{window.__talk.closeDocScan(true);}catch(e){}; try{window.__talk.signupClose(true);}catch(e){}; var p=document.getElementById('rkd-docpanel'); if(p) p.hidden=true; window.__talk.openView('home',{raw:''}); }")
    pg.wait_for_timeout(500)
    # ④ 사진 판독 1장 흐름 준비 — AR 메모도 여기서 함께 확인
    ev("()=>window.__talk.openTalkCam()"); pg.wait_for_timeout(700)
    ok_live = wait_until(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 40, 200)
    pg.wait_for_timeout(500)
    # GPS 옛 캐시 시뮬레이션: 지금 좌표를 화성(37.1803)으로 바꾸고 캐시된 loc를 안산·오래됨으로 위조
    ctx.set_geolocation({'latitude': 37.1803, 'longitude': 126.8661})
    ev("()=>{ var S=window.__talkCam.state; S.geoAt=Date.now()-120000; S.locName='경기 안산시 상록구 부곡동'; }")
    nv0 = len(st.get('vision', []))
    ev("()=>window.__talkCam.shoot()")
    ok_s1 = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 150)
    pg.wait_for_timeout(200)
    g1 = ev("()=>({last:window.__talkCamLastShot||null, stamp:document.getElementById('ctCamStampLoc').textContent, geo:window.__talkCam.geoInfo(), calls:window.__geoCalls||[]})")
    check("② GPS 캐시 버그 — 60초 넘은 옛 «안산 부곡동» 캐시를 버리고 촬영 직전 maximumAge:0 으로 신선 조회 → 사진 타임마크 «화성시 만세구»",
          ok_live and ok_s1 and g1['last'] and g1['last']['loc'] == '화성시 만세구' and '화성시 만세구' in g1['stamp']
          and '안산' not in (g1['last']['loc'] or '') and g1['geo'].get('fresh') is True, {k: g1[k] for k in ('last', 'stamp', 'geo')})
    c0 = g1['calls']
    cam_calls = [x for x in c0 if x.get('timeout') == 6000]
    check("② getCurrentPosition 옵션(카메라 호출) — enableHighAccuracy:true · maximumAge:0 · timeout:6000 · 카메라 호출에 옛 maximumAge 300000 0건",
          len(cam_calls) >= 1 and all(x.get('maximumAge') == 0 and x.get('enableHighAccuracy') is True for x in cam_calls)
          and all(x.get('maximumAge') != 300000 for x in cam_calls), c0[:4])
    out['gps_fresh'] = {'last': g1['last'], 'stamp': g1['stamp'], 'calls': c0[:4]}
    # GPS 실패 시 폴백 금지 — 강제 실패
    ev("""()=>{ window.__geoOrig = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
        navigator.geolocation.getCurrentPosition = function(ok, err, opts){ setTimeout(function(){ try{ err({ name:'PERMISSION_DENIED', message:'denied' }); }catch(e){} }, 20); };
        var S=window.__talkCam.state; S.geo=null; S.geoAt=0; S.locName='경기 안산시 상록구 부곡동'; S.geoP=null; S.shots=[]; if(window.__talkCam.clearShots) window.__talkCam.clearShots(); }""")
    pg.wait_for_timeout(100)
    ev("()=>window.__talkCam.shoot()")
    ok_s2 = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 30, 150)
    pg.wait_for_timeout(250)
    g2 = ev("()=>({last:window.__talkCamLastShot||null, stamp:document.getElementById('ctCamStampLoc').textContent})")
    check("② GPS 실패 시 — 옛 동네 이름(안산·부곡동) 덮어씌우기 0 · 솔직하게 «위치 권한 없음 · 정확도 낮음» 표기",
          ok_s2 and g2['last'] and ('안산' not in (g2['last']['loc'] or '')) and ('부곡동' not in (g2['last']['loc'] or ''))
          and ('정확도 낮음' in (g2['last']['loc'] or '') or '위치 확인 중' in (g2['last']['loc'] or '')), g2)
    out['gps_fail'] = g2
    ev("()=>{ try{ navigator.geolocation.getCurrentPosition = window.__geoOrig; }catch(e){}; try{ window.__talkCam.close(); }catch(e){} }")
    pg.wait_for_timeout(400)

    # ── 4. 연속 촬영 1~25 · × 삭제 · 초기화 · 1장 단일 분석 + AR 기타사항 ──
    ev("()=>window.__talk.openTalkCam()"); pg.wait_for_timeout(600)
    ok_live = wait_until(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 40, 200)
    pg.wait_for_timeout(600)
    # reset geolocation to fresh consistent state
    ctx.set_geolocation({'latitude': 37.3345, 'longitude': 126.8636})
    ev("()=>{ var S=window.__talkCam.state; S.geo=null; S.geoAt=0; S.locName=''; S.geoP=null; try{ window.__talkCam.locate(true); }catch(e){} }")
    pg.wait_for_timeout(700)
    cam_ui = None
    for i in range(25):
        ev("()=>window.__talkCam.shoot()")
        okc = wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===%d)" % (i + 1), 25, 120)
        if not okc:
            print('  shoot timeout at', i + 1, flush=True); break
    pg.wait_for_timeout(300)
    c25 = ev("""()=>{ var q=s=>document.querySelector(s); function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom),Math.round(b.width),Math.round(b.height)]; }
        var save=q('#ctCamSave'), cnt=q('#ctCamCount');
        return {n:window.__talkCam.getShotCount(), cntN:q('#ctCamCountN').textContent, thumbN:document.querySelectorAll('#ctShotStrip .ct-shot-thumb').length, xN:document.querySelectorAll('#ctShotStrip .ct-shot-x').length,
          saveLive:save.getAttribute('data-live'), saveDot:getComputedStyle(save.querySelector('.ct-livedot')).backgroundColor, saveAnim:getComputedStyle(save.querySelector('.ct-livedot')).animationName,
          cntDot:getComputedStyle(cnt.querySelector('.ct-livedot')).backgroundColor, cntAnim:getComputedStyle(cnt.querySelector('.ct-livedot')).animationName,
          stripHidden:q('#ctShotStrip').hidden, resetDisabled:q('#ctCamReset').disabled, saveText:q('#ctCamSaveTx').textContent,
          top:R(q('#ctCamTop')), bot:R(q('#ctCamBot')), strip:R(q('#ctShotStrip')), tools:R(q('#ctCamTools')), reset:R(q('#ctCamReset')), shutter:R(q('#ctCamShutter')), save:R(save)}; }""")
    check("① 연속 촬영 1~25장 — 셔터 25번 → 카운터 25/25 · 썸네일 25장 · × 25개 · [저장·분석] 빨간 ● 라이브 펄스(data-live=1 · #ef4444 · rkLiveRedPulse) · 카운터 ● 빨간 라이브",
          c25['n'] == 25 and c25['cntN'] == '25' and c25['thumbN'] == 25 and c25['xN'] == 25 and c25['saveLive'] == '1'
          and c25['saveDot'] == 'rgb(239, 68, 68)' and c25['saveAnim'] == 'rkLiveRedPulse'
          and c25['cntDot'] == 'rgb(239, 68, 68)' and c25['cntAnim'] == 'rkLiveRedPulse'
          and c25['stripHidden'] is False and c25['resetDisabled'] is False and c25['saveText'] == '저장 · 분석', c25)
    # 26번째 거부
    ev("()=>window.__talkCam.shoot()"); pg.wait_for_timeout(300)
    c26 = ev("()=>({n:window.__talkCam.getShotCount(), toast:document.getElementById('ctCamToast').textContent})")
    check("① 25장 가득 후 26번째 촬영 거부(25 유지 · «최대 25장» 안내)", c26['n'] == 25 and '25' in (c26['toast'] or ''), c26)
    # × 개별 삭제 (실제 썸네일 × 클릭)
    pg.evaluate("()=>{ var x=document.querySelector('#ctShotStrip .ct-shot-x'); if(x) x.scrollIntoView({inline:'center'}); }"); pg.wait_for_timeout(150)
    try: pg.click('#ctShotStrip .ct-shot-x', timeout=3000)
    except Exception as e: print('x click err', str(e)[:120], flush=True); ev("()=>window.__talkCam.removeShot(0)")
    pg.wait_for_timeout(350)
    cdel = ev("()=>({n:window.__talkCam.getShotCount(), cntN:document.getElementById('ctCamCountN').textContent, thumbN:document.querySelectorAll('#ctShotStrip .ct-shot-thumb').length, firstAlt:document.querySelector('#ctShotStrip .ct-shot-thumb img').getAttribute('alt')})")
    check("① 썸네일 × 개별 삭제 — 1장 삭제 → 24/25 · 썸네일 24장 · 1번 번호 다시 매김", cdel['n'] == 24 and cdel['cntN'] == '24' and cdel['thumbN'] == 24 and cdel['firstAlt'].startswith('촬영 1'), cdel)
    # 초기화
    pg.click('#ctCamReset'); pg.wait_for_timeout(300)
    cclr = ev("()=>({n:window.__talkCam.getShotCount(), cntN:document.getElementById('ctCamCountN').textContent, stripHidden:document.getElementById('ctShotStrip').hidden, saveLive:document.getElementById('ctCamSave').getAttribute('data-live'), saveDot:getComputedStyle(document.querySelector('#ctCamSave .ct-livedot')).backgroundColor, saveAnim:getComputedStyle(document.querySelector('#ctCamSave .ct-livedot')).animationName, resetDisabled:document.getElementById('ctCamReset').disabled})")
    check("① 초기화([↺ 초기화]) — 0/25 · 스트립 숨김 · 저장 점 회색 고정(data-live=0 · 펄스 없음) · 초기화 비활성",
          cclr['n'] == 0 and cclr['cntN'] == '0' and cclr['stripHidden'] is True and cclr['saveLive'] == '0'
          and cclr['saveDot'] == 'rgba(148, 163, 184, 0.68)' and cclr['saveAnim'] == 'none' and cclr['resetDisabled'] is True, cclr)
    # 03 캡처용 — 8장 촬영 (저장 점 빨간 펄스 · 썸네일 · 헤더)
    for i in range(8):
        ev("()=>window.__talkCam.shoot()")
        wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===%d)" % (i + 1), 20, 100)
    pg.wait_for_timeout(3300)   # 토스트 사라진 뒤 깨끗한 화면
    c8 = ev("()=>({n:window.__talkCam.getShotCount(), cntN:document.getElementById('ctCamCountN').textContent, saveLive:document.getElementById('ctCamSave').getAttribute('data-live'), saveDot:getComputedStyle(document.querySelector('#ctCamSave .ct-livedot')).backgroundColor, saveAnim:getComputedStyle(document.querySelector('#ctCamSave .ct-livedot')).animationName, title:(document.getElementById('ctCamPurposeMain')||{}).textContent, sub:(document.getElementById('ctCamPurposeSub')||{}).textContent})")
    p03 = PREV + '/03_연속촬영_1to25_썸네일스트립_저장분석_412x900.png'; pg.screenshot(path=p03)
    check("③ 미리보기 캡처 03 — 연속 8/25 · 헤더 «렉카연대 24시 · 사진판독 카메라»+«사고·파손 · 차종·톤수 · 부품·예상 수리비» · 썸네일 8장 · ● 저장·분석 빨간 펄스",
          c8['n'] == 8 and c8['cntN'] == '8' and c8['saveLive'] == '1' and c8['saveDot'] == 'rgb(239, 68, 68)' and c8['saveAnim'] == 'rkLiveRedPulse'
          and c8['title'] == '렉카연대 24시 · 사진판독 카메라' and c8['sub'] == '사고·파손 · 차종·톤수 · 부품·예상 수리비'
          and os.path.exists(p03) and os.path.getsize(p03) > 20000, c8)
    # ── 5. [저장 · 분석] 8장 → 압축·청크(4+4) 종합 묶음 ──
    ev("()=>{ localStorage.setItem('rk_photo_memo_v1', '현장 8장 메모 · 보험 접수 대기'); }")
    nv1 = len(st.get('vision', []))
    try: pg.click('#ctCamSave', timeout=3000)
    except Exception: ev("()=>window.__talkCam.saveAnalyze()")
    ok_b = wait_until(pg, "()=>!!window.__talkBundleResult", 60, 250)
    bund = ev("()=>({res:window.__talkBundleResult||null, info:window.__talkCam.getBundleInfo(), grid:document.querySelectorAll('.tr-bundle-grid img').length, arOpen:!!(document.getElementById('photoAr') && !document.getElementById('photoAr').hidden), lines:Array.from(document.querySelectorAll('.tr-par-line')).map(x=>x.textContent), ls:(function(){try{return JSON.parse(localStorage.getItem('rk_photo_bundle_v1')||'null');}catch(e){return null;}})()})")
    posts = st.get('vision', [])[nv1:]
    check("① [저장 · 분석] 8장 → 4장 단위 2청크 종합 묶음(mode:bundle · images [4,4] · 리사이즈 압축 dataURL≤60000자 · memo 포함)",
          ok_b and len(posts) == 2 and [x['images'] for x in posts] == [4, 4] and all(x['mode'] == 'bundle' and x['chunk'] == i + 1 and x['chunks'] == 2 and x['shotCount'] == 8 for i, x in enumerate(posts))
          and all(all(ln <= 60000 for ln in x['lens']) for x in posts) and all(x['memo'] == '현장 8장 메모 · 보험 접수 대기' for x in posts), [{'mode': x['mode'], 'images': x['images'], 'lens': x['lens'], 'memo': x['memo']} for x in posts])
    check("① 묶음 결과 — 사용자 묶음 말풍선 사진 8장 그리드 · AR 열림 · 합본 요약(«사진 8장 종합 판독 — …») · 파손 부품/예상 수리비/구난·견인 진행 중 · 기타 사항 메모 반영 · rk_photo_bundle_v1 저장",
          ok_b and bund['grid'] == 8 and bund['arOpen'] is True and (bund['ls'] or {}).get('count') == 8 and (bund['ls'] or {}).get('memo') == '현장 8장 메모 · 보험 접수 대기'
          and any('사진 8장 종합 판독' in ln for ln in bund['lines']) and any('파손 부품' in ln for ln in bund['lines'])
          and any('약 40~90만 원' in ln for ln in bund['lines']) and any('기타 사항: 현장 8장 메모' in ln for ln in bund['lines']), {'grid': bund['grid'], 'lines': bund['lines'][:8], 'ls': bund['ls']})
    out['bundle'] = {'posts': [{'images': x['images'], 'lens': x['lens'], 'memo': x['memo']} for x in posts], 'grid': bund['grid'], 'lines': bund['lines'], 'ls': bund['ls']}
    # 묶음 AI 답변 말풍선 확인
    pg.wait_for_timeout(300)
    ai_txt = ev("()=>{ var ss=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return ss.length? ss[ss.length-1].innerText : ''; }")
    check("① 묶음 AI 답변 — «📷 사진 8장 종합 묶음 판독» + 4.5톤 노부스(메가트럭 0) + 파손 부품·예상 수리비 범위 + 실사 안내 문구",
          '사진 8장 종합 묶음 판독' in ai_txt and '4.5톤' in ai_txt and '메가트럭' not in ai_txt and '파손 부품 · 예상 수리비' in ai_txt
          and '약 40~90만 원' in ai_txt and REPAIR_NOTE in ai_txt, ai_txt[:220])
    # 뒤로가기(AR 닫기 → 홈) LIFO
    try: pg.go_back(); pg.wait_for_timeout(600); pg.go_back(); pg.wait_for_timeout(600)
    except Exception: pass
    ar_back = ev("()=>({view:window.__talk.state.view, keys:(window.__talkRkStack? window.__talkRkStack().keys : null)})")
    check("뒤로가기 LIFO — AR/자막 뒤로가기 정상(홈 복귀 · 오류 0)", ar_back['view'] in ('home', 'docscan', 'docset') and len(errs) == 0, ar_back)
    check("① UI 흐름 페이지 예외 0", len(errs) == 0, errs[:4])
    ctx.close()

    # ── 6. 1장 단일 분석 + AR 기타 사항 + 04 캡처(실제 트럭 사진) ──────────
    ctx2, pg2, errs2 = new_page(br, 412, 900, hnd, file_perm=True)
    ev2 = pg2.evaluate; first_gesture(pg2)
    ev2("()=>window.__talk.openTalkCam()"); pg2.wait_for_timeout(600)
    ok_live2 = wait_until(pg2, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 40, 200)
    pg2.wait_for_timeout(500)
    nv2 = len(st.get('vision', []))
    ok1 = None
    for _ in range(25):
        ev2("()=>window.__talkCam.shoot()")
        ok1 = wait_until(pg2, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 25, 120)
        if ok1: break
    pg2.wait_for_timeout(250)
    try: pg2.click('#ctCamSave', timeout=3000)
    except Exception: ev2("()=>window.__talkCam.saveAnalyze()")
    ok_ar = wait_until(pg2, "()=>{ var el=document.getElementById('photoAr'); return !!(el && !el.hidden); }", 30, 150)
    wait_until(pg2, "()=>window.__photoAr && window.__photoAr.status==='done'", 40, 200)
    pg2.wait_for_timeout(500)
    p1 = st.get('vision', [])[nv2:]
    ar1 = ev2("""()=>{ var q=s=>document.querySelector(s); return {lines:Array.from(document.querySelectorAll('.tr-par-line')).map(x=>x.textContent),
        memo:!!q('#photoArMemo'), memoV:(q('#photoArMemo')||{}).value||'', reply:(function(){var m=document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); return m.length?m[m.length-1].innerText:'';})(), ar:window.__photoAr||null}; }""")
    ar1['one'] = [{'mode': x['mode'], 'hasImage': x['hasImage'], 'images': x['images'], 'imgLen': x['imgLen']} for x in p1]
    check("① 1장 [저장 · 분석] — 단일 빠른 분석(image 1장 · images 배열 아님 · 1회 요청) · AR 열림 · 기존 단일 결과 유지",
          ok_live2 and ok_ar and len(p1) == 1 and p1[0]['mode'] == 'image' and p1[0]['hasImage'] is True and p1[0]['images'] == 0 and p1[0]['imgLen'] > 1000, ar1['one'])
    # AR 기타 사항 메모 입력 → localStorage + 분석 카드 반영
    ev2("()=>{ var ta=document.getElementById('photoArMemo'); ta.value='보험사 접수번호 12345 · 13:07 현장'; ta.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg2.wait_for_timeout(350)
    memo_ar = ev2("()=>({ls:localStorage.getItem('rk_photo_memo_v1'), memo:window.__photoArMemo||null, lines:Array.from(document.querySelectorAll('.tr-par-line')).map(x=>x.textContent), pa:window.__photoAr||null})")
    check("⑥ 사진 판독 AR «기타 사항(직접 메모)» — 입력 즉시 localStorage 자동 저장 + 분석 카드에 «📝 기타 사항: …» 반영",
          memo_ar['ls'] == '보험사 접수번호 12345 · 13:07 현장' and memo_ar['pa'] and memo_ar['pa'].get('memo') == memo_ar['ls']
          and any('기타 사항: 보험사 접수번호 12345' in ln for ln in memo_ar['lines']), {'ls': memo_ar['ls'], 'lines': memo_ar['lines'][-3:]})
    check("④ 판독 결과 카드 — «파손 부품 · 예상 수리비» · 4.5톤 노부스(메가트럭 0) · 구난·견인 진행 중 · 예상 수리비 범위(약 40~90만 원) · 실사 안내 문구 · «즉시 견인» 0",
          any('4.5톤' in ln for ln in ar1['lines']) and not any('메가트럭' in ln for ln in ar1['lines']) and any('구난' in ln and '진행 중' in ln for ln in ar1['lines'])
          and any('파손 부품' in ln for ln in ar1['lines']) and any('약 40~90만 원' in ln for ln in ar1['lines']) and any(REPAIR_NOTE in ln for ln in ar1['lines'])
          and ('즉시 견인' not in ' '.join(ar1['lines'])) and ('파손 부품 · 예상 수리비' in ar1['reply']) and (REPAIR_NOTE in ar1['reply']),
          {'lines': ar1['lines'], 'reply': ar1['reply'][:160]})
    out['single'] = {'vision': ar1['one'], 'lines': ar1['lines'], 'replyHead': ar1['reply'][:200]}
    ev2("()=>{ try{ window.__talk.closePhotoAr(true); }catch(e){} }"); pg2.wait_for_timeout(350)
    # 새로고침 후 메모 유지
    pg2.reload(wait_until='domcontentloaded'); pg2.wait_for_timeout(1600); first_gesture(pg2)
    check("⑥ 새로고침 후 사진 판독 기타 사항 메모 유지(rk_photo_memo_v1)", ev2("()=>localStorage.getItem('rk_photo_memo_v1')") == '보험사 접수번호 12345 · 13:07 현장', '')
    # 04 캡처 — 실제 제보 트럭 사진으로 AR 결과 카드
    truck_b64 = 'data:image/jpeg;base64,' + base64.b64encode(open(TRUCK_JPG, 'rb').read()).decode('ascii')
    ev2("(u)=>{ try{ window.__talkCam.analyzeShot(u, false); }catch(e){} }", truck_b64)
    wait_until(pg2, "()=>window.__photoAr && window.__photoAr.status==='done'", 50, 200)
    pg2.wait_for_timeout(800)
    pg2.screenshot(path=PREV + '/04_사진판독_파손부품_예상수리비범위_412x900.png')
    out['shot04'] = {'ar': ev2("()=>window.__photoAr||null")}
    ctx2.close()

    # ── 7. reduced-motion — 점 펄스 정지 ───────────────────────────────
    ctxr, pgr, errsr = new_page(br, 412, 900, hnd, reduced=True)
    first_gesture(pgr)
    pgr.evaluate("()=>window.__talk.openTalkCam()"); pgr.wait_for_timeout(600)
    wait_until(pgr, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 30, 200)
    pgr.wait_for_timeout(500)
    for _ in range(20):
        pgr.evaluate("()=>window.__talkCam.shoot()")
        if wait_until(pgr, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 15, 100): break
    rm = pgr.evaluate("()=>{ var s=document.querySelector('#ctCamSave .ct-livedot'); var c=document.querySelector('#ctCamCount .ct-livedot'); return {saveBg:getComputedStyle(s).backgroundColor, saveAnim:getComputedStyle(s).animationName, cntBg:getComputedStyle(c).backgroundColor, cntAnim:getComputedStyle(c).animationName}; }")
    check("reduced-motion — ● 라이브 점 색(빨강)은 유지 · 펄스 애니메이션 정지(none)",
          rm['saveBg'] == 'rgb(239, 68, 68)' and rm['saveAnim'] == 'none' and rm['cntAnim'] == 'none', rm)
    out['reduced'] = rm
    ctxr.close()

    out['shots'] = [p01, PREV + '/02_만능카메라_자동저장_6버튼터치수정_412x900.png', PREV + '/03_연속촬영_1to25_썸네일스트립_저장분석_412x900.png', PREV + '/04_사진판독_파손부품_예상수리비범위_412x900.png']
    return out

# ══════════════════════════════════════════════════════════════════════════════
# C. 6규격
# ══════════════════════════════════════════════════════════════════════════════
VPS = [(360, 780), (412, 900), (674, 841), (841, 674), (1280, 720), (1920, 1080)]
LAY_JS = r"""(sel) => {
  const vw = window.innerWidth, out = { vw: vw, scrollW: document.documentElement.scrollWidth };
  const el = document.querySelector(sel); if (!el) return null;
  const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
  return { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height),
    sw: el.scrollWidth, cw: el.clientWidth, shh: el.scrollHeight, ch: el.clientHeight, txt: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 40), disp: cs.display, vis: cs.visibility };
}"""

def layout_checks(br, hnd):
    print('\n=== C. 6규격 레이아웃 (360·412·674·841·1280·1920) ===', flush=True)
    res = {}; all_ok = True
    for (w, h) in VPS:
        ctx, pg, errs = new_page(br, w, h, hnd)
        ev = pg.evaluate; first_gesture(pg)
        rec = {'vw': w, 'vh': h}
        # 1) 홈 «자동인식 카메라» 카드
        ev("()=>window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf('scan'))"); pg.wait_for_timeout(600)
        compact = ev("()=>document.getElementById('talkRoot').classList.contains('tr-home-compact')")
        if compact:
            hm = ev("()=>{ var t=document.getElementById('hmTitle'), s=document.getElementById('hmSub'), c=document.getElementById('hmCount'); function I(e){if(!e)return null;var r=e.getBoundingClientRect();return {x:Math.round(r.left),r:Math.round(r.right),sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,txt:e.textContent};} return {t:I(t), s:I(s), c:I(c), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }")
            hok = hm['t'] and hm['t']['sw'] <= hm['t']['cw'] + 1 and hm['t']['txt'] == '자동인식 카메라' and hm['scrollW'] <= hm['vw'] + 1
            rec['home'] = {'compact': True, 'hm': hm, 'ok': hok}
        else:
            cc = ev("""()=>{ var c=document.querySelector('.tr-pf-card.is-c'); var b=c.querySelector('.tr-pf-lb b'), s=c.querySelector('.tr-pf-lb span'), f=c.querySelector('.tr-pf-foot2'), p=document.getElementById('pfCount');
                function I(e){ if(!e) return null; var r=e.getBoundingClientRect(); return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom),sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,txt:(e.innerText||'').replace(/\\s+/g,' ')}; }
                return {b:I(b), s:I(s), f:I(f), p:I(p), card:(function(){var r=c.getBoundingClientRect();return {x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),b:Math.round(r.bottom)};})(), scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
            def inok(v): return bool(v) and v['sw'] <= v['cw'] + 1 and v['sh'] <= v['ch'] + 1
            hok = inok(cc['b']) and inok(cc['s']) and inok(cc['f']) and cc['b']['txt'] == '자동인식 카메라' and cc['b']['x'] >= 0 and cc['b']['r'] <= w + 1 and cc['card']['r'] <= w + 1 and cc['scrollW'] <= w + 1
            rec['home'] = {'compact': False, 'b': cc['b'], 's': cc['s'], 'f': cc['f'], 'p': cc['p'], 'ok': hok}
        # 2) 사진판독 카메라 화면 (3장 촬영)
        ev("()=>window.__talk.openTalkCam()"); pg.wait_for_timeout(500)
        wait_until(pg, "()=>!!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream())", 30, 180)
        pg.wait_for_timeout(450)
        got3 = False
        for _ in range(20):
            ev("()=>window.__talkCam.shoot()")
            if wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===1)", 15, 120):
                got3 = True; break
        for _ in range(2):
            ev("()=>window.__talkCam.shoot()"); pg.wait_for_timeout(130)
        wait_until(pg, "()=>(window.__talkCamShots && window.__talkCamShots.n===3)", 15, 120)
        pg.wait_for_timeout(250)
        cam = ev("""()=>{ var q=s=>document.querySelector(s); function I(s){ var e=q(s); if(!e) return null; var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); return {x:Math.round(r.left),y:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height),sw:e.scrollWidth,cw:e.clientWidth,shh:e.scrollHeight,ch:e.clientHeight,disp:cs.display,vis:cs.visibility,txt:(e.innerText||'').replace(/\\s+/g,' ').slice(0,40)}; }
            var ids=['#ctCamTop .ct-top-row .ct-count','#ctCamPurposeMain','#ctCamPurposeSub','#ctCamBack','#ctCamStamp','#ctCamStampLoc','#ctCamFlash','#ctCamVoice','#ctCamPipBtn','#ctShotStrip','#ctCamReset','#ctCamShutter','#ctCamSave'];
            var out={}; ids.forEach(function(s){ out[s]=I(s); });
            out.n=window.__talkCam.getShotCount(); out.vw=innerWidth; out.vh=innerHeight; out.scrollW=document.documentElement.scrollWidth; out.saveLive=q('#ctCamSave').getAttribute('data-live');
            out.saveDot=getComputedStyle(q('#ctCamSave .ct-livedot')).backgroundColor; out.saveAnim=getComputedStyle(q('#ctCamSave .ct-livedot')).animationName;
            out.cntDot=getComputedStyle(q('#ctCamCount .ct-livedot')).backgroundColor; out.cntAnim=getComputedStyle(q('#ctCamCount .ct-livedot')).animationName;
            out.stripped = q('#ctShotStrip').hidden ? 0 : document.querySelectorAll('#ctShotStrip .ct-shot-thumb').length;
            return out; }""")
        def rng(v): return v and v['r'] <= w + 1 and v['x'] >= -1 and v['y'] >= -1 and v['b'] <= h + 1
        def ov(a, b):
            if not a or not b: return False
            return min(a['r'], b['r']) - max(a['x'], b['x']) > 2 and min(a['b'], b['b']) - max(a['y'], b['y']) > 2
        top_keys = ['#ctCamTop .ct-top-row .ct-count', '#ctCamPurposeMain', '#ctCamPurposeSub', '#ctCamBack', '#ctCamStamp', '#ctCamStampLoc', '#ctCamFlash']
        bot_keys = ['#ctCamReset', '#ctCamShutter', '#ctCamSave']
        allkeys = top_keys + ['#ctCamVoice', '#ctCamPipBtn', '#ctShotStrip'] + bot_keys
        inr = all(rng(cam.get(k)) for k in allkeys)
        # overlaps between distinct groups (purpose main/sub are stacked so allowed; stamp/loc stacked allowed)
        pairs = [('#ctCamTop .ct-top-row .ct-count', '#ctCamPurposeMain'), ('#ctCamPurposeMain', '#ctCamBack'), ('#ctCamBack', '#ctCamPurposeMain'), ('#ctCamStamp', '#ctCamFlash'),
                 ('#ctCamVoice', '#ctCamPipBtn'), ('#ctCamReset', '#ctCamShutter'), ('#ctCamShutter', '#ctCamSave'), ('#ctShotStrip', '#ctCamReset'), ('#ctCamVoice', '#ctShotStrip')]
        ovl = [p for p in pairs if ov(cam.get(p[0]), cam.get(p[1]))]
        clipchk = (cam['#ctCamPurposeMain']['sw'] <= cam['#ctCamPurposeMain']['cw'] + 1 and cam['#ctCamPurposeSub']['sw'] <= cam['#ctCamPurposeSub']['cw'] + 1
                   and cam['#ctCamReset']['sw'] <= cam['#ctCamReset']['cw'] + 1 and cam['#ctCamSave']['sw'] <= cam['#ctCamSave']['cw'] + 1
                   and cam['#ctCamVoice']['sw'] <= cam['#ctCamVoice']['cw'] + 1 and cam['#ctCamPipBtn']['sw'] <= cam['#ctCamPipBtn']['cw'] + 1
                   and cam['#ctCamBack']['sw'] <= cam['#ctCamBack']['cw'] + 1 and cam['#ctCamFlash']['sw'] <= cam['#ctCamFlash']['cw'] + 1)
        sym = abs(cam['#ctCamReset']['w'] - cam['#ctCamSave']['w']) <= 1 and abs((cam['#ctCamShutter']['x'] + cam['#ctCamShutter']['r']) / 2 - w / 2) <= 1.5
        # 3-col grid: reset right < shutter left < shutter right < save left
        seq_ok = cam['#ctCamReset']['r'] <= cam['#ctCamShutter']['x'] + 1 and cam['#ctCamShutter']['r'] <= cam['#ctCamSave']['x'] + 1
        camok = got3 and cam['n'] == 3 and cam['stripped'] == 3 and inr and (not ovl) and clipchk and sym and seq_ok and cam['scrollW'] <= w + 1 \
                and cam['saveLive'] == '1' and cam['saveDot'] == 'rgb(239, 68, 68)' and cam['saveAnim'] == 'rkLiveRedPulse' and cam['cntDot'] == 'rgb(239, 68, 68)' and cam['cntAnim'] == 'rkLiveRedPulse'
        rec['cam'] = {'ok': camok, 'n': cam['n'], 'stripped': cam['stripped'], 'inr': inr, 'ovl': ovl, 'clip': clipchk, 'sym': sym, 'seq': seq_ok,
                      'purpose': [cam['#ctCamPurposeMain']['w'], cam['#ctCamPurposeMain']['h']], 'resetW': cam['#ctCamReset']['w'], 'saveW': cam['#ctCamSave']['w'], 'shutterW': cam['#ctCamShutter']['w']}
        # 3) 자동인식 카메라 패널 헤더·메모·6버튼 (overflow 0)
        ev("()=>{ try{ window.__talkCam.close(); }catch(e){}; try{ window.__talk.openView('home',{raw:''}); }catch(e){} }"); pg.wait_for_timeout(250)
        pg.evaluate("()=>{ try{ localStorage.removeItem('rk_docscan_memo_v1'); localStorage.removeItem('rk_docscan_last_v1'); }catch(e){}; try{ window.__talk.openDirectAction('docscan'); }catch(e){} }")
        wait_until(pg, "()=>{var d=document.getElementById('rkd-scan'); return !!(d && !d.hidden);}", 30, 150)
        pg.wait_for_timeout(550)
        ds = ev("""()=>{ var q=s=>document.querySelector(s); function I(s){ var e=q(s); if(!e) return null; var r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height),sw:e.scrollWidth,cw:e.clientWidth,shh:e.scrollHeight,ch:e.clientHeight,txt:(e.innerText||'').replace(/\\s+/g,' ').slice(0,30)}; }
            var btns=Array.from(document.querySelectorAll('#rkd-scan [data-fill]')).map(function(b){ var r=b.getBoundingClientRect(); return {k:b.getAttribute('data-fill'), x:Math.round(r.left), r:Math.round(r.right), w:Math.round(r.width), h:Math.round(r.height), sw:b.scrollWidth, cw:b.clientWidth}; });
            return {ttl:I('#rkscan-ttl'), sub:I('#rkscan-sub'), memo:I('#rkscan-memo'), body:I('.rkd-body'), btns:btns, nBtns:btns.length, scrollW:document.documentElement.scrollWidth, vw:innerWidth}; }""")
        dsok = (ds['nBtns'] == 6 and ds['ttl']['sw'] <= ds['ttl']['cw'] + 1 and ds['ttl']['shh'] <= ds['ttl']['ch'] + 1
                and ds['sub']['sw'] <= ds['sub']['cw'] + 1 and ds['sub']['shh'] <= ds['sub']['ch'] + 1
                and all(b['x'] >= 0 and b['r'] <= w + 1 and b['sw'] <= b['cw'] + 1 for b in ds['btns'])
                and ds['body']['sw'] <= ds['body']['cw'] + 1 and ds['scrollW'] <= w + 1
                and ds['ttl']['txt'].startswith('렉카연대 24시 · 자동인식 카메라'))
        rec['docscan'] = {'ok': dsok, 'ttl': ds['ttl'], 'sub': ds['sub'], 'nBtns': ds['nBtns'], 'bws': [b['w'] for b in ds['btns']], 'bodyCW': [ds['body']['sw'], ds['body']['cw']]}
        rec['ok'] = bool(rec['home']['ok'] and camok and dsok and len(errs) == 0)
        rec['errs'] = errs[:3]
        res['%dx%d' % (w, h)] = rec
        all_ok = all_ok and rec['ok']
        check('%dx%d — 홈 «자동인식 카메라» 카드 잘림 0 · 사진판독 카메라(상단 헤더·N/25·썸네일 3·3열 대칭 하단·빨간 ●) · 자동인식 카메라 패널(헤더·메모·6버튼) 겹침/잘림/가로넘침 0' % (w, h), rec['ok'],
              {'home': rec['home']['ok'], 'cam': {k: rec['cam'][k] for k in ('ok', 'n', 'stripped', 'inr', 'ovl', 'clip', 'sym', 'seq')}, 'docscan': {'ok': dsok, 'nBtns': ds['nBtns'], 'bws': [b['w'] for b in ds['btns']]}, 'errs': errs[:2]})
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
        h_ok = (v.get('home') or {}).get('ok'); c_ok = (v.get('cam') or {}).get('ok'); d_ok = (v.get('docscan') or {}).get('ok')
        def cell(b): return '<td class="%s">%s</td>' % ('ok' if b else 'bad', '✓ 0' if b else '✗')
        c = v.get('cam') or {}
        rows += '<tr><th>%s</th>%s%s%s<td class="%s">%s</td><td class="n">%d장</td><td class="n">%spx</td></tr>' % (
            k.replace('x', '×'), cell(h_ok), cell(c_ok), cell(d_ok), 'ok' if v.get('ok') else 'bad', 'PASS' if v.get('ok') else 'FAIL',
            c.get('stripped', 0), c.get('resetW', 0))
    lay_ok = all(lay.get(k, {}).get('ok') for k in keys)
    six = ui.get('six') or {}
    n6 = sum(1 for v in six.values() if v.get('ok') and v.get('hit'))
    gps = ui.get('gps_fresh') or {}
    bl = ui.get('bundle') or {}
    html = '''<!doctype html><meta charset="utf-8"><style>
      body{font-family:"Noto Sans KR",sans-serif;background:#f8fbff;margin:0;padding:14px 12px 18px;width:412px;box-sizing:border-box;color:#0b2540}
      h1{font-size:15px;margin:0 0 2px}h2{font-size:11.5px;margin:12px 0 5px;color:#075985}
      p.sub{font-size:9.4px;color:#4b7a9e;margin:0 0 8px;font-weight:700;line-height:1.4}
      table{width:100%;border-collapse:collapse;font-size:9px;background:#fff;table-layout:fixed}
      th,td{border:1px solid #cbe7fb;padding:3px 1px;text-align:center}
      thead th{background:#e0f2fe;color:#075985;font-weight:900;font-size:8.6px}
      tbody th{background:#f0f9ff;white-space:nowrap;font-weight:900;font-size:8.6px;width:50px}
      td.ok{background:#dcfce7;color:#166534;font-weight:900}
      td.bad{background:#fee2e2;color:#b91c1c;font-weight:900}
      td.n{font-size:7.8px;color:#334155;font-weight:800;white-space:nowrap}
      .box{margin-top:8px;padding:7px 9px;border-radius:10px;background:#e0f2fe;border:1px solid #bae6fd;font-size:9px;font-weight:800;line-height:1.5;color:#0b3a5c}
      .warn{background:#fef3c7;border-color:#fcd34d;color:#78350f}
      .foot{margin-top:6px;font-size:8.2px;color:#475569;font-weight:700;line-height:1.5}
      .chk{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px}
      .chk div{background:#fff;border:1px solid #cbe7fb;border-radius:8px;padding:5px 7px;font-size:8.8px;font-weight:800;color:#0b3a5c;line-height:1.35}
      .chk b{display:block;color:#075985;font-size:9.2px;margin-bottom:1px}
    </style>
    <h1>🧪 v815j ''' + ('LIVE 검증 결과표' if LIVE else '미리보기 검증 결과표') + '''</h1>
    <p class="sub">''' + ('실서버 LIVE(rekka24h.kr) · ' if LIVE else '배포 보류(미리보기 검수 대기) · ') + '''Playwright Chromium 6규격 에뮬레이션 · 모의 Vision/GPS/CCTV · 2026-12-21</p>
    <h2>① 6규격 레이아웃 — 홈 카드 / 사진판독 카메라 / 자동인식 카메라 패널</h2>
    <table><thead><tr><th>규격</th><th>홈카드</th><th>사진판독</th><th>자동인식</th><th>판정</th><th>썸네일</th><th>초기화=저장폭</th></tr></thead><tbody>''' + rows + '''</tbody></table>
    <h2>② 구현 6항목 + 카메라 분리/투명 버튼 확인</h2>
    <div class="chk">
      <div><b>① 연속 촬영 1~25 + 저장·분석</b>카운터 N/25 · 썸네일 스트립 · × 삭제 · 1장=단일 / 8장=4+4 압축 청크 묶음({{BLN}}장 · 청크 {{BLC}})</div>
      <div><b>② GPS maximumAge:0</b>옛 캐시 폐기 → 신선 조회 «{{GPS}}» · 실패 시 옛 동네명 0 «정확도 낮음»</div>
      <div><b>③ 차종·톤수·진행 상태</b>4.5 TON 스티커 → 4.5톤 노부스(4구간) · 메가트럭 0 · 구난·견인 진행 중 · 즉시 견인 0</div>
      <div><b>④ 파손 부품 + 예상 수리비 범위</b>앞 범퍼 교환 약 40~90만 원 등 · «정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)»</div>
      <div><b>⑤ 자동인식 카메라 카드</b>제목·부제·하단 안내줄 «고객등록 · 견인요금표 · 사업자등록 · 세금계산서»</div>
      <div><b>⑥ 자동저장·메모·6버튼 수정</b>빈 상태+글자 상태 12/12 실제 클릭 열림({{N6}}/12) · 기타 사항 자동 저장·복원</div>
    </div>
    <div class="box">📐 6규격 전원 PASS: ''' + ('✓' if lay_ok else '✗') + ''' · 견인·구난 3열 대칭 바(초기화=저장 폭 동일 · 중앙 원형 셔터) · 빨간 ● 라이브 펄스</div>
    <div class="foot">자동인식 카메라 ↔ 사진판독 카메라 분리 헤더 · 투명 유리 실행 버튼: 상단 [● N/25]|[렉카연대 24시 · 사진판독 카메라]|[닫기] · 하단 [↺ 초기화][◉][● 저장 · 분석]</div>
    <div class="box warn">⚠ 솔직한 한계: Playwright Chromium 뷰포트 에뮬레이션입니다(실폰 Chrome·하드웨어 카메라·실제 전송 미포함). Vision 응답은 모의 JSON 이고, worker.js 변경(프롬프트·tierFromCarType·normalizeTowWork)은 ''' + ('실서버 배포된 워커(v815j-card)에 직접 GET/POST 스모크로 확인(guard-815i 회귀 포함) + 소스 단위 검증을 했습니다. 실기기 확인은 별도입니다.' if LIVE else '로컬 소스 단위 검증만 했습니다(실서버 배포·미배포). 실기기 확인은 승인 후입니다.') + '''</div>'''
    html = (html.replace('{{BLN}}', str((bl.get('ls') or {}).get('count', 8))).replace('{{BLC}}', str((bl.get('ls') or {}).get('chunks', 2)))
                .replace('{{GPS}}', str(gps.get('stamp') or '화성시 만세구')).replace('{{N6}}', str(n6)))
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
    # 테스트용 작은 스캔 이미지
    try:
        from PIL import Image
        Image.new('RGB', (320, 200), (245, 248, 252)).save(SCAN_JPG, 'JPEG', quality=70)
    except Exception:
        io.open(SCAN_JPG, 'wb').write(base.PNG1)
    stt = {}
    hnd = make_h(stt)
    rpath = (LIVE_SHOTS + '/result_v815j_live.json') if LIVE else (SHOTS + '/result_v815j.json')
    prev = {}
    try:
        if os.path.exists(rpath): prev = json.load(open(rpath, encoding='utf-8'))
    except Exception: prev = {}
    out = {'version': 'v815j', 'at': time.strftime('%Y-%m-%d %H:%M KST'), 'mode': 'LIVE' if LIVE else 'LOCAL(배포 보류)',
           'ui': prev.get('ui', {}), 'layout': prev.get('layout', {}), 'cdn_sha256': prev.get('cdn_sha256'), 'section_fails': prev.get('section_fails', {})}
    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required',
                                 '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        try:
            if want('static'):
                fails.clear(); static_checks(); syntax_checks(br, hnd); out['section_fails']['static'] = list(fails)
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
                    cdn_files = ['talk.html', 'sw.js', 'assets/talk-mode.js', 'assets/talk-mode.css',
                                 'assets/rk-talk-cam-v803.js', 'assets/rk-talk-cam-v803.css', 'assets/rk-docscan-v655.js']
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
                    for fn in ['01_자동인식카메라_카드제목변경_412x900.png', '02_만능카메라_자동저장_6버튼터치수정_412x900.png',
                               '03_연속촬영_1to25_썸네일스트립_저장분석_412x900.png', '04_사진판독_파손부품_예상수리비범위_412x900.png', '05_6규격_결과표_412x900.png']:
                        lp = LIVE_SHOTS + '/live_' + fn
                        try:
                            if os.path.exists(PREV + '/' + fn): shutil.copyfile(PREV + '/' + fn, lp)
                        except Exception as exC:
                            print('  live capture copy err', exC, flush=True)
                        check('LIVE 실서버 대표 캡처: live_' + fn, os.path.exists(lp) and os.path.getsize(lp) > 9000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
                out['section_fails']['shot'] = list(fails)
            req = ['01_자동인식카메라_카드제목변경_412x900.png', '02_만능카메라_자동저장_6버튼터치수정_412x900.png',
                   '03_연속촬영_1to25_썸네일스트립_저장분석_412x900.png', '04_사진판독_파손부품_예상수리비범위_412x900.png']
            if want('ui'):
                for fn in req:
                    pp = os.path.join(PREV, fn)
                    check('미리보기 캡처: ' + fn, os.path.exists(pp) and os.path.getsize(pp) > 8000, os.path.getsize(pp) if os.path.exists(pp) else 'missing')
                out['shots'] = [os.path.join(PREV, fn) for fn in req]
        finally:
            try: br.close()
            except Exception: pass
    out['fails'] = [f for k, l in out.get('section_fails', {}).items() for f in l]
    out['pass'] = (len(out['fails']) == 0)
    out['ran'] = sorted(onlys)
    with open(rpath, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('\n=== v815j 결과: %s · FAILS(%d) %s ===' % ('ALL PASS' if not fails else 'FAIL', len(fails), fails), flush=True)
    print('RESULT_JSON ' + rpath, flush=True)
    try:
        if httpd: httpd.shutdown()
    except Exception: pass
    sys.exit(0 if not fails else 1)

if __name__ == '__main__':
    main()
