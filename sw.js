/* v800 — 🎙 레키 음성 2단계 인식·이해 파이프라인(받아쓰기 gpt-4o-transcribe + /api/intent + 원거리·카메라 분석·되묻기·기억):
   · assets/boot/m25209b.js?v=800 · m25209c.js?v=800 (음성 모듈만) · sw rekka-24h-v800b */
/* v814 — 2026-12-20: [투명] 모드 전용 반투명 유리 자판 2종(천지인·두벌식)+[기본 자판](발광 ● · blur 0 · 밝은 유리 0.30~0.34) · 투명 ON 마감(홈 5/20 숨김·말풍선 5.5초 자동 페이드·kb-open 바닥 여백 0) · 구난동의서 현장 동의 녹음 복원(m56854·안내 1줄·PNG 완료 시각 각인) · 모든 문서(동의서·요금표·계산서·가입·문서 스캔) 제목·소분류 형광 불빛 1규칙(3탭 ● 빨강 점·#dsKmAmt 옅은 빨강) · CCTV 1줄 도구 바[●녹화][📷캡처][＋화면추가][↻새로고침]·에러 1장·좌표 자동 폴백·개별 톡 100% 전체확대(뒤로가기 역순) · 경로 지도 출발(파랑 링)/도착(빨강 링) 핀 터치 팝업 + 상단 요약 탭 박스(최대 3건·최신 적용순·● 완료 불빛·[요금표]) · 매송→비봉 근거리+행정구역 우선 지오코딩 · fitBounds 패딩 · 멀티 모니터 높이 변경 시 가로 100% 유지 · 생활편의 역순 뒤로가기(LIFO) · talk.html?v=814 · talk-mode.css/js?v=814 · rk-cctv-v813.css/js?v=814 · rk-room-v773·rk-life-v731?v=814 · sw rekka-24h-v814 */
/* v813d — 2026-12-20: ① 형광 불빛 1규칙 통일 — CCTV «실시간/4+1» 선택 상태와 같은 하늘·시안 형광 테두리(box-shadow glow + crisp border · blur 0): 상단 큰제목 바 활성 탭(내 모음·도로 CCTV·경로 지도·표준 요금표 등) · 표준 요금표 3탭(동의서/요금표/계산서)·1견인/2구난·하체작업/특수용도형/회차비·1~5구간 헤더·선택 금액 셀 ② 거리 줄 «+ |» 얇은 세로 막대(ds-kmdiv) 제거 ③ 경로·지도 빨간 기본 핀 → 4+1 CCTV 지도와 같은 동그란 파란 레키 핀(흰 테두리·원형·그림자) 통일 — 경로 지도(출발·경유·도착·내 위치) + 멀티 모니터(경로·지도 타일) ④ (steering) 4+1/1창 CCTV 하단 컨트롤·‹ › 화살표 가독성: rgba(8,18,36,.58) 짙은 반투명 유리 + rgba(255,255,255,.45) 테두리 + 선명한 흰 아이콘(녹화 ● 초록/빨강 유지 · blur 0) ⑤ (steering) 말림 미니 바 상태 HUD 자막을 미니 바 바로 아래(bottom+6px)로 — [⏸ 재생/정지]·[⤢ 크게] 무겹침 · 미니 바 제목 «화면» → 실제 이름(멀티 모니터 등) ⑥ (점검) 뒤로가기 LIFO — 멀티 모니터(T자)·CCTV(1창/4+1)·유튜브·투명 모드 ON 역순 1겹씩 닫힘 확인 · talk.html/talk-mode.css/js?v=813d · rk-cctv-v813.css?v=813d · sw rekka-24h-v813d */
/* v813c — 2026-12-20: ① 멀티 모니터 칸 수별 고정 레이아웃(1칸 전체 · 2칸 위/아래 · 3칸 T자: 위 1 넓게 100%×52% + 아래 2 나란히 50:50×48% · 4칸 2×2 · 5~6칸 위2·중간2·아래1~2 — 3열 국수 가락 폐지 · 빈 카드 컴팩트·중앙 정렬 · 우측 44px 여백 제거) ② 채팅창 투명 모드 [투명] 토글(localStorage rk_chat_trans_v1 · 뒤 화면 100% + 반투명 유리 「화면 위에 화면」: 고정/자동/말림·입력칸·바닥 3버튼·말풍선 rgba(8,20,40,.34~.48)+흰 글씨 text-shadow · blur 0 · 빈 배경 터치 통과) ③ HUD 자막 유튜브 영상 하단 가장자리로 ④ 노래방 검색 짧은 결과 하단 배경 정리(톡방 비침 0) ⑤ 부채꼴 캐러셀 설명·힌트 1줄 마감(경로 · CCTV · 보험사 / 좌우 스와이프 · 가운데 톡) · talk.html?v=813c · talk-mode.css/js·karaoke?v=813c · sw rekka-24h-v813c */
/* v813b — 2026-12-20: ① 자동차 앞유리 HUD 반투명 반사 글씨 자막(내 입력/발화 → 레키 답변 같은 자리 교차 페이드 → 5초 뒤 페이드아웃) ② kb-open 1줄 미니 필름 바(44px: 썸네일/제목·[⏸/▶]·[✕]) · 서류 특이사항 입력 유지 · kb-open 중복 파장 1곳 ③ 유튜브 확장 빈 공간 0(세로 2열 스크롤 리스트·n=10) · 빈 영상 1터치 인기 칩(트로트·7080 발라드·렉카 뉴스·인기 쇼츠) · placeholder 아담하게 ④ 레키 노래방 마감(검색 카드 터치 즉시 재생+키보드 닫기+무대 스크롤 · 은성반주기 우선 정렬 · 레키 패밀리 응원단 40% 반투명 워터마크+ON/OFF · 결과 없음 하단 여백 · 검색→뒤로가기 무대 1겹 복귀) ⑤ 멀티 모니터 우측 둥둥 스피커 동그라미 삭제 · talk.html?v=813b · talk-mode.css/js·karaoke?v=813b · sw rekka-24h-v813b */
/* v813 — 2026-12-20: 뷔페집 원터치 세트 4종(출발·서류·이동·휴식) · 4갈래 가입 세트 · 3×3 단축번호/.vcf/이름 전화 · 피드백 키보드 상단 고정 · 레키 모션영상 숨김+파장 반응 · 노래방 중복제목/밝은 톤/에코 1/3/모니터링 기본꺼짐/홍보영상 숨김 · CCTV 통일 마감(형광 알약·확대버튼 삭제·필터 지도 맨위 개수·핀 클러스터·폴백 다시찾기·4칸 라이브/예비교체·2-2 하늘빛) · rk-cctv-v813.css/js · talk-mode.css/js?v=813 · talk.html?v=813 · sw rekka-24h-v813 */
/* v812 — 파란 원조 레키 캐릭터 슬롯(character:'blue') 1:1 라이브 모션(assets/rekki-daily-motion.mp4 · 무대↔큰 아바타 1개 유지 · PNG 폴백)
   · 채팅방 마감(사람 아이콘 삭제 · 파장 말풍선 통합 · 타건음 입력칸 안 · 힌트 아래로) · 전 화면 100% 확장 · 은은한 ‹ › · 역순(LIFO) 뒤로가기
   · CCTV 실폰 마감 12건 + 지도 필터 탭 [전체·고속도로·국도] + [일반|위성] + 2-1 목록 잘림 0 + 2-2 설명서 폴백 버그 수정
   · rk-cctv-v812.css/js · m85303.js · talk-mode.css/js ?v=812 · sw rekka-24h-v812 */
/* 렉카연대 24시 — 홈 화면 앱(PWA) 서비스 워커
   캐시 | 네트워크 어느 쪽이 실패해도 페이지는 그대로 열리도록 모든 단계에서 예외를 삼킨다. */
/* v799 — 레키 패밀리 4인 문짝 로고를 원본 공식 로고(logo-orb.png)로 정확 합성(Network.Service · 1599-4984 · 렉카연대)
   · rekki-fam-{son,daughter,mom,dad}-v799.webp · rk-v794.css/js ?v=799b · sw rekka-24h-v799b */
/* v798 — 캐시 판올림(사장님 지시 2026-12-18): 레키 패밀리 4인 새 기준컷(600×600 webp) 교체 ·
   1:1 대화방은 새 «아들 레키» 고정 표시(엄마·아빠·딸은 대화 행동이 준비될 때까지 숨김 · 가족 선택 바 #rkfam-pick794 숨김 ·
   목소리 피치 자동 전환 정지) · 호흡/부유 · 말할 때(is-speaking) 울렁임·립싱크 링·경광등 발광 ·
   대기 시 경광등 깜빡임·4각 별빛 반짝임·광택 스윕 · 톡/호명 리액션
   · rk-v794.css/js ?v=798d · sw rekka-24h-v798d */
/* v797 — 캐시 판올림(사장님 마무리 다듬기 2026-12-18):
   ① 도로 CCTV 지도 상단 1줄 — 좌측 상단 슬림 반투명 유리 칩(내 위치 탐색 반경 15km · 카메라 N곳) ·
      우측 상단 [일반|위성|지형|교통정보] 슬림 유리 알약 탭(잘림 0 · 393px 좌우 겹침 0) · 지도 조작 단추 그 아래부터
   ② 레키 TV 8분할 `• 네이버` 칸 — 뉴스 피드가 하단 [NAVER 검색] 바와 겹치지 않게 위로 올림
   ③ 노래방 [가사 무대] — 가사를 무대 상단 전용 어두운 반투명 패널로 올려 레키 가족 그림과 분리 · 글씨 밝고 또렷하게
   ④ 8분할·4분할 칸 우상단 [⤢] 1분할 확대 아이콘 · 소리 켜진 칸 한 번 더 톡 = 1분할 크게 보기 · [축소 · n분할 복귀]
   ⑤ 권한 팝업 «허용 창을 띄우는 중…» 4초 타임아웃 안전장치 · 이미 denied 면 재안내 토스트
   · rk-v797.css/js · rk-v792.js · rk-perm-v655.js · rk-upd-v711.js v797 · sw rekka-24h-v797 */
/* v796 — 캐시 판올림(사장님 지시 2026-12-18):
   ① 대형 PC·TV 멀티 와이드 상황실 — 칸 수 2·4·8·10·20·30·40·50·100, 100칸은 넓은 화면에서 12열 CSS 그리드,
      보이는 칸만 라이브 연결(동시 3개) · 나머지는 «대기 · 보이면 연결» 경량 카드(content-visibility)
      · 사고·IC통제가 잡힌 칸은 경광등 테두리 점멸, 일반 돌발은 소리 없이 조용히
   ② 노래방 「가사 무대」 — 유튜브 영상은 화면 밖으로 물리고 소리만 재생, 레키 패밀리 무대 위 큰 가사,
      재생 시간에 맞춰 왼쪽→오른쪽 노래방 스윕 · 가사 넣기 · ±0.5초 싱크 · [반주 영상 보기] 토글(기본 켜짐)
      · 조명은 적당하게(무대 빛·네온 낮춤) · 가족 4인 마이크 교대 + 탬버린·박수 응원
   ③ 사용설명서·[구성]·업데이트 배너 v796 최신화 · rk-wall-v796.css · rk-kara-v796.css/js
   ④ sw.js 구문 오류 수정 — CORE 목록의 «rk-v794.css?v=794g,» 뒤 따옴표가 빠져 v795b 부터 sw 전체가
      읽히지 않았다(오프라인 캐시·판올림이 멈춤) → 한 줄로 바로잡음
   · sw rekka-24h-v796 */
