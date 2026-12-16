#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v666 대화 로그 클라이언트 검증 — python3 verify_v666.py · 로컬 서버 + Playwright(모의 Worker)
   · 규칙 답변 / AI 답변(서버가 기록 → 앱은 안 보냄) / AI 실패 폴백 /
     직접 명령(rkCmdRun) / 실시간 음성 모사(addBub user·ai)
   · pageerror 0건
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
API = "https://rekka-ai-proxy.mokis6440.workers.dev"

state = {"ai_mode": "ok", "chatlog": [], "ai_req": [], "other_worker": []}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def handler(route):
    req = route.request
    url = req.url
    try:
        if "127.0.0.1" in url:
            return route.continue_()
        if url.startswith(API + "/api/chat-log"):
            body = req.post_data or ""
            try:
                state["chatlog"].append(json.loads(body))
            except Exception:
                state["chatlog"].append({"raw": body[:300]})
            return route.fulfill(status=200, content_type="application/json",
                                 headers={"access-control-allow-origin": "*"},
                                 body='{"ok":true,"stored":1,"seq":1}')
        if url.startswith(API + "/api/learn/log"):
            return route.fulfill(status=200, content_type="application/json",
                                 headers={"access-control-allow-origin": "*"}, body='{"ok":true}')
        if url.startswith(API) and req.method == "POST" and (url == API or url == API + "/"):
            try:
                state["ai_req"].append(json.loads(req.post_data or "{}"))
            except Exception:
                state["ai_req"].append({"raw": (req.post_data or "")[:300]})
            if state["ai_mode"] == "ok":
                payload = {"fallback": False, "reply": "모의 AI 답변: 오늘도 좋은 하루 보내세요!",
                           "intent": "chat", "command": "", "params": {}, "images": [], "followups": []}
            elif state["ai_mode"] == "fallback":
                payload = {"fallback": True, "reason": "quota_exhausted"}
            else:
                payload = {"fallback": False, "reply": "계산해 드릴게요", "intent": "quote",
                           "command": "5톤 10km 견적", "params": {}, "images": [], "followups": []}
            return route.fulfill(status=200, content_type="application/json",
                                 headers={"access-control-allow-origin": "*"},
                                 body=json.dumps(payload, ensure_ascii=False))
        return route.abort()
    except Exception:
        try:
            return route.abort()
        except Exception:
            pass


