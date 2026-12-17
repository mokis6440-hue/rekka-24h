#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 관리자 진입 «모든 경로»에서 입력창 열림 → 4984 입력 → 잠금해제까지 실서버 검증
   ① 공개 관제 [관리자] ② 유리 폴더 관리자(rklaRunApp bill) ③ 대문 타일 관리자(rkGateOpen bill)
   ④ openAdminSheet 직접 ⑤ admTab 직접(잠긴 채) ⑥ 잘못된 비밀번호는 거부되는가
"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v790live"; os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())

ST = r"""() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const inp1 = document.getElementById('adm-key-inp');
  const inp2 = document.getElementById('rpa-in');
  const body = document.getElementById('adm-body');
  return {
    admInput: vis(inp1) ? {type: inp1.type, ph: inp1.placeholder} : null,
    lockPw: vis(inp2) ? {type: inp2.type} : null,
    lockBtn: vis(document.getElementById('adm-eye')) && vis(document.getElementById('adm-body')) === false,
    adminBody: vis(body), cols: [...document.querySelectorAll('#rk3adm .rk3adm-col')].filter(vis).length,
    warn: vis(document.getElementById('rk-adm-warn')),
    pinCard: vis(document.getElementById('rk-pin-ask')),
    exposed: /4984\s*(관리자\s*키|비밀번호)|비밀번호\s*[:：]?\s*4984/.test(document.body.innerText || '')
  };
}"""

RESET = r"""() => {
  try { if (window.closeAdminSheet) closeAdminSheet(); } catch (e) {}
  try { if (window.rkPinClose) rkPinClose(); } catch (e) {}
  try { if (window.RK_PUB && RK_PUB.close) RK_PUB.close(); } catch (e) {}
  try { if (window.rkMenuList) rkMenuList(); } catch (e) {}
  try { if (window.rkCloseAll) rkCloseAll(); } catch (e) {}
  try { localStorage.removeItem('rk_admin_key_v1'); } catch (e) {}
  const s = document.getElementById('admin-sheet'); if (s) s.hidden = true;
  const p = document.getElementById('rk-pin-ask'); if (p) p.hidden = true;
  const w = document.getElementById('rk-adm-warn'); if (w) w.classList.remove('on');
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(8000)

    def unlock(sel_input, sel_btn, label):
        # 어느 쪽 창이 떠도(관리자 시트 입력창 / PIN 입력창) 그 입력창에 넣는다
        try:
            pg.wait_for_selector('#adm-key-inp, #rpa-in', state="visible", timeout=10000)
        except Exception:
            pass
        if pg.is_visible('#adm-key-inp'):
            sel_input, sel_btn = '#adm-key-inp', '#adm-lock .adm-key-row button:last-child'
        else:
            sel_input, sel_btn = '#rpa-in', '#rpa-go'
        pg.wait_for_selector(sel_input, state="visible", timeout=8000)
        pg.fill(sel_input, "")
        pg.type(sel_input, "4984")
        pg.evaluate("(s)=>{const b=document.querySelector(s); if(b) b.click();}", sel_btn)
        pg.wait_for_timeout(2200)
        st = pg.evaluate(ST)
        print(label, json.dumps(st, ensure_ascii=False), flush=True)
        return st

    # ① 공개 관제 [관리자]
    pg.evaluate(RESET); pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ window.rkPublicOpen && rkPublicOpen({}); }catch(e){} }"); pg.wait_for_timeout(4500)
    pg.evaluate("()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}")
    pg.wait_for_timeout(400)
    print("PUB-WARN", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    st = unlock('#adm-key-inp', '#adm-lock .adm-key-row button:last-child', "PUB-AFTER")
    pg.screenshot(path=os.path.join(OUT, "adm-unlock-pub.png"))

    # ② 유리 폴더 관리자
    pg.evaluate(RESET); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ window.rklaRunApp && rklaRunApp('bill'); }catch(e){} }"); pg.wait_for_timeout(900)
    print("LAUNCH-PIN", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    st = unlock('#rpa-in', '#rpa-go', "LAUNCH-AFTER")
    pg.screenshot(path=os.path.join(OUT, "adm-unlock-launcher.png"))

    # ③ 대문 타일 관리자 (rkGateOpen)
    pg.evaluate(RESET); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ window.rkGateOpen && rkGateOpen('bill'); }catch(e){} }"); pg.wait_for_timeout(1600)
    print("GATE-LOCK", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    st = unlock('#adm-key-inp', '#adm-lock .adm-key-row button:last-child', "GATE-AFTER")

    # ④ openAdminSheet 직접
    pg.evaluate(RESET); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }"); pg.wait_for_timeout(1600)
    st = unlock('#adm-key-inp', '#adm-lock .adm-key-row button:last-child', "DIRECT-AFTER")

    # ⑤ admTab 직접 (잠긴 상태)
    pg.evaluate(RESET); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ admTab('bill'); }catch(e){} }"); pg.wait_for_timeout(1600)
    print("ADMTAB-LOCK", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    st = unlock('#adm-key-inp', '#adm-lock .adm-key-row button:last-child', "ADMTAB-AFTER")

    # ⑥ 틀린 비밀번호
    pg.evaluate(RESET); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(2600)
    try:
        pg.wait_for_selector('#adm-key-inp', state="visible", timeout=8000)
    except Exception:
        pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
        pg.wait_for_timeout(2600)
    pg.fill('#adm-key-inp', ""); pg.type('#adm-key-inp', "1357")
    pg.evaluate("()=>{const b=document.querySelector('#adm-lock .adm-key-row button:last-child'); if(b) b.click();}")
    pg.wait_for_timeout(2200)
    print("WRONG", json.dumps(pg.evaluate("""()=>{const m=document.getElementById('adm-lock-msg');
      const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4;};
      return {msg:m?m.textContent.trim():null, key:(()=>{try{return localStorage.getItem('rk_admin_key_v1')||'';}catch(e){return 'x';}})(),
        adminBody:vis(document.getElementById('adm-body'))};}"""), ensure_ascii=False), flush=True)
    print("ERR", errs[:5], flush=True)
    br.close()
