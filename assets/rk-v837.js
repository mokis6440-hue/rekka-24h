/*! rk-v837.js — v837 미리보기 (로컬 전용 · 커밋·푸시·실서버 배포 없음 · worker.js 무수정 · HEAD 166ca8e 유지)
   ① ▦ 전체 › «내 연락처 (내 폰 전용)» 카드/시트 — 누구나 사용(관리자 잠금 없음)
      · 초간단 3줄 안내: 1. 연락처 → 내보내기(.vcf) → 2. 파일 선택 → 끝!
      · «내 폰에만 저장 · 서버 전송 0» 배지 · .vcf(UTF-8 · QUOTED-PRINTABLE · FN/N/TEL 다중 번호 · 6,667건 이상)
      · 저장은 이 폰 브라우저 IndexedDB(rk837_contacts_db)에만 — 서버/Cloudflare/GitHub 외부 전송 0
      · 저장 건수 표시 + [내 연락처 비우기]
   ② 음성대화 + 톡말하기 + 글 입력 모두에서 «OOO 전화» 즉시 연결 (talk-mode.js handleUserText 최상단 훅)
      · "홍길동에게 전화" · "홍길동 전화걸어" · "지민이한테 전화" · "사고나서 길동이한테 전화걸어"
        등 긴 문장·긴급 맥락 속 이름 인식(조사 한테/에게/께 제거 · 성 생략 부분 매칭 · 끝 '이' 제거)
      · 우선순위 ① 내 폰 IndexedDB 연락처 → ② 기존 공개 업체 명부(내장 협력 공사 포함, 네트워크 0)
      · 1명 일치 → 큼직한 [📞 전화 걸기](tel:...) 카드 즉시 표시(톡방 말풍선 + 음성방 카드 둘 다)
      · 동명이인/복수 일치 → 후보 버튼 목록(이름 · 번호 · 터치 즉시 tel:)
      · 미일치 → 솔직하게 "연락처에서 못 찾았어요" 안내
      · 이 처리 경로는 외부 요청(fetch/XHR/TTS/메모 저장)을 전혀 보내지 않는다 — 이름·번호 전송 0건
   ③ 유튜브 2분할 하단 카드·빈 여백 보정은 rk-v837.css(레이아웃) + talk-mode.js v837(ytSyncFold 메뉴 채움 모드)
   검증용 API: window.__rk837.state() · parseVcf() · importVcfText() · clearContacts() · find() · searchContacts()
              openSheet() · closeSheet() · sheetIsOpen() · matchCallText() · handleCallText()
*/
(function () {
  'use strict';
  if (window.__rk837 && window.__rk837.ver === '837') return;

  var VER = '837';
  var DB_NAME = 'rk837_contacts_db';
  var DB_VER = 1;
  var STORE = 'contacts';
  var LEGACY_KEY = 'rk-my-contacts-v1';
  var SHEET_ID = 'rk837Sheet';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(sel, r) { try { return (r || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function perfNow() { try { return (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function log(key, val) { try { window['__rk837' + key] = val; } catch (e) {} }
  function escH(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ════════════════════════════════════════════════════════════════════════
     상태
     ════════════════════════════════════════════════════════════════════════ */
  var IDB = { db: null, ready: false, failed: false, loading: null, lastErr: '' };
  var CON = { list: [], count: 0, loadedAt: 0, loadMs: 0, lastSearchMs: 0 };
  var LAST_IMPORT = null;
  var LAST_FIND = null;
  var CLOSED_BY_BACK = false;
  var TILE_RETRY = 0;

  /* ════════════════════════════════════════════════════════════════════════
     IndexedDB — 이 폰 브라우저에만 저장(서버 전송 절대 금지)
     ════════════════════════════════════════════════════════════════════════ */
  function openDB() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-indexeddb')); return; }
      if (IDB.db) { resolve(IDB.db); return; }
      var rq;
      try { rq = indexedDB.open(DB_NAME, DB_VER); } catch (e) { reject(e); return; }
      rq.onupgradeneeded = function () {
        try {
          var db = rq.result;
          if (!db.objectStoreNames.contains(STORE)) {
            var st = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
            try { st.createIndex('key', 'key', { unique: false }); } catch (e0) {}
          }
        } catch (e1) {}
      };
      rq.onsuccess = function () { IDB.db = rq.result; try { IDB.db.onversionchange = function () { try { IDB.db.close(); } catch (e2) {} IDB.db = null; }; } catch (e3) {} resolve(IDB.db); };
      rq.onerror = function () { reject(rq.error || new Error('idb-open-error')); };
      rq.onblocked = function () { reject(new Error('idb-blocked')); };
    });
  }
  function idbAll() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readonly');
        var rq = tx.objectStore(STORE).getAll();
        rq.onsuccess = function () { resolve(rq.result || []); };
        rq.onerror = function () { reject(rq.error || new Error('idb-getall')); };
      });
    });
  }
  function idbReplace(records) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        var st = tx.objectStore(STORE);
        try { st.clear(); } catch (e0) {}
        var t0 = perfNow();
        for (var i = 0; i < records.length; i++) {
          var r = records[i];
          try { st.add({ name: r.name, n: r.n, key: r.key, tel: r.tel.slice(), at: now() }); } catch (e1) {}
        }
        tx.oncomplete = function () { resolve({ count: records.length, ms: Math.round((perfNow() - t0) * 100) / 100 }); };
        tx.onerror = function () { reject(tx.error || new Error('idb-replace')); };
        tx.onabort = function () { reject(tx.error || new Error('idb-abort')); };
      });
    });
  }
  function idbClear() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        try { tx.objectStore(STORE).clear(); } catch (e0) {}
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error || new Error('idb-clear')); };
        tx.onabort = function () { reject(tx.error || new Error('idb-abort')); };
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     이름·번호 정규화 / .vcf 파서
     ════════════════════════════════════════════════════════════════════════ */
  function normName(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/\(주\)|\(유\)|\(사\)|주식회사|유한회사|㈜/g, '')
      .replace(/[\s.,!?~'"“”‘’()\[\]{}<>·…_\-]/g, '')
      .trim();
  }
  function baseNorm(n) {
    n = String(n || '');
    if (!n) return '';
    var x = n.replace(/(?:님|씨|군|양)$/g, '');
    if (x.length >= 3) x = x.replace(/이$/g, '');
    return x || n;
  }
  function vcfNormTel(v) {
    var d = String(v == null ? '' : v).trim().replace(/[^0-9+]/g, '');
    if (/^\+?82/.test(d)) { d = '0' + d.replace(/^\+?82/, ''); }
    d = d.replace(/\D/g, '');
    if (d.length === 8 && d.charAt(0) !== '0' && !/^(?:15|16|18)/.test(d)) d = '010' + d;
    if (d.length < 8 || d.length > 11) return '';
    return d;
  }
  function phoneFormat(d) {
    d = String(d || '').replace(/[^0-9]/g, '');
    if (d.length === 11 && /^01/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10 && /^01/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length === 10 && /^02/.test(d)) return '02-' + d.slice(2, 6) + '-' + d.slice(6);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);
    return d;
  }
  function decodeQP(v, charset) {
    var bytes = [], i = 0;
    while (i < v.length) {
      var ch = v.charAt(i);
      if (ch === '=') {
        var h = v.substr(i + 1, 2);
        if (/^[0-9A-Fa-f]{2}$/.test(h)) { bytes.push(parseInt(h, 16)); i += 3; continue; }
        if (v.charAt(i + 1) === '\n') { i += 2; continue; }
        if (v.charAt(i + 1) === '\r' && v.charAt(i + 2) === '\n') { i += 3; continue; }
      }
      bytes.push(ch.charCodeAt(0) & 0xff); i++;
    }
    var cs = String(charset || 'utf-8').toLowerCase().replace(/[^a-z0-9\-]/g, '');
    if (cs === 'ks_c_5601-1987' || cs === 'ksc5601' || cs === 'euckr' || cs === 'cp949') cs = 'euc-kr';
    if (cs === 'utf8') cs = 'utf-8';
    try { return new TextDecoder(cs).decode(new Uint8Array(bytes)); } catch (e) {}
    try { return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); } catch (e2) {}
    return v;
  }
  function decodeVcfBuffer(buf) {
    var u8 = new Uint8Array(buf);
    var t = '';
    try { t = new TextDecoder('utf-8').decode(u8); } catch (e) { t = ''; }
    if (t && t.indexOf('\uFFFD') < 0) return t;
    try { var eu = new TextDecoder('euc-kr').decode(u8); if (eu && eu.indexOf('\uFFFD') < 0) return eu; } catch (e2) {}
    return t;
  }
  /* .vcf → { records:[{name,n,key,tel:[...]}], stats:{cards, parsed, qp, nFallback, multiTel, parseMs} } */
  function parseVcf(text) {
    var t0 = perfNow();
    var raw = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var lines = raw.split('\n'), ul = [], i;
    /* 표준 접기(다음 줄이 공백/탭으로 시작) 먼저 펴고 */
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (/^[ \t]/.test(ln) && ul.length) ul[ul.length - 1] += ln.slice(1);
      else ul.push(ln);
    }
    /* QUOTED-PRINTABLE 소프트 줄바꿈(줄 끝 '=') 줄 잇기 */
    var fl = [];
    for (i = 0; i < ul.length; i++) {
      var cur = ul[i];
      while (/=$/.test(cur) && i + 1 < ul.length) { i++; cur += '\n' + ul[i]; }
      fl.push(cur);
    }
    var s = fl.join('\n');
    var blocks = s.split(/BEGIN:VCARD/i);
    var records = [], stats = { cards: 0, parsed: 0, qp: 0, nFallback: 0, multiTel: 0, skipped: 0 };
    for (var b = 1; b < blocks.length; b++) {
      var body = blocks[b].split(/END:VCARD/i)[0];
      var bl = body.split('\n'), fn = '', fam = '', giv = '', tels = [], cell = '', qpUsed = false;
      for (var j = 0; j < bl.length; j++) {
        var line = String(bl[j] || '').replace(/^[\s\uFEFF]+|\s+$/g, '');
        if (!line) continue;
        var c = line.indexOf(':');
        if (c < 0) continue;
        var meta = line.slice(0, c).toUpperCase(), val = line.slice(c + 1);
        var csm = meta.match(/CHARSET=([^;:]+)/);
        if (/ENCODING=QUOTED-PRINTABLE/.test(meta)) { val = decodeQP(val, csm ? csm[1] : 'utf-8'); qpUsed = true; }
        val = val.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\s+/g, ' ').trim();
        var key = meta.replace(/^ITEM\d+\./, '').replace(/^[A-Z0-9\-]+\./, '').split(';')[0];
        if (key === 'FN') { if (!fn) fn = val; }
        else if (key === 'N') {
          if (!fam && !giv) { var p = val.split(';'); fam = (p[0] || '').trim(); giv = (p[1] || '').trim(); }
        } else if (key === 'TEL') {
          var dn = vcfNormTel(val);
          if (dn && tels.indexOf(dn) < 0) { tels.push(dn); if (/CELL|MOBILE|휴대/i.test(meta) && !cell) cell = dn; }
        }
      }
      stats.cards++;
      if (!fn && (fam || giv)) { fn = (fam + giv).replace(/\s+/g, ' ').trim(); stats.nFallback++; }
      fn = String(fn || '').replace(/\s+/g, ' ').trim();
      if (qpUsed) stats.qp++;
      /* 대표 번호: CELL/MOBILE 우선 → 나머지 번호 순서대로 */
      var tel = [];
      if (cell) tel.push(cell);
      for (var ti = 0; ti < tels.length; ti++) if (tel.indexOf(tels[ti]) < 0) tel.push(tels[ti]);
      if (!fn || !tel.length) { stats.skipped++; continue; }
      if (tel.length > 1) stats.multiTel++;
      records.push({ name: fn, n: normName(fn), key: baseNorm(normName(fn)), tel: tel });
    }
    stats.parsed = records.length;
    stats.parseMs = Math.round((perfNow() - t0) * 100) / 100;
    return { records: records, stats: stats };
  }

  /* ════════════════════════════════════════════════════════════════════════
     메모리 인덱스
     ════════════════════════════════════════════════════════════════════════ */
  function buildIndex(rows) {
    var out = [];
    for (var i = 0; i < (rows || []).length; i++) {
      var r = rows[i];
      if (!r || !r.name) continue;
      var tels = Array.isArray(r.tel) ? r.tel.slice() : (r.tel ? [String(r.tel)] : []);
      tels = tels.map(vcfNormTel).filter(Boolean);
      if (!tels.length) continue;
      var n = normName(r.name);
      if (!n) continue;
      out.push({ id: r.id || 0, name: String(r.name), n: n, nb: baseNorm(n), tel: tels });
    }
    CON.list = out; CON.count = out.length; CON.loadedAt = now();
    return out.length;
  }
  function loadFromIdb() {
    if (IDB.loading) return IDB.loading;
    var t0 = perfNow();
    IDB.loading = idbAll().then(function (rows) {
      buildIndex(rows);
      CON.loadMs = Math.round((perfNow() - t0) * 100) / 100;
      IDB.ready = true; IDB.failed = false;
      renderSheet();
      log('Ready', { count: CON.count, loadMs: CON.loadMs, at: now() });
      return CON.count;
    }).catch(function (e) {
      IDB.failed = true; IDB.lastErr = String((e && e.message) || e).slice(0, 120);
      IDB.ready = true;
      renderSheet();
      log('IdbFail', { err: IDB.lastErr, at: now() });
      return CON.count;
    });
    return IDB.loading;
  }
  function ensureLoaded() {
    if (IDB.ready && !IDB.loading) return Promise.resolve(CON.count);
    if (IDB.loading) return IDB.loading;
    return loadFromIdb();
  }

  /* ════════════════════════════════════════════════════════════════════════
     자연어 «OOO 전화» 인식 · 매칭 (① 내 폰 IndexedDB → ② 공개 업체 명부)
     ════════════════════════════════════════════════════════════════════════ */
  var NOISE = {};
  ['지금', '빨리', '바로', '좀', '한번', '그냥', '다시', '진짜', '정말', '혹시', '여기', '저기', '우리', '내', '제',
   '아무', '누구', '사람', '친구', '전화', '통화', '콜', '다이얼', '걸어', '걸어줘', '걸어주세요', '해줘', '해봐',
   '연결', '연결해', '연결해줘', '부탁', '부탁해', '대줘', '놔', '놓아', '레키', '렉키', '사고', '긴급', '상황', '현장'
  ].forEach(function (w) { NOISE[w] = 1; });

  function queryVariants(qn) {
    var raw = normName(qn), out = [];
    function add(x) { x = String(x || ''); if (x.length >= 2 && out.indexOf(x) < 0) out.push(x); }
    add(raw);
    var a = raw.replace(/(?:한테|에게|께|한테로|에게로|이랑|랑|와|과|로|으로|에)$/g, ''); add(a);
    var b = a.replace(/(?:님|씨|군|양)$/g, ''); add(b);
    add(b.replace(/이$/g, '')); add(a.replace(/이$/g, '')); add(raw.replace(/이$/g, ''));
    return out;
  }
  function pushSuffixCands(out, tok) {
    tok = String(tok || '').replace(/[^가-힣A-Za-z0-9]/g, '');
    if (!tok) return;
    var hi = Math.min(tok.length, 16);
    for (var i = 0; i <= hi - 2; i++) {
      var sub = tok.slice(i);
      if (sub.length >= 2 && sub.length <= 12 && out.indexOf(sub) < 0) out.push(sub);
    }
  }
  /* 문장에서 «전화/통화/콜/다이얼» 앞의 이름 후보를 뽑는다 (조사 제거 · 긴 문장 속 이름 · 성 생략 부분 매칭용 접미 후보 포함) */
  function extractNameCands(text) {
    var s = String(text || '').replace(/[?!.,~'"“”‘’…]+$/g, '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:레키야|레키|렉키야|렉키)[,，]?\s*/g, '');
    var raw = [];
    var m;
    /* ① «OOO한테/에게/께 전화» (붙여쓰기 포함) */
    m = s.match(/([가-힣A-Za-z0-9]+?)\s*(?:한테로|에게로|한테|에게|께)\s*(?:전화|통화|콜|다이얼)/);
    if (m) pushSuffixCands(raw, m[1]);
    /* ② «OOO 전화걸어» (띄어쓰기) */
    m = s.match(/([가-힣A-Za-z0-9]+)\s+(?:전화|통화|콜|다이얼)/);
    if (m) pushSuffixCands(raw, m[1]);
    /* ③ «OOO전화걸어» (붙여쓰기) */
    m = s.match(/([가-힣A-Za-z0-9]{2,})\s*전화(?:를)?\s*(?:걸어|걸어줘|걸어주세요|걸어봐|걸어라|걸게|걸게요|걸까|걸기|걸자|걸려고|걸려구|연결|해줘|해줘요|해봐|해|줘|주세요|부탁|대줘|대|놔|놓아|할래|할게|할까)/);
    if (m) pushSuffixCands(raw, m[1]);
    /* ④ «OOO랑/이랑/와/과 통화» */
    m = s.match(/([가-힣A-Za-z0-9]+)\s*(?:이랑|랑|와|과)\s*(?:전화|통화|콜|다이얼)/);
    if (m) pushSuffixCands(raw, m[1]);
    /* ⑤ «전화 걸어줘 OOO» (이름이 뒤) */
    m = s.match(/(?:전화|통화|콜|다이얼)\s*(?:를|좀|한번|한\s*번)?\s*(?:걸어|해줘|해|줘|주세요|연결|부탁|대줘)\s+([가-힣A-Za-z0-9]{2,10})\s*$/);
    if (m) pushSuffixCands(raw, m[1]);
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var nm = normName(raw[i]);
      if (nm.length < 2) continue;
      if (NOISE[nm]) continue;
      if (raw.indexOf(raw[i]) === i && out.indexOf(raw[i]) < 0) out.push(raw[i]);
    }
    return out;
  }
  /* «OOO 전화» 전화 의도인지 판별 — 의도가 아니면 null, 맞으면 {text, cands} */
  function matchCallText(text) {
    var raw = String(text || '').replace(/\s+/g, ' ').trim();
    if (!raw || raw.length > 140) return null;
    var s = raw.replace(/[?!.,~'"“”‘’…]+$/g, '').trim();
    var compact = s.replace(/\s+/g, '');
    if (!/(전화|통화|콜|다이얼|tel:)/.test(compact)) return null;
    /* 문자 보내기는 기존 경로(전화가 함께 없을 때만) */
    if (/문자|sms:/.test(compact) && !/(전화|통화|콜|다이얼|tel:)/.test(compact)) return null;
    /* «전화번호 알려줘» 같은 조회 질문은 전화 걸기가 아니다 */
    if (/전화번호/.test(compact) && !/(걸어|걸어줘|걸어주세요|걸어봐|걸게|걸까|연결해|해줘|해봐|다이얼|대줘|놔|놓아|부탁)/.test(compact)) return null;
    /* 숫자가 들어간 «번호로 전화 걸어»는 기존 번호 다이얼 경로 */
    var digitsRun = compact.match(/[0-9]{3,}/);
    if (digitsRun && !/(한테|에게|께)/.test(compact)) return null;
    var explicit = /(?:전화|통화)(?:를|을|좀|한번|한\s*번|빨리|바로|지금)?(?:걸어|걸어줘|걸어주세요|걸어봐|걸어라|걸게|걸게요|걸까|걸기|걸자|걸려고|걸려구|연결|해줘|해줘요|해봐|해|줘|주세요|부탁|대줘|대|놔|놓아|할래|할게|할까|하려고|하려구)/.test(compact)
      || /(?:전화|통화)(?:를|을|좀)?$/.test(compact)
      || /(?:콜|다이얼)(?:해줘|해|걸어|줘|할래)?$/.test(compact)
      || /tel:/.test(compact);
    if (!explicit) return null;
    var cands = extractNameCands(s);
    if (!cands.length) return null;   /* 이름 없는 «전화 걸어줘» → 기존 되묻기 경로 */
    return { text: s, cands: cands };
  }
  function scoreName(qn, c) {
    if (!qn || !c.n) return 0;
    var qb = baseNorm(qn);
    if (qn === c.n || qn === c.nb) return 100;
    if (qb === c.n || qb === c.nb) return 100;
    if (qb.length >= 2) {
      if (c.n.indexOf(qb) === 0 || (c.nb && c.nb.indexOf(qb) === 0)) return 86;
      if (c.n.length >= qb.length + 1 && c.n.slice(-qb.length) === qb) return 78;
      if (c.n.indexOf(qb) >= 0 || (c.nb && c.nb.indexOf(qb) >= 0)) return 72;
    }
    if (c.n.length >= 2 && qb.indexOf(c.n) >= 0) return 60;
    if (c.nb && c.nb.length >= 2 && qb.length >= 3 && qb.indexOf(c.nb) >= 0) return 60;
    return 0;
  }
  function matchContacts(cands) {
    var qs = [];
    (cands || []).forEach(function (c) { queryVariants(c).forEach(function (v) { if (qs.indexOf(v) < 0) qs.push(v); }); });
    if (!qs.length) return null;
    var hits = [];
    for (var i = 0; i < CON.list.length; i++) {
      var c = CON.list[i], best = 0, bq = '';
      for (var qi = 0; qi < qs.length; qi++) {
        var sc = scoreName(qs[qi], c);
        if (sc > best) { best = sc; bq = qs[qi]; }
      }
      if (best > 0) hits.push({ c: c, score: best, q: bq });
    }
    if (!hits.length) return null;
    hits.sort(function (a, b) {
      return (b.score - a.score) || (a.c.name.length - b.c.name.length) || (a.c.name < b.c.name ? -1 : (a.c.name > b.c.name ? 1 : 0));
    });
    var topScore = hits[0].score;
    var seen = {}, top = [];
    for (var k = 0; k < hits.length; k++) {
      if (hits[k].score !== topScore) break;
      var key = hits[k].c.name + '|' + hits[k].c.tel.join(',');
      if (seen[key]) continue;
      seen[key] = 1;
      top.push(hits[k]);
    }
    return { query: hits[0].q, list: top.slice(0, 8).map(function (h) {
      return { name: h.c.name, tel: h.c.tel[0], tels: h.c.tel.slice(), disp: phoneFormat(h.c.tel[0]), source: 'contact' };
    }) };
  }
  /* ② 기존 공개 업체 명부 — 이미 메모리에 있는 내장 협력 공사 + 직전 공개 조회 캐시만(네트워크 0) */
  function partnerEntries() {
    var out = [], seen = {};
    function push(name, tel, keys) {
      var nm = String(name || '').replace(/\s+/g, ' ').trim();
      var d = vcfNormTel(tel);
      if (!nm || !d) return;
      var k = nm + '|' + d;
      if (seen[k]) return; seen[k] = 1;
      var ks = [], arr = [nm].concat(keys || []);
      for (var i = 0; i < arr.length; i++) { var kn = normName(arr[i]); if (kn && ks.indexOf(kn) < 0) ks.push(kn); }
      out.push({ name: nm, tel: d, disp: phoneFormat(d), keys: ks });
    }
    try {
      var t = T();
      if (t && Array.isArray(t.RK_PARTNER_SHOPS)) {
        t.RK_PARTNER_SHOPS.forEach(function (s) { push(s.name, s.tel, s.keys || []); });
      }
    } catch (e0) {}
    try {
      var prev = window.__talkPartnerLookup;
      if (prev && Array.isArray(prev.hits)) prev.hits.forEach(function (h) { push(h.name, h.tel, [h.name]); });
    } catch (e1) {}
    return out;
  }
  function matchPartners(qs) {
    var list = partnerEntries();
    if (!list.length || !qs.length) return null;
    var hits = [];
    list.forEach(function (p) {
      var best = 0, bq = '';
      for (var qi = 0; qi < qs.length; qi++) {
        var qn = qs[qi]; if (qn.length < 2) continue;
        var qb = baseNorm(qn), sc = 0;
        for (var i = 0; i < p.keys.length; i++) {
          var k = p.keys[i], kb = baseNorm(k);
          if (!k) continue;
          if (qn === k || qb === kb) sc = Math.max(sc, 100);
          else if (k.indexOf(qb) === 0 || kb.indexOf(qb) === 0) sc = Math.max(sc, 86);
          else if (qb.length >= 2 && (k.indexOf(qb) >= 0 || kb.indexOf(qb) >= 0)) sc = Math.max(sc, 72);
        }
        if (sc > best) { best = sc; bq = qn; }
      }
      if (best > 0) hits.push({ p: p, score: best, q: bq });
    });
    if (!hits.length) return null;
    hits.sort(function (a, b) { return (b.score - a.score) || (a.p.name.length - b.p.name.length); });
    var topScore = hits[0].score;
    return { query: hits[0].q, list: hits.filter(function (h) { return h.score === topScore; }).slice(0, 8).map(function (h) {
      return { name: h.p.name, tel: h.p.tel, tels: [h.p.tel], disp: h.p.disp, source: 'public' };
    }) };
  }
  function findByText(text) {
    var cmd = matchCallText(text);
    if (!cmd) return null;
    var t0 = perfNow();
    var qs = [];
    cmd.cands.forEach(function (c) { queryVariants(c).forEach(function (v) { if (qs.indexOf(v) < 0) qs.push(v); }); });
    var cm = matchContacts(cmd.cands);
    if (cm) {
      var ms1 = Math.round((perfNow() - t0) * 100) / 100; CON.lastSearchMs = ms1;
      var kind1 = cm.list.length === 1 ? 'single' : 'multi';
      var res1 = { kind: kind1, source: 'contact', query: cm.query, list: cm.list, ms: ms1 };
      if (kind1 === 'single') { res1.name = cm.list[0].name; res1.tel = cm.list[0].tel; res1.disp = cm.list[0].disp; res1.tels = cm.list[0].tels; }
      LAST_FIND = res1; return res1;
    }
    var pm = matchPartners(qs);
    if (pm) {
      var ms2 = Math.round((perfNow() - t0) * 100) / 100; CON.lastSearchMs = ms2;
      var kind2 = pm.list.length === 1 ? 'single' : 'multi';
      var res2 = { kind: kind2, source: 'public', query: pm.query, list: pm.list, ms: ms2 };
      if (kind2 === 'single') { res2.name = pm.list[0].name; res2.tel = pm.list[0].tel; res2.disp = pm.list[0].disp; res2.tels = pm.list[0].tels; }
      LAST_FIND = res2; return res2;
    }
    var ms3 = Math.round((perfNow() - t0) * 100) / 100; CON.lastSearchMs = ms3;
    var dq = String(cmd.cands[0] || '').replace(/(?:한테|에게|께|이랑|랑|와|과|에|로|으로)$/g, '').replace(/(?:님|씨)$/g, '') || cmd.cands[0];
    var res3 = { kind: 'none', source: '', query: dq, list: [], ms: ms3, cands: cmd.cands.slice(0, 6) };
    LAST_FIND = res3; return res3;
  }
  function searchContacts(query) {
    var t0 = perfNow();
    var qs = queryVariants(query);
    var hits = [];
    for (var i = 0; i < CON.list.length; i++) {
      var c = CON.list[i], best = 0;
      for (var qi = 0; qi < qs.length; qi++) { var sc = scoreName(qs[qi], c); if (sc > best) best = sc; }
      if (best > 0) hits.push({ name: c.name, tel: c.tel, score: best });
    }
    hits.sort(function (a, b) { return b.score - a.score; });
    CON.lastSearchMs = Math.round((perfNow() - t0) * 100) / 100;
    return hits.slice(0, 20);
  }

  /* ════════════════════════════════════════════════════════════════════════
     결과 카드 DOM (※ <span> 금지 — 음성방 자막이 첫 span 을 답변으로 읽는다)
     ════════════════════════════════════════════════════════════════════════ */
  function cardDom(res, where) {
    var wrap = document.createElement('div');
    wrap.className = 'rk837-call rk837-call--' + res.kind + (where === 'room' ? ' rk837-call--room' : '');
    wrap.setAttribute('data-rk837-result', res.kind);
    wrap.setAttribute('data-rk837-source', res.source || '');
    if (res.kind === 'single') {
      var hd = document.createElement('div'); hd.className = 'rk837-cb-hd';
      var ic = document.createElement('b'); ic.className = 'rk837-cb-ic'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = '📞';
      hd.appendChild(ic);
      var who = document.createElement('div'); who.className = 'rk837-cb-who';
      var nm = document.createElement('b'); nm.className = 'rk837-cb-name'; nm.textContent = res.name;
      var num = document.createElement('i'); num.className = 'rk837-cb-num'; num.textContent = res.disp;
      who.appendChild(nm); who.appendChild(num);
      hd.appendChild(who);
      var sb = document.createElement('em'); sb.className = 'rk837-cb-src'; sb.textContent = res.source === 'public' ? '공개 업체 명부' : '내 연락처';
      hd.appendChild(sb);
      wrap.appendChild(hd);
      var a = document.createElement('a');
      a.className = 'rk837-call-btn';
      a.href = 'tel:' + res.tel;
      a.setAttribute('data-rk837-tel', res.tel);
      a.setAttribute('data-rk837-name', res.name);
      a.setAttribute('aria-label', res.name + ' ' + res.disp + ' 전화 걸기');
      a.textContent = '📞 전화 걸기';
      wrap.appendChild(a);
      if (res.tels && res.tels.length > 1) {
        var more = document.createElement('i'); more.className = 'rk837-cb-more';
        more.textContent = '저장된 번호 ' + res.tels.length + '개 · 대표번호로 연결';
        wrap.appendChild(more);
      }
    } else if (res.kind === 'multi') {
      var hd2 = document.createElement('div'); hd2.className = 'rk837-cb-hd rk837-cb-hd--multi';
      var ttl = document.createElement('b'); ttl.className = 'rk837-cb-title';
      ttl.textContent = '‘' + res.query + '’ ' + res.list.length + '명 — 누구에게 전화할까요?';
      hd2.appendChild(ttl); wrap.appendChild(hd2);
      var ul = document.createElement('div'); ul.className = 'rk837-cands';
      res.list.slice(0, where === 'room' ? 6 : 8).forEach(function (c) {
        var a2 = document.createElement('a'); a2.className = 'rk837-cand'; a2.href = 'tel:' + c.tel;
        a2.setAttribute('data-rk837-tel', c.tel); a2.setAttribute('data-rk837-name', c.name);
        a2.setAttribute('aria-label', c.name + ' ' + c.disp + ' 바로 전화');
        var b1 = document.createElement('b'); b1.className = 'rk837-cand-name'; b1.textContent = c.name;
        var n1 = document.createElement('i'); n1.className = 'rk837-cand-num'; n1.textContent = c.disp;
        var g1 = document.createElement('em'); g1.className = 'rk837-cand-go'; g1.setAttribute('aria-hidden', 'true'); g1.textContent = '📞';
        a2.appendChild(b1); a2.appendChild(n1); a2.appendChild(g1);
        ul.appendChild(a2);
      });
      wrap.appendChild(ul);
    } else {
      var ob = document.createElement('button'); ob.type = 'button'; ob.className = 'rk837-open-btn'; ob.setAttribute('data-rk837-open', '1');
      ob.textContent = '📇 내 연락처 열기';
      ob.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openSheet(); });
      wrap.appendChild(ob);
    }
    return wrap;
  }
  function resultReply(res) {
    if (res.kind === 'single') {
      if (res.source === 'public') return res.name + ' 님(' + res.disp + ') 번호로 전화를 연결할게요! 공개 업체 명부에서 찾았어요.';
      return res.name + ' 님(' + res.disp + ') 번호로 전화를 연결할게요!';
    }
    if (res.kind === 'multi') {
      return '‘' + res.query + '’ 님을 ' + res.list.length + '명 찾았어요. 누구에게 전화할까요? 번호를 누르면 바로 연결돼요.';
    }
    if (!CON.count) {
      return '연락처에서 ‘' + res.query + '’ 님을 못 찾았어요. 아직 내 폰 연락처가 비어 있어요 — ▦ 전체 › 내 연락처 (내 폰 전용)에서 .vcf 파일을 한 번만 불러와 주세요.';
    }
    return '연락처에서 ‘' + res.query + '’ 님을 못 찾았어요. 이름을 다시 확인해 주세요.';
  }

  /* ════════════════════════════════════════════════════════════════════════
     음성방(#rk816lRoom) 안 결과 카드
     ════════════════════════════════════════════════════════════════════════ */
  function roomEl() { return id('rk816lRoom'); }
  function roomActive() {
    var r = roomEl();
    return !!(r && r.classList.contains('is-on') && !r.classList.contains('is-away') && !r.classList.contains('is-away'));
  }
  function clearRoomCard() {
    var old = id('rk837RoomCard');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var r = roomEl();
    if (r) r.classList.remove('rk837-room-card-on');
  }
  function showRoomCard(res, reply) {
    var room = roomEl();
    if (!room || !room.classList.contains('is-on')) return false;
    clearRoomCard();
    var el = document.createElement('div');
    el.id = 'rk837RoomCard';
    el.className = 'rk837-rcard rk837-rcard--' + res.kind;
    el.setAttribute('data-rk837-result', res.kind);
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '연락처 전화 — ' + (res.kind === 'single' ? res.name : (res.kind === 'multi' ? res.query + ' 후보' : '못 찾음')));
    var hd = document.createElement('div'); hd.className = 'rk837-rc-hd';
    var bd = document.createElement('b'); bd.className = 'rk837-rc-badge'; bd.textContent = '📇 내 연락처' + (res.source === 'public' ? ' · 공개 업체 명부' : '');
    hd.appendChild(bd);
    var x = document.createElement('button'); x.type = 'button'; x.id = 'rk837RoomX'; x.className = 'rk837-rc-x'; x.setAttribute('aria-label', '연락처 카드 닫기'); x.textContent = '✕';
    x.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} clearRoomCard(); });
    hd.appendChild(x);
    el.appendChild(hd);
    var rep = document.createElement('p'); rep.className = 'rk837-rc-reply'; rep.textContent = reply || '';
    el.appendChild(rep);
    if (res.kind !== 'none') el.appendChild(cardDom(res, 'room'));
    room.appendChild(el);
    room.classList.add('rk837-room-card-on');
    try { if (window.__rk816lRoom && window.__rk816lRoom.cap) window.__rk816lRoom.cap('레키', [reply || '']); } catch (e1) {}
    try { window.__rk837RoomCard = { kind: res.kind, name: res.name || '', n: res.list.length, at: now() }; } catch (e2) {}
    return true;
  }

  /* ════════════════════════════════════════════════════════════════════════
     handleUserText 최상단 훅 — tryHandle
     ════════════════════════════════════════════════════════════════════════ */
  function tryHandle(text, opts) {
    var cmd = null;
    try { cmd = matchCallText(text); } catch (e0) { cmd = null; }
    if (!cmd) return null;
    return handleCallText(text, opts, cmd);
  }
  function handleCallText(text, opts, cmd) {
    var t = T();
    if (!t) return null;
    var st = t.state || {};
    opts = opts || {};
    try { if (st.rec && typeof t.stopRec === 'function') t.stopRec('cancel'); } catch (e0) {}
    try { if (st.speaking && typeof t.stopSpeak === 'function') t.stopSpeak(false); } catch (e1) {}
    if (st.busy) { try { t.addBubble('sys', '레키가 아직 답하고 있어요'); } catch (e2) {} return Promise.resolve('busy'); }
    st.contSilent = 0; st.busy = true; st.thinking = true; st.turns = (st.turns || 0) + 1;
    st.lastUserText = text; st.lastVia = opts.via || 'text';
    try { if (typeof t.noteActivity === 'function') t.noteActivity(); } catch (e3) {}
    try { if (typeof t.updateAuto === 'function') t.updateAuto(); } catch (e4) {}
    try { if (typeof t.updateRekki === 'function') t.updateRekki(); } catch (e5) {}
    try { t.addBubble('user', text); } catch (e6) {}
    /* v836 음성방 «견인 포함» 연출이 이 전화 요청을 가로채지 않게 표식 */
    try {
      var rows = qa('#bubbles .tr-msg.user .tr-bub');
      var last = rows[rows.length - 1];
      if (last) last.setAttribute('data-rk837call', '1');
    } catch (e7) {}
    try { if (Array.isArray(st.history)) st.history.push({ role: 'user', content: text }); } catch (e8) {}
    return ensureLoaded().then(function () {
      var res;
      try { res = findByText(text) || { kind: 'none', source: '', query: (cmd.cands[0] || ''), list: [], ms: 0 }; } catch (e9) { res = { kind: 'none', source: '', query: (cmd.cands[0] || ''), list: [], ms: 0 }; }
      var reply = resultReply(res);
      st.thinking = false; st.busy = false;
      var dom = cardDom(res, 'chat');
      try { t.addBubble('ai', reply, { dom: dom }); } catch (e10) {}
      try { if (Array.isArray(st.history)) { st.history.push({ role: 'assistant', content: reply }); if (st.history.length > 24) st.history = st.history.slice(-24); } } catch (e11) {}
      /* 음성방이 열려 있으면 방 안에도 같은 카드(크게) + 자막 */
      try { if (roomActive()) showRoomCard(res, reply); } catch (e12) {}
      /* 1명 일치: 모바일 브라우저 자동 tel: 시도 + 수동 1터치 fallback (테스트 opt-out: window.__rk837NoAutoDial) */
      if (res.kind === 'single') {
        var scheme = 'tel:' + res.tel;
        try { window.__rk837LastTel = scheme; window.__rk837LastDial = { tel: scheme, name: res.name, at: now() }; } catch (e13) {}
        setTimeout(function () {
          try {
            if (window.__rk837NoAutoDial) { try { window.__rk837AutoDialed = { skipped: true, tel: scheme, at: now() }; } catch (e14) {} return; }
            try { window.__rk837AutoDialed = { skipped: false, tel: scheme, at: now() }; } catch (e15) {}
            window.location.href = scheme;
          } catch (e16) {}
        }, 180);
      }
      try { window.__rk837LastResult = { kind: res.kind, source: res.source || '', name: res.name || '', tel: res.tel || '', query: res.query || '', n: res.list.length, ms: res.ms, at: now() }; } catch (e17) {}
      return 'v837-contact-call';
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     ▦ 전체 › «내 연락처 (내 폰 전용)» 타일 + 시트
     ════════════════════════════════════════════════════════════════════════ */
  function stackPush(key, closeFn) {
    var t = T(); if (!t || !t.rkStack) return -1;
    var st = t.rkStack, i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var st = t.rkStack, i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }
  /* rk-v834 와 같은 방식 — rk-v823 공개 API groups() 에만 타일 1개 추가(재빌드 리스너 중복 0) */
  function ensureAllMenuTile() {
    try {
      var r = window.__rk823;
      if (!r || typeof r.groups !== 'function') return false;
      var groups = r.groups();
      if (!groups || !groups[0] || !groups[0].items) return false;
      var items = groups[0].items, idx = -1;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].rk837) { idx = i; break; }
      var sheet = id('rk823All');
      if (idx >= 0) {
        if (!sheet || sheet.querySelector('[data-rk837tile="1"]')) return true;
      }
      if (idx < 0) {
        idx = items.length;
        items.push({ rk837: 1, ic: '📇', lb: '내 연락처 (내 폰 전용)', sub: '내 폰에만 저장 · 서버 전송 0', run: function () { openSheet(); } });
      }
      if (sheet) {
        var have = sheet.querySelector('.rk823-tile[data-rk823g="0"][data-rk823i="' + idx + '"]');
        if (have) {
          if (!have.hasAttribute('data-rk837tile')) have.setAttribute('data-rk837tile', '1');
          if (!have.getAttribute('data-rk837kind')) have.setAttribute('data-rk837kind', 'run');
        } else {
          var grp = sheet.querySelector('.rk823-grp[data-rk823grp="0"]');
          var grid = grp ? grp.querySelector('.rk823-grid') : null;
          if (grid) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'rk823-tile'; b.setAttribute('data-rk837tile', '1');
            b.setAttribute('data-rk823g', '0'); b.setAttribute('data-rk823i', String(idx)); b.setAttribute('data-rk823kind', 'run');
            b.setAttribute('aria-label', '내 연락처 (내 폰 전용) — 내 폰에만 저장 · 서버 전송 0');
            b.innerHTML = '<i class="ic" aria-hidden="true">📇</i><span class="lb">내 연락처 (내 폰 전용)</span><span class="sub">내 폰에만 저장 · 서버 전송 0</span>';
            grid.appendChild(b);
            var em = grp.querySelector('.rk823-grphd em'); if (em) em.textContent = items.length + '개';
          }
        }
      }
      log('Tile', { idx: idx, tiles: items.length, at: now() });
      return true;
    } catch (e) { return false; }
  }

  function sheetHtml() {
    return '<div class="rk837-sh-hd">'
      + '<button type="button" class="rk837-sh-back" id="rk837SheetBack" aria-label="내 연락처 닫기 — 이전 화면으로"><span class="chev" aria-hidden="true">‹</span>뒤로</button>'
      + '<div class="rk837-sh-ttl"><b>내 연락처 <small>(내 폰 전용)</small></b><em>누구나 사용 · 이 폰에서만 저장 · 서버 전송 0</em></div>'
      + '</div>'
      + '<div class="rk837-sh-body" id="rk837SheetBody">'
      + '  <div class="rk837-sh-badge" role="note"><b aria-hidden="true">🔒</b>내 폰에만 저장 · 서버 전송 0</div>'
      + '  <div class="rk837-guide" aria-label="연락처 불러오기 3단계 안내">'
      + '    <div class="rk837-gstep"><b class="num">1</b><div><b>연락처 → 내보내기(.vcf)</b><em>폰 연락처 앱에서 .vcf 파일로 내보내기</em></div></div>'
      + '    <b class="rk837-garrow" aria-hidden="true">→</b>'
      + '    <div class="rk837-gstep"><b class="num">2</b><div><b>파일 선택</b><em>아래 버튼을 눌러 .vcf 파일 고르기</em></div></div>'
      + '    <b class="rk837-garrow" aria-hidden="true">→</b>'
      + '    <div class="rk837-gstep"><b class="num">끝!</b><div><b>이름만 말하면 전화</b><em>“레키친구에게 전화”라고 말해 보세요</em></div></div>'
      + '  </div>'
      + '  <p class="rk837-guide-line" id="rk837GuideLine">1. 연락처 → 내보내기(.vcf) → 2. 파일 선택 → 끝!</p>'
      + '  <input type="file" id="rk837VcfFile" accept=".vcf,text/vcard,text/x-vcard,text/directory" hidden aria-hidden="true">'
      + '  <button type="button" class="rk837-pick" id="rk837VcfPick" aria-label="연락처 .vcf 파일 선택 — 내 폰 파일에서 고르기"><b aria-hidden="true">📂</b> .vcf 파일 선택</button>'
      + '  <div class="rk837-count-card" aria-live="polite">'
      + '    <div class="rk837-count-main"><em>저장된 연락처</em><b id="rk837Count">0</b><i>명</i></div>'
      + '    <small id="rk837CountSub">이 폰 브라우저(IndexedDB)에만 저장됨</small>'
      + '  </div>'
      + '  <div class="rk837-status" id="rk837Status" role="status" aria-live="polite"></div>'
      + '  <button type="button" class="rk837-clear" id="rk837Clear" aria-label="내 연락처 모두 비우기">내 연락처 비우기</button>'
      + '  <p class="rk837-note">저장 위치: 이 폰 브라우저의 IndexedDB · 외부(서버·클라우드·GitHub) 전송 0건 · 누구나 사용할 수 있어요</p>'
      + '</div>';
  }
  function buildSheet() {
    var el = id(SHEET_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = SHEET_ID; el.className = 'rk837-sheet'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '내 연락처 (내 폰 전용) — .vcf 불러오기 · IndexedDB 저장');
    el.setAttribute('data-rk823-noswipe', '1');
    el.innerHTML = sheetHtml();
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk837SheetBack')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeSheet(false); return; }
      if (t.closest('#rk837VcfPick')) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} pickVcf(); return; }
      if (t.closest('#rk837Clear')) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} clearContacts(); return; }
    }, true);
    var fi = q('#rk837VcfFile', el);
    if (fi) fi.addEventListener('change', function (ev) { onFilePicked(ev); });
    (document.body || document.documentElement).appendChild(el);
    return el;
  }
  function setStatus(msg, cls) {
    var s = id('rk837Status');
    if (!s) return;
    s.textContent = msg || '';
    s.className = 'rk837-status' + (cls ? (' ' + cls) : '');
  }
  function renderSheet() {
    var c = id('rk837Count');
    if (c) c.textContent = CON.count.toLocaleString('ko-KR');
    var sub = id('rk837CountSub');
    if (sub) sub.textContent = IDB.failed ? '저장소를 열지 못했어요 — 브라우저 저장 공간을 확인해 주세요'
      : (CON.count ? '이 폰 브라우저(IndexedDB)에만 저장됨 · 서버 전송 0' : '이 폰 브라우저(IndexedDB)에만 저장됨 · 아직 불러온 연락처 없음');
    var cl = id('rk837Clear');
    if (cl) cl.disabled = CON.count <= 0;
    try { window.__rk837SheetView = { count: CON.count, ready: IDB.ready, failed: IDB.failed, lastImport: LAST_IMPORT }; } catch (e0) {}
  }
  function pickVcf() {
    var i = id('rk837VcfFile');
    if (!i) return false;
    try { i.value = ''; i.click(); return true; } catch (e) { return false; }
  }
  function onFilePicked(ev) {
    var f = ev && ev.target && ev.target.files && ev.target.files[0];
    if (!f) return;
    setStatus('📂 ‘' + f.name + '’ 읽는 중…', 'is-busy');
    try {
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var txt = decodeVcfBuffer(rd.result);
          importVcfText(txt, f.name);
        } catch (err) { setStatus('파일을 읽지 못했어요: ' + String((err && err.message) || err).slice(0, 80), 'is-err'); }
      };
      rd.onerror = function () { setStatus('파일을 읽지 못했어요.', 'is-err'); };
      rd.readAsArrayBuffer(f);
    } catch (e) { setStatus('파일을 열지 못했어요: ' + String((e && e.message) || e).slice(0, 80), 'is-err'); }
  }
  function importVcfText(text, fileName) {
    var t0 = perfNow();
    setStatus('📂 .vcf 읽는 중…', 'is-busy');
    var parsed = parseVcf(text);
    if (!parsed.records.length) {
      setStatus('이름·번호를 읽지 못했어요. 연락처 앱에서 내보낸 .vcf 파일인지 확인해 주세요.', 'is-err');
      LAST_IMPORT = { count: 0, read: 0, fail: true, fileName: fileName || '', parseMs: parsed.stats.parseMs, at: now() };
      return Promise.resolve(LAST_IMPORT);
    }
    setStatus('💾 ' + parsed.records.length.toLocaleString('ko-KR') + '명 저장하는 중…', 'is-busy');
    return idbReplace(parsed.records).then(function (wr) {
      return idbAll().then(function (rows) {
        buildIndex(rows);
        var totalMs = Math.round((perfNow() - t0) * 100) / 100;
        LAST_IMPORT = {
          count: CON.count, read: parsed.stats.parsed, cards: parsed.stats.cards, qp: parsed.stats.qp, nFallback: parsed.stats.nFallback,
          multiTel: parsed.stats.multiTel, skipped: parsed.stats.skipped, parseMs: parsed.stats.parseMs, writeMs: wr.ms,
          totalMs: totalMs, fileName: fileName || '', fail: false, at: now()
        };
        setStatus('✅ ' + CON.count.toLocaleString('ko-KR') + '명 저장 완료 · 이 폰에만 저장됐어요', 'is-ok');
        renderSheet();
        try { window.__rk837Import = LAST_IMPORT; } catch (e0) {}
        return LAST_IMPORT;
      });
    }).catch(function (e) {
      LAST_IMPORT = { count: 0, fail: true, err: String((e && e.message) || e).slice(0, 120), fileName: fileName || '', at: now() };
      setStatus('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요. (' + LAST_IMPORT.err + ')', 'is-err');
      return LAST_IMPORT;
    });
  }
  function clearContacts() {
    setStatus('🧹 내 연락처를 비우는 중…', 'is-busy');
    return idbClear().then(function () {
      buildIndex([]);
      try { localStorage.removeItem(LEGACY_KEY); } catch (e0) {}
      setStatus('내 연락처를 모두 비웠어요. (0명)', 'is-ok');
      renderSheet();
      try { window.__rk837Clear = { count: 0, at: now() }; } catch (e1) {}
      return true;
    }).catch(function (e) {
      setStatus('비우지 못했어요: ' + String((e && e.message) || e).slice(0, 80), 'is-err');
      return false;
    });
  }
  function openSheet() {
    var el = buildSheet();
    if (!el.hidden) return true;
    el.hidden = false;
    renderSheet();
    try { var bd = id('rk837SheetBody'); if (bd) bd.scrollTop = 0; } catch (e0) {}
    try { if (window.__rk823 && window.__rk823.closeAll) window.__rk823.closeAll(false); } catch (e1) {}
    stackPush('rk837sheet', function () { closeSheet(true); });
    try { window.__rk837SheetOpen = { at: now(), count: CON.count }; } catch (e2) {}
    return true;
  }
  function closeSheet(byBack) {
    var el = id(SHEET_ID);
    if (!el || el.hidden) return false;
    el.hidden = true;
    if (!byBack) stackRemove('rk837sheet');
    try { window.__rk837SheetClose = { byBack: !!byBack, at: now() }; } catch (e0) {}
    return true;
  }
  function sheetIsOpen() { var el = id(SHEET_ID); return !!(el && !el.hidden); }

  /* ════════════════════════════════════════════════════════════════════════
     틱 — ▦ 전체 타일 보장 · 음성방 닫히면 카드 정리
     ════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { if (id('rk837RoomCard') && !roomActive()) clearRoomCard(); } catch (e1) {}
    try {
      if (!ensureAllMenuTile()) { if (++TILE_RETRY > 200) return; }
      else TILE_RETRY = 0;
    } catch (e2) {}
    /* 화면 모드(홈 ↔ 메뉴 전체화면)가 바뀌면 유튜브 접힘/채움 상태를 다시 맞춘다 */
    try {
      var t = T();
      if (t && t.state && t.state.view === 'youtube' && typeof t.ytSyncFold === 'function') t.ytSyncFold();
    } catch (e3) {}
  }

  function init() {
    loadFromIdb();
    ensureAllMenuTile();
    try { setInterval(tick, 250); } catch (e0) {}
    try { window.addEventListener('load', tick); } catch (e1) {}
    log('Boot', { ver: VER, at: now() });
  }

  window.__rk837 = {
    ver: VER, version: VER,
    dbName: DB_NAME, storeName: STORE,
    state: function () {
      return {
        ver: VER, count: CON.count, ready: IDB.ready, failed: IDB.failed, loading: !IDB.ready, hasDb: !!IDB.db,
        lastErr: IDB.lastErr, loadMs: CON.loadMs, loadedAt: CON.loadedAt, lastSearchMs: CON.lastSearchMs,
        lastImport: LAST_IMPORT, lastResult: window.__rk837LastResult || null, sheetOpen: sheetIsOpen(),
        sheetKey: (function () { try { return T().rkStack.map(function (x) { return x.key; }); } catch (e) { return []; } })()
      };
    },
    whenReady: function () { return ensureLoaded(); },
    reload: function () { IDB.ready = false; IDB.loading = null; return loadFromIdb(); },
    openSheet: openSheet, closeSheet: closeSheet, sheetIsOpen: sheetIsOpen,
    pickVcf: pickVcf,
    parseVcf: parseVcf, decodeVcfBuffer: decodeVcfBuffer,
    importVcfText: importVcfText, clearContacts: clearContacts,
    searchContacts: searchContacts,
    matchCallText: matchCallText, findByText: findByText, handleCallText: handleCallText, tryHandle: tryHandle,
    showRoomCard: showRoomCard, clearRoomCard: clearRoomCard,
    cardDom: cardDom,
    normName: normName, baseNorm: baseNorm, queryVariants: queryVariants,
    phoneFormat: phoneFormat
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