def main():
    url = serve()
    res = {"fails": [], "pageerror": [], "console_error": [], "steps": {}}
    with sync_playwright() as p:
        b = None
        for i in range(8):
            try:
                b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage",
                    "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
                    "--autoplay-policy=no-user-gesture-required"])
                break
            except Exception:
                time.sleep(3)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8637})
        pg = ctx.new_page()
        pg.route("**/*", handler)
        pg.on("console", lambda m: res["console_error"].append(m.text[:200])
              if m.type == "error" and "ERR_FAILED" not in m.text and "net::" not in m.text else None)
        pg.on("pageerror", lambda e: res["pageerror"].append(str(e)[:300]))
        pg.goto(url, wait_until="domcontentloaded", timeout=60000)

        names = ["respond", "rkAiAsk", "rkAiShow", "rkAiRuleFallback", "rkAiRun", "rkCmdRun", "addBub", "setBubText"]
        hooked = {}
        for _ in range(80):
            pg.wait_for_timeout(500)
            try:
                hooked = pg.evaluate("(ns)=>{var o={};ns.forEach(function(n){o[n]=!!(window[n]&&window[n].__rkc666===1)});return o;}", names)
            except Exception:
                hooked = {}
            if all(hooked.values()):
                break
        res["steps"]["hooked"] = hooked
        if not all(hooked.values()):
            res["fails"].append("훅 미설치: " + ",".join(k for k, v in hooked.items() if not v))
        pg.wait_for_timeout(1200)

        hstate = pg.evaluate("()=>window.rkChatLogState? window.rkChatLogState():null")
        res["steps"]["sid_before"] = hstate and hstate.get("sid")
        if not (hstate and hstate.get("sid")):
            res["fails"].append("세션ID 없음")

        # 1) 규칙 답변
        n0 = len(state["chatlog"])
        pg.evaluate("()=>{ try{ window.handleUser('1톤 10km 견인 요금 얼마예요', false); }catch(e){} }")
        pg.wait_for_timeout(3500)
        s1 = state["chatlog"][n0:]
        res["steps"]["rule"] = s1
        if not any(("견인 요금" in (e.get("user") or "")) and (e.get("reply") or "") for e in s1):
            res["fails"].append("규칙 답변 로그 없음: %r" % (s1,))
        if any(e.get("via") != "rule" for e in s1):
            res["fails"].append("규칙 답변 via 값 이상: %r" % ([e.get("via") for e in s1],))

        # 2) AI 성공 답변 → /api/ai body 에 sid 포함, 앱은 /api/chat-log 안 보냄
        state["ai_mode"] = "ok"
        n1, a0 = len(state["chatlog"]), len(state["ai_req"])
        pg.evaluate("()=>{ try{ window.rkAiDownUntil=0; window.handleUser('어제 꿈에서 용이 나왔는데 좋은 꿈인지 궁금해', false); }catch(e){} }")
        pg.wait_for_timeout(4200)
        ai_reqs = state["ai_req"][a0:]
        s2 = state["chatlog"][n1:]
        res["steps"]["ai_req"] = ai_reqs[:1]
        res["steps"]["ai_turn_chatlog"] = s2
        if not ai_reqs:
            res["fails"].append("AI 요청이 안 나감")
        else:
            sid = res["steps"].get("sid_before")
            if ai_reqs[0].get("sid") != sid:
                res["fails"].append("AI 요청에 sid 없음/불일치: %r vs %r" % (ai_reqs[0].get("sid"), sid))
        if any("용이 나왔" in (e.get("user") or "") for e in s2):
            res["fails"].append("AI 성공 답변인데 앱이 /api/chat-log 로도 보냄(중복): %r" % (s2,))

        # 3) AI 실패(폴백) → 앱 규칙 답변이 /api/chat-log 로
        state["ai_mode"] = "fallback"
        n2, a1 = len(state["chatlog"]), len(state["ai_req"])
        pg.evaluate("()=>{ try{ window.rkAiDownUntil=0; window.handleUser('어제 꿈에서 고양이가 나왔는데 무슨 꿈인지 궁금해', false); }catch(e){} }")
        pg.wait_for_timeout(4500)
        s3 = state["chatlog"][n2:]
        res["steps"]["fallback"] = s3
        res["steps"]["fallback_ai_req_count"] = len(state["ai_req"]) - a1
        if not any("고양이" in (e.get("user") or "") and (e.get("reply") or "") for e in s3):
            res["fails"].append("AI 폴백 차례가 앱 로그로 안 감: %r" % (s3,))
        if any(e.get("via") != "rule" for e in s3):
            res["fails"].append("폴백 via 이상: %r" % ([e.get("via") for e in s3],))

        # 4) 직접 명령(rkCmdRun)
        n3 = len(state["chatlog"])
        pg.evaluate("()=>{ try{ window.handleUser('광고현황', false); }catch(e){} }")
        pg.wait_for_timeout(3200)
        s4 = state["chatlog"][n3:]
        res["steps"]["cmd"] = s4
        if not any("광고현황" in (e.get("user") or "") and (e.get("action") or "") for e in s4):
            res["fails"].append("직접 명령 로그 없음/action 없음: %r" % (s4,))

        # 5) 실시간 음성 모사
        n4 = len(state["chatlog"])
        pg.evaluate("()=>{ try{ window.addBub('user','음성으로 여쭤봅니다 차가 갑자기 섰어요'); window.addBub('ai','안전한 곳으로 대피하시고 비상등을 켜 주세요.'); }catch(e){} }")
        pg.wait_for_timeout(2800)
        s5 = state["chatlog"][n4:]
        res["steps"]["voice"] = s5
        if not any("음성으로" in (e.get("user") or "") and e.get("via") == "voice" for e in s5):
            res["fails"].append("실시간 음성 로그 없음: %r" % (s5,))

        res["steps"]["sid_after"] = pg.evaluate("()=>window.rkChatLogState? window.rkChatLogState().sid:''")
        pg.screenshot(path="/tmp/v666_chatlog_local.png")
        ctx.close()
        b.close()

    res["pageerror_count"] = len(res["pageerror"])
    if res["pageerror"]:
        res["fails"].append("pageerror %d건" % len(res["pageerror"]))
    out = "/tmp/verify_v666_result.json"
    json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({k: res[k] for k in ("fails", "pageerror_count", "pageerror", "console_error")}, ensure_ascii=False))
    for k in ("rule", "ai_req", "ai_turn_chatlog", "fallback", "cmd", "voice"):
        v = res["steps"].get(k)
        print("=", k, json.dumps(v, ensure_ascii=False)[:500])
    sys.exit(1 if res["fails"] else 0)


if __name__ == "__main__":
    main()
