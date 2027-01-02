/* 레키 말·톡 공통 명령 라우터 (v848 로컬 구현)
   기준: 말로 묻든 톡으로 쓰든 같은 라우터를 타고, 기능을 꺼내고 보여주고 설명하고 실행한다.
   전화·접수·전송·결제처럼 되돌리기 어려운 일은 실행하지 않고 확인 카드만 보여준다.
   사진 중복 구분: 여러 각도 사진은 스티커·글씨·색상·타이어/축·크레인 붐대 표시를 대조해
   같은 차량을 한 대로 합치고, 특징이 다르면 분리한다. 통상 크레인 붐대·후크와 차량 전체,
   겹침 부분을 함께 본다. 붐대·후크·와이어만 보이면 본체 차량과 연결되는지 먼저 확인하고
   따로 세지 않는다. 차량 전체가 겹쳐 보이면 특징 대조로 같은 차량인지 합치고, 붐대 각도·
   후크 위치·와이어 방향으로 같은 크레인인지 구분한다. 확실하지 않으면 최소 대수와 확인 필요로
   나눈다. 기준 사례: 전도 현장 사진 6장 = 렉카·크레인 4대.
   사진 파손 판독: 찌그러짐·깨짐·떨어진 조각·긁힘·꺾임·누유·연기/불꽃 흔적 같은 실마리를
   퍼즐 맞추듯 조각 위치·모양·색상·주변 부품과 연결해 어떤 부품인지 추정한다.
   단정하지 않고 확실/가능/확인 필요로 나눠 근거를 짧게 보여주며, 모르면 추가 사진 각도를 요청한다.
   기준 사례: 컨테이너 트레일러 전도 6장 = 사용 대수 4대, 캐빈·유리·컨테이너·가드레일 파손 실마리.
   구난 사용 대수: 대형렉카는 현장에 따라 최소 1대부터 6대 정도 일한다. 사진 중복 구분으로
   실제 보이는 대수를 세고, 안 보인 대수는 지어내지 않는다. 전도·컨테이너·캐빈 파손·차로 점유
   같은 현장 규모로 필요 대수 범위를 추정하되, 대수에 따라 장비 사용 항목과 요금 근거가 달라지며
   확정 대수와 요금은 현장 확인 후 정한다.
   동일차량 분리: 색상·전면·후면·측면·스티커/글씨·타이어 규격/축 수·붐대/후크/와이어·
   경광등·장비 배치를 모두 대조해 같은 차량은 합치고 다른 차량은 분리한다. 분리한 뒤
   크레인 투입대수(1~6대)를 손님/사장님 확인 후 확정하고, 확정 전에는 예상으로 표시해
   표준요금계산서와 구난동의서의 장비 항목에 적용한다. 요금 숫자는 기존 표준요금표/단가
   데이터만 쓰고 지어내지 않으며, 개인정보는 동의 없이 저장하지 않는다.
   요금 기준: 국토교통부 고시 「구난형 특수자동차 운임·요금표」대로 적용하고, 고시/기존
   데이터에 없는 숫자는 지어내지 않는다. 할증은 위치기반 시간대·지역과 현재 시간·날짜·날씨로
   야간·우천·휴일을 자동 판단해 항목별로 나눠 보여주며, 위치가 없으면 주소·지역 이름으로
   판단하거나 확인 질문을 한다. 위치 개인정보는 동의 없이 저장하지 않는다. 윙바디·탱크로리·
   방통차·집게차·스카이·카고크레인 등 특장 차량 종류를 폭넓게 주입해 특장차 할증으로
   자동분리하고, 일반 승용·SUV·일반 카고와 오인하지 않게 맥락을 본다.
   윈치 판독: 사진은 멀리서 찍을 수도 있고 근접촬영일 수도 있어 구분을 잘해야 한다.
   멀리서 찍은 사진이라도 견인차 뒤에서 윈치 와이어가 풀려 나와 있는 모습, 후크가 걸린
   모습, 와이어 방향이 대상 차량으로 이어지는 모습이 확인되면 윈치 사용 확정으로 적용한다.
   근접촬영에서 와이어 연결·후크 걸림·드럼 감김이 보여도 마찬가지다. 와이어 흔적이 전혀
   안 보일 때만 확인 필요로 두고 추가 사진을 요청하며, 요금계산서·구난동의서에도 같은
   기준으로 적용한다(확인 전에는 윈치 항목을 확정 금액에 넣지 않는다).
   자가학습: 못 알아들은 말과 고쳐준 표현은 후보로 기록만 하고, 사장님 승인 후에만 반영한다.
   사투리·구어: 수많은 말의 구현과 사투리가 있어 맥락으로 판단한다. 어미만으로 단정하지 않고
   요금·경로·차종 단어가 함께 있을 때만 뜻을 연결한다. 앞 대화 맥락(출발·도착·톤수·특장)을
   이어받아 빠진 정보만 채우고, 주제가 바뀌면 맥락을 초기화한다. 애매하면 한 번에 하나만 묻는다. */
