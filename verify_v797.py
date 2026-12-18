#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v797 검증 — 393×852
   ① 도로 CCTV 지도 상단 1줄(좌측 반경 칩 · 우측 일반|위성|지형|교통정보 · 겹침 0)
   ② 레키 TV 8분할 `• 네이버` 칸 뉴스 피드 ↔ 하단 검색 바 겹침 0
   ③ 8분할·4분할 칸 [⤢] 1분할 확대 · 소리 켜진 칸 한 번 더 톡 = 1분할 크게 · [축소 · n분할 복귀]
   ④ 노래방 [가사 무대] 상단 전용 패널로 가족 그림과 분리 · 밝고 또렷한 글씨
   ⑤ 권한 팝업 4초 타임아웃 안전장치 · denied 재안내 토스트
   ⑥ 만능 카메라 v797 — 상단 1줄 안내·닫기 × · 하단 보조줄/메인줄(특이사항→사진찍기→말로)
      · 정통 타임마크(미리보기+캔버스) · 특이사항 자막 오버레이(visualViewport 기준)
   python3 verify_v797.py         로컬
   python3 verify_v797.py live    실서버
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v797"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv[1:]
TAG = "live" if LIVE else "local"

FAIL = []


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d != "" else ""), flush=True)
    if not ok:
        FAIL.append(n)


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html?v=797&cb=%d" % int(time.time())
else:
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    class T(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

KNOWN_ERR = "isExternalMethodAvailable"


def dismiss(pg):
    for sel in ("#rkp-later", ".gt-skip", "#rk-gate .gt-x"):
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click()
                pg.wait_for_timeout(500)
        except Exception:
            pass


with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"], env=ENV)

    # ════════════════ 1. 모바일: CCTV · 레키 TV 8분할 · 노래방 ════════════════
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True,
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation", "camera", "microphone"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:260]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(10000)
    dismiss(pg)
    try:
        pg.wait_for_function("() => window.rkCctvOpen && window.rkCctvOpen.__rkb !== 1 && window.rkCctv && window.rkV797", timeout=60000)
    except Exception as e:
        print("  ..대기 실패", str(e)[:100], flush=True)

    # ── ① 도로 CCTV 지도 상단 ───────────────────────────────────────────────
    pg.evaluate("() => window.rkCctvOpen({lat:37.3904,lng:126.8742,label:'시흥시 목감동'})")
    pg.wait_for_timeout(5500)
    pg.screenshot(path=os.path.join(OUT, "cctv-map.png"))
    g = pg.evaluate("""() => {
      const R = (e) => { if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}; };
      const map = document.querySelector('#cctv-sheet .cctv-map');
      const ring = document.querySelector('#cctv-sheet .cctv-map > .cctv-ringcap');
      const tabs = document.querySelector('#cctv-sheet .cctv-map > .cctv-maptabs');
      const ctl = document.querySelector('#cctv-sheet .cctv-mapctl');
      const ts = [...document.querySelectorAll('#cctv-sheet .cctv-map > .cctv-maptabs .cctv-maptab')];
      const cs = (e) => e ? getComputedStyle(e) : null;
      return { map:R(map), ring:R(ring), tabs:R(tabs), ctl:R(ctl),
        ringFs: cs(ring)?cs(ring).fontSize:null, ringBg: cs(ring)?cs(ring).backgroundColor:null, ringBr: cs(ring)?cs(ring).borderRadius:null,
        tabsBg: cs(tabs)?cs(tabs).backgroundColor:null, tabsBr: cs(tabs)?cs(tabs).borderRadius:null, tabsOv: cs(tabs)?cs(tabs).overflow:null,
        tx: ring ? ring.textContent.replace(/\\s+/g,' ').trim() : '',
        tabTxt: ts.map(t=>t.textContent.trim()),
        tabRects: ts.map(t=>R(t)), tabFs: ts.length?cs(ts[0]).fontSize:null, tabPad: ts.length?cs(ts[0]).padding:null, tabBr: ts.length?cs(ts[0]).borderRadius:null };
    }""")
    print("cctv:", json.dumps(g, ensure_ascii=False), flush=True)
    check("CCTV — 반경 칩 좌측 상단 구석", bool(g["ring"] and g["map"] and g["ring"]["x"] <= g["map"]["x"] + 12 and g["ring"]["y"] <= g["map"]["y"] + 12), g["ring"])
    check("CCTV — 지도종류 탭 우측 상단 구석", bool(g["tabs"] and g["map"] and g["tabs"]["right"] >= g["map"]["right"] - 12 and g["tabs"]["y"] <= g["map"]["y"] + 10), g["tabs"])
    check("CCTV — 좌우 칩 한 줄 · 겹침 0 (간격 ≥ 8px)", bool(g["ring"] and g["tabs"] and g["tabs"]["x"] - g["ring"]["right"] >= 8 and abs(g["tabs"]["y"] - g["ring"]["y"]) <= 8), (g["ring"] and g["ring"]["right"], g["tabs"] and g["tabs"]["x"]))
    check("CCTV — 4개 탭 모두 안 잘림", len(g["tabRects"]) == 4 and g["tabTxt"] == ["일반", "위성", "지형", "교통정보"] and all(t["x"] >= g["tabs"]["x"] and t["right"] <= g["tabs"]["right"] and t["w"] >= 28 for t in g["tabRects"]), g["tabRects"])
    check("CCTV — 슬림 유리 반투명(rgba .72 · blur)", "0.72" in (g["tabsBg"] or "") and "0.72" in (g["ringBg"] or "") and "999px" in (g["tabsBr"] or ""), (g["tabsBg"], g["ringBg"]))
    check("CCTV — 조작 단추(+)는 탭 줄 아래에서 시작", bool(g["ctl"] and g["tabs"] and g["ctl"]["y"] >= g["tabs"]["bottom"] + 2), (g["ctl"], g["tabs"]))
    check("CCTV — 반경 칩 문구 유지(내 위치 탐색 반경 15km · 카메라 N곳)", "내 위치 탐색 반경" in g["tx"] and "15km" in g["tx"] and "카메라" in g["tx"], g["tx"])

    # 시트 닫고 레키 TV(8분할)로
    pg.evaluate("() => { try { rkCctvClose(); } catch(e){} }")
    pg.wait_for_timeout(600)
    pg.evaluate("() => { try { window.rklaSetStyle && window.rklaSetStyle('fan'); } catch(e){} }")
    pg.wait_for_timeout(7000)

    # ── ② 8분할 • 네이버 칸 ────────────────────────────────────────────────
    nv = pg.evaluate("""() => {
      const R = (e) => { if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}; };
      const cell = document.querySelector('#rkux-grid .rkux-cell[data-uxk="naver"]');
      const feed = cell ? cell.querySelector('.rk792-feed') : null;
      const srch = cell ? cell.querySelector('.rk792-srch') : null;
      const rows = cell ? [...cell.querySelectorAll('.rk792-feed .rk792-fi')] : [];
      return { gridN: (document.getElementById('rkux-grid')||{}).getAttribute ? document.getElementById('rkux-grid').getAttribute('data-n') : null,
               cells: document.querySelectorAll('#rkux-grid .rkux-cell').length,
               expBtn: document.querySelectorAll('#rkux-grid .rkux-cell .rk797-exp').length,
               cell: R(cell), feed: R(feed), srch: R(srch),
               rows: rows.map(r=>({r:R(r), on:r.classList.contains('on'), tx:r.textContent.trim().slice(0,30)})),
               feedBg: feed ? getComputedStyle(feed).backgroundColor : null,
               srchBg: srch ? getComputedStyle(srch).backgroundImage : null };
    }""")
    print("naver:", json.dumps(nv, ensure_ascii=False)[:900], flush=True)
    check("8분할 — 칸 8개 · 확대 아이콘 8개", nv["gridN"] == "8" and nv["cells"] == 8 and nv["expBtn"] == 8, (nv["gridN"], nv["cells"], nv["expBtn"]))
    check("네이버 — 뉴스 피드가 하단 검색 바 위 (겹침 0)", bool(nv["feed"] and nv["srch"] and nv["feed"]["bottom"] <= nv["srch"]["y"] - 1), (nv["feed"], nv["srch"]))
    check("네이버 — 뉴스 줄이 칸 안에 들어옴", len(nv["rows"]) >= 1 and all(r["r"]["y"] >= nv["cell"]["y"] and r["r"]["bottom"] <= nv["srch"]["y"] for r in nv["rows"]), nv["rows"][:3])
    pg.screenshot(path=os.path.join(OUT, "fan-naver.png"))

    # ── ③ 8분할 확대: 첫 톡 소리 · 둘째 톡 1분할 · [⤢] 1번 톡 · [축소 복귀] ──
    info = pg.evaluate("""() => { const c=document.querySelector('#rkux-grid .rkux-cell[data-uxk="rk3d"]'); const r=c.getBoundingClientRect();
        return {x:r.left+r.width/2, y:r.top+r.height/2}; }""")
    pg.mouse.click(info["x"], info["y"])
    pg.wait_for_timeout(600)
    s1 = pg.evaluate("() => ({ s: window.rkV797.state(), snd: (document.querySelector('#rkux-grid .rkux-cell[data-uxk=\"rk3d\"]')||{classList:{contains:()=>false}}).classList.contains('rk792-snd-on') })")
    check("8분할 — 첫 톡 = 소리 켜짐(확대는 아직)", bool(s1["snd"] and not s1["s"]["one"]), s1)
    pg.mouse.click(info["x"], info["y"])
    pg.wait_for_timeout(700)
    s2 = pg.evaluate("""() => { const st = window.rkV797.state(); const ex = document.querySelector('#rkux-grid .rkux-cell.rk797-expanded');
        const R=(e)=>{const r=e.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.left),y:Math.round(r.top)};};
        return {st, ex: ex?{k:ex.getAttribute('data-uxk'), r:R(ex)}:null,
                minBtn: (()=>{const b=document.getElementById('rk797-min'); if(!b) return null; const r=b.getBoundingClientRect(); return {tx:b.textContent.trim(), w:Math.round(r.width), vis:r.width>0};})()}; }""")
    print("expand tap2:", json.dumps(s2, ensure_ascii=False), flush=True)
    check("8분할 — 소리 켜진 칸 한 번 더 톡 = 1분할 크게 확대", bool(s2["st"]["one"] and s2["st"]["expanded"] == "rk3d" and s2["ex"] and s2["ex"]["r"]["w"] >= 340 and s2["ex"]["r"]["h"] >= 500), s2)
    check("8분할 — [축소 · 8분할 복귀] 단추 표시", bool(s2["minBtn"] and s2["minBtn"]["vis"] and s2["minBtn"]["tx"] == "축소 · 8분할 복귀"), s2["minBtn"])
    pg.screenshot(path=os.path.join(OUT, "fan-expanded.png"))
    pg.evaluate("() => { const b=document.getElementById('rk797-min'); if(b) b.click(); }")
    pg.wait_for_timeout(600)
    s3 = pg.evaluate("() => window.rkV797.state()")
    check("8분할 — [축소] 누르면 8분할 복귀", not s3["one"] and s3["expanded"] is None, s3)
    # [⤢] 아이콘 1번 톡 확대 (naver 칸)
    eb = pg.evaluate("""() => { const b=document.querySelector('#rkux-grid .rkux-cell[data-uxk="naver"] .rk797-exp'); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; }""")
    pg.mouse.click(eb["x"], eb["y"])
    pg.wait_for_timeout(700)
    s4 = pg.evaluate("""() => { const st=window.rkV797.state(); const ex=document.querySelector('#rkux-grid .rkux-cell.rk797-expanded'); const R=(e)=>{const r=e.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height)};};
        const srch=document.querySelector('#rkux-grid .rkux-cell.rk797-expanded .rk792-srch'); const feed=document.querySelector('#rkux-grid .rkux-cell.rk797-expanded .rk792-feed');
        return {st, ex: ex?{k:ex.getAttribute('data-uxk'), r:R(ex)}:null,
                feed: feed?{bottom:Math.round(feed.getBoundingClientRect().bottom)}:null, srch: srch?{y:Math.round(srch.getBoundingClientRect().top)}:null}; }""")
    print("expand icon:", json.dumps(s4, ensure_ascii=False), flush=True)
    check("8분할 — [⤢] 아이콘 1번 톡으로 즉시 1분할 확대", bool(s4["st"]["one"] and s4["st"]["expanded"] == "naver" and s4["ex"] and s4["ex"]["r"]["w"] >= 340), s4)
    pg.screenshot(path=os.path.join(OUT, "fan-naver-expanded.png"))
    pg.evaluate("() => { const b=document.getElementById('rk797-min'); if(b) b.click(); }")
    pg.wait_for_timeout(500)

    # ── 4분할 바둑판(폴더 방) 확대 ────────────────────────────────────────
    pg.evaluate("() => { try { window.rklaSetStyle && window.rklaSetStyle('folders'); } catch(e){} }")
    pg.wait_for_timeout(4500)
    pg.evaluate("() => { try { window.RKUX786 && RKUX786.setGrid(4); } catch(e){} }")
    pg.wait_for_timeout(1500)
    g4 = pg.evaluate("""() => { const grid=document.getElementById('rkux-grid'); return { n: grid?grid.getAttribute('data-n'):null, cells: document.querySelectorAll('#rkux-grid .rkux-cell').length, exp: document.querySelectorAll('#rkux-grid .rkux-cell .rk797-exp').length, st: window.rkV797.state() }; }""")
    print("grid4:", json.dumps(g4, ensure_ascii=False), flush=True)
    if g4["n"] == "4":
        pg.evaluate("() => { const b=document.querySelector('#rkux-grid .rkux-cell .rk797-exp'); if(b) b.click(); }")
        pg.wait_for_timeout(600)
        s5 = pg.evaluate("() => ({st: window.rkV797.state(), min: (document.getElementById('rk797-min')||{}).textContent})")
        check("4분할 바둑판 — [⤢] 1분할 확대 · [축소 · 4분할 복귀]", bool(s5["st"]["one"] and s5["st"]["expanded"] and s5["min"] and "4분할 복귀" in s5["min"]), s5)
        pg.screenshot(path=os.path.join(OUT, "grid-4-expanded.png"))
        pg.evaluate("() => { const b=document.getElementById('rk797-min'); if(b) b.click(); }")
        pg.wait_for_timeout(500)
    else:
        check("4분할 바둑판 — 4칸 형성", False, g4)
    # ── 4분할(상황판 quad) 확대 ──────────────────────────────────────────
    quad = pg.evaluate("""() => { const b=document.querySelector('#rkla-live-chips [data-rkh3q]'); if(!b) return null; b.click(); return true; }""")
    pg.wait_for_timeout(1600)
    q1 = pg.evaluate("""() => ({ cells: document.querySelectorAll('#rkla-live-panes.rkh3-quad > .rkh3-cell').length,
        exp: document.querySelectorAll('#rkla-live-panes.rkh3-quad > .rkh3-cell .rk797-exp').length })""")
    print("quad:", quad, json.dumps(q1, ensure_ascii=False), flush=True)
    if quad and q1["cells"] == 4:
        pg.evaluate("() => { const b=document.querySelector('#rkla-live-panes.rkh3-quad > .rkh3-cell .rk797-exp'); if(b) b.click(); }")
        pg.wait_for_timeout(600)
        q2 = pg.evaluate("() => ({st: window.rkV797.state(), min:(document.getElementById('rk797-min')||{}).textContent})")
        check("4분할 상황판 — [⤢] 1분할 확대 · [축소 · 4분할 복귀]", bool(q2["st"]["quadOne"] and q2["min"] and "4분할 복귀" in q2["min"]), q2)
        pg.screenshot(path=os.path.join(OUT, "quad-4-expanded.png"))
        pg.evaluate("() => { const b=document.getElementById('rk797-min'); if(b) b.click(); }")
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b=document.querySelector('#rkla-live-chips [data-rkh3q]'); if(b) b.click(); }")
        pg.wait_for_timeout(400)
    else:
        check("4분할 상황판 — 4칸 형성", False, q1)

    # ── ④ 노래방 [가사 무대] ───────────────────────────────────────────────
    pg.evaluate("() => { try { window.rkChrome793 && rkChrome793.go && rkChrome793.go('fan'); } catch(e){} }")
    pg.wait_for_timeout(800)
    try:
        pg.wait_for_function("() => window.RKKARAOKE && typeof window.RKKARAOKE.open === 'function'", timeout=30000)
    except Exception as e:
        print("  ..RKKARAOKE 대기 실패", str(e)[:80], flush=True)
    pg.evaluate("() => { try { window.RKKARAOKE.open(); } catch(e){} }")
    pg.wait_for_timeout(3000)
    pg.evaluate("""() => {
        window.__t = { ct: 5.0, playing: true };
        window.rkYtState = function () { return { open:1, karaoke:1, kp:1, playing:!!window.__t.playing, ct: window.__t.ct, now:'테스트곡', vol:35 }; };
        window.rkKaraokeState = function () { return { on:1, ownIx:-1, song:'테스트곡', built:1, mic:0 }; };
        const ta = document.querySelector('.rkyo-stage'); if (ta) ta.classList.remove('rkk-wait');
        const rk = document.getElementById('rkyo'); if (rk) rk.hidden = false;
    }""")
    pg.wait_for_timeout(500)
    pg.evaluate("""() => window.rkLyr796.setLyrics('[00:00] 첫째 줄 노래 가사\\n[00:04] 둘째 줄 노래 가사\\n[00:08] 셋째 줄 노래 가사\\n[00:12] 넷째 줄 노래 가사')""")
    pg.evaluate("() => window.rkLyr796.paint()")
    pg.wait_for_timeout(1000)
    pg.screenshot(path=os.path.join(OUT, "kara-lyrics.png"))
    ka = pg.evaluate("""() => {
      const R = (e) => { if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),bottom:Math.round(r.bottom)}; };
      const body = document.querySelector('#rkk-lyr796 .rkl796-body');
      const on = document.querySelector('#rkk-lyr796 .rkl796-l.on');
      const prev = document.querySelector('#rkk-lyr796 .rkl796-l.prev');
      const mom = document.querySelector('#rkk-stage .rkkf-mem.mom');
      const dad = document.querySelector('#rkk-stage .rkkf-mem.dad');
      const st = document.getElementById('rkk-stage');
      const cs = (e) => e ? getComputedStyle(e) : null;
      return { body:R(body), mom:R(mom), dad:R(dad), stage:R(st), on:R(on),
               bodyBg: cs(body)?cs(body).backgroundImage:null, bodyBr: cs(body)?cs(body).borderRadius:null,
               onFs: cs(on)?cs(on).fontSize:null, onColor: cs(on)?cs(on).color:null, onAfterBg: on?getComputedStyle(on,'::after').backgroundImage:null,
               prevFs: cs(prev)?cs(prev).fontSize:null, prevColor: cs(prev)?cs(prev).color:null,
               top: on ? on.textContent : '' };
    }""")
    print("kara:", json.dumps(ka, ensure_ascii=False), flush=True)
    check("노래방 — 가사 패널이 가족 그림 위로 분리(패널 아래끝 < 엄마·아빠 그림 위끝)", bool(ka["body"] and ka["mom"] and ka["dad"] and ka["body"]["bottom"] <= min(ka["mom"]["y"], ka["dad"]["y"]) - 4), (ka["body"], ka["mom"], ka["dad"]))
    check("노래방 — 전용 어두운 반투명 패널(라운드·배경 있음)", bool(ka["bodyBg"] and "rgba(8, 18, 40" in ka["bodyBg"] and ka["bodyBr"] and ka["bodyBr"] != "0px"), ka["bodyBg"])
    check("노래방 — 현재 가사 크고 밝게(≥19px · 흰색)", bool(ka["onFs"] and float(ka["onFs"].replace("px", "")) >= 19 and "255, 255, 255" in (ka["onColor"] or "")), (ka["onFs"], ka["onColor"]))
    check("노래방 — 앞뒤 줄도 또렷(≥12.5px)", bool(ka["prevFs"] and float(ka["prevFs"].replace("px", "")) >= 12.5), ka["prevFs"])

    # ── ⑤ 권한 팝업: 4초 타임아웃 · denied 재안내 ────────────────────────────
    pg2 = ctx.new_page()
    errs2 = []
    pg2.on("pageerror", lambda e: errs2.append(str(e)[:200]))
    pg2.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg2.wait_for_timeout(8000)
    dismiss(pg2)
    # denied
    pg2.evaluate("""() => {
      try { Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: function(){ return Promise.resolve({ state: 'denied' }); } } }); } catch(e){}
      try { window.rkPerm655.open(true); } catch(e){}
    }""")
    pg2.wait_for_timeout(350)
    pg2.evaluate("() => { const b=document.getElementById('rkp-go'); if(b) b.click(); }")
    pg2.wait_for_timeout(350)
    pd = pg2.evaluate("""() => { const b=document.getElementById('rkp-go'); const d=document.getElementById('rk-perm'); const t=document.getElementById('sms-toast');
        return { has:!!d, btnTx:b?b.textContent:null, dis:b?b.disabled:null, toast:t?t.textContent:'', deny:!!(d&&d.querySelector('.rkp-deny')), st:(d&&d.querySelector('.rkp-st')||{}).textContent }; }""")
    print("perm denied:", json.dumps(pd, ensure_ascii=False), flush=True)
    check("권한 denied — 버튼 안 멈춤 · 차단 안내 토스트", bool(pd["has"] and not pd["dis"] and "차단" in (pd["toast"] or "") and pd["deny"]), pd)
    # timeout: permission prompt + getUserMedia never resolves
    pg2.evaluate("""() => { const d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
      try { Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: function(){ return Promise.resolve({ state: 'prompt' }); } } }); } catch(e){}
      try { Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: function(){ return new Promise(function(){}); } } }); } catch(e){}
      window.rkPerm655.open(false);
    }""")
    pg2.wait_for_timeout(250)
    pg2.evaluate("() => { const b=document.getElementById('rkp-go'); if(b) b.click(); }")
    pg2.wait_for_timeout(600)
    pm1 = pg2.evaluate("() => { const b=document.getElementById('rkp-go'); return { tx:b?b.textContent:null, dis:b?b.disabled:null }; }")
    check("권한 — 누르면 «허용 창을 띄우는 중…» (잠시 대기)", bool(pm1["dis"] and "허용 창을 띄우는 중" in (pm1["tx"] or "")), pm1)
    pg2.wait_for_timeout(4100)
    pm2 = pg2.evaluate("""() => { const b=document.getElementById('rkp-go'); const t=document.getElementById('sms-toast'); const d=document.getElementById('rk-perm');
        return { has:!!d, tx:b?b.textContent:null, dis:b?b.disabled:null, toast:t?t.textContent:'' }; }""")
    print("perm timeout:", json.dumps(pm2, ensure_ascii=False), flush=True)
    check("권한 — 4초 타임아웃 뒤 버튼 원래대로 · 재안내 토스트", bool(pm2["has"] and not pm2["dis"] and pm2["tx"] == "한 번에 허용하기" and "자물쇠" in (pm2["toast"] or "")), pm2)
    pg2.close()

    # ════════════════ 2. 만능 카메라 v797 ═══════════════════════════════════
    pg3 = ctx.new_page()
    errs3 = []
    pg3.on("pageerror", lambda e: errs3.append(str(e)[:260]))
    pg3.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg3.wait_for_timeout(9000)
    dismiss(pg3)
    pg3.evaluate("() => { try { rkCamOpen('photo'); } catch(e){} }")
    pg3.wait_for_timeout(4500)
    pg3.screenshot(path=os.path.join(OUT, "cam-main.png"))
    cam = pg3.evaluate("""() => {
      const R = (e) => { if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}; };
      const cs = (e) => e ? getComputedStyle(e) : null;
      const q = (s) => document.querySelector(s);
      const head=q('#cam-sheet .cam-head'), x=q('#cam-sheet .cam-x'), hint=q('#cam-sheet #cam-hint-field');
      const flip=q('#cam-sheet #cam-flip'), tabs=q('#cam-sheet .cam-tabs'), wmbtn=q('#cam-sheet #cam-wm-btn'), dev=q('#cam-sheet #cam-dev');
      const note=q('#cam-sheet #cam-note-row'), input=q('#cam-sheet #cam-note-input'), shutter=q('#cam-sheet #cam-shutter'), mic=q('#cam-sheet #cam-note-mic');
      const wm=q('#cam-sheet #cam-wm'), wmL=q('#cam-sheet #cam-wm .cam-wm-l'), wmR=q('#cam-sheet #cam-wm .cam-wm-r');
      const wt=q('#cam-wm-time'), wd=q('#cam-wm-date'), wday=q('#cam-wm-day'), winf=q('#cam-wm-info');
      return {
        hint: { r:R(hint), tx:hint?hint.textContent.trim():'', ws:cs(hint)?cs(hint).whiteSpace:null, fs:cs(hint)?cs(hint).fontSize:null, sw:hint?hint.scrollWidth:0, cw:hint?hint.clientWidth:0, bg:cs(hint)?cs(hint).backgroundColor:null },
        x: { r:R(x), tx:x?x.textContent.trim():'', bg:cs(x)?cs(x).backgroundColor:null, br:cs(x)?cs(x).borderRadius:null },
        head: { r:R(head), bg:cs(head)?cs(head).backgroundColor:null, dir:cs(head)?cs(head).flexDirection:null },
        flip: { r:R(flip), tx:flip?flip.textContent.trim():'', bg:cs(flip)?cs(flip).backgroundColor:null, br:cs(flip)?cs(flip).borderRadius:null },
        tabs: { r:R(tabs), tx:tabs?tabs.textContent.replace(/\\s+/g,' ').trim():'' },
        wmbtn: { r:R(wmbtn), tx:wmbtn?wmbtn.textContent.trim():'' },
        dev: { r:R(dev), tx:dev?dev.textContent.trim():'', bg:cs(dev)?cs(dev).backgroundColor:null },
        title: (()=>{ const t=q('#cam-sheet .cam-title'); const c=cs(t); return t?{disp:c.display}:null; })(),
        note: { r:R(note), bg:cs(note)?cs(note).backgroundColor:null, blur:cs(note)?cs(note).backdropFilter:null, br:cs(note)?cs(note).borderRadius:null },
        input: { r:R(input), bg:(cs(input)||{}).backgroundColor, color:(cs(input)||{}).color },
        shutter: { r:R(shutter), tx:shutter?shutter.textContent.trim():'', bg:cs(shutter)?cs(shutter).backgroundColor:null, br:cs(shutter)?cs(shutter).borderRadius:null, h:cs(shutter)?cs(shutter).height:null },
        mic: { r:R(mic), tx:mic?mic.textContent.trim():'', bg:cs(mic)?cs(mic).backgroundColor:null },
        voice: { r:R(q('#cam-sheet .cam-vbtn')), bg:cs(q('#cam-sheet #cam-vbtn'))?cs(q('#cam-sheet #cam-vbtn')).backgroundColor:null },
        wm: { r:R(wm), bg:cs(wm)?cs(wm).backgroundColor:null, img:cs(wm)?cs(wm).backgroundImage:null, sh:cs(wm)?cs(wm).boxShadow:null, bw:cs(wm)?cs(wm).borderTopWidth:null, dir:cs(wm)?cs(wm).flexDirection:null, L:R(wmL), R:R(wmR), hidden: wm?wm.hidden:null },
        wt: wt?wt.textContent:'', wd: wd?wd.textContent:'', wday: wday?wday.textContent:'', winf: winf?winf.textContent:'',
        wmR: wmR?wmR.textContent.replace(/\\s+/g,' ').trim():'',
        wmRcolor: cs(q('#cam-wm .cam-wm-r b'))?cs(q('#cam-wm .cam-wm-r b')).color:null,
        bar: R(q('#cam-sheet .rkq-cambar'))
      };
    }""")
    print("cam:", json.dumps(cam, ensure_ascii=False)[:1800], flush=True)
    check("카메라 — 상단 1줄 안내 문구", cam["hint"]["tx"].replace(" ", "") == "무엇이든찍으면레키가바로분석·번역해요" and cam["hint"]["ws"] == "nowrap" and cam["hint"]["r"]["h"] <= 34, cam["hint"])
    check("카메라 — 상단 우측 작은 닫기(×)", bool(cam["x"]["r"] and cam["x"]["tx"] == "×" and cam["x"]["r"]["x"] >= 330 and cam["x"]["r"]["y"] <= 50 and cam["x"]["r"]["w"] <= 40), cam["x"])
    check("카메라 — 상단 바가 하단으로 이동(보조줄 y>600 · 제목 숨김)", bool(cam["head"]["r"]["y"] >= 600 and cam["title"] and cam["title"]["disp"] == "none" and cam["wmbtn"]["r"]["y"] >= 600), (cam["head"]["r"], cam["title"]))
    check("카메라 — 보조줄 순서 [전환][사진|동영상][타임마크 ON][앨범] 한 줄", bool(cam["flip"]["r"]["x"] < cam["tabs"]["r"]["x"] < cam["wmbtn"]["r"]["x"] < cam["dev"]["r"]["x"] and abs(cam["flip"]["r"]["y"] - cam["dev"]["r"]["y"]) <= 4 and "전환" in cam["flip"]["tx"] and "앨범" in cam["dev"]["tx"]), (cam["flip"], cam["tabs"], cam["wmbtn"], cam["dev"]))
    check("카메라 — 메인줄 순서 [특이사항][사진 찍기][말로] 한 줄", bool(cam["note"]["r"]["x"] < cam["shutter"]["r"]["x"] < cam["mic"]["r"]["x"] and abs(cam["note"]["r"]["y"] - cam["shutter"]["r"]["y"]) <= 3 and "사진 찍기" in cam["shutter"]["tx"] and "말로" in cam["mic"]["tx"]), (cam["note"], cam["shutter"], cam["mic"]))
    check("카메라 — 메인줄이 보조줄 아래(엄지 동선) · 하단 바 바로 위", bool(cam["note"]["r"]["y"] > cam["head"]["r"]["bottom"] and cam["note"]["r"]["bottom"] <= cam["bar"]["y"] + 4), (cam["note"]["r"], cam["head"]["r"], cam["bar"]))
    def glass(bg):
        try:
            a = bg.replace("rgba(", "").replace(")", "").split(",")[3]
            return 0.05 <= float(a) <= 0.9
        except Exception:
            return False
    check("카메라 — 사진 찍기·특이사항·보조줄·말로 모두 반투명 유리", glass(cam["shutter"]["bg"]) and glass(cam["note"]["bg"]) and glass(cam["head"]["bg"]) and glass(cam["mic"]["bg"]) and glass(cam["voice"]["bg"]), (cam["shutter"]["bg"], cam["note"]["bg"], cam["head"]["bg"], cam["mic"]["bg"], cam["voice"]["bg"]))
    check("카메라 — 타임마크 미리보기 정통 스타일(박스·그림자·테두리 없음)", bool(cam["wm"]["r"] and cam["wm"]["r"]["w"] and not cam["wm"]["hidden"] and (cam["wm"]["bg"] in ("rgba(0, 0, 0, 0)", "transparent")) and (cam["wm"]["sh"] == "none") and cam["wm"]["bw"] == "0px"), cam["wm"])
    check("카메라 — 타임마크 좌측: HH:MM · DD/MM/YYYY · 요일 · 주소", bool(__import__("re").match(r"^\d{2}:\d{2}$", cam["wt"]) and __import__("re").match(r"^\d{2}/\d{2}/\d{4}$", cam["wd"]) and cam["wday"].endswith("요일") and len(cam["winf"]) >= 2 and cam["wm"]["L"]["x"] <= 20), (cam["wt"], cam["wd"], cam["wday"], cam["winf"], cam["wm"]["L"]))
    check("카메라 — 타임마크 우측: 노란 타임마크 + 시간·위치 인증됨 · rekka24h.kr", "타임마크" in cam["wmR"] and "시간·위치 인증됨 · rekka24h.kr" in cam["wmR"] and "253, 224, 71" in (cam["wmRcolor"] or "") and cam["wm"]["R"]["right"] >= 370, (cam["wmR"], cam["wmRcolor"], cam["wm"]["R"]))
    check("카메라 — 미리보기가 조작 줄과 겹치지 않음", cam["wm"]["r"]["bottom"] <= cam["head"]["r"]["y"] + 2, (cam["wm"]["r"], cam["head"]["r"]))

    # 특이사항 자막 오버레이 + visualViewport
    pg3.evaluate("() => { const i=document.getElementById('cam-note-input'); i.focus(); }")
    pg3.keyboard.type("출장빵구 15만원, 산소절단", delay=8)
    pg3.wait_for_timeout(400)
    sub = pg3.evaluate("""() => { const s=document.getElementById('rk797-sub'); const cs=s?getComputedStyle(s):null; const cur=document.querySelector('#rk797-sub .rk797-cur'); const cc=cur?getComputedStyle(cur):null;
      return { hidden:s?s.hidden:null, tx:(document.getElementById('rk797-sub-tx')||{}).textContent, top:parseInt(s.style.top||'0',10), left:s.style.left, width:s.style.width, pos:s.style.position,
               bg:cs?cs.backgroundColor:null, blur:cs?cs.backdropFilter:null, curAnim:cc?cc.animationName:null, curW:cur?Math.round(cur.getBoundingClientRect().width):0, vh: window.visualViewport ? window.visualViewport.height : window.innerHeight }; }""")
    print("sub:", json.dumps(sub, ensure_ascii=False), flush=True)
    pg3.screenshot(path=os.path.join(OUT, "cam-subtitle.png"))
    check("특이사항 — 입력칸 톡 → 자막 유리 박스 + 깜빡이는 커서", bool(not sub["hidden"] and sub["tx"] == "출장빵구 15만원, 산소절단" and sub["curAnim"] == "rk797Blink" and sub["pos"] == "fixed" and glass(sub["bg"]) and "blur" in (sub["blur"] or "")), sub)
    check("특이사항 — 화면 중앙 위쪽(visualViewport 30%) 배치", abs(sub["top"] - round(sub["vh"] * 0.30)) <= 2, (sub["top"], sub["vh"]))
    pg3.evaluate("""() => {
      window.__vv0 = window.visualViewport;
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: { height: 480, width: 393, offsetTop: 0, offsetLeft: 0, addEventListener: function(){}, removeEventListener: function(){} } });
      document.getElementById('cam-note-input').dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    pg3.wait_for_timeout(200)
    sub2 = pg3.evaluate("() => { const s=document.getElementById('rk797-sub'); return { top:parseInt(s.style.top||'0',10), hidden:s.hidden }; }")
    check("특이사항 — 키보드 올라온 visualViewport(480) 기준 30%=144px", sub2["top"] == 144 and not sub2["hidden"], sub2)
    pg3.evaluate("() => { Object.defineProperty(window, 'visualViewport', { configurable: true, value: window.__vv0 }); }")
    pg3.mouse.click(200, 330)
    pg3.wait_for_timeout(300)
    sub3 = pg3.evaluate("() => ({ hidden: document.getElementById('rk797-sub').hidden, val: document.getElementById('cam-note-input').value })")
    check("특이사항 — 바깥 톡 → 자막 접힘 · 값 유지", bool(sub3["hidden"] and sub3["val"] == "출장빵구 15만원, 산소절단"), sub3)
    pg3.evaluate("() => { const b=document.getElementById('cam-note-mic'); if(b) b.click(); }")
    pg3.wait_for_timeout(350)
    sub4 = pg3.evaluate("() => ({ hidden: document.getElementById('rk797-sub').hidden, lb:(document.getElementById('rk797-sub-lb')||{}).textContent, ph:(document.getElementById('rk797-sub-ph')||{}).textContent })")
    check("특이사항 — [말로] 누르면 자막 박스 나타남", bool(not sub4["hidden"] and "말로" in (sub4["lb"] or "")), sub4)

    # 캔버스 타임마크(합성) 확인
    pg3.evaluate("""() => {
      window.__sub = document.getElementById('rk797-sub'); if (window.__sub) window.__sub.hidden = true;
      let cv = document.getElementById('rk797-test-cv');
      if (!cv) { cv = document.createElement('canvas'); cv.id='rk797-test-cv'; cv.width=1280; cv.height=960; cv.style.cssText='position:fixed;inset:0;width:393px;height:295px;z-index:99999;'; document.body.appendChild(cv); }
      const ctx = cv.getContext('2d');
      const g = ctx.createLinearGradient(0,0,1280,960); g.addColorStop(0,'#22303f'); g.addColorStop(1,'#0a121c');
      ctx.fillStyle = g; ctx.fillRect(0,0,1280,960);
      ctx.fillStyle='#f59e0b'; ctx.fillRect(80,180,520,90); ctx.fillStyle='#e5e7eb'; ctx.fillRect(700,320,480,260);
      window.__wmErr = '';
      try { wmDrawMark(ctx, 1280, 960, '경기도 안양시 만안구 안양로 123'); } catch(e) { window.__wmErr = e.message; }
      const px = (x,y) => Array.from(ctx.getImageData(x,y,1,1).data);
      return { err: window.__wmErr, yellow: px(1160, 812) };
    }""")
    pg3.wait_for_timeout(250)
    pg3.screenshot(path=os.path.join(OUT, "cam-timemark-canvas.png"))
    wmcv = pg3.evaluate("() => { const cv=document.getElementById('rk797-test-cv'); const ctx=cv.getContext('2d'); const d=ctx.getImageData(0,0,1280,960).data; let bright=0, yellow=0; for (let i=0;i<d.length;i+=4){ if (d[i]>230&&d[i+1]>230&&d[i+2]>230) bright++; if (d[i]>230&&d[i+1]>190&&d[i+2]<120) yellow++; } return { err: window.__wmErr, bright, yellow }; }")
    check("타임마크 캔버스 — 새 정통 스타일 흰 글씨 + 노란 타임마크 그려짐(오류 0)", bool(not wmcv["err"] and wmcv["bright"] > 300 and wmcv["yellow"] > 40), wmcv)
    pg3.evaluate("() => { const cv=document.getElementById('rk797-test-cv'); if(cv) cv.remove(); }")

    other1 = [e for e in errs if KNOWN_ERR not in e]
    other3 = [e for e in errs3 if KNOWN_ERR not in e]
    other2 = [e for e in errs2 if KNOWN_ERR not in e]
    print("errs page1:", errs[:5], flush=True)
    print("errs page2:", errs2[:5], flush=True)
    print("errs page3:", errs3[:5], flush=True)
    check("JS 오류 0 (페이지1 — CCTV·8분할·노래방)", len(other1) == 0, other1[:3])
    check("JS 오류 0 (페이지2 — 권한 팝업)", len(other2) == 0, other2[:3])
    check("JS 오류 0 (페이지3 — 만능 카메라)", len(other3) == 0, other3[:3])

    ctx.close()
    br.close()

print("FAILED:", FAIL or "none", flush=True)
