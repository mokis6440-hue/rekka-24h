#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v612 — 12 실시간 출동 위치(#rkl-sheet) + 관리자 [프로그램] 탭 검증
   mobile 393x852 / PC 1280x800, 콘솔 error·pageerror 수집, 위치 권한 허용·거부 두 경우.
   python3 verify_v612.py local|live
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

BASE = "/workspace/public-rekka-app"
OUT = "/workspace/shots/v612-app"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def rect_of(pg, sel):
    return pg.evaluate("(s)=>{var e=document.querySelector(s); if(!e) return null; var r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height};}", sel)


def run(url, tag, width, height, geo=True):
    out = {"tag": tag, "viewport": f"{width}x{height}", "geo": geo, "console_error": [], "pageerror": [], "notes": []}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": width, "height": height},
                            device_scale_factor=2 if width < 500 else 1,
                            is_mobile=width < 500, has_touch=width < 500, locale="ko-KR",
                            permissions=["geolocation"] if geo else [],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636} if geo else None)
        pg = ctx.new_page()
        pg.on("console", lambda m: out["console_error"].append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["pageerror"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=90000)
        pg.wait_for_timeout(2500)

        # 대문이 떠 있으면 내린다(창이 대문 위로 오도록)
        try:
            pg.evaluate("()=>{ try{ if(window.rkGateHide) window.rkGateHide(); }catch(e){} }")
        except Exception:
            pass

        # 12 실시간 출동 위치 열기
        opened = pg.evaluate("()=>{ try{ return !!window.openLocTrack(); }catch(e){ return 'ERR:'+e.message; } }")
        out["notes"].append("openLocTrack -> %s" % opened)
        pg.wait_for_timeout(2600)
        sheet = pg.query_selector("#rkl-sheet")
        out["sheet_visible"] = bool(sheet and sheet.is_visible())
        out["choose"] = pg.evaluate("()=>{var c=document.getElementById('rkl-choose'); return c? !c.hidden : null;}")
        out["mini_c_tiles"] = pg.evaluate("()=>document.querySelectorAll('#rkl-mini-c .lt-tiles img').length")
        out["mini_d_tiles"] = pg.evaluate("()=>document.querySelectorAll('#rkl-mini-d .lt-tiles img').length")
        out["geo_text"] = pg.evaluate("()=>{var e=document.getElementById('rkl-geo-t'); return e? e.textContent : null;}")
        out["msg_c"] = pg.evaluate("()=>{var e=document.getElementById('rkl-mini-c-msg'); return e? e.textContent : null;}")
        out["pin_shown"] = pg.evaluate("()=>{var p=document.querySelector('#rkl-mini-c .lb-pin'); return p? !p.hidden : null;}")
        out["gate_back_hidden"] = pg.evaluate("()=>{var b=document.getElementById('rk-gate-back'); if(!b) return null; return getComputedStyle(b).display==='none' || b.hidden;}")
        out["rkl_overflow_x"] = pg.evaluate("()=>{var c=document.querySelector('#rkl-sheet .rkl-card'); return c? (c.scrollWidth - c.clientWidth) : null;}")
        pg.screenshot(path=f"{OUT}/{tag}-rkl-choose.png")
        if sheet:
            try:
                sheet.screenshot(path=f"{OUT}/{tag}-rkl-card.png")
            except Exception as e:
                out["notes"].append("sheet shot: %s" % e)
        # 코드 오류로 인한 빈 지도 확인 — 타일 로드 실패
        pg.wait_for_timeout(800)

        # 관리자 [프로그램] 탭 (로컬 검증용으로만 관리자 키를 심는다)
        pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
        pg.goto(url, wait_until="load", timeout=90000)
        pg.wait_for_timeout(2200)
        pg.evaluate("()=>{ try{ if(window.rkGateHide) window.rkGateHide(); window.openAdminSheet&&window.openAdminSheet(); window.admTab&&window.admTab('sys'); }catch(e){} }")
        pg.wait_for_timeout(1800)
        syss = pg.query_selector("#adm-list")
        out["sys_visible"] = bool(syss and syss.is_visible())
        out["sys_has_order"] = pg.evaluate("()=>{var e=document.getElementById('adm-list'); return e? e.textContent.indexOf('풀세트 고정 순서')>=0 : null;}")
        # 순서 블록이 화면에 오도록 스크롤
        pg.evaluate("""()=>{var e=document.getElementById('adm-list'); if(!e) return;
            var all=e.querySelectorAll('.adm-sys-sh'); for(var i=0;i<all.length;i++){
              if(all[i].textContent.indexOf('풀세트')>=0){ all[i].scrollIntoView({block:'start'}); break; } } }""")
        pg.wait_for_timeout(700)
        pg.screenshot(path=f"{OUT}/{tag}-admin-program.png")
        # 해당 블록만 크게
        try:
            block = pg.evaluate("""()=>{var e=document.getElementById('adm-list'); if(!e) return null;
                var hs=e.querySelectorAll('.adm-sys-sh'); for(var i=0;i<hs.length;i++){
                  if(hs[i].textContent.indexOf('풀세트')>=0){ return true; } } return false; }""")
            out["order_block_found"] = block
        except Exception:
            pass

        pg.close()
        ctx.close()
        b.close()
    return out


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv, base = serve()
        target = base
    else:
        target = "https://rekka24h.kr/rekka-24h/"
    res = [run(target, "mo393", 393, 852, geo=True),
           run(target, "mo393-denied", 393, 852, geo=False),
           run(target, "pc1280", 1280, 800, geo=True)]
    if srv:
        srv.shutdown()
    print(json.dumps(res, ensure_ascii=False, indent=1))
