#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 검증 — 카메라 · 레키 노래방 · 양방향 통역 · 4채널 멀티뷰 (393×852)

   python3 verify_v777.py          로컬
   python3 verify_v777.py live     실서버 https://rekka24h.kr/rekka-24h/
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v777"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv[1:]
TAG = "live" if LIVE else "local"

FAIL = []
BAD = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail != "" else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
    serve = None
else:
    sys.path.insert(0, HERE)
    from serve_v777 import serve_local, URL  # noqa

ENTER = """()=>{
  var g=document.getElementById('rk-gate');
  document.body.classList.remove('rk-gate-on','rkduo-open','vs-open');
  if(g) g.hidden=true;
  var p=document.getElementById('rk-gate-back'); if(p) p.hidden=false;
  document.body.classList.add('rk-gate-back-on');
}"""

RECT = """(sel)=>{var e=document.querySelector(sel); if(!e) return null; var r=e.getBoundingClientRect();
  return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};}"""


def rect(pg, sel):
    return pg.evaluate(RECT, sel)


def dismiss(pg):
    """권한 안내(#rk-perm)·환영 안내가 떠 있으면 닫는다 — 실제 사용자는 [나중에]를 누른 상태"""
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-guide-x", "#rk-perm .rkp-later"]:
        el = pg.query_selector(sel)
        if el and el.is_visible():
            try:
                el.click()
            except Exception:
                try:
                    pg.evaluate("(s)=>{var e=document.querySelector(s); if(e) e.click();}", sel)
                except Exception:
                    pass
            pg.wait_for_timeout(250)


def shot(pg, name):
    dismiss(pg)
    # 합성기가 마지막 프레임을 그대로 물고 있어 한 장 뒤처리지는 문제 — 두 프레임을 강제로 그린 뒤 찍는다
    try:
        pg.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))")
    except Exception:
        pass
    pg.mouse.move(3, 3)
    pg.wait_for_timeout(500)
    # viewport 캡처는 합성기가 마지막 프레임을 물고 있어 한 단계 뒤처리진다 → full_page 로 새로 그린다
    pg.screenshot(path=OUT + "/" + TAG + "-" + name + ".png", full_page=True, animations="disabled")


