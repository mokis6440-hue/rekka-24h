#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v665 최종 검증 — 로컬 또는 라이브에서 393×852 로 동작·겹침 0·스크린샷 확인.
   python3 verify_v665.py [local|live]
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v665"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
MODE = (sys.argv[1] if len(sys.argv) > 1 else "local").lower()
USE_LIVE = (MODE == "live")

if not USE_LIVE:
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
else:
    URL = "https://rekka24h.kr/rekka-24h/"

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok: FAIL.append(name + " :: " + str(detail))

VIS = """(e)=>{ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false; var r=e.getBoundingClientRect(); return r.width>4&&r.height>4; }"""

def overlap_js():
    return """()=>{
      function vis(e){ if(!e) return false; if(e.hidden) return false; var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0) return false; var r=e.getBoundingClientRect(); return r.width>4&&r.height>4; }
      function ov(a,b){ var x=Math.min(a.right,b.right)-Math.max(a.left,b.left), y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); return (x>1&&y>1)? [Math.round(x),Math.round(y)] : null; }
      var tip=document.getElementById('rk-idle-tip'); var steps=document.querySelector('#rk-vs .vt-steps'); var inp=document.querySelector('#rk-vs .vt-inp');
      var out={ tipOn: !!(tip&&tip.classList.contains('on')), tipSteps:null, tipInp:null };
      if (vis(tip)) { out.tipSteps = vis(steps)?ov(tip.getBoundingClientRect(), steps.getBoundingClientRect()):null; out.tipInp = vis(inp)?ov(tip.getBoundingClientRect(), inp.getBoundingClientRect()):null; }
      return out;
    }"""

def new_ctx(p, **kw):
    args = ["--disable-dev-shm-usage", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
            "--autoplay-policy=no-user-gesture-required"]
    b = p.chromium.launch(env=ENV, args=args)
    perms = ["geolocation", "microphone", "camera"]
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
                        has_touch=True, locale="ko-KR", permissions=perms,
                        geolocation={"latitude": 37.3868, "longitude": 126.8637})
    return b, ctx

def route_local(pg):
    if not USE_LIVE:
        pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    else:
        # live: 외부(구글 폰트·OpenAI worker 등)는 살리되 분석/네비게이션 방지만 관찰
        pass

