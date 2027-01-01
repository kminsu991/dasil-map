/* 다실 지도 앱(홈 화면에 추가)용 서비스 워커.
   한 번 열면 화면과 찻집 자료를 휴대폰에 저장해 두어, 인터넷이 끊겨도 지도와 목록을 볼 수 있어요.
   인터넷이 될 때는 늘 새 파일을 받아요. 새 data-*.js 파일을 더하면 아래 SHELL 목록에도 적고 VERSION 숫자를 하나 올려 주세요. */
const VERSION = "dasil-v28";
const SHELL = [
  "./",
  "index.html",
  "chat.html",
  "style.css",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "data.js",
  "data-seoul.js",
  "data-jeonnam.js",
  "data-gyeongnam.js",
  "data-busan.js",
  "data-gyeongbuk.js",
  "data-jeonbuk.js",
  "data-daegu.js",
  "data-ulsan.js",
  "data-gyeonggi.js",
  "data-incheon.js",
  "data-gangwon.js",
  "data-chungbuk.js",
  "data-chungnam.js",
  "data-daejeon.js",
  "data-sejong.js",
  "data-gyeongnam-more.js",
  "data-seoul-more.js",
  "data-jeonnam-more.js",
  "data-more.js", "data-check.js",
  "korea.js",
  "regions.js",
  "en.js",
  "zh.js",
  "ja.js",
  "art.js",
  "app.js",
  "account.js",
  "install.js"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* 같은 주소의 파일은 먼저 인터넷에서 새로 받고, 안 되면 저장해 둔 것을 써요. 글꼴은 저장해 둔 것을 먼저 써요. */
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin === location.origin) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })));
  }
});
