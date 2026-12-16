/* m79754 — index.html L79754 에서 분리 (v621) */
var rkMediaUrls = window.rkMediaUrls || {};
var rkMediaWait = window.rkMediaWait || {};
function rkMediaIsLocal(f) { return /^(data:|idb:|blob:)/.test(String(f || '')); }
function rkMediaDb() {
  return new Promise(function (res, rej) {
    if (!window.indexedDB) { rej(new Error('no-idb')); return; }
    var rq = indexedDB.open('rk_media_v1', 1);
    rq.onupgradeneeded = function () { var db = rq.result; if (db && !db.objectStoreNames.contains('m')) db.createObjectStore('m'); };
    rq.onsuccess = function () { res(rq.result); };
    rq.onerror = function () { rej(rq.error || new Error('idb')); };
  });
}
function rkMediaPut(key, blob) {
  return rkMediaDb().then(function (db) {
    return new Promise(function (res, rej) {
      var tx = db.transaction('m', 'readwrite');
      tx.objectStore('m').put(blob, key);
      tx.oncomplete = function () { res(true); };
      tx.onerror = function () { rej(tx.error || new Error('put')); };
    });
  });
}
function rkMediaGet(key) {
  return rkMediaDb().then(function (db) {
    return new Promise(function (res, rej) {
      var tx = db.transaction('m', 'readonly');
      var rq = tx.objectStore('m').get(key);
      rq.onsuccess = function () { res(rq.result || null); };
      rq.onerror = function () { rej(rq.error || new Error('get')); };
    });
  });
}
function rkMediaResolve(ref, cb) {
  ref = String(ref || '');
  if (!/^idb:/.test(ref)) { if (cb) cb(''); return; }
  if (rkMediaUrls[ref]) { if (cb) cb(rkMediaUrls[ref]); return; }
  if (rkMediaWait[ref]) { if (cb) rkMediaWait[ref].push(cb); return; }
  rkMediaWait[ref] = cb ? [cb] : [];
  var done = function (url) {
    if (url) rkMediaUrls[ref] = url;
    var list = rkMediaWait[ref] || []; delete rkMediaWait[ref];
    for (var i = 0; i < list.length; i++) { try { list[i](url); } catch (e) {} }
  };
  rkMediaGet(ref.replace(/^idb:/, '')).then(function (blob) {
    done(blob ? URL.createObjectURL(blob) : '');
  })['catch'](function () { done(''); });
}
function rkMediaResolveAll() {
  var ads = rkAdsMerge();
  for (var i = 0; i < ads.length; i++) {
    var s = rkAdSlots(ads[i]);
    for (var k = 0; k < s.length; k++) if (/^idb:/.test(s[k]) && !rkMediaUrls[s[k]]) rkMediaResolve(s[k], null);
  }
}
function rkMediaProbe(file) {
  return new Promise(function (res) {
    var url = '', v = null, done = false;
    var finish = function (d) {
      if (done) return; done = true;
      try { if (v) { v.removeAttribute('src'); v.load(); } } catch (e0) {}
      try { URL.revokeObjectURL(url); } catch (e1) {}
      res(isFinite(d) ? d : 0);
    };
    try { url = URL.createObjectURL(file); } catch (e2) { finish(0); return; }
    v = document.createElement('video');
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = function () { finish(v.duration); };
    v.onerror = function () { finish(0); };
    setTimeout(function () { finish(v ? v.duration : 0); }, 5000);
    try { v.src = url; } catch (e3) { finish(0); }
  });
}
function rkMediaStore(file) {
  var key = 'ad' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return rkMediaPut(key, file).then(function () { return 'idb:' + key; })['catch'](function () {
    if (file.size <= 500 * 1024) {
      return new Promise(function (res) {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result || '')); };
        fr.onerror = function () { res(''); };
        fr.readAsDataURL(file);
      });
    }
    try { return URL.createObjectURL(file); } catch (e) { return ''; }
  });
}
function rkAdsPostable(list) {
  var out = [], i, k;
  for (i = 0; i < (list || []).length; i++) {
    var a = list[i], o = {};
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = a[k];
    var sl = rkAdSlots(o).map(function (s) { return rkMediaIsLocal(s) ? '' : s; });
    o.slots = sl;
    o.video = rkMediaIsLocal(o.video) ? (sl[rkAdPickN(o) - 1] || sl[0] || '') : o.video;
    out.push(o);
  }
  return out;
}
var rkAdRotT = 0;
function rkAdRotStop() { if (rkAdRotT) { try { clearInterval(rkAdRotT); } catch (e) {} rkAdRotT = 0; } }
function rkAdRotNext(ad, from) {
  var s = rkAdSlots(ad), n = parseInt(from, 10) || 1, k;
  for (k = 1; k <= s.length; k++) {
    var j = (n + k - 1) % s.length + 1;
    if (s[j - 1]) return j;
  }
  return n;
}
function rkAdRotStart(ad) {
  rkAdRotStop();
  if (!ad || ad.base || rkAdMode(ad) !== 'auto') return;
  var live = rkAdSlots(ad).filter(Boolean);
  if (live.length < 2) return;
  var cur = rkAdPickN(ad);
  rkAdRotT = setInterval(function () {
    if (!rkAd.on || String(rkAd.id) !== String(ad.id)) { rkAdRotStop(); return; }
    cur = rkAdRotNext(ad, cur);
    var clone = {}, k;
    for (k in ad) if (Object.prototype.hasOwnProperty.call(ad, k)) clone[k] = ad[k];
    clone.pick = cur;
    rkAd.noRot = 1;
    rkAd.sound = 0;                   /* v552 — 15초 자동 순환은 조용히 */
    try { rkAdPlay(clone); } catch (e) {}
    rkAd.noRot = 0;
  }, 15000);
}
var rkOwn = { code: '', id: '', slot: 1, stage: 0 };
function adOwnNormCode(v) {
  var s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^AD/, '').slice(0, 6);
  return s ? ('AD-' + s) : '';
}
function adOwnMsg(tx, ok) {
  var m = document.getElementById('ad-own-msg');
  if (!m) return;
  m.className = 'adow-msg' + (ok ? ' ok' : '');
  m.textContent = tx || '';
}
function adOwnOpen() {
  var box = document.getElementById('ad-own-sheet');
  if (!box) return false;
  try { closeAdSheet(); } catch (e0) {}
  try { rkCloseOtherSheets('adown'); } catch (e1) {}
  var saved = '';
  try { saved = localStorage.getItem('rk_ad_own_v1') || ''; } catch (e2) {}
  var inp = document.getElementById('ad-own-code');
  if (inp) inp.value = saved || '';
  var login = document.getElementById('ad-own-login'), body = document.getElementById('ad-own-body');
  if (body) { body.hidden = true; body.innerHTML = ''; }
  if (login) login.hidden = false;
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e3) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('ad-own-sheet'); } catch (e4) {}
  try { if (window.__rkStat) window.__rkStat('ad_own_open', saved ? 'saved' : ''); } catch (e5) {}
  rkAdsRemote(false);
  if (saved) adOwnLogin(true);
  return false;
}
function adOwnClose() {
  var box = document.getElementById('ad-own-sheet');
  if (box) box.hidden = true;
  return false;
}
function adOwnLogin(quiet) {
  var inp = document.getElementById('ad-own-code');
  var code = adOwnNormCode(inp ? inp.value : rkOwn.code);
  if (!code) {
    if (!quiet) adOwnMsg('전용 코드를 넣어 주세요. 예) AD-1042');
    return false;
  }
  var ads = rkAdsMerge(), hit = null, i;
  for (i = 0; i < ads.length; i++) if (rkAdCode(ads[i]) === code) { hit = ads[i]; break; }
  if (!hit) {
    if (!quiet) adOwnMsg('「' + code + '」 코드의 업체를 찾지 못했습니다. 코드를 다시 확인하시거나 1599-4984로 연락 주세요.');
    if (!quiet) { try { setToast(' 코드를 찾지 못했습니다.'); } catch (e) {} }
    return false;
  }
  rkOwn.code = code;
  rkOwn.id = String(hit.id);
  rkOwn.slot = rkAdPickN(hit);
  try { localStorage.setItem('rk_ad_own_v1', code); } catch (e0) {}
  adOwnMsg('', true);
  adOwnRender();
  if (!quiet) { try { setToast(' ' + hit.name + ' 광고 관리 화면을 열었습니다.'); } catch (e1) {} }
  return false;
}
function adOwnLogout() {
  rkOwn.code = ''; rkOwn.id = '';
  try { localStorage.removeItem('rk_ad_own_v1'); } catch (e0) {}
  var inp = document.getElementById('ad-own-code'); if (inp) inp.value = '';
  var login = document.getElementById('ad-own-login'), body = document.getElementById('ad-own-body');
  if (body) { body.hidden = true; body.innerHTML = ''; }
  if (login) login.hidden = false;
  adOwnMsg('다른 코드로 열 수 있습니다.', true);
  return false;
}
function adOwnFileLabel(f) {
  f = String(f || '');
  if (!f) return '아직 영상 없음';
  if (/^idb:/.test(f)) return '내 폰에 올린 영상 (15초 이내)';
  if (/^data:/.test(f)) return '내 폰에 올린 영상 (작은 파일)';
  if (/^blob:/.test(f)) return '내 폰에 올린 영상 (이번만 미리보기)';
  return f.replace(/^.*\//, '');
}
function adOwnModeBtn(v, t, sub, cur) {
  return '<button type="button" class="aow-mode' + (cur === v ? ' on' : '') + '" data-mode="' + v + '" onclick="adOwnMode(\'' + v + '\')" aria-pressed="' + (cur === v ? 'true' : 'false') + '">' + t + '<i>' + sub + '</i></button>';
}
function adOwnRender() {
  var body = document.getElementById('ad-own-body');
  var login = document.getElementById('ad-own-login');
  if (!body) return false;
  var ad = rkAdsFind(rkOwn.id);
  if (!ad || ad.base || ad.sample) {
    if (login) login.hidden = false;
    body.hidden = true;
    adOwnMsg('이 코드로 열 수 있는 광고가 아직 없습니다. 사장님(1599-4984)께 코드를 다시 확인해 주세요.');
    return false;
  }
  var slots = rkAdSlots(ad), pick = rkAdPickN(ad), mode = rkAdMode(ad), i;
  var h = '';
  h += '<div class="aow-hero"><div class="aow-top">'
    + '<span class="aow-name">' + rkAdEsc(ad.name) + '</span>'
    + '<button type="button" class="aow-code" onclick="adOwnCopyCode()" aria-label="전용 코드 복사">' + rkIcoUse('i-key', 12, '') + rkAdEsc(rkAdCode(ad)) + ' · 복사</button>'
    + '</div>'
    + '<span class="aow-sub">' + rkAdEsc(ad.kind || '업종 미입력') + (ad.tel ? ' · ' + rkAdEsc(ad.tel) : '') + '</span>'
    + '<span class="aow-stat' + (String(ad.status) === 'waiting' ? ' wait' : (String(ad.status) === 'closed' ? ' closed' : '')) + '">' + rkAdEsc(rkAdStatusText(ad)) + '</span>'
    + (String(ad.status) === 'waiting' && ad.roundStart
        ? '<p class="aow-alt">신청한 ' + rkAdEsc(ad.roundStart) + ' 회차는 정원 5칸이 찼습니다. 지금은 <b>대기 ' + (ad.queueNo || 1) + '번</b>이고, 자리가 나면 자동으로 올라갑니다. 가까운 빈 회차: '
          + (rkAdAltRounds(ad, 3).map(function (t) { return '<button type="button" onclick="adOwnRoundPick(\'' + t + '\')">' + t + '</button>'; }).join(' ') || '오늘은 빈 회차가 없습니다') + '</p>'
        : '')
    + '<span class="aow-state">' + (rkAdOnAir(ad)
        ? (rkAdSlots(ad).filter(Boolean).length ? '지금 24시 앱에 광고 중입니다' : '지금 노출 중 — 영상을 올리면 바로 재생됩니다')
        : (ad.on ? '노출 기간이 아닙니다' : '사장님이 잠시 꺼 두었습니다')) + '</span>'
    + '</div>';
  h += '<p class="aow-tip">영상은 <b>1·2·3번</b>까지 올릴 수 있고, 고른 <b>대표 영상</b>부터 나갑니다. <b>권장 15초 · 최대 30초</b> 이내 세로(9:16) MP4가 가장 잘 보입니다. 30초를 넘거나 큰 파일은 <b>제작 의뢰</b>나 문자(<b>010-4949-1079</b>)로 보내 주세요.</p>';
  h += '<div class="aow-sec">' + rkIcoUse('i-film', 13, '') + '내 광고 영상 1·2·3<span>대표 = ' + pick + '번</span></div>';
  for (i = 1; i <= RK_AD_SLOTS; i++) {
    var f = slots[i - 1] || '';
    h += '<div class="aow-slot' + (pick === i ? ' on' : '') + '">'
      + '<div class="aow-sh"><i class="aow-n">' + i + '</i>'
      + '<span class="aow-file">' + rkAdEsc(adOwnFileLabel(f)) + '</span>'
      + '<button type="button" class="aow-pick' + (pick === i ? ' on' : '') + '" onclick="adOwnPickSlot(' + i + ')">' + (pick === i ? '대표 영상' : '대표로') + '</button></div>'
      + '<div class="aow-row"><input type="text" id="aow-url-' + i + '" maxlength="300" placeholder="영상 주소 https://…/ad.mp4 (또는 [영상]으로 내 폰)" value="' + rkAdEsc(/^(idb:|data:|blob:)/.test(f) ? '' : f) + '" aria-label="광고 영상 ' + i + '번 주소">'
      + '<button type="button" class="aow-btn" onclick="adOwnPickFile(' + i + ')">' + rkIcoUse('i-doc-up', 12, '') + '영상</button>'
      + (f ? '<button type="button" class="aow-btn" onclick="adOwnClearSlot(' + i + ')" aria-label="' + i + '번 영상 지우기">' + rkIcoUse('i-trash', 12, '') + '</button>' : '')
      + '</div></div>';
  }
  h += '<input type="file" class="rg-file" id="aow-file" accept="video/mp4,video/*" onchange="adOwnFileIn(this)" aria-label="내 폰에서 광고 영상 고르기">';
  h += '<div class="aow-sec">' + rkIcoUse('i-mega', 13, '') + '노출 방식</div><div class="aow-modes">'
    + adOwnModeBtn('auto', '자동 순환', '1→2→3 차례로', mode)
    + adOwnModeBtn('fixed', '단독 고정', '대표 영상만', mode)
    + adOwnModeBtn('phone', '전화 강조', '전화 버튼 크게', mode)
    + '</div>';
  h += '<button type="button" class="aow-go" onclick="adOwnSave()">' + rkIcoUse('i-save', 15, '') + '저장하고 바로 광고에 적용</button>';
  h += '<button type="button" class="aow-out" onclick="adOwnPreview()">' + rkIcoUse('i-run', 13, '') + '맨 위 영상에서 미리 보기</button>';
  h += '<button type="button" class="aow-out" onclick="adOwnLogout()">다른 코드로 열기 · 나가기</button>';
  body.innerHTML = h;
  if (login) login.hidden = true;
  body.hidden = false;
  return true;
}
function adOwnCopyCode() {
  var code = rkOwn.code || '';
  if (!code) return false;
  try { copyText(code, function (ok) { try { setToast(ok ? ' 전용 코드 ' + code + ' 를 복사했습니다.' : '코드: ' + code); } catch (e) {} }); } catch (e1) {}
  return false;
}
function adOwnPickSlot(n) {
  var ad = rkAdsFind(rkOwn.id);
  if (!ad) return false;
  n = parseInt(n, 10) || 1;
  var slots = rkAdSlots(ad);
  if (!slots[n - 1]) { try { setToast(' ' + n + '번 영상이 비어 있습니다 — 먼저 영상을 올려 주세요.'); } catch (e) {} return false; }
  rkOwn.slot = n;
  rkOwn.pick = n;
  adOwnApply({ pick: n });
  return false;
}
function adOwnRoundPick(t) {
  var ad = rkAdsFind(rkOwn.id);
  if (!ad) return false;
  try {
    var full = rkAdsMerge();
    for (var i = 0; i < full.length; i++) if (full[i].id === ad.id) { full[i].roundStart = String(t || ''); rkAdBookApply(full[i], full[i].id); }
    rkAdsLocalSave(full);
    rkAdsPost(rkAdsPostable(full), function () {});
  } catch (e) {}
  adOwnRender();
  try { setToast('회차를 ' + t + '로 바꿔 예약했습니다.'); } catch (e2) {}
  return false;
}
function adOwnMode(v) {
  rkOwn.mode = rkAdModeNorm(v);
  var bs = document.querySelectorAll('#ad-own-body .aow-mode');
  for (var i = 0; i < bs.length; i++) {
    var on = bs[i].getAttribute('data-mode') === rkOwn.mode;
    bs[i].classList.toggle('on', on);
    bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  return false;
}
function adOwnPickFile(n) {
  rkOwn.slot = parseInt(n, 10) || 1;
  var inp = document.getElementById('aow-file');
  if (!inp) return false;
  try { inp.value = ''; } catch (e) {}
  try { inp.click(); } catch (e2) {}
  return false;
}
function adOwnFileIn(inp) {
  var f = inp && inp.files && inp.files[0];
  if (!f) return false;
  var n = rkOwn.slot || 1;
  var st = function (tx) { try { setToast(tx); } catch (e) {} };
  if (!/^video\//.test(String(f.type || ''))) { st('MP4 영상 파일을 골라 주세요.'); return false; }
  if (f.size > 60 * 1024 * 1024) { st('파일이 너무 큽니다(60MB 초과) — 제작 의뢰나 문자(010-4949-1079)로 보내 주세요.'); return false; }
  st(' 영상 길이를 확인하고 있어요…');
  rkMediaProbe(f).then(function (dur) {
    if (dur > 30.5) {
      st('영상이 ' + Math.round(dur) + '초입니다. 최대 30초까지 — 15초 안팎으로 줄이거나 제작 의뢰/문자(010-4949-1079)로 보내 주세요.');
      return;
    }
    return rkMediaStore(f).then(function (ref) {
      if (!ref) { st('이 폰에 영상을 저장하지 못했습니다 — 제작 의뢰나 문자로 보내 주세요.'); return; }
      rkMediaResolve(ref, null);
      var ad0 = rkAdsFind(rkOwn.id);
      var cur = ad0 ? rkAdSlots(ad0) : [];
      var makePick = ad0 && !cur[rkAdPickN(ad0) - 1] ? n : 0;   /* 대표 칸이 비어 있으면 올린 영상을 바로 대표로 */
      adOwnApply({ slot: n, value: ref, pick: makePick });
      st(' ' + n + '번 영상으로 올렸습니다 (' + (dur ? Math.round(dur) + '초' : '길이 확인 안 됨') + ').'
        + (makePick ? ' 대표 영상으로도 정했습니다.' : ' [대표로]를 누르면 대표 영상이 됩니다.') + ' [저장]을 누르면 광고에 적용됩니다.');
    });
  })['catch'](function () { st('영상을 읽지 못했습니다 — 다른 파일로 시도해 주세요.'); });
  return false;
}
function adOwnClearSlot(n) {
  adOwnApply({ slot: parseInt(n, 10) || 1, value: '' });
  return false;
}
function adOwnApply(patch) {
  var ad = rkAdsFind(rkOwn.id);
  if (!ad || ad.base || ad.sample) return false;
  var slots = rkAdSlots(ad);
  if (!patch) patch = {};
  if (patch.slot) {
    var k = parseInt(patch.slot, 10) - 1;
    if (k >= 0 && k < RK_AD_SLOTS) slots[k] = String(patch.value == null ? slots[k] : patch.value).slice(0, 400);
  }
  var pick = parseInt(patch.pick, 10) || rkAdPickN(ad);
  if (!slots[pick - 1]) {
    for (var i = 0; i < slots.length; i++) if (slots[i]) { pick = i + 1; break; }
  }
  if (!slots[pick - 1]) pick = 1;
  var mode = patch.mode ? rkAdModeNorm(patch.mode) : (rkOwn.mode || rkAdMode(ad));
  var o = {
    id: ad.id, name: ad.name, kind: ad.kind, desc: ad.desc, tel: ad.tel, from: ad.from, to: ad.to, on: ad.on,
    code: rkAdCode(ad), slots: slots, pick: pick, mode: mode, video: slots[pick - 1] || slots[0] || ''
  };
  var full = rkAdsMerge().filter(function (x) { return String(x.id) !== String(ad.id); });
  full.unshift(o);
  rkAdsLocalSave(full);
  rkOwn.mode = mode;
  adOwnRender();
  try { rkAdsPaint(); } catch (e0) {}
  return true;
}
function adOwnSave() {
  var ad = rkAdsFind(rkOwn.id);
  if (!ad || ad.base || ad.sample) return false;
  var slots = rkAdSlots(ad), i;
  for (i = 1; i <= RK_AD_SLOTS; i++) {
    var el = document.getElementById('aow-url-' + i);
    if (!el) continue;
    var v = String(el.value || '').trim();
    if (rkMediaIsLocal(slots[i - 1]) && !v) continue;      /* 내 폰에 올린 영상은 그대로 */
    slots[i - 1] = v.slice(0, 400);
  }
  var pick = rkAdPickN(ad);
  if (!slots[pick - 1]) { pick = 1; for (i = 0; i < slots.length; i++) if (slots[i]) { pick = i + 1; break; } }
  var hasAny = slots.filter(Boolean).length > 0;
  var full = rkAdsMerge().filter(function (x) { return String(x.id) !== String(ad.id); });
  full.unshift({
    id: ad.id, name: ad.name, kind: ad.kind, desc: ad.desc, tel: ad.tel, from: ad.from, to: ad.to, on: ad.on,
    code: rkAdCode(ad), slots: slots, pick: pick, mode: rkOwn.mode || rkAdMode(ad), video: slots[pick - 1] || ''
  });
  rkAdsLocalSave(full);
  adOwnRender();
  try { rkAdsPaint(); } catch (e0) {}
  try {
    setToast(hasAny
      ? ' 광고주 코드 ' + (rkOwn.code || rkAdCode(ad)) + ' 로 저장했어요. 서버로 보내는 중…'
      : '영상이 아직 비어 있어 글·전화만 노출됩니다. 영상을 올리거나 제작 의뢰를 넣어 주세요.');
  } catch (e1) {}
  rkAdsPost(rkAdsPostable(full), function (ok, why) {
    try {
      setToast(ok ? ' 저장 완료 — 다른 손님 폰의 [광고현황]에도 이 설정이 나갑니다.'
                  : (' 서버 저장 실패(' + (why || '연결') + ') — 이 폰에는 저장됐습니다. 잠시 뒤 다시 저장해 주세요.'));
    } catch (e2) {}
  });
  return false;
}
function adOwnPreview() {
  var ad = rkAdsFind(rkOwn.id);
  if (!ad) return false;
  try { adOwnClose(); } catch (e0) {}
  try { rkAdPlay(ad); } catch (e1) {}
  try { setToast(' 맨 위 영상에서 미리 봅니다 — 왼쪽 위 [↩ 렉카연대 기본 영상]으로 돌아옵니다.'); } catch (e2) {}
  return false;
}
window.adOwnOpen = adOwnOpen;
window.adOwnClose = adOwnClose;
window.adOwnLogin = adOwnLogin;
window.adOwnLogout = adOwnLogout;
window.adOwnRender = adOwnRender;
window.adOwnSave = adOwnSave;
window.adOwnPickSlot = adOwnPickSlot;
window.adOwnPickFile = adOwnPickFile;
window.adOwnFileIn = adOwnFileIn;
window.adOwnClearSlot = adOwnClearSlot;
window.adOwnMode = adOwnMode;
window.adOwnCopyCode = adOwnCopyCode;
window.adOwnPreview = adOwnPreview;
var RK_PROD_KEY = 'rk_ad_prod_v1';
var rkProd = { photos: [], no: '' };
function adProdMsg(tx, ok) {
  var m = document.getElementById('adp-state');
  if (!m) return;
  m.className = 'adp-state' + (ok ? ' ok' : '');
  m.textContent = tx || '';
}
function adProdVal(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }
function adProdOpen() {
  var box = document.getElementById('ad-prod-sheet');
  if (!box) return false;
  try { closeAdSheet(); } catch (e0) {}
  try { if (document.getElementById('ad-own-sheet')) document.getElementById('ad-own-sheet').hidden = true; } catch (e1) {}
  try { rkCloseOtherSheets('adprod'); } catch (e2) {}
  if (!rkProd.photos.length) adProdPhotoPaint();
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e3) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('ad-prod-sheet'); } catch (e4) {}
  try { if (window.__rkStat) window.__rkStat('ad_prod_open', ''); } catch (e5) {}
  return false;
}
function adProdClose() {
  var box = document.getElementById('ad-prod-sheet');
  if (box) box.hidden = true;
  return false;
}
function adProdPick(kind) {
  var el = document.getElementById(kind === 'cam' ? 'adp-cam' : 'adp-gal');
  if (!el) return false;
  try { el.value = ''; } catch (e) {}
  try { el.click(); } catch (e2) {}
  return false;
}
function adProdPhotoFile(inp) {
  var fs = inp && inp.files ? inp.files : null;
  if (!fs || !fs.length) return false;
  for (var i = 0; i < fs.length && rkProd.photos.length < 5; i++) {
    var f = fs[i];
    if (!f || !/^image\//.test(String(f.type || ''))) continue;
    rkProd.photos.push({ file: f, url:'' });
    try { rkProd.photos[rkProd.photos.length - 1].url = URL.createObjectURL(f); } catch (e) {}
  }
  if (rkProd.photos.length >= 5) adProdMsg('사진은 5장까지 — 나머지는 문자·공유로 보내 주세요.', true);
  adProdPhotoPaint();
  return false;
}
function adProdPhotoPaint() {
  var g = document.getElementById('adp-ph-grid');
  var n = document.getElementById('adp-ph-n');
  if (n) n.textContent = rkProd.photos.length + ' / 5장';
  if (!g) return;
  var h = '';
  for (var i = 0; i < rkProd.photos.length; i++) {
    h += '<span class="ph"><img src="' + rkAdEsc(rkProd.photos[i].url || '') + '" alt="광고에 쓸 사진 ' + (i + 1) + '"><button type="button" onclick="adProdPhotoDel(' + i + ')" aria-label="사진 ' + (i + 1) + ' 빼기"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></span>';
  }
  g.innerHTML = h;
}
function adProdPhotoDel(i) {
  var p = rkProd.photos.splice(i, 1)[0];
  if (p && p.url) { try { URL.revokeObjectURL(p.url); } catch (e) {} }
  adProdPhotoPaint();
  return false;
}
function adProdPhotoClear() {
  for (var i = 0; i < rkProd.photos.length; i++) { try { URL.revokeObjectURL(rkProd.photos[i].url); } catch (e) {} }
  rkProd.photos = [];
  adProdPhotoPaint();
  return false;
}
function adProdNewNo() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return 'PR-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + String(1000 + Math.floor(Math.random() * 9000));
}
function adProdText() {
  var no = rkProd.no || adProdNewNo();
  var t = '[렉카연대] 광고 영상 제작 의뢰\n'
    + '접수번호: ' + no + '\n'
    + '상호: ' + (adProdVal('adp-name') || '-') + '\n'
    + '연락처: ' + (adProdVal('adp-tel') || '-') + '\n'
    + '이메일: ' + (adProdVal('adp-mail') || '-') + '\n'
    + '요청사항: ' + (adProdVal('adp-note') || '-') + '\n'
    + '사진: ' + rkProd.photos.length + '장 (문자·공유에 직접 붙여 주세요)\n'
    + '· 권장 15초 · 최대 30초\n'
    + '· 확정하면 전용 코드로 바로 적용 — 앱 첫 화면 + 전용 홍보 페이지 + 네이버·구글 외부 검색 동시 노출';
  return t;
}
function adProdCheck() {
  var name = adProdVal('adp-name'), tel = adProdVal('adp-tel'), mail = adProdVal('adp-mail');
  if (!name) { adProdMsg('상호를 넣어 주세요.'); try { document.getElementById('adp-name').focus(); } catch (e) {} return false; }
  if (!tel) { adProdMsg('연락처를 넣어 주세요 — 샘플 영상을 보내 드릴 번호입니다.'); try { document.getElementById('adp-tel').focus(); } catch (e1) {} return false; }
  if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { adProdMsg('이메일 형식을 확인해 주세요 (예: abc@naver.com).'); return false; }
  return true;
}
function adProdSave() {
  if (!adProdCheck()) return false;
  if (!rkProd.no) rkProd.no = adProdNewNo();
  var rec = {
    no: rkProd.no, at: new Date().toISOString(),
    name: adProdVal('adp-name'), tel: adProdVal('adp-tel'), mail: adProdVal('adp-mail'),
    note: adProdVal('adp-note'), photos: rkProd.photos.length
  };
  try {
    var list = JSON.parse(localStorage.getItem(RK_PROD_KEY) || '[]');
    if (!Array.isArray(list)) list = [];
    list.unshift(rec);
    localStorage.setItem(RK_PROD_KEY, JSON.stringify(list.slice(0, 20)));
  } catch (e) {}
  adProdMsg(' 접수번호 ' + rkProd.no + ' 로 접수했습니다. 아래 [문자로 보내기]나 [사진까지 한 번에]를 눌러 사장님께 보내 주세요.', true);
  try { setToast(' 제작 의뢰 접수번호 ' + rkProd.no); } catch (e1) {}
  try { adProdReport(); } catch (e2) {}
  return false;
}
function adProdReport() {
  var no = rkProd.no || adProdNewNo();
  try {
    var key = 'rk_prod_sent_' + no;
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
  } catch (e0) {}
  var raw = '[광고의뢰] ' + no
    + ' | 상호: ' + (adProdVal('adp-name') || '-')
    + ' | 연락처: ' + (adProdVal('adp-tel') || '-')
    + ' | 이메일: ' + (adProdVal('adp-mail') || '-')
    + ' | 지역: ' + (adProdVal('adp-region') || '-')
    + ' | 업종: ' + (adProdVal('adp-cat') || '-')
    + ' | 시간대: ' + (RK_AD_SCHED[adProdVal('adp-sched')] || '24시간')
    + ' | 요청사항: ' + (adProdVal('adp-note') || '-')
    + ' | 사진' + (rkProd.photos ? rkProd.photos.length : 0) + '장';
  try {
    fetch(RK_LEARN_URL, {
      method: 'POST', mode: 'cors', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ver: 'v81', events: [{ ts: Date.now(), kind: 'feedback', raw: raw, v: 'v547' }] })
    })['catch'](function () {});
  } catch (e1) {}
  return true;
}
function adProdSms() {
  if (!adProdCheck()) return false;
  if (!rkProd.no) { adProdSave(); }
  var body = adProdText();
  try { location.href = 'sms:01049491079?body=' + encodeURIComponent(body); } catch (e) {}
  adProdMsg('문자 창을 열었습니다 — 사진은 문자 앱에서 [첨부]로 더해 주세요.', true);
  return false;
}
function adProdMail() {
  if (!adProdCheck()) return false;
  if (!rkProd.no) { adProdSave(); }
  var body = adProdText();
  try {
    location.href = 'mailto:mokis6440@gmail.com?subject=' + encodeURIComponent('[렉카연대] 광고 영상 제작 의뢰 — ' + adProdVal('adp-name'))
      + '&body=' + encodeURIComponent(body);
  } catch (e) {}
  adProdMsg('메일 창을 열었습니다 — 사진은 메일에 직접 첨부해 주세요.', true);
  return false;
}
function adProdShare() {
  if (!adProdCheck()) return false;
  if (!rkProd.no) { adProdSave(); }
  var body = adProdText(), files = [];
  for (var i = 0; i < rkProd.photos.length; i++) if (rkProd.photos[i].file) files.push(rkProd.photos[i].file);
  try {
    if (files.length && navigator.canShare && navigator.canShare({ files: files })) {
      navigator.share({ files: files, text: body, title: '렉카연대 광고 영상 제작 의뢰' }).then(function () {
        adProdMsg(' 사진까지 보냈습니다.', true);
      }, function () {});
      return false;
    }
    if (navigator.share) {
      navigator.share({ text: body, title: '렉카연대 광고 영상 제작 의뢰' }).then(function () {
        adProdMsg(' 보냈습니다.', true);
      }, function () {});
      return false;
    }
  } catch (e) {}
  try { copyText(body, function (ok) { adProdMsg(ok ? '내용을 복사했습니다 — 문자·카톡에 붙여 넣고 사진을 붙여 주세요.' : '이 브라우저는 공유를 지원하지 않습니다 — 문자로 보내 주세요.', true); }); } catch (e2) {}
  return false;
}
window.adProdOpen = adProdOpen;
window.adProdClose = adProdClose;
window.adProdPick = adProdPick;
window.adProdPhotoFile = adProdPhotoFile;
window.adProdPhotoDel = adProdPhotoDel;
window.adProdPhotoClear = adProdPhotoClear;
window.adProdSave = adProdSave;
window.adProdSms = adProdSms;
window.adProdMail = adProdMail;
window.adProdShare = adProdShare;
function admAdsNewCode() {
  var el = document.getElementById('ad-f-code');
  var used = {}, ads = rkAdsMerge(), i;
  for (i = 0; i < ads.length; i++) used[rkAdCode(ads[i])] = 1;
  var n = 1001 + Math.floor(Math.random() * 1000), guard = 0;
  while (used['AD-' + n] && guard++ < 900) n = 1001 + Math.floor(Math.random() * 8000);
  if (el) el.value = 'AD-' + n;
  try { setToast(' 새 전용 코드 ' + (el ? el.value : '') + ' 를 넣었습니다.'); } catch (e) {}
  return false;
}
function admAdsCopyCode(id) {
  var a = rkAdsFind(id);
  if (!a) return false;
  var code = rkAdCode(a);
  try { copyText(code, function (ok) { try { setToast(ok ? (' ' + a.name + ' 전용 코드 ' + code + ' 복사 완료') : ('코드: ' + code)); } catch (e) {} }); } catch (e1) {}
  return false;
}
window.admAdsNewCode = admAdsNewCode;
window.admAdsCopyCode = admAdsCopyCode;
try {
  if (window.RK_OVERLAYS && RK_OVERLAYS.push) {
    RK_OVERLAYS.push({ id: 'ad-own-sheet', fn: 'adOwnClose' }, { id: 'ad-prod-sheet', fn: 'adProdClose' });
  }
} catch (eOv) {}
try { setTimeout(function () { try { rkMediaResolveAll(); } catch (e0) {} }, 5000); } catch (eBoot2) {}