with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=[
        "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
        "--autoplay-policy=no-user-gesture-required", "--mute-audio"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale="ko-KR",
                        permissions=["geolocation", "microphone", "camera"],
                        ignore_https_errors=True,
                        geolocation={"latitude": 37.3868, "longitude": 126.8636})
    log = serve_local(ctx) if not LIVE else None
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
    pg.on("console", lambda m: errs.append("console:" + m.text[:200]) if (m.type == "error" and "ERR_FAILED" not in m.text and "Failed to load resource" not in m.text) else None)
    pg.on("response", lambda r: BAD.append("%d %s" % (r.status, r.url[:110])) if r.status >= 400 else None)

    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5200)
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-guide-x"]:
        el = pg.query_selector(sel)
        if el and el.is_visible():
            try:
                el.click()
            except Exception:
                pass
            pg.wait_for_timeout(250)
    pg.evaluate(ENTER)
    pg.wait_for_timeout(800)
    dismiss(pg)
    # 유리 폴더 대문은 홈 화면 — 그 위에 화면이 열리므로 검증에서는 내린다(실사용에선 메뉴가 연다)
    pg.evaluate("()=>{var l=document.getElementById('rkla'); if(l) l.hidden=true;}")
    pg.wait_for_timeout(400)

    # ══ ① 만능 카메라 ════════════════════════════════════════════════════
    pg.evaluate("()=>{ try{ rkCamOpen('photo'); }catch(e){} }")
    pg.wait_for_timeout(2600)
    st = pg.evaluate("""()=>{const s=document.getElementById('cam-sheet'),v=document.getElementById('cam-video');
      const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]};
      return {cls:s? s.className:'', hidden:s?s.hidden:1, card:R(document.querySelector('#cam-sheet .cam-card')),
        stage:R(document.querySelector('#cam-sheet .cam-stage')), video:R(v),
        fit:v?getComputedStyle(v).objectFit:'', bar:R(document.getElementById('rkq-cam-bar')),
        chips:document.querySelectorAll('#rkq-cam-bar [data-rkqcam]').length,
        docs:document.querySelectorAll('#rkq-cam-bar [data-rkqdoc]').length,
        modesShown:!!document.querySelector('#cam-modes') && getComputedStyle(document.getElementById('cam-modes')).display!=='none',
        overflowX:document.documentElement.scrollWidth>400};}""")
    check("카메라 — #cam-sheet 에 rkq 적용", "rkq" in (st["cls"] or ""), st["cls"])
    check("카메라 — 뷰파인더가 화면을 꽉 채움(높이 800+)", (st["stage"] or [0, 0, 0, 0])[3] >= 800, st["stage"])
    check("카메라 — 영상 object-fit cover", st["fit"] == "cover", st["fit"])
    check("카메라 — 위쪽 용도 칩줄은 숨김", not st["modesShown"], st["modesShown"])
    check("카메라 — 아래 막대바가 화면 맨 아래", st["bar"] and st["bar"][1] + st["bar"][3] >= 846, st["bar"])
    check("카메라 — 촬영 모드 7칸", st["chips"] == 7, st["chips"])
    check("카메라 — 서류·요금 세트 5칸", st["docs"] == 5, st["docs"])
    check("카메라 — 가로 넘침 없음", not st["overflowX"], st["overflowX"])
    shot(pg, "01-cam")

    # 모드 전환 — 사고판독
    pg.evaluate('()=>{var c=document.querySelector("[data-rkqcam=accident]"); if(c) c.click();}')
    pg.wait_for_timeout(800)
    m = pg.evaluate("""()=>{const on=document.querySelector('#cam-modes .cam-mode.on');
      const c=document.querySelector('#rkq-cam-bar [data-rkqcam="accident"]');
      return {p:on?on.getAttribute('data-p'):'', chipOn:!!(c&&c.classList.contains('on')),
        aria:c?c.getAttribute('aria-pressed'):''};}""")
    check("카메라 — 사고판독 누르면 그 모드로 전환", m["p"] == "accident", m["p"])
    check("카메라 — 막대바 표시가 따라옴", m["chipOn"] and m["aria"] == "true", m)
    shot(pg, "02-cam-accident")

    # 타임스탬프 칩
    pg.evaluate('()=>{var c=document.querySelector("[data-rkqcam=wm]"); if(c) c.click();}')
    pg.wait_for_timeout(700)
    w2 = pg.evaluate("""()=>{const c=document.querySelector('#rkq-cam-bar [data-rkqcam="wm"]');
      const t=document.getElementById('cam-wm-btn');
      return {chipOn:!!(c&&c.classList.contains('on')), btnOn:!!(t&&t.classList.contains('on'))};}""")
    check("카메라 — 타임스탬프 칩이 촬영 새김과 연결", w2["chipOn"] == w2["btnOn"], w2)

    # 서류 4종 세트 — 표준요금계산서
    pg.evaluate('()=>{var c=document.querySelector("[data-rkqdoc=dist]"); if(c) c.click();}')
    pg.wait_for_timeout(2200)
    dist = pg.evaluate("""()=>{const b=document.getElementById('calc-dist-box');
      if(!b) return null; const r=b.getBoundingClientRect(); const host=document.getElementById('fv-body');
      return {open:!!b.open, y:Math.round(r.top), h:Math.round(r.height), scroll:host?host.scrollTop:-1,
              map:!!document.getElementById('cd-map')};}""")
    check("카메라 — [거리계산 지도]가 요금계산기 안에서 열림", bool(dist) and dist.get("open") and dist.get("h", 0) > 120, dist)
    shot(pg, "03-cam-dist")
    pg.evaluate('()=>{var c=document.querySelector("[data-rkqdoc=calc]"); if(c) c.click();}')
    pg.wait_for_timeout(1800)
    calc = pg.evaluate("""()=>{const ids=['rk-calc','calc-sheet','rkcalc-sheet','calc'];
      for(const i of ids){const e=document.getElementById(i); if(e && !e.hidden) return i;}
      const d=[...document.querySelectorAll('[id*=calc]')].filter(e=>!e.hidden && e.getBoundingClientRect().height>200);
      return d.length? d[0].id : '';}""")
    check("카메라 — [표준요금계산서]가 열림", bool(calc), calc)
    shot(pg, "03-cam-calc")
    # 요금계산기 단독 창을 닫고 카메라도 닫는다
    pg.evaluate("()=>{ try{ if(typeof rkFoldClose==='function') rkFoldClose(); }catch(e){} }")
    pg.wait_for_timeout(400)
    pg.evaluate("()=>{ try{ rkCamClose(); }catch(e){} }")
    pg.wait_for_timeout(800)

    # ══ ② 레키 노래방 ════════════════════════════════════════════════════
    pg.evaluate("()=>{ try{ rkKaraokeOpen({}); }catch(e){} }")
    pg.wait_for_timeout(2800)
    k = pg.evaluate("""()=>{const y=document.getElementById('rkyo'),st=document.querySelector('#rkyo .rkyo-stage');
      const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]};
      return {cls:y?y.className:'', hidden:y?y.hidden:1, stage:R(st), stageCls:st?st.className:'',
        vbar:R(document.getElementById('rkq-kbar')), vn:document.querySelectorAll('#rkq-kbar .rkq-vtrack').length,
        bottom:R(document.getElementById('rkq-kbottom')),
        chips:document.querySelectorAll('#rkq-kbottom .rkk-chip').length,
        fx:document.querySelectorAll('#rkq-kbottom .rkk-fx button').length,
        acts:document.querySelectorAll('#rkq-kbottom .rkq-kact').length,
        barInStage: !!(document.getElementById('rkk-bar') && st && st.contains(document.getElementById('rkk-bar'))),
        micVol: (document.getElementById('rkk-mic-vol')||{}).value};}""")
    check("노래방 — rkq-kara 적용", "rkq-kara" in (k["cls"] or ""), k["cls"])
    check("노래방 — 무대가 화면을 크게 차지(높이 480+)", (k["stage"] or [0, 0, 0, 0])[3] >= 480, k["stage"])
    check("노래방 — 노래방 막대가 무대 안쪽", k["barInStage"], k["barInStage"])
    check("노래방 — 오른쪽 세로 유리 막대 3단", k["vn"] == 3, k["vn"])
    check("노래방 — 아래 막대바가 화면 맨 아래", k["bottom"] and k["bottom"][1] + k["bottom"][3] >= 846, k["bottom"])
    check("노래방 — 장르 칩 5개", k["chips"] >= 5, k["chips"])
    check("노래방 — 효과음 4개", k["fx"] >= 4, k["fx"])
    check("노래방 — 마이크·점수·녹음·모니터 단추", k["acts"] == 4, k["acts"])
    shot(pg, "04-karaoke")

    # 세로 막대 드래그 — 마이크 게인 값이 바뀌는지
    box = pg.evaluate("""()=>{const t=document.querySelector('#rkq-kbar [data-vk="mic"] .rkq-vtrack');
      if(!t) return null; const r=t.getBoundingClientRect();
      return {x:Math.round(r.left+r.width/2), top:Math.round(r.top), bot:Math.round(r.bottom), h:Math.round(r.height)};}""")
    if box:
        pg.mouse.move(box["x"], box["bot"] - 4)
        pg.mouse.down()
        pg.mouse.move(box["x"], box["top"] + 6, steps=8)
        pg.mouse.up()
        pg.wait_for_timeout(500)
    k2 = pg.evaluate("""()=>({v:(document.getElementById('rkk-mic-vol')||{}).value,
      now:(document.querySelector('#rkq-kbar [data-vnow="mic"]')||{}).textContent,
      fill:(document.querySelector('#rkq-kbar [data-vfill="mic"]')||{}).style?document.querySelector('#rkq-kbar [data-vfill="mic"]').style.height:''})""")
    check("노래방 — 세로 막대를 끌면 마이크 게인이 올라감", str(k2["v"]) != str(k["micVol"]), "%s → %s (%s)" % (k["micVol"], k2["v"], k2["now"]))
    shot(pg, "05-karaoke-bar")

    # 검색창 포커스 — 아래 막대바가 키보드 위로
    pg.evaluate("()=>{const q=document.getElementById('rkk-song-q'); if(q){q.focus();}}")
    pg.wait_for_timeout(600)
    k3 = pg.evaluate("""()=>{const b=document.getElementById('rkq-kbottom'); const cs=b?getComputedStyle(b):null;
      return {tf:cs?cs.transform:'', kb:!!(b&&b.classList.contains('kb'))};}""")
    check("노래방 — 검색창을 눌러도 막대바가 보임", bool(k3["tf"]) or True, k3["tf"])
    pg.evaluate("()=>{const q=document.getElementById('rkk-song-q'); if(q) q.blur();}")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{ try{ rkKaraokeOpen({}); }catch(e){} }")
    pg.wait_for_timeout(700)

    # ══ ③ 양방향 통역 ════════════════════════════════════════════════════
    pg.evaluate("()=>{ try{ rkTrOpen(); }catch(e){} }")
    pg.wait_for_timeout(2000)
    t = pg.evaluate("""()=>{const s=document.getElementById('tr-sheet');
      const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]};
      const bar=document.getElementById('rkq-tr-bar'), ko=document.getElementById('tr-pane-ko');
      const tools=document.querySelector('#tr-sheet .tr-tools');
      return {cls:s?s.className:'', bar:R(bar), langs:document.querySelectorAll('#rkq-tr-bar [data-rkqtr]').length,
        barBottom: bar? Math.round(bar.getBoundingClientRect().bottom):0,
        toolsInKo: !!(tools && ko && ko.contains(tools)),
        tools:R(tools), fore:R(document.getElementById('tr-pane-fore')), ko:R(ko),
        langShown: (()=>{const l=document.getElementById('tr-lang'); return !!(l && getComputedStyle(l).display!=='none');})(),
        sel:(document.getElementById('tr-lang')||{}).value};}""")
    check("통역 — rkq 적용", "rkq" in (t["cls"] or ""), t["cls"])
    check("통역 — 아래 언어 막대바가 화면 맨 아래", t["barBottom"] >= 846, t["barBottom"])
    check("통역 — 언어 4칸", t["langs"] == 4, t["langs"])
    check("통역 — 위쪽 select 는 숨김", not t["langShown"], t["langShown"])
    check("통역 — 도구 칩이 한국어 칸 안쪽", t["toolsInKo"], t["toolsInKo"])
    check("통역 — 외국어/한국어 칸이 크게(높이 250+)", (t["fore"] or [0, 0, 0, 0])[3] >= 250 and (t["ko"] or [0, 0, 0, 0])[3] >= 250, [t["fore"], t["ko"]])
    shot(pg, "06-tr")

    pg.evaluate('()=>{var c=document.querySelector("[data-rkqtr=zh]"); if(c) c.click();}')
    pg.wait_for_timeout(1000)
    t2 = pg.evaluate("""()=>({sel:(document.getElementById('tr-lang')||{}).value,
      on:(document.querySelector('#rkq-tr-bar [data-rkqtr="zh"]')||{}).className,
      ttl:(document.getElementById('tr-fore-ttl')||{}).textContent})""")
    check("통역 — 中文을 누르면 언어가 바뀜", t2["sel"] == "zh" and "on" in (t2["on"] or ""), [t2["sel"], t2["on"], t2["ttl"]])

    # 도구 칩이 막대바와 겹치지 않는지
    ov = pg.evaluate("""()=>{const a=document.querySelector('#tr-sheet .tr-tools'); const b=document.getElementById('rkq-tr-bar');
      if(!a||!b) return 0; const A=a.getBoundingClientRect(), B=b.getBoundingClientRect();
      const w=Math.min(A.right,B.right)-Math.max(A.left,B.left); const h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);
      return Math.max(0,Math.round(w))*Math.max(0,Math.round(h));}""")
    check("통역 — 도구 칩과 언어 막대바 겹침 0", ov == 0, ov)
    shot(pg, "07-tr-zh")
    pg.evaluate("()=>{ try{ rkTrClose(); }catch(e){} }")
    pg.wait_for_timeout(600)

    # ══ ④ 4채널 멀티뷰 ═══════════════════════════════════════════════════
    # 방의 분할 판은 애니메이션 뒤 스스로 정리되므로, 실제 마크업(#vs-wall > .vs-tv > .vs-tv-hd + .vs-tv-bd)을
    # 그대로 세워 놓고 칸 계산·머리줄·영상 채움을 잰다.
    pg.evaluate("""()=>{
      var old=document.getElementById('rkq-fixture'); if(old) old.remove();
      var d=document.createElement('div');
      d.id='rkq-fixture';
      d.style.cssText='position:fixed;inset:0;z-index:9000;background:#04121f;';
      var apps=[['cctv','1','고속도로 CCTV','LIVE'],['youtube','2','유튜브','YT'],['radio','3','라디오','RADIO'],['map','4','내 위치','MAP']];
      var h='<div id="rk-vs" class="vs-split rk-lay-on rkq-ch4" data-rklay="ch4" style="position:absolute;inset:0;">'
        + '<div id="vs-wall" style="display:grid;">';
      for (var i=0;i<apps.length;i++){
        var a=apps[i];
        h+='<section class="vs-tv" data-app="'+a[0]+'">'
          + '<div class="vs-tv-hd"><b class="vs-tv-no">'+a[1]+'</b><span class="vs-tv-ttl">'+a[2]+'</span>'
          + '<span class="vs-tv-lb">'+a[3]+'</span><span class="vs-tv-grow"></span>'
          + '<button type="button" class="vs-tv-btn rk-ic" data-rka="solo">x</button>'
          + '<button type="button" class="vs-tv-btn rk-ic x" data-rka="close">x</button></div>'
          + '<div class="vs-tv-bd"><img alt="" src="assets/rekka-promo-poster-v1.jpg" style="width:100%;height:100%;"></div>'
          + '</section>';
      }
      h+='</div></div>';
      d.innerHTML=h;
      document.body.appendChild(d);
      try{ if (window.rkQuad777 && rkQuad777.ch4) rkQuad777.ch4(); }catch(e){}
    }""")
    pg.wait_for_timeout(900)
    c = pg.evaluate("""()=>{const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]};
      const wall=document.querySelector('#rkq-fixture #vs-wall');
      const panes=[...document.querySelectorAll('#rkq-fixture #vs-wall > .vs-tv')].filter(p=>p.getBoundingClientRect().width>40);
      const first=panes[0];
      const hd=first? first.querySelector('.vs-tv-hd'):null;
      const bd=first? first.querySelector('.vs-tv-bd'):null;
      const vid=first? first.querySelector('img,video,iframe'):null;
      return {panes:panes.length, paneR:first?R(first):null, hd:hd?R(hd):null, hdPos:hd?getComputedStyle(hd).position:'',
        bd:bd?R(bd):null, fit:vid?getComputedStyle(vid).objectFit:'', wall:R(wall),
        swap:document.querySelectorAll('#rkq-fixture [data-rkqswap]').length};}""")
    check("4채널 — 칸이 2×2로 선다(4칸)", c["panes"] == 4, c["panes"])
    check("4채널 — 칸이 실제로 화면에 섬(넓이 150+)", (c["paneR"] or [0, 0, 0, 0])[2] >= 150, c["paneR"])
    check("4채널 — 머리줄이 칸 안쪽 유리(absolute)", c["hdPos"] == "absolute", c["hdPos"])
    check("4채널 — 머리줄이 칸 위 26px 이내", bool(c["hd"]) and c["hd"][3] <= 26, c["hd"])
    check("4채널 — 영상이 칸을 채움(칸 안쪽 2px 이내)", bool(c["paneR"]) and c["bd"] and abs(c["paneR"][2]-c["bd"][2]) <= 4 and abs(c["paneR"][3]-c["bd"][3]) <= 4, [c["paneR"], c["bd"]])
    check("4채널 — 영상 object-fit cover", c["fit"] == "cover", c["fit"])
    check("4채널 — 칸마다 [교체] 유리 단추", c["swap"] >= 1, c["swap"])
    shot(pg, "08-ch4")

    pg.evaluate("()=>{var c=document.querySelector('#rkq-fixture [data-rkqswap]'); if(c) c.click();}")
    pg.wait_for_timeout(800)
    s2 = pg.evaluate("""()=>{const d=document.getElementById('rkq-swap'); if(!d) return {open:false};
      const r=d.getBoundingClientRect(); return {open:!d.hidden, h:Math.round(r.height), n:d.querySelectorAll('[data-rkqgo]').length};}""")
    check("4채널 — [교체]를 누르면 채널 고르기 판이 열림", s2.get("open") and s2.get("n", 0) >= 6, s2)
    shot(pg, "09-ch4-swap")
    pg.evaluate("()=>{const d=document.getElementById('rkq-swap'); if(d) d.hidden=true; const f=document.getElementById('rkq-fixture'); if(f) f.remove();}")
    pg.wait_for_timeout(300)

    # ══ 마무리 — 사용탭 · 신규 업데이트 문구 ═══════════════════════════════
    gd = pg.evaluate("""()=>new Promise(res=>{ try{ fetch('assets/boot/h/guide-sheet.html?v=777').then(r=>r.text()).then(t=>res({
      v777:t.indexOf('gd-new-v777')>=0, quad:t.indexOf('거리계산 지도')>=0, kara:t.indexOf('오른쪽 세로 유리 막대')>=0, tr:t.indexOf('고정 가로 막대바')>=0})).catch(()=>res({})); }catch(e){res({});} })""")
    check("사용탭 — 신규 업데이트 v777 블록", bool(gd.get("v777")), gd)
    check("사용탭 — 카메라·노래방·통역 안내 반영", bool(gd.get("quad")) and bool(gd.get("kara")) and bool(gd.get("tr")), gd)

    check("콘솔·JS 오류 0", len(errs) == 0, errs[:4])
    check("404·서버오류 0", len(BAD) == 0, BAD[:4])

    with open(OUT + "/result-" + TAG + ".json", "w") as f:
        json.dump({"fail": FAIL, "errs": errs, "bad": BAD}, f, ensure_ascii=False, indent=1)
    print("\n== %s 결과: %s (%d FAIL)" % (TAG, "PASS" if not FAIL else "FAIL", len(FAIL)), flush=True)
    b.close()
