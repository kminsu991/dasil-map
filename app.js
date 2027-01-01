{
const $ = id => document.getElementById(id);
let lang = "ko";
/* ---------- 언어 ----------
   한국어(ko), 영어(en), 중국어 간체(zh), 일본어(ja).
   L(한국어, 영어, 중국어, 일본어): 중국어·일본어를 따로 주지 않으면 영어 글을 zh.js·ja.js의 T 사전에서 찾아 바꿔요.
   사전에 없으면 영어로 보여요. zh.js, ja.js는 그 언어를 고를 때만 불러와요. */
const LANGS = { ko: ["한국어", "ko"], en: ["English", "en"], zh: ["中文(简体)", "zh-Hans"], ja: ["日本語", "ja"] };
const PACKS = { en: EN }; // 언어별 글 묶음 (zh, ja는 불러온 뒤에 생겨요)
const P = () => PACKS[lang] || EN;
const tr = s => typeof s === "string" ? (P().T?.[s] ?? s) : s;
const L = (ko, en, zh, ja) => lang === "ko" ? ko : lang === "en" ? en : lang === "zh" ? (zh ?? tr(en)) : (ja ?? tr(en));
const MOOD = { field:"차밭", hanok:"한옥·전통", garden:"정원", view:"전망", exotic:"이국적", neat:"단정한 실내" };
const TEA = { green:["녹차·말차","#6f8f45"], black:["홍차·밀크티","#c2512b"], dark:["보이차·우롱차","#3c2a24"], herb:["꽃차·블렌딩","#dca52c"], hanbang:["쌍화차·대추차","#8c2f3c"] };
const QUIET = { quiet:"조용한 편", mid:"보통", busy:"붐비는 편", none:"정보 부족" };
const PARK = { yes:"주차 가능", near:"주변에 주차", none:"주차 확인 필요" };
const DAY = "일월화수목금토";
const colorOf = h => TEA[h.tea[0]]?.[1] || "#66757a";

/* 지역 자료 파일(data-지역.js)에 들어 있는 영어 글을 합침 */
for (const m of self.EN_MORE || []) Object.assign(EN.HOUSES, m);
for (const id in self.EN_NOTES || {}) EN.HOUSES[id] = { ...EN.HOUSES[id], hoursNote: [EN.HOUSES[id].hoursNote, self.EN_NOTES[id]].filter(Boolean).join(" ") }; // data-check.js의 안내

/* ---------- 시·도 ---------- */
const PROV = Object.fromEntries(PROVS.map(p => [p.id, p]));
const LIVE = PROVS.filter(p => HOUSES.some(h => h.prov === p.id)); // 찻집이 있는 시·도
const provName = id => L(PROV[id].ko, PROV[id].en);
const areaPair = h => PROV[h.prov].areas?.[h.region] || [h.region, h.region];
const areaName = h => L(...areaPair(h));
let cur = null; // 지금 보는 시·도. null이면 전국
const whereText = h => (cur ? "" : provName(h.prov) + " · ") + areaName(h);
const enDate = s => { const [y, m, d] = s.match(/\d+/g).map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(L("ko", "en-GB", "zh-CN", "ja-JP"), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); };
/* 정보 확인일. 다시 확인했거나 나중에 넣은 찻집은 checked에 따로 적고, 없으면 시·도의 날짜를 씁니다. */
const checkedKo = h => h.checked || PROV[h.prov].checked;
const checkedOf = h => L(checkedKo(h), enDate(checkedKo(h)));
const checkedList = houses => { // 가장 최근 날짜를 먼저, 그 전에 확인한 날은 괄호 안에
  const [last, ...before] = [...new Set(houses.map(checkedKo))].sort().reverse(), day = d => L(d, enDate(d)), old = before.reverse().map(day).join(", ");
  return old ? L(`${last} (일부 찻집은 ${old})`, `${day(last)} (some teahouses: ${old})`, `${day(last)}（部分茶馆：${old}）`, `${day(last)}（一部の茶房：${old}）`) : day(last);
};

/* ---------- 영업 상태 (한국 시각) ---------- */
function now() {
  const d = new Date(Date.now() + 9 * 3600e3);
  return { day: d.getUTCDay(), date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3);
const hoursOn = (h, day) => h.closed.includes(day) ? null : h.except?.[day] || h.hours;
function status(h) {
  const { day, min, date } = now(), t = hoursOn(h, day);
  if (h.until && date > h.until) return ["shut", L("이전 준비 중", "Relocating")];
  if (!t) return ["shut", L("오늘 휴무", "Closed today")];
  if (h.ask?.includes(day) && min < toMin(t[1])) return ["ask", L("영업 확인 필요", "Call to confirm")];
  if (min < toMin(t[0])) return ["open", L(`오늘 ${t[0]}에 열어요`, `Opens today at ${t[0]}`, `今天 ${t[0]} 开门`, `本日 ${t[0]} 開店`)];
  if (min < toMin(t[1])) return ["open", L(`${t[1]}까지 열어요`, `Open until ${t[1]}`, `营业至 ${t[1]}`, `${t[1]} まで営業`)];
  return ["shut", L("오늘 영업 끝", "Closed for today")];
}
const order = { open: 0, ask: 1, shut: 2 }, openFirst = (a, b) => order[status(a)[0]] - order[status(b)[0]];
const dayName = d => L(DAY[d] + "요일", P().DAY[d]);
const closedText = h => h.closed.length ? L("매주 ", "Every ") + h.closed.map(dayName).join(L(", ", " and ")) : L("정기 휴무 없음", "No regular days off");

/* ---------- 먹색 그림 ---------- */
function picture(h, wide) {
  if (h.photo) return `<div class="pic"><img src="${h.photo}" alt="${h.name}" loading="lazy"></div>`;
  const draw = ART[h.id] || ART[ART_BY_SCENE[h.scene]] || ART.houseoon;
  return `<div class="pic"><svg viewBox="${wide ? "-160 0 520 200" : "0 0 200 200"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw(colorOf(h))}</svg></div>`;
}

/* 찻잔 모양 표시. 가운데가 (0,0), 너비 24 */
const cupShape = (c, line, w) => `<path d="M-12-7H12C12 3 7 8 0 8S-12 3-12-7Z" fill="${c}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/><path d="M-5 8.5H5" stroke="${line}" stroke-width="${w + .8}" stroke-linecap="round"/>`;

/* ---------- 필터 ---------- */
/* ---------- 내 찻집 (찜, 다녀왔어요) ----------
   이 기기의 브라우저(localStorage "dm_mine")에 저장해요. { mine:{ fav:[id…], been:{id:"2026-12-18"} }, owner, base, parked, at }
   - owner: 이 목록의 주인(Supabase 사용자 id). 로그인 없이 쓰면 null. 로그인하면 그 사람 것이 돼요.
   - base: 서버와 마지막으로 맞춘 모습 { id:[찜, 다녀온 날] }. 지금 목록과 다르면 '아직 서버에 보내지 않은 것'이에요.
   - parked: 한 기기를 여럿이 쓸 때, 서버에 못 보낸 앞사람 것을 따로 보관해 둬요. 그 사람이 다시 로그인하면 돌아와요.
   갑자기 꺼져도 남도록 IndexedDB("dasil-keep")에도 똑같이 적어 두고, 켤 때 더 새것을 써요.
   (예전에는 "mine"에 저장했어요. 제주다실도 같은 이름을 써서 서로 덮어쓸 수 있어 이름을 나눴어요. 처음 한 번만 "mine"을 읽어 와요.)
   로그인하면 Supabase(my_places 표)에도 저장해서 다른 기기에서도 같은 목록을 봐요(아래 cloud, account.js). */
const kv = (() => { // 작은 저장소: 글자 열쇠 → 값 (사진도 넣을 수 있어요)
  let p = null;
  const open = () => { if (!p) { p = new Promise((ok, no) => { try { const r = indexedDB.open("dasil-keep", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }); p.catch(() => { p = null; }); } return p; };
  const tx = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("kv", mode, { durability: mode === "readwrite" ? "strict" : "default" }), r = fn(t.objectStore("kv")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  return { get: k => tx("readonly", s => s.get(k)), set: (k, v) => tx("readwrite", s => s.put(v, k)), del: k => tx("readwrite", s => s.delete(k)), keys: () => tx("readonly", s => s.getAllKeys()) };
})();
const curOwner = () => { try { return localStorage.getItem("dm_owner") || null; } catch { return null; } }; // account.js 가 적어 둬요
const known = id => HOUSES.some(h => h.id === id);
const MINE = { fav: [], been: {} }, META = { owner: null, base: {}, parked: {}, at: 0 };
const copyMine = () => ({ fav: [...MINE.fav], been: { ...MINE.been } });
const putMine = m => { MINE.fav = [...new Set(m?.fav || [])].filter(known); MINE.been = Object.fromEntries(Object.entries(m?.been || {}).filter(([id]) => known(id))); };
const putAll = v => { putMine(v.mine); META.owner = v.owner || null; META.base = v.base || {}; META.parked = v.parked || {}; META.at = v.at || 0; };
const readMine = () => { try { const v = JSON.parse(localStorage.getItem("dm_mine")); return v?.mine ? v : null; } catch { return null; } };
{ const v = readMine(); if (v) putAll(v); else try { putMine(JSON.parse(localStorage.getItem("mine"))); } catch {} }
const saveMine = () => {
  META.at = Math.max(Date.now(), META.at + 1);
  const v = { mine: copyMine(), owner: META.owner, base: META.base, parked: META.parked, at: META.at };
  kv.set("mine", v).catch(() => {});
  try { localStorage.setItem("dm_mine", JSON.stringify(v)); return true; } catch { return false; }
};
const isFav = id => MINE.fav.includes(id), isBeen = id => id in MINE.been;
const touched = new Set(); // 켠 뒤에 바꾼 찻집
const mineReady = (async () => {
  const at0 = META.at, v = await kv.get("mine").catch(() => null);
  if (!v?.mine || !(v.at > at0)) return;
  const mineNow = [...touched].map(id => [id, isFav(id), MINE.been[id]]);
  putAll(v);
  for (const [id, f, b] of mineNow) { MINE.fav = MINE.fav.filter(x => x !== id); if (f) MINE.fav.unshift(id); if (b) MINE.been[id] = b; else delete MINE.been[id]; }
  saveMine(); refreshMine();
})();
addEventListener("storage", e => { if (e.key !== "dm_mine") return; const v = readMine(); if (v && v.at > META.at) { putAll(v); refreshMine(); } }); // 다른 탭에서 바꿨을 때
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dateText = s => { const [y, m, d] = s.split("-").map(Number); return L(`${y}년 ${m}월 ${d}일`, enDate(`${y}년 ${m}월 ${d}일`)); };
function toggleMine(kind, id) {
  if (kind === "fav") MINE.fav = isFav(id) ? MINE.fav.filter(x => x !== id) : [id, ...MINE.fav];
  else isBeen(id) ? delete MINE.been[id] : MINE.been[id] = today();
  touched.add(id);
  if (!saveMine()) alert(L("이 브라우저에서는 저장할 수 없어요. 개인정보 보호 모드라면 일반 모드로 열어 주세요.", "This browser can't save your list. If you're in private mode, open the page normally."));
  refreshMine(id);
  pushMine(id);
}
/* ---- 로그인하면 내 찻집을 my_places 표와 맞춰요 (account.js 가 window.jdCloud 를 만들어 줘요) ----
   이 기기의 목록, 서버의 목록, 마지막으로 맞춘 모습(base) 셋을 견줘요.
   - base 와 달라진 쪽이 바꾼 쪽이에요. 이 기기에서 지운 것은 서버에서도 지우고, 다른 기기에서 지운 것은 여기서도 지워요.
   - 보내지 못한 것은 base 와 다른 채로 남아서, 다음에 켜거나 인터넷이 돌아오면 다시 보내요.
   요청은 한 줄로 세워서 차례대로 해요(inMine). */
const cloud = () => window.jdCloud?.on() ? window.jdCloud : null;
const valOf = id => [isFav(id), MINE.been[id] || null], NOPE = [false, null], sameVal = (a, b) => a[0] === b[0] && a[1] === b[1];
const unsentMine = () => META.owner ? [...new Set([...MINE.fav, ...Object.keys(MINE.been), ...Object.keys(META.base)])].filter(id => known(id) && !sameVal(valOf(id), META.base[id] || NOPE)) : [];
let mineLine = Promise.resolve();
const inMine = fn => mineLine = mineLine.then(fn).catch(() => {});
/* 이 기기의 목록이 지금 쓰는 사람의 것인지 맞춰요 */
function ownMine() {
  const cur = curOwner(); if (META.owner === cur) return;
  const back = cur && META.parked[cur];
  if (!META.owner) { // 로그인 없이 쓰던 목록 → 로그인한 사람의 것으로
    const mine = copyMine();
    if (back) { for (const id of back.mine.fav) if (!mine.fav.includes(id)) mine.fav.push(id); for (const [id, d] of Object.entries(back.mine.been)) if (!mine.been[id] || d < mine.been[id]) mine.been[id] = d; }
    putMine(mine);
  } else { // 다른 사람이 로그인했거나 로그아웃했어요: 앞사람 목록은 치우고, 못 보낸 것이 있으면 따로 보관해요
    if (unsentMine().length) META.parked[META.owner] = { mine: copyMine(), base: META.base };
    putMine(back?.mine);
    try { localStorage.removeItem("mineShot"); } catch {}
  }
  META.base = back?.base || {}; META.owner = cur; if (cur) delete META.parked[cur];
  saveMine(); refreshMine();
}
async function sendMine(c, owner) {
  const ids = unsentMine(); if (!ids.length) return true;
  const now = ids.map(id => [id, valOf(id)]), put = now.filter(([, v]) => v[0] || v[1]), del = now.filter(([, v]) => !v[0] && !v[1]);
  const mark = list => { if (META.owner !== owner) return; for (const [id, v] of list) if (v[0] || v[1]) META.base[id] = v; else delete META.base[id]; saveMine(); };
  let ok = true;
  if (put.length) (await c.put(put.map(([id, v]) => ({ house_id: id, fav: v[0], been_on: v[1] })))) ? mark(put) : ok = false;
  if (del.length) (await c.del(del.map(([id]) => id))) ? mark(del) : ok = false;
  if (!ok) later();
  return ok;
}
function pushMine() { return inMine(async () => { await mineReady; ownMine(); const c = cloud(); if (c && META.owner) await sendMine(c, META.owner); }); }
function syncMine() {
  return inMine(async () => {
    await mineReady; ownMine();
    const c = cloud(), owner = META.owner; if (!c || !owner) return;
    const rows = await c.list(); if (META.owner !== owner) return;
    if (!Array.isArray(rows)) return later();
    const server = Object.fromEntries(rows.map(r => [r.house_id, [!!r.fav, r.been_on || null]]));
    let changed = false;
    for (const id of new Set([...Object.keys(server), ...Object.keys(META.base), ...MINE.fav, ...Object.keys(MINE.been)])) {
      if (!known(id)) continue;
      const l = valOf(id), b = META.base[id] || NOPE, sv = server[id] || NOPE;
      const f = l[0] !== b[0] ? l[0] : sv[0];
      const d = l[1] === b[1] ? sv[1] : l[1] && sv[1] && !b[1] ? (l[1] < sv[1] ? l[1] : sv[1]) : l[1]; // 양쪽에서 새로 적었으면 더 이른 날
      if (f !== l[0]) { MINE.fav = f ? [...MINE.fav, id] : MINE.fav.filter(x => x !== id); changed = true; }
      if (d !== l[1]) { if (d) MINE.been[id] = d; else delete MINE.been[id]; changed = true; }
      if (server[id]) META.base[id] = sv; else delete META.base[id];
    }
    saveMine(); if (changed) refreshMine();
    await sendMine(c, owner);
  });
}
/* 못 보낸 것이 있으면 조금 뒤에 다시 해 봐요 */
let laterT = 0;
function later() { clearTimeout(laterT); laterT = setTimeout(() => { if (cloud() && document.visibilityState === "visible" && navigator.onLine !== false) syncAll(); }, 20000); }
const syncAll = () => Promise.all([syncMine(), syncMemos()]);
addEventListener("jd-auth", () => { mineReady.then(() => { ownMine(); if (!$("mine").hidden) showMine(); }); ownNotes(); syncAll(); });
/* 로그아웃하기 전에 못 올린 것을 한 번 더 올려 보고, 그래도 남은 개수를 알려 줘요 (account.js 가 물어봐요) */
window.jdBeforeLogout = async () => {
  if (navigator.onLine !== false) await Promise.race([syncAll(), new Promise(ok => setTimeout(ok, 8000))]);
  return unsentMine().length + await unsentNotes().catch(() => 0);
};
/* 오래 켜 두었다가 돌아오면 영업 여부와 날짜를 새로 그려요 */
let drawnAt = Date.now();
const freshen = () => { if (document.visibilityState !== "visible" || Date.now() - drawnAt < 300000 || document.querySelector("dialog[open]")) return; drawnAt = Date.now(); if (!$("finder").hidden) render(); else if (!$("mine").hidden) showMine(); };
document.addEventListener("visibilitychange", freshen); addEventListener("pageshow", e => { if (e.persisted) freshen(); });
const CHIPS = [
  ["open", "오늘 여는 곳", h => status(h)[0] === "open"],
  ["quiet", "조용한 곳", h => h.quiet === "quiet"],
  ["solo", "혼자 좋은 곳", h => h.solo],
  ["park", "주차 가능", h => h.park === "yes"],
  ["cls", "다도 체험·모임", h => h.cls],
  ["fav", "찜한 곳", h => isFav(h.id)]
];
const on = new Set();
const fill = (el, obj) => { const v = el.value; el.innerHTML = `<option value="">${L("전체", "All")}</option>` + Object.entries(obj).map(([k, v]) => `<option value="${k}">${Array.isArray(v) ? v[0] : v}</option>`).join(""); el.value = v; };
const cupIcon = c => `<svg class="ico" viewBox="-15 -13 30 25" aria-hidden="true">${cupShape(c, "#fff", 2.4)}</svg>`;
/* 전국에서는 시·도를, 시·도 안에서는 그 안의 지역을 고름 */
const fillAreas = () => { fill($("fRegion"), cur ? Object.fromEntries(Object.entries(PROV[cur].areas).map(([k, v]) => [k, L(...v)])) : Object.fromEntries(LIVE.map(p => [p.id, provName(p.id)]))); fillKinds(); };
/* 분위기와 차 종류는 지금 보는 곳에 한 곳이라도 있는 보기만 보여 줘요 (예: 서울에는 '차밭'이 없어요) */
function fillKinds() {
  const here = HOUSES.filter(inView), has = key => k => here.some(h => h[key].includes(k));
  fill($("fMood"), Object.fromEntries(Object.entries(MOOD).filter(([k]) => has("mood")(k))));
  fill($("fTea"), Object.fromEntries(Object.entries(TEA).filter(([k]) => has("tea")(k))));
}
const inView = h => !cur || h.prov === cur;

let shown = HOUSES;
function filter() {
  const q = $("q").value.trim().toLowerCase().replace(/\s/g, ""), r = $("fRegion").value, m = $("fMood").value, t = $("fTea").value;
  return HOUSES.filter(h => inView(h) &&
    (!r || (cur ? h.region : h.prov) === r) && (!m || h.mood.includes(m)) && (!t || h.tea.includes(t)) &&
    CHIPS.every(c => !on.has(c[0]) || c[2](h)) &&
    (!q || words[h.id].toLowerCase().replace(/\s/g, "").includes(q)));
}
function card(h, s = status(h), why = "", wide = false, num = 0) {
  return `<button class="card${wide ? " wide" : ""}" data-id="${h.id}">${picture(h, wide)}<div><h2>${num ? `<span class="num">${num}</span>` : ""}${h.name}</h2><p class="where">${whereText(h)}${h.tea.length ? " · " + h.tea.map(t => TEA[t][0]).join(", ") : ""}</p><p class="desc">${h.desc}</p><p class="facts"><span class="${s[0]}">${s[1]}</span><span>${h.quiet === "none" ? L("한적함 정보 부족", "Quietness unknown") : QUIET[h.quiet]}</span><span>${PARK[h.park]}</span>${h.book ? "<span>" + L("예약제", "Booking only") + "</span>" : ""}${isFav(h.id) ? `<span class="mk">♥ ${L("찜", "Saved")}</span>` : ""}${isBeen(h.id) ? `<span class="mk">✓ ${L("다녀옴", "Visited")}</span>` : ""}</p>${why ? `<p class="why">${why}</p>` : ""}</div></button>`;
}
/* 지금 시·도에서 검색 결과가 없으면 다른 시·도에 있는지 알려 줘요 */
function elsewhere() {
  const q = $("q").value.trim().toLowerCase().replace(/\s/g, "");
  if (!cur || !q) return "";
  const by = {};
  for (const h of HOUSES) if (h.prov !== cur && words[h.id].toLowerCase().replace(/\s/g, "").includes(q)) by[h.prov] = (by[h.prov] || 0) + 1;
  const list = Object.entries(by).sort((a, b) => b[1] - a[1]);
  return list.length ? `<p class="else">${L("다른 지역에 있어요:", "Found in other regions:")} ${list.map(([p, n]) => `<button type="button" class="link" data-go="${p}">${provName(p)} ${L(n + "곳", n, n + "家", n + "軒")}</button>`).join(" ")}</p>` : "";
}
$("list").addEventListener("click", e => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  const qv = $("q").value; history.pushState(null, "", "#" + b.dataset.go); route(); $("q").value = qv; render(true);
});
function render(fit) {
  shown = filter().sort(openFirst); // 오늘 여는 곳부터
  const any = $("q").value || $("fRegion").value || $("fMood").value || $("fTea").value || on.size;
  $("count").textContent = any ? L(`조건에 맞는 찻집 ${shown.length}곳`, `${shown.length} ${shown.length === 1 ? "teahouse matches" : "teahouses match"}`, `符合条件的茶馆 ${shown.length} 家`, `条件に合う茶房 ${shown.length} 軒`) : L(`찻집 ${shown.length}곳`, `${shown.length} teahouses`, `茶馆 ${shown.length} 家`, `茶房 ${shown.length} 軒`);
  $("reset").hidden = !any;
  $("list").innerHTML = shown.length ? shown.map(h => `<li>${card(h)}</li>`).join("")
    : `<li class="empty"><h2>${L("맞는 찻집이 없어요", "No teahouses match")}</h2><p>${L("조건을 하나 빼거나 지역을 넓혀 보세요.", "Try removing a filter or choosing a wider area.")}</p>${elsewhere()}</li>`;
  if (fit) cur && any && shown.length ? fitTo(shown) : view = { ...FULL };
  drawPins();
}
$("filters").addEventListener("submit", e => e.preventDefault());
$("filters").addEventListener("input", () => render(true));
$("chips").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k);
  b.setAttribute("aria-pressed", on.has(k)); render(true);
});
function clearAll() {
  $("filters").reset(); on.clear();
  document.querySelectorAll("#chips button").forEach(b => b.setAttribute("aria-pressed", false));
}
$("reset").addEventListener("click", () => { clearAll(); render(true); });

/* ---------- 지도 ----------
   좌표는 (경도-126)×10000×K, 6000-(위도-33)×10000. K는 시·도마다 다르고 전국 지도는 .81 */
let K = .81;
const px = (lng, k = K) => (lng - 126) * 1e4 * k, py = lat => 6000 - (lat - 33) * 1e4;
const path = (s, k = K) => "M" + s.split(" ").map(p => { const [a, b] = p.split(","); return (a * k).toFixed(0) + " " + (6000 - b); }).join("L") + "Z";
const shapeOf = (code, k = K) => SHAPE[code].split("|").map(r => path(r, k)).join("");
const jejuLand = path(COAST, .835) + path(UDO, .835);
const JEJU = { x: 1130, y: 130, w: 7120, h: 4200 };
const hx = px(126.5292, .835), hy = py(33.3617);
/* 시·도 전체가 보이는 범위. 전국은 모든 시·도 */
function frameOf(id, k) {
  if (id === "jeju") return { ...JEJU };
  /* 멀리 떨어진 작은 섬(울릉도 등)은 빼고 큰 땅에 맞춤 */
  const rings = (id ? SHAPE[PROV[id].code] : Object.values(SHAPE).join("|")).split("|").map(r => r.split(" ").map(p => p.split(",").map(Number)));
  const area = r => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  /* box: [서쪽 경도, 남쪽 위도, 동쪽 경도, 북쪽 위도] 가 있으면 그 안의 땅만 맞춤 (인천의 먼 섬들) */
  const b = id && PROV[id].box, inBox = r => !b || r.some(([x, y]) => x >= (b[0] - 126) * 1e4 && x <= (b[2] - 126) * 1e4 && y >= (b[1] - 33) * 1e4 && y <= (b[3] - 33) * 1e4);
  const big = Math.max(...rings.map(area)), pts = rings.filter(r => !id || (area(r) > big * .02 && inBox(r))).flat();
  const xs = pts.map(p => p[0] * k), ys = pts.map(p => 6000 - p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = id ? .08 : .03, w0 = (x1 - x0) * (1 + pad * 2), h0 = (y1 - y0) * (1 + pad * 2), ratio = id ? 1.45 : .9;
  const w = Math.max(w0, h0 * ratio), h = w / ratio;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}
let FULL = frameOf(null, K);
let view = { ...FULL }, hot = null;
const map = $("map");
let landPath = null;
const isLand = (x, y) => landPath.isPointInFill(new DOMPoint(x, y)); // 지명이 바다로 나가지 않게

const mound = ([name, lat, lng, size, kind]) => {
  const x = px(lng), y = py(lat), a = size;
  if (kind === "crown") return `<path d="M${x - a} ${y + a * .4}L${x - a * .62} ${y - a * .3}L${x - a * .36} ${y - a * .12}L${x - a * .1} ${y - a * .38}L${x + a * .16} ${y - a * .14}L${x + a * .42} ${y - a * .36}L${x + a * .66} ${y - a * .2}L${x + a} ${y + a * .4}Z" fill="#65776f"/>`;
  if (kind === "dome") return `<path d="M${x - a} ${y + a * .4}C${x - a * .8} ${y - a * .7} ${x - a * .3} ${y - a} ${x} ${y - a}S${x + a * .8} ${y - a * .7} ${x + a} ${y + a * .4}Z" fill="#65776f"/><path d="M${x + a * .2} ${y - a * .96}C${x + a * .75} ${y - a * .7} ${x + a * .85} ${y - a * .3} ${x + a} ${y + a * .4}H${x + a * .3}C${x + a * .6} ${y - a * .1} ${x + a * .4} ${y - a * .6} ${x + a * .2} ${y - a * .96}Z" fill="#4f615a"/>`;
  return `<path d="M${x - a} ${y + a * .35}C${x - a * .55} ${y + a * .2} ${x - a * .4} ${y - a * .38} ${x - a * .24} ${y - a * .42}Q${x} ${y - a * .2} ${x + a * .24} ${y - a * .42}C${x + a * .4} ${y - a * .38} ${x + a * .55} ${y + a * .2} ${x + a} ${y + a * .35}Z" fill="#8a9b91"/><path d="M${x + a * .24} ${y - a * .42}C${x + a * .4} ${y - a * .38} ${x + a * .55} ${y + a * .2} ${x + a} ${y + a * .35}H${x + a * .2}C${x + a * .42} ${y + a * .05} ${x + a * .2} ${y - a * .15} ${x + a * .24} ${y - a * .42}Z" fill="#6f8278"/>`;
};
const wave = (x, y, s) => `<path d="M${x} ${y}q${45 * s}-${38 * s} ${90 * s} 0t${90 * s} 0t${90 * s} 0" fill="none" stroke="#7d9aa0" stroke-width="13" stroke-linecap="round" opacity=".55"/>`;
const halla = fill => `<path d="M${hx - 640} ${hy + 190}C${hx - 330} ${hy + 130} ${hx - 210} ${hy - 170} ${hx - 90} ${hy - 215}Q${hx} ${hy - 165} ${hx + 90} ${hy - 215}C${hx + 220} ${hy - 150} ${hx + 340} ${hy + 130} ${hx + 640} ${hy + 190}Z" fill="${fill}"/>`;
/* 제주 그림 지도 (해안선, 파도, 한라산, 오름) */
const jejuArt = () => `<defs><radialGradient id="wash"><stop offset="0" stop-color="#74857d"/><stop offset=".4" stop-color="#a9b7ac"/><stop offset=".75" stop-color="#d3dbd0"/><stop offset="1" stop-color="#e9ece4" stop-opacity="0"/></radialGradient><clipPath id="isl"><path d="${jejuLand}"/></clipPath></defs>
<path d="${jejuLand}" fill="none" stroke="#3a5761" stroke-width="420" stroke-linejoin="round" opacity=".5"/><path d="${jejuLand}" fill="none" stroke="#45646d" stroke-width="230" stroke-linejoin="round" opacity=".7"/><path d="${jejuLand}" fill="none" stroke="#5f8088" stroke-width="80" stroke-linejoin="round" opacity=".8"/>
${[[1500, 1100, 1.1], [2250, 700, .9], [4300, 430, 1], [6900, 480, .8], [7350, 3000, 1.1], [6300, 3550, 1], [4700, 3950, 1.1], [3300, 3800, .9], [1300, 3700, 1]].map(w => wave(...w)).join("")}
<path d="${jejuLand}" fill="#1c2f37" opacity=".35" transform="translate(22 40)"/><path id="land" d="${jejuLand}" fill="#e9ece4"/><g clip-path="url(#isl)"><ellipse cx="${hx}" cy="${hy}" rx="2500" ry="1150" fill="url(#wash)"/>
<path d="M${hx - 980} ${hy + 250}C${hx - 620} ${hy + 190} ${hx - 440} ${hy + 30} ${hx - 300} ${hy - 20}S${hx + 120} ${hy + 60} ${hx + 420} ${hy - 10}S${hx + 700} ${hy + 200} ${hx + 980} ${hy + 250}Z" fill="#82938a" opacity=".75"/>
${halla("#4f5f5d")}<path d="M${hx + 90} ${hy - 215}C${hx + 220} ${hy - 150} ${hx + 340} ${hy + 130} ${hx + 640} ${hy + 190}H${hx + 60}C${hx + 190} ${hy + 60} ${hx + 60} ${hy - 80} ${hx + 90} ${hy - 215}Z" fill="#384644"/><path d="M${hx - 90} ${hy - 215}Q${hx} ${hy - 165} ${hx + 90} ${hy - 215}L${hx + 130} ${hy - 150}L${hx + 70} ${hy - 120}L${hx + 20} ${hy - 145}L${hx - 50} ${hy - 105}L${hx - 130} ${hy - 150}Z" fill="#f3f4ef"/></g>
${OREUM.map(mound).join("")}<g id="names"></g><g id="pins"></g>`;
/* 큰 도를 먼저 그리고 그 안의 시를 위에 그림 (경기 안의 서울, 전남 안의 광주) */
const drawOrder = [...PROVS].sort((a, b) => b.code - a.code);
/* 시·도 지도: 이웃 시·도는 어둡게, 고른 곳은 밝게, 구 경계는 가는 선 */
function provArt(p) {
  const land = shapeOf(p.code), s = FULL.w / 7120;
  const others = drawOrder.filter(o => o !== p).map(o => `<path d="${shapeOf(o.code)}"/>`).join("");
  const lines = (DISTRICTS[p.code] || []).filter(d => d[3]).map(d => d[3].split("|").map(r => path(r)).join("")).join("");
  return `<g fill="#304c56" stroke="#4f6e77" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round">${others}</g>
<path d="${land}" fill="#1c2f37" opacity=".35" transform="translate(${22 * s} ${40 * s})"/><path id="land" d="${land}" fill="#e9ece4" stroke="#9fb0ab" stroke-width="2" vector-effect="non-scaling-stroke"/><clipPath id="isl"><path d="${land}"/></clipPath>
<path clip-path="url(#isl)" d="${(RIVERS[p.code] || []).map(r => path(r).slice(0, -1)).join("")}" fill="none" stroke="#a7bec1" stroke-width="${85 * K / .8}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${lines}" fill="none" stroke="#c3ccc4" stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><g id="names"></g><g id="pins"></g>`;
}
/* 전국 지도: 찻집이 있는 시·도만 밝게, 누르면 그 시·도로 */
const nationArt = () => drawOrder.map(p => { const live = LIVE.includes(p);
  return `<g class="prov${live ? " live" : ""}" data-p="${p.id}"${live ? ` tabindex="0" role="button"` : ""}><path d="${shapeOf(p.code)}" fill="${live ? "#e9ece4" : "#4a6871"}" stroke="${live ? "#9fb0ab" : "#6b8890"}" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>`; }).join("") + `<g id="names"></g><g id="pins"></g>`;
function drawBase() {
  K = cur ? PROV[cur].K : .81; FULL = frameOf(cur, K); view = { ...FULL };
  map.innerHTML = cur === "jeju" ? jejuArt() : cur ? provArt(PROV[cur]) : nationArt();
  landPath = $("land");
  map.classList.toggle("nation", !cur); $("finder").classList.toggle("all", !cur);
  $("zoomBox").hidden = !cur; $("legend").hidden = !cur; $("soon").textContent = "";
  map.setAttribute("aria-label", cur ? L(`${provName(cur)} 찻집 지도. 표시를 누르면 찻집 정보가 열립니다.`, `Map of ${provName(cur)} teahouses. Select a marker to open its details.`, `${provName(cur)}茶馆地图。点击标记可查看茶馆信息。`, `${provName(cur)}の茶房マップ。マーカーを押すと茶房の情報が開きます。`)
    : L("전국 지도. 찻집이 있는 시·도를 누르면 그 지역 지도가 열립니다.", "Map of Korea. Select a highlighted region to open its map."));
}

function scale() { // 화면 1px이 지도 좌표로 얼마인지
  const b = map.getBoundingClientRect();
  return b.width ? Math.max(view.w / b.width, view.h / b.height) : 8;
}
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const wide = s => L(1, .56, 1, 1) * s.length; // 한글 한 글자 너비를 1로 본 글 길이
const placeName = s => L(s, P().PLACES[s] || EN.PLACES[s] || s);
/* 전국 지도의 시·도 이름과 찻집 수 */
function drawNation() {
  map.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
  const u0 = scale(), taken = [];
  const u = map.clientWidth && map.clientWidth < 520 ? u0 * .8 : u0; // 좁은 화면에서는 이름표를 조금 작게
  const out = b => b[0] < view.x || b[2] > view.x + view.w || b[1] < view.y || b[3] > view.y + view.h;
  const hit = b => out(b) || taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
  /* 작은 광역시부터 제자리에 놓고, 큰 도는 겹치지 않는 자리로 비켜 놓음 (옮기면 가는 선으로 이어 줌) */
  const SMALL = ["seoul", "incheon", "daejeon", "sejong", "daegu", "ulsan", "busan"];
  const order = [...LIVE].sort((a, b) => (SMALL.includes(b.id) - SMALL.includes(a.id)));
  const live = order.map(p => {
    const x = px(p.at[1]), y = py(p.at[0]), n = HOUSES.filter(h => h.prov === p.id).length;
    const text = `${provName(p.id)} ${n}`, w = (wide(text) * 14 + 32) * u, h = 28 * u;
    const steps = [];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) steps.push([i * h * .5, j * h * .5]);
    steps.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    let b;
    for (const [dx, dy] of steps) { b = [x + dx - w / 2, y + dy - h / 2, x + dx + w / 2, y + dy + h / 2]; if (!hit(b)) break; }
    taken.push(b);
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, moved = Math.hypot(cx - x, cy - y) > 1;
    return `<g class="tag" data-p="${p.id}" aria-hidden="true">${moved ? `<line x1="${x}" y1="${y}" x2="${cx}" y2="${cy}" stroke="#213740" stroke-width="${2 * u}"/><circle cx="${x}" cy="${y}" r="${3.5 * u}" fill="#213740"/>` : ""}<rect x="${b[0]}" y="${b[1]}" width="${w}" height="${h}" rx="${h / 2}" fill="#213740"/><g transform="translate(${b[0] + 15 * u} ${cy}) scale(${u * .75})">${cupShape("#e0ab35", "#fff", 2.4)}</g><text x="${b[0] + 28 * u}" y="${cy + 5 * u}" font-size="${14 * u}" font-weight="600" fill="#fff">${text}</text></g>`;
  });
  /* 선이 다른 이름표 위로 지나가지 않게 이름표를 선 뒤에 한 번 더 그림 */
  const lines = live.map(t => (t.match(/<line[^>]*\/><circle[^>]*\/>/) || [""])[0]).join(""), boxes = live.map(t => t.replace(/<line[^>]*\/><circle[^>]*\/>/, ""));
  const rest = PROVS.filter(p => !LIVE.includes(p)).map(p => {
    const x = px(p.at[1]), y = py(p.at[0]);
    const w = wide(provName(p.id)) * 13 * u, b = [x - w / 2, y - 12 * u, x + w / 2, y + 4 * u];
    if (hit(b)) return "";
    taken.push(b);
    return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${13 * u}" fill="#c9d6d3" pointer-events="none">${provName(p.id)}</text>`;
  });
  const tags = `<g pointer-events="none">${lines}</g>` + boxes.join("") + rest.join("");
  $("names").innerHTML = ""; $("pins").innerHTML = tags; pins = [];
  map.querySelectorAll(".prov.live").forEach(g => g.setAttribute("aria-label", L(`${provName(g.dataset.p)} 찻집 ${HOUSES.filter(h => h.prov === g.dataset.p).length}곳 보기`, `See ${provName(g.dataset.p)} teahouses`, `查看${provName(g.dataset.p)}的茶馆`, `${provName(g.dataset.p)}の茶房を見る`)));
}
function drawPins() {
  if (!cur) return drawNation();
  map.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
  const u = scale(), groups = [], close = view.w < FULL.w * .59;
  for (const h of shown) {
    const x = px(h.lng), y = py(h.lat);
    const g = groups.find(g => Math.hypot(g.x - x, g.y - y) < 29 * u);
    if (g && view.w > 260) { g.list.push(h); g.x = g.list.reduce((a, i) => a + px(i.lng), 0) / g.list.length; g.y = g.list.reduce((a, i) => a + py(i.lat), 0) / g.list.length; }
    else groups.push({ x, y, list: [h] });
  }

  /* 글자 자리 잡기: 이미 놓인 찻잔이나 글자와 겹치지 않는 곳만 사용 */
  const taken = groups.map(g => { const r = (g.list.length > 1 ? 20 : 14) * u; return [g.x - r, g.y - r * 1.2, g.x + r, g.y + r]; });
  const hit = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);

  const labels = groups.map(g => { // 찻집 이름은 오른쪽, 왼쪽, 아래, 위 순서로
    const h = g.list[0], isHot = h.id === hot;
    if (g.list.length > 1 || !(close || isHot)) return "";
    const w = wide(h.name) * 15 * u;
    const box = s => [s[0] + s[3], s[1] - 13 * u, s[0] + s[3] + w, s[1] + 4 * u];
    const spots = [[g.x + 18 * u, g.y + 5 * u, "start", 0], [g.x - 18 * u, g.y + 5 * u, "end", -w], [g.x, g.y + 30 * u, "middle", -w / 2], [g.x, g.y - 23 * u, "middle", -w / 2]];
    const inside = s => box(s)[0] > view.x && box(s)[2] < view.x + view.w;
    const s = spots.find(s => inside(s) && !hit(box(s))) || (isHot && (spots.find(inside) || spots[0]));
    if (!s) return "";
    taken.push(box(s));
    return `<text x="${s[0]}" y="${s[1]}" text-anchor="${s[2]}" font-size="${15 * u}" font-weight="600" fill="#1c2527" stroke="#f3f4ef" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round" pointer-events="none">${esc(h.name)}</text>`;
  }).join("");

  const place = (text, x, y0, size, color, shifts = [0], onLand = false) => {
    const w = wide(text) * size * .52 * u, box = y => [x - w, y - size * .9 * u, x + w, y + size * .3 * u];
    const d = shifts.find(d => { const b = box(y0 + d * u); return !hit(b) && (!onLand || (isLand(b[0], b[1]) && isLand(b[2], b[1]) && isLand(b[0], b[3]) && isLand(b[2], b[3]))); });
    if (d === undefined) return "";
    taken.push(box(y0 + d * u));
    return `<text x="${x}" y="${y0 + d * u}" text-anchor="middle" font-size="${size * u}" fill="${color}" font-family="Gowun Batang,Batang,serif"${color === "#566860" ? ` stroke="#e9ece4" stroke-width="${4 * u}" stroke-linejoin="round" paint-order="stroke"` : ""}>${text}</text>`;
  };
  $("names").innerHTML = cur === "jeju" ? place(placeName("한라산"), hx, hy + 250 + 13 * u, 15, "#26312f")
    + TOWNS.map(t => place(placeName(t[0]), px(t[2]), py(t[1]), 14, "#43514e", [0, 32, -26], true)).join("")
    + (view.w < FULL.w * .73 ? OREUM.map(o => place(placeName(o[0]), px(o[2]), py(o[1]) + o[3] * .4 + 14 * u, 13, o[0] === "성산일출봉" ? "#dfe8e4" : "#566860")).join("") : "")
    : (() => { // 구가 있는 시(전주시덕진구 등)는 시 이름 하나만
      const seen = new Set();
      return (DISTRICTS[PROV[cur].code] || []).filter(d => d[0]).map(d => {
        const ko = d[0].replace(/^(.+?시).+구$/, "$1"), en = /[- ]/.test(d[1]) ? d[1].replace(/[- ](si|gun|gu)\b.*$/i, "") : d[1].replace(/^([A-Z][a-z]+?)(si|gun)([a-z]*gu)?$/, "$1");
        if (seen.has(ko)) return ""; seen.add(ko);
        const loc = P().DIST?.[cur + ":" + ko] ?? P().DIST?.[ko] ?? en; // 중국어·일본어 이름표
        return place(L(ko, en, loc, loc), d[2][0] * K, 6000 - d[2][1], 13, "#6a7a76", [0, 22, -20], true);
      }).join("");
    })();

  $("pins").innerHTML = groups.map((g, i) => {
    const many = g.list.length > 1, h = g.list[0], isHot = g.list.some(a => a.id === hot);
    const z = (many ? 1.45 : 1) * (isHot ? 1.25 : 1) * u, line = isHot ? "#e0ab35" : "#fff";
    const name = g.list.map(a => a.name).join(", ");
    return `<g class="pin" data-i="${i}" tabindex="0" role="button" aria-label="${esc(name)}${many ? L(` ${g.list.length}곳, 확대`, `. ${g.list.length} teahouses, zoom in`, `，${g.list.length} 家茶馆，放大`, `、茶房 ${g.list.length} 軒、拡大`) : ""}"><title>${esc(name)}</title>
      <circle cx="${g.x}" cy="${g.y}" r="${22 * u}" fill="transparent"/>
      <ellipse cx="${g.x}" cy="${g.y + 11 * z}" rx="${11 * z}" ry="${3 * z}" fill="#16242a" opacity=".3"/>
      <g class="ring" transform="translate(${g.x} ${g.y}) scale(${z})">${cupShape(many ? "#22363e" : colorOf(h), line, 2.6)}${many ? "" : `<path d="M-3-12q-3-3 0-6M3-12q-3-3 0-6" fill="none" stroke="#53645f" stroke-width="1.5" stroke-linecap="round"/>`}</g>
      ${many ? `<text x="${g.x}" y="${g.y + 5 * u}" text-anchor="middle" font-size="${14 * u}" font-weight="600" fill="#fff">${g.list.length}</text>` : ""}</g>`;
  }).join("") + labels;
  pins = groups;
}
let pins = [];
function setView(cx, cy, w) {
  w = Math.min(FULL.w, Math.max(220, w));
  const h = w * FULL.h / FULL.w;
  view = { w, h, x: Math.min(FULL.x + FULL.w - w, Math.max(FULL.x, cx - w / 2)), y: Math.min(FULL.y + FULL.h - h, Math.max(FULL.y, cy - h / 2)) };
}
function fitTo(list) {
  const xs = list.map(h => px(h.lng)), ys = list.map(h => py(h.lat));
  const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
  setView((a + b) / 2, (c + d) / 2, Math.max((b - a) * 1.5, (d - c) * 1.5 * FULL.w / FULL.h, 1300));
}
function zoom(f, cx = view.x + view.w / 2, cy = view.y + view.h / 2) { setView(cx, cy, view.w * f); drawPins(); }
$("zoomIn").onclick = () => zoom(.6);
$("zoomOut").onclick = () => zoom(1 / .6);
$("zoomAll").onclick = () => { view = { ...FULL }; drawPins(); };

