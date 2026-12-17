import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
URL="https://rekka24h.kr/rekka-24h/?v=791&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=br.new_context(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,permissions=["geolocation","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},locale="ko-KR",user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(8000)
    out=pg.evaluate("""()=>{
      const qs=['레키야, 지금 화면 점검해 봐','화면 점검','뭐가 이상한지 점검해 봐','화면 전체 점검 좀 해줘','레이아웃 점검해줘',
        '단가 변경해 줘','ERP 등록해 줘','매출 보여줘','앱 수정해 줘','화면 고쳐 줘',
        '여기 글자가 잘렸어','안 눌려','버튼이 안 눌려요','화면이 깨져','글자가 겹쳐요',
        '가족 나들이 레키 보여줘','우리 식구 산책 나왔어','가족 나들이 가자',
        '견인 요금 얼마야?','고속도로 CCTV 보여줘','만능 카메라 실행해 줘','3.5톤 적재 3톤 견인비 얼마야','수원역까지 얼마나 걸려?','표준요금계산서 발행해 줘','구난동의서 작성해 줘','방전됐어, 지금 출동 접수해 줘','엔진 점검 좀 해줘','타이어 펑크 났어'];
      return qs.map(q=>[q, window.rkRbac.classify(q)]);
    }""")
    for q,k in out: print(k or '-', '|', q)
    br.close()
