'use strict';
// 比较新旧单文件中的原始资源。只允许冬至表的户位名称列变化。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const z=require('node:zlib'),{readPack}=require('../src/offline.cjs');
const root=path.join(__dirname,'..'),name='00-北京四十八盘日照地图.html';
const read=file=>readPack(fs.readFileSync(file,'utf8'));
const before=read(process.env.BASELINE_FILE||path.join(root,'../历史版本/48盘-性能优化前',name));
const after=read(process.env.ATLAS_FILE||path.join(root,name));
const raw=(pack,key)=>z.gunzipSync(Buffer.from(pack[key],'base64')).toString('utf8');
for(const key of ['map','minor','three','quick','qcity','qblocks','gardens'])
  assert.ok(raw(before,key)===raw(after,key),'数据不一致 '+key);
const thumbs=Object.keys(before).filter(k=>k.startsWith('thumb-'));
assert.equal(thumbs.length,48);
for(const key of thumbs)assert.ok(before[key]===after[key],key);
const boards=['audit','ranking','amount','hot'];
const media=new Set(boards.flatMap(k=>raw(before,k).match(/data:image\/(?:jpeg|webp|png);base64,[\w+/=]{120,}/g)||[]));
const restored=new Set(boards.flatMap(k=>(raw(after,k).match(/media-\d+/g)||[]).map(id=>after[id])));
assert.ok(media.size>0&&media.size===restored.size&&[...media].every(v=>restored.has(v)),'内嵌图片不一致');
const tables=p=>JSON.parse(raw(p,'winter').match(/const data=(.*),q=id=>/)[1]);
const old=tables(before),current=tables(after),changed={};
assert.deepEqual(current.map(t=>t.id),old.map(t=>t.id));
const numeric=row=>row.filter((_,i)=>i!==3);
let rows=0;
for(const [i,t] of old.entries()){
  const now=current[i].rows;
  assert.equal(t.rows.length,now.length,t.id);
  for(const [j,row] of t.rows.entries()){
    assert.deepEqual(numeric(row),numeric(now[j]),t.id+' '+j);
    if(row[3]!==now[j][3])changed[t.id]=(changed[t.id]||0)+1;
    rows++;
  }
}
assert.equal(rows,35265);
console.log('PASS 路网、三维库、选点、园林、配图与冬至数值',{images:media.size,thumbs:thumbs.length,rows,changed});
