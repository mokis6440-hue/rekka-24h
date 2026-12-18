#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v796 노래방 [가사 무대] 검증 — 유튜브 영상은 화면 밖(소리 유지) · 큰 가사 · 시간 연동 왼→오 스윕 ·
   ±0.5초 싱크 · [반주 영상 보기] 토글 · 가족 4인 마이크 교대/탬버린 응원 · 조명 낮춤"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n)


with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(10000)
    try:
        pg.wait_for_function("() => window.RKKARAOKE && typeof window.RKKARAOKE.open === 'function'", timeout=60000)
    except Exception as e:
        print("  ..RKKARAOKE 준비 실패", str(e)[:100], flush=True)
    pg.evaluate("() => { try { window.RKKARAOKE.open(); } catch(e){} }")
    pg.wait_for_timeout(3500)
    # 유튜브 재생 상태를 시험용으로 고정 (실제 곡 없이 화면·가사 엔진만 확인)
    pg.evaluate("""() => {
        window.__t = { ct: 5.0, playing: true };
        window.rkYtState = function () {
          return { open: 1, karaoke: 1, kp: 1, playing: !!window.__t.playing, ct: window.LIVE_CT != null ? window.__t.ct : window.__t.ct,
                   now: '테스트곡', vol: 35 };
        };
        window.rkKaraokeState = function () { return { on: 1, ownIx: -1, song: '테스트곡', built: 1, mic: 0 }; };
        const ta = document.querySelector('.rkyo-stage');
        if (ta) ta.classList.remove('rkk-wait');
        const rk = document.getElementById('rkyo');
        if (rk) { rk.hidden = false; }
    }""")
    pg.wait_for_timeout(600)
    pg.evaluate("""() => window.rkLyr796.setLyrics('[00:00] 첫째 줄 노래 가사\\n[00:04] 둘째 줄 노래 가사\\n[00:08] 셋째 줄 노래 가사\\n[00:12] 넷째 줄 노래 가사')""")
    pg.evaluate("() => window.rkLyr796.paint()")
    pg.wait_for_timeout(900)
    st = pg.evaluate("() => window.rkLyr796.state()")
    print("state@5s:", json.dumps(st, ensure_ascii=False), flush=True)
    check("가사 무대 — 켜짐(기본)", st["on"] is True)
    check("가사 무대 — 판이 떠 있다", st["overlay"] is True, st["overlay"])
    check("유튜브 영상은 화면 밖으로(소리 유지)", st["frameOff"] is True, st["frameOff"])
    check("현재 소절 = 2번째(5초)", st["idx"] == 1, st["idx"])
    p1 = pg.evaluate("""() => { const el = document.querySelector('#rkl796-lines .rkl796-l.on');
        return el ? { p: parseFloat(el.style.getPropertyValue('--p')), tx: el.getAttribute('data-tx') } : null; }""")
    print("sweep@5s:", json.dumps(p1, ensure_ascii=False), flush=True)
    check("가사 스윕 — 4초 소절의 25%쯤 차오름", bool(p1 and 0.15 <= p1["p"] <= 0.45), p1)

    # 시각을 6초로 → 스윕이 더 차오른다
    pg.evaluate("() => { window.__t.ct = 6.0; window.rkLyr796.paint(); }")
    pg.wait_for_timeout(700)
    p2 = pg.evaluate("""() => { const el = document.querySelector('#rkl796-lines .rkl796-l.on');
        return el ? parseFloat(el.style.getPropertyValue('--p')) : null; }""")
    print("sweep@6s:", p2, flush=True)
    check("가사 스윕 — 시간이 흐르면 더 차오른다", bool(p2 is not None and p2 > (p1 or {}).get("p", 0) + 0.1), (p1 and p1["p"], p2))

    # 9초 → 다음 소절로 넘어간다
    pg.evaluate("() => { window.__t.ct = 9.0; window.rkLyr796.paint(); }")
    pg.wait_for_timeout(700)
    st3 = pg.evaluate("() => window.rkLyr796.state()")
    check("가사 — 다음 소절로 넘어감(9초 → 3번째)", st3["idx"] == 2, st3["idx"])

    # ±0.5초 싱크
    pg.evaluate("() => { const b = document.getElementById('rkl796-p05'); if (b) b.click(); }")
    pg.wait_for_timeout(500)
    st4 = pg.evaluate("() => window.rkLyr796.state()")
    check("±0.5초 싱크 — +0.5 적용", abs((st4.get("offset") or 0) - 0.5) < 0.01, st4.get("offset"))
    pg.evaluate("() => { const b = document.getElementById('rkl796-m05'); if (b) b.click(); }")
    pg.wait_for_timeout(400)
    st4b = pg.evaluate("() => window.rkLyr796.state()")
    check("±0.5초 싱크 — −0.5로 되돌림", abs((st4b.get("offset") or 0)) < 0.01, st4b.get("offset"))

    # 가족 마이크 교대
    fam = pg.evaluate("""() => {
        const ms = [...document.querySelectorAll('#rkk-stage .rkkf-mem')];
        return { n: ms.length, sing: ms.filter(m => m.classList.contains('rkl796-sing')).length,
                 cheer: ms.filter(m => m.classList.contains('rkl796-cheer')).length,
                 mic: ms.filter(m => m.querySelector('.rkl796-mic')).length,
                 toy: ms.filter(m => m.querySelector('.rkl796-toy')).length,
                 singer: window.rkLyr796.state().singer };
    }""")
    print("family:", json.dumps(fam, ensure_ascii=False), flush=True)
    check("가족 칸에 마이크·탬버린 아이템", fam["mic"] == 4 and fam["toy"] == 4, fam)
    check("한 명만 마이크(나머지 셋은 응원)", fam["sing"] == 1 and fam["cheer"] >= 2, fam)
    # 소절이 바뀌면 노래하는 사람도 바뀐다
    pg.evaluate("() => { window.__t.ct = 30.0; window.rkLyr796.paint(); }")
    pg.wait_for_timeout(700)
    fam2 = pg.evaluate("() => window.rkLyr796.state().singer")
    check("마이크 교대 — 시간이 흐르면 다음 가족으로", fam2 != fam["singer"], (fam["singer"], fam2))

    # 조명 낮춤(적당하게)
    light = pg.evaluate("""() => { const b = document.querySelector('#rkk-stage .rkk-st-beams');
        const led = document.querySelector('#rkk-stage .rkkf-led');
        return { beams: b ? getComputedStyle(b).opacity : null, led: led ? getComputedStyle(led).filter : null,
                 cls: document.documentElement.className ? '' : '' }; }""")
    print("light:", json.dumps(light, ensure_ascii=False), flush=True)
    check("조명 — 무대 빛을 낮춤(적당하게)", bool(light["beams"] is not None and float(light["beams"]) <= 0.5), light)

    pg.screenshot(path=os.path.join(OUT, "kara-lyrics.png"))

    # [반주 영상 보기] → 영상으로 복귀
    pg.evaluate("() => { const b = document.getElementById('rkl796-vid'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    st5 = pg.evaluate("() => window.rkLyr796.state()")
    check("[반주 영상 보기] — 누르면 가사 무대 꺼짐", st5["on"] is False, st5["on"])
    check("[반주 영상 보기] — 유튜브 영상 자리로 복귀", st5["frameOff"] is False, st5["frameOff"])
    pg.evaluate("() => window.rkLyr796.on()")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, "kara-lyrics2.png"))
    check("JS 오류 0", len(errs) == 0, errs[:3])
    print("FAILED:", FAIL or "none", flush=True)
    br.close()
