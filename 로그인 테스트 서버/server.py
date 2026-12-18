"""다실 지도 로그인 테스트 서버 (맥, 리눅스용. 윈도우는 server.ps1)

쓰는 법: 저장소 폴더에서
    python3 "로그인 테스트 서버/server.py"
그다음 브라우저로 http://localhost:8124 를 엽니다. 끌 때는 Ctrl+C.

server.ps1과 똑같이 일합니다.
- 저장소 맨 위의 화면 파일(html, css, js), icons/, cards/, manifest.webmanifest 를 보냅니다.
- 가입자는 data/users.json, 찜·다녀왔어요 기록은 data/records.json 에 저장합니다.
  두 파일은 .gitignore 에 있어 GitHub에 올라가지 않습니다.
- 비밀번호는 그대로 저장하지 않습니다. 가입자마다 다른 소금값(salt)을 붙여
  PBKDF2-HMAC-SHA256으로 600,000번 섞은 해시만 저장합니다. 되돌릴 수 없습니다.
- 로그인하면 브라우저에 쿠키(HttpOnly, SameSite=Strict)로 세션 번호만 줍니다.
  세션은 서버 메모리에만 있어서 서버를 끄면 모두 로그아웃됩니다.

API (모두 JSON)
  GET  /api/me           로그인했으면 {"id": 아이디}, 아니면 401
  POST /api/signup       {"id", "pw"}  가입하고 바로 로그인
  POST /api/login        {"id", "pw"}
  POST /api/logout
  GET  /api/mine         {"fav": [...], "been": {...}}
  PUT  /api/mine         {"fav": [...], "been": {...}}  통째로 바꿈
  POST /api/leave        {"pw"}  탈퇴: 가입자 정보와 기록을 지움
"""
import base64, hashlib, hmac, json, os, re, secrets, threading, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
DATA = os.path.join(HERE, "data")
USERS, RECORDS = os.path.join(DATA, "users.json"), os.path.join(DATA, "records.json")
PORT = 8124
ORIGINS = {f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}"}
ITER = 600_000
DAY = 24 * 3600
ID_RE = re.compile(r"[a-z0-9_]{4,20}")
HOUSE_RE = re.compile(r"[a-z0-9]{1,40}")
DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
         ".png": "image/png", ".webmanifest": "application/manifest+json"}

os.makedirs(DATA, exist_ok=True)
lock = threading.Lock()
sessions = {}  # 세션 번호 -> (아이디, 끝나는 때)
fails = {}     # 아이디 -> (틀린 횟수, 마지막 시각)


def load(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def hash_pw(pw, salt, n=ITER):
    return hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salt, n)


def check_pw(user, pw):
    want = base64.b64decode(user["hash"])
    got = hash_pw(pw, base64.b64decode(user["salt"]), user.get("iter", ITER))
    return hmac.compare_digest(want, got)


def good_pw(pw):
    return isinstance(pw, str) and 8 <= len(pw) <= 64


