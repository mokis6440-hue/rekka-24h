#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v674 검증 — 만능카메라 통일 · 스카이블루 전면 교체 · 한 줄 요약 접이식 문서
   python3 verify_v674.py
   · 393×852 모바일에서 계산기 · 구난동의서 · 세금계산서 · 내 차 등록 확인
   · [만능카메라] 단일 버튼 · 상단 바 깨끗 · 스캔 창 제목/안내
   · 분홍/주황/보라/노랑 구형 색 0건(세금계산서 공급자 표준 빨강만 예외)
   · 한 줄 요약 접이식 목록 기본 접힘 · 요약값 실시간 갱신 · 펼침
   · 표준계산서 (구간: …) 닫는 괄호 줄바꿈 정리
   · "손글씨" 말·글 명령 그대로 동작
"""
import functools
import http.server
import json
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v674"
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

def route(r):
    u = r.request.url
    if "127.0.0.1" in u:
        return r.continue_()
    if "/api/vision" in u:
        return r.fulfill(status=200, content_type="application/json",
                         body=json.dumps({"ok": True, "result": {"handwriting": "테스트"}}))
    return r.abort()

LEGACY_JS = r"""
(rootSel) => {
  function rgb(s){var m=String(s).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m?[+m[1],+m[2],+m[3]]:null;}
  function legacy(c){ if(!c) return null; var r=c[0],g=c[1],b=c[2];
    if(r===0&&g===0&&b===0) return null;
    if(r>180 && r-g>60 && b>60 && b-g>0) return 'pink';
    if(r>200 && g<110 && b<170 && r-g>90) return 'rose';
    if(r>120 && r-b>70 && g>40 && g<200 && r>=g && g>=b && Math.abs(r-g)<120) return 'orange';
    if(r>90 && r<=190 && g<130 && b<80 && r>=g && g>=b) return 'brown';
    if(b>170 && r>120 && g<150 && b-g>60 && r-g>30) return 'purple';
    if(r>200 && g>170 && b<120) return 'yellow';
    if(g>110 && g-r>50 && g-b>30) return 'green';
    return null; }
  function vis(e){var r=e.getBoundingClientRect(); var c=getComputedStyle(e); return !e.hidden && r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden';}
  var roots=[]; document.querySelectorAll(rootSel).forEach(function(e){ if(vis(e)) roots.push(e); });
  var hits=[];
  roots.forEach(function(root){
    [root].concat(Array.from(root.querySelectorAll('*'))).forEach(function(e){
      if(!vis(e)) return;
      if(e.closest('.txf-party.sup') || e.classList.contains('txf-party') || e.classList.contains('txf-vhdr')) return; /* 국세청 표준 공급자 빨강 */
      var c=getComputedStyle(e);
      [['color',c.color],['bg',c.backgroundColor],['bgi',c.backgroundImage],['bd',c.borderTopColor],['bdl',c.borderLeftColor]].forEach(function(p){
        var v=p[1]; if(!v||v==='none') return;
        (v.match(/rgba?\([^)]+\)/g)||[]).forEach(function(col){ var k=legacy(rgb(col)); if(k) hits.push([k, root.id, e.tagName+'.'+(typeof e.className==='string'?e.className.split(' ').slice(0,2).join('.'):''), p[0], col]); });
      });
    });
  });
  return hits.slice(0, 30);
}
"""

with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
                        has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("**/*", route)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3500)
    pg.evaluate("()=>{try{var p=document.getElementById('rk-perm'); if(p) p.remove(); }catch(e){} }")

    # ── A. 예상 견인요금 계산기 ─────────────────────────────────────────
    pg.evaluate("()=>{try{openCalculator(0);}catch(e){}}")
    pg.wait_for_timeout(1500)
    info = pg.evaluate("""()=>{
      var fv=document.getElementById('fold-view'); var body=document.getElementById('fv-body');
      var tools=Array.from(document.querySelectorAll('#c-out .rk-sf-tools button')).map(function(b){return b.textContent.trim();});
      var mc=document.querySelector('#c-out [data-sfa="hand"]');
      var secs=Array.from(document.querySelectorAll('#calc-box details.rk-sec, #calc-box #calc-dist-box, #calc-box #calc-biz-bar')).filter(function(d){return d.offsetParent!==null || d.getBoundingClientRect().width>0;}).map(function(d){return {id:d.id,open:d.open,t:(d.querySelector('.rf-ttl')||d.querySelector('.cb-ttl')||{}).textContent,s:(d.querySelector('.rf-sum')||d.querySelector('.cb-val')||{}).textContent};});
      var paper=document.getElementById('rk-sf-form').getBoundingClientRect();
      var tr=document.querySelector('#c-out .rk-sf-tools').getBoundingClientRect();
      return {barTxt: fv.querySelector('.fv-bar').innerText.replace(/\\s+/g,' ').trim(),
        barBg: getComputedStyle(fv.querySelector('.fv-bar')).backgroundImage,
        fbBg: getComputedStyle(fv.querySelector('.sheet-fb')).backgroundImage,
        fbColor: getComputedStyle(fv.querySelector('.sheet-fb')).color,
        hwbtns: fv.querySelectorAll('.rk-hwbtn').length, tools: tools,
        mcText: mc? mc.textContent.trim():'', mcIcon: mc? (mc.querySelector('use').getAttribute('href')):'',
        secs: secs, scrollH: body.scrollHeight, clientH: body.clientHeight,
        paperTop: Math.round(paper.top), toolsTop: Math.round(tr.top), winH: window.innerHeight};
    }""")
    check("계산기 상단 바 = [← 이전으로] · 제목 · [닫기] 만 (손글씨 중복 0)", info["barTxt"] == "← 이전으로 예상 견인요금 계산기 닫기" and info["hwbtns"] == 0, info["barTxt"])
    check("계산기 상단 바 스카이블루", "rgb(239, 246, 255)" in info["barBg"], info["barBg"][:60])
    check("하단 피드백 줄 스카이블루", "rgb(239, 246, 255)" in info["fbBg"], info["fbBg"][:60])
    check("계산기 도구 줄 [만능카메라] (카메라 아이콘)", info["mcText"] == "만능카메라" and info["mcIcon"] == "#i-camera" and info["tools"].count("만능카메라") == 1, [info["mcText"], info["mcIcon"], info["tools"]])
    check("도구 버튼 5개 유지", all(x in info["tools"] for x in ["우리 사업자 정보 채우기", "사업자등록증 찍어 채우기", "PNG 이미지 저장", "공유"]), info["tools"])
    by_id = {s["id"]: s for s in info["secs"]}
    check("한 줄 요약 접이식 목록 기본 접힘 (음성·거리·조건·할증·안내·사업자·홈택스·유의)",
          all(k in by_id for k in ["rf-sec-voice", "calc-dist-box", "rf-sec-cond", "rf-sec-extra", "rf-sec-hint", "calc-biz-bar", "rf-sec-htx", "rf-sec-warn"])
          and all(not by_id[k]["open"] for k in ["rf-sec-voice", "calc-dist-box", "rf-sec-cond", "rf-sec-extra", "rf-sec-hint", "calc-biz-bar", "rf-sec-htx", "rf-sec-warn"]),
          [(s["id"], s["open"]) for s in info["secs"]])
    check("빠른 선택 접힘 + 제목 '빠른 선택 · 차종·구간·적재·할증'", by_id.get("rf-sec-quick", {}).get("open") is False and by_id.get("rf-sec-quick", {}).get("t") == "빠른 선택 · 차종·구간·적재·할증", by_id.get("rf-sec-quick"))
    check("요약값 표시 (조건 · 거리 · 사업자 · 홈택스)", "1구간" in by_id["rf-sec-cond"]["s"] and "10km" in by_id["rf-sec-cond"]["s"] and "72,200원" in by_id["rf-sec-cond"]["s"]
          and "10km" in by_id["calc-dist-box"]["s"] and by_id["calc-biz-bar"]["s"] == "미입력" and "72,200원" in by_id["rf-sec-htx"]["s"],
          [by_id["rf-sec-cond"]["s"], by_id["calc-dist-box"]["s"], by_id["calc-biz-bar"]["s"], by_id["rf-sec-htx"]["s"]])
    check("접힌 첫 화면 스크롤 대폭 단축 (3751 → 1400 내외)", info["scrollH"] < 1600, info["scrollH"])
    check("핵심 버튼·표준계산서 본문이 첫 화면에 (스크롤 없이)", info["toolsTop"] < 705 and info["paperTop"] < 705, [info["toolsTop"], info["paperTop"]])
    pg.screenshot(path=OUT + "/verify_01_계산기_접힘.png")
    leak = pg.evaluate(LEGACY_JS, "#fold-view")
    check("계산기 구형 분홍/주황/보라/노랑 0건", len(leak) == 0, leak[:6])

    # 펼친 화면
    pg.evaluate("()=>{Array.from(document.querySelectorAll('#calc-box details.rk-sec, #calc-box #calc-dist-box')).forEach(function(d){d.open=true;});}")
    pg.wait_for_timeout(350)
    pg.screenshot(path=OUT + "/verify_02_계산기_펼침.png")

    # 표준계산서 (구간: … ) 줄바꿈
    wrap = pg.evaluate("""()=>{var s=document.querySelector('.rk-sf-secline'); var kids=Array.from(s.children).map(function(k){var r=k.getBoundingClientRect(); return {t:k.textContent.trim().slice(0,16), y:Math.round(r.top), x:Math.round(r.left), w:Math.round(r.width)};});
      var rp=kids[kids.length-1]; var lb=kids[0]; return {kids:kids, sameLine: Math.abs(rp.y-lb.y) <= 2, txt:s.textContent.replace(/\\s+/g,' ').trim()};}""")
    check("(구간: …) 닫는 괄호가 같은 줄에", wrap["sameLine"] and wrap["txt"].startswith("(구간 :") and wrap["txt"].endswith(")"), wrap)
    pg.evaluate("()=>{var fb=document.getElementById('fv-body'); var t=document.querySelector('#rk-sf-form .rk-sf-wline'); if(t){var r=t.getBoundingClientRect(), fr=fb.getBoundingClientRect(); fb.scrollTop += r.top - fr.top - 80;} }")
    pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + "/verify_03_표준계산서_구간줄.png")

    # 요약값 실시간 갱신
    pg.evaluate("()=>{document.getElementById('rf-sec-cond').open=true; var k=document.getElementById('c-km'); k.value='25'; k.dispatchEvent(new Event('input',{bubbles:true})); k.dispatchEvent(new Event('change',{bubbles:true}));}")
    pg.wait_for_timeout(600)
    c1 = pg.evaluate("()=>[document.querySelector('#rf-sec-cond .rf-sum').textContent, document.querySelector('#rk-sf-form [data-sf=towAmt]').value]")
    check("km 25 입력 → 요약·금액 실시간 갱신 (107,400원)", "25km" in c1[0] and "107,400원" in c1[0] and c1[1] == "107,400", c1)
    pg.evaluate("()=>{document.getElementById('rf-sec-quick').open=true; var c=Array.from(document.querySelectorAll('#c-quick .pfq-chip')).find(function(x){return x.textContent.trim()==='5톤';}); if(c)c.click();}")
    pg.wait_for_timeout(500)
    c2 = pg.evaluate("()=>[document.querySelector('#rf-sec-cond .rf-sum').textContent, document.querySelector('#rf-sec-quick .rf-sum').textContent]")
    check("빠른 선택 5톤 → 3구간 · 요약 갱신", "3구간" in c2[0] and c2[1] == "5톤", c2)

    # 만능카메라 클릭 → 스캔 창
    pg.evaluate("()=>{document.querySelector('#c-out [data-sfa=hand]').click();}")
    pg.wait_for_timeout(500)
    scan = pg.evaluate("""()=>{var s=document.getElementById('rkd-scan'); return {shown: s&&!s.hidden, ttl:(document.getElementById('rkscan-ttl')||{}).textContent, sub:(document.getElementById('rkscan-sub')||{}).textContent, state:(document.getElementById('rkscan-state')||{}).textContent};}""")
    check("만능카메라 누르면 스캔 창 제목 = '만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력'",
          scan["shown"] and scan["ttl"] == "만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력", scan)
    check("스캔 창 안내에도 만능카메라·사업자등록증·자동차등록증·손글씨·종이문서 표기",
          all(x in (scan["sub"] + scan["state"]) for x in ["사업자등록증", "자동차등록증", "손글씨", "종이문서"]), scan["sub"])
    pg.screenshot(path=OUT + "/verify_04_만능카메라_스캔창.png")
    pg.evaluate("()=>{try{rkDocScanClose();}catch(e){}}")
    pg.wait_for_timeout(250)

    # 말·글 "손글씨" 명령 유지
    v = pg.evaluate("()=>{var a=rkDocScanVoice('손글씨 옮겨줘'); var s=document.getElementById('rkd-scan'); var r=[a, s&&!s.hidden]; try{rkDocScanClose();}catch(e){} return r;}")
    check("말·글 '손글씨' 명령 그대로 동작", v == [True, True], v)
    pg.evaluate("()=>{try{rkCloseAll();}catch(e){}}")
    pg.wait_for_timeout(500)

    # ── B. 구난동의서 ───────────────────────────────────────────────────
    pg.evaluate("()=>{try{openConsent();}catch(e){}}")
    pg.wait_for_timeout(1400)
    ci = pg.evaluate("""()=>{var fv=document.getElementById('fold-view'); var body=document.getElementById('fv-body');
      var secs=Array.from(document.querySelectorAll('#consent-box details.rk-sec')).map(function(d){return {id:d.id,open:d.open,t:(d.querySelector('.rf-ttl')||{}).textContent,s:(d.querySelector('.rf-sum')||{}).textContent};});
      var sign=document.getElementById('cs-sign').getBoundingClientRect(); var acts=document.querySelector('#consent-box .cs-acts').getBoundingClientRect();
      return {panel: fv.getAttribute('data-panel'), barBg: getComputedStyle(fv.querySelector('.fv-bar')).backgroundImage, hwbtns: fv.querySelectorAll('.rk-hwbtn').length,
        mc: Array.from(document.querySelectorAll('#consent-box .rk-mc-btn')).map(function(b){return b.textContent.trim();}),
        secs: secs, scrollH: body.scrollHeight, clientH: body.clientHeight, signBottom: Math.round(sign.bottom), actsBottom: Math.round(acts.bottom), winH: window.innerHeight};}""")
    check("구난동의서 상단 바 스카이블루 · 손글씨 중복 0", "rgb(239, 246, 255)" in ci["barBg"] and ci["hwbtns"] == 0, [ci["barBg"][:50], ci["hwbtns"]])
    check("구난동의서 [만능카메라] 버튼", ci["mc"] == ["만능카메라"], ci["mc"])
    check("구난동의서 한 줄 요약 접이식 8개 기본 접힘",
          len(ci["secs"]) >= 8 and all(not s["open"] for s in ci["secs"])
          and all(any(s["id"] == k for s in ci["secs"]) for k in ["rf-sec-cn-lead", "rf-sec-cn-voice", "rf-sec-cn-info", "rf-sec-cn-biz", "rf-sec-cn-fee", "rf-sec-cn-note", "rf-sec-cn-agree", "rf-sec-cn-rec"]),
          [(s["id"], s["open"]) for s in ci["secs"]])
    check("구난동의서 접힌 화면 스크롤 없음 (2156 → 화면 안)", ci["scrollH"] <= ci["clientH"] + 2, [ci["scrollH"], ci["clientH"]])
    check("서명·구난동의서 PNG 버튼 첫 화면에", ci["signBottom"] <= ci["winH"] - 120 and ci["actsBottom"] <= ci["winH"] - 120, [ci["signBottom"], ci["actsBottom"]])
    pg.screenshot(path=OUT + "/verify_05_구난동의서_접힘.png")
    leak = pg.evaluate(LEGACY_JS, "#fold-view")
    check("구난동의서 구형 분홍/주황/보라/노랑 0건", len(leak) == 0, leak[:6])
    pg.evaluate("()=>{Array.from(document.querySelectorAll('#consent-box details.rk-sec')).forEach(function(d){d.open=true;});}")
    pg.wait_for_timeout(350)
    pg.screenshot(path=OUT + "/verify_06_구난동의서_펼침.png")
    pg.evaluate("()=>{try{rkCloseAll();}catch(e){}}")
    pg.wait_for_timeout(500)

    # ── C. 세금계산서 발행 도우미 ─────────────────────────────────────────
    pg.evaluate("()=>{try{rkTaxOpen(null);}catch(e){}}")
    pg.wait_for_timeout(1300)
    ti = pg.evaluate("""()=>{var body=document.getElementById('rkd-tax-body'); var sh=body.querySelector('.txf-sheet').getBoundingClientRect();
      var secs=Array.from(body.querySelectorAll('details.rk-sec')).map(function(d){return {id:d.id,open:d.open};});
      var btns=Array.from(body.querySelectorAll('.rkd-btns button')).filter(function(b){return b.offsetParent!==null;}).map(function(b){return b.textContent.trim();});
      return {panelHidden: document.getElementById('rkd-tax').hidden, hwbtns: document.querySelectorAll('#rkd-tax .rk-hwbtn').length,
        mc: Array.from(body.querySelectorAll('.rk-mc-btn')).map(function(b){return b.textContent.trim();}), secs: secs, btns: btns.slice(0,6),
        sheetTop: Math.round(sh.top), scrollH: body.scrollHeight, clientH: body.clientHeight};}""")
    check("세금계산서 손글씨 중복 0 · [만능카메라] 1개", ti["hwbtns"] == 0 and ti["mc"] == ["만능카메라"], [ti["hwbtns"], ti["mc"]])
    check("세금계산서 한 줄 요약 3개 기본 접힘", len(ti["secs"]) == 3 and all(not s["open"] for s in ti["secs"]), ti["secs"])
    check("세금계산서 실행 버튼·표가 첫 화면에", ti["sheetTop"] < 400 and "만능카메라" in ti["btns"] and "전체 복사" in ti["btns"] and "홈택스 바로 열기" in ti["btns"], [ti["sheetTop"], ti["btns"]])
    pg.screenshot(path=OUT + "/verify_07_세금계산서_접힘.png")
    leak = pg.evaluate(LEGACY_JS, "#rkd-tax")
    check("세금계산서 구형 색 0건 (공급자 표준 빨강만 유지)", len(leak) == 0, leak[:6])
    pg.evaluate("()=>{Array.from(document.querySelectorAll('#rkd-tax-body details.rk-sec')).forEach(function(d){d.open=true;});}")
    pg.wait_for_timeout(350)
    pg.screenshot(path=OUT + "/verify_08_세금계산서_펼침.png")
    pg.evaluate("()=>{try{rkCloseAll();}catch(e){}}")
    pg.wait_for_timeout(500)

    # ── D. 내 차 등록 ────────────────────────────────────────────────────
    pg.evaluate("()=>{try{openCustReg();}catch(e){}}")
    pg.wait_for_timeout(1300)
    cri = pg.evaluate("""()=>{var sh=document.getElementById('customer-reg-sheet');
      return {hwbtns: sh.querySelectorAll('.rk-hwbtn').length, mc: Array.from(sh.querySelectorAll('.rk-mc-btn')).map(function(b){return b.textContent.trim();}),
        secs: Array.from(sh.querySelectorAll('details.rk-sec')).map(function(d){return {id:d.id,open:d.open,s:(d.querySelector('.rf-sum')||{}).textContent};}),
        sub: sh.querySelector('.cr-tab.on') ? getComputedStyle(sh.querySelector('.cr-tab.on')).color : ''};}""")
    check("내 차 등록 손글씨 중복 0 · [만능카메라]", cri["hwbtns"] == 0 and cri["mc"] == ["만능카메라"], [cri["hwbtns"], cri["mc"]])
    check("내 차 등록 접이식 3개 기본 접힘 (4면 사진 · 음성 · 긴급출동)", len(cri["secs"]) == 3 and all(not s["open"] for s in cri["secs"]), cri["secs"])
    pg.screenshot(path=OUT + "/verify_09_내차등록_접힘.png")
    leak = pg.evaluate(LEGACY_JS, "#customer-reg-sheet")
    check("내 차 등록 구형 색 0건", len(leak) == 0, leak[:6])

    check("pageerror 0건", len(errs) == 0, errs[:5])
    b.close()

srv.shutdown()
print("")
if FAIL:
    print("FAILED %d" % len(FAIL))
    for f in FAIL:
        print(" -", f)
    raise SystemExit(1)
print("ALL PASS")
