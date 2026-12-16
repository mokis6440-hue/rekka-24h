#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v731 검증 — 「생활편의」 통합 메뉴(운전·차량 7 · 주부·생활·2040·매장 7)
   + "만능" 두 글자 호출 + 레키 눈 크게 + 찍은 사진 위 스캔 레이저

   python3 verify_life_v731.py [local|live] [all|mobile|pc]
     · 로컬 서버(또는 라이브 주소)에서 모바일 393×852 · PC 1280×800 두 화면 검사
     · 메뉴탭(전체 메뉴) [생활편의] 배너 · 사용탭 [생활편의] 줄 · 말로 "생활편의 열어줘"
     · 14가지 기능 화면 열림 · 글자 잘림·가로 넘침·겹침 0 · 콘솔(같은 출처) 오류 0
     · 기능 동작: 증빙 이미지 · 끝말잇기/퀴즈/휴게소 · 가계부 · 응급키트 · 견적 체크 · 검사일 · 주차 메모
       · 저녁 메뉴(요리 PIP 칩) · 약 봉투 큰 글씨 · 가정통신문 · 번역 · 룰렛/밸런스 · 계약서 · 사업자 홍보/마감
     · "만능" → AI 만능카메라(#cam-sheet) + 레키 눈 크게(pope) · 스캔 레이저(#rklz) 캔버스 그림 확인
"""
import functools, http.server, json, os, sys, threading, time, io

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v731"
os.makedirs(OUT, exist_ok=True)
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
WHICH = sys.argv[2] if len(sys.argv) > 2 else "all"
LIVE = "https://mokis6440-hue.github.io/rekka-24h/index.html"

ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"]


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except Exception: pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=HERE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def make_fixture():
    p = os.path.join(OUT, "fixture-photo.png")
    im = Image.new("RGB", (640, 480), "#f8fafc")
    d = ImageDraw.Draw(im)
    d.rectangle([20, 20, 620, 460], outline="#0369a1", width=4)
    for i, y in enumerate(range(70, 420, 44)):
        d.rectangle([50, y, 50 + 220 + (i * 53) % 260, y + 18], fill="#94a3b8")
    d.text((40, 30), "RECEIPT / MENU / PHOTO", fill="#0c4a6e")
    im.save(p)
    return p


FIX = make_fixture()

VISION_ANS = {
    "translate": {"language": "영어", "originalText": "GRILLED CHICKEN 12.000", "translatedText": "숯불 치킨 12,000원"},
    "receipt": '{"date":"2026-12-17","vendor":"부곡주유소","amount":65000,"kind":"주유","memo":"휘발유"}',
    "dinner": "1. 김치찌개 — 묵은지와 돼지고기로.\n2. 계란말이 — 계란과 대파로.\n3. 된장국 — 두부와 애호박으로.\n오늘의 추천: 김치찌개",
    "medicine": "① 약 이름: 타이레놀정\n② 복용법: 1회 1정, 하루 3회, 식후 30분\n③ 주의사항: 아세트아미노펜 성분, 술과 함께 피하세요.",
    "school": "① 준비물: 체육복, 물통\n② 마감일: 12월 20일(월)까지\n③ 금액·계좌: 15,000원 / 농협 123-456\n④ 제출처: 담임선생님께 제출",
    "contract": "① 불리한 조건: 위약금 조항이 과도해 보입니다.\n② 과다 청구: 관리비 항목 확인 필요\n③ 납부 마감일: 12월 25일\n④ 서명 전 확인: 해지 조건을 물어보세요.",
    "ripoff": "① 총평: 전반적으로 적정 범위입니다.\n② 엔진오일 12만원 — 적정\n③ 브레이크 패드 30만원 — 다소 높음\n④ 정비소에 부품 정품 여부를 물어보세요.",
    "promo": "제목: 부곡동 숨은 맛집, 할매순대국\n본문: 국내산 돼지로 끓여 낸 진한 순대국. 24시 포장 가능!\n#부곡동맛집 #순대국 #24시 #포장가능 #할매순대국",
    "close": "① 오늘 매출 합계: 1,250,000원\n② 카드 900,000원 · 현금 250,000원 · 이체 100,000원\n③ 지출·환불: 없음\n④ 특이사항: 없음",
}


def vision_reply(body):
    if str(body.get("mode", "")) == "translate":
        return {"ok": True, "result": VISION_ANS["translate"]}
    q = str(body.get("q", "")) + " " + str(body.get("prompt", ""))
    if "영수증" in q and "JSON" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["receipt"]}}
    if "저녁 메뉴" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["dinner"]}}
    if "약 봉투" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["medicine"]}}
    if "가정통신문" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["school"]}}
    if "계약서" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["contract"]}}
    if "견적서" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["ripoff"]}}
    if "홍보 문구" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["promo"]}}
    if "마감지" in q:
        return {"ok": True, "result": {"answer": VISION_ANS["close"]}}
    return {"ok": True, "result": {"answer": "레키 분석 결과입니다. 사진을 잘 읽었어요."}}


class Checker:
    def __init__(self):
        self.fails = []
        self.notes = []
        self.total = 0
    def ok(self, cond, msg):
        self.total += 1
        if not cond:
            self.fails.append(msg)
        return bool(cond)
    def note(self, m):
        self.notes.append(m)


LAYOUT_JS = r"""()=>{
  const vw = window.innerWidth, vh = window.innerHeight;
  const root = document.getElementById('rkl');
  const card = root.querySelector('.rklh-card');
  const cr = card.getBoundingClientRect();
  const body = document.getElementById('rklh-body');
  const br = body.getBoundingClientRect();
  const vis = el => { if(!el || el.hidden) return false; const cs = getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return false; const r=el.getBoundingClientRect(); return r.width>0 && r.height>0; };
  const out = {vw, vh, card:{x:Math.round(cr.x),y:Math.round(cr.y),w:Math.round(cr.width),h:Math.round(cr.height)},
    bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth, bodyOverflowX: body.scrollWidth - body.clientWidth,
    clipped: [], overflowRight: [], headerOverlap: [], off: []};
  /* 글자 잘림: 보이는 단추·제목·입력칸 */
  const sel = root.querySelectorAll('.rklh-tab, .rklh-fcard, .rklh-btn, .rklh-chip, .rklh-vhead h3, .rklh-ftx b, .rklh-ftx i, .rklh-item .it-tx b, .rklh-tel b');
  sel.forEach(e => {
    if (!vis(e)) return;
    const r = e.getBoundingClientRect();
    if (r.width < 4) return;
    if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) {
      out.clipped.push((e.id || e.className || e.tagName) + '@' + Math.round(r.x) + ',' + Math.round(r.y) + ' ' + e.scrollWidth + '>' + e.clientWidth + '/' + e.scrollHeight + '>' + e.clientHeight);
    }
    if (r.right > vw + 0.5 || r.left < -0.5) out.overflowRight.push((e.id || e.className || e.tagName) + '@' + Math.round(r.left) + '~' + Math.round(r.right));
  });
  /* 헤더 단추 겹침 */
  const hd = root.querySelector('.rklh-hd');
  if (hd) {
    const kids = [...hd.children].filter(vis).map(e => ({id:e.id||e.className, r:e.getBoundingClientRect()}));
    for (let i=0;i<kids.length;i++) for (let j=i+1;j<kids.length;j++) {
      const a=kids[i].r, b=kids[j].r;
      const w=Math.min(a.right,b.right)-Math.max(a.left,b.left), h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if (w>1.5 && h>1.5) out.headerOverlap.push(kids[i].id+'|'+kids[j].id+'='+Math.round(w)+'x'+Math.round(h));
    }
  }
  /* 탭 줄 넘침 */
  const tabs = root.querySelector('.rklh-tabs');
  if (tabs && vis(tabs)) {
    const tr = tabs.getBoundingClientRect();
    tabKids = [...tabs.querySelectorAll('.rklh-tab')].filter(vis).map(e=>{const r=e.getBoundingClientRect(); return {id:e.id, x:r.x, r:r.right, y:r.y, b:r.bottom, sw:e.scrollWidth, cw:e.clientWidth};});
    out.tabs = tabKids;
    for (let i=1;i<tabKids.length;i++) if (tabKids[i].x < tabKids[i-1].r - 1) out.headerOverlap.push('tabs overlap');
  }
  out.hd = (()=>{ try { const h=root.querySelector('.rklh-hd').getBoundingClientRect(); return {x:h.x, y:h.y, w:h.width, h:h.height}; } catch(e){ return null; } })();
  out.title = (root.querySelector('#rklh-ttl')||{}).textContent || '';
  out.cards = root.querySelectorAll('.rklh-fcard').length;
  out.viewHead = (()=>{ try { return (root.querySelector('.rklh-vhead h3')||{}).textContent || ''; } catch(e){ return ''; } })();
  out.tabsHidden = (()=>{ try { return root.querySelector('#rklh-tabs').hidden; } catch(e){ return null; } })();
  return out;
}"""


def run_one(pw, url, name, vp, is_mobile, C):
    tag = name
    b = pw.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport=vp, device_scale_factor=2, is_mobile=is_mobile, has_touch=is_mobile,
                        geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    pageerrs = []
    consoleerr = []
    same_origin = url.split("/index.html")[0]
    pg.on("pageerror", lambda e: pageerrs.append(str(e)[:300]))
    def on_console(m):
        if m.type == "error":
            try:
                loc = (m.location or {}).get("url", "")
            except Exception:
                loc = ""
            if loc.startswith("http://127.0.0.1") or loc.startswith(same_origin):
                consoleerr.append((m.text[:200], loc[:120]))
    pg.on("console", on_console)

    def route_api(route):
        u = route.request.url
        try:
            if "/api/vision" in u:
                body = json.loads(route.request.post_data or "{}")
                route.fulfill(status=200, content_type="application/json", body=json.dumps(vision_reply(body), ensure_ascii=False))
            elif "/api/ai" in u:
                route.fulfill(status=200, content_type="application/json",
                              body=json.dumps({"ok": True, "reply": "레키 답변입니다. 참고 부품값은 8만~12만 원, 공임은 2만~4만 원 정도예요."}, ensure_ascii=False))
            elif "nominatim.openstreetmap.org" in u:
                route.fulfill(status=200, content_type="application/json",
                              body=json.dumps({"display_name": "경기도 안산시 상록구 부곡동 정재로1길 14",
                                               "address": {"city": "경기도 안산시", "suburb": "부곡동", "borough": "상록구", "road": "정재로1길", "house_number": "14"}}, ensure_ascii=False))
            elif "youtube" in u or "googlevideo" in u or "ytimg" in u:
                route.fulfill(status=200, content_type="text/plain", body="")
            else:
                route.continue_()
        except Exception:
            try: route.continue_()
            except Exception: pass

    pg.route("**/api/vision*", route_api)
    pg.route("**/api/ai*", route_api)
    pg.route("**nominatim.openstreetmap.org/**", route_api)

    pg.goto(url, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_function("!!(window.RKLIFE731 && window.rkSmartCmd && window.rkSmartCmd.__rkLife731)", timeout=60000)
    pg.wait_for_timeout(3500)
    # 첫 방문 권한 안내 창(rk-perm)은 [나중에 할게요]로 닫고 진행한다
    def dismiss_perm():
        try:
            b = pg.query_selector("#rkp-later")
            if b:
                b.click()
                pg.wait_for_timeout(250)
        except Exception:
            pass
    dismiss_perm()
    pg.wait_for_timeout(200)

    def ev(js):
        return pg.evaluate(js)

    # ── 1. 허브 열기 (메뉴탭 배너 자리 포함) ────────────────────────────────
    ev("(()=>{ try { if(window.rkGateHide) window.rkGateHide(); }catch(e){} if(window.rkAppsOpen) window.rkAppsOpen(); })()")
    pg.wait_for_timeout(500)
    has_banner = ev("!!document.getElementById('rka-life')")
    C.ok(has_banner, tag + ": 전체 메뉴에 생활편의 배너(#rka-life) 없음")
    if has_banner:
        pg.evaluate("document.getElementById('rka-life').click()")
        pg.wait_for_timeout(500)
    opened = ev("!document.getElementById('rkl').hidden")
    C.ok(opened, tag + ": 생활편의 허브가 안 열림")
    L = ev(LAYOUT_JS)
    C.ok(L["bodyOverflowX"] <= 1, tag + ": 허브 가로 넘침 " + str(L["bodyOverflowX"]))
    C.ok(not L["clipped"], tag + ": 허브 글자 잘림 " + str(L["clipped"][:4]))
    C.ok(not L["headerOverlap"], tag + ": 헤더 겹침 " + str(L["headerOverlap"]))
    C.ok(L["cards"] == 7, tag + ": 운전·차량 카드 수 " + str(L["cards"]))
    if name == "pc":
        C.ok(abs(L["card"]["w"] - 920) <= 2, tag + ": PC 허브 카드 폭 " + str(L["card"]["w"]))
        C.ok(0 <= L["card"]["x"] and L["card"]["x"] + L["card"]["w"] <= vp["width"], tag + ": PC 허브 카드가 화면 밖")
    pg.screenshot(path=os.path.join(OUT, "%s-01-hub-drive.png" % tag))

    # 주부·생활 탭
    pg.click("#rklh-tab-home")
    pg.wait_for_timeout(350)
    L2 = ev(LAYOUT_JS)
    C.ok(L2["cards"] == 7, tag + ": 주부·생활 카드 수 " + str(L2["cards"]))
    C.ok(not L2["clipped"], tag + ": 주부·생활 글자 잘림 " + str(L2["clipped"][:4]))
    C.ok(not L2["headerOverlap"], tag + ": 주부·생활 탭 겹침 " + str(L2["headerOverlap"]))
    pg.screenshot(path=os.path.join(OUT, "%s-02-hub-home.png" % tag))

    # ── 2. 14개 기능 화면 열림 + 레이아웃 ────────────────────────────────────
    FEATS = ["proof", "sleep", "ledger", "sos", "ripoff", "inspect", "pillar",
             "dinner", "medicine", "school", "translate", "roulette", "contract", "biz"]
    for k in FEATS:
        r = ev("(()=>{ try { window.RKLIFE731.feature('%s'); return true; } catch(e){ return String(e); } })()" % k)
        pg.wait_for_timeout(260)
        C.ok(r is True, tag + ": 기능 열기 실패 " + k + " " + str(r))
        Lf = ev(LAYOUT_JS)
        C.ok(Lf["tabsHidden"] is True, tag + ": 기능 화면에서 탭이 안 숨음 " + k)
        C.ok(Lf["viewHead"] != "", tag + ": 기능 화면 제목 없음 " + k)
        C.ok(Lf["bodyOverflowX"] <= 1, tag + ": 가로 넘침 " + k + " " + str(Lf["bodyOverflowX"]))
        C.ok(not Lf["clipped"], tag + ": 글자 잘림 " + k + " " + str(Lf["clipped"][:4]))
        C.ok(not Lf["headerOverlap"], tag + ": 겹침 " + k + " " + str(Lf["headerOverlap"]))
        C.ok(not Lf["overflowRight"], tag + ": 화면 밖 요소 " + k + " " + str(Lf["overflowRight"][:4]))

    # ── 3. 기능별 동작 ───────────────────────────────────────────────────────
    # ① 접촉사고 증빙
    ev("window.RKLIFE731.feature('proof')"); pg.wait_for_timeout(600)
    addr = ev("(document.getElementById('lf-proof-geo')||{}).textContent || ''")
    C.ok("정재로" in addr or "안산" in addr, tag + ": 증빙 위치 주소 표시 안 됨: " + addr[:60])
    pg.set_input_files("#lf-proof-file-gal", FIX); pg.wait_for_timeout(500)
    C.ok(ev("document.querySelectorAll('#lf-proof-thumbs img').length") == 1, tag + ": 증빙 사진 썸네일 0")
    pg.fill("#lf-proof-memo", "상대 12가3456")
    with pg.expect_download(timeout=8000) as dl:
        pg.click("#lf-proof-save")
    d = dl.value
    C.ok("접촉사고_증빙" in (d.suggested_filename or ""), tag + ": 증빙 다운로드 파일명 " + str(d.suggested_filename))
    pg.wait_for_timeout(400)
    C.ok(ev("!!document.querySelector('#lf-proof-res img')"), tag + ": 증빙 미리보기 없음")

    # ② 졸음방지: 끝말잇기 · 퀴즈 · 휴게소
    ev("window.RKLIFE731.feature('sleep')"); pg.wait_for_timeout(400)
    w0 = ev("document.getElementById('lf-sl-word').textContent")
    pg.fill("#lf-sl-in", "차표"); pg.click("#lf-sl-go"); pg.wait_for_timeout(300)
    w1 = ev("document.getElementById('lf-sl-word').textContent")
    C.ok(w0 == "자동차" and w1 != "자동차", tag + ": 끝말잇기 진행 안 됨 (%s → %s)" % (w0, w1))
    C.ok("1" in ev("(document.getElementById('lf-sl-score')||{}).textContent||''"), tag + ": 끝말잇기 점수 0")
    pg.click("#lf-sl-tabs [data-m='quiz']"); pg.wait_for_timeout(200)
    pg.click("#lf-qz-show"); pg.wait_for_timeout(200)
    C.ok("정답:" in ev("(document.getElementById('lf-qz-a')||{}).textContent||''"), tag + ": 퀴즈 정답 안 나옴")
    pg.click("#lf-sl-tabs [data-m='rest']"); pg.wait_for_timeout(700)
    rest_cnt = ev("document.querySelectorAll('#lf-sl-rest .rklh-item').length")
    C.ok(rest_cnt >= 1, tag + ": 가까운 휴게소·졸음쉼터 목록 없음")
    pg.screenshot(path=os.path.join(OUT, "%s-03-sleep-rest.png" % tag))

    # ③ 가계부
    ev("window.RKLIFE731.feature('ledger')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-led-file-gal", FIX)
    pg.wait_for_timeout(350)
    scan_vis = ev("(!document.getElementById('rklz').hidden) && window.RKLIFE731.scanOn()")
    C.ok(scan_vis, tag + ": 가계부 영수증 분석 중 스캔 레이저(#rklz) 안 뜸")
    pg.wait_for_timeout(1900)
    C.ok(ev("document.getElementById('rklz').hidden") is True, tag + ": 스캔 레이저가 끝난 뒤 안 닫힘")
    C.ok("65,000원" in ev("(document.getElementById('lf-led-sum')||{}).textContent||''"), tag + ": 가계부 이번 달 요약에 금액 없음")
    C.ok(ev("document.querySelectorAll('#lf-led-list .rklh-item').length") >= 1, tag + ": 가계부 기록 없음")
    pg.click("#lf-led-add"); pg.wait_for_timeout(200)
    C.ok(ev("document.querySelectorAll('#lf-led-list .rklh-item').length") >= 1, tag + ": 가계부 직접 추가 안 됨")
    pg.screenshot(path=os.path.join(OUT, "%s-04-ledger.png" % tag))

    # ④ 응급키트
    ev("window.RKLIFE731.feature('sos')"); pg.wait_for_timeout(900)
    sos_addr = ev("(document.getElementById('lf-sos-addr')||{}).textContent||''")
    C.ok("정재로" in sos_addr or "안산" in sos_addr, tag + ": 응급키트 주소 표시 안 됨: " + sos_addr[:50])
    tels = ev("document.querySelectorAll('#lf-view .rklh-tel').length")
    C.ok(tels >= 12, tag + ": 응급키트 원터치 전화 수 " + str(tels))
    C.ok(ev("document.querySelector('#lf-view a[href=\"tel:15994984\"]') !== null"), tag + ": 렉카연대 전화 링크 없음")

    # ⑤ 견적서 바가지 체크
    ev("window.RKLIFE731.feature('ripoff')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-rip-file-gal", FIX); pg.wait_for_timeout(2300)
    C.ok("적정" in ev("(document.getElementById('lf-rip-res')||{}).textContent||''"), tag + ": 견적 체크 결과 없음")
    pg.fill("#lf-rip-q", "아반떼 엔진오일 보통 얼마야?"); pg.click("#lf-rip-ask"); pg.wait_for_timeout(700)
    C.ok("레키 답변" in ev("(document.getElementById('lf-rip-res')||{}).textContent||''"), tag + ": 정비 시세 질문 답 없음")

    # ⑥ 검사일·리콜·과태료
    ev("window.RKLIFE731.feature('inspect')"); pg.wait_for_timeout(300)
    pg.fill("#lf-ins-car", "12가3456"); pg.fill("#lf-ins-date", "2020-05-10"); pg.click("#lf-ins-go"); pg.wait_for_timeout(300)
    ins = ev("(document.getElementById('lf-ins-res')||{}).textContent||''")
    C.ok("다음 정기검사" in ins, tag + ": 검사일 계산 결과 없음: " + ins[:60])
    C.ok(ev("document.querySelectorAll('#lf-view a[target=\"_blank\"]').length") >= 3, tag + ": 공식 조회 링크 3개 미만")

    # ⑦ 주차 기둥 메모
    ev("window.RKLIFE731.feature('pillar')"); pg.wait_for_timeout(500)
    pg.set_input_files("#lf-pil-file-gal", FIX); pg.wait_for_timeout(500)
    pg.fill("#lf-pil-memo", "B3-G12"); pg.click("#lf-pil-save"); pg.wait_for_timeout(500)
    C.ok(ev("document.querySelectorAll('#lf-pil-list .rklh-item').length") >= 1, tag + ": 주차 기둥 메모 저장 안 됨")
    pg.screenshot(path=os.path.join(OUT, "%s-05-pillar.png" % tag))

    # ⑧ 저녁 메뉴
    ev("window.RKLIFE731.feature('dinner')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-din-file-gal", FIX); pg.wait_for_timeout(2300)
    C.ok("김치찌개" in ev("(document.getElementById('lf-din-res')||{}).textContent||''"), tag + ": 저녁 메뉴 추천 없음")
    C.ok(ev("document.querySelectorAll('#lf-din-res [data-yt]').length") >= 1, tag + ": 유튜브 요리 PIP 칩 없음")
    pg.screenshot(path=os.path.join(OUT, "%s-06-dinner.png" % tag))

    # ⑨ 약 봉투 큰 글씨
    ev("window.RKLIFE731.feature('medicine')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-med-file-gal", FIX); pg.wait_for_timeout(2300)
    fs = ev("parseFloat(getComputedStyle(document.getElementById('lf-med-txt')).fontSize)")
    C.ok(fs >= 20, tag + ": 약 봉투 큰 글씨 폰트 크기 " + str(fs))
    pg.click("#lf-med-big"); pg.wait_for_timeout(200)
    fs2 = ev("parseFloat(getComputedStyle(document.getElementById('lf-med-txt')).fontSize)")
    C.ok(fs2 > fs, tag + ": 글씨 더 크게 안 됨 " + str(fs2))

    # ⑩ 가정통신문 요약
    ev("window.RKLIFE731.feature('school')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-sch-file-gal", FIX); pg.wait_for_timeout(2300)
    C.ok("준비물" in ev("(document.getElementById('lf-sch-res')||{}).textContent||''"), tag + ": 가정통신문 요약 없음")

    # ⑪ 번역
    ev("window.RKLIFE731.feature('translate')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-tr-file-gal", FIX); pg.wait_for_timeout(2300)
    tr = ev("(document.getElementById('lf-tr-res')||{}).textContent||''")
    C.ok("숯불 치킨" in tr, tag + ": 번역 결과 없음: " + tr[:40])
    pg.screenshot(path=os.path.join(OUT, "%s-07-translate.png" % tag))

    # ⑫ 룰렛 · 밸런스
    ev("window.RKLIFE731.feature('roulette')"); pg.wait_for_timeout(400)
    C.ok(ev("!!document.getElementById('lf-roulette-cv')"), tag + ": 룰렛 캔버스 없음")
    pg.click("#lf-roulette-go"); pg.wait_for_timeout(2900)
    C.ok("오늘의 메뉴는" in ev("(document.getElementById('lf-roulette-res')||{}).textContent||''"), tag + ": 룰렛 결과 없음")
    pg.click("#lf-vs-a"); pg.wait_for_timeout(200)
    C.ok("레키:" in ev("(document.getElementById('lf-vs-res')||{}).textContent||''"), tag + ": 밸런스 게임 반응 없음")
    pg.screenshot(path=os.path.join(OUT, "%s-08-roulette.png" % tag))

    # ⑬ 계약서 체크
    ev("window.RKLIFE731.feature('contract')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-ct-file-gal", FIX); pg.wait_for_timeout(2300)
    C.ok("위약금" in ev("(document.getElementById('lf-ct-res')||{}).textContent||''"), tag + ": 계약서 체크 결과 없음")

    # ⑭ 사장님 홍보·마감
    ev("window.RKLIFE731.feature('biz')"); pg.wait_for_timeout(300)
    pg.set_input_files("#lf-bizp-file-gal", FIX); pg.wait_for_timeout(300)
    pg.fill("#lf-bizp-in", "부곡동 할매순대국")
    pg.click("#lf-bizp-go"); pg.wait_for_timeout(2300)
    C.ok("할매순대국" in ev("(document.getElementById('lf-bizp-res')||{}).textContent||''"), tag + ": 홍보 문구 결과 없음")
    pg.click("#lf-biz-tabs [data-m='close']"); pg.wait_for_timeout(250)
    pg.set_input_files("#lf-bizc-file-gal", FIX); pg.wait_for_timeout(2300)
    C.ok("매출 합계" in ev("(document.getElementById('lf-bizc-res')||{}).textContent||''"), tag + ": 마감 장부 정리 없음")
    pg.screenshot(path=os.path.join(OUT, "%s-09-biz.png" % tag))

    # ── 4. 스캔 레이저 연출 단독 확인 (캔버스에 그림이 그려지는지) ────────────
    ev("window.RKLIFE731.scanHide()")
    pg.wait_for_timeout(150)
    data_url = ev("document.querySelector('#lf-med-prev img') ? document.querySelector('#lf-med-prev img').src : ''")
    if not data_url:
        data_url = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/l0ZQ9wAAAABJRU5ErkJggg=="
    ev("window.RKLIFE731.scanStart(%s, '레키가 사진을 스캔하고 있어요')" % json.dumps(data_url))
    pg.wait_for_timeout(450)
    sl = ev("""()=>{ const el=document.getElementById('rklz'); const cv=document.getElementById('rklz-cv'); const st=document.getElementById('rklz-stage').getBoundingClientRect();
       let painted=0; try { const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; for(let i=3;i<d.length;i+=4){ if(d[i]>0){painted++; if(painted>50) break;} } } catch(e){ painted=-1; }
       return {hidden: el.hidden, on: window.RKLIFE731.scanOn(), cvw: cv.width, cvh: cv.height, painted: painted, pct: document.getElementById('rklz-pct').textContent, stage:{w:st.width,h:st.height}, meas: cv.getBoundingClientRect().width}; }""")
    C.ok(not sl["hidden"] and sl["on"], tag + ": 스캔 레이저 오버레이 표시 안 됨")
    C.ok(sl["cvw"] > 50 and sl["cvh"] > 50, tag + ": 스캔 캔버스 크기 0 " + str(sl))
    C.ok(sl["painted"] > 0, tag + ": 스캔 캔버스에 레이저가 안 그려짐 " + str(sl))
    pg.screenshot(path=os.path.join(OUT, "%s-10-scanlaser.png" % tag))
    pg.wait_for_timeout(900)
    ev("window.RKLIFE731.scanEnd(0)")
    pg.wait_for_timeout(800)
    C.ok(ev("document.getElementById('rklz').hidden") is True, tag + ": 스캔 레이저 닫힘 실패")

    # ── 5. "만능" 두 글자 호출 + 눈 크게 + 생활편의 음성 ──────────────────────
    ev("window.RKLIFE731.close()"); pg.wait_for_timeout(250)
    r = ev("(()=>{ try { return !!window.rkSmartCmd('만능'); } catch(e){ return 'ERR '+e; } })()")
    C.ok(r is True, tag + ": rkSmartCmd('만능') 처리 안 됨 " + str(r))
    pg.wait_for_timeout(150)
    pope = ev("document.querySelectorAll('.rk-face-fx.pope').length")
    C.ok(pope >= 1, tag + ": 레키 눈 크게(pope) 모션 없음")
    cam = ev("(()=>{ const c=document.getElementById('cam-sheet'); return !!(c && !c.hidden); })()")
    if not cam:
        pg.wait_for_timeout(700)
        cam = ev("(()=>{ const c=document.getElementById('cam-sheet'); return !!(c && !c.hidden); })()")
    C.ok(cam, tag + ": '만능'으로 AI 카메라(#cam-sheet)가 안 열림")
    pg.screenshot(path=os.path.join(OUT, "%s-11-manung-cam.png" % tag))
    ev("try{ window.rkCamClose && window.rkCamClose(); }catch(e){}")
    pg.wait_for_timeout(300)
    # 만능 켜 / 만능 열어
    for w in ["만능 켜", "만능 열어", "레키야 만능"]:
        ev("try{ window.rkCamClose && window.rkCamClose(); }catch(e){}")
        pg.wait_for_timeout(200)
        rr = ev("(()=>{ try { return !!window.rkSmartCmd(%s); } catch(e){ return false; } })()" % json.dumps(w))
        pg.wait_for_timeout(250)
        cc = ev("(()=>{ const c=document.getElementById('cam-sheet'); return !!(c && !c.hidden); })()")
        C.ok(rr and cc, tag + ": '%s' 로 카메라 안 열림" % w)
        ev("try{ window.rkCamClose && window.rkCamClose(); }catch(e){}")
        pg.wait_for_timeout(150)
    # 만능 문서/손글씨는 기존 흐름에 맡긴다 (우리 훅이 가로채지 않음)
    r_doc = ev("(()=>{ try { return window.RKLIFE731.voice('만능 문서'); } catch(e){ return 'ERR'; } })()")
    C.ok(r_doc is False or r_doc is None, tag + ": '만능 문서'를 생활편의 훅이 가로챔")

    # 생활편의 열어줘
    rr = ev("(()=>{ try { return !!window.rkSmartCmd('생활편의 열어줘'); } catch(e){ return false; } })()")
    pg.wait_for_timeout(300)
    C.ok(rr and ev("!document.getElementById('rkl').hidden"), tag + ": '생활편의 열어줘'로 허브 안 열림")
    ev("window.RKLIFE731.close()"); pg.wait_for_timeout(200)

    # ── 6. 사용탭(below-fold) 생활편의 줄 + v731 설명 ─────────────────────────
    ev("try{ toggleBelowFold(true); }catch(e){}")
    pg.wait_for_timeout(900)
    bf = ev("""()=>{ const ct=document.getElementById('life-cta'); const b=document.getElementById('v731-life-block'); const g=document.getElementById('v731-life-guide');
       return {ct:!!ct, blk:!!b, guide:!!g, guideText: g ? g.textContent.length : 0, hidden: (ct && ct.offsetParent !== null)}; }""")
    C.ok(bf["ct"], tag + ": 사용탭에 생활편의 줄(#life-cta) 없음")
    C.ok(bf["blk"] and bf["guide"], tag + ": 사용탭 v731 신규 업데이트/상세 사용법 블록 없음")
    C.ok(bf["guideText"] > 800, tag + ": 생활편의 상세 사용법 글이 너무 짧음 " + str(bf["guideText"]))
    try:
        pg.evaluate("document.getElementById('v731-life-block').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, "%s-12-guide.png" % tag))
    except Exception:
        pass
    if bf["ct"]:
        pg.evaluate("document.getElementById('life-cta').click()")
        pg.wait_for_timeout(400)
        C.ok(ev("!document.getElementById('rkl').hidden"), tag + ": 사용탭 생활편의 줄 눌러도 허브 안 열림")
        ev("window.RKLIFE731.close()")
    ev("try{ toggleBelowFold(false); }catch(e){}")

    # ── 7. 같은 출처 콘솔 오류 · pageerror ────────────────────────────────────
    C.ok(len(pageerrs) == 0, tag + ": pageerror " + str(pageerrs[:3]))
    C.ok(len(consoleerr) == 0, tag + ": 같은 출처 콘솔 오류 " + str(consoleerr[:3]))

    b.close()


def main():
    if MODE == "live":
        url = LIVE
        srv = None
    else:
        srv, url = serve()
    C = Checker()
    with sync_playwright() as pw:
        if WHICH in ("all", "mobile"):
            run_one(pw, url, "mobile", {"width": 393, "height": 852}, True, C)
        if WHICH in ("all", "pc"):
            run_one(pw, url, "pc", {"width": 1280, "height": 800}, False, C)
    print("=== v731 검증 (%s / %s) ===" % (MODE, WHICH))
    print("검사 %d개 · 실패 %d개" % (C.total, len(C.fails)))
    for f in C.fails:
        print("  FAIL:", f)
    if not C.fails:
        print("PASS — 생활편의 14 · 만능 두 글자 · 눈 크게 · 스캔 레이저 · 글자 잘림/넘침/겹침 0 · 콘솔 오류 0")
    return 1 if C.fails else 0


if __name__ == "__main__":
    sys.exit(main())
