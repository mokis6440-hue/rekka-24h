/* ══════════════════════════════════════════════════════════════════════════
   v736 (사장님 지시) — 「레키 숏폼」 틱톡·쇼츠형 세로 영상 피드 + 영상 올리기
   · 위아래로 쓸어 넘기면 한 화면에 한 편씩(스크롤 스냅) 자동재생 · 톡 = 일시정지
   · 오른쪽 기둥 = 좋아요 · 관련 영상 · 공유 · 저장 · 신고 · 올리기(+)
   · 아래 = 분류·태그·제목·설명·올린 사람, 그리고 [관련 영상] 칩 2~3개(한 번 톡으로 점프)
   · 같은 분류·태그가 겹치는 영상을 «다음 차례»로 앞당겨 유튜브·틱톡처럼 이어 본다
   · 올리기: 폰 카메라로 바로 찍기 / 갤러리에서 고르기 / 유튜브·링크로 올리기
       – 관리자(4984)는 바로 게시, 그 밖에는 «승인 대기»로 접수(도배·트래픽 폭증 차단)
       – 60초 · 25MB까지, 영상은 이 폰(IndexedDB)에 보관
   · 관리자(4984) [관리] = 게시 / 숨김 / 삭제 / 신고 접수 확인
   · 들어가는 곳: 대문 모니터 채널 줄 · TV 채널 줄 · 전체 메뉴 배너 · 말로
     ("틱톡 보여줘" · "숏폼 열어" · "짧은 영상" · "쇼츠")
   이모지 금지 — 그림문자는 쓰지 않고 앱의 SVG 아이콘(#i-...)만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkShorts736) return;
  window.__rkShorts736 = 1;

  var V = 'v736';
  var K_ITEMS = 'rk-shorts-items-v736';
  var K_LIKE = 'rk-shorts-like-v736';
  var K_TAG = 'rk-shorts-tag-v736';
  var K_HIDE = 'rk-shorts-hide-v736';
  var K_REP = 'rk-shorts-rep-v736';
  var K_SEEN = 'rk-shorts-seen-v736';
  var K_MUTE = 'rk-shorts-mute-v736';
  var K_HINT = 'rk-shorts-hint-v736';
  var DB_NAME = 'rk-shorts-db', DB_STORE = 'v';

  var CATS = ['구난·출동', '요금·안내', '만능·서류', '생활편의', '매장·홍보', '레키'];

  /* ── 0. 기본 피드 — 앱에 이미 있는 세로 화면용 영상 11편(빈 화면 금지) ──
     사장님이 그동안 만든 렉카연대 영상 그대로 쓴다. 처음 열어도 바로 11편이 넘어간다. */
  var DEFAULTS = [
    { id: 'd-crane', src: 'assets/mini-tv-crane.mp4', pos: 'assets/shorts/crane.jpg',
      t: '크레인·복합 견인, 산길에서도 한 번에',
      d: '5톤·트랙터·버스까지 — 크레인과 구난차가 함께 붙는 복합 견인. 비탈길·산길처럼 혼자 못 빼는 현장에 먼저 갑니다.',
      by: '렉카연대', cat: '구난·출동', tags: ['크레인', '대형견인', '고속도로', '5톤'] },
    { id: 'd-road', src: 'assets/mini-tv-road.mp4', pos: 'assets/shorts/road.jpg',
      t: '폭설·빙판길에도 필요한 순간 바로 곁으로',
      d: '눈이 쌓인 새벽, 미끄러진 차 앞에 렉카연대가 먼저 도착합니다. 24시간 365일 전국 출동.',
      by: '렉카연대', cat: '구난·출동', tags: ['폭설', '겨울', '긴급출동', '24시간'] },
    { id: 'd-night', src: 'assets/mini-tv-night-brake.mp4', pos: 'assets/shorts/night-brake.jpg',
      t: '야간 고속도로, 불빛 켜고 안전하게',
      d: '밤길 사고는 2차 사고가 더 무섭습니다. 경광등과 후방 경고판을 먼저 세우고 안전구역부터 만듭니다.',
      by: '렉카연대', cat: '구난·출동', tags: ['야간', '2차사고', '안전', '고속도로'] },
    { id: 'd-fee', src: 'assets/mini-tv-fee.mp4', pos: 'assets/shorts/fee.jpg',
      t: '국토부 표준요금, 안내한 금액 그대로',
      d: '거리·톤수·구간에 야간·휴일 할증까지 자동 계산. 손님께 알려 드린 금액과 청구서 금액이 같습니다.',
      by: '렉카연대', cat: '요금·안내', tags: ['표준요금', '견적', '계산서', '국토부'] },
    { id: 'd-docs', src: 'assets/mini-tv-docs.mp4', pos: 'assets/shorts/docs.jpg',
      t: '견적서·구난동의서, 현장에서 바로 발행',
      d: '표준견인요금계산서와 구난동의서를 사진 한 장으로 만들어 그 자리에서 서명까지 받습니다.',
      by: '렉카연대', cat: '만능·서류', tags: ['견적서', '구난동의서', '서류', '현장'] },
    { id: 'd-scan', src: 'assets/mini-tv-scan.mp4', pos: 'assets/shorts/scan.jpg',
      t: '찍으면 읽는 AI 판독 — 차종·톤수·특장',
      d: '차량 사진 한 장으로 차종·톤수·특장을 읽고, 필요한 서류와 요금 계산까지 한 번에 이어집니다.',
      by: '렉카연대', cat: '만능·서류', tags: ['AI판독', '카메라', '차종', '특장'] },
    { id: 'd-fleet', src: 'assets/mini-tv-fleet.mp4', pos: 'assets/shorts/fleet.jpg',
      t: '물류·법인 전용, ERP·DB 실시간 연동',
      d: '회사 코드 하나로 기사 전원의 출동·정산을 한 화면에서 봅니다. 회사 ERP와도 바로 이어집니다.',
      by: '렉카연대', cat: '전국·관제', tags: ['물류', '법인', 'ERP', '관제'] },
    { id: 'd-map', src: 'assets/mini-tv-map.mp4', pos: 'assets/shorts/map.jpg',
      t: '위치는 원터치, 업종은 사진 한 장 — 등록비 0원',
      d: '내 주변 렉카·공업사를 가까운 순서로 찾습니다. 업체는 사진 한 장으로 무료 등록하고 전국 검색에 바로 노출됩니다.',
      by: '렉카연대', cat: '생활편의', tags: ['내위치', '업체검색', '무료등록', '주변'] },
    { id: 'd-menu', src: 'assets/mini-tv-menu.mp4', pos: 'assets/shorts/menu.jpg',
      t: '한 화면에 담은 앱 메뉴 15가지',
      d: '고속도로 CCTV부터 세금계산서까지 — 자주 쓰는 기능을 한 판에 모았습니다. 말로 시켜도 바로 열립니다.',
      by: '렉카연대', cat: '생활편의', tags: ['앱안내', '메뉴', '사용법', '원터치'] },
    { id: 'd-rekki', src: 'assets/rekki-mascot/01_wave_greet.mp4', pos: 'assets/rekki-mascot/rekki_hair_official.webp',
      t: '레키가 인사합니다 — 무엇이든 말로 시키세요',
      d: '렉카연대의 얼굴 레키. 요금·출동·서류·날씨까지 말로 물으면 바로 답합니다.',
      by: '렉카연대', cat: '레키', tags: ['레키', '음성', '상담', '앱안내'] },
    { id: 'd-translate', src: 'assets/mini-tv-translate.mp4', pos: 'assets/shorts/translate.jpg',
      t: '외국인 기사님과 바로 통역',
      d: '사진·음성 양방향 통역. 외국인 기사·화주와 현장에서 말이 바로 통합니다.',
      by: '렉카연대', cat: '생활편의', tags: ['통역', '외국인', '기사', '번역'] }
  ];

  /* ── 1. 작은 도구들 ─────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function svg(id, w) {
    var z = w || 15;
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"'
      + ' style="width:' + z + 'px;height:' + z + 'px;fill:none;stroke:currentColor;stroke-width:1.9;'
      + 'stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  }
  function heart(w) {
    var z = w || 21;
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"'
      + ' style="width:' + z + 'px;height:' + z + 'px;fill:currentColor"><path d="M12 20.4s-7.6-4.6-9.5-9.1C1.1 7.8 3 4.6 6.3 4.6c2 0 3.4 1.1 4.2 2.3.4.6 1.1.6 1.5 0 .8-1.2 2.2-2.3 4.2-2.3 3.3 0 5.2 3.2 3.8 6.7-1.9 4.5-9.5 9.1-9.5 9.1Z"/></svg>';
  }
  function toast(m) {
    try { if (typeof window.setToast === 'function') { window.setToast(m); return; } } catch (e0) {}
    try { if (typeof window.toast === 'function') window.toast(m); } catch (e1) {}
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function isAdm() {
    try { if (typeof window.admKey === 'function' && window.admKey() === '4984') return true; } catch (e0) {}
    try { if (String(localStorage.getItem('rk_admin_key_v1') || '') === '4984') return true; } catch (e1) {}
    return false;
  }
  function nowMs() { return Date.now(); }
  function stamp(ms) {
    var d = new Date(ms || nowMs());
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* ── 2. 영상 보관함(IndexedDB) — 이 폰에 영상 파일을 그대로 둔다 ──────── */
  var IDB = { db: null, bad: false };
  function idbOpen() {
    return new Promise(function (res, rej) {
      if (IDB.db) { res(IDB.db); return; }
      if (IDB.bad || !window.indexedDB) { rej(new Error('no-idb')); return; }
      var r;
      try { r = indexedDB.open(DB_NAME, 1); } catch (e) { IDB.bad = true; rej(e); return; }
      r.onupgradeneeded = function () {
        try { var db = r.result; if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE); } catch (e0) {}
      };
      r.onsuccess = function () { IDB.db = r.result; res(IDB.db); };
      r.onerror = function () { IDB.bad = true; rej(r.error || new Error('idb')); };
    });
  }
  function idbPut(key, val) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(val, key);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error || new Error('put')); };
      });
    });
  }
  function idbGet(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var q = tx.objectStore(DB_STORE).get(key);
        q.onsuccess = function () { res(q.result || null); };
        q.onerror = function () { rej(q.error || new Error('get')); };
      });
    });
  }
  function idbDel(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).delete(key);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { res(false); };
      });
    });
  }

  /* ── 3. 목록 — 기본 피드 + 내가 올린 영상 + 숨김/신고 ──────────────────── */
  function mineList() { var a = lsGet(K_ITEMS, []); return Array.isArray(a) ? a : []; }
  function saveMine(a) { lsSet(K_ITEMS, a || []); }
  function hiddenIds() { var a = lsGet(K_HIDE, []); return Array.isArray(a) ? a : []; }
  function isHidden(id) { return hiddenIds().indexOf(id) >= 0; }
  function setHidden(id, on) {
    var a = hiddenIds().filter(function (x) { return x !== id; });
    if (on) a.push(id);
    lsSet(K_HIDE, a);
  }
  function reportsOf(id) {
    var a = lsGet(K_REP, []);
    if (!Array.isArray(a)) return [];
    return a.filter(function (r) { return r && r.id === id; });
  }
  function allItems() {
    var out = mineList().slice().concat(DEFAULTS.slice());
    return out.filter(function (it) { return it && (it.src || it.blob || it.yt); });
  }
  function feedItems() {
    /* 숨김(관리자)은 빼고, 내가 올린 승인 대기 영상은 올린 사람에게만 보인다 */
    return allItems().filter(function (it) { return !isHidden(it.id); });
  }
  function itemById(id) {
    var a = allItems();
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }

  /* ── 3-1. 꾸미기(자막·스티커·색감·배속·BGM·모자이크) — 올리기와 피드가 같은 값을 쓴다 ── */
  var FILTERS = {
    none: { lb: '기본', css: '' },
    vivid: { lb: '선명하게', css: 'saturate(1.38) contrast(1.1) brightness(1.05)' },
    night: { lb: '야간 선명', css: 'brightness(1.24) contrast(1.2) saturate(1.12)' },
    cinema: { lb: '시네마', css: 'contrast(1.16) saturate(.88) sepia(.18)' },
    mono: { lb: '흑백', css: 'grayscale(1) contrast(1.14)' }
  };
  var STICKERS = {
    none: { lb: '없음' },
    rekki: { lb: '레키', img: 'assets/rekki-mascot/rekki_hair_official.webp' },
    logo: { lb: '렉카연대 로고', img: 'assets/logo.png' },
    mark: { lb: '1599-4984', text: '렉카연대 1599-4984' }
  };
  var BGMS = {
    none: { lb: '무음' },
    calm: { lb: '잔잔', src: 'assets/bgm-calm.mp3' },
    drive: { lb: '드라이브', src: 'assets/bgm-drive.mp3' },
    epic: { lb: '웅장', src: 'assets/bgm-epic.mp3' },
    tense: { lb: '긴장', src: 'assets/bgm-tense.mp3' }
  };
  var TX_COLORS = ['#ffffff', '#0b1220', '#fde047', '#7dd3fc', '#fb7185'];
  var TX_POS = { top: { x: 50, y: 15 }, mid: { x: 50, y: 46 }, bottom: { x: 50, y: 76 } };
  var STK_POS = { tl: { x: 16, y: 20 }, tr: { x: 84, y: 20 }, bl: { x: 16, y: 72 }, br: { x: 84, y: 72 } };
  var MOS_POS = { off: null, plate: { x: 50, y: 62, w: 58, h: 12 }, face: { x: 50, y: 26, w: 46, h: 26 } };

  function decoOf(it) { return (it && it.deco && typeof it.deco === 'object') ? it.deco : null; }
  function decoDirty(d) {
    if (!d) return false;
    return !!(d.tx || (d.stk && d.stk !== 'none') || (d.flt && d.flt !== 'none') || (d.mos && d.mos !== 'off') || (d.spd && Number(d.spd) !== 1) || (d.bgm && d.bgm !== 'none'));
  }
  function decoInner(d) {
    var h = '';
    if (!d) return h;
    if (d.mos && d.mos !== 'off') h += '<span class="rks-dmos" data-d="mos"></span>';
    var st = STICKERS[d.stk];
    if (st && st.img) h += '<img class="rks-dstk" data-d="stk" src="' + esc(st.img) + '" alt="">';
    else if (st && st.text) h += '<span class="rks-dstk rks-dwm" data-d="stk">' + esc(st.text) + '</span>';
    if (d.tx) h += '<div class="rks-dtx" data-d="tx">' + esc(d.tx) + '</div>';
    return h;
  }
  function decoHtml(it) {
    var d = decoOf(it);
    if (!d) return '';
    var inner = decoInner(d);
    return inner ? '<div class="rks-deco" aria-hidden="true">' + inner + '</div>' : '';
  }
  /* 영상이 «실제로 그려진 사각형»을 기준으로 자막·스티커·모자이크를 앉힌다 */
  function paintOverlay(host, v, d) {
    if (!host || !v || !d) return;
    var vw = v.videoWidth || 0, vh = v.videoHeight || 0;
    var bw = host.clientWidth || 0, bh = host.clientHeight || 0;
    if (!vw || !vh || !bw || !bh) return;
    var sc = Math.min(bw / vw, bh / vh);
    var w = vw * sc, h = vh * sc;
    var x0 = (bw - w) / 2, y0 = (bh - h) / 2;
    var tx = host.querySelector('[data-d="tx"]');
    if (tx) {
      if (!d.tx) { tx.style.display = 'none'; }
      else {
        var p = TX_POS[d.txPos] || TX_POS.bottom;
        tx.style.display = '';
        tx.style.left = (x0 + w * p.x / 100) + 'px';
        tx.style.top = (y0 + h * p.y / 100) + 'px';
        tx.style.maxWidth = Math.round(w * 0.88) + 'px';
        tx.style.color = d.txColor || '#ffffff';
        tx.style.fontSize = Math.max(11, Math.round(w * 0.048)) + 'px';
      }
    }
    var st = host.querySelector('[data-d="stk"]');
    if (st) {
      var q = STK_POS[d.stkPos] || STK_POS.br;
      var s = Math.max(38, Math.round(w * 0.19));
      st.style.left = (x0 + w * q.x / 100) + 'px';
      st.style.top = (y0 + h * q.y / 100) + 'px';
      if (st.tagName === 'IMG') { st.style.width = s + 'px'; st.style.transform = 'translate(-50%,0)'; }
      else { st.style.width = 'auto'; st.style.transform = 'translate(-50%,0)'; st.style.fontSize = Math.max(9.5, Math.round(w * 0.026)) + 'px'; }
    }
    var mo = host.querySelector('[data-d="mos"]');
    if (mo) {
      var m = MOS_POS[d.mos] || MOS_POS.plate;
      if (!m) { mo.style.display = 'none'; }
      else {
        mo.style.display = '';
        mo.style.left = (x0 + w * m.x / 100 - w * m.w / 200) + 'px';
        mo.style.top = (y0 + h * m.y / 100 - h * m.h / 200) + 'px';
        mo.style.width = Math.round(w * m.w / 100) + 'px';
        mo.style.height = Math.round(h * m.h / 100) + 'px';
      }
    }
  }
  function ytId(u) {
    var s = String(u || '');
    var m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{6,20})/);
    return m ? m[1] : '';
  }
  function ytSrc(id) {
    return 'https://www.youtube-nocookie.com/embed/' + id
      + '?autoplay=1&mute=1&loop=1&playlist=' + id + '&rel=0&playsinline=1&modestbranding=1';
  }

  /* ── 4. 좋아요 · 관심 태그(추천) ──────────────────────────────────────── */
  function likes() { var o = lsGet(K_LIKE, {}); return (o && typeof o === 'object') ? o : {}; }
  function likeCount(it) {
    var o = likes()[it.id] || {};
    return { n: (o.n || 0) + (it.likeBase || 0), mine: !!o.mine };
  }
  function toggleLike(it) {
    var o = likes();
    var cur = o[it.id] || { n: 0, mine: false };
    cur.mine = !cur.mine;
    cur.n = Math.max(0, (cur.n || 0) + (cur.mine ? 1 : -1));
    o[it.id] = cur;
    lsSet(K_LIKE, o);
    bumpTags(it.tags || [], cur.mine ? 1.4 : -0.7);
    if (cur.mine) markSeen(it.id);
    return cur;
  }
  function tagW() { var o = lsGet(K_TAG, {}); return (o && typeof o === 'object') ? o : {}; }
  function bumpTags(tags, add) {
    if (!tags || !tags.length) return;
    var w = tagW();
    for (var i = 0; i < tags.length; i++) {
      var k = String(tags[i] || '').trim();
      if (!k) continue;
      w[k] = Math.max(0, Math.round(((w[k] || 0) + add) * 10) / 10);
    }
    /* 너무 쌓이면 절반으로 눌러 최근 취향이 더 잘 보이게 */
    var keys = Object.keys(w);
    if (keys.length > 60) keys.forEach(function (k2) { w[k2] = Math.round(w[k2] * 0.5 * 10) / 10; });
    lsSet(K_TAG, w);
  }
  function seenIds() { var a = lsGet(K_SEEN, []); return Array.isArray(a) ? a : []; }
  function markSeen(id) {
    var a = seenIds();
    if (a.indexOf(id) < 0) { a.unshift(id); if (a.length > 300) a.length = 300; lsSet(K_SEEN, a); }
  }
  function hasSeen(id) { return seenIds().indexOf(id) >= 0; }

  /* 같은 분류·태그가 겹칠수록 점수가 높다 — 유튜브·틱톡의 «관련 영상» 순서 */
  function scoreOf(it, w, base) {
    var s = 0, tags = it.tags || [];
    for (var i = 0; i < tags.length; i++) s += (w[tags[i]] || 0);
    if (base && base.cat && it.cat && base.cat === it.cat) s += 1.6;
    var ov = 0;
    if (base && base.tags) {
      for (var j = 0; j < tags.length; j++) if (base.tags.indexOf(tags[j]) >= 0) ov += 1;
    }
    s += ov * 1.1;
    if (!hasSeen(it.id)) s += 0.6;
    return s;
  }
  function relatedTo(cur, n) {
    var w = tagW();
    var pool = feedItems().filter(function (it) { return it.id !== cur.id; });
    pool.sort(function (a, b) { return scoreOf(b, w, cur) - scoreOf(a, w, cur); });
    return pool.slice(0, n || 3);
  }
  /* 첫 순서 — 내가 올린 새 영상이 먼저, 그 다음은 관심 태그 순(단, 처음엔 기본 순서 그대로) */
  function orderFeed() {
    var list = feedItems();
    var my = list.filter(function (it) { return it.mine; });
    var rest = list.filter(function (it) { return !it.mine; });
    var w = tagW();
    var touched = Object.keys(w).length > 0;
    if (touched) {
      rest = rest.map(function (it, i) { return { it: it, s: scoreOf(it, w, null), i: i }; })
        .sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); })
        .map(function (x) { return x.it; });
    }
    return my.concat(rest);
  }

  /* ── 5. 화면 만들기 ─────────────────────────────────────────────────── */
  var S = {
    built: false, root: null, scroll: null, order: [], idx: 0, cur: null,
    urls: {}, muted: true, soundAsked: false, io: null, seenT: {}, hintT: 0,
    reorderT: 0, sheet: null, pend: null, open: false, scrollAt: 0, pushed: 0
  };

  function build() {
    if (S.built) return;
    S.built = true;
    var root = document.createElement('section');
    root.id = 'rks'; root.className = 'rks'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '레키 숏폼 — 위아래로 넘겨 보는 짧은 영상');
    root.innerHTML =
      '<div class="rks-top">'
        + '<button type="button" class="rks-btn" id="rks-x" aria-label="숏폼 닫기">' + svg('i-x', 16) + '</button>'
        + '<div class="rks-ttl"><b>레키 숏폼</b><i>위아래로 넘겨 보세요</i></div>'
        + '<button type="button" class="rks-btn" id="rks-guide" aria-label="숏폼 사용법">?</button>'
        + '<button type="button" class="rks-btn" id="rks-snd" aria-pressed="false" aria-label="소리 켜기">' + svg('i-mute', 16) + '</button>'
        + '<button type="button" class="rks-btn" id="rks-adm" hidden aria-label="숏폼 관리자 — 게시·숨김·삭제">' + svg('i-key', 15) + '</button>'
      + '</div>'
      + '<div class="rks-scroll" id="rks-scroll" tabindex="0" aria-label="숏폼 영상 목록"></div>'
      + '<div class="rks-hint" id="rks-hint">' + svg('i-swipe', 14) + '<span>위로 쓸어 넘기면 다음 영상 · 톡 누르면 멈춤</span></div>'
      + '<div class="rks-shade" id="rks-shade" hidden><div class="rks-sheet" id="rks-sheet" role="document"></div></div>';
    document.body.appendChild(root);
    S.root = root;
    S.scroll = $('rks-scroll');
    S.shade = $('rks-shade');
    S.sheetEl = $('rks-sheet');

    $('rks-x').addEventListener('click', function (ev) { ev.preventDefault(); close(); });
    $('rks-snd').addEventListener('click', function (ev) { ev.preventDefault(); setSound(!S.muted ? false : true); });
    $('rks-guide').addEventListener('click', function (ev) { ev.preventDefault(); openGuide(); });
    $('rks-adm').addEventListener('click', function (ev) { ev.preventDefault(); openAdmin(); });
    S.shade.addEventListener('click', function (ev) { if (ev.target === S.shade) closeSheet(); });

    S.scroll.addEventListener('scroll', function () {
      S.scrollAt = nowMs();
      /* 스크롤이 멈추면 그때 순서를 다시 계산해 «보는 중에 화면이 튀는» 일을 막는다 */
      if (S.reorderT) { try { clearTimeout(S.reorderT); } catch (e0) {} }
      S.reorderT = setTimeout(syncCurrent, 180);
    }, { passive: true });

    document.addEventListener('keydown', function (ev) {
      if (!S.open) return;
      if (ev.key === 'Escape') {
        if (S.shade && !S.shade.hidden) { closeSheet(); return; }
        ev.preventDefault(); close(); return;
      }
      if (S.shade && !S.shade.hidden) return;
      if (ev.key === 'ArrowDown' || ev.key === 'PageDown') { ev.preventDefault(); step(1); }
      else if (ev.key === 'ArrowUp' || ev.key === 'PageUp') { ev.preventDefault(); step(-1); }
      else if (ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); tapCur(); }
    }, true);

    window.addEventListener('popstate', function () {
      try { if (S.open) close(true); } catch (e) {}
    });
  }

  function slideHtml(it) {
    var lk = likeCount(it);
    var rel = relatedTo(it, 3);
    var art = it.pos ? ' style="background-image:url(&quot;' + esc(it.pos) + '&quot;)"' : '';
    var tags = (it.tags || []).slice(0, 4).map(function (t) { return '<span class="rks-tg">#' + esc(t) + '</span>'; }).join('');
    var relHtml = '';
    if (rel.length) {
      relHtml = '<div class="rks-rel">'
        + '<div class="rks-rel-h">' + svg('i-sparkle', 12) + '이어 볼 관련 영상</div>'
        + '<div class="rks-rel-row">';
      for (var i = 0; i < rel.length; i++) {
        var r = rel[i];
        var thumb = r.pos
          ? '<img src="' + esc(r.pos) + '" alt="" loading="lazy">'
          : '<img alt="" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 60 40%22%3E%3Crect width=%2260%22 height=%2240%22 fill=%22%230b1f38%22/%3E%3C/svg%3E">';
        relHtml += '<button type="button" class="rks-rc" data-jump="' + esc(r.id) + '" aria-label="관련 영상 — ' + esc(r.t) + ' 바로 보기">'
          + thumb + '<span>' + esc(r.t) + '</span></button>';
      }
      relHtml += '</div></div>';
    }
    var st = '';
    if (it.st === 'wait') st = '<span class="rks-wait">승인 대기 — 관리자가 확인하면 모두에게 보입니다</span>';
    var d = decoOf(it);
    var fcss = (d && FILTERS[d.flt] && FILTERS[d.flt].css) ? ' filter:' + FILTERS[d.flt].css + ';' : '';
    var media = it.yt
      ? '<iframe class="rks-v rks-yt" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="' + esc(it.t) + '"></iframe>'
      : '<video class="rks-v" playsinline webkit-playsinline loop muted preload="none"'
        + (it.pos ? ' poster="' + esc(it.pos) + '"' : '') + (fcss ? ' style="' + fcss + '"' : '')
        + ' aria-label="' + esc(it.t) + '"></video>';
    return '<article class="rks-sl' + (it.pos ? '' : ' noart') + '" data-id="' + esc(it.id) + '" data-spd="' + (d && d.spd ? d.spd : 1) + '" aria-label="' + esc(it.t) + '">'
      + '<div class="rks-bg"' + art + '></div>'
      + media
      + '<div class="rks-grad"></div><div class="rks-grad2"></div>'
      + decoHtml(it)
      + '<button type="button" class="rks-tap" data-a="tap" aria-label="영상 멈춤 또는 다시 재생"></button>'
      + '<div class="rks-bigplay">' + svg('i-play', 30) + '</div>'
      + '<div class="rks-side">'
        + '<button type="button" class="rks-ab' + (lk.mine ? ' liked' : '') + '" data-a="like" aria-pressed="' + (lk.mine ? 'true' : 'false') + '" aria-label="좋아요">'
          + '<span class="ic">' + heart(21) + '</span><span class="lb">' + (lk.n || '좋아요') + '</span></button>'
        + '<button type="button" class="rks-ab" data-a="rel" aria-label="관련 영상 보기">'
          + '<span class="ic">' + svg('i-sparkle', 21) + '</span><span class="lb">관련</span></button>'
        + '<button type="button" class="rks-ab" data-a="share" aria-label="공유">'
          + '<span class="ic">' + svg('i-send', 21) + '</span><span class="lb">공유</span></button>'
        + '<button type="button" class="rks-ab" data-a="save" aria-label="영상 저장">'
          + '<span class="ic">' + svg('i-download', 21) + '</span><span class="lb">저장</span></button>'
        + '<button type="button" class="rks-ab" data-a="report" aria-label="신고">'
          + '<span class="ic">' + svg('i-flag', 20) + '</span><span class="lb">신고</span></button>'
        + '<button type="button" class="rks-ab up" data-a="upload" aria-label="영상 올리기">'
          + '<span class="ic">' + svg('i-plus', 24) + '</span><span class="lb">올리기</span></button>'
      + '</div>'
      + '<div class="rks-info">'
        + '<button type="button" class="rks-cat" data-a="cat">' + svg('i-tag', 12) + '#' + esc(it.cat || '기타') + '</button>'
        + (tags ? '<div class="rks-tags">' + tags + '</div>' : '')
        + '<h2 class="rks-h">' + esc(it.t) + '</h2>'
        + (it.d ? '<p class="rks-d">' + esc(it.d) + '</p>' : '')
        + '<div class="rks-by"><b>' + esc(it.by || '렉카연대') + '</b><span class="dot"></span><span>' + esc(it.at || '공식') + '</span>'
          + (it.mine ? '<span class="dot"></span><span>내 영상</span>' : '') + '</div>'
        + st + relHtml
      + '</div>'
      + '<div class="rks-prog"><i></i></div>'
      + '</article>';
  }

  function render(startId) {
    if (!S.scroll) return;
    revokeAll();
    S.order = orderFeed();
    var h = '';
    for (var i = 0; i < S.order.length; i++) h += slideHtml(S.order[i]);
    S.scroll.innerHTML = h;
    bindSlides();
    var start = 0;
    if (startId) {
      for (var j = 0; j < S.order.length; j++) if (S.order[j].id === startId) { start = j; break; }
    }
    S.idx = start;
    S.cur = S.order[start] || null;
    var sl = S.scroll.children[start];
    if (sl) { try { S.scroll.scrollTop = sl.offsetTop; } catch (e) {} }
    S.scrollAt = nowMs();
    setTimeout(function () { syncCurrent(); }, 60);
  }

  function bindSlides() {
    if (S.io) { try { S.io.disconnect(); } catch (e0) {} }
    var IO = window.IntersectionObserver;
    if (IO) {
      S.io = new IO(function (ents) {
        ents.forEach(function (en) {
          var sl = en.target;
          if (en.isIntersecting && en.intersectionRatio >= 0.55) onEnter(sl);
          else if (!en.isIntersecting || en.intersectionRatio < 0.2) onLeave(sl);
        });
      }, { root: S.scroll, threshold: [0, 0.2, 0.55, 0.9] });
      for (var i = 0; i < S.scroll.children.length; i++) S.io.observe(S.scroll.children[i]);
    }
    /* 클릭 위임 */
    if (!S.scroll.__rksBind) {
      S.scroll.__rksBind = 1;
      S.scroll.addEventListener('click', function (ev) {
        var jump = ev.target.closest ? ev.target.closest('[data-jump]') : null;
        if (jump) { ev.preventDefault(); ev.stopPropagation(); jumpTo(jump.getAttribute('data-jump')); return; }
        var b = ev.target.closest ? ev.target.closest('[data-a]') : null;
        if (!b) return;
        ev.preventDefault();
        var sl = b.closest('.rks-sl');
        var it = sl ? itemById(sl.getAttribute('data-id')) : null;
        if (!it) return;
        var a = b.getAttribute('data-a');
        if (a === 'tap') { tapSlide(sl); return; }
        if (a === 'like') { doLike(it, sl); return; }
        if (a === 'rel') { openRelated(it); return; }
        if (a === 'share') { openShare(it); return; }
        if (a === 'save') { doSave(it); return; }
        if (a === 'report') { openReport(it); return; }
        if (a === 'upload') { openUpload(); return; }
        if (a === 'cat') { jumpSameCat(it); return; }
      });
    }
  }

  function videoOf(sl) { return sl ? sl.querySelector('.rks-v') : null; }

  function ensureSrc(sl) {
    var v = videoOf(sl); if (!v) return null;
    var id = sl.getAttribute('data-id');
    if (v.getAttribute('data-loaded') === '1') return v;
    var it = itemById(id);
    if (!it) return v;
    if (it.yt) {
      v.setAttribute('src', ytSrc(it.yt));
      v.setAttribute('data-loaded', '1');
      return v;
    }
    if (it.blob || BLOBS[it.id]) {
      if (!S.urls[id]) { try { S.urls[id] = URL.createObjectURL(blobOf(it)); } catch (e) { return v; } }
      v.setAttribute('src', S.urls[id]);
    } else if (it.src) {
      v.setAttribute('src', it.src);
    }
    try { v.setAttribute('preload', 'auto'); } catch (e0) {}
    v.setAttribute('data-loaded', '1');
    v.muted = S.muted;
    return v;
  }
  function revokeAll() {
    Object.keys(S.urls).forEach(function (k) { try { URL.revokeObjectURL(S.urls[k]); } catch (e) {} });
    S.urls = {};
  }

  function playSlide(sl) {
    var v = ensureSrc(sl); if (!v) return;
    if (sl.querySelector('.rks-yt')) { sl.classList.remove('paused'); return; }
    try {
      v.muted = S.muted;
      var spd = Number(sl.getAttribute('data-spd')) || 1;
      try { if (spd !== v.playbackRate) v.playbackRate = spd; } catch (eSP) {}
      var p = v.play();
      if (p && p.then) {
        p.then(function () { sl.classList.remove('paused'); })['catch'](function () {
          /* 자동재생이 막히면 ① 무음으로 한 번 더 ② 준비(metadata) 뒤 한 번 더 — 흰 화면·멈춤 방지 */
          var once = function () {
            try {
              v.muted = true;
              var p2 = v.play();
              if (p2 && p2.then) p2.then(function () { sl.classList.remove('paused'); })['catch'](function () { sl.classList.add('paused'); });
            } catch (e2) { sl.classList.add('paused'); }
          };
          if (v.readyState >= 1) setTimeout(once, 140);
          else { try { v.addEventListener('loadedmetadata', function () { setTimeout(once, 80); }, { once: true }); } catch (e3) { setTimeout(once, 400); } }
        });
      }
    } catch (e) { sl.classList.add('paused'); }
  }
  function pauseSlide(sl) {
    var v = videoOf(sl); if (!v) return;
    if (sl.querySelector('.rks-yt')) {
      try { if (v.getAttribute('data-loaded') === '1') { v.setAttribute('src', 'about:blank'); v.setAttribute('data-loaded', '0'); } } catch (eY) {}
      return;
    }
    try { v.pause(); } catch (e) {}
  }

  function onEnter(sl) {
    var id = sl.getAttribute('data-id');
    for (var i = 0; i < S.scroll.children.length; i++) {
      var o = S.scroll.children[i];
      if (o !== sl) pauseSlide(o);
    }
    playSlide(sl);
    S.idx = Array.prototype.indexOf.call(S.scroll.children, sl);
    S.cur = itemById(id);
    try {
      var itc = S.cur, dc = decoOf(itc);
      if (dc) {
        var vd = videoOf(sl);
        if (vd && vd.videoWidth) paintOverlay(sl, vd, dc);
        else if (vd) vd.addEventListener('loadedmetadata', function () { paintOverlay(sl, vd, dc); });
      }
    } catch (ePD) {}
    prefetch(S.idx + 1); prefetch(S.idx - 1);
    startWatch(sl, S.cur);
  }
  function onLeave(sl) { pauseSlide(sl); }

  function prefetch(i) {
    var sl = S.scroll.children[i];
    if (sl) ensureSrc(sl);
  }

  /* 본 시간 재기 — 2.5초 이상 보면 «관심»으로 치고 순서를 다시 잡는다 */
  function startWatch(sl, it) {
    if (!it || S.seenT[it.id]) return;
    var v = videoOf(sl); if (!v) return;
    var t0 = nowMs();
    var chk = setInterval(function () {
      if (!document.body.contains(sl) || !v.isConnected) { clearInterval(chk); return; }
      if ((v.currentTime || 0) >= 2.2 || (!v.paused && nowMs() - t0 > 2600)) {
        clearInterval(chk);
        S.seenT[it.id] = 1;
        markSeen(it.id);
        bumpTags(it.tags || [], 0.5);
        scheduleReorder();
      }
      if (nowMs() - t0 > 12000) clearInterval(chk);
    }, 400);
  }

  function syncCurrent() {
    if (!S.scroll) return;
    var kids = S.scroll.children;
    if (!kids.length) return;
    var mid = S.scroll.scrollTop + S.scroll.clientHeight / 2;
    var best = 0, bd = 1e9;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i].offsetTop + kids[i].offsetHeight / 2;
      var d = Math.abs(c - mid);
      if (d < bd) { bd = d; best = i; }
    }
    var sl = kids[best];
    if (!sl) return;
    var id = sl.getAttribute('data-id');
    if (!S.cur || S.cur.id !== id) onEnter(sl);
    updateProg(sl);
  }

  function updateProg(sl) {
    var v = videoOf(sl); if (!v) return;
    if (sl.querySelector('.rks-yt')) return;
    var bar = sl.querySelector('.rks-prog i'); if (!bar) return;
    var d = v.duration || 0;
    var p = d > 0 ? Math.min(100, (v.currentTime / d) * 100) : 0;
    bar.style.width = p.toFixed(1) + '%';
    if (!v.__rksTime && !v.__rksTP) {
      v.__rksTP = 1;
      v.addEventListener('timeupdate', function () { updateProg(sl); });
      v.addEventListener('ended', function () { try { v.currentTime = 0; v.play(); } catch (e) {} });
    }
  }

  function goSlide(el) {
    if (!el || !S.scroll) return;
    var top = el.offsetTop;
    try { S.scroll.scrollTo({ top: top, behavior: 'smooth' }); } catch (e0) { S.scroll.scrollTop = top; }
    setTimeout(function () {
      if (Math.abs(S.scroll.scrollTop - top) > 6) { try { S.scroll.scrollTop = top; } catch (e1) {} }
    }, 420);
  }

  function step(dir) {
    var kids = S.scroll.children;
    var i = Math.max(0, Math.min(kids.length - 1, S.idx + dir));
    if (kids[i]) goSlide(kids[i]);
  }

  function jumpTo(id) {
    closeSheet();
    var kids = S.scroll.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].getAttribute('data-id') === id) {
        goSlide(kids[i]);
        var it = itemById(id);
        if (it) bumpTags(it.tags || [], 0.9);
        return true;
      }
    }
    return false;
  }
  function jumpSameCat(it) {
    var pool = feedItems().filter(function (x) { return x.id !== it.id && x.cat === it.cat; });
    if (!pool.length) { toast('#' + (it.cat || '기타') + ' 영상이 더 있으면 이어서 보여 드릴게요.'); return; }
    pool.sort(function (a, b) { return scoreOf(b, tagW(), it) - scoreOf(a, tagW(), it); });
    if (!jumpTo(pool[0].id)) toast('잠시 뒤 다시 눌러 주세요.');
  }

  /* 보던 중 «다음 차례»만 다시 줄 세운다 — 지금 보는 화면은 그대로 둔다 */
  function scheduleReorder() {
    if (S.reorderT) { try { clearTimeout(S.reorderT); } catch (e0) {} }
    S.reorderT = setTimeout(reorderUpcoming, 700);
  }
  function reorderUpcoming() {
    S.reorderT = 0;
    if (!S.open || (S.shade && !S.shade.hidden)) return;
    if (nowMs() - S.scrollAt < 500) return;
    var kids = Array.prototype.slice.call(S.scroll.children);
    if (kids.length < 3) return;
    var at = S.idx;
    var curSl = kids[at];
    if (!curSl) return;
    var cur = itemById(curSl.getAttribute('data-id'));
    if (!cur) return;
    var w = tagW();
    var tail = kids.slice(at + 1).map(function (sl, i) {
      var it = itemById(sl.getAttribute('data-id')) || { tags: [] };
      return { sl: sl, s: scoreOf(it, w, cur), i: i };
    });
    if (tail.length < 2) return;
    var before = tail.map(function (x) { return x.sl.getAttribute('data-id'); }).join(',');
    tail.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    var after = tail.map(function (x) { return x.sl.getAttribute('data-id'); }).join(',');
    if (before === after) return;
    var scrollTop = S.scroll.scrollTop;
    tail.forEach(function (x) { S.scroll.appendChild(x.sl); });
    S.scroll.scrollTop = scrollTop;
    /* 실제 화면 순서대로 목록을 다시 맞춘다(추천·점프·상태가 DOM 과 어긋나지 않게) */
    try {
      S.order = Array.prototype.map.call(S.scroll.children, function (sl) {
        return itemById(sl.getAttribute('data-id'));
      }).filter(function (x) { return !!x; });
    } catch (eSo) {}
  }

  function tapCur() {
    var sl = S.scroll.children[S.idx];
    if (sl) tapSlide(sl);
  }
  function tapSlide(sl) {
    var v = videoOf(sl); if (!v) return;
    if (sl.querySelector('.rks-yt')) { hideHint(); return; }
    if (v.paused) { playSlide(sl); sl.classList.remove('paused'); }
    else { try { v.pause(); } catch (e) {} sl.classList.add('paused'); }
    hideHint();
  }

  function setSound(on) {
    S.muted = !on;
    lsSet(K_MUTE, S.muted);
    var bt = $('rks-snd');
    if (bt) {
      bt.innerHTML = svg(S.muted ? 'i-mute' : 'i-sound', 16);
      bt.setAttribute('aria-pressed', S.muted ? 'false' : 'true');
      bt.setAttribute('aria-label', S.muted ? '소리 켜기' : '소리 끄기');
      bt.classList.toggle('on', !S.muted);
    }
    for (var i = 0; i < S.scroll.children.length; i++) {
      var v = videoOf(S.scroll.children[i]);
      if (v) { try { v.muted = S.muted; } catch (e) {} }
    }
  }

  function hideHint() {
    var h = $('rks-hint');
    if (h) h.classList.remove('on');
    if (!lsGet(K_HINT, 0)) lsSet(K_HINT, 1);
  }

  /* ── 6. 좋아요 · 공유 · 저장 ─────────────────────────────────────────── */
  function doLike(it, sl) {
    var r = toggleLike(it);
    if (sl) {
      var bt = sl.querySelector('[data-a="like"]');
      if (bt) {
        bt.classList.toggle('liked', r.mine);
        bt.setAttribute('aria-pressed', r.mine ? 'true' : 'false');
        var lb = bt.querySelector('.lb');
        if (lb) lb.textContent = r.n || '좋아요';
      }
    }
    if (r.mine) { toast('좋아요 — 비슷한 영상을 다음 차례로 올려 드릴게요.'); scheduleReorder(); }
  }

  function shareUrl(it) {
    try {
      var base = location.href.split('#')[0];
      return base + '#shorts=' + encodeURIComponent(it.id);
    } catch (e) { return ''; }
  }
  /* ── 메신저(텔레그램형)로 숏폼 카드 보내기 ──────────────────────────────
     v736 — 같은 시기에 만드는 `레키 메신저`와 연결한다.
     ① window.rkMessenger.shareShort(item) 이 있으면 그것을 부른다.
     ② 없으면 `rk:share-short-to-messenger` 이벤트를 쏘고, 동시에
        localStorage(rk-messenger-inbox-v1)에 카드를 넣어 두어 다음에 열 때 집어 간다. */
  function shortCard(it) {
    return {
      kind: 'shorts', id: it.id, t: it.t || '', d: it.d || '', cat: it.cat || '',
      tags: (it.tags || []).slice(0, 4), by: it.by || '렉카연대', at: it.at || '',
      thumb: it.pos || '', src: it.src || '', url: shareUrl(it),
      from: '숏폼', ts: nowMs()
    };
  }
  function sendToMessenger(it) {
    var card = shortCard(it);
    var done = false;
    /* 레키 메신저는 숏폼(z 2800)보다 아래(z 2760)에 뜬다 — 보내기 전에 숏폼을 닫아 메신저가 보이게 */
    try { closeSheet(); } catch (eC0) {}
    try { if (S.open) close(); } catch (eC1) {}
    try {
      if (window.rkMessenger && typeof window.rkMessenger.shareShort === 'function') {
        var r = window.rkMessenger.shareShort(card);
        if (r === false) done = false; else done = true;
      }
    } catch (e0) { done = false; }
    try {
      document.dispatchEvent(new CustomEvent('rk:share-short-to-messenger', { detail: card }));
      if (!done) done = true;
    } catch (e1) {}
    /* 메신저가 아직 안 떠 있어도 잃어버리지 않게 «받은편지함»에 늘 남긴다 */
    try {
      var q = lsGet('rk-messenger-inbox-v1', []);
      if (!Array.isArray(q)) q = [];
      q.unshift(card);
      if (q.length > 50) q.length = 50;
      lsSet('rk-messenger-inbox-v1', q);
      done = true;
    } catch (e2) {}
    toast(done
      ? '메신저로 보냈습니다 — 대화방에서 숏폼 카드로 열립니다.'
      : '메신저를 찾지 못했습니다 — 링크를 복사해 보내 주세요.');
    return done;
  }

  function openShare(it) {
    var host = openSheet('<div class="rks-sh-h"><b>공유하기</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note">' + esc(it.t || '') + (it.cat ? ' · #' + esc(it.cat) : '') + '</div>'
      + '<div class="rks-list">'
        + '<div class="rks-li"><span class="ph">' + svg('i-chat', 20) + '</span>'
          + '<div class="tx"><b>메신저로 보내기</b><span>레키 메신저 공지 채널·대화방에 숏폼 카드로</span></div>'
          + '<div class="btns"><button type="button" class="rks-mini on" id="rks-sh-msg">보내기</button></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-send', 20) + '</span>'
          + '<div class="tx"><b>카톡·문자로 공유</b><span>폰 공유 창(영상 파일 또는 링크)</span></div>'
          + '<div class="btns"><button type="button" class="rks-mini" id="rks-sh-native">공유</button></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-link', 20) + '</span>'
          + '<div class="tx"><b>링크 복사</b><span>숏폼 주소를 복사해 어디든 붙여 넣기</span></div>'
          + '<div class="btns"><button type="button" class="rks-mini" id="rks-sh-copy">복사</button></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-download', 20) + '</span>'
          + '<div class="tx"><b>영상 저장</b><span>폰 다운로드 폴더에 파일로</span></div>'
          + '<div class="btns"><button type="button" class="rks-mini" id="rks-sh-save">저장</button></div></div>'
      + '</div>');
    var m = host.querySelector('#rks-sh-msg');
    if (m) m.addEventListener('click', function (ev) { ev.preventDefault(); sendToMessenger(it); closeSheet(); });
    var n = host.querySelector('#rks-sh-native');
    if (n) n.addEventListener('click', function (ev) { ev.preventDefault(); closeSheet(); doShare(it); });
    var c = host.querySelector('#rks-sh-copy');
    if (c) c.addEventListener('click', function (ev) { ev.preventDefault(); closeSheet(); copyText(shareUrl(it), '숏폼 링크를 복사했습니다.'); });
    var s = host.querySelector('#rks-sh-save');
    if (s) s.addEventListener('click', function (ev) { ev.preventDefault(); closeSheet(); doSave(it); });
  }

  function doShare(it) {
    var url = shareUrl(it);
    var title = it.t || '레키 숏폼';
    var text = '렉카연대 숏폼 — ' + title + (it.cat ? ' (#' + it.cat + ')' : '');
    var done = false;
    try {
      if (blobOf(it) && navigator.canShare && navigator.share) {
        try {
          var f = new File([blobOf(it)], 'rekka-shorts-' + String(it.id).slice(-6) + '.mp4', { type: (blobOf(it) || {}).type || 'video/mp4' });
          if (navigator.canShare({ files: [f] })) {
            navigator.share({ files: [f], title: title, text: text }).then(function () { toast('공유 창을 열었습니다.'); }, function () {});
            done = true;
          }
        } catch (e0) {}
      }
      if (!done && navigator.share) {
        navigator.share({ title: title, text: text, url: url }).then(function () {}, function () {});
        done = true;
      }
    } catch (e1) {}
    if (done) return;
    copyText(url, '숏폼 링크를 복사했습니다 — 카톡·문자에 붙여 넣으세요.');
  }
  function copyText(t, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { toast(okMsg); }, function () { fallbackCopy(t, okMsg); });
        return;
      }
    } catch (e) {}
    fallbackCopy(t, okMsg);
  }
  function fallbackCopy(t, okMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast(okMsg);
    } catch (e) { toast('복사하지 못했습니다 — 길게 눌러 직접 복사해 주세요.'); }
  }
  function doSave(it) {
    var name = 'rekka-shorts-' + String(it.t || 'video').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24) + '.mp4';
    try {
      if (blobOf(it)) {
        var u = S.urls[it.id] || URL.createObjectURL(blobOf(it));
        var a = document.createElement('a');
        a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        toast('영상 저장 — 폰 다운로드 폴더에 들어갑니다.');
        return;
      }
      if (it.src) {
        var a2 = document.createElement('a');
        a2.href = it.src; a2.download = name; a2.target = '_blank'; a2.rel = 'noopener';
        document.body.appendChild(a2); a2.click(); document.body.removeChild(a2);
        toast('영상 저장 — 새 창에서 [저장]을 눌러 주세요.');
        return;
      }
    } catch (e) {}
    toast('이 영상은 저장할 파일이 없습니다.');
  }

  /* ── 7. 시트(올리기·신고·관련·관리·사용법) ───────────────────────────── */
  function openSheet(html) {
    build();
    S.sheetEl.innerHTML = html;
    S.shade.hidden = false;
    var x = S.sheetEl.querySelector('[data-close]');
    if (x) x.addEventListener('click', function (ev) { ev.preventDefault(); closeSheet(); });
    return S.sheetEl;
  }
  function closeSheet() {
    if (!S.shade) return;
    S.shade.hidden = true;
    S.sheetEl.innerHTML = '';
    S.pend = null;
  }

  function openGuide() {
    var host = openSheet(
      '<div class="rks-sh-h"><b>레키 숏폼 사용법</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note">위아래로 쓸어 넘기면 한 편씩 넘어갑니다. 유튜브 쇼츠·틱톡과 같은 방식입니다.</div>'
      + '<div class="rks-list">'
        + '<div class="rks-li"><span class="ph">' + svg('i-swipe', 22) + '</span><div class="tx"><b>위아래로 넘기기</b><span>다음 영상 · 이전 영상(스크롤 막대 없이 한 편씩)</span></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-pause', 22) + '</span><div class="tx"><b>화면을 톡</b><span>멈춤 · 다시 재생 · 오른쪽 위에서 소리 켜고 끄기</span></div></div>'
        + '<div class="rks-li"><span class="ph">' + heart(22) + '</span><div class="tx"><b>좋아요를 누르면</b><span>같은 분류·태그 영상이 다음 차례로 올라옵니다</span></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-sparkle', 22) + '</span><div class="tx"><b>이어 볼 관련 영상</b><span>아래 칩을 톡 누르면 그 영상으로 바로 점프</span></div></div>'
        + '<div class="rks-li"><span class="ph">' + svg('i-plus', 22) + '</span><div class="tx"><b>올리기(+)</b><span>카메라로 찍거나 갤러리에서 골라 60초까지 · 관리자(4984)는 바로 게시</span></div></div>'
      + '</div>'
      + '<div class="rks-row"><button type="button" class="rks-act pri" data-go="upload">' + svg('i-plus', 16) + '영상 올리기</button></div>'
    );
    var g = host.querySelector('[data-go="upload"]');
    if (g) g.addEventListener('click', function (ev) { ev.preventDefault(); openUpload(); });
  }

  function openRelated(it) {
    var rel = relatedTo(it, 5);
    var h = '<div class="rks-sh-h"><b>이어 볼 관련 영상</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note">지금 보신 #' + esc(it.cat || '기타') + ' · ' + esc((it.tags || []).slice(0, 3).map(function (t) { return '#' + t; }).join(' ')) + ' 과 겹치는 영상입니다.</div>'
      + '<div class="rks-list">';
    if (!rel.length) h += '<div class="rks-empty">아직 겹치는 영상이 없습니다. 영상을 더 올리면 여기에 이어 붙습니다.</div>';
    for (var i = 0; i < rel.length; i++) {
      var r = rel[i];
      h += '<div class="rks-li">'
        + (r.pos ? '<img src="' + esc(r.pos) + '" alt="">' : '<span class="ph"></span>')
        + '<div class="tx"><b>' + esc(r.t) + '</b><span>#' + esc(r.cat || '기타') + ' · ' + esc((r.tags || []).slice(0, 2).join(' · ')) + '</span></div>'
        + '<div class="btns"><button type="button" class="rks-mini on" data-jump="' + esc(r.id) + '">바로 보기</button></div>'
        + '</div>';
    }
    h += '</div>';
    var host = openSheet(h);
    host.querySelectorAll('[data-jump]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); jumpTo(b.getAttribute('data-jump')); });
    });
  }

  function openReport(it) {
    var why = ['광고·도배', '불법·유해', '관련 없는 내용', '기타'];
    var h = '<div class="rks-sh-h"><b>이 영상 신고</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note">신고한 영상은 관리자(4984) 확인 목록에 쌓입니다. 같은 사람이 여러 번 올리면 관리자가 바로 숨길 수 있습니다.</div>'
      + '<div class="rks-cats" id="rks-why">';
    for (var i = 0; i < why.length; i++) {
      h += '<button type="button" class="rks-catb" data-why="' + esc(why[i]) + '">' + esc(why[i]) + '</button>';
    }
    h += '</div>'
      + '<label class="rks-lab" for="rks-rep-memo">자세한 내용(생략 가능)</label>'
      + '<input class="rks-in" id="rks-rep-memo" type="text" maxlength="120" placeholder="예: 같은 광고 영상을 계속 올립니다">'
      + '<div class="rks-row"><button type="button" class="rks-act danger" id="rks-rep-go">' + svg('i-flag', 16) + '신고 접수</button></div>';
    var host = openSheet(h);
    var picked = '';
    host.querySelectorAll('[data-why]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        picked = b.getAttribute('data-why');
        host.querySelectorAll('[data-why]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    var go = host.querySelector('#rks-rep-go');
    if (go) go.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (!picked) { toast('신고 사유를 하나 골라 주세요.'); return; }
      var memo = (host.querySelector('#rks-rep-memo') || {}).value || '';
      var a = lsGet(K_REP, []);
      if (!Array.isArray(a)) a = [];
      a.unshift({ id: it.id, t: it.t || '', why: picked, memo: String(memo).trim(), at: stamp() });
      if (a.length > 300) a.length = 300;
      lsSet(K_REP, a);
      closeSheet();
      toast('신고 접수 — 관리자 확인 목록에 올렸습니다.');
    });
  }

  /* ── 8. 영상 올리기 ──────────────────────────────────────────────────── */
  /* ── 8-1. 꾸미기 합성(Canvas + MediaRecorder) — 안 되는 폰은 «메타데이터»로 남긴다 ── */
  function composeVideo(file, D, onProg, cb) {
    var called = false;
    function fin(blob) { if (called) return; called = true; try { (window.__rkWhyLog = window.__rkWhyLog || []).push(blob ? ('ok:' + blob.size + ':' + blob.type) : 'null'); window.__rkComposeWhy = blob ? ('ok:' + blob.size + ':' + blob.type) : (window.__rkComposeWhy || 'null'); } catch (e) {} cb(blob || null); }
    try {
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { window.__rkComposeWhy='no-recorder'; fin(null); return; }
    } catch (e0) { fin(null); return; }
    var mime = '';

    var v = document.createElement('video');
    v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = false; v.preload = 'auto';
    var srcUrl = '';
    try { srcUrl = URL.createObjectURL(file); v.src = srcUrl; } catch (e2) { fin(null); return; }
    var safety = setTimeout(function () { fin(null); }, 120000);
    function end(blob) { try { clearTimeout(safety); } catch (e) {} try { URL.revokeObjectURL(srcUrl); } catch (e) {} fin(blob); }

    v.onerror = function () {
      try { (window.__rkWhyLog = window.__rkWhyLog || []).push('v-error:' + ((v.error && v.error.code) || '?')); } catch (e) {}
      end(null);
    };
    v.onloadedmetadata = function () {
      var vw = v.videoWidth || 720, vh = v.videoHeight || 1280;
      var W = 720;
      var H = (vh >= vw) ? Math.min(1280, Math.round(W * vh / vw)) : 1280;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      if (!ctx) { end(null); return; }
      var flt = (FILTERS[D.flt] || {}).css || '';
      var stream;
      try { stream = cv.captureStream(30); } catch (e3) { window.__rkComposeWhy='no-capture'; end(null); return; }
      var ac = null, bgmNode = null, bgmBuf = null, audioDest = null, bgmGain = null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          ac = new AC();
          audioDest = ac.createMediaStreamDestination();
          var added = false;
          try {
            var ms = ac.createMediaElementSource(v);
            ms.connect(audioDest);
            added = true;
          } catch (eMS) {}
          if (added) {
            audioDest.stream.getAudioTracks().forEach(function (t) { try { stream.addTrack(t); } catch (eT) {} });
          }
          try { if (ac.resume) ac.resume(); } catch (eR) {}
        }
      } catch (eA) { ac = null; }
      if (ac && D.bgm && BGMS[D.bgm] && BGMS[D.bgm].src) {
        try {
          fetch(BGMS[D.bgm].src).then(function (r) { return r.arrayBuffer(); })
            .then(function (buf) { return ac.decodeAudioData(buf); })
            .then(function (audio) {
              bgmBuf = audio;
              if (!v.paused) startBgm();
            })['catch'](function () {});
        } catch (eB) {}
      }
      function startBgm() {
        if (!ac || !bgmBuf || bgmNode || !audioDest) return;
        try {
          bgmNode = ac.createBufferSource();
          bgmNode.buffer = bgmBuf; bgmNode.loop = true;
          bgmGain = ac.createGain(); bgmGain.gain.value = 0.45;
          bgmNode.connect(bgmGain); bgmGain.connect(audioDest);
          bgmNode.start();
        } catch (eS) {}
      }

      /* 자막은 «글자 단위»로 줄바꿈해 한국어도 자연스럽게 */
      function wrapText(txt, maxW, font) {
        ctx.font = font;
        var lines = [], cur = '';
        for (var i = 0; i < txt.length; i++) {
          var ch = txt.charAt(i);
          if (ch === '\n') { lines.push(cur); cur = ''; continue; }
          var test = cur + ch;
          if (ctx.measureText(test).width > maxW && cur.length) { lines.push(cur); cur = ch; }
          else cur = test;
        }
        if (cur) lines.push(cur);
        return lines.slice(0, 3);
      }

      var stickerImg = (STICKERS[D.stk] && STICKERS[D.stk].img) ? new Image() : null;
      if (stickerImg) { try { stickerImg.src = STICKERS[D.stk].img; } catch (eI) {} }

      function drawFrame() {
        if (!v.videoWidth) return;
        var scF = Math.max(W / vw, H / vh);
        ctx.save(); ctx.filter = 'blur(26px) brightness(.5)';
        ctx.drawImage(v, (W - vw * scF) / 2, (H - vh * scF) / 2, vw * scF, vh * scF);
        ctx.restore();
        var sc = Math.min(W / vw, H / vh);
        var w = vw * sc, h = vh * sc, x0 = (W - w) / 2, y0 = (H - h) / 2;
        ctx.save(); if (flt) ctx.filter = flt; ctx.drawImage(v, x0, y0, w, h); ctx.restore();
        var mos = MOS_POS[D.mos];
        if (mos) {
          var mw = w * mos.w / 100, mh = h * mos.h / 100;
          var mx = x0 + w * mos.x / 100 - mw / 2, my = y0 + h * mos.y / 100 - mh / 2;
          ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
          ctx.filter = 'blur(16px)'; ctx.drawImage(v, x0, y0, w, h); ctx.restore();
        }
        if (D.tx) {
          var fs = Math.max(16, Math.round(w * 0.048));
          var font = '900 ' + fs + 'px Pretendard, "Noto Sans KR", sans-serif';
          var lines = wrapText(String(D.tx), w * 0.84, font);
          var p = TX_POS[D.txPos] || TX_POS.bottom;
          var cx = x0 + w * p.x / 100, cy = y0 + h * p.y / 100;
          ctx.save();
          ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          var pad = Math.round(fs * 0.34);
          var lh = Math.round(fs * 1.28);
          var boxW = 0;
          lines.forEach(function (ln) { boxW = Math.max(boxW, ctx.measureText(ln).width); });
          var boxH = lh * lines.length + pad;
          ctx.fillStyle = 'rgba(3,10,20,.42)';
          var bx = cx - boxW / 2 - pad, by = cy - boxH / 2;
          try { ctx.beginPath(); ctx.roundRect(bx, by, boxW + pad * 2, boxH, pad); ctx.fill(); }
          catch (eRR) { ctx.fillRect(bx, by, boxW + pad * 2, boxH); }
          ctx.fillStyle = D.txColor || '#ffffff';
          ctx.strokeStyle = 'rgba(0,0,0,.5)';
          ctx.lineWidth = Math.max(2, Math.round(fs * 0.14));
          lines.forEach(function (ln, i2) {
            var yy = cy - (lines.length - 1) * lh / 2 + i2 * lh;
            ctx.strokeText(ln, cx, yy);
            ctx.fillText(ln, cx, yy);
          });
          ctx.restore();
        }
        var st = STICKERS[D.stk];
        if (st) {
          var q = STK_POS[D.stkPos] || STK_POS.br;
          var sx = x0 + w * q.x / 100, sy = y0 + h * q.y / 100;
          if (st.img && stickerImg && stickerImg.complete && stickerImg.naturalWidth) {
            var sw = Math.round(w * 0.19);
            var sh = Math.round(sw * (stickerImg.naturalHeight / stickerImg.naturalWidth));
            ctx.save(); ctx.drawImage(stickerImg, sx - sw / 2, sy, sw, sh); ctx.restore();
          } else if (st.text) {
            var fs2 = Math.max(13, Math.round(w * 0.028));
            ctx.save();
            ctx.font = '900 ' + fs2 + 'px Pretendard, "Noto Sans KR", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            var tw = ctx.measureText(st.text).width + fs2;
            ctx.fillStyle = 'rgba(2,132,199,.9)';
            try { ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy, tw, fs2 * 1.9, fs2 * 0.5); ctx.fill(); }
            catch (eRR2) { ctx.fillRect(sx - tw / 2, sy, tw, fs2 * 1.9); }
            ctx.fillStyle = '#fff';
            ctx.fillText(st.text, sx, sy + fs2 * 0.95);
            ctx.restore();
          }
        }
        if (!v.ended && !v.paused) requestAnimationFrame(drawFrame);
      }

      var chunks = [];
      /* 녹음 형식 — 오디오 트랙이 붙었는지에 맞춰 고른다(opus 를 붙여 놓고 오디오가 없으면 0바이트가 된다) */
      try {
        var hasAudio = stream.getAudioTracks().length > 0;
        var cands = hasAudio
          ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
          : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
        for (var ci = 0; ci < cands.length; ci++) {
          if (window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(cands[ci])) { mime = cands[ci]; break; }
        }
        if (!mime) mime = 'video/webm';
      } catch (eM2) { mime = 'video/webm'; }
      var rec;
      try {
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2200000, audioBitsPerSecond: 96000 });
      } catch (e4) { window.__rkComposeWhy='recorder-init:' + (e4 && e4.message); end(null); return; }
      rec.onerror = function (ev) { try { window.__rkWhyLog.push('rec-error:' + ((ev && ev.error && ev.error.name) || '')); } catch (e) {} };
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        try { if (bgmNode) bgmNode.stop(); } catch (eS2) {}
        var blob = new Blob(chunks, { type: mime });
        if (!(blob.size > 2000)) window.__rkComposeWhy = 'tiny:' + blob.size;
        end(blob.size > 2000 ? blob : null);
      };
      try { v.playbackRate = Number(D.spd) || 1; } catch (e5) {}
      v.onended = function () { setTimeout(function () { try { rec.stop(); } catch (e) {} }, 300); };
      var t0 = 0;
      try { rec.start(600); } catch (e6) { window.__rkComposeWhy='rec-start:' + (e6 && e6.message); end(null); return; }
      t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      var timer = setInterval(function () {
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        var out = (now - t0) / 1000;
        try { onProg(Math.min(0.97, out / 60)); } catch (e7) {}
        if (out > 60) { clearInterval(timer); try { rec.stop(); } catch (e8) {} }
      }, 300);
      v.play().then(function () { startBgm(); drawFrame(); })['catch'](function (eP) {
        window.__rkComposeWhy = 'play:' + (eP && eP.message); try { window.__rkWhyLog.push('play:' + (eP && eP.message)); } catch (eL) {}
        try { clearInterval(timer); } catch (e9) {}
        try { rec.stop(); } catch (e10) {}
      });
    };
  }

  /* ── 8. 영상 올리기 + 꾸미기(자막·스티커·색감·배속·BGM·모자이크) ──────── */
  function openUpload() {
    var adm = isAdm();
    var D = { tx: '', txColor: '#ffffff', txPos: 'bottom', stk: 'none', stkPos: 'tr', flt: 'none', spd: 1, bgm: 'none', mos: 'off' };
    function chips(group, items, cur, cls) {
      var h = '';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        h += '<button type="button" class="' + (cls || 'rks-catb') + (it.v === cur ? ' on' : '') + '" data-g="' + group + '" data-v="' + esc(it.v) + '">' + esc(it.lb) + '</button>';
      }
      return h;
    }
    var fltList = Object.keys(FILTERS).map(function (k) { return { v: k, lb: FILTERS[k].lb }; });
    var stkList = ['none', 'rekki', 'logo', 'mark'].map(function (k) { return { v: k, lb: STICKERS[k].lb }; });
    var bgmList = Object.keys(BGMS).map(function (k) { return { v: k, lb: BGMS[k].lb }; });

    var h = '<div class="rks-sh-h"><b>영상 올리기 · 꾸미기</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note' + (adm ? '' : ' warn') + '">'
        + (adm
          ? '관리자(4984) — 올리면 바로 피드에 게시됩니다. 60초 · 25MB까지.'
          : '지금은 <b>승인 대기</b>로 접수됩니다. 관리자(4984)가 확인하면 모두에게 보입니다. 60초 · 25MB까지.')
      + '</div>'
      + '<div class="rks-pick">'
        + '<button type="button" id="rks-cam">' + svg('i-camera-plus', 24) + '카메라로 찍기<i>지금 바로 촬영</i></button>'
        + '<button type="button" id="rks-gal">' + svg('i-film', 24) + '갤러리에서 고르기<i>폰에 있는 영상</i></button>'
      + '</div>'
      + '<label class="rks-lab" for="rks-url">유튜브·링크로 올리기(선택)</label>'
      + '<input class="rks-in" id="rks-url" type="url" inputmode="url" placeholder="https://youtu.be/... 또는 https://....mp4">'
      + '<div id="rks-pre"></div>'
      + '<div class="rks-stage" id="rks-stage" hidden>'
        + '<video id="rks-stage-v" playsinline webkit-playsinline muted loop preload="metadata"></video>'
        + '<div class="rks-deco" id="rks-stage-deco" aria-hidden="true"></div>'
        + '<button type="button" class="rks-stage-play" id="rks-stage-play" aria-label="미리보기 재생">' + svg('i-play', 22) + '</button>'
        + '<span class="rks-stage-tip" id="rks-stage-tip">미리 보기 — 톡 누르면 재생</span>'
      + '</div>'
      + '<div id="rks-decoctl" hidden>'
        + '<label class="rks-lab" for="rks-dtx">자막(영상 위에 크게)</label>'
        + '<input class="rks-in" id="rks-dtx" type="text" maxlength="40" placeholder="예: 새벽 5톤 구난, 30분 도착">'
        + '<div class="rks-cats" id="rks-dtx-col">' + chips('txColor', TX_COLORS.map(function (c) { return { v: c, lb: c === '#ffffff' ? '흰색' : (c === '#0b1220' ? '검정' : (c === '#fde047' ? '노랑' : (c === '#7dd3fc' ? '하늘' : '분홍'))) }; }), D.txColor) + '</div>'
        + '<div class="rks-cats" id="rks-dtx-pos">' + chips('txPos', [{ v: 'top', lb: '위' }, { v: 'mid', lb: '가운데' }, { v: 'bottom', lb: '아래' }], D.txPos) + '</div>'
        + '<div class="rks-lab">레키 스티커 · 렉카연대 로고 · 워터마크</div>'
        + '<div class="rks-cats" id="rks-stk">' + chips('stk', stkList, D.stk) + '</div>'
        + '<div class="rks-cats" id="rks-stk-pos">' + chips('stkPos', [{ v: 'tl', lb: '좌상' }, { v: 'tr', lb: '우상' }, { v: 'bl', lb: '좌하' }, { v: 'br', lb: '우하' }], D.stkPos) + '</div>'
        + '<div class="rks-lab">색감</div>'
        + '<div class="rks-cats" id="rks-flt">' + chips('flt', fltList, D.flt) + '</div>'
        + '<div class="rks-lab">배속</div>'
        + '<div class="rks-cats" id="rks-spd">' + chips('spd', [{ v: 0.5, lb: '0.5x' }, { v: 1, lb: '1.0x' }, { v: 1.5, lb: '1.5x' }, { v: 2, lb: '2.0x' }], D.spd) + '</div>'
        + '<div class="rks-lab">배경음악(앱 기본 BGM)</div>'
        + '<div class="rks-cats" id="rks-bgm">' + chips('bgm', bgmList, D.bgm) + '</div>'
        + '<div class="rks-lab">모자이크 — 번호판·얼굴 가리기</div>'
        + '<div class="rks-cats" id="rks-mos">' + chips('mos', [{ v: 'off', lb: '끄기' }, { v: 'plate', lb: '번호판' }, { v: 'face', lb: '얼굴' }], D.mos) + '</div>'
        + '<div class="rks-note" id="rks-deco-note" style="margin-top:8px">꾸미면 올릴 때 영상에 그대로 새겨집니다(합성). 합성이 안 되는 브라우저에서는 꾸민 모습 그대로 피드에서 보입니다.</div>'
      + '</div>'
      + '<label class="rks-lab" for="rks-title">제목</label>'
      + '<input class="rks-in" id="rks-title" type="text" maxlength="60" placeholder="예: 새벽 5톤 구난 현장">'
      + '<div class="rks-lab">분류 — 관련 영상 추천에 쓰입니다</div>'
      + '<div class="rks-cats" id="rks-cats">';
    for (var i = 0; i < CATS.length; i++) {
      h += '<button type="button" class="rks-catb' + (i === 0 ? ' on' : '') + '" data-cat="' + esc(CATS[i]) + '">#' + esc(CATS[i]) + '</button>';
    }
    h += '</div>'
      + '<label class="rks-lab" for="rks-tags">태그(쉼표로 구분)</label>'
      + '<input class="rks-in" id="rks-tags" type="text" maxlength="90" placeholder="예: 크레인, 고속도로, 야간">'
      + '<div class="rks-row"><button type="button" class="rks-act pri" id="rks-up-go" disabled>' + svg('i-plus', 16) + '올리기</button></div>'
      + '<input type="file" id="rks-file-cam" accept="video/*" capture="environment" hidden>'
      + '<input type="file" id="rks-file-gal" accept="video/*" hidden>'
      + '<audio id="rks-bgm-a" loop preload="none" hidden></audio>';

    var host = openSheet(h);
    var state = { file: null, dur: 0, poster: '', url: '', yt: '', cat: CATS[0], w: 0, h: 0, busy: 0 };
    S.pend = state;
    var stage = host.querySelector('#rks-stage');
    var stageV = host.querySelector('#rks-stage-v');
    var stageDeco = host.querySelector('#rks-stage-deco');
    var ctl = host.querySelector('#rks-decoctl');
    var bgmA = host.querySelector('#rks-bgm-a');
    var stageUrl = '';

    function refreshGo() {
      var b = host.querySelector('#rks-up-go');
      if (!b || state.busy) return;
      b.disabled = !(state.file || state.url);
    }
    function stagePaint() {
      if (!stageV) return;
      try { stageV.playbackRate = Number(D.spd) || 1; } catch (e0) {}
      stageV.style.filter = (FILTERS[D.flt] || {}).css || '';
      var inner = decoInner(D);
      stageDeco.innerHTML = inner;
      paintOverlay(stage, stageV, D);
    }
    function openStage(kind) {
      stage.hidden = false;
      ctl.hidden = false;
      stage.className = 'rks-stage' + (kind === 'yt' ? ' yt' : '');
      stagePaint();
    }
    function bgmPlay(on) {
      try {
        if (on && D.bgm !== 'none' && BGMS[D.bgm] && BGMS[D.bgm].src) {
          if (bgmA.getAttribute('src') !== BGMS[D.bgm].src) bgmA.setAttribute('src', BGMS[D.bgm].src);
          bgmA.volume = 0.55;
          bgmA.play()['catch'](function () {});
        } else { bgmA.pause(); }
      } catch (e) {}
    }

    /* 파일 고르기 */
    function takeFile(f) {
      if (!f) return;
      if (!/^video\//i.test(f.type || '')) { toast('영상 파일만 올릴 수 있습니다.'); return; }
      if (f.size > 25 * 1024 * 1024) { toast('25MB가 넘습니다 — 60초 이내로 짧게 찍어 주세요.'); return; }
      state.file = f; state.url = ''; state.yt = '';
      var box = host.querySelector('#rks-pre');
      box.innerHTML = '<div class="rks-pre"><div class="tx"><b>' + esc(f.name || '찍은 영상') + '</b><span id="rks-pre-meta">확인 중…</span></div></div>';
      try { if (stageUrl) URL.revokeObjectURL(stageUrl); } catch (e0) {}
      stageUrl = URL.createObjectURL(f);
      stageV.src = stageUrl;
      stageV.muted = true;
      stageV.loop = true;
      openStage('file');
      stageV.onloadedmetadata = function () {
        state.dur = stageV.duration || 0;
        state.w = stageV.videoWidth || 0; state.h = stageV.videoHeight || 0;
        var mt = box.querySelector('#rks-pre-meta');
        if (mt) mt.textContent = (state.dur ? state.dur.toFixed(1) + '초' : '길이 확인 불가')
          + ' · ' + (state.w && state.h ? state.w + 'x' + state.h : '') + ' · ' + (f.size / (1024 * 1024)).toFixed(1) + 'MB';
        if (state.dur > 61) toast('60초가 넘습니다 — 앞 60초만 꾸며서 올립니다.');
        try { stageV.currentTime = Math.min(0.6, (state.dur || 1) / 3); } catch (e1) {}
        stagePaint();
        setTimeout(function () { grabPoster(stageV, function (d) { state.poster = d; }); }, 500);
      };
      stageV.onloadeddata = function () { stagePaint(); };
      var t = host.querySelector('#rks-title');
      if (t && !t.value) t.value = String(f.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 60);
      refreshGo();
    }
    function grabPoster(v, cb) {
      try {
        var c = document.createElement('canvas');
        var w = 160, h = Math.round(160 * ((v.videoHeight || 9) / (v.videoWidth || 16)));
        c.width = w; c.height = h || 90;
        var g = c.getContext('2d');
        g.drawImage(v, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.62));
      } catch (e) { cb(''); }
    }

    host.querySelector('#rks-cam').addEventListener('click', function (ev) { ev.preventDefault(); host.querySelector('#rks-file-cam').click(); });
    host.querySelector('#rks-gal').addEventListener('click', function (ev) { ev.preventDefault(); host.querySelector('#rks-file-gal').click(); });
    host.querySelector('#rks-file-cam').addEventListener('change', function () { takeFile(this.files && this.files[0]); });
    host.querySelector('#rks-file-gal').addEventListener('change', function () { takeFile(this.files && this.files[0]); });
    host.querySelector('#rks-stage-play').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (stageV.paused) {
        stageV.play()['catch'](function () {}); bgmPlay(true); this.style.display = 'none';
        var tp = document.getElementById('rks-stage-tip'); if (tp) tp.style.display = 'none';
      }
      else { stageV.pause(); bgmPlay(false); this.style.display = ''; }
    });
    host.querySelector('#rks-dtx').addEventListener('input', function () {
      D.tx = String(this.value || '').slice(0, 40);
      stagePaint();
    });
    /* 꾸미기 칩 — 한 곳에서 처리 */
    ctl.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-g]') : null;
      if (!b) return;
      ev.preventDefault();
      var g = b.getAttribute('data-g'), v = b.getAttribute('data-v');
      if (g === 'spd') v = Number(v);
      D[g] = v;
      var row = b.parentNode;
      if (row) row.querySelectorAll('[data-g]').forEach(function (x) { x.classList.toggle('on', x === b); });
      stagePaint();
      if (g === 'bgm') { bgmPlay(D.bgm !== 'none' && !stageV.paused); }
    });

    host.querySelector('#rks-url').addEventListener('input', function () {
      var v = String(this.value || '').trim();
      state.url = ''; state.yt = '';
      if (!/^https?:\/\//i.test(v)) { refreshGo(); return; }
      var yid = ytId(v);
      if (yid) {
        state.yt = yid; state.url = v;
        state.poster = 'https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg';
        stage.hidden = true; ctl.hidden = true;
        host.querySelector('#rks-pre').innerHTML = '<div class="rks-pre"><img src="' + esc(state.poster) + '" alt="">'
          + '<div class="tx"><b>유튜브 영상</b><span>유튜브 화면 그대로 피드에 올라갑니다 · ' + esc(yid) + '</span></div></div>';
        host.querySelector('#rks-file-cam').value = ''; host.querySelector('#rks-file-gal').value = '';
      } else {
        state.url = v; state.file = null;
        host.querySelector('#rks-pre').innerHTML = '<div class="rks-pre"><div class="tx"><b>영상 주소</b><span>' + esc(v.slice(0, 60)) + '</span></div></div>';
        stage.hidden = true; ctl.hidden = true;
      }
      refreshGo();
    });

    host.querySelector('#rks-cats').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-cat]') : null;
      if (!b) return;
      ev.preventDefault();
      state.cat = b.getAttribute('data-cat');
      host.querySelectorAll('[data-cat]').forEach(function (x) { x.classList.toggle('on', x === b); });
    });

    host.querySelector('#rks-up-go').addEventListener('click', function (ev) {
      ev.preventDefault();
      var go = this;
      if (state.busy) return;
      var title = String((host.querySelector('#rks-title') || {}).value || '').trim();
      var tagsRaw = String((host.querySelector('#rks-tags') || {}).value || '').trim();
      if (!state.file && !state.url) { toast('영상을 고르거나 링크를 넣어 주세요.'); return; }
      if (!title) { toast('제목을 넣어 주세요.'); return; }
      var tags = tagsRaw.split(/[,\u3001]/).map(function (s) { return s.trim().replace(/^#/, ''); })
        .filter(function (s) { return !!s; }).slice(0, 6);
      if (!tags.length) tags = [state.cat];
      state.busy = 1;
      go.disabled = true;
      var id = 'u' + nowMs().toString(36);
      var admNow = isAdm();
      var dirty = decoDirty(D);
      var item = {
        id: id, t: title, d: '', by: admNow ? '렉카연대(관리자)' : '정회원',
        cat: state.cat, tags: tags, at: stamp(), mine: 1,
        st: admNow ? 'live' : 'wait', pos: state.poster || ''
      };
      if (state.yt) item.yt = state.yt;
      else if (state.url) item.src = state.url;
      else item.blob = true;
      if (dirty) item.deco = { tx: D.tx, txColor: D.txColor, txPos: D.txPos, stk: D.stk, stkPos: D.stkPos, flt: D.flt, spd: D.spd, bgm: D.bgm, mos: D.mos };

      function finish(ok, blob) {
        state.busy = 0;
        if (!ok) { go.disabled = false; go.textContent = '올리기'; toast('영상을 담지 못했습니다 — 폰 저장 공간을 확인해 주세요.'); return; }
        if (blob) { try { idbPut(id, blob); } catch (eB) {} }
        var a = mineList();
        a.unshift(item);
        saveMine(a);
        try { bgmA.pause(); } catch (eP) {}
        closeSheet();
        if (blob) hydrate(id).then(function () { render(id); });
        else render(id);
        hideHint();
        S.seenT[id] = 1;
        bumpTags(tags, 0.4);
        toast(admNow ? '올렸습니다 — 바로 피드에 게시됐습니다.' : '접수됐습니다 — 관리자 확인 뒤 모두에게 공개됩니다.');
      }

      /* 링크(유튜브·mp4)는 파일이 없어 그대로 올린다 */
      if (!state.file) { finish(true, null); return; }

      /* 꾸민 게 있으면 먼저 합성해 새겨 넣는다(안 되는 브라우저는 꾸미기 정보만 남긴다) */
      if (!dirty) {
        go.textContent = '올리는 중…';
        idbPut(id, state.file).then(function () { finish(true, null); })['catch'](function () { finish(false); });
        return;
      }
      go.textContent = '꾸미는 중… 0%';
      var attempts = 0;
      var tryCompose = function () {
        attempts++;
        composeVideo(state.file, D, function (p) {
          go.textContent = '꾸미는 중… ' + Math.round(p * 100) + '%';
        }, function (blob) {
          if (blob) { item.deco = null; finish(true, blob); return; }
          if (attempts < 2) { setTimeout(tryCompose, 500); return; }
          toast('이 브라우저는 영상 합성을 지원하지 않아 꾸미기 정보로 저장합니다 — 피드에서는 꾸민 그대로 보입니다.');
          idbPut(id, state.file).then(function () { finish(true, null); })['catch'](function () { finish(false); });
        });
      };
      tryCompose();
    });

    refreshGo();
  }

  /* IndexedDB 파일을 «이번 실행 메모리»에 붙인다(목록의 blob:true 는 표시일 뿐) */
  var BLOBS = {};
  function hydrate(id) {
    if (BLOBS[id]) return Promise.resolve(true);
    return idbGet(id).then(function (blob) {
      if (!blob) return false;
      BLOBS[id] = blob;
      return true;
    })['catch'](function () { return false; });
  }
  function blobOf(it) {
    if (!it) return null;
    if (!it.id) return null;
    if (BLOBS[it.id]) return BLOBS[it.id];
    if (it.blob && typeof it.blob === 'object' && typeof it.blob.size === 'number') return it.blob;
    return null;
  }
  function hydrateAll() {
    var mine = mineList();
    var jobs = [];
    mine.forEach(function (m) { if (m && m.id) jobs.push(hydrate(m.id)); });
    return Promise.all(jobs);
  }

  /* ── 9. 관리자(4984) 관리·신고 ───────────────────────────────────────── */
  function openAdmin() {
    if (!isAdm()) { toast('관리자(4984)만 열 수 있습니다 — 대표님 PIN을 넣어 주세요.'); return; }
    var items = allItems();
    var reps = lsGet(K_REP, []);
    if (!Array.isArray(reps)) reps = [];
    var h = '<div class="rks-sh-h"><b>숏폼 관리 — 게시·숨김·삭제</b><button type="button" class="rks-btn" data-close aria-label="닫기">' + svg('i-x', 15) + '</button></div>'
      + '<div class="rks-note">숨김은 피드에서만 빼고 파일은 남깁니다. 삭제는 파일까지 지웁니다. 신고가 쌓인 영상은 아래에 먼저 보입니다.</div>';
    if (reps.length) {
      h += '<div class="rks-lab">신고 접수 ' + reps.length + '건(최근 5건)</div><div class="rks-list">';
      reps.slice(0, 5).forEach(function (r) {
        h += '<div class="rks-li"><span class="ph">' + svg('i-flag', 20) + '</span>'
          + '<div class="tx"><b>' + esc(r.t || r.id) + '</b><span>' + esc(r.why || '') + (r.memo ? ' · ' + esc(r.memo) : '') + ' · ' + esc(r.at || '') + '</span></div>'
          + '<div class="btns"><button type="button" class="rks-mini on" data-jump="' + esc(r.id) + '">보기</button></div></div>';
      });
      h += '</div>';
    }
    h += '<div class="rks-lab">영상 ' + items.length + '편</div><div class="rks-list">';
    items.forEach(function (it) {
      var hid = isHidden(it.id);
      var st = hid ? 'hide' : (it.st === 'wait' ? 'wait' : 'live');
      var stTx = hid ? '숨김' : (it.st === 'wait' ? '승인 대기' : '게시');
      var rn = reportsOf(it.id).length;
      h += '<div class="rks-li">'
        + (it.pos ? '<img src="' + esc(it.pos) + '" alt="">' : '<span class="ph"></span>')
        + '<div class="tx"><b>' + esc(it.t || it.id) + '</b>'
          + '<span>#' + esc(it.cat || '기타') + ' · ' + esc((it.tags || []).slice(0, 3).join(' · ')) + (rn ? ' · 신고 ' + rn + '건' : '') + '</span>'
          + '<span class="rks-st ' + st + '">' + stTx + '</span>'
        + '</div>'
        + '<div class="btns">'
          + '<button type="button" class="rks-mini' + (hid ? '' : ' on') + '" data-hide="' + esc(it.id) + '">' + (hid ? '게시' : '숨김') + '</button>'
          + '<button type="button" class="rks-mini del" data-del="' + esc(it.id) + '">삭제</button>'
        + '</div></div>';
    });
    h += '</div>';
    var host = openSheet(h);
    host.querySelectorAll('[data-jump]').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); jumpTo(b.getAttribute('data-jump')); });
    });
    host.querySelectorAll('[data-hide]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = b.getAttribute('data-hide');
        var on = !isHidden(id);
        setHidden(id, on);
        var it = itemById(id);
        if (it && !on && it.st === 'wait') { it.st = 'live'; var a = mineList(); a.forEach(function (x) { if (x.id === id) x.st = 'live'; }); saveMine(a); }
        toast(on ? '피드에서 숨겼습니다.' : '다시 게시했습니다.');
        closeSheet();
        render(S.cur ? S.cur.id : null);
        if (S.open) openAdmin();
      });
    });
    host.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = b.getAttribute('data-del');
        if (!window.confirm('이 영상을 삭제할까요? 파일까지 지웁니다.')) return;
        var a = mineList().filter(function (x) { return x.id !== id; });
        saveMine(a);
        setHidden(id, false);
        idbDel(id);
        toast('삭제했습니다.');
        closeSheet();
        render(null);
        if (S.open) openAdmin();
      });
    });
  }

  /* ── 10. 열기 / 닫기 ─────────────────────────────────────────────────── */
  function silenceOthers() {
    try {
      if (window.rkTV611 && window.rkTV611.stop) { window.rkTV611.stop(); }
    } catch (e0) {}
    try {
      var vs = document.querySelectorAll('#rk-gate video, #gt-vid');
      for (var i = 0; i < vs.length; i++) { try { vs[i].pause(); } catch (e1) {} }
    } catch (e2) {}
  }

  function open(opts) {
    build();
    var o = opts || {};
    hydrateAll().then(function () {
      if (!o.keep) render(o.id || null);
      else if (!S.scroll.children.length) render(o.id || null);
      S.open = true;
      S.root.hidden = false;
      try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
      silenceOthers();
      var want = o.id || (S.cur && S.cur.id) || null;
      if (want) {
        var kids = S.scroll.children;
        for (var i = 0; i < kids.length; i++) {
          if (kids[i].getAttribute('data-id') === want) { S.scroll.scrollTop = kids[i].offsetTop; break; }
        }
      }
      setTimeout(function () {
        syncCurrent();
        var sl = S.scroll.children[S.idx];
        if (sl) playSlide(sl);
        updateAdmBtn();
        /* 한 번 더 — 첫 진입에서 자동재생이 늦게 풀리는 폰 대비 */
        setTimeout(function () {
          try {
            var sl2 = S.scroll.children[S.idx];
            if (sl2) { var v2 = sl2.querySelector('video'); if (v2 && !sl2.querySelector('.rks-yt') && v2.paused) playSlide(sl2); }
          } catch (eAR) {}
        }, 900);
      }, 80);
      /* 소리 — 지난번에 켜 두었으면 이어서 */
      var m = lsGet(K_MUTE, null);
      setSound(m === false ? true : false);
      /* 첫 안내 */
      if (!lsGet(K_HINT, 0)) {
        var h = $('rks-hint');
        if (h) { h.classList.add('on'); if (S.hintT) clearTimeout(S.hintT); S.hintT = setTimeout(hideHint, 5200); }
      }
      /* v813 — talk.html 에서는 talk 히스토리 스택(extPush 'rks')에 1겹으로 등록 → 뒤로가기 LIFO 1겹씩 */
      try {
        if (!S.pushed) {
          if (typeof window.rkHistPush === 'function' && window.__talkExt) { S.pushed = 0; S.bridged = 1; window.rkHistPush('rks'); }
          else { history.pushState({ rksShorts: 1 }, ''); S.pushed = 1; }
        }
      } catch (e1) {}
      return true;
    });
    return true;
  }

  function updateAdmBtn() {
    var b = $('rks-adm');
    if (!b) return;
    var adm = isAdm();
    b.hidden = !adm;
    if (adm) {
      var reps = lsGet(K_REP, []);
      var n = Array.isArray(reps) ? reps.length : 0;
      b.innerHTML = svg('i-key', 15) + (n ? '<span class="rks-badge">' + n + '</span>' : '');
      b.setAttribute('aria-label', '숏폼 관리자 — 게시·숨김·삭제' + (n ? ' · 신고 ' + n + '건' : ''));
    }
  }

  function close(fromPop) {
    if (!S.open) return false;
    S.open = false;
    closeSheet();
    if (S.root) S.root.hidden = true;
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e0) {}
    for (var i = 0; i < (S.scroll ? S.scroll.children.length : 0); i++) pauseSlide(S.scroll.children[i]);
    revokeAll();
    if (!fromPop && S.pushed) { S.pushed = 0; try { history.back(); } catch (e1) {} }
    S.pushed = 0;
    return false;
  }

  /* ── 11. 들어가는 곳 — 전체 메뉴 배너 · 대문 채널 줄 · TV 채널 줄 ──────── */
  function injectMenuBanner() {
    var root = $('rk-apps');
    if (!root || root.hidden) return;
    if (root.querySelector('.rka-shorts')) return;
    var inner = root.querySelector('.rka-inner');
    if (!inner) return;
    var wrap = document.createElement('div');
    wrap.className = 'rka-shorts';
    wrap.style.margin = '0 0 8px';
    wrap.innerHTML = '<button type="button" class="rka-life-btn" id="rka-shorts-btn" '
      + 'aria-label="레키 숏폼 — 위아래로 넘겨 보는 우리 짧은 영상 열기">'
      + '<span class="rka-life-ico" aria-hidden="true">' + svg('i-play', 20) + '</span>'
      + '<span class="rka-life-tx"><b>레키 숏폼</b><i>틱톡처럼 위아래로 — 우리 출동·안내 영상 11편</i></span>'
      + '<span class="rka-life-go">보기</span></button>';
    var life = inner.querySelector('.rka-life');
    if (life && life.parentNode === inner) inner.insertBefore(wrap, life);
    else inner.insertBefore(wrap, inner.firstChild);
    var bt = wrap.querySelector('#rka-shorts-btn');
    bt.addEventListener('click', function (ev) { ev.preventDefault(); open({}); });
  }

  function injectGateChip() {
    var strip = $('gt-chstrip');
    if (!strip) return;
    if (strip.querySelector('[data-ch="shorts"]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'gt-chb';
    b.setAttribute('data-ch', 'shorts');
    b.innerHTML = '<i></i>숏폼';
    b.setAttribute('aria-label', '레키 숏폼 — 위아래로 넘겨 보는 짧은 영상');
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      open({});
    }, true);
    /* 「유튜브 옆」에 둔다 — 줄 끝까지 밀지 않아도 눈에 들어오게 */
    var yt = strip.querySelector('[data-ch="yt"]');
    if (yt && yt.parentNode === strip) strip.insertBefore(b, yt.nextSibling);
    else strip.appendChild(b);
  }

  function injectTvChip() {
    var row = document.querySelector('#rk-tv611 .rkt-chs');
    if (!row) return;
    if (row.querySelector('[data-ch="shorts"]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rkt-ch';
    b.setAttribute('data-ch', 'shorts');
    b.setAttribute('aria-label', '레키 숏폼 — 짧은 영상 피드');
    b.innerHTML = '<span class="rkt-ch-dot"></span>숏폼';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      open({});
    }, true);
    row.appendChild(b);
  }

  function injectAll() {
    try { injectMenuBanner(); } catch (e0) {}
    try { injectGateChip(); } catch (e1) {}
    try { injectTvChip(); } catch (e2) {}
  }

  /* ── 12. 말로 — "틱톡 보여줘" · "숏폼 열어" · "짧은 영상" ─────────────── */
  var WAKE_RE = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)\s*/;

  function voiceReply(t) {
    var s = String(t || '').trim();
    if (!s) return;
    try { if (typeof window.rkVsSub === 'function') window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(7000); } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', s); } catch (e2) {}
    try { if (typeof window.say === 'function') window.say(s); } catch (e3) {}
    try { if (typeof window.setToast === 'function') window.setToast(s); } catch (e4) {}
  }

  function shortsVoice(raw) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return false;
    var s = orig.replace(/[.!?,~"'“”‘’()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(WAKE_RE, '').trim();
    var c = s.replace(/\s+/g, '').toLowerCase();
    if (!c) return false;
    /* 올리기 — "숏폼 올려" · "틱톡 영상 올려줘" */
    if (/^(?:틱톡|숏폼|쇼츠|짧은영상|릴스)(?:영상)?(?:올려|올려줘|올리기|찍어|찍어줘|업로드)$/.test(c)) {
      open({});
      setTimeout(function () { if (S.open) openUpload(); }, 420);
      voiceReply('숏폼에서 바로 올릴 수 있게 카메라와 갤러리를 열었어요. 60초까지 올라갑니다.');
      return true;
    }
    if (/^(?:틱톡|틱톡보여줘|틱톡켜|틱톡열어|숏폼|숏폼보여줘|숏폼켜|숏폼열어|쇼츠|쇼츠보여줘|쇼츠열어|짧은영상|짧은영상보여줘|짧은영상틀어|릴스|릴스보여줘)$/.test(c)
      || /(?:틱톡|숏폼|쇼츠|짧은영상)(?:영상)?(?:보여줘|보여|열어줘|열어|켜줘|켜|틀어줘|틀어|오픈|시작)$/.test(c)) {
      open({});
      voiceReply('레키 숏폼 열었어요. 위아래로 넘기면 우리 출동·안내 영상이 한 편씩 이어집니다.');
      return true;
    }
    return false;
  }

  function hookSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkShorts736) return false;
    var w = function (raw) {
      try { if (shortsVoice(raw)) return true; } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkShorts736 = 1;
    w.__rkLife731 = 1; w.__rkKaraoke730 = 1; w.__rkl675 = 1; w.__rkMap710 = 1; w.__rkRoom678 = 1;
    window.rkSmartCmd = w;
    return true;
  }

  /* ── 13. 바깥에 내주는 손잡이 ────────────────────────────────────────── */
  window.rkShortsOpen = function (o) { return open(o || {}); };
  window.rkShortsClose = function () { return close(); };
  window.rkShortsUpload = function () { open({}); setTimeout(function () { if (S.open) openUpload(); }, 380); return true; };
  /* 메신저 쪽에서 부르는 공개 손잡이 — 숏폼 한 편을 그 자리에서 열거나 카드로 보낸다 */
  window.rkShorts = {
    version: V,
    open: function (o) { return open(o || {}); },
    openById: function (id) { return open({ id: id }); },
    close: function () { return close(); },
    upload: function () { return window.rkShortsUpload(); },
    list: function () { return feedItems().map(shortCard); },
    latest: function () {
      var mine = mineList();
      var it = mine.length ? (itemById(mine[0].id) || null) : (feedItems()[0] || null);
      return it ? shortCard(it) : null;
    },
    shareToMessenger: function (id) { var it = itemById(id) || (S.cur || null); return it ? sendToMessenger(it) : false; },
    state: function () { return window.RKSHORTS736.state(); }
  };
  /* 메신저 → 숏폼 : 이벤트로도 열 수 있게 */
  try {
    document.addEventListener('rk:open-short', function (ev) {
      var d = (ev && ev.detail) || {};
      var id = typeof d === 'string' ? d : (d.id || d.shortId || '');
      if (id) open({ id: id });
      else open({});
    });
    window.addEventListener('rk:open-short', function (ev) {
      var d = (ev && ev.detail) || {};
      var id = typeof d === 'string' ? d : (d.id || d.shortId || '');
      if (id) open({ id: id });
      else open({});
    });
  } catch (eEv) {}
  window.RKSHORTS736 = {
    version: V,
    open: open, close: close, upload: openUpload, admin: openAdmin, guide: openGuide, compose: composeVideo,
    voice: shortsVoice,
    state: function () {
      return {
        open: !!S.open, idx: S.idx, count: S.order.length,
        cur: S.cur ? S.cur.id : '', muted: !!S.muted,
        mine: mineList().length, reports: (lsGet(K_REP, []) || []).length,
        order: S.order.map(function (x) { return x.id; })
      };
    },
    related: function (id) { var it = itemById(id); return it ? relatedTo(it, 5).map(function (x) { return x.id; }) : []; }
  };

  /* ── 14. 부팅 ────────────────────────────────────────────────────────── */
  try {
    if (!hookSmart()) {
      var tries = 0;
      var hT = setInterval(function () { tries++; if (hookSmart() || tries > 60) { try { clearInterval(hT); } catch (e) {} } }, 250);
    }
    setInterval(function () { try { if (window.rkSmartCmd && !window.rkSmartCmd.__rkShorts736) hookSmart(); } catch (e) {} }, 900);
    setInterval(injectAll, 900);
    injectAll();
    document.addEventListener('DOMContentLoaded', injectAll);
    /* 대문이 다시 그려질 때도 들어가게 */
    try {
      var mo = new MutationObserver(function () { injectAll(); });
      mo.observe(document.documentElement, { childList: true, subtree: false });
    } catch (eMO) {}
  } catch (eB) {}

  /* 해시로 바로 열기(#shorts) — 공유 링크로 들어온 사람 */
  try {
    if (/[#&]shorts(=|$)/.test(location.hash || '')) {
      setTimeout(function () { open({}); }, 1400);
    }
  } catch (eH) {}
})();
