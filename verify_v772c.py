#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v772c 검증 — LIVE TV 모니터(유리 폴더·레키 TV) 우측 세로 볼륨 바 + 넓은 화면 + 상단 여백 압축

   python3 verify_v772c.py                 로컬(이 저장소) 모바일 393×852
   python3 verify_v772c.py live            실서버 https://rekka24h.kr/rekka-24h/
   python3 verify_v772c.py pc              로컬 PC 1280×800
   python3 verify_v772c.py live pc         실서버 PC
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
TAGV = os.environ.get("RKV", "v772c")
OUT = "/workspace/shots/" + TAGV
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs:/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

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


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


MEASURE = r"""() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1),
            w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const ov = (a,b) => { if(!a||!b) return null;
    const ix = Math.min(a.r,b.r)-Math.max(a.l,b.l), iy = Math.min(a.b,b.b)-Math.max(a.t,b.t);
    return (ix > 0 && iy > 0) ? +Math.min(ix,iy).toFixed(1) : 0; };
  const card = el => el ? {box: R(el), padL: getComputedStyle(el).paddingLeft, padR: getComputedStyle(el).paddingRight,
      bd: getComputedStyle(el).borderTopWidth, bg: getComputedStyle(el).backgroundImage.slice(0,40)} : null;
  const home = document.getElementById('rkla');
  const live = document.getElementById('rkla-live');
  const stage = document.getElementById('rkla-live-stage');
  const vol = document.getElementById('rkla-live-vol');
  const exp = document.querySelector('.rkla-live-exp');
  const grip = document.getElementById('rkla-live-grip');
  const hd = home ? home.querySelector('.rkla-hd') : null;
  const sw = home ? home.querySelector('.rkla-switch') : null;
  const tv = home ? home.querySelector('.rkla-tv') : null;
  const tvd = home ? home.querySelector('.rkla-tv-hd') : null;
  const lhd = home ? home.querySelector('.rkla-live-hd') : null;
  const v = document.getElementById('rkla-live-v');
  const rail = document.getElementById('rkla-live-vol-rail');
  const st = (window.rklaLive && window.rklaLive.state) ? window.rklaLive.state() : null;
  return {
    vw: innerWidth, vh: innerHeight, style: document.documentElement.getAttribute('data-rkla-style'),
    homeOn: !!(home && !home.hidden),
    hd: R(hd), sw: R(sw), tvCard: card(tv), liveCard: card(live), stage: R(stage),
    tvHd: R(tvd), liveHd: R(lhd), grip: R(grip), exp: R(exp), vol: R(vol), rail: R(rail),
    volHidden: vol ? !!vol.hidden : null,
    ovVolExp: ov(R(vol), R(exp)), ovVolGrip: ov(R(vol), R(grip)),
    stageFill: stage ? +(stage.getBoundingClientRect().width / innerWidth * 100).toFixed(1) : null,
    vidVol: v ? +v.volume.toFixed(2) : null, vidMuted: v ? !!v.muted : null,
    ariaNow: vol ? vol.getAttribute('aria-valuenow') : null,
    volNum: (document.getElementById('rkla-live-vol-num') || {}).textContent,
    state: st,
    firstTop: stage ? +stage.getBoundingClientRect().top.toFixed(1) : null,
    gapSwTv: (sw && tv) ? +(tv.getBoundingClientRect().top - sw.getBoundingClientRect().bottom).toFixed(1) : null
  };
}
"""


def launch(p, tries=12, wait=8):
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-software-rasterizer",
                  "--disable-features=VizDisplayCompositor", "--renderer-process-limit=1",
                  "--disable-background-networking", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:90]), flush=True)
            time.sleep(wait)
    raise last


def open_home(pg, style):
    pg.evaluate("(k)=>{try{window.rklaSetStyle(k)}catch(e){}}", style)
    pg.wait_for_timeout(1800)
    try:
        pg.evaluate("()=>{var l=document.getElementById('rkp-later'); if(l&&l.offsetParent) l.click();}")
        pg.wait_for_timeout(400)
    except Exception:
        pass


