"""시·도 찻집 자료 파일(data-지역.js)을 만드는 도구.

쓰는 법: python3 tools/make_region.py 설명파일.json data-지역.js

설명파일은 다이닝코드에서 받은 자료(raw)와 사람이 쓴 글(소개, 메뉴, 차 종류, 분위기)을 담습니다.
영업시간, 쉬는 날, 마지막 주문, 주차, 한적한 정도, 영어 주소와 영어 이름은 이 도구가 정해진 방식으로 만듭니다.
영어 이름과 주소는 한국어를 소리대로 옮긴 것이라 임시입니다.

설명파일 모양:
{ "prov": "busan", "provKo": "부산", "provEn": "Busan", "checked": "2026년 12월 17일",
  "houses": [ { "id": "...", "area": "...", "tea": ["green"], "mood": ["view"], "scene": "sea",
                "desc": ["한국어 소개", "English description"], "menu": [["한국어", "English"], ...],
                "raw": { "rid": "...", "name": "...", "addr": "...", "tel": "...", "lat": 0, "lng": 0,
                         "week": "일:10:00-20:00(L19:30) 월:X ...", "tags": "...", "mood": "조용한 7예쁜 3 ..." },
                (있으면) "sea": true, "book": true, "cls": [ko, en], "solo": [ko, en], "nameEn": "...",
                "hoursNote": [ko, en], "parkNote": [ko, en], "quietNote": [ko, en] } ] }
"""
import json, re, sys
from collections import Counter

# ---------- 한글을 로마자로 (국어의 로마자 표기법을 간단히) ----------
CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"]
JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"]
JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"]
LINK = {1: "g", 2: "kk", 4: "n", 7: "d", 8: "r", 16: "m", 17: "b", 19: "s", 20: "ss", 22: "j", 23: "ch", 24: "k", 25: "t", 26: "p"}

def roman(text):
    out, chars = [], list(text)
    for i, c in enumerate(chars):
        o = ord(c) - 0xAC00
        if not 0 <= o < 11172:
            out.append(c); continue
        cho, jung, jong = o // 588, (o % 588) // 28, o % 28
        prev = ord(chars[i - 1]) - 0xAC00 if i else -1
        if 0 <= prev < 11172 and prev % 28 and cho == 11 and prev % 28 in LINK:
            head = LINK[prev % 28]          # 받침이 뒤 글자로 넘어감
        elif 0 <= prev < 11172 and prev % 28 == 8 and cho == 5:
            head = "l"                      # ㄹㄹ → ll
        else:
            head = CHO[cho]
        nxt = ord(chars[i + 1]) - 0xAC00 if i + 1 < len(chars) else -1
        tail = JONG[jong]
        if jong and 0 <= nxt < 11172 and nxt // 588 == 11 and jong in LINK:
            tail = ""
        out.append(head + JUNG[jung] + tail)
    return "".join(out)

def title(s):
    return " ".join(w[:1].upper() + w[1:] for w in s.split(" "))

SUFFIX = [("번길", "beon-gil"), ("대로", "-daero"), ("로", "-ro"), ("길", "-gil"), ("시", "-si"), ("구", "-gu"), ("군", "-gun"), ("읍", "-eup"), ("면", "-myeon"), ("동", "-dong"), ("리", "-ri")]

def roman_part(p):
    m = re.fullmatch(r"(.+?)(\d+)(번길|가길|길)", p)          # 동명로14번길 → Dongmyeong-ro 14beon-gil
    if m:
        return f"{roman_part(m[1])} {m[2]}" + {"번길": "beon-gil", "가길": "ga-gil", "길": "-gil"}[m[3]]
    for ko, en in SUFFIX:
        if p.endswith(ko) and len(p) > len(ko):
            return title(roman(p[: -len(ko)])) + en
    return title(roman(p))

