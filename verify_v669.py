#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v669 검증 — 국토교통부 공식 「차량 견인·구난 운임 요금 표준계산서」 양식
   python3 verify_v669.py
   · 393×852 모바일 화면 + 생성된 PNG(1240×1754) 확인
   · 요금계산기 → 공식 양식표 자동 채움 · 자동 계산(윈치 40% · 소계 ①·② · 청구 합계)
   · 직접 수정 시 실시간 재계산 · 긴 글씨 자동 맞춤(잘림 0)
   · 사업자등록증 찍어 채우기(/api/vision 모의) · 우리 사업자 정보 채우기
   · PNG 저장 미리보기 · 손글씨 버튼 · 구난동의서 카메라 인식
   · 레키 명령 구분(세금계산서 / 표준계산서 / 애매한 계산서 되묻기 / 구난동의서)
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v669"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

VISION = {"q": ""}

def route(r):
    u = r.request.url
    if "127.0.0.1" in u:
        return r.continue_()
    if "/api/vision" in u:
        try:
            body = json.loads(r.request.post_data or "{}")
            VISION["q"] = body.get("q", "")
            VISION["mode"] = body.get("mode", "")
        except Exception:
            pass
        if VISION.get("mode") == "handwrite":
            txt = "사고 차량 12가3456 차주 홍길동 안산시 부곡동 구난차량 88가7777 요금 30만원 특이사항 차주 협의"
            return r.fulfill(status=200, content_type="application/json",
                             body=json.dumps({"ok": True, "result": {"handwriting": txt}}))
        if "사업자등록증" in VISION["q"]:
            ans = ("등록번호: 348-12-03479\n상호: 렉카연대 긴급출동 서비스\n대표자: 목인수\n"
                   "사업장소재지: 경기도 안산시 상록구 정재로1길 14, 402호\n업태: 정보통신업\n종목: 응용 소프트웨어 개발 및 공급업")
        else:
            ans = "자동차등록번호: 12가3456\n차명: 포터2\n소유자: 김철수"
        return r.fulfill(status=200, content_type="application/json",
                         body=json.dumps({"ok": True, "result": {"answer": ans}}))
    return r.abort()

def new_page(p):
    b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
                        has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("**/*", route)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3000)
    pg.evaluate("()=>{try{var p=document.getElementById('rk-perm'); if(p) p.remove(); }catch(e){} }")
    return b, pg, errs

