/*! rk-v912-chatmini.js — v912 (로컬 미리보기 전용 · 배포 전 · 푸시·배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   ① 대화방 미니 지도 · 업체 카드
      · talk-mode.js 의 rkPartnerCardsDom() 이 이 파일의 __rk912.buildMiniCard() 를 불러
        말풍선 안에 «미니 지도(OSM 타일) + 업체 요약 카드(업체명·거리·전화·길안내) + [크게 보기]/[네이버 지도]/[구글 지도]»
        를 그린다. (외부 앱으로 내쫓지 않고 대화방 안에서 훑어보기)
      · [크게 보기] → #rk912Big 전체 시트(지도·목록·지도 버튼) · 뒤로가기 1번 = 닫기(LIFO: rkHistPushFn)
      · 생 URL(%ED%83%80…) 안전망: 말풍선 본문 글에서 인코딩된 지도 URL 이 남아 있으면 지운다
   ② 실시간 음성 화면 — 자막 두 손가락 핀치 줌(100%~260%, __rk104.setCapZoom)
   ③ 대화방 눈검수 — 상단 레키 얼굴 그림 교체(공식 파란 앞머리) · «답변 쓰는 중» 알약 보일 때 본문 하단 여백(rk912-pill-on)
   검증 API: window.__rk912 = { ver, state(), buildMiniCard(data), openBig(data), closeBig(), sanitizeAll(), setCapZoom(z) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk912 && window.__rk912.ver === '912') return;
  var VER = '912';
  var DEF_POS = { lat: 37.3868, lng: 126.8636 };          /* 목감동 — 위치 없을 때 기본 */
  var AVATAR = 'assets/rekki-avatars/r01_official_blue.webp?v=902';   /* 공식 파란 앞머리 레키 얼굴 */
  var S = { cards: 0, bigOpens: 0, bigCloses: 0, tiles: 0, sanitized: 0, avatar: 0, pillOn: 0, pumpRuns: 0, voiceOn: '', voiceCls: false };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function on(el, ev, fn, opt) { if (el && el.addEventListener) el.addEventListener(ev, fn, opt); }
  function stop(e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function now() { return Date.now(); }

  /* ── 0. 위치·거리 ───────────────────────────────────────────────────── */
  function userPos() {
    try {
      var st = window.__talk && window.__talk.state;
      var p = st && st.mapPos;
      if (p && isFinite(+p.lat) && isFinite(+p.lng) && +p.lat !== 0) return { lat: +p.lat, lng: +p.lng };
    } catch (e) {}
    return DEF_POS;
  }
  function havKm(a, b) {
    var R0 = 6371, p = Math.PI / 180;
    var dLa = (b.lat - a.lat) * p, dLn = (b.lng - a.lng) * p;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R0 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function fmtDist(km) {
    if (!(km >= 0) || !isFinite(km)) return '';
    if (km < 1) return '약 ' + Math.max(10, Math.round(km * 1000 / 10) * 10) + 'm';
    return '약 ' + (km < 10 ? (Math.round(km * 10) / 10) : Math.round(km)) + 'km';
  }
  function placeCoords(area) {
    try {
      var pf = (window.__talk && window.__talk.PLACE_FIX) || null;
      if (!pf || !area) return null;
      var toks = String(area).split(/\s+/);
      for (var i = 0; i < toks.length; i++) {
        var k = toks[i].replace(/\s+/g, '');
        if (k && pf[k] && isFinite(pf[k].lat) && isFinite(pf[k].lng)) return { lat: +pf[k].lat, lng: +pf[k].lng };
      }
    } catch (e) {}
    return null;
  }

  /* ── 1. 미니 지도 타일 (OSM 정적 타일 · 외부 지도 앱 강제 이동 0) ─────── */
  function mercY(lat, n) {
    var la = Math.max(-85, Math.min(85, lat)) * Math.PI / 180;
    return (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n;
  }
  function renderTiles(box, lat, lng, z) {
    if (!box) return 0;
    var w = box.clientWidth || 0, h = box.clientHeight || 0;
    if (w < 8 || h < 8) return 0;
    var n = Math.pow(2, z);
    var fx = (lng + 180) / 360 * n;
    var fy = mercY(lat, n);
    var x0 = Math.floor(fx - (w / 2) / 256), x1 = Math.floor(fx + (w / 2) / 256);
    var y0 = Math.floor(fy - (h / 2) / 256), y1 = Math.floor(fy + (h / 2) / 256);
    var out = '', cnt = 0;
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        if (ty < 0 || ty >= n) continue;
        var wx = ((tx % n) + n) % n;
        var left = Math.round(w / 2 + (tx - fx) * 256), top = Math.round(h / 2 + (ty - fy) * 256);
        out += '<img class="rk912-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + left + 'px;top:' + top + 'px">';
        cnt++;
      }
    }
    box.innerHTML = out;
    box.setAttribute('data-tiled', '1');
    box.__rk912Sig = w + 'x' + h + '|' + z + '|' + lat + ',' + lng;
    S.tiles += cnt;
    return cnt;
  }
  /* 아직 타일을 안 그린 미니 지도(.rk912-tiles[data-lat])를 찾아 그린다 */
  function pumpTiles() {
    S.pumpRuns++;
    var boxes = qa('.rk912-tiles[data-lat]');
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      var w = b.clientWidth, h = b.clientHeight;
      if (w < 8 || h < 8) continue;
      var sig = w + 'x' + h + '|' + b.getAttribute('data-z') + '|' + b.getAttribute('data-lat') + ',' + b.getAttribute('data-lng');
      if (b.__rk912Sig === sig) continue;
      renderTiles(b, +b.getAttribute('data-lat'), +b.getAttribute('data-lng'), +b.getAttribute('data-z') || 15);
    }
  }
  var pumpQueued = 0;
  function queuePump() {
    if (pumpQueued) return;
    pumpQueued = 1;
    requestAnimationFrame(function () { pumpQueued = 0; try { pumpTiles(); } catch (e) {} });
  }

  /* ── 2. 업체 요약 카드 조각 ──────────────────────────────────────────── */
  function navHref(x) {
    if (x && x.lat && x.lng && isFinite(+x.lat) && isFinite(+x.lng)) {
      return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(+x.lat + ',' + +x.lng);
    }
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(String((x && x.name) || '') + ' ' + String((x && x.addr) || ''));
  }
  function hitHtml(x, me, inBig) {
    x = x || {};
    var nm = String(x.name || '').trim();
    var dist = '';
    if (x.lat && x.lng && isFinite(+x.lat) && isFinite(+x.lng)) dist = fmtDist(havKm(me, { lat: +x.lat, lng: +x.lng }));
    var tel = String(x.tel || '').replace(/[^0-9+]/g, '');
    var o = '<div class="rk912-hit">';
    o += '<div class="rk912-hit-hd"><b class="rk912-hit-nm">' + esc(nm) + '</b>' + (dist ? '<span class="rk912-hit-dist">' + esc(dist) + '</span>' : '') + '</div>';
    if (x.fields) o += '<div class="rk912-hit-fd">' + esc(x.fields) + '</div>';
    if (x.addr) o += '<div class="rk912-hit-ad"><i>📍</i>' + esc(x.addr) + '</div>';
    o += '<div class="rk912-hit-btns">';
    if (tel) o += '<a class="rk912-b tel" href="tel:' + tel + '" aria-label="' + esc(nm + ' 전화 걸기 ' + (x.tel || '')) + '">📞 ' + esc(x.tel || '전화') + '</a>';
    /* v912 (#235831) — 대화방 안에서는 «길안내»도 먼저 대화방 안 지도 시트([크게 보기])로 열어 끊김 없이 해결.
       지도 시트 안에서만 외부 지도 앱 길안내 링크(보조)를 연다. */
    if (inBig) {
      o += '<a class="rk912-b nav" href="' + esc(navHref(x)) + '" target="_blank" rel="noopener" aria-label="' + esc(nm + ' 길안내 열기') + '">🧭 길안내</a>';
    } else {
      o += '<button type="button" class="rk912-b nav" data-rk912-big="1" aria-label="' + esc(nm + ' 길안내 — 대화방 안 지도 크게 보기') + '">🧭 길안내</button>';
    }
    o += '</div></div>';
    return o;
  }

  /* ── 3. 대화방 미니 지도 카드 (말풍선 안) ────────────────────────────── */
  function buildMiniCard(data) {
    try {
      data = data || {};
      var hits = (data.hits || []).slice(0, 4);
      var links = data.links || {};
      var area = String(data.area || links.area || '').trim();
      var me = userPos();
      var center = null, z = 15;
      var first = hits[0] || null;
      if (first && first.lat && first.lng && isFinite(+first.lat) && isFinite(+first.lng)) center = { lat: +first.lat, lng: +first.lng };
      else { center = placeCoords(area) || me; z = 13; }

      var wrap = document.createElement('div');
      wrap.className = 'rk912-mm' + (hits.length ? '' : ' is-empty');
      wrap.setAttribute('data-rk912-mm', '1');
      var capTxt = (area ? area : '주변') + (hits.length ? ' · 우리 목록 ' + hits.length + '곳' : ' 지역');

      var h = '';
      h += '<button type="button" class="rk912-mm-map" data-rk912-big="1" aria-label="' + esc(capTxt + ' — 미니 지도 크게 보기') + '">'
        + '<span class="rk912-tiles" data-lat="' + center.lat + '" data-lng="' + center.lng + '" data-z="' + z + '" aria-hidden="true"></span>'
        + '<i class="rk912-mm-pin" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 22s7-6.1 7-12A7 7 0 1 0 5 10c0 5.9 7 12 7 12z" fill="#1b84ff" stroke="#ffffff" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="#ffffff"/></svg></i>'
        + '<span class="rk912-mm-cap">' + esc(capTxt) + '</span>'
        + '<span class="rk912-mm-zoom">크게 보기</span>'
        + '</button>';

      if (hits.length) {
        h += '<div class="rk912-mm-list">';
        hits.slice(0, 2).forEach(function (x) { h += hitHtml(x, me); });
        if (hits.length > 2) h += '<div class="rk912-mm-more">외 ' + (hits.length - 2) + '곳 더 — [크게 보기]에서 한눈에</div>';
        h += '</div>';
      } else {
        h += '<div class="rk912-mm-empty-tx"><b>' + esc(area || '이 지역') + '</b>에 등록된 업체가 아직 없어요.<br>아래 지도 버튼으로 주변 실제 업체를 바로 볼 수 있어요.</div>';
      }

      h += '<div class="rk912-mm-foot">'
        + '<button type="button" class="rk912-b big" data-rk912-big="1">크게 보기</button>'
        + (links.naver ? '<a class="rk912-b nv" href="' + esc(links.naver) + '" target="_blank" rel="noopener">네이버 지도</a>' : '')
        + (links.google ? '<a class="rk912-b gg" href="' + esc(links.google) + '" target="_blank" rel="noopener">구글 지도</a>' : '')
        + '</div>';
      wrap.innerHTML = h;

      wrap.__rk912Data = { hits: hits, links: links, area: area, center: center, zoom: z, capTxt: capTxt };
      qa('[data-rk912-big]', wrap).forEach(function (b) {
        b.addEventListener('click', function (e) { stop(e); openBig(wrap.__rk912Data); });
      });
      S.cards++;
      queuePump();
      setTimeout(queuePump, 120);
      return wrap;
    } catch (e) {
      try { S.lastErr = String(e && e.message || e); } catch (e0) {}
      return null;
    }
  }

  /* ── 4. [크게 보기] — 대화방 안 전체 미니 지도 시트 ─────────────────── */
  var BIG = { open: false, data: null };
  var PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.1 7-12A7 7 0 1 0 5 10c0 5.9 7 12 7 12z" fill="#1b84ff" stroke="#ffffff" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="#ffffff"/></svg>';
  function ensureBig() {
    if (id('rk912Big')) return id('rk912Big');
    var sec = document.createElement('section');
    sec.id = 'rk912Big'; sec.className = 'rk912-big'; sec.hidden = true;
    sec.setAttribute('role', 'dialog'); sec.setAttribute('aria-modal', 'true'); sec.setAttribute('aria-label', '미니 지도 크게 보기');
    sec.innerHTML = ''
      + '<header class="rk912-big-hd">'
      +   '<button type="button" class="rk912-big-x" id="rk912BigX" aria-label="크게 보기 닫기 — 대화방으로">'
      +     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.6 5.2 7.8 12l6.8 6.8"/></svg>'
      +   '</button>'
      +   '<div class="rk912-big-ttl"><b id="rk912BigTtl">지도 크게 보기</b><span id="rk912BigSub"></span></div>'
      + '</header>'
      + '<div class="rk912-big-map" id="rk912BigMap">'
      +   '<div class="rk912-tiles" id="rk912BigTiles"></div>'
      +   '<div class="rk912-big-pins" id="rk912BigPins"></div>'
      +   '<span class="rk912-map-attr">© OpenStreetMap</span>'
      + '</div>'
      + '<div class="rk912-big-list" id="rk912BigList"></div>'
      + '<footer class="rk912-big-foot" id="rk912BigFoot"></footer>';
    (document.body || document.documentElement).appendChild(sec);
    on(id('rk912BigX'), 'click', function (e) { stop(e); closeBig(false); });
    return sec;
  }
  function openBig(data) {
    if (!data) return false;
    var sec = ensureBig();
    BIG.data = data; BIG.open = true;
    var hits = data.hits || [], links = data.links || {}, area = data.area || '', me = userPos();
    var ttl = id('rk912BigTtl'), sub = id('rk912BigSub');
    if (ttl) ttl.textContent = (area ? area + ' · ' : '') + (hits.length ? '등록 업체 ' + hits.length + '곳' : '주변 지도');
    if (sub) sub.textContent = hits.length ? '우리 목록이 먼저 보여요 · 주변 실제 업체는 지도 버튼으로' : '우리 목록 업체가 아직 없어요 · 지도 버튼으로 주변 실제 업체 보기';
    var list = id('rk912BigList');
    if (list) {
      list.innerHTML = hits.length
        ? hits.map(function (x) { return hitHtml(x, me, true); }).join('')
        : '<div class="rk912-big-empty">이 지역에 우리 목록 업체가 아직 없어요.<br>아래 [네이버 지도]·[구글 지도]로 주변 실제 업체를 바로 볼 수 있어요.</div>';
    }
    var foot = id('rk912BigFoot');
    if (foot) {
      foot.innerHTML = (links.naver ? '<a class="rk912-b nv" href="' + esc(links.naver) + '" target="_blank" rel="noopener">네이버 지도</a>' : '')
        + (links.google ? '<a class="rk912-b gg" href="' + esc(links.google) + '" target="_blank" rel="noopener">구글 지도</a>' : '');
    }
    sec.hidden = false;
    document.documentElement.classList.add('rk912-big-on');
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk912big', function () { closeBig(true); }); } catch (e) {}
    S.bigOpens++;
    requestAnimationFrame(function () { layoutBigMap(); setTimeout(layoutBigMap, 80); });
    return true;
  }
  function closeBig(silent) {
    var sec = id('rk912Big');
    if (!sec || !BIG.open) return false;
    BIG.open = false; sec.hidden = true;
    document.documentElement.classList.remove('rk912-big-on');
    S.bigCloses++;
    if (!silent) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk912big'); } catch (e) {} }
    return true;
  }
  function layoutBigMap() {
    var map = id('rk912BigMap'), tiles = id('rk912BigTiles'), pins = id('rk912BigPins');
    if (!map || !tiles || !BIG.open || !BIG.data) return;
    var d = BIG.data, hits = d.hits || [], c = d.center || userPos(), z = d.zoom || 15;
    renderTiles(tiles, c.lat, c.lng, z);
    if (pins) {
      var n = Math.pow(2, z), w = map.clientWidth, h = map.clientHeight;
      var fx0 = (c.lng + 180) / 360 * n, fy0 = mercY(c.lat, n);
      var pHtml = '';
      hits.forEach(function (x) {
        if (!(x.lat && x.lng && isFinite(+x.lat) && isFinite(+x.lng))) return;
        var fx = (+x.lng + 180) / 360 * n, fy = mercY(+x.lat, n);
        var px = Math.round(w / 2 + (fx - fx0) * 256), py = Math.round(h / 2 + (fy - fy0) * 256);
        if (px < 6 || py < 6 || px > w - 6 || py > h - 6) return;
        pHtml += '<div class="rk912-big-pin" style="left:' + px + 'px;top:' + py + 'px">' + PIN_SVG + '<b>' + esc(x.name || '') + '</b></div>';
      });
      pins.innerHTML = pHtml;
    }
  }

  /* ── 5. 생 URL(%ED%83%80…) 안전망 — 말풍선 본문 글에서 인코딩 지도 URL 제거 ── */
  var URL_PCT_RE = /https?:\/\/[^\s<>"']*%[0-9A-Fa-f]{2}[^\s<>"']*/g;
  function cleanText(tx) {
    var s = String(tx == null ? '' : tx);
    if (s.indexOf('http') < 0 || !/%[0-9A-Fa-f]{2}/.test(s)) return s;
    var out = s.replace(URL_PCT_RE, '');
    out = out.replace(/(?:—|–|-|·)\s*(?=\n|$)/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return out;
  }
  function sanitizeBubble(row) {
    if (!row || !row.querySelector) return 0;
    var b = row.querySelector('.tr-bub'); if (!b) return 0;
    var n = 0;
    for (var i = 0; i < b.children.length; i++) {
      var k = b.children[i];
      if (k.tagName && String(k.tagName).toUpperCase() !== 'SPAN') continue;
      var tx = k.textContent || '';
      var out = cleanText(tx);
      if (out !== tx) { k.textContent = out; n++; }
    }
    if (n) S.sanitized += n;
    return n;
  }
  function sanitizeAll() {
    var rows = qa('#bubbles > .tr-msg');
    var n = 0;
    for (var i = 0; i < rows.length; i++) n += sanitizeBubble(rows[i]);
    return n;
  }

  /* ── 6. 대화방 상단 레키 얼굴 — 공식 파란 로봇 레키(r01_official_blue)로 교체 ──
     퐅 원인: rk-v8681-hotfix.css «content: url(rekki-mascot/rekki_hair_official.webp)» 가 img 내용을 옛 파란 견인 트럭으로 덮어썼다
        → rk-v912-chatmini.css 에서 content: normal !important 로 되돌려 src(공식 로봇 레키)가 보이게 한다. */
  function fixAvatar() {
    var imgs = qa('.rk71-head .rk71-id img, .rk71-call-av img');
    var n = 0;
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var cur = String(img.getAttribute('src') || '');
      if (cur.indexOf('r01_official_blue') < 0) { img.setAttribute('src', AVATAR); img.setAttribute('alt', '레키'); S.avatar++; n++; }
    }
    return n;
  }

  /* ── 6-2. 음성 대화 중 표시(html.rk912-voice) — #235788 «레키 구슬(#rkOrb)만 빼고»
     대화방에서 음성 대화(실시간 음성·음성 녹음/듣기·통화)가 켜져 있는 동안
        · 오른쪽 위 «전화»·«폴더» 아이콘(.rk71-hbtns)
        · 맨 아래 녹음 바(#rk855Wave) · «답변 쓰는 중…» 알약(#rk856Status)
     만 숨긴다. 레키 구슬(#rkOrb)과 일반 텍스트 채팅(답변 쓰는 중 알약 포함)은 그대로 둔다. */
  function voiceActiveNow() {
    try {
      var html = document.documentElement;
      if (html.classList.contains('rk104-on')) return 'rk104';        /* 음성 화면(말로 다 한다) */
      if (html.classList.contains('rk71-callon')) return 'call';        /* 음성 통화 중 */
      var st = (window.__talk && window.__talk.state) || null;
      if (st && st.rec) return 'rec';                                     /* 음성 녹음·듣는 중 */
      if (st && st.continuous) return 'cont';                            /* 실시간 연속 음성 */
      if (window.__rk104 && typeof window.__rk104.state === 'function') {
        try { if (window.__rk104.state().on) return 'rk104'; } catch (e1) {}
      }
    } catch (e2) {}
    return '';
  }
  function voiceWatch() {
    var html = document.documentElement;
    var v = voiceActiveNow();
    if (v !== S.voiceOn) {
      S.voiceOn = v;
      html.classList.toggle('rk912-voice', !!v);
      S.voiceCls = !!v;
    } else if (!!v !== html.classList.contains('rk912-voice')) {
      html.classList.toggle('rk912-voice', !!v);
      S.voiceCls = !!v;
    }
    return v;
  }

  /* ── 7. «답변 쓰는 중… 2차 고속» 알약 보일 때만 채팅 본문 하단 여백(겹침 0) ── */
  function pillWatch() {
    var el = id('rk856Status');
    var html = document.documentElement;
    var onNow = false;
    if (el && !el.hidden) {
      try { var cs = getComputedStyle(el); onNow = cs.display !== 'none' && cs.visibility !== 'hidden'; } catch (e) { onNow = false; }
    }
    if (onNow !== (S.pillOn === 1)) {
      var b = id('bubbles');
      var atBottom = b ? ((b.scrollHeight - b.clientHeight - b.scrollTop) <= 40) : false;
      S.pillOn = onNow ? 1 : 0;
      html.classList.toggle('rk912-pill-on', onNow);
      if (onNow && b && atBottom) requestAnimationFrame(function () { try { b.scrollTop = b.scrollHeight; } catch (e0) {} });
    }
  }

  /* ── 8. 실시간 음성 화면 — 자막 두 손가락 핀치 줌 ────────────────────── */
  function curCapZoom() {
    try { if (window.__rk104 && window.__rk104.capZoom) return window.__rk104.capZoom(); } catch (e) {}
    return 1;
  }
  function setCapZoom(z) {
    try { if (window.__rk104 && window.__rk104.setCapZoom) return window.__rk104.setCapZoom(z); } catch (e) {}
    return 1;
  }
  function initVoicePinch() {
    var root = id('rk104Root');
    if (!root || root.__rk912pinch) return false;
    root.__rk912pinch = 1;
    var st = { on: false, d0: 0, z0: 1, moved: false };
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
    on(root, 'touchstart', function (e) {
      if (!e.touches || e.touches.length !== 2) return;
      if (root.getAttribute('data-stage') === 'tool') return;
      st.on = true; st.moved = false; st.d0 = dist(e.touches); st.z0 = curCapZoom();
      try { e.preventDefault(); } catch (e0) {}
    }, { passive: false });
    on(root, 'touchmove', function (e) {
      if (!st.on || !e.touches || e.touches.length !== 2) return;
      try { e.preventDefault(); } catch (e0) {}
      var ratio = dist(e.touches) / (st.d0 || 1);
      if (Math.abs(ratio - 1) > 0.02) st.moved = true;
      setCapZoom(st.z0 * ratio);
    }, { passive: false });
    function end() { if (st.on) st.on = false; }
    on(root, 'touchend', end, { passive: true });
    on(root, 'touchcancel', end, { passive: true });
    /* 데스크톱: Ctrl + 휠 */
    on(root, 'wheel', function (e) {
      if (!e.ctrlKey) return;
      try { e.preventDefault(); } catch (e0) {}
      setCapZoom(curCapZoom() + (e.deltaY < 0 ? 0.08 : -0.08));
    }, { passive: false });
    return true;
  }

  /* ── 9. 관찰자 · 주기 확인 ───────────────────────────────────────────── */
  function tick() {
    try { fixAvatar(); } catch (e0) {}
    try { pillWatch(); } catch (e1) {}
    try { initVoicePinch(); } catch (e2) {}
    try { pumpTiles(); } catch (e3) {}
    try { voiceWatch(); } catch (e4) {}
  }
  function init() {
    try {
      var b = id('bubbles');
      if (b && typeof MutationObserver !== 'undefined') {
        var mo = new MutationObserver(function () { try { sanitizeAll(); queuePump(); } catch (e) {} });
        mo.observe(b, { childList: true });
      }
    } catch (e) {}
    tick();
    setInterval(tick, 500);
    on(window, 'resize', function () { queuePump(); try { if (BIG.open) layoutBigMap(); } catch (e) {} });
    on(document, 'click', function () { setTimeout(tick, 30); }, true);
    setTimeout(tick, 400);
    setTimeout(tick, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검증 API ────────────────────────────────────────────────────────── */
  window.__rk912 = {
    ver: VER,
    buildMiniCard: buildMiniCard,
    openBig: openBig,
    closeBig: closeBig,
    sanitizeAll: sanitizeAll,
    setCapZoom: setCapZoom,
    capZoom: curCapZoom,
    pumpTiles: pumpTiles,
    state: function () {
      var sec = id('rk912Big');
      return {
        ver: VER, cards: S.cards, bigOpens: S.bigOpens, bigCloses: S.bigCloses, bigOpen: BIG.open,
        bigHidden: sec ? sec.hidden : null, tiles: S.tiles, sanitized: S.sanitized, avatar: S.avatar, pillOn: S.pillOn,
        pumpRuns: S.pumpRuns, capZoom: curCapZoom(), lastErr: S.lastErr || '',
        mmCount: qa('.rk912-mm').length,
        voiceOn: S.voiceOn, voiceCls: document.documentElement.classList.contains('rk912-voice')
      };
    }
  };
})();
