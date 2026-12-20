'use strict';
// Run from any directory. No browser, rebuild or cache writes required.
// node 八盘地图/tests/model-parameters.cjs [--before] [--full] [--save=report-name]
// --full recalculates every representative point for a winter day (slower).
// --save creates a new JSON file under work/optimization and never overwrites one.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const atlas = path.resolve(__dirname, '..');
const before = process.argv.includes('--before');
const full = process.argv.includes('--full');
const save = process.argv.find(a => a.startsWith('--save='))?.slice(7);
const read = file => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const json = JSON.stringify;
const sha = value => crypto.createHash('sha256').update(json(value)).digest('hex');
const winterDate = '2026-12-22';
const dir = before ? path.join(root, '历史版本', '48盘-性能优化前') : atlas;
const file = path.join(dir, '00-北京四十八盘日照地图.html');
const html = read(file);
const pack = require('../src/offline.cjs').readPack(html);
const unpack = key => zlib.gunzipSync(Buffer.from(pack[key], 'base64')).toString('utf8');
const sites = JSON.parse(html.match(/const sites=(\[.*\]),\s*q=id=>/)[1]);
const audit = JSON.parse(unpack('audit').match(/const D=(.*),q=id=>/)[1]);
const tables = JSON.parse(unpack('winter').match(/const data=(.*),q=id=>/)[1]);
const rowsById = new Map(tables.map(t => [t.id, t.rows]));
assert.equal(sites.length, 48);
assert.equal(new Set(sites.map(s => s.id)).size, sites.length);
assert.equal(rowsById.size, 46);
assert.equal(tables.length, 46);
assert.deepEqual(sites.map(s => s.id).filter(id => !rowsById.has(id)).sort(), ['guanchen', 'yunjing']);
assert.deepEqual(Object.keys(pack).filter(k => k.startsWith('site-')).sort(), sites.map(s => 'site-' + s.id).sort());
assert.deepEqual(Object.keys(audit.sites).sort(), sites.map(s => s.id).sort());

// Use the cores embedded in this local build, without running its UI, loading
// Three.js or importing the builder. Three older projects have different schemas.
function model(id) {
  const page = unpack('site-' + id);
  const anchor = page.match(/const (?:PROJECT|HAIYAN|YUNJING)=|\/\* Beijing civil/);
  const end = page.indexOf('\n})();', page.indexOf('globalThis.Site'));
  assert(anchor && end > anchor.index, id + ' 缺少模型代码');
  const sym = ({yunjing:'YUNJING', haiyan:'HAIYAN', guanchen:'null'})[id] || 'PROJECT';
  const api = sym === 'PROJECT' ? '' : page.slice(page.indexOf('function v9Bays'), page.indexOf('function v9Seasons'));
  // Keep the ray loop and its Math intrinsics in the same V8 context.
  const ctx = {};
  vm.runInNewContext(page.slice(anchor.index, end + 6) + '\n' + api + '\nglobalThis.C=' + sym, ctx, {timeout:15000});
  return {...ctx, page};
}

function compareSource(id, S, C) {
  if (id === 'guanchen') {
    const snapshot=path.join(root,'v10','site.json');
    // Git 版只收录原始 V10 网页。重建包另含独立的几何数据快照。
    if(!fs.existsSync(snapshot)){
      const source=read(path.join(root,'v10','观宸 V10 水院漫游.html'));
      const start=source.indexOf('/* Beijing civil'),end=source.indexOf('\n})();',source.indexOf('globalThis.Site'));
      assert(start>=0&&end>start,'观宸 V10 缺少模型代码');
      const context={};
      vm.runInNewContext(source.slice(start,end+6),context,{timeout:15000});
      for(const k of ['lat','lon','plots','amenities','platforms','blocks','sections','neighbors'])
        assert.equal(sha(S[k]),sha(context.Site[k]),id+'/V10/'+k);
      return;
    }
    const origin = JSON.parse(read(snapshot));
    for (const k of ['lat','lon','plots','amenities','platforms','blocks']) assert.equal(sha(S[k]), sha(origin[k]), id + '/' + k);
    assert.equal(sha(S.neighbors), sha(origin.context), id + '/context');
    assert.equal(sha(S.sections), sha(origin.houses.map(({floors, ...b}) => b)), id + '/houses');
    return;
  }
  const sub = ({haiyan:'建发海晏/src', yunjing:'中建云境/src'})[id] || '北京新房日照沙盘/data/' + id;
  const origin = JSON.parse(read(path.join(root, sub, 'site.json')));
  // The atlas uses corrected coordinates for Haiyan, published in its audit page.
  if (id === 'haiyan') Object.assign(origin, {lon:116.325, lat:40.0234});
  for (const [k, v] of Object.entries(origin)) {
    if (k !== 'project') assert.equal(sha(C[k]), sha(v), id + '/site.json/' + k);
  }
}