function tapPin(g) {
  if (g.list.length === 1) return openDetail(g.list[0].id);
  const xs = g.list.map(h => px(h.lng)), ys = g.list.map(h => py(h.lat));
  const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * FULL.w / FULL.h);
  setView((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.min(view.w * .6, span * 1.8));
  drawPins();
}
/* 전국 지도에서 시·도 누르기 */
function tapProv(id) {
  if (LIVE.includes(PROV[id])) { location.hash = "#" + id; return; }
  $("soon").textContent = L(`${provName(id)}은(는) 아직 준비 중이에요. 지금은 ${LIVE.map(p => provName(p.id)).join(", ")}의 찻집을 볼 수 있어요.`, `${provName(id)} is coming soon. For now you can see teahouses in ${LIVE.map(p => provName(p.id)).join(" and ")}.`, `${provName(id)}即将上线。目前可以查看${LIVE.map(p => provName(p.id)).join("、")}的茶馆。`, `${provName(id)}は準備中です。今は${LIVE.map(p => provName(p.id)).join("、")}の茶房を見られます。`);
}
let drag = null, moved = false;
map.addEventListener("pointerdown", e => { if (cur) drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; moved = false; });
addEventListener("pointermove", e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 6) return;
  moved = true; map.classList.add("drag");
  const u = scale();
  setView(drag.vx - dx * u + view.w / 2, drag.vy - dy * u + view.h / 2, view.w); drawPins();
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { drag = null; map.classList.remove("drag"); });
map.addEventListener("click", e => {
  if (!cur) { const p = e.target.closest("[data-p]"); if (p) tapProv(p.dataset.p); return; }
  const p = e.target.closest(".pin"); if (p && !moved) tapPin(pins[p.dataset.i]);
});
map.addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const p = e.target.closest(".pin"), v = e.target.closest(".prov.live");
  if (p) { e.preventDefault(); tapPin(pins[p.dataset.i]); } else if (v) { e.preventDefault(); tapProv(v.dataset.p); }
});
map.addEventListener("dblclick", e => { if (cur && !e.target.closest(".pin")) zoom(.6); });
const sizeWatch = new ResizeObserver(() => drawPins()); sizeWatch.observe(map);