class H(BaseHTTPRequestHandler):
    def send(self, code, obj=None, kind="application/json; charset=utf-8", raw=None, cookie=None):
        body = raw if raw is not None else json.dumps(obj if obj is not None else {}, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if cookie is not None:
            self.send_header("Set-Cookie", cookie)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def who(self):
        m = re.search(r"(?:^|;\s*)dasil=([A-Za-z0-9_-]{20,64})", self.headers.get("Cookie") or "")
        if not m:
            return None
        with lock:
            s = sessions.get(m[1])
            if not s or s[1] < time.time():
                sessions.pop(m[1], None)
                return None
            return s[0]

    def start(self, uid):
        token = secrets.token_urlsafe(32)
        with lock:
            sessions[token] = (uid, time.time() + 7 * DAY)
        return f"dasil={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={7 * DAY}"

    def body(self):
        """다른 사이트에서 보낸 요청은 받지 않고, 작은 JSON만 받음"""
        n = int(self.headers.get("Content-Length") or 0)
        if self.headers.get("Origin") not in ORIGINS or "application/json" not in (self.headers.get("Content-Type") or "") or not 0 <= n <= 60000:
            return None
        try:
            obj = json.loads(self.rfile.read(n) or b"{}")
        except json.JSONDecodeError:
            return None
        return obj if isinstance(obj, dict) else None

    def do_POST(self):
        p = self.path.split("?")[0]
        b = self.body()
        if b is None:
            return self.send(400, {"error": "bad_request"})
        if p == "/api/signup":
            uid, pw = b.get("id"), b.get("pw")
            if not isinstance(uid, str) or not ID_RE.fullmatch(uid):
                return self.send(400, {"error": "bad_id"})
            if not good_pw(pw):
                return self.send(400, {"error": "bad_pw"})
            salt = secrets.token_bytes(16)
            h = hash_pw(pw, salt)
            with lock:
                users = load(USERS)
                if uid in users:
                    return self.send(409, {"error": "taken"})
                users[uid] = {"salt": base64.b64encode(salt).decode(), "hash": base64.b64encode(h).decode(),
                              "iter": ITER, "created": time.strftime("%Y-%m-%d")}
                save(USERS, users)
            return self.send(200, {"id": uid}, cookie=self.start(uid))
        if p == "/api/login":
            uid, pw = b.get("id"), b.get("pw")
            if not isinstance(uid, str) or not isinstance(pw, str) or len(pw) > 64:
                return self.send(401, {"error": "wrong"})
            with lock:
                n, last = fails.get(uid, (0, 0))
            if n >= 5 and time.time() - last < 60:
                return self.send(429, {"error": "wait", "wait": int(60 - (time.time() - last)) + 1})
            user = load(USERS).get(uid)
            if user and check_pw(user, pw):
                with lock:
                    fails.pop(uid, None)
                return self.send(200, {"id": uid}, cookie=self.start(uid))
            if not user:
                hash_pw(pw, b"0" * 16)  # 없는 아이디도 같은 시간이 걸리게
            with lock:
                fails[uid] = (n + 1, time.time())
            return self.send(401, {"error": "wrong"})
        if p == "/api/logout":
            m = re.search(r"(?:^|;\s*)dasil=([A-Za-z0-9_-]{20,64})", self.headers.get("Cookie") or "")
            if m:
                with lock:
                    sessions.pop(m[1], None)
            return self.send(200, {"ok": True}, cookie="dasil=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
        if p == "/api/leave":
            uid = self.who()
            if not uid:
                return self.send(401, {"error": "login"})
            user = load(USERS).get(uid)
            if not user or not isinstance(b.get("pw"), str) or not check_pw(user, b["pw"]):
                return self.send(401, {"error": "wrong"})
            with lock:
                users, recs = load(USERS), load(RECORDS)
                users.pop(uid, None), recs.pop(uid, None)
                save(USERS, users), save(RECORDS, recs)
                for t in [t for t, s in sessions.items() if s[0] == uid]:
                    sessions.pop(t)
            return self.send(200, {"ok": True}, cookie="dasil=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
        self.send(404, {"error": "not_found"})

    def do_PUT(self):
        if self.path.split("?")[0] != "/api/mine":
            return self.send(404, {"error": "not_found"})
        uid = self.who()
        if not uid:
            return self.send(401, {"error": "login"})
        b = self.body()
        fav, been = (b or {}).get("fav"), (b or {}).get("been")
        if not (isinstance(fav, list) and len(fav) <= 1000 and all(isinstance(x, str) and HOUSE_RE.fullmatch(x) for x in fav)
                and isinstance(been, dict) and len(been) <= 1000
                and all(HOUSE_RE.fullmatch(k) and isinstance(v, str) and DATE_RE.fullmatch(v) for k, v in been.items())):
            return self.send(400, {"error": "bad_request"})
        with lock:
            recs = load(RECORDS)
            recs[uid] = {"fav": list(dict.fromkeys(fav)), "been": been, "updated": time.strftime("%Y-%m-%d %H:%M")}
            save(RECORDS, recs)
        self.send(200, {"ok": True})

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/api/me":
            uid = self.who()
            return self.send(200, {"id": uid}) if uid else self.send(401, {"error": "login", "server": True})
        if p == "/api/mine":
            uid = self.who()
            if not uid:
                return self.send(401, {"error": "login"})
            r = load(RECORDS).get(uid, {})
            return self.send(200, {"fav": r.get("fav", []), "been": r.get("been", {})})
        if p == "/":
            p = "/index.html"
        if (re.fullmatch(r"/[a-z0-9-]+\.(html|css|js)", p) or re.fullmatch(r"/(icons|cards)/[a-z0-9-]+\.png", p)
                or p == "/manifest.webmanifest"):
            f = os.path.join(ROOT, p[1:])
            if os.path.isfile(f):
                with open(f, "rb") as r:
                    return self.send(200, raw=r.read(), kind=TYPES[os.path.splitext(p)[1]])
        self.send(404, {"error": "not_found"})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print(f"다실 지도 로그인 테스트 서버: http://localhost:{PORT}  (끄려면 Ctrl+C)")
    print(f"가입자 파일: {USERS}")
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