/* v793 — 캐시 판올림(사장님 지시 2026-12-18 11:4x~12:1x · 실기기 스크린샷 1000034174):
   ① 상단 3방 슬림 인디케이터(◀ 유리 폴더 · ● 레키 TV · 멀티 모니터 ▶) — 유리 폴더·레키 TV·멀티 모니터 어디서든 늘 보이게(sticky),
      현재 방만 형광 네온 알약 · 톡 또는 본문 좌우 스와이프로 방 이동 · 가운데 제목이 기울어져 미끄러지는 전환(rk-chrome-v793)
   ② 대문 하단 [4채널 멀티×20][플랫폼 홈][뒤로가기] 납작한 흰 바 → 도톰한 반투명 유리 «플로팅 조종 캡슐»(끌어서 이동 · 이 폰에 기억)
   ③ 만능카메라 결함 5건 — 예약 녹화 기본 접힘(0초부터 셔터·특이사항이 눌린다) · 돌발 소식 배너는 위 머리줄/3탭/창 머리줄을 덮지 않는다(아래 얇은 1줄 띠, 창이 열리면 숨김, X 누르면 30분 쉼)
      · 타임마크 미리보기 막대바 위 · 모드 안내문/머리줄 겹침 정리 · 사업자등록증 6칸(상호·번호·대표자·주소·업태·종목)+손글씨 표 행/열 원문 구조화(rkCamOcrFill·rkCamOcrAsk)
   ④ 현장 출동 표준 세트 [현장 4컷·ERP] — 계기판 4컷 거리 자동계산 · 차량·하체 4컷 · 크레인/윈치 · + 추가 장면 보태기(모자란 항목만 보충)
      · 항목별 신뢰도(높음/보통/낮음) · 번호판 확대/정정 → rkLearnLog · [표준요금 계산][구난동의서][ERP 규격]
   ⑤ 멀티 모니터 「0 돌발」 고침(15→40km 차례로 조회·6시간 캐시) · 순찰 레인 흰 막대/파란 네모 정리 · 레키 레이저 포인터(rkLaserPoint) · 로딩 스피너
   ⑥ 브랜드 슬로건 확정 «미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께» · 레키 패밀리 최종본(가족나들이 v11)
   · sw rekka-24h-v793 */
/* v786 — 캐시 판올림(사장님 확정 지시 2026-12-17 21:12~21:21): 스마트폰 표준 UX(톡 탄력·꾹 눌러 자리 교환·스프링 복귀) · 바둑판 자동 확장(2→4→6→8) · 두 손가락 핀치 · 방별 기본 모니터 테마(재접속 모듈 순환·네이버) · 멀티 전국 관제 1:2/1:4 · 비율 칩 우측 상단 · 화면 크기 세로 막대 삭제 · 부채꼴 최근 창 독 · 3D 레키 클립 순환 · daily 대화방 별빛 빈 화면 고침 · 말하는 레키의 입·번호판(rk-ux786) */
/* v785 — 캐시 판올림(사장님 실기기 캡처 2026-12-17 20:44 · 지시 #114577·#114594): 1:1 음성방 무대 25% 슬림(레키 76%) · 「다시 연결」·「듣고 있어요」 상태 충돌 제거(link 상태·타이머 멈춤·3회 뒤 안내) · 말풍선 자막 끊김 0(답변 전체·끊기면 …표시 후 이어 말하기) · sw rekka-24h-v785 */
/* v784c — 비율 칩 손가락 크기(단추 높이 26px) · v784b — 서비스 워커가 통째로 안 읽히던 것 수정(사장님 앱 캐시 판올림) : 아래 v769 주석이 주석을 닫은 뒤 «: 홍보영상을…» 이라는 문장으로 이어져 v769부터 sw.js 전체가 구문 오류로 읽히지 않았다 → 그 한 글자를 주석 안으로 넣어 바로잡음(오프라인 캐시·판올림이 다시 살아남) */
/* v784 — 캐시 판올림(사장님 지시 2026-12-17 20:09): 2중 분할 3단계 비율 — 1:1 → 1:3(레키 1 : 보는 화면 3) → 전체(보는 화면 100% + 레키는 오른쪽 아래 «화면 속 작은 창») · 좁아진 레키 칸은 하단 도킹·칩 축약으로 잘림·겹침 0 · 비율 칩 [1:1][1:3][전체] · 판올림 784 · sw rekka-24h-v784 */
/* v783j — 캐시 판올림(2026-12-17 20:0x): 1:1 대화방 유튜브 검색어에서 «에서 … 검색» 이 남던 것(사장님 실측 #221) — rkWebQ 로 곡명만 · rk-fin-v665 ?v=775b · sw rekka-24h-v783j */
/* v783h — 캐시 판올림(2026-12-17 19:5x): 유튜브·네이버 검색어 다듬기 — «유튜브에서 김범용 겨울비는 내리고 검색» 이 «에서 … 검색» 으로 남아 엉뚱하게 검색되던 것(사장님 실측 #221) · 노래방에서 ○○ 틀어줘 = 레키 노래방에서 바로 · sw rekka-24h-v783h */
/* v783g — 캐시 판올림(사장님 확정 2026-12-17): 2-2 설명서를 밀어 읽는 도중 몇 초마다 맨 위로 튀던 것 — 다시 그릴 때마다 scrollTop=0 으로 되돌리던 v783 규칙을 «페이지가 실제로 바뀔 때만» 으로 · 판올림 783g · sw rekka-24h-v783g */
/* v783f — 캐시 판올림(사장님 확정 2026-12-17): 2-2 설명서 «불편사항·개선사항은 피드백해 주세요» 줄을 스크롤 밑이 아니라 2-2 화면 하단 «붙박이 바»로(sticky·bottom:0) · 설명서 마지막 내용이 바에 가리지 않게 아래 여백 확보 · 판올림 783f · sw rekka-24h-v783f */
/* v783e — 캐시 판올림(사장님 확정 2026-12-17): 메인 모니터 톡톡 간격 0.65초 — 손가락 두 번 톡이 진입/해제로 갈리지 않게 */
/* v783d — 캐시 판올림(사장님 확정 2026-12-17): 메인 모니터 톡 = 곧바로 전환 · 톡톡은 한 번으로(빠른 둘째 톡 무시) — 실기기에서 톡톡이 진입/해제로 갈리지 않게 */
/* v783c — 캐시 판올림(사장님 확정 2026-12-17): 전체화면 머리줄 겹침(보기 전환 2창/1창/4+1 ↔ 실시간·녹화 검색) 정리 · 회전(가로 꽉찬 화면)은 영상이 화면을 꽉 채우고 단추만 남김 · sw rekka-24h-v783c */
/* v783b — 캐시 판올림(사장님 확정 2026-12-17): 「레키가 읽어드려요」 줄을 2-2 설명서로 · 부분 HTML·늦게 붙는 모듈까지 지켜봄 */
/* v783 — 캐시 판올림(사장님 확정 2026-12-17): 01 고속도로 CCTV 1줄 헤더[도로 CCTV][모니터][2-1 목록][2-2 설명서][✕] · 2-1/2-2 가로 넘김 · 1페이지 맨 아래 피드백 줄은 2-2로 · 「안내 펼치기」가 「레키가 읽어드려요」 줄을 덮던 겹침 제거 · 상황실 4+1(메인 1 위 + 4채널 아래) 칸 톡 → 15초 일시 전면노출(형광 점멸 + [고정/해제]) · 메인 [전체화면]·[톡톡]·[회전] 실기기에서 안 되던 문제 수정(앱 안 CSS 전체화면) · 영상 목록 한도(950/950)여도 최근 목록 유지 */
/* v782 — 캐시 판올림(사장님 지시 2026-12-17 16:58~17:13): 첫 화면 3층 단순화 — 기본 2분할(3D 레키 | 내 위치 CCTV) · 3D 레키 톡 = 1:1 대화 직행 · 대표 6칸 · 맨 아래 1줄(검색·앱 전체·🌐 언어) · 메뉴 원터치 실행 · 대화방 레키 한 마리 · 🌐 머리줄 이동 · 1·2·3 포트폴리오 (rk-home3-v782) */
/* v781 — 캐시 판올림(사장님 지시 2026-12-17): «화면은 꽉 차게 · 조작은 유리 안쪽 · 메뉴는 아래 가로 막대바» — 만능 카메라·서류·요금 4단계 / 레키 노래방 / 5개국어 통역 / 4채널 멀티뷰 (rk-quad-v777) */
/* v778 — 캐시 판올림(사장님 지시 2026-12-17 16:31·16:36): 01 고속도로 CCTV 지도 터치 = 진짜 전체화면(위로 튀어 검색칸을 덮던 문제) · [모니터 | 목록·안내] 2페이지 가로 넘김 · 바깥 단추 1줄 · 다시 연결 중 8초 뒤 다음 CCTV로 */
/* v777 — 캐시 판올림(사장님 지시 2026-12-17): LIVE TV 모니터 바로 아래 「고정 탭(자주·전체 + 6대 맥락 세트)」 + 「가로 막대바」(63개 · 자주 누른 순 · 톡=모니터 · 두 번 톡=가득 · 한 세트 연결 · 5개국어 통역 · 글쓰기) */
/* v783k — 캐시 판올림(사장님 실기기 캡처 2026-12-17 19:24): 멀티 모니터 — ① 어두운 관제실 판 위 머리줄·모니터 이름표·구역 제목을 밝은 글씨로(#f8fafc/#cbd5e1) ② 떠 있던 [레키에게·정산·서류·4984] 바와 🌐 ENG 를 모니터 바로 아래 «빠른 실행 줄»[4채널 멀티·4+1 상황실·레키에게·정산·서류·4984]로 옮겨 아래 카드(15·16번)를 덮지 않게 · 아래 4칸 카드는 잘림 없이 */
/* v783i — 캐시 판올림(사장님 실기기 캡처 2026-12-17 19:24): 멀티 모니터 — ① 어두운 관제실 판 위 머리줄·모니터 이름표·구역 제목을 밝은 글씨로(#f8fafc/#cbd5e1) ② 떠 있던 [레키에게·정산·서류·4984] 바와 🌐 ENG 를 모니터 바로 아래 «빠른 실행 줄»[4채널 멀티·4+1 상황실·레키에게·정산·서류·4984]로 옮겨 아래 카드(15·16번)를 덮지 않게 · 아래 4칸 카드는 잘림 없이 */
/* v788 — 캐시 판올림(사장님 실기기 제보 2026-12-18 05:12·05:45 · 지시 "레키 알려줘"):
   ① 내 위치 지도 — 손으로 줌·이동하면 자동 복귀를 멈춘다([내위치]에서만 복귀) · 지도 안 핀치는 지도 몫
   ② 멀티 「전국 관제 지도」 — 짧은 톡 = 공개 라이브 전국관제 · 내 위치(3D 레키)·시·도 경계·관제 핀 표시
   ③ 레키 판독 — 경유지 캠프 적재물 하차 시간당 50,000원 · 윙 열린 사진의 적재물 실림 구분 */
/* v789 — 캐시 판올림(사장님 지시 2026-12-18 「하루 한 번씩 레키 변하는 모습을 만들어서 업데이트 적용해」·「레키도 본인이 변하는 걸 입력해서 자기학습 개발하도록」·「움직이는 행동도 자기가 만들어서 적용하게끔」):
   ① 대문 인사 줄 아래 「오늘의 레키」 알약 · 1:1 대화방 머리줄 썸네일 칩 → 톡하면 오늘의 변신(5초 무한 반복 영상, 실패 시 김 나는 모드 그림 폴백)
   ② assets/rekki-daily.png · rekki-daily-motion.mp4 · rekki-daily.json · rekki-daily-history.json(날짜·테마·특징·한마디·본인 분석 selfCheck·화면 분석 screenCheck 누적)
   ③ 레키 자기학습 — 오늘 변신+지난 이력을 실시간 세션 지침(bizText·system note)과 글 대화 memorySummary 에 자동 주입 → 레키가 자기 변화를 기억하고 대화에 반영
   ④ 원조 레키·3D 동작 클립·1:1 무대는 그대로 */
/* v791b — 캐시 판올림(사장님 지시 2026-12-18 09:0x · 실기기 캡처 동그라미 «투명»): • 유튜브·• 네이버 미니 카드의 [검색] 버튼을 흰 불투명 박스에서 완전 투명(background: transparent + 얇은 반투명 테두리 + 밝은 글씨)으로, 입력칸 ▼ 도 밝게 — sw rekka-24h-v791b */
/* v791 — 캐시 판올림(사장님 지시 2026-12-18): 1:1 대화방 무대·손님맞이 칩·레키 패밀리 가족 나들이 컷 · 레키 자가 화면 감지기 · 관리자 전용 화면 점검 + 권한 분리(RBAC) · 미니 카드 프리뷰(NAVER·YouTube) 완전 투명 · 모니터 안 제어 버튼 유리 동그라미 통일 */
/* v791d — 캐시 판올림(2026-12-18 자가점검 「방송·즐길거리6 ↔ EN」 겹침 33회 제거):
   ① 자가 화면 감지기 글자 겹침 판정을 «실제로 보이는 부분» 기준으로 — 가로 스크롤 줄 밖으로 잘려 나간 칸은 빼고 견주고,
      한쪽이 다른 쪽 밑에 깔려 안 보이는 경우(3D 레키 칸 안내 말풍선 ↔ 오늘의 레키 단추 알약)도 겹침으로 세지 않는다
   ② 고정 메뉴 탭 줄 오른쪽 끝 10px 은 부드럽게 지우고 탭 줄과 [통역] 사이 간격 4→6px — 끝에서 잘린 칸이 EN 단추 쪽으로 비어져 보이지 않게
   ③ rk-inspector-v791.js?v=791d · rk-dockbar-v777.css?v=791d — sw rekka-24h-v791d */
