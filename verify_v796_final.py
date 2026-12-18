#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v796 최종 실서버 확인 — 100칸 채움 · 말로 바로 연결 카드 정원 아이콘/제목색 · 유튜브 검색바 하단"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
URL = "https://rekka24h.kr/rekka-24h/index.html"
FAIL = []


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n)


with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)

    # ── PC 1920: 100칸 ────────────────────────────────────────────────────
    ctx = br.new_context(viewport={"width": 1920, "height": 1080}, locale="ko-KR",
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6000)
    try:
        pg.wait_for_function("() => window.rkCctvOpen && window.rkCctvOpen.__rkb !== 1 && window.rkCctv", timeout=60000)
    except Exception:
        pass
    pg.evaluate("() => window.rkCctvOpen({lat:37.3904,lng:126.8742,label:'시흥시 목감동'})")
    pg.wait_for_timeout(8000)
    pg.evaluate("() => { const b=document.querySelector('#cctv-room-bar .rkc-rb-n[data-n=\"100\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(12000)
    st = pg.evaluate("""() => { const s = rkRoomState();
        const g = document.getElementById('cctv-room');
        const cells = [...g.querySelectorAll('.rkc-rt')];
        const filled = s.cells.filter(Boolean).length;
        const withSrc = cells.filter(c => { const v=c.querySelector('video'); return v && (v.getAttribute('src')||v.src); }).length;
        const live = cells.filter(c => { const v=c.querySelector('video'); return v && v.videoWidth>0; }).length;
        return { cells: cells.length, filled: filled, live: live, withSrc: withSrc, cols: s.cols,
                 note: (document.getElementById('cctv-room-note')||{}).textContent }; }""")
    print("100칸:", json.dumps(st, ensure_ascii=False), flush=True)
    check("100칸 — 칸 100개", st["cells"] == 100, st["cells"])
    check("100칸 — 비어 보이는 칸 없음(≥95 채움)", st["filled"] >= 95, st["filled"])
    check("100칸 — 12열", st["cols"] == 12, st["cols"])
    check("100칸 — 동시 라이브 3개 상한", st["withSrc"] <= 3, st["withSrc"])
    check("100칸 — 실제 재생 중", st["live"] >= 1, st["live"])
    pg.screenshot(path=os.path.join(OUT, "final-pc-100.png"))
    pg.evaluate("() => { const b=document.querySelector('#cctv-room-bar .rkc-rb-n[data-n=\"50\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(9000)
    pg.screenshot(path=os.path.join(OUT, "final-pc-50.png"))
    check("PC JS 오류 0", len(errs) == 0, errs[:2])
    ctx.close()

    # ── 모바일 393: 유리 폴더 + 레키 TV ────────────────────────────────────
    ctx2 = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True,
                          geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg2 = ctx2.new_page()
    errs2 = []
    pg2.on("pageerror", lambda e: errs2.append(str(e)))
    pg2.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg2.wait_for_timeout(11000)
    pg2.screenshot(path=os.path.join(OUT, "final-m-folder.png"))
    card = pg2.evaluate("""() => { const t = document.querySelector('.rk792-card[data-rk792="talk"] .top');
        const b = document.querySelector('.rk792-card[data-rk792="talk"] .lb > b');
        if (!t) return null;
        const r = t.getBoundingClientRect(); const cs = getComputedStyle(t);
        return { w: Math.round(r.width), h: Math.round(r.height), radius: cs.borderRadius, anim: cs.animationName,
                 title: b ? b.textContent.trim() : '', titleColor: b ? getComputedStyle(b).color : '' }; }""")
    print("card:", json.dumps(card, ensure_ascii=False), flush=True)
    check("말로 바로 연결 — 아이콘 38px 정원", bool(card and 34 <= card["w"] <= 42 and 34 <= card["h"] <= 42 and "50%" in card["radius"]), card)
    check("말로 바로 연결 — 빨간 ON AIR 펄스", bool(card and "rkOnAir796" in (card["anim"] or "")), card and card["anim"])
    pg2.evaluate("() => { try { window.rklaSetStyle && window.rklaSetStyle('fan'); } catch(e){} }")
    pg2.wait_for_timeout(6000)
    dark = pg2.evaluate("""() => { const b = document.querySelector('.rk792-card[data-rk792="talk"] .lb > b');
        return b ? { color: getComputedStyle(b).color, fw: getComputedStyle(b).fontWeight } : null; }""")
    print("dark title:", json.dumps(dark, ensure_ascii=False), flush=True)
    check("레키 TV(어두운 방) — 제목 흰색 굵게", bool(dark and "255, 255, 255" in dark["color"] and int(dark["fw"]) >= 700), dark)
    srch = pg2.evaluate("""() => { const s = document.querySelector('.rk792-bd .rk792-srch');
        if (!s) return null; const r = s.getBoundingClientRect(); const p = s.parentElement.getBoundingClientRect();
        return { bottomGap: Math.round(p.bottom - r.bottom), topGap: Math.round(r.top - p.top), h: Math.round(r.height) }; }""")
    print("yt bar:", json.dumps(srch, ensure_ascii=False), flush=True)
    check("유튜브 검색 바 — 칸 하단에 붙음(가운데 아님)", bool(srch and srch["bottomGap"] <= 14 and srch["bottomGap"] < srch["topGap"]), srch)
    pg2.screenshot(path=os.path.join(OUT, "final-m-fan.png"))
    check("모바일 JS 오류 0", len(errs2) == 0, errs2[:2])
    ctx2.close()
    br.close()

print("FAILED:", FAIL or "none", flush=True)
