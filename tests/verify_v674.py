#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v672 검증 — 레키 대화방 「무음에 튕기지 않기 + 먼저 일상 대화로 말 걸기」

  S1  70초 무음(마이크 무음 파일): #rk-vs 가 닫히지 않는다 · 11초쯤 먼저 말 걸기 · pageerror 0
  S2  코드가 뒤에서 닫으면(튕김 흉내) 되살아난다
  S3  손님이 직접 눌러 닫으면(포인터 + 끝내기) 그때는 닫힌 채로 남는다
  S4  글로 물었을 때(견적) 레키가 답한다
  S5  마이크를 못 열어도(권한 거부) 방은 그대로 · 먼저 말 걸기는 소리(TTS)로 나간다
사용: python3 tests/verify_v672.py [초]
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-rekkifix"
OUT = "/workspace/shots/v672"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
WAIT = int(sys.argv[1]) if len(sys.argv) > 1 else 70
SIL = "/tmp/rk_silence_v674.wav"


def _silence():
    """마이크에 넣을 무음 파일(3초) — 없으면 만든다."""
    if os.path.exists(SIL):
        return
    import struct, wave
    w = wave.open(SIL, "wb")
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    w.writeframes(struct.pack("<" + "h" * 48000 * 3, *([0] * (48000 * 3))))
    w.close()


_silence()
ARGS = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
        "--use-file-for-fake-audio-capture=" + SIL, "--autoplay-policy=no-user-gesture-required"]


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


ST = """() => {
  var v = document.getElementById('rk-vs');
  var n = document.getElementById('rk-nudge');
  var s = window.rkIdle674 ? window.rkIdle674.state() : {};
  return {open: v ? !v.hidden : null, st: v ? v.getAttribute('data-st') : null,
    status: (document.getElementById('vs-status')||{}).textContent,
    sub: (document.getElementById('v-input')||{}).value,
    nudge: n && n.classList.contains('on') ? (n.textContent||'').slice(0,70) : '',
    want: s.wantOpen, nix: s.nudgeIx, reopens: s.reopens, live: s.live, idle: s.idleSec};
}"""


def open_room(pg):
    pg.evaluate("""() => {
      var g = document.getElementById('rk-gate'); if (g) g.hidden = true;
      document.body.classList.remove('rk-gate-on');
      if (window.rkVsOpen) window.rkVsOpen();
    }""")


def ctx_new(p, perms=True):
    kw = dict(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
              has_touch=True, locale="ko-KR", geolocation={"latitude": 37.3868, "longitude": 126.8636})
    if perms:
        kw["permissions"] = ["geolocation", "microphone"]
    else:
        kw["permissions"] = ["geolocation"]
    return p.chromium.launch(env=ENV, args=ARGS), None, kw


