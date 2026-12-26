/* 가입·로그인과 내 추천 기록. 가입자와 기록은 Supabase(데이터베이스 서비스)에 저장해요.
   제주다실(kminsu991/jeju-dasil)의 account.js를 옮겨 온 것이고, **제주다실과 같은 Supabase 프로젝트**를 써요.
   그래서 한 아이디로 두 사이트에 모두 로그인하고, 내 찻집과 내 추천 기록도 함께 쓰여요. 표와 규칙은 jeju-dasil 저장소의 supabase.sql 하나예요.
   가짜 이메일 끝(@jeju-dasil.invalid)은 그 supabase.sql 의 가입 검사와 맞아야 하니 바꾸지 마세요.
   - 두 사이트가 같은 주소(kminsu991.github.io)에 있을 수 있어서, 브라우저 저장 이름은 jd_ 대신 dm_ 으로 시작해요(로그인 상태는 사이트마다 따로예요).
   - 처음 화면에서 '로그인 없이 쓰기' / '로그인하고 쓰기'를 골라요.
   - 가입은 아이디와 비밀번호만 받아요. Supabase Auth 에는 '아이디@jeju-dasil.invalid' 형태의 가짜 이메일로 넣어요(메일은 가지 않아요).
     비밀번호는 Supabase 가 되돌릴 수 없는 해시(bcrypt)로 저장해요.
   - 로그인하면 차 도우미의 코스 카드만 records 표에 남겨요(날짜·시간, 조건, 찻집과 이유). 오늘의 추천은 남기지 않아요.
     '내 추천 기록'에서 목록을 보고, 하나를 열어 자세히 보고, 지울 수 있어요. 로그인 없이 쓰면 아무것도 보내지 않아요.
   - 여기에는 공개용 키(publishable)만 있어요. 이 키로는 접근 규칙(RLS) 때문에 자기 기록만 읽고 쓸 수 있어요.
     관리자용 키(secret / service_role)는 절대 이 파일이나 저장소에 넣지 마세요.
   - 로그인하면 찻집 메모(마신 차, 맛과 느낌, 사진)도 place_memos 표와 memo-photos 저장소에 올려요(supabase-memos.sql).
   - 브라우저(localStorage)에 남는 것: 로그인 정보 'dm_auth', 처음 창에서 고른 것 'dm_mode'(한 번 고르면 다시 묻지 않아요),
     이 기기에 있는 목록과 메모의 주인 'dm_owner'(Supabase 사용자 id). 로그아웃하거나 로그인이 저절로 풀리면 지워서 그 사람의 기록을 숨겨요.
     저절로 풀렸을 때는 'dm_expired'를 남겨서, 내 찻집 화면에 다시 로그인하라고 알려 줘요.
   - 로그아웃은 지금 기기만 해요(scope=local). 다른 기기의 로그인은 그대로예요.
   - 서버에 잠깐 문제가 있거나 인터넷이 끊긴 것만으로는 로그아웃하지 않아요. 서버가 로그인을 분명히 거절했을 때(400·401·403)만 풀어요.
   - 창(dialog)을 열면 뒤로 가기 한 번으로 닫히게 해요(맨 위 showModal 부분). */

/* 창이 열려 있을 때 휴대폰의 뒤로 가기를 누르면 화면이 넘어가지 않고 창만 닫혀요. 이 사이트의 모든 dialog 에 적용돼요.
   창을 열 때 방문 기록을 하나 더하고, 창을 단추로 닫으면 그 기록을 도로 빼요. */
