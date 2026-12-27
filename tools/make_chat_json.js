/* 차 추천 도우미(챗봇)가 읽는 찻집 자료를 만듭니다.
   쓰는 법: 저장소 폴더에서  node tools/make_chat_json.js
   index.html이 읽는 data*.js와 regions.js를 그대로 읽어 "AI 추천 시험/테스트 서버/teahouses.json"을 새로 씁니다.
   찻집 자료를 고친 뒤에는 이 명령을 다시 실행해 주세요. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const files = [...html.matchAll(/<script src="((?:data[^"?]*|regions)\.js)(?:\?v=[^"]*)?"><\/script>/g)].map(m => m[1]);
const box = { self: {} }; box.self = box; vm.createContext(box);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), box, { filename: f });
vm.runInContext("this.H = HOUSES; this.P = PROVS;", box);
const { H, P } = box;

const DAYS = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
const TEA = { green: "녹차·말차", black: "홍차·밀크티", dark: "보이차·우롱차", herb: "꽃차·블렌딩", hanbang: "쌍화차·대추차" };
const MOOD = { field: "차밭", hanok: "한옥·전통", garden: "정원", view: "전망", exotic: "이국적", neat: "단정한 실내" };
const QUIET = { quiet: "조용한 편", mid: "보통", busy: "붐비는 편", none: "정보 부족" };
const PARK = { yes: "주차 가능", near: "주변에 주차", none: "확인 필요" };
const prov = Object.fromEntries(P.map(p => [p.id, p]));
const JEJU = { city: "제주시내", west: "애월·한림·한경", jocheon: "조천", seogwipo: "서귀포·중문", namwon: "남원", east: "표선·성산", andeok: "안덕" };
const area = h => (prov[h.prov].areas?.[h.region] || [JEJU[h.region] || h.region])[0];

const out = H.map(h => {
  const o = {
    "이름": h.name, "시도": prov[h.prov].ko, "지역": area(h), "주소": h.addr, "위도": h.lat, "경도": h.lng, "전화": h.tel,
    "여는시간": h.hours[0], "닫는시간": h.hours[1], "쉬는요일": h.closed.map(d => DAYS[d])
  };
  if (h.except && Object.keys(h.except).length) o["요일별시간"] = Object.fromEntries(Object.entries(h.except).map(([d, t]) => [DAYS[d], t.join("~")]));
  if (h.ask?.length) o["영업확인필요_요일"] = h.ask.map(d => DAYS[d]);
  if (h.until) o["이전준비_날짜"] = h.until;
  if (h.hoursNote) o["시간메모"] = h.hoursNote;
  o["예약"] = h.book ? "예약하고 가야 함" : "예약 없이 갈 수 있음으로 적혀 있음";
  o["차종류"] = h.tea.map(t => TEA[t]);
  o["분위기"] = h.mood.map(m => MOOD[m]);
  if (h.sea) o["바다"] = "바다가 보이거나 바닷가에 있음";
  o["소개"] = h.desc;
  o["메뉴"] = h.menu;
  o["한적함"] = QUIET[h.quiet] || "정보 부족";
  if (h.quietNote) o["한적함메모"] = h.quietNote;
  o["주차"] = PARK[h.park] || "확인 필요";
  if (h.parkNote) o["주차메모"] = h.parkNote;
  if (h.solo) o["혼자"] = h.solo;
  if (h.cls) o["체험"] = h.cls;
  o["출처"] = [...new Set((h.src || []).map(s => s[0]))];
  return o;
});

const count = P.map(p => `${p.ko} ${H.filter(h => h.prov === p.id).length}`).join(", ");
const doc = {
  title: "다실 지도 찻집 자료",
  checked: "2026년 12월 16일~27일",
  note: "인터넷 자료(주로 다이닝코드)로 확인했고 전화로 확인하지는 않았어요. 영업확인필요_요일이나 '확인'이 들어간 메모가 있는 곳은 가기 전에 확인이 필요해요.",
  count: `${out.length}곳 (${count})`,
  teahouses: out
};
const dest = path.join(root, "AI 추천 시험", "테스트 서버", "teahouses.json");
fs.writeFileSync(dest, JSON.stringify(doc, null, 1) + "\n");
console.log("wrote", path.relative(root, dest), out.length, "teahouses");
