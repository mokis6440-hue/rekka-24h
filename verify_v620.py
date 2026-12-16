#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v620 검증 — 01 고속도로 CCTV: 지도 반경·카메라 핀 구분 · 하단 3버튼 · 대문으로 겹침 0 · 레키 아이콘
   plus 12 실시간 위치(#rk-duo) 지도 아이콘 레키 통일
   python3 verify_v620.py [local|live]
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/public-rekka-app"
OUT = "/workspace/shots/v620"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def overlap(a, b):
    if not a or not b:
        return 0
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return max(0, w) * max(0, h)


def rect(pg, sel):
    return pg.evaluate("""(sel)=>{var e=document.querySelector(sel);if(!e)return null;var r=e.getBoundingClientRect();
        if(!r.width&&!r.height)return null;
        return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""", sel)


def enter_app(pg):
    """대문을 닫은 실제 상태 — 대문 hidden + [< 대문으로] 표시(실기기와 같은 상태)"""
    pg.evaluate("""()=>{
      var g=document.getElementById('rk-gate');
      document.body.classList.remove('rk-gate-on','rkduo-open','vs-open');
      if(g) g.hidden=true;
      var v=document.getElementById('rk-vs'); if(v) v.hidden=true;
      /* 실기기에서는 대문 감시 로직이 이 두 줄을 대신한다 */
      var p=document.getElementById('rk-gate-back');
      if(p) p.hidden=false;
      document.body.classList.add('rk-gate-back-on');
    }""")
    pg.wait_for_timeout(700)


def run(url, tag):
    out = {"tag": tag, "console_error": [], "pageerror": [], "notes": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("console", lambda m: out["console_error"].append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["pageerror"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(2500)
        enter_app(pg)
        out["pill_before"] = rect(pg, "#rk-gate-back")

        # ① 01 고속도로 CCTV
        out["opened"] = pg.evaluate("()=>{try{return !!window.rkCctvOpen({})}catch(e){return 'ERR:'+e.message}}")
        pg.wait_for_timeout(9000)

        out["sheet_visible"] = pg.evaluate("()=>{var e=document.getElementById('cctv-sheet');return !!(e&&!e.hidden)}")
        out["pill"] = rect(pg, "#rk-gate-back")
        out["card"] = rect(pg, "#cctv-sheet .rg-card")
        out["grip"] = rect(pg, "#cctv-sheet .rg-grip")
        out["head"] = rect(pg, "#cctv-sheet .rg-head")
        out["overlap_pill_card"] = overlap(out["pill"], out["card"])
        out["overlap_pill_head"] = overlap(out["pill"], out["head"])
        out["overlap_pill_grip"] = overlap(out["pill"], out["grip"])

        # 스크롤을 내려도 알약이 내용을 덮지 않는지(카드가 알약 위로 올라오지 않음)
        pg.evaluate("()=>{var c=document.querySelector('#cctv-sheet .rg-card');if(c)c.scrollTop=260}")
        pg.wait_for_timeout(500)
        out["after_scroll_stage"] = rect(pg, "#cctv-stage")
        out["after_scroll_topfold"] = rect(pg, "#cctv-topfold-btn")
        out["overlap_pill_after_scroll"] = max(overlap(out["pill"], out["after_scroll_stage"]),
                                               overlap(out["pill"], out["after_scroll_topfold"]))
        pg.evaluate("()=>{var c=document.querySelector('#cctv-sheet .rg-card');if(c)c.scrollTop=0}")
        pg.wait_for_timeout(400)

        # ② 지도 (반경 원 · 핀 구분 · 레키 아이콘)
        out["leaflet"] = pg.evaluate("()=>{var m=document.getElementById('cctv-map');return !!(m&&m.classList.contains('leaflet-container'))}")
        out["ring_paths"] = pg.evaluate("()=>document.querySelectorAll('#cctv-map .leaflet-overlay-pane path').length")
        out["ring_km"] = pg.evaluate("()=>{var e=document.getElementById('cctv-ring-km');return e?e.textContent:null}")
        out["ring_label"] = pg.evaluate("()=>{var e=document.querySelector('#cctv-map .cctv-ringlab span');return e?e.textContent:null}")
        out["cam_n"] = pg.evaluate("()=>{var e=document.getElementById('cctv-cam-n');return e?e.textContent:null}")
        out["ringcap_text"] = pg.evaluate("()=>{var e=document.getElementById('cctv-ringcap');return e?e.innerText.replace(/\\n/g,' '):null}")
        out["ringcap_rect"] = rect(pg, "#cctv-ringcap")
        out["mapkey_text"] = pg.evaluate("()=>{var e=document.getElementById('cctv-mapkey');return e?e.innerText.replace(/\\n/g,' | '):null}")
        out["maptab_icons"] = pg.evaluate("()=>document.querySelectorAll('#cctv-mapbox .cctv-maptab .mt-rk img').length")
        out["mapbtn_icons"] = pg.evaluate("()=>document.querySelectorAll('#cctv-mapbox .cctv-mapctl .rkbtn-rk img').length")
        out["more_icon"] = pg.evaluate("()=>!!document.querySelector('#cctv-more .rkbtn-rk img')")
        out["here_pin_img"] = pg.evaluate("()=>{var e=document.querySelector('#cctv-map .cctv-hererk img');return e?e.getAttribute('src'):null}")
        # 가짜 카메라 핀을 그려 배지가 붙는지 확인(목록이 0건이라 실제 핀이 없음)
        out["pin_badge"] = pg.evaluate("""()=>{try{
            rkCctv.items=[{name:'테스트IC',lat:37.40,lng:126.87,distKm:1.2,kind:'hls',url:'http://x/y.m3u8',stream:'http://x/y.m3u8'},
                          {name:'테스트TG',lat:37.37,lng:126.85,distKm:2.1,kind:'hls',url:'http://x/z.m3u8',stream:'http://x/z.m3u8'}];
            rkCctv.sel=rkCctv.items[0];
            rkCmapPaint(); rkCmapFit(true);
            var pins=document.querySelectorAll('#cctv-map .cctv-pin');
            var badges=document.querySelectorAll('#cctv-map .cctv-pin .pin-rk img');
            return {pins:pins.length,badges:badges.length,now:document.querySelectorAll('#cctv-map .cctv-pin.now').length,
                    camN:(document.getElementById('cctv-cam-n')||{}).textContent};
          }catch(e){return 'ERR:'+e.message}}""")
        pg.wait_for_timeout(900)
        pg.screenshot(path=f"{OUT}/{tag}-02-map-pins.png")
        pg.evaluate("()=>{try{var e=document.getElementById('cctv-mapbox');e.scrollIntoView({block:'start'})}catch(e){}}")
        pg.wait_for_timeout(700)
        pg.screenshot(path=f"{OUT}/{tag}-03-map.png")
        el = rect(pg, "#cctv-mapbox")
        if el:
            pg.screenshot(path=f"{OUT}/{tag}-04-map-el.png",
                          clip={"x": max(0, el["x"]), "y": max(0, el["y"]), "width": el["w"], "height": min(el["h"], 852 - max(0, el["y"]))})
        # 목록을 비워 원래 상태로
        pg.evaluate("()=>{try{rkCctv.items=[];rkCctv.sel=null;rkCmapPaint();rkCctvRender()}catch(e){}}")
        pg.wait_for_timeout(400)

        # ③ 하단 3버튼
        out["nav"] = pg.evaluate("""()=>{var e=document.getElementById('cctv-bnav');if(!e)return null;
            var r=e.getBoundingClientRect();var cs=getComputedStyle(e);
            return {hidden:!!e.hidden, disp:cs.display, pos:cs.position, labels:[].map.call(e.querySelectorAll('button'),function(b){return b.innerText.trim()}),
                    x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""")
        out["allmic"] = pg.evaluate("""()=>{var e=document.querySelector('.rk-all-mic');if(!e)return null;var r=e.getBoundingClientRect();
            return {disp:getComputedStyle(e).display,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}""")
        out["overlap_nav_mic"] = overlap(out["nav"], out["allmic"])
        out["card_pad_bottom"] = pg.evaluate("()=>{var e=document.querySelector('#cctv-sheet .rg-card');return e?getComputedStyle(e).paddingBottom:null}")
        # 맨 아래로 스크롤 — 마지막 내용이 3버튼에 가리지 않는지
        pg.evaluate("()=>{var c=document.querySelector('#cctv-sheet .rg-card');if(c)c.scrollTop=c.scrollHeight}")
        pg.wait_for_timeout(700)
        out["last_note"] = rect(pg, "#cctv-sheet .cctv-note")
        out["overlap_nav_lastnote"] = overlap(out["nav"], out["last_note"])
        pg.screenshot(path=f"{OUT}/{tag}-05-bottom.png")
        pg.evaluate("()=>{var c=document.querySelector('#cctv-sheet .rg-card');if(c)c.scrollTop=0}")
        pg.wait_for_timeout(500)

        # ④ 영상·빈 상태 안내
        out["blank"] = pg.evaluate("""()=>{var e=document.getElementById('cctv-blank');if(!e)return null;
            var r=e.getBoundingClientRect();
            return {hidden:!!e.hidden, t:(document.getElementById('cctv-blank-t')||{}).textContent,
                    s:(document.getElementById('cctv-blank-s')||{}).textContent, y:Math.round(r.y), h:Math.round(r.height)}}""")
        out["now_name"] = pg.evaluate("()=>{var e=document.getElementById('cctv-now-name');return e?e.textContent:null}")
        out["listnote"] = pg.evaluate("()=>{var e=document.getElementById('cctv-listnote');return e?e.textContent:null}")
        out["list_empty_box"] = pg.evaluate("()=>{var e=document.querySelector('#cctv-list .cctv-row-empty');return e?e.innerText.replace(/\\n/g,' | '):null}")
        out["video"] = pg.evaluate("""()=>{var v=document.getElementById('cctv-video');if(!v)return null;
            return {rs:v.readyState,w:v.videoWidth,h:v.videoHeight,src:(v.currentSrc||'').slice(0,70),err:(v.error&&v.error.code)||0}}""")
        pg.screenshot(path=f"{OUT}/{tag}-01-top.png")
        out["navgo"] = pg.evaluate("()=>typeof window.rkCctvNavGo")
        out["again"] = pg.evaluate("()=>typeof window.rkCctvAgain")

        # ⑤ 12 실시간 위치(#rk-duo) 지도 아이콘 레키
        pg.evaluate("()=>{try{rkCctvClose()}catch(e){}try{window.rkDuoOpen({role:'me'})}catch(e){}}")
        pg.wait_for_timeout(7000)
        out["duo_visible"] = pg.evaluate("()=>{var e=document.getElementById('rk-duo');return !!(e&&!e.hidden)}")
        out["duo_layer_icons"] = pg.evaluate("()=>document.querySelectorAll('#rk-duo .du-layers .rkbtn-rk img').length")
        out["duo_layer_labels"] = pg.evaluate("()=>[].map.call(document.querySelectorAll('#rk-duo .du-layers button'),function(b){return b.innerText.trim()})")
        out["duo_pin_badges"] = pg.evaluate("()=>document.querySelectorAll('#rk-duo .du-map .pin-rk img').length")
        out["duo_me_pin"] = pg.evaluate("()=>{var e=document.querySelector('#rk-duo .du-map .ol-pin.me img');return e?e.getAttribute('src'):null}")
        r_duo = rect(pg, "#rk-duo .du-layers")
        out["duo_layers_rect"] = r_duo
        out["duo_layers_wrap"] = pg.evaluate("()=>{var e=document.querySelector('#rk-duo .du-layers');return e?{h:Math.round(e.getBoundingClientRect().height),sh:e.scrollHeight}:null}")
        pg.screenshot(path=f"{OUT}/{tag}-06-duo.png")
        b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv, url = serve()
    if mode == "live":
        url = "https://mokis6440-hue.github.io/rekka-24h/index.html"
        srv.shutdown()
    try:
        run(url, mode)
    finally:
        try:
            srv.shutdown()
        except Exception:
            pass
