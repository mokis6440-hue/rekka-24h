/*! rk-camrekki-v884.js — 📸 LIVE · 만능 카메라 «102b — 하단 정중앙 56px 원형 레키 + 이중 대비 파동 링 + 최신형 SVG 아이콘 4종» (로컬 미리보기 전용)
 *  · 평소(음성 OFF): #rkCamRekki 완전 숨김 → 기존 카메라 화면 그대로.
 *  · [음성] ON(계속 말로 · 마이크 듣는 중)일 때만 하단 정중앙 56×56px 원형 레키 «혼자» + 이중 대비 파동 링.
 *      실제 음성 상태 판정: window.__talkCam.getCont() · window.__talkCamCont · #ctCam.is-cont ·
 *      #rk860zVoice[aria-pressed/is-on] · #ctCamVoice[aria-pressed/is-cont] → html[data-rk-camrekki-voice="1"] 노출.
 *  · 자산은 홈 입력창 원형 레키(#rk860vRekki)와 동일 — rekki-mascot/rekki_hair_official.webp(폴백) + rekki-mascot/01_wave_greet.webm(투명 알파).
 *  · 하단 4버튼(갤러리·촬영·음성·메뉴)은 기존 버튼/위치/동작 그대로 두고, 안쪽 아이콘만 rk-camnext-v883 의
 *    최신형 SVG 4종(rk-cam-gal · rk-cam-shutter · rk-ic-wave · rk-cam-menu)으로 교체한다.
 *  · 커밋·푸시·배포 없음. 썸네일 트레이·메뉴·결과 시트·오류 카드가 뜨면 스스로 숨는다(겹침 0).
 */
