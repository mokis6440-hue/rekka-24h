#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""입·눈 레이어 상태 덤프 — 왜 입이 안 열리는지 확인."""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


from playwright.sync_api import sync_playwright
srv, url = serve()
pw = None
for a in range(25):
    try:
        pw = sync_playwright().start(); break
    except Exception as e:
        print("retry", str(e)[:60]); time.sleep(10)
p = pw
b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
ctx = b.new_context(viewport={"width": 700, "height": 820}, device_scale_factor=2,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
pg.goto(url, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(4500)
pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(2500)
print(json.dumps(pg.evaluate(r"""()=>{
  const out = {fx: []};
  document.querySelectorAll('.rk-face-fx').forEach(el => {
    const lip = el.querySelector('.rk-lip');
    const r = lip ? lip.getBoundingClientRect() : null;
    out.fx.push({cls: el.className, parent: el.parentElement && (el.parentElement.id || el.parentElement.className),
      lip: lip ? {cls: lip.className, disp: getComputedStyle(lip).display, tf: getComputedStyle(lip).transform,
                  rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]} : null,
      lipOn: el.classList.contains('lip-on')});
  });
  const v = document.getElementById('rk-vs');
  out.vs = {hidden: v && v.hidden, st: v && v.getAttribute('data-st'),
            offParent: v && !!v.offsetParent, rect: v ? [Math.round(v.getBoundingClientRect().width), Math.round(v.getBoundingClientRect().height)] : null};
  try { out.state = window.rkLip677.state(); } catch(e) { out.state = String(e); }
  return out;
}"""), ensure_ascii=False, indent=1))
pg.evaluate("()=>{var v=document.getElementById('rk-vs');if(v)v.setAttribute('data-st','answer');window._rkAiSpeakAt=performance.now();}")
pg.wait_for_timeout(900)
print(json.dumps(pg.evaluate(r"""()=>{
  const out = [];
  document.querySelectorAll('.rk-face-fx').forEach(el => {
    const lip = el.querySelector('.rk-lip');
    out.push({cls: el.className, lipOn: el.classList.contains('lip-on'),
      disp: lip ? getComputedStyle(lip).display : null,
      tf: lip ? getComputedStyle(lip).transform : null,
      inner: lip ? getComputedStyle(lip.querySelector('i')).transform : null});
  });
  return out;
}"""), ensure_ascii=False, indent=1))
ctx.close(); b.close(); pw.stop(); srv.shutdown()
