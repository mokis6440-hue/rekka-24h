#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v614 검증 — 통합 2분할 · 원링크 · 전국 관제 · 2분할 음성상담
   폰 393×852 / PC 1280×800 / 와이드TV 1920×1080, 콘솔 error·pageerror 수집
   python3 verify_v614.py local|live
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/public-rekka-app"
OUT = "/workspace/shots/v614"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def run(url, tag, w, h, mobile):
    out = {"tag": tag, "viewport": f"{w}x{h}", "console_error": [], "pageerror": [], "notes": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if mobile else 1,
                            is_mobile=mobile, has_touch=mobile, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("console", lambda m: out["console_error"].append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["pageerror"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(3000)
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(400)

        # 통합 2분할
        opened = pg.evaluate("()=>{try{return !!window.rkDuoOpen({role:'me'})}catch(e){return 'ERR:'+e.message}}")
        out["notes"].append("rkDuoOpen -> %s" % opened)
        pg.wait_for_timeout(6000)
        out["duo_visible"] = pg.evaluate("()=>{var e=document.getElementById('rk-duo');return !!(e&&!e.hidden)}")
        out["duo_layout"] = pg.evaluate("""()=>{var b=document.querySelector('#rk-duo .du-body');if(!b)return null;
            var cs=getComputedStyle(b); return {cols:cs.gridTemplateColumns, rows:cs.gridTemplateRows};}""")
        out["duo_video_rect"] = pg.evaluate("""()=>{var e=document.querySelector('#rk-duo .du-video');if(!e)return null;var r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""")
        out["duo_map_rect"] = pg.evaluate("""()=>{var e=document.querySelector('#rk-duo .du-mapwrap');if(!e)return null;var r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""")
        out["me_text"] = pg.evaluate("()=>{var e=document.getElementById('du-me');return e?e.textContent:null}")
        out["cam_count"] = pg.evaluate("()=>{try{return (window.rk614.S.cams||[]).length}catch(e){return 'ERR'}}")
        out["cam_name"] = pg.evaluate("()=>{var e=document.getElementById('du-cam');return e?e.textContent:null}")
        out["video_ready"] = pg.evaluate("""()=>{var v=document.querySelector('#rk-duo .du-slot video');if(!v)return null;
            return {rs:v.readyState, w:v.videoWidth, h:v.videoHeight, src:(v.currentSrc||'').slice(0,60)}}""")
        out["pins"] = pg.evaluate("""()=>{var n=document.querySelectorAll('#du-map .ol-pinwrap').length;return n;}""")
        out["boundary"] = pg.evaluate("""()=>{var p=document.querySelectorAll('#du-map path');return p.length;}""")
        out["mapnote"] = pg.evaluate("()=>{var e=document.getElementById('du-note');return e?e.textContent:null}")
        out["layers"] = pg.evaluate("""()=>{var d=document.querySelectorAll('#du-map .leaflet-overlay-pane path').length;return d;}""")
        pg.screenshot(path=f"{OUT}/{tag}-01-듀오.png")

        # 레이어 필터 — CCTV 끄기
        pg.evaluate("()=>{try{window.rkDuoLayer('cctv')}catch(e){}}")
        pg.wait_for_timeout(700)
        out["after_cctv_off_pins"] = pg.evaluate("()=>document.querySelectorAll('#du-map .ol-pinwrap').length")
        pg.evaluate("()=>{try{window.rkDuoLayer('cctv')}catch(e){}}")

        # 원링크 고객(접수 화면)
        pg.evaluate("()=>{try{window.rkOlOpen('cust')}catch(e){}}")
        pg.wait_for_timeout(1200)
        out["ol_visible"] = pg.evaluate("()=>{var e=document.getElementById('rk-ol');return !!(e&&!e.hidden)}")
        out["ol_overflow"] = pg.evaluate("()=>{var e=document.getElementById('ol-body');return e?e.scrollWidth-e.clientWidth:null}")
        pg.screenshot(path=f"{OUT}/{tag}-02-원링크-고객.png")
        # 실제 접수(테스트) → 코드
        code = pg.evaluate("""()=>new Promise(res=>{
            fetch('https://rekka-fleet.mokis6440.workers.dev/api/dispatch/onelink',{method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({name:'v614검증',phone:'01011112222',service:'견인',symptom:'25톤 후륜 타이어 파스',lat:37.3345,lng:126.8636,addr:'경기 안산시 상록구 부곡동',member:1})})
            .then(r=>r.json()).then(j=>res(j.ok?j.code:'ERR')).catch(e=>res('ERR'))})""")
        out["new_code"] = code
        if code and code != "ERR":
            pg.evaluate("(c)=>{try{window.rkOlOpen('cust',c)}catch(e){}}", code)
            pg.wait_for_timeout(2500)
            pg.screenshot(path=f"{OUT}/{tag}-03-원링크-코드.png")
            pg.evaluate("(c)=>{try{window.rkOlOpen('drv',c)}catch(e){}}", code)
            pg.wait_for_timeout(2200)
            pg.screenshot(path=f"{OUT}/{tag}-04-원링크-기사.png")
            out["drv_steps"] = pg.evaluate("()=>document.querySelectorAll('#ol-body .ol-steps button').length")
            # 5단계 원터치
            pg.evaluate("()=>{try{window.rkOlStep(1)}catch(e){}}")
            pg.wait_for_timeout(1800)
            out["stage_after"] = pg.evaluate("()=>{try{return window.rk614.S.data.stage}catch(e){return null}}")
            pg.screenshot(path=f"{OUT}/{tag}-05-원링크-출발.png")

        # 전국 관제
        pg.evaluate("()=>{try{window.rkOlClose();window.rkNcOpen()}catch(e){}}")
        pg.wait_for_timeout(4500)
        out["nc_visible"] = pg.evaluate("()=>{var e=document.getElementById('rk-nc');return !!(e&&!e.hidden)}")
        out["nc_stats"] = pg.evaluate("""()=>{var g=id=>{var e=document.getElementById(id);return e?e.textContent:null};
            return {s1:g('nc-s1'),s2:g('nc-s2'),s3:g('nc-s3'),s4:g('nc-s4')}}""")
        out["nc_list"] = pg.evaluate("()=>document.querySelectorAll('#nc-list .nc-item').length")
        out["nc_map"] = pg.evaluate("()=>document.querySelectorAll('#nc-map .ol-pinwrap').length")
        out["nc_brief"] = pg.evaluate("()=>{var e=document.getElementById('nc-brief');return e?e.textContent.slice(0,90):null}")
        pg.screenshot(path=f"{OUT}/{tag}-06-전국관제.png")
        if code and code != "ERR":
            pg.evaluate("(c)=>{try{window.rkNcPick(c)}catch(e){}}", code)
            pg.wait_for_timeout(1600)
            out["nc_sel"] = pg.evaluate("()=>{var e=document.getElementById('nc-selcard');return e?e.textContent.slice(0,60):null}")
            pg.screenshot(path=f"{OUT}/{tag}-07-전국관제-선택.png")

        # 2분할 음성상담
        pg.evaluate("()=>{try{window.rkNcClose();window.rkVsOpen&&window.rkVsOpen()}catch(e){}}")
        pg.wait_for_timeout(2600)
        out["vs_split"] = pg.evaluate("()=>{var e=document.getElementById('rk-vs');return !!(e&&e.classList.contains('vs-split'))}")
        out["vs_talk_visible"] = pg.evaluate("""()=>{var e=document.querySelector('.vs-talk');if(!e)return null;var r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}}""")
        out["vs_bars"] = pg.evaluate("()=>document.querySelectorAll('#vt-wave i').length")
        out["vs_talk"] = pg.evaluate("""()=>{var e=document.querySelector('#rk-vs .vs-talk');if(!e)return null;var r=e.getBoundingClientRect();
            var s=document.querySelector('#rk-vs .vs-scroll');var rs=s?s.getBoundingClientRect():null;
            return {talk:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}, hero:rs?{x:Math.round(rs.x),y:Math.round(rs.y),w:Math.round(rs.width),h:Math.round(rs.height)}:null}}""")
        # 색 분리 확인 (data-st)
        pg.evaluate("()=>{var b=document.getElementById('rk-vs');if(b)b.setAttribute('data-st','hear')}")
        pg.wait_for_timeout(400)
        out["wave_pink"] = pg.evaluate("""()=>{var i=document.querySelector('#vs-bars i');if(!i)return null;return getComputedStyle(i).backgroundImage.slice(0,60)}""")
        pg.evaluate("()=>{var b=document.getElementById('rk-vs');if(b)b.setAttribute('data-st','answer')}")
        pg.wait_for_timeout(400)
        out["wave_blue"] = pg.evaluate("""()=>{var i=document.querySelector('#vs-bars i');if(!i)return null;return getComputedStyle(i).backgroundImage.slice(0,60)}""")
        pg.screenshot(path=f"{OUT}/{tag}-08-음성2분할.png")

        # 전역 레키 마이크 버튼 — 겹침 확인
        out["mic"] = pg.evaluate("""()=>{var b=document.getElementById('rk-all-mic');if(!b)return null;var r=b.getBoundingClientRect();
            return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),vis:getComputedStyle(b).display}}""")
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd()}catch(e){}}")
        pg.wait_for_timeout(900)
        out["duo_overflow"] = pg.evaluate("()=>{var e=document.querySelector('#rk-duo .du-body');return e?e.scrollWidth-e.clientWidth:null}")

        pg.close(); ctx.close(); b.close()
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv, target = serve()
    else:
        target = "https://rekka24h.kr/rekka-24h/?v=614live"
    only = sys.argv[2] if len(sys.argv) > 2 else "all"
    VIEWS = {"mo393": (393, 852, True), "pc1280": (1280, 800, False), "tv1920": (1920, 1080, False)}
    keys = list(VIEWS) if only == "all" else [k for k in only.split(",") if k in VIEWS]
    res = [run(target, k, *VIEWS[k]) for k in keys]
    if srv:
        srv.shutdown()
    print(json.dumps(res, ensure_ascii=False, indent=1))
