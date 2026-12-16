#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v683 확장 검증 — 유튜브 iframe · 대화방(#rk-vs) · TTS · RTCPeerConnection 단일화
   (사장님 추가 제보 #104620 대화방 노래 / #104631 AI 목소리 겹침)

   python3 verify_v683b.py

   A. 대문 홍보영상 유음 재생 → 대화방 열기 → 대문 영상 정지·음소거 확인
   B. 대화방에 유튜브 <iframe> 하나 추가(autoplay) → 대문/옛 유튜브 판이 모두 꺼지고 그 판 하나만 사는지
   C. 대화방 음악(화면 밖 Audio) 재생 → 소리 주인 1개 · 유튜브 판 0개
   D. 대화방 닫기 → 방 안 유튜브 판 꺼짐 · 대문 홍보영상 복귀
   E. TTS(speechSynthesis) 이중 발화 → 새로 말할 때 이전 발화 cancel
   F. 실시간 음성(rk-rt-on) 중 TTS → 양보(발화 안 함)
   G. RTCPeerConnection 두 번 생성 → 이전 연결 closed, 살아 있는 연결 1개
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
BASE_URL = "http://127.0.0.1:%d/" % srv.server_address[1]
URL = BASE_URL + "index.html"

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

def route(r):
    u = r.request.url
    if "127.0.0.1" in u:
        return r.continue_()
    if u.endswith("rekka-promo-allinone-v18-final.mp4"):
        return r.continue_(url=BASE_URL + "assets/mini-tv-rekki-talk.mp4")
    if "/api/" in u:
        return r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "items": []}))
    return r.abort()

def launch(pw, tries=8):
    last = None
    for i in range(tries):
        try:
            return pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        except Exception as e:
            last = e
            time.sleep(5)
    raise last

AUD = r"""
() => {
  var out = [], aud = [];
  var list = (window.rkAudioLock && window.rkAudioLock.all) ? window.rkAudioLock.all() : [].slice.call(document.querySelectorAll('video,audio'));
  list.forEach(function (el) {
    if (!el.id && !el.currentSrc && !el.__rkTag) return;
    out.push((el.id || el.__rkTag || '(no-id)') + (el.paused ? '·멈춤' : (el.muted ? '·재생무음' : '·재생유음')));
    if (!el.paused && !el.muted && el.volume > 0) aud.push(el.id || el.__rkTag || el.tagName);
  });
  var solo = (window.rkAudioSolo && window.rkAudioSolo.state) ? window.rkAudioSolo.state() : null;
  return { list: out, audible: aud, solo: solo,
           rkt: (function(){ var v=document.getElementById('rkt-v'); return v ? {paused:v.paused, muted:v.muted} : null; })(),
           gt: (function(){ var v=document.getElementById('gt-vid'); return v ? {paused:v.paused, muted:v.muted} : null; })() };
}
"""

def snap(page, label):
    s = page.evaluate(AUD)
    print("\n-- %s --\n   소리: %s | 유음 %s" % (label, s["list"], s["audible"]))
    if s["solo"]:
        print("   iframe: %s" % s["solo"]["frames"])
        print("   rkt-v %s | gt-vid %s" % (s["rkt"], s["gt"]))
    check(label + " — 동시 유음 1개 이하", len(s["audible"]) <= 1, s["audible"])
    return s

