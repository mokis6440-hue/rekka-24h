#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v650 미리보기 영상 — 작은 레키 입체 관절·상황 모션을 실제 앱 화면 그대로 프레임 촬영해 MP4 로 만든다.
   (Playwright 화면 녹화 대신 프레임을 직접 찍어 정확한 위치·크기로 자른다)
   python3 shoot_v650.py
"""
import functools, http.server, os, socketserver, threading, time, subprocess, glob
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-vs3d"
OUT = "/workspace/shots/v650/frames"
DL = "/workspace/downloads"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(OUT + "/*.png"):
    os.remove(f)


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
            return p.chromium.launch(env=ENV, timeout=45000, args=["--disable-gpu", "--disable-dev-shm-usage"])
        except Exception:
            time.sleep(5)
    raise SystemExit("no browser")


srv, url = serve()
n = 0
with sync_playwright() as p:
    b = launch(p)
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR",
                        )
    pg = ctx.new_page()
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    pg.goto(url, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(4500)
    pg.evaluate("""()=>{
      var g=document.getElementById('rk-gate'); if(g) g.hidden=true;
      document.body.classList.remove('rk-gate-on');
      var v=document.getElementById('rk-vs'); if(v){v.hidden=false; v.classList.add('on');}
      document.body.classList.add('vs-open');
      ['vs-ans','vs-dock','vs-head','vs-hi','vs-modes','vs-camhint','vs-announce','vs-heard','vs-hero-q'].forEach(function(id){
        var e=document.getElementById(id); if(e) e.style.visibility='hidden';
      });
      var obs=new MutationObserver(function(){
        ['vs-announce','vs-heard','vs-hero-q'].forEach(function(id){
          var e=document.getElementById(id); if(e) e.style.visibility='hidden';
        });
        document.querySelectorAll('.rk-toast,#toast,.toast').forEach(function(e){ e.style.visibility='hidden'; });
      });
      obs.observe(document.body,{childList:true,subtree:true});
    }""")
    pg.wait_for_timeout(1500)
    clip = pg.evaluate("""()=>{var e=document.getElementById('vs-hero-in');var r=e.getBoundingClientRect();
        return {x:r["x"]-10,y:r["y"]-10,width:r["width"]+20,height:r["height"]+20}}""")
    clip = {k: max(0, v) for k, v in clip.items()}
    print("clip", clip, flush=True)

    def shoot(ms):
        global n
        end = time.time() + ms / 1000.0
        while time.time() < end:
            pg.screenshot(path="%s/f%04d.png" % (OUT, n), clip=clip)
            n += 1

    # ① 대기 — 숨쉬기·기울기(터치 따라오기)
    pg.mouse.move(120, 180)
    shoot(1400)
    pg.mouse.move(300, 420)
    shoot(1000)
    # ② 인사(손 흔들기)
    pg.evaluate("()=>window.rkLive.play('wave', 9000)")
    shoot(1800)
    # ③ 비 — 물방울이 맺히고, 부르르 털기 → 눈 닦기
    pg.evaluate("()=>{document.getElementById('rk-vs').setAttribute('data-wx','rain'); window.rkLive.play('rest',10);}")
    shoot(2600)
    pg.evaluate("()=>window.rkLive.shake()")
    shoot(1400)
    pg.evaluate("()=>window.rkLive.shake()")
    shoot(1400)
    pg.evaluate("()=>window.rkLive.play('wipe',9000)")
    shoot(2200)
    # ④ 눈 — 목도리 여미기
    pg.evaluate("()=>{document.getElementById('rk-vs').setAttribute('data-wx','snow'); window.rkLive.play('scarf',9000);}")
    shoot(2400)
    # ⑤ 사고·긴급 — 경광등 + 양팔
    pg.evaluate("()=>{document.getElementById('rk-vs').setAttribute('data-wx','clear'); window.rkLive.play('alert',9000);}")
    shoot(2600)
    # ⑥ 요금·견적 설명 — 끄덕이며 손짓
    pg.evaluate("()=>window.rkLive.play('explain',9000)")
    shoot(2400)
    # ⑦ 혼자놀기 — 물구나무
    pg.evaluate("()=>window.rkLive.play('handstand',9000)")
    shoot(2200)
    # ⑧ 마무리 — 다시 인사
    pg.evaluate("()=>window.rkLive.play('wave',9000)")
    shoot(1500)
    ctx.close()
    b.close()
srv.shutdown()
print("frames", n, flush=True)
if n < 10:
    raise SystemExit("too few frames")
mp4 = os.path.join(DL, "레키-입체관절-상황모션-v650.mp4")
cmd = ["ffmpeg", "-y", "-framerate", "10", "-i", OUT + "/f%04d.png",
       "-vf", "scale=960:-2:flags=lanczos", "-c:v", "libx264", "-pix_fmt", "yuv420p",
       "-crf", "20", "-preset", "medium", "-movflags", "+faststart", "-an", mp4]
print(" ".join(cmd), flush=True)
subprocess.run(cmd, check=True)
print("saved", mp4, os.path.getsize(mp4), flush=True)
