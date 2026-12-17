#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 실서버 검증 — 모바일 393×852 · PC 1280×800.
   · 우상단 비율칩 · 세로 크기 막대 없음 · 3탭 파스텔 테두리
   · 방별 기본 모듈(회전·네이버) · 바둑판 2→4→6→8 · 두 손가락 핀치 · 꾹 눌러 자리 교환
   · 상단 바 쓸어내리기 부채꼴 독 · 멀티 전국 관제 1:2·1:4 · 1:1 대화방 60초 유지
   · pageerror / console error 0
"""
import json, os, sys

OUT = "/workspace/shots/v786"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/?v=786&cb=%d" % os.getpid()

TOUCHLIB = """() => {
  window.__tch = function (el, type, pts) {
    var ts = pts.map(function (p, i) {
      return new Touch({ identifier: 200 + i, target: el, clientX: p[0], clientY: p[1],
        pageX: p[0] + scrollX, pageY: p[1] + scrollY, screenX: p[0], screenY: p[1] });
    });
    el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true,
      touches: (type === 'touchend' || type === 'touchcancel') ? [] : ts,
      targetTouches: (type === 'touchend' || type === 'touchcancel') ? [] : ts, changedTouches: ts }));
    return true;
  };
  window.__pinch = function (cx, cy, d0, d1, steps) {
    var el = document.getElementById('rkla-live');
    window.__tch(el, 'touchstart', [[cx - d0, cy], [cx + d0, cy]]);
    for (var i = 1; i <= steps; i++) { var d = d0 + (d1 - d0) * i / steps; window.__tch(el, 'touchmove', [[cx - d, cy], [cx + d, cy]]); }
    window.__tch(el, 'touchend', [[cx - d1, cy], [cx + d1, cy]]);
    return true;
  };
  window.__pressDrag = function (el, from, to, holdMs) {
    return new Promise(function (res) {
      window.__tch(el, 'touchstart', [from]);
      setTimeout(function () {
        var steps = 8, i = 0;
        var iv = setInterval(function () {
          i++;
          var p = [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps];
          window.__tch(el, 'touchmove', [p]);
          if (i >= steps) { clearInterval(iv); window.__tch(el, 'touchend', [p]); res(true); }
        }, 25);
      }, holdMs);
    });
  };
  window.__swipe = function (el, x, y, dy) {
    window.__tch(el, 'touchstart', [[x, y]]);
    for (var i = 1; i <= 6; i++) window.__tch(el, 'touchmove', [[x, y + dy * i / 6]]);
    window.__tch(el, 'touchend', [[x, y + dy]]);
    return true;
  };
  return 'ok';
}"""

CHK = """() => {
  const r = e => { if (!e) return null; const b = e.getBoundingClientRect();
    return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const chip = document.getElementById('rks13-ctl');
  const stage = document.getElementById('rkla-live-stage');
  return {
    ver: (()=>{try{return window.RKUX786.version}catch(e){return null}})(),
    tabs: [...document.querySelectorAll('.rkla-switch .rkla-sw-btn')].map(b=>({k:b.getAttribute('data-style'),
      on:b.classList.contains('on'), border:getComputedStyle(b).borderColor})),
    chip: chip ? r(chip) : null,
    chipFromRight: chip ? Math.round(innerWidth - chip.getBoundingClientRect().right) : null,
    sizebar: !!document.querySelector('#rkla-live .rkla-sizebar'),
    stage: r(stage),
    panes: [...document.querySelectorAll('#rkla-live-panes > .rkla-live-pane')].filter(p=>!p.hidden).map(p=>p.getAttribute('data-pane')),
    grid: window.RKUX786.grid(), room: window.RKUX786.room(),
    gridBox: r(document.getElementById('rkux-grid')),
    cells: [...document.querySelectorAll('#rkux-grid .rkux-cell')].map(c=>c.getAttribute('data-uxk')),
    dock: (()=>{const d=document.getElementById('rkux-dock'); return d? {on:d.classList.contains('on'), n:d.querySelectorAll('.rkux-win').length}:null})(),
    multi: (()=>{const m=document.getElementById('rkux-multi'); return m? {mx:m.getAttribute('data-mx'), cells:[...m.querySelectorAll('.mx-cell')].map(c=>c.getAttribute('data-uxk')), box:r(m)}:null})(),
    h: window.rklaLive && window.rklaLive.state ? window.rklaLive.state().h : null
  };
}"""


def boot(pg):
    pg.wait_for_timeout(3200)
    pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
      const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
    pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
    pg.wait_for_timeout(1600)


def main():
    errs, cons, R = [], [], {}
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        # ══ 모바일 ══
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation"], service_workers="block",
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append("M:" + str(e)))
        pg.on("console", lambda m: cons.append("M:" + m.text) if m.type == "error" else None)
        pg.goto(URL, wait_until="load", timeout=120000)
        boot(pg)
        pg.evaluate(TOUCHLIB)
        R["m0"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/50-live-m-2split.png")

        # 핀치 2회 → 4 · 6칸
        st = R["m0"]["stage"]
        cx, cy = st[0] + st[2] / 2, st[1] + st[3] * 0.42
        pg.evaluate("([a,b])=>window.__pinch(a,b,95,45,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["m4"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/51-live-m-grid4.png")
        pg.evaluate("([a,b])=>window.__pinch(a,b,95,45,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["m6"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/52-live-m-grid6.png")
        pg.evaluate("([a,b])=>window.__pinch(a,b,95,45,6)", [cx, cy])
        pg.wait_for_timeout(900)
        R["m8"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/53-live-m-grid8.png")

        # 바둑판 내리고 꾹 눌러 자리 교환
        pg.evaluate("()=>{try{window.rklaLive.height(208)}catch(e){}}")
        pg.wait_for_timeout(1100)
        R["mbefore"] = pg.evaluate("()=>window.rklaLive.state().order")
        a = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-slot="0"]');
            const b=p.getBoundingClientRect();return [b.x+b.width/2, b.y+42];}""")
        c = pg.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-slot="1"]');
            const b=p.getBoundingClientRect();return [b.x+b.width/2, b.y+b.height/2];}""")
        pg.evaluate("([f,t])=>{const p=document.querySelector('#rkla-live-panes > .rkla-live-pane[data-slot=\"0\"]');"
                    "return window.__pressDrag(p, f, t, 620);}", [a, c])
        pg.wait_for_timeout(800)
        R["mafter"] = pg.evaluate("()=>window.rklaLive.state().order")
        R["msaved"] = pg.evaluate("()=>localStorage.getItem('rkux-pane-order-v786')")
        pg.screenshot(path=f"{OUT}/54-live-m-swap.png")

        # 상단 바 쓸어내리기 → 독
        hd = pg.evaluate("()=>{const h=document.querySelector('#rkla-live .rkla-live-hd');const b=h.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}")
        pg.evaluate("([x,y])=>window.__swipe(document.querySelector('#rkla-live .rkla-live-hd'), x, y, 95)",
                    [hd[0] + hd[2] * 0.3, hd[1] + hd[3] * 0.5])
        pg.wait_for_timeout(700)
        R["mdock"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/55-live-m-dock.png")
        pg.evaluate("()=>{const d=document.getElementById('rkux-dock'); if(d) d.classList.remove('on');}")

        # 레키 TV 탭 · 멀티 탭
        pg.evaluate("()=>{try{window.rkLauncher753.setStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(2600)
        pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
        pg.wait_for_timeout(900)
        R["mfan"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/56-live-m-fan.png")
        pg.evaluate("()=>{try{window.rkLauncher753.setStyle('multi')}catch(e){}}")
        pg.wait_for_timeout(2600)
        R["mmulti"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/57-live-m-multi12.png")
        pg.evaluate("()=>{try{window.RKUX786.multi(4)}catch(e){}}")
        pg.wait_for_timeout(1000)
        R["mmulti4"] = pg.evaluate(CHK)
        pg.screenshot(path=f"{OUT}/58-live-m-multi14.png")
        pg.close()

        # ══ 1:1 대화방 60초 유지 ══
        ctx3 = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                             locale="ko-KR", permissions=["geolocation"], service_workers="block",
                             geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg3 = ctx3.new_page()
        pg3.on("pageerror", lambda e: errs.append("R:" + str(e)))
        pg3.goto(URL, wait_until="load", timeout=120000)
        boot(pg3)
        pg3.evaluate("()=>{try{window.rklaLive.setOrder(['rk3d','now'])}catch(e){}}")
        pg3.wait_for_timeout(900)
        box = pg3.evaluate("""()=>{const p=document.querySelector('#rkla-live-panes [data-pane="rk3d"]');
            if(!p) return null; const r=p.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height*0.55];}""")
        if box:
            pg3.touchscreen.tap(box[0], box[1])
        pg3.wait_for_timeout(2600)
        pg3.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
          const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
        pg3.wait_for_timeout(1200)
        roomBad = 0
        samples = []
        for i in range(13):          # 0~60초
            s = pg3.evaluate("""()=>{const vs=document.getElementById('rk-vs');
              if(!vs) return null; const w=document.getElementById('vs-wall');
              const t=vs.querySelector('.vs-talk'), sc=vs.querySelector('.vs-scroll');
              const rb=e=>e?Math.round(e.getBoundingClientRect().height):0;
              return {open:!vs.hidden&&vs.classList.contains('on'), mode:vs.getAttribute('data-rk3mode'),
                wall: w?getComputedStyle(w).display:null, talk: rb(t), scroll: rb(sc),
                st:(document.getElementById('vs-status')||{}).textContent||''};}""")
            samples.append({"t": i * 5, **(s or {})})
            if s and s.get("open") and (s["talk"] < 60 or s["scroll"] < 80 or s["wall"] == "none"):
                roomBad += 1
            if i in (1, 5, 11):
                pg3.screenshot(path=f"{OUT}/60-live-room-{i*5}s.png")
            pg3.wait_for_timeout(5000)
        R["room"] = {"bad": roomBad, "last": samples[-1], "first": samples[0]}
        print("ROOM samples:")
        for s in samples:
            print("  ", json.dumps(s, ensure_ascii=False))
        pg3.close()

        # ══ PC 1280×800 ══
        ctx2 = b.new_context(viewport={"width": 1280, "height": 800}, is_mobile=False, has_touch=False,
                             locale="ko-KR", permissions=["geolocation"], service_workers="block",
                             geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg2 = ctx2.new_page()
        pg2.on("pageerror", lambda e: errs.append("P:" + str(e)))
        pg2.on("console", lambda m: cons.append("P:" + m.text) if m.type == "error" else None)
        pg2.goto(URL, wait_until="load", timeout=120000)
        boot(pg2)
        R["pc0"] = pg2.evaluate(CHK)
        pg2.screenshot(path=f"{OUT}/70-live-pc-2split.png")
        pg2.evaluate("()=>{try{window.rklaLive.height(560)}catch(e){}}")
        pg2.wait_for_timeout(1600)
        R["pcGrid"] = pg2.evaluate(CHK)
        pg2.screenshot(path=f"{OUT}/71-live-pc-grid.png")
        pg2.evaluate("()=>{try{window.rkLauncher753.setStyle('multi')}catch(e){}}")
        pg2.wait_for_timeout(2600)
        R["pcMulti"] = pg2.evaluate(CHK)
        pg2.screenshot(path=f"{OUT}/72-live-pc-multi.png")
        b.close()

    # ── 판정 ──
    def need(cond, msg):
        if not cond:
            fails.append(msg)

    m0 = R["m0"]
    need(m0["ver"] == "786", "RKUX786 이 실서버에 없음(버전 %s)" % m0["ver"])
    need(m0["chipFromRight"] is not None and m0["chipFromRight"] <= 22, "비율 칩이 우상단이 아님(오른쪽 여백 %s)" % m0["chipFromRight"])
    need(m0["sizebar"] is False, "화면 크기 세로 막대가 남아 있음")
    tab = {t["k"]: t for t in m0["tabs"]}
    PASTEL = {"folders": "110, 231, 183", "fan": "251, 207, 232", "multi": "191, 219, 254"}
    ACTIVE = {"folders": "16, 185, 129", "fan": "219, 39, 119", "multi": "37, 99, 235"}
    for k in ("folders", "fan", "multi"):
        want = ACTIVE[k] if tab[k]["on"] else PASTEL[k]
        need(want in tab[k]["border"], "%s 탭 테두리가 방 색이 아님 (%s)" % (k, tab[k]["border"]))
    need(len(m0["panes"]) == 2 and "rk3d" in m0["panes"], "기본 2분할(레키+모듈) 아님 %s" % m0["panes"])
    need(R["m4"]["grid"] == 4, "핀치 1회 뒤 4칸 아님 (%s)" % R["m4"]["grid"])
    need(R["m6"]["grid"] == 6, "핀치 2회 뒤 6칸 아님 (%s)" % R["m6"]["grid"])
    need(R["m8"]["grid"] == 8, "핀치 3회 뒤 8칸 아님 (%s)" % R["m8"]["grid"])
    need(R["mbefore"] != R["mafter"], "꾹 눌러 자리 교환 안 됨 (%s → %s)" % (R["mbefore"], R["mafter"]))
    need(R["msaved"] and "phone" in (R["msaved"] or ""), "자리 교환이 저장되지 않음")
    need(R["mdock"]["dock"] and R["mdock"]["dock"]["on"] and R["mdock"]["dock"]["n"] >= 2, "부채꼴 독이 안 열림 %s" % R["mdock"]["dock"])
    need(R["mfan"]["room"] == "fan" and len(R["mfan"]["panes"]) == 2, "레키 TV 탭 기본 화면 아님 %s" % R["mfan"]["panes"])
    need(R["mmulti"]["multi"] is not None, "멀티 탭 전국 관제 판 없음")
    need(R["mmulti4"]["multi"] and R["mmulti4"]["multi"]["mx"] == "4" and len(R["mmulti4"]["multi"]["cells"]) == 4, "1:4 보조 4칸 아님")
    need(R["room"]["bad"] == 0, "1:1 대화방이 60초 사이 무너짐 %d회 (%s)" % (R["room"]["bad"], R["room"]["last"]))
    need(R["pc0"]["grid"] == 0 and len(R["pc0"]["panes"]) == 2, "PC 기본 2분할 아님")
    need(R["pcGrid"]["grid"] >= 6, "PC 넓게 늘렸을 때 다열 상황판 아님 (%s칸)" % R["pcGrid"]["grid"])
    need(R["pcMulti"]["multi"] is not None, "PC 멀티 탭 관제 판 없음")
    cerr = [c for c in cons if "Failed to load resource" not in c and "429" not in c and "ERR_" not in c
            and "compute-pressure" not in c]
    need(not errs, "pageerror %d건: %s" % (len(errs), errs[:3]))
    need(not cerr, "콘솔 오류 %d건: %s" % (len(cerr), cerr[:3]))

    print("\n== RESULT ==")
    print(json.dumps({"ok": not fails, "fails": fails, "errs": errs[:5], "cons": cerr[:5],
                      "summary": {k: (v if k not in ("m0", "m4", "m6", "m8", "mfan", "mmulti", "mmulti4", "pc0", "pcGrid", "pcMulti") else {"grid": v["grid"], "room": v["room"], "panes": v["panes"]})
                                  for k, v in R.items()}},
                     ensure_ascii=False, indent=1))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
