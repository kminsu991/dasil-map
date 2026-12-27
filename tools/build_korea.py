import json, sys, math
src, out = sys.argv[1], sys.argv[2]
P = json.load(open(src + '/skorea_provinces_geo_simple.json'))
S = json.load(open(src + '/seoul_municipalities_geo.json'))

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        if a == b: d = math.dist(p, a)
        else:
            d = abs((b[0]-a[0])*(a[1]-p[1]) - (a[0]-p[0])*(b[1]-a[1])) / math.dist(a, b)
        if d > dmax: dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[:idx+1], eps)[:-1] + rdp(pts[idx:], eps)
    return [a, b]

def ring(r, eps, minarea):
    pts = [(round((x - 126) * 1e4), round((y - 33) * 1e4)) for x, y in r]
    area = abs(sum(pts[i][0]*pts[i-1][1] - pts[i-1][0]*pts[i][1] for i in range(len(pts)))) / 2
    if area < minarea: return None
    half = len(pts) // 2
    s = rdp(pts[:half+1], eps)[:-1] + rdp(pts[half:], eps)
    out = []
    for p in s:
        if not out or out[-1] != p: out.append(p)
    if len(out) < 4: return None
    return out, area

def rings_of(g, eps, minarea):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    res = []
    for poly in polys:
        r = ring(poly[0], eps, minarea)  # outer ring only
        if r: res.append(r)
    return res

def enc(rs): return "|".join(" ".join(f"{x},{y}" for x, y in r) for r, _ in rs)
def centroid(r):
    a = cx = cy = 0
    for i in range(len(r)):
        x0, y0 = r[i-1]; x1, y1 = r[i]; c = x0*y1 - x1*y0
        a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
    return [round(cx / (3*a)), round(cy / (3*a))]

# 2023년 7월 1일 군위군이 경북에서 대구로 옮겨졌습니다. 자료는 2013년 것이라 여기서 군위를 대구(22)에 붙이고 경북(37)에서 뺍니다.
def move_gunwi(P, M):
    from shapely.geometry import shape as geo, mapping  # pip install shapely
    e = .004  # 두 자료의 경계가 조금 어긋난 틈(약 400m)을 메움
    big = lambda g, m: max(getattr(g, 'geoms', [g]), key=lambda x: x.area) if m else g
    prov = {f['properties']['code']: f for f in P['features']}
    gun = next(f for f in M['features'] if f['properties']['name'] == '군위군')
    daegu = geo(prov['22']['geometry']).buffer(e, join_style=2).union(geo(gun['geometry']).buffer(e, join_style=2)).buffer(-e, join_style=2)
    daegu = big(daegu, True)
    rest = geo(prov['37']['geometry']).difference(daegu)
    rest = type(rest)([g for g in rest.geoms if g.buffer(-e).area > 0 or g.centroid.x > 130]) if rest.geom_type == 'MultiPolygon' else rest
    prov['22']['geometry'], prov['37']['geometry'] = mapping(daegu), mapping(rest)
    gun['properties']['code'] = '22' + gun['properties']['code'][2:]
M = json.load(open(src + '/skorea_municipalities_geo_simple.json'))
move_gunwi(P, M)

shape = {}
for f in P['features']:
    rs = rings_of(f['geometry'], 25, 2500)
    shape[f['properties']['code']] = enc(rs)
# 원본 자료의 영어 이름이 틀린 곳 (철원군이 Gongju-si로 들어가 있음)
EN_FIX = {"철원군": "Cheorwon-gun"}

def districts(feats, eps, minarea, nolabel=()):
    res = []
    for f in sorted(feats, key=lambda f: f['properties']['code']):
        rs = rings_of(f['geometry'], eps, minarea)
        if not rs: continue
        big = max(rs, key=lambda r: r[1])[0]
        quiet = f['properties']['code'].startswith(tuple(nolabel)) if nolabel else False  # 이름을 쓰지 않는 구 (광주의 구는 '광주' 하나로)
        res.append(["" if quiet else f['properties']['name'], "" if quiet else EN_FIX.get(f['properties']['name'], f['properties']['name_eng']), centroid(big), enc(rs)])
    return res
# 시·도마다 구·군 경계. 서울은 자세한 자료, 나머지는 줄인 자료
DIST = {
    "11": districts(S['features'], 6, 400),
    # 전남광주통합특별시(2026년 7월 출범) = 전남(36) + 광주(24)
    "36": districts([f for f in M['features'] if f['properties']['code'][:2] in ("36", "24")], 12, 1500, nolabel=("24",))
           + [["광주", "Gwangju", [round((126.85 - 126) * 1e4), round((35.155 - 33) * 1e4)], ""]],
    # 경남. 창원의 구는 '창원' 하나로
    "38": districts([f for f in M['features'] if f['properties']['code'][:2] == "38"], 12, 1500, nolabel=("3811",))
           + [["창원", "Changwon", [round((128.64 - 126) * 1e4), round((35.24 - 33) * 1e4)], ""]],
}
# 나머지 시·도는 줄인 자료의 시·군·구 경계를 그대로 씀 (코드 앞 두 자리)
for code in ["21", "22", "23", "25", "26", "29", "31", "32", "33", "34", "35", "37"]:
    DIST[code] = districts([f for f in M['features'] if f['properties']['code'][:2] == code], 10, 800)

with open(out, 'w', encoding='utf-8') as o:
    o.write("/* 시·도와 구 경계. 통계청(KOSTAT) 2013 센서스용 행정구역경계를 southkorea-maps에서 받아 줄였습니다.\n")
    o.write("   값은 (경도-126, 위도-33)에 10000을 곱한 것. 고리는 | 로 나눕니다. tools/build_korea.py로 만듭니다. */\n")
    o.write("const SHAPE = " + json.dumps(shape, ensure_ascii=False, separators=(',', ':')).replace('","', '",\n"') + ";\n")
    o.write("const DISTRICTS = {\n" + ",\n".join(json.dumps(k) + ": [\n" + ",\n".join(json.dumps(d, ensure_ascii=False, separators=(',', ':')) for d in v) + "\n]" for k, v in DIST.items()) + "\n};\n")
    # 강 (OpenStreetMap에서 받은 가운데 선). tools/rivers.js를 그대로 붙임
    o.write(open(__file__.replace('build_korea.py', 'rivers.js'), encoding='utf-8').read())
