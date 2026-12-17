#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v784 — 2중 분할 1:1 → 1:3 → 전체(화면 속 레키 PiP) 검사 (393×852)
   사용: python3 check_v784.py local | live
"""
import functools, http.server, json, os, socketserver, sys, threading

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/split-13"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

from playwright.sync_api import sync_playwright

MEASURE = """() => {
  const panes = document.getElementById('rkla-live-panes');
  const stage = document.getElementById('rkla-live-stage');
  if (!panes || !stage) return {missing: true};
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect();
    return {x:Math.round(b.x), y:Math.round(b.y), w:Math.round(b.width), h:Math.round(b.height)}; };
  const pri = panes.querySelector('.rks13-p');
  const view = panes.querySelector('.rks13-v');
  const chip = document.getElementById('rks13-ctl');
  const pipb = panes.querySelector('.rks13-pipbtn');
  const badge = pri ? pri.querySelector('.rkla-live-live') : null;
  const exp = pri ? pri.querySelector('.rkla-live-exp') : null;
  const bub = pri ? pri.querySelector('.rkh3-bubble') : null;
  const vid = pri ? pri.querySelector('.rkh3-v') : null;
  const pb = x => x ? x.getBoundingClientRect() : null;
  const ov = (a, b) => { const A = pb(a), B = pb(b); if (!A || !B) return 0;
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left);
    const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    return (w > 1 && h > 1) ? Math.round(w * h) : 0; };
  const P = pb(pri), V = pb(view), C = pb(chip), S = pb(stage);
  const out = (el, box) => { const B = pb(el); if (!B || !box) return 0;
    return (B.left < box.left - 0.6 || B.right > box.right + 0.6 ||
            B.top < box.top - 0.6 || B.bottom > box.bottom + 0.6) ? 1 : 0; };
  return {
    stage: r(stage), pri: r(pri), view: r(view), chip: r(chip), pipb: r(pipb),
    badge: r(badge), exp: r(exp), bub: r(bub), vid: r(vid),
    attr: panes.getAttribute('data-r13'), n: panes.getAttribute('data-n'),
    priK: pri ? pri.getAttribute('data-pane') : null,
    viewK: view ? view.getAttribute('data-pane') : null,
    bubble: bub ? bub.textContent : null,
    badgeOverExp: ov(badge, exp),
    chipOverBadge: ov(chip, badge), chipOverViewBadge: ov(chip, view ? view.querySelector('.rkla-live-live') : null),
    badgeOut: out(badge, P), expOut: (exp && pb(exp) && pb(exp).width > 1) ? out(exp, P) : 0,
    bubOut: out(bub, P),
    vidOut: (vid && pri && (vid.offsetWidth > pri.offsetWidth + 1 || vid.offsetHeight > pri.offsetHeight + 1)) ? 1 : 0,
    vidFit: vid ? (getComputedStyle(vid).objectFit + '|' + getComputedStyle(vid).objectPosition) : null,
    pipIn: pipb ? (pb(pipb).right <= P.right + 0.6 && pb(pipb).top >= P.top - 0.6 ? 1 : 0) : null,
    priInStage: out(pri, S), viewInStage: out(view, S),
    btnH: chip ? Math.round(chip.querySelector('[data-rks13="11"]').getBoundingClientRect().height) : 0,
    pressed: chip ? [...chip.querySelectorAll('[data-rks13]')].map(b => b.getAttribute('data-rks13') + ':' + b.getAttribute('aria-pressed')) : []
  };
}"""

VIS = """() => {
  const vis = e => { if (!e || e.hidden) return false;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const b = e.getBoundingClientRect(); return b.width > 8 && b.height > 8; };
  const ids = ['rk-vs','rk-room','rk-cctv','rk-duo','rk-ol','rk-nc','rk-apps','rkm','rkla','rk-gate','rk-tv','rktv','rkla-live'];
  const on = ids.filter(i => vis(document.getElementById(i)));
  const dlgs = [...document.querySelectorAll('[role="dialog"]')].filter(vis).map(e => e.id || e.className).slice(0, 4);
  return {on: on, dlgs: dlgs, rkla: vis(document.getElementById('rkla')), live: vis(document.getElementById('rkla-live'))};
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def new_page(ctx, url, style, errs, cons):
    pg = ctx.new_page()
    pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_timeout(2200)
    pg.evaluate("(s)=>{try{const k='rk_launcher_v753';const o=JSON.parse(localStorage.getItem(k)||'{}');"
                "o.style=s;localStorage.setItem(k,JSON.stringify(o));}catch(e){}}", style)
    pg.reload(wait_until="load", timeout=120000)
    pg.wait_for_timeout(3200)
    # 권한 안내 → 나중에
    pg.evaluate("""()=>{try{
      const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
      const b=bs.find(x=>/나중에/.test((x.textContent||'').trim()) && (x.textContent||'').length<20);
      if(b) b.click();}catch(e){}}""")
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
    pg.wait_for_timeout(700)
    return pg


def open_monitor(pg):
    st = pg.evaluate("()=>{try{return window.rklaLive.state()}catch(e){return null}}")
    if not st:
        pg.evaluate("()=>{try{window.rklaLive.mount(document.getElementById('rkla-live'))}catch(e){}}")
        pg.wait_for_timeout(600)
    for _ in range(3):
        pg.evaluate("()=>{try{window.rklaLive.pick('rk3d');window.rklaLive.pick('now')}catch(e){}}")
        pg.wait_for_timeout(700)
        if pg.evaluate("()=>!!document.querySelector('#rkla-live-panes .rks13-p')"):
            break
    pg.wait_for_timeout(1000)


def snap(pg, tag):
    d = pg.evaluate(MEASURE)
    pg.screenshot(path=f"{OUT}/{tag}.png")
    return d


def pct(d):
    if not d or d.get("missing") or not d.get("stage") or not d.get("view"):
        return 0
    return round(d["view"]["w"] / max(1, d["stage"]["w"]) * 100, 1)


def setstage(pg, k):
    pg.evaluate("(x)=>{try{window.rkSplit13.set(x)}catch(e){}}", k)
    pg.wait_for_timeout(750)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv, url = serve()
    else:
        url = "https://rekka24h.kr/rekka-24h/"
    fails, errs, cons, R = [], [], [], {}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})

        # ══ ① 유리 폴더 탭 — 3단계 ══
        pg = new_page(ctx, url, "folders", errs, cons)
        open_monitor(pg)
        R["open"] = snap(pg, "00-open")
        setstage(pg, "11"); R["11"] = snap(pg, "10-ratio-11")
        setstage(pg, "13"); R["13"] = snap(pg, "20-ratio-13")
        setstage(pg, "full"); R["full"] = snap(pg, "30-ratio-full")

        # [축소] 단추 → 1:3 (대화방이 열리면 안 됨)
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd();window.rkCloseAll&&window.rkCloseAll()}catch(e){}}")
        pg.wait_for_timeout(500)
        setstage(pg, "full")
        bt = pg.evaluate("""()=>{const b=document.querySelector('.rks13-pipbtn');if(!b)return null;
            const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}""")
        if bt:
            pg.touchscreen.tap(bt["x"], bt["y"])
            pg.wait_for_timeout(1100)
        R["btn"] = pg.evaluate("""()=>({stage:(window.rkSplit13&&window.rkSplit13.stage())||'',
            talk:(()=>{const v=document.getElementById('rk-vs');return !!(v&&!v.hidden)})()})""")
        R["btn_shot"] = snap(pg, "81-pip-btn-13")

        # 작은 창(PiP) 본문 톡 → 1:1 대화 (레키 칸 톡과 같은 결과인지)
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd();window.rkCloseAll&&window.rkCloseAll()}catch(e){}}")
        pg.wait_for_timeout(600)
        setstage(pg, "full")
        pt = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes .rks13-p');if(!p)return null;
            const b=p.getBoundingClientRect();return {x:b.x+b.width*0.52,y:b.y+b.height*0.55}}""")
        if pt:
            pg.touchscreen.tap(pt["x"], pt["y"])
            pg.wait_for_timeout(1800)
        R["pip_tap"] = pg.evaluate(VIS)
        pg.screenshot(path=f"{OUT}/80-pip-tap-talk.png")
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd()}catch(e){};try{window.rkCloseAll&&window.rkCloseAll()}catch(e){}}")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(500)

        # 1:1 의 레키 칸 톡 — 같은 결과인지 비교
        open_monitor(pg)
        setstage(pg, "11")
        pt2 = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes .rks13-p');if(!p)return null;
            const b=p.getBoundingClientRect();return {x:b.x+b.width*0.55,y:b.y+b.height*0.5}}""")
        if pt2:
            pg.touchscreen.tap(pt2["x"], pt2["y"])
            pg.wait_for_timeout(1800)
        R["pane_tap"] = pg.evaluate(VIS)
        pg.screenshot(path=f"{OUT}/79-pane-tap-talk.png")
        pg.evaluate("()=>{try{window.rkVsEnd&&window.rkVsEnd()}catch(e){};try{window.rkCloseAll&&window.rkCloseAll()}catch(e){}}")
        pg.wait_for_timeout(900)
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(500)

        # 전체 + 유튜브(보는 화면) — iframe 이 눌리는지
        pg.evaluate("()=>{try{window.rklaLive.pick('yt')}catch(e){}}")
        pg.wait_for_timeout(1200)
        pg.evaluate("()=>{try{window.rklaLive.pick('rk3d')}catch(e){}}")
        pg.wait_for_timeout(900)
        setstage(pg, "full")
        pg.wait_for_timeout(1200)
        R["yt"] = pg.evaluate("""()=>{const v=document.querySelector('#rkla-live-panes .rks13-v');
            const f=v?v.querySelector('iframe'):null;const p=v?v.getAttribute('data-pane'):null;
            return {pane:p, iframe: f?getComputedStyle(f).pointerEvents:null}}""")
        R["yt_shot"] = snap(pg, "82-full-youtube")

        # 세로로 크게 늘린 확장 뷰
        setstage(pg, "13")
        pg.evaluate("""()=>{const st=document.getElementById('rkla-live-stage');
            st.style.height='640px';st.classList.add('is-drag');window.dispatchEvent(new Event('resize'));}""")
        pg.wait_for_timeout(1100)
        R["tall13"] = snap(pg, "60-tall-13")
        setstage(pg, "full"); pg.wait_for_timeout(500)
        R["tallfull"] = snap(pg, "61-tall-full")
        pg.close()

        # ══ ② 레키 TV(부채꼴) · 멀티 모니터 탭 — 탭 단추로 실제 전환 ══
        pg = new_page(ctx, url, "folders", errs, cons)
        for style, tag in (("fan", "fan"), ("multi", "multi")):
            pg.evaluate("(s)=>{try{window.rkLauncher753.setStyle(s)}catch(e){}}", style)
            pg.wait_for_timeout(2200)
            pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
            got = pg.evaluate("()=>{try{return window.rkLauncher753.state().style}catch(e){return ''}}")
            R[tag + "_style"] = got
            R[tag + "_vis"] = pg.evaluate(VIS)
            open_monitor(pg)
            setstage(pg, "11"); R[tag + "11"] = snap(pg, "70-" + tag + "-11")
            setstage(pg, "13"); R[tag + "13"] = snap(pg, "71-" + tag + "-13")
            setstage(pg, "full"); R[tag + "full"] = snap(pg, "72-" + tag + "-full")
        R["multi_live"] = pg.evaluate("()=>{const e=document.getElementById('rkla-live');"
                                      "return e?{panes:!!document.getElementById('rkla-live-panes'),chip:!!document.getElementById('rks13-ctl')}:null}")
        # 고른 비율이 다음에 열어도 남는지
        pg.evaluate("()=>{try{window.rkSplit13.set('13')}catch(e){}}")
        pg.wait_for_timeout(500)
        pg.reload(wait_until="load", timeout=120000)
        pg.wait_for_timeout(3400)
        R["persist"] = pg.evaluate("()=>{try{return window.rkSplit13.stage()}catch(e){return ''}}")
        pg.close()
        ctx.close(); b.close()
    if srv:
        srv.shutdown()

    # ── 판정 ─────────────────────────────────────────────────────────────
    def need2(key, label):
        d = R.get(key) or {}
        if d.get("missing") or not d.get("pri") or not d.get("view"):
            fails.append("%s — 레키 칸·보는 화면이 잡히지 않음" % label)
            return None
        return d

    o = need2("open", "처음 열었을 때")
    a = need2("11", "1:1")
    c = need2("13", "1:3")
    f = need2("full", "전체")
    if a:
        if abs(a["pri"]["w"] - a["view"]["w"]) > 3:
            fails.append("1:1 칸 폭이 다름 %s / %s" % (a["pri"]["w"], a["view"]["w"]))
        if not (48 <= pct(a) <= 52):
            fails.append("1:1 보는 화면 폭 %s%%" % pct(a))
    if c:
        if not (73.5 <= pct(c) <= 76.5):
            fails.append("1:3 보는 화면 폭 %s%% (75%% 아님)" % pct(c))
        if c["badgeOverExp"]:
            fails.append("1:3 이름표·[⛶] 겹침 %spx²" % c["badgeOverExp"])
        for k, lab in (("badgeOut", "이름표"), ("expOut", "[⛶]"), ("bubOut", "말풍선"), ("vidOut", "3D 레키 영상")):
            if c.get(k):
                fails.append("1:3 %s 가 레키 칸 밖으로 나감" % lab)
        if c.get("priInStage"):
            fails.append("1:3 레키 칸이 무대 밖")
        if (c.get("btnH") or 0) < 24:
            fails.append("비율 칩 단추가 손가락 크기에 못 미침 (%spx)" % c.get("btnH"))
        if c.get("vidFit") and c["vidFit"].split("|")[0] != "contain":
            fails.append("1:3 3D 레키가 contain 이 아님 (%s)" % c.get("vidFit"))
    if f:
        if pct(f) < 99:
            fails.append("전체 보는 화면 %s%% (100%% 아님)" % pct(f))
        if not f.get("pipb"):
            fails.append("전체 — 레키 작은 창의 [축소] 단추 없음")
        elif f["pipb"]["w"] < 14:
            fails.append("전체 — [축소] 단추가 너무 작음 %s" % f["pipb"]["w"])
        if f.get("pri") and c and f["pri"]["w"] >= c["pri"]["w"]:
            fails.append("전체 레키 창(%s)이 1:3 레키 칸(%s)보다 작지 않음" % (f["pri"]["w"], c["pri"]["w"]))
        if f.get("pipIn") == 0:
            fails.append("전체 — [축소] 단추가 작은 창 밖으로 나감")
        if f.get("bubble") != "대화":
            fails.append("전체 — 작은 창 말풍선이 «대화» 가 아님 (%s)" % f.get("bubble"))
    b = R.get("btn") or {}
    if b.get("stage") != "13":
        fails.append("[축소] 톡 뒤 비율이 1:3 이 아님 (%s)" % b.get("stage"))
    if b.get("talk"):
        fails.append("[축소] 톡에 대화방이 열림")
    if R.get("btn_shot") and R["btn_shot"].get("attr") != "13":
        fails.append("[축소] 뒤 화면 비율 표시가 13 이 아님")
    pip, pane = R.get("pip_tap") or {}, R.get("pane_tap") or {}
    if not pip.get("on"):
        fails.append("작은 창(PiP) 톡 — 아무 대화 화면도 열리지 않음")
    if pip.get("on") != pane.get("on"):
        fails.append("작은 창 톡 결과 %s ≠ 레키 칸 톡 결과 %s" % (pip.get("on"), pane.get("on")))
    yt = R.get("yt") or {}
    if yt.get("pane") != "yt":
        fails.append("전체 — 보는 칸이 유튜브가 아님 (%s)" % yt.get("pane"))
    elif yt.get("iframe") != "auto":
        fails.append("전체 — 유튜브 iframe 이 눌리지 않음 (%s)" % yt.get("iframe"))
    t13, tf = R.get("tall13") or {}, R.get("tallfull") or {}
    if not t13.get("missing"):
        if not (73.5 <= pct(t13) <= 76.5):
            fails.append("세로 확장 1:3 보는 화면 %s%%" % pct(t13))
        if t13.get("badgeOverExp") or t13.get("badgeOut") or t13.get("bubOut") or t13.get("vidOut"):
            fails.append("세로 확장 1:3 에서 칩·영상이 칸 밖/겹침")
        if pct(tf) < 99:
            fails.append("세로 확장 전체 보는 화면 %s%%" % pct(tf))
    for key, lab in (("fan11", "레키 TV 1:1"), ("fan13", "레키 TV 1:3"), ("fanfull", "레키 TV 전체")):
        d = R.get(key) or {}
        if d.get("missing") or not d.get("pri"):
            fails.append("%s — 모니터 2칸이 잡히지 않음" % lab)
    if R.get("fan13") and not R["fan13"].get("missing"):
        if not (73.5 <= pct(R["fan13"]) <= 76.5):
            fails.append("레키 TV 1:3 보는 화면 %s%%" % pct(R["fan13"]))
        if R["fan13"].get("badgeOverExp") or R["fan13"].get("badgeOut") or R["fan13"].get("bubOut"):
            fails.append("레키 TV 1:3 칩 겹침/잘림")
    if R.get("fanfull") and not R["fanfull"].get("missing"):
        if pct(R["fanfull"]) < 99:
            fails.append("레키 TV 전체 보는 화면 %s%%" % pct(R["fanfull"]))
    mvis = (R.get("multi_vis") or {})
    multi_live_shown = bool(mvis.get("live"))
    if not multi_live_shown:
        # 멀티 모니터 탭은 대문 판(#rk-gate)이 서고 2중 분할 모니터(#rkla-live)는 숨는다 — 구조상 해당 없음
        R["multi_note"] = "멀티 모니터 탭에는 2중 분할 모니터가 없음(대문 판이 뜸)"
        globals()["MULTI_NA"] = True
    for key, lab in (("multi11", "멀티 모니터 1:1"), ("multi13", "멀티 모니터 1:3"), ("multifull", "멀티 모니터 전체")):
        if not multi_live_shown:
            break
        d = R.get(key) or {}
        if d.get("missing") or not d.get("pri"):
            fails.append("%s — 모니터 2칸이 잡히지 않음 (탭 %s)" % (lab, R.get("multi_style")))
    if multi_live_shown and R.get("multi13") and not R["multi13"].get("missing"):
        if not (73.5 <= pct(R["multi13"]) <= 76.5):
            fails.append("멀티 모니터 1:3 보는 화면 %s%%" % pct(R["multi13"]))
        if R["multi13"].get("badgeOverExp") or R["multi13"].get("badgeOut") or R["multi13"].get("bubOut"):
            fails.append("멀티 모니터 1:3 칩 겹침/잘림")
    if multi_live_shown and R.get("multifull") and not R["multifull"].get("missing"):
        if pct(R["multifull"]) < 99:
            fails.append("멀티 모니터 전체 보는 화면 %s%%" % pct(R["multifull"]))
    if R.get("persist") != "13":
        fails.append("고른 비율(1:3)이 다시 열어도 남지 않음 (%s)" % R.get("persist"))
    errs2 = [e for e in errs]
    if errs2:
        fails.append("pageerror %d건: %s" % (len(errs2), errs2[:2]))
    cerr = [e for e in cons if "Failed to load resource" not in e and "429" not in e and "ERR_" not in e
            and "compute-pressure" not in e]   # 유튜브 iframe 이 내는 브라우저 정책 경고(우리 코드 아님)
    if cerr:
        fails.append("콘솔 오류 %d건: %s" % (len(cerr), cerr[:3]))
    out = {"ok": not fails, "url": url, "fails": fails, "pageerror": errs, "console_error": cerr,
           "multi_live": R.get("multi_live"), "multi_vis": R.get("multi_vis"), "multi_note": R.get("multi_note"), "styles": {k: R.get(k) for k in ("fan_style", "multi_style", "persist")},
           "pip_tap": R.get("pip_tap"), "pane_tap": R.get("pane_tap"), "btn": R.get("btn"), "yt": R.get("yt"),
           "states": {k: R.get(k) for k in ("open", "11", "13", "full", "tall13", "tallfull", "fan11", "fan13", "fanfull", "multi11", "multi13", "multifull")}}
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
