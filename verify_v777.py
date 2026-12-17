#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 검증 — 고정 카테고리 탭 + 가로 스크롤 막대바 → LIVE TV 모니터

   확인 항목(모바일 393×852)
     ① 막대바가 LIVE TV 모니터 «바로 아래»에 있고, 탭 6개 · 63개 전체가 들어 있음
     ② 탭을 누르면 그 분야만 남고(개수·목록), «자주·전체»는 63개
     ③ 가로 쓸어 넘기기(스크롤) — overflow-x · scrollLeft 변화 · 좌우 끝 흐림
     ④ 톡 → 위 모니터에 그 메뉴 화면(카드/칸)이 뜸
     ⑤ 두 번 톡 → 그 화면이 모니터 가득(is-full), 한 번 더 → 2분할 복귀
     ⑥ 자주 누른 메뉴가 «자주·전체» 맨 앞으로 + 새로 고침해도 유지(localStorage)
     ⑦ 아래로 쓸어 내려도 탭 줄이 화면 위에 붙어 있음(sticky)
     ⑧ 겹침(모니터·탭·막대바) 0px · JS 오류 0
   python3 verify_v777.py            로컬 393×852
   python3 verify_v777.py live       실서버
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
OUT = "/workspace/shots/dockbar-v777"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ARGS = sys.argv[1:]
LIVE = "live" in ARGS
TAG = "live" if LIVE else "local"
URL = "https://rekka24h.kr/rekka-24h/" if LIVE else "http://127.0.0.1:8976/index.html"

OK = []
NG = []


def chk(name, cond, note=""):
    (OK if cond else NG).append(name + ((" — " + str(note)) if note else ""))
    print(("  PASS  " if cond else "  FAIL  ") + name + ((" — " + str(note)) if note else ""), flush=True)


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    h = functools.partial(Q, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8976), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def launch(p, tries=8, wait=6):
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required",
                                           "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"], env=ENV)
        except Exception as e:
            last = e
            time.sleep(wait)
    raise last


JS_BOX = """(sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}; }"""


def main():
  try:
    return _main()
  except Exception as e:
    import traceback
    print("EXCEPTION:", str(e)[:300], flush=True)
    traceback.print_exc()
    print("== %s — 중단(PASS %d / FAIL %d)" % (TAG, len(OK), len(NG)), flush=True)
    return 2


