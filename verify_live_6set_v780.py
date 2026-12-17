#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v780 실서버 — 🌐 국적 스위치가 6대 세트(관제·만능카메라·내비·표준요금·동의서·긴급신고) 화면 글씨까지 바꾸는지"""
import functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
LOCAL = "local" in sys.argv[1:]
if LOCAL:
    class _Q(http.server.SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.0"
        def log_message(self, *a):
            pass
    class _T(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True
        request_queue_size = 64
    _srv = _T(("127.0.0.1", 0), functools.partial(_Q, directory=BASE))
    threading.Thread(target=_srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % _srv.server_address[1]
else:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
OUT = "/workspace/shots/pub-v780"
os.makedirs(OUT, exist_ok=True)

TESTS = [
    ("camera", "#cam-sheet", "()=>{try{ if(window.rkCamOpen) window.rkCamOpen('photo'); return 1 }catch(e){return 0}}"),
    ("calc", "#calc-box", "()=>{try{ if(window.openCalc) window.openCalc(); return 1 }catch(e){return 0}}"),
    ("consent", "#consent-box", "()=>{try{ if(window.openConsent) window.openConsent(); return 1 }catch(e){return 0}}"),
    ("navi", "#navi-sheet", "()=>{try{ if(window.openNaviSheet) window.openNaviSheet(); return 1 }catch(e){return 0}}"),
    ("sos", "#call-ask", "()=>{try{ if(window.openCallAsk) window.openCallAsk(); return 1 }catch(e){return 0}}"),
]
CLOSE = "()=>{ try{ if(window.rkCamClose) window.rkCamClose(); }catch(e){} try{ closeCalc&&closeCalc() }catch(e){} try{ closeConsent&&closeConsent() }catch(e){} try{ closeNavi&&closeNavi() }catch(e){} try{ closeCallAsk&&closeCallAsk() }catch(e){} try{ if(window.rkCloseAll) window.rkCloseAll(); }catch(e){} }"

with sync_playwright() as p:
    br = None
    for i in range(8):
        try:
            br = p.chromium.launch(args=["--no-sandbox", "--disable-gpu", "--renderer-process-limit=1", "--disable-dev-shm-usage"])
            break
        except Exception as e:
            print("retry", i, str(e)[:50], flush=True)
            time.sleep(20)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         geolocation={"latitude": 37.3868, "longitude": 126.8636},
                         permissions=["geolocation"], locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5200)
    pg.evaluate("()=>{try{const d=document.getElementById('rk-perm');if(d) d.remove()}catch(e){}}")
    for _ in range(20):
        if pg.evaluate("()=>!!window.RK_PUB"):
            break
        pg.wait_for_timeout(400)
    pg.evaluate("()=>window.RK_PUB.setLang('en')")
    pg.wait_for_timeout(1200)
    for name, sel, call in TESTS:
        opened = pg.evaluate(call)
        pg.wait_for_timeout(2600)
        info = pg.evaluate("""(sel)=>{let host=null; for(const s of sel.split(',')){const e=document.querySelector(s.trim());
              if(e && !e.hidden && e.getBoundingClientRect().height>80){host=e;break;}}
            if(!host){const vis=[...document.querySelectorAll('div[role=dialog],section')].filter(e=>{
              const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
              return !e.hidden && cs.display!=='none' && r.width>300 && r.height>300 && r.top<300;});
              host=vis[vis.length-1]||document.body;}
            const t=host.innerText||'';
            const ko=(t.match(/[가-힣]/g)||[]).length, en=(t.match(/[A-Za-z]/g)||[]).length;
            return {ko:ko, en:en, head:t.replace(/\\s+/g,' ').slice(0,110)};}""", sel)
        print("%-8s opened=%s ko=%d en=%d | %s" % (name, opened, info["ko"], info["en"], info["head"]), flush=True)
        pg.screenshot(path=os.path.join(OUT, "live-6set-%s.png" % name))
        pg.evaluate(CLOSE)
        pg.wait_for_timeout(700)
    br.close()