/* 목록에 올리면 지도에 표시 */
function setHot(id) { if (hot !== id) { hot = id; if (cur) drawPins(); } }
$("list").addEventListener("pointerover", e => setHot(e.target.closest(".card")?.dataset.id || null));
$("list").addEventListener("pointerleave", () => setHot(null));
$("list").addEventListener("focusin", e => setHot(e.target.closest(".card")?.dataset.id || null));

/* ---------- 오늘 영업 확인 ----------
   우리 자료는 평소 시간이라, 그날 바뀐 시간은 지도 서비스의 그 찻집 화면에서 보게 합니다. */
/* 공휴일과 대체공휴일 (2027년 월력요항). 해마다 다음 해 날짜를 더해 주세요. */
const HOLIDAYS = new Set(["2027-01-01", "2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09", "2027-03-01", "2027-05-01", "2027-05-03", "2027-05-05", "2027-05-13", "2027-06-06", "2027-07-17", "2027-07-19", "2027-08-15", "2027-08-16", "2027-09-14", "2027-09-15", "2027-09-16", "2027-10-03", "2027-10-04", "2027-10-09", "2027-10-11", "2027-12-25", "2027-12-27"]);
/* 지도에서 찾을 말: 광역시는 "서울 종로구 이름", 시·군은 "군산시 이름" */
function findText(h) {
  const [a, b] = h.ko.addr.split(" "), city = a === "전남광주" ? "광주" : a;
  return (/구$/.test(b) ? `${city} ${b}` : /[시군]$/.test(b) ? b : city) + " " + h.ko.name;
}
function liveCheck(h) {
  const q = encodeURIComponent(findText(h)), kakao = h.src.find(x => x[1].startsWith("https://place.map.kakao.com/"))?.[1];
  const link = (url, name) => `<a class="btn" target="_blank" rel="noopener" href="${url}">${name}</a>`;
  const K = link(kakao || `https://map.kakao.com/?q=${q}`, L("카카오맵", "KakaoMap")), N = link(`https://map.naver.com/p/search/${q}`, L("네이버", "Naver", "Naver", "Naver")), G = link(`https://www.google.com/maps/search/?api=1&query=${q}`, L("구글", "Google", "Google", "Google"));
  const holiday = HOLIDAYS.has(now().date) ? `<p class="holiday">${L("오늘은 공휴일이라 쉬거나 시간이 다를 수 있어요.", "Today is a public holiday in Korea, so it may be closed or keep different hours.", "今天是韩国的公休日，可能休息或调整营业时间。", "今日は韓国の祝日のため、休業や時間変更の場合があります。")}</p>` : "";
  return `<div class="live"><dt>${L("오늘 영업 확인하기", "Check today's hours", "查看今天的营业时间", "今日の営業を確認")}</dt><dd>${holiday}<p class="links">${kakao ? K + N + G : N + G + K}</p><small>${L("갑자기 쉬거나 시간이 바뀐 날은 여기에 먼저 나오기도 해요. 안 나오면 전화로 물어보세요.", "Sudden closures and changed hours often show up here first. If not, please call.", "临时休息或时间变动有时会先显示在这里。如果没有，请打电话询问。", "急な休業や時間変更は、ここに先に出ることがあります。出ていなければ電話で確認してください。")}</small></dd></div>`;
}

/* ---------- 상세 ---------- */
const dlg = $("detail");
function openDetail(id) {
  const h = HOUSES.find(x => x.id === id), s = status(h), q = encodeURIComponent(PROV[h.prov].ko + " " + h.ko.name);
  const row = (a, b, c) => `<div><dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ""}</dd></div>`;
  const ex = h.except ? Object.entries(h.except).map(([d, t]) => L(`${DAY[d]}요일은 ${t[0]}~${t[1]}`, `${EN.DAY[d]}s ${t[0]}–${t[1]}`, `${P().DAY[d]} ${t[0]}–${t[1]}`, `${P().DAY[d]}は ${t[0]}–${t[1]}`)).join(", ") + ". " : "";
  dlg.innerHTML = `<div class="shutbar"><button class="close" id="dClose">${L("닫기", "Close")}</button></div><div class="hero">${picture(h, true)}</div><div class="body">
    <h2 id="dName">${h.name}${L("", `<small lang="ko">${h.ko.name}</small>`)}</h2><p class="where">${provName(h.prov)} · ${areaName(h)} · ${h.mood.map(m => MOOD[m]).join(", ")}</p><p class="lead">${h.desc}</p>
    <div class="marks">${markBtns(h.id)}</div>
    <dl>${row(L("오늘", "Today"), `<span class="${s[0]}">${s[1]}</span>`, s[0] === "ask" ? L("오늘 여는지 자료마다 달라요. 전화로 확인하고 가세요.", "Sources disagree about today. Please call before you go.") : L("평소 영업시간 기준", "Based on usual hours", "根据平时的营业时间", "通常の営業時間による"))}
    ${liveCheck(h)}
    ${row(L("영업시간", "Hours"), h.hours.join(L("~", "–")), ex + (h.hoursNote || ""))}
    ${row(L("쉬는 날", "Days off"), closedText(h))}
    ${row(L("주차", "Parking"), PARK[h.park], h.parkNote)}
    ${row(L("한적한 정도", "How quiet"), QUIET[h.quiet], h.quietNote)}
    ${h.solo ? row(L("혼자 가기", "Going solo"), L("좋아요", "Good choice"), h.solo) : ""}
    ${h.cls ? row(L("체험·모임", "Classes"), L("있어요", "Available"), h.cls) : ""}
    ${row(L("차와 다식", "Menu"), h.menu.join("<br>"))}
    ${h.book ? row(L("예약", "Booking"), L("미리 예약하세요", "Please book ahead")) : ""}
    ${row(L("주소", "Address"), h.addr, L("", `<span lang="ko">${h.ko.addr}</span>`) + (h.approx ? L("", "<br>") + L("지도 표시는 길 이름 기준의 대략적인 위치예요.", "The map marker is approximate, based on the street name.") : ""))}
    ${h.tel ? row(L("전화", "Phone"), `<a href="tel:${h.tel}">${h.tel}</a>`) : ""}</dl>
    <p class="srcs">${L("정보 출처", "Sources")}: ${h.src.map(x => `<a target="_blank" rel="noopener" href="${x[1]}">${L(x[0], P().SOURCES[x[0]] || EN.SOURCES[x[0]] || x[0])}</a>`).join(", ")} (${L(checkedOf(h) + " 확인", "checked " + checkedOf(h), checkedOf(h) + " 确认", checkedOf(h) + " 確認")})</p></div>
    <div class="go dock">${h.tel ? `<a class="btn main" href="tel:${h.tel}">${L("전화하기", "Call")}</a>` : ""}<a class="btn" target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">${L("네이버 지도", "Naver Map")}</a><a class="btn" target="_blank" rel="noopener" href="https://map.kakao.com/?q=${q}">${L("카카오맵", "KakaoMap")}</a></div>`;
  dlg.showModal(); dlg.scrollTop = 0;
  $("dClose").onclick = () => dlg.close();
}
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
function markBtns(id, memo = false) {
  return `<button type="button" class="mark" data-mark="fav" data-id="${id}" aria-pressed="${isFav(id)}">${isFav(id) ? "♥ " + L("찜했어요", "Saved") : "♡ " + L("찜하기", "Save")}</button>` +
    (memo && (isBeen(id) || memoDates[id]?.length) ? memoBtn(id) : "") +
    `<button type="button" class="mark" data-mark="been" data-id="${id}" aria-pressed="${isBeen(id)}">${isBeen(id) ? "✓ " + L("다녀왔어요", "Visited") + `<small>${dateText(MINE.been[id])}</small>` : L("다녀왔어요", "I've been")}</button>`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-mark]"); if (b) { e.stopPropagation(); toggleMine(b.dataset.mark, b.dataset.id); } }, true);
/* 찜이나 다녀왔어요를 바꾸면 보이는 곳을 모두 새로 그림 */
function refreshMine(id) {
  new Set([...document.querySelectorAll(`.marks [data-id="${id}"]`)].map(b => b.parentNode)).forEach(m => m.innerHTML = markBtns(id, m.dataset.memo === "1"));
  if (!$("mine").hidden) showMine(); else if (!$("finder").hidden) render();
  navMine();
}
const navMine = () => { const n = new Set([...MINE.fav, ...Object.keys(MINE.been)]).size; $("navMine").innerHTML = L("내 찻집", "My list") + (n ? ` <span class="ncount">${n}</span>` : ""); };