(function () {
  'use strict';
  if (window.__rkCamRekkiOnly) return;

  var V = '884b';
  var H = document.documentElement;
  var REKKI_PNG = 'assets/rekki-mascot/rekki_hair_official.webp?v=860w';
  var REKKI_WEBM = 'assets/rekki-mascot/01_wave_greet.webm?v=860w';
  /* rk-camnext-v883 에서 «최신형 아이콘 4종 + 그라디언트 정의»만 추출한 스프라이트 */
  var SPRITE = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"0\" height=\"0\" style=\"position:absolute;overflow:hidden\" aria-hidden=\"true\"><defs>\n<linearGradient id=\"wave-aur\" x1=\"8\" y1=\"6\" x2=\"40\" y2=\"42\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#4fd8e6\"/><stop offset=\".48\" stop-color=\"#0aa6c2\"/><stop offset=\"1\" stop-color=\"#0a6f8c\"/>\n</linearGradient>\n<linearGradient id=\"wave-aur2\" x1=\"40\" y1=\"8\" x2=\"8\" y2=\"40\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#6fdce8\"/><stop offset=\".5\" stop-color=\"#16aec4\"/><stop offset=\"1\" stop-color=\"#0c5f78\"/>\n</linearGradient>\n<linearGradient id=\"wave-bg\" x1=\"8\" y1=\"4\" x2=\"40\" y2=\"44\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".93\"/>\n  <stop offset=\".5\" stop-color=\"#e8f9fc\" stop-opacity=\".93\"/>\n  <stop offset=\"1\" stop-color=\"#bceaf3\" stop-opacity=\".9\"/>\n</linearGradient>\n<linearGradient id=\"wave-bgst\" x1=\"4\" y1=\"4\" x2=\"44\" y2=\"44\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#3fb9cf\"/>\n  <stop offset=\".5\" stop-color=\"#3fb9cf\"/>\n  <stop offset=\"1\" stop-color=\"#1e8fa8\"/>\n</linearGradient>\n<linearGradient id=\"wave-cham\" x1=\"31\" y1=\"3\" x2=\"45\" y2=\"17\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#6fdcf0\"/><stop offset=\".55\" stop-color=\"#12a8c4\"/><stop offset=\"1\" stop-color=\"#0a6f8c\"/>\n</linearGradient>\n<radialGradient id=\"wave-core\" cx=\"23.4\" cy=\"23.6\" r=\"3\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#ffffff\"/>\n  <stop offset=\".5\" stop-color=\"#45e6e6\"/>\n  <stop offset=\"1\" stop-color=\"#0e7490\"/>\n</radialGradient>\n<linearGradient id=\"wave-drop\" x1=\"12\" y1=\"8\" x2=\"19\" y2=\"16\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#c2fbf8\"/><stop offset=\"1\" stop-color=\"#0e9fb8\"/>\n</linearGradient>\n<radialGradient id=\"wave-orb\" cx=\"21.2\" cy=\"21.2\" r=\"9\" gradientUnits=\"userSpaceOnUse\">\n  <stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".98\"/>\n  <stop offset=\".5\" stop-color=\"#d2f6ff\" stop-opacity=\".9\"/>\n  <stop offset=\"1\" stop-color=\"#7fd8ee\" stop-opacity=\".58\"/>\n</radialGradient>\n<linearGradient id=\"cgal-bg\" x1=\"8\" y1=\"4\" x2=\"40\" y2=\"44\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".94\"/><stop offset=\".5\" stop-color=\"#e6fbf3\" stop-opacity=\".93\"/><stop offset=\"1\" stop-color=\"#d3e9ff\" stop-opacity=\".9\"/></linearGradient>\n<linearGradient id=\"cgal-bgst\" x1=\"4\" y1=\"4\" x2=\"44\" y2=\"44\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#34d399\"/><stop offset=\".5\" stop-color=\"#22b8d9\"/><stop offset=\"1\" stop-color=\"#1d6fd6\"/></linearGradient>\n<linearGradient id=\"cgal-cham\" x1=\"31\" y1=\"3\" x2=\"45\" y2=\"17\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#6ee7b7\"/><stop offset=\".55\" stop-color=\"#22d3ee\"/><stop offset=\"1\" stop-color=\"#3b82f6\"/></linearGradient>\n<linearGradient id=\"cgal-cardA\" x1=\"6\" y1=\"18\" x2=\"22\" y2=\"36\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#34d399\"/><stop offset=\"1\" stop-color=\"#0ea5e9\"/></linearGradient>\n<linearGradient id=\"cgal-cardB\" x1=\"26\" y1=\"18\" x2=\"42\" y2=\"36\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#22d3ee\"/><stop offset=\"1\" stop-color=\"#3b82f6\"/></linearGradient>\n<linearGradient id=\"cgal-white\" x1=\"14\" y1=\"13\" x2=\"34\" y2=\"35\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#e3f4ff\"/></linearGradient>\n<linearGradient id=\"cgal-mtn\" x1=\"16\" y1=\"22\" x2=\"32\" y2=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#059669\"/><stop offset=\".55\" stop-color=\"#0e8fa8\"/><stop offset=\"1\" stop-color=\"#0369a1\"/></linearGradient>\n<linearGradient id=\"cmen-bg\" x1=\"8\" y1=\"4\" x2=\"40\" y2=\"44\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\".94\"/><stop offset=\".5\" stop-color=\"#eaf5ff\" stop-opacity=\".93\"/><stop offset=\"1\" stop-color=\"#d4e4ff\" stop-opacity=\".9\"/></linearGradient>\n<linearGradient id=\"cmen-bgst\" x1=\"4\" y1=\"4\" x2=\"44\" y2=\"44\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#60a5fa\"/><stop offset=\".5\" stop-color=\"#38bdf8\"/><stop offset=\"1\" stop-color=\"#2563eb\"/></linearGradient>\n<linearGradient id=\"cmen-cham\" x1=\"31\" y1=\"3\" x2=\"45\" y2=\"17\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#93c5fd\"/><stop offset=\".55\" stop-color=\"#22d3ee\"/><stop offset=\"1\" stop-color=\"#3b82f6\"/></linearGradient>\n<linearGradient id=\"cmen-m1\" x1=\"10\" y1=\"10\" x2=\"23\" y2=\"23\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#7dd3fc\"/><stop offset=\"1\" stop-color=\"#2563eb\"/></linearGradient>\n<linearGradient id=\"cmen-m2\" x1=\"25\" y1=\"10\" x2=\"38\" y2=\"23\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#5eead4\"/><stop offset=\"1\" stop-color=\"#0ea5e9\"/></linearGradient>\n<linearGradient id=\"cmen-m3\" x1=\"10\" y1=\"25\" x2=\"23\" y2=\"38\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#93c5fd\"/><stop offset=\"1\" stop-color=\"#3b82f6\"/></linearGradient>\n<linearGradient id=\"cmen-m4\" x1=\"25\" y1=\"25\" x2=\"38\" y2=\"38\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#c4b5fd\"/><stop offset=\"1\" stop-color=\"#6366f1\"/></linearGradient>\n<linearGradient id=\"csh-ring\" x1=\"8\" y1=\"6\" x2=\"56\" y2=\"58\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".5\" stop-color=\"#dcf0ff\"/><stop offset=\"1\" stop-color=\"#93c5fd\"/></linearGradient>\n<radialGradient id=\"csh-lens\" cx=\"25\" cy=\"23\" r=\"31\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#d8ccff\"/><stop offset=\".28\" stop-color=\"#9b6cf5\"/><stop offset=\".56\" stop-color=\"#6d28d9\"/><stop offset=\".82\" stop-color=\"#3b0f86\"/><stop offset=\"1\" stop-color=\"#1d0748\"/></radialGradient>\n</defs>\n<symbol id=\"rk-ic-wave\" viewBox=\"0 0 48 48\">\n<g>\n\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"url(#wave-bg)\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" transform=\"translate(24 24) scale(.955) translate(-24 -24)\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".72\" stroke-width=\"1\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"none\" stroke=\"url(#wave-bgst)\" stroke-width=\"1.9\"/>\n<path d=\"M31.6 3.1 L44.9 16.4\" fill=\"none\" stroke=\"url(#wave-cham)\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n<g id=\"wave-g-ring3\"><path d=\"M 43.47 17.66 C 43.85 17.9 43.92 19.01 44.04 19.71 C 44.16 20.42 44.2 21.15 44.18 21.88 C 44.16 22.61 44.06 23.36 43.9 24.1 C 43.73 24.84 43.5 25.59 43.2 26.32 C 42.91 27.05 42.54 27.78 42.12 28.49 C 41.7 29.2 41.21 29.9 40.67 30.57 C 40.14 31.24 39.54 31.89 38.9 32.51 C 38.26 33.13 37.57 33.73 36.84 34.29 C 36.11 34.84 35.33 35.37 34.53 35.86 C 33.73 36.34 32.89 36.79 32.03 37.19 C 31.17 37.6 30.28 37.96 29.38 38.27 C 28.48 38.59 27.55 38.86 26.63 39.07 C 25.71 39.29 24.78 39.46 23.85 39.58 C 22.93 39.7 22 39.77 21.09 39.79 C 20.18 39.81 19.28 39.77 18.4 39.69 C 17.53 39.6 16.66 39.47 15.84 39.28 C 15.02 39.1 14.22 38.86 13.46 38.58 C 12.71 38.3 11.99 37.97 11.32 37.6 C 10.64 37.23 10.01 36.81 9.44 36.35 C 8.87 35.9 8.35 35.4 7.88 34.88 C 7.42 34.35 7.02 33.78 6.68 33.2 C 6.34 32.61 6.05 31.99 5.84 31.36 C 5.62 30.72 5.47 30.06 5.39 29.39 C 5.3 28.73 5.28 28.04 5.33 27.35 C 5.37 26.67 5.48 25.97 5.65 25.27 C 5.82 24.58 6.05 23.88 6.35 23.19 C 6.64 22.5 6.99 21.81 7.4 21.14 C 7.81 20.47 8.28 19.8 8.79 19.16 C 9.31 18.52 9.88 17.89 10.49 17.29 C 11.1 16.69 11.77 16.11 12.46 15.56 C 13.16 15.01 13.91 14.49 14.68 14.01 C 15.45 13.52 16.26 13.07 17.09 12.66 C 17.91 12.25 18.78 11.87 19.65 11.54 C 20.52 11.21 21.41 10.92 22.31 10.67 C 23.2 10.43 24.11 10.23 25.02 10.08 C 25.92 9.93 26.83 9.83 27.72 9.78 C 28.62 9.72 29.51 9.72 30.38 9.76 C 31.25 9.81 32.11 9.9 32.93 10.05 C 33.76 10.19 34.57 10.39 35.33 10.63 C 36.1 10.87 36.84 11.17 37.53 11.51 C 38.23 11.85 38.89 12.23 39.49 12.67 C 40.1 13.1 40.66 13.58 41.17 14.09 C 41.67 14.61 42.52 15.34 42.51 15.77 C 42.49 16.2 41.48 16.76 41.06 16.66 C 40.64 16.56 40.41 15.64 40 15.17 C 39.59 14.7 39.12 14.26 38.61 13.85 C 38.09 13.44 37.52 13.05 36.91 12.71 C 36.3 12.37 35.63 12.06 34.93 11.8 C 34.23 11.54 33.48 11.32 32.71 11.14 C 31.94 10.97 31.13 10.84 30.31 10.76 C 29.48 10.68 28.62 10.64 27.76 10.66 C 26.9 10.68 26.01 10.74 25.13 10.85 C 24.25 10.97 23.35 11.13 22.47 11.34 C 21.59 11.55 20.71 11.8 19.85 12.1 C 18.99 12.4 18.14 12.75 17.32 13.13 C 16.5 13.52 15.69 13.95 14.92 14.41 C 14.16 14.87 13.42 15.37 12.73 15.9 C 12.04 16.43 11.38 17 10.77 17.58 C 10.17 18.17 9.61 18.78 9.1 19.41 C 8.6 20.04 8.14 20.69 7.75 21.35 C 7.36 22.01 7.02 22.68 6.75 23.36 C 6.48 24.03 6.27 24.71 6.12 25.38 C 5.97 26.05 5.89 26.73 5.87 27.38 C 5.85 28.03 5.89 28.68 6 29.3 C 6.1 29.93 6.27 30.54 6.5 31.11 C 6.73 31.69 7.02 32.25 7.36 32.78 C 7.7 33.3 8.1 33.8 8.55 34.26 C 9 34.72 9.51 35.15 10.06 35.54 C 10.61 35.92 11.21 36.28 11.84 36.58 C 12.48 36.89 13.16 37.16 13.87 37.39 C 14.59 37.61 15.34 37.79 16.11 37.92 C 16.89 38.06 17.69 38.15 18.51 38.19 C 19.33 38.23 20.18 38.23 21.03 38.17 C 21.87 38.12 22.74 38.02 23.6 37.88 C 24.46 37.74 25.33 37.55 26.19 37.31 C 27.04 37.08 27.9 36.8 28.73 36.49 C 29.56 36.17 30.38 35.81 31.17 35.42 C 31.96 35.02 32.73 34.59 33.47 34.13 C 34.2 33.67 34.91 33.17 35.57 32.65 C 36.23 32.13 36.86 31.58 37.44 31.01 C 38.02 30.45 38.55 29.86 39.03 29.26 C 39.52 28.66 39.95 28.04 40.33 27.42 C 40.71 26.8 41.03 26.16 41.3 25.53 C 41.57 24.9 41.78 24.27 41.93 23.65 C 42.09 23.02 42.18 22.4 42.22 21.79 C 42.26 21.18 42.25 20.57 42.17 19.99 C 42.1 19.4 41.57 18.66 41.79 18.27 C 42 17.88 43.1 17.42 43.47 17.66 Z\" fill=\"url(#wave-aur2)\" fill-opacity=\".38\"/></g>\n<g id=\"wave-g-ring2\"><path d=\"M 40.39 18.78 C 40.91 18.91 40.79 19.93 40.9 20.53 C 41.01 21.13 41.05 21.75 41.04 22.38 C 41.02 23 40.94 23.64 40.8 24.27 C 40.66 24.9 40.46 25.53 40.21 26.15 C 39.95 26.77 39.64 27.38 39.28 27.98 C 38.92 28.57 38.5 29.16 38.05 29.71 C 37.59 30.27 37.09 30.81 36.55 31.33 C 36.01 31.84 35.42 32.33 34.81 32.79 C 34.2 33.25 33.54 33.68 32.87 34.08 C 32.2 34.47 31.5 34.84 30.78 35.17 C 30.06 35.5 29.31 35.79 28.57 36.04 C 27.82 36.3 27.05 36.51 26.28 36.69 C 25.51 36.86 24.74 37 23.97 37.09 C 23.2 37.18 22.43 37.23 21.67 37.24 C 20.92 37.25 20.17 37.22 19.44 37.14 C 18.72 37.07 18.01 36.95 17.32 36.79 C 16.64 36.63 15.98 36.43 15.36 36.2 C 14.73 35.96 14.13 35.68 13.58 35.37 C 13.03 35.05 12.51 34.7 12.04 34.32 C 11.57 33.94 11.14 33.52 10.77 33.08 C 10.39 32.64 10.07 32.17 9.79 31.68 C 9.52 31.19 9.3 30.68 9.14 30.15 C 8.98 29.63 8.87 29.09 8.82 28.54 C 8.76 28 8.76 27.44 8.82 26.88 C 8.87 26.33 8.98 25.77 9.13 25.21 C 9.28 24.65 9.49 24.09 9.74 23.54 C 9.99 23 10.29 22.45 10.63 21.91 C 10.97 21.38 11.36 20.85 11.79 20.34 C 12.21 19.83 12.68 19.33 13.18 18.85 C 13.68 18.37 14.23 17.91 14.79 17.47 C 15.36 17.03 15.97 16.61 16.59 16.22 C 17.22 15.82 17.87 15.46 18.54 15.12 C 19.21 14.78 19.91 14.47 20.61 14.2 C 21.32 13.92 22.04 13.67 22.77 13.47 C 23.49 13.26 24.23 13.08 24.96 12.94 C 25.69 12.81 26.43 12.7 27.16 12.64 C 27.89 12.58 28.61 12.55 29.32 12.57 C 30.03 12.58 30.74 12.64 31.42 12.73 C 32.1 12.83 32.76 12.96 33.4 13.14 C 34.04 13.31 34.66 13.53 35.24 13.79 C 35.83 14.04 36.39 14.34 36.9 14.68 C 37.42 15.02 37.91 15.4 38.35 15.82 C 38.78 16.24 39.7 16.73 39.52 17.2 C 39.34 17.66 37.76 18.55 37.27 18.6 C 36.77 18.66 36.83 17.87 36.54 17.53 C 36.26 17.18 35.93 16.85 35.55 16.54 C 35.18 16.23 34.76 15.93 34.3 15.67 C 33.84 15.4 33.34 15.16 32.81 14.95 C 32.27 14.75 31.7 14.57 31.1 14.42 C 30.51 14.28 29.87 14.17 29.23 14.1 C 28.58 14.03 27.91 14 27.22 14.01 C 26.54 14.01 25.84 14.05 25.14 14.14 C 24.44 14.22 23.73 14.34 23.03 14.5 C 22.33 14.66 21.62 14.85 20.94 15.08 C 20.25 15.31 19.57 15.58 18.91 15.88 C 18.25 16.18 17.6 16.51 16.99 16.88 C 16.38 17.24 15.79 17.63 15.23 18.04 C 14.68 18.46 14.15 18.9 13.67 19.36 C 13.18 19.82 12.73 20.3 12.33 20.79 C 11.93 21.28 11.57 21.79 11.26 22.31 C 10.95 22.82 10.69 23.34 10.48 23.86 C 10.26 24.38 10.1 24.91 9.99 25.42 C 9.88 25.94 9.82 26.45 9.81 26.94 C 9.8 27.44 9.84 27.92 9.93 28.38 C 10.02 28.85 10.16 29.3 10.34 29.72 C 10.52 30.14 10.75 30.54 11.02 30.92 C 11.28 31.29 11.6 31.65 11.94 31.97 C 12.29 32.29 12.68 32.59 13.1 32.86 C 13.53 33.13 13.99 33.37 14.47 33.58 C 14.96 33.79 15.49 33.97 16.04 34.11 C 16.58 34.26 17.16 34.37 17.76 34.45 C 18.35 34.53 18.97 34.58 19.6 34.59 C 20.24 34.6 20.89 34.57 21.54 34.51 C 22.2 34.45 22.87 34.36 23.53 34.23 C 24.19 34.1 24.87 33.94 25.52 33.75 C 26.18 33.56 26.84 33.33 27.49 33.08 C 28.13 32.83 28.76 32.54 29.37 32.23 C 29.98 31.92 30.58 31.59 31.14 31.23 C 31.71 30.88 32.26 30.49 32.77 30.1 C 33.28 29.71 33.76 29.29 34.2 28.86 C 34.65 28.44 35.06 28 35.43 27.55 C 35.8 27.11 36.14 26.66 36.43 26.2 C 36.72 25.75 36.97 25.29 37.18 24.84 C 37.39 24.39 37.55 23.94 37.68 23.5 C 37.81 23.06 37.89 22.62 37.94 22.2 C 37.98 21.77 37.99 21.35 37.95 20.94 C 37.92 20.54 37.33 20.11 37.73 19.75 C 38.14 19.39 39.86 18.65 40.39 18.78 Z\" fill=\"url(#wave-aur2)\" fill-opacity=\".9\"/></g>\n<g id=\"wave-g-ring1\"><path d=\"M 35.78 20.46 C 36.39 20.48 36.11 21.33 36.21 21.78 C 36.3 22.24 36.35 22.72 36.35 23.19 C 36.36 23.67 36.31 24.15 36.22 24.63 C 36.12 25.1 35.99 25.58 35.81 26.05 C 35.63 26.51 35.41 26.97 35.15 27.41 C 34.9 27.86 34.6 28.29 34.28 28.7 C 33.96 29.11 33.6 29.51 33.21 29.88 C 32.83 30.25 32.41 30.61 31.98 30.94 C 31.54 31.27 31.08 31.58 30.6 31.86 C 30.12 32.14 29.62 32.4 29.11 32.63 C 28.61 32.86 28.08 33.07 27.55 33.24 C 27.01 33.42 26.47 33.56 25.92 33.68 C 25.38 33.79 24.83 33.88 24.28 33.93 C 23.74 33.99 23.19 34.01 22.66 34 C 22.12 34 21.59 33.96 21.07 33.89 C 20.56 33.82 20.05 33.72 19.56 33.59 C 19.08 33.46 18.6 33.3 18.16 33.11 C 17.71 32.93 17.28 32.71 16.89 32.46 C 16.49 32.22 16.12 31.94 15.79 31.65 C 15.45 31.36 15.15 31.03 14.88 30.7 C 14.62 30.36 14.38 30 14.2 29.63 C 14.01 29.26 13.86 28.87 13.75 28.48 C 13.64 28.09 13.57 27.68 13.54 27.28 C 13.51 26.88 13.52 26.47 13.57 26.07 C 13.61 25.66 13.7 25.26 13.81 24.86 C 13.93 24.47 14.08 24.07 14.26 23.69 C 14.44 23.3 14.66 22.92 14.9 22.55 C 15.14 22.18 15.41 21.81 15.7 21.46 C 16 21.11 16.32 20.76 16.66 20.43 C 17.01 20.11 17.38 19.79 17.76 19.48 C 18.15 19.18 18.56 18.89 18.99 18.62 C 19.41 18.35 19.85 18.1 20.31 17.86 C 20.76 17.63 21.24 17.41 21.71 17.22 C 22.19 17.03 22.68 16.85 23.18 16.7 C 23.67 16.55 24.17 16.43 24.67 16.32 C 25.17 16.22 25.68 16.14 26.18 16.09 C 26.68 16.04 27.19 16.02 27.68 16.02 C 28.17 16.02 28.66 16.05 29.14 16.11 C 29.62 16.16 30.09 16.25 30.55 16.36 C 31.01 16.48 31.45 16.63 31.88 16.8 C 32.3 16.98 32.72 17.19 33.1 17.43 C 33.49 17.67 33.85 17.95 34.19 18.25 C 34.52 18.56 35.4 18.82 35.09 19.27 C 34.79 19.72 32.87 20.79 32.35 20.96 C 31.83 21.14 32.13 20.52 31.98 20.31 C 31.83 20.09 31.65 19.88 31.43 19.68 C 31.22 19.47 30.98 19.28 30.7 19.1 C 30.43 18.92 30.12 18.75 29.8 18.6 C 29.47 18.45 29.11 18.32 28.74 18.21 C 28.36 18.1 27.96 18.01 27.54 17.95 C 27.13 17.89 26.7 17.85 26.26 17.84 C 25.82 17.83 25.36 17.85 24.91 17.89 C 24.45 17.93 23.99 18 23.53 18.09 C 23.07 18.18 22.61 18.3 22.16 18.45 C 21.71 18.59 21.26 18.76 20.83 18.95 C 20.4 19.15 19.98 19.36 19.58 19.6 C 19.18 19.83 18.8 20.09 18.44 20.36 C 18.08 20.63 17.74 20.93 17.43 21.23 C 17.12 21.53 16.83 21.85 16.58 22.17 C 16.32 22.49 16.1 22.83 15.91 23.17 C 15.72 23.5 15.56 23.85 15.43 24.18 C 15.31 24.52 15.22 24.86 15.16 25.19 C 15.11 25.51 15.08 25.84 15.09 26.15 C 15.1 26.45 15.14 26.75 15.21 27.04 C 15.28 27.32 15.38 27.59 15.51 27.84 C 15.63 28.09 15.79 28.32 15.96 28.54 C 16.13 28.76 16.33 28.96 16.55 29.14 C 16.77 29.32 17.02 29.49 17.28 29.64 C 17.54 29.79 17.83 29.92 18.13 30.04 C 18.43 30.15 18.76 30.25 19.1 30.32 C 19.44 30.4 19.79 30.46 20.16 30.49 C 20.53 30.53 20.91 30.54 21.3 30.54 C 21.7 30.53 22.1 30.51 22.5 30.46 C 22.91 30.41 23.32 30.34 23.73 30.25 C 24.14 30.17 24.56 30.06 24.97 29.93 C 25.38 29.8 25.78 29.65 26.18 29.49 C 26.58 29.33 26.97 29.14 27.34 28.95 C 27.72 28.75 28.08 28.54 28.43 28.32 C 28.78 28.1 29.11 27.86 29.42 27.61 C 29.73 27.37 30.03 27.12 30.3 26.86 C 30.57 26.6 30.82 26.33 31.04 26.07 C 31.26 25.81 31.47 25.54 31.64 25.27 C 31.82 25.01 31.97 24.74 32.1 24.48 C 32.23 24.22 32.33 23.97 32.41 23.72 C 32.49 23.47 32.55 23.23 32.59 23 C 32.63 22.76 32.64 22.53 32.64 22.3 C 32.63 22.07 32.04 21.94 32.56 21.63 C 33.09 21.32 35.17 20.43 35.78 20.46 Z\" fill=\"url(#wave-aur)\"/></g>\n<!-- \uc561\uccb4 \ud384 \uc624\ube0c -->\n<g id=\"wave-g-orb\">\n<circle cx=\"24.4\" cy=\"24.6\" r=\"6.6\" fill=\"url(#wave-orb)\" stroke=\"url(#wave-aur)\" stroke-width=\"2.1\"/>\n<circle cx=\"24.4\" cy=\"24.6\" r=\"2.2\" fill=\"url(#wave-core)\"/>\n<ellipse cx=\"21.9\" cy=\"21.4\" rx=\"2.3\" ry=\"1.2\" fill=\"#ffffff\" opacity=\".92\" transform=\"rotate(-34 21.9 21.4)\"/>\n</g>\n<!-- \ub5a8\uc5b4\uc9c0\ub294 \uc720\ub9ac \ubc29\uc6b8 -->\n<g id=\"wave-g-drop\">\n<path d=\"M16.4 7.4 C16.4 7.4 20.2 11.4 20.2 13.7 C20.2 15.8 18.5 17.4 16.4 17.4 C14.3 17.4 12.6 15.8 12.6 13.7 C12.6 11.4 16.4 7.4 16.4 7.4 Z\" fill=\"url(#wave-drop)\" fill-opacity=\".92\" stroke=\"#ffffff\" stroke-width=\".9\"/>\n<ellipse cx=\"15.3\" cy=\"13.1\" rx=\".9\" ry=\"1.6\" fill=\"#ffffff\" opacity=\".85\" transform=\"rotate(18 15.3 13.1)\"/>\n</g>\n</g>\n</symbol>\n<symbol id=\"rk-cam-gal\" viewBox=\"0 0 48 48\">\n<g>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"url(#cgal-bg)\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" transform=\"translate(24 24) scale(.955) translate(-24 -24)\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".75\" stroke-width=\"1\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"none\" stroke=\"url(#cgal-bgst)\" stroke-width=\"1.9\"/>\n<path d=\"M31.6 3.1 L44.9 16.4\" fill=\"none\" stroke=\"url(#cgal-cham)\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n<g transform=\"rotate(-19 24 36)\">\n  <rect x=\"5.8\" y=\"16.4\" width=\"15.6\" height=\"19.6\" rx=\"3\" fill=\"url(#cgal-cardA)\" stroke=\"#ffffff\" stroke-opacity=\".72\" stroke-width=\"1\"/>\n  <path d=\"M8.8 31.4 L12.4 26.4 L15 29.6 L16.6 27.8 L19.2 31.4 Z\" fill=\"#ffffff\" fill-opacity=\".58\"/>\n</g>\n<g transform=\"rotate(19 24 36)\">\n  <rect x=\"26.6\" y=\"16.4\" width=\"15.6\" height=\"19.6\" rx=\"3\" fill=\"url(#cgal-cardB)\" stroke=\"#ffffff\" stroke-opacity=\".72\" stroke-width=\"1\"/>\n  <path d=\"M28.8 31.4 L32.4 26.4 L35 29.6 L36.6 27.8 L39.2 31.4 Z\" fill=\"#ffffff\" fill-opacity=\".58\"/>\n</g>\n<rect x=\"14.6\" y=\"12.8\" width=\"18.8\" height=\"21.6\" rx=\"3.6\" fill=\"url(#cgal-white)\" stroke=\"#ffffff\" stroke-width=\"1.1\"/>\n<circle cx=\"28.4\" cy=\"18.2\" r=\"2.1\" fill=\"#fbbf24\"/>\n<path d=\"M16.8 30.6 L21.4 23.0 L25.0 27.6 L27.6 24.6 L31.2 30.6 Z\" fill=\"url(#cgal-mtn)\"/>\n<path d=\"M16.8 31.9 H31.2\" stroke=\"#0ea5e9\" stroke-opacity=\".45\" stroke-width=\"1.1\" stroke-linecap=\"round\"/>\n<path d=\"M16.4 14.7 H24.2\" stroke=\"#ffffff\" stroke-opacity=\".9\" stroke-width=\"1.2\" stroke-linecap=\"round\"/>\n<path d=\"M11 6.8 l.85 2.15 2.15.85 -2.15.85 -.85 2.15 -.85-2.15 -2.15-.85 2.15-.85 z\" fill=\"#ffffff\" opacity=\".95\"/>\n<circle cx=\"8.4\" cy=\"14.2\" r=\".9\" fill=\"#6ee7b7\" opacity=\".9\"/>\n</g>\n</symbol>\n<symbol id=\"rk-cam-menu\" viewBox=\"0 0 48 48\">\n<g>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"url(#cmen-bg)\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" transform=\"translate(24 24) scale(.955) translate(-24 -24)\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".75\" stroke-width=\"1\"/>\n<path d=\"M20 2 L30.6 2 L46 17.4 L46 28 C46 41.9 41.9 46 28 46 L15 46 C6.1 46 2 41.9 2 33 L2 20 C2 6.1 6.1 2 20 2 Z\" fill=\"none\" stroke=\"url(#cmen-bgst)\" stroke-width=\"1.9\"/>\n<path d=\"M31.6 3.1 L44.9 16.4\" fill=\"none\" stroke=\"url(#cmen-cham)\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>\n<rect x=\"10.4\" y=\"10.4\" width=\"12.4\" height=\"12.4\" rx=\"3.4\" fill=\"url(#cmen-m1)\" stroke=\"#ffffff\" stroke-opacity=\".7\" stroke-width=\"1\"/>\n<rect x=\"25.2\" y=\"10.4\" width=\"12.4\" height=\"12.4\" rx=\"3.4\" fill=\"url(#cmen-m2)\" stroke=\"#ffffff\" stroke-opacity=\".7\" stroke-width=\"1\"/>\n<rect x=\"10.4\" y=\"25.2\" width=\"12.4\" height=\"12.4\" rx=\"3.4\" fill=\"url(#cmen-m3)\" stroke=\"#ffffff\" stroke-opacity=\".7\" stroke-width=\"1\"/>\n<rect x=\"25.2\" y=\"25.2\" width=\"12.4\" height=\"12.4\" rx=\"6.2\" fill=\"url(#cmen-m4)\" stroke=\"#ffffff\" stroke-opacity=\".7\" stroke-width=\"1\"/>\n<ellipse cx=\"13.8\" cy=\"13.9\" rx=\"2.6\" ry=\"1.3\" fill=\"#ffffff\" opacity=\".62\" transform=\"rotate(-28 13.8 13.9)\"/>\n<ellipse cx=\"28.6\" cy=\"13.9\" rx=\"2.6\" ry=\"1.3\" fill=\"#ffffff\" opacity=\".62\" transform=\"rotate(-28 28.6 13.9)\"/>\n<ellipse cx=\"13.8\" cy=\"28.7\" rx=\"2.6\" ry=\"1.3\" fill=\"#ffffff\" opacity=\".62\" transform=\"rotate(-28 13.8 28.7)\"/>\n<ellipse cx=\"28.6\" cy=\"28.7\" rx=\"2.6\" ry=\"1.3\" fill=\"#ffffff\" opacity=\".62\" transform=\"rotate(-28 28.6 28.7)\"/>\n<circle cx=\"31.6\" cy=\"31.6\" r=\"2\" fill=\"#ffffff\" opacity=\".55\"/>\n</g>\n</symbol>\n<symbol id=\"rk-cam-shutter\" viewBox=\"0 0 64 64\">\n<g>\n<circle cx=\"32\" cy=\"32\" r=\"30.4\" fill=\"none\" stroke=\"#dbeafe\" stroke-opacity=\".20\" stroke-width=\"1\"/>\n<circle cx=\"32\" cy=\"32\" r=\"28.4\" fill=\"rgba(6,14,30,.58)\" stroke=\"url(#csh-ring)\" stroke-width=\"3.2\"/>\n<circle cx=\"32\" cy=\"32\" r=\"21.4\" fill=\"url(#csh-lens)\" stroke=\"#cdbcff\" stroke-opacity=\".85\" stroke-width=\"1.2\"/>\n<circle cx=\"32\" cy=\"32\" r=\"17.2\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".30\" stroke-width=\"1\"/>\n<circle cx=\"32\" cy=\"32\" r=\"12.8\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".18\" stroke-width=\"1\"/>\n<polygon points=\"43,32 37.5,41.53 26.5,41.53 21,32 26.5,22.47 37.5,22.47\" fill=\"rgba(16,7,44,.46)\" stroke=\"#ede9fe\" stroke-opacity=\".78\" stroke-width=\"1.15\" stroke-linejoin=\"round\"/>\n<g stroke=\"#ddd6fe\" stroke-opacity=\".58\" stroke-width=\"1\" fill=\"none\" stroke-linecap=\"round\">\n  <line x1=\"43\" y1=\"32\" x2=\"26.5\" y2=\"41.53\"/>\n  <line x1=\"37.5\" y1=\"41.53\" x2=\"21\" y2=\"32\"/>\n  <line x1=\"26.5\" y1=\"41.53\" x2=\"26.5\" y2=\"22.47\"/>\n  <line x1=\"21\" y1=\"32\" x2=\"37.5\" y2=\"22.47\"/>\n  <line x1=\"26.5\" y1=\"22.47\" x2=\"43\" y2=\"32\"/>\n  <line x1=\"37.5\" y1=\"22.47\" x2=\"37.5\" y2=\"41.53\"/>\n</g>\n<circle cx=\"32\" cy=\"32\" r=\"4.6\" fill=\"#0e0629\" stroke=\"#c4b5fd\" stroke-opacity=\".7\" stroke-width=\"1.2\"/>\n<circle cx=\"30.5\" cy=\"30.4\" r=\"1.15\" fill=\"#ffffff\" opacity=\".85\"/>\n<path d=\"M19.6 26.2 A15.6 15.6 0 0 1 35 14.9\" fill=\"none\" stroke=\"#ffffff\" stroke-opacity=\".62\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>\n<circle cx=\"19.2\" cy=\"30.8\" r=\"1.35\" fill=\"#ffffff\" opacity=\".72\"/>\n</g>\n</symbol>\n</svg>";

  var S = { built: 0, taps: 0, alphaTries: 0, videoOk: false, hiddenFor: '', voice: false, icons: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function setH(k, v) {
    try { if (v) { if (H.getAttribute(k) !== v) H.setAttribute(k, v); } else if (H.hasAttribute(k)) H.removeAttribute(k); } catch (e) {}
  }

  /* ── 아이콘: 최신형 SVG 4종 (rk-camnext-v883 추출분) ─────────────────── */
  var ICONS = {
    rk860zGal:     { sym: 'rk-cam-gal',     vb: '0 0 48 48', cls: 'rkcr-ico',       lb: '갤러리' },
    rk860zShoot:   { sym: 'rk-cam-shutter', vb: '0 0 64 64', cls: 'rkcr-ico-shoot', lb: '촬영' },
    rk860zVoice:   { sym: 'rk-ic-wave',     vb: '0 0 48 48', cls: 'rkcr-ico',       lb: '음성' },
    rk860zMenuBtn: { sym: 'rk-cam-menu',    vb: '0 0 48 48', cls: 'rkcr-ico',       lb: '메뉴' }
  };

  function ensureSprite() {
    if (id('rkCamIconsSprite')) return;
    if (!SPRITE) return;
    var d = document.createElement('div');
    d.id = 'rkCamIconsSprite';
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
    d.innerHTML = SPRITE;
    (document.body || H).appendChild(d);
  }

  function ensureIcons() {
    if (!id('rk860zBar')) return;
    ensureSprite();
    Object.keys(ICONS).forEach(function (bid) {
      var b = id(bid);
      if (!b || b.getAttribute('data-rkcr-icon') === '1') return;
      var cfg = ICONS[bid];
      b.innerHTML = '<svg class="' + cfg.cls + '" viewBox="' + cfg.vb + '" aria-hidden="true" focusable="false">'
        + '<use href="#' + cfg.sym + '"></use></svg>'
        + '<span>' + cfg.lb + '</span>';
      b.setAttribute('data-rkcr-icon', '1');
      S.icons++;
    });
  }

  /* ── VP9 알파 webm 인지 확인 — 모서리 4점이 투명이면 알파 지원 ───────── */
  function alphaOk(v) {
    try {
      var vw = v.videoWidth | 0, vh = v.videoHeight | 0;
      if (!vw || !vh) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return false;
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d1 = x.getImageData(0, 0, 1, 1).data, d2 = x.getImageData(23, 23, 1, 1).data,
          d3 = x.getImageData(23, 0, 1, 1).data, d4 = x.getImageData(0, 23, 1, 1).data;
      return Math.max(d1[3], d2[3], d3[3], d4[3]) <= 16;
    } catch (e) { return false; }
  }
  function tryPlay(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function tryPause(v) { try { if (v && !v.paused) v.pause(); } catch (e) {} }

  /* ── 원형 레키 버튼 생성 ─────────────────────────────────────────────── */
  function ensure() {
    if (id('rkCamRekki')) return id('rkCamRekki');
    var frame = id('ctCamFrame');
    if (!frame) return null;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rkCamRekki';
    b.setAttribute('aria-label', '레키 — 음성 듣는 중');
    b.setAttribute('title', '레키');
    b.innerHTML = '<span class="rkcr-halo" aria-hidden="true"></span>'
      + '<span class="rkcr-wave w1" aria-hidden="true"></span>'
      + '<span class="rkcr-wave w2" aria-hidden="true"></span>'
      + '<span class="rkcr-wave w3" aria-hidden="true"></span>'
      + '<span class="rkcr-clip" aria-hidden="true">'
      + '<img class="rkcr-fb" src="' + REKKI_PNG + '" alt="" draggable="false">'
      + '<video class="rkcr-vid" muted loop playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true">'
      + '<source src="' + REKKI_WEBM + '" type="video/webm">'
      + '</video>'
      + '<span class="rkcr-beam b1"></span><span class="rkcr-beam b2"></span>'
      + '</span>'
      + '<span class="rkcr-siren" aria-hidden="true"></span>'
      + '<span class="rkcr-ring" aria-hidden="true"></span>';
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      S.taps++;
      b.classList.remove('is-tap');
      /* reflow 로 애니메이션 재시작 */
      try { void b.offsetWidth; } catch (e1) {}
      b.classList.add('is-tap');
      try { window.setTimeout(function () { b.classList.remove('is-tap'); }, 620); } catch (e2) {}
      try { window.__rkCamRekkiTaps = S.taps; } catch (e3) {}
    });
    frame.appendChild(b);
    S.built++;

    var v = q('.rkcr-vid', b);
    if (v) {
      var check = function () { checkVideo(b, v); };
      v.addEventListener('loadeddata', check);
      v.addEventListener('playing', check);
      v.addEventListener('error', function () { b.classList.remove('rkcr-vok'); S.videoOk = false; }, true);
      if (v.readyState >= 2) check();
    }
    return b;
  }

  function checkVideo(b, v) {
    if (reduced()) { b.classList.remove('rkcr-vok'); S.videoOk = false; tryPause(v); return; }
    if (b.classList.contains('rkcr-vok')) return;
    if (alphaOk(v)) {
      b.classList.add('rkcr-vok'); S.videoOk = true; S.alphaTries++;
      tryPlay(v);
    } else {
      S.alphaTries++;
    }
  }

  function camOpen() {
    try {
      var c = id('ctCam');
      if (!c || c.hidden) return false;
      if (window.__talkCam && typeof window.__talkCam.isOpen === 'function') return !!window.__talkCam.isOpen();
      return !c.hidden;
    } catch (e) { return false; }
  }

  /* 실제 [음성] 켜짐(계속 말로 · 듣는 중) 판정 */
  function voiceOn() {
    try {
      var tc = window.__talkCam;
      if (tc && typeof tc.getCont === 'function' && tc.getCont()) return true;
      if (window.__talkCamCont === true) return true;
      var ct = id('ctCam');
      if (ct && ct.classList && ct.classList.contains('is-cont')) return true;
      var v1 = id('rk860zVoice');
      if (v1 && (v1.getAttribute('aria-pressed') === 'true' || v1.classList.contains('is-on'))) return true;
      var v2 = id('ctCamVoice');
      if (v2 && (v2.getAttribute('aria-pressed') === 'true' || v2.classList.contains('is-cont'))) return true;
    } catch (e) {}
    return false;
  }

  function vis(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }

  var obsV = null;
  function watchVoiceBtn() {
    var vb = id('rk860zVoice');
    if (!vb || vb.__rkcrObs || !window.MutationObserver) return;
    try {
      obsV = new MutationObserver(schedule);
      obsV.observe(vb, { attributes: true, attributeFilter: ['aria-pressed', 'class'] });
      vb.__rkcrObs = 1;
    } catch (e) {}
  }

  function paint() {
    var b = ensure();
    ensureIcons();
    watchVoiceBtn();
    if (!b) return;
    var open = camOpen();
    var vOn = open && voiceOn();
    S.voice = vOn;
    setH('data-rk-camrekki', open ? '1' : '');
    setH('data-rk-camrekki-voice', vOn ? '1' : '');
    if (!open || !vOn) {
      b.classList.remove('is-hide');
      tryPause(q('.rkcr-vid', b));
      return;
    }

    /* 다른 레이어가 떠 있으면 숨김 — 겹침 0 */
    var why = '';
    if (vis(id('ctShotStrip'))) why = 'strip';
    else if (vis(id('rk860zMenu'))) why = 'menu';
    else if (vis(id('rk860zSheet')) && id('rk860zSheet').classList.contains('is-open')) why = 'sheet';
    else if (vis(id('rk860zCamErr'))) why = 'err';
    S.hiddenFor = why;
    b.classList.toggle('is-hide', !!why);

    var v = q('.rkcr-vid', b);
    if (v) {
      if (why || reduced()) { tryPause(v); }
      else if (b.classList.contains('rkcr-vok')) { tryPlay(v); }
      else if (v.readyState >= 2) checkVideo(b, v);
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    try {
      window.requestAnimationFrame(function () { queued = false; paint(); });
    } catch (e) { queued = false; setTimeout(paint, 60); }
  }

  function onMut(muts) {
    try {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (!t) continue;
        if (t.nodeType === 1 && (t.id === 'rkCamRekki' || (t.closest && t.closest('#rkCamRekki')))) continue;
        schedule();
        return;
      }
    } catch (e) { schedule(); }
  }

  function boot() {
    ensure();
    var ct = id('ctCam');
    if (ct && window.MutationObserver) {
      try {
        new MutationObserver(onMut).observe(ct, { attributes: true, attributeFilter: ['hidden', 'data-mode', 'class'] });
      } catch (e0) {}
    }
    var frame = id('ctCamFrame');
    if (frame && window.MutationObserver) {
      try {
        new MutationObserver(onMut).observe(frame, { attributes: true, attributeFilter: ['hidden', 'class', 'style'], childList: true, subtree: true });
      } catch (e1) {}
    }
    /* 가벼운 폴링(0.25초) — 음성 상태·오버레이 변화를 놓치지 않게 */
    try {
      var lastKey = '';
      window.setInterval(function () {
        var k = (camOpen() ? '1' : '0') + '|' + (voiceOn() ? '1' : '0') + '|' + (id('rk860zBar') ? '1' : '0');
        if (k !== lastKey) { lastKey = k; paint(); }
      }, 250);
    } catch (e2) {}
    paint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__rkCamRekkiOnly = {
    version: V,
    state: function () {
      var b = id('rkCamRekki');
      return {
        built: !!b, open: camOpen(), voice: voiceOn(), shown: !!(b && vis(b)),
        videoOk: !!(b && b.classList.contains('rkcr-vok')),
        videoPaused: (function () { var v = b && q('.rkcr-vid', b); return v ? !!v.paused : null; })(),
        hiddenFor: S.hiddenFor, taps: S.taps, alphaTries: S.alphaTries, icons: S.icons
      };
    },
    refresh: paint
  };
})();
