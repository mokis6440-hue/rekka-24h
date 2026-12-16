#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v710 검증 — 메인 모니터 「내 위치 · 주변·검색 · 날씨」 채널 + 레이저 조준 → 메인 모니터 전환
   + 아래 메뉴 자동 순환/자동 스크롤/확대 + 대기 중 메인 모니터 자동 전환(#105248)

   python3 verify_v710.py          (모바일 393×852 + PC 1280×800 전부)
   python3 verify_v710.py m        (모바일만)
   python3 verify_v710.py pc       (PC·와이드만)

   · 로컬 http 서버로 이 저장소(index.html)를 띄워 확인 (외부 지도·검색·날씨 API 는 허용)
   · 가짜 GPS: 안산시 상록구 부곡동 (37.3345, 126.8636)
   · 화면 캡처: /workspace/shots/v710/
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v710"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ALLOW = ("127.0.0.1", "unpkg.com", "tile.openstreetmap.org", "rekka-ai-proxy.mokis6440.workers.dev",
         "rekka-fleet.mokis6440.workers.dev", "open-meteo.com", "air-quality-api.open-meteo.com")

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

GEOM = """()=>{ var p=document.getElementById('rk-mmap'); if(!p) return null; var pr=p.getBoundingClientRect(); var sels=['.rmm-hd','.rmm-srow','.rmm-chips','.rmm-msg','.rmm-stage','.rmm-wxv'];
 var els=[].slice.call(p.querySelectorAll(sels.join(','))).filter(function(e){ if(e.hidden) return false; var r=e.getBoundingClientRect(); return r.width>1 && r.height>1; });
 var over=[]; for(var i=0;i<els.length;i++) for(var j=i+1;j<els.length;j++){ var a=els[i].getBoundingClientRect(), b=els[j].getBoundingClientRect(); var ix=Math.min(a.right,b.right)-Math.max(a.left,b.left), iy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); if(ix>1 && iy>1) over.push(els[i].className+' x '+els[j].className); }
 var out=[]; els.forEach(function(e){ var r=e.getBoundingClientRect(); out.push(e.className.replace('rkt-mmap ','')+':'+Math.round(r.top)+'-'+Math.round(r.bottom)); });
 var ins=[]; if(!document.getElementById('rmm-srow').hidden){ var q=document.getElementById('rmm-q').getBoundingClientRect(); var cq=document.getElementById('rmm-chips').querySelector('.rmm-qc'); var cr=cq?cq.getBoundingClientRect():null; els.forEach(function(e){ if(e.classList.contains('rmm-msg')){ var m=e.getBoundingClientRect(); if(m.left<q.right && m.right>q.left && m.top<q.bottom && m.bottom>q.top) ins.push('msg가 검색창을 덮음'); if(cr && m.left<cr.right && m.right>cr.left && m.top<cr.bottom && m.bottom>cr.top) ins.push('msg가 카테고리 버튼을 덮음'); } }); }
 return {over: over, cover: ins, rects: out, msgHidden: document.getElementById('rmm-msg').hidden, panel: [Math.round(pr.top), Math.round(pr.bottom)]}; }"""

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

def route(r):
    u = r.request.url
    if any(a in u for a in ALLOW):
        return r.continue_()
    return r.abort()

STATE = """()=>{ try { return window.rkMapCh ? window.rkMapCh.state() : null; } catch(e){ return {err:String(e)}; } }"""
AUTO_STATE = """()=>{ try { return window.rkMap710 ? window.rkMap710.state() : null; } catch(e){ return {err:String(e)}; } }"""
TV_STATE = """()=>{ try { var s = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : {}; var t=document.getElementById('rk-tv611'); return {ch:s.ch, open:s.open, big:!!(t&&t.classList.contains('big')), hidden:!!(t&&t.hidden), cls:t?t.className:''}; } catch(e){ return {err:String(e)}; } }"""
AUDIBLE = """()=>{ var out=[]; try { var list=(window.rkAudioLock&&window.rkAudioLock.all)?window.rkAudioLock.all():[].slice.call(document.querySelectorAll('video,audio')); list.forEach(function(el){ if(!el.paused && !el.muted && el.volume>0 && (el.currentSrc||el.src)) out.push(el.id||el.tagName); }); } catch(e){} return out; }"""
OVER = """()=>{ return {docW: document.documentElement.scrollWidth, winW: window.innerWidth, bodyW: document.body.scrollWidth}; }"""
PANEL_FIT = """()=>{ var p=document.getElementById('rk-mmap'); if(!p) return null; var pr=p.getBoundingClientRect(); var bad=[]; [].slice.call(p.querySelectorAll('.rmm-hd, .rmm-srow, .rmm-chips, .rmm-stage, .rmm-wxv, .rmm-list')).forEach(function(e){ if(e.hidden) return; var r=e.getBoundingClientRect(); if(r.width<1) return; if(r.left < pr.left-1 || r.right > pr.right+1) bad.push((e.className||e.id)+':'+Math.round(r.left)+'-'+Math.round(r.right)+'/'+Math.round(pr.left)+'-'+Math.round(pr.right)); }); return {sw:p.scrollWidth, cw:p.clientWidth, bad:bad, w:Math.round(pr.width), h:Math.round(pr.height)}; }"""

