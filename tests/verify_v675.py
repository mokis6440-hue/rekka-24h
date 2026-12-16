#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v675 검증 — 상하 2배열 · 레이저 사각 줌 포커스 새 대문

  M  폰(393×852): 새 대문 배치(헤더 · 1번 메인 모니터 · 레키 음성 대화 바 · 2×2 멀티 모니터 · 20개 메뉴 독)
  M2 말/글 명령 "표준계산서 보여 줘" → 02번 모니터 레이저 사각 포커스 + 말풍선 + 칩
  M3 키워드 → 01~20 매핑(구난동의서·세금계산서·CCTV·AI 카메라·레키 상담·내 차 등록/정보·업체 등록/검색)
  M4 포커스된 타일 탭 → 기존 안내 화면 → 닫으면 대문(옛 #page1 0건)
  M5 하단 20개 메뉴 스와이프 독 — 접기/펼치기 · 칩 탭
  M6 좌우 스와이프(페이지 단추)로 05~08 전환
  P  PC(1440×900): 헤더 · 레키 실시간 대화 바 · 상단 4개(01~04)+하단 4개(05~08) 상하 2배열 · 메뉴 독
  P2 PC 메인 모니터(TV) 오버레이 열기/닫기
  P3 PC "표준계산서 보여 줘" → 02번 레이저 사각 포커스 + LOCK 배지
  T  TV(1920×1080) 한 화면에 꽉 참(스크롤 0)
  E  pageerror 0건

사용: python3 tests/verify_v675.py            (로컬)
     RK_LIVE=https://rekka24h.kr/rekka-24h/ python3 tests/verify_v675.py   (실서버)
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
OUT = "/workspace/shots/v675"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
ARGS = ["--autoplay-policy=no-user-gesture-required"]

fails = []
errs = []


def check(name, cond, detail=""):
    print(("  OK  " if cond else "  FAIL") + " " + name + ((" — " + str(detail)[:240]) if detail and not cond else ""))
    if not cond:
        fails.append(name + (" — " + str(detail)[:200] if detail else ""))


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    socketserver.TCPServer.request_queue_size = 64
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def ctx_new(p, w, h, mobile):
    b = p.chromium.launch(env=ENV, args=ARGS)
    ctx = b.new_context(
        viewport={"width": w, "height": h}, device_scale_factor=2 if not mobile else 1,
        is_mobile=mobile, has_touch=mobile, locale="ko-KR",
        permissions=["geolocation", "camera", "microphone"],
        geolocation={"latitude": 37.3868, "longitude": 126.8636})
    ctx._browser_ref = b
    return ctx


def close_ctx(ctx):
    try:
        close_ctx(ctx)
    except Exception:
        pass
    try:
        ctx._browser_ref.close()
    except Exception:
        pass


def dismiss_brief(pg):
    """대문 대표 공지 브리핑(v609)이 뜨면 확인을 눌러 끝낸다 — 원래 대문 동작 그대로."""
    for _ in range(12):
        on = pg.evaluate("() => { var g = document.getElementById('rk-gate'); return !!(g && g.classList.contains('rk-brief-on')); }")
        if not on:
            return
        pg.evaluate("() => { var b = document.getElementById('gb-ok'); if (b) b.click(); }")
        pg.wait_for_timeout(450)


def ready(pg, url):
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto(url, wait_until="domcontentloaded")
    pg.wait_for_function("() => window.rkLaser675 && window.rkLaser675.state().ready", timeout=60000)
    pg.wait_for_timeout(1200)
    try:
        if pg.locator('#rkp-later').count() and pg.locator('#rkp-later').is_visible():
            pg.click('#rkp-later')
    except Exception:
        pass
    pg.wait_for_timeout(800)
    pg.wait_for_timeout(1200)
    dismiss_brief(pg)
    pg.wait_for_timeout(400)
    dismiss_brief(pg)


ST = """() => {
  var g = document.getElementById('rk-gate');
  var q = function (s) { return g ? g.querySelector(s) : null; };
  var vis = function (e) { if (!e) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  var tile = function (k) { return q('.gt-ch[data-k="' + k + '"]'); };
  var lt = q('.gt-ch.rkl-laser');
  var t2 = tile('fee');
  var pages = [].slice.call(g.querySelectorAll('#gt-pages > .gt-page')).filter(function (p) { return !p.hidden; });
  return {
    ready: !!(window.rkLaser675 && window.rkLaser675.state().ready),
    st: window.rkLaser675 ? window.rkLaser675.state() : null,
    cls: g.className,
    gateHidden: g.hidden,
    tiles: g.querySelectorAll('.gt-ch').length,
    pages: pages.length,
    page0: pages[0] ? [].slice.call(pages[0].querySelectorAll('.gt-ch')).map(function (t) { return t.getAttribute('data-k'); }) : [],
    chips: g.querySelectorAll('.rkl-chip').length,
    chipOn: (q('.rkl-chip.on') || {}).getAttribute ? q('.rkl-chip.on').getAttribute('data-k') : '',
    dockFold: q('.rkl-dock').classList.contains('fold'),
    dockinVis: vis(q('.rkl-dockin')),
    stageH: Math.round((q('.gt-stage') || { getBoundingClientRect: function () { return { height: 0, width: 0 }; } }).getBoundingClientRect().height),
    rkVis: vis(q('#gt-rk')),
    sayVis: vis(q('#gt-hello-say')),
    helloH: Math.round((q('.gt-hello') || { getBoundingClientRect: function () { return { height: 0 }; } }).getBoundingClientRect().height),
    laser: lt ? lt.getAttribute('data-k') : '',
    br: lt ? lt.querySelectorAll(':scope > .rkl-br').length : 0,
    sweep: lt ? lt.querySelectorAll(':scope > .rkl-sweep').length : 0,
    lock: lt && q('.gt-ch.rkl-laser .rkl-lock') ? (vis(q('.gt-ch.rkl-laser .rkl-lock')) ? q('.gt-ch.rkl-laser .rkl-lock').textContent.trim() : '') : '',
    lbub: vis(q('#rkl-lbub')) ? q('#rkl-lbub').textContent.replace(/\\s+/g, ' ').trim() : '',
    uchar: vis(q('#rkl-uchar')) ? q('#rkl-uchar').textContent.replace(/\\s+/g, ' ').trim() : '',
    wstate: (q('#rkl-wstate') || {}).textContent || '',
    wcnt: (q('#rkl-wcnt') || {}).textContent || '',
    transform: lt ? getComputedStyle(lt).transform : '',
    scrollLeft: Math.round(q('#gt-pages').scrollLeft),
    pagesW: q('#gt-pages').clientWidth,
    rkm: vis(document.getElementById('rkm')),
    rkmTtl: (document.getElementById('rkm-ttl') || {}).textContent || '',
    page1: !!document.querySelector('#page1') && vis(document.querySelector('#page1')),
    hdtvVis: vis(q('#rkl-hdtv')),
    tvopen: g.classList.contains('rkl-tvopen'),
    tv611: vis(document.getElementById('rk-tv611')),
    wrapScroll: q('.gt-wrap').scrollHeight, winH: innerHeight, winW: innerWidth,
    cols: pages[0] ? getComputedStyle(pages[0]).gridTemplateColumns.split(' ').length : 0
  };
}"""


def mobile(p, url):
    print("== 폰 393×852")
    ctx = ctx_new(p, 393, 852, True)
    pg = ctx.new_page()
    ready(pg, url)
    s = pg.evaluate(ST)
    check("M1 새 대문 준비(rkl675)", "rkl675" in s["cls"] and "rkl-wide" not in s["cls"], s["cls"])
    check("M1 타일 20개", s["tiles"] == 20, s["tiles"])
    check("M1 폰 한 장 = 4타일(01~04)", s["page0"] == ["cctv", "fee", "cam", "talk"], s["page0"])
    check("M1 메인 모니터 보임", s["stageH"] > 120, s["stageH"])
    check("M1 레키·음성대화 단추 보임", s["rkVis"] and s["sayVis"])
    check("M1 메뉴 칩 20개", s["chips"] == 20, s["chips"])
    check("M1 한 화면에 다 들어옴", s["wrapScroll"] <= s["winH"] + 2, (s["wrapScroll"], s["winH"]))
    pg.screenshot(path=os.path.join(OUT, "m1.png"))

    # M2 말/글로 "표준계산서 보여 줘" → 02번 레이저
    r = pg.evaluate("() => window.rkSmartCmd('표준계산서 보여 줘', 'respond')")
    pg.wait_for_timeout(700)
    s = pg.evaluate(ST)
    check("M2 명령이 대문에서 처리됨(return true)", r is True, r)
    check("M2 대문이 그대로 보임(시트로 안 넘어감)", not s["gateHidden"], s["gateHidden"])
    check("M2 02번 타일에 레이저", s["laser"] == "fee", s["laser"])
    check("M2 코너 브래킷 4개 + 스캔 라인", s["br"] == 4 and s["sweep"] == 1, (s["br"], s["sweep"]))
    check("M2 줌(scale > 1)", s["transform"].startswith("matrix(1.0") and s["transform"] != "none", s["transform"])
    check("M2 말풍선 '02번 국토부 표준계산서를 레이저로 잡아 열었습니다!'", "02번 국토부 표준계산서" in s["lbub"] and "레이저로 잡아 열었습니다" in s["lbub"], s["lbub"])
    check("M2 내 말 칩(빨강·핑크)", "표준계산서 보여 줘" in s["uchar"], s["uchar"])
    check("M2 레키 · 말하는 중", "말하는 중" in s["wstate"], s["wstate"])
    check("M2 독 칩 02 켜짐", s["chipOn"] == "fee", s["chipOn"])
    pg.screenshot(path=os.path.join(OUT, "m2_laser.png"))

    # M3 키워드 매핑
    km = pg.evaluate("""() => {
      var m = window.rkLaser675.match;
      return { docs: m('구난동의서 보여 줘'), tax: m('세금계산서 보여 줘'), cctv: m('CCTV 보여 줘'),
        cam: m('AI 카메라 열어 줘'), talk: m('레키 상담'), carreg: m('내 차 등록'), carinfo: m('내 차 정보'),
        reg: m('업체 등록'), search: m('업체 검색'), fee: m('표준계산서 보여 줘'), now: m('실시간 위치'),
        life: m('날씨'), faq: m('이용안내'), etc: m('오늘 기분 어때') };
    }""")
    want = {"docs": "docs", "tax": "tax", "cctv": "cctv", "cam": "cam", "talk": "talk", "carreg": "carreg",
            "carinfo": "carinfo", "reg": "reg", "search": "search", "fee": "fee", "now": "now", "life": "life",
            "faq": "faq", "etc": ""}
    for k, v in want.items():
        check("M3 키워드 " + k, km.get(k) == v, km.get(k))

    # 다른 장의 타일(세금계산서=14번)도 레이저와 함께 그 장으로 넘어간다
    pg.evaluate("() => { window.rkLaser675.focus('세금계산서 보여 줘'); }")
    pg.wait_for_timeout(1100)
    s = pg.evaluate(ST)
    check("M3 14번 세금계산서 레이저 + 장 이동", s["laser"] == "tax" and s["st"]["page"] == 3, (s["laser"], s["st"]["page"]))
    check("M3 이전 레이저 해제", pg.evaluate("() => document.querySelectorAll('.gt-ch.rkl-laser').length") == 1)
    pg.screenshot(path=os.path.join(OUT, "m3_tax.png"))

    # M6 페이지 이동(화살표) → 05~08
    pg.evaluate("() => { window.rkLaser675.goto(0); }")
    pg.wait_for_timeout(700)
    pg.click("#rkl-hr")
    pg.wait_for_timeout(1000)
    s = pg.evaluate(ST)
    check("M6 다음 장 → 05~08", s["st"]["page"] == 1 and s["wcnt"] == "05~08", (s["st"]["page"], s["wcnt"]))
    check("M6 스크롤 이동", abs(s["scrollLeft"] - s["pagesW"]) <= 4, (s["scrollLeft"], s["pagesW"]))

    # M5 독 접기/펼치기 · 칩 탭
    pg.click("#rkl-handle")
    pg.wait_for_timeout(300)
    s = pg.evaluate(ST)
    check("M5 독 접기 → 손잡이만", s["dockFold"] and not s["dockinVis"], (s["dockFold"], s["dockinVis"]))
    pg.screenshot(path=os.path.join(OUT, "m5_fold.png"))
    pg.click("#rkl-handle")
    pg.wait_for_timeout(300)
    s = pg.evaluate(ST)
    check("M5 독 펼치기", (not s["dockFold"]) and s["dockinVis"])
    pg.evaluate("() => { document.querySelector('.rkl-chip[data-k=docs]').click(); }")
    pg.wait_for_timeout(1100)
    s = pg.evaluate(ST)
    check("M5 메뉴 칩 탭 → 기존 안내 화면", s["rkm"] and "동의서" in s["rkmTtl"], s["rkmTtl"])
    pg.evaluate("() => { var b = document.getElementById('rkm-gate'); if (b) b.click(); }")
    pg.wait_for_timeout(700)

    # M4 포커스된 타일 탭 → 안내 화면 → 닫으면 대문
    pg.evaluate("() => { window.rkLaser675.focus('표준계산서 보여 줘'); }")
    pg.wait_for_timeout(700)
    pg.evaluate("() => { document.querySelector('.gt-ch[data-k=fee]').click(); }")
    pg.wait_for_timeout(1100)
    s = pg.evaluate(ST)
    check("M4 포커스 타일 탭 → 기존 안내 화면", s["rkm"] and "표준요금" in s["rkmTtl"], s["rkmTtl"])
    pg.evaluate("() => { var b = document.getElementById('rkm-gate'); if (b) b.click(); }")
    pg.wait_for_timeout(900)
    s = pg.evaluate(ST)
    check("M4 닫으면 대문으로(옛 #page1 0건)", (not s["rkm"]) and (not s["gateHidden"]) and (not s["page1"]), (s["rkm"], s["gateHidden"], s["page1"]))

    # 상담방(음성 대화)에서 들어온 명령은 하던 일 그대로 + 대문 타일에도 조준 상태
    pg.evaluate("() => { window.rkLaser675.clear(); window.rkVsOpen && window.rkVsOpen(); }")
    pg.wait_for_timeout(1500)
    pg.evaluate("""() => { var i = document.getElementById('vt-in'); if (i) { i.value = 'CCTV 보여 줘'; if (window.rkVtSend) window.rkVtSend(); } }""")
    pg.wait_for_timeout(1200)
    s2 = pg.evaluate("() => ({laser: (document.querySelector('.gt-ch.rkl-laser')||{}).getAttribute ? document.querySelector('.gt-ch.rkl-laser').getAttribute('data-k') : '', vs: !!(document.getElementById('rk-vs') && !document.getElementById('rk-vs').hidden)})")
    check("M7 상담방 명령 — 방은 그대로, 대문 타일에는 CCTV 조준", s2["vs"] and s2["laser"] == "cctv", s2)
    close_ctx(ctx)


def desktop(p, url):
    print("== PC 1440×900")
    ctx = ctx_new(p, 1440, 900, False)
    pg = ctx.new_page()
    ready(pg, url)
    s = pg.evaluate(ST)
    check("P1 넓은 화면(rkl-wide)", "rkl-wide" in s["cls"], s["cls"])
    check("P1 한 장에 8개(01~08)", s["page0"] == ["cctv", "fee", "cam", "talk", "carreg", "carinfo", "reg", "search"], s["page0"])
    check("P1 4열 상하 2배열", s["cols"] == 4, s["cols"])
    check("P1 헤더 [메인 모니터] 단추", s["hdtvVis"])
    check("P1 한 화면에 다 들어옴", s["wrapScroll"] <= s["winH"] + 2, (s["wrapScroll"], s["winH"]))
    pg.screenshot(path=os.path.join(OUT, "p1.png"))

    # P2 메인 모니터(TV) 오버레이
    pg.click("#rkl-hdtv")
    pg.wait_for_timeout(1400)
    s = pg.evaluate(ST)
    check("P2 오버레이 + TV 판 열림", s["tvopen"] and s["tv611"], (s["tvopen"], s["tv611"]))
    pg.screenshot(path=os.path.join(OUT, "p2_tv.png"))
    pg.evaluate("() => { var x = document.getElementById('rkt-x'); if (x) x.click(); }")
    pg.wait_for_timeout(900)
    s = pg.evaluate(ST)
    check("P2 TV 닫기 → 오버레이 닫힘", (not s["tvopen"]) and (not s["tv611"]), (s["tvopen"], s["tv611"]))

    # P3 PC 레이저
    r = pg.evaluate("() => window.rkSmartCmd('표준계산서 보여 줘', 'respond')")
    pg.wait_for_timeout(800)
    s = pg.evaluate(ST)
    check("P3 PC 명령 처리(return true)", r is True, r)
    check("P3 02번 레이저", s["laser"] == "fee", s["laser"])
    check("P3 LOCK 배지", "레이저 조준" in s["lock"] and "LOCK" in s["lock"], s["lock"])
    check("P3 큰 말풍선 문구", "02번 국토부 표준계산서" in s["lbub"], s["lbub"])
    check("P3 대문 유지", not s["gateHidden"])
    pg.screenshot(path=os.path.join(OUT, "p3_laser.png"))

    # PC 마지막 장(17~20)
    pg.evaluate("() => { window.rkLaser675.goto(2); }")
    pg.wait_for_timeout(900)
    s = pg.evaluate(ST)
    check("P4 마지막 장 17~20", s["st"]["page"] == 2 and s["wcnt"] == "17~20", (s["st"]["page"], s["wcnt"]))
    close_ctx(ctx)

    print("== TV 1920×1080")
    ctx = ctx_new(p, 1920, 1080, False)
    pg = ctx.new_page()
    ready(pg, url)
    s = pg.evaluate(ST)
    check("T1 TV 4열 8타일", "rkl-wide" in s["cls"] and s["cols"] == 4 and len(s["page0"]) == 8, (s["cols"], len(s["page0"])))
    check("T1 한 화면에 꽉 참(스크롤 0)", s["wrapScroll"] <= s["winH"] + 2, (s["wrapScroll"], s["winH"]))
    pg.screenshot(path=os.path.join(OUT, "t1.png"))
    pg.evaluate("() => window.rkSmartCmd('표준계산서 보여 줘', 'respond')")
    pg.wait_for_timeout(800)
    pg.screenshot(path=os.path.join(OUT, "t1_laser.png"))
    close_ctx(ctx)


def main():
    live = os.environ.get("RK_LIVE", "")
    if live:
        srv, url = None, live
        print("LIVE:", url)
    else:
        srv, url = serve()
    with sync_playwright() as p:
        mobile(p, url)
        desktop(p, url)
    check("E pageerror 0건", len(errs) == 0, errs[:3])
    print("\nRESULT:", "PASS" if not fails else "FAIL(%d)" % len(fails))
    for f in fails:
        print(" -", f)
    sys.exit(0 if not fails else 1)


if __name__ == "__main__":
    main()
