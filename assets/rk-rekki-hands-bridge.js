/* ══════════════════════════════════════════════════════════════════════════
   rk-rekki-hands-bridge.js — v943 (레키 손발 4종 톡방 말풍선 직결 다리 · 로컬 전용)
   · 대상 손발 4종: 294 claim_docs_3set(서류) · 306 video_reel(영상) · 307 design_asset(배너) · 307 app_build(앱 조립)
   · 사용자가 톡방에서 «견적서 3종 만들어 줘» · «배너 만들어 줘» · «레키 영상 합쳐 줘» · «앱 화면 조립해 줘» 를
     글·음성으로 말하면(관리자 4984 인증 상태에서만):
       ① 즉시 진행 말풍선 «작업 시작했어요 — 서류 약 25초 예상» 등(작업을 실제로 접수한 뒤 앱 말풍선으로 표시)
       ② 3초 간격 상태 폴링(타임아웃 120초 · 실패·시간 초과 시 정직한 오류 문구 + [다시 시도])
       ③ 완료 시 실제 결과 attachments[](이미지 · 영상 · PDF · HTML)를 말풍선으로 바로 렌더링
          — 이미지 클릭 확대(앱 사진 크게 보기) · PDF/HTML 열기 · 다운로드 · 원본 유지
   · 통신 경로(Worker v408 후보와 약속):
       POST {WORKER}/api/chat  { query, adminKey:'4984', hands:{ kind, owner, spec, title, chat:{roomId,replyTo}, upload:true } }
         → { ok:true, reply:'작업 시작했어요 — …', hands:{ job_id, status, kind, eta_seconds, poll:{ path:'/api/queue/get', owner, id } } }
       GET  {WORKER}/api/queue/get?owner=…&id=…  → 통합 폴링 규격 { ok, job_id, status, attachments[], reply, summary, error }
         (또는 기존 { ok, task:{ id, status, result:{ chat_reply, chat_reply_attachments } } } 도 그대로 해석)
   · 손님(비관리자)은 fetch 가로채기 0 — 기존 경로 100% 그대로.
   · 검증용 API: window.__rkHandsBridge.{state(), detect(), buildSpec(), setConfig(), timeoutMessage(), runJob(), resetState()}
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkHandsBridge && window.__rkHandsBridge.version) return;

  var VERSION = 'v943-hands-1';
  var DEFAULT_WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var ADMIN_KEY = '4984';

  var cfg = {
    pollMs: 3000,           /* 상태 폴링 간격 3초 */
    timeoutMs: 120000,      /* 전체 타임아웃 120초 */
    submitTimeoutMs: 15000, /* 접수 요청 타임아웃 15초 */
    maxAttachments: 40
  };

  var KINDS = {
    claim_docs_3set: { label: '서류', eta: 25, jobTitle: '서류 3종 세트', icon: 'doc' },
    video_reel: { label: '영상', eta: 65, jobTitle: '영상 합치기', icon: 'video' },
    design_asset: { label: '배너', eta: 17, jobTitle: '배너 만들기', icon: 'image' },
    app_build: { label: '앱 조립', eta: 5, jobTitle: '앱 화면 조립', icon: 'app' }
  };

  var state = {
    installed: false,
    capture: false,
    jobs: [],
    seq: 0,
    last: null,
    lastDone: null,
    errors: [],
    intercepts: { intent: 0, chat: 0, passthrough: 0, typed: 0 },
    yieldWraps: []
  };

  /* ── 도우미 ─────────────────────────────────────────────────────────── */
  function workerBase() {
    try { return String(window.__RK_HANDS_WORKER || '') || DEFAULT_WORKER; } catch (e) { return DEFAULT_WORKER; }
  }
  function adminPass() {
    try { if (window.__talk && window.__talk.ADMIN_PASS) return String(window.__talk.ADMIN_PASS); } catch (e) {}
    return ADMIN_KEY;
  }
  function isAdminOn() {
    try { if (window.__talk && typeof window.__talk.isOwnerAdmin === 'function' && window.__talk.isOwnerAdmin()) return true; } catch (e) {}
    try { if (localStorage.getItem('rk_admin_key_v1') === ADMIN_KEY) return true; } catch (e) {}
    return false;
  }
  function nowMs() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* ── 손발 의도 감지(Worker rk408HandsKind 와 같은 규칙) ──────────────── */
  function detect(text) {
    var s = clean(text);
    if (!s || s.length > 120) return '';
    if (/(어떻게|방법|뭐야|뭐지|무엇|알려\s*줘|이유|왜|가능해\??|되나요\??|되나\??)$/.test(s)) return '';
    if (/(견적서|서류)\s*(3\s*종|세\s*종|3\s*장|세\s*장)|(3\s*종|세\s*종)\s*세트/.test(s) && /(만들|생성|뽑|작성|해\s*줘|해줘|줘|세트)/.test(s)) return 'claim_docs_3set';
    if (/(영상|릴스|쇼츠|동영상)/.test(s) && /(합쳐|합치|붙여|붙이|이어|연출|편집|만들)/.test(s)) return 'video_reel';
    if (/(배너|포스터|디자인|아이콘\s*카드|신분증\s*카드|홍보\s*이미지)/.test(s) && /(만들|생성|뽑|제작|해\s*줘|해줘|줘)/.test(s)) return 'design_asset';
    if (/(앱|레키폼|홈\s*페이지|홈페이지)/.test(s) && /(조립|만들|빌드)/.test(s)) return 'app_build';
    return '';
  }

  /* ── owner id(32~64 hex) — 기기 ID 를 SHA-256 해시(없으면 FNV 4겹) ─────── */
  function fnvHex(seed) {
    function fnv(str, offset) {
      var h = offset >>> 0;
      for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      var x = (h >>> 0).toString(16); while (x.length < 8) x = '0' + x; return x;
    }
    return fnv(seed, 2166136261) + fnv(seed, 2246822519) + fnv(seed, 3266489917) + fnv(seed, 668265263);
  }
  function ownerId() {
    return new Promise(function (resolve) {
      var raw = '';
      try { raw = localStorage.getItem('rk_device_id_v818') || ''; } catch (e0) {}
      if (!raw) {
        raw = 'dev-' + nowMs().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        try { localStorage.setItem('rk_device_id_v818', raw); } catch (e1) {}
      }
      var seed = 'rk-hands-v408|' + raw;
      try {
        if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest && window.TextEncoder) {
          window.crypto.subtle.digest('SHA-256', new window.TextEncoder().encode(seed)).then(function (buf) {
            var u8 = new Uint8Array(buf), hex = '';
            for (var i = 0; i < u8.length; i++) hex += ('0' + u8[i].toString(16)).slice(-2);
            resolve(hex);
          }).catch(function () { resolve(fnvHex(seed)); });
          return;
        }
      } catch (e2) {}
      resolve(fnvHex(seed));
    });
  }

  /* ── 스펙 만들기(앱에 있는 정보 + 기본값으로 최소 유효 스펙) ─────────── */
  function clip(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayK() {
    var d = new Date();
    var y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
    return { ymd: '' + y + pad2(m) + pad2(day), date: y + '-' + pad2(m) + '-' + pad2(day), dateText: y + '. ' + m + '. ' + day + '.', dateFull: y + '년 ' + m + '월 ' + day + '일' };
  }
  function talkMediaUrls() {
    var out = [];
    try {
      var els = document.querySelectorAll('#bubbles img.tr-bub-img, #bubbles video[src], #bubbles video source[src]');
      for (var i = 0; i < els.length && out.length < 8; i++) {
        var src = els[i].getAttribute('src') || '';
        if (/^https:\/\//i.test(src) && out.indexOf(src) < 0) out.push(src);
      }
    } catch (e) {}
    return out;
  }
  function buildSpec(kind, text) {
    try {
      var ov = window.__rkHandsBridge && window.__rkHandsBridge.specOverride;
      if (ov) {
        var o = (typeof ov === 'function') ? ov(kind, text) : (ov[kind] || null);
        if (o) return o;
      }
    } catch (eO) {}
    var t = clean(text);
    if (kind === 'design_asset') {
      var preset = 'promo_banner';
      if (/(아이콘\s*카드|앱\s*아이콘|아이콘)/.test(t)) preset = 'icon_card';
      else if (/(신분증|내\s*정보\s*카드|명함)/.test(t)) preset = 'id_card_preview';
      if (preset === 'icon_card') return { schema: 'design_asset/v1', preset: 'icon_card', title: clip('렉카연대 24시', 12), subtitle: clip('긴급출동', 18), icon: 'truck', brand: '렉카연대' };
      if (preset === 'id_card_preview') return { schema: 'design_asset/v1', preset: 'id_card_preview', name: clip('목인수', 12), role: clip('대표', 24), industry: clip('운수업', 12), brand: '렉카연대', memberType: 'member', allowedCount: 0 };
      return { schema: 'design_asset/v1', preset: 'promo_banner', title: clip('렉카연대 24시 긴급출동', 32), subtitle: clip('전국 렉카·견인·구난 24시간', 60), badge: clip('24시', 12), cta: clip('바로출동', 12), phone: '1599-4984', brand: clip('렉카연대', 16), footer: clip('전국 어디서나 24시간 출동', 45) };
    }
    if (kind === 'app_build') {
      var dsA = {};
      try { dsA = (window.__talk && window.__talk.dsState) || {}; } catch (eA) {}
      return {
        schema: 'app_build/v1',
        business: { name: clip('렉카연대 긴급출동 서비스', 60), tagline: clip('전국 24시간 렉카·견인·구난', 100), phone: '1599-4984', address: clip('경기도 안산시 상록구 정재로1길 14, 402호', 120), hours: clip('24시간 연중무휴', 60), theme: 'blue' },
        blocks: [
          { type: 'hero', title: clip('렉카연대 24시', 60), subtitle: clip('전국 어디서나 24시간 긴급출동', 120), badge: clip('24시', 16) },
          { type: 'talk_cta', title: clip('전화 상담', 40), label: clip('전화 상담', 20), href: 'tel:15994984', desc: clip('24시간 바로 연결', 100) },
          { type: 'docs_button', title: clip('서류 안내', 40), label: clip('서류 보기', 20), href: 'https://rekka24h.kr/rekka-24h/talk.html' }
        ]
      };
    }
    if (kind === 'video_reel') {
      var urls = talkMediaUrls();
      var items = urls.map(function (u) { return { url: u, kind: /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u) ? 'video' : 'image', seconds: /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u) ? 6 : 3 }; });
      return { schema: 'video_reel/v1', items: items, output: { width: 720, height: 1280, fps: 30 }, transition: { type: 'fade', seconds: 0.3 }, headLoop: false };
    }
    if (kind === 'claim_docs_3set') {
      var ds = {};
      try { ds = (window.__talk && window.__talk.dsState) || {}; } catch (eD) {}
      var td = todayK();
      var carNo = clip(ds.carNo || '', 20);
      var carType = clip(ds.carType || '', 40);
      var km = Number(ds.km) || 0;
      var seg = Math.max(0, Math.min(4, Number(ds.seg) || 0));
      /* v943b (345 P1#7) — 가짜 최소 스펙('승용차' · amount 0 · url 없는 사진)을 만들어 보내지 않는다.
         필수값(차량번호·금액·사진)이 비면 needs_spec 정직 안내 카드로 멈춘다. */
      var total = 0;
      try { if (window.__talk && typeof window.__talk.dsCalc === 'function') total = Math.max(0, Math.round(Number(window.__talk.dsCalc().total) || 0)); } catch (eCalc) { total = 0; }
      var urls = talkMediaUrls();
      var photos = [];
      for (var pi = 0; pi < urls.length; pi++) photos.push({ chip: String(pi + 1), caption: clip('현장 사진', 80), url: urls[pi] });
      var missing = [];
      if (!carNo) missing.push('차량 번호');
      if (!(total > 0)) missing.push('금액');
      if (!photos.length) missing.push('사진');
      if (missing.length) {
        return { schema: 'claim_docs_3set/v1', needs_spec: true, kind: kind, missing: missing, carNo: carNo, amount: total, photoCount: photos.length };
      }
      if (!carType) carType = '차량';
      return {
        schema: 'claim_docs_3set/v1', theme: 'calm', jobId: 'talk-' + td.ymd,
        supplier: { name: clip('렉카연대 긴급출동 서비스', 40), ceo: clip('목인수', 20), bizNo: '348-12-03479', address: clip(ds.place || '경기도 안산시 상록구 정재로1길 14, 402호', 80), phone: '1599-4984' },
        incident: { date: td.date, dateText: td.dateText, dateFull: td.dateFull, ymd: td.ymd, place: clip(ds.place || '', 60), origin: clip(ds.towFrom || ds.place || '', 80), destination: clip(ds.towTo || '', 80), kind: '견인 구난', workSummary: clip(carNo + ' ' + carType + (km ? ' 견인 ' + km + 'km' : ''), 120) },
        cars: [{ id: 'A', plate: carNo, model: carType, shortModel: carType, role: '피견인차', section: seg + 1, sectionLabel: (seg + 1) + '구간', towKm: km }],
        charges: [{ id: 'A.tow', car: 'A', code: 'tow', amount: total, p1Label: '견인운임' }],
        photos: photos,
        consent: { total: total, items: [] }
      };
    }
    return null;
  }

  /* v943b (345 P1#7) — 스펙 필수값이 비었을 때 가짜 스펙 대신 «needs_spec» 정직 안내 카드 문구 */
  function needsSpecReply(kind, spec) {
    var miss = (spec && spec.missing) || [];
    var label = (KINDS[kind] || {}).label || '서류';
    return [
      (label === '서류' ? '서류 3종 세트를' : (label + ' 작업을')) + ' 만들려면 정보가 먼저 필요해요.',
      '',
      '아직 없는 것: ' + (miss.length ? miss.join(' · ') : '필수 정보'),
      '',
      '표준 요금표(서류 3종 세트)에서 차량 번호와 금액을 채우고, 톡방에 현장 사진을 올린 뒤 다시 말씀해 주세요.'
    ].join('\n');
  }
  function isNeedsSpec(spec) { return !!(spec && spec.needs_spec); }

  /* ── 응답·DOM 도우미 ────────────────────────────────────────────────── */
  function jsonResponse(obj) {
    return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }
  function markRow(row, rec, part, idx, att) {
    if (!row || !row.setAttribute) return row;
    try {
      row.classList.add('rk-hands-msg');
      row.setAttribute('data-hands-kind', rec.kind || '');
      row.setAttribute('data-hands-job', rec.job_id || '');
      row.setAttribute('data-hands-part', part || '');
      if (idx !== null && idx !== undefined) row.setAttribute('data-hands-idx', String(idx));
      if (att) {
        row.setAttribute('data-hands-att-kind', String(att.kind || ''));
        row.setAttribute('data-hands-role', String(att.role || ''));
        row.setAttribute('data-hands-name', String(att.name || ''));
        row.setAttribute('data-hands-url', String(att.url || ''));
      }
    } catch (e) {}
    return row;
  }
  function kbOf(bytes) {
    var n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (Math.round(n / 1024 / 1024 * 10) / 10) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return n ? (n + 'B') : '';
  }
  var ICO_OPEN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var ICO_DL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>';
  var ICO_FILE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';

  function linkRow(a) {
    var row = document.createElement('div');
    row.className = 'rk-hands-links';
    var url = String(a.url || '');
    var open = document.createElement('a');
    open.className = 'rk-hands-btn rk-hands-open';
    open.setAttribute('data-hands-open', '1');
    open.href = url || '#';
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    open.innerHTML = ICO_OPEN + '<span>열기</span>';
    row.appendChild(open);
    var dl = document.createElement('a');
    dl.className = 'rk-hands-btn rk-hands-dl';
    dl.setAttribute('data-hands-download', '1');
    dl.href = url || '#';
    if (a.name) dl.setAttribute('download', String(a.name));
    dl.innerHTML = ICO_DL + '<span>다운로드</span>';
    row.appendChild(dl);
    return row;
  }
  function fileCard(a) {
    var card = document.createElement('div');
    card.className = 'rk-hands-card rk-hands-file';
    var ico = document.createElement('span');
    ico.className = 'rk-hands-file-ico';
    ico.innerHTML = ICO_FILE;
    card.appendChild(ico);
    var meta = document.createElement('div');
    meta.className = 'rk-hands-file-meta';
    var nm = document.createElement('b');
    nm.className = 'rk-hands-file-name';
    nm.textContent = String(a.name || '파일');
    meta.appendChild(nm);
    var sub = document.createElement('span');
    sub.className = 'rk-hands-file-sub';
    var ct = String(a.contentType || '');
    var typeTxt = /pdf/i.test(ct) || /\.pdf$/i.test(a.name || '') ? 'PDF' : (/html/i.test(ct) || /\.html?$/i.test(a.name || '') ? 'HTML' : (/png/i.test(ct) || /\.png$/i.test(a.name || '') ? 'PNG' : (/video/i.test(ct) ? '영상' : (/image/i.test(ct) ? '이미지' : '파일'))));
    sub.textContent = typeTxt + (a.bytes ? (' · ' + kbOf(a.bytes)) : '');
    meta.appendChild(sub);
    card.appendChild(meta);
    card.appendChild(linkRow(a));
    return card;
  }
  function videoCard(a, poster) {
    var card = document.createElement('div');
    card.className = 'rk-hands-card rk-hands-video';
    var v = document.createElement('video');
    v.className = 'rk-hands-video-el';
    v.controls = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'metadata';
    v.src = String(a.url || '');
    if (poster) v.poster = poster;
    card.appendChild(v);
    var meta = document.createElement('div');
    meta.className = 'rk-hands-file-meta';
    var nm = document.createElement('b');
    nm.className = 'rk-hands-file-name';
    nm.textContent = String(a.name || '영상');
    meta.appendChild(nm);
    var sub = document.createElement('span');
    sub.className = 'rk-hands-file-sub';
    sub.textContent = '영상' + (a.duration ? (' · ' + a.duration + '초') : '') + (a.bytes ? (' · ' + kbOf(a.bytes)) : '');
    meta.appendChild(sub);
    card.appendChild(meta);
    card.appendChild(linkRow(a));
    return card;
  }
  function isImageAtt(a) {
    var k = String(a.kind || '').toLowerCase(), ct = String(a.contentType || '').toLowerCase(), nm = String(a.name || '');
    if (k === 'image') return true;
    if (/^image\//.test(ct)) return true;
    return /\.(jpe?g|png|webp|gif|bmp)$/i.test(nm) && k !== 'file';
  }
  function isVideoAtt(a) {
    var k = String(a.kind || '').toLowerCase(), ct = String(a.contentType || '').toLowerCase();
    return k === 'video' || /^video\//.test(ct);
  }
  function attCaption(a) {
    var role = String(a.role || '').toLowerCase();
    if (a.page !== undefined && a.page !== null && a.page !== '') return String(a.page) + '쪽 미리보기';
    if (role === 'thumbnail') return '영상 썸네일';
    if (role === 'design') return '디자인 이미지';
    if (role === 'preview') return '미리보기';
    return String(a.name || '이미지');
  }

  /* ── 진행 말풍선 상태줄 ─────────────────────────────────────────────── */
  function attachStat(rec) {
    if (!rec || !rec.progressEl) return;
    var bub = null;
    try { bub = rec.progressEl.querySelector ? rec.progressEl.querySelector('.tr-bub') : null; } catch (e0) {}
    if (!bub) return;
    var el = bub.querySelector('.rk-hands-stat');
    if (!el) {
      el = document.createElement('span');
      el.className = 'rk-hands-stat';
      el.setAttribute('data-hands-stat', '1');
      bub.appendChild(el);
    }
    if (rec.statText != null) el.textContent = rec.statText;
    rec.statEl = el;
  }
  function setStat(rec, text) { rec.statText = text; attachStat(rec); }
  function elapsedSec(rec) { return Math.max(0, Math.round((nowMs() - rec.startedAt) / 1000)); }
  function findProgressBubble(rec) {
    try {
      var rows = document.querySelectorAll('#bubbles .tr-msg.ai');
      for (var i = rows.length - 1; i >= 0; i--) {
        var r = rows[i];
        if (r.getAttribute('data-hands-msg')) continue;
        if (r.getAttribute('data-hands-progress-for')) continue;
        var t = clean(r.textContent || '');
        if (rec.replyText && t.indexOf(rec.replyText) === 0) return r;
      }
    } catch (e) {}
    return null;
  }
  function bindProgress(rec) {
    var deadline = nowMs() + 5000;
    (function find() {
      if (!rec.progressEl || !rec.progressEl.isConnected) rec.progressEl = findProgressBubble(rec);
      if (rec.progressEl) {
        try { rec.progressEl.setAttribute('data-hands-progress-for', rec.id); } catch (e1) {}
        attachStat(rec);
        return;
      }
      if (nowMs() < deadline) setTimeout(find, 80);
    })();
  }

  /* ── 접수·폴링·완료 렌더 ────────────────────────────────────────────── */
  function newRec(kind, text, owner, spec, chat, replyText, h) {
    state.seq++;
    return {
      id: 'h' + state.seq, kind: kind, text: text, owner: owner, spec: spec, chat: chat,
      job_id: h.job_id, status: h.status || 'queued', replyText: replyText || '',
      eta: h.eta_seconds || (KINDS[kind] || {}).eta || 0,
      startedAt: nowMs(), polls: 0, done: false, timer: 0,
      progressEl: null, statEl: null, statText: '', attachments: []
    };
  }
  function submitHands(kind, text, owner, spec, chat) {
    var w = workerBase();
    var body = {
      query: text, adminKey: adminPass(), sid: 'hands-bridge', ver: VERSION,
      hands: { kind: kind, owner: owner, spec: spec, title: (KINDS[kind] || {}).jobTitle || '', chat: chat || {}, upload: true }
    };
    var ctl = null;
    try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (e0) {}
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e1) {} }, cfg.submitTimeoutMs) : null;
    var fail = function () {
      return { ok: false, reply: '작업을 시작하지 못했어요 — 연결이 잠시 흔들렸어요. 다시 시도해 주세요.', hands: { kind: kind, status: 'error', job_id: null } };
    };
    try {
      return origFetch(w + '/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
      }).then(function (r) {
        if (!r || !r.json) return null;
        return r.json().catch(function () { return null; });
      }).then(function (j) {
        if (timer) clearTimeout(timer);
        if (!j || typeof j !== 'object') return fail();
        if (j.ok && j.hands && typeof j.hands === 'object') return j;
        if (j.ok && j.job_id) return { ok: true, reply: j.reply || '', hands: { kind: kind, status: j.status || 'queued', job_id: j.job_id, eta_seconds: j.eta_seconds } };
        if (j.ok) return fail();
        return { ok: false, reply: String(j.reply || '') || fail().reply, hands: j.hands || { kind: kind, status: 'error', job_id: null, error: j.error || '' } };
      }).catch(function () { if (timer) clearTimeout(timer); return fail(); });
    } catch (e2) { if (timer) clearTimeout(timer); return Promise.resolve(fail()); }
  }
  function normalizePoll(j) {
    if (!j || j.ok !== true) return null;
    var t = j.task || null;
    var res = (t && t.result && typeof t.result === 'object') ? t.result : {};
    var atts = [];
    if (Array.isArray(j.attachments)) atts = j.attachments;
    else if (t && Array.isArray(t.attachments)) atts = t.attachments;
    else if (Array.isArray(res.chat_reply_attachments)) atts = res.chat_reply_attachments;
    var reply = (j.reply !== undefined && j.reply !== null && j.reply !== '') ? String(j.reply) : (t && t.reply ? String(t.reply) : ((res.chat_reply && res.chat_reply.text) ? String(res.chat_reply.text) : ''));
    var summary = String(j.summary || (t && t.summary) || res.summary || '');
    var status = String(j.status || (t && t.status) || '');
    var err = j.error || (t && t.error) || null;
    return { job_id: String(j.job_id || (t && t.id) || ''), status: status, kind: String(j.kind || (t && t.kind) || ''), reply: reply, summary: summary, attachments: atts, error: err ? String(err) : null };
  }
  function startPoll(rec) {
    rec.timer = setTimeout(tick, cfg.pollMs);
    function arm() { if (!rec.done) rec.timer = setTimeout(tick, cfg.pollMs); }
    function tick() {
      if (rec.done) return;
      if (nowMs() - rec.startedAt >= cfg.timeoutMs) return onTimeout(rec);
      rec.polls++;
      var url = workerBase() + '/api/queue/get?owner=' + encodeURIComponent(rec.owner) + '&id=' + encodeURIComponent(rec.job_id) + '&ts=' + nowMs();
      origFetch(url, { method: 'GET', cache: 'no-store' }).then(function (r) {
        return (r && r.ok) ? r.json().catch(function () { return null; }) : null;
      }).then(function (j) {
        if (rec.done) return;
        var st = normalizePoll(j);
        if (!st) {
          rec.netFails = (rec.netFails || 0) + 1;
          if (rec.netFails <= 3) return arm();
          return onError(rec, '진행 상황을 확인하지 못했어요 — 연결을 확인한 뒤 다시 시도해 주세요.');
        }
        rec.netFails = 0;
        rec.status = st.status;
        if (st.status === 'done') return onDone(rec, st);
        if (st.status === 'failed') return onError(rec, '작업을 끝내지 못했어요' + (st.error ? (' — ' + st.error) : '') + '. 다시 시도해 주세요.');
        if (st.status === 'needs_approval') return onError(rec, '승인을 기다리고 있어요 — 승인되면 이어서 진행돼요.');
        setStat(rec, (st.status === 'queued' ? '작업 순서를 기다리는 중… ' : '만드는 중… ') + elapsedSec(rec) + '초 경과');
        arm();
      }).catch(function () {
        if (rec.done) return;
        rec.netFails = (rec.netFails || 0) + 1;
        if (rec.netFails <= 3) return arm();
        onError(rec, '진행 상황을 확인하지 못했어요 — 연결을 확인한 뒤 다시 시도해 주세요.');
      });
    }
  }
  function timeoutMessage() {
    return '시간이 오래 걸려요 — ' + Math.round(cfg.timeoutMs / 1000) + '초 안에 끝나지 않아 결과를 받지 못했어요. 다시 시도해 주세요.';
  }
  function onTimeout(rec) {
    rec.done = true; rec.status = 'timeout'; clearTimeout(rec.timer);
    setStat(rec, '시간 초과');
    showRetry(rec, timeoutMessage());
    state.last = { job_id: rec.job_id, kind: rec.kind, status: 'timeout', at: nowMs() };
  }
  function onError(rec, msg) {
    rec.done = true; rec.status = 'failed'; clearTimeout(rec.timer);
    setStat(rec, '실패');
    showRetry(rec, msg);
    state.last = { job_id: rec.job_id, kind: rec.kind, status: 'failed', error: msg, at: nowMs() };
  }
  function showRetry(rec, msg) {
    var t = window.__talk;
    if (!t || typeof t.addBubble !== 'function') return null;
    var dom = document.createElement('div');
    dom.className = 'rk-hands-card rk-hands-error';
    var tx = document.createElement('div');
    tx.className = 'rk-hands-error-tx';
    tx.setAttribute('data-hands-error', '1');
    tx.textContent = msg;
    dom.appendChild(tx);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rk-hands-retry';
    btn.setAttribute('data-hands-retry', '1');
    btn.textContent = '다시 시도';
    btn.addEventListener('click', function (e) {
      try { e.preventDefault(); } catch (e0) {}
      retryJob(rec, btn, tx);
    });
    dom.appendChild(btn);
    var row = t.addBubble('ai', '', { dom: dom });
    markRow(row, rec, 'error', null, null);
    if (row) row.setAttribute('data-hands-state', 'error');
    rec.errorRow = row;
    return row;
  }
  function retryJob(rec, btn, txEl) {
    if (rec._retrying) return;
    rec._retrying = true;
    if (btn) { btn.disabled = true; btn.textContent = '다시 시도 중…'; }
    submitHands(rec.kind, rec.text, rec.owner, rec.spec, rec.chat).then(function (rj) {
      rec._retrying = false;
      var h = rj && rj.hands;
      if (rj && rj.ok && h && h.job_id) {
        var t = window.__talk;
        var replyText = String(rj.reply || ('작업 시작했어요 — ' + (KINDS[rec.kind] || {}).label + ' 약 ' + (KINDS[rec.kind] || {}).eta + '초 예상'));
        var r2 = newRec(rec.kind, rec.text, rec.owner, rec.spec, rec.chat, replyText, h);
        r2.retryOf = rec.id;
        if (t && typeof t.addBubble === 'function') {
          var row = t.addBubble('ai', replyText);
          markRow(row, r2, 'progress', null, null);
          r2.progressEl = row;
          setStat(r2, '다시 시작했어요 — ' + elapsedSec(r2) + '초 경과');
        }
        state.jobs.push(r2);
        if (btn) { btn.textContent = '다시 시도 접수됨'; }
        startPoll(r2);
      } else {
        if (btn) { btn.disabled = false; btn.textContent = '다시 시도'; }
        var msg = (rj && rj.reply) || '다시 시도하지 못했어요 — 연결을 확인해 주세요.';
        if (txEl) txEl.textContent = msg;
      }
    });
  }
  function onDone(rec, st) {
    rec.done = true; rec.status = 'done'; rec.finishedAt = nowMs(); clearTimeout(rec.timer);
    var sec = Math.max(0, Math.round((rec.finishedAt - rec.startedAt) / 1000));
    setStat(rec, '완료 · ' + sec + '초');
    rec.attachments = (st.attachments || []).slice(0, cfg.maxAttachments);
    rec.reply = st.reply || ''; rec.summary = st.summary || '';
    renderResult(rec, st);
    state.last = { job_id: rec.job_id, kind: rec.kind, status: 'done', attachments: rec.attachments.length, sec: sec, at: nowMs() };
    state.lastDone = { job_id: rec.job_id, kind: rec.kind, n: rec.attachments.length, sec: sec };
  }
  function renderResult(rec, st) {
    var t = window.__talk;
    if (!t || typeof t.addBubble !== 'function') return;
    var text = String(st.reply || st.summary || '작업을 끝냈어요.');
    var replyRow = t.addBubble('ai', text);
    markRow(replyRow, rec, 'result-reply', null, null);
    if (replyRow) replyRow.setAttribute('data-hands-state', 'done');
    var atts = (st.attachments || []).slice(0, cfg.maxAttachments);
    var poster = '';
    var i;
    for (i = 0; i < atts.length; i++) {
      if (atts[i] && /thumbnail|썸네일/i.test(String(atts[i].role || '')) && atts[i].url) { poster = String(atts[i].url); break; }
    }
    for (i = 0; i < atts.length; i++) renderAttachment(t, rec, atts[i], i, poster);
  }
  function renderAttachment(t, rec, a, idx, poster) {
    if (!a || typeof a !== 'object') return null;
    var url = String(a.url || '');
    if (!url) return null;
    var row = null;
    if (isImageAtt(a)) {
      row = t.addBubble('ai', attCaption(a), { image: url });
      markRow(row, rec, 'attachment', idx, a);
      if (row) row.setAttribute('data-hands-render', 'image');
      return row;
    }
    if (isVideoAtt(a)) {
      var role = String(a.role || '').toLowerCase();
      if (role === 'main' || role === 'video' || !role) {
        var vdom = videoCard(a, poster);
        row = t.addBubble('ai', '', { dom: vdom });
        markRow(row, rec, 'attachment', idx, a);
        if (row) row.setAttribute('data-hands-render', 'video');
        return row;
      }
      var ldom = fileCard(a);
      row = t.addBubble('ai', '', { dom: ldom });
      markRow(row, rec, 'attachment', idx, a);
      if (row) row.setAttribute('data-hands-render', 'file');
      return row;
    }
    var fdom = fileCard(a);
    row = t.addBubble('ai', '', { dom: fdom });
    markRow(row, rec, 'attachment', idx, a);
    if (row) row.setAttribute('data-hands-render', 'file');
    return row;
  }

  /* ── fetch 가로채기(관리자 4984 + 손발 문장일 때만) ──────────────────── */
  var origFetch = null;
  function urlOf(input) {
    if (typeof input === 'string') return input;
    if (input && typeof input.url === 'string') return input.url;
    return '';
  }
  function pathOf(url) {
    try { var u = new URL(url, (window.location && window.location.href) || 'https://x/'); return u.pathname.replace(/\/+$/, '') || '/'; } catch (e) { return ''; }
  }
  function isWorkerUrl(url) {
    var w = workerBase();
    if (url.indexOf(w) === 0) return true;
    try { var h = new URL(url).host; return h === new URL(w).host; } catch (e) { return false; }
  }
  function adminInPayload(js) {
    try { if (js && String(js.adminKey || '') === ADMIN_KEY) return true; } catch (e) {}
    return isAdminOn();
  }

  function interceptChat(js) {
    var text = clean(js && js.query);
    var kind = detect(text);
    state.intercepts.chat++;
    return new Promise(function (resolve) {
      ownerId().then(function (owner) {
        var spec = buildSpec(kind, text);
        if (isNeedsSpec(spec)) {
          /* v943b (345 P1#7) — 필수값 부족: Worker로 가짜 스펙을 보내지 않고 needs_spec 정직 안내 카드로 멈춘다(과금 0) */
          try { state.lastNeedsSpec = { kind: kind, missing: (spec.missing || []).slice(), at: nowMs() }; state.intercepts.needsSpec = (state.intercepts.needsSpec || 0) + 1; } catch (eNs0) {}
          return resolve(jsonResponse({
            ok: true, fallback: false, reply: needsSpecReply(kind, spec), intent: 'chat', command: '',
            params: { hands: 1, kind: kind, needs_spec: 1, missing: (spec.missing || []).slice() }, images: [], followups: [], model: 'hands-bridge',
            hands: { kind: kind, status: 'needs_spec', job_id: null, missing: (spec.missing || []).slice(), eta_seconds: (KINDS[kind] || {}).eta || 0 }
          }));
        }
        var chat = { roomId: 'talk:' + owner.slice(0, 24), replyTo: 'msg-hands-' + nowMs() };
        submitHands(kind, text, owner, spec, chat).then(function (rj) {
          var h = (rj && rj.hands && typeof rj.hands === 'object') ? rj.hands : { kind: kind, status: 'error', job_id: null };
          var okJob = !!(rj && rj.ok && h.job_id);
          var replyText = (rj && rj.reply) ? String(rj.reply) : (okJob ? ('작업 시작했어요 — ' + (KINDS[kind] || {}).label + ' 약 ' + (KINDS[kind] || {}).eta + '초 예상') : '작업을 시작하지 못했어요 — 연결이 잠시 흔들렸어요. 다시 시도해 주세요.');
          var payload = {
            ok: true, fallback: false, reply: replyText, intent: 'chat', command: '',
            params: { hands: 1, kind: kind, job_id: h.job_id || null }, images: [], followups: [],
            model: 'hands-bridge', hands: h
          };
          var rec = null;
          if (okJob) {
            rec = newRec(kind, text, owner, spec, chat, replyText, h);
            rec.progressText = replyText;
            state.jobs.push(rec);
            setTimeout(function () { bindProgress(rec); startPoll(rec); }, 0);
          } else if (h.status === 'error' || h.status !== 'needs_spec') {
            rec = newRec(kind, text, owner, spec, chat, replyText, { job_id: '', status: 'error' });
            state.jobs.push(rec);
            setTimeout(function () { showRetry(rec, replyText); }, 60);
          }
          resolve(jsonResponse(payload));
        });
      }).catch(function () {
        resolve(jsonResponse({ ok: true, fallback: false, reply: '작업을 시작하지 못했어요 — 연결이 잠시 흔들렸어요. 다시 시도해 주세요.', intent: 'chat', command: '', params: { hands: 1 }, images: [], followups: [], model: 'hands-bridge' }));
      });
    });
  }
  function intentSynthetic(txt) {
    state.intercepts.intent++;
    return jsonResponse({ ok: true, intent: 'chat', tool: 'none', command: '', corrected: String(txt || ''), confidence: 1, needs_confirm: false, candidates: [], params: { rkHands: 1 } });
  }

  /* ── 로컬 앞단 가로채기 양보 — «견적서 3종 만들어 줘» 가 rk904Hub 문서 만들기로 새지 않게 ── */
  function yieldLocal(text) { return isAdminOn() && !!detect(text); }
  function wrapYield(name, method) {
    try {
      var o = window[name];
      if (!o || typeof o[method] !== 'function' || o[method].__rkHandsYield) return false;
      var orig = o[method];
      var wrapped = function (text) {
        try { if (yieldLocal(text)) return null; } catch (e0) {}
        return orig.apply(this, arguments);
      };
      wrapped.__rkHandsYield = true;
      o[method] = wrapped;
      state.yieldWraps.push(name + '.' + method);
      return true;
    } catch (e) { return false; }
  }
  function installYield() {
    wrapYield('__rk904Hub', 'tryHandle');
    wrapYield('__rk913', 'tryHandle');
    wrapYield('__rk860t', 'fast');
    wrapYield('__rkCam112', 'fastVoice');
    wrapYield('__rk860', 'camCmdIntent');
    wrapYield('RkCommandRouter', 'tryHandle');
    wrapYield('RkVoiceTools', 'tryHandle');
    wrapYield('__rk837', 'tryHandle');
    wrapYield('__rk838', 'tryHandle');
    wrapYield('__rk903v', 'match');
    try {
      var c = window.__rk860;
      if (c && typeof c.looksCompound === 'function' && !c.looksCompound.__rkHandsYield) {
        var oc = c.looksCompound;
        var wc = function (text) { try { if (yieldLocal(text)) return false; } catch (e1) {} return oc.apply(this, arguments); };
        wc.__rkHandsYield = true; c.looksCompound = wc; state.yieldWraps.push('__rk860.looksCompound');
      }
    } catch (e2) {}
  }

  /* ── 입력칸 직접 가로채기(관리자 4984 + 손발 문장) ──────────────────────
     · 앱 내부의 말로 명령 처리(«레키 영상» = 60초 공식 영상 등)보다 먼저 잡아 손발로 보낸다.
     · 글 입력(보내기 버튼·Enter·form submit)만 해당. 그 외 경로는 fetch 가로채기가 받는다. */
  var lastTypedAt = 0, lastTypedText = '';
  function runTypedFlow(text) {
    var t = window.__talk;
    var kind = detect(text);
    if (!kind || !t || typeof t.addBubble !== 'function') return false;
    var st = t.state;
    if (st && st.busy) { try { t.addBubble('sys', '레키가 아직 답하고 있어요'); } catch (e0) {} return true; }
    if (st) {
      if (st.rec && typeof t.stopRec === 'function') { try { t.stopRec('cancel'); } catch (e1) {} }
      if (st.speaking && typeof t.stopSpeak === 'function') { try { t.stopSpeak(false); } catch (e2) {} }
      st.busy = true; st.thinking = true; st.turns = (st.turns || 0) + 1;
    }
    try { if (t.noteActivity) t.noteActivity(); } catch (e3) {}
    try { if (t.updateAuto) t.updateAuto(); } catch (e4) {}
    try { if (t.updateRekki) t.updateRekki(); } catch (e5) {}
    var urow = t.addBubble('user', text);
    try { if (st && Array.isArray(st.history)) st.history.push({ role: 'user', content: text }); } catch (e6) {}
    try { state.intercepts.typed = (state.intercepts.typed || 0) + 1; } catch (e7) {}
    ownerId().then(function (owner) {
      var spec = buildSpec(kind, text);
      if (isNeedsSpec(spec)) {
        /* v943b (345 P1#7) — 필수값 부족: 가짜 스펙 전송 0 · needs_spec 정직 안내 카드만 표시 */
        var nsTx = needsSpecReply(kind, spec);
        try { if (typeof t.addBubble === 'function') t.addBubble('ai', nsTx); } catch (eNsT0) {}
        try { state.lastNeedsSpec = { kind: kind, missing: (spec.missing || []).slice(), at: nowMs() }; state.intercepts.needsSpec = (state.intercepts.needsSpec || 0) + 1; } catch (eNsT1) {}
        try { if (st) { st.busy = false; st.thinking = false; } if (typeof t.finishTurn === 'function') t.finishTurn(); } catch (eNsT2) {}
        return;
      }
      var chat = { roomId: 'talk:' + owner.slice(0, 24), replyTo: 'msg-hands-' + nowMs() };
      submitHands(kind, text, owner, spec, chat).then(function (rj) {
        var h = (rj && rj.hands && typeof rj.hands === 'object') ? rj.hands : { kind: kind, status: 'error', job_id: null };
        var okJob = !!(rj && rj.ok && h.job_id);
        var replyText = (rj && rj.reply) ? String(rj.reply) : (okJob ? ('작업 시작했어요 — ' + (KINDS[kind] || {}).label + ' 약 ' + (KINDS[kind] || {}).eta + '초 예상') : '작업을 시작하지 못했어요 — 연결이 잠시 흔들렸어요. 다시 시도해 주세요.');
        var rec = newRec(kind, text, owner, spec, chat, replyText, h);
        if (okJob) {
          var row = t.addBubble('ai', replyText);
          markRow(row, rec, 'progress', null, null);
          rec.progressEl = row; setStat(rec, '작업을 접수했어요 — 잠시만 기다려 주세요');
          state.jobs.push(rec);
          startPoll(rec);
        } else {
          if (h.status === 'needs_spec' || h.status === undefined) {
            t.addBubble('ai', replyText);
          } else {
            rec.status = 'error'; rec.done = true;
            state.jobs.push(rec);
            showRetry(rec, replyText);
          }
        }
        try { if (st) { st.busy = false; st.thinking = false; } if (typeof t.finishTurn === 'function') t.finishTurn(); } catch (e8) {}
      });
    });
    return true;
  }
  function onCaptureSubmit(e) {
    try {
      var ti = document.getElementById('textInput');
      if (!ti) return;
      var v = String(ti.value || '').trim();
      if (!v || !isAdminOn() || !detect(v)) return;
      var ms = nowMs();
      if (v === lastTypedText && (ms - lastTypedAt) < 600) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} return; }
      e.preventDefault(); e.stopPropagation();
      try { e.stopImmediatePropagation(); } catch (e1) {}
      lastTypedText = v; lastTypedAt = ms;
      ti.value = '';
      try { ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
      runTypedFlow(v);
    } catch (e3) {}
  }
  function installCapture() {
    if (state.capture) return;
    state.capture = true;
    try {
      document.addEventListener('click', function (e) {
        try { var t = e.target; if (t && t.closest && t.closest('#sendBtn')) onCaptureSubmit(e); } catch (e0) {}
      }, true);
      document.addEventListener('keydown', function (e) {
        try { if (e.key === 'Enter' && !e.shiftKey && e.target && e.target.id === 'textInput') onCaptureSubmit(e); } catch (e0) {}
      }, true);
      document.addEventListener('submit', function (e) {
        try { if (e.target && e.target.id === 'inputBar') onCaptureSubmit(e); } catch (e0) {}
      }, true);
    } catch (e1) {}
  }

  function install() {
    if (state.installed) return true;
    if (typeof window.fetch !== 'function') return false;
    origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        var url = urlOf(input);
        var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (method === 'POST' && isWorkerUrl(url)) {
          var b = init && init.body;
          if (typeof b === 'string' && b.length > 2 && b.length < 200000) {
            var p = pathOf(url);
            if (p === '/api/intent' || p === '/api/chat' || p === '/') {
              var js = null;
              try { js = JSON.parse(b); } catch (e0) {}
              if (js && adminInPayload(js)) {
                if (p === '/api/intent') {
                  var itxt = String(js.text || js.query || '');
                  if (detect(itxt)) return Promise.resolve(intentSynthetic(itxt));
                } else {
                  var q = String(js.query || '');
                  if (q && detect(q)) return interceptChat(js);
                }
              }
            }
          }
        }
      } catch (e1) { state.errors.push(String((e1 && e1.message) || e1).slice(0, 120)); }
      return origFetch(input, init);
    };
    state.installed = true;
    installYield();
    installCapture();
    /* 늦게 뜨는 로컬 가로채기 모듈이 있으면 한 번 더 감싼다 */
    setTimeout(installYield, 800);
    setTimeout(installYield, 2500);
    return true;
  }

  /* ── 검증 API ───────────────────────────────────────────────────────── */
  function snapshot() {
    return {
      version: VERSION, installed: state.installed, capture: !!state.capture,
      cfg: { pollMs: cfg.pollMs, timeoutMs: cfg.timeoutMs, submitTimeoutMs: cfg.submitTimeoutMs },
      intercepts: { intent: state.intercepts.intent, chat: state.intercepts.chat, typed: state.intercepts.typed || 0, needsSpec: state.intercepts.needsSpec || 0 },
      lastNeedsSpec: state.lastNeedsSpec || null,
      yieldWraps: state.yieldWraps.slice(),
      jobs: state.jobs.map(function (j) {
        return { id: j.id, kind: j.kind, job_id: j.job_id, status: j.status, polls: j.polls, done: j.done, text: j.text, eta: j.eta, retryOf: j.retryOf || null, attachments: (j.attachments || []).length, startedAt: j.startedAt, finishedAt: j.finishedAt || 0 };
      }),
      last: state.last, lastDone: state.lastDone, errors: state.errors.slice(0, 10)
    };
  }
  function setConfig(o) {
    if (o && typeof o === 'object') {
      if (typeof o.pollMs === 'number' && o.pollMs > 0) cfg.pollMs = o.pollMs;
      if (typeof o.timeoutMs === 'number' && o.timeoutMs > 0) cfg.timeoutMs = o.timeoutMs;
      if (typeof o.submitTimeoutMs === 'number' && o.submitTimeoutMs > 0) cfg.submitTimeoutMs = o.submitTimeoutMs;
    }
    return snapshot();
  }
  function resetState() { state.jobs = []; state.seq = 0; state.last = null; state.lastDone = null; state.lastNeedsSpec = null; state.errors = []; state.intercepts = { intent: 0, chat: 0, passthrough: 0, typed: 0, needsSpec: 0 }; return snapshot(); }
  /* 시험·수동 실행용: 텍스트로 직접 한 건 접수(진행 말풍선도 직접 그림) */
  function runJob(text) {
    var kind = detect(text);
    if (!kind) return Promise.resolve({ ok: false, error: 'no_hands_intent' });
    return ownerId().then(function (owner) {
      var spec = buildSpec(kind, text);
      if (isNeedsSpec(spec)) return { ok: false, needs_spec: true, reply: needsSpecReply(kind, spec), hands: { kind: kind, status: 'needs_spec', job_id: null, missing: (spec.missing || []).slice() } };
      var chat = { roomId: 'talk:' + owner.slice(0, 24), replyTo: 'msg-manual-' + nowMs() };
      return submitHands(kind, text, owner, spec, chat).then(function (rj) {
        var h = (rj && rj.hands) || {};
        if (!(rj && rj.ok && h.job_id)) return { ok: false, reply: rj && rj.reply, hands: h };
        var t = window.__talk;
        var replyText = String(rj.reply || '');
        var rec = newRec(kind, text, owner, spec, chat, replyText, h);
        if (t && typeof t.addBubble === 'function') {
          var row = t.addBubble('ai', replyText);
          markRow(row, rec, 'progress', null, null);
          rec.progressEl = row; setStat(rec, '작업 중… ' + elapsedSec(rec) + '초 경과');
        }
        state.jobs.push(rec);
        startPoll(rec);
        return { ok: true, job_id: h.job_id, kind: kind };
      });
    });
  }

  install();

  window.__rkHandsBridge = {
    version: VERSION,
    cfg: cfg,
    detect: detect,
    buildSpec: buildSpec,
    ownerId: ownerId,
    state: snapshot,
    setConfig: setConfig,
    timeoutMessage: timeoutMessage,
    runJob: runJob,
    resetState: resetState,
    install: install,
    specOverride: null
  };
})();
