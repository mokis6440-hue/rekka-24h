#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 검사 4 — 멀티 모니터(전국 관제 1:2 / 1:4) · 레키 TV 탭 · PC 1280×800."""
import functools, http.server, json, os, socketserver, threading

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v786"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Q, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html?cb=%d" % (srv.server_address[1], os.getpid())


CHK = """() => {
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect();
    return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const multi = document.getElementById('rkux-multi');
  return {
    style: (()=>{try{return window.rkLauncher753.state().style}catch(e){return ''}})(),
    multi: multi ? {mx: multi.getAttribute('data-mx'), box: r(multi), main: r(multi.querySelector('.mx-main')),
                    cells: [...multi.querySelectorAll('.mx-cell')].map(c=>c.getAttribute('data-uxk')),
                    side: r(multi.querySelector('.mx-side'))} : null,
    gate: (()=>{const g=document.getElementById('rk-gate'); return g? {vis: !g.hidden && getComputedStyle(g).display !== 'none', box: r(g)}:null})(),
    tabs: [...document.querySelectorAll('.rkla-switch .rkla-sw-btn')].map(b=>b.getAttribute('data-style')+(b.classList.contains('on')?'*':'')),
    grid: window.RKUX786.grid(), room: window.RKUX786.room(),
    panes: [...document.querySelectorAll('#rkla-live-panes > .rkla-live-pane')].filter(p=>!p.hidden).map(p=>p.getAttribute('data-pane')),
    vw: window.innerWidth, vh: window.innerHeight
  };
}"""


def new_page(ctx, url, errs, cons):
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: cons.append(m.type + ":" + m.text) if m.type == "error" else None)
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_timeout(3000)
    pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
      const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
    pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
    pg.wait_for_timeout(1500)
    return pg


def main():
    srv, url = serve()
    errs, cons, R = [], [], {}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        # ── 폰 ──
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"], service_workers="block",
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = new_page(ctx, url, errs, cons)
        # 레키 TV 탭
        pg.evaluate("()=>{try{window.rkLauncher753.setStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(2600)
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(900)
        R["fan"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/30-fan.png")
        # 멀티 모니터 탭
        pg.evaluate("()=>{try{window.rkLauncher753.setStyle('multi')}catch(e){}}")
        pg.wait_for_timeout(2600)
        R["multi"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/31-multi.png")
        # 1:4
        pg.evaluate("()=>{try{window.RKUX786.multi(4)}catch(e){}}")
        pg.wait_for_timeout(1100)
        R["multi4"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/32-multi4.png")
        print("PHONE:", json.dumps(R, ensure_ascii=False, indent=1))
        pg.close()

        # ── PC 1280×800 ──
        ctx2 = b.new_context(viewport={"width": 1280, "height": 800}, is_mobile=False, has_touch=False,
                             locale="ko-KR", permissions=["geolocation"], service_workers="block",
                             geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg2 = new_page(ctx2, url, errs, cons)
        pg2.evaluate("()=>{try{window.rkLauncher753.setStyle('folders')}catch(e){}}")
        pg2.wait_for_timeout(2400)
        pg2.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg2.wait_for_timeout(900)
        R["pc"] = pg2.evaluate(CHK)
        pg2.screenshot(path=f"{OUT}/40-pc-folders.png")
        # PC 에서 크게 늘리면 다열 상황판
        pg2.evaluate("()=>{try{window.rklaLive.height(560)}catch(e){}}")
        pg2.wait_for_timeout(1600)
        R["pcGrid"] = pg2.evaluate(CHK)
        pg2.screenshot(path=f"{OUT}/41-pc-grid.png")
        print("PC:", json.dumps({k: R[k] for k in ("pc", "pcGrid")}, ensure_ascii=False, indent=1))
        print("errors:", errs[:5], "console:", cons[:5])
        b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
