#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791c 실서버 검증 — rekka24h.kr
   레키에게 권청우 82가0293 동일 조건(5구간·출동 31km·하체 액슬·단도리 2건·크레인 804,800·야간+12톤이상 60%)을
   말해 견적·메세지청구·결재(회원 정산) 계산을 시키고, 결과와 견적서·메신저청구 그림을 확인한다.
   · 외부 라이드 ERP(dev.ridewithu.com)에는 아무것도 보내지 않는다(요청 차단).
   · 서버 KV 에도 쓰지 않는다(POST 차단)."""
import os, time, json, base64
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright

OUT = "/workspace/shots/v791c"
os.makedirs(OUT, exist_ok=True)
URL = "https://rekka24h.kr/rekka-24h/?v=791c&cb=%d" % int(time.time())
fails, errs = [], []


def check(name, cond, extra=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                         locale="ko-KR",
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
    ctx.route("**/rekka-fleet.mokis6440.workers.dev/**", lambda r: r.abort())

    def ai_route(route):
        if route.request.method == "POST":
            route.abort()
        else:
            route.continue_()
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", ai_route)

    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    print("URL", URL, flush=True)
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    # 관리자(총괄 4984) 세션으로 본다 — 로컬 저장소에만 넣는다
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {} }""")
    pg.reload(wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9500)
    pg.evaluate("""() => { var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d); }""")
    pg.wait_for_timeout(500)

    v = pg.evaluate("""() => ({ rate: typeof window.rkRate, ver: (window.rkRate||{}).ver, calcEntry: typeof window.rkRateCalcEntry, sw: (navigator.serviceWorker && navigator.serviceWorker.controller) ? 1 : 0 })""")
    check("실서버에 v791c 견적 엔진이 실린다", v["rate"] == "object" and v["ver"] == "v791c" and v["calcEntry"] == "function", v)

    sync = pg.evaluate("""async () => { try { var r = await fetch('https://rekka24h.kr/rekka-24h/assets/eden-rekki-sync.json?cb=' + Date.now(), {cache:'no-store'}); var j = await r.json(); return { v: j.version, keys: (j.rules||[]).map(function(x){return x.k;}).filter(function(k){return /quote_|ride_erp/.test(k);}) }; } catch(e) { return {err:String(e)}; } }""")
    check("eden-rekki-sync.json v791c 에 실전 견적 규칙 5개(순서·단가·12톤·검산·ERP승인)",
          sync.get("v") == "v791c" and len(sync.get("keys", [])) == 5, sync)

    # ── 레키에게 82가0293 동일 조건 견적을 시킨다 ──
    q = "라이드 권청우 82가0293 5톤 5구간 출동 31km 견인 10km 하체 액슬·단도리 2건 크레인 804,800 야간 12톤이상 견적 정리해줘"
    rep = pg.evaluate("(q) => window.rkRate.cmd(q)", q)
    print("  reply:", rep[:520], flush=True)
    plan = pg.evaluate("""() => { var L = window.rkRate.last(); if (!L) return null; var pl = L.plan; return { p: L.p, sec: pl.sec, est: pl.est, ride: pl.ride.supply, payout: pl.payout.amount, payoutLines: pl.payout.lines, net: pl.sales.net, tax: pl.sales.tax, pct: pl.pct, warn: pl.warn }; }""")
    pl = plan
    print("  parsed:", json.dumps({k: plan["p"].get(k) for k in ("company", "member", "tons", "sec", "km", "empty", "undercar", "undercarName", "crane", "craneUnit")}, ensure_ascii=False), json.dumps(plan["p"].get("f"), ensure_ascii=False), flush=True)
    check("공급가 2,000,480", pl["est"]["supply"] == 2000480, pl["est"]["supply"])
    check("부가세 200,048 · 합계 2,200,528", pl["est"]["vat"] == 200048 and pl["est"]["total"] == 2200528, (pl["est"]["vat"], pl["est"]["total"]))
    check("라이드 청구(메세지청구 금액) 1,800,000", pl["ride"] == 1800000, pl["ride"])
    check("회원 결재(정산) 940,000", pl["payout"] == 940000, (pl["payout"], pl["payoutLines"]))
    check("매출 770,000", pl["net"] == 770000 and pl["tax"] == 90000, (pl["net"], pl["tax"]))
    ks = [l["k"] for l in pl["est"]["lines"]]
    vs = [l["v"] for l in pl["est"]["lines"]]
    print("  lines:", json.dumps(pl["est"]["lines"], ensure_ascii=False), flush=True)
    check("품목 순서 1출동거리 → 2기본견인 → 3하체작업 → 4구난장비,크레인 → 5할증",
          ks == ["출동거리", "기본견인", "하체작업", "구난장비,크레인", "할증"], ks)
    check("줄 금액 63,000 / 174,500 / 208,000 / 804,800 / 750,180",
          vs == [63000, 174500, 208000, 804800, 750180], vs)
    check("3번 하체작업 규격 '액슬·단도리' 수량 2 단가 104,000",
          pl["est"]["lines"][2].get("s") == "액슬·단도리" and pl["est"]["lines"][2].get("q") == 2 and pl["est"]["lines"][2].get("u") == 104000, pl["est"]["lines"][2])
    check("할증 60% (야간 30% + 12톤이상 30%)",
          pl["est"]["lines"][4].get("s") == "60%" and "12톤이상" in (pl["est"]["lines"][4].get("note") or ""), pl["est"]["lines"][4])

    # 레키 답변이 화면 대화 말풍선에 남았는지
    pg.screenshot(path=OUT + "/live-1-rekki-reply.png")

    # ── 레키 견적서 표 (레키 make) ──
    pg.evaluate("""() => { var L = window.rkRate.last(); window.rkRate.make('estimate', L.p); }""")
    pg.wait_for_timeout(900)
    pg.screenshot(path=OUT + "/live-2-estimate-table.png")
    tbl = pg.evaluate("""() => { var t = document.getElementById('rk78-table'); return t ? t.innerText : ''; }""")
    print("  table:\n" + tbl, flush=True)
    check("레키 견적서 표: 3번 하체작업 → 4번 구난장비,크레인 순서",
          "하체작업" in tbl and "구난장비,크레인" in tbl and tbl.find("하체작업") < tbl.find("구난장비,크레인"), tbl[:160])
    pg.evaluate("() => window.rkRateTblClose()")

    # ── 4984 관리자 [라이드청구] 작성 화면에 채워진 값 ──
    pg.evaluate("""() => { try { if (window.rkCloseOtherSheets) rkCloseOtherSheets(''); } catch(e) {}
        try { if (window.rkCloseWindowsNow) rkCloseWindowsNow(); } catch(e) {}
        var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d);
        try { openAdminSheet(); admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(2500)
    pg.evaluate("""() => { try { admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1500)
    adm = pg.evaluate("""() => { function v(id){ var e=document.getElementById(id); return e? e.value : null; }
        return { plate: v('adi-plate'), sec: v('adi-sec'), empty: v('adi-empty'), km: v('adi-km'),
                 undercar: v('adi-undercar'), uname: v('adi-undercar-name'), crane: v('adi-crane'), unit: v('adi-crane-unit'),
                 res: (document.getElementById('adi-res')||{}).innerText || '' }; }""")
    print("  admin:", json.dumps({k: adm[k] for k in ("plate", "sec", "empty", "km", "undercar", "uname", "crane", "unit")}, ensure_ascii=False), flush=True)
    print("  adi-res:", adm["res"].replace("\n", " | ")[:420], flush=True)
    check("4984 작성 화면에 레키가 채운 값(82가0293·5구간·출동31·하체2 액슬·단도리·크레인1 804,800)",
          adm["plate"] == "82가0293" and str(adm["sec"]) == "5" and str(adm["empty"]) == "31"
          and str(adm["undercar"]) == "2" and adm["uname"] == "액슬·단도리" and str(adm["crane"]) == "1" and str(adm["unit"]) == "804800", adm)
    check("4984 자동 정산 카드: 회원 지급 940,000 · 견적서 공급가 2,000,480/합계 2,200,528 · 청구 1,800,000 · 회사 몫 770,000",
          "940,000" in adm["res"] and "2,000,480" in adm["res"] and "2,200,528" in adm["res"] and "1,800,000" in adm["res"] and "770,000" in adm["res"], adm["res"][:300])
    pg.screenshot(path=OUT + "/live-3-admin-filled.png")
    pg.evaluate("""() => { var r = document.getElementById('adi-res'); if (r && r.scrollIntoView) r.scrollIntoView({block:'center'}); }""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + "/live-3b-admin-settlement.png")

    # ── 작성된 건으로 4984 견적서·메세지청구 이미지 (저장은 이 브라우저 안에서만 — 서버 차단) ──
    pg.evaluate("""() => { try { window.adiSave(); } catch(e) {} }""")
    pg.wait_for_timeout(900)
    ids = pg.evaluate("""() => window.rkInv.all().filter(function(e){ return e.plate === '82가0293' && !/^D25-/.test(e.id); }).map(function(e){ return e.id; })""")
    print("  saved local ids:", ids, flush=True)
    if ids:
        eid = ids[-1]
        est = pg.evaluate("(id) => window.adiDocUrl(id, 'est')", eid)
        msg = pg.evaluate("(id) => window.adiDocUrl(id, 'msg')", eid)
        for name, url in (("live-4-admin-estimate.png", est), ("live-5-admin-msg.png", msg)):
            if url and url.startswith("data:image/png;base64,"):
                open(os.path.join(OUT, name), "wb").write(base64.b64decode(url.split(",", 1)[1]))
                print("  saved", name, flush=True)
            else:
                print("  no image", name, str(url)[:80], flush=True)
        check("4984 견적서 PNG가 만들어지고, 메세지청구 PNG도 만들어진다",
              bool(est and est.startswith("data:image/png")) and bool(msg and msg.startswith("data:image/png")),
              (len(est or ""), len(msg or "")))

    # 결재(회원 정산) — 레키 명령으로 요약 확인(읽기만)
    pay = pg.evaluate("""() => window.rkRate.pay.summary('권청우')""")
    print("  pay summary 권청우:", json.dumps(pay, ensure_ascii=False)[:200], flush=True)
    check("결재 요약(권청우) 조회가 된다", isinstance(pay, dict) and "n" in pay, pay.get("n") if isinstance(pay, dict) else pay)

    print("  pageerrors:", len(errs), flush=True)
    for e in errs[:5]:
        print("    ·", e[:160], flush=True)
    br.close()

print("\nFAILS:", fails if fails else "none", flush=True)
raise SystemExit(1 if fails else 0)