/* v801d — 사장님 지시 2026-12-18 20:34: «아들 레키» 글씨 빼고 «레키»로 통일
   · talk.html · talk-mode.js/css: 제목·alt·aria-label·첫 인사 «레키» · 캐시 쿼리 ?v=801d
   · rk-v794.js: 1:1 대화방 배지 «레키가 응대 중»(가족 내부 키 son·숨김 선택 바 그대로) · ?v=801d · sw rekka-24h-v801d */
/* v801k — 사장님 지시 2026-12-18 21:53: talk.html 상단 소개 카드 «말만 하세요. 위는 앱, 아래는 레키.» 왼쪽 그림을 레키 동생(딸 레키)으로 교체
   · 레키 동생 이미지(rekki-fam-daughter-v799.webp)로 4초 살아 움직이는 3D 모션 생성 — 눈 깜빡·환하게 웃음·차체 살랑 흔들림·뒤 크레인 갈고리 살짝 흔들
   · assets/rekki-fam-daughter-idle.mp4 · .webm (512×512 정사각 · 무음 · H.264 yuv420p · faststart) · 정지 <img> → <video autoplay loop muted playsinline poster=딸 이미지>
   · talk-mode.css/js?v=801k · rk-v800u.js?v=800u8 (talk.html?v=801k) · sw rekka-24h-v801k */
/* v801s — 사장님 지시 2026-12-18 23:18~23:20: talk.html ① 채팅방 두 손가락 핀치로 말풍선 글씨 크기 조절(0.8~1.5, localStorage 유지·말로 “글씨 크게/작게/원래대로”) ② 유튜브 아래 추천 목록을 얇은 가로 1줄 스와이프 카드로 변경(플레이어 크게 유지, 목록 숨김/다시 보기 유지)
   · talk-mode.css/js?v=801s · rk-v800u.js?v=800ug (talk.html?v=801s) · sw rekka-24h-v801s */
/* v801r — 사장님 지시 2026-12-18 23:1x: 대문 [말로 바로 물어보기] → talk.html?v=801r&auto=1 직통 + 네이버 공식 규칙 + 관리자(4984) 탭 분리
   · ① 간편 대문 #rk800-gate 첫째 빨간 버튼 data-rk800a="voice" → 예전 1:1 실시간 통화방 대신 talk.html?v=801r&auto=1 직통
     · talk.html?auto=1 첫 진입 시 자동으로 [레키와 대화] 연속 대화(state.continuous=true) 켜고 startRec() 시작(마이크 권한 거부 시 안내 말풍선만+안전 해제)
     · 셋째 [레키 톡방으로 말하기] = talk.html?v=801r
   · ② 네이버 공식 규칙 “네이버에서 ○○○ 검색해 줘”를 네이버 패널·[? 사용법]에 표기 · 검색어 없을 때
     “말해 보세요: ‘네이버에서 ○○○ 검색해 줘’” + 추천 검색 칩(주변 맛집·부곡동 날씨·삼천당제약) + 초록 [네이버 열기]만 심플하게(4개 큰 버튼 제거)
   · ③ [전체 메뉴 한눈에 보기]에 🔒 관리자 탭 분리 — 청구·견적·회원결재·정산·서류함·라이드 ERP·작업일보·출동 관제·광고현황 관리를 일반 4분야에서 빼내 잠금
     · 클릭 또는 말로 “관리자 열어줘”/“4984” → 비밀번호 4984 확인 후 출동 관제·청구·견적·정산·서류함·광고현황 세트 열림
   · talk-mode.css/js?v=801r · rk-v800u.js?v=800uf (talk.html?v=801r) · sw rekka-24h-v801r */
/* v801q — 사장님 지시 2026-12-18 22:5x: talk.html ① 포개기 스택(+× 닫기·1칸 남으면 정중앙 복귀·말로 메인으로 끌어오기) ② 좌우 끝 20% 0.35초 꾹 넘기기·말로 좌우 순환
   · ③ 옅은 빨간 테두리 트랙 전체 메뉴 조합 마퀴(대면 정지·톡 시 위 모니터 안에서 열림) ④ 우측 벽면 28px 반투명 볼륨·음소거 바
   · ⑤ 음악/유튜브 재생 중 🤫 쉿 자막 모드(재생 유지·레키 프로필 배지·TTS 없이 말풍선+상단 자막·볼륨 바에서 소리 낭독 강제 켜기)
   · 전화/문자 문맥 유지: "전화 걸어줘"→번호 물음→"010-5194-4972"→tel:01051944972 즉시 연결 + 말풍선 [📞 바로 전화 걸기] 버튼 · sms: 도 동일
   · talk-mode.css/js?v=801q · rk-v800u.js?v=800ue (talk.html?v=801q) · sw rekka-24h-v801q */
/* v801p — 사장님 지시 2026-12-18 22:3x: talk.html 위 화면 3칸(좌 ? 사용법 · 중 메인 · 우 연관 화면) + 투명 유리 알약 탭 줄 + 좌우 스와이프
   · 경로 지도→우측 주변 도로 CCTV · CCTV→우측 내 위치·경로 지도 · 표준 요금표→우측 요금 계산기·구난동의서(본 앱 연결)
     · 유튜브→우측 레키 TV·노래방(본 앱 연결) · 네이버→우측 유튜브 · 좌측은 이 화면에서 말로 시킬 수 있는 [? 사용법] 카드(칩 3~4개)
   · 홈 부제 «말 한마디면 CCTV·지도·요금·서류까지, 필요한 화면만 바로 열려요» · [전체 메뉴 한눈에 보기 (60+)] 4분야 서랍(70개 항목 · 말로 부르는 법)
   · 말로 좌·우 칸 직접 지정: "오른쪽에 유튜브 준비해 줘" → matchSlotAssignCmd → 옆 칸 장전 + 투명 탭 라벨 갱신
   · 스와이프는 상단 바·탭 줄·비지도 패널에서만(touchstart/touchend 가로 ≥45px, 지도/iframe/영상 내부 제외)
   · talk-mode.css/js?v=801p · rk-v800u.js?v=800ud (talk.html?v=801p) · sw rekka-24h-v801p */
/* v801n3 — talk.html 채팅방 지우기: 대상 없이 "지워줘"·"삭제해줘"·"없애"·"비워줘"·"초기화"처럼 짧게만 말해도 지우기로 매칭
   · (사장님 제보 "채팅방 글 지워줘, 삭제해줘. 없애") · 화면 크기 명령(화면 없애)·CCTV·유튜브 등 다른 명령은 그대로 양보
   · talk-mode.css/js?v=801n3 · rk-v800u.js?v=800uc (talk.html?v=801n3) · sw rekka-24h-v801n3 */
/* v801n2 — 실시간 로그(#404·#406·#407) 버그 수정: 무음/배경 소음에 /api/stt 가 도메인 프롬프트를 그대로 되읽는 환각
   · transcribe(): "렉카연대 24시 긴급출동, 레키"·"윈치, 크레인, 하체작업, 프로펠러" 등 프롬프트 되읽기·도메인 키워드 쉼표 나열 5개 이상 → 무음(환각) 판정
     (연속 대화면 조용히 다음 듣기로 복귀 · 일반 모드면 "잘 못 들었어요") · handleUserText 로 넘기지 않음
   · onRecStop(): reason==='nospeech' 면 maxRms ≥ 0.006 강제 전송 제거 · 실제로 rms > 0.014 로 말이 잡힌(recState.heard) 녹음만 /api/stt 전송
   · talk-mode.css/js?v=801n2 · rk-v800u.js?v=800ub (talk.html?v=801n2) · sw rekka-24h-v801n2 */
/* v801n — 사장님 제보 2026-12-18 22:2x: talk.html 에서 "채팅방 글 지워줘, 삭제해줘. 없애" 해도 채팅방 글을 못 지움
   · 말로 채팅방 글 지우기(로컬 즉시 매칭): "채팅방 글 지워줘"·"챗팅방 글 삭제"·"대화 지워"·"채팅 삭제"·"글 다 지워"·"말풍선 지워"·"대화방 비워"·"대화 초기화"·"글 없애"·"다 없애"
   · #bubbles 말풍선 전부 + state.history + 관련 저장소 비움 → 안내 1줄 "채팅방 글을 깨끗이 지웠어요!" + 기본 추천 칩 3개 · 연속 대화는 끊기지 않고 이어짐
   · 톡방 머리줄(.tr-chat-head) 이퀄라이저 옆 [지우기] 버튼 추가(같은 동작) · talk-mode.css/js?v=801n · rk-v800u.js?v=800ua (talk.html?v=801n) · sw rekka-24h-v801n */
/* v801m — 사장님 지시 2026-12-18 22:0x: talk.html 에 [🎙️ 연속 대화] 핸즈프리 모드 + 말로 위 화면 크기 조절
   · 연속 대화: 버튼 한 번으로 말이 끝나면(답변·TTS 종료) 450ms 뒤 자동으로 다시 듣기 · 무음은 조용히 최대 3회 이어가고 24초 넘게 없으면 잠시 멈춤 안내 1줄
   · 말로 화면 크기: “전체 창 열어”(full · 아래는 연속대화 제어줄+입력바만) · “화면 늘려 줘”(78%) · “화면 줄여 줘/원래대로”(58%→36%) · “화면 꺼 줘”(0%) · “화면 켜 줘”(58%)
   · 입력바 [말하기] 옆 [레키와 대화] 토글(켜짐 «대화 중» 점멸 점) · 유튜브 화면 상단 검색창(#ytForm) 제거 + 유튜브 화면에선 “임영웅 노래 틀어줘”만으로 검색·재생 · talk-mode.css/js?v=801m · rk-v800u.js?v=800u9 · sw rekka-24h-v801m */
/* v801h — 사장님 지시 2026-12-18 21:47: talk.html 에서 "유튜브 열어줘"라고 말하면 네이버 패널의 링크 버튼만 뜨던 것
   → 유튜브/youtube·명령 동사를 걷어낸 검색어로 /api/yt-search 호출, 상단 유튜브 뷰에 embed 플레이어를 바로 열고
   아래에 결과 4~6개 목록·재검색 입력·실패 시 외부 검색 링크 폴백 · 레키 답변 문구 "위 화면에 유튜브를 바로 열었어요!"
   + 사장님 제보 "내 목소리 인식을 잘 못해": 마이크 문턱 rms 0.045→0.014 · 끝 침묵 1150→1650ms · 220ms 꼬리 녹음 · /api/stt rms 전달
   · talk-mode.css/js?v=801h · rk-v800u.js?v=800u7 (talk.html?v=801h) · sw rekka-24h-v801j (v801i 다음) */
/* v801i — 사장님 제보 2026-12-18 21:50: 간편 대문(#rk800-gate) 첫 화면 레키가 정지 이미지라 동작이 없음
   · 레키를 3D 살아 움직이는 영상(rekki-3d-idle-listen webm/mp4)으로 교체 · 대문 열림 재생/닫힘 정지 · 톡 건드리면 인사 말풍선 변경 + 톡 튀어 오름
   · 앙증맞게 축소(412×900 190×141 · 360×780 158×117) · 숨 쉬는 빛무리 · rk-v800u.css/js?v=800u6 · sw rekka-24h-v801i */
