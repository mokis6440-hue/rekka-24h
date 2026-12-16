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
    pg.evaluate("""()=>{ var i=document.getElementById('rmm-q'); i.value='안산 부곡동 분식'; i.dispatchEvent(new Event('input',{bubbles:true})); var g=document.getElementById('rmm-go'); g.click(); }""")
    st2 = poll(pg, STATE, lambda s: s and s.get("n", 0) >= 1 and s.get("query") == "안산 부곡동 분식", 45000, 700)
    pg.wait_for_timeout(700)
    st2 = pg.evaluate(STATE)
    n = (st2 or {}).get("n", 0); pins = (st2 or {}).get("pins", 0)
    check("모바일 · 주변·검색 결과 도착(장소 2곳 이상)", n >= 2, (st2 or {}).get("items"))
    check("모바일 · 지도 위 실제 장소 핀 2개 이상", pins >= 2, "pins=%s n=%s" % (pins, n))
    lc = pg.evaluate("()=>({items: document.querySelectorAll('#rmm-list .rmm-it').length, hidden: document.getElementById('rmm-list').hidden, first: (document.querySelector('#rmm-list .rmm-it')||{}).textContent||''})")
    check("모바일 · 결과 목록(이름·업종·거리) 표시", lc["items"] == n and lc["items"] >= 2 and not lc["hidden"], lc)
    fit2 = pg.evaluate(PANEL_FIT)
    check("모바일 · 주변·검색 판 가로 넘침 0", bool(fit2 and fit2["sw"] <= fit2["cw"] + 1 and not fit2["bad"]), fit2)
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
    lz = poll(pg, "()=>({n: document.querySelectorAll('.rmm-lz').length, shot: !!document.querySelector('#rkt-chs .rkt-ch.rmm-shot')})", lambda r: r and r.get("n", 0) >= 1, 2500, 100)
    check("모바일 · 말 걸면 레이저 사각 포커스가 채널 버튼 조준(약간 커짐)", bool(lz and lz["n"] >= 1 and lz["shot"]), lz)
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
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ window.rkGateSay('라디오 틀어줘'); }")
    tvr = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "radio", 4000, 200)
    check("모바일 · 말 “라디오 틀어줘” → 메인 모니터 라디오", bool(tvr and tvr.get("ch") == "radio"), tvr)

    # ⑦ 복잡한 서류 — "표준계산서 보여줘" → 레이저 조준 → 1:1 대화방 전환 + 계산서 칸
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ window.rkGateSay('표준계산서 보여줘'); }")
    pg.wait_for_timeout(240)
    shot_tile = pg.evaluate("()=>({laser: !!document.querySelector('#gt-pages .gt-ch.rkl-laser'), lz: document.querySelectorAll('.rmm-lz').length})")
    pg.screenshot(path=os.path.join(OUT, "m05_tile_laser.png"))
    room = poll(pg, "()=>{ var v=document.getElementById('rk-vs'); return {on: !!(v && !v.hidden && v.classList.contains('on'))}; }", lambda r: r and r.get("on"), 5000, 200)
    check("모바일 · 복잡한 서류 → 레이저 조준 뒤 1:1 대화방(#rk-vs) 전환", bool(room and room.get("on")), room)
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
    lz = poll(pg, "()=>({n: document.querySelectorAll('.rmm-lz').length})", lambda r: r and r.get("n", 0) >= 1, 2500, 100)
    check("PC · 말 걸면 레이저 조준 표시", bool(lz and lz["n"] >= 1), lz)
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

    # 말 — "안산 부곡동 맛집" → 핀 + 목록
    pg.evaluate("()=>{ window.rkGateSay('안산 부곡동 분식'); }")
    sts = poll(pg, STATE, lambda s: s and s.get("query") == "안산 부곡동 분식" and s.get("n", 0) >= 1, 45000, 700)
    pg.wait_for_timeout(800)
    sts = pg.evaluate(STATE)
    check("PC · “안산 부곡동 분식” → 지도 핀 + 목록", bool(sts and sts.get("n", 0) >= 2 and sts.get("pins", 0) >= 2), json.dumps(sts, ensure_ascii=False)[:260] if sts else None)
    fit2 = pg.evaluate(PANEL_FIT)
    check("PC · 주변·검색 판 가로 넘침 0", bool(fit2 and fit2["sw"] <= fit2["cw"] + 1 and not fit2["bad"]), fit2)
    pg.screenshot(path=os.path.join(OUT, "p02_search.png"))

    # 타일 터치 — 고속도로 CCTV
    pg.evaluate("()=>{ var t=document.querySelector('#gt-pages .gt-ch[data-k=\"cctv\"]'); if(t) t.click(); }")
    tvc = poll(pg, TV_STATE, lambda t: t and t.get("ch") == "cctv", 5000, 200)
    check("PC · 타일 터치 → 메인 모니터 내 주변 CCTV 로 올려 쏨", bool(tvc and tvc.get("ch") == "cctv"), tvc)
    pg.wait_for_timeout(700)
    pg.screenshot(path=os.path.join(OUT, "p03_tap_cctv.png"))
    ov3 = pg.evaluate(OVER)
    check("PC · 끝까지 가로 넘침 0", ov3["docW"] <= ov3["winW"], ov3)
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
