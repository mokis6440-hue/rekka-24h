/*! rk-v919-multi-ai.js — v919 (④ ★ 56·125~127) 멀티 AI 병렬 판독 카드
   [로컬 v919 워크트리 · 실서버 배포 없음 · 실제 유료 호출 0]
   ────────────────────────────────────────────────────────────────────────────
   · 125 카테고리별 판독 AI 배정표 결과(서버) / 126 한 사진 2~4개 AI 동시 병렬 판독 결과 표시
   · 127 문서 작성·분석·자동 계산 3사(Claude·Gemini·GPT) 병렬 비교 결과 표시
   · 통합 판독 카드: 병렬 AI 출처 칩(AI 이름 · ₩원 · X.X초) + 통합 요약 + 각 AI 원문 펼치기(LIFO)
   · 뒤로가기 1번 = 마지막으로 펼친 원문 1개 닫기 → 다시 뒤로가기 = 카드 닫기 (talk rkStack LIFO)
   · window.__rkV919 = { ver, state(), vision(payload), doc(payload), renderVision(res), renderDoc(res),
                         toggle(i), expand(i), collapse(i), back(), close() }
   · /api/multi-vision · /api/multi-doc 응답을 다른 코드가 fetch 로 받아도 자동으로 카드가 열린다.
   ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV919 && window.__rkV919.ver === '919') return;
  var V = '919';
  var KEY = 'x919';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev');
  var OFETCH = (typeof window.fetch === 'function') ? window.fetch : null;
  var S = { open: false, view: '', data: null, expanded: [], loading: false, errs: [], lastPayload: null, hooked: false };
  var H = document.documentElement;

  /* ── 유틸 ─────────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function pulse() { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e) {} }
  function logErr(tag, e) { try { S.errs.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 100)); if (S.errs.length > 12) S.errs.shift(); } catch (e0) {} }
  function fmtSec(a) {
    var s = Number(a && a.seconds);
    if (!isFinite(s)) s = (Number(a && a.ms) || 0) / 1000;
    return (Math.round(s * 10) / 10).toFixed(1) + '초';
  }
  function fmtElapsed(d) {
    var s = Number(d && d.elapsedSec);
    if (!isFinite(s)) s = (Number(d && d.elapsedMs) || 0) / 1000;
    return (Math.round(s * 10) / 10).toFixed(1) + '초';
  }
  function fmtNum(n) {
    var s = String(n == null ? '' : n).trim();
    if (/^-?\d+(\.\d+)?$/.test(s) && s.replace('-', '').length >= 5) {
      var neg = s.charAt(0) === '-'; var p = (neg ? s.slice(1) : s).split('.');
      p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (neg ? '-' : '') + p.join('.');
    }
    return s;
  }

  /* ── talk-mode LIFO 스택(rkStack) 연결 — v917 과 같은 규칙 ─────────────── */
  function stkArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && typeof s.splice === 'function' && typeof s.push === 'function') ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stkArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkHas(key) { return stkIdx(key) >= 0; }
  function stkPush(key, closeFn) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { if (window.__talkSyncHistory) window.__talkSyncHistory(); } catch (e0) {}
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkDropQuiet(key) { var st = stkArr(); if (!st) return false; var i = stkIdx(key); if (i < 0) return false; st.splice(i, 1); return true; }
  function stkRemove(key) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { if (window.__talkSyncHistory) window.__talkSyncHistory(); } catch (e0) {}
    if (wasTop) { try { history.back(); } catch (e) {} }
    else { try { var top = st[st.length - 1]; history.replaceState({ rkTalk: 1, d: st.length, k: top ? top.key : '' }, '', location.href); } catch (e2) {} }
    return true;
  }
  function stkRemoveOurs() {
    var st = stkArr(); if (!st) return 0;
    var idx = -1;
    for (var i = 0; i < st.length; i++) { if (String((st[i] && st[i].key) || '').indexOf(KEY) === 0) { idx = i; break; } }
    if (idx < 0) return 0;
    var n = st.length - idx;
    st.splice(idx, n);
    try { if (window.__talkSyncHistory) window.__talkSyncHistory(); } catch (e0) {}
    try { if (n > 0) history.go(-n); } catch (e) {}
    return n;
  }
  function agentKey(i) { return KEY + ':a:' + i; }

  /* ── 화면 뼈대 ───────────────────────────────────────────────────────── */
  function ensureEl() {
    var cur = id('rkV919'); if (cur) return cur;
    if (!document.body) return null;
    var sec = document.createElement('section');
    sec.id = 'rkV919'; sec.hidden = true;
    sec.setAttribute('role', 'dialog'); sec.setAttribute('aria-modal', 'true'); sec.setAttribute('aria-label', '멀티 AI 병렬 판독 결과');
    sec.innerHTML = '<header class="rk919-top">'
      + '<button type="button" class="rk919-iconbtn" id="rkV919Back" aria-label="뒤로">‹</button>'
      + '<div class="rk919-ttl"><b id="rkV919Title">멀티 AI 병렬 판독</b><span id="rkV919Sub"></span></div>'
      + '<button type="button" class="rk919-iconbtn" id="rkV919Close" aria-label="닫기">✕</button>'
      + '</header>'
      + '<div class="rk919-body" id="rkV919Body"></div>';
    document.body.appendChild(sec);
    var b = id('rkV919Back'); if (b) b.addEventListener('click', function () { pulse(); back(); });
    var x = id('rkV919Close'); if (x) x.addEventListener('click', function () { pulse(); closeSheet(false); });
    var bd = id('rkV919Body');
    if (bd) bd.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-rk919-agent]') : null;
      if (!t) return;
      pulse();
      toggleAgent(Number(t.getAttribute('data-rk919-agent')));
    });
    return sec;
  }

  /* ── 열기/닫기/펼치기(LIFO) ───────────────────────────────────────────── */
  function openEl() {
    var el = ensureEl(); if (!el) return null;
    S.open = true; el.hidden = false;
    if (!stkHas(KEY)) stkPush(KEY, function () { closeSheet(true); });
    return el;
  }
  function closeSheet(fromStack) {
    if (!S.open) { var e0 = id('rkV919'); if (e0) e0.hidden = true; return false; }
    S.open = false; S.loading = false; S.expanded = []; S.data = null;
    var el = id('rkV919'); if (el) el.hidden = true;
    if (!fromStack) stkRemoveOurs();
    else { stkDropQuiet(KEY); for (var k = 0; k < 8; k++) stkDropQuiet(agentKey(k)); }
    return true;
  }
  function expandAgent(i) {
    if (!S.data || !S.data.agents || !S.data.agents[i]) return false;
    if (S.expanded.indexOf(i) >= 0) return false;
    S.expanded.push(i);
    stkPush(agentKey(i), function () { collapseAgent(i, false); });
    render();
    return true;
  }
  function collapseAgent(i, fromUi) {
    var pos = S.expanded.indexOf(i);
    if (pos >= 0) S.expanded.splice(pos, 1);
    if (fromUi) stkRemove(agentKey(i)); else stkDropQuiet(agentKey(i));
    render();
    return true;
  }
  function toggleAgent(i) {
    if (S.expanded.indexOf(i) >= 0) { collapseAgent(i, true); return false; }
    return expandAgent(i);
  }
  function back() {
    if (!S.open) return false;
    if (S.expanded.length) { var i = S.expanded[S.expanded.length - 1]; collapseAgent(i, true); return true; }
    return closeSheet(false);
  }

  /* ── 렌더 조각 ───────────────────────────────────────────────────────── */
  function chipsHtml(d) {
    var arr = (d && d.agents) || [];
    return arr.map(function (a, i) {
      var open = S.expanded.indexOf(i) >= 0;
      var cls = 'rk919-chip' + (a.ok ? '' : ' is-fail') + (open ? ' is-open' : '');
      var role = a.ok ? (a.role || (a.free ? '무료 폴백' : '판독')) : (a.errorText || '실패');
      return '<button type="button" class="' + cls + '" data-rk919-agent="' + i + '" aria-expanded="' + (open ? 'true' : 'false') + '">'
        + '<span class="rk919-chip-top"><i class="rk919-dot" aria-hidden="true"></i><b class="rk919-ai">' + esc(a.ai || 'AI') + '</b>'
        + (a.freeTier ? '<em class="rk919-free">무료등급</em>' : '')
        + '</span>'
        + '<span class="rk919-chip-meta">' + esc(a.krwText || '₩0') + ' · ' + esc(fmtSec(a)) + '</span>'
        + '<span class="rk919-chip-role">' + esc(role) + '</span>'
        + '</button>';
    }).join('');
  }

  function heroHtml(d) {
    var isDoc = S.view === 'doc';
    var n = (d && d.agents) ? d.agents.length : 0;
    var tags = '';
    if (isDoc) {
      tags += '<span class="rk919-tag is-blue">' + esc(d.modeLabel || '문서') + '</span>';
      tags += '<span class="rk919-tag is-green">' + n + '개 AI 병렬 비교</span>';
    } else {
      tags += '<span class="rk919-tag is-blue">' + esc(d.categoryLabel || '사진 판독') + '</span>';
      tags += '<span class="rk919-tag is-green">' + n + '개 AI 병렬 동시</span>';
      tags += '<span class="rk919-tag">' + (d.categoryAuto ? '자동 분류' : '직접 선택') + '</span>';
    }
    tags += '<span class="rk919-tag">⏱ ' + esc(fmtElapsed(d)) + '</span>';
    tags += '<span class="rk919-tag is-amber">합계 ' + esc(d.costKrwText || '₩0') + '</span>';
    return '<section class="rk919-card rk919-hero">'
      + '<div class="rk919-tagrow">' + tags + '</div>'
      + '<div class="rk919-chips">' + chipsHtml(d) + '</div>'
      + '<div class="rk919-hint">칩을 누르면 그 AI의 원문이 펼쳐져요 · 뒤로가기 1번 = 마지막으로 펼친 원문 닫기</div>'
      + '</section>';
  }

  function summaryHtml(d) {
    var isDoc = S.view === 'doc';
    var s = d.synthesis || {};
    var main = isDoc ? (s.mainAnswer || '') : (s.mainSummary || '');
    var lines = String(d.summary || '').replace(/\r/g, '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!main) main = lines[0] || '';
    var rest = lines.slice(0);
    if (rest.length && clean(rest[0]) === clean(main)) rest = rest.slice(1);
    var html = '<section class="rk919-card rk919-sumcard">'
      + '<div class="rk919-sumhd">' + (isDoc ? '⚖️ 통합 비교 요약' : '🧠 통합 판독 요약') + '</div>'
      + '<div class="rk919-sum-main">' + esc(main || '요약이 없어요') + '</div>';
    if (rest.length) {
      html += '<div class="rk919-sum-sub">' + rest.map(function (l) {
        var isSub = /^[·•]/.test(l) || /^ {2}·/.test(l);
        return '<span class="rk919-subline' + (isSub ? ' rk919-sum-detail' : '') + '">' + esc(l) + '</span>';
      }).join('') + '</div>';
    }
    if (isDoc) {
      var nums = (s.numbers && s.numbers.length) ? s.numbers : [];
      if (nums.length) {
        html += '<div class="rk919-nums">' + nums.slice(0, 8).map(function (x) { return '<span class="rk919-num">' + esc(fmtNum(x)) + '</span>'; }).join('') + '</div>';
      }
    } else {
      var f = s.fields || {};
      var chips = [];
      if (f.plate) chips.push('번호판 ' + f.plate);
      if (f.amount) chips.push('금액 ' + f.amount);
      if (f.text) chips.push('글자 ' + String(f.text).slice(0, 40));
      if (chips.length) html += '<div class="rk919-nums">' + chips.map(function (x) { return '<span class="rk919-num">' + esc(x) + '</span>'; }).join('') + '</div>';
    }
    html += '</section>';
    return html;
  }

  function privacyHtml(d) {
    var p = d.privacy || {};
    var notices = (p.notices && p.notices.length) ? p.notices.slice(0) : (p.badge ? [p.badge] : []);
    if (!notices.length) return '';
    return '<section class="rk919-privacy" role="note"><span aria-hidden="true">⚠️</span><div><b>꼭 확인하세요</b><ul>'
      + notices.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('')
      + '</ul></div></section>';
  }

  function failHtml(d) {
    if (d.ok !== false) return '';
    var fails = (d.agents || []).filter(function (a) { return !a.ok; });
    var html = '<section class="rk919-failbox">' + esc(d.errorText || '판독하지 못했어요');
    if (fails.length) html += fails.map(function (a) { return '<div class="rk919-failrow">· ' + esc(a.ai || 'AI') + ' — ' + esc(a.errorText || a.error || '실패') + '</div>'; }).join('');
    html += '</section>';
    return html;
  }

  function origBody(a) {
    if (!a.ok) return '<p class="rk919-of-line">실패 사유: <b>' + esc(a.errorText || a.error || '실패') + '</b></p>';
    var p = a.parsed; var out = '';
    if (p && typeof p === 'object') {
      if (p.summary) out += '<p class="rk919-of-sum">' + esc(p.summary) + '</p>';
      if (p.answer) out += '<p class="rk919-of-sum">' + esc(p.answer) + '</p>';
      var items = Array.isArray(p.items) ? p.items : [];
      if (items.length) out += '<ul class="rk919-of-items">' + items.slice(0, 12).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (Array.isArray(p.steps) && p.steps.length) out += '<p class="rk919-of-line"><b>계산·검토 단계</b></p><ul class="rk919-of-items">' + p.steps.slice(0, 10).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (Array.isArray(p.notes) && p.notes.length) out += '<p class="rk919-of-line"><b>주의점</b> ' + esc(p.notes.join(' · ')) + '</p>';
      if (p.text) out += '<p class="rk919-of-line"><b>사진 속 글자</b> ' + esc(p.text) + '</p>';
      if (p.plate) out += '<p class="rk919-of-line"><b>번호판</b> ' + esc(p.plate) + '</p>';
      if (p.amount) out += '<p class="rk919-of-line"><b>금액</b> ' + esc(p.amount) + '</p>';
      out += '<pre>' + esc(JSON.stringify(p, null, 2)) + '</pre>';
    } else {
      out += '<pre>' + esc(String(a.text || '(빈 응답)')) + '</pre>';
    }
    return out;
  }

  function origsHtml(d) {
    var arr = (d && d.agents) || [];
    if (!arr.length) return '';
    var html = '<div class="rk919-sechead">📄 AI별 원문 — 펼쳐서 비교하기</div>';
    arr.forEach(function (a, i) {
      var open = S.expanded.indexOf(i) >= 0;
      html += '<article class="rk919-orig" id="rkV919Orig' + i + '" data-rk919-orig="' + i + '"' + (open ? '' : ' hidden') + '>'
        + '<div class="rk919-orig-hd"><b>' + esc(a.ai || 'AI') + ' 원문</b>'
        + '<span>' + esc(a.krwText || '₩0') + ' · ' + esc(fmtSec(a)) + ' · ' + esc(a.model || a.id || '') + '</span>'
        + (a.freeTier ? '<em class="rk919-free">무료등급</em>' : '')
        + (!a.ok ? '<em class="rk919-free" style="background:#fee2e2;color:#991b1b">실패</em>' : '')
        + '</div>' + origBody(a) + '</article>';
    });
    return html;
  }

  function render() {
    var el = ensureEl(); if (!el) return;
    if (!S.open) { el.hidden = true; return; }
    el.hidden = false;
    var isDoc = S.view === 'doc';
    var t = id('rkV919Title'); var sub = id('rkV919Sub'); var body = id('rkV919Body');
    if (t) t.textContent = isDoc ? '멀티 AI 문서 비교' : '멀티 AI 병렬 판독';
    if (sub) sub.textContent = isDoc ? 'Claude · Gemini · GPT 3사 동시 비교' : '2~4개 AI가 같은 사진을 동시에 분석';
    if (!body) return;
    if (S.loading) {
      body.innerHTML = '<div class="rk919-inner"><div class="rk919-card is-loading"><span class="rk919-spin" aria-hidden="true"></span><span>'
        + (isDoc ? '3개 AI가 동시에 문서를 작성·계산하고 있어요…' : '여러 AI가 같은 사진을 동시에 판독하고 있어요…') + '</span></div></div>';
      return;
    }
    var d = S.data || {};
    if (!d || (!d.agents && d.error)) {
      body.innerHTML = '<div class="rk919-inner"><div class="rk919-failbox">' + esc(d.errorText || '결과를 받지 못했어요') + '</div></div>';
      return;
    }
    body.innerHTML = '<div class="rk919-inner">'
      + heroHtml(d)
      + summaryHtml(d)
      + privacyHtml(d)
      + failHtml(d)
      + origsHtml(d)
      + '</div>';
  }

  /* ── 서버 호출 ───────────────────────────────────────────────────────── */
  function fetchJson(url, payload) {
    var f = OFETCH || window.fetch;
    if (typeof f !== 'function') return Promise.reject(new Error('no_fetch'));
    return f.call(window, url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify(payload || {}) })
      .then(function (r) { return r.json(); });
  }
  function run(view, payload) {
    S.view = view; S.loading = true; S.data = null; S.expanded = []; S.lastPayload = payload || {};
    openEl(); render();
    var url = API + (view === 'doc' ? '/api/multi-doc' : '/api/multi-vision');
    return fetchJson(url, payload).then(function (j) {
      S.loading = false; S.data = (j && typeof j === 'object') ? j : { ok: false, error: 'bad_response', errorText: '응답 해석 실패', agents: [] };
      render();
      return S.data;
    })['catch'](function (e) {
      logErr('fetch', e);
      S.loading = false;
      S.data = { ok: false, error: 'network', errorText: '서버에 연결하지 못했어요 — 잠시 뒤 다시 시도해 주세요', agents: [] };
      render();
      return S.data;
    });
  }
  function vision(payload) { return run('vision', payload || {}); }
  function doc(payload) { return run('doc', payload || {}); }
  function renderResult(view, res) {
    S.view = (view === 'doc') ? 'doc' : 'vision'; S.loading = false;
    S.data = (res && typeof res === 'object') ? res : { ok: false, error: 'empty', errorText: '결과가 없어요', agents: [] };
    S.expanded = [];
    openEl(); render();
    return S.data;
  }

  /* ── 다른 코드가 /api/multi-vision · /api/multi-doc 를 부르면 자동으로 카드 열기 ── */
  function installFetchHook() {
    if (S.hooked || typeof window.fetch !== 'function' || window.fetch.__rkV919) return;
    var orig = window.fetch;
    var wrapped = function (url, opt) {
      var u = typeof url === 'string' ? url : ((url && url.url) || '');
      var isV = /\/api\/multi-vision(\?|$)/.test(u);
      var isD = /\/api\/multi-doc(\?|$)/.test(u);
      var isVis = /\/api\/vision(\?|$)/.test(u);
      var p = orig.apply(window, arguments);
      if (isV || isD || isVis) {
        try {
          p.then(function (r) {
            try {
              r.clone().json().then(function (j) {
                if (!j || typeof j !== 'object') return;
                if (isD) renderResult('doc', j);
                else if (isV || j.kind === 'multi_vision') renderResult('vision', j);
              })['catch'](function () {});
            } catch (e0) {}
          })['catch'](function () {});
        } catch (e1) {}
      }
      return p;
    };
    wrapped.__rkV919 = 1;
    try { window.fetch = wrapped; S.hooked = true; } catch (e2) {}
  }

  /* ── 상태(검증용) ────────────────────────────────────────────────────── */
  function state() {
    var d = S.data || {};
    var histKeys = [];
    try { var st = stkArr(); if (st) for (var i = 0; i < st.length; i++) { var k = String((st[i] && st[i].key) || ''); if (k.indexOf(KEY) === 0) histKeys.push(k); } } catch (e) {}
    return {
      ver: V, open: !!S.open, view: S.view, loading: !!S.loading,
      expanded: S.expanded.slice(), histKeys: histKeys,
      agents: (d.agents || []).map(function (a) {
        return { ai: a.ai || '', provider: a.provider || '', ok: !!a.ok, krwText: a.krwText || '', seconds: Number(a.seconds || 0), ms: Number(a.ms || 0), errorText: a.errorText || '', freeTier: !!a.freeTier, free: !!a.free };
      }),
      ok: !!d.ok, summary: d.summary || '', costKrwText: d.costKrwText || '',
      category: d.category || '', categoryLabel: d.categoryLabel || '', modeLabel: d.modeLabel || '',
      privacyBadge: (d.privacy && d.privacy.badge) || '',
      consensus: d.consensus || null,
      numbers: (d.synthesis && d.synthesis.numbers) || [],
      errs: S.errs.slice(-5)
    };
  }

  window.__rkV919 = {
    ver: V, API: API, state: state,
    vision: vision, doc: doc, renderVision: function (r) { return renderResult('vision', r); }, renderDoc: function (r) { return renderResult('doc', r); },
    toggle: toggleAgent, expand: expandAgent, collapse: function (i) { return collapseAgent(Number(i), true); },
    back: back, close: function () { return closeSheet(false); }, isOpen: function () { return !!S.open; }
  };

  function boot() {
    try { ensureEl(); } catch (e0) { logErr('boot', e0); }
    try { installFetchHook(); } catch (e1) {}
  }
  if (document.readyState === 'loading') { try { document.addEventListener('DOMContentLoaded', boot); } catch (e) {} } else { boot(); }
  try { installFetchHook(); } catch (e2) {}
})();