/* ---------- 내 찻집 화면 (#mine) ---------- */
function mineCard(h, sub, memo = false) {
  return `<li class="mrow"><button class="card" data-id="${h.id}">${picture(h)}<div><h2>${h.name}</h2><p class="where">${provName(h.prov)} · ${areaName(h)}</p>${sub ? `<p class="why">${sub}</p>` : ""}</div></button><div class="marks"${memo ? ' data-memo="1"' : ""}>${markBtns(h.id, memo)}</div></li>`;
}
/* 지금 보이는 기록이 누구 것인지 알려 주는 줄: 로그인했으면 아이디, 아니면 이 기기의 기록이라고 알리고 로그인·지우기 단추를 보여 줘요 */
function whoLine() {
  const box = $("mWho"), c = window.jdCloud, id = c?.id(), any = MINE.fav.length || Object.keys(MINE.been).length || Object.keys(memoDates).length;
  if (!c || !id && !any && !c.lapsed()) { box.hidden = true; return; }
  box.hidden = false;
  if (id) { box.textContent = L(`${id}님으로 로그인했어요. 기록은 아이디에 저장돼요.`, `Logged in as ${id}. Your records are saved to your ID.`, `已登录：${id}。记录会保存到你的账号。`, `${id} さんでログイン中です。記録はIDに保存されます。`); return; }
  box.innerHTML = `<span>${any ? L("로그인하지 않았어요. 아래는 로그인 없이 이 기기에 저장한 기록이에요.", "You're not logged in. These records are saved on this device only.", "你尚未登录。以下是未登录时保存在这台设备上的记录。", "ログインしていません。下はログインせずにこの端末に保存した記録です。") : L("로그인이 풀려서 기록을 숨겼어요. 다시 로그인하면 보여요.", "You were logged out, so your records are hidden. Log in to see them.", "登录已失效，记录已隐藏。重新登录后即可看到。", "ログインが切れたため記録を隠しました。もう一度ログインすると見られます。")}</span>
    <button type="button" class="btn" id="wLogin">${L("로그인", "Log in", "登录", "ログイン")}</button>${any ? `<button type="button" class="btn" id="wClear">${L("이 기기에서 지우기", "Erase from this device", "从这台设备删除", "この端末から消す")}</button>` : ""}`;
  $("wLogin").onclick = () => c.login();
  if (any) $("wClear").onclick = () => {
    box.innerHTML = `<span>${L("이 기기에 있는 찜, 다녀왔어요, 메모와 사진을 모두 지울까요? 아이디에 저장된 기록은 지워지지 않아요. 아이디에 저장하지 않은 것은 되돌릴 수 없어요.", "Erase the saved teahouses, visits, notes and photos on this device? Records saved to an ID are not affected. Anything not saved to an ID cannot be recovered.", "要删除这台设备上的收藏、去过、笔记和照片吗？已保存到账号的记录不受影响，未保存到账号的内容无法恢复。", "この端末の保存、訪問、メモと写真をすべて消しますか？IDに保存した記録は消えません。IDに保存していないものは元に戻せません。")}</span><button type="button" class="btn danger" id="wYes">${L("지우기", "Erase", "删除", "消す")}</button><button type="button" class="btn" id="wNo">${L("그만두기", "Cancel", "取消", "やめる")}</button>`;
    $("wNo").onclick = whoLine; $("wNo").focus();
    $("wYes").onclick = async () => {
      if (curOwner()) return whoLine(); // 그사이 다른 탭에서 로그인했어요
      putMine(null); META.base = {}; saveMine(); try { localStorage.removeItem("mineShot"); localStorage.removeItem("mine"); } catch {}
      for (const r of await memoAll()) if (r.entries.some(e => !e.owner)) await memoEdit(r.id, row => { row.entries = row.entries.filter(e => e.owner); });
      for (const k of [...draftKeys]) if (k.startsWith("draft:-:")) { draftKeys.delete(k); await kv.del(k).catch(() => {}); }
      refreshMine(); $("mMsg").textContent = L("이 기기의 기록을 지웠어요.", "Records on this device were erased.", "已删除这台设备上的记录。", "この端末の記録を消しました。");
    };
  };
}
function showMine() {
  whoLine();
  const by = id => HOUSES.find(h => h.id === id);
  const fav = MINE.fav.map(by), been = Object.entries(MINE.been).sort((a, b) => b[1] < a[1] ? -1 : 1).map(([id, d]) => [by(id), d]);
  for (const id in memoDates) if (memoDates[id].length && !isBeen(id) && known(id)) been.push([by(id), null]); // 메모만 남은 곳도 보여 줘요
  const q = $("mQ").value.trim().toLowerCase().replace(/\s/g, "");
  const found = q ? HOUSES.filter(h => words[h.id].toLowerCase().replace(/\s/g, "").includes(q)).slice(0, 10) : [];
  $("mFound").innerHTML = q ? (found.length ? found.map(h => mineCard(h)).join("") : `<li class="empty"><p>${L("맞는 찻집이 없어요. 이름의 일부만 넣어 보세요.", "No teahouses match. Try part of the name.")}</p></li>`) : "";
  $("mFoundNote").textContent = q ? L(`찾은 찻집 ${found.length}곳${found.length === 10 ? " (앞의 10곳만 보여요. 더 자세히 적어 보세요)" : ""}`, `${found.length} found${found.length === 10 ? " (first 10 only; try a longer search)" : ""}`, `找到 ${found.length} 家${found.length === 10 ? "（只显示前 10 家，请输入更多文字）" : ""}`, `${found.length} 軒見つかりました${found.length === 10 ? "（最初の10軒のみ。もう少し詳しく入力してください）" : ""}`) : "";
  $("mFavH").textContent = L(`찜한 곳 ${fav.length}곳`, `Saved (${fav.length})`, `收藏（${fav.length}）`, `保存（${fav.length}）`);
  $("mBeenH").textContent = L(`다녀온 곳 ${been.length}곳`, `Visited (${been.length})`, `去过（${been.length}）`, `訪問済み（${been.length}）`);
  const none = t => `<li class="empty"><p>${t}</p></li>`;
  $("mFav").innerHTML = fav.length ? fav.map(h => mineCard(h)).join("") : none(L("아직 없어요. 위에서 찻집을 찾아 '찜하기'를 눌러 보세요.", "Nothing yet. Find a teahouse above and tap Save."));
  $("mBeen").innerHTML = been.length ? been.map(([h, d]) => mineCard(h, !d ? L("메모가 있는 곳", "Has notes", "有笔记", "メモあり") : L(dateText(d) + "에 다녀옴", "Visited " + dateText(d), dateText(d) + " 去过", dateText(d) + " 訪問"), true)).join("") : none(L("아직 없어요. 다녀온 찻집에서 '다녀왔어요'를 눌러 보세요.", "Nothing yet. Tap I've been on a teahouse you visited."));
}
$("mQ").addEventListener("input", showMine);
$("mForm").addEventListener("submit", e => e.preventDefault());
/* ---------- 찻집 메모 (다녀온 날마다 하나씩) ----------
   다녀온 곳 목록의 '새 메모' 단추로 써요. 저장한 메모는 그 단추 밑에 날짜 단추로 쌓이고, 날짜를 누르면 다시 보고 고칠 수 있어요.
   메모 하나: 다녀온 날, 마신 차, 그날의 맛과 느낌, 사진(4장까지).
   사진이 커서 localStorage 대신 이 기기의 IndexedDB("dasil-memo", 표 "memos")에 저장해요. 
   표의 한 줄은 찻집 하나: { id: 찻집 id, entries: [{ key, owner, date, tea, text, photos, names, created, updated, … }] }
   (예전 한 찻집 한 메모 모양 { id, tea, text, photos, visited } 은 읽을 때 entries 하나로 바꿔요.)
   날짜 단추를 바로 그리려고 localStorage "memoDates"에 { 찻집 id: [{ key, date }] } 를 함께 적어 둬요.
   '다녀왔어요'를 해제해도 메모는 지우지 않아요.
   저장하기 전의 글과 사진은 "쓰던 메모"로 따로 보관해서(kv "draft:…"), 창을 닫거나 꺼져도 이어 쓸 수 있어요. */
const MEMO_MAX_PHOTOS = 4;
const memoDates = (() => { try { return JSON.parse(localStorage.getItem("memoDates")) || {}; } catch { return {}; } })();
const saveMemoDates = () => { try { localStorage.setItem("memoDates", JSON.stringify(memoDates)); } catch {} };
try { localStorage.removeItem("memoIds"); } catch {} // 예전 이름
let memoDB = null;
function memoOpen() {
  if (memoDB) return memoDB;
  memoDB = new Promise((ok, no) => {
    try {
      const r = indexedDB.open("dasil-memo", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("memos", { keyPath: "id" });
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    } catch (e) { no(e); }
  });
  memoDB.catch(() => { memoDB = null; });
  return memoDB;
}
async function memoTx(mode, fn) {
  const db = await memoOpen();
  return new Promise((ok, no) => { const t = db.transaction("memos", mode), s = t.objectStore("memos"); const r = fn(s); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); });
}
const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* photos(사진), paths(서버 경로), names(사진마다 정해 둔 이름)의 길이를 맞춰요 */
const tidy = r => { r.entries.forEach(e => { e.photos = e.photos || []; if (e.paths?.length !== e.photos.length) e.paths = e.photos.map(() => null); if (e.names?.length !== e.photos.length) e.names = e.photos.map(newName); }); return r; };
const newName = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
const upgradeRow = r => !r ? null : r.entries ? tidy(r) : tidy({ id: r.id, entries: (r.tea || r.text || r.photos?.length) ? [{ key: newKey(), date: r.visited || (r.created || "").slice(0, 10) || today(), tea: r.tea || "", text: r.text || "", photos: r.photos || [], created: r.created || null, updated: r.updated || null }] : [] });
const memoRow = async id => upgradeRow(await memoTx("readonly", s => s.get(id))) || { id, entries: [] };
const memoAll = async () => ((await memoTx("readonly", s => s.getAll())) || []).map(upgradeRow);
const byDate = (a, b) => a.date === b.date ? (a.created < b.created ? 1 : -1) : a.date < b.date ? 1 : -1; // 최근 날짜 먼저
/* 주인이 없는 메모(로그인 없이 쓴 것)와 지금 쓰는 사람의 메모만 보여요 */
const mineNote = e => !e.owner || e.owner === curOwner();
const noteDates = row => { const list = row.entries.filter(mineNote).sort(byDate).map(e => ({ key: e.key, date: e.date })); if (list.length) memoDates[row.id] = list; else delete memoDates[row.id]; };
/* 메모 고치기는 모두 이 함수로 해요. 읽고 고치고 쓰는 것을 한 번에 해서, 동시에 저장해도 서로 덮어쓰지 않아요 */
async function memoEdit(id, fn) {
  const db = await memoOpen(); let row;
  await new Promise((ok, no) => {
    const t = db.transaction("memos", "readwrite", { durability: "strict" }), st = t.objectStore("memos"), g = st.get(id);
    g.onsuccess = () => { try { row = upgradeRow(g.result) || { id, entries: [] }; fn(row); tidy(row).entries.sort(byDate); row.entries.length ? st.put(row) : st.delete(id); } catch (e) { no(e); t.abort(); } };
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error);
  });
  noteDates(row); saveMemoDates();
  return row;
}
/* 날짜 단추 목록을 실제 DB와 맞춰요 (예전 모양 바꾸기, 다른 탭에서 고친 것, 사람이 바뀐 것) */
async function drawDates() {
  const before = JSON.stringify(memoDates), rows = await memoAll();
  for (const k in memoDates) delete memoDates[k];
  rows.forEach(noteDates); saveMemoDates();
  if (JSON.stringify(memoDates) !== before && !$("mine").hidden) showMine();
}
const memoReady = (async () => {
  for (const r of (await memoTx("readonly", s => s.getAll())) || []) if (!r.entries) await memoEdit(r.id, () => {});
  await drawDates();
})().catch(() => {});
/* 쓰던 메모 */
const draftKeys = new Set();
const draftKey = (id, key) => `draft:${curOwner() || "-"}:${id}:${key || "new"}`;
/* 저장하자마자 꺼져서 이미 저장된 메모의 '쓰던 메모'가 남았으면 치워요 */
const draftSaved = (v, row) => { const e = v && row.entries.find(x => x.key === v.key); return !!e && e.date === v.date && e.tea === v.tea.trim() && e.text === v.text.trim() && (e.names || []).join() === v.names.join(); };
(async () => {
  await memoReady;
  for (const k of (await kv.keys()) || []) {
    if (!String(k).startsWith("draft:")) continue;
    if (draftSaved(await kv.get(k), await memoRow(k.split(":")[2]))) await kv.del(k); else draftKeys.add(k);
  }
  if (draftKeys.size && !$("mine").hidden) showMine();
})().catch(() => {});
/* ---- 로그인하면 메모도 서버(place_memos 표, memo-photos 저장소)에 올려요 ----
   메모 하나의 서버 상태: cloud(서버와 같음), stamp(서버 updated_at), paths(사진마다 서버 경로 또는 null), serverPaths(서버 줄이 가리키는 사진),
   rev(고칠 때마다 바뀜), tried(마지막으로 보내 본 내용), at(이 기기에서 서버와 맞춘 때).
   - 저장하면 먼저 이 기기에 남기고(cloud=false), 로그인했으면 바로 올려요. 못 올리면 다음에 켜거나 인터넷이 돌아올 때 다시 올려요.
   - 로그인하면 합쳐요: 이 기기에서 쓰거나 고친 것은 올리고, 서버에만 있는 것은 받고, 다른 기기에서 지운 것은 여기서도 지워요.
     사진은 메모를 열 때 받아서 이 기기에 보관해요.
   - 두 기기에서 같은 메모를 다르게 고쳤으면 어느 쪽도 버리지 않고 메모 두 개로 남겨요.
   - 지운 메모는 kv "gone"에 먼저 적어 두고, 서버에서도 지운 뒤에 빼요. 그래서 지우고 바로 꺼도 되살아나지 않아요.
   - 메모마다 주인(owner)이 있어요. 다른 사람이 로그인하면 앞사람 메모는 보이지도, 올라가지도 않아요.
     앞사람 메모 가운데 서버에 올라간 것은 이 기기에서 지우고, 못 올린 것만 숨겨 두었다가 그 사람이 다시 로그인하면 올려요.
   - 표와 저장소를 아직 만들지 않았으면(supabase-memos.sql) 서버 요청이 실패하고, 메모는 이 기기에만 남아요.
   서버 일은 한 줄로 세워서 차례대로 해요(inMemo). */