// Separating-axis check on actual rotated prisms (not the coarse bounding
// box of an entire building). A height difference can also separate a pair.
function axes(b) {
  const a = (b.angle || 0)*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
  return [[c,s],[-s,c]];
}
function halfSpan(b, x, y) {
  const [[c,s]] = axes(b);
  return Math.abs(c*x+s*y)*b.w/2 + Math.abs(-s*x+c*y)*b.d/2;
}
function overlap(a, b) {
  const z = Math.min((a.base??0)+a.h, (b.base??0)+b.h) - Math.max(a.base??0,b.base??0);
  return Math.min(z, ...[...axes(a), ...axes(b)].map(([x,y]) =>
    halfSpan(a,x,y) + halfSpan(b,x,y) - Math.abs((a.x-b.x)*x+(a.y-b.y)*y)));
}
function inside(p, b) {
  if (p.z <= b.base || p.z >= b.top) return false;
  const x = p.x-b.x, y = p.y-b.y;
  return Math.abs(b.c*x+b.s*y) < b.hw && Math.abs(-b.s*x+b.c*y) < b.hd;
}
function inPlot(point, ring) {
  let ok=false;
  for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [x,y]=ring[i], [u,v]=ring[j];
    if ((y>point.y)!==(v>point.y) && point.x<(u-x)*(point.y-y)/(v-y)+x) ok=!ok;
  }
  return ok;
}
// A cornice face or a trim prism outside its grouped bounding box could be
// skipped by the first stage of the ray test. Check in the rotated frame.
function checkBounds(group, id) {
  const [[c,s]]=axes(group);
  for (const item of group.children) {
    const dx=item.x-group.x, dy=item.y-group.y;
    if (!(item.w>0 && item.d>0 && item.h>0 &&
          Math.abs(c*dx+s*dy)+item.w/2<=group.w/2+.00001 &&
          Math.abs(-s*dx+c*dy)+item.d/2<=group.d/2+.00001 &&
          item.base>=group.base-.00001 && item.base+item.h<=group.base+group.h+.00001)) {
      assert.fail([id,group.id,item.id,'立面构件超出包围盒'].join('/'));
    }
    for (const face of item.faces??[]) {
      for (let i=0;i<4;i++) {
        const [x,y,z]=face[i], a=x-item.x, b=y-item.y;
        if (!(Math.abs(c*a+s*b)<=item.w/2+.00001 && Math.abs(-s*a+c*b)<=item.d/2+.00001 &&
              z>=item.base-.00001 && z<=item.base+item.h+.00001)) {
          assert.fail([id,group.id,'挑檐面超出包围盒'].join('/'));
        }
      }
    }
  }
}
const report = {
  file: path.relative(root, file).replaceAll('\\','/'), full, winterDate,
  totals:{projects:0, sections:0, neighbors:0, amenities:0, defaults:0, panes:0, winterRows:0,
    dayRecalculations:0, setbackSections:0, setbackPoints:0, angledSections:0, widthReferences:0},
  labelIssues:[], drawingComparisons:[], contacts:[], mapOffsets:[], projects:[]
};
const totals = report.totals;
const close = (a,b,tol=1e-6) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b)<=tol;

