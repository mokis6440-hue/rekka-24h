#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""첫 화면에 속한 요소에 걸리는 규칙을 지연 CSS 파일들에서 모아 core 스타일로 옮긴다.
(부팅 경량화로 CSS 를 나눈 뒤, '숨김 규칙'이 빠져 첫 화면 직후 스타일 없는 글자가 잠깐 보이는 것을 막는다)

사용: python3 css_guard.py <폴더> [--tag mobile] [--apply]
   --apply 를 주면 index.html 의 core <style> 뒤에 <style id="rk-core-guard"> 로 끼워 넣는다.
"""
import json, sys
from playwright.sync_api import sync_playwright
import minisrv, browsers

folder = sys.argv[1]
tag = sys.argv[sys.argv.index("--tag") + 1] if "--tag" in sys.argv else "mobile"
apply = "--apply" in sys.argv

JS = r"""
() => {
  const inScreen = (el) => {
    try {
      if (el.closest('[data-rkh]')) return false;
      if (el.closest('[hidden]')) return false;
      if (el.closest('[role="dialog"]')) return false;
      return true;
    } catch (e) { return false; }
  };
  const live = [];
  document.querySelectorAll('*').forEach(el => {
    if (['STYLE','SCRIPT','NOSCRIPT'].indexOf(el.tagName) >= 0) return;
    if (!inScreen(el)) return;
    live.push(el);
  });
  const cache = {};
  const matches = (sel) => {
    if (Object.prototype.hasOwnProperty.call(cache, sel)) return cache[sel];
    let ok = false;
    try { ok = live.some(el => { try { return el.matches(sel); } catch (e) { return false; } }); } catch (e) { ok = false; }
    cache[sel] = ok;
    return ok;
  };
  const out = [];
  const seen = new Set();
  const push = (txt) => { const t = txt.trim(); if (t && !seen.has(t)) { seen.add(t); out.push(t); } };
  for (const ss of document.styleSheets) {
    let rs; try { rs = ss.cssRules; } catch (e) { continue; }
    const href = ss.href ? ss.href.split('/').pop().split('?')[0] : '';
    const isLazy = /^rkb-s\d+\.css$/.test(href) || /^rkb-eager\.css$/.test(href);
    if (!isLazy) continue;                       /* 이미 core 에 있는 것은 건너뛴다 */
    for (const r of rs) {
      if (r.type === 1) { if (matches(r.selectorText)) push(r.cssText); }
      else if (r.type === 4) {
        let any = false;
        try { for (const r2 of r.cssRules) { if (r2.type === 1 && matches(r2.selectorText)) { any = true; break; } } } catch (e) {}
        if (any) push(r.cssText);
      }
    }
  }
  return {css: out.join('\n'), rules: out.length, live: live.length};
}
"""

port, stop = minisrv.start(folder)
url = "http://127.0.0.1:%d/index.html" % port
with sync_playwright() as p:
    b = browsers.launch(p)
    kw = dict(locale="ko-KR", geolocation={"latitude": 37.3868, "longitude": 126.8636}, permissions=[])
    if tag == "mobile":
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=1, is_mobile=True, has_touch=True, **kw)
    else:
        ctx = b.new_context(viewport={"width": 1280, "height": 800}, **kw)
    pg = ctx.new_page()
    pg.goto(url, wait_until="domcontentloaded", timeout=180000)
    for _ in range(60):
        try:
            ok = pg.evaluate("() => !document.body.classList.contains('booting')")
        except Exception:
            ok = False
        if ok:
            break
        pg.wait_for_timeout(500)
    pg.wait_for_timeout(6000)
    data = pg.evaluate(JS)
    ctx.close(); b.close()
stop()

css = data["css"]
print(f"첫 화면 규칙 {data['rules']}개 · 첫 화면 요소 {data['live']}개 · {len(css.encode())/1024:.0f}KB")
if apply:
    import re
    p = folder.rstrip("/") + "/index.html"
    html = open(p, encoding="utf-8").read()
    if 'id="rk-core-guard"' in html:
        html = re.sub(r'<style id="rk-core-guard">.*?</style>', '', html, flags=re.S)
    block = '<style id="rk-core-guard">\n/* v621c — 첫 화면에 걸리는 규칙은 지연 CSS 에 두지 않는다(스타일 없는 글자가 잠깐 보이지 않게) */\n' + css + '\n</style>\n'
    # core <style> 바로 뒤(=지연 로더 앞)에 넣는다
    m = re.search(r'<script>\s*/\* ══ v621 — 부팅 경량화 로더', html)
    if m:
        html = html[:m.start()] + block + html[m.start():]
    else:
        html = html.replace("</head>", block + "</head>", 1)
    open(p, "w", encoding="utf-8").write(html)
    print("index.html 에 rk-core-guard 삽입:", len(block.encode()) // 1024, "KB")
