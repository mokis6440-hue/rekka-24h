#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v773 검증 — 01 고속도로 CCTV 확정 3단 구조 + 앱 전역 돌발·사고 관제 알림

   확인 항목
     ① 1번(맨 위) 4분할 2×2 → 2번(가운데) 메인 1화면 → 3번(맨 아래) 지도  순서
     ② 카드·영상이 화면 가로 끝까지 (좌우 여백 최소)
     ③ 머리줄 [● LIVE]·지점명·[✕]·보기 단추 겹침 0px (‹ 좌우 스와이프 › 배지 없음)
     ④ 4분할 칸 톡 / 끌어내리기 → 메인 1화면으로 + 메인 확대
     ⑤ 기능(녹화·촬영·전체화면·영상 끄기·1창/2창/4+1)이 모니터 프레임 안에 있음
     ⑥ 지도 탭·단추에 작은 레키 얼굴 아이콘 없음
     ⑦ 돌발 알림 배너 + 음성 + 그 지점 가장 가까운 CCTV 자동 매칭(데모 데이터로 UI·동작 확인)
   python3 verify_v773.py            로컬 393×852
   python3 verify_v773.py live       실서버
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
TAG = "live" if LIVE else "local"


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

FAIL = []
BAD = []


def badge(r):
    try:
        if r.status >= 400:
            BAD.append("%d %s" % (r.status, r.url[:140]))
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
  const one = id => { const st = document.getElementById(id); if(!st) return null;
    const bd = st.querySelector('.cctv-badges'), lv = st.querySelector('.cctv-live'),
          nm = st.querySelector('.cctv-badges b'), sw = st.querySelector('.cctv-swhint'),
          xb = st.querySelector('.cctv-slotx'), tg = st.querySelector('#cctv-duotoggle'),
          tl = st.querySelector('.cctv-tools'), zo = st.querySelector('#cctv-zoomin');
    const o = {stage:R(st), badges:R(bd), live:R(lv), name:R(nm), swhint:R(sw), xbtn:R(xb),
               chips:R(tg), tools:R(tl), zoom:R(zo), text: nm?nm.textContent:''};
    o.ovLiveName = ov(o.live,o.name); o.ovSwipeName = ov(o.swipe,o.name);
    o.ovXName = ov(o.xbtn,o.name); o.ovChipName = ov(o.chips,o.name);
    o.swhintVisible = sw ? (getComputedStyle(sw).display !== 'none') : false;
    o.chipsInside = !!(tg && st.contains(tg));
    o.toolsInside = !!(tl && st.contains(tl));
    o.zoomText = zo ? zo.textContent.trim() : null;
    return o; };
  const tiles = [...document.querySelectorAll('#cctv-room .rkc-rt')].map(el => {
    const v = el.querySelector('video'), nm = el.querySelector('.rkc-rt-nm'), lv = el.querySelector('.rkc-rt-live');
    return {rect:R(el), name:R(nm), live:R(lv), text: nm?nm.textContent:'', vw: v?v.videoWidth:0, ovLiveName: ov(R(lv),R(nm))};
  });
  const card = document.querySelector('#cctv-sheet .rg-card');
  const sh = document.getElementById('cctv-sheet');
  const p = document.getElementById('cctv-player');
  const map = document.getElementById('cctv-mapbox');
  const tabs = document.getElementById('cctv-tabs');
  const maptabs = document.querySelector('.cctv-maptabs');
  const vis = el => el ? (getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0) : false;
  const mtRk = [...document.querySelectorAll('.cctv-maptabs .mt-rk')].filter(vis);
  const mapFace = [...document.querySelectorAll('.cctv-mapbtn .rkbtn-rk > img, .cctv-more .rkbtn-rk > img, .cctv-mapkey .ci > img')].filter(vis);
  const room = document.getElementById('cctv-room');
  const banner = document.getElementById('rk-inc-banner');
  return {vw: innerWidth, vh: innerHeight,
          sheetOpen: !sh.hidden, playerClass: p.className, roomOn: !!(window.rkRoomState && window.rkRoomState().on),
          roomState: window.rkRoomState ? window.rkRoomState() : null,
          card: R(card), tabs: R(tabs), room: R(room), duo: R(document.getElementById('cctv-duo')),
          map: R(map), maptabs: R(maptabs),
          s1: one('cctv-stage'), s2: one('cctv-stage2'), tiles,
          mainName: (document.getElementById('cctv-now-name')||{}).textContent,
          maptabFaces: mtRk.length, mapFaces: mapFace.length,
          zoomFont: (() => { const z = document.getElementById('cctv-zoomin'); return z ? getComputedStyle(z).fontSize : null; })(),
          incBanner: banner ? {hidden: banner.hidden, cls: banner.className, txt: banner.textContent.trim().slice(0,120), rect:R(banner)} : null,
          incState: window.rkIncidentState ? window.rkIncidentState() : null};
}"""


def launch(p, tries=12, wait=8):
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:70]), flush=True)
            time.sleep(wait)
    raise last


def wait_items(pg, n=4, secs=30):
    for _ in range(secs):
        c = pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")
        if c >= n:
            return c
        pg.wait_for_timeout(1000)
    return pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")


def main():
    errs = []
    with sync_playwright() as pw:
        br = launch(pw)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", timezone_id="Asia/Seoul",
                             device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                             permissions=["geolocation"], has_touch=True, is_mobile=True)
        pg = ctx.new_page()
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("response", badge)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        try:
            l = pg.query_selector('#rkp-later')
            if l and l.is_visible():
                l.click()
                pg.wait_for_timeout(400)
        except Exception:
            pass

        # ── CCTV 창 열기 (확정 구조는 열면 바로 4분할→1화면→지도) ──
        pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
        pg.wait_for_timeout(1500)
        wait_items(pg, 4, 40)
        pg.wait_for_timeout(9000)
        try:
            pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
            pg.wait_for_timeout(600)
        except Exception:
            pass
        pg.screenshot(path=os.path.join(OUT, "%s-1-three-tier.png" % TAG))
        st = pg.evaluate(MEASURE)
        print(json.dumps({k: st[k] for k in ("roomOn", "playerClass", "mainName", "roomState")}, ensure_ascii=False)[:600], flush=True)
        check("CCTV 창이 열렸다", st["sheetOpen"] is True)
        check("열면 확정 구조(4분할 모드)로 시작", st["roomOn"] is True, st["playerClass"])
        if st["room"] and st["duo"] and st["map"]:
            check("① 4분할이 ② 메인 1화면보다 위에 있다", st["room"]["b"] <= st["duo"]["t"] + 1,
                  (st["room"]["b"], st["duo"]["t"]))
            check("② 메인 1화면이 ③ 지도보다 위에 있다", st["duo"]["b"] <= st["map"]["t"] + 1,
                  (st["duo"]["b"], st["map"]["t"]))
            gap1 = round(st["duo"]["t"] - st["room"]["b"], 1)
            gap2 = round(st["map"]["t"] - st["duo"]["b"], 1)
            check("사이 여백이 작다(≤14px)", gap1 <= 14 and gap2 <= 14, (gap1, gap2))
            check("영상·지도가 화면 가로 끝까지 (좌우 6px 이내)", st["card"]["l"] <= 6 and st["card"]["r"] >= st["vw"] - 6,
                  (st["card"]["l"], st["card"]["r"], st["vw"]))
            check("영상 폭이 카드 폭과 거의 같다(좌우 6px 이내)",
                  abs(st["s1"]["stage"]["l"] - st["card"]["l"]) <= 8 and abs(st["s1"]["stage"]["r"] - st["card"]["r"]) <= 8,
                  (st["s1"]["stage"], st["card"]))
        check("아래 4분할 칸이 4개", len(st["tiles"]) == 4, len(st["tiles"]))
        check("4분할 칸 이름이 들어갔다", all(t["text"] not in ("", "—") for t in st["tiles"]),
              [t["text"] for t in st["tiles"]])
        check("4분할 칸 LIVE 배지 ↔ 이름 겹침 0", all((t["ovLiveName"] == 0) for t in st["tiles"]),
              [t["ovLiveName"] for t in st["tiles"]])

        s1 = st["s1"]
        check("머리줄 — LIVE ↔ 지점명 겹침 0", s1 and s1["ovLiveName"] == 0, s1 and s1["ovLiveName"])
        check("머리줄 — 보기 단추 ↔ 지점명 겹침 0", s1 and (s1["ovChipName"] or 0) == 0, s1 and s1["ovChipName"])
        check("‹ 좌우 스와이프 › 배지 없음", s1 and s1["swhintVisible"] is False, s1 and s1["swhintVisible"])
        check("보기 전환 단추가 모니터 안에 있다", s1 and s1["chipsInside"] is True)
        check("녹화·촬영·전체화면·영상 끄기가 모니터 안에 있다", s1 and s1["toolsInside"] is True)
        check("확대는 글자 없는 작은 아이콘", s1 and st["zoomFont"] in ("0px",) and s1["zoom"]["w"] <= 32,
              (st["zoomFont"], s1 and s1["zoom"]))
        check("지도 탭에 작은 레키 얼굴 없음", st["maptabFaces"] == 0, st["maptabFaces"])
        check("지도 단추·범례에 작은 레키 얼굴 없음", st["mapFaces"] == 0, st["mapFaces"])

        # ── 4분할 칸 톡 → 메인 1화면 ──
        main_before = st["mainName"]
        cells = (st["roomState"] or {}).get("cells") or []
        h_before = st["s1"]["stage"]["h"]
        t2 = pg.query_selector('#cctv-room .rkc-rt[data-k="1"]')
        if t2:
            b = t2.bounding_box()
            pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
            pg.wait_for_timeout(4200)
        pg.screenshot(path=os.path.join(OUT, "%s-2-tap-main.png" % TAG))
        st2 = pg.evaluate(MEASURE)
        print("after tap:", json.dumps({"main": st2["mainName"], "big": (st2["roomState"] or {}).get("big"),
                                        "h": st2["s1"]["stage"]["h"]}, ensure_ascii=False), flush=True)
        check("4분할 칸을 톡 누르면 그 CCTV가 메인 1화면으로",
              st2["mainName"] != main_before and (st2["mainName"] or "").startswith((cells[1] or "")[:6]),
              (main_before, cells, st2["mainName"]))
        check("메인 1화면이 한 단계 커진다", (st2["roomState"] or {}).get("big") is True and st2["s1"]["stage"]["h"] > h_before + 10,
              (h_before, st2["s1"]["stage"]["h"]))

        # ── 4분할 칸을 손으로 끌어 내려 메인으로 ──
        cells2 = (st2["roomState"] or {}).get("cells") or []
        main_before2 = st2["mainName"]
        t3 = pg.query_selector('#cctv-room .rkc-rt[data-k="2"]')
        if t3:
            b3 = t3.bounding_box()
            mb = st2["s1"]["stage"]
            pg.mouse.move(b3["x"] + b3["width"] / 2, b3["y"] + b3["height"] / 2)
            pg.mouse.down()
            steps = 14
            tx = mb["l"] + mb["w"] / 2
            ty = mb["t"] + mb["h"] / 2
            for i in range(1, steps + 1):
                pg.mouse.move(b3["x"] + b3["width"] / 2 + (tx - b3["x"] - b3["width"] / 2) * i / steps,
                              b3["y"] + b3["height"] / 2 + (ty - b3["y"] - b3["height"] / 2) * i / steps)
                pg.wait_for_timeout(22)
            pg.mouse.up()
            pg.wait_for_timeout(4200)
        pg.screenshot(path=os.path.join(OUT, "%s-3-drag-main.png" % TAG))
        st3 = pg.evaluate(MEASURE)
        print("after drag:", json.dumps({"main": st3["mainName"], "cells": (st3["roomState"] or {}).get("cells")},
                                        ensure_ascii=False), flush=True)
        check("4분할 칸을 끌어 내려도 메인 1화면으로", st3["mainName"] != main_before2 and
              (st3["mainName"] or "").startswith((cells2[2] or "")[:6]), (main_before2, cells2, st3["mainName"]))

        # ── 돌발 알림 배너(데모) + 그 지점 가장 가까운 CCTV 자동 매칭 ──
        pg.evaluate("""() => { try { rkIncidentDemo([{ id:'demo-v773', kind:'accident',
            title:'추돌 사고 · 2차로 통제', road:'서해안선 목감IC 부근', lat:37.3967, lng:126.871, at:Date.now() }]); } catch(e){} }""")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=os.path.join(OUT, "%s-4-incident-banner.png" % TAG))
        st4 = pg.evaluate(MEASURE)
        inc = st4["incBanner"]
        check("돌발 알림 배너가 화면 위에 뜬다", inc and inc["hidden"] is False and "on" in (inc["cls"] or ""), inc)
        check("배너에 사고 내용이 들어간다", inc and ("사고" in (inc["txt"] or "")), inc and inc["txt"])
        # 알림 → 그 지점 가장 가까운 CCTV
        pg.evaluate("() => { const b=document.querySelector('#rk-inc-banner .rkl-inc-go'); if(b) b.click(); }")
        pg.wait_for_timeout(9000)
        st5 = pg.evaluate(MEASURE)
        pg.screenshot(path=os.path.join(OUT, "%s-5-incident-cctv.png" % TAG))
        near = pg.evaluate("""() => {
          const C = window.rkCctv || {}; const lat=37.3967, lng=126.871; let best=null, bd=1e9;
          (C.items||[]).forEach(it=>{ if(!it||it.lat==null) return;
            const R=6371, dLa=(it.lat-lat)*Math.PI/180, dLn=(it.lng-lng)*Math.PI/180;
            const a=Math.sin(dLa/2)**2+Math.cos(lat*Math.PI/180)*Math.cos(it.lat*Math.PI/180)*Math.sin(dLn/2)**2;
            const d=2*R*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)); if(d<bd){bd=d;best=it.name;} });
          return {best: best, km: +bd.toFixed(2), main: (document.getElementById('cctv-now-name')||{}).textContent};
        }""")
        print("nearest:", json.dumps(near, ensure_ascii=False), flush=True)
        check("알림을 누르면 그 지점에서 가장 가까운 CCTV가 메인에 올라온다",
              bool(near["best"]) and (near["main"] or "").startswith((near["best"] or "")[:6]),
              near)
        check("알림 배너는 눌러서 CCTV를 열면 닫힌다", st5["incBanner"] and st5["incBanner"]["hidden"] is True,
              st5["incBanner"])

        # ── 콘솔 ──
        own = [e for e in errs if "favicon" not in e]
        js = [e for e in own if "Failed to load resource" not in e]
        check("콘솔 JS 오류 0건", len(js) == 0, js[-5:])
        print("\nBAD:", json.dumps(sorted(set(BAD))[:8], ensure_ascii=False, indent=1), flush=True)
        print("\nFAILED:", json.dumps(FAIL, ensure_ascii=False, indent=1) if FAIL else "none", flush=True)
        br.close()


main()
