#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v655 탐침 — 사장님 동선 그대로(대문 → 메뉴 → [▷ 바로 실행])로 들어간 뒤
   5개 화면을 393×852 에서 열어 겹침·잘림을 재고 스크린샷을 남긴다.
   python3 probe_v655.py [cam now car fare drive ...]"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v655/probe"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

FLOATS = """()=>{
  function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false;
    var r=e.getBoundingClientRect(); return r.width>6&&r.height>6; }
  var out=[];
  ['rk-gate-back','rk-all-mic','rk-stage-bar'].forEach(function(id){
    var e=document.getElementById(id);
    if(vis(e)) out.push({id:id, r:e.getBoundingClientRect().toJSON()});
  });
  var pill=document.getElementById('rkm-pill');
  if(pill&&vis(pill)) [].forEach.call(pill.querySelectorAll('button'),function(b){
    if(vis(b)) out.push({id:'rkm-pill:'+(b.id||b.className), r:b.getBoundingClientRect().toJSON()}); });
  return out;
}"""

OVERLAP = """(floats)=>{
  function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false;
    var r=e.getBoundingClientRect(); return r.width>4&&r.height>4; }
  function inter(a,b){ var x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    var y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    return (x>1&&y>1)? {w:+x.toFixed(1),h:+y.toFixed(1)} : null; }
  var hits=[];
  var sel='a,button,input,select,textarea,[role="button"],[contenteditable="true"]';
  var els=[].slice.call(document.querySelectorAll(sel)).filter(vis);
  var texts=[].slice.call(document.querySelectorAll('p,span,b,li,h1,h2,h3,h4,label,small,em,strong'))
    .filter(function(e){ return vis(e) && e.textContent.trim().length>1 && !e.querySelector('button,a,input'); });
  floats.forEach(function(f){
    var fr={left:f.r.x,top:f.r.y,right:f.r.x+f.r.width,bottom:f.r.y+f.r.height};
    els.forEach(function(e){
      if(e.id===f.id||e.closest('#'+f.id.split(':')[0])) return;
      var r=e.getBoundingClientRect(); var ov=inter(fr,r);
      if(ov&&ov.w>2&&ov.h>2) hits.push({float:f.id,kind:'btn',el:(e.id||e.className||e.tagName).toString().slice(0,36),
        tx:(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().slice(0,28), ov:ov});
    });
    texts.forEach(function(e){
      var r=e.getBoundingClientRect(); var ov=inter(fr,r);
      if(ov&&ov.w>6&&ov.h>6) hits.push({float:f.id,kind:'text',el:(e.className||e.tagName).toString().slice(0,26),
        tx:(e.textContent||'').trim().slice(0,30), ov:ov});
    });
  });
  return hits;
}"""