RZP = """()=>{ var tv=document.getElementById('rk-tv611'); var h=document.getElementById('rmm-rz'); if(!tv) return null; var big=tv.classList.contains('big'); var st=tv.closest('.gt-stage'); if(!big && (!h||!st)) return null; var r=h?h.getBoundingClientRect():{left:0,width:0,top:0,height:0}; return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), hh:Math.round(r.height), stageH: st?Math.round(st.offsetHeight):0, styleH: st?(st.style.height||''):'', big: big, rz: (window.rkMap710? window.rkMap710.state().resize : null)}; }"""

def rz_drag(pg, x, y0, y1, steps=10, mid_eval=None):
    pg.mouse.move(x, y0)
    pg.mouse.down()
    for i in range(1, steps + 1):
        pg.mouse.move(x, y0 + (y1 - y0) * i / steps)
        pg.wait_for_timeout(16)
    pg.wait_for_timeout(80)
    mid = None
    if mid_eval:
        mid = mid_eval()
    pg.mouse.up()
    pg.wait_for_timeout(260)
    return mid

def boot(pg, wait_ms=3200):
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_selector("#rk-gate:not([hidden])", timeout=30000)
    pg.wait_for_timeout(wait_ms)
    try:
        pg.evaluate("()=>{ var e=document.querySelector('#rkp-later'); if(e && e.offsetParent!==null){ e.click(); return; } e=document.querySelector('#rkp-go'); if(e && e.offsetParent!==null) e.click(); }")
    except Exception:
        pass
    pg.wait_for_timeout(1200)
    for _ in range(40):
        ok = pg.evaluate("()=>!!document.querySelector('#rk-tv611 .rkt-ch[data-ch=\"map\"]')")
        if ok:
            break
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(300)

def poll(pg, expr, cond, timeout_ms=40000, step=500):
    import time
    t0 = time.time()
    last = None
    while (time.time() - t0) * 1000 < timeout_ms:
        last = pg.evaluate(expr)
        try:
            if cond(last):
                return last
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return last

def launch(p):
    return p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"])

def new_ctx(b, w, h, dsf=2, mobile=True):
    return b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dsf, is_mobile=mobile, has_touch=mobile,
                         locale="ko-KR", geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         permissions=["geolocation"])

