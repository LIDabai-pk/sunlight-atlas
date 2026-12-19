"""Build offline point-selection layers from the atlas Beijing OSM extract."""
from __future__ import annotations

import collections
import gzip
import json
import math
import os
from pathlib import Path
import re
import sys
import unicodedata

OUT = Path(__file__).resolve().parent
# libosmium on Windows may not accept non-ASCII absolute paths.
PBF = Path('beijing-full.osm.pbf')
if (OUT.parent / 'local').is_dir():
    sys.path.insert(0, str(OUT.parent / 'local'))

import osmium
import shapely as geo
from shapely.geometry import LineString, MultiLineString, Polygon
from shapely.ops import linemerge

BEIJING = 912940
MISSING_EXCLAVE = {1212093908, 1128397105, 1175822940, 1175822939, 243127286,
                   1175822941, 1212093904, 1175822938, 1177921824}
ROADS = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential')
RESIDENTIAL = {'apartments', 'residential', 'house', 'bungalow', 'detached',
               'semidetached_house', 'terrace', 'dormitory'}


def xy(lon, lat):
    return ((lon - 116.39135) * 85350, (39.90735 - lat) * 111200)


def coords(nodes):
    return [xy(n.lon, n.lat) for n in nodes if n.location.valid()]


def parts(geometry, kind):
    if geometry.is_empty:
        return
    if geometry.geom_type == kind:
        yield geometry
    elif hasattr(geometry, 'geoms'):
        for g in geometry.geoms:
            yield from parts(g, kind)


def flat(line, precision=0):
    result = []
    for x, y in line.coords:
        point = [round(x, precision), round(y, precision)] if precision else [round(x), round(y)]
        if result[-2:] != point:
            result.extend(point)
    return result


def rings(poly, precision=0):
    return [flat(r, precision) for r in (poly.exterior, *poly.interiors)]


def load_city(extra):
    """Keep complete closed components only. Never bridge a gap across a missing way."""
    members, lines = {}, {}

    class Relation(osmium.SimpleHandler):
        def relation(self, r):
            if r.id == BEIJING:
                assert r.tags['ISO3166-2'] == 'CN-BJ'
                members.update((m.ref, m.role) for m in r.members if m.type == 'w')

    class Lines(osmium.SimpleHandler):
        def way(self, w):
            if w.id in members:
                line = coords(w.nodes)
                assert len(line) == len(w.nodes)
                lines[w.id] = line

    Relation().apply_file(str(PBF))
    Lines().apply_file(str(PBF), locations=True)
    # The Tianjin extract includes the Beijing components missing from the Beijing PBF.
    assert members.keys() - lines.keys() == MISSING_EXCLAVE
    for w in extra['elements']:
        if w['type'] == 'way' and w['id'] in members and w['id'] not in lines:
            lines[w['id']] = [xy(p['lon'], p['lat']) for p in w['geometry']]
    missing = members.keys() - lines.keys()
    assert not missing, missing
    assert set(members.values()) <= {'outer', 'inner'}
    print('City ways', len(lines), '/', len(members), 'missing', sorted(missing))
    groups = {}
    for role in ('outer', 'inner'):
        source = [line for key, line in lines.items() if members[key] == role]
        if source:
            merged = list(parts(linemerge(source), 'LineString'))
            assert merged and all(r.is_ring for r in merged)
            groups[role] = geo.union_all([Polygon(r) for r in merged])
    city = groups['outer']
    if 'inner' in groups:
        city = city.difference(groups['inner'])
    city = geo.set_precision(city, .1)
    assert city.is_valid and 15e9 < city.area < 18e9
    assert geo.contains_xy(city, 0, 0)
    assert not geo.contains_xy(city, *xy(116.82, 39.95))  # Yanjiao
    geo.prepare(city)
    return city


def label(t):
    return (t.get('name:zh') or t.get('name') or t.get('name:zh-Hans') or '').strip()


