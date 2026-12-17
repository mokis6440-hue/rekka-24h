/* ══════════════════════════════════════════════════════════════════════════
   v650 — 작은 레키 「입체 관절 + 상황 분석 모션」 엔진 (rk-live)

   사장님 지시(2026-12-16): "레키도 입체로 나와서 상황별 모션 분석해서 움직이게해 사람처럼"
                              "작은레키" · "적용해서 먼저 줘"

   ── 무엇이 바뀌나 ─────────────────────────────────────────────────────────
   ① 팔  : 정지 그림에 파란 막대(SVG 곡선)를 덧대던 방식 → **어깨·팔꿈치·손목 3마디 관절**.
           위팔이 어깨를 축으로 돌고, 그 끝 팔꿈치를 축으로 아래팔이, 그 끝 손목을 축으로
           바퀴 손이 돈다(계층 회전 + 2뼈 IK). 각 마디에 원통 광택·관절 구·그림자를 넣어
           납작한 선이 아니라 **둥근 팔**로 보이게 한다.
   ② 몸  : perspective(원근) 안에서 좌우(yaw)·앞뒤(pitch)·기울기(lean)로 살아 움직인다.
           터치·마우스를 따라 고개(차체)가 돌아가고, 그림자도 기울기 반대로 흐른다.
           팔은 몸보다 앞(translateZ +)에 떠서 기울 때 시차가 생긴다(진짜 깊이).
   ③ 상황: 대답·질문 글, 화면 상태(듣기/말하기/생각), 날씨(비·눈·추위·더위), 터치,
           가만히 있는 시간을 실시간으로 보고 스스로 모션을 고른다.
   ④ 대문 환영 바와 음성 대화창이 같은 부품·같은 좌표(그림 원본 512×380)를 쓴다.
   · 추가 API 비용 0원 · 이미지 1장(손 잘라낸 몸) + CSS/JS 만으로 동작.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ART_W = 512, ART_H = 380;
  var BODY = 'assets/rekki-3d-body.png?v=652';     /* 손(앞바퀴)을 떼어 낸 몸 — 팔은 우리가 그린다 */
  var HAND = 'assets/rekki-hand.png?v=652';        /* 떼어 낸 앞바퀴 손(그림과 같은 재질) */

  /* ── 관절 치수(그림 원본 512×380 좌표) ──────────────────────────────────
     왼팔 = 화면 앞쪽(가까운) 팔 — 인사·눈닦기·설명을 도맡는다.
     오른팔 = 차체 뒤쪽(먼) 팔 — 차체에 가려 있다가 다급할 때만 크게 든다. */
  /* v740 — 어깨를 그림의 진짜 몸통에 박는다(사장님: "손 따로 발 따로 떨어져 있음").
     왼팔 어깨 = 앞 왼쪽 펜더 옆면(x112,y203) — 차체 실루엣에 반쯤 걸쳐 관절 구가 몸에 박힌다.
     오른팔 어깨 = 짐받이 오른쪽 옆면(x470,y250) — 예전엔 x501(그림 밖 허공)이라 팔이 떠 있었다. */
  var JOINT = {
    l: { x: 112, y: 203, l1: 62, l2: 54, w1: 30, w2: 25, hd: 74, dir: 1, z: 11 },
    r: { x: 470, y: 250, l1: 58, l2: 52, w1: 22, w2: 19, hd: 66, dir: -1, z: -9 }
  };

  /* 손이 팔 길이 밖으로 나가면 관절이 끊겨 손만 둥둥 뜬다(사장님 캡처의 원인).
     목표를 팔이 닿는 원 안으로 당겨 언제나 손목=손 중심이 되게 한다. */
  function reach(side, p) {
    var j = JOINT[side], max = j.l1 + j.l2 - 2.5;
    var dx = p[0] - j.x, dy = p[1] - j.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > max && d > 0.001) { p[0] = j.x + dx / d * max; p[1] = j.y + dy / d * max; }
    return p;
  }

  /* ── 비 올 때 차체에 맺히는 물방울 자리(그림 원본 512×380 기준 %) ─────────
     보닛·앞펜더·운전석 옆·범퍼·앞바퀴 — 곡면을 따라 흐르는 자리만 고른다. */
  var DROP_AT = [
    [27, 52, 9], [34, 56, 7], [41, 50, 10], [48, 55, 7], [55, 49, 9], [62, 55, 7], [69, 59, 6],
    [16, 61, 8], [22, 67, 7], [17, 72, 6],
    [64, 43, 6], [71, 49, 7], [76, 42, 6],
    [25, 57, 6], [52, 60, 6], [28, 76, 7], [35, 80, 6], [44, 58, 5]
  ];

  /* ── 쉬는 자세(그림 원래 자리) ───────────────────────────────────────── */
  var REST = { handL: [58, 116], hwL: 0, handR: [452, 292], hwR: 0, lean: 0, yaw: 0, pitch: 0, lift: 0 };

  var armCss = '';
  function buildArmHTML() {
    return '<div class="rkl-cuff"></div>'
      + '<div class="rkl-j0"><i class="rkl-ua"></i><i class="rkl-elb"></i>'
      +   '<div class="rkl-j1"><i class="rkl-fa"></i>'
      +     '<div class="rkl-j2"><i class="rkl-wrist"></i>'
      +       '<div class="rkl-hand"><img src="' + HAND + '" alt="" decoding="async" draggable="false"></div>'
      +     '</div>'
      +   '</div>'
      + '</div>';
  }

  /* ── 한 곳(대문 or 대화창)에 레키 무대를 세운다 ───────────────────────── */
  function Stage(host, opt) {
    this.host = host;
    this.opt = opt || {};
    this.u = 1;
    this.arms = {};
    this.tilt = null;
    this.lamp = null;
    this.lit = null;
    this.ok = false;
  }

  Stage.prototype.mount = function () {
    var host = this.host;
    if (!host) return false;
    if (this.ok && document.body.contains(this.tilt || host)) { this.resize(); return true; }

    /* 몸 그림 */
    if (this.opt.img) {
      var im = host.querySelector(':scope > img.rkl-img');
      if (!im) {
        im = document.createElement('img');
        im.className = 'rkl-img';
        im.src = BODY;
        im.alt = '';
        im.decoding = 'async';
        host.appendChild(im);
      }
    }

    /* 기울어지는 묶음 — 대화창은 눈·입이 이미 #vs-face 안에 있으므로 #vs-face 자체가 기운다 */
    this.tilt = this.opt.tiltEl || host;
    if (this.opt.wrap) {
      var w = host.querySelector(':scope > .rkl-gt');
      if (!w) {
        w = document.createElement('div');
        w.className = 'rkl-gt';
        /* 몸 그림을 묶음 안으로 옮긴다 */
        var im2 = host.querySelector(':scope > img.rkl-img');
        if (im2) w.appendChild(im2);
        host.appendChild(w);
      }
      this.tilt = w;
    }

    var arms = this.tilt.querySelector(':scope > .rkl-arms');
    if (!arms) {
      arms = document.createElement('div');
      arms.className = 'rkl-arms';
      arms.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(arms);
    }
    this.armsBox = arms;

    /* 두 팔 */
    ;['l', 'r'].forEach(function (side) {
      var j = JOINT[side];
      var root = arms.querySelector(':scope > .rkl-arm.' + side);
      if (!root) {
        root = document.createElement('div');
        root.className = 'rkl-arm ' + side;
        root.innerHTML = buildArmHTML();
        arms.appendChild(root);
      }
      root.style.left = (j.x / ART_W * 100) + '%';
      root.style.top = (j.y / ART_H * 100) + '%';
      root.style.setProperty('--l1', j.l1);
      root.style.setProperty('--l2', j.l2);
      root.style.setProperty('--w1', j.w1);
      root.style.setProperty('--w2', j.w2);
      root.style.setProperty('--hd', j.hd);
      root.style.transform = 'translateZ(' + j.z + 'px)';
      this.arms[side] = {
        root: root,
        j0: root.querySelector('.rkl-j0'),
        j1: root.querySelector('.rkl-j1'),
        j2: root.querySelector('.rkl-j2'),
        hand: root.querySelector('.rkl-hand'),
        a1: null, a2: null, a3: null, hw: null
      };
    }, this);

    /* 경광등·전조등 */
    if (!this.lamp) {
      this.lamp = document.createElement('span');
      this.lamp.className = 'rkl-lamp';
      this.lamp.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(this.lamp);
    }
    if (!this.lit) {
      this.lit = document.createElement('span');
      this.lit.className = 'rkl-lit';
      this.lit.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(this.lit);
    }
    /* v740 — 고개를 돌리면 돌아간 쪽이 그늘진다(납작한 그림에 입체 면을 만들어 준다) */
    if (!this.shade) {
      this.shade = this.tilt.querySelector(':scope > .rkl-shade');
      if (!this.shade) {
        this.shade = document.createElement('span');
        this.shade.className = 'rkl-shade';
        this.shade.setAttribute('aria-hidden', 'true');
        this.tilt.appendChild(this.shade);
      }
    }

    /* 비 물방울 레이어 */
    if (!this.drops) {
      var dl = this.tilt.querySelector(':scope > .rkl-drops');
      if (!dl) {
        dl = document.createElement('div');
        dl.className = 'rkl-drops';
        dl.setAttribute('aria-hidden', 'true');
        DROP_AT.forEach(function (d, i) {
          var e = document.createElement('i');
          e.className = 'rkd';
          e.style.setProperty('--x', d[0] + '%');
          e.style.setProperty('--y', d[1] + '%');
          e.style.setProperty('--s', d[2]);
          e.style.setProperty('--d', (i * 0.34).toFixed(2) + 's');
          e.style.setProperty('--t', (5.4 + (i % 6) * 0.85).toFixed(2) + 's');
          dl.appendChild(e);
        });
        this.tilt.appendChild(dl);
      }
      this.drops = dl;
    }

    this.ok = true;
    this.resize();
    if (E.stages.indexOf(this) < 0) E.stages.push(this);
    return true;
  };

  Stage.prototype.resize = function () {
    var w = (this.tilt && this.tilt.clientWidth) || (this.host && this.host.clientWidth) || 0;
    if (!w) return false;
    this.u = w / ART_W;
    /* 아주 작은 대문(56~64px)에서는 팔이 머리카락처럼 가늘어진다 — 그 크기에서도 보이게 살을 붙인다 */
    this.tw = w < 140 ? 1.7 : (w < 200 ? 1.25 : 1);
    /* 손(바퀴)도 함께 키운다 — 대문 크기에서 바퀴가 작아 팔 끝이 막힌 관처럼 보이던 것 */
    this.hs = w < 140 ? 1.5 : (w < 200 ? 1.22 : (w < 280 ? 1.08 : 1));
    for (var s in this.arms) if (this.arms.hasOwnProperty(s)) {
      this.arms[s].root.style.setProperty('--u', this.u.toFixed(4) + 'px');
      this.arms[s].root.style.setProperty('--tw', this.tw);
      this.arms[s].root.style.setProperty('--hs', this.hs);
    }
    /* 아주 작은 무대에서는 먼팔을 접어 잡음이 안 보이게 */
    if (this.arms.r) this.arms.r.root.setAttribute('data-off', w < 96 ? '1' : '0');
    /* 물방울 크기 — 무대가 작으면 함께 작아진다 */
    if (this.drops) {
      var kids = this.drops.children;
      for (var q = 0; q < kids.length && q < DROP_AT.length; q++) {
        kids[q].style.setProperty('--s', (DROP_AT[q][2] * this.u * 1.7).toFixed(2));
      }
    }
    /* 원근 거리도 무대 크기에 맞춘다(작게 그려질수록 가까이서 본 느낌) */
    var pe = this.tilt.parentElement;
    if (pe) {
      var pv = Math.max(300, Math.round(w * 2.2)) + 'px';
      if (pe.style.perspective !== pv) pe.style.perspective = pv;
    }
    return true;
  };

  /* ── 2뼈 IK — 어깨·팔꿈치 좌표로 두 마디 각도를 푼다 ──────────────────── */
  function ik(sx, sy, tx, ty, l1, l2, dir) {
    var dx = tx - sx, dy = ty - sy;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = l1 + l2 - 0.6, min = Math.abs(l1 - l2) + 0.6;
    var dc = Math.max(min, Math.min(max, d));
    var base = Math.atan2(dy, dx);
    var ca = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
    ca = Math.max(-1, Math.min(1, ca));
    var A = Math.acos(ca);
    var a1 = base - dir * A;
    var ex = sx + l1 * Math.cos(a1), ey = sy + l1 * Math.sin(a1);
    var a2 = Math.atan2(ty - ey, tx - ex) - a1;
    return { a1: a1 * 180 / Math.PI, a2: a2 * 180 / Math.PI, reach: d > max, ex: ex, ey: ey };
  }

  /* ── 상황별 동작 사전 ─────────────────────────────────────────────────────
     t = 동작이 시작된 뒤 흐른 초, p = 0~1 진행률. 돌려주는 값만 자세에 덮어쓴다. */
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  /* 0 → 1 → 유지 → 0 (올라갔다 내려오는 한 번의 몸짓) */
  function bump(p, up, hold, down) {
    if (p < up) return ease(p / up);
    if (p < 1 - down) return 1;
    return 1 - ease((p - (1 - down)) / down);
  }
  function path(pt, keys) {  /* keys = [[x1,y1],[x2,y2],...] 균등 이동 */
    var n = keys.length - 1, f = Math.min(.9999, Math.max(0, pt)) * n, i = Math.floor(f), k = ease(f - i);
    return [lerp(keys[i][0], keys[i + 1][0], k), lerp(keys[i][1], keys[i + 1][1], k)];
  }

  var GEST = {
    /* 기본 — 숨쉬기·둘러보기는 엔진이 계속 얹는다 */
    rest: function () { return {}; },

    /* 인사 — 손 흔들기(팔꿈치가 자연스럽게 접혔다 펴진다) */
    wave: function (t) {
      var w = Math.sin(t * 8.6);
      return { handL: [44 + w * 3.5, 92 + Math.abs(w) * 4], hwL: -14 + w * 24, lean: -2.2, yaw: -4 };
    },

    /* 사고·긴급 — 양팔 번쩍 + 경광등 붉게 + 몸 떨림 */
    alert: function (t) {
      var s = Math.sin(t * 15), q = Math.sin(t * 21);
      return {
        handL: [40 + s * 6, 78 + q * 6], hwL: -34 + s * 12,
        handR: [512 + s * 4, 184 - q * 6], hwR: 26 - s * 12,
        lean: s * 2.6, pitch: -3.2 + q * 1.2, yaw: s * 4.5, pop: 1.045,
        lamp: 1, lampRed: 1, lit: .5
      };
    },

    /* 요금·견적·설명 — 고개 끄덕 + 손짓으로 조목조목 */
    explain: function (t) {
      var cyc = (t % 3.8) / 3.8;
      var h = path(cyc, [[92, 172], [62, 126], [86, 188], [74, 152], [92, 172]]);
      return {
        handL: h, hwL: -18 + Math.sin(t * 3.1) * 26,
        pitch: Math.sin(t * 5.2) * 2.4, lean: -1.4, yaw: -2.5
      };
    },

    /* 비 — 팔을 들어 눈을 동그랗게 닦는다(어깨→팔꿈치→손목이 다 꺾인다) */
    wipe: function (t) {
      var a = t * Math.PI * 2 * 1.15;
      var cx = 208, cy = 128, r = 15;
      var h = [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82];
      return { handL: h, hwL: Math.cos(a) * 40, lean: 1.4, yaw: lerp(-3, 4, .5 + .5 * Math.sin(a)), pitch: 1.2 };
    },

    /* 눈 — 목도리를 손으로 여민다(두 번 당겨 올리기) */
    scarf: function (t) {
      var k = Math.max(0, Math.sin(t * 4.4));
      return { handL: [148 - k * 6, 204 - k * 12], hwL: -22 + k * 18, lean: 2.6, pitch: 2.2 };
    },

    /* 추위 — 입김: 손을 입 앞에 모으고 몸을 웅크린다 */
    breath: function (t) {
      var k = .5 + .5 * Math.sin(t * 2.2);
      return { handL: [210 - k * 6, 226 - k * 4], hwL: 24, lean: 3.2 + k, pitch: 2.6, lift: 1.2 };
    },

    /* v690 — 회의 모드 «쉿~»: 손을 입 앞에 대고 조용히 하라는 제스처 */
    shh: function (t) {
      var k = .5 + .5 * Math.sin(t * 3.4);
      return { handL: [198 + k * 4, 232 - k * 5], hwL: 18 + k * 10, lean: 2.2, pitch: 1.2, yaw: -2.4, lift: 0.6 };
    },

    /* 폭염·한여름 — 오픈카 변신(지붕 열림·선글라스·해변 바람)에 맞춰 달리듯 씩씩하게 달린다
       (v677 — 부채질 모션은 차에 어울리지 않는다는 사장님 지시 #103447 로 삭제) */
    heat_open: function (t) {
      var s = Math.sin(t * 11.0), q = Math.sin(t * 22.0);
      return {
        lean: -4 + s * 1.4, pitch: 2.4 + q * 1.4, lift: -Math.abs(s) * 3.4,
        yaw: Math.sin(t * 2.6) * 6, handL: [70 + s * 7, 146 - Math.abs(s) * 5], hwL: s * 22, lamp: .26, lit: .2
      };
    },

    /* 달리기 — 앞으로 살짝 기울고 바퀴처럼 빠르게 바운스(해변·출동 달리기) */
    run: function (t) {
      var s = Math.sin(t * 13.0), q = Math.sin(t * 26.0);
      return {
        lean: -5.5 + s * 2.2, pitch: 3.6 + q * 1.8, lift: -Math.abs(s) * 4.4,
        handL: [74 + s * 12, 150 - Math.abs(s) * 9], hwL: s * 28, yaw: Math.sin(t * 3.1) * 5, lamp: .24, lit: .16
      };
    },

    /* 완료·좋아요 — 바퀴 손을 번쩍 들어 엄지(휠) 척 */
    thumbs: function (t) {
      var b = Math.max(0, Math.sin(t * 5.4));
      return { handL: [120 - b * 8, 152 - b * 10], hwL: -40 + b * 8, lean: -3, yaw: -3, lift: -b * 2 };
    },

    /* 생각 중 — 턱(앞범퍼)에 손을 대고 천천히 끄덕 */
    think: function (t) {
      return { handL: [170 + Math.sin(t * 1.6) * 4, 216 + Math.sin(t * 1.6) * 3], hwL: 10, lean: 3.4, pitch: 1.4 + Math.sin(t * 2.1) * 1.4 };
    },

    /* 듣는 중 — 손을 살짝 들고 고개를 기울여 듣는다 */
    listen: function (t) {
      return { handL: [96 + Math.sin(t * 1.1) * 3, 150 + Math.sin(t * 1.7) * 2], hwL: -12, lean: 3, yaw: 5 + Math.sin(t * .9) * 3 };
    },

    /* 강아지처럼 부르르 — 몸통·고개를 좌우로 빠르게 떨며 물방울을 튕겨 낸다 */
    shake: function (t, p) {
      var env = Math.max(0, 1 - p * 1.08);          /* 점점 잦아든다(강아지 털기와 같게) */
      var s = Math.sin(t * Math.PI * 2 * 9.2);
      var q = Math.sin(t * Math.PI * 2 * 18.4);
      return {
        lean: s * 8.5 * env,
        yaw: -s * 5.5 * env,
        pitch: q * 1.8 * env,
        lift: -Math.abs(s) * 2.8 * env,
        handL: [66 + s * 11, 150 - Math.abs(s) * 7], hwL: s * 26,
        lamp: .14, pop: 1.02
      };
    },

    /* 혼자놀기 — 두리번두리번 + 작은 콧노래 손짓 */
    play: function (t) {
      var y = Math.sin(t * 1.3);
      return { handL: [78 + y * 10, 146 + Math.cos(t * 1.7) * 8], hwL: Math.sin(t * 2.4) * 20, yaw: y * 9, lean: -1.6, pitch: Math.cos(t * 1.1) * 1.6 };
    },

    /* 물구나무 — 차체를 통째로 뒤집어 두 손으로 선다(아이들이 좋아하는 장난) */
    handstand: function (t, p) {
      var k = bump(p, .2, .46, .26);
      return { spin: 180 * k, lift: -46 * k, handL: [108, 178], hwL: -26, yaw: 0 };
    },

    /* 물구나무(한 바퀴) — 3D 회전이라 기울기·그림자가 함께 돈다 */
    flip: function (t, p) {
      return { spin: ease(Math.min(1, p * 1.25)) * 360, lift: -8 * Math.sin(Math.PI * Math.min(1, p * 1.25)), handL: [104, 176], hwL: -30 };
    },

    /* ══ v691 — 새 몸짓: 경례 · 일어서 · 앉아 · 덤블링 · 옆으로 굴러 · 토끼 점프 · 손 · 발 · 크레인 들기 · 눈감기 · 찡그림 · 뒤돌아(브레이크) ══ */
    /* 거수경례 — 타이어 팔을 이마 옆으로 딱 붙여 경례 */
    salute: function (t) {
      var k = .5 + .5 * Math.sin(t * 2.6);
      return { handL: [194 + k * 3, 96 - k * 4], hwL: -82 + k * 6, lean: -1.2, pitch: .8, yaw: -1.5, pop: 1.01 };
    },
    /* 일어서 — 차체가 쭉 솟아오르며 바퀴를 펴고 선다 */
    stand: function (t, p) {
      var k = p < .2 ? p / .2 : (p > .86 ? Math.max(0, (1 - p) / .14) : 1);
      var s = Math.sin(t * 5.4) * .5;
      return { lift: -11 * k, pitch: 1.6 * k, pop: 1 + .03 * k + s * .004, lean: -1.6 * k, handL: [70, 140], hwL: -10 * k };
    },
    /* 앉아 — 차체가 바닥 쪽으로 쏙 낮아지며 편히 쉰다 */
    sit: function (t, p) {
      var k = p < .22 ? p / .22 : (p > .85 ? Math.max(0, (1 - p) / .15) : 1);
      var s = Math.sin(t * 1.8) * .5;
      return { lift: 13 * k + s, pitch: 2.4 * k, pop: 1 - .035 * k, lean: 1.8 * k, handL: [64, 136], hwL: 8 * k };
    },
    /* 덤블링(공중제비) — 통! 뛰어올라 공중에서 한 바퀴 휙 돌아 착지 */
    somersault: function (t, p) {
      var k = Math.sin(Math.PI * Math.min(1, p * 1.02));
      var sp = ease(Math.min(1, p * 1.1));
      return { spin: sp * 360, lift: -30 * k, pitch: 3 * k, handL: [96, 160], hwL: -18, yaw: 0, pop: 1 + .03 * k };
    },
    /* 옆으로 굴러 — 바닥에서 옆으로 데굴데굴 굴러 나갔다 돌아온다 */
    sideroll: function (t, p) {
      var k = Math.sin(Math.PI * p);
      return { slide: Math.sin(Math.PI * p) * 92, spin: 720 * p, lift: -4 * Math.abs(Math.sin(Math.PI * p * 3)), pitch: 1.5 * k, handL: [82, 160], hwL: -14, yaw: 6 * k };
    },
    /* 토끼 점프 — 앞뒤 서스펜션을 눌렀다 통·통·통! 세 번 깡총 */
    bunny: function (t, p) {
      var hop = Math.abs(Math.sin(Math.PI * p * 3));
      var squash = Math.cos(Math.PI * p * 6);
      return { lift: -15 * hop, pitch: 1.2 * hop, pop: 1 + .05 * hop - .025 * Math.max(0, -squash), lean: -1.5 * hop, handL: [80, 142 - 12 * hop], hwL: -18 * hop };
    },
    /* 손 — 타이어 팔을 앞으로 쏙 내밀고 크레인(꼬리)을 살랑살랑 */
    hand: function (t) {
      var k = .5 + .5 * Math.sin(t * 5.2);
      return { handL: [118 + k * 6, 176 - k * 8], hwL: -10 + k * 10, lean: -2.2, yaw: -3, pitch: .8 };
    },
    /* 발 — 뒷타이어를 바깥·뒤쪽으로 쭉 내민다 */
    foot: function (t) {
      var k = .5 + .5 * Math.sin(t * 4.6);
      return { lean: -1.2, yaw: 2.5, pitch: -1.2 - k * .8, lift: -1.5 * k, handL: [58, 128], hwL: 0 };
    },
    /* 크레인 올려 — 붐대를 들썩이며 자랑 */
    craneup: function (t) {
      var s = Math.sin(t * 3.1);
      return { lean: -2 + s * .8, pitch: 1.0 + s * .5, yaw: s * 3, handL: [86, 150], hwL: s * 14, lit: .25 };
    },
    /* 눈 감기 — 눈을 감고 살랑살랑 잠 */
    sleep: function (t) {
      var s = Math.sin(t * 1.4);
      return { lean: 2.4, pitch: 2.0 + s * .6, handL: [64, 140], hwL: 4, lift: s * .5 };
    },
    /* 찡그림 — 인상 쓰고 움찔 */
    frown: function (t) {
      var s = Math.sin(t * 9);
      return { lean: 1.2, pitch: -.8, handL: [70 + s * 4, 144], hwL: s * 10 };
    },
    /* 뒤돌아(브레이크) — 고개를 뒤로 돌리고 브레이크등 */
    reverse: function (t) {
      var s = Math.sin(t * 4.2);
      return { yaw: -16 + s * 4, lean: 2.2, pitch: -1.2, handL: [70, 148], hwL: -10 + s * 8 };
    }
  };

  var PRIO = { rest: 0, play: 1, listen: 2, think: 2, explain: 3, thumbs: 3, wave: 4, scarf: 4, breath: 4, shh: 5, run: 5, heat_open: 5, wipe: 5, shake: 6, flip: 6, handstand: 6, salute: 6, stand: 6, sit: 6, somersault: 6, sideroll: 6, bunny: 6, hand: 5, foot: 5, craneup: 4, sleep: 3, frown: 3, reverse: 6, alert: 9 };
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (eRM) {}

  /* ── 상황 분석 — 글에서 뜻을 읽는다 ───────────────────────────────────── */
  /* 인사말·안내문처럼 늘 떠 있는 글은 상황으로 세지 않는다(‘사고·고장·견인’ 같은
     나열만 보고 사고로 오해하던 문제). */
  function isIntro(s) {
    return /무엇이든 편하게|말씀하시면 바로|레키가 준비|날씨·길찾기|레키와 함께/i.test(s) || s.length > 240;
  }
  var RE = {
    alert: /긴급|위험|빨리|당장|급해|급한|구난|비상|전복|추돌|충돌|화재|부상|다쳤|사고\s*(?:가|가\s*)?(?:났|나|발생|접수|신고|처리|현장|입니다|이야|임)|사고야|불났/i,
    fee: /요금|견적|비용|얼마|청구|정산|단가|할인|요율|계산|견적서|입금|결제/i,
    done: /완료|끝났|마쳤|됐어요|처리\s*완료|보냈|등록했|접수했|정상\s*처리/i,
    greetIn: /안녕|반가|하이|헬로|hello|hi\b/i,
    rain: /비\s*와|비가|빗길|소나기|장마|이슬비|우천/i,
    snow: /눈\s*와|눈이|눈길|폭설|함박눈|대설/i,
    cold: /춥|추워|한파|영하|성에|서리|寒/i,
    hot: /덥|더워|폭염|무더위|찜통|한여름|오픈카|뚜껑\s*열|지붕\s*열|해변|해수욕장|바다/i,
    roll: /땡그르|데굴|구르기|구르|한\s*바퀴\s*돌/i,
    run: /달려|달리기|질주|뛰어\s*봐|전력\s*질주/i
  };

  /* ── 엔진 상태 ───────────────────────────────────────────────────────── */
  var E = {
    stages: [],           /* 대화창·대문 */
    gest: { name: 'rest', t0: 0, dur: 0, prio: 0, once: false },
    hand: { l: REST.handL.slice(), r: REST.handR.slice() },
    hw: { l: 0, r: 0 },
    body: { yaw: 0, pitch: 0, lean: 0, lift: 0, spin: 0, pop: 1, slide: 0 },
    lamp: 0, lampRed: 0, lit: 0, lampT: 0, wet: 0, nextShake: 0, burstN: 0,
    ptr: { x: .5, y: .5, on: false, at: 0 },
    lastAct: 0, nextPlay: 0, nextWx: 0, raf: 0, lastT: 0, tick: 0,
    st: '', text: '', wx: '', temp: null, mountedVs: false, mountedGate: false
  };

  /* ── 화면 읽기 ──────────────────────────────────────────────────────── */
  function vsBox() { return document.getElementById('rk-vs'); }
  function gateBox() { return document.getElementById('rk-gate'); }
  function vsVisible() {
    var v = vsBox();
    if (!v) return false;
    if (v.hidden) return false;
    try { return !!v.offsetParent || v.getBoundingClientRect().height > 0; } catch (e) { return true; }
  }
  function gateVisible() {
    var g = gateBox();
    if (!g || g.hidden) return false;
    try { var r = g.getBoundingClientRect(); return r.height > 0; } catch (e) { return false; }
  }

  function wxNow() {
    var v = vsBox(), g = gateBox(), w = '';
    try { if (v && !v.hidden) w = v.getAttribute('data-wx') || ''; } catch (e1) {}
    if (!w) { try { w = (g && g.getAttribute('data-wx')) || ''; } catch (e2) {} }
    return w || '';
  }
  function tempNow() {
    var ids = ['gt-wx', 'vs-wx-chip-tx', 'wx-chip'], i, m;
    for (i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el || el.hidden) continue;
      m = String(el.textContent || '').match(/(-?\d{1,2})\s*℃/);
      if (m) { var n = parseInt(m[1], 10); if (isFinite(n)) return n; }
    }
    return null;
  }

  /* ── 동작 걸기 ──────────────────────────────────────────────────────── */
  function play(name, ms, force) {
    if (!GEST[name]) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var cur = E.gest;
    var prio = PRIO[name] || 1;
    if (!force) {
      if (cur.dur && (now - cur.t0) < cur.dur && prio < cur.prio) return;      /* 급한 동작이 도는 중 */
      if (cur.name === name && cur.dur && (now - cur.t0) < cur.dur * .55) return; /* 같은 동작 반복 방지 */
    }
    E.gest = { name: name, t0: now, dur: ms || 3000, prio: prio, once: false };
    if (name === 'alert') E.lastAct = now;
    return true;
  }

  /* ── 자세 계산 ──────────────────────────────────────────────────────── */
  function frame(now) {
    var t = now / 1000;
    var dt = E.lastT ? Math.min(.12, (now - E.lastT) / 1000) : .016;
    E.lastT = now;

    var vsOn = vsVisible(), gateOn = gateVisible();
    if (!vsOn && !gateOn) { E.raf = 0; E.lastT = 0; return; }

    var g = E.gest;
    if (g.dur && (now - g.t0) > g.dur) {
      if (g.name === 'flip') E.body.spin = 0;      /* 360°는 0°와 같다 — 되돌아 도는 것처럼 보이지 않게 */
      g = E.gest = { name: 'rest', t0: now, dur: 0, prio: 0 };
    }
    var gt = (now - g.t0) / 1000, gp = g.dur ? Math.min(1, (now - g.t0) / g.dur) : 0;

    /* 숨쉬기·두리번 (기본 생기) */
    var tgt = {
      handL: REST.handL.slice(), hwL: 0,
      handR: REST.handR.slice(), hwR: 0,
      yaw: Math.sin(t * .42) * 4.4 + Math.sin(t * 1.05) * 1.4,
      pitch: Math.sin(t * .63 + 1.2) * 2.0,
      lean: Math.sin(t * .86 + .4) * 1.0,
      lift: Math.sin(t * 1.32) * 1.3,
      spin: 0, pop: 1, slide: 0, lamp: .1, lampRed: 0, lit: 0
    };

    /* 동작 덮어쓰기 */
    var ov = GEST[g.name] ? (GEST[g.name](gt, gp) || {}) : {};
    for (var k in ov) if (ov.hasOwnProperty(k)) tgt[k] = ov[k];
    if (g.name === 'alert') E.lastAct = now;

    /* 말하는 중 — 고개가 살짝 흔들리고 팔이 설명하듯 오른다 */
    var speaking = (E.st === 'answer' || E.st === 'speak');
    if (speaking && (PRIO[g.name] || 0) < 3) {
      tgt.pitch += Math.sin(t * 6.4) * 1.5;
      tgt.lean += Math.sin(t * 3.1) * .8;
      tgt.handL = [lerp(tgt.handL[0], 88, .55) + Math.sin(t * 2.3) * 8, lerp(tgt.handL[1], 158, .55) + Math.cos(t * 2.9) * 7];
      tgt.hwL = Math.sin(t * 3.4) * 18;
    }

    /* 터치·마우스 따라오기 — 고개(차체)가 손끝 쪽으로 돌아간다 */
    if (E.ptr.on && now - E.ptr.at < 6000) {
      var px = (E.ptr.x - .5), py = (E.ptr.y - .5);
      tgt.yaw += px * 26;
      tgt.pitch += -py * 14;
      tgt.lean += px * 5;
      tgt.lift += -py * 2.2;
      /* 손끝을 아주 살짝 따라간다(눈이 가는 곳으로 몸이 먼저) */
      tgt.handL = [tgt.handL[0] + px * 8, tgt.handL[1] + py * 6];
    }

    /* 비 — 차체에 물방울이 맺혀 차오르면 강아지처럼 부르르 털어 낸다 */
    if (E.wx === 'rain') {
      E.wet = Math.min(1, E.wet + dt / 11);
      if (E.wet >= 1 && now > E.nextShake && (PRIO[g.name] || 0) < 6) {
        if (play('shake', 1300)) {
          burst(now);
          E.wet = 0;
          E.nextShake = now + 20000 + Math.random() * 12000;
        }
      }
    } else {
      E.wet = Math.max(0, E.wet - dt / 3.5);
    }

    /* 날씨 — 비·눈·추위·더위는 저절로 반복 */
    var wx = E.wx, tp = E.temp;
    if (now > E.nextWx && (PRIO[g.name] || 0) < 5) {
      if (wx === 'rain') { if (play('wipe', 3900)) E.nextWx = now + 9600; }
      else if (wx === 'snow') { if (play('scarf', 4200)) E.nextWx = now + 10200; }
      else if (tp !== null && tp <= 5) { if (play('breath', 3800)) E.nextWx = now + 10800; }
      else if (tp !== null && tp >= 30) { if (play('heat_open', 5200)) E.nextWx = now + 11200; }
      else E.nextWx = now + 6000;
    }
    if (wx === 'rain') { tgt.lamp = Math.max(tgt.lamp, .16); }
    if (E.wx === 'snow' || (tp !== null && tp <= 3)) tgt.lit = Math.max(tgt.lit, .35);

    /* 혼자놀기 — 한참 조용하면 스스로 논다 */
    if ((PRIO[g.name] || 0) <= 1 && now - E.lastAct > 14000 && now > E.nextPlay) {
      var pick = ['play', 'play', 'wave', 'thumbs', 'handstand', 'flip'][Math.floor(Math.random() * 6)];
      if (play(pick, pick === 'flip' ? 2200 : (pick === 'handstand' ? 3000 : 3200))) {
        E.nextPlay = now + 17000 + Math.random() * 9000;
        E.lastAct = now;
      }
    }

    /* 손목이 닿는 곳까지만 — 팔 길이를 벗어난 목표는 당겨서 손이 붙어 있게 한다 */
    reach('l', tgt.handL);
    reach('r', tgt.handR);

    /* 부드럽게 따라가기(사람처럼 튀지 않게) */
    E.useR = Math.abs(tgt.handR[0] - REST.handR[0]) > 3 || Math.abs(tgt.handR[1] - REST.handR[1]) > 3;
    var kf = Math.min(1, dt * 7.5);
    var B = E.body;
    B.yaw += (tgt.yaw - B.yaw) * kf;
    B.pitch += (tgt.pitch - B.pitch) * kf;
    B.lean += (tgt.lean - B.lean) * kf;
    B.lift += (tgt.lift - B.lift) * kf;
    B.spin += ((tgt.spin || 0) - B.spin) * Math.min(1, dt * 9);
    B.slide += ((tgt.slide || 0) - B.slide) * Math.min(1, dt * 8);
    B.pop += ((tgt.pop || 1) - B.pop) * Math.min(1, dt * 8);
    E.hand.l[0] += (tgt.handL[0] - E.hand.l[0]) * Math.min(1, dt * 12);
    E.hand.l[1] += (tgt.handL[1] - E.hand.l[1]) * Math.min(1, dt * 12);
    E.hand.r[0] += (tgt.handR[0] - E.hand.r[0]) * Math.min(1, dt * 10);
    E.hand.r[1] += (tgt.handR[1] - E.hand.r[1]) * Math.min(1, dt * 10);
    E.hw.l += (tgt.hwL - E.hw.l) * Math.min(1, dt * 13);
    E.hw.r += (tgt.hwR - E.hw.r) * Math.min(1, dt * 10);
    E.lamp += (tgt.lamp - E.lamp) * Math.min(1, dt * 6);
    E.lampRed += (tgt.lampRed - E.lampRed) * Math.min(1, dt * 6);
    E.lit += (tgt.lit - E.lit) * Math.min(1, dt * 4);

    if (E.vsStage) draw(E.vsStage, vsOn);
    if (E.gtStage) draw(E.gtStage, gateOn);
    /* 무대 크기가 바뀜었는지 가끔만 확인(매 프레임 레이아웃을 읽지 않게) */
    if ((++E.tick % 24) === 0) E.stages.forEach(function (s) { s.resize(); });
    if (RM) { E.raf = 0; return; }        /* 움직임 줄이기: 한 번 그려 두고 멈춘다 */
    E.raf = requestAnimationFrame(frame);
  }

  /* ── 부르르 털 때 사방으로 튀는 물방울 ─────────────────────────────────── */
  function burst(now) {
    var st = E.vsStage && E.vsStage.ok ? E.vsStage : (E.gtStage && E.gtStage.ok ? E.gtStage : null);
    if (!st || !st.tilt) return;
    var layer = st.tilt.querySelector(':scope > .rkl-burst');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'rkl-burst';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.cssText = 'position:absolute;inset:0;z-index:8;pointer-events:none';
      st.tilt.appendChild(layer);
    }
    var u = st.u || 1;
    for (var i = 0; i < 22; i++) {
      var a = (-160 + Math.random() * 140) * Math.PI / 180;   /* 위·옆으로 (아래는 중력이 잡는다) */
      var r = (34 + Math.random() * 52) * u;
      var e = document.createElement('i');
      e.className = 'rkb';
      e.style.setProperty('--x', (26 + Math.random() * 50) + '%');
      e.style.setProperty('--y', (36 + Math.random() * 40) + '%');
      e.style.setProperty('--s', ((6 + Math.random() * 8) * u * 1.7).toFixed(2));
      e.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
      e.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
      e.style.setProperty('--t', (0.85 + Math.random() * 0.55).toFixed(2) + 's');
      e.style.setProperty('--d', (Math.random() * 0.12).toFixed(2) + 's');
      layer.appendChild(e);
      (function (el) { setTimeout(function () { try { el.remove(); } catch (x) {} }, 1900); })(e);
    }
  }

  /* 레키를 톡 누르면(비 올 때) 부르르 털기 */
  function tapShake(ev) {
    if (E.wx !== 'rain') return;
    var t = ev && ev.target;
    if (t && t.closest && (t.closest('button') || t.closest('a'))) return;
    shakeNow();
  }

  /* ── 무대 하나를 그린다 ─────────────────────────────────────────────── */
  function draw(s, on) {
    if (!s || !s.ok || !s.tilt) return;
    if (!on) { s.drew = false; return; }
    if (!s.u) { s.resize(); if (!s.u) return; }
    var u = s.u || 1;
    var B = E.body;
    var bx = (E.ptr.on && performance.now() - E.ptr.at < 6000) ? (E.ptr.x - .5) : 0;

    /* 몸 — 원근 안에서 기울고(좌우·앞뒤·기울기) 숨쉬듯 오르내린다.
       v740(사장님 06:33 지시: "레키 돌 때 종이장 옆에서 본 느낌") — 납작 그림이므로
       좌우 회전(yaw)은 ±13°, 앞뒤(pitch)는 ±5.5° 로 묶어 옆면이 1px 로 붕괴하는 각도에
       아예 가지 않게 하고, 줄어드는 폭만큼 scaleX(1/cos) 로 되돌려 실물 두께를 유지한다. */
    var yaw = Math.max(-13, Math.min(13, B.yaw));
    var pit = Math.max(-5.5, Math.min(5.5, B.pitch));
    var sqx = Math.min(1.08, 1 / Math.max(.9, Math.cos(yaw * Math.PI / 180)));
    var tf = 'translate3d(' + ((bx * 2.4 + B.slide) * u).toFixed(2) + 'px,' + (B.lift * u).toFixed(2) + 'px,0)'
           + ' rotateX(' + pit.toFixed(2) + 'deg)'
           + ' rotateY(' + yaw.toFixed(2) + 'deg)'
           + ' rotateZ(' + (B.lean + B.spin).toFixed(2) + 'deg)'
           + (Math.abs(B.pop - 1) > .002 ? ' scale(' + B.pop.toFixed(3) + ')' : '') 
           + ' scaleX(' + sqx.toFixed(4) + ')';
    if (s.tilt.style.transform !== tf) s.tilt.style.transform = tf;
    /* 돌아간 쪽은 그늘 — 납작한 그림이 카드처럼 보이지 않게 면을 만들어 준다 */
    if (s.shade) {
      var sh = Math.min(1, Math.abs(yaw) / 13);
      var sop = (sh * .5).toFixed(3);
      if (s.shade.style.opacity !== sop) s.shade.style.opacity = sop;
      var sdir = yaw > 0 ? 'left' : 'right';
      if (s.shade.getAttribute('data-d') !== sdir) {
        s.shade.setAttribute('data-d', sdir);
        s.shade.style.background = 'linear-gradient(to ' + sdir + ', rgba(2,20,54,.55) 0%, rgba(2,20,54,0) 55%)';
      }
    }

    /* 비 물방울 — 물기가 차오른 만큼 보인다 */
    if (s.drops) {
      var shown = E.wet > 0.14;
      if (s.drops.classList.contains('on') !== shown) s.drops.classList.toggle('on', shown);
    }

    /* 경광등·전조등 */
    if (s.lamp) {
      var flash = E.lampRed > .02 ? (0.35 + 0.65 * Math.abs(Math.sin(performance.now() / 90))) : E.lamp;
      var op = (E.lampRed > .02 ? flash * E.lampRed : E.lamp).toFixed(3);
      if (s.lamp.style.opacity !== op) s.lamp.style.opacity = op;
      var red = E.lampRed > .5 ? 'rkl-lamp red' : 'rkl-lamp';
      if (s.lamp.className !== red) s.lamp.className = red;
    }
    if (s.lit) {
      var lop = E.lit.toFixed(3);
      if (s.lit.style.opacity !== lop) s.lit.style.opacity = lop;
    }

    /* 팔 — 3D 영상이 흐르는 무대에서는 영상 속 팔이 진짜 팔이라 2D 팔은 그리지 않는다 */
    if (!s.vid) ;['l', 'r'].forEach(function (side) {
      var a = s.arms[side];
      if (!a) return;
      /* 먼팔은 다급할 때만 듬(평소에는 차체에 가려 안 보인다) */
      var off = (side === 'r' && !E.useR) ? '1' : '0';
      if (a.root.getAttribute('data-off') !== off) a.root.setAttribute('data-off', off);
      var j = JOINT[side];
      var tx = E.hand[side][0], ty = E.hand[side][1];
      var r = ik(j.x, j.y, tx, ty, j.l1, j.l2, j.dir);
      var a1 = r.a1, a2 = r.a2;
      /* v740 — 손(바퀴)의 손목 토막이 언제나 아래팔 쪽을 향하게 돌린다(손이 팔에서 떨어져 보이던 것) */
      var stub = Math.atan2(r.ey - ty, r.ex - tx) * 180 / Math.PI;   /* 손목→팔꿈치 방향 */
      var a3 = stub - 90 - (a1 + a2) + E.hw[side] * 0.35;
      if (side === 'r') a3 = -a3;      /* 먼팔은 좌우를 뒤집어 그린다(scaleX -1) — 회전 방향도 뒤집는다 */
      var a1s = a1.toFixed(1), a2s = a2.toFixed(1), a3s = a3.toFixed(1);
      if (a.a1 !== a1s) { a.j0.style.transform = 'rotate(' + a1s + 'deg)'; a.a1 = a1s; }
      if (a.a2 !== a2s) { a.j1.style.transform = 'rotate(' + a2s + 'deg)'; a.a2 = a2s; }
      if (a.a3 !== a3s) { a.j2.style.transform = 'rotate(' + a3s + 'deg)'; a.a3 = a3s; }
    });
  }

  /* ── 무대 세우기 ────────────────────────────────────────────────────── */
  /* v740(사장님 지시 06:44) — "홍보 영상이 아니라 우리 대화방에 그 레키를 그대로"
     → v650 이 꺼 두었던 3D 영상 루프(assets/rekki-3d-*.webm)를 다시 살린다.
     영상이 실제로 흐르면(rk3d-on) 2D 몸그림·관절 팔은 숨기고 영상만 보여 준다.
     알파(투명)를 못 그리는 브라우저는 예전처럼 2D 그림으로 내려간다. */
  function videoLive(host) {
    try {
      if (!host) return false;
      var vs = document.getElementById('rk-vs');
      /* #rk-vs 안쪽(대화방·4채널 칸)은 알파(투명 VP9) 지원을 확인한 rk3d 판일 때만 영상으로 간다
         — 사파리처럼 알파를 못 그리는 브라우저는 흰배경 영상 대신 2D 그림(폴백)을 계속 본다. */
      if (vs && (host === vs || (vs.contains && vs.contains(host)))) {
        return !!(vs.classList.contains('rk3d'));
      }
      /* v768 — v764 3D 상태 클립(rk3dv)이 흐르고 있으면 그것도 3D 영상»으로 친다 */
      var r3 = host.querySelector('video.rk3dv.is-on, video.rk3dv.on');
      if (r3 && !r3.paused && r3.readyState >= 2) return true;
      var v = host.querySelector('video.gt-rk-v.is-on');
      return !!(v && !v.paused && v.readyState >= 2);
    } catch (e) { return false; }
  }

  function mountVs() {
    var vs = vsBox();
    if (!vs) return false;
    var face = document.getElementById('vs-face');
    if (!face) return false;

    var live = videoLive(vs) || videoLive(face);

    if (!live) {
      /* 영상이 없을 때만 2D 몸그림·관절 팔로 그린다 */
      var img = document.getElementById('vs-hero-img');
      if (img && img.getAttribute('src') !== BODY) img.setAttribute('src', BODY);
      try { if (window.RK_VS_HERO_IMG) { for (var k in window.RK_VS_HERO_IMG) window.RK_VS_HERO_IMG[k] = BODY; } } catch (e1) {}
      if (img) img.style.visibility = '';
    }

    if (!E.vsStage) E.vsStage = new Stage(face, { tiltEl: face });
    E.vsStage.host = face;
    E.vsStage.tilt = face;
    var ok = E.vsStage.mount();
    E.vsStage.vid = live;
    if (E.vsStage.armsBox) E.vsStage.armsBox.style.display = live ? 'none' : '';
    return ok;
  }

  function mountGate() {
    var g = gateBox();
    if (!g) return false;
    var box = g.querySelector('.gt-rk-box');
    if (!box) return false;

    /* 대문 영상은 조용히(무음) 스스로 돌게 — 멈춰 있으면 첫 프레임만 걸린다 */
    var gv = box.querySelectorAll('video.gt-rk-v');
    for (var gi = 0; gi < gv.length; gi++) {
      var gvv = gv[gi];
      if (gvv.classList.contains('is-on') && gvv.paused) { try { var gp = gvv.play(); if (gp && gp['catch']) gp['catch'](function () {}); } catch (eGP) {} }
    }
    var live = videoLive(box);
    try { box.classList.toggle('rk3d-on', live); } catch (eG) {}

    if (!E.gtStage) E.gtStage = new Stage(box, { img: !live, wrap: true });
    E.gtStage.host = box;
    E.gtStage.opt.img = !live;
    var ok = E.gtStage.mount();
    E.gtStage.vid = live;
    if (E.gtStage.armsBox) E.gtStage.armsBox.style.display = live ? 'none' : '';
    var im = box.querySelector(':scope > .rkl-gt > img.rkl-img, :scope > img.rkl-img');
    if (im) im.style.display = live ? 'none' : '';
    return ok;
  }

  function mountAll() {
    try { mountVs(); } catch (e1) {}
    try { mountGate(); } catch (e2) {}
    syncAttrs();
  }

  /* ── 화면 상태 읽기 ─────────────────────────────────────────────────── */
  function syncAttrs() {
    var v = vsBox();
    var st = v ? (v.getAttribute('data-st') || '') : '';
    E.st = st;
    E.wx = wxNow();
    E.temp = tempNow();

    /* 상태 → 자세 */
    var now = performance.now ? performance.now() : Date.now();
    if (st === 'listen' || st === 'hear') play('listen', 600000, false);
    else if (st === 'think') play('think', 600000, false);
    else if (st !== 'answer' && st !== 'speak') {
      if (E.gest.name === 'listen' || E.gest.name === 'think') E.gest = { name: 'rest', t0: now, dur: 0, prio: 0 };
    }
    if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
  }

  /* ── 글에서 상황을 읽어 모션을 고른다 ───────────────────────────────── */
  function note(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || isIntro(s)) return null;
    E.text = s;
    var now = performance.now ? performance.now() : Date.now();
    E.lastAct = now;
    var pick = null;
    if (RE.alert.test(s)) pick = ['alert', 6200];
    else if (RE.done.test(s)) pick = ['thumbs', 2800];
    else if (RE.fee.test(s)) pick = ['explain', 5200];
    else if (RE.greetIn.test(s)) pick = ['wave', 2600];
    else if (RE.rain.test(s)) { E.wx = 'rain'; pick = ['wipe', 3900]; }
    else if (RE.snow.test(s)) { E.wx = 'snow'; pick = ['scarf', 4200]; }
    else if (RE.cold.test(s)) pick = ['breath', 3800];
    else if (RE.hot.test(s)) pick = ['heat_open', 5200];
    else if (RE.roll.test(s)) pick = ['flip', 2400];
    else if (RE.run.test(s)) pick = ['run', 4200];
    if (pick) play(pick[0], pick[1], false);
    return pick ? pick[0] : null;
  }

  /* ── 터치·마우스 ────────────────────────────────────────────────────── */
  function pointer(ev) {
    var x = ev.clientX, y = ev.clientY;
    if (x == null) return;
    var el = (vsVisible() ? document.getElementById('vs-hero') : null) || (gateVisible() ? document.querySelector('#rk-gate .gt-rk') : null);
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    E.ptr.x = Math.max(0, Math.min(1, (x - r.left) / r.width));
    E.ptr.y = Math.max(0, Math.min(1, (y - r.top) / r.height));
    E.ptr.on = true;
    E.ptr.at = performance.now ? performance.now() : Date.now();
    if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
  }

  /* ── 옛 표정 엔진(rkSetRekkiMood)과 손잡기 ──────────────────────────── */
  var PREV_MOOD = (typeof window.rkSetRekkiMood === 'function') ? window.rkSetRekkiMood : null;
  var MAP = { hazard: 'alert', greet: 'wave', clap: 'wave', dance: 'play', heart: 'thumbs', thumb: 'thumbs',
              surprise: 'alert', laugh: 'play', cry: 'listen', angry: 'alert', sleepy: 'rest' };
  function hookMood() {
    window.rkSetRekkiMood = function (mood, act, ms) {
      var r = null;
      try { if (PREV_MOOD) r = PREV_MOOD.apply(this, arguments); } catch (e0) {}
      try {
        var m = String(act || mood || '').toLowerCase();
        var g = MAP[m];
        if (g) play(g, Math.max(1600, Number(ms) || 3000), false);
      } catch (e1) {}
      return r;
    };
  }

  /* ── 앱이 말할 때·물어볼 때 글을 엿듣는다 ─────────────────────────────── */
  function hookText() {
    /* ① 레키 대답 자막 */
    var PREV_SUB = window.rkVsSub;
    if (typeof PREV_SUB === 'function') {
      window.rkVsSub = function (tx) {
        try { note(String(tx || '').replace(/^\[ai\]\s*/, '')); } catch (e0) {}
        return PREV_SUB.apply(this, arguments);
      };
    }
    /* ② 대답 카드가 다시 그려질 때 */
    var ans = document.getElementById('vs-ans');
    if (ans) {
      try {
        new MutationObserver(function () {
          var li = ans.querySelectorAll('li');
          var last = li.length ? li[li.length - 1] : null;
          if (last && last.className !== 'vs-ans-head') {
            var tx = last.textContent || '';
            if (tx && tx !== E.text) note(tx);
          }
        }).observe(ans, { childList: true, subtree: true, characterData: true });
      } catch (e1) {}
    }
    /* ③ 고객이 한 말 */
    var heard = document.getElementById('vs-heard-tx');
    if (heard) {
      try {
        new MutationObserver(function () { note(heard.textContent || ''); })
          .observe(heard, { childList: true, characterData: true, subtree: true });
      } catch (e2) {}
    }
  }

  function hookAttrs() {
    var v = vsBox(), g = gateBox();
    var obs = null;
    try {
      obs = new MutationObserver(function () { syncAttrs(); });
      if (v) obs.observe(v, { attributes: true, attributeFilter: ['data-st', 'data-wx', 'hidden', 'class'] });
      if (g) obs.observe(g, { attributes: true, attributeFilter: ['data-wx', 'hidden', 'data-part', 'class'] });
      if (g) obs.observe(g, { childList: true, subtree: false });
    } catch (e) {}
  }

  /* ── 시작 ───────────────────────────────────────────────────────────── */
  function boot() {
    hookMood();
    mountAll();
    hookText();
    hookAttrs();
    E.lastAct = performance.now ? performance.now() : Date.now();
    E.nextPlay = E.lastAct + 18000;
    E.nextWx = E.lastAct + 4200;

    /* 대문·대화창은 나중에 그려지거나 다시 그려진다 — 가볍게 몇 번 더 확인 */
    var n = 0;
    var t = setInterval(function () {
      mountAll();
      if (++n > 24) clearInterval(t);
    }, 260);
    setInterval(function () { E.temp = tempNow(); E.wx = wxNow(); }, 4000);

    try {
      var hero = document.getElementById('vs-hero');
      if (hero) hero.addEventListener('click', tapShake);
      var grk = document.querySelector('#rk-gate .gt-rk');
      if (grk) grk.addEventListener('click', tapShake);
    } catch (eTap) {}
    try { window.addEventListener('pointermove', pointer, { passive: true }); } catch (e0) {}
    try { window.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) pointer(e.touches[0]); }, { passive: true }); } catch (e1) {}
    try { window.addEventListener('touchstart', function (e) { if (e.touches && e.touches[0]) pointer(e.touches[0]); }, { passive: true }); } catch (e2) {}
    try { window.addEventListener('resize', function () { E.stages.forEach(function (s) { s.resize(); }); }); } catch (e3) {}
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (E.raf) { try { cancelAnimationFrame(E.raf); } catch (e) {} E.raf = 0; E.lastT = 0; } }
      else if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
    });
    syncAttrs();
  }

  /* 바깥에 내주는 손잡이(검증·다른 창에서 부르기) */
  /* 부르르 털기 한 번(자동·터치·검증 공통) */
  function shakeNow() {
    var now = performance.now ? performance.now() : Date.now();
    play('shake', 1300, true);
    burst(now);
    E.wet = 0;
    E.nextShake = now + 10000;
    return true;
  }

  window.rkLive = {
    note: note,
    shake: shakeNow,
    play: function (n, ms) { return play(n, ms, true); },
    refresh: mountAll,
    state: function () { return { st: E.st, wx: E.wx, temp: E.temp, gest: E.gest.name, handL: E.hand.l, body: E.body, u: E.vsStage ? E.vsStage.u : 0 }; },
    _E: E
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
