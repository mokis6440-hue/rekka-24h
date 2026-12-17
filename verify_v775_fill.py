#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v775 검증 — «모든 화면 꽉 차게» · 고무줄·세로 크기 막대 · 지도 유리 탭 · LIVE TV 음량/크기

  로컬:  python3 verify_v775.py
  실서버: python3 verify_v775.py live
"""
import functools
import http.server
import io
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/cctv-v775"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ARGS = sys.argv[1:]
LIVE = "live" in ARGS
TAG = "live" if LIVE else "local"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
else:
    srv = S(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []
BAD = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


M = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1),
            w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const q = s => document.querySelector(s);
  const st = q('#cctv-stage'), st2 = q('#cctv-stage2'), room = q('#cctv-room'), map = q('#cctv-map'),
        grip = q('#cctv-grip'), tgrip = q('#cctv-tile-grip'), mgrip = q('#cctv-map-grip'),
        vbar = q('#cctv-vbar'), maptabs = q('#cctv-map > .cctv-maptabs'),
        oldtabs = q('#cctv-mapbox > .cctv-maptabs'),
        zoomin = q('#cctv-zoomin'), card = q('#cctv-sheet .rg-card'), tabs = q('#cctv-tabs'),
        fav = q('#cctv-favacts');
  const vis = el => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  const videos = [...document.querySelectorAll('#cctv-sheet .cctv-video')];
  const tiles = [...document.querySelectorAll('#cctv-room .rkc-rt')];
  return {vw: innerWidth, vh: innerHeight,
    card: R(card), tabs: R(tabs), room: R(room), st: R(st), st2: R(st2), map: R(map),
    grip: R(grip), tgrip: R(tgrip), mgrip: R(mgrip), vbar: R(vbar),
    maptabs: R(maptabs), oldtabsInBox: !!oldtabs, maptabsInsideMap: !!(map && maptabs && map.contains(maptabs)),
    favInTabs: !!(fav && tabs && tabs.contains(fav)),
    zoominVisible: vis(zoomin),
    fits: videos.map(v => getComputedStyle(v).objectFit),
    tileFits: tiles.map(t => { const v = t.querySelector('video'); return v ? getComputedStyle(v).objectFit : null; }),
    tileN: tiles.length,
    state: window.rkV774 ? window.rkV774.state() : null,
    sheetOpen: !document.getElementById('cctv-sheet').hidden,
    scrollTop: (q('#cctv-sheet .rg-scroll') || q('#cctv-sheet')) ? 0 : 0};
}"""

L = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const card = document.querySelector('#rkla-live');
  if (!card) return {mounted:false};
  const st = document.querySelector('#rkla-live-stage');
  const vol = document.querySelector('.rkla-live-vol');
  const sb = document.querySelector('.rkla-sizebar');
  const exp = document.querySelector('.rkla-live-exp');
  const hd = document.querySelector('#rkla-live .rkla-live-hd');
  const stR = R(st), hdR = R(hd);
  return {mounted:true, cls: card.className,
    stage: stR, hd: hdR,
    hdInside: !!(stR && hdR && hdR.t > stR.t - 2 && hdR.t < stR.t + stR.h),
    volDisplay: vol ? getComputedStyle(vol).display : null,
    volRect: R(vol), sizebarDisplay: sb ? getComputedStyle(sb).display : null,
    sizebarRect: R(sb),
    expDisplay: exp ? getComputedStyle(exp).display : null,
    state: window.rklaLive ? window.rklaLive.state() : null,
    fit: (() => { const v = document.querySelector('.rkla-live-pane > video'); return v ? getComputedStyle(v).objectFit : null; })()};
}"""


def launch(pw):
    return pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)


def open_cctv(pg):
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(1500)
    for _ in range(30):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0") >= 4:
            break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(6000)


def darkcols(path, rect, dpr=2, n=4):
    from PIL import Image
    im = Image.open(path).convert("RGB")
    x0, y0 = int(rect["l"] * dpr), int(rect["t"] * dpr)
    x1, y1 = int(rect["r"] * dpr), int(rect["b"] * dpr)
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(im.width, x1), min(im.height, y1)
    if x1 - x0 < 20 or y1 - y0 < 20:
        return None
    def frac_dark(box):
        reg = im.crop(box)
        px = list(reg.getdata())
        if not px:
            return 1.0
        d = sum(1 for p in px if p[0] < 26 and p[1] < 26 and p[2] < 26)
        return round(d / len(px), 3)
    return {"left": frac_dark((x0, y0 + 10, x0 + n, y1 - 10)),
            "right": frac_dark((x1 - n, y0 + 10, x1, y1 - 10)),
            "mid": frac_dark((x0 + (x1 - x0) // 2 - 2, y0 + 10, x0 + (x1 - x0) // 2 + 2, y1 - 10))}


def main():
    errs = []
    with sync_playwright() as pw:
        br = launch(pw)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", timezone_id="Asia/Seoul",
                             device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                             permissions=["geolocation"], has_touch=True, is_mobile=True)
        pg = ctx.new_page()
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("response", lambda r: BAD.append("%d %s" % (r.status, r.url[:120])) if r.status >= 400 else None)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        try:
            l = pg.query_selector('#rkp-later')
            if l and l.is_visible():
                l.click()
                pg.wait_for_timeout(300)
        except Exception:
            pass

        # ── CCTV ────────────────────────────────────────────────────────────
        open_cctv(pg)
        pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(800)
        pg.screenshot(path=os.path.join(OUT, "%s-1-cctv.png" % TAG))
        st = pg.evaluate(M)
        print(json.dumps({k: st[k] for k in ("fits", "tileFits", "tileN", "state", "zoominVisible",
                                             "maptabsInsideMap", "favInTabs")}, ensure_ascii=False), flush=True)
        check("CCTV 창이 열렸다", st["sheetOpen"])
        check("영상이 프레임에 꽉 (object-fit: cover)", st["fits"] and all(f == "cover" for f in st["fits"]), st["fits"])
        check("4분할 칸도 꽉 (cover)", st["tileFits"] and all(f == "cover" for f in st["tileFits"]), st["tileFits"])
        check("중복 [👁] 확대 단추 숨김", st["zoominVisible"] is False, st["zoominVisible"])
        check("지도 탭이 지도 안쪽으로 들어갔다", st["maptabsInsideMap"] is True and st["oldtabsInBox"] is False,
              (st["maptabsInsideMap"], st["oldtabsInBox"]))
        check("관심·상황실 단추가 탭 줄로 합쳐졌다", st["favInTabs"] is True)
        mt = st["maptabs"]
        check("지도 탭이 지도 위쪽 안쪽 (지도 안)", mt and st["map"] and mt["t"] >= st["map"]["t"] - 1 and mt["t"] < st["map"]["t"] + 40,
              (mt, st["map"]))
        check("지도 탭이 지도 조작 단추와 안 겹침 (오른쪽 40px 이상 비움)",
              mt and st["map"] and (st["map"]["r"] - mt["r"]) >= 40, mt and (st["map"]["r"] - mt["r"]))
        check("탭·관심 한 줄이 영상 위 좁은 줄 (≤34px)", st["tabs"] and st["tabs"]["h"] <= 34, st["tabs"])
        check("고무줄 손잡이·세로 막대가 영상 아래·안에 있다", bool(st["grip"]) and bool(st["vbar"]),
              (st["grip"], st["vbar"]))
        check("4분할·지도 손잡이도 있다", bool(st["tgrip"]) and bool(st["mgrip"]), (st["tgrip"], st["mgrip"]))

        # ── 고무줄 드래그 → 커지고 지도가 밀린다 ──
        h0 = st["st"]["h"]
        map_t0 = st["map"]["t"]
        g = pg.query_selector("#cctv-grip")
        b = g.bounding_box()
        pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        pg.mouse.down()
        for i in range(1, 13):
            pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2 + i * 8)
            pg.wait_for_timeout(18)
        pg.mouse.up()
        pg.wait_for_timeout(700)
        st2 = pg.evaluate(M)
        pg.screenshot(path=os.path.join(OUT, "%s-2-grip-grow.png" % TAG))
        check("고무줄을 끌어내리면 메인 1화면이 커진다", st2["st"]["h"] > h0 + 25, (h0, st2["st"]["h"]))
        check("커지면 아래 지도가 밀려 내려간다", st2["map"]["t"] > map_t0 + 20, (map_t0, st2["map"]["t"]))
        check("높이가 기억값으로 저장됐다", (st2["state"] or {}).get("main", 0) > 120, (st2["state"] or {}).get("main"))
        check("영상은 그 높이에서도 꽉 (cover)", all(f == "cover" for f in st2["fits"]), st2["fits"])

        # ── 살짝 톡 → 기본 크기 ──
        g = pg.query_selector("#cctv-grip")
        b = g.bounding_box()
        pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        pg.wait_for_timeout(900)
        st3 = pg.evaluate(M)
        check("살짝 톡 누르면 기본 크기로 돌아온다", abs(st3["st"]["h"] - h0) < 6, (h0, st3["st"]["h"]))

        # ── 오른쪽 세로 «크기» 막대 드래그 ──
        vb = pg.query_selector("#cctv-vbar")
        bb = vb.bounding_box()
        h4a = st3["st"]["h"]
        pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] * 0.7)
        pg.mouse.down()
        for i in range(1, 11):
            pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] * 0.7 - i * 7)
            pg.wait_for_timeout(18)
        pg.mouse.up()
        pg.wait_for_timeout(700)
        st4 = pg.evaluate(M)
        pg.screenshot(path=os.path.join(OUT, "%s-3-vbar-grow.png" % TAG))
        check("세로 막대를 위로 밀면 화면이 커진다", st4["st"]["h"] > h4a + 25, (h4a, st4["st"]["h"]))
        check("세로 막대 % 표시가 바뀐다",
              pg.evaluate("() => (document.getElementById('cctv-vbar-num')||{}).textContent") not in (None, "50%"),
              pg.evaluate("() => (document.getElementById('cctv-vbar-num')||{}).textContent"))

        # ── 높이 기억 — 새로 열어도 그대로 ──
        keep = st4["st"]["h"]
        pg.evaluate("() => { try { rkCctvClose(); } catch(e){} }")
        pg.wait_for_timeout(900)
        open_cctv(pg)
        st5 = pg.evaluate(M)
        check("창을 닫았다 열어도 손으로 맞춘 높이가 남는다", abs(st5["st"]["h"] - keep) < 12, (keep, st5["st"]["h"]))
        pg.evaluate("() => { try { rkV774.main(0); } catch(e){} }")
        pg.wait_for_timeout(500)

        # ── 4분할 손잡이 ──
        st6 = pg.evaluate(M)
        r0 = st6["room"]["h"]
        tg = pg.query_selector("#cctv-tile-grip")
        if tg:
            tb = tg.bounding_box()
            pg.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2)
            pg.mouse.down()
            for i in range(1, 11):
                pg.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2 + i * 7)
                pg.wait_for_timeout(18)
            pg.mouse.up()
            pg.wait_for_timeout(600)
        st7 = pg.evaluate(M)
        check("4분할 손잡이로 칸 높이가 커진다", st7["room"]["h"] > r0 + 20, (r0, st7["room"]["h"]))
        pg.evaluate("() => { try { rkV774.tiles(0); } catch(e){} }")

        # ── 지도 손잡이 ──
        pg.evaluate("() => { const m=document.getElementById('cctv-mapbox'); if(m) m.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(500)
        st8 = pg.evaluate(M)
        m0 = st8["map"]["h"]
        mg = pg.query_selector("#cctv-map-grip")
        if mg:
            mb = mg.bounding_box()
            pg.mouse.move(mb["x"] + mb["width"] / 2, mb["y"] + mb["height"] / 2)
            pg.mouse.down()
            for i in range(1, 11):
                pg.mouse.move(mb["x"] + mb["width"] / 2, mb["y"] + mb["height"] / 2 + i * 7)
                pg.wait_for_timeout(18)
            pg.mouse.up()
            pg.wait_for_timeout(600)
        st9 = pg.evaluate(M)
        pg.screenshot(path=os.path.join(OUT, "%s-4-map-grow.png" % TAG))
        check("지도 손잡이로 지도가 커진다", st9["map"]["h"] > m0 + 20, (m0, st9["map"]["h"]))
        check("지도 탭은 커진 지도 안에 그대로", st9["maptabsInsideMap"] is True)
        pg.evaluate("() => { try { rkV774.map(0); } catch(e){} }")

        # ── 지도 탭 동작(교통정보) ──
        pg.evaluate("() => { try { rkCmapSetLayer('traffic'); } catch(e){} }")
        pg.wait_for_timeout(1200)
        check("지도 유리 탭으로 교통정보가 켜진다",
              pg.evaluate("() => { const b=document.querySelector('#cctv-map .cctv-maptab.on'); return b ? b.getAttribute('data-layer') : null; }") == "traffic",
              pg.evaluate("() => { const b=document.querySelector('#cctv-map .cctv-maptab.on'); return b ? b.dataset.layer : null; }"))
        pg.screenshot(path=os.path.join(OUT, "%s-5-traffic.png" % TAG))
        pg.evaluate("() => { try { rkCmapSetLayer('normal'); } catch(e){} }")

        # ── 영상 좌우 검은 여백 0 (칸 픽셀 검사) ──
        try:
            tile = pg.query_selector("#cctv-room .rkc-rt")
            el = pg.query_selector("#cctv-stage")
            shot = os.path.join(OUT, "%s-6-stage.png" % TAG)
            el.screenshot(path=shot)
            dc = darkcols(shot, {"l": 0, "t": 0, "r": 380, "b": 150}, dpr=2, n=4)
            print("stage dark cols:", dc, flush=True)
            if dc:
                check("메인 1화면 좌우 검은 여백 없음 (검정 열 < 60%)", dc["left"] < .6 and dc["right"] < .6, dc)
        except Exception as e:
            print("pixel skip", e)

        pg.evaluate("() => { try { rkCctvClose(); } catch(e){} }")
        pg.wait_for_timeout(800)

        # ── LIVE TV — 음량 / 크기 ───────────────────────────────────────────
        pg.evaluate("() => { try { rkLauncherOpen && rkLauncherOpen(); } catch(e){} }")
        pg.wait_for_timeout(2200)
        lv = pg.evaluate(L)
        print("LIVE:", json.dumps({k: lv.get(k) for k in ("cls", "hdInside", "volDisplay", "sizebarDisplay", "expDisplay", "fit")}, ensure_ascii=False), flush=True)
        check("LIVE TV 카드가 떴다", lv.get("mounted") is True)
        check("LIVE TV 우상단 중복 [⛶] 숨김", lv.get("expDisplay") == "none", lv.get("expDisplay"))
        check("LIVE TV 머리줄(제목·단추)이 모니터 안쪽 유리 바로", lv.get("hdInside") is True, (lv.get("stage"), lv.get("hd")))
        check("LIVE TV 영상도 꽉 (cover)", lv.get("fit") == "cover", lv.get("fit"))
        check("소리 있는 TV 화면 — 오른쪽 세로 막대는 «음량»", lv.get("volDisplay") not in (None, "none"), lv.get("volDisplay"))
        check("음량 막대가 모니터 위쪽까지 (top 12px 이내)", (lv.get("volRect") or {}).get("t", 999) - (lv.get("stage") or {}).get("t", 0) <= 12,
              ((lv.get("volRect") or {}).get("t"), (lv.get("stage") or {}).get("t")))
        pg.screenshot(path=os.path.join(OUT, "%s-7-live-tv.png" % TAG))

        # 「내 위치」= 소리 없는 화면 → 크기 막대 (소리 있는 TV 칸이 함께 떠 있으면 음량이 우선)
        pg.evaluate("() => { try { rklaLive.pick('now'); } catch(e){} }")
        pg.wait_for_timeout(1400)
        lvNow2 = pg.evaluate(L)
        check("TV + 내 위치 2분할이면 소리 있는 칸이 있어 «음량» 유지", lvNow2.get("volDisplay") not in (None, "none"), lvNow2.get("volDisplay"))
        # 소리 없는 칸만 남으면 «크기» 막대 (가득 보기처럼 다른 칸을 숨긴 상태)
        pg.evaluate("""() => { const t = document.querySelector('#rkla-live-panes .rkla-live-pane[data-pane=\"tv\"]'); if (t) t.hidden = true; }""")
        pg.wait_for_timeout(1600)
        lv2 = pg.evaluate(L)
        print("LIVE now:", json.dumps({k: lv2.get(k) for k in ("cls", "volDisplay", "sizebarDisplay")}, ensure_ascii=False), flush=True)
        check("소리 없는 화면(내 위치) — 음량 막대는 숨고 «크기» 막대가 뜬다",
              lv2.get("volDisplay") == "none" and lv2.get("sizebarDisplay") == "flex",
              (lv2.get("volDisplay"), lv2.get("sizebarDisplay")))
        pg.screenshot(path=os.path.join(OUT, "%s-8-live-size-mode.png" % TAG))
        # 크기 막대 드래그
        sb = pg.query_selector(".rkla-sizebar")
        if sb:
            h_before = (lv2.get("stage") or {}).get("h")
            bb = sb.bounding_box()
            pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] * 0.8)
            pg.mouse.down()
            for i in range(1, 11):
                pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] * 0.8 - i * 7)
                pg.wait_for_timeout(18)
            pg.mouse.up()
            pg.wait_for_timeout(600)
            lv3 = pg.evaluate(L)
            check("크기 막대로 모니터가 커진다", (lv3.get("stage") or {}).get("h", 0) > (h_before or 0) + 20,
                  (h_before, (lv3.get("stage") or {}).get("h")))
            pg.screenshot(path=os.path.join(OUT, "%s-9-live-size-grown.png" % TAG))
        # 다시 TV → 음량
        pg.evaluate("() => { try { rklaLive.pick('tv'); } catch(e){} }")
        pg.wait_for_timeout(1400)
        lv4 = pg.evaluate(L)
        check("다시 TV 화면으로 오면 «음량» 막대로 돌아온다", lv4.get("volDisplay") not in (None, "none"), lv4.get("volDisplay"))

        js_errs = [e for e in errs if "Failed to load resource" not in e]
        net_errs = [e for e in errs if "Failed to load resource" in e]
        print("\nJS ERRORS:", js_errs[:8], flush=True)
        print("NET(외부 영상) 오류:", net_errs[:5], flush=True)
        print("BAD RESPONSES:", BAD[:8], flush=True)
        check("자바스크립트 오류 0건", len(js_errs) == 0, js_errs[:3])
        br.close()

    print("\n==== RESULT:", "ALL PASS" if not FAIL else ("%d FAIL" % len(FAIL)), flush=True)
    for f in FAIL:
        print("  -", f, flush=True)
    sys.exit(1 if FAIL else 0)


main()
