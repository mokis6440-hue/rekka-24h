#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v650 검증 — 작은 레키 입체 관절(어깨·팔꿈치·손목) + 상황별 자동 모션
   ① 대문 환영 바·음성 대화창 양쪽에 팔·관절이 실제로 붙었는지(좌표·크기)
   ② 상황(비·눈·추위·더위·긴급·요금·인사·혼자놀기·물구나무)마다 자세가 실제로 바뀌는지
   ③ 기울기(터치 따라오기)·경광등이 도는지
   ④ 콘솔 오류 0건 · 옛 파란 막대 팔(SVG)이 사라졌는지
   python3 verify_v650.py [local]
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-vs3d"
OUT = "/workspace/shots/v650"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def launch(p):
    for i in range(12):
        try:
            return p.chromium.launch(env=ENV)
        except Exception:
            time.sleep(5)
    raise SystemExit("browser launch failed")


def enter_vs(pg):
    pg.evaluate("""()=>{
      var g=document.getElementById('rk-gate'); if(g) g.hidden=true;
      document.body.classList.remove('rk-gate-on');
      var v=document.getElementById('rk-vs'); if(v){v.hidden=false; v.classList.add('on');}
      document.body.classList.add('vs-open');
    }""")
    pg.wait_for_timeout(900)


def arm(pg, side):
    return pg.evaluate("""(side)=>{
      var face=document.getElementById('vs-face'); var fr=face.getBoundingClientRect();
      var a=document.querySelector('#vs-face .rkl-arm.'+side);
      if(!a) return null;
      var u=parseFloat(a.style.getPropertyValue('--u'))||0;
      function rel(sel){var e=a.querySelector(sel); if(!e) return null; var r=e.getBoundingClientRect();
        return {x:+(r.x-fr.x).toFixed(1), y:+(r.y-fr.y).toFixed(1), w:+(r.width).toFixed(1), h:+(r.height).toFixed(1), tf:(getComputedStyle(e).transform||'').slice(0,48)};}
      return {u:u, ua:rel('.rkl-ua'), elb:rel('.rkl-elb'), fa:rel('.rkl-fa'), wrist:rel('.rkl-wrist'),
              hand:rel('.rkl-hand'), j0:(a.querySelector('.rkl-j0').style.transform||''),
              j1:(a.querySelector('.rkl-j1').style.transform||''),
              handImg:(a.querySelector('.rkl-hand img')||{}).src||''};
    }""", side)


