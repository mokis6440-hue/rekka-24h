#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""방송·즐길거리6 ↔ EN(통역 단추 span) 겹침 실측 — 실서버 rekka24h.kr, 모바일 393×852
   겹치는 두 요소의 사각형·부모 사각형·스크롤 컨테이너 경계를 그대로 찍는다."""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/?v=791c&cb=%d" % int(time.time())

JS = r"""() => {
  function R(el){ if(!el) return null; var r=el.getBoundingClientRect();
    return {l:Math.round(r.left), t:Math.round(r.top), r:Math.round(r.right), b:Math.round(r.bottom), w:Math.round(r.width), h:Math.round(r.height)}; }
  var out = {vw:innerWidth, vh:innerHeight, url:location.href};
  var dock = document.getElementById('rk-dock');
  out.dock = R(dock);
  var tabsWrap = document.getElementById('rk-dock-tabs');
  out.tabsWrap = R(tabsWrap);
  if (tabsWrap) out.tabsScroll = {sw:tabsWrap.scrollWidth, cw:tabsWrap.clientWidth, sl:tabsWrap.scrollLeft,
    ov:getComputedStyle(tabsWrap).overflowX};
  var tr = document.getElementById('rk-dock-tr');
  out.tr = R(tr);
  out.trSpan = tr ? R(tr.querySelector('span')) : null;
  out.trSpanText = tr && tr.querySelector('span') ? tr.querySelector('span').textContent : null;
  out.tabs = [];
  document.querySelectorAll('#rk-dock-tabs .rkdb-tab').forEach(function(b){
    out.tabs.push({txt:b.textContent, r:R(b)});
  });
  out.dockRectInDoc = dock ? (function(){var r=dock.getBoundingClientRect();return {l:r.left,t:r.top};})() : null;
  /* 겹침 후보 — 통역 span 사각형과 겹치는 탭 */
  var sp = tr ? tr.querySelector('span') : null;
  if (sp) { var s = sp.getBoundingClientRect();
    out.overlapWith = [];
    document.querySelectorAll('#rk-dock-tabs .rkdb-tab').forEach(function(b){
      var r=b.getBoundingClientRect();
      var ow=Math.min(r.right,s.right)-Math.max(r.left,s.left);
      var oh=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
      if (ow>0 && oh>0) out.overlapWith.push({txt:b.textContent, ow:Math.round(ow), oh:Math.round(oh)});
    });
  }
  /* 탭 줄 부모 체인 — 각 부모 사각형과 overflow */
  out.chain = [];
  var n = tabsWrap;
  for (var i=0; n && i<7; i++) { var cs=getComputedStyle(n);
    out.chain.push({id:n.id||n.className.slice(0,40), r:R(n), ovX:cs.overflowX, ovY:cs.overflowY, pos:cs.position, pad:cs.padding, gap:cs.gap, z:cs.zIndex});
    n = n.parentElement; }
  return out;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                         locale="ko-KR",
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method == "POST" else r.continue_())
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d); }""")
    print("=== 홈 (대문) ===")
    print(json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1))
    # 앱 전체 서랍 열기
    opened = pg.evaluate("""() => {
      var b = document.getElementById('rkla-all') || document.querySelector('[data-rkla-all], .rkla-allbtn');
      if (b) { b.click(); return 'click:' + (b.id||b.className); }
      if (window.rklaOpen) { try { window.rklaOpen('all'); return 'fn'; } catch(e) { return 'fn-err:'+e; } }
      return 'none';
    }""")
    print("drawer open ->", opened)
    pg.wait_for_timeout(1800)
    print("=== 서랍(rkla) ===")
    print(json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1))
    shot = "/workspace/shots/rkdb-en-overlap-before.png"
    os.makedirs("/workspace/shots", exist_ok=True)
    pg.screenshot(path=shot)
    print("shot", shot, "errs", errs[:3])
    br.close()
