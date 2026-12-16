#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v688 검증 — 대문 레키 좌우 순찰 주행 · 글씨/단추 겹침 0건 · 레키 톡 = 음성 대화 · 회의 모드

   python3 verify_v688.py [local|live]
     · 폰 393×852 · PC 1280×800 에서 왼쪽 / 이동 중 / 오른쪽 스크린샷
     · 주행 한 바퀴(약 16초) 동안 0.35초마다 레키 상자와 글씨·단추 상자의 겹침을 잰다(최대 겹침 0 이어야 함)
     · 레키 그림이 실제로 그려지는 영역(512×380 그림의 알파 경계 50~504, 7~369 비율)까지 계산해
       «그림»과 글씨가 겹치지 않는지도 함께 본다
     · 레키·주행 바 터치 → #rk-vs 열림 · [회의 모드] 토글 · pageerror 0건
"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-rkdrive"
OUT = "/workspace/shots/v686"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

# 레키 그림(rekki-3d-body.png 512×380)의 실제 잉크 경계 — 이 밖은 투명
ART = {"l": 50 / 512, "r": 504 / 512, "t": 7 / 380, "b": 369 / 380}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def overlap(a, b):
    if not a or not b:
        return 0
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return round(max(0, w) * max(0, h), 1)


def rect(pg, sel):
    return pg.evaluate("""(sel)=>{var e=document.querySelector(sel);if(!e)return null;
        var b=e.getBoundingClientRect();if(!b.width&&!b.height)return null;
        return {x:Math.round(b.x*10)/10,y:Math.round(b.y*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}}""", sel)


SAMPLE = """()=>{
  var rk=document.querySelector('#rk-gate #gt-rk');
  if(!rk) return null;
  var b=rk.getBoundingClientRect();
  var art={l:b.x+b.width*0.0977, r:b.x+b.width*0.9844, t:b.y+b.height*0.0184, b:b.y+b.height*0.9711};
  art={x:art.l,y:art.t,w:art.r-art.l,h:art.b-art.t};
  var sels=['#rk-gate .rkd-tx b','#rk-gate .rkd-tx em','#rk-gate .rkl-wrow','#rkd-meet','#rk-gate .rkl-uchar'];
  var boxes={};
  sels.forEach(function(s){var e=document.querySelector(s);if(!e)return;var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden')return;var q=e.getBoundingClientRect();
    if(!q.width&&!q.height)return;boxes[s]={x:q.x,y:q.y,w:q.width,h:q.height};});
  var bar=document.querySelector('#rk-gate .gt-hello').getBoundingClientRect();
  var lane=document.querySelector('#rkd-lane').getBoundingClientRect();
  var st=window.rkDrive688?window.rkDrive688.state():null;
  return {rk:{x:b.x,y:b.y,w:b.width,h:b.height}, art:art, boxes:boxes,
          bar:{x:bar.x,y:bar.y,w:bar.width,h:bar.height},
          lane:{x:lane.x,y:lane.y,w:lane.width,h:lane.height}, st:st};
}"""


def analyse(s):
    rk, art, boxes = s["rk"], s["art"], s["boxes"]
    out = {"phase": s["st"]["phase"] if s["st"] else "", "state": s["st"]["state"] if s["st"] else "",
           "x": s["st"]["x"] if s["st"] else None, "side": s["st"]["side"] if s["st"] else "",
           "over": {}, "art_over": {}}
    for k, v in boxes.items():
        out["over"][k] = overlap(rk, v)
        out["art_over"][k] = overlap(art, v)
    tbot = max([v["y"] + v["h"] for v in boxes.values()], default=0)
    out["text_bottom"] = round(tbot, 1)
    out["rk_bottom"] = round(rk["y"] + rk["h"], 1)
    out["rk_top"] = round(rk["y"], 1)
    out["gap_to_bar_bottom"] = round(s["bar"]["y"] + s["bar"]["h"] - (rk["y"] + rk["h"]), 1)
    out["lane_inside"] = (rk["x"] >= s["lane"]["x"] - 0.6) and (rk["x"] + rk["w"] <= s["lane"]["x"] + s["lane"]["w"] + 0.6)
    out["in_bar"] = (rk["x"] >= s["bar"]["x"] - 0.6) and (rk["x"] + rk["w"] <= s["bar"]["x"] + s["bar"]["w"] + 0.6)
    return out


