/* m87788 — index.html L87788 에서 분리 (v621) */
(function () {
  'use strict';
  var K_LIST = 'rk_vip_list_v1', K_PEND = 'rk_vip_pend_v1', K_WAIT = 'rk_vip_wait_v1', K_JOB = 'rk_vip_job_v1', K_HIST = 'rk_vip_hist_v1';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function norm(t) { return String(t || '').replace(/[^0-9]/g, ''); }
  function fmtTel(t) {
    var n = norm(t);
    if (n.length === 11) return n.slice(0, 3) + '-' + n.slice(3, 7) + '-' + n.slice(7);
    if (n.length === 10) return n.slice(0, 3) + '-' + n.slice(3, 6) + '-' + n.slice(6);
    if (n.length === 9) return n.slice(0, 2) + '-' + n.slice(2, 5) + '-' + n.slice(5);
    if (n.length === 8) return n.slice(0, 4) + '-' + n.slice(4);
    return String(t || '');
  }
  function list() { var a = jget(K_LIST, []); return Array.isArray(a) ? a : []; }
  function pend() { var a = jget(K_PEND, []); return Array.isArray(a) ? a : []; }
  function hist() { var a = jget(K_HIST, []); return Array.isArray(a) ? a : []; }
  function waitSec() { var n = parseInt(jget(K_WAIT, 60), 10); return (n === 120 || n === 180) ? n : 60; }
  function findVip(tel) {
    var n = norm(tel), a = list();
    for (var i = 0; i < a.length; i++) if (norm(a[i].tel) === n && n) return a[i];
    return null;
  }
  function addVip(name, tel, car, region, memo) {
    var n = norm(tel);
    if (!n || n.length < 8) return false;
    var a = list(), ex = findVip(n);
    if (ex) { ex.name = name || ex.name; ex.car = car || ex.car; ex.region = region || ex.region; ex.memo = memo || ex.memo; }
    else a.unshift({ name: name || '이름없음', tel: n, car: car || '', region: region || '', memo: memo || '', at: Date.now() });
    jset(K_LIST, a.slice(0, 400));
    /* 승인 대기 중이던 같은 번호는 자동으로 정리 */
    jset(K_PEND, pend().filter(function (x) { return norm(x.tel) !== n; }));
    return true;
  }
  function delVip(tel) {
    var n = norm(tel);
    jset(K_LIST, list().filter(function (x) { return norm(x.tel) !== n; }));
    return true;
  }
  function bulk(text) {
    var lines = String(text || '').split(/\r?\n/), ok = 0, bad = 0;
    for (var i = 0; i < lines.length; i++) {
      var row = lines[i].trim();
      if (!row) continue;
      var parts = row.split(/[\t,;|]+|\s{2,}/).map(function (s) { return s.trim(); }).filter(function (s) { return s; });
      var tel = '';
      for (var j = 0; j < parts.length; j++) { if (norm(parts[j]).length >= 8) { tel = parts[j]; parts.splice(j, 1); break; } }
      if (!tel) { bad++; continue; }
      addVip(parts[0] || '', tel, parts[1] || '', parts[2] || '', parts[3] || '');
      ok++;
    }
    return { ok: ok, bad: bad };
  }
  function pendAdd(m) {
    var n = norm(m && m.tel);
    if (!n) return false;
    if (findVip(n)) return false;
    var a = pend().filter(function (x) { return norm(x.tel) !== n; });
    a.unshift({ name: (m && m.name) || '', tel: n, car: (m && m.car) || '', region: (m && m.region) || '', at: Date.now() });
    jset(K_PEND, a.slice(0, 200));
    return true;
  }
  function approve(tel) {
    var n = norm(tel), a = pend(), hit = null;
    for (var i = 0; i < a.length; i++) if (norm(a[i].tel) === n) hit = a[i];
    if (!hit) return false;
    addVip(hit.name, hit.tel, hit.car, hit.region, '관리자 승인');
    try { setToast(' 정회원으로 승인했습니다 — ' + (hit.name || fmtTel(hit.tel))); } catch (e) {}
    return true;
  }
  function deny(tel) {
    var n = norm(tel);
    jset(K_PEND, pend().filter(function (x) { return norm(x.tel) !== n; }));
    return true;
  }

  /* ── 2단계 지령 ─────────────────────────────────────────────────────── */
  function job() { var j = jget(K_JOB, null); return (j && j.id) ? j : null; }
  function jobSave(j) { jset(K_JOB, j || null); }
  function jobStart(region, memo, tel) {
    var j = {
      id: 'J' + Date.now().toString(36),
      region: String(region || '전국'),
      memo: String(memo || ''),
      tel: norm(tel),
      at: Date.now(),
      waitSec: waitSec(),
      endsAt: Date.now() + waitSec() * 1000,
      stage: 1,
      accepted: null,
      targets: list().map(function (x) { return { name: x.name, tel: x.tel, region: x.region }; })
    };
    jobSave(j);
    try { setToast(' 1단계 — ' + j.region + ' 렉카연대 정회원에게 먼저 지령을 보냈습니다(' + j.waitSec + '초)'); } catch (e) {}
    rkVipTick();
    return j;
  }
  function jobStage2(j) {
    j = j || job();
    if (!j || j.accepted) return j;
    j.stage = 2;
    j.endsAt = 0;
    j.openedAt = Date.now();
    jobSave(j);
    try { setToast(' 2단계 — 누구나 출동으로 전환 · 주변 일반회원·전국 견인업체에 지령이 열렸습니다'); } catch (e) {}
    rkVipTick();
    return j;
  }
  function jobAccept(tel, name) {
    var j = job();
    if (!j) return null;
    if (j.accepted) return j;
    j.accepted = { tel: norm(tel), name: String(name || ''), at: Date.now(), stage: j.stage };
    jobSave(j);
    var h = hist();
    h.unshift({ id: j.id, region: j.region, stage: j.stage, winner: j.accepted.name || fmtTel(tel), at: Date.now(), memo: j.memo });
    jset(K_HIST, h.slice(0, 30));
    try { setToast(' 배차 확정 — ' + (j.accepted.name || fmtTel(tel)) + ' 님이 수락했습니다. 지령을 마감합니다.'); } catch (e) {}
    rkVipTick();
    return j;
  }
  function jobEnd() { jobSave(null); rkVipTick(); return true; }
  function leftSec(j) { return j && j.endsAt ? Math.max(0, Math.round((j.endsAt - Date.now()) / 1000)) : 0; }

  /* 1초마다 — 1단계 시간이 다 되면 자동으로 2단계 */
  var tickT = 0;
  function rkVipTick() {
    var j = job();
    if (j && j.stage === 1 && !j.accepted && j.endsAt && Date.now() >= j.endsAt) jobStage2(j);
    paintJob();
    if (!tickT) tickT = setInterval(function () { rkVipTick(); }, 1000);
  }
  function paintJob() {
    var box = $('vp-job');
    if (box) box.innerHTML = jobHtml();
    var cust = $('rk-vip-cust');
    if (cust) {
      var j = job();
      cust.innerHTML = j ? custHtml(j) : '';
      cust.hidden = !j;
    }
  }
  function jobHtml() {
    var j = job();
    if (!j) {
      return '<div class="vp-empty">지금 진행 중인 지령이 없습니다. 지역을 골라 <b>[출동 요청 시험]</b>을 눌러 2단계 흐름을 확인하세요.</div>';
    }
    var n = list().length, left = leftSec(j), s1 = j.stage === 1 && !j.accepted;
    var st = 'vp-stage' + (j.accepted ? ' done' : (j.stage === 2 ? ' s2' : ''));
    var tt = j.accepted ? '배차 확정 · 마감' : (j.stage === 1 ? '1단계 · 정회원 우선 지령' : '2단계 · 누구나 출동');
    var pct = (s1 && j.waitSec) ? Math.max(0, Math.min(100, left / j.waitSec * 100)) : 100;
    var chips = '';
    if (j.stage === 1 && !j.accepted) {
      for (var i = 0; i < j.targets.length; i++) chips += '<span class="vp-chip pro">' + esc(j.targets[i].name || fmtTel(j.targets[i].tel)) + '</span>';
      if (!j.targets.length) chips = '<span class="vp-chip free">등록된 정회원이 없습니다 — 곧바로 2단계로 넘어갑니다</span>';
    } else if (!j.accepted) {
      chips = '<span class="vp-chip free">일반회원·전국 견인업체 전체에게 열림</span><span class="vp-chip free">선착순 1명 수락 시 즉시 마감</span>';
    }
    return '<div class="' + st + '">'
      + '<div class="vp-stage-top"><b>' + tt + '</b>' + (s1 ? '<em>' + left + '초</em>' : '') + '</div>'
      + (s1 ? '<div class="vp-stage-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' : '')
      + '<span class="vp-stage-sub">' + esc(j.region) + ' · ' + esc(j.memo || '출동 요청') + (j.accepted ? (' · 수락 ' + esc(j.accepted.name || fmtTel(j.accepted.tel))) : '') + '</span>'
      + '<div class="vp-stage-list">' + chips + '</div>'
      + '<div class="vp-acts">'
      + (s1 ? '<button type="button" class="vp-btn blue" onclick="rkVipStage2()">지금 2단계로 전환</button>' : '')
      + (!j.accepted ? '<button type="button" class="vp-btn green" onclick="rkVipAccept()">수락 처리(배차 확정)</button>' : '<button type="button" class="vp-btn gray" onclick="rkVipEnd()">지령 닫기</button>')
      + '</div>'
      + '</div>';
  }
  /* 고객 화면용(출동 요청 결과) — 단계·남은 시간만 크게 */
  function custHtml(j) {
    var left = leftSec(j), s1 = j.stage === 1 && !j.accepted;
    var tt = j.accepted ? '배차가 확정되었습니다' : (s1 ? '1단계 · 렉카연대 정회원에게 먼저 지령 중' : '2단계 · 누구나 출동으로 열렸습니다');
    return '<div class="vp-stage' + (j.accepted ? ' done' : (s1 ? '' : ' s2')) + '" style="margin-top:8px;">'
      + '<div class="vp-stage-top"><b>' + tt + '</b>' + (s1 ? '<em>' + left + '초</em>' : '') + '</div>'
      + (s1 ? '<div class="vp-stage-bar"><i style="width:' + (j.waitSec ? (left / j.waitSec * 100).toFixed(1) : 0) + '%"></i></div>' : '')
      + '<span class="vp-stage-sub">' + (j.accepted ? ('기사님: ' + esc(j.accepted.name || fmtTel(j.accepted.tel))) : (s1 ? '정회원이 수락하면 바로 확정됩니다. 없으면 설정한 시간 뒤 누구나 출동으로 자동 전환됩니다.' : '주변 일반회원·전국 견인업체가 수락하면 바로 마감됩니다.')) + '</span>'
      + '</div>';
  }

  /* ── 가입 화면: 정회원 / 일반회원 ──────────────────────────────────── */
  function regTel() {
    var a = $('pt-mobile-quick'), b = $('pt-tel-quick');
    var t = (a && a.value || '').trim();
    if (!t && b) t = (b && b.value || '').trim();
    return t;
  }
  function pick() { try { return localStorage.getItem('rk_vip_pick') || ''; } catch (e) { return ''; } }
  function pickSet(v) { try { localStorage.setItem('rk_vip_pick', v || ''); } catch (e) {} }
  function paintReg() {
    var p = pick(), tel = regTel(), vip = findVip(tel);
    var bp = $('pt-vip-pro'), bf = $('pt-vip-free'), stt = $('pt-vip-state');
    if (bp) bp.setAttribute('aria-pressed', p === 'pro' ? 'true' : 'false');
    if (bf) bf.setAttribute('aria-pressed', p === 'free' ? 'true' : 'false');
    if (!stt) return;
    if (vip) {
      stt.className = 'rg-vip-state gold';
      stt.innerHTML = '<span class="rg-vip-badge pro">정회원 확정</span> <b>우리 식구</b> — 관리자가 미리 등록한 번호입니다. '
        + '출동 요청이 오면 <b>1단계 정회원 우선 지령</b>을 가장 먼저 받습니다.';
      return;
    }
    if (!tel) {
      stt.className = 'rg-vip-state';
      stt.innerHTML = (p === 'pro')
        ? '<span class="rg-vip-badge wait">정회원</span> 위 <b>폰번호(휴대폰)</b>를 적으시면 우리 식구인지 <b>바로 확인</b>해 드립니다. 미등록 번호면 사장님 승인 뒤 1단계 우선 지령을 받습니다.'
        : (p === 'free'
          ? '<span class="rg-vip-badge free">일반회원</span> <b>폰번호</b>를 적으시면 무료 입점으로 바로 등록됩니다(입점비 0원).'
          : '가입 구분을 골라 주세요 — <b>렉카연대 정회원</b>은 우리 식구 우선 배차, <b>일반회원</b>은 무료 입점입니다.');
      return;
    }
    if (p === 'pro') {
      stt.className = 'rg-vip-state wait';
      stt.innerHTML = '<span class="rg-vip-badge wait">정회원 승인 대기</span> 아직 관리자가 등록하지 않은 번호입니다. '
        + '<b>지금도 일반 출동은 바로 가능</b>하고, 사장님이 <b>관리자 화면</b>에서 한 번만 눌러 승인하면 그때부터 1단계 우선 지령을 받습니다.';
      return;
    }
    if (p === 'free') {
      stt.className = 'rg-vip-state free';
      stt.innerHTML = '<span class="rg-vip-badge free">일반회원</span> 견인차·물류회사·보험사 <b>무료 입점(입점비 0원)</b> — '
        + '정회원이 수락하지 않으면 <b>2단계 누구나 출동</b>으로 지령이 열립니다(선착순 1명).';
      return;
    }
    stt.className = 'rg-vip-state';
    stt.innerHTML = '가입 구분을 골라 주세요 — <b>렉카연대 정회원</b>은 우리 식구 우선 배차, <b>일반회원</b>은 무료 입점입니다.';
  }
  function pickMode(v) {
    pickSet(v);
    var tel = regTel();
    if (v === 'pro' && tel && !findVip(tel)) pendAdd({ name: '', tel: tel, region: '' });
    paintReg();
    return false;
  }

  /* ── 관리자 정회원 관제 ─────────────────────────────────────── */
  function adminRender(el) {
    if (!el) return;
    var a = list(), p = pend(), h = hist(), w = waitSec();
    var html = '<div class="vp-wrap">';
    html += '<div class="vp-card"><div class="vp-h"><svg class="rk-ico" aria-hidden="true"><use href="#i-clock"/></svg>1단계 정회원 우선 대기 시간<span>지금 ' + w + '초</span></div>'
      + '<span class="vp-sub">출동 요청이 오면 이 시간 동안 <b>정회원에게만</b> 지령이 갑니다. 시간이 지나면 자동으로 <b>2단계 누구나 출동</b>으로 열립니다.</span>'
      + '<div class="vp-wait-row">'
      + '<button type="button" class="' + (w === 60 ? 'on' : '') + '" onclick="rkVipWait(60)">60초</button>'
      + '<button type="button" class="' + (w === 120 ? 'on' : '') + '" onclick="rkVipWait(120)">120초</button>'
      + '<button type="button" class="' + (w === 180 ? 'on' : '') + '" onclick="rkVipWait(180)">180초</button>'
      + '</div></div>';

    html += '<div class="vp-card blue"><div class="vp-h"><svg class="rk-ico" aria-hidden="true"><use href="#i-crown"/></svg>우리 식구(정회원)<span>' + a.length + '명</span></div>'
      + '<span class="vp-sub">여기 등록된 연락처는 가입할 때 <b>곧바로 정회원 확정</b>되고, 출동 요청 시 <b>1단계 우선 지령</b>을 받습니다.</span>'
      + '<div class="vp-form">'
      + '<input id="vp-in-name" type="text" placeholder="이름(상호)" autocomplete="off">'
      + '<input id="vp-in-tel" type="tel" inputmode="tel" placeholder="010-0000-0000" autocomplete="off">'
      + '<input id="vp-in-car" type="text" placeholder="차량(예: 5톤 윙바디)" autocomplete="off">'
      + '<input id="vp-in-region" type="text" placeholder="지역(예: 경기 화성)" autocomplete="off">'
      + '</div>'
      + '<button type="button" class="vp-btn block" onclick="rkVipAddForm()">정회원으로 추가</button>'
      + '<div class="vp-bulk"><textarea id="vp-in-bulk" placeholder="여러 명 한 번에 — 한 줄에 한 명&#10;김기사, 010-1234-5678, 5톤 윙바디, 경기 화성&#10;박기사, 010-2222-3333, 3.5톤, 충남 천안"></textarea>'
      + '<button type="button" class="vp-btn blue block" onclick="rkVipBulkRun()">붙여넣은 명단 일괄 등록</button></div>';
    if (!a.length) html += '<div class="vp-empty">아직 등록된 우리 식구가 없습니다.</div>';
    for (var i = 0; i < a.length; i++) {
      html += '<div class="vp-row"><span class="vp-nm"><b><span class="rg-vip-badge pro">정회원</span>' + esc(a[i].name || '이름없음') + '</b>'
        + '<i>' + esc(fmtTel(a[i].tel)) + (a[i].car ? ' · ' + esc(a[i].car) : '') + (a[i].region ? ' · ' + esc(a[i].region) : '') + '</i></span>'
        + '<button type="button" class="vp-x" onclick="rkVipDel(\'' + esc(norm(a[i].tel)) + '\')" aria-label="정회원 해제">해제</button></div>';
    }
    html += '</div>';

    html += '<div class="vp-card warn"><div class="vp-h"><svg class="rk-ico" aria-hidden="true"><use href="#i-person"/></svg>정회원 승인 대기<span>' + p.length + '명</span></div>'
      + '<span class="vp-sub">정회원을 골랐지만 아직 우리 식구 명단에 없는 번호입니다. <b>일반 출동은 지금도 가능</b>하고, 승인하면 1단계 우선 지령을 받습니다.</span>';
    if (!p.length) html += '<div class="vp-empty">승인을 기다리는 번호가 없습니다.</div>';
    for (var k = 0; k < p.length; k++) {
      html += '<div class="vp-row"><span class="vp-nm"><b><span class="rg-vip-badge wait">대기</span>' + esc(p[k].name || '이름 미입력') + '</b><i>' + esc(fmtTel(p[k].tel)) + '</i></span>'
        + '<button type="button" class="vp-btn green" style="padding:7px 10px;" onclick="rkVipApprove(\'' + esc(norm(p[k].tel)) + '\')">승인</button>'
        + '<button type="button" class="vp-x" onclick="rkVipDeny(\'' + esc(norm(p[k].tel)) + '\')" aria-label="승인 거절">거절</button></div>';
    }
    html += '</div>';

    html += '<div class="vp-card gray"><div class="vp-h"><svg class="rk-ico" aria-hidden="true"><use href="#i-dispatch"/></svg>2단계 우선 지령 상황<span>실시간</span></div>'
      + '<span class="vp-sub">1단계 <b>정회원 우선</b> → 시간 안에 수락이 없으면 2단계 <b>누구나 출동</b>으로 자동 전환 · 선착순 1명 수락 시 즉시 마감.</span>'
      + '<div class="vp-form" style="grid-template-columns:1fr 1fr;">'
      + '<input id="vp-job-region" type="text" placeholder="지역(예: 경기 화성)" autocomplete="off">'
      + '<input id="vp-job-memo" type="text" placeholder="상황(예: 3.5톤 견인)" autocomplete="off">'
      + '</div>'
      + '<button type="button" class="vp-btn block" onclick="rkVipJobStart()">출동 요청 시험 — 1단계 지령 시작</button>'
      + '<div id="vp-job">' + jobHtml() + '</div>'
      + (h.length ? ('<div class="vp-hist">' + h.slice(0, 5).map(function (x) {
        return '<div><b>' + esc(x.region) + '</b><span>' + esc(x.winner) + ' · ' + (x.stage === 1 ? '1단계 정회원' : '2단계 누구나') + '</span></div>';
      }).join('') + '</div>') : '')
      + '<p class="vp-note">배지 — 정회원은 <b>골드</b>, 승인 대기는 <b>주황</b>, 일반회원·전국 견인업체는 <b>그린</b>으로 표시됩니다. 이 설정은 이 폰에만 저장됩니다.</p>'
      + '</div></div>';
    el.innerHTML = html;
    paintJob();
  }
  function adminTab() {
    var listEl = $('adm-list');
    if (!listEl) return;
    adminRender(listEl);
    rkVipTick();
  }

  /* 관리자 화면에서 부르는 동작들 */
  window.rkVipWait = function (n) {
    jset(K_WAIT, (n === 120 || n === 180) ? n : 60);
    var j = job();
    if (j && j.stage === 1 && !j.accepted) { j.waitSec = waitSec(); j.endsAt = j.at + j.waitSec * 1000; jobSave(j); }
    adminTab();
    try { setToast(' 1단계 정회원 우선 대기 시간을 ' + waitSec() + '초로 정했습니다.'); } catch (e) {}
    return false;
  };
  window.rkVipAddForm = function () {
    var n = $('vp-in-name'), t = $('vp-in-tel'), c = $('vp-in-car'), r = $('vp-in-region');
    if (!addVip(n && n.value, t && t.value, c && c.value, r && r.value)) { try { setToast(' 연락처를 확인해 주세요(숫자 8자리 이상).'); } catch (e) {} return false; }
    try { setToast(' 우리 식구로 등록했습니다 — 이 번호는 정회원으로 확정됩니다.'); } catch (e2) {}
    adminTab();
    return false;
  };
  window.rkVipBulkRun = function () {
    var b = $('vp-in-bulk');
    var res = bulk(b && b.value);
    try { setToast(' 정회원 ' + res.ok + '명 등록' + (res.bad ? (' · 번호가 없어 건너뛴 줄 ' + res.bad) : '')); } catch (e) {}
    if (b) b.value = '';
    adminTab();
    return false;
  };
  window.rkVipDel = function (tel) { delVip(tel); adminTab(); try { setToast(' 정회원에서 해제했습니다.'); } catch (e) {} return false; };
  window.rkVipApprove = function (tel) { approve(tel); adminTab(); return false; };
  window.rkVipDeny = function (tel) { deny(tel); adminTab(); return false; };
  window.rkVipJobStart = function (region, memo) {
    var r = $('vp-job-region'), m = $('vp-job-memo');
    jobStart((region || (r && r.value) || '전국'), (memo || (m && m.value) || '출동 요청'));
    adminTab();
    return false;
  };
  window.rkVipStage2 = function () { jobStage2(); adminTab(); return false; };
  window.rkVipAccept = function () {
    var j = job();
    if (!j) return false;
    var who = (j.targets && j.targets[0]) || { name: '일반회원 기사', tel: '01000000000' };
    jobAccept(who.tel, who.name);
    adminTab();
    return false;
  };
  window.rkVipEnd = function () { jobEnd(); adminTab(); return false; };
  window.rkVipPick = pickMode;
  window.rkVipRegPaint = paintReg;
  window.rkVipList = list;
  window.rkVipFind = findVip;
  window.rkVipWaitSec = waitSec;
  window.rkVipJobStart2 = jobStart;
  window.rkVipTick = rkVipTick;
  window.rkVipAdminRender = adminRender;
  window.rkVipPendAdd = pendAdd;
  window.rkVipApproveTel = approve;

  /* 가입 화면: 연락처를 치면 회원 구분 안내가 바로 따라 바뀐다 */
  function watchReg() {
    ['pt-mobile-quick', 'pt-tel-quick'].forEach(function (id) {
      var el = $(id);
      if (!el || el.__rkVipW) return;
      el.__rkVipW = 1;
      el.addEventListener('input', function () { paintReg(); });
      el.addEventListener('change', function () { paintReg(); });
    });
    paintReg();
  }
  var _openReg = window.openPartnerReg;
  if (typeof _openReg === 'function') {
    window.openPartnerReg = function () {
      var r = _openReg.apply(this, arguments);
      try { watchReg(); } catch (e0) {}
      return r;
    };
  }
  var _save = window.prtSave;
  if (typeof _save === 'function') {
    window.prtSave = function () {
      try {
        var tel = regTel();
        if (pick() === 'pro' && tel && !findVip(tel)) {
          var nm = $('pt-name-quick') || $('pt-name');
          pendAdd({ name: (nm && nm.value) || '', tel: tel });
        }
      } catch (e0) {}
      return _save.apply(this, arguments);
    };
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchReg);
    else watchReg();
  } catch (eB) {}
  try { rkVipTick(); } catch (eT) {}

/* 고객이 실제로 출동을 요청하면(사고 목격 제보 등) 그 순간 1단계 정회원 우선 지령이 시작된다.
   고객 화면(음성 대화창)에도 단계·남은 시간이 그대로 보인다. */
var _tipSend = window.tipSend;
if (typeof _tipSend === 'function') {
  window.tipSend = function () {
    var loc = '', memo = '';
    try { var a = document.getElementById('tip-loc'); if (a) loc = String(a.value || ''); } catch (e0) {}
    try { var b = document.getElementById('tip-memo'); if (b) memo = String(b.value || ''); } catch (e1) {}
    var r = _tipSend.apply(this, arguments);
    try { rkVipJobStart2(loc || '현장 위치 미입력', memo || '출동 요청'); } catch (e2) {}
    return r;
  };
}
})();