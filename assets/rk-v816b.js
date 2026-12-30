/* v816b — 22차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함)
   ③ 바로출동
     · 플로팅 KO EN ZH JA VI 줄 → 상단 오른쪽 🌐 버튼 1개(누를 때만 펼침)
     · ③ 실시간 관제: «③ 실시간 관제» 중복 제목 줄 삭제 + 상황실 4984 스위치를 지도 상단 1줄로
     · 체크리스트 · 양방향 번역 아코디언 → 1줄 가로 칩
     · 실지도 타일(#dvTrackMap) + 경로선/레이더 원/지역 섹터(SVG) + 레키(기사)/사람(고객) 마커
     · 숫자 키보드가 올라와도 [문자로 보내기] 가 가려지지 않게 visualViewport 보정
   ⑤ 멀티 모니터 — «1 멀티» 스위처 줄 옆 [구난동의서] 1탭 칩
   ⑥ 요금계산기 합계 3칸 — 금액 자동 맞춤(안 잘리게)
   ⑦ 전화번호(type=tel) — 010- 자동 시작 · 010-XXXX-XXXX 자동 하이픈(저장된 번호는 유지)
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function $$(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function on(el, ev, fn, opt) { try { if (el) el.addEventListener(ev, fn, opt || false); } catch (e) {} }

  /* ════════════════════════════════════════════════════════════════════════
     ③ 바로출동 — 🌐 언어 버튼
     ════════════════════════════════════════════════════════════════════════ */
  function ensureLangButton() {
    var gn = $('goNow'); if (!gn) return;
    var bar = $('dvLangBar'); if (!bar) return;
    if (bar.getAttribute('data-v816b-lang') === '1') return;
    bar.setAttribute('data-v816b-lang', '1');
    var top = gn.querySelector('.gn-top');
    var tel = $('gnTel');
    var btn = $('dvLangBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'dvLangBtn'; btn.className = 'dv-langbtn';
      btn.setAttribute('aria-label', '언어 선택 — KO · EN · ZH · JA · VI');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'dvLangBar');
      btn.textContent = '🌐';
      if (top && tel && tel.parentNode === top) top.insertBefore(btn, tel);
      else if (top) top.appendChild(btn);
      else gn.appendChild(btn);
      on(btn, 'click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var open = !bar.classList.contains('is-open');
        bar.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        try { window.__rk816bLangOpen = open; } catch (e0) {}
      });
      /* 언어를 고르면 접는다 */
      on(bar, 'click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('.dv-lang') : null;
        if (!b) return;
        setTimeout(function () { bar.classList.remove('is-open'); if (btn) btn.setAttribute('aria-expanded', 'false'); }, 60);
      });
      on(document, 'pointerdown', function (e) {
        if (!bar.classList.contains('is-open')) return;
        var t = e.target;
        if (t && (t === btn || (t.closest && (t.closest('#dvLangBar') || t.closest('#dvLangBtn'))))) return;
        bar.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
      }, true);
    }
    bar.classList.remove('is-open');
  }

  /* ════════════════════════════════════════════════════════════════════════
     ③ 바로출동 — ③ 실시간 관제: 제목 줄 합치기 · 체크리스트/번역 1줄 칩
     ════════════════════════════════════════════════════════════════════════ */
  function ensureChipRow() {
    var drv = $('dvDrvBox'), tr = $('dvTrBox');
    if (!drv || !tr) return;
    if (drv.parentNode && drv.parentNode.classList && drv.parentNode.classList.contains('dv-chiprow')) return;
    var row = document.createElement('div');
    row.className = 'dv-chiprow'; row.id = 'dvChipRow';
    if (drv.parentNode) {
      drv.parentNode.insertBefore(row, drv);
      row.appendChild(drv); row.appendChild(tr);
    }
  }
  function ensureCtrlSwitchInTrack() {
    var sw = $('dvCtrlSw');
    var trackTop = document.querySelector('#dvTrack .dv-track-top');
    if (sw && trackTop && sw.parentNode !== trackTop) {
      trackTop.appendChild(sw);
    }
  }

  /* ════════════════════════════════════════════════════════════════════════
     ③ 바로출동 — 실지도(타일) + 레키/사람 마커
     ════════════════════════════════════════════════════════════════════════ */
  var REKKI_IMG = 'assets/rekki-mascot/rekki_map_pin_red.webp?v=905';   /* v905 — ③ 실시간 관제 기사님 마커 = 공식 지도 핀 «렛츠고 레키»(옛 파란 트럭 교체) */
  function trackPos() {
    try {
      if (window.__goNowPos && isFinite(window.__goNowPos.lat) && isFinite(window.__goNowPos.lng)) return { lat: +window.__goNowPos.lat, lng: +window.__goNowPos.lng };
      if (window.__goNowMap && isFinite(window.__goNowMap.lat) && isFinite(window.__goNowMap.lng)) return { lat: +window.__goNowMap.lat, lng: +window.__goNowMap.lng };
    } catch (e) {}
    return { lat: 37.3345, lng: 126.8636 };
  }
  function drawTrackMap() {
    var box = $('dvTrackMap'); if (!box) return false;
    var W = box.clientWidth, H = box.clientHeight;
    if (W < 20 || H < 20) return false;
    var p = trackPos(), z = 15, world = 256 * Math.pow(2, z);
    var cx = (p.lng + 180) / 360 * world;
    var s = Math.sin(p.lat * Math.PI / 180); s = Math.max(-0.9999, Math.min(0.9999, s));
    var cy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
    var left = cx - W / 2, top = cy - H / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + W) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + H) / 256);
    var n = Math.pow(2, z), html = '', count = 0;
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += '<img class="dv-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + Math.round(tx * 256 - left) + 'px;top:' + Math.round(ty * 256 - top) + 'px">';
        count++;
      }
    }
    box.innerHTML = html;
    try { window.__rk816bTrackMap = { lat: p.lat, lng: p.lng, z: z, tiles: count, w: W, h: H, at: Date.now() }; } catch (e0) {}
    return true;
  }
  function ensureTrackSetup() {
    var track = $('dvTrack'); if (!track) return;
    /* 지도 타일 레이어 */
    var mapEl = $('dvTrackMap');
    if (!mapEl) {
      mapEl = document.createElement('div');
      mapEl.id = 'dvTrackMap'; mapEl.className = 'dv-track-map'; mapEl.setAttribute('aria-hidden', 'true');
      track.insertBefore(mapEl, track.firstChild);
      drawTrackMap();
    }
    /* SVG — 박스를 꽉 채우게(slice) */
    var svg = $('dvTrackSvg');
    if (svg && svg.getAttribute('preserveAspectRatio') !== 'xMidYMid slice') {
      svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    }
    /* 고객 마커 = 사람 인라인 SVG (이모지 금지) */
    var cg = $('dvCustG');
    if (cg && cg.getAttribute('data-v816b') !== '1') {
      cg.setAttribute('data-v816b', '1');
      cg.innerHTML = '<circle class="dv-cust-ring" r="19"></circle>'
        + '<g transform="translate(-10.5,-10.5) scale(0.875)"><path class="dv-cust-person" d="M12 12.2a4.1 4.1 0 1 0 0-8.2 4.1 4.1 0 0 0 0 8.2Zm0 1.9c-4.3 0-7.6 2.2-7.6 5.4v1.6c0 .5.4.9.9.9h13.4c.5 0 .9-.4.9-.9v-1.6c0-3.2-3.3-5.4-7.6-5.4Z"></path></g>'
        + '<text class="dv-pin-lb" y="34" text-anchor="middle">고객님</text>';
    }
    /* 출동기사 마커 = 레키 공식 이미지 */
    var dg = $('dvDrvG');
    if (dg && dg.getAttribute('data-v816b') !== '1') {
      dg.setAttribute('data-v816b', '1');
      dg.innerHTML = '<circle r="20" fill="rgba(255,255,255,.16)"></circle>'
        + '<image class="dv-drv-img" href="' + REKKI_IMG + '" x="-18" y="-50" width="36" height="48" preserveAspectRatio="xMidYMid meet"></image>'
        + '<text class="dv-pin-lb dv-drv-tag" y="28" text-anchor="middle">레키 기사님</text>';
    }
    /* 레이더 원·지역 섹터를 지도 위 좌표에 맞춰 더 크게(박스 크기에 맞춤) */
    try { if (window.__rk815t && typeof window.__rk815t.state === 'function') { /* noop — 상태 유지 */ } } catch (e1) {}
  }
  function trackVisible() {
    var t = $('dvTrack');
    return !!(t && t.offsetWidth > 20 && t.offsetHeight > 20 && (!t.style.display || t.style.display !== 'none'));
  }

  /* ════════════════════════════════════════════════════════════════════════
     ③ 바로출동 — 키보드 가림 보정 (visualViewport)
     ════════════════════════════════════════════════════════════════════════ */
  function applyKb() {
    var gn = $('goNow'); if (!gn) return;
    var kb = 0;
    try {
      var vv = window.visualViewport;
      if (vv && isFinite(vv.height)) {
        kb = Math.max(0, Math.round((window.innerHeight || 0) - vv.height - (vv.offsetTop || 0)));
      }
    } catch (e0) {}
    /* 작은 흔들림(주소창)은 무시, 80px 이상만 키보드로 본다 */
    if (kb < 80) kb = 0;
    gn.style.setProperty('--dv-kb', kb + 'px');
    gn.setAttribute('data-kb', kb ? '1' : '0');
    try { window.__rk816bKb = kb; } catch (e1) {}
    if (kb > 0) keepSheetButtonVisible();
  }
  function keepSheetButtonVisible() {
    var sh = $('dvSheet'); if (!sh || sh.hidden) return;
    /* 열린 하위 입력칸의 [보내기] 버튼이 보이도록 시트 안을 살짝 내린다 */
    setTimeout(function () {
      try {
        var sub = sh.querySelector('.dv-sub:not([hidden])');
        if (!sub) return;
        var btn = sub.querySelector('.dv-submit') || sub.querySelector('.dv-friendSend');
        if (btn && btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest' });
        sh.scrollTop = sh.scrollHeight;
      } catch (e2) {}
    }, 60);
  }
  function bindKb() {
    try {
      if (window.visualViewport) {
        on(window.visualViewport, 'resize', applyKb);
        on(window.visualViewport, 'scroll', applyKb);
      }
    } catch (e0) {}
    on(window, 'resize', applyKb);
    on(document, 'focusin', function (e) {
      var t = e.target;
      if (t && t.closest && (t.closest('#dvSheet') || t.closest('#goNow'))) setTimeout(applyKb, 120);
    });
    on(document, 'focusout', function (e) {
      var t = e.target;
      if (t && t.closest && (t.closest('#dvSheet') || t.closest('#goNow'))) setTimeout(applyKb, 160);
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     ⑤ 멀티 모니터 — «1 멀티» 스위처 줄 옆 [구난동의서] 1탭 칩
     ════════════════════════════════════════════════════════════════════════ */
  var CONSENT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
  function syncConsentChip() {
    var bar = $('rkTabBar'); if (!bar) return;
    var root = $('talkRoot');
    var multi = root && root.getAttribute('data-view') === 'multi';
    var chip = $('rkMmConsentChip');
    if (!multi || bar.hidden) { if (chip && chip.parentNode) chip.parentNode.removeChild(chip); return; }
    if (chip && chip.parentNode === bar) return;
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button'; chip.id = 'rkMmConsentChip'; chip.className = 'rk-tab rk-tab-consent';
      chip.setAttribute('aria-label', '구난동의서 열기 — 별지 제15호 서명·저장');
      chip.innerHTML = CONSENT_SVG + '<span>구난동의서</span>';
      on(chip, 'click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { window.__talk.openDocSet('consent'); } catch (e0) {}
        try { window.__talkMmConsentTap = Date.now(); } catch (e1) {}
      });
    }
    bar.appendChild(chip);
    try { window.__rkMmConsentChip = { visible: !!bar.contains(chip), at: Date.now() }; } catch (e2) {}
  }
  function bindMultiChip() {
    var bar = $('rkTabBar'); if (!bar) return;
    if (bar.__v816bObs) return; bar.__v816bObs = 1;
    try {
      new MutationObserver(function () { syncConsentChip(); }).observe(bar, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    } catch (e0) {}
    var root = $('talkRoot');
    if (root) {
      try {
        new MutationObserver(function () { setTimeout(syncConsentChip, 0); }).observe(root, { attributes: true, attributeFilter: ['data-view'] });
      } catch (e1) {}
    }
    syncConsentChip();
  }

  /* ════════════════════════════════════════════════════════════════════════
     ⑥ 요금계산기 합계 3칸 — 금액 자동 맞춤(안 잘리게)
     ════════════════════════════════════════════════════════════════════════ */
  function fitSfSums() {
    var view = (window.__talk && window.__talk.state) ? window.__talk.state.view : '';
    if (view !== 'simpfee') return false;
    var ids = ['sfSupply', 'sfVat', 'sfTotal'], changed = false;
    for (var i = 0; i < ids.length; i++) {
      var b = $(ids[i]); if (!b) continue;
      var host = b.parentNode; if (!host) continue;
      b.style.fontSize = '';
      var avail = host.clientWidth || 0;
      if (!avail) continue;
      /* 줄였던 폰트를 원래 크기로 되돌린 뒤, 넘치면 조금씩 줄인다 */
      var tries = 0;
      while (b.scrollWidth > avail + 0.5 && tries < 16) {
        var fs = parseFloat(getComputedStyle(b).fontSize) || 16;
        if (fs <= 9.5) break;
        b.style.fontSize = Math.max(9.5, fs - 0.8).toFixed(1) + 'px';
        tries++; changed = true;
      }
    }
    try { window.__talkSfFit = { at: Date.now(), ok: ['sfSupply', 'sfVat', 'sfTotal'].every(function (id) { var b = $(id); return !b || b.scrollWidth <= (b.parentNode.clientWidth + 0.5); }) }; } catch (e0) {}
    return changed;
  }
  function bindSfFit() {
    var root = $('talkRoot');
    if (root && !root.__v816bSf) {
      root.__v816bSf = 1;
      try { new MutationObserver(function () { setTimeout(fitSfSums, 30); setTimeout(fitSfSums, 220); }).observe(root, { attributes: true, attributeFilter: ['data-view'] }); } catch (e0) {}
    }
    ['sfSupply', 'sfVat', 'sfTotal'].forEach(function (id) {
      var b = $(id);
      if (b && !b.__v816bFit) {
        b.__v816bFit = 1;
        try { new MutationObserver(function () { fitSfSums(); }).observe(b, { childList: true, characterData: true, subtree: true }); } catch (e1) {}
      }
    });
    on(window, 'resize', function () { setTimeout(fitSfSums, 120); });
    setInterval(function () { try { if (window.__talk && window.__talk.state && window.__talk.state.view === 'simpfee') fitSfSums(); } catch (e2) {} }, 900);
  }
  try { window.__talkFitSfSums = fitSfSums; } catch (eFS) {}

  /* ════════════════════════════════════════════════════════════════════════
     ⑦ 전화번호 — 010- 자동 시작 · 010-XXXX-XXXX 자동 하이픈 (저장값 유지)
     ════════════════════════════════════════════════════════════════════════ */
  function isPhoneTarget(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (String(el.getAttribute('type') || '').toLowerCase() !== 'tel') return false;
    if (el.closest) {
      if (el.closest('#goNow')) return true;
      if (el.closest('#signupPanel')) return true;
    }
    return false;
  }
  function fmtPhone(d) {
    if (!d) return '';
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.slice(0, 2) === '02') return d.slice(0, 2) + '-' + d.slice(2, d.length > 9 ? 6 : 5) + (d.length > (d.length > 9 ? 6 : 5) ? '-' + d.slice(d.length > 9 ? 6 : 5) : '');
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function normPhoneValue(raw) {
    var d = String(raw == null ? '' : raw).replace(/\D/g, '');
    if (!d) return { val: '', changed: false };
    if (d.charAt(0) !== '0') d = ('010' + d).slice(0, 11);
    d = d.slice(0, 11);
    var out = fmtPhone(d);
    return { val: out, changed: out !== raw };
  }
  function prefillEmptyTel(scope) {
    $$('input[type="tel"]', scope || document).forEach(function (el) {
      if (!isPhoneTarget(el)) return;
      if (String(el.value || '').trim()) return;   /* 저장된 번호가 있으면 덮어쓰지 않는다 */
      el.value = '010-';
      /* input 이벤트를 쏘지 않는다 — 앱 자체 fmtTel 이 '010-' 을 '010' 으로 줄여 버리기 때문(표시만 010- 로 시작) */
      try { el.setAttribute('data-v816b-ph', '010'); } catch (e0) {}
    });
  }
  function bindPhoneAuto() {
    /* capture 단계 — 앱 자체 input 핸들러(버블)보다 먼저 정규화한다 */
    on(document, 'focusin', function (e) {
      var el = e.target; if (!isPhoneTarget(el)) return;
      if (!String(el.value || '').trim()) {
        el.value = '010-';
      }
    }, true);
    on(document, 'input', function (e) {
      var el = e.target; if (!isPhoneTarget(el)) return;
      var r = normPhoneValue(el.value);
      if (r.changed) el.value = r.val;
    }, true);
    on(document, 'blur', function (e) {
      var el = e.target; if (!isPhoneTarget(el)) return;
      if (String(el.value || '').trim() === '010-') return;   /* '010-' 만 남은 초기 상태 유지 */
    }, true);
    /* 시트/가입 패널이 열려 빈 tel 칸이면 010- 로 시작 */
    try {
      var gn = $('goNow');
      if (gn && window.MutationObserver) {
        new MutationObserver(function () {
          var sub = document.querySelector('#dvSheet .dv-sub:not([hidden])');
          if (sub) prefillEmptyTel(sub);
        }).observe(gn, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
      }
      var su = $('signupPanel');
      if (su && window.MutationObserver) {
        new MutationObserver(function () { if (!su.hidden) prefillEmptyTel(su); }).observe(su, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      }
    } catch (e0) {}
  }

  /* ════════════════════════════════════════════════════════════════════════
     부팅 · 관찰
     ════════════════════════════════════════════════════════════════════════ */
  /* ════════════════════════════════════════════════════════════════════════
     ⑧ 전역 — 메뉴/뷰 진입 시 기본 «100% 최대 확장 전체화면» (홈 캐러셀은 예외)
     ════════════════════════════════════════════════════════════════════════ */
  var lastView = null;
  function syncViewFull() {
    var root = $('talkRoot'); if (!root) return;
    var v = root.getAttribute('data-view') || '';
    if (v === lastView) return;
    var prev = lastView; lastView = v;
    var st = (window.__talk && window.__talk.state) || null;
    var ap = window.__talk && window.__talk.applySize;
    if (!ap) return;
    if (v === 'home') {
      /* 홈 캐러셀 시작 화면은 평소 홈 비율 그대로 — 직전에 우리가 전체화면으로 올렸다면 자동으로 돌린다 */
      if (root.getAttribute('data-size') === 'full' && st && st.sizeLock === 'full' && !st.pin) { try { ap(''); } catch (e0) {} }
      return;
    }
    /* v818b — «구난동의서 작게/비율» 로 축소해 둔 서류 화면은 전역 100% 확장을 건너뛴다 */
    if (v === 'docset' && window.__rkDocSmall && window.__rkDocSmall.on) return;
    if (root.getAttribute('data-size') !== 'full') { try { ap('full'); } catch (e1) {} }
    try { window.__rk816bFullView = { view: v, prev: prev, at: Date.now() }; } catch (e2) {}
  }

  /* ════════════════════════════════════════════════════════════════════════
     ④ 자동인식 카메라 — 무조건 최대 확장 전체화면으로 열림 · [⤢ 전체화면/축소] 1탭 토글
     ════════════════════════════════════════════════════════════════════════ */
  function docIsFull(root) {
    var ds = root.getAttribute('data-size') || '';
    return ds === 'full' || ds === '';     /* data-size 없음(자동)도 전역 규칙으로 100% 확장 */
  }
  function setDocFsBtn() {
    var root = $('talkRoot'); var fsb = $('rkscan-fs'); if (!root || !fsb) return;
    var onn = docIsFull(root);
    fsb.setAttribute('aria-pressed', onn ? 'true' : 'false');
    fsb.textContent = onn ? '⤢ 축소' : '⤢ 전체화면';
    fsb.setAttribute('aria-label', onn ? '축소 — 원래 크기로 보기' : '전체화면 확대 — 한 번 누르면 100% 전체화면');
    root.classList.toggle('rkd-fs', onn);
    try { window.__rkDocScanFs = onn; } catch (e0) {}
  }
  function syncDocScanFs() {
    var root = $('talkRoot'); if (!root) return;
    var dv = root.getAttribute('data-view');
    if (dv === 'docscan') {
      if (root.getAttribute('data-v816b-ds') !== '1') {
        root.setAttribute('data-v816b-ds', '1');
        try { if (window.__talk && window.__talk.applySize) window.__talk.applySize('full'); } catch (e0) {}
      }
      var fsb = $('rkscan-fs');
      if (fsb && !fsb.__v816bBound) {
        fsb.__v816bBound = 1;
        on(fsb, 'click', function (e) {
          if (e && e.preventDefault) e.preventDefault();
          if (e && e.stopPropagation) e.stopPropagation();
          try {
            if (docIsFull(root)) { window.__talk.applySize('normal'); }   /* 원래 크기로 축소 */
            else { window.__talk.applySize('full'); }                     /* 다시 100% 전체화면 */
          } catch (e1) {}
          setTimeout(function () { setDocFsBtn(); }, 0);
          try { window.__rkDocScanFsTap = { fs: docIsFull(root), at: Date.now() }; } catch (e2) {}
        });
      }
      setDocFsBtn();
    } else if (root.getAttribute('data-v816b-ds') === '1') {
      root.setAttribute('data-v816b-ds', '0');
      root.classList.remove('rkd-fs');
    }
  }

  var tickBusy = false;
  function tick() {
    if (tickBusy) return; tickBusy = true;
    try {
      ensureLangButton();
      ensureChipRow();
      ensureCtrlSwitchInTrack();
      ensureTrackSetup();
      if (trackVisible() && !$('dvTrackMap').querySelector('img.dv-tile')) drawTrackMap();
      bindMultiChip();
      syncConsentChip();
      bindSfFit();
      syncViewFull();
      syncDocScanFs();
    } catch (e0) {}
    tickBusy = false;
  }
  function boot() {
    bindKb(); bindPhoneAuto();
    tick();
    /* #goNow / 멀티 / 요금계산기 등 동적 DOM 대비 — 가벼운 주기 점검(1.2초) + 즉시 트리거 */
    setInterval(tick, 1200);
    try {
      var mo = new MutationObserver(function () { if (!tickBusy) setTimeout(tick, 20); });
      var gn = $('goNow'), gv = $('appViews'), av = $('appViews');
      if (gv) mo.observe(gv, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
      if (gn) mo.observe(gn, { attributes: true, attributeFilter: ['hidden', 'class'] });
      var root = $('talkRoot');
      if (root) mo.observe(root, { attributes: true, attributeFilter: ['data-view'] });
    } catch (e1) {}
    try {
      window.__rk816b = {
        ready: true,
        lang: function (open) { var b = $('dvLangBtn'), bar = $('dvLangBar'); if (!b || !bar) return null; var on = (open !== false); bar.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); return { open: on }; },
        drawTrackMap: drawTrackMap,
        consentChip: syncConsentChip,
        applyKb: applyKb
      };
    } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
