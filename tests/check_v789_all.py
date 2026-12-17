#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 검수 — ① 1:1 대화방 빈 칸/잘림 ② CCTV [더 보기] 지도 아래 줄"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/v789-rekki"
OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
URL = "http://127.0.0.1:%d/index.html?v=789&cb=%d" % (PORT, int(time.time()))

ROOM = r"""() => {
  const bb = (s) => { const e = document.querySelector(s); if (!e) return null;
    const r = e.getBoundingClientRect(); return {y:Math.round(r.y), h:Math.round(r.height), w:Math.round(r.width), b:Math.round(r.bottom), x:Math.round(r.x), r:Math.round(r.right)}; };
  const sc = bb('#rk-vs .vs-scroll'), dk = bb('#rk-vs .vs-dock'), nv = bb('#rk-vs #rk-vs-nav'), tk = bb('#rk-vs .vs-talk');
  const hero = document.querySelector('#rk-vs .vs-hero-lekki');
  const hr = hero ? hero.getBoundingClientRect() : null;
  const scR = document.querySelector('#rk-vs .vs-scroll').getBoundingClientRect();
  const vid = document.querySelector('#rk-vs video.vs-hero-3d.rkh3-win');
  const vr = vid ? vid.getBoundingClientRect() : null;
  const clip = (r) => r ? {top:Math.round(r.top-scR.top), left:Math.round(r.left-scR.left), bottom:Math.round(scR.bottom-r.bottom), right:Math.round(scR.right-r.right)} : null;
  return { tv: bb('#rk-vs #vs-tv-main'), sc, dk, nv, tk,
    gapStageDock: Math.round(dk.y - sc.b), gapDockNav: nv?Math.round(nv.y-dk.b):null,
    gapNavTalk: nv&&tk?Math.round(tk.y-nv.b):null,
    heroClip: clip(hr), vidClip: clip(vr),
    vid: vid?{w:Math.round(vr.width),h:Math.round(vr.height),fit:getComputedStyle(vid).objectFit,blend:getComputedStyle(vid).mixBlendMode,src:(vid.currentSrc||'').split('/').pop()}:null,
    tvBg: getComputedStyle(document.getElementById('vs-tv-main')).backgroundColor,
    tvShadow: getComputedStyle(document.getElementById('vs-tv-main')).boxShadow.slice(0,20),
    totalGap: Math.round((dk.y - sc.b) + (tk.y - (nv?nv.b:dk.b))) };
}"""

CCTV = r"""() => {
  const b = document.getElementById('cctv-more');
  const box = document.getElementById('cctv-mapbox');
  const map = document.getElementById('cctv-map');
  if (!b || !map) return {found:false};
  const br = b.getBoundingClientRect(), mr = map.getBoundingClientRect();
  const cs = getComputedStyle(b);
  return {found:true, parent: b.parentNode ? (b.parentNode.id || b.parentNode.className) : '',
    afterMap: b.previousElementSibling ? (b.previousElementSibling.id || b.previousElementSibling.className) : '',
    pos: cs.position, disp: cs.display, box:{y:Math.round(br.y),h:Math.round(br.height),w:Math.round(br.width)},
    mapBox:{y:Math.round(mr.y),b:Math.round(mr.bottom),h:Math.round(mr.height)},
    belowMap: br.y >= mr.bottom - 1, overlapsMap: br.y < mr.bottom - 1,
    show: b.classList.contains('show')};
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 440, "height": 1000}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(5000)
    for _ in range(3):
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        pg.wait_for_timeout(250)

    # ① 1:1 대화방
    pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
    pg.wait_for_timeout(9000)
    pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
    print("ROOM", json.dumps(pg.evaluate(ROOM), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "v789-room-fixed.png"))
    pg.evaluate("window.rkVsEnd ? window.rkVsEnd() : 0")
    pg.wait_for_timeout(1200)

    # ② CCTV 창
    pg.evaluate("() => { if (window.rkCctvOpen) rkCctvOpen({}); else if (window.runApp) runApp('cctv'); }")
    pg.wait_for_timeout(6000)
    pg.evaluate("() => { const b=document.getElementById('cctv-more'); if(b){ b.classList.add('show','hot'); } }")
    pg.wait_for_timeout(600)
    print("CCTV", json.dumps(pg.evaluate(CCTV), ensure_ascii=False), flush=True)
    el = pg.query_selector('#cctv-mapbox')
    if el:
        el.scroll_into_view_if_needed()
        pg.wait_for_timeout(500)
        el.screenshot(path=os.path.join(OUT, "v789-cctv-map.png"))
    pg.screenshot(path=os.path.join(OUT, "v789-cctv.png"))
    print("ERR", errs[:5], flush=True)
    br.close()
