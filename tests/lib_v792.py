#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v792 공통 — 로컬 http 서버 + 모바일/PC 브라우저 띄우기 도우미"""
import os, threading, http.server, socketserver, sys

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
ROOT = "/workspace/public-rekka-app"


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=ROOT, **k)

        def log_message(self, *a):
            pass
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Q)
    srv.daemon_threads = True
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return port


DISMISS = """() => {
  var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
  ['rkp-later','rk-boot-veil','rk791-insp','rk-hb-sheet'].forEach(function(i){var x=document.getElementById(i); if(x) try{x.click();}catch(e){}});
  [].slice.call(document.querySelectorAll('body > div')).forEach(function(el){
    try{ var cs=getComputedStyle(el);
      var t=(el.textContent||'').replace(/\\s+/g,'');
      if(cs.position==='fixed' && cs.zIndex>1000 && (t.indexOf('마이크허용')>=0 || t.indexOf('권한')>=0 && t.indexOf('나중에')>=0)) el.parentNode.removeChild(el);
    }catch(e){}
  });
}"""


def newpage(br, port, w=393, h=852, mobile=True, style=None, block_net=True):
    ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2,
                         is_mobile=mobile, has_touch=mobile, locale="ko-KR")
    if block_net:
        ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**",
                  lambda r: r.abort() if r.request.method == "POST" else r.continue_())
        ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    try:
        ctx.grant_permissions(["geolocation", "microphone", "camera"], origin="http://127.0.0.1:%d" % port)
        ctx.set_geolocation({"latitude": 37.3345, "longitude": 126.8636})
    except Exception:
        pass
    pg.add_init_script("try{localStorage.setItem('rk-perm-ok790',JSON.stringify({mic:1,cam:1,geo:1}))}catch(e){}")
    pg.add_init_script("""try{Object.defineProperty(navigator,'permissions',{configurable:true,value:{query:function(){return Promise.resolve({state:'granted'});}}});}catch(e){}""")
    if style:
        pg.add_init_script("try{localStorage.setItem('rk_launcher_v753',JSON.stringify({style:'%s'}))}catch(e){}" % style)
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("http://127.0.0.1:%d/index.html" % port, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    pg.evaluate(DISMISS)
    pg.wait_for_timeout(400)
    return ctx, pg, errs