/* v801g — 사장님 실기기 Chrome 캡처(Screenshot_20261218_205132_Chrome) 지시 2026-12-18 20:51:
   talk.html ① 맨 아래 [📷][입력][🎙️ 말하기] 입력바가 폰 화면 아래로 밀려 안 보이던 것 —
   .tr-root 에 padding-bottom env(safe-area-inset-bottom) + JS visualViewport.height 를 --root-h 로 실시간 반영,
   html/body 100dvh·overflow hidden ② 레키 첫 말풍선 위가 잘리던 것 — 위 앱 뷰 기본 높이 72% → 58%,
   .tr-bubbles justify-content:flex-start + 내용이 들어가면 scrollBottom 0
   · talk-mode.css/js?v=801g · rk-v800u.js?v=800u4 (talk.html?v=801g) · sw rekka-24h-v801g */
/* v801f — 사장님 지시 2026-12-18 20:40: 간편 대문에 [레키 톡방] 메뉴 카드 추가
   · #rk800-gate 셋째 카드 «레키 톡방으로 말하기 — 위 화면 보며 톡·마이크로 바로 시켜요» → ./talk.html?v=801f
   · 셋째 칩 «구난 동의서 서명» · 360×780 대응 세로 압축 · rk-v800u.css/js?v=800u3 · sw rekka-24h-v801f */
/* v800u — UI 8건 일괄: 터치 1톡 확대 · 진입 무음 잠금 · 좌우 스와이프/세로 당김 · 레이더 콘 제거 · 회의모드 사각 테두리 제거 ·
   오늘의 레키 숨김 · 간편 모드 대문(#rk800-gate) 첫 화면 승격(무거운 모니터 지연 로딩) · 자가점검 탭↔EN 겹침 수정
   · rk-v792.js?v=800u · rk-chrome-v793.js?v=800u · rk-v797.js?v=800u · rk-v800u.css/js?v=800u · sw rekka-24h-v800u */
/* v801l — 사장님 실기기 캡처(1000034267) 지시 2026-12-18 21:54: 만능 카메라 [사진 찍기]·[말로] 버튼이 정지 회색이 아니라 살아 움직이는 파장 모양으로
   · [사진 찍기] 셔터 링 두 겹이 아이콘 둘레에서 바깥으로 퍼지는 파동 + 호흡 글로우(rk801jShutterRing/Breath)
   · [말로] 마이크 옆 4개 미니 음성 파장 막대 리듬 + 마이크 둘레 음성 파장 링 — 듣는 중(.rk-listening)엔 더 크고 빠른 빨강·시안 파장, 끝나면 잔잔한 대기로 복귀
   · 46px 높이·기존 폭 유지, overflow:hidden 안에서만 움직여 아래 모드 카드와 겹침 0
   · rk-v797.css/js?v=801l · rk-cam-v793.css?v=801l · cam-sheet.html?v=801l · sw rekka-24h-v801l */
/* v801t — 2026-12-19 토 07:00 매일 루틴: 오늘의 원조 레키 변신 «산타 모자 & 미니 트리 안전출동 레키»(assets/rekki-daily.png·rekki-daily-motion.mp4·rekki-daily.json) + rekki-daily-history.json 2일차 누적(12-18 보관본 유지) + assets/rekki-bank/ 첫 반영(오늘 에셋 17종·패밀리 에피소드) · rekki-daily-v789.js ?v=801t (V=801t) · sw rekka-24h-v801t */
/* v801u — v801t 에 이어: ① 실서버 screenCheck 기록(오늘의 레키 창 열림·5초 영상 재생·지난 변신 2개·pageErrors 0) ② 레키교육 — assets/eden-rekki-sync.json 규칙 41개(네이버 공식 명령·유튜브 1줄 목록·관리자 4984 분리·핀치 글씨·쉿 자막 모드·87노3018 8.5T 구쎈·라이드 ERP 사진 1·2·3단계) + rekki-daily-history.json education 7건 ③ syncLine 실시간 지침 예산 1100→7200자(규칙 전체) · eduLine 글 대화 주입 · rekki-daily-v789.js ?v=801u (V=801u) · sw rekka-24h-v801u */
/* v801v — v801u 버그 수정: 레키 말귀 훅(hookOne)이 아직 로드 전 부팅 스텁(__rkb=1 Proxy)을 감싸면 RKBOOT.call→래퍼→스텁 제자리 재귀(RangeError: Maximum call stack size exceeded)가 나던 것 → 스텁은 건너뛰고 실제 모듈이 올라온 뒤에만 감싸게 함 · rekki-daily-v789.js ?v=801v (V=801v) · sw rekka-24h-v801v */
/* v801w — 부팅 스텁 Proxy 판별 수정(index.html RKBOOT.call: own '__rkb' 로 isStub 검사) → 모듈 로드 전 rkBizSummaryForAi 등을 불러도 RKBOOT.call 제자리 재귀(RangeError) 없이 모듈을 받아 이어 부름 · rekki-daily-v789.js isBootStub 가드 · ?v=801w · sw rekka-24h-v801w */
/* v801x — v801w 의 index.html RKBOOT.call 스텁 판별 변경을 되돌림(정상 로드에서 pageerror 3건 «reading 'act'» 발생 — 부팅 스텁 선행 호출의 기존 동작을 건드리지 않는다) · rekki-daily-v789.js ?v=801w 유지 · sw rekka-24h-v801x */
/* v801y — 사장님 지시 2026-12-19 07:37: talk.html ① 🤫 쉿 모드 자막 띠가 화면 위쪽 가운데에 떠서 유튜브 영상을 가리던 것 → 위 앱 화면 맨 아래(가로 1줄 카드 밑 ~ 빨간 메뉴 띠 위) 얇은 가로 띠로 옮겨 영상·목록·메뉴 띠를 가리지 않음(좌우 넓게 · 최대 2줄 말줄임)
   ② 대화 중 자동 말림(29%)에서 "소녀의 기도 노래 틀어 줘"처럼 새 화면·새 영상을 열면 위 화면이 기본 높이(58%)로 저절로 펼쳐짐(말로 정한 크기·손으로 잡은 높이는 그대로)
   · talk-mode.css/js?v=801y (talk.html?v=801y) · sw rekka-24h-v801y */
/* v801z — 🎬 첫 화면 TV CF 시네마틱 슬로건 인트로(1.8초) → talk.html 직통 + talk.html 첫 인사 말풍선 3기능 안내 카드
   · index.html head 인라인(#rk-cf-css + #rk-cf-tpl → html 에 #rk-cf-splash, 본 앱 CSS·스크립트보다 먼저):
     로열 네이비·스카이블루·골드 light-sweep + 실제 레키 가족 주행 영상(3초 경량 클립 assets/rekki-cf-intro.mp4 308KB · webm 452KB — 패밀리 무비 10.5~13.5초 밤길→아침 해안도로 하이라이트 · autoplay muted playsinline loop preload=auto poster rekki-3d-base.png) + logo-orb
     + 공식 슬로건 2줄 «미래를 보다, 현실을 산다.» / «편리함을 내 손에.» + «렉카연대 · 레키와 함께» + 진행 바 «레키 연결 중...» + [바로 들어가기 ›]
   · 날짜 규칙: localStorage rk_cf_seen_date_v1(YYYY-MM-DD) — 오늘 첫 방문(1회차)만 1.8초 오프닝 뒤 ./talk.html?v=801z,
     같은 날 2회차부터는 대기 없이 즉시 talk.html 로 통과(날이 바뀌면 다시 1회 보여 줌).
   · 약 1.8초 뒤 ./talk.html?v=801z 로 부드럽게 전환(auto=1 없음 — 마이크 권한 팝업 없이 [말하기] 바로).
   · index.html?app=1 · ?mode=full · ?open=… · ?gate=off · #해시 · iframe 이면 스플래시 없이 본 앱 직행(무한 루프 방지).
   · talk-mode.js 메인 프레임 src ./index.html?app=1 · 첫 인사 말풍선에 🎙️ 말하기 · ● 레키와 대화 · 📷 사진 찍기(사물·서류·외국어·현장 무엇이든) 3줄 안내 카드 ·
     talk-mode.css/js?v=801z · rk-v800u.js?v=800uh (구 대문은 __rkCfSplash 로 비활성) · sw rekka-24h-v801z */
/* v802r — 사장님 지시 2026-12-19 08:30: «딸 레키» 차체 색 노랑 → 유광 빨강(레드) 소형 렉카 전면 교체
   · 이미지: assets/rekki-fam-daughter-v799.webp (600×600 · 유광 레드 + 분홍 리본 유지 + 문짝 공식 logo-orb.png 원근 합성)
     — 전면 크롬 테두리 검정 그릴 안 REKKI 엠블럼을 아주 작고 아담하게(옛 93×25px → 44×15px, 약 47%) · 노란 번호판 1599-4984 · 치아 미소
   · 루프 영상: assets/rekki-fam-daughter-idle.mp4 · .webm 교체 (512×512 정사각 · 무음 · 4초 96프레임 · H.264 yuv420p faststart / VP9)
     — 깜빡임·미소·차체 살랑 흔들림 · 첫 프레임 = 빨간 딸 레키 기준컷
   · talk.html 상단 소개 카드 poster·video ?v=802r2 · rk-v794.js 1:1 대화방 딸 이미지 ?v=802r2
   · 배포 직후 CDN(x-proxy-cache)이 ?v=802r URL 에 옛 노란 이미지를 선점 캐시 → 쿼리 ?v=802r2 로 우회
   · rk-v794.js 도 내용 변경됐는데 ?v=801d URL 이 캐시돼 있어(옛 딸 ?v=802r) → index.html·CORE 쿼리 ?v=802r2 로 판올림 · sw rekka-24h-v802r3 */
/* v802 — 2026-12-19 확정(사장님 steering 포함): talk.html 홈(#view-home) 개편 — ① 포트폴리오 무대 카드 3장(레키 AI · 실시간 CCTV · 레키 TV·숏폼 — 좌우로 넘기거나 톡 하면 위 화면에서 바로 열림)
   ② 유리 폴더 5개 한 줄(출동·CCTV · 만능·서류 · 방송·정보 · 생활·내차 · 🔒 관리자) — 톡 하면 그 자리에서 유리 팝오버가 펼쳐져 둥근 컬러 아이콘(기존 메뉴 63개 전부 + 관리자 13개)이 나오고 누르면 view: 화면·본 앱 기능 열림
   ③ 🔒 관리자 폴더는 4984 잠금 화면(입력 또는 말로 “4984”) 확인 뒤에만 출동 관제·청구·견적·정산·서류함·광고현황 아이콘 열림 · “전체 메뉴 보여줘” 음성도 유리 폴더 화면으로
   · 이어서: ④ 연관 세트 자동 세팅(cctv→route · route→fee,cctv · fee→route · youtube→naver, 중복 없음)
   ⑤ 포트폴리오 모서리 겹침(peek) — 스택 2장 이상이면 좌·우 모서리에 이전/다음 대기 카드가 rotate ±4deg·scale .93 유리 테두리로 살짝 겹쳐 보이고 톡 하면 정중앙으로 쓱 (지도·유튜브 드래그·양끝 꾹 누르기는 그대로)
   ⑥ 무대 카드 3D 트랜지션(cubic-bezier(0.22,1,0.36,1) — 중앙→옆 scale .86·rotate ±4deg·후퇴, 옆→중앙 rotate 0·scale 1)
   ⑦ 우측 볼륨 바 슬림·롱(폭 18px·트랙 4px·손잡이 12px·높이 min(210px,52%)·상단 정렬) ⑧ 유튜브 빈 화면 구버전 [틀기] 문구 제거
   ⑨ 첫 인사 «안녕하세요, 레키예요! 무엇을 도와드릴까요?» («사장님» 호칭 전부 제거 · «네!») ⑩ 상태줄 «준비됐어요 · 말씀해 보세요»
      ⑫ 하단 버튼 이름 «톡으로 말하기» · «말로 다 한다»(활성 «대화 중») — 360px 에서도 한 줄

   ⑫ 하단 입력바 2단(입력칸+[보내기] / 만능 카메라·톡으로 말하기·말로 다 한다 3등분) · 말하는 동안 인식 글씨가 입력칸에 실시간
   · talk-mode.css/js?v=802 (talk.html?v=802) · sw rekka-24h-v802f */
