#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v689 검증 — 관리자(4984) 전용 「이전 제작 영상·이미지 보관함」

  python3 verify_v689.py            # 모바일 393×852 · PC 1280×800 전부
  python3 verify_v689.py mobile|desktop

확인 항목
  1) 일반 모드(관리자 키 없음): 보관함 탭·패널·미리보기가 DOM 에 0건, 화면에 보관함 사진/영상 0건
  2) 대문 모니터 홍보영상 순환 = 오늘 최종본(v18) 1편뿐 (구버전 0편)
  3) 4984 잠금 해제 뒤: [이전 제작 보관함] 탭이 생기고, 보관 항목 47개가 썸네일과 함께 뜬다
  4) [보기] 미리보기 재생(영상 파일 200 · video 엘리먼트 재생 가능) · 숨김/삭제 표시 동작
  5) 잠그면 탭이 DOM 에서 사라진다(0건)
  6) pageerror 0
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
LIVE = os.environ.get("RK_LIVE", "").strip()      # RK_LIVE=https://rekka24h.kr/rekka-24h/index.html 로 실서버 검증
OUT = "/workspace/shots/v689" + ("_live" if LIVE else "")
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

class Q(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"      # 연결을 재사용해 동시 연결 폭주를 줄인다
    def log_message(self, *a):
        pass

class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 256

if LIVE:
    URL = LIVE
else:
    srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok:
        FAIL.append(name + " :: " + str(detail))

def route(r):
    u = r.request.url
    if LIVE or "127.0.0.1" in u:
        return r.continue_()
    return r.abort()

LOCKED_PROBE = """() => {
  function any(sel){ return document.querySelectorAll(sel).length; }
  var hits = [];
  document.querySelectorAll('[src],[href]').forEach(function(e){
    var v = e.getAttribute('src') || e.getAttribute('href') || '';
    if (v.indexOf('admin-archive') >= 0) hits.push(v);
  });
  var tv = (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null;
  return {
    tab: any('#adm-t-arc'), head: any('.arc-head'), grid: any('.arc-card'),
    pv: any('#arc-pv'), adminArchiveUrls: hits.length, adminArchiveSamples: hits.slice(0,3),
    bodyText: (document.body.innerText || '').indexOf('이전 제작 영상·이미지 보관함') >= 0,
    promoN: tv ? tv.promoN : null,
    vid: (document.querySelector('#gt-vid') || {}).currentSrc || (document.querySelector('#gt-vid') || {}).src || ''
  };
}"""

def open_admin(pg):
    pg.evaluate("()=>{ try{ var p=document.getElementById('rk-perm'); if(p) p.remove(); }catch(e){} }")
    pg.evaluate("()=>window.RKBOOT.exec('m58221a')")
    pg.wait_for_timeout(700)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){ window.__admErr=String(e); } }")
    # 관리자 창 안쪽 HTML 은 따로 받아 온다 — #adm-list 가 생길 때까지 기다린다(실서버 대비)
    try:
        pg.wait_for_function("()=>!!document.getElementById('adm-list')", timeout=20000)
    except Exception as e:
        print("INFO adm-list wait:", str(e)[:120])
    pg.wait_for_timeout(800)

def panel_state(pg):
    return pg.evaluate("""() => {
      var cards = document.querySelectorAll('.arc-grid .arc-card');
      var thumbs = document.querySelectorAll('.arc-th img');
      var loaded = 0, first = '';
      thumbs.forEach(function(im){ if (im.naturalWidth > 0) { loaded++; if (!first) first = im.currentSrc || im.src; } });
      var st = (window.rkArcState ? window.rkArcState() : {});
      return { cards: cards.length, thumbs: thumbs.length, thumbsLoaded: loaded, firstThumb: first,
               tab: document.querySelectorAll('#adm-t-arc').length,
               stats: st, head: !!document.querySelector('.arc-head'),
               chips: Array.prototype.map.call(document.querySelectorAll('.arc-chip'), function(c){ return c.textContent.trim(); }),
               overflowX: document.documentElement.scrollWidth > window.innerWidth + 1 };
    }""")