def useful(s):
    return (len(s) >= 2 and s not in {'小区', '住宅区', '小区名称', '回迁安置社区', '食品安全进社区',
                                       '家属楼', '宿舍楼', '宿舍区', '公寓', '住宅', '未命名', '新村'}
            and not re.fullmatch(r'[东西南北中0-9一二三四五六七八九十A-Z]+区|[A-Z]?\d+号?楼?', s)
            and not re.search(r'地块(?:托幼用地|二类居住用地)$|街道$|公司$|图书馆|登记站$|啤酒花园$', s)
            and not re.fullmatch(r'[学第东西南北A-Z0-9#一二三四五六七八九十号]*(?:学生|留学生|研究生|教职工|家属|'
                                 r'运动员|青年教师|外教|老年|校园|教师|师生|教室|司乘|司机|专家|人才|青年)?'
                                 r'[0-9号]*(?:公寓|楼)', s))


RES_NAME = re.compile(r'(?:小区|社区|家园|花园|公寓|嘉园|雅苑|家属院|家属区|家属楼|住宅区|住宅楼群|'
                      r'宿舍区|别墅区|\d+号院|新村|[东西南北]里)(?:[东西南北一二三四五六七八九十0-9A-Z]+[期区])?$')
NUMBER = re.compile(r'[甲乙丙丁戊己庚辛壬癸A-Z]?\d{1,4}(?:-\d{1,3})?[A-Z]?|[A-Z]|[一二三四五六七八九十百〇零]{1,5}')
SUFFIX = re.compile(r'(?<![A-Z0-9])(' + NUMBER.pattern + r')(?:号楼|号栋|栋|幢|#楼?|座|楼)$')
PREFIX = re.compile(r'(?:[里苑园庭]|小区|社区|新村|公寓|大院|\d+号?院|[一二三四五六七八九0-9A-Z]区)'
                    r'(?:[东西南北一二三四五六七八九十0-9A-Z]+[期区])?$')


def chinese_number(n):
    digits = '零一二三四五六七八九'
    n = n.replace('〇', '零')
    if not re.fullmatch(r'[一二三四五六七八九十百零]+', n):
        return n
    if '百' not in n and '十' not in n:
        return ''.join(str(digits.index(d)) for d in n)
    result, prev = 0, 0
    for d in n:
        if d in '百十':
            result += (prev or 1) * (100 if d == '百' else 10)
            prev = 0
        else:
            prev = digits.index(d)
    return str(result + prev)


def number(t, name):
    # Standalone street numbers do not necessarily identify a block.
    def clean(v):
        return re.sub(r'\s+', '', unicodedata.normalize('NFKC', v).upper())
    for raw in (name, t.get('addr:unit'), t.get('addr:housename'), t.get('addr:housenumber')):
        if raw and (m := SUFFIX.search(clean(raw))):
            return chinese_number(m[1])
    if t.get('building') not in RESIDENTIAL | {'yes'}:
        return ''
    for raw in (name, t.get('ref'), t.get('addr:housenumber') if 'addr:street' not in t else None):
        if raw:
            candidate = clean(raw).lstrip('#').removesuffix('号')
            if NUMBER.fullmatch(candidate) and candidate != '0':
                return chinese_number(candidate)
    return ''


def height(t):
    h = (t.get('height') or t.get('building:height') or '').strip().lower()
    n = (t.get('building:levels') or '').strip()
    h = float(re.sub(r'\s*[m米]$', '', h)) if re.fullmatch(r'\d+(?:\.\d+)?\s*[m米]?', h) else 0
    n = int(n) if n.isdecimal() else 0
    return (round(h, 1) if 0.5 <= h <= 600 else 0, n if 1 <= n <= 150 else 0)


def rectangle(poly):
    rect = poly.minimum_rotated_rectangle
    if rect.geom_type != 'Polygon':
        return
    a, b, c, *_ = rect.exterior.coords
    w, d = math.dist(a, b), math.dist(b, c)
    if d > w:
        w, d, a, b = d, w, b, c
    if d < 1 or w < 2:
        return
    angle = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    angle = (round(angle * 10) + 900) % 1800 - 900
    x, y = rect.centroid.coords[0]
    return (round(x, 1), round(y, 1), round(w, 1), round(d, 1), angle / 10)


