#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v690 미리보기 MP4 — 모바일 393×852 · PC 1280×800
   장면: 평상시 두 단추·크레인 → [회의 모드] 켜짐(쉿·분홍 표지판·살금살금) → 꺼짐 크레인 견인(찰칵·땀·봉·홍조) → 살금살금 걷기
"""
import functools, http.server, os, subprocess, sys, threading, time, glob, shutil
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-crane"
OUT = "/workspace/downloads/v690"
RAW = "/workspace/tmp/v690_video"
os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)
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
        if pg.evaluate(js): return True
        pg.wait_for_timeout(40)
    return False

def record(url, only=""):
    srv, url = serve()
    out = []
    with sync_playwright() as p:
        b = None
        for _ in range(25):
            try:
                b = p.chromium.launch(env=ENV, args=["--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--renderer-process-limit=1"])
                break
            except Exception: time.sleep(3)
        for vp in ({"width":393,"height":852},{"width":1280,"height":800}):
            name = "%dx%d" % (vp["width"], vp["height"])
            if only and only not in name: continue
            for f in glob.glob(RAW + "/" + name + "*"):
                try: os.remove(f)
                except Exception: pass
            ctx = b.new_context(viewport=vp, record_video_dir=RAW, record_video_size={"width":vp["width"],"height":vp["height"]},
                                device_scale_factor=1, is_mobile=vp["width"]<500, has_touch=vp["width"]<500, locale="ko-KR",
                                permissions=["geolocation","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636})
            pg = ctx.new_page()
            pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
            pg.add_init_script("window.__rkSettle=setInterval(function(){var g=document.getElementById('rk-gate');if(!g)return;if(g.classList.contains('rkl-act')){g.classList.remove('rkl-act');var lb=document.querySelector('#rk-gate .rkl-lbub');if(lb)lb.hidden=true;var uc=document.getElementById('rkl-uchar');if(uc)uc.hidden=true;}},200);")
            pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
            pg.goto(url, wait_until="domcontentloaded", timeout=120000)
            pg.wait_for_timeout(6000)
            wait_js(pg, "()=>!!document.getElementById('gt-meet') && !!window.rkCrane690 && !!document.querySelector('#rk-gate .rkd-lane')", 25)
            pg.evaluate("()=>{try{localStorage.setItem('rk_meet_mute_v1','0')}catch(e){};try{window.rkDrive688.park('right')}catch(e){};window.rkLip677&&window.rkLip677.expr('clear');}")
            pg.wait_for_timeout(600)
            pg.evaluate("()=>{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}")
            mb = pg.evaluate("()=>{var e=document.getElementById('gt-meet');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            # ① 회의 모드 ON → 표지판(분홍)·쉿 말풍선·입에 손 + 크레인 견인(무음)
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(300)
            wait_js(pg, "()=>{var d=window.rkDrive688.state();return d.phase==='park' && !window.rkCrane690.state().seq}", 25)
            pg.wait_for_timeout(400)
            # ② 회의 모드 OFF(켜짐→끄기) → 크레인 견인: 찰칵 · 천천히 끌기 · 땀 · 봉 · 홍조
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(300)
            wait_js(pg, "()=>{var d=window.rkDrive688.state();return d.phase==='park' && !window.rkCrane690.state().seq}", 25)
            pg.wait_for_timeout(500)
            # ③ 회의 모드 ON → 살금살금 걷기(앞뒤 바퀴 번갈아 까치발) + 쉿 말풍선
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(500)
            pg.evaluate("()=>{try{window.rkDrive688.park('right');window.rkDrive688.drive('left');}catch(e){}}")
            pg.wait_for_timeout(3600)
            # 다시 오른쪽으로 살금살금
            pg.evaluate("()=>{try{window.rkDrive688.park('right')}catch(e){};window.rkDrive688&&window.rkDrive688.meet(false);}")
            pg.wait_for_timeout(500)
            vid = pg.video.path() if pg.video else None
            ctx.close()
            if vid and os.path.exists(vid):
                dst = RAW + "/" + name + ".webm"
                try: shutil.move(vid, dst)
                except Exception: dst = vid
                mp4 = OUT + "/레키-크레인-회의모드-견인-" + ("mobile-393x852" if vp["width"]<500 else "pc-1280x800") + ".mp4"
                subprocess.run(["ffmpeg","-y","-i",dst,"-vf","fps=30,format=yuv420p","-c:v","libx264","-crf","23","-preset","medium","-movflags","+faststart",mp4], check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                out.append((name, mp4, os.path.exists(mp4)))
                print("video", name, mp4, os.path.exists(mp4), flush=True)
        b.close()
    srv.shutdown()
    return out

if __name__ == "__main__":
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    print(record("", only))
