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

shape = {}
for f in P['features']:
    rs = rings_of(f['geometry'], 25, 2500)
    shape[f['properties']['code']] = enc(rs)
dist = []
for f in sorted(S['features'], key=lambda f: f['properties']['code']):
    rs = rings_of(f['geometry'], 6, 400)
    big = max(rs, key=lambda r: r[1])[0]
    dist.append([f['properties']['name'], f['properties']['name_eng'], centroid(big), enc(rs)])

with open(out, 'w', encoding='utf-8') as o:
    o.write("/* 시·도와 구 경계. 통계청(KOSTAT) 2013 센서스용 행정구역경계를 southkorea-maps에서 받아 줄였습니다.\n")
    o.write("   값은 (경도-126, 위도-33)에 10000을 곱한 것. 고리는 | 로 나눕니다. tools/build_korea.py로 만듭니다. */\n")
    o.write("const SHAPE = " + json.dumps(shape, ensure_ascii=False, separators=(',', ':')).replace('","', '",\n"') + ";\n")
    o.write("const DISTRICTS = { \"11\": [\n" + ",\n".join(json.dumps(d, ensure_ascii=False, separators=(',', ':')) for d in dist) + "\n] };\n")
