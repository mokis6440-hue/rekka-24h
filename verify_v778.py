#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v778 검증 — 01 고속도로 CCTV 2페이지(모니터 | 목록·안내) + 지도 터치 전체화면
   python3 verify_v778.py            (로컬)
   python3 verify_v778.py live       (배포본)
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-cctv2"
OUT = "/workspace/shots/v778"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def enter_app(pg):
    pg.evaluate("""()=>{
      var g=document.getElementById('rk-gate');
      document.body.classList.remove('rk-gate-on','rkduo-open','vs-open');
      if(g) g.hidden=true;
      var v=document.getElementById('rk-vs'); if(v) v.hidden=true;
      var p=document.getElementById('rk-gate-back'); if(p) p.hidden=false;
      document.body.classList.add('rk-gate-back-on');
    }""")
    pg.wait_for_timeout(800)


def rect(pg, sel):
    return pg.evaluate("""(sel)=>{var e=document.querySelector(sel);if(!e)return null;
      var r=e.getBoundingClientRect();var cs=getComputedStyle(e);
      if(!r.width&&!r.height)return {x:0,y:0,w:0,h:0,disp:cs.display,vis:cs.visibility};
      return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
              disp:cs.display,vis:cs.visibility,pos:cs.position,sh:e.scrollHeight,ch:e.clientHeight}}""", sel)


def overlap(a, b):
    if not a or not b:
        return 0
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return max(0, w) * max(0, h)