def drag_vol(pg):
    """볼륨 바를 위아래로 끈다 — 실제 포인터(터치와 같은 pointer 이벤트)로."""
    rail = pg.query_selector("#rkla-live-vol-rail")
    if rail is None:
        return None
    bb = rail.bounding_box()
    cx = bb["x"] + bb["width"] / 2
    y100 = bb["y"] + 1
    y40 = bb["y"] + bb["height"] * 0.6
    y0 = bb["y"] + bb["height"] - 1
    pg.mouse.move(cx, y40)
    pg.mouse.down()
    pg.wait_for_timeout(250)
    mid = pg.evaluate(MEASURE)
    pg.mouse.move(cx, y100, steps=8)
    pg.wait_for_timeout(200)
    top = pg.evaluate(MEASURE)
    pg.mouse.move(cx, y0, steps=8)
    pg.wait_for_timeout(200)
    zero = pg.evaluate(MEASURE)
    pg.mouse.up()
    pg.wait_for_timeout(160)
    return {"bb": bb, "mid": mid, "top": top, "zero": zero}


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
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5500)
        try:
            later = pg.query_selector("#rkp-later")
            if later is not None and later.is_visible():
                later.click(timeout=3000)
                pg.wait_for_timeout(500)
        except Exception as e:
            print("perm close:", str(e)[:100], flush=True)

        # ── 1. 유리 폴더 ─────────────────────────────────────────────
        open_home(pg, "folders")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-1-glass.png"))
        g = pg.evaluate(MEASURE)
        print("glass:", json.dumps(g, ensure_ascii=False, indent=1), flush=True)
        check("유리 폴더 — 모니터가 열렸다", g["homeOn"] and g["stage"] is not None, g["style"])
        check("유리 폴더 — 영상 가로 360px 이상", g["stage"] and g["stage"]["w"] >= 360, g["stage"] and g["stage"]["w"])
        check("유리 폴더 — 우측 세로 볼륨 바가 보인다", g["vol"] and g["vol"]["h"] > 60 and not g["volHidden"], g["vol"])
        check("유리 폴더 — 볼륨 바 ↔ 확대 단추 겹침 0", g["ovVolExp"] == 0, g["ovVolExp"])
        check("유리 폴더 — 볼륨 바 ↔ 손잡이 겹침 0", g["ovVolGrip"] == 0, g["ovVolGrip"])
        check("유리 폴더 — 볼륨 바가 오른쪽 가장자리", g["vol"] and abs(g["vol"]["r"] - g["stage"]["r"]) <= 8,
              (g["vol"], g["stage"]))
        d = drag_vol(pg)
        pg.screenshot(path=os.path.join(OUT, TAG + "-2-glass-vol0.png"))
        if d:
            print("glass drag:", json.dumps({k: {"ariaNow": d[k]["ariaNow"], "vidVol": d[k]["vidVol"],
                                                "vidMuted": d[k]["vidMuted"], "num": d[k]["volNum"]}
                                             for k in ("mid", "top", "zero")}, ensure_ascii=False), flush=True)
            check("유리 폴더 — 드래그 가운데 볼륨 25~65%", 25 <= int(d["mid"]["ariaNow"] or -1) <= 65, d["mid"]["ariaNow"])
            check("유리 폴더 — 꼭대기로 끌면 100%", d["top"]["ariaNow"] == "100", d["top"]["ariaNow"])
            check("유리 폴더 — 100%일 때 영상 volume 1.0", d["top"]["vidVol"] == 1, d["top"]["vidVol"])
            check("유리 폴더 — 바닥까지 끌면 0% · 음소거", d["zero"]["ariaNow"] == "0" and d["zero"]["vidMuted"] is True,
                  (d["zero"]["ariaNow"], d["zero"]["vidMuted"]))

        # ── 2. 레키 TV ───────────────────────────────────────────────
        open_home(pg, "fan")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=os.path.join(OUT, TAG + "-3-fan.png"))
        f = pg.evaluate(MEASURE)
        print("fan:", json.dumps(f, ensure_ascii=False, indent=1), flush=True)
        check("레키 TV — 모니터가 열렸다", f["homeOn"] and f["stage"] is not None, f["style"])
        check("레키 TV — 영상 가로 360px 이상", f["stage"] and f["stage"]["w"] >= 360, f["stage"] and f["stage"]["w"])
        check("레키 TV — 이중 머리줄 없음(바깥 카드 머리줄 삭제)", f["tvHd"] is None, f["tvHd"])
        check("레키 TV — 한 줄 머리줄 높이 32px 이하", f["liveHd"] and f["liveHd"]["h"] <= 32, f["liveHd"])
        check("레키 TV — 우측 세로 볼륨 바가 보인다", f["vol"] and f["vol"]["h"] > 60 and not f["volHidden"], f["vol"])
        check("레키 TV — 볼륨 바 ↔ 확대 단추 겹침 0", f["ovVolExp"] == 0, f["ovVolExp"])
        check("레키 TV — 볼륨 바 ↔ 손잡이 겹침 0", f["ovVolGrip"] == 0, f["ovVolGrip"])
        check("레키 TV — 카드 좌우 패딩 6px 이하", f["liveCard"] and float(f["liveCard"]["padL"].rstrip("px")) <= 1, f["liveCard"])
        d2 = drag_vol(pg)
        pg.screenshot(path=os.path.join(OUT, TAG + "-4-fan-vol0.png"))
        if d2:
            print("fan drag:", json.dumps({k: {"ariaNow": d2[k]["ariaNow"], "vidVol": d2[k]["vidVol"],
                                               "vidMuted": d2[k]["vidMuted"]}
                                          for k in ("mid", "top", "zero")}, ensure_ascii=False), flush=True)
            check("레키 TV — 꼭대기로 끌면 100%", d2["top"]["ariaNow"] == "100", d2["top"]["ariaNow"])
            check("레키 TV — 바닥까지 끌면 0% · 음소거", d2["zero"]["ariaNow"] == "0" and d2["zero"]["vidMuted"] is True,
                  (d2["zero"]["ariaNow"], d2["zero"]["vidMuted"]))

        # ── 3. 소리 단추 양방향 ─────────────────────────────────────
        snd = pg.query_selector('[data-rkl="snd"]')
        if snd is not None:
            snd.click()
            pg.wait_for_timeout(500)
            a = pg.evaluate(MEASURE)
            check("소리 단추 — 0%에서 누르면 이전 볼륨/80%로 복구", int(a["ariaNow"] or 0) > 0, (a["ariaNow"], a["vidMuted"]))
            check("소리 단추 — 복구되면 음소거 해제", a["vidMuted"] is False, a["vidMuted"])
            pg.screenshot(path=os.path.join(OUT, TAG + "-5-fan-sound-on.png"))
            snd.click()
            pg.wait_for_timeout(500)
            b = pg.evaluate(MEASURE)
            check("소리 단추 — 다시 누르면 음소거", b["vidMuted"] is True, b["vidMuted"])

        # ── 4. 유튜브(iframe) 연동 ─────────────────────────────────
        pg.evaluate("()=>{try{window.rklaLive.pick('ytn')}catch(e){}}")
        pg.wait_for_timeout(3500)
        y = pg.evaluate(r"""() => {
          const f = document.querySelector('#rkla-live-frame iframe');
          return {src: f ? f.getAttribute('src') : null, inFrame: !!f};
        }""")
        print("ytn:", json.dumps(y, ensure_ascii=False), flush=True)
        check("유튜브 생방송 — iframe 에 enablejsapi", bool(y["src"]) and "enablejsapi=1" in y["src"], y["src"])

        # ── 5. 상단 여백 · 카드 Gap ────────────────────────────────
        pg.evaluate("()=>{try{window.rklaLive.pick('promo')}catch(e){}}")
        pg.wait_for_timeout(800)
        h = pg.evaluate(MEASURE)
        print("top:", json.dumps({k: h[k] for k in ("hd", "sw", "stage", "gapSwTv", "firstTop")}, ensure_ascii=False), flush=True)
        check("상단 — 머리줄 위 여백 20px 이하", h["hd"] and h["hd"]["t"] <= 20, h["hd"] and h["hd"]["t"])
        check("상단 — 탭 바 ↔ 카드 간격 8px 이하", h["gapSwTv"] is not None and h["gapSwTv"] <= 8, h["gapSwTv"])
        pg.screenshot(path=os.path.join(OUT, TAG + "-6-fan-top.png"))

        print("ERRORS:", json.dumps(errs[-8:], ensure_ascii=False), flush=True)
        check("콘솔 오류 0건", len(errs) == 0, errs[:4])
        br.close()
    print("\nFAIL:", json.dumps(FAIL, ensure_ascii=False) if FAIL else "0", flush=True)


main()