def main():
    live = os.environ.get("RK_LIVE", "")
    if live:
        srv, url = None, live
        print("LIVE:", url)
    else:
        srv, url = serve()
    res = {"url": url, "s1": [], "pageerror": [], "steps": []}
    ok = dict(stay=True, nudge=False, resurrect=False, user_close=False, text_answer=False,
              no_error=True, mic_denied_stay=True, mic_denied_nudge=False)
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=ARGS)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: res["pageerror"].append(str(e)))
        pg.goto(url, wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        open_room(pg)

        nudge_at = 0
        for i in range(WAIT):
            pg.wait_for_timeout(1000)
            s = pg.evaluate(ST)
            s["sec"] = i + 1
            res["s1"].append(s)
            if s["nix"] and not nudge_at:
                nudge_at = i + 1
            if i % 10 == 9 or (nudge_at and i + 1 in (nudge_at, nudge_at + 1)):
                print("S1", i + 1, json.dumps(s, ensure_ascii=False))
            if not s["open"]:
                ok["stay"] = False
                print("!! S1 닫힘 @", i + 1)
                break
        ok["nudge"] = bool(nudge_at)
        print("S1 먼저 말 걸기:", nudge_at, "s")
        pg.screenshot(path=os.path.join(OUT, "s1.png"))

        # S2 코드가 뒤에서 닫음 → 되살아남
        pg.evaluate("() => { try { window.rkVsEnd(); } catch(e) {} }")
        pg.wait_for_timeout(3000)
        s2 = pg.evaluate(ST)
        ok["resurrect"] = bool(s2["open"])
        res["steps"].append({"S2": s2})
        print("S2 코드가 닫은 뒤 open=", s2["open"])

        # S3 손님이 직접 닫음(포인터 down + 끝내기) → 닫힌 채
        pg.evaluate("""() => {
          var v = document.getElementById('rk-vs');
          v.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
          window.rkVsEnd();
        }""")
        pg.wait_for_timeout(4000)
        s3 = pg.evaluate(ST)
        ok["user_close"] = (not s3["open"]) and (s3["want"] is False)
        res["steps"].append({"S3": s3})
        print("S3 손님이 닫은 뒤 open=", s3["open"], "want=", s3["want"])

        # S4 글로 물어보기 — 견적
        open_room(pg)
        pg.wait_for_timeout(1500)
        q = "3.5톤 적재 3톤 견인비 얼마야"
        try:
            pg.fill("#vt-in", q)
            pg.press("#vt-in", "Enter")
        except Exception as e:
            res["steps"].append({"S4-fill-fail": str(e)})
        got = ""
        for _ in range(20):
            pg.wait_for_timeout(1000)
            body = pg.evaluate("""() => { var b=document.querySelectorAll('#vt-body .vt-bub.ai .vt-tx');
                return b.length ? b[b.length-1].textContent.replace(/\\s+/g,' ').trim() : ''; }""")
            if len(body) > 12 and q[:5] not in body:
                got = body
                break
        ok["text_answer"] = bool(got)
        res["steps"].append({"S4": {"q": q, "answer": got}})
        print("S4 답:", got[:240])
        pg.screenshot(path=os.path.join(OUT, "s4.png"))
        ok["no_error"] = len(res["pageerror"]) == 0
        ctx.close()
        b.close()

        # S5 마이크 권한 거부 — 방은 그대로 · 먼저 말 걸기는 TTS 로
        b2 = p.chromium.launch(env=ENV, args=ARGS)
        ctx2 = b2.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                              locale="ko-KR", permissions=["geolocation"],
                              geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg2 = ctx2.new_page()
        pg2.on("pageerror", lambda e: res["pageerror"].append("S5:" + str(e)))
        pg2.goto(url, wait_until="domcontentloaded")
        pg2.wait_for_timeout(2000)
        pg2.evaluate("""() => {
          try { navigator.mediaDevices.getUserMedia = function () { return Promise.reject(new DOMException('denied', 'NotAllowedError')); }; } catch(e) {}
          var g = document.getElementById('rk-gate'); if (g) g.hidden = true;
          document.body.classList.remove('rk-gate-on');
          if (window.rkVsOpen) window.rkVsOpen();
        }""")
        n5 = 0
        for i in range(20):
            pg2.wait_for_timeout(1000)
            s = pg2.evaluate(ST)
            s["sec"] = i + 1
            if s["nix"] and not n5:
                n5 = i + 1
                print("S5 먼저 말 걸기 @", i + 1, s["nudge"][:50])
            if not s["open"]:
                ok["mic_denied_stay"] = False
                print("!! S5 닫힘 @", i + 1)
                break
        ok["mic_denied_nudge"] = bool(n5)
        res["steps"].append({"S5": {"nudgeAt": n5}})
        pg2.screenshot(path=os.path.join(OUT, "s5.png"))
        ok["no_error"] = ok["no_error"] and len([e for e in res["pageerror"]]) == 0
        ctx2.close()
        b2.close()

    print("=== 결과 ===", json.dumps(ok, ensure_ascii=False))
    print("pageerror:", res["pageerror"][:5])
    res["ok"] = ok
    json.dump(res, open(os.path.join(OUT, "result.json"), "w"), ensure_ascii=False, indent=1)
    sys.exit(0 if all(ok.values()) else 1)


main()
