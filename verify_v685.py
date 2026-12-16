#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v685 검증 — 표준요금계산서 연한 파스텔톤 개선 (화면 + PNG)
   python3 verify_v685.py
   · 모바일 393×852 · PC 1280×800 화면 캡처
   · computed style 색 확인 (헤더·구분·피견인차·공급자·소계·합계·테두리)
   · PNG 1240×1754 출력물 색 확인(픽셀)
   · 가로 넘침 0 · pageerror 0
"""
import base64
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright
from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v685"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

def route(r):
    u = r.request.url
    if "127.0.0.1" in u:
        return r.continue_()
    return r.abort()

FILL = """()=>{
  function set(id,v){var e=document.getElementById(id); if(!e) return; e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}
  function chk(id,v){var e=document.getElementById(id); if(!e) return; e.checked=v; e.dispatchEvent(new Event('change',{bubbles:true})); e.dispatchEvent(new Event('input',{bubbles:true}));}
  set('c-model','5톤 메가트럭 | 긴급구난'); set('c-car','12가3456'); set('c-route','평택 → 수원');
  set('c-sec','3'); set('c-km','45'); set('c-load','0'); set('c-hb','1');
  chk('c-night',true); chk('c-holi',true); chk('c-safe',true);
  chk('c-eq-crane',true); set('c-eq-cnt','1'); set('c-eq-hours','0');
  chk('c-eq-win',true); set('c-eq-win-cnt','1'); chk('c-dolly',true);
  set('c-store-days','2'); set('c-store-rate','20000');
  set('c-note','차주 협의 30만원 · 현장 추가 인력 2명 20만원'); set('c-etc-cost','500000');
  set('c-date','2026-12-16'); set('c-time','14:20');
  function sf(k,v){var e=document.querySelector('#rk-sf-form [data-sf="'+k+'"]'); if(!e) return; e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));}
  sf('ins','KB손해보험'); sf('recv','2026-1234567');
  sf('sno','348-12-03479'); sf('sname','렉카연대 긴급출동 서비스'); sf('sceo','목인수');
  sf('saddr','경기도 안산시 상록구 정재로1길 14, 402호'); sf('stype','정보통신업'); sf('sitem','응용 소프트웨어 개발 및 공급업');
  sf('trcar','88가7777'); sf('worker','홍길동');
}"""

STYLES = """()=>{
  function cs(sel, prop){ var e=document.querySelector(sel); if(!e) return null; return getComputedStyle(e)[prop]; }
  function rgb(h){ h=h.replace('#',''); if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; return 'rgb('+parseInt(h.slice(0,2),16)+', '+parseInt(h.slice(2,4),16)+', '+parseInt(h.slice(4,6),16)+')'; }
  return {
    paperBg: cs('#rk-sf-form','backgroundColor'),
    paperBorder: cs('#rk-sf-form','borderTopColor'),
    paperColor: cs('#rk-sf-form','color'),
    titleBorder: cs('#rk-sf-form .rk-sf-title span','borderBottomColor'),
    theadBg: cs('#rk-sf-form .rk-sf-tbl thead th','backgroundColor'),
    theadColor: cs('#rk-sf-form .rk-sf-tbl thead th','color'),
    vBg: cs('#rk-sf-form .rk-sf-tbl td.v','backgroundColor'),
    vColor: cs('#rk-sf-form .rk-sf-tbl td.v','color'),
    towVbg: cs('#rk-sf-form .rk-sf-towed th.v','backgroundColor'),
    suppVbg: cs('#rk-sf-form .rk-sf-supp th.v','backgroundColor'),
    towKbg: cs('#rk-sf-form .rk-sf-towed th.k','backgroundColor'),
    suppKbg: cs('#rk-sf-form .rk-sf-supp th.k','backgroundColor'),
    truckVbg: cs('#rk-sf-form .rk-sf-vlabel','backgroundColor'),
    itemThBg: cs('#rk-sf-form .rk-sf-tbl tbody th','backgroundColor'),
    subBg: cs('#rk-sf-form .rk-sf-tbl tr.sub td','backgroundColor'),
    subColor: cs('#rk-sf-form .rk-sf-tbl tr.sub .sub-lab','color'),
    grandBg: cs('#rk-sf-form .rk-sf-tbl tr.grand td','backgroundColor'),
    grandColor: cs('#rk-sf-form .rk-sf-tbl tr.grand td.out','color'),
    tblBorder: cs('#rk-sf-form .rk-sf-tbl td','borderTopColor'),
    partyBorder: cs('#rk-sf-form .rk-sf-party td','borderTopColor'),
    tblBorderW: cs('#rk-sf-form .rk-sf-tbl td','borderTopWidth'),
    docW: document.documentElement.scrollWidth, winW: window.innerWidth,
    total: (document.querySelector('#rk-sf-form [data-out="total"]')||{}).textContent,
    rect: (function(){var r=document.getElementById('rk-sf-form').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)];})()
  };
}"""

def lead_js():
    return """()=>{try{var p=document.getElementById('rk-perm'); if(p) p.remove(); }catch(e){} }"""

def load_calc(pg):
    """v621 경량 부팅: 요금계산기 모듈(m25209e)을 먼저 받아 둔 뒤 연다."""
    pg.evaluate("()=>window.RKBOOT.exec('m25209e')")
    pg.wait_for_timeout(800)

def scroll_to(pg, which):
    pg.evaluate("""(which)=>{
      var fb=document.getElementById('fv-body'); var f=document.getElementById('rk-sf-form'); if(!fb||!f) return;
      var fr=fb.getBoundingClientRect();
      if(which==='table'){ var t=f.querySelector('.rk-sf-tbl'); if(t){ fb.scrollTop += t.getBoundingClientRect().top - fr.top - 8; } }
      else if(which==='top'){ fb.scrollTop += 0; }
      else { fb.scrollTop += f.getBoundingClientRect().top - fr.top - 8; }
    }""", which)
    pg.wait_for_timeout(350)

def run_mobile(p):
    b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
                        has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("**/*", route)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3000)
    pg.evaluate(lead_js())
    load_calc(pg)
    pg.evaluate("()=>{ try{ openCalculator(0); }catch(e){} }")
    pg.wait_for_timeout(1500)
    pg.evaluate(FILL)
    pg.wait_for_timeout(900)
    st = pg.evaluate(STYLES)
    check("모바일 393 가로 넘침 0", st["docW"] == st["winW"] == 393, [st["docW"], st["winW"]])
    check("표준계산서 생성 · 청구 합계 계산", st["total"] == "1,704,900원", st["total"])
    check("종이 테두리 slate(#475569 = rgb(71, 85, 105))", st["paperBorder"] == "rgb(71, 85, 105)", st["paperBorder"])
    check("본표 헤더 연한 하늘(#eff6ff)", st["theadBg"] == "rgb(239, 246, 255)" and st["theadColor"] == "rgb(12, 74, 110)", [st["theadBg"], st["theadColor"]])
    check("구분 열 연한 하늘(#f0f7ff)", st["vBg"] == "rgb(240, 247, 255)", st["vBg"])
    check("피견인차 라벨 연한 블루(#eff6ff)", st["towVbg"] == "rgb(239, 246, 255)", st["towVbg"])
    check("공급자 라벨 연한 코랄/피치(#fff5f5)", st["suppVbg"] == "rgb(255, 245, 245)", st["suppVbg"])
    check("피견인차 라벨칸 #f5faff / 공급자 라벨칸 #fffaf8", st["towKbg"] == "rgb(245, 250, 255)" and st["suppKbg"] == "rgb(255, 250, 248)", [st["towKbg"], st["suppKbg"]])
    check("견인차 세로 라벨 연한 하늘", st["truckVbg"] == "rgb(239, 246, 255)", st["truckVbg"])
    check("항목명 칸 연한 회백(#f8fafc)", st["itemThBg"] == "rgb(248, 250, 252)", st["itemThBg"])
    check("소계①·② 연한 하늘(#e0f2fe)", st["subBg"] == "rgb(224, 242, 254)" and st["subColor"] == "rgb(12, 74, 110)", [st["subBg"], st["subColor"]])
    check("합계금액 아이보리(#fffbeb) · 금액 진한 하늘", st["grandBg"] == "rgb(255, 251, 235)" and st["grandColor"] == "rgb(7, 89, 133)", [st["grandBg"], st["grandColor"]])
    check("표 테두리 slate(#475569)", st["tblBorder"] == "rgb(71, 85, 105)" and st["partyBorder"] == "rgb(71, 85, 105)", [st["tblBorder"], st["partyBorder"]])
    check("본문 글씨 진한 남색(#0f172a)", st["paperColor"] == "rgb(15, 23, 42)", st["paperColor"])
    print("INFO mobile rect(form w,h)=", st["rect"], flush=True)

    scroll_to(pg, "top")
    pg.screenshot(path=OUT + "/m01_위.png")
    scroll_to(pg, "table")
    pg.screenshot(path=OUT + "/m02_본표.png")
    pg.evaluate("""()=>{var fb=document.getElementById('fv-body'); var t=document.querySelector('#rk-sf-form .rk-sf-tbl tbody tr.sub'); if(t&&fb){ var fr=fb.getBoundingClientRect(); fb.scrollTop += t.getBoundingClientRect().top - fr.top - 320; } }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + "/m03_소계합계.png")
    try:
        pg.locator("#rk-sf-form").screenshot(path=OUT + "/m04_양식_전체.png", timeout=15000)
    except Exception as e:
        print("element shot skip:", e)

    # PNG
    url = pg.evaluate("()=>{try{ return calcPngCanvas().toDataURL('image/png'); }catch(e){ return 'ERR:'+e; }}")
    dims = pg.evaluate("()=>{var c=calcPngCanvas(); return [c.width,c.height];}")
    check("PNG 생성 = 1240×1754 (A4 세로)", url.startswith("data:") and dims == [1240, 1754], dims)
    if url.startswith("data:"):
        open(OUT + "/p01_표준계산서_A4.png", "wb").write(base64.b64decode(url.split(",", 1)[1]))
    check("모바일 pageerror 0", len(errs) == 0, errs[:3])
    b.close()

