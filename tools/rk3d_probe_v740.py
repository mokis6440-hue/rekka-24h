#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""3D 영상 레키 상태 점검 — 대화방에서 영상이 흐르는지 / 2D 파츠가 숨었는지."""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = "/workspace/shots/rk3d"
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


from playwright.sync_api import sync_playwright
srv, url = serve()
pw = None
for a in range(30):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = None
for a in range(30):
    try:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
                                              "--renderer-process-limit=1", "--autoplay-policy=no-user-gesture-required"])
        break
    except Exception:
        time.sleep(10)
ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
errs = []
pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
pg.on("console", lambda m: errs.append("console:" + m.text[:160]) if m.type == "error" else None)
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
pg.goto(url, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(5000)
# 대문 먼저
pg.screenshot(path=os.path.join(OUT, "gate.png"))
print("gate", json.dumps(pg.evaluate(r"""()=>{
  const box=document.querySelector('#rk-gate .gt-rk-box');
  if(!box) return null;
  const vs=[...box.querySelectorAll('video.gt-rk-v')].map(v=>({cls:v.className,paused:v.paused,rs:v.readyState,w:v.videoWidth}));
  const arms=box.querySelector('.rkl-arms');
  const img=box.querySelector('img.rkl-img');
  return {boxCls:box.className, vids:vs,
    arms: arms?getComputedStyle(arms).display:null,
    img: img?getComputedStyle(img).display:null,
    fx: box.querySelector('.rk-face-fx')?getComputedStyle(box.querySelector('.rk-face-fx')).display:null,
    size:[Math.round(box.getBoundingClientRect().width),Math.round(box.getBoundingClientRect().height)]};
}"""), ensure_ascii=False), flush=True)
pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(4000)
pg.screenshot(path=os.path.join(OUT, "vs.png"))
print("vs", json.dumps(pg.evaluate(r"""()=>{
  const vs=document.getElementById('rk-vs'), face=document.getElementById('vs-face');
  const vids=[...document.querySelectorAll('#rk-vs video.vs-hero-3d')].map(v=>({cls:v.className,paused:v.paused,rs:v.readyState,w:v.videoWidth}));
  return {vsCls:vs.className, faceCls:face.className, vids,
    arms: (()=>{const a=face.querySelector('.rkl-arms');return a?getComputedStyle(a).display:null})(),
    img: (()=>{const i=document.getElementById('vs-hero-img');return i?getComputedStyle(i).visibility+'/'+getComputedStyle(i).display:null})(),
    fx: (()=>{const f=face.querySelector('.rk-face-fx');return f?getComputedStyle(f).display:null})(),
    rk3d: !!(window.rkRekki3D&&window.rkRekki3D.live), cur: window.rkRekki3D?window.rkRekki3D.cur:null,
    face:[Math.round(face.getBoundingClientRect().width),Math.round(face.getBoundingClientRect().height)]};
}"""), ensure_ascii=False), flush=True)
time.sleep(0.1)
pg.screenshot(path=os.path.join(OUT, "vs2.png"))
# 4채널
pg.evaluate("()=>{try{window.rkSplit.ch4()}catch(e){}}")
pg.wait_for_timeout(3500)
pg.screenshot(path=os.path.join(OUT, "ch4.png"))
print("ch4", json.dumps(pg.evaluate(r"""()=>{
  const vs=document.getElementById('rk-vs');
  const cell=document.querySelector('#vs-face');
  const vids=[...document.querySelectorAll('#rk-vs video.vs-hero-3d')].map(v=>({cls:v.className,paused:v.paused,rs:v.readyState}));
  return {hidden:vs.hidden, lay:vs.getAttribute('data-rklay'), vids,
    face: cell?[Math.round(cell.getBoundingClientRect().width),Math.round(cell.getBoundingClientRect().height)]:null};
}"""), ensure_ascii=False), flush=True)
print("errors", json.dumps(errs[:8], ensure_ascii=False), flush=True)
ctx.close(); b.close(); pw.stop(); srv.shutdown()