(function (global) {
  'use strict';

  var REGISTRY = [
    { id: 'fee', name: '출발지 넣고 요금 보기', act: 'gate:fee', aliases: ['표준요금', '요금표', '요금 계산', '견인요금', '얼마', '얼매', '견적'], desc: '국토교통부 고시 표준요금으로 거리와 요금을 보여줘요. 야간·우천·휴일·특장차 할증은 위치 시간대·날씨·차종으로 항목별 자동 적용해요. 위치를 거부해도 주소를 직접 넣으면 그대로 계산할 수 있어요.' },
    { id: 'cctv', name: '내 주변 CCTV 보기', act: 'gate:cctv', aliases: ['cctv', '씨씨티브이', '씨씨티비', '도로 상황', '도로상황', '길 막히', '차 막히'], desc: '내 주변 도로 CCTV를 바로 보여줘요.' },
    { id: 'phone', name: '전화번호', act: '', aliases: ['전화번호', '대표번호', '전화 알려', '연락처 알려'], desc: '대표번호 1599-4984, 24시간이에요. 전화는 손님이 직접 눌러 연결해요.' },
    { id: 'route', name: '가는 길·거리 보기', act: 'view:route', aliases: ['경로', '노선', '길찾기', '지도 보여', '가는 길', '어디로 가', '길 좀'], desc: '출발지·경유지·도착지 노선과 거리를 지도에 보여줘요.' },
    { id: 'join', name: '무료 입점', act: 'gate:carinfo', aliases: ['입점', '업체 등록', '기사 등록', '가입', '등록할래', '등록하고 싶'], desc: '등록증 사진 한 장으로 무료 입점을 시작할 수 있어요.' },
    { id: 'docs', name: '현장 서류', act: 'gate:docs', aliases: ['서류', '동의서', '구난동의서', '계산서'], desc: '구난동의서와 요금 서류를 꺼내 보여줘요.' },
    { id: 'translate', name: '통역', act: 'fn:rk816pTrOpen', aliases: ['통역', '외국어', '번역'], desc: '외국인 손님과 양방향 통역을 열어요.' },
    { id: 'notice', name: '공지사항', act: 'view:youtube', aliases: ['공지', '공지사항'], desc: '공지사항 TV를 보여줘요.' },
    { id: 'camera', name: '만능 카메라', act: 'gate:cam', aliases: ['카메라', '사진 찍', '사진 분석', '사진으로', '사진 봐', '찍어봐'], desc: '사진을 찍으면 차종·전도·장비는 물론 파손 실마리를 퍼즐처럼 맞춰 어떤 부품인지 확실·가능·확인 필요로 나눠 알려줘요. 대형렉카 사용 대수는 1~6대 범위에서 붐대·후크와 차량 전체·겹침 부분을 대조해 중복을 구분해 세고, 현장 규모로 필요 범위를 추정해 요금 계산까지 이어줘요.' },
    { id: 'feedback', name: '개선 안내', act: '', aliases: ['뭐가 바뀌어', '뭐 바뀌어', '개선 중', '개선중', '고치는 중', '피드백', '불편해', '바뀐 거', '업데이트 뭐'], desc: '디자인 검수 피드백을 등록해 두고 개선 중이에요. 첫 화면에 전화·레키 상담·표준요금 큰 버튼을 놓고, 버튼마다 실제 화면으로 연결하고, 글씨를 키우고 진하게 하고, 어려운 내부 용어를 손님 말로 바꾸고, 입점 문의 버튼을 더할 예정이에요. 불편한 점은 말씀해 주시면 피드백에 남길게요.' },
    { id: 'help', name: '도움말', act: '', aliases: ['도움말', '뭐 할 수', '기능 알려', '사용법'], desc: '요금 보기, 내 주변 CCTV 보기, 가는 길·거리 보기, 입점, 서류, 통역, 공지를 말이나 톡으로 바로 열 수 있어요.' }
  ];


  /* 사진 파손 퍼즐 판독: 실마리(찌그러짐·깨짐·조각·긁힘·꺾임·누유·연기 흔적)를
     위치·모양·색상·주변 부품과 연결해 부품 후보를 만든다. 사진 판독 모듈이 넘긴
     실마리 문장/목록을 받아 확실·가능·확인 필요로 나누고, 견인·구난·요금 연결을 안내한다.
     단정 금지: 근거가 약하면 추가 각도 사진을 요청한다. */
  var DAMAGE_PARTS = [
    { part: '범퍼', clues: /(범퍼|앞범퍼|뒷범퍼)/, signs: /(찌그러|깨져|떨어|긁|꺾|처짐|벌어)/, impact: '단순 견인은 가능할 수 있지만 떨어진 조각이 바퀴에 닿는지 먼저 확인해요.', fee: '견인 거리 요금 중심, 조각 정리·대기가 길면 현장 확인 항목이 붙을 수 있어요.', ask: '범퍼가 떨어졌는지 보이게 앞·뒤에서 한 장 더 찍어 주세요.' },
    { part: '그릴', clues: /(그릴|라디에이터 그릴|전면 그릴)/, signs: /(깨져|찌그러|떨어|구멍|꺾)/, impact: '라디에이터 손상과 누수가 함께 있는지 확인해야 해요.', fee: '누수가 있으면 자력 이동을 권하지 않고 견인으로 안내해요.', ask: '그릴 안쪽에서 물이 새는지 보이게 가까이 한 장 찍어 주세요.' },
    { part: '헤드램프', clues: /(헤드램프|전조등|라이트|램프)/, signs: /(깨져|금|떨어|꺼져|찌그러)/, impact: '야간·고속도로에서는 자력 이동이 위험할 수 있어요.', fee: '견인 요금에 야간·고속도로 조건이 붙는지 확인해요.', ask: '좌우 램프가 모두 보이는 정면 사진을 찍어 주세요.' },
    { part: '미러', clues: /(미러|사이드미러|백미러|거울)/, signs: /(깨져|떨어|꺾|접혀|흔들)/, impact: '차로 변경이 어려워 장거리 자력 이동은 권하지 않아요.', fee: '견인 거리와 차종이 요금 기준이에요.', ask: '미러가 붙어 있는지 옆에서 한 장 찍어 주세요.' },
    { part: '도어', clues: /(도어|문짝|운전석 문|조수석 문)/, signs: /(찌그러|안 열|꺾|긁|벌어|처짐)/, impact: '문이 안 열리면 탑승자 확인과 구난 순서가 달라져요.', fee: '구난 작업 시간이 길어지면 현장 확인 항목이 붙을 수 있어요.', ask: '문틈과 손잡이가 보이게 옆에서 한 장 찍어 주세요.' },
    { part: '캐빈', clues: /(캐빈|운전석|캡|지붕|필러)/, signs: /(찌그러|눌려|꺾|깨져|기울|무너)/, impact: '캐빈이 눌렸으면 단순 견인보다 크레인 구난을 먼저 봐야 해요.', fee: '크레인·구난 장비 사용 항목이 붙을 수 있어요.', ask: '캐빈 전체와 지붕이 보이게 비스듬히 한 장 찍어 주세요.' },
    { part: '유리', clues: /(유리|앞유리|윈드실드|창문|사이드글라스)/, signs: /(깨져|금|구멍|떨어|흩어)/, impact: '유리 조각이 흩어지면 안전 확보가 먼저예요.', fee: '견인 거리 요금 중심, 정리 시간이 길면 현장 확인이 필요해요.', ask: '깨진 유리와 운전석이 함께 보이게 한 장 찍어 주세요.' },
    { part: '프레임', clues: /(프레임|차대|섀시|샤시)/, signs: /(꺾|휘어|찌그러|금|끊어|기울)/, impact: '프레임이 꺾이면 끌어당기는 견인이 위험해 크레인·받침이 필요할 수 있어요.', fee: '구난·크레인 장비 항목이 붙을 수 있어요.', ask: '차체 아래와 바퀴 정렬이 보이게 낮게 한 장 찍어 주세요.' },
    { part: '축', clues: /(축|액슬|차축|허브)/, signs: /(꺾|휘어|빠져|기울|흔들|끊어)/, impact: '축 손상은 바퀴가 굴러가지 않을 수 있어 견인 방법을 바꿔야 해요.', fee: '받침·돌리·크레인 사용 여부가 요금에 반영돼요.', ask: '바퀴가 기울었는지 뒤에서 한 장 찍어 주세요.' },
    { part: '서스펜션', clues: /(서스펜션|쇼바|에어백|리프|판스프링|스프링)/, signs: /(꺾|처짐|기울|빠져|깨져|주저앉)/, impact: '차체가 주저앉으면 상차·견인 높이를 먼저 확인해야 해요.', fee: '구난 장비와 작업 시간 항목이 붙을 수 있어요.', ask: '차체가 한쪽으로 기울었는지 뒤에서 한 장 찍어 주세요.' },
    { part: '타이어·휠', clues: /(타이어|휠|바퀴)/, signs: /(터져|찢어|빠져|찌그러|꺾|공기|펑크|기울)/, impact: '바퀴가 굴러가지 않으면 돌리나 상차가 필요할 수 있어요.', fee: '긴급출동인지 견인인지에 따라 요금 항목이 달라져요.', ask: '바퀴 전체와 땅에 닿은 면이 보이게 한 장 찍어 주세요.' },
    { part: '컨테이너 잠금장치', clues: /(컨테이너|트위스트락|잠금장치|락킹|코너캐스팅)/, signs: /(꺾|풀려|떨어|기울|찌그러|벌어)/, impact: '컨테이너가 기울거나 잠금이 풀렸으면 크레인으로 바로 세우는 구난이 먼저예요.', fee: '크레인·구난 장비와 작업 시간 항목이 붙을 수 있어요.', ask: '컨테이너 모서리와 잠금 부위가 보이게 한 장 찍어 주세요.' },
    { part: '누유 부위', clues: /(누유|오일|연료|냉각수|물 새|기름)/, signs: /(흘러|새|젖어|웅덩이|방울|연기)/, impact: '누유가 있으면 시동을 끄고 불꽃·흡연을 멀리하는 안전 안내가 먼저예요.', fee: '현장 확인 후 견인·구난 항목을 정해요. 요금을 먼저 단정하지 않아요.', ask: '새는 곳이 어디인지, 바닥 얼룩이 보이게 한 장 찍어 주세요.' },
    { part: '연기·불꽃 흔적', clues: /(연기|불꽃|그을림|탄 흔적|화재)/, signs: /(피어|그을|타|검게|냄새)/, impact: '연기나 불꽃 흔적이 있으면 사람부터 안전한 곳으로 옮기고 119가 먼저예요.', fee: '안전 확인 전에는 요금을 안내하지 않아요.', ask: '안전한 거리에서 연기 나는 부위만 한 장 찍어 주세요. 가까이 가지 마세요.' },
    { part: '가드레일·주변 시설', clues: /(가드레일|중앙분리대|표지판|가로등|방음벽)/, signs: /(꺾|찌그러|떨어|기울|부딪)/, impact: '차로 점유와 2차 사고 위험을 먼저 봐야 해요.', fee: '구난 작업 범위와 대기 시간이 요금에 반영될 수 있어요.', ask: '차량과 가드레일이 함께 보이게 멀리서 한 장 찍어 주세요.' }
  ];
  var DAMAGE_SIGN_RE = /(찌그러|깨져|깨진|떨어진 조각|조각|긁힘|긁혀|꺾임|꺾여|휘어|누유|연기|불꽃|그을림|터져|찢어|기울|처짐|벌어|금 갔|금간|구멍)/;

  /* 구난 대형렉카 사용 대수: 보통 최소 1대부터 6대 정도 일한다.
     사진에서 중복을 구분해 확인된 대수와, 현장 규모로 추정한 필요 범위를 분리한다.
     사진에 안 보인 대수는 더하지 않으며, 확정 대수·요금은 현장 확인 후 정한다. */
  var RESCUE_UNIT_RANGE = { min: 1, max: 6 };
  var RESCUE_SCALE_FACTORS = [
    { label: '전도', points: 2, re: /(전도|뒤집|넘어졌|옆으로 누워|옆으로 넘어)/ },
    { label: '추락', points: 2, re: /(추락|절벽|아래로 떨어|도랑에 빠|구덩이에 빠)/ },
    { label: '컨테이너', points: 1, re: /(컨테이너|트위스트락|잠금장치)/ },
    { label: '캐빈 파손', points: 1, re: /(캐빈|운전석|캡|지붕|필러)[^.!?]{0,16}(찌그러|눌려|꺾|깨져|기울|무너|파손)/ },
    { label: '차로 점유', points: 1, re: /(차로 점유|전 차로|도로를 막|차로를 막|가드레일[^.!?]{0,12}(꺾|찌그러|떨어|기울|부딪|파손))/ },
    { label: '대형 화물차', points: 1, re: /(트레일러|25톤|이십오톤|대형 화물|적재물[^.!?]{0,12}(쏟아|흩어|떨어))/ },
    { label: '프레임·축 손상', points: 1, re: /(프레임|차대|섀시|샤시|축|액슬|차축|허브)[^.!?]{0,16}(꺾|휘어|빠져|기울|흔들|끊어|손상)/ }
  ];
  function rescueCountNumber(v) {
    var map = { '한': 1, '두': 2, '세': 3, '네': 4, '다섯': 5, '여섯': 6 };
    var n = map[v] || Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }
  function parseVisibleRescueUnits(input, text) {
    var items = Array.isArray(input) ? input : [input];
    for (var i = 0; i < items.length; i++) {
      var o = items[i];
      if (o && typeof o === 'object') {
        var direct = o.visibleUnits != null ? o.visibleUnits
          : (o.confirmedUnits != null ? o.confirmedUnits
          : (o.rescueUnits != null ? o.rescueUnits : o.unitCount));
        var dn = rescueCountNumber(direct);
        if (dn) return dn;
      }
    }
    var patterns = [
      /(?:사용\s*대수|사용대수|확인된\s*대수|실제\s*대수|총)\s*(?:는|은|:)?\s*(\d+|한|두|세|네|다섯|여섯)\s*대/,
      /(?:대형\s*)?(?:렉카|크레인|구난\s*차량|구난차량|장비)(?:가|는|은)?\s*(?:총\s*)?(\d+|한|두|세|네|다섯|여섯)\s*대/,
      /(\d+|한|두|세|네|다섯|여섯)\s*대(?:의)?\s*(?:대형\s*)?(?:렉카|크레인|구난\s*차량|구난차량)/
    ];
    for (var p = 0; p < patterns.length; p++) {
      var m = text.match(patterns[p]);
      if (m) return rescueCountNumber(m[1]);
    }
    return null;
  }
  /* 붐대·후크·겹침 구분: 통상 크레인 붐대와 후크, 차량 전체와 겹침 부분을 함께 본다.
     붐대·후크·와이어만 보이면 본체와 연결되는지 먼저 확인하고 따로 세지 않는다.
     차량이 겹쳐 보이면 스티커·글씨·색상·타이어/축 특징으로 같은 차량인지 합치고,
     붐대 각도·후크 위치·와이어 방향으로 같은 크레인인지 구분한다. */
  function analyzePhotoOverlap(input, text, visibleUnits) {
    var items = Array.isArray(input) ? input : [input];
    var flags = {};
    items.forEach(function (o) {
      if (o && typeof o === 'object') {
        ['boomHookOnly', 'overlap', 'uncertainOverlap', 'sameCrane'].forEach(function (k) {
          if (o[k]) flags[k] = true;
        });
      }
    });
    var boomHookOnly = !!flags.boomHookOnly ||
      /(붐대|붐|후크|훅|와이어)[^.!?]{0,20}(만 보|만 나|일부만|부분만|끝만)|본체[^.!?]{0,12}(안 보|안보|가려)/.test(text);
    var overlap = !!flags.overlap ||
      /(겹쳐 보|겹침|겹쳐 있|가려져|가려서|일부만 보|전체가 안 보|전체는 안 보|뒤에 가려|앞 차량에 가려)/.test(text);
    var uncertain = !!flags.uncertainOverlap ||
      /(확실하지 않|애매|모르겠|같은 (차량|크레인)인지|다른 (차량|크레인)인지)/.test(text);
    var needsConfirmation = boomHookOnly || overlap || uncertain;
    var minimumUnits = visibleUnits || null;
    var guidance = '';
    if (boomHookOnly) {
      guidance = '붐대·후크만 보이는 부분은 본체 차량과 연결되는지 먼저 확인하고 따로 세지 않아요. 붐대 각도·후크 위치·와이어 방향이 이미 센 크레인과 이어지면 같은 한 대로 합쳐요.';
    } else if (overlap) {
      guidance = '차량 전체가 겹쳐 보이는 부분은 스티커·글씨·색상·타이어/축 특징을 대조해 같은 차량이면 한 대로 합치고, 붐대 각도·후크 위치·와이어 방향으로 같은 크레인인지 구분해요.';
    } else if (uncertain) {
      guidance = '같은 크레인인지는 붐대 각도·후크 위치·와이어 방향과 차량 전체 특징을 대조해 구분해요.';
    }
    if (needsConfirmation) {
      guidance += minimumUnits
        ? (' 그래서 최소 ' + minimumUnits + '대로 보고, 겹친 부분에 다른 차량이 있는지는 확인 필요로 나눠요.')
        : ' 그래서 대수를 단정하지 않고 최소 대수와 확인 필요로 나눠요. 차량 전체와 붐대·후크가 함께 보이는 각도 사진이 있으면 더 정확해요.';
    }
    return {
      boomHookOnly: boomHookOnly,
      overlap: overlap,
      uncertain: uncertain,
      needsConfirmation: needsConfirmation,
      minimumUnits: minimumUnits,
      guidance: guidance
    };
  }
  function analyzeRescueUnits(input) {
    var items = Array.isArray(input) ? input : [input];
    var text = items.map(function (v) {
      return typeof v === 'string' ? v : norm((v && (v.clue || v.text || v.part || v.description)) || '');
    }).join(' ');
    var visibleUnits = parseVisibleRescueUnits(input, text);
    var factors = RESCUE_SCALE_FACTORS.filter(function (f) { return f.re.test(text); });
    var score = factors.reduce(function (sum, f) { return sum + f.points; }, 0);
    var estimatedRange;
    if (score <= 0) estimatedRange = [RESCUE_UNIT_RANGE.min, RESCUE_UNIT_RANGE.max];
    else if (score === 1) estimatedRange = [1, 2];
    else if (score === 2) estimatedRange = [2, 3];
    else if (score === 3) estimatedRange = [2, 4];
    else if (score === 4) estimatedRange = [3, 5];
    else estimatedRange = [4, 6];
    var overlapCheck = analyzePhotoOverlap(input, text, visibleUnits);
    var relevant = !!(visibleUnits || score > 0 || overlapCheck.needsConfirmation || /(구난|대형\s*렉카|렉카|크레인).*(몇\s*대|대수|필요|일하게|사용)|몇\s*대.*(필요|일해|사용)/.test(text));
    var feeBasis = visibleUnits
      ? ('장비 사용 항목은 사진에서 확인된 ' + visibleUnits + '대를 기준으로 보되')
      : ('장비 사용 항목은 추정 범위 ' + estimatedRange[0] + '~' + estimatedRange[1] + '대에 따라 달라지므로');
    var reply;
    if (visibleUnits && visibleUnits > RESCUE_UNIT_RANGE.max) {
      reply = '사진에서 ' + visibleUnits + '대로 보이지만, 구난 현장 대형렉카는 보통 1~6대 범위예요. 같은 차량을 겹쳐 센 것은 아닌지 스티커·타이어·붐대를 다시 대조해야 해요. ' + feeBasis + ' 확정 대수와 요금은 현장 확인 후 정해요.';
    } else if (visibleUnits) {
      reply = '대형렉카 사용 대수는 사진 중복을 구분해 확인된 ' + visibleUnits + '대로 봐요. 사진에 안 보인 대수는 더하지 않았어요. ' + feeBasis + ' 확정 대수와 요금은 현장 확인 후 정해요.';
    } else if (score > 0) {
      reply = '현장 규모(' + factors.map(function (f) { return f.label; }).join('·') + ')로 보면 대형렉카 필요 대수는 ' + estimatedRange[0] + '~' + estimatedRange[1] + '대 정도로 추정해요. 실제 사용 대수는 사진 중복 구분으로 세고, ' + feeBasis + ' 확정 대수와 요금은 현장 확인 후 정해요.';
    } else {
      reply = '구난 현장에서는 대형렉카가 최소 1대부터 6대 정도 일할 수 있어요. 전도·컨테이너·캐빈 파손·차로 점유 같은 현장 규모를 알려주거나 사진을 보내면 필요 대수 범위를 추정할게요. 실제 대수는 사진 중복을 구분해 세고, 확정 대수와 요금은 현장 확인 후 정해요.';
    }
    if (overlapCheck.guidance) reply += ' ' + overlapCheck.guidance;
    return {
      range: { min: RESCUE_UNIT_RANGE.min, max: RESCUE_UNIT_RANGE.max },
      visibleUnits: visibleUnits,
      minimumUnits: overlapCheck.minimumUnits,
      overlapCheck: overlapCheck,
      estimatedRange: estimatedRange,
      factors: factors.map(function (f) { return f.label; }),
      score: score,
      relevant: relevant,
      feeBasis: feeBasis,
      reply: reply
    };
  }

  /* 동일차량 분리: 사진마다 보이는 차량 조각(관측)을 색상·전후면·측면·스티커·타이어 규격·
     축 수·붐대/후크/와이어·경광등·장비 배치로 대조한다. 강한 특징이 다르면 다른 차량으로
     분리하고, 근거가 약하면 합치지 않고 확인 필요로 남긴다. */
  var VEHICLE_IDENTITY_FIELDS = [
    { key: 'color', label: '색상', weight: 2, strong: true },
    { key: 'front', label: '전면', weight: 2, strong: false },
    { key: 'rear', label: '후면', weight: 2, strong: false },
    { key: 'side', label: '측면', weight: 2, strong: false },
    { key: 'sticker', label: '스티커·글씨', weight: 3, strong: true },
    { key: 'tire', label: '타이어 규격', weight: 3, strong: true },
    { key: 'axles', label: '축 수', weight: 2, strong: true },
    { key: 'boom', label: '붐대', weight: 2, strong: false },
    { key: 'hook', label: '후크', weight: 1, strong: false },
    { key: 'wire', label: '와이어 방향', weight: 1, strong: false },
    { key: 'beacon', label: '경광등', weight: 1, strong: false },
    { key: 'equipment', label: '장비 배치', weight: 2, strong: false }
  ];
  function identityValue(v) { return norm(v).toLowerCase().replace(/\s+/g, ''); }
  function compareVehicleObservation(a, b) {
    var score = 0, conflicts = [], matched = [];
    VEHICLE_IDENTITY_FIELDS.forEach(function (f) {
      var av = identityValue(a && a[f.key]), bv = identityValue(b && b[f.key]);
      if (!av || !bv) return;
      if (av === bv) { score += f.weight; matched.push(f.label); }
      else if (f.strong) { score -= f.weight + 2; conflicts.push(f.label); }
      else { score -= 1; conflicts.push(f.label); }
    });
    return { score: score, matched: matched, conflicts: conflicts,
      same: score >= 4 && conflicts.length === 0,
      different: conflicts.length > 0 && score < 4,
      uncertain: !(score >= 4 && conflicts.length === 0) && !(conflicts.length > 0 && score < 4) };
  }
  function identifyVehicles(observations) {
    var list = Array.isArray(observations) ? observations.filter(Boolean) : [];
    var groups = [];
    list.forEach(function (obs, idx) {
      var best = null, bestCmp = null;
      groups.forEach(function (g) {
        var cmp = compareVehicleObservation(g.features, obs);
        if (!bestCmp || cmp.score > bestCmp.score) { best = g; bestCmp = cmp; }
      });
      if (best && bestCmp.same) {
        best.observations.push(idx);
        VEHICLE_IDENTITY_FIELDS.forEach(function (f) {
          if (!best.features[f.key] && obs[f.key]) best.features[f.key] = obs[f.key];
        });
        best.evidence.push(bestCmp.matched.join('·'));
      } else {
        var features = {};
        VEHICLE_IDENTITY_FIELDS.forEach(function (f) { if (obs[f.key]) features[f.key] = obs[f.key]; });
        groups.push({ id: groups.length + 1, features: features, observations: [idx],
          evidence: [], uncertain: !!(best && bestCmp && bestCmp.uncertain),
          conflicts: bestCmp ? bestCmp.conflicts : [] });
      }
    });
    var uncertainCount = groups.filter(function (g) { return g.uncertain; }).length;
    return {
      vehicles: groups,
      count: groups.length,
      minimumCount: Math.max(0, groups.length - uncertainCount),
      uncertainCount: uncertainCount,
      needsConfirmation: uncertainCount > 0,
      fields: VEHICLE_IDENTITY_FIELDS.map(function (f) { return f.label; }),
      reply: groups.length
        ? ('차량 색상·전면·후면·측면·스티커·타이어 규격·축 수·붐대/후크·경광등·장비 배치를 대조해 동일차량을 분리했어요. 분리 결과 ' + groups.length + '대' +
           (uncertainCount ? (' 중 ' + uncertainCount + '대는 겹침 때문에 확인 필요라 최소 ' + Math.max(0, groups.length - uncertainCount) + '대로 봐요.') : '로 확정할 수 있어요.'))
        : '차량 전체와 붐대·후크가 함께 보이는 사진이 있으면 색상·전후면·측면·스티커·타이어 규격까지 대조해 동일차량을 분리할게요.'
    };
  }
  function confirmCraneUnits(input) {
    var items = Array.isArray(input) ? input : [input];
    var text = items.map(function (v) { return typeof v === 'string' ? v : norm((v && (v.clue || v.text || v.description)) || ''); }).join(' ');
    var observations = [];
    items.forEach(function (o) { if (o && Array.isArray(o.observations)) observations = observations.concat(o.observations); });
    var identity = observations.length ? identifyVehicles(observations) : null;
    var units = analyzeRescueUnits(input);
    var explicit = null, confirmed = false;
    items.forEach(function (o) {
      if (o && typeof o === 'object') {
        if (o.confirmedUnits != null) { explicit = rescueCountNumber(o.confirmedUnits); confirmed = true; }
        if (o.confirmed === true) confirmed = true;
      }
    });
    var confirmMatch = text.match(/(?:크레인|대형\s*렉카|렉카|구난\s*장비|투입\s*대수|사용\s*대수)[^.!?]{0,16}?(\d+|한|두|세|네|다섯|여섯)\s*대\s*(?:로\s*)?(?:확정|맞아|맞습니다|입니다|이에요|예요)/) ||
      text.match(/(\d+|한|두|세|네|다섯|여섯)\s*대\s*(?:로\s*)?확정/);
    if (confirmMatch) { explicit = rescueCountNumber(confirmMatch[1]); confirmed = true; }
    var count = explicit || (identity && !identity.needsConfirmation ? identity.count : null) || units.visibleUnits || null;
    if (count && (count < RESCUE_UNIT_RANGE.min || count > RESCUE_UNIT_RANGE.max)) confirmed = false;
    var status = confirmed && count ? '확정' : '예상';
    var reply = (identity ? identity.reply + ' ' : '') +
      (count
        ? ('크레인 투입대수는 ' + count + '대 ' + status + '으로 ' + (status === '확정' ? '표준요금계산서와 구난동의서에 적용할게요.' : '표시해요. 손님/사장님이 확인해 주시면 확정으로 바꿔 계산서와 동의서에 적용할게요.'))
        : ('크레인 투입대수는 아직 예상 범위 ' + units.estimatedRange[0] + '~' + units.estimatedRange[1] + '대예요. 사진으로 동일차량을 분리하거나 실제 대수를 알려주시면 확정해 계산서와 동의서에 적용할게요.'));
    return { count: count, confirmed: !!(confirmed && count), status: status,
      range: { min: RESCUE_UNIT_RANGE.min, max: RESCUE_UNIT_RANGE.max },
      identity: identity, rescueUnits: units, reply: reply };
  }
  /* 표준요금계산서·구난동의서 적용: 투입대수와 장비 항목을 넣고, 요금 숫자는 기존
     요금 엔진(rkRate.calc)의 표준요금표/단가 데이터로만 계산한다. 엔진이나 거리·톤수가
     없으면 숫자를 지어내지 않고 확인 질문을 돌려준다. 개인정보는 동의 없이 저장하지 않는다. */
  function buildRescueDocuments(input) {
    var items = Array.isArray(input) ? input : [input];
    var obj = {};
    items.forEach(function (o) { if (o && typeof o === 'object' && !Array.isArray(o)) Object.assign(obj, o); });
    var text = items.map(function (v) { return typeof v === 'string' ? v : norm((v && (v.clue || v.text || v.description)) || ''); }).join(' ');
    var quote = mergeContext(parseQuoteRoute(text));
    var crane = confirmCraneUnits(input);
    var winchInfo = analyzeWinchUse(input);
    var winchCount = winchInfo.confirmed ? (winchInfo.count || Number(obj.winch) || 1) : 0;
    var tons = obj.tons != null ? Number(obj.tons) : quote.tons;
    var km = obj.km != null ? Number(obj.km) : null;
    var missing = [];
    if (!tons && !quote.vehicle) missing.push('톤수');
    if (km == null || !(km >= 0)) missing.push('거리(km)');
    if (!crane.count) missing.push('크레인 투입대수');
    var equipment = (crane.count ? ('구난장비·크레인 ' + crane.count + '대 (' + crane.status + ')') : '구난장비·크레인 투입대수 확인 필요') +
      (winchInfo.status === '확정' ? ' · 윈치 ' + winchCount + '대 (확정)' :
       winchInfo.status === '확인 필요' ? ' · 윈치 확인 필요(와이어 흔적 확인 필요)' :
       winchInfo.status === '미사용 확인' ? ' · 윈치 미사용' : '');
    var plan = null, calcError = '';
    if (!missing.length && global.rkRate && typeof global.rkRate.calc === 'function') {
      try {
        plan = global.rkRate.calc({ company: obj.company || 'std', work: obj.work || quote.work || '구난',
          tons: tons, km: km, empty: obj.empty || 0, load: obj.load || 0,
          crane: crane.count, winch: winchCount, toll: obj.toll || 0, etc: obj.etc || 0,
          f: Object.assign({}, obj.f || {}, { special: !!(quote.special || (obj.f && obj.f.special)) }),
          text: text, vehicle: quote.vehicle, autoSurcharge: true,
          at: obj.at || obj.date || null, weather: obj.weather || null,
          location: obj.location || null, region: obj.region || quote.from, address: obj.address || '',
          from: quote.from, originCurrent: quote.originCurrent, timeZone: obj.timeZone || '' });
      } catch (e) { calcError = '요금 계산 엔진 확인 필요'; }
    }
    var estimatedTotal = plan && plan.est ? plan.est.total : null;
    var estimatedSupply = plan && plan.est ? plan.est.supply : null;
    var lines = plan && plan.est && Array.isArray(plan.est.lines) ? plan.est.lines.slice() : [];
    if (!lines.some(function (l) { return /크레인/.test(l.k || ''); })) {
      lines.push({ k: equipment, v: 0, note: crane.confirmed ? '투입대수 확정 · 장비 단가는 현장 확인 후 확정' : '투입대수 예상 · 확인 후 확정' });
    }
    if (winchInfo.status === '확인 필요' && !lines.some(function (l) { return /윈치/.test(l.k || ''); })) {
      lines.push({ k: '구난장비,윈치', s: '확인 필요', q: 0, u: 0, v: 0, note: '와이어 흔적이 전혀 안 보여 단정하지 않음 · 원거리라도 와이어 풀림·후크 걸림·대상 차량으로 이어지는 와이어 방향이 확인되면 적용' });
    }
    var routeText = [quote.from, quote.via.length ? ('경유 ' + quote.via.join(', ')) : '', quote.to].filter(Boolean).join(' → ');
    var consentText = [
      '구난동의서',
      '투입 장비: ' + equipment,
      routeText ? ('노선: ' + routeText) : '노선: 확인 필요',
      tons ? ('차종/톤수: ' + tons + '톤' + (quote.special ? ' 특장차(' + (quote.specialLabel || '특장') + ')' : '')) : '차종/톤수: 확인 필요',
      STANDARD_BASIS,
      '할증: ' + ((quote.surcharge && quote.surcharge.items.length) ? quote.surcharge.items.map(function (x) { return x.label + ' ' + x.pct + '%'; }).join(' + ') : '지금 기준 없음') + ((quote.surcharge && quote.surcharge.needsWeatherQuestion) ? ' · 우천 여부는 현장 확인' : ''),
      estimatedTotal != null ? ('예상 요금: ' + estimatedTotal.toLocaleString('ko-KR') + '원 (부가세 포함, 공급가 ' + estimatedSupply.toLocaleString('ko-KR') + '원)') : '예상 요금: 거리·톤수·투입대수 확인 후 표준요금표로 계산',
      '확정 대수와 확정 요금은 현장 확인 후 정합니다.',
      '개인정보는 동의 없이 저장하지 않습니다.'
    ].join('\n');
    var askMap = { '톤수': '차는 몇 톤인가요?', '거리(km)': '견인·구난 거리는 몇 km인가요? 출발지와 도착지를 알려주시면 가는 길에서 확인할게요.', '크레인 투입대수': '크레인 투입대수는 몇 대로 확정할까요? 사진으로 동일차량을 분리해 셀 수도 있어요.' };
    var reply = crane.reply + ' ' + (missing.length
      ? ('계산서와 동의서에 적용하려면 ' + askMap[missing[0]])
      : (plan
        ? ('표준요금계산서와 구난동의서에 투입 장비와 예상 요금을 적용했어요. 예상 요금은 ' + estimatedTotal.toLocaleString('ko-KR') + '원(부가세 포함)이고, 확정 대수와 요금은 현장 확인 후 정해요.')
        : '표준요금계산서와 구난동의서에 투입 장비 항목을 적용했어요. 요금 숫자는 표준요금표 계산 화면에서 확인해 주세요. 지어내지 않을게요.'));
    return {
      quote: quote, crane: crane, winch: winchInfo, identity: crane.identity,
      missing: missing, calcError: calcError,
      calcSheet: { title: '표준요금계산서', equipment: equipment, crane: !!crane.count, craneN: crane.count || 0, winch: winchInfo, winchN: winchCount,
        craneStatus: crane.status, tons: tons || null, km: km, route: routeText, lines: lines,
        estimatedSupply: estimatedSupply, estimatedTotal: estimatedTotal,
        standardBasis: STANDARD_BASIS, surcharge: quote.surcharge || null, note: STANDARD_BASIS + ' · 확정 대수와 확정 요금은 현장 확인 후 정합니다.' },
      consent: { title: '구난동의서', equipment: equipment, craneN: crane.count || 0, craneStatus: crane.status, winch: winchInfo, winchN: winchCount,
        estimatedTotal: estimatedTotal, text: consentText,
        privacy: '개인정보는 동의 없이 저장하지 않습니다.' },
      reply: reply
    };
  }

  /* 윈치 사용 판독: 원거리 사진이라도 견인차 뒤에서 윈치 와이어가 풀려 나와 있는
     모습, 후크가 걸린 모습, 와이어 방향이 대상 차량으로 이어지는 모습이 확인되면
     사용 확정으로 적용한다. 근접촬영의 와이어 연결·드럼 감김도 마찬가지다.
     와이어 흔적이 전혀 안 보일 때만 확인 필요 + 추가 사진 요청. 서류에도 같은 기준. */
  function analyzeWinchUse(input) {
    var items = Array.isArray(input) ? input : [input];
    var obj = {};
    items.forEach(function (o) { if (o && typeof o === 'object' && !Array.isArray(o)) Object.assign(obj, o); });
    var text = items.map(function (v) { return typeof v === 'string' ? v : norm((v && (v.clue || v.text || v.description)) || ''); }).join(' ');
    var mentioned = /윈치|와이어|후크|드럼/.test(text) || obj.winch != null;
    var countM = text.match(/윈치\s*(\d+|한|두|세|네|다섯|여섯)\s*대/);
    var count = obj.winch != null ? Number(obj.winch) || 0 : (countM ? (/\d+/.test(countM[1]) ? Number(countM[1]) : ({'한':1,'두':2,'세':3,'네':4,'다섯':5,'여섯':6}[countM[1]] || 1)) : null);
    var far = /(멀리서|원거리|멀리\s*찍|전체\s*사진|전경|멀찍이)/.test(text) || obj.photoDistance === 'far';
    var close = /(근접|가까이|확대|클로즈업|가까운\s*사진)/.test(text) || obj.photoDistance === 'close';
    var wireLinked = /(와이어[^.!?]{0,14}(연결|걸려|걸렸|이어져|당기|팽팽)|윈치[^.!?]{0,14}(연결|당기|사용\s*중|감기|감겨))/.test(text);
    /* 원거리 확정 근거: 견인차 뒤에서 와이어가 풀려 나와 있음 */
    var wireUnwound = /(와이어[^.!?]{0,16}(풀려|풀린|풀려져|풀어져|나와\s*있|나와\s*있어|빠져나와|늘어져)|풀려[^.!?]{0,12}와이어|윈치[^.!?]{0,16}(풀려|풀린|풀어))/.test(text)
      || obj.wireUnwound === true || obj.winchWireUnwound === true;
    var hookOn = /(후크[^.!?]{0,14}(걸림|걸렸|걸려|연결|물려)|걸림[^.!?]{0,8}후크)/.test(text)
      || obj.hookOn === true || obj.winchHookOn === true;
    /* 원거리 확정 근거: 와이어 방향이 대상 차량으로 이어짐 */
    var wireToTarget = /(와이어[^.!?]{0,24}(대상\s*차량|사고\s*차량|차량|차)(?:으로|까지|쪽으로)?\s*(이어져|이어짐|연결|뻗어|향해|가\s*있)|와이어\s*방향[^.!?]{0,16}(차량|차|대상))/.test(text)
      || obj.wireToTarget === true || obj.winchWireToTarget === true;
    var drum = /(드럼[^.!?]{0,14}(감김|감겨|감기|돌아|회전)|윈치\s*드럼)/.test(text);
    var explicitUsed = /(윈치\s*(?:사용\s*확정|확정)|윈치\s*\d+\s*대\s*(?:확정|사용)|윈치\s*(?:사용했(?:어|습니다|어요)|썼(?:어|습니다|어요))(?![?？]))/.test(text) && !/(사용했어\?|썼어\?|사용했나요|썼나요)/.test(text);
    var explicitUnused = /(윈치\s*(?:안\s*썼|사용\s*안|미사용|없었)|윈치\s*없이)/.test(text);
    /* 와이어 흔적이 전혀 안 보인다고 한 경우: 풀림 표현이 있어도 확정 근거로 쓰지 않는다 */
    var noWireTrace = /((와이어|후크|윈치)[^.!?]{0,24}(안\s*보|보이지\s*않|흔적[^.!?]{0,10}없|전혀[^.!?]{0,12}안)|흔적[^.!?]{0,12}(전혀\s*)?(안\s*보|없))/.test(text)
      && !explicitUsed;
    if (noWireTrace) { wireLinked = false; wireUnwound = false; hookOn = false; wireToTarget = false; drum = false; }
    var visible = wireLinked || wireUnwound || hookOn || wireToTarget || drum;
    var status, used, evidence, ask = '';
    if (explicitUnused) {
      status = '미사용 확인'; used = false; count = 0;
      evidence = '윈치를 쓰지 않았다고 확인됐어요.';
    } else if (visible || explicitUsed) {
      /* 원거리·근접 가리지 않고 와이어 풀림·후크 걸림·대상 차량 방향이 확인되면 확정 */
      status = '확정'; used = true; if (!count) count = 1;
      evidence = explicitUsed && !visible ? '윈치 사용이 확인됐어요.'
        : (far && !close ? '멀리서 찍은 사진이라도 ' : '사진에서 ')
          + [wireUnwound ? '견인차 뒤에서 윈치 와이어가 풀려 나와 있는 모습' : '',
             hookOn ? '후크가 걸린 모습' : '',
             wireToTarget ? '와이어 방향이 대상 차량으로 이어지는 모습' : '',
             wireLinked ? '와이어 연결' : '',
             drum ? '드럼 감김' : ''].filter(Boolean).join('·')
          + '이 확인돼 윈치 사용으로 확정해요.';
    } else if (mentioned || /(구난|전도|추락|크레인|대형\s*렉카)/.test(text)) {
      status = '확인 필요'; used = null;
      evidence = '와이어 흔적이 전혀 안 보여 윈치 사용 여부를 단정하지 않아요.';
      ask = '견인차 뒤쪽과 윈치 와이어가 대상 차량으로 이어지는 방향이 보이게 한 장 더 찍어 주세요. 가까이 찍으면 더 또렷해요.';
    } else {
      status = '해당 없음'; used = null; evidence = '';
    }
    var reply = status === '해당 없음' ? '' :
      ('윈치 사용: ' + status + (used && count ? ' ' + count + '대' : '') + '. ' + evidence +
       (ask ? ' ' + ask : '') +
       (status === '확인 필요' ? ' 확인 전에는 요금계산서·구난동의서에 윈치 항목을 확정으로 넣지 않아요.' :
        status === '확정' ? ' 요금계산서·구난동의서에 윈치 사용 항목으로 적용해요.' : ''));
    return { status: status, used: used, count: used ? (count || 1) : 0,
      confirmed: status === '확정', needsCloseup: status === '확인 필요', needsPhoto: status === '확인 필요',
      far: far, close: close, visible: visible,
      wireUnwound: wireUnwound, hookOn: hookOn, wireToTarget: wireToTarget, noWireTrace: noWireTrace,
      evidence: evidence, ask: ask,
      applyToDocuments: status === '확정', reply: reply };
  }

  function analyzeDamagePuzzle(input) {
    var items = Array.isArray(input) ? input : [input];
    var text = items.map(function (v) { return typeof v === 'string' ? v : norm((v && (v.clue || v.text || v.part)) || ''); }).join(' ');
    var found = [];
    DAMAGE_PARTS.forEach(function (rule) {
      var named = rule.clues.test(text);
      var signed = rule.signs.test(text) || DAMAGE_SIGN_RE.test(text);
      if (!named && !signed) return;
      if (!named) return; /* 부품 실마리 없이 파손 흔적만으로는 특정 부품을 단정하지 않는다 */
      var level = signed ? '확실' : '가능';
      if (/(아마|같아|인 듯|인듯|모르겠|애매)/.test(text)) level = '가능';
      found.push({ part: rule.part, level: level, evidence: signed ? '부품 이름과 파손 흔적이 함께 보여요' : '부품은 보이지만 파손 흔적은 더 확인이 필요해요', impact: rule.impact, fee: rule.fee, ask: rule.ask });
    });
    if (!found.length && DAMAGE_SIGN_RE.test(text)) {
      found.push({ part: '확인 필요', level: '확인 필요', evidence: '파손 흔적은 보이지만 어느 부품 조각인지 위치·모양·색상 대조가 더 필요해요', impact: '부품을 맞추기 전에는 견인 방법을 단정하지 않아요.', fee: '부품과 작업 방법이 정해진 뒤 요금 항목을 안내해요.', ask: '조각이 떨어진 자리와 주변 부품이 함께 보이게 비스듬히 한 장, 가까이 한 장 찍어 주세요.' });
    }
    var rescueUnits = analyzeRescueUnits(input);
    var winch = analyzeWinchUse(input);
    var _reply = damagePuzzleReply(found, rescueUnits);
    if (winch.reply) _reply += '\n' + winch.reply;
    return { parts: found, text: text, rescueUnits: rescueUnits, winch: winch, reply: _reply };
  }
  function damagePuzzleReply(found, rescueUnits) {
    if (!found || !found.length) {
      var base = '사진을 보내 주세요. 찌그러짐·깨짐·떨어진 조각·긁힘·꺾임·누유 흔적 같은 실마리를 퍼즐처럼 맞춰 어떤 부품인지 확실·가능·확인 필요로 나눠 알려드릴게요. 조각 위치와 주변 부품이 함께 보이게 찍으면 더 정확해요.';
      return rescueUnits && rescueUnits.relevant ? (base + '\n' + rescueUnits.reply) : base;
    }
    var lines = found.map(function (f) {
      return '· ' + f.level + ' — ' + f.part + ': ' + f.evidence + '. ' + f.impact + ' ' + f.fee;
    });
    var need = found.filter(function (f) { return f.level !== '확실'; });
    var tail = need.length ? (' 더 맞추려면 ' + need[0].ask) : ' 다른 각도 사진도 있으면 같은 차량인지 대조해 겹쳐 세지 않을게요.';
    var unitLine = rescueUnits && rescueUnits.relevant ? ('\n' + rescueUnits.reply) : '';
    return '사진 실마리를 퍼즐처럼 맞춰 봤어요.\n' + lines.join('\n') + unitLine + '\n단정하지 않고 근거로만 말씀드린 거예요.' + tail;
  }

  /* 국토교통부 고시 기준 + 위치기반 할증 자동판단 + 특장 차량 사전(승인 주입).
     요금 엔진(rkRate)이 있으면 그 판단을 쓰고, 없으면 같은 규칙으로 여기서 판단한다.
     위치 좌표는 판단에만 쓰고 저장하지 않는다. */
  var STANDARD_BASIS = '국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준';
  var SPECIAL_VEHICLE_TYPES = [
    { key:'wingbody', label:'윙바디', re:/윙\s*바디|윙탑|윙\s*트럭/ },
    { key:'reefer', label:'냉장·냉동탑차', re:/냉장\s*탑차|냉동\s*탑차|냉장차|냉동차|냉장\s*트럭|냉동\s*트럭/ },
    { key:'box', label:'탑차', re:/탑차|박스차|박스\s*트럭|내장탑|알루미늄탑/ },
    { key:'tanker', label:'탱크로리', re:/탱크로리|탱크차|탱크\s*트럭|유조차|화학\s*탱크|우유\s*탱크|LPG\s*탱크|고압가스\s*운반/ },
    { key:'sewage', label:'방통차', re:/방통차|분뇨\s*(?:수거)?차|정화조\s*(?:청소)?차|오수\s*수거차/ },
    { key:'grapple', label:'집게차', re:/집게차|집게\s*트럭|그래플\s*(?:차|트럭)?/ },
    { key:'sky', label:'스카이·고소작업차', re:/스카이\s*(?:차|작업차|트럭)|고소\s*작업차|고소차|항공작업차/ },
    { key:'cargo-crane', label:'카고크레인', re:/카고\s*크레인|크레인\s*카고|붐\s*트럭/ },
    { key:'dump', label:'덤프', re:/덤프\s*(?:트럭|차)?|덤프트럭/ },
    { key:'mixer', label:'믹서·레미콘', re:/믹서\s*(?:트럭|차)?|레미콘\s*(?:차|트럭)?|콘크리트\s*믹서/ },
    { key:'lowbed', label:'저상트레일러', re:/저상\s*(?:트레일러|추레라)|로베드|로우베드/ },
    { key:'trailer', label:'트레일러', re:/트레일러|추레라|평판\s*트레일러|컨테이너\s*트레일러|윙\s*트레일러/ },
    { key:'car-carrier', label:'카캐리어', re:/카\s*캐리어|차량\s*운반차|자동차\s*운반차|캐리어\s*트럭/ },
    { key:'cleaning', label:'청소차', re:/청소차|노면\s*청소차|진공\s*청소차|압축\s*진개차|진개차|쓰레기\s*수거차|재활용\s*수거차/ },
    { key:'water', label:'살수차', re:/살수차|물\s*뿌리는\s*차|제설차|염수\s*살포차/ },
    { key:'fire-ems', label:'소방·구급 특수차', re:/소방차|소방\s*특수차|구급차|응급\s*구조차|구조공작차|화학소방차/ },
    { key:'camper', label:'캠핑카', re:/캠핑카|캠퍼\s*밴|모터홈|카라반\s*견인차/ },
    { key:'food', label:'푸드트럭', re:/푸드\s*트럭|이동\s*음식차|밥차/ },
    { key:'mobile-repair', label:'이동정비차', re:/이동\s*정비차|이동\s*수리차|정비\s*트럭|이동\s*서비스차/ },
    { key:'tow-truck', label:'견인차', re:/(?:내\s*차|차량|차종|대상\s*차량|사고\s*차량|고장\s*차량)[^.!?]{0,12}견인차|견인차를\s*(?:견인|구난|실어|끌어)|렉카차(?:를|가)\s*(?:견인|구난|고장|사고)/ },
    { key:'crane', label:'크레인', re:/크레인차|이동식\s*크레인|차량\s*탑재형\s*크레인|크레인\s*차량/ },
    { key:'forklift', label:'지게차·지게차 운반', re:/지게차\s*(?:운반|실어|견인|구난|고장)?|포크리프트/ },
    { key:'multi-axle', label:'축차', re:/축차|다축\s*(?:차|트럭)|가변축\s*(?:차|트럭)/ },
    { key:'bulk', label:'벌크차', re:/벌크차|벌크\s*트럭|시멘트\s*벌크|분체\s*운반차/ },
    { key:'ladder', label:'사다리차', re:/사다리차|고가\s*사다리차|이삿짐\s*사다리/ },
    { key:'live-fish', label:'활어차', re:/활어차|활어\s*운반차|수산물\s*운반차/ },
    { key:'livestock', label:'가축운반차', re:/가축\s*운반차|축산차|가축차|동물\s*운반차/ },
    { key:'armroll', label:'암롤·후크리프트', re:/암롤\s*(?:차|트럭)?|후크\s*리프트|롤온\s*롤오프/ },
    { key:'special-general', label:'특장차', re:/특장차|특수용도형\s*화물차|특수용도\s*(?:차|트럭|화물차)|특장\s*(?:차|트럭)/ }
  ];
  function detectSpecialVehicle(text, opts) {
    if (global.rkRate && typeof global.rkRate.detectSpecialVehicle === 'function') {
      try { return global.rkRate.detectSpecialVehicle(text, opts); } catch (e) {}
    }
    var t = String(text || '');
    var vehicleContext = !!(opts && opts.vehicleContext) || /(견인|구난|요금|얼마|견적|톤|차량|차종|트럭|화물차|에서|까지|출발|도착|고장|사고|실어|끌어)/.test(t);
    var found = [];
    SPECIAL_VEHICLE_TYPES.forEach(function (v) {
      var m = t.match(v.re); if (!m) return;
      if (!vehicleContext && !/(차|트럭|탑차|트레일러|캐리어|캠핑카|푸드트럭)/.test(m[0])) return;
      found.push({ key:v.key, label:v.label, matched:m[0] });
    });
    if (found.some(function (x) { return x.key === 'cargo-crane'; })) found = found.filter(function (x) { return x.key !== 'crane'; });
    if (found.some(function (x) { return x.key === 'reefer'; })) found = found.filter(function (x) { return x.key !== 'box'; });
    if (found.some(function (x) { return x.key === 'lowbed'; })) found = found.filter(function (x) { return x.key !== 'trailer'; });
    return { special: found.length > 0, type: found.length ? found[0].key : '', label: found.length ? found[0].label : '', types: found };
  }
  function transientLocationContext(q) {
    var loc = {};
    try {
      var src = global.__rkLocationContext || global.__rekkiLocation || null;
      if (src && typeof src === 'object') loc = { region: src.region || src.address || '', address: src.address || '', timeZone: src.timeZone || src.timezone || '', lat: src.lat, lng: src.lng, latitude: src.latitude, longitude: src.longitude };
    } catch (e) {}
    var weather = null;
    try { weather = global.__rekkiWeather || global.__rkWeather || null; } catch (e2) {}
    var at = null;
    try { at = global.__talkFakeNow || global.__rkFakeNow || null; } catch (e3) {}
    return { location: loc, weather: weather, at: at,
      region: loc.region || (q && q.from && q.from !== '현재 위치' ? q.from : ''),
      address: loc.address || '', originCurrent: !!(q && q.originCurrent) };
  }
  function autoSurchargeForQuote(q) {
    var ctx = transientLocationContext(q);
    var input = { text: q.text || '', vehicle: q.vehicle || '', f: { special: !!q.special },
      at: ctx.at, weather: ctx.weather, location: ctx.location, region: ctx.region,
      address: ctx.address, from: q.from, originCurrent: ctx.originCurrent };
    if (global.rkRate && typeof global.rkRate.autoSurcharge === 'function') {
      try { return global.rkRate.autoSurcharge(input); } catch (e) {}
    }
    var tz = ctx.location.timeZone || 'Asia/Seoul';
    var date = ctx.at ? new Date(ctx.at) : new Date();
    var z = { h: date.getHours(), min: date.getMinutes(), dow: date.getDay(), ds: date.toISOString().slice(0,10) };
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23', weekday:'short' }).formatToParts(date);
      var o = {}; parts.forEach(function (x) { o[x.type] = x.value; });
      var dm = { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 };
      z = { h:Number(o.hour), min:Number(o.minute), dow:dm[o.weekday], ds:o.year + '-' + o.month + '-' + o.day };
    } catch (e2) {}
    var t = q.text || '';
    var night = /야간|심야/.test(t) ? true : (/주간/.test(t) ? false : (z.h >= 20 || z.h < 6));
    var holiday = /휴일|공휴일|일요일/.test(t) ? true : (/평일/.test(t) ? false : z.dow === 0);
    var wRaw = typeof ctx.weather === 'string' ? ctx.weather : String((ctx.weather && (ctx.weather.kind || ctx.weather.weather)) || '');
    var rain = /(비\s*(?:와|오|오는|내리)|우천|빗길|호우)/.test(t) || /rain|shower|storm/.test(wRaw);
    var snow = /(눈\s*(?:와|오|오는|내리)|폭설|눈길)/.test(t) || /snow/.test(wRaw);
    var weatherKnown = rain || snow || /clear|partly|cloudy|fog|맑|흐림/.test(wRaw) || /(맑|비\s*안|눈\s*안)/.test(t);
    var items = [];
    if (night) items.push({ k:'night', label:'야간', pct:30, basis:tz });
    if (holiday) items.push({ k:'holiday', label:'휴일', pct:30, basis:z.ds });
    if (rain) items.push({ k:'rain', label:'우천', pct:30, basis:'날씨' });
    if (snow) items.push({ k:'snow', label:'눈', pct:30, basis:'날씨' });
    if (q.special) items.push({ k:'special', label:'특장차' + (q.specialLabel ? '(' + q.specialLabel + ')' : ''), pct:30, basis:'특장 차량 자동분리' });
    return { basis: STANDARD_BASIS, standardBasis: STANDARD_BASIS, items: items,
      pct: items.reduce(function (a, x) { return a + x.pct; }, 0),
      f: { night:night, holiday:holiday, rain:rain, snow:snow, special:!!q.special },
      location: { region: ctx.region, timeZone: tz, source: ctx.region ? '주소·지역 이름' : '현재 위치 시간대', stored: false },
      needsWeatherQuestion: !weatherKnown, weatherQuestion: !weatherKnown ? '지금 현장에 비나 눈이 오고 있나요?' : '',
      specialVehicle: detectSpecialVehicle(t, { vehicleContext: true }) };
  }
  function surchargeReply(q) {
    var sur = q.surcharge || autoSurchargeForQuote(q);
    var bits = sur.items.map(function (x) { return x.label + ' ' + x.pct + '%'; });
    var line = STANDARD_BASIS + '으로 계산해요. 할증은 ' + (bits.length ? bits.join(' + ') + ' 항목으로 자동 적용해요.' : '지금 시간·날짜 기준으로는 붙는 항목이 없어요.');
    if (sur.needsWeatherQuestion) line += ' ' + sur.weatherQuestion + ' 비나 눈이 오면 우천·눈 할증도 항목으로 나눠 붙일게요.';
    return line;
  }

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function compact(s) { return norm(s).replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, ''); }

  /* 사투리·구어 사전: 표현을 표준말로 바꾸되, 어미(-여/-유/-데이/-나/-소/-인교)만으로는
     뜻을 단정하지 않는다. 요금·경로·차종 같은 맥락 단어가 함께 있을 때만 연결된다. */
  var KOR_NUM = { '한': 1, '두': 2, '세': 3, '네': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10,
                  '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9, '십': 10 };
  /* 승인 주입 사전: 사장님 승인 후에만 여기에 들어간다. 승인 전 교정은 현재 대화에만 적용.
     2026-12-26 목인수님 승인("주입시켜")으로 아래 사투리·구어·지명 표기를 기본 사전에 주입했다. */
  var APPROVED_INJECTIONS = {
    '얼매고': '얼마', '얼마여': '얼마', '얼마유': '얼마', '얼마데이': '얼마',
    '얼마인교': '얼마', '얼마인겨': '얼마', '얼매냐': '얼마', '얼마고': '얼마',
    '끌어줘': '견인해줘', '실어줘': '견인해줘', '업어줘': '견인해줘',
    '끌어다줘': '견인해줘', '실어다줘': '견인해줘', '업어다줘': '견인해줘',
    '들렀다 가': '들러서', '들렀다가': '들러서', '찍고 가': '들러서',
    '거쳐 가': '들러서', '경유해서 가': '들러서',
    '아이씨': 'IC', '아이시': 'IC', '인터체인지': 'IC'
  };
  var approvedMap = {};
  Object.keys(APPROVED_INJECTIONS).forEach(function (k) { approvedMap[k] = APPROVED_INJECTIONS[k]; });
  try {
    var savedApproved = JSON.parse(global.localStorage.getItem('rk_learn_approved_v1') || '{}') || {};
    Object.keys(savedApproved).forEach(function (k) { approvedMap[k] = savedApproved[k]; });
  } catch (eA) {}
  function approveAndInject(expr, meaning) {
    if (!expr || !meaning) return false;
    approvedMap[norm(expr)] = norm(meaning);
    try { global.localStorage.setItem('rk_learn_approved_v1', JSON.stringify(approvedMap)); } catch (eA2) {}
    return true;
  }
  function applyApproved(t) {
    Object.keys(approvedMap).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) {
      if (k) t = t.split(k).join(approvedMap[k]);
    });
    return t;
  }
  function normalizeDialect(text) {
    var t = applyApproved(norm(text));
    /* 삯: 견인·구난·경로 맥락일 때만 요금으로 본다. 옷 삯 같은 일반대화는 건드리지 않는다. */
    if (/(견인|구난|톤|윙바디|트레일러|에서|까지|들러서|경유)/.test(t)) t = t.replace(/삯/g, '요금');
    /* IC 발음 표기: 당진 아이씨 / 당진아이씨 / 당진 아이시 / 당진 인터체인지 -> 당진IC */
    t = t.replace(/([가-힣]{2,8})\s*(?:아이\s*씨|아이\s*시|에이씨|인터체인지|IC)(?=$|\s|까지|로|에서|요|여|유)/gi, '$1IC');
    /* 지명 오인 표기(승인 주입): 음성인식이 자주 바꾸는 대표 지명만, 경로 맥락에서 바로잡는다. */
    if (/(에서|까지|들러서|경유|견인|구난|요금|얼마)/.test(t)) {
      t = t.replace(/청복(?=\s|들러서|경유|에서|까지)/g, '청북')
           .replace(/매성(?=\s|에서)/g, '매송')
           .replace(/당진시(?=\s*IC|\s*에서|\s*까지)/g, '당진');
    }
    /* 요금 묻는 사투리: 얼매고/얼마여/얼마유/얼마데이/얼마인교/얼마나 되나 등 */
    t = t.replace(/얼매(?:고|요|유|여|데이|인교|나)?/g, '얼마');
    t = t.replace(/얼마(?:여|유|데이|인교|예요|에요|냐|임|요)?(?=$|\s|[?!.])/g, '얼마');
    t = t.replace(/얼마나\s*(?:되나|됩니까|되요|돼요|하노|하요)?/g, '얼마');
    /* 견인 부탁 구어: 끌어줘/실어줘/업어줘/끌어가줘 (차·요금 맥락은 뒤에서 판단) */
    t = t.replace(/(?:끌어|실어|업어|견인해|토잉해)\s*(?:줘|주라|주세요|주이소|주이데이|줄래|줄수있나|줄 수 있나)?/g, '견인해줘');
    /* 경유 표현: 들렀다 가 / 들리고 가 / 찍고 가 / 거쳐 가 */
    t = t.replace(/(?:들렀다|들렸다|들리고|찍고|거쳐)\s*(?:가|가줘|가야|갈래)?(?=\s)/g, '들러서');
    t = t.replace(/들렀다\s*가/g, '들러서');
    t = t.replace(/\s들러\s/g, ' 들러서 ');
    /* 톤차: 5톤차/오톤차 -> 5톤, 한글 숫자 톤 */
    t = t.replace(/(\d+(?:\.\d+)?)\s*톤\s*차/g, '$1톤');
    /* 소수 톤 말하기: 삼점오톤/삼쩜오톤/이점오톤 -> 3.5톤/2.5톤 */
    t = t.replace(/(일|이|삼|사|오|육|칠|팔|구)\s*(?:점|쩜)\s*(일|이|삼|사|오|육|칠|팔|구)\s*톤(?:차)?/g,
      function (m, a, b) { return KOR_NUM[a] + '.' + KOR_NUM[b] + '톤'; });
    /* 복합 톤 말하기: 십일톤=11톤, 이십오톤=25톤, 십이톤=12톤 */
    t = t.replace(/(이|삼|사|오)?십(일|이|삼|사|오|육|칠|팔|구)?\s*톤(?:차)?/g, function (m, tens, ones) {
      return ((tens ? KOR_NUM[tens] : 1) * 10 + (ones ? KOR_NUM[ones] : 0)) + '톤';
    });
    t = t.replace(/(다섯|여섯|일곱|여덟|아홉|열|한|두|세|네|일|이|삼|사|오|육|칠|팔|구)\s*톤(?:차)?/g, function (m, n) { return KOR_NUM[n] + '톤'; });
    /* 윙: 차종 맥락일 때만 윙바디. '윙크' 같은 말은 건드리지 않는다. */
    if (/(톤|차|트럭|견인|요금|얼마|에서|까지)/.test(t)) t = t.replace(/윙(?!바디|크)(?=차|트럭|인데|이여|이유|여|유|\s|$)/g, '윙바디');
    return norm(t);
  }
  function hasDialectEnding(t) { return /(여|유|데이|인교|이소|하소|나|노)[?!.]?$/.test(norm(t)); }

  /* 맥락 유지: 앞 대화의 출발·경유·도착·톤수·특장·작업을 이어받는다.
     주제가 바뀌거나 '새로/처음부터/취소'라고 하면 초기화한다. 15분 지나면 만료. */
  var context = null;
  function freshContext() { return { tons: null, vehicle: '', special: false, specialType: '', specialLabel: '', work: '', from: '', via: [], to: '', originCurrent: false, pending: '', at: Date.now() }; }
  function resetContext() { context = null; }
  function liveContext() {
    if (context && Date.now() - context.at > 15 * 60 * 1000) context = null;
    return context;
  }
  function mergeContext(q) {
    var c = liveContext() || freshContext();
    if (q.tons) c.tons = q.tons;
    if (q.vehicle) c.vehicle = q.vehicle;
    if (q.special) { c.special = true; c.specialType = q.specialType || c.specialType || ''; c.specialLabel = q.specialLabel || c.specialLabel || ''; }
    if (q.work) c.work = q.work;
    if (q.originCurrent) { c.from = '현재 위치'; c.originCurrent = true; }
    else if (q.from) { c.from = q.from; c.originCurrent = false; }
    if (q.via && q.via.length) c.via = q.via;
    if (q.to) c.to = q.to;
    c.at = Date.now();
    context = c;
    var out = { text: q.text, tons: c.tons, vehicle: c.vehicle, special: c.special, specialType: c.specialType || '', specialLabel: c.specialLabel || '', work: c.work, from: c.from, via: c.via.slice(), to: c.to, originCurrent: !!c.originCurrent, needsLocation: !!c.originCurrent, missing: [] };
    out.surcharge = autoSurchargeForQuote(out);
    if (!out.from) out.missing.push('출발지');
    if (!out.to) out.missing.push('도착지');
    if (!out.tons && !out.vehicle) out.missing.push('톤수');
    out.readyForRoute = !!(out.from && out.to);
    out.readyForFee = !!(out.from && out.to && (out.tons || out.vehicle));
    c.pending = out.missing[0] || '';
    return out;
  }

  /* 핵심 요금 문장 파싱: 출발·경유·도착·톤수·특장. 거리와 요금은 지어내지 않는다. */
  function parseQuoteRoute(text) {
    var t = normalizeDialect(text);
    var out = { text: t, tons: null, vehicle: '', special: false, specialType: '', specialLabel: '', specialTypes: [], work: '', from: '', via: [], to: '', originCurrent: false, needsLocation: false, missing: [] };
    var tm = t.match(/(\d+(?:\.\d+)?)\s*(?:톤|t\b)(?!\s*(?:이상|초과))/i);
    if (tm) out.tons = Number(tm[1]);
    var sv = detectSpecialVehicle(t, { vehicleContext: true });
    if (sv.special) { out.special = true; out.specialType = sv.type; out.specialLabel = sv.label; out.specialTypes = sv.types; out.vehicle = sv.label; }
    var vm = t.match(/승용차|SUV|버스|오토바이|화물차|트럭/i); if (vm && !out.special) out.vehicle = vm[0].toUpperCase();
    if (/구난|전도|추락|뒤집|넘어졌|윈치|크레인/.test(t)) out.work = '구난';
    else if (/배터리|타이어|펑크|시동/.test(t)) out.work = '긴급출동';
    else if (/견인|토잉/.test(t)) out.work = '견인';

    /* "여기서 당진IC까지" / "내 위치에서 청북 들러 당진IC까지" — 현재 위치를 출발지로 본다.
       실제 좌표는 여기서 수집하지 않는다. 길·거리 화면이 위치 허용 여부를 확인하고,
       거부하면 손님이 출발지 주소를 직접 넣는 길로 이어간다. */
    var PLACE = '([가-힣A-Za-z0-9]{2,12}(?:IC|ic)?)';
    var curM = t.match(/(?:여기서(?:부터)?|여기\s*기준|내\s*위치(?:에서|부터|\s*기준)?|현위치(?:에서|부터|\s*기준)?|현재\s*위치(?:에서|부터|\s*기준)?|지금\s*위치(?:에서|부터|\s*기준)?)/);
    if (curM && /(까지|들러서|경유|요금|얼마|견인|구난)/.test(t)) {
      out.from = '현재 위치'; out.originCurrent = true; out.needsLocation = true;
      var afterCur = t.slice(curM.index + curM[0].length);
      var curVia = afterCur.match(new RegExp('^\\s*' + PLACE + '\\s*(?:들려서|들러서|경유(?:해서|해|지)?|거쳐서|거쳐|찍고)\\s*' + PLACE + '\\s*까지'));
      var curTo = afterCur.match(new RegExp('^\\s*' + PLACE + '\\s*까지'));
      if (curVia) { out.via = [curVia[1]]; out.to = curVia[2]; }
      else if (curTo) { out.to = curTo[1]; }
    }
    /* "매송에서 청북 들려서 당진IC까지" / "매송에서 청북 경유 당진IC까지" */
    var mExp = t.match(new RegExp(PLACE + '\\s*출발[,]?\\s+' + PLACE + '\\s*경유[,]?\\s+' + PLACE + '\\s*도착'));
    if (mExp && !out.originCurrent) { out.from = mExp[1]; out.via = [mExp[2]]; out.to = mExp[3]; }
    var m = (out.from || out.originCurrent) ? null : t.match(new RegExp(PLACE + '\\s*에서\\s+(.+?)\\s*(?:들려서|들러서|경유(?:해서|해|지)?|거쳐서|거쳐|찍고)\\s*' + PLACE + '\\s*까지'));
    if (m) {
      out.from = m[1];
      out.via = m[2].split(/[,\s]+/).map(function (v) { return v.replace(/(이여|이유|여|유)$/, ''); }).filter(Boolean);
      out.to = m[3];
    } else {
      var m2 = t.match(new RegExp(PLACE + '\\s*(?:에서|출발\\s*[,]?\\s*)\\s*' + PLACE + '\\s*(?:까지|도착|로\\s*가|로)'));
      if (!out.originCurrent && m2 && !/^(여기|저기|거기)$/.test(m2[1]) && !/^(여기|저기|거기)$/.test(m2[2])) { out.from = m2[1]; out.to = m2[2]; }
      /* "청북 들러서 당진IC까지"처럼 출발지만 빠진 경우 */
      var m3 = t.match(new RegExp('^.*?([가-힣A-Za-z0-9]{2,12})\\s*(?:들려서|들러서|경유)\\s*' + PLACE + '\\s*까지'));
      if (!out.to && !out.originCurrent && m3) { out.via = [m3[1]]; out.to = m3[2]; }
    }
    /* 여기/저기 같은 지시어는 지명으로 단정하지 않는다 */
    if (/^(여기|저기|거기)$/.test(out.from)) out.from = '';
    if (/^(여기|저기|거기)$/.test(out.to)) out.to = '';
    if (!out.from) out.missing.push('출발지');
    if (!out.to) out.missing.push('도착지');
    if (!out.tons && !out.vehicle) out.missing.push('톤수');
    out.readyForRoute = !!(out.from && out.to);
    out.readyForFee = !!(out.from && out.to && (out.tons || out.vehicle));
    out.surcharge = autoSurchargeForQuote(out);
    return out;
  }

  function isQuoteAsk(t) {
    var n = normalizeDialect(t);
    if (/(요금|얼마|견적)/.test(n) && (/(견인|구난|톤|에서|까지|들러서|경유)/.test(n) || detectSpecialVehicle(n, { vehicleContext: true }).special)) return true;
    if (/(요금|얼마|견적)/.test(n) && liveContext()) return true;
    return false;
  }
  /* 부분 정보만 말한 경우: "5톤 윙바디인데", "매송에서 출발이여" 등 맥락에 채운다 */
  function isPartialQuoteInfo(t) {
    var n = normalizeDialect(t);
    return (/(\d+톤)/.test(n) || detectSpecialVehicle(n, { vehicleContext: true }).special) && !/(cctv|통역|공지|입점|서류|전화번호)/i.test(n);
  }

  function quoteReply(q) {
    var parts = [];
    if (q.tons) parts.push(q.tons + '톤');
    if (q.vehicle) parts.push(q.vehicle);
    if (q.special) parts.push('특장차' + (q.specialLabel ? '(' + q.specialLabel + ')' : ''));
    if (q.work) parts.push(q.work);
    if (q.from) parts.push('출발 ' + q.from);
    if (q.via.length) parts.push('경유 ' + q.via.join(', '));
    if (q.to) parts.push('도착 ' + q.to);
    var head = '네! ' + (parts.length ? parts.join(' · ') + '으로 이해했어요. ' : '');
    if (q.readyForFee && q.originCurrent) {
      return head + '위치 허용을 누르면 지금 계신 곳을 출발지로 넣어 가는 길과 거리를 먼저 확인하고 요금 보기로 이어갈게요. 위치를 거부해도 괜찮아요. 출발지 주소를 직접 넣으면 그대로 계산할 수 있어요. ' + surchargeReply(q) + ' 거리와 요금은 계산 결과로만 보여드리고 지어내지 않아요.';
    }
    if (q.readyForFee) {
      return head + '요금 보기 화면을 열고 이 조건을 넣을게요. ' + surchargeReply(q) + ' 거리와 요금은 가는 길 계산 결과로 보여드리고, 지어내지 않아요. 경유 하차나 대기 시간이 있으면 알려주세요.';
    }
    var ask = { '출발지': '어디서 출발하나요?', '도착지': '어디까지 가나요?', '톤수': '차는 몇 톤인가요?' }[q.missing[0]] || '조금만 더 알려주세요.';
    return head + ask;
  }

  /* 자가학습 순환: 실수·실패를 후보로 기록 → 사장님 승인 → 사전/규칙 주입 → 같은 사례 재테스트.
     승인 전에는 현재 대화에만 적용하고, 후보에는 좌표·전화번호·상세주소를 남기지 않는다. */
  var suppressLearning = false;
  function sanitizeLearningText(text) {
    return norm(text)
      .replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g, '[전화번호]')
      .replace(/-?\d{1,3}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}/g, '[좌표]')
      .replace(/\d+\s*(?:번지|호|층|동\s*\d+호)/g, '[상세주소]')
      .replace(/\d{3,}/g, '[숫자]')
      .slice(0, 160);
  }
  function readLearningCandidates() {
    try { var list = JSON.parse(global.localStorage.getItem('rk_learn_candidates_v1') || '[]'); return Array.isArray(list) ? list : []; }
    catch (e) { return []; }
  }
  function writeLearningCandidates(list) {
    try { global.localStorage.setItem('rk_learn_candidates_v1', JSON.stringify(list.slice(-100))); } catch (e) {}
  }
  function recordLearningEvent(type, text, detail) {
    if (suppressLearning) return 0;
    detail = detail || {};
    var safe = sanitizeLearningText(text);
    var list = readLearningCandidates();
    var found = null;
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].type === type && list[i].text === safe && list[i].status !== 'approved') { found = list[i]; break; }
    }
    var now = Date.now();
    if (found) {
      found.count = (found.count || 1) + 1;
      found.lastAt = now;
      if (detail.expected) found.expected = detail.expected;
      if (detail.actual) found.actual = detail.actual;
      if (detail.regression) found.regression = detail.regression;
    } else {
      list.push({
        id: 'learn-' + now + '-' + Math.random().toString(36).slice(2, 8),
        type: type || 'unknown', reason: type || 'unknown', text: safe,
        expected: detail.expected || '', actual: detail.actual || '',
        regression: detail.regression || { input: safe, expected: detail.expected || '' },
        status: 'candidate', approved: false, count: 1,
        firstAt: now, lastAt: now, at: now
      });
    }
    writeLearningCandidates(list);
    return list.length;
  }
  function recordLearningCandidate(text, reason, detail) {
    return recordLearningEvent(reason || 'unknown', text, detail || {});
  }
  function getLearningCandidates() { return readLearningCandidates(); }
  function approveLearningCandidate(idOrIndex, expr, meaning) {
    var list = readLearningCandidates();
    var item = null;
    if (typeof idOrIndex === 'number') item = list[idOrIndex] || null;
    else for (var i = 0; i < list.length; i++) if (list[i].id === idOrIndex) { item = list[i]; break; }
    if (!item) return null;
    if (expr && meaning) approveAndInject(expr, meaning);
    item.status = 'approved'; item.approved = true; item.approvedAt = Date.now();
    if (expr) item.injectedExpr = norm(expr);
    if (meaning) item.injectedMeaning = norm(meaning);
    writeLearningCandidates(list);
    return item;
  }
  function runLearningRegression() {
    var list = readLearningCandidates();
    var results = [];
    suppressLearning = true;
    try {
      list.forEach(function (item) {
        if (item.status !== 'approved' || !item.regression || !item.regression.input) return;
        var r = match(item.regression.input);
        var exp = item.regression.expected || {};
        var q = (r && r.quote) || {};
        var pass = !!r;
        if (exp.id && (!r || r.id !== exp.id)) pass = false;
        if (exp.from && q.from !== exp.from) pass = false;
        if (exp.to && q.to !== exp.to) pass = false;
        if (exp.tons && q.tons !== exp.tons) pass = false;
        if (exp.originCurrent && !q.originCurrent) pass = false;
        if (exp.part) { var dp2 = analyzeDamagePuzzle(item.regression.input); if (!dp2.parts.some(function (x) { return x.part === exp.part; })) pass = false; }
        if (exp.visibleUnits && analyzeRescueUnits(item.regression.input).visibleUnits !== exp.visibleUnits) pass = false;
        results.push({ id: item.id, input: item.regression.input, pass: pass, resultId: r ? r.id : null, quote: q });
      });
    } finally { suppressLearning = false; }
    return results;
  }
  function quoteAct(q) { return q && q.readyForFee ? (q.originCurrent ? 'view:route' : 'gate:fee') : ''; }


  /* ══ v848 — 카메라 음성 명령: 말로 다 한다 ══
     "사진 찍어줘" "동영상 전환" "타임마크 실행" 같은 말·톡으로 카메라를 실행한다.
     사투리 어미(찍어줘유·찍어데이·찍어인교·찍어봐라)도 같은 명령으로 본다.
     요금·경유 문장("찍고 가")이나 일반대화("사진 얼마예요")는 건드리지 않는다. */
  function parseCameraCommand(text) {
    var raw = norm(text);
    var c = raw.replace(/\s+/g, '').replace(/[!！?？.。~∼]+$/g, '');
    if (!c) return null;
    if (/찍고가|찍고들러|들렀다|경유/.test(c)) return null;
    var end = '(줘|주라|주세요|주이소|줘유|줘여|데이|인교|봐|봐라|라|자|요|유|여)?';
    /* 112번 — 2단계 연동 포인트: 짧은 응답(브리핑 멘트 제거). 1단계 기본 모드(rk-cam112.js)가 먼저 처리하고, 여기는 보조 경로. */
    if (/(동영상|영상|비디오|녹화)/.test(c) && /(정지|그만|멈춰|멈추|끝|종료|꺼)/.test(c))
      return { camCmd: 'video-stop', reply: '녹화 멈췄어요.' };
    if (/(동영상|영상|비디오)/.test(c) && new RegExp('(전환|모드|으로|로|바꿔|켜)').test(c))
      return { camCmd: 'video-mode', reply: '동영상 모드로 바꿨어요.' };
    if (/(동영상|영상|비디오|녹화)/.test(c) && new RegExp('(찍|녹화|시작|해)').test(c))
      return { camCmd: 'video', reply: '동영상 녹화 시작할게요.' };
    if (/(타임마크|시간표시|날짜표시)/.test(c))
      return { camCmd: 'timemark', reply: '네, 타임마크를 실행해서 날짜·시각·위치를 찍어 분석으로 넘길게요.' };
    if (/문서자동촬영/.test(c) && /(꺼|끄|해제|오프)/.test(c))
      return { camCmd: 'docauto-off', reply: '네, 문서 자동 촬영을 끌게요. 수동으로만 찍어요.' };
    if (/문서자동촬영/.test(c) && /(켜|온|실행)/.test(c))
      return { camCmd: 'docauto-on', reply: '네, 문서 자동 촬영을 켤게요. 문서를 비추면 초점 맞춰 자동으로 찍어요.' };
    if (new RegExp('^(사진|촬영)?(찍어|찍자|찰칵)' + end + '$').test(c)
        || new RegExp('(사진|카메라|현장|문서|등록증|명함).{0,8}(찍어|촬영해|찰칵)' + end + '$').test(c)
        || /^(카메라|사진기|캠|만능카메라)(열어|켜|실행)/.test(c)
        || /^(비춰|비춰봐|비춰줘|비추|비쳐|비춰봐라)(줘|봐|요|라)?$/.test(c))
      return { camCmd: /^(카메라|사진기|캠|만능카메라)(열어|켜|실행)|^(비춰|비추|비쳐)/.test(c) ? 'open' : 'photo',
               reply: /^(카메라|사진기|캠|만능카메라)(열어|켜|실행)|^(비춰|비추|비쳐)/.test(c) ? '바로 열었어요.'
                     : '찍었어요.' };
    return null;
  }

  /* v912 — #1876: «아니, 화성 8 탄(팔탄) 쪽에 대형차 정비 업체 좀 알려줘» 처럼
     교정이 아니라 그냥 «아니, ○○ 알려줘» 로 다시 묻는 검색·요청은 교정(help) 으로 가로채지 않는다.
     → null 을 돌려 주면 talk-mode 의 아래 로컬 규칙(업체 조회·길찾기·전화·CCTV 등)이 이어 받는다. */
  function isRequeryNotCorrection(rest) {
    var r = String(rest || '').replace(/\s+/g, ' ').trim();
    if (!r) return false;
    if (/(알려\s*줘|알려\s*주|알려줘|찾아\s*줘|찾아줘|추천|검색|조회|목록|보여\s*줘|보여줘|전화|번호|주소|위치|어디|있어|있나|해\s*줘|해줘|열어|틀어|켜\s*줘|요청|부탁)/.test(r)) return true;
    if (/(정비\s*업체|정비소|공업사|카\s*센|업체|매장|타이어|렉카|레카|견인|구난|크레인|병원|약국|식당|주유소|세차|폐차)/.test(r)) return true;
    return false;
  }

  /* v915 (155번) — «새로운이미지로꾸며줘» 같은 이미지·꾸미기 요청이 초기화(help) 룰에 가로채이지 않게.
     «새로/새로운» 이 이미지·꾸미기·변경과 함께 나오면 대화 초기화가 아니라 꾸미기 요청으로 본다. */
  function isImageDecorateReq(text) {
    var c = String(text || '').replace(/\s+/g, '').toLowerCase();
    if (!c) return false;
    var img = /(이미지|사진|그림|아이콘|배경|포스터|썸네일|로고|카드|화면|앱|전체)/.test(c);
    if (!img) return false;
    return /(꾸미|꾸며|꾸밈|데코|바꿔|바꾸|변경|교체|새로운|새로|새이미지|리뉴얼|입혀|적용|만들)/.test(c);
  }

  function match(text) {
    var raw = norm(text);
    var t = normalizeDialect(text);
    var c = compact(t);
    if (!raw) return null;
    /* 초기화: 새로/처음부터/취소/다른 거 — 단, 이미지·꾸미기 요청은 가로채지 않는다 (v915 155번) */
    if (/(새로|처음부터|취소|다른 거|다른거)/.test(t) && !/(요금|얼마)/.test(t) && !isImageDecorateReq(raw) && !isImageDecorateReq(t)) {
      resetContext();
      return { id: 'help', name: '도움말', act: '', reply: '네, 앞 내용은 지웠어요. 무엇을 도와드릴까요?' };
    }
    /* 위치 안내: 왜·언제 쓰는지, 거부해도 주소 직접 입력으로 계속할 수 있음을 쉽게 말한다. */
    if (/(위치|현위치).*(왜|언제|저장|꼭|필요|거부해도|안 켜도|끄면)|위치.*개인정보/.test(raw)) {
      return { id: 'location', name: '위치 안내', act: '',
        reply: '위치는 내 주변 CCTV를 찾고, 지금 계신 곳을 출발지로 넣어 가는 길·거리·요금을 볼 때만 확인해요. 위치를 거부해도 괜찮아요. 출발지 주소를 직접 넣으면 요금과 가는 길을 그대로 볼 수 있고, CCTV는 지역 이름으로 찾을 수 있어요.' };
    }
    /* 위치 권한 거부·나중에: 막다른 길로 만들지 않고 주소 직접 입력으로 잇는다. 이탈 사례는 학습 후보로 남긴다. */
    if (/(위치|현위치|권한).*(거부|허용 안|허용안|꺼져|꺼짐|안 켜|나중에|못 켜)|위치.*안 잡/.test(raw)) {
      recordLearningEvent('geo-denied', raw, { expected: { id: 'location' }, regression: { input: raw, expected: { id: 'location' } } });
      return { id: 'location', name: '위치 없이 계속하기', act: '',
        reply: '괜찮아요. 위치를 허용하지 않아도 계속할 수 있어요. 출발지 주소를 직접 말씀하거나 적어 주세요. 예를 들면 “매송에서 당진IC까지 5톤 윙바디 얼마예요?”처럼 말하면 돼요. CCTV는 “수원 CCTV 보여줘”처럼 지역 이름으로 찾을 수 있어요. 나중에 허용하려면 주소창 왼쪽 자물쇠를 눌러 위치를 허용으로 바꾸면 돼요.' };
    }
    /* 위치 오인·오래된 위치·GPS 약함: 틀린 위치를 믿지 않고 손님이 말한 실제 지역을 우선한다. */
    if (/(위치|현위치|GPS|gps).*(틀|다른 지역|엉뚱|오래|안 맞아|튀|약해|안 잡|못 잡)|터널|지하.*위치|위치.*터널|위치.*지하/.test(raw)) {
      var locFix = raw.match(/([가-힣A-Za-z0-9]{2,12})(?:인데|인데요|에 있는데|에 있어요|에 있음).*?([가-힣A-Za-z0-9]{2,12}?)(?:으로|로)\s*(?:나와|나옴|잡혀|잡힘|표시)/);
      if (locFix) {
        var actualPlace = locFix[1].replace(/(이야|이여|야|여|유|요)$/, '');
        var wrongPlace = locFix[2].replace(/(이야|이여|야|여|유|요)$/, '');
        var lq = mergeContext({ text: t, tons: null, vehicle: '', special: false, work: '', from: actualPlace, via: [], to: '', originCurrent: false });
        recordLearningEvent('location-mismatch', raw, {
          expected: { id: 'fee', from: actualPlace }, actual: wrongPlace,
          regression: { input: raw, expected: { id: 'fee', from: actualPlace } }
        });
        return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(lq), corrected: true, quote: lq,
          reply: '아, 알겠어요. ' + wrongPlace + '이 아니라 ' + actualPlace + '이 맞네요. 출발지를 ' + actualPlace + '으로 바로 잡았어요. ' + quoteReply(lq).replace(/^네! /, '') };
      }
      recordLearningEvent('geo-stale-or-weak', raw, { expected: { id: 'location' }, regression: { input: raw, expected: { id: 'location' } } });
      return { id: 'location', name: '위치 다시 확인하기', act: '',
        reply: '그 위치는 믿지 않을게요. 터널·지하·고속도로에서는 위치가 늦거나 다른 곳으로 튈 수 있어요. 가까운 IC 이름이나 출발지 주소를 직접 말씀해 주세요. 그 주소로 가는 길·거리·요금을 다시 볼게요. 위치를 다시 잡으려면 밖으로 나온 뒤 내 주변 CCTV 보기에서 다시 시도해 주세요.' };
    }

    /* 카메라 음성 명령: 사진 찍어줘·동영상 전환·타임마크 실행 (말·톡 공통) */
    var camCmd = parseCameraCommand(raw);
    if (camCmd) {
      resetContext();
      return { id: 'camera', name: '만능 카메라', act: 'gate:cam', camCmd: camCmd.camCmd, reply: camCmd.reply };
    }
    /* 동일차량 분리 → 크레인 투입대수 확정 → 표준요금계산서·구난동의서 적용 */
    if (/(동일차량|차량.*분리|투입\s*대수|크레인.*확정|계산서.*적용|동의서.*적용|표준요금계산서|구난동의서.*(계산|적용|만들)|계산서.*만들|동의서.*만들)/.test(raw)) {
      var docs = buildRescueDocuments(raw);
      return { id: 'docs', name: '현장 서류', act: 'gate:docs', documents: docs, crane: docs.crane, reply: docs.reply };
    }
    /* 구난 대형렉카 대수: 1~6대 범위에서 사진 확인 대수와 현장 규모 추정 범위를 분리한다. */
    if (!/(사진|카메라).*(파손|부품|깨진|깨져|찌그러|조각|긁|꺾|누유|연기|불꽃|터져|기울|범퍼|그릴|헤드램프|미러|도어|캐빈|유리|프레임|축|서스펜션|타이어|휠|컨테이너|가드레일)/.test(raw) &&
        (/(대형\s*렉카|렉카|크레인|구난).*(몇\s*대|대수|필요|일하게|사용)|몇\s*대.*(필요|일해|사용)|사용\s*대수/.test(raw))) {
      var ru = analyzeRescueUnits(raw);
      return { id: 'camera', name: '만능 카메라', act: 'gate:cam', rescueUnits: ru, reply: ru.reply };
    }
    /* 윈치 사용 판독: 원거리라도 와이어 풀림·후크 걸림·대상 차량 방향이 확인되면 확정,
       와이어 흔적이 전혀 안 보일 때만 확인 필요 */
    /* v943 309번 — 사진 문의가 아닌 텍스트 견적 문의(톤수·노선·요금/작업)는 '윈치 사용' 사진 판독(camera)으로 가로채지 않는다 */
    var _rk309TextQuote = !/(사진|촬영|판독|찍어)/.test(raw) && /(\d+(?:\.\d+)?\s*톤|출발|도착|경유|까지|에서)/.test(raw) && /(요금|견적|비용|할증|출발|도착|구난|견인)/.test(raw);
    if (!_rk309TextQuote && /(윈치|와이어|후크)/.test(raw) && /(사진|사용|썼|몇\s*대|확인|보여|멀리|근접|가까이|풀려|풀린|걸렸|걸려)/.test(raw)) {
      var wu = analyzeWinchUse(raw);
      return { id: 'camera', name: '만능 카메라', act: 'gate:cam', winch: wu, reply: wu.reply };
    }
    /* 사진 파손 부품 맞추기: 실마리를 퍼즐처럼 연결해 확실/가능/확인 필요로 나눈다. */
    if ((/(사진|카메라)/.test(raw) && /(파손|부품|깨진|깨져|찌그러|조각|긁|꺾|누유|연기|불꽃|터져|기울|범퍼|그릴|헤드램프|미러|도어|캐빈|유리|프레임|축|서스펜션|타이어|휠|컨테이너|가드레일)/.test(raw)) || /파손.*(부품|어디|뭐|무슨)|어떤 부품|부품.*맞춰|조각.*어디/.test(raw)) {
      var dp = analyzeDamagePuzzle(raw);
      return { id: 'camera', name: '만능 카메라', act: 'gate:cam', damage: dp, reply: dp.reply };
    }
    /* 교정: "아니야, 그게 아니고 ..." -> 즉시 맥락 수정 + 되풀이 확인.
       교정 표현은 학습 후보로 기록만 하고, 사장님 승인 후 approveAndInject로 주입한다.
       승인 전에는 현재 대화 맥락에만 적용한다. */
    if (/(아니야|아니,|그게 아니고|틀렸|잘못 들|그거 말고|그게 아니라)/.test(raw)) {
      recordLearningCandidate(raw, 'correction');
      var unitFix = analyzeRescueUnits(raw);
      if (unitFix.visibleUnits && /(렉카|크레인|구난|대수|사용)/.test(raw)) {
        recordLearningEvent('rescue-unit-correction', raw, {
          expected: { id: 'camera', visibleUnits: unitFix.visibleUnits },
          regression: { input: raw, expected: { id: 'camera', visibleUnits: unitFix.visibleUnits } }
        });
        return { id: 'camera', name: '만능 카메라', act: 'gate:cam', corrected: true, rescueUnits: unitFix,
                 reply: '아, 알겠어요. 바로 잡았어요. ' + unitFix.reply };
      }
      var partFix = analyzeDamagePuzzle(raw);
      if (partFix.parts.length && partFix.parts[0].part !== '확인 필요') {
        recordLearningEvent('damage-part-correction', raw, {
          expected: { id: 'camera', part: partFix.parts[0].part },
          regression: { input: raw, expected: { id: 'camera', part: partFix.parts[0].part } }
        });
      }
      if (partFix.parts.length && partFix.parts[0].part !== '확인 필요') {
        return { id: 'camera', name: '만능 카메라', act: 'gate:cam', corrected: true, damage: partFix,
                 reply: '아, 알겠어요. 바로 잡았어요. ' + partFix.reply };
      }
      var rest = normalizeDialect(raw.replace(/^.*?(?:그게 아니고|그게 아니라|아니야|아니,|틀렸어|잘못 들었어|그거 말고)[,]?\s*/, ''));
      /* 기능 오인 교정: CCTV 말고 표준요금 */
      var fnHit = null;
      for (var fi = 0; fi < REGISTRY.length; fi++) {
        for (var fj = 0; fj < REGISTRY[fi].aliases.length; fj++) {
          if (compact(rest).toLowerCase().indexOf(REGISTRY[fi].aliases[fj].replace(/\s+/g, '').toLowerCase()) >= 0) { fnHit = REGISTRY[fi]; break; }
        }
        if (fnHit) break;
      }
      var cq = parseQuoteRoute(rest);
      /* 톤수 교정: "5톤 아니고 8톤" -> 뒤 숫자가 정답 */
      var tonFix = rest.match(/아니고\s*(\d+(?:\.\d+)?)\s*톤/);
      if (tonFix) cq.tons = Number(tonFix[1]);
      /* 장소 교정: 출발지는 X / 도착지는 Y / 경유지는 Z */
      var fromFix = rest.match(/출발지(?:는|가)?\s*([가-힣A-Za-z0-9]{2,12}(?:IC)?)/);
      var toFix = rest.match(/도착지(?:는|가)?\s*([가-힣A-Za-z0-9]{2,12}(?:IC)?)/);
      var viaFix = rest.match(/경유지(?:는|가)?\s*([가-힣A-Za-z0-9]{2,12}(?:IC)?)/);
      if (fromFix) cq.from = fromFix[1].replace(/(이야|이여|야|여|유|요)$/, '');
      if (toFix) cq.to = toFix[1].replace(/(이야|이여|야|여|유|요)$/, '');
      if (viaFix) cq.via = [viaFix[1].replace(/(이야|이여|야|여|유|요)$/, '')];
      if (/(윙바디|특장차?|탑차)\s*아니/.test(rest)) { var c0 = liveContext(); if (c0) { c0.special = false; c0.specialType = ''; c0.specialLabel = ''; } cq.special = false; cq.specialType = ''; cq.specialLabel = ''; }
      var hasQuoteFix = !!(cq.tons || cq.from || cq.to || cq.via.length || cq.special || cq.work);
      if (hasQuoteFix) recordLearningEvent('correction', raw, {
        expected: { id: 'fee', from: cq.from || '', to: cq.to || '', tons: cq.tons || null },
        regression: { input: raw, expected: { id: 'fee', from: cq.from || '', to: cq.to || '', tons: cq.tons || null } }
      });
      if (hasQuoteFix || (fnHit && fnHit.id === 'fee')) {
        var merged = mergeContext(cq);
        return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(merged), corrected: true,
                 reply: '아, 알겠어요. 바로 잡았어요. ' + quoteReply(merged).replace(/^네! /, ''), quote: merged };
      }
      if (fnHit) {
        if (fnHit.id !== 'fee' && fnHit.id !== 'route') resetContext();
        return { id: fnHit.id, name: fnHit.name, act: fnHit.act, corrected: true,
                 reply: '아, 알겠어요. 바로 잡았어요. ' + fnHit.name + '으로 이해했어요. ' + fnHit.desc };
      }
      if (isRequeryNotCorrection(rest)) { try { recordLearningCandidate(rest, 'requery'); } catch (eRq) {} return null; }
      return { id: 'help', name: '도움말', act: '', corrected: true,
               reply: '아, 알겠어요. 제가 잘못 들었네요. 어떻게 고치면 될까요? 한 가지만 알려주세요.' };
    }
    var ctx = liveContext();
    /* 확인 질문에 대한 짧은 답: "매송이여", "당진IC요", "오톤이여" */
    if (ctx && ctx.pending) {
      var q0 = parseQuoteRoute(t);
      var bare = t.replace(/(이여|이유|여|유|요|데이|인교|입니다|이에요|예요)[?!.]?$/, '').trim();
      if (ctx.pending === '톤수' && q0.tons) { var mq = mergeContext(q0); return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(mq), reply: quoteReply(mq), quote: mq }; }
      if (ctx.pending === '출발지' && /^(여기|현재 위치|현위치|내 위치)$/.test(bare)) {
        var fillCur = { text: t, tons: null, vehicle: '', special: false, work: '', from: '현재 위치', via: [], to: '', originCurrent: true };
        var mqCur = mergeContext(fillCur);
        return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(mqCur), reply: quoteReply(mqCur), quote: mqCur };
      }
      if ((ctx.pending === '출발지' || ctx.pending === '도착지') && /^[가-힣A-Za-z0-9]{2,12}(IC)?$/.test(bare) && !/^(여기|저기|거기)$/.test(bare)) {
        var fill = { text: t, tons: null, vehicle: '', special: false, work: '', from: '', via: [], to: '' };
        if (ctx.pending === '출발지') fill.from = bare; else fill.to = bare;
        var mq2 = mergeContext(fill);
        return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(mq2), reply: quoteReply(mq2), quote: mq2 };
      }
    }
    if (isQuoteAsk(t) || isPartialQuoteInfo(t)) {
      var q = mergeContext(parseQuoteRoute(t));
      return { id: 'fee', name: '출발지 넣고 요금 보기', act: quoteAct(q), reply: quoteReply(q), quote: q };
    }
    for (var i = 0; i < REGISTRY.length; i++) {
      var f = REGISTRY[i];
      for (var j = 0; j < f.aliases.length; j++) {
        /* '얼마'만으로는 요금 기능으로 단정하지 않는다. 옷·꽃값 같은 일반대화 오인 방지. */
        if (f.id === 'fee' && (f.aliases[j] === '얼마' || f.aliases[j] === '얼매') &&
            !(/(견인|구난|톤|에서|까지|들러서|경유|요금|견적)/.test(t) || detectSpecialVehicle(t, { vehicleContext: true }).special)) continue;
        /* v943b (345 P0#1 뒤쪽 CCTV 가로채기 3곳) — cctv 언급만으로 열지 않는다: 영상 요청 동사 동반 + 질문·상태·과거·교통 배제 */
        if (f.id === 'cctv') {
          if (!/(cctv|씨씨티브이|씨씨티비|시씨티비|도로\s*카메라)/i.test(raw)) continue;
          if (!/(보여|틀어|켜|열어|띄|분할|깔|펼)/.test(raw)) continue;
          if (/(상태|막혀|정체|어때|알려|어제|교통|상황|어디|몇|있어|되나|가능|확인)/.test(raw)) continue;
        }
        if (c.toLowerCase().indexOf(f.aliases[j].replace(/\s+/g, '').toLowerCase()) >= 0) {
          if (f.id !== 'fee' && f.id !== 'route') resetContext(); /* 주제 전환 시 요금 맥락 초기화 */
          return { id: f.id, name: f.name, act: f.act, reply: f.act ? ('네! ' + f.name + ' 화면을 열게요. ' + f.desc) : ('네! ' + f.desc) };
        }
      }
    }
    return null;
  }

  function tryHandle(text) {
    var r = match(text);
    if (!r) { recordLearningCandidate(text, hasDialectEnding(text) ? 'dialect-unmatched' : 'unmatched'); return null; }
    return r;
  }

  var api = { registry: REGISTRY, match: match, isImageDecorateReq: isImageDecorateReq, parseCameraCommand: parseCameraCommand, tryHandle: tryHandle, parseQuoteRoute: parseQuoteRoute, normalizeDialect: normalizeDialect, resetContext: resetContext, getContext: function () { return liveContext(); }, recordLearningCandidate: recordLearningCandidate, recordLearningEvent: recordLearningEvent, getLearningCandidates: getLearningCandidates, approveLearningCandidate: approveLearningCandidate, runLearningRegression: runLearningRegression, analyzeDamagePuzzle: analyzeDamagePuzzle, analyzeWinchUse: analyzeWinchUse, analyzeRescueUnits: analyzeRescueUnits, analyzePhotoOverlap: analyzePhotoOverlap, identifyVehicles: identifyVehicles, compareVehicleObservation: compareVehicleObservation, vehicleIdentityFields: VEHICLE_IDENTITY_FIELDS, confirmCraneUnits: confirmCraneUnits, buildRescueDocuments: buildRescueDocuments, rescueUnitRange: RESCUE_UNIT_RANGE, damageParts: DAMAGE_PARTS, detectSpecialVehicle: detectSpecialVehicle, specialVehicleTypes: SPECIAL_VEHICLE_TYPES, autoSurchargeForQuote: autoSurchargeForQuote, standardBasis: STANDARD_BASIS, approveAndInject: approveAndInject, approvedInjections: APPROVED_INJECTIONS, getApprovedLearning: function () { return approvedMap; } };
  global.RkCommandRouter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
