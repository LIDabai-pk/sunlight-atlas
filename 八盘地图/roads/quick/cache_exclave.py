"""Cache the nine outlying boundary ways and data inside those components."""
from hashlib import sha256
import json
import os
from pathlib import Path
import sys
from extract import MISSING_EXCLAVE, OUT, osmium, Atlas, geo, load_city, parts


class Ways(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.elements = []

    def way(self, w):
        if w.id in MISSING_EXCLAVE:
            self.elements.append({'type': 'way', 'id': w.id, 'version': w.version,
                                  'geometry': [{'lon': p.lon, 'lat': p.lat} for p in w.nodes]})


if __name__ == '__main__':
    pbf = Path(sys.argv[1]).resolve()
    os.chdir(pbf.parent)
    extract = Ways()
    extract.apply_file(pbf.name, locations=True)
    ids = {w['id'] for w in extract.elements}
    if ids != MISSING_EXCLAVE:
        raise ValueError(f'Missing boundary ways {MISSING_EXCLAVE - ids}')
    data = {'source': 'https://download.openstreetmap.fr/extracts/asia/china/tianjin-latest.osm.pbf',
            'copyright': '© OpenStreetMap contributors, ODbL 1.0',
            'sha256': sha256(pbf.read_bytes()).hexdigest(), 'elements': extract.elements}
    os.chdir(OUT.parent)
    border = load_city(data)
    components = sorted(parts(border, 'Polygon'), key=lambda p: -p.area)
    assert len(components) == 3
    exclaves = geo.union_all(components[1:])
    geo.prepare(exclaves)
    atlas = Atlas(exclaves)
    os.chdir(pbf.parent)
    atlas.apply_file(pbf.name, locations=True, idx='flex_mem')
    extra, buildings = atlas.compile()
    data.update(communities=extra['communities'], places=extra['places'],
                roads=extra['roads'], buildings=buildings)
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'extra-ways.json').write_text(raw, encoding='utf-8')
    print('Stored', len(ids), 'ways', sum(len(w['geometry']) for w in extract.elements), 'nodes')
    print('Extra', len(buildings), 'buildings', len(extra['places']), 'places',
          len(extra['communities']), 'communities')
