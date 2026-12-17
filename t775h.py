import functools,http.server,json,os,socketserver,threading,sys
from playwright.sync_api import sync_playwright
BASE=os.path.dirname(os.path.abspath(__file__)); OUT="/workspace/shots/cctv-v775"
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE="live" in sys.argv[1:]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class S(socketserver.ThreadingTCPServer):
    allow_reuse_address=True; daemon_threads=True
if LIVE: URL="https://rekka24h.kr/rekka-24h/index.html"
else:
    srv=S(("127.0.0.1",0),functools.partial(Q,directory=BASE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL="http://127.0.0.1:%d/index.html"%srv.server_address[1]
TAG="live" if LIVE else "local"
DUMP="""() => {
  const C = window.rkCctv || {};
  const items = (C.items||[]).map(i=>i.name);
  const room = window.rkRoomState ? window.rkRoomState() : null;
  const tiles = [...document.querySelectorAll('#cctv-room .rkc-rt')].map(el=>({
    nm:(el.querySelector('.rkc-rt-nm')||{}).textContent, st:(el.querySelector('[data-st]')||{}).textContent,
    vw: el.querySelector('video') ? el.querySelector('video').videoWidth : -1,
    ready: el.querySelector('video') ? el.querySelector('video').readyState : -1}));
  return {point:C.point, itemsN: items.length, items: items.slice(0,6),
    mainName:(document.getElementById('cctv-now-name')||{}).textContent,
    mainV: (document.getElementById('cctv-video')||{}).readyState,
    mainVW: (document.getElementById('cctv-video')||{}).videoWidth,
    camBadge:(document.getElementById('cctv-cam-n')||{}).textContent,
    ringKm:(document.getElementById('cctv-ring-km')||{}).textContent,
    listN:(document.querySelectorAll('#cctv-list .cctv-li, #cctv-list > *').length),
    room, tiles};
}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"],env=ENV)
    ctx=br.new_context(viewport={"width":393,"height":852},locale="ko-KR",timezone_id="Asia/Seoul",device_scale_factor=2,
        geolocation={"latitude":37.3904,"longitude":126.8742},permissions=["geolocation"],has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e: errs.append(str(e)))
    pg.goto(URL,wait_until="domcontentloaded",timeout=60000); pg.wait_for_timeout(5500)
    try:
        l=pg.query_selector('#rkp-later')
        if l and l.is_visible(): l.click(); pg.wait_for_timeout(300)
    except Exception: pass
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(1500)
    for _ in range(30):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")>=4: break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(4000)
    print("BEFORE:", json.dumps(pg.evaluate(DUMP),ensure_ascii=False)[:600], flush=True)
    pg.evaluate("() => { try { rkCctvClose(); } catch(e){} }")
    pg.wait_for_timeout(1200)
    # 돌발 배너 → CCTV 보기 (강남순환도시고속도로 37.46441,126.94361)
    pg.evaluate("""() => { try { rkIncidentOpen({id:'t1',kind:'work',title:'공사 · 1차로',road:'강남순환도시고속도로',lat:37.46441,lng:126.94361,at:Date.now()}); } catch(e){} }""")
    pg.wait_for_timeout(4000)
    pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
    pg.wait_for_timeout(600); pg.screenshot(path=os.path.join(OUT,TAG+"-30-before-fix.png"))
    print("T+4s:", json.dumps(pg.evaluate(DUMP),ensure_ascii=False)[:1200], flush=True)
    pg.wait_for_timeout(9000)
    print("T+13s:", json.dumps(pg.evaluate(DUMP),ensure_ascii=False)[:1200], flush=True)
    pg.screenshot(path=os.path.join(OUT,TAG+"-31-after-13s.png"))
    print("ERR",errs[:5])
    br.close()
