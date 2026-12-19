"""Build offline WGS84 Beijing map layers from an OSM Beijing PBF.
Requires Python 3, shapely 2 and osmium 4. See 来源.md for licensing.
Usage: python extract.py beijing-full.osm.pbf
"""
from collections import defaultdict
import sys, json, re, os
from pathlib import Path
import shapely as geo
import osmium
from shapely.geometry import box, LineString, Polygon, MultiLineString
from shapely.ops import linemerge
from shapely.geometry.polygon import orient

out = Path(__file__).resolve().parent
source = Path(sys.argv[1]) if len(sys.argv)>1 else Path('beijing-full.osm.pbf')
west,east,south,north=115.75,117.04,39.55,40.32
frame=box(west,south,east,north)
lon_m=85300;lat_m=111100
m2=lon_m*lat_m
roads=defaultdict(list);water=defaultdict(list);rings=defaultdict(list);names=defaultdict(list);areas=[]
core=['motorway','trunk','primary','secondary','tertiary']
highways=core+[s+'_link' for s in core]
minor=['residential','unclassified']
regex=re.compile(r'([二三四五六])环')
def parts(g,kind):
    if g.is_empty:return
    if g.geom_type==kind:yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from parts(p,kind)
def clip(g,kind='LineString'):
    l,b,r,t=g.bounds
    if r<west or t<south or l>east or b>north:return []
    if l>=west and r<=east and b>=south and t<=north:return [g]
    return list(parts(g.intersection(frame),kind))
def coord(r):
    return [[round(x,5),round(y,5)] for x,y in r.coords]
def coords(nodes):
    return [(n.lon,n.lat) for n in nodes if n.location.valid()]
def merge(lines,sm):
    if not lines:return []
    poly=linemerge(MultiLineString(lines)).simplify(sm/100000,preserve_topology=False)
    final=[]
    for a in parts(poly,'LineString'):
        q=coord(a)
        q=[p for i,p in enumerate(q) if not i or p!=q[i-1]]
        if len(q)>1:final.append(q)
    return final
def feature(co,typ,**props):
    return {'type':'Feature','properties':props,'geometry':{'type':typ,'coordinates':co}}
def save(name,features):
    obj={'type':'FeatureCollection','attribution':'© OpenStreetMap contributors, ODbL 1.0','features':features}
    s=json.dumps(obj,ensure_ascii=False,separators=(',',':'))
    (out/(name+'.geojson')).write_text(s,encoding='utf-8')
    print(name,'characters',len(s),'counts',[(f['properties'],len(f['geometry']['coordinates'])) for f in features],flush=True)
class Extract(osmium.SimpleHandler):
    def way(self,w):
        h=w.tags.get('highway');r=w.tags.get('waterway')
        if h not in highways and h not in minor and r not in ('river','canal'):return
        if w.tags.get('area')=='yes' or (r and w.tags.get('tunnel') in ['culvert','yes']):return
        pts=coords(w.nodes)
        if len(pts)<2:return
        seg=clip(LineString(pts))
        if not seg:return
        if r in ('river','canal'):
            water[r]+=seg
        if h in highways or h in minor:
            roads[h]+=seg
            if h in core[:3]:
                name=w.tags.get('name:zh',w.tags.get('name',''))
                ref=w.tags.get('ref','')
                k=regex.search(name)
                if not k and ref not in ['S50','G4501']:return
                ring='零一二三四五六'.index(k[1]) if k else (5 if ref=='S50' else 6)
                if ring<5 and h=='motorway':return
                if ring>=5 and h!='motorway':return
                rings[ring]+=seg
                for line in seg:
                    names[ring].append((name,ref,line))
    def area(self,a):
        if a.tags.get('natural')!='water' and a.tags.get('waterway')!='riverbank' and a.tags.get('landuse')!='reservoir':return
        for ext in a.outer_rings():
            apts=coords(ext)
            if len(apts)<4:continue
            inner=[coords(h) for h in a.inner_rings(ext) if len(h)>=4]
            p=Polygon(apts,inner)
            if p.area*m2<13000:continue
            if not p.is_valid:
                p=geo.make_valid(p)
            for fixed in parts(p,'Polygon'):
                for piece in clip(fixed,'Polygon'):
                    if piece.area*m2<13000:continue
                    q=orient(piece.simplify(0.00009,preserve_topology=True),sign=1)
                    rings2=[coord(q.exterior)]+[coord(r) for r in q.interiors if Polygon(r).area*m2>=4500]
                    if len(rings2[0])>=4:areas.append(rings2)
print('Reading',source,flush=True)
Extract().apply_file(str(source),locations=True,idx='flex_mem')
print('Parsing completed',flush=True)
save('roads',[feature(merge(roads[h],7 if h in core[:3] else 10),'MultiLineString',highway=h) for h in highways])
save('rings',[feature(merge(rings[i],5),'MultiLineString',ring=i) for i in range(2,7)])
save('water',[feature(areas,'MultiPolygon',natural='water')]+[feature(merge(water[k],15),'MultiLineString',waterway=k) for k in ('river','canal')])
from shapely import LineString as LS
from shapely.geometry import Point
labels=[]
x0=116.39135;y0=39.90735
for ring in range(2,7):
    for direct in '北东西南':
        if direct in '北南':l=LineString([(x0,y0),(x0,north if direct=='北' else south)])
        else:l=LineString([(x0,y0),(east if direct=='东' else west,y0)])
        hits=[]
        for n,r,line in names[ring]:
            if not line.intersects(l):continue
            for p in parts(line.intersection(l),'Point'):
                hits.append((n,r,p))
        if hits:
            n,r,p=hits[0]
            labels.append(dict(ring=ring,direction=direct,name=n,ref=r,lon=round(p.x,6),lat=round(p.y,6)))
(out/'ring-labels.json').write_text(json.dumps(labels,indent=2,ensure_ascii=False),encoding='utf-8')
print('ring-labels.json',len(labels),flush=True)
save('minor',[feature(merge(roads[h],13),'MultiLineString',highway=h) for h in minor])


