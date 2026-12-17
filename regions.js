/* 시·도 17곳
   찻집이 있는 시·도만 지도에서 누를 수 있습니다. 새 시·도를 채울 때는 아래에 areas, today, starts, checked를 적고
   data-지역.js 파일을 만들어 index.html에 넣으세요. 모양은 korea.js(SHAPE)에 있습니다.

   id     : 주소에 쓰는 이름. 예) #seoul
   code   : 통계청 시·도 번호 (korea.js의 SHAPE 키)
   at     : 전국 지도에 이름을 쓸 자리 [위도, 경도]
   K      : 지도의 가로 비율 (그 지역 위도의 cos 값)
   areas  : 목록의 '지역' 고르기. { 키: [한국어, 영어] }. 찻집의 region에 이 키를 씁니다.
   today  : 오늘의 추천 '어느 쪽으로 가나요?'의 답. [한국어, 영어, 지역 키...]
   starts : 오늘의 추천 '어디서 출발하나요?'의 답. [한국어, 영어, 위도, 경도]
   checked: 찻집 정보를 확인한 날 */
const PROVS = [
  { id:"seoul", code:"11", ko:"서울", en:"Seoul", at:[37.56, 126.98], K:.793, checked:"2026년 12월 17일",
    areas:{ insadong:["인사동·익선동", "Insadong · Ikseon-dong"], bukchon:["북촌·삼청·성북", "Bukchon · Samcheong · Seongbuk"], dongdaemun:["동대문·제기동", "Dongdaemun · Jegi-dong"],
      mapo:["마포·연남·망원", "Mapo · Yeonnam · Mangwon"], seongsu:["성수·서울숲", "Seongsu · Seoul Forest"], yongsan:["용산", "Yongsan"],
      gangnam:["강남·송파", "Gangnam · Songpa"], southwest:["영등포·관악", "Yeongdeungpo · Gwanak"] },
    today:[["도심 (종로·인사동·북촌)", "Downtown (Jongno, Insadong, Bukchon)", "insadong", "bukchon", "dongdaemun"], ["서쪽 (마포·영등포·관악)", "West (Mapo, Yeongdeungpo, Gwanak)", "mapo", "southwest"],
      ["동쪽 (성수·강남·송파)", "East (Seongsu, Gangnam, Songpa)", "seongsu", "gangnam"], ["용산", "Yongsan", "yongsan"]],
    starts:[["서울역·시청", "Seoul Station, City Hall", 37.5547, 126.9707], ["종로·광화문", "Jongno, Gwanghwamun", 37.5716, 126.9769], ["홍대·신촌", "Hongdae, Sinchon", 37.5568, 126.9237],
      ["여의도·영등포", "Yeouido, Yeongdeungpo", 37.5219, 126.9245], ["성수·건대", "Seongsu, Konkuk Univ.", 37.5446, 127.0559], ["강남역", "Gangnam Station", 37.4979, 127.0276], ["잠실", "Jamsil", 37.5133, 127.1001]] },
  { id:"busan", code:"21", ko:"부산", en:"Busan", at:[35.17, 129.05] },
  { id:"daegu", code:"22", ko:"대구", en:"Daegu", at:[35.86, 128.58] },
  { id:"incheon", code:"23", ko:"인천", en:"Incheon", at:[37.46, 126.66] },
  { id:"gwangju", code:"24", ko:"광주", en:"Gwangju", at:[35.15, 126.85] },
  { id:"daejeon", code:"25", ko:"대전", en:"Daejeon", at:[36.35, 127.39] },
  { id:"ulsan", code:"26", ko:"울산", en:"Ulsan", at:[35.55, 129.25] },
  { id:"sejong", code:"29", ko:"세종", en:"Sejong", at:[36.56, 127.26] },
  { id:"gyeonggi", code:"31", ko:"경기", en:"Gyeonggi", at:[37.25, 127.3] },
  { id:"gangwon", code:"32", ko:"강원", en:"Gangwon", at:[37.75, 128.25] },
  { id:"chungbuk", code:"33", ko:"충북", en:"Chungbuk", at:[36.8, 127.75] },
  { id:"chungnam", code:"34", ko:"충남", en:"Chungnam", at:[36.5, 126.85] },
  { id:"jeonbuk", code:"35", ko:"전북", en:"Jeonbuk", at:[35.75, 127.1] },
  { id:"jeonnam", code:"36", ko:"전남", en:"Jeonnam", at:[34.85, 126.95] },
  { id:"gyeongbuk", code:"37", ko:"경북", en:"Gyeongbuk", at:[36.35, 128.75] },
  { id:"gyeongnam", code:"38", ko:"경남", en:"Gyeongnam", at:[35.3, 128.25] },
  { id:"jeju", code:"39", ko:"제주", en:"Jeju", at:[33.72, 126.55], K:.835, checked:"2026년 12월 16일",
    areas:{ city:["제주시내", "Jeju City"], west:["애월·한림·한경", "Aewol · Hallim · Hangyeong"], jocheon:["조천", "Jocheon"], seogwipo:["서귀포·중문", "Seogwipo · Jungmun"],
      namwon:["남원", "Namwon"], east:["표선·성산", "Pyoseon · Seongsan"], andeok:["안덕", "Andeok"] },
    today:[["제주시내", "Jeju City", "city"], ["서쪽 (애월·한림·안덕)", "West (Aewol, Hallim, Andeok)", "west", "andeok"], ["동쪽 (조천·성산)", "East (Jocheon, Seongsan)", "jocheon", "east"], ["남쪽 (서귀포·남원)", "South (Seogwipo, Namwon)", "seogwipo", "namwon"]],
    starts:[["제주시내·공항", "Jeju City & airport", 33.5, 126.515], ["애월·한림", "Aewol, Hallim", 33.43, 126.3], ["대정·안덕", "Daejeong, Andeok", 33.24, 126.3], ["서귀포·중문", "Seogwipo, Jungmun", 33.253, 126.5],
      ["남원", "Namwon", 33.285, 126.71], ["성산·표선", "Seongsan, Pyoseon", 33.39, 126.865], ["조천·구좌", "Jocheon, Gujwa", 33.525, 126.745]] }
];
