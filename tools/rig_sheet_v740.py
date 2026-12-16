#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 무대(512×380) 표정·몸짓 전수 스크린샷 — 입 벌림/눈/팔/크레인 상태를 골라 찍는다.

  python3 tools/rig_sheet_v740.py <outdir> [--motions=a,b,c] [--expr=rest,blush,frown,wink,happy,eyes,dumb]
"""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def wait_js(pg, js, timeout=25):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(60)
    return False


OUT = "/workspace/shots/rig_sheet"
MOTS = ["rest"]
EXPR = ["rest"]
LIP = 0.0
for a in sys.argv[1:]:
    if a.startswith("--out="): OUT = a.split("=", 1)[1]
    elif a.startswith("--motions="): MOTS = [x for x in a.split("=", 1)[1].split(",") if x]
    elif a.startswith("--expr="): EXPR = [x for x in a.split("=", 1)[1].split(",") if x]
    elif a.startswith("--lip="): LIP = float(a.split("=", 1)[1])
os.makedirs(OUT, exist_ok=True)

from playwright.sync_api import sync_playwright
srv, url = serve()
errors = []
for attempt in range(30):
    try:
        pw = sync_playwright().start()
        break
    except Exception as e:
        print("  ..playwright 재시도", attempt + 1, str(e)[:80], flush=True)
        time.sleep(15)
else:
    raise SystemExit("playwright 시작 실패")
if True:
    p = pw
    b = None
    for _ in range(30):
        try:
            b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
            break
        except Exception as e0:
            print("  ..브라우저 재시도", str(e0)[:80], flush=True)
            time.sleep(12)
    if b is None:
        raise SystemExit("브라우저 실행 실패")
    ctx = b.new_context(viewport={"width": 700, "height": 820}, device_scale_factor=2,
                        permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
    pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    pg.goto(url, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(4500)
    pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
    pg.wait_for_timeout(2500)
    wait_js(pg, "()=>!!window.rkLive && !!document.querySelector('.rkl-arm.l .rkl-hand img')", 25)
    pg.add_style_tag(content="""
      #rk-vs .vs-hero,#rk-vs #vs-hero{width:512px !important;height:380px !important;max-width:none !important;margin:0 auto !important;}
      #vs-face,#vs-hero-in{width:512px !important;height:380px !important;}
      #rk-vs .vs-hero-in{perspective:none !important}
      #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
    """)
    pg.wait_for_timeout(800)

    def force_lip(v):
        pg.evaluate("""(v)=>{
          document.querySelectorAll('.rk-face-fx').forEach(el=>{
            el.classList.toggle('lip-on', v>0);
            const lip = el.querySelector('.rk-lip');
            if (lip) { lip.style.transform = 'scale(1,'+v+')'; lip.style.setProperty('--rko', v); }
          });
        }""", v)

    for e in EXPR:
        pg.evaluate("()=>{try{window.rkLip677.expr('clear')}catch(e){}}")
        if e != "rest":
            pg.evaluate("(x)=>{try{window.rkLip677.expr(x, 600000)}catch(e){}}", e)
        for m in MOTS:
            pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
            if LIP > 0:
                pg.evaluate("()=>{var v=document.getElementById('rk-vs');if(v)v.setAttribute('data-st','answer');try{window._rkAiSpeakAt=performance.now();}catch(e){}}")
            force_lip(LIP)
            pg.wait_for_timeout(700)
            for k in range(3):
                if LIP <= 0:
                    force_lip(0)
                if LIP > 0:
                    pg.evaluate("()=>{try{window._rkAiSpeakAt=performance.now();}catch(e){}}")
                pg.wait_for_timeout(180)
                bb = pg.evaluate("()=>{var r=document.querySelector('#vs-hero').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
                name = "%s_%s%s%s.png" % (m, e, ("_lip%.1f" % LIP) if LIP else "", ("_" + "abc"[k]) if LIP > 0 else "")
                if bb["width"] < 10 or bb["height"] < 10:
                    print("  ! hero 0크기", bb, flush=True)
                    pg.screenshot(path=os.path.join(OUT, name))
                    print("shot", name, flush=True)
                    continue
                pg.screenshot(path=os.path.join(OUT, name),
                              clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": min(bb["width"], 700), "height": min(bb["height"], 820)})
                print("shot", name, flush=True)
            if LIP > 0:
                pg.evaluate("()=>{var v=document.getElementById('rk-vs');if(v)v.removeAttribute('data-st');}")
    ctx.close(); b.close()
    pw.stop()
srv.shutdown()
if errors:
    print("JS ERRORS:", json.dumps(errors, ensure_ascii=False), flush=True)
else:
    print("no js errors", flush=True)