def run_mobile(p):
    print("=== 모바일 393×852 ===", flush=True)
    b = launch(p)
    ctx = new_ctx(b, 393, 852, 2, True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("https://**/*", route)
    boot(pg)
    pg.evaluate("()=>{ try{ window.rkMap710.auto(false); }catch(e){} }")
    pg.wait_for_timeout(400)

    # ① 채널 버튼 — 기존 내 주변 CCTV 옆
    chips = pg.evaluate("()=>[].slice.call(document.querySelectorAll('#rkt-chs .rkt-ch')).map(function(b){return b.getAttribute('data-ch');})")
    ci = chips.index("cctv") if "cctv" in chips else -1
    check("모바일 · 채널 버튼 • 내 위치 · • 주변·검색 · • 날씨 추가", all(x in chips for x in ("map", "search", "wx")), chips)
    check("모바일 · 내 주변 CCTV 바로 옆에 내 위치 · 주변·검색", ci >= 0 and ci + 2 < len(chips) and chips[ci + 1] == "map" and chips[ci + 2] == "search", chips[max(0, ci):ci + 4])
    ov = pg.evaluate(OVER)
    check("모바일 · 대문 가로 넘침 0", ov["docW"] <= ov["winW"], ov)

    # ② • 내 위치 채널 → 지도 + 레키 핀 + 주변 도로
    pg.evaluate("()=>{ var b=document.querySelector('#rkt-chs .rkt-ch[data-ch=\"map\"]'); if(b) b.click(); }")
    st = poll(pg, STATE, lambda s: s and s.get("open") and s.get("map") and s.get("map", {}).get("tile") == 1, 15000, 400)
    pg.wait_for_timeout(800)
    st = pg.evaluate(STATE)
    check("모바일 · • 내 위치 → 메인 모니터 지도 열림(타일 로드)", bool(st and st.get("open") and st.get("map") and st["map"].get("tile") == 1), json.dumps(st, ensure_ascii=False)[:260])
    check("모바일 · 내 GPS + 행정동 표시(부곡동)", bool(st and st.get("map", {}).get("me") and "부곡동" in (st.get("where") or "")), (st or {}).get("where"))
    mepin = pg.evaluate("()=>{ var i=document.querySelector('#rk-mmap .rmm-mepin img'); return i ? {src:i.getAttribute('src'), ok:i.complete && i.naturalWidth>0} : null; }")
    check("모바일 · 레키 핀(내 위치) 표시", bool(mepin and mepin.get("ok") and "rekki" in (mepin.get("src") or "")), mepin)
    fit = pg.evaluate(PANEL_FIT)
    check("모바일 · 내 위치 판 가로 넘침 0(머리줄·탭·지도)", bool(fit and fit["sw"] <= fit["cw"] + 1 and not fit["bad"]), fit)
    pg.screenshot(path=os.path.join(OUT, "m01_map.png"))

    # ③ • 주변·검색 → 검색 결과 핀 + 목록
    pg.evaluate("()=>{ var b=document.getElementById('rmm-tb-sr'); if(b) b.click(); }")
    pg.wait_for_timeout(700)
    srvis = pg.evaluate("()=>{ var s=document.getElementById('rmm-srow'); var c=document.getElementById('rmm-chips'); return {srow: !!(s && !s.hidden), chips: !!(c && !c.hidden), nchips: document.querySelectorAll('#rmm-chips .rmm-qc').length}; }")
    check("모바일 · • 주변·검색 → 검색창·빠른 검색 칩 표시", srvis["srow"] and srvis["chips"] and srvis["nchips"] >= 6, srvis)
    gid = pg.evaluate(GEOM)
    check("모바일 · • 주변·검색 첫 화면 — 안내 박스가 검색창·카테고리 버튼을 덮지 않음(겹침 0)", bool(gid and not gid["over"] and not gid["cover"] and gid["msgHidden"]), gid)
    pg.screenshot(path=os.path.join(OUT, "m02a_search_idle.png"))
    pg.evaluate("""()=>{ var i=document.getElementById('rmm-q'); i.value='안산 부곡동 분식'; i.dispatchEvent(new Event('input',{bubbles:true})); var g=document.getElementById('rmm-go'); g.click(); }""")
    st2 = poll(pg, STATE, lambda s: s and s.get("n", 0) >= 1 and s.get("query") == "안산 부곡동 분식", 45000, 700)
    pg.wait_for_timeout(700)
    st2 = pg.evaluate(STATE)
    if (st2 or {}).get("n", 0) < 2:
        # 검색 AI 결과가 한 곳뿐이면 다른 말로 한 번 더 (새 검색어로 한 번 더)
        pg.evaluate("""()=>{ var i=document.getElementById('rmm-q'); i.value='안산시 상록구 부곡동 맛집'; i.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('rmm-go').click(); }""")
        st2 = poll(pg, STATE, lambda s: s and s.get("query") == "안산시 상록구 부곡동 맛집" and s.get("n", 0) >= 1, 45000, 700)
        pg.wait_for_timeout(700)
        st2 = pg.evaluate(STATE)
    n = (st2 or {}).get("n", 0); pins = (st2 or {}).get("pins", 0)
    check("모바일 · 주변·검색 결과 도착(장소 2곳 이상)", n >= 2, (st2 or {}).get("items"))
    check("모바일 · 지도 위 실제 장소 핀 2개 이상", pins >= 2, "pins=%s n=%s" % (pins, n))
    lc = pg.evaluate("()=>({items: document.querySelectorAll('#rmm-list .rmm-it').length, hidden: document.getElementById('rmm-list').hidden, first: (document.querySelector('#rmm-list .rmm-it')||{}).textContent||''})")
    check("모바일 · 결과 목록(이름·업종·거리) 표시", lc["items"] == n and lc["items"] >= 2 and not lc["hidden"], lc)
    fit2 = pg.evaluate(PANEL_FIT)
    check("모바일 · 주변·검색 판 가로 넘침 0", bool(fit2 and fit2["sw"] <= fit2["cw"] + 1 and not fit2["bad"]), fit2)
    gres = pg.evaluate(GEOM)
    check("모바일 · 검색 결과 화면 — 안내 줄이 검색창·목록·지도를 덮지 않음(겹침 0)", bool(gres and not gres["over"] and not gres["cover"]), gres)
    pg.screenshot(path=os.path.join(OUT, "m02_search.png"))

    # 핀·목록 선택 동작
    pg.evaluate("()=>{ var b=document.querySelector('#rmm-list .rmm-it[data-ix=\"1\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(400)
    st3 = pg.evaluate(STATE)
    check("모바일 · 목록 항목 선택 → 선택 표시", st3 and st3.get("ix") == 1, (st3 or {}).get("ix"))

    # ④ 전체화면(⛶) 확장 지원
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(900)
    tvb = pg.evaluate(TV_STATE)
    fitb = pg.evaluate(PANEL_FIT)
    ovb = pg.evaluate(OVER)
    check("모바일 · 전체화면(⛶) 확장 — 판 유지·가로 넘침 0", bool(tvb.get("big") and fitb and fitb["sw"] <= fitb["cw"] + 1 and not fitb["bad"] and ovb["docW"] <= ovb["winW"]), {"tv": tvb, "fit": fitb, "ov": ovb})
    pg.screenshot(path=os.path.join(OUT, "m03_big.png"))
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(600)

    # ⑤ 말 — "내 위치 보여줘" → 레이저 조준(채널 버튼) → 메인 모니터로 올려 쏘기
    pg.evaluate("()=>{ try{ window.rkGateSay('내 위치 보여줘'); }catch(e){} }")
    lz = poll(pg, "()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); var f=t?t.querySelector('.rmm-tframe'):null; var br=t?t.querySelector('.rkl-br'):null; var eq=false, sc=''; if(t&&f){ var a=t.getBoundingClientRect(), b=f.getBoundingClientRect(); eq=Math.abs(a.left-b.left)<1.5&&Math.abs(a.top-b.top)<1.5&&Math.abs(a.right-b.right)<1.5&&Math.abs(a.bottom-b.bottom)<1.5; sc=getComputedStyle(t).transform; } var chip=document.querySelector('#rkl-chips .rkl-chip.rmm-shot'); var hint=document.querySelector('#rk-gate .rkl-hint'); var hd=hint?getComputedStyle(hint).display:'none'; return {tile:t?t.getAttribute('data-k'):'', frame:!!f, fit:eq, scale:sc, brShown: br? (getComputedStyle(br).display!=='none' && br.getBoundingClientRect().width>0) : false, chipShot:!!chip, chipFrame: chip? !!chip.querySelector('.rmm-tframe') : false, tvFrame: !!document.querySelector('#rk-tv611 .rmm-tframe, #rk-tv611 .rkl-laser'), lz: document.querySelectorAll('.rmm-lz').length, hint: hd}; }", lambda r: r and r.get("tile") == "now" and r.get("frame"), 3000, 100)
    check("모바일 · 말 걸면 아래 카드(12 실시간 위치) 1개에만 1:1 레이저 사각 테두리", bool(lz and lz.get("tile") == "now" and lz.get("frame") and lz.get("fit") and not lz.get("brShown")), lz)
    check("모바일 · 레이저 테두리 카드와 함께 확대(scale) · 메인 모니터엔 레이저 테두리 없음 · 하단 중복 안내줄 숨김", bool(lz and lz.get("scale", "none") != "none" and not lz.get("tvFrame") and lz.get("lz", 0) == 0 and lz.get("hint") == "none"), lz)
    check("모바일 · 쏜 메뉴 칩에도 1:1 레이저 테두리(약간 커짐)", bool(lz and lz.get("chipShot") and lz.get("chipFrame")), lz)
    pg.screenshot(path=os.path.join(OUT, "m04_laser_voice.png"))
    tvv = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "map" and not t.get("hidden"), 4000, 200)
    pg.wait_for_timeout(500)
    stv = pg.evaluate(STATE)
    check("모바일 · 말 → 1번 메인 모니터 내 위치 열림", bool(tvv and tvv.get("ch") == "map" and stv and stv.get("open")), tvv)
    aud = pg.evaluate(AUDIBLE)
    has_solo = pg.evaluate("()=>!!(window.rkAudioLock && window.rkAudioSolo)")
    check("모바일 · 지도 채널은 소리 없음 · 오디오 단일화 모듈 유지", len(aud) == 0 and has_solo, {"audible": aud, "solo": has_solo})

    # ⑥ 말 — "CCTV 켜줘" / "라디오 틀어줘" (가벼운 채널은 메인 모니터)
    pg.evaluate("()=>{ window.rkGateSay('CCTV 켜줘'); }")
    tvc = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "cctv", 4000, 200)
    check("모바일 · 말 “CCTV 켜줘” → 메인 모니터 내 주변 CCTV", bool(tvc and tvc.get("ch") == "cctv"), tvc)
    # ⑥-b CCTV 전체화면(⛶) 뷰어 보완 (#105794·#105800·#105807)
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(1200)
    cb = pg.evaluate("""()=>{ var tv=document.getElementById('rk-tv611'); var x=document.getElementById('rmm-bigx'); var s=document.querySelector('.rkt-cctv-state'); var vb=document.querySelector('.rkc-vbadge'); var views=tv.querySelector('.rkc-views'); function r(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]; }
      var stateCut=null; if (s){ var old=s.textContent; s.textContent='실시간 재생 중 · 순산터널'; stateCut = s.scrollWidth > s.clientWidth+1; s.textContent=old; }
      var vbt = vb? parseFloat(getComputedStyle(vb).top) : -1;
      var sr=r(s), vr=r(views); var ov=false; if(sr&&vr){ ov = (Math.min(sr[2],vr[2])-Math.max(sr[0],vr[0]) > 1) && (Math.min(sr[3],vr[3])-Math.max(sr[1],vr[1]) > 1); }
      var xr=r(x); var xv=false; if(xr&&vr){ xv = (Math.min(xr[2],vr[2])-Math.max(xr[0],vr[0]) > 1) && (Math.min(xr[3],vr[3])-Math.max(xr[1],vr[1]) > 1); }
      return {big: tv.classList.contains('big'), cctvBig: tv.classList.contains('rmm-cctv-big'), xDisp: x?getComputedStyle(x).display:'', xRect:xr, xOverlapViews:xv, stateCut:stateCut, stateOverlap:ov, vbTop: vbt, tvH: Math.round(tv.getBoundingClientRect().height), winW: window.innerWidth}; }""")
    check("모바일 · CCTV 전체화면 — 우측 상단 ✕ 닫기 버튼 표시", bool(cb["big"] and cb["cctvBig"] and cb["xDisp"] != "none" and cb["xRect"] and cb["xRect"][1] <= 90 and cb["xRect"][2] >= cb["winW"] - 60 and not cb.get("xOverlapViews")), cb)
    check("모바일 · CCTV 전체화면 — 「실시간 재생 중 · 순산터널」 잘림 없음 · 머리줄과 겹침 없음", bool(cb["stateCut"] is False and not cb["stateOverlap"]), cb)
    check("모바일 · CCTV 전체화면 — 하단 제목 바를 좌상단 배지로 올림(원본 영상 글씨 안 가림)", bool(cb["vbTop"] > 0 and cb["vbTop"] < cb["tvH"] * 0.3), cb)
    pg.screenshot(path=os.path.join(OUT, "m06b_cctv_big.png"))
    pg.evaluate("()=>{ var x=document.getElementById('rmm-bigx'); if(x) x.click(); }")
    pg.wait_for_timeout(700)
    cbx = pg.evaluate("()=>({big:document.getElementById('rk-tv611').classList.contains('big'), ch:window.rkTV611.state().ch})")
    check("모바일 · CCTV 전체화면 ✕ 한 번으로 닫힘(이전 화면 복귀)", bool((not cbx["big"]) and cbx["ch"] == "cctv"), cbx)
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ window.rkGateSay('라디오 틀어줘'); }")
    tvr = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "radio", 4000, 200)
    check("모바일 · 말 “라디오 틀어줘” → 메인 모니터 라디오", bool(tvr and tvr.get("ch") == "radio"), tvr)

    # ⑦ 복잡한 서류 — "표준계산서 보여줘" → 레이저 조준 → 1:1 대화방 전환 + 계산서 칸
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ window.rkGateSay('표준계산서 보여줘'); }")
    shot_tile = poll(pg, "()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); return {laser: !!t, k: t?t.getAttribute('data-k'):'', frame: !!(t&&t.querySelector('.rmm-tframe')), lz: document.querySelectorAll('.rmm-lz').length, tvFrame: !!document.querySelector('#rk-tv611 .rmm-tframe')}; }", lambda r: r and r.get("laser"), 1600, 100)
    pg.screenshot(path=os.path.join(OUT, "m05_tile_laser.png"))
    room = poll(pg, "()=>{ var v=document.getElementById('rk-vs'); return {on: !!(v && !v.hidden && v.classList.contains('on'))}; }", lambda r: r and r.get("on"), 5000, 200)
    check("모바일 · 복잡한 서류 → 레이저 조준 뒤 1:1 대화방(#rk-vs) 전환", bool(room and room.get("on") and shot_tile and shot_tile.get("laser") and shot_tile.get("k") == "fee" and shot_tile.get("frame")), {"room": room, "tile": shot_tile})
    pg.wait_for_timeout(900)
    pane = pg.evaluate("""()=>{ var vis=[]; [].slice.call(document.querySelectorAll('#rk-vs [id^="vs-tv-"]')).forEach(function(e){ var r=e.getBoundingClientRect(); if(!e.hidden && r.width>10 && r.height>10) vis.push(e.id); }); return {vis: vis}; }""")
    check("모바일 · 대화방에서 표준요금 계산서 칸 열림", any("doc" in v for v in pane.get("vis", [])), pane)
    pg.screenshot(path=os.path.join(OUT, "m06_room_doc.png"))
    pg.evaluate("()=>{ try{ if(window.rkVsMin) window.rkVsMin(); }catch(e){} }")
    pg.wait_for_timeout(900)

    # ⑧ 터치 — 아래 멀티 모니터 타일(실시간 위치=내 위치) → 살짝 커짐 + 레이저 → 메인 모니터로 올려 쏘기
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    tapfx = poll(pg, "()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), chip: (document.querySelector('#rkl-chips .rkl-chip.rmm-shot')||{}).textContent||''})", lambda r: r and (r.get("laser") or r.get("chip")), 1600, 100)
    check("모바일 · 타일 터치 → 먼저 살짝 커짐 + 레이저 조준 표시", tapfx["laser"] or bool(tapfx["chip"]), tapfx)
    pg.screenshot(path=os.path.join(OUT, "m07_tap_laser.png"))
    tvt = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "map", 5000, 200)
    pg.wait_for_timeout(600)
    stt = pg.evaluate(STATE)
    check("모바일 · 타일 터치 → 1번 메인 모니터 내 위치 열림", bool(tvt and tvt.get("ch") == "map" and stt and stt.get("open")), tvt)
    pg.screenshot(path=os.path.join(OUT, "m08_tap_to_tv.png"))

    # ⑧-a 카드를 손으로 잡고 위로 쓱 끌어 올리기(#105710) — 좌우 스와이프는 장 넘김 유지
    pg.evaluate("()=>{ try{ window.rkLaser675.goto(0); }catch(e){} }")
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ window.scrollTo(0,0); }catch(e){} }")
    pg.wait_for_timeout(200)
    tc = pg.evaluate("()=>{ var pe=document.getElementById('gt-pages'); var t=document.querySelector('#gt-pages .gt-ch[data-k=\"cctv\"]'); var r=t.getBoundingClientRect(); var pr=pe.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height*0.62), vis: r.left>=pr.left-2 && r.right<=pr.right+2 && r.top>0 && r.bottom<(window.innerHeight||852)}; }")
    pg.mouse.move(tc["x"], tc["y"]); pg.mouse.down()
    for i in range(1, 9):
        pg.mouse.move(tc["x"], tc["y"] - 80 * i / 8); pg.wait_for_timeout(16)
    pg.wait_for_timeout(140)
    fx = pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); return {k: t?t.getAttribute('data-k'):'', frame: !!(t&&t.querySelector('.rmm-tframe')), shot: !!document.querySelector('#rkl-chips .rkl-chip.rmm-shot'), scale: t?getComputedStyle(t).transform:''}; }")
    pg.screenshot(path=os.path.join(OUT, "m09_dragup_laser.png"))
    pg.mouse.up()
    check("모바일 · 카드를 위로 쓱 끌어 올리면 살짝 커짐 + 레이저 1:1 테두리 조준", bool(fx.get("k") == "cctv" and fx.get("frame") and fx.get("shot") and fx.get("scale", "none") != "none"), fx)
    tvu = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "cctv", 5000, 200)
    check("모바일 · 위로 끌어 올린 카드가 1번 메인 모니터로 바로 올라가 열림", bool(tvu and tvu.get("ch") == "cctv"), tvu)
    pg.wait_for_timeout(500)
    ch_before = pg.evaluate("()=>window.rkTV611.state().ch")
    tc2 = pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-page:not([hidden]) .gt-ch'); var r=t.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)}; }")
    pg.mouse.move(tc2["x"], tc2["y"]); pg.mouse.down()
    for i in range(1, 9):
        pg.mouse.move(tc2["x"] - 140 * i / 8, tc2["y"] - 12 * i / 8); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(500)
    fx2 = pg.evaluate("()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), ch: window.rkTV611.state().ch, room: (function(){var v=document.getElementById('rk-vs'); return !!(v && !v.hidden && v.classList.contains('on'));})()})")
    check("모바일 · 좌우 스와이프(|Δx|>|Δy|)는 위로 끌기로 오인하지 않음(장 넘김 경로 유지)", bool((not fx2["laser"]) and fx2["ch"] == ch_before and not fx2["room"]), fx2)

    # ⑧-b 메인 모니터 아래 테두리 손잡이 — 고무줄처럼 실시간 크기 조절(#105655·#105673)
    pg.evaluate("()=>{ try{ window.scrollTo(0,0); }catch(e){} }")
    pg.wait_for_timeout(200)
    rz0 = pg.evaluate(RZP)
    check("모바일 · 메인 모니터 아래 리사이즈 손잡이 표시", bool(rz0 and rz0["hh"] >= 8 and rz0["stageH"] > 120 and not rz0["big"]), rz0)
    base_h = rz0["stageH"] if rz0 else 0
    mid1 = rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 100, 10, lambda: pg.evaluate(RZP))
    rz1 = pg.evaluate(RZP)
    check("모바일 · 아래로 당기면 손가락 따라 실시간으로 커짐(고무줄)", bool(mid1 and mid1["stageH"] > base_h + 80 and abs(mid1["stageH"] - (base_h + 100)) <= 6), {"base": base_h, "mid": mid1 and mid1["stageH"], "after": rz1 and rz1["stageH"]})
    check("모바일 · 손 뗀 높이 그대로 유지(고정 단계로 뚝 끊기지 않음)", bool(rz1 and rz1["stageH"] > base_h + 80 and rz1["styleH"] and abs(rz1["stageH"] - mid1["stageH"]) <= 2), {"rect": rz1 and rz1["stageH"], "style": rz1 and rz1["styleH"], "mid": mid1 and mid1["stageH"]})
    pg.screenshot(path=os.path.join(OUT, "m10_resize_mid.png"))
    mid2 = rz_drag(pg, rz0["x"], rz1["y"] - 0, rz1["y"] + 60, 8, lambda: pg.evaluate(RZP))
    rz2 = pg.evaluate(RZP)
    check("모바일 · 이어서 더 당기면 그 높이에서 또 부드럽게 커짐", bool(mid2 and mid2["stageH"] >= rz1["stageH"] and mid2["stageH"] > 0), {"prev": rz1["stageH"], "mid2": mid2 and mid2["stageH"], "after": rz2 and rz2["stageH"]})
    rz_drag(pg, rz0["x"], rz2["y"], rz2["y"] - 500, 12)
    rz3 = pg.evaluate(RZP)
    check("모바일 · 위로 밀면 기본 높이로 복원", bool(rz3 and abs(rz3["stageH"] - base_h) <= 3 and not rz3["styleH"]), {"base": base_h, "now": rz3 and rz3["stageH"], "style": rz3 and rz3["styleH"]})
    rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 640, 16)
    rz4 = pg.evaluate(RZP)
    check("모바일 · 끝까지 깊게 당겨 손 떼면 전체화면(⛶)으로 딱 붙음", bool(rz4 and rz4["big"]), rz4)
    pg.screenshot(path=os.path.join(OUT, "m11_resize_full.png"))
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(700)
    rz5 = pg.evaluate(RZP)
    check("모바일 · 전체화면 닫으면 기본 높이로 돌아옴", bool(rz5 and not rz5["big"] and abs(rz5["stageH"] - base_h) <= 3), rz5)

    # ⑧-c 두 번째 터치(더블 탭) → 그 메뉴의 실제 개별 화면 (#105847)
    pg.evaluate("()=>{ try{ window.scrollTo(0,0); }catch(e){} }")
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    pg.wait_for_timeout(2000)
    ch1 = pg.evaluate("()=>window.rkTV611.state().ch")
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    sheet = poll(pg, "()=>{ var vis=[]; [].slice.call(document.querySelectorAll('[id$=\"-sheet\"]')).forEach(function(e){ if(!e.hidden && e.getBoundingClientRect().width>10) vis.push(e.id); }); return {vis: vis}; }", lambda r: r and len(r.get("vis", [])) > 0, 3500, 200)
    check("모바일 · 첫 터치 = 메인 모니터 미리보기, 두 번째 터치 = 개별 화면(시트) 바로 열림", bool(ch1 == "map" and sheet and len(sheet["vis"]) > 0 and "rk-fb-sheet" not in sheet["vis"]), {"ch1": ch1, "sheet": sheet})
    pg.screenshot(path=os.path.join(OUT, "m09b_double_individual.png"))

    # ⑨ 대기 상태 자동 전환(#105248) — 새로 열고 아무것도 만지지 않는다(같은 페이지를 새로고침)
    pg2 = pg
    errs2 = errs
    boot(pg2, 2600)
    las = poll(pg2, "()=>{ var s=window.rkMap710.state(); return {k: s.laser && s.laser.key ? s.laser.key : (s.laser && s.laser.k) || '', laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), shot: !!document.querySelector('.rkl-chip.rmm-shot')}; }",
               lambda r: r and r.get("laser"), 9000, 300)
    check("모바일 · 대기 중 아래 메뉴 자동 순환 + 레이저 조준(약간 커짐)", bool(las and las.get("laser") and las.get("shot")), las)
    autoch = poll(pg2, "()=>{ var a=window.rkMap710.state().auto; var t=window.rkTV611.state(); return {chIdx:a.chIdx, chCur:a.chCur, ch:t.ch, lastChAt:a.lastChAt}; }",
                  lambda r: r and r.get("chIdx", -1) >= 0 and r.get("ch") == r.get("chCur"), 26000, 600)
    check("모바일 · 대기 중 1번 메인 모니터 채널 자동 전환(내 위치)", bool(autoch and autoch.get("chIdx", -1) >= 0 and autoch.get("ch") == autoch.get("chCur")), autoch)
    pg2.screenshot(path=os.path.join(OUT, "m09_auto_channel.png"))
    aud2 = pg2.evaluate(AUDIBLE)
    check("모바일 · 자동 전환 채널도 소리 없음(무음 진입)", len(aud2) == 0, aud2)

    # 사용자가 터치하면 즉시 자동 전환 멈춤
    pg2.evaluate("()=>{ var b=document.body; b.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, pointerId:1})); b.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, pointerId:1})); }")
    pg2.wait_for_timeout(300)
    as1 = pg2.evaluate("()=>{ var a=window.rkMap710.state().auto; return {hold: a.hold, now: Date.now(), ch: window.rkTV611.state().ch, chIdx: a.chIdx}; }")
    pg2.wait_for_timeout(4200)
    as2 = pg2.evaluate("()=>{ var a=window.rkMap710.state().auto; return {now: Date.now(), ch: window.rkTV611.state().ch, chIdx: a.chIdx}; }")
    check("모바일 · 터치하면 자동 전환 즉시 멈춤(사용자 선택 우선)", as1["hold"] > as1["now"] and as2["ch"] == as1["ch"] and as2["chIdx"] == as1["chIdx"], {"before": as1, "after": as2})
    check("모바일 · pageerror 0건", len(errs) == 0 and len(errs2) == 0, (errs + errs2)[:4])
    ctx.close()
    b.close()

