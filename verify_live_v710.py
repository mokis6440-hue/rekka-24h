#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v710 실서버 확인 — https://rekka24h.kr/rekka-24h/ (실제 배포본)

   python3 verify_live_v710.py        (모바일 393×852 + PC 1280×800)
   python3 verify_live_v710.py m
   python3 verify_live_v710.py pc

   · 실서버에서 새 스크립트·채널 버튼(내 위치·주변·검색·날씨) 확인
   · • 내 위치(지도 타일·레키 핀) / • 주변·검색(실제 장소 핀+목록) / 전체화면 확장
   · 말 "내 위치 보여줘" → 레이저 조준 → 1번 메인 모니터 전환 / "표준계산서 보여줘" → 1:1 대화방
   · 대기 중 자동 전환(#105248) — 무음 · 터치 시 즉시 정지
   · 가로 넘침 0 · pageerror 0 · 화면 캡처 /workspace/shots/v710_live/
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/"
OUT = "/workspace/shots/v710_live"
os.makedirs(OUT, exist_ok=True)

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

STATE = """()=>{ try { return window.rkMapCh ? window.rkMapCh.state() : null; } catch(e){ return {err:String(e)}; } }"""
TV_STATE = """()=>{ try { var s = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : {}; var t=document.getElementById('rk-tv611'); return {ch:s.ch, open:s.open, big:!!(t&&t.classList.contains('big')), hidden:!!(t&&t.hidden)}; } catch(e){ return {err:String(e)}; } }"""
AUD = """()=>{ var out=[]; try { var list=(window.rkAudioLock&&window.rkAudioLock.all)?window.rkAudioLock.all():[].slice.call(document.querySelectorAll('video,audio')); list.forEach(function(el){ if(!el.paused && !el.muted && el.volume>0 && (el.currentSrc||el.src)) out.push(el.id||el.tagName); }); } catch(e){} return out; }"""
FIT = """()=>{ var p=document.getElementById('rk-mmap'); if(!p) return null; var pr=p.getBoundingClientRect(); var bad=[]; [].slice.call(p.querySelectorAll('.rmm-hd, .rmm-srow, .rmm-chips, .rmm-stage, .rmm-wxv, .rmm-list')).forEach(function(e){ if(e.hidden) return; var r=e.getBoundingClientRect(); if(r.width<1) return; if(r.left < pr.left-1 || r.right > pr.right+1) bad.push(e.className); }); return {sw:p.scrollWidth, cw:p.clientWidth, bad:bad, docW: document.documentElement.scrollWidth, winW: window.innerWidth}; }"""

def poll(pg, expr, cond, timeout_ms=40000, step=500):
    t0 = time.time(); last = None
    while (time.time() - t0) * 1000 < timeout_ms:
        last = pg.evaluate(expr)
        try:
            if cond(last):
                return last
        except Exception:
            pass
        pg.wait_for_timeout(step)
    return last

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

def boot(pg, wait_ms=3500):
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_selector("#rk-gate:not([hidden])", timeout=30000)
    pg.wait_for_timeout(wait_ms)
    try:
        pg.evaluate("()=>{ var e=document.querySelector('#rkp-later'); if(e && e.offsetParent!==null) e.click(); }")
    except Exception:
        pass
    pg.wait_for_timeout(1400)
    for _ in range(40):
        if pg.evaluate("()=>!!document.querySelector('#rk-tv611 .rkt-ch[data-ch=\"map\"]')"):
            break
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(300)

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

def launch(p):
    for i in range(4):
        try:
            return p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"])
        except Exception:
            time.sleep(6)
    raise RuntimeError("browser launch failed")

def run_m(p):
    print("=== 실서버 모바일 393×852 ===", flush=True)
    b = launch(p)
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                        locale="ko-KR", geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    boot(pg)
    loaded = pg.evaluate("()=>({js: !!window.rkMapCh, css: [].slice.call(document.styleSheets).some(function(s){return String(s.href||'').indexOf('rk-map-v710.css')>=0;}), sw: document.querySelector('script[src*=\"rkb-eager\"]').getAttribute('src')})")
    check("실서버 모바일 · v710 지도 모듈·스타일 로드", loaded["js"] and loaded["css"], loaded)
    pg.evaluate("()=>{ try{ window.rkMap710.auto(false); }catch(e){} }")
    chips = pg.evaluate("()=>[].slice.call(document.querySelectorAll('#rkt-chs .rkt-ch')).map(function(b){return b.getAttribute('data-ch');})")
    ci = chips.index("cctv") if "cctv" in chips else -1
    check("실서버 모바일 · 채널 • 내 위치 · • 주변·검색 · • 날씨 (CCTV 옆)", ci >= 0 and chips[ci + 1:ci + 3] == ["map", "search"] and "wx" in chips, chips)
    pg.screenshot(path=os.path.join(OUT, "live_m01_boot.png"))

    # • 내 위치
    pg.evaluate("()=>{ var b=document.querySelector('#rkt-chs .rkt-ch[data-ch=\"map\"]'); if(b) b.click(); }")
    st = poll(pg, STATE, lambda s: s and s.get("open") and s.get("map") and s.get("map", {}).get("tile") == 1, 20000, 500)
    pg.wait_for_timeout(1200)
    st = pg.evaluate(STATE)
    mepin = pg.evaluate("()=>{ var i=document.querySelector('#rk-mmap .rmm-mepin img'); return !!(i && i.complete && i.naturalWidth>0); }")
    check("실서버 모바일 · • 내 위치 → 지도 타일 + 레키 핀 + 동 이름", bool(st and st.get("open") and st.get("map", {}).get("tile") == 1 and st.get("map", {}).get("me") and st.get("where") and mepin), (st or {}).get("where"))
    fit = pg.evaluate(FIT)
    check("실서버 모바일 · 내 위치 판 가로 넘침 0", bool(fit and fit["sw"] <= fit["cw"] + 1 and not fit["bad"] and fit["docW"] <= fit["winW"]), fit)
    pg.screenshot(path=os.path.join(OUT, "live_m02_map.png"))

    # • 주변·검색
    pg.evaluate("()=>{ var b=document.getElementById('rmm-tb-sr'); if(b) b.click(); }")
    pg.wait_for_timeout(1200)
    gid = pg.evaluate(GEOM)
    check("실서버 모바일 · • 주변·검색 첫 화면 — 안내 박스가 검색창·카테고리 버튼을 덮지 않음(겹침 0)", bool(gid and not gid["over"] and not gid["cover"] and gid["msgHidden"]), gid)
    pg.screenshot(path=os.path.join(OUT, "live_m03a_search_idle.png"))
    pg.evaluate("""()=>{ var i=document.getElementById('rmm-q'); i.value='안산 부곡동 분식'; i.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('rmm-go').click(); }""")
    st2 = poll(pg, STATE, lambda s: s and s.get("query") == "안산 부곡동 분식" and s.get("n", 0) >= 1, 45000, 700)
    pg.wait_for_timeout(900)
    st2 = pg.evaluate(STATE)
    if (st2 or {}).get("n", 0) < 2:
        # 새 검색어로 한 번 더
        pg.evaluate("""()=>{ var i=document.getElementById('rmm-q'); i.value='안산시 상록구 부곡동 맛집'; i.dispatchEvent(new Event('input',{bubbles:true})); document.getElementById('rmm-go').click(); }""")
        st2 = poll(pg, STATE, lambda s: s and s.get("query") == "안산시 상록구 부곡동 맛집" and s.get("n", 0) >= 1, 45000, 700)
        pg.wait_for_timeout(900)
        st2 = pg.evaluate(STATE)
    check("실서버 모바일 · • 주변·검색 → 실제 장소 핀 2개 이상 + 목록", bool(st2 and st2.get("n", 0) >= 2 and st2.get("pins", 0) >= 2), {"n": (st2 or {}).get("n"), "pins": (st2 or {}).get("pins"), "items": (st2 or {}).get("items")})
    fit2 = pg.evaluate(FIT)
    check("실서버 모바일 · 주변·검색 판 가로 넘침 0", bool(fit2 and fit2["sw"] <= fit2["cw"] + 1 and not fit2["bad"]), fit2)
    gres = pg.evaluate(GEOM)
    check("실서버 모바일 · 검색 결과 화면 겹침 0", bool(gres and not gres["over"] and not gres["cover"]), gres)
    pg.screenshot(path=os.path.join(OUT, "live_m03_search.png"))

    # 전체화면 확장
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(1000)
    big = pg.evaluate("()=>{ var t=document.getElementById('rk-tv611'); var f=document.getElementById('rk-mmap'); return {big: t.classList.contains('big'), fit: {sw:f.scrollWidth, cw:f.clientWidth}, docW: document.documentElement.scrollWidth, winW: window.innerWidth}; }")
    check("실서버 모바일 · 전체화면(⛶) 확장 · 넘침 0", big["big"] and big["fit"]["sw"] <= big["fit"]["cw"] + 1 and big["docW"] <= big["winW"], big)
    pg.screenshot(path=os.path.join(OUT, "live_m04_big.png"))
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(600)

    # 말 — 레이저 조준 → 메인 모니터
    pg.evaluate("()=>{ window.rkGateSay('내 위치 보여줘'); }")
    lz = poll(pg, "()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); var f=t?t.querySelector('.rmm-tframe'):null; var br=t?t.querySelector('.rkl-br'):null; var eq=false, sc=''; if(t&&f){ var a=t.getBoundingClientRect(), b=f.getBoundingClientRect(); eq=Math.abs(a.left-b.left)<1.5&&Math.abs(a.top-b.top)<1.5&&Math.abs(a.right-b.right)<1.5&&Math.abs(a.bottom-b.bottom)<1.5; sc=getComputedStyle(t).transform; } var chip=document.querySelector('#rkl-chips .rkl-chip.rmm-shot'); var hint=document.querySelector('#rk-gate .rkl-hint'); var hd=hint?getComputedStyle(hint).display:'none'; return {tile:t?t.getAttribute('data-k'):'', frame:!!f, fit:eq, scale:sc, brShown: br? (getComputedStyle(br).display!=='none' && br.getBoundingClientRect().width>0) : false, chipShot:!!chip, chipFrame: chip? !!chip.querySelector('.rmm-tframe') : false, tvFrame: !!document.querySelector('#rk-tv611 .rmm-tframe, #rk-tv611 .rkl-laser'), lz: document.querySelectorAll('.rmm-lz').length, hint: hd}; }", lambda r: r and r.get("tile") == "now" and r.get("frame"), 3000, 100)
    check("실서버 모바일 · 말 걸면 아래 카드(12 실시간 위치) 1개에만 1:1 레이저 테두리(카드와 함께 확대)", bool(lz and lz.get("tile") == "now" and lz.get("frame") and lz.get("fit") and not lz.get("brShown") and lz.get("scale", "none") != "none"), lz)
    check("실서버 모바일 · 메인 모니터엔 레이저 테두리 없음 · 하단 중복 안내줄 숨김", bool(lz and not lz.get("tvFrame") and lz.get("lz", 0) == 0 and lz.get("hint") == "none"), lz)
    pg.screenshot(path=os.path.join(OUT, "live_m05_laser.png"))
    tvv = poll(pg, "()=>{ var t=document.getElementById('rk-tv611'); return {ch: window.rkTV611.state().ch, on: !!(t && !t.hidden && t.classList.contains('on'))}; }", lambda r: r and r.get("ch") == "map", 5000, 200)
    check("실서버 모바일 · 말 “내 위치 보여줘” → 1번 메인 모니터 내 위치", bool(tvv and tvv.get("ch") == "map"), tvv)
    aud = pg.evaluate(AUD)
    check("실서버 모바일 · 지도 채널 소리 없음 · rk-audiolock/audiosolo 로드", len(aud) == 0 and pg.evaluate("()=>!!(window.rkAudioLock && window.rkAudioSolo)"), aud)

    # 복잡한 서류 → 1:1 대화방
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ window.rkGateSay('표준계산서 보여줘'); }")
    lt = poll(pg, "()=>{ var t=document.querySelector('#gt-pages .gt-ch.rkl-laser'); return {laser: !!t, k: t?t.getAttribute('data-k'):'', frame: !!(t&&t.querySelector('.rmm-tframe'))}; }", lambda r: r and r.get("laser"), 1600, 100)
    laser_tile = bool(lt and lt.get("laser") and lt.get("frame"))
    room = poll(pg, "()=>{ var v=document.getElementById('rk-vs'); return {on: !!(v && !v.hidden && v.classList.contains('on'))}; }", lambda r: r and r.get("on"), 5000, 200)
    pg.wait_for_timeout(900)
    pane = pg.evaluate("""()=>{ var vis=[]; [].slice.call(document.querySelectorAll('#rk-vs [id^="vs-tv-"]')).forEach(function(e){ var r=e.getBoundingClientRect(); if(!e.hidden && r.width>10 && r.height>10) vis.push(e.id); }); return vis; }""")
    check("실서버 모바일 · “표준계산서 보여줘” → 레이저 조준 → 1:1 대화방 + 서류 칸", bool(laser_tile and room and room.get("on") and any("doc" in v for v in pane)), {"laserTile": laser_tile, "room": room, "pane": pane})
    pg.screenshot(path=os.path.join(OUT, "live_m06_room.png"))
    pg.evaluate("()=>{ try{ window.rkVsMin(); }catch(e){} }")
    pg.wait_for_timeout(800)

    # 타일 터치
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    tapfx = poll(pg, "()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), chip: !!document.querySelector('#rkl-chips .rkl-chip.rmm-shot')})", lambda r: r and (r.get("laser") or r.get("chip")), 1600, 100)
    tvt = poll(pg, "()=>window.rkTV611.state().ch", lambda ch: ch == "map", 5000, 200)
    check("실서버 모바일 · 타일 터치 → 레이저 → 메인 모니터 내 위치", bool(tapfx and (tapfx.get("laser") or tapfx.get("chip")) and tvt == "map"), {"fx": tapfx, "ch": tvt})
    pg.screenshot(path=os.path.join(OUT, "live_m07_tap.png"))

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
    pg.screenshot(path=os.path.join(OUT, "live_m09_dragup_laser.png"))
    pg.mouse.up()
    check("실서버 모바일 · 카드를 위로 쓱 끌어 올리면 살짝 커짐 + 레이저 1:1 테두리 조준", bool(fx.get("k") == "cctv" and fx.get("frame") and fx.get("shot") and fx.get("scale", "none") != "none"), fx)
    tvu = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "cctv", 5000, 200)
    check("실서버 모바일 · 위로 끌어 올린 카드가 1번 메인 모니터로 바로 올라가 열림", bool(tvu and tvu.get("ch") == "cctv"), tvu)
    # CCTV 전체화면(⛶) 뷰어 보완 (#105794·#105800·#105807)
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(1200)
    cb = pg.evaluate("""()=>{ var tv=document.getElementById('rk-tv611'); var x=document.getElementById('rmm-bigx'); var s=document.querySelector('.rkt-cctv-state'); var vb=document.querySelector('.rkc-vbadge'); var views=tv.querySelector('.rkc-views'); function r(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]; }
      var stateCut=null; if (s){ var old=s.textContent; s.textContent='실시간 재생 중 · 순산터널'; stateCut = s.scrollWidth > s.clientWidth+1; s.textContent=old; }
      var vbt = vb? parseFloat(getComputedStyle(vb).top) : -1;
      var sr=r(s), vr=r(views); var ov=false; if(sr&&vr){ ov = (Math.min(sr[2],vr[2])-Math.max(sr[0],vr[0]) > 1) && (Math.min(sr[3],vr[3])-Math.max(sr[1],vr[1]) > 1); }
      var xr=r(x); var xv=false; if(xr&&vr){ xv = (Math.min(xr[2],vr[2])-Math.max(xr[0],vr[0]) > 1) && (Math.min(xr[3],vr[3])-Math.max(xr[1],vr[1]) > 1); }
      return {big: tv.classList.contains('big'), cctvBig: tv.classList.contains('rmm-cctv-big'), xDisp: x?getComputedStyle(x).display:'', xRect:xr, xOverlapViews:xv, stateCut:stateCut, stateOverlap:ov, vbTop: vbt, tvH: Math.round(tv.getBoundingClientRect().height), winW: window.innerWidth}; }""")
    check("실서버 모바일 · CCTV 전체화면 — 우측 상단 ✕ 닫기 버튼 표시", bool(cb["big"] and cb["cctvBig"] and cb["xDisp"] != "none" and cb["xRect"] and cb["xRect"][1] <= 90 and cb["xRect"][2] >= cb["winW"] - 60 and not cb.get("xOverlapViews")), cb)
    check("실서버 모바일 · CCTV 전체화면 — 「실시간 재생 중 · 순산터널」 잘림 없음 · 머리줄과 겹침 없음", bool(cb["stateCut"] is False and not cb["stateOverlap"]), cb)
    check("실서버 모바일 · CCTV 전체화면 — 하단 제목 바를 좌상단 배지로 올림(원본 영상 글씨 안 가림)", bool(cb["vbTop"] > 0 and cb["vbTop"] < cb["tvH"] * 0.3), cb)
    pg.screenshot(path=os.path.join(OUT, "live_m06b_cctv_big.png"))
    pg.evaluate("()=>{ var x=document.getElementById('rmm-bigx'); if(x) x.click(); }")
    pg.wait_for_timeout(700)
    cbx = pg.evaluate("()=>({big:document.getElementById('rk-tv611').classList.contains('big'), ch:window.rkTV611.state().ch})")
    check("실서버 모바일 · CCTV 전체화면 ✕ 한 번으로 닫힘(이전 화면 복귀)", bool((not cbx["big"]) and cbx["ch"] == "cctv"), cbx)
    pg.wait_for_timeout(500)
    ch_before = pg.evaluate("()=>window.rkTV611.state().ch")
    tc2 = pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-page:not([hidden]) .gt-ch'); var r=t.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)}; }")
    pg.mouse.move(tc2["x"], tc2["y"]); pg.mouse.down()
    for i in range(1, 9):
        pg.mouse.move(tc2["x"] - 140 * i / 8, tc2["y"] - 12 * i / 8); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(500)
    fx2 = pg.evaluate("()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), ch: window.rkTV611.state().ch, room: (function(){var v=document.getElementById('rk-vs'); return !!(v && !v.hidden && v.classList.contains('on'));})()})")
    check("실서버 모바일 · 좌우 스와이프(|Δx|>|Δy|)는 위로 끌기로 오인하지 않음(장 넘김 경로 유지)", bool((not fx2["laser"]) and fx2["ch"] == ch_before and not fx2["room"]), fx2)


    # 메인 모니터 아래 손잡이 — 고무줄처럼 실시간 확장/전체화면 스냅/위로 밀면 복원
    pg.evaluate("()=>{ try{ window.scrollTo(0,0); }catch(e){} }")
    pg.wait_for_timeout(200)
    rz0 = pg.evaluate(RZP)
    check("실서버 모바일 · 메인 모니터 아래 리사이즈 손잡이 표시", bool(rz0 and rz0["hh"] >= 8 and rz0["stageH"] > 120 and not rz0["big"]), rz0)
    rzb = rz0["stageH"] if rz0 else 0
    mid1 = rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 110, 10, lambda: pg.evaluate(RZP))
    rz1 = pg.evaluate(RZP)
    check("실서버 모바일 · 당기면 손가락 따라 실시간으로 커지고 손 뗀 높이 유지", bool(mid1 and rz1 and mid1["stageH"] > rzb + 90 and abs(mid1["stageH"] - (rzb + 110)) <= 6 and abs(rz1["stageH"] - mid1["stageH"]) <= 2), {"base": rzb, "mid": mid1 and mid1["stageH"], "after": rz1 and rz1["stageH"]})
    pg.screenshot(path=os.path.join(OUT, "live_m09_resize_mid.png"))
    rz_drag(pg, rz0["x"], rz1["y"], rz1["y"] - 500, 12)
    rz3 = pg.evaluate(RZP)
    check("실서버 모바일 · 위로 밀면 기본 높이로 복원", bool(rz3 and abs(rz3["stageH"] - rzb) <= 3), {"base": rzb, "now": rz3 and rz3["stageH"]})
    rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 640, 16)
    rz4 = pg.evaluate(RZP)
    check("실서버 모바일 · 끝까지 깊게 당겨 손 떼면 전체화면(⛶) 스냅", bool(rz4 and rz4["big"]), rz4)
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(700)
    rz5 = pg.evaluate(RZP)
    check("실서버 모바일 · 전체화면 닫으면 기본 높이 복귀", bool(rz5 and not rz5["big"] and abs(rz5["stageH"] - rzb) <= 3), rz5)

    # ⑧-c 두 번째 터치(더블 탭) → 그 메뉴의 실제 개별 화면 (#105847)
    pg.evaluate("()=>{ try{ window.scrollTo(0,0); }catch(e){} }")
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    pg.wait_for_timeout(2000)
    ch1 = pg.evaluate("()=>window.rkTV611.state().ch")
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"now\"]'); if(t) t.click(); }")
    sheet = poll(pg, "()=>{ var vis=[]; [].slice.call(document.querySelectorAll('[id$=\"-sheet\"]')).forEach(function(e){ if(!e.hidden && e.getBoundingClientRect().width>10) vis.push(e.id); }); return {vis: vis}; }", lambda r: r and len(r.get("vis", [])) > 0, 3500, 200)
    check("실서버 모바일 · 첫 터치 = 메인 모니터 미리보기, 두 번째 터치 = 개별 화면(시트) 바로 열림", bool(ch1 == "map" and sheet and len(sheet["vis"]) > 0 and "rk-fb-sheet" not in sheet["vis"]), {"ch1": ch1, "sheet": sheet})
    pg.screenshot(path=os.path.join(OUT, "live_m09b_double_individual.png"))

    # 대기 자동 전환
    boot(pg, 2600)
    las = poll(pg, "()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), shot: !!document.querySelector('.rkl-chip.rmm-shot')})", lambda r: r and r.get("laser"), 9000, 300)
    check("실서버 모바일 · 대기 중 아래 메뉴 자동 순환 + 레이저 조준", bool(las and las.get("laser")), las)
    autoch = poll(pg, "()=>{ var a=window.rkMap710.state().auto; return {chIdx:a.chIdx, chCur:a.chCur, ch: window.rkTV611.state().ch}; }", lambda r: r and r.get("chIdx", -1) >= 0 and r.get("ch") == r.get("chCur"), 26000, 600)
    check("실서버 모바일 · 대기 중 1번 메인 모니터 채널 자동 전환", bool(autoch and autoch.get("chIdx", -1) >= 0 and autoch.get("ch") == autoch.get("chCur")), autoch)
    pg.screenshot(path=os.path.join(OUT, "live_m08_auto.png"))
    aud2 = pg.evaluate(AUD)
    check("실서버 모바일 · 자동 전환도 무음 진입", len(aud2) == 0, aud2)
    pg.evaluate("()=>{ var b=document.body; b.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, pointerId:1})); b.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, pointerId:1})); }")
    pg.wait_for_timeout(300)
    a1 = pg.evaluate("()=>{ var a=window.rkMap710.state().auto; return {hold:a.hold, now:Date.now(), ch:window.rkTV611.state().ch, chIdx:a.chIdx}; }")
    pg.wait_for_timeout(4200)
    a2 = pg.evaluate("()=>{ var a=window.rkMap710.state().auto; return {ch:window.rkTV611.state().ch, chIdx:a.chIdx}; }")
    check("실서버 모바일 · 터치하면 자동 전환 즉시 정지", a1["hold"] > a1["now"] and a2["ch"] == a1["ch"] and a2["chIdx"] == a1["chIdx"], {"a1": a1, "a2": a2})
    check("실서버 모바일 · pageerror 0건", len(errs) == 0, errs[:4])
    ctx.close(); b.close()