def run_desktop(p):
    b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("**/*", route)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3000)
    pg.evaluate(lead_js())
    load_calc(pg)
    pg.evaluate("()=>{ try{ openCalculator(0); }catch(e){} }")
    pg.wait_for_timeout(1500)
    pg.evaluate(FILL)
    pg.wait_for_timeout(900)
    st = pg.evaluate(STYLES)
    check("PC 1280 가로 넘침 0", st["docW"] <= 1280, [st["docW"], st["winW"]])
    check("PC 소계/합계 색 동일", st["subBg"] == "rgb(224, 242, 254)" and st["grandBg"] == "rgb(255, 251, 235)", [st["subBg"], st["grandBg"]])
    print("INFO desktop rect(form w,h)=", st["rect"], "docW=", st["docW"], flush=True)
    scroll_to(pg, "top")
    pg.screenshot(path=OUT + "/d01_PC_위.png")
    scroll_to(pg, "table")
    pg.screenshot(path=OUT + "/d02_PC_본표.png")
    try:
        pg.locator("#rk-sf-form").screenshot(path=OUT + "/d03_PC_양식_전체.png", timeout=15000)
    except Exception as e:
        print("element shot skip:", e)
    check("PC pageerror 0", len(errs) == 0, errs[:3])
    b.close()

