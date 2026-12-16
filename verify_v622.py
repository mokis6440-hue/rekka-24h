#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v622 검증 — 「유튜브 전용 모니터」 · 채널 전환 시 이전 소리 소거 · 공식 채널 반응/제보/댓글
   393×852 모바일에서: 대문 홍보영상 → [유튜브] → 전용 모니터(영상 221px) · 이전 소리 0건
                        [우리 공식 채널] 반응·긴급 사고제보·한 줄 댓글(스팸 차단)
                        일반 탭(교통)·검색·[다음] · 라디오→유튜브 소리 소거 · < 대문으로 복귀
   python3 verify_v622.py     (로컬 파일로 검사)
"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v622"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

MEDIA = """()=>{
  function st(e){return {id:e.id||'',cls:(e.className||'').toString().slice(0,24),paused:!!e.paused,muted:!!e.muted,
     vol:Math.round((e.volume||0)*100),src:(e.currentSrc||e.src||'').split('/').pop().slice(0,40)};}
  var out=[]; document.querySelectorAll('video,audio').forEach(function(e){out.push(st(e));});
  var playing=out.filter(function(m){return !m.paused && !m.muted && m.vol>0;});
  var gv=document.getElementById('gt-vid');
  return {all:out, audible:playing.map(function(m){return m.id+'/'+m.cls+' '+m.src;}),
    gtv: gv? {paused:gv.paused, muted:gv.muted, vol:Math.round(gv.volume*100)}:null,
    rktv: (function(){var v=document.getElementById('rkt-v');return v?{paused:v.paused,muted:v.muted,src:(v.getAttribute('src')||'')}:null})(),
    ytOpen: (function(){var b=document.getElementById('rkyo');return !!(b&&!b.hidden)})(),
    yt: window.rkYtState?window.rkYtState():null,
    frameH: (function(){var f=document.querySelector('#rkyo-stage iframe');return f?Math.round(f.getBoundingClientRect().height):0})()};
}"""


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def main():
    url = serve()
    out = {"url": url, "console": [], "pageerrors": [], "steps": {}}
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=["--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale="ko-KR",
                            permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636},
                            service_workers="block")
        pg = ctx.new_page()
        pg.on("console", lambda m: out["console"].append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["pageerrors"].append(str(e)))
        pg.goto(url, wait_until="load", timeout=120000)
        pg.wait_for_timeout(3000)
        for i in range(16):
            if not pg.evaluate("()=>{try{return window.rkBriefActive?window.rkBriefActive():false}catch(e){return false}}"):
                break
            pg.evaluate("()=>{var b=document.getElementById('gb-ok'); if(b) b.click();}")
            pg.wait_for_timeout(600)
        out["brief_done"] = not pg.evaluate("()=>{try{return window.rkBriefActive?window.rkBriefActive():false}catch(e){return false}}")

        # ① 대문 모니터 톡 = 홍보영상 재생
        pg.locator("#gt-scr").tap()
        pg.wait_for_timeout(2500)
        out["steps"]["1_promo"] = pg.evaluate(MEDIA)
        out["steps"]["1_promo_state"] = pg.evaluate("()=>window.rkTV611.state()")

        # ② 채널바 [유튜브] → 유튜브 전용 모니터
        try:
            pg.locator('.rkt-ch[data-ch="yt"]').tap(timeout=8000)
        except Exception as e:
            out["tap_err"] = str(e)
            pg.evaluate("()=>{var b=document.querySelector('.rkt-ch[data-ch=\"yt\"]'); if(b) b.click();}")
        pg.wait_for_timeout(2500)
        out["steps"]["2_yt_open"] = pg.evaluate(MEDIA)
        pg.screenshot(path=f"{OUT}/01-official.png")
        pg.wait_for_timeout(5000)
        out["steps"]["3_yt_after5s"] = pg.evaluate(MEDIA)
        out["steps"]["3_body_html_len"] = pg.evaluate("()=>{var b=document.getElementById('rkyo-body');return b?b.innerText.slice(0,300):''}")
        pg.screenshot(path=f"{OUT}/02-official-loaded.png")

        # ④ 공식 탭 반응·제보·댓글 확인
        out["steps"]["4_parts"] = pg.evaluate("""()=>{
          function q(s){return !!document.querySelector(s);}
          return {rx:document.querySelectorAll('#rkyo-body [data-rx]').length,
                  report:q('#rkyo-body .rkyo-report'), cmInput:q('#rkyo-cm-in-t'),
                  mic:q('#rkyo-mic'), cards:document.querySelectorAll('#rkyo-body .rkyo-card').length,
                  tabs:document.querySelectorAll('#rkyo-tabs button').length};
        }""")
        # 반응 누르기
        pg.evaluate("()=>{var b=document.querySelector('#rkyo-body [data-rx=\"help\"]'); if(b) b.click();}")
        pg.wait_for_timeout(400)
        out["steps"]["4_rx"] = pg.evaluate("()=>{var b=document.querySelector('#rkyo-body [data-rx=\"help\"]');return b?{on:b.classList.contains('on'),n:(b.querySelector('[data-rx-n]')||{}).textContent}:null}")
        # 스팸 댓글
        pg.evaluate("""()=>{var i=document.getElementById('rkyo-cm-in-t'); if(i){i.value='카지노 토토 먹튀 http://spam.com';}
            var b=document.querySelector('#rkyo-body [data-act=\"send\"]'); if(b)b.click();}""")
        pg.wait_for_timeout(900)
        out["steps"]["5_spam"] = pg.evaluate("()=>({n:(document.getElementById('rkyo-cm-n')||{}).textContent, list:(document.getElementById('rkyo-cm-list')||{}).innerText.slice(0,200)})")
        # 정상 댓글
        pg.evaluate("""()=>{var i=document.getElementById('rkyo-cm-in-t'); if(i){i.value='렉카연대 레키 화이팅입니다';}
            var b=document.querySelector('#rkyo-body [data-act=\"send\"]'); if(b)b.click();}""")
        pg.wait_for_timeout(2500)
        out["steps"]["6_comment"] = pg.evaluate("()=>({n:(document.getElementById('rkyo-cm-n')||{}).textContent, list:(document.getElementById('rkyo-cm-list')||{}).innerText.slice(0,260)})")
        pg.screenshot(path=f"{OUT}/03-official-comment.png")
        pg.locator("#rkyo-body").screenshot(path=f"{OUT}/04-body-official.png")

        # ⑤ 일반 탭 [교통]
        pg.evaluate("()=>{var b=document.querySelector('#rkyo-tabs button[data-tab=\"traffic\"]'); if(b) b.click();}")
        pg.wait_for_timeout(6000)
        out["steps"]["7_traffic"] = pg.evaluate(MEDIA)
        out["steps"]["7_list"] = pg.evaluate("()=>({cards:document.querySelectorAll('#rkyo-body .rkyo-card').length, txt:(document.getElementById('rkyo-body')||{}).innerText.slice(0,200)})")
        pg.screenshot(path=f"{OUT}/05-traffic.png")

        # ⑥ 검색
        pg.evaluate("()=>{var i=document.getElementById('rkyo-q'); if(i) i.value='렉카 견인 현장'; var b=document.getElementById('rkyo-go'); if(b)b.click();}")
        pg.wait_for_timeout(6000)
        out["steps"]["8_search"] = pg.evaluate(MEDIA)
        pg.screenshot(path=f"{OUT}/06-search.png")

        # ⑦ 다음 영상
        pg.evaluate("()=>{var b=document.getElementById('rkyo-next'); if(b)b.click();}")
        pg.wait_for_timeout(4000)
        out["steps"]["9_next"] = pg.evaluate(MEDIA)

        # ⑧ < 대문으로
        pg.evaluate("()=>{var b=document.getElementById('rkyo-back'); if(b)b.click();}")
        pg.wait_for_timeout(1500)
        out["steps"]["10_back"] = pg.evaluate(MEDIA)
        out["steps"]["10_gate"] = pg.evaluate("()=>({gate:!(document.getElementById('rk-gate')||{}).hidden, rkyo:!(document.getElementById('rkyo')||{}).hidden})")
        pg.screenshot(path=f"{OUT}/07-back-gate.png")

        # ⑨ 라디오 채널 (작은 판) — 소리 겹침 없음
        pg.evaluate("()=>{var b=document.querySelector('.rkt-ch[data-ch=\"radio\"]'); if(b) b.click();}")
        pg.wait_for_timeout(2500)
        out["steps"]["11_radio"] = pg.evaluate(MEDIA)
        pg.screenshot(path=f"{OUT}/08-radio.png")


        # ⑫ 대문 TV → 라디오(드라이브) → 유튜브 : 라디오 소리 즉시 소거
        pg.evaluate("()=>{var s=document.getElementById('gt-scr'); if(s) s.click();}")
        pg.wait_for_timeout(1200)
        pg.evaluate("()=>{var b=document.querySelector('.rkt-ch[data-ch=\"radio\"]'); if(b) b.click();}")
        pg.wait_for_timeout(1500)
        out["steps"]["12_radio"] = pg.evaluate(MEDIA)
        out["steps"]["12_radio_panel"] = pg.evaluate("()=>({panel:!(document.getElementById('rktx-panel')||{}).hidden, audio:!!(window.rkTvx&&window.rkTvx.S&&window.rkTvx.S.audio), h:(function(){var e=document.getElementById('rktx-grid');return e?Math.round(e.getBoundingClientRect().height):0})()})")
        pg.screenshot(path=f"{OUT}/09-radio-panel.png")
        pg.evaluate("""()=>{var b=document.querySelector('#rktx-chips button[data-th="drive"]'); if(b) b.click();}""")
        pg.wait_for_timeout(1500)
        out["steps"]["13_radio_audio"] = pg.evaluate("()=>({audio:!!(window.rkTvx&&window.rkTvx.S&&window.rkTvx.S.audio), audible:(function(){var S=window.rkTvx&&window.rkTvx.S; if(!S||!S.audio) return false; return !S.audio.paused && !S.audio.muted;})(), radioN:(document.querySelectorAll('#rktx-grid .rktx-card').length)})")
        pg.evaluate("""()=>{var b=document.querySelector('.rkt-ch[data-ch="yt"]'); if(b) b.click();}""")
        pg.wait_for_timeout(3500)
        out["steps"]["14_after_radio_to_yt"] = pg.evaluate(MEDIA)
        out["steps"]["14_radio_audio_left"] = pg.evaluate("()=>({audio:!!(window.rkTvx&&window.rkTvx.S&&window.rkTvx.S.audio), audible:(function(){var S=window.rkTvx&&window.rkTvx.S; if(!S||!S.audio) return false; return !S.audio.paused && !S.audio.muted;})()})")

        # ⑮ 긴급 사고제보 — 유튜브 화면 위로 제보 창이 올라오고 영상은 멈춘다
        pg.evaluate("()=>{var b=document.querySelector('#rkyo-tabs button[data-tab=\"official\"]'); if(b) b.click();}")
        pg.wait_for_timeout(3500)
        out["steps"]["14b_official_again"] = pg.evaluate(MEDIA)
        pg.evaluate("()=>{var b=document.querySelector('#rkyo-body .rkyo-report'); if(b) b.click();}")
        pg.wait_for_timeout(2200)
        out["steps"]["15_report"] = pg.evaluate("""()=>{
          var sh=document.getElementById('rkr-sheet')||document.getElementById('rkr-sos');
          var rk=document.getElementById('rkyo');
          if(!sh) return {none:true};
          var a=sh.getBoundingClientRect(), b=rk.getBoundingClientRect();
          return {id:sh.id, hidden:sh.hidden, zSheet:getComputedStyle(sh).zIndex, zYt:getComputedStyle(rk).zIndex,
                  above: (+getComputedStyle(sh).zIndex) > (+getComputedStyle(rk).zIndex), rkyoUnder:rk.classList.contains('rkyo-under')};
        }""")
        pg.screenshot(path=f"{OUT}/10-report-over.png")
        pg.evaluate("()=>{try{window.rkReportClose&&window.rkReportClose()}catch(e){}}")
        pg.wait_for_timeout(2600)
        out["steps"]["16_report_closed"] = pg.evaluate("()=>({rkyoUnder:(document.getElementById('rkyo')||{}).className, playing:window.rkYtState().playing})")
        out["console"] = out["console"][:30]
        ctx.close()
        b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
