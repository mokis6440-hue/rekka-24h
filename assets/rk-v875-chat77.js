/*! rk-v875-chat77.js — 77번 [작업중] 대화방 보강 (로컬 미리보기 전용 · 커밋·푸시·배포 금지)
   ─────────────────────────────────────────────────────────────────────────────
   기존 v871 [작업중] 대화방(#rk871Room)은 건드리지 않고, 이 파일 하나로 그 위에 얹는다.
   ① 하단 좌측 [+] 첨부 버튼 → 유리 시트 «카메라 · 사진(갤러리) · 동영상 · 파일»
      · 선택한 사진/파일은 입력창 위 미니 썸네일 미리보기(여러 장이면 «사진 N장» 스택 더미 · 개별 × 삭제)
      · [↑ 보내기] 누르면 대화방에 깔끔한 카드 말풍선으로 올라감
   ② 위챗식 «최대 3장 포개기» 카드 트레이 — 화면 폭에 딱 맞는 카드 폭(겹침 간격 자동)
      · 카드 1탭 = 즉시 전체 확대(다시 탭하면 축소)
      · 4번째 카드가 오면 가장 오래된 카드가 우상단 보관함(📁)으로 자동 이동 + 배지 숫자 업
      · 보관함 시트에서 꺼내기 · 삭제
   ③ 실시간 눈/비 — 현재 위치 → Open-Meteo(weather_code · snowfall · rain)
      · 눈 코드/적설 → 은은한 눈송이 · 비 코드/강수 → 얇은 빗줄기 · 맑음/실패 → 깨끗한 흰 창
      · 프리뷰 강제 훅: talk.html?...&wx=snow | rain | clear  또는 __rk875.setWeather('snow')
      · Canvas · pointer-events:none · 방이 닫히면 애니메이션 정지(발열 0)
   ④ 관리자 전체 메뉴(#rk823All) 오픈 중 부유 3모드 알약(#rk866ModeBar) 자동 숨김은 CSS 담당.
   검증 API: window.__rk875 = { state(), addPending(), sendPending(), addCard(), expandCard(),
             restoreCard(), deleteCard(), openSheet(), setWeather(), refreshWeather(), wxPixelCount() }
   ───────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk875 && window.__rk875.version === '875') return;

  var VERSION = '875';
  var MAX_CARDS = 3;
  var MAX_PENDING = 12;
  var WX_API = 'https://api.open-meteo.com/v1/forecast';
  var WX_SNOW_CODES = [71, 73, 75, 77, 85, 86];
  var WX_RAIN_CODES = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
  var DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  var S = {
    enhanced: false, room: null,
    pending: [], pendingSeq: 0, pendingCollapsed: false,
    cards: {}, cardsOrder: [], stack: [], archive: [], cardSeq: 0,
    expanding: null, sheetOpen: false,
    cardsCreated: 0, archivedCount: 0, restoredCount: 0, deletedCount: 0, sends: 0,
    toastTimer: 0, bumpTimer: 0, wasOpen: false,
    wx: {
      mode: 'clear', source: 'init', code: null, temp: null, raw: null,
      fetchedAt: 0, attempts: 0, error: '', forced: null, lat: null, lon: null,
      particles: 0, frames: 0, raf: 0, lastTick: 0, cw: 0, ch: 0, cdp: 0, seededMode: '', ps: []
    },
    lastAct: null
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function timeLabel(ts) {
    var d = new Date(ts), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후', hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + (m < 10 ? '0' + m : m);
  }
  function clockLabel(ts) { return timeLabel(ts); }
  function dayLabel(ts) { var d = new Date(ts); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DAY_NAMES[d.getDay()]; }
  function sizeLabel(b) {
    b = Number(b || 0);
    if (!b) return '';
    if (b < 1024) return b + 'B';
    if (b < 1048576) return Math.round(b / 1024) + 'KB';
    return (Math.round(b / 104857.6) / 10) + 'MB';
  }
  function stripExt(n) {
    var s = String(n || '');
    var i = s.lastIndexOf('.');
    return i > 0 ? s.slice(0, i) : s;
  }
  function extOf(n) {
    var s = String(n || ''), i = s.lastIndexOf('.');
    return i > 0 ? s.slice(i + 1).toUpperCase().slice(0, 5) : '';
  }

  /* ── 아이콘 (talk.html 심볼 sprite 재사용) ─────────────────────────────── */
  function ico(href) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + href + '"></use></svg>';
  }
  var ICO_X = ico('i-x');
  var META = {
    photo: { tag: '사진', icon: ico('i-image') },
    doc: { tag: '문서', icon: ico('i-doc') },
    cert: { tag: '확인서', icon: ico('i-clipboard') },
    estimate: { tag: '견적서', icon: ico('i-receipt') },
    video: { tag: '동영상', icon: ico('i-film') }
  };
  function metaOf(kind) { return META[kind] || META.doc; }

  function room() { return id('rk871Room'); }
  function roomHidden() { var r = room(); return !r || r.hidden; }

  /* ══════════════════════════════════════════════════════════════════════════
     DOM 만들기 · 기존 v871 대화방에 끼워 넣기
     ══════════════════════════════════════════════════════════════════════════ */
  function enhance(r) {
    if (S.enhanced && S.room === r) return;
    S.room = r;
    var chat = r.querySelector('#rk871Chat');
    var inputBar = r.querySelector('#rk871InputBar');
    var bubbles = r.querySelector('#rk871Bubbles');
    if (!chat || !inputBar || !bubbles) return;

    /* ③ 날씨 캔버스 — 대화방 맨 뒤(첫 자식) */
    if (!id('rk875Wx')) {
      var cv = document.createElement('canvas');
      cv.id = 'rk875Wx'; cv.className = 'rk875-wx'; cv.hidden = true;
      cv.setAttribute('aria-hidden', 'true');
      chat.insertBefore(cv, chat.firstChild);
    }

    /* ① [+] 버튼 — 입력줄 맨 왼쪽 */
    if (!id('rk875Plus')) {
      var pb = document.createElement('button');
      pb.type = 'button'; pb.id = 'rk875Plus'; pb.className = 'rk875-plus';
      pb.setAttribute('aria-label', '첨부 — 카메라 · 사진 · 동영상 · 파일');
      pb.setAttribute('aria-expanded', 'false');
      pb.setAttribute('aria-controls', 'rk875Sheet');
      pb.innerHTML = ico('i-plus');
      inputBar.insertBefore(pb, inputBar.firstChild);
      pb.addEventListener('click', function (e) {
        e.preventDefault();
        if (S.sheetOpen) closeSheet(); else openSheet();
      });
    }

    /* ① 숨은 파일 입력 4종 */
    if (!id('rk875FileInputs')) {
      var fi = document.createElement('div');
      fi.id = 'rk875FileInputs'; fi.className = 'rk875-fileinputs'; fi.hidden = true;
      fi.innerHTML =
        '<input type="file" id="rk875InCamera" accept="image/*" capture="environment">' +
        '<input type="file" id="rk875InPhoto" accept="image/*" multiple>' +
        '<input type="file" id="rk875InVideo" accept="video/*" multiple>' +
        '<input type="file" id="rk875InFile" multiple>';
      r.appendChild(fi);
      bindInput(id('rk875InCamera'), 'camera');
      bindInput(id('rk875InPhoto'), 'photo');
      bindInput(id('rk875InVideo'), 'video');
      bindInput(id('rk875InFile'), 'file');
    }

    /* ① 유리 첨부 시트 */
    if (!id('rk875Sheet')) {
      var sh = document.createElement('div');
      sh.id = 'rk875Sheet'; sh.className = 'rk875-sheet'; sh.hidden = true;
      sh.innerHTML =
        '<div class="rk875-sheet-card" role="dialog" aria-label="첨부 — 카메라 · 사진 · 동영상 · 파일">' +
          '<div class="rk875-sheet-grab" aria-hidden="true"></div>' +
          '<div class="rk875-sheet-hd"><b>첨부</b><span>카메라 · 사진 · 동영상 · 파일</span></div>' +
          '<div class="rk875-opts">' +
            '<button type="button" class="rk875-opt" data-rk875-opt="camera" aria-label="카메라 — 바로 촬영"><span class="rk875-opt-ic">' + ico('i-camera') + '</span><b>카메라</b><em>바로 촬영</em></button>' +
            '<button type="button" class="rk875-opt" data-rk875-opt="photo" aria-label="사진 — 갤러리에서 고르기"><span class="rk875-opt-ic">' + ico('i-image') + '</span><b>사진</b><em>갤러리</em></button>' +
            '<button type="button" class="rk875-opt" data-rk875-opt="video" aria-label="동영상 — 동영상 고르기"><span class="rk875-opt-ic">' + ico('i-film') + '</span><b>동영상</b><em>동영상</em></button>' +
            '<button type="button" class="rk875-opt" data-rk875-opt="file" aria-label="파일 — 문서·확인서·견적서"><span class="rk875-opt-ic">' + ico('i-doc-up') + '</span><b>파일</b><em>문서·파일</em></button>' +
          '</div>' +
          '<button type="button" class="rk875-sheet-cancel" id="rk875SheetCancel">취소</button>' +
        '</div>';
      r.appendChild(sh);
      sh.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t === sh || t.closest('#rk875SheetCancel')) { closeSheet(); return; }
        var opt = t.closest('[data-rk875-opt]');
        if (opt) { pickOption(opt.getAttribute('data-rk875-opt')); }
      });
    }

    /* ② 카드 트레이 + ① 미리보기 줄 — 입력줄 바로 위 */
    if (!id('rk875Deck')) {
      var deck = document.createElement('div');
      deck.id = 'rk875Deck'; deck.className = 'rk875-deck'; deck.hidden = true;
      deck.innerHTML =
        '<div class="rk875-deck-hd"><b>최근 카드</b><span id="rk875DeckCount">0장</span></div>' +
        '<div class="rk875-cards" id="rk875Cards" role="list" aria-label="최근 카드 — 최대 3장 포개기"></div>';
      chat.insertBefore(deck, inputBar);
      id('rk875Cards').addEventListener('click', function (e) {
        var c = e.target && e.target.closest ? e.target.closest('.rk875-card') : null;
        if (!c) return;
        e.preventDefault();
        var cid = c.getAttribute('data-card');
        if (cid) expandCard(cid);
      });
    }
    if (!id('rk875Pending')) {
      var pend = document.createElement('div');
      pend.id = 'rk875Pending'; pend.className = 'rk875-pending'; pend.hidden = true;
      pend.innerHTML =
        '<div class="rk875-pending-hd"><b id="rk875PendingCount">첨부</b><span>보내기(↑)를 누르면 카드로 올라가요</span></div>' +
        '<div class="rk875-plist" id="rk875PendingList"></div>';
      chat.insertBefore(pend, inputBar);
      id('rk875PendingList').addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var x = t.closest('[data-rk875-px]');
        if (x) { e.preventDefault(); removePending(x.getAttribute('data-rk875-px')); return; }
        var d = t.closest('#rk875PDummy');
        if (d) { e.preventDefault(); S.pendingCollapsed = !S.pendingCollapsed; renderPending(); S.lastAct = { type: 'pending-toggle', collapsed: S.pendingCollapsed, at: now() }; }
      });
    }

    /* ② 전체 확대 오버레이 */
    if (!id('rk875Expand')) {
      var ex = document.createElement('div');
      ex.id = 'rk875Expand'; ex.className = 'rk875-expand';
      ex.setAttribute('aria-hidden', 'true');
      r.appendChild(ex);
      ex.addEventListener('click', function (e) {
        e.preventDefault();
        collapseCard();
      });
    }

    /* ② 보관함(📁) 배지 + 보관함 목록 업그레이드 */
    var ab = r.querySelector('#rk871ArchBtn');
    if (ab && !id('rk875ArchBadge')) {
      var bd = document.createElement('span');
      bd.id = 'rk875ArchBadge'; bd.className = 'rk875-arch-badge'; bd.hidden = true;
      ab.appendChild(bd);
    }
    var archCard = r.querySelector('#rk871Arch .rk871-arch-card');
    if (archCard && !id('rk875ArchList')) {
      var oldEmpty = archCard.querySelector('.rk871-arch-empty');
      if (oldEmpty) oldEmpty.style.display = 'none';
      var sub = document.createElement('div');
      sub.id = 'rk875ArchSub'; sub.className = 'rk875-arch-sub';
      var list = document.createElement('div');
      list.id = 'rk875ArchList'; list.className = 'rk875-arch-list';
      archCard.insertBefore(list, oldEmpty || null);
      archCard.insertBefore(sub, list);
      list.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var rs = t.closest('[data-rk875-restore]');
        if (rs) { e.preventDefault(); restoreCard(rs.getAttribute('data-rk875-restore')); return; }
        var dl = t.closest('[data-rk875-delete]');
        if (dl) { e.preventDefault(); deleteCard(dl.getAttribute('data-rk875-delete')); return; }
      });
    }

    /* 카드 말풍선 클릭 → 전체 확대 (버블 영역은 v871 당기기/롱프레스가 button 을 건너뛴다) */
    bubbles.addEventListener('click', function (e) {
      var cb = e.target && e.target.closest ? e.target.closest('.rk875-cbub') : null;
      if (!cb) return;
      e.preventDefault();
      var cid = cb.getAttribute('data-card');
      if (cid) expandCard(cid);
    });

    /* [↑ 보내기] — 첨부 대기 중이면 v871 [마이크]/[보내기] 동작보다 먼저 가로채 카드로 보낸다 */
    var mainBtn = r.querySelector('#rk871MainBtn');
    if (mainBtn && !mainBtn.__rk875Bound) {
      mainBtn.__rk875Bound = 1;
      mainBtn.addEventListener('click', function (e) {
        if (!S.pending.length) return;
        var ta = id('rk871Ta');
        var text = ta && ta.value ? ta.value.trim() : '';
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        if (text) { try { if (window.__rk871 && window.__rk871.sendMessage) window.__rk871.sendMessage(text); } catch (e0) {} }
        sendPending();
      }, true);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || roomHidden()) return;
      if (S.sheetOpen) { closeSheet(); e.stopPropagation(); return; }
      if (S.expanding) { collapseCard(); e.stopPropagation(); }
    }, true);
    window.addEventListener('resize', function () {
      if (roomHidden()) return;
      renderDeck('');
      if (S.sheetOpen) { var sh0 = id('rk875Sheet'), ib0 = id('rk871InputBar'); if (sh0 && ib0) sh0.style.bottom = Math.round(ib0.getBoundingClientRect().height) + 'px'; }
      if (S.wx.mode !== 'clear') sizeWx(true);
    });

    S.enhanced = true;
    renderArchive();
    updateBadge(false);
  }

  function bindInput(inp, opt) {
    if (!inp || inp.__rk875Bound) return;
    inp.__rk875Bound = 1;
    inp.addEventListener('change', function () {
      var fs = inp.files ? Array.prototype.slice.call(inp.files) : [];
      if (fs.length) ingestFiles(fs, opt);
      try { inp.value = ''; } catch (e) {}
    });
  }
  function pickOption(kind) {
    var map = { camera: 'rk875InCamera', photo: 'rk875InPhoto', video: 'rk875InVideo', file: 'rk875InFile' };
    closeSheet();
    var inp = id(map[kind] || '');
    if (inp) { try { inp.value = ''; } catch (e) {} try { inp.click(); } catch (e2) {} }
    S.lastAct = { type: 'pick-option', opt: kind, at: now() };
  }
  function catForFile(f, opt) {
    var nm = String(f && f.name || ''), ty = String(f && f.type || '');
    if (opt === 'camera' || opt === 'photo') return (/^image\//i.test(ty) || /\.(jpe?g|png|webp|gif|heic|bmp)$/i.test(nm)) ? 'photo' : 'file';
    if (opt === 'video') return (/^video\//i.test(ty) || /\.(mp4|webm|mov|m4v|3gp)$/i.test(nm)) ? 'video' : 'file';
    return 'file';
  }
  function ingestFiles(files, opt) {
    var i = 0;
    function next() {
      if (i >= files.length) { renderPending(); return; }
      var f = files[i++];
      if (S.pending.length >= MAX_PENDING) { next(); return; }
      var cat = catForFile(f, opt);
      var p = { id: 'p' + (++S.pendingSeq), cat: cat, name: f.name || (cat + '_' + S.pendingSeq), size: f.size || 0, mime: f.type || '', dataUrl: '' };
      var pushNow = function () {
        S.pending.push(p); S.pendingCollapsed = false;
        S.lastAct = { type: 'pending-add', id: p.id, cat: cat, name: p.name, at: now() };
        renderPending(); next();
      };
      if (cat === 'photo' || cat === 'video') {
        try {
          var fr = new FileReader();
          fr.onload = function () { p.dataUrl = String(fr.result || ''); pushNow(); };
          fr.onerror = function () { pushNow(); };
          fr.readAsDataURL(f);
        } catch (e) { pushNow(); }
      } else pushNow();
    }
    next();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 첨부 시트 · 미리보기 · 전송
     ══════════════════════════════════════════════════════════════════════════ */
  function openSheet() {
    var sh = id('rk875Sheet'); if (!sh) return false;
    /* 입력줄은 그대로 보이게 — 입력줄 높이만큼 띄워 그 위에 유리 패널을 연다 */
    var ib = id('rk871InputBar');
    var ibh = ib ? Math.round(ib.getBoundingClientRect().height) : 64;
    sh.style.bottom = ibh + 'px';
    S.sheetOpen = true; sh.hidden = false;
    var pb = id('rk875Plus'); if (pb) { pb.classList.add('is-open'); pb.setAttribute('aria-expanded', 'true'); }
    S.lastAct = { type: 'sheet-open', at: now() };
    return true;
  }
  function closeSheet() {
    var sh = id('rk875Sheet'); if (!sh) return false;
    if (!S.sheetOpen && sh.hidden) return false;
    S.sheetOpen = false; sh.hidden = true;
    var pb = id('rk875Plus'); if (pb) { pb.classList.remove('is-open'); pb.setAttribute('aria-expanded', 'false'); }
    S.lastAct = { type: 'sheet-close', at: now() };
    return true;
  }
  function addPending(item) {
    item = item || {};
    if (S.pending.length >= MAX_PENDING) return null;
    var cat = item.cat === 'photo' || item.cat === 'video' ? item.cat : 'file';
    var p = {
      id: 'p' + (++S.pendingSeq), cat: cat,
      name: item.name || (cat + '_' + S.pendingSeq),
      size: Number(item.size || 0), mime: item.mime || '', dataUrl: item.dataUrl || ''
    };
    S.pending.push(p); S.pendingCollapsed = false;
    S.lastAct = { type: 'pending-add', id: p.id, cat: cat, name: p.name, at: now() };
    renderPending();
    return p.id;
  }
  function removePending(pid) {
    var i = -1;
    for (var k = 0; k < S.pending.length; k++) if (S.pending[k].id === pid) { i = k; break; }
    if (i < 0) return false;
    S.pending.splice(i, 1);
    S.lastAct = { type: 'pending-remove', id: pid, at: now() };
    renderPending();
    return true;
  }
  function clearPending() { S.pending = []; S.pendingCollapsed = false; renderPending(); }
  function pendingCounts() {
    var pc = { photo: 0, video: 0, file: 0 };
    S.pending.forEach(function (p) { if (pc[p.cat] != null) pc[p.cat]++; else pc.file++; });
    return pc;
  }
  function renderPending() {
    var wrap = id('rk875Pending'), list = id('rk875PendingList'), cnt = id('rk875PendingCount');
    var ib = id('rk871InputBar');
    if (!wrap || !list) return;
    var n = S.pending.length;
    wrap.hidden = n === 0;
    if (ib) ib.classList.toggle('rk875-has-pending', n > 0);
    if (!n) { list.innerHTML = ''; if (cnt) cnt.textContent = '첨부'; return; }
    var pc = pendingCounts();
    var lab = [];
    if (pc.photo) lab.push('사진 ' + pc.photo + '장');
    if (pc.video) lab.push('동영상 ' + pc.video + '개');
    if (pc.file) lab.push('파일 ' + pc.file + '개');
    if (cnt) cnt.textContent = lab.join(' · ');

    var html = '';
    if (n >= 2) {
      var dlab = pc.photo >= 2 ? ('사진 ' + pc.photo + '장') : ('첨부 ' + n + '개');
      var expanded = !S.pendingCollapsed;
      html += '<button type="button" class="rk875-pdummy" id="rk875PDummy" aria-expanded="' + (expanded ? 'true' : 'false') + '"' +
        ' aria-label="' + esc(dlab) + ' — 미리보기 ' + (expanded ? '접기' : '펼치기') + '">' +
        '<span class="rk875-pdummy-stack" aria-hidden="true"><i></i><i></i><i></i></span><b>' + esc(dlab) + '</b></button>';
    }
    if (n === 1 || !S.pendingCollapsed) {
      S.pending.forEach(function (p) {
        var inner;
        if (p.dataUrl && p.cat === 'photo') inner = '<img src="' + p.dataUrl + '" alt="' + esc(p.name) + '">';
        else {
          var ic = p.cat === 'video' ? ico('i-film') : (p.cat === 'photo' ? ico('i-image') : ico('i-doc'));
          inner = '<span class="rk875-ptic">' + ic + '<em>' + esc(stripExt(p.name) || p.cat) + '</em></span>';
        }
        html += '<div class="rk875-ptile" data-pend="' + esc(p.id) + '" data-cat="' + esc(p.cat) + '">' + inner +
          '<button type="button" class="rk875-px" data-rk875-px="' + esc(p.id) + '" aria-label="' + esc(p.name) + ' 삭제">' + ICO_X + '</button></div>';
      });
    }
    list.innerHTML = html;
  }
  function inferFileKind(name) {
    var n = String(name || '');
    if (/확인서|인수증|cert/i.test(n)) return 'cert';
    if (/견적|estimate|quote/i.test(n)) return 'estimate';
    return 'doc';
  }
  function cardFromPending(p) {
    var kind = 'doc';
    if (p.cat === 'photo') kind = 'photo';
    else if (p.cat === 'video') kind = 'video';
    else kind = inferFileKind(p.name);
    return {
      id: 'c' + (++S.cardSeq), kind: kind,
      title: stripExt(p.name) || metaOf(kind).tag, name: p.name || '',
      size: p.size || 0, mime: p.mime || '', dataUrl: p.dataUrl || '',
      at: now()
    };
  }
  function sendPending() {
    if (!S.pending.length) return 0;
    var items = S.pending.slice();
    S.pending = []; S.pendingCollapsed = false;
    renderPending();
    var made = 0;
    items.forEach(function (p) { addCard(cardFromPending(p), { bubble: true }); made++; });
    S.sends++;
    scrollBottom();
    S.lastAct = { type: 'send-pending', count: made, at: now() };
    return made;
  }
  function scrollBottom() {
    try { var b = id('rk871Bubbles'); if (b) b.scrollTop = b.scrollHeight; } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 카드 — 최대 3장 포개기 · 4번째 자동 보관 · 1탭 전체 확대
     ══════════════════════════════════════════════════════════════════════════ */
  function addCard(card, opts) {
    opts = opts || {};
    S.cards[card.id] = card;
    S.cardsOrder.push(card.id);
    S.stack.push(card.id);
    var moved = null;
    if (S.stack.length > MAX_CARDS) {
      var oldId = S.stack.shift();
      moved = S.cards[oldId] || null;
      if (moved) { moved.archivedAt = now(); S.archive.unshift(oldId); S.archivedCount++; }
    }
    S.cardsCreated++;
    if (opts.bubble !== false) addCardBubble(card);
    renderDeck(card.id);
    renderArchive();
    if (moved) {
      updateBadge(true);
      toast('가장 오래된 ' + metaOf(moved.kind).tag + ' 카드를 보관함으로 옮겼어요');
    } else updateBadge(false);
    S.lastAct = { type: 'card-add', id: card.id, kind: card.kind, moved: moved ? moved.id : null, at: now() };
    return card;
  }
  function addCardApi(kind, opts) {
    opts = opts || {};
    kind = META[kind] ? kind : 'doc';
    var c = {
      id: opts.id || ('c' + (++S.cardSeq)), kind: kind,
      title: opts.title || (metaOf(kind).tag + ' ' + (S.cardsCreated + 1)),
      name: opts.name || opts.title || '', size: Number(opts.size || 0), mime: opts.mime || '',
      dataUrl: opts.dataUrl || '', at: now()
    };
    return addCard(c, { bubble: opts.bubble !== false });
  }
  function thumbHtml(card) {
    if (card.dataUrl && card.kind === 'photo') return '<span class="rk875-cbub-thumb"><img src="' + card.dataUrl + '" alt=""></span>';
    if (card.dataUrl && card.kind === 'video') return '<span class="rk875-cbub-thumb"><img src="' + card.dataUrl + '" alt=""></span>';
    return '<span class="rk875-cbub-thumb">' + metaOf(card.kind).icon + '</span>';
  }
  function addCardBubble(card) {
    var b = id('rk871Bubbles'); if (!b) return null;
    var m = metaOf(card.kind);
    var ts = card.at || now();
    var sub = card.size ? (sizeLabel(card.size) + ' · ' + clockLabel(ts)) : clockLabel(ts);
    var row = document.createElement('div');
    row.className = 'rk871-row user rk875-cardrow rk875-k-' + card.kind;
    row.setAttribute('data-id', 'row_' + card.id);
    row.setAttribute('data-role', 'user');
    row.setAttribute('data-cardrow', card.id);
    row.setAttribute('data-text', m.tag + ' ' + card.title);
    row.innerHTML =
      '<div class="rk871-bwrap"><div class="rk871-line">' +
        '<button type="button" class="rk875-cbub" data-card="' + esc(card.id) + '" data-kind="' + esc(card.kind) + '" aria-label="' + esc(m.tag + ' ' + card.title + ' — 탭하면 크게 보기') + '">' +
          thumbHtml(card) +
          '<span class="rk875-cbub-tx"><em>' + esc(m.tag) + '</em><b>' + esc(card.title) + '</b><i>' + esc(sub) + '</i></span>' +
          '<i class="rk875-cbub-go" aria-hidden="true">↗</i>' +
        '</button>' +
        '<span class="rk871-time">' + esc(timeLabel(ts)) + '</span>' +
      '</div><div class="rk871-reacts"></div></div>';
    b.appendChild(row);
    scrollBottom();
    return row;
  }
  function deckSub(c) {
    var bits = [];
    bits.push(metaOf(c.kind).tag);
    if (c.size) bits.push(sizeLabel(c.size));
    bits.push(clockLabel(c.at));
    return bits.join(' · ');
  }
  function sizeClock(c) {
    var bits = [];
    if (c.size) bits.push(sizeLabel(c.size));
    bits.push(clockLabel(c.at));
    return bits.join(' · ');
  }
  function renderDeck(newId) {
    var wrap = id('rk875Deck'), cardsEl = id('rk875Cards'), countEl = id('rk875DeckCount');
    if (!wrap || !cardsEl) return;
    var n = S.stack.length;
    wrap.hidden = n === 0;
    if (!n) { cardsEl.innerHTML = ''; if (countEl) countEl.textContent = '0장'; return; }
    var W = cardsEl.clientWidth || (wrap.clientWidth - 24) || 388;
    var gap = n <= 1 ? 0 : Math.round(Math.max(62, Math.min(84, W * 0.185)));
    var cardW = Math.max(168, W - (n - 1) * gap);
    var h = '';
    S.stack.forEach(function (cid, i) {
      var c = S.cards[cid]; if (!c) return;
      var m = metaOf(c.kind);
      var front = i === n - 1;
      h += '<button type="button" class="rk875-card rk875-k-' + esc(c.kind) + (front ? ' is-front' : '') + (newId === cid ? ' is-new' : '') + '"' +
        ' data-card="' + esc(cid) + '" data-kind="' + esc(c.kind) + '" role="listitem"' +
        ' style="left:' + (i * gap) + 'px;width:' + cardW + 'px;z-index:' + (i + 1) + '"' +
        ' aria-label="' + esc(m.tag + ' ' + c.title + ' — 탭하면 전체 확대') + '">' +
        '<span class="rk875-cside"><span class="rk875-ci">' + (c.dataUrl && c.kind === 'photo' ? '<img src="' + c.dataUrl + '" alt="">' : m.icon) + '</span><span class="rk875-ctag">' + esc(m.tag) + '</span></span>' +
        '<span class="rk875-ctext"><b class="rk875-cname">' + esc(c.title) + '</b><em class="rk875-csub">' + esc(deckSub(c)) + '</em></span>' +
        '</button>';
    });
    cardsEl.innerHTML = h;
    if (countEl) countEl.textContent = n + '장 포개짐 · 탭하면 전체 확대';
  }
  function expandBody(c) {
    var m = metaOf(c.kind);
    if (c.kind === 'photo') {
      if (c.dataUrl) return '<img class="rk875-ximg" src="' + c.dataUrl + '" alt="' + esc(c.title) + '">';
      return '<div class="rk875-ximg-empty">사진 미리보기</div>';
    }
    if (c.kind === 'video') {
      if (c.dataUrl) return '<img class="rk875-ximg" src="' + c.dataUrl + '" alt="' + esc(c.title) + '">';
      return '<div class="rk875-xvideo"><span>▶</span><b>' + esc(c.title) + '</b><em>동영상 미리보기</em></div>';
    }
    var rows;
    if (c.kind === 'cert') {
      rows = [['확인서', '차량 인수·상태 확인 기록'], ['차량', '촬영 4단계 — 전·후·하체·계기판'], ['일시', clockLabel(c.at) + ' · ' + dayLabel(c.at)], ['서명', '전용 사인 창 확인']];
    } else if (c.kind === 'estimate') {
      rows = [['견적서', '표준 요금표 기준 견적'], ['구간', '목감동 → 시흥 (예시)'], ['차종', '승용 견인'], ['비고', '현장 확인 후 최종 확정']];
    } else {
      rows = [['문서', '파일 미리보기'], ['파일명', c.name || c.title], ['크기', sizeLabel(c.size) || '—'], ['보낸 때', timeLabel(c.at) + ' · ' + dayLabel(c.at)]];
    }
    var h = '<div class="rk875-xdoc"><div class="rk875-xdoc-hd">' + esc(m.tag) + ' · ' + esc(c.title) + '</div>';
    rows.forEach(function (r) { h += '<div class="rk875-xrow"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; });
    return h + '</div>';
  }
  function expandCard(cid) {
    var c = S.cards[cid]; if (!c) return false;
    var ex = id('rk875Expand'); if (!ex) return false;
    S.expanding = cid;
    var m = metaOf(c.kind);
    ex.innerHTML =
      '<div class="rk875-xcard rk875-k-' + esc(c.kind) + '" role="dialog" aria-modal="true" aria-label="' + esc(m.tag + ' ' + c.title + ' 크게 보기') + '">' +
        '<div class="rk875-xhd">' +
          '<span class="rk875-xic">' + (c.dataUrl && c.kind === 'photo' ? '<img src="' + c.dataUrl + '" alt="">' : m.icon) + '</span>' +
          '<div class="rk875-xt"><em>' + esc(m.tag) + '</em><b>' + esc(c.title) + '</b><span>' + esc(sizeClock(c)) + '</span></div>' +
          '<button type="button" class="rk875-xx" id="rk875XClose" aria-label="크게 보기 닫기">' + ICO_X + '</button>' +
        '</div>' +
        '<div class="rk875-xbody">' + expandBody(c) + '</div>' +
        '<div class="rk875-xfoot">카드를 다시 탭하면 트레이로 접혀요 · 보관함 ' + S.archive.length + '장</div>' +
      '</div>';
    ex.classList.add('is-on');
    ex.setAttribute('aria-hidden', 'false');
    S.lastAct = { type: 'card-expand', id: cid, kind: c.kind, at: now() };
    return true;
  }
  function collapseCard() {
    var ex = id('rk875Expand'); if (!ex) return false;
    if (!S.expanding && !ex.classList.contains('is-on')) return false;
    var was = S.expanding;
    S.expanding = null;
    ex.classList.remove('is-on');
    ex.innerHTML = '';
    ex.setAttribute('aria-hidden', 'true');
    S.lastAct = { type: 'card-collapse', id: was, at: now() };
    return true;
  }

  /* ── 보관함 — 4번째부터 자동 이동 · 배지 · 꺼내기/삭제 ──────────────────── */
  function updateBadge(bump) {
    var bd = id('rk875ArchBadge'), ab = id('rk871ArchBtn');
    var n = S.archive.length;
    if (bd) {
      bd.textContent = String(n);
      bd.hidden = n === 0;
      if (bump) {
        bd.classList.remove('is-bump');
        try { void bd.offsetWidth; } catch (e) {}
        bd.classList.add('is-bump');
        clearTimeout(S.bumpTimer);
        S.bumpTimer = setTimeout(function () { try { bd.classList.remove('is-bump'); } catch (e) {} }, 460);
      }
    }
    if (ab) ab.setAttribute('aria-label', '보관함 — 보관된 카드 ' + n + '장');
  }
  function renderArchive() {
    var list = id('rk875ArchList'), sub = id('rk875ArchSub');
    if (!list) return;
    var n = S.archive.length;
    if (sub) sub.textContent = n ? (n + '장 · 4번째 카드부터 자동으로 모여요') : '';
    if (!n) {
      list.innerHTML = '<div class="rk875-arch-empty">아직 보관한 카드가 없어요.<br>카드가 4장째 올라오면 가장 오래된 카드가 여기에 모여요.</div>';
      return;
    }
    var h = '';
    S.archive.forEach(function (cid) {
      var c = S.cards[cid]; if (!c) return;
      var m = metaOf(c.kind);
      h += '<div class="rk875-arow rk875-k-' + esc(c.kind) + '" data-card="' + esc(cid) + '">' +
        '<span class="rk875-ci">' + (c.dataUrl && c.kind === 'photo' ? '<img src="' + c.dataUrl + '" alt="">' : m.icon) + '</span>' +
        '<span class="rk875-atx"><b>' + esc(c.title) + '</b><em>' + esc(m.tag) + ' · ' + esc(c.archivedAt ? clockLabel(c.archivedAt) : '') + ' 보관</em></span>' +
        '<span class="rk875-abtns">' +
          '<button type="button" class="rk875-abtn is-restore" data-rk875-restore="' + esc(cid) + '">꺼내기</button>' +
          '<button type="button" class="rk875-abtn" data-rk875-delete="' + esc(cid) + '">삭제</button>' +
        '</span></div>';
    });
    list.innerHTML = h;
  }
  function restoreCard(cid) {
    var i = S.archive.indexOf(cid);
    if (i < 0 || !S.cards[cid]) return false;
    S.archive.splice(i, 1);
    S.restoredCount++;
    var c = S.cards[cid];
    delete c.archivedAt;
    S.stack.push(cid);
    var moved = null;
    if (S.stack.length > MAX_CARDS) {
      var oldId = S.stack.shift();
      moved = S.cards[oldId] || null;
      if (moved) { moved.archivedAt = now(); S.archive.unshift(oldId); S.archivedCount++; }
    }
    renderDeck('');
    renderArchive();
    updateBadge(false);
    S.lastAct = { type: 'card-restore', id: cid, moved: moved ? moved.id : null, at: now() };
    toast(moved ? '보관함에서 꺼냈어요 — 가장 오래된 카드 하나가 다시 보관함으로 갔어요' : '보관함에서 꺼냈어요');
    return true;
  }
  function deleteCard(cid) {
    var i = S.archive.indexOf(cid);
    if (i < 0) return false;
    S.archive.splice(i, 1);
    delete S.cards[cid];
    S.deletedCount++;
    renderArchive();
    updateBadge(false);
    S.lastAct = { type: 'card-delete', id: cid, at: now() };
    toast('보관함에서 삭제했어요');
    return true;
  }
  function toast(msg) {
    var t = id('rk871Toast'); if (!t) return;
    /* 카드 트레이·미리보기 줄이 떠 있으면 토스트가 그 위로 올라간다 */
    var ib = id('rk871InputBar'), dk = id('rk875Deck'), pd = id('rk875Pending');
    var b = (ib ? ib.offsetHeight : 64) + ((dk && !dk.hidden) ? dk.offsetHeight : 0) + ((pd && !pd.hidden) ? pd.offsetHeight : 0) + 14;
    t.style.bottom = b > 110 ? (b + 'px') : '';
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2200);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 실시간 눈/비 — Open-Meteo · Canvas (0KB 외부 자산 없음)
     ══════════════════════════════════════════════════════════════════════════ */
  function wxParam() {
    try {
      var q = new URLSearchParams(location.search);
      var v = (q.get('wx') || '').toLowerCase();
      if (v === 'snow' || v === 'rain' || v === 'clear') return v;
    } catch (e) {}
    return '';
  }
  function classifyWmo(code, snowfall, rain) {
    var cd = Number(code);
    if (WX_SNOW_CODES.indexOf(cd) >= 0 || (snowfall != null && Number(snowfall) > 0)) return 'snow';
    if (WX_RAIN_CODES.indexOf(cd) >= 0 || (rain != null && Number(rain) > 0)) return 'rain';
    return 'clear';
  }
  function setWeather(mode, opts) {
    opts = opts || {};
    var w = S.wx;
    var next = (mode === 'snow' || mode === 'rain') ? mode : 'clear';
    if (w.mode !== next) w.frames = 0;
    w.mode = next;
    if (opts.source != null) w.source = opts.source;
    if (opts.code !== undefined) w.code = opts.code;
    if (opts.temp !== undefined) w.temp = opts.temp;
    if (opts.error !== undefined) w.error = opts.error;
    paintWeather();
    S.lastAct = { type: 'wx', mode: next, source: w.source, code: w.code, at: now() };
    return next;
  }
  function paintWeather() {
    var chat = id('rk871Chat'), cv = id('rk875Wx');
    if (!chat || !cv) return;
    var m = S.wx.mode;
    chat.classList.toggle('rk875-wx-snow', m === 'snow');
    chat.classList.toggle('rk875-wx-rain', m === 'rain');
    if (m === 'clear') {
      stopWx();
      clearCanvas();
      cv.hidden = true;
      S.wx.particles = 0;
      return;
    }
    cv.hidden = false;
    if (roomHidden()) { stopWx(); return; }
    sizeWx(false);
    startWx();
  }
  function clearCanvas() {
    var cv = id('rk875Wx'); if (!cv) return;
    try {
      var g = cv.getContext('2d');
      if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
    } catch (e) {}
  }
  function sizeWx(force) {
    var cv = id('rk875Wx'), chat = id('rk871Chat'); if (!cv || !chat) return false;
    var r = chat.getBoundingClientRect();
    var w = Math.max(120, Math.round(r.width)), h = Math.max(120, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!force && S.wx.cw === w && S.wx.ch === h && S.wx.cdp === dpr && S.wx.seededMode === S.wx.mode) return false;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    S.wx.cw = w; S.wx.ch = h; S.wx.cdp = dpr;
    seedWx();
    return true;
  }
  function seedWx() {
    var w = S.wx.cw || 412, h = S.wx.ch || 800, m = S.wx.mode, ps = [];
    S.wx.seededMode = m;
    S.wx.frames = 0;
    if (m === 'snow') {
      var n = Math.max(18, Math.min(46, Math.round(w / 11)));
      for (var i = 0; i < n; i++) {
        ps.push({
          x: Math.random() * w, y: Math.random() * h,
          r: 1.3 + Math.random() * 2.4, vy: 16 + Math.random() * 30,
          sw: 0.5 + Math.random() * 1.2, ph: Math.random() * Math.PI * 2,
          op: 0.35 + Math.random() * 0.5
        });
      }
    } else if (m === 'rain') {
      var nr = Math.max(26, Math.min(64, Math.round(w / 8)));
      for (var j = 0; j < nr; j++) {
        ps.push({
          x: Math.random() * (w + 80) - 20, y: Math.random() * h,
          len: 11 + Math.random() * 13, vy: 560 + Math.random() * 380,
          op: 0.18 + Math.random() * 0.26
        });
      }
    }
    S.wx.ps = ps;
    S.wx.particles = ps.length;
  }
  function startWx() {
    if (S.wx.mode === 'clear') return;
    var cv = id('rk875Wx'); if (!cv || roomHidden()) return;
    sizeWx(false);
    if (!S.wx.ps.length) seedWx();
    if (!S.wx.raf) {
      S.wx.lastTick = 0;
      S.wx.raf = requestAnimationFrame(wxTick);
    }
  }
  function stopWx() {
    if (S.wx.raf) { try { cancelAnimationFrame(S.wx.raf); } catch (e) {} S.wx.raf = 0; }
    S.wx.lastTick = 0;
  }
  function drawSnow(ctx, ps, w, h, dt) {
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      p.y += p.vy * dt;
      p.ph += dt * 0.9;
      var x = p.x + Math.sin(p.ph) * (4 + p.sw * 6);
      if (p.y > h + 8) { p.y = -8 - Math.random() * 20; p.x = Math.random() * w; }
      /* 은은한 푸른 헤일로 → 흰 눈알 → 옅은 테두리 (흰 창에서도 보이게) */
      ctx.beginPath();
      ctx.fillStyle = 'rgba(96,165,250,' + (p.op * 0.30).toFixed(3) + ')';
      ctx.arc(x, p.y, p.r * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, p.op + 0.25).toFixed(3) + ')';
      ctx.arc(x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(59,130,246,' + (p.op * 0.38).toFixed(3) + ')';
      ctx.lineWidth = 0.7;
      ctx.arc(x, p.y, p.r * 0.92, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function drawRain(ctx, ps, w, h, dt) {
    ctx.lineCap = 'round';
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      p.y += p.vy * dt;
      p.x -= p.vy * 0.14 * dt;
      if (p.y - p.len > h) { p.y = -p.len - Math.random() * 30; p.x = Math.random() * (w + 80); }
      if (p.x < -20) p.x = w + 20;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(59,130,246,' + p.op.toFixed(3) + ')';
      ctx.lineWidth = 1.1;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.len * 0.14, p.y + p.len);
      ctx.stroke();
    }
  }
  function wxTick(ts) {
    S.wx.raf = 0;
    if (S.wx.mode === 'clear' || roomHidden()) return;
    var cv = id('rk875Wx'); if (!cv || cv.hidden) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var t = (ts == null) ? (window.performance && performance.now ? performance.now() : now()) : ts;
    var dt = S.wx.lastTick ? Math.min(0.05, (t - S.wx.lastTick) / 1000) : 0.016;
    S.wx.lastTick = t;
    var w = S.wx.cw, h = S.wx.ch, dpr = S.wx.cdp || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (S.wx.mode === 'snow') drawSnow(ctx, S.wx.ps, w, h, dt);
    else if (S.wx.mode === 'rain') drawRain(ctx, S.wx.ps, w, h, dt);
    S.wx.frames++;
    S.wx.raf = requestAnimationFrame(wxTick);
  }
  function refreshWeather(force) {
    var w = S.wx;
    var forced = wxParam();
    if (forced) {
      w.forced = forced; w.fetchedAt = now(); w.attempts++;
      return Promise.resolve(setWeather(forced, { source: 'forced-url', code: null, temp: null, error: '' }));
    }
    if (!force && w.fetchedAt && w.source === 'open-meteo' && (now() - w.fetchedAt) < 10 * 60 * 1000) {
      paintWeather();
      return Promise.resolve(w.mode);
    }
    w.forced = null;
    w.attempts++;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      w.fetchedAt = now();
      return Promise.resolve(setWeather('clear', { source: 'fallback-nogeo', code: null, temp: null, error: 'no geolocation' }));
    }
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (mode, opts) {
        if (done) return; done = true;
        w.fetchedAt = now();
        resolve(setWeather(mode, opts));
      };
      var guard = setTimeout(function () { finish('clear', { source: 'fallback-timeout', code: null, temp: null, error: 'geo timeout' }); }, 5000);
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (done) { clearTimeout(guard); return; }
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        w.lat = Math.round(lat * 1000) / 1000; w.lon = Math.round(lon * 1000) / 1000;
        var url = WX_API + '?latitude=' + encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lon) +
          '&current=weather_code,temperature_2m,snowfall,rain,precipitation&timezone=Asia%2FSeoul&forecast_days=1';
        fetch(url).then(function (res) {
          if (!res.ok) throw new Error('http ' + res.status);
          return res.json();
        }).then(function (j) {
          clearTimeout(guard);
          var cur = (j && j.current) || {};
          w.raw = { weather_code: cur.weather_code, temperature_2m: cur.temperature_2m, snowfall: cur.snowfall, rain: cur.rain, precipitation: cur.precipitation };
          var mode = classifyWmo(cur.weather_code, cur.snowfall, cur.rain);
          finish(mode, {
            source: 'open-meteo',
            code: cur.weather_code != null ? cur.weather_code : null,
            temp: cur.temperature_2m != null ? cur.temperature_2m : null,
            error: ''
          });
        })['catch'](function (err) {
          clearTimeout(guard);
          finish('clear', { source: 'fallback-fetch', code: null, temp: null, error: String(err && err.message || err) });
        });
      }, function (err) {
        clearTimeout(guard);
        finish('clear', { source: 'fallback-geo', code: null, temp: null, error: String(err && err.message || err) });
      }, { enableHighAccuracy: false, timeout: 4000, maximumAge: 300000 });
    });
  }
  function wxPixelCount() {
    var cv = id('rk875Wx'); if (!cv || !cv.width || cv.hidden) return 0;
    try {
      var g = cv.getContext('2d'); if (!g) return 0;
      var d = g.getImageData(0, 0, cv.width, cv.height).data;
      var n = 0;
      for (var i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
      return n;
    } catch (e) { return -1; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     방 열림/닫힘 연결 · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function onRoomOpen() {
    renderDeck('');
    if (!S.wx.fetchedAt || !wxParam()) {
      if (!S.wx.fetchedAt) refreshWeather(); else paintWeather();
    } else paintWeather();
    if (S.wx.mode !== 'clear') { sizeWx(false); startWx(); }
  }
  function onRoomClose() {
    stopWx();
    closeSheet();
    collapseCard();
  }
  function hookRoom() {
    var r = room();
    if (!r) return false;
    if (!S.enhanced || S.room !== r) {
      enhance(r);
      if (!r.hidden) { S.wasOpen = true; onRoomOpen(); }
    }
    if (!S.roomObs) {
      try {
        S.roomObs = new MutationObserver(function () {
          var rr = room(); if (!rr) return;
          if (rr.hidden) { if (S.wasOpen) onRoomClose(); S.wasOpen = false; }
          else if (!S.wasOpen) { S.wasOpen = true; onRoomOpen(); }
        });
        S.roomObs.observe(r, { attributes: true, attributeFilter: ['hidden'] });
      } catch (e) {}
    }
    return true;
  }
  function init() {
    try {
      var mo = new MutationObserver(function () { hookRoom(); });
      mo.observe(document.body, { childList: true });
    } catch (e0) {}
    hookRoom();
    setInterval(function () { if (!S.enhanced) hookRoom(); }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══════════════════════════════════════════════════════════════════════════
     검증 API
     ══════════════════════════════════════════════════════════════════════════ */
  function state() {
    var r = room();
    var cv = id('rk875Wx'), chat = id('rk871Chat');
    var bd = id('rk875ArchBadge'), ab = id('rk871ArchBtn');
    var wrap = id('rk875Deck');
    var cards = wrap ? Array.prototype.slice.call(wrap.querySelectorAll('.rk875-card')) : [];
    var pb = id('rk875Plus');
    var pbr = pb ? pb.getBoundingClientRect() : null;
    var items = [];
    try { items = S.pending.map(function (p) { return { id: p.id, cat: p.cat, name: p.name, size: p.size, hasData: !!p.dataUrl }; }); } catch (e) {}
    return {
      version: VERSION, enhanced: S.enhanced, roomOpen: !!(r && !r.hidden),
      sheetOpen: S.sheetOpen, pending: items, pendingCount: S.pending.length, pendingCollapsed: S.pendingCollapsed,
      stack: S.stack.slice(), archive: S.archive.slice(), cardIds: Object.keys(S.cards), expanding: S.expanding,
      counts: { cardsCreated: S.cardsCreated, archived: S.archivedCount, restored: S.restoredCount, deleted: S.deletedCount, sends: S.sends },
      badge: bd ? { hidden: bd.hidden, text: bd.textContent, cls: bd.className } : null,
      archAria: ab ? ab.getAttribute('aria-label') : '',
      deck: {
        hidden: wrap ? wrap.hidden : true, n: cards.length,
        countText: (id('rk875DeckCount') || {}).textContent || '',
        cards: cards.map(function (c) {
          var rr = c.getBoundingClientRect();
          return { id: c.getAttribute('data-card'), kind: c.getAttribute('data-kind'), front: c.classList.contains('is-front'),
            l: Math.round(rr.left), t: Math.round(rr.top), r: Math.round(rr.right), b: Math.round(rr.bottom), w: Math.round(rr.width), h: Math.round(rr.height),
            title: (c.querySelector('.rk875-cname') || {}).textContent || '' };
        })
      },
      plus: pb && pbr ? { l: Math.round(pbr.left), t: Math.round(pbr.top), w: Math.round(pbr.width), h: Math.round(pbr.height), open: pb.classList.contains('is-open') } : null,
      wx: (function () {
        var w = S.wx;
        return { mode: w.mode, source: w.source, code: w.code, temp: w.temp, forced: w.forced, fetchedAt: w.fetchedAt, attempts: w.attempts,
          error: w.error, particles: w.particles, frames: w.frames, cw: w.cw, ch: w.ch, raf: !!w.raf, lat: w.lat, lon: w.lon, raw: w.raw,
          canvasHidden: cv ? cv.hidden : null, canvasW: cv ? cv.width : 0, canvasH: cv ? cv.height : 0,
          chatCls: chat ? chat.className : '' };
      })(),
      lastAct: S.lastAct
    };
  }

  window.__rk875 = {
    version: VERSION, MAX_CARDS: MAX_CARDS,
    state: state,
    openSheet: openSheet, closeSheet: closeSheet,
    addPending: addPending, removePending: removePending, clearPending: clearPending, sendPending: sendPending,
    addCard: addCardApi, expandCard: expandCard, collapseCard: collapseCard,
    restoreCard: restoreCard, deleteCard: deleteCard,
    openArchive: function () { var b = id('rk871ArchBtn'); if (b) b.click(); },
    setWeather: setWeather, refreshWeather: refreshWeather, wxPixelCount: wxPixelCount,
    classifyWmo: classifyWmo
  };
})();
