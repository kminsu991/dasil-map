"""차 추천 도우미 테스트 서버 (맥, 리눅스용. 윈도우는 server.ps1)

쓰는 법: 저장소 폴더에서
    python3 "AI 추천 시험/테스트 서버/server.py"
그다음 http://localhost:8123/chat.html 을 엽니다. 끌 때는 Ctrl+C.

server.ps1과 똑같이 일합니다.
- 저장소 맨 위의 화면 파일(html, css, js)과 cards/ 그림만 보냅니다.
- POST /api/chat        질문을 chat/req/아이디.json 에 적고 {"id": 아이디}를 돌려줍니다.
- GET  /api/chat/아이디  chat/ans/아이디.json 이 있으면 200, 아직이면 202.
- POST /api/recommend, GET /api/result/아이디 는 '오늘의 찻집 추천' AI 시험용입니다.
"""
import json, os, re, secrets, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

AI = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(AI, "..", ".."))
ORIGIN = "http://localhost:8123"
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png"}
for d in ("req", "ans", "chat/req", "chat/ans"):
    os.makedirs(os.path.join(AI, d), exist_ok=True)


class H(BaseHTTPRequestHandler):
    def send(self, code, body, kind="application/json; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def take(self, folder, prefix):
        n = int(self.headers.get("Content-Length") or 0)
        if self.headers.get("Origin") != ORIGIN or not 2 <= n <= 20000:
            return self.send(400, b'{"error":"bad request"}')
        body = self.rfile.read(n)
        i = prefix + time.strftime("%H%M%S") + "-" + secrets.token_hex(3)
        tmp, dest = os.path.join(AI, folder, i + ".tmp"), os.path.join(AI, folder, i + ".json")
        with open(tmp, "wb") as f:
            f.write(body)
        os.replace(tmp, dest)
        self.send(200, json.dumps({"id": i}).encode())

    def give(self, folder, i):
        f = os.path.join(AI, folder, i + ".json")
        if os.path.exists(f):
            with open(f, "rb") as r:
                return self.send(200, r.read())
        self.send(202, b'{"wait":true}')

    def do_POST(self):
        p = self.path.split("?")[0]
        if p == "/api/chat":
            return self.take("chat/req", "c")
        if p == "/api/recommend":
            return self.take("req", "")
        self.send(404, b"")

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/":
            p = "/index.html"
        m = re.fullmatch(r"/api/chat/(c[0-9]{6}-[0-9a-f]{6})", p)
        if m:
            return self.give("chat/ans", m[1])
        m = re.fullmatch(r"/api/result/([0-9]{6}-[0-9a-f]{6})", p)
        if m:
            return self.give("ans", m[1])
        if re.fullmatch(r"/[a-z0-9-]+\.(html|css|js)", p) or re.fullmatch(r"/cards/[a-z]+-[a-z]+\.png", p):
            f = os.path.join(ROOT, p[1:])
            if os.path.isfile(f):
                with open(f, "rb") as r:
                    return self.send(200, r.read(), TYPES[os.path.splitext(p)[1]])
        self.send(404, b"")

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print("테스트 서버: http://localhost:8123/chat.html  (끄려면 Ctrl+C)")
    ThreadingHTTPServer(("127.0.0.1", 8123), H).serve_forever()
