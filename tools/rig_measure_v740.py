#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 관절 좌표 실측 — 손/손목/팔꿈치/어깨가 그림(512×380) 좌표에서 어디에 있는지."""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def wait_js(pg, js, timeout=25):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(60)
    return False


JS = r"""
() => {
  const face = document.getElementById('vs-face');
  const hero = document.getElementById('vs-hero');
  if (!face) return {err:'no face'};
  const fr = face.getBoundingClientRect();
  const u = fr.width / 512;
  const out = {face:{w:fr.width,h:fr.height}, u:u, hero: hero?hero.getBoundingClientRect().width:0};
  const sel = {cuff_l:'.rkl-arm.l > .rkl-cuff', wrist_l:'.rkl-arm.l .rkl-wrist', elb_l:'.rkl-arm.l .rkl-elb',
               hand_l:'.rkl-arm.l .rkl-hand img', ua_l:'.rkl-arm.l .rkl-ua', fa_l:'.rkl-arm.l .rkl-fa',
               cuff_r:'.rkl-arm.r > .rkl-cuff', wrist_r:'.rkl-arm.r .rkl-wrist', elb_r:'.rkl-arm.r .rkl-elb',
               hand_r:'.rkl-arm.r .rkl-hand img'};
  for (const k in sel) {
    const e = document.querySelector(sel[k]);
    if (!e) { out[k]=null; continue; }
    const r = e.getBoundingClientRect();
    out[k] = {cx:+(((r.x+r.width/2)-fr.x)/u).toFixed(1), cy:+(((r.y+r.height/2)-fr.y)/u).toFixed(1),
              w:+(r.width/u).toFixed(1), h:+(r.height/u).toFixed(1)};
  }
  try { const st = window.rkLive.state(); out.state = {handL: st.handL, gest: st.ges}; } catch(e) {}
  try { const E = window.rkLive._E; out.hand = {l:E.hand.l, r:E.hand.r}; out.gest=E.gest.name; } catch(e) {}
  // 입(무스) 위치
  const mo = document.getElementById('vs-mouth');
  if (mo) { const r = mo.getBoundingClientRect(); out.mouth = {x:+(((r.x)-fr.x)/u).toFixed(1), y:+((r.y-fr.y)/u).toFixed(1), w:+(r.width/u).toFixed(1), h:+(r.height/u).toFixed(1)}; }
  return out;
}
"""


def main():
    from playwright.sync_api import sync_playwright
    srv, url = serve()
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
        pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        pg.goto(url, wait_until="domcontentloaded", timeout=120000)
        pg.wait_for_timeout(4500)
        pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
        pg.wait_for_timeout(2500)
        wait_js(pg, "()=>!!window.rkLive && !!document.querySelector('.rkl-arm.l .rkl-hand img')", 25)
        pg.wait_for_timeout(1200)
        for g in sys.argv[1:] or ["rest"]:
            if g != "rest":
                pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", g)
                pg.wait_for_timeout(1100)
            print(g, json.dumps(pg.evaluate(JS), ensure_ascii=False), flush=True)
        ctx.close(); b.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