function compareAudit(S, meta, id) {
  assert.equal(meta.axis, S.axis ?? 0, id + '/axis');
  for (const [actual,expected] of [[S.sections,meta.rows],[S.neighbors,meta.near],[S.amenities,meta.aux]]) {
    assert.equal(actual.length, expected.length, id + '/核查表行数');
    for (const [i,b] of actual.entries()) {
      const row = expected[i];
      assert.equal(row.id, b.id, id + '/行标识');
      for (const k of ['x','y','w','d','h','n','angle','base','top','pitch','grade','homeH','deck']) {
        if (row[k] == null) continue;
        const value = b[k] ?? (k === 'top' ? (b.base ?? 0) + b.h : 0);
        assert(close(row[k], value, .00051), [id,b.id,k,row[k],value].join('/'));
      }
    }
  }
}

function checkProject(site) {
  const {id,name} = site;
  const {Site:S, Solar:A, C, v9Point, v9Bays, page} = model(id);
  const meta = audit.sites[id], winter = rowsById.get(id), axis = S.axis ?? 0;
  const record = {id, name, sections:S.sections.length, defaults:0, panes:0, winterRows:winter?.length ?? 0, dayRecalculations:0};
  const geometry = crypto.createHash('sha256');
  const locations = crypto.createHash('sha256');
  const days = [];
  const check = (ok, ...message) => assert(ok, [id,...message].join('/'));
  compareSource(id, S, C);
  compareAudit(S, meta, id);
  check(close(S.lon, meta.solar[0]) && close(S.lat, meta.solar[1]), '经纬度');
  const offset = Math.hypot((S.lon-site.lon)*85350,(S.lat-site.lat)*111200);
  if (offset > .1) report.mapOffsets.push({id,metres:+offset.toFixed(2)});
  check(offset < 5, '地图坐标差', offset);
  check(new Set(S.sections.map(b=>b.id)).size === S.sections.length, '楼段重号');
  check(S.eaves.sets[S.eaves.depth]?.length > 0, '默认挑檐');
  const solids = [...S.blocks, ...S.neighbors];
  for (const group of [...S.relief.groups, ...Object.values(S.eaves.sets).flat()]) checkBounds(group, id);
  const boxes = A.prepare([...solids, ...S.relief.groups, ...S.eaves.sets[S.eaves.depth]]);
  const prisms = boxes.slice(0, solids.length);
  for (const b of prisms) check(b.id && [b.x,b.y,b.hw,b.hd,b.base,b.top,b.c,b.s].every(Number.isFinite) &&
    b.hw>0 && b.hd>0 && b.top>b.base, b.id, '遮挡体');
  // The fingerprint deliberately excludes labels and rendering-only objects.
  for (const part of [S.lat,S.lon,axis,solids,S.relief.groups,S.eaves.sets,S.eaves.depth]) geometry.update(json(part));
  const start = C?.default ?? {selected:'1-7',floor:9,unit:1};
  const isValid = (b,f,u) => !!b && Number.isInteger(f) && f>=1 && f<=b.n && Number.isInteger(u) &&
    u>=0 && u<b.units.length && (!S.valid || S.valid(b,f,u));
  check(isValid(S.get(start.selected),start.floor,start.unit), '默认户位');
  for (const [key, disabled] of Object.entries(C?.disabled??{})) {
    const b = S.get(key);
    for (const [f, skip] of Object.entries(disabled)) check(b && Number.isInteger(+f) && +f>0 && +f<=b.n &&
      new Set(skip).size===skip.length && skip.every(u=>Number.isInteger(u) && u>=0 && u<b.units.length && !S.valid(b,+f,u)),
      key, f, '禁选清单');
  }
  const day = A.day(winterDate,S.lat,S.lon), noon = A.position(winterDate,12,S.lat,S.lon);
  check(day.sunrise < day.noon && day.noon < day.sunset && noon.z>0 && (noon.north??noon.y)<0, '冬至太阳方向');
  const bySection = S.sections.map(b => solids.filter(t => t.id === b.id));
  for (const [j,b] of S.sections.entries()) {
    const row = meta.rows[j], own = bySection[j], ownBoxes = A.prepare(own);
    const frontBoxes = A.prepare([...own, ...S.relief.groups.filter(t=>t.id===b.id)]);
    const theta = ((b.angle ?? 0) + axis), turned = Math.abs(theta)>45;
    const [[c,s]] = axes(b);
    const plots = S.plots.map(r=>inPlot(b,r));
    check(plots.some(Boolean), b.id, '楼段中心超出地块');
    if (C?.deck) check(C.deck.plots.some(i=>plots[i]) === close(b.base,C.deck.height), b.id, '上盖基底');
    const height = b.level ? b.level(b.n) : b.n*b.pitch;
    check(Number.isInteger(b.n) && b.n>0 && b.w>0 && b.d>1.8 && b.pitch>2 && b.pitch<5 &&
      (b.first??b.pitch)>0 && height<=b.homeH+.015 && close(b.base+b.homeH,b.top) &&
      close(Math.max(...own.map(o=>(o.base??0)+o.h)),b.top), b.id, '楼层或标高');
    if (b.upper) totals.setbackSections++;
    if (turned) totals.angledSections++;
    if (b.spans) check(b.spans.every(a=>a.width>0 && Math.abs(a.ofs)+a.width/2<=b.w/2+.0001) &&
      close(b.spans.reduce((v,a)=>v+a.width,0), b.w), b.id, '户宽');
    const ref = audit.h.find(a=>a[0]===meta.short && a[1]===b.id);
    check(ref && ref[4]===b.n && ref[14]===row.count && close(ref[17],b.homeH,.00051) &&
      close(ref[18], (180-theta+360)%360,.00051), b.id, '楼段数据表');
    if (ref[7] !== '') {
      totals.widthReferences++;
      check(close(ref[6],b.w,.00051) && close(ref[6]-ref[7],+ref[8],.00051), b.id, '面宽对照差');
      if (Math.abs(ref[8])>.25) report.drawingComparisons.push({id,section:b.id,width:ref[6],reference:+ref[7],difference:ref[8],type:ref[9]});
    }
    for (const others of [...bySection.slice(j+1), ...S.amenities.map(t=>[t]), ...S.neighbors.map(t=>[t])]) {
      const depth = Math.max(...own.flatMap(p=>others.map(q=>overlap(p,q))));
      if (depth>.0001) report.contacts.push({id, a:b.id, b:others[0].id, metres:+depth.toFixed(5)});
      check(depth<=.01, b.id, others[0].id, '体块交叠超过 1 厘米', depth);
    }
    let count=0, duplicates=0, direction=0, wrongSetback=0;
    for (let f=1; f<=b.n; f++) {
      const labels = [];
      const upper = b.upper && f>b.upper.after;
      for (let u=0; u<b.units.length; u++) {
        if (!isValid(b,f,u)) continue;
        const segment = S.sectionAt ? S.sectionAt(b,f) : b;
        const shots = v9Bays(segment,u,f);
        check(shots.length>0,b.id,f,u,'窗带为空');
        const z = b.level ? b.base + (b.level(f-1)+b.level(f))/2 :
          segment.base + ((segment.isTop ? 1 : f) - .5)*segment.pitch;
        for (let r=-1; r<shots.length; r++) {
          const p = v9Point(b,f,u,r);
          const dx = p.x-segment.x, dy = p.y-segment.y;
          const lateral = dx*c+dy*s, outward = dx*s-dy*c;
          const fail = reason => check(false, b.id,f,u+1,r,reason);
          if (!close(p.z,z) || p.z<=segment.base || p.z>=segment.top || !Number.isFinite(lateral+outward) ||
              Math.abs(lateral)>b.w/2 || outward<=segment.d/2 || !close(p.nx??0,s) || !close(p.ny??-1,-c)) fail('窗位或朝向');
          if (upper && Math.abs(b.x+lateral-b.roofX)>b.roofWidth/2) fail('窗位落在退台外');
          if (r>=0 && Math.abs(segment.x+lateral-shots[r].px)>shots[r].width/2) fail('超出所选窗带');
          if (prisms.some(t=>inside(p,t))) fail('窗位落在实体内部');
          if (!A.check(p,{x:s,y:-c,z:.01},frontBoxes).lit) fail('本楼正前方自遮挡');
          if (A.check({...p,nx:-s,ny:c},{x:-s,y:c,z:.0001},ownBoxes).lit) fail('窗后无本楼墙体');
          locations.update(json([b.id,f,u,r,p.x,p.y,p.z,p.nx??0,p.ny??-1]));
          if (r>=0) continue;
          const atNoon = A.check(p,noon,boxes);
          const status = atNoon.lit ? '有直射' : atNoon.reason==='back' ? '背向太阳' : S.get(atNoon.blocker)?.name ?? atNoon.blocker;
          const entry = winter?.[record.defaults];
          if (winter) {
            if (!entry || entry[0]!==b.id || entry[1]!==f || entry[2]!==u+1 || entry[6]!==status || entry[7]!==+p.z.toFixed(2)) fail('冬至表定位、窗高或正午状态');
            labels.push(entry[3]);
            if (turned && /东|西/.test(entry[3])) direction++;
            let end=0,seconds=0;
            for (const [a,b] of entry[5]) {
              if (a<end || b<a || b>86400) fail('时段顺序');
              seconds+=b-a;
              end=b;
            }
            if (Math.abs(seconds-entry[4])>entry[5].length+1 || Math.abs(entry[4]-60*entry[8])>30) fail('累计时长或取整');
          }
          if (full || (b.id===start.selected && f===start.floor && u===start.unit)) {
            const out = A.analyze(p,winterDate,boxes,1,S.lat,S.lon);
            const intervals = out.intervals.map(([a,b])=>[Math.round(a*3600),Math.round(b*3600)]);
            const numeric = [b.id,f,u+1,Math.round(out.hours*3600),intervals,status,+p.z.toFixed(2),Math.round(out.hours*60)];
            if (entry && json(entry.filter((_,i)=>i!==3))!==json(numeric)) fail('冬至全天复算差异');
            days.push(numeric);
            record.dayRecalculations++;
          }
        }
        if (upper) totals.setbackPoints++;
        count++;
        record.defaults++;
        record.panes+=shots.length;
      }
      if (new Set(labels).size<labels.length) duplicates++;
      if (upper && (labels.length!==2 || !b.upper.left || !b.upper.right) && page.includes('两端退台。此层按两户')) wrongSetback++;
    }
    check(count===row.count, b.id, '楼段户位数');
    if (duplicates || direction || wrongSetback) report.labelIssues.push({id,section:b.id,duplicateFloors:duplicates,wrongDirectionPoints:direction,wrongSetbackFloors:wrongSetback});
  }
  check(record.defaults===meta.count && (!winter || record.defaults===winter.length), '楼盘户位数');
  record.geometryHash = geometry.digest('hex');
  record.windowHash = locations.digest('hex');
  record.winterTableHash = winter ? sha(winter.map(row=>row.filter((_,i)=>i!==3))) : null;
  record.recalculatedHash = sha(days);
  report.projects.push(record);
  totals.projects++;
  totals.neighbors+=S.neighbors.length;
  totals.amenities+=S.amenities.length;
  for (const key of ['sections','defaults','panes','winterRows','dayRecalculations']) totals[key]+=record[key];
  if (full) console.log(name,record.dayRecalculations);
}

for (const site of sites) checkProject(site);
assert.equal(totals.sections,917);
assert.equal(totals.defaults,37533);
assert.equal(totals.winterRows,35265);
assert.equal(totals.dayRecalculations,full?totals.defaults:sites.length);
report.numericHash = sha(report.projects.map(p=>[p.id,p.geometryHash,p.windowHash,p.winterTableHash]));
console.log(totals, '\n数字指纹', report.numericHash, '\n标识问题', report.labelIssues);
if (save) {
  assert(/^[\w-]+$/.test(save), '报告名只能含英文字母、数字、下划线或短横线');
  const output=path.join(atlas,'work','optimization');
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,save+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
if (!before) assert.equal(report.labelIssues.length,0,'请修正户位重复、朝向或退台提示');
