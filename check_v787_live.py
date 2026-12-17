#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v787 실서버 검증 — rekka24h.kr (GitHub Pages + Cloudflare)
   · 이원화 단가(국토부 표준 / 라이드 계약) · 레키 견적·청구·정산·ERP · 결재 요약 · 교정 사전 · 표/문서
   · 업체 단가 KV(/api/rates) 왕복 · 외부 ERP(ridewithu.com)에는 아무것도 보내지 않는다.
"""
import json, os, sys, time

OUT = "/workspace/shots/v787"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/?v=787&cb=%d" % int(time.time())
fails = []
errs = []


def check(name, cond, extra=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    br = None
    for i in range(12):
        try:
            br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
            break
        except Exception as e:
            print("  ..launch retry", i + 1, str(e)[:70], flush=True)
            time.sleep(10)
    ctx = br.new_context(viewport={"width": 412, "height": 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                         user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    # 외부 ERP 로 가는 요청은 막는다(검증 중 실수로도 제출되지 않게)
    ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.on("console", lambda m: errs.append("console:" + m.text[:200]) if m.type == "error" else None)
    print("URL", URL, flush=True)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(7000)
    pg.evaluate("""() => { var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d); }""")
    pg.wait_for_timeout(600)

    v = pg.evaluate("""() => ({ rate: typeof window.rkRate, ver: (window.rkRate||{}).ver, src: !!document.querySelector('script[src*="rk-rate-v787"]') })""")
    check("실서버에 v787 모듈이 실린다", v["rate"] == "object" and v["src"], v)

    ride = pg.evaluate("""() => window.rkRate.calc({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}})""")
    check("라이드 계약단가 계산(5구간·견적 542,800·청구 490,000·회원 510,000)",
          ride["est"]["supply"] == 542800 and ride["ride"]["supply"] == 490000 and ride["payout"]["amount"] == 510000,
          (ride["sec"], ride["est"]["supply"], ride["ride"]["supply"], ride["payout"]["amount"]))
    std = pg.evaluate("""() => window.rkRate.calc({company:'std', work:'견인', tons:'5', km:26})""")
    check("국토부 표준요금 계산(3구간 26km 194,600)", std["sec"] == "3" and std["est"]["supply"] == 194600, (std["sec"], std["est"]["supply"]))

    rep = pg.evaluate("""() => window.rkRate.cmd('라이드 박상민 8.5톤 익산IC 출동 19km 견인 26km 적재 4톤 야간 견적 정리해줘')""")
    check("레키가 견적 문장을 실행하고 답한다", "490,000" in rep and "510,000" in rep, rep[:140])
    filled = pg.evaluate("""() => { try { return window.rkInv ? window.rkInv : 'no-rkInv'; } catch(e) { return 'ERR'; } }""")
    print("  rkInv:", type(filled), flush=True)

    pay = pg.evaluate("""() => window.rkRate.pay.summary('박상민')""")
    check("결재 요약(회원별 미결제·선결재)", isinstance(pay, dict) and pay.get("n", 0) >= 1, (pay.get("n"), pay.get("unpaid"), pay.get("unpaidAmt")))
    ptxt = pg.evaluate("""() => window.rkRate.cmd('미결제 건 확인해줘')""")
    check("'미결제 확인'이 합계로 답한다", "미결제" in ptxt and "원" in ptxt, ptxt[:100])

    c = pg.evaluate("""() => { var a = window.rkRate.cmd('백희야 아니고 레키야'); var f = window.rkRate.fix('백희야 견적'); return { a: a, f: f }; }""")
    check("교정 사전이 저장되고 다음 말부터 적용", "레키야" in c["a"] and c["f"].startswith("레키야"), (c["a"][:40], c["f"][:20]))

    # 관리자 [라이드청구] 업체별 단가표
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {}
        try { if (window.rkCloseOtherSheets) rkCloseOtherSheets(''); } catch(e) {}
        try { openAdminSheet(); admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1800)
    pg.evaluate("""() => { try { window.rkRate.pick('ride'); } catch(e) {} }""")
    pg.wait_for_timeout(1000)
    panel = pg.evaluate("""() => { var n = document.getElementById('rk78-panel'); return { has: !!n, base5: (document.getElementById('rk78-b5')||{}).value, off: (document.getElementById('rk78-off')||{}).value }; }""")
    check("4984 관리자 업체별 단가표(5구간 174,500·공제 10%)", panel["has"] and str(panel["base5"]) == "174,500" and str(panel["off"]) == "10", panel)
    # 단가표만 깨끗하게 캡처
    pg.evaluate("""() => {
      var keep = document.getElementById('rk78-panel');
      var all = document.querySelectorAll('body *');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (!keep || el === keep || keep.contains(el)) continue;
        var st = getComputedStyle(el);
        if ((st.position === 'fixed' || st.position === 'sticky') && el.offsetHeight > 200 && !el.contains(keep)) el.style.visibility = 'hidden';
      }
      var admin = document.getElementById('admin-sheet'); if (admin) admin.style.visibility = 'visible';
    }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + "/live-admin-rate-panel.png")

    # 문서·표
    docr = pg.evaluate("""() => { try { return window.rkRate.make('calc', {company:'std', work:'견인', tons:'5', km:26, from:'부산', to:'대전'}); } catch(e) { return 'ERR:' + e.message; } }""")
    got = pg.evaluate("""() => { var km = document.getElementById('c-km'), sec = document.getElementById('c-sec'); return { km: km ? km.value : null, sec: sec ? sec.value : null }; }""")
    check("표준요금계산서 자동 채움", str(got.get("km")) == "26" and str(got.get("sec")) == "3", (docr[:60], got))
    pg.screenshot(path=OUT + "/live-calc-filled.png")

    pg.evaluate("""() => { try { if (window.rkCloseOtherSheets) rkCloseOtherSheets(''); } catch(e) {}
        window.rkRate.table({title:'견 적 서', sub:'라이드(쿠팡) · 박상민 · 5구간 견인', columns:['항목','금액'],
          rows:[['5구간 기본','174,500원'],['견인 16km','96,000원'],['출동 9km','27,000원'],['적재 4톤','120,000원'],['합계','542,800원']],
          note:'계약 10% 공제 후 만 원 단위 반올림', theme:'modern-blue'}); }""")
    pg.wait_for_timeout(600)
    pg.screenshot(path=OUT + "/live-table.png")
    pg.evaluate("() => window.rkRateTblTheme('soft-red')")
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + "/live-table-red.png")
    tbl = pg.evaluate("""() => { var cv = window.rkRate.png({title:'청 구 표', sub:'시험', columns:['항목','금액'], rows:[['합계','490,000원']], theme:'dark'}); return [cv.width, cv.height]; }""")
    check("표 PNG 캔버스(1080폭)", tbl[0] == 1080, tbl)
    pg.evaluate("() => window.rkRateTblClose()")

    erp = pg.evaluate("""() => window.rkRateErp({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}})""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + "/live-erp.png")
    check("ERP 안내(1~3단계·협의금액·사유, 제출 안 함)", "1단계" in erp and "490,000" in erp and "제출" in erp, erp[:120])

    # 업체 단가 KV 왕복
    kv = pg.evaluate("""async () => { try { var r = await fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/rates?key=4984&cb=' + Date.now());
        var j = await r.json(); return { ok: j.ok, n: (j.doc && j.doc.companies || []).length, active: j.doc && j.doc.active, ev: (j.events||[]).length }; } catch(e) { return { err: String(e) }; } }""")
    check("업체 단가 KV(/api/rates)에서 단가표를 읽는다", kv.get("ok") and kv.get("n", 0) >= 2, kv)

    real = [e for e in errs if ("rk-rate-v787" in e or "rkRate" in e or "rk78" in e)]
    print("  pageerrors:", len(errs), "| v787 관련:", len(real), flush=True)
    for e in errs[:8]:
        print("    ·", e[:160], flush=True)
    check("v787 관련 오류 0", len(real) == 0, real[:2])
    br.close()

print("\nFAILS:", fails if fails else "none", flush=True)
sys.exit(1 if fails else 0)
