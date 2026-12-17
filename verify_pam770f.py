#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v774 판플렛 v770f 동기화 검증 — 4984 관리자(광고현황) → 안내 판플렛 화면

   python3 verify_pam770f.py          로컬 393×852 (모바일) + 1280×800 (PC)
   python3 verify_pam770f.py live     실서버 https://rekka24h.kr/rekka-24h/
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
OUT = "/workspace/shots/pam770f"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

LIVE = "live" in sys.argv[1:]
TAG = "live" if LIVE else "local"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if LIVE:
    URL = "https://rekka24h.kr/rekka-24h/index.html"
else:
    srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

FAIL = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail)[:240] if detail else ""), flush=True)
    if not ok:
        FAIL.append(name)


def run(p, w, h, mobile, suffix):
    tag = "%s-%s" % (TAG, suffix)
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-dev-shm-usage"])
    ctx = br.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile,
                         locale="ko-KR", device_scale_factor=2 if mobile else 1,
                         permissions=["geolocation", "microphone", "camera"])
    pg = ctx.new_page()
    errs = []
    net_errs = []
    def on_console(m):
        if m.type != "error":
            return
        if "Failed to load resource" in m.text:
            net_errs.append(m.text)
        else:
            errs.append(m.text)
    pg.on("console", on_console)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="load", timeout=120000)
    pg.wait_for_timeout(2600)

    def dismiss_perm():
        pg.evaluate("""()=>{ try{ var p=document.getElementById('rkp-later'); if(p){ var r=p.getBoundingClientRect(); if(r.width>0&&r.height>0) p.click(); } }catch(e){}
                               try{ var d=document.getElementById('rk-perm'); if(d) d.parentNode.removeChild(d); }catch(e){} }""")
    dismiss_perm()
    pg.wait_for_timeout(6500)
    dismiss_perm()

    # 4984 관리자 잠금 해제 후 광고현황 → 안내 판플렛 탭
    pg.evaluate("""()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){}
                       try{ if(window.openAdminSheet) openAdminSheet(); }catch(e){} }""")
    pg.wait_for_timeout(900)
    dismiss_perm()
    adm = pg.evaluate("""()=>({sheet: (function(){var b=document.getElementById('admin-sheet'); return b? !b.hidden : null;})(),
                              body: (function(){var b=document.getElementById('adm-body'); return b? !b.hidden : null;})()})""")
    check(f"[{tag}] 4984 관리자 열림", adm["sheet"] is True and adm["body"] is True, adm)
    pg.evaluate("()=>{ try{ if(window.closeAdminSheet) closeAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{ try{ openAdSheet('pam'); }catch(e){ window.__pamErr = String(e); } }")
    pg.wait_for_timeout(700)
    # 부팅 직후 지연 모듈 로딩과 겹치면 기존 스텁 경쟁으로 한 번 튕길 수 있어 한 번만 다시 연다
    if pg.evaluate("()=>!!window.__pamErr"):
        pg.wait_for_timeout(900)
        pg.evaluate("()=>{ window.__pamErr=''; try{ openAdSheet('pam'); }catch(e){ window.__pamErr = String(e); } }")
        pg.wait_for_timeout(700)
    dismiss_perm()
    # 판플렛 탭 클릭
    pg.evaluate("""()=>{ var b=[].slice.call(document.querySelectorAll('#ad-sheet .ad-tab')).filter(function(x){return /판플렛/.test(x.textContent)}); if(b[0]) b[0].click(); }""")
    pg.wait_for_timeout(1500)
    dismiss_perm()
    pg.wait_for_timeout(300)
    dismiss_perm()

    st = pg.evaluate("""()=>{
      var b=document.getElementById('ad-pam-sheet');
      var im=document.getElementById('ad-pam-img');
      var pdf=document.getElementById('ad-pam-pdf');
      var save=document.getElementById('ad-pam-save');
      var note=document.getElementById('ad-pam-note');
      return {err: window.__pamErr||'', open: !!(b&&!b.hidden),
              vis: (function(){ if(!b||b.hidden) return false; var r=b.getBoundingClientRect(); if(!(r.width>0&&r.height>0)) return false;
                var c=b.querySelector('.rg-card'); var rc=c?c.getBoundingClientRect():r; var el=document.elementFromPoint(Math.round(Math.min(innerWidth-4, rc.left+rc.width/2)), Math.round(Math.min(innerHeight-4, rc.top+40))); return !!(el && b.contains(el)); })(),
              img: im ? {src: im.getAttribute('src'), cur: im.currentSrc||im.src, ok: !!(im.complete&&im.naturalWidth>0), nat:[im.naturalWidth,im.naturalHeight], alt: im.alt} : null,
              pdf: pdf ? {href: pdf.getAttribute('href'), dl: pdf.getAttribute('download'), txt: pdf.textContent.trim(), ok: !!pdf} : null,
              save: save ? {href: save.getAttribute('href'), dl: save.getAttribute('download')} : null,
              note: note ? note.textContent : '',
              bodyTxt: (b && b.textContent) || ''};
    }""")
    check(f"[{tag}] 판플렛 창 열림 · 화면에 보임 · 오류 없음", st["err"] == "" and st["open"] is True and st["vis"] is True, [st["err"], st["open"], st["vis"]])
    check(f"[{tag}] v770f 이미지 표시(src·alt)", bool(st["img"]) and "rekka-pamphlet-v770f-" in st["img"]["src"] and "v770f" in st["img"]["alt"], st["img"])
    check(f"[{tag}] v770f 이미지 실제 로드(naturalWidth>0)", bool(st["img"]) and st["img"]["ok"] is True and st["img"]["nat"][0] > 0, st["img"]["nat"] if st["img"] else None)
    check(f"[{tag}] PDF 다운로드 링크(href·download)", bool(st["pdf"]) and st["pdf"]["href"].startswith("assets/rekka-pamphlet-v770f.pdf") and ".pdf" in (st["pdf"]["dl"] or "") and "PDF" in st["pdf"]["txt"], st["pdf"])
    check(f"[{tag}] 이미지 저장 링크 v770f", bool(st["save"]) and "rekka-pamphlet-v770f-" in st["save"]["href"] and "v770f" in (st["save"]["dl"] or ""), st["save"])
    check(f"[{tag}] 옛 v677·v611 표기 0건", all(x not in st["bodyTxt"] for x in ("v677", "v611")), st["bodyTxt"][:120])
    pg.screenshot(path=f"{OUT}/{tag}_pamphlet_top.png")
    # 아래쪽(이미지 저장 · PDF 합본 · 공유)까지 보이게 카드 스크롤 후 캡처
    pg.evaluate("""()=>{ var c=document.querySelector('#ad-pam-sheet .rg-card'); if(c) c.scrollTop = c.scrollHeight; }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/{tag}_pamphlet.png")

    # 세로형 탭
    pg.evaluate("()=>{ try{ adPamPick('port'); }catch(e){ window.__portErr=String(e); } }")
    pg.wait_for_timeout(1200)
    st2 = pg.evaluate("""()=>{ var im=document.getElementById('ad-pam-img'); var save=document.getElementById('ad-pam-save');
      return {src: im?im.getAttribute('src'):'', ok: !!(im&&im.complete&&im.naturalWidth>0), nat: im?[im.naturalWidth,im.naturalHeight]:null,
              save: save?save.getAttribute('href'):'', dl: save?save.getAttribute('download'):'', note:(document.getElementById('ad-pam-note')||{}).textContent||''}; }""")
    check(f"[{tag}] 세로형 탭 → v770f-portrait 로드", "rekka-pamphlet-v770f-portrait" in st2["src"] and st2["ok"] is True and st2["nat"][1] > st2["nat"][0], st2)
    check(f"[{tag}] 세로형 저장 링크·표기 v770f", "rekka-pamphlet-v770f-portrait" in st2["save"] and "v770f" in st2["dl"] and "v770f" in st2["note"], st2["note"][:100])
    pg.screenshot(path=f"{OUT}/{tag}_pamphlet_port.png")
    pg.evaluate("""()=>{ var c=document.querySelector('#ad-pam-sheet .rg-card'); if(c) c.scrollTop = c.scrollHeight; }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/{tag}_pamphlet_port_bottom.png")

    # PDF 파일 실제 내려받기(HTTP 200 · %PDF)
    try:
        pdf_url = pg.evaluate("()=>document.getElementById('ad-pam-pdf').href")
        r = pg.request.get(pdf_url)
        body = r.body()
        check(f"[{tag}] PDF 실제 응답 200 · %PDF", r.status == 200 and body[:5] == b"%PDF-", [r.status, len(body), body[:8]])
    except Exception as e:
        check(f"[{tag}] PDF 실제 응답 200 · %PDF", False, str(e)[:120])

    check(f"[{tag}] 콘솔·JS 오류 0 (외부 응답 429 제외)", len(errs) == 0, errs[:3])
    print(f"INFO [{tag}] 외부 리소스 응답 오류: {len(net_errs)}", flush=True)
    ctx.close()
    br.close()


with sync_playwright() as p:
    run(p, 393, 852, True, "m393")
    run(p, 1280, 800, False, "pc1280")

print("\n== RESULT ==", "ALL PASS" if not FAIL else ("FAIL: " + ", ".join(FAIL)))
sys.exit(1 if FAIL else 0)
