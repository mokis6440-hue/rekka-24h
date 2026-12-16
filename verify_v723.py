#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 검증 — 대문 멀티비전 3단계(1번 터치 → 위 1번 모니터 · 2번 터치 → 아래 통화면 상하 2분할 ·
   3번 터치 → 위 2분할 + 아래 1개) · 위 모니터 접기/펼치기 · 전체화면 · 2×2 복귀 · 말로 전환

   python3 verify_v723.py          (폰 393×852 + PC 1280×800)
   python3 verify_v723.py m        (폰만)
   python3 verify_v723.py pc       (PC만)

   · 로컬 http 서버로 이 저장소(index.html)를 띄워 확인
   · 가짜 GPS: 안산시 상록구 부곡동 (37.3345, 126.8636)
   · 화면 캡처: /workspace/shots/v723/
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright
import _pw

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v723"
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


ST = """()=>{ try { return window.rkMV723.state(); } catch(e){ return {err:String(e)}; } }"""
TV = """()=>{ try { var s=window.rkTV611.state(); return {ch:s.ch, open:s.open}; } catch(e){ return {err:String(e)}; } }"""

GEOM = """()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)}; }
 var q=function(s){ return document.querySelector(s); };
 var g=document.getElementById('rk-gate'), w=q('#rk-gate .gt-wrap');
 var out={vw:innerWidth, vh:innerHeight,
   gate:R(g), gateHidden:g?g.hidden:null, gateScroll:g?[g.scrollHeight,g.clientHeight]:null,
   wrapScroll:w?[w.scrollHeight,w.clientHeight]:null, winScroll:window.scrollY,
   docScroll:[document.documentElement.scrollWidth, document.documentElement.clientWidth],
   top:R(q('.gt-top')), stage:R(q('.gt-stage')), wall:R(q('.gt-wall')), bar:R(q('.gt-bar')),
   bot:R(document.getElementById('rkmv-bot')), t2:R(document.getElementById('rkmv-t2')),
   hdB:R(document.getElementById('rkmv-hd-b')), hdT:R(document.getElementById('rkmv-hd-t')),
   tb:R(document.getElementById('rkmv-tb')), pages:R(document.getElementById('gt-pages')),
   tv:R(document.getElementById('rk-tv611'))};
 out.hosts=[]; [].slice.call(document.body.querySelectorAll('.rkmv-host')).forEach(function(e){
   out.hosts.push({id:e.id||'el', cell:e.getAttribute('data-rkmv-cell'), r:R(e), hidden:!!e.hidden}); });
 /* 머리줄 단추끼리 겹침 · 단추가 머리줄 밖으로 나감 */
 var hd=document.getElementById('rkmv-hd-b'), over=[], out2=[];
 if (hd && !hd.hidden) {
   var H=R(hd), bs=[].slice.call(hd.querySelectorAll('.rkmv-btn'));
   for(var i=0;i<bs.length;i++){ var a=R(bs[i]);
     if(a.r>H.r+1||a.l<H.l-1||a.b>H.b+1||a.t<H.t-1) out2.push(bs[i].id);
     for(var j=i+1;j<bs.length;j++){ var c=R(bs[j]);
       if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>1 && Math.min(a.b,c.b)-Math.max(a.t,c.t)>1) over.push(bs[i].id+'/'+bs[j].id); } }
   var lb=hd.querySelector('.rkmv-lb'), L=lb?R(lb):null;
   if(L){ for(var m=0;m<bs.length;m++){ var b2=R(bs[m]); if(Math.min(L.r,b2.r)-Math.max(L.l,b2.l)>1 && Math.min(L.b,b2.b)-Math.max(L.t,b2.t)>1) over.push('label/'+bs[m].id); } }
 }
 out.btnOverlap=over; out.btnOutside=out2;
 /* 하단 독 글씨가 판에 가리는지 */
 var btns=q('#rk-gate .gt-btns'); out.dockBtns=R(btns);
 return out;
}"""