/* v802-lock2 — 🔓 사전판 잠금 테스터 자동 통과(사장님 지시 2026-12-19): Play 스토어 비공개 테스터(TWA kr.rekka24h.app)는 잠금 없이 바로 통과 — document.referrer android-app://kr.rekka24h.app · display-mode: standalone · navigator.standalone · ?source=pwa · ?twa=1 · ?tester=4984|rekka → localStorage.rk_prelaunch_ok 저장 · 외부 웹 방문자는 그대로 잠금 화면만 · rk-prelaunch-lock.js?v=2 CORE · sw rekka-24h-v802t */
/* v802-lock1 — 🔒 사전판 임시 잠금(사장님 승인 · 12/26 정식 오픈 전): 외부인은 index.html·talk.html 진입 시 잠금 화면만(1599-4984) · 사장님은 PIN 4984 또는 ?dev=4984 로 통과 · assets/rk-prelaunch-lock.js?v=1 CORE 등록 · sw rekka-24h-v802-lock1 */
/* v802s — 사장님 승인(2026-12-19 «코 같은 분위기의 엠블럼이라 좋아» + «ㅇ»): 파란 레키 3D 영상 3종(idle-listen·thinking·speaking)의 앞판 중앙(두 헤드라이트 사이·미소 바로 위)에 미니 REKKI 엠블럼 합성 — 검정 바탕·얇은 크롬 테두리·선명한 실버 REKKI (승인 시안 레키-아들-동생엠블럼통일-미리보기.png)
   · 각 영상 모든 프레임에서 두 헤드라이트를 추적(NCC 템플릿·서브픽셀)해 이동·회전·스케일을 따라가며 합성 · 원본 512×380 · 20fps · 길이(10.6/9.5/7.2초)·루프 그대로 · AI 재생성 없음
   · talk.html 영상 ?v=802s · talk.html?v=802s · rk-v800u.js?v=802s · sw rekka-24h-v802s */
/* v802s2 — v802s 보정: thinking·speaking 앵커를 idle 기준컷(승인 미리보기 frame 20)에서 잡은 공통 앵커로 다시 계산해 배지를 같은 재질 위치로 재합성(thinking·speaking 4파일 교체) · CDN 선점 캐시 우회 위해 전체 ?v=802s2 · sw rekka-24h-v802s2 */
/* v802s3 — 사장님 지시(2026-12-19): 파란 레키 3D 영상 3종(idle-listen·thinking·speaking) 노란 번호판(1599-4984)을 REKKI 코 엠블럼처럼 선명하게 재합성 — 얇은 검정 테두리·양쪽 볼트 구멍·굵은 한국형 숫자·금속 하이라이트/그림자, 원본 프레임의 번호판 네 변을 프레임마다 추적(원근 쿼드)해 합성(idle·thinking·speaking 6파일 교체 · speaking은 번호판이 없던 원본에 idle 기준 배치로 새로 합성) · 전체 ?v=802s3 · talk.html?v=802s3 · rk-v800u.js?v=802s3 · sw rekka-24h-v802s3 */
/* v802s4 — 🎨 100% 쌍둥이 빨간 동생(원본 문짝 logo-orb.png 원근 합성 완성본) + 말풍선 옆 미니 아바타를 상단 3D 파란 레키 컷으로 통일 + 하단 3버튼 «김나는 모드»
   · talk.html «레키 AI» 카드 poster·video: rekki-fam-daughter-v799.webp(600×600) · rekki-fam-daughter-idle.mp4/.webm(512×512 4초 96프레임 — 숨쉬기·손 흔들기·크레인 갈고리·경광등 맥박 프레임 루프) ?v=802s4 · rk-v794.js 1:1 대화방 딸 이미지 ?v=802s4
   · 말풍선 옆 .tr-av → assets/rekki-avatar-blue-v802s4.webp?v=802s4 (3D 파란 레키 미니 REKKI 코 엠블럼·노란 1599-4984) · CORE 추가
   · 하단 3버튼: [🎙 톡으로 말하기] 파란 숨쉬기 광채·마이크 호흡·rec 빨강 리플 / [말로 다 한다] 청록 미니 파형 3줄(대기 잔잔·on 활발+테두리 광채) / [📷 만능 카메라] 4초 렌즈 반짝임
   · talk-mode.css/js?v=802s4 (talk.html?v=802s4) · sw rekka-24h-v802s4 */