CLEAN = """()=>{
  document.body.classList.remove('rk-cctv-nav-on','vs-open','rkd-open','fold-open','cr-open','rg-open','rkn-open','cam-open');
  ['cctv-sheet','vision-sheet','guide-sheet','admin-sheet','rk-fleet-sheet','group-loc-sheet','shop-search-sheet',
   'ad-sheet','radio-sheet','install-sheet','rkd-doc','rkd-tax','rkd-card','fold-view','rk-now-sheet',
   'customer-reg-sheet','partner-reg-sheet','cam-sheet','rk-apps','rkm','rk-duo','rk-nc','rk-ol'].forEach(function(id){
     var e=document.getElementById(id); if(e) e.hidden=true; });
  var t=document.getElementById('rk-zoom-tip'); if(t){ t.classList.remove('on'); t.style.display='none'; }
  var m=document.getElementById('rk-all-mic'); if(m){ m.style.display=''; m.hidden=false; }
  var v=document.getElementById('rk-vs'); if(v){ v.hidden=true; v.classList.remove('on'); }
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def main():
    want = sys.argv[1:] or ["cam", "now", "car", "fare", "drive"]
    url = serve()
    errors = []
    with sync_playwright() as p:
        b = None
        for i in range(10):
            try:
                b = p.chromium.launch(env=ENV, args=[
                    "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
                    "--disable-dev-shm-usage"])
                break
            except Exception:
                time.sleep(4)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation"], geolocation={"latitude": 37.3868, "longitude": 126.8637})
        pg = ctx.new_page()
        pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        pg.on("console", lambda m: errors.append("console:" + m.text[:160]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:200]))
        pg.goto(url, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(4000)
        # 사장님 동선: 대문 → 첫 메뉴 → [▷ 바로 실행]  (이때 [< 대문으로] 알약이 뜬다)
        pg.evaluate("()=>{try{window.rkGateShow&&window.rkGateShow()}catch(e){}}")
        pg.wait_for_timeout(600)
        pg.evaluate("(i)=>{var t=document.querySelectorAll('#rk-gate .gt-ch');if(t[i])t[i].click()}", 0)
        pg.wait_for_timeout(1500)
        pg.evaluate("()=>{var b=document.getElementById('rkm-run');if(b)b.click()}")
        pg.wait_for_timeout(2500)
        print("body:", pg.evaluate("()=>document.body.className"), flush=True)
        # 헤드리스 부팅에서는 음성방이 열려 [ 레키 ] 단추가 숨는다 — 사장님 화면과 같이 보이게
        pg.evaluate("""()=>{ var v=document.getElementById('rk-vs'); if(v){v.hidden=true; v.classList.remove('on');}
          document.body.classList.remove('vs-open');
          var m=document.getElementById('rk-all-mic'); if(m){ m.style.display=''; m.hidden=false; } }""")
        pg.wait_for_timeout(300)
        res = {}
        for name in want:
            print("::", name, flush=True)
            pg.evaluate(CLEAN)
            pg.wait_for_timeout(500)
            if name == "cam":
                pg.evaluate("()=>{ try{ rkCamOpen('photo'); }catch(e){} }")
                pg.wait_for_timeout(2600)
            elif name == "now":
                pg.evaluate("()=>{ try{ rkNowOpen(); }catch(e){} }")
                pg.wait_for_timeout(1600)
            elif name == "car":
                pg.evaluate("()=>{ try{ openCustReg(); }catch(e){} }")
                pg.wait_for_timeout(1400)
            elif name == "fare":
                pg.evaluate("""()=>{ try{
                  var sec=document.getElementById('calc-box');
                  var sum=sec?sec.querySelector('summary'):null;
                  if(sum&&window.rkFoldOpen) rkFoldOpen(sum);
                }catch(e){} }""")
                pg.wait_for_timeout(1600)
            elif name == "tax":
                pg.evaluate("()=>{ try{ window.rkTaxOpen(null); }catch(e){} }")
                pg.wait_for_timeout(1500)
            elif name == "drive":
                pg.evaluate("""()=>{ try{
                  var v=document.getElementById('rk-vs'); if(v){v.hidden=false; v.classList.add('on');}
                  document.body.classList.add('vs-open');
                }catch(e){} }""")
                pg.wait_for_timeout(1000)
                pg.evaluate("()=>{ try{ rkDriveOpen(false); }catch(e){} }")
                pg.wait_for_timeout(1400)
                pg.evaluate("()=>{ try{ rkTvNavSplit(); }catch(e){} }")
                pg.wait_for_timeout(2000)
            pg.screenshot(path=OUT + "/%s.png" % name)
            try:
                floats = pg.evaluate(FLOATS)
                hits = pg.evaluate(OVERLAP, floats)
            except Exception as e:
                floats, hits = [], [{"error": str(e)[:120]}]
            res[name] = {"floats": floats, "hits": hits}
            print(json.dumps(res[name], ensure_ascii=False)[:3000], flush=True)
        res["dom"] = pg.evaluate("""()=>{
          function q(s){ return document.querySelector(s); }
          var o={};
          var wm=q('#cam-wm'); o.wm = wm? wm.innerText.replace(/\\n/g,' | ').slice(0,90):null;
          var rad=q('#vt-drv-rad-list');
          if(rad){ o.radKids=rad.children.length; var r=rad.getBoundingClientRect();
            o.rad={h:+r.height.toFixed(1),top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1)};
            var pane=rad.closest('.vs-tv'); if(pane){var pr=pane.getBoundingClientRect();
              o.pane={h:+pr.height.toFixed(1),top:+pr.top.toFixed(1),bottom:+pr.bottom.toFixed(1)};} }
          var pad=q('.vs-tv[data-app="radio"] .vt-pad');
          if(pad) o.pad={sh:pad.scrollHeight, ch:pad.clientHeight};
          var radar=q('#vt-drv-radar');
          if(radar) o.radar={img:radar.querySelectorAll('img').length, html:radar.innerHTML.slice(0,120)};
          var nth=q('#rkn-addr')||q('.rkn-addr'); o.addr=nth?nth.textContent.trim().slice(0,60):null;
          var acc=q('.rkn-acc')||q('[id*=acc]'); o.acc=acc?acc.textContent.trim().slice(0,60):null;
          return o;
        }""")
        print(json.dumps(res["dom"], ensure_ascii=False))
        print("ERRORS:", json.dumps(errors[:6], ensure_ascii=False))
        b.close()


if __name__ == "__main__":
    main()
