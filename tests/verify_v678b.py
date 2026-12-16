#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v678b 검증 — ① 조용한 팝송(주로한 팝송) → 닫힌 라디오 칸 [켜기] 자동 + 테마 재생
                   ② 가수·곡 이름 → 라디오 멈추고 유튜브 모니터 첫 곡
                   ③ 닫힌 칸(플레이스홀더)이 남지 않고 2분할 복귀"""
import concurrent.futures, functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-laser"
OUT = "/workspace/shots/v678b"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
ARGS = ["--autoplay-policy=no-user-gesture-required"]
if os.environ.get("RK_LOWMEM"):
    ARGS += ["--disable-gpu", "--disable-software-rasterizer", "--no-zygote", "--single-process", "--disable-dev-shm-usage"]
fails, errs = [], []


def check(name, cond, detail=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(detail)[:240]) if detail and not cond else ""))
    if not cond:
        fails.append(name + ((" — " + str(detail)[:200]) if detail else ""))


def serve():
    """스레드를 미리 만든 6개만 돌려 쓰는 작은 서버(샌드박스 스레드 한도 보호)."""
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=6, thread_name_prefix="srv")

    class Q(socketserver.TCPServer):
        allow_reuse_address = True
        request_queue_size = 64

        def process_request(self, request, client_address):
            pool.submit(self._safe, request, client_address)

        def _safe(self, request, client_address):
            try:
                self.finish_request(request, client_address)
            except Exception:
                pass
            finally:
                try:
                    self.shutdown_request(request)
                except Exception:
                    pass
    srv = Q(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


ST = """() => {
  var v = document.getElementById('rk-vs'), w = document.getElementById('vs-wall');
  if (!w || !v) return { novs: 1 };
  var vis = [].slice.call(w.children).filter(function (e) { return e.classList && e.classList.contains('vs-tv') && !e.hidden && getComputedStyle(e).display !== 'none'; })
    .map(function (e) { return e.getAttribute('data-app'); });
  var m = window.rkRoom678 && window.rkRoom678.music ? window.rkRoom678.music.state() : {};
  var pane = document.getElementById('vs-tv-radio');
  var pad = pane ? pane.querySelector('.rkm-pad') : null;
  return {
    open: !!(v && !v.hidden && v.classList.contains('on')), lay: v.getAttribute('data-rklay') || '',
    vis: vis, music: m,
    off: (window.rkTvState ? (window.rkTvState().off || []) : []),
    tv: (window.rkTvState ? (function (t) { return { page: t.page, view: t.view, order: t.order, lay: t.lay }; })(window.rkTvState()) : null),
    radioPane: !!pane, radioHidden: pane ? !!pane.hidden : null,
    offBox: !!(pane && !pane.hidden && pane.querySelector('.vs-off') && getComputedStyle(pane).display !== 'none'),
    padText: pad ? pad.innerText.replace(/\\s+/g, ' ').slice(0, 160) : '',
    chips: pad ? [].slice.call(pad.querySelectorAll('[data-rkt-theme]')).map(function (b) { return b.getAttribute('data-rkt-theme') + (b.getAttribute('data-on') === '1' ? '*' : ''); }) : [],
    yt: (function () { var y = document.getElementById('vs-tv-youtube'); if (!y) return null; var pl = y.querySelector('#vt-yt-play');
      return { hidden: !!y.hidden, cards: y.querySelectorAll('.vt-yt-card').length, playing: pl ? !pl.hidden : false,
        frame: pl && pl.querySelector('iframe') ? String(pl.querySelector('iframe').getAttribute('src')).slice(0, 80) : '' }; })()
  };
}"""


def main():
    live = os.environ.get("RK_LIVE", "")
    srv, url = (None, live) if live else serve()
    if live:
        print("LIVE:", url)
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=ARGS)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=1, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation", "camera", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        pg.goto(url, wait_until="domcontentloaded")
        pg.wait_for_function("() => window.rkRoom678 && window.rkRoom678.music && window.rkSmartCmd && window.rkVsOpen && window.rkTvState", timeout=90000)
        pg.wait_for_timeout(1200)
        try:
            if pg.locator('#rkp-later').count() and pg.locator('#rkp-later').is_visible():
                pg.click('#rkp-later')
        except Exception:
            pass
        for _ in range(8):
            try:
                if not pg.evaluate("() => { var g=document.getElementById('rk-gate'); return g && g.classList.contains('rk-brief-on'); }"):
                    break
                pg.evaluate("() => { var x = document.getElementById('gb-ok'); if (x) x.click(); }")
                pg.wait_for_timeout(350)
            except Exception:
                break
        pg.click("#gt-hello-say")
        pg.wait_for_timeout(2000)
        s = pg.evaluate(ST)
        check("R0 대화방 2분할로 열림", s.get("open") and s.get("lay") == "2", s)

        # 1) 라디오 칸 열고 → ✕로 닫기 (사장님 캡처 상황)
        pg.evaluate("() => window.rkSmartCmd('라디오', 'respond')")
        pg.wait_for_timeout(1800)
        s = pg.evaluate(ST)
        check("R1 라디오 칸 열림(위 한 칸)", s.get("radioPane") and not s.get("radioHidden") and "radio" in s.get("vis", []), s)
        # 칸 안쪽 UI 는 배치가 끝난 뒤 그려진다 — 5초까지 기다려 본다
        for _ in range(10):
            if len(s.get("chips", [])) >= 5:
                break
            pg.wait_for_timeout(500)
            s = pg.evaluate(ST)
        check("R1b 라디오 칸 안에 테마 5개", len(s.get("chips", [])) >= 5, s.get("chips"))
        pg.screenshot(path=os.path.join(OUT, "r1_radio_open.png"))

        pg.evaluate("""() => { var p = document.getElementById('vs-tv-radio'); var b = p.querySelector('[data-rka="close"],[data-a="close"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(1800)
        s = pg.evaluate(ST)
        check("R2 라디오 ✕ 닫으면 빈 상자 없이 2분할", s.get("lay") == "2" and not s.get("offBox") and s.get("vis") == ["main"], s)
        pg.screenshot(path=os.path.join(OUT, "r2_closed_2split.png"))

        # 2) "조용한 팝송" (STT 오인식 "주로한 팝송") → [켜기] 자동 + 잔잔한 팝송 재생
        pg.evaluate("() => window.rkSmartCmd('주로한 팝송', 'respond')")
        pg.wait_for_timeout(2600)
        s = pg.evaluate(ST)
        m = s.get("music", {})
        check("R3 '주로한 팝송' → 라디오 칸 다시 열림", s.get("radioPane") and not s.get("radioHidden") and "radio" in s.get("vis", []), s)
        check("R3b 잔잔한 팝송 테마 선택·재생", m.get("theme") == "calm" and (m.get("playing") or m.get("connecting") or m.get("blocked")), m)
        mainvis = pg.evaluate("""() => { var mp = document.getElementById('vs-tv-main'); if (!mp) return false; if (mp.hidden) return false; var cs = getComputedStyle(mp); if (cs.display === 'none') return false; var r = mp.getBoundingClientRect(); return r.width > 20 && r.height > 20; }""")
        check("R3d 라디오를 켜도 레키 칸이 그대로 보인다(5페이지로 안 넘어감)", bool(mainvis), s.get("tv"))
        check("R3c 닫힘 플레이스홀더 사라짐", not s.get("offBox"), s)
        pg.screenshot(path=os.path.join(OUT, "r3_calm_playing.png"))
        audio1 = pg.evaluate("() => { var m = window.rkRoom678.music.state(); return { theme: m.theme, playing: m.playing, err: m.err, blocked: m.blocked }; }")
        print("   music:", json.dumps(audio1, ensure_ascii=False))

        # 3) "트로트 틀어줘" → 트로트 테마
        pg.evaluate("() => window.rkSmartCmd('트로트 틀어줘', 'respond')")
        pg.wait_for_timeout(2200)
        m = pg.evaluate("() => window.rkRoom678.music.state()")
        check("R4 '트로트 틀어줘' → trot", m.get("theme") == "trot", m)
        s = pg.evaluate(ST)

        # 4) 곡 이름 → 유튜브 모니터 첫 곡 자동 재생 + 라디오 멈춤
        pg.evaluate("() => { window.__spoke=''; var o=window.speak; window.speak=function(t){ window.__spoke += t; return o && o.apply(this, arguments); }; }")
        pg.evaluate("() => window.rkSmartCmd('임영웅 사랑은 늘 도망가 틀어 줘', 'respond')")
        pg.wait_for_timeout(1500)
        s = pg.evaluate(ST)
        check("R5 곡 요청 → 유튜브 칸이 위에 열림", s.get("yt") and not s["yt"]["hidden"] and "youtube" in s.get("vis", []), s.get("yt"))
        check("R5b 라디오 소리 멈춤", not (s.get("music", {}).get("playing")), s.get("music"))
        # 검색 결과 카드가 뜨면 첫 곡 자동 클릭되는지 (실서버 검색)
        for _ in range(20):
            s = pg.evaluate(ST)
            if s.get("yt") and s["yt"].get("frame"):
                break
            pg.wait_for_timeout(500)
        s = pg.evaluate(ST)
        check("R6 유튜브 첫 곡 자동 재생(임베드)", bool(s.get("yt") and "youtube" in s["yt"].get("frame", "")), s.get("yt"))
        print("   yt:", json.dumps(s.get("yt"), ensure_ascii=False))
        pg.screenshot(path=os.path.join(OUT, "r6_youtube_song.png"))
        print("   spoke:", pg.evaluate("() => window.__spoke || ''")[:200])

        # 5) "잔잔한 음악 틀어줘" → 라디오로 복귀
        pg.evaluate("() => window.rkSmartCmd('잔잔한 음악 틀어줘', 'respond')")
        pg.wait_for_timeout(2400)
        s = pg.evaluate(ST)
        check("R7 '잔잔한 음악' → 라디오 calm 재생", s.get("music", {}).get("theme") == "calm" and "radio" in s.get("vis", []), s.get("music"))

        # 6) 다른 칸(지도) 열고 닫아도 빈 상자 없이 2분할
        pg.evaluate("() => window.rkSmartCmd('지도 보여줘', 'respond')")
        pg.wait_for_timeout(1600)
        pg.evaluate("""() => { var p = document.getElementById('vs-tv-map'); var b = p.querySelector('[data-rka="close"],[data-a="close"]'); if (b) b.click(); }""")
        pg.wait_for_timeout(1500)
        s = pg.evaluate(ST)
        print("   R8state:", json.dumps(s, ensure_ascii=False))
        check("R8 지도 칸 닫으면 2분할 복귀", s.get("lay") == "2" and s.get("vis") == ["main"], json.dumps(s, ensure_ascii=False))
        pg.screenshot(path=os.path.join(OUT, "r8_map_closed.png"))

        # 7) v678 기존 분할 명령 회귀 — 카메라만 / 카메라 크게 / 싹 지워
        pg.evaluate("() => window.rkSmartCmd('카메라만', 'respond')")
        pg.wait_for_timeout(1700)
        s = pg.evaluate(ST)
        check("R9 '카메라만' → cam 하나만 3분할", ("cam" in s.get("vis", [])) and ("map" not in s.get("vis", [])) and ("youtube" not in s.get("vis", [])) and s.get("lay") == "3", s)
        pg.evaluate("() => window.rkSmartCmd('카메라 크게', 'respond')")
        pg.wait_for_timeout(1500)
        s = pg.evaluate(ST)
        check("R10 '카메라 크게' → 확대(solo)", s.get("lay") == "solo" and "cam" in s.get("vis", []), s)
        pg.evaluate("() => window.rkSmartCmd('싹 지워', 'respond')")
        pg.wait_for_timeout(1600)
        s = pg.evaluate(ST)
        check("R11 '싹 지워' → 2분할 복귀", s.get("lay") == "2" and s.get("vis") == ["main"], s)

        b.close()
    check("E pageerror 0건", len(errs) == 0, errs[:2])
    print("\nRESULT:", "PASS" if not fails else "FAIL(%d)" % len(fails))
    for f in fails:
        print(" -", f)
    if srv:
        srv.shutdown()
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()
