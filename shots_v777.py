#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 최종 스크린샷 — 화면마다 새 페이지로 열고 마지막 상태를 찍는다"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from serve_v777 import serve_local, URL

OUT = "/workspace/shots/v777"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

ENTER = """()=>{
  var g=document.getElementById('rk-gate'); document.body.classList.remove('rk-gate-on');
  if(g) g.hidden=true;
  var p=document.getElementById('rk-gate-back'); if(p) p.hidden=false;
  document.body.classList.add('rk-gate-back-on');
  var l=document.getElementById('rkla'); if(l) l.hidden=true;
}"""

FIXTURE = """()=>{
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
}"""


def dismiss(pg):
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-guide-x"]:
        el = pg.query_selector(sel)
        if el and el.is_visible():
            try:
                el.click()
            except Exception:
                pass
            pg.wait_for_timeout(250)


def snap(pg, name):
    pg.wait_for_timeout(700)
    pg.screenshot(path=OUT + "/viewport-" + name + ".png", animations="disabled")
    pg.wait_for_timeout(400)
    pg.screenshot(path=OUT + "/final-" + name + ".png", full_page=True, animations="disabled")
    print("shot", name, flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
                                          "--autoplay-policy=no-user-gesture-required", "--mute-audio"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                        locale="ko-KR", permissions=["geolocation", "microphone", "camera"], ignore_https_errors=True,
                        geolocation={"latitude": 37.3868, "longitude": 126.8636})
    serve_local(ctx)

    def page():
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: print("ERR", str(e)[:140], flush=True))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(5200)
        dismiss(pg)
        pg.evaluate(ENTER)
        pg.wait_for_timeout(500)
        return pg

    # ① 카메라
    pg = page()
    pg.evaluate("()=>{ try{ rkCamOpen('photo'); }catch(e){} }")
    pg.wait_for_timeout(2600)
    snap(pg, "01-cam")
    pg.evaluate("()=>{var c=document.querySelector('[data-rkqcam=accident]'); if(c) c.click();}")
    pg.wait_for_timeout(900)
    dismiss(pg)
    snap(pg, "02-cam-accident")
    pg.close()

    # ② 노래방
    pg = page()
    pg.evaluate("()=>{ try{ rkKaraokeOpen({}); }catch(e){} }")
    pg.wait_for_timeout(3000)
    snap(pg, "04-karaoke")
    pg.close()

    # ③ 통역
    pg = page()
    pg.evaluate("()=>{ try{ rkTrOpen(); }catch(e){} }")
    pg.wait_for_timeout(2400)
    snap(pg, "06-tr")
    pg.close()

    # ④ 4채널 (실제 마크업 그대로)
    pg = page()
    pg.evaluate(FIXTURE)
    pg.wait_for_timeout(900)
    snap(pg, "08-ch4")
    pg.evaluate("()=>{var c=document.querySelector('#rkq-fixture [data-rkqswap]'); if(c) c.click();}")
    pg.wait_for_timeout(900)
    snap(pg, "09-ch4-swap")
    pg.close()

    b.close()
    print("done")