let memoServerOk = false, memoLine = Promise.resolve(), goneLine = Promise.resolve();
const inMemo = fn => memoLine = memoLine.then(fn).catch(() => {});
const memoCloud = () => window.jdCloud?.on() && window.jdCloud.memo ? window.jdCloud.memo : null;
const goneList = async () => (await kv.get("gone").catch(() => null)) || [];
const goneEdit = fn => goneLine = goneLine.catch(() => {}).then(async () => kv.set("gone", fn(await goneList())));
{ let g = []; try { g = JSON.parse(localStorage.getItem("memoGone")) || []; } catch {} if (g.length) goneEdit(l => l.concat(g)).then(() => localStorage.removeItem("memoGone")).catch(() => {}); } // 예전 자리에서 옮기기
const sig = (date, tea, text, paths) => JSON.stringify([date, tea || "", text || "", paths]);
const fromServer = (sv, old, owner) => {
  const paths = sv.photos || [], photos = paths.map(p => { const i = old ? old.paths.indexOf(p) : -1; return i >= 0 ? old.photos[i] : null; });
  return { key: sv.memo_key, owner, date: sv.visit_on, tea: sv.tea || "", text: sv.body || "", photos, paths: [...paths], serverPaths: [...paths], names: paths.map(newName), created: sv.created_at, updated: sv.updated_at && sv.updated_at.slice(0, 19) !== (sv.created_at || "").slice(0, 19) ? sv.updated_at : null, stamp: sv.updated_at, cloud: true, at: Date.now() };
};
/* 사람이 바뀌었으면 앞사람의 (서버에 올라간) 메모를 이 기기에서 치우고, 로그인 없이 쓴 메모는 지금 사람의 것으로 해요 */
async function ownNotes() {
  await memoReady;
  const cur = curOwner();
  for (const r of await memoAll()) {
    const away = e => e.cloud && (e.owner ? e.owner !== cur : !cur); // 서버에 있는 남의 메모 (주인 표시가 없던 예전 것도 서버에 올라갔으면 아이디의 것이에요)
    if (!r.entries.some(e => cur && !e.owner || away(e))) continue;
    await memoEdit(r.id, row => { row.entries = row.entries.filter(e => !away(e)); if (cur) for (const e of row.entries) if (!e.owner) e.owner = cur; });
  }
  if (!cur) memoServerOk = false;
  await drawDates();
}
const unsentNotes = async () => { const cur = curOwner(); if (!cur) return 0; return (await memoAll()).reduce((n, r) => n + r.entries.filter(e => e.owner === cur && !e.cloud).length, 0) + (await goneList()).filter(g => !g.owner || g.owner === cur).length; };
/* 메모 하나 올리기. 올렸거나 올릴 것이 없으면 true, 나중에 다시 해야 하면 false */
async function pushNote(c, houseId, key) {
  for (let n = 0; n < 5; n++) {
    const e = (await memoEdit(houseId, () => {})).entries.find(x => x.key === key), owner = curOwner();
    if (!e || e.cloud) return true;
    if (!owner || e.owner !== owner) return false;
    const paths = [...e.paths];
    for (let i = 0; i < paths.length; i++) {
      if (paths[i] || !e.photos[i]) continue;
      const p = paths[i] = await c.upload(key + "-" + e.names[i], e.photos[i]); if (!p) return false;
      let used = false;
      await memoEdit(houseId, r => { const x = r.entries.find(y => y.key === key), j = x ? x.names.indexOf(e.names[i]) : -1; if (j >= 0) { x.paths[j] = p; used = true; } });
      if (!used) await c.remove([p]); // 올리는 사이에 사진이나 메모를 지웠어요
    }
    const sent = paths.filter(Boolean), sv = await c.get(key); if (sv === undefined || curOwner() !== owner) return false;
    const now = (await memoRow(houseId)).entries.find(x => x.key === key);
    if (!now) return true;
    if (now.rev !== e.rev) continue; // 올리는 사이에 또 고쳤어요
    const mine = sig(e.date, e.tea, e.text, sent), theirs = sv && sig(sv.visit_on, sv.tea, sv.body, sv.photos || []);
    if (sv && sv.updated_at !== e.stamp && theirs !== e.tried && theirs !== mine) { // 다른 기기에서 다르게 고쳤어요: 둘 다 남겨요
      for (const q of now.paths.filter((x, i) => x && !now.photos[i])) { // 아직 받지 않은 사진은 먼저 받아서 사본에도 넣어요
        const b = await c.download(q); if (b) await memoEdit(houseId, r => { const x = r.entries.find(y => y.key === key), i = x ? x.paths.indexOf(q) : -1; if (i >= 0 && !x.photos[i]) x.photos[i] = b; });
      }
      const nk = newKey();
      await memoEdit(houseId, r => {
        const i = r.entries.findIndex(x => x.key === key); if (i < 0) return;
        const x = r.entries[i], keepIt = x.photos.map((p, j) => p ? j : -1).filter(j => j >= 0);
        r.entries[i] = fromServer(sv, x, owner);
        r.entries.push({ ...x, key: nk, photos: keepIt.map(j => x.photos[j]), names: keepIt.map(newName), paths: keepIt.map(j => (sv.photos || []).includes(x.paths[j]) ? null : x.paths[j]), serverPaths: [], stamp: null, tried: null, rev: newKey(), cloud: false });
      });
      if (!$("mine").hidden) showMine();
      return pushNote(c, houseId, nk);
    }
    if (!sv && e.stamp) { // 다른 기기에서 지운 메모를 여기서 고쳤어요: 사진까지 새로 올려요
      await memoEdit(houseId, r => { const x = r.entries.find(y => y.key === key); if (!x) return; const k = x.photos.map((p, j) => p ? j : -1).filter(j => j >= 0); x.photos = k.map(j => x.photos[j]); x.names = k.map(newName); x.paths = k.map(() => null); x.serverPaths = []; x.stamp = null; x.tried = null; });
      continue;
    }
    await memoEdit(houseId, r => { const x = r.entries.find(y => y.key === key); if (x) x.tried = mine; });
    const stamp = await c.put({ memo_key: key, house_id: houseId, visit_on: e.date, tea: e.tea || null, body: e.text || null, photos: sent });
    if (!stamp) return false;
    memoServerOk = true;
    let state = "gone", before = [];
    await memoEdit(houseId, r => {
      const x = r.entries.find(y => y.key === key); if (!x) return;
      before = x.serverPaths || []; x.stamp = stamp; x.serverPaths = sent; state = "again";
      if (x.rev === e.rev) { x.cloud = true; x.at = Date.now(); x.paths = x.paths.map((p, i) => p || paths[i] || null); state = "ok"; }
    });
    const dropped = before.filter(p => !sent.includes(p)); if (dropped.length) await c.remove(dropped);
    if (state !== "again") return true; // 그사이 지웠으면(gone) 뒤에 이어지는 flushGone 이 서버에서도 지워요
  }
  return false;
}
/* 지운 메모를 서버에서도 지워요 */
async function flushGone(c, owner) {
  let ok = true;
  for (const g of await goneList()) {
    if (g.owner && g.owner !== owner) continue;
    if (await c.del(g.key) && (!g.paths?.length || await c.remove(g.paths))) await goneEdit(l => l.filter(x => x.key !== g.key)); else ok = false;
  }
  return ok;
}
function syncMemos() {
  return inMemo(async () => {
    await ownNotes();
    const c = memoCloud(), owner = curOwner(); if (!c || !owner) return;
    let ok = await flushGone(c, owner);
    const from = Date.now(), rows = await c.list(); if (curOwner() !== owner) return;
    if (!Array.isArray(rows)) return later();
    memoServerOk = true;
    const server = new Map(rows.map(r => [r.memo_key, r])), have = new Set(), whole = rows.length < 1000;
    for (const r of await memoAll()) {
      r.entries.forEach(e => have.add(e.key));
      const stale = e => e.cloud && e.owner === owner && !(e.at >= from) && (server.has(e.key) ? server.get(e.key).updated_at !== e.stamp : whole);
      if (r.entries.some(stale)) await memoEdit(r.id, row => { row.entries = row.entries.flatMap(e => !stale(e) ? [e] : server.has(e.key) ? [fromServer(server.get(e.key), e, owner)] : []); });
    }
    for (const sv of rows) {
      if (have.has(sv.memo_key) || !known(sv.house_id) || (await goneList()).some(g => g.key === sv.memo_key)) continue;
      await memoEdit(sv.house_id, row => { if (!row.entries.some(e => e.key === sv.memo_key)) row.entries.push(fromServer(sv, null, owner)); });
    }
    if (!$("mine").hidden) showMine();
    for (const r of await memoAll()) for (const e of r.entries) if (!e.cloud && e.owner === owner) ok = await pushNote(c, r.id, e.key) && ok;
    if (!await flushGone(c, owner) || !ok) later();
  });
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = d => { const [y, m, dd] = d.split("-").map(Number); return L(`${y}. ${m}. ${dd}.`, `${dd} ${MON[m - 1]} ${y}`, `${y}年${m}月${dd}日`, `${y}年${m}月${dd}日`); };
/* 날짜 단추에는 올해면 연도를 빼요 (휴대폰에서 한 줄에 여러 개 들어가게) */
const chipDate = d => { const [y, m, dd] = d.split("-").map(Number); return y !== new Date().getFullYear() ? shortDate(d) : L(`${m}월 ${dd}일`, `${dd} ${MON[m - 1]}`, `${m}月${dd}日`, `${m}月${dd}日`); };
const MEMO_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h5"/></svg>`;
/* 찜하기 옆: 새 메모 단추, 그 밑: 저장한 메모의 날짜 단추들 */
function memoBtn(id) {
  const list = memoDates[id] || [];
  return `<button type="button" class="mark memo" data-memo-id="${id}">${MEMO_ICON}${draftKeys.has(draftKey(id)) ? L("쓰던 메모", "Unfinished note", "未写完的笔记", "書きかけのメモ") : L("새 메모", "New note", "新笔记", "新しいメモ")}</button>` +
    (list.length ? `<div class="memodates" role="group" aria-label="${L("저장한 메모", "Saved notes", "已保存的笔记", "保存したメモ")}">${list.map(e => `<button type="button" class="mdate" data-memo-id="${id}" data-memo-key="${e.key}" aria-label="${L(`${shortDate(e.date)} 메모 보기`, `Open note from ${shortDate(e.date)}`, `查看 ${shortDate(e.date)} 的笔记`, `${shortDate(e.date)} のメモを見る`)}">${MEMO_ICON}${chipDate(e.date)}</button>`).join("")}</div>` : "");
}
document.addEventListener("click", e => { const b = e.target.closest("[data-memo-id]"); if (b) { e.stopPropagation(); openMemo(b.dataset.memoId, b.dataset.memoKey || null); } }, true);
/* 사진을 긴 변 1280px JPEG로 줄여요 (휴대폰 사진은 그대로면 몇 MB라서) */
async function shrinkPhoto(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight, k = Math.min(1, 1280 / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, "image/jpeg", 0.82));
}
let memoDlg = null;
/* key가 없으면 새 메모, 있으면 그 날짜의 메모를 열어 보고 고쳐요 */
async function openMemo(id, key) {
  const h = HOUSES.find(x => x.id === id); if (!h) return;
  if (!memoDlg) {
    memoDlg = document.createElement("dialog"); memoDlg.id = "memo"; memoDlg.setAttribute("aria-labelledby", "memoTitle");
    document.body.appendChild(memoDlg);
    memoDlg.addEventListener("click", e => { if (e.target === memoDlg) memoDlg.close(); });
    memoDlg.addEventListener("close", () => memoDlg.querySelectorAll("img[data-url]").forEach(i => URL.revokeObjectURL(i.src)));
  }
  let row;
  try { row = await memoRow(id); } catch { alert(L("이 브라우저에서는 메모를 저장할 수 없어요. 개인정보 보호 모드라면 일반 모드로 열어 주세요.", "This browser can't save notes. If you're in private mode, open the page normally.", "此浏览器无法保存笔记。如果在无痕模式，请用普通模式打开。", "このブラウザではメモを保存できません。プライベートモードなら通常モードで開いてください。")); return; }
  const old = key ? row.entries.find(e => e.key === key) : null;
  if (key && !old) { await drawDates(); refreshMine(id); return; } // 다른 곳에서 지운 메모
  const dk = draftKey(id, key), draft = draftKeys.has(dk) ? await kv.get(dk).catch(() => null) : null; // 쓰다 만 것
  const saveKey = old?.key || draft?.key || newKey();
  const src = draft || old, items = (src?.photos || []).map((photo, i) => ({ photo, path: src.paths?.[i] || null, name: src.names?.[i] || newName() }));
  const photos = { get length() { return items.length; } };
  const teas = [...new Set(h.menu.map(m => m.replace(/\s*[₩(（].*$/, "").trim()).filter(Boolean))];
  memoDlg.innerHTML = `<form class="memowrap" method="dialog">
    <div class="shothead"><h2 id="memoTitle">${old ? L(`${h.name} 메모`, `Note: ${h.name}`, `笔记：${h.name}`, `メモ：${h.name}`) : L(`${h.name} 새 메모`, `New note: ${h.name}`, `新笔记：${h.name}`, `新しいメモ：${h.name}`)}</h2><button type="button" class="x" data-close aria-label="${L("닫기", "Close", "关闭", "閉じる")}">×</button></div>
    ${draft ? `<p class="mdraft">${L("쓰던 내용을 불러왔어요. 아직 저장하지 않았어요.", "Your unfinished note is back. It isn't saved yet.", "已恢复你未写完的内容，尚未保存。", "書きかけの内容を戻しました。まだ保存していません。")} <button type="button" id="memoFresh">${old ? L("저장된 내용으로 되돌리기", "Go back to the saved note", "恢复为已保存的内容", "保存した内容に戻す") : L("비우고 새로 쓰기", "Clear and start over", "清空重写", "消して新しく書く")}</button></p>` : ""}
    <label class="mfield"><span>${L("다녀온 날", "Date of visit", "去的日期", "訪れた日")}</span><input id="memoDate" type="date" required max="${today()}"></label>
    <label class="mfield"><span>${L("마신 차", "Tea I had", "喝了什么茶", "飲んだお茶")}</span><input id="memoTea" type="text" maxlength="100" list="memoTeas" autocomplete="off" placeholder="${L("예: 쌍화차", "e.g. green tea", "例：绿茶", "例：緑茶")}"></label>
    <datalist id="memoTeas">${teas.map(t => `<option value="${esc(t)}">`).join("")}</datalist>
    <label class="mfield"><span>${L("그날의 맛과 느낌", "How it tasted and felt", "当天的味道和感受", "その日の味と気分")}</span><textarea id="memoText" rows="5" maxlength="2000" placeholder="${L("향, 맛, 자리, 함께한 사람… 무엇이든 적어 보세요.", "Aroma, taste, the seat, who you were with… anything.", "香气、味道、座位、和谁一起……什么都可以写。", "香り、味、席、一緒にいた人…何でも書いてみてください。")}"></textarea></label>
    <div class="mfield"><span>${L("사진", "Photos", "照片", "写真")} <small id="memoCount"></small></span><div class="mphotos" id="memoPhotos"></div>
      <label class="btn" id="memoAdd"><span>${L("사진 넣기", "Add photos", "添加照片", "写真を追加")}</span><input id="memoFile" type="file" accept="image/*" multiple hidden></label></div>
    ${old?.updated ? `<p class="note">${L("마지막으로 고친 날", "Last edited", "最后修改", "最終更新")}: ${shortDate(old.updated.slice(0, 10))}</p>` : ""}
    <p class="note">${memoCloud() && memoServerOk
      ? L("로그인한 아이디에도 저장돼서, 다른 기기나 브라우저에서 같은 아이디로 로그인하면 보여요.", "Also saved to your account, so you'll see it when you log in on another device or browser.", "也会保存到你的账号，在其他设备或浏览器用同一账号登录即可看到。", "アカウントにも保存されるので、ほかの端末やブラウザで同じIDでログインすると見られます。")
      : L("메모와 사진은 이 기기의 브라우저에 저장돼요. 로그인하면 아이디에도 저장돼서 다른 기기에서도 볼 수 있어요.", "Notes and photos are saved in this browser on this device. Log in to also save them to your account and see them on other devices.", "笔记和照片保存在这台设备的浏览器里。登录后也会保存到账号，在其他设备上也能看到。", "メモと写真はこの端末のブラウザに保存されます。ログインするとアカウントにも保存され、ほかの端末でも見られます。")}</p>
    <p class="note" id="memoMsg" role="status"></p>
    <div class="shotbtns" id="memoBtns"><button type="button" class="btn main" id="memoSave">${old ? L("고친 내용 저장", "Save changes", "保存修改", "変更を保存") : L("메모 저장", "Save note", "保存笔记", "メモを保存")}</button>${old ? `<button type="button" class="btn danger" id="memoDelAsk">${L("이 메모 지우기", "Delete this note", "删除这条笔记", "このメモを消す")}</button>` : ""}<button type="button" class="btn" data-close>${L("닫기", "Close", "关闭", "閉じる")}</button></div>
  </form>`;
  const $m = s => memoDlg.querySelector(s);
  $m("#memoDate").value = src?.date || today();
  $m("#memoTea").value = src?.tea || ""; $m("#memoText").value = src?.text || "";
  /* 쓰던 내용을 그때그때 보관해요. 저장하거나 지우거나 되돌리면 없애요 */
  let done = false, draftT = 0, draftLine = Promise.resolve();
  const read = () => ({ key: saveKey, date: $m("#memoDate").value, tea: $m("#memoTea").value, text: $m("#memoText").value, photos: items.map(x => x.photo), paths: items.map(x => x.path), names: items.map(x => x.name) });
  const same = (a, b) => a.date === b.date && a.tea === b.tea && a.text === b.text && a.names.join() === b.names.join();
  const blank = old ? { date: old.date, tea: old.tea || "", text: old.text || "", names: old.names || [] } : null;
  const dropDraft = () => { done = true; clearTimeout(draftT); draftKeys.delete(dk); return draftLine = draftLine.then(() => kv.del(dk)).catch(() => {}); };
  const keepDraft = () => {
    clearTimeout(draftT); if (done || !$m("#memoDate")) return false;
    const v = read(), empty = blank ? same(v, blank) : !v.tea.trim() && !v.text.trim() && !v.photos.length;
    if (empty) { if (draftKeys.delete(dk)) draftLine = draftLine.then(() => kv.del(dk)).catch(() => {}); return false; }
    draftKeys.add(dk); draftLine = draftLine.then(() => kv.set(dk, v)).catch(() => {}); return true;
  };
  const soon = () => { clearTimeout(draftT); draftT = setTimeout(keepDraft, 250); };
  $m("form").addEventListener("input", soon);
  const onHide = () => { if (document.visibilityState === "hidden") keepDraft(); };
  document.addEventListener("visibilitychange", onHide);
  memoDlg.addEventListener("close", () => {
    document.removeEventListener("visibilitychange", onHide);
    const kept = keepDraft(); refreshMine(id);
    if (kept) window.jdToast?.(L("쓰던 메모를 보관했어요. 다시 열면 이어서 쓸 수 있어요.", "Your unfinished note is kept. Open it again to continue.", "未写完的笔记已保留，再次打开即可继续。", "書きかけのメモを残しました。もう一度開くと続きから書けます。"));
  }, { once: true });
  if (draft) $m("#memoFresh").onclick = async () => { await dropDraft(); memoDlg.addEventListener("close", () => setTimeout(() => openMemo(id, key), 0), { once: true }); memoDlg.close(); };
  memoDlg.querySelectorAll("[data-close]").forEach(b => b.onclick = () => memoDlg.close());
  const drawPhotos = () => {
    memoDlg.querySelectorAll("img[data-url]").forEach(i => URL.revokeObjectURL(i.src));
    $m("#memoPhotos").innerHTML = items.map(({ photo: p }, i) => `<figure>${p ? `<img data-url src="${URL.createObjectURL(p)}" alt="${L(`사진 ${i + 1}`, `Photo ${i + 1}`, `照片 ${i + 1}`, `写真 ${i + 1}`)}">` : `<span class="mwait">${memoCloud() ? L("불러오는 중…", "Loading…", "加载中……", "読み込み中…") : L("로그인하면 보여요", "Log in to see", "登录后可见", "ログインで表示")}</span>`}<button type="button" data-del="${i}" aria-label="${L(`사진 ${i + 1} 빼기`, `Remove photo ${i + 1}`, `移除照片 ${i + 1}`, `写真 ${i + 1} を外す`)}">×</button></figure>`).join("");
    $m("#memoCount").textContent = `${photos.length}/${MEMO_MAX_PHOTOS}`;
    $m("#memoAdd").hidden = photos.length >= MEMO_MAX_PHOTOS;
    $m("#memoPhotos").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { items.splice(+b.dataset.del, 1); drawPhotos(); soon(); });
  };
  drawPhotos();
  // 다른 기기에서 올린 사진은 처음 열 때 받아서 이 기기에 보관해요
  if (items.some(x => !x.photo && x.path) && memoCloud()) (async () => {
    for (const x of [...items]) {
      if (x.photo || !x.path) continue;
      const b = await memoCloud()?.download(x.path); if (!b) continue;
      x.photo = b; if (memoDlg.open && $m("#memoPhotos") && items.includes(x) && !done) drawPhotos();
      await memoEdit(id, r => { const e = r.entries.find(y => y.key === key), i = e ? e.paths.indexOf(x.path) : -1; if (i >= 0 && !e.photos[i]) e.photos[i] = b; }).catch(() => {});
    }
  })();
  $m("#memoFile").onchange = async e => {
    const all = [...e.target.files], files = all.slice(0, MEMO_MAX_PHOTOS - photos.length); e.target.value = "";
    $m("#memoMsg").textContent = L("사진을 줄이는 중…", "Preparing photos…", "正在处理照片……", "写真を準備しています…");
    for (const f of files) { try { const b = await shrinkPhoto(f); if (b) items.push({ photo: b, path: null, name: newName() }); } catch {} }
    soon();
    $m("#memoMsg").textContent = all.length > files.length ? L(`사진은 ${MEMO_MAX_PHOTOS}장까지 넣을 수 있어요.`, `You can add up to ${MEMO_MAX_PHOTOS} photos.`, `最多可添加 ${MEMO_MAX_PHOTOS} 张照片。`, `写真は${MEMO_MAX_PHOTOS}枚まで追加できます。`) : "";
    drawPhotos();
  };
  $m("#memoSave").onclick = async () => {
    const date = $m("#memoDate").value, tea = $m("#memoTea").value.trim(), text = $m("#memoText").value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $m("#memoMsg").textContent = L("다녀온 날을 골라 주세요.", "Please choose the date of your visit.", "请选择去的日期。", "訪れた日を選んでください。"); $m("#memoDate").focus(); return; }
    if (!tea && !text && !photos.length) { $m("#memoMsg").textContent = L("마신 차, 맛과 느낌, 사진 중 하나는 남겨 주세요.", "Add a tea, a few words or a photo first.", "请至少写下茶名、感受或添加照片。", "お茶、感想、写真のどれかを入れてください。"); return; }
    const save = $m("#memoSave"); save.disabled = true; // 두 번 눌러도 메모는 하나만
    try {
      const now = new Date().toISOString(), k = saveKey;
      await memoEdit(id, r => {
        const cur = r.entries.find(e => e.key === k), rest = r.entries.filter(e => e.key !== k);
        // stamp 는 이 창을 열 때 보던 것을 써요. 그사이 다른 기기의 새 내용이 들어왔으면 올릴 때 알아채고 둘 다 남겨요
        const entry = { ...(cur || {}), key: k, owner: cur?.owner || old?.owner || curOwner(), date, tea, text, photos: items.map(x => x.photo), paths: items.map(x => x.path), names: items.map(x => x.name), serverPaths: cur?.serverPaths || old?.serverPaths || [], stamp: old?.stamp || null, rev: newKey(), cloud: false, created: old?.created || now, updated: old ? now : null };
        r.entries = [...rest, entry];
      });
      dropDraft(); memoDlg.close(); refreshMine(id);
      if (memoCloud()) inMemo(async () => { const c = memoCloud(); if (c && !(await pushNote(c, id, k) && await flushGone(c, curOwner()))) later(); }); // 로그인했으면 바로 올려요
    } catch {
      save.disabled = false;
      $m("#memoMsg").textContent = L("저장하지 못했어요. 기기 저장 공간이 모자라면 사진을 줄여 보세요.", "Couldn't save. If your device is low on space, try fewer photos.", "未能保存。如果设备空间不足，请减少照片。", "保存できませんでした。端末の空きが少なければ写真を減らしてください。");
    }
  };
  if (old) $m("#memoDelAsk").onclick = () => {
    $m("#memoBtns").outerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="memoAsk"><p id="memoAsk">${L(`${shortDate(old.date)} 메모와 사진을 지울까요? 지우면 되돌릴 수 없어요.`, `Delete the note from ${shortDate(old.date)} and its photos? This cannot be undone.`, `要删除 ${shortDate(old.date)} 的笔记和照片吗？删除后无法恢复。`, `${shortDate(old.date)} のメモと写真を消しますか？消すと元に戻せません。`)}</p><div class="shotbtns"><button type="button" class="btn danger" id="memoDel">${L("지우기", "Delete", "删除", "消す")}</button><button type="button" class="btn" data-close>${L("그만두기", "Cancel", "取消", "やめる")}</button></div></div>`;
    memoDlg.querySelectorAll("[data-close]").forEach(b => b.onclick = () => memoDlg.close());
    $m("#memoDel").onclick = async () => {
      const cur = (await memoRow(id)).entries.find(e => e.key === old.key) || old, who = cur.owner;
      // 서버에서도 지워야 한다고 먼저 적어 두고 지워요. 바로 꺼도 되살아나지 않아요
      if (who) await goneEdit(l => l.filter(g => g.key !== old.key).concat({ key: old.key, owner: who, paths: [...new Set([...(cur.serverPaths || []), ...(cur.paths || [])].filter(Boolean))] })).catch(() => {});
      try { await memoEdit(id, r => { r.entries = r.entries.filter(e => e.key !== old.key); }); } catch {}
      dropDraft(); memoDlg.close(); refreshMine(id);
      if (memoCloud()) inMemo(async () => { const c = memoCloud(); if (c && !await flushGone(c, curOwner())) later(); });
    };
  };
  memoDlg.showModal(); memoDlg.scrollTop = 0;
}
/* ---------- 내 찻집을 그림(PNG)으로 저장하고 다시 보기 ----------
   - 이미지로 저장: 찜한 곳과 다녀온 곳을 그림으로 그려 내려받아요. 마지막 그림은 이 기기에도 보관해요(localStorage "mineShot").
   - 저장한 이미지 보기: 마지막으로 저장한 그림을 보여 줘요. 다른 그림 파일을 골라 볼 수도 있어요.
   그림 파일 안에는 목록(찻집 id와 날짜)이 글자로 함께 들어 있어서, 그 그림으로 목록을 되살릴 수 있어요. */
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (const b of u8) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
/* PNG 안에 tEXt 칸("dasil-map")으로 목록을 넣고, 꺼내기 */
function pngPut(buf, text) {
  const u8 = new Uint8Array(buf), body = new TextEncoder().encode("dasil-map\0" + text);
  const chunk = new Uint8Array(12 + body.length), dv = new DataView(chunk.buffer);
  dv.setUint32(0, body.length); chunk.set([116, 69, 88, 116], 4); chunk.set(body, 8);
  dv.setUint32(8 + body.length, crc32(chunk.subarray(4, 8 + body.length)));
  const at = 33; // PNG 표시 8바이트 + IHDR 칸 25바이트 뒤
  const out = new Uint8Array(u8.length + chunk.length); out.set(u8.subarray(0, at)); out.set(chunk, at); out.set(u8.subarray(at), at + chunk.length);
  return out;
}
function pngGet(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer);
  if (u8.length < 8 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return null;
  for (let i = 8; i + 12 <= u8.length;) {
    const len = dv.getUint32(i), type = String.fromCharCode(...u8.subarray(i + 4, i + 8));
    if (type === "tEXt") { const t = new TextDecoder("latin1").decode(u8.subarray(i + 8, i + 8 + len)); if (t.startsWith("dasil-map\0")) return t.slice(10); }
    if (type === "IEND") break;
    i += 12 + len;
  }
  return null;
}
function drawShot() {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  const by = id => HOUSES.find(h => h.id === id);
  const fav = MINE.fav.map(by), been = Object.entries(MINE.been).sort((a, b) => b[1] < a[1] ? -1 : 1).map(([id, d]) => [by(id), d]);
  const W = 1080, pad = 72, row = 84, sans = v("--sans"), serif = v("--serif");
  const H = 320 + 110 + Math.max(fav.length, 1) * row + 110 + Math.max(been.length, 1) * row + 120;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const cut = (t, w) => { if (g.measureText(t).width <= w) return t; while (t && g.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; };
  g.fillStyle = v("--paper"); g.fillRect(0, 0, W, H);
  g.fillStyle = v("--deep"); g.fillRect(0, 0, W, 240);
  g.fillStyle = v("--gold"); g.font = `600 28px ${sans}`; g.fillText(L("다실 지도", "Dasil Map"), pad, 90);
  g.fillStyle = "#f3f4ef"; g.font = `700 64px ${serif}`; g.fillText(L("내 찻집", "My teahouses"), pad, 170);
  g.fillStyle = "#c9d6d6"; g.font = `400 26px ${sans}`; g.fillText(L(`${dateText(today())}에 저장`, `Saved ${dateText(today())}`, `${dateText(today())} 保存`, `${dateText(today())} 保存`), pad, 214);
  let y = 320;
  const section = (title, items, sub, none) => {
    g.fillStyle = v("--sea"); g.font = `700 38px ${serif}`; g.fillText(title, pad, y); y += 30;
    g.fillStyle = v("--line"); g.fillRect(pad, y, W - pad * 2, 2); y += 20;
    if (!items.length) { g.fillStyle = v("--soft"); g.font = `400 28px ${sans}`; g.fillText(none, pad, y + 44); y += row; }
    items.forEach((it, i) => {
      const h = Array.isArray(it) ? it[0] : it;
      g.fillStyle = v("--ink"); g.font = `600 32px ${sans}`; g.fillText(cut(`${i + 1}. ${h.name}`, 600), pad, y + 40);
      g.fillStyle = v("--soft"); g.font = `400 24px ${sans}`;
      const right = sub(it); g.fillText(cut(right, 300), W - pad - Math.min(g.measureText(right).width, 300), y + 40);
      g.fillText(cut(provName(h.prov) + " · " + areaName(h), 600), pad + 34, y + 72);
      y += row;
    });
    y += 90;
  };
  section(L(`찜한 곳 ${fav.length}곳`, `Saved (${fav.length})`, `收藏（${fav.length}）`, `保存（${fav.length}）`), fav, () => "", L("아직 찜한 곳이 없어요.", "No saved teahouses yet."));
  section(L(`다녀온 곳 ${been.length}곳`, `Visited (${been.length})`, `去过（${been.length}）`, `訪問済み（${been.length}）`), been, it => dateText(it[1]), L("아직 다녀온 곳이 없어요.", "No visits yet."));
  g.fillStyle = v("--soft"); g.font = `400 22px ${sans}`; g.fillText("kminsu991.github.io/dasil-map", pad, H - 50);
  return c;
}
const keepShot = (url, date) => { try { localStorage.setItem("mineShot", JSON.stringify({ url, date })); return true; } catch { return false; } };
$("mSave").onclick = () => {
  const c = drawShot();
  c.toBlob(async blob => {
    const data = JSON.stringify({ saved: today(), fav: MINE.fav, been: MINE.been });
    const png = new Blob([pngPut(await blob.arrayBuffer(), data)], { type: "image/png" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(png); a.download = `dasil-map-my-list-${today()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(png); });
    $("mMsg").textContent = keepShot(url, today())
      ? L("이미지로 저장했어요. '저장한 이미지 보기'로 언제든 다시 볼 수 있어요.", "Saved as an image. Tap View saved image to see it again.")
      : L("이미지로 내려받았어요. 그림이 커서 이 기기에는 보관하지 못했어요.", "Downloaded the image. It was too large to keep on this device.");
  }, "image/png");
};
/* 저장한 그림 보여 주기 */
const shotDlg = $("mshot");
shotDlg.addEventListener("click", e => { if (e.target === shotDlg || e.target.closest("[data-close]")) shotDlg.close(); });
let shotData = null;
function showShot(url, date, data) {
  shotData = data;
  $("shotBody").innerHTML = url
    ? `<p class="mnote">${date ? L(`${dateText(date)}에 저장한 이미지예요.`, `Image saved ${dateText(date)}.`, `${dateText(date)} 保存的图片。`, `${dateText(date)} に保存した画像です。`) : ""}</p><img src="${url}" alt="${L("저장한 내 찻집 목록 그림", "Saved image of my teahouse list")}">`
    : `<p>${L("아직 저장한 이미지가 없어요. 먼저 '이미지로 저장'을 눌러 주세요.", "No saved image yet. Tap Save as an image first.")}</p>`;
  $("shotAdd").hidden = !data;
  if (!shotDlg.open) shotDlg.showModal();
}
const listIn = buf => { let d = null; try { d = JSON.parse(pngGet(buf)); } catch {} return d && Array.isArray(d.fav) && d.been && typeof d.been === "object" ? d : null; };
$("mOpen").onclick = () => {
  let s = null; try { s = JSON.parse(localStorage.getItem("mineShot")); } catch {}
  let data = null; try { data = listIn(Uint8Array.from(atob(s.url.split(",")[1]), c => c.charCodeAt(0)).buffer); } catch {}
  showShot(s?.url, s?.date, data);
};
$("shotFile").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  if (!/^image\//.test(f.type)) return showShot(null);
  const buf = await f.arrayBuffer();
  const data = listIn(buf);
  showShot(URL.createObjectURL(new Blob([buf], { type: f.type })), data?.saved, data);
};
/* 그림 안에 든 목록을 내 찻집에 더하기 (이미 있는 것은 그대로) */
$("shotAdd").onclick = () => {
  if (!shotData) return;
  let n = 0;
  for (const id of shotData.fav) if (typeof id === "string" && known(id) && !isFav(id)) { MINE.fav.push(id); n++; }
  for (const [id, d] of Object.entries(shotData.been)) if (known(id) && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isBeen(id)) { MINE.been[id] = d; n++; }
  saveMine(); refreshMine(); shotDlg.close(); syncMine();
  $("mMsg").textContent = L(`그림 속 목록에서 ${n}개를 더했어요. 이미 있던 것은 그대로 두었어요.`, `Added ${n} from the image. Items you already had were kept.`, `已从图片中添加 ${n} 项，原有的项目保持不变。`, `画像から ${n} 件を追加しました。すでにあったものはそのままです。`);
};
document.addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id); });

