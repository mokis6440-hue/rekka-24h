#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791c 로컬 검증 — 실전 견적서 3장(하체작업→구난장비 순서·단가·12톤이상·82가0293 검산) + 기존 v787 회귀"""
import json, os, sys, threading, functools, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/wt-v791"
OUT = "/workspace/shots/v791c"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


srv, PORT = serve()
URL = "http://127.0.0.1:%d/index.html?v=791c&cb=%d" % (PORT, os.getpid())
fails, errs = [], []


def check(name, cond, extra=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 412, "height": 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                         user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort())
    ctx.route("**/rekka-fleet.mokis6440.workers.dev/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.on("console", lambda m: errs.append("console:" + m.text[:200]) if m.type == "error" else None)
    print("URL", URL, flush=True)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(3000)
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {} }""")
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_timeout(5000)
    pg.evaluate("""() => { var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d); }""")
    pg.wait_for_timeout(500)

    v = pg.evaluate("""() => ({ rate: typeof window.rkRate, ver: (window.rkRate||{}).ver, calcEntry: typeof window.rkRateCalcEntry })""")
    check("rkRate 모듈 로드 · 판본 v791c", v["rate"] == "object" and v["ver"] == "v791c" and v["calcEntry"] == "function", v)

    # ── 기존 v787 회귀 ──
    old = pg.evaluate("""() => window.rkRate.calc({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}})""")
    check("회귀 v787 8.5톤 26km 출동19 적재4 야간 = 공급가 542,750(원 단위 그대로) / 490,000 / 510,000",
          old["est"]["supply"] == 542750 and old["ride"]["supply"] == 490000 and old["payout"]["amount"] == 510000,
          (old["est"]["supply"], old["ride"]["supply"], old["payout"]["amount"]))
    std = pg.evaluate("""() => window.rkRate.calc({company:'std', work:'견인', tons:'5', km:26})""")
    check("회귀 국토부 표준 5톤 26km = 3구간 194,600", std["sec"] == "3" and std["est"]["supply"] == 194600, (std["sec"], std["est"]["supply"]))

    # ── v791c 82가0293 검산 (레키 문장 그대로) ──
    q = "라이드 권청우 82가0293 5톤 5구간 출동 31km 견인 10km 하체 액슬·단도리 2건 크레인 804,800 야간 12톤이상 견적 정리해줘"
    rep = pg.evaluate("(q) => window.rkRate.cmd(q)", q)
    print("  reply:", rep[:500], flush=True)
    plan = pg.evaluate("""() => { var L = window.rkRate.last(); return L ? { p: L.p, plan: { sec: L.plan.sec, est: L.plan.est, ride: L.plan.ride, payout: L.plan.payout, sales: L.plan.sales, pct: L.plan.pct, undercar: L.plan.undercar, crane: L.plan.crane, over12: L.plan.over12, warn: L.plan.warn } } : null; }""")
    p = plan["p"]; pl = plan["plan"]
    print("  parsed:", json.dumps({k: p.get(k) for k in ("company", "member", "plate", "tons", "sec", "km", "empty", "undercar", "undercarName", "crane", "craneUnit", "work")}, ensure_ascii=False), json.dumps(p.get("f"), ensure_ascii=False), flush=True)
    check("레키 문장 파싱: 5구간·출동31km·견인10km·하체2건(액슬·단도리)·크레인1대 804,800·야간·12톤이상",
          p.get("company") == "ride" and p.get("member") == "권청우" and str(p.get("tons")) == "5" and str(p.get("sec")) == "5"
          and p.get("empty") == 31 and p.get("km") == 10 and p.get("undercar") == 2
          and p.get("undercarName") == "액슬·단도리" and p.get("crane") == 1 and p.get("craneUnit") == 804800
          and p.get("f", {}).get("night") is True and p.get("f", {}).get("over12") is True, p)
    check("공급가 2,000,480", pl["est"]["supply"] == 2000480, pl["est"]["supply"])
    check("부가세 200,048 · 합계 2,200,528", pl["est"]["vat"] == 200048 and pl["est"]["total"] == 2200528, (pl["est"]["vat"], pl["est"]["total"]))
    check("라이드 청구 1,800,000", pl["ride"]["supply"] == 1800000, pl["ride"]["supply"])
    check("회원 결재(정산) 940,000", pl["payout"]["amount"] == 940000, (pl["payout"]["amount"], pl["payout"].get("lines")))
    check("매출 770,000", pl["sales"]["net"] == 770000, pl["sales"]["net"])
    ks = [l["k"] for l in pl["est"]["lines"]]
    vs = [l["v"] for l in pl["est"]["lines"]]
    print("  lines:", json.dumps(pl["est"]["lines"], ensure_ascii=False), flush=True)
    check("품목 순서: 출동거리 → 기본견인 → 하체작업(3번) → 구난장비,크레인(4번) → 할증",
          ks == ["출동거리", "기본견인", "하체작업", "구난장비,크레인", "할증"], ks)
    check("줄 금액 63,000 / 174,500 / 208,000 / 804,800 / 750,180",
          vs == [63000, 174500, 208000, 804800, 750180], vs)
    check("하체작업 규격 '액슬·단도리' 수량 2 단가 104,000",
          pl["est"]["lines"][2].get("s") == "액슬·단도리" and pl["est"]["lines"][2].get("q") == 2 and pl["est"]["lines"][2].get("u") == 104000, pl["est"]["lines"][2])
    check("할증 규격 60% · 내역 '야간 30% + 12톤이상 30%'",
          pl["est"]["lines"][4].get("s") == "60%" and "12톤이상" in (pl["est"]["lines"][4].get("note") or ""), pl["est"]["lines"][4])
    check("레키 답변에 2,000,480 · 1,800,000 · 940,000 · 순서 포함",
          "2,000,480" in rep and "1,800,000" in rep and "940,000" in rep and "하체작업" in rep and "구난장비,크레인" in rep, rep[:200])

    # 12톤이상 단독: 5톤 차량 + 12톤이상 → 5구간 + 30%
    t12 = pg.evaluate("""() => window.rkRate.calc({company:'ride', work:'견인', tons:5, km:10, empty:10, f:{over12:true}})""")
    check("5톤이라도 12톤이상 → 5구간 기본견인 174,500 + 12톤이상 할증 30% (226,850)",
          t12["sec"] == "5" and t12["est"]["supply"] == 226850 and t12["pct"] == 30, (t12["sec"], t12["est"]["supply"], t12["pct"]))

    # 3장 견적서의 추가 품목 단가
    items = pg.evaluate("""() => { var pl = window.rkRate.calc({company:'ride', work:'견인', tons:'5', sec:'5', km:10, empty:10,
        undercar:1, undercarName:'샤우드탈착,단도리', assist:1, load:10, unload:1, unloadPlace:'캠프',
        winch:1, towingbar:1, rearAssist:1, debris:2, rearRisk:false});
        return pl.est.lines.map(function(x){return [x.k, x.s, x.q, x.u, x.v];}); }""")
    print("  full items:", json.dumps(items, ensure_ascii=False), flush=True)
    got = {r[0]: r[4] for r in items}
    check("실전 품목 단가: 하체 104,000·작업보조 150,000·적재물 10T 300,000·캠프하차 50,000·윈치 321,900·특수장비 400,000·후방캄보이 288,500·잔해물 2건 748,800",
          got.get("하체작업") == 104000 and got.get("작업보조") == 150000 and got.get("적재물") == 300000
          and got.get("캠프 적재물하차") == 50000 and got.get("구난장비,윈치") == 321900
          and got.get("특수장비(TOWINGBAR)") == 400000 and got.get("후방캄보이,잔해물운송") == 288500
          and got.get("사고차량잔해물") == 748800, got)
    check("추가 품목도 순서: 기본견인 → 하체작업 → 적재물 → 캠프하차 → 윈치 → 작업보조 → 특수장비 → 후방캄보이 → 잔해물",
          [r[0] for r in items] == ["기본견인", "하체작업", "적재물", "캠프 적재물하차", "구난장비,윈치", "작업보조", "특수장비(TOWINGBAR)", "후방캄보이,잔해물운송", "사고차량잔해물"], [r[0] for r in items])

    # ── 견적서 표 (레키 make) ──
    mk = pg.evaluate("""() => { var L = window.rkRate.last(); return window.rkRate.make('estimate', L.p); }""")
    pg.wait_for_timeout(700)
    pg.screenshot(path=OUT + "/local-est-table.png", full_page=False)
    tbl = pg.evaluate("""() => { var t = document.getElementById('rk78-table'); return t ? t.innerText : ''; }""")
    print("  table:\n" + tbl, flush=True)
    check("견적서 표에 3번 하체작업 → 4번 구난장비,크레인 순서",
          "하체작업" in tbl and "구난장비,크레인" in tbl and tbl.find("하체작업") < tbl.find("구난장비,크레인"), tbl[:200])
    pg.evaluate("() => window.rkRateTblClose()")

    # ── 4984 관리자 작성 화면 자동 채움·자동 정산 ──
    pg.evaluate("""() => { try { if (window.rkCloseOtherSheets) rkCloseOtherSheets(''); } catch(e) {}
        try { if (window.rkCloseWindowsNow) rkCloseWindowsNow(); } catch(e) {}
        var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d);
        try { openAdminSheet(); admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1600)
    pg.wait_for_timeout(1500)
    pg.evaluate("""() => { try { admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1200)
    adm = pg.evaluate("""() => {
        function v(id){ var e=document.getElementById(id); return e? e.value : null; }
        return { plate: v('adi-plate'), sec: v('adi-sec'), empty: v('adi-empty'), km: v('adi-km'),
                 undercar: v('adi-undercar'), uname: v('adi-undercar-name'), crane: v('adi-crane'), unit: v('adi-crane-unit'),
                 res: (document.getElementById('adi-res')||{}).innerText || '' };
    }""")
    print("  admin:", json.dumps({k: adm[k] for k in ("plate", "sec", "empty", "km", "undercar", "uname", "crane", "unit")}, ensure_ascii=False), flush=True)
    print("  adi-res:", adm["res"].replace("\n", " | ")[:400], flush=True)
    check("4984 작성 화면에 레키가 채운 값(82가0293·5구간·출동31·하체2 액슬·단도리·크레인1 804,800)",
          adm["plate"] == "82가0293" and str(adm["sec"]) == "5" and str(adm["empty"]) == "31"
          and str(adm["undercar"]) == "2" and adm["uname"] == "액슬·단도리" and str(adm["crane"]) == "1" and str(adm["unit"]) == "804800", adm)
    check("4984 자동 정산 카드: 회원 지급 940,000 · 견적서 공급가 2,000,480/합계 2,200,528 · 청구(라이드) 1,800,000 · 회사 몫 770,000",
          "940,000" in adm["res"] and "2,000,480" in adm["res"] and "2,200,528" in adm["res"] and "1,800,000" in adm["res"] and "770,000" in adm["res"], adm["res"][:300])
    pg.screenshot(path=OUT + "/local-admin-filled.png")

    real = [e for e in errs if ("rk-rate-v787" in e or "rkRate" in e or "rk78" in e or "m91534" in e)]
    print("  pageerrors:", len(errs), "| v787c 관련:", len(real), flush=True)
    for e in errs[:6]:
        print("    ·", e[:200], flush=True)
    check("v791c 관련 페이지 오류 없음", len(real) == 0, real[:2])
    br.close()

srv.shutdown()
print("\nFAILS:", fails if fails else "none", flush=True)
sys.exit(1 if fails else 0)
