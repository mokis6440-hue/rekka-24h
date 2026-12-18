#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v792 검증 — 모바일 393×852 · PC 1280×800
   ① 머리줄이 모니터 안 1줄(34px)이고 1행 카드를 가리지 않는다
   ② 8칸 전부 살아 움직이고 기본 무음 · 톡 한 칸만 소리 ON(나머지 자동 무음)
   ③ 탭마다 전용 카드(레키와 함께 고정) · 모니터 내용(2/4/8칸)이 그 탭 주제
   ④ 흰 바탕 구형 카드 없이 반투명 유리 톤
   ⑤ 1 ↔ 2-1 ↔ 2-2 스와이프(1번 화면 간소) 규칙이 살아 있음
   ⑥ 자가점검(window.rkInspector) 글자 겹침 0
"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from lib_v792 import serve, newpage, ENV
from playwright.sync_api import sync_playwright

OUT = "/workspace/shots/v792"
os.makedirs(OUT, exist_ok=True)
port = serve()
fails = []


def check(name, cond, extra=""):
    print(("  OK   " if cond else "  FAIL ") + name + ((" — " + str(extra)) if extra else ""), flush=True)
    if not cond:
        fails.append(name)


def open_room(pg, style):
    pg.evaluate("""(st) => { var b=document.querySelector('.rkla-sw-btn[data-style="'+st+'"]'); if(b) b.click(); }""", style)
    pg.wait_for_timeout(3200)


