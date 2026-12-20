'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {records,summary,year}=require('./annual.cjs');
const prev=path.resolve(__dirname,'../../北京新房日照沙盘'),engine=require(path.join(prev,'build.cjs'));
const file=(...p)=>path.join(prev,...p),read=(...p)=>fs.readFileSync(file(...p),'utf8').replace(/^\uFEFF/,'');
const json=d=>JSON.stringify(d).replaceAll('<','\\u003c');
const amount=require('./amount.cjs');
const thumbnail=require('./thumbnails.cjs');
const extra=amount.records.filter(a=>a.id!=='haiyan'&&!records.find(r=>r.id===a.id));
const items=[...records,...extra].filter(r=>require.main!==module||!process.argv[2]||process.argv.slice(2).includes(r.id)).map(r=>{
 const item=engine.list.find(d=>d.id===r.id);
 if(item){assert.equal(item.name,r.name);return {...item,...r}}
 const meta=JSON.parse(read('data',r.id,'metadata.json'));
 return {...meta,...r,preferred:String(meta.preferred)}
});
const sea=require(path.join(prev,'../建发海晏/build.cjs'));
function alignSea(html){
 return html.replace(/("lat"\s*:\s*)40\.0224\b/,'$140.0234').replace(/("lon"\s*:\s*)116\.3222\b/,'$1116.325')
}
function seaModel(){
 const g={Math};require('node:vm').runInNewContext(alignSea(sea.core())+'\nglobalThis.C=HAIYAN',g);
 g.Site.valid=()=>true;return g
}
function calculate(it){
 const {C,Site:S,Solar:A}=it.id==='haiyan'?seaModel():engine.load(it);
 const date='2026-12-22',boxes=A.prepare([...S.blocks,...S.neighbors,...S.relief.groups,...S.eaves.sets[C.default.eaves]]);
 const noon=A.position(date,12,S.lat,S.lon),rows=[];
 for(const b of S.sections){
  const labels=b.unitLabels||({1:['整层'],2:['西户','东户'],3:['西户','中户','东户'],4:['西边户','西中户','东中户','东边户']})[b.units.length]||b.units.map((_,i)=>'户位 '+(i+1));
  for(let f=1;f<=b.n;f++)for(let u=0;u<b.spans.length;u++){
   if(!S.valid(b,f,u))continue;
   const p=S.point(b,f,u),r=A.analyze(p,date,boxes,1,S.lat,S.lon),s=A.check(p,noon,boxes);
   const status=s.lit?'有直射':s.reason==='back'?'背向太阳':S.get(s.blocker)?.name??s.blocker;
   rows.push([b.id,f,u+1,b.specialLabel?.(f,u)?b.specialLabel(f,u)+'（代表窗点）':labels[u],Math.round(r.hours*3600),r.intervals.map(([a,b])=>[Math.round(a*3600),Math.round(b*3600)]),status,Number(p.z.toFixed(2)),Math.round(r.hours*60)]);
  }
 }
 return {id:it.id,name:it.name,stem:it.stem,rows};
}
function getWinter(it){
 const key=require('node:crypto').createHash('sha256').update(it.id==='haiyan'?alignSea(sea.core()):engine.core(it)).update(calculate.toString()).digest('hex');
 const dir=path.join(__dirname,'../work/winter'),cache=path.join(dir,it.id+'.json');
 if(fs.existsSync(cache)){
  const prior=JSON.parse(fs.readFileSync(cache,'utf8'));
  if(prior.key===key)return prior.data
 }
 const data=calculate(it);
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(cache,json({key,data}));
 return data
}
// The five single-dwelling storeys have just one representative sample in the floor schedule.
const fullFloors={'0810-3':[17],'0810-4':[19],'0811-3':[20,21],'0811-4':[18]};
function labelWholeFloor(html){
 const code='const wholeFloor=(b,f)=>('+JSON.stringify(fullFloors)+')[b.id]?.includes(f);';
 return html.replace('const unitLabel=(b,u,f)=>b.specialLabel(f,u)??tagUnit(b)[u];',code+"const unitLabel=(b,u,f)=>wholeFloor(b,f)?(u===0?'整层户':'—'):tagUnit(b)[u];")
  .replaceAll("b.representative(model.floor,i)?","wholeFloor(b,model.floor)?")
}
function pages(draft=false,selectSections=source=>source){
 const data=[],winter=[];
 for(const it of [...items,{...amount.records.find(a=>a.id==='haiyan'),area:'海淀 · 清河朱房'}]){
  const {name,id,area,rank,permits,sales,stem,src,rankUrl,district,position,permitDate}=it;
  const C=id==='haiyan'?seaModel().C:engine.config(it);
  const row=draft?null:getWinter(it);
  const floors=C.homes.map(b=>b[5]);
  const images=[0,1].map(i=>{
    const fn=path.join(__dirname,'../work/previews/'+id+'-'+i+'.webp');
    return draft?'':'data:image/webp;base64,'+thumbnail('preview',fs.readFileSync(fn)).toString('base64')
  });
  data.push({name,id,area,rank,permits,sales,stem,src,rankUrl,district,position,permitDate,images,notes:id==='haiyan'?'清河朱房 0030 地块，16 栋住宅、435 个模拟户位。按分排高差处理，局部退台、窗位、户宽和层距按总图估算。保留海晏的 1.2 米默认挑檐，其他项目默认 0.6 米。':C.notes,
   buildings:new Set(C.homes.map(b=>String(b[0]).replace(/[东西中]$/,''))).size,segments:C.homes.length,
   points:row?.rows.length||0,min:Math.min(...floors),max:Math.max(...floors)});
  if(row&&id==='jiuyuan'){
   const full=row.rows.filter(([b,f])=>fullFloors[b]?.includes(f));
   assert.equal(full.length,5);
   for(const r of full)r[3]='整层户（代表窗点）'
  }
  if(row)winter.push(row)
 }
 const logo=read('src','shell.html').match(/<div class="brand">\s*(<svg[\s\S]*?<\/svg>)/)[1];
 const template=selectSections(fs.readFileSync(path.join(__dirname,'ranking.html'),'utf8')).replace('<!-- LOGO -->',()=>logo);
 const board=(rows,note,link,isAmount)=>template.replace('/* DATA */',()=>json(rows)).replace('__SUMMARY__',note).replace('__YEAR__',link.replaceAll('&','&amp;')).replaceAll('__AMOUNT__',String(isAmount));
 const ranking=board(data.filter(d=>d.rank),summary,year,false).replace('2026 年北京新房网签前十','2026 年北京新房套数前十');
 const totals=amount.records.map(a=>({...data.find(d=>d.id===a.id),...a}));
 if(!draft){
   assert.equal(data.filter(d=>d.rank).length,10);
   assert.equal(new Set(data.map(d=>d.id)).size,16);
   assert.equal(totals.filter(d=>d.rank).length,4);
   for(const r of totals)assert(r.images?.every(Boolean)&&r.points>0&&r.stem===data.find(d=>d.id===r.id).stem,r.id);
 }
 const revenue=board(totals,amount.summary,amount.url,true)
  .replaceAll('网签前十','金额前十').replace('按网签套数选楼盘','按成交总金额选楼盘')
  .replace('按年内网签套数排序，点箭头进入沙盘。','1–11 月成交总额 480.8 亿元。')
  .replace('2026 年 12 月 18 日查阅','截至 2026 年 11 月 30 日').replace('2026.12.18 查阅','2026.01–11').replace('房天下 · 全年榜','中指研究院 · 项目榜')
  .replace('网签套数与模拟户位','成交总金额与同期套数')
  .replace(/<p>网签按年内套数排名[\s\S]*?<\/p>/,'<p>两榜的来源、时间范围和统计口径不同，不能相减推算 12 月成交套数。中指表中“华润臻云”对应海淀华润·臻澐。楼盘名称按项目统一显示，模拟户位为几何模型采样点。<a href="'+amount.image+'" target="_blank" rel="noreferrer">核对原始榜图 ↗</a></p>')
  .replace('<th>年内网签</th><th>累计取证</th>','<th>成交额（亿元）</th><th>同期套数</th>');
 if(!draft)for(const it of require('./hot.cjs').hotItems)winter.push(getWinter(it));
 const table=read('src','winter.html').replace('/* WINTER */',()=>json(winter)).replace('五盘总览','榜单').replace('计算采用户位中点、','按默认代表窗点、').replace('0.6 米挑檐','各盘默认挑檐（海晏 1.2 米，其余 0.6 米）');
 return {ranking,revenue,table,data}
}
module.exports={alignSea,items,pages,engine,getWinter,prev,labelWholeFloor};
if(require.main===module)for(const it of [...items,amount.records.find(d=>d.id==='haiyan')].filter(a=>!process.argv[2]||process.argv.slice(2).includes(a.id)))console.log(it.name,getWinter(it).rows.length);
