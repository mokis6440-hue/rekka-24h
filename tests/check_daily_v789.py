#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 오늘의 레키 — 로컬 검수 캡처 (대문 알약 · 시트 · 1:1 대화방 썸네일)"""
import os, time, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/v789-rekki"
OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
URL = "http://127.0.0.1:%d/index.html?v=789&cb=%d" % (PORT, int(time.time()))

with sync_playwright() as p:
    br = None
    for i in range(12):
        try:
            br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
            break
        except Exception as e:
            print("  ..launch retry", i + 1, str(e)[:80], flush=True)
            time.sleep(8)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append("console:" + m.type + ":" + m.text[:160]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(9000)

    info = pg.evaluate("""() => {
      const pill = document.getElementById('rkd-pill');
      const chip = document.getElementById('rkd-chip');
      const s = document.getElementById('rkd-sheet');
      return {
        pill: !!pill, pillText: pill ? pill.innerText : '',
        pillBox: pill ? pill.getBoundingClientRect().toJSON() : null,
        chip: !!chip, sheet: !!s,
        daily: window.rkDaily ? window.rkDaily.data() : null,
        hist: window.rkDaily ? (window.rkDaily.history().items || []).length : -1,
        hooks: {
          mem: !!(window.rkMemSummary && window.rkMemSummary.__rkdHook),
          biz: !!(window.rkBizSummaryForAi && window.rkBizSummaryForAi.__rkdHook),
          note: !!(window.rkRtCtxNote && window.rkRtCtxNote.__rkdHook)
        },
        memLine: (window.rkMemSummary ? String(window.rkMemSummary()).slice(0, 180) : '')
      };
    }""")
    print("INFO", info, flush=True)
    pg.screenshot(path=os.path.join(OUT, "v789-gate.png"))
    pg.evaluate("window.rkDaily.open()")
    pg.wait_for_timeout(2200)
    st = pg.evaluate("""() => {
      const v = document.getElementById('rkd-vid');
      const im = document.getElementById('rkd-shot');
      return { paused: v ? v.paused : null, t: v ? v.currentTime : null, w: v ? v.videoWidth : null,
               src: v && v.currentSrc ? v.currentSrc : '', still: window._rkdVideoFail || '',
               imgShown: im ? !im.hidden : null,
               stageBox: document.getElementById('rkd-stage').getBoundingClientRect().toJSON(),
               sheetBox: document.getElementById('rkd-sheet').getBoundingClientRect().toJSON() };
    }""")
    print("SHEET", st, flush=True)
    pg.screenshot(path=os.path.join(OUT, "v789-sheet.png"))

    # 1:1 대화방 — 썸네일 칩 자리 확인
    pg.evaluate("window.rkDaily.close()")
    opened = pg.evaluate("""() => { try { (window.rkVsOpen||window.rkEnterChat||function(){}).call(window); } catch(e) { return 'err:'+e; }
      return document.querySelector('#rk-vs') ? !document.querySelector('#rk-vs').hidden : 'no-vs'; }""")
    print("ROOM opened:", opened, flush=True)
    pg.wait_for_timeout(2500)
    pg.screenshot(path=os.path.join(OUT, "v789-room.png"))
    room = pg.evaluate("""() => {
      const c = document.getElementById('rkd-chip');
      if (!c) return { chip: false };
      const b = c.getBoundingClientRect();
      const h = document.querySelector('#rk-vs .vs-head').getBoundingClientRect();
      return { chip: true, box: b.toJSON(), head: h.toJSON(),
               vis: getComputedStyle(c).display, overlapsHead: (b.left >= h.left - 1 && b.right <= h.right + 1) };
    }""")
    print("ROOM", room, flush=True)
    print("ERRORS", errs[:8], flush=True)
    br.close()