def run_pc(p):
    print("=== 실서버 PC 1280×800 ===", flush=True)
    b = launch(p)
    ctx = b.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1, is_mobile=False,
                        locale="ko-KR", geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    boot(pg, 3800)
    pg.evaluate("()=>{ try{ window.rkMap710.auto(false); }catch(e){} }")
    pg.wait_for_timeout(500)
    ov = pg.evaluate("()=>({docW: document.documentElement.scrollWidth, winW: window.innerWidth, wide: document.getElementById('rk-gate').classList.contains('rkl-wide')})")
    check("실서버 PC · 와이드 대문 · 가로 넘침 0", ov["wide"] and ov["docW"] <= ov["winW"], ov)
    pg.evaluate("()=>{ window.rkGateSay('주변 검색'); }")
    pg.wait_for_timeout(2200)
    gidp = pg.evaluate(GEOM)
    check("실서버 PC · • 주변·검색 첫 화면 — 안내 박스가 검색창·카테고리 버튼을 덮지 않음(겹침 0)", bool(gidp and not gidp["over"] and not gidp["cover"] and gidp["msgHidden"]), gidp)
    pg.screenshot(path=os.path.join(OUT, "live_p00_search_idle.png"))
    pg.evaluate("()=>{ window.rkGateSay('안산 부곡동 분식'); }")
    st = poll(pg, STATE, lambda s: s and s.get("query") == "안산 부곡동 분식" and s.get("n", 0) >= 1, 45000, 700)
    pg.wait_for_timeout(900)
    st = pg.evaluate(STATE)
    if (st or {}).get("n", 0) < 2:
        # live-fallback — 새 검색어로 한 번 더
        pg.evaluate("()=>{ document.getElementById('rmm-q').value='안산시 상록구 부곡동 맛집'; document.getElementById('rmm-go').click(); }")
        st = poll(pg, STATE, lambda s: s and s.get("query") == "안산시 상록구 부곡동 맛집" and s.get("n", 0) >= 1, 45000, 700)
        pg.wait_for_timeout(900)
        st = pg.evaluate(STATE)
    fit = pg.evaluate(FIT)
    tvo = pg.evaluate("()=>{ var g=document.getElementById('rk-gate'); var t=document.getElementById('rk-tv611'); return {tvopen: g.classList.contains('rkl-tvopen'), ch: window.rkTV611.state().ch, on: !!(t && !t.hidden && t.classList.contains('on'))}; }")
    check("실서버 PC · “안산 부곡동 분식” → 메인 모니터 지도 핀 + 목록", bool(st and st.get("n", 0) >= 2 and st.get("pins", 0) >= 2 and tvo.get("on") and tvo.get("ch") == "search"), {"n": (st or {}).get("n"), "pins": (st or {}).get("pins"), "tv": tvo})
    check("실서버 PC · 판 가로 넘침 0", bool(fit and fit["sw"] <= fit["cw"] + 1 and not fit["bad"] and fit["docW"] <= fit["winW"]), fit)
    gresp = pg.evaluate(GEOM)
    check("실서버 PC · 검색 결과 화면 겹침 0", bool(gresp and not gresp["over"] and not gresp["cover"]), gresp)
    pg.screenshot(path=os.path.join(OUT, "live_p01_search.png"))
    pg.evaluate("()=>{ window.rkGateSay('내 위치 보여줘'); }")
    stm = poll(pg, STATE, lambda s: s and s.get("ch") == "map" and s.get("map") and s.get("map", {}).get("tile") == 1, 15000, 500)
    pgs = pg.wait_for_timeout(900)
    check("실서버 PC · “내 위치 보여줘” → 메인 모니터 내 위치 지도", bool(stm and stm.get("open") and stm.get("map", {}).get("tile") == 1), (stm or {}).get("where"))
    pg.screenshot(path=os.path.join(OUT, "live_p02_map.png"))

    # PC 마우스 드래그 — 손잡이로 높이 조절 + 전체화면 스냅
    rz0 = pg.evaluate(RZP)
    check("실서버 PC · 메인 모니터 아래 리사이즈 손잡이 표시", bool(rz0 and rz0["hh"] >= 8 and rz0["stageH"] > 120 and not rz0["big"]), rz0)
    pcb = rz0["stageH"] if rz0 else 0
    midp = rz_drag(pg, rz0["x"], rz0["y"], rz0["y"] + 26, 8, lambda: pg.evaluate(RZP))
    rzp1 = pg.evaluate(RZP)
    check("실서버 PC · 마우스로 당기면 실시간으로 커지고 손 뗀 높이 유지", bool(midp and rzp1 and midp["stageH"] > pcb + 3 and rzp1["stageH"] >= midp["stageH"] - 2 and not rzp1["big"]), {"base": pcb, "mid": midp and midp["stageH"], "after": rzp1 and rzp1["stageH"]})
    pg.screenshot(path=os.path.join(OUT, "live_p04_resize_mid.png"))
    rz_drag(pg, rz0["x"], rzp1["y"], rzp1["y"] - 400, 10)
    rzp2 = pg.evaluate(RZP)
    check("실서버 PC · 위로 밀면 기본 높이로 복원", bool(rzp2 and abs(rzp2["stageH"] - pcb) <= 3), {"base": pcb, "now": rzp2 and rzp2["stageH"]})
    rz_drag(pg, rz0["x"], rzp2["y"], rzp2["y"] + 520, 14)
    rzf = pg.evaluate(RZP)
    check("실서버 PC · 끝까지 깊게 당겨 손 떼면 전체화면(⛶) 스냅", bool(rzf and rzf["big"]), rzf)
    pg.evaluate("()=>{ var b=document.getElementById('rkt-big'); if(b) b.click(); }")
    pg.wait_for_timeout(700)
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"cctv\"]'); if(t) t.click(); }")
    tvc = poll(pg, "()=>window.rkTV611.state().ch", lambda ch: ch == "cctv", 5000, 200)
    check("실서버 PC · 타일 터치 → 메인 모니터 내 주변 CCTV", tvc == "cctv", tvc)
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.path.join(OUT, "live_p03_cctv.png"))
    ov2 = pg.evaluate("()=>({docW: document.documentElement.scrollWidth, winW: window.innerWidth})")
    check("실서버 PC · 끝까지 가로 넘침 0 · pageerror 0건", ov2["docW"] <= ov2["winW"] and len(errs) == 0, {"ov": ov2, "errs": errs[:3]})
    ctx.close(); b.close()

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as pw:
        if which in ("all", "m"):
            run_m(pw)
        if which in ("all", "pc"):
            run_pc(pw)
    print("\n==== " + ("ALL PASS" if not FAIL else ("FAILED %d: %s" % (len(FAIL), "; ".join(FAIL[:8])))) + " ====", flush=True)
    sys.exit(0 if not FAIL else 1)
