# 🎙️ 101번 음성 "한 문장만 가져와" 5개 버그 수리 — 로컬 보고 (2026-12-31)

- 기준: worker = `wt-kb-inject` **c847586** (canonical 09:43 + 95 model_watch + kb-inject) · frontend = **7ac9ab6** (v905b) — 로컬만, 배포·push·유료 실호출 0건(전부 fetch 모의).
- 워크트리: `/workspace/tmp/wt-v906-textone101/` (frontend worktree 7ac9ab6) + `worker/` (별도 git clone, 기준 c847586).
- 로컬 커밋: worker **`bb4481e`** (c847586 위) · frontend **`19c8ea9`** (7ac9ab6 위, detached).
- 패치: `worker_v906_101.patch` (624줄, `git am`/`git apply` 가능) · `frontend_v906_101.patch` (121줄). 스크린샷: `/workspace/shots/v906_101/`.
- `wt-99-admin` · `/workspace/work/rekka-seo/worker/worker.js`(canonical) · `wt-kb-inject` 무수정.

## 고친 곳 (5개 버그 + 발견 1건)

### worker/worker.js (`worker_v906_101.patch` · +152 / −34줄 · 186줄 diff)
| # | 버그 | 수리 |
|---|---|---|
| ① | `/api/vision mode=ask` 가 "한 문장만/첫 문장만/한 줄만/그대로 가져와" 분기 없음 + `appMode=tow` 면 `MODE_VISION_TOW`("일반 문서는 '현장 차량·부품 사진을 찍어 주세요.' 한 줄만")가 문서 질문을 막음 | `rk101OneSentenceAsk()`/`rk101FirstSentence()` 신설. ask 프롬프트를 `rk101VisionAsk()` 로 공용화 — 인용 요청이면 **ONE-SENTENCE VERBATIM** 전용 프롬프트(원문 한 문장 그대로, 요약·설명·덧붙임 금지, 사진 속 줄바꿈은 한 줄로 합침)와 `{answer}` 스키마. 응답이 여러 문장이어도 `rk101FirstSentence()` 로 정확히 한 문장만 남김(날짜 2026.10.27·소수 8.5T·링크 점에서 안 끊음, `전달:`·`[Web발신]`·시각 같은 폰 UI 껍데기 줄 제거, 라벨·따옴표 제거). `modeNoteVision(body, forAsk)` — ask 모드 tow 는 새 `MODE_VISION_ASK_101`(문서 예외) 사용, auto 전용 `MODE_VISION_TOW` 는 그대로. |
| ② | ask 응답에 `aiCostAddBg` 없음 → 월 예산 집계 누락 | `rk101VisionAsk()` 응답 직후 `aiCostAddBg(env, ctx, 'vision', aRes.model, aRes.json.usage)` — 일반 판독과 같은 기록(`ai_cost_v1:m:YYYYMM`) · `/api/ai-usage` 에 반영. |
| ③ | auto 판독에 원문 텍스트 없음 · `rk860xPhotoCtxAsk` 에 한 문장 핸들러 없음 | auto 프롬프트 JSON 스키마에 `"ocrText"` 추가 + document 절에 "모든 카테고리, 원문 그대로·줄바꿈 유지·1500자·폰 UI 껍데기 제외" 지시. `rk101VisionOcrText()` 로 `ocrText`(별명 `docText`·`rawText` 등도) 보존(모델 응답·CF-free 경로 둘 다). `MODE_VISION_TOW` 끝에도 ocrText 원문 지시 한 줄. `rk860xPhotoCtxAsk()` 맨 앞에 한 문장 인용 핸들러(`c.ocrText` → `rk101FirstSentence`, 없으면 요약을 원문인 척하지 않고 솔직 안내). |
| ⑤ | `POST /` 채팅이 `body.image` 를 무시 → 질문 메아리(C2) | `POST /` 의 photoContext 직답 바로 앞에 `body.image`(40자 이상)면 `rk101VisionAsk()` 로 비전 ask 연결 — 인용 질문이면 한 문장 원문, 일반 질문이면 일반 ask, 실패 시 솔직 안내(`vision-ask-fail`). photoContext 보다 이미지 우선. |