def main():
    with sync_playwright() as p:
        b, pg, errs = new_page(p)
        pg.evaluate("()=>{ try{ openCalculator(0); }catch(e){} }")
        pg.wait_for_timeout(1300)

        # ── A. 공식 양식표 1:1 구성 ────────────────────────────────────────
        info = pg.evaluate("""()=>{
          var f=document.getElementById('rk-sf-form'); if(!f) return {none:true};
          var txt=f.innerText.replace(/\\s+/g,'');
          var out=document.getElementById('c-out');
          return {
            title: f.querySelector('.rk-sf-title').innerText.trim(),
            txt: txt,
            oldOut: /표준요금표산출내역/.test(out.innerText),
            acts: Array.from(document.querySelectorAll('.calc-acts button')).map(function(b){return b.textContent.trim();}),
            tools: Array.from(document.querySelectorAll('#c-out .rk-sf-tools button')).map(function(b){return b.textContent.trim();}),
            hw: (function(){var h=document.querySelector('#fold-view .rk-hwbtn'); return h? h.getAttribute('data-rk-hw'):null;})(),
            docW: document.documentElement.scrollWidth, winW: window.innerWidth,
            pngFn: String(window.calcPngCanvas).slice(0,80)
          };
        }""")
        check("공식 양식표 생성", not info.get("none"), info)
        t = info.get("txt", "")
        check("제목 = 차량 견인·구난 운임 요금 표준계산서", info.get("title") == "차량 견인·구난 운임 요금 표준계산서", info.get("title"))
        labels = ["보험사", "접수번호", "피견인차", "견인일자", "차명", "차량번호", "연락처", "공급자", "등록번호", "상호", "대표자",
                  "사업장소재지", "업태", "종목", "견인차", "작업자(운송종사자)명", "견인지", "경유지", "도착지",
                  "견인시작일시", "견인도착일시", "구분", "산출내역", "금액", "비고", "할증적용", "견인운임", "하체작업비",
                  "안전조치비", "할증료", "소계①", "할증미적용", "구난장비사용료", "윈치사용료", "견인장비사용료", "돌리",
                  "보관료", "기타신고요금", "소계②", "청구합계", "소계①+②"]
        miss = [x for x in labels if x not in t]
        check("공식 양식표 항목 42개 모두 존재", len(miss) == 0, miss)
        check("구형 표준요금표 산출 내역 제거", info.get("oldOut") is False)
        check("구형 [표 이미지 보내기] 버튼 제거", "표 이미지 보내기" not in info.get("acts", []), info.get("acts"))
        check("[PNG 이미지 저장] 버튼 라벨", "PNG 이미지 저장" in info.get("acts", []), info.get("acts"))
        check("양식표 도구 버튼 5개", all(x in info.get("tools", []) for x in ["우리 사업자 정보 채우기", "사업자등록증 찍어 채우기", "손글씨", "PNG 이미지 저장", "공유"]), info.get("tools"))
        check("손글씨 버튼(계산기) 연결", info.get("hw") == "calc", info.get("hw"))
        check("가로 넘침 0 (393px)", info.get("docW") == info.get("winW") == 393, [info.get("docW"), info.get("winW")])
        pg.evaluate("()=>{var fb=document.getElementById('fv-body'); var o=document.getElementById('c-out'); fb.scrollTop += o.getBoundingClientRect().top - fb.getBoundingClientRect().top - 70;}")
        pg.wait_for_timeout(350)
        pg.screenshot(path=OUT + "/01_공식양식표_기본.png")

        # ── B. 요금계산기 → 자동 채움 + 자동 계산 ──────────────────────────
        pg.evaluate("""()=>{
          function set(id,v){var e=document.getElementById(id); if(!e) return; e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}
          function chk(id,v){var e=document.getElementById(id); if(!e) return; e.checked=v; e.dispatchEvent(new Event('change',{bubbles:true})); e.dispatchEvent(new Event('input',{bubbles:true}));}
          set('c-model','5톤 메가트럭 | 긴급구난'); set('c-car','12가3456'); set('c-route','평택 → 수원');
          set('c-sec','3'); set('c-km','45'); set('c-load','0'); set('c-hb','1');
          chk('c-night',true); chk('c-holi',true); chk('c-safe',true);
          chk('c-eq-crane',true); set('c-eq-cnt','1'); set('c-eq-hours','0');
          chk('c-eq-win',true); set('c-eq-win-cnt','1'); chk('c-dolly',true);
          set('c-store-days','2'); set('c-store-rate','20000');
          set('c-note','차주 협의 30만원 · 현장 추가 인력 2명 20만원'); set('c-etc-cost','500000');
          set('c-date','2026-12-16'); set('c-time','14:20');
        }""")
        pg.wait_for_timeout(600)
        st = pg.evaluate("""()=>{
          function v(k){var e=document.querySelector('#rk-sf-form [data-sf="'+k+'"]'); return e? (e.type==='checkbox'?e.checked:e.value):null;}
          function o(k){return document.querySelector('#rk-sf-form [data-out="'+k+'"]').textContent;}
          return {tname:v('tname'), tcar:v('tcar'), from:v('from'), to:v('to'), weight:v('weight'), section:v('section'), km:v('km'),
            tow:v('towAmt'), body:v('bodyAmt'), safety:v('safetyAmt'), sur:v('surAmt'), surItems:v('surItems'), surRate:v('surRate'),
            rescue:v('rescueAmt'), rescueTime:v('rescueTime'), winch:v('winchAmt'), winchText:v('winchText'), dolly:v('dollyAmt'),
            store:v('storeAmt'), storeDays:v('storeDays'), etc:v('etcAmt'), etcText:v('etcText'), etcNote:v('etcNote'), towNote:v('towNote'),
            ty:v('ty'), tm:v('tm'), td:v('td'), s1y:v('s1y'), s1h:v('s1h'), s1mi:v('s1mi'),
            sub1:o('sub1'), sub2:o('sub2'), total:o('total')};
        }""")
        check("계산기 → 피견인차·구간·거리·출동유형 자동 채움",
              st["tname"] == "5톤 메가트럭" and st["tcar"] == "12가3456" and st["from"] == "평택" and st["to"] == "수원"
              and st["weight"] == "5" and st["section"].startswith("3구간") and st["km"] == "45" and st["towNote"] == "긴급구난"
              and st["ty"] == "2026" and st["tm"] == "12" and st["td"] == "16" and st["s1y"] == "26" and st["s1h"] == "14" and st["s1mi"] == "20", st)
        check("계산기 금액 자동 채움 (견인운임 271,200 · 하체 66,100 · 안전 15,000 · 할증 211,400)",
              st["tow"] == "271,200" and st["body"] == "66,100" and st["safety"] == "15,000" and st["sur"] == "211,400", st)
        check("구난장비 374,400 · 윈치 40% 자동 149,800 · 돌리 77,000 · 보관 40,000",
              st["rescue"] == "374,400" and st["winch"] == "149,800" and st["dolly"] == "77,000" and st["store"] == "40,000", st)
        check("기타 신고요금 자동 (협의·현장 추가 내역·금액·비고)",
              st["etc"] == "500,000" and "차주 협의" in st["etcText"] and "인력" in st["etcText"] and "고객 협의" in st["etcNote"], st)
        check("소계 ① = 563,700", st["sub1"] == "563,700원", st["sub1"])
        check("소계 ② = 1,141,200", st["sub2"] == "1,141,200원", st["sub2"])
        check("청구 합계 = 1,704,900", st["total"] == "1,704,900원", st["total"])
        pg.evaluate("()=>{var f=document.getElementById('rk-sf-form'); if(f) f.scrollIntoView({block:'start'});}")
        pg.wait_for_timeout(350)
        pg.screenshot(path=OUT + "/02_요금계산기_자동채움.png")
        pg.evaluate("()=>{var fb=document.getElementById('fv-body'); var t=document.querySelector('#rk-sf-form .rk-sf-tbl'); if(t){ var r=t.getBoundingClientRect(); var fr=fb.getBoundingClientRect(); fb.scrollTop += r.top - fr.top - 60; } }")
        pg.wait_for_timeout(350)
        pg.screenshot(path=OUT + "/03_자동계산_표.png")

        # PNG (A4 세로)
        url = pg.evaluate("()=>{try{ return calcPngCanvas().toDataURL('image/png'); }catch(e){ return 'ERR:'+e; }}")
        dims = pg.evaluate("()=>{var c=calcPngCanvas(); return [c.width,c.height];}")
        check("PNG 생성 = 1240×1754 (A4 세로)", url.startswith("data:") and dims == [1240, 1754], dims)
        if url.startswith("data:"):
            open(OUT + "/04_표준계산서_A4.png", "wb").write(base64.b64decode(url.split(",")[1]))

        # ── C. 직접 수정 → 실시간 자동 계산 ───────────────────────────────
        r = pg.evaluate("""()=>{
          function set(k,v){var e=document.querySelector('#rk-sf-form [data-sf="'+k+'"]'); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); }
          function v(k){return document.querySelector('#rk-sf-form [data-sf="'+k+'"]').value;}
          function o(k){return document.querySelector('#rk-sf-form [data-out="'+k+'"]').textContent;}
          set('rescueAmt','500,000');
          var a={winch:v('winchAmt'), sub2:o('sub2')};
          set('etcAmt','100,000');
          var b={sub2:o('sub2'), total:o('total')};
          set('winchAmt','70,000');
          var c={winch:v('winchAmt'), sub2:o('sub2')};
          set('towAmt','300,000'); set('bodyAmt','50,000'); set('safetyAmt','15,000'); set('surAmt','100,000');
          var d={sub1:o('sub1'), sub2:o('sub2'), total:o('total')};
          return {a:a,b:b,c:c,d:d};
        }""")
        check("구난장비 500,000 수정 → 윈치 40% 자동 200,000", r["a"]["winch"] == "200,000", r["a"])
        check("기타 신고요금 100,000 수정 → 소계 ②·합계 재계산", r["b"]["sub2"] == "917,000원" and r["b"]["total"] == "1,480,700원", r["b"])
        check("윈치 직접 수정 70,000 → 그대로 반영", r["c"]["winch"] == "70,000" and r["c"]["sub2"] == "787,000원", r["c"])
        check("할증적용 4항목 수정 → 소계 ① 465,000 · 청구 합계 1,252,000",
              r["d"]["sub1"] == "465,000원" and r["d"]["sub2"] == "787,000원" and r["d"]["total"] == "1,252,000원", r["d"])

        # ── D. 긴 글씨 자동 맞춤(잘림 0) ────────────────────────────────────
        long1 = "경기도 안산시 상록구 정재로1길 14 402호 부곡동 우성스카이빌딩 지하주차장 입구 앞 공영주차장 옆 대형차량 대기 구역"
        long2 = ("차주 협의 30만원 · 현장 추가 인력 2명 20만원 · 추가 장비 투입(윈치 보조 차량 1대) 15만원 · "
                 "크레인 추가 연장 사용 1시간 20만원 · 야간 현장 안전 유도 인력 2명 3시간 12만원 · 적재물 수습 및 폐기물 처리 비용 8만원")
        long3 = "에어공급 및 챔버해제 후 후방 견인 핸들고정작업, 하체 걸림 방지 목재 받침 추가, 차축 고정 및 타이어 안전 점검 포함"
        af = pg.evaluate("""([l1,l2,l3])=>{
          function set(k,v){var e=document.querySelector('#rk-sf-form [data-sf="'+k+'"]'); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); }
          set('saddr',l1); set('etcText',l2); set('bodyText',l3);
          set('tname','5톤 메가트럭 윙바디 냉동탑차 특장차량 대형'); set('sname','렉카연대 긴급출동 서비스 주식회사');
          set('sitem','응용 소프트웨어 개발 및 공급업 · 자동차 견인 및 구난 대행 서비스업');
          var bad=[]; var els=document.querySelectorAll('#rk-sf-form textarea[data-sf], #rk-sf-form input[data-sf]:not([type=checkbox])');
          els.forEach(function(e){ if(e.offsetParent===null) return;
            if(e.tagName==='TEXTAREA'){ if(e.value.length && e.scrollHeight>e.clientHeight+2) bad.push([e.getAttribute('data-sf'),'h',e.scrollHeight,e.clientHeight]); }
            if(e.value.length && e.scrollWidth>e.clientWidth+2) bad.push([e.getAttribute('data-sf'),'w',e.scrollWidth,e.clientWidth]);
          });
          var over=[]; document.querySelectorAll('#rk-sf-form td, #rk-sf-form th').forEach(function(td){ if(td.scrollWidth>td.clientWidth+2) over.push([td.className,td.scrollWidth,td.clientWidth]); });
          return {bad:bad, over:over, bodyFs: parseFloat(getComputedStyle(document.querySelector('#rk-sf-form [data-sf="bodyText"]')).fontSize),
                  etcFs: parseFloat(getComputedStyle(document.querySelector('#rk-sf-form [data-sf="etcText"]')).fontSize),
                  base: parseFloat(document.querySelector('#rk-sf-form [data-sf="bodyText"]').getAttribute('data-base')),
                  docW: document.documentElement.scrollWidth};
        }""", [long1, long2, long3])
        check("긴 글씨 잘림·넘침 0건", len(af["bad"]) == 0 and len(af["over"]) == 0, [af["bad"][:4], af["over"][:4]])
        check("긴 글씨 글씨 크기 자동 축소", af["bodyFs"] < af["base"], [af["bodyFs"], af["base"]])
        check("긴 글씨에도 가로 넘침 0", af["docW"] == 393, af["docW"])
        pg.evaluate("()=>{var fb=document.getElementById('fv-body'); var t=document.querySelector('#rk-sf-form .rk-sf-tbl'); if(t){ var r=t.getBoundingClientRect(); var fr=fb.getBoundingClientRect(); fb.scrollTop += r.top - fr.top - 60; } }")
        pg.wait_for_timeout(350)
        pg.screenshot(path=OUT + "/05_긴글씨_자동맞춤.png")
        u2 = pg.evaluate("()=>{try{ return calcPngCanvas().toDataURL('image/png'); }catch(e){ return 'ERR:'+e; }}")
        d2 = pg.evaluate("()=>{var c=calcPngCanvas(); return [c.width,c.height];}")
        check("긴 글씨 PNG — 너비 1240 유지 · 생성 성공", u2.startswith("data:") and d2[0] == 1240 and d2[1] >= 1754, d2)
        if u2.startswith("data:"):
            open(OUT + "/06_긴글씨_A4.png", "wb").write(base64.b64decode(u2.split(",")[1]))

        # ── E. 사업자등록증 찍어 채우기 · 우리 사업자 정보 채우기 ───────────
        pg.click('#c-out [data-sfa="ourbiz"]')
        pg.wait_for_timeout(250)
        our = pg.evaluate("""()=>{function v(k){return document.querySelector('#rk-sf-form [data-sf="'+k+'"]').value;} return {no:v('sno'),name:v('sname'),ceo:v('sceo'),addr:v('saddr'),type:v('stype'),item:v('sitem')};}""")
        check("우리 사업자 정보 채우기 (348-12-03479 · 렉카연대 긴급출동 서비스 · 정보통신업 · 응용 소프트웨어 개발 및 공급업)",
              our["no"] == "348-12-03479" and our["name"] == "렉카연대 긴급출동 서비스" and our["ceo"] == "목인수"
              and "정재로1길 14" in our["addr"] and our["type"] == "정보통신업" and our["item"] == "응용 소프트웨어 개발 및 공급업", our)
        pg.evaluate("()=>{['sno','sname','sceo','saddr','stype','sitem'].forEach(function(k){document.querySelector('#rk-sf-form [data-sf=\"'+k+'\"]').value='';});}")
        pg.click('#c-out [data-sfa="ocr"]')
        pg.wait_for_timeout(200)
        pg.set_input_files('#rk-sf-cert-gal', '/workspace/documents/사업자등록증_렉카연대_348-12-03479.png')
        pg.wait_for_timeout(1800)
        ocr = pg.evaluate("""()=>{function v(k){return document.querySelector('#rk-sf-form [data-sf="'+k+'"]').value;}
          return {no:v('sno'),name:v('sname'),ceo:v('sceo'),addr:v('saddr'),type:v('stype'),item:v('sitem'), state:(document.getElementById('rk-sf-ocrstate')||{}).textContent};}""")
        check("사업자등록증 찍어 채우기 → 공급자 6칸 자동 채움",
              ocr["no"] == "348-12-03479" and ocr["name"] == "렉카연대 긴급출동 서비스" and ocr["ceo"] == "목인수"
              and "정재로1길 14" in ocr["addr"] and ocr["type"] == "정보통신업" and ocr["item"] == "응용 소프트웨어 개발 및 공급업", ocr)
        check("OCR 질문에 등록번호·상호·대표자·사업장소재지·업태·종목 포함",
              all(x in VISION["q"] for x in ["등록번호", "상호", "대표자", "사업장소재지", "업태", "종목"]), VISION["q"][:80])
        pg.evaluate("()=>{var f=document.getElementById('rk-sf-form'); if(f) f.scrollIntoView({block:'start'});}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + "/07_사업자등록증_채움.png")

        # ── F. PNG 이미지 저장 미리보기 ────────────────────────────────────
        pg.evaluate("()=>{ try{ saveCalcPng(); }catch(e){} }")
        pg.wait_for_timeout(900)
        pv = pg.evaluate("""()=>{var s=document.getElementById('qimg-sheet'); if(!s) return {none:true};
          var im=s.querySelector('img'); var at=document.elementFromPoint(196,300);
          return {shown:!s.hidden, z:getComputedStyle(s).zIndex, img:(im?im.src:'').slice(0,22),
                  onTop: !!(at && s.contains(at)), title:(document.getElementById('qi-title')||{}).textContent,
                  name:(window.quoteImgState||{}).name};}""")
        check("PNG 이미지 저장 → 미리보기 창이 맨 위에 뜸", pv.get("shown") and pv.get("onTop") and pv.get("img", "").startswith("data:image/png"), pv)
        pg.screenshot(path=OUT + "/08_PNG_미리보기.png")
        pg.evaluate("()=>{ try{ closeQuoteImg(); }catch(e){} }")
        pg.wait_for_timeout(300)

        # 내역 복사 텍스트(공식 양식 기준)
        txt = pg.evaluate("()=>calcText()")
        check("복사·문자용 텍스트도 공식 양식 기준", "차량 견인·구난 운임 요금 표준계산서" in txt and "청구 합계" in txt and "소계 ①" in txt, txt[:80])

        # ── G. 레키 명령 구분 ─────────────────────────────────────────────
        pg.evaluate("""()=>{ window.__calls=[]; window.__orig={t:window.rkTaxOpen,c:window.openCalculator,o:window.openConsent,d:window.rkDocScan};
          window.rkTaxOpen=function(){window.__calls.push('tax');}; window.openCalculator=function(){window.__calls.push('calc');};
          window.openConsent=function(){window.__calls.push('consent');}; window.rkDocScan=function(k){window.__calls.push('hand:'+k);};
          window.say=function(){}; window.addBub=function(){}; window.rkSpeakMark=function(){}; }""")
        expect = {
            "세금계산서": "tax", "세금 계산서": "tax", "부가세": "tax", "홈택스": "tax", "전자세금계산서": "tax",
            "표준계산서": "calc", "표준요금표": "calc", "요금계산서": "calc", "운임계산서": "calc", "운임요금표": "calc",
            "국토부 요금표": "calc", "국토부 계산서": "calc", "견인 요금표": "calc", "견인 계산서": "calc",
            "차량 견인 요금표": "calc", "구난 요금표": "calc", "구난 계산서": "calc", "견인 구난 요금표": "calc",
            "견인비 얼마야": "calc", "청구서 양식 열어": "calc", "표준 게산서": "calc", "구난 요금포": "calc",
            "차량 견인 구난 운임 요금 표준 계산서": "calc",
            "사진 찍어서 표준요금표에 넣어": "hand:calc", "손글씨 요금표에 등록해": "hand:calc", "종이 계산서 옮겨 적어": "hand:calc",
            "동의서": "consent", "구난동의서": "consent", "견인동의서": "consent", "구난 견인 동의서": "consent",
            "작업동의서": "consent", "군한동의서": "consent", "군한 동의서": "consent", "군환동": "consent", "구남동의서": "consent",
        }
        badr = []
        for ph, want in expect.items():
            got = pg.evaluate("""(ph)=>{ window.__calls=[]; var r=window.rkSmartCmd(ph,'verify'); var d=document.getElementById('rk-docpick'); if(d) d.remove();
                                     return {r:r, calls:window.__calls.slice()}; }""", ph)
            if not got["r"] or got["calls"] != [want]:
                badr.append([ph, want, got])
        check("레키 명령 구분 (%d개 문구)" % len(expect), len(badr) == 0, badr[:5])
        amb = ["계산서 열어", "계산서에 옮겨 적어", "계산서 써 줘"]
        bad_amb = []
        for ph in amb:
            got = pg.evaluate("""(ph)=>{ window.__calls=[]; var r=window.rkSmartCmd(ph,'verify');
                var d=document.getElementById('rk-docpick'); var txt=d? d.innerText.replace(/\\s+/g,' '):'';
                if(d) d.remove(); return {r:r, calls:window.__calls.slice(), sheet: !!d, txt:txt}; }""", ph)
            if not (got["r"] and got["sheet"] and not got["calls"] and "세금계산서(홈택스용)" in got["txt"] and "차량 견인·구난 운임 요금 표준계산서" in got["txt"] and "어느 쪽으로 열어 드릴까요" in got["txt"]):
                bad_amb.append([ph, got])
        check("애매한 '계산서'는 세금/표준 두 선택지로 되묻기", len(bad_amb) == 0, bad_amb[:3])
        # 되묻기 시트에서 표준계산서 선택 → 열림
        pick = pg.evaluate("""()=>{ window.__calls=[]; window.rkSmartCmd('계산서 열어','verify');
            var d=document.getElementById('rk-docpick'); if(!d) return {none:true};
            d.querySelector('[data-dp="std"]').click(); return {calls:window.__calls.slice(), sheet: !!document.getElementById('rk-docpick')}; }""")
        check("되묻기 → [차량 견인·구난 운임 요금 표준계산서] 선택 시 계산기 열림", pick.get("calls") == ["calc"] and pick.get("sheet") is False, pick)
        pick2 = pg.evaluate("""()=>{ window.__calls=[]; window.rkSmartCmd('계산서 열어','verify');
            var d=document.getElementById('rk-docpick'); if(!d) return {none:true};
            d.querySelector('[data-dp="tax"]').click(); return {calls:window.__calls.slice(), sheet: !!document.getElementById('rk-docpick')}; }""")
        check("되묻기 → [세금계산서] 선택 시 세금계산서 열림", pick2.get("calls") == ["tax"] and pick2.get("sheet") is False, pick2)

        # ── H. 구난동의서 — 사업자등록증·자동차등록증·손글씨 사진 인식 ───────
        pg.evaluate("""()=>{ window.rkTaxOpen=window.__orig.t; window.openCalculator=window.__orig.c; window.openConsent=window.__orig.o; window.rkDocScan=window.__orig.d; }""")
        pg.evaluate("()=>{ try{ openConsent(); }catch(e){} }")
        pg.wait_for_timeout(900)
        ct = pg.evaluate("""()=>{var b=document.getElementById('consent-box'); var fv=document.getElementById('fold-view');
          var t=b? b.querySelector('.rk-cn-ocrtools'):null; var hw=document.querySelector('#fold-view .rk-hwbtn');
          return {vis:!!(fv&&!fv.hidden&&fv.contains(b)), tools:!!t,
                  btns: t? Array.from(t.querySelectorAll('button')).map(function(x){return x.textContent.trim();}):[],
                  hw: hw? hw.getAttribute('data-rk-hw'):null};}""")
        check("구난동의서 탭에 사진 인식 도구 3개 + 손글씨 버튼", ct.get("vis") and ct.get("tools") and "사업자등록증 찍어 채우기" in ct.get("btns", []) and "자동차등록증 찍어 채우기" in ct.get("btns", []) and "손글씨·문서 사진으로 채우기" in ct.get("btns", []) and ct.get("hw") == "consent", ct)
        pg.click('[data-cnocr="biz"]'); pg.click('[data-cnocr="biz-alb"]')
        pg.set_input_files('#rk-cn-cert-gal', '/workspace/documents/사업자등록증_렉카연대_348-12-03479.png')
        pg.wait_for_timeout(1800)
        cb = pg.evaluate("""()=>{function v(id){var e=document.getElementById(id);return e?e.value:null;} return {name:v('bz3-name'),no:v('bz3-no'),ceo:v('bz3-ceo'),addr:v('bz3-addr'),type:v('bz3-type'),item:v('bz3-item')};}""")
        check("구난동의서 사업자등록증 OCR → 업체 정보 채움", cb["no"] == "348-12-03479" and cb["name"] == "렉카연대 긴급출동 서비스" and cb["type"] == "정보통신업" and cb["item"] == "응용 소프트웨어 개발 및 공급업", cb)
        pg.click('[data-cnocr="car"]'); pg.click('[data-cnocr="car-alb"]')
        pg.set_input_files('#rk-cn-car-gal', '/workspace/documents/사업자등록증_렉카연대_348-12-03479.png')
        pg.wait_for_timeout(1800)
        cc = pg.evaluate("""()=>{function v(id){var e=document.getElementById(id);return e?e.value:null;} return {car:v('cn-car'),owner:v('cn-owner')};}""")
        check("구난동의서 자동차등록증 OCR → 사고 차량·차주 채움", cc["car"] == "12가3456" and cc["owner"] == "김철수", cc)
        pg.evaluate("()=>{ try{ window.rkDocScan('consent'); }catch(e){} }")
        pg.wait_for_timeout(400)
        sc = pg.evaluate("""()=>{var d=document.getElementById('rkd-scan'); return {shown:!!(d&&!d.hidden), ttl:(document.getElementById('rkscan-ttl')||{}).textContent,
          fill: Array.from(document.querySelectorAll('#rkscan-fill [data-fill]')).map(function(x){return x.getAttribute('data-fill');})};}""")
        check("구난동의서 손글씨 창 — '구난동의서' 넣기 버튼 있음", sc.get("shown") and "consent" in sc.get("fill", []) and "구난동의서" in (sc.get("ttl") or ""), sc)
        pg.set_input_files('#rkscan-file-gal', '/workspace/documents/사업자등록증_렉카연대_348-12-03479.png')
        pg.wait_for_timeout(1500)
        pg.evaluate("()=>{ var b=document.querySelector('#rkscan-fill [data-fill=\"consent\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(1800)
        ch = pg.evaluate("""()=>{function v(id){var e=document.getElementById(id);return e?e.value:null;} return {car:v('cn-car'),owner:v('cn-owner'),truck:v('cn-truck'),total:v('cs-total'),fee:(v('cs-fee')||'').slice(0,40)};}""")
        check("구난동의서 손글씨 사진 → 각 칸 자동 채움", "12가3456" in (ch.get("car") or "") and "홍길동" in (ch.get("owner") or "") and "88가7777" in (ch.get("truck") or "") and str(ch.get("total")) == "300000", ch)
        pg.screenshot(path=OUT + "/09_구난동의서_자동인식.png")

        check("pageerror 0건", len(errs) == 0, errs[:3])
        b.close()

    srv.shutdown()
    print()
    if FAIL:
        print("FAILED %d:" % len(FAIL))
        for f in FAIL:
            print("  -", f)
        return 1
    print("ALL PASS — 스크린샷과 PNG: %s" % OUT)
    return 0

if __name__ == "__main__":
    sys.exit(main())
