#!/usr/bin/env python3
"""오르미 · 등산 코스 실제 경로 만들기 (한 번만 실행하는 데이터 준비 스크립트)

코스마다 출발·경유·도착 지점을 정해 두고,
  1) BRouter(OpenStreetMap 등산로 + SRTM 고도)로 실제 등산로를 따라가는 경로를 받고
  2) OpenStreetMap(Overpass)에서 경로 가까이의 화장실·약수터·쉼터를 찾아
js/trails.js 로 저장합니다. 앱은 실행 중에 이 서비스들을 부르지 않습니다.

사용: python3 tools/build_trails.py [캐시 폴더]
데이터 출처: © OpenStreetMap contributors (ODbL), BRouter, SRTM
"""
import hashlib, json, math, os, sys, time, urllib.parse, urllib.request

UA = {'User-Agent': 'oreumi-trail-builder/1.0 (student project)'}
BROUTER = 'https://brouter.de/brouter'
OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter']
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else None

# 코스별 지점 (위도, 경도). 첫 점 = 들머리, 마지막 점 = 날머리. 이름은 확인용
SUMMIT = {'gwanak': (37.445334, 126.964226), 'bukhan': (37.658630, 126.978003), 'acha': (37.571123, 127.104350)}
WAYPOINTS = {
    # 도림천 계곡길 왕복 (언덕으로 올라가지 않는 평탄한 길)
    'gw-park': [('관악산공원 입구', 37.467072, 126.947290), ('관악산 야외식물원', 37.462000, 126.947600), ('계곡길 남쪽', 37.458500, 126.947000),
                ('관악산 야외식물원', 37.462000, 126.947600), ('관악산공원 입구', 37.467072, 126.947290)],
    'gw-snu': [('302동 공학관', 37.448778, 126.951914), ('자운암', 37.448870, 126.954147), ('자운암 국기봉', 37.446789, 126.960353), ('연주대', *SUMMIT['gwanak'])],
    'gw-sadang': [('관음사', 37.467376, 126.976854), ('하마바위', 37.458585, 126.967902), ('마당바위', 37.456758, 126.966185),
                  ('관악문', 37.446464, 126.967632), ('연주대', *SUMMIT['gwanak'])],
    'gw-gwacheon': [('과천향교', 37.433869, 126.987386), ('연주암', 37.441500, 126.965756), ('연주대', *SUMMIT['gwanak'])],
    'bh-dulle': 'route:[북한산둘레길] 1구간 소나무숲길',
    'bh-baekun': [('우이분소', 37.661079, 127.006789), ('하루재', 37.662269, 126.986955),
                  ('백운산장', 37.658565, 126.981211), ('위문', 37.657654, 126.979552), ('백운대', *SUMMIT['bukhan'])],
    'bh-sanseong': [('북한산성 탐방지원센터', 37.655084, 126.949562), ('대동사', 37.655818, 126.970225), ('위문', 37.657654, 126.979552), ('백운대', *SUMMIT['bukhan'])],
    'bh-sumeun': [('밤골 입구', 37.675534, 126.956476), ('숨은벽 전망대', 37.665522, 126.974311), ('숨은벽 안부', 37.661954, 126.977131), ('백운대', *SUMMIT['bukhan'])],
    'ac-sunrise': [('아차산 생태공원', 37.550820, 127.100984), ('고구려정', 37.558262, 127.102264), ('해맞이광장', 37.560438, 127.101480)],
    'ac-bori': [('아차산 생태공원', 37.550820, 127.100984), ('고구려정', 37.558262, 127.102264), ('해맞이광장', 37.560438, 127.101480),
                ('아차산 3보루', 37.565331, 127.102464), ('아차산 정상', *SUMMIT['acha'])],
    'ac-yongma': [('광나루역', 37.545570, 127.102923), ('아차산 생태공원', 37.550820, 127.100984), ('해맞이광장', 37.560438, 127.101480),
                  ('아차산', *SUMMIT['acha']), ('용마산', 37.571168, 127.095710), ('용마산역', 37.573360, 127.086620)],
}
# 경로를 이 지점 쪽에서 시작하도록 방향을 맞춤 (둘레길 relation은 방향이 정해져 있지 않음)
START_NEAR = {'bh-dulle': (37.6630, 127.0120)}
# 위험 구간: 이름과 (시작 지점, 끝 지점). 지점은 좌표 또는 'end-<km>'(날머리에서 거슬러 km)
DANGER = {
    'gw-snu': [('연주대 암릉', 'end-0.35', 'end')],
    'gw-sadang': [('하마바위 구간', (37.4600, 126.9690), (37.4575, 126.9670)), ('연주대 암릉', 'end-0.45', 'end')],
    'gw-gwacheon': [('연주대 암릉', 'end-0.3', 'end')],
    'bh-baekun': [('백운대 철난간 암릉', 'end-0.45', 'end')],
    'bh-sanseong': [('백운대 철난간 암릉', 'end-0.45', 'end')],
    'bh-sumeun': [('숨은벽 암릉', (37.6655, 126.9743), (37.6620, 126.9771)), ('백운대 정상부', 'end-0.4', 'end')],
    'ac-yongma': [('용마산 급경사 계단', (37.5712, 127.0957), (37.5728, 127.0905))],
}
POI_TAGS = {'toilet': ['amenity=toilets'], 'water': ['amenity=drinking_water', 'natural=spring'], 'shelter': ['amenity=shelter']}
POI_NAME = {'toilet': '화장실', 'water': '약수터', 'shelter': '쉼터'}