### frontend (7ac9ab6 위)
| 파일 | 수리 |
|---|---|
| `assets/rk-talk-cam-v803.js` (+26/−2) | **L2540**: `camContHandle` 의 `/(분석|판독|확인해|봐줘|읽어)/` 재판독 분기보다 먼저 `if (S.shotData && !isExplicitAnalyzeCmd(s) && isPhotoQuestion(s) && !isAppCommand(s)) askPhoto(s)` — "첫 문장만 읽어 줘"의 '읽어'가 재판독(analyzeShot → 30초 멈춤·판독 카드 중복)으로 가던 것 차단. `isExplicitAnalyzeCmd()` 로 "다시 분석해봐·판독해줘·확인해줘" 등 명시 재판독은 그대로 analyzeShot. **L2623**: `isPhotoQuestion` 에 `문장|가져와|줄만|원문|글자|첫 줄|한 줄|그대로` 보강. **L2451**: `askPhoto` 의 `appMode:'tow'` 고정 → 직전 판독 category 가 document/everyday/building/card 이거나 글자·문장 질문(`isTextAsk101`)이면 `'life'`(일상) 로 보내 문서 예외 적용, 차량 질문은 종전대로 `'tow'`. |
| `assets/rk-v860x.js` (+9/−4) | **L805 `capturePhotoCtx`**: `photoContext` 에 `ocrText`(원문, 최대 1500자) 추가 · `window.__rk860xPhotoCtx.ocr` 에 길이. **추가 발견 버그**: `wrapFetch()` 가 `photoContext`(그리고 vision `sid`)를 붙여 로컬 `init` 만 바꾼 뒤 `of.apply(this, arguments)` 로 **원래 arguments 를 보내** 실제 요청에 실리지 않던 문제 → `changed` 플래그로 `of.call(this, input, init)` 전송. (이게 없으면 V1~V3/C3 의 photoContext 가 서버에 도달하지 않음) |

## 검증 (모든 유료 실호출 0 · fetch 모의)

### 1) 신규 `worker/test_voice_textone101.mjs` — **74 PASS / 0 FAIL**
LIVE 14문항과 같은 입력:
- **A. `/api/vision mode=ask`** — Q1~Q3(`appMode=tow`) · D1~D3(일상) · T1~T2(`appMode=life`, 계속 말로 askPhoto 가 보내는 값): 모두 "이 문장 하나만 딱 가져와 / 여기서 첫 문장만 읽어 줘 / 딱 한 줄만" → 모델이 여러 문장 응답을 줘도 **원문 정확히 한 문장** `[라이드케어] 긴급출동비 청구· 쿠팡 출동해 주신 아래 건의 출동비를 청구해 주세요.` · 응답 `oneSentence:true` · 프롬프트에 ONE-SENTENCE 분기 · 일반 2~5문장 규칙 제외 · tow ask 는 MODE_VISION_TOW 5항목 문단 없음(문서 예외) · 이미지 content(image_url) 전달.
- **A-N** 비인용 회귀 — "이 부품이 뭐야?"(tow) 일반 ask 2~5문장 규칙 유지·답 2문장 그대로(안 자름) · "한 문장으로 요약해 줘" 는 원문 인용 분기 아님.
- **B. ask 비용 집계** — ask 1회 → KV `ai_cost_v1:m:*` calls 1 · `gpt-6.1-terra` 1회 · in 2500/out 70 · usd 0.00285 → `GET /api/ai-usage` calls 1·usd 0.0029 · ask 2회째도 누적 0.0057 · 키 없으면 403.
- **C. `/api/vision mode=auto`** — V0: `result.ocrText === 사진 원문(줄바꿈 보존, 5문장 전체)` · 프롬프트 ocrText 지시+스키마 · 일상/tow 둘 다 · `docText` 별명 정규화 · 글자 없는 사진은 `ocrText:""` · auto 비용 기록 유지(calls 4).
- **D. 채팅 POST / + photoContext** — V1~V3·C3(문자열 JSON) · `docText` 별명: `reply === 원문 첫 문장` · `model:'fast-860x-photo'` · **LLM/비전 호출 0** · 원문 없는 구형 photoContext 는 "원문 글자가 저장돼 있지 않아…" 솔직 안내 · "사진 속 내용 한 문장으로 요약해 줘" 는 직답 안 가로채고 일반 채팅(모델 호출 1) · 기존 "차량 몇 대야?" 직답 회귀 없음.
- **E. 채팅 POST / 사진 없음(C1)** — 일반 채팅 모델 1회(비전 아님) · 모델 되묻기 그대로(질문 메아리 아님).
- **F. 채팅 POST / + body.image(C2)** — 비전 ask 1회 호출(이미지 image_url) · 인용 분기 · `reply === 원문 첫 문장` · `model:'vision-ask'` · `params.visionAsk=1/oneSentence` · 비용 집계(calls 1·0.00285) · 일반 질문은 일반 ask(2~5문장) · 비전 실패 시 `vision-ask-fail` 솔직 안내 · 짧은 비이미지 값은 무시하고 일반 채팅.
- **G. 추출 경계** — 날짜·소수·링크 점 보존 · "사진 속 첫 문장: \"…\"" 라벨/따옴표 제거 · `[라이드케어]` 대괄호 원문 보존 · `전달:`/`[Web발신]` 껍데기 줄 제거.

