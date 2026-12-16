#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v655 검증 — 사장님 지적 5개 화면 겹침 0건 · 상담방 자동 인사/듣기 · 1·2·3 단추
   · 세금계산서 서식표(상단 꽉 차게·스크롤 0) · 메뉴 [바로 실행] 레키 입장 연출
   python3 verify_v655.py [local]
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v655"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

CLEAN = """()=>{
  document.body.classList.remove('rk-cctv-nav-on','vs-open','rkd-open','fold-open','cr-open','rg-open','rkn-open','cam-open');
  ['cctv-sheet','vision-sheet','guide-sheet','admin-sheet','rk-fleet-sheet','group-loc-sheet','shop-search-sheet',
   'ad-sheet','radio-sheet','install-sheet','rkd-doc','rkd-tax','rkd-card','fold-view','rk-now-sheet',
   'customer-reg-sheet','partner-reg-sheet','cam-sheet','rk-apps','rkm','rk-duo','rk-nc','rk-ol','rkd-scan'].forEach(function(id){
     var e=document.getElementById(id); if(e) e.hidden=true; });
  var t=document.getElementById('rk-zoom-tip'); if(t){ t.classList.remove('on'); t.style.display='none'; }
  var m=document.getElementById('rk-all-mic'); if(m){ m.style.display=''; m.hidden=false; }
  var v=document.getElementById('rk-vs'); if(v){ v.hidden=true; v.classList.remove('on'); }
}"""

FLOATS = """()=>{
  function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false;
    var r=e.getBoundingClientRect(); return r.width>6&&r.height>6; }
  var out=[];
  ['rk-gate-back','rk-all-mic'].forEach(function(id){
    var e=document.getElementById(id);
    if(vis(e)) out.push({id:id, r:e.getBoundingClientRect().toJSON()});
  });
  return out;
}"""

