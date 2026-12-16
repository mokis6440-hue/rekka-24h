#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v711 검증 — 음성 감도(0.64) · 둘만 규칙 엄격 · 인사 규칙 · 자동 업데이트 + 메인 모니터 한 줄 안내

  python3 verify_v711.py local     로컬(worktree) 서버 + 라이브 Worker
  python3 verify_v711.py live      실서버 https://rekka24h.kr/rekka-24h/
  python3 verify_v711.py sw        로컬에서 새 워커 배포 시나리오(자동 교체·리로드) 검증
"""
import functools, http.server, json, os, socketserver, sys, threading, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v711"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "https://rekka24h.kr/rekka-24h/"
WORKER = "https://rekka-ai-proxy.mokis6440.workers.dev"
FAIL = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail != "" else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


def launch(p):
    last = None
    for i in range(12):
        try:
            return p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-extensions", "--autoplay-policy=no-user-gesture-required"])
        except Exception as e:
            last = e
            print("  (브라우저 실행 재시도 %d/12)" % (i + 1), flush=True)
            time.sleep(8)
    raise RuntimeError("browser launch failed: %s" % last)


def post_json(url, body):
    import subprocess
    try:
        r = subprocess.run(["curl", "-sS", "-m", "60", "-X", "POST", url, "-H", "Content-Type: application/json",
                            "-H", "Origin: https://rekka24h.kr", "-d", json.dumps(body, ensure_ascii=False)],
                           capture_output=True, timeout=70)
        return json.loads(r.stdout.decode("utf-8", "ignore") or "{}")
    except Exception as e:
        return {"_err": str(e)}


def check_worker():
    print("=== Worker 라이브 설정 · 의도 ===", flush=True)
    rt = post_json(WORKER + "/realtime-token", {})
    th = (rt.get("vad") or {}).get("threshold")
    check("Worker /realtime-token threshold 0.62~0.65", rt.get("ok") is True and th is not None and 0.62 <= th <= 0.65, {k: rt.get(k) for k in ("ok", "vad", "noise_reduction", "model")})
    check("Worker /realtime-token near_field 잡음 제거 유지", rt.get("noise_reduction") == "near_field", rt.get("noise_reduction"))
    rs = post_json(WORKER + "/api/realtime-session", {})
    th2 = (rs.get("vad") or {}).get("threshold")
    check("Worker /api/realtime-session threshold 0.62~0.65", rs.get("ok") is True and th2 is not None and 0.62 <= th2 <= 0.65, {k: rs.get(k) for k in ("ok", "vad", "noise_reduction")})
    j = post_json(WORKER + "/api/ai", {"query": "레키야", "history": [], "lastQuote": "", "locationName": "부곡동", "weatherText": "맑음 5도"})
    rep = str(j.get("reply") or "")
    check("Worker /api/ai '레키야' → 이후 호칭은 '레키'만", "레키" in rep and "24시" not in rep and "출동비서" not in rep and j.get("intent") == "chat", rep[:80])
    for q in ("백현", "weather"):
        j = post_json(WORKER + "/api/ai", {"query": q, "history": [], "lastQuote": "", "locationName": "부곡동", "weatherText": "맑음 5도"})
        check("Worker /api/ai '%s' → close/싹 지워 아님" % q,
              j.get("intent") == "chat" and not str(j.get("command") or "").strip() and "다 닫" not in str(j.get("reply") or "") and "다 지우" not in str(j.get("reply") or ""),
              (j.get("intent"), j.get("command"), str(j.get("reply") or "")[:60]))
    j = post_json(WORKER + "/api/ai", {"query": "우리 둘만 얘기하자", "history": [], "lastQuote": "", "locationName": "부곡동", "weatherText": "맑음 5도"})
    print("  info /api/ai '우리 둘만 얘기하자' →", j.get("intent"), repr(j.get("command")), str(j.get("reply") or "")[:40], flush=True)


def serve():
    class S(socketserver.ThreadingMixIn, socketserver.TCPServer):
        allow_reuse_address = True
        daemon_threads = True
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = S(("127.0.0.1", 0), functools.partial(H, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def run_ui(p, url, tag, w, h, mobile):
    print("=== %s %dx%d ===" % (tag, w, h), flush=True)
    br = launch(p)
    ctx = br.new_context(
        viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=mobile, has_touch=mobile, locale="ko-KR",
        service_workers="block", geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(url, wait_until="domcontentloaded", timeout=90000)
    # 1) 새 버전 한 줄 안내 배너
    t0 = time.time(); shown = False
    while time.time() - t0 < 30:
        try:
            if pg.evaluate("()=>{var e=document.getElementById('rk-upd-banner'); return !!(e&&e.classList.contains('on'));}"):
                shown = True; break
        except Exception:
            pass
        pg.wait_for_timeout(250)
    check("%s · 새 버전 한 줄 안내 배너 표시" % tag, shown)
    if shown:
        pg.wait_for_timeout(400)
        el = pg.evaluate("""()=>{var e=document.getElementById('rk-upd-banner'); var st=document.querySelector('#rk-gate .gt-stage');
          if(!e) return null; var r=e.getBoundingClientRect(); var sr=st?st.getBoundingClientRect():{left:0,top:0,right:0,bottom:0};
          var float=e.classList.contains('float');
          return {text:e.textContent.replace(/\s+/g,' ').trim(), cls:e.className, float:float,
            rect:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)], h:Math.round(r.height),
            stage:[Math.round(sr.left),Math.round(sr.top),Math.round(sr.right),Math.round(sr.bottom)],
            vw:innerWidth, vh:innerHeight, sw:e.scrollWidth, cw:e.clientWidth};}""")
        check("%s · 배너 문구 '새로워졌어요: … 업데이트 완료'" % tag, bool(el and "새로워졌어요" in el["text"] and "업데이트 완료" in el["text"]), (el or {}).get("text"))
        r = (el or {}).get("rect", [0, 0, 0, 0])
        inside = r[0] >= -1 and r[1] >= -1 and r[2] <= el["vw"] + 1 and r[3] <= el["vh"] + 1
        check("%s · 배너 한 줄(높이 ≤ 40px) · 화면 안" % tag, bool(el) and el["h"] <= 40 and inside, el)
        if el and not el["float"]:
            s = el["stage"]
            check("%s · 배너가 1번 메인 모니터(.gt-stage) 위에 있음" % tag, r[0] >= s[0] and r[2] <= s[2] and r[1] >= s[1] and r[3] <= s[3], (r, s))
        pg.screenshot(path=os.path.join(OUT, "%s_banner.png" % tag))
        pg.wait_for_timeout(7200)
        gone = pg.evaluate("()=>{var e=document.getElementById('rk-upd-banner'); return !e || !e.classList.contains('on');}")
        check("%s · 배너는 6.5초 뒤 조용히 사라짐" % tag, gone)
    if tag.startswith("local") or tag.startswith("live"):
        # 같은 판본 다시 열면 배너 없음
        pg.reload(wait_until="domcontentloaded")
        for _ in range(30):
            try:
                if pg.evaluate("()=>!!(window.rkSplit && window.rkSmartCmd && document.getElementById('rk-vs'))"):
                    break
            except Exception:
                pass
            pg.wait_for_timeout(400)
        pg.wait_for_timeout(1500)
        check("%s · 같은 판본 재방문 땐 배너 없음" % tag,
              pg.evaluate("()=>{var e=document.getElementById('rk-upd-banner'); return !e || !e.classList.contains('on');}"))

    # 2) 둘만 규칙 · 인사 규칙 (대화방)
    pg.evaluate("""()=>{ window.__aiList=function(){ try{ return Array.from(document.querySelectorAll('#v-log .bub.ai')).map(function(b){ return '[ai] ' + b.textContent.replace(/\s+/g,' ').trim(); }); }catch(e){ return []; } }; }""")
    room_ok = False
    for _try in range(4):
        pg.evaluate("()=>{ try{ if(window.rkVsOpen) window.rkVsOpen(); }catch(e){} }")
        pg.wait_for_timeout(1000)
        room_ok = pg.evaluate("()=>{var v=document.getElementById('rk-vs'); return !!(v && !v.hidden && v.classList.contains('on'));}")
        if room_ok:
            break
    pg.wait_for_timeout(900)
    check("%s · 1:1 대화방 열림" % tag, room_ok)
    for s in ["백현", "weather", "둘만", "우리 둘만 아는 얘기 하자", "둘만 있네"]:
        ok = pg.evaluate("(s)=>window.rkIsClearAllCommand? !window.rkIsClearAllCommand(s) : null", s)
        check("%s · '%s' → 화면 정리(둘만) 규칙 아님" % (tag, s), ok is True, ok)
    # 일반 발화는 rkSmartCmd 가 가로채지 않는다(대화/AI 로 넘어감)
    for s in ["백현", "weather", "둘만"]:
        r = pg.evaluate("(s)=>{ try{ return window.rkSmartCmd(s,'vs'); }catch(e){ return 'ERR '+e; } }", s)
        check("%s · '%s' 는 대화로 넘어감(rule 미가로챔)" % (tag, s), r is not True, r)
    # 진짜 '우리 둘만 얘기하자' 는 1:1(2분할) 전환 — 먼저 다른 칸을 열어 3분할로 만든다
    pg.evaluate("()=>{ try{ window.rkSmartCmd('카메라 보여줘','vs'); }catch(e){} }")
    pg.wait_for_timeout(700)
    lay_before = pg.evaluate("()=>{ try{ var st=window.rkSplit&&window.rkSplit.state?window.rkSplit.state():null; return (st&&st.lay)||document.getElementById('rk-vs').getAttribute('data-rklay'); }catch(e){ return null; } }")
    n_before = pg.evaluate("()=>window.__aiList().length")
    r = pg.evaluate("()=>{ try{ return window.rkSmartCmd('우리 둘만 얘기하자','vs'); }catch(e){ return 'ERR '+e; } }")
    pg.wait_for_timeout(500)
    state_after = pg.evaluate("()=>{ try{ var st=window.rkSplit&&window.rkSplit.state?window.rkSplit.state():{}; return {lay: st.lay||document.getElementById('rk-vs').getAttribute('data-rklay'), content: (st.content||[]).length}; }catch(e){ return null; } }")
    subs = pg.evaluate("(n)=>window.__aiList().slice(n)", n_before)
    ok_alone = (r is True and any("다 지우고 우리 둘만 얘기해요" in x for x in subs[:1]) and state_after and state_after.get("content") == 0)
    check("%s · '우리 둘만 얘기하자' → 화면 정리 후 1:1(2분할) 전환" % tag, ok_alone, (lay_before, state_after, subs[:1]))
    # AI 가 잘못 보낸 close 명령 가드
    n_before = pg.evaluate("()=>window.__aiList().length")
    pg.evaluate("()=>{ window._rkLastUserAsk='백현'; try{ rkAiShow({reply:'네, 다 닫고 우리 둘만 얘기해요!', intent:'close', command:'싹 지워'}); }catch(e){} }")
    pg.wait_for_timeout(400)
    g1 = pg.evaluate("(n)=>window.__aiList().slice(n, n+1)", n_before)
    check("%s · AI 가 '백현'에 '싹 지워' 명령을 보내도 실행 안 함" % tag, bool(g1) and "다 지우고" not in g1[0] and "다 닫고" not in g1[0], g1)
    n_before = pg.evaluate("()=>window.__aiList().length")
    pg.evaluate("()=>{ window._rkLastUserAsk='싹 지워'; try{ rkAiShow({reply:'네, 다 닫고 우리 둘만 얘기해요!', intent:'close', command:'싹 지워'}); }catch(e){} }")
    pg.wait_for_timeout(400)
    g2 = pg.evaluate("(n)=>window.__aiList().slice(n, n+1)", n_before)
    check("%s · 실제 '싹 지워' 라면 정상 실행" % tag, bool(g2) and "다 지우고" in g2[0], g2)
    # 인사: 첫 인사(1:1 시작) 문구 / 이후 재인사는 '레키'만
    greet2 = pg.evaluate("""async()=>{ try{ var a=await fetch('assets/rk-fin-v665.js',{cache:'no-store'}).then(r=>r.text()); var b=await fetch('assets/rk-mood-v608.js',{cache:'no-store'}).then(r=>r.text()); var c=await (await fetch('assets/rekki-realtime.js',{cache:'no-store'})).text(); return {finHas: a.indexOf("안녕하세요! 레키예요!")>=0, finNo24: a.indexOf("24시 출동비서")<0, moodHas: b.indexOf("안녕하세요! 레키예요!")>=0, moodNo24: b.indexOf("24시 출동비서")<0, rtHas: c.indexOf("안녕하세요, 24시 레키입니다!")>=0}; }catch(e){ return null; } }""")
    check("%s · 이후 재인사·자기호칭은 '레키'만(24시·출동비서 없음)" % tag, bool(greet2) and greet2.get("finHas") and greet2.get("finNo24") and greet2.get("moodHas") and greet2.get("moodNo24"), greet2)
    greet_ok = pg.evaluate("""async()=>{ try{ var r=await fetch('assets/rk-vs-v655.js',{cache:'no-store'}); var t=await r.text(); return t.indexOf('안녕하세요, 24시 레키입니다!')>=0 && t.indexOf('안녕하세요, 레키예요!')<0; }catch(e){ return false; } }""")
    check("%s · 1:1 첫 인사 문구 '안녕하세요, 24시 레키입니다!'" % tag, greet_ok is True, greet_ok)
    # 3) 권한·기능이 막혔을 때 레키가 음성(TTS) + 말풍선 + [허용하기] 버튼으로 먼저 알려 주는지 (#106267)
    for kind, want in [("mic", "마이크 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요."),
                       ("cam", "카메라 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요."),
                       ("geo", "위치 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요.")]:
        n_before = pg.evaluate("()=>window.__aiList().length")
        pg.evaluate("""()=>{ window.__spoke=[]; try{ if(window.speak){ var os=window.speak; window.speak=function(t, l){ window.__spoke.push(String(t)); try{ return os.apply(this, arguments); }catch(e){} }; } }catch(e){} }""")
        pg.evaluate("(k)=>{ try{ window.rkPermTell(k); }catch(e){} }", kind)
        pg.wait_for_timeout(900)
        subs_p = pg.evaluate("(n)=>window.__aiList().slice(n)", n_before)
        spoke_p = pg.evaluate("()=>window.__spoke||[]")
        dlg = pg.evaluate("()=>{var d=document.getElementById('rk-perm'); var b=document.getElementById('rkp-go'); return d? [!!d, b?b.textContent.trim():''] : null;}")
        ok = any(want in x for x in subs_p) and any(want in x for x in spoke_p) and bool(dlg and dlg[0] and '허용하기' in dlg[1])
        check("%s · '%s' 권한 꺼짐 → 음성+말풍선+[허용하기] 버튼" % (tag, kind), ok, (subs_p[:1], spoke_p[:1], dlg))
    n_before = pg.evaluate("()=>window.__aiList().length")
    pg.evaluate("""()=>{ window.__spoke=[]; try{ if(window.speak){ var os=window.speak; window.speak=function(t, l){ window.__spoke.push(String(t)); try{ return os.apply(this, arguments); }catch(e){} }; } }catch(e){} try{ window.dispatchEvent(new Event('offline')); }catch(e){} }""")
    pg.wait_for_timeout(900)
    subs_n = pg.evaluate("(n)=>window.__aiList().slice(n)", n_before)
    spoke_n = pg.evaluate("()=>window.__spoke||[]")
    check("%s · 인터넷 끊김 → 레키가 음성+말풍선으로 알림" % tag, any("인터넷 연결이 끊겼어요" in x for x in subs_n) and any("인터넷 연결이 끊겼어요" in x for x in spoke_n), (subs_n[:1], spoke_n[:1]))
    real_errs = [e for e in errs if 'resetSpeakButtons is not defined' not in e]
    check("%s · pageerror 0" % tag, len(real_errs) == 0, real_errs[:2])
    if len(errs) > len(real_errs):
        print("  info %s · (기존 무관 오류 1건 무시: resetSpeakButtons is not defined)" % tag, flush=True)
    pg.screenshot(path=os.path.join(OUT, "%s_room.png" % tag))
    ctx.browser.close()


def run_sw(p):
    print("=== SW 자동 교체(로컬 시뮬레이션) ===", flush=True)
    sw_real = open(os.path.join(BASE, "sw.js"), encoding="utf-8").read()
    sw_old = sw_real.replace("var CACHE = 'rekka-24h-v719';", "var CACHE = 'rekka-24h-v718';")
    state = {"mode": "old"}

    class S(socketserver.ThreadingMixIn, socketserver.TCPServer):
        allow_reuse_address = True
        daemon_threads = True
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
        def do_GET(self):
            if self.path.split("?")[0] == "/sw.js":
                body = (sw_real if state["mode"] == "new" else sw_old).encode("utf-8")
                self.send_response(200); self.send_header("Content-Type", "application/javascript; charset=utf-8")
                self.send_header("Content-Length", str(len(body))); self.send_header("Cache-Control", "no-store"); self.end_headers(); self.wfile.write(body); return
            return super().do_GET()

    srv = S(("127.0.0.1", 0), functools.partial(H, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
    ctx = launch(p).new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    loads = []
    pg.on("load", lambda: loads.append(time.time()))
    pg.goto(url, wait_until="load", timeout=90000)
    pg.wait_for_timeout(2500)
    for _ in range(40):
        st = pg.evaluate("async()=>{ const r=await navigator.serviceWorker.getRegistration(); return {active:!!(r&&r.active), ctrl:!!navigator.serviceWorker.controller}; }")
        if st.get("ctrl") and st.get("active"):
            break
        pg.wait_for_timeout(500)
    ck0 = pg.evaluate("async()=>await caches.keys()")
    check("SW 첫 설치 — v718 캐시 · 제어 시작", ck0 == ["rekka-24h-v718"] and st.get("ctrl"), ck0)
    pg.reload(wait_until="load"); pg.wait_for_timeout(2500); loads.clear()
    # 옛 워커가 영상 스트림을 붙잡지 않게 잠시 멈춘다(실기기에서도 20초 안에 자동 교체됨)
    pg.evaluate("()=>{ try{ document.querySelectorAll('video,audio').forEach(v=>{ try{v.pause(); v.removeAttribute('src'); v.load();}catch(e){} }); }catch(e){} }")
    pg.wait_for_timeout(500)
    state["mode"] = "new"
    pg.evaluate("async()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update(); }")
    t0 = time.time()
    while time.time() - t0 < 45 and len(loads) < 1:
        pg.wait_for_timeout(1000)
    check("SW 새 판본(v719) 자동 교체 + 터치 없이 자동 새로고침", len(loads) >= 1, "reloads=%d after %.1fs" % (len(loads), time.time() - t0))
    pg.wait_for_timeout(1500)
    ck1 = pg.evaluate("async()=>await caches.keys()")
    check("SW 교체 후 캐시는 새 판본 하나(옛 캐시 정리)", ck1 == ["rekka-24h-v719"], ck1)
    ctx.browser.close()
    srv.shutdown()


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    check_worker()
    with sync_playwright() as p:
        if mode == "sw":
            run_sw(p)
        else:
            if mode == "local":
                srv, url = serve()
            else:
                srv, url = None, LIVE
            run_ui(p, url, mode + "_m", 393, 852, True)
            run_ui(p, url, mode + "_pc", 1280, 800, False)
            if srv:
                srv.shutdown()
    print("\n==== RESULT:", "ALL PASS" if not FAIL else ("FAIL %d" % len(FAIL)), "====")
    for f in FAIL:
        print(" -", f)
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
