#!/usr/bin/env python3
# v788 판올림 — index.html · sw.js · 사용탭(신규 업데이트 · 새 버전 안내)
import re

changed = []


def patch(path, pairs):
    s = open(path, encoding='utf-8').read()
    orig = s
    for old, new in pairs:
        if new in s and old not in s:
            continue
        assert s.count(old) >= 1, (path, old[:70])
        s = s.replace(old, new)
    if s != orig:
        open(path, 'w', encoding='utf-8').write(s)
        changed.append(path)
    print('ok', path, len(orig), '->', len(s))


patch('index.html', [
    ('assets/rk-rate-v787.js?v=787h', 'assets/rk-rate-v787.js?v=788'),
    ('assets/rk-map-v710.css?v=719', 'assets/rk-map-v710.css?v=788'),
    ('assets/rk-map-v710.js?v=768', 'assets/rk-map-v710.js?v=788'),
    ('assets/rk-ux786.css?v=786g', 'assets/rk-ux786.css?v=788'),
    ('assets/rk-ux786.js?v=786', 'assets/rk-ux786.js?v=788'),
    ('"js": "assets/boot/m73327.js"', '"js": "assets/boot/m73327.js?v=788"'),
    ('assets/boot/m91534.js?v=787', 'assets/boot/m91534.js?v=788'),
    ('assets/rk-upd-v711.js?v=787', 'assets/rk-upd-v711.js?v=788'),
    ('h/below-fold.html?v=776c', 'h/below-fold.html?v=788'),
])

patch('sw.js', [
    ("var CACHE = 'rekka-24h-v787i';",
     "/* v788 — 캐시 판올림(사장님 실기기 제보 2026-12-18 05:12·05:45 · 지시 \"레키 알려줘\"):\n"
     "   ① 내 위치 지도 — 손으로 줌·이동하면 자동 복귀를 멈춘다([내위치]에서만 복귀) · 지도 안 핀치는 지도 몫\n"
     "   ② 멀티 「전국 관제 지도」 — 짧은 톡 = 공개 라이브 전국관제 · 내 위치(3D 레키)·시·도 경계·관제 핀 표시\n"
     "   ③ 레키 판독 — 경유지 캠프 적재물 하차 시간당 50,000원 · 윙 열린 사진의 적재물 실림 구분 */\n"
     "var CACHE = 'rekka-24h-v788';"),
    ("'./assets/rk-map-v710.css?v=719','./assets/rk-map-v710.js?v=768'",
     "'./assets/rk-map-v710.css?v=788','./assets/rk-map-v710.js?v=788'"),
    ("'./assets/rk-ux786.css?v=786g','./assets/rk-ux786.js?v=786'",
     "'./assets/rk-ux786.css?v=788','./assets/rk-ux786.js?v=788'"),
])

patch('assets/rk-upd-v711.js', [
    ("  var VER = 'v787';", "  var VER = 'v788';"),
    ("  var MSG = '새로워졌어요: 레키가 4984 단가·장부를 직접 계산합니다 — 일반 고객은 국토부 표준요금, 업체는 업체별 계약단가(라이드 프리셋). 견적·청구·회원정산·매출을 말로 계산해 작성 화면에 채우고, ERP 1~3단계·결재(선결재/미결제)·계산서·견적서·동의서·사진 속 표까지 한 번에. 잘못 들린 말은 그 자리에서 바로잡아 다음 말부터 제대로 알아듣습니다';",
     "  var MSG = '새로워졌어요: 경유지 캠프 적재물 하차를 시간당 50,000원으로 계산하고(할증 대상 소계 포함), 레키가 윙 열린 사진의 적재물 실림을 구분해 적재물 운송·캠프 경유 하차를 안내합니다. 내 위치 지도는 손으로 키운 배율을 그대로 지키고, 멀티 전국 관제 지도는 톡 하면 바로 열립니다';"),
])

print('changed:', changed)
