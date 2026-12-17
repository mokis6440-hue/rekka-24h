#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 검사 3 — 1:1 음성방이 60초 넘게 유지되는지(별빛 빈 화면 고침) + 말하는 레키 입·번호판."""
import functools, http.server, json, os, socketserver, threading

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v786"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

SNAP = """() => {
  const vs = document.getElementById('rk-vs');
  if (!vs) return null;
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect();
    return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const wall = document.getElementById('vs-wall');
  return {
    open: !vs.hidden && vs.classList.contains('on'),
    mode: vs.getAttribute('data-rk3mode'), st: vs.getAttribute('data-st'), cls: vs.className,
    wall: wall ? {disp: getComputedStyle(wall).display, box: r(wall)} : null,
    scroll: r(vs.querySelector('.vs-scroll')), talk: r(vs.querySelector('.vs-talk')),
    hero: r(vs.querySelector('.vs-hero')),
    img: (()=>{const m=vs.querySelector('.vs-hero-img'); return m? (m.currentSrc||m.src||'').split('/').pop() : null;})(),
    status: (document.getElementById('vs-status')||{}).textContent || '',
    idle: (()=>{try{const s=window.rkIdle674.state();return {want:s.wantOpen, nudge:s.nudgeIx};}catch(e){return null}})()
  };
}"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Q, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html?cb=%d" % (srv.server_address[1], os.getpid())


def main():
    srv, url = serve()
    snaps, errs = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"], service_workers="block",
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(3000)
        pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
          const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(1200)
        # 3D 레키 칸을 톡 → 1:1 대화방
        box = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes [data-pane="rk3d"]');
            if(!p) return null; const r=p.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height*0.55];}""")
        print("tap", box)
        if box:
            pg.touchscreen.tap(box[0], box[1])
        pg.wait_for_timeout(2500)
        pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
          const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
        pg.wait_for_timeout(1200)
        bad = 0
        for i in range(15):          # 0 ~ 70초
            s = pg.evaluate(SNAP)
            snaps.append({"t": i * 5, **(s or {})})
            print(i * 5, json.dumps(s, ensure_ascii=False))
            if i in (1, 4, 8, 13):
                pg.screenshot(path=f"{OUT}/20-room-{i*5}s.png")
            if s and s.get("open") and (not s.get("talk") or s["talk"][3] < 40 or (s.get("wall") and s["wall"]["disp"] == "none")):
                bad += 1
            pg.wait_for_timeout(5000)
        # 말하는 중 — 입·번호판 그림 확인
        pg.evaluate("""()=>{try{window.rkVsSet('answer',{text:'네, 차종과 톤수를 알려 주시면 바로 견적을 내 드립니다.'})}catch(e){}}""")
        pg.wait_for_timeout(1500)
        print("ANSWER:", json.dumps(pg.evaluate(SNAP), ensure_ascii=False))
        pg.screenshot(path=f"{OUT}/21-room-answer.png")
        print("BAD:", bad, "errs:", errs[:4])
        b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
