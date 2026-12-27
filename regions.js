/* 시·도 16곳 (2026년 7월부터 전남과 광주가 전남광주통합특별시 하나)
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
    areas:{ insadong:["인사동·익선동", "Insadong · Ikseon-dong"], bukchon:["북촌·삼청·서촌·성북", "Bukchon · Samcheong · Seochon · Seongbuk"], dongdaemun:["동대문·을지로·제기동", "Dongdaemun · Euljiro · Jegi-dong"],
      mapo:["마포·홍대·연남·서대문", "Mapo · Hongdae · Yeonnam · Seodaemun"], seongsu:["성수·서울숲", "Seongsu · Seoul Forest"], yongsan:["용산", "Yongsan"],
      gangnam:["강남·서초·송파", "Gangnam · Seocho · Songpa"], southwest:["영등포·관악·동작", "Yeongdeungpo · Gwanak · Dongjak"], north:["은평·강북·노원·중랑", "Eunpyeong · Gangbuk · Nowon · Jungnang"] },
    today:[["도심 (종로·인사동·북촌·서촌·을지로)", "Downtown (Jongno, Insadong, Bukchon, Seochon, Euljiro)", "insadong", "bukchon", "dongdaemun"], ["서쪽 (마포·서대문·영등포·관악·동작)", "West (Mapo, Seodaemun, Yeongdeungpo, Gwanak, Dongjak)", "mapo", "southwest"],
      ["동쪽 (성수·강남·서초·송파)", "East (Seongsu, Gangnam, Seocho, Songpa)", "seongsu", "gangnam"], ["용산", "Yongsan", "yongsan"], ["북쪽 (은평·강북·노원·중랑)", "North (Eunpyeong, Gangbuk, Nowon, Jungnang)", "north"]],
    starts:[["서울역·시청", "Seoul Station, City Hall", 37.5547, 126.9707], ["종로·광화문", "Jongno, Gwanghwamun", 37.5716, 126.9769], ["홍대·신촌", "Hongdae, Sinchon", 37.5568, 126.9237],
      ["여의도·영등포", "Yeouido, Yeongdeungpo", 37.5219, 126.9245], ["성수·건대", "Seongsu, Konkuk Univ.", 37.5446, 127.0559], ["강남역", "Gangnam Station", 37.4979, 127.0276], ["잠실", "Jamsil", 37.5133, 127.1001]] },
  { id:"busan", code:"21", ko:"부산", en:"Busan", at:[35.17, 129.05], K:.818, checked:"2026년 12월 17일",
    areas:{ haeundae:["해운대·송정·청사포", "Haeundae · Songjeong · Cheongsapo"], gijang:["기장·정관", "Gijang · Jeonggwan"], suyeong:["광안리·남구", "Gwangalli · Nam-gu"],
      downtown:["원도심·영도·사하·사상", "Old downtown · Yeongdo · Saha · Sasang"], central:["서면·동래·금정·북구", "Seomyeon · Dongnae · Geumjeong · Buk-gu"] },
    today:[["바닷가 (해운대·광안리·기장)", "Seaside (Haeundae, Gwangalli, Gijang)", "haeundae", "suyeong", "gijang"], ["원도심과 서쪽 (부산역·영도·사하·사상)", "Old downtown and west (Busan Station, Yeongdo, Saha, Sasang)", "downtown"],
      ["시내와 북쪽 (서면·동래·금정·북구)", "City centre and north (Seomyeon, Dongnae, Geumjeong, Buk-gu)", "central"]],
    /* 출발지 좌표는 역 근처의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["부산역", "Busan Station", 35.1151, 129.0422], ["서면", "Seomyeon", 35.1578, 129.0600], ["해운대", "Haeundae", 35.1631, 129.1635], ["광안리", "Gwangalli", 35.1532, 129.1186],
      ["동래", "Dongnae", 35.2050, 129.0786], ["사상·사하", "Sasang, Saha", 35.1500, 128.9900], ["기장", "Gijang", 35.2445, 129.2222]] },
  { id:"daegu", code:"22", ko:"대구", en:"Daegu", at:[35.86, 128.58], K:.81, checked:"2026년 12월 17일",
    areas:{ downtown:["중구·동성로", "Jung-gu · Dongseong-ro"], suseong:["수성구·동대구", "Suseong-gu · Dongdaegu"], west:["달서·남구·서구·북구", "Dalseo · Nam-gu · Seo-gu · Buk-gu"], outskirts:["팔공산·군위·가창·달성", "Palgongsan · Gunwi · Gachang · Dalseong"] },
    today:[["시내 (중구·동성로)", "Downtown (Jung-gu, Dongseong-ro)", "downtown"], ["동쪽 (수성구·동대구)", "East (Suseong-gu, Dongdaegu)", "suseong"], ["서쪽 (달서·남구·서구·북구)", "West (Dalseo, Nam-gu, Seo-gu, Buk-gu)", "west"], ["외곽 (팔공산·군위·가창·달성)", "Outskirts (Palgongsan, Gunwi, Gachang, Dalseong)", "outskirts"]],
    /* 출발지 좌표는 역 근처의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["동대구역", "Dongdaegu Station", 35.8794, 128.6286], ["대구역·동성로", "Daegu Station, Dongseong-ro", 35.8757, 128.5962], ["반월당", "Banwoldang", 35.8579, 128.5933], ["수성못", "Suseongmot", 35.8285, 128.6175], ["달서구 (월배)", "Dalseo-gu (Wolbae)", 35.8170, 128.5300]] },
  { id:"incheon", code:"23", ko:"인천", en:"Incheon", at:[37.55, 126.55], K:.793, box:[126.25, 37.33, 126.8, 37.8], checked:"2026년 12월 17일",
    areas:{ ganghwa:["강화도·교동도", "Ganghwado · Gyodongdo"], yeongjong:["영종도", "Yeongjongdo"], oldtown:["개항장·신포·미추홀", "Old port · Sinpo · Michuhol"], songdo:["송도", "Songdo"], bupyeong:["부평·계양·청라", "Bupyeong · Gyeyang · Cheongna"], namdong:["남동구 (인천대공원)", "Namdong-gu (Incheon Grand Park)"] },
    today:[["강화도", "Ganghwado", "ganghwa"], ["영종도 (공항 근처)", "Yeongjongdo (near the airport)", "yeongjong"], ["시내 (개항장·송도·부평·계양·청라·남동)", "City (old port, Songdo, Bupyeong, Gyeyang, Cheongna, Namdong)", "oldtown", "songdo", "bupyeong", "namdong"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["인천역 (차이나타운)", "Incheon Station (Chinatown)", 37.4764, 126.6168], ["인천공항", "Incheon Airport", 37.4602, 126.4407], ["송도 센트럴파크", "Songdo Central Park", 37.3925, 126.6390], ["부평역", "Bupyeong Station", 37.4895, 126.7245], ["강화 버스터미널", "Ganghwa Bus Terminal", 37.7470, 126.4870]] },
  { id:"daejeon", code:"25", ko:"대전", en:"Daejeon", at:[36.35, 127.39], K:.805, checked:"2026년 12월 17일",
    areas:{ west:["서구 (둔산·도안·갈마)", "Seo-gu (Dunsan, Doan, Galma)"], yuseong:["유성·대덕", "Yuseong · Daedeok"], oldtown:["원도심·동구 (대전역·소제동·보문산)", "Old downtown · Dong-gu (Daejeon Station, Soje-dong, Bomunsan)"] },
    today:[["대전역 근처 원도심", "Old downtown near Daejeon Station", "oldtown"], ["둔산·도안", "Dunsan, Doan", "west"], ["유성 (대학가·수통골)", "Yuseong (university area, Sutonggol)", "yuseong"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["대전역", "Daejeon Station", 36.3323, 127.4342], ["서대전역", "Seodaejeon Station", 36.3223, 127.4038], ["둔산동 (시청)", "Dunsan-dong (City Hall)", 36.3504, 127.3845], ["유성온천역", "Yuseong Spa Station", 36.3538, 127.3418]] },
  { id:"ulsan", code:"26", ko:"울산", en:"Ulsan", at:[35.55, 129.25], K:.814, checked:"2026년 12월 17일",
    areas:{ taehwa:["태화강 국가정원", "Taehwagang National Garden"], city:["중구·남구·동구 시내", "Jung-gu · Nam-gu · Dong-gu"], north:["북구", "Buk-gu"], ulju:["울주·언양", "Ulju · Eonyang"] },
    today:[["태화강 국가정원", "Taehwagang National Garden", "taehwa"], ["시내 (중구·남구·동구·북구)", "City (Jung-gu, Nam-gu, Dong-gu, Buk-gu)", "city", "north"], ["서쪽 (울주·언양)", "West (Ulju, Eonyang)", "ulju"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["울산역 (KTX)", "Ulsan Station (KTX)", 35.5513, 129.1387], ["태화강역", "Taehwagang Station", 35.5389, 129.3536], ["삼산동", "Samsan-dong", 35.5394, 129.3378], ["성남동", "Seongnam-dong", 35.5547, 129.3217], ["언양", "Eonyang", 35.5640, 129.1190]] },
  { id:"sejong", code:"29", ko:"세종", en:"Sejong", at:[36.56, 127.26], K:.805, checked:"2026년 12월 17일",
    areas:{ city:["세종 신도심", "Central Sejong"], outer:["외곽 (장군·금남·전의·부강)", "Outskirts (Janggun, Geumnam, Jeonui, Bugang)"] },
    today:[["신도심", "Central Sejong", "city"], ["외곽 (장군·금남·전의·부강)", "Outskirts (Janggun, Geumnam, Jeonui, Bugang)", "outer"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["세종시청", "Sejong City Hall", 36.4800, 127.2890], ["세종 고속시외버스터미널", "Sejong Express Bus Terminal", 36.4920, 127.2580], ["조치원역", "Jochiwon Station", 36.6010, 127.2960]] },
  { id:"gyeonggi", code:"31", ko:"경기", en:"Gyeonggi", at:[37.45, 127.1], K:.793, checked:"2026년 12월 17일",
    areas:{ suwon:["수원·동탄·오산", "Suwon · Dongtan · Osan"], anyang:["안양·군포·의왕·안산·시흥·부천", "Anyang · Gunpo · Uiwang · Ansan · Siheung · Bucheon"], seongnam:["성남·분당·과천", "Seongnam · Bundang · Gwacheon"], yongin:["용인·이천·안성·평택", "Yongin · Icheon · Anseong · Pyeongtaek"], paju:["파주·고양·김포·연천", "Paju · Goyang · Gimpo · Yeoncheon"], northeast:["포천·의정부·양주·남양주·구리", "Pocheon · Uijeongbu · Yangju · Namyangju · Guri"], east:["양평·여주·가평·광주·하남", "Yangpyeong · Yeoju · Gapyeong · Gwangju · Hanam"] },
    today:[["남쪽 (수원·오산·성남·과천·용인·평택)", "South (Suwon, Osan, Seongnam, Gwacheon, Yongin, Pyeongtaek)", "suwon", "seongnam", "yongin"], ["서남쪽 (안양·군포·의왕·안산·시흥·부천)", "Southwest (Anyang, Gunpo, Uiwang, Ansan, Siheung, Bucheon)", "anyang"], ["서북쪽 (파주·고양·김포)", "Northwest (Paju, Goyang, Gimpo)", "paju"], ["동북쪽 (포천·의정부·양주·남양주·구리)", "Northeast (Pocheon, Uijeongbu, Yangju, Namyangju, Guri)", "northeast"], ["동쪽 (양평·여주·가평·광주·하남)", "East (Yangpyeong, Yeoju, Gapyeong, Gwangju, Hanam)", "east"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["수원역", "Suwon Station", 37.2660, 127.0001], ["판교역", "Pangyo Station", 37.3948, 127.1112], ["헤이리마을", "Heyri Village", 37.7890, 126.6970], ["의정부역", "Uijeongbu Station", 37.7386, 127.0459], ["이천 시내", "Icheon downtown", 37.2720, 127.4350], ["양평역", "Yangpyeong Station", 37.4925, 127.4918]] },
  { id:"gangwon", code:"32", ko:"강원", en:"Gangwon", at:[37.75, 128.3], K:.79, checked:"2026년 12월 17일",
    areas:{ gangneung:["강릉·동해·삼척", "Gangneung · Donghae · Samcheok"], sokcho:["속초·고성·양양·인제", "Sokcho · Goseong · Yangyang · Inje"], odae:["평창 오대산·영월·정선", "Odaesan, Pyeongchang · Yeongwol · Jeongseon"], chuncheon:["춘천·홍천", "Chuncheon · Hongcheon"], wonju:["원주", "Wonju"] },
    today:[["동해안 (강릉·속초·고성·양양·동해·삼척)", "East coast (Gangneung, Sokcho, Goseong, Yangyang, Donghae, Samcheok)", "gangneung", "sokcho"], ["산 (오대산·영월·정선)", "Mountains (Odaesan, Yeongwol, Jeongseon)", "odae"], ["서쪽 (춘천·홍천·원주)", "West (Chuncheon, Hongcheon, Wonju)", "chuncheon", "wonju"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["강릉역", "Gangneung Station", 37.7640, 128.8996], ["속초 시외버스터미널", "Sokcho Intercity Bus Terminal", 38.2050, 128.5900], ["진부역 (오대산)", "Jinbu Station (Odaesan)", 37.6450, 128.5590], ["춘천역", "Chuncheon Station", 37.8848, 127.7167], ["원주역", "Wonju Station", 37.3180, 127.9200]] },
  { id:"chungbuk", code:"33", ko:"충북", en:"Chungbuk", at:[36.75, 127.75], K:.803, checked:"2026년 12월 17일",
    areas:{ cheongju:["청주·증평", "Cheongju · Jeungpyeong"], chungju:["충주·괴산·음성", "Chungju · Goesan · Eumseong"], jecheon:["제천·단양", "Jecheon · Danyang"], south:["옥천·보은·영동", "Okcheon · Boeun · Yeongdong"] },
    today:[["청주·증평", "Cheongju, Jeungpyeong", "cheongju"], ["북동쪽 (충주·제천·단양·괴산·음성)", "Northeast (Chungju, Jecheon, Danyang, Goesan, Eumseong)", "chungju", "jecheon"], ["남쪽 (옥천·보은·영동)", "South (Okcheon, Boeun, Yeongdong)", "south"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["청주 시내 (성안길)", "Central Cheongju (Seongan-gil)", 36.6350, 127.4890], ["오송역 (KTX)", "Osong Station (KTX)", 36.6202, 127.3272], ["충주역", "Chungju Station", 36.9740, 127.9360], ["제천역", "Jecheon Station", 37.1300, 128.1960], ["옥천역", "Okcheon Station", 36.3060, 127.5720]] },
  { id:"chungnam", code:"34", ko:"충남", en:"Chungnam", at:[36.55, 126.85], K:.805, checked:"2026년 12월 17일",
    areas:{ cheonan:["천안·아산", "Cheonan · Asan"], gongju:["공주·부여·청양", "Gongju · Buyeo · Cheongyang"], west:["서산·홍성·당진", "Seosan · Hongseong · Dangjin"], south:["보령·서천·금산", "Boryeong · Seocheon · Geumsan"] },
    today:[["북쪽 (천안·아산)", "North (Cheonan, Asan)", "cheonan"], ["백제 옛 도읍 (공주·부여)과 청양", "Old Baekje capitals (Gongju, Buyeo) and Cheongyang", "gongju"], ["서쪽 (서산·홍성·당진)", "West (Seosan, Hongseong, Dangjin)", "west"], ["남쪽 (보령·서천·금산)", "South (Boryeong, Seocheon, Geumsan)", "south"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["천안역", "Cheonan Station", 36.8100, 127.1460], ["천안아산역 (KTX)", "Cheonan-Asan Station (KTX)", 36.7944, 127.1046], ["공주 시내 (공산성)", "Central Gongju (Gongsanseong)", 36.4620, 127.1250], ["부여 시내", "Central Buyeo", 36.2750, 126.9100], ["서산 터미널", "Seosan Bus Terminal", 36.7800, 126.4600]] },
  { id:"jeonbuk", code:"35", ko:"전북", en:"Jeonbuk", at:[35.75, 127.1], K:.81, checked:"2026년 12월 17일",
    areas:{ hanok:["전주 한옥마을", "Jeonju Hanok Village"], jeonju:["전주 시내", "Jeonju city"], gunsan:["군산·익산·김제", "Gunsan · Iksan · Gimje"], jeongeup:["정읍·부안·고창", "Jeongeup · Buan · Gochang"], east:["남원·완주·임실·순창", "Namwon · Wanju · Imsil · Sunchang"] },
    today:[["전주 (한옥마을·시내)", "Jeonju (Hanok Village, city)", "hanok", "jeonju"], ["북서쪽 (군산·익산·김제)", "Northwest (Gunsan, Iksan, Gimje)", "gunsan"], ["남서쪽 (정읍·부안·고창)", "Southwest (Jeongeup, Buan, Gochang)", "jeongeup"], ["남동쪽 (남원·완주·임실·순창)", "Southeast (Namwon, Wanju, Imsil, Sunchang)", "east"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["전주역", "Jeonju Station", 35.8499, 127.1617], ["전주 한옥마을", "Jeonju Hanok Village", 35.8150, 127.1530], ["익산역", "Iksan Station", 35.9401, 126.9461], ["군산 시내", "Central Gunsan", 35.9870, 126.7110], ["정읍역", "Jeongeup Station", 35.5763, 126.8434], ["남원 시내", "Central Namwon", 35.4164, 127.3904]] },
  /* 2026년 7월 1일 전남과 광주가 합쳐 전남광주통합특별시가 되었습니다. 지도는 전남(36) 모양에 광주의 구 경계를 함께 그립니다. */
  { id:"jeonnam", code:"36", ko:"전남광주", en:"Jeonnam-Gwangju", at:[34.85, 126.95], K:.82, checked:"2026년 12월 17일",
    areas:{ gwangju:["광주", "Gwangju"], boseong:["보성", "Boseong"], southwest:["강진·장흥·해남·진도", "Gangjin · Jangheung · Haenam · Jindo"], damyang:["담양·장성", "Damyang · Jangseong"],
      gurye:["구례·곡성", "Gurye · Gokseong"], suncheon:["순천·광양", "Suncheon · Gwangyang"], yeosu:["여수", "Yeosu"], najumuan:["나주·함평·무안·목포", "Naju · Hampyeong · Muan · Mokpo"] },
    today:[["광주와 가까운 곳 (광주·담양·장성·나주·함평·무안·목포)", "Near Gwangju (Gwangju, Damyang, Jangseong, Naju, Hampyeong, Muan, Mokpo)", "gwangju", "damyang", "najumuan"],
      ["남쪽 (보성·강진·장흥·해남·진도)", "South (Boseong, Gangjin, Jangheung, Haenam, Jindo)", "boseong", "southwest"], ["동쪽 (순천·광양·여수·구례·곡성)", "East (Suncheon, Gwangyang, Yeosu, Gurye, Gokseong)", "suncheon", "yeosu", "gurye"]],
    starts:[["광주 시내", "Central Gwangju", 35.1466, 126.9188], ["광주송정역", "Gwangju Songjeong Station", 35.1379, 126.793], ["목포", "Mokpo", 34.7915, 126.3866],
      ["보성읍", "Boseong town", 34.7713, 127.08], ["해남읍", "Haenam town", 34.5733, 126.599], ["순천역", "Suncheon Station", 34.9454, 127.5033], ["여수엑스포역", "Yeosu Expo Station", 34.7529, 127.7473]] },
  { id:"gyeongbuk", code:"37", ko:"경북", en:"Gyeongbuk", at:[36.35, 128.75], K:.81, checked:"2026년 12월 17일",
    areas:{ gyeongju:["경주", "Gyeongju"], andong:["안동·영주·봉화·청송·문경·예천·상주", "Andong · Yeongju · Bonghwa · Cheongsong · Mungyeong · Yecheon · Sangju"], pohang:["포항·영덕", "Pohang · Yeongdeok"], gimcheon:["김천·구미·성주", "Gimcheon · Gumi · Seongju"], south:["경산·청도·칠곡", "Gyeongsan · Cheongdo · Chilgok"] },
    today:[["경주", "Gyeongju", "gyeongju"], ["북쪽 (안동·영주·봉화·청송·문경·예천·상주)", "North (Andong, Yeongju, Bonghwa, Cheongsong, Mungyeong, Yecheon, Sangju)", "andong"], ["동해안 (포항·영덕)", "East coast (Pohang, Yeongdeok)", "pohang"], ["서쪽 (김천·구미·성주)", "West (Gimcheon, Gumi, Seongju)", "gimcheon"], ["남쪽 (경산·청도·칠곡)", "South (Gyeongsan, Cheongdo, Chilgok)", "south"]],
    /* 출발지 좌표는 역이나 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["경주역 (신경주)", "Singyeongju Station", 35.7983, 129.1390], ["경주 시내 (황리단길)", "Central Gyeongju (Hwangnidan-gil)", 35.8356, 129.2110], ["포항 시내", "Central Pohang", 36.0190, 129.3435],
      ["안동 시내", "Central Andong", 36.5684, 128.7294], ["김천구미역", "Gimcheon-Gumi Station", 36.1137, 128.1810], ["문경읍", "Mungyeong town", 36.7350, 128.1100], ["경산 시내", "Central Gyeongsan", 35.8251, 128.7415]] },
  { id:"gyeongnam", code:"38", ko:"경남", en:"Gyeongnam", at:[35.3, 128.25], K:.816, checked:"2026년 12월 17일",
    areas:{ hadong:["하동", "Hadong"], namhae:["남해·통영·거제", "Namhae · Tongyeong · Geoje"], jinju:["진주·사천·합천·함양·거창", "Jinju · Sacheon · Hapcheon · Hamyang · Geochang"], changwon:["창원", "Changwon"], gimhae:["김해·양산·밀양", "Gimhae · Yangsan · Miryang"] },
    today:[["하동 차밭", "Hadong tea fields", "hadong"], ["남해·통영·거제·진주·사천·합천·함양·거창", "Namhae, Tongyeong, Geoje, Jinju, Sacheon, Hapcheon, Hamyang, Geochang", "namhae", "jinju"], ["동쪽 (창원·김해·양산·밀양)", "East (Changwon, Gimhae, Yangsan, Miryang)", "changwon", "gimhae"]],
    /* 출발지 좌표는 시내 가운데의 대략적인 위치 (직선거리 계산에만 씀) */
    starts:[["창원 시내", "Central Changwon", 35.228, 128.681], ["김해 시내", "Central Gimhae", 35.2285, 128.8893], ["진주 시내", "Central Jinju", 35.18, 128.108],
      ["하동 화개", "Hwagae, Hadong", 35.188, 127.625], ["통영 시내", "Central Tongyeong", 34.844, 128.425], ["남해읍", "Namhae town", 34.8376, 127.8924], ["밀양 시내", "Central Miryang", 35.4925, 128.748]] },
  { id:"jeju", code:"39", ko:"제주", en:"Jeju", at:[33.72, 126.55], K:.835, checked:"2026년 12월 16일",
    areas:{ city:["제주시내", "Jeju City"], west:["애월·한림·한경", "Aewol · Hallim · Hangyeong"], jocheon:["조천", "Jocheon"], seogwipo:["서귀포·중문", "Seogwipo · Jungmun"],
      namwon:["남원", "Namwon"], east:["표선·성산", "Pyoseon · Seongsan"], andeok:["안덕", "Andeok"] },
    today:[["제주시내", "Jeju City", "city"], ["서쪽 (애월·한림·안덕)", "West (Aewol, Hallim, Andeok)", "west", "andeok"], ["동쪽 (조천·성산)", "East (Jocheon, Seongsan)", "jocheon", "east"], ["남쪽 (서귀포·남원)", "South (Seogwipo, Namwon)", "seogwipo", "namwon"]],
    starts:[["제주시내·공항", "Jeju City & airport", 33.5, 126.515], ["애월·한림", "Aewol, Hallim", 33.43, 126.3], ["대정·안덕", "Daejeong, Andeok", 33.24, 126.3], ["서귀포·중문", "Seogwipo, Jungmun", 33.253, 126.5],
      ["남원", "Namwon", 33.285, 126.71], ["성산·표선", "Seongsan, Pyoseon", 33.39, 126.865], ["조천·구좌", "Jocheon, Gujwa", 33.525, 126.745]] }
];
