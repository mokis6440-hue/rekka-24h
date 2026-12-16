#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v683 검증 — 대문 홍보영상 음성 이중겹침 제거 (사장님 제보 #104364)

   python3 verify_v683.py

   393×852(폰 세로) · 1440×900(PC) 두 판에서
     ① 진입 → ② TV 소리 🔊 → ③ 유튜브 채널(닫고 대문 복귀) → ④ 라디오 → ⑤ 홍보영상 복귀
     → ⑥ 공지 브리핑(확인) → ⑦ 옛 코드 흉내(숨은 gt-vid 강제 재생·음소거 해제) → ⑧ 소리 꺼/켜
   를 밟으며 매 단계 document.querySelectorAll('video,audio') 의
     · !paused            (동시 재생)
     · !paused && !muted  (동시 유음)
   을 세고, 홍보영상(rkt-v)과 옛 대문 영상(gt-vid)이 동시에 재생되는 순간도 센다.
   각 단계에는 «긍정 대조»(rkt-v 가 실제로 재생·유음인지)를 함께 걸어, 영상이 멈춰 있어
   검사가 무의미하게 통과하는 일을 막는다.

   ※ 계측 환경 메모리 보호: 로컬 검증에서만 47MB 홍보영상 대신 작은 mp4(146KB)를 같은 주소로
      돌려준다(재생 경로·이벤트는 실서버와 동일).