def roman_addr(addr, prov_ko, prov_en):
    """'부산 해운대구 달맞이길 30, 2층' → '2F, 30 Dalmaji-gil, Haeundae-gu, Busan'"""
    main, _, extra = addr.partition(",")
    parts = main.split()
    if parts and re.sub(r"(특별자치도|특별자치시|특별시|광역시|도)$", "", parts[0]) in (prov_ko, "전남광주", "경남", "경북", "전북", "충남", "충북", "강원", "경기", "서울", "부산", "대구", "인천", "대전", "울산", "세종", "제주", "전라남", "경상남", "경상북", "전북특별자치", "충청남", "충청북", "강원특별자치"):
        parts = parts[1:]
    num = parts.pop() if parts and re.fullmatch(r"[\d-]+", parts[-1]) else ""
    road = roman_part(parts.pop()) if parts else ""
    places = [roman_part(p) for p in reversed(parts)]
    floor = ""
    m = re.search(r"(지하\s*)?(\d+)층", extra)
    if m:
        floor = ("B" if m[1] else "") + m[2] + "F, "
    return floor + ", ".join(x for x in [f"{num} {road}".strip()] + places + [prov_en] if x)

# ---------- 영업시간 ----------
DAYS = "일월화수목금토"

def hours_of(week):
    """'일:11:00-22:00(L21:30) 월:X ...' → hours, closed, except, 마지막 주문 안내"""
    w = {}
    for tok in week.split():
        d, _, v = tok.partition(":")
        if d in DAYS and v not in ("?", ""):
            w[DAYS.index(d)] = v
    if not w:
        return None
    spans, lo, late = {}, {}, set()
    for d, v in w.items():
        if v == "X":
            continue
        m = re.match(r"(\d\d:\d\d)-(\d\d:\d\d)(?:\(L(\d\d:\d\d)\))?", v)
        if not m:
            continue
        a, b = m[1], m[2]
        if b < a: late.add(b); b = "24:00"   # 자정 넘어 닫는 곳은 24:00으로 적고 안내를 붙임
        spans[d] = (a, b)
        if m[3]: lo[d] = m[3]
    if not spans:
        return None
    base = Counter(spans.values()).most_common(1)[0][0]
    closed = sorted(d for d, v in w.items() if v == "X")
    exc = {d: list(t) for d, t in sorted(spans.items()) if t != base}
    note = ["", ""]
    if lo:
        los = set(lo.values())
        mins = lambda t: int(t[:2]) * 60 + int(t[3:])
        gaps = {mins(spans[d][1]) - mins(t) for d, t in lo.items()}
        if len(los) == 1:
            t = los.pop(); note = [f"마지막 주문은 {t}이에요.", f"Last order is {t}."]
        elif len(gaps) == 1:
            g = gaps.pop()
            gk = f"{g}분" if g < 60 else (f"{g // 60}시간" if g % 60 == 0 else f"{g // 60}시간 {g % 60}분")
            ge = f"{g} minutes" if g < 60 else (f"{g // 60} hour{'s' if g >= 120 else ''}" if g % 60 == 0 else f"{g // 60} h {g % 60} min")
            note = [f"마지막 주문은 닫기 {gk} 전이에요.", f"Last order is {ge} before closing."]
    if late - {"00:00"}:
        t = max(late - {"00:00"})
        note = [(note[0] + " " if note[0] else "") + f"자정 넘어 {t}까지 연다고 나와 있어요.", (note[1] + " " if note[1] else "") + f"Listed as open past midnight until {t}."]
    return list(base), closed, exc, note

# ---------- 한적한 정도, 주차 ----------
def quiet_of(mood):
    c = {k: int(n) for k, n in re.findall(r"([가-힣/]+?)\s?(\d+)", mood or "")}
    total = sum(c.values()); q = c.get("조용한", 0); busy = c.get("시끌벅적한", 0)
    top = max(c.values()) if c else 0
    if total < 6:
        return "none", ["후기가 많지 않아 한적한 정도를 알기 어려워요.", "There are too few reviews to tell how quiet it is."]
    if busy > q:
        return "busy", ["붐빈다는 후기가 많아요.", "Many reviews say it gets busy."]
    if q >= 3 and q * 2 >= top:
        return "quiet", ["조용하다는 후기가 많아요.", "Many reviews call it quiet."]
    return "mid", ["조용하다는 후기도 있지만 손님이 많은 때도 있어요.", "Some reviews call it quiet, but it can be busy."]