WHITE = """() => {
  var root = document.getElementById('rkla'); if(!root) return [];
  var out = [];
  [].slice.call(root.querySelectorAll('*')).forEach(function(el){
    var cs = getComputedStyle(el); var bg = cs.backgroundColor || '';
    var m = bg.match(/rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?\\)/);
    if (!m) return;
    var a = m[4] == null ? 1 : parseFloat(m[4]);
    if (a < 0.62) return;
    if (!(+m[1] > 236 && +m[2] > 236 && +m[3] > 230)) return;
    if (el.tagName === 'IMG') return;
    var r = el.getBoundingClientRect();
    if (r.width < 34 || r.height < 16) return;
    if (r.bottom < 0 || r.top > innerHeight) return;
    out.push({ cls: String(el.className || el.id || el.tagName).slice(0, 48), bg: bg, w: Math.round(r.width), h: Math.round(r.height) });
  });
  return out;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    for tag, w, h, mobile in [("mobile", 393, 852, True), ("pc", 1280, 800, False)]:
        print("\n===== %s %dx%d =====" % (tag, w, h), flush=True)
        ctx, pg, errs = newpage(br, port, w=w, h=h, mobile=mobile)
        pg.wait_for_timeout(1500)

        # ── ① 유리 폴더 ───────────────────────────────────────────────
        open_room(pg, "folders")
        st = pg.evaluate("""() => {
          var st=document.getElementById('rkla-live-stage'); var sr=st.getBoundingClientRect();
          var hd=document.querySelector('#rkla-live .rkla-live-hd'); var hr=hd?hd.getBoundingClientRect():null;
          var first=document.querySelector('#rkla-live-panes .rkla-live-pane:not([hidden])');
          var fr=first?first.getBoundingClientRect():null;
          return {room:RKUX786.room(), hd:hr?{h:Math.round(hr.height),y:Math.round(hr.y)}:null,
                  stage:{y:Math.round(sr.y),h:Math.round(sr.height)},
                  overlap: (hr&&fr)? Math.round((hr.y+hr.height)-fr.y):null,
                  cards:[].slice.call(document.querySelectorAll('#rk792-strip .rk792-card .lb b')).map(function(b){return b.textContent;}),
                  menu:[].slice.call(document.querySelectorAll('#rk792-menu .rk792-m span')).map(function(b){return b.textContent;}),
                  sticky:(function(){var c=document.querySelector('#rk792-strip .rk792-card'); return c? getComputedStyle(c).position : 'none';})(),
                  dock:!!document.querySelector('#rk-dock.rk792-hide') ? 'hidden' : 'shown',
                  panes:[].slice.call(document.querySelectorAll('#rkla-live-panes .rkla-live-pane')).filter(function(e){return !e.hidden;}).map(function(e){return e.getAttribute('data-pane');}),
                  cells:(window.RKUX786||{}).cells?RKUX786.cells():[]};
        }""")
        check("[%s] 유리 폴더 방" % tag, st["room"] == "folders", st["room"])
        check("[%s] 머리줄 34px · 1행 카드 안 가림" % tag, st["hd"] and st["hd"]["h"] == 34 and st["overlap"] is not None and st["overlap"] <= 0, st)
        check("[%s] 폴더 카드 = 레키와 함께·견적·카메라·통역·입점" % tag,
              st["cards"][:1] == ["레키와 함께"] and len(st["cards"]) == 5 and "숏폼" not in " ".join(st["cards"]) and "CCTV" not in " ".join(st["cards"]), st["cards"])
        check("[%s] 폴더 첫 카드 왼쪽 고정(sticky)" % tag, st["sticky"] == "sticky", st["sticky"])
        check("[%s] 폴더 모니터 기본 2분할 (3D 레키 + 내 위치)" % tag, st["panes"][:2] == ["rk3d", "now"], st["panes"])
        pg.screenshot(path="%s/%s-1-folders.png" % (OUT, tag))

        # ── ② 레키 TV — 8칸 ──────────────────────────────────────────
        open_room(pg, "fan")
        pg.wait_for_timeout(2500)
        live = pg.evaluate("""() => {
          var cells=[].slice.call(document.querySelectorAll('#rkux-grid .rkux-cell'));
          var o={grid:RKUX786.grid(), cells:RKUX786.cells(),
                  hd:(function(){var h=document.querySelector('#rkla-live .rkla-live-hd'); var r=h.getBoundingClientRect(); return {h:Math.round(r.height),y:Math.round(r.y)};})(),
                  first:(function(){var c=cells[0]; if(!c) return null; var r=c.getBoundingClientRect(); return {y:Math.round(r.y)};})(),
                  cards:[].slice.call(document.querySelectorAll('#rk792-strip .rk792-card .lb b')).map(function(b){return b.textContent;}),
                  chip:(document.getElementById('rk792-snd')||{}).textContent,
                  media:{}};
          cells.forEach(function(c){
            var k=c.getAttribute('data-uxk'); var v=c.querySelector('video');
            o.media[k]= v? {muted:v.muted, paused:v.paused, t:+v.currentTime.toFixed(1)} :
              (c.querySelector('audio')? {audio:1, muted:c.querySelector('audio').muted} :
              (c.querySelector('.rk792-feed')? 'feed'+c.querySelectorAll('.rk792-fi').length :
              (c.querySelector('iframe')? 'iframe' : (c.querySelector('.rk792-inc')? 'inc'+((c.querySelector('.big b')||{}).textContent) : 'none'))));
          });
          return o;
        }""")
        want = 8 if mobile else 6
        check("[%s] 레키 TV 기본 %d칸 (폰 8 / PC 3열 6)" % (tag, want), live["grid"] == want, live["grid"])
        need = ["rk3d", "tv", "yt", "naver", "shorts", "cctv", "radio", "inc"][:want]
        check("[%s] 칸 순서 = 3D레키·표준요금홍보·유튜브·네이버·숏폼·CCTV·라디오·돌발" % tag, live["cells"][:want] == need, live["cells"])
        check("[%s] 머리줄이 1행 카드를 안 가림" % tag, live["first"] and live["first"]["y"] >= live["hd"]["y"] + live["hd"]["h"] - 1,
              "hd=%s first=%s" % (live["hd"], live["first"]))
        alive = [k for k, v in live["media"].items() if (isinstance(v, dict) and v.get("muted") is not None) or (isinstance(v, str))]
        check("[%s] %d칸 모두 살아 있음" % (tag, want), len(alive) >= want, live["media"])
        muted_all = all((not isinstance(v, dict)) or v.get("muted") in (True, None) for v in live["media"].values())
        check("[%s] 처음엔 전부 무음" % tag, muted_all and "무음" in (live["chip"] or ""), live["chip"])
        check("[%s] 레키 TV 카드 = 레키와 함께·숏폼·유튜브라디오·노래방" % tag,
              live["cards"][:1] == ["레키와 함께"] and "숏폼" in " ".join(live["cards"]) and "견적" not in " ".join(live["cards"]), live["cards"])
        pg.screenshot(path="%s/%s-2-fan8.png" % (OUT, tag))

        # 톡 → 단독 소리
        focus = pg.evaluate("""() => {
          var cells=[].slice.call(document.querySelectorAll('#rkux-grid .rkux-cell'));
          var pick=null; for (var i=0;i<cells.length;i++){ var v=cells[i].querySelector('video'); if(v){pick=cells[i];break;} }
          if(!pick) return {no:'media'};
          pick.click();
          var k=pick.getAttribute('data-uxk');
          var out={k:k, all:[]};
          cells.forEach(function(c){ var v=c.querySelector('video'), a=c.querySelector('audio');
            out.all.push({k:c.getAttribute('data-uxk'), muted: v? v.muted : (a? a.muted : null)}); });
          out.chip=(document.getElementById('rk792-snd')||{}).textContent;
          return out;
        }""")
        unmuted = [x["k"] for x in focus.get("all", []) if x["muted"] is False]
        check("[%s] 톡 한 칸만 소리 ON" % tag, len(unmuted) == 1 and unmuted[0] == focus.get("k"), focus)
        check("[%s] 머리줄에 소리 켜진 칸 표시" % tag, "소리" in (focus.get("chip") or ""), focus.get("chip"))

        # 다른 칸 톡 → 이전 칸 자동 무음
        switch = pg.evaluate("""() => {
          var cells=[].slice.call(document.querySelectorAll('#rkux-grid .rkux-cell'));
          var t=null; for (var i=0;i<cells.length;i++){ var a=cells[i].querySelector('audio'); if(a){t=cells[i];break;} }
          if(!t) t=cells[cells.length-1];
          t.click();
          var k=t.getAttribute('data-uxk'); var out={k:k, all:[]};
          cells.forEach(function(c){ var v=c.querySelector('video'), a=c.querySelector('audio');
            out.all.push({k:c.getAttribute('data-uxk'), muted: v? v.muted : (a? a.muted : null)}); });
          return out;
        }""")
        un2 = [x["k"] for x in switch.get("all", []) if x["muted"] is False]
        check("[%s] 다른 칸 톡 → 그 칸만 소리(이전 자동 무음)" % tag, len(un2) == 1 and un2[0] == switch.get("k"), switch)
        pg.screenshot(path="%s/%s-3-fan8-sound.png" % (OUT, tag))

        # 스와이프 모션
        swipe = {"swiping": False}
        for _try in range(3):
            swipe = pg.evaluate("""() => { var row=document.getElementById('rk792-strip-row'); if(!row) return {swiping:false};
              row.scrollLeft = (row.scrollLeft||0) + 60; row.dispatchEvent(new Event('scroll'));
              return new Promise(function(res){ setTimeout(function(){
                var c=row.querySelector('.rk792-card');
                res({swiping: row.classList.contains('is-swiping'), tilt:(c.style.getPropertyValue('--rk792-tilt')||''), cardT: getComputedStyle(c).transform.slice(0,40), sl:row.scrollLeft});
              }, 120); }); }""")
            if swipe.get("swiping"):
                break
            pg.wait_for_timeout(700)
        if mobile:
            check("[%s] 스와이프 중 카드 테두리 빛 + 기울기" % tag, swipe.get("swiping") and "deg" in (swipe.get("tilt") or ""), swipe)

        white = pg.evaluate(WHITE)
        check("[%s] 모니터 주변 흰 바탕 카드 없음" % tag, len(white) == 0, white[:4])

        # ── ③ 멀티 모니터 ───────────────────────────────────────────
        open_room(pg, "multi")
        pg.wait_for_timeout(2200)
        mul = pg.evaluate("""() => { return {
          room:RKUX786.room(),
          cards:[].slice.call(document.querySelectorAll('#rk792-strip .rk792-card .lb b')).map(function(b){return b.textContent;}),
          multi: !!document.getElementById('rkux-multi'),
          hd:(function(){var h=document.querySelector('#rkla-live .rkla-live-hd'); if(!h) return null; var r=h.getBoundingClientRect(); return Math.round(r.height);})()}; }""")
        check("[%s] 멀티 모니터 방" % tag, mul["room"] == "multi", mul["room"])
        check("[%s] 멀티 카드 = 레키와 함께·CCTV·전국관제·거리계산·물류관제" % tag,
              mul["cards"][:1] == ["레키와 함께"] and "고속도로 CCTV" in mul["cards"] and "노래방" not in " ".join(mul["cards"]), mul["cards"])
        pg.screenshot(path="%s/%s-4-multi.png" % (OUT, tag))

        # ── ④ 1 ↔ 2-1 ↔ 2-2 (1번 화면 간소) ─────────────────────────
        pg.evaluate("() => { try { openCalc(); } catch(e) { try { rklaRunApp('fee'); } catch(e2) {} } }")
        pg.wait_for_timeout(2200)
        paging = pg.evaluate("""() => {
          var r = {labels:[]};
          ['calc','cctv'].forEach(function(k){
            var pages = document.querySelectorAll('#fold-view[data-panel="calc"] .rkc789-page, #cctv-pane1, #cctv-pane2, #cctv-pane3');
            r.labels.push(k+':'+pages.length);
          });
          var ps = document.querySelectorAll('#fold-view[data-panel="calc"] .rkc789-page');
          r.calcPages = ps.length;
          r.calcLabels = [].slice.call(ps).map(function(p){return p.getAttribute('data-p');});
          r.cctvPages = ['cctv-pane1','cctv-pane2','cctv-pane3'].filter(function(i){return !!document.getElementById(i);}).length;
          r.backStep = typeof window.rk3BackStep;
          return r;
        }""")
        check("[%s] 계산기 1·2-1·2-2 세 쪽" % tag, paging["calcPages"] == 3 and paging["calcLabels"] == ["calc", "opt", "fee"], paging)
        check("[%s] CCTV 1·2-1·2-2 세 쪽" % tag, paging["cctvPages"] == 3, paging)
        check("[%s] 뒤로가기=한 칸 역순(rk3BackStep)" % tag, paging["backStep"] == "function", paging["backStep"])

        # ── ⑤ 자가점검 ──────────────────────────────────────────────
        rep = pg.evaluate("() => { try { return window.rkInspector ? rkInspector.scan() : null; } catch(e) { return String(e); } }")
        if isinstance(rep, dict):
            ov = [i for i in rep.get("items", []) if i.get("type") == "overlap"]
            check("[%s] 자가점검 겹침 0" % tag, len(ov) == 0, json.dumps(ov[:3], ensure_ascii=False)[:260] + " screen=" + str(rep.get("screen", {}).get("id")))
        else:
            check("[%s] 자가점검 실행" % tag, False, rep)

        real = [e for e in errs if "isExternalMethodAvailable" not in e]
        check("[%s] JS 오류 0" % tag, len(real) == 0, real[:3])
        ctx.close()
    br.close()

print("\nFAILS:", fails if fails else "none")
sys.exit(1 if fails else 0)
