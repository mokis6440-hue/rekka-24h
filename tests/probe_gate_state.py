#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""앱 전체 갔다 온 뒤 대문 3D 칸 — 말풍선/오늘의 레키 알약 위에 «무엇이» 있는지 실측"""
import os, threading, http.server, socketserver, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
ROOT = "/workspace/work/wt-v791"
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Q); srv.daemon_threads = True
PORT = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()

JS = r"""() => {
  function chain(el){ var a=[]; while(el && a.length<6){ a.push(el.tagName+(el.id?'#'+el.id:'')+(el.className?'.'+String(el.className).split(' ')[0]:'')); el=el.parentElement;} return a.join(' < '); }
  function R(el){ if(!el) return null; var r=el.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }
  var out = {};
  out.point60 = chain(document.elementFromPoint(60,287));
  out.point120 = chain(document.elementFromPoint(120,287));
  var bub = document.querySelector('span.rkh3-bubble');
  var pill = document.getElementById('rkd-home');
  out.bubble = {r:R(bub), cs: bub?(()=>{var c=getComputedStyle(bub);return {z:c.zIndex,op:c.opacity,bg:c.backgroundColor,disp:c.display};})():null};
  out.pill = {r:R(pill), cs: pill?(()=>{var c=getComputedStyle(pill);return {z:c.zIndex,op:c.opacity,bg:c.backgroundColor,disp:c.display};})():null};
  out.stage = R(document.querySelector('.rkh3-stage'));
  out.pane = R(document.querySelector('.rk3d-pane'));
  return out;
}"""
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=3, is_mobile=True, has_touch=True, locale="ko-KR")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.goto("http://127.0.0.1:%d/index.html"%PORT, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                           ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
    pg.wait_for_timeout(500)
    print("처음:", json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1), flush=True)
    pg.screenshot(path="/workspace/shots/v791d/gate-first.png", clip={"x":0,"y":90,"width":200,"height":230})
    pg.evaluate("() => { var b=document.getElementById('gt-app'); if(b) b.click(); }")
    pg.wait_for_timeout(1600)
    pg.evaluate("() => { var b=document.getElementById('rk-apps-back')||document.querySelector('.gt-hd-back'); if(b) b.click(); }")
    pg.wait_for_timeout(1200)
    print("갔다 온 뒤:", json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1), flush=True)
    pg.screenshot(path="/workspace/shots/v791d/gate-after.png", clip={"x":0,"y":90,"width":200,"height":230})
    br.close()
