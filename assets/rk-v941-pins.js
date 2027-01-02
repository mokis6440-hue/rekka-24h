/*! rk-v941-pins.js — #260649 지도 «P»·옛 이모지 핀 → 최신형 컬러 SVG 지도 핀
   · 지도(알짜 포털 rk874 · 바로출동 rk907 · 관제 지도 rk918 · 온링크 onelink)의 핀에서
     옛 OS 이모지(🅿️ 🔧 🛠️ 🍚 🎥 🛞 ⛽ ☕ 🚗 🚛 📹)를 전부 걷어내고
     «물방울 지도 핀(그라데이션) + 흰 원 + 컬러 픽토그램» SVG 로 교체한다.
   · 사용: RK941Pin.svg('parking') → '<svg class="rk941-mpin" viewBox="0 0 28 34">…</svg>'
   검증: window.RK941Pin.kinds() */
(function () {
  'use strict';
  if (window.RK941Pin && window.RK941Pin.ver === '941') return;
  var V = '941';

  var DEF = {
    /* key: [grad1, grad2, inner svg (24x24 viewbox 기준 좌표계 아님 → 28x34 핀 안 24×24 원 중심 14,12.6) ] */
    repair:  ['#60a5fa', '#2563eb', '<path d="M18.6 8.1a3.5 3.5 0 0 0-4.6 4.4l-4.1 4.1a1.3 1.3 0 1 0 1.8 1.8l4.1-4.1a3.5 3.5 0 0 0 4.4-4.6l-1.9 1.9-1.7-.4-.4-1.7z" fill="#1d4ed8"/>'],
    ppanggu: ['#fbbf24', '#d97706', '<circle cx="14" cy="12.6" r="5.4" fill="#78350f"/><circle cx="14" cy="12.6" r="2.7" fill="#fde68a"/><circle cx="14" cy="12.6" r="1" fill="#78350f"/>'],
    tire:    ['#94a3b8', '#334155', '<circle cx="14" cy="12.6" r="5.6" fill="#0f172a"/><circle cx="14" cy="12.6" r="2.9" fill="#e2e8f0"/><circle cx="14" cy="12.6" r="1.1" fill="#475569"/>'],
    /* v942 (293번 ①) — 영문 «P» 글자 제거 → 지붕(주차장) 아래 화물 트럭 픽토그램 */
    parking: ['#38bdf8', '#1d4ed8', '<path d="M7.9 10.1 14 6.9l6.1 3.2" fill="none" stroke="#1d4ed8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.7" y="11.4" width="6.4" height="4.6" rx="0.8" fill="#1d4ed8"/><path d="M15.1 12.6h2.4l2.1 2.2v1.2h-4.5z" fill="#1d4ed8"/><circle cx="10.3" cy="16.6" r="1.3" fill="#0f172a"/><circle cx="16.7" cy="16.6" r="1.3" fill="#0f172a"/><circle cx="10.3" cy="16.6" r=".5" fill="#e0f2fe"/><circle cx="16.7" cy="16.6" r=".5" fill="#e0f2fe"/>'],
    bapjip:  ['#fb923c', '#ea580c', '<path d="M8.2 13.6h11.6c0 3.3-2.5 5.6-5.8 5.6s-5.8-2.3-5.8-5.6z" fill="#c2410c"/><path d="M9.7 13.4c0-2.4 1.9-4 4.3-4s4.3 1.6 4.3 4z" fill="#fef3c7"/>'],
    cctv:    ['#34d399', '#0f766e', '<rect x="8" y="9.4" width="10.2" height="7" rx="2" fill="#0f766e"/><path d="M18.2 11.6l2.6-1.8v6l-2.6-1.8z" fill="#0f766e"/><circle cx="12.6" cy="12.9" r="1.9" fill="#fff"/><circle cx="12.6" cy="12.9" r=".8" fill="#0f766e"/>'],
    fuel:    ['#fdba74', '#ea580c', '<rect x="9.2" y="8.2" width="6.6" height="10.6" rx="1.5" fill="#c2410c"/><rect x="10.8" y="10" width="3.4" height="2.6" rx=".6" fill="#fff"/><path d="M15.8 11.4h1.4a1.3 1.3 0 0 1 1.3 1.3v3.1a1.1 1.1 0 0 0 2.2 0v-3.6l-1.6-1.6" fill="none" stroke="#c2410c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'],
    rest:    ['#c4b5fd', '#7c3aed', '<path d="M9.2 10.6h8.8v4.9a3.3 3.3 0 0 1-3.3 3.3h-2.2a3.3 3.3 0 0 1-3.3-3.3z" fill="#5b21b6"/><path d="M18 11.8h1a1.9 1.9 0 0 1 0 3.8h-1" fill="none" stroke="#5b21b6" stroke-width="1.4"/><path d="M11.4 8.8c.6-.6.6-1.2 0-1.8M13.9 8.8c.6-.6.6-1.2 0-1.8" fill="none" stroke="#8b5cf6" stroke-width="1.2" stroke-linecap="round"/>'],
    car:     ['#60a5fa', '#1d4ed8', '<path d="M8.4 14.4l1.5-3.3a1.4 1.4 0 0 1 1.3-.8h5.6a1.4 1.4 0 0 1 1.3.8l1.5 3.3v3.4a.8.8 0 0 1-.8.8h-.9a.8.8 0 0 1-.8-.8v-.7h-7v.7a.8.8 0 0 1-.8.8h-.9a.8.8 0 0 1-.8-.8z" fill="#1d4ed8"/><path d="M10.5 12.6h7l-.9-1.9a.6.6 0 0 0-.6-.4h-4a.6.6 0 0 0-.6.4z" fill="#dbeafe"/><circle cx="10.9" cy="15.1" r="1" fill="#fde68a"/><circle cx="17.1" cy="15.1" r="1" fill="#fde68a"/>'],
    truck:   ['#34d399', '#047857', '<path d="M8 10.4h6.4v6.6H8z" fill="#065f46"/><path d="M14.4 12.2h2.4l2 2.2v2.6h-4.4z" fill="#047857"/><circle cx="10.4" cy="17.4" r="1.4" fill="#0f172a"/><circle cx="16.6" cy="17.4" r="1.4" fill="#0f172a"/>'],
    tow:     ['#fb7185', '#be123c', '<path d="M8.4 15.8h7.6l2.8-4.6h-3.6l-.9 1.6h-2" fill="none" stroke="#9f1239" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 11.2h4.4" stroke="#9f1239" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="17.6" r="1.5" fill="#0f172a"/><circle cx="17" cy="17.6" r="1.5" fill="#0f172a"/>']
  };
  var ALIAS = { cctv: 'cctv', camera: 'cctv', video: 'cctv', parking: 'parking', p: 'parking', repair: 'repair', fix: 'repair', wrench: 'repair', ppanggu: 'ppanggu', tire: 'tire', fuel: 'fuel', rest: 'rest', coffee: 'rest', bapjip: 'bapjip', food: 'bapjip', car: 'car', cust: 'car', truck: 'truck', drv: 'truck', tow: 'tow', driver: 'truck' };

  function svg(kind, cls) {
    var k = ALIAS[String(kind || '').toLowerCase()] || 'parking';
    var d = DEF[k] || DEF.parking;
    var gid = 'rk941pg-' + k;
    return '<svg class="rk941-mpin' + (cls ? ' ' + cls : '') + '" viewBox="0 0 28 34" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + d[0] + '"/><stop offset="1" stop-color="' + d[1] + '"/></linearGradient></defs>'
      + '<path d="M14 1.4c-6.8 0-12.3 5-12.3 11.4 0 8.4 11 19.7 12 20.8.1.1.2.2.3.2s.2-.1.3-.2c1-1.1 12-12.4 12-20.8 0-6.4-5.5-11.4-12.3-11.4z" fill="url(#' + gid + ')" stroke="#ffffff" stroke-width="1.7"/>'
      + '<circle cx="14" cy="12.7" r="8" fill="#ffffff"/>'
      + d[2]
      + '</svg>';
  }
  /* 옛 이모지가 들어오면 같은 뜻의 컬러 핀으로 바꿔 준다(전수 교체 안전망) */
  var EMO_TO_KIND = { '🅿️': 'parking', '🅿': 'parking', '🔧': 'repair', '🛠️': 'ppanggu', '🛠': 'ppanggu', '🛞': 'tire', '⛽': 'fuel', '☕': 'rest', '🍚': 'bapjip', '🎥': 'cctv', '📹': 'cctv', '🚗': 'car', '🚛': 'truck', '🚚': 'truck', '🚨': 'tow', '🆘': 'tow' };
  function isEmoji(s) { return !!EMO_TO_KIND[String(s || '').trim()]; }
  function svgFor(s) { var e = String(s || '').trim(); return svg(EMO_TO_KIND[e] || e); }

  window.RK941Pin = { ver: V, svg: svg, svgFor: svgFor, isEmoji: isEmoji, kinds: function () { return Object.keys(DEF); } };
})();
