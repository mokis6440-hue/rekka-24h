/* m72310 — index.html L72310 에서 분리 (v621) */
(function () {
  try {
    var q = new URLSearchParams(location.search || '');
    if (q.get('flshare') !== '1') return;
    var CODE = String(q.get('fc') || '').trim().toUpperCase();
    var NO = String(q.get('fv') || '').trim();
    var KEY = String(q.get('fk') || '').trim();
    if (!CODE || !NO || !KEY) return;
    var API = 'https://rekka-fleet.mokis6440.workers.dev/api/fleet/loc';
    var ONKEY = 'rk_flshare_' + CODE + '_' + NO;
    var st = { on: false, timer: 0, last: '', comp: '', mgr: '', ok: 0, fail: 0, busy: false };

    var wrap = document.createElement('div');
    wrap.className = 'fls-wrap';
    wrap.id = 'fls-wrap';
    wrap.innerHTML =
      '<div class="fls-card">'
      + '<span class="fls-ttl"> 위치공유 — <span id="fls-no"></span></span>'
      + '<span class="fls-sub" id="fls-comp">회사 정보를 확인하는 중…</span>'
      + '<button type="button" class="fls-big" id="fls-btn" onclick="flsToggle()"> 위치공유 켜기 (ON)</button>'
      + '<span class="fls-state" id="fls-state">아직 꺼져 있습니다. 켜면 20초마다 회사 관제로 위치가 전송됩니다.</span>'
      + '<span class="fls-note"> 이 링크는 <b>우리 회사 차량 한 대</b>에만 쓰는 고유 주소입니다. 위치는 회사 관제 담당자만 봅니다.<br>'
      + '· 화면을 닫거나 [OFF]를 누르면 전송이 멈춥니다.<br>· 배터리를 아끼려면 필요할 때만 켜 두세요.<br>'
      + '· 사고가 났다면 바로 <a href="tel:15994984" style="font-weight:900;color:#0369a1;">1599-4984</a> 로 전화 주세요.</span>'
      /* ══ v523 —  정산 완료 배너(사장님이 지급완료(결재)하면 자동으로 뜬다) ══ */
      + '<div class="fls-set" id="fls-set" hidden>'
      + '<span class="fls-set-ttl"> 정산 완료!</span>'
      + '<span class="fls-set-amt" id="fls-set-amt"></span>'
      + '<span class="fls-set-sub" id="fls-set-sub">세금계산서를 발행해 주세요.</span>'
      + '<button type="button" class="fls-set-copy" onclick="flsSettleCopy()"> 계산서 발행 정보 복사 + 홈택스 바로가기</button>'
      + '<button type="button" class="fls-set-x" onclick="flsSettleHide()">확인했습니다 (이 알림 닫기)</button>'
      + '</div>'
      /* ══ v523 —  현장 사진 보내기(차량·현장·기타) → 회사 ERP·사장님 관리자 창 ══ */
      + '<div class="fls-ph">'
      + '<span class="fls-ph-h"> 현장 사진 보내기 <span id="fls-ph-n">0/3</span></span>'
      + '<span class="fls-ph-sub">차량·현장 사진을 찍으면 회사 ERP와 사장님 관리자 창에 바로 올라갑니다. (칸마다 1장, 다시 찍으면 바뀝니다)</span>'
      + '<div class="fls-ph-grid" id="fls-ph-grid"></div>'
      + '<span class="fls-ph-state" id="fls-ph-state"></span>'
      + '</div>'
      + '<button type="button" onclick="flsClose()" style="width:100%;margin-top:10px;padding:11px;border:1.5px solid #cbd5e1;border-radius:11px;background:#fff;font-family:inherit;font-size:12.5px;font-weight:900;color:#334155;cursor:pointer;">그냥 닫기</button>'
      + '</div>';
    document.body.appendChild(wrap);
    var elNo = document.getElementById('fls-no');
    if (elNo) elNo.textContent = NO;

    function post(body) {
      return fetch(API, {
        method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'network' }; });
    }
    function hhmm() {
      var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }
    function paint() {
      var b = document.getElementById('fls-btn'), t = document.getElementById('fls-state'), c = document.getElementById('fls-comp');
      if (b) {
        b.textContent = st.on ? '위치공유 끄기 (OFF)' : ' 위치공유 켜기 (ON)';
        b.className = 'fls-big' + (st.on ? ' off' : '');
      }
      if (c) c.innerHTML = (st.comp ? ('<b>' + st.comp + '</b> · ') : '') + '차량 <b>' + NO + '</b>'
        + (st.mgr ? ('<br>담당 ' + st.mgr) : '');
      if (t) {
        if (st.on) {
          t.innerHTML = (st.last ? (' <b>전송 중</b> — 마지막 전송 ' + st.last + ' (성공 ' + st.ok + ')') : ' <b>전송 준비 중…</b> 위치 권한을 허용해 주세요.')
            + '<br>화면을 닫으면 전송이 멈춥니다.';
        } else {
          t.innerHTML = ' <b>꺼짐</b> — 위치가 전송되지 않습니다.';
        }
      }
    }
    function sendOnce() {
      if (!st.on || st.busy) return;
      if (!navigator.geolocation) {
        var t0 = document.getElementById('fls-state');
        if (t0) t0.textContent = '이 브라우저에서는 위치를 보낼 수 없습니다. 사장님께 전화해 주세요.';
        return;
      }
      st.busy = true;
      navigator.geolocation.getCurrentPosition(function (p) {
        post({ action: 'ping', code: CODE, no: NO, key: KEY, lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy })
          .then(function (j) {
            st.busy = false;
            if (j && j.ok) { st.ok++; st.last = hhmm(); st.fail = 0; }
            else if (j && (j.off || j.error === 'loc_off')) { st.on = false; stop(true); try { localStorage.removeItem(ONKEY); } catch (e) {} }
            else { st.fail++; }
            paint();
          });
      }, function () {
        st.busy = false;
        st.fail++;
        paint();
        var t = document.getElementById('fls-state');
        if (t) t.innerHTML = ' 위치 권한이 꺼져 있어 전송하지 못했습니다.<br>브라우저 주소창의  → 위치 → <b>허용</b>으로 바꾸고 다시 [ON]을 눌러 주세요.';
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
    }
    function start() {
      st.on = true;
      try { localStorage.setItem(ONKEY, '1'); } catch (e) {}
      paint();
      sendOnce();
      if (st.timer) { try { clearInterval(st.timer); } catch (e2) {} }
      st.timer = setInterval(sendOnce, 20000);
    }
    function stop(silent) {
      st.on = false;
      if (st.timer) { try { clearInterval(st.timer); } catch (e) {} st.timer = 0; }
      try { localStorage.removeItem(ONKEY); } catch (e2) {}
      paint();
      if (!silent) post({ action: 'off', code: CODE, no: NO, key: KEY });
    }
    window.flsToggle = function () { if (st.on) stop(false); else start(); };
    window.flsClose = function () { try { wrap.parentNode.removeChild(wrap); } catch (e) {} try { history.back(); } catch (e2) {} };

    /* ══ v523  현장 사진 — 차량·현장·기타 3칸, 긴 변 900px JPEG 로 줄여 올린다 ══ */
    var PH = { car: '', scene: '', etc: '' };
    var PH_NM = { car: ' 차량 사진', scene: ' 현장 사진', etc: ' 기타' };
    var PH_NM2 = { car: '차량', scene: '현장', etc: '기타' };
    var SETTLE_API = 'https://rekka-fleet.mokis6440.workers.dev/api/settle/notice';
    var RSEL = { name: '렉카연대 긴급출동 서비스', no: '348-12-03479', ceo: '목인수', item: '긴급출동 용역' };
    var ACK_KEY = 'rk_fls_settle_ack_' + CODE + '_' + NO;
    var settleNow = null, settleTimer = 0;

    function phEl(id) { return document.getElementById(id); }
    function phState(t) { var e = phEl('fls-ph-state'); if (e) e.textContent = t || ''; }
    function phPaint() {
      var host = phEl('fls-ph-grid');
      if (!host) return;
      var slots = [['car', PH_NM.car], ['scene', PH_NM.scene], ['etc', PH_NM.etc]];
      var h = '', cnt = 0, i, k, it;
      for (i = 0; i < slots.length; i++) {
        k = slots[i][0];
        it = PH[k] || '';
        if (it) cnt++;
        h += '<div class="fls-ph-slot">'
          + '<div class="fls-ph-img" id="fls-ph-im-' + k + '">'
          + (it ? ('<img src="' + it + '" alt="' + slots[i][1] + '">') : '사진 없음')
          + '</div>'
          + '<div class="fls-ph-side"><b>' + slots[i][1] + (it ? ' ' : '') + '</b>'
          + '<div class="fls-ph-b">'
          + '<button type="button" onclick="flsPhotoPick(\'' + k + '\',\'cam\')"> 찍기</button>'
          + '<button type="button" onclick="flsPhotoPick(\'' + k + '\',\'gal\')"> 앨범</button>'
          + (it ? ('<button type="button" class="del" onclick="flsPhotoDel(\'' + k + '\')" aria-label="이 사진 지우기"> 지우기</button>') : '')
          + '</div></div></div>';
      }
      host.innerHTML = h;
      var nEl = phEl('fls-ph-n');
      if (nEl) nEl.textContent = cnt + '/3';
    }
    function flsPhotoPick(slot, how) {
      try {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        if (how === 'cam') inp.setAttribute('capture', 'environment');
        inp.style.display = 'none';
        inp.onchange = function () {
          var f = (inp.files && inp.files[0]) || null;
          try { if (inp.parentNode) inp.parentNode.removeChild(inp); } catch (e0) {}
          if (f) flsPhotoFile(f, slot);
        };
        document.body.appendChild(inp);
        inp.click();
      } catch (e) { phState(' 이 브라우저에서는 사진을 고를 수 없습니다.'); }
    }
    function flsResize(img, edge, q) {
      var w = img.width || img.naturalWidth || 1, h = img.height || img.naturalHeight || 1;
      var sc = Math.min(1, edge / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
      var cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d');
      try { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(img, 0, 0, cw, ch); } catch (e) {}
      var out = '';
      try { out = cv.toDataURL('image/jpeg', q); } catch (e2) { out = ''; }
      var t = 0;
      while (out && out.length > (edge > 400 ? 150000 : 15000) && t < 5) {
        q = Math.max(0.3, q - 0.1);
        try { out = cv.toDataURL('image/jpeg', q); } catch (e3) { break; }
        t++;
      }
      return out;
    }
    function flsPhotoFile(f, slot) {
      if (!f) return;
      phState(' 사진을 줄이는 중…');
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          var full = flsResize(img, 900, 0.72), thumb = flsResize(img, 240, 0.55);
          if (!full) { phState(' 사진을 처리하지 못했습니다. 다른 사진으로 해 주세요.'); return; }
          phState(' 사진을 올리는 중…');
          post({ action: 'photo', code: CODE, no: NO, key: KEY, slot: slot, data: full, thumb: thumb, note: '' })
            .then(function (j) {
              if (!j || !j.ok) {
                phState(' 사진을 올리지 못했습니다. ' + (j && j.error === 'photo_too_big' ? '사진이 너무 큽니다(다른 사진으로).' : j && j.error === 'bad_key' ? '링크가 만료되었습니다. 회사 담당자에게 새 링크를 받아 주세요.' : '인터넷 연결을 확인해 주세요.'));
                return;
              }
              PH[slot] = thumb || full;
              phPaint();
              phState(' ' + (PH_NM2[slot] || '') + ' 사진을 올렸습니다 (' + (j.at || '') + ') — 회사 ERP·사장님 화면에 바로 보입니다.');
            });
        };
        img.onerror = function () { phState(' 사진을 읽지 못했습니다. 다른 사진으로 해 주세요.'); };
        img.src = String(rd.result || '');
      };
      rd.onerror = function () { phState(' 사진을 읽지 못했습니다.'); };
      rd.readAsDataURL(f);
    }
    function flsPhotoDel(slot) {
      post({ action: 'photo', code: CODE, no: NO, key: KEY, slot: slot, data: '' }).then(function (j) {
        PH[slot] = '';
        phPaint();
        phState(' ' + (PH_NM2[slot] || '') + ' 사진을 지웠습니다.');
      });
    }
    function flsPhotosLoad() {
      post({ action: 'photos', code: CODE, no: NO, key: KEY }).then(function (j) {
        if (!j || !j.ok) { phPaint(); return; }
        var a = j.photos || [], i;
        for (i = 0; i < a.length; i++) {
          if (a[i] && a[i].slot) PH[a[i].slot] = a[i].thumb || a[i].url || '';
        }
        phPaint();
      });
    }

    /* ══ v523  정산 완료 알림 — 사장님이 지급완료(결재)하면 자동으로 뜬다 ══ */
    function won2(v) {
      var x = Math.round(Number(v || 0));
      if (!isFinite(x)) x = 0;
      return x.toLocaleString('ko-KR') + '원';
    }
    function flsSettleCheck() {
      if (!CODE || !NO || !KEY) return;
      try {
        fetch(SETTLE_API + '?code=' + encodeURIComponent(CODE) + '&no=' + encodeURIComponent(NO) + '&key=' + encodeURIComponent(KEY), { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var box = phEl('fls-set');
            if (!box) return;
            if (!j || !j.ok || !j.settled || !j.notice) { box.hidden = true; return; }
            if (j.seller && j.seller.no) RSEL = j.seller;
            settleNow = j.notice;
            var ack = '';
            try { ack = localStorage.getItem(ACK_KEY) || ''; } catch (e) {}
            if (ack && ack === String(j.notice.paid_at || '')) { box.hidden = true; return; }
            box.hidden = false;
            var amt = phEl('fls-set-amt'), sub = phEl('fls-set-sub');
            if (amt) amt.textContent = won2(j.notice.net) + ' · ' + String(j.notice.paid_at || '').slice(0, 16);
            if (sub) {
              sub.innerHTML = '세금계산서를 발행해 주세요.'
                + (j.notice.company ? ('<br> ' + j.notice.company) : '')
                + (j.notice.service ? (' · ' + j.notice.service) : '')
                + '<br>공급받는자: ' + (RSEL.name || '렉카연대 긴급출동 서비스') + ' ' + (RSEL.no || '348-12-03479');
            }
          })['catch'](function () {});
      } catch (e) {}
    }
    function flsSettleHide() {
      var box = phEl('fls-set');
      if (box) box.hidden = true;
      try { localStorage.setItem(ACK_KEY, String((settleNow && settleNow.paid_at) || '')); } catch (e) {}
      try { setToast('확인했습니다. 정산 내역은 사장님 관리자 창  정산에 남아 있습니다.'); } catch (e2) {}
    }
    function flsSettleCopy() {
      var nn = settleNow || {};
      var net = Math.round(Number(nn.net || 0));
      var sup = Math.round(net / 1.1), vat = net - sup;
      var txt = '[세금계산서 발행 — 공급받는자]\n'
        + '상호: ' + (RSEL.name || '렉카연대 긴급출동 서비스') + '\n'
        + '사업자등록번호: ' + (RSEL.no || '348-12-03479') + '\n'
        + '대표자: ' + (RSEL.ceo || '목인수') + '\n'
        + '품목: ' + (RSEL.item || '긴급출동 용역') + '\n'
        + '공급가액: ' + won2(sup) + '\n'
        + '세액: ' + won2(vat) + '\n'
        + '합계: ' + won2(net) + '\n'
        + '작성일자: ' + String(nn.paid_at || '').slice(0, 10) + '\n'
        + '※ 실제 발행은 홈택스에 로그인해 직접 합니다(자동 전송 아님).';
      var done = function () {
        try { setToast(' 계산서 발행 정보를 복사했습니다. 홈택스를 엽니다.'); } catch (e) {}
        try { window.open('https://www.hometax.go.kr/', '_blank', 'noopener'); } catch (e2) {}
        try { location.href = 'https://www.hometax.go.kr/'; } catch (e3) {}
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { flsCopy2(txt); done(); });
          return;
        }
      } catch (e) {}
      flsCopy2(txt);
      done();
    }
    function flsCopy2(t) {
      try {
        var ta = document.createElement('textarea');
        ta.value = t; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e) {}
    }
    try {
      window.flsPhotoPick = flsPhotoPick; window.flsPhotoDel = flsPhotoDel;
      window.flsSettleCopy = flsSettleCopy; window.flsSettleHide = flsSettleHide;
      window.flsSettleCheck = flsSettleCheck; window.flsPhotosLoad = flsPhotosLoad;
    } catch (eW) {}
    phPaint();
    flsPhotosLoad();
    flsSettleCheck();
    if (settleTimer) clearInterval(settleTimer);
    settleTimer = setInterval(flsSettleCheck, 60000);

    paint();
    post({ action: 'state', code: CODE, no: NO, key: KEY }).then(function (j) {
      if (!j || !j.ok) {
        var c = document.getElementById('fls-comp'), t = document.getElementById('fls-state');
        if (c) c.textContent = '회사 ' + CODE + ' · 차량 ' + NO;
        if (t) t.innerHTML = ' ' + (j && j.error === 'bad_key' ? '링크가 만료되었거나 차량 열쇠가 맞지 않습니다. 회사 담당자에게 새 링크를 받아 주세요.'
          : j && j.error === 'not_found' ? '회사 공간에서 이 차량을 찾지 못했습니다. 차량번호를 확인해 주세요.'
          : '회사 정보를 확인하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 열어 주세요.');
        return;
      }
      st.comp = j.company || CODE;
      st.mgr = j.manager || '';
      paint();
      var wasOn = false;
      try { wasOn = localStorage.getItem(ONKEY) === '1'; } catch (e) {}
      if (j.on && wasOn) start();
      else if (j.on && !wasOn) {
        var t = document.getElementById('fls-state');
        if (t) t.innerHTML = ' 회사에서 위치공유를 켜 두었습니다. 아래 <b>[ON]</b>을 누르면 전송이 시작됩니다.';
      }
    });
  } catch (e) { /* 위치공유 페이지가 아니면 아무 것도 하지 않는다 */ }
})();