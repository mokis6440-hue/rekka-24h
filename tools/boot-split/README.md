# 24시 앱 첫 화면 부팅 경량화 (v621)

`index.html` 한 파일(6.1MB)에 다 들어 있던 스타일·스크립트·숨은 시트를
**첫 화면에 필요한 것(core)** 과 **나중에 받는 모듈(lazy)** 로 나누는 빌드 도구.

## 결과 (모바일 1.6Mbps·왕복 150ms, 캐시 끔 · Playwright 실측)

| | 전 | 후 |
|---|---|---|
| index.html | 6,285KB (gzip 1,624KB) | 433KB (gzip 73KB) |
| 첫 화면 표시(가림막 해제) | 14.4초 | 3.5초 |
| 대문(#rk-gate) 보임 | 35.7초 | 3.8초 |
| DOMContentLoaded | 35.3초 | 1.3초 |
| 첫 바이트 후 첫 페인트(FCP) | 2.3초 | 1.2초 |

PC(20Mbps) 기준: 첫 화면 3.18초 → 0.65초 · 대문 3.43초 → 0.88초 · 전송 10.3MB → 1.3MB

## 무엇을 하나

1. **인라인 `<script>` 57개** → `assets/boot/m<줄번호>.js` 모듈로 분리. 큰 덩어리(1.45MB)는
   최상위 문장 단위(esprima)로 잘라 여러 모듈로 나눈다.
2. **인라인 `<style>` 35개** → 규칙 단위로 나눠, 지금 화면에 걸리는 규칙만 core(인라인),
   나머지는 `rkb-s<줄번호>.css`. (`csscan.py` 가 브라우저에게 실제로 물어본 결과 사용)
3. **숨은 시트 31개의 안쪽** → `assets/boot/h/<id>.html`. 그릇 div 는 그대로 두고 내용만 첫 화면 직후에 채운다.
4. **바깥 파일**(관리자·원링크·사고제보·TV확장) → 지연 모듈. 첫 화면용은 `assets/rkb-eager.{js,css}` 하나로 묶음.
5. **이미지** → 표시 크기에 맞춰 줄이고 WebP 로(`assets/opt/`). favicon 은 64px 로.
6. **미디어** → 숨은 시트 안 `<img>` 는 `loading="lazy"`, `<video preload="auto">` 는 `preload="none"`,
   첫 화면 뒤에 원래대로 미리 받는다.
7. **로더**(`assets/boot` 앞 인라인) → 지연 모듈이 정의하던 전역을 스텁으로 깔아 두고,
   그 전역이 불리면 그 모듈을 즉시 받아 다시 부른다. 첫 화면이 뜬 뒤 대기 시간에 문서 순서대로 미리 받는다.
   `DOMContentLoaded`/`load` 리스너는 지연 모듈에서도 제때 돌게 패치.
8. **sw.js** → CACHE 판을 올리고 새 파일을 오프라인 캐시 목록에 넣는다.

## 다시 빌드하기

```bash
python3 tools/boot-split/scan.py index.html                 # 1) 인라인 블록 목록(inventory.json)
python3 tools/boot-split/csscan.py . --out tools/boot-split/csssplit.json   # 2) 첫 화면 필요 규칙(브라우저 필요)
python3 tools/boot-split/build.py . /tmp/out tools/boot-split/config.json   # 3) 빌드
```

`config.json` 손잡이
- `core_blocks` / `core_fns` / `core_vars` — 첫 화면에 꼭 남길 블록·함수·변수
- `lazy_ext` / `lazy_ext_css` — 지연시킬 바깥 파일
- `keep_sheets` — 안쪽을 빼지 않을 시트(#rk-vs 등 부팅 때 안쪽이 필요한 곳)
- `extract_sheets` / `strip_comments` / `optimize_images` — 끄고 켜기
- `sw_cache` — 서비스 워커 CACHE 판