def fetch(url, data=None, tries=4, timeout=120):
    key = None
    if CACHE:
        os.makedirs(CACHE, exist_ok=True)
        key = os.path.join(CACHE, hashlib.sha1((url + (data or '')).encode()).hexdigest()[:16] + '.json')
        if os.path.exists(key):
            return json.load(open(key, encoding='utf-8'))
    err = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data.encode() if data else None, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                out = json.load(r)
            if key:
                json.dump(out, open(key, 'w', encoding='utf-8'), ensure_ascii=False)
            return out
        except Exception as e:  # 공개 서버는 자주 바빠요 → 잠시 뒤 다시
            err = e
            time.sleep(5 * (i + 1))
    raise RuntimeError(f'{url[:80]}: {err}')


def overpass(q):
    last = None
    for ep in OVERPASS:
        try:
            return fetch(ep, 'data=' + urllib.parse.quote(q))
        except Exception as e:
            last = e
    raise last


def meters(a, b):
    la = math.radians((a[0] + b[0]) / 2)
    return math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 111320 * math.cos(la))


def brouter(points):
    lonlats = '|'.join(f'{lng:.6f},{lat:.6f}' for _, lat, lng in points)
    d = fetch(f'{BROUTER}?lonlats={lonlats}&profile=hiking-mountain&alternativeidx=0&format=geojson')
    return [(c[1], c[0], c[2] if len(c) > 2 else None) for c in d['features'][0]['geometry']['coordinates']]


def route_relation(name):
    """OSM 산책·둘레길 경로(relation)의 길을 이어 붙여 한 줄로"""
    d = overpass(f'[out:json][timeout:90];rel["name"="{name}"];way(r);out geom;')
    ways = [[(p['lat'], p['lon']) for p in e['geometry']] for e in d['elements'] if e['type'] == 'way']
    line = ways.pop(0)
    while ways:
        best = min([(meters(line[-1], w[0]), i, False) for i, w in enumerate(ways)] + [(meters(line[-1], w[-1]), i, True) for i, w in enumerate(ways)]
                   + [(meters(line[0], w[-1]), i, 'pre') for i, w in enumerate(ways)] + [(meters(line[0], w[0]), i, 'prerev') for i, w in enumerate(ways)], key=lambda x: x[0])
        dist, i, how = best
        w = ways.pop(i)
        if dist > 80:
            continue  # 떨어진 조각(갈래길)은 버림
        if how is False: line += w[1:]
        elif how is True: line += w[::-1][1:]
        elif how == 'pre': line = w[:-1] + line
        else: line = w[::-1][:-1] + line
    # 고도는 BRouter로 같은 길을 다시 따라가서 얻음 (300m 간격 경유지)
    pts, acc, last = [('s', *line[0])], 0, line[0]
    for p in line[1:]:
        acc += meters(last, p); last = p
        if acc >= 300:
            pts.append(('v', *p)); acc = 0
    pts.append(('e', *line[-1]))
    return brouter(pts)


def simplify(pts, tol=4.0):
    """Douglas-Peucker (미터 단위)"""
    if len(pts) < 3:
        return pts
    def perp(p, a, b):
        ax, ay = 0, 0
        bx, by = (b[1] - a[1]) * 111320 * math.cos(math.radians(a[0])), (b[0] - a[0]) * 111320
        px, py = (p[1] - a[1]) * 111320 * math.cos(math.radians(a[0])), (p[0] - a[0]) * 111320
        L = bx * bx + by * by
        if L == 0: return math.hypot(px, py)
        t = max(0, min(1, (px * bx + py * by) / L))
        return math.hypot(px - t * bx, py - t * by)
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        k, dmax = None, tol
        for m in range(i + 1, j):
            d = perp(pts[m], pts[i], pts[j])
            if d > dmax: k, dmax = m, d
        if k is not None:
            keep[k] = True; stack += [(i, k), (k, j)]
    return [p for p, f in zip(pts, keep) if f]