/* v803hud — 📸 talk.html 만능 카메라 사이버 HUD · 레이더 스캔 · 영문 텔레메트리: 전체 촬영 중 4모서리 타겟 브래킷·중앙 십자·위→아래 스캔 라인·모노스페이스 영문 코드(1.2~1.8초 숫자 변동·닫힘 즉시 정지) + 촬영 직후 PiP 빠른 스캔 바·OCR.DECODE·PART.SCAN·DMG.CHECK·FEE.SYNC → OK · MATCHED · rk-talk-cam-v803.css/js?v=803hud · talk.html?v=803hud · sw rekka-24h-v803hud */
/* v807b — 2026-12-19: talk.html 후속 패치 — worker.js 3건(노선지도·위치노선·경로 내장 경로 지도 직통 · 윈치/윈주→원주 교정 · 견적 금액 필수) + 카메라 사진 하단 반투명 라벨(공업사·보험사 공유 · 라벨 포함/원본 토글 · 문구 수정 · 약/건강식품 '복용 전 약사·의사 확인' · AI 참고용/최종 확인 필요) + [📷 한 장 더 찍기] 별도 줄 + 부품 도감 오매칭 가드 + 미니 바 PiP 오버레이 컴팩트 · talk-mode.css/js?v=807d · rk-talk-cam-v803.css/js?v=807d · talk.html?v=807d · sw rekka-24h-v807c */
/* v807 — 2026-12-19: talk.html ① 3단 공통 프레임(최저 미니 바 112px · 가로 100% 16:9 미니 화면 + 제목 + [⏸ 재생/정지] [크게 ⤢] · 톡→기본 고정 0.2s ↔ 기본 고정 51% 빈 공간 0 · 모든 메뉴 통일 · 빨간 띠 고정 ↔ 확장 ≤58% · 볼륨 바 연동 최소 110px) ② 옆 칸 1칸 즉시 실행 + [메인으로 끌어오기] 1줄 ③ 입력칸 [↑] 원형(빈칸 숨김) + 키보드 집중 모드(상단·메뉴 띠·손잡이·3버튼 숨김 · 레키 44px 고정) ④ 카메라 판독 완료 자동 OFF · [📷 한 장 더 찍기] · 60초 무동작 종료 ⑤ 차량번호 뒤 4자리 촬영 폴더 rk_photo_folders(30분 귀속 · 합치기 · 옮기기 · 7일 정리 · "합쳐서 견적") ⑥ 5묶음 지연 로딩(노래방·TV/숏폼/라디오·생활/편의/번역·문서스캔·모임방) · 노래/가요/음악 틀어줘 → 유튜브 · 전국 관제 지도 직통 · 고객/업체/물류 2단계 빠른 등록+관리자 승인 · talk-mode.css/js?v=807 · rk-talk-cam-v803.css/js?v=807 · talk.html?v=807 · sw rekka-24h-v807 */
/* v806 — 2026-12-19: talk.html 3장 컬러 서류 원스톱 세트 — ← 구난동의서 [별지 제15호서식] ↔ 2페이지 인터랙티브 표준 요금표 ↔ 컬러 표준요금 계산서 → · 공식 요금표 1원 단위 전수 대조 · 5km/10km 올림 공식 · 4색 카테고리 체크 · 크레인/윈치/돌리/보관료 50만 캡 · 추가 실비 4칩+영수증 · 스마트 자동 별첨(1장↔2장) · 미리보기/PNG/PDF/공유 · 현장 볼륨 타건음 · 차량번호·차종 3장 동기화 · steering: 타자기 오버레이 입력칸 안쪽 고정·첫 인사 2줄 고정 · talk-mode.css/js?v=806 · rk-talk-cam-v803.css/js?v=806 · talk.html?v=806 · sw rekka-24h-v806 */
/* v805 — 2026-12-19: talk.html ① 레키 60초 v2 쌍 — 중앙 레키 AI 카드 무음 루프(rekki-60s-silent.mp4) ↔ 카드 톡·“영상 크게 보여줘/소리 켜고 보여줘” → 위 모니터 소리 ON 풀버전(rekki-60s-ad.mp4 · reel 뷰 · 끝/닫기 시 무음 루프 복귀) ② 첫 화면 42~45%(fresh 43%) → 말하기·스크롤·대화 시작 시 자동 말림 29% ③ 상단 바 [사용 설명서] 초경량 5장 카드(앱 안 · 외부 로딩 0 · 탭하면 해당 기능 · LIFO 뒤로가기) + [자세한 영상·설명서 보기 →] 홈페이지 ④ 하단 통합 입력창: 탭별 타자기 예시(무음·2.5초 정지·연한 회색)·탭 꼬리표 [지도][유튜브][네이버][CCTV][요금표]·깜빡이는 커서·숨쉬는 테두리 + 직접 타이핑 때만 미세 탁탁탁(Web Audio · 쉿/음악 중 무음) · 탭별 바로 검색(경로 “매송IC 천안IC”·“수원역” · 네이버 · 유튜브) ⑤ 경로 지도 상단 중복 검색창·예시 자막 제거 → 누르면 즉시 라이브 지도(GPS 중심 · 미허용 시 기본 지도 + 📍 위치 권한 꺼짐 [내 위치 켜기] 배너 → denied 안내) ⑥ 만능 카메라 [계속 말로] ● 듣는 중 연속 ON(찍어!·분석해봐!·플래시 켜!·꺼!·자동·돌아가기) · ⚡ 자동/ON/OFF 3단계(0.5초 32×24 휘도 · <52 2회 ON · >105 3회 OFF 히스테리시스 · 미지원 토스트) ⑦ 외국인 음성 자동 감지 토글(한국어 ↔ 🌍 자동 · Worker /api/stt lang:auto) ⑧ 멀티 모니터 볼륨 바 겹침 보정(전용 우측 여백) · talk-mode.css/js?v=805 · rk-talk-cam-v803.css/js?v=805 · talk.html?v=805 · sw rekka-24h-v805 */
/* v804 — 2026-12-19: talk.html ① 유리 폴더 5개를 아래 옅은 빨간 테두리 띠로 내려 자동 흐름(marquee · 손가락 대면 즉시 멈춤·자유 드래그·톡 하면 유리 폴더 모달 그대로·🔒 관리자 4984 잠금 유지) + 홈 「내 바탕」 줄 제거로 위 모니터 컴팩트 표준 프레임(--app-h 37% · 16:9 · 채팅방 60%+ · 50% 초과 금지) ② 입체 포트폴리오 = 고객 메뉴 전부 18장(🔒 관리자 제외) + 카드 모서리 ☆/★ 즐겨찾기(localStorage rk_talk_favs_v1) + 상단 고정 줄 [🏠] [★ 내 모음] 팝업 ③ rkb-eager.js #gt-rain·#gt-snow·gt-snowcap 눈·비 엔진 이식(pointer-events:none · 15~25% 은은함 · 가독성 100%) + 계절 자동 틴트·폭염 33°C+·크리스마스 12/20~26 + 말로 “눈/비 오는 느낌·크리스마스 분위기·배경 효과 꺼/켜 줘” ④ 멀티 모니터 2·3·4·5·6분할(“4분할 해 줘”·“유튜브 4분할”·“유튜브 쪼개 줘”·“CCTV 6분할”) + 꾹 눌러 자리 바꾸기(스프링 FLIP) + 소리 1칸만 ON + 안 보이는 칸 자동 일시정지 ⑤ (steering) 음악·영상 재생 중 TTS 절대 금지(🤫 조용히 글씨로만 답해요) · 마이크/텍스트 입력 시 재생 미디어 일시정지·음소거 금지 · 연속 대화 마이크 스트림 keep-alive + audioTrack 제약 ⑥ (steering) 불완전 전화번호(01094) tel: 차단·앞자리 버퍼 유지·이어 말해 완성 ⑦ (steering) 큰 레키 원 144px 상태줄 “레키가 …” 잘림 해소(2줄 정리) ⑧ (steering) 녹음 중 interimResults 입력칸+오른쪽 점선 말풍선 실시간 표시·0.8초 무응답 시 “🎙️ 듣고 있어요…” 즉시 표시 ⑨ (steering) “전국 관제 지도” 유튜브 오연결 방지·최우선 직통 ⑩ (steering) 🤫 배지와 상태 문구 모순 정리 · talk-mode.css/js?v=804 · rk-talk-cam-v803.css/js?v=804 · talk.html?v=804 · sw rekka-24h-v804 */
/* v803fix — 사장님 실폰 테스트 캡처(2026-12-19 10:23) 3건+1개선: ① 사진 말풍선 카드 폭에 꽉 차게 중앙 크롭(세로 1:1·가로 4:3) + 톡 하면 원본 크게 보기 ② '받아쓰는 중' 임시 말풍선을 오른쪽 «내» 자리로(연한 파란 테두리·반투명) · 왼쪽 레키 아바타 말풍선은 레키가 실제로 답변·판독 준비할 때만 ③ 촬영 후 위쪽 카메라 화면(PiP)을 도로 CCTV·경로 지도·유튜브와 같은 상단 메인 모니터 규격(전체 폭·표준 높이·둥근 모서리)으로 꽉 차게 · talk-mode.css/js?v=803fix · rk-talk-cam-v803.css/js?v=803fix · talk.html?v=803fix · sw rekka-24h-v803fix */
/* v803 — 📸 talk.html 만능 카메라 반투명 유리 오버레이: 전체 촬영 ↔ 위쪽 작게 보기(PiP) · 자동 판독 · 플래시 · 타임마크 · rk-talk-cam-v803.css/js · talk-mode.js?v=803cam · talk.html?v=803cam · sw rekka-24h-v803cam */
/* v803cctv — 사장님 지시(2026-12-19 09:56 실기기 캡처): talk.html 도로 CCTV ① 기본 6분할(2×3) 남은 높이에 꽉 맞춰 6칸 무잘림 ② 1칸 확대 = 위 고른 1개 크게 + 아래 나머지 5개 컴팩트 스트립(눌러서 교체 · [전체 6]·큰 화면 다시 톡 → 6분할) ③ 제목·거리를 영상 밖 얇은 캡션 바(.tr-cctv-cap)로 빼 이중 겹침 0 ④ 2장 스택일 때 좌우 '경로 지도' 중복 탭 제거 + CCTV 화면 모서리 세로 알약(peek) 숨김 ⑤ 안 열린 칸 스피너·'불러오는 중...' + 자동 재시도 2회 ⑥ 안드로이드 뒤로가기 앱 이탈 방지(history.pushState + popstate: 1칸 확대→6분할 · 폴더/모달/옆칸→닫기 · 뷰→홈, 홈에서도 이탈 0) · talk-mode.css/js?v=803 · talk.html?v=803 · rk-v800u.js?v=803 · sw rekka-24h-v803cctv */
/* v807f — 2026-12-19: v807f — 스카이·오션 블루 파스텔 톤 통일 · 거리 막대바 안 금액 + 1터치 3칩([하체작업][특수용도형][회차비]) · 서명 지우기 강조 · 큰 가로 서명 패드 모달 · 미리보기 핀치 줌(1~4배·더블탭·드래그) · 상단 사각 3탭 + ← 뒤로가기 + 1/3 페이지 표시·좌우 책장 스와이프 · 홈 포트폴리오 16장 중복 제거·연관 정렬 · 긴 반응형 손잡이 막대 · talk-mode.css/js?v=807f · talk.html?v=807g · sw rekka-24h-v807f */
/* v807e — 2026-12-19: 요금표 마감 패치 — 할증 박스 1 견인 이동(할증적용·소계 ①) + 2 구난·실비 할증 미적용 안내 1줄 · 거리 줄 [특장차] 1터치(할증 특수용도형 1:1) + 자동 계산 금액(중복 문구 제거) · 회차비 50% 중복 제거 · 선택 요약 1줄 · 스피커 아이콘 숨김 · 계산서 특이사항/없음 간격 · talk-mode.css/js?v=807e · talk.html?v=807e · sw rekka-24h-v807e */
/* v807d — 2026-12-19: 공식 11쪽 표준계산서 1:1(보험사·접수번호 · 피견인차·공급자·견인차 박스 · 할증적용/할증미적용 표 · 안전조치비 15,000원/불꽃신호기 +15,000원 · 청구 합계) + 레키 현장지식(기본 10km 1초 응답 · 3~5구간 하체작업비 기본 포함 · 2026 법령 · 차종 마스터표 · 겨울철 3줄 진단) + 고장 답변 [📷 고장 부위 비춰 보기] 버튼 · talk-mode.css/js?v=807d · rk-talk-cam-v803.css/js?v=807d · talk.html?v=807d · sw rekka-24h-v807d */
/* v807c — 2026-12-19: 동결 전 마감 7종(홍보 영상 자동 비율 16:9 딱맞춤·1:1/9:16 색감 그라데이션 · 홈 포트폴리오 미니 바 숨김 · 스피커 파장 아이콘+자동 숨김 볼륨 · 지도 타일 흰줄 제거 · 3장 서류 세트 76% 확장 · 서류 3색 탭+1~5구간 색 띠 · 화면 전환 번쩍임 제거) + 서류 공용 양식 개인·사업자 실정보 제거·가상 예시 + 근거 법령 각주(법 제5조제1항·시행규칙 제15조·제21조·제22조·법 제11조·제12조) · talk-mode.css/js?v=807d · rk-talk-cam-v803.css/js?v=807d · talk.html?v=807d · sw rekka-24h-v807c */
/* v807g — 2026-12-19: 레키와 일상대화 상단 개방형 반응형 무대(투명 PNG 레키 + CSS 움직임 · 다른 화면 열리면 미니 자리로 비켜 줌) · 양방 대화 막힘 → 톡 채팅방 자동 유도(1줄 안내 + 입력칸 하이라이트 + [다시 말로 하기]) · QUICK_INFO 6곳 [본 앱 새 창에서 열기] 완전 제거(미연결은 오픈 준비 중 + 닫기) · 레키 60초 영상 reelVideo.volume/muted 동기화 + 검정 반투명·슬림 볼륨 바(펼침 중 스피커 아이콘 숨김 · 겹침 0) · 경로 지도 타일 둥근 흰 바둑판 틈새 제거(border/radius/padding/shadow 0) · 문서 스캔 상단 모니터 안에서만 렌더(화면 전환·홈 복귀 시 즉시 정리) · talk-mode.css/js?v=807g · talk.html?v=807g · sw rekka-24h-v807g */
/* v807j — 2026-12-19: 긴급 핫픽스 — 키보드 집중 모드(kb-open)가 #textInput 포커스가 아닐 때도 켜져 상단 .tr-app(특이사항 메모 #dsNote·동의서/계산서 입력·#dsFull·서명 모달) 전체를 display:none으로 숨겨 글이 안 써지던 P0 버그 수정(앱 입력칸 포커스 시 kb-open 금지 · kb-open은 #textInput 포커스 + 키보드 열림일 때만) · talk-mode.css/js?v=807j&b=2 · talk.html?v=807j · sw rekka-24h-v807j */
/* v807i — 2026-12-19: 3분할 손잡이([고정][자동][말림] 한 번에 전환) · 레키 경고 접근 영상 소리(관리자 경고영상 muted 제거·[🔊 소리 켜기] 폴백) · 60초 영상 소리 폴백 · TTS 금액 읽기(160,300원→십육만 삼백원) · 대형차 하체작업비 기본 포함 견적 · 날씨(오늘/내일 open-meteo) · 주식전망 문장 완결 · 경유/경로 화면/경로 안 보여/CCTV 설치 지역 지도 핀 · talk-mode.css/js?v=807i · talk.html?v=807i · sw rekka-24h-v807i */
/* v807h — 2026-12-19: 3장 서류 세트 슬림 레이아웃(상단 빈 여백 제거·탭 34px·하단 버튼 슬림) + 작성 화면 전면 개방(100% 가로 폭·14~16px 입력·서명·핀치 줌 100~400%·더블탭·표 오른쪽 끝 잘림 0) + 근거 법령 3줄 정렬 + 공용 SVG 심볼 41종 복원(생활편의·숏폼 아이콘 100%) + 한화 1566-8000 정정·보험사/공제조합 10곳 추가 + 휴게소·졸음쉼터 주변 목록 복구(rk-nearby-v807h) + 본 앱 열기 4984 관리자만 + 시씨티비 비 오매칭 차단·상황실모니터 10개 실제 멀티 오픈·노래방 안내·문서 스캔 제목 잘림 · talk-mode.css/js?v=807h · talk.html?v=807h · sw rekka-24h-v807h */
/* v809 — 2026-12-20: 정품 5종 직통 지연 연결(공개 라이브 전국관제 rk-pub-v780 · 4+1 실시간 CCTV·지난 녹화·반경 15km 카메라 지도 rk-room-v773/rk-cctv-v783 · 단톡방 레키 메신저/가족·모임방 · 원링크 출동 상황실·기사 관제 onelink-v614 · 노래방 yt-official+rk-karaoke) · 우측 반투명 음악 세로 막대 [🎵·⏸/▶·✕] · 사진 판독 슬림 레키(60px)+반투명 검정 유리 띠 요약·한 장 더 찍기 · 지도 핀치/+/−/드래그 · 말귀 #484 이전 화면 복귀 · #485 유튜브 이전 화면 · #486 젆화걸기→전화+1599-4984 1터치 · TTS 1599-4984→일오구구, 사구팔사 · klog action 객체 [object Object] 차단 · 노래방 정품 연결 · talk-mode.css/js?v=809 · talk.html?v=809 · sw rekka-24h-v809 */
/* v808 — 2026-12-20: 2안 하단 유리 반원 아크 메뉴 · 입력칸 [🔊/🔇] 타건음 1터치(야간 기본 OFF·«무음» close 오발동 차단) · 도로 CCTV 기본/마지막 좌표 즉시 조회 · 홈 «내 모음» 위 빈 여백 제거 · 구난동의서/계산서 핵심 요약 1줄+[⤢ 크게 보기] · [고정][자동][말림] 입력창 바로 위 이동 · 하체작업 5개 세부 칩 · 입력창 경계까지 확장(88~90%)+채팅 시작 0.2s 말아올림 · 유리 폴더 탭/멀티 모니터 페이지/서류 3장/홈 포트폴리오 좌우 스와이프 · 순환 첫인사+«레키» 통일 · 말림 미니 바 유튜브 썸네일 덮개 제거+버튼 38px · 음성 중 음악 덕킹/재개 · klog voice:1 · talk-mode.css/js?v=808 · talk.html?v=808 · sw rekka-24h-v808 */
/* v810 — 2026-12-20: ①) 상단 네이비 바 오른쪽 끝 [↻] 새로고침(1탭 «확인» → 2탭 SW 갱신·캐시 삭제·location.replace) ②) 하이브리드 음성 — 음악/미디어 재생 중 연속 대화 자동 재시작 잠금 · 빈 인식 2회 연속 연속 대화 자동 종료 · 「듣고 있어요…」 13/14초 안전 가드 · 유튜브 playVideo 자동 복구 · Whisper 직통(녹음 중 SpeechRecognition 미사용 · 삐용 0회) · ③) 유튜브 뷰 스피커(#volFab) 26px 헤드 줄 오른쪽 예약 자리로 이동(⚙️·음악 막대 겹침 0) · talk-mode.css/js?v=810 · talk.html?v=810 · sw rekka-24h-v810 */
/* v809b — 2026-12-20: talk.html 메인 화면 🌐 ENG 알약(#rkpb-lang-btn)이 입력바 [🔊/🔇]를 덮던 것 → 정품 오버레이(body.talk-ext-open) 열렸을 때만 표시 · 노래방 조작 줄(#rkk-bar .rkk-ctl) 2줄 자연 배치(flex-wrap+white-space:nowrap · 412/360 세로 꺾임 0) · talk-mode.css/js?v=809b · talk.html?v=809b · sw rekka-24h-v809b */
/* v811 — 2026-12-20: ① 바로출동(위치기반 CCTV 관제) 풀스크린 100% + 반투명 미니 채팅 오버레이(내 위치 핀 지도 · 상단 슬림 바 · 하단 투명 유리: 주변 도로 CCTV 2칸 정지 썸네일→톡 라이브 · 증상 1줄 칩 견인·사고·구난·빵구·방전·정비 · 미니 레키·마이크 바) + 원링크 접수 카드(연락처 tel 필수·차종/번호판·현장 사진 1장·개인정보 동의 1줄 — 배정 기사 연결에만 실번호 사용) ② 일반 고객 [말로 다 한다] Whisper(stt)+자동 침묵 감지(VAD) 무끊김 연속 음성 · 429/insufficient_quota·stt 장애 시 0원 무료 음성 모드 자동 전환(규칙 직통) ③ 정품 레키 숏폼(rk-shorts-v736) 말귀·카드·폴더 직통 지연 로딩 ④ 유튜브 2분할 토글(1칸만 소리 ON) + 멀티 모니터 정지 썸네일 0.1초 우선(활성/터치 1~2칸만 라이브) ⑤ 오늘(12-20)의 레키 루돌프 에셋·패밀리 크리스마스 트리 에셋 반영(rekki-daily-2026-12-19 보관본) · talk-mode.css/js?v=811 · talk.html?v=811 · sw rekka-24h-v811 */
/* v811b — 2026-12-20: ① 오전·오후 첫 접속 2초 브랜드 인트로(rekka_intro_slot · ?track/?dispatch/?now 0ms 통과 · 건너뛰기 없음) ② 반원 아크 25% 낮춤(168/174px)+뒤 채팅 페이드 ③ 우측 벽 밀착 슬림 통합 미디어 막대 [🔊·🎵·⏸/▶·✕] ④ 레키 60초 영상 투명 1줄 오버레이(27px)+16:9 ⑤ 일상대화 듣고 있어요 중복 정리·파란 원 잔선 제거 · talk-mode.css/js?v=811b · talk.html?v=811b · sw rekka-24h-v811b */
var CACHE = 'rekka-24h-v814';
var CORE = ['./','./index.html','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./manifest.webmanifest','./assets/welcome-guide.mp3','./assets/rekki-home-logo.png','./assets/apps-v608.css','./assets/apps-v608.js','./assets/rk-mood-v608.css','./assets/rk-mood-v608.js','./assets/gate-brief-v609.css','./assets/gate-brief-v609.js','./assets/gate-v611.css','./assets/gate-v611.js','./assets/gate-tv-v611.css','./assets/gate-tv-v611.js','./assets/report-v611.css','./assets/report-v611.js','./assets/admin-v611.css','./assets/admin-v611.js','./assets/apps-v611.css','./assets/nav-v611.css','./assets/nav-v611.js','./assets/onelink-v614.css','./assets/onelink-v614.js','./assets/tv-extra-v614.js','./assets/tv-remote-v621.css','./assets/tv-remote-v621.js','./assets/yt-official-v622.js?v=813c','./assets/wx-gx-v616.css','./assets/wx-gx-v616.js','./assets/rk-live-v652.css','./assets/rk-live-v652.js','./assets/rekki-3d-body.png','./assets/rekki-hand.png','./assets/rekki-paw-wipe.png','./assets/rekki-paw-wipe-v620.png','./assets/rekki-guard-deny.mp4','./assets/gate-v604.css','./assets/gate-v604.js','./assets/menu-v610.css','./assets/menu-v610.js','./assets/rekka-pamphlet-v770f-portrait.png','./assets/rekka-pamphlet-v770f-landscape.png','./assets/rekka-pamphlet-v770f.pdf','./assets/rekka-promo-poster-v1.jpg','./assets/rk-split-v622.css','./assets/rk-split-v622.js','./assets/split-v622-2-s.jpg','./assets/split-v622-3-s.jpg','./assets/split-v622-4-s.jpg','./assets/split-v622-ch4-s.jpg','./assets/split-v622-expand-s.jpg','./assets/split-v622-full-s.jpg','./assets/rkb-eager.css?v=774','./assets/rkb-eager.js?v=794a','./assets/favicon-64.png','./assets/rk-clean-v655.css','./assets/rk-entry-v655.js','./assets/rk-vs-v655.js?v=711','./assets/rk-docscan-v655.js?v=807i','./assets/rk-perm-v655.js?v=797','./assets/rk-fin-v665.css','./assets/rk-fin-v665.js?v=775b','./assets/rk-idle-v674.js','./assets/rk-sky-v674.css','./assets/rk-docfold-v674.js','./assets/rk-rkl-v675.css','./assets/rk-rkl-v675.js','./assets/rk-vsfix-v676.css','./assets/rk-vsfix-v676.js','./assets/rk-stdform-v669.css','./assets/rk-stdform-v669.js','./assets/tv-full-v625.css','./assets/tv-full-v625.js','./assets/tv-cctv-v625.js?v=712','./assets/rk-map-v710.css?v=788','./assets/rk-map-v710.js?v=788','./assets/rk-mv-v723.css?v=738','./assets/rk-mv-v723.js?v=738','./assets/rk-pip-v732.css?v=732','./assets/rk-pip-v732.js?v=732','./assets/rk-tvmv-v725.css?v=732','./assets/rk-tvmv-v725.js?v=794a','./assets/rk-laser-v677.css','./assets/rk-laser-v677.js?v=720','./assets/rk-room-v678.js?v=768','./assets/rk-lip-v677.css?v=771','./assets/rk-lip-v677.js','./assets/rk-drive-v688.css?v=690','./assets/rk-drive-v688.js?v=690','./assets/rk-crane-v690.css?v=690','./assets/rk-crane-v690.js?v=768','./assets/rkv682.css?v=682b','./assets/rkn-v686.css?v=686b','./assets/rkn-v686.js?v=686b','./assets/rekki-roof-v677.png','./assets/rekki-crane-v677.png','./assets/rekki-wheel-f-v677.png','./assets/rekki-wheel-r-v677.png','./assets/rekki-mouth.png','./assets/rkw-v687.css?v=687b','./assets/rkw-v687.js?v=687b','./assets/hls.min.js?v=557','./assets/arc-v689.css','./assets/arc-v689.js','./assets/rk-upd-v711.js?v=797','./assets/rk-fix-v724.css?v=724','./assets/rk-fix-v724.js?v=724','./assets/rk-karaoke-v730.css?v=813c','./assets/rk-karaoke-v730.js?v=813c','./assets/rk-life-v731.css?v=814','./assets/rk-life-v731.js?v=814','./assets/boot/m56854.js?v=814','./assets/rk-3dstate-v764.js?v=771','./assets/rk-live-v764.css?v=771b','./assets/rk-live-v764.js?v=768','./assets/rk-shorts-v736.css?v=813','./assets/rk-shorts-v736.js?v=813','./assets/rk-messenger-v736.css?v=743','./assets/rk-messenger-v736.js?v=794a','./assets/rk-v736.css?v=747','./assets/rk-v736.js?v=768','./assets/rk-launcher-v753.css?v=772c','./assets/rk-launcher-v753.js?v=794a','./assets/rkla-live-v770.css?v=772c','./assets/rkla-live-v770.js?v=794a','./assets/rk-flip-v753.js?v=753','./assets/rk-room-v773.css?v=797','./assets/rk-room-v773.js?v=813','./assets/rk-incident-v773.js?v=797','./assets/rk-fill-v775.css?v=775d','./assets/rk-fill-v775.js?v=786','./assets/rk-dockbar-v777.css?v=791d','./assets/rk-dockbar-v777.js?v=794a','./assets/rk-back-v768.js','./assets/shorts/crane.jpg','./assets/shorts/road.jpg','./assets/shorts/night-brake.jpg','./assets/shorts/fee.jpg','./assets/shorts/docs.jpg','./assets/shorts/scan.jpg','./assets/shorts/fleet.jpg','./assets/shorts/map.jpg','./assets/shorts/menu.jpg','./assets/shorts/rekki-hello.jpg','./assets/shorts/translate.jpg','./assets/rk-2p-v778.css?v=778d','./assets/rk-cctv-v783.css?v=783g','./assets/rk-cctv-v783.js?v=787','./assets/rk-pub-v780.css','./assets/rk-pub-v780.js','./assets/rk-pub-geo-v780.js','./assets/rk-dockbar-v777.css?v=791d','./assets/rk-dockbar-v777.js?v=794a','./assets/rk-quad-v777.css?v=777','./assets/rk-quad-v777.js?v=777','./assets/rk-home3-v782.css?v=784','./assets/rk-home3-v782.js?v=786d','./assets/rk-split13-v784.css?v=786','./assets/rk-split13-v784.js?v=784','./assets/rk-vsfix-v785.css?v=785','./assets/rk-ux786.css?v=788','./assets/rk-ux786.js?v=794a','./assets/rk-vsfix-v785.js?v=785','./assets/rekki-daily-v789.css?v=811','./assets/rekki-daily-v789.js?v=811','./assets/rekki-daily.png','./assets/rekki-daily-motion.mp4','./assets/rekki-daily.json','./assets/rekki-daily-history.json','./assets/rekki-daily-2026-12-19.png','./assets/rekki-daily-motion-2026-12-19.mp4','./assets/rekki-room-v789.css?v=789c','./assets/rk-cctv-more-v789.css?v=789c','./assets/rk-cctv-more-v789.js?v=789c','./assets/rk-admin-warn-v789.js?v=807i&b=1','./assets/eden-rekki-sync.json','./assets/rk-calc-quick-v789.css?v=789f','./assets/rk-calc-quick-v789.js?v=789f','./assets/rk-calc-tabs-v789.css?v=791','./assets/rk-calc-tabs-v789.js?v=791','./assets/rk-mini790.js?v=791','./assets/rk-v791.css?v=791b','./assets/rk-stage-v791.js?v=791','./assets/rk-inspector-v791.js?v=791d','./assets/rk-rbac-v791.js?v=791','./assets/rk-v792.css?v=792','./assets/rk-v792.js?v=800u','./assets/rk-chrome-v793.css?v=793d','./assets/rk-chrome-v793.js?v=800u','./assets/rk-cam-v793.css?v=801l','./assets/rk-field-v793.js?v=794a','./assets/rk-guide-v793.js?v=797','./assets/rekki-family-v3.png','./assets/rk-v794.css?v=799b','./assets/rk-v795.css?v=795b','./assets/rk-wall-v796.css?v=797','./assets/rk-v796b.css?v=797','./assets/rk-v796b.js?v=797','./assets/rk-kara-v796.css?v=813c','./assets/rk-kara-v796.js?v=813c','./assets/rk-v794.js?v=802s4','./assets/rk-v797.css?v=801l','./assets/rk-v797.js?v=801l','./assets/rk-v800u.css?v=800u6','./assets/rk-v800u.js?v=803','./assets/rekki-3d-idle-listen.webm?v=802s3','./assets/rekki-3d-idle-listen.mp4?v=802s3',   './assets/rekki-cf-intro.mp4?v=801z','./assets/rekki-cf-intro.webm?v=801z','./assets/rekki-fam-daughter-idle.webm?v=802s4','./assets/rekki-fam-daughter-idle.mp4?v=802s4','./talk.html?v=814','./assets/talk-mode.css?v=814','./assets/talk-mode.js?v=814','./assets/rk-talk-cam-v803.css?v=807i','./assets/rk-talk-cam-v803.js?v=809','./assets/rk-cctv-v809.css?v=813', './assets/rk-cctv-v812.css?v=813', './assets/rk-cctv-v812.js?v=813', './assets/rk-cctv-v813.css?v=814', './assets/rk-cctv-v813.js?v=814', './assets/boot/m85303.js?v=812', './assets/boot/m73327.js?v=812', './assets/boot/m85025.js?v=812', './assets/boot/m85914.js?v=812', './assets/rk-cctv-v783.js?v=813', './assets/rk-cctv-more-v789.js?v=813', './assets/rk-cctv-fix-v787.js?v=813', './assets/rk-room-v773.js?v=814', './assets/boot/h/cctv-sheet.html?v=813','./assets/rk-group-v809.css?v=809','./assets/rk-nearby-v807h.js?v=807i','./assets/rekki-family-movie-v794.mp4','./assets/rekki-family-movie-v794.jpg','./assets/rekki-fam-mom-v794.jpg','./assets/rekki-fam-daughter-v794.jpg','./assets/rekki-fam-mom-v799.webp?v=799b','./assets/rekki-fam-daughter-v799.webp?v=802s4','./assets/rekki-fam-son-v799.webp?v=799b','./assets/rekki-fam-dad-v799.webp?v=799b','./assets/rekki-fam-son-v794.jpg','./assets/rekki-fam-dad-v794.jpg','./assets/rekki-fam-dad-cut-v795.webp','./assets/rekki-fam-mom-cut-v795.webp','./assets/rekki-fam-son-cut-v795.webp','./assets/rekki-fam-daughter-cut-v795.webp','./assets/rk-prelaunch-lock.js?v=3','./assets/rekki-avatar-blue-v802s4.webp?v=802s4','./assets/rk-chatlog-v666.js?v=808&b=1'];/* v773c — 캐시 판올림(사장님 지시 2026-12-17): v773(CCTV 상황실 4+1) 뒤에 LIVE TV 모니터 오른쪽 세로 볼륨 바 · 영상이 카드 가로 끝까지(이중 상자·이중 여백 제거) · 상단 여백 압축 합침 *//* v772 — 캐시 판올림(사장님 지시 2026-12-17): 레키 TV 카드 오른쪽 4버튼(메인 TV·CCTV·숏폼·노래방) 걷어내고 모니터가 카드 가로를 꽉 채움(폭에 따른 16:9 · 아래 채널 줄·회의/소리/확대/리모컨 자막 표시) — CACHE 이중 선언(아래 v770 이 이겨 실제로는 v770 이 계속 쓰이던 것) 하나로 정리 */
/* v769 — 캐시 판올림(사장님 지시 2026-12-17 「앱에도 이전영상 다지우고」) : 홍보영상을 최종 승인본 하나로 — 올인원 v16b 합본(플레이스토어 안내 엔딩·1분 54초) 웹경량본(9.4MB)을 대문·TV·유튜브·광고·관리자 보드에 연결하고 지난 홍보영상(v14·구 v16b·v17·v18·v21·v734·플레이스토어 v3~v5·히어로 v5)은 파일까지 삭제 */
/* v767 — 캐시 판올림(사장님 지시 2026-12-17): 앱 전체 3D 입체감·투명 유리창·창 열림 사운드 · 레키 전용 풀스크린 대화방 · 트레일러 구난 클립 · 출동 클립 contain · 대문 sticky 스타일 바·스크롤 3D·부채꼴 스냅 · 고무줄 터치 복구 */
/* v763 — 캐시 판올림: 앱 검색창 검색어 표시 수정 + 유리 폴더·부채꼴·멀티 3스타일 대문 + 바탕/서랍 편집 · 사용탭 책장 넘기기 */
/* v762 — 캐시 판올림(사장님 지시 2026-12-17): 레키 긴급출동 상황 클립 5종 — 상담방에서 고객이 "배터리 방전·타이어 펑크·비상급유·문 잠김·사고"를 말하면 그 출동을 직접 하는 모습으로 전환 (webm + iOS mp4 두 벌, 512×380) · 견인 훅 준비 */
/* v760 — 캐시 판올림(2026-12-17): 유리 폴더·레키 TV 부채꼴·멀티 3스타일 대문 + 바탕/서랍 편집·배경 꾸미기·53개 앱 서랍 검색 · 20번 관리자 4984 잠금 · 사용탭 책장 넘기기(3D 플립) — 편집 흔들림 애니메이션 3번 후 정지(배터리) */
/* v759 — 캐시 판올림(사장님 지시 2026-12-17): 레키 긴급출동 상황 클립 5종 — 상담방에서 고객이 "배터리 방전·타이어 펑크·비상급유·문 잠김·사고"를 말하면 그 출동을 직접 하는 모습으로 전환 (webm + iOS mp4 두 벌, 512×380) · 견인 훅 준비 */
/* v758 — 캐시 판올림(사장님 실기기 제보): 노래방 반주 볼륨 기본 35% + 반주 볼륨 슬라이더 · 마이크 입력 레벨 미터 · 레키 음성/RTC/핸즈프리 마이크 점유 해제 + 재시도 · 마이크 2.5배 증폭 + 다이내믹 컴프레서 · 권한/점유 안내 강화 */
/* v757 — 캐시 판올림(사장님 지시 2026-12-17): 유리 폴더 · 레키 TV 부채꼴 · 멀티 3스타일 대문 + One UI식 바탕/서랍 편집(배경 꾸미기·바탕에 꺼내기/빼기·53개 앱 서랍 검색) · 20번 관리자 4984 잠금 · 문서 책장 넘기기(사용탭 3D 플립) */
/* v756 — 캐시 판올림(판올림 주소 새로): 아래 v755 와 같은 내용 + 늦게 온 검색 응답 안전장치 */
/* v755 — 캐시 판올림(사장님 실기기 제보 2026-12-17 08:56): 레키 노래방 진입 즉시 홍보·채널 영상 소리 끊고 일시정지 + 노래방 전용 대기 무대(미러볼·네온) · '소녀의기도' 검색 시 앱 안에서 못 트는 영상(임베드 금지 150)은 건너뛰어 다음 곡을 무대에 올림(홍보영상 폴백 제거) */
/* v736 — 캐시 판올림(사장님 지시): 「레키 숏폼」 틱톡형 세로 피드 · 관련 영상 이어보기 · 영상 올리기(관리자 즉시/그 밖 승인 대기) · 메신저로 보내기 */
/* v738 — 캐시 판올림(사장님 실기기 캡처 2026-12-17 06:01·06:03·06:04): 아래 통화면 안 레키 상담방 겹침 0 · 입력창 덮던 손잡이 · 경광등 빛 네모 잘림 · 4채널 대화창 글씨 잘림 · 메인 모니터 고무줄 손잡이(폰 터치) · 야간 가독성 */
/* v737 — 💬 레키 메신저(공지 채널 · 실시간 대화방 · 자동 폭파 비밀방) — 방마다 Durable Object 저장 */
/* v752 — 캐시 판올림(사장님 지시 2026-12-17 07:21): 검수 없이 올라갔던 올인원 홍보영상 v734 를 대문·TV·유튜브·관리자·광고 기본영상에서 내리고, 이전 v16b(1분 39초)로 임시 복원 */
/* v734 — 캐시 판올림(사장님 지시): 「생활편의」 통합 메뉴(운전·차량 7 · 주부·생활·2040·매장 7) · "만능" 두 글자 호출 + 레키 눈 크게 + 찍은 사진 위 스캔 레이저 연출 · 4채널 실시간 위치·요금·서류 칸 아래 잘림 보완 */
/* v732 — 캐시 판올림(사장님 지시 #106861·#106866): 미니 떠있는 창(PIP) */
/* v730 — 캐시 판올림(사장님 지시): 「레키 노래방」 — 유튜브 반주(MR) 검색·재생 · 인기 칩(트로트 애창곡·7080 발라드·신나는 댄스·고속도로 메들리·팝송 애창곡) · 곡 제목 직접 검색·음성 호출 · 마이크 에코(끄기/약/중/강) · 레키 응원 · 점수 채점(94~100) · 노래 녹음(다시 듣기·저장) · 분위기 효과음 4종(박수·탬버린·얼씨구!·렉카 에어혼) · 자체곡 슬롯 */
/* v725 — 캐시 판올림(사장님 제보 "4채널 멀티×20 누르면 튕김"): 방을 먼저 열고 대문을 내리며 여는 동안 대문 안전망이 참게 ·
   레이저가 잡은 메뉴를 1번 메인 모니터에도 같이 올림 · resetSpeakButtons 미정의 오류 제거 *//* v724 — 캐시 판올림(사장님 지시 #106399·#106432·#106444·#106458·#106470·#106490):
   멀티방 채널 칸 좌우로 쓸어서 버리기 · 채널 고르기 칸 잘림 0 · 레키 입장 연출이 전문상담 창을 덮지 않음 ·
   피드백 창은 [피드백] 단추로만 · 안내 화면→실행 창 뒤로가기 한 단계씩 · 대문 2×2 카드 동영상 메뉴 0 */