def _main():
    srv = None
    if not LIVE:
        srv = serve()
    with sync_playwright() as pw:
        br = None; ctx = None
        for attempt in range(6):
            try:
                br = launch(pw)
                ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", timezone_id="Asia/Seoul",
                                     device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                                     permissions=["geolocation", "microphone", "camera"], has_touch=True, is_mobile=True)
                pg = ctx.new_page()
                break
            except Exception as e:
                print("  ..context retry %d: %s" % (attempt + 1, str(e)[:70]), flush=True)
                try:
                    if br: br.close()
                except Exception:
                    pass
                time.sleep(10)
        if ctx is None:
            raise RuntimeError("브라우저를 띄우지 못했습니다")
        errs = []
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text)
              if (m.type == "error" and "Failed to load resource" not in m.text and "AudioContext" not in m.text) else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(5200)
        # 앱 안내(권한)·돌발 배너는 검증 화면을 가리므로 닫는다
        pg.evaluate("""() => {
          const a = document.getElementById('rkp-later'); if (a) a.click();
          const x = document.querySelector('#rk-inc-banner .rkl-inc-x'); if (x) x.click();
          const y = document.getElementById('rk-inc-banner'); if (y) y.style.display='none';
        }""")
        pg.wait_for_timeout(1200)
        pg.evaluate("localStorage.removeItem('rk-dock-use-v777')")
        pg.evaluate("localStorage.removeItem('rk-dock-cat-v777')")
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(5200)
        pg.evaluate("""() => { const a = document.getElementById('rkp-later'); if (a) a.click();
          const y = document.getElementById('rk-inc-banner'); if (y) y.style.display='none'; }""")
        pg.wait_for_timeout(900)

        box = lambda s: pg.evaluate(JS_BOX, s)
        # ① 자리·구성
        dock = box("#rk-dock")
        live = box("#rkla-live")
        chk("① 막대바가 생겼다", dock is not None, dock)
        chk("① LIVE TV 모니터 바로 아래", bool(dock and live and dock["y"] >= live["y"] + live["h"] - 2),
            "monitor y=%s h=%s / dock y=%s" % (live and live["y"], live and live["h"], dock and dock["y"]))
        st = pg.evaluate("() => window.rkDock.state()")
        chk("① 고정 카테고리 탭 = 자주·전체 + 6대 맥락 세트", len(st["cats"]) == 7 and [c["t"] for c in st["cats"]] ==
            ["자주·전체", "관제·현장", "요금·서류", "방송·즐길거리", "소통·영상", "긴급·안심", "내 차·생활"], [c["t"] for c in st["cats"]])
        chk("① 63개 전체", st["all"] == 63, st["all"])
        chk("① 자주·전체 = 63개", st["n"] == 63, st["n"])
        items = pg.evaluate("() => document.querySelectorAll('#rk-dock-bar .rkdb-item').length")
        chk("① 막대바 칸 63개", items == 63, items)
        nums = {c["t"]: c["n"] for c in st["cats"]}
        print("     분야별 개수:", nums)
        cover = pg.evaluate("""() => { const seen = {}; const st = window.rkDock.state();
            const out = {}; st.cats.filter(c => c.k !== 'hot').forEach(c => { window.rkDock.open(c.k);
              document.querySelectorAll('#rk-dock-bar .rkdb-item').forEach(e => { seen[e.getAttribute('data-rkdb-app')] = 1; });
              out[c.k] = document.querySelectorAll('#rk-dock-bar .rkdb-item').length; });
            return {n: Object.keys(seen).length, per: out}; }""")
        chk("① 63개 모두 분야 탭 안에 들어감", cover["n"] == 63, cover)
        pg.evaluate("() => window.rkDock.open('hot')")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + "/%s-1-dock.png" % TAG)
        pg.screenshot(path=OUT + "/%s-1-dock-only.png" % TAG, clip={"x": 0, "y": max(0, (dock or {}).get("y", 0) - 6),
                                                                   "width": 393, "height": min(160, 852 - max(0, (dock or {}).get("y", 0) - 6))})

        # ② 탭 전환
        pg.click("#rk-dock [data-rkdb-cat='field']")
        pg.wait_for_timeout(400)
        n_go = pg.evaluate("() => document.querySelectorAll('#rk-dock-bar .rkdb-item').length")
        ids_go = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e=>e.getAttribute('data-rkdb-app'))")
        chk("② 관제·현장 탭 → 그 분야만", n_go == nums["관제·현장"] and n_go < 63, "%d개 %s" % (n_go, ids_go))
        chk("② 관제·현장 순서 = 전국미니맵→내주변관제→도로CCTV→만능카메라→위치→내비",
            ids_go[:6] == ["obs", "meet", "cctv", "cam", "now", "navi"], ids_go[:8])
        chk("② 위치·내비·CCTV가 나란히(위치 맥락)", ids_go[4:7] == ["now", "navi", "cctv"], ids_go[3:8])
        pg.screenshot(path=OUT + "/%s-2b-field.png" % TAG)
        chk("② 탭이 켜짐 표시", pg.evaluate("() => document.querySelector('#rk-dock [data-rkdb-cat=field]').classList.contains('on')"))
        pg.screenshot(path=OUT + "/%s-2-tab-go.png" % TAG)
        pg.click("#rk-dock [data-rkdb-cat='car']")
        pg.wait_for_timeout(300)
        n_life = pg.evaluate("() => document.querySelectorAll('#rk-dock-bar .rkdb-item').length")
        chk("② 내 차·생활 탭", n_life == nums["내 차·생활"] and n_life != n_go, n_life)
        ids_life = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e=>e.getAttribute('data-rkdb-app'))")
        chk("② 내 차·생활 순서 = 내차등록→내차정보→소모품·검사→주차→세차…",
            ids_life[:5] == ["carreg", "carinfo", "consum", "lf_inspect", "fuel"], ids_life[:6])
        for cat, head in (("doc", ["cam", "fee", "consent", "tax"]), ("fun", ["tv", "yt", "karaoke"]),
                          ("soc", ["shorts", "messenger", "grp", "lf_translate"]), ("safe", ["sos", "call", "tel1599"]),
                          ("car", ["carreg", "carinfo", "consum"])):
            pg.click("#rk-dock [data-rkdb-cat='%s']" % cat)
            pg.wait_for_timeout(250)
            ids = pg.evaluate("() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e=>e.getAttribute('data-rkdb-app'))")
            chk("② %s 탭 흐름 순서" % cat, ids[:len(head)] == head, ids[:6])
            if cat == "doc":
                dg = pg.evaluate("""() => { const g = document.querySelector('#rk-dock-bar .rkdb-setgroup');
                    return g ? {tag: g.querySelector('.rkdb-settag').innerText.trim(), ids: [].map.call(g.querySelectorAll('.rkdb-item'), e => e.getAttribute('data-rkdb-app'))} : null; }""")
                chk("② 서류·요금 세트(카메라→요금→동의서→세금계산서) 한 묶음", bool(dg and dg["ids"] == ["cam", "fee", "consent", "tax"]), dg)
                pg.screenshot(path=OUT + "/%s-2c-set-doc.png" % TAG)
        pg.click("#rk-dock [data-rkdb-cat='car']")
        pg.wait_for_timeout(200)

        # ③ 가로 쓸어 넘기기
        m = pg.evaluate("""() => { const b = document.querySelector('#rk-dock-bar');
          return {sw: b.scrollWidth, cw: b.clientWidth, ov: getComputedStyle(b).overflowX}; }""")
        chk("③ 가로 스크롤 가능", m["sw"] > m["cw"] + 40 and m["ov"] in ("auto", "scroll"),
            "scrollWidth %s > clientWidth %s (%s)" % (m["sw"], m["cw"], m["ov"]))
        pg.evaluate("() => { const b = document.querySelector('#rk-dock-bar'); b.scrollLeft = 240; }")
        pg.wait_for_timeout(350)
        sl = pg.evaluate("() => document.querySelector('#rk-dock-bar').scrollLeft")
        chk("③ 손가락으로 넘긴다(scrollLeft)", sl > 100, sl)
        pg.screenshot(path=OUT + "/%s-3-scroll.png" % TAG)
        # 손가락 스와이프(터치)도 한 번 — CDP 로 진짜 터치를 보낸다
        bb = box("#rk-dock-bar")
        try:
            cdp = ctx.new_cdp_session(pg)
            y0 = bb["y"] + bb["h"] / 2
            x0 = bb["x"] + bb["w"] - 30
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
            for i in range(1, 9):
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove",
                                                     "touchPoints": [{"x": x0 - i * 26, "y": y0}]})
                pg.wait_for_timeout(16)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            pg.wait_for_timeout(500)
            sl2 = pg.evaluate("() => document.querySelector('#rk-dock-bar').scrollLeft")
            chk("③ 손가락으로 쓸어 넘기기", abs(sl2 - sl) > 40, "before %s → after %s" % (sl, sl2))
        except Exception as e:
            chk("③ 손가락으로 쓸어 넘기기", False, str(e)[:70])

        # ④ 톡 → 모니터
        pg.click("#rk-dock [data-rkdb-cat='hot']")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { const b = document.querySelector('#rk-dock-bar'); b.scrollLeft = 0; }")
        pg.wait_for_timeout(200)
        pg.click("#rk-dock .rkdb-item[data-rkdb-app='cctv']")
        pg.wait_for_timeout(700)
        panes = pg.evaluate("() => [].map.call(document.querySelectorAll('#rkla-live .rkla-live-pane:not([hidden])'), e=>e.getAttribute('data-pane'))")
        chk("④ 톡 → 위 모니터에 그 메뉴", "cctv" in panes, panes)
        pbox = box("#rkla-live .rkla-live-pane[data-pane='cctv']")
        chk("④ 모니터 안에 카드가 실제로 보임", bool(pbox and pbox["h"] > 60 and pbox["w"] > 100), pbox)
        chk("④ 누른 칸이 켜짐 표시", pg.evaluate("() => document.querySelector('#rk-dock .rkdb-item[data-rkdb-app=cctv]').classList.contains('on')"))
        pg.screenshot(path=OUT + "/%s-4-pick.png" % TAG)


        # ── 손가락 터치 도우미: 칸을 화면 가운데로 옮겨 놓고 «진짜 터치»로 두 번 톡 ──
        cdp2 = ctx.new_cdp_session(pg)

        def touch_tap(x, y):
            cdp2.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            cdp2.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})

        def settle(tries=24):
            prev = None
            for _ in range(tries):
                cur = pg.evaluate("() => { const b = document.querySelector('#rk-dock-bar'); return b.innerHTML.length + '|' + Math.round(b.scrollLeft); }")
                if cur == prev:
                    return True
                prev = cur
                pg.wait_for_timeout(320)
            return False

        def item_spot(app):
            js = """(id) => {
              const e = document.querySelector('#rk-dock .rkdb-item[data-rkdb-app="' + id + '"]');
              if (!e) return null;
              const r = e.getBoundingClientRect();
              const x = r.x + r.width / 2, y = r.y + r.height / 2;
              const hit = document.elementFromPoint(x, y);
              const box = hit && hit.closest ? hit.closest('[data-rkdb-app]') : null;
              return {x: x, y: y, ok: !!(box && box.getAttribute('data-rkdb-app') === id),
                      inView: (x > 0 && x < 393 && y > 0 && y < 852)};
            }"""
            sp = None
            for _ in range(4):
                pg.evaluate("""(id) => { const e = document.querySelector('#rk-dock .rkdb-item[data-rkdb-app="' + id + '"]');
                    if (e) e.scrollIntoView({block:'nearest', inline:'center'}); }""", app)
                pg.wait_for_timeout(260)
                sp = pg.evaluate(js, app)
                if sp and sp["ok"]:
                    return sp
                settle()
            return sp

        def tap_item(app, times=1, gap=110):
            settle()
            sp = item_spot(app)
            if not sp or not sp["ok"]:
                return None
            for i in range(times):
                touch_tap(sp["x"], sp["y"])
                if i < times - 1:
                    pg.wait_for_timeout(gap)
            return sp

        # ⑤ 두 번 톡 → 가득 (진짜 손가락 터치로 빠르게 두 번)
        sp1 = tap_item("cctv", 2)
        chk("⑤ 손가락 터치가 칸에 닿음", bool(sp1 and sp1["ok"]), sp1)
        pg.wait_for_timeout(700)
        full = pg.evaluate("() => { const p = document.querySelector('#rkla-live .rkla-live-pane[data-pane=cctv]'); return p ? (p.classList.contains('is-full') ? 'full' : 'split') : 'none'; }")
        chk("⑤ 두 번 톡 → 모니터 가득", full == "full", full)
        fbox = box("#rkla-live .rkla-live-pane[data-pane='cctv']")
        sbox = box("#rkla-live-stage")
        chk("⑤ 가득이면 모니터를 채운다", bool(fbox and sbox and abs(fbox["h"] - sbox["h"]) < 6),
            "pane %s / stage %s" % (fbox, sbox))
        pg.screenshot(path=OUT + "/%s-5-full.png" % TAG)
        sp2 = tap_item("cctv", 2)
        pg.wait_for_timeout(700)
        back = pg.evaluate("() => { const p = document.querySelector('#rkla-live .rkla-live-pane[data-pane=cctv]'); return p && p.classList.contains('is-full') ? 'full' : 'split'; }")
        chk("⑤ 한 번 더 두 번 톡 → 2분할 복귀", back == "split", back)

        # ⑤-b 한 세트 연결 — 모니터 안 «세트 단추»로 바로 옆 단계로 넘어간다
        tap_item("now", 1)
        pg.wait_for_timeout(700)
        sr = pg.evaluate("""() => { const p = document.querySelector('#rkla-live [data-pane=now]');
          if (!p) return null; const row = p.querySelector('.rkdb-paneset');
          return row ? {n: row.querySelectorAll('button[data-rkdb-set]').length,
                        cur: (row.querySelector('button[data-rkdb-set].on') || {}).getAttribute ? row.querySelector('button[data-rkdb-set].on').getAttribute('data-rkdb-set') : '',
                        tr: !!row.querySelector('[data-rkdb-tr]'),
                        ids: [].map.call(row.querySelectorAll('button[data-rkdb-set]'), b => b.getAttribute('data-rkdb-set'))} : null; }""")
        chk("⑤-b 위치·이동 세트 단추가 모니터 안에", bool(sr and sr["n"] == 5 and sr["ids"] == ["now", "navi", "cctv", "reststop", "fuel"]), sr)
        chk("⑤-b 지금 화면(내 위치)이 켜짐", bool(sr and sr["cur"] == "now"), sr and sr["cur"])
        chk("⑤-b 세트 줄에 통역 단추", bool(sr and sr["tr"]), sr)
        pg.screenshot(path=OUT + "/%s-5b-set-loc.png" % TAG)
        pg.click("#rkla-live [data-pane=now] .rkdb-paneset [data-rkdb-set='navi']")
        pg.wait_for_timeout(900)
        st_nav = pg.evaluate("""() => { const panes = [].map.call(document.querySelectorAll('#rkla-live .rkla-live-pane:not([hidden])'), e => e.getAttribute('data-pane'));
          return {panes: panes, picked: window.rkDock.state().picked, n: document.querySelector('#rkla-live [data-pane=navi] .rkdb-paneset').querySelectorAll('button').length}; }""")
        chk("⑤-b 세트 단추 → 내비로 바로 넘어감", "navi" in st_nav["panes"] and st_nav["picked"] == "navi", st_nav)
        pg.screenshot(path=OUT + "/%s-5c-set-jump.png" % TAG)
        # 서류·요금 세트도 모니터 안에서 이어진다
        tap_item("fee", 1)
        pg.wait_for_timeout(700)
        sd = pg.evaluate("""() => { const p = document.querySelector('#rkla-live [data-pane=fee]');
          if (!p) return null; const row = p.querySelector('.rkdb-paneset');
          return row ? {n: row.querySelectorAll('button[data-rkdb-set]').length, ids: [].map.call(row.querySelectorAll('button[data-rkdb-set]'), b => b.getAttribute('data-rkdb-set'))} : null; }""")
        chk("⑤-b 서류·요금 세트 단추(4단계)", bool(sd and sd["ids"] == ["cam", "fee", "consent", "tax"]), sd)
        pg.screenshot(path=OUT + "/%s-5d-set-doc.png" % TAG)

        # ⑥ 자주 누른 순서 — 저장값을 비우고 «요금계산»만 3번 눌러 처음부터 확인
        pg.evaluate("() => localStorage.removeItem('rk-dock-use-v777')")
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(5200)
        pg.evaluate("""() => { const a = document.getElementById('rkp-later'); if (a) a.click();
          const y = document.getElementById('rk-inc-banner'); if (y) y.style.display='none'; }""")
        pg.wait_for_timeout(600)
        for _ in range(3):
            pg.click("#rk-dock .rkdb-item[data-rkdb-app='tax']")
            pg.wait_for_timeout(180)
        pg.click("#rk-dock .rkdb-item[data-rkdb-app='bill']")   # 잠금 메뉴도 순서에만 반영
        pg.wait_for_timeout(3600)
        st2 = pg.evaluate("() => window.rkDock.state()")
        chk("⑥ 방금 누른 메뉴가 «자주·전체» 맨 앞", st2["top"] in ("tax", "bill"), "top=%s / use=%s" % (st2["top"], json.dumps(st2["use"], ensure_ascii=False)[:120]))
        first = pg.evaluate("() => { const e = document.querySelector('#rk-dock-bar .rkdb-item'); return e && e.getAttribute('data-rkdb-app'); }")
        chk("⑥ 화면에서도 맨 앞", first in ("tax", "bill"), first)
        pg.screenshot(path=OUT + "/%s-6-freq.png" % TAG)
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(5000)
        pg.evaluate("""() => { const a = document.getElementById('rkp-later'); if (a) a.click();
          const y = document.getElementById('rk-inc-banner'); if (y) y.style.display='none'; }""")
        pg.wait_for_timeout(700)
        top2 = pg.evaluate("() => window.rkDock.state().top")
        chk("⑥ 새로 고침해도 기억", top2 in ("tax", "bill"), top2)

        # ⑦ 고정(스티키) — 실제 폰처럼 스크롤이 생기도록 아래에 임시 여백을 두고 확인
        stickyCss = pg.evaluate("() => { const t = document.querySelector('#rk-dock-tabbar'); const c = getComputedStyle(t); return c.position + '/' + c.top; }")
        pg.evaluate("""() => { const w = document.querySelector('#rkla .rkla-wrap');
            const sp = document.createElement('div'); sp.id = 'rk-spacer-test'; sp.style.height = '700px';
            w.appendChild(sp); document.getElementById('rkla').scrollTop = 420; }""")
        pg.wait_for_timeout(700)
        tb = box("#rk-dock-tabbar")
        chk("⑦ 스크롤하면 탭 줄이 화면 위에 붙는다(고정)", bool(tb and abs(tb["y"]) <= 2), "%s · %s" % (tb, stickyCss))
        pg.screenshot(path=OUT + "/%s-7-sticky.png" % TAG)
        pg.evaluate("""() => { const s = document.getElementById('rk-spacer-test'); if (s) s.remove();
            document.getElementById('rkla').scrollTop = 0; }""")
        pg.wait_for_timeout(400)

        # ⑧ 겹침 0
        ov = pg.evaluate("""() => {
          const b = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {t:r.top,b:r.bottom,l:r.left,r:r.right}; };
          const out = {};
          const dock = b('#rk-dock'), tabs = b('#rk-dock-tabs'), bar = b('#rk-dock-bar');
          const home = b('.rkla-home-wrap'), live = b('#rkla-live');
          out.dockVsLive = dock && live ? Math.round(live.b - dock.t) : null;
          out.dockVsHome = dock && home ? Math.round(dock.b - home.t) : null;
          out.tabsVsBar = tabs && bar ? Math.round(tabs.b - bar.t) : null;
          out.barClipped = (function(){ const e = document.querySelector('#rk-dock-bar'); return e ? Math.round(e.scrollHeight - e.clientHeight) : null; })();
          return out; }""")
        chk("⑧ 모니터·막대바 사이 겹침 없음", ov["dockVsLive"] is not None and ov["dockVsLive"] <= 0, ov)
        chk("⑧ 막대바아래·내 바탕 사이 겹침 없음", ov["dockVsHome"] is not None and ov["dockVsHome"] <= 0, ov)
        chk("⑧ 막대바가 잘리지 않음(세로)", ov["barClipped"] is not None and ov["barClipped"] <= 1, ov["barClipped"])
        chk("⑧ JS 오류 0", len(errs) == 0, errs[:6])

        # ⑧-b 5개국어 통역 — 탭 줄 오른쪽 끝 «통역» 단추 · 길게 누르면 언어 전환
        trb = box("#rk-dock-tr")
        chk("⑧-b 통역 단추가 탭 줄에 있다", bool(trb and trb["w"] > 28 and trb["h"] > 20), trb)
        lang0 = pg.evaluate("() => window.rkDock.state().lang")
        tbb = box("#rk-dock-tr")
        pg.mouse.move(tbb["x"] + tbb["w"] / 2, tbb["y"] + tbb["h"] / 2)
        pg.mouse.down()
        pg.wait_for_timeout(750)
        pg.mouse.up()
        pg.wait_for_timeout(500)
        lang1 = pg.evaluate("() => window.rkDock.state().lang")
        chk("⑧-b 길게 누르면 통역 언어가 바뀐다", lang0 != lang1, "%s → %s" % (lang0, lang1))
        lbl = pg.evaluate("() => (document.querySelector('#rk-dock-tr') || {}).innerText")
        chk("⑧-b 단추에 지금 언어가 보인다", bool(lbl and lbl.strip()), lbl)
        pg.screenshot(path=OUT + "/%s-8b-trans.png" % TAG)
        pg.click("#rk-dock-tr")
        pg.wait_for_timeout(1200)
        tro = pg.evaluate("""() => { const s = document.getElementById('tr-sheet');
            return {exists: !!s, open: !!(s && !s.hidden), fn: typeof window.openBfTranslate}; }""")
        chk("⑧-b 톡하면 통역 창이 열린다", bool(tro["open"]), tro)
        try:
            pg.evaluate("() => { if (typeof rkTrClose === 'function') rkTrClose(); }")
        except Exception:
            pass
        pg.wait_for_timeout(400)

        # ⑧-c 글쓰기 — 목소리가 안 될 때 타자로 찾기·레키에게
        pen = box("#rk-dock-pen")
        chk("⑧-c 글쓰기(연필) 단추가 탭 줄에 있다", bool(pen and pen["w"] > 20), pen)
        pg.click("#rk-dock-pen")
        pg.wait_for_timeout(500)
        fin = pg.evaluate("""() => { const r = document.getElementById('rk-dock-find'), q = document.getElementById('rk-dock-q');
            return {open: !!(r && !r.hidden), focused: !!(q && document.activeElement === q), ph: q ? q.placeholder : ''}; }""")
        chk("⑧-c 톡하면 타자 입력 줄이 열리고 커서가 들어간다", bool(fin["open"] and fin["focused"]), fin)
        pg.fill("#rk-dock-q", "요금")
        pg.wait_for_timeout(600)
        hit = pg.evaluate("""() => [].map.call(document.querySelectorAll('#rk-dock-bar .rkdb-item'), e => e.getAttribute('data-rkdb-app'))""")
        chk("⑧-c 글자로 메뉴를 찾는다(요금 → 요금계산 등)", bool(hit) and all(h in ("fee", "tax", "lf_contract", "bill") for h in hit), hit[:6])
        pg.screenshot(path=OUT + "/%s-8c-find.png" % TAG)
        pg.fill("#rk-dock-q", "cctv")
        pg.wait_for_timeout(500)
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(900)
        after = pg.evaluate("""() => ({panes: [].map.call(document.querySelectorAll('#rkla-live .rkla-live-pane:not([hidden])'), e => e.getAttribute('data-pane')),
            find: !document.getElementById('rk-dock-find').hidden, picked: window.rkDock.state().picked})""")
        chk("⑧-c 한 개만 걸리면 Enter 로 바로 위 모니터", "cctv" in after["panes"] and after["picked"] == "cctv", after)
        # 레키에게 보내기
        pg.click("#rk-dock-pen")
        pg.wait_for_timeout(400)
        pg.fill("#rk-dock-q", "견인 요금 얼마예요")
        pg.wait_for_timeout(300)
        pg.click("#rk-dock-ask")
        pg.wait_for_timeout(2600)
        ask = pg.evaluate("""() => { const v = document.getElementById('v-input'), vs = document.getElementById('rk-vs');
            return {room: !!(vs && !vs.hidden), val: v ? v.value : null,
                    bubbles: document.querySelectorAll('#rk-vs .bub, .vs-bub, .bubble').length}; }""")
        chk("⑧-c [레키에게] → 대화방이 열린다", bool(ask["room"]), ask)
        chk("⑧-c 쓴 글이 레키 입력창으로 들어간다", (ask["val"] or "") == "견인 요금 얼마예요" or ask["bubbles"] > 0,
            {"val": ask["val"], "bubbles": ask["bubbles"]})
        pg.screenshot(path=OUT + "/%s-8d-ask.png" % TAG)
        try:
            pg.evaluate("() => { if (typeof rkVsClose === 'function') rkVsClose(); else if (typeof window.rkGoFirstScreen === 'function') window.rkGoFirstScreen(); }")
        except Exception:
            pass
        pg.wait_for_timeout(600)

        # ⑨ 화면에 꽉 차게 — 짤림·넘침 0 (사장님 추가 확인 "화면은 전체 짤리지 않게 채우고")
        fit = pg.evaluate("""() => {
          const d = document.documentElement, r = document.getElementById('rkla');
          const dock = document.getElementById('rk-dock'), tabs = document.getElementById('rk-dock-tabbar');
          const bar = document.getElementById('rk-dock-bar'), stage = document.getElementById('rkla-live-stage');
          const b = e => { const x = e.getBoundingClientRect(); return {t:x.top,b:x.bottom,l:x.left,r:x.right,w:x.width,h:x.height}; };
          const out = {
            pageOverflowX: Math.round(d.scrollWidth - d.clientWidth),
            rklaOverflowX: Math.round(r.scrollWidth - r.clientWidth),
            dock: b(dock), tabs: b(tabs), bar: b(bar), stage: stage ? b(stage) : null,
            docW: d.clientWidth, docH: d.clientHeight,
            tabClip: Math.round(tabs.scrollHeight - tabs.clientHeight),
            barClip: Math.round(bar.scrollHeight - bar.clientHeight)
          };
          /* 칸이 막대바 밖으로 세로로 삐져나오는지 */
          let worst = 0;
          document.querySelectorAll('#rk-dock-bar .rkdb-item').forEach(function (e) {
            const x = e.getBoundingClientRect(); if (!x.height) return;
            worst = Math.max(worst, Math.round(x.bottom - b(bar).b), Math.round(b(bar).t - x.top));
          });
          out.itemOverflow = worst;
          /* 탭 이름이 잘리지 않는지(가로) */
          let cut = 0;
          document.querySelectorAll('#rk-dock-tabs .rkdb-tab').forEach(function (e) {
            if (e.scrollWidth > e.clientWidth + 1) cut++;
          });
          out.tabCut = cut;
          /* 모니터 안 화면이 모니터를 가로로 꽉 채우는지 */
          out.stageFill = stage ? Math.round(stage.clientWidth) : null;
          return out; }""")
        chk("⑨ 화면 가로 넘침 0 (좌우 짤림 없음)", fit["pageOverflowX"] <= 0 and fit["rklaOverflowX"] <= 0,
            "page %s / rkla %s" % (fit["pageOverflowX"], fit["rklaOverflowX"]))
        chk("⑨ 막대바가 화면 안에 (왼 10 · 오 383)", fit["dock"]["l"] >= 0 and fit["dock"]["r"] <= fit["docW"],
            "l=%s r=%s (화면 %s)" % (round(fit["dock"]["l"]), round(fit["dock"]["r"]), fit["docW"]))
        chk("⑨ 칸이 막대바 밖으로 삐져나오지 않음", fit["itemOverflow"] <= 0, fit["itemOverflow"])
        chk("⑨ 탭 줄·막대바 세로 잘림 0", fit["tabClip"] <= 1 and fit["barClip"] <= 1,
            "tabClip %s / barClip %s" % (fit["tabClip"], fit["barClip"]))
        chk("⑨ 탭 이름 잘림 0", fit["tabCut"] == 0, fit["tabCut"])
        chk("⑨ 모니터·탭·막대바가 첫 화면 안에", fit["tabs"]["t"] >= 0 and fit["bar"]["b"] <= fit["docH"],
            "tabs.t=%s bar.b=%s (화면높이 %s)" % (round(fit["tabs"]["t"]), round(fit["bar"]["b"]), fit["docH"]))
        chk("⑨ 모니터 화면이 가로를 꽉 채움", fit["stage"] is not None and abs(fit["stage"]["w"] - 363) <= 3,
            fit["stage"] and round(fit["stage"]["w"]))
        print("     fit:", json.dumps({k: v for k, v in fit.items() if k in ("pageOverflowX", "rklaOverflowX", "itemOverflow", "tabClip", "barClip", "tabCut")}, ensure_ascii=False))

        # 화면을 아래로 내려 «내 바탕»과 함께 한 장
        pg.evaluate("() => { const r = document.getElementById('rkla'); r.scrollTop = 120; }")
        pg.wait_for_timeout(500)
        pg.screenshot(path=OUT + "/%s-8-page.png" % TAG)

        br.close()
    if srv:
        srv.shutdown()
    print("\n== %s — PASS %d / FAIL %d" % (TAG, len(OK), len(NG)))
    if NG:
        for n in NG:
            print("   FAIL:", n)
    return 1 if NG else 0


if __name__ == "__main__":
    sys.exit(main())
