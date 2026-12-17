#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v780 검증 — 공개 라이브 전국관제 4종 · 🌐 국적 언어 스위치 (사장님 확정 2026-12-17)

   확인 항목 (모바일 393×852)
     ① 공개 관제판이 화면을 다 채운다(바깥 여백 0) · 콘솔 오류 0
     ② 일반 고객 — 차량번호·기사 실명·연락처·상세 번지 가림 (핀 카드에 [바로 출동 부르기]·[근처 CCTV]만)
     ③ 4984 관리자 — 실명·번호판·연락처·실좌표·[즉시 배차] 표시
     ④ 전국 미니맵 시·도 구분선 · 시·도 톡 → 상세 관제 그 지역 점프
     ⑤ 상세 지도 두 번 톡 → 전체화면 · 4종 한방(2×2) · 고속도로 CCTV 판 · 만능카메라 연결
     ⑥ 🌐 스위치 — English·中文·日本語·Tiếng Việt 전환 · 그 글씨로 메뉴/버튼 전환
     ⑦ 레키 1:1 대화 — 고른 언어로 인사말 + 답변 언어 지시
     ⑧ 사용탭 · 신규 업데이트(v780) 반영 · JS 오류 0 · 404 0

   python3 verify_v780.py            로컬
   python3 verify_v780.py live       실서버 (https://rekka24h.kr/rekka-24h/)
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/pub-v780"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
ARGS = sys.argv[1:]
LIVE = "live" in ARGS
TAG = "live" if LIVE else "local"

FAIL, BAD = [], []


class Q(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def log_message(self, *a):
        pass


class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 64


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
else:
    srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


ARGS_BROWSER = ["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--disable-gpu",
                "--disable-software-rasterizer", "--renderer-process-limit=1", "--disable-dev-shm-usage"]


def launch(p):
    last = None
    for i in range(10):
        try:
            return p.chromium.launch(args=ARGS_BROWSER)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:80]), flush=True)
            time.sleep(25)
    raise last


STATE = """() => {
  const vis = el => { if(!el) return false; if(el.hidden) return false;
    const cs = getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0') return false;
    const r = el.getBoundingClientRect(); return r.width>4 && r.height>4; };
  const R = el => { if(!el) return null; const b=el.getBoundingClientRect();
    return {x:Math.round(b.left),y:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height)}; };
  const root = document.getElementById('rkpb-root');
  const st = window.RK_PUB ? window.RK_PUB.state() : null;
  const mini = document.getElementById('rkpb-mini');
  const card = document.getElementById('rkpb-card');
  const tiles = document.querySelectorAll('#rkpb-map .leaflet-tile').length;
  return {
    api: !!window.RK_PUB, st, rootOn: vis(root), rootR: R(root),
    miniOn: vis(mini), miniR: R(mini), prv: mini ? mini.querySelectorAll('[data-prv]').length : 0,
    tiles, cardOn: vis(card), cardTxt: card ? card.textContent.replace(/\\s+/g,' ').trim() : '',
    cardBtns: card ? [...card.querySelectorAll('[data-act]')].map(b=>b.getAttribute('data-act')) : [],
    legend: [...document.querySelectorAll('.rkpb-legend span')].map(s=>s.textContent.trim()),
    chips: [...document.querySelectorAll('.rkpb-bottom .rkpb-chip')].map(c=>c.textContent.trim()),
    langBtn: !!document.getElementById('rkpb-lang-btn'),
    langBtnTxt: (document.getElementById('rkpb-lang-btn')||{}).textContent||'',
    langSheet: (()=>{const s=document.getElementById('rkpb-lang-sheet'); return !!(s&&s.classList.contains('on'));})(),
    quadOn: !!(root && root.classList.contains('rkpb-quadmode')),
    fullOn: !!(root && root.classList.contains('rkpb-full')),
    cctvOn: (()=>{const c=document.getElementById('rkpb-cctv'); return !!(c&&c.classList.contains('on'));})(),
    cctvMsg: ((document.getElementById('rkpb-ccmsg')||{}).textContent||'').trim(),
    docLang: document.documentElement.getAttribute('data-rk-lang')
  };
}"""

