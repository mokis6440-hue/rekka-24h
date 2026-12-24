/* ══════════════════════════════════════════════════════════════════════════════
   v821 — 내 차 정보 8개 가입 분류 개편 (보조 레이어 · 로컬 미리보기)
   · 분류 정의·검증·저장은 assets/talk-mode.js 안(가입 패널)에서 처리
   · 이 파일은 8개 분류 표(코드·라벨) 노출 + 저장된 분류 조회 도우미만 제공
   ══════════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rk821 && global.__rk821.version === '821') return;
  var CATEGORIES = [
    { code: 'personal', label: '개인', biz: false, custom: false },
    { code: 'truck', label: '화물차', biz: false, custom: false },
    { code: 'tow', label: '견인업체', biz: true, custom: false },
    { code: 'logistics', label: '물류회사', biz: true, custom: false },
    { code: 'bodyshop', label: '공업사', biz: true, custom: false },
    { code: 'fieldrepair', label: '출장정비', biz: true, custom: false },
    { code: 'fieldtire', label: '출장빵구', biz: true, custom: false },
    { code: 'other', label: '기타업체', biz: true, custom: true }
  ];
  global.__rk821 = {
    version: '821',
    categories: CATEGORIES,
    required: ['tel', 'memberType'],
    optional: ['name', 'car', 'model', 'area', 'ins'],
    memberKey: 'rk_member_reg_v1',
    keys: {
      personal: 'rk_cust_car_v1', truck: 'rk_driver_reg_v1', tow: 'rk-partner-last-v1', logistics: 'rk_fleet_reg_v1',
      bodyshop: 'rk_bodyshop_reg_v1', fieldrepair: 'rk_fieldrepair_reg_v1', fieldtire: 'rk_fieldtire_reg_v1', other: 'rk_other_reg_v1'
    }
  };
  global.rk821SavedMember = function () {
    try { return JSON.parse(localStorage.getItem('rk_member_reg_v1') || 'null'); } catch (e) { return null; }
  };
})(window);
