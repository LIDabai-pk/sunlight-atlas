'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const {engine,items,getWinter}=require('../../src/expansion.cjs');
const file=(...a)=>path.join(__dirname,...a),json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const key=r=>JSON.stringify(r.slice(0,3)),number=x=>Math.round(1000*x)/1000;
function south(it,rows){
 const {Site:S,Solar:A,C}=engine.load(it);
 const sample=S.neighbors.filter(a=>a.id.includes('熙悦尚郡'));
 assert.equal(sample.length,2);
 const result=[];
 for(const pitch of [null,2.7,2.8,3.0]){
  const near=S.neighbors.filter(a=>!sample.includes(a));
  if(pitch)for(const a of sample)near.push({...a,h:+a.id.match(/(\d+)层/)[1]*pitch});
  const solids=A.prepare([...S.blocks,...near,...S.relief.groups,...S.eaves.sets[C.default.eaves]]);
  const differences=rows.map(r=>{
   const p=S.point(S.get(r[0]),r[1],r[2]-1);
   const t=A.analyze(p,'2026-12-22',solids,1,S.lat,S.lon);
   if(pitch===2.8)assert.equal(Math.round(t.hours*3600),r[4]);
   return Math.round(t.hours*60)-r[8];
  });
  const max=Math.max(...differences),min=Math.min(...differences);
  const i=differences.findIndex(d=>Math.abs(d)===Math.max(Math.abs(max),Math.abs(min)));
  result.push({pitch,changes:differences.filter(v=>v).length,min,max,example:differences[i]?[...rows[i].slice(0,3),rows[i][8],rows[i][8]+differences[i]]:null});
 }
 return result
}
function compare(){
 const ids=['runyuan','zijing','jinghua','yuhai','zhenyun'],summary=[];
 const csv=[['项目','楼段','层','原户位序号','现户位序号','类型','原标签','现标签','原窗心米','现窗心米','原直射秒','现直射秒','原直射分钟','现直射分钟','可比变化分钟','原正午','现正午']];
 for(const id of ids){
  const it=items.find(i=>i.id===id),prev=json(file('before',id,id+'.json')).data.rows,rows=getWinter(it).rows;
  const oldSite=json(file('before',id,'site.json')),oldCore=engine.core(it).replace(/^const PROJECT=.*;/,()=> 'const PROJECT='+JSON.stringify({...oldSite,project:it.name,utc:8,paint:it.paint,default:{eaves:.6,...oldSite.default}})+';');
  const g={Math};vm.runInNewContext(oldCore,g);
  const {Site:S}=engine.load(it);
  const index=a=>{const m=new Map(a.map(r=>[key(r),r]));assert.equal(m.size,a.length);return m};
  const a=index(prev),b=index(rows),deltas=[],examples=[];
  const point=(site,r)=>site.point(site.get(r[0]),r[1],r[2]-1);
  let oldOnly=0,newOnly=0;
  function add(u,v,reason,diff=''){
   const r=v||u;
   csv.push([it.name,...r.slice(0,2),u?.[2]??'',v?.[2]??'',reason,u?.[3]??'',v?.[3]??'',u?.[7]??'',v?.[7]??'',u?.[4]??'',v?.[4]??'',u?.[8]??'',v?.[8]??'',diff,u?.[6]??'',v?.[6]??'']);
  }
  for(const k of new Set([...a.keys(),...b.keys()])){
   const u=a.get(k),v=b.get(k),[no,f]=u||v;
   const split=id==='jinghua'&&no==='12'?'12 号楼重新分布':id==='zhenyun'&&S.get(no).merged[f]?'西段顶层合户':'';
   if(split){
    if(u){add(u,null,split+' · 原点');oldOnly++}
    if(v){add(null,v,split+' · 新点');newOnly++}
    continue
   }
   assert(u&&v,id+k);
   const p=point(g.Site,u),q=point(S,v),dist=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
   assert(dist<=.0011,id+' 窗点移动，须单列 '+k+' '+dist);
   const diff=v[8]-u[8];deltas.push(diff);
   add(u,v,dist>1e-6?'同窗位（毫米舍入）':'同窗位',diff);
   if(diff)examples.push({point:v.slice(0,3),from:u[8],to:v[8],delta:diff,offset:number(dist)});
  }
  const m={id,before:prev.length,after:rows.length,oldOnly,newOnly,comparable:deltas.length,changes:examples.length,min:Math.min(...deltas),max:Math.max(...deltas),example:examples.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))[0]||null};
  assert.equal(m.before,m.oldOnly+m.comparable);assert.equal(m.after,m.newOnly+m.comparable);
  if(id==='zijing'){
   const dest=file('南邻敏感性.json'),hash=crypto.createHash('sha256').update(engine.core(it)).update(south.toString()).update(JSON.stringify(rows)).digest('hex');
   let cache=fs.existsSync(dest)?json(dest):{};
   if(cache.hash!==hash){cache={hash,results:south(it,rows)};fs.writeFileSync(dest,JSON.stringify(cache,null,2))}
   m.south=cache.results
  }
  summary.push(m)
 }
 const table=csv.map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
 fs.mkdirSync(file('../eighteen'),{recursive:true});
 fs.writeFileSync(file('../eighteen/金额榜五盘复核前后逐户对照.csv'),'\uFEFF'+table);
 fs.writeFileSync(file('summary.json'),JSON.stringify(summary,null,2));
 return {table,summary}
}
module.exports=compare;
if(require.main===module)console.log(JSON.stringify(compare().summary,null,2));
