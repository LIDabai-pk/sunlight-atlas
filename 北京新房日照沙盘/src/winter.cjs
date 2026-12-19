'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),output='01-冬至逐户对照.html';
function winter(list,load){
 const sites=[],date='2026-12-22';
 let count=0;
 for(const it of list){
  const {C,Site:S,Solar:A}=load(it);
  const boxes=A.prepare([...S.blocks,...S.neighbors,...S.relief.groups,...S.eaves.sets[C.default.eaves]]);
  const noon=A.position(date,12),rows=[];
  for(const b of S.sections){
   const labels=({1:['整层'],2:['西户','东户'],3:['西户','中户','东户'],4:['西边户','西中户','东中户','东边户']})[b.units.length]||b.units.map((_,i)=>'户位 '+(i+1));
   for(let f=1;f<=b.n;f++)for(let u=0;u<b.spans.length;u++){
    if(!S.valid(b,f,u))continue;
    const p=S.point(b,f,u),r=A.analyze(p,date,boxes,1),s=A.check(p,noon,boxes);
    const status=s.lit?'有直射':s.reason==='back'?'背向太阳':S.get(s.blocker)?.name??s.blocker;
    rows.push([b.id,f,u+1,labels[u],Math.round(r.hours*3600),r.intervals.map(([a,b])=>[Math.round(a*3600),Math.round(b*3600)]),status,Number(p.z.toFixed(2)),Math.round(r.hours*60)]);
   }
  }
  count+=rows.length;
  sites.push({id:it.id,name:it.name,stem:it.stem,rows});
 }
 const template=fs.readFileSync(path.join(__dirname,'winter.html'),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
 const body=template.replace('/* WINTER */',()=>JSON.stringify(sites).replaceAll('<','\\u003c'));
 fs.writeFileSync(path.join(root,output),body,'utf8');
 console.log(output+'　共 '+count+' 个户位。');
}
winter.out=output;
module.exports=winter;
