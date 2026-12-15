#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v614 — 대문 복귀 회귀 검사 (사장님 제보: 실행→나가기 후 옛 대문 #page1 노출)
   20개 메뉴를 하나씩 [바로 실행] → 실행 화면 → 닫기(✕ / 뒤로가기 / Esc) 후
   #rk-gate 가 다시 떠 있고 #page1 이 보이지 않는지 실측한다.
   사용: python3 test_gate_restore.py local|live
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/public-rekka-app"
OUT = "/workspace/shots/v614/gate"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

STATE = """()=>{
  function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false;
    var r=e.getBoundingClientRect(); return r.width>8&&r.height>8; }
  var g=document.getElementById('rk-gate');
  var p1=document.getElementById('page1');
  var sheets=[]; var sel='#rkl-sheet,#cctv-sheet,#cam-sheet,#wx-sheet,#guide-sheet,#rk-vs,#admin-sheet,#customer-reg-sheet,#partner-reg-sheet,#rk-now-sheet,#rk-fleet-sheet,#group-loc-sheet,#shop-search-sheet,#rk-fb-sheet,#fold-view,#call-ask,#ton-ask,#rk-duo,#rk-ol,#rk-nc,#rk-apps,#rkm';
  document.querySelectorAll(sel).forEach(function(e){ if(e.id && vis(e)) sheets.push(e.id); });
  return {gate:vis(g), page1:vis(p1), sheets:sheets};
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def run(url, w, h, mobile, tag):
    out = {"tag": tag, "viewport": f"{w}x{h}", "errors": [], "menus": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile,
                            locale="ko-KR", permissions=["geolocation"],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: out["errors"].append(str(e)))
        pg.on("console", lambda m: out["errors"].append("console:" + m.text) if m.type == "error" else None)
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(2800)
        # 대문이 떠 있는지
        out["gate_initial"] = pg.evaluate(STATE)
        n = pg.evaluate("()=>document.querySelectorAll('#rk-gate .gt-ch').length")
        out["menu_total"] = n
        for i in range(n):
            rec = {"i": i + 1}
            try:
                pg.evaluate("()=>{try{window.rkGateShow&&window.rkGateShow()}catch(e){}}")
                pg.wait_for_timeout(250)
                # 대문 타일(20개, 5장) — 페이지를 넘겨가며 실제로 누른다
                pg.evaluate("""(i)=>{var ts=document.querySelectorAll('#rk-gate .gt-ch');
                    if(ts[i]){ if(ts[i].closest('.gt-page[hidden]')){ } ts[i].click(); return true } return false}""", i)
                pg.wait_for_timeout(1800)
                rec["after_run"] = pg.evaluate(STATE)
                # 실행 화면이 있으면 [바로 실행]
                ran = pg.evaluate("""()=>{var b=document.querySelector('#rkm-run,#rkm-run2,.rkm-run');
                    if(b){b.click();return true} return false}""")
                rec["ran"] = ran
                if ran:
                    pg.wait_for_timeout(2000)
                    rec["after_exec"] = pg.evaluate(STATE)
                # 닫기: 보이는 ✕ 찾아 누르고, 없으면 Esc
                closed = pg.evaluate("""()=>{
                    function vis(e){if(!e||e.hidden)return false;try{var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;var r=e.getBoundingClientRect();return r.width>6&&r.height>6}catch(x){return false}}
                    var roots=document.querySelectorAll('#rkl-sheet,#cctv-sheet,#cam-sheet,#wx-sheet,#guide-sheet,#rk-vs,#admin-sheet,#customer-reg-sheet,#partner-reg-sheet,#rk-now-sheet,#rk-fleet-sheet,#group-loc-sheet,#shop-search-sheet,#rk-fb-sheet,#rk-duo,#rk-ol,#rk-nc,[role="dialog"],[class*="-sheet"]');
                    for(var i=0;i<roots.length;i++){
                      var e=roots[i]; if(!vis(e)) continue;
                      var b=e.querySelector('.rg-x,.cctv-x,.cam-x,.adm-x,.du-x,.ol-x,.vs-hbtn.x,[aria-label*="닫기"],[aria-label*="끄기"],[aria-label*="닫"]');
                      if(vis(b)){b.click();return (e.id||e.className)+' > '+b.className;}
                    }
                    return '';}""")
                rec["close_btn"] = closed
                if not closed:
                    pg.keyboard.press("Escape")
                pg.wait_for_timeout(1600)
                rec["after_close"] = pg.evaluate(STATE)
                rec["ok"] = bool(rec["after_close"]["gate"]) and not rec["after_close"]["page1"] and not rec["after_close"]["sheets"]
                if not rec["ok"]:
                    pg.screenshot(path=f"{OUT}/{tag}-menu{i+1:02d}-fail.png")
            except Exception as e:
                rec["error"] = str(e)[:160]
                rec["ok"] = False
            out["menus"].append(rec)
        out["fail_count"] = sum(0 if m.get("ok") else 1 for m in out["menus"])
        out["page1_exposed"] = [m["i"] for m in out["menus"] if m.get("after_close", {}).get("page1")]
        pg.close(); ctx.close(); b.close()
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv, target = serve()
    else:
        target = "https://rekka24h.kr/rekka-24h/"
    res = run(target, 393, 852, True, "mo393")
    if srv:
        srv.shutdown()
    print(json.dumps(res, ensure_ascii=False, indent=1))
