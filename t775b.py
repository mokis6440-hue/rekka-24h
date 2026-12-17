#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v775 추가 눈검사 — 1창·2창·전체화면·상황실 4+1 에서도 꽉 차고 겹침 0"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/cctv-v775"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = S(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

M = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const q = s => document.querySelector(s);
  const s1 = q('#cctv-stage'), s2 = q('#cctv-stage2'), tabs = q('#cctv-tabs'), card = q('#cctv-sheet .rg-card');
  const vis = el => !!el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  const ov = (a,b) => { if(!a||!b) return 0;
    const ix = Math.min(a.r,b.r)-Math.max(a.l,b.l), iy = Math.min(a.b,b.b)-Math.max(a.t,b.t);
    return (ix>0&&iy>0)? +Math.min(ix,iy).toFixed(1) : 0; };
  const grab = id => { const st = document.getElementById(id); if(!st) return null;
    const bd = st.querySelector('.cctv-badges'), tg = st.querySelector('#cctv-duotoggle'),
          vb = st.querySelector('#cctv-vbar'), tl = st.querySelector('.cctv-tools'), nx = st.querySelector('.cctv-nav.next');
    return {stage:R(st), badges:R(bd), chips:R(tg), vbar:R(vb), tools:R(tl), next:R(nx),
            ovChipBadge: ov(R(tg), R(bd)), ovVbarChip: ov(R(vb), R(tg)), ovVbarNext: ov(R(vb), R(nx)),
            ovVbarTools: ov(R(vb), R(tl)), fit: st.querySelector('video') ? getComputedStyle(st.querySelector('video')).objectFit : null}; };
  return {vw: innerWidth, cls: (q('#cctv-player')||{}).className, tabs: R(tabs), card: R(card),
    s1: grab('cctv-stage'), s2: grab('cctv-stage2'),
    s2vis: vis(q('#cctv-stage2')),
    fs: !!(q('#cctv-player') && q('#cctv-player').classList.contains('rk-fs')),
    gripVis: vis(q('#cctv-grip')), vbarVis: vis(q('#cctv-vbar')),
    state: window.rkV774 ? window.rkV774.state() : null};
}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", timezone_id="Asia/Seoul",
                         device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                         permissions=["geolocation"], has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(5000)
    try:
        l = pg.query_selector('#rkp-later')
        if l and l.is_visible():
            l.click(); pg.wait_for_timeout(300)
    except Exception:
        pass
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(1500)
    for _ in range(30):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0") >= 4:
            break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(6000)

    def shot(name):
        pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT, name))
        return pg.evaluate(M)

    print("4+1:", json.dumps(shot("local-10-room.png"), ensure_ascii=False)[:900], flush=True)

    # 2창 동시 보기
    pg.evaluate("() => { try { rkCctvDuoSet(true); } catch(e){} }")
    pg.wait_for_timeout(2500)
    st = shot("local-11-duo.png")
    print("2창:", json.dumps({"cls": st["cls"], "s2vis": st["s2vis"], "s1": st["s1"], "s2": st["s2"]}, ensure_ascii=False)[:900], flush=True)

    # 1창만 보기
    pg.evaluate("() => { try { rkCctvDuoSet(false); } catch(e){} }")
    pg.wait_for_timeout(2000)
    st1 = shot("local-12-single.png")
    print("1창:", json.dumps({"cls": st1["cls"], "s2vis": st1["s2vis"], "s1h": (st1["s1"] or {}).get("stage")}, ensure_ascii=False)[:500], flush=True)

    # 전체화면
    pg.evaluate("() => { try { rkCctvFull(true); } catch(e){} }")
    pg.wait_for_timeout(2200)
    pg.screenshot(path=os.path.join(OUT, "local-13-fs.png"))
    stf = pg.evaluate(M)
    print("전체화면:", json.dumps({"fs": stf["fs"], "tabs": stf["tabs"], "s1": stf["s1"], "gripVis": stf["gripVis"], "vbarVis": stf["vbarVis"]}, ensure_ascii=False)[:800], flush=True)
    pg.evaluate("() => { try { rkCctvFull(false); } catch(e){} }")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { try { rkCctvDuoSet(false); rkCctvDuoSet(true); } catch(e){} }")
    pg.wait_for_timeout(1500)

    # 사용탭 v775 항목 보임
    has = pg.evaluate("""() => { const el = document.getElementById('v775-fill-block'); if (!el) return 'none';
        const r = el.getBoundingClientRect(); return {w: +r.width.toFixed(1), h: +r.height.toFixed(1), txt: el.textContent.slice(0, 60)}; }""")
    print("사용탭 v775:", has, flush=True)

    print("ERR:", errs[:6], flush=True)
    br.close()
