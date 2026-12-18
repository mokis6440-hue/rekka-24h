#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""PC 레키 TV(부채꼴) — 「3D 레키」 배지 ↔ 「레키 TV LIVE」 제목 겹침 실측"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
BASE = "https://rekka24h.kr/rekka-24h/"
CB = int(time.time())
JS = r"""() => {
  function R(el){ if(!el) return null; var r=el.getBoundingClientRect(); return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}; }
  var out = {};
  var b = document.querySelector('.rkla-live-live.rkh3') || document.querySelector('.rkla-live-pane .rkla-live-live');
  var ttl = document.querySelector('.rkla-live-ttl');
  out.badge = {r:R(b), txt:(b&&b.textContent||'').trim(), cs: b?(()=>{var c=getComputedStyle(b);return {pos:c.position,z:c.zIndex,bg:c.backgroundColor,disp:c.display,fs:c.fontSize};})():null};
  out.ttl = {r:R(ttl), cs: ttl?(()=>{var c=getComputedStyle(ttl);return {pos:c.position,z:c.zIndex,bg:c.backgroundColor,disp:c.display};})():null};
  out.hd = R(document.querySelector('.rkla-live-hd'));
  out.pane = R(document.querySelector('.rk3d-pane'));
  if (out.badge.r && out.ttl.r) {
    var A=out.badge.r, B=out.ttl.r;
    var ix=Math.max(A.l,B.l), iy=Math.max(A.t,B.t);
    var x=ix+6, y=iy+Math.max(6,Math.min(A.h,B.h)/2);
    var t=document.elementFromPoint(x,y);
    out.hit = {x:Math.round(x), y:Math.round(y), tag:t?(t.tagName+'.'+String(t.className||'').split(' ')[0]):null};
  }
  out.overlaps = window.rkInspector.scan().items.filter(function(i){return i.type==='overlap';}).map(function(i){return i.label+' | '+i.detail+' | '+i.rect;});
  return out;
}"""
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width":1280,"height":800}, device_scale_factor=2, locale="ko-KR")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    pg = ctx.new_page()
    pg.goto(BASE + "?v=791d&cb=%d" % CB, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(10000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                           ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
    pg.evaluate("() => window.rklaSetStyle('fan')")
    pg.wait_for_timeout(2500)
    print(json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1))
    el = pg.query_selector("#rkla-live")
    if el:
        el.screenshot(path="/workspace/shots/v791d-live/pc-fan-monitor.png")
    br.close()
