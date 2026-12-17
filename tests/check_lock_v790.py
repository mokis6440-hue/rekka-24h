#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 관리자 진입 «모든 경로» 잠금 검증 (사장님 재확인 2026-12-18 「비번 잠금 해야 한다며」)
   공개 관제 [관리자] · 대문/바둑판 관리자 · 전체메뉴 관리자 · openAdminSheet 직접(상태 복원)
   → 인증 전에는 ① 레키 경고 ② 잠금 입력창 ③ 3단 관리자 화면·데이터 절대 안 열림"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
OUT = "/workspace/shots/v790"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))

ST = r"""() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const body = document.getElementById('adm-body');
  const lock = document.getElementById('adm-lock');
  const wrap = document.getElementById('rk3adm');
  const warn = document.getElementById('rk-adm-warn');
  const pin = document.getElementById('rk-pin-ask') || document.querySelector('[id*="pin"]');
  const cols = [...document.querySelectorAll('#rk3adm .rk3adm-col')].filter(vis).length;
  const list = document.getElementById('adm-list');
  const lr = list ? list.getBoundingClientRect() : null;
  return {
    key: (() => { try { return localStorage.getItem('rk_admin_key_v1') || ''; } catch (e) { return 'x'; } })(),
    sheet: (() => { const s = document.getElementById('admin-sheet'); return s ? !s.hidden : null; })(),
    bodyVisible: vis(body), lockVisible: vis(lock), cols3Visible: cols,
    listVisible: !!lr && lr.width > 4 && lr.height > 4,
    warn: vis(warn), warnText: warn ? warn.innerText.replace(/\n/g, ' | ').slice(0, 60) : '',
    pinAsk: vis(pin),
    adminTabVisible: [...document.querySelectorAll('#rk3adm .cr-tab')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 4 && r.height > 4; }).length,
    anySecretText: /4984\s*(관리자\s*키|비밀번호)/.test(document.body.innerText || '')
  };
}"""

RESET = r"""() => {
  try { if (window.closeAdminSheet) closeAdminSheet(); } catch (e) {}
  try { if (window.RK_PUB && RK_PUB.close) RK_PUB.close(); } catch (e) {}
  try { if (window.rkCloseAll) rkCloseAll(); } catch (e) {}
  const w = document.getElementById('rk-adm-warn'); if (w) w.classList.remove('on');
  const s = document.getElementById('admin-sheet'); if (s) s.hidden = true;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(7000)
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d) d.remove();}"); pg.wait_for_timeout(200)

    out = {}

    # ① 공개 관제 「관리자」
    pg.evaluate(RESET); pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ window.rkPublicOpen && rkPublicOpen({}); }catch(e){} }")
    pg.wait_for_timeout(5000)
    pg.evaluate("()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}")
    pg.wait_for_timeout(500)
    out['pub-immediate'] = pg.evaluate(ST)
    pg.wait_for_timeout(1800)
    out['pub-after'] = pg.evaluate(ST)
    pg.screenshot(path=os.path.join(OUT, "lock-pub.png"))

    # ② 대문·바둑판 관리자 (rklaRunApp 'bill', lock:1)
    pg.evaluate(RESET); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ window.rklaRunApp && rklaRunApp('bill'); }catch(e){} }")
    pg.wait_for_timeout(900)
    out['launcher-bill'] = pg.evaluate(ST)
    pg.screenshot(path=os.path.join(OUT, "lock-launcher.png"))

    # ③ 전체메뉴 관리자 (rkGateOpen('bill'))
    pg.evaluate(RESET); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ window.rkGateOpen && rkGateOpen('bill'); }catch(e){} }")
    pg.wait_for_timeout(700)
    out['gate-bill'] = pg.evaluate(ST)
    pg.wait_for_timeout(1500)
    out['gate-bill-later'] = pg.evaluate(ST)

    # ④ openAdminSheet 직접 (앱 상태 복원·URL 진입과 같은 통로)
    pg.evaluate(RESET); pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(400)
    out['direct'] = pg.evaluate(ST)
    pg.wait_for_timeout(1500)
    out['direct-later'] = pg.evaluate(ST)
    pg.screenshot(path=os.path.join(OUT, "lock-direct.png"))

    # ⑤ 인증 후에는 열린다 (키 4984)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.evaluate(RESET); pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(2500)
    out['unlocked'] = pg.evaluate(ST)
    pg.screenshot(path=os.path.join(OUT, "lock-unlocked.png"))

    print(json.dumps(out, ensure_ascii=False, indent=1), flush=True)
    print("ERR", errs[:6], flush=True)
    br.close()
