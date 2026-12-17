#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 중간 점검 2 — CCTV 꺼내기 · 관리자 3단(폰/PC) · PC 와이드 3단 가로 배열"""
import os, time, threading, functools, json, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/wt-v790"
OUT = "/workspace/shots/v790"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))

BOX = r"""(sel) => { const e=document.querySelector(sel); if(!e) return null; const r=e.getBoundingClientRect();
  const cs=getComputedStyle(e); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:cs.display}; }"""

CCTV_INFO = r"""() => {
  const b=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:getComputedStyle(e).display};};
  return {panes: b('#cctv-panes'), p1:b('#cctv-pane1'), p2:b('#cctv-pane2'), p3:b('#cctv-pane3'),
    p2pins: document.querySelectorAll('#cctv-pane2 .rk3-mdf').length,
    p3pins: document.querySelectorAll('#cctv-pane3 .rk3-mdf').length,
    dock: b('#rk3-dock-cctv'), dockItems:[...document.querySelectorAll('#rk3-dock-cctv .rk3-dk')].map(d=>d.querySelector('b').textContent),
    wrapCls: (()=>{const w=document.getElementById('cctv-panes'); return w?w.className:null;})()};
}"""

ADMIN_INFO = r"""() => {
  const b=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:getComputedStyle(e).display, vis:getComputedStyle(e).visibility};};
  const cols=[...document.querySelectorAll('#rk3adm .rk3adm-col')].map(c=>({g:c.getAttribute('data-g'), box:b('#rk3adm .rk3adm-col[data-g="'+c.getAttribute('data-g')+'"]'),
     tabs:[...c.querySelectorAll('.cr-tab')].map(t=>t.textContent.trim().slice(0,10))}));
  return {body:b('#adm-body'), lock:b('#adm-lock'), wrap:b('#rk3adm'), cols,
    list: b('#adm-list'), listIn: (()=>{const l=document.getElementById('adm-list'); return l&&l.parentNode?l.parentNode.className:null;})(),
    bar: b('#rk3adm .rk3adm-bar'), page: (()=>{const w=document.getElementById('rk3adm'); return w?w.getAttribute('data-page'):null;})(),
    pins: document.querySelectorAll('#rk3adm .rk3adm-tabs2 .rk3-mdf, #rk3adm .cr-tab .rk3-mdf').length};
}"""

def phone(p):
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6500)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}")
        pg.wait_for_timeout(200)

    # ── CCTV
    pg.evaluate("()=>{ try{ if (window.rkCctvOpen) rkCctvOpen({}); }catch(e){} }")
    pg.wait_for_timeout(5500)
    print("CCTV", json.dumps(pg.evaluate(CCTV_INFO), ensure_ascii=False), flush=True)
    pg.evaluate("()=>{ try{ if(window.rkCctvPageSet) rkCctvPageSet(2); }catch(e){} }")
    pg.wait_for_timeout(900)
    info = pg.evaluate(CCTV_INFO)
    print("CCTV-P2", json.dumps(info, ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-cctv-p2.png"))
    b = pg.query_selector('#cctv-pane2 .rk3-mdf')
    if b:
        b.evaluate("el=>el.click()")
        pg.wait_for_timeout(900)
        print("CCTV-DOCK", json.dumps(pg.evaluate(CCTV_INFO), ensure_ascii=False), flush=True)
        pg.evaluate("()=>{ try{ if(window.rkCctvPageSet) rkCctvPageSet(1); }catch(e){} }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(OUT, "p-cctv-dock.png"))
        cl = pg.query_selector('#rk3-dock-cctv .rk3-dk button[data-a="close"]')
        if cl:
            cl.evaluate("el=>el.click()")
            pg.wait_for_timeout(800)
            print("CCTV-CLOSED", json.dumps(pg.evaluate(CCTV_INFO), ensure_ascii=False), flush=True)
    pg.evaluate("()=>{ try{ if(window.rkCctvClose) rkCctvClose(); }catch(e){} }")
    pg.wait_for_timeout(600)

    # ── 관리자 잠금(키 없이)
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(400)
    print("ADM-LOCK-FAST", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-adm-warn.png"))
    pg.wait_for_timeout(1600)
    print("ADM-LOCK", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-adm-lock.png"))

    # ── 관리자 열기(키)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.evaluate("()=>{ try{ closeAdminSheet(); }catch(e){}; try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(2500)
    print("ADM", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-adm-1.png"))
    pg.evaluate("()=>{ try{ rk3admPage('21'); }catch(e){} }")
    pg.wait_for_timeout(600)
    print("ADM-P21", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-adm-p21.png"))
    btn = pg.query_selector('#rk3adm .rk3adm-col[data-g="21"] .cr-tab .rk3-mdf')
    print("ADM-PINBTN", bool(btn), flush=True)
    if btn:
        btn.evaluate("el=>el.click()")
        pg.wait_for_timeout(1500)
        print("ADM-PULL", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
        pg.screenshot(path=os.path.join(OUT, "p-adm-pull.png"))
    print("ERR-PHONE", errs[:6], flush=True)
    br.close()


def pc(p):
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR",
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6500)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}")
        pg.wait_for_timeout(200)
    print("PC-BODY", pg.evaluate("()=>document.body.className"), flush=True)

    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }")
    pg.wait_for_timeout(3000)
    print("PC-CALC", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:getComputedStyle(e).display};};
      return {wrap: b('.rkc789-wrap'), p1:b('.rkc789-page[data-p="calc"]'), p2:b('.rkc789-page[data-p="opt"]'), p3:b('.rkc789-page[data-p="fee"]'), cls:(document.querySelector('.rkc789-wrap')||{}).className, fv:b('#fold-view'), bodyCls:document.body.className};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "pc-calc.png"))
    pg.evaluate("()=>{ try{ if(window.closeCalculator) closeCalculator(); }catch(e){} var v=document.getElementById('fold-view'); if(v) v.hidden=true; }")
    pg.wait_for_timeout(500)

    pg.evaluate("()=>{ try{ if (window.rkCctvOpen) rkCctvOpen({}); }catch(e){} }")
    pg.wait_for_timeout(6000)
    print("PC-CCTV", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),disp:getComputedStyle(e).display};};
      return {panes:b('#cctv-panes'), p1:b('#cctv-pane1'), p2:b('#cctv-pane2'), p3:b('#cctv-pane3'), card:b('#cctv-sheet .rg-card'), cls:(document.getElementById('cctv-panes')||{}).className};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "pc-cctv.png"))
    pg.evaluate("()=>{ try{ if(window.rkCctvClose) rkCctvClose(); }catch(e){} }")
    pg.wait_for_timeout(500)

    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(3000)
    print("PC-ADM", json.dumps(pg.evaluate(ADMIN_INFO), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "pc-adm.png"))
    print("ERR-PC", errs[:6], flush=True)
    br.close()


with sync_playwright() as p:
    phone(p)
    pc(p)
