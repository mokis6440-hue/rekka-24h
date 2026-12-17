#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v773 PC 상황실 월 검증 — 1280×800 에서 20 · 30 · 50칸 바둑판 · 지연 연결 · 클릭 → 메인 1화면"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/cctv-v773"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv
TAG = "live-pc" if LIVE else "local-pc"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
else:
    srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n)


def launch(p, tries=12, wait=8):
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox"], env=ENV)
        except Exception as e:
            print("  ..retry", i + 1, str(e)[:60], flush=True)
            time.sleep(wait)


STATE = """() => { const s = window.rkRoomState ? rkRoomState() : null; const g = document.getElementById('cctv-room');
  const cells = g ? g.querySelectorAll('.rkc-rt') : [];
  const live = [...cells].filter(c => { const v = c.querySelector('video'); return v && v.videoWidth > 0; }).length;
  return {s: s, cells: cells.length, live: live, cols: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0,
          bar: !!document.getElementById('cctv-room-bar'), main: (document.getElementById('cctv-now-name')||{}).textContent}; }"""


with sync_playwright() as pw:
    br = launch(pw)
    ctx = br.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR",
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(6000)
    try:
        l = pg.query_selector('#rkp-later')
        if l and l.is_visible(): l.click()
    except Exception:
        pass
    pg.evaluate("() => rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'})")
    pg.wait_for_timeout(2000)
    for _ in range(40):
        n = pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")
        if n >= 4: break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(6000)
    st = pg.evaluate(STATE)
    print("start:", json.dumps({k: st[k] for k in ("cells", "cols", "bar", "main")}, ensure_ascii=False), flush=True)
    check("PC에서는 상황실 모드로 시작", bool(st["s"] and st["s"]["on"]), st["s"] and st["s"]["on"])
    check("격자 4~7열", 4 <= st["cols"] <= 7, st["cols"])
    check("칸 수 선택 줄이 보인다", st["bar"] is True)
    pg.screenshot(path=os.path.join(OUT, "%s-1-wall20.png" % TAG))

    for n in (30, 50):
        pg.evaluate("(n) => { const b=document.querySelector('#cctv-room-bar .rkc-rb-n[data-n=\"'+n+'\"]'); if(b) b.click(); }", n)
        pg.wait_for_timeout(9000)
        st2 = pg.evaluate(STATE)
        print("n=%d:" % n, json.dumps({k: st2[k] for k in ("cells", "live", "cols")}, ensure_ascii=False), flush=True)
        check("%d칸을 고르면 %d칸이 깔린다" % (n, n), st2["cells"] == n, st2["cells"])
        check("%d칸 — 화면에 보이는 칸이 실제로 재생 중" % n, st2["live"] >= 2, st2["live"])
        pg.screenshot(path=os.path.join(OUT, "%s-2-wall%d.png" % (TAG, n)))

    # 칸 클릭 → 메인 1화면
    before = pg.evaluate("() => (document.getElementById('cctv-now-name')||{}).textContent")
    box = pg.evaluate("""() => { const c=[...document.querySelectorAll('#cctv-room .rkc-rt')].find(x=>x.querySelector('video') && x.querySelector('video').videoWidth>0);
        if(!c) return null; const r=c.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, nm:(c.querySelector('.rkc-rt-nm')||{}).textContent}; }""")
    if box:
        pg.mouse.click(box["x"], box["y"])
        pg.wait_for_timeout(4000)
    after = pg.evaluate("() => (document.getElementById('cctv-now-name')||{}).textContent")
    print("click:", before, "→", after, box and box.get("nm"), flush=True)
    check("칸을 클릭하면 메인 1화면에 그 CCTV가 크게", after != before and box and (after or "").replace("[", "").find((box["nm"] or "")[:5]) >= 0, (before, after, box and box["nm"]))
    pg.screenshot(path=os.path.join(OUT, "%s-3-main.png" % TAG))
    check("JS 오류 0", len(errs) == 0, errs[:3])
    print("FAILED:", FAIL or "none", flush=True)
    br.close()