def check_png_pixels():
    fp = OUT + "/p01_표준계산서_A4.png"
    if not os.path.exists(fp):
        check("PNG 파일 저장됨", False); return
    im = Image.open(fp).convert("RGB")
    w, h = im.size
    # 가장 많이 쓰인 색 상위 목록
    cols = im.getcolors(maxcolors=10000000)
    cols = sorted(cols, reverse=True)[:14]
    print("INFO PNG top colors:", [("#%02X%02X%02X" % c, n) for n, c in cols], flush=True)
    rgb = {c for n, c in cols}
    def has(hexv):
        hv = hexv.replace("#", "")
        t = (int(hv[0:2], 16), int(hv[2:4], 16), int(hv[4:6], 16))
        return t in rgb
    check("PNG 연한 하늘 헤더/피견인차(#EFF6FF)", has("#EFF6FF"))
    check("PNG 구분 열 연한 하늘(#F0F7FF)", has("#F0F7FF"))
    check("PNG 공급자 연한 코랄(#FFF5F5)", has("#FFF5F5"))
    check("PNG 소계 연한 하늘(#E0F2FE)", has("#E0F2FE"))
    check("PNG 합계 아이보리(#FFFBEB)", has("#FFFBEB"))
    slateish = [(n, c) for n, c in cols if 55 <= c[0] <= 105 and 70 <= c[1] <= 120 and 90 <= c[2] <= 140 and c[2] > c[0] + 15]
    check("PNG 테두리 slate 네이비 계열(#475569 안티앨리어싱 포함)", len(slateish) > 0, slateish[:2])
    # pure black #000 / #111111 이 글씨·테두리에 남아 있지 않은지
    blackish = [(n, c) for n, c in cols if c[0] < 30 and c[1] < 30 and c[2] < 30]
    check("PNG 옛 순흑(#111111 이하) 잔존 없음", len(blackish) == 0, blackish[:3])
    check("PNG 크기 1240×1754", (w, h) == (1240, 1754), (w, h))

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode in ("all", "mobile", "desktop"):
        with sync_playwright() as p:
            if mode in ("all", "mobile"):
                run_mobile(p)
            if mode in ("all", "desktop"):
                run_desktop(p)
    if mode in ("all", "png"):
        check_png_pixels()
    print("\nRESULT[%s]:" % mode, "ALL PASS" if not FAIL else ("FAIL %d: %s" % (len(FAIL), FAIL[:5])), flush=True)
    sys.exit(1 if FAIL else 0)
