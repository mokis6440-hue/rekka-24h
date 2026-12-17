#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 실서버 동작 점검 — 한 번 열어서 탭 전환 · 톡/두 번 톡 · 한 세트 · 통역 · 글쓰기까지
   실제 손가락(터치)으로 눌러 보고 스크린샷을 남긴다. (재접속 없이 한 판으로 끝나게 짧게)
   python3 check_v777_live.py [live]   — 기본은 로컬
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/dockbar-v777"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv
TAG = "live" if LIVE else "local"
URL = "https://rekka24h.kr/rekka-24h/" if LIVE else "http://127.0.0.1:8992/index.html"
OK, NG = [], []


def chk(n, c, note=""):
    (OK if c else NG).append(n + ((" — " + str(note)) if note else ""))
    print(("  PASS  " if c else "  FAIL  ") + n + ((" — " + str(note)) if note else ""), flush=True)


def main():
    if not LIVE:
        class Q(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        socketserver.TCPServer.allow_reuse_address = True
        srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8992), functools.partial(Q, directory=BASE))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        br = ctx = pg = None
        for i in range(10):
            try:
                br = pw.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"], env=ENV)
                ctx = br.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True, locale="ko-KR",
                                     device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                                     permissions=["geolocation", "microphone", "camera"])
                pg = ctx.new_page()
                break
            except Exception as e:
                print("  ..retry %d: %s" % (i + 1, str(e)[:60]), flush=True)
                try:
                    if br: br.close()
                except Exception: pass
                time.sleep(10)
        if pg is None:
            raise RuntimeError("브라우저를 띄우지 못했습니다")
        errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errs.append("console.error: " + m.text)
              if (m.type == "error" and "Failed to load resource" not in m.text and "AudioContext" not in m.text) else None)
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        pg.evaluate("""() => { const a = document.getElementById('rkp-later'); if (a) a.click();
            const y = document.getElementById('rk-inc-banner'); if (y) y.style.display = 'none'; }""")
        pg.wait_for_timeout(800)
        try:
            pg.wait_for_selector("#rk-dock .rkdb-tab", timeout=25000, state="attached")
        except Exception as e:
            print("  ..dock 대기 실패:", str(e)[:60], flush=True)
        pg.wait_for_timeout(400)
        if LIVE:
            pg.evaluate("() => { try { localStorage.removeItem('rk-dock-use-v777'); } catch (e) {} }")

        cdp = ctx.new_cdp_session(pg)
        box = lambda s: pg.evaluate("""(s) => { const e = document.querySelector(s); if (!e) return null;
            const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; }""", s)

        def jsclick(sel):
            ok = pg.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; }""", sel)
            pg.wait_for_timeout(450)
            return ok

        def tap(x, y):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

        def settle(tries=8):
            prev = None
            for _ in range(tries):
                cur = pg.evaluate("() => { const b = document.querySelector('#rk-dock-bar'); return b.innerHTML.length + '|' + Math.round(b.scrollLeft); }")
                if cur == prev:
                    return True
                prev = cur
                pg.wait_for_timeout(320)
            return False

        def spot(app):
            settle()
            pg.evaluate("""(id) => { const e = document.querySelector('#rk-dock .rkdb-item[data-rkdb-app="' + id + '"]');
                if (e) e.scrollIntoView({block:'nearest', inline:'center'}); }""", app)
            pg.wait_for_timeout(280)
            return pg.evaluate("""(id) => { const e = document.querySelector('#rk-dock .rkdb-item[data-rkdb-app="' + id + '"]');
                if (!e) return null; const r = e.getBoundingClientRect();
                const x = r.x + r.width / 2, y = r.y + r.height / 2;
                const h = document.elementFromPoint(x, y);
                const b = h && h.closest ? h.closest('[data-rkdb-app]') : null;
                return {x:x, y:y, ok: !!(b && b.getAttribute('data-rkdb-app') === id)}; }""", app)

        # 화면 1 — 기본
        pg.screenshot(path=OUT + "/%s-1-gate.png" % TAG)

        # 탭 전환 (관제·현장 / 요금·서류)
        chk("탭 줄이 있다", jsclick("#rk-dock [data-rkdb-cat='field']"))
        a = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e => e.getAttribute('data-rkdb-app'))")
        chk("탭 관제·현장 — 그 세트만", len(a) == 12 and a[:6] == ["obs", "meet", "cctv", "cam", "now", "navi"], a[:6])
        pg.screenshot(path=OUT + "/%s-2-field.png" % TAG)
        jsclick("#rk-dock [data-rkdb-cat='doc']")
        d = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e => e.getAttribute('data-rkdb-app'))")
        g = pg.evaluate("""() => { const g = document.querySelector('#rk-dock-bar .rkdb-setgroup');
            return g ? [].map.call(g.querySelectorAll('.rkdb-item'), e => e.getAttribute('data-rkdb-app')) : null; }""")
        chk("탭 요금·서류 — 서류·요금 5단계(카메라→거리계산→요금→동의서→세금계산서)",
            d[:5] == ["cam", "km", "fee", "consent", "tax"] and g == ["cam", "km", "fee", "consent", "tax"], {"list": d[:6], "group": g})
        pg.screenshot(path=OUT + "/%s-3-doc.png" % TAG)
        # 가로 쓸기
        sw = pg.evaluate("""() => { const b = document.querySelector('#rk-dock-bar'); return {sw: b.scrollWidth, cw: b.clientWidth}; }""")
        bb = box("#rk-dock-bar")
        y0 = bb["y"] + bb["h"] / 2; x0 = bb["x"] + bb["w"] - 30
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
        for i in range(1, 8):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 - i * 26, "y": y0}]})
            pg.wait_for_timeout(16)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        pg.wait_for_timeout(500)
        sl = pg.evaluate("() => document.querySelector('#rk-dock-bar').scrollLeft")
        chk("가로로 쓸어 넘긴다", sw["sw"] > sw["cw"] + 40 and sl > 40, {"w": sw, "scrollLeft": sl})
        pg.screenshot(path=OUT + "/%s-4-swipe.png" % TAG)

        # 톡 → 모니터 / 두 번 톡 → 가득
        jsclick("#rk-dock [data-rkdb-cat='hot']")
        sp = spot("cctv")
        tap(sp["x"], sp["y"])
        pg.wait_for_timeout(900)
        p1 = pg.evaluate("""() => [].map.call(document.querySelectorAll('#rkla-live .rkla-live-pane:not([hidden])'), e => e.getAttribute('data-pane'))""")
        chk("톡 → 위 모니터에 그 메뉴", "cctv" in p1, p1)
        pg.screenshot(path=OUT + "/%s-5-tap.png" % TAG)
        sp = spot("cctv")
        tap(sp["x"], sp["y"]); pg.wait_for_timeout(120); tap(sp["x"], sp["y"])
        pg.wait_for_timeout(800)
        full = pg.evaluate("""() => { const p = document.querySelector('#rkla-live [data-pane=cctv]'); return p ? (p.classList.contains('is-full') ? 'full' : 'split') : 'none'; }""")
        chk("두 번 톡 → 모니터 가득", full == "full", full)
        pg.screenshot(path=OUT + "/%s-6-full.png" % TAG)

        # 한 세트 — 모니터 안 세트 단추로 위치·이동 이동
        sp = spot("now")
        tap(sp["x"], sp["y"]); pg.wait_for_timeout(1000)
        sr = pg.evaluate("""() => { const p = document.querySelector('#rkla-live [data-pane=now]'); if (!p) return null;
            const row = p.querySelector('.rkdb-paneset');
            return row ? {ids: [].map.call(row.querySelectorAll('button[data-rkdb-set]'), b => b.getAttribute('data-rkdb-set')),
                          tr: !!row.querySelector('[data-rkdb-tr]')} : null; }""")
        chk("위치·이동 세트 단추(5단계) + 통역", bool(sr and sr["ids"] == ["now", "navi", "cctv", "reststop", "fuel"] and sr["tr"]), sr)
        pg.screenshot(path=OUT + "/%s-7-set.png" % TAG)
        jsclick("#rkla-live [data-pane=now] .rkdb-paneset [data-rkdb-set='navi']")
        pg.wait_for_timeout(1000)
        jp = pg.evaluate("""() => ({panes: [].map.call(document.querySelectorAll('#rkla-live .rkla-live-pane:not([hidden])'), e => e.getAttribute('data-pane')),
            picked: window.rkDock.state().picked})""")
        chk("세트 단추 → 내비로 바로 넘어감", "navi" in jp["panes"] and jp["picked"] == "navi", jp)
        pg.screenshot(path=OUT + "/%s-8-setjump.png" % TAG)

        # 통역 — 톡하면 통역 창
        lang0 = pg.evaluate("() => window.rkDock.state().lang")
        jsclick("#rk-dock-tr")
        pg.wait_for_timeout(1400)
        tro = pg.evaluate("""() => { const s = document.getElementById('tr-sheet'); return {open: !!(s && !s.hidden), fn: typeof window.openBfTranslate}; }""")
        chk("통역 단추 → 통역 창이 열린다", bool(tro["open"]), tro)
        pg.screenshot(path=OUT + "/%s-9-trans.png" % TAG)
        pg.evaluate("() => { try { if (typeof rkTrClose === 'function') rkTrClose(); } catch (e) {} }")
        pg.wait_for_timeout(500)

        # 글쓰기 — 찾기 + 레키에게
        jsclick("#rk-dock-pen")
        pg.fill("#rk-dock-q", "요금")
        pg.wait_for_timeout(700)
        hit = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e => e.getAttribute('data-rkdb-app'))")
        chk("글쓰기 — 글자로 메뉴 찾기", bool(hit) and all(h in ("fee", "tax", "lf_contract", "bill") for h in hit), hit[:6])
        pg.screenshot(path=OUT + "/%s-10-find.png" % TAG)
        pg.fill("#rk-dock-q", "견인 요금 얼마예요")
        pg.wait_for_timeout(300)
        jsclick("#rk-dock-ask")
        pg.wait_for_timeout(3600)
        ask = pg.evaluate("""() => { const v = document.getElementById('v-input'), vs = document.getElementById('rk-vs');
            return {room: !!(vs && !vs.hidden), val: v ? v.value : null,
                    shown: !!(vs && (vs.innerText || '').indexOf('견인 요금') >= 0)}; }""")
        chk("[레키에게] → 대화방이 열리고 쓴 글이 그대로 들어간다",
            bool(ask["room"]) and ((ask["val"] or "") == "견인 요금 얼마예요" or ask["shown"]), ask)
        pg.screenshot(path=OUT + "/%s-11-ask.png" % TAG)

        # 화면 잘림·넘침
        fit = pg.evaluate("""() => { const d = document.documentElement, r = document.getElementById('rkla');
            const dock = document.getElementById('rk-dock').getBoundingClientRect();
            return {pageX: Math.round(d.scrollWidth - d.clientWidth), rklaX: Math.round(r.scrollWidth - r.clientWidth),
                    l: Math.round(dock.left), rr: Math.round(dock.right), w: d.clientWidth}; }""")
        chk("화면 가로 넘침 0 · 막대바가 화면 안", fit["pageX"] <= 0 and fit["rklaX"] <= 0 and fit["l"] >= 0 and fit["rr"] <= fit["w"], fit)
        chk("JS 오류 0", len(errs) == 0, errs[:4])

        # 견인차 거리계산 지도 — 칸을 누르면 (먼저 레키 방·시트를 닫고 대문으로)
        pg.evaluate("""() => { try { if (typeof rkVsClose === 'function') rkVsClose(); } catch (e) {}
            const vs = document.getElementById('rk-vs'); if (vs) vs.hidden = true;
            const g = document.getElementById('rkla'); if (g) g.hidden = false; }""")
        pg.wait_for_timeout(700)
        pg.evaluate("() => { try { window.rkDock.open('doc'); } catch (e) {} }")
        pg.wait_for_timeout(600)
        sp = spot("km")
        tap(sp["x"], sp["y"])
        pg.wait_for_timeout(2000)
        km = pg.evaluate("""() => { const b = document.getElementById('calc-dist-box'), m = document.getElementById('cd-map');
            const sheet = document.querySelector('#calc-sheet, .calc-sheet, #rk-calc');
            return {box: !!b, open: !!(b && b.open), map: !!m,
                    shown: !!(sheet && (sheet.offsetWidth || sheet.offsetHeight))}; }""")
        chk("거리계산 지도 — 요금 계산 창의 걸인거리 산정(지도)이 펼쳐진다", bool(km["box"] and km["open"]), km)
        pg.screenshot(path=OUT + "/%s-12-km.png" % TAG)
        try:
            pg.evaluate("() => { try { closeCalcBiz(); } catch (e) {} try { if (typeof closeCalc === 'function') closeCalc(); } catch (e2) {} }")
        except Exception:
            pass
        pg.wait_for_timeout(500)


        br.close()
    print("\n== %s — PASS %d / FAIL %d" % (TAG, len(OK), len(NG)), flush=True)
    for n in NG:
        print("   FAIL:", n)
    return 1 if NG else 0


if __name__ == "__main__":
    sys.exit(main())
