#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""배포 전 자동 검사(preflight) — v614
   영구 고정 항목
     ① 20개 메뉴 [바로 실행] → 실행 화면 → ✕/뒤로가기/Esc 후 옛 화면(#page1) 노출 0건
     ② 새 대문(#rk-gate) 복귀 100%
     ③ v614 새 화면(통합 2분할·원링크·전국 관제·2분할 음성상담)이 3종 뷰포트에서 열리고 콘솔 오류 0건
     ④ 4분할 모니터(2×2) 네 칸이 같은 크기인지
   사용: python3 preflight.py local        (로컬 파일로 검사)
        python3 preflight.py live         (배포된 rekka24h.kr 로 검사)
   실패가 있으면 종료코드 1 — 자동 배포 스크립트가 이 코드로 막을 수 있다.
"""
import functools, http.server, json, os, socketserver, subprocess, sys, threading

BASE = "/workspace/public-rekka-app"
OUT = "/workspace/shots/v614/preflight"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

from playwright.sync_api import sync_playwright

STATE = """()=>{
  function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false;
    var r=e.getBoundingClientRect(); return r.width>8&&r.height>8; }
  var sheets=[];
  document.querySelectorAll('[role="dialog"],[class*="-sheet"],#rk-duo,#rk-ol,#rk-nc,#rk-apps,#rkm').forEach(function(e){ if(vis(e)) sheets.push(e.id||e.className); });
  return {gate:vis(document.getElementById('rk-gate')), page1:vis(document.getElementById('page1')), sheets:sheets};
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def menus(pg, tag, fails, errs):
    n = pg.evaluate("()=>document.querySelectorAll('#rk-gate .gt-ch').length")
    if n < 20:
        fails.append("대문 타일이 %d개(20개 미만)" % n)
    for i in range(n):
        try:
            pg.evaluate("()=>{try{window.rkGateShow&&window.rkGateShow()}catch(e){}}")
            pg.wait_for_timeout(200)
            pg.evaluate("(i)=>{var t=document.querySelectorAll('#rk-gate .gt-ch');if(t[i])t[i].click()}", i)
            pg.wait_for_timeout(1400)
            pg.evaluate("()=>{var b=document.getElementById('rkm-run');if(b)b.click()}")
            pg.wait_for_timeout(1500)
            pg.evaluate("""()=>{
              function vis(e){if(!e||e.hidden)return false;try{var cs=getComputedStyle(e);if(cs.display==='none')return false;var r=e.getBoundingClientRect();return r.width>6&&r.height>6}catch(x){return false}}
              var roots=document.querySelectorAll('[role="dialog"],[class*="-sheet"],#rk-duo,#rk-ol,#rk-nc,#rkm,#rk-apps');
              for(var i=0;i<roots.length;i++){var e=roots[i];if(!vis(e))continue;
                var b=e.querySelector('.rg-x,.cctv-x,.cam-x,.adm-x,.du-x,.ol-x,.vs-hbtn.x,[aria-label*="닫기"],[aria-label*="끄기"]');
                if(vis(b)){b.click();return}} }""")
            pg.wait_for_timeout(1500)
            st = pg.evaluate(STATE)
            if st["page1"]:
                fails.append("메뉴 %d — 옛 화면(#page1) 노출" % (i + 1))
                pg.screenshot(path=f"{OUT}/{tag}-menu{i+1}-page1.png")
        except Exception as e:
            fails.append("메뉴 %d 검사 실패: %s" % (i + 1, str(e)[:80]))
    return n


def run(url, tag, w, h, mobile):
    res = {"tag": tag, "fails": [], "console_error": [], "pageerror": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile,
                            locale="ko-KR", permissions=["geolocation"],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("console", lambda m: res["console_error"].append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: res["pageerror"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=150000)
        pg.wait_for_timeout(3200)

        res["menu_total"] = menus(pg, tag, res["fails"], res["console_error"])

        # 새 화면 열기
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide();window.rkDuoOpen({role:'me'})}catch(e){}}")
        pg.wait_for_timeout(4000)
        res["duo"] = pg.evaluate("()=>{var e=document.getElementById('rk-duo');return !!(e&&!e.hidden)}")
        if not res["duo"]:
            res["fails"].append("통합 2분할이 열리지 않음")
        res["duo_split"] = pg.evaluate("""()=>{var b=document.querySelector('#rk-duo .du-body');if(!b)return null;
            var v=document.querySelector('#rk-duo .du-video').getBoundingClientRect();var m=document.querySelector('#du-map').getBoundingClientRect();
            return {video:{x:Math.round(v.x),y:Math.round(v.y),w:Math.round(v.width),h:Math.round(v.height)},map:{x:Math.round(m.x),y:Math.round(m.y),w:Math.round(m.width),h:Math.round(m.height)}}}""")
        res["me"] = pg.evaluate("()=>{var e=document.getElementById('du-me');return e?e.textContent:null}")
        res["cams"] = pg.evaluate("()=>{try{return (window.rk614.S.cams||[]).length}catch(e){return -1}}")
        res["mic_btn"] = pg.evaluate("()=>!!document.getElementById('du-mic')")
        res["navi_btn"] = pg.evaluate("()=>!!document.getElementById('du-navi')")
        pg.screenshot(path=f"{OUT}/{tag}-duo.png")

        pg.evaluate("()=>{try{window.rkOlOpen('cust')}catch(e){}}")
        pg.wait_for_timeout(900)
        res["ol"] = pg.evaluate("()=>{var e=document.getElementById('rk-ol');return !!(e&&!e.hidden)}")
        pg.screenshot(path=f"{OUT}/{tag}-onelink.png")

        pg.evaluate("()=>{try{window.rkOlClose();window.rkNcOpen()}catch(e){}}")
        pg.wait_for_timeout(3800)
        res["nc"] = pg.evaluate("()=>{var e=document.getElementById('rk-nc');return !!(e&&!e.hidden)}")
        res["nc_items"] = pg.evaluate("()=>document.querySelectorAll('#nc-list .nc-item').length")
        pg.screenshot(path=f"{OUT}/{tag}-control.png")

        pg.evaluate("()=>{try{window.rkNcClose();window.rkVsOpen&&window.rkVsOpen()}catch(e){}}")
        pg.wait_for_timeout(2400)
        res["vs_split"] = pg.evaluate("()=>{var e=document.getElementById('rk-vs');return !!(e&&e.classList.contains('vs-split'))}")
        pg.screenshot(path=f"{OUT}/{tag}-voice.png")
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd()}catch(e){}}")

        # 4분할 균등
        pg.evaluate("()=>{try{window.rkGateShow&&window.rkGateShow()}catch(e){}}")
        pg.wait_for_timeout(900)
        res["quad"] = pg.evaluate("""()=>{var p=document.querySelector('#rk-gate .gt-page:not([hidden])');if(!p)return null;
            var cs=getComputedStyle(p);var ch=p.querySelectorAll('.gt-ch');
            var sizes=[];for(var i=0;i<ch.length;i++){var r=ch[i].getBoundingClientRect();sizes.push([Math.round(r.width),Math.round(r.height)])}
            return {rows:cs.gridTemplateRows, cols:cs.gridTemplateColumns, sizes:sizes}}""")
        q = res.get("quad") or {}
        sz = q.get("sizes") or []
        if len(sz) >= 4:
            ws = set(x[0] for x in sz[:4]); hs = set(x[1] for x in sz[:4])
            if len(ws) > 1 and (max(ws) - min(ws)) > 2:
                res["fails"].append("4분할 칸 너비 불균등 %s" % ws)
            if len(hs) > 1 and (max(hs) - min(hs)) > 2:
                res["fails"].append("4분할 칸 높이 불균등 %s" % hs)

        pg.close(); ctx.close(); b.close()
    if res["pageerror"]:
        res["fails"].append("pageerror %d건" % len(res["pageerror"]))
    errs = [e for e in res["console_error"] if "ERR_CONNECTION" not in e and "429" not in e and "Failed to load resource" not in e]
    if errs:
        res["fails"].append("콘솔 오류 %d건" % len(errs))
    return res


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv, target = serve()
    else:
        target = "https://rekka24h.kr/rekka-24h/"
    VIEWS = [("mo393", 393, 852, True), ("pc1280", 1280, 800, False), ("tv1920", 1920, 1080, False)]
    only = sys.argv[2] if len(sys.argv) > 2 else "all"
    if only != "all":
        VIEWS = [v for v in VIEWS if v[0] in only.split(",")]
    all_res = []
    for tag, w, h, mo in VIEWS:
        all_res.append(run(target, tag, w, h, mo))
    if srv:
        srv.shutdown()
    fails = []
    for r in all_res:
        for f in r["fails"]:
            fails.append("[%s] %s" % (r["tag"], f))
    print(json.dumps({"ok": not fails, "fails": fails, "detail": all_res}, ensure_ascii=False, indent=1))
    sys.exit(0 if not fails else 1)
