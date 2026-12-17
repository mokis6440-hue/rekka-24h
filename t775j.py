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
M="""() => {
  const R=el=>{if(!el)return null;const b=el.getBoundingClientRect();return {l:+b.left.toFixed(1),t:+b.top.toFixed(1),r:+b.right.toFixed(1),b:+b.bottom.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1)};};
  const out=(a,b,pad)=> (a.l < b.l-pad)||(a.r > b.r+pad)||(a.t < b.t-pad)||(a.b > b.b+pad);
  const vids=[...document.querySelectorAll('#cctv-sheet video')].filter(v=>v.videoWidth).map(v=>{const b=v.getBoundingClientRect();
    return {id:v.id||v.className, ar:+(v.videoWidth/v.videoHeight).toFixed(3), far:+(b.width/b.height).toFixed(3), crop:+(1-Math.min((b.width/b.height)/(v.videoWidth/v.videoHeight),(v.videoWidth/v.videoHeight)/(b.width/b.height))).toFixed(3)};});
  const st=document.getElementById('cctv-stage'), stR=R(st);
  if(!st) return {vids, stage:null, stageKids:[], tiles:[], mapKids:[], vw:innerWidth};
  const stageKids=[...st.children].filter(e=>getComputedStyle(e).display!=='none' && !e.hidden).map(e=>({c:(e.id||e.className).toString().slice(0,28), r:R(e), cut: out(R(e), stR, 1)}));
  const tiles=[...document.querySelectorAll('#cctv-room .rkc-rt')].map(t=>{const tr=R(t);
    const kids=[...t.children].filter(e=>getComputedStyle(e).display!=='none'&&!e.hidden).map(e=>({c:(e.className||e.id).toString().slice(0,24), cut: out(R(e), tr, 1)}));
    const nm=t.querySelector('.rkc-rt-nm'), rd=t.querySelector('.rkc-rt-road');
    return {name:(nm||{}).textContent, nameClipped: nm? nm.scrollWidth > nm.clientWidth+1 : null,
      roadClipped: rd && !rd.hidden ? rd.scrollWidth > rd.clientWidth+1 : null, kids};});
  const map=document.getElementById('cctv-map'), mr=R(map);
  const mapKids=map?[...map.children].filter(e=>getComputedStyle(e).display!=='none'&&!e.hidden).map(e=>({c:(e.id||e.className).toString().slice(0,26), cut: out(R(e), mr, 1)})):[];
  const card=document.querySelector('#cctv-sheet .rg-card');
  return {vids, stage:stR, stageKids, tiles, mapKids, card:R(card), vw:innerWidth};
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
    for _ in range(25):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")>=4: break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(12000)
    d=pg.evaluate(M)
    print("VIDS:",json.dumps(d["vids"],ensure_ascii=False))
    print("CUT stage:",[k for k in d["stageKids"] if k["cut"]])
    print("CUT tiles:",[[k for k in t["kids"] if k["cut"]] for t in d["tiles"]])
    print("TILE names:",[(t["name"],t["nameClipped"],t["roadClipped"]) for t in d["tiles"]])
    print("CUT map:",[k for k in d["mapKids"] if k["cut"]])
    print("ERR",errs[:4])
    pg.screenshot(path=os.path.join(OUT,TAG+"-40-fit.png"))
    br.close()