"""
import functools
import http.server
import json
import os
import socketserver
import threading
import time

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v683"
os.makedirs(OUT, exist_ok=True)
SMALL_MP4 = os.path.join(BASE, "assets", "mini-tv-rekki-talk.mp4")

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

class QS(socketserver.ThreadingTCPServer):
    daemon_threads = True
    def handle_error(self, request, client_address):
        pass

socketserver.TCPServer.allow_reuse_address = True
srv = QS(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
BASE_URL = "http://127.0.0.1:%d/" % srv.server_address[1]

FAIL = []
NOTE = []

def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

INIT = r"""
window.__rkWatch = { maxAudible: 0, maxPlaying: 0, promoDup: 0, events: [] };
(function () {
  function scan() {
    var live = [], au = [], rkt = document.getElementById('rkt-v'), gv = document.getElementById('gt-vid');
    document.querySelectorAll('video,audio').forEach(function (el) {
      if (!el.paused) live.push(el);
      if (!el.paused && !el.muted && el.volume > 0) au.push(el);
    });
    var W = window.__rkWatch;
    if (au.length > W.maxAudible) W.maxAudible = au.length;
    if (live.length > W.maxPlaying) W.maxPlaying = live.length;
    if (rkt && gv && !rkt.paused && !gv.paused) W.promoDup++;
    if (au.length > 1) {
      var key = au.map(function (e) { return (e.id || e.tagName) + '@' + Math.round(e.currentTime); }).join('#');
      var last = W.events[W.events.length - 1];
      if (!last || last.key !== key) W.events.push({ key: key, n: au.length });
    }
    setTimeout(scan, 60);
  }
  scan();
})();
"""

SNAP = r"""
() => {
  var playing = [], audible = [], rows = [];
  document.querySelectorAll('video,audio').forEach(function (el) {
    if (!el.id && !el.currentSrc) return;
    rows.push({ id: el.id || '(no-id)', src: (el.currentSrc || '').split('/').pop().split('?')[0],
                paused: el.paused, muted: el.muted, t: Math.round(el.currentTime * 10) / 10 });
    if (!el.paused) playing.push(el.id || el.tagName);
    if (!el.paused && !el.muted && el.volume > 0) audible.push(el.id || el.tagName);
  });
  var W = window.__rkWatch || {};
  return {
    playing: playing, audible: audible, rows: rows,
    maxAudible: W.maxAudible || 0, maxPlaying: W.maxPlaying || 0, promoDup: W.promoDup || 0,
    overlap: (W.events || []).slice(0, 5),
    lock: (window.rkAudioLock && window.rkAudioLock.state) ? window.rkAudioLock.state() : null,
    tv: (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null
  };
}
"""

def make_route(notice):
    def rt(r):
        u = r.request.url
        if "127.0.0.1" in u:
            return r.continue_()
        try:
            if r.request.resource_type in ("script", "fetch", "xhr") and "workers.dev" in u and "/api/" not in u:
                print("   ..외부 스크립트 요청:", u[:120], flush=True)
        except Exception:
            pass
        if u.endswith("rekka-promo-allinone-v18-final.mp4"):
            # 같은 실제 파일 대신 작은 mp4 를 «같은 서버에서» 내준다(Range 지원 유지 → 실제 디코딩·재생 확인 가능)
            return r.continue_(url=BASE_URL + "assets/mini-tv-rekki-talk.mp4")
        if "/api/notice/feed" in u:
            items = []
            if notice:
                items = [{"id": "v683-brief-1", "kind": "notice", "target": "all",
                          "title": "대문 홍보영상 음성 점검 안내",
                          "body": "홍보영상 음성이 이중으로 겹치는 문제를 고쳤습니다."}]
            return r.fulfill(status=200, content_type="application/json",
                             body=json.dumps({"ok": True, "items": items}))
        if "/api/" in u:
            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "items": []}))
        return r.abort()
    return rt

def launch(pw, tries=10):
    last = None
    for i in range(tries):
        try:
            return pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        except Exception as e:
            last = e
            print("   ..브라우저 기동 재시도 %d" % (i + 1), flush=True)
            time.sleep(6)
    raise last

def tap(page, sel):
    try:
        page.click(sel, timeout=3000)
        return True
    except Exception:
        return False

def js(page, code, *args):
    try:
        return page.evaluate(code, *args)
    except Exception as e:
        print("   !! js 실패:", str(e)[:110])
        return None

def row(s, mid):
    return next((x for x in s["rows"] if x["id"] == mid), None)

def run(pw, w, h):
    tag = "%dx%d" % (w, h)
    for attempt in range(3):
        b = launch(pw)
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=(w < 600), has_touch=(w < 600))
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.add_init_script(INIT)
        page.route("**/*", make_route(notice=True))
        try:
            page.goto(URL, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_selector("#rk-gate:not([hidden])", timeout=25000)
            page.wait_for_function("!document.body.classList.contains('booting')", timeout=25000)
            page.wait_for_timeout(2500)
            size = js(page, "() => { var s=document.querySelector('.gt-wrap'); if(!s) return null; var r=s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }")
            if not size or size[0] < 50:
                raise RuntimeError("대문이 그려지지 않음: %s" % (size,))
            break
        except Exception as e:
            print("   ..[%s] 다시 열기 %d (%s)" % (tag, attempt + 1, str(e)[:80]), flush=True)
            try:
                ctx.close()
                b.close()
            except Exception:
                pass
            if attempt == 2:
                check(tag + " 대문 화면 열림", False, str(e)[:120])
                return

    # 부팅 직후 뜨는 «마이크·카메라·위치 허용 안내»를 먼저 닫는다(실사용과 같은 순서)
    for sel in ["#rkp-later", "#rkp-go"]:
        if js(page, "(s) => { var e=document.querySelector(s); return !!(e && !e.closest('[hidden]')); }", sel):
            js(page, "(s) => { var e=document.querySelector(s); if(e) e.click(); return 1; }", sel)
            page.wait_for_timeout(600)
            break

    # 공지 브리핑이 떠 있으면 먼저 확인으로 닫는다(브리핑이 떠 있는 동안 TV 판은 열리지 않는다)
    brief_now = js(page, "() => !!(document.getElementById('gt-brief') && !document.getElementById('gt-brief').hidden)")
    if brief_now:
        NOTE.append("%s 공지 브리핑(#gt-brief) 떴음" % tag)
        js(page, "() => { var b=document.getElementById('gb-ok'); if(b) b.click(); return 1; }")
        page.wait_for_timeout(2500)
        print("   공지 브리핑 확인을 눌러 닫음")
    else:
        NOTE.append("%s 공지 브리핑 없음(이 실행)" % tag)

    wide = js(page, "() => { var g=document.getElementById('rk-gate'); return !!(g && g.classList.contains('rkl-wide')); }")
    print("\n######## [%s] ########  판: %s · 대문 %s px" % (tag, "넓은 판(PC·월)" if wide else "폰 판", size))

    def step(name, fn=None, wait=2200, need_play=False):
        if fn:
            fn()
        page.wait_for_timeout(wait)
        s = js(page, SNAP)
        gt, rkt = row(s, "gt-vid"), row(s, "rkt-v")
        print("\n-- %s --  동시재생 %d %s | 동시유음 %d %s" % (name, len(s["playing"]), s["playing"], len(s["audible"]), s["audible"]))
        print("   rkt-v %s t=%s | gt-vid %s | TV판 %s" % (
            (("재생" if not rkt["paused"] else "멈춤") + ("·유음" if not rkt["muted"] else "·무음")) if rkt else "없음", rkt and rkt["t"],
            (("재생" if not gt["paused"] else "멈춤") + ("·유음" if not gt["muted"] else "·무음")) if gt else "없음",
            "열림" if (s["tv"] or {}).get("open") else ("없음" if not s["tv"] else "닫힘")))
        if s["lock"]:
            print("   lock: audible=%s (max %s) · 중재 %d건" % (s["lock"]["audible"], s["lock"]["maxAudible"], len(s["lock"]["kills"])))
        check(tag + " / " + name + " — 동시 유음 1개 이하", len(s["audible"]) <= 1, s["audible"])
        check(tag + " / " + name + " — 홍보영상(rkt-v·gt-vid) 동시 재생 0",
              not (rkt and gt and not rkt["paused"] and not gt["paused"]),
              "rkt-v t=%s · gt-vid t=%s" % (rkt and rkt["t"], gt and gt["t"]))
        if need_play:
            check(tag + " / " + name + " — 긍정 대조(rkt-v 실제 재생·유음)",
                  bool(rkt and not rkt["paused"] and not rkt["muted"]), rkt)
        return s

    def ensure_play(timeout=4000):
        """홍보영상이 실제로 흐르도록 (이미 흐르면 그대로) — 검사가 «멈춘 화면»에서 통과하지 않게"""
        for _ in range(6):
            s = js(page, SNAP)
            rkt = row(s, "rkt-v")
            if rkt and not rkt["paused"] and not rkt["muted"]:
                return True
            js(page, "() => { try { window.rkTV611 && window.rkTV611.play('promo'); } catch(e){} return 1; }")
            page.wait_for_timeout(700)
        return False

    step("01 진입(무음 자동재생)", wait=2500)
    if wide:
        # 넓은 판은 헤더 [TV 열기] 로 메인 모니터(#rk-tv611)를 연다
        step("02 TV 모니터 열기", lambda: (tap(page, "#rkl-hdtv") or js(page, "() => { var b=document.getElementById('rkl-hdtv'); if(b) b.click(); return 1; }")), wait=2600)
    # TV 소리 켜기 (진짜 누름 → 안 되면 단추 click())
    step("03 TV 소리 🔊 켜기", lambda: (tap(page, "#rkt-snd") or js(page, "() => { var b=document.getElementById('rkt-snd'); if(b) b.click(); return 1; }")), wait=2200)
    ensure_play()
    s = step("04 홍보영상 재생 확인", wait=1200, need_play=True)

    step("05 유튜브 채널", lambda: js(page, "() => { window.rkTV611.open('yt'); return 1; }"), wait=3000)
    step("06 유튜브 닫고 대문 복귀", lambda: (tap(page, "#rkyo-back") or js(page, "() => { if(window.rkYtClose) window.rkYtClose('back'); return 1; }")), wait=2600)
    step("07 라디오 채널", lambda: js(page, "() => { window.rkTV611.open('radio'); return 1; }"), wait=2600)
    step("08 홍보영상 복귀", lambda: js(page, "() => { window.rkTV611.open('promo'); return 1; }"), wait=2600)
    ensure_play()

    ensure_play()
    s = step("10 브리핑 뒤 홍보영상", wait=1200, need_play=True)

    # ⑪ 옛 코드 흉내 — 숨은 gt-vid 를 강제로 소리 켜고 재생(예전 브리핑 끝·유튜브 닫기 경로)
    js(page, """() => { var gv=document.getElementById('gt-vid');
        if(!gv) return 0; gv.muted=false; gv.volume=0.9; var p=gv.play(); if(p&&p.catch) p.catch(function(){});
        return 1; }""")
    page.wait_for_timeout(900)
    s = js(page, SNAP)
    gt = row(s, "gt-vid")
    print("\n-- 11 옛 코드 흉내(숨은 gt-vid 강제 재생) --  동시유음 %d %s | gt-vid %s" % (
        len(s["audible"]), s["audible"], ("재생" if gt and not gt["paused"] else "멈춤") + ("·유음" if gt and not gt["muted"] else "·무음")))
    check(tag + " / 11 옛 경로 — 숨은 gt-vid 즉시 정지·음소거", bool(gt and gt["paused"] and gt["muted"]), gt)
    check(tag + " / 11 옛 경로 — 동시 유음 1개 이하", len(s["audible"]) <= 1, s["audible"])

    step("12 TV 소리 끄기", lambda: (tap(page, "#rkt-snd") or js(page, "() => { var b=document.getElementById('rkt-snd'); if(b) b.click(); return 1; }")), wait=1500)
    step("13 TV 소리 다시 켜기", lambda: (tap(page, "#rkt-snd") or js(page, "() => { var b=document.getElementById('rkt-snd'); if(b) b.click(); return 1; }")), wait=1500)

    s = js(page, SNAP)
    print("\n=== [%s] 최대 동시재생 %d · 최대 동시유음 %d · 홍보영상 중복재생 %d · lock.max %s ==="
          % (tag, s["maxPlaying"], s["maxAudible"], s["promoDup"], (s["lock"] or {}).get("maxAudible")))
    check(tag + " 전체 구간 — 동시 유음 2개 이상 0건", s["maxAudible"] <= 1, s["overlap"])
    check(tag + " 전체 구간 — 홍보영상(rkt-v·gt-vid) 동시 재생 0건", s["promoDup"] == 0, s["promoDup"])
    # 로컬 검증은 바깥 요청(유튜브·워커 API)을 끊고 돌리므로 그로 인한 오류는 «환경 오류»로 따로 센다.
    env = [e for e in errs if ("network error" in e.lower() or "writeEmbed" in e or "Failed to load" in e)]
    real = [e for e in errs if e not in env]
    if env:
        print("   환경 오류(바깥 요청 차단):", len(env), "건")
    check(tag + " pageerror 0건(앱 오류)", len(real) == 0, real[:3])
    try:
        page.screenshot(path=os.path.join(OUT, "v683-%s-final.png" % tag))
    except Exception as e:
        print("   ..화면 저장 생략:", str(e)[:80])
    try:
        ctx.close()
        b.close()
    except Exception:
        pass

with sync_playwright() as pw:
    run(pw, 393, 852)
    run(pw, 1440, 900)

print("\n==== FAIL %d ====" % len(FAIL))
for f in FAIL:
    print("  -", f)
print("참고:", "; ".join(NOTE))
