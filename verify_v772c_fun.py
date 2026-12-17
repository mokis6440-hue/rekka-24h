#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v772c 기능 검증 — 볼륨 바가 고무줄 손잡이·칸 톡(가득 보기)·채널 전환·2분할·드래그 드롭을 방해하지 않는지."""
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
OUT = "/workspace/shots/v772c"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs:/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
A = ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-software-rasterizer",
     "--disable-features=VizDisplayCompositor", "--renderer-process-limit=1",
     "--autoplay-policy=no-user-gesture-required"]
PC = "pc" in sys.argv
FAIL = []


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
VP = {"width": 1280, "height": 800} if PC else {"width": 393, "height": 852}

H_STAGE = "()=>document.getElementById('rkla-live-stage').getBoundingClientRect().height"
JS_CHIP = """()=>{const b=document.querySelector('#rkla-live-chips [data-k="now"]');b.click();return true;}"""
JS_COVER = """()=>{const b=document.querySelector('#rkla-live-chips [data-k="now"]');
  const r=b.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
  return {rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
          hit: e ? (e.tagName+'.'+(e.className||'')) : null, isSelf: !!(e===b||b.contains(e))};}"""


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n + " :: " + str(d))


def main():
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=A, env=ENV)
        pg = b.new_context(viewport=VP, is_mobile=not PC, has_touch=True, locale="ko-KR", geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"]).new_page()
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        try:
            later = pg.query_selector("#rkp-later")
            if later is not None and later.is_visible():
                later.click(timeout=3000)
                pg.wait_for_timeout(600)
        except Exception as e:
            print("perm close:", str(e)[:100], flush=True)
        pg.evaluate("()=>{try{window.rklaSetStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(1800)

        # 1) 고무줄 손잡이 — 아래로 끌면 커진다
        h0 = pg.evaluate(H_STAGE)
        gb = pg.query_selector("#rkla-live-grip").bounding_box()
        print("grip box:", gb, flush=True)
        cov = pg.evaluate("(pt)=>{const e=document.elementFromPoint(pt.x,pt.y);return e?(e.tagName+'.'+(e.className||'')):null;}", {"x": gb["x"] + gb["width"] / 2, "y": gb["y"] + gb["height"] / 2})
        print("grip hit:", cov, flush=True)
        pg.mouse.move(gb["x"] + gb["width"] / 2, gb["y"] + gb["height"] / 2)
        pg.mouse.down()
        pg.wait_for_timeout(120)
        for k in range(1, 7):
            pg.mouse.move(gb["x"] + gb["width"] / 2, gb["y"] + gb["height"] / 2 + k * 55)
            pg.wait_for_timeout(60)
        live_h = pg.evaluate(H_STAGE)
        pg.mouse.up()
        pg.wait_for_timeout(700)
        h1 = pg.evaluate(H_STAGE)
        st = pg.evaluate("()=>window.rklaLive.state()")
        check("고무줄 손잡이 — 끌고 있는 동안 화면이 따라온다", live_h > h0 + 30, (round(h0), round(live_h)))
        check("고무줄 손잡이 — 놓으면 커진 채로 남는다", h1 > h0 + 20, (round(h0), round(h1), st["h"]))
        pg.screenshot(path=os.path.join(OUT, "fun-" + ("pc" if PC else "m") + "-grip.png"))
        # 살짝 톡 → 기본 크기 (커진 뒤 손잡이는 아래로 내려가 있다 — 자리를 다시 잰다)
        gb2 = pg.query_selector("#rkla-live-grip").bounding_box()
        pg.mouse.click(gb2["x"] + gb2["width"] / 2, gb2["y"] + gb2["height"] / 2)
        pg.wait_for_timeout(900)
        h2 = pg.evaluate(H_STAGE)
        check("고무줄 손잡이 — 살짝 톡이면 기본 크기", abs(h2 - h0) < 8, (round(h0), round(h2)))

        # 2) 칸 가운데 톡 → 가득 보기
        stg = pg.evaluate("()=>{const r=document.getElementById('rkla-live-stage').getBoundingClientRect();return {x:r.left+r.width*0.35,y:r.top+r.height*0.5};}")
        pg.mouse.click(stg["x"], stg["y"])
        pg.wait_for_timeout(600)
        f1 = pg.evaluate("()=>document.querySelector('#rkla-live-panes').getAttribute('data-n')")
        check("칸 톡 — 가득 보기로 바뀐다(볼륨 바가 톡을 삼키지 않는다)", f1 == "1", f1)
        pg.mouse.click(stg["x"], stg["y"])
        pg.wait_for_timeout(500)

        # 3) 채널 칩 — 내 위치(2분할)
        print("chip cover:", pg.evaluate(JS_COVER), flush=True)
        pg.evaluate(JS_CHIP)
        pg.wait_for_timeout(2500)
        try:
            l2 = pg.query_selector("#rkp-later")
            if l2 is not None and l2.is_visible():
                l2.click(timeout=2000)
                pg.wait_for_timeout(400)
        except Exception:
            pass
        cnt = pg.evaluate("()=>document.querySelectorAll('.rkla-live-pane:not([hidden])').length")
        check("채널 칩 — 내 위치를 고르면 2분할", cnt == 2, cnt)
        pg.screenshot(path=os.path.join(OUT, "fun-" + ("pc" if PC else "m") + "-2split.png"))
        vb = pg.query_selector("#rkla-live-vol").bounding_box()
        check("2분할에서도 볼륨 바가 보인다", vb is not None and vb["height"] > 50, vb)

        # 4) 볼륨 바 — 2분할·지도에서도 바로 조절
        rail = pg.query_selector("#rkla-live-vol-rail").bounding_box()
        cx = rail["x"] + rail["width"] / 2
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.3)
        pg.mouse.down()
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.8, steps=6)
        pg.mouse.up()
        pg.wait_for_timeout(200)
        av = pg.evaluate("()=>document.getElementById('rkla-live-vol').getAttribute('aria-valuenow')")
        check("2분할 — 볼륨 바 드래그로 값이 바뀐다", av is not None and 5 <= int(av) <= 45, av)

        # 5) 소리 단추와 양방향
        pg.evaluate("()=>document.querySelector('[data-rkl=snd]').click()")
        pg.wait_for_timeout(300)
        av2 = pg.evaluate("()=>document.getElementById('rkla-live-vol').getAttribute('aria-valuenow')")
        mm = pg.evaluate("()=>window.rklaLive.state()")
        check("소리 단추 — 누르면 볼륨 바가 함께 바뀐다", av2 != av or mm["muted"], (av, av2, mm["muted"]))

        # 6) 유튜브 채널 — iframe + enablejsapi
        pg.evaluate("()=>{try{window.rklaLive.pick('ytn')}catch(e){}}")
        pg.wait_for_timeout(2500)
        src = pg.evaluate("()=>{const f=document.querySelector('#rkla-live-frame iframe');return f?f.getAttribute('src'):null}")
        check("YTN — iframe 재생·enablejsapi", bool(src) and "enablejsapi=1" in src, src)
        pg.screenshot(path=os.path.join(OUT, "fun-" + ("pc" if PC else "m") + "-ytn.png"))
        pg.evaluate("()=>{try{window.rklaLive.pick('promo')}catch(e){}}")
        pg.wait_for_timeout(800)

        # 7) 멀티 모니터 스타일로 돌아간다(홈 손상 없음)
        pg.evaluate("()=>{try{window.rklaSetStyle('multi')}catch(e){}}")
        pg.wait_for_timeout(1200)
        check("멀티 모니터 스타일도 그대로 열린다",
              pg.evaluate("()=>{const g=document.getElementById('rk-gate');return !!g && !g.hidden}"), True)

        print("ERRORS:", json.dumps(errs[-6:], ensure_ascii=False), flush=True)
        bad = [e for e in errs if "webglcontextcreationerror" not in e and "Failed to initialize WebGL" not in e]
        check("콘솔 오류 0건(헤드리스 WebGL 안내 제외)", len(bad) == 0, bad[:3])
        b.close()
    print("FAIL:", json.dumps(FAIL, ensure_ascii=False) if FAIL else "0", flush=True)


for i in range(3):
    try:
        main()
        break
    except Exception as e:
        print("retry", i, str(e)[:150], flush=True)
        time.sleep(3)
