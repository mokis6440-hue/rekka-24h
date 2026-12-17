#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v787 권한 검증 — ① 손님 ② 4984 총괄 ③ 총괄이 임명한 협력사(코드)
   · 계약단가·정산·ERP·채널이 손님에게 새지 않는지, 협력사는 자기 범위만 되는지.
"""
import os, sys, threading, functools, time, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/v786-ux"
OUT = "/workspace/shots/v787"
os.makedirs(OUT, exist_ok=True)
fails = []


def check(name, cond, extra=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond:
        fails.append(name)


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
port = srv.server_address[1]

with sync_playwright() as p:
    br = None
    for i in range(10):
        try:
            br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
            break
        except Exception:
            time.sleep(10)
    ctx = br.new_context(viewport={"width": 412, "height": 900}, is_mobile=True, has_touch=True)
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort())
    ctx.route("**/rekka-fleet.mokis6440.workers.dev/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.goto("http://127.0.0.1:%d/index.html?v=787g&cb=%d" % (port, int(time.time())), wait_until="domcontentloaded")
    pg.wait_for_timeout(6000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if (d&&d.parentNode) d.parentNode.removeChild(d);
        try { localStorage.removeItem('rk_admin_key_v1'); localStorage.removeItem('rk_staff_v787'); } catch(e) {} }""")

    # ① 손님 모드
    g = pg.evaluate("""() => ({
      role: window.rkRate.who().role,
      calcStd: (function(){ var x = window.rkRate.calc({company:'ride', work:'견인', tons:'8.5', km:26, empty:19, load:4, f:{night:true}}); return x.mode + '/' + x.companyId + '/' + x.est.supply; })(),
      pay: window.rkRate.cmd('미결제 건 확인해줘'),
      rate: window.rkRate.cmd('라이드 5구간 기본 18만원으로 고쳐'),
      erp: window.rkRate.cmd('라이드 ERP 등록 안내해줘'),
      quote: window.rkRate.cmd('5톤 26km 견인 견적 알려줘').slice(0, 60),
      canPay: window.rkRate.can('pay'), canRate: window.rkRate.can('rate')
    })""")
    check("손님 역할", g["role"] == "guest", g["role"])
    check("손님은 국토부 표준요금으로만 계산(계약단가 비노출)", g["calcStd"].startswith("standard/std/"), g["calcStd"])
    check("손님에게 정산·결재 차단", ("4984" in g["pay"]) and not g["canPay"], g["pay"][:40])
    check("손님에게 계약단가 수정 차단", ("계약단가" in g["rate"]) and not g["canRate"], g["rate"][:40])
    check("손님에게 ERP 안내 차단", "4984" in g["erp"], g["erp"][:40])
    check("손님 요금 안내는 그대로", "원" in g["quote"], g["quote"])
    gp = pg.evaluate("""() => {
      var opened = false;
      try { openAdminSheet(); admTab('inv'); } catch(e) {}
      opened = !!document.getElementById('rk78-panel');
      var box = document.createElement('div'); box.id = 'rk78-testbox'; document.body.appendChild(box);
      try { window.rkRateMount(box); } catch(e) {}
      return { adminOpened: opened, guest: !!document.getElementById('rk78-guest'), panel: !!document.getElementById('rk78-panel') };
    }""")
    check("손님에게는 계약단가표가 열리지 않고 잠금 안내만", (not gp["adminOpened"]) and gp["guest"] and not gp["panel"], gp)
    pg.screenshot(path=OUT + "/role-guest.png")

    # ② 총괄 관리자(4984)
    pg.evaluate("""() => { try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {}
        try { closeAdminSheet(); openAdminSheet(); admTab('inv'); } catch(e) {} }""")
    pg.wait_for_timeout(1500)
    o = pg.evaluate("""() => ({ role: window.rkRate.who().role, panel: !!document.getElementById('rk78-panel'),
        pay: window.rkRate.can('pay'), channel: window.rkRate.can('channel'), rate: window.rkRate.can('rate') })""")
    check("총괄 관리자 역할·전체 권한", o["role"] == "owner" and o["panel"] and o["pay"] and o["channel"] and o["rate"], o)
    pg.screenshot(path=OUT + "/role-owner.png")

    # ③ 총괄이 임명한 협력사 — 코드 7777 (금룡물류 · 단가·서류만)
    st = pg.evaluate("""() => { var r = window.rkRate.staff.add('RK-7F2A','금룡물류 담당','금룡물류',['rate','doc']);
        localStorage.setItem('rk_admin_key_v1','RK-7F2A');
        return { added: !!r, role: window.rkRate.who().role, rate: window.rkRate.can('rate'),
                 pay: window.rkRate.can('pay'), channel: window.rkRate.can('channel'), doc: window.rkRate.can('doc') }; }""")
    check("총괄이 임명한 협력사 코드로 역할 전환", st["added"] and st["role"] == "staff" and st["rate"], st)
    check("협력사는 정산·채널 불가(자기 단가·서류까지)", (not st["pay"]) and (not st["channel"]) and st["doc"], st)
    st2 = pg.evaluate("""() => ({ pay: window.rkRate.cmd('미결제 건 확인해줘').slice(0,40), rate: window.rkRate.cmd('라이드 5구간 기본 175000원으로 고쳐').slice(0,50) })""")
    check("협력사 명령 — 정산 차단·단가 허용", "4984" in st2["pay"] and ("175,000" in st2["rate"] or "175000" in st2["rate"]), st2)

    # ④ 말로만 "계약한 업체야" → 거절 · RK-XXXX 대조 → 통과
    pg.evaluate("""() => { localStorage.removeItem('rk_admin_key_v1'); localStorage.removeItem('rk_staff_code_v787'); }""")
    claim = pg.evaluate("""() => window.rkRate.cmd('나 계약한 업체야 단가 보여줘')""")
    bad = pg.evaluate("""() => window.rkRate.cmd('RK-0000 코드로 열어줘')""")
    # 총괄이 코드 발급
    pg.evaluate("""() => { localStorage.setItem('rk_admin_key_v1','4984'); }""")
    issued = pg.evaluate("""() => window.rkRate.cmd('RK-7F2A 금룡물류 협력사 등록해줘')""")
    # 코드만 넣고 관리자 키 없이 다시
    opened = pg.evaluate("""() => { localStorage.removeItem('rk_admin_key_v1'); var r = window.rkRate.cmd('RK-7F2A'); return { msg: r.slice(0,60), role: window.rkRate.who().role, rate: window.rkRate.can('rate'), pay: window.rkRate.can('pay') }; }""")
    check("말로만 '계약 업체'는 거절", "RK-XXXX" in claim and "열 수 없" in claim, claim[:50])
    check("없는 코드는 거절", "등록된 협력사 코드가 아닙니다" in bad, bad[:50])
    check("총괄이 RK-XXXX 발급", "RK-7F2A" in issued and "임명" in issued, issued[:60])
    check("코드 대조 통과 → 그 업체 단가·서류만 열림", opened["role"] == "staff" and opened["rate"] and not opened["pay"], opened)

    # 손님 복귀 확인
    back = pg.evaluate("""() => { localStorage.removeItem('rk_admin_key_v1'); localStorage.removeItem('rk_staff_code_v787');
        localStorage.removeItem('rk_staff_v787'); return window.rkRate.who().role; }""")
    check("키 삭제 시 손님으로 복귀", back == "guest", back)
    br.close()

srv.shutdown()
print("\nFAILS:", fails if fails else "none", flush=True)
sys.exit(1 if fails else 0)
