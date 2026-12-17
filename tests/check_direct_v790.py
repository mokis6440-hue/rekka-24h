#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 전수 직행 테스트 — 유리 폴더 8칸 + 내 바탕 아이콘 + 전체 메뉴 타일 + 대문 타일
   하나도 «▷ 바로 실행» 중간 안내(#rkm)로 빠지지 않는지 확인한다."""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
OUT = "/workspace/shots/v790"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))

STATE = r"""() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const ids = ['rkm','cctv-sheet','fold-view','admin-sheet','rk-vs','rk-apps','rk-gate','cust-sheet','veh-sheet',
    'partner-sheet','shop-sheet','fleet-sheet','call-ask','radio-sheet','guide-sheet','rk-pub','rkpb-root',
    'rkd-doc','rkd-tax','rkd-card','rkla-live','rknaver-sheet','rk-fb-guide','rk-shorts','msg-sheet','rk-msg','rkla-live'];
  const open = [];
  ids.forEach(id => { const e = document.getElementById(id); if (e && vis(e)) open.push(id); });
  const sheets = [...document.querySelectorAll('.reg-sheet, .cam-sheet, .guide-sheet, .fold-view')].filter(vis)
    .map(e => e.id || e.className.split(' ')[0]);
  return {intro: vis(document.getElementById('rkm')), open, sheets: [...new Set(sheets)].slice(0,6),
    body: document.body.className};
}"""

RESET = r"""() => {
  try { if (window.rkMenuList) window.rkMenuList(); } catch (e) {}
  try { if (window.rkCloseAll) window.rkCloseAll(); } catch (e) {}
  try { if (window.rkVsEnd) window.rkVsEnd(); } catch (e) {}
  try { if (window.rkCctvClose) window.rkCctvClose(); } catch (e) {}
  try { if (window.closeAdminSheet) closeAdminSheet(); } catch (e) {}
  try { if (window.closeCalculator) closeCalculator(); } catch (e) {}
  try { if (window.rklaLive && rklaLive.unmount) rklaLive.unmount(); } catch (e) {}
  try { const f = document.getElementById('fold-view'); if (f) f.hidden = true; } catch (e) {}
  try { document.querySelectorAll('.reg-sheet').forEach(s => { s.hidden = true; }); } catch (e) {}
}"""

CLICK = r"""(k) => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const cell = [...document.querySelectorAll('[data-uxk="' + k + '"]')].filter(vis)[0];
  if (cell) { cell.click(); return 'cell'; }
  if (typeof window.rklaRunApp === 'function') { return 'runApp:' + !!window.rklaRunApp(k); }
  return 'none';
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)

    keys = ['rk3d', 'now', 'naver', 'cctv', 'pub', 'inc', 'yt', 'fee']
    rows = []
    for k in keys:
        pg.evaluate(RESET); pg.wait_for_timeout(700)
        how = pg.evaluate(CLICK, k)
        pg.wait_for_timeout(2000)
        st = pg.evaluate(STATE)
        rows.append({"k": k, "how": how, "intro": st["intro"], "open": st["open"], "sheets": st["sheets"]})
        print("TILE", k, json.dumps(rows[-1], ensure_ascii=False), flush=True)
        if k in ('naver', 'fee', 'cctv'):
            pg.screenshot(path=os.path.join(OUT, "direct-%s.png" % k))
    print("FAIL-INTRO", [r["k"] for r in rows if r["intro"]], flush=True)
    print("NO-OPEN", [r["k"] for r in rows if not r["open"]], flush=True)

    # 내 바탕 아이콘 [data-run] + 전체 메뉴 타일
    pg.evaluate(RESET); pg.wait_for_timeout(700)
    runs = pg.evaluate("""()=>{const vis=(e)=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>4&&r.height>4&&cs.display!=='none'&&cs.visibility!=='hidden';};
      return [...document.querySelectorAll('[data-run]')].filter(vis).map(e=>({id:e.getAttribute('data-run'), t:(e.textContent||'').trim().slice(0,12)}));}""")
    print("RUNS", json.dumps(runs, ensure_ascii=False), flush=True)
    rows2 = []
    for it in runs:
        if not it["id"]:
            continue
        pg.evaluate(RESET); pg.wait_for_timeout(600)
        pg.evaluate("""(id)=>{const vis=(e)=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>4&&r.height>4&&cs.display!=='none'&&cs.visibility!=='hidden';};
          const b=[...document.querySelectorAll('[data-run="'+id+'"]')].filter(vis)[0]; if(b) b.click();}""", it["id"])
        pg.wait_for_timeout(1800)
        st = pg.evaluate(STATE)
        rows2.append({"id": it["id"], "t": it["t"], "intro": st["intro"], "open": st["open"]})
        print("RUN", it["id"], json.dumps(rows2[-1], ensure_ascii=False), flush=True)
    print("FAIL-RUN-INTRO", [r["id"] for r in rows2 if r["intro"]], flush=True)
    print("ERR", errs[:8], flush=True)
    br.close()
