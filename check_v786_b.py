#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 검사 2 — 손가락 조작(핀치 · 꾹 눌러 자리 교환 · 상단 바 쓸어내리기) 검증.
   CDP 터치는 한 페이지에서 두 번째 제스처부터 «TouchStart first» 로 막혀서,
   같은 코드 길을 지나는 합성 TouchEvent 로 나머지를 본다(첫 핀치는 CDP 실터치로도 확인)."""
import functools, http.server, json, os, socketserver, threading

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v786"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

TOUCHLIB = """() => {
  window.__tch = function (el, type, pts) {
    var rect = el.getBoundingClientRect();
    var ts = pts.map(function (p, i) {
      return new Touch({ identifier: 100 + i, target: el, clientX: p[0], clientY: p[1],
        pageX: p[0] + scrollX, pageY: p[1] + scrollY, screenX: p[0], screenY: p[1] });
    });
    var ev = new TouchEvent(type, { bubbles: true, cancelable: true, composed: true,
      touches: (type === 'touchend' || type === 'touchcancel') ? [] : ts,
      targetTouches: (type === 'touchend' || type === 'touchcancel') ? [] : ts,
      changedTouches: ts });
    el.dispatchEvent(ev);
    return true;
  };
  window.__pinch = function (cx, cy, d0, d1, steps) {
    var el = document.getElementById('rkla-live');
    window.__tch(el, 'touchstart', [[cx - d0, cy], [cx + d0, cy]]);
    for (var i = 1; i <= steps; i++) {
      var d = d0 + (d1 - d0) * i / steps;
      window.__tch(el, 'touchmove', [[cx - d, cy], [cx + d, cy]]);
    }
    window.__tch(el, 'touchend', [[cx - d1, cy], [cx + d1, cy]]);
    return true;
  };
  window.__pressDrag = function (el, from, to, holdMs) {
    return new Promise(function (res) {
      window.__tch(el, 'touchstart', [from]);
      setTimeout(function () {
        var steps = 8;
        var i = 0;
        var iv = setInterval(function () {
          i++;
          var p = [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps];
          window.__tch(el, 'touchmove', [p]);
          if (i >= steps) { clearInterval(iv); window.__tch(el, 'touchend', [p]); res(true); }
        }, 25);
      }, holdMs);
    });
  };
  window.__swipe = function (el, x, y, dy) {
    window.__tch(el, 'touchstart', [[x, y]]);
    for (var i = 1; i <= 6; i++) window.__tch(el, 'touchmove', [[x, y + dy * i / 6]]);
    window.__tch(el, 'touchend', [[x, y + dy]]);
    return true;
  };
  return 'ok';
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
    errs, cons, R = [], [], {}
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
        pg.wait_for_timeout(1600)
        pg.evaluate("()=>{try{window.rklaLive.setOrder(['rk3d','now'])}catch(e){}}")
        pg.wait_for_timeout(700)
        print(pg.evaluate(TOUCHLIB))

        def stage():
            return pg.evaluate("()=>{const s=document.getElementById('rkla-live-stage');const b=s.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}")
        st = stage()
        cx, cy = st[0] + st[2] / 2, st[1] + st[3] * 0.42

        # ① 핀치(오므리기) → 4칸
        pg.evaluate("([cx,cy])=>window.__pinch(cx,cy,95,45,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["pinch"] = pg.evaluate("()=>({grid: window.RKUX786.grid(), h: window.rklaLive.state().h})")
        pg.screenshot(path=f"{OUT}/12-pinch-grid.png")
        # ② 한 번 더 오므리면 6칸
        pg.evaluate("([cx,cy])=>window.__pinch(cx,cy,95,45,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["pinch2"] = pg.evaluate("()=>({grid: window.RKUX786.grid(), h: window.rklaLive.state().h})")
        pg.screenshot(path=f"{OUT}/13-pinch-6.png")
        # ③ 벌리면 다시 4칸
        pg.evaluate("([cx,cy])=>window.__pinch(cx,cy,45,95,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["pinchOut"] = pg.evaluate("()=>({grid: window.RKUX786.grid(), h: window.rklaLive.state().h})")

        # ④ 바둑판 내리고 꾹 눌러 자리 교환
        pg.evaluate("()=>{try{window.rklaLive.height(208)}catch(e){}}")
        pg.wait_for_timeout(1200)
        R["before"] = pg.evaluate("()=>window.rklaLive.state().order")
        a = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-pane="rk3d"]');
            const b=p.getBoundingClientRect();return [b.x+b.width/2, b.y+40];}""")
        c = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-pane="now"]');
            const b=p.getBoundingClientRect();return [b.x+b.width/2, b.y+b.height/2];}""")
        pg.evaluate("([f,t])=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-pane=\"rk3d\"]');"
                    "return window.__pressDrag(p, f, t, 620);}", [a, c])
        pg.wait_for_timeout(800)
        R["after"] = pg.evaluate("()=>window.rklaLive.state().order")
        R["saved"] = pg.evaluate("()=>localStorage.getItem('rkux-pane-order-v786')")
        pg.screenshot(path=f"{OUT}/10-swap.png")

        # ⑤ 못 놓는 곳(레키 칸 안)으로 끌어다 놓으면 스프링 복귀(자리 그대로)
        a2 = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane:not([hidden])');
            const b=p.getBoundingClientRect();return [b.x+b.width/2, b.y+40];}""")
        pg.evaluate("([f])=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane:not([hidden])');"
                    "return window.__pressDrag(p, f, [f[0], f[1]+260], 620);}", [a2])
        R["spring"] = pg.evaluate("()=>({order: window.rklaLive.state().order, springNow: !!document.querySelector('.rkux-springback')})")
        pg.wait_for_timeout(600)

        # ⑥ 상단 바 쓸어내리기 → 부채꼴 독
        hd = pg.evaluate("()=>{const h=document.querySelector('#rkla-live .rkla-live-hd');const b=h.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}")
        pg.evaluate("([x,y])=>window.__swipe(document.querySelector('#rkla-live .rkla-live-hd'), x, y, 90)",
                    [hd[0] + hd[2] * 0.3, hd[1] + hd[3] * 0.5])
        pg.wait_for_timeout(700)
        R["dock"] = pg.evaluate("""()=>{const d=document.getElementById('rkux-dock');
            return {on: !!d && d.classList.contains('on'), recents: (window.RKUX786.recents()||[]).map(x=>x.k),
                    wins: d? d.querySelectorAll('.rkux-win').length : 0};}""")
        pg.screenshot(path=f"{OUT}/14-dock.png")
        print("LOG:", pg.evaluate("()=>window.__rkuxLog||[]"))
        print(json.dumps(R, ensure_ascii=False, indent=1))
        print("errors:", errs[:5], "console:", cons[:5])
        b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