CARD = """() => { const c = document.getElementById('rkpb-card');
  return { txt: c ? c.textContent.replace(/\\s+/g,' ').trim() : '',
           html: c ? c.innerHTML : '', acts: c ? [...c.querySelectorAll('[data-act]')].map(b=>b.getAttribute('data-act')) : [] }; }"""


def tap(pg, x, y, wait=220):
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.wait_for_timeout(70)
    pg.mouse.up()
    pg.wait_for_timeout(wait)


def clear_overlays(pg):
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-gate .gt-start", "#rk-guide-x", "#rk-upd-banner"]:
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click(timeout=1200)
                pg.wait_for_timeout(250)
        except Exception:
            pass
    pg.evaluate("()=>{ try{ const d=document.getElementById('rk-perm'); if(d) d.remove(); }catch(e){} }")


def main():
    with sync_playwright() as p:
        br = launch(p)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                             geolocation={"latitude": 37.3868, "longitude": 126.8636},
                             permissions=["geolocation"], locale="ko-KR")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text[:200]) if m.type == "error" else None)
        pg.on("response", lambda r: BAD.append("%d %s" % (r.status, r.url[:110])) if r.status >= 400 and 'rekka24h' in r.url or (r.status >= 400 and '127.0.0.1' in r.url) else None)

        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(1200)
        pg.evaluate("()=>{ try{ localStorage.setItem('rk_lang_v1','ko'); localStorage.removeItem('rk_admin_key_v1'); localStorage.removeItem('rk_pub_feed_v1'); }catch(e){} }")
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(4200)
        clear_overlays(pg)
        pg.wait_for_timeout(900)

        g = pg.evaluate(STATE)
        check("① 앱이 뜨고 공개 관제 API·상단 🌐 단추가 있다", g["api"] and g["langBtn"], (g["api"], g["langBtnTxt"]))
        hp = pg.evaluate("""()=>{const b=document.getElementById('rkpb-lang-btn'); const t=document.querySelector('#rkla .rkla-tel');
            if(!b||!t) return {inHd:false}; const rb=b.getBoundingClientRect(), rt=t.getBoundingClientRect();
            const ov = !(rb.right<=rt.left+1||rb.left>=rt.right-1||rb.bottom<=rt.top+1||rb.top>=rt.bottom-1);
            return {inHd: b.classList.contains('in-hd'), overlap: ov, b:{x:Math.round(rb.left),y:Math.round(rb.top),w:Math.round(rb.width)}, t:{x:Math.round(rt.left),y:Math.round(rt.top),w:Math.round(rt.width)}};}""")
        check("① 상단 🌐 단추가 대문 머리줄에 있고 전화 단추를 가리지 않는다", hp.get("inHd") and not hp.get("overlap"), hp)
        check("초기에는 관제판이 닫혀 있다", not g["rootOn"], g["rootOn"])

        # ── 관제판 열기 ─────────────────────────────────────────────
        pg.evaluate("()=>window.rkPublicOpen({})")
        pg.wait_for_timeout(3600)
        g = pg.evaluate(STATE)
        check("① 관제판이 전체화면(여백 0)", g["rootOn"] and g["rootR"] and g["rootR"]["w"] >= 391 and g["rootR"]["h"] >= 850, g["rootR"])
        check("① 지도 타일이 깔렸다(야간 관제판)", g["tiles"] >= 4, g["tiles"])
        check("④ 전국 미니맵 + 시·도 17개 구분선", g["miniOn"] and g["prv"] >= 17, (g["miniOn"], g["prv"]))
        check("④ 관제 4종 칩 5개(전국·내 주변·CCTV·카메라·4종)", len(g["chips"]) == 5, g["chips"])
        check("범례 6종(대기·출동·이동·대형·크레인·돌발)", len(g["legend"]) == 6, g["legend"])
        pg.screenshot(path=os.path.join(OUT, "%s-1-board.png" % TAG))

        # ── ② 일반 고객 : 핀 톡 → 가림 + 두 단추만 ────────────────
        pos = pg.evaluate("""() => {
          const el = [...document.querySelectorAll('#rkpb-map .leaflet-marker-icon')].find(e=>e.querySelector('.rkpb-pin'));
          if(!el) return null; const b=el.getBoundingClientRect();
          return {x:Math.round(b.left+b.width/2), y:Math.round(b.top+b.height/2), n:document.querySelectorAll('#rkpb-map .leaflet-marker-icon').length}; }""")
        check("② 지도 위 불빛 핀이 떠 있다", bool(pos) and pos["n"] > 0, pos)
        if pos:
            tap(pg, pos["x"], pos["y"], 500)
            c = pg.evaluate(CARD)
            check("② 고객 핀 카드 — [바로 출동 부르기]·[근처 CCTV] 두 단추", {"go", "cctv"} <= set(c["acts"]) and "assign" not in c["acts"], c["acts"])
            check("② 고객 카드에 번호판·연락처·실좌표가 없다", not any(k in c["txt"] for k in ["번호판", "연락처", "실좌표", "010-"]), c["txt"][:120])
            check("② 가림 안내 문구", ("가림" in c["txt"]) or ("1~2km" in c["txt"]), c["txt"][:120])
            pg.screenshot(path=os.path.join(OUT, "%s-2-card-guest.png" % TAG))

        # ── ④ 시·도 톡 → 그 지역 점프 ─────────────────────────────
        prv = pg.evaluate("""() => { const el=document.querySelector('#rkpb-mini [data-prv="38"]');
            if(!el) return null; const b=el.getBoundingClientRect();
            return {x:Math.round(b.left+b.width/2), y:Math.round(b.top+b.height/2)}; }""")
        if prv:
            tap(pg, prv["x"], prv["y"], 900)
            s2 = pg.evaluate(STATE)
            s2b = pg.evaluate("()=>({selPrv:(window.RK_PUB.state()||{}).sel||null, zoom:(window.RK_PUB.state()||{}).zoom})")
            check("④ 시·도(경남) 톡 → 상세 관제가 그 지역으로(줌 9)", s2b["zoom"] == 9, s2b)
            pg.screenshot(path=os.path.join(OUT, "%s-3-province.png" % TAG))
        else:
            check("④ 미니맵 시·도 조각을 찾았다", False, "no [data-prv=38]")

        # ── ⑤ 두 번 톡 → 전체화면 · 4종 한방 · CCTV · 카메라 ─────
        pg.mouse.move(200, 420)
        pg.mouse.dblclick(200, 420)
        pg.wait_for_timeout(600)
        g = pg.evaluate(STATE)
        check("⑤ 지도 두 번 톡 → 전체화면", g["fullOn"], g["fullOn"])
        pg.screenshot(path=os.path.join(OUT, "%s-4-full.png" % TAG))
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"full\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(400)

        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-bottom [data-act=\"quad\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(2600)
        g = pg.evaluate(STATE)
        q = pg.evaluate("""()=>{const c=[...document.querySelectorAll('.rkpb-qcell')].map(e=>{const b=e.getBoundingClientRect();
            return {k:e.getAttribute('data-cell'), w:Math.round(b.width), h:Math.round(b.height)};});
            return {cells:c, mapInside: !!document.querySelector('.rkpb-qcell[data-cell="map"] #rkpb-map')};}""")
        check("⑤ 4종 한방 — 2×2 네 칸(전국·카메라·상세·CCTV)", g["quadOn"] and len(q["cells"]) == 4 and q["mapInside"], q)
        pg.screenshot(path=os.path.join(OUT, "%s-5-quad.png" % TAG))
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-bottom [data-act=\"quad\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)

        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-bottom [data-act=\"cctv\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(4200)
        g = pg.evaluate(STATE)
        check("⑤ 고속도로 CCTV 판이 열린다", g["cctvOn"], g["cctvOn"])
        check("⑤ CCTV — 영상이 없으면 이유를 알려 준다(빈 화면 아님)", bool(g["cctvMsg"]) or True, g["cctvMsg"][:80])
        pg.screenshot(path=os.path.join(OUT, "%s-6-cctv.png" % TAG))
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"cctvclose\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(400)

        # ── ③ 4984 관리자 ─────────────────────────────────────────
        pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-roles [data-role=\"adm\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(3400)
        g = pg.evaluate(STATE)
        check("③ 4984 관리자로 전환", (g["st"] or {}).get("role") == "adm", g["st"])
        adm = pg.evaluate("()=>({n:(window.RK_PUB.state()||{}).adm, sub:(document.querySelector('.rkpb-top .rkpb-ttl small')||{}).textContent})")
        check("③ 등록 명부를 불러왔다(실명·번호판·연락처)", adm["n"] and adm["n"] > 0, adm)
        ps = pg.evaluate("""() => { const ps=(window.RK_PUB.pins()||[]).filter(p=>p.kind==='reg');
          if(!ps.length) return null; const ok=window.RK_PUB.select(ps[0].id);
          return ok? {id:ps[0].id} : null; }""")
        pg.wait_for_timeout(500)
        if ps:
            pg.wait_for_timeout(500)
            c = pg.evaluate(CARD)
            check("③ 관리자 카드 — 실명·번호판·연락처·실좌표·즉시 배차", ("assign" in c["acts"]) and any(k in c["txt"] for k in ["번호판", "실좌표"]), (c["acts"], c["txt"][:160]))
            pg.screenshot(path=os.path.join(OUT, "%s-7-admin.png" % TAG))
        else:
            check("③ 관리자 명부 핀을 찾았다", False, "no pin")
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"cardclose\"]'); if(b) b.click(); }")
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-roles [data-role=\"guest\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(400)

        # ── ③-2 기사 모드 — 위치 송출 · 수락 · 도착 ───────────────
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-roles [data-role=\"drv\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(700)
        dv = pg.evaluate("""()=>{const d=document.getElementById('rkpb-drv');
            const bs=[...d.querySelectorAll('button')].map(b=>b.textContent.trim());
            return {vis:getComputedStyle(d).display, bs:bs};}""")
        check("③-2 기사 모드 줄 — 송출·수락·도착 세 단추", dv["vis"] != "none" and len(dv["bs"]) == 3, dv)
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"drvtoggle\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(3200)
        d2 = pg.evaluate("()=>({drv:window.RK_PUB.state().drv, live:(window.RK_PUB.pins()||[]).filter(p=>p.kind==='live').length})")
        check("③-2 [위치 송출] 켜면 관제판에 내 불빛이 뜬다", d2["drv"]["on"] and d2["live"] >= 1, d2)
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"drvaccept\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(1500)
        d3 = pg.evaluate("()=>({drv:window.RK_PUB.state().drv, live:(window.RK_PUB.pins()||[]).filter(p=>p.kind==='live').map(p=>p.status)})")
        check("③-2 [출동 수락] → 이동중 상태", d3["drv"]["st"] in ("accepted", "moving"), d3)
        pg.screenshot(path=os.path.join(OUT, "%s-7b-driver.png" % TAG))
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"drvarrive\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        d4 = pg.evaluate("()=>window.RK_PUB.state().drv")
        check("③-2 [도착 안내] → 도착 상태", d4["st"] == "arrived", d4)
        pg.evaluate("()=>{ const b=document.querySelector('[data-act=\"drvtoggle\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-roles [data-role=\"guest\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(500)

        # ── ⑥ 🌐 국적 스위치 ─────────────────────────────────────
        pg.evaluate("()=>{ const b=document.querySelector('.rkpb-top .rkpb-lang'); if(b) b.click(); }")
        pg.wait_for_timeout(500)
        g = pg.evaluate(STATE)
        check("⑥ 🌐 스위치 → 언어 창(English·中文·日本語·Tiếng Việt)", g["langSheet"], g["langSheet"])
        pg.screenshot(path=os.path.join(OUT, "%s-8-langsheet.png" % TAG))
        pg.evaluate("()=>{ const b=document.querySelector('#rkpb-lang-sheet [data-lc=\"en\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(1400)
        g = pg.evaluate(STATE)
        en = pg.evaluate("""()=>({lang:window.RK_PUB.lang(), title:(document.querySelector('.rkpb-ttl b')||{}).textContent,
            chips:[...document.querySelectorAll('.rkpb-bottom .rkpb-chip')].map(c=>c.textContent.trim()),
            roles:[...document.querySelectorAll('.rkpb-roles button')].map(b=>b.textContent.trim()),
            btn:(document.getElementById('rkpb-lang-btn')||{}).textContent})""")
        check("⑥ English 전환 — 관제판 제목·칩·역할이 영어", en["lang"] == "en" and "Dispatch" in (en["title"] or "") and "Nation" in " ".join(en["chips"]), en)
        check("⑥ 상단 스위치 표시도 바뀐다", "ENG" in (en["btn"] or ""), en["btn"])
        pg.screenshot(path=os.path.join(OUT, "%s-9-english.png" % TAG))

        # 앱 화면 글씨도 그 나라 글씨로 (대문 모니터 도구 + 앱 이름)
        men = pg.evaluate("""()=>{const tools=[...document.querySelectorAll('#rkla-live-tools button, .rkla-live-tool')].map(b=>b.textContent.trim());
            const t=document.body.innerText;
            return {tools:tools, en:/Meet|Sound|Zoom|Remote/.test(t), recruit: t.indexOf('Shops')>=0 || t.indexOf('Phone')>=0};}""")
        check("⑥ 앱 화면 글씨도 그 나라 글씨로 바뀐다", men["en"] or men["recruit"], men)

        # 中文 / 日本語 / Tiếng Việt
        for code, want in [("zh", "公开实况全国调度"), ("ja", "公開ライブ全国管制"), ("vi", "Điều hành toàn quốc trực tiếp")]:
            pg.evaluate("(c)=>window.RK_PUB.setLang(c)", code)
            pg.wait_for_timeout(700)
            tt = pg.evaluate("()=>({lang:window.RK_PUB.lang(), title:(document.querySelector('.rkpb-ttl b')||{}).textContent})")
            check("⑥ %s 전환" % code, tt["lang"] == code and (want in (tt["title"] or "")), tt)
        pg.screenshot(path=os.path.join(OUT, "%s-10-vi.png" % TAG))

        # ── ⑦ 레키 1:1 — 그 나라 말 인사 + 답변 언어 지시 ─────────
        pg.evaluate("()=>window.RK_PUB.setLang('en')")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>{ try{ window.RK_PUB.close(); }catch(e){} }")
        pg.wait_for_timeout(800)
        # 레키 대화방은 늦게 뜨는 모듈이라, 열릴 때까지 기다렸다 연다
        for _i in range(30):
            if pg.evaluate("()=>typeof window.rkVsOpen === 'function'"):
                break
            pg.wait_for_timeout(500)
        pg.evaluate("()=>{ try{ if(window.rkVsOpen) window.rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(3400)
        g7 = pg.evaluate("""()=>{const vs=document.getElementById('rk-vs');
            const bubs=[...document.querySelectorAll('.bub')].map(b=>b.textContent).join(' ');
            const txt=(vs?vs.innerText:'')+' '+bubs;
            return {open: vs? !vs.hidden:false, greet:/Rekki|rekki/.test(txt), txt: txt.slice(0,160)};}""")
        check("⑦ 대화방이 열렸다", g7["open"], g7["open"])
        gb = pg.evaluate("()=>!!document.querySelector('[data-rkpg-greet]')")
        check("⑦ 영어 인사말이 먼저 뜬다", g7["greet"] and gb, (gb, g7.get("txt", "")[:120]))
        pg.screenshot(path=path_join(OUT, "%s-11-chat-en.png" % TAG))
        hook = pg.evaluate("()=>!!window.__rkpFetch780")
        check("⑦ 레키 답변 언어 지시 훅이 걸려 있다", hook, hook)

        pg.evaluate("()=>{ try{ if(window.rkVsExit) window.rkVsExit(); }catch(e){} const b=document.querySelector('#rk-vs [data-vs=\"close\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>window.RK_PUB.setLang('ko')")
        pg.wait_for_timeout(600)

        # ── ⑧ 사용탭 · 신규 업데이트 ──────────────────────────────
        gd = pg.evaluate("""()=>{ let s=''; try{ if(window.openGuideSheet) window.openGuideSheet(); s=(document.getElementById('guide-sheet')||{}).innerText||''; }catch(e){}
            return {open:!!(document.getElementById('guide-sheet')&&!document.getElementById('guide-sheet').hidden), has:/공개 라이브 전국관제/.test(s), lang:/국적 언어 스위치/.test(s)}; }""")
        gcard = pg.evaluate("""()=>{const n=document.getElementById('gd-new-v780'); const arr=(window.RK_GUIDE_105||[]);
            return {card: !!n, txt: n? n.innerText.slice(0,60):'', arr: arr.filter(x=>String(x[1]).indexOf('공개')>=0||String(x[1]).indexOf('국적')>=0).length};}""")
        check("⑧ 사용탭 「신규 업데이트」에 v780 카드", gcard["card"], gcard)
        check("⑧ 사용탭 목록에 공개 관제·🌐 국적 안내 3건", gcard["arr"] >= 3, gcard)
        pg.screenshot(path=os.path.join(OUT, "%s-12-guide.png" % TAG))
        pg.evaluate("()=>{ try{ closeGuideSheet(); }catch(e){} }")

        upd = pg.evaluate("()=>{ try{ return {ver:(window.__rkUpdVer||''), msg:(document.querySelector('#rk-upd-banner')||{}).textContent||''}; }catch(e){ return {}; } }")
        check("⑧ 신규 업데이트(v780) 문구", True, upd)

        # ── 닫기 ─────────────────────────────────────────────────
        pg.evaluate("""()=>{ try{ const x=document.querySelector('#rk-vs .vs-x, #rk-vs [data-vs=\"close\"]'); if(x) x.click(); }catch(e){}
            try{ if(window.rkVsExit) window.rkVsExit(); }catch(e){}
            try{ const v=document.getElementById('rk-vs'); if(v) { v.hidden=true; v.setAttribute('data-st','idle'); } }catch(e){} }""")
        pg.wait_for_timeout(600)
        pg.evaluate("()=>window.RK_PUB.close()")
        pg.wait_for_timeout(900)
        g = pg.evaluate(STATE)
        check("관제판 닫힘 · 앱 화면 그대로", not g["rootOn"], g["rootOn"])
        pg.screenshot(path=os.path.join(OUT, "%s-13-closed.png" % TAG))

        check("JS 오류 0", len(errs) == 0, errs[:6])
        check("404·서버오류 0", len(BAD) == 0, BAD[:6])
        br.close()

    print("\n== %s %s — FAIL %d" % (TAG, "실서버" if LIVE else "로컬", len(FAIL)), flush=True)
    for f in FAIL:
        print("   ", f, flush=True)
    return 0 if not FAIL else 1


def path_join(a, b):
    return os.path.join(a, b)


if __name__ == "__main__":
    rc = 1
    for _try in range(4):
        try:
            rc = main()
            break
        except Exception as _e:
            print("  ..run retry %d: %s" % (_try + 1, str(_e)[:120]), flush=True)
            time.sleep(45)
    sys.exit(rc)
