#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v796 PC 검증 — 1920×1080 에서 상황실 2·4·8·10·20·30·40·50·100칸 · CSS 그리드 뼈대 · 동시 스트림 상한 ·
   사고·IC통제 칸 경광등 점멸 · 일반 돌발 무음 표시 · JS 오류 0 · 캡처 저장"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv
TAG = "live-pc" if LIVE else "local-pc"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html?v=796"
else:
    srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n)


def launch(p, tries=10, wait=6):
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        except Exception as e:
            print("  ..retry", i + 1, str(e)[:60], flush=True)
            time.sleep(wait)


STATE = """() => {
  const s = window.rkRoomState ? rkRoomState() : null;
  const g = document.getElementById('cctv-room');
  const cells = g ? [...g.querySelectorAll('.rkc-rt')] : [];
  const live = cells.filter(c => { const v = c.querySelector('video'); return v && v.videoWidth > 0; }).length;
  const withSrc = cells.filter(c => { const v = c.querySelector('video'); return v && (v.getAttribute('src') || v.src); }).length;
  return {
    s: s, cells: cells.length, live: live, withSrc: withSrc,
    cols: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0,
    gtc: g ? g.style.gridTemplateColumns : '',
    bar: !!document.getElementById('cctv-room-bar'),
    note: (document.getElementById('cctv-room-note') || {}).textContent || '',
    alert: document.querySelectorAll('#cctv-room .rkc-rt.rkc-alert').length,
    watch: document.querySelectorAll('#cctv-room .rkc-rt.rkc-watch').length,
    badge: [...document.querySelectorAll('#cctv-room .rkc-rt-inc')].filter(b => !b.hidden).length
  };
}"""

