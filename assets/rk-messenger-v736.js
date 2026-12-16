/* ══════════════════════════════════════════════════════════════════════════
   v736 — 레키 메신저 (텔레그램형 공지 채널 · 실시간 대화방 · 자동 폭파 비밀방)
     · 공지 채널 3곳(렉카연대 전체 공지 / 긴급 도로·출동 소식 / 정회원 전용 공지)
       — 4984 관리자만 글쓰기, 나머지는 읽고 반응 7종(좋아요·긴급·하트·박수·감사·불꽃·체크) + 조회수
     · 실시간 대화방 — 글 · 사진 · 내 위치 · 음성메모 · 6자리 코드 초대
     · 자동 폭파 비밀방 — 10분 / 1시간 / 24시간 타이머, 남은 시간 카운트다운,
       만료되면 서버(KV)와 화면에서 대화·사진이 함께 사라진다
     · 방 안에서 /요금 · /CCTV · /견적 · /숏폼 을 치면 레키가 결과 카드를 바로 띄운다
     · 틱톡형 숏폼과 연결 — rk:share-short-to-messenger 이벤트 · rkMessenger.sharekShort(item)
     · 말로 "메신저 열어" · "비밀방 만들어" · "공지 채널" → 바로 열린다
   이모지 금지 규칙 — 화면 틀(아이콘·버튼)은 앱의 SVG 아이콘(#i-...)만 쓴다.
   (반응 이모지 7종은 사장님이 정한 «대화 내용»이라 그대로 둔다 — EMO 줄에 ui-allow-emoji)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMsg736) return;
  window.__rkMsg736 = 1;

  var V = 'v736';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/messenger';
  var K_ME = 'rk_msg_me_v736';
  var K_MY = 'rk_msg_myrooms_v736';
  var K_LAST = 'rk_msg_last_v736';
  var EMO = ['👍', '🚨', '❤️', '👏', '🙏', '🔥', '✅'];   /* ui-allow-emoji — 사장님 지정 반응 7종(대화 내용) */
  var TIMERS = [{ m: 10, t: '10분' }, { m: 60, t: '1시간' }, { m: 1440, t: '24시간' }];
  var MAX_IMG = 86000;               /* 서버(Durable Object) 한 값 128KiB 안쪽 — 사진·음성 상한 */
  var POLL_MS = 4000;

  var S = {
    open: false, view: 'list', ch: null, msgs: [], since: 0,
    notice: [], rooms: [], my: [], busy: false,
    poll: 0, expT: 0, expAt: 0, reactFor: 0,
    attach: 0, rec: null, recAt: 0, recT: 0, recChunks: [],
    pick: null, modal: '', lastSent: 0, sending: false, recSend: false, afterName: null, newMins: 0, noticeTo: '', lastCode: ''
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ico(id, w) {
    var z = w || 15;
    return '<svg class="rkmg-i" width="' + z + '" height="' + z + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }
  function toast(m) {
    try { if (typeof window.setToast === 'function') { window.setToast(m); return; } } catch (e) {}
    try { if (typeof window.rkToast === 'function') { window.rkToast(m); return; } } catch (e2) {}
    var el = $('rkmg-toast');
    if (!el) return;
    el.textContent = String(m || '');
    el.hidden = false;
    clearTimeout(el.__t);
    el.__t = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function say(t) { try { if (typeof window.speak === 'function') window.speak(t, 'ko-KR'); } catch (e) {} }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(ts) { var d = new Date(Number(ts) || Date.now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function won(n) { n = Math.round(Number(n) || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function left(ms) {
    var s = Math.max(0, Math.floor(Number(ms) / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(ss);
    return pad2(m) + ':' + pad2(ss);
  }
  function isAdmin() { try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; } }

  /* ── 나(기기) 정보 ──────────────────────────────────────────────── */
  var ME = lsGet(K_ME, null);
  if (!ME || !ME.mid) {
    ME = {
      mid: 'm' + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 8),
      name: ''
    };
    lsSet(K_ME, ME);
  }
  function saveMe() { lsSet(K_ME, ME); }
  function myName() { return String(ME.name || '').trim(); }

  /* ── 서버 ──────────────────────────────────────────────────────── */
  function api(path, opt) {
    return fetch(API + path, {
      cache: 'no-store',
      method: (opt && opt.method) || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opt && opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) { return r.json(); })['catch'](function () { return { ok: false, error: 'network' }; });
  }
  function apiPost(path, body) { return api(path, { method: 'POST', body: body || {} }); }

  /* ── 화면 틀 ──────────────────────────────────────────────────── */
  function build() {
    if ($('rkmsg')) return;
    var el = document.createElement('section');
    el.id = 'rkmsg';
    el.className = 'rkmg';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '레키 메신저 — 공지 채널 · 대화방 · 비밀방');
    el.innerHTML =
      '<div class="rkmg-shell" role="document">'
      + '<header class="rkmg-hd">'
      +   '<button type="button" class="rkmg-hbtn" id="rkmg-back" aria-label="뒤로">' + ico('i-exit', 15) + '</button>'
      +   '<div class="rkmg-htx"><b id="rkmg-ttl">레키 메신저</b><i id="rkmg-sub">공지 채널 · 대화방 · 비밀방</i></div>'
      +   '<button type="button" class="rkmg-hbtn" id="rkmg-new" aria-label="새 방">' + ico('i-plus', 15) + '</button>'
      +   '<button type="button" class="rkmg-hbtn" id="rkmg-close" aria-label="닫기">' + ico('i-x', 16) + '</button>'
      + '</header>'
      + '<div class="rkmg-main">'
      +   '<div class="rkmg-list" id="rkmg-list"></div>'
      +   '<div class="rkmg-chat" id="rkmg-chat" hidden>'
      +     '<div class="rkmg-exp" id="rkmg-exp" hidden>' + ico('i-clock', 13) + '<b id="rkmg-exp-t">자동 폭파</b><span id="rkmg-exp-l"></span></div>'
      +     '<div class="rkmg-msgs" id="rkmg-msgs" aria-live="polite"></div>'
      +     '<div class="rkmg-typ" id="rkmg-typ" hidden>' + ico('i-chat', 12) + ' 레키가 방을 확인하고 있어요</div>'
      +   '</div>'
      + '</div>'
      + '<footer class="rkmg-ft" id="rkmg-ft" hidden>'
      +   '<div class="rkmg-plus" id="rkmg-plus" hidden>'
      +     '<button type="button" data-a="cam">' + ico('i-camera', 17) + '<span>카메라</span></button>'
      +     '<button type="button" data-a="pic">' + ico('i-image', 17) + '<span>사진</span></button>'
      +     '<button type="button" data-a="loc">' + ico('i-pin', 17) + '<span>내 위치</span></button>'
      +     '<button type="button" data-a="voice">' + ico('i-mic', 17) + '<span>음성메모</span></button>'
      +     '<button type="button" data-a="short">' + ico('i-film', 17) + '<span>숏폼 불러오기</span></button>'
      +     '<button type="button" data-a="timer">' + ico('i-clock', 17) + '<span>폭파 타이머</span></button>'
      +   '</div>'
      +   '<div class="rkmg-bar">'
      +     '<button type="button" class="rkmg-plusbtn" id="rkmg-plusbtn" aria-label="첨부">' + ico('i-plus', 18) + '</button>'
      +     '<div class="rkmg-inwrap">'
      +       '<input id="rkmg-in" type="text" maxlength="1000" autocomplete="off" enterkeyhint="send" placeholder="메시지 · /요금 /CCTV /견적 /숏폼">'
      +     '</div>'
      +     '<button type="button" class="rkmg-micbtn" id="rkmg-micbtn" aria-label="음성메모 녹음">' + ico('i-mic', 18) + '</button>'
      +     '<button type="button" class="rkmg-sendbtn" id="rkmg-sendbtn" aria-label="보내기">' + ico('i-send', 17) + '</button>'
      +   '</div>'
      +   '<div class="rkmg-rec" id="rkmg-rec" hidden><i></i><b id="rkmg-rec-t">0:00</b><span>녹음 중 — 다시 누르면 보냅니다</span></div>'
      + '</footer>'
      + '<div class="rkmg-modal" id="rkmg-modal" hidden></div>'
      + '<div class="rkmg-viewer" id="rkmg-viewer" hidden></div>'
      + '<div class="rkmg-toast" id="rkmg-toast" hidden></div>'
      + '<input type="file" id="rkmg-file" accept="image/*" hidden>'
      + '<input type="file" id="rkmg-cam" accept="image/*" capture="environment" hidden>'
      + '</div>';
    document.body.appendChild(el);

    $('rkmg-close').addEventListener('click', close);
    $('rkmg-back').addEventListener('click', function (ev) { ev.preventDefault(); back(); });
    $('rkmg-new').addEventListener('click', function (ev) { ev.preventDefault(); modalNew(); });
    $('rkmg-plusbtn').addEventListener('click', function (ev) {
      ev.preventDefault();
      S.attach = !S.attach;
      $('rkmg-plus').hidden = !S.attach;
      this.classList.toggle('on', S.attach);
    });
    $('rkmg-plus').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button[data-a]') : null;
      if (!b) return;
      ev.preventDefault();
      var a = b.getAttribute('data-a');
      S.attach = 0; $('rkmg-plus').hidden = true; $('rkmg-plusbtn').classList.remove('on');
      if (a === 'pic') pickPhoto(false);
      else if (a === 'cam') pickPhoto(true);
      else if (a === 'loc') sendLoc();
      else if (a === 'voice') toggleRec();
      else if (a === 'short') botShort(true);
      else if (a === 'timer') modalTimer();
    });
    $('rkmg-sendbtn').addEventListener('click', function (ev) { ev.preventDefault(); sendInput(); });
    $('rkmg-in').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); sendInput(); }
    });
    $('rkmg-micbtn').addEventListener('click', function (ev) { ev.preventDefault(); toggleRec(); });
    $('rkmg-file').addEventListener('change', function () { onPick(this, false); });
    $('rkmg-cam').addEventListener('change', function () { onPick(this, true); });
    $('rkmg-list').addEventListener('click', onListClick);
    $('rkmg-msgs').addEventListener('click', onMsgClick);
    $('rkmg-modal').addEventListener('click', onModalClick);
    $('rkmg-viewer').addEventListener('click', function () { this.hidden = true; this.innerHTML = ''; });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && S.open) { if (!$('rkmg-viewer').hidden) { $('rkmg-viewer').hidden = true; return; } close(); }
    });
  }

  /* ── 열기 / 닫기 ───────────────────────────────────────────────── */
  function open(opt) {
    opt = opt || {};
    build();
    try { if (typeof window.rkCloseOtherSheets === 'function') window.rkCloseOtherSheets(''); } catch (e) {}
    try { if (typeof window.rkCloseWindowsNow === 'function' && opt.fresh) window.rkCloseWindowsNow(false); } catch (e2) {}
    var el = $('rkmsg');
    el.hidden = false;
    S.open = true;
    document.body.classList.add('rkmg-open');
    if (opt.c) { openCh(opt.c); loadList(); }
    else { showList(); loadList(); }
    if (opt.share) { S.pick = opt.share; }
  }
  function close() {
    var el = $('rkmsg');
    if (el) el.hidden = true;
    S.open = false;
    document.body.classList.remove('rkmg-open');
    stopPoll();
    stopExp();
    if ($('rkmg-viewer')) { $('rkmg-viewer').hidden = true; $('rkmg-viewer').innerHTML = ''; }
    if ($('rkmg-modal')) { $('rkmg-modal').hidden = true; $('rkmg-modal').innerHTML = ''; S.modal = ''; }
    try { if (S.rec) stopRec(true); } catch (e) {}
  }
  function showList() {
    S.view = 'list';
    if ($('rkmg-chat')) $('rkmg-chat').hidden = true;
    if ($('rkmg-ft')) $('rkmg-ft').hidden = true;
    if ($('rkmg-list')) $('rkmg-list').hidden = false;
    setChat(false);
    if ($('rkmg-back')) $('rkmg-back').style.visibility = 'hidden';
    setHead('레키 메신저', '공지 채널 · 대화방 · 비밀방');
    stopPoll(); stopExp();
  }
  function setChat(on) {
    var el = $('rkmsg');
    var sh = el && el.querySelector('.rkmg-shell');
    if (sh) sh.classList.toggle('inchat', !!on);
  }
  function setHead(t, s) {
    if ($('rkmg-ttl')) $('rkmg-ttl').textContent = t || '레키 메신저';
    if ($('rkmg-sub')) $('rkmg-sub').textContent = s || '';
  }
  function back() {
    if (S.view === 'chat') { showList(); loadList(); }
    else close();
  }

  /* ── 목록 ─────────────────────────────────────────────────────── */
  function loadList() {
    if (!S.open) return Promise.resolve();
    setListMsg('불러오는 중…');
    return api('/list?mid=' + encodeURIComponent(ME.mid)).then(function (j) {
      if (!j || !j.ok) { setListMsg('목록을 받지 못했어요 — 잠시 뒤 다시 열어 주세요.'); return; }
      S.notice = j.notice || [];
      S.rooms = j.rooms || [];
      loadMyRooms();
      paintList();
    });
  }
  function setListMsg(t) {
    var el = $('rkmg-list');
    if (el) el.innerHTML = '<div class="rkmg-empty">' + esc(t) + '</div>';
  }
  function loadMyRooms() {
    var ids = lsGet(K_MY, []);
    if (!Array.isArray(ids) || !ids.length) { S.my = []; return; }
    S.my = ids.slice(0, 8).map(function (x) { return { id: x.id || x, title: x.title || '비밀방', exp: x.exp || 0 }; });
  }
  function rememberRoom(b) {
    var ids = lsGet(K_MY, []);
    if (!Array.isArray(ids)) ids = [];
    ids = ids.map(function (x) { return typeof x === 'string' ? { id: x, title: '비밀방' } : x; });
    ids = ids.filter(function (x) { return x && x.id !== b.id; });
    ids.unshift({ id: b.id, title: b.title || '비밀방', exp: b.exp || 0 });
    lsSet(K_MY, ids.slice(0, 8));
    loadMyRooms();
  }
  function rowOf(b, opt) {
    opt = opt || {};
    var badge = '';
    if (b.kind === 'notice') badge = '<em class="rkmg-bd">' + ico('i-mega', 11) + '공지</em>';
    else if (b.exp) badge = '<em class="rkmg-bd sec">' + ico('i-lock', 11) + '자동 폭파</em>';
    else badge = '<em class="rkmg-bd room">' + ico('i-chat', 11) + '대화방</em>';
    var last = b.last ? ((b.last.name ? b.last.name + ' · ' : '') + b.last.text) : (opt.hint || '아직 글이 없습니다');
    var meta = '';
    if (b.kind === 'notice') meta = '조회 ' + (b.view || 0) + ' · 글 ' + (b.n || 0);
    else if (b.exp) meta = '남은 ' + left(Math.max(0, (b.exp || 0) - Date.now())) + ' · 글 ' + (b.n || 0);
    else meta = '글 ' + (b.n || 0);
    return '<button type="button" class="rkmg-row" data-c="' + esc(b.id) + '">'
      + '<span class="rkmg-av ' + esc(b.kind) + '">' + ico(b.kind === 'notice' ? 'i-mega' : (b.exp ? 'i-lock' : 'i-chat'), 16) + '</span>'
      + '<span class="rkmg-rtx"><span class="rkmg-r1">' + badge + '<b>' + esc(b.title) + '</b>'
      +   (b.lastTs ? '<i>' + hhmm(b.lastTs) + '</i>' : '') + '</span>'
      +   '<span class="rkmg-r2">' + esc(String(last).slice(0, 46)) + '</span>'
      +   '<span class="rkmg-r3">' + esc(meta) + '</span></span>'
      + '</button>';
  }
  function paintList() {
    var h = '';
    if (S.pick) {
      h += '<div class="rkmg-pick"><b>' + ico('i-film', 14) + ' 숏폼을 어느 방으로 보낼까요?</b>'
        + '<span>' + esc(String(S.pick.title || '숏폼 영상').slice(0, 40)) + '</span>'
        + '<button type="button" class="rkmg-mini" data-act="pick-cancel">그만두기</button></div>';
    } else {
      var inb = readInbox();
      if (inb.length) {
        var head = inb[0];
        h += '<div class="rkmg-pick inbox"><b>' + ico('i-film', 14) + ' 숏폼에서 보낸 카드 ' + inb.length + '개</b>'
          + '<span>' + esc(String(head.t || head.title || '숏폼 영상').slice(0, 40)) + ' — 보낼 방을 고르면 그 방으로 갑니다</span>'
          + '<button type="button" class="rkmg-mini" data-act="pick-inbox">방 고르기</button></div>';
      }
    }
    h += '<div class="rkmg-sec">' + ico('i-mega', 13) + ' 공지 채널<span>대표님만 씁니다</span></div>';
    S.notice.forEach(function (b) { h += rowOf(b, { hint: '아직 공지가 없습니다' }); });
    h += '<div class="rkmg-sec">' + ico('i-chat', 13) + ' 대화방<span>6자리 코드로 초대</span></div>';
    if (S.rooms.length) S.rooms.forEach(function (b) { h += rowOf(b); });
    else h += '<div class="rkmg-empty sm">아직 공개 대화방이 없어요 — [+ ]로 만들어 보세요.</div>';
    if (S.my.length) {
      h += '<div class="rkmg-sec">' + ico('i-lock', 13) + ' 내 비밀방<span>자동 폭파</span></div>';
      S.my.forEach(function (b) { h += rowOf({ id: b.id, kind: 'secret', title: b.title, exp: b.exp || 0, n: 0, view: 0, last: null, lastTs: 0 }, { hint: '코드로 이어서 들어가기' }); });
    }
    h += '<div class="rkmg-acts">'
      + '<button type="button" data-act="new-secret">' + ico('i-lock', 14) + ' 비밀방 만들기</button>'
      + '<button type="button" data-act="join">' + ico('i-key', 14) + ' 코드로 들어가기</button>'
      + '</div>';
    $('rkmg-list').innerHTML = h;
  }
  function onListClick(ev) {
    var row = ev.target && ev.target.closest ? ev.target.closest('.rkmg-row') : null;
    if (row) {
      ev.preventDefault();
      var c = row.getAttribute('data-c');
      if (S.pick) { shareInto(c); return; }
      openCh(c);
      return;
    }
    var act = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!act) return;
    ev.preventDefault();
    var a = act.getAttribute('data-act');
    if (a === 'new-secret') modalNew();
    else if (a === 'join') modalJoin();
    else if (a === 'pick-cancel') { S.pick = null; paintList(); }
    else if (a === 'pick-inbox') {
      var inb2 = readInbox();
      if (!inb2.length) { paintList(); return; }
      S.pick = normShort(inb2[0]);
      S.pick.ts = inb2[0].ts;
      paintList();
    }
  }

  /* ── 방 열기 / 폴링 ───────────────────────────────────────────── */
  function openCh(c, opt) {
    opt = opt || {};
    if (!c) return;
    S.ch = { id: c, kind: '', title: '대화방', sub: '', exp: 0, view: 0 };
    S.msgs = [];
    S.since = 0;
    S.reactFor = 0;
    S.view = 'chat';
    $('rkmg-list').hidden = false;
    setChat(true);
    $('rkmg-chat').hidden = false;
    $('rkmg-ft').hidden = false;
    $('rkmg-back').style.visibility = 'visible';
    $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">불러오는 중…</div>';
    setHead('대화방', '연결 중');
    lsSet(K_LAST, c);
    var notice = c.indexOf('n-') === 0;
    return api('/ch?c=' + encodeURIComponent(c) + '&since=0&mid=' + encodeURIComponent(ME.mid)
      + (notice && !opt.noSeen ? '&seen=1' : '')).then(function (j) {
      if (!j || !j.ok) {
        if (j && j.error === 'not_found') {
          $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">이 방은 없어졌어요 — 자동 폭파되었거나 닫혔습니다.</div>';
          forgetRoom(c);
        } else {
          $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">방을 열지 못했어요 — 잠시 뒤 다시 눌러 주세요.</div>';
        }
        return;
      }
      if (j.ch && j.ch.gone) {
        $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">' + ico('i-clock', 16) + ' 자동 폭파된 방입니다 — 대화와 사진이 모두 사라졌습니다.</div>';
        forgetRoom(c);
        return;
      }
      S.ch = j.ch || S.ch;
      S.ch.view = (j.ch && j.ch.view) || 0;
      S.msgs = (j.msgs || []).slice();
      S.since = S.msgs.length ? S.msgs[S.msgs.length - 1].i : 0;
      paintCh();
      paintMsgs();
      startPoll();
      timerSync(j.expLeft, j.ch && j.ch.exp);
    });
  }
  function paintCh() {
    var ch = S.ch || {};
    var sub = ch.kind === 'notice' ? ('공지 채널' + (ch.view ? ' · 조회 ' + ch.view : '')) : (ch.sub || '대화방');
    if (ch.exp) sub = ch.sub || '자동 폭파';
    setHead(ch.title || '대화방', sub);
    var isNotice = ch.kind === 'notice';
    $('rkmg-ft').hidden = isNotice && !isAdmin();
    if (isNotice) {
      var inEl = $('rkmg-in');
      if (inEl) inEl.placeholder = isAdmin() ? '공지 쓰기 — 한 줄 제목 뒤에 내용을 이어 써도 됩니다' : '공지 채널은 읽기 전용입니다';
    } else {
      var in2 = $('rkmg-in');
      if (in2) in2.placeholder = '메시지 · /요금 /CCTV /견적 /숏폼';
    }
    var nb = $('rkmg-new');
    if (nb) nb.style.display = ch.kind === 'notice' ? 'none' : '';
  }
  function timerSync(expLeft, exp) {
    stopExp();
    if (!exp) { $('rkmg-exp').hidden = true; S.expAt = 0; return; }
    S.expAt = Date.now() + Math.max(0, Number(expLeft) || 0);
    $('rkmg-exp').hidden = false;
    tickExp();
    S.expT = setInterval(tickExp, 1000);
  }
  function tickExp() {
    if (!S.expAt) return;
    var ms = S.expAt - Date.now();
    if ($('rkmg-exp-l')) $('rkmg-exp-l').textContent = left(ms);
    if (ms <= 0) {
      stopExp();
      var room = S.ch ? S.ch.id : '';
      S.ch = null;
      S.msgs = [];
      $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">' + ico('i-clock', 16) + ' 자동 폭파되었습니다 — 대화와 사진이 모두 사라졌습니다.</div>';
      $('rkmg-ft').hidden = true;
      $('rkmg-exp').hidden = true;
      if (room) forgetRoom(room);
      toast('자동 폭파 — 대화·사진이 모두 사라졌습니다.');
      say('비밀방이 폭파되었습니다. 대화와 사진이 모두 사라졌습니다.');
    }
  }
  function stopExp() { if (S.expT) { clearInterval(S.expT); S.expT = 0; } }
  function forgetRoom(c) {
    var ids = lsGet(K_MY, []);
    if (!Array.isArray(ids)) return;
    ids = ids.filter(function (x) { return (typeof x === 'string' ? x : x.id) !== c; });
    lsSet(K_MY, ids);
    loadMyRooms();
  }
  function startPoll() {
    stopPoll();
    S.poll = setInterval(function () {
      if (!S.open || S.view !== 'chat' || !S.ch || document.hidden) return;
      if (!S.expAt) { } /* 만료된 방은 서버가 알려 준다 */
      api('/ch?c=' + encodeURIComponent(S.ch.id) + '&since=' + S.since + '&mid=' + encodeURIComponent(ME.mid)).then(function (j) {
        if (!j || !j.ok) return;
        if (j.ch && j.ch.gone) {
          $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">' + ico('i-clock', 16) + ' 자동 폭파된 방입니다 — 대화와 사진이 모두 사라졌습니다.</div>';
          forgetRoom(S.ch.id);
          S.ch = null;
          $('rkmg-ft').hidden = true;
          stopPoll();
          return;
        }
        if (j.ch) { S.ch.kind = j.ch.kind; S.ch.exp = j.ch.exp; S.ch.view = j.ch.view; S.ch.n = j.ch.n; paintCh(); }
        var add = j.msgs || [];
        if (add.length) {
          var atBottom = nearBottom();
          add.forEach(function (m) { S.msgs.push(m); });
          S.since = S.msgs[S.msgs.length - 1].i;
          paintMsgs();
          if (atBottom) scrollBottom();
          if (j.ch && j.ch.exp && !S.expT) timerSync(j.expLeft, j.ch.exp);
        }
      });
    }, POLL_MS);
  }
  function stopPoll() { if (S.poll) { clearInterval(S.poll); S.poll = 0; } }
  function nearBottom() {
    var el = $('rkmg-msgs');
    if (!el) return true;
    return (el.scrollHeight - el.scrollTop - el.clientHeight) < 120;
  }
  function scrollBottom() {
    var el = $('rkmg-msgs');
    if (el) el.scrollTop = el.scrollHeight;
  }

  /* ── 메시지 그리기 ─────────────────────────────────────────────── */
  function cardHtml(c, mine) {
    if (!c) return '';
    var h = '<div class="rkmg-card' + (c.t ? ' t-' + esc(c.t) : '') + '">';
    if (c.t === 'short' && c.thumb) {
      h += '<img class="rkmg-thumb" src="' + esc(c.thumb) + '" alt="숏폼 미리보기" loading="lazy">';
    }
    h += '<b>' + esc(c.title || '카드') + '</b>';
    if (c.sub) h += '<i>' + esc(c.sub) + '</i>';
    if (c.lines && c.lines.length) {
      h += '<ul>' + c.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    }
    if (c.btn) h += '<button type="button" class="rkmg-cbtn" data-card="' + esc(c.t || '') + '" data-sid="' + esc(c.sid || '') + '" data-u="' + esc(c.u || '') + '">' + esc(c.btn) + '</button>';
    h += '</div>';
    return h;
  }
  function msgHtml(m, prev) {
    var mine = m.mid === ME.mid;
    if (m.k === 'notice') {
      return '<div class="rkmg-note" data-i="' + m.i + '">'
        + '<div class="rkmg-note-hd">' + ico('i-mega', 13) + '<b>' + esc((m.card && m.card.title) || '공지') + '</b>'
        + '<i>' + hhmm(m.ts) + '</i></div>'
        + (m.card && m.card.lines && m.card.lines.length ? m.card.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') : '')
        + ((m.card && m.card.sub) ? '<p class="sm">' + esc(m.card.sub) + '</p>' : '')
        + reactChips(m)
        + '</div>';
    }
    var showName = !mine && (!prev || prev.mid !== m.mid || (m.ts - prev.ts) > 180000);
    var h = '<div class="rkmg-m' + (mine ? ' mine' : '') + '" data-i="' + m.i + '">';
    if (showName) h += '<span class="rkmg-nm">' + esc(m.name || '회원') + '</span>';
    h += '<div class="rkmg-b">';
    if (m.k === 'img' && m.att && m.att.d) {
      h += '<img class="rkmg-img" src="' + esc(m.att.d) + '" alt="사진" data-view="1">';
      if (m.text) h += '<span class="rkmg-tx">' + esc(m.text) + '</span>';
    } else if (m.k === 'voice' && m.att && m.att.d) {
      h += '<audio class="rkmg-au" controls preload="metadata" src="' + esc(m.att.d) + '"></audio>';
      h += '<span class="rkmg-tx sm">음성메모' + (m.att.dur ? ' · ' + m.att.dur + '초' : '') + '</span>';
    } else if (m.k === 'loc' && m.card) {
      h += '<div class="rkmg-loc">' + ico('i-pin', 14) + '<b>' + esc(m.card.title || '내 위치') + '</b>'
        + (m.card.lines || []).map(function (l) { return '<i>' + esc(l) + '</i>'; }).join('')
        + (m.card.u ? '<a href="' + esc(m.card.u) + '" target="_blank" rel="noopener">지도로 보기</a>' : '')
        + '</div>';
      if (m.text) h += '<span class="rkmg-tx sm">' + esc(m.text) + '</span>';
    } else if (m.k === 'card') {
      h += cardHtml(m.card, mine);
      if (m.text) h += '<span class="rkmg-tx sm">' + esc(m.text) + '</span>';
    } else {
      h += '<span class="rkmg-tx">' + linkify(m.text) + '</span>';
    }
    h += '<i class="rkmg-tmi">' + hhmm(m.ts) + '</i></div>';
    h += reactChips(m);
    h += '</div>';
    return h;
  }
  function linkify(t) {
    var s = esc(t);
    s = s.replace(/((?:https?:\/\/|www\.)[^\s<]+)/g, function (u) {
      var href = u.indexOf('http') === 0 ? u : ('https://' + u);
      return '<a href="' + href + '" target="_blank" rel="noopener">' + u + '</a>';
    });
    return s.replace(/\n/g, '<br>');
  }
  function reactChips(m) {
    var re = m.re || {};
    var keys = Object.keys(re).filter(function (k) { return re[k] && re[k].length; });
    var h = '<span class="rkmg-re">';
    if (keys.length) {
      keys.forEach(function (k) {
        h += '<button type="button" class="chip' + (re[k].indexOf(ME.mid) >= 0 ? ' on' : '') + '" data-emo="' + esc(k) + '">'
          + k + '<i>' + re[k].length + '</i></button>';
      });
    }
    if (S.reactFor === m.i) {
      h += '<span class="rkmg-rebar">' + EMO.map(function (e) {
        return '<button type="button" data-emo="' + esc(e) + '">' + e + '</button>';
      }).join('') + '</span>';
    }
    h += '</span>';
    return h;
  }
  function paintMsgs() {
    var el = $('rkmg-msgs');
    if (!el) return;
    if (!S.msgs.length) {
      el.innerHTML = '<div class="rkmg-empty">' + ico('i-chat', 16)
        + (S.ch && S.ch.kind === 'notice'
          ? ' 아직 공지가 없습니다.'
          : ' 첫 메시지를 보내 보세요.<br><span class="sm">/요금 · /CCTV · /견적 · /숏폼 을 치면 레키가 바로 띄워 줍니다.</span>') + '</div>';
      return;
    }
    var h = '', prev = null;
    for (var i = 0; i < S.msgs.length; i++) {
      h += msgHtml(S.msgs[i], prev);
      prev = S.msgs[i];
    }
    if (S.ch && S.ch.kind === 'notice') {
      h += '<div class="rkmg-vw">' + ico('i-eye', 12) + ' 조회 ' + (S.ch.view || 0) + ' · 글 ' + S.msgs.length + '</div>';
    }
    el.innerHTML = h;
  }
  function onMsgClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var chip = t.closest('button[data-emo]');
    if (chip) { ev.preventDefault(); react(Number(chip.closest('[data-i]') ? chip.closest('[data-i]').getAttribute('data-i') : 0), chip.getAttribute('data-emo')); return; }
    var cb = t.closest('button[data-card]');
    if (cb) { ev.preventDefault(); cardAct(cb.getAttribute('data-card'), cb.getAttribute('data-sid'), cb.getAttribute('data-u')); return; }
    var img = t.closest('img[data-view]');
    if (img) {
      ev.preventDefault();
      var v = $('rkmg-viewer');
      v.innerHTML = '<img src="' + esc(img.getAttribute('src')) + '" alt="사진 크게 보기">';
      v.hidden = false;
      return;
    }
    var bub = t.closest('.rkmg-m, .rkmg-note');
    if (bub) {
      ev.preventDefault();
      var i = Number(bub.getAttribute('data-i')) || 0;
      S.reactFor = (S.reactFor === i) ? 0 : i;
      paintMsgs();
    }
  }
  function react(i, emo) {
    if (!i || !S.ch) return;
    var m = null;
    for (var k = 0; k < S.msgs.length; k++) if (S.msgs[k].i === i) { m = S.msgs[k]; break; }
    if (!m) return;
    m.re = m.re && typeof m.re === 'object' ? m.re : {};
    var arr = Array.isArray(m.re[emo]) ? m.re[emo] : [];
    var at = arr.indexOf(ME.mid);
    if (at >= 0) arr.splice(at, 1); else arr.push(ME.mid);
    if (arr.length) m.re[emo] = arr; else delete m.re[emo];
    checkMe();
    paintMsgs();
    apiPost('/react', { c: S.ch.id, i: i, mid: ME.mid, emo: emo }).then(function (j) {
      if (j && j.ok && m) { m.re = j.re || m.re; paintMsgs(); }
    });
  }

  /* ── 보내기 ────────────────────────────────────────────────────── */
  function checkMe() {
    if (myName()) return true;
    modalName();
    return false;
  }
  function sendInput() {
    var el = $('rkmg-in');
    var t = String((el && el.value) || '').trim();
    if (!t) return;
    if (!checkMe()) return;
    el.value = '';
    if (/^[\/／]/.test(t)) { botCmd(t); return; }
    doSend({ k: 't', text: t });
  }
  function doSend(msg) {
    if (!S.ch) return Promise.resolve();
    if (S.sending) return Promise.resolve();
    S.sending = true;
    var body = {
      c: S.ch.id, mid: ME.mid, name: myName() || '회원',
      k: msg.k || 't', text: msg.text || '', att: msg.att || null, card: msg.card || null
    };
    if (isAdmin()) body.key = '4984';
    return apiPost('/send', body).then(function (j) {
      S.sending = false;
      if (j && j.ok) {
        S.lastSent = Date.now();
        api('/ch?c=' + encodeURIComponent(S.ch.id) + '&since=' + S.since + '&mid=' + encodeURIComponent(ME.mid)).then(function (k2) {
          if (k2 && k2.ok && (k2.msgs || []).length) {
            k2.msgs.forEach(function (m) { S.msgs.push(m); });
            S.since = S.msgs[S.msgs.length - 1].i;
            paintMsgs(); scrollBottom();
          }
        });
        return j;
      }
      var err = (j && j.error) || 'network';
      if (err === 'too_fast') toast('조금 천천히 보내 주세요.');
      else if (err === 'admin_only') toast('공지 채널은 4984 관리자만 씁니다.');
      else if (err === 'att_too_big') toast('첨부가 너무 커요 — 사진은 조금 작게, 음성은 20초 안으로 보내 주세요.');
      else if (err === 'expired') { toast('이 비밀방은 자동 폭파되었습니다.'); $('rkmg-msgs').innerHTML = '<div class="rkmg-empty">자동 폭파된 방입니다.</div>'; }
      else if (err === 'store_error') toast('서버가 잠시 꽉 찼어요 — 잠시 뒤 다시 보내 주세요.');
      else toast('보내지 못했어요 — 연결을 확인해 주세요.');
      return j;
    })['catch'](function () { S.sending = false; toast('보내지 못했어요 — 연결을 확인해 주세요.'); });
  }

  /* ── 레키 봇 명령 ─────────────────────────────────────────────── */
  function botCmd(raw) {
    var t = String(raw || '').trim().replace(/^[\/／]+/, '').replace(/\s+/g, '');
    if (!t) return;
    if (/^요금|요금표|계산|단가/.test(t)) return botFare();
    if (/^cctv|씨씨티비|도로.*카메라|카메라/i.test(t)) return botCctv();
    if (/^견적|견적서|청구/.test(t)) return botQuote();
    if (/^숏폼|틱톡|쇼츠|짧은영상/.test(t)) return botShort(false);
    if (/^공지|공지쓰기/.test(t)) return modalNotice();
    if (/^도움|명령|help/.test(t)) return botHelp();
    botHelp();
    return null;
  }
  function botFare() {
    var FEE = null;
    try { FEE = window.FEE; } catch (e) {}
    if (!Array.isArray(FEE)) FEE = [
      { name: '1구간', range: '2.5톤 미만', d10: 72200 },
      { name: '2구간', range: '2.5~4톤', d10: 100300 },
      { name: '3구간', range: '4~8톤', d10: 128000 },
      { name: '4구간', range: '8~12톤', d10: 154400 },
      { name: '5구간', range: '12톤 이상', d10: 174500 }
    ];
    var lines = FEE.map(function (f, i) {
      return (f.range ? (i + 1) + '구간 ' + f.range : f.name) + ' · 10km 기본 ' + won(f.d10);
    });
    var card = {
      t: 'fare', title: '표준요금 — 국토교통부 요금표',
      sub: '10km 기본 견인 · 야간·휴일·특장·악천후 할증은 계산기에서 자동',
      lines: lines.slice(0, 5).concat(['하체작업·크레인·윈치는 현장 확인 후 더해집니다']),
      btn: '요금 계산기 열기'
    };
    doSend({ k: 'card', card: card, text: '' });
  }
  function botQuote() {
    var card = {
      t: 'quote', title: '출동 견적서 · 표준요금계산서',
      sub: '차종과 거리만 넣으면 국토부 요금표로 바로 계산',
      lines: ['견적서 + 구난동의서 + 표준요금계산서 한 번에', '손님 서명을 받아 이미지·PDF로 저장', '문자·카톡으로 바로 보내기'],
      btn: '견적서 만들기'
    };
    doSend({ k: 'card', card: card, text: '' });
  }
  function botHelp() {
    var card = {
      t: 'help', title: '레키에게 물어보기',
      sub: '방 안에서 / 를 치고 명령을 넣으면 결과 카드가 바로 뜹니다',
      lines: ['/요금 — 국토부 표준요금 5구간', '/CCTV — 내 주변 도로 실시간 영상', '/견적 — 견적서·동의서 만들기', '/숏폼 — 틱톡형 짧은 영상', '/공지 — 공지 쓰기(4984)'],
      btn: ''
    };
    doSend({ k: 'card', card: card, text: '' });
  }
  function botCctv() {
    var p = getLoc().then(function (g) {
      return fetch(API.replace('/messenger', '/cctv') + '?lat=' + g.lat + '&lng=' + g.lng + '&radiusKm=25&limit=6', { cache: 'no-store' })
        .then(function (r) { return r.json(); })['catch'](function () { return null; });
    })['catch'](function () { return null; });
    toast('내 주변 도로 CCTV를 찾고 있어요');
    p.then(function (j) {
      var items = (j && (j.items || (j.data && j.data.items))) || [];
      var lines = [];
      if (items.length) {
        items.slice(0, 4).forEach(function (it) { lines.push(it.name + ' · ' + it.distKm + 'km'); });
      } else {
        lines = ['가까운 CCTV를 찾지 못했어요 — CCTV 창에서 지도를 옮겨 보세요'];
      }
      var card = {
        t: 'cctv', title: '내 주변 도로 CCTV', sub: items.length ? '가까운 순서 · ' + items.length + '곳' : '실시간 도로 영상',
        lines: lines, btn: 'CCTV 열기'
      };
      doSend({ k: 'card', card: card, text: '' });
    });
  }
  function botShort(fromMenu) {
    var latest = null;
    try {
      var sh = window.rkShorts;
      if (sh && typeof sh.latest === 'function') latest = sh.latest();
      else if (sh && Array.isArray(sh.items)) latest = sh.items[0];
      else if (sh && typeof sh.list === 'function') latest = (sh.list() || [])[0];
    } catch (e) {}
    if (!S.ch && fromMenu) { pickForShort(null); return; }
    var card = {
      t: 'short', title: (latest && latest.title) ? String(latest.title).slice(0, 50) : '레키 숏폼',
      sub: (latest && latest.author) ? String(latest.author).slice(0, 30) : '틱톡형 세로 영상 피드',
      lines: ['위아래로 넘겨 보는 짧은 영상', '영상을 눌러 바로 재생'],
      btn: '숏폼 열기', sid: (latest && latest.id) || ''
    };
    doSend({ k: 'card', card: card, text: '' });
  }
  function cardAct(t, sid, u) {
    if (t === 'fare') return runAct('fare');
    if (t === 'cctv') return runAct('cctv');
    if (t === 'quote') return runAct('quote');
    if (t === 'short') return openShort(sid);
    if (u) { try { window.open(u, '_blank', 'noopener'); } catch (e) {} }
  }
  function runAct(a) {
    close();
    setTimeout(function () {
      try {
        if (a === 'fare') {
          if (typeof window.openCalculator === 'function') { window.openCalculator(); return; }
          if (typeof window.rkCalcFillOpen === 'function') { window.rkCalcFillOpen(); return; }
          if (typeof window.rkCmdRun === 'function') { window.rkCmdRun('fee'); return; }
        }
        if (a === 'cctv') {
          if (typeof window.rkCctvOpen === 'function') { window.rkCctvOpen({}); return; }
          if (typeof window.rkCmdRun === 'function') { window.rkCmdRun('cctv:open'); return; }
        }
        if (a === 'quote') {
          if (typeof window.rkQuoteDocRun === 'function') { window.rkQuoteDocRun(); return; }
          if (typeof window.openCalculator === 'function') { window.openCalculator(); return; }
          if (typeof window.rkCmdRun === 'function') { window.rkCmdRun('quote'); return; }
        }
      } catch (e) { toast('화면을 열지 못했어요 — 메뉴에서 다시 눌러 주세요.'); }
    }, 220);
  }
  function openShort(id) {
    close();
    setTimeout(function () {
      var sh = null;
      try { sh = window.rkShorts; } catch (e) {}
      try { if (sh && typeof sh.openById === 'function') { sh.openById(id || ''); return; } } catch (e1) {}
      try { window.dispatchEvent(new CustomEvent('rk:open-short', { detail: { id: id || '' } })); } catch (e2) {}
      try { if (sh && typeof sh.open === 'function') { sh.open(id || ''); return; } } catch (e3) {}
      try { if (typeof window.rkShortsOpen === 'function') { window.rkShortsOpen(id || ''); return; } } catch (e4) {}
      try { if (typeof window.rkCmdRun === 'function') { window.rkCmdRun('shorts'); } } catch (e5) {}
      toast('숏폼 화면이 아직 준비 중이에요 — 잠시 뒤 다시 눌러 주세요.');
    }, 260);
  }

  /* ── 사진 ─────────────────────────────────────────────────────── */
  function pickPhoto(cam) {
    var el = $(cam ? 'rkmg-cam' : 'rkmg-file');
    if (!el) return;
    try { el.value = ''; el.click(); } catch (e) { toast('이 브라우저에서는 사진을 고를 수 없어요.'); }
  }
  function onPick(inp, cam) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    if (!myName()) { modalName(); toast('이름을 먼저 넣어 주세요 — 사진은 다시 고르면 됩니다.'); return; }
    compress(f, function (dataUrl, w, h) {
      if (!dataUrl) { toast('사진을 줄이지 못했어요 — 다른 사진으로 해 보세요.'); return; }
      doSend({ k: 'img', text: '', att: { m: 'image/jpeg', d: dataUrl, w: w, h: h } });
    });
  }
  function compress(file, cb) {
    try {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 560;
          var sc = Math.min(1, max / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          var cx = cv.getContext('2d');
          cx.drawImage(img, 0, 0, w, h);
          var q = 0.55, d = cv.toDataURL('image/jpeg', q);
          var n = 0;
          while (d.length > MAX_IMG && n++ < 6) { q -= 0.1; if (q < 0.25) break; d = cv.toDataURL('image/jpeg', q); }
          if (d.length > MAX_IMG) {
            var sc2 = 0.7;
            cv.width = Math.max(1, Math.round(w * sc2)); cv.height = Math.max(1, Math.round(h * sc2));
            cx = cv.getContext('2d');
            cx.drawImage(img, 0, 0, cv.width, cv.height);
            d = cv.toDataURL('image/jpeg', 0.5);
          }
          try { URL.revokeObjectURL(url); } catch (eR) {}
          cb(d.length <= MAX_IMG ? d : '', cv.width, cv.height);
        } catch (e) { cb('', 0, 0); }
      };
      img.onerror = function () { cb('', 0, 0); };
      img.src = url;
    } catch (e) { cb('', 0, 0); }
  }

  /* ── 위치 ─────────────────────────────────────────────────────── */
  function getLoc() {
    return new Promise(function (res, rej) {
      if (!navigator.geolocation) { rej(new Error('no_geo')); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        res({ lat: Math.round(p.coords.latitude * 1e6) / 1e6, lng: Math.round(p.coords.longitude * 1e6) / 1e6 });
      }, function () { rej(new Error('denied')); }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 });
    });
  }
  function sendLoc() {
    if (!checkMe()) return;
    toast('내 위치를 찾고 있어요');
    getLoc().then(function (g) {
      var u = 'https://map.naver.com/p?c=' + g.lng + ',' + g.lat + ',16,0,0,0,dh';
      doSend({
        k: 'loc',
        card: {
          t: 'loc', title: '내 위치', u: u,
          lines: [g.lat + ', ' + g.lng, '눌러서 지도로 확인'],
          btn: ''
        }
      });
    })['catch'](function () {
      toast('위치를 가져오지 못했어요 — 위치 권한을 확인해 주세요.');
    });
  }

  /* ── 음성메모 ─────────────────────────────────────────────────── */
  function toggleRec() {
    if (S.rec) { stopRec(false); return; }
    if (!checkMe()) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('이 브라우저는 음성 녹음을 지원하지 않아요.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      var mime = '';
      try {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus';
        else if (MediaRecorder.isTypeSupported('audio/webm')) mime = 'audio/webm';
      } catch (e) {}
      var opt = mime ? { mimeType: mime, audioBitsPerSecond: 16000 } : undefined;
      var rec = new MediaRecorder(st, opt);
      S.rec = rec; S.recChunks = []; S.recAt = Date.now();
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) S.recChunks.push(ev.data); };
      rec.onstop = function () {
        var ms = Date.now() - S.recAt;
        try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        clearInterval(S.recT); S.recT = 0;
        $('rkmg-rec').hidden = true;
        var wantSend = S.recSend;
        S.rec = null; S.recSend = false;
        if (!wantSend || !S.recChunks.length) { toast('녹음을 취소했어요.'); return; }
        var blob = new Blob(S.recChunks, { type: mime || 'audio/webm' });
        toDataUrl(blob, function (d) {
          if (!d) { toast('음성메모를 만들지 못했어요.'); return; }
          if (d.length > MAX_IMG) { toast('음성메모가 너무 길어요 — 20초 안으로 다시 녹음해 주세요.'); return; }
          doSend({ k: 'voice', att: { m: 'audio/webm', d: d, dur: Math.round(ms / 1000) } });
        });
      };
      rec.start();
      $('rkmg-rec').hidden = false;
      $('rkmg-micbtn').classList.add('on');
      S.recT = setInterval(function () {
        var sec = Math.floor((Date.now() - S.recAt) / 1000);
        $('rkmg-rec-t').textContent = Math.floor(sec / 60) + ':' + pad2(sec % 60);
        if (sec >= 22) stopRec(false);
      }, 250);
      toast('녹음 중 — 다시 누르면 보냅니다 (최대 20초)');
    })['catch'](function () { toast('마이크 권한을 허용해 주세요.'); });
  }
  function stopRec(cancel) {
    if (!S.rec) return;
    S.recSend = !cancel;
    try { S.rec.stop(); } catch (e) {}
    $('rkmg-micbtn').classList.remove('on');
  }
  function toDataUrl(blob, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () { cb(String(fr.result || '')); };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(blob);
    } catch (e) { cb(''); }
  }

  /* ── 모달(이름·새 방·참여·타이머·공지) ─────────────────────────── */
  function modal(t) {
    S.modal = t;
    var el = $('rkmg-modal');
    el.hidden = false;
    el.className = 'rkmg-modal' + (t === 'viewer' ? '' : '');
    el.innerHTML = '<div class="rkmg-mcard" role="document">' + t + '</div>';
  }
  function closeModal() {
    S.modal = '';
    var el = $('rkmg-modal');
    if (el) { el.hidden = true; el.innerHTML = ''; }
  }
  function modalName() {
    modal('<h3>' + ico('i-person', 15) + ' 이름을 알려 주세요</h3>'
      + '<p class="sm">대화방에서 다른 회원에게 보이는 이름입니다.</p>'
      + '<input id="rkmg-m-name" type="text" maxlength="12" placeholder="예) 목인수 · 인수 · 렉카연대" autocomplete="off">'
      + '<div class="rkmg-macts"><button type="button" data-m="name-save" class="go">저장</button>'
      + '<button type="button" data-m="cancel">나중에</button></div>');
    setTimeout(function () { var i = $('rkmg-m-name'); if (i) { i.value = myName(); try { i.focus(); } catch (e) {} } }, 60);
  }
  function modalNew() {
    modal('<h3>' + ico('i-lock', 15) + ' 새 방 만들기</h3>'
      + '<label class="rkmg-fld">방 이름<input id="rkmg-m-title" type="text" maxlength="24" placeholder="예) 렉카연대 상황실" autocomplete="off"></label>'
      + '<div class="rkmg-chips"><span class="sm">자동 폭파</span>'
      + '<button type="button" data-m="timer-off" class="chip on">끄기</button>'
      + TIMERS.map(function (t) { return '<button type="button" data-m="timer-' + t.m + '" class="chip">' + t.t + '</button>'; }).join('')
      + '</div>'
      + '<p class="sm">비밀방은 목록에 뜨지 않고 6자리 코드로만 들어옵니다. 시간이 되면 대화·사진이 서버와 화면에서 함께 사라집니다.</p>'
      + '<div class="rkmg-macts"><button type="button" data-m="new-go" class="go">만들기</button>'
      + '<button type="button" data-m="cancel">취소</button></div>');
  }
  function modalJoin() {
    modal('<h3>' + ico('i-key', 15) + ' 코드로 들어가기</h3>'
      + '<label class="rkmg-fld">방 코드 6자리<input id="rkmg-m-code" type="text" maxlength="6" placeholder="예) AB12CD" autocapitalize="characters" autocomplete="off"></label>'
      + '<div class="rkmg-macts"><button type="button" data-m="join-go" class="go">들어가기</button>'
      + '<button type="button" data-m="cancel">취소</button></div>');
  }
  function modalTimer() {
    var on = S.ch && S.ch.exp;
    modal('<h3>' + ico('i-clock', 15) + ' 자동 폭파 타이머</h3>'
      + '<p class="sm">' + (on ? '남은 시간 ' + left(Math.max(0, S.ch.exp - Date.now())) + ' — 시간을 바꿀 수 있습니다.' : '켜면 지금부터 시간이 흐르고, 시간이 되면 대화·사진이 모두 사라집니다.') + '</p>'
      + '<div class="rkmg-chips">'
      + '<button type="button" data-m="btimer-0" class="chip' + (on ? '' : ' on') + '">끄기</button>'
      + TIMERS.map(function (t) { return '<button type="button" data-m="btimer-' + t.m + '" class="chip">' + t.t + '</button>'; }).join('')
      + '</div><div class="rkmg-macts"><button type="button" data-m="cancel">닫기</button></div>');
  }
  function modalNotice() {
    if (!isAdmin()) { toast('공지 채널은 4984 관리자만 씁니다.'); return; }
    var c = S.ch ? S.ch.id : 'n-all';
    modal('<h3>' + ico('i-mega', 15) + ' 공지 쓰기</h3>'
      + '<label class="rkmg-fld">제목<input id="rkmg-m-nt" type="text" maxlength="50" placeholder="예) 설 연휴 출동 안내" autocomplete="off"></label>'
      + '<label class="rkmg-fld">내용<textarea id="rkmg-m-nb" rows="4" maxlength="600" placeholder="한 줄에 하나씩 적으면 그대로 줄이 나뉩니다"></textarea></label>'
      + '<div class="rkmg-chips"><span class="sm">올릴 채널</span>'
      + ['n-all', 'n-road', 'n-vip'].map(function (id) {
        var t = id === 'n-all' ? '전체 공지' : (id === 'n-road' ? '긴급 소식' : '정회원');
        return '<button type="button" data-m="nch-' + id + '" class="chip' + (id === c ? ' on' : '') + '">' + t + '</button>';
      }).join('') + '</div>'
      + '<div class="rkmg-macts"><button type="button" data-m="notice-go" class="go">올리기</button>'
      + '<button type="button" data-m="cancel">취소</button></div>');
    S.noticeTo = c;
  }
  function onModalClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var b = t.closest('[data-m]');
    if (!b) {
      if (t.classList && t.classList.contains('rkmg-modal')) closeModal();
      return;
    }
    ev.preventDefault();
    var m = b.getAttribute('data-m');
    if (m === 'cancel') { closeModal(); return; }
    if (m === 'name-save') {
      var nm = String(($('rkmg-m-name') || {}).value || '').trim().slice(0, 12);
      if (!nm) { toast('이름을 넣어 주세요.'); return; }
      ME.name = nm; saveMe(); closeModal(); toast('이름을 저장했어요 — ' + nm);
      var nx = S.afterName; S.afterName = null;
      if (typeof nx === 'function') { try { nx(); } catch (eNx) {} }
      return;
    }
    if (/^timer-/.test(m)) {
      var mm = Number(m.slice(6)) || 0;
      S.newMins = mm;
      Array.prototype.forEach.call($('rkmg-modal').querySelectorAll('[data-m^="timer-"]'), function (x) {
        x.classList.toggle('on', x === b);
      });
      return;
    }
    if (m === 'new-go') {
      var title = String(($('rkmg-m-title') || {}).value || '').trim().slice(0, 24);
      var mins = Number(S.newMins) || 0;
      closeModal();
      apiPost('/new', { title: title, kind: mins ? 'secret' : 'room', mins: mins, mid: ME.mid, name: myName() }).then(function (j) {
        if (!j || !j.ok) { toast('방을 만들지 못했어요 — 잠시 뒤 다시 해 주세요.'); return; }
        rememberRoom(j.ch);
        openCh(j.ch.id);
        toast((mins ? '비밀방' : '대화방') + '을 만들었어요 · 코드 ' + j.code);
        copyText(j.code);
        setTimeout(function () {
          modal('<h3>' + ico('i-key', 15) + ' 방 코드 ' + esc(j.code) + '</h3>'
            + '<p class="sm">' + (mins ? '자동 폭파 ' + mins + '분 — 시간이 되면 대화·사진이 모두 사라집니다.' : '6자리 코드를 아는 사람만 들어옵니다.') + '</p>'
            + '<p class="sm">코드를 복사해 두었습니다 — 카톡·문자로 보내세요.</p>'
            + '<div class="rkmg-macts"><button type="button" data-m="copy-code" class="go">코드 다시 복사</button>'
            + '<button type="button" data-m="cancel">닫기</button></div>');
          S.lastCode = j.code;
        }, 420);
      });
      return;
    }
    if (/^btimer-/.test(m)) {
      var bm = Number(m.slice(7)) || 0;
      closeModal();
      apiPost('/timer', { c: S.ch ? S.ch.id : '', mins: bm, mid: ME.mid, key: isAdmin() ? '4984' : '' }).then(function (j) {
        if (!j || !j.ok) { toast(j && j.error === 'owner_only' ? '방을 만든 사람만 타이머를 바꿀 수 있어요.' : '타이머를 바꾸지 못했어요.'); return; }
        if (S.ch) { S.ch.exp = j.exp; S.ch.kind = j.exp ? 'secret' : 'room'; }
        timerSync(j.expLeft, j.exp);
        paintCh();
        toast(j.exp ? ('자동 폭파 ' + left(j.expLeft) + ' 뒤') : '자동 폭파를 껐습니다.');
      });
      return;
    }
    if (m === 'join-go') {
      var code = String(($('rkmg-m-code') || {}).value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (code.length < 4) { toast('방 코드 6자리를 넣어 주세요.'); return; }
      closeModal();
      apiPost('/join', { code: code, mid: ME.mid, name: myName() }).then(function (j) {
        if (!j || !j.ok) {
          toast(j && j.error === 'expired' ? '이미 자동 폭파된 방입니다.' : '그 코드의 방을 찾지 못했어요.');
          return;
        }
        rememberRoom(j.ch);
        openCh(j.ch.id);
      });
      return;
    }
    if (/^nch-/.test(m)) {
      S.noticeTo = m.slice(4);
      Array.prototype.forEach.call($('rkmg-modal').querySelectorAll('[data-m^="nch-"]'), function (x) { x.classList.toggle('on', x === b); });
      return;
    }
    if (m === 'notice-go') {
      var nt = String(($('rkmg-m-nt') || {}).value || '').trim().slice(0, 50);
      var nb = String(($('rkmg-m-nb') || {}).value || '').trim().slice(0, 600);
      if (!nt && !nb) { toast('공지 제목이나 내용을 넣어 주세요.'); return; }
      var to = S.noticeTo || (S.ch ? S.ch.id : 'n-all');
      closeModal();
      var card = {
        t: 'notice', title: nt || '공지',
        sub: '',
        lines: nb.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 8),
        btn: ''
      };
      apiPost('/send', { c: to, mid: ME.mid, name: myName() || '렉카연대', k: 'notice', card: card, key: '4984' }).then(function (j) {
        if (!j || !j.ok) { toast(j && j.error === 'admin_only' ? '4984 관리자만 공지를 쓸 수 있어요.' : '공지를 올리지 못했어요.'); return; }
        toast('공지를 올렸습니다.');
        if (S.ch && S.ch.id === to) openCh(to, { noSeen: 1 });
        else openCh(to, { noSeen: 1 });
      });
      return;
    }
    if (m === 'copy-code') { copyText(S.lastCode || ''); toast('방 코드를 복사했어요.'); return; }
  }
  function copyText(t) {
    t = String(t || '');
    if (!t) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); return; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = t; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e2) {}
  }

  /* ── 숏폼 연결 ─────────────────────────────────────────────────── */
  function normShort(item) {
    if (!item || typeof item !== 'object') return { id: '', title: '숏폼 영상', sub: '', thumb: '', u: '' };
    var th = String(item.thumb || item.poster || item.image || '');
    var uu = String(item.url || '');
    return {
      id: String(item.id || item.shortId || '').slice(0, 40),
      title: String(item.t || item.title || '숏폼 영상').slice(0, 60),
      sub: String(item.d || item.desc || item.by || item.author || '').slice(0, 90),
      thumb: /^https?:\/\//.test(th) ? th.slice(0, 300) : '',
      u: /^https?:\/\//.test(uu) ? uu.slice(0, 300) : ''
    };
  }
  /* 숏폼이 «받은편지함»(rk-messenger-inbox-v1)에 남겨 둔 카드 — 메신저가 늦게 떠도 잃지 않는다 */
  var K_INBOX = 'rk-messenger-inbox-v1';
  function readInbox() {
    var q = lsGet(K_INBOX, []);
    return Array.isArray(q) ? q.filter(function (x) { return x && (x.id || x.t); }) : [];
  }
  function dropInbox(card) {
    if (!card) return;
    var q = readInbox().filter(function (x) { return !(x && x.id === card.id && x.ts === card.ts); });
    lsSet(K_INBOX, q);
  }
  function pickForShort(item) {
    var it = item ? normShort(item) : { id: '', title: '숏폼', sub: '', thumb: '', u: '' };
    if (!S.open) open({});
    S.pick = it;
    showList();
    loadList();
    paintList();
    toast('보낼 방을 골라 주세요.');
  }
  function shareShort(item) {
    var it = normShort(item);
    if (item && item.ts) it.ts = item.ts;
    if (!S.open) { open({}); S.pick = it; paintList(); toast('숏폼을 보낼 방을 골라 주세요.'); return true; }
    if (S.view === 'chat' && S.ch) { shareInto(S.ch.id, it); return true; }
    S.pick = it;
    showList();
    paintList();
    toast('숏폼을 보낼 방을 골라 주세요.');
    return true;
  }
  function shareInto(c, itemArg) {
    var it = itemArg || S.pick;
    if (!it) return;
    var prev = S.ch;
    S.pick = null;
    var card = {
      t: 'short', title: it.title, sub: it.sub || '레키 숏폼',
      lines: ['눌러서 바로 재생'], btn: '숏폼 열기', sid: it.id, thumb: it.thumb, u: it.u
    };
    var target = prev && prev.id === c ? prev : { id: c };
    var go = function () {
      S.ch = target;
      var body = { c: c, mid: ME.mid, name: myName() || '회원', k: 'card', text: '', card: card };
      if (isAdmin()) body.key = '4984';
      return apiPost('/send', body).then(function (j) {
        if (j && j.ok) {
          toast('숏폼을 보냈어요.');
          dropInbox(it);
          openCh(c);
        } else {
          toast('보내지 못했어요 — 잠시 뒤 다시 해 주세요.');
          showList(); paintList();
        }
      });
    };
    if (myName()) { go(); return; }
    modalName();
    S.afterName = go;
  }
  function onShareEv(ev) {
    var d = ev && ev.detail;
    if (d && d.item) d = d.item;
    shareShort(d || {});
  }
  try { document.addEventListener('rk:share-short-to-messenger', onShareEv); } catch (e0) {}
  try { window.addEventListener('rk:share-short-to-messenger', onShareEv); } catch (e1) {}
  try { document.addEventListener('rk:shorts-share', onShareEv); } catch (e2) {}
  try { window.addEventListener('rk:shorts-share', onShareEv); } catch (e3) {}

  /* ── 바깥 진입(말·메뉴) ─────────────────────────────────────────── */
  function openByVoice(t) {
    var s = String(t || '');
    if (!/(메신저|메시저|메세저|메시지\s*방|메세지\s*방|비밀\s*방|비밀방|공지\s*채널|공지\s*방|레키\s*톡|레키톡|단톡\s*방\s*열)/.test(s)) return false;
    if (/(비밀\s*방|비밀방)/.test(s)) { open({}); modalNew(); return true; }
    if (/(공지\s*채널|공지\s*방)/.test(s)) { open({ c: 'n-all' }); return true; }
    open({});
    return true;
  }
  /* 말로 시킨 것을 가장 앞에서 받아 낸다 */
  (function hookHandleUser() {
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (typeof window.handleUser === 'function' && !window.handleUser.__rkmsg) {
        var orig = window.handleUser;
        var wrap = function (raw, fromVoice) {
          try { if (S.open !== true && openByVoice(raw)) return; } catch (e) {}
          return orig.apply(this, arguments);
        };
        wrap.__rkmsg = 1;
        window.handleUser = wrap;
        clearInterval(t);
      } else if (n > 120) clearInterval(t);
    }, 500);
  })();
  /* 앱 명령(rkCmdRun)에서도 */
  (function hookCmd() {
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (typeof window.rkCmdRun === 'function' && !window.rkCmdRun.__rkmsg) {
        var orig = window.rkCmdRun;
        var wrap = function (kind) {
          if (kind === 'messenger' || kind === 'msg' || kind === 'secretroom') { open({}); return; }
          return orig.apply(this, arguments);
        };
        wrap.__rkmsg = 1;
        window.rkCmdRun = wrap;
        clearInterval(t);
      } else if (n > 120) clearInterval(t);
    }, 500);
  })();

  /* 모임방 창 안에 [레키 메신저] 줄을 끼워 넣는다 */
  function injectGroupEntry() {
    var card = document.querySelector('#group-loc-sheet .gls-card');
    if (!card || card.querySelector('.rkmg-entry')) return false;
    var sub = card.querySelector('.rg-sub');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rkmg-entry';
    b.innerHTML = ico('i-chat', 15) + '<span><b>레키 메신저</b><i>공지 채널 · 대화방 · 자동 폭파 비밀방</i></span>'
      + '<em>' + ico('i-play', 12) + '열기</em>';
    b.addEventListener('click', function (ev) { ev.preventDefault(); open({}); });
    if (sub && sub.parentNode) sub.parentNode.insertBefore(b, sub.nextSibling);
    else card.insertBefore(b, card.firstChild);
    return true;
  }
  /* 전체 메뉴(#rk-apps) 맨 위에도 한 줄 */
  function injectAppsEntry() {
    var box = document.getElementById('rk-apps');
    if (!box || box.querySelector('#rkmg-cta')) return false;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rkmg-cta';
    b.className = 'rkmg-cta';
    b.innerHTML = ico('i-chat', 15) + '<span><b>레키 메신저</b><i>공지 채널 · 대화방 · 자동 폭파 비밀방</i></span><em>열기</em>';
    b.addEventListener('click', function (ev) { ev.preventDefault(); open({}); });
    box.insertBefore(b, box.firstChild);
    return true;
  }
  /* 대문 [전체 메뉴 20] 칩 줄에도 «톡» 칩 하나 — 눌러서 바로 연다(20개 숫자는 그대로) */
  function injectMenuChip() {
    var chips = document.getElementById('rkl-chips');
    if (!chips || chips.querySelector('#rkmg-chip')) return false;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rkmg-chip';
    b.className = 'rkl-chip rkmg-chip';
    b.setAttribute('aria-label', '레키 메신저 — 공지 채널 · 대화방 · 비밀방');
    b.innerHTML = '<span class="cn">톡</span>레키 메신저';
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); open({}); });
    chips.appendChild(b);
    return true;
  }
  var injN = 0;
  var injT = setInterval(function () {
    injN++;
    injectGroupEntry();
    injectAppsEntry();
    injectMenuChip();
    if (injN > 1200) clearInterval(injT);      /* 30분 뒤에는 스스로 멈춘다(그 뒤엔 화면이 이미 만들어져 있다) */
  }, 1500);

  /* ── 공개 API ─────────────────────────────────────────────────── */
  window.rkMessenger = {
    version: V,
    open: open,
    close: close,
    openChannel: function (c) { open({ c: c }); },
    shareShort: shareShort,
    openShort: openShort,
    sendText: function (t) { return doSend({ k: 't', text: String(t || '') }); },
    state: function () { return { view: S.view, ch: S.ch, n: S.msgs.length, open: S.open, me: ME.mid }; },
    _load: loadList,
    _paint: paintList
  };
  try { window.rkMsgOpen = function (c) { open(c ? { c: c } : {}); }; } catch (e) {}
  try { if (window.__rkMsgAfterName && typeof window.__rkMsgAfterName === 'function') window.__rkMsgAfterName(); } catch (e) {}
})();
