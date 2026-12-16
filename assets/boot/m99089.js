/* m99089 — index.html L99089 에서 분리 (v621) */
(function () {
  'use strict';

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var FLEET = 'https://rekka-fleet.mokis6440.workers.dev';
  var LS_BOX = 'rk_docbox_v1';
  var LS_OWN = 'rk_doc_owner_v1';
  var LS_TAX = 'rk_taxme_v1';
  var LS_CARDS = 'rk_cards_v1';

  /* ── 작은 도구 ──────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9+]/g, ''); }
  function toast(t) { try { if (typeof setToast === 'function') setToast(t); } catch (e) {} }
  function won(n) { try { return Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n) + '원'; } }
  function pad2(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function dayStamp() { var d = new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function rndId(n) {
    var s = '', h = 'abcdefghijkmnpqrstuvwxyz23456789', i;
    for (i = 0; i < n; i++) s += h.charAt(Math.floor(Math.random() * h.length));
    return s;
  }
  function sub(t) { try { if (window.rkVsSub) window.rkVsSub('[ai] ' + t); } catch (e) {} }
  function speak(t) {
    try { if (typeof rkPendSay === 'function') rkPendSay(String(t).replace(/\n+/g, ' ')); else if (typeof say === 'function') say(String(t).replace(/\n+/g, ' ')); } catch (e) {}
  }
  function sayAll(t, opts) {
    opts = opts || {};
    sub(t);
    if (opts.bub !== false) {
      try {
        if (typeof addBub === 'function') {
          if (opts.enter !== false && typeof enterChat === 'function') enterChat();
          addBub('ai', t);
        }
      } catch (e) {}
    }
    speak(t);
  }
  function copyText2(txt, cb) {
    try {
      if (typeof copyText === 'function') { copyText(txt, function (ok) { try { if (cb) cb(!!ok); } catch (e) {} }); return; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.parentNode.removeChild(ta);
      toast(ok ? '복사했습니다.' : '길게 눌러 복사해 주세요.');
      if (cb) cb(ok);
    } catch (e2) { if (cb) cb(false); }
  }

  /* ── 앱이 끝낼 수 없는 지점 안내 (#90317) — 자막 + 음성 두 가지 ──────── */
  function limitNotice(reason, step, opts) {
    opts = opts || {};
    var r = String(reason || '보안·본인인증 정책');
    var s = String(step || '남은 한 단계');
    var txt = '여기까지 준비했습니다. [이유: ' + r + '] 때문에 직접 자동 완료할 수 없으니, 열린 화면에서 [' + s + ']만 별도로 진행해 주세요.';
    banner(txt, opts.action, opts.fn, opts.ms);
    sayAll(txt, { enter: opts.enter === true });
    return txt;
  }
  function banner(txt, action, fn, ms) {
    var d = $('rkd-notice');
    if (!d) {
      d = document.createElement('div');
      d.id = 'rkd-notice';
      d.className = 'rkd-notice';
      d.setAttribute('role', 'status');
      document.body.appendChild(d);
    }
    d.innerHTML = '<span class="rkd-n-ico" aria-hidden="true">!</span><span class="rkd-n-tx">' + esc(txt) + '</span>'
      + (action ? '<button type="button" class="rkd-n-go" id="rkd-notice-go">' + esc(action) + '</button>' : '')
      + '<button type="button" class="rkd-n-x" id="rkd-notice-x" aria-label="안내 닫기">×</button>';
    d.hidden = false;
    d.classList.remove('on');
    void d.offsetWidth;
    d.classList.add('on');
    var x = $('rkd-notice-x');
    if (x) x.addEventListener('click', function () { d.hidden = true; });
    var go = $('rkd-notice-go');
    if (go && fn) go.addEventListener('click', function () { try { fn(); } catch (e) {} d.hidden = true; });
    try { clearTimeout(d._t); } catch (e1) {}
    d._t = setTimeout(function () { d.hidden = true; }, ms || 14000);
  }

  /* ── 시트 열고 닫기 ─────────────────────────────────────────────────── */
  var curSheet = '';
  function sheetOpen(id) {
    var d = $(id);
    if (!d) return false;
    try { rkCloseOtherSheets ? rkCloseOtherSheets(id) : null; } catch (e) {}
    d.hidden = false;
    curSheet = id;
    try { document.body.classList.add('rkd-open'); } catch (e1) {}
    return true;
  }
  function sheetClose(id) {
    var d = $(id || curSheet);
    if (d) d.hidden = true;
    if (!id || id === curSheet) curSheet = '';
    try {
      if (!document.querySelector('.rkd-sheet:not([hidden])')) document.body.classList.remove('rkd-open');
    } catch (e) {}
  }

  /* ── 내 서류 보관함(누구나 · 비회원 로컬 · 가입자는 서버에도) ─────────── */
  function owner() {
    try {
      var v = localStorage.getItem(LS_OWN) || '';
      if (!/^[a-z0-9]{10,24}$/.test(v)) { v = rndId(16); localStorage.setItem(LS_OWN, v); }
      return v;
    } catch (e) { return ''; }
  }
  function boxLoad() {
    try { var a = JSON.parse(localStorage.getItem(LS_BOX) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function boxStore(a) {
    try { localStorage.setItem(LS_BOX, JSON.stringify(a)); return true; }
    catch (e) {
      /* 저장 공간이 찼다 — 오래된 문서의 그림부터 버리고 다시 */
      try {
        for (var i = a.length - 1; i >= 2; i--) { delete a[i].png; }
        localStorage.setItem(LS_BOX, JSON.stringify(a));
        return true;
      } catch (e2) { return false; }
    }
  }
  function boxAdd(rec) {
    var a = boxLoad();
    a.unshift(rec);
    if (a.length > 40) a = a.slice(0, 40);
    /* 그림은 최근 6건만 남긴다(폰 저장 공간 보호) */
    for (var i = 6; i < a.length; i++) { if (a[i].png) delete a[i].png; }
    boxStore(a);
    serverSave(rec);
    return rec;
  }
  function serverSave(rec) {
    var o = owner();
    if (!o) return;
    var slim = { id: rec.id, type: rec.type, at: rec.at, plate: rec.plate || '', name: rec.name || '',
                 title: rec.title || '', total: rec.total || 0, thumb: rec.thumb || '', f: rec.f || null };
    try {
      fetch(FLEET + '/api/docbox/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: o, rec: slim })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) {
          var a = boxLoad();
          for (var i = 0; i < a.length; i++) if (a[i].id === rec.id) { a[i].synced = 1; }
          boxStore(a);
        }
      })['catch'](function () {});
    } catch (e) {}
  }
  function boxDel(id) {
    var a = boxLoad().filter(function (x) { return x.id !== id; });
    boxStore(a);
    try {
      fetch(FLEET + '/api/docbox/del', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: owner(), id: id })
      })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 사진 줄이기 · dataURL ─────────────────────────────────────────── */
  function fileShrink(file, max, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var sc = Math.min(1, (max || 1400) / Math.max(img.width || 1, img.height || 1));
          var cv = document.createElement('canvas');
          cv.width = Math.max(8, Math.round((img.width || 1) * sc));
          cv.height = Math.max(8, Math.round((img.height || 1) * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.86));
        } catch (e) { cb(String(fr.result || '')); }
      };
      img.onerror = function () { cb(String(fr.result || '')); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { cb(''); };
    try { fr.readAsDataURL(file); } catch (e) { cb(''); }
  }
  function dataUrlToBlob(u) {
    var parts = String(u || '').split(',');
    if (parts.length < 2) return null;
    var mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /* ══ ① 만능 문서 만들기 ═════════════════════════════════════════════ */
  function docShell() {
    if ($('rkd-doc')) return;
    var d = document.createElement('div');
    d.className = 'rkd-sheet';
    d.id = 'rkd-doc';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '만능 문서 만들기');
    d.innerHTML = '<div class="rkd-card">'
      + '<div class="rkd-grip" aria-hidden="true"></div>'
      + '<div class="rkd-hd"><b>만능 문서 만들기</b><span>일반 고객·타사 기사도 그대로 — 관리자 장부는 잠김</span>'
      + '<button type="button" class="rkd-x" data-x="rkd-doc" aria-label="문서 창 닫기">×</button></div>'
      + '<div class="rkd-tabs" id="rkd-doc-tabs">'
      + '<button type="button" data-dt="calc">표준요금계산서</button>'
      + '<button type="button" data-dt="consent">구난동의서</button>'
      + '<button type="button" data-dt="check">사고·출동 확인서</button>'
      + '<button type="button" data-dt="box">내 서류</button>'
      + '</div>'
      + '<div class="rkd-body" id="rkd-doc-body"></div>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { if (ev.target === d) sheetClose('rkd-doc'); });
    d.querySelectorAll('[data-x]').forEach(function (b) {
      b.addEventListener('click', function () { sheetClose(b.getAttribute('data-x')); });
    });
    d.querySelectorAll('[data-dt]').forEach(function (b) {
      b.addEventListener('click', function () { docTab(b.getAttribute('data-dt')); });
    });
  }

  function docTab(t) {
    docShell();
    var box = $('rkd-doc-body');
    if (!box) return;
    var tabs = $('rkd-doc-tabs');
    if (tabs) {
      tabs.querySelectorAll('[data-dt]').forEach(function (b) {
        var on = b.getAttribute('data-dt') === t;
        b.setAttribute('data-on', on ? '1' : '0');
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    if (t === 'consent') return docConsentPaint(box);
    if (t === 'check') return docCheckPaint(box);
    if (t === 'box') return docBoxPaint(box);
    return docCalcPaint(box);
  }

  function docIntro(kind) {
    var M = {
      calc: { t: '표준요금계산서', s: '국토교통부 구난형 특수자동차 운임·요금표 그대로. 말로·타자로 채우고 사진으로도 채웁니다.' },
      consent: { t: '구난동의서', s: '차주 서명·음성 동의까지 그 자리에서 받습니다. 현장에서 바로 PNG로 남깁니다.' },
      check: { t: '범용 사고·출동 확인서', s: '견인차가 아니어도 씁니다. 사고·고장·출동 내용을 적고 서명란까지 한 장으로 만듭니다.' }
    }[kind] || {};
    return '<div class="rkd-intro"><b>' + esc(M.t) + '</b><span>' + esc(M.s) + '</span></div>';
  }

  function docCalcPaint(box) {
    box.innerHTML = docIntro('calc')
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn" data-a="calc-open">표준요금계산서 작성</button>'
      + '<button type="button" class="rkd-btn ghost" data-a="calc-img">이미지로 바로 만들기</button>'
      + '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn teal" data-a="calc-save">만들어서 내 서류에 남기기</button>'
      + '</div>'
      + '<p class="rkd-note">작성한 계산서는 <b>PNG 이미지</b>로 만들어 폰 사진첩에 저장하거나 카톡·문자로 보냅니다. '
      + '비회원도 이 폰에 보관되고, 가입자는 서버에도 남아 다른 폰에서 <b>내 서류 코드</b>로 조회할 수 있습니다.</p>';
    box.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-a');
        if (a === 'calc-open') { sheetClose('rkd-doc'); try { openCalculator(); } catch (e) { toast('계산서 창을 열지 못했습니다.'); } }
        else if (a === 'calc-img') { sheetClose('rkd-doc'); try { docImgRun('calc'); } catch (e) { toast('계산서 창을 열지 못했습니다.'); } }
        else if (a === 'calc-save') { saveCalcDoc(); }
      });
    });
  }

  function docConsentPaint(box) {
    box.innerHTML = docIntro('consent')
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn" data-a="consent-open">구난동의서 작성</button>'
      + '<button type="button" class="rkd-btn ghost" data-a="consent-img">이미지로 바로 만들기</button>'
      + '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn teal" data-a="consent-save">만들어서 내 서류에 남기기</button>'
      + '</div>'
      + '<p class="rkd-note">차주 서명(손가락) 또는 음성 동의를 받은 뒤 이미지로 만듭니다. '
      + '동의서는 분쟁 때 바로 꺼내 보실 수 있게 <b>내 서류</b>에 차량번호로 남겨 두세요.</p>';
    box.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-a');
        if (a === 'consent-open') { sheetClose('rkd-doc'); try { openConsent(); } catch (e) { toast('동의서 창을 열지 못했습니다.'); } }
        else if (a === 'consent-img') { sheetClose('rkd-doc'); try { docImgRun('consent'); } catch (e) {} }
        else if (a === 'consent-save') { saveConsentDoc(); }
      });
    });
  }

  /* ── 사고·출동 확인서 ─────────────────────────────────────────────── */
  var CHK_FIELDS = [
    ['date', '사고 일시(날짜)', 'date'],
    ['time', '시각', 'time'],
    ['place', '사고·출동 장소', 'text'],
    ['plate', '차량번호', 'text'],
    ['car', '차종(톤수)', 'text'],
    ['driver', '차주·운전자 성명', 'text'],
    ['tel', '연락처', 'tel'],
    ['acc', '사고·고장 내용', 'area'],
    ['work', '출동·작업 내용', 'area'],
    ['damage', '파손 부위', 'text'],
    ['other', '상대 차량·피해', 'text'],
    ['result', '처리 결과', 'text'],
    ['issuer', '발급자(상호·기사명)', 'text'],
    ['issuerTel', '발급자 연락처', 'tel'],
    ['memo', '비고', 'area']
  ];
  var chkPhoto = '';

  function docCheckPaint(box) {
    var now = new Date();
    var defDate = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    var defTime = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    var h = docIntro('check')
      + '<div class="rkd-gal">'
      + '<button type="button" class="rkd-btn" data-a="photo-cam">명함·현장 사진 찍기</button>'
      + '<button type="button" class="rkd-btn ghost" data-a="photo-gal">갤러리에서 고르기</button>'
      + '</div>'
      + '<input type="file" id="rkd-chk-cam" accept="image/*" capture="environment" style="display:none">'
      + '<input type="file" id="rkd-chk-gal" accept="image/*" style="display:none">'
      + '<p class="rkd-note" id="rkd-chk-photo-note">사진은 보안상 화면 버튼으로 한 번 눌러 고릅니다. 고른 사진은 레키가 읽어 빈 칸을 채웁니다.</p>'
      + '<div class="rkd-form">';
    for (var i = 0; i < CHK_FIELDS.length; i++) {
      var f = CHK_FIELDS[i], id = 'rkd-chk-' + f[0], v = '';
      if (f[0] === 'date') v = defDate;
      if (f[0] === 'time') v = defTime;
      h += '<label class="rkd-f" for="' + id + '"><span>' + esc(f[1]) + '</span>'
        + (f[2] === 'area'
          ? '<textarea id="' + id + '" rows="2" placeholder="' + esc(f[1]) + '"></textarea>'
          : '<input id="' + id + '" type="' + (f[2] === 'date' ? 'date' : (f[2] === 'time' ? 'time' : (f[2] === 'tel' ? 'tel' : 'text'))) + '" value="' + esc(v) + '" placeholder="' + esc(f[1]) + '">')
        + '</label>';
    }
    h += '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn" data-a="chk-make">이미지로 만들기(PNG)</button>'
      + '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn teal" data-a="chk-save">내 서류에 저장</button>'
      + '<button type="button" class="rkd-btn ghost" data-a="chk-link">공유 링크</button>'
      + '</div>'
      + '<p class="rkd-note">위 내용은 현장에서 확인한 사실과 같습니다 — 서명란은 종이에 출력하거나 화면에서 손가락으로 받으세요.</p>';
    box.innerHTML = h;
    var cam = $('rkd-chk-cam'), gal = $('rkd-chk-gal');
    box.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-a');
        if (a === 'photo-cam') { try { cam.value = ''; cam.click(); } catch (e0) {} }
        else if (a === 'photo-gal') { try { gal.value = ''; gal.click(); } catch (e1) {} }
        else if (a === 'chk-make') { chkMake(true, false); }
        else if (a === 'chk-save') { chkMake(true, true); }
        else if (a === 'chk-link') { chkLink(); }
      });
    });
    if (cam) cam.addEventListener('change', function () { chkPhotoPick(this); });
    if (gal) gal.addEventListener('change', function () { chkPhotoPick(this); });
  }

  function chkPhotoPick(input) {
    var f = null;
    try { f = (input.files || [])[0]; } catch (e) { f = null; }
    if (!f) return;
    var note = $('rkd-chk-photo-note');
    if (note) note.textContent = '사진을 읽는 중입니다…';
    fileShrink(f, 1400, function (u) {
      chkPhoto = u;
      if (!u) { if (note) note.textContent = '사진을 읽지 못했습니다. 직접 적어 주세요.'; return; }
      fetch(API + '/api/vision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({
          image: u, mode: 'ask', appMode: 'life',
          q: '이 사진은 렉카(긴급출동)·사고 현장 사진입니다. 차량번호, 차종(톤수), 촬영 일시, 장소, 사고·고장 내용, 작업 내용, 파손 부위를 찾아 주세요. '
            + '답은 아래 형식으로만, 각 줄에 하나씩 주세요.\n차량번호: ...\n차종: ...\n일시: ...\n장소: ...\n사고: ...\n작업: ...\n파손: ...'
        })
      }).then(function (r) { return r.json(); }).then(function (j) {
        var ans = (j && j.ok && j.result) ? String(j.result.answer || '') : '';
        if (!ans) { if (note) note.textContent = '사진을 읽지 못했습니다. 직접 적어 주세요.'; return; }
        var got = {}, hit = [];
        ans.replace(/(차량번호|차종|일시|장소|사고|작업|파손)\s*[:：]\s*([^\n]+)/g, function (m0, k, v) { got[k] = String(v).trim(); return m0; });
        function put(id, v) {
          var e = $(id);
          if (!e || !v) return;
          if (String(e.value || '').trim()) return;
          e.value = v; hit.push(id);
        }
        put('rkd-chk-plate', got['차량번호']);
        put('rkd-chk-car', got['차종']);
        put('rkd-chk-place', got['장소']);
        put('rkd-chk-acc', got['사고']);
        put('rkd-chk-work', got['작업']);
        put('rkd-chk-damage', got['파손']);
        if (got['일시']) {
          var dm = got['일시'].match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
          if (dm) { var de = $('rkd-chk-date'); if (de) de.value = dm[1] + '-' + pad2(dm[2]) + '-' + pad2(dm[3]); }
          var tm = got['일시'].match(/(\d{1,2}):(\d{2})/);
          if (tm) { var te = $('rkd-chk-time'); if (te) te.value = pad2(tm[1]) + ':' + tm[2]; }
        }
        if (note) note.textContent = hit.length ? '사진에서 ' + hit.length + '칸을 채웠습니다 — 확인하고 고쳐 주세요.' : '사진에서 확실한 값을 찾지 못했습니다. 직접 적어 주세요.';
      })['catch'](function () {
        if (note) note.textContent = '사진 판독은 인터넷이 필요합니다. 직접 적어 주세요.';
      });
    });
  }

  function chkFields() {
    var o = {}, i, f, e;
    for (i = 0; i < CHK_FIELDS.length; i++) {
      f = CHK_FIELDS[i]; e = $('rkd-chk-' + f[0]);
      o[f[0]] = e ? String(e.value || '').trim() : '';
    }
    return o;
  }
  function chkAny(f) {
    var k;
    for (k in f) if (Object.prototype.hasOwnProperty.call(f, k) && f[k] && k !== 'date' && k !== 'time') return true;
    return false;
  }

  function wrapLines(ctx, text, maxW) {
    var out = [], s = String(text == null ? '' : text).replace(/\r/g, '');
    var paras = s.split('\n'), i, j, line = '', words, w;
    for (i = 0; i < paras.length; i++) {
      if (!paras[i]) { out.push(''); continue; }
      words = paras[i].split(/\s+/);
      line = '';
      for (j = 0; j < words.length; j++) {
        w = line ? (line + ' ' + words[j]) : words[j];
        if (ctx.measureText(w).width > maxW && line) { out.push(line); line = words[j]; }
        else line = w;
        while (ctx.measureText(line).width > maxW && line.length > 1) {
          /* 한 단어가 너무 길면 글자로 자른다 */
          var cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxW) cut--;
          out.push(line.slice(0, cut)); line = line.slice(cut);
        }
      }
      if (line) out.push(line);
    }
    return out.length ? out : [''];
  }

  function chkCanvas(f) {
    var FT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    var W = 1240, H = 1754, P = 88;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0c4a6e'; x.fillRect(0, 0, W, 16);
    x.textAlign = 'center';
    x.fillStyle = '#0f172a'; x.font = '900 52px ' + FT;
    x.fillText('사고 · 출동 확인서', W / 2, 144);
    x.fillStyle = '#64748b'; x.font = '700 22px ' + FT;
    x.fillText('렉카연대 24시 앱 표준 양식 · 현장 확인용', W / 2, 186);
    x.textAlign = 'left';
    x.strokeStyle = '#0f172a'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(P, 214); x.lineTo(W - P, 214); x.stroke();
    x.font = '700 20px ' + FT; x.fillStyle = '#64748b';
    x.fillText('확인서 번호  RK-' + dayStamp() + '-' + (f.plate || '0000').replace(/\s/g, ''), P, 254);
    x.textAlign = 'right';
    x.fillText('작성 ' + stamp(), W - P, 254);
    x.textAlign = 'left';

    var y = 286, LH = 30, AW = W - P * 2;
    /* 기본 정보 표 */
    var rows = [
      ['사고 일시', (f.date || '') + ' ' + (f.time || ''), '장소', f.place || ''],
      ['차량번호', f.plate || '', '차종(톤수)', f.car || ''],
      ['차주·운전자', f.driver || '', '연락처', f.tel || ''],
      ['발급자', f.issuer || '', '연락처', f.issuerTel || '']
    ];
    var colK = 150, colV = (AW - colK * 2) / 2;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], hh = 56;
      x.fillStyle = '#f1f5f9'; x.fillRect(P, y, AW, hh);
      x.strokeStyle = '#cbd5e1'; x.lineWidth = 1;
      x.strokeRect(P, y, AW, hh);
      x.beginPath(); x.moveTo(P + colK, y); x.lineTo(P + colK, y + hh); x.stroke();
      x.beginPath(); x.moveTo(P + colK + colV, y); x.lineTo(P + colK + colV, y + hh); x.stroke();
      x.beginPath(); x.moveTo(P + colK + colV + colK, y); x.lineTo(P + colK + colV + colK, y + hh); x.stroke();
      x.font = '700 19px ' + FT; x.fillStyle = '#64748b';
      x.fillText(r[0], P + 14, y + 35);
      x.fillText(r[2], P + colK + colV + 14, y + 35);
      x.font = '900 22px ' + FT; x.fillStyle = '#0f172a';
      x.fillText(String(r[1] || '—').slice(0, 34), P + colK + 12, y + 36);
      x.fillText(String(r[3] || '—').slice(0, 34), P + colK + colV + colK + 12, y + 36);
      y += hh;
    }
    y += 26;

    /* 본문 항목 */
    var secs = [
      ['사고·고장 내용', f.acc],
      ['출동·작업 내용', f.work],
      ['파손 부위', f.damage],
      ['상대 차량·피해', f.other],
      ['처리 결과', f.result],
      ['비고', f.memo]
    ];
    for (var s = 0; s < secs.length; s++) {
      var body = String(secs[s][1] || '').trim();
      if (!body && s > 2) continue;
      x.font = '900 23px ' + FT; x.fillStyle = '#0c4a6e';
      x.fillText(secs[s][0], P, y + 24);
      y += 38;
      x.font = '700 22px ' + FT; x.fillStyle = '#1f2937';
      var lines = wrapLines(x, body || '—', AW - 24);
      if (lines.length > 7) lines = lines.slice(0, 7);
      var bh = Math.max(56, lines.length * LH + 26);
      x.strokeStyle = '#cbd5e1'; x.lineWidth = 1.4;
      x.strokeRect(P, y, AW, bh);
      for (var li = 0; li < lines.length; li++) {
        x.fillText(lines[li], P + 14, y + 34 + li * LH);
      }
      y += bh + 22;
    }

    /* 확인·서명 */
    y += 6;
    x.font = '700 21px ' + FT; x.fillStyle = '#334155';
    x.fillText('위 내용은 현장에서 확인한 사실과 같습니다.', P, y + 26);
    y += 52;
    var boxW = (AW - 30) / 2, boxH = 150;
    var names = ['차주·운전자 서명', '발급자(기사) 서명'];
    for (var b2 = 0; b2 < 2; b2++) {
      var bx = P + b2 * (boxW + 30);
      x.strokeStyle = '#94a3b8'; x.lineWidth = 1.4;
      x.strokeRect(bx, y, boxW, boxH);
      x.font = '700 18px ' + FT; x.fillStyle = '#94a3b8';
      x.fillText(names[b2], bx + 14, y + 28);
      x.font = '700 16px ' + FT;
      x.fillText('(서명 또는 인)', bx + 14, y + boxH - 16);
    }
    y += boxH + 28;
    x.font = '700 17px ' + FT; x.fillStyle = '#94a3b8';
    x.fillText('이 문서는 현장 확인용이며, 법적 효력은 당사자 서명으로 발생합니다.', P, y + 20);
    x.fillText('만든 곳 — 렉카연대 24시 앱 · 1599-4984', P, y + 46);
    x.fillStyle = '#0c4a6e'; x.fillRect(0, H - 16, W, 16);
    return cv;
  }

  function thumbOf(cv) {
    try {
      var t = document.createElement('canvas');
      var sc = 380 / Math.max(1, cv.width);
      t.width = Math.round(cv.width * sc); t.height = Math.round(cv.height * sc);
      t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
      return t.toDataURL('image/jpeg', 0.62);
    } catch (e) { return ''; }
  }

  function packOf(cv, name) {
    var url = cv.toDataURL('image/png');
    var blob = dataUrlToBlob(url);
    try {
      if (typeof quoteImgState !== 'undefined' || true) window.quoteImgState = { src: url, name: name, blob: blob };
    } catch (e) {}
    return { url: url, blob: blob, name: name };
  }

  function chkMake(preview, saveRec) {
    var f = chkFields();
    if (!chkAny(f)) { toast('차량번호나 사고·작업 내용을 먼저 적어 주세요.'); return null; }
    var cv = chkCanvas(f);
    var name = '사고출동확인서_' + (f.plate || '현장').replace(/\s/g, '') + '_' + dayStamp() + '.png';
    var pack = packOf(cv, name);
    var rec = {
      id: rndId(12), type: 'check', at: Date.now(), atText: stamp(),
      plate: f.plate || '', name: f.driver || f.issuer || '', title: '사고·출동 확인서',
      f: f, thumb: thumbOf(cv), png: pack.url
    };
    if (saveRec) {
      boxAdd(rec);
      toast('내 서류에 저장했습니다 — 차량번호로 다시 찾을 수 있습니다.');
      sayAll('확인서를 만들었습니다. 이미지는 폰 사진첩에 저장하거나, 공유 링크로 상대방에게 바로 보낼 수 있습니다.', { bub: false });
    }
    if (preview) {
      try {
        quoteImgOpen(pack.url, '아래 [내 폰에 저장]으로 사진첩에 담고, [바로 공유]로 카톡·문자·메일로 보내세요.', '사고·출동 확인서');
      } catch (e) { toast('이미지를 만들었습니다.'); }
    }
    return { rec: rec, pack: pack };
  }

  function chkLink() {
    var made = chkMake(false, false);
    if (!made) return;
    makeLink(made.rec, [{ k: 'chk', u: made.pack.url }], function (url) {
      var box = $('rkd-doc-body');
      if (box && $('rkd-chk-linkline')) $('rkd-chk-linkline').remove();
      banner('공유 링크를 만들었습니다 — 받은 사람은 앱 없이도 폰에서 바로 열어 볼 수 있습니다. ' + url, '링크 복사', function () {
        copyText2(url, function () {});
      }, 20000);
    });
  }

  /* 공개 문서 링크 — 누구나 쓸 수 있는 저장(비밀 키 없이, 그림만) */
  function makeLink(rec, imgs, cb) {
    toast('공유 링크를 만드는 중입니다…');
    try {
      fetch(FLEET + '/api/doc/pub', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: (rec.title || '문서') + ' ' + (rec.plate || ''),
          meta: { plate: rec.plate || '', at: rec.atText || '', type: rec.type || '' },
          imgs: imgs
        })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok && j.url) {
          rec.url = j.url;
          var a = boxLoad();
          for (var i = 0; i < a.length; i++) if (a[i].id === rec.id) a[i].url = j.url;
          boxStore(a);
          if (cb) cb(j.url);
        } else {
          limitNotice('문서 보관 서버가 잠시 응답하지 않았습니다', '이미지를 사진첩에 저장해 상대방에게 보내기', { action: '' });
        }
      })['catch'](function () {
        toast('지금은 링크를 만들지 못했습니다 — 이미지는 그대로 저장하실 수 있습니다.');
      });
    } catch (e) { toast('지금은 링크를 만들지 못했습니다.'); }
  }

  /* 계산서·동의서 → 내 서류에 남기기 */
  function saveCalcDoc() {
    var draft = false;
    try { draft = (typeof rkCalcHasDraft === 'function') ? !!rkCalcHasDraft() : true; } catch (e0) { draft = true; }
    if (!draft) {
      toast('계산서를 먼저 열어 차종·거리를 넣어 주세요 — 그 내용으로 이미지를 만듭니다.');
      sheetClose('rkd-doc');
      try { openCalculator(); } catch (e1) {}
      return;
    }
    var r = null;
    try { r = calcData(); } catch (e) { r = null; }
    if (!r) { toast('표준요금계산서를 먼저 열어 작성해 주세요.'); return; }
    var cv = null;
    try { cv = calcPngCanvas(); } catch (e2) { cv = null; }
    if (!cv) { toast('계산서 그림을 만들지 못했습니다 — 계산서 창에서 [이미지로 저장]을 눌러 주세요.'); return; }
    var nm = '표준요금계산서_' + (r.carNo || '') + '_' + dayStamp() + '.png';
    var pack = packOf(cv, nm);
    var rec = {
      id: rndId(12), type: 'calc', at: Date.now(), atText: stamp(),
      plate: r.carNo || '', name: '', title: '표준요금계산서', total: r.totalWithEq || r.total || 0,
      f: { carModel: r.carModel, carNo: r.carNo, route: r.route, total: r.totalWithEq || r.total || 0, stamp: r.stamp },
      thumb: thumbOf(cv), png: pack.url
    };
    boxAdd(rec);
    toast('계산서를 내 서류에 저장했습니다.');
    try { quoteImgOpen(pack.url, '내 폰에 저장하거나 바로 공유하세요. 내 서류에도 남겨 두었습니다.', '표준요금계산서'); } catch (e3) {}
  }
  function saveConsentDoc() {
    var car = '', owner = '', place = '';
    try {
      car = String((cnVal && cnVal('cn-car')) || '');
      owner = String((cnVal && cnVal('cn-owner')) || '');
      place = String((cnVal && cnVal('cn-place')) || '');
    } catch (e) {}
    if (!car && !owner) { toast('구난동의서를 먼저 열어 차량번호·차주를 적어 주세요.'); return; }
    var rec = {
      id: rndId(12), type: 'consent', at: Date.now(), atText: stamp(),
      plate: car, name: owner, title: '구난동의서',
      f: { car: car, owner: owner, place: place, date: (cnVal && cnVal('cn-date')) || '', time: (cnVal && cnVal('cn-time')) || '' },
      thumb: ''
    };
    boxAdd(rec);
    toast('동의서를 내 서류에 저장했습니다 — 차량번호로 다시 찾을 수 있습니다.');
    limitNotice('동의서 원본(서명)은 이 폰의 서류 창에 있습니다', '동의서 창에서 이미지 저장', { action: '동의서 열기', fn: function () { sheetClose('rkd-doc'); try { openConsent(); } catch (e) {} } });
  }

  /* ── 내 서류 ──────────────────────────────────────────────────────── */
  function docBoxPaint(box) {
    box.innerHTML = '<div class="rkd-intro"><b>내 서류</b><span>누구나 이 폰에 저장됩니다. 가입자는 <b>내 서류 코드</b>로 다른 폰에서도 조회합니다.</span></div>'
      + '<div class="rkd-search"><input id="rkd-box-q" type="search" placeholder="차량번호·이름·날짜로 찾기" aria-label="내 서류 찾기" value="' + esc(window._rkdBoxQ || '') + '">'
      + '<button type="button" class="rkd-btn" data-a="box-refresh">서버에서 받기</button></div>'
      + '<p class="rkd-note">내 서류 코드 <b id="rkd-box-own">' + esc(owner() || '—') + '</b> — 다른 폰에서 이 코드로 조회하실 수 있습니다. 코드는 이 폰에만 있습니다.</p>'
      + '<div class="rkd-list" id="rkd-box-list"></div>';
    var q = $('rkd-box-q');
    if (q) q.addEventListener('input', function () { boxListPaint(q.value); });
    box.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-a') === 'box-refresh') boxPull();
      });
    });
    boxListPaint(window._rkdBoxQ || '');
    try { window._rkdBoxQ = ''; } catch (e) {}
  }

  function boxMatch(rec, q) {
    if (!q) return true;
    var s = String(q).replace(/\s/g, '').toLowerCase();
    var hay = String((rec.plate || '') + (rec.name || '') + (rec.title || '') + (rec.atText || '')).replace(/\s/g, '').toLowerCase();
    return hay.indexOf(s) >= 0;
  }

  function boxListPaint(q) {
    var box = $('rkd-box-list');
    if (!box) return;
    var a = boxLoad().filter(function (r) { return boxMatch(r, q); });
    if (!a.length) {
      box.innerHTML = '<p class="rkd-empty">' + (q ? '찾는 문서가 없습니다.' : '아직 저장한 문서가 없습니다 — 계산서·동의서·확인서를 만들면 여기에 쌓입니다.') + '</p>';
      return;
    }
    var T = { calc: '표준요금계산서', consent: '구난동의서', check: '사고·출동 확인서' };
    var h = '';
    for (var i = 0; i < a.length; i++) {
      var r = a[i];
      h += '<div class="rkd-row" data-id="' + esc(r.id) + '">'
        + (r.thumb ? '<img class="rkd-th" src="' + r.thumb + '" alt="">' : '<span class="rkd-th no" aria-hidden="true">문서</span>')
        + '<div class="rkd-rtx"><b>' + esc(r.title || T[r.type] || '문서') + (r.plate ? ' · ' + esc(r.plate) : '') + '</b>'
        + '<span>' + esc(r.atText || '') + (r.total ? ' · ' + won(r.total) : '') + (r.name ? ' · ' + esc(r.name) : '') + (r.synced ? ' · 서버 보관' : '') + '</span>'
        + '<div class="rkd-racts">'
        + '<button type="button" data-r="png">PNG</button>'
        + '<button type="button" data-r="link">링크</button>'
        + '<button type="button" data-r="del">지우기</button>'
        + '</div></div></div>';
    }
    box.innerHTML = h;
    box.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', function () {
        var row = b.closest('.rkd-row');
        var id = row ? row.getAttribute('data-id') : '';
        var rec = null, all = boxLoad(), j;
        for (j = 0; j < all.length; j++) if (all[j].id === id) rec = all[j];
        if (!rec) return;
        var act = b.getAttribute('data-r');
        if (act === 'del') { boxDel(id); boxListPaint($('rkd-box-q') ? $('rkd-box-q').value : ''); toast('내 서류에서 지웠습니다.'); return; }
        if (act === 'link') {
          if (rec.url) { copyText2(rec.url, function () {}); banner('공유 링크를 복사했습니다 — 받은 사람은 앱 없이도 열어 볼 수 있습니다.'); return; }
          if (rec.png) { makeLink(rec, [{ k: rec.type || 'doc', u: rec.png }], function (u) { copyText2(u, function () {}); banner('공유 링크를 만들어 복사했습니다 — ' + u); }); return; }
          toast('이 문서는 그림이 이 폰에 없어 링크를 만들 수 없습니다. [PNG]로 다시 만들어 주세요.');
          return;
        }
        if (act === 'png') {
          if (rec.type === 'check' && rec.f) {
            var cv = chkCanvas(rec.f);
            var pack = packOf(cv, '사고출동확인서_' + (rec.plate || '') + '_' + dayStamp() + '.png');
            try { quoteImgOpen(pack.url, '다시 만든 확인서입니다 — [내 폰에 저장]으로 사진첩에 담으세요.', '사고·출동 확인서'); } catch (e) {}
            return;
          }
          if (rec.png) {
            var blob2 = dataUrlToBlob(rec.png);
            window.quoteImgState = { src: rec.png, name: (rec.title || '문서') + '_' + (rec.plate || '') + '.png', blob: blob2 };
            try { quoteImgOpen(rec.png, '저장하거나 바로 공유하세요.', rec.title || '문서'); } catch (e2) { toast('그림을 열지 못했습니다.'); }
            return;
          }
          toast('이 문서의 그림은 이 폰에 없습니다 — 서류 창에서 다시 만들어 주세요.');
        }
      });
    });
  }
  function dataUrlToCanvas(u) {
    var cv = document.createElement('canvas');
    cv.width = 8; cv.height = 8;
    return cv;
  }

  function boxPull() {
    var o = owner();
    if (!o) { toast('내 서류 코드를 만들지 못했습니다.'); return; }
    toast('서버에서 내 서류를 받는 중입니다…');
    try {
      fetch(FLEET + '/api/docbox/list?owner=' + encodeURIComponent(o), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok) { toast('서버에 보관된 서류를 받지 못했습니다.'); return; }
          var items = j.items || [], local = boxLoad(), have = {}, i;
          for (i = 0; i < local.length; i++) have[local[i].id] = 1;
          var add = 0;
          for (i = 0; i < items.length; i++) {
            if (have[items[i].id]) continue;
            var r = items[i];
            r.synced = 1;
            delete r.png;
            local.push(r); add++;
          }
          if (add) { local.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); boxStore(local); }
          boxListPaint($('rkd-box-q') ? $('rkd-box-q').value : '');
          toast(add ? ('서버에서 ' + add + '건을 더 받았습니다.') : '서버에 새로 받을 문서가 없습니다.');
        })['catch'](function () { toast('서버에 연결하지 못했습니다 — 이 폰에 있는 서류는 그대로 보입니다.'); });
    } catch (e) {}
  }

  /* ══ ② 세금계산서 발행 도우미 ═══════════════════════════════════════ */
  var TAX_FIELDS = [
    /* v655 — 실제 세금계산서 서식표 순서 그대로 */
    ['approval', '승인번호'],
    ['s-biz', '공급자 사업자등록번호'], ['s-name', '공급자 상호'], ['s-ceo', '공급자 성명'],
    ['s-addr', '공급자 사업장 주소'], ['s-biztype', '공급자 업태'], ['s-item', '공급자 종목'], ['s-email', '공급자 이메일'],
    ['b-biz', '공급받는자 사업자등록번호'], ['b-name', '공급받는자 상호'], ['b-ceo', '공급받는자 성명'],
    ['b-addr', '공급받는자 사업장 주소'], ['b-biztype', '공급받는자 업태'], ['b-item', '공급받는자 종목'], ['b-email', '공급받는자 이메일'],
    ['t-date', '작성일자'], ['t-supply', '공급연월일'], ['t-amount', '공급가액'], ['t-tax', '세액'], ['t-total', '합계금액'],
    ['p-md', '월일'], ['t-item', '품목 및 규격'], ['t-qty', '수량'], ['t-unit', '단가'],
    ['p-amount', '공급가액'], ['p-tax', '세액'], ['p-memo', '비고'],
    ['p2-md', '월일'], ['p2-item', '품목 및 규격'], ['p2-qty', '수량'], ['p2-unit', '단가'],
    ['p2-amount', '공급가액'], ['p2-tax', '세액'], ['p2-memo', '비고'],
    ['p3-md', '월일'], ['p3-item', '품목 및 규격'], ['p3-qty', '수량'], ['p3-unit', '단가'],
    ['p3-amount', '공급가액'], ['p3-tax', '세액'], ['p3-memo', '비고'],
    ['t-cash', '현금'], ['t-check', '수표'], ['t-note', '어음'], ['t-credit', '외상미수금'],
    ['t-memo', '비고'], ['staff', '담당자'], ['staff-tel', '담당자 연락처'], ['t-claim', '영수·청구']
  ];

  function isAdmin() {
    try { return String((typeof admKey === 'function' ? admKey() : '') || '') === '4984'; } catch (e) { return false; }
  }
  function myBiz() {
    try { var b = bizLoad(); if (b && b.name) return b; } catch (e) {}
    return null;
  }
  function taxDefaults() {
    var d = {};
    if (isAdmin()) {
      d['s-name'] = '렉카연대 긴급출동 서비스';
      d['s-biz'] = '348-12-03479';
      d['s-ceo'] = '목인수';
      d['s-addr'] = '경기도 안산시 상록구 정재로1길 14, 402호';
    } else {
      var b = myBiz();
      if (b) {
        d['s-name'] = b.name || '';
        d['s-biz'] = b.no || '';
        d['s-ceo'] = b.ceo || '';
        d['s-addr'] = b.addr || '';
        d['s-email'] = b.email || '';
      }
    }
    var n = new Date();
    d['t-date'] = n.getFullYear() + '-' + pad2(n.getMonth() + 1) + '-' + pad2(n.getDate());
    return d;
  }

  /* ══ v619 — 사업자등록증 사진 한 장으로 세금계산서 칸 자동 채움 ══════════
     · [사업자등록증 찍어 채우기] → 공급자(내 사업자) / 공급받는자(거래처) 중 고르고
       카메라·앨범 사진을 레키 비전(/api/vision)으로 읽어 상호·사업자등록번호·대표자·주소·이메일만 채운다.
     · 품목·수량·단가·공급가액·작성일자·비고는 절대 건드리지 않는다(이미 적은 값 그대로).
     · 읽힌 사업자 정보는 손대지 않아도 자동으로 등록된다 — 내 사업자가 비어 있으면 첫 등록증을
       내 사업자로, 번호·상호가 같은 등록증이면 내 사업자를 채우고, 다른 사업자면 거래처 목록에 들어간다.
       사용자는 부족하거나 틀린 칸만 고쳐 [내 사업자 정보 저장]을 누르면 된다. */
  var LS_BIZ_CLIENTS = 'rk_biz_clients_v1';
  var PARTY_F = {
    s: { name: 's-name', no: 's-biz', ceo: 's-ceo', addr: 's-addr', email: 's-email' },
    b: { name: 'b-name', no: 'b-biz', ceo: 'b-ceo', addr: 'b-addr', email: 'b-email' }
  };
  var taxCert = { stage: 'idle', party: '', msg: '' };

  function bizDigits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function bizNoFmt(s) {
    var d = bizDigits(s);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5);
    return String(s == null ? '' : s).trim();
  }
  function clientsLoad() {
    try { var a = JSON.parse(localStorage.getItem(LS_BIZ_CLIENTS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function clientsSave(a) {
    try { localStorage.setItem(LS_BIZ_CLIENTS, JSON.stringify(a.slice(0, 40))); return true; } catch (e) { return false; }
  }

  /* 레키가 읽은 사업자등록증 답에서 5칸만 뽑는다 — 사진에 적힌 것만, 없는 칸은 비움 */
  function taxParseCert(ans) {
    var o = { name: '', no: '', ceo: '', addr: '', email: '' };
    var map = {
      '상호': 'name', '회사명': 'name', '법인명': 'name', '법인명단체명': 'name', '업체명': 'name', '명칭': 'name', '상호명': 'name',
      '사업자등록번호': 'no', '사업자번호': 'no', '사업자등록번호10자리': 'no',
      '대표자': 'ceo', '대표': 'ceo', '대표자명': 'ceo', '성명': 'ceo',
      '주소': 'addr', '사업장주소': 'addr', '사업장소재지': 'addr', '소재지': 'addr', '사업장': 'addr',
      '이메일': 'email', '메일': 'email', '전자우편': 'email', '이메일주소': 'email'
    };
    String(ans || '').replace(/([가-힣A-Za-z()\s]{2,14})\s*[:：]\s*([^\n]+)/g, function (m0, k, v) {
      var key = map[String(k).replace(/\s+/g, '')];
      if (!key) return m0;
      var val = String(v).replace(/^[\s\-–—·•*]+|[\s\-–—·•*]+$/g, '').trim();
      if (val && !o[key]) o[key] = val;
      return m0;
    });
    o.no = bizNoFmt(o.no);
    if (o.no && !/^\d{3}-\d{2}-\d{5}$/.test(o.no)) o.no = '';
    return o;
  }
  window.rkTaxParseCert = taxParseCert;
  window.rkTaxCertPrompt = function () { return taxCertPrompt(); };

  /* 대상 칸(공급자/공급받는자)에 읽힌 값만 채운다 — 빈 값으로 덮어쓰지 않는다 */
  function taxFillCert(party, info) {
    var map = PARTY_F[party === 's' ? 's' : 'b'];
    var changed = [], keys = ['name', 'no', 'ceo', 'addr', 'email'], i;
    for (i = 0; i < keys.length; i++) {
      var k = keys[i];
      var e = $('rkd-tx-' + map[k]);
      var v = String((info && info[k]) || '').trim();
      if (!e || !v) continue;
      if (String(e.value || '').trim() !== v) changed.push(k);
      e.value = v;
    }
    try { taxSum(); } catch (e0) {}
    return changed;
  }

  /* 읽힌 사업자 정보를 저장소에 등록 — 내 사업자(bizLoad) 또는 거래처 목록 + LS_TAX 저장값 */
  function bizCertApply(info, opts) {
    opts = opts || {};
    info = info || {};
    var nm = String(info.name || '').replace(/\s+/g, ' ').trim();
    var no = bizNoFmt(info.no);
    if (no && !/^\d{3}-\d{2}-\d{5}$/.test(no)) no = '';
    var dno = bizDigits(no);
    if (!nm && !dno) return { ok: false, where: '', changed: [] };
    var mine = {};
    try { mine = bizLoad() || {}; } catch (e) { mine = {}; }
    var mineNo = bizDigits(mine.no);
    var mineNm = String(mine.name || '').replace(/\s+/g, '');
    var isMine;
    if (opts.party === 's') isMine = true;
    else if (opts.party === 'b') isMine = false;
    else if (!mineNo && !mineNm) isMine = true;                 /* 첫 등록증 = 내 사업자 */
    else if (dno && mineNo && dno === mineNo) isMine = true;    /* 같은 번호 → 내 사업자 보강 */
    else if (nm && mineNm && nm.replace(/\s+/g, '') === mineNm) isMine = true;
    else isMine = false;
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(LS_TAX) || '{}') || {}; } catch (e2) { saved = {}; }
    var changed = [];
    if (isMine) {
      var nx = {}, k;
      for (k in mine) { if (mine.hasOwnProperty(k)) nx[k] = mine[k]; }
      if (nm) { nx.name = nm; changed.push('상호'); }
      if (no) { nx.no = no; changed.push('사업자등록번호'); }
      if (info.ceo) { nx.ceo = String(info.ceo).trim(); changed.push('대표자'); }
      if (info.addr) { nx.addr = String(info.addr).trim(); changed.push('주소'); }
      if (info.email) { nx.email = String(info.email).trim(); }
      try { localStorage.setItem(BIZ_KEY, JSON.stringify(nx)); } catch (e3) {}
      if (nm) saved['s-name'] = nm;
      if (no) saved['s-biz'] = no;
      if (info.ceo) saved['s-ceo'] = String(info.ceo).trim();
      if (info.addr) saved['s-addr'] = String(info.addr).trim();
      if (info.email) saved['s-email'] = String(info.email).trim();
      try { if (typeof bizFillForm === 'function') bizFillForm(); } catch (e4) {}
      try { if (typeof calcRender === 'function') calcRender(); } catch (e5) {}
    } else {
      var cl = clientsLoad(), hit = null, i, isNew = false;
      for (i = 0; i < cl.length; i++) {
        var cn = bizDigits(cl[i] && cl[i].no);
        var cnm = String((cl[i] && cl[i].name) || '').replace(/\s+/g, '');
        if ((dno && cn && dno === cn) || (nm && cnm && nm.replace(/\s+/g, '') === cnm)) { hit = cl[i]; break; }
      }
      if (!hit) { hit = { id: rndId(10), at: 0 }; cl.unshift(hit); isNew = true; }
      if (nm) hit.name = nm;
      if (no) hit.no = no;
      if (info.ceo) hit.ceo = String(info.ceo).trim();
      if (info.addr) hit.addr = String(info.addr).trim();
      if (info.email) hit.email = String(info.email).trim();
      hit.at = Date.now(); hit.atText = stamp();
      clientsSave(cl);
      if (hit.name) saved['b-name'] = hit.name;
      if (hit.no) saved['b-biz'] = hit.no;
      if (hit.ceo) saved['b-ceo'] = hit.ceo;
      if (hit.addr) saved['b-addr'] = hit.addr;
      /* 새 거래처인데 등록증에 이메일이 없으면 앞 거래처 이메일이 남지 않게 비운다 */
      if (hit.email) saved['b-email'] = hit.email;
      else if (isNew) saved['b-email'] = '';
      ['name', 'no', 'ceo', 'addr', 'email'].forEach(function (k2) {
        if (String(info[k2] || '').trim()) changed.push({ name: '상호', no: '사업자등록번호', ceo: '대표자', addr: '주소', email: '이메일' }[k2]);
      });
    }
    try { localStorage.setItem(LS_TAX, JSON.stringify(saved)); } catch (e6) {}
    return { ok: true, where: isMine ? 'mine' : 'client', name: nm, no: no, changed: changed };
  }
  window.rkBizCertApply = bizCertApply;

  /* 사업자등록증 칸(안내 + 두 단계 버튼 + 거래처 목록) — 시트 전체를 다시 칠하지 않는다 */
  function certInner() {
    var h = '<div class="rkd-cert-hd"><svg class="rk-ico-in" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg>'
      + '사업자등록증 사진 한 장</div>'
      + '<div class="rkd-cert-tx">찍으면 <b>상호 · 사업자등록번호 · 대표자 · 주소 · 이메일</b>을 읽어 넣고, 읽은 정보는 <b>자동 등록</b>됩니다. '
      + '품목 · 수량 · 금액 · 작성일자는 그대로 둡니다.</div>';
    if (taxCert.stage === 'party') {
      h += '<div class="rkd-cert-acts"><button type="button" class="rkd-btn teal" data-a="cert-p-s">공급자(내 사업자)에 채우기</button></div>'
        + '<div class="rkd-cert-acts"><button type="button" class="rkd-btn" data-a="cert-p-b">공급받는자(거래처)에 채우기</button></div>'
        + '<div class="rkd-cert-acts"><button type="button" class="rkd-btn ghost" data-a="cert-reset">취소</button></div>';
    } else if (taxCert.stage === 'pick') {
      h += '<div class="rkd-cert-acts"><button type="button" class="rkd-btn" data-a="cert-cam">카메라로 찍기</button>'
        + '<button type="button" class="rkd-btn ghost" data-a="cert-gal">앨범에서 고르기</button></div>';
    } else {
      h += '<div class="rkd-cert-acts"><button type="button" class="rkd-btn teal" data-a="cert-start">사업자등록증 찍어 채우기</button></div>';
    }
    if (taxCert.msg) h += '<p class="rkd-cert-note">' + esc(taxCert.msg) + '</p>';
    var cl = clientsLoad();
    if (cl.length) {
      h += '<div class="rkd-cert-list">';
      for (var i = 0; i < cl.length && i < 4; i++) {
        var c = cl[i] || {};
        h += '<button type="button" class="rkd-cert-row" data-cl="' + esc(c.id || '') + '" aria-label="' + esc((c.name || '') + ' 공급받는자 칸에 넣기') + '">'
          + '<b>' + esc(c.name || '상호 없음') + '</b><span>' + esc(c.no || '') + '</span>'
          + '<span style="margin-left:auto;color:#0ea5e9;font-weight:900;">공급받는자에 넣기</span></button>';
      }
      h += '</div>';
    }
    return h;
  }
  function certPaint() {
    var host = $('rkd-cert');
    if (!host) return;
    host.innerHTML = certInner();
    certWire(host);
  }
  function taxCertRun(party, msg) {
    taxCert.party = party;
    taxCert.stage = 'pick';
    taxCert.msg = msg || '';
    certPaint();
  }
  function certWire(host) {
    if (!host) return;
    host.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-a');
        if (a === 'cert-start') { taxCert.stage = 'party'; taxCert.party = ''; taxCert.msg = '어느 칸에 넣을지 먼저 골라 주세요.'; certPaint(); }
        else if (a === 'cert-p-s') { taxCertRun('s', '공급자(내 사업자) 칸에 넣습니다 — 카메라나 앨범에서 사업자등록증을 골라 주세요.'); }
        else if (a === 'cert-p-b') { taxCertRun('b', '공급받는자(거래처) 칸에 넣습니다 — 카메라나 앨범에서 사업자등록증을 골라 주세요.'); }
        else if (a === 'cert-cam') { var i1 = $('rkd-tax-cam'); if (i1) { i1.value = ''; i1.click(); } }
        else if (a === 'cert-gal') { var i2 = $('rkd-tax-gal'); if (i2) { i2.value = ''; i2.click(); } }
        else if (a === 'cert-reset') { taxCert.stage = 'idle'; taxCert.party = ''; taxCert.msg = ''; certPaint(); }
      });
    });
    host.querySelectorAll('[data-cl]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-cl'), cl = clientsLoad(), c = null, i;
        for (i = 0; i < cl.length; i++) { if (cl[i] && cl[i].id === id) c = cl[i]; }
        if (!c) return;
        var info = { name: c.name || '', no: c.no || '', ceo: c.ceo || '', addr: c.addr || '', email: c.email || '' };
        var ch = taxFillCert('b', info);
        taxCert.party = 'b'; taxCert.stage = 'done';
        taxCert.msg = (c.name || c.no) + ' — 공급받는자 칸에 ' + ch.length + '칸을 넣었습니다. 부족한 칸만 고쳐 주세요.';
        certPaint();
        toast('거래처 정보를 공급받는자 칸에 넣었습니다 — 부족한 부분만 수정하세요.');
      });
    });
  }

  /* 사진 → 레키 비전(질문형) → 5칸만 뽑아 채우고 자동 등록 */
  function taxCertPrompt() {
    return '이 사진은 사업자등록증입니다. 사진에 적힌 그대로만 읽어 주세요. 상호, 사업자등록번호, 대표자, 주소(사업장 소재지), 이메일을 찾아 주세요. '
      + '답은 아래 형식으로만, 각 줄에 하나씩 주세요. 없는 항목은 비워 두세요.\n상호: ...\n사업자등록번호: ...\n대표자: ...\n주소: ...\n이메일: ...';
  }
  function taxCertRead(input) {
    var f = null;
    try { f = (input.files || [])[0]; } catch (e) { f = null; }
    try { input.value = ''; } catch (e0) {}
    if (!f) return;
    taxCert.msg = '사업자등록증을 읽는 중입니다…';
    certPaint();
    fileShrink(f, 1600, function (u) {
      if (!u) {
        taxCert.stage = 'pick';
        taxCert.msg = '사진을 읽지 못했습니다 — 다시 찍어 주세요.';
        certPaint();
        return;
      }
      fetch(API + '/api/vision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ image: u, mode: 'ask', appMode: 'life', q: taxCertPrompt() })
      }).then(function (r) { return r.json(); }).then(function (j) {
        var ans = (j && j.ok && j.result) ? String(j.result.answer || '') : '';
        var info = taxParseCert(ans);
        if (!info.name && !info.no) {
          taxCert.stage = 'pick';
          taxCert.msg = '사업자등록증에서 사업자 정보를 찾지 못했습니다 — 글자가 잘 보이게 다시 찍어 주세요.';
          certPaint();
          return;
        }
        taxCertDone(info);
      })['catch'](function () {
        taxCert.stage = 'pick';
        taxCert.msg = '판독은 인터넷이 필요합니다 — 연결을 확인하고 다시 찍어 주세요.';
        certPaint();
      });
    });
  }
  function taxCertDone(info) {
    var party = taxCert.party === 's' ? 's' : 'b';
    var changed = taxFillCert(party, info);
    var reg = bvCertSafe(info, party);
    taxCert.stage = 'done';
    taxCert.msg = [info.name, info.no].filter(Boolean).join(' · ')
      + (party === 's' ? ' — 공급자 칸에 ' : ' — 공급받는자 칸에 ')
      + (changed.length ? (changed.length + '칸을 채웠습니다.') : '이미 같은 값이 들어 있었습니다.')
      + '\n사업자등록증이 자동 등록됐습니다 — 부족한 부분만 수정하세요.'
      + (reg && reg.where === 'mine' ? ' (내 사업자로 저장)' : ' (거래처로 저장)');
    certPaint();
    toast('사업자등록증이 자동 등록됐습니다 — 부족한 부분만 수정하세요');
  }
  function bvCertSafe(info, party) {
    try { return bizCertApply(info, party ? { party: party } : {}); } catch (e) { return null; }
  }

  /* 카메라(만능 카메라) 판독 결과·다른 창에서 부르는 열기 */
  window.rkTaxOpenCert = function (info, party) {
    var p = (party === 's') ? 's' : 'b';
    var map = PARTY_F[p], pre = {}, keys = ['name', 'no', 'ceo', 'addr', 'email'];
    for (var i = 0; i < keys.length; i++) {
      var v = String((info && info[keys[i]]) || '').trim();
      if (v) pre[map[keys[i]]] = v;
    }
    taxCert.party = p;
    taxCert.stage = 'done';
    taxCert.msg = ([String((info && info.name) || ''), String((info && info.no) || '')].filter(Boolean).join(' · ') || '사업자등록증')
      + (p === 's' ? ' — 공급자 칸을 채웠습니다.' : ' — 공급받는자 칸을 채웠습니다.') + ' 부족한 칸만 고쳐 주세요.';
    try { if (typeof rkCamClose === 'function') rkCamClose(); } catch (e0) {}
    taxPaint(pre);
    taxShell();
    sheetOpen('rkd-tax');
    return true;
  };
  window.rkTaxCertMine = function (info) {
    var reg = bvCertSafe(info, 's');
    window.rkTaxOpenCert(info, 's');
    try { toast('사업자등록증이 자동 등록됐습니다 — 부족한 부분만 수정하세요'); } catch (e) {}
    return reg;
  };
  /* 음성 명령 "세금계산서 사업자등록증 찍어" — 칸 선택 단계로 바로 */
  window.rkTaxCertStart = function () {
    taxCert.stage = 'party';
    taxCert.party = '';
    taxCert.msg = '어느 칸에 넣을지 먼저 골라 주세요.';
    try { taxPaint(null); } catch (e) {}
    try { sheetOpen('rkd-tax'); } catch (e2) {}
    certPaint();
    return true;
  };

  function taxShell() {
    if ($('rkd-tax')) return;
    var d = document.createElement('div');
    d.className = 'rkd-sheet';
    d.id = 'rkd-tax';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '세금계산서 발행 도우미');
    d.innerHTML = '<div class="rkd-card">'
      + '<div class="rkd-grip" aria-hidden="true"></div>'
      + '<div class="rkd-hd"><b>세금계산서 발행 도우미</b><span>사업자 회원·대표님 모두 — 칸마다 복사 한 번</span>'
      + '<button type="button" class="rkd-x" data-x="rkd-tax" aria-label="세금계산서 창 닫기">×</button></div>'
      + '<div class="rkd-body" id="rkd-tax-body"></div>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { if (ev.target === d) sheetClose('rkd-tax'); });
    d.querySelectorAll('[data-x]').forEach(function (b) {
      b.addEventListener('click', function () { sheetClose(b.getAttribute('data-x')); });
    });
  }

  function taxPaint(pre) {
    taxShell();
    var box = $('rkd-tax-body');
    if (!box) return;
    var d = taxDefaults();
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(LS_TAX) || '{}') || {}; } catch (e) { saved = {}; }
    var admin = isAdmin();
    /* v655(사장님 지시) — 국세청 홈택스 전자세금계산서 표준 서식 그대로:
       공급자(빨강)·공급받는자(파랑) 8칸씩 + 거래 내역 표(작성일자·공급가액·세액·품목 줄·합계금액·현금/수표/어음/외상미수금·영수/청구) */
    function fv(id) {
      if (pre && pre[id] != null) return pre[id];
      if (saved[id] != null && saved[id] !== '') return saved[id];
      return d[id] || '';
    }
    function fld(id, label, opt) {
      opt = opt || {};
      var iid = 'rkd-tx-' + id;
      var type = opt.num ? 'number' : (opt.date ? 'date' : (opt.email ? 'email' : 'text'));
      return '<div class="rkd-txf">'
        + '<label for="' + iid + '">' + esc(label) + '</label>'
        + '<input id="' + iid + '" type="' + type + '" autocomplete="off"'
        + (opt.num ? ' inputmode="numeric"' : '')
        + ' value="' + esc(fv(id)) + '" placeholder="' + esc(label) + '" aria-label="' + esc(label) + '">'
        + '<button type="button" class="rkd-cp" data-cp="' + iid + '" aria-label="' + esc(label) + ' 복사">복사</button>'
        + '</div>';
    }
    function cell(id, label, num) {
      var iid = 'rkd-tx-' + id;
      return '<td><input id="' + iid + '" type="' + (num ? 'number' : 'text') + '" autocomplete="off"'
        + (num ? ' inputmode="numeric"' : '') + ' value="' + esc(fv(id)) + '" aria-label="' + esc(label) + '"></td>';
    }
    function inp(id, ph, type) {
      return '<input id="rkd-tx-' + id + '" type="' + (type || 'text') + '" autocomplete="off"'
        + (type === 'number' ? ' inputmode="numeric"' : '')
        + ' value="' + esc(fv(id)) + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(ph || id) + '">';
    }
    function prow(label, inner, cpIds) {
      return '<div class="txf-r"><span>' + label + '</span>' + inner
        + '<button type="button" class="txf-cp" data-cp="' + cpIds + '" aria-label="' + esc(label) + ' 복사">복사</button></div>';
    }
    function icell(id, label, num) {
      return '<td><input id="rkd-tx-' + id + '" type="' + (num ? 'number' : 'text') + '" autocomplete="off"'
        + (num ? ' inputmode="numeric"' : '') + ' value="' + esc(fv(id)) + '" aria-label="' + esc(label) + '"></td>';
    }
    var h = '<div class="rkd-intro"><b>' + (admin ? '관리자 모드 — 공급자에 렉카연대가 들어갑니다' : '내 사업자 정보로 채웁니다') + '</b>'
      + '<span>표준 세금계산서 서식 그대로 — 칸마다 직접 적고 [복사]로 홈택스에 붙여 넣습니다.</span></div>';
    h += '<div class="rkd-cert" id="rkd-cert">' + certInner() + '</div>';
    h += '<div class="txf-sheet">';
    /* ① 제목 · 승인번호 */
    h += '<div class="txf-head">'
      + '<div class="txf-title">세금계산서 <span>(공급자 보관용)</span></div>'
      + '<div class="txf-appr"><label for="rkd-tx-approval">승인번호</label>'
      + '<input id="rkd-tx-approval" type="text" autocomplete="off" value="' + esc(fv('approval')) + '" placeholder="승인번호" aria-label="승인번호"></div>'
      + '</div>';
    /* ② 공급자 (빨간 테두리) */
    h += '<div class="txf-party sup" aria-label="공급자"><div class="txf-vhdr">공급자</div><div class="txf-rows">'
      + prow('사업자등록번호', inp('s-biz', '사업자등록번호'), 's-biz')
      + prow('상호', inp('s-name', '상호'), 's-name')
      + prow('성명', inp('s-ceo', '성명'), 's-ceo')
      + prow('사업장 주소', inp('s-addr', '사업장 주소'), 's-addr')
      + prow('업태 / 종목', '<div class="txf-both">' + inp('s-biztype', '업태') + inp('s-item', '종목') + '</div>', 's-biztype,s-item')
      + prow('이메일', inp('s-email', '이메일', 'email'), 's-email')
      + '</div></div>';
    /* ③ 공급받는자 (파란 테두리) */
    h += '<div class="txf-party buy" aria-label="공급받는자"><div class="txf-vhdr">공급받는자</div><div class="txf-rows">'
      + prow('사업자등록번호', inp('b-biz', '사업자등록번호'), 'b-biz')
      + prow('상호', inp('b-name', '상호'), 'b-name')
      + prow('성명', inp('b-ceo', '성명'), 'b-ceo')
      + prow('사업장 주소', inp('b-addr', '사업장 주소'), 'b-addr')
      + prow('업태 / 종목', '<div class="txf-both">' + inp('b-biztype', '업태') + inp('b-item', '종목') + '</div>', 'b-biztype,b-item')
      + prow('이메일', inp('b-email', '이메일', 'email'), 'b-email')
      + '</div></div>';
    /* ④ 작성일자 · 공급연월일 · 공급가액 · 세액 · 합계금액 */
    h += '<div class="txf-mid">'
      + '<div class="txf-mrow tg"><span>작성일자</span><span>공급연월일</span></div>'
      + '<div class="txf-mrow tv">' + inp('t-date', '', 'date') + inp('t-supply', '', 'date') + '</div>'
      + '<div class="txf-mrow tg3"><span>공급가액</span><span>세액</span><span>합계금액</span></div>'
      + '<div class="txf-mrow tv3">' + inp('t-amount', '0', 'number') + inp('t-tax', '자동(10%)', 'number')
      + '<input id="rkd-tx-t-total" type="number" inputmode="numeric" value="' + esc(fv('t-total')) + '" aria-label="합계금액">'
      + '</div></div>';
    /* ⑤ 품목 표 — 월일 · 품목 및 규격 · 수량 · 단가 · 공급가액 · 세액 · 비고 (두 줄) */
    h += '<table class="txf-tbl" aria-label="품목 표"><thead><tr>'
      + '<th class="c1">월 일</th><th>품목 및 규격</th><th class="c3">수량</th><th class="c4">단가</th>'
      + '<th class="c5">공급가액</th><th class="c6">세액</th><th class="c7">비고</th></tr></thead><tbody>'
      + '<tr>' + icell('p-md', '월일') + icell('t-item', '품목 및 규격') + icell('t-qty', '수량', 1)
      + icell('t-unit', '단가', 1) + icell('p-amount', '공급가액', 1) + icell('p-tax', '세액', 1) + icell('p-memo', '비고') + '</tr>'
      + '<tr>' + icell('p2-md', '월일') + icell('p2-item', '품목 및 규격') + icell('p2-qty', '수량', 1)
      + icell('p2-unit', '단가', 1) + icell('p2-amount', '공급가액', 1) + icell('p2-tax', '세액', 1) + icell('p2-memo', '비고') + '</tr>'
      + '<tr>' + icell('p3-md', '월일') + icell('p3-item', '품목 및 규격') + icell('p3-qty', '수량', 1)
      + icell('p3-unit', '단가', 1) + icell('p3-amount', '공급가액', 1) + icell('p3-tax', '세액', 1) + icell('p3-memo', '비고') + '</tr>'
      + '</tbody></table>'
      + '<button type="button" class="rkd-tbl-cp" id="rkd-tbl-cp" aria-label="품목 줄을 탭으로 나눠 복사">품목 줄 그대로 복사 — 홈택스에 붙여 넣기</button>';
    /* ⑥ 합계금액 · 현금 · 수표 · 어음 · 외상미수금 */
    h += '<div class="txf-bottom">'
      + '<div class="txf-total"><span>합계금액</span><b id="rkd-tx-tot-tx">0원</b></div>'
      + '<div class="txf-pays">'
      + '<label class="txf-pay"><span>현금</span>' + inp('t-cash', '0', 'number') + '</label>'
      + '<label class="txf-pay"><span>수표</span>' + inp('t-check', '0', 'number') + '</label>'
      + '<label class="txf-pay"><span>어음</span>' + inp('t-note', '0', 'number') + '</label>'
      + '<label class="txf-pay"><span>외상미수금</span>' + inp('t-credit', '0', 'number') + '</label>'
      + '</div></div>';
    /* ⑦ 비고 · 담당자 · 영수/청구 */
    h += '<div class="txf-memo"><div class="txf-vhdr">비고</div>'
      + '<textarea id="rkd-tx-t-memo" placeholder="예) 12월 견인·구난 운임" aria-label="비고">' + esc(fv('t-memo')) + '</textarea></div>'
      + '<div class="txf-sign"><span>담당자</span>' + inp('staff', '담당자')
      + '<span>연락처</span>' + inp('staff-tel', '연락처')
      + '<div class="txf-claim-btns" id="rkd-claim">'
      + '<button type="button" data-claim="영수함" aria-pressed="false">이 금액을 영수함</button>'
      + '<button type="button" data-claim="청구함" aria-pressed="false">이 금액을 청구함</button></div></div>'
      + '<input type="hidden" id="rkd-tx-t-claim" value="' + esc(fv('t-claim')) + '">'
      + '<div class="rkd-sumline" id="rkd-tx-sum"></div>'
      + '</div>';
    h += '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn" data-a="tax-copyall">전체 복사</button>'
      + '<button type="button" class="rkd-btn teal" data-a="tax-hometax">홈택스 바로 열기</button>'
      + '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn ghost" data-a="tax-save">내 사업자 정보 저장</button>'
      + '<button type="button" class="rkd-btn ghost" data-a="tax-biz">계산서에서 금액 가져오기</button>'
      + '</div>'
      + '<input type="file" id="rkd-tax-cam" accept="image/*" capture="environment" style="display:none">'
      + '<input type="file" id="rkd-tax-gal" accept="image/*" style="display:none">'
      + (admin
        ? '<div class="rkd-btns"><button type="button" class="rkd-btn warn" data-a="tax-eden">이든에게 홈택스 입력 요청</button></div>'
        : '')
      + '<p class="rkd-note">홈택스는 보안·본인인증 정책상 외부 앱이 발행을 끝낼 수 없습니다. '
      + '금액·사업자번호는 여기서 다 준비되니, 홈택스에 붙여 넣고 <b>[발행]</b>만 눌러 주세요.</p>';
    box.innerHTML = h;
    certWire($('rkd-cert'));
    var certCam = $('rkd-tax-cam'), certGal = $('rkd-tax-gal');
    if (certCam) certCam.addEventListener('change', function () { taxCertRead(this); });
    if (certGal) certGal.addEventListener('change', function () { taxCertRead(this); });
    box.querySelectorAll('[data-cp]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ids = String(b.getAttribute('data-cp') || '').split(',');
        var vals = [];
        for (var ci2 = 0; ci2 < ids.length; ci2++) {
          var cid = ids[ci2].indexOf('rkd-tx-') === 0 ? ids[ci2] : ('rkd-tx-' + ids[ci2]);
          var ce = $(cid);
          var cv = ce ? String(ce.value || '').trim() : '';
          if (cv) vals.push(cv);
        }
        var v = vals.join(' / ');
        copyText2(v, function (ok) { toast(ok ? (v ? '복사했습니다 — ' + v : '빈 칸입니다.') : '길게 눌러 복사해 주세요.'); });
      });
    });
    box.querySelectorAll('input').forEach(function (e) { e.addEventListener('input', taxSum); });
    /* v655 — 이 금액을 [영수함]/[청구함] */
    box.querySelectorAll('[data-claim]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-claim') || '';
        var hid = $('rkd-tx-t-claim');
        var on = hid && hid.value === v;
        if (hid) hid.value = on ? '' : v;
        box.querySelectorAll('[data-claim]').forEach(function (b2) {
          var on2 = !on && b2 === b;
          b2.classList.toggle('on', on2);
          b2.setAttribute('aria-pressed', on2 ? 'true' : 'false');
        });
      });
    });
    try {
      var cl0 = fv('t-claim');
      if (cl0) {
        box.querySelectorAll('[data-claim]').forEach(function (b3) {
          var on3 = b3.getAttribute('data-claim') === cl0;
          b3.classList.toggle('on', on3);
          b3.setAttribute('aria-pressed', on3 ? 'true' : 'false');
        });
      }
    } catch (eCl) {}
    /* 품목 줄 한 번에 복사 — 탭으로 나눠 홈택스 품목 입력에 그대로 붙여 넣는다 */
    try {
      var tcp = $('rkd-tbl-cp');
      if (tcp) tcp.addEventListener('click', function () {
        var ids = ['p-md', 't-item', 'p-spec', 't-qty', 't-unit', 'p-amount', 'p-tax', 'p-memo'];
        var row = ids.map(function (k) { return taxVal(k); }).join('\t');
        copyText2(row, function (ok) { toast(ok ? '품목 줄을 복사했습니다 — 홈택스 품목 칸에 그대로 붙여 넣으세요.' : '길게 눌러 복사해 주세요.'); });
      });
    } catch (eTcp) {}
    box.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-a');
        if (a === 'tax-copyall') { copyText2(taxText(), function () { toast('홈택스에 붙여 넣을 내용을 복사했습니다.'); }); }
        else if (a === 'tax-hometax') {
          try { window.open('https://www.hometax.go.kr', '_blank', 'noopener'); } catch (e0) {}
          limitNotice('홈택스 본인인증·로그인', '로그인 뒤 [전자세금계산서 발행]에서 붙여 넣고 발행', { action: '' });
        } else if (a === 'tax-save') { taxSave(); }
        else if (a === 'tax-biz') { taxFromCalc(); }
        else if (a === 'tax-eden') { taxAskEden(); }
      });
    });
    taxSum();
  }

  function taxVal(id) { var e = $('rkd-tx-' + id); return e ? String(e.value || '').trim() : ''; }
  function taxSum() {
    /* v655 — 서식표: 품목 줄 여러 개의 공급가액을 모아 합계금액을 채운다 */
    function numOf(id) {
      var v = String(taxVal(id) || '').replace(/[,\s]/g, '');
      var n = parseInt(v, 10);
      return isFinite(n) && n > 0 ? n : 0;
    }
    var rowAmt = [], rowTax = [];
    [['t-qty', 't-unit', 'p-amount', 'p-tax'], ['p2-qty', 'p2-unit', 'p2-amount', 'p2-tax'], ['p3-qty', 'p3-unit', 'p3-amount', 'p3-tax']].forEach(function (k) {
      var q = numOf(k[0]), u = numOf(k[1]);
      var a = numOf(k[2]); if (!a) a = q * u;
      var t = numOf(k[3]); if (!t && a) t = Math.round(a * 0.1);
      if (a) { rowAmt.push(a); rowTax.push(t); }
    });
    var sumAmt = rowAmt.reduce(function (x, y) { return x + y; }, 0);
    var sumTax = rowTax.reduce(function (x, y) { return x + y; }, 0);
    var amt = numOf('t-amount') || sumAmt;
    var vat = numOf('t-tax');
    var autoVat = !vat && !sumTax;
    if (!vat) vat = sumTax || Math.round(amt * 0.1);
    var total = amt + vat;
    var totTx = $('rkd-tx-tot-tx');
    if (totTx) totTx.textContent = won(total);
    var tot = $('rkd-tx-t-total');
    if (tot && document.activeElement !== tot) { try { tot.value = total ? String(total) : ''; } catch (e0) {} }
    var box = $('rkd-tx-sum');
    if (box) {
      box.innerHTML = '<b>합계금액 ' + won(total) + '</b>'
        + '<span>공급가액 ' + won(amt) + ' · 세액 ' + won(vat) + (autoVat ? ' (10% 자동)' : '') + '</span>';
    }
  }
  function taxText() {
    var qty = parseInt(taxVal('t-qty'), 10) || 0;
    var unit = parseInt(String(taxVal('t-unit') || '').replace(/[,\s]/g, ''), 10) || 0;
    var amt = parseInt(String(taxVal('t-amount') || '').replace(/[,\s]/g, ''), 10);
    if (!(amt > 0)) amt = qty * unit;
    if (!(amt > 0)) amt = 0;
    var vat = parseInt(String(taxVal('t-tax') || '').replace(/[,\s]/g, ''), 10);
    if (!(vat >= 0)) vat = Math.round(amt * 0.1);
    var total = amt + vat;
    var L = ['[세금계산서 — 공급자 보관용]'];
    if (taxVal('approval')) L.push('승인번호: ' + taxVal('approval'));
    L.push('');
    L.push('[공급자]');
    L.push('사업자등록번호: ' + taxVal('s-biz'));
    L.push('상호: ' + taxVal('s-name'));
    L.push('성명: ' + taxVal('s-ceo'));
    L.push('사업장 주소: ' + taxVal('s-addr'));
    if (taxVal('s-biztype') || taxVal('s-item')) L.push('업태 / 종목: ' + [taxVal('s-biztype'), taxVal('s-item')].filter(Boolean).join(' / '));
    if (taxVal('s-email')) L.push('이메일: ' + taxVal('s-email'));
    L.push('');
    L.push('[공급받는자]');
    L.push('사업자등록번호: ' + taxVal('b-biz'));
    L.push('상호: ' + taxVal('b-name'));
    if (taxVal('b-ceo')) L.push('성명: ' + taxVal('b-ceo'));
    if (taxVal('b-addr')) L.push('사업장 주소: ' + taxVal('b-addr'));
    if (taxVal('b-biztype') || taxVal('b-item')) L.push('업태 / 종목: ' + [taxVal('b-biztype'), taxVal('b-item')].filter(Boolean).join(' / '));
    if (taxVal('b-email')) L.push('이메일(계산서 받을 곳): ' + taxVal('b-email'));
    L.push('');
    L.push('[작성일자] ' + (taxVal('t-date') || ''));
    if (taxVal('t-supply')) L.push('[공급연월일] ' + taxVal('t-supply'));
    L.push('');
    L.push('[품목]');
    L.push('월일\t품목 및 규격\t수량\t단가\t공급가액\t세액\t비고');
    [['p-md', 't-item', 't-qty', 't-unit', 'p-amount', 'p-tax', 'p-memo'],
     ['p2-md', 'p2-item', 'p2-qty', 'p2-unit', 'p2-amount', 'p2-tax', 'p2-memo'],
     ['p3-md', 'p3-item', 'p3-qty', 'p3-unit', 'p3-amount', 'p3-tax', 'p3-memo']].forEach(function (row) {
      var line = row.map(function (k) { return taxVal(k); });
      if (line.join('').trim()) L.push(line.join('\t'));
    });
    L.push('');
    L.push('공급가액: ' + won(amt));
    L.push('세액: ' + won(vat));
    L.push('합계금액: ' + won(total));
    if (taxVal('t-cash')) L.push('현금: ' + won(parseInt(taxVal('t-cash'), 10) || 0));
    if (taxVal('t-check')) L.push('수표: ' + won(parseInt(taxVal('t-check'), 10) || 0));
    if (taxVal('t-note')) L.push('어음: ' + won(parseInt(taxVal('t-note'), 10) || 0));
    if (taxVal('t-credit')) L.push('외상미수금: ' + won(parseInt(taxVal('t-credit'), 10) || 0));
    if (taxVal('t-claim')) L.push('이 금액을 ' + taxVal('t-claim'));
    if (taxVal('t-memo')) L.push('비고: ' + taxVal('t-memo'));
    if (taxVal('staff') || taxVal('staff-tel')) L.push('담당자: ' + [taxVal('staff'), taxVal('staff-tel')].filter(Boolean).join(' · '));
    return L.join('\n');
  }
  function taxSave() {
    var o = {};
    for (var i = 0; i < TAX_FIELDS.length; i++) o[TAX_FIELDS[i][0]] = taxVal(TAX_FIELDS[i][0]);
    try { localStorage.setItem(LS_TAX, JSON.stringify(o)); toast('내 사업자 정보를 이 폰에 저장했습니다.'); } catch (e) { toast('저장하지 못했습니다.'); }
  }
  function taxFromCalc() {
    var r = null;
    try { r = calcData(); } catch (e) { r = null; }
    if (!r) { toast('표준요금계산서를 먼저 작성해 주세요.'); return; }
    var total = Math.round(r.totalWithEq || r.total || 0);
    if (!(total > 0)) { toast('계산서 금액이 아직 없습니다.'); return; }
    var supply = Math.round(total / 1.1);
    var e1 = $('rkd-tx-t-amount'); if (e1) e1.value = String(supply);
    var eTax = $('rkd-tx-t-tax'); if (eTax) eTax.value = String(total - supply);   /* v655 — 세액 칸도 함께 */
    var e2 = $('rkd-tx-t-item');
    if (e2 && !String(e2.value || '').trim()) {
      e2.value = '견인·구난 운임' + (r.carModel ? ' (' + r.carModel + ')' : '') + (r.km ? ' 편도 ' + r.km + 'km' : '');
    }
    taxSum();
    toast('계산서 금액 ' + won(total) + '에서 공급가액 ' + won(supply) + '·부가세 ' + won(total - supply) + '로 나눠 넣었습니다.');
  }
  function taxAskEden() {
    var txt = taxText();
    var msg = '세금계산서 발행을 도와주세요. 아래 내역으로 홈택스 입력까지 진행해 주세요.\n\n' + txt;
    copyText2(msg, function () {});
    try {
      if (typeof addBub === 'function') { if (typeof enterChat === 'function') enterChat(); addBub('user', msg); }
    } catch (e) {}
    /* 이 요청은 레키(이든)에게 그대로 넘긴다 — 세금계산서 창을 다시 열지 않게 표시 */
    try {
      window._rkV603Pass = 1;
      if (typeof handleUser === 'function') handleUser(msg, false);
    } catch (e2) {}
    try { setTimeout(function () { window._rkV603Pass = 0; }, 800); } catch (e3) {}
    sayAll('이든에게 세금계산서 입력을 요청했습니다. 내역을 복사해 두었으니 대화방에서 이어서 진행합니다.', { bub: false });
    limitNotice('홈택스 최종 발행은 본인인증이 필요합니다', '이든이 준비한 내역으로 홈택스에서 [발행] 누르기', { action: '' });
  }

  /* ══ ③ 명함 찍어 연락처 저장 ════════════════════════════════════════ */
  var CARD_FIELDS = [
    ['name', '이름'], ['company', '회사'], ['title', '직책'],
    ['mobile', '휴대폰'], ['office', '사무실 전화'], ['email', '이메일'], ['addr', '주소']
  ];
  var cardPhoto = '';

  function cardShell() {
    if ($('rkd-card')) return;
    var d = document.createElement('div');
    d.className = 'rkd-sheet';
    d.id = 'rkd-card';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '명함 찍어 연락처 저장');
    d.innerHTML = '<div class="rkd-card">'
      + '<div class="rkd-grip" aria-hidden="true"></div>'
      + '<div class="rkd-hd"><b>명함 찍어 연락처 저장</b><span>찍으면 이름·회사·전화·이메일을 읽어 채웁니다</span>'
      + '<button type="button" class="rkd-x" data-x="rkd-card" aria-label="명함 창 닫기">×</button></div>'
      + '<div class="rkd-body" id="rkd-card-body"></div>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { if (ev.target === d) sheetClose('rkd-card'); });
    d.querySelectorAll('[data-x]').forEach(function (b) {
      b.addEventListener('click', function () { sheetClose(b.getAttribute('data-x')); });
    });
  }

  function cardPaint() {
    cardShell();
    var box = $('rkd-card-body');
    if (!box) return;
    var h = '<div class="rkd-intro"><b>명함 사진 한 장이면 끝</b><span>읽은 내용은 고칠 수 있고, 연락처 파일(.vcf)로 만들어 폰 주소록에 한 번에 저장합니다.</span></div>'
      + '<div class="rkd-gal">'
      + '<button type="button" class="rkd-btn" data-c="cam">명함 찍기</button>'
      + '<button type="button" class="rkd-btn ghost" data-c="gal">갤러리에서 고르기</button>'
      + '</div>'
      + '<input type="file" id="rkd-card-cam" accept="image/*" capture="environment" style="display:none">'
      + '<input type="file" id="rkd-card-gal" accept="image/*" style="display:none">'
      + '<p class="rkd-note" id="rkd-card-note">사진은 화면 버튼으로 한 번 눌러 고릅니다(보안 정책). 고른 뒤 레키가 명함을 읽습니다.</p>'
      + '<div class="rkd-form">';
    for (var i = 0; i < CARD_FIELDS.length; i++) {
      var f = CARD_FIELDS[i], id = 'rkd-cd-' + f[0];
      h += '<label class="rkd-f" for="' + id + '"><span>' + esc(f[1]) + '</span>'
        + '<div class="rkd-txrow"><input id="' + id + '" type="' + (f[0] === 'email' ? 'email' : (f[0] === 'mobile' || f[0] === 'office' ? 'tel' : 'text')) + '" placeholder="' + esc(f[1]) + '">'
        + '<button type="button" class="rkd-cp" data-cp2="' + id + '">복사</button></div></label>';
    }
    h += '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn" data-c="vcf">연락처 파일(.vcf) 만들어 저장</button>'
      + '</div>'
      + '<div class="rkd-btns">'
      + '<button type="button" class="rkd-btn teal" data-c="book">앱 명함첩에도 저장</button>'
      + '<button type="button" class="rkd-btn ghost" data-c="list">명함첩 보기</button>'
      + '</div>'
      + '<div id="rkd-card-list" class="rkd-list"></div>';
    box.innerHTML = h;
    var cam = $('rkd-card-cam'), gal = $('rkd-card-gal');
    box.querySelectorAll('[data-c]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-c');
        if (k === 'cam') { try { cam.value = ''; cam.click(); } catch (e0) {} }
        else if (k === 'gal') { try { gal.value = ''; gal.click(); } catch (e1) {} }
        else if (k === 'vcf') { cardVcf(); }
        else if (k === 'book') { cardBookAdd(); }
        else if (k === 'list') { cardListPaint(true); }
      });
    });
    box.querySelectorAll('[data-cp2]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = $(b.getAttribute('data-cp2'));
        copyText2(e ? String(e.value || '') : '', function () { toast('복사했습니다.'); });
      });
    });
    if (cam) cam.addEventListener('change', function () { cardRead(this); });
    if (gal) gal.addEventListener('change', function () { cardRead(this); });
    cardListPaint(false);
  }

  function cardRead(input) {
    var f = null;
    try { f = (input.files || [])[0]; } catch (e) { f = null; }
    if (!f) return;
    var note = $('rkd-card-note');
    if (note) note.textContent = '명함을 읽는 중입니다…';
    fileShrink(f, 1600, function (u) {
      cardPhoto = u;
      if (!u) { if (note) note.textContent = '사진을 읽지 못했습니다. 직접 적어 주세요.'; return; }
      fetch(API + '/api/vision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({
          image: u, mode: 'ask', appMode: 'life',
          q: '이 사진은 명함입니다. 이름, 회사, 직책, 휴대폰, 사무실 전화, 이메일, 주소를 찾아 주세요. '
            + '답은 아래 형식으로만, 각 줄에 하나씩 주세요. 없는 항목은 비워 두세요.\n이름: ...\n회사: ...\n직책: ...\n휴대폰: ...\n사무실: ...\n이메일: ...\n주소: ...'
        })
      }).then(function (r) { return r.json(); }).then(function (j) {
        var ans = (j && j.ok && j.result) ? String(j.result.answer || '') : '';
        if (!ans) { if (note) note.textContent = '명함을 읽지 못했습니다. 직접 적어 주세요.'; return; }
        var map = { '이름': 'name', '회사': 'company', '직책': 'title', '휴대폰': 'mobile', '사무실': 'office', '이메일': 'email', '주소': 'addr' };
        var hit = 0;
        ans.replace(/(이름|회사|직책|휴대폰|사무실|이메일|주소)\s*[:：]\s*([^\n]+)/g, function (m0, k, v) {
          var e = $('rkd-cd-' + map[k]);
          var val = String(v).trim().replace(/^[-—\s]+|[-—\s]+$/g, '');
          if (e && val && !String(e.value || '').trim()) { e.value = val; hit++; }
          return m0;
        });
        if (note) note.textContent = hit ? ('명함에서 ' + hit + '개를 읽었습니다 — 확인하고 고친 뒤 [연락처 파일]을 눌러 주세요.')
          : '명함에서 확실한 값을 찾지 못했습니다. 직접 적어 주세요.';
      })['catch'](function () {
        if (note) note.textContent = '명함 판독은 인터넷이 필요합니다. 직접 적어 주세요.';
      });
    });
  }

  function cardVal() {
    var o = {}, i;
    for (i = 0; i < CARD_FIELDS.length; i++) {
      var e = $('rkd-cd-' + CARD_FIELDS[i][0]);
      o[CARD_FIELDS[i][0]] = e ? String(e.value || '').trim() : '';
    }
    return o;
  }
  function vcard(c) {
    var L = ['BEGIN:VCARD', 'VERSION:3.0'];
    var nm = c.name || c.company || '연락처';
    L.push('N;CHARSET=UTF-8:' + nm + ';;;;');
    L.push('FN;CHARSET=UTF-8:' + nm);
    if (c.company) L.push('ORG;CHARSET=UTF-8:' + c.company + (c.title ? ';' + c.title : ''));
    else if (c.title) L.push('TITLE;CHARSET=UTF-8:' + c.title);
    if (c.mobile) L.push('TEL;TYPE=CELL:' + digits(c.mobile));
    if (c.office) L.push('TEL;TYPE=WORK,VOICE:' + digits(c.office));
    if (c.email) L.push('EMAIL;TYPE=WORK,INTERNET:' + c.email);
    if (c.addr) L.push('ADR;TYPE=WORK;CHARSET=UTF-8:;;' + c.addr.replace(/\n/g, ' ') + ';;;;');
    L.push('NOTE;CHARSET=UTF-8:렉카연대 24시 앱 명함으로 저장');
    L.push('END:VCARD');
    return L.join('\r\n');
  }
  function cardVcf() {
    var c = cardVal();
    if (!c.name && !c.mobile) { toast('이름이나 휴대폰을 먼저 적어 주세요.'); return; }
    var txt = vcard(c);
    var blob = new Blob([txt], { type: 'text/vcard;charset=utf-8' });
    var fn = (c.name || '명함') + '.vcf';
    /* 폰이 공유를 지원하면 연락처 앱으로 바로 넘긴다 */
    try {
      var file = new File([blob], fn, { type: 'text/vcard' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: fn }).then(function () {
          limitNotice('폰 주소록 보안 정책', '공유한 명함 파일을 눌러 저장', { action: '' });
        }, function () { cardDownload(blob, fn); });
        return;
      }
    } catch (e) {}
    cardDownload(blob, fn);
  }
  function cardDownload(blob, fn) {
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = fn; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (e0) {} }, 4000);
    } catch (e1) { toast('연락처 파일을 만들지 못했습니다.'); return; }
    limitNotice('폰 주소록 보안 정책', '다운로드된 ' + fn + ' 파일을 눌러 저장', { action: '' });
  }
  function cardBookAdd() {
    var c = cardVal();
    if (!c.name && !c.mobile) { toast('이름이나 휴대폰을 먼저 적어 주세요.'); return; }
    var a = [];
    try { a = JSON.parse(localStorage.getItem(LS_CARDS) || '[]'); if (!Array.isArray(a)) a = []; } catch (e) { a = []; }
    c.id = rndId(10); c.at = Date.now(); c.atText = stamp();
    a.unshift(c);
    try { localStorage.setItem(LS_CARDS, JSON.stringify(a.slice(0, 200))); } catch (e2) {}
    toast('앱 명함첩에 저장했습니다.');
    cardListPaint(true);
  }
  function cardListPaint(scroll) {
    var box = $('rkd-card-list');
    if (!box) return;
    var a = [];
    try { a = JSON.parse(localStorage.getItem(LS_CARDS) || '[]'); if (!Array.isArray(a)) a = []; } catch (e) { a = []; }
    if (!a.length) { box.innerHTML = '<p class="rkd-empty">아직 저장한 명함이 없습니다.</p>'; return; }
    var h = '<div class="rkd-sub2">명함첩 ' + a.length + '건</div>';
    for (var i = 0; i < a.length; i++) {
      var c = a[i];
      h += '<div class="rkd-row" data-cid="' + esc(c.id) + '">'
        + '<span class="rkd-th no" aria-hidden="true">명함</span>'
        + '<div class="rkd-rtx"><b>' + esc(c.name || '이름 없음') + (c.company ? ' · ' + esc(c.company) : '') + '</b>'
        + '<span>' + esc([c.title, c.mobile, c.email].filter(Boolean).join(' · ')) + '</span>'
        + '<div class="rkd-racts">'
        + '<a href="tel:' + esc(digits(c.mobile || c.office)) + '">전화</a>'
        + '<a href="sms:' + esc(digits(c.mobile || c.office)) + '">문자</a>'
        + '<button type="button" data-cr="vcf">vcf</button>'
        + '<button type="button" data-cr="del">지우기</button>'
        + '</div></div></div>';
    }
    box.innerHTML = h;
    box.querySelectorAll('[data-cr]').forEach(function (b) {
      b.addEventListener('click', function () {
        var row = b.closest('.rkd-row'), id = row ? row.getAttribute('data-cid') : '';
        var all = [];
        try { all = JSON.parse(localStorage.getItem(LS_CARDS) || '[]'); } catch (e) {}
        var c = null, j;
        for (j = 0; j < all.length; j++) if (all[j].id === id) c = all[j];
        if (!c) return;
        if (b.getAttribute('data-cr') === 'del') {
          all = all.filter(function (x) { return x.id !== id; });
          try { localStorage.setItem(LS_CARDS, JSON.stringify(all)); } catch (e2) {}
          cardListPaint(false);
          return;
        }
        var blob = new Blob([vcard(c)], { type: 'text/vcard;charset=utf-8' });
        try {
          var url = URL.createObjectURL(blob);
          var a2 = document.createElement('a');
          a2.href = url; a2.download = (c.name || '명함') + '.vcf';
          a2.style.display = 'none'; document.body.appendChild(a2); a2.click();
          setTimeout(function () { try { URL.revokeObjectURL(url); a2.remove(); } catch (e3) {} }, 4000);
          limitNotice('폰 주소록 보안 정책', '내려받은 명함 파일을 눌러 저장', { action: '' });
        } catch (e4) { toast('연락처 파일을 만들지 못했습니다.'); }
      });
    });
    if (scroll && box.scrollIntoView) { try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e5) {} }
  }

  /* ══ ④ 외부 창·다른 앱에서 돌아왔을 때 음성 세션 되살리기 (#90582) ═════════
     쿠팡·유튜브 같은 바깥 창에 갔다가 X 로 돌아오면 안드로이드가 마이크 트랙을 끊어 두기도 한다.
     돌아온 순간 세션이 살아 있었는지 기억해 두고, 죽었으면 스스로 다시 잡는다. */
  var rkVoice = { wasActive: 0, lastAt: 0, n: 0 };
  function rkVoiceMicDead() {
    var st = null;
    try { st = window.rkRtStream; } catch (e) { st = null; }
    if (!st) return true;
    var tr = [];
    try { tr = st.getAudioTracks ? st.getAudioTracks() : []; } catch (e1) { return true; }
    if (!tr.length) return true;
    for (var i = 0; i < tr.length; i++) {
      var t = tr[i];
      if (t && t.readyState === 'live' && !t.muted) return false;
    }
    return true;
  }
  function rkVoicePcDead() {
    var pc = null;
    try { pc = window.rkRtPc; } catch (e) { pc = null; }
    if (!pc) return true;
    try {
      var s = pc.connectionState || pc.iceConnectionState || '';
      return (s === 'closed' || s === 'failed' || s === 'disconnected');
    } catch (e1) { return true; }
  }
  function rkVoiceResume(tag) {
    try {
      if (document.hidden) return false;
      if (!rkVoice.wasActive && !window.rkRtActive) return false;
      if (window.rkCamIsOpen && window.rkCamIsOpen()) return false;   /* 카메라 창이 마이크를 쓰는 중 */
      if (Date.now() - rkVoice.lastAt < 1500) return false;
      var alive = !!(window.rkRtActive) && !rkVoiceMicDead() && !rkVoicePcDead();
      if (alive) return false;
      rkVoice.lastAt = Date.now();
      rkVoice.n = (rkVoice.n || 0) + 1;
      window._rkV603Resuming = 1;
      try { rkRtStop(true); } catch (e0) {}
      setTimeout(function () {
        try { rkRtStart(); } catch (e1) {}
        setTimeout(function () { try { window._rkV603Resuming = 0; } catch (e2) {} }, 4000);
      }, 420);
      banner('앱으로 돌아왔습니다 — 레키와 듣던 연결을 스스로 다시 잡고 있어요. 잠시만 기다려 주세요.', '', null, 7000);
      try { if (window.rkVsSub) window.rkVsSub('[ai] 연결을 다시 잡고 있어요…'); } catch (e3) {}
      return true;
    } catch (e) { return false; }
  }
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { rkVoice.wasActive = window.rkRtActive ? 1 : 0; return; }
      if (rkVoice.wasActive) setTimeout(function () { rkVoiceResume('vis'); }, 300);
    });
    window.addEventListener('pageshow', function () {
      if (rkVoice.wasActive) setTimeout(function () { rkVoiceResume('pageshow'); }, 360);
    });
    window.addEventListener('focus', function () {
      if (rkVoice.wasActive) setTimeout(function () { rkVoiceResume('focus'); }, 500);
    });
    document.addEventListener('resume', function () { if (rkVoice.wasActive) setTimeout(function () { rkVoiceResume('resume'); }, 400); });
    /* 보이지 않게 마이크가 끊긴 경우(통화·다른 앱)도 15초마다 살핀다 */
    setInterval(function () {
      try {
        if (document.hidden || !window.rkRtActive) return;
        if (rkVoice.wasActive && (rkVoiceMicDead() || rkVoicePcDead())) rkVoiceResume('watch');
      } catch (e) {}
    }, 15000);
  } catch (eH) {}
  window.rkVoiceResume = rkVoiceResume;

  /* ══ 열기 (다른 창·음성에서 부른다) ══════════════════════════════════ */
  window.rkDocCenter = function (tab, q) {
    docShell();
    if (q) { try { window._rkdBoxQ = String(q); } catch (e0) {} }
    sheetOpen('rkd-doc');
    docTab(tab || 'calc');
    return true;
  };
  window.rkDocCheck = function () { return window.rkDocCenter('check'); };
  window.rkTaxOpen = function (pre) {
    taxPaint(pre || null);
    /* v655(사장님 지시) — 창을 위쪽 여백 없이 상단부터 꽉 차게 열고, 스크롤은 맨 위에서 시작
       (제목 밑 사업자등록증 사진 자동입력·저장 단추가 잘리지 않게) */
    var d0 = $('rkd-tax');
    if (d0) {
      d0.classList.add('rkd-top');
      d0.style.alignItems = 'stretch';
    }
    sheetOpen('rkd-tax');
    try { var bd = $('rkd-tax-body'); if (bd) bd.scrollTop = 0; } catch (eSc0) {}
    try { var card0 = d0 ? d0.querySelector('.rkd-card') : null; if (card0) card0.scrollTop = 0; } catch (eSc1) {}
    try {
      var foc = document.activeElement;
      if (foc && foc.blur && d0 && d0.contains(foc)) foc.blur();
    } catch (eBl) {}
    return true;
  };
  window.rkCardOpen = function () {
    cardPaint();
    sheetOpen('rkd-card');
    return true;
  };
  window.rkLimitNotice = limitNotice;
  window.rkDocBoxSave = function (rec) { try { return boxAdd(rec); } catch (e) { return null; } };

  /* ══ ⓪ "라이드 청구서 쿠팡 앱 열어 줘"는 쿠팡 샵이 아니라 14번 채널 (#90571) ══
     라이드·청구·견적·정산·서류·출동·회원 중 하나라도 있는 문장에 쿠팡이 나오면
     절대 coupang.com·쿠팡 쇼핑 앱 열기를 하지 않고 내부 14번 채널(라이드·쿠팡 청구)만 연다. */
  function rkBillGuard(raw) {
    if (window._rkV603Pass) return false;
    var s = norm(raw);
    if (!s || s.length > 60) return false;
    if (!/라이드|쿠팡|청구|견적|정산/.test(s)) return false;
    /* 뭁고·방법·단가 같은 질문은 채널을 열지 않고 레키가 답하게 둔다 */
    if (/(알려|알려줘|뭐야|뭐니|뭐지|무슨|어떻게|사용법|설명|가르쳐|이용법|단가표|요금표|공제율|규칙|차이|뜻|비교|언제|누가|왜|얼마)/.test(s)) return false;
    /* 쿠팡만 단독(“쿠팡 앱 열어줘”)은 쇼핑 앱 그대로 — 청구·라이드 문맥일 때만 14번 */
    if (/쿠팡/.test(s) && !/라이드|청구|견적|정산|서류|출동|회원/.test(s)) return false;
    var act = /(열어|켜|켜줘|보여|보여줘|띄워|실행|세팅|준비|작성|만들|등록|하자|가자|시작|정산|청구서|견적서|서류|앱)/.test(s);
    if (!act) return false;
    /* 티비 창이 열려 있으면 14번 채널 명령(rkTvVoiceCmd)이 사진·세팅까지 다 처리한다 — 그쪽에 넘긴다 */
    try {
      var vs0 = document.getElementById('rk-vs');
      if (vs0 && !vs0.hidden) return false;
    } catch (eTv0) {}
    try {
      var vs = document.getElementById('rk-vs');
      if (!vs || vs.hidden) { try { if (window.rkVsOpen) rkVsOpen(); } catch (e0) {} }
    } catch (e1) {}
    setTimeout(function () {
      try { if (window.rkTvOpenBill) window.rkTvOpenBill(); } catch (e2) {}
    }, 320);
    sayAll('라이드·쿠팡 청구 14번 채널을 열었습니다. 쿠팡 쇼핑몰로는 나가지 않습니다.', { bub: false });
    return true;
  }

  /* ══ 말로 부르기 — 티비 채널 명령 뒤에 붙는다 ═══════════════════════ */
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.!?,~]/g, ''); }

  function docCmd(raw) {
    if (window._rkV603Pass) return false;
    try { if (window.rkSmartCmd && window.rkSmartCmd(raw, 'doc')) return true; } catch (eSmartD0) {}
    var s = norm(raw);
    if (!s || s.length > 60) return false;
    /* 관리자 장부·회원결재·계좌는 이 창에서 다루지 않는다 */
    if (/세금계산서|계산서발행|홈택스/.test(s)) {
      if (/(알려|뭐야|어떻게|사용법|설명|가르쳐)/.test(s) && !/(준비|만들|열어|해줘|해줘요|진행)/.test(s)) return false;
      window.rkTaxOpen(null);
      try { if (/사업자등록증|등록증/.test(s) && window.rkTaxCertStart) window.rkTaxCertStart(); } catch (eCert) {}
      sayAll('세금계산서 발행 도우미를 열었습니다. 공급자·공급받는자·품목·금액을 말하거나 적으시면 칸마다 [복사]로 홈택스에 바로 붙여 넣습니다. 사업자등록증 사진을 찍어 채울 수도 있습니다.', { bub: false });
      return true;
    }
    if (/명함/.test(s) && /(저장|찍|등록|연락처|넣|추가|만들)/.test(s)) {
      window.rkCardOpen();
      sayAll('명함 창을 열었습니다. [명함 찍기]나 [갤러리에서 고르기]를 톡 누르면 제가 이름·회사·전화·이메일을 읽어 채우고, 연락처 파일로 만들어 드립니다.', { bub: false });
      return true;
    }
    if (/명함/.test(s) && /^(명함|명함첩|명함보기|명함목록)$/.test(s)) {
      window.rkCardOpen();
      return true;
    }
    if (/(문서|서류|견적서|확인서|동의서|요금계산서|계산서)/.test(s)
      && /(만들|작성|써|열어|준비|보여|새로|뽑|출력|이미지|저장)/.test(s)) {
      var tab = 'calc';
      if (/사고|확인서|출동확인/.test(s)) tab = 'check';
      else if (/동의서/.test(s)) tab = 'consent';
      else if (/서류함|내서류|보관|조회|내역/.test(s)) tab = 'box';
      window.rkDocCenter(tab);
      sayAll(tab === 'check'
        ? '사고·출동 확인서 창을 열었습니다. 차량번호와 사고·작업 내용을 말하거나 사진으로 올리시면 제가 채워 이미지로 만들어 드립니다.'
        : (tab === 'consent' ? '구난동의서 창을 열었습니다. 차량·차주·장소를 말하거나 적으시면 서명까지 그 자리에서 받습니다.'
          : '문서 만들기 창을 열었습니다. 표준요금계산서·구난동의서·사고 확인서를 말로 채워 이미지로 만들어 드립니다.'), { bub: false });
      return true;
    }
    if (/^(내서류|서류함|문서함|내문서|서류보관함)$/.test(s)) {
      window.rkDocCenter('box');
      return true;
    }
    /* 차량번호로 내 서류 조회 (#86900) — “82가0291 서류 보여줘” */
    var mPl = String(raw).match(/(\d{2,3})\s*([가-힣])\s*(\d{4})/);
    if (mPl && /(서류|문서|동의서|계산서|확인서|기록|내역|조회|보관)/.test(s)) {
      var plate = mPl[1] + mPl[2] + mPl[3];
      window.rkDocCenter('box', plate);
      sayAll(plate + ' 로 보관된 서류를 찾습니다. 없는 문서는 서류를 만들 때 저장하시면 여기에 쌓입니다.', { bub: false });
      return true;
    }
    return false;
  }
  window.rkDocCmd = docCmd;

  /* 티비 채널 명령(음성·글)에 이어 붙인다 */
  (function hook() {
    var f = window.rkTvVoiceCmd;
    if (typeof f === 'function' && !f.__v603) {
      var w = function (raw) {
        try { if (window.rkSmartCmd && window.rkSmartCmd(raw, 'tv2')) return true; } catch (eSm1) {}
        try { if (rkBillGuard(raw)) return true; } catch (e) {}
        try { if (docCmd(raw)) return true; } catch (e1) {}
        return f.apply(this, arguments);
      };
      w.__v603 = 1;
      window.rkTvVoiceCmd = w;
    }
    var h = window.handleUser;
    if (typeof h === 'function' && !h.__v603) {
      var w2 = function (raw) {
        try { if (window.rkSmartCmd && window.rkSmartCmd(raw, 'hu')) return true; } catch (eSm2) {}
        try { if (rkBillGuard(raw)) return true; } catch (e2) {}
        try { if (docCmd(raw)) return true; } catch (e3) {}
        return h.apply(this, arguments);
      };
      w2.__v603 = 1;
      window.handleUser = w2;
    }
  })();

  window.addEventListener('load', function () { try { hook(); } catch (e) {} });
})();