/* v547 — 캐시도 없고 네트워크도 끊겼을 때 보여 주는 안내 화면(흰 화면 대신) */
var OFFLINE_HTML = '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + '<title>렉카연대 24시 — 연결 확인</title>'
  + '<style>'
  + 'html,body{margin:0;height:100%;}'
  + 'body{display:flex;align-items:center;justify-content:center;background-image:linear-gradient(180deg,#f0f9ff,#e0f2fe);'
  + "font-family:Pretendard,'Noto Sans KR',-apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#0c4a6e;padding:22px;}"
  + '.box{width:100%;max-width:340px;text-align:center;background:#fff;border:1px solid #bae6fd;border-radius:20px;'
  + 'padding:26px 20px;box-shadow:0 10px 28px rgba(2,132,199,.14);}'
  + '.ico{display:inline-flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:16px;'
  + 'background-image:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;margin-bottom:12px;}'
  + 'h1{margin:0 0 8px;font-size:17px;font-weight:900;letter-spacing:-.4px;}'
  + 'p{margin:0 0 16px;font-size:13px;font-weight:700;line-height:1.6;color:#0369a1;word-break:keep-all;}'
  + 'a{display:block;padding:13px;border-radius:14px;background-image:linear-gradient(135deg,#0ea5e9,#0369a1);'
  + 'color:#fff;font-size:14px;font-weight:900;text-decoration:none;}'
  + 'a:active{transform:scale(.98);}'
  + '.tel{margin-top:10px;font-size:12.5px;font-weight:800;color:#0369a1;}'
  + '</style></head><body><div class="box">'
  + '<span class="ico"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
  + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>'
  + '<path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></span>'
  + '<h1>잠시 연결이 원활하지 않습니다</h1>'
  + '<p>전파가 약하거나 인터넷이 잠깐 끊겼습니다.<br>아래 [다시 시도]를 눌러 주세요.</p>'
  + '<a href="./?v=593" onclick="location.reload();return false;">다시 시도</a>'
  + '<div class="tel">긴급출동 1599-4984</div>'
  + '</div></body></html>';


