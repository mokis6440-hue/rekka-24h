#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v796 스모크 — 로컬에서 페이지를 열어 JS 구문 오류 0 · 새 자산 200 · sw.js 파싱 OK 확인"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    ctx = br.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR",
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs, cons = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(5000)
    # sw.js 구문 검사 (문자열을 함수로 파싱)
    swok = pg.evaluate("""async () => {
        const t = await (await fetch('sw.js', {cache:'no-store'})).text();
        try { new Function(t); return {ok:true, len:t.length}; }
        catch (e) { return {ok:false, err:String(e)}; }
    }""")
    print("sw.js:", json.dumps(swok, ensure_ascii=False), flush=True)
    ug = pg.evaluate("""async () => {
        const out = {};
        for (const u of ['assets/rk-wall-v796.css','assets/rk-kara-v796.css','assets/rk-kara-v796.js',
                         'assets/rk-room-v773.js?v=796','assets/rk-incident-v773.js?v=796','assets/rk-guide-v793.js?v=796']) {
          try { const r = await fetch(u, {cache:'no-store'}); out[u] = r.status; } catch (e) { out[u] = 'ERR'; }
        }
        return out;
    }""")
    print("assets:", json.dumps(ug, ensure_ascii=False), flush=True)
    mods = pg.evaluate("""() => ({
        room: !!window.rkRoomState, alertPush: typeof window.rkRoomAlertPush,
        incItems: typeof window.rkIncidentItems, lyr: !!window.rkLyr796,
        chip: !!document.getElementById('rkk-lyr-btn'),
        chips: [...document.querySelectorAll('#cctv-room-bar .rkc-rb-n')].map(b => b.getAttribute('data-n')),
        upd: document.querySelector('script[src*="rk-upd-v711"]') ? document.querySelector('script[src*="rk-upd-v711"]').getAttribute('src') : null
    })""")
    print("modules:", json.dumps(mods, ensure_ascii=False), flush=True)
    print("pageerrors:", json.dumps(errs[:6], ensure_ascii=False), flush=True)
    print("console errors:", json.dumps(cons[:6], ensure_ascii=False), flush=True)
    br.close()
