#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""1:1 대화방 — 빈 흰 공간의 정체 찾기(요소 히트 테스트 + 박스 목록)"""
import os, sys, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://mokis6440-hue.github.io/rekka-24h/?v=788"
OUT = "/workspace/shots/v789"

PROBE = r"""() => {
  const path = (el) => { const o=[]; while(el && el!==document.body){ o.unshift((el.id?('#'+el.id):el.tagName.toLowerCase())+(el.className&&typeof el.className==='string'?('.'+el.className.trim().split(/\s+/).join('.')):'')); el=el.parentElement; } return o.join(' > '); };
  const pts = [[220,340],[220,420],[220,500],[220,300],[220,620],[220,700]];
  const hits = pts.map(([x,y]) => { const e = document.elementFromPoint(x,y); const r = e?e.getBoundingClientRect():null;
    return {x,y, path: e?path(e):null, box: r?{y:Math.round(r.y),h:Math.round(r.height),w:Math.round(r.width)}:null,
            bg: e?getComputedStyle(e).backgroundImage.slice(0,60):null, bc: e?getComputedStyle(e).backgroundColor:null}; });
  const vs = document.getElementById('rk-vs');
  const box = (el) => { if(!el) return null; const r=el.getBoundingClientRect(); const cs=getComputedStyle(el);
    return {cls:String(el.className||el.id||el.tagName).slice(0,36), y:Math.round(r.y), h:Math.round(r.height), w:Math.round(r.width), disp:cs.display, m:cs.marginTop+'/'+cs.marginBottom, p:cs.paddingTop+'/'+cs.paddingBottom, minH:cs.minHeight, hCss:cs.height}; };
  const all = vs ? [...vs.querySelectorAll('*')].filter(e=>{ const r=e.getBoundingClientRect(); return r.height>60 && r.width>100; }).slice(0,26).map(box) : [];
  return {hits, big: all, vsCls: vs?vs.className:''};
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 440, "height": 1000}, device_scale_factor=1,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        pg.wait_for_timeout(300)
    pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
    pg.wait_for_timeout(4500)
    pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
    print(json.dumps(pg.evaluate(PROBE), ensure_ascii=False, indent=1)[:5000])
    br.close()
