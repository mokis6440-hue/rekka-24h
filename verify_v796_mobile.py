#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v796 모바일 검증 — 393×852: 유리 폴더(3D 레키 크기 · 내 위치 지도 · 마이크 ON AIR) ·
   멀티 모니터(회의 모드 글씨 대비) · 조종 캡슐 접힘 · JS 오류 0 · 캡처"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv
TAG = "live-m" if LIVE else "local-m"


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


with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True,
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(11000)
    for sel in ("#rkp-later", ".gt-skip"):
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click()
                pg.wait_for_timeout(600)
        except Exception:
            pass
    pg.wait_for_timeout(2000)
    pg.screenshot(path=os.path.join(OUT, "%s-1-folder.png" % TAG))

    pg.evaluate("() => { const g=document.getElementById('rk-gate'); if (g) { g.hidden=false; g.style.display='block'; } try{ rkChrome793 && rkChrome793.refresh(); }catch(e){} }")
    pg.wait_for_timeout(1400)
    pg.evaluate("() => { const c=document.getElementById('rk-cap'); if (c) c.hidden=false; }")
    pg.wait_for_timeout(300)
    st = pg.evaluate("""() => {
      const v = document.querySelector('#rkla-live-panes .rk3d-pane .rkh3-v');
      const pane = v ? v.closest('.rk3d-pane') : null;
      const pb = pane ? pane.getBoundingClientRect() : null;
      const vb = v ? v.getBoundingClientRect() : null;
      const map = document.getElementById('rkla-live-map');
      const mr = map ? map.getBoundingClientRect() : null;
      const tiles = map ? map.querySelectorAll('img.leaflet-tile').length : 0;
      const tl = map ? [...map.querySelectorAll('img.leaflet-tile')].filter(t => t.complete && t.naturalWidth > 0).length : 0;
      const talk = document.querySelector('#rkla-home-grid .rkla-item[data-id="talk"] .rkla-ico');
      const tcs = talk ? getComputedStyle(talk) : null;
      const cap = document.getElementById('rk-cap');
      if (cap) cap.hidden = false;
      const capR = cap ? cap.getBoundingClientRect() : null;
      return {
        pane: pb ? { w: Math.round(pb.width), h: Math.round(pb.height) } : null,
        video: vb ? { w: Math.round(vb.width), h: Math.round(vb.height), fit: getComputedStyle(v).objectFit } : null,
        small: pane ? pane.classList.contains('rk3d-small') : null,
        map: mr ? { w: Math.round(mr.width), h: Math.round(mr.height) } : null,
        tiles: tiles, tilesLoaded: tl,
        talk: tcs ? { anim: tcs.animationName, bg: tcs.backgroundImage.slice(0, 70) } : null,
        cap: capR ? { w: Math.round(capR.width), h: Math.round(capR.height), fold: cap.classList.contains('is-folded'),
                      mini: !!cap.querySelector('.rkcap-mini') } : null
      };
    }""")
    print("folder:", json.dumps(st, ensure_ascii=False), flush=True)
    check("3D 레키 칸 — contain", bool(st["video"] and st["video"]["fit"] == "contain"), st["video"])
    check("3D 레키 — 칸보다 작게(여백)", bool(st["video"] and st["pane"] and st["video"]["h"] <= st["pane"]["h"] * 0.9), (st["video"], st["pane"]))
    check("내 위치 칸 — 지도 높이 있음", bool(st["map"] and st["map"]["h"] > 40), st["map"])
    check("내 위치 지도 — 타일이 실제로 그려짐", st["tilesLoaded"] >= 1, (st["tiles"], st["tilesLoaded"]))
    check("레키 마이크 원 — 빨간 ON AIR 펄스", bool(st["talk"] and "rkOnAir796" in (st["talk"]["anim"] or "")), st["talk"])
    check("조종 캡슐 — 기본은 접힌 원형 단추", bool(st["cap"] and st["cap"]["fold"] and st["cap"]["mini"]), st["cap"])
    check("조종 캡슐 — 접힘 크기 46px 안팎", bool(st["cap"] and 40 <= st["cap"]["w"] <= 54 and 40 <= st["cap"]["h"] <= 54), st["cap"])

    # 펼치기 → 버튼 3개 보임 → 바깥 톡 → 다시 접힘
    pg.evaluate("() => { const c=document.getElementById('rk-cap'); if (c) c.hidden=false; const m = document.querySelector('#rk-cap .rkcap-mini'); if (m) m.click(); }")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { const c=document.getElementById('rk-cap'); if (c) c.hidden=false; }")
    st2 = pg.evaluate("""() => { const cap = document.getElementById('rk-cap');
        cap.hidden = false;
        const bs = [...cap.querySelectorAll('.rkcap-b')].filter(b => b.offsetWidth > 0);
        const r = cap.getBoundingClientRect();
        return { fold: cap.classList.contains('is-folded'), btns: bs.length, w: Math.round(r.width) }; }""")
    print("expanded:", json.dumps(st2, ensure_ascii=False), flush=True)
    check("캡슐 — 톡 하면 [4채널·홈·뒤로] 펼쳐짐", (not st2["fold"]) and st2["btns"] == 3, st2)
    pg.screenshot(path=os.path.join(OUT, "%s-2-cap-open.png" % TAG))
    pg.evaluate("() => { const c=document.getElementById('rk-cap'); if (c) c.hidden=false; }")
    pg.mouse.click(60, 700)
    pg.wait_for_timeout(600)
    st3 = pg.evaluate("() => { const cap = document.getElementById('rk-cap'); return { fold: cap.classList.contains('is-folded') }; }")
    check("캡슐 — 바깥 톡 하면 다시 접힘", st3["fold"] is True, st3)

    # 멀티 모니터 — 회의 모드 표지판 글씨 색
    pg.evaluate("() => { try { window.rklaSetStyle && window.rklaSetStyle('multi'); } catch(e){} }")
    pg.wait_for_timeout(4000)
    sig = pg.evaluate("""() => { const s = document.getElementById('rkc-sign');
        if (!s) return null; const sp = s.querySelector('span');
        const cs = sp ? getComputedStyle(sp) : getComputedStyle(s);
        return { txt: (sp||s).textContent.trim().slice(0,12), color: cs.color, fw: cs.fontWeight }; }""")
    print("sign:", json.dumps(sig, ensure_ascii=False), flush=True)
    ok_dark = bool(sig and ("5, 46, 22" in sig["color"] or "rgb(5, 46, 22)" in sig["color"]))
    check("회의 모드 표지판 — 짙은 초록 굵은 글씨", ok_dark and int(sig["fw"]) >= 800, sig)
    pg.screenshot(path=os.path.join(OUT, "%s-3-multi.png" % TAG))
    check("JS 오류 0", len(errs) == 0, errs[:3])
    print("FAILED:", FAIL or "none", flush=True)
    br.close()