def run(tag="local"):
    url = None
    srv = None
    if tag == "local":
        srv, url = serve()
    out = {"tag": tag, "console_error": [], "pageerror": [], "checks": {}, "notes": []}
    with sync_playwright() as p:
        b = launch(p)
        ctx = None
        pg = None
        for i in range(6):
            try:
                ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                                    is_mobile=True, has_touch=True, locale="ko-KR")
                pg = ctx.new_page()
                break
            except Exception:
                time.sleep(4)
        if pg is None:
            raise SystemExit("page crashed")
        # 바깥 인터넷(CDN·외부 API)은 끊는다 — 검증은 이 저장소만 돌린다
        pg.route("**/*", lambda route: route.continue_() if "127.0.0.1" in route.request.url else route.abort())
        pg.on("console", lambda m: out["console_error"].append(m.text[:300]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["pageerror"].append(str(e)[:400]))
        pg.goto(url, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(3500)

        # ── ① 대문 환영 바 ────────────────────────────────────────────────
        gate = pg.evaluate("""()=>{
          var rk=document.querySelector('#rk-gate .gt-rk'); if(!rk) return null;
          var box=rk.querySelector('.gt-rk-box'), r=rk.getBoundingClientRect();
          return {w:+r.width.toFixed(1), h:+r.height.toFixed(1),
                  arms:box?box.querySelectorAll('.rkl-arm').length:0,
                  img:box&&box.querySelector('img.rkl-img')?box.querySelector('img.rkl-img').getAttribute('src'):'',
                  vidsOn:box?Array.from(box.querySelectorAll('video')).filter(v=>v.style.display!=='none'&&getComputedStyle(v).display!=='none').length:-1,
                  lamp:!!box&&!!box.querySelector('.rkl-lamp')};
        }""")
        out["checks"]["gate"] = gate
        gclip = pg.evaluate("""()=>{var e=document.querySelector('#rk-gate .gt-rk');if(!e)return null;var r=e.getBoundingClientRect();
          return {x:r.x,y:r.y,width:r.width,height:r.height}}""")
        if gclip:
            pg.screenshot(path=OUT + "/v650-gate-rk.png", clip=gclip)
        pg.screenshot(path=OUT + "/v650-gate.png")

        # ── ② 음성 대화창 ────────────────────────────────────────────────
        print("gate done", flush=True)
        enter_vs(pg)
        hero = pg.evaluate("""()=>{var e=document.getElementById('vs-hero-in');var r=e.getBoundingClientRect();
          return {x:r.x,y:r.y,width:r.width,height:r.height}}""")
        out["checks"]["hero_box"] = {k: round(v, 1) for k, v in hero.items()}

        out["checks"]["vs_arm_rest"] = arm(pg, "l")
        out["checks"]["vs_arm_far"] = arm(pg, "r")
        out["checks"]["legacy_svg_arm"] = pg.evaluate(
            """()=>{var e=document.querySelector('#vs-face .gx-armsvg'); if(!e) return 'none';
                    var cs=getComputedStyle(e); return cs.display+'/'+cs.opacity;}""")
        out["checks"]["old_videos_hidden"] = pg.evaluate(
            """()=>Array.from(document.querySelectorAll('#vs-face video.vs-hero-3d')).map(v=>getComputedStyle(v).display+':'+(v.getAttribute('src')||'no-src'))""")
        pg.screenshot(path=OUT + "/v650-vs-rest.png", clip=hero)

        print("vs measured", flush=True)
        # ── ③ 상황별 자세 ────────────────────────────────────────────────
        poses = ["wave", "alert", "explain", "wipe", "scarf", "breath", "fan", "thumbs", "think", "handstand"]
        for name in poses:
            pg.evaluate("(n)=>{window.rkLive.play(n, 2500);}", name)
            pg.wait_for_timeout(820)
            pg.screenshot(path=OUT + "/pose-" + name + ".png", clip=hero)
            st = pg.evaluate("()=>window.rkLive.state()")
            a = arm(pg, "l")
            out["checks"]["pose_" + name] = {
                "gest": st["gest"],
                "handL": [round(x, 1) for x in st["handL"]],
                "body": {k: round(v, 2) for k, v in st["body"].items()},
                "hand": a["hand"] if a else None,
                "j0": a["j0"] if a else None, "j1": a["j1"] if a else None,
            }
            pg.evaluate("()=>window.rkLive.play('rest', 10)")

        print("poses done", flush=True)
        # ── ④ 날씨 자동 모션(비) — 시간이 지나면 스스로 눈을 닦는지 ────────
        pg.evaluate("""()=>{var v=document.getElementById('rk-vs'); v.setAttribute('data-wx','rain');}""")
        seen = []
        for i in range(24):
            pg.wait_for_timeout(500)
            seen.append(pg.evaluate("()=>window.rkLive.state().gest"))
        out["checks"]["rain_auto"] = sorted(set(seen))

        # ── ⑤ 터치 따라오기(기울기) ──────────────────────────────────────
        pg.mouse.move(90, 260)
        pg.wait_for_timeout(500)
        st1 = pg.evaluate("()=>window.rkLive.state().body")
        pg.mouse.move(320, 480)
        pg.wait_for_timeout(700)
        st2 = pg.evaluate("()=>window.rkLive.state().body")
        out["checks"]["follow"] = {"left_up": {k: round(v, 2) for k, v in st1.items()},
                                   "right_down": {k: round(v, 2) for k, v in st2.items()},
                                   "yaw_delta": round(st2["yaw"] - st1["yaw"], 2),
                                   "pitch_delta": round(st2["pitch"] - st1["pitch"], 2)}
        pg.screenshot(path=OUT + "/v650-vs-tilt.png", clip=hero)

        # ── ⑥ 경광등(긴급) 실시간 밝기 ───────────────────────────────────
        pg.evaluate("()=>window.rkLive.play('alert', 4000)")
        vals = []
        for i in range(8):
            pg.wait_for_timeout(120)
            vals.append(pg.evaluate("""()=>{var e=document.querySelector('#vs-face .rkl-lamp');return e?+getComputedStyle(e).opacity:null}"""))
        out["checks"]["lamp_flash"] = vals
        pg.screenshot(path=OUT + "/v650-vs-alert.png", clip=hero)

        # ── ⑦ 옛 그림(손 달린 몸) 안 쓰는지 ─────────────────────────────
        out["checks"]["img_src"] = pg.evaluate("()=>document.getElementById('vs-hero-img').getAttribute('src')")

        b.close()
    if srv:
        srv.shutdown()
    out["ok"] = (not out["console_error"] and not out["pageerror"])
    print(json.dumps(out, ensure_ascii=False, indent=1))
    with open(OUT + "/v650-verify.json", "w") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "local")
