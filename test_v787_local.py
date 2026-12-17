#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v787 로컬 검증 — 이원화 단가 · 레키 견적/청구/정산 · 결재 관리 · 교정 사전 · 표/문서
   · 실서버(외부 ERP)에는 아무것도 보내지 않는다. 로컬 파일만 연다.
"""
import json, os, sys, threading, functools, socketserver, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

OUT = "/workspace/shots/v787"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
sys.path.insert(0, "/workspace/work/v786-ux")
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/v786-ux"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", 0), h)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, srv.server_address[1]


srv, PORT = serve()
URL = "http://127.0.0.1:%d/index.html?v=787&cb=%d" % (PORT, os.getpid())
print("URL", URL, flush=True)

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
            br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
            break
        except Exception as e:
            print("  ..launch retry", i + 1, str(e)[:80], flush=True)
            time.sleep(12)
    if br is None:
        raise SystemExit("browser launch failed")
    ctx = br.new_context(viewport={"width": 412, "height": 900}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
    # 시험 중에는 실서버(KV)로 아무것도 쓰지 않는다 — 로컬 파일만 본다
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda route: route.abort())
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.on("console", lambda m: errs.append("console:" + m.text[:200]) if m.type == "error" else None)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(2500)
    # 사장님 모드(총괄 관리자 4984)로 본다 — 단가·정산·ERP 시험은 관리자 권한에서
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {} }""")
    pg.reload(wait_until="domcontentloaded")
    pg.wait_for_timeout(4500)
    # 권한 안내 창을 닫고 화면을 본다(검사용 · 실제 동작은 그대로)
    pg.evaluate("""() => { var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d); }""")
    pg.wait_for_timeout(800)

    # ── 1. 모듈 로드 ─────────────────────────────────────────────────────────
    r = pg.evaluate("() => ({ rate: typeof window.rkRate, calcEntry: typeof window.rkRateCalcEntry, fix: typeof window.rkRateFix })")
    check("모듈 로드(rkRate·rkRateCalcEntry·rkRateFix)", r["rate"] == "object" and r["calcEntry"] == "function" and r["fix"] == "function", r)

    # ── 2. 이원화 계산(라이드 계약단가) ───────────────────────────────────────
    res = pg.evaluate("""() => window.rkRate.calc({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}})""")
    print("  ride plan:", json.dumps({k: res[k] for k in ("sec", "mode")}, ensure_ascii=False),
          res["est"]["supply"], res["ride"]["supply"], res["payout"]["amount"], res["sales"]["net"], flush=True)
    check("라이드 8.5톤 = 5구간", res["sec"] == "5", res["sec"])
    check("라이드 견적 합계 542,800(만 원 아래 100원 정리)", res["est"]["supply"] == 542800, res["est"]["supply"])
    check("라이드 청구 490,000(10% 공제·만원)", res["ride"]["supply"] == 490000, res["ride"]["supply"])
    check("회원 정산 510,000", res["payout"]["amount"] == 510000, res["payout"]["amount"])
    check("매출 = 청구 - 종소세5% - 회원지급", res["sales"]["net"] == 490000 - 24500 - 510000, res["sales"]["net"])

    # ── 3. 이원화 계산(국토부 표준) ──────────────────────────────────────────
    std = pg.evaluate("""() => window.rkRate.calc({company:'std', work:'견인', tons:'5', km:26, f:{}})""")
    print("  std plan:", std["sec"], std["est"]["supply"], flush=True)
    check("국토부 5톤 = 3구간", std["sec"] == "3", std["sec"])
    # 3구간 26km: d20 + 6*(d50-d20)/30 = 171300 + 6*3876.67 = 194560
    check("국토부 3구간 26km = 194,600(누진)", std["est"]["supply"] == round(194560 / 100) * 100, std["est"]["supply"])
    check("표준모드는 회원 정산 없음", std["payout"]["amount"] == 0, std["payout"]["amount"])

    # ── 4. 레키 문장 → 계산·채움 ─────────────────────────────────────────────
    reply = pg.evaluate("""() => window.rkRate.cmd('라이드 박상민 8.5톤 익산IC 출동 19km 견인 26km 적재 4톤 야간 견적 정리해줘')""")
    print("  reply:", reply[:300], flush=True)
    check("레키가 견적 문장을 알아듣고 답한다", "490,000" in reply and "510,000" in reply, reply[:120])
    draft = pg.evaluate("""() => { try { return JSON.parse(localStorage.getItem('rk_rate_draft_v787') || 'null'); } catch(e) { return null; } }""")
    inv = pg.evaluate("""() => (window.rkRate.last() || {}).p || null""")
    check("박상민·8.5톤·거리·적재를 조건으로 잡음", bool(inv) and inv.get("member") == "박상민" and str(inv.get("tons")) == "8.5"
          and inv.get("km") == 26 and inv.get("empty") == 19 and inv.get("load") == 4, inv)

    # ── 5. 결재 관리 요약 ────────────────────────────────────────────────────
    pay = pg.evaluate("""() => window.rkRate.pay.summary('박상민')""")
    print("  pay:", pay["n"], pay["paid"], pay["unpaid"], flush=True)
    check("결재 요약이 건수·미결제 합계를 낸다", isinstance(pay, dict) and "unpaidAmt" in pay, pay)
    ptxt = pg.evaluate("""() => window.rkRate.cmd('미결제 건 확인해줘')""")
    check("'미결제 건 확인'에 요약으로 답한다", "미결제" in ptxt and "원" in ptxt, ptxt[:120])

    # ── 6. 교정 사전(즉시 적용) ──────────────────────────────────────────────
    c1 = pg.evaluate("""() => window.rkRate.cmd('백희야 아니고 레키야')""")
    fixed = pg.evaluate("""() => window.rkRate.fix('백희야 견적 정리해줘')""")
    check("교정 저장 + 다음 말부터 바로 적용", "레키야" in c1 and fixed.startswith("레키야"), (c1[:60], fixed[:40]))
    r1 = pg.evaluate("""() => window.rkRate.cmd('앞으로 야간 견적은 항상 30%로 해')""")
    dom = pg.evaluate("""() => window.rkRate.rules.text()""")
    check("생활·업무 규칙(custom_rules)도 같은 구조로 쌓인다", "기억" in r1 and "야간" in dom, (r1[:60], dom[:80]))

    # ── 7. 업체 단가 저장/선택 ───────────────────────────────────────────────
    saved = pg.evaluate("""() => { window.rkRate.pick('ride'); var out = window.rkRate.cmd('라이드 5구간 기본 18만원으로 고쳐'); var c = window.rkRate.active(); return { out: out, base: c.sec['5'].base }; }""")
    check("말로 단가 고치기 → 저장·즉시 반영", saved["base"] == 180000, saved)
    back = pg.evaluate("""() => { window.rkRate.cmd('라이드 5구간 기본 174500원으로 고쳐'); return window.rkRate.active().sec['5'].base; }""")
    check("단가 되돌리기", back == 174500, back)

    # ── 8. 표 화면(색·칸수정·PNG) ────────────────────────────────────────────
    tbl = pg.evaluate("""() => {
      window.rkRate.table({title:'견 적 서', sub:'라이드(쿠팡) · 박상민 · 5구간 견인',
        columns:['항목','금액'], rows:[['5구간 기본','174,500원'],['견인 16km','96,000원'],['합계','542,750원']], note:'계약 10% 공제 후 만 원 단위 반올림', theme:'modern-blue'});
      var cv = window.rkRate.png({title:'견 적 서', sub:'시험', columns:['항목','금액'], rows:[['합계','542,750원']], theme:'soft-red'});
      return { has: !!document.getElementById('rk78-table'), w: cv.width, h: cv.height,
               themes: Object.keys(window.rkRate.themes).length };
    }""")
    check("표 화면이 뜨고 PNG 캔버스가 만들어진다", tbl["has"] and tbl["w"] == 1080 and tbl["h"] > 300, tbl)
    check("색 테마 4종", tbl["themes"] == 4, tbl["themes"])
    pg.screenshot(path=OUT + "/table-editor.png")
    pg.evaluate("() => window.rkRateTblTheme('dark')")
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + "/table-dark.png")
    pg.evaluate("() => window.rkRateTblClose()")

    # ── 9. 문서 자동 채움(표준요금계산서) ────────────────────────────────────
    docr = pg.evaluate("""() => { try { return window.rkRate.make('calc', {company:'std', work:'견인', tons:'5', km:26, from:'부산', to:'대전'}); } catch(e) { return 'ERR:' + e.message; } }""")
    print("  calc doc:", str(docr)[:160], flush=True)
    filled = pg.evaluate("""() => { var km = document.getElementById('c-km'), sec = document.getElementById('c-sec'), route = document.getElementById('c-route');
        return { km: km ? km.value : null, sec: sec ? sec.value : null, route: route ? route.value : null }; }""")
    check("표준요금계산서에 거리·구간·구간경로가 채워진다", str(filled.get("km")) == "26" and str(filled.get("sec")) == "3", filled)
    pg.screenshot(path=OUT + "/calc-filled.png")

    # ── 10. 관리자 [계약단가] 위 업체별 단가표 ───────────────────────────────
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {} }""")
    pg.evaluate("""() => { try { if (window.rkCloseOtherSheets) rkCloseOtherSheets(''); } catch(e) {}
        try { if (window.rkCloseWindowsNow) rkCloseWindowsNow(); } catch(e) {}
        var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d);
        try { openAdminSheet(); admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1200)
    pg.evaluate("""() => { try { if (window.INV) {} } catch(e) {} }""")
    pg.evaluate("""() => { try { window.rkRate.pick('ride'); } catch(e) {} }""")
    pg.wait_for_timeout(900)
    panel = pg.evaluate("""() => { var n = document.getElementById('rk78-panel'); return { has: !!n, text: n ? n.innerText.slice(0, 120) : '' }; }""")
    check("4984 [계약단가] 화면에 업체별 단가표가 붙는다", panel["has"], panel["text"])
    try:
        pg.evaluate("""() => { var l = document.getElementById('adm-list'); if (l) l.scrollTop = 0;
            var n = document.getElementById('rk78-panel'); if (n && n.scrollIntoView) n.scrollIntoView({block:'start'}); }""")
        pg.wait_for_timeout(400)
        el = pg.query_selector("#rk78-panel")
        (el or pg).screenshot(path=OUT + "/admin-rate-panel.png")
    except Exception as e:
        print("  ..panel shot:", str(e)[:80], flush=True)

    # ── 11. ERP 안내(외부 제출 없음) ─────────────────────────────────────────
    erp = pg.evaluate("""() => window.rkRate.erp.text(window.rkRate.calc({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}}), {plate:'95부1373'})""")
    check("ERP 1~3단계 안내에 협의금액·사유", "1단계" in erp and "490,000" in erp and "10%" in erp, erp[:160])
    pg.evaluate("""() => window.rkRateErp({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}})""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=OUT + "/erp-guide.png")
    sheet = pg.evaluate("""() => { var el = document.getElementById('rk78-erp'); return el ? el.innerText.slice(0,160) : ''; }""")
    check("ERP 안내 창이 뜬다", "라이드 ERP" in sheet, sheet[:80])

    real = [e for e in errs if ("rk-rate-v787" in e or "rkRate" in e or "rk78" in e)]
    print("  pageerrors:", len(errs), "| v787 관련:", len(real), flush=True)
    for e in errs[:6]:
        print("    ·", e[:200], flush=True)
    check("v787 관련 페이지 오류 없음", len(real) == 0, real[:2])

    br.close()

srv.shutdown()
print("\nFAILS:", fails if fails else "none", flush=True)
sys.exit(1 if fails else 0)