(() => {
  const open = [], proto = window.HTMLDialogElement?.prototype; if (!proto) return;
  let skip = 0;
  const track = d => {
    if (open.includes(d)) return;
    open.push(d);
    try { history.pushState({ dlg: open.length }, ""); } catch {}
    d.addEventListener("close", () => {
      const i = open.indexOf(d); if (i >= 0) open.splice(i, 1);
      if (d._byBack) { d._byBack = false; return; }
      if (history.state?.dlg > open.length) { skip++; history.back(); }
    }, { once: true });
  };
  const orig = proto.showModal;
  proto.showModal = function () { orig.call(this); if (!this.dataset.noback) track(this); };
  window.trackDialog = d => { delete d.dataset.noback; if (d.open) track(d); };
  addEventListener("popstate", e => {
    if (skip) { skip--; return; }
    const at = e.state?.dlg || 0;
    if (open.length > at) { const d = open[open.length - 1]; d._byBack = true; d.close(); }
    else if (at > open.length) { skip++; history.back(); } // 이미 닫은 창의 기록은 건너뛰어요
  });
  try { if (history.state?.dlg) history.replaceState(null, ""); } catch {}
})();
(() => {
  window.saveRecord = () => null; window.markChosen = () => {};
  // 제주다실(jeju-dasil/account.js)과 같은 값이에요. 공개용(publishable) 키라 저장소에 있어도 괜찮아요.
  const SB = "https://qykmirgkbrsjrxyceuwe.supabase.co", KEY = "sb_publishable_FZO_cpYqUG2VzxtjO4Yy5A_mXEjJ9g2", MAIL = "@jeju-dasil.invalid";

  // 화면 언어(app.js가 정함)에 맞는 글. 중국어·일본어는 아래 사전에서 영어 글로 찾아요. 없으면 영어로 보여요.
  const ZH = {
    "4–20 lowercase letters, numbers or _": "4~20 位小写英文字母、数字或 _", "8–64 characters": "8~64 个字符", "Area": "地区", "Back to list": "返回列表", "Back": "返回",
    "Cancel": "取消", "Chosen": "已选定", "Close": "关闭", "Confirm password": "确认密码", "Could not reach the server. Check your connection.": "无法连接服务器，请检查网络。",
    "Delete this record": "删除这条记录", "Delete this record? This cannot be undone.": "要删除这条记录吗？删除后无法恢复。", "Delete": "删除", "Getting around": "交通方式",
    "How would you like to use Dasil Map?": "你想怎样使用茶室地图？", "ID": "账号", "Loading…": "正在加载…", "Log in and use": "登录后使用", "Log in": "登录", "Log out": "退出登录",
    "Logged in.": "已登录。", "My conditions": "我说的条件", "My picks": "我的推荐记录", "No conditions": "没有条件", "No picks yet. Get a course from the tea helper.": "还没有推荐记录。在选茶助手里获得路线后会保存在这里。",
    "No reason saved.": "没有保存推荐理由。", "Not given": "未说明", "Other": "其他", "Password": "密码", "Picked by AI": "AI 推荐", "Picked by rules": "按规则推荐", "Picks and reasons": "推荐的茶馆和理由",
    "Please try again later.": "请稍后再试。", "Record deleted.": "记录已删除。", "Sign up and start": "注册并开始", "Sign up": "注册", "Signed up. Your picks will be saved from now on.": "注册成功。从现在起会保存你的推荐记录。", "Tea helper": "选茶助手", "That ID is taken. Please try another.": "这个账号已被使用，请换一个。",
    "The ID or password is not correct.": "账号或密码不正确。", "The two passwords do not match.": "两次输入的密码不一致。", "This record was already deleted.": "这条记录已被删除。", "Time": "可用时间",
    "Today's picks": "今日推荐", "Too many tries. Please wait a minute.": "尝试次数过多，请稍后再试。", "Use 4–20 lowercase letters, numbers or _ for your ID.": "账号请使用 4~20 位小写英文字母、数字或 _。",
    "Use 8–64 characters for your password.": "密码请使用 8~64 个字符。", "Use without logging in": "不登录直接使用", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.": "我们不会询问你的姓名、电话或邮箱。密码只以无法还原的哈希形式保存。",
    "With": "同行", "You can keep up to 100 records. Delete old ones to save more.": "最多可保存 100 条记录。删除旧记录后可以继续保存。", "You chose this course": "你选定了这条路线",
    "You were logged out. Please log in again.": "登录已失效，请重新登录。"
  };
  const JA = {
    "4–20 lowercase letters, numbers or _": "英小文字・数字・_ で4〜20文字", "8–64 characters": "8〜64文字", "Area": "エリア", "Back to list": "一覧に戻る", "Back": "戻る",
    "Cancel": "やめる", "Chosen": "決定", "Close": "閉じる", "Confirm password": "パスワード（確認）", "Could not reach the server. Check your connection.": "サーバーにつながりませんでした。接続を確認してください。",
    "Delete this record": "この記録を消す", "Delete this record? This cannot be undone.": "この記録を消しますか？消すと元に戻せません。", "Delete": "消す", "Getting around": "移動手段",
    "How would you like to use Dasil Map?": "茶室マップをどのように使いますか？", "ID": "ID", "Loading…": "読み込み中…", "Log in and use": "ログインして使う", "Log in": "ログイン", "Log out": "ログアウト",
    "Logged in.": "ログインしました。", "My conditions": "伝えた条件", "My picks": "おすすめ記録", "No conditions": "条件なし", "No picks yet. Get a course from the tea helper.": "まだ記録がありません。お茶案内でコースを受け取るとここに残ります。",
    "No reason saved.": "理由は残っていません。", "Not given": "伝えていない", "Other": "その他", "Password": "パスワード", "Picked by AI": "AIが選んだ", "Picked by rules": "ルールで選んだ", "Picks and reasons": "おすすめの茶房と理由",
    "Please try again later.": "しばらくしてからもう一度お試しください。", "Record deleted.": "記録を消しました。", "Sign up and start": "登録して始める", "Sign up": "新規登録", "Signed up. Your picks will be saved from now on.": "登録しました。これからはおすすめが記録されます。", "Tea helper": "お茶案内", "That ID is taken. Please try another.": "このIDはすでに使われています。別のIDにしてください。",
    "The ID or password is not correct.": "IDまたはパスワードが違います。", "The two passwords do not match.": "2つのパスワードが一致しません。", "This record was already deleted.": "この記録はすでに消されています。", "Time": "使える時間",
    "Today's picks": "今日のおすすめ", "Too many tries. Please wait a minute.": "試した回数が多すぎます。少し待ってからもう一度お試しください。", "Use 4–20 lowercase letters, numbers or _ for your ID.": "IDは英小文字・数字・_ で4〜20文字にしてください。",
    "Use 8–64 characters for your password.": "パスワードは8〜64文字にしてください。", "Use without logging in": "ログインせずに使う", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.": "名前・電話番号・メールアドレスは聞きません。パスワードは元に戻せないハッシュでのみ保存します。",
    "With": "同行者", "You can keep up to 100 records. Delete old ones to save more.": "記録は100件まで残せます。古い記録を消すとまた残せます。", "You chose this course": "このコースに決めました",
    "You were logged out. Please log in again.": "ログインが切れました。もう一度ログインしてください。"
  };
  const T = (ko, en, zh, ja) => { const l = document.documentElement.lang; return l === "en" ? en : l === "zh-Hans" ? (zh ?? ZH[en] ?? en) : l === "ja" ? (ja ?? JA[en] ?? en) : ko; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = (v) => { try { return v === undefined ? localStorage.getItem("dm_mode") : localStorage.setItem("dm_mode", v); } catch { return null; } };
  const owner = (v) => { try { if (v === undefined) return localStorage.getItem("dm_owner"); v ? localStorage.setItem("dm_owner", v) : localStorage.removeItem("dm_owner"); } catch { return null; } };
  const lapsed = (v) => { try { if (v === undefined) return !!localStorage.getItem("dm_expired"); v ? localStorage.setItem("dm_expired", "1") : localStorage.removeItem("dm_expired"); } catch { return false; } };
  const uid = t => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || null; } catch { return null; } };
  const auth = (v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("dm_auth") || "null"); v ? localStorage.setItem("dm_auth", JSON.stringify(v)) : localStorage.removeItem("dm_auth"); } catch { return null; } };
  const cut = (s, n) => s == null || s === "" ? null : String(s).slice(0, n);

  // Supabase 에 요청을 보내요. 로그인했으면 그 사람의 토큰을 함께 보내서, 접근 규칙이 그 사람 것만 열어 줘요.
  async function call(path, { method = "GET", body, token, prefer } = {}) {
    const h = { apikey: KEY };
    if (body) h["Content-Type"] = "application/json";
    if (token) h.Authorization = "Bearer " + token;
    if (prefer) h.Prefer = prefer;
    try {
      const text = body ? JSON.stringify(body) : undefined;
      // keepalive: 저장을 누르고 바로 나가도 보내던 요청을 끝까지 보내요 (작은 요청만)
      const r = await fetch(SB + path, { method, headers: h, body: text, keepalive: method !== "GET" && (text || "").length < 20000, signal: AbortSignal.timeout?.(20000) });
      const t = await r.text(); let data = null; try { data = t ? JSON.parse(t) : null; } catch { }
      if (r.status === 401 && token) { const s = auth(); if (s?.access_token === token) auth({ ...s, expires_at: 0 }); } // 다음 요청 때 새 토큰을 받아요
      return { status: r.status, data };
    } catch { return { status: 0, data: null }; }
  }
  const keep = d => {
    if (!d?.access_token) return null;
    const s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || (Date.now() / 1000 + (d.expires_in || 3600)), id: (d.user?.email || "").split("@")[0] || auth()?.id || "" };
    auth(s); owner(uid(s.access_token)); lapsed(false); return s;
  };
  const fresh = s => s.expires_at * 1000 - 60000 > Date.now();
  // 토큰이 곧 끝나면 새로 받아요. 여러 요청이 한꺼번에 와도(다른 탭 포함) 한 번만 받아요.
  let renewing = null;
  async function token() {
    const s = auth(); if (!s) return null;
    if (fresh(s)) return s.access_token;
    renewing = renewing || (navigator.locks?.request ? navigator.locks.request("dm_refresh", renew) : renew()).catch(() => null).finally(() => { renewing = null; });
    return renewing;
  }
  async function renew() {
    const s = auth(); if (!s) return null;
    if (fresh(s)) return s.access_token; // 다른 탭이 방금 받아 뒀어요
    const r = await call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } });
    const now = auth(); if (!now) return null; // 기다리는 사이에 로그아웃했으면 되살리지 않아요
    if (now.refresh_token !== s.refresh_token) return fresh(now) ? now.access_token : null;
    if (r.status === 200 && r.data?.access_token) return keep(r.data).access_token;
    if ([400, 401, 403].includes(r.status)) expired(); // 서버가 분명히 거절했을 때만 로그인을 풀어요
    return null;
  }
  const code = r => {
    const d = r.data || {}, c = d.error_code || d.code || "", m = String(d.msg || d.message || d.error_description || "");
    if (r.status === 0) return "net";
    if (r.status === 429 || c === "over_request_rate_limit") return "locked";
    if (c === "user_already_exists" || /already registered/i.test(m)) return "id_taken";
    if (c === "weak_password") return "pw_rule";
    if (c === "invalid_credentials" || /invalid login/i.test(m)) return "wrong";
    if (/record_limit/.test(m)) return "full";
    if (r.status === 401 || c === "PGRST301" || /JWT/i.test(m)) return "need_login";
    return "etc";
  };
  const row = x => ({ id: x.id, at: x.created_at, from: x.source, by: x.method, conditions: { move: x.cond_move, time: x.cond_time, who: x.cond_who, area: x.cond_area, extra: x.cond_extra || [] }, places: x.places || [], memo: x.memo, chosen: x.chosen });
  // 화면에서 쓰는 요청들. 결과는 예전 테스트 서버와 같은 모양({ id } / { records } / { ok } / { error })으로 돌려줘요.
  const api = async (path, body, method) => {
    if (path === "signup" || path === "login") {
      const r = await call(path === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password", { method: "POST", body: { email: body.id + MAIL, password: body.pw } });
      const s = r.status === 200 && keep(r.data);
      return s ? { id: s.id } : { error: code(r) };
    }
    if (path === "logout") { const t = auth()?.access_token; auth(null); owner(null); lapsed(false); if (t) await call("/auth/v1/logout?scope=local", { method: "POST", token: t }); return { ok: true }; }
    const t = await token(); if (!t) return { error: "need_login" };
    let r;
    if (path === "records" && !body) {
      r = await call("/rest/v1/records?select=*&order=created_at.desc&limit=100", { token: t });
      return r.status === 200 ? { records: r.data.map(row) } : { error: code(r) };
    }
    if (path === "records") {
      const c = body.conditions || {};
      r = await call("/rest/v1/records?select=id", { method: "POST", token: t, prefer: "return=representation", body: {
        source: body.from, method: body.by, cond_move: cut(c.move, 30), cond_time: cut(c.time, 30), cond_who: cut(c.who, 30), cond_area: cut(c.area, 30),
        cond_extra: (c.extra || []).filter(Boolean).slice(0, 8).map(x => cut(x, 30)),
        places: (body.places || []).slice(0, 3).map(p => ({ order: p.order, id: p.id, name: cut(p.name, 40), reason: cut(p.reason, 200) })),
        memo: cut(body.memo, 300) } });
      return r.status === 201 && r.data?.[0] ? { id: r.data[0].id } : { error: code(r) };
    }
    const [, id, chosen] = path.match(/^records\/([0-9a-f-]{36})(\/chosen)?$/) || [];
    if (!id) return { error: "etc" };
    r = await call("/rest/v1/records?id=eq." + id + "&select=id", chosen ? { method: "PATCH", token: t, prefer: "return=representation", body: { chosen: true } } : { method: method || "DELETE", token: t, prefer: "return=representation" });
    if (r.status !== 200) return { error: code(r) };
    return r.data?.length ? { ok: true } : { error: "not_found" }; // 남의 기록이나 이미 지운 기록은 규칙 때문에 0개로 돌아와요
  };
  const ERR = {
    id_rule: ["아이디는 영어 소문자, 숫자, _ 로 4~20자로 써 주세요.", "Use 4–20 lowercase letters, numbers or _ for your ID."],
    pw_rule: ["비밀번호는 8~64자로 써 주세요.", "Use 8–64 characters for your password."],
    id_taken: ["이미 쓰고 있는 아이디예요. 다른 아이디를 써 주세요.", "That ID is taken. Please try another."],
    wrong: ["아이디나 비밀번호가 맞지 않아요.", "The ID or password is not correct."],
    locked: ["여러 번 틀려서 1분 동안 로그인할 수 없어요. 잠시 뒤에 다시 해 주세요.", "Too many tries. Please wait a minute."],
    same: ["두 비밀번호가 서로 달라요.", "The two passwords do not match."],
    need_login: ["로그인이 풀렸어요. 다시 로그인해 주세요.", "You were logged out. Please log in again."],
    not_found: ["이미 지워진 기록이에요.", "This record was already deleted."],
    full: ["기록은 100개까지 남아요. 지난 기록을 지우면 다시 남길 수 있어요.", "You can keep up to 100 records. Delete old ones to save more."],
    net: ["서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.", "Could not reach the server. Check your connection."]
  };
  const err = code => T(...(ERR[code] || ["잠시 뒤에 다시 해 주세요.", "Please try again later."]));
  const FROM = { chat: ["차 도우미", "Tea helper"], today: ["오늘의 추천", "Today's picks"] }, BY = { ai: ["AI가 고름", "Picked by AI"], rule: ["규칙으로 고름", "Picked by rules"] };
  const two = n => String(n).padStart(2, "0"), hm = d => `${two(d.getHours())}:${two(d.getMinutes())}`;
  const when = at => { const d = new Date(at); return `${d.getMonth() + 1}/${d.getDate()} ${hm(d)}`; };
  const full = at => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${hm(d)}`; };
  const condText = c => [c.move, c.time, c.who, c.area].filter(Boolean).join(" · ") || T("조건 없음", "No conditions");

  let me = auth()?.id || null, view = "choose", cache = []; // 로그인 정보가 있으면 서버에 물어보기 전에도 로그인한 것으로 보여 줘요
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "acct-btn";
  document.querySelector(".top nav")?.append(btn);
  const dlg = document.createElement("dialog"); dlg.className = "acct"; dlg.setAttribute("aria-labelledby", "acctTitle");
  document.body.append(dlg);
  const ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const label = () => { const t = me ? T("내 추천 기록", "My picks") : T("로그인", "Log in"); btn.innerHTML = ICON + `<span class="t">${t}</span>`; btn.setAttribute("aria-label", t); btn.classList.toggle("in", !!me); };

  // 아래쪽에 잠깐 보이는 알림. act: [단추 글, 할 일]
  let toastEl = null, toastT = 0;
  const toast = window.jdToast = (text, act) => {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.append(toastEl); }
    toastEl.textContent = text; toastEl.hidden = false; clearTimeout(toastT);
    if (act) { const b = document.createElement("button"); b.type = "button"; b.textContent = act[0]; b.onclick = () => { toastEl.hidden = true; act[1](); }; toastEl.append(b); }
    toastT = setTimeout(() => { toastEl.hidden = true; }, act ? 12000 : 4500);
  };
  // 서버가 로그인을 거절했어요. 그 사람의 기록은 숨기고(못 올린 것은 app.js 가 보관해요) 다시 로그인하라고 알려 줘요
  function expired() {
    auth(null); owner(null); lapsed(true); if (!me) return;
    me = null; cache = []; label(); tell("expired");
    toast(T("로그인이 풀렸어요. 다시 로그인하면 내 기록이 보여요.", "You were logged out. Log in again to see your records.", "登录已失效。重新登录后即可看到你的记录。", "ログインが切れました。もう一度ログインすると記録が見られます。"), [T("다시 로그인", "Log in again", "重新登录", "もう一度ログイン"), () => show("login")]);
  }

  // 첫 화면으로: 다실 지도 첫 화면(index.html)에서는 맨 위 찻집 찾기 화면, 차 도우미(chat.html)에서는 그 자리에 머물러요
  function home() {
    if (/chat\.html$/.test(location.pathname)) return;
    if (location.hash) location.hash = "";
    scrollTo(0, 0);
  }
  function show(v, msg = "", one = null) {
    view = v;
    if (v === "choose") {
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("다실 지도를 어떻게 쓸까요?", "How would you like to use Dasil Map?")}</h2>
        <button type="button" class="way" id="aGuest"><b>${T("로그인 없이 쓰기", "Use without logging in")}</b><span>${T("바로 써요. 찜과 메모는 이 기기에만 저장돼요.", "Start right away. Your list and notes are saved on this device only.", "马上开始使用。收藏和笔记只保存在这台设备上。", "すぐに使えます。保存した茶房とメモはこの端末だけに残ります。")}</span></button>
        <button type="button" class="way main" id="aLogin"><b>${T("로그인하고 쓰기", "Log in and use")}</b><span>${T("찜과 메모, 추천받은 코스를 아이디에 저장해요. 다른 기기에서도 볼 수 있어요.", "Your list, notes and tea helper courses are saved to your ID, so you can see them on other devices.", "收藏、笔记和推荐路线会保存到你的账号，在其他设备上也能看到。", "保存した茶房、メモ、おすすめコースをIDに保存します。ほかの端末でも見られます。")}</span></button></div>`;
      dlg.querySelector("#aGuest").onclick = () => { store("guest"); dlg.close(); };
      dlg.querySelector("#aLogin").onclick = () => show("login");
    } else if (v === "login" || v === "signup") {
      const up = v === "signup";
      dlg.innerHTML = `<form class="acct-in" id="aForm" novalidate>
        <h2 id="acctTitle">${up ? T("가입하기", "Sign up") : T("로그인", "Log in")}</h2>
        <div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="${!up}" data-v="login">${T("로그인", "Log in")}</button><button type="button" role="tab" aria-selected="${up}" data-v="signup">${T("가입", "Sign up")}</button></div>
        <label>${T("아이디", "ID")}<input id="aId" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label>
        ${up ? `<p class="hint">${T("영어 소문자, 숫자, _ 로 4~20자", "4–20 lowercase letters, numbers or _")}</p>` : ""}
        <label>${T("비밀번호", "Password")}<input id="aPw" type="password" autocomplete="${up ? "new-password" : "current-password"}" maxlength="64" required></label>
        ${up ? `<p class="hint">${T("8~64자", "8–64 characters")}</p><label>${T("비밀번호 확인", "Confirm password")}<input id="aPw2" type="password" autocomplete="new-password" maxlength="64" required></label>` : ""}
        <p class="miss" id="aMsg" role="alert">${esc(msg)}</p>
        <button class="btn main" id="aGo">${up ? T("가입하고 시작하기", "Sign up and start") : T("로그인", "Log in")}</button>
        <p class="note">${up ? T("이름, 전화번호, 이메일은 받지 않아요. 비밀번호는 되돌릴 수 없는 해시로 바꿔서 저장해요.", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.") : ""}</p>
        <button type="button" class="btn" id="aBack">${T("뒤로", "Back")}</button></form>`;
      dlg.querySelectorAll(".tabs button").forEach(b => b.onclick = () => show(b.dataset.v));
      dlg.querySelector("#aBack").onclick = () => me || store() ? dlg.close() : show("choose");
      dlg.querySelector("#aForm").onsubmit = async e => {
        e.preventDefault();
        const id = dlg.querySelector("#aId").value.trim().toLowerCase(), pw = dlg.querySelector("#aPw").value, say = dlg.querySelector("#aMsg"), go = dlg.querySelector("#aGo");
        if (up && !/^[a-z0-9_]{4,20}$/.test(id)) return void (say.textContent = err("id_rule"));
        if (up && (pw.length < 8 || pw.length > 64)) return void (say.textContent = err("pw_rule"));
        if (up && pw !== dlg.querySelector("#aPw2").value) return void (say.textContent = err("same"));
        if (!id || !pw) return void (say.textContent = err("wrong"));
        go.disabled = true; say.textContent = "";
        const r = await api(up ? "signup" : "login", { id, pw });
        go.disabled = false;
        // 로그인·가입하면 '내 추천 기록' 창을 띄우지 않고 바로 첫 화면으로 가요 (기록은 위 메뉴의 아이디 단추로 봐요)
        if (r.id) { me = r.id; store("login"); label(); tell("login"); dlg.close(); home(); }
        else say.textContent = err(r.error);
      };
      dlg.querySelector("#aId").focus();
    } else if (v === "mine") { // 내 추천 기록: 목록 (최근 것부터)
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("내 추천 기록", "My picks")}</h2><p class="note">${T(`${esc(me)}님만 볼 수 있어요.`, `Only ${esc(me)} can see these.`, `只有 ${esc(me)} 能看到。`, `${esc(me)}さんだけが見られます。`)}</p>
        ${msg ? `<p class="ok" role="status">${esc(msg)}</p>` : ""}<div id="aList"><p class="note">${T("불러오는 중…", "Loading…")}</p></div>
        <div class="go"><button type="button" class="btn main" id="aClose">${T("닫기", "Close")}</button><button type="button" class="btn" id="aOut">${T("로그아웃", "Log out")}</button></div></div>`;
      dlg.querySelector("#aClose").onclick = () => dlg.close();
      dlg.querySelector("#aOut").onclick = async e => {
        const b = e.currentTarget; b.disabled = true; b.textContent = T("저장한 것을 올리는 중…", "Saving your changes…", "正在保存……", "保存しています…");
        const left = await Promise.resolve(window.jdBeforeLogout?.()).catch(() => 0); // 아직 서버에 못 올린 것의 개수 (app.js)
        if (!dlg.open || view !== "mine") return;
        if (!left) return logout();
        b.parentNode.outerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="aOutAsk"><p id="aOutAsk">${T(`아직 서버에 올리지 못한 것이 ${left}개 있어요. 지금 로그아웃하면 이 기기에 보관해 두었다가, 같은 아이디로 다시 로그인하면 올려요.`, `${left} change(s) are not on the server yet. If you log out now, they stay on this device and are saved when you log in with the same ID again.`, `还有 ${left} 项没有保存到服务器。现在退出的话会保留在这台设备上，用同一账号重新登录后再保存。`, `まだサーバーに保存できていないものが ${left} 件あります。今ログアウトするとこの端末に残し、同じIDでログインしたときに保存します。`)}</p>
          <div class="go"><button type="button" class="btn" id="aStay">${T("그만두기", "Cancel")}</button><button type="button" class="btn danger" id="aOut2">${T("그래도 로그아웃", "Log out anyway", "仍要退出", "それでもログアウト")}</button></div></div>`;
        dlg.querySelector("#aStay").onclick = () => show("mine"); dlg.querySelector("#aOut2").onclick = logout;
      };
      api("records").then(r => {
        const box = dlg.querySelector("#aList"); if (!box || view !== "mine") return;
        if (r.error) return void (box.innerHTML = `<p class="miss">${esc(err(r.error))}</p>`);
        cache = (r.records || []).filter(x => x.from !== "today"); // 오늘의 추천 기록은 보여 주지 않아요
        box.innerHTML = cache.length ? `<ul class="recs">${cache.map((x, i) => `<li><button type="button" data-i="${i}">
            <span class="when">${when(x.at)} · ${T(...FROM[x.from])}${x.chosen ? ` · <em>${T("정한 코스", "Chosen")}</em>` : ""}</span>
            <b>${esc(x.places.map(p => p.name).join(" → "))}</b><span class="cond">${esc(condText(x.conditions))}</span></button></li>`).join("")}</ul>`
          : `<p class="note">${T("아직 추천 기록이 없어요. 차 추천 도우미에서 코스를 받으면 여기에 남아요.", "No picks yet. Get a course from the tea helper.")}</p>`;
        box.querySelectorAll(".recs button").forEach(b => b.onclick = () => show("one", "", cache[+b.dataset.i]));
      });
    } else if (v === "one") { // 기록 하나 자세히 + 지우기
      const x = one, c = x.conditions, none = T("말하지 않음", "Not given");
      const rows = [[T("이동수단", "Getting around"), c.move], [T("가능한 시간", "Time"), c.time], [T("동행", "With"), c.who], [T("지역", "Area"), c.area], [T("그 밖에", "Other"), (c.extra || []).join(", ")]];
      dlg.innerHTML = `<div class="acct-in"><p class="when">${full(x.at)} · ${T(...FROM[x.from])} · ${T(...BY[x.by])}</p>
        <h2 id="acctTitle">${esc(x.places.map(p => p.name).join(" → "))}</h2>${x.chosen ? `<p class="ok">${T("이 코스로 정했어요", "You chose this course")}</p>` : ""}
        <h3>${T("내가 말한 조건", "My conditions")}</h3><dl class="conds">${rows.map(([k, v]) => `<dt>${k}</dt><dd${v ? "" : ' class="none"'}>${esc(v || none)}</dd>`).join("")}</dl>
        <h3>${T("추천된 찻집과 이유", "Picks and reasons")}</h3><ol class="stops">${x.places.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.reason || T("이유가 남아 있지 않아요.", "No reason saved."))}</span></li>`).join("")}</ol>
        ${x.memo ? `<p class="note">${esc(x.memo)}</p>` : ""}
        <div id="aDel" class="go"><button type="button" class="btn" id="aBack2">${T("목록으로", "Back to list")}</button><button type="button" class="btn danger" id="aDelAsk">${T("이 기록 지우기", "Delete this record")}</button></div></div>`;
      dlg.querySelector("#aBack2").onclick = () => show("mine");
      dlg.querySelector("#aDelAsk").onclick = () => {
        dlg.querySelector("#aDel").outerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="aAsk"><p id="aAsk">${T("이 기록을 지울까요? 지우면 되돌릴 수 없어요.", "Delete this record? This cannot be undone.")}</p>
          <div class="go"><button type="button" class="btn" id="aNo">${T("그만두기", "Cancel")}</button><button type="button" class="btn danger" id="aYes">${T("지우기", "Delete")}</button></div><p class="miss" id="aDelMsg" role="alert"></p></div>`;
        dlg.querySelector("#aNo").onclick = () => show("one", "", x);
        dlg.querySelector("#aNo").focus();
        dlg.querySelector("#aYes").onclick = async () => {
          const r = await api("records/" + x.id, null, "DELETE");
          if (r.ok) show("mine", T("기록을 지웠어요.", "Record deleted."));
          else dlg.querySelector("#aDelMsg").textContent = err(r.error);
        };
      };
      dlg.scrollTop = 0;
    }
    if (!dlg.open) { v === "choose" ? dlg.dataset.noback = "1" : delete dlg.dataset.noback; dlg.showModal(); } // 처음 선택 창에서는 뒤로 가기가 평소처럼 동작해요
    else if (v !== "choose" && dlg.dataset.noback) window.trackDialog?.(dlg);
  }
  function logout() { const done = api("logout", {}); me = null; cache = []; store("guest"); label(); tell("logout"); dlg.close(); return done; }

  btn.onclick = () => show(me ? "mine" : "login");
  dlg.addEventListener("cancel", e => { if (view === "choose") e.preventDefault(); }); // 처음 선택은 꼭 고르게
  addEventListener("jd-lang", () => setTimeout(() => { label(); if (dlg.open && view !== "one") show(view); }, 0));

  // 로그인한 사람만 추천 기록을 남겨요. 로그인하지 않았으면 서버로 아무것도 보내지 않아요.
  // rec: { from, by, conditions: { move, time, who, area, extra }, places: [{ order, id, name, reason }], memo } → 기록 번호(Promise) 또는 null
  window.saveRecord = rec => me ? api("records", rec).then(r => r.id || null) : null;
  window.markChosen = id => { if (me && id) api("records/" + id + "/chosen", {}); };

  // 내 찻집(찜, 다녀왔어요)을 my_places 표에도 저장해요. app.js 가 로그인했을 때만 써요.
  // 로그인·로그아웃이 바뀌면 "jd-auth" 알림을 보내요. detail: { id, why: "start" | "login" | "logout" | "expired"(저절로 풀림) | "wake"(다시 돌아옴) }
  const tell = why => dispatchEvent(new CustomEvent("jd-auth", { detail: { id: me, why } }));
  const placeIds = ids => ids.filter(x => /^[a-z0-9-]{1,40}$/.test(x)).join(",");
  window.jdCloud = {
    id: () => me, lapsed: () => !me && lapsed(), login: () => show("login"), // 내 찻집 화면의 로그인 안내
    on: () => !!me,
    async list() {
      const t = await token(); if (!t) return null;
      const r = await call("/rest/v1/my_places?select=house_id,fav,been_on&limit=200", { token: t });
      return r.status === 200 ? r.data : null;
    },
    async put(rows) { // rows: [{ house_id, fav, been_on }] 있으면 고치고 없으면 넣어요
      const t = await token(); if (!t || !rows.length) return false;
      const r = await call("/rest/v1/my_places?on_conflict=user_id,house_id", { method: "POST", token: t, prefer: "resolution=merge-duplicates,return=minimal", body: rows });
      return r.status >= 200 && r.status < 300;
    },
    async del(ids) {
      const t = await token(), list = placeIds(ids); if (!t || !list) return false;
      const r = await call("/rest/v1/my_places?house_id=in.(" + list + ")", { method: "DELETE", token: t });
      return r.status >= 200 && r.status < 300;
    }
  };

  // 찻집 메모(place_memos 표)와 사진(memo-photos 저장소). 표와 저장소는 supabase-memos.sql 로 만들어요.
  // 아직 만들지 않았으면 list() 가 null 을 돌려주고, app.js 는 메모를 이 기기에만 남겨요.
  const okay = r => r.status >= 200 && r.status < 300;
  const MEMO_COLS = "memo_key,house_id,visit_on,tea,body,photos,created_at,updated_at";
  window.jdCloud.memo = {
    async list() {
      const t = await token(); if (!t) return null;
      const r = await call("/rest/v1/place_memos?select=" + MEMO_COLS + "&order=visit_on.desc&limit=1000", { token: t });
      return r.status === 200 ? r.data : null;
    },
    async get(key) { // → 서버의 줄, 없으면 null, 물어보지 못했으면 undefined
      const t = await token(); if (!t || !/^[a-z0-9]{6,32}$/.test(key)) return undefined;
      const r = await call("/rest/v1/place_memos?select=" + MEMO_COLS + "&memo_key=eq." + key, { token: t });
      return r.status === 200 && Array.isArray(r.data) ? r.data.find(x => x.memo_key === key) || null : undefined;
    },
    async put(row) { // row: { memo_key, house_id, visit_on, tea, body, photos } → 서버의 updated_at 또는 null
      const t = await token(); if (!t) return null;
      const r = await call("/rest/v1/place_memos?on_conflict=user_id,memo_key&select=updated_at", { method: "POST", token: t, prefer: "resolution=merge-duplicates,return=representation", body: [row] });
      return okay(r) ? (r.data?.[0]?.updated_at || null) : null;
    },
    async del(key) {
      const t = await token(); if (!t || !/^[a-z0-9]{6,32}$/.test(key)) return false;
      return okay(await call("/rest/v1/place_memos?memo_key=eq." + key, { method: "DELETE", token: t }));
    },
    async upload(name, blob) { // → '사용자 id/이름.jpg' 또는 null
      const t = await token(), u = t && uid(t); if (!u || !/^[a-z0-9-]{1,60}$/.test(name)) return null;
      const path = u + "/" + name + ".jpg";
      try {
        const r = await fetch(SB + "/storage/v1/object/memo-photos/" + path, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + t, "Content-Type": "image/jpeg", "x-upsert": "true" }, body: blob, signal: AbortSignal.timeout?.(60000) });
        return r.ok ? path : null;
      } catch { return null; }
    },
    async download(path) { // → Blob 또는 null
      const t = await token(); if (!t) return null;
      try {
        const r = await fetch(SB + "/storage/v1/object/authenticated/memo-photos/" + path.split("/").map(encodeURIComponent).join("/"), { headers: { apikey: KEY, Authorization: "Bearer " + t } });
        return r.ok ? await r.blob() : null;
      } catch { return null; }
    },
    async remove(paths) {
      const t = await token(); if (!t || !paths.length) return !paths.length;
      return okay(await call("/storage/v1/object/memo-photos", { method: "DELETE", token: t, body: { prefixes: paths } }));
    }
  };

  // 다른 화면(차 도우미)이나 다른 탭에서 로그인·로그아웃하고 돌아왔을 때 맞춰요
  function recheck() {
    const id = auth()?.id || null; if (id === me) return false;
    me = id; cache = []; label(); tell(id ? "login" : lapsed() ? "expired" : "logout");
    if (me && dlg.open && view !== "mine" && view !== "one") dlg.close();
    return true;
  }
  let woke = Date.now();
  const wake = now => { if (recheck()) return; if (me && (now || Date.now() - woke > 30000)) { woke = Date.now(); tell("wake"); } };
  addEventListener("pageshow", e => { if (e.persisted) wake(true); });
  addEventListener("online", () => wake(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") wake(); });
  addEventListener("storage", e => { if (e.key === "dm_auth") recheck(); });

  if (auth()) owner(uid(auth().access_token)); else if (owner()) { owner(null); lapsed(true); } // 로그인이 풀린 채로 다시 열었어요
  label(); tell("start"); if (me) token();
  // 처음 온 사람에게만 한 번 물어봐요. 찻집 상세 창이 먼저 열렸으면(공유 링크) 그 창을 닫은 뒤에 물어요
  const quiet = fn => { const d = document.querySelector("dialog[open]"); d && d !== dlg ? d.addEventListener("close", () => setTimeout(() => quiet(fn), 50), { once: true }) : fn(); };
  if (!me && !store()) setTimeout(() => quiet(() => { if (!me && !store() && !dlg.open) show("choose"); }), /\./.test(location.hash) ? 400 : 0);
})();
