/* ══════════════════════════════════════════════════════════════════════════════
   rk-v868-chat-minimal.js — 71번 대화방 미니멀 (로컬 미리보기 전용 · 커밋/배포 아님)

   ① 흰색 100% 넓은 대화방 — 머리줄(뒤로·레키·통화·보관함) · 복잡한 배지 제거
   ② 하단 입력 한 줄 — [+] · 입력창 · [마이크↔보내기 1개]
   ③ 카카오톡식 날짜 구분선 + 말풍선 옆 시간(오후 10:04)
   ④ 계정 기준 저장 구조 — AccountStore(계정) ↔ SyncAdapter(인터페이스) 분리.
      로컬 미리보기는 MockCloudAdapter(localStorage 는 '모의 서버' 역할만)로
      다른 기기 동기화 계약(rev 기반 pull/push·충돌 재적용·계정 격리)을 검증한다.
      실서비스에서는 어댑터만 Worker API(예: POST /api/chat/sync, If-Match: rev) 로 교체.
   ⑤ 음성 통화 2:8 — 상단 20dvh 통화 영역(통화 중·타이머·종료) + 하단 80% 채팅 유지
   ⑥ 문서 카드 위챗식 최대 3장 옆으로 포개기 — 탭 확대 / 다시 탭 축소 / × 비우기
      · 4번째 카드가 오면 가장 오래된 카드는 지우지 않고 보관함으로 자동 이동
      · 보관함: 목록 열기 · 꺼내기 · 삭제

   html.rk71-min 클래스는 대화방이 전체 화면(data-mode="collapsed")일 때만 붙는다.
   홈·바로출동·67번 출동접수·도로 CCTV 등 다른 화면은 건드리지 않는다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk71Chat && window.__rk71Chat.version === '868') return;

  var VERSION = '868';
  var MAX_CARDS = 3;                       /* 트레이에 옆으로 최대 3장 포개기 */
  var ACCT_DEFAULT = 'acct-868-demo';
  var CLOUD_PREFIX = 'rk71:cloud:v1:';     /* MockCloudAdapter 저장 키 (모의 서버) */
  var ACCT_KEY = 'rk71:acct:v1';
  var OUTBOX_PREFIX = 'rk71:outbox:v1:';   /* 기기별 미전송 큐 자리 (계약 설명용) */

  var html = document.documentElement;
  var root = document.getElementById('talkRoot');
  var chatPane = document.getElementById('chatPane');
  var bubbles = document.getElementById('bubbles');
  var inputBar = document.getElementById('inputBar');
  var textInput = document.getElementById('textInput');

  if (!root || !chatPane || !bubbles || !inputBar || !textInput) return;

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function now() { return Date.now(); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function qs(sel, el) { try { return (el || document).querySelector(sel); } catch (e) { return null; } }
  function hasClass(el, c) { return !!(el && el.classList && el.classList.contains(c)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ── 1. 날짜·시간 포맷 (카카오톡식) ───────────────────────────────────── */
  var DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  function dayKey(ts) {
    var d = new Date(ts || now());
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function dateLabel(ts) {
    var d = new Date(ts || now());
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DAY_NAMES[d.getDay()];
  }
  function timeLabel(ts) {
    var d = new Date(ts || now());
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후';
    var hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + (m < 10 ? '0' + m : m);
  }
  function clockLabel(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ── 2. 계정 기준 저장 계약 — 인터페이스(SyncAdapter) / MockCloudAdapter ──
     SyncAdapter 계약 (모든 메서드는 Promise):
       pull(accountId)            → {rev, data}
       push(accountId, data, rev) → {ok, rev}  · rev 불일치 시 {code:'REV_CONFLICT', rev, data} 로 거절
     데이터는 '기기'가 아니라 '계정(accountId)'에 붙는다. 모의 서버(로컬 미리보기)는
     localStorage 를 서버 저장소처럼 빌려 쓸 뿐, 화면 코드는 어댑터만 바라본다. */
  function MockCloudAdapter(storage) {
    this.name = 'mock-cloud-v1';
    this.storage = storage || window.localStorage;
  }
  MockCloudAdapter.prototype._key = function (accountId) { return CLOUD_PREFIX + accountId; };
  MockCloudAdapter.prototype._read = function (accountId) {
    try {
      var raw = this.storage.getItem(this._key(accountId));
      if (!raw) return { rev: 0, data: null };
      var j = JSON.parse(raw);
      return { rev: (j && j.rev) || 0, data: (j && j.data) || null };
    } catch (e) { return { rev: 0, data: null }; }
  };
  MockCloudAdapter.prototype.pull = function (accountId) {
    var self = this;
    return Promise.resolve().then(function () { return clone(self._read(accountId)); });
  };
  MockCloudAdapter.prototype.push = function (accountId, data, baseRev) {
    var self = this;
    return Promise.resolve().then(function () {
      var cur = self._read(accountId);
      if ((cur.rev || 0) !== (baseRev || 0)) {
        var err = new Error('REV_CONFLICT');
        err.code = 'REV_CONFLICT'; err.rev = cur.rev || 0; err.data = cur.data;
        throw err;
      }
      var nextRev = (cur.rev || 0) + 1;
      try {
        self.storage.setItem(self._key(accountId), JSON.stringify({
          v: 1, accountId: accountId, rev: nextRev, updatedAt: now(), data: data
        }));
      } catch (e) { /* 저장 공간 부족 등은 미리보기에서 무시 */ }
      return { ok: true, rev: nextRev };
    });
  };

  function emptyData(accountId) {
    return { v: 1, accountId: accountId, messages: [], cards: [], archive: [] };
  }
  function normalizeData(d, accountId) {
    var out = clone(d) || {};
    out.accountId = accountId;
    if (!out.messages || !out.messages.length) out.messages = out.messages || [];
    if (!out.cards) out.cards = [];
    if (!out.archive) out.archive = [];
    return out;
  }

  /* AccountStore — 계정 하나의 상태(메시지·카드·보관함)를 어댑터와 동기화해서 들고 있다 */
  function AccountStore(accountId, adapter) {
    this.accountId = String(accountId || ACCT_DEFAULT);
    this.adapter = adapter;
    this.rev = 0;
    this.data = emptyData(this.accountId);
    this.ready = false;
    this.syncState = 'idle';       /* idle | syncing | synced | error */
    this.lastSyncAt = 0;
    this._queue = Promise.resolve();
    this._listeners = [];
  }
  AccountStore.prototype.onChange = function (fn) {
    if (typeof fn === 'function') this._listeners.push(fn);
  };
  AccountStore.prototype._emit = function () {
    for (var i = 0; i < this._listeners.length; i++) { try { this._listeners[i](this); } catch (e) {} }
  };
  AccountStore.prototype.hydrate = function () {
    var self = this;
    return this.adapter.pull(this.accountId).then(function (res) {
      self.rev = (res && res.rev) || 0;
      self.data = (res && res.data && res.data.accountId === self.accountId)
        ? normalizeData(res.data, self.accountId)
        : emptyData(self.accountId);
      self.ready = true;
      self.syncState = 'synced';
      self.lastSyncAt = now();
      self._emit();
      return self;
    });
  };
  AccountStore.prototype.snapshot = function () { return clone(this.data); };
  AccountStore.prototype._run = function (mutator) {
    var self = this;
    function attempt(allowRetry) {
      if (!self.ready) return self.hydrate().then(function () { return attempt(allowRetry); });
      var next = normalizeData(self.data, self.accountId);
      var result = mutator(next);
      var baseRev = self.rev;
      self.syncState = 'syncing'; self._emit();
      return self.adapter.push(self.accountId, next, baseRev).then(function (r) {
        self.rev = r.rev;
        self.data = next;
        self.syncState = 'synced';
        self.lastSyncAt = now();
        self._emit();
        return result;
      }).catch(function (err) {
        if (err && err.code === 'REV_CONFLICT' && allowRetry) {
          /* 다른 기기가 먼저 저장함 → 서버 최신 rev·데이터를 받아 이 변경을 다시 얹는다 */
          self.rev = err.rev || 0;
          self.data = (err.data && err.data.accountId === self.accountId)
            ? normalizeData(err.data, self.accountId) : emptyData(self.accountId);
          return attempt(false);
        }
        self.syncState = 'error'; self._emit();
        throw err;
      });
    }
    var p = self._queue.then(function () { return attempt(true); }, function () { return attempt(true); });
    self._queue = p.catch(function () {});
    return p;
  };
  AccountStore.prototype.appendMessage = function (msg) {
    var m = {
      id: (msg && msg.id) || ('m_' + now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)),
      who: msg && msg.who === 'user' ? 'user' : 'ai',
      text: String((msg && msg.text) || ''),
      at: (msg && msg.at) || now()
    };
    return this._run(function (d) {
      d.messages.push(m);
      if (d.messages.length > 400) d.messages.splice(0, d.messages.length - 400);
      return m;
    });
  };
  AccountStore.prototype.addCard = function (card) {
    var c = clone(card);
    return this._run(function (d) {
      d.cards.push(c);
      var archived = null;
      if (d.cards.length > MAX_CARDS) {
        archived = clone(d.cards.shift());
        archived.archivedAt = now();
        archived.archiveReason = 'overflow';
        d.archive.unshift(archived);
      }
      return { card: c, archived: archived };
    });
  };
  AccountStore.prototype.removeCard = function (id) {
    return this._run(function (d) {
      for (var i = 0; i < d.cards.length; i++) {
        if (d.cards[i].id === id) return d.cards.splice(i, 1)[0];
      }
      return null;
    });
  };
  AccountStore.prototype.restoreArchived = function (id) {
    return this._run(function (d) {
      var idx = -1;
      for (var i = 0; i < d.archive.length; i++) { if (d.archive[i].id === id) { idx = i; break; } }
      if (idx < 0) return { restored: null, archived: null };
      var c = d.archive.splice(idx, 1)[0];
      delete c.archivedAt; delete c.archiveReason;
      c.restoredAt = now();
      d.cards.push(c);
      var archived = null;
      if (d.cards.length > MAX_CARDS) {
        archived = clone(d.cards.shift());
        archived.archivedAt = now();
        archived.archiveReason = 'overflow';
        d.archive.unshift(archived);
      }
      return { restored: c, archived: archived };
    });
  };
  AccountStore.prototype.deleteArchived = function (id) {
    return this._run(function (d) {
      for (var i = 0; i < d.archive.length; i++) {
        if (d.archive[i].id === id) return d.archive.splice(i, 1)[0];
      }
      return null;
    });
  };

  var adapter = new MockCloudAdapter(window.localStorage);
  function initialAccountId() {
    try {
      var m = /[?&]acct=([^&]+)/.exec(location.search || '');
      if (m) return decodeURIComponent(m[1]);
      var saved = localStorage.getItem(ACCT_KEY);
      if (saved) return saved;
    } catch (e) {}
    return ACCT_DEFAULT;
  }
  var store = new AccountStore(initialAccountId(), adapter);
  try { localStorage.setItem(ACCT_KEY, store.accountId); } catch (e) {}

  /* ── 3. 문서 카드 종류 (요금표·동의서·견적서·현장 사진) ───────────────── */
  var CARD_KINDS = {
    fee: {
      tag: '요금표', title: '표준 요금표', sub: '국토교통부 고시 · 표준 견인요금', icon: '#i-calc',
      body:
        '<div class="rk71-doc-h">국토교통부 표준 견인요금표 · 10km 기본 (부가세 포함)</div>' +
        '<table class="rk897-fee-tbl"><thead><tr><th>구간 · 차종</th><th>10km 기본</th><th>초과 10km당</th></tr></thead><tbody>' +
        '<tr><td><b>1구간</b>2.5톤 미만<small>승용 · 1톤 · 전기</small></td><td class="num">72,200원</td><td class="num">23,500원</td></tr>' +
        '<tr><td><b>2구간</b>2.5~4톤 미만</td><td class="num">100,300원</td><td class="num">33,500원</td></tr>' +
        '<tr><td><b>3구간</b>4~8톤 미만<small>5톤 공차</small></td><td class="num">128,000원</td><td class="num">39,200원</td></tr>' +
        '<tr><td><b>4구간</b>8~12톤 미만</td><td class="num">154,400원</td><td class="num">50,000원</td></tr>' +
        '<tr><td><b>5구간</b>12톤 이상<small>트랙터 · 버스</small></td><td class="num">174,500원</td><td class="num">61,500원</td></tr>' +
        '</tbody></table>' +
        '<p class="rk897-fee-surch"><b>할증</b> · 야간(20~06시) 30% · 휴일 30%(합산 최대 60%) · 악천후 30% · 특수차 30% · 고속도로 본선 10% · 부가세 포함</p>'
    },
    consent: {
      tag: '동의서', title: '구난동의서', sub: '견인 전 서명 1장 · 전자 서명', icon: '#i-doc',
      body:
        '<div class="rk897-cn" id="rk897Consent">' +
          '<div class="rk897-cn-hd"><b>구난·특수작업 동의서</b><span>전국렉카연대 · 현장 전자 서명</span></div>' +
          '<div class="rk897-cn-price">' +
            '<span class="lb">사전 합의 총 작업 비용</span>' +
            '<b class="amt" id="rk897CnAmt">000원</b>' +
            '<span class="sub" id="rk897CnVatDisp">부가세 별도</span>' +
          '</div>' +
          '<label class="rk897-cn-lb" for="rk897CnAmount">총 작업 비용 (원) — 입력 전에는 000원</label>' +
          '<input class="rk897-inp" id="rk897CnAmount" type="text" inputmode="numeric" placeholder="예: 7500000" autocomplete="off">' +
          '<div class="rk897-seg" role="group" aria-label="부가세 기준">' +
            '<button type="button" id="rk897VatEx" class="is-on" aria-pressed="true">부가세 별도</button>' +
            '<button type="button" id="rk897VatIn" aria-pressed="false">부가세 포함</button>' +
          '</div>' +
          '<div class="rk897-waiver" id="rk897Waiver">' +
            '<b>작업 중 파손 면책 동의</b>' +
            '<p>구난·크레인 인양 작업 특성상 불가피하게 발생할 수 있는 피견인 차량 및 적재물의 추가 파손(외판·범퍼·하체·서스펜션·액슬·적재물 등)에 대하여 당사의 고의 또는 중대한 과실이 없는 한 책임을 지지 않으며, 이의를 제기하지 않음에 동의합니다.</p>' +
          '</div>' +
          '<label class="rk897-chk" id="rk897CnAgreeLb"><input type="checkbox" id="rk897CnAgree"><span>위 내용과 <b>작업 중 파손 면책</b>에 동의합니다</span></label>' +
          '<label class="rk897-cn-lb" for="rk897CnName">성명 (선택)</label>' +
          '<input class="rk897-inp" id="rk897CnName" type="text" placeholder="예: 레키친구 (차주)" autocomplete="off">' +
          '<label class="rk897-cn-lb" for="rk897CnPhone">연락처 (선택)</label>' +
          '<input class="rk897-inp" id="rk897CnPhone" type="tel" placeholder="예: 010-0000-0000" autocomplete="off">' +
          '<label class="rk897-cn-lb">전자 서명란</label>' +
          '<div class="rk897-sigwrap"><canvas id="rk897Sig"></canvas><div class="rk897-sighint" id="rk897SigHint">여기에 손가락으로 서명하세요</div></div>' +
          '<div class="rk897-cn-btns">' +
            '<button type="button" class="sec" id="rk897SigClear">다시 쓰기</button>' +
            '<button type="button" class="ok" id="rk897SigSave">서명 완료 · 확인서 저장</button>' +
          '</div>' +
          '<div class="rk897-cert" id="rk897CertBox" hidden></div>' +
          '<div class="rk897-err" id="rk897CnErr" role="alert" hidden></div>' +
          '<button type="button" class="rk897-voiceopen" id="rk897VoiceOpen">🎙️ 105번 음성 녹음 동의 열기</button>' +
        '</div>'
    },
    photo: {
      tag: '사진', title: '현장 사진', sub: '자체 보관함 · 사진 스택', icon: '#i-image',
      body:
        '<div class="rk897-ph-wrap">' +
          '<button type="button" class="rk897-ph-btn" data-rk897-open="vault">' +
            '<span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="4.4" width="16.8" height="4.6" rx="1.6"/><path d="M5.2 9v9a1.6 1.6 0 0 0 1.6 1.6h10.4a1.6 1.6 0 0 0 1.6-1.6V9"/><path d="M9.8 13.2h4.4"/></svg></span>' +
            '<span class="tx"><b>자체 보관함 열기</b><small>만능 카메라로 찍은 사진 · 영상 · 음성 · 서류 (500MB)</small></span>' +
          '</button>' +
          '<button type="button" class="rk897-ph-btn is-stack" data-rk897-open="stack">' +
            '<span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.6" y="3.6" width="12.8" height="12.8" rx="2.4"/><path d="M15.6 20.4H6a2.4 2.4 0 0 1-2.4-2.4V8.4"/></svg></span>' +
            '<span class="tx"><b>사진 스택 열기</b><small>레키톡 우상단 사진 스택 · 동의서 첨부 · 말풍선에 올리기</small></span>' +
          '</button>' +
          '<p class="rk897-ph-note">가짜 그림 대신, 실제로 찍어 담아 둔 현장 사진을 바로 열어요.</p>' +
        '</div>'
    }
  };

  /* ── 4. DOM 조각 만들기 ──────────────────────────────────────────────── */
  function make(tag, cls, htmlStr) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (htmlStr != null) e.innerHTML = htmlStr;
    return e;
  }

  var ICON_SVG = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5.2v13.6M5.2 12h13.6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  function sprite(id) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="' + id + '"/></svg>';
  }

  /* v912 — 대화방 상단 왼쪽 «빈 흰 원» 수리: 옛 트럭 그림 → 공식 파란 앞머리 로봇 레키 얼굴 */
  var REKKI_AVATAR = 'assets/rekki-avatars/r01_official_blue.webp?v=902';

  /* 머리줄 */
  var head = make('div', 'rk71-head',
    '<button type="button" class="rk71-back" id="rk71Back" aria-label="홈으로 돌아가기">' + ICON_SVG.back + '</button>' +
    '<div class="rk71-id">' +
      '<img src="' + REKKI_AVATAR + '" alt="레키" draggable="false">' +
      '<div class="rk71-id-tx"><b>레키</b><span><i></i>온라인</span></div>' +
    '</div>' +
    /* v915 (157번) — 상단 오른쪽 «전화 아이콘» 삭제 · 폴더 아이콘 = 레키가 검색·판독해 보여 준 사진·결과물을 저장해 모아 보는 «저장 서랍» */
    '<div class="rk71-hbtns">' +
      '<button type="button" class="rk71-hbtn rk71-archbtn" id="rk71ArchBtn" aria-label="저장 서랍 — 레키가 보여 준 사진·판독 결과 모아 보기" title="저장 서랍">' + sprite('#i-folder') +
        '<span class="rk71-badge" id="rk71ArchBadge" hidden>0</span></button>' +
    '</div>');

  /* 통화 영역 (상단 20%) */
  var callPanel = make('section', 'rk71-call',
    '<div class="rk71-call-top">' +
      '<span class="rk71-call-live"><i></i>통화 중</span>' +
      '<span class="rk71-call-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
    '</div>' +
    '<div class="rk71-call-mid">' +
      '<span class="rk71-call-av"><img src="' + REKKI_AVATAR + '" alt=""></span>' +
      '<div class="rk71-call-info"><b>레키</b><span>음성 통화 연결됨</span></div>' +
      '<span class="rk71-call-clock" id="rk71CallClock">00:00</span>' +
    '</div>' +
    '<div class="rk71-call-foot">' +
      '<button type="button" class="rk71-call-end" id="rk71CallEnd" aria-label="통화 종료">' + sprite('#i-phone') + '통화 종료</button>' +
    '</div>');
  callPanel.setAttribute('aria-label', '음성 통화 중 — 레키');

  /* 문서 카드 트레이 */
  var tray = make('div', 'rk71-tray',
    '<div class="rk71-tray-hd"><b id="rk71TrayCount">문서 카드 0장</b><span>탭하면 크게 · × 로 비우기</span></div>' +
    '<div class="rk71-deck" id="rk71Deck"></div>');
  tray.id = 'rk71Tray';
  var trayCount = qs('#rk71TrayCount', tray);
  var deck = qs('#rk71Deck', tray);

  /* 확대 · 보관함 오버레이 */
  var expandEl = make('div', 'rk71-expand');
  expandEl.id = 'rk71Expand';
  var archiveEl = make('div', 'rk71-archive');
  archiveEl.id = 'rk71Archive';
  archiveEl.setAttribute('role', 'dialog');
  archiveEl.setAttribute('aria-label', '저장 서랍');   /* v915 (157번) */

  /* [+] 시트 */
  var plusPop = make('div', 'rk71-pluspop');
  plusPop.id = 'rk71PlusPop';
  plusPop.setAttribute('role', 'dialog');
  plusPop.setAttribute('aria-label', '더보기 — 기능과 문서 카드');
  /* v889(109번 #216775) — «+» 서랍 정리: «말로 다 한다»(우상단 📞와 중복)·«화면 설정» 제거
     → 만능 카메라 · 사진 · 요금표 카드 · 동의서 카드 · 견적서 카드 · 현장 사진 카드 6버튼(3×2)만 깔끔하게 */
  /* v926 (217번) — «+» 메뉴 서랍 정리:
     · «사진»(갤러리)은 만능 카메라 안 갤러리와 중복 → 제거, 그 자리에 «내 도장(직인/서명)» 원터치 칸 추가
     · 옛 단색 선(outline) 아이콘 → 최신 컬러/입체(이모지 글래스 타일) 아이콘으로 전면 교체
     · 2열 균형 짝(10칸 = 5줄 짝) + 맨 아래 «내 도장» 가로 긴 칸 = 딱 맞춤 */
  var PL_ICO_STAMP = '<svg class="rk926-pem-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'
    + '<defs><radialGradient id="rk926StG" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#9f1239"/></radialGradient></defs>'
    + '<rect x="9" y="28" width="30" height="8" rx="4" fill="#fecdd3"/><rect x="9" y="28" width="30" height="8" rx="4" fill="none" stroke="#be123c" stroke-width="1.6"/>'
    + '<rect x="20" y="14" width="8" height="15" rx="4" fill="#fda4af"/><circle cx="24" cy="19" r="11" fill="url(#rk926StG)"/>'
    + '<circle cx="24" cy="19" r="8" fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"/><path d="M24 13.6l1.7 3.4 3.8.5-2.8 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.6 3.8-.5z" fill="#fff"/></svg>';
  var PLUS_ITEMS = [
    { key: 'camera', label: '만능 카메라', em: '📸', act: function () { fireClick('photoBtn'); } },
    { kind: 'fee', label: '표준 요금표', em: '📋' },
    /* v906 (86·85번) — 국토부 표준 「표준 요금 계산서」 1탭 직행 (rk903 3단계 · 부가세 포함) */
    { kind: 'fare', label: '표준 요금 계산서', em: '🧮' },
    { kind: 'consent', label: '구난동의서', em: '✍️' },
    /* v903 (65번) — 남은 모든 문서 원터치 3단계(1/3→2/3→3/3) 1탭 진입: 견적서·청구서·별첨 내역표·출동·사고 보고서·서류 스캔 */
    { kind: 'estimate', label: '견적서', em: '📄' },
    { kind: 'invoice', label: '청구서', em: '💳' },
    { kind: 'annex', label: '별첨 내역표', em: '📊' },
    { kind: 'report', label: '출동·사고 보고서', em: '🚨' },
    { kind: 'scan', label: '서류 스캔', em: '📑' },
    { kind: 'photo', label: '현장 사진', em: '🖼️' },
    { key: 'stamp', label: '내 도장 (직인·서명)', em: 'stamp', wide: true, act: function () { try { if (window.__rkV926 && window.__rkV926.openStamp) window.__rkV926.openStamp(); } catch (e0) {} } }
  ];
  (function buildPlus() {
    var h = '<div class="rk71-plus-hd">기능은 그대로 · 문서는 1탭 원터치로 열려요</div><div class="rk71-plus-grid">';
    PLUS_ITEMS.forEach(function (it, i) {
      if (it.sep) { h += '<div class="rk71-plus-sep"></div>'; return; }
      h += '<button type="button" class="rk71-plus-item' + (it.wide ? ' rk926-wide' : '') + (it.kind === 'photo' ? ' rk926-photo' : '') + '" data-idx="' + i + '"' +
        (it.kind ? ' data-kind="' + it.kind + '"' : '') + (it.key ? ' data-key="' + it.key + '"' : '') + '>' +
        '<span class="rk71-plus-ico">' + (it.em === 'stamp' ? PL_ICO_STAMP : ('<span class="rk926-pem" aria-hidden="true">' + it.em + '</span>')) + '</span>' + esc(it.label) + '</button>';
    });
    h += '</div>';
    plusPop.innerHTML = h;
  })();
  function fireClick(id) {
    var b = document.getElementById(id);
    if (b) { try { b.click(); } catch (e) {} }
  }

  /* 토스트 */
  var toastEl = make('div', 'rk71-toast');
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');

  /* [+] 버튼 — 기존 입력 알약 앞에 끼운다 */
  var plusBtn = make('button', 'rk71-plusbtn', ICON_SVG.plus);
  plusBtn.type = 'button';
  plusBtn.id = 'rk71PlusBtn';
  plusBtn.setAttribute('aria-label', '더보기 — 기능 · 문서 카드');
  plusBtn.setAttribute('aria-haspopup', 'dialog');
  plusBtn.setAttribute('aria-expanded', 'false');

  var trBarTop = qs('.tr-bar-top', inputBar);
  var typeWrap = qs('#typeWrap', inputBar);
  if (trBarTop && typeWrap) trBarTop.insertBefore(plusBtn, typeWrap);

  /* chatPane 안에 끼워 넣기 (기존 #bubbles·#inputBar 는 그대로 둔다) */
  chatPane.insertBefore(head, chatPane.firstChild);
  chatPane.insertBefore(callPanel, head.nextSibling);
  chatPane.insertBefore(tray, inputBar);
  chatPane.insertBefore(expandEl, inputBar);
  chatPane.insertBefore(archiveEl, inputBar);
  chatPane.appendChild(plusPop);
  chatPane.appendChild(toastEl);

  /* ── 5. 상태 ─────────────────────────────────────────────────────────── */
  var active = false;
  var entered = false;      /* 사용자가 대화방에 들어옴(입력칸·말하기·시트 터치) — 첫 화면 자동 접힘과 구분 */
  var call = { on: false, startedAt: 0, timer: 0 };
  var expandedId = null;
  var newCardId = null;
  var keepTimer = 0;
  var keepDelayTimer = 0;
  var toastTimer = 0;
  var cardSeq = 0;
  var lastDecorateRaf = 0;

  /* ── 6. 활성 상태(대화방 전체 화면일 때만) ───────────────────────────── */
  function isChatMode() {
    if (!root || !chatPane) return false;
    if (!entered) return false;                 /* 첫 화면 자동 접힘(fresh 대기)과 구분 */
    /* v940 — 다른 화면(통합 서류 docset 등)을 열면 톡방 전체화면(rk71-min)을 벗어난다: 서류가 채팅에 가려지지 않게 */
    try { if (window.__talk && window.__talk.state && window.__talk.state.view && window.__talk.state.view !== 'home') return false; } catch (e940v) {}
    var cs = getComputedStyle(chatPane);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = chatPane.getBoundingClientRect();
    var vh = window.innerHeight || 915;
    if (r.height < vh * 0.85) return false;     /* 홈과 나눠 보는 작은 톡방(187px)은 제외 */
    var appPane = document.getElementById('appPane');
    if (appPane) {
      var ap = appPane.getBoundingClientRect();
      if (ap.height > Math.max(64, vh * 0.12)) return false;  /* 위 화면이 펼쳐져 있으면 제외 */
    }
    return true;
  }
  function startKeepAlive() {
    if (keepTimer) return;
    /* 미리보기 전용: 대화방을 보는 동안 talk-mode 자동 말림(4.5초)에 화면이 풀리지 않게 유지.
       홈으로 나가면(뒤로 버튼) 즉시 멈춘다. */
    keepTimer = setInterval(function () {
      if (!isChatMode()) return;
      syncHasText();
      try {
        if (window.__talk && typeof window.__talk.noteActivity === 'function') {
          window.__talk.noteActivity();
          if (typeof window.__talk.updateAuto === 'function') window.__talk.updateAuto();
        }
      } catch (e) {}
    }, 1200);
  }
  function scheduleKeepAlive() {
    if (keepTimer || keepDelayTimer) return;
    keepDelayTimer = setTimeout(function () {
      keepDelayTimer = 0;
      if (isChatMode()) startKeepAlive();
    }, 600);
  }
  function stopKeepAlive() {
    if (keepDelayTimer) { clearTimeout(keepDelayTimer); keepDelayTimer = 0; }
    if (keepTimer) { clearInterval(keepTimer); keepTimer = 0; }
  }
  function markEntered() {
    if (entered) return;
    entered = true;
    setTimeout(syncActive, 0);
  }
  on(chatPane, 'pointerdown', markEntered, true);
  on(chatPane, 'touchstart', markEntered, true);
  on(chatPane, 'focusin', markEntered, true);
  on(chatPane, 'keydown', markEntered, true);

  function syncActive() {
    var on = isChatMode();
    if (on === active) {
      if (on) syncHasText();
      /* v940 — 다른 화면(통합 서류 등)으로 갔는데 브리지(rk889)가 걸어 둔 rk71-min 이 남아 있으면 벗긴다 */
      if (!on && html.classList.contains('rk71-min')) { try { html.classList.remove('rk71-min'); } catch (e940r) {} }
      return;
    }
    active = on;
    html.classList.toggle('rk71-min', on);
    if (on) {
      syncHasText();
      scheduleKeepAlive();
      decorate();
      renderAll();
      if (!store.ready) store.hydrate().then(function () { renderAll(); });
    } else {
      stopKeepAlive();
      closePlus();
      collapseCard();
      closeArchive();
      if (call.on) endCall(true);
    }
  }

  var moRoot = new MutationObserver(function () { syncActive(); });
  moRoot.observe(root, { attributes: true, attributeFilter: ['data-mode', 'class', 'style'] });
  moRoot.observe(chatPane, { attributes: true, attributeFilter: ['class', 'style'] });
  on(document, 'click', function () { setTimeout(syncActive, 0); }, true);
  on(textInput, 'focus', function () { setTimeout(syncActive, 0); });
  on(window, 'resize', function () { setTimeout(syncActive, 0); });
  /* 레이아웃 전환(높이 애니메이션)까지 놓치지 않게 가벼운 확인 주기 (상태 변화 없으면 즉시 반환) */
  setInterval(function () { syncActive(); }, 250);
  /* 기존 타자기 안내(rk851)가 네이티브 placeholder 를 비우면 즉시 «메시지 입력» 으로 되돌림 */
  try {
    new MutationObserver(function () {
      if (active && !(textInput.value && textInput.value.trim()) && textInput.placeholder !== '메시지 보내기') {
        textInput.placeholder = '메시지 보내기';
      }
    }).observe(textInput, { attributes: true, attributeFilter: ['placeholder'] });
  } catch (ePh0) {}

  /* ── 7. 말풍선 날짜·시간 장식 + 계정 저장 ───────────────────────────── */
  function isRealRow(row) {
    if (!row || !row.classList) return false;
    if (!row.classList.contains('tr-msg')) return false;
    if (row.classList.contains('sys')) return false;
    if (row.classList.contains('rk850-promo')) return false;
    return true;
  }
  function decorate() {
    if (!active) return;
    if (lastDecorateRaf) return;
    lastDecorateRaf = requestAnimationFrame(function () {
      lastDecorateRaf = 0;
      decorateNow();
    });
  }
  function decorateNow() {
    if (!active) return;
    syncHasText();
    var rows = [];
    for (var i = 0; i < bubbles.children.length; i++) {
      var ch = bubbles.children[i];
      if (ch.classList && ch.classList.contains('tr-msg') && isRealRow(ch)) rows.push(ch);
    }
    /* ① 날짜 구분선 — 날짜가 바뀌는 첫 말풍선 앞에 하나씩 (이미 맞으면 건드리지 않음) */
    var prevKey = '';
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var ts = Number(row.getAttribute('data-rk71-ts'));
      if (!ts) { ts = now(); row.setAttribute('data-rk71-ts', String(ts)); }
      var key = dayKey(ts);
      if (key !== prevKey) {
        var prev = row.previousElementSibling;
        if (!prev || !prev.classList.contains('rk71-date') || prev.getAttribute('data-day') !== key) {
          /* 같은 날짜 구분선이 다른 자리에 남아 있으면 그대로 두고, 여기만 새로 끼운다 */
          var dv = make('div', 'rk71-date', esc(dateLabel(ts)));
          dv.setAttribute('data-day', key);
          bubbles.insertBefore(dv, row);
        }
        prevKey = key;
      }
      /* ② 말풍선 옆 시간 */
      if (!row.classList.contains('pending') && !row.classList.contains('rk71-notime')) {
        if (!qs('.rk71-time', row)) {
          var tm = make('span', 'rk71-time', esc(timeLabel(ts)));
          row.appendChild(tm);
        }
      }
      /* ③ 계정 저장소에 메시지 기록 (계정별 messages[]) */
      if (!row.getAttribute('data-rk71-mid')) {
        var bub = qs('.tr-bub', row);
        var txt = bub ? String(bub.textContent || '').replace(/\s+/g, ' ').trim() : '';
        var hasDots = !!(bub && qs('.tr-dots', bub));
        if (txt && !hasDots) {
          var mid = 'm_' + ts.toString(36) + '_' + r;
          row.setAttribute('data-rk71-mid', mid);
          store.appendMessage({ id: mid, who: row.classList.contains('user') ? 'user' : 'ai', text: txt, at: ts });
        }
      }
    }
    /* 고아 날짜 구분선 정리 (대화 지우기·말풍선 삭제 때) */
    var divs = bubbles.querySelectorAll('.rk71-date');
    for (var d = 0; d < divs.length; d++) {
      var nx = divs[d].nextElementSibling;
      if (!nx || !nx.classList || !nx.classList.contains('tr-msg') || !isRealRow(nx) ||
          nx.getAttribute('data-rk71-ts') == null || dayKey(Number(nx.getAttribute('data-rk71-ts'))) !== divs[d].getAttribute('data-day')) {
        if (divs[d].parentNode) divs[d].parentNode.removeChild(divs[d]);
      }
    }
    if (bubbles.scrollHeight - bubbles.scrollTop - bubbles.clientHeight < 140) {
      try { bubbles.scrollTop = bubbles.scrollHeight; } catch (e) {}
    }
  }
  var moBubbles = new MutationObserver(function () { decorate(); });
  moBubbles.observe(bubbles, { childList: true, subtree: true, characterData: true });
  store.onChange(function () { if (active) renderAll(); });

  /* ── 8. 문서 카드 트레이 · 확대 · 보관함 ─────────────────────────────── */
  function renderAll() {
    renderTray();
    renderBadge();
    if (expandedId) renderExpanded();
    if (archiveEl.classList.contains('is-on')) renderArchive();
  }
  function renderBadge() {
    var n = (store.data.archive || []).length;
    var badge = document.getElementById('rk71ArchBadge');
    if (!badge) return;
    badge.textContent = String(n);
    badge.hidden = n === 0;
    var ab = document.getElementById('rk71ArchBtn');
    if (ab) ab.setAttribute('aria-label', '저장 서랍 — 저장한 결과·사진 ' + n + '개');
  }
  function cardMeta(kind) {
    return CARD_KINDS[kind] || { tag: '문서', title: '문서 카드', sub: '', icon: '#i-doc', body: '' };
  }
  function renderTray() {
    if (!deck) return;
    var cards = (store.data && store.data.cards) || [];
    var has = cards.length > 0;
    tray.classList.toggle('is-on', has);
    if (!has) {
      deck.innerHTML = '';
      trayCount.textContent = '문서 카드 0장';
      return;
    }
    var deckW = deck.clientWidth || (chatPane.clientWidth - 24);
    var n = cards.length;
    var gap = 76;
    var cardW = Math.max(190, deckW - (n - 1) * gap);
    var htmlStr = '';
    cards.forEach(function (c, i) {
      var m = cardMeta(c.kind);
      var cls = 'rk71-card' + (i === n - 1 ? ' is-front' : '') + (newCardId === c.id ? ' is-new' : '');
      htmlStr += '<button type="button" class="' + cls + '" data-id="' + esc(c.id) + '" data-kind="' + esc(c.kind) + '"' +
        ' style="left:' + (i * gap) + 'px;width:' + cardW + 'px;z-index:' + (i + 1) + '"' +
        ' aria-label="' + esc((c.title || m.title) + ' — 탭하면 크게 보기') + '">' +
        '<span class="rk71-card-side">' +
          '<span class="rk71-card-ico">' + sprite(m.icon) + '</span>' +
          '<span class="rk71-card-tag">' + esc(m.tag) + '</span>' +
        '</span>' +
        '<span class="rk71-card-tx"><b>' + esc(c.title || m.title) + '</b><em>' + esc(c.sub || m.sub) + '</em></span>' +
        '<span class="rk71-card-x" role="button" aria-label="카드 비우기" data-rk71-x="1">' + ICON_SVG.x + '</span>' +
        '</button>';
    });
    deck.innerHTML = htmlStr;
    trayCount.textContent = '문서 카드 ' + n + '장';
    newCardId = null;
  }
  function overlayBounds(el) {
    if (!el) return;
    var cr = chatPane.getBoundingClientRect();
    var topEl = call.on ? callPanel : head;
    var top = (topEl && topEl.getBoundingClientRect().bottom - cr.top) || 56;
    var bottom = cr.bottom - inputBar.getBoundingClientRect().top;
    el.style.top = Math.round(top + 6) + 'px';
    el.style.bottom = Math.round(bottom + 6) + 'px';
  }
  function renderExpanded() {
    if (!expandedId) { expandEl.classList.remove('is-on'); expandEl.innerHTML = ''; return; }
    var card = null;
    (store.data.cards || []).forEach(function (c) { if (c.id === expandedId) card = c; });
    if (!card) { collapseCard(); return; }
    var m = cardMeta(card.kind);
    expandEl.innerHTML =
      '<div class="rk71-xcard" role="document" aria-label="' + esc((card.title || m.title) + ' 크게 보기') + '">' +
        '<div class="rk71-xcard-hd">' +
          '<span class="rk71-card-ico">' + sprite(m.icon) + '</span>' +
          '<div class="rk71-xcard-tt"><b>' + esc(card.title || m.title) + '</b><span>' + esc(card.sub || m.sub) + '</span></div>' +
          '<button type="button" class="rk71-xclose" data-rk71-xclose="1" aria-label="카드 비우기">' + ICON_SVG.x + '</button>' +
        '</div>' +
        '<div class="rk71-xcard-body">' + m.body + '</div>' +
        '<div class="rk71-xcard-foot">카드를 다시 탭하면 트레이로 접혀요</div>' +
      '</div>';
    overlayBounds(expandEl);
    expandEl.classList.add('is-on');
  }
  function expandCard(id) {
    expandedId = id;
    closeArchive();
    renderExpanded();
  }
  function collapseCard() {
    expandedId = null;
    expandEl.classList.remove('is-on');
    expandEl.innerHTML = '';
  }
  function renderArchive() {
    if (!archiveEl) return;
    var list = (store.data && store.data.archive) || [];
    /* v915 (157번) — 폴더 아이콘 = «저장 서랍»: 레키가 검색·판독해 보여 준 사진·결과물을 저장하고 모아 보는 서랍(누르면 아래로 펼쳐짐) */
    var h = '<div class="rk71-arc-hd"><b>저장 서랍</b>' +
      '<span>' + (list.length ? list.length + '개 · 저장한 결과·사진' : '저장한 결과·사진이 없어요') + '</span>' +
      '<button type="button" class="rk71-xclose" id="rk71ArcClose" aria-label="저장 서랍 닫기">' + ICON_SVG.x + '</button></div>' +
      '<p class="rk71-arc-lead">레키가 검색·판독해 보여 준 사진과 결과물을 저장해 두고 여기서 모아 봐요.</p>';
    if (!list.length) {
      h += '<div class="rk71-arc-empty"><b>저장한 결과·사진이 없어요</b>' +
        '<span>레키가 보여 준 사진·판독 결과·카드는 여기로 모여요 · 카드가 4장째 들어오면 가장 오래된 카드도 지워지지 않고 여기로 옮겨져요</span></div>';
    } else {
      h += '<div class="rk71-arc-list">';
      list.forEach(function (c) {
        var m = cardMeta(c.kind);
        h += '<div class="rk71-arc-item" data-id="' + esc(c.id) + '" data-kind="' + esc(c.kind) + '">' +
          '<span class="rk71-card-ico">' + sprite(m.icon) + '</span>' +
          '<span class="rk71-arc-tx"><b>' + esc(c.title || m.title) + '</b>' +
            '<em>' + esc(m.tag) + ' · ' + esc(timeLabel(c.archivedAt || c.at || now())) + ' 보관</em></span>' +
          '<span class="rk71-arc-btns">' +
            '<button type="button" class="rk71-arc-btn is-restore" data-rk71-arc="restore">꺼내기</button>' +
            '<button type="button" class="rk71-arc-btn" data-rk71-arc="delete">삭제</button>' +
          '</span></div>';
      });
      h += '</div>';
    }
    archiveEl.innerHTML = h;
    overlayBounds(archiveEl);
  }
  function openArchive() {
    collapseCard();
    closePlus();
    if (toastEl) toastEl.classList.remove('is-on');
    renderArchive();
    archiveEl.classList.add('is-on');
    /* v915 (157번) — 저장 서랍 열림 = LIFO 1겹: 뒤로가기 1번이면 서랍만 닫히고 대화방은 그대로 */
    try {
      if (!archiveEl.__rk915hist && typeof window.rkHistPushFn === 'function') {
        window.rkHistPushFn('rk71archive', function () { closeArchive(true); });
        archiveEl.__rk915hist = 1;
      }
    } catch (eH915) {}
  }
  function closeArchive(silent) {
    var was = archiveEl.classList.contains('is-on');
    archiveEl.classList.remove('is-on');
    if (!was) return;
    if (silent) { archiveEl.__rk915hist = 0; return; }
    if (archiveEl.__rk915hist) {
      archiveEl.__rk915hist = 0;
      try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rk71archive'); } catch (eW915) {}
    }
  }

  /* ── 9. 카드 동작 ────────────────────────────────────────────────────── */
  function addCard(kind) {
    var m = CARD_KINDS[kind];
    if (!m) return Promise.resolve(null);
    cardSeq += 1;
    var card = {
      id: 'c_' + now().toString(36) + '_' + cardSeq,
      kind: kind, title: m.title, sub: m.sub, at: now()
    };
    return store.addCard(card).then(function (res) {
      newCardId = card.id;
      renderAll();
      if (res && res.archived) {
        toast('가장 오래된 카드를 보관함으로 옮겼어요');
      }
      return res;
    });
  }
  function removeCard(id) {
    return store.removeCard(id).then(function (removed) {
      if (expandedId === id) collapseCard();
      renderAll();
      if (removed) toast('카드를 비웠어요');
      return removed;
    });
  }
  function restoreArchived(id) {
    return store.restoreArchived(id).then(function (res) {
      renderAll();
      if (res && res.archived) toast('보관함에서 꺼냈어요 · 가장 오래된 카드는 보관함으로');
      else toast('보관함에서 꺼냈어요');
      return res;
    });
  }
  function deleteArchived(id) {
    return store.deleteArchived(id).then(function (removed) {
      renderAll();
      if (removed) toast('보관함에서 삭제했어요');
      return removed;
    });
  }
  on(deck, 'click', function (e) {
    var cardEl = e.target && e.target.closest ? e.target.closest('.rk71-card') : null;
    if (!cardEl) return;
    var id = cardEl.getAttribute('data-id');
    if (e.target.closest('[data-rk71-x]')) { e.preventDefault(); e.stopPropagation(); removeCard(id); return; }
    expandCard(id);
  });
  on(expandEl, 'click', function (e) {
    /* v897 — 구난동의서 실서명 카드(서명·다시 쓰기·저장·음성 동의·토글) 안 조작은 카드를 접지 않는다 */
    if (e.target && e.target.closest && e.target.closest('#rk897Consent')) return;
    if (e.target.closest('[data-rk71-xclose]')) {
      e.preventDefault(); e.stopPropagation();
      if (expandedId) removeCard(expandedId);
      return;
    }
    collapseCard();
  });
  on(archiveEl, 'click', function (e) {
    if (e.target.closest('#rk71ArcClose')) { closeArchive(); return; }
    var btn = e.target.closest('button[data-rk71-arc]');
    if (!btn) return;
    var item = btn.closest('.rk71-arc-item');
    if (!item) return;
    var id = item.getAttribute('data-id');
    if (btn.getAttribute('data-rk71-arc') === 'restore') restoreArchived(id);
    else deleteArchived(id);
  });

  /* ── 10. 음성 통화 2:8 ───────────────────────────────────────────────── */
  function tickCall() {
    var sec = Math.floor((now() - call.startedAt) / 1000);
    var c = document.getElementById('rk71CallClock');
    if (c) c.textContent = clockLabel(sec);
  }
  function startCall() {
    if (call.on) return;
    call.on = true;
    call.startedAt = now();
    html.classList.add('rk71-callon');
    var c = document.getElementById('rk71CallClock');
    if (c) c.textContent = '00:00';
    clearInterval(call.timer);
    call.timer = setInterval(tickCall, 500);
    closePlus(); closeArchive(); collapseCard();
    overlayBounds(expandEl);
  }
  function endCall(silent) {
    if (!call.on) return;
    var sec = Math.floor((now() - call.startedAt) / 1000);
    call.on = false;
    clearInterval(call.timer); call.timer = 0;
    html.classList.remove('rk71-callon');
    if (!silent) {
      try {
        if (window.__talk && typeof window.__talk.addBubble === 'function') {
          window.__talk.addBubble('sys', '통화가 종료되었어요 · ' + clockLabel(sec));
        }
      } catch (e) {}
      setTimeout(decorate, 30);
    }
  }

  /* ── 11. 입력 한 줄 · [+] 시트 ──────────────────────────────────────── */
  function syncHasText() {
    var has = !!(textInput.value && textInput.value.trim().length);
    inputBar.classList.toggle('rk71-hastext', has);
    if (active && !has && textInput.placeholder !== '메시지 보내기') {
      try { textInput.placeholder = '메시지 보내기'; } catch (e) {}
    }
  }
  on(textInput, 'input', function () { syncHasText(); });
  on(textInput, 'keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    if (e.defaultPrevented) return;             /* 기존 talk-mode 가 이미 전송함 */
    if (!textInput.value || !textInput.value.trim()) return;
    e.preventDefault();
    var sb = document.getElementById('sendBtn');
    if (sb) sb.click();
    syncHasText();
  }, true);
  function positionPlus() {
    var cr = chatPane.getBoundingClientRect();
    var ir = inputBar.getBoundingClientRect();
    plusPop.style.bottom = Math.max(8, Math.round(cr.bottom - ir.top + 8)) + 'px';
  }
  /* v929 (248 P1-6) — «+ 서랍»도 LIFO 한 겹: 뒤로 1번 = 서랍만 닫힘 (음성대화방과 겹치며 남지 않는다) */
  var PLUS_KEY = 'x:rk71plus';
  function plusStk() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e0) { return null; } }
  function plusStkPush() {
    var st = plusStk(); if (!st) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === PLUS_KEY) return true;
    st.push({ key: PLUS_KEY, closeFn: function () { closePlus(true); } });
    try { history.pushState({ rkTalk: 1, d: st.length, k: PLUS_KEY }, '', location.href); } catch (e1) {}
    return true;
  }
  function plusStkRemove() {
    var st = plusStk(); if (!st) return false;
    for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === PLUS_KEY) {
      var wasTop = (i === st.length - 1); st.splice(i, 1);
      if (wasTop) { try { history.back(); } catch (e2) {} }
      return true;
    }
    return false;
  }
  function openPlus() {
    positionPlus();
    plusPop.classList.add('is-on');
    plusBtn.setAttribute('aria-expanded', 'true');
    plusStkPush();
  }
  function closePlus(fromHist) {
    if (!plusPop.classList.contains('is-on')) return;
    plusPop.classList.remove('is-on');
    plusBtn.setAttribute('aria-expanded', 'false');
    if (!fromHist) plusStkRemove();
  }
  function togglePlus() { if (plusPop.classList.contains('is-on')) closePlus(); else openPlus(); }
  on(plusBtn, 'click', function (e) { e.preventDefault(); e.stopPropagation(); togglePlus(); });
  on(plusPop, 'click', function (e) {
    var it = e.target.closest ? e.target.closest('.rk71-plus-item') : null;
    if (!it) return;
    e.preventDefault(); e.stopPropagation();
    var idx = Number(it.getAttribute('data-idx'));
    var item = PLUS_ITEMS[idx];
    if (!item) return;
    if (item.kind) { closePlus(); addCard(item.kind); }
    else if (typeof item.act === 'function') { closePlus(); item.act(); }
  });
  on(document, 'pointerdown', function (e) {
    if (!plusPop.classList.contains('is-on')) return;
    var t = e.target;
    if (t && t.closest && (t.closest('#rk71PlusPop') || t.closest('#rk71PlusBtn'))) return;
    closePlus();
  }, true);
  on(document, 'keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (plusPop.classList.contains('is-on')) { closePlus(); return; }
    if (archiveEl.classList.contains('is-on')) { closeArchive(); return; }
    if (expandedId) { collapseCard(); return; }
    if (call.on) endCall(false);
  });

  /* 4번째 카드가 오면 트레이 폭이 줄어든다 → 폭 재계산 */
  on(window, 'resize', function () { if (active) renderTray(); });

  /* ── 12. 토스트 ──────────────────────────────────────────────────────── */
  function toast(msg) {
    if (!toastEl) return;
    var cr = chatPane.getBoundingClientRect();
    var anchor = tray.classList.contains('is-on') ? tray.getBoundingClientRect().top : inputBar.getBoundingClientRect().top;
    toastEl.style.bottom = Math.max(12, Math.round(cr.bottom - anchor + 10)) + 'px';
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  /* ── 13. 머리줄 버튼 ────────────────────────────────────────────────── */
  on(document.getElementById('rk71Back'), 'click', function (e) {
    e.preventDefault(); e.stopPropagation();
    entered = false;
    stopKeepAlive();
    var hb = document.getElementById('homeBtn');
    if (hb) { try { hb.click(); } catch (e1) {} }
    setTimeout(syncActive, 60);
    setTimeout(syncActive, 420);
  });
  on(document.getElementById('rk71CallBtn'), 'click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (call.on) endCall(false); else startCall();
  });
  on(document.getElementById('rk71CallEnd'), 'click', function (e) {
    e.preventDefault(); e.stopPropagation();
    endCall(false);
  });
  on(document.getElementById('rk71ArchBtn'), 'click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (archiveEl.classList.contains('is-on')) closeArchive(); else openArchive();
  });

  /* ── 14. 공개 API (검증·다른 기기 계약 확인용) ───────────────────────── */
  window.__rk71Chat = {
    version: VERSION,
    store: store,
    adapter: adapter,
    MAX_CARDS: MAX_CARDS,
    /* 같은 모의 서버를 보는 '다른 기기' 저장소를 만든다 (계정 기준 동기화 계약 검증) */
    createDevice: function (accountId) {
      var s = new AccountStore(accountId || store.accountId, adapter);
      return s.hydrate().then(function () { return s; });
    },
    addCard: addCard,
    removeCard: removeCard,
    restoreArchived: restoreArchived,
    deleteArchived: deleteArchived,
    expandCard: expandCard,
    collapseCard: collapseCard,
    openArchive: openArchive,
    closeArchive: closeArchive,
    openPlus: openPlus,
    closePlus: closePlus,
    startCall: startCall,
    endCall: endCall,
    toast: toast,
    format: { dayKey: dayKey, dateLabel: dateLabel, timeLabel: timeLabel, clockLabel: clockLabel },
    state: function () {
      return {
        active: active,
        inChat: isChatMode(),
        call: {
          on: call.on,
          secs: call.on ? Math.floor((now() - call.startedAt) / 1000) : 0,
          clock: (document.getElementById('rk71CallClock') || {}).textContent || ''
        },
        accountId: store.accountId,
        sync: { state: store.syncState, rev: store.rev, lastSyncAt: store.lastSyncAt },
        cards: clone((store.data && store.data.cards) || []),
        archive: clone((store.data && store.data.archive) || []),
        messages: clone((store.data && store.data.messages) || []),
        expandedId: expandedId,
        archiveOpen: archiveEl.classList.contains('is-on'),
        plusOpen: plusPop.classList.contains('is-on'),
        trayOn: tray.classList.contains('is-on'),
        hasText: inputBar.classList.contains('rk71-hastext')
      };
    }
  };

  /* ── 15. 시작 ────────────────────────────────────────────────────────── */
  store.hydrate().then(function () { if (active) renderAll(); });
  syncActive();
  setTimeout(syncActive, 300);

})();
