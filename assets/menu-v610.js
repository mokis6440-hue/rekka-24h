/* ══════════════════════════════════════════════════════════════════════════
   v610 — 20개 메뉴 「안내 영상 + 글 설명 + 바로 실행」 직통 연결
   · 사장님 지시(#95414·#95482): "20개 채널 바로 다 실행하게끔 해놔야 된다."
     대문 20타일(1~20)·[전체 메뉴] 20칸 어느 것을 눌러도 옛 화면으로 튕기지 않고
     이 전용 화면(위 TV 안내영상 · 가운데 글 설명 · 아래 [▶ 바로 실행])이 열린다.
   · 영상: assets/guide-videos/01~20.mp4 (누를 때만 그 한 편만 불러온다)
   · 실행: 그 메뉴의 실제 기능(요금계산서·CCTV·카메라 판독·음성상담·문서·관제·관리자 등)을
     그대로 부른다. 실행 뒤 아래에 [← 메뉴로]·[← 대문으로] 알약이 따라다녀 바로 복귀한다.
   · 20번(라이드청구·정산)은 v609 정중앙 경호원 레키 잠금 팝업을 통과해야 열리고,
     한 번 통과하면 이 폰에서는 잠금이 유지된다.
   이모지 금지 규칙 — 그림문자 없이 앱의 SVG 아이콘(#rk-ico-sprite)만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMenu610) return;
  window.__rkMenu610 = 1;

  /* ── ① 20개 메뉴 (번호 = assets/guide-videos/번호.mp4) ───────────────── */
  var ITEMS = [
    { no: '01', sh: 'CCTV', k: 'cctv', t: '고속도로 CCTV', s: '전국 고속도로 실시간 4분할',
      d: '전국 고속도로 곳곳의 실시간 CCTV를 한 화면에 4칸으로 띄웁니다. 지금 있는 곳에서 가까운 도로부터 차례로 보여 주고, 칸을 두 손가락으로 벌리면 크게 볼 수 있습니다. 사고·정체·안개·결빙을 눈으로 먼저 확인하고 출동 경로를 정하세요.',
      st: ['[바로 실행]을 누르면 가까운 고속도로 CCTV 창이 열립니다.', '칸을 눌러 도로를 고르고, 두 손가락으로 벌려 확대합니다.', '화면의 도로 이름·방향을 보고 우회로까지 함께 정합니다.'],
      note: '출동 전에 사고 지점 앞뒤 도로를 같이 보면 우회로를 바로 잡을 수 있습니다.', vid: '01', run: 'cctv' },
    { no: '02', sh: '요금계산', k: 'fee', t: '표준요금 계산', s: '국토부 요금표 그대로',
      d: '국토교통부 표준요금표를 기준으로 거리·톤수·구간과 야간·휴일 할증을 자동 계산합니다. 출발지와 도착지를 넣으면 견인요금과 구난요금이 한 번에 나오고, 그 금액 그대로 계산서까지 만들어집니다.',
      st: ['출발지·도착지를 넣고 차량 톤수를 고릅니다.', '야간·휴일 할증과 추가 구간을 확인합니다.', '[거리 계산]을 누르면 요금이 나오고 계산서로 이어집니다.'],
      note: '손님께 말로 알려 준 금액과 청구서 금액이 똑같이 나옵니다.', vid: '02', run: 'fee' },
    { no: '03', sh: '카메라', k: 'cam', t: 'AI 카메라 판독', s: '찍으면 바로 분석',
      d: '차량 사진 한 장이면 차종·톤수·특장(윙바디·리프트·크레인 등)과 사고 상태를 레키가 읽어 줍니다. 짐이 실렸는지, 하체에 이상이 있는지도 함께 봅니다.',
      st: ['[바로 실행]으로 카메라를 열고 차량 전체가 담기게 찍습니다.', '번호판·특장·사고 부위가 맞는지 확인합니다.', '판독 결과를 요금·서류 화면으로 넘겨 계산서까지 만듭니다.'],
      note: '차량 앞·옆·뒤를 조금씩 옮겨 찍으면 톤수와 특장을 더 정확히 읽습니다.', vid: '03', run: 'cam' },
    { no: '04', sh: '레키상담', k: 'talk', t: '레키 상담', s: '말로 바로 연결',
      d: '말로 물으면 레키가 바로 답합니다. 요금·출동·부품·보험·날씨까지 24시간 대화로 해결하고, 필요한 결과는 화면 카드로 띄워 줍니다. 글로 이어서 물어도 됩니다.',
      st: ['화면 아래 파형을 누르고 말합니다.', '답을 들으면서 필요하면 글로 이어서 묻습니다.', '"계산서 만들어 줘"처럼 다음 일을 말로 시킵니다.'],
      note: '운전 중에는 파형만 한 번 눌러 말하면 손을 오래 쓰지 않아도 됩니다.', vid: '04', run: 'talk' },
    { no: '05', sh: '내차등록', k: 'carreg', t: '내 차 등록', s: '번호판·차종 저장',
      d: '차량등록증을 한 장 찍으면 차량번호·차종·톤수와 연락처가 자동으로 채워집니다. 한 번 등록해 두면 요금 계산과 서류 작성이 훨씬 빨라집니다.',
      st: ['[바로 실행]을 누르고 차량등록증을 찍습니다.', '자동으로 들어간 번호·차종을 확인하고 연락처를 넣습니다.', '[저장]을 누르면 이 폰에 내 차로 남습니다.'],
      note: '등록한 차는 서류·요금 화면에서 다시 고르지 않아도 됩니다.', vid: '05', run: 'carreg' },
    { no: '06', sh: '내차정보', k: 'carinfo', t: '내 차 정보', s: '정비·폐차·보험',
      d: '내 차의 정비 이력, 폐차·보험 처리, 사고 기록을 한 화면에서 봅니다. 보험사나 정비소에 그대로 보낼 수 있게 정리해 줍니다.',
      st: ['등록된 내 차를 고릅니다.', '정비·보험 이력을 한 화면에서 확인합니다.', '[전송]으로 보험사·정비소에 바로 넘깁니다.'],
      note: '보험 청구 때 필요한 차량 정보를 매번 다시 적지 않아도 됩니다.', vid: '06', run: 'carinfo' },
    { no: '07', sh: '업체등록', k: 'reg', t: '업체·고객 등록', s: '사진 한 장으로 무료 입점',
      d: '사업자등록증과 차량 사진 한 장이면 렉카·공업사·물류 업체로 무료 등록됩니다. 등록하면 전국 검색에 노출되고 업체 홍보 페이지까지 함께 만들어집니다.',
      st: ['[바로 실행]으로 업체 등록 창을 엽니다.', '상호·연락처·업종을 넣고 사진을 올립니다.', '[등록]을 누르면 전국 검색에 바로 올라갑니다.'],
      note: '광고비 없이 등록만으로 검색에 노출됩니다.', vid: '07', run: 'reg' },
    { no: '08', sh: '업체검색', k: 'search', t: '업체 검색', s: '등록업체 먼저 · 가까운 순',
      d: '내 주변 렉카·공업사·물류 업체를 가까운 순서로 찾습니다. 렉카연대에 등록한 업체가 먼저 나오고, 눌러서 바로 전화하거나 지도로 확인합니다.',
      st: ['지역과 업종을 고릅니다.', '가까운 순서로 나오는 업체를 확인합니다.', '[전화]·[지도]로 바로 연결합니다.'],
      note: '급할 때는 지역을 넓게 잡고 가까운 순서로 보는 편이 빠릅니다.', vid: '08', run: 'search' },
    { no: '09', sh: '물류ERS', k: 'erp', t: '법인·물류 ERS', s: '물류 관제 연동',
      d: '회사 코드 하나로 기사 전원의 출동·정산을 관리합니다. 회사 ERP와 API로도 이어져 배차·운행·비용이 한 줄로 정리됩니다.',
      st: ['회사 코드로 들어갑니다.', '기사·차량을 등록하고 배차합니다.', 'ERP·API 주소를 복사해 회사 시스템에 붙입니다.'],
      note: '관리자 키(대표님 PIN)가 있어야 열리는 운영 화면입니다.', vid: '09', run: 'erp' },
    { no: '10', sh: '물류관제', k: 'meet', t: '물류 관제', s: '전국 배차 상황',
      d: '전국 차량의 위치와 배차 상황을 한 판에 봅니다. 운행·대기·완료가 색으로 구분되고, 필요하면 그 차와 바로 연락합니다.',
      st: ['[바로 실행]으로 전국 관제 지도를 엽니다.', '지역·업종으로 걸러 봅니다.', '차량을 눌러 상태를 확인하고 배차합니다.'],
      note: '지도를 크게 열면 차량 번호와 상태가 함께 보입니다.', vid: '10', run: 'meet' },
    { no: '11', sh: '가족모임', k: 'grp', t: '가족·모임방', s: '그룹 채팅 · 위치 공유',
      d: '가족·모임방을 만들어 6자리 코드로 초대하고, 서로의 위치와 도착 시간을 함께 봅니다. 단체톡으로 안부도 주고받습니다.',
      st: ['방 이름을 넣고 [방 만들기]를 누릅니다.', '6자리 코드나 초대 링크를 카톡·문자로 보냅니다.', '지도에서 서로의 위치와 도착 시간을 확인합니다.'],
      note: '초대 링크는 카톡 단톡방에 붙여 넣으면 한 번에 들어옵니다.', vid: '11', run: 'grp' },
    { no: '12', sh: '실시간위치', k: 'now', t: '실시간 위치', s: '주소 · 지도 한 번에',
      d: '내 위치를 주소와 지도로 바꿔 바로 보냅니다. 도착 예정 시간과 함께 내비로 넘길 수 있어 말로 설명하지 않아도 됩니다.',
      st: ['[바로 실행]을 누르면 현재 위치가 잡힙니다.', '주소와 지도를 확인합니다.', '[보내기]·[내비]로 상대와 기사에게 전달합니다.'],
      note: '고속도로에서는 나들목 이름과 진행 방향을 함께 적으면 찾기 쉽습니다.', vid: '12', run: 'now' },
    { no: '13', sh: '문서동의서', k: 'docs', t: '만능 문서·동의서', s: '사고·출동 확인서',
      d: '표준요금계산서, 구난동의서, 출동 확인서를 현장에서 바로 만듭니다. 손님 서명을 받아 이미지로 저장하고 그대로 보낼 수 있습니다.',
      st: ['만들 서류를 고릅니다.', '금액·차량·일시를 확인합니다.', '손님 서명을 받고 저장·전송합니다.'],
      note: '서명까지 받은 서류는 이 폰 서류함에 남아 다시 꺼낼 수 있습니다.', vid: '13', run: 'docs' },
    { no: '14', sh: '세금계산서', k: 'tax', t: '세금계산서', s: '홈택스 준비 · 복사',
      d: '홈택스에 넣을 공급가액과 세액을 자동으로 나눠 한 줄씩 복사할 수 있게 정리합니다. 홈택스는 외부 자동 입력을 막아 두어 복사해서 붙이는 방식이 가장 빠릅니다.',
      st: ['합계 금액을 넣습니다.', '공급가액·세액이 자동으로 나뉩니다.', '[복사]로 홈택스 칸에 붙여 넣습니다.'],
      note: '부가세 포함 금액으로 넣으면 공급가와 세액을 알아서 역산합니다.', vid: '14', run: 'tax' },
    { no: '15', sh: '명함저장', k: 'card', t: '명함 저장', s: '찍어서 연락처로',
      d: '명함을 찍으면 이름·회사·전화·이메일을 읽어 연락처로 정리합니다. vcf 파일로 저장해 폰 주소록에 한 번에 넣을 수 있습니다.',
      st: ['명함을 찍습니다.', '읽어 낸 내용을 확인하고 틀린 곳을 고칩니다.', '[저장]으로 연락처에 넣습니다.'],
      note: '거래처 명함을 모아 두면 보험·정비 연락이 빨라집니다.', vid: '15', run: 'card' },
    { no: '16', sh: '유튜브검색', k: 'search2', t: '유튜브·네이버 검색', s: '영상 · 업체 · 정보',
      d: '앱을 나가지 않고 유튜브 영상과 네이버 검색을 그 자리에서 봅니다. 견인 현장 영상, 업체 정보, 부품 가격까지 한 화면에서 확인합니다.',
      st: ['검색어를 넣습니다.', '유튜브·네이버 중 볼 곳을 고릅니다.', '결과를 누르면 앱 안에서 바로 열립니다.'],
      note: '현장 영상으로 작업 방식을 먼저 보면 손님 설명이 쉬워집니다.', vid: '16', run: 'search2' },
    { no: '17', sh: '전화비상콜', k: 'call', t: '전화·비상콜', s: '1599-4984 원터치',
      d: '대표번호 1599-4984로 한 번에 연결합니다. 급한 현장에서는 이름만 말해도 전화가 걸리고, 비상콜은 상황실로 바로 이어집니다.',
      st: ['[바로 실행]을 누릅니다.', '전화가 걸리면 상황과 위치를 말합니다.', '필요하면 문자로 위치 링크를 함께 보냅니다.'],
      note: '운전 중에는 음성으로 "전화 걸어"라고만 해도 연결됩니다.', vid: '17', run: 'call' },
    { no: '18', sh: '생활기상', k: 'life', t: '생활·기상 정보', s: '날씨 · 노면 · 안개',
      d: '지금 있는 곳의 기온·하늘·미세먼지와 도로 노면 상태를 봅니다. 비·눈·안개가 있으면 빙결과 시정 주의를 함께 알려 줍니다.',
      st: ['[바로 실행]으로 기상 화면을 엽니다.', '기온·미세먼지·강수를 확인합니다.', '출동 복장과 체인·모래주머니를 정합니다.'],
      note: '새벽 출동 전에 노면 온도를 보면 빙결 구간을 미리 피할 수 있습니다.', vid: '18', run: 'life' },
    { no: '19', sh: '이용안내', k: 'faq', t: '이용안내·FAQ', s: '사용법 · 사고제보',
      d: '20개 메뉴의 사용법을 영상과 글로 함께 봅니다. 궁금한 것을 말로 물어도 답하고, 불편한 점은 그 자리에서 사고제보로 접수됩니다.',
      st: ['메뉴를 고르거나 검색합니다.', '영상으로 보고 글 설명으로 확인합니다.', '불편한 점은 [피드백]으로 접수합니다.'],
      note: '이용안내의 [메뉴 안내 영상] 탭에 20편이 모두 들어 있습니다.', vid: '19', run: 'faq' },
    { no: '20', sh: '관리자', k: 'bill', t: '개선·피드백 관리 · 라이드청구', s: '관리자 4984 전용',
      d: '관리자 인증을 통과하면 청구·미수·지급과 정산표를 한 장에서 봅니다. 일반 손님에게는 청구·정산이 열리지 않고 개선·피드백 접수창만 열립니다.',
      st: ['[바로 실행]을 누르고 비밀번호 4자리를 넣습니다.', '청구·미수·지급 건수를 확인합니다.', '정산표를 열어 회원별 금액을 정리합니다.'],
      note: '한 번 통과하면 이 폰에서는 잠금이 유지됩니다.', vid: '20', run: 'bill', lock: 1 },

    /* ── [전체 메뉴] 20칸 중 위 20개와 기능이 다른 칸(같은 번호 영상으로 안내) ── */
    { no: '16', k: 'naver', t: '네이버 검색', s: '업체 · 정보 바로 찾기',
      d: '앱을 나가지 않고 네이버로 업체·주소·부품 정보를 찾습니다. 검색 결과를 누르면 앱 안에서 그대로 열립니다.',
      st: ['검색어를 넣습니다.', '결과 목록에서 원하는 곳을 고릅니다.', '업체를 누르면 전화·지도로 이어집니다.'],
      note: '16번 안내 영상이 유튜브와 네이버 검색을 함께 설명합니다.', vid: '16', run: 'naver' },
    { no: '16', k: 'yt', t: '유튜브 바로보기', s: '현장 영상 그대로',
      d: '앱 안에서 유튜브 영상을 봅니다. 견인·구난 현장 영상이나 장비 사용법을 바로 찾아 볼 수 있습니다.',
      st: ['보고 싶은 영상을 검색합니다.', '영상을 눌러 앱 안에서 재생합니다.', '필요하면 채널을 넓게 펼쳐 봅니다.'],
      note: '16번 안내 영상이 유튜브와 네이버 검색을 함께 설명합니다.', vid: '16', run: 'yt' },
    { no: '13', k: 'consent', t: '구난 동의서', s: '현장 서명 · 바로 저장',
      d: '구난·견인 전에 손님 동의를 서명으로 받아 둡니다. 금액과 작업 내용을 확인하고 서명을 받으면 이미지로 저장·전송됩니다.',
      st: ['[바로 실행]으로 동의서를 엽니다.', '금액·작업 내용을 확인합니다.', '손님 서명을 받고 저장·전송합니다.'],
      note: '나중에 분쟁이 생겼을 때 현장 서명이 가장 큰 힘이 됩니다.', vid: '13', run: 'consent' },
    { no: '13', k: 'docsbox', t: '만능 문서함', s: '내 서류 보관함',
      d: '이 폰에서 만든 계산서·동의서·명함을 한 곳에 모아 봅니다. 다시 꺼내 보내거나 다른 이름으로 저장할 수 있습니다.',
      st: ['서류함을 엽니다.', '차량번호나 날짜로 찾습니다.', '다시 보내거나 저장합니다.'],
      note: '서류는 이 폰에 남고 회원은 서버에도 함께 보관됩니다.', vid: '13', run: 'docsbox' },
    { no: '17', k: 'sos', t: '긴급 비상콜', s: '1599-4984 원터치',
      d: '사고·화재·인명 상황에서 곧바로 상황실로 연결합니다. 전화가 걸리면 위치와 상황만 말하면 됩니다.',
      st: ['[바로 실행]을 누릅니다.', '연결되면 위치와 상황을 말합니다.', '문자로 위치 링크를 함께 보냅니다.'],
      note: '비상콜은 24시간 상황실로 바로 이어집니다.', vid: '17', run: 'sos' },
    { no: '10', k: 'obs', t: '전국 관제 상황실', s: '17개 시·도 관제 · 관리자',
      d: '전국 시·도의 출동 상황을 한 지도에서 보고, 필요하면 기사 위치를 새로 고칩니다. 관리자 키가 있어야 열리는 운영 화면입니다.',
      st: ['관리자 키를 넣고 들어갑니다.', '지역별 상황을 확인합니다.', '필요한 차량 위치를 새로 고칩니다.'],
      note: '10번 안내 영상이 전국 배차 관제를 보여 줍니다.', vid: '10', run: 'obs', lock: 1 },
    { no: '07', k: 'promo', t: '광고·제휴 안내', s: '무료 입점 · 제휴 문의',
      d: '렉카연대 광고와 제휴를 문의하는 창입니다. 무료 입점, 메인 영상 노출, 제휴 수수료 안내를 한 번에 보고 그 자리에서 문의를 남깁니다.',
      st: ['혜택과 노출 방식을 봅니다.', '업체명·연락처를 남깁니다.', '담당자가 확인하고 연락드립니다.'],
      note: '7번 안내 영상이 무료 입점과 홍보 페이지 흐름을 보여 줍니다.', vid: '07', run: 'promo' },
    { no: '', k: 'radio', t: '라디오·음악', s: '운전 중 배경음악',
      d: '운전 중에 들을 라디오와 음악을 한 화면에서 고릅니다. 소리는 [끄기]로 바로 멈출 수 있어 손님이 타고 있을 때도 편합니다.',
      st: ['[바로 실행]으로 라디오·음악 창을 엽니다.', '채널을 골라 재생합니다.', '손님이 타면 바로 소리를 끕니다.'],
      note: '이 메뉴는 안내 영상 없이 글 설명과 바로 실행으로 엽니다.', vid: '', run: 'radio' }
  ];

  /* ── ② 대문 20타일 · 전체 메뉴 20칸 → 이 화면의 번호 ─────────────────── */
  var GATE_MAP = { cctv: 0, fee: 1, cam: 2, talk: 3, carreg: 4, carinfo: 5, reg: 6, search: 7, erp: 8,
    meet: 9, grp: 10, now: 11, docs: 12, tax: 13, card: 14, search2: 15, call: 16, life: 17, faq: 18, bill: 19 };
  var APPS_MAP = { cctv: 0, calc: 1, cam: 2, talk: 3, here: 11, shop: 7, naver: 20, yt: 21, radio: 27,
    wx: 17, consent: 22, docs: 23, card: 14, group: 10, sos: 24, faq: 18, obs: 25, tax: 13, promo: 26, admin: 19 };

  var CUR = -1, FROM = 'gate', SOUND = false, built = false, root, vid, prog, ttl, noEl, body, runBtn, pill;
  var PENDING = 0;   /* v712 — [바로 실행]으로 연 창을 뒤로가기로 닫으면 안내 화면으로 복귀 */
  var MENU_HIST = 0; /* v724 — 안내 화면 한 층을 히스토리에 세워, 뒤로가기가 대문까지 튕기지 않게 */
  var curRun = '';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function ico(id, w) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:' + (w || 14) + 'px;height:' + (w || 14) + 'px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function call(name, args) {
    try {
      var f = window[name];
      if (typeof f !== 'function') return false;
      f.apply(null, args || []);
      return true;
    } catch (e) { return false; }
  }
  function adminOk() {
    try {
      if (typeof window.admKey === 'function' && window.admKey()) return true;
    } catch (e0) {}
    try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e1) { return false; }
  }

  /* ── ③ 실행 — 그 메뉴의 실제 기능 (앞에서부터 되는 것을 쓴다) ──────────── */
  function openAdmin(tab) {
    if (!call('openAdminSheet')) { if (!call('rkTvOpen', ['bill'])) return false; }
    setTimeout(function () { try { if (window.admTab) window.admTab(tab || 'inv'); } catch (e) {} }, 420);
    return true;
  }
  function tvChannel(name) {
    /* 앱 화면(손안의 티비)을 열고 그 채널을 켠다 — 화면이 뜬 뒤에 채널을 부른다 */
    if (!call('rkVsOpen')) return false;
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var ok = false;
      try { ok = !!(window.rkTvOpen && window.rkTvOpen(name)); } catch (e) { ok = false; }
      if (ok || tries > 8) clearInterval(t);
    }, 180);
    return true;
  }
  var RUN = {
    cctv: function () { return call('rkCctvOpen', [{}]) || call('rkTvOpen', ['cctv']); },
    fee: function () { return call('openCalculator', [0]) || call('openCalc', []) || call('rkDocCenter', ['calc']); },
    cam: function () { return call('rkCamOpen', ['photo']) || call('rkTvOpen', ['cam']); },
    talk: function () { return call('rkVsOpen'); },
    carreg: function () { return call('openCustReg') || call('openPartnerReg'); },
    carinfo: function () { return call('openCarShare') || call('openCustReg'); },
    reg: function () { return call('openPartnerReg') || call('openCustReg'); },
    search: function () { return call('rkNowOpen') || call('openShopSearch', ['']) || call('rkTvOpen', ['naver']); },
    erp: function () { return call('rkErpOpen'); },
    meet: function () { return call('openFleetMap') || call('rkTvOpen', ['meet']); },
    grp: function () { return call('rkGrpOpen') || call('rkTvOpen', ['meet']); },
    now: function () { return call('openLocTrack') || call('rkNowOpen'); },
    docs: function () { return call('rkDocCenter', ['check']) || call('rkDocCenter', ['box']); },
    consent: function () { return call('rkDocCenter', ['consent']) || call('rkDocCenter', ['check']); },
    docsbox: function () { return call('rkDocCenter', ['box']) || call('rkDocCenter', ['check']); },
    tax: function () { return call('rkTaxOpen', [null]); },
    card: function () { return call('rkCardOpen'); },
    search2: function () {
      if (!call('rkVsOpen')) return false;
      var n = 0;
      var t = setInterval(function () {
        n++;
        var ok = false;
        try { ok = !!(window.rkTvOpenYt && window.rkTvOpenYt('')); } catch (e) { ok = false; }
        if (!ok) { try { ok = !!(window.rkTvOpen && window.rkTvOpen('youtube')); } catch (e2) { ok = false; } }
        if (ok || n > 8) clearInterval(t);
      }, 200);
      return true;
    },
    naver: function () { return tvChannel('naver'); },
    yt: function () { return tvChannel('youtube'); },
    call: function () { return call('openCallAsk', [{ preventDefault: function () {} }]) || true; },
    sos: function () { return call('openCallAsk', [{ preventDefault: function () {} }]) || true; },
    life: function () { return tvChannel('wx'); },
    faq: function () { return call('openGuideSheet', ['video']) || call('openGuideSheet', ['tv']) || call('rkGuideOpenTv'); },
    bill: function () {
      if (adminOk()) return openAdmin('inv');
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 관리자모드가 열립니다',
          onOk: function () { openAdmin('inv'); }
        });
        return true;
      }
      return openAdmin('inv');
    },
    obs: function () {
      if (adminOk()) return call('openDispatchAdmin') || openAdmin('dsp');
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 전국 관제가 열립니다',
          onOk: function () { call('openDispatchAdmin') || openAdmin('dsp'); }
        });
        return true;
      }
      return call('openDispatchAdmin');
    },
    promo: function () { return call('openPrtBenefit', ['menu']); },
    radio: function () { return call('openRadioSheet', ['menu']) || call('rkTvOpen', ['radio']); }
  };

  /* ── ④ 화면 만들기 ─────────────────────────────────────────────────── */
  function build() {
    if (built) return;
    built = true;
    root = document.createElement('section');
    root.id = 'rkm';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '메뉴 안내 — 영상 · 글 설명 · 바로 실행');
    root.innerHTML =
      '<div class="rkm-bar">'
        + '<button type="button" class="rkm-back" id="rkm-back">' + ico('i-exit', 13) + ' 메뉴로</button>'
        + '<b class="rkm-ttl" id="rkm-ttl">메뉴 안내</b>'
        + '<button type="button" class="rkm-gate" id="rkm-gate">' + ico('i-home', 13) + ' 대문</button>'
      + '</div>'
      + '<div class="rkm-body" id="rkm-body">'
        + '<div class="rkm-tv">'
          + '<video id="rkm-v" playsinline muted loop preload="metadata" aria-label="메뉴 안내 영상"></video>'
          + '<div class="rkm-prog"><i id="rkm-prog"></i></div>'
          + '<div class="rkm-tv-ctl">'
            + '<span class="rkm-hint" id="rkm-hint">무음 안내 영상</span>'
            + '<button type="button" class="rkm-cbtn" id="rkm-snd">' + ico('i-sound', 12) + '소리 켜기</button>'
            + '<button type="button" class="rkm-cbtn" id="rkm-replay">' + ico('i-refresh', 12) + '다시보기</button>'
          + '</div>'
        + '</div>'
        + '<div class="rkm-txt">'
          + '<h2 id="rkm-h2">메뉴 안내</h2>'
          + '<span class="rkm-ss" id="rkm-ss"></span>'
          + '<p class="rkm-d" id="rkm-d"></p>'
          + '<ol class="rkm-steps" id="rkm-st"></ol>'
          + '<p class="rkm-note" id="rkm-note" hidden></p>'
        + '</div>'
        + '<div class="rkm-quick" id="rkm-quick">'
          + '<b class="rkm-qttl">' + ico('i-grid', 13) + '20개 메뉴 바로 가기</b>'
          + '<div class="rkm-qrow" id="rkm-qrow"></div>'
        + '</div>'
      + '</div>'
      + '<div class="rkm-foot">'
        + '<button type="button" class="rkm-run" id="rkm-run">' + ico('i-play', 17) + '바로 실행</button>'
        + '<a class="rkm-tel2" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">' + ico('i-phone', 17) + '전화</a>'
      + '</div>';
    document.body.appendChild(root);

    pill = document.createElement('div');
    pill.id = 'rkm-pill';
    pill.hidden = true;
    pill.innerHTML =
      '<button type="button" id="rkm-p-menu">' + ico('i-exit', 13) + '메뉴로</button>'
      + '<button type="button" class="on" id="rkm-p-gate">' + ico('i-home', 13) + '대문으로</button>';
    document.body.appendChild(pill);

    vid = $('rkm-v'); prog = $('rkm-prog'); ttl = $('rkm-ttl');
    body = $('rkm-body'); runBtn = $('rkm-run');

    try {
      vid.addEventListener('timeupdate', function () {
        try {
          var d = vid.duration || 0;
          if (prog) prog.style.width = (d ? Math.min(100, (vid.currentTime / d) * 100) : 0) + '%';
        } catch (e) {}
      });
      vid.addEventListener('error', function () { try { if (prog) prog.style.width = '0'; } catch (e) {} });
    } catch (eV) {}

    $('rkm-back').addEventListener('click', function (ev) { ev.preventDefault(); backToList(); });
    $('rkm-gate').addEventListener('click', function (ev) { ev.preventDefault(); backToGate(); });
    runBtn.addEventListener('click', function (ev) { ev.preventDefault(); runNow(); });
    $('rkm-replay').addEventListener('click', function (ev) {
      ev.preventDefault();
      try { vid.currentTime = 0; } catch (e) {}
      try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    });
    $('rkm-snd').addEventListener('click', function (ev) {
      ev.preventDefault();
      SOUND = !SOUND;
      try { vid.muted = !SOUND; } catch (e) {}
      this.classList.toggle('on', SOUND);
      this.innerHTML = ico(SOUND ? 'i-mute' : 'i-sound', 12) + (SOUND ? '소리 끄기' : '소리 켜기');
      if (SOUND) { try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {} }
    });
    $('rkm-p-menu').addEventListener('click', function (ev) { ev.preventDefault(); backToMenu(); });
    $('rkm-p-gate').addEventListener('click', function (ev) { ev.preventDefault(); backToGate(); });
    /* 20개 메뉴 바로 가기 — 지금 보는 메뉴에서 다른 메뉴로 바로 이동 */
    var qrow = $('rkm-qrow');
    if (qrow) {
      var qh = '';
      for (var qi2 = 0; qi2 < 20 && qi2 < ITEMS.length; qi2++) {
        var q2 = ITEMS[qi2];
        qh += '<button type="button" class="rkm-qc' + (q2.lock ? ' lock' : '') + '" data-q="' + qi2 + '" aria-label="' + esc(q2.no + ' ' + q2.t) + '">'
          + '<i>' + esc(q2.no) + '</i><b>' + esc(q2.sh || q2.t) + '</b></button>';
      }
      qrow.innerHTML = qh;
      qrow.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.rkm-qc') : null;
        if (!b) return;
        ev.preventDefault();
        var i2 = parseInt(b.getAttribute('data-q'), 10);
        if (isFinite(i2)) open(i2, FROM);
      });
    }
  }

  /* ── ⑤ 열기 ────────────────────────────────────────────────────────── */
  function paintVideo(it) {
    var tv = root.querySelector('.rkm-tv');
    var old = root.querySelector('.rkm-still');
    if (old) old.parentNode.removeChild(old);
    if (!it.vid) {
      /* 안내 영상이 없는 메뉴 — 같은 TV 자리에 아이콘 카드 */
      try { vid.pause(); } catch (e0) {}
      try { vid.removeAttribute('src'); vid.load(); } catch (e1) {}
      vid.hidden = true;
      var st = document.createElement('div');
      st.className = 'rkm-still';
      st.innerHTML = ico(it.k === 'radio' ? 'i-radio' : 'i-film', 40)
        + '<b>' + esc(it.t) + '</b><span>이 메뉴는 안내 영상 없이<br>글 설명과 [바로 실행]으로 엽니다</span>';
      tv.insertBefore(st, vid);
      var hint = $('rkm-hint');
      if (hint) hint.textContent = '안내 영상 없는 메뉴입니다';
      if (prog) prog.style.width = '0';
      return;
    }
    vid.hidden = false;
    var src = 'assets/guide-videos/' + it.vid + '.mp4?v=gv5';
    try { vid.pause(); } catch (e0) {}
    try { vid.poster = 'assets/guide-videos/' + it.vid + '.jpg?v=gv5'; } catch (eP) {}
    try { vid.muted = !SOUND; } catch (eM) {}
    try {
      if (vid.getAttribute('src') !== src) {
        vid.src = src;
        vid.load();
      } else {
        try { vid.currentTime = 0; } catch (eT) {}
      }
    } catch (e1) {}
    try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    var hint = $('rkm-hint');
    if (hint) hint.textContent = '무음 안내 영상';
  }

  function open(idx, from) {
    var it = ITEMS[idx];
    if (!it) return false;
    build();
    if (it.lock && !adminOk()) {
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 「' + it.t + '」 안내가 열립니다',
          onOk: function () { open(idx, from); }
        });
        return true;
      }
      toast('이 메뉴는 관리자 인증이 필요합니다.');
      return false;
    }
    CUR = idx; FROM = from || 'gate';
    hidePill();
    ttl.innerHTML = (it.no ? '<span class="rkm-no-i">' + esc(it.no) + '</span>' : '') + esc(it.t);
    $('rkm-h2').textContent = it.t;
    $('rkm-ss').textContent = it.s || '';
    $('rkm-d').textContent = it.d || '';
    var stEl = $('rkm-st');
    stEl.innerHTML = (it.st || []).map(function (s2, i) {
      return '<li><i>' + (i + 1) + '</i><span>' + esc(s2) + '</span></li>';
    }).join('');
    var noteEl = $('rkm-note');
    if (it.note) { noteEl.hidden = false; noteEl.innerHTML = ico('i-sparkle', 13) + '<span>' + esc(it.note) + '</span>'; }
    else { noteEl.hidden = true; noteEl.innerHTML = ''; }
    runBtn.innerHTML = ico('i-play', 17) + '바로 실행';
    try {
      var qcs = document.querySelectorAll('#rkm-qrow .rkm-qc');
      for (var q3 = 0; q3 < qcs.length; q3++) qcs[q3].classList.toggle('on', q3 === idx);
    } catch (eQ2) {}
    paintVideo(it);
    root.hidden = false;
    /* v724 — 안내 화면도 히스토리 한 층: 뒤로가기 = 이 화면 닫고 대문(또는 전체 메뉴)으로 */
    if (!MENU_HIST) {
      try { history.pushState({ rkView: 'home', rkMenu: 1 }, ''); MENU_HIST = 1; } catch (eH) {}
    }
    try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
    /* [전체 메뉴]에서 들어왔으면 메뉴 화면은 잠시 내린다 — 그 화면은 떠 있는 동안
       0.4초마다 모든 영상·음원을 멈추는 안전장치를 돌려 안내 영상까지 멈춘다.
       [← 메뉴로]를 누르면 메뉴가 다시 올라온다. */
    if (FROM === 'apps') { try { if (window.rkAppsClose) window.rkAppsClose(); } catch (eA) {} }
    /* 대문·전체 메뉴의 영상 소리가 겹치지 않게 잠시 멈춘다(대문으로 돌아가면 다시 재생) */
    try {
      var gv = document.querySelectorAll('#rk-gate video');
      for (var i = 0; i < gv.length; i++) { try { gv[i].pause(); } catch (e1) {} }
    } catch (e2) {}
    try { body.scrollTop = 0; } catch (e3) {}
    return true;
  }

  function hideScreen() {
    if (!root) return;
    root.hidden = true;
    try { vid.pause(); } catch (e0) {}
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e1) {}
  }

  /* ── ⑥ 닫기·복귀 ───────────────────────────────────────────────────── */  function closeFeatures() {
    [['rkCctvClose'], ['rkCamClose'], ['rkNowClose'], ['closeCustReg'], ['closeVehShare'],
     ['closePartnerReg'], ['closeShopSearch'], ['closeFleet'], ['closeAdminSheet'],
     ['closeGuideSheet'], ['closePrtBenefit'], ['closeRadioSheet'], ['closeDispatchAdmin'],
     ['closeCallAsk'], ['rkVsEnd']].forEach(function (p) { call(p[0]); });
    /* 서류·세금계산서·명함 창은 닫기 함수가 없어 화면만 내린다 */
    ['rkd-doc', 'rkd-tax', 'rkd-card', 'call-ask'].forEach(function (id) {
      var d = $(id);
      if (d && !d.hidden) { try { d.hidden = true; } catch (e) {} }
    });
    /* 요금계산기 같은 단독 창(#fold-view)도 함께 정리한다 */
    try { if (window.rkFoldClose) window.rkFoldClose(); } catch (eF0) {}
    var fv = $('fold-view');
    if (fv && !fv.hidden) { try { fv.hidden = true; } catch (eF1) {} }
    try { document.body.classList.remove('rkd-open', 'fold-open'); } catch (e2) {}
  }

  function backToMenu() {
    /* 실행한 기능을 닫고 그 메뉴의 안내 화면(영상·글·바로 실행)으로 돌아온다 */
    hidePill();
    closeFeatures();
    if (CUR >= 0) open(CUR, FROM); else backToList();
  }

  function backToList() {
    /* 안내 화면을 닫고 목록(전체 메뉴) 또는 대문(20타일)으로 */
    PENDING = 0;
    dropMenuHist();
    hidePill();
    closeFeatures();
    hideScreen();
    if (FROM === 'apps') { try { if (window.rkAppsOpen) window.rkAppsOpen(); } catch (e0) {} }
    else { try { if (window.rkGateShow) window.rkGateShow(); } catch (e1) {} }
  }

  function backToGate() {
    PENDING = 0;
    dropMenuHist();
    hidePill();
    closeFeatures();
    hideScreen();
    try { if (window.rkAppsClose) window.rkAppsClose(); } catch (e0) {}
    try { if (window.rkGateShow) window.rkGateShow(); } catch (e1) {}
    try { document.body.classList.add('rk-gate-on'); } catch (e2) {}
  }

  function showPill() {
    if (!pill) return;
    /* v612 (사장님 지시) — 대문에서 바로 실행한 경우에는 하단 알약을 띄우지 않는다.
       (제목 + X 만 남겨 화면을 시원하게) 전체 메뉴에서 들어온 경우에만 [← 전체 메뉴로] 하나. */
    if (FROM !== 'apps') { hidePill(); return; }
    pill.hidden = false;
    var pm = pill.querySelector('#rkm-p-menu'), pg = pill.querySelector('#rkm-p-gate');
    try { if (pm) pm.innerHTML = ico('i-exit', 13) + '← 전체 메뉴로'; } catch (e0) {}
    try { if (pg) pg.hidden = true; } catch (e1) {}
  }
  function hidePill() { if (pill) pill.hidden = true; }
  /* v724 — 화면을 우리가(단추로) 닫을 때는 세워 둔 히스토리 한 칸도 함께 회수한다.
     폰의 < 로 닫히는 중이면(nav 가 알려 준다) 그 칸은 이미 지나갔으므로 또 back() 하지 않는다. */
  function dropMenuHist() {
    if (!MENU_HIST) return;
    MENU_HIST = 0;
    if (window.rkMenuPopClosing) return;
    try { history.back(); } catch (e) {}
  }
  window.rkMenuDropHist = dropMenuHist;

  /* ── ⑦ [▶ 바로 실행] ───────────────────────────────────────────────── */
  /* v712 (사장님 지시 #106458·#106470) — 안내 화면에서 [바로 실행]으로 연 창을 뒤로가기로 닫으면
     '대문'이 아니라 '방금 보던 그 안내 화면'으로 정확히 한 단계 돌아온다. */
  function runNow() {
    var it = ITEMS[CUR];
    if (!it) return false;
    curRun = it.run;
    PENDING = 1;
    hideScreen();
    hidePill();
    /* 대문(380)·전체 메뉴(100)가 기능 창(118~320)을 가리지 않게 대문만 내린다 */
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e0) {}
    /* 전체 메뉴가 떠 있으면 닫는다 — 그 화면은 떠 있는 동안 모든 영상·음원을 0.4초마다 멈추는
       안전장치를 돌리기 때문에(assets/apps-v608.js), 라디오 같은 소리가 같이 꺼졌다.
       [← 메뉴로]를 누르면 다시 열린다. */
    try { if (window.rkAppsClose) window.rkAppsClose(); } catch (eA0) {}
    closeFeatures();
    var ok = false;
    try { ok = !!RUN[it.run] && RUN[it.run](); } catch (e1) { ok = false; }
    if (!ok) toast('「' + it.t + '」 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.');
    setTimeout(showPill, 460);
    return ok;
  }

  /* ── ⑧ 대문 20타일 · 전체 메뉴 20칸 가로채기 ─────────────────────────── */
  function openByKey(k, from) {
    var map = from === 'apps' ? APPS_MAP : GATE_MAP;
    var idx = map[k];
    if (idx == null) return false;
    return open(idx, from);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var g = t.closest('#rk-gate .gt-ch');
    if (g) {
      var k = g.getAttribute('data-k');
      if (k && GATE_MAP[k] != null && openByKey(k, 'gate')) {
        ev.preventDefault(); ev.stopPropagation();
        return;
      }
    }
    var a = t.closest('#rk-apps .rka-tile');
    if (a) {
      var k2 = a.getAttribute('data-k');
      if (k2 && APPS_MAP[k2] != null && openByKey(k2, 'apps')) {
        ev.preventDefault(); ev.stopPropagation();
        return;
      }
    }
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (root && !root.hidden) { ev.preventDefault(); backToList(); }
    else if (pill && !pill.hidden) { ev.preventDefault(); backToGate(); }
  }, true);

  /* 영상을 빨리 바꿀 때 나는 "play() interrupted" 알림은 오류가 아니라 정상 전환음이다 */
  try {
    window.addEventListener('unhandledrejection', function (ev) {
      try {
        var m = String((ev.reason && (ev.reason.message || ev.reason)) || '');
        if (/play\(\) request was interrupted|play\(\) failed because the (user|media)/i.test(m)) ev.preventDefault();
      } catch (e0) {}
    });
  } catch (eUR) {}

  /* 실행 연결이 빠진 메뉴가 있으면 콘솔에 남긴다(20개 전수 연결 확인용) */
  try {
    for (var qi = 0; qi < ITEMS.length; qi++) {
      if (!RUN[ITEMS[qi].run]) { try { console.warn('[menu610] 실행 연결 없음:', ITEMS[qi].no, ITEMS[qi].t, ITEMS[qi].run); } catch (eW) {} }
    }
  } catch (eQ) {}

  /* 대문이 밖으로 내보내는 실행 통로(음성·바로가기)도 같은 안내 화면으로 — 옛 화면으로 튕기지 않게 */
  try {
    window.rkGateOpen = function (k) {
      if (k && GATE_MAP[k] != null) return openByKey(k, 'gate');
      return false;
    };
  } catch (eGO) {}

  /* ── ⑨ v723 — 안내 화면(영상·설명)을 거치지 않고 그 메뉴의 실제 기능만 바로 연다 ──
     대문 멀티비전(#106146·#106163)이 «아래 통화면 / 위 오른쪽 칸» 안에 그 메뉴 화면을
     얹기 위해 쓴다. 안내 화면을 띄우지 않고, 대문도 내리지 않는다(runNow 와 다른 점). */
  function runKeyOnly(k, from) {
    var map = from === 'apps' ? APPS_MAP : GATE_MAP;
    var idx = map[k];
    if (idx == null) return false;
    var it = ITEMS[idx];
    if (!it) return false;
    CUR = idx; curRun = it.run;
    var ok = false;
    try { ok = !!RUN[it.run] && RUN[it.run](); } catch (e0) { ok = false; }
    return ok;
  }

  /* 바깥에서도 부를 수 있게 */
  window.rkMenuOpen = open;
  window.rkMenuOpenKey = openByKey;
  window.rkMenuRunKey = runKeyOnly;
  window.rkMenuRun = runNow;
  window.rkMenuBack = backToMenu;
  window.rkMenuList = backToList;
  window.rkMenuGate = backToGate;
  /* v712 — 실행 창을 뒤로가기로 닫았을 때 '그 안내 화면'으로 되돌리는 통로 */
  window.rkMenuPending = function () { return !!PENDING; };
  window.rkMenuReturn = function () {
    if (!PENDING) return false;
    PENDING = 0;
    backToMenu();
    return true;
  };
  window.RK_MENU610 = ITEMS;
})();
