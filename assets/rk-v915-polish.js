/*! rk-v915-polish.js — v915 정리 묶음(155·157·158·159·160·161·162) 로컬 마감 보조 레이어
   ──────────────────────────────────────────────────────────────────────────────
   159번 — «내 정보 작성 완료 시 자동 접기 + 아바타 밑 상태 표시»
     ① 닉네임 · 상태메시지 · 전화번호: 저장이 끝난(입력값 = 저장값, 비어 있지 않음) 줄은
        자동으로 한 줄 요약(«닉네임  인수  완료  수정»)으로 접힌다.
     ② 접힌 줄을 터치하면 그 줄만 수정용 입력칸으로 펼쳐진다.
     ③ «내 정보 저장» 을 누르면 다시 자동으로 접힌다.
     ④ 아바타 바로 밑에 상태 표시(«완료» / «2/3 작성» / «미작성»).
   검증 API: window.__rk915.state() · paint()
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk915) return;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function norm(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }

  var PF = [
    { k: 'nick', id: 'rk101PfNick', lb: '닉네임', src: 'nick' },
    { k: 'status', id: 'rk101PfStatus', lb: '한 줄 상태', src: 'statusMsg' },
    { k: 'phone', id: 'rk101PfPhone', lb: '전화번호', src: 'phone' }
  ];
  var edit = { nick: false, status: false, phone: false };
  var lastSig = '';
  var counts = { paints: 0, collapses: 0, expands: 0, saves: 0 };

  function saved() {
    try {
      if (window.__rk101 && typeof window.__rk101.profile === 'function') return window.__rk101.profile() || {};
    } catch (e0) {}
    return {};
  }
  function inp(f) { return id(f.id); }

  function ensureSum(f, input) {
    var sum = id('rk915Sum_' + f.k);
    if (!sum) {
      sum = document.createElement('button');
      sum.type = 'button';
      sum.id = 'rk915Sum_' + f.k;
      sum.className = 'rk915-pfsum';
      sum.setAttribute('data-rk915-f', f.k);
      sum.setAttribute('aria-label', f.lb + ' 완료 — 눌러서 수정');
      sum.innerHTML = '<span class="rk915-pfsum-lb">' + f.lb + '</span>' +
        '<b class="rk915-pfsum-v"></b>' +
        '<span class="rk915-pfsum-ok">완료</span>' +
        '<span class="rk915-pfsum-ed">수정</span>';
      sum.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        edit[f.k] = true;
        counts.expands++;
        paint(true);
        try {
          var i2 = inp(f);
          if (i2) {
            i2.style.display = '';
            try { i2.focus(); } catch (e1) {}
            try { i2.setSelectionRange(i2.value.length, i2.value.length); } catch (e2) {}
          }
        } catch (e3) {}
      });
      var host = input.parentNode;
      host.insertBefore(sum, input);
    }
    return sum;
  }

  function paint(force) {
    var scr = id('rk101Profile');
    if (!scr) return;
    if (scr.hidden) {
      lastSig = '';
      edit = { nick: false, status: false, phone: false };
      return;
    }
    var sv = saved();
    var sig = [norm(sv.nick), norm(sv.statusMsg), norm(sv.phone), edit.nick, edit.status, edit.phone];
    PF.forEach(function (f) { var i = inp(f); sig.push(i ? i.value : ''); });
    var sigS = JSON.stringify(sig);
    if (!force && sigS === lastSig) return;
    lastSig = sigS;
    counts.paints++;

    var done = 0;
    PF.forEach(function (f) {
      var input = inp(f);
      if (!input) return;
      var sum = ensureSum(f, input);
      var svv = norm(sv[f.src]);
      var iv = norm(input.value);
      var complete = svv.length > 0 && iv === svv && !edit[f.k];
      var vEl = sum.querySelector('.rk915-pfsum-v');
      if (vEl && vEl.textContent !== svv) vEl.textContent = svv;
      if (sum.getAttribute('data-state') !== (complete ? 'fold' : 'open')) {
        sum.setAttribute('data-state', complete ? 'fold' : 'open');
        sum.setAttribute('aria-label', f.lb + (complete ? ' 완료 — 눌러서 수정' : ' 입력'));
        if (complete) counts.collapses++;
      }
      if (sum.style.display !== (complete ? '' : 'none')) sum.style.display = complete ? '' : 'none';
      if (input.style.display !== (complete ? 'none' : '')) input.style.display = complete ? 'none' : '';
      if (f.k === 'phone') {
        var host = input.parentNode;
        var ic = host ? host.querySelector('.rkhub-phone-ic') : null;
        var lb = host ? host.querySelector('.rkhub-phone-lb') : null;
        if (ic && ic.style.display !== (complete ? 'none' : '')) ic.style.display = complete ? 'none' : '';
        if (lb && lb.style.display !== (complete ? 'none' : '')) lb.style.display = complete ? 'none' : '';
      }
      if (svv.length > 0) done++;
    });

    /* 아바타 바로 밑 상태 표시 */
    var top = scr.querySelector('.rk101-pf-top');
    if (top) {
      var st = id('rk915AvState');
      if (!st) {
        st = document.createElement('span');
        st.id = 'rk915AvState';
        st.setAttribute('role', 'status');
        top.appendChild(st);
      }
      var cls = 'is-on' + (done >= 3 ? '' : (done > 0 ? ' is-part' : ' is-none'));
      var txt = done >= 3 ? '완료' : (done > 0 ? done + '/3 작성' : '미작성');
      if (st.className !== cls) st.className = cls;
      if (st.textContent !== txt) st.textContent = txt;
      st.setAttribute('aria-label', '내 정보 작성 상태: ' + txt);
    }
  }

  function bind() {
    var btn = id('rk101PfSave');
    if (btn && !btn.__rk915b) {
      btn.__rk915b = 1;
      btn.addEventListener('click', function () {
        counts.saves++;
        edit = { nick: false, status: false, phone: false };
        setTimeout(function () { try { paint(true); } catch (e0) {} }, 30);
        setTimeout(function () { try { paint(true); } catch (e1) {} }, 260);
      });
    }
  }

  try { setInterval(function () { try { bind(); paint(false); } catch (e0) {} }, 300); } catch (e1) {}
  try { document.addEventListener('visibilitychange', function () { try { paint(true); } catch (e0) {} }); } catch (e2) {}

  window.__rk915 = {
    version: '915',
    profilePaint: function () { try { paint(true); } catch (e0) {} return state(); },
    state: function () { try { paint(false); } catch (e0) {} return state(); }
  };
  function state() {
    var out = { edit: { nick: edit.nick, status: edit.status, phone: edit.phone }, counts: counts, rows: {} };
    PF.forEach(function (f) {
      var sum = id('rk915Sum_' + f.k), input = inp(f);
      out.rows[f.k] = {
        sum: !!sum,
        sumShown: !!(sum && sum.style.display !== 'none'),
        inputShown: !!(input && input.style.display !== 'none'),
        val: sum && sum.querySelector('.rk915-pfsum-v') ? sum.querySelector('.rk915-pfsum-v').textContent : ''
      };
    });
    var st = id('rk915AvState');
    out.avState = st ? { cls: st.className, text: st.textContent } : null;
    return out;
  }
})();
