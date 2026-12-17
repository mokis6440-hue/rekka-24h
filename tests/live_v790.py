#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 실서버 검수 — rekka24h.kr/rekka-24h/ (PC 1440×900 · 폰 393×852)"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v790live"
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())

STATE = r"""() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    return r.width > 4 && r.height > 4 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  return {intro: vis(document.getElementById('rkm')), perm: !!document.getElementById('rk-perm'),
    cctv: vis(document.getElementById('cctv-sheet')), calc: vis(document.getElementById('fold-view')),
    adm: vis(document.getElementById('adm-body')), vs: vis(document.getElementById('rk-vs'))};
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])

    # ── PC 와이드
    ctx = br.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR",
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)
    print("PC-PERM", pg.evaluate("()=>!!document.getElementById('rk-perm')"), flush=True)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3200)
    print("PC-CALC", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width)};};
      return {kids:[b('.rkc789-page[data-p=\"calc\"]'),b('.rkc789-page[data-p=\"opt\"]'),b('.rkc789-page[data-p=\"fee\"]')], cls:(document.querySelector('.rkc789-wrap')||{}).className};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "pc-calc.png"))
    pg.evaluate("()=>{ try{ closeCalculator(); }catch(e){} var f=document.getElementById('fold-view'); if(f) f.hidden=true; }"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ rkCctvOpen({}); }catch(e){} }"); pg.wait_for_timeout(6500)
    pg.screenshot(path=os.path.join(OUT, "pc-cctv.png"))
    pg.evaluate("()=>{ try{ rkCctvClose(); }catch(e){} }"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){}; try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(3000)
    print("PC-ADM", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};};
      return {cols:[...document.querySelectorAll('#rk3adm .rk3adm-col')].map(c=>b('#rk3adm .rk3adm-col[data-g=\"'+c.getAttribute('data-g')+'\"]')),
        listIn:(document.getElementById('adm-list')||{}).parentNode?.className};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "pc-adm.png"))
    print("PC-ERR", errs[:4], flush=True)
    ctx.close()

    # ── 폰
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)
    print("M-PERM", pg.evaluate("()=>!!document.getElementById('rk-perm')"), flush=True)

    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3200)
    b = pg.query_selector('.rkc789-page[data-p="opt"] .rk3-mdf')
    print("M-PIN", bool(b), flush=True)
    if b:
        b.evaluate("el=>el.click()"); pg.wait_for_timeout(1000)
        pg.screenshot(path=os.path.join(OUT, "m-calc-pull.png"))
        cl = pg.query_selector('#rk3-dock-calc .rk3-dk button[data-a="close"]')
        if cl: cl.evaluate("el=>el.click()"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{ try{ rkCalcTab('fee'); }catch(e){} }"); pg.wait_for_timeout(1000)
    print("M-FEE", json.dumps(pg.evaluate("""()=>{const pg=document.querySelector('.rkc789-page[data-p="fee"]');
      const t=pg.querySelector('table'); const h=pg.querySelector('.calc-hint');
      return {first:pg.children[0]?.id||pg.children[0]?.className, tableY: t?Math.round(t.getBoundingClientRect().y):null, hintY: h?Math.round(h.getBoundingClientRect().y):null};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-calc-fee.png"))
    pg.evaluate("()=>{ try{ closeCalculator(); }catch(e){} var f=document.getElementById('fold-view'); if(f) f.hidden=true; }"); pg.wait_for_timeout(600)

    pg.evaluate("()=>{ try{ rkCctvOpen({}); }catch(e){} }"); pg.wait_for_timeout(6000)
    pg.evaluate("()=>{ try{ rkCctvPageSet(2); }catch(e){} }"); pg.wait_for_timeout(800)
    b2 = pg.query_selector('#cctv-pane2 .rk3-mdf')
    if b2:
        b2.evaluate("el=>el.click()"); pg.wait_for_timeout(900)
        pg.evaluate("()=>{ try{ rkCctvPageSet(1); }catch(e){} }"); pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(OUT, "m-cctv-dock.png"))
    pg.evaluate("()=>{ try{ rkCctvClose(); }catch(e){} }"); pg.wait_for_timeout(600)

    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){}; try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(1600)
    print("M-LOCK", json.dumps(pg.evaluate("""()=>{const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4;};
      return {lock:vis(document.getElementById('adm-lock')), body:vis(document.getElementById('adm-body')),
        warn:vis(document.getElementById('rk-adm-warn')), cols:[...document.querySelectorAll('#rk3adm .rk3adm-col')].filter(vis).length};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-adm-lock.png"))
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.evaluate("()=>{ try{ closeAdminSheet(); }catch(e){} }"); pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }"); pg.wait_for_timeout(2500)
    print("M-ADM", json.dumps(pg.evaluate("""()=>{const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4;};
      return {body:vis(document.getElementById('adm-body')), col1:vis(document.querySelector('#rk3adm .rk3adm-col[data-g="1"]')),
        page:(document.getElementById('rk3adm')||{}).getAttribute?document.getElementById('rk3adm').getAttribute('data-page'):null};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-adm-1.png"))
    pg.evaluate("()=>{ try{ rk3admPage('21'); }catch(e){} }"); pg.wait_for_timeout(600)
    pg.screenshot(path=os.path.join(OUT, "m-adm-p21.png"))
    pg.evaluate("()=>{ try{ closeAdminSheet(); }catch(e){} }"); pg.wait_for_timeout(400)

    # 외국인 집중 모드
    pg.evaluate("()=>{ try{ rkTrOpen('vi'); }catch(e){} }"); pg.wait_for_timeout(1800)
    pg.evaluate("()=>{ const a=document.getElementById('tr-mic-ko'); if(a) a.classList.add('on'); }"); pg.wait_for_timeout(900)
    print("M-TR", json.dumps(pg.evaluate("""()=>{const w=document.getElementById('tr-wave'); const bar=document.getElementById('rkq-tr-bar');
      const last=bar?[...bar.querySelectorAll('.rkq-tr-lang')].pop():null; const lr=last?last.getBoundingClientRect():null;
      return {wave:!!w, mode:w?w.className:null, barBg:bar?getComputedStyle(bar).backgroundImage.slice(0,60):null,
        lastChip: lr?{x:Math.round(lr.x),r:Math.round(lr.right),w:Math.round(lr.width)}:null, vw:window.innerWidth};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-tr.png"))

    # 직행 — 유리 폴더 8칸
    pg.evaluate("()=>{ try{ rkTrClose(); }catch(e){}; try{ rkCloseAll(); }catch(e){} }"); pg.wait_for_timeout(1200)
    rows = []
    for k in ['rk3d', 'now', 'naver', 'cctv', 'pub', 'inc', 'yt', 'fee']:
        pg.evaluate("()=>{ try{ rkCloseAll(); }catch(e){}; try{ rkCctvClose(); }catch(e){}; try{ closeCalculator(); }catch(e){}; var f=document.getElementById('fold-view'); if(f)f.hidden=true; }")
        pg.wait_for_timeout(700)
        how = pg.evaluate("""(k)=>{const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).display!=='none';};
          const c=[...document.querySelectorAll('[data-uxk="'+k+'"]')].filter(vis)[0]; if(c){c.click(); return 'cell';}
          return 'run:'+(window.rklaRunApp?!!window.rklaRunApp(k):'no');}""", k)
        pg.wait_for_timeout(1900)
        st = pg.evaluate(STATE)
        rows.append({"k": k, "how": how, "intro": st["intro"], "cctv": st["cctv"], "calc": st["calc"], "vs": st["vs"]})
        print("DIRECT", json.dumps(rows[-1], ensure_ascii=False), flush=True)
    print("FAIL-INTRO", [r["k"] for r in rows if r["intro"]], flush=True)
    print("M-ERR", errs[:6], flush=True)
    br.close()