/* ---------- 나의 차 유형 ---------- */
const TYPES = {
  green: ["고요한 녹차형", "혼자만의 시간에서 힘을 얻는 사람이에요. 화려한 것보다 맑고 담백한 것을 오래 좋아합니다.", "세작이나 말차처럼 쌉싸름하고 맑은 차가 어울려요."],
  black: ["다정한 홍차형", "좋은 자리에 사람을 부르고 싶어 하는 사람이에요. 작은 달콤함으로 하루를 밝게 바꿉니다.", "실론 홍차나 밀크티에 스콘을 곁들여 보세요."],
  dark: ["깊은 보이차형", "천천히 알아 갈수록 매력이 드러나는 사람이에요. 오래된 것과 긴 이야기를 좋아합니다.", "여러 번 우릴수록 맛이 달라지는 보이차나 우롱차가 어울려요."],
  herb: ["산뜻한 꽃차형", "계절의 변화를 먼저 알아채는 사람이에요. 새로운 향과 이야기에 마음이 잘 열립니다.", "꽃차나 제철 재료를 섞은 블렌딩 티를 골라 보세요."],
  hanbang: ["든든한 쌍화차형", "곁에 있으면 마음이 놓이는 사람이에요. 말보다 따뜻한 한 그릇으로 마음을 전합니다.", "진하게 달인 쌍화차나 대추차로 몸을 데워 보세요."]
};
const ASK = [
  ["찻집 문을 열면 가장 먼저 눈이 가는 것은?", [["창밖의 초록", "green", "herb"], ["선반 위의 예쁜 찻잔", "black", "herb"], ["손때 묻은 다구", "dark", "hanbang"], ["마당에 핀 꽃", "herb", "green"]]],
  ["가장 좋아하는 계절은?", [["꽃이 피는 봄", "herb", "black"], ["비 갠 뒤의 여름 숲", "green", "dark"], ["억새가 흔들리는 가을", "dark", "black"], ["눈 덮인 산의 겨울", "hanbang", "dark"]]],
  ["지금 입에 맞는 맛은?", [["맑고 쌉싸름한 맛", "green", "dark"], ["부드럽고 달콤한 맛", "black", "herb"], ["흙 내음처럼 깊은 맛", "dark", "hanbang"], ["대추와 계피의 진한 맛", "hanbang", "black"]]],
  ["오늘 찻자리에 함께하고 싶은 사람은?", [["혼자, 책 한 권과", "green", "dark", "solo"], ["수다가 잘 통하는 친구", "black", "herb"], ["부모님", "hanbang", "green", "park"], ["차를 좋아하는 새로운 사람들", "herb", "dark", "cls"]]],
  ["쉬는 날 아침, 먼저 하는 일은?", [["동네 한 바퀴 걷기", "herb", "green"], ["느긋한 늦은 아침 먹기", "black", "hanbang"], ["따끈한 국물로 속 풀기", "hanbang", "black"], ["가만히 앉아 있기", "dark", "green", "quiet"]]],
  ["오늘 나에게 가장 필요한 것은?", [["맑은 머리", "green", "dark"], ["작은 기분 전환", "herb", "black"], ["달콤한 위로", "black", "hanbang"], ["따뜻한 몸", "hanbang", "dark"]]]
];
/* 결과 보내기와 그림으로 저장
   공개된 웹에서는 그 주소를 그대로 쓰고, 내 컴퓨터에서 열 때만 HOME을 씁니다. 새 저장소 주소가 정해지면 HOME을 바꾸세요. */
const HOME = "https://kminsu991.github.io/dasil-map/";
const SITE = /^https:$/.test(location.protocol) ? location.origin + location.pathname : HOME;
async function send(title, text, hash, box) {
  const url = SITE + L("", "?lang=en", "?lang=zh", "?lang=ja") + hash;
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); box.textContent = L("내용과 링크를 복사했어요. 대화창에 붙여 넣어 보내세요.", "Text and link copied. Paste them into a chat to send."); }
  catch { box.textContent = L("이 주소를 보내 주세요. ", "Please send this link: ") + url; }
}
const share = t => send(L("다실 지도 나의 차 유형", "Dasil Map: My Tea Type"), L(`나는 ${t[0]}! 당신은 어떤 차일까요?`, `I got "${t[0]}". Which tea are you?`, `我是「${t[0]}」！你是哪种茶？`, `私は「${t[0]}」！あなたはどのお茶？`), "#quiz", $("told"));
/* 찻집 그림을 사진에 넣을 수 있게 바꾸기 */
async function pictureImage(h) {
  const box = document.createElement("div"), img = new Image(); box.innerHTML = picture(h);
  const svg = box.querySelector("svg");
  if (svg) { svg.setAttribute("width", 320); svg.setAttribute("height", 320); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg)); }
  else img.src = h.photo;
  try { await img.decode(); return img; } catch { return null; }
}
/* 결과 화면과 같은 모양의 사진 만들기 */
async function resultPhoto(best, t, places) {
  const W = 1080, X = 72, c = Object.assign(document.createElement("canvas"), { width: W, height: 2400 }), g = c.getContext("2d");
  const serif = '"Gowun Batang",Batang,serif', sans = '"IBM Plex Sans KR","Malgun Gothic",sans-serif';
  const you = L("당신은", "You are"), head = L("이런 찻집은 어때요", "Teahouses for you"), site = L("다실 지도", "Dasil Map");
  const lines = places.map(h => [h.name, provName(h.prov) + " · " + areaName(h) + (h.tea.length ? " · " + h.tea.map(k => TEA[k][0]).join(", ") : "")]);
  const all = [...t, you, head, site, ...lines.flat()].join("");
  await Promise.all([`700 80px ${serif}`, `400 38px ${sans}`].map(f => document.fonts.load(f, all))).catch(() => {});
  const pics = await Promise.all(places.map(pictureImage));
  const write = (text, x, y, font, color, gap, max = W - X * 2) => { // 낱말 단위로 줄 바꾸기
    g.font = font; g.fillStyle = color; let line = "";
    for (const w of text.split(" ")) { const next = line ? line + " " + w : w; if (g.measureText(next).width > max && line) { g.fillText(line, x, y); y += gap; line = w; } else line = next; }
    g.fillText(line, x, y); return y + gap;
  };
  const shape = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  g.fillStyle = "#f3f4ef"; g.fillRect(0, 0, W, 2400);
  g.fillStyle = "#2c4650"; g.fillRect(0, 0, W, 560);
  g.save(); g.translate(W / 2 - 290, 40); g.scale(1.45, 1.45);
  g.fillStyle = "#0003"; g.beginPath(); g.ellipse(200, 318, 150, 16, 0, 0, 7); g.fill();
  g.strokeStyle = "#f3f4ef80"; g.lineWidth = 5; g.lineCap = "round"; g.stroke(new Path2D("M170 88c-16-20 14-30 0-54M214 92c-16-24 16-36 0-66"));
  shape("M60 112H340C338 228 280 288 200 288S62 228 60 112Z", "#e9ebe3"); shape("M260 112H340C338 228 280 288 200 288C250 262 268 190 260 112Z", "#c9cec2");
  shape("M73 140H327C320 226 270 276 200 276S80 226 73 140Z", TEA[best][1]); shape("M152 284h96l8 28H144Z", "#d5d9cd"); g.restore();
  let y = write(you, X, 650, `400 38px ${sans}`, "#5a6463", 96);
  y = write(t[0], X, y, `700 80px ${serif}`, "#22282a", 96);
  y = write(t[1], X, y - 4, `400 40px ${sans}`, "#22282a", 60);
  y = write(t[2], X, y + 18, `400 40px ${sans}`, "#22282a", 60);
  y = places.length ? write(head, X, y + 54, `700 50px ${serif}`, "#22282a", 34) : y + 10;
  lines.forEach(([name, where], i) => {
    g.fillStyle = "#d3d8d0"; g.fillRect(X, y, W - X * 2, 2);
    if (pics[i]) g.drawImage(pics[i], X, y + 26, 160, 160);
    const end = write(name, X + 196, y + 88, `700 46px ${serif}`, "#22282a", 54, W - X * 2 - 196);
    const low = write(where, X + 196, end + 2, `400 34px ${sans}`, "#5a6463", 46, W - X * 2 - 196);
    y = Math.max(y + 212, low - 10);
  });
  g.fillStyle = "#213740"; g.fillRect(0, y + 20, W, 120);
  g.font = `700 42px ${serif}`; g.fillStyle = "#f3f4ef"; g.fillText(site, X, y + 95);
  g.font = `400 30px ${sans}`; g.textAlign = "right"; g.fillStyle = "#cfdbd8"; g.fillText(SITE.slice(8, -1), W - X, y + 93);
  const out = Object.assign(document.createElement("canvas"), { width: W, height: Math.round(y + 140) });
  out.getContext("2d").drawImage(c, 0, 0);
  return out;
}
/* 컴퓨터는 바로 내려받고, 휴대폰은 사진을 먼저 보여 준 뒤 저장 */
const shot = $("shot"), onPhone = () => matchMedia("(pointer:coarse)").matches;
const onApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/* 카카오톡 안에서 저장하기
   안드로이드 카카오톡은 웹에 올려 둔 파일만 내려받을 수 있어 cards 폴더의 사진을 씁니다(추천 찻집은 빠짐).
   차 유형의 글(TYPES)을 고치면 cards의 사진도 다시 만들어야 합니다.
   '브라우저로 열기'는 고른 답을 주소에 담아 휴대폰 브라우저로 넘깁니다. 예) #quiz-010030-save */
