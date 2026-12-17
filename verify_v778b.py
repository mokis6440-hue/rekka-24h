#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v778 간단 검증 — 393×852 · 1페이지 순수 모니터 · 지도 터치 전체화면 · 2페이지 넘김"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-cctv2"
OUT = "/workspace/shots/v778"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def rect(pg, sel):
    return pg.evaluate("""(sel)=>{var e=document.querySelector(sel);if(!e)return null;
      var r=e.getBoundingClientRect();var cs=getComputedStyle(e);
      return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
              pos:cs.position,sh:e.scrollHeight,ch:e.clientHeight}}""", sel)


def main(url, tag):
    out = {"tag": tag, "err": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=["--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=2"])
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: out["err"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(2200)
        for t in ["나중에 할게요", "닫기"]:
            try:
                el = pg.get_by_text(t, exact=True).first
                if el and el.is_visible():
                    el.click(); pg.wait_for_timeout(250)
            except Exception:
                pass
        pg.evaluate("""()=>{var g=document.getElementById('rk-gate');document.body.classList.remove('rk-gate-on');
          if(g)g.hidden=true;var p=document.getElementById('rk-gate-back');if(p)p.hidden=false;
          document.body.classList.add('rk-gate-back-on');}""")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>{try{rkCctvOpen({})}catch(e){}}")
        pg.wait_for_timeout(8000)
        c = out
        c["pager"] = pg.evaluate("()=>[].map.call(document.querySelectorAll('#cctv-pager button'),function(b){return b.textContent.trim()+(b.classList.contains('on')?'*':'')})")
        c["pane1"] = rect(pg, "#cctv-pane1")
        c["pane1_over"] = pg.evaluate("()=>{var e=document.getElementById('cctv-pane1');return e.scrollHeight-e.clientHeight}")
        c["vbar"] = rect(pg, "#cctv-vbar")
        c["stage"] = rect(pg, "#cctv-stage")
        c["map"] = rect(pg, "#cctv-map")
        c["card"] = rect(pg, "#cctv-sheet .rg-card")
        c["btn1line"] = pg.evaluate("()=>{var t=document.getElementById('cctv-tabs');var r=t.getBoundingClientRect();return Math.round(r.height)}")
        pg.screenshot(path=f"{OUT}/{tag}-p1.png")

        # 지도 터치 → 전체화면
        m = rect(pg, "#cctv-map")
        ok = False
        for fx, fy in [(0.5, 0.72), (0.25, 0.55), (0.7, 0.5)]:
            pg.touchscreen.tap(m["x"] + m["w"] * fx, m["y"] + m["h"] * fy)
            pg.wait_for_timeout(900)
            if pg.evaluate("()=>document.getElementById('cctv-map').classList.contains('full')"):
                ok = True
                break
        c["tap_full"] = ok
        if ok:
            c["map_full"] = rect(pg, "#cctv-map")
            c["map_full_ok"] = (c["map_full"]["y"] <= 3 and c["map_full"]["h"] >= 845)
            pg.screenshot(path=f"{OUT}/{tag}-mapfull.png")
            pg.touchscreen.tap(196, 700)
            pg.wait_for_timeout(300)
            pg.evaluate("()=>{try{rkCmapFull(false)}catch(e){}}")
            pg.wait_for_timeout(600)
            c["map_back"] = rect(pg, "#cctv-map")

        # 2페이지
        pg.touchscreen.tap(196, 300)
        pg.wait_for_timeout(200)
        pg.evaluate("""()=>{var p=document.getElementById('cctv-panes');
          function T(t,x,y){var tc=new Touch({identifier:9,target:p,clientX:x,clientY:y});
            p.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[tc],changedTouches:[tc]}));}
          T('touchstart',260,600);T('touchmove',80,604);T('touchmove',60,604);T('touchend',60,604);}""")
        pg.wait_for_timeout(900)
        c["page_after_swipe_left"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        c["pane2"] = rect(pg, "#cctv-pane2")
        pg.screenshot(path=f"{OUT}/{tag}-p2.png")
        pg.evaluate("""()=>{var p=document.getElementById('cctv-panes');
          function T(t,x,y){var tc=new Touch({identifier:9,target:p,clientX:x,clientY:y});
            p.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[tc],changedTouches:[tc]}));}
          T('touchstart',80,600);T('touchmove',280,604);T('touchend',280,604);}""")
        pg.wait_for_timeout(900)
        c["page_after_swipe_right"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        # 탭으로 2페이지
        pg.evaluate("()=>{try{rkCctvPage(2)}catch(e){}}")
        pg.wait_for_timeout(800)
        c["page_after_tab"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        c["pane2_items"] = pg.evaluate("""()=>{var p=document.getElementById('cctv-pane2');if(!p)return null;
          function in2(id){var e=document.getElementById(id);return !!(e&&p.contains(e));}
          return {sched:in2('cctv-sched'),long:in2('cctv-long'),list:in2('cctv-list'),acts:!!p.querySelector('.cctv-acts'),
            copy:in2('cctv-copy'),tips:p.querySelectorAll('.cctv-tip').length,freejoin:in2('cctv-freejoin'),
            listhead:!!p.querySelector('.cctv-listhead'),chips:in2('cctv-chips'),favhead:!!p.querySelector('.cctv-favhead'),now:!!p.querySelector('.cctv-now')}}""")
        c["errs"] = out["err"][:5]
        open(f"{OUT}/{tag}.json", "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
        print(json.dumps(out, ensure_ascii=False)[:1500], flush=True)
        try:
            b.close()
        except Exception:
            pass
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv, url = serve()
    if mode == "live":
        url = "https://rekka24h.kr/rekka-24h/index.html"
        srv.shutdown()
    try:
        main(url, mode)
    finally:
        try:
            srv.shutdown()
        except Exception:
            pass