def run_pc(p):
    print("=== PC 1280×800 ===", flush=True)
    b = launch(p)
    ctx = new_ctx(b, 1280, 800, 1, False)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.route("https://**/*", route)
    boot(pg, 3600)
    pg.evaluate("()=>{ try{ window.rkMap710.auto(false); }catch(e){} }")
    pg.wait_for_timeout(500)
    wide = pg.evaluate("()=>{ var g=document.getElementById('rk-gate'); return {wide: !!(g && g.classList.contains('rkl-wide')), tvopen: !!(g && g.classList.contains('rkl-tvopen'))}; }")
    check("PC · 대문 넓은(와이드) 화면", wide["wide"], wide)
    ov = pg.evaluate(OVER)
    check("PC · 대문 가로 넘침 0", ov["docW"] <= ov["winW"], ov)
    chips = pg.evaluate("()=>[].slice.call(document.querySelectorAll('#rkt-chs .rkt-ch')).map(function(b){return b.getAttribute('data-ch');})")
    check("PC · 새 채널 버튼 존재(내 위치·주변·검색·날씨)", all(x in chips for x in ("map", "search", "wx")), chips)

    # 말 → 와이드 대문의 1번 메인 모니터를 열며 내 위치
    pg.evaluate("()=>{ window.rkGateSay('내 위치 보여줘'); }")
    lz = poll(pg, "()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); var f=t?t.querySelector('.rmm-tframe'):null; var br=t?t.querySelector('.rkl-br'):null; var eq=false, sc=''; if(t&&f){ var a=t.getBoundingClientRect(), b=f.getBoundingClientRect(); eq=Math.abs(a.left-b.left)<1.5&&Math.abs(a.top-b.top)<1.5&&Math.abs(a.right-b.right)<1.5&&Math.abs(a.bottom-b.bottom)<1.5; sc=getComputedStyle(t).transform; } var chip=document.querySelector('#rkl-chips .rkl-chip.rmm-shot'); var hint=document.querySelector('#rk-gate .rkl-hint'); var hd=hint?getComputedStyle(hint).display:'none'; return {tile:t?t.getAttribute('data-k'):'', frame:!!f, fit:eq, scale:sc, brShown: br? (getComputedStyle(br).display!=='none' && br.getBoundingClientRect().width>0) : false, chipShot:!!chip, chipFrame: chip? !!chip.querySelector('.rmm-tframe') : false, tvFrame: !!document.querySelector('#rk-tv611 .rmm-tframe, #rk-tv611 .rkl-laser'), lz: document.querySelectorAll('.rmm-lz').length, hint: hd}; }", lambda r: r and r.get("tile") == "now" and r.get("frame"), 2500, 100)
    check("PC · 말 걸면 아래 카드(12 실시간 위치) 1개에만 1:1 레이저 사각 테두리 · 메인 모니터엔 테두리 없음 · 하단 중복 안내줄 숨김", bool(lz and lz.get("tile") == "now" and lz.get("frame") and lz.get("fit") and not lz.get("brShown") and not lz.get("tvFrame") and lz.get("hint") == "none"), lz)
    tvm = poll(pg, "()=>{ var g=document.getElementById('rk-gate'); var t=document.getElementById('rk-tv611'); return {tvopen: !!(g && g.classList.contains('rkl-tvopen')), ch: window.rkTV611.state().ch, on: !!(t && !t.hidden && t.classList.contains('on'))}; }",
               lambda r: r and r.get("ch") == "map" and r.get("on"), 6000, 250)
    stm = poll(pg, STATE, lambda s: s and s.get("open") and s.get("map") and s.get("map", {}).get("tile") == 1, 15000, 400)
    pg.wait_for_timeout(700)
    stm = pg.evaluate(STATE)
    check("PC · 말 → 메인 모니터 내 위치 지도 열림", bool(tvm and tvm.get("ch") == "map" and stm and stm.get("open") and stm.get("map", {}).get("tile") == 1), {"tv": tvm, "st": json.dumps(stm, ensure_ascii=False)[:200]})
    fitm = pg.evaluate(PANEL_FIT)
    ovm = pg.evaluate(OVER)
    check("PC · 내 위치 판 가로 넘침 0", bool(fitm and fitm["sw"] <= fitm["cw"] + 1 and not fitm["bad"] and ovm["docW"] <= ovm["winW"]), {"fit": fitm, "ov": ovm})
    pg.screenshot(path=os.path.join(OUT, "p01_map.png"))

    # PC 마우스 드래그 — 메인 모니터 아래 손잡이로 높이 조절
    rz0 = pg.evaluate(RZP)
    check("PC · 메인 모니터 아래 리사이즈 손잡이 표시", bool(rz0 and rz0["hh"] >= 8 and rz0["stageH"] > 120 and not rz0["big"]), rz0)
    pcbase = rz0["stageH"] if rz0 else 0
    midp = rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 26, 8, lambda: pg.evaluate(RZP))
    rzp1 = pg.evaluate(RZP)
    check("PC · 마우스로 아래로 당기면 실시간으로 커지고 손 뗀 높이 유지", bool(midp and rzp1 and midp["stageH"] > pcbase + 3 and rzp1["stageH"] >= midp["stageH"] - 2 and not rzp1["big"]), {"base": pcbase, "mid": midp and midp["stageH"], "after": rzp1 and rzp1["stageH"]})
    pg.screenshot(path=os.path.join(OUT, "p04_resize_mid.png"))
    rz_drag(pg, rz0["x"], rzp1["y"], rzp1["y"] - 400, 10)
    rzp2 = pg.evaluate(RZP)
    check("PC · 위로 밀면 기본 높이로 복원", bool(rzp2 and abs(rzp2["stageH"] - pcbase) <= 3 and not rzp2["styleH"]), {"base": pcbase, "now": rzp2 and rzp2["stageH"]})

    # • 주변·검색 첫 화면(검색어 없이) — 안내 박스가 검색창·카테고리 버튼을 덮지 않는지
    pg.evaluate("()=>{ window.rkGateSay('주변 검색'); }")
    pg.wait_for_timeout(2000)
    gid = pg.evaluate(GEOM)
    check("PC · • 주변·검색 첫 화면 — 안내 박스가 검색창·카테고리 버튼을 덮지 않음(겹침 0)", bool(gid and not gid["over"] and not gid["cover"] and gid["msgHidden"]), gid)
    pg.screenshot(path=os.path.join(OUT, "p00_search_idle.png"))

    # 말 — "안산 부곡동 분식" → 핀 + 목록
    pg.evaluate("()=>{ window.rkGateSay('안산 부곡동 분식'); }")
    sts = poll(pg, STATE, lambda s: s and s.get("query") == "안산 부곡동 분식" and s.get("n", 0) >= 1, 45000, 700)
    pg.wait_for_timeout(800)
    sts = pg.evaluate(STATE)
    check("PC · “안산 부곡동 분식” → 지도 핀 + 목록", bool(sts and sts.get("n", 0) >= 2 and sts.get("pins", 0) >= 2), json.dumps(sts, ensure_ascii=False)[:260] if sts else None)
    fit2 = pg.evaluate(PANEL_FIT)
    check("PC · 주변·검색 판 가로 넘침 0", bool(fit2 and fit2["sw"] <= fit2["cw"] + 1 and not fit2["bad"]), fit2)
    gres = pg.evaluate(GEOM)
    check("PC · 검색 결과 화면 — 안내 줄이 검색창·목록·지도를 덮지 않음(겹침 0)", bool(gres and not gres["over"] and not gres["cover"]), gres)
    pg.screenshot(path=os.path.join(OUT, "p02_search.png"))

    # 타일 터치 — 고속도로 CCTV
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"cctv\"]'); if(t) t.click(); }")
    tvc = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "cctv", 5000, 200)
    check("PC · 타일 터치 → 메인 모니터 내 주변 CCTV 로 올려 쏨", bool(tvc and tvc.get("ch") == "cctv"), tvc)
    pg.wait_for_timeout(700)
    pg.screenshot(path=os.path.join(OUT, "p03_tap_cctv.png"))
    ov3 = pg.evaluate(OVER)
    check("PC · 끝까지 가로 넘침 0", ov3["docW"] <= ov3["winW"], ov3)
    # PC — 끝까지 깊게 당기면 전체화면으로 스냅
    rz9 = pg.evaluate(RZP)
    if rz9 and not rz9["big"]:
        rz_drag(pg, rz9["x"], rz9["y"], rz9["y"] + 520, 14)
        rzf = pg.evaluate(RZP)
        check("PC · 끝까지 깊게 당겨 손 떼면 전체화면(⛶)으로 딱 붙음", bool(rzf and rzf["big"]), rzf)
        pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
        pg.wait_for_timeout(700)
        rzg = pg.evaluate(RZP)
        check("PC · 전체화면 닫으면 기본 높이로 돌아옴", bool(rzg and not rzg["big"] and abs(rzg["stageH"] - pcbase) <= 3), rzg)
    check("PC · pageerror 0건", len(errs) == 0, errs[:4])
    ctx.close()
    b.close()

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as pw:
        if which in ("all", "m"):
            run_mobile(pw)
        if which in ("all", "pc"):
            run_pc(pw)
    print("\n==== " + ("ALL PASS" if not FAIL else ("FAILED %d: %s" % (len(FAIL), "; ".join(FAIL[:6])))) + " ====", flush=True)
    sys.exit(0 if not FAIL else 1)