def main():
    with sync_playwright() as p:
        # ── A. 상담방: 회의 모드 해제 · 말풍선 겹침 0 · 권한 창 줄바꿈 ─────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:240]))
        pg.add_init_script("try{localStorage.setItem('rk_meet_mute_v1','1');}catch(e){}")
        route_local(pg)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5200 if not USE_LIVE else 6500)
        pg.evaluate("()=>{ try{ rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(2400)
        meet = pg.evaluate("""()=>({ls:(()=>{try{return localStorage.getItem('rk_meet_mute_v1')}catch(e){return null}})(),
                                 on:(window.RK_MEET&&RK_MEET.on)||0, data:(document.getElementById('vs-meet-btn')||{getAttribute:function(){return ''}}).getAttribute('data-on'),
                                 muted:(window.rk607Muted?rk607Muted():false)})""")
        check("회의 모드 기본 해제", meet["on"] == 0 and meet["data"] == "0" and not meet["muted"] and meet["ls"] == "0", meet)
        # idle tip : 5.5초 뒤 안내 말풍선
        pg.evaluate("()=>{ try{ sessionStorage.clear(); if(window.rkIdleTip) rkIdleTip('calc'); }catch(e){} }")
        pg.wait_for_timeout(6200)
        ov = pg.evaluate(overlap_js())
        check("하단 말풍선 1·2·3/입력칸 겹침 0", ov["tipOn"] and ov["tipSteps"] is None and ov["tipInp"] is None, ov)
        pg.screenshot(path=OUT + "/05_vs_room.png")
        # 둘만의 대화 모드
        pg.evaluate("""()=>{ var i=document.getElementById('vt-in'); i.value='나랑 놀자'; rkVtSend(); }""")
        pg.wait_for_timeout(1600)
        lay = pg.evaluate("()=>document.getElementById('rk-vs').getAttribute('data-rklay')")
        check("'나랑 놀자' → 2분할 둘만의 대화", lay == "2", lay)
        pg.screenshot(path=OUT + "/05_vs_talkonly.png")
        check("pageerror 0 (A)", len(errs) == 0, errs[:2])
        b.close()

        # ── B. 권한 안내 창(카메라 차단) 줄바꿈 ─────────────────────────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        pg.add_init_script("""(function(){ if (navigator.permissions && navigator.permissions.query) {
            var orig = navigator.permissions.query.bind(navigator.permissions);
            navigator.permissions.query = function(d){ if (d && (d.name==='camera'||d.name==='microphone'||d.name==='geolocation'))
              return Promise.resolve({state: d.name==='camera'?'denied':'granted', onchange:null}); return orig(d); }; } })();""")
        route_local(pg)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(4800 if not USE_LIVE else 6200)
        perm = pg.evaluate("""()=>{ var d=document.querySelector('#rk-perm .rkp-deny'); if(!d) return null;
            var sp=d.querySelectorAll('span'); var arr=[]; for(var i=0;i<sp.length;i++){ var r=sp[i].getBoundingClientRect(); arr.push({h:Math.round(r.height), lines:Math.round(r.height/15.75)}); }
            var bs=d.querySelectorAll('span b'); var inline=true; for(var j=0;j<bs.length;j++){ if(getComputedStyle(bs[j]).display!=='inline') inline=false; }
            return {vis:!document.getElementById('rk-perm').hidden, spans:arr, bInline:inline}; }""")
        check("권한 안내 주황박스 문장 줄바꿈 정상", bool(perm) and perm["vis"] and perm["bInline"] and perm["spans"][0]["h"] <= 56 and perm["spans"][1]["h"] <= 56, perm)
        pg.screenshot(path=OUT + "/perm_wrap.png")
        b.close()

        # ── C. 문서 화면 스크린샷 + 손글씨 버튼 ────────────────────────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        errs2 = []
        pg.on("pageerror", lambda e: errs2.append(str(e)[:240]))
        route_local(pg)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5200 if not USE_LIVE else 6500)
        # 1) 세금계산서
        pg.evaluate("()=>{ try{ window.__rkAllowFull=1; rkTaxOpen(null); window.__rkAllowFull=0; }catch(e){} }")
        pg.wait_for_timeout(1300)
        pg.evaluate("""()=>{ ['rk-perm'].forEach(function(id){var e=document.getElementById(id); if(e) e.remove(); }); }""")
        pg.wait_for_timeout(300)
        pg.screenshot(path=OUT + "/01_tax.png")
        hw_tax = pg.evaluate("""()=>{var h=document.getElementById('rkd-tax'); var b=h&&h.querySelector('.rk-hwbtn'); return {vis:!!(h&&!h.hidden), has:!!b, txt:b?b.textContent.trim():null, red:!!h.querySelector('.txf-party.sup'), blue:!!h.querySelector('.txf-party.buy')};}""")
        check("세금계산서 빨간 공급자/파란 공급받는자 + 손글씨", hw_tax["vis"] and hw_tax["has"] and hw_tax["red"] and hw_tax["blue"], hw_tax)
        # 2) 예상 견인요금 계산기
        pg.evaluate("""()=>{ ['rkd-tax','rkd-card','rkd-doc'].forEach(function(id){var e=document.getElementById(id); if(e) e.hidden=true;}); document.body.classList.remove('rkd-open'); try{ openCalculator(0); }catch(e){} }""")
        pg.wait_for_timeout(1200)
        pg.evaluate("""()=>{ try{ var q=document.querySelector('#c-quick .pfq-compact')||document.getElementById('c-quick'); if(q) q.scrollIntoView({block:'start'}); }catch(e){} }""")
        pg.wait_for_timeout(500)
        pg.screenshot(path=OUT + "/02_fare.png")
        fare = pg.evaluate("""()=>{ var fv=document.getElementById('fold-view'); var c=fv&&fv.querySelector('#calc-box');
            return {vis:!!(fv&&!fv.hidden), panel:fv?fv.getAttribute('data-panel'):null, hasCalc:!!c, hw:!!(fv&&fv.querySelector('.rk-hwbtn')),
                    compact:!!fv.querySelector('#c-quick .pfq-compact'), more:!!fv.querySelector('#c-quick .pfq-more'), cats:fv.querySelectorAll('#c-quick .pfq-cat').length}; }""")
        check("견인요금 계산기 열림 + 손글씨", fare["vis"] and fare["hasCalc"] and fare["hw"], fare)
        check("견인요금 계산기 스카이블루 리뉴얼 + 핵심 3줄", bool(fare["compact"]) and bool(fare["more"]), fare)
        # 3) 내 차 등록
        pg.evaluate("""()=>{ try{ rkCloseAll&&rkCloseAll(); }catch(e){} ['fold-view'].forEach(function(id){var e=document.getElementById(id); if(e) e.hidden=true;}); document.body.classList.remove('fold-open'); }""")
        pg.wait_for_timeout(500)
        pg.evaluate("()=>{ try{ window.__rkAllowFull=1; openCustReg(); window.__rkAllowFull=0; }catch(e){} }")
        pg.wait_for_timeout(1500)
        pg.evaluate("""()=>{ try{ var g=document.querySelector('#customer-reg-sheet .cr4-slot'); if(g) g.scrollIntoView({block:'center'}); }catch(e){} }""")
        pg.wait_for_timeout(500)
        pg.screenshot(path=OUT + "/03_car4.png")
        car = pg.evaluate("""()=>{var s=document.getElementById('customer-reg-sheet'); var b=s&&s.querySelector('.rk-hwbtn'); var imgs=s?s.querySelectorAll('img[src*="rekki-guide"]'):[]; return {vis:!!(s&&!s.hidden), hw:!!b, guides:imgs.length};}""")
        check("내 차 등록 4면 레키 가이드 + 손글씨", car["vis"] and car["hw"] and car["guides"] >= 4, car)
        # 나머지 문서 손글씨 버튼
        for name, js, host in [("명함", "rkCardOpen()", "rkd-card"), ("만능문서", "rkDocCenter('calc')", "rkd-doc"), ("구난동의서", "openConsent()", "fold-view")]:
            pg.evaluate("""(f)=>{ try{ rkCloseOtherSheets&&rkCloseOtherSheets(''); ['rkd-tax','rkd-card','rkd-doc','customer-reg-sheet','fold-view'].forEach(function(id){var e=document.getElementById(id); if(e) e.hidden=true;}); document.body.classList.remove('rkd-open','fold-open','cr-open','rg-open'); window.__rkAllowFull=1; eval(f); window.__rkAllowFull=0; }catch(e){} }""", js)
            pg.wait_for_timeout(1000)
            r = pg.evaluate("""(id)=>{var h=document.getElementById(id); var b=h&&h.querySelector('.rk-hwbtn'); return {vis:!!(h&&!h.hidden), has:!!b};}""", host)
            check("손글씨 버튼 — " + name, r["vis"] and r["has"], r)
        check("pageerror 0 (C)", len(errs2) == 0, errs2[:2])
        b.close()

        # ── D. 4채널 카메라 · 전체화면 pip 겹침 0 · 명령 실행 ─────────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        errs3 = []
        pg.on("pageerror", lambda e: errs3.append(str(e)[:240]))
        route_local(pg)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5200 if not USE_LIVE else 6500)
        pg.evaluate("()=>{ try{ rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(2200)
        def send(t, w=1900):
            pg.evaluate("""(t)=>{ var i=document.getElementById('vt-in'); if(i) i.value=t; try{ rkVtSend(); }catch(e){} }""", t)
            pg.wait_for_timeout(w)
        # 4채널
        pg.evaluate("()=>{ var b=document.querySelector('#rk-vs-nav [data-nv=split]'); if(b) b.click(); }")
        pg.wait_for_timeout(1400)
        send("세금계산서 열어 줘")
        st = pg.evaluate("""()=>{var v=document.getElementById('rk-vs'); var d=document.querySelector('#vs-tv-doc .rk-dv-ttl'); return {lay:v.getAttribute('data-rklay'), ttl:d?d.textContent:null, sheets:[].filter.call(document.querySelectorAll('.rkd-sheet'),function(s){return !s.hidden;}).length};}""")
        check("4채널에서 '세금계산서' → 칸 전환 유지", st["lay"] == "ch4" and st["ttl"] == "세금계산서 발행 도우미" and st["sheets"] == 0, st)
        send("내 차 등록")
        st2 = pg.evaluate("()=>{var d=document.querySelector('#vs-tv-doc .rk-dv-ttl'); return {ttl:d?d.textContent:null};}")
        check("4채널에서 '내 차 등록' → 칸 전환", st2["ttl"] == "내 차 등록", st2)
        send("만능문서")
        st3 = pg.evaluate("()=>{var d=document.querySelector('#vs-tv-doc .rk-dv-ttl'); return {ttl:d?d.textContent:null};}")
        check("4채널에서 '만능문서' → 칸 전환", st3["ttl"] == "만능 문서 만들기", st3)
        send("현장 카메라", 2800)
        cam = pg.evaluate("""()=>{var p=document.querySelector('#vs-tv-cam'); var b=p.querySelector('#vt-cam-badge'); var s=p.querySelector('[data-c=shot]'); var bar=p.querySelector('.vt-cam-bar');
            return {live:!!(window.rkTvState&&rkTvState().cam), badge:b?b.textContent:null, shot:!!s, inPane: (!!s && s.getBoundingClientRect().bottom <= p.getBoundingClientRect().bottom + 1)};}""")
        check("4채널 현장 카메라 연결 + 단추 잘림 0", cam["live"] and cam["shot"] and cam["inPane"], cam)
        pg.screenshot(path=OUT + "/04a_cam_ch4.png")
        # 카메라 찍어 / 사진 찍어서 봐
        send("카메라 찍어", 2300)
        shot = pg.evaluate("""()=>{var p=document.querySelector('#vs-tv-cam'); var pv=p.querySelector('#vt-cam-prev'); return {prev:!!(pv&&!pv.hidden), lay:document.getElementById('rk-vs').getAttribute('data-rklay')};}""")
        check("4채널에서 '카메라 찍어' 촬영", shot["prev"] and shot["lay"] in ("ch4", "4", "3s"), shot)
        send("표준요금표에 등록해", 1500)
        reg = pg.evaluate("""()=>{var e=document.getElementById('rkd-scan'); var lay=document.getElementById('rk-vs').getAttribute('data-rklay'); var d=document.querySelector('#vs-tv-doc .vt-tabs [data-on]'); return {scan:!!(e&&!e.hidden), lay:lay};}""")
        check("4채널에서 '표준요금표에 등록해' → 손글씨/표준요금 연동", reg["scan"], reg)
        pg.evaluate("()=>{ var e=document.getElementById('rkd-scan'); if(e) e.hidden=true; document.body.classList.remove('rkd-open'); }")
        # 전체화면 pip 겹침
        pg.evaluate("()=>{ var p=document.querySelector('#vs-tv-cam [data-rka=solo]'); if(p) p.click(); }")
        pg.wait_for_timeout(800)
        pg.evaluate("()=>{ var b=document.querySelector('#rk-stage-bar [data-rkb=full]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        pip = pg.evaluate("""()=>{ var v=document.getElementById('rk-vs'); var p=document.querySelector('#vs-tv-cam'); var pips=[].slice.call(document.querySelectorAll('.rk-pip'));
            var ctl=[].slice.call(p.querySelectorAll('button, .vt-cam-tip, .vt-cam-res')); var hits=[];
            pips.forEach(function(pip){ var pr=pip.getBoundingClientRect(); ctl.forEach(function(c){ if(c.closest('.rk-pip')||c.hidden) return; var cr=c.getBoundingClientRect(); if(cr.width<2||cr.height<2) return; var x=Math.min(pr.right,cr.right)-Math.max(pr.left,cr.left), y=Math.min(pr.bottom,cr.bottom)-Math.max(pr.top,cr.top); if(x>1&&y>1) hits.push((c.className||c.tagName)+':'+((c.textContent||'').trim().slice(0,12))); }); });
            return {full:v.getAttribute('data-rkfull'), pips:pips.length, hits:hits}; }""")
        check("전체화면 카메라 + 미니 pip 겹침 0", pip["full"] == "1" and pip["pips"] >= 1 and len(pip["hits"]) == 0, pip)
        pg.screenshot(path=OUT + "/04b_cam_fullscreen.png")
        # 닫아 줘 -> 2분할
        send("닫아 줘", 1800)
        back = pg.evaluate("()=>{var v=document.getElementById('rk-vs'); return {lay:v.getAttribute('data-rklay'), full:v.getAttribute('data-rkfull'), room:!v.hidden};}")
        check("'닫아 줘' → 2분할 복귀", back["lay"] == "2" and back["room"], back)
        # 네이버 인앱 + 닫기
        send("네이버 열어", 2200)
        nv = pg.evaluate("""()=>{var v=document.getElementById('rk-vs'); var p=document.querySelector('#vs-tv-naver'); var vis=p&&!p.hidden&&getComputedStyle(p).display!=='none'; return {room:!v.hidden, lay:v.getAttribute('data-rklay'), naver:!!vis, url:location.href};}""")
        check("'네이버 열어' 앱 안 멀티 칸(외부 탭 X)", nv["room"] and nv["naver"], nv)
        send("네이버 닫아", 1800)
        nb = pg.evaluate("()=>{var v=document.getElementById('rk-vs'); return {lay:v.getAttribute('data-rklay'), room:!v.hidden};}")
        check("'네이버 닫아' → 2분할 복귀", nb["lay"] == "2" and nb["room"], nb)
        # 유튜브 + 크게 보여줘
        send("유튜브 열어", 2200)
        yt = pg.evaluate("""()=>{var v=document.getElementById('rk-vs'); var p=document.querySelector('#vs-tv-youtube'); return {room:!v.hidden, lay:v.getAttribute('data-rklay'), yt:!!(p&&!p.hidden&&getComputedStyle(p).display!=='none')};}""")
        check("'유튜브 열어' 멀티 칸", yt["room"] and yt["yt"], yt)
        send("크게 보여줘", 1600)
        zz = pg.evaluate("()=>{var v=document.getElementById('rk-vs'); return {lay:v.getAttribute('data-rklay'), solo:(rkTvState().solo)};}")
        check("'크게 보여줘' → 전체화면 확대", zz["lay"] == "solo", zz)
        send("원래대로", 1700)
        zz2 = pg.evaluate("()=>{var v=document.getElementById('rk-vs'); return {lay:v.getAttribute('data-rklay'), room:!v.hidden};}")
        check("'원래대로' → 2분할 복귀", zz2["lay"] == "2" and zz2["room"], zz2)
        check("pageerror 0 (D)", len(errs3) == 0, errs3[:2])
        b.close()

        # ── E. 일상어 자동 실행 ─────────────────────────────────────────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        errs4 = []
        pg.on("pageerror", lambda e: errs4.append(str(e)[:240]))
        route_local(pg)
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5200 if not USE_LIVE else 6500)
        pg.evaluate("()=>{ try{ rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(2200)
        def send2(t, w=1700):
            pg.evaluate("""(t)=>{ var i=document.getElementById('vt-in'); if(i) i.value=t; try{ rkVtSend(); }catch(e){} }""", t)
            pg.wait_for_timeout(w)
        for phrase, checkjs in [
            ("얼마야", "()=>{var d=document.querySelector('#vs-tv-doc'); return !!(d && !d.hidden && getComputedStyle(d).display!=='none');}"),
            ("내 차 좀 봐", "()=>{var p=document.querySelector('#vs-tv-cam'); return !!(p && !p.hidden && getComputedStyle(p).display!=='none');}"),
            ("나 지금 어디야", "()=>{var p=document.querySelector('#vs-tv-map'); return !!(p && !p.hidden && getComputedStyle(p).display!=='none');}"),
            ("막혀", "()=>{var p=document.querySelector('#vs-tv-cctv'); return !!(p && !p.hidden && getComputedStyle(p).display!=='none');}"),
            ("심심해", "()=>{var p=document.querySelector('#vs-tv-youtube'); return !!(p && !p.hidden && getComputedStyle(p).display!=='none');}")
        ]:
            send2(phrase)
            ok = pg.evaluate(checkjs)
            room = pg.evaluate("()=>!document.getElementById('rk-vs').hidden")
            check("일상어 '" + phrase + "' → 멀티 칸 자동", bool(ok) and room, ok)
        # 레키 모션 변수 반응
        send2("물구나무 보여줘", 900)
        mo = pg.evaluate("()=>{var n=document.getElementById('rk-vs-nav'); var bub=document.querySelector('#vt-body .vt-bub.ai:last-child'); return {bub: bub? bub.textContent.slice(0,40):null};}")
        check("'물구나무 보여줘' → 모션+대답", bool(mo["bub"]), mo)
        check("pageerror 0 (E)", len(errs4) == 0, errs4[:2])
        b.close()

        # ── F. AI 카메라 음성 — '레키야/내키야' 호출 + 일반 질문 TTS ───────────
        b, ctx = new_ctx(p)
        pg = ctx.new_page()
        errs5 = []
        pg.on("pageerror", lambda e: errs5.append(str(e)[:240]))
        pg.add_init_script("""window.__spoken=[]; try { var _sp=window.speechSynthesis; if(_sp){ var o=_sp.speak.bind(_sp); _sp.speak=function(u){ try{window.__spoken.push(u.text);}catch(e){} return o(u); }; } } catch(e){}""")
        if not USE_LIVE:
            pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else (r.fulfill(status=200, content_type="application/json", body='{"reply":"네, 5톤 차량 견인은 기본 15만원부터 시작합니다."}') if "/api/chat" in r.request.url else r.abort()))
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5200 if not USE_LIVE else 6500)
        pg.evaluate("()=>{ try{ rkCamOpen('accident'); }catch(e){} }")
        pg.wait_for_timeout(2600)
        wm = pg.evaluate("()=>{var e=document.querySelector('.cam-wm .cam-wm-home'); return e?e.textContent.trim():null;}")
        check("AI 카메라 타임마크 rekka24h.kr 한 줄", wm == "rekka24h.kr", wm)
        def camheard(t, w=1200):
            pg.evaluate("(t)=>{ try{ rkCamVoiceHeard(t); }catch(e){} }", t)
            pg.wait_for_timeout(w)
            return pg.evaluate("""()=>({hint:(document.getElementById('cam-vhint')||{}).textContent||'', spoken:window.__spoken.slice(-2)})""")
        h1 = camheard("레키야")
        check("AI 카메라 '레키야' 호출 → 레키 대답+TTS", "레키" in h1["hint"] and len(h1["spoken"]) > 0, h1)
        h2 = camheard("내키야")
        check("AI 카메라 '내키야' 호출 → 레키 대답+TTS", "레키" in h2["hint"] and len(h2["spoken"]) > 0, h2)
        pg.evaluate("()=>{ window.__spoken=[]; }")
        h3 = camheard("레키야 이 차 견인비 얼마야", 1700)
        check("AI 카메라 일반 질문 → 레키 AI 답변+TTS", ("레키" in h3["hint"] or "견인" in h3["hint"]) and len(h3["spoken"]) > 0, h3)
        check("pageerror 0 (F)", len(errs5) == 0, errs5[:2])
        b.close()

    print("\n==== RESULT ====")
    print("FAILS:", len(FAIL))
    for f in FAIL:
        print(" -", f)
    return 1 if FAIL else 0

if __name__ == "__main__":
    sys.exit(main())
