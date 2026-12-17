/* 전남광주 찻집 정보 (2026년 7월 1일 전남과 광주가 합쳐 전남광주통합특별시가 되었습니다).
   항목 설명은 data.js 맨 위에 있습니다. 좌표와 영업시간, 전화, 메뉴는 다이닝코드 안내를 2026년 12월 17일에 확인한 것입니다.
   영어 글은 en.js의 HOUSES에 있습니다. */
HOUSES.push(...[
  /* 광주 */
  { id:"tiat", prov:"jeonnam", name:"티앗", region:"gwangju", lat:35.1500285, lng:126.9243432, addr:"전남광주 동구 동명로14번길 12", tel:"062-225-2684",
    hours:["12:00","22:00"], closed:[], hoursNote:"마지막 주문은 21:40이에요.", tea:["black"], mood:["neat"], scene:"table",
    desc:"동명동 카페 골목의 홍차, 밀크티 찻집. 좌식 자리도 있어요.",
    menu:["티앗밀크티 6,000원","자스민 홍차 6,500원","루이보스 오렌지 6,500원"],
    quiet:"quiet", quietNote:"예쁘고 조용하다는 후기가 많아요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("XCROduF5eXos")] },

  { id:"tisoha", prov:"jeonnam", name:"티소하", region:"gwangju", lat:35.149583, lng:126.9257127, addr:"전남광주 동구 동계천로 151-17", tel:"0507-1351-8186",
    hours:["12:00","21:00"], closed:[1], tea:["green","dark"], mood:["neat"], scene:"table",
    desc:"동명동의 말차 디저트 찻집. 우롱차나 홍차로 만든 티칵테일도 있어요.",
    menu:["보늬밤 파르페 18,500원","메론 우롱 플라워 (티칵테일) 8,500원","딸기 말차 파르페 (가격 확인 필요)"],
    quiet:"mid", quietNote:"고급스럽고 깔끔하다는 후기가 많고, 조용하다는 후기도 있어요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("24z5v6HCaiCI")] },

  { id:"hawonjae", prov:"jeonnam", name:"하원재", region:"gwangju", lat:35.1386427, lng:126.91274, addr:"전남광주 남구 제중로47번길 11", tel:"062-672-8769",
    hours:["11:30","21:00"], closed:[1], tea:["black"], mood:["exotic"], scene:"table",
    desc:"유럽풍 실내의 홍차 전문 찻집. 다즐링, 우바, 기문 같은 산지 홍차를 골라 마셔요.",
    menu:["다즐링 써머골드 10,000원","우바 OP 8,000원","기문 10,000원"],
    quiet:"mid", quietNote:"이국적이고 고급스럽다는 후기가 많고, 조용하다는 후기도 있어요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("T3En4oYf0gLv")] },

  { id:"teaedit", prov:"jeonnam", name:"티 에디트", region:"gwangju", lat:35.1333372, lng:126.9289332, addr:"전남광주 동구 의재로 9", tel:"062-223-1222",
    hours:["13:00","21:00"], closed:[1,2,3,4], except:{0:["13:00","19:00"]}, hoursNote:"금요일과 토요일, 일요일에만 열어요. 마지막 주문은 닫기 50분 전이에요.", tea:["herb","dark","green"], mood:["garden","view"], scene:"garden",
    desc:"무등산 가는 의재로의 찻집. 무등산의 길과 계절에서 이름을 딴 블렌딩 티를 내요.",
    menu:["바람재 산목련 15,000원","억새가득 장불재 14,000원","부루청차 (함평) 14,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"yes", parkNote:"무료 주차장이 있다는 후기가 있어요.",
    src:[dc("LlrDoZfGeXhi")] },

  { id:"dabansa", prov:"jeonnam", name:"다반사차문화원", region:"gwangju", lat:35.1480139, lng:126.922088, addr:"전남광주 동구 제봉로 108", tel:"062-227-7645",
    hours:["10:00","20:00"], closed:[0], hoursNote:"마지막 주문은 19:30이에요.", tea:["dark","black"], mood:["neat"], scene:"table",
    desc:"자사호에 보이차와 우롱차를 우려 마시는 찻집. 다구도 여러 가지 판다는 후기가 있어요.",
    menu:["보이차 1자사호 (1~2인) 10,000원","우롱차 1자사호 (1~2인) 10,000원","홍차 1티팟 6,500원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("Ac1X2h5q6wqa")] },

  { id:"onjadam", prov:"jeonnam", name:"온자담 티하우스", region:"gwangju", lat:35.1415627, lng:126.9150622, addr:"전남광주 남구 서서평길 15", tel:"0507-1486-1337",
    hours:["11:00","16:00"], closed:[1], except:{0:["11:00","18:00"]}, hoursNote:"평일과 토요일에는 16:00에 닫아요.", tea:["hanbang"], mood:["garden"], scene:"garden",
    desc:"넓은 마당이 있는 찻집. 한약사가 직접 달인 쌍화차가 대표 메뉴예요.",
    menu:["쌍화차 8,000원","석류쌍화차 8,000원","수제양갱 6개입 21,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("3g8qVG8BFBJd")] },

  /* 보성 */
  { id:"choroksae", prov:"jeonnam", name:"초록잎이 펼치는 세상", region:"boseong", lat:34.7066318, lng:127.0904785, addr:"전남광주 보성군 회천면 녹차로 613", tel:"0507-1375-7988",
    hours:["11:00","18:00"], closed:[3], tea:["green","black"], mood:["view"], scene:"field",
    desc:"보성 녹차로의 티하우스. 보성에서 난 녹차와 홍차를 다기에 우려 내요.",
    menu:["유기농 녹차 또는 홍차 8,000원","말차 7,000원","차우림세트 (1인) 12,000원"],
    quiet:"mid", quietNote:"풍경이 좋다는 후기가 많고, 조용하다는 후기도 있어요.", park:"yes", parkNote:"무료 주차가 된다고 나와 있어요.",
    src:[dc("bP1jSk09zAh1")] },

  { id:"greendahyang", prov:"jeonnam", name:"그린다향", region:"boseong", lat:34.7134044, lng:127.0876584, addr:"전남광주 보성군 보성읍 녹차로 750, 봇재", tel:"061-850-8491",
    hours:["10:00","20:00"], closed:[], tea:["green"], mood:["view"], scene:"field",
    desc:"보성 봇재 건물 안의 넓은 찻집. 보성 우전을 다기에 우려 마셔요.",
    menu:["우전 1인 8,000원","우전 2인 12,000원","오미자레몬 5,000원"],
    quiet:"mid", quietNote:"풍경이 좋다는 후기가 많고, 손님이 많다는 후기도 있어요.", park:"yes", parkNote:"넓은 무료 주차장이 있어요.",
    src:[dc("CvwFG3pBUKtw")] },

  { id:"borisu", prov:"jeonnam", name:"보리수 찻집", region:"boseong", lat:34.808855, lng:127.2500017, addr:"전남광주 보성군 조성면 조성로 141", tel:"0507-1329-7820",
    hours:["10:00","20:00"], closed:[], tea:["hanbang"], mood:["neat"], scene:"table",
    desc:"조성면의 전통 찻집. 수제 쌍화차와 대추차에 떡구이를 곁들여 내요.",
    menu:["수제 쌍화차 10,000원","수제 대추차 10,000원","유자 에이드 6,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("1orOp22JNdvT")] },

  /* 강진·해남·진도 */
  { id:"leehanyoung", prov:"jeonnam", name:"이한영차문화원", region:"southwest", lat:34.742425, lng:126.710036, addr:"전남광주 강진군 성전면 백운로 107", tel:"0507-1345-4995",
    hours:["10:30","18:30"], closed:[1], tea:["green","dark"], mood:["garden"], scene:"garden",
    desc:"우리나라 첫 차 상표로 소개되는 '백운옥판차'를 잇는 강진 찻집. 찻잎을 떡처럼 찧어 만든 떡차도 내요.",
    menu:["월산떡차 7,000원","백운옥판차 모차 11,000원","오맷 (오미자 말차) 7,000원"],
    quiet:"mid", quietNote:"예쁘고 차분하다는 후기가 있어요.", park:"yes", parkNote:"무료 주차가 된다고 나와 있어요.",
    src:[dc("aT39YazimLgZ")] },

  { id:"samunro", prov:"jeonnam", name:"사문로98", region:"southwest", lat:34.7275821, lng:126.7222995, addr:"전남광주 강진군 성전면 사문로 98", tel:"0507-1409-2602",
    hours:["11:00","18:00"], closed:[], tea:["hanbang"], mood:["hanok","view"], scene:"hanok",
    desc:"월출산 자락의 한옥 카페. 쌍화차와 빙수를 산 풍경과 함께 즐겨요.",
    menu:["쌍화차 8,000원","인절미빙수 15,000원","시그니처 크림라떼 5,500원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"yes", parkNote:"무료 주차가 된다고 나와 있어요.",
    src:[dc("lDUz0dYljlwl")] },

  { id:"daeheungsa", prov:"jeonnam", name:"대흥사 동다실", region:"southwest", lat:34.4762877, lng:126.6163565, addr:"전남광주 해남군 삼산면 대흥사길 400", tel:"061-533-6890",
    hours:["08:30","17:30"], closed:[], tea:[], mood:["hanok"], scene:"hanok",
    desc:"해남 대흥사 안의 다실. 기념품도 함께 판다는 후기가 있어요.",
    menu:["차 메뉴와 가격은 확인 필요"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("OkiG0rOZ7sZh")] },

  { id:"jukyeop", prov:"jeonnam", name:"죽엽다원", region:"southwest", lat:34.4673167, lng:126.2551223, addr:"전남광주 진도군 진도읍 죽엽길 9", tel:"0507-1427-3900",
    hours:["10:00","17:00"], closed:[3], tea:["hanbang"], mood:["hanok","garden"], scene:"hanok",
    desc:"110년 된 한옥을 고친 진도의 전통찻집. 직접 달인 쌍화탕과 진도 구기자차를 내요.",
    menu:["수제 쌍화탕 10,000원","수제 대추차 8,000원","구기자차 (구증구포) 6,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"near", parkNote:"약사사 해우소 옆 공터에 주차하라는 후기가 있어요.",
    src:[dc("ngIGnkeq2My8")] },

  /* 담양·장성 */
  { id:"ilhwa", prov:"jeonnam", name:"일화오엽", region:"damyang", lat:35.3227678, lng:126.9810513, addr:"전남광주 담양군 담양읍 담주4길 24-65", tel:"0507-1457-6365",
    hours:["11:00","20:00"], closed:[3], hoursNote:"마지막 주문은 18:30이에요.", tea:["green","black"], mood:["neat"], scene:"table",
    desc:"담양 야생차를 바탕으로 블렌딩한 차를 내는 찻집. 밀크티는 날마다 정해진 양만 만들어요.",
    menu:["로얄 밀크티 6,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("1ZoA2j8xqRzj")] },

  { id:"chuwoldang", prov:"jeonnam", name:"추월당", region:"damyang", lat:35.330312, lng:126.9865357, addr:"전남광주 담양군 담양읍 죽향문화로 378, 죽녹원 안", tel:"061-382-9669",
    hours:["09:30","18:00"], closed:[], hoursNote:"마지막 주문은 17:30이에요.", tea:["herb"], mood:["hanok","garden"], scene:"hanok",
    desc:"죽녹원 안의 한옥 찻집. 대나무 잎으로 만든 댓잎차를 마셔요.",
    menu:["댓잎차 6,500원","죽신황금차 6,500원","댓잎식혜 6,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    solo:"혼자 들른 후기가 있어요.", src:[dc("o0BUQu8kYEJU")] },

  { id:"gurumi", prov:"jeonnam", name:"구르미머무는", region:"damyang", lat:35.2537175, lng:126.8634334, addr:"전남광주 장성군 진원면 불태3로 168", tel:"0507-1362-5100",
    hours:["10:00","20:30"], closed:[], tea:[], mood:["hanok","garden"], scene:"hanok",
    desc:"한옥 세 채로 이루어진 장성의 찻집. 정원이 넓고 차에 가래떡을 곁들여 준다는 후기가 있어요.",
    menu:["아메리카노 6,000원","차 메뉴와 가격은 확인 필요"],
    quiet:"mid", quietNote:"여유롭다는 후기와 북적인다는 후기가 함께 있어요.", park:"yes", parkNote:"무료 주차가 된다고 나와 있어요.",
    src:[dc("K3ke5jcaDucw")] },

  /* 구례 */
  { id:"sosik", prov:"jeonnam", name:"소식다료 차실", region:"gurye", lat:35.2088597, lng:127.4604559, addr:"전남광주 구례군 구례읍 북교뒷길 16-2", tel:"0507-1403-1276",
    hours:["11:00","18:00"], closed:[2,3], hoursNote:"평일에는 예약제, 주말에는 예약 없이 들를 수 있어요.", tea:["green"], mood:["neat"], scene:"table",
    desc:"구례읍의 호지차 찻집. 한국 유기농 녹차를 차실에서 직접 볶아 호지차를 만들어요.",
    menu:["호지차 (하우스 로스팅) 7,000원","크림호지라테 12,000원","평일 차회 (예약) 11,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    cls:"평일에는 호지차 코스와 차회를 예약할 수 있어요.", src:[dc("DWa0EqLKnw59")] },

  { id:"cheoneun", prov:"jeonnam", name:"천은사에서", region:"gurye", lat:35.2708346, lng:127.4754388, addr:"전남광주 구례군 광의면 노고단로 135", tel:"0502-1908-0050",
    hours:["10:00","17:30"], closed:[1], except:{0:["09:00","17:30"],6:["09:00","17:30"]}, hoursNote:"마지막 주문은 17:00이에요.", tea:["hanbang"], mood:["view"], scene:"garden",
    desc:"지리산 천은사 가는 길의 카페. 수제 침향 쌍화차와 대추차를 내요.",
    menu:["수제 침향 쌍화차 10,000원","수제 대추차 10,000원","레몬차 5,500원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"yes", parkNote:"무료 주차가 된다고 나와 있어요.",
    src:[dc("pzchegCX2uME")] },

  /* 순천 */
  { id:"bokok", prov:"jeonnam", name:"복옥", region:"suncheon", lat:34.9548998, lng:127.4847719, addr:"전남광주 순천시 연자로 6", tel:"0507-1306-4201",
    hours:["13:00","19:00"], closed:[1,2,3], hoursNote:"목요일부터 일요일까지만 열어요.", tea:["green","herb"], mood:["neat"], scene:"alley",
    desc:"순천의 작은 티하우스. 순천 녹차나 연잎차를 다관에 우려 다과와 함께 내요.",
    menu:["다관세트 (차와 다과) 7,000원","호지차 크림라떼 6,000원","떠먹는 딸기양갱 3,800원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    solo:"혼자 들르기 좋은 곳으로 소개돼 있어요.", src:[dc("5eoHvqDlq8vu")] },

  { id:"daoljae", prov:"jeonnam", name:"다올재", region:"suncheon", lat:34.9552321, lng:127.4804826, addr:"전남광주 순천시 금곡길 60", tel:"061-752-3532",
    hours:["11:00","18:00"], closed:[1], tea:["hanbang","green"], mood:["garden"], scene:"garden",
    desc:"정원이 있는 순천의 찻집. 쌍화탕과 함께 전통차, 말차 체험을 할 수 있어요.",
    menu:["쌍화탕 8,000원","매실쌍화차 6,000원","전통차 체험 (1인, 2인부터) 10,000원"],
    quiet:"quiet", quietNote:"조용하고 차분한 곳으로 소개돼 있어요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    cls:"전통차, 말차, 티 디톡스 체험을 2인부터 할 수 있어요.", src:[dc("nkZd1RJ0zYvv")] },

  /* 여수 */
  { id:"dongbaksae", prov:"jeonnam", name:"동박새꿈정원", region:"yeosu", lat:34.7445004, lng:127.7675583, addr:"전남광주 여수시 오동도로 238-32, 오동도 안", tel:"061-681-2107",
    hours:["08:30","19:00"], closed:[], tea:["herb"], mood:["garden","view"], scene:"sea", sea:true,
    desc:"오동도 숲속의 쉼터 찻집. 동백꽃차와 매실차를 마셔요.",
    menu:["동백꽃차 3,500원","매실차 3,500원","아이스티 4,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    solo:"혼자 쉬어 간 후기가 있어요.", src:[dc("jVFBOFgc1d8n")] },

  { id:"dahyang", prov:"jeonnam", name:"동방미인 다향취월", region:"yeosu", lat:34.7278318, lng:127.6413969, addr:"전남광주 여수시 소호로 249", tel:"0507-1454-0200",
    hours:["11:00","22:00"], closed:[], hoursNote:"마지막 주문은 21:30이에요.", tea:["hanbang","dark"], mood:["neat"], scene:"table",
    desc:"여수 소호동의 찻집. 한방차를 고르면 차 세 가지를 맛보는 '티오마카세'를 곁들여 내요.",
    menu:["쌍화탕 또는 대추탕과 티오마카세 10,000원","동방미인과 티오마카세 15,000원","녹용쌍화탕과 티오마카세 15,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("kCxXaurcY2TU")] },

  { id:"yujeong", prov:"jeonnam", name:"유정보이차", region:"yeosu", lat:34.7199913, lng:127.6217562, addr:"전남광주 여수시 화양면 화양로 1575-1", tel:"010-9567-6959",
    hours:["10:00","20:00"], closed:[], tea:["dark"], mood:["garden"], scene:"garden",
    desc:"화양면의 보이차 찻집. 정원이 있고 아늑하다고 소개돼 있어요.",
    menu:["보이차 (메뉴와 가격은 확인 필요)"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("pXbmcP8ki55B")] },

  /* 나주·무안 */
  { id:"daol", prov:"jeonnam", name:"다올", region:"najumuan", lat:35.0335573, lng:126.7142366, addr:"전남광주 나주시 금남길 55-1", tel:"061-333-2296",
    hours:["11:00","20:00"], closed:[1], hoursNote:"마지막 주문은 19:00이에요.", tea:["hanbang"], mood:["hanok","garden"], scene:"hanok",
    desc:"나주의 고즈넉한 한옥 찻집. 나주배를 넣어 달인 대추차와 쌍대차를 내요.",
    menu:["나주 쌍대차 9,000원","백년 대추차 8,000원","수제청 에이드 6,000원"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("n9ycikeLpuLq")] },

  { id:"achim", prov:"jeonnam", name:"아침흙향", region:"najumuan", lat:34.9723402, lng:126.4748397, addr:"전남광주 무안군 무안읍 물맞이길 131", tel:"061-453-7559",
    hours:["11:30","21:30"], closed:[0,1], tea:[], mood:["garden"], scene:"garden",
    desc:"무안읍의 숨은 수제차 찻집. 정원과 좌식 자리가 있어요.",
    menu:["수제차 (메뉴와 가격은 확인 필요)"],
    quiet:"none", quietNote:"후기가 많지 않아 한적한 정도를 알기 어려워요.", park:"none", parkNote:"주차 정보를 찾지 못했어요.",
    src:[dc("uRDyaO7Vdae0")] }
]);
