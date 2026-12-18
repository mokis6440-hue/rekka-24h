#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791d 로컬 검증 — 손으로 띄운 http 서버(/workspace/work/wt-v791)에서
   ① 대문·서랍·앱 전체 화면에서 자가점검(rkInspector.scan) 글자 겹침 0
   ② 진짜 겹침은 여전히 잡는지(양성 대조 — 일부러 글자를 겹쳐 놓고 1건 이상)
   ③ 탭 줄 끝 10px 페이드 + [통역] 사이 간격 6px
   모바일 393×852 · PC 1280×800 두 벌."""
import os, json, threading, http.server, socketserver, sys

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
ROOT = "/workspace/work/wt-v791"
OUT = "/workspace/shots/v791d"
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Q)
srv.daemon_threads = True
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

VIEWS = [("mobile", 393, 852, True), ("pc", 1280, 800, False)]
fails = []
def check(name, cond, extra=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond: fails.append(name)

SCAN = "() => window.rkInspector.scan()"
SYNTH = """() => {
  var a = document.createElement('div'); a.id='synthA'; a.textContent='가짜겹침테스트A';
  a.style.cssText='position:fixed;left:60px;top:260px;width:180px;height:26px;background:transparent;color:#c00;font-size:14px;z-index:99999';
  var b = document.createElement('div'); b.id='synthB'; b.textContent='가짜겹침테스트B';
  b.style.cssText='position:fixed;left:130px;top:262px;width:180px;height:26px;background:transparent;color:#06c;font-size:14px;z-index:99999';
  var host = (window.rkInspector.activeScreen()||{}).el || document.body;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  var hr = host.getBoundingClientRect();
  a.style.top = Math.round(hr.top) + 260 + 'px'; b.style.top = Math.round(hr.top) + 262 + 'px';
  host.appendChild(a); host.appendChild(b); return (host.id||host.tagName);
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    for tag, w, h, mobile in VIEWS:
        ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=mobile, has_touch=mobile, locale="ko-KR")
        ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method == "POST" else r.continue_())
        ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto("http://127.0.0.1:%d/index.html" % PORT, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(9000)
        pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                               ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
        pg.wait_for_timeout(600)
        ver = pg.evaluate("() => ({insp:(window.rkInspector||{}).v, ver:(window.rkInspector||{}).ver})")
        check("[%s] 감지기 v791d 로드" % tag, ver.get("ver") == "v791d", ver)

        rep = pg.evaluate(SCAN)
        ov = [i for i in rep["items"] if i["type"] == "overlap"]
        check("[%s] 대문 글자 겹침 0" % tag, len(ov) == 0, json.dumps(ov[:4], ensure_ascii=False)[:300] + " screen=%s" % rep["screen"]["id"])
        print("   대문 counts", rep["counts"], flush=True)

        # 앱 전체 화면(있다면)
        op = pg.evaluate("""() => { var b=document.getElementById('gt-app')||document.getElementById('rkla-all');
              if(b){ b.click(); return b.id; } return 'none'; }""")
        pg.wait_for_timeout(1500)
        repA = pg.evaluate(SCAN)
        ovA = [i for i in repA["items"] if i["type"] == "overlap"]
        check("[%s] 앱 전체(%s) 글자 겹침 0" % (tag, op), len(ovA) == 0, json.dumps(ovA[:4], ensure_ascii=False)[:300] + " screen=%s" % repA["screen"]["id"])
        print("   앱전체 counts", repA["counts"], flush=True)
        pg.evaluate("() => { var b=document.getElementById('rk-apps-back')||document.querySelector('.gt-hd-back'); if(b) b.click(); }")
        pg.wait_for_timeout(900)

        # 양성 대조 — 일부러 겹친 글자 (서랍을 닫은 깨끗한 첫 화면에서)
        pg.reload(wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(9000)
        pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                               ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
        pg.wait_for_timeout(500)
        pg.evaluate(SYNTH)
        pg.wait_for_timeout(400)
        repS = pg.evaluate(SCAN)
        ovS = [i for i in repS["items"] if i["type"] == "overlap" and "synth" in (i["sel"] + i.get("label", "")).lower()]
        synth_hit = [i for i in repS["items"] if i["type"] == "overlap" and "가짜겹침" in i.get("label", "")]
        check("[%s] 진짜 겹침은 여전히 잡는다(양성 대조)" % tag, len(synth_hit) >= 1, json.dumps(synth_hit[:2], ensure_ascii=False)[:240])
        pg.evaluate("() => { ['synthA','synthB'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }")

        geo = pg.evaluate("""() => { var tw=document.getElementById('rk-dock-tabs'), tr=document.getElementById('rk-dock-tr');
          if(!tw||!tr) return {miss:1};
          var cs=getComputedStyle(tw);
          return { gap: Math.round(tr.getBoundingClientRect().left - tw.getBoundingClientRect().right),
                   mask: (cs.maskImage||cs.webkitMaskImage||'').slice(0,30),
                   tabsRight: Math.round(tw.getBoundingClientRect().right) }; }""")
        check("[%s] 탭 줄 ↔ [통역] 간격 6px" % tag, geo.get("gap") == 6, geo)
        check("[%s] 탭 줄 오른쪽 페이드" % tag, "linear-gradient" in (geo.get("mask") or ""), geo)
        pg.screenshot(path="%s/%s-full.png" % (OUT, tag))
        print("   JS errors:", errs[:3], flush=True)
        ctx.close()
    br.close()

print("\nFAILS:", fails if fails else "none")
sys.exit(1 if fails else 0)
