import functools, http.server, json, os, socketserver, threading, sys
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
with sync_playwright() as pw:
    br=pw.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"],env=ENV)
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
    pg.wait_for_timeout(7000)
    info = pg.evaluate("""() => {
      const sh = document.getElementById('cctv-sheet');
      let best=null,bestH=0;
      sh.querySelectorAll('*').forEach(el=>{const cs=getComputedStyle(el); if(/(auto|scroll)/.test(cs.overflowY)&&el.scrollHeight>el.clientHeight+4){ if(el.scrollHeight>bestH){best=el;bestH=el.scrollHeight;}}});
      if(best) best.scrollTop=0;
      const R=el=>{if(!el)return null;const b=el.getBoundingClientRect();return {t:+b.top.toFixed(1),b:+b.bottom.toFixed(1),h:+b.height.toFixed(1)};};
      const card=document.querySelector('#cctv-sheet .rg-card');
      const vis=el=>!!el&&getComputedStyle(el).display!=='none';
      const head=card.querySelector('.rg-head'), sub=card.querySelector('.rg-sub'),
            fold=card.querySelector('.cctv-topfold'), foldbtn=card.querySelector('.cctv-topfold-btn'),
            tabs=document.getElementById('cctv-tabs'), room=document.getElementById('cctv-room'),
            grip=document.getElementById('cctv-grip');
      return {scroller:best?best.className||best.id:null, subVis:vis(sub),
        card:R(card), head:R(head), sub:R(sub), fold:R(fold)+' '+ (fold?fold.className:''), foldbtn:R(foldbtn), tabs:R(tabs), room:R(room),
        gapTabsRoom: tabs&&room? +(room.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom).toFixed(1):null,
        gapCardRoom: card&&room? +(room.getBoundingClientRect().top - card.getBoundingClientRect().top).toFixed(1):null};
    }""")
    print(json.dumps(info,ensure_ascii=False,indent=1))
    pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(OUT,TAG+"-20-top.png"))
    print("ERR",errs[:4])
    br.close()
