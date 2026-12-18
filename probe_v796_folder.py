#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유리 폴더 화면 탐침 — 393×852 에서 폴더 방 DOM·캡처 확인 (v796 지시 3건 대상 찾기)"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True,
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    for sel in ("#rkp-later", ".gt-skip", "#rk-gate .gt-x"):
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click()
                pg.wait_for_timeout(800)
        except Exception:
            pass
    pg.wait_for_timeout(2500)
    pg.screenshot(path=os.path.join(OUT, "folder-1.png"))
    info = pg.evaluate("""() => {
      const pick = (el) => el ? { id: el.id, cls: String(el.className).slice(0,120), n: el.querySelectorAll('*').length } : null;
      const cells = [...document.querySelectorAll('#rkux-grid .rkux-cell, #rkux-multi .mx-cell')].map(c => ({
        k: c.getAttribute('data-uxk'), cls: String(c.className).slice(0,120),
        box: (() => { const r = c.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}; })(),
        txt: (c.textContent||'').replace(/\\s+/g,' ').trim().slice(0,80),
        video: !!c.querySelector('video'), map: !!c.querySelector('.leaflet-container, canvas, .mx-map, #rk-mmap'),
        img: !!c.querySelector('img')
      }));
      const rk3d = [...document.querySelectorAll('video.rk3d-v, video.gt-rk-v, .rkux-cell video, #rkux-grid video')]
        .map(v => ({ cls: String(v.className).slice(0,80), src: (v.getAttribute('src')||'').slice(-40),
                     box: (() => { const r=v.getBoundingClientRect(); const p=v.parentElement.getBoundingClientRect();
                       return {w:Math.round(r.width),h:Math.round(r.height),pw:Math.round(p.width),ph:Math.round(p.height),fit:getComputedStyle(v).objectFit}; })() }));
      const mic = [...document.querySelectorAll('#rkux-dock *, #rkla-dock *, .rk-mic-orb, .rkla-mic, [class*="mic"]')]
        .slice(0, 14).map(e => ({ cls: String(e.className).slice(0,70), id: e.id,
          box: (() => { const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}; })(),
          bg: getComputedStyle(e).backgroundImage.slice(0,60), color: getComputedStyle(e).color }));
      return { grid: cells, videos: rk3d, mic: mic,
               rooms: [...document.querySelectorAll('#rkux-grid, #rkux-multi, #rkla-live-panes, #rkla-dock, #rkux-dock')].map(pick) };
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1)[:6000], flush=True)
    print("errors:", json.dumps(errs[:4], ensure_ascii=False), flush=True)
    br.close()
