#!/usr/bin/env python3
# -*- coding: utf-8 -*-
""" v674 — 글로 물었을 때 레키가 실제로 답하는지(먼저 말 걸기 문구와 구분해서) 확인."""
import json, os, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://rekka24h.kr/rekka-24h/index.html"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
SIL = "/tmp/rk_silence_v674.wav"
if not os.path.exists(SIL):
    import struct, wave
    w = wave.open(SIL, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    w.writeframes(struct.pack("<" + "h" * 144000, *([0] * 144000))); w.close()

Q = "3.5톤 적재 3톤 견인비 얼마야"
with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
                                        "--use-file-for-fake-audio-capture=" + SIL,
                                        "--autoplay-policy=no-user-gesture-required"])
    pg = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                       locale="ko-KR", permissions=["geolocation", "microphone"],
                       geolocation={"latitude": 37.3868, "longitude": 126.8636}).new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(2200)
    pg.evaluate("() => { var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); window.rkVsOpen(); }")
    pg.wait_for_timeout(1200)
    before = pg.evaluate("() => { var b=document.querySelectorAll('#vt-body .vt-bub.ai .vt-tx'); return b.length? b[b.length-1].textContent.trim():''; }")
    pg.fill("#vt-in", Q)
    pg.press("#vt-in", "Enter")
    ans = ""
    for _ in range(25):
        pg.wait_for_timeout(1000)
        cur = pg.evaluate("() => { var b=document.querySelectorAll('#vt-body .vt-bub.ai .vt-tx'); var t=''; for (var i=0;i<b.length;i++){ var x=b[i].textContent.replace(/\\s+/g,' ').trim(); if (x.length>t.length) t=x; } return t; }")
        if cur and cur != before and len(cur) > 20:
            ans = cur
            break
    dump = pg.evaluate("""() => ({body:(document.getElementById('vt-body')||{}).innerText,
        ans:(document.getElementById('vs-ans')||{}).innerText,
        inp:(document.getElementById('vt-in')||{}).value,
        panes:[].map.call(document.querySelectorAll('#vs-wall .vs-tv[data-app]'), function(e){return e.getAttribute('data-app')+':'+(e.querySelector('.vtm-ttl')||{}).textContent;})})""")
    print("물음:", Q)
    print("답:", ans)
    print("DUMP:", json.dumps(dump, ensure_ascii=False)[:1200])
    print("pageerror:", errs[:3])
    pg.screenshot(path="/workspace/shots/v674/text-answer.png")
    b.close()
sys.exit(0 if ans else 1)