const inKakao = /KAKAOTALK/i.test(navigator.userAgent);
function openOutside() {
  const url = location.origin + location.pathname + "?lang=" + lang + "#quiz-" + picks.join("") + "-save";
  location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url);
  setTimeout(() => { if (!document.hidden && shot.open) { $("sTold").textContent = L("브라우저가 열리지 않으면 카카오톡 화면의 메뉴(⋮ 또는 공유 단추)에서 ‘다른 브라우저로 열기’를 눌러 주세요.", "If your browser did not open, use the KakaoTalk menu (⋮ or share button) and choose to open in another browser."); shot.scrollTop = 0; } }, 2500);
}
async function save(best, t, places) {
  const button = $("qSave"), told = $("told"); button.disabled = true; told.textContent = L("사진을 만들고 있어요.", "Making your photo.");
  try {
    const photo = await resultPhoto(best, t, places), blob = await new Promise(r => photo.toBlob(r, "image/png"));
    const name = L("다실 지도 ", "Dasil Map ") + t[0] + ".png", file = new File([blob], name, { type: "image/png" });
    const ready = inKakao && !onApple && `cards/${best}-${lang === "ko" ? "ko" : "en"}.png`, data = photo.toDataURL("image/png");
    const download = () => {
      const a = Object.assign(document.createElement("a"), { href: ready || (inKakao ? data : URL.createObjectURL(blob)), download: name });
      document.body.append(a); a.click(); a.remove();
      if (a.href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    };
    told.textContent = "";
    if (!onPhone()) { download(); told.textContent = L("결과 사진을 저장했어요. 내려받은 파일에서 확인하세요.", "Result photo saved. Look in your downloads."); return; }
    const sheet = onApple && navigator.canShare?.({ files: [file] }); // 아이폰은 공유 창의 '이미지 저장'이 사진첩으로 바로 감
    shot.innerHTML = `<h2 id="sName">${L("결과 사진", "Your result photo")}</h2><p id="sTold" role="status">${sheet ? L("아래 단추를 누른 뒤 ‘이미지 저장’을 고르면 사진첩에 들어가요.", "Tap the button, then choose “Save Image” to add it to Photos.") : inKakao ? L("저장이 안 되면 사진을 길게 누르거나 ‘브라우저로 열기’를 눌러 주세요.", "If saving does not work, press and hold the photo or tap “Open in browser”.") : L("저장이 안 되면 사진을 길게 눌러 저장하세요.", "If saving does not work, press and hold the photo.")}</p>
      <img alt="${esc(t[0])}" src="${ready || data}">
      <div class="go dock"><button class="btn main" id="sSave" type="button">${L("사진 저장", "Save photo")}</button>${inKakao ? `<button class="btn" id="sOut" type="button">${L("브라우저로 열기", "Open in browser")}</button>` : ""}<button class="btn" id="sClose" type="button">${L("닫기", "Close")}</button></div>`;
    $("sClose").onclick = () => shot.close();
    if (inKakao) $("sOut").onclick = openOutside;
    $("sSave").onclick = async () => {
      if (sheet) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
      download(); $("sTold").textContent = inKakao ? L("저장을 시작했어요. 갤러리나 다운로드 폴더에 사진이 없으면 ‘브라우저로 열기’를 눌러 주세요.", "Saving started. If the photo is not in your gallery or downloads, tap “Open in browser”.") : L("사진을 내려받았어요. 갤러리나 다운로드 폴더에서 확인하세요.", "Photo downloaded. Look in your gallery or downloads."); shot.scrollTop = 0;
    };
    shot.showModal(); shot.scrollTop = 0;
  } catch { told.textContent = L("사진을 만들지 못했어요. 다시 눌러 주세요.", "Could not make the photo. Please try again."); }
  finally { button.disabled = false; }
}
shot.addEventListener("click", e => { if (e.target === shot) shot.close(); });
let picks = [], qProv = null; // qProv : 결과에서 찻집을 고를 시·도. ""이면 전국
const setCup = (part, color) => { $("liquid").setAttribute("y", 276 - 136 * part); $("liquid").style.y = 276 - 136 * part + "px"; $("liquid").setAttribute("fill", color); };
function tally() {
  const p = Object.fromEntries(Object.keys(TYPES).map(k => [k, 0])), want = new Set();
  picks.forEach((a, i) => { const o = ASK[i][1][a]; p[o[1]] += 2; p[o[2]] += 1; if (o[3]) want.add(o[3]); });
  const last = picks.length ? ASK[picks.length - 1][1][picks.at(-1)][1] : "green"; // 동점이면 마지막 답을 따름
  const best = Object.keys(p).sort((a, b) => p[b] - p[a] || (b === last) - (a === last))[0];
  return { best, want };
}
/* 지역 고르기 단추 (오늘의 추천, 차 유형 결과에서 씀) */
const provPills = (name, chosen, all) => `<div class="pills">${(all ? [["", L("전국", "All regions")]] : []).concat(LIVE.map(p => [p.id, provName(p.id)])).map(([id, text]) => `<label><input type="radio" name="${name}" value="${id}"${chosen === id ? " checked" : ""}><span>${text}</span></label>`).join("")}</div>`;
let wantTea = null; // 차 유형 결과에서 '모두 보기'를 누르면 목록에서 고를 차
function goFinder(id) { const hash = id ? "#" + id : ""; if (location.hash === hash || (!id && location.hash === "#")) route(); else location.hash = hash; }
function showQuiz(focus) {
  const i = picks.length, { best, want } = tally();
  setCup(i / ASK.length, TEA[best][1]);
  if (qProv === null) qProv = LIVE.some(p => p.id === cur) ? cur : "";
  if (i < ASK.length) {
    $("ask").innerHTML = `<p class="step">${L(`나의 차 유형 찾기, ${ASK.length}개 중 ${i + 1}번째 질문`, `Find your tea type, question ${i + 1} of ${ASK.length}`, `寻找我的茶类型，第 ${i + 1} 题（共 ${ASK.length} 题）`, `わたしのお茶タイプ診断、${ASK.length}問中 ${i + 1}問目`)}</p><h1 tabindex="-1">${L(ASK[i][0], P().ASK[i][0])}</h1><div class="opts">${ASK[i][1].map((o, n) => `<button data-n="${n}">${L(o[0], P().ASK[i][1][n])}</button>`).join("")}</div>${i ? `<button class="back" id="qBack">${L("이전 질문", "Previous question")}</button>` : ""}`;
  } else {
    const t = TYPES[best], rank = h => CHIPS.reduce((a, c) => a + (want.has(c[0]) && c[2](h) ? 2 : 0), 0) + (h.tea[0] === best ? 1 : 0) + (h.quiet === "busy" ? -2 : 0);
    const day = now().date, sorted = HOUSES.filter(h => (!qProv || h.prov === qProv) && h.tea.includes(best)).sort((a, b) => openFirst(a, b) || rank(b) - rank(a) || luck(a.id, day) - luck(b.id, day));
    const three = qProv ? sorted.slice(0, 3) : sorted.filter((h, i, a) => a.findIndex(x => x.prov === h.prov) === i).slice(0, 3); // 전국이면 서로 다른 시·도에서 한 곳씩
    $("ask").innerHTML = `<p class="step">${L("당신은", "You are")}</p><h1 tabindex="-1">${t[0]}</h1><p class="say">${t[1]}</p><p class="say">${t[2]}</p><div class="go trio"><button class="btn main" id="qShare">${L("친구에게 보내기", "Send to a friend")}</button><button class="btn" id="qSave">${L("결과 저장", "Save result")}</button><button class="btn" id="qAgain">${L("다시 해 보기", "Try again")}</button></div><p class="told" id="told" role="status"></p><h2>${L("이런 찻집은 어때요", "Teahouses for you")}</h2>
      <fieldset class="where-pick"><legend>${L("어느 지역에서 볼까요?", "Which region?")}</legend>${provPills("qp", qProv, true)}</fieldset>
      <div class="picks">${three.length ? three.map(h => card(h)).join("") : `<p class="say">${L("이 지역에는 아직 이 차를 내는 찻집이 없어요.", "No teahouse in this region serves this tea yet.")}</p>`}</div><div class="go"><button class="btn" id="qAll">${L(`${TEA[best][0]} 찻집 모두 보기`, `See all: ${TEA[best][0]}`, `查看全部：${TEA[best][0]}`, `すべて見る：${TEA[best][0]}`)}</button></div>`;
    $("ask").querySelector(".where-pick").onchange = e => { qProv = e.target.value; showQuiz(); };
    $("qAll").onclick = () => { wantTea = best; goFinder(qProv); };
    $("qShare").onclick = () => share(t);
    $("qSave").onclick = () => save(best, t, three);
    $("qAgain").onclick = () => { picks = []; showQuiz(true); };
  }
  if ($("qBack")) $("qBack").onclick = () => { picks.pop(); showQuiz(true); };
  if (focus) { $("ask").querySelector("h1").focus({ preventScroll: true }); scrollTo(0, 0); }
}
$("ask").addEventListener("click", e => { const b = e.target.closest(".opts button"); if (b) { picks.push(+b.dataset.n); showQuiz(true); } });

/* ---------- 오늘의 찻집 추천 ----------
   먼저 시·도를 고르고 질문 여섯 개에 답합니다. [질문, 점수, 답]. 답은 [글, 맞는 찻집인지 보는 함수]이고, 함수가 없으면 어디든 괜찮다는 뜻입니다.
   4번(어느 쪽)과 6번(출발지)의 답은 시·도마다 다르며 regions.js의 today, starts에 있습니다. */
const inArea = (...a) => h => a.includes(h.region), hasMood = m => h => h.mood.includes(m), hasTea = t => h => h.tea.includes(t);
const TODAY = [
  ["누구와 가나요?", 2, [["혼자", h => h.solo], ["친구", h => h.cls || h.mood.includes("exotic") || h.mood.includes("view")], ["연인", h => h.mood.includes("garden") || h.mood.includes("view")], ["가족", h => h.park === "yes" && h.quiet !== "busy"]]],
  ["어떤 풍경을 보고 싶나요?", 4, [["차밭", hasMood("field")], ["바다", h => h.sea], ["정원", hasMood("garden")], ["한옥·옛집", hasMood("hanok")], ["아늑한 실내", hasMood("neat")], ["어디든 좋아요"]]],
  ["어떤 차를 좋아하나요?", 4, [["녹차·말차", hasTea("green")], ["홍차·밀크티", hasTea("black")], ["보이차·우롱차", hasTea("dark")], ["꽃차·블렌딩", hasTea("herb")], ["쌍화차·대추차", hasTea("hanbang")], ["아무 차나 좋아요"]]],
  ["어느 쪽으로 가나요?", 6],
  ["어떤 시간을 보내고 싶나요?", 3, [["조용히 쉬기", h => h.quiet === "quiet"], ["차 배우고 체험하기", h => h.cls], ["예약 없이 편하게 들르기", h => !h.book]]],
  ["어디서 출발하나요?", 0]
];
let tProv = null; // 오늘의 추천을 찾는 시·도
/* 질문 i의 답들: [한국어, 영어, 맞는지 보는 함수, 위도, 경도] */
function opts(i) {
  const p = PROV[tProv] || {};
  if (i === 3) return (p.today || []).map(a => [a[0], a[1], inArea(...a.slice(2))]).concat([["상관없어요", "Anywhere"]]);
  if (i === 5) return (p.starts || []).map(s => [s[0], s[1], null, s[2], s[3]]).concat([["아직 몰라요", "Not sure yet"]]);
  const here = HOUSES.filter(h => h.prov === tProv); // 이 시·도에 한 곳도 없는 보기(예: 서울의 차밭)는 빼요
  return TODAY[i][2].map((o, n) => [o[0], P().TODAY[i][1][n], o[1]]).filter(o => !o[2] || !tProv || here.some(o[2]));
}
/* 출발하는 동네의 가운데에서 찻집까지 직선으로 잰 거리(km). 출발지를 모르면 0 */
const START = 5, kmFrom = h => {
  const [, , , lat, lng] = opts(START)[answers[START]] || []; if (!lat) return 0;
  return Math.max(1, Math.round(Math.hypot((h.lat - lat) * 111, (h.lng - lng) * 111 * PROV[h.prov].K)));
};
const todayText = (i, n) => n === undefined ? L(TODAY[i][0], P().TODAY[i][0]) : L(opts(i)[n][0], opts(i)[n][1]);
let answers = [], advised = false, todayRun = 0, todaySaved = 0; // todayRun: 추천 받기를 누른 횟수 (같은 결과를 두 번 기록하지 않게)

/* 오늘 갈 수 있는 곳만 고르고, 남은 곳이 적은 밤에는 내일 여는 곳에서 고름 */
function openPlaces() {
  const { day, date, min } = now(), here = HOUSES.filter(h => h.prov === tProv);
  const today = here.filter(h => status(h)[0] === "open" && min < toMin(hoursOn(h, day)[1]) - 60);
  if (today.length >= 3) return { list: today, date, state: h => status(h) };
  const next = (day + 1) % 7, nextDate = new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10);
  return {
    late: true, date: nextDate, list: here.filter(h => hoursOn(h, next) && !h.ask?.includes(next) && !(h.until && nextDate > h.until)),
    state: h => ["open", L("내일 ", "Tomorrow ") + hoursOn(h, next).join(L("~", "–"))]
  };
}
/* 점수가 같은 찻집은 날마다 다른 순서로 */
const luck = (id, date) => { let n = 7; for (const c of date + id) n = (n * 31 + c.charCodeAt(0)) % 9973; return n / 9974; };
function advise() {
  const from = openPlaces(), test = i => opts(i)[answers[i]][2];
  const hit = (h, i) => !!test(i)?.(h), wish = [1, 2, 3].filter(test); // 풍경, 차, 지역 가운데 정해서 고른 것
  if (answers[4] === 2) from.list = from.list.filter(h => !h.book); // 예약 없이 간다면 예약제는 빼기
  const score = h => TODAY.reduce((a, q, i) => a + (hit(h, i) ? q[1] : 0), 0) - (h.book ? 1 : 0) - kmFrom(h) * .12 + luck(h.id, from.date);
  const best = from.list.map(h => [score(h), h]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1])
    .filter((h, i) => !i || !wish.length || (!test(3) || hit(h, 3)) && (hit(h, 1) || hit(h, 2) || !test(1) && !test(2))); // 안 맞는 곳으로 세 곳을 채우지 않기
  const why = h => [1, 2, 3, 4].filter(i => hit(h, i)).map(i => i === 3 ? areaName(h) : todayText(i, answers[i])).concat(answers[0] === 0 && h.solo ? L("혼자 가기 좋음", "Good for going alone") : []).join(", ");
  const lack = (list, byAI) => { // 고른 것 가운데 어느 추천에도 없는 것
    const no = wish.filter(i => !list.some(h => hit(h, i))).map(i => todayText(i, answers[i]));
    return no.length ? L(`고르신 것 가운데 찾지 못한 것: ${no.join(", ")}`, `Not found in these picks: ${no.join(", ")}`, `这些推荐中没有找到：${no.join("、")}`, `今回の候補に見つからなかったもの：${no.join("、")}`)
      : byAI || list.some(h => wish.every(i => hit(h, i))) ? "" : L("풍경, 차, 지역이 한 번에 다 맞는 곳은 없어서 가까운 곳으로 골랐어요.", "No open teahouse matches your view, tea and area all together, so these are the closest.");
  };
  return { ...from, best, why, lack };
}
/* 추천한 세 곳의 위치. 번호는 목록의 번호와 같음. 첫 찻집이 있는 시·도의 지도를 씀 */
let mini = [];
function drawMini() {
  const box = $("tMap"), b = box.getBoundingClientRect(); if (!mini.length || !b.width) return;
  const id = mini[0].prov, k = PROV[id].K, F = frameOf(id, k), land = id === "jeju" ? jejuLand : shapeOf(PROV[id].code, k);
  const pts = mini.map(h => ({ h, x: px(h.lng, k), y: py(h.lat) }));
  const u = Math.max(F.w / b.width, F.h / b.height), w = b.width * u, h = b.height * u, vx = F.x + (F.w - w) / 2, vy = F.y + (F.h - h) / 2;
  for (let n = 0; n < 20; n++) for (const a of pts) for (const c of pts) { // 겹친 번호는 조금씩 떼어 놓기
    if (a === c) continue;
    const dx = a.x - c.x || 1, dy = a.y - c.y || 1, d = Math.hypot(dx, dy), gap = 32 * u - d;
    if (gap > 0) { a.x += dx / d * gap / 2; a.y += dy / d * gap / 2; c.x -= dx / d * gap / 2; c.y -= dy / d * gap / 2; }
  }
  const taken = pts.map(p => [p.x - 15 * u, p.y - 15 * u, p.x + 15 * u, p.y + 15 * u]);
  const free = t => t[0] > vx && t[2] < vx + w && t[1] > vy && t[3] < vy + h && !taken.some(o => t[0] < o[2] && t[2] > o[0] && t[1] < o[3] && t[3] > o[1]);
  const label = p => { // 이름은 번호나 다른 이름과 겹치지 않는 곳에
    const f = wide(p.h.name) * 7.5 * u + 2 * u;
    for (const [dx, dy] of [[f + 18 * u, 5 * u], [-f - 18 * u, 5 * u], [0, 33 * u], [0, -21 * u], [f, 31 * u], [-f, 31 * u], [f, -19 * u], [-f, -19 * u]]) {
      const cx = p.x + dx, cy = p.y + dy, t = [cx - f, cy - 15 * u, cx + f, cy + 4 * u];
      if (free(t)) { taken.push(t); return `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="${15 * u}" font-weight="600" fill="#1c2527" stroke="#f3f4ef" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round">${esc(p.h.name)}</text>`; }
    }
    return "";
  };
  box.innerHTML = `<svg viewBox="${vx} ${vy} ${w} ${h}" role="group" aria-label="${L("추천 찻집 위치", "Where the picks are")}"><path d="${land}" fill="none" stroke="#45646d" stroke-width="${180 * F.w / 7120}" stroke-linejoin="round" opacity=".7"/><path d="${land}" fill="#e9ece4"/>${id === "jeju" ? halla("#b4c0b5") : (RIVERS[PROV[id].code] || []).map(r => `<path d="${path(r, k).slice(0, -1)}" fill="none" stroke="#bccdcf" stroke-width="${85 * k / .8}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}${pts.map(label).join("")}${pts.map((p, i) => `<g class="spot" data-id="${p.h.id}" tabindex="0" role="button" aria-label="${i + 1}. ${esc(p.h.name)}"><circle cx="${p.x}" cy="${p.y}" r="${22 * u}" fill="transparent"/><circle class="dot" cx="${p.x}" cy="${p.y}" r="${14 * u}" fill="${i ? "#22363e" : "#e0ab35"}" stroke="#fff" stroke-width="${2.5 * u}"/><text x="${p.x}" y="${p.y + 5 * u}" text-anchor="middle" font-size="${15 * u}" font-weight="600" fill="${i ? "#fff" : "#22282a"}">${i + 1}</text></g>`).reverse().join("")}</svg>`;
}
new ResizeObserver(drawMini).observe($("tMap"));
const openSpot = e => { const s = e.target.closest(".spot"); if (s) { e.preventDefault(); openDetail(s.dataset.id); } };
$("tMap").addEventListener("click", openSpot);
$("tMap").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") openSpot(e); });
/* 친구가 보낸 링크에는 찻집 세 곳이 들어 있음. 예) #today-yawon-heul-tp */
const sentPicks = () => location.hash.split("-").slice(1, 4).map(id => HOUSES.find(h => h.id === id)).filter(Boolean);

/* AI 추천 (시험 중). 내 컴퓨터의 테스트 서버로 열 때만 켜지고, 공개된 웹에서는 위의 점수 방식 그대로입니다.
   보내는 것: 고른 답, 더 바라는 점, 지금 갈 수 있는 찻집 id. 받는 것: { message, picks: [{ id, reason }] } */