### 2) 프론트 로컬 브라우저 실기 (`_101_local_browser_test.py`, Playwright 412×915 · 로컬 http 서버·워커 모의) — **10 PASS / 0 FAIL**
실제 v905b 앱 스크립트를 브라우저에서 실행(네트워크는 워커만 모의 응답, 나머지 차단; 시험 하네스로 rk-v816l 자동 닫힘 2600ms 만 연장 — 제품 코드 무변경):
- B0~B2: 앨범 사진(#ctCamFile) → auto 판독 1회 → `__talkCamLastRes.ocrText` 저장 · `__rk860xPhotoCtx.ocr === 원문 길이(109)`.
- B3~B5: **계속 말로 "여기서 첫 문장만 읽어 줘"** → true · **ask 1회 · 재판독(auto) 0회**(이전엔 auto 재판독→30초 멈춤·판독 카드 2장) · ask 본문 `mode:ask, q, appMode:'life'`, image 동봉 · 화면에 원문 한 문장 답 말풍선.
- B6: **계속 말로 "이 문장 하나만 딱 가져와"** → true(이전엔 무시) · ask 1회 · `appMode:'life'`.
- B7: 회귀 — 계속 말로 "다시 분석해봐" → auto 재판독 1회 정상.
- B8: 카메라 닫고 글 "딱 한 줄만" → `POST /` 본문에 `photoContext.ocrText`(원문)·`category:document` 동반(수리된 fetch 래퍼 확인).
- B9: 페이지 에러 0. 스크린샷: `_101_shots/B_after_q2_412.png`, `_101_shots/B_after_chat_412.png`.

### 3) 회귀 (worktree c847586 + 수리) — **전부 PASS**
`test_knowledge_bundle.mjs` 42/42 · `test_model_watch.mjs` 122/122 · `test_router.mjs` 142/142 · `test_worker_v866.mjs` 42/42 · `test_worker_v873.mjs` 62/62.

## 못 한 것 / 한계
- 실서버 배포·실모델 실호출 0 → 실제 gpt-6.1-terra 가 새 one-sentence 프롬프트·ocrText 스키마대로 답하는지는 모의(모델 응답 fixture)로만 확인. 실호출 1회(약 ₩4)로 실증 가능.
- 워커 라우터(56번) ON 경로에서의 ask 는 무변경(직접 OpenAI·비전 경로만 수정). 56 라우터는 vision 체인 별도 설계라 이번 범위 밖.
- 모바일 실기기(폰) 검증 0 — 로컬 헤드리스 412×915만.
- `ocrText` 품질은 모델 판독에 달림(스키마·보존·정규화·추출은 코드로 보장). 아주 긴 원문은 1500자 상한.
- 실서버 LIVE (v905b) 는 여전히 수리 전 — 배포·push 안 함.

## 배포 시 할 일
1. worker: canonical(/workspace/work/rekka-seo/worker/worker.js)에 `worker_v906_101.patch`(또는 `git am worker_v906_101.patch`) 적용 — 기준이 wt-kb-inject c847586 이므로 95+KB 패치가 먼저/함께 canonical 에 반영돼 있어야 함. 그 뒤 `worker.js`(+기존 `model_watch.js`·`rekka_knowledge.js`·`ai_router.js` 모듈) 배포.
2. frontend: `assets/rk-talk-cam-v803.js`, `assets/rk-v860x.js` 반영(+ CDN 캐시 회피용 `?v=` 올림) 후 배포.
3. 배포 후 실호출 확인: `/api/vision mode=ask appMode=tow` "이 문장 하나만 딱 가져와" → 원문 한 문장 · `/api/ai-usage` calls 증가 · `/api/vision auto` 응답 `result.ocrText` 존재.
