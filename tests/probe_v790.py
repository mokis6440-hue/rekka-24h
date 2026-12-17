#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 준비 — 계산기/CCTV/관리자 창의 3단 구조를 그대로 덤프해 본다."""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790probe&cb=%d" % (srv.server_address[1], int(time.time()))

DUMP = r"""(sel) => {
  const host = document.querySelector(sel);
  if (!host) return {found:false};
  const info = (e) => {
    const r = e.getBoundingClientRect();
    return {tag:e.tagName.toLowerCase(), id:e.id||'', cls:String(e.className||'').slice(0,70),
      txt:String(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,60),
      w:Math.round(r.width), h:Math.round(r.height), disp:getComputedStyle(e).display};
  };
  const kids = (e)=>[...e.children].filter(c=>c.nodeType===1).map(info);
  const out = {found:true, self:info(host), kids:kids(host)};
  out.pages = [...host.querySelectorAll('.rkc789-page, .cctv-pane')].map(p=>({k:p.getAttribute('data-p')||p.id, kids:kids(p)}));
  return out;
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
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}")
        pg.wait_for_timeout(200)

    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }")
    pg.wait_for_timeout(2500)
    print("CALC", json.dumps(pg.evaluate(DUMP, '#fold-view[data-panel="calc"]'), ensure_ascii=False), flush=True)
    print("CALC-TABS", pg.evaluate("()=>[...document.querySelectorAll('.rkc789-tab')].map(b=>b.textContent.trim())"), flush=True)

    pg.evaluate("()=>{ try{ if(window.closeCalculator) closeCalculator(); }catch(e){} var v=document.getElementById('fold-view'); if(v) v.hidden=true; }")
    pg.wait_for_timeout(800)

    pg.evaluate("()=>{ try{ if (window.rkCctvOpen) rkCctvOpen({}); }catch(e){} }")
    pg.wait_for_timeout(6000)
    print("CCTV", json.dumps(pg.evaluate(DUMP, '#cctv-panes'), ensure_ascii=False), flush=True)
    pg.evaluate("()=>{ try{ if(window.rkCctvClose) rkCctvClose(); }catch(e){} }")
    pg.wait_for_timeout(600)

    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){}; try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(3000)
    print("ADMIN", json.dumps(pg.evaluate(DUMP, '#admin-sheet .rg-card'), ensure_ascii=False), flush=True)
    print("ADMIN-TABS", pg.evaluate("()=>[...document.querySelectorAll('#adm-tabs .cr-tab')].map(b=>b.textContent.trim())"), flush=True)
    print("ERR", errs[:6], flush=True)
    br.close()
