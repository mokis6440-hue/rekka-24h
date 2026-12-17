#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v773 검증 — 01 고속도로 CCTV 1창·2창 배지 겹침 0 + [상황실 4+1](위 메인 1 + 아래 4창)
   · 톡 → 메인으로 / 손으로 끌어 올리기 → 메인으로 + 메인 창 자동 확대

   python3 verify_v773.py            로컬(이 저장소) 모바일 393×852
   python3 verify_v773.py live       실서버 https://rekka24h.kr/rekka-24h/
   python3 verify_v773.py pc         로컬 PC 1280×800
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/cctv-v773"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ARGS = sys.argv[1:]
LIVE = "live" in ARGS
PC = "pc" in ARGS
TAG = ("live" if LIVE else "local") + ("-pc" if PC else "-m")


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
else:
    srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

VP = {"width": 1280, "height": 800} if PC else {"width": 393, "height": 852}

FAIL = []
BAD = []


def badge(r):
    try:
        if r.status >= 400:
            BAD.append("%d %s" % (r.status, r.url[:160]))
    except Exception:
        pass


def badreq(r):
    try:
        BAD.append("FAILED %s %s" % (r.url[:160], r.failure))
    except Exception:
        pass



def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


MEASURE = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1),
            w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const ov = (a,b) => { if(!a||!b) return null;
    const ix = Math.min(a.r,b.r)-Math.max(a.l,b.l), iy = Math.min(a.b,b.b)-Math.max(a.t,b.t);
    return (ix > 0 && iy > 0) ? +Math.min(ix,iy).toFixed(1) : 0; };
  const one = id => {
    const st = document.getElementById(id); if(!st) return null;
    const bd = st.querySelector('.cctv-badges'), lv = st.querySelector('.cctv-live'),
          nm = st.querySelector('.cctv-badges b'), sw = st.querySelector('.cctv-swhint'),
          xb = st.querySelector('.cctv-slotx');
    const o = {stage: R(st), badges: R(bd), live: R(lv), name: R(nm), swipe: R(sw), xbtn: R(xb),
               hidden: !!(st.closest('.cctv-slot') && st.closest('.cctv-slot').hidden),
               text: nm ? nm.textContent : ''};
    o.ovLiveName = ov(o.live, o.name); o.ovSwipeName = ov(o.swipe, o.name);
    o.ovXName = ov(o.xbtn, o.name); o.ovLiveSwipe = ov(o.live, o.swipe);
    o.nameScroll = nm ? nm.scrollWidth : 0; o.nameClient = nm ? nm.clientWidth : 0;
    return o;
  };
  const tiles = [...document.querySelectorAll('#cctv-room .rkc-rt')].map(el => {
    const v = el.querySelector('video'), nm = el.querySelector('.rkc-rt-nm'),
          lv = el.querySelector('.rkc-rt-live'), rd = el.querySelector('.rkc-rt-road');
    return {num: R(el), name: R(nm), live: R(lv), road: R(rd), text: nm ? nm.textContent : '',
            roadText: rd ? rd.textContent : '', vw: v ? v.videoWidth : 0,
            ovLiveName: ov(R(lv), R(nm))};
  });
  const p = document.getElementById('cctv-player');
  return {vw: innerWidth, vh: innerHeight,
          sheetOpen: !document.getElementById('cctv-sheet').hidden,
          playerClass: p.className,
          roomOn: !!(window.rkRoomState && window.rkRoomState().on),
          roomState: window.rkRoomState ? window.rkRoomState() : null,
          s1: one('cctv-stage'), s2: one('cctv-stage2'), tiles,
          mainName: (document.getElementById('cctv-now-name') || {}).textContent};
}"""


def launch(p, tries=12, wait=8):
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:80]), flush=True)
            time.sleep(wait)
    raise last


def main():
    errs = []
    with sync_playwright() as pw:
        br = launch(pw)
        ctx = br.new_context(viewport=VP, locale="ko-KR", timezone_id="Asia/Seoul", device_scale_factor=2,
                             geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"],
                             has_touch=True, is_mobile=not PC)
        pg = ctx.new_page()
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("response", lambda r: badge(r))
        pg.on("requestfailed", lambda r: badreq(r))
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        # 권한 안내 창(#rk-perm)이 떠 있으면 [나중에 할게요]를 눌러 닫는다
        try:
            pg.wait_for_timeout(600)
            later = pg.query_selector('#rkp-later')
            if later is not None and later.is_visible():
                later.click(timeout=3000)
                pg.wait_for_timeout(500)
        except Exception as e:
            print('perm close:', str(e)[:120], flush=True)
        opened = pg.evaluate("""() => { try { return rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){ return 'ERR '+e; } }""")
        print("open:", opened, flush=True)
        pg.wait_for_timeout(14000)
        pg.screenshot(path=os.path.join(OUT, TAG + "-1-duo.png"))
        st = pg.evaluate(MEASURE)
        print(json.dumps(st, ensure_ascii=False, indent=1), flush=True)
        check("CCTV 창이 열렸다", st["sheetOpen"] is True, st["sheetOpen"])
        s1, s2 = st["s1"], st["s2"]
        if s1:
            check("1번 창 — LIVE 배지 ↔ 지점명 겹침 0", s1["ovLiveName"] == 0, s1["ovLiveName"])
            check("1번 창 — 좌우 스와이프 ↔ 지점명 겹침 0", s1["ovSwipeName"] == 0, s1["ovSwipeName"])
            check("1번 창 — 지점명이 배지 오른쪽에서 시작", s1["name"] and s1["live"] and s1["name"]["l"] >= s1["live"]["r"] - 0.6,
                  (s1["live"] or {}).get("r"), )
            check("1번 창 — 지점명이 잘리지 않고 한 줄", s1["nameScroll"] <= s1["nameClient"] + 1,
                  (s1["nameScroll"], s1["nameClient"]))
        if s2 and not s2["hidden"]:
            check("2번 창 — LIVE 배지 ↔ 지점명 겹침 0", s2["ovLiveName"] == 0, s2["ovLiveName"])
            check("2번 창 — 좌우 스와이프 ↔ 지점명 겹침 0", s2["ovSwipeName"] == 0, s2["ovSwipeName"])
            check("2번 창 — ✕ ↔ 지점명 겹침 0", s2["ovXName"] == 0, s2["ovXName"])

        # ── 아주 긴 지점명도 배지·안내와 겹치지 않는지(…로 줄어든다) ──
        pg.evaluate("() => { try { rkCctvDuoSet(true, true); } catch(e){} }")
        pg.wait_for_timeout(1600)
        keep = pg.evaluate("() => [document.getElementById('cctv-now-name').textContent, document.getElementById('cctv-now-name2').textContent]")
        pg.evaluate("""() => {
          document.getElementById('cctv-now-name').textContent = '[수도권제2순환선] 시흥하늘휴게소_목포방향 · 12.3km';
          document.getElementById('cctv-now-name2').textContent = '[서울외곽순환선] 조남분기점_서울외곽방향 · 10.4km';
        }""")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-1b-longname.png"))
        stL = pg.evaluate(MEASURE)
        for key, label in (("s1", "1번 창"), ("s2", "2번 창")):
            x = stL[key]
            if not x:
                continue
            check(label + " 긴 이름 — LIVE 배지 ↔ 지점명 겹침 0", x["ovLiveName"] == 0, x["ovLiveName"])
            check(label + " 긴 이름 — 스와이프 ↔ 지점명 겹침 0", x["ovSwipeName"] == 0, x["ovSwipeName"])
            check(label + " 긴 이름 — ✕ ↔ 지점명 겹침 0", (x["ovXName"] or 0) == 0, x["ovXName"])
            if x["nameClient"] == 0:
                print("  .." + label + " 가 이 순간 숨어 있어 … 확인은 건너뜀", flush=True)
                continue
            check(label + " 긴 이름 — …로 줄어든다", x["nameScroll"] > x["nameClient"] + 1,
                  (x["nameScroll"], x["nameClient"]))
        pg.evaluate("""(keep) => {
          document.getElementById('cctv-now-name').textContent = keep[0];
          document.getElementById('cctv-now-name2').textContent = keep[1];
        }""", keep)
        pg.wait_for_timeout(300)

        # ── 1창만 보기 ────────────────────────────────────────────────
        pg.evaluate("() => { try { rkCctvDuoSet(false, true); } catch(e){} }")
        pg.wait_for_timeout(1500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-2-one.png"))
        st1 = pg.evaluate(MEASURE)
        a = st1["s1"]
        check("1창만 보기 — LIVE 배지 ↔ 지점명 겹침 0", a and a["ovLiveName"] == 0, a and a["ovLiveName"])
        check("1창만 보기 — 스와이프 ↔ 지점명 겹침 0", a and a["ovSwipeName"] == 0, a and a["ovSwipeName"])
        print("one:", json.dumps({k: a[k] for k in ("live", "name", "swipe")} if a else None, ensure_ascii=False), flush=True)

        # ── 2창 동시 보기로 되돌리기 ──────────────────────────────────
        pg.evaluate("() => { try { rkCctvDuoSet(true, true); } catch(e){} }")
        pg.wait_for_timeout(3000)

        # ── 상황실 4+1 ────────────────────────────────────────────────
        btn = pg.query_selector("#cctv-room-on")
        check("[상황실 4+1] 단추가 2창/1창 옆에 있다", btn is not None)
        if btn is None:
            print("ERRORS:", json.dumps(errs[-10:], ensure_ascii=False), flush=True)
            br.close()
            return
        box = btn.bounding_box()
        # 가까운 CCTV 목록이 다 들어올 때까지 기다린 뒤 상황실을 켠다
        for _ in range(30):
            n = pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")
            if n >= 4:
                break
            pg.wait_for_timeout(1000)
        btn.click()
        pg.wait_for_timeout(16000)
        try:
            pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
            pg.wait_for_timeout(700)
        except Exception:
            pass
        pg.screenshot(path=os.path.join(OUT, TAG + "-3-room.png"))
        st2 = pg.evaluate(MEASURE)
        print("room:", json.dumps({k: st2[k] for k in ("playerClass", "roomOn", "roomState", "mainName", "tiles")}, ensure_ascii=False, indent=1), flush=True)
        check("상황실 모드가 켜졌다", st2["roomOn"] is True, st2["roomOn"])
        check("아래 4창이 보인다", len(st2["tiles"]) == 4 and all(t["num"] and t["num"]["h"] > 20 for t in st2["tiles"]),
              [t["num"] for t in st2["tiles"]])
        check("아래 4창 — LIVE 배지 ↔ 이름 겹침 0", all((t["ovLiveName"] == 0) for t in st2["tiles"]),
              [t["ovLiveName"] for t in st2["tiles"]])
        check("아래 4창에 이름이 들어갔다", all(t["text"] not in ("", "—") for t in st2["tiles"]),
              [t["text"] for t in st2["tiles"]])
        print("tile videos:", [t["vw"] for t in st2["tiles"]], flush=True)

        # ── 아래 칸 톡 → 메인으로 ─────────────────────────────────────
        before_main = st2["mainName"]
        before_cells = st2["roomState"]["cells"] if st2["roomState"] else []
        big_before = st2["roomState"]["big"] if st2["roomState"] else None
        h1_before = st2["s1"]["stage"]["h"] if st2["s1"] else None
        tile2 = pg.query_selector('#cctv-room .rkc-rt[data-k="1"]')
        tb = tile2.bounding_box()
        pg.mouse.click(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2)
        pg.wait_for_timeout(4000)
        pg.screenshot(path=os.path.join(OUT, TAG + "-4-tap-promote.png"))
        st3 = pg.evaluate(MEASURE)
        print("after tap:", json.dumps({"main": st3["mainName"], "big": st3["roomState"]["big"],
                                       "h1": st3["s1"]["stage"]["h"], "cells": st3["roomState"]["cells"]},
                                      ensure_ascii=False), flush=True)
        check("칸을 톡 누르면 그 CCTV가 메인으로 올라온다",
              st3["mainName"] != before_main and st3["mainName"] and before_cells and
              (st3["mainName"] or "").startswith((before_cells[1] or "")[:6]),
              (before_main, before_cells, st3["mainName"]))
        check("메인 창이 자동으로 커진다", st3["roomState"]["big"] is True and st3["s1"]["stage"]["h"] > (h1_before or 0) + 20,
              (big_before, h1_before, st3["s1"]["stage"]["h"]))
        check("올라온 CCTV는 아래 칸에서 빠진다(자리 교체)", (st3["mainName"] not in (st3["roomState"]["cells"] or [])),
              st3["roomState"]["cells"])

        # ── 아래 칸을 손으로 끌어 위 메인 창에 놓기 ───────────────────
        st4s = pg.evaluate(MEASURE)
        cells4 = st4s["roomState"]["cells"] or []
        main_before = st4s["mainName"]
        t3 = pg.query_selector('#cctv-room .rkc-rt[data-k="2"]')
        t3b = t9b = t3.bounding_box()
        main_box = st4s["s1"]["stage"]
        pg.mouse.move(t3b["x"] + t3b["width"] / 2, t3b["y"] + t3b["height"] / 2)
        pg.mouse.down()
        steps = 14
        tx = main_box["l"] + main_box["w"] / 2
        ty = main_box["t"] + main_box["h"] / 2
        for i in range(1, steps + 1):
            pg.mouse.move(t3b["x"] + t3b["width"] / 2 + (tx - t3b["x"] - t3b["width"] / 2) * i / steps,
                          t3b["y"] + t3b["height"] / 2 + (ty - t3b["y"] - t3b["height"] / 2) * i / steps)
            pg.wait_for_timeout(24)
        pg.screenshot(path=os.path.join(OUT, TAG + "-5-drag-over.png"))
        hot = pg.evaluate("() => { const s=document.getElementById('cctv-stage'); return {hot:s.classList.contains('rkc-drop-hot'), on:s.classList.contains('rkc-drop-on')}; }")
        print("drag hot:", hot, flush=True)
        check("끌어 오는 동안 메인 창이 받을 자리를 밝힌다", hot.get("on") is True, hot)
        pg.mouse.up()
        pg.wait_for_timeout(4500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-6-drag-promote.png"))
        st5 = pg.evaluate(MEASURE)
        print("after drag:", json.dumps({"main": st5["mainName"], "big": st5["roomState"]["big"],
                                        "h1": st5["s1"]["stage"]["h"], "cells": st5["roomState"]["cells"]},
                                       ensure_ascii=False), flush=True)
        check("손으로 끌어다 놓아도 그 CCTV가 메인으로 올라온다",
              st5["mainName"] != main_before and cells4 and (st5["mainName"] or "").startswith((cells4[2] or "")[:6]),
              (main_before, cells4, st5["mainName"]))
        check("끌어 올린 뒤에도 메인 창은 큼직한 상태", st5["roomState"]["big"] is True, st5["roomState"]["big"])
        a2 = st5["s1"]
        check("상황실에서도 LIVE 배지 ↔ 지점명 겹침 0", a2 and a2["ovLiveName"] == 0, a2 and a2["ovLiveName"])

        # ── 전체화면 (헤드리스는 requestFullscreen 이 바로 풀려 rk-fs 를 직접 붙여 확인) ──
        pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.classList.add('rk-fs'); }")
        pg.wait_for_timeout(1500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-7-full.png"))
        st6 = pg.evaluate(MEASURE)
        a6 = st6["s1"]
        check("전체화면 상태(rk-fs)", "rk-fs" in (st6["playerClass"] or ""), st6["playerClass"])
        check("전체화면 — LIVE 배지 ↔ 지점명 겹침 0", a6 and a6["ovLiveName"] == 0, a6 and a6["ovLiveName"])
        check("전체화면 — 배지가 화면 왼쪽 단추를 덮지 않는다", a6 and a6["stage"] and a6["badges"] and a6["badges"]["l"] >= a6["stage"]["l"] + 60,
              (a6 or {}).get("badges"))
        check("전체화면 — 배지가 오른쪽 탭 단추를 덮지 않는다",
              a6 and a6["swipe"] is None or (a6 and a6["badges"] and a6["stage"] and a6["badges"]["r"] <= a6["stage"]["r"] - 120),
              (a6 or {}).get("badges"))
        pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.classList.remove('rk-fs'); }")
        pg.wait_for_timeout(900)

        # ── 콘솔 오류 ────────────────────────────────────────────────
        own = [e for e in errs if "favicon" not in e]
        js = [e for e in own if "Failed to load resource" not in e]
        res = [e for e in own if "Failed to load resource" in e]
        check("콘솔 JS 오류 0건", len(js) == 0, js[-6:])
        check("영상 스트림 외 리소스 오류 0건",
              all("502" in x for x in res) and all("api/cctv/stream" in b for b in BAD if b.startswith("502")),
              res[-4:])
        print("\nBAD RESPONSES:", json.dumps(sorted(set(BAD))[:12], ensure_ascii=False, indent=1), flush=True)
        print("\nERRORS:", json.dumps(errs[-14:], ensure_ascii=False, indent=1), flush=True)
        print("\nFAILED:", json.dumps(FAIL, ensure_ascii=False, indent=1) if FAIL else "none", flush=True)
        br.close()


main()