with sync_playwright() as pw:
    br = launch(pw)
    ctx = br.new_context(viewport={"width": 1920, "height": 1080}, locale="ko-KR",
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(5500)
    try:
        l = pg.query_selector('#rkp-later')
        if l and l.is_visible():
            l.click()
    except Exception:
        pass
    try:
        pg.wait_for_function("() => window.rkCctvOpen && window.rkCctvOpen.__rkb !== 1 && window.rkCctv", timeout=60000)
    except Exception as e:
        print("  ..rkCctvOpen 준비 대기 실패:", str(e)[:120], flush=True)
    pg.evaluate("() => window.rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'})")
    pg.wait_for_timeout(2500)
    for _ in range(30):
        n = pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")
        if n >= 4:
            break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(5000)
    st = pg.evaluate(STATE)
    print("start:", json.dumps({k: st[k] for k in ("cells", "cols", "bar", "gtc")}, ensure_ascii=False), flush=True)
    check("PC에서는 상황실 모드로 시작", bool(st["s"] and st["s"]["on"]), st["s"] and st["s"]["on"])
    check("칸 수 칩 9개(2·4·8·10·20·30·40·50·100)", pg.evaluate("() => document.querySelectorAll('#cctv-room-bar .rkc-rb-n').length") == 9)
    chips = pg.evaluate("() => [...document.querySelectorAll('#cctv-room-bar .rkc-rb-n')].map(b=>b.getAttribute('data-n'))")
    check("40칸 칩이 있다", "40" in chips, chips)

    want_cols = {2: 2, 4: 2, 8: 4, 10: 5, 20: 5, 30: 6, 40: 8, 50: 10, 100: 12}
    for n in (2, 4, 8, 10, 20, 30, 40, 50, 100):
        pg.evaluate("(n) => { const b=document.querySelector('#cctv-room-bar .rkc-rb-n[data-n=\"'+n+'\"]'); if(b) b.click(); }", n)
        pg.wait_for_timeout(2600)
        st2 = pg.evaluate(STATE)
        ok_cells = st2["cells"] == n
        check("%d칸 — 칸 %d개가 깔린다" % (n, n), ok_cells, st2["cells"])
        check("%d칸 — 그리드 %d열" % (n, want_cols[n]), st2["cols"] == want_cols[n], (st2["cols"], st2["gtc"]))
        check("%d칸 — 동시 스트림 상한 3 이하" % n, st2["withSrc"] <= 3, st2["withSrc"])
        if n in (50, 100):
            pg.wait_for_timeout(7000)
            pg.screenshot(path=os.path.join(OUT, "%s-wall%d.png" % (TAG, n)))
            st3 = pg.evaluate(STATE)
            print("n=%d:" % n, json.dumps({k: st3[k] for k in ("cells", "cols", "live", "withSrc", "note")}, ensure_ascii=False), flush=True)
            check("%d칸 — 화면에 보이는 칸이 실제로 재생" % n, st3["live"] >= 1, st3["live"])
            check("%d칸 — 안내줄에 동시 개수 표시" % n, "동시" in st3["note"], st3["note"])

    # ── 사고 칸 경광등 ──────────────────────────────────────────────────────
    pg.evaluate("() => { const C = window.rkCctv; const nm = (C.items[0]||{}).name || ''; window.__testName = nm; return nm; }")
    filled = pg.evaluate("() => { const st = rkRoomState(); return { filled: st.cells.filter(Boolean).length, pool: st.pool, note: (document.getElementById('cctv-room-note')||{}).textContent }; }")
    print("filled:", json.dumps(filled, ensure_ascii=False), flush=True)
    check("100칸 — 칸이 비어 보이지 않는다(돌려 깔기)", filled["filled"] >= 95, filled)
    alert = pg.evaluate("""() => {
        const C = window.rkCctv, it = (C.items||[])[0]; if (!it) return null;
        const road = String(it.name||'').match(/^\\s*\\[([^\\]]*)\\]/);
        window.rkRoomAlertPush([{ id:'t796', kind:'accident', title:'추돌 사고 · 2차로 통제',
          road: (road?road[1]:'') + ' ' + String(it.name||'').replace(/^\\[[^\\]]*\\]\\s*/,''), lat: it.lat, lng: it.lng, at: Date.now() }]);
        return true;
    }""")
    pg.wait_for_timeout(1200)
    stA = pg.evaluate(STATE)
    print("alert:", json.dumps({k: stA[k] for k in ("alert", "watch", "badge")}, ensure_ascii=False), flush=True)
    check("사고 돌발 — 경광등 칸이 1개 이상", stA["alert"] >= 1, stA["alert"])
    check("사고 돌발 — 배지(사고/IC통제) 표시", stA["badge"] >= 1, stA["badge"])
    anim = pg.evaluate("""() => { const el = document.querySelector('#cctv-room .rkc-rt.rkc-alert');
        if (!el) return null; const cs = getComputedStyle(el); return { a: cs.animationName, b: cs.borderColor }; }""")
    print("alert anim:", json.dumps(anim, ensure_ascii=False), flush=True)
    check("사고 칸 테두리 점멸 애니메이션", bool(anim and "rkcBeacon796" in (anim["a"] or "")), anim)
    pg.screenshot(path=os.path.join(OUT, "%s-alert.png" % TAG))

    # 일반 돌발 — 무음(점멸 없음)
    pg.evaluate("""() => { const C = window.rkCctv, it = (C.items||[])[1] || (C.items||[])[0];
        const road = String((it||{}).name||'').match(/^\\s*\\[([^\\]]*)\\]/);
        window.rkRoomAlertPush([{ id:'t796b', kind:'etc', title:'공사 · 갓길 정리',
          road: (road?road[1]:'') + ' ' + String((it||{}).name||'').replace(/^\\[[^\\]]*\\]\\s*/,''), lat: it.lat, lng: it.lng, at: Date.now() }]);
    }""")
    pg.wait_for_timeout(1000)
    stW = pg.evaluate(STATE)
    print("watch:", json.dumps({k: stW[k] for k in ("alert", "watch", "badge")}, ensure_ascii=False), flush=True)
    check("일반 돌발 — 점멸 없이 조용한 표시", stW["alert"] == 0 and stW["watch"] >= 1, stW)

    # 100칸으로 돌아가 최종 캡처
    pg.evaluate("() => { window.rkRoomAlertPush([]); const b=document.querySelector('#cctv-room-bar .rkc-rb-n[data-n=\"100\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(4000)
    pg.screenshot(path=os.path.join(OUT, "%s-final-100.png" % TAG))
    stF = pg.evaluate(STATE)
    print("final:", json.dumps({k: stF[k] for k in ("cells", "cols", "live", "withSrc")}, ensure_ascii=False), flush=True)
    check("JS 오류 0", len(errs) == 0, errs[:3])
    print("FAILED:", FAIL or "none", flush=True)
    br.close()
