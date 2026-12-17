#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v783f·783g 검사 — 01 고속도로 CCTV «2-2 설명서» 의 「불편사항·개선사항은 피드백해 주세요」 줄이
   스크롤 밑이 아니라 2-2 화면 하단에 붙박이로 있는지 (실서버·393×852 중심)
     python3 verify_v783f.py            → 실서버
     python3 verify_v783f.py local      → 이 폴더를 로컬로 띄워 검사
   확인 항목
     ① 2-2 설명서를 열자마자(스크롤 0) 피드백 줄이 화면 하단에 보인다
     ② 가운데·맨 끝까지 밀어도 줄의 하단 위치가 그대로(붙박이)
     ③ 설명서 맨 끝에서 마지막 내용이 줄에 가리지 않는다(겹침 없음·아래 여백 있음)
     ④ 2-1 목록·모니터 페이지에서는 보이지 않는다
     ⑤ 줄을 누르면 피드백 창(#rk-fb-sheet)이 열린다
     ⑥ JS 오류 0
"""
import functools, http.server, os, socketserver, sys, threading, time

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v783f"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "https://rekka24h.kr/rekka-24h/index.html"

from playwright.sync_api import sync_playwright

STATE = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1),
            w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const q = s => document.querySelector(s);
  const pane = q('#cctv-pane3'), fb = q('#rk-fb-cctv'), card = q('#cctv-sheet .rg-card.cctv-card');
  if (!pane || !fb || !card) return {missing: true, pane: !!pane, fb: !!fb, card: !!card,
    page: window.rkCctvPageNow ? rkCctvPageNow() : null};
  const cs = getComputedStyle(fb);
  const kids = [...pane.children];
  const idx = kids.indexOf(fb);
  return {
    page: window.rkCctvPageNow ? rkCctvPageNow() : null,
    vw: innerWidth, vh: innerHeight,
    card: R(card), pane: R(pane), fb: R(fb),
    pos: cs.position, bottomCss: cs.bottom, padB: getComputedStyle(pane).paddingBottom,
    visible: fb.offsetParent !== null && fb.getBoundingClientRect().height > 4,
    inPane3: pane.contains(fb), lastChild: idx === kids.length - 1,
    scrollTop: +pane.scrollTop.toFixed(0), scrollH: pane.scrollHeight, clientH: pane.clientHeight,
    text: fb.textContent.replace(/\\s+/g, ' ').trim().slice(0, 36)
  };
}"""

GAP = """() => {
  const pane = document.querySelector('#cctv-pane3'), fb = document.querySelector('#rk-fb-cctv');
  if (!pane || !fb) return null;
  const fr = fb.getBoundingClientRect();
  let gap = 1e9, who = '';
  [...pane.children].forEach(el => {
    if (el === fb) return;
    const r = el.getBoundingClientRect();
    if (r.height < 2) return;
    const d = fr.top - r.bottom;
    if (d < gap) { gap = d; who = String(el.className || el.id || '?'); }
  });
  return {gap: +gap.toFixed(1), who: who.slice(0, 50),
          barBottom: +(fr.bottom).toFixed(1), paneBottom: +pane.getBoundingClientRect().bottom.toFixed(1)};
}"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    class T(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def launch(pw, tries=12, wait=15):
    """같이 도는 작업이 많으면 스레드가 모자라 브라우저가 안 뜨기도 해서 몇 번 다시 시도한다."""
    last = None
    for i in range(tries):
        try:
            return pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        except Exception as e:
            last = e
            print("  ..브라우저 재시도 %d회: %s" % (i + 1, str(e)[:70]))
            time.sleep(wait)
    raise last


def one(pw, url, w, h, fails, tag):
    errs = []
    br = launch(pw)
    ctx = br.new_context(viewport={"width": w, "height": h}, locale="ko-KR", timezone_id="Asia/Seoul",
                         device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                         permissions=["geolocation"], has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    pg.goto(url, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6000)
    try:
        l = pg.query_selector('#rkp-later')
        if l and l.is_visible():
            l.click(); pg.wait_for_timeout(400)
    except Exception:
        pass

    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(3000)
    for _ in range(24):
        if pg.evaluate("() => !!(window.rkCctvPage && document.getElementById('cctv-pane3'))"):
            break
        pg.wait_for_timeout(500)
    pg.wait_for_timeout(1500)
    # 천천히 뜨는 회선·부팅 중이면 CCTV 창이 안 열린 채로 넘어갈 수 있어, 열릴 때까지 몇 번 더
    for _ in range(4):
        if pg.evaluate("() => { const s=document.getElementById('cctv-sheet'); return !!(s && !s.hidden); }"):
            break
        pg.wait_for_timeout(1500)
        pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
        pg.wait_for_timeout(2000)
    if not pg.evaluate("() => { const s=document.getElementById('cctv-sheet'); return !!(s && !s.hidden); }"):
        fails.append("[%s/%dx%d] CCTV 창이 열리지 않음(검사 전 단계)" % (tag, w, h))
        print("  FAIL CCTV 창이 열리지 않음 — 이 판은 건너뜁니다")
        br.close(); return

    def chk(name, cond, info=''):
        print(("  OK   " if cond else "  FAIL ") + name + ("" if cond else "  → " + str(info)))
        if not cond:
            fails.append("[%s/%dx%d] %s → %s" % (tag, w, h, name, info))

    # ④ 1페이지·2페이지에서는 안 보인다
    s1 = pg.evaluate(STATE)
    chk("2-2 설명서 밖(모니터)에서는 숨김", (not s1.get('missing')) and s1['page'] == 1 and not s1['visible'], s1)
    pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-1-page1.png" % (tag, w, h)))

    pg.evaluate("() => { try { rkCctvPage(2); } catch(e){} }")
    pg.wait_for_timeout(1200)
    s2 = pg.evaluate(STATE)
    chk("2-1 목록에서는 숨김", (not s2.get('missing')) and s2['page'] == 2 and not s2['visible'], s2)
    pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-2-page2.png" % (tag, w, h)))

    # ① 2-2 설명서 열자마자 하단에
    pg.evaluate("() => { try { rkCctvPage(3); } catch(e){} }")
    pg.wait_for_timeout(1600)
    s3 = pg.evaluate(STATE)
    # 설명서를 길게 펼쳐 놓고(접이 상자 펼치기) 스크롤 검사를 실제로 하게
    try:
        n = pg.evaluate("()=>document.querySelectorAll('#cctv-pane3 .rktog-chip').length")
        for i in range(n):
            pg.evaluate("(i)=>{const e=document.querySelectorAll('#cctv-pane3 .rktog-chip')[i]; if(e) e.click();}", i)
            pg.wait_for_timeout(400)
        pg.wait_for_timeout(1200)
    except Exception as e:
        print("     (접이 상자 펼치기 생략: %s)" % str(e)[:60])
    if s3.get('missing'):
        chk("2-2 설명서에 피드백 줄 있음", False, s3)
        br.close(); return
    chk("2-2 설명서에 피드백 줄 있음", s3['inPane3'] and s3['text'].startswith('불편사항'), s3)
    chk("붙박이(position:sticky · bottom:0)", s3['pos'] == 'sticky' and s3['bottomCss'] in ('0px', '0'), s3)
    chk("설명서 맨 끝에 자리(뒤에 오는 내용 없음)", s3['lastChild'], s3)
    chk("스크롤 0에서 화면 하단에 보임", s3['visible'] and abs(s3['fb']['b'] - (s3['pane']['b'] - float(s3['padB'].replace('px', '')))) <= 2,
        s3)
    base_bottom = s3['fb']['b']
    pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-3-page3-top.png" % (tag, w, h)))

    # ② 가운데·끝까지 밀어도 하단 그대로
    pg.evaluate("() => { const p=document.getElementById('cctv-pane3'); p.scrollTop = Math.round(p.scrollHeight/2); }")
    pg.wait_for_timeout(900)
    sm = pg.evaluate(STATE)
    chk("가운데까지 밀어도 하단 고정", sm['visible'] and abs(sm['fb']['b'] - base_bottom) <= 2, sm)
    pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-4-page3-mid.png" % (tag, w, h)))

    # 맨 끝까지 — 화면 위쪽(머리줄·돌발 안내)이 바뀌면 스크롤 끝이 밀리므로, «끝에 닿을 때까지» 몇 번 더
    for _ in range(5):
        pg.evaluate("() => { const p=document.getElementById('cctv-pane3'); p.scrollTop = 999999; }")
        pg.wait_for_timeout(700)
        se = pg.evaluate(STATE)
        if se.get('missing') or se['scrollTop'] >= se['scrollH'] - se['clientH'] - 1:
            break
    chk("맨 끝까지 밀어도 하단 고정", se['visible'] and abs(se['fb']['b'] - base_bottom) <= 2, se)
    chk("설명서가 실제로 스크롤됨(검사 조건 충족)", se['scrollH'] > se['clientH'] + 40 and se['scrollTop'] > 40,
        {k: se[k] for k in ('scrollTop', 'scrollH', 'clientH')})

    # ③ 마지막 내용이 가리지 않는다
    g = pg.evaluate(GAP)
    chk("설명서 마지막 내용이 줄에 가리지 않음", g and g['gap'] >= 0, g)
    pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-5-page3-end.png" % (tag, w, h)))

    # ⑥ 설명서를 밀어 읽는 도중 몇 초마다 맨 위로 튀지 않는다 (v783g)
    pg.evaluate("() => { const p=document.getElementById('cctv-pane3'); p.scrollTop = 200; }")
    jumps = []
    for _ in range(6):
        pg.wait_for_timeout(700)
        jumps.append(pg.evaluate("()=>+document.getElementById('cctv-pane3').scrollTop.toFixed(0)"))
    chk("읽는 도중 저절로 맨 위로 튀지 않음", all(abs(v - jumps[0]) <= 2 for v in jumps) and jumps[0] > 40, jumps)

    # ⑤ 줄을 누르면 피드백 창
    try:
        pg.evaluate("() => { const p=document.getElementById('cctv-pane3'); p.scrollTop=0; }")
        pg.wait_for_timeout(400)
        pg.click('#rk-fb-cctv', timeout=8000)
        pg.wait_for_timeout(1200)
        opened = pg.evaluate("() => { const b=document.getElementById('rk-fb-sheet'); return !!(b && !b.hidden); }")
        chk("줄을 누르면 피드백 창이 열림", opened, opened)
        pg.screenshot(path=os.path.join(OUT, "%s-%dx%d-6-feedback.png" % (tag, w, h)))
        pg.evaluate("() => { try { closeFeedback(); } catch(e){} }")
        pg.wait_for_timeout(500)
    except Exception as e:
        chk("줄을 누르면 피드백 창이 열림", False, str(e)[:120])

    hard = [e for e in errs if e.startswith('pageerror')]
    chk("JS 오류 0", len(hard) == 0, hard[:4])
    if errs:
        print("     (참고: 콘솔 오류 %d건 — %s)" % (len(errs), errs[:3]))
    br.close()


def main():
    local = len(sys.argv) > 1 and sys.argv[1] == 'local'
    only = None
    for a in sys.argv[1:]:
        if 'x' in a and a.replace('x', '').isdigit():
            only = tuple(int(v) for v in a.split('x'))
    srv = None
    url = LIVE
    if local:
        srv, url = serve()
    fails = []
    sizes = (only,) if only else ((393, 852), (360, 740), (412, 915))
    with sync_playwright() as pw:
        for (w, h) in sizes:
            print("== %dx%d ==" % (w, h))
            for attempt in range(2):
                try:
                    one(pw, url, w, h, fails, "local" if local else "live")
                    break
                except Exception as e:
                    print("  ..이 판 다시 시도(%d): %s" % (attempt + 1, str(e)[:80]))
                    time.sleep(8)
    if srv:
        srv.shutdown()
    print()
    if fails:
        print("실패 %d건" % len(fails))
        for f in fails:
            print(" - " + f)
        sys.exit(1)
    print("전부 통과 — 2-2 설명서 하단 붙박이 피드백 줄 확인")


main()
