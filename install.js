/* 휴대폰 '앱으로 설치' (홈 화면에 추가)
   - 안드로이드·컴퓨터 크롬: 설치할 수 있을 때 위쪽에 '앱으로 설치' 단추가 생기고, 누르면 설치 창이 떠요.
   - 아이폰·아이패드 사파리: 단추를 누르면 '공유 → 홈 화면에 추가' 방법을 알려 줘요.
   - 이미 앱으로 열었으면 단추를 보이지 않아요. Claude 미리보기 안에서는 아무것도 하지 않아요. */
(() => {
  const inFrame = (() => { try { return window.top !== window; } catch { return true; } })();
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (inFrame || !(location.protocol === "https:" || local)) return;
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  if (app) return;
  const lg = () => ({ en: "en", "zh-Hans": "zh", ja: "ja" })[document.documentElement.lang] || "ko"; // 화면 언어
  const T = (ko, en, zh, ja) => ({ ko, en, zh, ja })[lg()];
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const nav = document.querySelector("header.top nav"), pick = document.querySelector(".intro .btn.pick");
  if (!nav) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "install"; btn.hidden = true;
  const label = () => { btn.textContent = T("앱으로 설치", "Install app", "安装应用", "アプリとして追加"); };
  label(); new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  /* 좁은 휴대폰 화면에서는 위쪽 줄이 넘치지 않게 '오늘의 찻집 추천' 단추 옆에 둬요 */
  const place = () => { const narrow = matchMedia("(max-width: 600px)").matches && pick; narrow ? pick.after(btn) : nav.prepend(btn); btn.classList.toggle("side", !!narrow); };
  place(); matchMedia("(max-width: 600px)").addEventListener?.("change", place);
  let ask = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; btn.hidden = false; });
  addEventListener("appinstalled", () => { btn.hidden = true; ask = null; });
  if (ios) btn.hidden = false;
  btn.onclick = async () => {
    if (ask) { ask.prompt(); const r = await ask.userChoice.catch(() => null); if (r?.outcome === "accepted") btn.hidden = true; ask = null; return; }
    const d = document.createElement("dialog");
    d.className = "install-tip";
    const p = document.createElement("p");
    p.textContent = T("사파리 아래쪽의 공유 단추(네모에서 화살표가 나온 모양)를 누르고 ‘홈 화면에 추가’를 고르세요. 홈 화면의 다실 지도 아이콘으로 앱처럼 열 수 있어요.",
      "In Safari, tap the Share button at the bottom, then choose “Add to Home Screen”. Dasil Map will open like an app from your home screen.",
      "在 Safari 中点击底部的分享按钮，然后选择“添加到主屏幕”。之后可以从主屏幕像应用一样打开茶室地图。",
      "Safari の下にある共有ボタンを押し、「ホーム画面に追加」を選んでください。ホーム画面から茶室マップをアプリのように開けます。");
    const ok = document.createElement("button"); ok.type = "button"; ok.textContent = T("알겠어요", "OK", "知道了", "OK");
    ok.onclick = () => { d.close(); d.remove(); };
    d.append(p, ok); document.body.append(d); d.showModal();
  };
})();
