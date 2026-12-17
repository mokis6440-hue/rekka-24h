#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""대문(유리 폴더) 화면의 타일·하단 독 목록을 덤프한다 — v790 직행 테스트 준비"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))

DUMP = r"""() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0'; };
  const out = [];
  document.querySelectorAll('[data-run], [data-live-pick], .rkla-run, .gt-ch, .rka-tile, .rkla-dock button, .rkh3-dock button, [class*="dock"] button').forEach(e => {
    if (!vis(e)) return;
    out.push({cls: String(e.className).slice(0, 50), run: e.getAttribute('data-run'), pick: e.getAttribute('data-live-pick'),
      k: e.getAttribute('data-k'), txt: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 26),
      id: e.id || ''});
  });
  const styles = {body: document.body.className, gate: (document.getElementById('rk-gate')||{}).hidden,
    launcher: !!document.getElementById('rkla-root'), apps: (document.getElementById('rk-apps')||{}).hidden};
  return {styles, items: out};
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    print("STYLE", pg.evaluate("()=>{ try{ return localStorage.getItem('rkla-style')||'(none)'; }catch(e){ return 'x'; } }"), flush=True)
    print("DUMP1", json.dumps(pg.evaluate(DUMP), ensure_ascii=False)[:4000], flush=True)
    pg.screenshot(path="/workspace/shots/v790/dbg-home.png")
    print("ERR", errs[:4], flush=True)
    br.close()
