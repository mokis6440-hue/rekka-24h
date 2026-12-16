/* ══════════════════════════════════════════════════════════════════════════
   v611 (#96212·#96236) — 관리자 [ 영상·속보 ] 탭
     · 지금까지 제작한 홍보·시네마틱·미니TV·광고 영상을 한 목록에 전부 올린다.
     · 각 영상: [켜짐/꺼짐] 활성화 · [위로/아래로] 순서 · [미리보기] · [맨 앞으로(교체)]
     · 저장하면 서버(KV /api/vid/board)에 남아 대문 메인 모니터 TV 의 홍보영상 채널이
       그 목록·순서 그대로 순환한다(모든 폰·PC 에 같은 순서).
     · 같은 화면 아래에 실시간 사고제보 목록 — [내리기]/[올리기]/[삭제] 스위치.
       (내리면 대문 TV 1순위 속보로 다시 자동 재생되지 않는다)
   이모지 금지 규칙 — 그림문자 없이 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkVid611) return;
  window.__rkVid611 = 1;

  var RK = 'https://rekka-fleet.mokis6440.workers.dev';

  /* ── 지금까지 만든 영상 목록(public-rekka-app/assets) ─────────────────── */
  var CAT = [
    {
      g: '앱 안내영상 (분할·기능)', items: [
        { src: 'assets/guide-videos/21.mp4', title: '2·3·4분할 화면 안내 v622', on: 1 }
      ]
    },
    {
      g: '대표 홍보영상', items: [
        { src: 'assets/rekka-promo-allinone-v18-final.mp4', title: '올인원 홍보 v18 (대표 본편)', on: 1 },
        { src: 'assets/rekka-promo-allinone-v17.mp4', title: '올인원 홍보 v17', on: 1 },
        { src: 'assets/rekka-promo-allinone-v16b.mp4', title: '올인원 홍보 v16b (9개월 최종)', on: 1 },
        { src: 'assets/rekka-promo-allinone-v14.mp4', title: '올인원 홍보 v14', on: 1 },
        { src: 'assets/rekka-playstore-promo-v5.mp4', title: '플레이스토어 홍보 v5', on: 1 },
        { src: 'assets/rekka-playstore-promo-v4.mp4', title: '플레이스토어 홍보 v4' },
        { src: 'assets/rekka-playstore-promo-v3.mp4', title: '플레이스토어 홍보 v3' },
        { src: 'assets/rekka-promo-v5-hero.mp4', title: '히어로 홍보 v5' },
        { src: 'assets/rekka-ad-promo-v546.mp4', title: '광고 홍보 v546', on: 1 }
      ]
    },
    {
      g: '시네마틱 · 3D 레키', items: [
        { src: 'assets/rekki-night-drive.mp4', title: '레키 야간 주행 시네마틱', on: 1 },
        { src: 'assets/rekki-bridge-hero.mp4', title: '레키 대교 히어로' },
        { src: 'assets/rekki-blockbuster-mobile.mp4', title: '레키 블록버스터 (모바일)' },
        { src: 'assets/rekki-tunnel-fog.mp4', title: '레키 터널 안개' },
        { src: 'assets/rekki-guard-deny.mp4', title: '경호 레키 출입금지' }
      ]
    },
    {
      g: '미니TV (모니터 맞춤)', items: [
        { src: 'assets/mini-tv-road.mp4', title: '미니TV 도로 주행', on: 1 },
        { src: 'assets/mini-tv-crane.mp4', title: '미니TV 크레인 구난', on: 1 },
        { src: 'assets/mini-tv-drive.mp4', title: '미니TV 출동 주행' },
        { src: 'assets/mini-tv-map.mp4', title: '미니TV 지도 관제' },
        { src: 'assets/mini-tv-fee.mp4', title: '미니TV 요금 계산' },
        { src: 'assets/mini-tv-docs.mp4', title: '미니TV 서류 작성' },
        { src: 'assets/mini-tv-fleet.mp4', title: '미니TV 물류 관제' },
        { src: 'assets/mini-tv-menu.mp4', title: '미니TV 메뉴 안내' },
        { src: 'assets/mini-tv-scan.mp4', title: '미니TV 사진 판독' },
        { src: 'assets/mini-tv-translate.mp4', title: '미니TV 통역 상담' },
        { src: 'assets/mini-tv-night-brake.mp4', title: '미니TV 야간 제동' },
        { src: 'assets/mini-tv-rekki-hello.mp4', title: '미니TV 레키 인사' },
        { src: 'assets/mini-tv-rekki-idle.mp4', title: '미니TV 레키 대기' },
        { src: 'assets/mini-tv-rekki-talk.mp4', title: '미니TV 레키 대화' }
      ]
    },
    {
      g: '엑시언트 6계절 · 현장', items: [
        { src: 'assets/xcient-0-orbit-blue.mp4', title: '엑시언트 궤도 블루' },
        { src: 'assets/xcient-1-dusk-blue.mp4', title: '엑시언트 새벽 블루' },
        { src: 'assets/xcient-2-rain-blue.mp4', title: '엑시언트 비 블루' },
        { src: 'assets/xcient-3-spring-blue.mp4', title: '엑시언트 봄 블루' },
        { src: 'assets/xcient-4-summer-blue.mp4', title: '엑시언트 여름 블루' },
        { src: 'assets/xcient-5-autumn-blue.mp4', title: '엑시언트 가을 블루' },
        { src: 'assets/xcient-6-winter-blue.mp4', title: '엑시언트 겨울 블루' },
        { src: 'assets/xcient-7-traffic-blue.mp4', title: '엑시언트 정체 블루' },
        { src: 'assets/xcient-8-reverse.mp4', title: '엑시언트 후진 사이렌' },
        { src: 'assets/xcient-blue-3-rescue.mp4', title: '엑시언트 블루 구난' },
        { src: 'assets/xcient-mid-3trucks-drone.mp4', title: '엑시언트 3대 드론뷰' }
      ]
    },
    {
      g: '20개 메뉴 안내영상', items: [
        { src: 'assets/guide-videos/01.mp4', title: '01 고속도로 CCTV' },
        { src: 'assets/guide-videos/02.mp4', title: '02 표준요금 계산' },
        { src: 'assets/guide-videos/03.mp4', title: '03 AI 카메라 판독' },
        { src: 'assets/guide-videos/04.mp4', title: '04 레키 상담' },
        { src: 'assets/guide-videos/05.mp4', title: '05 내 차 등록' },
        { src: 'assets/guide-videos/06.mp4', title: '06 내 차 정보' },
        { src: 'assets/guide-videos/07.mp4', title: '07 업체·고객 등록' },
        { src: 'assets/guide-videos/08.mp4', title: '08 업체 검색' },
        { src: 'assets/guide-videos/09.mp4', title: '09 법인·물류 ERS' },
        { src: 'assets/guide-videos/10.mp4', title: '10 물류 관제' },
        { src: 'assets/guide-videos/11.mp4', title: '11 가족·모임방' },
        { src: 'assets/guide-videos/12.mp4', title: '12 실시간 위치' },
        { src: 'assets/guide-videos/13.mp4', title: '13 만능 문서·동의서' },
        { src: 'assets/guide-videos/14.mp4', title: '14 세금계산서 · 사업자등록증 자동입력' },
        { src: 'assets/guide-videos/15.mp4', title: '15 명함 저장' },
        { src: 'assets/guide-videos/16.mp4', title: '16 유튜브·네이버 검색' },
        { src: 'assets/guide-videos/17.mp4', title: '17 전화·비상콜' },
        { src: 'assets/guide-videos/18.mp4', title: '18 생활·기상 정보' },
        { src: 'assets/guide-videos/19.mp4', title: '19 이용안내·FAQ' },
        { src: 'assets/guide-videos/20.mp4', title: '20 관리자·라이드청구' }
      ]
    }
  ];

  var S = { loaded: false, items: [], reports: [], live: '', msg: '', busy: 0, previewSrc: '', open: {} };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function key() { try { return localStorage.getItem('rk_admin_key_v1') || ''; } catch (e) { return ''; } }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }

  function flatDefault() {
    var out = [];
    for (var i = 0; i < CAT.length; i++) {
      for (var j = 0; j < CAT[i].items.length; j++) {
        var it = CAT[i].items[j];
        out.push({ src: it.src, title: it.title, on: it.on ? 1 : 0, sec: 0, g: CAT[i].g });
      }
    }
    return out;
  }
  function normItem(it, ix) {
    var src = String((it && it.src) || '').trim();
    var dflt = null;
    for (var i = 0; i < CAT.length && !dflt; i++) {
      for (var j = 0; j < CAT[i].items.length; j++) if (CAT[i].items[j].src === src) { dflt = CAT[i]; break; }
    }
    return {
      src: src,
      title: String((it && it.title) || src.split('/').pop()),
      on: it && (it.on === 0 || it.on === '0') ? 0 : 1,
      sec: parseInt((it && it.sec) || 0, 10) || 0,
      g: dflt ? dflt.g : ('직접 올린 영상'),
      ix: ix
    };
  }

  /* 서버 보드 + 기본 목록 병합 — 서버에 없는 영상도 목록에 남긴다 */
  function merge(boardItems) {
    var base = flatDefault(), out = [], seenSrc = {};
    (boardItems || []).forEach(function (b) {
      var it = normItem(b, out.length);
      if (!it.src) return;
      seenSrc[it.src] = 1;
      out.push(it);
    });
    base.forEach(function (b) {
      if (seenSrc[b.src]) return;
      out.push(normItem(b, out.length));
    });
    return out;
  }

  function load(cb) {
    S.items = merge(null);
    try {
      fetch(RK + '/api/vid/board?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok && j.board && Array.isArray(j.board.items) && j.board.items.length) S.items = merge(j.board.items);
          S.loaded = true;
          if (cb) cb();
        })['catch'](function () { S.loaded = true; if (cb) cb(); });
    } catch (e) { S.loaded = true; if (cb) cb(); }
  }

  function save() {
    S.busy = 1;
    render();
    var items = S.items.filter(function (it) { return it.src; }).map(function (it) {
      return { src: it.src, title: it.title, on: it.on ? 1 : 0, sec: it.sec || 0 };
    });
    try {
      fetch(RK + '/api/vid/board', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: key(), items: items })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          S.busy = 0;
          S.msg = j && j.ok ? '저장했습니다 — 대문 모니터 TV 가 이 순서로 순환합니다.' : '저장하지 못했습니다(관리자 키 확인).';
          toast(S.msg);
          render();
          try { if (window.rkTV611 && window.rkTV611.state().open) window.rkTV611.play('promo', true); } catch (e0) {}
        })['catch'](function () { S.busy = 0; S.msg = '저장하지 못했습니다(연결 확인).'; render(); });
    } catch (e) { S.busy = 0; S.msg = '저장하지 못했습니다.'; render(); }
  }

  function loadReports() {
    try {
      fetch(RK + '/api/report/list?key=' + encodeURIComponent(key()) + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) { S.reports = j.items || []; S.live = j.live || ''; }
          else S.reports = [];
          render();
        })['catch'](function () { render(); });
    } catch (e) { render(); }
  }

  function hold(id, on) {
    try {
      fetch(RK + '/api/report/hold', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: key(), id: id, hold: on ? 1 : 0 })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          toast(j && j.ok ? (on ? '속보를 내렸습니다 — 다시 자동 재생하지 않습니다.' : '속보를 다시 올렸습니다.') : '처리하지 못했습니다.');
          loadReports();
          try { if (on && window.rkTV611) window.rkTV611.stopTicker(); } catch (e0) {}
        })['catch'](function () { toast('처리하지 못했습니다.'); });
    } catch (e) {}
  }
  function del(id) {
    try {
      if (!window.confirm('이 제보를 완전히 지울까요? (테스트 제보 정리용)')) return;
      fetch(RK + '/api/report/del', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: key(), id: id })
      }).then(function (r) { return r.json(); })
        .then(function (j) { toast(j && j.ok ? '삭제했습니다.' : '삭제하지 못했습니다.'); loadReports(); })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 그리기 ────────────────────────────────────────────────────────── */
  function render() {
    var list = $('adm-list');
    if (!list) return;
    var onN = S.items.filter(function (it) { return it.on; }).length;
    var h = '<div class="rkv-wrap">'
      + '<div class="rkv-hd"><b>영상 순환 보드</b><span>대문 메인 모니터 TV · 홍보영상 채널이 이 순서로 순환합니다</span>'
      + '<em>' + onN + ' / ' + S.items.length + ' 켜짐</em></div>'
      + '<div class="rkv-msg">' + esc(S.msg || '켜짐/꺼짐 · 순서 · 미리보기로 바로 바꾸고 [저장]을 누르면 모든 폰에 똑같이 적용됩니다.') + '</div>'
      + '<div class="rkv-pv"><video id="rkv-pv-v" playsinline controls preload="metadata"'
      + (S.previewSrc ? ' src="' + esc(S.previewSrc) + '"' : '') + ' aria-label="영상 미리보기"></video>'
      + '<span class="rkv-pv-n" id="rkv-pv-n">' + esc(S.previewSrc ? S.previewSrc.split('/').pop() : '미리보기를 누르면 여기서 바로 재생됩니다') + '</span></div>'
      + '<div class="rkv-act"><button type="button" class="rkv-save" id="rkv-save">' + (S.busy ? '저장 중…' : '이 순서로 저장') + '</button>'
      + '<button type="button" class="rkv-rst" id="rkv-rst">기본 추천으로 되돌리기</button></div>';

    for (var i = 0; i < CAT.length; i++) {
      var g = CAT[i].g;
      var gi = S.items.map(function (x, ix) { return { x: x, ix: ix }; }).filter(function (o) { return o.x.g === g; });
      if (!gi.length) continue;
      h += '<div class="rkv-g">' + esc(g) + ' <span>' + gi.length + '</span></div>';
      gi.forEach(function (o) {
        h += rowHtml(o.x, o.ix);
      });
    }
    var extra = S.items.map(function (x, ix) { return { x: x, ix: ix }; }).filter(function (o) { return o.x.g === '직접 올린 영상'; });
    if (extra.length) {
      h += '<div class="rkv-g">직접 올린 영상 <span>' + extra.length + '</span></div>';
      extra.forEach(function (o) { h += rowHtml(o.x, o.ix); });
    }

    /* ── 실시간 사고제보 · 속보 내리기 ─────────────────────────────── */
    h += '<div class="rkv-rp"><div class="rkv-hd"><b>실시간 사고제보 · 1순위 속보</b><span>내리면 대문 TV 에서 다시 자동 재생되지 않습니다</span>'
      + '<em>' + S.reports.length + '건</em></div>';
    if (!S.reports.length) h += '<div class="rkv-msg">아직 접수된 제보가 없습니다.</div>';
    S.reports.forEach(function (it) {
      h += '<div class="rkv-rpc' + (it.held ? ' held' : '') + '">'
        + '<div class="rkv-rpc-h"><b>' + esc(it.place || it.title || '제보') + '</b>'
        + (S.live === it.id ? '<span class="rkv-live">LIVE · 1순위</span>' : '')
        + (it.held ? '<span class="rkv-held">내림</span>' : '') + '</div>'
        + '<span class="rkv-rpc-s">' + esc(String(it.summary || it.memo || '').slice(0, 120)) + '</span>'
        + '<em>' + esc(it.at || '') + ' · 댓글 ' + (it.comments || 0) + (it.urgent ? ' · 긴급' : '') + ' · ' + esc(it.id) + '</em>'
        + '<div class="rkv-rpc-b">'
        + '<button type="button" class="rkv-b-hold" data-hold="' + esc(it.id) + '" data-on="' + (it.held ? 1 : 0) + '">'
        + (it.held ? '다시 올리기' : '내리기') + '</button>'
        + '<button type="button" class="rkv-b-del" data-del="' + esc(it.id) + '">삭제</button>'
        + '</div></div>';
    });
    h += '</div></div>';

    list.innerHTML = h;

    var sv = $('rkv-save'); if (sv) sv.addEventListener('click', function (e) { e.preventDefault(); save(); if (key()) loadReports(); });
    var rs = $('rkv-rst'); if (rs) rs.addEventListener('click', function (e) {
      e.preventDefault();
      S.items = flatDefault(); S.msg = '기본 추천 목록으로 되돌렸습니다. [저장]을 눌러 적용하세요.'; render();
    });
    [].slice.call(list.querySelectorAll('[data-on-off]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var ix = parseInt(this.getAttribute('data-on-off'), 10);
        if (S.items[ix]) S.items[ix].on = S.items[ix].on ? 0 : 1;
        render();
      });
    });
    [].slice.call(list.querySelectorAll('[data-up]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var ix = parseInt(this.getAttribute('data-up'), 10);
        if (ix > 0 && S.items[ix]) { var t = S.items[ix - 1]; S.items[ix - 1] = S.items[ix]; S.items[ix] = t; render(); }
      });
    });
    [].slice.call(list.querySelectorAll('[data-down]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var ix = parseInt(this.getAttribute('data-down'), 10);
        if (S.items[ix + 1]) { var t = S.items[ix + 1]; S.items[ix + 1] = S.items[ix]; S.items[ix] = t; render(); }
      });
    });
    [].slice.call(list.querySelectorAll('[data-pv]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var ix = parseInt(this.getAttribute('data-pv'), 10);
        var it = S.items[ix];
        if (!it) return;
        S.previewSrc = it.src;
        var v = $('rkv-pv-v');
        if (v) { v.src = it.src; try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {} }
        var n = $('rkv-pv-n');
        if (n) n.textContent = it.title + ' · ' + it.src.split('/').pop();
      });
    });
    [].slice.call(list.querySelectorAll('[data-top]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var ix = parseInt(this.getAttribute('data-top'), 10);
        if (ix <= 0) return;
        var it = S.items.splice(ix, 1)[0];
        it.on = 1;
        S.items.unshift(it);
        S.msg = '「' + it.title + '」을(를) 1순위(맨 앞)로 교체했습니다. [저장]을 눌러 적용하세요.';
        render();
      });
    });
    [].slice.call(list.querySelectorAll('[data-hold]')).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        hold(this.getAttribute('data-hold'), this.getAttribute('data-on') !== '1');
      });
    });
    [].slice.call(list.querySelectorAll('[data-del]')).forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); del(this.getAttribute('data-del')); });
    });
  }

  function rowHtml(it, ix) {
    return '<div class="rkv-i' + (it.on ? ' on' : '') + '">'
      + '<span class="rkv-n">' + (ix + 1) + '</span>'
      + '<span class="rkv-t"><b>' + esc(it.title) + '</b><em>' + esc(it.src.replace('assets/', '')) + '</em></span>'
      + '<span class="rkv-b">'
      + '<button type="button" class="rkv-tg" data-on-off="' + ix + '" aria-pressed="' + (it.on ? 'true' : 'false') + '">' + (it.on ? '켜짐' : '꺼짐') + '</button>'
      + '<button type="button" class="rkv-up" data-up="' + ix + '" aria-label="위로">위</button>'
      + '<button type="button" class="rkv-dn" data-down="' + ix + '" aria-label="아래로">아래</button>'
      + '<button type="button" class="rkv-pvb" data-pv="' + ix + '">미리보기</button>'
      + '<button type="button" class="rkv-top" data-top="' + ix + '" aria-label="맨 앞으로 교체">교체</button>'
      + '</span></div>';
  }

  /* ══ v611 (#96508) — IT 용어사전 (거래처·업체 미팅용) ═════════════════
     ERP · API · 웹훅 등 연동 용어를 전문 용어 + 쉬운 비유 + 렉카연대 실제 예시로. */
  var DIC = [
    { g: '연동 기본', t: 'ERP', ko: '전사적 자원관리', d: '회사의 배차·운행·정산·재고를 한 시스템에서 관리하는 업무 프로그램.', e: '회사 일을 한 권의 큰 장부에 모아 둔 것 — 배차도, 기름값도, 정산도 같은 장부에서 본다.', r: '물류회사가 쓰는 ERP 화면에 렉카연대 기사님 위치가 뜨는 것. 우리는 그 ERP에 주소 한 줄(API)만 연결해 준다.' },
    { g: '연동 기본', t: 'API', ko: '응용 프로그램 연결 창구', d: '서로 다른 프로그램이 정해진 주소와 형식으로 데이터를 주고받는 통로.', e: '식당의 주문 창구 — 손님(다른 프로그램)은 창구에 정해진 말로 주문하고, 음식(데이터)을 받아 간다.', r: 'GET https://rekka-fleet.mokis6440.workers.dev/api/fleet/locations?key=…&comp=회사코드 → 기사 이름·차량번호·위치·상태를 JSON으로 받아 간다.' },
    { g: '연동 기본', t: 'Webhook', ko: '웹훅 (자동 알림)', d: '정해 둔 일이 일어나면 상대 시스템 주소로 즉시 알림을 보내는 방식(API의 반대 방향).', e: '택배 도착 문자 — 내가 물어보지 않아도 도착하면 문자가 온다.', r: '출동이 접수되거나 완료되면 거래처 ERP로 결과를 자동으로 밀어 주는 방식. (거래처 요청 시 주소를 받아 구축)' },
    { g: '연동 기본', t: 'JSON', ko: '제이슨 (데이터 표기)', d: '이름표를 붙여 값을 정리한 글자 형식. 사람도 읽고 프로그램도 바로 읽는다.', e: '이름표를 붙여 정리한 서류 — "차량번호: 82가0291, 위도: 37.33" 처럼 누가 봐도 짝이 맞는다.', r: '{"ok":true,"items":[{"vehicle_no":"82가0291","lat":37.3344,"lng":126.8636,"status":"출동중"}]}' },
    { g: '서버·저장', t: 'Server', ko: '서버 (Cloudflare Worker)', d: '24시간 켜져 요청을 받아 처리하는 프로그램. 우리는 Cloudflare Workers 위에 올려 둔다.', e: '24시간 문 닫지 않는 창구 직원 — 새벽 3시에 찾아가도 주소만 맞으면 응답한다.', r: 'rekka-fleet(위치·출동·장부·제보) · rekka-ai-proxy(AI 음성·번역·사진 판독) 두 서버가 24시간 돈다.' },
    { g: '서버·저장', t: 'KV', ko: '키-값 저장소', d: '이름표(키) 하나에 값 하나를 넣고 바로 꺼내는 저장 창고. 서버가 꺼져도 데이터가 남는다.', e: '이름표 붙은 서랍 — "82가0291 서랍"을 열면 그 차의 마지막 위치가 들어 있다.', r: '기사 위치(loc:회사:차량) · 공지(not:번호) · 사고제보(rp:번호) · 영상 순환 보드(vidboard)를 이 서랍에 보관한다.' },
    { g: '보안·주소', t: 'API Key / Token', ko: '출입증 (인증 키)', d: '허락받은 사람만 데이터를 보게 하는 비밀 문자열. 주소와 함께 보낸다.', e: '회원카드로만 열리는 창고 문 — 카드가 없으면 문이 열리지 않는다.', r: '관리자 키(4984 또는 DISPATCH_KEY)를 X-Rekka-Key 로 보내야 명부·정산·제보 목록이 열린다. 앱·공개 저장소에는 넣지 않는다.' },
    { g: '보안·주소', t: 'HTTPS', ko: '암호화 접속', d: '브라우저와 서버 사이를 암호로 감싸 주고받는 방식(주소창 자물쇠).', e: '봉인 편지 — 중간에서 뜯어도 내용을 볼 수 없다.', r: 'https://rekka24h.kr · https://rekka-fleet.mokis6440.workers.dev 모두 HTTPS라 위치·전화번호가 평문으로 오가지 않는다.' },
    { g: '보안·주소', t: 'Domain / DNS', ko: '도메인 · 주소 연결', d: '사람이 외우기 쉬운 주소를 실제 서버로 연결해 주는 체계.', e: '가게 간판 주소 — "렉카연대 24시"라고 찾아가면 실제 창고로 안내된다.', r: '2026-12-15 구입한 rekka24h.kr 을 24시 앱·홈페이지 주소로 연결한다.' },
    { g: '보안·주소', t: 'Fixed IP / Proxy', ko: '고정 IP · 프록시', d: '항상 같은 주소로 보이게 하거나, 대신 연결해 주는 중계 서버.', e: '항상 같은 번호로 걸려오는 회사 대표번호 — 상대 방화벽에 그 번호만 등록하면 된다.', r: '거래처 방화벽이 특정 IP만 허용할 때 고정 IP(프록시)로 안내한다. rekka-ai-proxy 는 OpenAI 호출을 대신해 API 키를 앱에 노출하지 않는다.' },
    { g: '실시간', t: 'Polling', ko: '폴링 (주기적 확인)', d: '정해진 간격으로 "새 것 있나요?" 하고 물어보는 방식.', e: '몇 분마다 창구에 들러 물어보기 — 간단하고 어디서나 통한다.', r: '기사 위치 20초마다, 대문 TV 는 15초마다 새 긴급 제보를 확인해 1순위로 끼어든다.' },
    { g: '실시간', t: 'Realtime', ko: '실시간 연결', d: '연결을 계속 열어 두고 바로바로 주고받는 방식(음성 대화·정체 안내).', e: '전화를 끊지 않고 계속 통화하는 것 — 물어보지 않아도 바로 들린다.', r: '레키 실시간 음성(/realtime-token)이 이 방식이다. 그 외 자료는 폴링으로 확인한다.' }
  ];
  var dicQ = '';
  function dicRender(list) {
    var kws = dicQ.replace(/\s+/g, '').toLowerCase();
    var groups = [], seen = {};
    DIC.forEach(function (it) {
      var hay = (it.t + it.ko + it.d + it.e + it.r + it.g).toLowerCase();
      if (kws && hay.indexOf(kws) < 0) return;
      if (!seen[it.g]) { seen[it.g] = 1; groups.push(it.g); }
    });
    var h = '<div class="rki-wrap">'
      + '<div class="rki-hd"><b>IT 용어사전</b><span>거래처·업체 미팅에서 그대로 보여 주세요 — 전문 용어 · 쉬운 비유 · 렉카연대 실제 예시</span>'
      + '<em>' + DIC.length + '개 용어</em></div>'
      + '<div class="rki-s"><input id="rki-q" type="search" value="' + esc(dicQ) + '" placeholder="용어 검색 (예: ERP, 웹훅, KV)" aria-label="용어 검색">'
      + '<button type="button" id="rki-clear">전체</button></div>';
    if (!groups.length) h += '<div class="rki-empty">"' + esc(dicQ) + '" 에 맞는 용어가 없습니다.</div>';
    groups.forEach(function (g) {
      h += '<div class="rki-g">' + esc(g) + '</div>';
      DIC.forEach(function (it) {
        if (it.g !== g) return;
        var hay = (it.t + it.ko + it.d + it.e + it.r + it.g).toLowerCase();
        if (kws && hay.indexOf(kws) < 0) return;
        h += '<div class="rki-c">'
          + '<div class="rki-t"><b>' + esc(it.t) + '</b><em>' + esc(it.ko) + '</em></div>'
          + '<div class="rki-r"><span class="rki-lb">전문</span><p>' + esc(it.d) + '</p></div>'
          + '<div class="rki-r easy"><span class="rki-lb">쉬운 비유</span><p>' + esc(it.e) + '</p></div>'
          + '<div class="rki-r our"><span class="rki-lb">렉카연대 예</span><p>' + esc(it.r) + '</p></div>'
          + '</div>';
      });
    });
    h += '<p class="rki-note">이 화면에는 비밀번호·키 값이 없습니다. 실제 키는 관리자만 따로 보관합니다.</p></div>';
    list.innerHTML = h;
    var q = $('rki-q');
    if (q) {
      q.addEventListener('input', function () { dicQ = this.value || ''; dicRender(list); try { var n = $('rki-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } catch (e0) {} });
    }
    var c = $('rki-clear');
    if (c) c.addEventListener('click', function (e) { e.preventDefault(); dicQ = ''; dicRender(list); });
  }

  /* ── 관리자 탭에서 열기 ────────────────────────────────────────────── */
  window.rkVidBoardRender = function (listEl) {
    if (listEl) { listEl.innerHTML = '<div class="rkv-msg">영상 목록을 불러오는 중…</div>'; listEl.scrollTop = 0; }
    load(function () {
      S.items = S.items.length ? S.items : flatDefault();
      render();
      loadReports();
    });
    return true;
  };
  window.rkItDicRender = function (listEl) {
    if (listEl) listEl.scrollTop = 0;
    dicRender(listEl || $('adm-list'));
    return true;
  };
  window.rkVidBoardState = function () {
    return { n: S.items.length, on: S.items.filter(function (x) { return x.on; }).length, reports: S.reports.length, live: S.live };
  };
})();
