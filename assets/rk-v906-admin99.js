/*! rk-v906-admin99.js — 99번 1단계 «관리자 실행» 전용 페이지 (로컬 v906 · 배포 전)
   ─────────────────────────────────────────────────────────────────────────────
   목인수 님 지시(#230063 · 2026-12-31 09:44~09:54 통화 · MASTER-TODO 99번):
     · 홈 가로 메뉴 띠에 «🔐 관리자 실행» 버튼을 따로 신설 (기존 🔒 관리자·메뉴 탭은 전부 그대로)
     · 비밀번호(기존 관리자 인증 재사용 · 화면에 비밀번호 값 기록 금지)로 들어가는 별도 관리자 페이지
     · 관리자 화면은 «크게 채팅» 하나: 아래 입력 쪽은 ① 음성 ② 갤러리(사진) ③ 카메라 세 가지만 (+ 글 입력 칸)
     · 글·음성·사진을 넣으면 대표 방장(제미나이 Flash)이 먼저 받아 «이 일은 OO 담당 한 명이 처리합니다» 하고
       해당 AI 한 명에게만 넘긴다(중복 실행 금지 · 실행 잠금). 서로 다른 역할을 나눠 맡을 때만 여럿(아이콘 여러 개).
     · 해당 AI 는 답할 때 처음에 자기 이름과 맡은 일을 밝힌다: «문서 담당 클로드입니다» 등
     · 담당이 바뀌면(영상→문서 등) 이전 AI가 «제 담당이 아니라 문서 담당 클로드입니다» 라고 말하고 넘긴다
     · 답변마다 어느 AI인지(아이콘·이름 배지) + 모델명 · 속도(초) · 원화 비용 자리 표시
     · «AI 장단점 표»(40종) 모달 — 기본 기능 · 우리 앱 담당 · 장점 · 단점 · 상태
     · Worker 요청 형식 준비만: buildWorkerRequest() → { mode:'admin', role, ai, model, ... } (서버 2단계에서 사용)
     · 일반 회원: 비밀번호 없이는 페이지 DOM 자체를 만들지 않는다 (잠금 화면만)
     · 100% 전체화면 · LIFO 뒤로가기(표 모달 → 관리자 페이지 → 닫힘) · 금액은 원화만
   검증 API: window.__rk906Admin = { version, open, close, lock, unlock, isAdmin, state, ask, simulateVoice,
              parseRoute, routeOf, openAiTable, closeAiTable, buildWorkerRequest, simulateFile, AI_TABLE }
   ───────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk906Admin && window.__rk906Admin.version === '906') return;

  var VER = '906';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var H = document.documentElement;
  var STK = { page: 'rk99admin', ai: 'rk99ai', split: 'rk99split' };

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^\d]/g, ''); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pulse(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {} }
  function won(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function now() { return Date.now(); }

  /* ── 1. AI 아이콘(공식 마크 간이 SVG) · 이름표 ──────────────────────────── */
  /* 상위 브랜드 6종(Gemini·Claude·OpenAI·Perplexity·Grok·DeepSeek) + 주요 담당은 SVG 마크, 나머지는 브랜드 색 글자 마크 */
  var SPRITE =
    '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">' +
    '<defs>' +
      '<linearGradient id="rk99g-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4E8CFF"/><stop offset=".5" stop-color="#9B72CB"/><stop offset="1" stop-color="#D96570"/></linearGradient>' +
    '</defs>' +
    '<symbol id="rk99-ic-gemini" viewBox="0 0 24 24"><path d="M12 2.2c.7 5.1 4.7 9.1 9.8 9.8-5.1.7-9.1 4.7-9.8 9.8-.7-5.1-4.7-9.1-9.8-9.8 5.1-.7 9.1-4.7 9.8-9.8Z" fill="url(#rk99g-gem)"/></symbol>' +
    '<symbol id="rk99-ic-claude" viewBox="0 0 24 24"><g stroke="#D97757" stroke-width="2.1" stroke-linecap="round"><path d="M12 3.2v5.1M12 15.7v5.1M3.2 12h5.1M15.7 12h5.1M5.8 5.8l3.6 3.6M14.6 14.6l3.6 3.6M18.2 5.8l-3.6 3.6M9.4 14.6l-3.6 3.6"/></g></symbol>' +
    '<symbol id="rk99-ic-openai" viewBox="0 0 24 24"><g fill="none" stroke="#0f172a" stroke-width="1.55"><ellipse cx="12" cy="12" rx="3.05" ry="5.9"/><ellipse cx="12" cy="12" rx="3.05" ry="5.9" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="3.05" ry="5.9" transform="rotate(120 12 12)"/><ellipse cx="12" cy="12" rx="3.05" ry="5.9" transform="rotate(180 12 12)"/><ellipse cx="12" cy="12" rx="3.05" ry="5.9" transform="rotate(240 12 12)"/><ellipse cx="12" cy="12" rx="3.05" ry="5.9" transform="rotate(300 12 12)"/></g></symbol>' +
    '<symbol id="rk99-ic-perplexity" viewBox="0 0 24 24"><g fill="none" stroke="#20808D" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2.8v18.4M12 7.4 5.6 4.4v6.2M12 7.4l6.4-3v6.2M5.6 10.6h12.8v6.2L12 19.6l-6.4-3v-6Z"/></g></symbol>' +
    '<symbol id="rk99-ic-grok" viewBox="0 0 24 24"><g fill="none" stroke="#111827" stroke-linecap="round"><circle cx="12" cy="12" r="7.6" stroke-width="1.9"/><path d="M4.6 19.4 19.4 4.6" stroke-width="2.3"/></g></symbol>' +
    '<symbol id="rk99-ic-deepseek" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#4D6BFE"/><path d="M6.4 13.4c1.4-3.8 6.4-4.9 10.4-2.6-.7 4.1-4.2 6.3-7.8 5.3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.6" cy="9.6" r="1.05" fill="#fff"/></symbol>' +
    '<symbol id="rk99-ic-pika" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#FF477E"/><path d="M9.4 6.8v10.4c0 .6.7 1 1.2.6l7-5.2c.5-.3.5-1 0-1.3l-7-5.2c-.5-.3-1.2.1-1.2.7Z" fill="#fff"/></symbol>' +
    '<symbol id="rk99-ic-clova" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#03C75A"/><path d="M7.2 16.6V7.4h1.7l5.1 6.2V7.4h1.8v9.2h-1.6L9 10.2v6.4Z" fill="#fff"/></symbol>' +
    '<symbol id="rk99-ic-rtzr" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#12A3A0"/><g fill="#fff"><rect x="6.4" y="9.6" width="1.7" height="4.8" rx=".85"/><rect x="9.7" y="6.6" width="1.7" height="10.8" rx=".85"/><rect x="13" y="8.2" width="1.7" height="7.6" rx=".85"/><rect x="16.3" y="10.4" width="1.7" height="3.2" rx="0.85"/></g></symbol>' +
    '<symbol id="rk99-ic-suno" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#111827"/><g fill="#fff"><circle cx="8" cy="14.8" r="1.8"/><rect x="8.9" y="7.4" width="1.5" height="7.4" rx=".6"/><path d="M10.4 7.4c2.8.4 4.6 1.6 5.6 3.6l-1.7.8c-.7-1.3-1.9-2.1-3.9-2.4Z"/></g></symbol>' +
    '<symbol id="rk99-ic-veo" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="#1a73e8"/><path d="M9.4 6.8 17 12l-7.6 5.2Z" fill="#fff"/></symbol>' +
    '<symbol id="rk99-ic-mic" viewBox="0 0 24 24"><rect x="8.6" y="3" width="6.8" height="11.4" rx="3.4" fill="currentColor"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0M12 17.8V21M8.6 21h6.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>' +
    '<symbol id="rk99-ic-gal" viewBox="0 0 24 24"><rect x="3" y="4.4" width="18" height="15.2" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.4" cy="9.4" r="1.7" fill="currentColor"/><path d="m4.4 17.4 5-4.7 3.4 3 2.5-2.1 4.3 3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="rk99-ic-cam" viewBox="0 0 24 24"><path d="M4 8.2h3l1.5-2.2h7L17 8.2h3a1.4 1.4 0 0 1 1.4 1.4v8.6a1.4 1.4 0 0 1-1.4 1.4H4a1.4 1.4 0 0 1-1.4-1.4V9.6A1.4 1.4 0 0 1 4 8.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.6" r="3.3" fill="none" stroke="currentColor" stroke-width="2"/></symbol>' +
    '<symbol id="rk99-ic-lock" viewBox="0 0 24 24"><rect x="5" y="10.4" width="14" height="10.2" rx="2.6" fill="currentColor"/><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></symbol>' +
    '<symbol id="rk99-ic-back" viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="rk99-ic-table" viewBox="0 0 24 24"><rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.8 9.6h16.4M3.8 14.4h16.4M9.8 4.8v14.4" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>' +
    '<symbol id="rk99-ic-split" viewBox="0 0 24 24"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 4.9v14.2M15.4 4.9v14.2" fill="none" stroke="currentColor" stroke-width="1.9"/></symbol>' +
    '<symbol id="rk99-ic-send" viewBox="0 0 24 24"><path d="M12 19V5.6M6 11.2 12 5.2l6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="rk99-ic-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></symbol>' +
    '</svg>';

  /* 담당 AI — 이름 · 모델 · 아이콘 */
  var AI = {
    gemini:     { key: 'gemini',     ko: '제미나이',     en: 'Gemini',      brandRole: '대표 방장',   model: 'gemini-3.1-flash-lite', modelName: 'Gemini 3.1 Flash-Lite', free: true,  ic: 'rk99-ic-gemini',    color: '#4285F4', mono: 'G' },
    openai:     { key: 'openai',     ko: '오픈AI',       en: 'OpenAI',      brandRole: '부방장',      model: 'gpt-6.2-sol',           modelName: 'GPT-6.2 Sol',           free: false, ic: 'rk99-ic-openai',    color: '#0f172a', mono: 'O' },
    claude:     { key: 'claude',     ko: '클로드',       en: 'Claude',      brandRole: '문서·개발 담당', model: 'claude-opus-5.6',     modelName: 'Claude Opus 5.6',       free: false, ic: 'rk99-ic-claude',    color: '#D97757', mono: 'C' },
    perplexity: { key: 'perplexity', ko: '퍼플렉시티',   en: 'Perplexity',  brandRole: '검색 담당',   model: 'perplexity/sonar',      modelName: 'Perplexity Sonar',      free: false, ic: 'rk99-ic-perplexity', color: '#20808D', mono: 'P' },
    grok:       { key: 'grok',       ko: '그록',         en: 'Grok',        brandRole: '실시간 담당', model: 'grok',                  modelName: 'xAI Grok',              free: false, ic: 'rk99-ic-grok',      color: '#111827', mono: 'G' },
    deepseek:   { key: 'deepseek',   ko: '딥시크',       en: 'DeepSeek',    brandRole: '수학·저가 담당', model: 'deepseek',           modelName: 'DeepSeek',              free: false, ic: 'rk99-ic-deepseek',  color: '#4D6BFE', mono: 'D' },
    pika:       { key: 'pika',       ko: '피카',         en: 'Pika',        brandRole: '영상 담당',   model: 'pika-5s',               modelName: 'Pika 5s',               free: false, ic: 'rk99-ic-pika',      color: '#FF477E', mono: 'P' },
    clova:      { key: 'clova',      ko: '클로바 OCR',   en: 'CLOVA OCR',   brandRole: '사진 판독 담당', model: 'clova-ocr',          modelName: 'CLOVA OCR',             free: false, ic: 'rk99-ic-clova',     color: '#03C75A', mono: 'C' },
    rtzr:       { key: 'rtzr',       ko: '리턴제로',     en: 'RTZR',        brandRole: '음성 담당',   model: 'rtzr-stt',              modelName: '리턴제로 STT',          free: false, ic: 'rk99-ic-rtzr',      color: '#12A3A0', mono: 'R' },
    imagen:     { key: 'imagen',     ko: '제미나이 이미지', en: 'Gemini Imagen', brandRole: '이미지 담당', model: 'gemini-imagen',    modelName: 'Gemini Imagen',         free: false, ic: 'rk99-ic-gemini',    color: '#4285F4', mono: 'G' },
    suno:       { key: 'suno',       ko: '수노',         en: 'Suno',        brandRole: '음악 담당',   model: 'suno',                  modelName: 'Suno',                  free: false, ic: 'rk99-ic-suno',      color: '#111827', mono: 'S' }
  };
  function iconHtml(aiKey, cls) {
    var a = AI[aiKey] || {};
    var c = cls || '';
    if (a.ic) return '<span class="rk99-bico ' + c + '"><svg class="rk99-logo" aria-hidden="true"><use href="#' + a.ic + '"/></svg></span>';
    return '<span class="rk99-bico rk99-mono ' + c + '" style="background:' + esc(a.color || '#64748b') + '" aria-hidden="true">' + esc(a.mono || '?') + '</span>';
  }

  /* ── 2. 40종 AI 역할·장단점 표 ──────────────────────────────────────────── */
  var ST_LABEL = { ok: '키 확보', ing: '가입 중', pay: '결제 필요', wait: '추가 예정', apply: '입점 심사 중' };
  var TABLE = [
    /* 방장단 — 요청을 나눠 주고 앞에 선다 (3) */
    { n: 1, name: 'Gemini Flash', en: 'Google', ai: 'gemini', g: '방장단', does: '빠른 판단·분류·긴 글 읽기', app: '방장 — 고객 말을 알아듣고 40개 중 맞는 AI로 넘김', good: '무료 등급 있음·매우 빠름·긴 문맥', bad: '깊은 추론은 상위 모델보다 약함', st: 'ok' },
    { n: 2, name: 'OpenAI', en: 'gpt 최신 · 실시간 음성', ai: 'openai', g: '방장단', does: '방송·최고성능·추론·대화·실시간 음성', app: '부방장 — 레키 음성 상담·막힐 때 대타', good: '음성·추론 최상위 · 실시간 대화', bad: '유료 비용이 높음', st: 'ok' },
    { n: 3, name: 'Claude', en: 'Anthropic', ai: 'claude', g: '방장단', does: '코딩·긴 문서·정리·침착한 문장', app: '개발·문서 담당 — 견적서·동의서 문구 검수', good: '긴 문서·코딩 최고 수준', bad: '비용 높음·느린 편', st: 'ok' },
    /* 검색·지식·비서 — 바깥 세상 최신 정보를 가져온다 (8) */
    { n: 4, name: 'Perplexity', en: 'sonar', ai: 'perplexity', g: '검색·지식·비서', does: '실시간 웹 검색·출처 답변', app: '최신 요금·법령·뉴스 검색', good: '출처가 붙은 실시간 검색', bad: '깊은 코딩·문서 초안은 약함', st: 'ok' },
    { n: 5, name: 'xAI Grok', en: 'Grok', ai: 'grok', g: '검색·지식·비서', does: '실시간 소셜·뉴스 검색', app: '사고·도로 상황 실시간 확인', good: 'X 실시간 반응에 강함', bad: '한국어 자료 적음', st: 'ing' },
    { n: 6, name: 'DeepSeek', en: '중국', ai: 'deepseek', g: '검색·지식·비서', does: '수학·추론 저가', app: '요금 계산·분류·집약 대량 처리', good: '저렴한 추론', bad: '중국 서버·데이터 정책 주의', st: 'ing' },
    { n: 7, name: 'Qwen', en: '알리바바 · 中', ai: null, mono: 'Q', color: '#615CED', g: '검색·지식·비서', does: '다국어·번역·저가', app: '외국인 고객 응대 번역', good: '다국어·저렴', bad: '한국어 뉘앙스 약함', st: 'ing' },
    { n: 8, name: 'Mistral', en: '프랑스', ai: null, mono: 'M', color: '#FF7000', g: '검색·지식·비서', does: '경량·빠름·유럽 규정 준수', app: '간단 응답·빠른 분류', good: '빠르고 저렴', bad: '한국어·고난도 약함', st: 'ing' },
    { n: 9, name: 'Cohere', en: '캐나다 · 임베딩', ai: null, mono: 'Co', color: '#39594D', g: '검색·지식·비서', does: '기업 검색·분류·임베딩', app: '회원·출동 기록 검색', good: '검색·분류 특화', bad: '대화형 생성 약함', st: 'ing' },
    { n: 10, name: 'Groq', en: '초고속 추론', ai: null, mono: 'Gr', color: '#F55036', g: '검색·지식·비서', does: '엄청 빠른 추론 칩', app: '속도가 급한 순간의 비상 대타', good: '압도적 속도', bad: '모델 종류 제한', st: 'ing' },
    { n: 11, name: 'Cerebras', en: '초고속 추론', ai: null, mono: 'Ce', color: '#F26522', g: '검색·지식·비서', does: '웨이퍼 단위 초고속', app: '대량 동시 상담 처리', good: '초고속 대량 처리', bad: '모델 선택 제한', st: 'ing' },
    /* 모델 중계·확장 — 여러 AI를 한국에서 다룬다 (6) */
    { n: 12, name: 'OpenRouter', en: '모델 중계', ai: null, mono: 'OR', color: '#6467F2', g: '모델 중계·확장', does: '수백 모델을 한 주소로 연결', app: 'AI 하나가 죽으면 자동으로 다음 모델로', good: '통합 중계·폴백', bad: '수수료·지연 한 겹', st: 'ing' },
    { n: 13, name: 'Together AI', en: '오픈모델 서빙', ai: null, mono: 'T', color: '#0F6FFF', g: '모델 중계·확장', does: '공개 모델 호스팅', app: '물량이 많을 때 대량 저가 처리', good: '저가 오픈모델', bad: '직접 관리 필요', st: 'ing' },
    { n: 14, name: 'Hugging Face', en: '오픈소스 모델 저장소', ai: null, mono: 'HF', color: '#FFD21E', g: '모델 중계·확장', does: '오픈소스 모델 창고', app: '특수 모델 시험·변환', good: '모델 다양성', bad: '직접 서빙 필요', st: 'ing' },
    { n: 15, name: 'Replicate', en: '모델 실행', ai: null, mono: 'R', color: '#111827', g: '모델 중계·확장', does: '이미지·영상 모델 실행', app: '특수 생성 모델 별도 호출', good: '다양한 모델 실행', bad: '건당 과금', st: 'wait' },
    { n: 16, name: 'Fireworks', en: '추론 전용', ai: null, mono: 'Fw', color: '#5019C5', g: '모델 중계·확장', does: '빠른 추론 서버', app: '다른 모델 백업', good: '빠른 추론', bad: '유료', st: 'wait' },
    { n: 17, name: 'Meta Llama', en: '오픈모델', ai: null, mono: 'M', color: '#0866FF', g: '모델 중계·확장', does: '많이 열린 범용 모델', app: '만능 분류·내부 보조', good: '무료 자체 서빙 가능', bad: '최신 상용보다 약함', st: 'wait' },
    /* 한국 특화 — 한국어·한국 문서에 강하다 (7) */
    { n: 18, name: '네이버 CLOVA X', en: 'HyperCLOVA X', ai: null, mono: 'CX', color: '#03C75A', g: '한국 특화', does: '한국어 이해·사업·행정 지식', app: '한국어 상담·계약·행정 서류 보조', good: '한국어·행정 지식', bad: '생태계 제한', st: 'ing' },
    { n: 19, name: 'CLOVA OCR', en: '네이버', ai: 'clova', g: '한국 특화', does: '사진 속 글자·표 추출', app: '번호판·계기판·보험증서·청구서 판독', good: '한국 문서 OCR 강함', bad: '유료(건당)', st: 'pay' },
    { n: 20, name: '리턴제로 RTZR', en: '한국 음성', ai: 'rtzr', g: '한국 특화', does: '한국어 음성→글자(STT)', app: '운전 중 현장 음성 접수·통화 기록', good: '한국어 STT 최상급', bad: '결제 필요', st: 'pay' },
    { n: 21, name: '업스테이지 Solar', en: '한국 경량', ai: null, mono: 'S', color: '#6A5ACD', g: '한국 특화', does: '한국어 쇼핑 모델', app: '짧은 한국어 응답·요약', good: '한국어 경량·저렴', bad: '긴 문서 약함', st: 'ing' },
    { n: 22, name: '카카오 카나나', en: 'Kakao', ai: null, mono: 'K', color: '#FEE500', tc: '#381E1F', g: '한국 특화', does: '한국어 대화·카톡 연계', app: '레키 톡톡방 상담·카톡 안내', good: '카카오 생태계', bad: '외부 API 제한', st: 'apply' },
    { n: 23, name: '네이버 파파고', en: '번역', ai: null, mono: 'P', color: '#03C75A', g: '한국 특화', does: '한국어 번역 전문', app: '외국인 기사·보험사 문의 번역', good: '한국어 번역 자연스러움', bad: '대화형 아님', st: 'ing' },
    { n: 24, name: 'DeepL', en: '번역', ai: null, mono: 'D', color: '#0F2B46', g: '한국 특화', does: '외국 문서 번역', app: '외국 보험·업체 교환 번역', good: '유럽어 번역 정확', bad: '한국어 특화는 파파고보다 약함', st: 'wait' },
    /* 중국·기타 강자 — 저가·특수에 강하다 (5) */
    { n: 25, name: 'Moonshot Kimi', en: '중국 · 긴 문맥', ai: null, mono: 'K', color: '#111827', g: '중국·기타 강자', does: '긴 문서 읽기 특화', app: '긴 약관·계약서 통합 요약', good: '긴 문맥 저가', bad: '중국 정책 주의', st: 'wait' },
    { n: 26, name: 'Zhipu GLM', en: '중국', ai: null, mono: 'GLM', color: '#3859FF', g: '중국·기타 강자', does: '저가 범용·코딩', app: '잡담·대량 분류', good: '저가', bad: '데이터 정책 주의', st: 'wait' },
    { n: 27, name: 'Baichuan Ernie', en: '바이두 · 中', ai: null, mono: 'B', color: '#1E6FFF', g: '중국·기타 강자', does: '중국어·검색 연계', app: '중국어 고객 대응', good: '중국어 강함', bad: '한국어 약함', st: 'wait' },
    { n: 28, name: 'MiniMax Hailuo', en: '영상·음성', ai: null, mono: 'M', color: '#E11D48', g: '중국·기타 강자', does: '저가 영상·목소리 생성', app: '짧은 홍보 영상', good: '저가 영상 생성', bad: '품질 편차', st: 'wait' },
    { n: 29, name: 'Tavily Labs', en: '영상 이해', ai: null, mono: 'T', color: '#111827', g: '중국·기타 강자', does: '영상 내용을 글로 이해', app: '블랙박스·CCTV 영상 상황 설명', good: '영상 요약', bad: '유료·실험적', st: 'wait' },
    /* 만드는 AI — 영상·이미지·음악·목소리 (11) */
    { n: 30, name: 'Pika', en: '영상 생성', ai: 'pika', g: '만드는 AI', does: '짧은 영상 생성(5초)', app: '현장 홍보·레키 짧은 영상', good: '짧은 영상 가성비', bad: '긴 영상 어려움', st: 'pay' },
    { n: 31, name: 'Kling', en: '영상 생성', ai: null, mono: 'K', color: '#0EA5E9', g: '만드는 AI', does: '고품질 영상 생성', app: '고급 홍보 영상·광고 소재', good: '고품질 영상', bad: '비용·시간', st: 'pay' },
    { n: 32, name: 'Google Veo', en: '영상 생성', ai: 'veo', g: '만드는 AI', does: '영상·사운드 동시 생성', app: '광고·TV 대문 영상', good: '소리 포함 고품질', bad: '비쌈', st: 'pay' },
    { n: 33, name: 'Runway · Luma', en: '영상 편집·생성', ai: null, mono: 'R', color: '#111827', g: '만드는 AI', does: '영상 편집·생성', app: '현장 스케치를 영상으로', good: '편집 기능', bad: '비쌈', st: 'pay' },
    { n: 34, name: 'OpenAI 이미지', en: 'gpt-image', ai: 'openai', g: '만드는 AI', does: '말로 그림 생성', app: '배너·카드·썸네일 그림', good: '글자 반영 우수', bad: '유료', st: 'ok' },
    { n: 35, name: 'Gemini Imagen', en: 'Google', ai: 'imagen', g: '만드는 AI', does: '고품질 이미지 생성', app: '홍보 이미지·레키 일러스트', good: '고품질·구글 연계', bad: '유료', st: 'ok' },
    { n: 36, name: 'Flux · Stability', en: '이미지', ai: null, mono: 'F', color: '#334155', g: '만드는 AI', does: '이미지 생성·편집', app: '영수증·현장사진 보정', good: '편집 유연', bad: '유료', st: 'wait' },
    { n: 37, name: 'Suno', en: '음악 생성', ai: 'suno', g: '만드는 AI', does: '가사 있는 노래 생성', app: '레키 노래방·광고 징글', good: '가사 노래 품질', bad: '유료', st: 'pay' },
    { n: 38, name: 'ElevenLabs', en: '음성 합성', ai: null, mono: 'EL', color: '#111827', g: '만드는 AI', does: '자연스러운 목소리(TTS)', app: '레키 목소리·안내 음성', good: '자연스러운 TTS', bad: '유료', st: 'pay' },
    { n: 39, name: 'Deepgram · AssemblyAI', en: '음성 인식', ai: null, mono: 'DG', color: '#13EF93', g: '만드는 AI', does: '영어권 STT·화자 분리', app: '기록 정리·상담 녹취', good: '화자 분리', bad: '한국어는 리턴제로가 우세', st: 'wait' },
    { n: 40, name: 'OpenAI Whisper · TTS', en: '음성', ai: 'openai', g: '만드는 AI', does: '음성→글자·글자→음성', app: '통화 기록·기본 안내 음성', good: '다국어 안정', bad: '실시간은 느림', st: 'ok' }
  ];
  /* 표에만 있는 보조 아이콘(veo)을 AI 사전에 연결 */
  AI.veo = { key: 'veo', ko: 'Veo', en: 'Google Veo', brandRole: '영상 담당', model: 'veo', modelName: 'Google Veo', free: false, ic: 'rk99-ic-veo', color: '#1a73e8', mono: 'V' };
  function tableAiOf(row) { return row.ai || null; }

  /* ── 3. 담당 라우팅 — 한 가지 일은 한 AI만 ──────────────────────────────── */
  var CONSULT = { key: 'consult', label: '상담 담당', ai: 'gemini', intro: '상담 담당 제미나이입니다', sample: '요청을 접수했어요. 무엇을 도와드릴지 정리해 두었습니다. 담당 업무로 나뉘면 그 담당 AI에게 바로 넘길게요.' };
  var ROLE_ORDER = ['video', 'music', 'voice', 'ocr', 'image', 'code', 'design', 'doc', 'live', 'search'];
  var ROLE_DEFS = {
    video:  { key: 'video',  label: '영상 담당',   ai: 'pika',       intro: '영상 담당 피카입니다',       sample: '영상 편집을 맡았어요. 컷 순서·자막·길이를 정리한 편집안을 만들게요. 승인하시면 미리보기를 먼저 보여 드릴게요.', re: /(영상|동영상|비디오|편집|자막|컷|합성|쇼츠|릴스|유튜브\s*영상|영상\s*편집|피카|클링|베오)/ },
    music:  { key: 'music',  label: '음악 담당',   ai: 'suno',       intro: '음악 담당 수노입니다',       sample: '노래·음악을 맡았어요. 가사와 분위기를 정리해 징글·배경 음악을 만들게요.', re: /(노래|음악|bgm|징글|멜로디|수노|작곡)/i },
    voice:  { key: 'voice',  label: '음성 담당',   ai: 'rtzr',       intro: '음성 담당 리턴제로입니다',   sample: '음성 작업을 맡았어요. 통화·현장 음성을 글자로 옮기거나 안내 음성을 만들게요.', re: /(목소리|나레이션|tts|녹음|리턴제로|일레븐|더빙|보이스|음성\s*(합성|생성|안내|파일|전환|기록))/i },
    ocr:    { key: 'ocr',    label: '사진 판독 담당', ai: 'clova',   intro: '사진 판독 담당 클로바 OCR입니다', sample: '사진 판독을 맡았어요. 사진 속 글자·번호·표를 읽어 정리해 드릴게요.', re: /(판독|ocr|번호판|계기판|보험\s*증서|보험증서|영수증|글자\s*추출|스캔|사진\s*(인식|읽|판독))/i },
    image:  { key: 'image',  label: '이미지 담당', ai: 'imagen',     intro: '이미지 담당 제미나이 이미지입니다', sample: '이미지 제작을 맡았어요. 배너·썸네일·일러스트 초안을 만들게요.', re: /(그림|이미지\s*(생성|제작|만들)|배너|썸네일|로고|포스터|일러스트)/ },
    code:   { key: 'code',   label: '개발 담당',   ai: 'claude',     intro: '개발 담당 클로드입니다',     sample: '개발 작업을 맡았어요. 원인을 확인하고 수정안을 만든 뒤, 미리보기로 먼저 보여 드릴게요.', re: /(코드|코딩|개발|버그|함수|html|css|javascript|자바스크립트|배포|커밋|데이터베이스|\bapi\b|\bdb\b|서버\s*(오류|수정))/i },
    search: { key: 'search', label: '검색 담당',   ai: 'perplexity', intro: '검색 담당 퍼플렉시티입니다', sample: '최신 자료를 찾아 출처와 함께 정리해 드릴게요.', re: /(검색|최신|뉴스|법령|기사|자료|찾아\s*줘|찾아\s*봐|알아\s*봐|퍼플렉시티)/ },
    live:   { key: 'live',   label: '실시간 확인 담당', ai: 'grok',  intro: '실시간 확인 담당 그록입니다', sample: '실시간 반응과 상황을 확인해서 알려 드릴게요.', re: /(실시간\s*(확인|상황|상태)|트위터|소셜|그록|\bx\s*(반응|검색))/i },
    design: { key: 'design', label: '디자인 담당', ai: 'claude',     intro: '디자인 담당 클로드입니다',   sample: '화면 디자인 수정을 맡았어요. 바뀐 화면을 미리보기로 먼저 보여 드리고, 승인하시면 저장할게요.', re: /(디자인|색깔|색상|색을|색\s*바꿔|배경색|배치|레이아웃|여백|넓|좁|폰트|글씨|모양|테두리|화면\s*(바꿔|수정|고쳐|꾸며)|메뉴\s*(바꿔|수정|고쳐)|분할로?\s*고정|고정해|컬러)/ },
    doc:    { key: 'doc',    label: '문서 담당',   ai: 'claude',     intro: '문서 담당 클로드입니다',     sample: '요청하신 내용을 문서로 정리해 두었어요. 승인하시면 미리보기와 바뀐 내용을 먼저 보여 드리고 반영할게요.', re: /(문서|견적서|청구서|계약서|동의서|보고서|요약|정리|초안|문구|글\s*써|작성|표\s*(바꿔|만들|수정)|내역표|세금계산서|고객\s*(바꿔|수정|변경)|데이터)/ }
  };
  function roleDef(key) { return key === 'consult' ? CONSULT : ROLE_DEFS[key]; }
  function parseRoute(text, hasImage) {
    var t = clean(text);
    var keys = [];
    if (t) {
      ROLE_ORDER.forEach(function (k) {
        if (ROLE_DEFS[k].re.test(t) && keys.indexOf(k) < 0) keys.push(k);
      });
    }
    /* 사진을 붙였는데 다른 담당이 없을 때만 사진 판독 담당 */
    if (!keys.length && hasImage) keys.push('ocr');
    if (!keys.length) keys.push('consult');
    keys = keys.slice(0, 2);   /* 서로 다른 역할 최대 2명 (한 가지 일에 여러 AI 중복 실행 금지) */
    var ais = keys.map(function (k) {
      var d = roleDef(k), a = AI[d.ai];
      return { role: k, label: d.label, ai: a.key, name: a.ko, en: a.en, model: d.model || a.modelName, intro: d.intro };
    });
    return { keys: keys, ais: ais, count: ais.length };
  }

  /* ── 4. 상태 ────────────────────────────────────────────────────────────── */
  var S = {
    built: false, open: false, authorized: false, view: 'lock',
    busy: false, owner: null, assigneeCount: 0,
    msgs: [], asks: 0, opens: 0, voiceOn: false, rec: null, pending: null,
    aiOpen: false, split: 0, router: null, lastRoute: null, lastRequest: null, lastReply: null,
    unlockedAt: 0, errors: [],
    /* v928 (243) — 실호출 상태(가짜 시연 답변 제거 · OCR 월 무료 95/100 추적) */
    ocr: { calls: 0, ok: 0, fail: 0, last: null, usage: null },
    chatNet: { calls: 0, ok: 0, fail: 0, last: null }, lastOcr: null
  };
  var root = null;

  /* 기존 관리자 인증 재사용 — 비밀번호 값은 코드에 적지 않고 기존 값(window.__talk.ADMIN_PASS)을 읽는다 */
  function adminPass() { try { return String((window.__talk && window.__talk.ADMIN_PASS) || ''); } catch (e) { return ''; } }
  function isAdmin() {
    try { if (window.__talk && window.__talk.state && window.__talk.state.adminUnlocked) return true; } catch (e1) {}
    try { var p = adminPass(); if (p && localStorage.getItem('rk_admin_key_v1') === p) return true; } catch (e2) {}
    return false;
  }

  /* ── 공통 LIFO 스택 (talk-mode rkStack · 뒤로가기 1번 = 맨 위 1겹) ─────────── */
  function stk() { try { var s = window.__talk && window.__talk.rkStack; return (s && typeof s.push === 'function') ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stk(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkRemove(key) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }
  function stkDropQuiet(key) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    st.splice(i, 1); return true;
  }
  /* key 부터 그 위까지 한꺼번에 제거( talk-mode rkStackRemoveChain 과 같은 방식 · history.go(-n) ) */
  function removeChainFrom(key) {
    var st = stk(); if (!st) return 0;
    var i = stkIdx(key); if (i < 0) return 0;
    var n = st.length - i;
    st.splice(i, n);
    try { history.go(-n); } catch (e0) {}
    return n;
  }

  /* ── 5. DOM — 잠금 화면 · 관리자 페이지 · AI 표 모달 ─────────────────────── */
  function ensureRoot() {
    if (root && root.parentNode) return root;
    root = id('rk99Root');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'rk99Root'; root.hidden = true;
    root.setAttribute('data-ver', VER);
    root.innerHTML = SPRITE +
      /* 잠금 화면 — 비밀번호 값은 화면 어디에도 적지 않는다 */
      '<section id="rk99Lock" aria-label="관리자 실행 잠금">' +
        '<div class="rk99-lockcard">' +
          '<span class="rk99-lockic" aria-hidden="true"><svg class="rk99-logo"><use href="#rk99-ic-lock"/></svg></span>' +
          '<h2>관리자 실행</h2>' +
          '<p>관리자 전용 페이지입니다.<br>비밀번호 4자리를 넣어 주세요.</p>' +
          '<div class="rk99-lockrow">' +
            '<input id="rk99Pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="관리자 비밀번호" aria-label="관리자 비밀번호 4자리">' +
            '<button type="button" id="rk99UnlockBtn">열기</button>' +
          '</div>' +
          '<div class="rk99-lockerr" id="rk99LockErr" role="alert" hidden></div>' +
          '<button type="button" id="rk99LockCancel" class="rk99-lockcancel">닫기</button>' +
        '</div>' +
      '</section>' +
      /* 관리자 페이지 — 인증 뒤에만 내용을 채운다 */
      '<section id="rk99Page" hidden aria-label="관리자 실행"></section>' +
      /* AI 장단점 표 모달 — 인증 뒤에만 만든다 */
      '<div id="rk99AiModal" hidden role="dialog" aria-modal="true" aria-label="AI 장단점 표"></div>';
    document.body.appendChild(root);
    /* 잠금 화면 이벤트 */
    var btnU = q('#rk99UnlockBtn', root), pin = q('#rk99Pin', root), cancel = q('#rk99LockCancel', root);
    if (btnU) btnU.addEventListener('click', function () { e4(); doUnlock(); });
    if (pin) pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doUnlock(); } });
    if (cancel) cancel.addEventListener('click', function () { pulse(); closeRoot(false); });
    root.addEventListener('click', onRootClick);
    root.addEventListener('change', onRootChange);
    root.addEventListener('input', onRootInput);
    root.addEventListener('submit', onRootSubmit);
    return root;
  }
  function e4() { pulse(8); }

  function showLockMsg(msg) {
    var el = q('#rk99LockErr', root); if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false; el.textContent = msg;
  }

  function doUnlock() {
    if (!root) return false;
    var pinEl = q('#rk99Pin', root);
    var v = pinEl ? pinEl.value : '';
    var r = unlockWithPin(v);
    if (!r.ok) { showLockMsg(r.error); if (pinEl) { pinEl.value = ''; try { pinEl.focus(); } catch (e0) {} } return false; }
    showLockMsg('');
    if (pinEl) pinEl.value = '';
    openPage();
    return true;
  }
  function unlockWithPin(pin) {
    var d = digits(pin);
    if (!d) return { ok: false, error: '관리자 비밀번호를 넣어 주세요.' };
    var p = adminPass();
    if (!p) return { ok: false, error: '인증 정보를 준비 중입니다. 잠시 뒤 다시 시도해 주세요.' };
    if (d !== p) return { ok: false, error: '비밀번호가 맞지 않습니다. 다시 확인해 주세요.' };
    try { if (window.__talk && typeof window.__talk.unlockAdmin === 'function') window.__talk.unlockAdmin(); } catch (e1) {}
    try { localStorage.setItem('rk_admin_key_v1', p); } catch (e2) {}
    return { ok: true };
  }

  /* 페이지가 열려 있을 때만: 잠그기(세션 해제) */
  function lockNow() {
    try { if (window.__talk && typeof window.__talk.lockAdmin === 'function') window.__talk.lockAdmin(); } catch (e1) {}
    try { localStorage.removeItem('rk_admin_key_v1'); localStorage.removeItem('rk_admin_device_v1'); } catch (e2) {}
    S.authorized = false;
    closeAiTable(true);
    destroyPage();
    S.view = 'lock';
    var lock = q('#rk99Lock', root); if (lock) lock.hidden = false;
    var pg = q('#rk99Page', root); if (pg) pg.hidden = true;
    showLockMsg('');
    syncSplitFab();
    setTimeout(function () { try { var i = q('#rk99Pin', root); if (i) i.focus({ preventScroll: true }); } catch (e0) {} }, 50);
  }

  /* ── 6. 열기 · 닫기 ─────────────────────────────────────────────────────── */
  function open() {
    ensureRoot();
    if (S.open) return true;
    S.open = true; S.opens++;
    root.hidden = false;
    H.classList.add('rk99-on');
    if (isAdmin()) openPage();
    else {
      S.authorized = false; S.view = 'lock';
      var pg = q('#rk99Page', root); if (pg) { pg.hidden = true; pg.innerHTML = ''; }
      var lock = q('#rk99Lock', root); if (lock) lock.hidden = false;
      setTimeout(function () { try { var i = q('#rk99Pin', root); if (i && S.view === 'lock') i.focus({ preventScroll: true }); } catch (e0) {} }, 60);
    }
    stkPush(STK.page, function () { closeRoot(true); });
    pulse(8);
    return true;
  }
  function openRoot() { return open(); }
  function closeRoot(fromPop) {
    if (!S.open) return false;
    closeAiTable(true);
    S.open = false; S.authorized = false; S.view = 'lock';
    destroyPage();
    if (root) {
      var lock = q('#rk99Lock', root); if (lock) lock.hidden = false;
      var pg = q('#rk99Page', root); if (pg) pg.hidden = true;
      root.hidden = true;
    }
    H.classList.remove('rk99-on');
    syncSplitFab();
    if (!fromPop) removeChainFrom(STK.page);
    return true;
  }

  function syncSplitFab() { try { if (window.__rk906Split && typeof window.__rk906Split.sync === 'function') window.__rk906Split.sync(); } catch (e0) {} }
  function openPage() {
    ensureRoot();
    S.authorized = true; S.view = 'page';
    syncSplitFab();
    var lock = q('#rk99Lock', root); if (lock) lock.hidden = true;
    var pg = q('#rk99Page', root);
    pg.hidden = false;
    buildPage(pg);
    S.unlockedAt = now();
    try { paintOcrBadge(); } catch (eOcrB) {}
    fetchRouterStatus();
    return true;
  }

  function destroyPage() {
    S.busy = false; S.owner = null; S.assigneeCount = 0; S.msgs = []; S.pending = null; S.aiOpen = false; S.split = 0;
    S.voiceOn = false; try { if (S.rec) S.rec.stop(); } catch (e0) {}
    S.rec = null;
    var pg = q('#rk99Page', root); if (pg) { pg.hidden = true; pg.innerHTML = ''; }
    var md = q('#rk99AiModal', root); if (md) { md.hidden = true; md.innerHTML = ''; }
    stkDropQuiet(STK.ai); stkDropQuiet(STK.split);
  }

  /* ── 7. 관리자 페이지 뼈대 — 크게 채팅 + 아래 3버튼(음성·갤러리·카메라) ────── */
  function buildPage(pg) {
    pg.innerHTML =
      '<header id="rk99Hd">' +
        '<div class="rk99-hdrow">' +
          '<button type="button" class="rk99-hbtn" id="rk99Back" aria-label="관리자 실행 닫기"><svg class="rk99-hico"><use href="#rk99-ic-back"/></svg></button>' +
          '<div class="rk99-httl"><b>관리자 실행</b><em>대표 방장 제미나이 접수 · 담당 AI 분배</em></div>' +
          '<button type="button" class="rk99-hbtn rk99-splitbtn" id="rk99SplitBtn" aria-label="원터치 분할 — 1분할 전체 → 2분할 → 3분할" aria-pressed="false" title="원터치 분할"><svg class="rk99-hico"><use href="#rk99-ic-split"/></svg><i class="rk99-sbadge" id="rk99SplitN">1</i></button>' +
          '<button type="button" class="rk99-hbtn rk99-htxt" id="rk99TableBtn" aria-label="AI 장단점 표 보기"><svg class="rk99-hico"><use href="#rk99-ic-table"/></svg><span>AI 표</span></button>' +
          '<button type="button" class="rk99-hbtn rk99-htxt" id="rk99LockBtn" aria-label="관리자 잠그기">잠그기</button>' +
        '</div>' +
        '<div class="rk99-hdsub">' +
          '<span class="rk99-owner" id="rk99Owner">' + iconHtml('gemini') + '<span>담당: 대기 중</span></span>' +
          '<span class="rk99-stage">1단계 · 담당 자동 배정</span>' +
        '</div>' +
      '</header>' +
      '<div id="rk99Body" data-split="0">' +
      '<div id="rk99Main">' +
      '<main id="rk99Chat" aria-label="관리자 대화"><div class="rk99-wrap" id="rk99Wrap"></div></main>' +
      '<footer id="rk99Input">' +
        '<div class="rk99-inbox">' +
          '<div id="rk99Attach" hidden></div>' +
          '<div class="rk99-inwrap">' +
            '<form class="rk99-form" id="rk99Form" autocomplete="off">' +
              '<div class="rk99-inpill">' +
                '<input id="rk99Text" type="text" enterkeyhint="send" placeholder="관리자 명령을 적어 주세요" aria-label="관리자 명령 입력">' +
                '<button type="submit" id="rk99Send" aria-label="보내기"><svg class="rk99-hico"><use href="#rk99-ic-send"/></svg></button>' +
              '</div>' +
            '</form>' +
            '<div class="rk99-btns" role="group" aria-label="입력 도우미 — 음성 · 갤러리 · 카메라">' +
              '<button type="button" class="rk99-bbtn" id="rk99Voice" aria-pressed="false" aria-label="음성으로 말하기"><span class="rk99-bico"><svg class="rk99-logo"><use href="#rk99-ic-mic"/></svg></span><span>음성</span></button>' +
              '<button type="button" class="rk99-bbtn" id="rk99Gallery" aria-label="갤러리에서 사진 고르기"><span class="rk99-bico"><svg class="rk99-logo"><use href="#rk99-ic-gal"/></svg></span><span>갤러리</span></button>' +
              '<button type="button" class="rk99-bbtn" id="rk99Camera" aria-label="카메라로 사진 찍기"><span class="rk99-bico"><svg class="rk99-logo"><use href="#rk99-ic-cam"/></svg></span><span>카메라</span></button>' +
            '</div>' +
          '</div>' +
          '<input id="rk99GalleryFile" type="file" accept="image/*" hidden multiple>' +
          '<input id="rk99CameraFile" type="file" accept="image/*" capture="environment" hidden>' +
        '</div>' +
      '</footer></div>' +
      '<aside id="rk99PaneB" class="rk99-pane" aria-label="AI 담당표 분할 칸" hidden></aside>' +
      '<aside id="rk99PaneC" class="rk99-pane" aria-label="담당 현황 분할 칸" hidden></aside>' +
      '</div>';
    paintOwner();
    /* 첫 인사 — 대표 방장 */
    addMsg({
      who: 'host', ai: 'gemini', roleLabel: '대표 방장', name: AI.gemini.ko,
      text: '관리자 실행입니다. 하실 일을 말하거나 적어 주세요. 대표 방장이 받아서 알맞은 담당 AI 한 명에게 넘겨 드릴게요.',
      meta: null
    });
  }

  /* ── 8. 메시지 그리기 ───────────────────────────────────────────────────── */
  function chatWrap() { return q('#rk99Wrap', root); }
  function scrollChat() { try { var c = q('#rk99Chat', root); if (c) c.scrollTop = c.scrollHeight; } catch (e) {} }

  function badgeHtml(o) {
    var a = AI[o.ai] || {};
    var h = iconHtml(o.ai);
    h += '<b>' + esc(o.roleLabel || a.brandRole || '') + (o.name ? ' · ' + esc(o.name) : '') + '</b>';
    if (o.multi && o.multi.length > 1) {
      h += '<span class="rk99-multi" aria-label="함께 배정된 담당 아이콘">' + o.multi.map(function (k) { return iconHtml(k); }).join('') + '</span>';
    }
    if (o.count) h += '<span class="rk99-cnt">담당 ' + o.count + '명</span>';
    return '<div class="rk99-bdg">' + h + '</div>';
  }
  function metaHtml(meta) {
    if (!meta) return '';
    var cost = meta.free ? '0원 (무료 등급)' : '원화 집계 대기';
    return '<div class="rk99-meta">모델 ' + esc(meta.model) + ' · ' + esc(meta.sec) + '초 · ' + esc(cost) + '</div>';
  }
  function addMsg(o) {
    var w = chatWrap(); if (!w) return null;
    var el = document.createElement('div');
    el.className = 'rk99-msg ' + (o.who === 'user' ? 'user' : (o.who === 'host' ? 'host' : (o.who === 'handover' ? 'handover' : 'ai')));
    el.setAttribute('data-who', o.who || 'ai');
    if (o.ai) el.setAttribute('data-ai', o.ai);
    if (o.role) el.setAttribute('data-role', o.role);
    var h = '';
    if (o.who !== 'user') h += badgeHtml(o);
    h += '<div class="rk99-bub">' + esc(o.text || '').replace(/\n/g, '<br>');
    if (o.img) h += '<img class="rk99-uimg" src="' + esc(o.img.url) + '" alt="첨부한 사진 ' + esc(o.img.name || '') + '">';
    h += '</div>';
    if (o.who !== 'user') h += metaHtml(o.meta);
    el.innerHTML = h;
    w.appendChild(el);
    scrollChat();
    S.msgs.push({ who: o.who, ai: o.ai || '', role: o.role || '', text: o.text || '', meta: o.meta || null, img: o.img ? { name: o.img.name } : null });
    return el;
  }

  function paintOwner() {
    var el = q('#rk99Owner', root); if (!el) return;
    if (!S.owner) { el.innerHTML = iconHtml('gemini') + '<span>담당: 대기 중</span>'; return; }
    var d = roleDef(S.owner);
    var n = S.assigneeCount && S.assigneeCount > 1 ? S.assigneeCount : 1;
    var label = '담당: ' + n + '명 · ' + d.label + ' ' + (AI[d.ai] ? AI[d.ai].ko : '');
    el.innerHTML = iconHtml(d.ai) + '<span>' + esc(label) + '</span>';
  }

  /* ── 9. 묻기(ask) — 방장 접수 → 담당 1명(또는 역할 분담 시 2명) 답변 ──────── */
  function shortText(t, n) { t = clean(t); return t.length > (n || 90) ? t.slice(0, (n || 90) - 1) + '…' : t; }

  /* ── v928 (243) — 실호출 도우미: POST JSON + 타임아웃 ───────────────────── */
  function apiPost(path, payload, timeoutMs) {
    return new Promise(function (resolve) {
      var ctl = null, tm = 0, done = false;
      function fin(ok, status, j, why) {
        if (done) return; done = true; clearTimeout(tm);
        resolve({ ok: !!ok, status: status || 0, j: j || null, why: why || '' });
      }
      try {
        if (typeof AbortController === 'function') {
          ctl = new AbortController();
          tm = setTimeout(function () { try { ctl.abort(); } catch (e0) {} fin(false, 0, null, 'timeout'); }, timeoutMs || 32000);
        }
      } catch (e1) {}
      try {
        fetch(API + path, {
          method: 'POST', mode: 'cors', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          signal: ctl ? ctl.signal : undefined,
          body: JSON.stringify(payload || {})
        }).then(function (r) {
          return r.json()['catch'](function () { return null; }).then(function (j) { fin(r.ok, r.status, j, r.ok ? '' : ('http_' + r.status)); });
        })['catch'](function (e2) { fin(false, 0, null, 'net:' + String((e2 && (e2.name || e2.message)) || e2).slice(0, 24)); });
      } catch (e3) { fin(false, 0, null, 'ex'); }
    });
  }
  function paintOcrBadge() {
    try {
      var sub = root ? q('#rk99Hd .rk99-hdsub', root) : null; if (!sub) return;
      var el = id('rk99OcrBadge');
      if (!el) { el = document.createElement('span'); el.id = 'rk99OcrBadge'; el.className = 'rk99-ocrbadge'; sub.insertBefore(el, sub.querySelector('.rk99-stage') || null); }
      var u = S.ocr && S.ocr.usage;
      if (u && u.used != null && u.cap != null) {
        var cap = Number(u.cap) || 95, used = Number(u.used) || 0;
        var rem = Math.max(0, cap - used);
        el.textContent = '🔎 OCR 남음 ' + rem + '/' + cap;
        el.setAttribute('data-used', String(used)); el.setAttribute('data-cap', String(cap));
        el.setAttribute('title', 'CLOVA OCR 월 무료 ' + (u.freeTierMonthly || 100) + '회 중 ' + used + '회 사용 · 안전 상한 ' + cap + '회(초과 과금 0원)');
      } else {
        el.textContent = '🔎 OCR 월 무료 95/100';
        el.setAttribute('title', 'CLOVA OCR 월 무료 100회 중 95회 안전 상한(초과 과금 0원)');
      }
    } catch (e0) {}
  }
  function callOcr(img) {
    if (!S.ocr) S.ocr = { calls: 0, ok: 0, fail: 0, last: null, usage: null };
    S.ocr.calls++;
    var payload = { image: img.url || '', dataUrl: img.url || '', name: img.name || '', lang: 'ko' };
    return apiPost('/api/ocr', payload, 40000).then(function (r) {
      var j = r.j || {};
      if (j && j.usage) { S.ocr.usage = j.usage; paintOcrBadge(); }
      if (r.ok && j.ok && typeof j.text === 'string') {
        S.ocr.ok++;
        S.ocr.last = { ok: true, chars: j.text.length, at: now(), usage: j.usage || null };
        return { ok: true, text: j.text, usage: j.usage || null, lines: j.lines || null };
      }
      var code = String(j.error || r.why || 'fail');
      if (j && j.used != null && j.cap != null) {
        S.ocr.usage = { used: j.used, cap: j.cap, remainingFree: j.remainingFree, freeTierMonthly: j.freeTierMonthly || 100 };
        paintOcrBadge();
      }
      S.ocr.fail++;
      S.ocr.last = { ok: false, code: code, at: now() };
      return { ok: false, code: code, message: String(j.message || ''), usage: S.ocr.usage || null };
    });
  }
  function addAiErrRow(text, why) {
    var el = addMsg({ who: 'ai', ai: (S.owner && roleDef(S.owner) ? roleDef(S.owner).ai : 'gemini'),
      role: (S.owner || 'consult'), roleLabel: (S.owner ? roleDef(S.owner).label : CONSULT.label),
      name: '레키', text: '지금 AI 서버에 연결하지 못했어요. 잠시 뒤 다시 보내 주세요.',
      meta: { model: '연결 실패', sec: '0.00', free: true } });
    try {
      if (S.msgs.length) S.msgs[S.msgs.length - 1].err = true;
      el.setAttribute('data-rk99-error', '1'); el.setAttribute('data-rk99-why', String(why || ''));
      var bub = el.querySelector('.rk99-bub');
      if (bub) {
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'rk928-retry'; btn.textContent = '↻ 다시 보내기';
        btn.setAttribute('aria-label', '관리자 AI 서버에 다시 보내기');
        btn.addEventListener('click', function (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
          try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e1) {}
          ask(text, { via: 'text', retry: true });
        });
        bub.appendChild(document.createTextNode(' ')); bub.appendChild(btn);
      }
    } catch (e2) {}
    return el;
  }

  /* ── 9. 묻기(ask) — v928: 실제 OCR(/api/ocr) + 실제 멀티 AI 방장(/api/chat mode:admin) ──
     · 시연 문구(역할 소개·샘플 답변) 절대 금지. 실서버가 답한 글만 말풍선에 올린다.
     · 실서버가 닿지 않을 때만 솔직한 안내 1줄 + «↻ 다시 보내기» 버튼 */
  function shortText(t, n) { t = clean(t); return t.length > (n || 90) ? t.slice(0, (n || 90) - 1) + '…' : t; }

  function ask(rawText, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (!S.open || !S.authorized) { resolve({ ok: false, reason: 'locked' }); return; }
      if (S.busy) { resolve({ ok: false, reason: 'busy' }); return; }
      /* v930 (244) — “ㅇ” 승인 안전장치: 결제·외부 발송·영구 삭제·실서버 배포는 승인 카드 먼저(승인 전 서버 요청 0건) */
      if (window.__rk244Admin244 && typeof window.__rk244Admin244.gate === 'function') {
        var g244 = window.__rk244Admin244.gate(rawText, opts);
        if (g244 && g244.blocked) { resolve({ ok: true, pendingApproval: true, gate: g244 }); return; }
        if (g244 && g244.approval) { opts = Object.assign({}, opts, { approval: g244.approval }); }
      }
      var text = clean(rawText);
      var img = opts.img || S.pending || null;
      if (!text && !img) { resolve({ ok: false, reason: 'empty' }); return; }
      if (!text) text = '이 사진을 확인해 주세요';
      S.busy = true; S.asks++;
      S.pending = null; paintAttach();
      var t0 = now();
      if (!opts.retry) addMsg({ who: 'user', text: text, img: img, via: opts.via || 'text' });
      var route = parseRoute(text, !!img);
      S.lastRoute = route;
      S.assigneeCount = route.count;
      var req = buildWorkerRequest(text, route, img);
      /* v930 (244) — 승인 기록 + 레키 업무 지식 묶음(공개 규칙 요약)을 요청에 함께 보낸다 */
      if (opts && opts.approval) req.approval = opts.approval;
      try { if (window.__rk244Admin244 && typeof window.__rk244Admin244.kbForRequest === 'function') { var kb244 = window.__rk244Admin244.kbForRequest(); if (kb244) req.kb = kb244; } } catch (eKb244) {}
      S.lastRequest = req;
      var typing = addMsg({ who: 'host', ai: 'gemini', roleLabel: '대표 방장', name: AI.gemini.ko, count: route.count, text: '생각 중…' });
      if (typing) { typing.classList.add('rk99-typing-row'); try { S.msgs.pop(); } catch (eT0) {} }

      var pOcr = (img && img.url) ? callOcr(img) : Promise.resolve(null);
      pOcr.then(function (ocr) {
        if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
        if (!S.open || !S.authorized) { S.busy = false; resolve({ ok: false, reason: 'closed' }); return null; }
        if (ocr) {
          if (ocr.ok) {
            S.lastOcr = { ok: true, text: ocr.text, usage: ocr.usage || null, at: now() };
            addMsg({ who: 'ai', ai: 'clova', role: 'ocr', roleLabel: '사진 판독 담당', name: AI.clova.ko,
              text: '사진에서 글자를 읽었어요.\n' + (ocr.text || '(읽힌 글자 없음)'),
              meta: { model: 'CLOVA OCR', sec: ((now() - t0) / 1000).toFixed(2), free: true } });
            req.ocrText = ocr.text;
            var lastM = S.msgs[S.msgs.length - 1]; if (lastM) lastM.ocr = true;
          } else {
            S.lastOcr = { ok: false, code: ocr.code, at: now() };
            var msgO = (ocr.code === 'free_tier_cap_reached')
              ? (ocr.message || ('이번 달 무료 OCR 안전 상한(' + ((S.ocr.usage && S.ocr.usage.cap) || 95) + '회)에 도달해 호출을 막았어요. 유료 과금은 0원이에요.'))
              : ('사진 글자 읽기(OCR)에 실패했어요 · ' + ocr.code);
            addMsg({ who: 'ai', ai: 'clova', role: 'ocr', roleLabel: '사진 판독 담당', name: AI.clova.ko, text: msgO,
              meta: { model: 'CLOVA OCR', sec: ((now() - t0) / 1000).toFixed(2), free: true } });
            var lastO = S.msgs[S.msgs.length - 1]; if (lastO) lastO.ocr = true;
          }
        }
        return apiPost('/api/chat', Object.assign({}, req, { query: req.query || text, ocrText: req.ocrText || '' }), 45000);
      }).then(function (r) {
        if (!r) return;
        if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
        S.busy = false;
        if (!S.open || !S.authorized) { resolve({ ok: false, reason: 'closed' }); return; }
        var j = r.j || {};
        var reply = (typeof j.reply === 'string') ? j.reply.trim() : '';
        S.chatNet.calls++;
        if (!r.ok || !reply || j.fallback === true) {
          S.chatNet.fail++;
          var why = r.why || (j.fallback === true ? ('fallback:' + String(j.reason || '')) : 'empty');
          S.chatNet.last = { ok: false, status: r.status, why: why, at: now() };
          addAiErrRow(text, why);
          resolve({ ok: false, reason: 'ai_unreachable' });
          return;
        }
        S.chatNet.ok++;
        S.chatNet.last = { ok: true, status: r.status, model: j.model || '', at: now() };
        var rd = route.ais[0] || { role: 'consult', label: CONSULT.label, ai: 'gemini', name: AI.gemini.ko };
        S.owner = route.keys[0];
        paintOwner();
        var el = addMsg({ who: 'ai', ai: rd.ai, role: rd.role, roleLabel: rd.label, name: rd.name, text: reply,
          meta: { model: j.model || (AI[rd.ai] ? AI[rd.ai].modelName : rd.label), sec: ((now() - t0) / 1000).toFixed(2), free: false } });
        try { if (el) el.setAttribute('data-rk99-live', '1'); } catch (eL0) {}
        S.lastReply = { route: route, at: now(), live: true };
        resolve({ ok: true, route: route });
      });
    });
  }

  /* ── 10. Worker 2단계 요청 형식(준비만 · 지금은 보내지 않는다) ─────────────── */
  function buildWorkerRequest(text, route, img) {
    route = route || parseRoute(text, !!img);
    var p = adminPass();
    var hist = S.msgs.filter(function (m) { return (m.who === 'user' || m.who === 'ai') && !m.err && !m.ocr; }).slice(-12).map(function (m) {
      return { role: m.who === 'user' ? 'user' : 'assistant', content: m.text };
    });
    if (hist.length && hist[hist.length - 1].role === 'user' && hist[hist.length - 1].content === clean(text)) hist.pop();
    hist.push({ role: 'user', content: clean(text) });
    return {
      mode: 'admin',
      query: clean(text),
      history: hist.slice(0, -1),
      sid: 'rk99-admin',
      domain: 'admin-exec',
      role: route.keys[0],
      roles: route.keys.slice(),
      roleLabel: roleDef(route.keys[0]).label,
      ai: route.ais.map(function (x) { return x.ai; }),
      model: route.ais[0] ? route.ais[0].model : AI.gemini.model,
      assigneeCount: route.count,
      messages: hist,
      hasImage: !!img,
      adminKey: (isAdmin() ? p : ''),
      stream: false
    };
  }
  function fetchRouterStatus() {
    try {
      fetch(API + '/api/ai-router-status', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !j.ok) { S.router = null; return; }
          S.router = {
            routerEnabled: !!j.routerEnabled,
            orchestrator: (j.orchestrator && (j.orchestrator.label || j.orchestrator.id)) || 'Gemini Flash',
            chat: (j.kinds && j.kinds.chat && j.kinds.chat.active) || [],
            version: j.version || ''
          };
          paintRouterLine();
        })['catch'](function () { S.router = null; });
    } catch (e) {}
  }
  function routerLineText() {
    if (!S.router) return '라우터 상태: 서버 확인 대기 (2단계 연결 후 표시)';
    return '라우터 ' + (S.router.routerEnabled ? 'ON' : 'OFF') + ' · 방장 ' + S.router.orchestrator
      + (S.router.chat && S.router.chat.length ? ' · 대화 ' + S.router.chat.join(', ') : '');
  }
  function paintRouterLine() {
    var el = q('#rk99AiRouter', root); if (el) el.textContent = routerLineText();
  }

  /* ── 11. AI 장단점 표 모달 ───────────────────────────────────────────────── */
  function aiRowHtml(r) {
    var a = r.ai ? AI[r.ai] : null;
    var ico;
    if (a && a.ic) ico = '<span class="rk99-bico"><svg class="rk99-logo" aria-hidden="true"><use href="#' + a.ic + '"/></svg></span>';
    else ico = '<span class="rk99-bico rk99-mono" style="background:' + esc(r.color || '#64748b') + ';color:' + esc(r.tc || '#fff') + '" aria-hidden="true">' + esc(r.mono || '?') + '</span>';
    return '<div class="rk99-airow" data-n="' + r.n + '" data-ai="' + esc(r.ai || '') + '">' +
      '<span class="rk99-air-ico">' + ico + '</span>' +
      '<div class="rk99-air-nm"><b>' + r.n + '. ' + esc(r.name) + '</b><span>' + esc(r.en) + '</span></div>' +
      '<span class="rk99-air-st"><i class="rk99-tag ' + r.st + '">' + esc(ST_LABEL[r.st]) + '</i></span>' +
      '<span class="rk99-air-f rk99-air-does"><em>기본</em>' + esc(r.does) + '</span>' +
      '<span class="rk99-air-f rk99-air-app"><em>담당</em>' + esc(r.app) + '</span>' +
      '<span class="rk99-air-f rk99-air-good"><em>장점</em>' + esc(r.good) + '</span>' +
      '<span class="rk99-air-f rk99-air-bad"><em>단점</em>' + esc(r.bad) + '</span>' +
      '</div>';
  }
  function aiTableHtml() {
    var counts = {}; TABLE.forEach(function (r) { counts[r.st] = (counts[r.st] || 0) + 1; });
    var legend = Object.keys(ST_LABEL).map(function (k) { return '<span class="rk99-tag ' + k + '">' + esc(ST_LABEL[k]) + ' ' + (counts[k] || 0) + '</span>'; }).join('');
    var groups = [], seen = {};
    TABLE.forEach(function (r) { if (!seen[r.g]) { seen[r.g] = 1; groups.push({ g: r.g, rows: [] }); } groups[groups.length - 1].rows.push(r); });
    var body = groups.map(function (gr) {
      return '<div class="rk99-am-grp">' + esc(gr.g) + ' <span>' + gr.rows.length + '종</span></div>' + gr.rows.map(aiRowHtml).join('');
    }).join('');
    return '<div class="rk99-am-card">' +
      '<header class="rk99-am-hd">' +
        '<div class="rk99-am-tt"><b>AI 장단점 표</b><em>전체 40종 · 잘하는 것·우리 앱 담당·장점·단점</em></div>' +
        '<button type="button" class="rk99-ambtn" id="rk99AiClose" aria-label="AI 장단점 표 닫기"><svg class="rk99-hico"><use href="#rk99-ic-x"/></svg></button>' +
      '</header>' +
      '<div class="rk99-am-scroll" id="rk99AiList">' +
        '<div class="rk99-am-legend">' + legend + '</div>' +
        '<div class="rk99-am-router" id="rk99AiRouter">' + esc(routerLineText()) + '</div>' +
        body +
      '</div>' +
      '</div>';
  }
  function openAiTable() {
    if (!S.open || !S.authorized) return false;
    var md = q('#rk99AiModal', root); if (!md) return false;
    md.innerHTML = aiTableHtml();
    md.hidden = false;
    S.aiOpen = true;
    stkPush(STK.ai, function () { closeAiTable(true); });
    pulse(8);
    return true;
  }
  function closeAiTable(fromPop) {
    var md = root ? q('#rk99AiModal', root) : null;
    if (!md || md.hidden) { S.aiOpen = false; if (!fromPop) stkRemove(STK.ai); return false; }
    md.hidden = true; md.innerHTML = '';
    S.aiOpen = false;
    if (!fromPop) stkRemove(STK.ai);
    return true;
  }

  /* ── 11b. 원터치 분할 — 100% 전체(1) → 2분할(대화|AI 표) → 3분할(+담당·상태) → 100% ── */
  function paneTableHtml() {
    var groups = [], seen = {};
    TABLE.forEach(function (r) { if (!seen[r.g]) { seen[r.g] = 1; groups.push({ g: r.g, rows: [] }); } groups[groups.length - 1].rows.push(r); });
    return '<div class="rk99-pnhd"><b>AI 장단점 표</b><span>40종</span></div>' +
      '<div class="rk99-pnscroll" id="rk99PaneBList">' +
      groups.map(function (gr) {
        return '<div class="rk99-am-grp">' + esc(gr.g) + ' <span>' + gr.rows.length + '종</span></div>' +
          gr.rows.map(function (r) { return aiRowHtml(r).replace('class="rk99-airow"', 'class="rk99-airow is-compact"'); }).join('');
      }).join('') + '</div>';
  }
  function paneStatusHtml() {
    var host = S.owner ? roleDef(S.owner) : null;
    var rows = S.msgs.filter(function (m) { return m.who === 'host' || m.who === 'handover' || m.who === 'ai'; }).slice(-7).map(function (m) {
      var a = AI[m.ai] || {};
      return '<li class="rk99-strow">' + iconHtml(m.ai) + '<span><b>' + esc((m.role ? roleDef(m.role).label : (m.who === 'host' ? '대표 방장' : '')) + ' · ' + (a.ko || '')) + '</b><i>' + esc(shortText(m.text, 46)) + '</i></span></li>';
    }).join('');
    return '<div class="rk99-pnhd"><b>담당 현황</b><span>담당 ' + (S.assigneeCount || (S.owner ? 1 : 0)) + '명</span></div>' +
      '<div class="rk99-pnscroll">' +
        '<div class="rk99-stcard">' + (host ? iconHtml(host.ai) : iconHtml('gemini')) +
          '<span><b>' + (host ? esc(host.label + ' ' + AI[host.ai].ko) : '아직 배정 전') + '</b><i>' + (S.owner ? '지금 담당 · 한 명이 처리' : '대표 방장이 접수 후 한 명에게 넘겨요') + '</i></span></div>' +
        '<div class="rk99-strouter">' + esc(routerLineText()) + '</div>' +
        '<div class="rk99-sttl">최근 배정 ' + (rows ? '· ' + Math.min(7, S.msgs.length) + '줄' : '없음') + '</div>' +
        (rows ? '<ul class="rk99-stlist">' + rows + '</ul>' : '') +
      '</div>';
  }
  function paintSplit() {
    var body = q('#rk99Body', root); if (!body) return;
    var pb = q('#rk99PaneB', root), pc = q('#rk99PaneC', root);
    var btn = q('#rk99SplitBtn', root), nEl = q('#rk99SplitN', root);
    var st = S.split || 0;
    body.setAttribute('data-split', String(st));
    if (pb) {
      if (st >= 1) { pb.hidden = false; if (!pb.getAttribute('data-built') || st === 1) { pb.innerHTML = paneTableHtml(); pb.setAttribute('data-built', '1'); } }
      else { pb.hidden = true; pb.removeAttribute('data-built'); pb.innerHTML = ''; }
    }
    if (pc) {
      if (st >= 2) { pc.hidden = false; pc.innerHTML = paneStatusHtml(); }
      else { pc.hidden = true; pc.innerHTML = ''; }
    }
    if (btn) btn.setAttribute('aria-pressed', st > 0 ? 'true' : 'false');
    if (nEl) nEl.textContent = String(st + 1);
    try { window.__rk99SplitState = { stage: st, split: st + 1, at: now() }; } catch (e0) {}
  }
  function setSplit(stage, fromPop) {
    if (!S.open || !S.authorized) return false;
    stage = Math.max(0, Math.min(2, Number(stage) || 0));
    var prev = S.split || 0;
    S.split = stage;
    if (stage > 0 && prev === 0) { stkPush(STK.split, function () { setSplit(0, true); }); }
    else if (stage === 0 && prev > 0 && !fromPop) { stkRemove(STK.split); }
    paintSplit();
    return true;
  }
  function advanceSplit() {
    var cur = S.split || 0;
    return setSplit(cur >= 2 ? 0 : cur + 1, false);
  }

  /* ── 12. 음성 · 갤러리 · 카메라 ─────────────────────────────────────────── */
  function paintVoice() {
    var b = q('#rk99Voice', root); if (!b) return;
    b.setAttribute('aria-pressed', S.voiceOn ? 'true' : 'false');
    b.classList.toggle('is-on', S.voiceOn);
    var sp = q('span:last-child', b); if (sp) sp.textContent = S.voiceOn ? '듣는 중' : '음성';
  }
  function toggleVoice() {
    if (S.voiceOn) {
      S.voiceOn = false;
      try { if (S.rec) S.rec.stop(); } catch (e0) {}
      S.rec = null; paintVoice(); return;
    }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('이 브라우저에서는 음성 인식을 쓸 수 없어요. 글로 적어 주세요.'); S.voiceOn = false; paintVoice(); return; }
    try {
      var rec = new SR();
      rec.lang = 'ko-KR'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
      var got = false;
      rec.onresult = function (ev) {
        var t = '';
        try { for (var i = ev.resultIndex || 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; } catch (eR) {}
        got = true; S.voiceOn = false; S.rec = null; paintVoice();
        t = clean(t);
        if (t) ask(t, { via: 'voice' });
      };
      rec.onerror = function () { S.voiceOn = false; S.rec = null; paintVoice(); };
      rec.onend = function () { if (!got) { S.voiceOn = false; S.rec = null; paintVoice(); } };
      S.rec = rec; S.voiceOn = true; paintVoice();
      rec.start();
    } catch (e1) { S.voiceOn = false; S.rec = null; paintVoice(); }
  }
  function simulateVoice(text) {
    if (!S.open || !S.authorized) return Promise.resolve({ ok: false, reason: 'locked' });
    return ask(clean(text), { via: 'voice' });
  }
  function toast(msg) {
    try { if (typeof window.setToast === 'function') { window.setToast(msg); return; } } catch (e0) {}
    try { if (window.__rk71Chat && typeof window.__rk71Chat.toast === 'function') { window.__rk71Chat.toast(msg); return; } } catch (e1) {}
    var el = q('#rk99Toast', root);
    if (!el) {
      el = document.createElement('div'); el.id = 'rk99Toast'; el.className = 'rk99-toast';
      root.appendChild(el);
    }
    el.textContent = msg; el.hidden = false;
    clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, 2400);
  }
  function acceptFile(file, source) {
    if (!file) return;
    var name = file.name || (source === 'camera' ? '카메라 사진' : '갤러리 사진');
    if (file.size && file.size > 12 * 1024 * 1024) { toast('사진이 너무 커요(12MB 이하).'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      S.pending = { name: name, url: String(fr.result || ''), kind: source };
      paintAttach();
      try { var inp = q('#rk99Text', root); if (inp) inp.focus({ preventScroll: true }); } catch (e0) {}
    };
    fr.onerror = function () { toast('사진을 읽지 못했어요.'); };
    fr.readAsDataURL(file);
  }
  function simulateFile(name, dataUrl, source) {
    if (!S.open || !S.authorized) return false;
    S.pending = { name: name || '사진.jpg', url: dataUrl || 'data:image/png;base64,', kind: source || 'gallery' };
    paintAttach(); return true;
  }
  function paintAttach() {
    var el = q('#rk99Attach', root); if (!el) return;
    if (!S.pending) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<img src="' + esc(S.pending.url) + '" alt="첨부 사진 미리보기">' +
      '<span class="rk99-an">' + esc(S.pending.name) + ' · 보내기를 누르면 함께 전송돼요</span>' +
      '<button type="button" id="rk99AttachX" aria-label="첨부 사진 빼기"><svg class="rk99-hico"><use href="#rk99-ic-x"/></svg></button>';
  }

  /* ── 13. 이벤트 ─────────────────────────────────────────────────────────── */
  function onRootClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk99Back')) { e.preventDefault(); pulse(8); closeRoot(false); return; }
    if (t.closest('#rk99LockBtn')) { e.preventDefault(); pulse(8); lockNow(); return; }
    if (t.closest('#rk99TableBtn')) { e.preventDefault(); openAiTable(); return; }
    if (t.closest('#rk99SplitBtn')) { e.preventDefault(); pulse(8); advanceSplit(); return; }
    if (t.closest('#rk99PaneBack')) { e.preventDefault(); pulse(8); setSplit(0, false); return; }
    if (t.closest('#rk99AiClose') || t === q('#rk99AiModal', root)) { e.preventDefault(); pulse(8); closeAiTable(false); return; }
    if (t.closest('#rk99Voice')) { e.preventDefault(); pulse(8); toggleVoice(); return; }
    if (t.closest('#rk99Gallery')) { e.preventDefault(); pulse(8); var g = q('#rk99GalleryFile', root); if (g) { try { g.click(); } catch (e0) {} } return; }
    if (t.closest('#rk99Camera')) { e.preventDefault(); pulse(8); var c = q('#rk99CameraFile', root); if (c) { try { c.click(); } catch (e1) {} } return; }
    if (t.closest('#rk99AttachX')) { e.preventDefault(); pulse(8); S.pending = null; paintAttach(); return; }
  }
  function onRootChange(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'rk99GalleryFile') { if (t.files && t.files.length) acceptFile(t.files[0], 'gallery'); try { t.value = ''; } catch (e0) {} return; }
    if (t.id === 'rk99CameraFile') { if (t.files && t.files.length) acceptFile(t.files[0], 'camera'); try { t.value = ''; } catch (e1) {} return; }
  }
  function onRootInput(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'rk99Pin') {
      var d = digits(t.value).slice(0, 4);
      if (t.value !== d) t.value = d;
      if (q('#rk99LockErr', root) && !q('#rk99LockErr', root).hidden) showLockMsg('');
    }
  }
  function onRootSubmit(e) {
    e.preventDefault();
    var t = e.target;
    if (t && t.id === 'rk99Form') {
      var inp = q('#rk99Text', root);
      var v = inp ? inp.value : '';
      if (!clean(v) && !S.pending) { if (inp) try { inp.focus(); } catch (e0) {} return; }
      if (inp) inp.value = '';
      pulse(8);
      ask(v, { via: 'text' });
    }
  }

  /* ── 14. 홈 가로 메뉴 띠에 «🔐 관리자 실행» 버튼 신설 (기존 메뉴 그대로) ──── */
  function injectEntry() {
    var track = id('marqueeTrack'); if (!track) return 0;
    var sets = qa('.tr-mq-set', track);
    if (!sets.length) return 0;
    var made = 0;
    sets.forEach(function (set) {
      if (set.querySelector('[data-rk99-entry]')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tr-mqf rk99-mq-entry';
      b.setAttribute('data-rk99-entry', '1');
      b.setAttribute('aria-label', '관리자 실행 — 비밀번호로 들어가는 관리자 전용 실행 페이지');
      b.innerHTML = '<span class="tr-fico tr-fico-sm rk99-mq-ico" aria-hidden="true"><svg class="rk99-logo"><use href="#rk99-ic-lock"/></svg></span><b>관리자 실행</b>';
      var adm = set.querySelector('.tr-mqf-adm');
      if (adm && adm.nextSibling) set.insertBefore(b, adm.nextSibling);
      else set.appendChild(b);
      made++;
    });
    return made;
  }
  function watchMarquee() {
    injectEntry();
    var track = id('marqueeTrack');
    if (!track || !window.MutationObserver) return;
    try {
      var mo = new MutationObserver(function () { injectEntry(); });
      mo.observe(track, { childList: true });
      window.__rk99MarqueeObserver = mo;
    } catch (e) {}
    setTimeout(injectEntry, 400);
    setTimeout(injectEntry, 1500);
  }
  /* marquee 버튼 클릭(캡처) — talk-mode 의 마퀴 클릭 처리보다 먼저 잡는다 */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-rk99-entry]') : null;
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    try { if (window.__talk && window.__talk.state && window.__talk.state.rec) window.__talk.stopRec && window.__talk.stopRec('cancel'); } catch (e0) {}
    try { if (window.__talk && window.__talk.state && window.__talk.state.speaking && window.__talk.stopSpeak) window.__talk.stopSpeak(false); } catch (e1) {}
    try { window.__rk99EntryClicks = (window.__rk99EntryClicks || 0) + 1; } catch (e2) {}
    open();
  }, true);

  /* ── 15. 바깥에 내놓는 API ──────────────────────────────────────────────── */
  function state() {
    return {
      open: S.open, authorized: S.authorized, view: S.view, busy: S.busy,
      owner: S.owner, assigneeCount: S.assigneeCount, ownerLabel: S.owner ? roleDef(S.owner).label : '',
      msgs: S.msgs.length, asks: S.asks, opens: S.opens, voiceOn: S.voiceOn,
      pending: S.pending ? S.pending.name : '', aiOpen: S.aiOpen, split: S.split,
      pageBuilt: !!(root && q('#rk99Page', root) && q('#rk99Page', root).innerHTML),
      router: S.router, lastRoute: S.lastRoute, lastRequest: S.lastRequest,
      ocr: JSON.parse(JSON.stringify(S.ocr || {})), chatNet: JSON.parse(JSON.stringify(S.chatNet || {})), lastOcr: S.lastOcr ? JSON.parse(JSON.stringify(S.lastOcr)) : null,
      activeStack: (function () { var st = stk(); return st ? st.map(function (x) { return x.key; }) : []; })()
    };
  }

  window.__rk906Admin = {
    version: VER,
    AI: AI, AI_TABLE: TABLE, ROLE_DEFS: ROLE_DEFS,
    isAdmin: isAdmin,
    open: open, close: function () { return closeRoot(false); },
    unlock: function (pin) { var r = unlockWithPin(pin); if (r.ok && S.open) openPage(); return r; },
    unlockWithPin: unlockWithPin,
    lock: lockNow,
    state: state,
    ask: ask, simulateVoice: simulateVoice, simulateFile: simulateFile,
    parseRoute: parseRoute, routeOf: function (t, img) { return parseRoute(t, !!img); },
    openAiTable: openAiTable, closeAiTable: function () { return closeAiTable(false); },
    split: advanceSplit, setSplit: function (n) { return setSplit(n, false); },
    buildWorkerRequest: function (t, img) { return buildWorkerRequest(clean(t), null, img); },
    entryCount: function () { return qa('[data-rk99-entry]').length; },
    entryFab: function () { return id('rk99EntryFab'); },
    _S: S
  };

  /* ── 16. 시작 ───────────────────────────────────────────────────────────── */
  /* 홈처럼 가로 메뉴 띠(#menuMarquee)가 숨는 화면에서도 «관리자 실행»에 닿게 — 화면 오른쪽 48px 플로팅 버튼 */
  function ensureEntryFab() {
    var b = id('rk99EntryFab');
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'rk99EntryFab'; b.className = 'rk99-entryfab';
    b.setAttribute('aria-label', '관리자 실행 — 비밀번호로 들어가는 관리자 전용 실행 페이지');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.4" width="14" height="10.2" rx="2.6" fill="#fff"/><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { window.__rk99EntryClicks = (window.__rk99EntryClicks || 0) + 1; } catch (e0) {} open(); });
    return b;
  }
  function boot() {
    try { ensureRoot(); } catch (e) {}
    try { ensureEntryFab(); } catch (e2) {}
    watchMarquee();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(watchMarquee, 2200);
})();