def run(p, vw, vh, dsf, mobile, tag):
    b = p.chromium.launch(env=ENV, args=["--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=dsf, is_mobile=mobile,
                        has_touch=mobile, locale="ko-KR")
    pg = ctx.new_page()
    errs, media = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.on("response", lambda r: (media.append((r.status, r.url)) if "admin-archive" in r.url else None))
    pg.route("**/*", route)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3500)
    pg.evaluate("()=>{ try{ var p=document.getElementById('rk-perm'); if(p) p.remove(); }catch(e){} }")

    # ── 1) 잠금 상태 ───────────────────────────────────────────────────
    st = pg.evaluate(LOCKED_PROBE)
    check(f"[{tag}] 잠금 상태 — 보관함 탭 DOM 0건", st["tab"] == 0, st["tab"])
    check(f"[{tag}] 잠금 상태 — 보관함 패널/카드/미리보기 DOM 0건",
          st["head"] == 0 and st["grid"] == 0 and st["pv"] == 0, [st["head"], st["grid"], st["pv"]])
    check(f"[{tag}] 잠금 상태 — 화면에 보관함 문구 0건", st["bodyText"] is False, st["bodyText"])
    check(f"[{tag}] 잠금 상태 — admin-archive 를 가리키는 src/href 0건", st["adminArchiveUrls"] == 0, st["adminArchiveSamples"])
    check(f"[{tag}] 대문 모니터 홍보영상 순환 = v18 1편", st["promoN"] == 1 and "v18-final" in st["vid"], [st["promoN"], st["vid"][-40:]])
    pg.screenshot(path=f"{OUT}/{tag}_01_일반_대문.png")

    # ── 2) 관리자 4984 해제 ────────────────────────────────────────────
    open_admin(pg)
    st2 = pg.evaluate("()=>({body: (function(){var b=document.getElementById('adm-body'); return b? !b.hidden : null;})(), err: window.__admErr||''})")
    check(f"[{tag}] 관리자 창 열림(본문 노출)", st2["body"] is True, st2)
    check(f"[{tag}] 4984 해제 뒤 보관함 탭 생성", pg.evaluate("()=>document.querySelectorAll('#adm-t-arc').length") == 1)
    pg.screenshot(path=f"{OUT}/{tag}_02_관리자_탭.png")

    # ── 3) 보관함 탭 ───────────────────────────────────────────────────
    pg.evaluate("()=>{ try{ if (window.rkArcTabSync) rkArcTabSync(); }catch(e){} admTab('arc'); }")
    try:
        pg.wait_for_function("()=>document.querySelectorAll('.arc-grid .arc-card').length > 10", timeout=20000)
    except Exception as e:
        print("INFO arc cards wait:", str(e)[:120])
    pg.wait_for_timeout(1200)
    # 썸네일은 화면에 들어올 때만 받는다(loading=lazy) — 목록을 끝까지 훑어 실제 로드 수를 센다
    pg.evaluate("""()=>{
      var box = document.getElementById('adm-list'); if (!box) return 0;
      var step = Math.max(200, box.clientHeight * 0.8);
      box.scrollTop = 0;
      return new Promise(function (res) {
        var n = 0;
        var t = setInterval(function () {
          box.scrollTop += step; n++;
          if (n > 20 || box.scrollTop + box.clientHeight >= box.scrollHeight - 2) { clearInterval(t); res(1); }
        }, 90);
      });
    }""")
    pg.wait_for_timeout(2200)
    ps = panel_state(pg)
    print("INFO panel:", json.dumps({k: ps[k] for k in ("cards", "thumbs", "thumbsLoaded", "stats", "chips")}, ensure_ascii=False)[:600], flush=True)
    check(f"[{tag}] 보관함 카드 47개", ps["cards"] == 47, ps["cards"])
    check(f"[{tag}] 썸네일 40장 이상 실제 로드(끝까지 훑은 뒤)", ps["thumbsLoaded"] >= 40, [ps["thumbsLoaded"], ps["thumbs"]])
    check(f"[{tag}] 보관함 머리말·갱래 칩", ps["head"] is True and len(ps["chips"]) == 5, ps["chips"])
    check(f"[{tag}] 보관함 화면 가로 넘침 0", ps["overflowX"] is False, ps["overflowX"])
    pg.evaluate("()=>{ var b=document.getElementById('adm-list'); if (b) b.scrollTop = 0; }")
    pg.wait_for_timeout(400)
    pg.screenshot(path=f"{OUT}/{tag}_03_보관함.png")
    pg.evaluate("()=>{ var b=document.getElementById('adm-list'); if (b) b.scrollTop = b.scrollHeight; }")
    pg.wait_for_timeout(700)
    pg.screenshot(path=f"{OUT}/{tag}_03c_보관함_아래.png")
    pg.evaluate("()=>{ var b=document.getElementById('adm-list'); if (b) b.scrollTop = 0; }")
    pg.wait_for_timeout(300)
    try:
        pg.locator("#adm-list").screenshot(path=f"{OUT}/{tag}_03b_보관함_목록.png", timeout=15000)
    except Exception as e:
        print("element shot skip:", e)

    # ── 4) 미리보기 재생 ───────────────────────────────────────────────
    first_video = pg.evaluate("""() => {
      var b = document.querySelector('.arc-card .arc-b.play'); if (!b) return '';
      b.click();
      var v = document.querySelector('#arc-pv video');
      return v ? v.getAttribute('src') : '';
    }""")
    pg.wait_for_timeout(2500)
    vinfo = pg.evaluate("""() => {
      var v = document.querySelector('#arc-pv video');
      return v ? { src: v.currentSrc || v.src, ready: v.readyState, err: v.error ? v.error.code : 0, w: v.videoWidth } : null;
    }""")
    check(f"[{tag}] 미리보기 영상 엘리먼트 · 보관함 경로", bool(first_video) and "admin-archive" in first_video, first_video[-50:])
    check(f"[{tag}] 미리보기 영상 실제 재생 가능(readyState≥1 · videoWidth>0)",
          bool(vinfo) and vinfo["ready"] >= 1 and (vinfo["w"] or 0) > 0 and vinfo["err"] == 0, vinfo)
    ok200 = [m for m in media if "admin-archive" in m[1] and m[0] == 200]
    check(f"[{tag}] 보관함 파일 HTTP 200 응답", len(ok200) > 0, media[:3])
    pg.screenshot(path=f"{OUT}/{tag}_04_미리보기.png")
    pg.evaluate("()=>rkArcPreviewClose()")
    pg.wait_for_timeout(400)

    # ── 5) 숨김 · 삭제 표시 ────────────────────────────────────────────
    pg.evaluate("""() => {
      var bs = document.querySelectorAll('.arc-card .arc-acts .arc-b');
      if (bs[1]) bs[1].click();      /* 첫 카드 [숨김] */
    }""")
    pg.wait_for_timeout(600)
    s1 = pg.evaluate("()=>window.rkArcState()")
    check(f"[{tag}] 숨김 — 숨긴 것 1개 · 목록 46개", s1["hidden"] == 1, s1)
    pg.evaluate("""() => { var bs = document.querySelectorAll('.arc-card .arc-acts .arc-b'); if (bs[2]) bs[2].click(); }""")
    pg.wait_for_timeout(600)
    s2 = pg.evaluate("()=>window.rkArcState()")
    check(f"[{tag}] 삭제 표시 — 1개", s2["deleted"] == 1, s2)
    pg.evaluate("()=>rkArcView('deleted')")
    pg.wait_for_timeout(500)
    dcount = pg.evaluate("()=>document.querySelectorAll('.arc-grid .arc-card').length")
    check(f"[{tag}] 삭제 표시 보기 — 1건", dcount == 1, dcount)
    pg.screenshot(path=f"{OUT}/{tag}_05_삭제표시.png")
    pg.evaluate("()=>rkArcView('hidden')")
    pg.wait_for_timeout(500)
    hcount = pg.evaluate("()=>document.querySelectorAll('.arc-grid .arc-card').length")
    check(f"[{tag}] 숨긴 것 보기 — 1건", hcount == 1, hcount)
    pg.screenshot(path=f"{OUT}/{tag}_06_숨김.png")
    pg.evaluate("()=>rkArcResetAll()")
    pg.wait_for_timeout(400)
    s3 = pg.evaluate("()=>window.rkArcState()")
    check(f"[{tag}] 되돌리기 — 숨김·삭제 0", s3["hidden"] == 0 and s3["deleted"] == 0, s3)

    # ── 6) 다른 화면이 멀쩡한지(광고·판플렛·영상순환 보드) ───────────────
    pg.evaluate("()=>{ try{ if(window.closeAdminSheet) closeAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ openAdSheet('pam'); }catch(e){ window.__pamErr = String(e); } }")
    pg.wait_for_timeout(1200)
    pam = pg.evaluate("""()=>({
      err: window.__pamErr || '',
      sheet: (function(){var b=document.getElementById('ad-pam-sheet'); return b? !b.hidden : null;})(),
      img: (document.getElementById('ad-pam-img') || {}).getAttribute ? document.getElementById('ad-pam-img').getAttribute('src') : '',
      oldBtn: document.querySelectorAll('#ad-pam-old').length,
      oldPick: (function(){ try{ adPamPick('old'); return 'ok'; }catch(e){ return String(e); } })()
    })""")
    check(f"[{tag}] 광고 판플렛 — 옛 판플렛 단추 0건 · 최신(v770f)로 대체",
          pam["err"] == "" and pam["oldBtn"] == 0 and "v770f" in str(pam["img"]) and pam["oldPick"] == "ok", pam)
    pg.evaluate("()=>{ try{ var b=document.getElementById('ad-pam-sheet'); if(b) b.hidden=true; }catch(e){} }")
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); openAdminSheet(); admTab('vid'); }catch(e){ window.__vidErr=String(e); } }")
    pg.wait_for_timeout(1600)
    vid = pg.evaluate("""()=>({
      err: window.__vidErr || '',
      txt: (document.getElementById('adm-list') || {}).textContent || '',
      board: (function(){ try{ return document.querySelectorAll('#adm-list .rki, #adm-list [data-src]').length; }catch(e){ return -1; } })()
    })""")
    check(f"[{tag}] 관리자 [영상·속보] 보드 — 오류 없이 열림", vid["err"] == "" and len(vid["txt"]) > 40, [vid["err"], vid["txt"][:60]])
    vb = pg.evaluate("""()=>{
      var t = (document.getElementById('adm-list')||{}).textContent || '';
      var srcs = [];
      document.querySelectorAll('#adm-list video, #adm-list [data-src]').forEach(function(e){ srcs.push(e.getAttribute('src')||e.getAttribute('data-src')||''); });
      return { t: t, old: t.indexOf('rekka-promo-allinone-v17') >= 0 || t.indexOf('rekka-promo-allinone-v16b') >= 0,
               arc: t.indexOf('admin-archive') >= 0, note: t.indexOf('이전 제작 보관함') >= 0,
               st: (window.rkVidBoardState ? window.rkVidBoardState() : null) };
    }""")
    check(f"[{tag}] 영상순환 보드 — 지난 판본은 뺀다(구버전 0건·안내 문구)", (not vb["old"]) and (not vb["arc"]), [vb["old"], vb["arc"], vb["st"]])
    pg.screenshot(path=f"{OUT}/{tag}_08_영상보드.png")
    pg.evaluate("()=>{ try{ if(window.closeAdminSheet) closeAdminSheet(); }catch(e){} try{ rkGoFirstScreen(); }catch(e){} }")
    pg.wait_for_timeout(600)
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} try{ toggleBelowFold(true); }catch(e){ window.__bfErr=String(e); } }")
    pg.wait_for_timeout(1400)
    bf = pg.evaluate("""()=>({err: window.__bfErr||'', blk: !!document.getElementById('v689-archive-block'),
                             txt: (document.getElementById('v689-archive-block')||{}).innerText || ''})""")
    check(f"[{tag}] 사용탭 「신규 업데이트(v689)」 안내 노출", bf["err"] == "" and bf["blk"] and "이전 제작" in bf["txt"], [bf["err"], bf["txt"][:40]])
    pg.evaluate("()=>{ try{ toggleBelowFold(false); }catch(e){} }")
    pg.wait_for_timeout(400)
    bad404 = [m for m in media if m[0] >= 400]
    check(f"[{tag}] 보관함 파일 404·오류 응답 0건", len(bad404) == 0, bad404[:3])

    # ── 7) 다시 잠그면 탭이 사라진다 ───────────────────────────────────
    pg.evaluate("()=>{ try{ admLogout(); }catch(e){} }")
    pg.wait_for_timeout(900)
    after = pg.evaluate("""()=>({tab: document.querySelectorAll('#adm-t-arc').length,
                                body: (function(){var b=document.getElementById('adm-body'); return b? b.hidden : null;})()})""")
    check(f"[{tag}] 잠그면 보관함 탭 DOM 0건", after["tab"] == 0 and after["body"] is True, after)
    pg.screenshot(path=f"{OUT}/{tag}_07_잠금복귀.png")

    check(f"[{tag}] pageerror 0", len(errs) == 0, errs[:3])
    b.close()


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    with sync_playwright() as p:
        if mode in ("all", "mobile"):
            run(p, 393, 852, 2, True, "m")
        if mode in ("all", "desktop"):
            run(p, 1280, 800, 1, False, "d")
    print("\nRESULT[%s]:" % mode, "ALL PASS" if not FAIL else ("FAIL %d: %s" % (len(FAIL), FAIL[:6])), flush=True)
    sys.exit(1 if FAIL else 0)