with sync_playwright() as pw:
    b = launch(pw)
    ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.route("**/*", route)
    page.goto(URL, wait_until="domcontentloaded", timeout=45000)
    page.wait_for_selector("#rk-gate:not([hidden])", timeout=25000)
    page.wait_for_timeout(3000)
    print("######## 대화방·유튜브·TTS·WebRTC 단일화 검증 ########")
    print("   rkAudioSolo 있음:", page.evaluate("() => !!window.rkAudioSolo"))

    # 대문 홍보영상 유음 재생부터
    page.evaluate("() => { try { window.rkTV611.play('promo'); } catch(e){} }")
    page.wait_for_timeout(1500)
    page.evaluate("() => { var b=document.getElementById('rkt-snd'); if(b) b.click(); }")
    page.wait_for_timeout(1200)
    s0 = snap(page, "A0 대문 홍보영상 유음")
    check("A0 긍정 대조 — rkt-v 재생·유음", bool(s0["rkt"] and not s0["rkt"]["paused"] and not s0["rkt"]["muted"]), s0["rkt"])

    # E. TTS 겹침 — «말하는 중» 새 발화가 들어오면 이전 발화를 끊는가 / 끝난 뒤 다음 문장은 그대로 두는가
    tts = page.evaluate("""() => {
      var ss = window.speechSynthesis;
      if (!ss) return { ok:false };
      var cancels = 0;
      var oc = ss.cancel.bind(ss);
      ss.cancel = function () { cancels++; try { oc(); } catch(e){} };
      window.__rkTtsCancel = function () { return cancels; };
      var out = { wrapped: !!ss.__rk702 };
      /* ① 말하는 중(speaking=true) → 새 발화는 이전 것을 끊는다 */
      try { Object.defineProperty(ss, 'speaking', { configurable: true, get: function () { return true; } }); } catch (e) {}
      var before = cancels;
      try { ss.speak(new SpeechSynthesisUtterance('두 번째 안내입니다')); } catch (e) {}
      out.cancelWhileSpeaking = cancels - before;
      /* ② 말이 끝난 상태(speaking=false) → 다음 문장은 끊지 않는다(브리핑 이어 읽기 보존) */
      try { Object.defineProperty(ss, 'speaking', { configurable: true, get: function () { return false; } }); } catch (e2) {}
      before = cancels;
      try { ss.speak(new SpeechSynthesisUtterance('다음 안내입니다')); } catch (e3) {}
      out.cancelWhenIdle = cancels - before;
      return out;
    }""")
    print("   TTS:", tts)
    check("E TTS — 말하는 중 새 발화는 이전 발화 취소", bool(tts.get("wrapped")) and tts.get("cancelWhileSpeaking", 0) >= 1, tts)
    check("E TTS — 끝난 뒤 다음 문장은 끊지 않음", tts.get("cancelWhenIdle", 9) == 0, tts)


    # A. 대화방 열기
    opened = page.evaluate("() => { try { if (window.rkVsOpen) { window.rkVsOpen(); return true; } } catch(e){} return false; }")
    page.wait_for_timeout(2200)
    room = page.evaluate("() => { var v=document.getElementById('rk-vs'); return v ? {hidden:v.hidden, on:v.classList.contains('on')} : null; }")
    print("   대화방:", room, "열기 호출:", opened)
    s1 = snap(page, "A 대화방 열기")
    check("A 대화방 — 대문 영상 정지·음소거", bool(s1["rkt"] and s1["rkt"]["paused"] and s1["rkt"]["muted"]), s1["rkt"])

    # B-0. 대화방 밖에 «이전에 열어 둔» 유튜브 판 두 개를 미리 만들어 둔다(제보의 '이전 음성')
    page.evaluate("""() => {
      function mk(id, host, src) {
        var d = document.createElement('div');
        d.id = id + '-box';
        d.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:160px;z-index:99998;background:#111';
        d.innerHTML = '<iframe id="' + id + '" width="300" height="160" allow="autoplay" src="' + src + '"></iframe>';
        (document.getElementById(host) || document.body).appendChild(d);
      }
      var u = 'https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?autoplay=1&playsinline=1';
      mk('rk-old-yt1', 'rkyo-frame', u);
      mk('rk-old-yt2', 'rkt-fr', u);
      return 1;
    }""")
    page.wait_for_timeout(1200)
    sb0 = page.evaluate("() => (window.rkAudioSolo && window.rkAudioSolo.state()) || null")
    print("   미리 만든 유튜브 판:", (sb0 or {}).get("frames"))

    # B. 대화방 안에 유튜브 iframe 하나 추가 (실제 곡 요청과 같은 모양)
    page.evaluate("""() => {
      var vs = document.getElementById('rk-vs') || document.body;
      var box = document.createElement('div');
      box.id = 'rk-test-ytbox';
      box.style.cssText = 'position:fixed;left:10px;top:120px;width:320px;height:180px;z-index:99999;background:#000';
      box.innerHTML = '<iframe id="rk-test-yt" width="320" height="180" allow="autoplay" '
        + 'src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1"></iframe>';
      vs.appendChild(box);
      return 1;
    }""")
    page.wait_for_timeout(1800)
    s2 = snap(page, "B 대화방 유튜브 곡 iframe")
    frames = (s2["solo"] or {}).get("frames") or []
    live = [f for f in frames if not f["blanked"]]
    print("   살아 있는 유튜브 판:", live)
    check("B 유튜브 판 — 살아 있는 것 1개 이하", len(live) <= 1, frames)
    check("B 유튜브 판 — 그 판이 대화방(room) 판", bool(live) and live[0]["region"] == "room", live)

    # C. 대화방 음악(화면 밖 Audio) — 실제 모듈과 같은 방식
    page.evaluate("""() => {
      window.__rkTestMusic = new Audio();
      window.__rkTestMusic.__rkTag = 'room-music';
      window.__rkTestMusic.loop = true;
      window.__rkTestMusic.src = 'assets/bgm-calm.mp3';
      var p = window.__rkTestMusic.play(); if (p && p.catch) p.catch(function(){});
      return 1;
    }""")
    page.wait_for_timeout(1500)
    s3 = snap(page, "C 대화방 음악(화면 밖 Audio)")
    check("C 음악 — 소리 주인 1개 이하", len(s3["audible"]) <= 1, s3["audible"])

    # C-2. 레키 실시간 음성이 말할 때는 방 안 «노래 판»을 끄지 않는지
    page.evaluate("""() => {
      var a = document.getElementById('rk-rt-audio') || document.body.appendChild(document.createElement('audio'));
      a.id = 'rk-rt-audio';
      try { a.src = 'assets/bgm-calm.mp3'; a.loop = true; a.muted = false; var p = a.play(); if (p && p.catch) p.catch(function(){}); } catch (e) {}
      return 1;
    }""")
    page.wait_for_timeout(1500)
    s3b = page.evaluate(AUD)
    frames3b = (s3b["solo"] or {}).get("frames") or []
    roomframe = [f for f in frames3b if f["region"] == "room" and not f["blanked"]]
    print("\n-- C-2 실시간 음성 + 방 안 노래 판 --\n   유음: %s | 판: %s" % (s3b["audible"], frames3b))
    print("   log:", (s3b["solo"] or {}).get("log"))
    check("C-2 동시 유음 1개 이하", len(s3b["audible"]) <= 1, s3b["audible"])
    check("C-2 실시간 음성이 말해도 노래 판은 살아 있음", len(roomframe) >= 1, frames3b)
    page.evaluate("() => { var a=document.getElementById('rk-rt-audio'); if(a){ try{a.pause(); a.removeAttribute('src'); a.load();}catch(e){} } return 1; }")

    # D. 대화방 닫기 → 방 안 유튜브 판 꺼짐, 대문 복귀
    # 대화방 닫힘은 앱이 직접 처리한다(여기서는 같은 경로인 rkAudioSolo.roomClosed 를 그대로 부른다)
    page.evaluate("() => { try { window.__rkTestMusic.pause(); } catch(e){} var t=document.getElementById('rk-test-ytbox'); if(t) t.remove(); var v=document.getElementById('rk-vs'); if(v){ v.hidden=true; v.classList.remove('on'); } try { window.rkAudioSolo.roomClosed(); } catch(e){} return 1; }")
    page.wait_for_timeout(2500)
    page.evaluate("() => { try { window.rkTV611.play('promo'); } catch(e){} }")
    page.wait_for_timeout(1500)
    room4 = page.evaluate("() => { var v=document.getElementById('rk-vs'); return v ? {hidden:v.hidden, on:v.classList.contains('on')} : null; }")
    print("   대화방 상태:", room4, "| rkVsClose 있음:", page.evaluate("() => typeof window.rkVsClose"))
    s4 = snap(page, "D 대화방 닫고 대문 복귀")
    music = next((x for x in s4["list"] if "room-music" in x), "")
    check("D 닫힘 — 방 안 음악 정지", "멈춤" in music, music)
    if room4 and not room4["hidden"]:
        print("   (이 실행은 앱이 대화방을 다시 띄워 «대문 복귀 재생»은 실서버 검증(verify_live_v684.py ④)에서 확인)")
    else:
        check("D 복귀 — 대문 영상 다시 재생", bool(s4["rkt"] and not s4["rkt"]["paused"]), s4["rkt"])

    # F. 실시간 음성 중에는 TTS 양보
    page.evaluate("() => { var v=document.getElementById('rk-vs'); if(v) v.classList.add('rk-rt-on'); return 1; }")
    page.wait_for_timeout(400)
    tts2 = page.evaluate("""() => {
      var ss = window.speechSynthesis;
      var before = window.__rkTtsCancel ? window.__rkTtsCancel() : 0;
      try { ss.speak(new SpeechSynthesisUtterance('실시간 중 안내')); } catch(e){}
      var after = window.__rkTtsCancel ? window.__rkTtsCancel() : 0;
      return { before: before, after: after };
    }""")
    print("   TTS(실시간 중):", tts2)
    check("F 실시간 음성 중 — TTS 발화 안 함", tts2["after"] == tts2["before"], tts2)
    page.evaluate("() => { var v=document.getElementById('rk-vs'); if(v) v.classList.remove('rk-rt-on'); return 1; }")

    # G. RTCPeerConnection 하나만
    pc = page.evaluate("""async () => {
      var a = new RTCPeerConnection({ iceServers: [] });
      await new Promise(r => setTimeout(r, 60));
      var b2 = new RTCPeerConnection({ iceServers: [] });
      await new Promise(r => setTimeout(r, 200));
      var st = window.rkAudioSolo.state().pcs;
      var out = { first: a.connectionState, second: b2.connectionState, alive: st, wrapped: !!RTCPeerConnection.__rk702 };
      try { a.close(); b2.close(); } catch (e) {}
      return out;
    }""")
    print("   WebRTC:", pc)
    check("G RTCPeerConnection — 새 연결 전에 이전 연결 closed", pc["first"] == "closed", pc)
    check("G RTCPeerConnection — 살아 있는 연결 1개", pc["alive"] <= 1, pc)

    check("pageerror 0건(외부 요청 중단 오류 제외)",
          all(("network error" in e.lower() or "writeEmbed" in e or "Failed to load" in e) for e in errs), errs[:4])
    print("\n전체 pageerror:", errs[:6])
    page.screenshot(path=os.path.join(OUT, "v683b-final.png"))
    ctx.close()
    b.close()

print("\n==== FAIL %d ====" % len(FAIL))
for f in FAIL:
    print("  -", f)
