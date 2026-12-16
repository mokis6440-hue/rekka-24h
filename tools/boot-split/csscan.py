#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""첫 화면에 실제로 쓰이는 CSS 규칙이 어느 것인지 브라우저에게 물어본다.
   기준: 그 선택자가 '지금 화면에 그려지고 있는' 요소에 하나라도 걸리면 첫 화면 필요 규칙.
   결과: css_core.json  {"<style 인덱스>": [규칙 인덱스, ...], ...}  (@media 는 통째로, @keyframes 는 쓰이는 것만)
사용: python3 csscan.py <폴더> [--tag mobile|pc] [--out 파일]
"""
import json, sys
from playwright.sync_api import sync_playwright
import minisrv, browsers

folder = sys.argv[1]
tag = sys.argv[sys.argv.index("--tag") + 1] if "--tag" in sys.argv else "mobile"
outp = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "/workspace/work/boot-tools/css_core.json"

JS = r"""
() => {
  const sheets = Array.from(document.querySelectorAll('style'));
  const res = {sheets: [], kept: {}, matchSel: {}, anim: {}};
  /* 지금 그려지는 요소들 */
  const live = [];
  document.querySelectorAll('*').forEach(el => {
    if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT' || el.tagName === 'NOSCRIPT') return;
    if (el.getClientRects().length === 0) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    live.push(el);
  });
  let matches = (sel) => {
    if (!sel) return false;
    if (Object.prototype.hasOwnProperty.call(res.matchSel, sel)) return res.matchSel[sel];
    let ok = false;
    try { ok = live.some(el => { try { return el.matches(sel); } catch (e) { return false; } }); } catch (e) { ok = false; }
    res.matchSel[sel] = ok;
    return ok;
  };
  const animNames = new Set();
  sheets.forEach((st, si) => {
    const sh = st.sheet;
    if (!sh) { res.sheets.push(0); return; }
    const keep = [];
    let i = 0;
    for (const rule of sh.cssRules) {
      let k = false;
      if (rule.type === 1) {                     /* style rule */
        k = matches(rule.selectorText);
        if (k) {
          const cssText = rule.style && rule.style.cssText || '';
          const m = cssText.match(/animation(?:-name)?\s*:\s*([^;]+)/g) || [];
          m.forEach(x => x.split(':')[1].trim().split(/[\s,]+/).forEach(n => { if (n && n !== 'none') animNames.add(n); }));
        }
      } else if (rule.type === 4 || rule.type === 12) {   /* @media / @supports */
        try {
          for (const r2 of rule.cssRules) {
            if (r2.type === 1 && matches(r2.selectorText)) { k = true; break; }
          }
        } catch (e) { k = false; }
      } else if (rule.type === 7) {               /* @keyframes — 쓰이는 것만 */
        k = false;                                /* 아래에서 한 번 더 훑는다 */
      } else {
        k = true;                                 /* :root-ish, @font-face, @page, @import 등은 남긴다 */
      }
      if (k) keep.push(i);
      i++;
    }
    res.kept[si] = keep;
    res.sheets.push(sh.cssRules.length);
    const arr = Array.from(sh.cssRules);
    res.text = res.text || [];
    res.text.push({
      fp: '',   /* 아래 파이썬에서 본문 해시로 채운다 */
      keep: keep.map(i => arr[i].cssText).join('\n'),
      drop: arr.filter((r, k) => keep.indexOf(k) < 0).map(r => r.cssText).join('\n'),
      all: arr.map(r => r.cssText)
    });
  });
  /* keyframes: actually referenced names */
  const kf = {};
  sheets.forEach((st, si) => {
    const sh = st.sheet; if (!sh) return;
    let i = 0;
    for (const rule of sh.cssRules) {
      if (rule.type === 7 && animNames.has(rule.name)) {
        if (!res.kept[si]) res.kept[si] = [];
        if (res.kept[si].indexOf(i) < 0) res.kept[si].push(i);
      }
      i++;
    }
  });
  res.anim = Array.from(animNames);
  res.live = live.length;
  return res;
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
    pg.goto(url, wait_until="load", timeout=180000)
    pg.wait_for_timeout(9000)
    data = pg.evaluate(JS)
    # 각 style 본문 원문(공백 정리)을 받아 해시 키로 쓴다 — 배너 글자가 같은 블록이 많아 앞 40자로는 구분이 안 된다
    raws = pg.evaluate("()=>Array.from(document.querySelectorAll('style')).map(s=>s.textContent||'')")
    ctx.close(); b.close()
stop()
import hashlib
for t, raw in zip(data["text"], raws):
    t["fp"] = hashlib.sha1(" ".join(raw.split()).encode()).hexdigest()[:16]
    t["len"] = len(raw)
json.dump(data, open(outp, "w"), ensure_ascii=False)
tot = sum(data["sheets"])
kept = sum(len(v) for v in data["kept"].values())
print(f"style 요소 {len(data['sheets'])}개 · 규칙 {tot}개 · 첫 화면 필요 {kept}개 ({kept/max(tot,1)*100:.0f}%) · 보이는 요소 {data['live']} · 애니메이션 이름 {len(data['anim'])}")
