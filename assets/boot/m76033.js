/* m76033 — index.html L76033 에서 분리 (v621) */
var RK_GRP_LS = 'rk_grp_v520';
var RK_GRP_API = 'https://rekka-fleet.mokis6440.workers.dev/api/group/';
var RK_GRP_PAGE = 'https://mokis6440-hue.github.io/rekka-24h/';
var rkGrp = {
  room: null, join: '', meet: null, members: [], mine: { mid: '', name: '', tel: '' },
  on: false, gpsTimer: 0, pollTimer: 0, map: null, layers: null, busy: false,
  last: '', myLat: null, myLng: null, arrived: {}, pick: false, fit: false, open: false,
  pending: false, joinName: '', meetRows: [],
  /* v521 —  단체톡방 */
  msgs: [], seenN: 0, sending: false, tel: '',
  /* v522 —  5개국어 자동 번역 ·  말로 보내기 ·  자동 음성 */
  lang: 'ko', autoTr: true, autoSpeak: false,
  trs: {}, trFail: {}, asking: {}, spoke: {}, trGid: '',
  rec: null, sid: 0, lastMic: null
};
function grpE(id) { return document.getElementById(id); }
function grpEsc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function grpClock() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}
function grpLoad() {
  try {
    var d = JSON.parse(localStorage.getItem(RK_GRP_LS) || 'null');
    if (d && d.room && d.room.gid) {
      rkGrp.room = d.room;
      rkGrp.mine = d.mine || { mid: '', name: '', tel: '' };
      if (!rkGrp.mine.tel) rkGrp.mine.tel = '';
      rkGrp.meet = d.meet || null;
      rkGrp.on = !!d.on;
    }
  } catch (e) {}
}
function grpSave() {
  try {
    localStorage.setItem(RK_GRP_LS, JSON.stringify({ room: rkGrp.room, mine: rkGrp.mine, meet: rkGrp.meet, on: rkGrp.on }));
  } catch (e) {}
}
function grpMid() {
  if (!rkGrp.mine.mid) {
    rkGrp.mine.mid = 'm' + Date.now().toString(16).slice(-6) + Math.random().toString(16).slice(2, 10);
  }
  return rkGrp.mine.mid;
}
function grpApi(path, body) {
  return fetch(RK_GRP_API + path, {
    method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  }).then(function (r) { return r.json(); })['catch'](function () { return { ok: false, error: 'network' }; });
}
function grpApiGet(path) {
  return fetch(RK_GRP_API + path, { cache: 'no-store' })
    .then(function (r) { return r.json(); })['catch'](function () { return { ok: false, error: 'network' }; });
}
function grpLink(gid) { return RK_GRP_PAGE + '?grp=' + encodeURIComponent(gid || ''); }
function grpTelRead(id) {
  var el = grpE(id);
  var v = String((el && el.value) || '').replace(/[^0-9+\-]/g, '').trim().slice(0, 20);
  return v;
}
function grpTelDigits(t) { return String(t || '').replace(/[^0-9+]/g, ''); }
function grpRegisterMe() {
  if (!rkGrp.room) return;
  grpApi('join', {
    gid: rkGrp.room.gid, mid: grpMid(),
    name: rkGrp.mine.name || '모임원', tel: rkGrp.mine.tel || ''
  }).then(function (j) {
    if (j && j.ok) { try { grpPoll(false); } catch (e) {} }
  });
}
function grpKm(km) {
  if (km == null || !isFinite(km)) return '';
  if (km < 1) return Math.max(10, Math.round(km * 1000 / 10) * 10) + 'm';
  if (km < 10) return (Math.round(km * 10) / 10) + 'km';
  return Math.round(km) + 'km';
}
function grpAgo(sec) {
  if (sec == null) return '위치 없음';
  if (sec < 25) return '방금 수신';
  if (sec < 60) return sec + '초 전';
  if (sec < 3600) return Math.floor(sec / 60) + '분 전';
  return Math.floor(sec / 3600) + '시간 전';
}
function grpDist(a1, o1, a2, o2) {
  try { if (typeof haversineKm === 'function') return haversineKm(a1, o1, a2, o2); } catch (e) {}
  var R = 6371, dLa = (a2 - a1) * Math.PI / 180, dLo = (o2 - o1) * Math.PI / 180;
  var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
function grpShow(id) {
  ['gls-home', 'gls-join', 'gls-room'].forEach(function (k) {
    var el = grpE(k); if (el) el.hidden = (k !== id);
  });
}
function rkGrpOpen(gid) {
  var sh = grpE('group-loc-sheet');
  if (!sh) return false;
  try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets('group'); } catch (e0) {}
  try { if (typeof closePhotoMenu === 'function') closePhotoMenu(); } catch (e1) {}
  grpLoad();
  try { grpLoadTr(); } catch (eLt) {}
  var g = String(gid || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (g) {
    rkGrp.join = g;
    rkGrp.pending = !(rkGrp.room && String(rkGrp.room.gid) === g);
  }
  sh.hidden = false;
  rkGrp.open = true;
  grpPaint();
  try { grpPaintTr(); grpRenderQuick(); } catch (eTr0) {}
  if (g && rkGrp.pending) grpRoomInfo(g, true);
  if (rkGrp.room) { grpPoll(true); try { grpPollStart(); } catch (ePs) {} }
  setTimeout(function () {
    try { if (rkGrp.map) rkGrp.map.invalidateSize(); } catch (e) {}
    try { grpDrawMap(); } catch (e2) {}
  }, 280);
  return true;
}
function rkGrpOpenMeet() {
  var ok = rkGrpOpen();
  setTimeout(function () {
    try {
      if (!rkGrp.room) { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); return; }
      grpShow('gls-room');
      var q = grpE('gls-meet-q');
      if (q) { q.focus(); }
      setToast(' 약속 장소를 검색하거나, [ 지도에서 찍기]를 누른 뒤 지도를 눌러 주세요.');
    } catch (e) {}
  }, 320);
  return ok;
}
function rkGrpClose(silent) {
  var sh = grpE('group-loc-sheet');
  if (!sh || sh.hidden) return false;
  sh.hidden = true;
  rkGrp.open = false;
  grpPollStop();
  if (!silent) setToast('‍‍‍ 가족·모임 위치 창을 닫았습니다.' + (rkGrp.on ? ' (위치 공유는 계속 켜져 있습니다)' : ''));
  return true;
}
function grpPaint() {
  if (rkGrp.pending) { grpJoinPane(); return; }
  if (rkGrp.room) { grpRoomPane(); return; }
  grpShow('gls-home');
  try { var mn0 = grpE('gls-myname'); if (mn0 && !mn0.value && rkGrp.mine.name) mn0.value = rkGrp.mine.name; } catch (eMn) {}
  var s = grpE('gls-sub');
  if (s) s.innerHTML = '가족·모임끼리 <b>서로의 위치</b>를 지도에서 보고, <b>약속 장소까지 남은 거리</b>로 도착을 확인합니다. 위치는 각자 <b>[위치 공유 켜기]</b>를 누를 때만, 끄면 즉시 멈춥니다.';
}
function grpJoinPane() {
  grpShow('gls-join');
  var nm = grpE('gls-join-name'), cd = grpE('gls-join-code2');
  var nick = grpE('gls-nick');
  if (nm) nm.textContent = rkGrp.joinName || ((rkGrp.room && rkGrp.room.name) ? rkGrp.room.name : '초대받은 모임');
  if (cd) cd.textContent = rkGrp.join || (rkGrp.room ? rkGrp.room.gid : '');
  if (nick && !nick.value) { try { nick.value = rkGrp.mine.name || ''; } catch (e) {} }
}
function grpRoomPane() {
  grpShow('gls-room');
  var r = rkGrp.room || {};
  var n = grpE('gls-room-name'), g = grpE('gls-room-gid'), inv = grpE('gls-link');
  if (n) n.textContent = r.name || '모임';
  if (g) g.textContent = r.gid || '';
  if (inv) inv.textContent = grpLink(r.gid);
  var cl = grpE('gls-close');
  if (cl) cl.hidden = !r.hkey;
  var s = grpE('gls-sub');
  if (s) s.innerHTML = '아래 <b>초대 링크</b>를 단톡방에 보내면 가족·모임원이 <b>이름(별명)만 넣고</b> 들어옵니다. 위치는 각자 <b>[위치 공유 켜기]</b>를 눌러야 전송됩니다.';
  var mn = grpE('gls-meet-name'), mc = grpE('gls-meet-clear');
  if (mn) mn.textContent = rkGrp.meet ? (rkGrp.meet.name || '약속 장소') : '아직 없음';
  if (mc) mc.hidden = !rkGrp.meet;
  grpPaintShare();
  try { grpPaintTr(); grpRenderQuick(); } catch (eTr1) {}
  grpRenderChat(false);
  grpRenderMembers();
  grpDrawMap();
}
function grpPaintShare() {
  var b = grpE('gls-share-btn'), st = grpE('gls-share-state');
  if (b) {
    b.textContent = rkGrp.on ? ' 위치 공유 끄기' : ' 위치 공유 켜기';
    b.className = 'gls-big' + (rkGrp.on ? ' off' : ' on');
  }
  if (st) {
    st.innerHTML = rkGrp.on
      ? (' <b>전송 중</b>' + (rkGrp.last ? ' — 마지막 전송 ' + grpEsc(rkGrp.last) : ' — 위치를 잡는 중…')
        + '<br>20초마다 모임원 지도로 내 위치가 올라갑니다. 끄면 즉시 멈추고 서버에서도 지워집니다.')
      : ' <b>꺼짐</b> — 내 위치는 아무에게도 전송되지 않습니다. (다른 모임원 위치는 볼 수 있습니다)';
  }
}
function rkGrpNameSet(name, kind) {
  var inp = grpE('gls-name');
  if (inp) inp.value = name;
  rkGrp.kind = kind || '모임';
  rkGrp.mine.name = rkGrp.mine.name || '';
}
function rkGrpCreate() {
  var inp = grpE('gls-name');
  var name = String(inp && inp.value || '').trim();
  if (!name) { setToast('방 이름을 적어 주세요. 예) 우리 가족'); if (inp) inp.focus(); return; }
  var mineInp = grpE('gls-myname');
  var myName = String(mineInp && mineInp.value || '').trim();
  rkGrp.mine.name = (myName || rkGrp.mine.name || '방장').slice(0, 12);
  rkGrp.mine.tel = grpTelRead('gls-mytel') || rkGrp.mine.tel || '';
  var btn = grpE('gls-create-btn');
  if (btn) { btn.disabled = true; btn.textContent = '방을 만드는 중…'; }
  grpApi('create', { name: name, kind: rkGrp.kind || '모임', host: rkGrp.mine.name || '방장' }).then(function (j) {
    if (btn) { btn.disabled = false; btn.textContent = ' 방 만들기 (6자리 코드 발급)'; }
    if (!j || !j.ok) { setToast('방을 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); return; }
    rkGrp.room = { gid: j.gid, hkey: j.hkey, name: j.name, kind: j.kind, host: j.host || '' };
    rkGrp.join = '';
    grpMid();
    grpSave();
    grpPaint();
    setToast(' 「' + j.name + '」 방을 만들었습니다. 코드 ' + j.gid + ' — 초대 링크를 단톡방에 보내세요.');
    try { grpRegisterMe(); } catch (eRg) {}
    try { grpPollStart(); } catch (ePs2) {}
    setTimeout(function () { try { grpPoll(true); } catch (e) {} }, 300);
  });
}
function grpRoomInfo(gid, loud) {
  grpApiGet('members?gid=' + encodeURIComponent(gid)).then(function (j) {
    if (!j) return;
    if (j.ok) {
      if (rkGrp.pending && String(j.gid) === String(rkGrp.join)) {
        rkGrp.joinName = j.name || '';
        grpJoinPane();
        return;
      }
      if (!rkGrp.room || String(rkGrp.room.gid) !== String(j.gid)) {
        rkGrp.room = { gid: j.gid, name: j.name, kind: j.kind, host: j.host, hkey: '' };
      } else {
        rkGrp.room.name = j.name || rkGrp.room.name;
        rkGrp.room.kind = j.kind || rkGrp.room.kind;
      }
      grpPaint();
      grpApplyMembers(j);
      return;
    }
    if (j.error === 'closed') {
      setToast('종료된 모임입니다. 방장이 위치 기록을 모두 지웠습니다.');
      rkGrp.room = null; rkGrp.join = ''; grpSave(); grpPaint();
      return;
    }
    if (j.error === 'not_found' && loud) {
      setToast('방 코드 ' + gid + ' 를 찾지 못했습니다. 코드를 확인해 주세요.');
    }
  });
}
function rkGrpJoinByCode() {
  var inp = grpE('gls-join-code');
  var g = String(inp && inp.value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (g.length < 4) { setToast('방 코드를 정확히 넣어 주세요 (6자리).'); if (inp) inp.focus(); return; }
  rkGrp.join = g;
  rkGrp.pending = true;
  grpRoomInfo(g, true);
  grpJoinPane();
}
function rkGrpJoinStart() {
  var nick = grpE('gls-nick');
  var name = String(nick && nick.value || '').trim();
  if (!name) { setToast('모임원에게 보일 이름(별명)을 적어 주세요. 예) 인수 · 엄마'); if (nick) nick.focus(); return; }
  rkGrp.mine.name = name.slice(0, 12);
  rkGrp.mine.tel = grpTelRead('gls-tel') || rkGrp.mine.tel || '';
  grpMid();
  rkGrp.room = { gid: rkGrp.join, name: rkGrp.joinName || '초대받은 모임', kind: '모임', hkey: '' };
  rkGrp.join = '';
  rkGrp.pending = false;
  grpSave();
  grpPaint();
  try { grpRegisterMe(); } catch (eRg2) {}
  try { grpPollStart(); } catch (ePs4) {}
  grpStartShare(true);
}
function rkGrpJoinLater() {
  var nick = grpE('gls-nick');
  var name = String(nick && nick.value || '').trim() || '게스트';
  rkGrp.mine.name = name.slice(0, 12);
  rkGrp.mine.tel = grpTelRead('gls-tel') || rkGrp.mine.tel || '';
  grpMid();
  rkGrp.room = { gid: rkGrp.join, name: rkGrp.joinName || '초대받은 모임', kind: '모임', hkey: '' };
  rkGrp.join = '';
  rkGrp.pending = false;
  grpSave();
  grpPaint();
  try { grpRegisterMe(); } catch (eRg3) {}
  try { grpPollStart(); } catch (ePs3) {}
  grpPoll(true);
  setToast('지도만 보기로 참여했습니다. 내 위치를 보내려면 [ 위치 공유 켜기]를 눌러 주세요.');
}
function grpStartShare(loud) {
  if (!rkGrp.room) { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); return; }
  if (!navigator.geolocation) { setToast('이 브라우저에서는 위치를 보낼 수 없습니다.'); return; }
  rkGrp.on = true;
  grpSave();
  grpPaintShare();
  grpSendOnce();
  if (rkGrp.gpsTimer) { try { clearInterval(rkGrp.gpsTimer); } catch (e) {} }
  rkGrp.gpsTimer = setInterval(grpSendOnce, 20000);
  if (loud) setToast(' 위치 공유를 켰습니다 — 20초마다 모임원 지도로 전송됩니다.');
  grpPoll(true);
  setTimeout(function () { try { grpPoll(false); } catch (e) {} }, 1600);
}
function grpStopShare(loud) {
  rkGrp.on = false;
  if (rkGrp.gpsTimer) { try { clearInterval(rkGrp.gpsTimer); } catch (e) {} rkGrp.gpsTimer = 0; }
  grpSave();
  grpPaintShare();
  if (rkGrp.room) {
    grpApi('leave', { gid: rkGrp.room.gid, mid: grpMid() }).then(function () { grpPoll(true); });
  }
  if (loud) setToast(' 위치 공유를 껐습니다 — 더 이상 전송되지 않고 지도에서도 내 위치가 사라집니다.');
}
function rkGrpToggleShare() {
  if (rkGrp.on) grpStopShare(true);
  else grpStartShare(true);
}
function grpSendOnce() {
  if (!rkGrp.on || !rkGrp.room) return;
  if (rkGrp.busy) return;
  rkGrp.busy = true;
  navigator.geolocation.getCurrentPosition(function (p) {
    rkGrp.busy = false;
    rkGrp.myLat = p.coords.latitude; rkGrp.myLng = p.coords.longitude;
    grpApi('loc', {
      gid: rkGrp.room.gid, mid: grpMid(), name: rkGrp.mine.name || '모임원',
      tel: rkGrp.mine.tel || '',
      lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy
    }).then(function (j) {
      if (j && j.ok) { rkGrp.last = grpClock(); grpPaintShare(); try { grpPoll(false); } catch (eP) {} return; }
      if (j && (j.error === 'closed' || j.error === 'not_found')) {
        rkGrp.on = false;
        if (rkGrp.gpsTimer) { try { clearInterval(rkGrp.gpsTimer); } catch (e) {} rkGrp.gpsTimer = 0; }
        grpSave(); grpPaintShare();
        setToast('방이 종료되어 위치 전송을 멈췄습니다.');
        return;
      }
      grpPaintShare();
    });
  }, function () {
    rkGrp.busy = false;
    var st = grpE('gls-share-state');
    if (st) st.innerHTML = ' 위치 권한이 꺼져 있어 전송하지 못했습니다.<br>브라우저 주소창의  → 위치 → <b>허용</b>으로 바꾸고 [ 위치 공유 켜기]를 다시 눌러 주세요.';
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
}
function grpPoll(loud) {
  if (!rkGrp.room) return;
  if (rkGrp.busy2) return;
  rkGrp.busy2 = true;
  grpApiGet('members?gid=' + encodeURIComponent(rkGrp.room.gid)).then(function (j) {
    rkGrp.busy2 = false;
    if (!j) return;
    if (!j.ok) {
      if (j.error === 'closed') {
        setToast('방장이 모임을 종료했습니다 — 위치 기록이 모두 지워졌습니다.');
        rkGrp.room = null; rkGrp.join = ''; rkGrp.meet = null; grpSave(); grpPaint();
      } else if (j.error === 'not_found' && loud) {
        setToast('방을 찾지 못했습니다. 초대 링크를 다시 받아 주세요.');
      }
      return;
    }
    grpApplyMembers(j);
  });
}
function grpPollStart() {
  if (rkGrp.pollTimer) return;
  rkGrp.pollTimer = setInterval(function () {
    if (!rkGrp.open) return;
    grpPoll(false);
  }, 10000);
}
function grpPollStop() {
  if (rkGrp.pollTimer) { try { clearInterval(rkGrp.pollTimer); } catch (e) {} rkGrp.pollTimer = 0; }
}
function grpApplyMembers(j) {
  var list = (j.members || []).slice();
  var mine = grpMid();
  rkGrp.members = list;
  var cnt = grpE('gls-room-cnt');
  var onN = 0;
  for (var i = 0; i < list.length; i++) { if (list[i].share && list[i].age_sec != null && list[i].age_sec < 180) onN++; }
  if (cnt) cnt.textContent = '참여 ' + list.length + '명 · 수신 ' + onN + '명';
  /* 도착 알림 — 이번에 새로 약속 장소에 닿은 사람 */
  if (rkGrp.meet) {
    for (var k = 0; k < list.length; k++) {
      var m2 = list[k];
      if (m2.mid === mine && !rkGrp.mine.name) continue;
      /* v521 — 위치를 안 보낸 모임원(전화번호만 등록)은 도착 판정에서 뺀다 */
      if (m2.lat == null || m2.lng == null) { rkGrp.arrived[m2.mid] = 0; continue; }
      var d2 = grpDist(m2.lat, m2.lng, rkGrp.meet.lat, rkGrp.meet.lng);
      if (d2 <= 0.15 && !rkGrp.arrived[m2.mid]) {
        rkGrp.arrived[m2.mid] = 1;
        if (m2.mid !== mine) {
          try { setToast(' ' + (m2.name || '모임원') + ' 님이 약속 장소에 도착했습니다!'); } catch (e) {}
        }
      } else if (d2 > 0.4) {
        rkGrp.arrived[m2.mid] = 0;
      }
    }
  }
  try { grpApplyMsgs(j); } catch (eMsg) {}
  grpRenderMembers();
  grpDrawMap();
}
function grpTimeOf(m) {
  var at = String((m && m.at) || '');
  var mm = /(\d{2}):(\d{2})/.exec(at);
  return mm ? (mm[1] + ':' + mm[2]) : '';
}
function grpApplyMsgs(j) {
  var list = (j && j.msgs) || [];
  var maxN = Number((j && j.msg_n) || 0);
  var before = Number(rkGrp.seenN || 0);
  if (maxN > 0 && maxN < before) before = 0;      /* 방이 새로 시작돼 번호가 줄면 다시 센다 */
  rkGrp.msgs = list.slice();
  if (maxN > before) {
    var fresh = list.filter(function (m) { return Number(m.id || 0) > before; });
    if (before > 0) {
      var last = fresh.length ? fresh[fresh.length - 1] : null;
      if (last && String(last.mid) !== String(grpMid())) {
        try { setToast(' ' + (last.name || '모임원') + ': ' + String(last.text || '').slice(0, 26)); } catch (eT) {}
      }
    }
    /* v522 — 방금 온 글은 내 언어로 번역하고,  자동 음성이 켜져 있으면 그 번역문을 읽어 준다
       (방을 처음 열어 예전 글이 한꺼번에 들어올 때는 최근 3분 안의 마지막 글만 읽는다) */
    try {
      var newest = fresh.length ? fresh[fresh.length - 1] : null;
      if (newest && String(newest.mid) !== String(grpMid()) && grpTrNeed(newest)
          && (Date.now() - Number(newest.ms || 0) < 180000)) {
        grpTFill(newest, true);
      }
    } catch (eSp0) {}
    rkGrp.seenN = maxN;
  }
  grpRenderChat(false);
}
function grpRenderChat(force) {
  var box = grpE('gls-chat-list');
  if (!box) return;
  var list = rkGrp.msgs || [], mine = grpMid();
  try {
    var gidNow = (rkGrp.room && rkGrp.room.gid) || '';
    if (rkGrp.trGid !== gidNow) { rkGrp.trGid = gidNow; rkGrp.trs = {}; rkGrp.trFail = {}; rkGrp.asking = {}; rkGrp.spoke = {}; }
  } catch (eTg) {}
  var cnt = grpE('gls-chat-cnt');
  if (cnt) cnt.textContent = list.length ? ('최근 글 ' + list.length + '건') : '최근 글 0건';
  if (!list.length) {
    box.innerHTML = '<div class="gls-chatempty">아직 글이 없습니다. 아래 <b>어디쯤이야?</b>를 누르거나 짧게 적어 보세요.</div>';
    return;
  }
  var atBottom = true;
  try { atBottom = (box.scrollHeight - box.scrollTop - box.clientHeight) < 46; } catch (e) {}
  var h = '', waiting = [];
  for (var i = 0; i < list.length; i++) {
    var m = list[i] || {};
    var me = String(m.mid) === String(mine);
    var need = grpTrNeed(m);
    var key = need ? grpTrKey(m) : '';
    var hasTr = need && (rkGrp.trs[key] != null);
    var failed = need && !!rkGrp.trFail[key];
    var showTr = need && !failed;
    h += '<div class="gls-cmsg' + (me ? ' me' : '') + '">'
      + (me ? '' : '<span class="gls-cwho">' + grpEsc(m.name || '모임원') + '</span>')
      + '<span class="gls-cbub">' + grpEsc(m.text || '') + '</span>'
      + (showTr ? ('<span class="gls-ctr' + (hasTr ? '' : ' wait') + '" id="gls-ctr-' + grpEsc(String(m.id || 0)) + '">'
          + (hasTr ? grpEsc(rkGrp.trs[key]) : ' 번역 중…') + '</span>') : '')
      + '<span class="gls-ctime">' + grpEsc(grpTimeOf(m)) + '</span>'
      + '</div>';
    if (showTr && !hasTr && !rkGrp.asking[key] && waiting.length < 8) waiting.push(m);
  }
  box.innerHTML = h;
  if (force || atBottom) { try { box.scrollTop = box.scrollHeight; } catch (e2) {} }
  for (var wi = 0; wi < waiting.length; wi++) { try { grpTFill(waiting[wi], false); } catch (eTw) {} }
}
function rkGrpChatSend(text) {
  if (!rkGrp.room) { try { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); } catch (e0) {} return false; }
  var inp = grpE('gls-chat-in');
  var msg = String(text != null ? text : ((inp && inp.value) || '')).trim().slice(0, 200);
  if (!msg) { try { if (inp) inp.focus(); } catch (e1) {} return false; }
  if (rkGrp.sending) return false;
  rkGrp.sending = true;
  grpApi('msg', {
    gid: rkGrp.room.gid, mid: grpMid(), name: rkGrp.mine.name || '모임원',
    tel: rkGrp.mine.tel || '', text: msg, lang: rkGrp.lang || 'ko'
  }).then(function (j) {
    rkGrp.sending = false;
    if (!j || !j.ok) {
      if (j && (j.error === 'closed' || j.error === 'not_found')) {
        rkGrp.room = null; rkGrp.join = ''; rkGrp.msgs = []; grpSave(); grpPaint();
        try { setToast('방이 종료되어 단체톡을 보낼 수 없습니다.'); } catch (e2) {}
        return;
      }
      try { setToast('글을 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } catch (e3) {}
      return;
    }
    if (inp) inp.value = '';
    var m = j.msg || { mid: grpMid(), name: rkGrp.mine.name || '모임원', text: msg, lang: rkGrp.lang, at: '', ms: Date.now() };
    var has = false;
    for (var i = 0; i < (rkGrp.msgs || []).length; i++) { if (String(rkGrp.msgs[i].id) === String(m.id)) { has = true; break; } }
    if (!has) rkGrp.msgs = (rkGrp.msgs || []).concat([m]);
    rkGrp.seenN = Math.max(Number(rkGrp.seenN || 0), Number(j.msg_n || 0));
    grpRenderChat(true);
    try { grpPoll(false); } catch (e4) {}
  });
  return true;
}
function rkGrpQuick(text) { return rkGrpChatSend(text); }
function rkGrpChat() {
  var ok = rkGrpOpen();
  setTimeout(function () {
    try {
      if (!rkGrp.room) { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요. 방을 만들면 단체톡방이 열립니다.'); return; }
      grpShow('gls-room');
      var box = grpE('gls-chat');
      if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'center' }); } catch (e) {} }
      var inp = grpE('gls-chat-in');
      if (inp) inp.focus();
      setToast(' 모임 단체톡방 — [어디쯤이야?]·[출발했어]·[거의 다 왔어]·[도착!]을 누르거나 짧게 적어 보내세요.');
    } catch (e1) {}
  }, 340);
  return ok;
}
function rkGrpCallList() {
  var ok = rkGrpOpen();
  setTimeout(function () {
    try {
      if (!rkGrp.room) { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); return; }
      grpShow('gls-room');
      var tel = (rkGrp.members || []).filter(function (m) { return m.tel; });
      if (!tel.length) {
        setToast('아직 전화번호를 넣은 모임원이 없습니다. 방을 만들거나 참여할 때  전화번호(선택)를 넣으면 명단에 [ 전화] 버튼이 생깁니다.');
        var inp = grpE('gls-chat-in'); if (inp) inp.blur();
        return;
      }
      setToast(' ' + tel[0].name + (tel.length > 1 ? ' 외 ' + (tel.length - 1) + '명' : '') + ' — 명단의 [ 전화] 버튼을 누르면 바로 걸립니다.');
      var box = grpE('gls-memlist');
      if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'center' }); } catch (e) {} }
    } catch (e1) {}
  }, 340);
  return ok;
}
try { window.rkGrpChat = rkGrpChat; window.rkGrpChatSend = rkGrpChatSend; window.rkGrpQuick = rkGrpQuick; window.rkGrpCallList = rkGrpCallList; } catch (eW) {}
try { grpLoadTr(); if (grpE('gls-tr-lang')) grpPaintTr(); } catch (eLt0) {}
function grpRenderMembers() {
  var box = grpE('gls-memlist');
  if (!box) return;
  var list = rkGrp.members || [];
  if (!list.length) {
    box.innerHTML = rkGrp.on
      ? '<div class="gls-empty"> 내 위치를 보내는 중입니다.<br>잠시 뒤 지도와 명단에 내 위치가 표시됩니다.</div>'
      : '<div class="gls-empty">아직 위치를 보낸 모임원이 없습니다.<br>위 <b>[ 위치 공유 켜기]</b>를 누르면 내 위치부터 지도에 올라갑니다.</div>';
    return;
  }
  var mine = grpMid(), meet = rkGrp.meet, html = '';
  var rows = list.map(function (m) {
    var d = null, kind = '';
    var hasLoc = (m.lat != null && m.lng != null);
    if (hasLoc && meet) { d = grpDist(m.lat, m.lng, meet.lat, meet.lng); kind = 'meet'; }
    else if (hasLoc && rkGrp.myLat != null && m.mid !== mine) { d = grpDist(rkGrp.myLat, rkGrp.myLng, m.lat, m.lng); kind = 'me'; }
    return { m: m, d: d, kind: kind, me: m.mid === mine, loc: hasLoc };
  }).sort(function (a, b) {
    if (a.d == null && b.d == null) return 0;
    if (a.d == null) return 1;
    if (b.d == null) return -1;
    return a.d - b.d;
  });
  rows.forEach(function (r) {
    var m = r.m, me = r.me;
    var badge = me ? '<i class="gls-me">나</i>' : '';
    var dist = r.d == null ? '' : ('<span class="gls-dist">' + grpKm(r.d) + '<small>' + (r.kind === 'meet' ? '남음' : '거리') + '</small></span>');
    var arrived = (r.kind === 'meet' && r.d != null && r.d <= 0.15);
    var soon = (r.kind === 'meet' && r.d != null && r.d > 0.15 && r.d <= 0.5);
    var stx = arrived ? '<b class="gls-ok"> 도착</b>' : (soon ? '<b class="gls-soon"> 곧 도착</b>' : '');
    /* v521 — 위치를 아직 안 보낸 모임원(전화번호만 등록) ·  전화 버튼(번호를 넣은 사람만) */
    var sub2 = r.loc
      ? (' ' + grpEsc(grpAgo(m.age_sec)) + (m.acc ? ' · ±' + Math.round(m.acc) + 'm' : ''))
      : (' 위치 공유 안 함' + (m.age_sec != null && m.age_sec < 600 ? ' · 방금 참여' : ''));
    var telBtn = m.tel
      ? ('<a class="gls-telbtn" href="tel:' + grpEsc(grpTelDigits(m.tel)) + '" aria-label="' + grpEsc(m.name || '모임원') + ' 님에게 전화 걸기"> 전화</a>')
      : '';
    html += '<div class="gls-mem' + (me ? ' me' : '') + (arrived ? ' done' : '') + '">'
      + '<span class="gls-av" aria-hidden="true">' + (arrived ? '' : '') + '</span>'
      + '<span class="gls-mbody"><b class="gls-nm">' + grpEsc(m.name || '모임원') + badge + '</b>'
      + '<span class="gls-sub2">' + sub2 + '</span></span>'
      + stx + dist + telBtn + '</div>';
  });
  box.innerHTML = html;
}
function grpPins() {
  var list = (rkGrp.members || []).slice(), mine = grpMid(), out = [];
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m.lat == null || m.lng == null) continue;
    out.push({ lat: m.lat, lng: m.lng, name: m.name || '모임원', me: m.mid === mine, age: m.age_sec, acc: m.acc });
  }
  return out;
}
function grpDrawMap() {
  var host = grpE('gls-map');
  if (!host || !rkGrp.room) return;
  var pins = grpPins(), meet = rkGrp.meet;
  var msg = grpE('gls-mapmsg');
  if (typeof dspLeaflet !== 'function') { grpFallbackMap(host, pins, meet); return; }
  dspLeaflet(function (ok) {
    if (!ok) { grpFallbackMap(host, pins, meet); return; }
    if (!rkGrp.map) {
      if (host.__rkFallback) { host.innerHTML = ''; host.__rkFallback = 0; }
      try {
        rkGrp.map = L.map(host, { zoomControl: true, attributionControl: false }).setView([37.5, 127.0], 8);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(rkGrp.map);
        rkGrp.map.on('click', function (e) {
          if (!rkGrp.pick) return;
          rkGrp.pick = false;
          rkGrpSetMeet(e.latlng.lat, e.latlng.lng, '지도에서 찍은 곳');
        });
      } catch (e) { grpFallbackMap(host, pins, meet); return; }
    }
    if (rkGrp.layer) { try { rkGrp.map.removeLayer(rkGrp.layer); } catch (e2) {} }
    rkGrp.layer = L.layerGroup().addTo(rkGrp.map);
    var b = [];
    for (var i = 0; i < pins.length; i++) {
      var p = pins[i];
      var mk = L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          className: 'gls-pinwrap',
          html: '<i class="gls-pinm' + (p.me ? ' me' : '') + '"></i><b class="gls-pinl">' + grpEsc(p.name) + '</b>',
          iconSize: [90, 20], iconAnchor: [9, 10]
        }),
        keyboard: false
      }).addTo(rkGrp.layer);
      var dtxt = '';
      if (meet) dtxt = '<br> 약속 장소까지 <b>' + grpKm(grpDist(p.lat, p.lng, meet.lat, meet.lng)) + '</b>';
      mk.bindPopup('<b>' + grpEsc(p.name) + '</b>' + (p.me ? ' (나)' : '') + '<br> ' + grpEsc(grpAgo(p.age)) + dtxt);
      b.push([p.lat, p.lng]);
    }
    if (meet) {
      L.marker([meet.lat, meet.lng], {
        icon: L.divIcon({ className: 'gls-pinwrap', html: '<i class="gls-pinm flag"></i><b class="gls-pinl">약속 장소</b>', iconSize: [100, 20], iconAnchor: [10, 10] }),
        keyboard: false
      }).addTo(rkGrp.layer).bindPopup('<b> 약속 장소</b><br>' + grpEsc(meet.name || ''));
      b.push([meet.lat, meet.lng]);
    }
    /* 핀이 늘어나면(새 모임원·약속 장소) 화면도 함께 맞춘다 — 처음 한 번만 맞추면 새 핀이 화면 밖에 남는다 */
    if (b.length && (!rkGrp.fit || rkGrp.pinCount !== b.length)) {
      try { rkGrp.map.fitBounds(b, { padding: [28, 28], maxZoom: 15 }); rkGrp.fit = true; rkGrp.pinCount = b.length; } catch (e3) {}
    }
    try { rkGrp.map.invalidateSize(); } catch (e4) {}
    if (msg) msg.style.display = 'none';
    if (!pins.length) {
      var mmp = grpE('gls-mapmsg');
      if (mmp) { mmp.style.display = 'flex'; mmp.textContent = '모임원 위치를 기다리는 중… (내 위치는 [ 위치 공유 켜기])'; }
    }
  });
}
function grpFallbackMap(host, pins, meet) {
  if (!host) return;
  host.__rkFallback = 1;
  var W = host.clientWidth || 340, H = host.clientHeight || 240;
  if (!pins.length && !meet) {
    host.innerHTML = '<div class="gls-mapmsg" id="gls-mapmsg">모임원 위치를 기다리는 중…</div><span class="gls-mttip"> [지도에서 찍기]를 누른 뒤 지도를 누르세요</span>';
    return;
  }
  var lat0 = 39, lat1 = 33, lng0 = 124, lng1 = 132;
  var pts = pins.concat(meet ? [{ lat: meet.lat, lng: meet.lng }] : []);
  var minLa = 90, maxLa = -90, minLo = 180, maxLo = -180;
  pts.forEach(function (p) { minLa = Math.min(minLa, p.lat); maxLa = Math.max(maxLa, p.lat); minLo = Math.min(minLo, p.lng); maxLo = Math.max(maxLo, p.lng); });
  lat0 = maxLa + 0.02; lat1 = minLa - 0.02; lng0 = minLo - 0.02; lng1 = maxLo + 0.02;
  if (lat0 - lat1 < 0.004) { lat0 += 0.002; lat1 -= 0.002; }
  if (lng1 - lng0 < 0.004) { lng0 -= 0.002; lng1 += 0.002; }
  var h = '<div style="position:absolute;inset:0;background:linear-gradient(#e0f2fe,#f0f9ff);">';
  h += '<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(148,163,184,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.22) 1px,transparent 1px);background-size:34px 34px;"></div>';
  pins.forEach(function (p) {
    var px = ((p.lng - lng0) / (lng1 - lng0)) * W, py = ((lat0 - p.lat) / (lat0 - lat1)) * H;
    h += '<span title="' + grpEsc(p.name) + '" style="position:absolute;left:' + (px - 8) + 'px;top:' + (py - 8) + 'px;width:16px;height:16px;border-radius:50%;background:' + (p.me ? '#2563eb' : '#7c3aed') + ';border:2.5px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.4);"></span>';
    h += '<b style="position:absolute;left:' + (px + 10) + 'px;top:' + (py - 8) + 'px;font-size:9.5px;font-weight:900;color:#0f172a;text-shadow:0 1px 2px #fff;">' + grpEsc(p.name) + '</b>';
  });
  if (meet) {
    var mx = ((meet.lng - lng0) / (lng1 - lng0)) * W, my = ((lat0 - meet.lat) / (lat0 - lat1)) * H;
    h += '<span style="position:absolute;left:' + (mx - 9) + 'px;top:' + (my - 9) + 'px;font-size:17px;"></span>';
  }
  h += '</div><span class="gls-mttip"> 간이 지도 — 약속 장소는 검색으로 지정해 주세요</span>';
  host.innerHTML = h;
}
function rkGrpMeetSearch() {
  var inp = grpE('gls-meet-q');
  var q = String(inp && inp.value || '').trim();
  if (!q) { setToast('약속 장소를 적어 주세요. 예) 강남역 2번 출구'); if (inp) inp.focus(); return; }
  var box = grpE('gls-meetres');
  if (box) { box.hidden = false; box.innerHTML = '<div class="gls-mloading"> 「' + grpEsc(q) + '」 찾는 중…</div>'; }
  if (typeof nearbyJson !== 'function') { if (box) box.innerHTML = '<div class="gls-mloading">검색을 쓸 수 없습니다. 지도에서 찍어 주세요.</div>'; return; }
  nearbyJson('geocode', { q: q }, 8000, function (j) {
    var rows = (j && (j.results || j.elements)) || (Array.isArray(j) ? j : []);
    var out = [];
    for (var i = 0; i < rows.length && out.length < 5; i++) {
      var e = rows[i] || {};
      var la = parseFloat(e.lat), lo = parseFloat(e.lon);
      if (!isFinite(la) || !isFinite(lo)) continue;
      var nm = String(e.name || (e.display_name ? String(e.display_name).split(',')[0] : '') || q).trim();
      out.push({ name: nm || q, full: String(e.display_name || ''), lat: la, lng: lo });
    }
    if (out.length) { grpMeetRender(out); return; }
    /* v520 — OSM 이름 검색이 비어 있으면 Photon(한국어)으로 한 번 더 찾는다 (예: "강남역") */
    grpMeetPhoton(q, function (alt) {
      if (alt && alt.length) { grpMeetRender(alt); return; }
      rkGrp.meetRows = [];
      if (box) { box.hidden = false; box.innerHTML = '<div class="gls-mloading">검색 결과가 없습니다. 주소를 더 자세히 적거나, [ 지도에서 찍기]로 지정해 주세요.</div>'; }
    });
  });
}
function grpMeetRender(rows) {
  var box = grpE('gls-meetres');
  rkGrp.meetRows = rows || [];
  if (!box) return;
  box.hidden = false;
  if (!rows || !rows.length) {
    box.innerHTML = '<div class="gls-mloading">검색 결과가 없습니다. 주소를 더 자세히 적거나, [ 지도에서 찍기]로 지정해 주세요.</div>';
    return;
  }
  var h = '';
  rows.forEach(function (r, idx) {
    h += '<button type="button" class="gls-mrow" onclick="rkGrpMeetPick(' + idx + ')">'
      + '<b> ' + grpEsc(r.name) + '</b><span>' + grpEsc(r.full || (Number(r.lat).toFixed(5) + ', ' + Number(r.lng).toFixed(5))) + '</span></button>';
  });
  box.innerHTML = h;
}
function grpMeetPhoton(q, cb) {
  var done = false;
  function fin(v) { if (done) return; done = true; try { cb(v || []); } catch (e) {} }
  var tm = setTimeout(function () { fin([]); }, 7000);
  try {
    fetch('https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=6&bbox=124.0,33.0,132.0,39.5', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(tm);
        var out = [];
        ((j && j.features) || []).forEach(function (f) {
          var c = f && f.geometry && f.geometry.coordinates;
          if (!c || c.length < 2) return;
          var p = f.properties || {};
          var nm = String(p.name || p.street || p.city || q).trim();
          var full = [p.name, p.street, p.district, p.city, p.state].filter(Boolean).join(', ');
          out.push({ name: nm || q, full: full, lat: Number(c[1]), lng: Number(c[0]) });
        });
        fin(out);
      })['catch'](function () { clearTimeout(tm); fin([]); });
  } catch (e) { clearTimeout(tm); fin([]); }
}
function rkGrpMeetPick(idx) {
  var r = (rkGrp.meetRows || [])[idx];
  if (!r) return;
  rkGrpSetMeet(r.lat, r.lng, r.name);
}
function rkGrpSetMeet(lat, lng, name) {
  rkGrp.meet = { lat: Number(lat), lng: Number(lng), name: String(name || '약속 장소').slice(0, 60) };
  rkGrp.fit = false;
  rkGrp.arrived = {};
  grpSave();
  var nm = grpE('gls-meet-name'), clr = grpE('gls-meet-clear'), box = grpE('gls-meetres');
  if (nm) nm.textContent = rkGrp.meet.name;
  if (clr) clr.hidden = false;
  if (box) box.hidden = true;
  grpRenderMembers();
  grpDrawMap();
  setToast(' 약속 장소를 「' + rkGrp.meet.name + '」로 정했습니다. 모임원마다 남은 거리를 보여 드립니다.');
}
function rkGrpMeetClear() {
  rkGrp.meet = null;
  rkGrp.arrived = {};
  rkGrp.fit = false;
  grpSave();
  var nm = grpE('gls-meet-name'), clr = grpE('gls-meet-clear');
  if (nm) nm.textContent = '아직 없음';
  if (clr) clr.hidden = true;
  grpRenderMembers();
  grpDrawMap();
  setToast('약속 장소를 지웠습니다.');
}
function rkGrpMapPick() {
  rkGrp.pick = !rkGrp.pick;
  var tip = document.querySelector('#gls-map .gls-mttip');
  if (tip) tip.textContent = rkGrp.pick ? ' 지금 지도에서 약속 장소를 눌러 주세요' : ' [지도에서 찍기]를 누른 뒤 지도를 누르세요';
  setToast(rkGrp.pick ? '지도에서 약속 장소로 찍을 곳을 눌러 주세요.' : '지도 찍기 모드를 껐습니다.');
}
function grpInviteText() {
  var r = rkGrp.room || {};
  return '【렉카연대 24시 · ' + (r.name || '가족·모임') + ' 안심 위치】\n'
    + '아래 링크를 누르고 이름(별명)만 넣으면 우리끼리 서로의 위치가 지도에 보입니다.\n'
    + grpLink(r.gid) + '\n'
    + '(위치 공유는 각자 [켜기]를 누를 때만 켜지고, 끄면 즉시 멈춥니다. 방장이 모임을 끝내면 기록이 모두 지워집니다)';
}
function rkGrpCopyLink() {
  if (!rkGrp.room) return;
  var txt = grpInviteText();
  function done() { setToast(' 초대 링크를 복사했습니다. 단톡방에 붙여 넣으세요.'); }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { grpCopyFallback(txt, done); });
      return;
    }
  } catch (e) {}
  grpCopyFallback(txt, done);
}
function grpCopyFallback(txt, done) {
  try {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if (done) done();
  } catch (e) { setToast('복사가 막혔습니다. 초대 링크를 길게 눌러 복사해 주세요.'); }
}
function rkGrpShareLink() {
  if (!rkGrp.room) return;
  var txt = grpInviteText();
  try {
    if (navigator.share) {
      navigator.share({ title: (rkGrp.room.name || '가족·모임') + ' 안심 위치', text: txt }).then(function () {
        setToast(' 초대 링크를 보냈습니다.');
      }, function () {});
      return;
    }
  } catch (e) {}
  try { location.href = 'sms:?body=' + encodeURIComponent(txt); } catch (e2) { rkGrpCopyLink(); }
}
function rkGrpLeave() {
  rkGrp.msgs = []; rkGrp.seenN = 0;
  if (!rkGrp.room) return;
  if (!window.confirm('이 방에서 나갈까요?\n· 내 위치는 지도에서 바로 지워집니다.\n· 방장이 만든 방은 그대로 남습니다.')) return;
  var gid = rkGrp.room.gid, mid = grpMid();
  grpApi('leave', { gid: gid, mid: mid }).then(function () {});
  grpStopShare(false);
  rkGrp.room = null; rkGrp.join = ''; rkGrp.pending = false; rkGrp.meet = null; rkGrp.members = []; rkGrp.fit = false;
  grpSave();
  grpPollStop();
  grpPaint();
  setToast('방에서 나왔습니다. 초대 링크로 다시 들어올 수 있습니다.');
}
function rkGrpCloseRoom() {
  if (!rkGrp.room || !rkGrp.room.hkey) { setToast('방을 만든 폰(방장)만 모임을 종료할 수 있습니다.'); return; }
  if (!window.confirm('모임을 종료할까요?\n· 모임원 모두의 위치 기록이 서버에서 즉시 삭제됩니다.\n· 되돌릴 수 없습니다.')) return;
  rkGrp.msgs = []; rkGrp.seenN = 0;
  grpApi('close', { gid: rkGrp.room.gid, hkey: rkGrp.room.hkey }).then(function (j) {
    if (!j || !j.ok) { setToast('모임을 종료하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); return; }
    grpStopShare(false);
    rkGrp.room = null; rkGrp.join = ''; rkGrp.pending = false; rkGrp.meet = null; rkGrp.members = []; rkGrp.fit = false;
    grpSave();
    grpPollStop();
    grpPaint();
    setToast(' 모임을 종료하고 위치 기록 ' + (j.removed || 0) + '건을 모두 지웠습니다.');
  });
}
var RK_GRP_LS2 = 'rk_grp_lang_v522';
var RK_GRP_BCP = {ko: 'ko-KR', en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', vi: 'vi-VN'};
var RK_GRP_LANGN = {ko: '한국어', en: 'English', zh: '中文', ja: '日本語', vi: 'Tiếng Việt'};
var RK_GRP_FLAG = {ko: '', en: '', zh: '', ja: '', vi: ''};
var RK_GRP_STEPS = {
  ko: '1) 내 언어 선택 → 2)  자동 번역 켜기 → 3)  말하기 또는 글 입력 (상대방 언어로 자동 번역·음성 재생)',
  en: '1) Choose your language → 2) Turn on  Auto translate → 3) Tap  and speak, or type (translated and read aloud in the other language)',
  zh: '1) 选择我的语言 → 2) 开启  自动翻译 → 3) 点  说话或输入文字（自动翻译成对方语言并语音朗读）',
  ja: '1) 自分の言語を選ぶ → 2)  自動翻訳をオン → 3)  で話すか文字入力（相手の言語に自動翻訳・音声再生）',
  vi: '1) Chọn ngôn ngữ của bạn → 2) Bật  Tự động dịch → 3) Nhấn  để nói hoặc nhập chữ (tự động dịch và đọc thành tiếng)'
};
var RK_GRP_PH = {
  ko: '모임원에게 한 마디 (예: 지금 출발해)',
  en: 'Message (e.g. I am leaving now)',
  zh: '输入消息（例：我现在出发）',
  ja: 'メッセージ（例：いま出発します）',
  vi: 'Tin nhắn (ví dụ: Tôi đi ngay)'
};
var RK_GRP_MIC = {ko: '말로 보내기', en: 'Speak to send', zh: '语音发送', ja: '話して送信', vi: 'Nói để gửi'};
var RK_GRP_QUICK2 = {
  ko: [[' 내 위치 공유', 'loc'], [' 지금 출발합니다', '지금 출발합니다'], [' 10분 뒤 도착', '10분 뒤에 도착합니다'],
       [' 비상등 켜 주세요', '비상등을 켜 주세요'], [' 긴급합니다', '긴급합니다. 빨리 와 주세요'], [' 감사합니다', '도와주셔서 감사합니다']],
  en: [[' Share my location', 'loc'], [' Leaving now', 'I am leaving now'], [' Arriving in 10 min', 'I will arrive in 10 minutes'],
       [' Turn hazards on', 'Please turn on your hazard lights'], [' It is urgent', 'It is urgent, please come quickly'], [' Thank you', 'Thank you for your help']],
  zh: [[' 共享我的位置', 'loc'], [' 现在就出发', '我现在出发'], [' 10分钟后到达', '我10分钟后到达'],
       [' 请打开双闪灯', '请打开双闪灯'], [' 情况紧急', '情况紧急，请快点来'], [' 谢谢', '谢谢您的帮助']],
  ja: [[' 位置を共有', 'loc'], [' いま出発します', 'いま出発します'], [' 10分後に到着', '10分後に到着します'],
       [' ハザードを点けて', 'ハザードランプを点けてください'], [' 緊急です', '緊急です。早く来てください'], [' ありがとう', '助けてくださりありがとうございます']],
  vi: [[' Chia sẻ vị trí', 'loc'], [' Tôi đi ngay', 'Tôi đi ngay bây giờ'], [' 10 phút nữa tới', 'Tôi sẽ đến sau 10 phút'],
       [' Bật đèn khẩn cấp', 'Vui lòng bật đèn cảnh báo nguy hiểm'], [' Khẩn cấp', 'Khẩn cấp, xin hãy đến nhanh'], [' Cảm ơn', 'Cảm ơn bạn đã giúp']]
};
function grpLoadTr() {
  try {
    var d = JSON.parse(localStorage.getItem(RK_GRP_LS2) || 'null') || {};
    if (RK_GRP_BCP[d.lang]) rkGrp.lang = d.lang;
    rkGrp.autoTr = d.autoTr !== false;
    rkGrp.autoSpeak = d.autoSpeak === true;
  } catch (e) {}
}
function grpSaveTr() {
  try {
    localStorage.setItem(RK_GRP_LS2, JSON.stringify({lang: rkGrp.lang, autoTr: !!rkGrp.autoTr, autoSpeak: !!rkGrp.autoSpeak}));
  } catch (e) {}
}
function grpPaintTr() {
  if (!RK_GRP_BCP[rkGrp.lang]) rkGrp.lang = 'ko';
  var sel = grpE('gls-tr-lang');
  if (sel && sel.value !== rkGrp.lang) sel.value = rkGrp.lang;
  var sw = grpE('gls-tr-sw'), swb = grpE('gls-tr-sw-b');
  if (sw) { try { sw.classList.toggle('on', !!rkGrp.autoTr); } catch (e0) {} sw.setAttribute('aria-checked', rkGrp.autoTr ? 'true' : 'false'); }
  if (swb) swb.textContent = rkGrp.autoTr ? '켜짐' : '꺼짐';
  var sp = grpE('gls-tr-spk'), spb = grpE('gls-tr-spk-b');
  if (sp) { try { sp.classList.toggle('on', !!rkGrp.autoSpeak); } catch (e1) {} sp.setAttribute('aria-checked', rkGrp.autoSpeak ? 'true' : 'false'); }
  if (spb) spb.textContent = rkGrp.autoSpeak ? '켜짐' : '꺼짐';
  var tip = grpE('gls-tr-tip');
  if (tip) tip.textContent = RK_GRP_STEPS[rkGrp.lang] || RK_GRP_STEPS.ko;
  var inp = grpE('gls-chat-in');
  if (inp) inp.setAttribute('placeholder', RK_GRP_PH[rkGrp.lang] || RK_GRP_PH.ko);
  var mic = grpE('gls-chat-mic');
  if (mic) {
    mic.textContent = ' ' + (RK_GRP_MIC[rkGrp.lang] || RK_GRP_MIC.ko);
    mic.setAttribute('aria-label', '말로 보내기 — ' + (RK_GRP_LANGN[rkGrp.lang] || '한국어') + '로 말하면 바로 방에 전송됩니다');
  }
}
function grpRenderQuick() {
  var box = grpE('gls-quick');
  if (!box) return;
  var rows = RK_GRP_QUICK2[rkGrp.lang] || RK_GRP_QUICK2.ko;
  box.innerHTML = '';
  for (var i = 0; i < rows.length; i++) {
    (function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = r[0];
      b.onclick = function () { if (r[1] === 'loc') rkGrpQuickLoc(); else rkGrpQuick(r[1]); };
      box.appendChild(b);
    })(rows[i]);
  }
}
function rkGrpLangSet(l) {
  if (!RK_GRP_BCP[l]) return;
  rkGrp.lang = l;
  grpSaveTr();
  try { grpPaintTr(); grpRenderQuick(); } catch (e0) {}
  try { grpRenderChat(true); } catch (e1) {}
  try { setToast('내 언어를 ' + (RK_GRP_FLAG[l] || '') + ' ' + (RK_GRP_LANGN[l] || '') + ' 로 바꿨습니다 — 상대 글은 이 언어로 번역됩니다.'); } catch (e2) {}
}
function rkGrpTrToggle() {
  rkGrp.autoTr = !rkGrp.autoTr;
  grpSaveTr();
  try { grpPaintTr(); grpRenderChat(true); } catch (e0) {}
  try {
    setToast(rkGrp.autoTr
      ? ' 자동 번역을 켰습니다 — 상대가 보낸 글을 내 언어로 함께 보여 드립니다.'
      : ' 자동 번역을 껐습니다 — 원문만 보입니다.');
  } catch (e1) {}
}
function rkGrpSpeakToggle() {
  rkGrp.autoSpeak = !rkGrp.autoSpeak;
  grpSaveTr();
  try { grpPaintTr(); } catch (e0) {}
  try {
    setToast(rkGrp.autoSpeak
      ? ' 자동 음성을 켰습니다 — 새 글이 오면 내 언어로 읽어 드립니다.'
      : ' 자동 음성을 껐습니다.');
  } catch (e1) {}
  if (rkGrp.autoSpeak) {
    grpSpeakText(rkGrp.lang === 'ko' ? '자동 음성을 켰습니다. 새 글이 오면 읽어 드립니다.'
      : ({en: 'Auto voice is on. New messages will be read aloud.', zh: '自动语音已开启。收到新消息时会朗读。',
          ja: '自動音声をオンにしました。新しいメッセージを読み上げます。', vi: 'Đã bật đọc tự động. Tin nhắn mới sẽ được đọc.'}[rkGrp.lang] || '자동 음성을 켰습니다.'));
  }
}
function grpMsgLang(m) {
  var l = String((m && m.lang) || '').toLowerCase();
  if (RK_GRP_BCP[l]) return l;
  var t = String((m && m.text) || '');
  if (!t) return '';
  if (/[\uAC00-\uD7A3\u3131-\u318E]/.test(t)) return 'ko';
  return 'xx';   /* 언어를 모르는 외국어 */
}
function grpTrNeed(m) {
  if (!m || String(m.mid) === String(grpMid())) return false;
  if (!rkGrp.autoTr) return false;
  var l = grpMsgLang(m);
  if (!l) return false;
  if (l === rkGrp.lang) return false;
  if (l === 'xx' && rkGrp.lang !== 'ko') return false;
  return true;
}
function grpTrKey(m) { return String((m && m.id) || 0) + '|' + rkGrp.lang; }
function grpTrAskW(text, to, cb) {
  var s0 = String(text || '').trim();
  if (!s0) { try { cb(''); } catch (e0) {} return; }
  var done = false;
  function fin(v) { if (done) return; done = true; try { cb(String(v || '').trim()); } catch (e1) {} }
  var url = (typeof RK_AI_URL === 'string' ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/translate';
  var tm = setTimeout(function () { fin(''); }, 8000);
  try {
    fetch(url, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, cache: 'no-store',
      body: JSON.stringify({text: s0.slice(0, 300), to: to, field: 'towing'})
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(tm);
      if (j && j.ok) { fin(j.out || j.ko || ''); return; }
      fin('');
    })['catch'](function () { clearTimeout(tm); fin(''); });
  } catch (e2) { clearTimeout(tm); fin(''); }
}
function grpTFill(m, speak) {
  if (!m || !grpTrNeed(m)) return;
  var key = grpTrKey(m);
  if (rkGrp.trs[key] != null) { grpTPaint(m, rkGrp.trs[key]); if (speak) grpTSpeakOnce(m, rkGrp.trs[key]); return; }
  if (rkGrp.trFail[key]) { if (speak) grpTSpeakOnce(m, String(m.text || '')); return; }
  if (rkGrp.asking[key]) return;
  if (Object.keys(rkGrp.trs || {}).length > 240) { rkGrp.trs = {}; rkGrp.trFail = {}; }
  rkGrp.asking[key] = 1;
  grpTrAskW(m.text, rkGrp.lang, function (out) {
    delete rkGrp.asking[key];
    if (out) { rkGrp.trs[key] = out; grpTPaint(m, out); if (speak) grpTSpeakOnce(m, out); }
    else { rkGrp.trFail[key] = 1; grpTPaint(m, ''); if (speak) grpTSpeakOnce(m, String(m.text || '')); }
  });
}
function grpTPaint(m, text) {
  var el = null;
  try { el = grpE('gls-ctr-' + String((m && m.id) || 0)); } catch (e0) {}
  if (!el) return;
  if (!text) { el.style.display = 'none'; el.textContent = ''; return; }
  el.style.display = '';
  el.textContent = text;
  try { el.classList.remove('wait'); } catch (e1) {}
}
function grpSpeakText(text) {
  var t = String(text || '').trim();
  if (!t) return;
  try {
    if (rkGrp.lang === 'ko' && typeof speak === 'function') { speak(t); return; }
    if (typeof rkSpeakLang === 'function') { rkSpeakLang(t, RK_GRP_BCP[rkGrp.lang] || 'ko-KR'); return; }
    if (typeof speak === 'function') speak(t);
  } catch (e) {}
}
function grpTSpeakOnce(m, text) {
  if (!rkGrp.autoSpeak || !rkGrp.open) return;
  var k = String((m && m.id) || 0) + '|sp';
  if (rkGrp.spoke[k]) return;
  rkGrp.spoke[k] = 1;
  grpSpeakText(text);
}
function rkGrpTalk() {
  if (!rkGrp.room) { try { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); } catch (e0) {} return false; }
  var C = window.SpeechRecognition || window.webkitSpeechRecognition;
  var btn = grpE('gls-chat-mic');
  if (!C) { try { setToast('이 브라우저는 음성 인식을 지원하지 않아요. 글로 적어 보내 주세요.'); } catch (e1) {} return false; }
  if (rkGrp.rec) {
    rkGrp.sid++;
    try { rkGrp.rec.onresult = null; rkGrp.rec.onend = null; rkGrp.rec.onerror = null; rkGrp.rec.abort(); } catch (e2) {}
    rkGrp.rec = null;
    if (btn) { try { btn.classList.remove('on'); } catch (e3) {} }
    if (rkGrp.lastMic === btn) { rkGrp.lastMic = null; return false; }
  }
  /* 다른 마이크(계속 듣기·통역 창)와 겹치지 않게 잠시 멈춘다 */
  try { if (typeof listening !== 'undefined' && listening && typeof stopListening === 'function') stopListening(); } catch (e4) {}
  var rec = null;
  try { rec = new C(); } catch (e5) { return false; }
  var sid = ++rkGrp.sid;
  rkGrp.rec = rec;
  rkGrp.lastMic = btn;
  rec.lang = RK_GRP_BCP[rkGrp.lang] || 'ko-KR';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  if (btn) { try { btn.classList.add('on'); } catch (e6) {} }
  var got = '';
  rec.onstart = function () {
    try { setToast(' ' + (RK_GRP_LANGN[rkGrp.lang] || '한국어') + '로 말씀하세요 — 말이 끝나면 바로 방에 전송됩니다.'); } catch (e7) {}
  };
  rec.onresult = function (ev) {
    if (sid !== rkGrp.sid) return;
    var fin = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (!r || !r[0]) continue;
        if (r.isFinal) fin += r[0].transcript;
        else {
          var inp0 = grpE('gls-chat-in');
          if (inp0) inp0.value = String(r[0].transcript || '');
        }
      }
    } catch (e8) {}
    if (fin) got += fin;
  };
  rec.onerror = function () {};
  rec.onend = function () {
    if (sid !== rkGrp.sid) return;
    rkGrp.rec = null;
    if (btn) { try { btn.classList.remove('on'); } catch (e9) {} }
    var inp = grpE('gls-chat-in');
    var txt = String(got || '').trim();
    if (inp) inp.value = '';
    if (txt) { try { rkGrpChatSend(txt); } catch (e10) {} }
    else { try { setToast('말이 잘 안 들렸습니다. [ 말로 보내기]를 다시 눌러 주세요.'); } catch (e11) {} }
  };
  try { rec.start(); } catch (e12) { rkGrp.rec = null; if (btn) { try { btn.classList.remove('on'); } catch (e13) {} } }
  return true;
}
function rkGrpQuickLoc() {
  if (!rkGrp.room) { try { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요.'); } catch (e0) {} return; }
  if (rkGrp.on) { try { setToast(' 위치 공유가 이미 켜져 있습니다 — 20초마다 내 위치가 올라갑니다.'); } catch (e1) {} }
  else { try { grpStartShare(true); } catch (e2) {} }
  setTimeout(function () {
    try { var map = grpE('gls-map'); if (map && map.scrollIntoView) map.scrollIntoView({block: 'center'}); } catch (e3) {}
  }, 260);
}
function rkGrpTrRoom() {
  if (!rkGrp.room) {
    try { rkGrpOpen(); } catch (e0) {}
    setTimeout(function () {
      try { setToast('먼저 방을 만들거나 초대 링크로 들어와 주세요. 방을 만들면 5개국어 자동 번역 단체톡이 함께 열립니다.'); } catch (e1) {}
    }, 320);
    return false;
  }
  try { rkGrp.autoTr = true; grpSaveTr(); } catch (e2) {}
  var ok = rkGrpChat();
  setTimeout(function () {
    try { grpPaintTr(); grpRenderQuick(); rkGrpTrHint(); } catch (e3) {}
  }, 420);
  return ok;
}
function rkGrpTrHint() {
  try {
    setToast(' 5개국어 자동 번역 단체톡 — 내 언어를 고르고  말로 보내기를 누르면 각자 폰에서 각자 언어로 번역됩니다.');
  } catch (e) {}
}
try {
  window.rkGrpTalk = rkGrpTalk; window.rkGrpLangSet = rkGrpLangSet; window.rkGrpTrToggle = rkGrpTrToggle;
  window.rkGrpSpeakToggle = rkGrpSpeakToggle; window.rkGrpQuickLoc = rkGrpQuickLoc; window.rkGrpTrRoom = rkGrpTrRoom;
} catch (eW2) {}
(function () {
  try {
    var q = new URLSearchParams(location.search || '');
    var g = q.get('grp');
    if (g) {
      var gg = String(g).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (gg) {
        grpLoad();
        if (rkGrp.room && String(rkGrp.room.gid) === gg) { rkGrp.join = ''; rkGrp.pending = false; }
        else { rkGrp.join = gg; rkGrp.pending = true; }
        setTimeout(function () {
          try { rkGrpOpen(gg); } catch (e) {}
          try {
            var nick = grpE('gls-nick');
            if (nick && !nick.value && rkGrp.mine.name) nick.value = rkGrp.mine.name;
          } catch (e2) {}
        }, 900);
      }
    }
  } catch (e) {}
})();
try { window.rkGrpOpen = rkGrpOpen; window.rkGrpOpenMeet = rkGrpOpenMeet; window.rkGrpClose = rkGrpClose; window.rkGrpCreate = rkGrpCreate; window.rkGrpNameSet = rkGrpNameSet; window.rkGrpJoinByCode = rkGrpJoinByCode; window.rkGrpJoinStart = rkGrpJoinStart; window.rkGrpJoinLater = rkGrpJoinLater; window.rkGrpToggleShare = rkGrpToggleShare; window.rkGrpCopyLink = rkGrpCopyLink; window.rkGrpShareLink = rkGrpShareLink; window.rkGrpMeetSearch = rkGrpMeetSearch; window.rkGrpMeetPick = rkGrpMeetPick; window.rkGrpMeetClear = rkGrpMeetClear; window.rkGrpMapPick = rkGrpMapPick; window.rkGrpLeave = rkGrpLeave; window.rkGrpCloseRoom = rkGrpCloseRoom; } catch (eW) {}