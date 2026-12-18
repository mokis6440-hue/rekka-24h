/* m77482 — index.html L77482 에서 분리 (v621) */
var RK_ADS_KEY = 'rk_ads_v1';
var RK_ADS_CACHE = 'rk_ads_kv_v2';
var RK_ADS_TTL = 10 * 60 * 1000;
var RK_ADS_MAX = 2000;
var RK_ADS_EP = ((typeof RK_AI_URL === 'string' && RK_AI_URL) ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/ads';
var RK_AD_PRESETS = [
  ['assets/xcient-0-orbit.mp4', ' 360° 드론뷰 (기본 1편)'],
  ['assets/xcient-1-dusk.mp4', ' 노을 출동'],
  ['assets/xcient-2-rain.mp4', ' 빗길 출동'],
  ['assets/xcient-3-spring.mp4', ' 봄 벚꽃'],
  ['assets/xcient-4-summer.mp4', ' 여름 해안'],
  ['assets/xcient-5-autumn.mp4', ' 가을 단풍'],
  ['assets/xcient-6-winter.mp4', ' 겨울 눈길'],
  ['assets/xcient-7-traffic.mp4', ' 정체 긴급출동'],
  ['assets/xcient-8-reverse.mp4', ' 현장 도착'],
  ['assets/rekka-promo-allinone-v16b-final.mp4', ' 올인원 홍보영상 v16b 최종본']
];
/* v769(사장님 지시 2026-12-17 「앱에도 이전영상 다지우고」) — 지난 홍보영상(플레이스토어 v3~v5 · 히어로 v5 ·
   v14 · 구 v16b · v17 · v18 · v21 · v734)은 파일까지 지웠다. 홍보영상은 최종 승인본 하나뿐이다. */
var RK_AD_BASE = { id: 'base', base: 1, ord: 1, tag: '24시 출동', short: '24시 출동', pub: '2026-12-11', len: '엑시언트 9편',
  name: '24시 전국 출동', kind: '긴급출동 · 견인 · 구난 · 정비 · 9편 자동',
  desc: '전국 어디서나 24시간 사고·고장·견인·구난·정비 출동 — 엑시언트 9편이 차례로 이어집니다.', tel: '1599-4984', video: '' };
var RK_AD_BASES = [
  RK_AD_BASE,
  { id: 'base-ps5', base: 1, ord: 2, tag: '올인원 AI', short: '올인원 AI', pub: '2026-12-17', len: '1분 54초',
    name: '올인원 AI 레키 소개', kind: '앱 소개 · 1분 54초',
    desc: '말로 다 하는 전국 대형렉카·긴급출동 올인원 AI 앱 "레키" — 16채널 4×4·유튜브·네이버 검색·견인·구난·크레인·표준요금계산서·구난동의서·실시간 통역·폰·PC 터치까지 한 편에 담았습니다. 맨 끝에 플레이스토어 안내가 붙은 최종본입니다.', tel: '1599-4984', video: 'rekka-promo-allinone-v16b-final.mp4' },
  { id: 'base-ad546', base: 1, ord: 3, tag: '광고제작', short: '가게광고', pub: '2026-12-13', len: '26초',
    name: '가게 광고 제작 안내', kind: '입점·광고 안내 · 26초',
    desc: '사진 3~4장이면 우리 가게 광고 — 영상 + 원터치 전화 + 홍보 페이지, 제작·등록 대행 안내입니다.', tel: '1599-4984', video: 'rekka-ad-promo-v546.mp4' },
  /* v769(사장님 지시) — 4번 자리도 최종 승인본(올인원 v16b 합본)을 튼다. 지난 플레이스토어 홍보영상은 모두 지웠다. */
  { id: 'base-4', base: 1, ord: 4, tag: '플레이스토어', short: '플레이스토어', pub: '2026-12-17', len: '1분 54초',
    name: '플레이스토어 안내 포함 최종본', kind: '앱 소개 · 1분 54초',
    desc: '맨 끝에 「지금 구글 플레이 스토어에서 렉카연대를 검색해 만나 보세요」 안내가 들어간 최종본입니다. 관리자는 [ 광고]에서 다른 영상으로 바꿀 수 있습니다.', tel: '1599-4984', video: 'rekka-promo-allinone-v16b-final.mp4' }
];
var RK_AD_EXTRA_PROMOS = [
  { file: 'rekka-promo-allinone-v16b-final.mp4', name: '올인원 홍보영상 v16b 최종본 (1분 54초)', len: '1분 54초', pub: '2026-12-17' }
];
var RK_PROMO_ADS = {};
var RK_AD_BASE4_DEF = 'rekka-promo-allinone-v16b-final.mp4';
var RK_AD_BASE_DEF = ['', 'rekka-promo-allinone-v16b-final.mp4', 'rekka-ad-promo-v546.mp4', RK_AD_BASE4_DEF];
var RK_AD_BASE4_KEY = 'rk_ad_base4_v547';
var RK_AD_SLOT_KEY = 'rk_ad_slots_v554';
var RK_AD_ORDER_KEY = 'rk_ad_order_v554';
var RK_AD_START_KEY = 'rk_ad_start_v547';
function rkAdOrder() {
  var a = [];
  try { a = JSON.parse(localStorage.getItem(RK_AD_ORDER_KEY) || '[]') || []; } catch (e) { a = []; }
  var out = [];
  for (var i = 0; i < a.length; i++) {
    var n = parseInt(a[i], 10);
    if (n >= 1 && n <= RK_AD_BASES.length && out.indexOf(n) < 0) out.push(n);
  }
  return out;
}
function rkBaseOrder() {
  var o = rkAdOrder();
  if (o.length) return o;
  var d = [];
  for (var i = 0; i < RK_AD_BASES.length; i++) d.push(i + 1);
  return d;
}
function rkAdOrderSet(arr) {
  var out = [], i, n;
  arr = arr || [];
  for (i = 0; i < arr.length; i++) {
    n = parseInt(arr[i], 10);
    if (n >= 1 && n <= RK_AD_BASES.length && out.indexOf(n) < 0) out.push(n);
  }
  try { localStorage.setItem(RK_AD_ORDER_KEY, JSON.stringify(out)); } catch (e) {}
  try { rkAdsPaint(); } catch (e2) {}
  try { if (typeof admState !== 'undefined' && admState.tab === 'ads') admAdsRender(document.getElementById('adm-list')); } catch (e3) {}
  try {
    setToast(out.length ? ('재생 순서: ' + out.join('번 → ') + '번' + (out.length === 1 ? ' (한 편만 반복)' : '')) : '재생 순서를 기본(1 → 2 → 3 → 4)으로 되돌렸습니다.');
  } catch (e4) {}
  return false;
}
function rkAdSlotMap() {
  var m = {};
  try { m = JSON.parse(localStorage.getItem(RK_AD_SLOT_KEY) || '{}') || {}; } catch (e) { m = {}; }
  try { if (m[4] === undefined) { var old4 = localStorage.getItem(RK_AD_BASE4_KEY); if (old4) m[4] = String(old4); } } catch (e2) {}
  return m;
}
function rkAdBaseOver() {
  try {
    var m = rkAdSlotMap();
    for (var i = 0; i < RK_AD_BASES.length; i++) {
      var v = m[i + 1];
      RK_AD_BASES[i].video = (v === undefined || v === null) ? String(RK_AD_BASE_DEF[i] || '') : String(v);
    }
  } catch (e) {}
}
function rkAdSlotSet(n, url) {
  n = parseInt(n, 10) || 4;
  if (n < 1) n = 1;
  if (n > RK_AD_BASES.length) n = RK_AD_BASES.length;
  var m = rkAdSlotMap();
  m[n] = String(url || '').trim();
  try { localStorage.setItem(RK_AD_SLOT_KEY, JSON.stringify(m)); } catch (e0) {}
  try {
    if (n === 4) { if (m[4]) localStorage.setItem(RK_AD_BASE4_KEY, m[4]); else localStorage.removeItem(RK_AD_BASE4_KEY); }
  } catch (e1) {}
  rkAdBaseOver();
  try { rkAdsPaint(); } catch (e2) {}
  try { if (typeof admState !== 'undefined' && admState.tab === 'ads') admAdsRender(document.getElementById('adm-list')); } catch (e3) {}
  return false;
}
function rkAdBase4Set(v) {
  v = String(v || '').trim();
  rkAdSlotSet(4, v || RK_AD_BASE4_DEF);
  try { setToast(v ? ('기본영상 4번을 넣었습니다 — ' + String(v).replace(/^.*\//, '')) : '기본영상 4번을 처음 상태(플레이스토어 홍보영상 2편)로 되돌렸습니다.'); } catch (e3) {}
  return false;
}
function rkAdStartBase() {
  /* v554 — 재생 순서를 정해 두었으면 그 첫 번째 영상부터 시작한다 */
  try { var o = rkAdOrder(); if (o.length) return o[0]; } catch (eO) {}
  /* v599(#88094) — 처음 쓰는 폰은 2번(올인원 AI 레키 소개 · 12/15)부터 시작한다 */
  var n = 2;
  try { n = parseInt(localStorage.getItem(RK_AD_START_KEY) || '2', 10) || 2; } catch (e) {}
  if (n < 1 || n > RK_AD_BASES.length) n = 2;
  return n;
}
function rkAdStartPick(n) {
  n = parseInt(n, 10) || 1;
  if (n < 1 || n > RK_AD_BASES.length) n = 1;
  try { localStorage.setItem(RK_AD_START_KEY, String(n)); } catch (e) {}
  try { setToast('첫 화면 시작 기본영상을 ' + n + '번으로 정했습니다.'); } catch (e1) {}
  try { admAdsRender(document.getElementById('adm-list')); } catch (e2) {}
  return false;
}
try { rkAdBaseOver(); } catch (eB4) {}
var RK_AD_SAMPLES = [
  { id: 'sample1', sample: 1, name: '○○렉카 24시 (예시)', kind: '견인 · 구난 · 정비',
    desc: '예시로 올린 광고입니다. 정확한 견적이 아닙니다. 참고용으로 봐 주세요.',
    tel: '010-0000-0000', video: 'assets/xcient-2-rain.mp4' },
  { id: 'sample2', sample: 1, name: '△△타이어 (예시)', kind: '타이어 · 휠 · 출장교체',
    desc: '예시로 올린 광고입니다. 정확한 견적이 아닙니다. 참고용으로 봐 주세요.',
    tel: '010-0000-0000', video: 'assets/xcient-5-autumn.mp4' }
];
var rkAd = window.rkAd = { on: 0, id: '', prevI: 0, at: 0, src: '', baseN: 1, swipedAt: 0 };
var admAds = { edit: '' };
function rkAdEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function rkAdDay(d) {
  var x = d ? new Date(d) : new Date();
  var p = function (n) { return (n < 10 ? '0' : '') + n; };
  return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
}
var RK_AD_SLOTS = 3;
var RK_AD_MODES = { auto: '자동 순환', fixed: '단당 고정', phone: '전화 강조' };
function rkAdCodeNorm(v, id) {
  var s = String(v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').replace(/^AD-?/, '').slice(0, 6);
  if (!s) {
    var h = 7, t = String(id || 'ad');
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 8993;
    s = String(1001 + h);
  }
  return 'AD-' + s;
}
function rkAdSlotsNorm(v) {
  var arr = Array.isArray(v) ? v : [], out = [], i;
  for (i = 0; i < RK_AD_SLOTS; i++) out.push(String(arr[i] == null ? '' : arr[i]).trim().slice(0, 400));
  return out;
}
function rkAdModeNorm(v) { v = String(v || ''); return RK_AD_MODES[v] ? v : 'auto'; }
function rkAdSlots(ad) {
  var s = rkAdSlotsNorm(ad && ad.slots);
  if (!s[0] && ad && ad.video) s[0] = String(ad.video || '').trim().slice(0, 400);
  return s;
}
function rkAdPickN(ad) {
  var n = parseInt(ad && ad.pick, 10);
  if (!n || n < 1 || n > RK_AD_SLOTS) n = 1;
  return n;
}
function rkAdMode(ad) { return rkAdModeNorm(ad && ad.mode); }
function rkAdCode(ad) { return rkAdCodeNorm(ad && ad.code, ad && ad.id); }
function rkAdMainVideo(ad) {
  var s = rkAdSlots(ad), n = rkAdPickN(ad);
  return s[n - 1] || s[0] || String((ad && ad.video) || '');
}
function rkAdNorm(a) {
  if (!a || typeof a !== 'object') return null;
  var name = String(a.name || '').trim().slice(0, 30);
  if (!name) return null;
  var id = String(a.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  if (!id) id = 'ad' + Math.random().toString(36).slice(2, 8);
  return {
    id: id, name: name,
    kind: String(a.kind || '').trim().slice(0, 24),
    desc: String(a.desc || '').trim().slice(0, 80),
    tel: String(a.tel || '').replace(/[^0-9+\-]/g, '').slice(0, 18),
    video: String(a.video || '').trim().slice(0, 400),
    code: rkAdCodeNorm(a.code, id),
    region: String(a.region || '').replace(/\s+/g, ' ').trim().slice(0, 40),
    category: String(a.category || '').trim().slice(0, 20),
    tier: String(a.tier || 'main') === 'search' ? 'search' : 'main',
    paid: a.paid ? 1 : 0,
    sched: rkAdSchedNorm(a.sched || { mode: a.schedMode, from: a.schedFrom, to: a.schedTo }),
    scope: (String(a.scope || '') === 'nationwide' || String(a.scope || '') === 'radius') ? String(a.scope) : 'district',
    radiusKm: ([5, 10, 20, 30].indexOf(parseFloat(a.radiusKm)) >= 0) ? parseFloat(a.radiusKm) : 10,
    lat: (isFinite(parseFloat(a.lat)) ? parseFloat(a.lat) : 0),
    lng: (isFinite(parseFloat(a.lng)) ? parseFloat(a.lng) : 0),
    roundStart: /^\d{1,2}:\d{2}$/.test(String(a.roundStart || '')) ? String(a.roundStart) : '',
    roundMin: ([5, 10, 15, 30].indexOf(parseInt(a.roundMin, 10)) >= 0) ? parseInt(a.roundMin, 10) : 10,
    capacity: 5,
    bookedAt: parseInt(a.bookedAt, 10) || 0,
    queueNo: parseInt(a.queueNo, 10) || 0,
    status: (String(a.status || '') === 'waiting' || String(a.status || '') === 'closed') ? String(a.status) : 'confirmed',
    slots: rkAdSlotsNorm(a.slots).map(function (x, k) { return (!x && k === 0) ? String(a.video || '').trim().slice(0, 400) : x; }),
    pick: rkAdPickN(a),
    mode: rkAdModeNorm(a.mode),
    from: /^\d{4}-\d{2}-\d{2}$/.test(String(a.from || '')) ? String(a.from) : '',
    to: /^\d{4}-\d{2}-\d{2}$/.test(String(a.to || '')) ? String(a.to) : '',
    /* v598 — 광고 등록일(발행일). 처음 저장할 때 넣고, 그 뒤로는 바뀌지 않는다. */
    pub: /^\d{4}-\d{2}-\d{2}$/.test(String(a.pub || '')) ? String(a.pub) : '',
    on: a.on === 0 ? 0 : 1
  };
}
function rkAdOnAir(a) {
  if (!a || a.on === 0) return false;
  var t = rkAdDay();
  if (a.from && t < a.from) return false;
  if (a.to && t > a.to) return false;
  return true;
}
function rkAdParse(raw) {
  try { var v = JSON.parse(raw || ''); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function rkAdsLocal() {
  try { return rkAdParse(localStorage.getItem(RK_ADS_KEY)).map(rkAdNorm).filter(Boolean); } catch (e) { return []; }
}
function rkAdsLocalSave(list) {
  try { localStorage.setItem(RK_ADS_KEY, JSON.stringify((list || []).slice(0, RK_ADS_MAX))); } catch (e) {}
}
function rkAdsServer() {
  try { return rkAdParse(localStorage.getItem(RK_ADS_CACHE)).map(rkAdNorm).filter(Boolean); } catch (e) { return []; }
}
function rkAdsMerge() {
  var out = [], seen = {};
  var add = function (a) { a = rkAdNorm(a); if (!a || seen[a.id]) return; seen[a.id] = 1; out.push(a); };
  rkAdsLocal().forEach(add);            /* 이 폰에서 방금 저장한 것이 먼저 */
  rkAdsServer().forEach(add);
  return out.slice(0, RK_ADS_MAX);
}
function rkAdsLive() {
  return rkAdsMerge().filter(rkAdOnAir);
}
function rkAdsFind(id) {
  id = String(id || '');
  if (id === 'base') return RK_AD_BASE;
  /* v598 — [▼ 더보기]에서 고른 홍보영상도 찾을 수 있게 */
  if (RK_PROMO_ADS[id]) return RK_PROMO_ADS[id];
  var i;
  for (i = 0; i < RK_AD_BASES.length; i++) if (RK_AD_BASES[i].id === id) return RK_AD_BASES[i];
  var L = rkAdsMerge();
  for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
  for (i = 0; i < RK_AD_SAMPLES.length; i++) if (RK_AD_SAMPLES[i].id === id) return RK_AD_SAMPLES[i];
  return null;
}
function rkAdVideoUrl(ad) {
  var f = String(rkAdMainVideo(ad) || '');
  if (!f) return '';
  if (/^idb:/.test(f)) { return rkMediaUrls[f] || ''; }        /* v544 — 내 폰에 올린 영상을 메모리 주소로 */
  if (/^(https?:|data:|blob:|\/)/.test(f)) return f;
  return 'assets/' + f.replace(/^assets\//, '');
}
var RK_AD_SOUND_VOL = 0.65;
function rkAdSoundUp(v) {
  try {
    if (typeof rkBgm !== 'undefined') {
      if (rkBgm.off) rkBgm.off = false;
      try { rkBgm.userOff = false; } catch (e3) {}
      if (!(Number(rkBgm.vol) >= 0.15)) rkBgm.vol = RK_AD_SOUND_VOL;
      try { rkBgmPaint(); } catch (e5) {}
    }
    if (v) {
      try { v.muted = false; } catch (e0) {}
      var cur = 0;
      try { cur = parseFloat(v.volume); if (!isFinite(cur)) cur = 0; } catch (e1) { cur = 0; }
      /* 영상 쪽이 15% 미만(무음·1%)이면 오른쪽 아래 표시와 같은 값으로 맞춘다 */
      if (!(cur > 0.15) || cur > 0.85) { try { v.volume = Number(rkBgm.vol) || RK_AD_SOUND_VOL; } catch (e2) {} }
    }
    /* v557 — 광고·기본영상 2·3·4 중에 rkBgmPlay 를 부르면 1번 기본영상 배경음이 다시 겹친다. 광고 중에는 부르지 않는다. */
    if (!(window.rkAd && rkAd.on)) {
      try { if (typeof rkBgm !== 'undefined') rkBgmPlay(rkBgm.mood || 'heavy', true); } catch (e6) {}
    }
    try { rkTvVolSyncVideo(); } catch (e8) {}
  } catch (e7) {}
}
function rkAdBasePaint() {
  var all = RK_AD_BASES.length || 1;
  var n = parseInt(rkAd.baseN, 10);
  if (!n || n < 1 || n > all) n = 0;
  var cnt = document.getElementById('tv-count');
  if (cnt) cnt.textContent = (n || 1) + ' / ' + all;
  var bs = document.querySelectorAll('#ad-base-strip .ad-bnum');
  try { rkAdBasePinPaint(); } catch (ePin0) {}
  for (var i = 0; i < bs.length; i++) {
    bs[i].classList.toggle('on', String(bs[i].getAttribute('data-ord')) === String(n));
    bs[i].setAttribute('aria-pressed', String(bs[i].getAttribute('data-ord')) === String(n) ? 'true' : 'false');
  }
  /* v598 — 지금 트는 영상 줄(▶ 2번 · 올인원 AI 레키 소개 · 2026-12-15 발행)과 [더보기] 목록을 같이 맞춘다 */
  try { rkAdMorePaint(n); } catch (eMore) {}
  return true;
}
function rkAdPaint(ad) {
  var frame = document.getElementById('tv-frame');
  var hand = document.querySelector('#tv-marq .tv-marq-hand');
  var marq = document.getElementById('tv-marq');
  var back = document.getElementById('tv-ad-back');
  var live = !!(ad && (!ad.base || ad.video));          /* 기본영상 2~4편도 '광고처럼' 한 편을 틀어 둔 상태 */
  var liveAd = !!(live && !ad.base);                    /* 업체 광고(샘플 포함) */
  if (frame) { try { frame.classList.toggle('ad-on', live); frame.classList.toggle('ad-live', liveAd); } catch (e0) {} }
  /* v543 — 광고 업체 영상일 때는 [광고] 배지 대신 [업체명][전화] 배지가 그 자리에 온다 */
  var adBtn = document.getElementById('tv-ad-btn');
  if (adBtn) { try { adBtn.hidden = liveAd; } catch (eAbtn) {} }
  if (hand) hand.textContent = liveAd ? (' ' + ad.name + ' · ' + ad.tel) : '렉카연대 1599-4984';
  if (marq) marq.setAttribute('aria-label', liveAd ? ('광고 ' + ad.name + ' ' + ad.tel) : '렉카연대 1599-4984');
  /* v554 — "↩ 렉카연대 기본 영상" 배지는 업체 광고 영상일 때만. 기본영상 1·2·3·4 편에는 큰 배지가 영상을 가리지 않게 숨긴다. */
  if (back) back.hidden = !liveAd;
  /* v543 — 광고 업체 영상일 때만 왼쪽 위에 [업체명][전화] 배지 */
  var chip = document.getElementById('tv-ad-live');
  var chipTx = document.getElementById('tval-name-tx');
  var chipTel = document.getElementById('tval-tel');
  if (chip) chip.hidden = !liveAd;
  if (chipTx) chipTx.textContent = liveAd ? String(ad.name || '광고') : '';
  if (chipTel) {
    var t = String((liveAd && ad.tel) || '1599-4984').replace(/[^0-9]/g, '') || '15994984';
    chipTel.setAttribute('href', 'tel:' + t);
    chipTel.setAttribute('aria-label', (liveAd && ad.name ? ad.name : '광고') + ' 바로 전화');
  }
  try { rkAdBasePaint(); } catch (eB) {}
  var items = document.querySelectorAll('#ad-list .ad-item');
  for (var i = 0; i < items.length; i++) {
    if (items[i].getAttribute('data-base')) continue;
    items[i].classList.toggle('on-active', liveAd && items[i].getAttribute('data-id') === ad.id);
  }
}
function rkAdPlay(ad) {
  if (!ad) return false;
  if (ad.base && !ad.video) { rkAd.baseN = parseInt(ad.ord, 10) || 1; return rkAdReset(true); }
  /* v544 — 광고주가 이 폰에 올린 영상(IndexedDB)은 처음 불러올 때 메모리 주소를 만든 뒤 재생 */
  var mainF = String(rkAdMainVideo(ad) || '');
  if (/^idb:/.test(mainF) && !rkMediaUrls[mainF]) {
    try { setToast(' 광고주님 영상을 준비하고 있어요…'); } catch (eMy) {}
    rkMediaResolve(mainF, function () { try { rkAdPlay(ad); } catch (eMy2) {} });
    return true;
  }
  var url = rkAdVideoUrl(ad);
  if (!url) { try { setToast('이 광고에는 영상 주소가 없습니다 — [ 광고주 코드]로 영상을 올리거나 제작 의뢰를 넣어 주세요.'); } catch (e) {} return false; }
  var els = (typeof rkTvLayers === 'function') ? rkTvLayers() : [];
  if (!els.length) return false;
  try { if (rkTv.mode !== 'tv' && typeof rkTvSet === 'function') rkTvSet('tv'); } catch (eM) {}
  var v = els[rkTv.act] || els[0];
  if (!v) return false;
  if (!rkAd.on) rkAd.prevI = rkTv.i || 0;
  rkAd.on = 1;
  /* v556 — 광고·기본영상 2/3/4 로 바꾸면 기본영상 배경음(#tv-bgm-a·b)과 사이렌·에어혼을 즉시 멈춘다 */
  try { rkBgmPauseAll(); } catch (eBg2) {}
  try { rkSirenHalt(); rkHornHalt(); } catch (eSn2) {}
  rkAd.id = String(ad.id || '');
  rkAd.at = Date.now();
  rkAd.src = url;
  rkAd.baseN = ad.base ? (parseInt(ad.ord, 10) || 1) : 0;   /* v543 — 업체 광고면 0(기본영상 아님) */
  var spare = (els.length > 1) ? els[1 - rkTv.act] : null;
  if (spare) {
    try { spare.pause(); } catch (e1) {}
    try { spare.loop = false; } catch (e2) {}
    /* v546 — 안 보는 레이어는 영상 주소를 내려 받지 않는다(지연 로딩 · 디코더 누수 방지) */
    if (!ad.base) { try { spare.removeAttribute('src'); spare.load(); } catch (e2b) {} }
  }
  rkTv.xfade = 0;
  rkTv.wait = 0;
  for (var k = 0; k < els.length; k++) {
    try { els[k].classList.toggle('on', els[k] === v); } catch (e3) {}
    try { els[k].muted = true; } catch (e4) {}
    if (els[k] !== v) { try { els[k].pause(); } catch (e4b) {} }   /* v546 — 이전 영상은 즉시 멈춘다(겹칩 방지) */
  }
  /* v552 — 사용자가 [1][2][3][4]·‹›·스와이프·업체 광고로 직접 고른 경우에는 소리(내레이션·BGM)를 켜 둔다.
     rkTvPlay 가 다시 muted=true 로 되돌리지 않도록 rkAd.sound 를 보고 판단한다. */
  if (rkAd.sound) rkAdSoundUp(v);
  /* v546 — 기본영상 2·3·4·광고는 한 편이 끝나면 다음 편(1→2→3→4→선별광고→1)으로 이어서 재생한다
     v593(#86013·#86042) — [고정] 고정 중인 기본영상은 한 편이 끝나면 1번으로 돌아가지 않고 그 영상만 자체 반복(loop)한다 */
  try { v.loop = (typeof rkAdPinVideoOn === 'function') ? rkAdPinVideoOn() : false; } catch (e5) {}
  if (v.getAttribute('src') !== url) {
    try { v.setAttribute('src', url); } catch (e6) {}
    try { v.load(); } catch (e7) {}
  } else {
    try { v.currentTime = 0; } catch (e8) {}
  }
  rkAdPaint(ad);
  if (!rkAd.noRot) { try { rkAdRotStart(ad); } catch (eRot) {} }
  try { rkTvPlay(); } catch (e9) {}
  try { setTimeout(function () { try { rkTvPlay(); } catch (e0) {} }, 300); } catch (e10) {}
  return true;
}
function rkAdReset(quiet) {
  var was = rkAd.on;
  try { rkAdRotStop(); } catch (eRot0) {}
  rkAd.on = 0;
  rkAd.id = '';
  rkAd.src = '';
  rkAd.baseN = 1;                       /* v543 — 기본영상으로 돌아오면 1번부터 */
  var els = (typeof rkTvLayers === 'function') ? rkTvLayers() : [];
  for (var k = 0; k < els.length; k++) { try { els[k].loop = false; } catch (e0) {} }
  rkAdPaint(null);
  try { if (typeof rkTvScene === 'function') rkTvScene(rkAd.prevI || 0, true); } catch (e1) {}
  /* v556 — 기본영상으로 돌아오면 배경음이 다시 정상으로 나온다 */
  try { if (typeof rkTvPlay === 'function') rkTvPlay(); } catch (eBgm3) {}
  try {
    if (rkTv.mode === 'tv' && !(window.rkAd && rkAd.on)) rkBgmPlay((RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', false);
  } catch (eBgm4) {}
  if (!quiet && was) { try { setToast('↩ 렉카연대 기본 영상으로 돌아왔습니다.'); } catch (e2) {} }
  return true;
}
function rkAdFail() {
  var ad = rkAd.id ? rkAdsFind(rkAd.id) : null;
  try { setToast(' ' + ((ad && ad.name) || '광고') + ' 영상을 열지 못해 기본 영상으로 돌아왔습니다.'); } catch (e) {}
  try { rkAdReset(true); } catch (e2) {}
}
window.rkAdPlay = rkAdPlay;
window.rkAdReset = rkAdReset;
window.rkAdFail = rkAdFail;
var RK_ICO_TAG = '<svg class="rk-ico rk-ico-in" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-tag"/></svg>';
var RK_ICO_TEL = '<svg class="rk-ico rk-ico-in" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-phone"/></svg>';
function rkAdVidChips(ad) {
  if (!ad) return '';
  var h = '', title = '';
  try { title = rkAdVideoTitle(rkAdMainVideo(ad)); } catch (e0) { title = ''; }
  if (title) h += '<span class="ad-vid-l v">' + rkIcoUse('i-film', 11, '') + '<span>' + rkAdEsc(title) + '</span></span>';
  var pub = rkAdPubFull(ad.pub);
  if (pub) h += '<span class="ad-vid-l"><span>' + rkAdPubShort(pub) + ' 등록</span></span>';
  else if (ad.from || ad.to) {
    var f = rkAdPubShort(ad.from), t = rkAdPubShort(ad.to);
    var tx = (f && t) ? ('노출 ' + f + '~' + t) : (f ? ('노출 ' + f + '~') : (t ? ('노출 ~' + t) : ''));
    if (tx) h += '<span class="ad-vid-l"><span>' + rkAdEsc(tx) + '</span></span>';
  }
  return h ? ('<span class="ad-vid">' + h + '</span>') : '';
}
function rkAdCardHtml(ad, tagTx, tagCls) {
  var tel = String(ad.tel || '').replace(/[^0-9]/g, '');
  return '<div class="ad-item' + (ad.sample ? ' sample' : '') + (!ad.sample && !ad.base ? ' live' : '') + (!ad.sample && !ad.base && rkAdMode(ad) === 'phone' ? ' mode-phone' : '') + '" role="button" tabindex="0" data-id="' + rkAdEsc(ad.id) + '"'
    + ' onclick="rkAdPick(\'' + rkAdEsc(ad.id) + '\')"'
    + ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();rkAdPick(\'' + rkAdEsc(ad.id) + '\');}"'
    + ' aria-label="' + rkAdEsc(ad.name) + ' 광고 — 누르면 맨 위 영상이 이 업체 광고로 바뀝니다">'
    + '<span class="ad-top"><span class="ad-name">' + rkAdEsc(ad.name) + '</span>'
    + '<span class="ad-tag ' + (ad.sample ? 'sample' : tagCls) + '">' + rkAdEsc(ad.sample ? '예시' : tagTx) + '</span></span>'
    + (ad.sample ? '<span class="ad-exnote">예시로 올린 광고입니다. 정확한 견적이 아닙니다. 참고용으로 봐 주세요.</span>' : '')
    + '<span class="ad-sub">' + RK_ICO_TAG + rkAdEsc(ad.kind || '업종 미입력') + (tel ? ' · ' + RK_ICO_TEL + rkAdEsc(ad.tel) : '') + '</span>'
    + rkAdVidChips(ad)
    + '<span class="ad-desc">' + rkAdEsc(ad.desc || '') + '</span>'
    + '<span class="ad-row2">' + (tel ? '<a class="ad-tel" href="tel:' + tel + '" onclick="event.stopPropagation();" aria-label="' + rkAdEsc(ad.name) + ' 전화 걸기">' + rkIcoUse('i-phone', 13, '') + '전화</a>' : '')
    + '<span class="ad-play" style="pointer-events:none;">' + (ad.base ? '↩ 기본 영상으로' : '▶ 누르면 영상 전환') + '</span></span>'
    + '</div>';
}
function rkAdPubOk(p) { return /^\d{4}-\d{2}-\d{2}$/.test(String(p || '')); }
function rkAdPubShort(p) {
  var m = String(p || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? (parseInt(m[2], 10) + '/' + parseInt(m[3], 10)) : '';
}
function rkAdPubFull(p) {
  var m = String(p || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? p : '';
}
function rkAdVideoTitle(v) {
  var f = String(v || '');
  if (!f) return '';
  if (/^idb:/.test(f)) return '광고주가 올린 영상';
  var base = f.replace(/^.*\//, '');
  var i;
  for (i = 0; i < RK_AD_BASES.length; i++) if (String(RK_AD_BASES[i].video || '').replace(/^.*\//, '') === base) return String(RK_AD_BASES[i].name || '');
  for (i = 0; i < RK_AD_EXTRA_PROMOS.length; i++) if (RK_AD_EXTRA_PROMOS[i].file === base) return RK_AD_EXTRA_PROMOS[i].name;
  for (i = 0; i < RK_AD_PRESETS.length; i++) if (String(RK_AD_PRESETS[i][0]).replace(/^.*\//, '') === base) return String(RK_AD_PRESETS[i][1]).trim();
  return base.replace(/\.(mp4|webm|mov|m4v)$/i, '').slice(0, 28);
}
function rkAdSlotTitle(i) {
  var b = RK_AD_BASES[i] || {};
  var raw = String(b.video || '');
  if (/^idb:/.test(raw)) return '관리자가 바꾼 영상';
  var cur = raw.replace(/^assets\//, '');
  var def = String(RK_AD_BASE_DEF[i] || '');
  if (cur && def && cur !== def) return rkAdVideoTitle(cur) || String(b.name || '');
  return String(b.name || '');
}
function rkAdPromoRows() {
  var rows = [], used = {}, i, b;
  for (i = 0; i < RK_AD_BASES.length; i++) {
    b = RK_AD_BASES[i];
    rows.push({ ord: i + 1, file: String(b.video || '').replace(/^assets\//, ''), name: rkAdSlotTitle(i),
      len: String(b.len || b.kind || ''), pub: String(b.pub || '') });
    if (b.video) used[String(b.video).replace(/^assets\//, '')] = 1;
  }
  for (i = 0; i < RK_AD_EXTRA_PROMOS.length; i++) {
    var p = RK_AD_EXTRA_PROMOS[i];
    if (used[p.file]) continue;
    rows.push({ ord: 0, file: p.file, name: p.name, len: p.len, pub: p.pub });
  }
  return rows;
}
function rkAdPromoListHtml(curN) {
  var rows = rkAdPromoRows(), h = '', i, r, pf;
  for (i = 0; i < rows.length; i++) {
    r = rows[i];
    pf = rkAdPubFull(r.pub);
    h += '<span class="ad-pl' + (r.ord && r.ord === curN ? ' on' : '') + '">'
      + '<span class="ad-pl-n">' + (r.ord ? r.ord : '＋') + '</span>'
      + '<span class="ad-pl-tx"><b>' + rkAdEsc(r.name) + '</b><i>'
      + (pf ? (pf + ' 발행 · ') : '') + rkAdEsc(r.len || '홍보영상') + '</i></span>'
      + '<button type="button" class="ad-pl-play" onclick="event.stopPropagation(); return rkAdPromoPlayAt(' + i + ')" aria-label="'
      + rkAdEsc(r.name) + ' 재생"><b aria-hidden="true">▶</b> 재생</button></span>';
  }
  return h;
}
function rkAdNowHtml(n) {
  if (n >= 1 && n <= RK_AD_BASES.length) {
    var b = RK_AD_BASES[n - 1], pf = rkAdPubFull(b.pub);
    return '<b>▶ ' + n + '번</b> · ' + rkAdEsc(rkAdSlotTitle(n - 1)) + (pf ? (' · ' + pf + ' 발행') : '');
  }
  var ad = null;
  try { ad = rkAd.id ? rkAdsFind(rkAd.id) : null; } catch (e0) { ad = null; }
  if (ad) return '<b>▶ ' + rkAdEsc(ad.name) + '</b> · ' + (ad.base ? '홍보영상' : '업체 광고') + ' 재생 중';
  return '<b>▶ 1번</b> · ' + rkAdEsc(RK_AD_BASES[0].name) + '부터 시작합니다';
}
var rkAdMoreOpen = false;
function rkAdMorePaint(curN) {
  var btn = document.getElementById('ad-promo-more');
  var list = document.getElementById('ad-promo-list');
  var now = document.getElementById('ad-base-now');
  if (now) now.innerHTML = rkAdNowHtml(curN);
  if (btn) {
    btn.innerHTML = rkAdMoreOpen
      ? '<b aria-hidden="true">▲</b> 홍보영상 목록 접기'
      : '<b aria-hidden="true">▼</b> 홍보영상 더보기 · 전체 목록 (' + rkAdPromoRows().length + '편)';
    btn.setAttribute('aria-expanded', rkAdMoreOpen ? 'true' : 'false');
  }
  if (list) {
    list.hidden = !rkAdMoreOpen;
    list.innerHTML = rkAdMoreOpen ? rkAdPromoListHtml(curN) : '';
  }
  return true;
}
function rkAdMoreToggle() {
  rkAdMoreOpen = !rkAdMoreOpen;
  var n = parseInt(rkAd.baseN, 10);
  if (!n || n < 1 || n > RK_AD_BASES.length) n = 0;
  try { rkAdMorePaint(n); } catch (e0) {}
  if (rkAdMoreOpen) {
    try {
      var list = document.getElementById('ad-promo-list');
      if (list) list.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (e1) {}
  }
  return false;
}
window.rkAdMoreToggle = rkAdMoreToggle;
function rkPromoAdOf(r) {
  var file = String(r.file || '').replace(/^assets\//, '');
  var id = 'promo-' + file.replace(/[^A-Za-z0-9]/g, '').slice(-20);
  var pf = rkAdPubFull(r.pub);
  RK_PROMO_ADS[id] = { id: id, base: 1, ord: 0, tag: '홍보영상',
    name: String(r.name || '렌카연대 홍보영상'),
    kind: String(r.len || '홍보영상') + (pf ? (' · ' + pf + ' 발행') : ''),
    desc: '', tel: '1599-4984', video: file };
  return RK_PROMO_ADS[id];
}
function rkAdPromoPlayAt(i) {
  var rows = rkAdPromoRows(), r = rows[parseInt(i, 10) || 0];
  if (!r) return false;
  if (r.ord) { try { closeAdSheet(); } catch (e0) {} return rkBasePick(r.ord); }
  try { closeAdSheet(); } catch (e1) {}
  rkAd.sound = 1;
  var a = rkPromoAdOf(r);
  var ok = false;
  try { ok = rkAdPlay(a); } catch (e2) { ok = false; }
  if (ok) {
    rkAd.baseN = 0;                       /* 슬롯 영상이 아니므로 1~4번 어느 것도 켜지 않는다 */
    try { rkAdBasePaint(); } catch (e3) {}
    try { rkAdPaint(a); } catch (e4) {}
  }
  try { setToast(ok ? ('▶ ' + r.name + (rkAdPubFull(r.pub) ? (' · ' + rkAdPubFull(r.pub) + ' 발행') : '') + ' 재생') : '영상을 열지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e5) {}
  return false;
}
window.rkAdPromoPlayAt = rkAdPromoPlayAt;
function rkAdBaseCardHtml() {
  var btns = '';
  for (var i = 0; i < RK_AD_BASES.length; i++) {
    var b = RK_AD_BASES[i];
    var ps = rkAdPubShort(b.pub), pf = rkAdPubFull(b.pub);
    btns += '<button type="button" class="ad-bnum" data-ord="' + b.ord + '" aria-pressed="false"'
      + ' onclick="event.stopPropagation(); return rkBasePick(' + b.ord + ')"'
      + ' aria-label="' + b.ord + '번 — ' + rkAdEsc(b.name) + (pf ? (' · ' + pf + ' 발행') : '') + '">'
      + '<b>' + b.ord + '</b><span class="ad-bt">' + rkAdEsc(b.short || b.tag || '') + '</span>'
      + '<i class="ad-bd">' + rkAdEsc(ps) + '</i></button>';
  }
  return '<div class="ad-item ad-base" data-base="1" role="group" aria-label="기본영상 1·2·3·4 고르기">'
    + '<span class="ad-top"><span class="ad-name">' + rkAdEsc(RK_AD_BASE.name) + '</span><span class="ad-tag base">기본 영상</span></span>'
    + '<span class="ad-sub">' + RK_ICO_TAG + rkAdEsc(RK_AD_BASE.kind) + ' · ' + RK_ICO_TEL + rkAdEsc(RK_AD_BASE.tel) + '</span>'
    + '<span class="ad-desc">번호를 누르면 맨 위 영상이 바로 바뀝니다. 버튼마다 <b>제목과 발행일</b>이 적혀 있어 어떤 영상인지 한눈에 보입니다.</span>'
    + '<span class="ad-base-strip" id="ad-base-strip">' + btns + '</span>'
    + '<span class="ad-base-now" id="ad-base-now" role="status" aria-live="polite"><b>▶ 1번</b> · ' + rkAdEsc(RK_AD_BASE.name) + '</span>'
    + '<button type="button" class="ad-base-more" id="ad-promo-more" aria-expanded="false" aria-controls="ad-promo-list"'
    + ' onclick="event.stopPropagation(); return rkAdMoreToggle()"><b aria-hidden="true">▼</b> 홍보영상 더보기 · 전체 목록 (4편)</button>'
    + '<span class="ad-promo-list" id="ad-promo-list" hidden></span>'
    /* v593(#86013·#86042) — 누르면 아무것도 안 되는 껍데기 안내문(ad-play)을 없애고,
       [전화]와 [[고정] 영상 고정]을 한 줄에 나란히 놓아 카드 아래를 반듯하게 마무리한다 */
    + '<span class="ad-row2 ad-base-row"><a class="ad-tel" href="tel:15994984" onclick="event.stopPropagation();" aria-label="렉카연대 1599-4984 전화">' + rkIcoUse('i-phone', 13, '') + '전화</a>'
    + '<button type="button" class="ad-base-pin" id="ad-base-pin" onclick="event.stopPropagation(); return rkAdBasePinToggle()" aria-pressed="false"><b aria-hidden="true">🔄</b>1→2→3→4 순환 중<span>· 누르면 지금 고정</span></button></span>'
    + '<button type="button" class="ad-adm-set" onclick="event.stopPropagation(); return rkAdAdminVideo()" aria-label="관리자 영상 설정 — 기본영상 4번 교체와 첫 화면 시작영상 지정(관리자 인증 인증)">'
    + rkIcoUse('i-lock', 12, '') + '<span>관리자 영상 설정</span></button>'
    + '</div>';
}
var RK_AD_PAGE = 20;
var rkAdPageN = RK_AD_PAGE;
function rkAdsMore() {
  rkAdPageN += RK_AD_PAGE;
  try { rkAdsPaint(); } catch (e) {}
  return false;
}
function rkAdsPaint() {
  var box = document.getElementById('ad-list');
  if (!box) return;
  var live = rkAdsLive();
  var html = '';
  html += rkAdBaseCardHtml();
  if (live.length) html += '<div class="ad-sec">' + rkIcoUse('i-mega', 13, '') + '지금 광고 중인 업체 <span class="ad-cnt">' + live.length + '곳</span></div>';
  var show = Math.min(live.length, rkAdPageN);
  for (var i = 0; i < show; i++) html += rkAdCardHtml(live[i], String(live[i].status) === 'waiting' ? ('대기 ' + (live[i].queueNo || 1) + '번') : '노출 중', '');
  if (live.length > show) html += '<button type="button" class="ad-more" onclick="rkAdsMore()">' + rkIcoUse('i-plus', 13, '') + '광고 ' + (live.length - show) + '곳 더 보기 (20개씩)</button>';
  html += '<div class="ad-sec sample-sec">' + rkIcoUse('i-sparkle', 13, '') + '예시 광고 — 참고용</div>'
    + '<p class="ad-samnote">아래는 <b>예시로 올린 광고</b>입니다. 실제 광고주가 결제한 광고가 아니며 <b>정확한 견적이 아닙니다.</b> 참고용으로만 봐 주세요. (정원·회차·매출 계산에 포함되지 않습니다.)</p>';
  for (var j = 0; j < RK_AD_SAMPLES.length; j++) html += rkAdCardHtml(RK_AD_SAMPLES[j], '샘플', 'sample');
  box.innerHTML = html;
  try { if (window.rkRadEqBuild) rkRadEqBuild(); } catch (eEq) {}
  rkAdBasePaint();
  rkAdPaint(rkAd.on ? rkAdsFind(rkAd.id) : null);
  try { rkAdPreloadNext(); } catch (ePn) {}
}
window.rkAdsMore = rkAdsMore;
function rkAdPreloadNext() {
  try {
    var c = navigator.connection || {};
    var slow = /(^|-)2g$/.test(String(c.effectiveType || '')) || /(^|-)3g$/.test(String(c.effectiveType || ''));
    if (slow) return false;
    var nextUrl = '';
    try {
      var bases = RK_AD_BASES, n = parseInt(rkAd.baseN, 10) || 0;
      if (!rkAd.on || rkAd.on === 0) return false;
      if (rkAd.baseN) { var b = bases[rkAd.baseN] || null; nextUrl = b ? rkAdVideoUrl(b) : ''; }
    } catch (e0) {}
    if (!nextUrl) return false;
    var el = document.getElementById('rk-vpre');
    if (!el) {
      el = document.createElement('video');
      el.id = 'rk-vpre';
      el.muted = true;
      el.setAttribute('playsinline', '');
      el.preload = 'auto';
      el.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
      document.body.appendChild(el);
    }
    if (el.getAttribute('src') !== nextUrl) { el.setAttribute('src', nextUrl); try { el.load(); } catch (e1) {} }
    return true;
  } catch (e2) { return false; }
}
window.rkAdPreloadNext = rkAdPreloadNext;
(function () {
  function bind() {
    try {
      var vs = document.querySelectorAll('#tv-vid-a, #tv-vid-b');
      for (var i = 0; i < vs.length; i++) {
        if (vs[i].getAttribute('data-v547err')) continue;
        vs[i].setAttribute('data-v547err', '1');
        vs[i].addEventListener('error', function () {
          try {
            if (!rkAd.on || !this.classList.contains('on')) return;
            var ad = rkAdsFind(rkAd.id);
            var fr = document.getElementById('tv-frame');
            if (!fr) return;
            var p = document.getElementById('rk-tv-poster');
            if (!p) {
              p = document.createElement('div');
              p.id = 'rk-tv-poster';
              p.style.cssText = 'position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background-image:linear-gradient(160deg,#0b3a53,#0369a1 55%,#0ea5e9);color:#fff;font-weight:900;text-align:center;padding:14px;';
              fr.appendChild(p);
            }
            p.innerHTML = '<span style="font-size:15px;letter-spacing:-.4px;">' + rkAdEsc((ad && ad.name) || '렉카연대 24시') + '</span>'
              + '<span style="font-size:11.5px;font-weight:800;opacity:.9;">영상을 재생하지 못했습니다 — 포스터로 보여 드립니다</span>'
              + ((ad && ad.tel) ? '<a href="tel:' + String(ad.tel).replace(/[^0-9]/g, '') + '" style="margin-top:4px;padding:7px 12px;border-radius:999px;background:#fff;color:#0369a1;font-size:12px;font-weight:900;text-decoration:none;">' + rkAdEsc(ad.tel) + ' 전화</a>' : '');
            p.hidden = false;
            setTimeout(function () { try { if (p) p.hidden = true; rkBaseStep(1); } catch (e2) {} }, 2600);
          } catch (e3) {}
        });
      }
    } catch (e4) {}
  }
  try { bind(); } catch (e) {}
  try { document.addEventListener('DOMContentLoaded', function () { setTimeout(bind, 500); }); } catch (e5) {}
})();
try {
  setTimeout(function () {
    try {
      var n = rkAdStartBase();
      /* v593 — [고정] 고정한 영상이 있으면 관리자가 정한 시작영상보다 고정이 우선이다 */
      if (n > 1 && typeof rkBasePick === 'function' && !(typeof rkAdBasePin === 'function' && rkAdBasePin())) rkBasePick(n, true);
    } catch (e) {}
  }, 2600);
} catch (eSt) {}
function rkAdPick(id) {
  var ad = rkAdsFind(id);
  if (!ad) return false;
  try { closeAdSheet(); } catch (e0) {}
  rkAd.sound = 1;                     /* v552 — 손님이 직접 골랐으니 소리도 켠다 */
  try { rkAdPlay(ad); } catch (e1) {}
  try {
    setToast(ad.base
      ? (ad.video ? ('▶ 기본영상 ' + ad.ord + ' / ' + RK_AD_BASES.length + ' — ' + ad.name) : '↩ 렉카연대 기본 영상으로 돌아왔습니다.')
      : (' ' + ad.name + ' 광고 영상으로 바꿨습니다 — 왼쪽 위 [전화] 로 바로 연결됩니다.'));
  } catch (e2) {}
  return false;
}
function rkAdAdminVideo() {
  var key = '';
  try { key = admKey(); } catch (eK) { key = ''; }
  try { if (typeof closeAdSheet === 'function') closeAdSheet(); } catch (e0) {}
  try { window._rkAdminWant = 'ads'; } catch (e1) {}
  try { if (typeof openAdminSheet === 'function') openAdminSheet(); } catch (e2) {}
  if (!key) { try { setToast('관리자 인증를 넣으면 기본영상 4번과 첫 화면 시작영상을 바로 바꿀 수 있습니다.'); } catch (e3) {} }
  return false;
}
try { window.rkAdAdminVideo = rkAdAdminVideo; } catch (eAV) {}
function rkBasePick(n, quiet) {
  n = parseInt(n, 10) || 1;
  var b = RK_AD_BASES[n - 1];
  if (!b) return false;
  /* v546 — 사용자가 직접 고르면(quiet 아님) 소리 켬, 자동 이어짐(quiet)은 무음 유지 */
  rkAd.sound = quiet ? 0 : 1;
  /* v588(#82031) — 번호를 누를 때마다 광고현황 창을 닫아 메인으로 튕기게 하던 줄을 없앴다 */
  if (!b.video) { rkAd.baseN = 1; try { rkAdReset(true); } catch (e0) {} }
  else { try { if (rkAdPlay(b)) rkAd.baseN = n; } catch (e1) {} }
  try { rkAdBasePaint(); } catch (e2) {}
  /* v593(#86013·#86042) — [고정] 고정 중에 번호를 누르면 그 번호로 고정이 따라가고, 그 영상만 자체 반복한다 */
  try {
    if (rkAdBasePin()) {
      localStorage.setItem(RK_AD_PIN_KEY + '_n', String(n));
      rkAdPinLoop(n >= 2);
      try { rkAdBasePinPaint(); } catch (ePp) {}
    }
  } catch (eP1) {}
  if (!quiet) {
    try { setToast('▶ 기본영상 ' + n + ' / ' + RK_AD_BASES.length + ' — ' + b.name); } catch (e3) {}
  }
  return false;
}
function rkBaseStep(d) {
  var all = RK_AD_BASES.length || 1;
  var n = parseInt(rkAd.baseN, 10) || 0;
  /* v588(#82031) — 고정([고정]) 중이면 다른 번호로 넘어가지 않고 그 영상만 반복 */
  try { if (rkAdBasePin()) { var pin = rkAdBasePinN(); if (pin) return rkBasePick(pin, true); } } catch (eP0) {}
  if (n < 1) return rkBasePick(1);          /* 업체 광고를 보던 중이면 기본영상 1번부터 */
  n += (d > 0 ? 1 : -1);
  if (n < 1) n = all;
  if (n > all) n = 1;
  return rkBasePick(n);
}
var RK_AD_PIN_KEY = 'rk_ad_base_pin';
function rkAdBasePin() {
  try { return localStorage.getItem(RK_AD_PIN_KEY) === '1'; } catch (e) { return false; }
}
function rkAdBasePinN() {
  try { return parseInt(localStorage.getItem(RK_AD_PIN_KEY + '_n') || '0', 10) || 0; } catch (e) { return 0; }
}
function rkAdPinVideoOn() {
  try {
    if (!rkAdBasePin()) return false;
    if (!(window.rkAd && rkAd.on)) return false;
    return (parseInt(rkAd.baseN, 10) || 0) >= 2;      /* 1번은 영상이 아니라 장면 세트 — 세트가 한 바퀴 돌게 둔다 */
  } catch (e) { return false; }
}
function rkAdPinLoop(on) {
  try {
    var vs = (typeof rkTvLayers === 'function') ? rkTvLayers() : [];
    for (var i = 0; i < vs.length; i++) { try { vs[i].loop = !!on; } catch (e0) {} }
  } catch (e1) {}
  return true;
}
function rkAdBasePinPaint() {
  var b = document.getElementById('ad-base-pin');
  if (!b) return false;
  var on = rkAdBasePin();
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  /* v593(#86013) — 고정 중에는 몇 번 영상이 고정됐는지 버튼에 그대로 적는다 */
  var pn = on ? (rkAdBasePinN() || parseInt(rkAd.baseN, 10) || 1) : 0;
  b.innerHTML = on
    ? '<b aria-hidden="true">📌</b>' + pn + '번 영상 고정 중<span>· 누르면 순환</span>'
    : '<b aria-hidden="true">🔄</b>1→2→3→4 순환 중<span>· 누르면 지금 고정</span>';
  return true;
}
function rkAdBasePinToggle() {
  var on = !rkAdBasePin();
  try {
    if (on) {
      var n = parseInt(rkAd.baseN, 10) || parseInt(rkAdBasePinN(), 10) || 1;
      localStorage.setItem(RK_AD_PIN_KEY, '1');
      localStorage.setItem(RK_AD_PIN_KEY + '_n', String(n));
      try { setToast('📌 기본영상 ' + n + '번 고정 — 이 영상만 반복 재생합니다.'); } catch (e0) {}
    } else {
      localStorage.removeItem(RK_AD_PIN_KEY);
      localStorage.removeItem(RK_AD_PIN_KEY + '_n');
      try { setToast('🔄 1→2→3→4 순환 — 차례로 넘어갑니다.'); } catch (e1) {}
    }
  } catch (e2) {}
  /* v593(#86013·#86042) — 고정 켜면 지금 영상이 끊김 없이 자체 반복, 해제하면 끝날 때 다음 편으로 */
  try { rkAdPinLoop(on && rkAdPinVideoOn()); } catch (eL) {}
  try { rkAdBasePinPaint(); } catch (e3) {}
  return false;
}
window.rkAdBasePinToggle = rkAdBasePinToggle;
window.rkAdBasePinPaint = rkAdBasePinPaint;
window.rkAdPinVideoOn = rkAdPinVideoOn;
window.rkAdPinLoop = rkAdPinLoop;
try {
  document.addEventListener('DOMContentLoaded', function () {
    try { rkAdBasePinPaint(); } catch (e0) {}
    try { if (rkAdBasePin()) { var n = rkAdBasePinN(); if (n) setTimeout(function () { try { rkBasePick(n, true); } catch (e1) {} }, 900); } } catch (e2) {}
  });
} catch (ePin) {}
try {
  document.addEventListener('DOMContentLoaded', function () {
    try {
      var done = localStorage.getItem('rk_ad_pin_default_v599');
      var pinNow = localStorage.getItem(RK_AD_PIN_KEY);
      var ord0 = [];
      try { ord0 = rkAdOrder(); } catch (eOrd0) { ord0 = []; }
      var st0 = localStorage.getItem(RK_AD_START_KEY);
      if (!done && pinNow === null && !ord0.length && !st0) {
        localStorage.setItem(RK_AD_PIN_KEY, '1');
        localStorage.setItem(RK_AD_PIN_KEY + '_n', '2');
        localStorage.setItem('rk_ad_pin_default_v599', '1');
        try { rkAdBasePinPaint(); } catch (e0) {}
        setTimeout(function () {
          try { if (typeof rkBasePick === 'function') rkBasePick(2, true); } catch (e1) {}
          try { rkAdBasePinPaint(); } catch (e2) {}
        }, 320);
      }
    } catch (e3) {}
  });
} catch (e4) {}
var RK_AD_MAX_MAIN = 5;
var RK_AD_SCHED = { all: '24시간', day: '주간 06~18시', night: '야간 18~06시', custom: '직접 지정' };
function rkAdHm(v) {
  var m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return -1;
  var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
  if (h > 23 || mi > 59) return -1;
  return h * 60 + mi;
}
function rkAdSchedNorm(v) {
  v = v || {};
  var m = String(v.mode || v.m || 'all');
  if (!RK_AD_SCHED[m]) m = 'all';
  var f = String(v.from || v.f || ''), t = String(v.to || v.t || '');
  if (m === 'custom' && (rkAdHm(f) < 0 || rkAdHm(t) < 0)) m = 'all';
  return { mode: m, from: m === 'custom' ? f : '', to: m === 'custom' ? t : '' };
}
function rkAdSchedOf(ad) { return rkAdSchedNorm(ad && ad.sched); }
function rkAdSchedText(ad) {
  var s = rkAdSchedOf(ad);
  if (s.mode === 'custom') return s.from + '~' + s.to;
  return RK_AD_SCHED[s.mode] || '24시간';
}
function rkAdSchedOn(ad, now) {
  var s = rkAdSchedOf(ad);
  var d = now instanceof Date ? now : new Date();
  var cur = d.getHours() * 60 + d.getMinutes();
  var a, b;
  if (s.mode === 'all') return true;
  if (s.mode === 'day') { a = 6 * 60; b = 18 * 60; return cur >= a && cur < b; }
  if (s.mode === 'night') { a = 18 * 60; b = 6 * 60; }
  else { a = rkAdHm(s.from); b = rkAdHm(s.to); if (a < 0 || b < 0) return true; }
  if (a === b) return true;
  return a < b ? (cur >= a && cur < b) : (cur >= a || cur < b);
}
function rkAdRegionParts(v) {
  var s = String(v || '').replace(/\s+/g, ' ').trim();
  var out = { sido: '', sigungu: '', dong: '', nation: false, raw: s };
  if (!s) return out;
  if (/^(전국|전체|전국공통|전국 공통)$/.test(s)) { out.nation = true; return out; }
  var toks = s.split(' ');
  var i;
  for (i = 0; i < toks.length; i++) {
    var t = toks[i];
    if (!t) continue;
    if (!out.sido && /(특별시|광역시|특별자치시|특별자치도|도|시)$/.test(t) && i === 0) { out.sido = t; continue; }
    if (!out.sigungu && /(시|군|구)$/.test(t)) { out.sigungu = t; continue; }
    if (!out.dong && /(읍|면|동)$/.test(t)) { out.dong = t; continue; }
  }
  if (!out.sido && !out.sigungu && !out.dong) {
    /* 한 토막만 넣은 경우: 동/면/읍이면 동, 시/군/구면 시군구 */
    if (/(읍|면|동)$/.test(s)) out.dong = s;
    else if (/(시|군|구)$/.test(s)) out.sigungu = s;
    else out.sido = s;
  }
  return out;
}
function rkAdLocParts() {
  try {
    var p = (typeof lastPlace !== 'undefined' && lastPlace) ? String(lastPlace) : '';
    return rkAdRegionParts(p);
  } catch (e) { return rkAdRegionParts(''); }
}
function rkAdScopeOf(ad) {
  var s = String((ad && ad.scope) || '');
  if (s === 'nationwide' || s === 'radius') return s;
  return 'district';
}
function rkAdRadiusKm(ad) {
  var r = parseFloat(ad && ad.radiusKm);
  return ([5, 10, 20, 30].indexOf(r) >= 0) ? r : 10;
}
function rkAdHaversine(lat1, lng1, lat2, lng2) {
  var R = 6371, toR = Math.PI / 180;
  var dLat = (lat2 - lat1) * toR, dLng = (lng2 - lng1) * toR;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(lat1 * toR) * Math.cos(lat2 * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
function rkAdMyGeo() {
  var lat = 0, lng = 0;
  try { lat = parseFloat(lastLat); lng = parseFloat(lastLng); } catch (e) {}
  if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) { lat = 0; lng = 0; }
  return { lat: lat, lng: lng };
}
function rkAdDistKm(ad, geo) {
  geo = geo || rkAdMyGeo();
  var alat = parseFloat(ad && ad.lat), alng = parseFloat(ad && ad.lng);
  if (!geo.lat || !geo.lng || !isFinite(alat) || !isFinite(alng) || !alat || !alng) return null;
  return rkAdHaversine(geo.lat, geo.lng, alat, alng);
}
function rkAdRank(ad, loc) {
  var r = rkAdRegionParts(ad && ad.region);
  if (rkAdScopeOf(ad) === 'nationwide') return 3;
  if (rkAdScopeOf(ad) === 'radius') {
    var d = rkAdDistKm(ad);
    if (d !== null) return (d <= rkAdRadiusKm(ad)) ? 0 : 9;   /* 반경 밖이면 후보에서 뺀다 */
    /* 위치 권한이 없으면 시·군·구 기준으로 대체 */
  }
  if (r.nation || !r.raw) return 3;
  loc = loc || rkAdLocParts();
  if (r.dong && loc.dong && r.dong === loc.dong) return 0;
  if (r.sigungu && loc.sigungu && r.sigungu === loc.sigungu) return 1;
  if (r.sido && loc.sido && r.sido === loc.sido) return 2;
  if (!r.dong && !r.sigungu && !r.sido) return 3;
  return 9;
}
function rkAdOnAirNow(ad, now) {
  if (!ad || ad.on === 0) return false;
  var d = now instanceof Date ? now : new Date();
  var day = rkAdDay(d);
  if (ad.from && day < ad.from) return false;
  if (ad.to && day > ad.to) return false;
  return rkAdSchedOn(ad, d);
}
function rkAdLiveSorted(now) {
  var loc = rkAdLocParts();
  var L = rkAdsMerge().filter(function (a) { return rkAdOnAirNow(a, now); });
  L.forEach(function (a) { a.__rank = rkAdRank(a, loc); });
  L.sort(function (a, b) {
    if ((b.paid ? 1 : 0) !== (a.paid ? 1 : 0)) return (b.paid ? 1 : 0) - (a.paid ? 1 : 0);
    if (a.__rank !== b.__rank) return a.__rank - b.__rank;
    return String(a.name).localeCompare(String(b.name));
  });
  return L;
}
function rkAdHeroSel(now) {
  var L = rkAdLiveSorted(now), local = [], nation = [];
  for (var i = 0; i < L.length; i++) {
    if (L[i].tier === 'search') continue;            /* 검색 상단형은 메인 영상 슬롯에 넣지 않는다 */
    if (String(L[i].status) === 'waiting' || String(L[i].status) === 'closed') continue;   /* v547 — 대기·마감은 순환에서 뺀다 */
    if (L[i].__rank <= 2) { if (local.length < 4) local.push(L[i]); }
    else if (L[i].__rank === 3) { if (nation.length < 2) nation.push(L[i]); }
  }
  var out = local.concat(nation);
  return out.slice(0, RK_AD_MAX_MAIN);
}
var rkAdHeroIdx = -1;
function rkAdHeroNext() {
  var L = rkAdHeroSel();
  if (!L.length) { rkAdHeroIdx = -1; return false; }
  rkAdHeroIdx = (rkAdHeroIdx + 1) % L.length;
  rkAd.sound = 0;                     /* v552 — 자동으로 넘어간 광고는 조용히 */
  try { rkAdPlay(L[rkAdHeroIdx]); } catch (e) { return false; }
  return true;
}
function bkBaseKeep() { return false; }
function rkBaseSetDone() {
  if (!window.rkAd || rkAd.on) return false;
  if ((parseInt(rkAd.baseN, 10) || 0) !== 1) return false;
  /* v593(#86013·#86042) — [고정] 1번(엑시언트 장면 세트)을 고정한 상태면 2번으로 넘기지 않고 세트를 다시 돈다 */
  try { if (rkAdBasePin() && (rkAdBasePinN() === 1 || !rkAdBasePinN())) return false; } catch (ePinD) {}
  var sh = document.getElementById('ad-sheet');
  if (sh && !sh.hidden) return false;
  if (typeof rkBasePick !== 'function') return false;
  /* v554 — 관리자가 정한 재생 순서(누른 순번)를 따라 다음 영상으로 */
  var ord = rkBaseOrder(), i = ord.indexOf(1);
  var next = 1;
  if (ord.length <= 1) next = ord[0] || 1;
  else if (i < 0) next = ord[0];
  else if (i === ord.length - 1) next = ord[0];
  else next = ord[i + 1];
  try { rkBasePick(next, true); } catch (e) { return false; }
  return true;
}
function rkAdSlotKey(ad) {
  var r = rkAdRegionParts(ad && ad.region);
  var reg = r.nation || !r.raw ? '전국' : (r.dong || r.sigungu || r.sido || r.raw);
  return reg + '|' + String((ad && ad.category) || '기타').trim();
}
function rkAdSlotCount(regionKey, exceptId) {
  var L = rkAdsMerge().filter(function (a) {
    return a.id !== exceptId && a.tier !== 'search' && rkAdOnAirNow(a);
  });
  var n = 0;
  for (var i = 0; i < L.length; i++) if (rkAdSlotKey(L[i]) === regionKey) n++;
  return n;
}
function rkAdOverbook(region, category, exceptId) {
  var key = rkAdSlotKey({ region: region, category: category });
  var n = rkAdSlotCount(key, exceptId);
  return { key: key, n: n, max: RK_AD_MAX_MAIN, full: n >= RK_AD_MAX_MAIN };
}
function rkFmtTel(d) {
  d = String(d || '').replace(/[^0-9]/g, '');
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  if (d.length === 9) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
  if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);
  return d;
}
var RK_PHONE_WORD = /^(?:전화|전화기|전화창|전화걸기|전화걸어|전화를|전화좀|전화좀걸어|전화좀해|전화연결|통화|통화해|통화하기|통화걸기|다이얼|콜|콜해|전화해|전화해줘|전화걸어줘|전화걸래|전화할래|전화하기)$/;
function rkPhoneIntent(text) {
  var raw = String(text || '').trim();
  if (!raw) return null;
  var low = raw.toLowerCase();
  var num = '';
  try { num = (typeof phoneAny === 'function') ? phoneAny(low) : ''; } catch (e0) { num = ''; }
  if (!num) {
    var m = low.replace(/[^0-9]/g, ' ').match(/(01\d{8,9}|0[2-6]\d{7,8}|1[5-9]\d{2}\d{4})/);
    if (m) num = rkFmtTel(m[1]);
  }
  /* v547 — 한국 번호 형식이 아니면 번호로 쓰지 않는다(잘못 들은 번호로 전화 금지) */
  if (num) {
    var _fx = rkKrPhoneFix(num);
    num = (_fx.ok && !_fx.fixed) ? rkFmtTel(_fx.num) : '';
  }
  /* "전화번호가 뭐야"·"대표번호 알려줘"·"전화 요금" 같은 문의는 제외 */
  if (/번호|요금|얼마|알려|뭐야|무엇|어디|누구/.test(low) && !/연결|걸어|걸기|다이얼|콜해/.test(low)) return null;
  var c = low.replace(/[\s.!?~,]+/g, '');
  var callish = RK_PHONE_WORD.test(c) ||
    /(전화)(를|좀)?(걸어|걸기|걸어줘|연결|해|해줘|창|열어|열어줘)/.test(c) ||
    /(통화|다이얼|콜)(해|해줘|걸어|하기|열어)?$/.test(c);
  if (!callish && !(num && /연결|걸|전화|통화|콜|다이얼/.test(c))) return null;
  if (!callish && !num) return null;
  if (!num && c.length > 18) return null;
  return { num: num || '' };
}
function rkKrPhoneOk(d) {
  d = String(d || '').replace(/[^0-9]/g, '');
  if (!d) return false;
  if (/^01[016789]\d{7,8}$/.test(d)) return true;     /* 010-1234-5678 · 011-123-4567 */
  if (/^0[2-6]\d{7,8}$/.test(d)) return true;         /* 02-123-4567 · 031-123-4567 */
  if (/^1[5-9]\d{2}\d{4}$/.test(d)) return true;      /* 1599-4984 · 1588-1234 */
  return false;
}
function rkKrPhoneFix(d) {
  var raw = String(d || '').replace(/[^0-9]/g, '');
  if (!raw) return { num: '', fixed: false, ok: false };
  if (rkKrPhoneOk(raw)) return { num: raw, fixed: false, ok: true };
  var cands = [];
  if (/^1[016789]\d{7,8}$/.test(raw)) cands.push('0' + raw);
  if (/^0?10\d{7,8}$/.test(raw) && raw.charAt(0) !== '0') cands.push('010' + raw.replace(/^10/, ''));
  for (var i = 0; i < cands.length; i++) if (rkKrPhoneOk(cands[i])) return { num: cands[i], fixed: true, ok: true };
  return { num: raw, fixed: false, ok: false };
}
function rkPhoneAskGo(num) {
  var raw = String(num || '').replace(/[^0-9]/g, '');
  try { if (typeof closeCallAsk === 'function') closeCallAsk(); } catch (e0) {}
  /* v552 — 음성 대화 전체화면(#rk-vs)이 떠 있던체이면 먼저 내린다.
     그대로 두면 '대기 중이에요' 화면이 남아 먹통으로 보이고, 말로 전화걸기 화면이 가려진다. */
  try {
    var vs0 = document.getElementById('rk-vs');
    if (vs0 && !vs0.hidden && typeof window.rkVsMin === 'function') window.rkVsMin();
  } catch (eVs) {}
  try { if (typeof rkVoiceDialOpen === 'function') rkVoiceDialOpen(); } catch (e1) {}
  var chk = rkKrPhoneFix(raw);
  var go = document.getElementById('rkvd-call-go');
  if (!raw) {
    /* 번호 없이 "전화"만 말한 경우 — 화면만 열고 대표번호·상황실 버튼을 누르게 한다 */
    if (go) { go.hidden = true; }
    try { setToast('번호나 상황실·대표번호를 말해 주세요.'); } catch (e2) {}
    /* v552 — 여기서 또 rkVdListen 을 부르면 창 열림 타이머와 겹쳐 두 번 시작한다.
       알아서 창이 열리며 350ms 뒤에 듣는다(rkVoiceDialOpen → rkVdListen). */
    return true;
  }
  if (!chk.ok) {
    /* 유효하지 않은 번호 — tel: 를 절대 열지 않는다 */
    if (go) { go.hidden = true; go.removeAttribute('href'); }
    try { if (typeof rkVdSay === 'function') rkVdSay(rkFmtTel(raw) + ' — 번호를 다시 말해 주세요', false); } catch (e3) {}
    try { setToast('번호를 정확히 알아듣지 못했습니다. 다시 말해 주세요.'); } catch (e4) {}
    try { if (window.rkVsSet) rkVsSet('error', { text: '다시 한 번 말씀해 주세요' }); } catch (e5) {}
    return true;
  }
  var fmt = rkFmtTel(chk.num);
  try { if (typeof rkVdSay === 'function') rkVdSay(fmt, false); } catch (e6) {}
  if (go) {
    go.href = 'tel:' + chk.num;
    go.textContent = fmt + ' 로 전화';
    go.hidden = false;
  }
  try {
    setToast(chk.fixed ? (fmt + ' 로 알아들었습니다 — 바로 연결합니다.') : (fmt + ' — 바로 연결합니다.'));
  } catch (e7) {}
  /* v547 — 유효한 번호는 화면에 크게 보여 준 뒤 자동 연결(250ms) */
  try {
    setTimeout(function () {
      try { if (go && go.href) window.location.href = go.href; } catch (e8) {}
    }, 250);
  } catch (e9) {}
  return true;
}
window.rkPhoneAskGo = rkPhoneAskGo;
window.rkPhoneIntent = rkPhoneIntent;
function adTabPick(k, el) {
  try {
    var tabs = document.querySelectorAll('#ad-sheet .ad-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.remove('on');
      tabs[i].setAttribute('aria-selected', 'false');
    }
    if (el) { el.classList.add('on'); el.setAttribute('aria-selected', 'true'); }
  } catch (e0) {}
  if (k === 'now') return false;
  if (k === 'prod') { try { adProdOpen(); } catch (e1) {} return false; }
  if (k === 'partner') { try { adPartnerOpen(); } catch (e2) {} return false; }
  if (k === 'pam') { try { adPamOpen(); } catch (e3) {} return false; }
  if (k === 'ctr') { try { adCtrOpen(); } catch (e4) {} return false; }
  return false;
}
var RK_PAM = {
  land: { src: 'assets/rekka-pamphlet-v770f-landscape.png?v=770f', name: '렉카연대-24시-v770f-판플렛-가로형.png', label: '가로형' },
  port: { src: 'assets/rekka-pamphlet-v770f-portrait.png?v=770f', name: '렉카연대-24시-v770f-판플렛-세로형.png', label: '세로형' },
  pdf: { src: 'assets/rekka-pamphlet-v770f.pdf?v=770f', name: '렉카연대-24시-v770f-판플렛-A4합본.pdf', label: 'PDF 합본(A4 2장)' },
  cctv: { src: 'assets/cctv-pamphlet-portrait.png', name: '렉카연대-24시-도로CCTV-세로형.png', label: 'CCTV 안내' }
  /* v688 — '이전 광고 안내'(v546) 판플렛은 assets/admin-archive/pamphlet/ 로 옮겼다.
     일반 고객 화면에서는 v770f 최신 판플렛만 보인다(관리자 4984 보관함에서만 옛 판본 확인). */
};
var adPamSel = '';
function adPamAuto() {
  var w = window.innerWidth || 0, h = window.innerHeight || 0;
  return (w >= 768 || w > h) ? 'land' : 'port';
}
function adPamPick(k, quiet) {
  var it = RK_PAM[k] || RK_PAM.land;
  adPamSel = k;
  var img = document.getElementById('ad-pam-img');
  var save = document.getElementById('ad-pam-save');
  var note = document.getElementById('ad-pam-note');
  if (img) {
    img.src = it.src;
    img.alt = (k === 'old'
      ? '렉카연대 24시 앱 광고 안내 판플렛 — 손님 전화 통로, 실사 사진 15초 광고, 지역·업종·시간대 맞춤 노출, 5칸 슬롯, 제작·등록 대행, 광고 문의 1599-4984'
      : (k === 'cctv'
        ? '렉카연대 24시 24시간 도로 CCTV 안내 판플렛 세로형 — 지역만 말하면 주변 도로 CCTV 자동 검색·24시간 관제, 원터치 녹화·사진 저장, PC 상황실 멀티뷰, 대표번호 1599-4984'
        : '렉카연대 24시 v770f 판플렛 ' + it.label + ' — 미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께 유리 폴더 대문, 맨 위 단독 LIVE TV 2분할, 레키 TV 부채꼴 독, 멀티 모니터 4×20, 63개 앱, 3D 레키 립싱크, 국토부 표준계산서, 5개국어 통역, 대표번호 1599-4984'));
  }
  if (save) { save.href = it.src; save.setAttribute('download', it.name); }
  var pdf = document.getElementById('ad-pam-pdf');
  if (pdf) { pdf.href = RK_PAM.pdf.src; pdf.setAttribute('download', RK_PAM.pdf.name); }
  var tl = document.getElementById('pam-t-land'), tp = document.getElementById('pam-t-port');
  if (tl) { tl.classList.toggle('on', k === 'land'); tl.setAttribute('aria-pressed', k === 'land' ? 'true' : 'false'); }
  if (tp) { tp.classList.toggle('on', k === 'port'); tp.setAttribute('aria-pressed', k === 'port' ? 'true' : 'false'); }
  if (note) {
    note.innerHTML = (k === 'old')
      ? '이전 <b>광고 안내</b> 판플렛입니다 — [가로형]·[세로형] 탭을 누르면 <b>v770f 최신 판플렛</b>으로 돌아옵니다.'
      : ('지금 보고 있는 시안은 <b>' + it.label + (k === 'cctv' ? ' · 도로 CCTV 안내' : ' · v770f 최신') + '</b>입니다 — [이미지 저장]을 누르면 이 파일이 그대로 저장되고, [PDF 합본]은 A4 2장 인쇄본입니다.');
  }
  if (!quiet) { try { setToast(it.label + ' 판플렛으로 바꿨습니다.'); } catch (e) {} }
  return false;
}
function adPamOld() {
  /* v688 — 옛 판플렛은 관리자 보관함으로 옮겼다. 누르면 최신(v770f) 판플렛을 보여 주고 안내만 한다. */
  adPamPick(adPamAuto(), true);
  try { setToast('이전 판본은 관리자(4984) 이전 제작 보관함으로 옮겼습니다. 지금은 v770f 최신 판플렛만 보입니다.'); } catch (e) {}
  return false;
}
try {
  window.addEventListener('resize', function () {
    var b = document.getElementById('ad-pam-sheet');
    if (!b || b.hidden) return;
    if (!adPamSel || adPamSel === 'land' || adPamSel === 'port') adPamPick(adPamAuto(), true);
  });
} catch (eRv) {}
function adPamOpen() {
  try { closeAdSheet(); } catch (e0) {}
  var b = document.getElementById('ad-pam-sheet');
  if (!adPamSel || adPamSel === 'old') adPamSel = adPamAuto();
  else adPamSel = adPamAuto();          /* 열 때마다 지금 화면 모양에 맞춰 자동 세팅 */
  adPamPick(adPamSel, true);
  if (b) { b.hidden = false; try { b.querySelector('.rg-card').scrollTop = 0; } catch (e1) {} }
  return false;
}
function adPamClose() {
  var b = document.getElementById('ad-pam-sheet');
  if (b) b.hidden = true;
  return false;
}
function adPamShare() {
  var cur = RK_PAM[adPamSel] || RK_PAM.land;
  var url = cur.src;
  try {
    fetch(url).then(function (r) { return r.blob(); }).then(function (blob) {
      var f = new File([blob], cur.name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: '렉카연대 24시 v770f 안내 판플렛' });
      return navigator.share({ title: '렉카연대 24시 v770f 안내 판플렛', text: '유리 폴더 대문 · 단독 LIVE TV 2분할 · 레키 TV 부채꼴 독 · 63개 앱 · 3D 레키 립싱크 · 국토부 표준계산서 · 문의 1599-4984', url: location.origin + location.pathname.replace(/[^/]*$/, '') + url });
    })['catch'](function () { try { setToast('이미지를 길게 눌러 저장하거나 공유해 주세요.'); } catch (e) {} });
  } catch (e2) { try { setToast('이미지를 길게 눌러 저장해 주세요.'); } catch (e3) {} }
  return false;
}
function adPartnerOpen() {
  try { closeAdSheet(); } catch (e0) {}
  var box = document.getElementById('ad-ptr-list');
  if (box) {
    var html = '', L = (typeof RK_PARTNER_SHOPS !== 'undefined' && RK_PARTNER_SHOPS) ? RK_PARTNER_SHOPS : [];
    for (var i = 0; i < L.length; i++) {
      var p = L[i], tel = String(p.tel || '').replace(/[^0-9]/g, '');
      var r = rkAdRegionParts(p.addr || '');
      var reg = [r.sido, r.sigungu, r.dong].filter(Boolean).join(' ') || p.addr || '';
      html += '<div class="ad-ptr-item">'
        + '<span class="ad-ptr-top"><b>' + rkAdEsc(p.name || '제휴업체') + '</b><span class="ad-tag">제휴</span></span>'
        + '<span class="ad-sub">' + rkAdEsc(reg) + '</span>'
        + '<span class="ad-desc">' + rkAdEsc(p.fields || '') + '</span>'
        + '<span class="ad-row2">'
        + (tel ? '<a class="ad-tel" href="tel:' + tel + '" aria-label="' + rkAdEsc(p.name || '제휴업체') + ' 전화">' + rkIcoUse('i-phone', 13, '') + '전화 ' + rkAdEsc(p.tel) + '</a>' : '')
        + '<a class="ad-play" href="https://map.naver.com/p/search/' + encodeURIComponent(p.name || '') + '" target="_blank" rel="noopener">지도 보기</a>'
        + '</span></div>';
    }
    if (!html) html = '<p class="ad-hint">아직 등록된 제휴업체가 없습니다. 1599-4984로 제휴 문의를 주세요.</p>';
    box.innerHTML = html;
  }
  var b = document.getElementById('ad-ptr-sheet');
  if (b) b.hidden = false;
  return false;
}
function adPartnerClose() {
  var b = document.getElementById('ad-ptr-sheet');
  if (b) b.hidden = true;
  return false;
}
function adCtrVal(id, d) {
  var el = document.getElementById(id);
  return el ? String(el.value || '').trim() : (d || '');
}
function adCtrOpen() {
  try { closeAdSheet(); } catch (e0) {}
  var own = null;
  try { var L = rkAdsLocal(); if (L.length) own = L[0]; } catch (e1) {}
  if (own) {
    try {
      document.getElementById('ctr-name').value = own.name || '';
      document.getElementById('ctr-tel').value = own.tel || '';
      var rp = rkAdRegionParts(own.region || '');
      try { document.getElementById('ctr-sido').value = rp.sido || ''; } catch (eRp0) {}
      try { document.getElementById('ctr-sigungu').value = rp.sigungu || ''; } catch (eRp1) {}
      try { document.getElementById('ctr-dong').value = rp.dong || ''; } catch (eRp2) {}
      try { document.getElementById('ctr-scope').value = rkAdScopeOf(own); } catch (eRp3) {}
      try { document.getElementById('ctr-radius').value = String(rkAdRadiusKm(own)); } catch (eRp4) {}
      try { document.getElementById('ctr-round').value = own.roundStart || ''; } catch (eRp5) {}
      try { document.getElementById('ctr-roundmin').value = String(own.roundMin || 10); } catch (eRp6) {}
      document.getElementById('ctr-cat').value = own.category || '';
      document.getElementById('ctr-code').value = rkAdCode(own);
      document.getElementById('ctr-from').value = own.from || '';
      document.getElementById('ctr-to').value = own.to || '';
      var sc = document.getElementById('ctr-sched');
      if (sc) sc.value = rkAdSchedOf(own).mode;
    } catch (e2) {}
  }
  adCtrBuild();
  var b = document.getElementById('ad-ctr-sheet');
  if (b) { b.hidden = false; try { b.querySelector('.rg-card').scrollTop = 0; } catch (e3) {} }
  return false;
}
function adCtrClose() {
  var b = document.getElementById('ad-ctr-sheet');
  if (b) b.hidden = true;
  return false;
}
function adCtrData() {
  var sched = adCtrVal('ctr-sched', 'all');
  var st = RK_AD_SCHED[sched] || '24시간';
  var sido = adCtrVal('ctr-sido'), sigungu = adCtrVal('ctr-sigungu'), dong = adCtrVal('ctr-dong');
  var scope = adCtrVal('ctr-scope', 'district');
  var radius = adCtrVal('ctr-radius', '10');
  var scopeTx = scope === 'nationwide' ? '전국 (어디서든 노출)' : (scope === 'radius' ? ('손님 위치 반경 ' + radius + 'km') : '시·군·구 단위');
  var regionTx = scope === 'nationwide' ? '전국' : ([sido, sigungu, dong].filter(Boolean).join(' ') || '전국');
  return {
    name: adCtrVal('ctr-name') || '(상호 미입력)',
    ceo: adCtrVal('ctr-ceo') || '-',
    tel: adCtrVal('ctr-tel') || '-',
    region: regionTx, sido: sido, sigungu: sigungu, dong: dong,
    scope: scope, radius: radius, scopeTx: scopeTx,
    round: adCtrVal('ctr-round'), roundMin: adCtrVal('ctr-roundmin', '10'),
    cat: adCtrVal('ctr-cat') || '기타',
    sched: st, schedMode: sched,
    fee: adCtrVal('ctr-fee') || '-',
    from: adCtrVal('ctr-from') || '-',
    to: adCtrVal('ctr-to') || '-',
    code: adCtrVal('ctr-code') || '-'
  };
}
function adCtrBuild() {
  var d = adCtrData();
  try {
    var w = document.getElementById('ctr-warn');
    if (w) {
      var regionFor = d.scope === 'nationwide' ? '전국' : ([d.sido, d.sigungu].filter(Boolean).join(' ') || d.region);
      var ob = rkAdOverbook(regionFor, d.cat);
      var roundNote = '';
      if (d.round) {
        var probe = { region: regionFor, category: d.cat, roundStart: d.round, roundMin: parseInt(d.roundMin, 10) || 10 };
        var peers = rkAdRoundPeers(probe, '');
        var conf = peers.filter(function (x) { return String(x.status) !== 'waiting'; }).length;
        roundNote = ' · ' + d.round + ' 회차 ' + conf + '/' + RK_AD_CAP + '칸';
      }
      w.innerHTML = (ob.n >= ob.max
        ? '<b>' + rkAdEsc(regionFor) + ' · ' + rkAdEsc(d.cat || '기타') + ' 메인 슬롯 ' + ob.n + '/' + ob.max + ' 마감</b> — 저장하면 대기 ' + (ob.n - ob.max + 1) + '번으로 접수되고, 자리가 나면 자동 승격됩니다.'
        : (rkAdEsc(regionFor) + ' · ' + rkAdEsc(d.cat || '기타') + ' 메인 슬롯 ' + ob.n + '/' + ob.max + ' 사용 중')) + roundNote;
    }
  } catch (eW) {}
  var paper = document.getElementById('ad-ctr-paper');
  if (paper) {
    paper.innerHTML = '<div class="ctr-ttl">광고 게재 및 노출 계약서</div>'
      + '<div class="ctr-ln"><b>광고주</b> ' + rkAdEsc(d.name) + ' (대표 ' + rkAdEsc(d.ceo) + ')</div>'
      + '<div class="ctr-ln"><b>연락처</b> ' + rkAdEsc(d.tel) + '</div>'
      + '<div class="ctr-ln"><b>노출 지역</b> ' + rkAdEsc(d.scope === 'nationwide' ? '전국' : ((d.sido || '-') + ' ' + (d.sigungu || '-'))) + (d.dong ? (' · 세부 ' + rkAdEsc(d.dong)) : ' · 세부 읍·면·동 선택 없음') + ' · <b>업종</b> ' + rkAdEsc(d.cat) + '</div>'
      + '<div class="ctr-ln"><b>노출 범위</b> ' + rkAdEsc(d.scopeTx) + '</div>'
      + '<div class="ctr-ln"><b>노출 시간대</b> ' + rkAdEsc(d.sched) + '</div>'
      + '<div class="ctr-ln"><b>회차</b> ' + rkAdEsc(d.round ? (d.round + ' 시작 · ' + d.roundMin + '분 회차') : '회차 없음(상시)') + ' · <b>정원</b> ' + RK_AD_CAP + '칸</div>'
      + '<div class="ctr-ln"><b>계약 기간</b> ' + rkAdEsc(d.from) + ' ~ ' + rkAdEsc(d.to) + '</div>'
      + '<div class="ctr-ln"><b>월 광고료</b> ' + rkAdEsc(d.fee) + '원 (부가세 별도)</div>'
      + '<div class="ctr-ln"><b>전용 코드</b> ' + rkAdEsc(d.code) + '</div>'
      + '<div class="ctr-note">· 지역·업종·회차당 메인 영상 슬롯은 최대 ' + RK_AD_CAP + '곳입니다. 먼저 등록한 광고주가 1순위이고, 정원이 차면 대기 순번으로 접수되어 자리가 비면 자동으로 승격됩니다.</div>'
      + '<div class="ctr-note">· 신청한 회차가 마감이면 가까운 빈 회차 3개를 안내해 드립니다(예: 13:10 / 13:20 / 13:30). 계약 기간 중에는 다른 광고가 그 자리를 덮지 않습니다.</div>'
      + '<div class="ctr-note">· 제작은 사진·요청사항 접수 → 샘플 영상 확인 → 확정 시 전용 코드로 바로 적용됩니다.</div>'
      + '<div class="ctr-biz">렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 1599-4984</div>';
  }
  return d;
}
function adCtrText() {
  var d = adCtrData();
  return '[광고 게재 및 노출 계약서]\n'
    + '광고주: ' + d.name + ' (대표 ' + d.ceo + ')\n'
    + '연락처: ' + d.tel + '\n'
    + '노출 지역: ' + (d.scope === 'nationwide' ? '전국' : ((d.sido || '-') + ' ' + (d.sigungu || '-') + (d.dong ? (' ' + d.dong) : ''))) + ' / 업종: ' + d.cat + '\n'
    + '노출 범위: ' + d.scopeTx + '\n'
    + '노출 시간대: ' + d.sched + '\n'
    + '회차: ' + (d.round ? (d.round + ' 시작 · ' + d.roundMin + '분 회차') : '회차 없음(상시)') + ' / 정원 ' + RK_AD_CAP + '칸\n'
    + '계약 기간: ' + d.from + ' ~ ' + d.to + '\n'
    + '월 광고료: ' + d.fee + '원 (부가세 별도)\n'
    + '전용 코드: ' + d.code + '\n'
    + '- 지역·업종당 메인 영상 슬롯 최대 5곳 · 계약 기간 중 자리 보호\n'
    + '- 사진·요청사항 접수 → 샘플 영상 확인 → 확정 시 전용 코드로 적용\n'
    + '렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 1599-4984';
}
function adCtrCopy() {
  var t = adCtrText();
  try {
    navigator.clipboard.writeText(t).then(function () { setToast('계약서 내용을 복사했습니다.'); },
      function () { setToast('복사가 막혔습니다 — 길게 눌러 복사해 주세요.'); });
  } catch (e) { try { setToast('복사가 막혔습니다.'); } catch (e2) {} }
  return false;
}
function adCtrShare() {
  var t = adCtrText();
  try {
    if (navigator.share) { navigator.share({ title: '렉카연대 24시 광고 계약서', text: t }); return false; }
  } catch (e) {}
  try { adCtrCopy(); } catch (e2) {}
  return false;
}
function adCtrPrint() {
  var d = adCtrData();
  var html = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>광고 게재 및 노출 계약서</title>'
    + '<style>@page{size:A4;margin:18mm}body{font-family:\'Noto Sans KR\',sans-serif;color:#0f172a;line-height:1.7}' 
    + 'h1{font-size:20pt;text-align:center;letter-spacing:-.5px}.bx{border:1px solid #bae6fd;border-radius:10px;padding:14px 16px;margin:14px 0;background:#f0f9ff}'
    + '.r{display:flex;gap:8px;font-size:11pt;padding:4px 0}.r b{width:96px;color:#0369a1}.ft{margin-top:22px;font-size:9pt;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px}'
    + 'td{border:1px solid #cbd5e1;padding:8px 10px;font-size:10.5pt}table{border-collapse:collapse;width:100%}'
    + '</style></head><body><h1>광고 게재 및 노출 계약서</h1>'
    + '<table><tr><td style="width:110px;background:#f0f9ff">광고주</td><td>' + rkAdEsc(d.name) + ' (대표 ' + rkAdEsc(d.ceo) + ')</td></tr>'
    + '<tr><td style="background:#f0f9ff">연락처</td><td>' + rkAdEsc(d.tel) + '</td></tr>'
    + '<tr><td style="background:#f0f9ff">노출 지역 / 업종</td><td>' + rkAdEsc(d.region) + ' / ' + rkAdEsc(d.cat) + '</td></tr>'
    + '<tr><td style="background:#f0f9ff">노출 시간대</td><td>' + rkAdEsc(d.sched) + '</td></tr>'
    + '<tr><td style="background:#f0f9ff">계약 기간</td><td>' + rkAdEsc(d.from) + ' ~ ' + rkAdEsc(d.to) + '</td></tr>'
    + '<tr><td style="background:#f0f9ff">월 광고료</td><td>' + rkAdEsc(d.fee) + '원 (부가세 별도)</td></tr>'
    + '<tr><td style="background:#f0f9ff">전용 코드</td><td>' + rkAdEsc(d.code) + '</td></tr></table>'
    + '<div class="bx">· 지역·업종당 메인 영상 슬롯은 최대 5곳이며, 계약 기간 중에는 다른 광고가 그 자리를 덮지 않습니다.<br>'
    + '· 제작 절차: 사진·요청사항 접수 → 샘플 영상 확인 → 확정 시 전용 코드로 바로 적용.<br>'
    + '· 노출: 앱 첫 화면 영상 + 원터치 전화 + 전용 홍보 페이지(네이버·구글 검색) + 레키 상담 중 주변 업체 추천.</div>'
    + '<div class="ft">렉카연대 긴급출동 서비스 · 사업자등록번호 348-12-03479 · 대표 목인수 · 1599-4984 · 24시간 전국</div>'
    + '</body></html>';
  try {
    var w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 350); }
    else { setToast('팝업이 막혔습니다 — 공유·복사를 이용해 주세요.'); }
  } catch (e) { try { setToast('인쇄 창을 열지 못했습니다.'); } catch (e2) {} }
  return false;
}
window.adTabPick = adTabPick;
window.adPamOpen = adPamOpen;
window.adPamClose = adPamClose;
window.adPamPick = adPamPick;
window.adPamOld = adPamOld;
window.adPamAuto = adPamAuto;
window.adPamShare = adPamShare;
window.adPartnerOpen = adPartnerOpen;
window.adPartnerClose = adPartnerClose;
window.adCtrOpen = adCtrOpen;
window.adCtrClose = adCtrClose;
window.adCtrBuild = adCtrBuild;
window.adCtrPrint = adCtrPrint;
window.adCtrCopy = adCtrCopy;
window.adCtrShare = adCtrShare;
window.rkBasePick = rkBasePick;
window.rkBaseStep = rkBaseStep;
function openAdSheet(src) {
  var box = document.getElementById('ad-sheet');
  if (!box) return false;
  try { closeRadioSheet(); } catch (eR0) {}
  try { if (document.body.classList.contains('bf-panel-open')) toggleBelowFold(false); } catch (e0) {}
  try { rkCloseOtherSheets(''); } catch (e1) {}
  /* v598 — 창을 새로 열면 [더보기] 목록은 접힌 상태로 시작(지난번에 펼쳐 둔 채 남지 않게) */
  rkAdMoreOpen = false;
  rkAdsPaint();
  box.hidden = false;
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e2) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('ad-sheet'); } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('ad_sheet_open', String(src || '')); } catch (e4) {}
  rkAdsRemote(false);
  return false;
}
function closeAdSheet() {
  var box = document.getElementById('ad-sheet');
  if (box) box.hidden = true;
  return false;
}
window.openAdSheet = openAdSheet;
window.closeAdSheet = closeAdSheet;
window.rkAdPick = rkAdPick;
function rkCamGuideOpen() {
  var box = document.getElementById('rk-camguide-sheet');
  if (!box) return false;
  try { if (typeof closePhotoMenu === 'function') closePhotoMenu(); else { var pm = document.getElementById('photo-menu'); if (pm) pm.hidden = true; } } catch (e0) {}
  try { rkCloseOtherSheets('camguide'); } catch (e1) {}
  box.hidden = false;
  try { var card = box.querySelector('.rg-card'); if (card) card.scrollTop = 0; } catch (e2) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('rk-camguide-sheet'); } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('cam_guide_open', ''); } catch (e4) {}
  return false;
}
function rkCamGuideClose() {
  var box = document.getElementById('rk-camguide-sheet');
  if (box) box.hidden = true;
  try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('rk-camguide-sheet'); } catch (e0) {}
  return false;
}
window.rkCamGuideOpen = rkCamGuideOpen;
window.rkCamGuideClose = rkCamGuideClose;
(function () {
  try {
    var pv = document.getElementById('tv-nav-prev'), nx = document.getElementById('tv-nav-next');
    if (pv && pv.parentNode) pv.parentNode.removeChild(pv);
    if (nx && nx.parentNode) nx.parentNode.removeChild(nx);
  } catch (e) {}
  var frame = document.getElementById('tv-frame');
  if (!frame || frame.getAttribute('data-noswipe554')) return;
  frame.setAttribute('data-noswipe554', '1');
  frame.addEventListener('touchmove', function (e) {
    /* 왼쪽으로 밀어도 영상이 넘어가지 않게: 가로로 크게 밀면 브라우저 기본 동작도 막는다 */
    try {
      if (!e.touches || e.touches.length !== 1) return;
      var t = e.target;
      if (t && t.closest && t.closest('button, a, input, select, .tv-vol')) return;
    } catch (e0) {}
  }, { passive: true });
})();
function rkAdsRemote(force) {
  var at = 0;
  try { at = parseInt(localStorage.getItem(RK_ADS_CACHE + '_at') || '0', 10) || 0; } catch (e0) {}
  var now = Date.now();
  if (!force && at && (now - at) < RK_ADS_TTL) return false;    /* 10분 안에는 다시 읽지 않는다 */
  try { localStorage.setItem(RK_ADS_CACHE + '_at', String(now)); } catch (e1) {}
  fetch(RK_ADS_EP, { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j || !j.ok) return;
      var items = (j.items || []).map(rkAdNorm).filter(Boolean).slice(0, RK_ADS_MAX);
      try { localStorage.setItem(RK_ADS_CACHE, JSON.stringify(items)); } catch (e2) {}
      var box = document.getElementById('ad-sheet');
      if (box && !box.hidden) rkAdsPaint();
      if (typeof admState !== 'undefined' && admState.tab === 'ads') admAdsRender(document.getElementById('adm-list'));
    })['catch'](function () { try { localStorage.removeItem(RK_ADS_CACHE + '_at'); } catch (e3) {} });
  return true;
}
function rkAdmToken(cb) {
  var t = '';
  try { t = localStorage.getItem((typeof RK_DSP_TOK === 'string') ? RK_DSP_TOK : 'rk-dsp-token-v1') || ''; } catch (e0) {}
  if (t) { cb(t); return; }
  var pin = '4984';
  try { pin = ((typeof rkDigits === 'function') ? rkDigits((typeof admKey === 'function' ? admKey() : '') || '4984') : '4984') || '4984'; } catch (e1) { pin = '4984'; }
  fetch(RK_ADS_EP.replace(/\/api\/ads$/, '') + '/api/admin/dispatch/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ pin: pin })
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (j && j.ok && j.token) {
      try { localStorage.setItem((typeof RK_DSP_TOK === 'string') ? RK_DSP_TOK : 'rk-dsp-token-v1', String(j.token)); } catch (e2) {}
      cb(String(j.token));
    } else cb('');
  })['catch'](function () { cb(''); });
}
function rkAdsPost(list, done, retry) {
  var body = JSON.stringify({ items: (list || []).slice(0, RK_ADS_MAX) });
  rkAdmToken(function (tok) {
    if (!tok) { done(false, '관리자 열쇠 없음'); return; }
    fetch(RK_ADS_EP, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Admin': tok },
      cache: 'no-store', body: body
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        try { localStorage.removeItem((typeof RK_DSP_TOK === 'string') ? RK_DSP_TOK : 'rk-dsp-token-v1'); } catch (e0) {}
        return { ok: false, retry: 1 };
      }
      return r.json();
    }).then(function (j) {
      if (j && j.retry && !retry) { rkAdsPost(list, done, 1); return; }
      if (j && j.ok) {
        try {
          localStorage.setItem(RK_ADS_CACHE, JSON.stringify(list || []));
          localStorage.setItem(RK_ADS_CACHE + '_at', String(Date.now()));
        } catch (e1) {}
        done(true, '');
        return;
      }
      done(false, (j && j.error) || '서버 오류');
    })['catch'](function () { done(false, '연결 실패'); });
  });
}
function admBaseSeq(n) {
  n = parseInt(n, 10) || 0;
  if (n < 1 || n > RK_AD_BASES.length) return false;
  var o = rkAdOrder(), i = o.indexOf(n);
  if (i >= 0) o.splice(i, 1); else o.push(n);
  return rkAdOrderSet(o);
}
function admBaseSeqReset() { return rkAdOrderSet([]); }
function admBaseSwap(n) {
  admBaseSwap.n = parseInt(n, 10) || 4;
  var inp = document.getElementById('ad-base-file');
  if (!inp) {
    var v = '';
    try { v = window.prompt('기본영상 ' + admBaseSwap.n + '번에 넣을 영상 주소\n예) assets/xcient-2-rain.mp4 또는 https://…/ad.mp4', '') || ''; } catch (e) { v = ''; }
    if (!v) return false;
    rkAdSlotSet(admBaseSwap.n, v);
    try { setToast('기본영상 ' + admBaseSwap.n + '번을 바꿨습니다.'); } catch (e2) {}
    return false;
  }
  inp.value = '';
  try { inp.click(); } catch (e3) {}
  return false;
}
function admBaseFile(inp) {
  var f = inp && inp.files && inp.files[0];
  var n = parseInt(admBaseSwap.n, 10) || 4;
  if (!f) return false;
  try { setToast('영상(' + Math.round((f.size || 0) / 1024) + 'KB)을 이 폰에 넣는 중이에요…'); } catch (e0) {}
  try {
    rkMediaStore(f).then(function (ref) {
      if (!ref) { try { setToast('영상을 저장하지 못했어요. 더 짧은 영상으로 다시 해 주세요.'); } catch (e1) {} return; }
      rkAdSlotSet(n, ref);
      try { setToast('기본영상 ' + n + '번을 바꿨습니다 — ' + String(f.name || '영상').slice(0, 24)); } catch (e2) {}
    })['catch'](function () { try { setToast('영상을 저장하지 못했어요. 더 짧은 영상으로 다시 해 주세요.'); } catch (e3) {} });
  } catch (e4) {}
  return false;
}
function admBaseClear(n) {
  n = parseInt(n, 10) || 4;
  if (n < 1 || n > RK_AD_BASES.length) n = RK_AD_BASES.length;
  var ok = true;
  try { ok = window.confirm('기본영상 ' + n + '번을 처음 영상으로 되돌릴까요?'); } catch (e) { ok = true; }
  if (!ok) return false;
  var def = String(RK_AD_BASE_DEF[n - 1] || '');
  rkAdSlotSet(n, def);
  try { setToast('기본영상 ' + n + '번을 ' + (def ? '처음 영상으로' : '영상 없음(1번으로 넘어감)으로') + ' 되돌렸습니다.'); } catch (e1) {}
  return false;
}
window.admBaseSwap = admBaseSwap;
window.admBaseClear = admBaseClear;
window.admBaseSeq = admBaseSeq;
window.admBaseSeqReset = admBaseSeqReset;
window.admBaseFile = admBaseFile;
function admAdsNew() {
  admAds.edit = '';
  admAdsRender(document.getElementById('adm-list'));
  try { admAdsNewCode(); } catch (eC) {}          /* v544 — 새 광고는 전용 코드를 자동으로 하나 넣어 둔다 */
  try { var e = document.getElementById('ad-f-name'); if (e) e.focus({ preventScroll: true }); } catch (e0) {}
  return false;
}
function admAdsEdit(id) {
  admAds.edit = String(id || '');
  admAdsRender(document.getElementById('adm-list'));
  try { var e = document.getElementById('ad-f-name'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } } catch (e0) {}
  return false;
}
function admAdsPreset(v) {
  if (!v) return false;
  var e = document.getElementById('ad-f-video');
  if (e) e.value = v;
  return false;
}
function admAdsStatus(a) {
  if (!a.on) return ['꺼짐', 'off'];
  if (rkAdOnAir(a)) return ['노출 중', ''];
  return ['기간 아님', 'off'];
}
function admAdsRender(list) {
  list = list || document.getElementById('adm-list');
  if (!list) return;
  var ads = rkAdsMerge();
  var edit = admAds.edit || '';
  var cur = null, i;
  for (i = 0; i < ads.length; i++) if (ads[i].id === edit) { cur = ads[i]; break; }
  if (!cur) { edit = ''; admAds.edit = ''; }
  var v = function (k) { return rkAdEsc(cur ? cur[k] : ''); };
  var sl = cur ? rkAdSlots(cur) : ['', '', ''];
  var cMode = cur ? rkAdMode(cur) : 'auto';
  var cPick = cur ? rkAdPickN(cur) : 1;
  var html = '';
  var startN = 1;
  try { startN = rkAdStartBase(); } catch (eS) {}
  html += '<div class="adm-base-box"><b>' + rkIcoUse('i-film', 13, '') + '기본영상 1~4 슬롯 관리</b>'
    + '<span class="adm-base-sub">[선택]을 누른 순서로 영상이 흐릅니다(2→4→1처럼). 한 번 더 누르면 빠집니다. 하나만 고르면 그 영상만 반복, 아무것도 안 고르면 기본 1→2→3→4. [교체]는 폰·PC의 영상 파일로 바꾸고, [삭제]는 처음 영상으로 돌립니다.</span>';
  var _ord = [];
  try { _ord = rkAdOrder(); } catch (eOrd) { _ord = []; }
  for (i = 0; i < RK_AD_BASES.length; i++) {
    var bb = RK_AD_BASES[i];
    var bv = String(bb.video || '');
    var bn = i + 1, oi = _ord.indexOf(bn), seq = (oi >= 0 ? (oi + 1) : 0);
    html += '<div class="adm-base-row"><span class="adm-base-n">' + bn + '</span>'
      + '<span class="adm-base-tx"><b>' + rkAdEsc(bb.name) + '</b><i>' + rkAdEsc(bv ? String(bv).replace(/^.*\//, '').slice(0, 24) : '영상 없음 — 1번으로 넘어감') + '</i></span>'
      + '<span class="adm-base-btns">'
      + '<button type="button" class="pin' + (seq ? ' on' : '') + '" onclick="return admBaseSeq(' + bn + ')" aria-pressed="' + (seq ? 'true' : 'false') + '">'
      + (seq ? (seq + '순번') : '선택') + '</button>'
      + '<button type="button" onclick="return admBaseSwap(' + bn + ')">' + rkIcoUse('i-pen', 11, '') + '교체</button>'
      + '<button type="button" class="del" onclick="return admBaseClear(' + bn + ')">' + rkIcoUse('i-trash', 11, '') + '삭제</button>'
      + '</span></div>';
  }
  html += '<div class="adm-base-row order"><span class="adm-base-tx"><b>현재 재생 순서</b><i>'
    + (_ord.length ? (_ord.join('번 → ') + '번' + (_ord.length === 1 ? ' · 이 영상만 반복' : ' · 이 순서로 연속 재생')) : '기본 1 → 2 → 3 → 4') + '</i></span>'
    + '<span class="adm-base-btns"><button type="button" class="del" onclick="return admBaseSeqReset()">순서 초기화</button></span></div>';
  html += '<div class="adm-base-row start"><span class="adm-base-n">' + rkIcoUse('i-run', 12, '') + '</span>'
    + '<span class="adm-base-tx"><b>첫 화면 시작 기본영상</b><i>모든 손님이 앱을 처음 열 때 이 번호부터 1→2→3→4로 이어집니다.</i></span>'
    + '<select id="ad-f-startbase" onchange="rkAdStartPick(this.value)">'
    + [1,2,3,4].map(function (k) { return '<option value="' + k + '"' + (startN === k ? ' selected' : '') + '>' + k + '번</option>'; }).join('')
    + '</select></div></div>';
  html += '<div class="adm-ad-hero"><b> 광고 관리</b><span>업체 광고를 등록하면 고객 <b>[ 광고현황]</b> 탭에 바로 뜨고, 손님이 누르면 <b>맨 위 영상이 그 업체 광고 영상으로 바뀝니다.</b> 저장할 때만 서버(KV)에 한 번 쓰고, 고객 조회는 10분에 한 번만 읽습니다.</span></div>';
  html += '<div class="adm-ad-form">'
    + '<label>상호<input type="text" id="ad-f-name" maxlength="30" placeholder="예) ○○공업사" value="' + v('name') + '"></label>'
    + '<div class="aaf-row"><label>업종<input type="text" id="ad-f-kind" maxlength="24" placeholder="판금·도장·정비" value="' + v('kind') + '"></label>'
    + '<label>연락처<input type="tel" id="ad-f-tel" maxlength="18" placeholder="010-0000-0000" value="' + v('tel') + '"></label></div>'
    + '<label>한 줄 소개<input type="text" id="ad-f-desc" maxlength="80" placeholder="사고차 보험 수리 한 번에" value="' + v('desc') + '"></label>'
    + '<div class="aaf-row"><label>지역 시·도<input type="text" id="ad-f-sido" maxlength="16" placeholder="경기" value="' + rkAdEsc((rkAdRegionParts(cur ? cur.region : '').sido) || '') + '"></label>'
    + '<label>시·군·구<input type="text" id="ad-f-sigungu" maxlength="16" placeholder="시흥시" value="' + rkAdEsc((rkAdRegionParts(cur ? cur.region : '').sigungu) || '') + '"></label></div>'
    + '<div class="aaf-row"><label>읍·면·동 (선택)<input type="text" id="ad-f-dong" maxlength="16" placeholder="목감동" value="' + rkAdEsc((rkAdRegionParts(cur ? cur.region : '').dong) || '') + '"></label>'
    + '<label>업종<input type="text" id="ad-f-cat" maxlength="20" placeholder="정비·공업사" value="' + v('category') + '"></label></div>'
    + '<div class="aaf-row"><label>노출 범위<select id="ad-f-scope">'
    + [['district','시·군·구 (계약 기본)'],['nationwide','전국 (어디서든 노출)'],['radius','반경 (손님 위치 기준)']].map(function (o) { return '<option value="' + o[0] + '"' + ((cur ? rkAdScopeOf(cur) : 'district') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('')
    + '</select></label>'
    + '<label>반경<select id="ad-f-radius">'
    + [5,10,20,30].map(function (k) { return '<option value="' + k + '"' + ((cur ? rkAdRadiusKm(cur) : 10) === k ? ' selected' : '') + '>' + k + 'km</option>'; }).join('')
    + '</select></label></div>'
    + '<div class="aaf-row"><label>노출 시간대<select id="ad-f-sched">'
    + [['all','24시간 (종일)'],['day','주간 06~18시'],['night','야간 18~06시'],['custom','직접 지정']].map(function (o) { return '<option value="' + o[0] + '"' + ((cur ? rkAdSchedOf(cur).mode : 'all') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('')
    + '</select></label>'
    + '<label>직접 지정<input type="text" id="ad-f-sched-range" maxlength="11" placeholder="19:00~04:00" value="' + rkAdEsc(cur && rkAdSchedOf(cur).mode === 'custom' ? (rkAdSchedOf(cur).from + '~' + rkAdSchedOf(cur).to) : '') + '"></label></div>'
    + '<div class="aaf-row"><label>회차 시작(예: 13:00)<input type="text" id="ad-f-round" maxlength="5" placeholder="13:00" value="' + rkAdEsc(cur && cur.roundStart ? cur.roundStart : '') + '"></label>'
    + '<label>회차 길이<select id="ad-f-roundmin">'
    + [5,10,15,30].map(function (k) { return '<option value="' + k + '"' + ((cur && parseInt(cur.roundMin, 10) === k ? parseInt(cur.roundMin, 10) : 10) === k ? ' selected' : '') + '>' + k + '분</option>'; }).join('')
    + '</select></label></div>'
    + '<div class="aaf-round" id="ad-f-round-tip" role="status" aria-live="polite">회차를 넣으면 이 지역·업종의 5칸 정원과 대기 순번, 가까운 빈 회차 3개를 바로 계산해 보여 줍니다.</div>'
    + '<div class="aaf-code"><label>광고주 전용 코드<input type="text" id="ad-f-code" maxlength="12" placeholder="AD-1042" value="' + (cur ? rkAdEsc(rkAdCode(cur)) : '') + '"></label>'
    + '<button type="button" onclick="admAdsNewCode()">새 코드</button></div>'
    + '<label>광고 영상 — 앱에 있는 영상에서 고르기<select id="ad-f-preset" onchange="admAdsPreset(this.value)"><option value="">— 직접 입력 / 아래 주소 사용 —</option>'
    + RK_AD_PRESETS.map(function (p) { return '<option value="' + rkAdEsc(p[0]) + '">' + rkAdEsc(p[1]) + '</option>'; }).join('')
    + '</select></label>'
    + '<label>영상 1번 (대표)<input type="text" id="ad-f-video" maxlength="300" placeholder="assets/xcient-2-rain.mp4 또는 https://…/ad.mp4" value="' + rkAdEsc(sl[0] || '') + '"></label>'
    + '<label>영상 2번<input type="text" id="ad-f-video2" maxlength="300" placeholder="없으면 비워 두세요" value="' + rkAdEsc(sl[1] || '') + '"></label>'
    + '<label>영상 3번<input type="text" id="ad-f-video3" maxlength="300" placeholder="없으면 비워 두세요" value="' + rkAdEsc(sl[2] || '') + '"></label>'
    + '<div class="aaf-row"><label>대표 영상 번호<select id="ad-f-pick">'
    + [1, 2, 3].map(function (n) { return '<option value="' + n + '"' + (cPick === n ? ' selected' : '') + '>' + n + '번</option>'; }).join('')
    + '</select></label>'
    + '<label>노출 방식<select id="ad-f-mode">'
    + Object.keys(RK_AD_MODES).map(function (k) { return '<option value="' + k + '"' + (cMode === k ? ' selected' : '') + '>' + RK_AD_MODES[k] + '</option>'; }).join('')
    + '</select></label></div>'
    + '<div class="aaf-row"><label>노출 시작<input type="date" id="ad-f-from" value="' + v('from') + '"></label>'
    + '<label>노출 끝<input type="date" id="ad-f-to" value="' + v('to') + '"></label></div>'
    + '<label class="aaf-chk"><input type="checkbox" id="ad-f-on"' + ((!cur || cur.on !== 0) ? ' checked' : '') + '> 지금 바로 노출(ON) — 기간 안이면 손님 앱에 보입니다</label>'
    + '<div class="aaf-btns"><button type="button" class="aaf-save" onclick="admAdsSave()">' + (cur ? ' 수정 저장' : ' 광고 등록') + '</button>'
    + '<button type="button" class="aaf-new" onclick="admAdsNew()">＋ 새 광고</button></div>'
    + '</div>';
  if (!ads.length) {
    html += '<div style="padding:14px;text-align:center;color:#94a3b8;font-weight:800;font-size:12px;line-height:1.6;">아직 등록한 광고가 없습니다. 위에서 첫 광고를 등록해 보세요.<br>고객 화면에는 <b>기본 렉카연대 + 샘플 2개</b>가 보입니다.</div>';
  } else {
    for (i = 0; i < ads.length; i++) {
      var a = ads[i];
      var st = admAdsStatus(a);
      html += '<div class="adm-ad-row">'
        + '<div class="aar-top"><span> ' + rkAdEsc(a.name) + '</span><span class="aar-tag ' + st[1] + '">' + st[0] + '</span></div>'
        + '<div class="aar-sub"> ' + rkAdEsc(a.kind || '업종 미입력') + (a.tel ? ' ·  ' + rkAdEsc(a.tel) : '') + '</div>'
        + '<div class="aar-sub">' + rkAdEsc(a.desc || '소개 없음') + '</div>'
        + '<div class="aar-sub">'
        + '<button type="button" class="aar-code" onclick="admAdsCopyCode(\'' + a.id + '\')" aria-label="전용 코드 복사">' + rkIcoUse('i-key', 11, '') + rkAdEsc(rkAdCode(a)) + ' 복사</button>'
        + ' · ' + rkAdEsc(RK_AD_MODES[rkAdMode(a)]) + ' · 대표 ' + rkAdPickN(a) + '번</div>'
        + '<div class="aar-sub">' + rkIcoUse('i-film', 11, '') + ' ' + rkAdEsc(rkAdSlots(a).map(function (s, k) { return (k + 1) + ':' + (s ? String(s).replace(/^.*\//, '').slice(0, 20) : '—'); }).join('  ')) + '</div>'
        + '<div class="aar-sub">' + rkAckBadge(a.id) + '</div>'
        + '<div class="aar-sub"> ' + rkAdEsc((a.from || '즉시') + ' ~ ' + (a.to || '계속')) + '</div>'
        + '<div class="aar-btns">'
        + '<button type="button" onclick="admAdsEdit(\'' + a.id + '\')"> 수정</button>'
        + '<button type="button" onclick="admAdsToggle(\'' + a.id + '\')">' + (a.on ? ' 끄기' : '▶ 켜기') + '</button>'
        + (a.video ? '<button type="button" onclick="admAdsPreview(\'' + a.id + '\')"> 보기</button>' : '')
        + '<button type="button" onclick="admAdsDel(\'' + a.id + '\')" style="color:#b91c1c;"> 삭제</button>'
        + '</div></div>';
    }
  }
  list.innerHTML = html;
  return false;
}
function admAdsSave() {
  var g = function (id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  var onBox = document.getElementById('ad-f-on');
  var id = admAds.edit || ('ad' + Date.now().toString(36));
  var mlist = rkAdsMerge(), old = null, i;
  for (i = 0; i < mlist.length; i++) if (mlist[i].id === id) { old = mlist[i]; break; }
  var oldSlots = old ? rkAdSlots(old) : ['', '', ''];
  var slots = [g('ad-f-video'), g('ad-f-video2'), g('ad-f-video3')];
  for (i = 0; i < RK_AD_SLOTS; i++) {
    if (!slots[i] && rkMediaIsLocal(oldSlots[i])) slots[i] = oldSlots[i];   /* 광고주가 올린 영상은 입력칸이 비어도 지우지 않는다 */
  }
  var pick = parseInt(g('ad-f-pick'), 10) || 1;
  if (!slots[pick - 1]) { pick = 1; for (i = 0; i < slots.length; i++) if (slots[i]) { pick = i + 1; break; } }
  var code = adOwnNormCode(g('ad-f-code')) || (old ? rkAdCode(old) : rkAdCodeNorm('', id));
  var regionStr = [g('ad-f-sido'), g('ad-f-sigungu'), g('ad-f-dong')].filter(Boolean).join(' ');
  var scMode = g('ad-f-sched') || 'all';
  var scRange = String(g('ad-f-sched-range') || '').replace(/\s+/g, '');
  var scFrom = '', scTo = '';
  if (scMode === 'custom') {
    var mm = scRange.match(/^(\d{1,2}:\d{2})\s*~\s*(\d{1,2}:\d{2})$/);
    if (!mm) { try { setToast('직접 지정은 19:00~04:00 처럼 적어 주세요.'); } catch (eS0) {} return false; }
    scFrom = mm[1]; scTo = mm[2];
  }
  var a = rkAdNorm({
    id: id,
    name: g('ad-f-name'), kind: g('ad-f-kind'), desc: g('ad-f-desc'), tel: g('ad-f-tel'),
    video: slots[pick - 1] || '', slots: slots, pick: pick, mode: g('ad-f-mode'), code: code,
    from: g('ad-f-from'), to: g('ad-f-to'), on: (onBox && onBox.checked) ? 1 : 0,
    /* v598 — 광고현황 카드에 보여 줄 등록일. 처음 저장한 날로 두고, 수정해도 바꾸지 않는다. */
    pub: (old && old.pub) || rkAdDay(),
    region: (g('ad-f-scope') === 'nationwide' ? '전국' : regionStr),
    category: g('ad-f-cat') || g('ad-f-kind'),
    scope: g('ad-f-scope') || 'district', radiusKm: parseInt(g('ad-f-radius'), 10) || 10,
    sched: { mode: scMode, from: scFrom, to: scTo },
    roundStart: g('ad-f-round'), roundMin: parseInt(g('ad-f-roundmin'), 10) || 10
  });
  if (!a) { try { setToast('상호를 입력해 주세요.'); } catch (e0) {} try { document.getElementById('ad-f-name').focus(); } catch (e1) {} return false; }
  if (a.from && a.to && a.from > a.to) { try { setToast('노출 시작일이 끝일보다 늦습니다.'); } catch (e2) {} return false; }
  /* v547 — 회차 정원 5칸 · 대기 순번 배정 */
  try { rkAdBookApply(a, a.id); } catch (eBk) {}
  try {
    var tip = document.getElementById('ad-f-round-tip');
    if (tip) {
      if (!a.roundStart) tip.innerHTML = '회차를 비우면 <b>상시 노출</b>로 등록됩니다. 회차를 넣으면 지역·업종·회차마다 <b>5칸 정원</b>으로 예약됩니다.';
      else if (a.status === 'waiting') {
        var alts = rkAdAltRounds(a, 3);
        tip.innerHTML = '<b>' + a.roundStart + ' 회차는 마감(5/5)</b>입니다 — <b>대기 ' + (a.queueNo || 1) + '번</b>으로 접수됩니다. 가까운 빈 회차: '
          + (alts.length ? alts.map(function (t) { return '<button type="button" class="aaf-altbtn" onclick="admRoundPick(\'' + t + '\')">' + t + '</button>'; }).join(' ') : '오늘은 빈 회차가 없습니다') ;
      } else {
        var used = rkAdRoundPeers(a, a.id).filter(function (x) { return String(x.status) !== 'waiting'; }).length + 1;
        tip.innerHTML = '<b>' + a.roundStart + ' 회차 예약확정</b> — 이 지역·업종 ' + a.roundStart + ' 회차 정원 ' + used + '/' + RK_AD_CAP + '칸 사용. 먼저 등록한 광고주가 1순위입니다.';
      }
    }
  } catch (eTip) {}
  for (i = 0; i < mlist.length; i++) {
    if (mlist[i].id !== a.id && rkAdCode(mlist[i]) === rkAdCode(a)) {
      try { setToast(' ' + rkAdCode(a) + ' 코드는 다른 업체가 쓰고 있습니다 — [새 코드]를 눌러 주세요.'); } catch (eC) {}
      return false;
    }
  }
  var full = rkAdsMerge().filter(function (x) { return x.id !== a.id; });
  full.unshift(a);
  full = full.slice(0, RK_ADS_MAX);
  rkAdsLocalSave(full);
  admAds.edit = a.id;
  admAdsRender(document.getElementById('adm-list'));
  try {
    setToast(a.video
      ? (' 광고를 이 폰에 저장했어요. 서버로 보내는 중…')
      : (' 영상 없이 저장했어요 — 광고주 코드 ' + rkAdCode(a) + ' 로 광고주가 직접 올리거나 제작 의뢰로 받으면 됩니다.'));
  } catch (e4) {}
  rkAdsPost(rkAdsPostable(full), function (ok, why) {
    try {
      setToast(ok ? ' 광고 저장 완료 — 손님 앱 [ 광고현황]에 나옵니다.'
                  : (' 서버 저장 실패(' + (why || '연결') + ') — 이 폰에만 저장됐습니다. 잠시 뒤 다시 저장해 주세요.'));
    } catch (e5) {}
    try { rkAdsPaint(); } catch (e6) {}
    try { if (admState.tab === 'ads') admAdsRender(document.getElementById('adm-list')); } catch (e7) {}
  });
  return false;
}
function admRoundPick(t) {
  var el = document.getElementById('ad-f-round');
  if (el) el.value = String(t || '');
  try { admAdsSave(); } catch (e) {}
  return false;
}
function admAdsToggle(id) {
  var full = rkAdsMerge(), hit = null, i;
  for (i = 0; i < full.length; i++) if (full[i].id === id) { hit = full[i]; break; }
  if (!hit) return false;
  hit.on = hit.on ? 0 : 1;
  rkAdsLocalSave(full);
  try { if (!hit.on) rkAdPromote(); } catch (ePm2) {}
  admAdsRender(document.getElementById('adm-list'));
  rkAdsPost(rkAdsPostable(full), function (ok) {
    try { setToast(ok ? ('광고를 ' + (hit.on ? '켰습니다 — 이제 손님 앱에 보입니다.' : '껐습니다 — 손님 앱에서 빠집니다.')) : ' 서버 반영 실패 — 이 폰에만 적용됐습니다.'); } catch (e0) {}
    try { rkAdsPaint(); } catch (e1) {}
  });
  return false;
}
function admAdsDel(id) {
  var a = rkAdsFind(id);
  if (!a) return false;
  var okDel = true;
  try { okDel = window.confirm('「' + a.name + '」 광고를 삭제할까요?'); } catch (e0) { okDel = true; }
  if (!okDel) return false;
  var full = rkAdsMerge().filter(function (x) { return x.id !== id; });
  rkAdsLocalSave(full);
  if (admAds.edit === id) admAds.edit = '';
  admAdsRender(document.getElementById('adm-list'));
  try { rkAdPromote(); } catch (ePm) {}
  rkAdsPost(rkAdsPostable(full), function (ok) {
    try { setToast(ok ? '광고를 삭제했습니다.' : ' 서버 삭제 실패 — 이 폰에서만 지워졌습니다.'); } catch (e1) {}
    try { rkAdsPaint(); } catch (e2) {}
  });
  return false;
}
function admAdsPreview(id) {
  var a = rkAdsFind(id);
  if (!a) return false;
  try { closeAdminSheet(); } catch (e0) {}
  try { rkAdPlay(a); } catch (e1) {}
  try { setToast(' ' + a.name + ' 광고 영상을 맨 위에 띄웠습니다. [↩ 렉카연대 기본 영상]으로 돌아올 수 있어요.'); } catch (e2) {}
  return false;
}
window.admAdsRender = admAdsRender;
window.admAdsSave = admAdsSave;
window.admAdsNew = admAdsNew;
window.admAdsEdit = admAdsEdit;
window.admAdsDel = admAdsDel;
window.admAdsToggle = admAdsToggle;
window.admAdsPreview = admAdsPreview;
window.admAdsPreset = admAdsPreset;
var RK_RAD_STATIONS = [
  { id: 'old',  ico: 'radio',  name: '7080 · 추억의 올드팝', sub: 'NPO Radio 5 (네덜란드) · 60~80년대 · MP3', url: 'https://icecast.omroep.nl/radio5-bb-mp3' },
  /* v549 — 사장님 지적: “라디오 방송메뉴 가요가 없어? 외국전용?” → 한국 가요 5곳을 7080 바로 다음(스크롤 없이 보이는 자리)으로 올리고
     제목도 한글 중심으로 바꿨다. 주소와 v548 실제 재생 검증(readyState 3~4) 상태는 그대로. */
  { id: 'bigb', ico: 'radio', name: '한국 가요 · 올드&뉴', sub: 'Big B Radio K-Pop · 옛 가요와 최신 · MP3 192', url: 'https://antares.dribbcast.com/proxy/kpop?mp=/s' },
  { id: 'kpop24', ico: 'music', name: '한국 최신 가요 · K-POP', sub: 'Only Hits K-Pop · 24시간 최신 가요 · MP3', url: 'https://kpop.onlyhit.us/play' },
  { id: 'kwave', ico: 'music', name: '한국 가요 · K-WAVE', sub: 'K-Wave Radio · 한국·아시아 가요 · MP3', url: 'https://panel-eu-2.radiocast.net/listen/k-wave-radio-359/radio.mp3' },
  { id: 'yojos', ico: 'music', name: '한국 음악 · 요조숙남', sub: 'yojosuknam Radio (한국) · 한국 음악 연속 · MP3', url: 'https://stream.yojosuknam.com/live.mp3' },
  { id: 'atlkr', ico: 'radio', name: '한국어 라디오 · 코리아', sub: 'Atlanta Radio Korea · 한국어 방송·가요 · MP3', url: 'https://s2.radio.co/s481a3f747/listen' },
  { id: 'cafe', ico: 'music',  name: '카페음악 (어쿠스틱·로파이)', sub: 'Radio Paradise Mellow (미국) · AAC', url: 'https://stream.radioparadise.com/mellow-128' },
  { id: 'pop', ico: 'music',   name: '드라이브 팝송 (8090 히트)', sub: 'Radio Paradise Main (미국) · MP3', url: 'https://stream.radioparadise.com/mp3-128' },
  { id: 'drv', ico: 'car',   name: '드라이브 팝·록', sub: 'Radio Paradise Rock (미국) · AAC', url: 'https://stream.radioparadise.com/rock-128' },
  { id: 'world', ico: 'globe', name: '월드·어쿠스틱', sub: 'Radio Paradise Global (미국) · AAC', url: 'https://stream.radioparadise.com/global-128' },
  { id: 'jazz', ico: 'music',  name: '재즈·라운지', sub: 'Jazz Radio (프랑스) · MP3', url: 'https://jazzradio.ice.infomaniak.ch/jazzradio-high.mp3' },
  { id: 'cls', ico: 'music',  name: '클래식', sub: 'Venice Classic Radio (이탈리아) · MP3', url: 'https://uk2.streamingpulse.com/ssl/vcr1' }
];
var RK_RAD_KR = [
  ['radio', 'KBS 라디오 (콩)', 'onair.kbs.co.kr', 'https://onair.kbs.co.kr/'],
  ['music', 'MBC 라디오 FM4U', 'onair.imbc.com', 'https://onair.imbc.com/'],
  ['radio', 'SBS 라디오 (공식)', 'sbs.co.kr', 'https://www.sbs.co.kr/'],
  ['car', 'TBS 교통방송', 'tbs.seoul.kr', 'http://tbs.seoul.kr/'],
  ['radio', 'YTN 라디오', 'radio.ytn.co.kr', 'https://radio.ytn.co.kr/']
];
var RK_RAD_VOL_KEY = 'rk_rad_vol_v1';
var rkRadio = { id: '', playing: false, vol: 0.55, connecting: false, err: {} };
try { var _rv0 = parseFloat(localStorage.getItem(RK_RAD_VOL_KEY) || ''); if (isFinite(_rv0) && _rv0 >= 0.05 && _rv0 <= 1) rkRadio.vol = _rv0; } catch (eRv) {}
function rkRadEl() { return document.getElementById('rad-audio'); }
function rkRadSt(id) { for (var i = 0; i < RK_RAD_STATIONS.length; i++) if (RK_RAD_STATIONS[i].id === id) return RK_RAD_STATIONS[i]; return null; }
function rkRadCur() { return rkRadio.id ? rkRadSt(rkRadio.id) : null; }
function rkRadBuild() {
  var box = document.getElementById('rad-list');
  if (box && !box._built) {
    var h = '', i;
    for (i = 0; i < RK_RAD_STATIONS.length; i++) {
      var s = RK_RAD_STATIONS[i];
      h += '<button type="button" class="rad-item" data-id="' + s.id + '" aria-pressed="false" onclick="rkRadPick(\'' + s.id + '\')">'
        + '<span class="ri-ico" aria-hidden="true">' + rkIcoUse('i-' + (s.ico || 'radio'), 16, '') + '</span>'
        + '<span class="ri-ttl">' + rkAdEsc(s.name) + '</span>'
        + '<span class="ri-sub">' + rkAdEsc(s.sub) + '</span>'
        + '<span class="ri-tag" data-tag="' + s.id + '">바로 듣기</span></button>';
    }
    box.innerHTML = h;
    box._built = 1;
  }
  var kr = document.getElementById('rad-kr');
  if (kr && !kr._built) {
    var k = '', j;
    for (j = 0; j < RK_RAD_KR.length; j++) {
      k += '<a href="' + rkAdEsc(RK_RAD_KR[j][3]) + '" target="_blank" rel="noopener" aria-label="' + rkAdEsc(RK_RAD_KR[j][1]) + ' 공식 페이지 열기">'
        + '<span class="kr-ico" aria-hidden="true">' + rkIcoUse('i-' + (RK_RAD_KR[j][0] || 'radio'), 14, '') + '</span><span>' + rkAdEsc(RK_RAD_KR[j][1]) + '</span>'
        + '<span class="rk-b">' + rkAdEsc(RK_RAD_KR[j][2]) + '</span></a>';
    }
    kr.innerHTML = k;
    kr._built = 1;
  }
}
function rkRadPaint() {
  rkRadBuild();
  var st = rkRadCur();
  var ttl = document.getElementById('rad-ttl'), sub = document.getElementById('rad-sub'), ico = document.getElementById('rad-ico');
  var pb = document.getElementById('rad-play'), pct = document.getElementById('rad-pct');
  if (ttl) ttl.textContent = st ? (st.name + (rkRadio.playing ? ' — 재생 중' : (rkRadio.connecting ? ' — 연결 중…' : ' — 일시정지'))) : '방송을 골라 주세요';
  if (sub) sub.textContent = st ? (st.sub + (rkRadio.err[st.id] ? ' · 지금 연결되지 않음' : '')) : '아래 방송 중 하나를 누르면 바로 재생됩니다';
  if (ico) ico.innerHTML = rkIcoUse('i-' + ((st && st.ico) || 'radio'), 20, '');
  if (pb) pb.innerHTML = rkIcoUse(rkRadio.playing ? 'i-pause' : 'i-play', 13, '') + '<span id="rad-play-tx">' + (rkRadio.playing ? '일시정지' : '재생') + '</span>';
  var eqb = document.getElementById('rad-eq');
  if (eqb) eqb.classList.toggle('on', !!rkRadio.playing);
  if (pct) pct.textContent = Math.round(rkRadio.vol * 100) + '%';
  var items = document.querySelectorAll('#rad-list .rad-item');
  for (var i = 0; i < items.length; i++) {
    var id = items[i].getAttribute('data-id');
    var on = (id === rkRadio.id && rkRadio.playing);
    items[i].classList.toggle('on', on);
    items[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    var tag = items[i].querySelector('[data-tag]');
    if (tag) {
      var bad = !!rkRadio.err[id];
      tag.className = 'ri-tag' + (bad ? ' err' : '');
      tag.textContent = bad ? '지금 연결 안 됨' : (on ? '재생 중' : '바로 듣기');
    }
  }
  var mini = document.getElementById('rad-mini');
  var sheet = document.getElementById('radio-sheet');
  var show = !!(st && rkRadio.playing && (!sheet || sheet.hidden));
  if (mini) {
    mini.classList.toggle('on', show);
    var mt = document.getElementById('rad-mini-ttl'), ms = document.getElementById('rad-mini-sub');
    if (mt) mt.textContent = st ? st.name : '';
    if (ms) ms.textContent = st ? st.sub : '';
    var mp = document.getElementById('rad-mini-play');
    if (mp) mp.innerHTML = rkIcoUse(rkRadio.playing ? 'i-stop' : 'i-run', 13, '');
  }
}
function rkRadPlay(id, quiet) {
  var st = rkRadSt(id || rkRadio.id);
  if (!st) return false;
  var a = rkRadEl();
  if (!a) return false;
  rkRadio.id = st.id;
  rkRadio.connecting = true;
  if (a.getAttribute('src') !== st.url) {
    try { a.setAttribute('src', st.url); } catch (e0) {}
    try { a.load(); } catch (e1) {}
  }
  try { a.volume = rkRadio.vol; } catch (e2) {}
  rkRadio.playing = true;
  rkRadPaint();
  var p = null;
  try { p = a.play(); } catch (e3) { p = null; }
  if (p && p.then) {
    p.then(function () { rkRadio.connecting = false; rkRadio.playing = true; rkRadio.err[st.id] = 0; rkRadPaint(); })
     ['catch'](function () { rkRadio.connecting = false; rkRadio.playing = false; rkRadPaint(); try { setToast(' 재생을 시작하지 못했습니다. 다시 눌러 주세요.'); } catch (e4) {} });
  }
  setTimeout(function () { if (rkRadio.id === st.id && rkRadio.connecting) { rkRadio.connecting = false; rkRadPaint(); } }, 6000);
  if (!quiet) { try { setToast(' ' + st.name + ' — 재생합니다.'); } catch (e5) {} }
  return true;
}
function rkRadPause(quiet) {
  var a = rkRadEl();
  if (!a || !rkRadio.playing) return false;
  try { a.pause(); } catch (e0) {}
  rkRadio.playing = false;
  rkRadPaint();
  if (!quiet) { try { setToast(' 라디오를 잠시 멈췄습니다.'); } catch (e1) {} }
  return true;
}
function rkRadStop(quiet) {
  var a = rkRadEl();
  if (a) {
    try { a.pause(); } catch (e0) {}
    try { a.removeAttribute('src'); } catch (e1) {}
    try { a.load(); } catch (e2) {}
  }
  rkRadio.playing = false;
  rkRadio.connecting = false;
  rkRadio.id = '';
  rkRadPaint();
  if (!quiet) { try { setToast(' 라디오를 껐습니다.'); } catch (e3) {} }
  return false;
}
function rkRadToggle() {
  if (rkRadio.playing) return rkRadPause();
  if (rkRadio.id) return rkRadPlay(rkRadio.id);
  return rkRadPlay(RK_RAD_STATIONS[0].id);
}
function rkRadPick(id) {
  if (rkRadio.id === id && rkRadio.playing) return rkRadPause();
  rkRadio.err[id] = 0;
  return rkRadPlay(id);
}
function rkRadVolStep(dir) {
  var v = rkRadio.vol + (dir > 0 ? 0.1 : -0.1);
  v = Math.max(0.05, Math.min(1, Math.round(v * 100) / 100));
  rkRadio.vol = v;
  try { localStorage.setItem(RK_RAD_VOL_KEY, String(v)); } catch (e0) {}
  var a = rkRadEl();
  if (a) { try { a.volume = v; } catch (e1) {} }
  rkRadPaint();
  try { setToast(' 라디오 볼륨 ' + Math.round(v * 100) + '%'); } catch (e2) {}
  return false;
}
function rkRadVoiceHold() {
  if (rkRadio.playing) { rkRadPause(true); try { setToast(' 음성 대화를 시작해 라디오를 잠시 멈췄습니다.'); } catch (e) {} }
  return true;
}
function openRadioSheet(src) {
  var box = document.getElementById('radio-sheet');
  if (!box) return false;
  try { closeAdSheet(); } catch (eA0) {}
  try { if (document.body.classList.contains('bf-panel-open')) toggleBelowFold(false); } catch (e0) {}
  try { rkCloseOtherSheets(''); } catch (e1) {}
  rkRadBuild();
  box.hidden = false;
  rkRadPaint();
  try { box.querySelector('.rg-card').scrollTop = 0; } catch (e2) {}
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('radio-sheet'); } catch (e3) {}
  try { if (window.__rkStat) window.__rkStat('radio_sheet_open', String(src || '')); } catch (e4) {}
  return false;
}
function closeRadioSheet() {
  var box = document.getElementById('radio-sheet');
  if (box) box.hidden = true;
  rkRadPaint();
  return false;
}
window.openRadioSheet = openRadioSheet;
window.closeRadioSheet = closeRadioSheet;
window.rkRadPick = rkRadPick;
window.rkRadToggle = rkRadToggle;
window.rkRadStop = rkRadStop;
window.rkRadPause = rkRadPause;
window.rkRadVolStep = rkRadVolStep;
window.rkRadVoiceHold = rkRadVoiceHold;
(function () {
  'use strict';
  var outUrl = '', box = null;
  function css() {
    if (document.getElementById('rad-out-css')) return;
    var s = document.createElement('style');
    s.id = 'rad-out-css';
    s.textContent = [
      '.radout{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;}',
      '.radout[hidden]{display:none !important;}',
      '.radout .ro-dim{position:absolute;inset:0;background:rgba(8,32,52,.55);backdrop-filter:blur(2px);}',
      '.radout .ro-card{position:relative;width:100%;max-width:340px;border-radius:18px;background:#fff;border:1px solid #bae6fd;box-shadow:0 18px 40px rgba(2,32,56,.3);padding:16px 16px 13px;font-family:inherit;color:#0b2540;}',
      '.radout .ro-ico{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:12px;background-image:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;margin-bottom:8px;}',
      '.radout b{display:block;font-size:15px;font-weight:900;letter-spacing:-.4px;color:#0c4a6e;line-height:1.35;word-break:keep-all;}',
      '.radout p{margin:6px 0 12px;font-size:12.4px;font-weight:700;line-height:1.6;color:#334f66;word-break:keep-all;}',
      '.radout .ro-b{display:flex;gap:7px;}',
      '.radout button{flex:1;height:42px;border-radius:12px;border:1px solid #bae6fd;background:#f0f9ff;color:#0369a1;font-family:inherit;font-size:13px;font-weight:900;cursor:pointer;}',
      '.radout button.go{border:none;background-image:linear-gradient(135deg,#0ea5e9,#0369a1);color:#fff;box-shadow:0 6px 14px rgba(3,105,161,.28);}',
      '.radout button:active{transform:scale(.98);}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function build() {
    if (box) return box;
    css();
    box = document.createElement('div');
    box.id = 'rad-out';
    box.className = 'radout';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '공식 방송 페이지 열기 확인');
    box.innerHTML = '<div class="ro-dim"></div>'
      + '<div class="ro-card">'
        + '<span class="ro-ico"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="2.4"/><path d="M7.7 7.7a6 6 0 0 0 0 8.6M16.3 16.3a6 6 0 0 0 0-8.6M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2"/></svg></span>'
        + '<b id="rad-out-ttl">공식 방송 페이지</b>'
        + '<p>공식 페이지는 <b>앱 밖 새 창</b>에서 엽니다. 앱 화면은 그대로 남고, 듣고 있던 라디오도 계속 재생됩니다.</p>'
        + '<div class="ro-b"><button type="button" id="rad-out-x">앱에서 계속</button><button type="button" class="go" id="rad-out-go">새 창에서 열기</button></div>'
      + '</div>';
    document.body.appendChild(box);
    box.querySelector('.ro-dim').addEventListener('click', close);
    box.querySelector('#rad-out-x').addEventListener('click', close);
    box.querySelector('#rad-out-go').addEventListener('click', go);
    return box;
  }
  function close() { if (box) box.hidden = true; outUrl = ''; }
  function go() {
    var u = outUrl;
    close();
    if (!u) return;
    var w = null;
    try { w = window.open(u, '_blank', 'noopener'); } catch (e) { w = null; }
    if (!w) {
      /* 팝업이 막힌 기기 — 앱 화면은 절대 넘기지 않고 주소만 복사해 준다 */
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u); } catch (e2) {}
      try { setToast('새 창이 막혀 주소를 복사했습니다 — 폰 브라우저에 붙여 넣어 주세요.'); } catch (e3) {}
    }
  }
  function ask(url, name) {
    build();
    outUrl = String(url || '');
    var t = document.getElementById('rad-out-ttl');
    if (t) t.textContent = (name || '공식 방송 페이지') + ' 열기';
    box.hidden = false;
    return false;
  }
  window.rkRadOutAsk = ask;
  /* 공식 바로가기 링크 — 앱 화면을 넘기지 않고 한 번 더 물어본다 */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var a = t.closest('#rad-kr a');
    if (!a) return;
    ev.preventDefault();
    ev.stopPropagation();
    ask(a.getAttribute('href'), (a.querySelector('span:nth-child(2)') || {}).textContent || a.textContent.replace(/\s+/g, ' ').trim());
  }, true);
})();
try {
  var _radA = document.getElementById('rad-audio');
  if (_radA) {
    _radA.addEventListener('error', function () {
      var st = rkRadCur();
      if (!st) return;
      rkRadio.err[st.id] = 1;
      rkRadio.playing = false;
      rkRadio.connecting = false;
      rkRadPaint();
      try { setToast(' ' + st.name + ' 이 지금 연결되지 않습니다. 다른 방송을 눌러 주세요.'); } catch (e0) {}
    });
    _radA.addEventListener('playing', function () { rkRadio.connecting = false; rkRadio.playing = true; var st = rkRadCur(); if (st) rkRadio.err[st.id] = 0; rkRadPaint(); });
    _radA.addEventListener('pause', function () { if (!rkRadio.playing) return; rkRadio.playing = false; rkRadPaint(); });
  }
} catch (eRadBind) {}
try {
  ['startListening', 'rkHfToggle', 'rkRtStart', 'rkModeStartVoice', 'rkModePanelPick'].forEach(function (fn) {
    var orig = window[fn];
    if (typeof orig !== 'function' || orig._radWrap) return;
    var wrapped = function () { try { rkRadVoiceHold(); } catch (e0) {} return orig.apply(this, arguments); };
    wrapped._radWrap = 1;
    window[fn] = wrapped;
  });
} catch (eWrap) {}
try { setTimeout(function () { try { rkAdsRemote(false); } catch (e0) {} }, 4000); } catch (eBoot) {}
try { rkRadPaint(); } catch (ePaint0) {}