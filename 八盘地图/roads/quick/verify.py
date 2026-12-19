"""Check the compact public data served to the map, without re-reading the PBF."""
import collections
import json
import math
import re
from extract import OUT, geo, Polygon, xy, number, height


def polygon(outlines):
    rings = [list(zip(r[::2], r[1::2], strict=True)) for r in outlines]
    assert all(len(r) >= 4 and r[0] == r[-1] for r in rings)
    shape = Polygon(rings[0], rings[1:])
    assert shape.is_valid and shape.area > 0
    return shape


def verify():
    data = json.loads((OUT / 'city.json').read_text(encoding='utf-8'))
    boxes = json.loads((OUT / 'buildings.json').read_text(encoding='utf-8'))
    city = geo.union_all([polygon(p) for p in data['boundary']])
    geo.prepare(city)
    assert len(data['boundary']) == 3
    assert geo.contains_xy(city, 109457, 75507) and geo.contains_xy(city, 100054, 78084)
    assert not geo.contains_xy(city, 100054, 70000)
    districts = [n for x, y, n, kind in data['places'] if kind == 'district']
    assert len(set(districts)) == 16
    for location in [(116.39, 39.9), (116.88, 40.34), (115.98, 40.45), (116.7, 39.87)]:
        assert geo.contains_xy(city, *xy(*location))
    for location in [(117.2, 39.13), (116.82, 39.95), (116.7, 39.52), (115.4, 40.2)]:
        assert not geo.contains_xy(city, *xy(*location))
    for layer in [boxes, data['communities'], data['places']]:
        assert geo.contains_xy(city, [r[0] for r in layer], [r[1] for r in layer]).all()
    assert all(len(line) > 3 and len(line) % 2 == 0
               for lines in data['roads'].values() for line in lines)
    assert len(boxes) == len({tuple(b[:5]) for b in boxes})
    assert 130000 < len(boxes) and len(data['communities']) > 7000
    for x, y, w, d, deg, h, n, no in boxes:
        assert w >= d >= 1 and -90 <= deg < 90 and 0 <= h <= 600 and 0 <= n <= 150
        assert all(map(math.isfinite, (x, y, h, w, d, deg)))
        assert re.fullmatch(r'[甲乙丙丁戊己庚辛壬癸A-Z0-9-]*', no)
    assert number({'building': 'apartments'}, '花家地北里4号楼') == '4'
    assert number({'building': 'yes'}, '甲１２号楼') == '甲12'
    assert number({'building': 'yes'}, '十二号楼') == '12'
    assert number({'building': 'yes'}, '未命名') == ''
    assert height({'height': '45 m', 'building:levels': '15'}) == (45, 15)
    assert height({'height': '约45米', 'building:levels': '4-6'}) == (0, 0)
    areas = [r for r in data['communities'] if r[3]]
    polygons = [polygon(r[3]) for r in areas]
    assert all(geo.contains_xy(p, *r[:2]) for p, r in zip(polygons, areas))
    tree = geo.STRtree(polygons)
    matches = collections.defaultdict(list)
    for bi, ci in zip(*tree.query(geo.points([b[:2] for b in boxes]), predicate='within')):
        matches[ci].append(boxes[bi])
    for name, floors in [('龙跃苑一区', 6), ('望春园', 25)]:
        i = next(i for i, r in enumerate(areas) if r[2] == name)
        assert any(b[7] == '1' and b[6] == floors for b in matches[i])
    print('Boundary components', len(data['boundary']), 'districts', len(districts))
    print('Areas', len(areas), 'points', len(data['communities']) - len(areas),
          'unique names', len({r[2] for r in data['communities']}))
    print('Areas containing building centers', len(matches),
          'with a block label', sum(any(b[7] for b in bs) for bs in matches.values()),
          'with height or levels', sum(any(b[5] or b[6] for b in bs) for bs in matches.values()))
    print('Buildings', len(boxes), 'height', sum(bool(b[5]) for b in boxes),
          'levels', sum(bool(b[6]) for b in boxes), 'either', sum(bool(b[5] or b[6]) for b in boxes),
          'number', sum(bool(b[7]) for b in boxes))


if __name__ == '__main__':
    verify()