def project(path, cum, q):
    """경로 위에서 q에 가장 가까운 지점의 누적 거리(m)와 떨어진 거리(m)"""
    best = (1e18, 0)
    for i in range(1, len(path)):
        a, b = path[i - 1], path[i]
        cl = math.cos(math.radians(a[0]))
        bx, by = (b[1] - a[1]) * 111320 * cl, (b[0] - a[0]) * 111320
        px, py = (q[1] - a[1]) * 111320 * cl, (q[0] - a[0]) * 111320
        L = bx * bx + by * by
        t = 0 if L == 0 else max(0, min(1, (px * bx + py * by) / L))
        d = math.hypot(px - t * bx, py - t * by)
        if d < best[0]:
            best = (d, cum[i - 1] + t * math.sqrt(L))
    return best[1], best[0]


def build(cid, spec):
    raw = route_relation(spec[6:]) if isinstance(spec, str) else brouter(spec)
    if cid in START_NEAR and meters(raw[0], START_NEAR[cid]) > meters(raw[-1], START_NEAR[cid]):
        raw = raw[::-1]
    path = simplify(raw)
    cum = [0.0]
    for i in range(1, len(path)):
        cum.append(cum[-1] + meters(path[i - 1], path[i]))
    total = cum[-1]
    eles = [p[2] for p in path if p[2] is not None]

    # 경로 근처(40m) 시설
    sample, acc = [path[0]], 0
    for i in range(1, len(path)):
        acc += cum[i] - cum[i - 1]
        if acc >= 80: sample.append(path[i]); acc = 0
    sample.append(path[-1])
    around = ','.join(f'{p[0]:.6f},{p[1]:.6f}' for p in sample)
    q = '[out:json][timeout:90];(' + ''.join(f'node[{t.split("=")[0]}="{t.split("=")[1]}"](around:40,{around});' for ts in POI_TAGS.values() for t in ts) + ');out;'
    pois = []
    for e in overpass(q)['elements']:
        tags = e.get('tags', {})
        typ = next(k for k, ts in POI_TAGS.items() if any(tags.get(t.split('=')[0]) == t.split('=')[1] for t in ts))
        at, off = project(path, cum, (e['lat'], e['lon']))
        name = tags.get('name')
        if name and typ == 'water' and any(w in name for w in ('부적합', '불가')):
            continue  # 마시면 안 되는 약수터는 빼요
        if name:
            name = name.split(' - ')[0].strip()  # '완숙골 약수 - 적합' 같은 수질 표시는 떼어 냄
        label = name if name and len(name) <= 14 else POI_NAME[typ]
        if any(p['type'] == typ and abs(p['t'] * total - at) < 150 for p in pois):
            continue  # 가까운 같은 시설은 하나만
        pois.append({'t': round(at / total, 3), 'type': typ, 'label': label})
    pois.sort(key=lambda p: p['t'])

    def pos(x):
        if x == 'end': return total
        if isinstance(x, str) and x.startswith('end-'): return max(0, total - float(x[4:]) * 1000)
        return project(path, cum, x)[0]
    danger = []
    for name, a, b in DANGER.get(cid, []):
        t0, t1 = sorted((pos(a) / total, pos(b) / total))
        danger.append([round(t0, 3), round(t1, 3), name])

    return {
        'dist': round(total / 1000, 1),
        'base': int(round(eles[0])) if eles else None,
        'peak': int(round(max(eles))) if eles else None,
        'path': [[round(p[0], 5), round(p[1], 5), int(round(p[2])) if p[2] is not None else None] for p in path],
        'pois': pois,
        'danger': danger,
    }


def main():
    out = {}
    for cid, spec in WAYPOINTS.items():
        out[cid] = build(cid, spec)
        o = out[cid]
        print(f"{cid:12s} {o['dist']:4.1f}km  {o['base']}→{o['peak']}m  {len(o['path'])}점  시설 {len(o['pois'])}  위험 {len(o['danger'])}", flush=True)
    js = ('/* 오르미 — 등산 코스 실제 경로 (tools/build_trails.py로 생성 · 직접 고치지 마세요)\n'
          ' * path: [위도, 경도, 고도(m)] · pois.t / danger: 코스 위 위치(0=들머리, 1=날머리)\n'
          ' * 데이터: © OpenStreetMap contributors (ODbL) · 경로 BRouter · 고도 SRTM */\n'
          "'use strict';\n"
          'const TRAILS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'js', 'trails.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    print('saved js/trails.js', len(js) // 1024, 'KB')


if __name__ == '__main__':
    main()
