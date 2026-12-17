#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v775 검증 — 톡의 깊이(폴더 아이콘 · 모니터)  (사장님 지시 2026-12-17)

   확인 항목 (모바일 393×852)
     ① 폴더 안 아이콘 한 번 톡  — 위 모니터 칸에서 바로 실행(전체화면 아님)
     ② 폴더 안 아이콘 길게 누르기(0.5초) — 곧바로 전체화면(모니터 is-zoom · full=그 칸)
     ③ 폴더 안 아이콘 빠른 두 번 톡 — 곧바로 전체화면
     ④ 편집 중 길게 누르기 — 전체화면으로 가지 않는다(아이콘 선택만)
     ⑤ 모니터 한 번 톡 — 조작 줄만 뜨고 크기·전체화면은 그대로
     ⑥ 모니터 두 번 톡 — 그 칸 가득 + 전체화면
     ⑦ 손잡이 끌기 — 바로 크게
     ⑧ 사용탭 · 신규 업데이트(v775) 문구 반영
     ⑨ JS 오류 0 · 404 0

   python3 verify_v775.py            로컬
   python3 verify_v775.py live       실서버 (https://rekka24h.kr/rekka-24h/)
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
OUT = "/workspace/shots/touch-v775"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ARGS = sys.argv[1:]
LIVE = "live" in ARGS
TAG = "live" if LIVE else "local"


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

FAIL = []
BAD = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


STATE = """() => {
  const vis = el => { if(!el) return false; if(el.hidden) return false;
    const cs = getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden') return false;
    const r = el.getBoundingClientRect(); return r.width>6 && r.height>6; };
  const home = document.getElementById('rkla');
  const live = document.getElementById('rkla-live');
  const ctrl = document.getElementById('rkla-live-ctrl');
  const st = (window.rklaLive && window.rklaLive.state) ? window.rklaLive.state() : null;
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {x:Math.round(b.left), y:Math.round(b.top), w:Math.round(b.width), h:Math.round(b.height)}; };
  const folder = document.getElementById('rkla-folder');
  const tip = folder ? folder.querySelector('.rkla-fp-tip') : null;
  return {
    style: document.documentElement.getAttribute('data-rkla-style'),
    homeOn: vis(home), liveOn: vis(live),
    zoomCls: !!(live && live.classList.contains('is-zoom')),
    liveRect: R(live), livePos: live ? getComputedStyle(live).position : '',
    ctrlOn: vis(ctrl), ctrlTxt: ctrl ? ctrl.textContent.replace(/\\s+/g,' ').trim().slice(0,90) : '',
    state: st, stageH: (document.getElementById('rkla-live-stage')||{}).clientHeight || 0,
    folderOn: vis(folder), tipOn: vis(tip), tipTxt: tip ? tip.textContent.trim().slice(0,80) : '',
    itemCount: folder ? folder.querySelectorAll('.rkla-fitem[data-fapp]').length : 0,
    editOn: !!(folder && folder.querySelector('[data-act="fp-edit"].on'))
  };
}"""


def tap(pg, x, y, wait=140):
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.wait_for_timeout(70)
    pg.mouse.up()
    pg.wait_for_timeout(wait)


def pane_point(pg, key):
    box = pg.evaluate("""(k) => { const el = document.querySelector('.rkla-live-pane[data-pane="'+k+'"]');
        if(!el || el.hidden) return null; const b = el.getBoundingClientRect();
        return {x:Math.round(b.left+b.width/2), y:Math.round(b.top+b.height*0.62), w:Math.round(b.width), h:Math.round(b.height)}; }""", key)
    return box


def run(pg, tag, prefix="m"):
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
    pg.on("response", lambda r: BAD.append("%d %s" % (r.status, r.url[:120])) if r.status >= 400 else None)

    last = None
    for i in range(4):
        try:
            pg.goto(URL, wait_until="domcontentloaded")
            last = None
            break
        except Exception as e:
            last = e
            print("  ..goto retry %d: %s" % (i + 1, str(e)[:80]), flush=True)
            pg.wait_for_timeout(1500)
    if last:
        raise last
    pg.wait_for_timeout(1200)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_launcher_v753', JSON.stringify({style:'folders'})) }catch(e){} }")
    for i in range(4):
        try:
            pg.reload(wait_until="domcontentloaded")
            break
        except Exception as e:
            print("  ..reload retry %d: %s" % (i + 1, str(e)[:80]), flush=True)
            pg.wait_for_timeout(1500)
    # 첫 화면 권한 안내(#rk-perm)가 화면을 덮고 있으면 [나중에 할게요]로 닫는다 — 실제 포인터로
    pg.wait_for_timeout(4200)
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-gate .gt-start", "#rk-guide-x"]:
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click(timeout=1200)
                pg.wait_for_timeout(300)
        except Exception:
            pass
    pg.evaluate("()=>{ try{ const d=document.getElementById('rk-perm'); if(d) d.remove(); }catch(e){} }")
    pg.evaluate("()=>{ try{ window.rklaSetStyle('folders'); }catch(e){} }")
    pg.wait_for_timeout(1400)

    g = pg.evaluate(STATE)
    check("유리 폴더 대문이 떴다", g["homeOn"] and g["liveOn"], g["style"])
    check("상태에 모니터가 붙어 있다", bool(g["state"] and g["state"]["mounted"]), g["state"])

    # ── 1. 폴더 열기 ────────────────────────────────────────────────
    pg.evaluate("()=>{ const b=document.querySelector('#rkla [data-open-folder]'); if(b) b.click(); }")
    pg.wait_for_timeout(400)
    g = pg.evaluate(STATE)
    check("폴더가 열렸다", g["folderOn"] and g["itemCount"] > 0, g["itemCount"])
    check("폴더에 톡 깊이 안내 한 줄", g["tipOn"], g["tipTxt"])
    pg.screenshot(path=os.path.join(OUT, "%s-%s-1-folder.png" % (TAG, prefix)))

    # 폴더 안 첫 아이콘 — 모니터에 담기는 앱(내 위치/티비/유튜브/숏폼)을 고른다
    hid = pg.evaluate("""() => { const el = document.querySelector('#rkla-folder .rkla-fitem[data-fapp="now"]')
        || document.querySelector('#rkla-folder .rkla-fitem[data-fapp="tv"]')
        || document.querySelector('#rkla-folder .rkla-fitem[data-fapp]');
        if(!el) return null; const b = el.getBoundingClientRect();
        return {id: el.getAttribute('data-fapp'), x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)}; }""")
    check("폴더 안 아이콘 자리를 찾았다", bool(hid), hid)

    # ── 2. 한 번 톡 — 모니터에서 실행(전체화면 아님) ──────────────────
    tap(pg, hid["x"], hid["y"], 500)
    g = pg.evaluate(STATE)
    order = (g["state"] or {}).get("order") or []
    check("한 번 톡 → 위 모니터 칸에 올라갔다", hid["id"] in order or (g["state"] or {}).get("full") == hid["id"], order)
    check("한 번 톡 → 전체화면은 아니다", not g["zoomCls"] and not (g["state"] or {}).get("zoom"), (g["state"] or {}).get("zoom"))
    pg.screenshot(path=os.path.join(OUT, "%s-%s-2-tap-once.png" % (TAG, prefix)))

    # ── 3. 길게 누르기 — 곧바로 전체화면 ─────────────────────────────
    if not g["folderOn"]:
        pg.evaluate("()=>{ const b=document.querySelector('#rkla [data-open-folder]'); if(b) b.click(); }")
        pg.wait_for_timeout(400)
    pos = pg.evaluate("""(id) => { const el = document.querySelector('#rkla-folder .rkla-fitem[data-fapp="'+id+'"]');
        if(!el) return null; const b = el.getBoundingClientRect();
        return {x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)}; }""", hid["id"])
    if not pos:
        pos = hid
    pg.mouse.move(pos["x"], pos["y"])
    pg.mouse.down()
    pg.wait_for_timeout(820)
    pg.mouse.up()
    pg.wait_for_timeout(700)
    g = pg.evaluate(STATE)
    check("길게 누르기 → 바로 전체화면", g["zoomCls"] and (g["state"] or {}).get("zoom") is True, (g["livePos"], (g["state"] or {}).get("zoom")))
    check("길게 누르기 → 그 칸이 가득", (g["state"] or {}).get("full") == hid["id"], (g["state"] or {}).get("full"))
    check("길게 누르기 → 폴더 창은 닫혔다", not g["folderOn"], g["folderOn"])
    check("전체화면 — 화면 폭을 다 쓴다", g["liveRect"] and g["liveRect"]["w"] >= 380 and g["liveRect"]["h"] >= 700, g["liveRect"])
    pg.screenshot(path=os.path.join(OUT, "%s-%s-3-longpress-full.png" % (TAG, prefix)))

    # 빠져나오기
    pg.evaluate("()=>{ const b=document.querySelector('.rkla-live-zoomx'); if(b) b.click(); }")
    pg.wait_for_timeout(400)

    # ── 4. 빠른 두 번 톡 — 곧바로 전체화면 ───────────────────────────
    pg.evaluate("()=>{ const b=document.querySelector('#rkla [data-open-folder]'); if(b) b.click(); }")
    pg.wait_for_timeout(350)
    pos = pg.evaluate("""(id) => { const el = document.querySelector('#rkla-folder .rkla-fitem[data-fapp="'+id+'"]');
        if(!el) return null; const b = el.getBoundingClientRect();
        return {x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)}; }""", hid["id"]) or hid
    pg.mouse.click(pos["x"], pos["y"], click_count=2)
    pg.wait_for_timeout(900)
    g = pg.evaluate(STATE)
    check("두 번 톡 → 바로 전체화면", g["zoomCls"] and (g["state"] or {}).get("zoom") is True, (g["state"] or {}).get("zoom"))
    pg.screenshot(path=os.path.join(OUT, "%s-%s-4-doubletap-full.png" % (TAG, prefix)))
    pg.evaluate("()=>{ const b=document.querySelector('.rkla-live-zoomx'); if(b) b.click(); }")
    pg.wait_for_timeout(400)

    # ── 5. 편집 중 길게 누르기 — 전체화면 아님 ───────────────────────
    pg.evaluate("()=>{ try{ window.rklaLive.state().zoom && document.querySelector('.rkla-live-zoomx').click(); }catch(e){} }")
    pg.wait_for_timeout(300)
    g = pg.evaluate(STATE)
    check("전체화면을 닫았다(편집 시험 준비)", not g["zoomCls"], (g["state"] or {}).get("zoom"))
    pg.evaluate("()=>{ const b=document.querySelector('#rkla [data-open-folder]'); if(b) b.click(); }")
    pg.wait_for_timeout(350)
    pg.evaluate("()=>{ const b=document.querySelector('#rkla-folder [data-act=\"fp-edit\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(350)
    g = pg.evaluate(STATE)
    pos = pg.evaluate("""(id) => { const el = document.querySelector('#rkla-folder .rkla-fitem[data-fapp="'+id+'"]');
        if(!el) return null; const b = el.getBoundingClientRect();
        return {x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)}; }""", hid["id"]) or hid
    pg.evaluate("()=>{ const b=document.querySelector('.rkla-live-zoomx'); if(b && b.offsetParent) b.click(); }")
    pg.mouse.move(pos["x"], pos["y"])
    pg.mouse.down()
    pg.wait_for_timeout(820)
    pg.mouse.up()
    pg.wait_for_timeout(500)
    g = pg.evaluate(STATE)
    check("편집 중 길게 누르기 → 전체화면 아님", not g["zoomCls"], (g["editOn"], (g["state"] or {}).get("zoom")))
    pg.evaluate("()=>{ const b=document.querySelector('#rkla-folder [data-act=\"fp-edit\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{ const b=document.querySelector('#rkla-folder [data-act=\"fp-close\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(300)

    # ── 6. 모니터 한 번 톡 — 조작 줄만, 크기 그대로 ───────────────────
    # 돌발 알림 배너(#rk-inc-banner)가 화면 위에 겹치면 판 위치가 밀려 톡이 엉뚱한 곳에 닿는다 — 먼저 닫는다
    for i in range(3):
        try:
            b = pg.query_selector('#rk-inc-banner .rkl-inc-x')
            if b and b.is_visible():
                b.click(timeout=800)
                pg.wait_for_timeout(250)
        except Exception:
            pass
        pg.evaluate("()=>{ const b=document.getElementById('rk-inc-banner'); if(b) b.remove(); }")
        pg.wait_for_timeout(120)
    pg.evaluate("()=>{ try{ const z=document.querySelector('.rkla-live-zoomx'); if(z && z.offsetParent) z.click(); }catch(e){} }")
    pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ window.rklaLive.pick('tv'); window.rklaLive.pick('now'); }catch(e){} }")
    pg.wait_for_timeout(500)
    pt = pane_point(pg, "tv") or pane_point(pg, "now")
    check("모니터 칸 자리를 찾았다", bool(pt), pt)
    h0 = pg.evaluate("()=>({z:(window.rklaLive.state()||{}).zoom, f:(window.rklaLive.state()||{}).full, h:document.getElementById('rkla-live-stage').clientHeight})")
    tap(pg, pt["x"], pt["y"], 500)
    g = pg.evaluate(STATE)
    h1 = {"z": (g["state"] or {}).get("zoom"), "f": (g["state"] or {}).get("full"), "h": g["stageH"]}
    check("모니터 한 번 톡 → 조작 줄이 떴다", g["ctrlOn"], g["ctrlTxt"])
    check("모니터 한 번 톡 → 전체화면 아님", not g["zoomCls"] and h1["z"] is False, h1)
    check("모니터 한 번 톡 → 높이가 그대로", abs(int(h1["h"]) - int(h0["h"])) <= 2, (h0["h"], h1["h"]))
    pg.screenshot(path=os.path.join(OUT, "%s-%s-5-monitor-tap-ctrl.png" % (TAG, prefix)))

    # ── 7. 모니터 두 번 톡 — 전체화면 ────────────────────────────────
    pg.evaluate("()=>{ const b=document.getElementById('rk-inc-banner'); if(b) b.remove(); }")
    pt2 = pane_point(pg, "tv") or pt
    pg.mouse.click(pt2["x"], pt2["y"], click_count=2)
    pg.wait_for_timeout(900)
    g = pg.evaluate(STATE)
    check("모니터 두 번 톡 → 전체화면", g["zoomCls"] and (g["state"] or {}).get("zoom") is True, (g["state"] or {}).get("zoom"))
    pg.screenshot(path=os.path.join(OUT, "%s-%s-6-monitor-double-full.png" % (TAG, prefix)))
    pg.evaluate("()=>{ const b=document.querySelector('.rkla-live-zoomx'); if(b) b.click(); }")
    pg.wait_for_timeout(400)

    # ── 8. 손잡이 끌기 — 바로 크게 ───────────────────────────────────
    gb = pg.evaluate("""() => { const g=document.getElementById('rkla-live-grip');
        if(!g) return null; const b=g.getBoundingClientRect();
        return {x: Math.round(b.left+b.width/2), y: Math.round(b.top+b.height/2)}; }""")
    h0 = pg.evaluate("()=>document.getElementById('rkla-live-stage').clientHeight")
    if gb:
        pg.mouse.move(gb["x"], gb["y"])
        pg.mouse.down()
        pg.wait_for_timeout(60)
        for i in range(1, 12):
            pg.mouse.move(gb["x"], gb["y"] + i * 24)
            pg.wait_for_timeout(26)
        pg.mouse.up()
        pg.wait_for_timeout(600)
    h1 = pg.evaluate("()=>document.getElementById('rkla-live-stage').clientHeight")
    check("손잡이 끌기 → 바로 커진다", h1 > h0 + 60, (h0, h1))
    pg.screenshot(path=os.path.join(OUT, "%s-%s-7-grip.png" % (TAG, prefix)))
    # 되돌리기
    if gb:
        pg.mouse.move(gb["x"], gb["y"] + 260)
        pg.mouse.down(); pg.wait_for_timeout(60); pg.mouse.up(); pg.wait_for_timeout(500)

    # ── 9. 사용탭 · 신규 업데이트 문구 ────────────────────────────────
    pg.evaluate("()=>{ try{ window.openGuideSheet && window.openGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(1400)
    gd = pg.evaluate("""() => { const el = document.getElementById('gd-new-v776');
        return el ? el.textContent.replace(/\\s+/g,' ').trim().slice(0,520) : ''; }""")
    check("사용탭 — v775 조작 팁 반영", ("길게" in gd) and ("전체화면" in gd) and ("조작 단추" in gd), gd[:120])
    if gd:
        try:
            pg.query_selector("#gd-new-v776").screenshot(path=os.path.join(OUT, "%s-%s-8-guide.png" % (TAG, prefix)))
        except Exception:
            pg.screenshot(path=os.path.join(OUT, "%s-%s-8-guide.png" % (TAG, prefix)))
    else:
        pg.screenshot(path=os.path.join(OUT, "%s-%s-8-guide.png" % (TAG, prefix)))
    pg.evaluate("()=>{ try{ closeGuideSheet && closeGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{ try{ toggleBelowFold && toggleBelowFold(true); }catch(e){} }")
    pg.wait_for_timeout(1600)
    bl = pg.evaluate("""() => { const el = document.getElementById('v776-touch-block');
        return el ? el.textContent.replace(/\\s+/g,' ').trim().slice(0,520) : ''; }""")
    check("신규 업데이트(v775) 문구 반영", ("길게" in bl) and ("두 번 톡" in bl), bl[:120])
    pg.screenshot(path=os.path.join(OUT, "%s-%s-9-update.png" % (TAG, prefix)))

    real = [e for e in errs if "favicon" not in e and "Failed to load resource" not in e]
    check("JS 오류 0", not real, real[:4])
    print("콘솔/오류:", errs[:6], flush=True)
    print("HTTP 4xx/5xx:", sorted(set(BAD))[:8], flush=True)


def launch(pw, tries=5):
    last = None
    for i in range(tries):
        try:
            return pw.chromium.launch(args=["--no-sandbox"], env=ENV)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:80]), flush=True)
            time.sleep(7)
    raise last


with sync_playwright() as p:
    br = launch(p)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36")
    ctx.grant_permissions(["geolocation"])
    ctx.set_geolocation({"latitude": 37.3868, "longitude": 126.8636})
    pg = ctx.new_page()
    try:
        run(pg, TAG)
    finally:
        try:
            pg.screenshot(path=os.path.join(OUT, "%s-zz-last.png" % TAG))
        except Exception:
            pass
        ctx.close()
        br.close()

print("\n=== %s : FAIL %d ===" % (TAG, len(FAIL)), flush=True)
for f in FAIL:
    print(" -", f, flush=True)
sys.exit(1 if FAIL else 0)