def run(url, tag):
    out = {"tag": tag, "err": [], "console": [], "checks": {}}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=["--disable-gpu","--disable-dev-shm-usage","--js-flags=--max-old-space-size=512","--renderer-process-limit=2"])
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=1,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: out["err"].append(str(e)))
        pg.on("console", lambda m: out["console"].append(m.text) if m.type == "error" else None)
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(2500)
        # 권한 안내 창·돌발 소식 배너 닫기
        for txt in ["나중에 할게요", "닫기"]:
            try:
                el = pg.get_by_text(txt, exact=True).first
                if el and el.is_visible():
                    el.click()
                    pg.wait_for_timeout(400)
            except Exception:
                pass
        try:
            pg.evaluate("""()=>{document.querySelectorAll('.rk-inc-banner,.inc-banner,#rk-inc-banner')
                .forEach(function(e){e.hidden=true;e.style.display='none'})}""")
        except Exception:
            pass
        enter_app(pg)
        pg.evaluate("()=>{try{return !!window.rkCctvOpen({})}catch(e){return 'ERR:'+e.message}}")
        pg.wait_for_timeout(9000)

        c = out["checks"]
        c["sheet_visible"] = pg.evaluate("()=>{var e=document.getElementById('cctv-sheet');return !!(e&&!e.hidden)}")
        c["pager_buttons"] = pg.evaluate("()=>[].map.call(document.querySelectorAll('#cctv-pager button'),function(b){return b.textContent.trim()+(b.classList.contains('on')?'*':'')})")
        c["page_now"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        # 1페이지 구성
        c["pane1_children"] = pg.evaluate("()=>[].map.call(document.querySelectorAll('#cctv-pane1 > *'),function(e){return e.id||e.className})")
        c["pane2_children"] = pg.evaluate("()=>[].map.call(document.querySelectorAll('#cctv-pane2 > *'),function(e){return e.id||e.className})")
        c["vbar"] = rect(pg, "#cctv-vbar")
        c["stage"] = rect(pg, "#cctv-stage")
        c["room"] = rect(pg, "#cctv-room")
        c["search"] = rect(pg, "#cctv-pane1 .cctv-search")
        c["map"] = rect(pg, "#cctv-map")
        c["card"] = rect(pg, "#cctv-sheet .rg-card")
        c["pane1"] = rect(pg, "#cctv-pane1")
        c["overlap_map_search"] = overlap(c["map"], c["search"])
        c["overlap_vbar_stage"] = overlap(c["vbar"], c["stage"]) if c["vbar"] and c["stage"] else -1
        c["pane1_scroll"] = pg.evaluate("()=>{var e=document.getElementById('cctv-pane1');return {sh:e.scrollHeight,ch:e.clientHeight,over:e.scrollHeight-e.clientHeight}}")
        c["btn_rows"] = pg.evaluate("""()=>{var ys={};document.querySelectorAll('#cctv-pane1 button').forEach(function(b){
            var r=b.getBoundingClientRect(); if(r.width<8||r.height<8) return; ys[Math.round(r.y/6)]=1;});return Object.keys(ys).length}""")
        pg.screenshot(path=f"{OUT}/{tag}-1-page1.png")

        # 지도 터치 → 전체화면
        m = c["map"]
        if m and m["w"] > 10:
            pg.evaluate("()=>{var e=document.getElementById('cctv-mapbox');try{e.scrollIntoView({block:'center'})}catch(x){}}")
            pg.wait_for_timeout(700)
            m = rect(pg, "#cctv-map")
            c["map_after_scroll"] = m
            cx, cy = m["x"] + m["w"] * 0.5, m["y"] + m["h"] * 0.72
            for pt in [(cx, cy), (m["x"] + m["w"] * 0.3, m["y"] + m["h"] * 0.6)]:
                pg.touchscreen.tap(pt[0], pt[1])
                pg.wait_for_timeout(900)
                if pg.evaluate("()=>document.getElementById('cctv-map').classList.contains('full')"):
                    c["tap_p" + str(pt)] = "hit"
                    break
            c["map_cls_after_tap"] = pg.evaluate("()=>document.getElementById('cctv-map').className")
            c["map_full"] = rect(pg, "#cctv-map")
            c["map_full_cls"] = pg.evaluate("()=>document.getElementById('cctv-map').className")
            c["overlap_full_search"] = overlap(c["map_full"], c["search"])
            c["full_is_viewport"] = (c["map_full"]["y"] <= 2 and c["map_full"]["h"] >= 840)
            if not pg.evaluate("()=>document.getElementById('cctv-map').classList.contains('full')"):
                pg.evaluate("()=>{try{rkCmapFull(true)}catch(e){}}")
                pg.wait_for_timeout(1000)
                c["map_full_by_api"] = rect(pg, "#cctv-map")
            pg.screenshot(path=f"{OUT}/{tag}-2-mapfull.png")
            pg.evaluate("()=>{try{rkCmapFull(false)}catch(e){}}")
            pg.wait_for_timeout(700)
        c["map_after_reset"] = rect(pg, "#cctv-map")
        c["overlap_reset_search"] = overlap(c["map_after_reset"], c["search"])

        # 탭으로 2페이지
        pg.evaluate("()=>{try{rkCctvPage(2)}catch(e){}}")
        pg.wait_for_timeout(900)
        c["page_after_tab"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        c["pane2_rect"] = rect(pg, "#cctv-pane2")
        c["pane2_visible_text"] = pg.evaluate("()=>{var e=document.getElementById('cctv-pane2');return e?e.innerText.replace(/\\n+/g,' | ').slice(0,600):null}")
        c["has"] = pg.evaluate("""()=>{var p=document.getElementById('cctv-pane2');if(!p)return {};
           function in2(id){var e=document.getElementById(id);return !!(e&&p.contains(e));}
           return {sched:in2('cctv-sched'),long:in2('cctv-long'),list:in2('cctv-list'),acts:!!p.querySelector('.cctv-acts'),
                   copy:in2('cctv-copy'),tips:p.querySelectorAll('.cctv-tip').length,freejoin:in2('cctv-freejoin'),
                   listhead:!!p.querySelector('.cctv-listhead'),chips:in2('cctv-chips'),favhead:!!p.querySelector('.cctv-favhead'),
                   now:!!p.querySelector('.cctv-now')}}""")
        pg.screenshot(path=f"{OUT}/{tag}-3-page2.png")

        # 스와이프로 1페이지 복귀
        pg.touchscreen.tap(196, 500)
        pg.wait_for_timeout(300)
        pg.evaluate("""()=>{var p=document.getElementById('cctv-panes');
          function T(type,x,y){var t=new Touch({identifier:1,target:p,clientX:x,clientY:y});
            p.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[t],changedTouches:[t]}));}
          T('touchstart',120,600);T('touchmove',260,602);T('touchend',260,602);}""")
        pg.wait_for_timeout(800)
        c["page_after_swipe"] = pg.evaluate("()=>window.rkCctvPageNow?rkCctvPageNow():null")
        pg.screenshot(path=f"{OUT}/{tag}-4-back.png")
        c["js_errors"] = out["err"][:6]
        c["console_errors"] = out["console"][:6]
        b.close()
    open("/workspace/shots/v778/%s.json" % tag, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
    print("WROTE", tag)
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv, url = serve()
    if mode == "live":
        url = "https://rekka24h.kr/rekka-24h/index.html"
        srv.shutdown()
    try:
        run(url, mode)
    finally:
        try:
            srv.shutdown()
        except Exception:
            pass
