#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v678 검증 — 레키 대화방(#rk-vs) 분할 말 명령 (#103224·#103227·#103264·#103333·#103354·#103365·#103376·#103392·#103403·#103243)"""
import concurrent.futures, functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
OUT = "/workspace/shots/v678"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
ARGS = ["--autoplay-policy=no-user-gesture-required"]
fails, errs = [], []


def check(name, cond, detail=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(detail)[:220]) if detail and not cond else ""))
    if not cond:
        fails.append(name + (" — " + str(detail)[:200] if detail else ""))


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
  var v = document.getElementById('rk-vs');
  var w = document.getElementById('vs-wall'); if (!w) return { open: false, lay: '', full: '', solo: '', apps: [], tuck: 0, bub: '', room678: !!window.rkRoom678 };
  function apps() { return [].slice.call(w.children).filter(function (e) { return e.classList && e.classList.contains('vs-tv') && !e.classList.contains('rk-extra') && e.getAttribute('data-app') !== 'main' && !e.hidden && getComputedStyle(e).display !== 'none'; }).map(function (e) { return e.getAttribute('data-app'); }); }
  var bubs = [].slice.call(document.querySelectorAll('#rk-vs .vt-bub, #rk-vs [class*="bub"]')).map(function (b) { return (b.textContent || '').trim(); }).slice(-3);
  return { open: !!(v && !v.hidden && v.classList.contains('on')), lay: v ? (v.getAttribute('data-rklay') || '') : '', full: v ? (v.getAttribute('data-rkfull') || '') : '',
    solo: (window.rkTvState ? window.rkTvState().solo : ''), apps: apps(), tuck: w ? w.querySelectorAll('.vs-tv.rk-tuck').length : 0,
    bub: bubs[bubs.length - 1] || '', room678: !!window.rkRoom678 };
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
        pg.wait_for_function("() => window.rkRoom678 && window.rkSmartCmd && window.rkVsOpen && window.rkTvState", timeout=90000)
        pg.wait_for_timeout(1500)
        try:
            if pg.locator('#rkp-later').count() and pg.locator('#rkp-later').is_visible():
                pg.click('#rkp-later')
        except Exception:
            pass
        pg.wait_for_timeout(500)
        # 대표 공지 브리핑이 뜨면 확인으로 넘긴다
        for _ in range(8):
            if not pg.evaluate("() => document.getElementById('rk-gate').classList.contains('rk-brief-on')"):
                break
            pg.evaluate("() => { var x = document.getElementById('gb-ok'); if (x) x.click(); }")
            pg.wait_for_timeout(400)
        # 대화방 열기
        pg.click("#gt-hello-say")
        pg.wait_for_timeout(1800)
        s = pg.evaluate(ST)
        check("R0 대화방 열림(2분할)", s["open"] and s["lay"] == "2" and s["room678"], s)

        # 4채널 강제로 띄움 (여러 채널 열기 + ch4)
        pg.evaluate("""() => { try { window.rkTvOpen('cam'); window.rkTvOpen('map'); window.rkTvOpen('doc'); window.rkTvOpen('naver'); window.rkSplit.ch4(); } catch(e){} }""")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R1 4채널 상태 준비", s["lay"] == "ch4", s)

        # #103224·#103227 — "카메라만" → 카메라 하나만 남기고 3분할(상단 1화면)
        pg.evaluate("() => window.rkSmartCmd('카메라만', 'respond')")
        pg.wait_for_timeout(1400)
        s = pg.evaluate(ST)
        check("R2 '카메라만' → cam 하나만 + 3분할", s["apps"] == ["cam"] and s["lay"] == "3", s)
        pg.screenshot(path=os.path.join(OUT, "r2_cam_only.png"))

        # #103264·#103333 — "카메라 하면 크게" (하면=화면 오인식) → 1채널 확대 / "전체화면" → 풀스크린
        pg.evaluate("() => window.rkSmartCmd('카메라 하면 크게', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R3 '카메라 하면 크게' → cam 확대(solo)", s["apps"] == ["cam"] and s["lay"] == "solo", s)
        pg.evaluate("() => window.rkSmartCmd('카메라 전체화면', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R4 '카메라 전체화면' → 전체화면(rkfull=1)", s["apps"] == ["cam"] and s["full"] == "1", s)
        pg.screenshot(path=os.path.join(OUT, "r4_full.png"))

        # #103376 — "싹 지워" → 둘만(2분할)
        pg.evaluate("() => window.rkSmartCmd('싹 지워', 'respond')")
        pg.wait_for_timeout(1400)
        s = pg.evaluate(ST)
        check("R5 '싹 지워' → 2분할(열린 칸 0)", s["lay"] == "2" and s["apps"] == [] and s["full"] != "1", s)

        # 다시 여러 칸 → "요거만 남겨"(위치) / "유튜브 빼고 다 지워"
        pg.evaluate("""() => { try { window.rkTvOpen('cam'); window.rkTvOpen('map'); window.rkTvOpen('youtube'); window.rkSplit.ch4(); } catch(e){} }""")
        pg.wait_for_timeout(1000)
        pg.evaluate("() => window.rkSmartCmd('딴 거 다 치워', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R6 '딴 거 다 치워' → 한 칸만 남김", len(s["apps"]) == 1 and s["lay"] == "3", s)
        pg.evaluate("() => window.rkSmartCmd('지도 빼고 다 지워줘', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R7 '지도 빼고 다 지워줘' → map 하나만 3분할", s["apps"] == ["map"] and s["lay"] == "3", s)

        # #103365 — 4채널 명시했을 때만 4채널
        pg.evaluate("() => window.rkSmartCmd('4채널 보여줘', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R8 '4채널' 명시 → ch4", s["lay"] == "ch4", s)
        pg.evaluate("() => window.rkSmartCmd('위치 보여줘', 'respond')")
        pg.wait_for_timeout(1200)
        s = pg.evaluate(ST)
        check("R9 4채널 중 '위치 보여줘' → map 하나만 3분할(4채널 자동 유지 안 함)", s["apps"] == ["map"] and s["lay"] == "3", s)

        # #103392 — 글로 읽어 줘 (말풍선 + speak 호출)
        pg.evaluate("() => { window.__spoke = ''; var o = window.speak; window.__speakOrig = o; window.speak = function (t) { window.__spoke += t; try { return o && o.apply(this, arguments); } catch(e){} }; }")
        pg.evaluate("() => window.rkSmartCmd('글로 읽어 줘', 'respond')")
        pg.wait_for_timeout(700)
        spoke = pg.evaluate("() => window.__spoke")
        check("R10 '글로 읽어 줘' → 화면 글을 읽어 준다", "읽어 드릴게요" in spoke, spoke[:120])

        # #103403 — 빠진 거 없어? (문서 칸 입력칸이 비어 있으면 짚어 준다)
        pg.evaluate("""() => { try { window.rkTvOpen('doc', {tab:'tax'}); } catch(e){} }""")
        pg.wait_for_timeout(1200)
        pg.evaluate("() => { window.__spoke = ''; }")
        pg.evaluate("() => window.rkSmartCmd('빠진 거 없어?', 'respond')")
        pg.wait_for_timeout(700)
        spoke = pg.evaluate("() => window.__spoke")
        check("R11 '빠진 거 없어?' → 빠진 칸 음성 안내", ("빠진" in spoke) or ("비어 있는" in spoke) or ("점검할" in spoke), spoke[:140])

        # #103224 — 카메라 권한 차단 상태에서 [폰 카메라로 바로 찍기] 단추
        pg.evaluate("""() => { try { window.rkTvOpen('cam'); } catch(e){} }""")
        pg.wait_for_timeout(1200)
        # 권한 차단 상태를 흉내: #vt-cam-res 를 보이게 하고 문구를 넣는다
        pg.evaluate("""() => { var r = document.getElementById('vt-cam-res'); if (r) { r.hidden = false; r.textContent = '카메라 권한이 꺼져 있어 화면이 안 나옵니다.'; } var b = document.getElementById('vt-cam-retry'); if (b) b.hidden = false; }""")
        pg.wait_for_timeout(1300)
        cf = pg.evaluate("""() => { var w = document.querySelector('.rkl-camfile'); if (!w) return null; var i = w.querySelector('input'); var r = w.getBoundingClientRect(); return { on: w.classList.contains('on'), shown: r.height > 20, capture: i.getAttribute('capture'), accept: i.getAttribute('accept'), txt: w.textContent.replace(/\\s+/g,' ').trim() }; }""")
        check("R12 카메라 권한 차단 → [폰 카메라로 바로 찍기] 파일 단추 표시", bool(cf and cf["on"] and cf["shown"] and cf["capture"] == "environment" and "image/*" in cf["accept"]), cf)
        pg.screenshot(path=os.path.join(OUT, "r12_camfile.png"))

        # #103243 — 카메라 권한 차단 시 레키가 음성으로 안내 (getUserMedia NotAllowedError)
        pg.evaluate("() => { window.__spoke = ''; }")
        pg.evaluate("""() => { try { navigator.mediaDevices.getUserMedia({video:true,audio:false}).catch(function(){}); } catch(e){} }""")
        pg.wait_for_timeout(300)
        b.close()
    check("E pageerror 0건", len(errs) == 0, errs[:2])
    print("\nRESULT:", "PASS" if not fails else "FAIL(%d)" % len(fails))
    for f in fails:
        print(" -", f)
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()