self.addEventListener('install', function (event) {
  /* v711 — skipWaiting 은 install 이벤트 안에서 즉시 불러야 확실히 새 판본으로 넘어간다.
     (예전에는 캐시 채우기를 다 기다린 뒤 async 안에서 await 로 불러, 새 워커가 waiting 에 머무는 일이 있었다) */
  try { self.skipWaiting(); } catch (eSW0) {}
  event.waitUntil((async function () {
    try {
      var cache = await caches.open(CACHE);
      await Promise.allSettled(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' }));
      }));
    } catch (err) { /* 캐시 실패는 설치를 막지 않는다 */ }
    try { self.skipWaiting(); } catch (err) {}   /* await 금지 — 활성화를 기다리며 install waitUntil 이 안 끝나는 교착 방지 */
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

/* v614 — 새 워커가 대기 중이면 화면에서 바로 교체(skipWaiting) 요청을 보낼 수 있게 한다 */
self.addEventListener('message', function (event) {
  try {
    if (event && event.data && (event.data === 'SKIP_WAITING' || event.data.type === 'SKIP_WAITING')) {
      self.skipWaiting();
    }
  } catch (e) {}
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 요청은 손대지 않는다 */
  /* v711 — 동영상·소리 스트림(Range 요청 포함)은 워커를 거치지 않고 바로 보낸다.
     긴 스트림을 워커가 붙잡고 있으면 새 워커로 바뀔 때(old worker) 교체가 늦어지기 때문 */
  try { if (req.destination === 'video' || req.destination === 'audio' || req.headers.get('range')) return; } catch (eMed) {}

  event.respondWith((async function () {
    try {
      /* 화면(HTML)은 브라우저 HTTP 캐시를 건너뛰고 항상 새로 받아 온다 (#22699 · v40)
         — 새 버전을 올려도 예전 화면이 남아 있지 않게 */
      var res = req.mode === 'navigate'
        ? await fetch(new Request(req.url, { cache: 'reload', credentials: 'same-origin' }))
        : await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    } catch (err) {
      /* v547 — 전파가 약해도 흰 화면(백지)이 되지 않게:
         요청 그대로 → 캐시된 index.html → 안내 화면 순서로 돌려준다. */
      try {
        var cached = await caches.match(req);
        if (cached) return cached;
      } catch (eCm) {}
      if (req.mode === 'navigate') {
        try {
          var home = (await caches.match('./')) || (await caches.match('./index.html'));
          if (home) return home;
        } catch (eHm) {}
        try {
          var keys2 = await caches.keys();
          for (var i2 = 0; i2 < keys2.length; i2++) {
            var c2 = await caches.open(keys2[i2]);
            var idx = (await c2.match('./index.html')) || (await c2.match('./'));
            if (idx) return idx;
          }
        } catch (eK2) {}
        return new Response(OFFLINE_HTML, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }
      return new Response('', { status: 503, statusText: 'offline' });
    }
  })());
});
