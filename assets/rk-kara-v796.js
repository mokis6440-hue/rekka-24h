/* ══════════════════════════════════════════════════════════════════════════
   v796 — 노래방 「가사 무대 모드」 + 레키 패밀리 마이크 교대 응원
   사장님 확정(2026-12-18):
     ① 가사 무대 모드(기본 켜짐)
        · 반주(YouTube MR)는 소리만 계속 흐르게 두고, 복잡한 유튜브 영상 화면은
          화면 밖으로 잠깐 물린다(#rkyo-frame 을 숨기지 않고 «화면 밖»으로 — 소리는 그대로).
        · 그 자리에 화려한 레키 패밀리 무대를 그대로 띄우고, 그 위에
          «크고 선명한 노래 가사»만 깔끔하게 올린다(현재 줄 크게 · 앞뒤 줄은 작고 흐리게).
        · 조명은 «적당하게» — 스포트라이트·네온·볼·음표의 밝기와 투명도를 낮추고
          가사 뒤에 차분한 남색 백라이트 판을 깔아 눈부심 없이 글씨가 또렷하게 읽힌다.
        · 가사가 없는 곡이면 오른쪽 위 «[반주 영상 보기]»가 또렷하게 빛나며 안내한다 —
          한 번 누르면 이 곡은 유튜브 반주 영상으로 돌아간다.
     ② 레키 패밀리 마이크 교대 — 재생 중 아빠·엄마·아들·막내 딸이 7초마다 차례로
        마이크와 스포트라이트를 받아 노래하고, 나머지 셋은 탬버린·박수를 흔들며 응원한다.
        (SVG 아이콘만 · 이모지 금지)
     ③ 가사는 ①자체곡 가사(RKKARAOKE.addOwnSong lyrics) ②사장님이 [가사 넣기]로 붙여 넣은
        가사(곡 제목별로 이 폰에 기억) 순서로 찾는다. 「[mm:ss] 가사」 형식이면 그 시각에 맞춰 넘어간다.
   기존 rk-karaoke-v730(v795 무대) 은 건드리지 않고 화면만 덧입힌다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkLyr796) return;
  window.__rkLyr796 = 1;

  var ON_KEY = 'rk_kara_lyr_stage_v1';     /* '1' 켜짐(기본) · '0' 꺼짐 */
  var FAM_KEY = 'rk_kara_fam_v1';          /* v813b — 레키 패밀리 응원단 워터마크 ON/OFF ('1' 기본 ON · '0' OFF) */
  var L_KEY = 'rk_kara_lyr_book_v1';       /* { 곡키: { tx: '가사 원문', at: 시각 } } */
  var SYNC_KEY = 'rk_kara_lyr_sync_v1';    /* { 곡키: 초 } — ±0.5초 수동 싱크 */
  var PER_LINE = 4.2;                      /* 시각 표시도 곡 길이도 없을 때 — 한 줄 4.2초 */
  var SING_MS = 7000;                      /* 마이크 교대 주기 */
  var SVG_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0"/><path d="M12 18v3.2"/><path d="M8.6 21.2h6.8"/></svg>';
  var SVG_TAMB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.3"/><circle cx="12" cy="7.3" r=".85" fill="currentColor"/><circle cx="16.3" cy="12" r=".85" fill="currentColor"/><circle cx="12" cy="16.7" r=".85" fill="currentColor"/><circle cx="7.7" cy="12" r=".85" fill="currentColor"/></svg>';
  var SVG_CLAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.2 11.4 9.7 4.9a1.4 1.4 0 0 1 2.6 1l-1.6 5.1"/><path d="M10.5 10.7 13 4a1.4 1.4 0 0 1 2.6 1l-2 5.9"/><path d="M13.5 11 15.5 6.4a1.4 1.4 0 0 1 2.6 1.1l-3.3 8.1a5.2 5.2 0 0 1-7.6 2.3l-2.6-2a1.4 1.4 0 0 1 1.7-2.2l1.8 1.1"/></svg>';
  var SVG_NOTE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 17.5V6.2l10-2v9.6a3.2 3.2 0 1 1-1.8-2.9V7.4l-6.4 1.3v8.2A3.2 3.2 0 1 1 9 17.9V17.5Z"/></svg>';
  var FAM = ['dad', 'mom', 'son', 'daughter'];
  var FAM_NM = { dad: '아빠 레키', mom: '엄마 레키', son: '아들 레키', daughter: '막내 딸 레키' };

  var S = {
    on: true, prefOn: true, autoVidKey: '', built: 0, timer: 0, key: '', lines: [], idx: -1, t0: 0, ct: -1,
    playing: false, singer: -1, shake: 0, lastPaint: 0, editing: 0, autoVid: 0,
    times: [], dur: 0, anchor: 0, anchorAt: 0, raf: 0, offset: 0, prog: 0, famOn: true
  };
  try { S.famOn = (localStorage.getItem('rk_kara_fam_v1') !== '0'); } catch (eFam0) {}

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }

  /* ── 켜짐/꺼짐 기억 ─────────────────────────────────────────────────────── */
  function readOn() {
    try {
      var v = localStorage.getItem(ON_KEY);
      if (v === '0') return false;
      if (v === '1') return true;
    } catch (e) {}
    return true;              /* 기본 활성화(사장님 확정) */
  }
  function saveOn(on) { try { localStorage.setItem(ON_KEY, on ? '1' : '0'); } catch (e) {} }
  /* ── v813b — 레키 패밀리 응원단 워터마크 ON/OFF (1터치 스위치 · 이 폰에 기억) ── */
  function readFamOn() {
    try { if (localStorage.getItem(FAM_KEY) === '0') return false; } catch (e) {}
    return true;
  }
  function saveFamOn(on) { try { localStorage.setItem(FAM_KEY, on ? '1' : '0'); } catch (e) {} }
  function applyFam() {
    var rk = $('rkyo');
    if (rk) { try { rk.classList.toggle('rkk-fam-off', !S.famOn); } catch (e0) {} }
    var b = $('rkk-fam-btn');
    if (b) {
      b.classList.toggle('on', !!S.famOn);
      b.setAttribute('aria-pressed', S.famOn ? 'true' : 'false');
      b.setAttribute('aria-label', S.famOn ? '레키 패밀리 응원단 워터마크 끄기' : '레키 패밀리 응원단 워터마크 켜기');
      var tx = $('rkk-fam-tx');
      if (tx) tx.textContent = S.famOn ? '응원단 ON' : '응원단 OFF';
    }
  }
  function setFam(on, tell) {
    S.famOn = !!on;
    saveFamOn(S.famOn);
    applyFam();
    if (tell) {
      toast(S.famOn
        ? '레키 패밀리 응원단 워터마크 켜짐 — 악보·가사 위에 아주 은은하게 보여요.'
        : '레키 패밀리 응원단 워터마크 꺼짐 — 악보·가사만 깔끔하게 보여요.');
    }
    try { window.__rkKaraFam = { on: !!S.famOn, at: Date.now() }; } catch (e1) {}
    return S.famOn;
  }

  /* ── 가사 책(이 폰에 저장) ────────────────────────────────────────────── */
  function book() {
    try {
      var j = JSON.parse(localStorage.getItem(L_KEY) || '{}');
      return (j && typeof j === 'object') ? j : {};
    } catch (e) { return {}; }
  }
  function bookSave(key, tx) {
    if (!key) return false;
    var b = book();
    if (tx == null || !String(tx).trim()) delete b[key];
    else b[key] = { tx: String(tx), at: Date.now() };
    try { localStorage.setItem(L_KEY, JSON.stringify(b)); } catch (e) { return false; }
    return true;
  }

  /* ── 지금 부르는 곡 ───────────────────────────────────────────────────── */
  function ytState() {
    try { return window.rkYtState ? window.rkYtState() : null; } catch (e) { return null; }
  }
  function karaState() {
    try { return window.rkKaraokeState ? window.rkKaraokeState() : null; } catch (e) { return null; }
  }
  function cleanTitle(t) {
    return String(t == null ? '' : t)
      .replace(/\s*[-–—|]\s*YouTube\s*$/i, '')
      .replace(/\s*(노래방\s*MR|노래방|반주|karaoke|MR)\s*$/i, '')
      .replace(/\s+/g, ' ').trim();
  }
  function nowSong() {
    var K = karaState() || {}, Y = ytState() || {};
    var own = null;
    try {
      if (K.ownIx != null && K.ownIx >= 0 && window.RKKARAOKE && window.RKKARAOKE.ownSongs) {
        own = window.RKKARAOKE.ownSongs[K.ownIx] || null;
      }
    } catch (e0) { own = null; }
    if (own) return { title: String(own.title || ''), own: own, key: 'own:' + String(own.title || '') };
    var t = cleanTitle(Y.now || K.song || '');
    if (/레키\s*노래방/.test(t)) t = '';
    return { title: t, own: null, key: t ? 'yt:' + t : '' };
  }
  /* 가사 줄 뽑기 — 자체곡 → 저장해 둔 가사 → 없음 */
  function linesFor(song) {
    var out = [], i;
    if (song && song.own && song.own.lyrics && song.own.lyrics.length) {
      for (i = 0; i < song.own.lyrics.length; i++) {
        var r = song.own.lyrics[i];
        if (!r) continue;
        out.push({ t: (r.t != null ? Number(r.t) : null), tx: String(r.text != null ? r.text : '') });
      }
      if (out.length) return out;
    }
    var b = book(), rec = song && song.key ? b[song.key] : null;
    if (rec && rec.tx) return parseLyrics(rec.tx);
    /* 제목만으로 저장한 가사도 찾아본다 */
    var nm = song && song.title ? song.title : '';
    if (nm) {
      for (var k in b) {
        if (!b[k] || !b[k].tx) continue;
        if (k.indexOf(':' + nm) >= 0 || k === nm) return parseLyrics(b[k].tx);
      }
    }
    return out;
  }
  /* 「[01:23] 가사」 · 「01:23 가사」 · 「1:23.5 가사」 지원 */
  function parseLyrics(tx) {
    var rows = String(tx || '').split(/\r?\n/), out = [], i;
    for (i = 0; i < rows.length; i++) {
      var line = String(rows[i] == null ? '' : rows[i]).replace(/\s+$/, '');
      var m = line.match(/^\s*\[?(\d{1,2}):(\d{1,2})(?:[.:](\d{1,2}))?\]?\s*(.*)$/);
      if (m && (m[4] || '').trim()) {
        var sec = (parseInt(m[1], 10) || 0) * 60 + (parseInt(m[2], 10) || 0) + (m[3] ? (parseInt(m[3], 10) / (m[3].length === 1 ? 10 : 100)) : 0);
        out.push({ t: sec, tx: m[4] });
      } else if (line.trim()) {
        out.push({ t: null, tx: line });
      } else {
        out.push({ t: null, tx: '' });
      }
    }
    return out;
  }

  /* ── 화면 만들기 ──────────────────────────────────────────────────────── */
  function ensureChips() {
    var ctl = q('#rkk-bar .rkk-ctl') || q('#rkk-bar');
    if (!ctl) return 0;
    if (!$('rkk-lyr-btn')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'rkk-lyr-btn';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '가사 무대 모드 — 유튜브 영상은 숨기고 레키 패밀리 무대 위에 큰 가사만 봅니다');
      b.innerHTML = SVG_NOTE + '<span id="rkk-lyr-btn-tx">가사 무대</span>';
      b.addEventListener('click', function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        setOn(!S.on, true);
        return false;
      });
      var sc = $('rkk-score-btn');
      if (sc && sc.parentNode === ctl) ctl.insertBefore(b, sc);
      else ctl.appendChild(b);
    }
    if (!$('rkk-vid-btn')) {
      var v = document.createElement('button');
      v.type = 'button';
      v.id = 'rkk-vid-btn';
      v.setAttribute('aria-label', '반주 영상 보기 — 가사 무대를 잠시 내리고 유튜브 반주 영상을 봅니다');
      v.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.6" y="4.4" width="18.8" height="15.2" rx="3"/><path d="M10 9.2l5.2 2.8L10 14.8z" fill="currentColor" stroke="none"/></svg><span>반주 영상</span>';
      v.addEventListener('click', function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        setOn(false, true);
        return false;
      });
      var lyr = $('rkk-lyr-btn');
      if (lyr && lyr.parentNode === ctl && lyr.nextSibling) ctl.insertBefore(v, lyr.nextSibling);
      else ctl.appendChild(v);
    }
    /* v813b — [응원단 ON/OFF] 1터치 스위치: 레키 패밀리 응원단 반투명 워터마크를 바로 켜고 끈다 */
    if (!$('rkk-fam-btn')) {
      var fb = document.createElement('button');
      fb.type = 'button';
      fb.id = 'rkk-fam-btn';
      fb.setAttribute('aria-pressed', S.famOn ? 'true' : 'false');
      fb.setAttribute('aria-label', S.famOn ? '레키 패밀리 응원단 워터마크 끄기' : '레키 패밀리 응원단 워터마크 켜기');
      fb.innerHTML = '<span id="rkk-fam-tx">' + (S.famOn ? '응원단 ON' : '응원단 OFF') + '</span>';
      fb.addEventListener('click', function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        setFam(!S.famOn, true);
        return false;
      });
      var vidb = $('rkk-vid-btn');
      if (vidb && vidb.parentNode === ctl && vidb.nextSibling) ctl.insertBefore(fb, vidb.nextSibling);
      else ctl.appendChild(fb);
    }
    applyFam();
    return 1;
  }
  function ensureOverlay() {
    var root = $('rkyo');
    var stage = root ? root.querySelector('.rkyo-stage') : null;
    if (!stage) return null;
    var box = $('rkk-lyr796');
    if (box && box.parentNode === stage) return box;
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = document.createElement('div');
    box.id = 'rkk-lyr796';
    box.className = 'rkk-lyr796';
    box.hidden = true;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', '가사 무대 — 노래 가사를 크게 보여 줍니다');
    box.innerHTML = '<div class="rkl796-bar">'
      + '<span class="rkl796-badge"><i aria-hidden="true"></i>가사 무대</span>'
      + '<b class="rkl796-song" id="rkl796-song"></b>'
      + '<button type="button" class="rkl796-sync" id="rkl796-m05" data-dir="-1" aria-label="가사를 0.5초 앞당기기">-0.5</button>'
      + '<button type="button" class="rkl796-sync" id="rkl796-p05" data-dir="1" aria-label="가사를 0.5초 늦추기">+0.5</button>'
      + '<button type="button" class="rkl796-vid" id="rkl796-vid" aria-label="반주 영상 보기 — 유튜브 반주 영상 화면으로 돌아갑니다">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.6" y="4.4" width="18.8" height="15.2" rx="3"/><path d="M10 9.2l5.2 2.8L10 14.8z" fill="currentColor" stroke="none"/></svg><span>반주 영상 보기</span></button>'
      + '<button type="button" class="rkl796-add" id="rkl796-add" aria-label="가사 넣기 — 이 곡의 가사를 붙여 넣으면 다음부터 크게 보여 드립니다">가사 넣기</button>'
      + '</div>'
      + '<div class="rkl796-body"><div class="rkl796-lines" id="rkl796-lines"></div></div>'
      + '<div class="rkl796-none" id="rkl796-none" hidden>'
      + '<b>이 곡은 아직 가사가 없어요</b>'
      + '<span>가사를 넣으면 다음부터 이 자리에 크게 떠요. 반주 영상으로 보시려면 [반주 영상 보기]를 누르세요.</span>'
      + '<div class="rkl796-none-act"><button type="button" class="rkl796-add2" id="rkl796-add2">가사 넣기</button>'
      + '<button type="button" class="rkl796-vid2" id="rkl796-vid2">반주 영상 보기</button></div></div>';
    stage.appendChild(box);
    bind(box);
    return box;
  }
  function ensureEditor() {
    var box = $('rkl796-ed');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'rkl796-ed';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '가사 넣기');
    box.innerHTML = '<div class="rkled-card" role="document">'
      + '<div class="rkled-hd"><b>가사 넣기</b><button type="button" class="rkled-x" id="rkled-x" aria-label="닫기">×</button></div>'
      + '<p class="rkled-sub" id="rkled-sub"></p>'
      + '<textarea id="rkled-ta" spellcheck="false" placeholder="가사를 줄바꿈 그대로 붙여 넣으세요.\n시각을 맞추려면 줄 앞에 [01:23] 처럼 적으면 그때 넘어갑니다."></textarea>'
      + '<div class="rkled-act"><button type="button" class="rkled-del" id="rkled-del">지우기</button>'
      + '<button type="button" class="rkled-save" id="rkled-save">저장</button></div>'
      + '<p class="rkled-tip">저장한 가사는 이 폰에만 남습니다(서버로 보내지 않습니다).</p>'
      + '</div>';
    (document.body || document.documentElement).appendChild(box);
    box.addEventListener('click', function (ev) { if (ev.target === box) closeEditor(); });
    var x = $('rkled-x'); if (x) x.addEventListener('click', function (ev) { if (ev) ev.preventDefault(); closeEditor(); });
    var sv = $('rkled-save'); if (sv) sv.addEventListener('click', function (ev) { if (ev) ev.preventDefault(); saveEditor(); });
    var dl = $('rkled-del'); if (dl) dl.addEventListener('click', function (ev) { if (ev) ev.preventDefault(); delEditor(); });
    return box;
  }
  function bind(box) {
    var v = $('rkl796-vid'); if (v) v.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } setOn(false, true); });
    var a = $('rkl796-add'); if (a) a.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } openEditor(); });
    var a2 = $('rkl796-add2'); if (a2) a2.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } openEditor(); });
    var v2 = $('rkl796-vid2'); if (v2) v2.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } setOn(false, true); });
    var m = $('rkl796-m05'); if (m) m.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } nudge(-0.5); });
    var p = $('rkl796-p05'); if (p) p.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } nudge(0.5); });
  }
  /* ±0.5초 수동 싱크 — 곡 제목별로 이 폰에 기억 */
  function nudge(d) {
    S.offset = Math.round(((S.offset || 0) + d) * 10) / 10;
    if (S.offset > 5) S.offset = 5;
    if (S.offset < -5) S.offset = -5;
    try {
      var b = JSON.parse(localStorage.getItem(SYNC_KEY) || '{}') || {};
      if (S.key) b[S.key] = S.offset;
      localStorage.setItem(SYNC_KEY, JSON.stringify(b));
    } catch (e) {}
    S.idx = -1;
    try { syncTo(nowCt(), true); } catch (e2) {}
    toast('가사 싱크 ' + (S.offset > 0 ? '+' : '') + S.offset.toFixed(1) + '초');
    return S.offset;
  }
  function syncGet(key) {
    try {
      var b = JSON.parse(localStorage.getItem(SYNC_KEY) || '{}') || {};
      return key && b[key] ? Number(b[key]) || 0 : 0;
    } catch (e) { return 0; }
  }

  /* 가족 4인 — 마이크 · 탬버린/박수 아이템 붙이기 */
  function ensureFamItems() {
    var fam = q('#rkk-stage .rkkf-fam');
    if (!fam) return 0;
    var ms = qa('.rkkf-mem', fam), n = 0;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.querySelector('.rkl796-mic')) { n++; continue; }
      var beam = document.createElement('span');
      beam.className = 'rkl796-beam';
      beam.setAttribute('aria-hidden', 'true');
      var mic = document.createElement('span');
      mic.className = 'rkl796-mic';
      mic.setAttribute('aria-hidden', 'true');
      mic.innerHTML = SVG_MIC;
      var toy = document.createElement('span');
      toy.className = 'rkl796-toy';
      toy.setAttribute('aria-hidden', 'true');
      toy.innerHTML = SVG_TAMB;
      try {
        m.appendChild(beam); m.appendChild(mic); m.appendChild(toy);
        n++;
      } catch (e) {}
    }
    return n;
  }

  /* ── 켜고/끄기 ────────────────────────────────────────────────────────── */
  function applyOnClass() {
    try { document.body.classList.toggle('rk-lyr796', !!S.on); } catch (e0) {}
    var rk = $('rkyo');
    if (rk) { try { rk.classList.toggle('rkl796-on', !!S.on); } catch (e1) {} }
  }
  function setOn(on, tell) {
    S.on = !!on;
    S.prefOn = S.on;          /* 사장님이 직접 고른 값(저장) — 자동 전환은 prefOn 을 건드리지 않는다 */
    saveOn(S.on);
    if (!S.on) S.autoVidHandled = '';
    applyOnClass();
    paint(true);
    if (tell) {
      toast(S.on
        ? '가사 무대 — 유튜브 화면은 내리고 가사만 크게 보여 드려요. [반주 영상 보기]를 누르면 영상으로 돌아갑니다.'
        : '반주 영상으로 돌아왔습니다 — 유튜브 반주 영상이 그대로 나와요. [가사 무대]를 누르면 다시 가사만 크게 봅니다.');
    }
    return S.on;
  }

  /* ── 반주 소리 유지한 채 영상만 화면 밖으로 ──────────────────────────── */
  function frameOff(on) {
    var f = $('rkyo-frame');
    if (!f) return;
    try {
      f.classList.toggle('rkl796-off', !!on);
      /* 숨김(hidden)은 쓰지 않는다 — 유튜브가 멈출 수 있어 «화면 밖»으로만 물린다 */
      if (on) {
        if (!f.__rkl796Shown) { f.__rkl796Shown = !f.hidden; }
        f.hidden = false;
      } else if (f.__rkl796Shown === false) {
        f.__rkl796Shown = null;
      }
    } catch (e) {}
  }

  /* ── 그리기 ───────────────────────────────────────────────────────────── */
  function paint(force) {
    if (!S.on) {
      frameOff(false);
      var b0 = $('rkk-lyr796');
      if (b0) b0.hidden = true;
      if (document.body.classList.contains('rk-lyr796')) document.body.classList.remove('rk-lyr796');
      var rk0 = $('rkyo'); if (rk0) rk0.classList.remove('rkl796-on');
      famCheerStop();
      stopAnim();
      paintChips();
      return;
    }
    var root = $('rkyo');
    var K = karaState() || {}, Y = ytState() || {};
    var cool = !!(root && !root.hidden);
    var karaOn = !!K.on && cool;
    var playing = !!(Y.karaoke && Y.kp && Y.playing);
    if (K.ownIx != null && K.ownIx >= 0) {
      var au = $('rkk-own-audio');
      playing = !!(au && !au.paused && au.currentTime > 0);
    }
    S.playing = playing;
    var box = ensureOverlay();
    if (!box) return;
    var show = karaOn && playing;
    /* 곡이 흐르는 동안만 가사 판을 올린다(대기 무대는 v730 그대로) */
    box.hidden = !show;
    try { (root || document.body).classList.toggle('rkl796-on', S.on && show); } catch (e0) {}
    frameOff(show);
    if (!show) { famCheerStop(); stopAnim(); paintChips(); return; }
    var song = nowSong();
    var key = song.key || '';
    if (key !== S.key) {
      S.key = key;
      S.lines = linesFor(song);
      S.idx = -1;
      S.t0 = Date.now();
      S.ct = -1;
      S.dur = 0;
      S.offset = syncGet(key);
      renderLines(song);
      /* v818-fix ④ — 가사가 없는 곡이면 «반주 영상» 탭으로 자동 전환해 반주 영상이 바로 보이게.
         (가사가 있는 곡은 사장님 설정대로 가사무대 유지 · 자동 전환은 저장값 prefOn 을 바꾸지 않는다) */
      if (key && !S.lines.length && S.on && S.autoVidHandled !== key) {
        S.autoVidHandled = key;
        S.autoVidKey = key;
        S.on = false;
        applyOnClass();
        if (box) box.hidden = true;
        frameOff(false);
        famCheerStop();
        stopAnim();
        paintChips();
        try { window.__rkKaraAutoVid = { key: key, at: Date.now(), to: 'video', prefOn: !!S.prefOn }; } catch (eAV) {}
        toast('이 곡은 가사가 없어 반주 영상으로 바로 보여 드려요.');
        return;
      }
      if (key && S.lines.length && S.prefOn && !S.on) {
        S.on = true;
        S.autoVidKey = '';
        applyOnClass();
      }
    }
    /* v824 (#166071) — 키 변경 시점 뿐 아니라 그리기 매 틱마다: 가사 없는 곡이면 «가사 무대»를 즉시 닫고
       반주 영상으로 자동 전환한다(곡 로딩 직후 S.on 이 늦게 켜진 경우에도 바로 반주 영상이 보이게) */
    if (key && !S.lines.length && S.on && S.autoVidHandled !== key) {
      S.autoVidHandled = key;
      S.autoVidKey = key;
      S.on = false;
      applyOnClass();
      if (box) box.hidden = true;
      frameOff(false);
      famCheerStop();
      stopAnim();
      paintChips();
      try { window.__rkKaraAutoVid = { key: key, at: Date.now(), to: 'video', prefOn: !!S.prefOn, via: 'paint-tick' }; } catch (eAV2) {}
      toast('이 곡은 가사가 없어 반주 영상으로 바로 보여 드려요.');
      return;
    }
    var nm = $('rkl796-song');
    if (nm) nm.textContent = song.title || '노래방 가사';
    if ($('rkl796-none')) $('rkl796-none').hidden = !!S.lines.length;
    var body = q('.rkl796-body', box);
    if (body) body.hidden = !S.lines.length;
    /* 지금 시각 — 유튜브 ct · 자체곡 audio.currentTime · 없으면 흐른 시간 */
    var ct = -1;
    if (K.ownIx != null && K.ownIx >= 0) {
      var au2 = $('rkk-own-audio');
      ct = au2 ? Number(au2.currentTime) || 0 : -1;
      if (au2 && au2.duration > 1) S.dur = Number(au2.duration) || S.dur;
    } else if (Y.ct != null && Number(Y.ct) > 0) {
      ct = Number(Y.ct);
    }
    if (!(ct > 0)) ct = (Date.now() - S.t0) / 1000;
    setAnchor(ct);
    S.ct = ct;
    if (S.lines.length) { syncTo(nowCt(), true); startAnim(); }
    famRotate();
    paintChips();
  }

  /* ── 시각 앵커 · 흐르는 가사 ────────────────────────────────────────────
     유튜브 infoDelivery 로 currentTime·duration 을 받아 두고, 폴링 사이의
     짧은 사이는 «흐른 시간 으로 메워 왼쪽→오른쪽 스윕이 부드럽게 차오른다. */
  function setAnchor(ct) {
    if (!isFinite(ct)) return;
    S.anchor = Number(ct);
    S.anchorAt = (window.performance && performance.now) ? performance.now() : Date.now();
  }
  function nowCt() {
    if (!S.playing) return (S.anchor || 0) + (S.offset || 0);
    var dt = S.anchorAt ? (((window.performance && performance.now) ? performance.now() : Date.now()) - S.anchorAt) / 1000 : 0;
    if (dt < 0) dt = 0;
    if (dt > 3) dt = 3;                     /* 끊긴 뒤 튀지 않게 */
    return (S.anchor || 0) + dt + (S.offset || 0);
  }
  function timesFor() {
    var n = S.lines.length, out = [], i, hasT = false;
    if (!n) { S.times = []; return; }
    for (i = 0; i < n; i++) { if (S.lines[i].t != null) { hasT = true; break; } }
    if (hasT) {
      for (i = 0; i < n; i++) {
        var s = (S.lines[i].t != null) ? Number(S.lines[i].t) : (i ? out[i - 1].e : 0);
        if (!isFinite(s) || s < 0) s = i ? out[i - 1].e : 0;
        out.push({ s: s, e: 0 });
      }
      for (i = 0; i < n; i++) {
        out[i].e = out[i + 1] ? out[i + 1].s : (out[i].s + PER_LINE);
        if (!(out[i].e > out[i].s)) out[i].e = out[i].s + 1.2;
      }
    } else {
      /* 타임스탬프 가사가 없으면 — 곡 전체 길이를 줄 수로 균등 배분 */
      var total = (S.dur && S.dur > 1) ? Number(S.dur) : (n * PER_LINE);
      var per = total / n;
      if (!(per > 0.4)) per = PER_LINE;
      for (i = 0; i < n; i++) out.push({ s: i * per, e: (i + 1) * per });
    }
    S.times = out;
  }
  function renderLines(song) {
    var box = $('rkl796-lines');
    if (!box) return;
    S.els = [];
    S.times = [];
    if (!S.lines.length) { box.innerHTML = ''; return; }
    var h = '';
    for (var i = 0; i < S.lines.length; i++) {
      var tx = String(S.lines[i].tx || '');
      h += '<p class="rkl796-l' + (i === 0 ? ' near' : '') + '" data-i="' + i + '" data-tx="' + esc(tx) + '" style="--p:0">' + (tx ? esc(tx) : '&nbsp;') + '</p>';
    }
    box.innerHTML = h;
    S.els = qa('.rkl796-l', box);
    timesFor();
  }
  /* 지금 시각 → 현재 소절 · 왼쪽부터 차오르는 스윕 */
  function syncTo(ct, force) {
    var n = S.lines.length;
    if (!n) return;
    if (!S.times || S.times.length !== n) timesFor();
    var T = S.times || [], on = 0, i, els = S.els || [];
    for (i = 0; i < T.length; i++) { if (ct >= T[i].s) on = i; }
    if (on < 0) on = 0;
    if (on > T.length - 1) on = T.length - 1;
    if (on !== S.idx || force) {
      S.idx = on;
      for (var k = 0; k < els.length; k++) {
        var d = k - on;
        els[k].classList.toggle('on', d === 0);
        els[k].classList.toggle('prev', d === -1);
        els[k].classList.toggle('next', d === 1);
        els[k].classList.toggle('near', Math.abs(d) <= 2);
        if (d !== 0) { try { els[k].style.setProperty('--p', '0'); } catch (e1) {} }
      }
      var cur = els[on], box = $('rkl796-lines');
      if (cur && box) {
        try {
          var wrap = box.parentNode;
          var top = cur.offsetTop - (wrap.clientHeight - cur.offsetHeight) / 2;
          box.style.transform = 'translateY(' + (-Math.max(0, top)) + 'px)';
        } catch (e0) {}
      }
    }
    var t = T[on] || { s: 0, e: PER_LINE };
    var p = (ct - t.s) / Math.max(0.4, (t.e - t.s));
    if (!isFinite(p)) p = 0;
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    S.prog = p;
    var el = els[on];
    if (el) { try { el.style.setProperty('--p', p.toFixed(4)); } catch (e2) {} }
  }
  function anim() {
    S.raf = 0;
    var box = $('rkk-lyr796');
    if (!box || box.hidden || !S.on || !S.lines.length) return;
    syncTo(nowCt(), false);
    S.ct = nowCt();
    try { S.raf = requestAnimationFrame(anim); } catch (e) {}
  }
  function startAnim() { if (S.raf) return; try { S.raf = requestAnimationFrame(anim); } catch (e) {} }
  function stopAnim() { if (S.raf) { try { cancelAnimationFrame(S.raf); } catch (e) {} S.raf = 0; } }
  function paintChips() {
    var b = $('rkk-lyr-btn');
    if (b) {
      b.classList.toggle('on', !!S.on);
      b.setAttribute('aria-pressed', S.on ? 'true' : 'false');
      b.setAttribute('aria-label', S.on ? '가사 무대 켜짐 — 누르면 반주 영상으로 돌아갑니다' : '가사 무대 꺼짐 — 누르면 가사만 크게 봅니다');
      var tx = $('rkk-lyr-btn-tx');
      if (tx) tx.textContent = S.on ? '가사 무대·켜짐' : '가사 무대';
    }
    var v = $('rkk-vid-btn');
    if (v) {
      v.hidden = false;
      v.classList.toggle('on', !S.on);
      v.setAttribute('aria-pressed', S.on ? 'false' : 'true');
      v.setAttribute('aria-label', S.on ? '반주 영상으로 보기 — 가사 무대를 내리고 유튜브 반주 영상을 봅니다' : '반주 영상 보는 중 — 누르면 그대로 유지');
    }
    var v2 = $('rkl796-vid');
    if (v2) {
      v2.classList.toggle('glow', !S.on || !S.lines.length);
    }
  }

  /* ── 마이크 교대 · 탬버린/박수 ────────────────────────────────────────── */
  function famRotate() {
    var fam = q('#rkk-stage .rkkf-fam');
    if (!fam) return;
    ensureFamItems();
    var idx = Math.floor(((S.ct > 0 ? S.ct : (Date.now() - S.t0) / 1000)) * 1000 / SING_MS) % 4;
    if (idx < 0) idx = 0;
    /* 무대가 «보이는지» 로 판단한다 — 재생 중에는 hidden 속성이 남아 있어도 가사 무대가 CSS 로 보여 준다 */
    var stg = $('rkk-stage');
    var shownStage = !!(stg && stg.getClientRects && stg.getClientRects().length);
    if (!shownStage) idx = -1;
    var ms = qa('.rkkf-mem', fam);
    S.shake = (S.shake + 1) % 2;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      var k = FAM[i] || '';
      var sing = (idx >= 0 && FAM.indexOf(k) === idx);
      m.classList.toggle('rkl796-sing', sing);
      m.classList.toggle('rkl796-cheer', idx >= 0 && !sing);
      var toy = m.querySelector('.rkl796-toy');
      if (toy && !sing) {
        var kind = (i + S.shake) % 2 === 0 ? 'tamb' : 'clap';
        if (toy.getAttribute('data-kind') !== kind) {
          toy.setAttribute('data-kind', kind);
          toy.innerHTML = kind === 'tamb' ? SVG_TAMB : SVG_CLAP;
        }
      }
      if (sing) {
        m.setAttribute('data-sing', '1');
      } else {
        try { m.removeAttribute('data-sing'); } catch (e2) {}
      }
    }
    S.singer = idx;
  }
  function famCheerStop() {
    var fam = q('#rkk-stage .rkkf-fam');
    if (!fam) return;
    var ms = qa('.rkkf-mem', fam);
    for (var i = 0; i < ms.length; i++) {
      ms[i].classList.remove('rkl796-sing');
      ms[i].classList.remove('rkl796-cheer');
    }
  }

  /* ── 가사 넣기 ────────────────────────────────────────────────────────── */
  function openEditor() {
    var box = ensureEditor();
    if (!box) return false;
    var song = nowSong();
    var rec = s0Book(song.key);
    var ta = $('rkled-ta');
    if (ta) ta.value = (rec && rec.tx) ? rec.tx : (S.lines || []).map(function x(l) { return l.tx; }).join('\n');
    var sub = $('rkled-sub');
    if (sub) sub.textContent = song.title ? ('"' + song.title + '" 가사') : '곡을 먼저 고르면 그 곡 가사로 저장됩니다';
    box.hidden = false;
    S.editing = 1;
    setTimeout(function () { try { if (ta) ta.focus(); } catch (e) {} }, 60);
    return true;
  }
  function s0Book(key) { var b = book(); return key ? (b[key] || null) : null; }
  function closeEditor() { var b = $('rkl796-ed'); if (b) b.hidden = true; S.editing = 0; }
  function saveEditor() {
    var song = nowSong();
    var ta = $('rkled-ta');
    var tx = ta ? String(ta.value || '') : '';
    if (!song.key) { toast('곡을 먼저 고른 뒤 가사를 넣어 주세요.'); return false; }
    bookSave(song.key, tx);
    closeEditor();
    S.key = '';              /* 다시 읽어 그리게 */
    S.lines = linesFor(song);
    renderLines(song);
    paint(true);
    toast('가사를 저장했습니다 — 이 곡을 부를 때마다 크게 보여 드려요.');
    return true;
  }
  function delEditor() {
    var song = nowSong();
    if (song.key) bookSave(song.key, '');
    var ta = $('rkled-ta'); if (ta) ta.value = '';
    S.key = ''; S.lines = linesFor(song); renderLines(song);
    closeEditor();
    paint(true);
    return true;
  }

  /* ── 시계 — 0.4초마다 상태를 보고 따라간다 ────────────────────────────── */
  function tick() {
    try {
      if (!$('rkyo') || $('rkyo').hidden) {
        if ($('rkk-lyr796') && !$('rkk-lyr796').hidden) paint(true);
        return;
      }
      ensureChips();
      ensureFamItems();
      paint(false);
    } catch (e) {}
  }

  try {
    S.on = readOn();
    S.prefOn = S.on;
    try { var _av = window.__rkKaraAutoVid; if (_av && _av.key && _av.key === S.key) S.autoVidHandled = _av.key; } catch (ePX) {}
    S.famOn = readFamOn();
    if (document.body) document.body.classList.toggle('rk-lyr796', S.on);
  } catch (e0) {}

  /* 유튜브 플레이어가 보내는 infoDelivery — currentTime·duration 을 살짝 엿보기만 한다 */
  function listenYt() {
    if (S.listening) return;
    S.listening = 1;
    try {
      window.addEventListener('message', function (ev) {
        var d = null;
        try { d = (typeof ev.data === 'string') ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
        if (!d || d.event !== 'infoDelivery' || !d.info) return;
        if (typeof d.info.duration === 'number' && d.info.duration > 1) S.dur = d.info.duration;
        if (typeof d.info.currentTime === 'number' && d.info.currentTime >= 0 && S.on) setAnchor(d.info.currentTime);
      }, false);
    } catch (e) {}
  }

  function boot() {
    try {
      listenYt();
      ensureChips(); ensureOverlay(); ensureEditor(); ensureFamItems();
      try { if (S.famOn == null) S.famOn = readFamOn(); applyFam(); } catch (eFamB) {}
      if (S.on) document.body.classList.add('rk-lyr796');
      paintChips();
      paint(true);
    } catch (e) {}
    if (!S.timer) S.timer = setInterval(tick, 400);
    /* 노래방 판이 새로 그려져도 칩·가족 아이템이 사라지지 않게 */
    try {
      var root = $('rkyo');
      if (root && !root.__rkl796w && window.MutationObserver) {
        root.__rkl796w = 1;
        new MutationObserver(function () {
          if (root.hidden) return;
          if (Date.now() - S.lastPaint < 300) return;
          S.lastPaint = Date.now();
          ensureChips(); ensureFamItems();
        }).observe(root, { childList: true, subtree: true });
      }
    } catch (e1) {}
  }
  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (eB) {}
  } else { boot(); }

  window.rkLyr796 = {
    on: function () { return setOn(true, true); },
    off: function () { return setOn(false, true); },
    toggle: function () { return setOn(!S.on, true); },
    state: function () {
      return {
        on: S.on, key: S.key, lines: S.lines.length, idx: S.idx, ct: Math.round((S.ct || 0) * 10) / 10,
        prog: Math.round((S.prog || 0) * 100) / 100, dur: Math.round((S.dur || 0) * 10) / 10,
        offset: S.offset || 0, timed: !!(S.times && S.times.length && S.lines.length && S.lines[0].t != null),
        playing: S.playing, singer: S.singer, singerName: FAM[S.singer] ? FAM_NM[FAM[S.singer]] : '',
        hasLyrics: !!S.lines.length, editing: !!S.editing, prefOn: !!S.prefOn, autoVidKey: S.autoVidKey || '',
        overlay: !!($('rkk-lyr796') && !$('rkk-lyr796').hidden),
        frameOff: !!($('rkyo-frame') && $('rkyo-frame').classList.contains('rkl796-off')),
        chip: !!$('rkk-lyr-btn')
      };
    },
    setLyrics: function (tx) { return saveEditorText(tx); },
    openEditor: openEditor,
    paint: function () { return paint(true); },
    famOn: function () { return !!S.famOn; },
    setFam: function (on) { return setFam(!!on, false); }
  };
  function saveEditorText(tx) {
    var song = nowSong();
    if (!song.key) return false;
    bookSave(song.key, tx);
    S.key = ''; S.lines = linesFor(song); renderLines(song); paint(true);
    return true;
  }
})();