def run(url, tag):
    report = {"tag": tag, "views": {}, "errors": [], "console": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
        for vp in ({"width": 393, "height": 852}, {"width": 1280, "height": 800}):
            name = "%dx%d" % (vp["width"], vp["height"])
            ctx = b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1,
                                is_mobile=vp["width"] < 500, has_touch=vp["width"] < 500, locale="ko-KR",
                                permissions=["geolocation", "microphone"],
                                geolocation={"latitude": 37.3345, "longitude": 126.8636})
            pg = ctx.new_page()
            # 시험 환경에는 마이크·카메라 권한 안내 창(#rk-perm)이 계속 떠 클릭을 가로챈다 — 실제 사용자는 [나중에]로 닫는다
            pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
            # v710 대문 자동 시연이 켜 두는 rkl-act(말풍선) 상태를 걷어 «보통 대문» 에서 잰다
            pg.add_init_script("window.__rkSettle=setInterval(function(){var g=document.getElementById('rk-gate');if(!g)return;"
                               "if(g.classList.contains('rkl-act')&&!window.__rkKeepAct){g.classList.remove('rkl-act');"
                               "var lb=document.querySelector('#rk-gate .rkl-lbub');if(lb)lb.hidden=true;"
                               "var uc=document.getElementById('rkl-uchar');if(uc)uc.hidden=true;}},300);")
            errs, cerr = [], []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: cerr.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
            pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
            pg.goto(url, wait_until="domcontentloaded", timeout=120000)
            pg.wait_for_timeout(7000)
            pg.evaluate("()=>{var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d)}")
            pg.wait_for_timeout(400)

            R = {"viewport": name, "shots": [], "samples": []}

            def shot(t):
                path = f"{OUT}/{name}-{t}.png"
                pg.screenshot(path=path)
                R["shots"].append(path)

            # ① 오른쪽 홈 정차
            pg.evaluate("()=>{window.rkDrive688.park('right');window.rkLip677&&window.rkLip677.expr('clear')}")
            pg.wait_for_timeout(900)
            R["right"] = analyse(pg.evaluate(SAMPLE))
            shot("01-right")

            # ② 왼쪽으로 주행(중간)
            pg.evaluate("()=>{window.rkDrive688.park('right');window.rkDrive688.drive('left')}")
            pg.wait_for_timeout(1000)
            R["mid"] = analyse(pg.evaluate(SAMPLE))
            shot("02-mid")

            # ③ 왼쪽 도착 · 급정차
            pg.evaluate("()=>{window.rkDrive688.drive('left')}")
            pg.wait_for_timeout(2600)
            R["left"] = analyse(pg.evaluate(SAMPLE))
            shot("03-left")

            # ④ 표정 6종 (각각 오른쪽 정차에서)
            faces = {}
            for k in ("shy", "eyes", "admin", "wink", "crane"):
                pg.evaluate("(k)=>{window.rkDrive688.park('right');window.rkDrive688.bit(k)}", k)
                pg.wait_for_timeout(800)
                faces[k] = analyse(pg.evaluate(SAMPLE))
                shot("04-" + k)
            R["faces"] = faces

            # ⑤ 한 바퀴 자동 순찰 — 0.35초마다 겹침 측정
            pg.evaluate("()=>{window.rkDrive688.patrol()}")
            worst = 0
            worst_art = 0
            for i in range(46):
                s = pg.evaluate(SAMPLE)
                if s:
                    a = analyse(s)
                    R["samples"].append(a)
                    worst = max([worst] + list(a["over"].values()))
                    worst_art = max([worst_art] + list(a["art_over"].values()))
                pg.wait_for_timeout(350)
            R["worst_overlap"] = worst
            R["worst_art_overlap"] = worst_art
            R["gap_min"] = round(min([s["rk_top"] - s["text_bottom"] for s in R["samples"] if s.get("rk_top")], default=0), 1)
            R["lane_inside_all"] = all(s["lane_inside"] for s in R["samples"])
            R["in_bar_all"] = all(s["in_bar"] for s in R["samples"])
            R["phases_seen"] = sorted(set(s["phase"] for s in R["samples"]))
            R["states_seen"] = sorted(set(s["state"] for s in R["samples"]))

            # ⑥ 레키 터치 → 음성 대화
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(700)
            box = pg.evaluate("()=>{var e=document.querySelector('#rk-gate #gt-rk');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            pg.mouse.click(box["x"], box["y"])
            pg.wait_for_timeout(1600)
            R["tap_rk_vs"] = pg.evaluate("()=>{var v=document.getElementById('rk-vs');return v? (v.hidden?'hidden':'open'):'none'}")
            shot("05-tap-rk")
            pg.evaluate("()=>{try{window.rkVsClose&&window.rkVsClose()}catch(e){};var v=document.getElementById('rk-vs');if(v)v.hidden=true;var g=document.getElementById('rk-gate');if(g)g.hidden=false;document.body.classList.add('rk-gate-on')}")
            pg.wait_for_timeout(700)

            # ⑦ 주행 바 터치 → 음성 대화
            lane = pg.evaluate("()=>{var e=document.getElementById('rkd-lane');var b=e.getBoundingClientRect();return {x:b.x+b.width*0.25,y:b.y+b.height*0.5}}")
            pg.mouse.click(lane["x"], lane["y"])
            pg.wait_for_timeout(1600)
            R["tap_lane_vs"] = pg.evaluate("()=>{var v=document.getElementById('rk-vs');return v? (v.hidden?'hidden':'open'):'none'}")
            shot("06-tap-lane")
            pg.evaluate("()=>{try{window.rkVsClose&&window.rkVsClose()}catch(e){};var v=document.getElementById('rk-vs');if(v)v.hidden=true;var g=document.getElementById('rk-gate');if(g)g.hidden=false;document.body.classList.add('rk-gate-on')}")
            pg.wait_for_timeout(600)

            # ⑧ [회의 모드] 토글
            R["meet_before"] = pg.evaluate("()=>{try{return localStorage.getItem('rk_meet_mute_v1')}catch(e){return null}}")
            m = pg.evaluate("()=>{var e=document.getElementById('rkd-meet');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            pg.mouse.click(m["x"], m["y"])
            pg.wait_for_timeout(700)
            R["meet_after"] = pg.evaluate("()=>{try{return localStorage.getItem('rk_meet_mute_v1')}catch(e){return null}}")
            R["meet_pressed"] = pg.evaluate("()=>{var e=document.getElementById('rkd-meet');return e?e.getAttribute('aria-pressed'):null}")
            R["gate_sound_after"] = pg.evaluate("()=>{try{return window.rkGateSoundOn?window.rkGateSoundOn():null}catch(e){return null}}")
            shot("07-meet-on")
            pg.mouse.click(m["x"], m["y"])
            pg.wait_for_timeout(500)
            R["meet_off"] = pg.evaluate("()=>{try{return localStorage.getItem('rk_meet_mute_v1')}catch(e){return null}}")

            # ⑨ 말로 답하는 중(act) 말풍선이 떠도 레인·글씨가 겹치지 않는지
            pg.evaluate("""()=>{var g=document.getElementById('rk-gate');g.classList.add('rkl-act');
              var lb=document.querySelector('#rk-gate .rkl-lbub');
              if(lb){lb.hidden=false;lb.innerHTML='<em>네.</em> 레키가 듣고 있어요. 무엇이든 말씀만 하세요 — 편하게 이야기해 주셔도 됩니다.';}}""")
            pg.wait_for_timeout(700)
            R["act"] = analyse(pg.evaluate(SAMPLE))
            shot("08-act")
            R["act_overlap"] = max([0] + list(R["act"]["over"].values()))
            R["act_gap"] = round(R["act"]["rk_top"] - R["act"]["text_bottom"], 1)
            pg.evaluate("""()=>{var g=document.getElementById('rk-gate');g.classList.remove('rkl-act');
              var lb=document.querySelector('#rk-gate .rkl-lbub');if(lb)lb.hidden=true;}""")
            pg.wait_for_timeout(400)

            R["pageerror"] = errs
            R["console_error"] = cerr
            report["views"][name] = R
            report["errors"] += errs
            report["console"] += cerr
            ctx.close()
        b.close()
    print(json.dumps(report, ensure_ascii=False, indent=1))
    return report


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv, url = serve()
    if mode == "live":
        url = "https://mokis6440-hue.github.io/rekka-24h/index.html"
        srv.shutdown()
    try:
        run(url, mode)
    finally:
        try:
            srv.shutdown()
        except Exception:
            pass
