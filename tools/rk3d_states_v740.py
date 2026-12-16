#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""3D 레키 상태 전환(듣기→말하기→기쁨) 확인 — 영상 클립이 바뀌며 이어지는지."""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = "/workspace/shots/rk3d_states"
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


from playwright.sync_api import sync_playwright
srv, url = serve()
pw = None
for a in range(30):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = None
for a in range(30):
    try:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
                                              "--renderer-process-limit=1", "--autoplay-policy=no-user-gesture-required"])
        break
    except Exception:
        time.sleep(10)
ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
errs = []
pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
pg.goto(url, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(5000)
pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(3500)

bb = pg.evaluate("()=>{var r=document.querySelector('#vs-hero').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")


def shot(name):
    pg.screenshot(path=os.path.join(OUT, name + ".png"),
                  clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
    st = pg.evaluate("()=>{try{return {cur:window.rkRekki3D.cur, live:window.rkRekki3D.live, st:document.getElementById('rk-vs').getAttribute('data-st')}}catch(e){return null}}")
    print(name, json.dumps(st, ensure_ascii=False), flush=True)


shot("1_idle")
# 말하기
pg.evaluate("""()=>{
  var v=document.getElementById('rk-vs');
  v.setAttribute('data-st','answer');
  try{ window.rkVsSub('[ai] 견인 요금은 5km까지 기본 8만원입니다. 바로 출동 도와드릴게요.'); }catch(e){}
  try{ if(window.rkVsHeroImg) window.rkVsHeroImg('answer'); }catch(e){}
}""")
pg.wait_for_timeout(900)
shot("2_speaking_a")
pg.wait_for_timeout(600)
shot("2_speaking_b")
# 기쁨
pg.evaluate("""()=>{
  try{ window.rkVsSub('[ai] 해결 완료! 감사합니다. 안전 운전하세요.'); }catch(e){}
  try{ if(window.rkVsHeroImg) window.rkVsHeroImg('answer'); }catch(e){}
}""")
pg.wait_for_timeout(900)
shot("3_happy")
# 공감
pg.evaluate("""()=>{
  try{ window.rkVsSub('[ai] 교통사고라니 많이 놀라셨겠어요. 걱정 마세요, 바로 출동하겠습니다.'); }catch(e){}
  try{ var v=document.getElementById('rk-vs'); v.setAttribute('data-st','answer'); }catch(e){}
  try{ if(window.rkVsHeroImg) window.rkVsHeroImg('answer'); }catch(e){}
}""")
pg.wait_for_timeout(1200)
shot("3b_empathy")
# 생각
pg.evaluate("()=>{var v=document.getElementById('rk-vs');v.setAttribute('data-st','think');try{if(window.rkVsHeroImg)window.rkVsHeroImg('think')}catch(e){}}")
pg.wait_for_timeout(900)
shot("4_think")
# 다시 대기
pg.evaluate("()=>{var v=document.getElementById('rk-vs');v.setAttribute('data-st','idle');try{if(window.rkVsHeroImg)window.rkVsHeroImg('idle')}catch(e){}}")
pg.wait_for_timeout(900)
shot("5_back_idle")
print("errors", json.dumps(errs[:5], ensure_ascii=False), flush=True)
ctx.close(); b.close(); pw.stop(); srv.shutdown()
