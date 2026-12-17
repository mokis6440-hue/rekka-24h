#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 검사 1 — 로컬에서 화면이 정상으로 뜨는지(JS 오류 0) + 새 기능 자리 확인."""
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
    return srv, "http://127.0.0.1:%d/index.html?cb=%d" % (srv.server_address[1], __import__("random").randint(1, 10**9))


CHK = """() => {
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect();
    return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)}; };
  const cs = e => e ? getComputedStyle(e) : null;
  const chip = document.getElementById('rks13-ctl');
  const stage = document.getElementById('rkla-live-stage');
  const tabs = [...document.querySelectorAll('.rkla-switch .rkla-sw-btn')].map(b => ({
    k: b.getAttribute('data-style'), on: b.classList.contains('on'),
    border: cs(b).borderColor, bg: cs(b).backgroundImage.slice(0, 42), color: cs(b).color
  }));
  return {
    tabs: tabs,
    chip: r(chip), chipRight: chip ? Math.round(window.innerWidth - chip.getBoundingClientRect().right) : null,
    chipTop: chip ? Math.round(chip.getBoundingClientRect().top) : null,
    sizebar: !!document.querySelector('#rkla-live .rkla-sizebar'),
    stage: r(stage),
    grid: document.getElementById('rkux-grid') ? {n: document.getElementById('rkux-grid').getAttribute('data-n'),
             cells: [...document.querySelectorAll('#rkux-grid .rkux-cell')].map(c=>c.getAttribute('data-uxk')),
             box: r(document.getElementById('rkux-grid'))} : null,
    gridding: stage ? stage.classList.contains('rkux-gridding') : null,
    panes: [...document.querySelectorAll('#rkla-live-panes > .rkla-live-pane')].filter(p=>!p.hidden).map(p=>p.getAttribute('data-pane')),
    dock: !!document.getElementById('rkux-dock') && document.getElementById('rkux-dock').classList.contains('on'),
    api: (()=>{ try { return {v: window.RKUX786.version, grid: window.RKUX786.grid(), room: window.RKUX786.room()}; } catch(e) { return String(e); } })()
  };
}"""


def main():
    srv, url = serve()
    errs, cons = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"], service_workers="block",
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append(m.type + ":" + m.text) if m.type == "error" else None)
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(3000)
        pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
          const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(2000)
        print("FOLDERS:", json.dumps(pg.evaluate(CHK), ensure_ascii=False, indent=1))
        pg.screenshot(path=f"{OUT}/00-folders.png")
        # 바둑판 — 모니터를 손으로 늘린 것처럼
        pg.evaluate("()=>{const st=document.getElementById('rkla-live-stage');window.rklaLive.height(300)}")
        pg.wait_for_timeout(1600)
        print("GRID4:", json.dumps(pg.evaluate(CHK), ensure_ascii=False, indent=1))
        pg.screenshot(path=f"{OUT}/01-grid4.png")
        pg.evaluate("()=>{try{window.rklaLive.height(430)}catch(e){}}")
        pg.wait_for_timeout(1600)
        print("GRID8:", json.dumps(pg.evaluate(CHK), ensure_ascii=False, indent=1))
        pg.screenshot(path=f"{OUT}/02-grid8.png")
        # 되돌리기
        pg.evaluate("()=>{try{window.rklaLive.height(208)}catch(e){}}")
        pg.wait_for_timeout(1400)
        print("BACK2:", json.dumps(pg.evaluate(CHK), ensure_ascii=False, indent=1))
        print("errors:", errs[:6])
        print("console:", [c for c in cons][:6])
        b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
