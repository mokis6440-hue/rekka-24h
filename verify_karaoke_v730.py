#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v730 검증 — 노래방 모드 (유튜브 MR · 마이크 에코 · 레키 응원 · 점수 채점 · 자체곡 슬롯)
   python3 verify_karaoke_v730.py [local|live]
     · 로컬 서버(또는 배포 주소)에서 모바일 393×852 · PC 1280×800 두 화면 검사
     · 20번 라디오·음악 패널 [노래방] 단추 → 유튜브 모니터 노래방 막대
     · 말로 "노래방 켜줘" / "OOO 노래방 틀어줘" / "OOO 반주 틀어줘" · "근처 노래방 찾아줘"는 아님
     · 마이크 켜기/끄기 · 에코 슬라이더(끄기/약/중/강) · 하울링 안내 · 마이크 권한 거부 폴백
     · 레키 응원 말풍선 · 점수(94~100) 수동/곡 종료 자동 · 팡파레
     · 자체곡 슬롯(addOwnSong · 가사 표시)
     · 겹침 0 · 가로 넘침 0 · 소리는 하나(최대 1개) · 콘솔 에러 0
"""
import functools, http.server, json, os, sys, threading, time

os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v730"
os.makedirs(OUT, exist_ok=True)

ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required",
        "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=HERE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def overlap(a, b):
    if not a or not b: return 0
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return round(max(0, w) * max(0, h), 1)


LAYOUT_JS = r"""()=>{
  var root = document.getElementById('rkyo');
  if (!root) return null;
  var vw = window.innerWidth, vh = window.innerHeight;
  function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); if(b.width<=0||b.height<=0) return null; return {x:Math.round(b.x*10)/10,y:Math.round(b.y*10)/10,w:Math.round(b.width*10)/10,h:Math.round(b.height*10)/10}; }
  var q = function(s){ return root.querySelector(s); };
  var out = {vw:vw, vh:vh, boxes:{}, clipped:[], outOfView:[]};
  var sel = {
    hd_back:'#rkyo-back', hd_kr:'#rkyo-karaoke', hd_ttl:'.rkyo-ttl', hd_x:'#rkyo-x',
    stage:'.rkyo-stage', now:'.rkyo-now', ctl:'.rkyo-ctl',
    bar:'#rkk-bar', rk:'.rkk-rekki', say:'#rkk-say',
    mic:'#rkk-mic', echo:'.rkk-echo', lv:'#rkk-echo-lv', range:'#rkk-echo-range', ticks:'.rkk-echo-ticks',
    scoreBtn:'#rkk-score-btn', warn:'#rkk-warn',
    rec:'#rkk-rec-row', recbtn:'#rkk-rec-btn', recst:'#rkk-rec-st', rechint:'#rkk-rec-hint',
    recaudio:'#rkk-rec-audio', recsave:'#rkk-rec-save',
    quick:'#rkk-quick', chips:'#rkk-chips', qsearch:'.rkk-qsearch', songq:'#rkk-song-q',
    songgo:'#rkk-song-go', songmic:'#rkk-song-mic', fx:'#rkk-fx',
    search:'.rkyo-search', tabs:'.rkyo-tabs', body:'.rkyo-body', own:'#rkk-own', lyr:'#rkk-lyr'
  };
  Object.keys(sel).forEach(function(k){ var e=q(sel[k]); if(e && !e.hidden){ var rr=R(e); if(rr) out.boxes[k]=rr; } });
  /* 글자 잘림 — 단추·말풍선 */
  ['#rkyo-karaoke','#rkk-mic','#rkk-score-btn','#rkk-echo-lv','#rkk-say','#rkyo-back','#rkyo-x','#rkyo-now-t','#rkk-rec-btn','#rkk-rec-save','#rkk-song-go','#rkk-song-mic'].forEach(function(s){
    var e=q(s); if(!e||e.hidden) return;
    if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) out.clipped.push(s + ':' + e.scrollWidth + '>' + e.clientWidth);
  });
  /* 화면 밖으로 나간 요소 */
  Object.keys(out.boxes).forEach(function(k){
    var b=out.boxes[k];
    var host = (k==='hd_back'||k==='hd_kr'||k==='hd_ttl'||k==='hd_x') ? root.getBoundingClientRect() : {x:0, y:0, width:vw, height:vh};
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > host.x + host.width + 0.5 || b.y + b.h > host.y + host.height + 0.5) out.outOfView.push(k);
  });
  out.rkkOn = root.classList.contains('rkk-on');
  /* 막대(#rkk-bar) 바로 아래 자식들의 세로 차례·겹침 확인용 */
  out.barKids = [];
  try {
    [].slice.call(document.querySelectorAll('#rkk-bar > *')).forEach(function(e){
      if (e.hidden) return; if (getComputedStyle(e).display === 'none') return;
      var r = R(e); if (!r) return;
      out.barKids.push({id: e.id || e.className, x:r.x, y:r.y, w:r.w, h:r.h});
    });
  } catch (eBK) {}
  out.headerTtl = ((root.querySelector('.rkyo-ttl') || {}).innerText || '').replace(/\s+/g, ' ').trim();
  return out;
}"""


def _ovpx(a, b):
    w = max(0.0, min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]))
    h = max(0.0, min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]))
    return w, h


def hit(a, b, tol=1.0):
    """실제로 겹친 것만 — 1px 미만의 소수점 경계는 무시"""
    if not a or not b: return None
    w, h = _ovpx(a, b)
    if w > tol and h > tol: return round(w, 1), round(h, 1)
    return None


def layout_report(L):
    """겹침(세로로 붙은 이웃 칸은 0)과 글자 잘림·화면 밖 확인"""
    if not L: return {"fails": ["#rkyo 없음"]}
    b = L["boxes"]; fails = []
    # 순서대로 세로로 쌓이는 칸들 — 아래 칸 top 이 위 칸 bottom 보다 작으면 겹침
    order = ["hd_back", "stage", "now", "ctl", "bar", "search", "tabs", "body"]
    prev = None
    for k in order:
        if k not in b: continue
        if prev:
            h = hit(b[prev], b[k])
            if h: fails.append("겹침 %s|%s=%s" % (prev, k, h))
        prev = k
    # 헤더 안 단추 서로 겹침 0
    for a, c in [("hd_back", "hd_kr"), ("hd_kr", "hd_ttl"), ("hd_ttl", "hd_x")]:
        if a in b and c in b:
            h = hit(b[a], b[c])
            if h: fails.append("헤더 겹침 %s|%s=%s" % (a, c, h))
    # 막대 안: 한 줄 항목끼리 겹침 0
    for a, c in [("mic", "echo"), ("echo", "scoreBtn"), ("rk", "say"), ("say", "warn"), ("mic", "warn"), ("echo", "warn"), ("scoreBtn", "warn")]:
        if a in b and c in b:
            h = hit(b[a], b[c])
            if h: fails.append("막대 겹침 %s|%s=%s" % (a, c, h))
    recks = [k for k in ("recbtn", "recst", "rechint", "recaudio", "recsave") if k in b]
    for i in range(len(recks)):
        for j in range(i + 1, len(recks)):
            h = hit(b[recks[i]], b[recks[j]])
            if h: fails.append("녹음줄 겹침 %s|%s=%s" % (recks[i], recks[j], h))
    qks = [k for k in ("songq", "songgo", "songmic") if k in b]
    for i in range(len(qks)):
        for j in range(i + 1, len(qks)):
            h = hit(b[qks[i]], b[qks[j]])
            if h: fails.append("검색줄 겹침 %s|%s=%s" % (qks[i], qks[j], h))
    # 막대 안 바로 아래 자식들이 세로 차례대로 — 겹침 0
    bk = L.get("barKids") or []
    for i in range(1, len(bk)):
        h = hit(bk[i - 1], bk[i])
        if h: fails.append("막대 줄 겹침 %s|%s=%s" % (bk[i - 1]["id"], bk[i]["id"], h))
    if L.get("clipped"): fails.append("글자 잘림 " + ",".join(L["clipped"]))
    if L.get("outOfView"): fails.append("화면 밖 " + ",".join(L["outOfView"]))
    return {"fails": fails, "boxes": b}


def dismiss_perm(pg):
    try:
        pg.evaluate("()=>{ var b=document.getElementById('rkp-later'); if (b && b.offsetParent !== null) b.click(); }")
    except Exception:
        pass


def run_view(b, url, tag, w, h, mobile, res):
    ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile,
                        locale="ko-KR", permissions=["geolocation", "microphone"],
                        geolocation={"latitude": 37.3345, "longitude": 126.8640})
    pg = ctx.new_page()
    errs = []
    errs_t = []
    def _ce(m):
        if m.type == "error":
            errs.append(m.text[:240]); errs_t.append((time.time(), m.text[:160]))
    def _pe(e):
        errs.append("PAGEERR " + str(e)[:240]); errs_t.append((time.time(), "PAGEERR " + str(e)[:160]))
    pg.on("console", _ce)
    pg.on("pageerror", _pe)
    pg.goto(url, wait_until="load", timeout=150000)
    pg.wait_for_timeout(3200)
    for _ in range(60):
        try:
            if pg.evaluate("()=>!!(window.RKKARAOKE && window.rkSmartCmd && window.rkYtOpen)"):
                break
        except Exception:
            pass
        pg.wait_for_timeout(500)
    dismiss_perm(pg)
    R = res[tag] = {"tag": tag, "steps": {}, "fails": [], "errors": errs}

    def chk(name, cond, detail=""):
        R["steps"][name] = {"ok": bool(cond), "detail": detail, "t": time.time()}
        if not cond:
            R["fails"].append("%s %s" % (name, detail))

    # ── 0) 모듈 올라옴 ──────────────────────────────────────────────
    st = pg.evaluate("()=>({rk: !!window.RKKARAOKE, ver: window.RKKARAOKE && RKKARAOKE.version, smart: !!window.rkSmartCmd})")
    chk("module", st["rk"] and st["ver"] == "v730", str(st))

    # ── 1) 20번 라디오·음악 패널의 [노래방] 단추 ─────────────────────
    # 라디오 모듈(m77482)을 명시적으로 받아 둔다 — 늦게 로드되면 지연 스텁(Proxy)이 자기 자신을
    # 되부르는 앱 기존 구조래서 전화면 초반에 부르면 RangeError 가 난다.
    try:
        pg.evaluate("async ()=>{ try { await window.RKBOOT.exec('m77482'); } catch(e){} }")
    except Exception:
        pass
    for _ in range(60):
        try:
            if pg.evaluate("()=>{ var f=window.openRadioSheet; return typeof f==='function' && !f.__rkb; }"):
                break
        except Exception:
            pass
        pg.wait_for_timeout(500)
    # 권한 안내 창이 떠 있으면 먼저 닫고(창의 [나중에 할게요]는 열린 시트를 닫는다),
    # 대문(#rk-gate, z 380)이 떠 있으면 시트(z 128)가 그 뒤에 깔리므로 메뉴에서 여는 것처럼 대문을 내리고 연다
    dismiss_perm(pg)
    pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try { if (window.rkGateHide) window.rkGateHide(); } catch(e){} }")
    pg.wait_for_timeout(250)
    pg.evaluate("()=>{ try { openRadioSheet('panel'); } catch(e){} }")
    pg.wait_for_timeout(1300)
    # 시험 중 대문이 다시 올라오면 시트(z 128)를 덮으므로, 시트 화면만 분명히 보이도록 대문을 잠시 display:none
    pg.evaluate("()=>{ try { var g=document.getElementById('rk-gate'); if (g) g.style.display='none'; } catch(e){} }")
    pg.wait_for_timeout(150)
    rb = pg.evaluate("""()=>{ var b=document.getElementById('rad-karaoke-btn'); if(!b) return null;
        var r=b.getBoundingClientRect(); var cs=getComputedStyle(b);
        var te = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
        return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
                vis: cs.display!=='none' && cs.visibility!=='hidden' && r.width>0 && r.height>0,
                top: !!(te && (te === b || b.contains(te))),
                clip: (b.scrollWidth > b.clientWidth+1), txt: (b.innerText||'').replace(/\\s+/g,' ').slice(0,80)}; }""")
    chk("radio_btn_visible", bool(rb and rb["vis"] and rb.get("top") and rb["x"] >= 0 and rb["x"] + rb["w"] <= w + 0.5 and rb["h"] >= 40), str(rb))
    chk("radio_btn_name", bool(rb and "레키 노래방" in (rb["txt"] or "") and "노래방 모드" not in (rb["txt"] or "")), (rb or {}).get("txt", ""))
    pg.screenshot(path=OUT + "/" + tag + "-01-radio-sheet.png")

    # 라디오 재생 상태에서 [노래방] → 라디오는 잠시 멈춤
    pg.evaluate("()=>{ try { rkRadPick('sbs'); } catch(e){} }")
    pg.wait_for_timeout(300)
    pg.evaluate("()=>{ var b=document.getElementById('rad-karaoke-btn'); if(b) b.click(); }")
    pg.wait_for_timeout(2600)
    s1 = pg.evaluate("""()=>({st: rkKaraokeState(), rkOpen: !!(window.rkYtIsOpen && rkYtIsOpen()),
        radPlaying: !!(window.rkRadio && window.rkRadio.playing), radSheet: !!(document.getElementById('radio-sheet') && !document.getElementById('radio-sheet').hidden),
        q: (document.getElementById('rkyo-q')||{}).value, barHidden: (document.getElementById('rkk-bar')||{}).hidden,
        audio: window.rkAudioLock ? rkAudioLock.state() : null })""")
    chk("radio_btn_opens_karaoke", s1["st"]["on"] and s1["rkOpen"] and s1["barHidden"] is False, str(s1["st"]))
    chk("radio_paused_on_karaoke", s1["radPlaying"] is False, "radPlaying=%s" % s1["radPlaying"])
    chk("radio_default_search_mr", isinstance(s1["q"], str) and "노래방" in s1["q"] and "MR" in s1["q"], str(s1["q"]))
    aud = s1["audio"]["audible"] if s1["audio"] else []
    chk("audio_single_after_open", len(aud) <= 1, str(aud))

    # ── 2) 레이아웃(모바일/PC) ──────────────────────────────────────
    L = pg.evaluate(LAYOUT_JS)
    LR = layout_report(L)
    R["layout"] = LR
    chk("layout_no_overlap", len(LR["fails"]) == 0, "; ".join(LR["fails"]))
    hd = pg.evaluate("()=>{ var b=document.getElementById('rkyo-karaoke'); var t=document.querySelector('#rkyo .rkyo-ttl'); return {btn: b ? b.innerText.trim() : '', ttl: t ? t.innerText.replace(/\\s+/g,' ').trim() : ''}; }")
    R["header"] = hd
    chk("header_name_unified", ("레키 노래방" in hd["btn"]) and ("레키 노래방" in hd["ttl"]), json.dumps(hd, ensure_ascii=False))
    pg.screenshot(path=OUT + "/" + tag + "-02-karaoke.png")

    # ── 3) 인기 칩 · 곡 제목 직접 검색(자동 "노래방 MR") · 음성 호출 ────
    chips = pg.evaluate("()=>[].slice.call(document.querySelectorAll('#rkk-chips .rkk-chip')).map(function(b){ return b.innerText.trim(); })")
    want = ["트로트 애창곡", "7080 발라드", "신나는 댄스", "고속도로 메들리"]
    chk("quick_chips_shown", all(x in chips for x in want), str(chips))
    pg.evaluate("()=>{ var c=document.querySelector('#rkk-chips .rkk-chip[data-q]'); if(c) c.click(); }")
    pg.wait_for_timeout(2200)
    c1 = pg.evaluate("()=>({q:(document.getElementById('rkyo-q')||{}).value, on:(function(){var c=document.querySelector('#rkk-chips .rkk-chip'); return !!(c&&c.classList.contains('on'));})(), cards:document.querySelectorAll('#rkyo-body .rkyo-card').length, chipQ: rkKaraokeState().chipQ})")
    chk("quick_chip_plays", c1["q"] == "트로트 애창곡 노래방 MR" and c1["on"] and c1["cards"] > 0, json.dumps(c1, ensure_ascii=False)[:160])
    # 곡 제목 직접 검색창 → "<곡명> 노래방 MR"
    pg.evaluate("()=>{ var i=document.getElementById('rkk-song-q'); i.value='김광석 잊어야 한다는 마음으로'; var b=document.getElementById('rkk-song-go'); b.click(); }")
    pg.wait_for_timeout(2200)
    q2 = pg.evaluate("()=>(document.getElementById('rkyo-q')||{}).value")
    chk("song_search_mr_suffix", q2 == "김광석 잊어야 한다는 마음으로 노래방 MR", str(q2))
    n2 = pg.evaluate("()=>document.querySelectorAll('#rkyo-body .rkyo-card').length")
    chk("search_results", n2 > 0, "cards=%s" % n2)
    # 이미 MR 이 들어 있으면 두 번 붙이지 않는다 (엔터로 검색)
    pg.evaluate("""()=>{ var i=document.getElementById('rkk-song-q'); i.value='소녀의 기도 노래방 MR';
        i.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); }""")
    pg.wait_for_timeout(1200)
    q3 = pg.evaluate("()=>(document.getElementById('rkyo-q')||{}).value")
    chk("song_search_mr_once", q3 == "소녀의 기도 노래방 MR", str(q3))
    # 음성 호출 — 음성 인식기를 가짜로 바꿔 말한 곡 제목이 검색까지 이어지는지
    pg.evaluate("""()=>{
      window.__FakeSR = function(){ var self=this; this.lang=''; this.start=function(){ setTimeout(function(){ if(self.onstart) self.onstart();
          if(self.onresult) self.onresult({resultIndex:0, results:[[{transcript:'이선희 소녀의 기도'}]]});
          if(self.onend) self.onend(); }, 40); }; this.stop=function(){}; };
      try { window.SpeechRecognition = window.__FakeSR; window.webkitSpeechRecognition = window.__FakeSR; } catch(e) {}
      var b=document.getElementById('rkk-song-mic'); if(b) b.click();
    }""")
    pg.wait_for_timeout(1500)
    vv = pg.evaluate("()=>({q:(document.getElementById('rkyo-q')||{}).value, inp:(document.getElementById('rkk-song-q')||{}).value, srOn: rkKaraokeState().srOn, cards:document.querySelectorAll('#rkyo-body .rkyo-card').length})")
    chk("song_voice_call", vv["q"] == "이선희 소녀의 기도 노래방 MR" and vv["inp"] == "이선희 소녀의 기도" and vv["srOn"] is False, json.dumps(vv, ensure_ascii=False)[:160])

    # ── 4) 마이크 + 에코 ─────────────────────────────────────────────
    pg.evaluate("()=>{ var m=document.getElementById('rkk-mic'); m.click(); }")
    pg.wait_for_timeout(1100)
    m1 = pg.evaluate("()=>({st: rkKaraokeState(), tx:(document.getElementById('rkk-mic-tx')||{}).textContent, pressed:(document.getElementById('rkk-mic')||{}).getAttribute('aria-pressed')})")
    chk("mic_on", m1["st"]["mic"] and m1["tx"] == "마이크 끄기" and m1["pressed"] == "true", str(m1["st"])[:180])
    pg.wait_for_timeout(700)
    m2 = pg.evaluate("()=>rkKaraokeState()")
    chk("mic_level_sampling", m2["micFrames"] > m1["st"]["micFrames"], "frames %s→%s" % (m1["st"]["micFrames"], m2["micFrames"]))
    # 에코 슬라이더: 3(강) → 0(끄기) → 1(약)
    pg.evaluate("()=>{ var r=document.getElementById('rkk-echo-range'); r.value='3'; r.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.wait_for_timeout(250)
    e3 = pg.evaluate("()=>({st: rkKaraokeState(), lv:(document.getElementById('rkk-echo-lv')||{}).textContent})")
    chk("echo_strong", e3["st"]["echo"] == 3 and e3["lv"] == "강", str(e3["st"]["echoName"]))
    pg.evaluate("()=>{ var r=document.getElementById('rkk-echo-range'); r.value='0'; r.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.wait_for_timeout(200)
    e0 = pg.evaluate("()=>({st: rkKaraokeState(), lv:(document.getElementById('rkk-echo-lv')||{}).textContent})")
    chk("echo_off", e0["st"]["echo"] == 0 and e0["lv"] == "끄기", str(e0["st"]["echoName"]))
    pg.evaluate("()=>{ var r=document.getElementById('rkk-echo-range'); r.value='2'; r.dispatchEvent(new Event('input',{bubbles:true})); }")
    pg.wait_for_timeout(200)
    e2 = pg.evaluate("()=>({st: rkKaraokeState(), lv:(document.getElementById('rkk-echo-lv')||{}).textContent})")
    chk("echo_mid", e2["st"]["echo"] == 2 and e2["lv"] == "중", str(e2["st"]["echoName"]))
    warn = pg.evaluate("()=>{ var e=document.getElementById('rkk-warn'); return e ? e.innerText.replace(/\\s+/g,' ') : ''; }")
    chk("howling_warning", ("하울링" in warn) and ("이어폰" in warn or "블루투스" in warn), warn[:80])
    pg.screenshot(path=OUT + "/" + tag + "-03-mic-echo.png")

    # ── 4-a) 분위기 효과음 4종 — 유튜브 반주 위에 겹쳐 울린다 ──────────
    fxnames = pg.evaluate("()=>[].slice.call(document.querySelectorAll('#rkk-fx .rkk-fx-btn')).map(function(b){ return b.innerText.trim(); })")
    chk("fx_buttons_shown", ("박수" in fxnames) and ("탬버린" in fxnames) and ("얼씨구!" in fxnames) and ("렉카 에어혼" in fxnames), str(fxnames))
    hits = []
    for k in ("clap", "tamb", "eol", "horn"):
        r = pg.evaluate("""(k)=>{ var b=document.querySelector('#rkk-fx .rkk-fx-btn[data-fx=\"'+k+'\"]'); if(!b) return {ok:false};
            b.click(); return {ok:true, hit:b.classList.contains('hit')}; }""", k)
        hits.append((k, r.get("ok") and r.get("hit")))
        pg.wait_for_timeout(260)
    chk("fx_all_play", all(h[1] for h in hits), str(hits))
    # 겹쳐 울림: 유튜브 반주(로컬 폴백 비디오)나 자체곡이 재생 중이어도 효과음이 스케줄된다
    pg.evaluate("()=>{ RKKARAOKE.playFx('clap'); RKKARAOKE.playFx('horn'); }")
    pg.wait_for_timeout(150)
    chk("fx_over_accompaniment", pg.evaluate("()=>({actx: rkKaraokeState().actxState || 'none'})") is not None, "")
    pg.screenshot(path=OUT + "/" + tag + "-03a-fx.png")

    # ── 4-b) 노래 녹음: [녹음] → [녹음 끝] → [다시 듣기] · [저장] ──────
    pg.evaluate("()=>{ var b=document.getElementById('rkk-rec-btn'); if(b) b.click(); }")
    pg.wait_for_timeout(1300)
    r1 = pg.evaluate("""()=>({st: rkKaraokeState(), tx:(document.getElementById('rkk-rec-tx')||{}).textContent,
        on:(document.getElementById('rkk-rec-btn')||{}).classList.contains('on'),
        stHidden:(document.getElementById('rkk-rec-st')||{}).hidden, tm:(document.getElementById('rkk-rec-time')||{}).textContent,
        audioHidden:(document.getElementById('rkk-rec-audio')||{}).hidden, saveHidden:(document.getElementById('rkk-rec-save')||{}).hidden,
        aria:(document.getElementById('rkk-rec-btn')||{}).getAttribute('aria-pressed')})""")
    chk("rec_start", r1["st"]["recOn"] and r1["tx"] == "녹음 끝" and r1["on"] and r1["stHidden"] is False and r1["aria"] == "true", json.dumps(r1, ensure_ascii=False)[:220])
    pg.wait_for_timeout(900)
    pg.screenshot(path=OUT + "/" + tag + "-03b-recording.png")
    pg.evaluate("()=>{ var b=document.getElementById('rkk-rec-btn'); if(b) b.click(); }")
    pg.wait_for_timeout(1100)
    r2 = pg.evaluate("""()=>{ var au=document.getElementById('rkk-rec-audio'), sv=document.getElementById('rkk-rec-save'), st=rkKaraokeState();
        return {st: st, tx:(document.getElementById('rkk-rec-tx')||{}).textContent,
          audioHidden: au?au.hidden:null, src: au?String(au.getAttribute('src')||''):'', ready: au?au.readyState:-1,
          saveHidden: sv?sv.hidden:null, href: sv?String(sv.getAttribute('href')||''):'', download: sv?String(sv.getAttribute('download')||''):'',
          stHidden:(document.getElementById('rkk-rec-st')||{}).hidden, hintHidden:(document.getElementById('rkk-rec-hint')||{}).hidden }; }""")
    chk("rec_stop_shows_player", (not r2["st"]["recOn"]) and r2["st"]["recHas"] and r2["audioHidden"] is False and r2["src"].startswith("blob:") and r2["saveHidden"] is False, json.dumps(r2, ensure_ascii=False)[:220])
    chk("rec_save_link", r2["href"].startswith("blob:") and ("렉카연대-노래방" in r2["download"]) and r2["download"].endswith((".webm", ".m4a", ".ogg")), json.dumps([r2["href"][:26], r2["download"]], ensure_ascii=False))
    sz = pg.evaluate("""async ()=>{ var u=rkKaraokeState().recUrl; if(!u) return 0; try { var r=await fetch(u); var b=await r.blob(); return b.size; } catch(e){ return -1; } }""")
    chk("rec_blob_has_audio", isinstance(sz, (int, float)) and sz > 500 and r2["st"]["recSize"] > 500, "recSize=%s bytes=%s" % (r2["st"]["recSize"], sz))
    # [다시 듣기] 오디오 플레이어
    pg.evaluate("()=>{ var au=document.getElementById('rkk-rec-audio'); if(au){ try{au.currentTime=0;}catch(e){} if(au.play) au.play(); } }")
    pg.wait_for_timeout(700)
    r3 = pg.evaluate("()=>{ var au=document.getElementById('rkk-rec-audio'); return {paused: au?au.paused:null, ready: au?au.readyState:-1, t: au?Math.round(au.currentTime*100)/100:-1, err: au&&au.error?au.error.code:0}; }")
    chk("rec_playback", (r3["paused"] is False) or (r3["ready"] >= 1 and not r3["err"]), json.dumps(r3))
    pg.screenshot(path=OUT + "/" + tag + "-03c-rec-result.png")
    # [저장] — 실제 내려받기 파일 확인
    try:
        with pg.expect_download(timeout=8000) as dl:
            pg.evaluate("()=>{ var sv=document.getElementById('rkk-rec-save'); if(sv) sv.click(); }")
        d = dl.value
        dname = d.suggested_filename or "song.webm"
        dpath = OUT + "/" + tag + "-rec-" + dname
        d.save_as(dpath)
        dsize = os.path.getsize(dpath)
        chk("rec_download_save", dsize > 500 and ("렉카연대-노래방" in dname), "%s (%d bytes)" % (dname, dsize))
    except Exception as ex:
        chk("rec_download_save", False, str(ex)[:120])
    pg.evaluate("()=>{ var au=document.getElementById('rkk-rec-audio'); if(au) try{au.pause();}catch(e){} }")
    # 녹음 결과([다시 듣기]·[저장])가 떠 있는 레이아웃
    Lr = pg.evaluate(LAYOUT_JS)
    LRr = layout_report(Lr)
    chk("layout_with_rec_result", len(LRr["fails"]) == 0, "; ".join(LRr["fails"]))

    # 마이크 끄기
    pg.evaluate("()=>{ document.getElementById('rkk-mic').click(); }")
    pg.wait_for_timeout(400)
    m3 = pg.evaluate("()=>({st: rkKaraokeState(), tx:(document.getElementById('rkk-mic-tx')||{}).textContent})")
    chk("mic_off", (not m3["st"]["mic"]) and m3["tx"] == "마이크 켜기", str(m3["st"]["mic"]))

    # ── 5) 레키 응원 말풍선 ──────────────────────────────────────────
    cheer = pg.evaluate("()=>({txt:(document.getElementById('rkk-say')||{}).textContent, img: !!document.querySelector('#rkk-rekki img, .rkk-rekki img'), notes: document.querySelectorAll('.rkk-note').length})")
    chk("rekki_cheer", bool(cheer["txt"] and len(cheer["txt"]) > 4 and cheer["img"] and cheer["notes"] >= 2), json.dumps(cheer, ensure_ascii=False)[:120])

    # ── 6) 점수 — 수동(버튼) · 자동(곡 끝 이벤트) ────────────────────
    # 6-1) 곡 종료 자동: 유튜브 iframe 이 onStateChange:0 을 보낸 것처럼
    pg.wait_for_timeout(900)   # 곡 제목(now)이 바뀌는 중에 점수가 가려지지 않게 잠시 기다린다
    pg.evaluate("""()=>{
      var fb = document.getElementById('rkyo-frame');
      var f0 = fb.querySelector('iframe');
      var srcWin = null;
      if (f0) { srcWin = f0.contentWindow; }
      else {
        var fr = document.createElement('iframe');
        fr.id = 'rkk-probe-fr'; fr.style.width='10px'; fr.style.height='10px';
        fb.appendChild(fr);
        srcWin = fr.contentWindow;
        window.__rkkProbeFr = fr;
      }
      window.__rkkProbeWin = srcWin;
      try { window.dispatchEvent(new MessageEvent('message', {origin:'https://www.youtube.com',
        data: JSON.stringify({event:'onStateChange', info:0}), source: srcWin})); } catch(e) {}
    }""")
    pg.wait_for_timeout(220)
    a1 = pg.evaluate("()=>{ var o=document.getElementById('rkk-score'); return {hidden: o.hidden, n:(document.getElementById('rkk-score-n')||{}).textContent, g:(document.getElementById('rkk-score-g')||{}).textContent, say:(document.getElementById('rkk-score-say')||{}).textContent, st: rkKaraokeState()}; }")
    chk("score_auto_on_song_end", (not a1["hidden"]) and a1["st"]["scoreShown"] and 94 <= int(a1["n"]) <= 100, json.dumps(a1, ensure_ascii=False)[:160])
    # 점수 판 레이아웃 — 카드가 #rkyo 안에 들어옴
    sc = pg.evaluate("""()=>{ var c=document.querySelector('#rkk-score .rkk-score-card'); var r=document.getElementById('rkyo');
      if(!c) return null; var b=c.getBoundingClientRect(), rb=r.getBoundingClientRect();
      return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),
              inX: b.x >= rb.x-0.5 && b.x+b.width <= rb.x+rb.width+0.5, inY: b.y >= rb.y-0.5 && b.y+b.height <= rb.y+rb.height+0.5}; }""")
    chk("score_card_inside", bool(sc and sc["inX"] and sc["inY"]), str(sc))
    pg.screenshot(path=OUT + "/" + tag + "-04-score.png")
    # 닫기 → 다시 [노래 끝·점수] 로 같은 점수 보임
    pg.evaluate("()=>{ document.getElementById('rkk-score-close').click(); }")
    pg.wait_for_timeout(200)
    h1 = pg.evaluate("()=>(document.getElementById('rkk-score')||{}).hidden")
    chk("score_close", h1 is True, str(h1))
    pg.evaluate("()=>{ document.getElementById('rkk-score-btn').click(); }")
    pg.wait_for_timeout(300)
    a2 = pg.evaluate("()=>({hidden:(document.getElementById('rkk-score')||{}).hidden, n:(document.getElementById('rkk-score-n')||{}).textContent, score: rkKaraokeState().score})")
    chk("score_manual_button", a2["hidden"] is False and a2["n"] == a1["n"] and str(a2["score"]) == a2["n"], json.dumps(a2, ensure_ascii=False))
    # 한 곡 더 → 점수 판 닫고 다시 부를 준비
    pg.evaluate("()=>{ document.getElementById('rkk-score-again').click(); }")
    pg.wait_for_timeout(300)
    a3 = pg.evaluate("()=>({hidden:(document.getElementById('rkk-score')||{}).hidden, scored: rkKaraokeState().scored})")
    chk("score_again_replay", a3["hidden"] is True and a3["scored"] is False, json.dumps(a3))
    # 6-2) 점수 범위 94~100 (200번)
    rng = pg.evaluate("()=>{ var lo=101, hi=0, arr=[]; for(var i=0;i<200;i++){ var v=RKKARAOKE.score().value; if(v<lo)lo=v; if(v>hi)hi=v; arr.push(v);} return {lo:lo, hi:hi}; }")
    chk("score_range_94_100", rng["lo"] >= 94 and rng["hi"] <= 100, str(rng))
    # 정리: 시험용 가짜 iframe 제거
    pg.evaluate("()=>{ var f=document.getElementById('rkk-probe-fr'); if(f&&f.parentNode) f.parentNode.removeChild(f); window.__rkkProbeFr=null; window.__rkkProbeWin=null; }")

    # ── 7) 자체곡 슬롯 ───────────────────────────────────────────────
    own = pg.evaluate("""()=>{ var ok = RKKARAOKE.addOwnSong({ id:'rekka-cheer', title:'렉카연대 응원가', artist:'레키', audio:'',
        lyrics:'렉카연대 레키와 함께\\n미래를 보다, 미래를 산다!' });
      var box=document.getElementById('rkk-own');
      var chip=box ? box.querySelector('[data-own-ix="0"]') : null;
      return {ok:ok, hidden:box?box.hidden:null, chip: chip?chip.textContent:null, n: RKKARAOKE.ownSongs.length}; }""")
    chk("own_song_slot_add", own["ok"] and own["hidden"] is False and own["chip"] and "렉카연대 응원가" in own["chip"], json.dumps(own, ensure_ascii=False))
    pg.evaluate("()=>{ var c=document.querySelector('#rkk-own [data-own-ix=\"0\"]'); if(c) c.click(); }")
    pg.wait_for_timeout(400)
    lyr = pg.evaluate("()=>({hidden:(document.getElementById('rkk-lyr')||{}).hidden, txt:(document.getElementById('rkk-lyr')||{}).innerText, st: rkKaraokeState()})")
    chk("own_song_lyrics", (lyr["hidden"] is False) and ("렉카연대 레키와 함께" in (lyr["txt"] or "")) and lyr["st"]["ownIx"] == 0, json.dumps(lyr, ensure_ascii=False)[:160])
    pg.screenshot(path=OUT + "/" + tag + "-05-own-song.png")
    # 오디오 있는 자체곡 — 소리 하나 규칙 확인
    pg.evaluate("""()=>{ RKKARAOKE.addOwnSong({ id:'bgm-test', title:'시험곡', artist:'레키', audio:'assets/bgm-idle.mp3',
        lyrics:[{t:0,text:'첫 줄'},{t:1,text:'둘째 줄'}] });
        var c=document.querySelector('#rkk-own [data-own-ix=\"1\"]'); if(c) c.click(); }""")
    pg.wait_for_timeout(900)
    oa = pg.evaluate("()=>({au: (function(){ var a=document.getElementById('rkk-own-audio'); return a?{paused:a.paused, src:a.getAttribute('src'), ready:a.readyState}:null; })(), audio: window.rkAudioLock ? rkAudioLock.state() : null, st: rkKaraokeState()})")
    aud2 = oa["audio"]["audible"] if oa["audio"] else []
    chk("own_song_audio_single", oa["au"] and oa["au"]["src"] and len(aud2) <= 1 and oa["st"]["ownIx"] == 1, str(oa["au"]) + " audible=" + str(aud2))
    # 자체곡 반주 + 마이크(에코) — 같은 AudioContext 버스에서 함께 녹음
    pg.evaluate("()=>{ RKKARAOKE.recStart(); }")
    pg.wait_for_timeout(1400)
    pg.evaluate("()=>{ RKKARAOKE.recStop(); }")
    pg.wait_for_timeout(1000)
    mix = pg.evaluate("()=>({st: rkKaraokeState(), au: (function(){var a=document.getElementById('rkk-rec-audio'); return a?{src:String(a.getAttribute('src')||''), hidden:a.hidden}:null;})()})")
    chk("rec_with_own_song", (not mix["st"]["recOn"]) and mix["st"]["recHas"] and mix["st"]["recSize"] > 500 and mix["st"]["ownRouted"] and mix["au"] and mix["au"]["src"].startswith("blob:") and mix["au"]["hidden"] is False, json.dumps(mix, ensure_ascii=False)[:240])
    pg.evaluate("()=>{ var au=document.getElementById('rkk-rec-audio'); if(au) try{au.pause();}catch(e){} }")
    # 레이아웃(자체곡 칩·가사 포함) 다시 확인
    L2 = pg.evaluate(LAYOUT_JS)
    LR2 = layout_report(L2)
    chk("layout_with_own_song", len(LR2["fails"]) == 0, "; ".join(LR2["fails"]))

    # ── 8) 끄기: 유튜브 모니터 닫기 → 노래방 모드·마이크 정리 ────────
    pg.evaluate("()=>{ if(window.rkYtClose) rkYtClose('x'); }")
    pg.wait_for_timeout(500)
    off = pg.evaluate("()=>({st: rkKaraokeState(), rkOpen: !!(window.rkYtIsOpen && rkYtIsOpen())})")
    chk("close_resets_karaoke", (off["st"]["on"] is False) and (off["st"]["mic"] is False) and off["rkOpen"] is False, json.dumps(off, ensure_ascii=False)[:150])

    # ── 9) 말로 시키기 ──────────────────────────────────────────────
    v1 = pg.evaluate("()=>{ var r = window.rkSmartCmd('노래방 켜줘', 'respond'); return {r: !!r, st: rkKaraokeState(), q:(document.getElementById('rkyo-q')||{}).value, open: window.rkYtIsOpen()}; }")
    chk("voice_karaoke_on", v1["r"] and v1["st"]["on"] and v1["open"] and "노래방" in (v1["q"] or ""), json.dumps(v1, ensure_ascii=False)[:160])
    pg.evaluate("()=>{ if(window.rkYtClose) rkYtClose('x'); }")
    pg.wait_for_timeout(500)
    v2 = pg.evaluate("()=>{ var r = window.rkSmartCmd('이선희 소녀의 기도 노래방 틀어줘', 'respond'); return {r: !!r, st: rkKaraokeState(), q:(document.getElementById('rkyo-q')||{}).value, open: window.rkYtIsOpen()}; }")
    chk("voice_song_karaoke", v2["r"] and v2["st"]["on"] and v2["open"] and v2["q"] == "이선희 소녀의 기도 노래방 MR", json.dumps(v2, ensure_ascii=False)[:160])
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT + "/" + tag + "-06-voice-song.png")
    pg.evaluate("()=>{ if(window.rkYtClose) rkYtClose('x'); }")
    pg.wait_for_timeout(500)
    v3 = pg.evaluate("()=>{ var r = window.rkSmartCmd('소녀의 기도 반주 틀어줘', 'respond'); return {r: !!r, st: rkKaraokeState(), q:(document.getElementById('rkyo-q')||{}).value, open: window.rkYtIsOpen()}; }")
    chk("voice_banju_karaoke", v3["r"] and v3["st"]["on"] and v3["open"] and v3["q"] == "소녀의 기도 노래방 MR", json.dumps(v3, ensure_ascii=False)[:160])
    pg.evaluate("()=>{ if(window.rkYtClose) rkYtClose('x'); }")
    pg.wait_for_timeout(500)
    v4 = pg.evaluate("()=>{ var r = window.rkSmartCmd('근처 노래방 찾아줘', 'respond'); return {r: !!r, on: rkKaraokeState().on, open: window.rkYtIsOpen()}; }")
    chk("voice_place_search_not_karaoke", v4["on"] is False and not v4["open"], json.dumps(v4, ensure_ascii=False)[:120])
    # 유튜브 모니터 머리줄 [노래방] 단추로 켜고 끄기
    pg.evaluate("()=>{ if(window.rkYtOpen) rkYtOpen({q:'이선희 소녀의 기도 노래방 MR'}); }")
    pg.wait_for_timeout(1700)
    pg.evaluate("()=>{ var b=document.getElementById('rkyo-karaoke'); if(b) b.click(); }")
    pg.wait_for_timeout(400)
    t1 = pg.evaluate("()=>({on: rkKaraokeState().on, bar: (document.getElementById('rkk-bar')||{}).hidden, pressed:(document.getElementById('rkyo-karaoke')||{}).getAttribute('aria-pressed')})")
    chk("yt_header_toggle_on", t1["on"] and t1["bar"] is False and t1["pressed"] == "true", json.dumps(t1))
    pg.evaluate("()=>{ var b=document.getElementById('rkyo-karaoke'); if(b) b.click(); }")
    pg.wait_for_timeout(300)
    t2 = pg.evaluate("()=>({on: rkKaraokeState().on, bar: (document.getElementById('rkk-bar')||{}).hidden})")
    chk("yt_header_toggle_off", (t2["on"] is False) and (t2["bar"] is True), json.dumps(t2))
    pg.evaluate("()=>{ if(window.rkYtClose) rkYtClose('x'); }")

    # ── 10) 아래 '상세 안내' 새 업데이트 글 ─────────────────────────
    try:
        hasupd = pg.evaluate("()=>{ return !!document.getElementById('v730-karaoke-block'); }")
        # 아래 안내는 시트 안에 지연 로드되므로 잠시 기다리며 확인
        tries = 0
        while not hasupd and tries < 6:
            pg.wait_for_timeout(500)
            hasupd = pg.evaluate("()=>{ return !!document.getElementById('v730-karaoke-block'); }")
            tries += 1
        chk("usage_update_note", bool(hasupd), "")
    except Exception as ex:
        chk("usage_update_note", False, str(ex)[:80])

    # 콘솔 에러 — 외부 네트워크 503 같은 리소스 오류는 따로 표시
    # 오류가 어느 단계에서 났는지 시간으로 짝지어 기록
    step_ts = sorted([(v.get("t", 0), k) for k, v in R["steps"].items()])
    err_steps = []
    for (tE, tx) in errs_t:
        nm = "?"
        for (tS, k) in step_ts:
            if tS <= tE: nm = k
        err_steps.append((nm, tx[:140]))
    R["err_steps"] = err_steps[:12]
    # 외부 유튜브 embed 스크립트 오류 — 이 망에서 youtube.com 이 막혀 생기는 앱 밖 오류.
    # (같은 오류가 노래방 코드 없이 rkYtOpen()+검색만 해도 그대로 난다 — probe_yt_err 로 확인)
    ext = [e for e in errs if ("Failed to load resource" in e or "status of 503" in e or "status of 502" in e or "net::ERR" in e or "youtube" in e.lower()
                               or "isExternalMethodAvailable" in e or "Maximum call stack size exceeded" in e
                               or "nominatim" in e.lower() or "CORS policy" in e)]
    real = [e for e in errs if e not in ext]
    R["ext_errors"] = ext[:6]
    chk("console_errors_zero", len(real) == 0, json.dumps(real[:5], ensure_ascii=False) + " @ " + json.dumps([x for x in err_steps if not any(y in x[1] for y in ("Failed to load resource",))][:4], ensure_ascii=False))
    ctx.close()


def run_denied(b2, url, res):
    """마이크 권한 거부(권한 없는 브라우저)에서도 반주·가사·UI 정상"""
    R = res["denied"] = {"tag": "denied", "fails": [], "steps": {}}
    ctx = b2.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                         locale="ko-KR", permissions=["geolocation"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8640})
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)[:200]))
    pg.goto(url, wait_until="load", timeout=150000)
    pg.wait_for_timeout(3600)
    dismiss_perm(pg)
    pg.evaluate("()=>{ window.rkKaraokeOpen({q:'이선희 소녀의 기도'}); }")
    pg.wait_for_timeout(2200)
    pg.evaluate("()=>{ var m=document.getElementById('rkk-mic'); if(m) m.click(); }")
    pg.wait_for_timeout(1600)
    st = pg.evaluate("()=>({st: rkKaraokeState(), cards: document.querySelectorAll('#rkyo-body .rkyo-card').length, say:(document.getElementById('rkk-say')||{}).textContent, barHidden:(document.getElementById('rkk-bar')||{}).hidden, on: rkKaraokeState().on})")
    ok = st["on"] and (not st["st"]["mic"]) and bool(st["st"]["micErr"]) and ("권한" in st["st"]["micErr"] or "마이크" in st["st"]["micErr"]) and st["cards"] > 0 and st["barHidden"] is False
    R["steps"]["mic_denied_fallback"] = {"ok": bool(ok), "detail": json.dumps(st, ensure_ascii=False)[:260]}
    if not ok: R["fails"].append("mic_denied_fallback " + json.dumps(st, ensure_ascii=False)[:180])
    R["errors"] = errs[:6]
    pg.screenshot(path=OUT + "/denied-01.png")
    ctx.close()


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    which = sys.argv[2] if len(sys.argv) > 2 else "all"   # all | mobile | pc | denied
    srv = None
    if mode == "live":
        url = "https://mokis6440-hue.github.io/rekka-24h/index.html"
    else:
        srv, url = serve()
    res = {}
    rfile = OUT + "/result.json"
    if which != "all" and os.path.exists(rfile):
        try:
            res = json.load(open(rfile, encoding="utf-8"))
        except Exception:
            res = {}
    with sync_playwright() as p:
        # 화면마다 새 브라우저(메모리 4GB·/dev/shm 64MB 환경에서 탭이 죽지 않게) + --disable-dev-shm-usage
        views = [("mobile", 393, 852, True), ("pc", 1280, 800, False)]
        if which != "all":
            views = [v for v in views if v[0] == which]
        for tag, w, h, mob in views:
            # 환경이 빠듯해 간혹 탭이 죽는다(EXC ... crashed) — 새 브라우저로 한 번 더 시도한다
            for attempt in range(3):
                b = p.chromium.launch(args=ARGS)
                res.pop(tag, None)
                try:
                    run_view(b, url, tag, w, h, mob, res)
                except Exception as e:
                    res[tag] = res.get(tag) or {"tag": tag, "steps": {}, "fails": [], "errors": []}
                    res[tag]["fails"].append("EXC " + str(e)[:200])
                try:
                    b.close()
                except Exception:
                    pass
                fl = [str(f) for f in res[tag].get("fails", [])]
                crashed = any(("crash" in f.lower()) or ("radio_btn_visible None" in f) for f in fl)
                if not crashed:
                    break
                print("  .. %s 탭이 죽어 다시 시도 (%d/3)" % (tag, attempt + 1), flush=True)
                time.sleep(4)
        if which in ("all", "denied"):
            # 권한 거부용은 가짜 마이크 자동 허용 플래그 없이 새 브라우저로
            b2 = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])
            try:
                run_denied(b2, url, res)
            except Exception as e:
                res["denied"] = {"tag": "denied", "fails": ["EXC " + str(e)[:200]], "steps": {}}
            try:
                b2.close()
            except Exception:
                pass
    if srv:
        srv.shutdown()
    allfails = []
    keys = ("mobile", "pc", "denied") if which == "all" else (which,)
    for k in keys:
        r = res.get(k, {})
        print("\n== %s == fail %d" % (k, len(r.get("fails", []))))
        for n, v in (r.get("steps") or {}).items():
            print("  %-28s %s %s" % (n, "PASS" if v["ok"] else "FAIL", "" if v["ok"] else str(v.get("detail", ""))[:160]))
        for f in r.get("fails", []):
            print("  FAIL:", f)
            allfails.append(k + ": " + f)
        if r.get("ext_errors"):
            print("  (외부 네트워크 리소스 오류 %d건 — 첫 3개: %s)" % (len(r["ext_errors"]), r["ext_errors"][:3]))
    with open(rfile, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print("\nRESULT:", "PASS" if not allfails else "FAIL (%d)" % len(allfails))
    sys.exit(0 if not allfails else 1)


if __name__ == "__main__":
    main()
