#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v684 실서버 확인 — https://rekka24h.kr/rekka-24h/ (실제 배포본)
   python3 verify_live_v684.py

   · 폰 393×852 로 실서버 진입 → 홍보영상 유음 재생 → 대화방 진입 → 유튜브 곡 iframe
   · 매 단계 «소리가 나는 요소 1개 이하», 대문 영상 정지, 유튜브 판 1개만 활성 확인
   · 앱 오류(pageerror) 0건
"""
import json
import os
import time

from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/"
OUT = "/workspace/shots/v683"
os.makedirs(OUT, exist_ok=True)
FAIL = []

def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

SNAP = r"""
() => {
  var out = [], aud = [];
  var list = (window.rkAudioLock && window.rkAudioLock.all) ? window.rkAudioLock.all() : [].slice.call(document.querySelectorAll('video,audio'));
  list.forEach(function (el) {
    if (!el.id && !el.currentSrc) return;
    out.push((el.id || '(no-id)') + (el.paused ? '·멈춤' : (el.muted ? '·재생무음' : '·재생유음')));
    if (!el.paused && !el.muted && el.volume > 0) aud.push(el.id || el.tagName);
  });
  var solo = (window.rkAudioSolo && window.rkAudioSolo.state) ? window.rkAudioSolo.state() : null;
  var v = document.getElementById('rkt-v');
  return {
    audible: aud, sounds: out, solo: solo,
    rkt: v ? { paused: v.paused, muted: v.muted, t: Math.round(v.currentTime * 10) / 10 } : null,
    hasLock: !!window.rkAudioLock, hasSolo: !!window.rkAudioSolo,
    script: (function () {
      var s = [].slice.call(document.querySelectorAll('script[src*="rkb-eager"]'))[0];
      return s ? s.getAttribute('src') : '';
    })()
  };
}
"""

def launch(pw, tries=8):
    for i in range(tries):
        try:
            return pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        except Exception:
            time.sleep(5)
    raise RuntimeError("browser launch failed")

with sync_playwright() as pw:
    b = launch(pw)
    ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector("#rk-gate:not([hidden])", timeout=40000)
    page.wait_for_timeout(4500)
    s = page.evaluate(SNAP)
    print("배포 스크립트:", s["script"], "· 잠금 모듈:", s["hasLock"], "/", s["hasSolo"])
    check("실서버 — 새 잠금 모듈이 실려 있음", bool(s["hasLock"] and s["hasSolo"]), s["script"])

    # 부팅 직후 뜨는 «마이크·카메라·위치 허용 안내»를 먼저 닫는다
    for sel in ["#rkp-later", "#rkp-go"]:
        if page.evaluate("(s) => { var e=document.querySelector(s); return !!(e && !e.closest('[hidden]')); }", sel):
            page.evaluate("(s) => { var e=document.querySelector(s); if(e) e.click(); return 1; }", sel)
            page.wait_for_timeout(800)
            break

    # ① 홍보영상 유음 재생
    page.evaluate("() => { try { window.rkTV611.play('promo'); } catch(e){} }")
    page.wait_for_timeout(1500)
    page.evaluate("() => { var b=document.getElementById('rkt-snd'); if(b) b.click(); return 1; }")
    page.wait_for_timeout(2000)
    s1 = page.evaluate(SNAP)
    print("\n① 유음 재생:", s1["rkt"], "| 유음:", s1["audible"], "| 소리:", s1["sounds"][:8])
    check("① 동시 유음 1개 이하", len(s1["audible"]) <= 1, s1["audible"])
    check("① 홍보영상 실제 재생·유음", bool(s1["rkt"] and not s1["rkt"]["paused"] and not s1["rkt"]["muted"]), s1["rkt"])

    # ② 대화방 진입
    page.evaluate("() => { try { window.rkVsOpen && window.rkVsOpen(); } catch(e){} }")
    page.wait_for_timeout(2500)
    s2 = page.evaluate(SNAP)
    print("\n② 대화방 진입:", s2["rkt"], "| 유음:", s2["audible"])
    check("② 대화방 — 대문 영상 정지·음소거", bool(s2["rkt"] and s2["rkt"]["paused"] and s2["rkt"]["muted"]), s2["rkt"])
    check("② 동시 유음 1개 이하", len(s2["audible"]) <= 1, s2["audible"])

    # ③ 대화방에서 유튜브 곡 (실제 곡 요청과 같은 모양의 iframe)
    page.evaluate("""() => {
      var vs = document.getElementById('rk-vs') || document.body;
      var d = document.createElement('div');
      d.id = 'rk-live-ytbox';
      d.style.cssText = 'position:fixed;left:10px;top:140px;width:320px;height:180px;z-index:99999;background:#000';
      d.innerHTML = '<iframe id="rk-live-yt" width="320" height="180" allow="autoplay" '
        + 'src="https://www.youtube-nocookie.com/embed/5oWj7kF0R1Y?autoplay=1&playsinline=1"></iframe>';
      vs.appendChild(d);
      return 1;
    }""")
    page.wait_for_timeout(3000)
    s3 = page.evaluate(SNAP)
    frames = (s3["solo"] or {}).get("frames") or []
    live = [f for f in frames if not f["blanked"]]
    print("\n③ 유튜브 곡 iframe — 판:", frames)
    print("   유음:", s3["audible"], "| 대문:", s3["rkt"])
    check("③ 유튜브 판 1개 이하만 활성", len(live) <= 1, frames)
    check("③ 그 판이 대화방 판", bool(live) and live[0]["region"] == "room", live)
    check("③ 동시 유음 1개 이하", len(s3["audible"]) <= 1, s3["audible"])
    check("③ 대문 영상 정지 유지", bool(s3["rkt"] and s3["rkt"]["paused"]), s3["rkt"])

    # ④ 대화방 닫고 대문 복귀
    page.evaluate("() => { var t=document.getElementById('rk-live-ytbox'); if(t) t.remove(); try { if(window.rkVsClose) window.rkVsClose(); else { var v=document.getElementById('rk-vs'); if(v){ v.hidden=true; v.classList.remove('on'); } } } catch(e){} return 1; }")
    page.wait_for_timeout(2500)
    page.evaluate("() => { try { window.rkTV611.play('promo'); } catch(e){} }")
    page.wait_for_timeout(1800)
    s4 = page.evaluate(SNAP)
    room4 = page.evaluate("() => { var v=document.getElementById('rk-vs'); return v ? {hidden:v.hidden, on:v.classList.contains('on')} : null; }")
    print("\n④ 대문 복귀:", s4["rkt"], "| 유음:", s4["audible"], "| 대화방:", room4)
    if room4 and not room4["hidden"]:
        # 앱이 대화방을 다시 띄운 상태 — 이때는 대문이 조용한 것이 정답
        check("④ 대화방이 떠 있으면 대문 영상 정지 유지", bool(s4["rkt"] and s4["rkt"]["paused"]), s4["rkt"])
    else:
        check("④ 복귀 — 대문 영상 재생", bool(s4["rkt"] and not s4["rkt"]["paused"]), s4["rkt"])
    check("④ 동시 유음 1개 이하", len(s4["audible"]) <= 1, s4["audible"])

    env = [e for e in errs if ("network error" in e.lower() or "Failed to load" in e or "writeEmbed" in e)]
    real = [e for e in errs if e not in env]
    if env:
        print("   환경 오류(외부 요청):", len(env), "건")
    check("실서버 — 앱 오류 0건", len(real) == 0, real[:4])
    page.screenshot(path=os.path.join(OUT, "live-final.png"))
    ctx.close()
    b.close()

print("\n==== FAIL %d ====" % len(FAIL))
for f in FAIL:
    print("  -", f)
