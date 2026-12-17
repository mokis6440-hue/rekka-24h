#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 1:1 대화방 검수 — 빈 칸 0 · 레키 잘림 0 · 흰 카드 없음"""
import os, sys, time, threading, functools, json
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

PROBE = r"""() => {
  const bb = (s) => { const e = document.querySelector(s); if (!e) return null;
    const r = e.getBoundingClientRect(); return {y:Math.round(r.y), h:Math.round(r.height), w:Math.round(r.width), b:Math.round(r.bottom), x:Math.round(r.x), r:Math.round(r.right)}; };
  const vs = document.getElementById('rk-vs');
  const sc = bb('#rk-vs .vs-scroll'), dk = bb('#rk-vs .vs-dock'), tk = bb('#rk-vs .vs-talk'), tv = bb('#rk-vs #vs-tv-main');
  const hero = document.querySelector('#rk-vs .vs-hero-lekki');
  const hr = hero ? hero.getBoundingClientRect() : null;
  const img = document.querySelector('#rk-vs .vs-hero-img');
  const vid = document.querySelector('#rk-vs video.vs-hero-3d.on, #rk-vs video.vs-hero-3d.rkh3-win');
  const vr = vid ? vid.getBoundingClientRect() : null;
  const scE = document.querySelector('#rk-vs .vs-scroll');
  const scR = scE ? scE.getBoundingClientRect() : null;
  const clipOf = (r) => r && scR ? {top:Math.round(r.top-scR.top), left:Math.round(r.left-scR.left),
    bottom:Math.round(scR.bottom-r.bottom), right:Math.round(scR.right-r.right)} : null;
  return {
    win: {w:innerWidth, h:innerHeight},
    cls: vs ? vs.className : '', rklay: vs ? vs.getAttribute('data-rklay') : '',
    tv, sc, dk, tk,
    gapStageToDock: (sc && dk) ? Math.round(dk.y - sc.b) : null,
    gapDockToTalk: (dk && tk) ? Math.round(tk.y - dk.b) : null,
    heroClip: clipOf(hr), vidClip: clipOf(vr),
    vid: vid ? {id:vid.id, fit:getComputedStyle(vid).objectFit, blend:getComputedStyle(vid).mixBlendMode,
                src:(vid.currentSrc||'').split('/').pop(), w:Math.round(vr.width), h:Math.round(vr.height)} : null,
    img: img ? {blend:getComputedStyle(img).mixBlendMode, fit:getComputedStyle(img).objectFit,
                src:(img.currentSrc||'').split('/').pop()} : null,
    tvBg: getComputedStyle(document.querySelector('#rk-vs #vs-tv-main')).backgroundColor,
    tvShadow: getComputedStyle(document.querySelector('#rk-vs #vs-tv-main')).boxShadow.slice(0,24),
    emptyPixel: (() => { try { const el = document.elementFromPoint(innerWidth/2, (sc?sc.b:0) + 40);
      return el ? (el.id || String(el.className).slice(0,30)) : null; } catch(e) { return 'x'; } })()
  };
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    for W, H in [(440, 1000), (393, 852)]:
        ctx = br.new_context(viewport={"width": W, "height": H}, device_scale_factor=2,
                             is_mobile=True, has_touch=True,
                             permissions=["geolocation", "camera", "microphone"],
                             geolocation={"latitude": 37.3345, "longitude": 126.8636},
                             user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                        "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
        pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(5000)
        for _ in range(3):
            pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
            pg.wait_for_timeout(250)
        pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
        pg.wait_for_timeout(9000)
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        d = pg.evaluate(PROBE)
        print(W, H, json.dumps(d, ensure_ascii=False), flush=True)
        pg.screenshot(path=os.path.join(OUT, "v789-room-%d.png" % W))
        # 1:1 대화방 안에서 오늘의 레키 시트도 확인
        pg.evaluate("window.rkDaily.open()")
        pg.wait_for_timeout(1800)
        pg.screenshot(path=os.path.join(OUT, "v789-sheet-%d.png" % W))
        pg.evaluate("window.rkDaily.close()")
        print("ERR", errs[:4], flush=True)
        ctx.close()
    br.close()
