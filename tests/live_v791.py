#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791 실서버 검증 — ① 대화방 무대·손님맞이 칩·가족 컷 ② 관리자 화면 점검 ③ 고객 차단·불편 제보
   + 미니 카드(NAVER) · 레키 TV(머리줄↔비율 칩 겹침 0 · 탭 가독성) · 계산기 2-2 · 모니터 유리 동그라미"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
OUT = "/workspace/shots/v791"; os.makedirs(OUT, exist_ok=True)
URL = "https://rekka24h.kr/rekka-24h/?v=791&cb=%d" % int(time.time())

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636}, locale="ko-KR",
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]; learn=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.on("request", lambda r: learn.append(r.post_data[:160]) if "/api/learn/log" in r.url and r.method=="POST" else None)
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9500)

    # ── A. 첫 화면: 네이버 미니 카드 프리뷰 · 탭 가독성 ──────────────────────
    pg.screenshot(path=OUT+"/live-home-naver.png")
    home = pg.evaluate("""()=>{
      const nv=document.querySelector('.rk-nv');
      const c=nv?getComputedStyle(nv):null; const r=nv?nv.getBoundingClientRect():null;
      const tabs=[...document.querySelectorAll('.rkla-sw-btn')].map(b=>{const cs=getComputedStyle(b); return {t:b.textContent.trim(), on:b.classList.contains('on'), color:cs.color};});
      return {nv: nv?{w:Math.round(r.width),h:Math.round(r.height),bg:c.backgroundColor,logo:(nv.querySelector('.rk-nv-logo')||{}).textContent}:null, tabs};
    }""")
    print("HOME:", json.dumps(home, ensure_ascii=False))

    # ── B. 레키 TV: 머리줄↔비율 칩 겹침 0 · 유리 동그라미 · 탭 가독성 ─────────
    pg.evaluate("()=>{ for(const x of document.querySelectorAll('.rkla-sw-btn')){ if(/레키 TV/.test(x.textContent)) x.click(); } }")
    pg.wait_for_timeout(3800)
    pg.screenshot(path=OUT+"/live-tv.png")
    tv = pg.evaluate("""()=>{
      const hd=document.querySelector('#rkla-live .rkla-live-hd'), ctl=document.getElementById('rks13-ctl');
      const R=e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),Math.round(r.width),Math.round(r.height)];};
      const hdR=R(hd), ctlR=ctl?R(ctl):null;
      const ov = ctlR ? Math.max(0, Math.min(hdR[2], ctlR[2]) - Math.max(hdR[0], ctlR[0])) : null;
      const tools=[...document.querySelectorAll('#rkla-live .rkla-live-tool')].map(b=>{const r=b.getBoundingClientRect(); const c=getComputedStyle(b); return {w:Math.round(r.width),h:Math.round(r.height),br:c.borderRadius,bg:c.backgroundColor};});
      const tabs=[...document.querySelectorAll('.rkla-sw-btn')].map(b=>{const cs=getComputedStyle(b); return {t:b.textContent.trim(), on:b.classList.contains('on'), color:cs.color};});
      const chips=[...document.querySelectorAll('#rks13-ctl button')].map(b=>{const c=getComputedStyle(b); return {t:b.textContent.trim(), on:b.getAttribute('aria-pressed'), bg:c.backgroundColor};});
      return {hd:hdR, ctl:ctlR, overlapHdCtl:ov, tools, tabs, chips};
    }""")
    print("TV:", json.dumps(tv, ensure_ascii=False))

    # ── C. 예상 견인요금 계산기 2-2 ──────────────────────────────────────────
    pg.evaluate("()=>{ try{ var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); if(window.openCalculator) openCalculator(0); }catch(e){} }")
    pg.wait_for_timeout(2600)
    pg.evaluate("()=>{ try{ rkCalcTab('fee'); }catch(e){} }")
    pg.wait_for_timeout(1800)
    pg.screenshot(path=OUT+"/live-calc-fee.png")
    calc = pg.evaluate("""()=>{
      const p3=document.querySelector('#fold-view[data-panel="calc"] .rkc789-page[data-p="fee"]');
      if(!p3) return {none:true};
      const fee=document.getElementById('fee'); const fr=fee?fee.getBoundingClientRect():null; const p3r=p3.getBoundingClientRect();
      const t=p3.innerText;
      const dks=p3.querySelectorAll('.rk3-dk').length, mdf=p3.querySelectorAll('.rk3-mdf').length;
      return {p3w:Math.round(p3r.width), feew:fr?Math.round(fr.width):null, hasManual:/화면분할|화면가득/.test(t), doubleBracket:t.indexOf('[[화면가득]]'), dks, mdf, directKids:[...p3.children].map(e=>e.id||String(e.className).slice(0,24))};
    }""")
    print("CALC:", json.dumps(calc, ensure_ascii=False))
    pg.evaluate("()=>{ try{ if(window.closeCalculator) closeCalculator(); else if(window.rkCloseAll) rkCloseAll(); }catch(e){} }")
    pg.wait_for_timeout(800)

    # ── D. 1:1 대화방: 무대·손님맞이 칩 ─────────────────────────────────────
    pg.evaluate("()=>{ var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); try{ if(window.rkVsOpen) rkVsOpen(); }catch(e){} }")
    pg.wait_for_timeout(1600); pg.evaluate("()=>{var d=document.getElementById('rk-perm'); if(d) d.remove();}"); pg.wait_for_timeout(4500)
    pg.screenshot(path=OUT+"/live-room-chips.png")
    room = pg.evaluate("""()=>{
      const g=document.getElementById('rk791-greet'); const rb=document.getElementById('rk791-stage-ribbon');
      const chips=g?[...g.querySelectorAll('.r791g-chip')].map(b=>b.textContent.trim()):[];
      const sky=document.querySelector('#rk-vs .vs-sky'); const sc=sky?getComputedStyle(sky,'::before'):null;
      const scan=window.rkInspector?window.rkInspector.scan():null;
      return {chips, greetHidden:g?g.hidden:null, ribbon:rb?rb.textContent:null, skyAnim: sc?sc.animationName:null, scanOk: scan?scan.ok:null, scanCount: scan?scan.counts.total:null};
    }""")
    print("ROOM:", json.dumps(room, ensure_ascii=False))

    # 가족 나들이 레키 칩 → 패밀리 컷
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('#rk791-greet .r791g-chip')].pop(); if(b) b.click(); }")
    pg.wait_for_timeout(1800)
    pg.screenshot(path=OUT+"/live-room-family.png")
    fam = pg.evaluate("""()=>{const f=document.getElementById('rk791-family'); const im=f?f.querySelector('img'):null; return {on:f?f.classList.contains('on'):false, natural:im?im.naturalWidth:0, vt:(document.getElementById('vt-body')||{}).innerText.slice(-140)};}""")
    print("FAMILY:", json.dumps(fam, ensure_ascii=False))

    # ── E. 미인증 고객: 잠금 거절 + 불편 제보 분리 ────────────────────────────
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    pg.fill("#vt-in", "화면 점검해 봐"); pg.press("#vt-in", "Enter"); pg.wait_for_timeout(1800)
    cust = pg.evaluate("""()=>({card:(document.getElementById('rk791-insp')||{}).classList?.contains('on')||false, ans:(document.getElementById('vs-ans')||{}).innerText.slice(-140)})""")
    print("CUST-INSPECT:", json.dumps(cust, ensure_ascii=False))
    pg.screenshot(path=OUT+"/live-customer-block.png")
    pg.fill("#vt-in", "여기 글자가 잘렸어"); pg.press("#vt-in", "Enter"); pg.wait_for_timeout(1800)
    comp = pg.evaluate("""()=>({complaints: window.rkInspector?window.rkInspector.complaints().slice(-1):[], ans:(document.getElementById('vs-ans')||{}).innerText.slice(-120)})""")
    print("CUST-COMPLAINT:", json.dumps(comp, ensure_ascii=False))
    pg.screenshot(path=OUT+"/live-customer-complaint.png")

    # ── F. 관리자 인증 후 화면 점검 ─────────────────────────────────────────
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.fill("#vt-in", "레키야, 지금 화면 점검해 봐"); pg.press("#vt-in", "Enter"); pg.wait_for_timeout(2000)
    adm = pg.evaluate("""()=>{const c=document.getElementById('rk791-insp'); const rep=window.rkInspector?window.rkInspector.lastReport():null; return {cardOn:c?c.classList.contains('on'):false, txt:(c&&c.innerText||'').slice(0,260), counts:rep?rep.counts:null, queued:rep?rep.queued:null, qLen:window.rkInspector?window.rkInspector.queue().length:0};}""")
    print("ADMIN-CHECK:", json.dumps(adm, ensure_ascii=False))
    pg.screenshot(path=OUT+"/live-admin-check.png")
    # 인위적 이상(OFFSCREEN 점검 검출력) — 화면 안에 깨진 글자 겹침을 넣고 다시 점검
    chk = pg.evaluate("""()=>{
      const box=document.createElement('div'); box.setAttribute('data-rk-ignore','1');
      const inner=document.createElement('div'); inner.id='rk791-testbad'; inner.style.cssText='position:fixed;left:20px;top:400px;z-index:99999';
      inner.innerHTML='<span style="display:block;width:120px;height:20px;overflow:hidden;">이 글자는 아주 길어서 넘쳐서 잘릴 것입니다</span><span style="position:absolute;left:0;top:0;width:120px;">겹치는 글자 테스트</span>';
      box.appendChild(inner); document.body.appendChild(box);
      const r=window.rkInspector.runReport({source:'admin-cmd', paintAns:false});
      box.remove(); return r.counts;
    }""")
    print("ADMIN-CHECK-BROKEN:", json.dumps(chk, ensure_ascii=False))
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT+"/live-admin-check-broken.png")
    print("LEARN-POSTS:", len(learn), [x[:90] for x in learn[-4:]])
    print("ERRS:", errs[:6])
    br.close()