class Atlas(osmium.SimpleHandler):
    def __init__(self, city):
        super().__init__()
        self.city = city
        self.bounds = city.bounds
        self.places = []
        self.communities = []
        self.candidates = []
        self.prefixes = collections.defaultdict(list)
        self.buildings = []
        self.roads = collections.defaultdict(list)

    def node(self, node):
        t = node.tags
        if 'name' not in t and 'name:zh' not in t:
            return
        name = label(t)
        if not name or not node.location.valid():
            return
        kind = t.get('place')
        x, y = xy(node.location.lon, node.location.lat)
        if not geo.contains_xy(self.city, x, y):
            return
        x, y = round(x), round(y)
        if (kind == 'quarter' or t.get('landuse') == 'residential'
                or (kind in {'neighbourhood', 'village', 'hamlet'} and RES_NAME.search(name))):
            if useful(name) and not SUFFIX.search(name):
                self.candidates.append((x, y, name))
        elif kind == 'city' and name.endswith('区'):
            self.places.append((x, y, name, 'district'))
        elif kind in {'town', 'suburb', 'village', 'neighbourhood', 'hamlet'}:
            self.places.append((x, y, name, 'village' if kind == 'hamlet' else kind))
        elif t.get('railway') == 'station':
            self.places.append((x, y, name, 'station'))

    def way(self, way):
        kind = way.tags.get('highway')
        if not kind or way.tags.get('area') == 'yes':
            return
        kind = kind.removesuffix('_link')
        if kind in {'unclassified', 'living_street'}:
            kind = 'residential'
        if kind in ROADS:
            line = coords(way.nodes)
            if len(line) >= 2:
                left, top, right, bottom = self.bounds
                if not any(left <= x <= right and top <= y <= bottom for x, y in line):
                    if not self.city.intersects(LineString(line)):
                        return
                self.roads[kind].append(line)

    def area(self, area):
        t = area.tags
        b = t.get('building')
        structure = (b and b not in {'no', 'ruins', 'roof', 'wall', 'construction', 'bridge'}
                     and t.get('location') != 'underground' and t.get('building:levels') != '0')
        name = label(t)
        residential = (useful(name) and (t.get('landuse') == 'residential'
                       or t.get('place') == 'neighbourhood'
                       or (t.get('landuse') == 'construction' and 'construction:leisure' not in t
                           and (t.get('construction') == 'residential' or RES_NAME.search(name)))
                       or (b in RESIDENTIAL | {'yes'} and RES_NAME.search(name))))
        if not structure and not residential:
            return
        for ext in area.outer_rings():
            shell = coords(ext)
            if len(shell) < 4:
                continue
            holes = [coords(r) for r in area.inner_rings(ext) if len(r) >= 4]
            poly = Polygon(shell, holes)
            if structure and (box := rectangle(poly)) and geo.contains_xy(self.city, *box[:2]):
                code = number(t, name)
                self.buildings.append((*box, *height(t), code))
                # A group of explicit block names can provide a location hint, never a boundary.
                if code and b in {'yes', 'apartments', 'residential'} and (match := SUFFIX.search(name)):
                    prefix = name[:match.start()].strip(' #-')
                    if len(prefix) >= 3 and useful(prefix) and PREFIX.search(prefix):
                        self.prefixes[prefix].append((*box[:2], code))
            if residential:
                if not poly.is_valid:
                    poly = geo.make_valid(poly)
                for p in parts(poly, 'Polygon'):
                    if p.area < 20:
                        continue
                    pt = p.representative_point()
                    if not geo.contains_xy(self.city, pt.x, pt.y):
                        continue
                    if b and t.get('landuse') != 'residential':
                        self.candidates.append((round(pt.x), round(pt.y), name))
                        continue
                    simplified = geo.set_precision(p.simplify(1), 1)
                    for piece in parts(simplified, 'Polygon'):
                        label_point = piece.representative_point()
                        x, y = round(label_point.x), round(label_point.y)
                        self.communities.append((x, y, name, rings(piece), piece.area))

    def compile(self):
        self.communities.sort(key=lambda r: r[-1])
        by_name = collections.defaultdict(list)
        communities = []
        for x, y, name, outline, _ in self.communities:
            by_name[name].append((x, y))
            communities.append((x, y, name, outline))
        for name, rows in self.prefixes.items():
            if name in by_name or len({r[2] for r in rows}) < 2:
                continue
            x, y = (round(sum(r[i] for r in rows)/len(rows)) for i in (0, 1))
            if all(math.hypot(a - x, b - y) <= 600 for a, b, num in rows) and geo.contains_xy(self.city, x, y):
                self.candidates.append((x, y, name))
        for x, y, name in self.candidates:
            if not any(math.hypot(x - u, y - v) < 300 for u, v in by_name[name]):
                communities.append((x, y, name, []))
                by_name[name].append((x, y))
        order = ('district', 'town', 'suburb', 'station', 'neighbourhood', 'village')
        places = sorted(self.places, key=lambda row: order.index(row[-1]))
        roads = {}
        for kind in ROADS:
            merged = linemerge(MultiLineString(self.roads.pop(kind, [])))
            roads[kind] = []
            for line in parts(merged.simplify(4, preserve_topology=False), 'LineString'):
                if not self.city.covers(line):
                    line = self.city.intersection(line)
                for piece in parts(line, 'LineString'):
                    if len(path := flat(piece)) >= 4:
                        roads[kind].append(path)
            print(kind, len(roads[kind]))
        # A way and its parent relation can both describe the same footprint.
        # Keep one solid per rectangle and suppress conflicting block labels.
        grouped = {}
        for record in self.buildings:
            box, (h, n, code) = record[:5], record[5:]
            if box in grouped:
                old_h, old_n, old_code = grouped[box]
                h, n = max(h, old_h), max(n, old_n)
                if old_code is None or (old_code and code and old_code != code):
                    code = None
                else:
                    code = old_code or code
            grouped[box] = h, n, code
        buildings = sorted(((*box, h, n, code or '') for box, (h, n, code) in grouped.items()),
                           key=lambda r: (int(r[0] // 500), int(r[1] // 500), *r))
        by_area = sorted(parts(self.city, 'Polygon'), key=lambda p: -p.area)
        city = {'boundary': [rings(p, 1) for p in by_area],
                'communities': communities, 'places': places, 'roads': roads}
        return city, buildings


def save(file, value):
    raw = json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    data = raw.replace('<', '\\u003c').encode('utf-8')
    (OUT / file).write_bytes(data)
    print(file, 'bytes', len(data), 'gzip', len(gzip.compress(data, compresslevel=6)))


if __name__ == '__main__':
    os.chdir(OUT.parent)
    extra = json.loads((OUT / 'extra-ways.json').read_text(encoding='utf-8'))
    atlas = Atlas(load_city(extra))
    atlas.apply_file(str(PBF), locations=True, idx='flex_mem')
    atlas.buildings.extend(tuple(r) for r in extra['buildings'])
    atlas.places.extend(extra['places'])
    for x, y, name, outline in extra['communities']:
        if outline:
            area = Polygon(list(zip(outline[0][::2], outline[0][1::2]))).area
            atlas.communities.append((x, y, name, outline, area))
        else:
            atlas.candidates.append((x, y, name))
    city, buildings = atlas.compile()
    for k, lines in extra['roads'].items():
        city['roads'][k].extend(lines)
    assert len(buildings) > 130000 and len(city['communities']) > 6000
    assert sum(p[3] == 'district' for p in city['places']) == 16
    save('city.json', city)
    save('buildings.json', buildings)
    print('Labels', collections.Counter(p[-1] for p in city['places']))
    print('Residential areas', len(atlas.communities), 'points', len(city['communities']) - len(atlas.communities))
    print('Buildings', len(buildings), 'height', sum(bool(b[5]) for b in buildings),
          'levels', sum(bool(b[6]) for b in buildings), 'either', sum(bool(b[5] or b[6]) for b in buildings),
          'number', sum(bool(b[7]) for b in buildings))
