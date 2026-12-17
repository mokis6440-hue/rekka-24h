#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""1:1 대화방 — vs-wall 그리드·레키 카드(흰 네모/기울임/잘림) 정밀 진단"""
import os, sys, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://mokis6440-hue.github.io/rekka-24h/?v=788"

PROBE = r"""() => {
  const st = (el) => { if(!el) return null; const c=getComputedStyle(el); const r=el.getBoundingClientRect();
    return {sel:(el.id?'#'+el.id:'.'+String(el.className).trim().split(/\s+/).slice(0,3).join('.')),
      y:Math.round(r.y), x:Math.round(r.x), w:Math.round(r.width), h:Math.round(r.height),
      disp:c.display, pos:c.position, flex:c.flex, hCss:c.height, minH:c.minHeight, maxH:c.maxHeight,
      tr:c.transform, bg:c.backgroundImage.slice(0,70), bc:c.backgroundColor,
      ov:c.overflow, fit:c.objectFit, pad:c.padding, mar:c.margin, radius:c.borderRadius,
      sh:c.boxShadow.slice(0,50)}; };
  const wall = document.querySelector('#rk-vs #vs-wall');
  const q = (s) => document.querySelector('#rk-vs ' + s);
  const out = {};
  if (wall) { const c=getComputedStyle(wall);
    out.wall = {rows:c.gridTemplateRows, cols:c.gridTemplateColumns, disp:c.display, h:Math.round(wall.getBoundingClientRect().height),
                flow:c.gridAutoFlow, gap:c.gap};
    out.wallKids = [...wall.children].map(e => ({tag:e.tagName, cls:String(e.className||'').slice(0,26), id:e.id,
      y:Math.round(e.getBoundingClientRect().y), h:Math.round(e.getBoundingClientRect().height)}));
  }
  out.tv = st(q('#vs-tv-main')); out.bd = st(q('#vs-tv-main > .vs-tv-bd'));
  out.scroll = st(q('.vs-scroll')); out.mid = st(q('.vs-mid'));
  out.hero = st(q('.vs-hero')); out.heroIn = st(q('.vs-hero-in')); out.lekki = st(q('.vs-hero-lekki'));
  out.img = st(q('#vs-hero-img'));
  out.face = st(q('.vs-face')); out.breathe = st(q('.vs-breathe')); out.wave = st(q('.vs-wave'));
  out.dock = st(q('.vs-dock')); out.talk = st(q('.vs-talk'));
  const im = q('#vs-hero-img');
  if (im) out.imgNat = {nw:im.naturalWidth, nh:im.naturalHeight, cw:im.clientWidth, ch:im.clientHeight,
     styleW:im.style.width, styleH:im.style.height, src:im.currentSrc.split('/').slice(-1)[0]};
  // 잘림 검사: 레키 요소 사각형이 무대(.vs-scroll) 안에 들어오는가
  const sc = q('.vs-scroll'), lk = q('.vs-hero-lekki');
  if (sc && lk) { const a=sc.getBoundingClientRect(), b=lk.getBoundingClientRect();
    out.clip = {top:Math.round(b.top-a.top), left:Math.round(b.left-a.left),
      bottomGap:Math.round(a.bottom-b.bottom), rightGap:Math.round(a.right-b.right)}; }
  return out;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    for W, H in [(440, 1000)]:
        ctx = br.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, is_mobile=True, has_touch=True,
                             permissions=["geolocation", "camera", "microphone"],
                             geolocation={"latitude": 37.3345, "longitude": 126.8636},
                             user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
        pg = ctx.new_page()
        pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(6000)
        for _ in range(3):
            pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
            pg.wait_for_timeout(250)
        pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
        pg.wait_for_timeout(4500)
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        print(W, H, json.dumps(pg.evaluate(PROBE), ensure_ascii=False, indent=1)[:6000], flush=True)
        pg.screenshot(path="/workspace/shots/v789/probe-%d.png" % W)
        ctx.close()
    br.close()