OVERLAP = """(floats)=>{
  /* 진짜 겹침 = 그 자리에 「맨 위로 보이는 것」이 다른 글씨·단추일 때 (잘려 안 보이는 것은 빼고) */
  function name(e){ if(!e) return ''; return (e.id||e.className||e.tagName||'').toString().slice(0,36); }
  function textOf(e){ if(!e) return ''; return (e.textContent||e.value||e.getAttribute('aria-label')||e.placeholder||'').trim().slice(0,26); }
  function interactive(e){ if(!e||!e.tagName) return false;
    return /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) || e.getAttribute('role')==='button'; }
  function texty(e){ if(!e||!e.tagName) return false;
    return /^(P|SPAN|B|LI|H1|H2|H3|H4|LABEL|SMALL|EM|STRONG|TD|TH|I)$/.test(e.tagName) && (e.textContent||'').trim().length>1; }
  var hits=[];
  floats.forEach(function(f){
    var r=f.r, own=document.getElementById(f.id);
    var seen={}, oldPE=null;
    /* 단추 자신은 잠시 '손이 통하지 않게' 해 두고 그 뒤에 무엇이 있는지 본다 */
    if(own){ oldPE=own.style.pointerEvents; own.style.pointerEvents='none'; }
    for (var gx=1; gx<=4; gx++) for (var gy=1; gy<=3; gy++) {
      var x=r.x+r.width*gx/5, y=r.y+r.height*gy/4;
      var el=document.elementFromPoint(x,y);
      if(!el) continue;
      if(el===own||(own&&own.contains(el))) continue;
      if(el.closest&&el.closest('#'+f.id)) continue;
      if(!(interactive(el)||texty(el))) continue;
      var k=name(el)+'|'+textOf(el);
      if(seen[k]) continue; seen[k]=1;
      hits.push({float:f.id, kind: interactive(el)?'btn':'text', el:name(el), tx:textOf(el)});
    }
    if(own){ own.style.pointerEvents=oldPE||''; }
  });
  return hits;
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def main():
    url = serve()
    res = {"fails": [], "checks": {}, "console_error": [], "pageerror": []}
    with sync_playwright() as p:
        b = None
        for i in range(10):
            try:
                b = p.chromium.launch(env=ENV, args=[
                    "--disable-dev-shm-usage", "--use-fake-ui-for-media-stream",
                    "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
                break
            except Exception:
                time.sleep(4)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8637})
        pg = ctx.new_page()
        pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        pg.on("console", lambda m: res["console_error"].append(m.text[:200]) if m.type == "error"
              and "ERR_FAILED" not in m.text and "net::" not in m.text else None)
        pg.on("pageerror", lambda e: res["pageerror"].append(str(e)[:300]))
        pg.goto(url, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(4200)

        # ── ① 상담방: 자동 인사 → 자동 듣기 · 1·2·3 단추 ─────────────────
        pg.evaluate("""()=>{ window.__greet=0; window.__mic=0;
          var sp=window.rkVsSpeak; if(sp) window.rkVsSpeak=function(t){ window.__greet++; window.__gt=String(t||'').slice(0,60); return sp.apply(this,arguments); };
          var mt=window.rkVsMicTap; if(mt) window.rkVsMicTap=function(){ window.__mic++; return mt.apply(this,arguments); };
          var rs=window.rkRtStart; if(rs) window.rkRtStart=function(){ window.__mic++; return rs.apply(this,arguments); }; }""")
        pg.evaluate("()=>{ try{ window.rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(600)
        steps = pg.evaluate("""()=>{ var s1=document.getElementById('vt-s1'),s3=document.getElementById('vt-s3');
          return {ok:!!(s1&&s3), role:s1?s1.getAttribute('role'):null,
                  labels:[s1&&s1.textContent.trim(), document.getElementById('vt-s2')&&document.getElementById('vt-s2').textContent.trim(), s3&&s3.textContent.trim()]}; }""")
        pg.wait_for_timeout(5200)
        greet = pg.evaluate("()=>({greet:window.__greet, txt:window.__gt||'', mic:window.__mic})")
        res["checks"]["vs_greet"] = dict(steps, **greet)
        if not steps["ok"]:
            res["fails"].append("상담방 1·2·3 단추 없음")
        if greet["greet"] < 1:
            res["fails"].append("상담방 진입 인사가 나가지 않음")
        if greet["mic"] < 1:
            res["fails"].append("인사 뒤 자동 듣기(마이크)가 안 켜짐")
        # 1 말하기 단추가 진짜 누를 수 있는지
        pg.evaluate("()=>{ window.__mic=0; var s1=document.getElementById('vt-s1'); if(s1) s1.click(); }")
        pg.wait_for_timeout(700)
        mic2 = pg.evaluate("()=>window.__mic")
        res["checks"]["vs_step_click"] = mic2
        if mic2 < 1:
            res["fails"].append("1 말하기 단추를 눌러도 마이크가 안 켜짐")
        pg.screenshot(path=OUT + "/vs_room.png")
        pg.evaluate("()=>{ try{ if(window.rkVsEnd) rkVsEnd(); var v=document.getElementById('rk-vs'); if(v){v.hidden=true; v.classList.remove('on');} document.body.classList.remove('vs-open'); }catch(e){} }")
        pg.wait_for_timeout(600)

        # ── ② 다섯 화면: 겹침 0건 ───────────────────────────────────────
        screens = [
            ("cam", "()=>{ try{ rkCamOpen('photo'); }catch(e){} }", 2600),
            ("now", "()=>{ try{ rkNowOpen(); }catch(e){} }", 1600),
            ("car", "()=>{ try{ openCustReg(); }catch(e){} }", 1400),
            ("fare", "()=>{ try{ var sec=document.getElementById('calc-box'); var s=sec&&sec.querySelector('summary'); if(s&&window.rkFoldOpen) rkFoldOpen(s); }catch(e){} }", 1600),
            ("tax", "()=>{ try{ window.rkTaxOpen(null); }catch(e){} }", 1600),
        ]
        for name, js, wait in screens:
            pg.evaluate(CLEAN)
            pg.wait_for_timeout(400)
            pg.evaluate(js)
            pg.wait_for_timeout(wait)
            pg.screenshot(path=OUT + "/%s.png" % name)
            floats = pg.evaluate(FLOATS)
            hits = pg.evaluate(OVERLAP, floats)
            res["checks"]["overlap_" + name] = hits
            if hits:
                res["fails"].append("%s 화면 겹침 %d건" % (name, len(hits)))

        # 세금계산서: 상단 꽉 참 · 스크롤 0 · 공급자/공급받는자 박스
        tax = pg.evaluate("""()=>{ var d=document.getElementById('rkd-tax'); var c=d&&d.querySelector('.rkd-card');
          var bd=document.getElementById('rkd-tax-body');
          return {cardTop: c?Math.round(c.getBoundingClientRect().top):null,
            cardH: c?Math.round(c.getBoundingClientRect().height):null,
            scroll: bd?bd.scrollTop:null,
            sup:!!document.querySelector('.txf-party.sup'), buy:!!document.querySelector('.txf-party.buy'),
            cert:!!document.getElementById('rkd-cert'),
            fields: document.querySelectorAll('#rkd-tax [id^=rkd-tx-]').length}; }""")
        res["checks"]["tax"] = tax
        if tax["cardTop"] not in (0, None):
            res["fails"].append("세금계산서 창이 위에서부터 차지 않음(top=%s)" % tax["cardTop"])
        if tax["scroll"] not in (0, None):
            res["fails"].append("세금계산서 스크롤이 맨 위가 아님(%s)" % tax["scroll"])
        if not (tax["sup"] and tax["buy"]):
            res["fails"].append("세금계산서 공급자/공급받는자 박스 없음")

        # ── ③ 메뉴 [바로 실행] 레키 입장 연출 ──────────────────────────
        pg.evaluate(CLEAN)
        pg.evaluate("()=>{ try{ window.rkGateShow(); }catch(e){} }")
        pg.wait_for_timeout(700)
        pg.evaluate("(i)=>{var t=document.querySelectorAll('#rk-gate .gt-ch');if(t[i])t[i].click()}", 0)
        pg.wait_for_timeout(1200)
        pg.evaluate("()=>{var b=document.getElementById('rkm-run');if(b)b.click()}")
        frames = []
        marks=[200, 500, 800, 1100, 1400, 1700, 2000]
        for i, ms in enumerate(marks):
            pg.wait_for_timeout(ms if i == 0 else ms - marks[i - 1])
            pg.screenshot(path=OUT + "/intro_%d.png" % i)
            frames.append(pg.evaluate("""()=>{ var el=document.querySelector('#rk-intro .rki-lekki');
              if(!el) return null; var r=el.getBoundingClientRect(); var cs=getComputedStyle(el);
              return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), w:Math.round(r.width), op:+(Number(cs.opacity)).toFixed(2)}; }"""))
        res["checks"]["intro_frames"] = frames
        seen = [f for f in frames if f]
        if len(seen) < 2:
            res["fails"].append("레키 입장 연출이 화면에 안 나타남")
        else:
            if not (seen[0]["w"] > seen[-1]["w"]):
                res["fails"].append("레키가 작아지며 내려가지 않음")
            if not (seen[-1]["x"] > seen[0]["x"]):
                res["fails"].append("레키가 오른쪽 아래로 날아가지 않음")

        # ── ④ 손글씨 창 ────────────────────────────────────────────────
        pg.evaluate(CLEAN)
        pg.evaluate("()=>{ try{ window.rkDocScan('note'); }catch(e){} }")
        pg.wait_for_timeout(900)
        scan = pg.evaluate("""()=>{ var d=document.getElementById('rkd-scan');
          return {open:!!(d&&!d.hidden), fill:document.querySelectorAll('#rkd-scan [data-fill]').length,
                  copy:!!document.getElementById('rkscan-copy')}; }""")
        res["checks"]["docscan"] = scan
        if not scan["open"]:
            res["fails"].append("손글씨 창이 안 열림")
        pg.screenshot(path=OUT + "/docscan.png")

        res["pageerror"] = res["pageerror"][:6]
        b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1)[:6000])
    print("\n=== FAILS:", len(res["fails"]))
    for f in res["fails"]:
        print(" -", f)
    sys.exit(1 if res["fails"] else 0)


if __name__ == "__main__":
    main()
