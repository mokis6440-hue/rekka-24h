#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v690 검증 — 크레인으로 [회의 모드] 견인(슬로우모드) · 크레인 상시 가동 · 두 단추 항상 노출
     · 땀방울 → 봉 구름 → 얼굴 홍조 · 회의 모드 살금살금·쉿 말풍선·작은 효과음
   python3 verify_v690.py [local|live]
"""
import functools, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v690"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]

SAMPLE = r"""()=>{
  var g=document.getElementById('rk-gate'); if(!g) return null;
  function R(e){ if(!e) return null; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return null; var b=e.getBoundingClientRect(); if(!b.width||!b.height) return null; return {x:Math.round(b.x*10)/10,y:Math.round(b.y*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
  function Rforce(e){ if(!e) return null; var b=e.getBoundingClientRect(); if(!b.width||!b.height) return null; return {x:Math.round(b.x*10)/10,y:Math.round(b.y*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
  var boxes={};
  function add(k,sel,force){ var e=g.querySelector(sel); if(!e) e=document.getElementById(sel.replace('#','')); var r=force?Rforce(e):R(e); if(r) boxes[k]=r; }
  add('tx-b','.gt-hello .rkd-tx b'); add('tx-em','.gt-hello .rkd-tx em');
  add('wstate','.gt-hello .rkl-wstate'); add('say','#gt-hello-say'); add('meet','#gt-meet');
  add('lbub','.gt-hello .rkl-lbub'); add('uchar','.gt-hello .rkl-uchar'); add('sub','.gt-hello .rkl-sub');
  var shh=document.getElementById('rkc-shh'); if(shh && !shh.hidden) boxes['shh']=Rforce(shh);
  var sign=document.getElementById('rkc-sign'); if(sign && +getComputedStyle(sign).opacity>0.5) boxes['sign']=Rforce(sign);
  var rk=g.querySelector('#gt-rk'); var crane=g.querySelector('.rk-crane'); var hook=g.querySelector('.rkc-hook');
  var extra={rk:Rforce(rk), crane:Rforce(crane)};
  if(hook && hook.classList.contains('on')) extra.hook=Rforce(hook);
  var st=window.rkDrive688?window.rkDrive688.state():null;
  var cr=window.rkCrane690?window.rkCrane690.state():null;
  var clipped={};
  ['.gt-hello .rkd-tx b','.gt-hello .rkd-tx em','.gt-hello .rkl-wstate'].forEach(function(s){var e=g.querySelector(s); if(e && getComputedStyle(e).display!=='none'){ clipped[s] = (e.scrollWidth > e.clientWidth+1) || (e.scrollHeight > e.clientHeight+1); }});
  return {boxes:boxes, extra:extra, st:st, cr:cr, clipped:clipped, act:g.classList.contains('rkl-act')};
}"""

def overlap(a, b):
    if not a or not b: return 0
    w = min(a["x"]+a["w"], b["x"]+b["w"]) - max(a["x"], b["x"])
    h = min(a["y"]+a["h"], b["y"]+b["h"]) - max(a["y"], b["y"])
    return round(max(0, w) * max(0, h), 1)

TEXTKEYS = ("tx-b","tx-em","wstate","say","meet","lbub","uchar","sub")

def analyse(s):
    out = {"pairs": {}, "text_text": 0, "text_extra": 0, "clipped": s.get("clipped"), "act": s.get("act")}
    bx = s["boxes"]; ex = s["extra"]
    keys = list(bx.keys())
    for i in range(len(keys)):
        for j in range(i+1, len(keys)):
            a, b = keys[i], keys[j]
            if (a in TEXTKEYS) and (b in TEXTKEYS):
                v = overlap(bx[a], bx[b])
                if v > 0: out["pairs"][a+"|"+b] = v
                out["text_text"] = max(out["text_text"], v)
    for k in TEXTKEYS:
        if k not in bx: continue
        for ek, ev in list(ex.items()) + ([("shh", bx["shh"])] if "shh" in bx else []) + ([("sign", bx["sign"])] if "sign" in bx else []):
            v = overlap(bx[k], ev)
            if v > 0: out["pairs"][k+"|"+ek] = v
            out["text_extra"] = max(out["text_extra"], v)
    # sign vs mask art (should not cover leki)
    if "sign" in bx and ex.get("rk"):
        out["sign_rk"] = overlap(bx["sign"], ex["rk"])
    if "shh" in bx and ex.get("rk"):
        out["shh_rk"] = overlap(bx["shh"], ex["rk"])
    out["phase"] = (s.get("st") or {}).get("phase")
    out["prog"] = (s.get("st") or {}).get("prog")
    out["x"] = (s.get("st") or {}).get("xf")
    return out

def hold(pg, on): pg.evaluate("(on)=>{try{window.rkDrive688&&window.rkDrive688.hold(on);window.rkCrane690&&window.rkCrane690.hold(on);}catch(e){}}", on)

def wait_state(pg, js, timeout=20):
    t0 = time.time()
    while time.time()-t0 < timeout:
        s = pg.evaluate(js)
        if s: return s
        pg.wait_for_timeout(30)
    return None

def run(url, tag):
    report = {"tag": tag, "views": {}, "errors": [], "console": []}
    with sync_playwright() as p:
        b = None
        for _try in range(25):
            try:
                b = p.chromium.launch(env=ENV, args=["--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--renderer-process-limit=1"])
                break
            except Exception as _e:
                time.sleep(4)
        if b is None: raise RuntimeError("chromium launch failed")
        for vp in ({"width":393,"height":852}, {"width":1280,"height":800}):
            name = "%dx%d" % (vp["width"], vp["height"])
            ctx = b.new_context(viewport=vp, device_scale_factor=2 if vp["width"]<500 else 1,
                                is_mobile=vp["width"]<500, has_touch=vp["width"]<500, locale="ko-KR",
                                permissions=["geolocation","microphone"],
                                geolocation={"latitude":37.3345,"longitude":126.8636})
            pg = ctx.new_page()
            pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
            pg.add_init_script("window.__rkSettle=setInterval(function(){var g=document.getElementById('rk-gate');if(!g)return;"
                               "if(g.classList.contains('rkl-act')&&!window.__rkKeepAct){g.classList.remove('rkl-act');"
                               "var lb=document.querySelector('#rk-gate .rkl-lbub');if(lb)lb.hidden=true;"
                               "var uc=document.getElementById('rkl-uchar');if(uc)uc.hidden=true;}},200);")
            errs, cerr = [], []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: cerr.append(m.text) if m.type=="error" and "Failed to load resource" not in m.text else None)
            if mode == "local":
                pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
            pg.goto(url, wait_until="domcontentloaded", timeout=120000)
            pg.wait_for_timeout(6500)
            ok = wait_state(pg, "()=>!!document.getElementById('gt-meet') && !!document.getElementById('gt-hello-say') && !!document.querySelector('#rk-gate .rkd-lane') && !!window.rkCrane690 && !!window.rkDrive688", timeout=30)
            if not ok:
                pg.reload(wait_until="domcontentloaded", timeout=120000)
                pg.wait_for_timeout(6000)
                wait_state(pg, "()=>!!document.getElementById('gt-meet') && !!document.getElementById('gt-hello-say') && !!document.querySelector('#rk-gate .rkd-lane') && !!window.rkCrane690 && !!window.rkDrive688", timeout=30)
            pg.evaluate("()=>{try{localStorage.setItem('rk_meet_mute_v1','0')}catch(e){};try{window.rkDrive688.park('right')}catch(e){};window.rkLip677&&window.rkLip677.expr('clear');}")
            pg.wait_for_timeout(500)
            R = {"viewport": name, "shots": [], "samples": [], "errors": []}

            def shot(tag2, full=False):
                path = f"{OUT}/v690-{'-'.join([tag,name,tag2])}.png"
                for _t in range(5):
                    try:
                        if full: pg.screenshot(path=path)
                        else: pg.locator("#rk-gate .gt-hello").screenshot(path=path)
                        break
                    except Exception as _se:
                        time.sleep(1.5)
                R["shots"].append(path)
                return path

            def sample_now():
                s = pg.evaluate(SAMPLE)
                if s:
                    a = analyse(s)
                    R["samples"].append(a)
                    if (a.get("sign_rk") or 0) > R.get("worst_sign_rk_so_far", 0):
                        R["worst_sign_rk_so_far"] = a["sign_rk"]
                        R["worst_sign_rk_detail"] = {"phase": a["phase"], "prog": a["prog"], "x": a["x"], "sign": s["boxes"].get("sign"), "rk": s["extra"].get("rk"), "shake": s["boxes"].get("shh")}

            # ── ① 기본(두 단추 노출 · 크레인 상시) ─────────────────────────
            R["say"] = pg.evaluate("()=>{var e=document.getElementById('gt-hello-say');var b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height),getComputedStyle(e).display]}")
            R["meetbtn"] = pg.evaluate("()=>{var e=document.getElementById('gt-meet');var b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height),getComputedStyle(e).display]}")
            R["rkdmeet_disp"] = pg.evaluate("()=>{var e=document.getElementById('rkd-meet');return e?getComputedStyle(e).display:null}")
            R["crane_anim_gate"] = pg.evaluate("()=>{var c=document.querySelector('#rk-gate .rk-crane');return c?getComputedStyle(c).animationName:null}")
            shot("01-normal")
            sample_now()
            # 크레인 각도가 실제로 크게 움직이는지 — 1.4초 사이 transform 비교
            tr1 = pg.evaluate("()=>getComputedStyle(document.querySelector('#rk-gate .rk-crane')).transform")
            pg.wait_for_timeout(1400)
            tr2 = pg.evaluate("()=>getComputedStyle(document.querySelector('#rk-gate .rk-crane')).transform")
            R["crane_moves"] = (tr1 != tr2, tr1[:40], tr2[:40])

            # ── ② 견인 전체 장면 견본(접점 · 락 · 견인 · 땀 · 봉 · 홍조 · 풀기) ─
            pg.evaluate("()=>{document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}")
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(300)
            pg.evaluate("()=>{window.rkDrive688.tow('left')}")
            moments = [
              ("hitch", lambda s: s["d"]["phase"]=="hitch" and s["d"]["prog"]>=0.76),
              ("latch", lambda s: s["c"]["latched"] and s["d"]["phase"]=="hitch" and s["d"]["prog"]>=0.93),
              ("tow-start", lambda s: s["d"]["phase"]=="tow" and s["d"]["prog"]>=0.10),
              ("tow-sweat", lambda s: s["d"]["phase"]=="tow" and s["d"]["prog"]>=0.30),
              ("tow-fart", lambda s: s["d"]["phase"]=="tow" and s["c"]["fart"] and s["d"]["prog"]>=0.56),
              ("tow-blush", lambda s: s["c"]["blush"] and s["d"]["phase"] in ("tow","unhitch")),
              ("unhook", lambda s: s["d"]["phase"]=="unhitch" and s["d"]["prog"]>=0.2),
            ]
            R["moments"] = {}
            for key, cond in moments:
                # 밖에서 조건을 폴링
                t0 = time.time(); got = None
                while time.time()-t0 < 22:
                    s = pg.evaluate("()=>({d:window.rkDrive688.state(),c:window.rkCrane690.state()})")
                    if cond(s): got = s; break
                    pg.wait_for_timeout(30)
                if not got:
                    R["moments"][key] = "MISSED"; continue
                hold(pg, True)
                if key == "tow-fart":
                    pg.evaluate("()=>{var rk=document.querySelector('#gt-rk');rk.classList.remove('rkc-farting');void rk.offsetWidth;rk.classList.add('rkc-farting');}")
                    pg.wait_for_timeout(420)
                if key == "tow-blush":
                    pg.evaluate("()=>{window.rkLip677&&window.rkLip677.expr('blush',5000);}")
                    pg.wait_for_timeout(450)
                if key == "tow-sweat": pg.wait_for_timeout(500)
                shot("02-" + key)
                if key in ("tow-fart","tow-blush","tow-sweat"): shot("02-" + key + "-full", full=True)
                R["moments"][key] = {
                    "phase": got["d"]["phase"], "prog": got["d"]["prog"], "x": got["d"]["xf"],
                    "latched": got["c"]["latched"], "fart": got["c"]["fart"], "blush": got["c"]["blush"],
                    "sweating": pg.evaluate("()=>document.querySelector('#gt-rk').classList.contains('rkc-sweating')"),
                    "audio": got["c"]["audio"]["log"],
                }
                sample_now()
                hold(pg, False)
            # 시퀀스 종료 대기
            wait_state(pg, "()=>{var d=window.rkDrive688.state();return d.phase==='park' && !window.rkCrane690.state().seq}", timeout=12)
            R["audio_log_after_tow"] = pg.evaluate("()=>window.rkCrane690.state().audio.log")
            R["seq_end_ok"] = pg.evaluate("()=>{var d=window.rkDrive688.state();return d.phase==='park' && !window.rkCrane690.state().seq}")

            # ── ③ 표정·주행 상태 겹침 (normal patrol bits) ─────────────────
            for k in ("shy","eyes","admin","wink","crane"):
                pg.evaluate("(k)=>{window.rkDrive688.park('right');window.rkDrive688.bit(k);}", k)
                pg.wait_for_timeout(350)
                sample_now()
            pg.evaluate("()=>{window.rkDrive688.park('right');window.rkDrive688.drive('left')}")
            pg.wait_for_timeout(700); sample_now(); shot("03-drive")
            pg.wait_for_timeout(1800); sample_now()
            # 말풍선(act) 상태
            pg.evaluate("""()=>{var g=document.getElementById('rk-gate');g.classList.add('rkl-act');
              var lb=document.querySelector('#rk-gate .rkl-lbub'); if(lb){lb.hidden=false;lb.innerHTML='<em>네.</em> 레키가 듣고 있어요. 무엇이든 말씀만 하세요 — 편하게 이야기해 주셔도 됩니다.';}}""")
            pg.wait_for_timeout(400); sample_now(); shot("04-act")
            pg.evaluate("()=>{var g=document.getElementById('rk-gate');g.classList.remove('rkl-act');var lb=document.querySelector('#rk-gate .rkl-lbub');if(lb)lb.hidden=true;}")
            pg.wait_for_timeout(200)

            # ── ④ [회의 모드] 켜짐 — 살금살금 · 쉿 말풍선 · 입에 손 · 무음 ──
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(200)
            mb = pg.evaluate("()=>{var e=document.getElementById('gt-meet');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            log_before_on = pg.evaluate("()=>window.rkCrane690.state().audio.log.length")
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(900)
            R["meet_on"] = pg.evaluate("""()=>{var g=document.getElementById('rk-gate');var gm=document.getElementById('gt-meet');var shh=document.getElementById('rkc-shh');
              var wf=document.querySelector('#rk-gate .rk-face-fx .rk-wheel.f');var wr=document.querySelector('#rk-gate .rk-face-fx .rk-wheel.r');
              return {ls:localStorage.getItem('rk_meet_mute_v1'), aria:gm.getAttribute('aria-pressed'), on:gm.getAttribute('data-on'), tx:gm.innerText.trim(),
                shh:!shh.hidden, shhTx:shh.innerText.trim(), sneak:g.classList.contains('rkc-sneak'),
                wheelF:wf?getComputedStyle(wf).animationName:null, wheelR:wr?getComputedStyle(wr).animationName:null,
                gest:window.rkLive&&window.rkLive.state?window.rkLive.state().gest:null};}""")
            shot("05-meet-on")
            sample_now()
            # 무음 확인 — 켜진 상태에서 견인이 시작돼도 효과음 로그가 늘지 않아야 한다
            wait_state(pg, "()=>window.rkCrane690.state().latched", timeout=8)
            R["meet_on_latched_silent"] = (pg.evaluate("()=>window.rkCrane690.state().audio.log.length") == log_before_on)
            # 살금살금 걷기 — 회의 모드에서 drive 가 느리고 바퀴가 번갈아 뜬다
            wait_state(pg, "()=>{var d=window.rkDrive688.state();return !window.rkCrane690.state().seq && d.phase==='park'}", timeout=14)
            pg.evaluate("()=>{window.rkDrive688.park('right');window.rkDrive688.drive('left')}")
            pg.wait_for_timeout(1200)
            R["sneak_drive"] = pg.evaluate("()=>{var d=window.rkDrive688.state();return {phase:d.phase, dur:d.dur, sneak:document.getElementById('rk-gate').classList.contains('rkc-sneak')}}")
            shot("06-sneak-drive"); sample_now()
            # 견인 중에 [회의 모드] 클릭 → 꺼짐 + 계속 정상 동작
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(400)
            pg.evaluate("()=>{window.rkDrive688.tow('left')}")
            wait_state(pg, "()=>{var d=window.rkDrive688.state();return d.phase==='tow' && d.prog>=0.25}", timeout=14)
            mb = pg.evaluate("()=>{var e=document.getElementById('gt-meet');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(400)
            R["click_during_tow"] = pg.evaluate("()=>({ls:localStorage.getItem('rk_meet_mute_v1'),phase:window.rkDrive688.state().phase,aria:document.getElementById('gt-meet').getAttribute('aria-pressed')})")
            sample_now(); shot("07-tow-meet-off")
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(300)
            R["click_during_tow2"] = pg.evaluate("()=>localStorage.getItem('rk_meet_mute_v1')")
            wait_state(pg, "()=>{var d=window.rkDrive688.state();return d.phase==='park' && !window.rkCrane690.state().seq}", timeout=14)
            # 회의 모드 끄기
            pg.mouse.click(mb["x"], mb["y"])
            pg.wait_for_timeout(300)
            R["meet_off"] = pg.evaluate("()=>localStorage.getItem('rk_meet_mute_v1')")

            # ── ⑤ [음성 대화] 단추 → 대화방 · 대화방 크레인 상시 가동 ───────
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(300)
            sb = pg.evaluate("()=>{var e=document.getElementById('gt-hello-say');var b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}}")
            pg.mouse.click(sb["x"], sb["y"])
            pg.wait_for_timeout(1600)
            R["say_opens_vs"] = pg.evaluate("()=>{var v=document.getElementById('rk-vs');return v && !v.hidden}")
            R["room_crane"] = pg.evaluate("()=>{var c=document.querySelector('#rk-vs .rk-crane');if(!c)return null;var r1=c.getBoundingClientRect();return {anim:getComputedStyle(c).animationName,r:[Math.round(r1.x),Math.round(r1.y),Math.round(r1.width),Math.round(r1.height)]}}")
            shot("08-room", full=True)
            pg.wait_for_timeout(1100)
            R["room_crane_moves"] = pg.evaluate("()=>{var c=document.querySelector('#rk-vs .rk-crane');return c?getComputedStyle(c).transform:null}")
            pg.evaluate("()=>{try{window.rkVsClose&&window.rkVsClose()}catch(e){};var v=document.getElementById('rk-vs');if(v)v.hidden=true;var g=document.getElementById('rk-gate');if(g)g.hidden=false;document.body.classList.add('rk-gate-on');}")
            pg.wait_for_timeout(500)
            # 레인 터치 → 대화방 열림
            pg.evaluate("()=>{window.rkDrive688.park('right')}")
            pg.wait_for_timeout(300)
            lane = pg.evaluate("()=>{var e=document.getElementById('rkd-lane');var b=e.getBoundingClientRect();return {x:b.x+b.width*0.3,y:b.y+b.height*0.5}}")
            pg.mouse.click(lane["x"], lane["y"])
            pg.wait_for_timeout(1400)
            R["lane_opens_vs"] = pg.evaluate("()=>{var v=document.getElementById('rk-vs');return v && !v.hidden}")

            # ── ⑥ 겹침 집계 ───────────────────────────────────────────────
            R["worst_text_text"] = max([s["text_text"] for s in R["samples"]], default=0)
            R["worst_text_extra"] = max([s["text_extra"] for s in R["samples"]], default=0)
            R["worst_pairs"] = {}
            for s in R["samples"]:
                for k, v in s["pairs"].items():
                    if v > R["worst_pairs"].get(k, 0): R["worst_pairs"][k] = v
            R["worst_sign_rk"] = max([s.get("sign_rk", 0) or 0 for s in R["samples"]], default=0)
            R["clipped_any"] = any(any((s.get("clipped") or {}).values()) for s in R["samples"])
            R["clipped_samples"] = [s["clipped"] for s in R["samples"] if any((s.get("clipped") or {}).values())][:3]
            R["n_samples"] = len(R["samples"])
            R["pageerror"] = errs
            R["console_error"] = cerr
            report["views"][name] = R
            report["errors"] += errs
            report["console"] += cerr
            ctx.close()
        b.close()
    print(json.dumps(report, ensure_ascii=False, indent=1))
    return report

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv, url = serve()
    if mode == "live":
        url = "https://rekka24h.kr/rekka-24h/index.html"
        srv.shutdown()
    try:
        run(url, mode)
    finally:
        try: srv.shutdown()
        except Exception: pass