OVERLAP_TEXT = """()=>{
 /* 판 머리줄 안에서 글씨(라벨)가 단추와 겹치는지 — 칸을 넘는 요소가 있는지 */
 var bad=[];
 var hd=document.getElementById('rkmv-hd-b');
 if(hd && !hd.hidden){
   var R=function(e){var b=e.getBoundingClientRect();return {l:b.left,t:b.top,r:b.right,b:b.bottom};};
   var lb=hd.querySelector('.rkmv-lb b'), em=hd.querySelector('.rkmv-lb em');
   var bs=[].slice.call(hd.querySelectorAll('.rkmv-btn'));
   [lb,em].forEach(function(e){ if(!e) return; var a=R(e);
     bs.forEach(function(b){ var c=R(b); if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>1 && Math.min(a.b,c.b)-Math.max(a.t,c.t)>1) bad.push(e.textContent+' vs '+b.id); }); });
 }
 return bad;
}"""


def run(tag, width, height, mobile):
    print("\n══════ %s %d×%d ══════" % (tag, width, height), flush=True)
    with sync_playwright() as p:
        br = _pw.launch(p)
        ua = ("Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"
              if mobile else "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36")
        ctx = br.new_context(viewport={"width": width, "height": height}, device_scale_factor=2,
                             is_mobile=mobile, has_touch=mobile, user_agent=ua,
                             geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(5200)
        if pg.locator("#rkp-later").count():
            try:
                pg.click("#rkp-later")
            except Exception:
                pass
        pg.wait_for_timeout(600)

        def shot(n):
            pg.screenshot(path=OUT + "/%s_%s.png" % (tag, n))

        wide = width >= 900

        def g():
            return pg.evaluate(GEOM)

        # ── ⓞ 기본 격자 ────────────────────────────────────────────────
        base = g()
        shot("00_grid")
        check("%s 기본 2×2 격자 — 세로 스크롤 없음" % tag,
              base["wrapScroll"][0] <= base["wrapScroll"][1] + 1 and base["winScroll"] == 0,
              base["wrapScroll"])
        check("%s 기본 격자 — 가로 넘침 없음" % tag,
              base["docScroll"][0] <= base["docScroll"][1] + 1, base["docScroll"])

        # ── ① 1번 터치 → 위 1번 모니터 ────────────────────────────────
        pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click()
        pg.wait_for_timeout(2600)
        s1, t1 = pg.evaluate(ST), pg.evaluate(TV)
        shot("01_tap1")
        check("%s 1번 터치 — 단계 1 · 위 1번 모니터에 CCTV" % tag,
              s1["step"] == 1 and t1.get("ch") == "cctv" and (wide or t1.get("open")), (s1["step"], t1))
        check("%s 1번 터치 — 아래 2×2 격자는 그대로" % tag,
              g()["pages"]["h"] > 100, g()["pages"])

        # ── ② 2번 터치 → 아래 통화면(상하 2분할) ──────────────────────
        pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click()
        pg.wait_for_timeout(2900)
        s2, gm2 = pg.evaluate(ST), g()
        shot("02_tap2")
        check("%s 2번 터치 — 단계 2 · 아래 통화면 열림" % tag,
              s2["step"] == 2 and gm2["bot"]["h"] > 150, (s2["step"], gm2["bot"]))
        check("%s 2번 터치 — 통화면에 표준요금계산기 화면이 얹힘" % tag,
              any(h["cell"] == "bot" and h["id"] in ("fold-view", "rkd-doc", "rkd-calc") for h in gm2["hosts"]), gm2["hosts"])
        ok2 = (gm2["top"]["r"] <= gm2["bot"]["l"] + 1) if wide else (gm2["top"]["b"] <= gm2["bot"]["t"] + 1)
        check("%s 2번 터치 — 위 1번 모니터 살아 있음(겹침 없음)" % tag,
              ok2 and gm2["bot"]["b"] <= gm2["bar"]["t"] + 1,
              (gm2["top"], gm2["bot"], gm2["bar"]))
        check("%s 2번 터치 — 세로 스크롤 없음(한 화면)" % tag,
              gm2["wrapScroll"][0] <= gm2["wrapScroll"][1] + 1 and gm2["gateScroll"][0] <= gm2["gateScroll"][1] + 1,
              (gm2["wrapScroll"], gm2["gateScroll"]))
        check("%s 2번 터치 — 머리줄 단추 겹침 0" % tag,
              not gm2["btnOverlap"] and not gm2["btnOutside"], (gm2["btnOverlap"], gm2["btnOutside"]))
        check("%s 2번 터치 — 머리줄 글씨·단추 겹침 0" % tag, not pg.evaluate(OVERLAP_TEXT), pg.evaluate(OVERLAP_TEXT))
        check("%s 2번 터치 — 얹힌 화면이 칸 안에 정확히" % tag,
              all(h["r"]["l"] >= gm2["bot"]["l"] - 2 and h["r"]["r"] <= gm2["bot"]["r"] + 2
                  and h["r"]["t"] >= gm2["bot"]["t"] - 2 and h["r"]["b"] <= gm2["bot"]["b"] + 2 for h in gm2["hosts"]),
              [(h["id"], h["r"]) for h in gm2["hosts"]])

        # ── ③ 3번 터치 → 위 2분할 + 아래 1개 ─────────────────────────
        pg.click("#rkmv-one")
        pg.wait_for_timeout(900)
        pickn = pg.evaluate("()=>{ var e=document.querySelector('#rkmv-t2 .rkmv-pickb'); return e?1:0; }")
        check("%s 3번 터치 — 위 오른쪽 칸에 메뉴 고르기 보임" % tag, pickn == 1, pickn)
        pg.evaluate("()=>window.rkGateLayoutSet('top-2split','cctv')")
        pg.wait_for_timeout(2900)
        s3, gm3 = pg.evaluate(ST), g()
        shot("03_tap3")
        check("%s 3번 터치 — 단계 3 · 위 2분할 열림" % tag + " ",
              s3["step"] == 3 and gm3["t2"] and gm3["t2"]["w"] > 100 and gm3["t2"]["h"] > 60, (s3["step"], gm3["t2"]))
        check("%s 3번 터치 — 위 2개(1번 모니터 + 오른쪽 화면) 동시" % tag,
              gm3["tv"]["w"] > 60 and any(h["cell"] == "topR" for h in gm3["hosts"]),
              (gm3["tv"], gm3["hosts"]))
        check("%s 3번 터치 — 위 오른쪽 화면이 칸 안에" % tag,
              all(h["r"]["l"] >= gm3["t2"]["l"] - 2 and h["r"]["r"] <= gm3["t2"]["r"] + 2
                  and h["r"]["t"] >= gm3["t2"]["t"] - 2 and h["r"]["b"] <= gm3["t2"]["b"] + 2
                  for h in gm3["hosts"] if h["cell"] == "topR"), [(h["id"], h["r"]) for h in gm3["hosts"]])
        check("%s 3번 터치 — 아래 통화면도 그대로" % tag,
              any(h["cell"] == "bot" for h in gm3["hosts"]), [h["cell"] for h in gm3["hosts"]])
        check("%s 3번 터치 — 한 화면(스크롤 0)" % tag,
              gm3["wrapScroll"][0] <= gm3["wrapScroll"][1] + 1 and gm3["winScroll"] == 0, gm3["wrapScroll"])
        ok3 = (gm3["tv"]["r"] <= gm3["t2"]["l"] + 2)
        if not wide:
            ok3 = ok3 and gm3["top"]["b"] <= gm3["bot"]["t"] + 1
        else:
            ok3 = ok3 and gm3["top"]["r"] <= gm3["bot"]["l"] + 1
        check("%s 3번 터치 — 1번 모니터·2번 칸·통화면 서로 안 겹침" % tag,
              ok3 and gm3["bot"]["b"] <= gm3["bar"]["t"] + 1,
              (gm3["tv"], gm3["t2"], gm3["top"], gm3["bot"]))

        # ── ③-1 아래로 쓸어내려 늘리기(#106342) ────────────────────────
        def grip(which):
            return pg.evaluate("(id)=>{ var e=document.getElementById(id); if(!e||e.hidden) return null; var b=e.getBoundingClientRect(); return {x:Math.round(b.left+b.width/2), y:Math.round(b.top+b.height/2), t:Math.round(b.top)}; }", which)

        def drag(which, dy):
            p = grip(which)
            if not p:
                return None
            pg.mouse.move(p["x"], p["y"])
            pg.mouse.down()
            step2 = 12 if dy > 0 else -12
            n = max(2, abs(dy) // abs(step2))
            for i in range(n):
                pg.mouse.move(p["x"], p["y"] + step2 * (i + 1))
                pg.wait_for_timeout(16)
            pg.mouse.up()
            pg.wait_for_timeout(400)
            return p

        if wide:
            gv = grip("rkmv-gV")
            check("%s 손잡이 — 좌우 경계 손잡이 있음(넓은 화면)" % tag, gv is not None, gv)
            w0 = g()["bot"]["w"]
            if gv:
                pg.mouse.move(gv["x"], gv["y"])
                pg.mouse.down()
                for i in range(6):
                    pg.mouse.move(gv["x"] - 10 * (i + 1), gv["y"])
                    pg.wait_for_timeout(16)
                pg.mouse.up()
                pg.wait_for_timeout(400)
            gmW = g()
            shot("03a_grip_col")
            check("%s 손잡이 — 경계를 끌면 좌우 폭이 바뀜" % tag, gmW["bot"]["w"] >= w0 + 20, (w0, gmW["bot"]["w"]))
            check("%s 넓은 화면 — 세로 스크롤 없음" % tag,
                  gmW["wrapScroll"][0] <= gmW["wrapScroll"][1] + 1, gmW["wrapScroll"])
        else:
            h0 = g()["top"]["h"]
            drag("rkmv-gA", 70)
            gmG = g()
            shot("03a_grip_top")
            check("%s 손잡이 — 위 화면 아래 경계를 아래로 쓸면 위 화면이 커짐" % tag,
                  gmG["top"]["h"] >= h0 + 40 and gmG["wrapScroll"][0] <= gmG["wrapScroll"][1] + 1,
                  (h0, gmG["top"]["h"], gmG["wrapScroll"]))
            b0 = gmG["bot"]["h"]
            drag("rkmv-gB", 60)
            gmG2 = g()
            shot("03b_grip_bot")
            check("%s 손잡이 — 통화면 아래 경계를 아래로 쓸면 통화면이 커짐" % tag,
                  gmG2["bot"]["h"] >= b0 + 30 and gmG2["bot"]["b"] <= gmG2["bar"]["t"] + 1,
                  (b0, gmG2["bot"]["h"], gmG2["bot"]["b"], gmG2["bar"]["t"]))
            drag("rkmv-gB", 560)
            sG = pg.evaluate(ST)
            check("%s 손잡이 — 통화면을 끝까지 당기면 전체화면" % tag, sG["full"], sG)
            pg.evaluate("()=>window.rkGateLayoutSet('bottom-full')")
            pg.wait_for_timeout(700)
            drag("rkmv-gA", -400)
            sG2 = pg.evaluate(ST)
            shot("03c_grip_fold")
            check("%s 손잡이 — 위로 끝까지 밀면 위 화면 접힘" % tag, sG2["fold"], sG2)
            pg.evaluate("()=>window.rkGateLayoutSet('top-show')")
            pg.wait_for_timeout(700)

        # ── ④ 위 모니터 접기 / 펼치기 ────────────────────────────────
        pg.click("#rkmv-fold")
        pg.wait_for_timeout(900)
        s4, gm4 = pg.evaluate(ST), g()
        shot("04_fold")
        okFold = s4["fold"] and (gm4["stage"] is None or gm4["stage"]["h"] <= 6)
        if not wide:
            okFold = okFold and gm4["bot"]["h"] > gm3["bot"]["h"] + 30
        check("%s [접기] — 위 모니터가 한 줄로 접힘" % tag, okFold,
              (gm4["stage"], gm4["bot"]["h"], gm3["bot"]["h"]))
        pg.click("#rkmv-show")
        pg.wait_for_timeout(900)
        s5, gm5 = pg.evaluate(ST), g()
        shot("05_show")
        check("%s [펼치기] — 위 모니터 다시 펼쳐짐" % tag,
              (not s5["fold"]) and gm5["stage"]["h"] > 60, (s5["fold"], gm5["stage"]))

        # ── ⑤ 전체화면 · 1칸으로 ────────────────────────────────────
        pg.click("#rkmv-full")
        pg.wait_for_timeout(900)
        s6, gm6 = pg.evaluate(ST), g()
        shot("06_full")
        check("%s [전체] — 통화면이 화면 전체로" % tag,
              s6["full"] and gm6["bot"]["h"] > height * 0.62, (s6["full"], gm6["bot"]))
        pg.click("#rkmv-full")
        pg.wait_for_timeout(700)
        check("%s [전체] 한 번 더 — 원래 2분할로" % tag,
              not pg.evaluate(ST)["full"], pg.evaluate(ST)["full"])
        pg.evaluate("()=>window.rkGateLayoutSet('top-2split')")
        pg.wait_for_timeout(800)
        pg.click("#rkmv-one")
        pg.wait_for_timeout(1000)
        s7, gm7 = pg.evaluate(ST), g()
        shot("07_one")
        check("%s [1칸으로] — 위 2분할 해제 · 통화면 유지" % tag,
              s7["step"] == 2 and (gm7["t2"] is None or gm7["t2"]["h"] == 0) and gm7["bot"]["h"] > 150,
              (s7["step"], gm7["t2"], gm7["bot"]))

        # ── ⑥ 말로 전환 ────────────────────────────────────────────
        v1 = pg.evaluate("()=>{ try { return !!window.rkGateSay('화면 위아래로 2분할 해줘'); } catch(e){ return 'err'; } }")
        pg.wait_for_timeout(800)
        v2 = pg.evaluate("()=>{ try { return !!window.rkGateSay('위 화면도 2분할'); } catch(e){ return 'err'; } }")
        pg.wait_for_timeout(900)
        s8 = pg.evaluate(ST)
        shot("08_voice")
        check("%s 말 — '위아래 2분할' · '위 화면 2분할' 알아듣기" % tag,
              v1 is True and v2 is True and s8["step"] == 3, (v1, v2, s8["step"]))
        q1 = pg.evaluate("()=>{ try { return window.rkMV723.layCmd('이거 어떻게 써?'); } catch(e){ return 'err'; } }")
        check("%s 말 — 사용법 질문은 가로채지 않음(레키가 설명)" % tag, q1 == "", q1)
        v3 = pg.evaluate("()=>{ try { return !!window.rkGateSay('위 모니터 숨겨줘'); } catch(e){ return 'err'; } }")
        pg.wait_for_timeout(700)
        check("%s 말 — '위 모니터 숨겨' → 접기" % tag, v3 is True and pg.evaluate(ST)["fold"], (v3, pg.evaluate(ST)["fold"]))
        pg.evaluate("()=>{ window.rkGateLayoutSet('top-show'); }")
        pg.wait_for_timeout(500)
        v4 = pg.evaluate("()=>{ try { return !!window.rkGateSay('2x2로 돌아가'); } catch(e){ return 'err'; } }")
        pg.wait_for_timeout(1200)
        s9, gm9 = pg.evaluate(ST), g()
        shot("09_grid_back")
        check("%s 말/단추 — 2×2 복귀" % tag,
              v4 is True and s9["step"] == 0 and gm9["pages"]["h"] > 100
              and not gm9["hosts"] and (gm9["hdB"] is None or gm9["hdB"]["h"] == 0),
              (v4, s9["step"], gm9["pages"], len(gm9["hosts"]), gm9["hdB"]))
        check("%s 복귀 뒤 — 세로 스크롤·가로 넘침 0" % tag,
              gm9["wrapScroll"][0] <= gm9["wrapScroll"][1] + 1 and gm9["docScroll"][0] <= gm9["docScroll"][1] + 1,
              (gm9["wrapScroll"], gm9["docScroll"]))
        check("%s pageerror 0건" % tag, len(errs) == 0, errs[:4])
        br.close()


mode = (sys.argv[1] if len(sys.argv) > 1 else "all").lower()
if mode in ("all", "m"):
    run("m", 393, 852, True)
if mode in ("all", "pc"):
    run("pc", 1280, 800, False)

print("\n══════ 결과 ══════")
if FAIL:
    print("실패 %d건" % len(FAIL))
    for f in FAIL:
        print(" -", f)
    sys.exit(1)
print("전부 통과")