const AI = location.origin === "http://localhost:8123" && "/api/";
/* 차 추천 도우미(chat.html) 단추. 공개 웹에서는 정해진 질문으로 고르는 규칙 도우미, 테스트 서버에서는 AI가 답해요 */
document.body.insertAdjacentHTML("beforeend", '<a class="chat-fab" href="chat.html" data-en="Tea helper (Korean)">차 추천 도우미</a>');
let ai = null, aiNote = "", aiTurn = 0; // ai : null 안 씀 / "wait" 기다리는 중 / "fail" 실패 / { message, best, reason } 받음
async function askAI() {
  const turn = ++aiTurn, from = advise(), started = Date.now(), sleep = t => new Promise(r => setTimeout(r, t)); ai = "wait";
  let got = "fail";
  try {
    const res = await fetch(AI + "recommend", { method: "POST", body: JSON.stringify({
      lang, date: from.date, time: from.late ? "tomorrow" : Math.floor(now().min / 60) + ":" + String(now().min % 60).padStart(2, "0"),
      answers: [[L("지역", "Region"), PROV[tProv].ko]].concat(TODAY.map((q, i) => [q[0], opts(i)[answers[i]][0]])), note: aiNote.trim(), open: from.list.map(h => h.id), km: kmFrom(from.list[0]) ? Object.fromEntries(from.list.map(h => [h.id, kmFrom(h)])) : null }) });
    if (!res.ok) throw 0;
    const { id } = await res.json();
    while (turn === aiTurn && Date.now() - started < 60000) {
      await sleep(700);
      const r = await fetch(AI + "result/" + id); if (r.status === 202) continue; if (!r.ok) throw 0;
      const a = await r.json(), picks = a.picks.filter((p, i, all) => from.list.some(h => h.id === p.id) && all.findIndex(x => x.id === p.id) === i).slice(0, 3);
      if (picks.length) got = { message: String(a.message || ""), best: picks.map(p => HOUSES.find(h => h.id === p.id)), reason: Object.fromEntries(picks.map(p => [p.id, String(p.reason || "")]).filter(([id, t]) => backed(HOUSES.find(h => h.id === id), t))) };
      break;
    }
  } catch {}
  if (turn !== aiTurn) return; // 그사이 그만두었음
  ai = got; showToday(location.hash === "#today");
}
/* 추천 카드와 그 아래의 전화 단추, 거리 */
const pick = (h, s, why, i, km = 0) => `<div class="pick-row">${card(h, s, why, !i, i + 1)}<div class="reach">${h.tel ? `<a class="btn" href="tel:${h.tel}" aria-label="${h.name} ${L("전화", "phone")} ${h.tel}">${L("전화", "Call")} ${h.tel}</a>` : `<span>${L("확인된 전화번호가 없어요", "No confirmed phone number")}</span>`}${km ? `<span>${L(`직선거리 약 ${km}km`, `About ${km} km in a straight line`, `直线距离约 ${km} 公里`, `直線距離で約 ${km} km`)}</span>` : ""}</div></div>`;
/* AI가 쓴 글의 숫자(가격, 시간, 전화번호)가 찻집 자료에 있는지 보기 */
const backed = (h, text) => { const facts = JSON.stringify(h) + " " + kmFrom(h) + "km"; return (text.match(/\d[\d,.:-]*\d/g) || []).every(n => facts.includes(n)); };
function showToday(focus) {
  if (!tProv && LIVE.some(p => p.id === cur)) tProv = cur;
  const { date, late } = tProv ? openPlaces() : { date: now().date };
  $("tDate").textContent = new Date(date).toLocaleDateString(L("ko-KR", "en-GB"), { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" });
  $("tTitle").textContent = late ? L("내일의 찻집 추천", "Teahouse picks for tomorrow") : L("오늘의 찻집 추천", "Today's teahouse picks");
  $("tSay").textContent = late ? L(`오늘 ${provName(tProv)}에는 들를 시간이 남은 찻집이 거의 없어요. 내일 여는 곳에서 골라 드려요.`, `Few teahouses in ${provName(tProv)} are open late enough to visit now, so we pick from those open tomorrow.`, `${provName(tProv)}今天还能去的茶馆很少，所以从明天营业的茶馆中为你挑选。`, `${provName(tProv)}で今から立ち寄れる茶房はほとんどないため、明日営業する茶房から選びます。`)
    : L("지역을 고르고 질문 여섯 개에 답하면 오늘 문 여는 찻집 가운데 잘 맞는 곳을 세 곳까지 골라 드려요.", "Choose a region and answer six questions, and we pick up to three teahouses open today.");
  const sent = sentPicks();
  $("tMap").hidden = !advised && !sent.length;
  if (sent.length) {
    $("tTitle").textContent = L("친구가 보낸 찻집 추천", "Teahouse picks from a friend");
    $("tSay").textContent = L("영업 여부는 지금 기준으로 보여 드려요.", "Opening status is shown as of now.");
    $("tBody").innerHTML = `<h2 tabindex="-1" id="tHead">${L("여기 같이 가 볼까요", "Shall we go together?")}</h2><div class="picks">${sent.map((h, i) => pick(h, status(h), "", i)).join("")}</div><div class="go"><a class="btn main" href="#today">${L("나도 추천 받기", "Get my own picks")}</a></div>`;
    mini = sent; drawMini();
  } else if (advised && ai === "wait") {
    $("tMap").hidden = true;
    const tea = TEA[["green", "black", "dark", "herb", "hanbang"][answers[2]] || "green"][1];
    $("tBody").innerHTML = `<div class="brew" aria-hidden="true"><svg viewBox="40 0 320 336"><defs><clipPath id="brewBowl"><path d="M72 120H328C326 220 272 276 200 276S74 220 72 120Z"/></clipPath></defs><ellipse cx="200" cy="318" rx="150" ry="14" fill="#22282a1f"/>
        <g class="mist" fill="none" stroke="#8d9894" stroke-width="5" stroke-linecap="round"><path d="M170 92c-16-20 14-30 0-54"/><path d="M214 96c-16-24 16-36 0-66"/></g>
        <path d="M60 112H340C338 228 280 288 200 288S62 228 60 112Z" fill="#fff" stroke="#c3cac0" stroke-width="3"/><g clip-path="url(#brewBowl)"><g class="fill"><path d="M-80 0Q-45-9-10 0T60 0T130 0T200 0T270 0T340 0T410 0V180H-80Z" fill="${tea}"/></g></g><path d="M152 286h96l8 26H144Z" fill="#d5d9cd"/></svg></div>
      <h2 tabindex="-1" id="tHead">${L("AI가 찻집을 고르고 있어요", "AI is choosing teahouses")}</h2><p class="say" role="status">${L("30초쯤 걸릴 수 있어요. 60초가 지나면 기본 추천을 보여 드려요.", "This can take about 30 seconds. After 60 seconds you will see the standard picks.")}</p>
      <div class="go"><button class="btn" id="tSkip" type="button">${L("기다리지 않고 기본 추천 보기", "Skip and see standard picks")}</button></div>`;
    $("tSkip").onclick = () => { aiTurn++; ai = null; showToday(true); };
  } else if (advised) {
    if (!late) $("tSay").textContent = L(`오늘 문 여는 ${provName(tProv)} 찻집 가운데 고른 답과 가장 잘 맞는 곳이에요.`, `These match your answers best among the ${provName(tProv)} teahouses open today.`, `这些是今天营业的${provName(tProv)}茶馆中，最符合你回答的地方。`, `今日営業している${provName(tProv)}の茶房のうち、回答にいちばん合うお店です。`);
    const byAI = ai?.best, r = advise(), lack = r.lack(byAI || r.best, byAI), said = h => byAI && ai.reason[h.id]; if (byAI) r.best = byAI;
    const line = h => said(h) ? L("AI가 고른 까닭: ", "Why AI picked it: ") + esc(said(h)) : r.why(h) && L("고른 답과 맞는 점: ", "Matches: ") + r.why(h);
    if (byAI) $("tSay").textContent = L("AI가 고른 답과 바라는 점을 읽고 고른 곳이에요.", "AI read your answers and wishes and picked these.");
    $("tBody").innerHTML = `<h2 tabindex="-1" id="tHead">${late ? L("내일은 여기 어때요", "How about here tomorrow?") : L("오늘은 여기 어때요", "How about here today?")}</h2>
      ${byAI && ai.message ? `<p class="say">${esc(ai.message)}</p>` : ai === "fail" ? `<p class="say">${L("AI가 답하지 못해서 기본 추천을 보여 드려요.", "AI did not answer, so here are the standard picks.")}</p>` : ""}
      ${lack && `<p class="say">${lack}</p>`}
      <div class="picks">${r.best.map((h, i) => pick(h, r.state(h), line(h), i, kmFrom(h))).join("")}</div>
      <div class="go"><button class="btn main" id="tSend" type="button">${L("친구에게 보내기", "Send to a friend")}</button><button class="btn" id="tHome" type="button">${L("첫 화면으로 가기", "Go to home")}</button><button class="btn" id="tClear" type="button">${L("처음부터 다시", "Start over")}</button></div><p class="told" id="tTold" role="status"></p>`;
    mini = r.best; drawMini();
    // 오늘의 추천 결과는 내 추천 기록에 남기지 않아요. 기록은 차 추천 도우미 코스만 남아요 (account.js)
    $("tSend").onclick = () => send($("tTitle").textContent, `${$("tDate").textContent} ${$("tTitle").textContent}\n` + r.best.map((h, i) => `${i + 1}. ${h.name} (${provName(h.prov)} ${areaName(h)})`).join("\n"), "#today-" + r.best.map(h => h.id).join("-"), $("tTold"));
    $("tHome").onclick = () => { advised = false; answers = []; aiNote = ""; goFinder(tProv); };
    $("tClear").onclick = () => { advised = false; answers = []; aiNote = ""; showToday(true); };
  } else {
    const q = (i, list) => `<fieldset id="tQ${i}"><legend>${i + 1}. ${todayText(i)}</legend>${list.length ? `<div class="pills">${list.map((o, n) => `<label><input type="radio" name="t${i}" value="${n}"${answers[i] === n ? " checked" : ""}><span>${L(o[0], o[1])}</span></label>`).join("")}</div>` : `<p class="hint">${L("지역을 먼저 골라 주세요.", "Please choose a region first.")}</p>`}</fieldset>`;
    $("tBody").innerHTML = `<form id="tForm"><fieldset id="tQp"><legend>${L("먼저, 어느 지역에서 찾을까요?", "First, which region?")}</legend>${provPills("tp", tProv, false)}</fieldset>
      ${TODAY.map((x, i) => q(i, (i === 3 || i === 5) && !tProv ? [] : opts(i))).join("")}
      ${AI ? `<fieldset><legend>${L("더 바라는 점 (안 적어도 돼요)", "Anything else? (optional)")}</legend><textarea id="tNote" maxlength="200" rows="2" placeholder="${L("예) 부모님이 계단을 힘들어하세요", "e.g. My parents find stairs hard")}">${esc(aiNote)}</textarea></fieldset>` : ""}
      <p class="miss" id="tMiss" role="alert"></p><button class="btn main" id="tGo">${L("추천 받기", "Get my picks")}</button></form>`;
    if (AI) $("tNote").oninput = e => { aiNote = e.target.value; };
    $("tForm").onchange = e => {
      if (e.target.type !== "radio") return;
      if (e.target.name === "tp") { tProv = e.target.value; delete answers[3]; delete answers[5]; showToday(); $("tQp").querySelector("input:checked").focus(); return; }
      answers[+e.target.name.slice(1)] = +e.target.value; $("tMiss").textContent = "";
    };
    $("tForm").onsubmit = e => {
      e.preventDefault();
      if (!tProv) { $("tMiss").textContent = L("어느 지역에서 찾을지 먼저 골라 주세요.", "Please choose a region first."); $("tQp").querySelector("input").focus(); return; }
      const left = TODAY.map((q, i) => i).filter(i => answers[i] === undefined);
      if (left.length) {
        $("tMiss").textContent = L(`아직 답하지 않은 질문이 있어요: ${left.map(i => i + 1 + "번").join(", ")}`, `Please answer question ${left.map(i => i + 1).join(", ")}.`, `还有问题没有回答：第 ${left.map(i => i + 1).join("、")} 题`, `まだ答えていない質問があります：${left.map(i => i + 1 + "問目").join("、")}`);
        $("tQ" + left[0]).querySelector("input").focus(); return;
      }
      advised = true; ai = null; todayRun++; if (AI) askAI(); showToday(true);
    };
  }
  if (focus) { scrollTo(0, 0); (advised ? $("tHead") : $("tTitle")).focus({ preventScroll: true }); }
}

/* ---------- 휴대폰에서 지도와 목록 오가기 ---------- */
const glide = el => el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
$("toList").onclick = () => glide($("count"));
$("toMap").onclick = () => glide($("finder"));
new IntersectionObserver(([e]) => $("toMap").classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(document.querySelector(".sea"));

/* ---------- 첫 화면 글 ---------- */
function setIntro() {
  const n = HOUSES.filter(inView).length, names = LIVE.map(p => provName(p.id));
  $("lead").textContent = cur ? L(`${provName(cur)} 곳곳의 찻집 ${n}곳을 모았습니다.`, `${n} teahouses across ${provName(cur)}.`, `收录了${provName(cur)}各地的 ${n} 家茶馆。`, `${provName(cur)}各地の茶房 ${n} 軒を集めました。`)
    : LIVE.length === PROVS.length ? L(`전국 ${PROVS.length}개 시·도의 찻집 ${n}곳이 있어요. 지도에서 지역을 골라 보세요.`, `${n} teahouses across all ${PROVS.length} regions of Korea. Pick a region on the map.`, `收录了韩国全部 ${PROVS.length} 个地区的 ${n} 家茶馆。请在地图上选择地区。`, `韓国全 ${PROVS.length} 地域の茶房 ${n} 軒。地図で地域を選んでください。`)
    : L(`지금은 ${names.join(", ")}의 찻집 ${n}곳이 있어요. 지도에서 지역을 골라 보세요.`, `${n} teahouses in ${names.join(" and ")} so far. Pick a region on the map.`, `目前收录了${names.join("、")}的 ${n} 家茶馆。请在地图上选择地区。`, `今は${names.join("、")}の茶房 ${n} 軒があります。地図で地域を選んでください。`);
  $("back").hidden = !cur;
  $("checked").textContent = checkedList(HOUSES.filter(inView));
  $("kostat").hidden = cur === "jeju";
}

/* ---------- 한국어와 영어 바꾸기 ----------
   누르면 새로 고치지 않고 모든 글을 바꿉니다. 고른 조건, 지도 위치, 테스트 답은 그대로 둡니다. */
const copy = x => JSON.parse(JSON.stringify(x));
const KO = copy({ MOOD, QUIET, PARK, TYPES });
const teaKo = Object.fromEntries(Object.entries(TEA).map(([k, v]) => [k, v[0]])), chipKo = CHIPS.map(c => c[1]);
const words = {}; // 검색은 어느 언어로 해도 찾게 여러 언어를 함께 담음
for (const h of HOUSES) {
  const e = EN.HOUSES[h.id] || {}, p = PROV[h.prov], a = areaPair(h);
  h.ko = { ...h };
  words[h.id] = [h.name, h.addr, p.ko, a[0], h.desc, ...h.menu, ...h.tea.map(t => TEA[t][0]),
    e.name, e.addr, p.en, a[1], e.desc, ...(e.menu || []), ...h.tea.map(t => EN.TEA[t])].join("");
}
/* zh.js, ja.js 불러오기: 영어 묶음(EN)을 바탕으로 그 언어 글을 덮어써요.
   찻집 글은 H 사전(영어 문장 → 번역)으로 바꾸고, 없는 문장은 영어로 둬요. 이름과 주소는 영어 그대로예요. */
const loading = {};
function loadLang(l) {
  if (l === "ko" || PACKS[l] || !LANGS[l]) return Promise.resolve();
  return loading[l] ||= new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = `${l}.js?v=${document.querySelector('script[src*="app.js?v="]')?.getAttribute("src").split("v=")[1] || 1}`; // app.js와 같은 버전 표시
    sc.onload = () => {
      const X = self.I18N?.[l]; if (!X) return no();
      const H = X.H || {}, t = v => Array.isArray(v) ? v.map(t) : typeof v === "string" ? (H[v] ?? v) : v;
      const pack = { ...EN, ...X, T: X.T || {}, HOUSES: {} };
      for (const id in EN.HOUSES) { const e = EN.HOUSES[id], o = {}; for (const k in e) o[k] = k === "name" || k === "addr" ? e[k] : t(e[k]); pack.HOUSES[id] = o; }
      PACKS[l] = pack;
      for (const h of HOUSES) { const e = pack.HOUSES[h.id] || {}; words[h.id] += [e.desc, ...(e.menu || []), ...h.tea.map(k => pack.TEA[k]), tr2(pack, PROV[h.prov].en), tr2(pack, areaPair(h)[1])].join(""); }
      ok();
    };
    sc.onerror = () => { delete loading[l]; no(); };
    document.head.append(sc);
  });
}
const tr2 = (pack, s) => pack.T?.[s] ?? s;
const fixed = [...document.querySelectorAll("[data-en]")].map(el => [el, el.dataset.at, el.dataset.at ? el.getAttribute(el.dataset.at) : el.innerHTML]);
function applyLang() {
  document.documentElement.lang = LANGS[lang][1];
  document.title = L("다실 지도", "Dasil Map");
  for (const [el, at, ko] of fixed) at ? el.setAttribute(at, L(ko, el.dataset.en)) : el.innerHTML = L(ko, el.dataset.en);
  Object.assign(MOOD, L(KO, P()).MOOD); Object.assign(QUIET, L(KO, P()).QUIET);
  Object.assign(PARK, L(KO, P()).PARK); Object.assign(TYPES, L(KO, P()).TYPES);
  for (const k in TEA) TEA[k][0] = L(teaKo, P().TEA)[k];
  CHIPS.forEach((c, i) => c[1] = L(chipKo[i], P().CHIPS[c[0]]));
  for (const h of HOUSES) Object.assign(h, L(h.ko, P().HOUSES[h.id]));
  fillAreas();
  $("chips").innerHTML = CHIPS.map(c => `<button type="button" id="c-${c[0]}" data-k="${c[0]}" aria-pressed="${on.has(c[0])}">${c[1]}</button>`).join("");
  $("legend").innerHTML = Object.values(TEA).map(t => `<span>${cupIcon(t[1])}${t[0]}</span>`).join("") + `<span>${cupIcon("#66757a")}${L("차 종류 확인 필요", "Tea type unconfirmed")}</span>`;
  $("langNow").textContent = LANGS[lang][0];
  document.querySelectorAll("#langMenu [data-lang]").forEach(b => b.setAttribute("aria-checked", b.dataset.lang === lang));
  setIntro();
  navMine();
  dispatchEvent(new CustomEvent("jd-lang", { detail: lang })); // account.js 같은 다른 글도 바꾸게 알려요
}
const keep = v => { try { return v ? localStorage.setItem("lang", v) : localStorage.getItem("lang"); } catch { return null; } };
/* 언어 단추 하나를 누르면 네 가지 언어 중에서 고르는 작은 메뉴가 열려요 */
const langBtn = $("lang"), langMenu = $("langMenu");
const menuOpen = open => { langMenu.hidden = !open; langBtn.setAttribute("aria-expanded", open); if (open) (langMenu.querySelector('[aria-checked="true"]') || langMenu.querySelector("button")).focus(); };
langBtn.onclick = () => menuOpen(langMenu.hidden);
document.addEventListener("click", e => { if (!langMenu.hidden && !e.target.closest(".langbox")) menuOpen(false); });
langMenu.addEventListener("keydown", e => {
  const items = [...langMenu.querySelectorAll("button")], i = items.indexOf(document.activeElement);
  if (e.key === "Escape") { menuOpen(false); langBtn.focus(); }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
});
async function setLang(l) {
  if (!LANGS[l]) l = "ko";
  try { await loadLang(l); } catch { alert("Could not load this language. Please check your connection."); return; }
  lang = l; keep(l); applyLang(); render();
  if (!$("quiz").hidden) showQuiz();
  if (!$("today").hidden) showToday();
  if (!$("mine").hidden) showMine();
}
langMenu.addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b) return; menuOpen(false); langBtn.focus(); setLang(b.dataset.lang); });
const asked = new URLSearchParams(location.search).get("lang"); // 언어를 정해 보낸 링크는 그 언어로 열기
if (LANGS[asked]) {
  keep(asked);
  try { history.replaceState(null, "", location.pathname + location.hash); } catch {}
}
const firstLang = LANGS[asked] ? asked : LANGS[keep()] ? keep() : "ko";
lang = firstLang === "en" ? "en" : "ko"; // 중국어·일본어는 글 묶음을 불러온 뒤에 바꿔요 (맨 아래)

/* ---------- 화면 전환 ----------
   #seoul, #jeju 처럼 시·도 id를 주소에 쓰면 그 시·도 지도가 열리고, 주소가 비면 전국 지도입니다. */
let ready = false, ready2 = false;
/* #mine 같은 주소로 열면 브라우저가 이름이 같은 칸까지 화면을 내려서 위쪽 메뉴가 가려져요. 다 불러온 뒤 맨 위로 돌려요 */
if (/^#(mine|today|quiz)\b/.test(location.hash)) { try { history.scrollRestoration = "manual"; } catch {} const top = () => scrollTo(0, 0); addEventListener("load", () => { top(); requestAnimationFrame(top); setTimeout(top, 60); }, { once: true }); }
function setProv(id) { cur = id; clearAll(); fillAreas(); drawBase(); setIntro(); render(false); }
function route() {
  const page = { "#quiz": "quiz", "#today": "today", "#mine": "mine" }[location.hash.split("-")[0]] || "finder";
  for (const id of ["finder", "quiz", "today", "mine"]) $(id).hidden = id !== page;
  const fab = document.querySelector(".chat-fab"); if (fab) fab.hidden = page !== "finder"; // 질문 단추를 가리지 않게 첫 화면에만
  for (const [nav, id] of [["navFind", "finder"], ["navQuiz", "quiz"], ["navMine", "mine"]]) id === page ? $(nav).setAttribute("aria-current", "page") : $(nav).removeAttribute("aria-current");
  scrollTo(0, 0);
  if (page === "quiz") {
    const [, given, then] = location.hash.split("-"); // 카카오톡에서 넘어온 답
    if (given?.length === ASK.length && [...given].every((n, i) => ASK[i][1][n])) {
      picks = [...given].map(Number);
      try { history.replaceState(null, "", "#quiz"); } catch {}
    }
    showQuiz();
    if (then === "save" && picks.length === ASK.length) $("qSave").click();
  } else if (page === "today") showToday();
  else if (page === "mine") { showMine(); $("mQ").value || $("mTitle").focus({ preventScroll: true }); if (ready2) syncAll(); }
  else {
    const [id, house] = location.hash.slice(1).split("."), want = LIVE.some(p => p.id === id) ? id : null; // #seoul.sicha 처럼 찻집 id를 붙이면 그 찻집 상세가 열려요
    if (want !== cur || !ready) { ready = true; setProv(want); }
    if (house && HOUSES.some(h => h.id === house && h.prov === want)) setTimeout(() => openDetail(house), 0);
    if (wantTea) { clearAll(); $("fTea").value = wantTea; wantTea = null; render(true); }
    drawPins();
  }
}
addEventListener("hashchange", route);
applyLang();
drawBase(); render(false); // 다른 화면으로 먼저 열어도 지도가 준비되게
route(); ready2 = true;
if (firstLang === "zh" || firstLang === "ja") setLang(firstLang);
}