def park_of(tags):
    t = tags or ""
    if "발렛" in t: return "yes", ["발레 주차가 된다고 나와 있어요.", "Listed as having valet parking."]
    if "무료주차" in t: return "yes", ["무료 주차가 된다고 나와 있어요.", "Listed as having free parking."]
    if "주차불가" in t: return "none", ["주차가 안 된다고 나와 있어요.", "Listed as having no parking."]
    return "none", ["주차 정보를 찾지 못했어요.", "We could not find parking information."]

def js(v):
    return json.dumps(v, ensure_ascii=False)

def main(spec_path, out_path):
    S = json.load(open(spec_path, encoding="utf-8"))
    pk, pe = S["provKo"], S["provEn"]
    ko_lines, en = [], {}
    for h in S["houses"]:
        r = h["raw"]
        hr = hours_of(r["week"])
        if not hr:
            print("영업시간 없음, 뺌:", r["name"]); continue
        hours, closed, exc, lonote = hr
        q, qn = quiet_of(r.get("mood"))
        p, pn = park_of(r.get("tags"))
        qn, pn = h.get("quietNote", qn), h.get("parkNote", pn)
        hn = h.get("hoursNote", lonote)
        addr = re.sub(r"^[가-힣]+(특별시|광역시|특별자치시|특별자치도|도)\s|^전남광주\s", "", r["addr"]).strip()
        if not addr.startswith(pk + " "): addr = pk + " " + addr  # "인천 영종구…"처럼 짧은 이름으로 시작하면 두 번 붙이지 않음
        o = {"id": h["id"], "prov": S["prov"], "name": r["name"], "region": h["area"], "lat": r["lat"], "lng": r["lng"], "addr": addr, "tel": r.get("tel") or "",
             "hours": hours, "closed": closed}
        if exc: o["except"] = {str(k): v for k, v in exc.items()}
        if hn[0]: o["hoursNote"] = hn[0]
        o.update({"tea": h["tea"], "mood": h["mood"], "scene": h.get("scene", "table")})
        if h.get("sea"): o["sea"] = True
        if h.get("book"): o["book"] = True
        o.update({"desc": h["desc"][0], "menu": [m[0] for m in h["menu"]], "quiet": q, "quietNote": qn[0], "park": p, "parkNote": pn[0]})
        if h.get("solo"): o["solo"] = h["solo"][0]
        if h.get("cls"): o["cls"] = h["cls"][0]
        o["src"] = "@@" + r["rid"]
        line = "  " + js(o).replace('"@@' + r["rid"] + '"', f'[dc("{r["rid"]}")]')
        line = re.sub(r'"([A-Za-z_]+)":', r"\1:", line)
        ko_lines.append(line)
        e = {"name": h.get("nameEn") or title(roman(r["name"])), "addr": roman_addr(addr, pk, pe), "desc": h["desc"][1], "menu": [m[1] for m in h["menu"]],
             "quietNote": qn[1], "parkNote": pn[1]}
        if hn[0]: e["hoursNote"] = hn[1]
        if h.get("solo"): e["solo"] = h["solo"][1]
        if h.get("cls"): e["cls"] = h["cls"][1]
        en[h["id"]] = e
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(f"/* {pk} 찻집 정보. tools/make_region.py로 만들었습니다. 항목 설명은 data.js 맨 위에 있습니다.\n")
        f.write(f"   좌표와 영업시간, 전화, 메뉴는 다이닝코드 안내를 {S['checked']}에 확인한 것입니다. 영어 이름과 주소는 소리대로 옮긴 임시입니다. */\n")
        f.write("HOUSES.push(\n" + ",\n".join(ko_lines) + "\n);\n")
        f.write("/* 영어 글. app.js가 EN.HOUSES에 합칩니다. */\n(self.EN_MORE ||= []).push({\n")
        f.write(",\n".join(f"  {k}: " + re.sub(r'"([A-Za-z_]+)":', r"\1:", js(v)) for k, v in en.items()) + "\n});\n")
    print(out_path, len(ko_lines), "곳")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
