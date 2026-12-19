'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {items,engine,getWinter}=require('./expansion.cjs');
const notice=require('./notice.cjs');
const notes={
 hejing:['通州宋庄，按房天下图钉换算项目位置。','总图规划红线宽度为北侧京榆旧线 40 米、西侧宋庄文化区二路 15 米、东侧宋庄文化区三路 25 米、南侧宋庄镇政府南街 30 米。车道宽度待核。','南侧建模三段现状住宅，自西向东约为 12、11、12 层。东侧学校与更远建筑未纳入。'],

};
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\uFEFF/,'');
const round=(n,d=3)=>+n.toFixed(d);
module.exports=function audit13(source,{includePlans=false}={}){
 const {hotItems}=require('./hot.cjs'),all=[...items,...hotItems];
 const D=JSON.parse(source.slice(source.indexOf('const D=')+8,source.indexOf(',q=id=>')));
 assert.equal(D.order.length,8);
 D.p[0].push('住宅外立面');
 D.p[0].splice(3,3,'日照经度','日照纬度','经纬度差折算距离_m');
 const jing=D.sites.jingxu;
 const coord=engine.config(items.find(s=>s.id==='jingxu'));
 assert.deepEqual([coord.lon,coord.lat],[jing.lon,jing.lat]);
 jing.solar=[jing.lon,jing.lat];
 jing.text[0]='坐标已统一 · 停车轮廓待核';
 jing.text[1]='已统一日照与地图坐标。西侧停车设施边角仍按矩形简化，局部多占约 3.3 米。';
 jing.text[2]='按黄庄村 1622-002 地块核对。原日照输入采用百度 BD-09 图钉，换算后与地图统一使用 WGS84 估位，住宅局部坐标不变。';
 D.p.find(r=>r[0]===jing.short).splice(3,4,jing.lon,jing.lat,0,jing.text[2]);
 const hai=D.sites.haiyan;
 hai.solar=[hai.lon,hai.lat];
 hai.text[0]='地图与日照坐标已统一';hai.text[1]='结合西邻臻澐总图，修正原日照点向西南偏移约 263 米的问题。地坪分排高差保留。';
 hai.text[2]='以朱房村路和两盘地界交叉核验，统一采用地图估位。';
 const hr=D.p.find(r=>r[0]==='海晏');hr.splice(3,4,hai.lon,hai.lat,0,hai.text[2]);
 for(const it of all.slice(5)){
   const {name,short,id,area,lat,lon}=it,{C,Site:S}=engine.load(it);
   const [pos,roads,neighbors]=C.audit||notes[id]||[
     '按项目公开位置与规划图近似定位，详见模型说明。',
     C.roads?.length?[...new Set(C.roads.map(r=>r[5]+' '+r[4]+' 米'))].join('、')+'。规划走廊或图量值，车行道待核。':'道路缺少可复量的图注，路面为示意。',
     C.near?.length?'已纳入 '+C.near.length+' 个邻区体块，详见下表。':'无可匹配的场外楼高与轮廓，未计入周边遮挡。'
   ];
   const rows=[],near=[],aux=[];
   const count=getWinter(it).rows.length;
   const picture=fs.readFileSync(path.join(__dirname,'plans',id+'.webp')).toString('base64');
   const links=C.sources.map(v=>[v.title,v.url]).filter(v=>v[0]&&/^https?:/.test(v[1]));
   assert(links.length>0);
   const pitches=S.sections.map(b=>b.pitch),lo=round(Math.min(...pitches),2),hi=round(Math.max(...pitches),2);
   const base=C.deck?'以街道为零，模型上盖花园、住宅首层基准及上盖配套标高为 +'+C.deck.height+' 米。'+(C.platformNote||C.method):it.hotRank?(C.platformNote||[C.notes,C.method,...(C.audit||[])].join('').split(/[。；]/).filter(x=>/抬板|抬升|架空|地坪/.test(x)).join('。')||'按共同地坪模拟，未取得整体抬板标高的确证。'):S.sections.some(b=>b.base!==0)?'表中为相对起算标高。局部架空与整体抬板须结合剖面复核。':'模型采用共同地坪，未取得整体抬板标高的确证。架空及非住宅部分按分栋资料简化。';
   const levels=(it.reference?'楼段宽按楼号鸟瞰或沙盘资料估算。':C.refWidth?'可辨的图注面宽列在参考宽栏。':'楼段宽按总图外包轮廓估读。')+(C.floorPitch?'住宅层距与主高度分别处理，模型层距约 ':'主高度按层均分，模型层距约 ' )+lo+(lo===hi?'':' 至 '+hi)+' 米，实际净高及单套面宽待核。';
   const methodology=C.method.replace(/紫旭西路、紫旭东路.*?米。/,'');
   const boundary={
     qingyun:'03-1 东段的外包矩形与地块斜角相交，约 0.17 平方米在折线外。',
     jiatang:'1、2 号楼的外包矩形局部超出模型地块折线约 0.59、2.03 平方米。',
     fangcheng:'2 号楼的外包矩形局部超出模型地块折线约 0.54 平方米。',
     xinghuan:'2-1 号楼的外包矩形局部超出模型地块折线约 1.43 平方米。',
     jinghua:'1 号西段斜角和 12 号的外包矩形局部超出模型地块折线约 12.36、1.64 平方米。'
   }[id];
   const text=[it.reference?'鸟瞰估排 · 楼位待核':(C.coverage||'总图建模 · 局部待核'),C.notes,pos,C.plot+'。'+methodology+(boundary?boundary+'该差值反映简化轮廓的误差。':''),levels,base,roads,neighbors,it.kind+'。'+it.note];
   links.push(...it.links.filter(([,u])=>!links.some(([,v])=>v===u)));
   const meta={name,short,area,lat,lon,solar:[C.lon,C.lat],axis:C.axis,plots:C.plots,rows,near,aux,count,text,links,pics:[['data:image/webp;base64,'+picture,it.reference?'楼号鸟瞰 · 带透视，仅作相邻关系参考':includePlans?'建模所用规划底图 · 高清版见楼位校核':'建模所用规划底图']]};
   D.order.push(id);D.sites[id]=meta;
   D.p.push([short,lon,lat,C.lon,C.lat,round(Math.hypot((lon-C.lon)*85350,(lat-C.lat)*111200),2),...text.slice(2)]);
   for(const b of S.sections){
     const {x,y,w,d,n,h,base,angle,top,pitch}=b,no=String(b.id);
     const count=getCount(b,S);
     rows.push({id:no,x,y,w,d,n,h,base,angle,top,pitch,count});
     const label=id==='xinghuan'?({'2-1':'2-4','2-2':'2-3','2-3':'2-2','2-4':'2-1','3-1':'3-2','3-2':'3-1'}[no]||no):no;
     const remark=it.addition?(C.rowNotes?.[no]||null):b.upper?'21 至 23 层两端各退约 6.3 米，按两处代表窗点估算。':Object.keys(b.merged).length?'12 至 14 层按西段整层合户推定，各层保留一个代表窗点。':id==='runyuan'&&n===3?'三层别墅只在首层计户。':id==='runyuan'&&['7','8','26','36','46'].includes(no)?'跃层只在奇数层计户。北侧一层门厅未计入整高进深。':id==='jinghua'&&no==='12'?'首层不采样，2 至 12 层按每层 5 点，13 层 4 点，分布待核。':null;
     D.h.push([short,no,label,n,n,h,w,C.refWidth?.[no]??'',C.refWidth?.[no]?round(w-C.refWidth[no]):'',C.refWidth?.[no]?'参考图注':it.reference?'透视估读':'图量',round(pitch,4),base,round(top),d,count,x,y,h,round((180-C.axis-angle+360)%360),'待核',(b.first!==pitch?'首层计 '+b.first+' 米。':'')+(remark??(count===n*b.spans.length?'主楼简化轮廓':id==='jiuyuan'?'首层架空不采样，整层户按一处窗点计算。':'已排除 '+(n*b.spans.length-count)+' 个非住宅或推定空缺户位'))]);
   }
   assert.equal(rows.reduce((n,r)=>n+r.count,0),count);
   for(const [values,target,kind] of [[S.neighbors,near,'周边'],[S.amenities,aux,'区内配套']]){
     for(const {id,x,y,w,d,h,base,angle} of values){
       target.push({id,x,y,w,d,h,base,angle,top:round(base+h)});
       const n=String(id).match(/(\d+)\s*(?:层|F\b)/i)?.[1]||'待核';
       D.n.push([short,kind,id,n,h,base,round(base+h),w,d,x,y,'按总图及公开资料简化，高度以模型输入为准。'])
     }
   }
 }
 D.order=[...all.map(it=>it.id),'guanchen','haiyan','yunjing'];
 for(const s of require('./sites.cjs').sites){
   const rec=D.sites[s.id];
   if(rec.text.length<9)rec.text.push(s.kind+'。'+s.note);
   const row=D.p.find(r=>r[0]===rec.short);
   if(row.length===12)row.push(rec.text[8]);
   assert.equal(row[12],rec.text[8]);
 }
 const sites=D.order.map(id=>D.sites[id]),sum=fn=>sites.reduce((s,item)=>s+fn(item),0);
 const stat=sum(s=>s.rows.length)+' 个住宅楼段 · '+sum(s=>s.near.length)+' 个周边体块 · '+sum(s=>s.aux.length)+' 个区内配套';
 assert.equal(D.h.length-1,sum(s=>s.rows.length));
 assert.equal(D.n.length-1,sum(s=>s.aux.length+s.near.length));
 const csvDir=path.join(__dirname,'../audit/forty-eight');
 fs.mkdirSync(csvDir,{recursive:true});
 for(const [key,label] of Object.entries({p:'地块与道路',h:'住宅楼段',n:'周边与配套',simCSV:'试算逐点对照'})){
  assert(D[key].every(row=>row.length===D[key][0].length),label+' 列数不一致');
  const csv=D[key].map(r=>r.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(',')).join('\r\n');
  fs.writeFileSync(path.join(csvDir,label+'.csv'),'\uFEFF'+csv+'\r\n')
 }
 const diffs=JSON.parse(read('../audit/eighteen/变化拆分.json'));
 D.reviewCSV=read('../audit/eighteen/五盘复核前后逐户对照.csv');
 assert.equal(D.reviewCSV.trimEnd().split(/\r?\n/).length,1+diffs.reduce((n,d)=>n+d.samples,0));
 for(const r of diffs)assert.equal(r.samples,D.sites[r.id].count);
 const findings={
   hejing:'南邻三段住宅的楼层和高度与图纸相符，补充四周道路红线。',
   jiuyuan:'路口拟合修正原点，拆分两座家园中心的高低体块。',
   jiatang:'按图注校正主体面宽、进深和 1 号楼起算标高，分离低门厅。',
   xinghuan:'窗心按 3 米层距估算，主楼遮挡保留公示高度 H。',
   fangcheng:'校准 14 栋主体和门厅，补入北侧与东南侧 19 个遮挡体块。'
 };
 const changes='<section class="review"><h2>套数榜新增五盘 · 已应用的修正</h2><p class="sub">按 2026 年冬至同一窗点比较。共 '+diffs.reduce((a,r)=>a+r.samples,0).toLocaleString('en-US')+' 个点，'+diffs.reduce((a,r)=>a+r.changes,0).toLocaleString('en-US')+' 个点的显示分钟数改变。范围取各户修正后减修正前，正数表示直射增加。</p><div class="compare5">'+diffs.map(r=>'<button data-go="'+r.id+'"><strong>'+D.sites[r.id].short+'</strong><b>'+r.changes+' / '+r.samples+' 点改变</b><span>'+(r.changes?(r.min+' 至 +'+r.max+' 分钟'):'分钟数不变')+'</span><small>'+findings[r.id]+'</small></button>').join('')+'</div></section>';
 const {summary:receipts,table}=require('../audit/amount-review/compare.cjs')();
 D.amountCSV=table;
 for(const row of receipts)assert.equal(row.after,D.sites[row.id].count);
 const add=k=>receipts.reduce((n,r)=>n+r[k],0).toLocaleString('zh-CN');
 const info={
  runyuan:'5 栋复式的主体进深改为约 22.7 米，北侧低门厅不再按 8 层遮挡。',
  zijing:'6 号楼顶部两侧退台，南面补入两栋高层。邻楼层距暂按 2.8 米估算。',
  jinghua:'补计南、西、北邻。12 号楼由 48 点调整为 59 点，另有 10 院只计遮挡。',
  yuhai:'核对 30 栋房源表，补建学校及办公退台，校正道路和一步阳台。',
  zhenyun:'3、7、11 号楼西段顶三层推定合户，按公示答复取消开敞阳台。'
 };
 const fmt=n=>n>0?'+'+n:String(n);
 const z=receipts.find(a=>a.id==='zijing').south;
 const latest='<section class="review" id="amount-review"><h2>金额榜新增五盘 · 冬至复核</h2><p class="sub">修订后共 '+add('after')+' 个代表窗点。同位置的 '+add('comparable')+' 个点中，'+add('changes')+' 个点的直射分钟数改变。差值为修订后减修订前。京华玖序 12 号楼重排和臻澐顶层合户另列，不计算跨户差值。</p><div class="compare5">'+receipts.map(r=>'<button data-go="'+r.id+'"><strong>'+D.sites[r.id].short+'</strong><b>'+r.changes+' / '+r.comparable+' 点改变</b><span>'+(r.changes?fmt(r.min)+' 至 '+fmt(r.max)+' 分钟':'可比点分钟数不变')+'</span><small>'+info[r.id]+'</small></button>').join('')+'</div><p class="sub"><b>紫京宸园对南邻高度较敏感。</b> 仅改变两栋南邻的估算层距，取 2.7 米时单点最多增加 '+z[1].max+' 分钟，取 3.0 米时最多减少 '+(-z[3].min)+' 分钟。层距及楼号对应仍待核实。</p></section>';
 const template=read('../audit/template.html')
  .replace('</head>',notice.meta+'<style>.foot{padding-bottom:12px}.project-notice{border-top:1px solid #dce3e3;padding:12px 0 28px;font-size:12px;color:#5c6e72;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}</style></head>')
  .replace('</main>',notice.footer+'</main>')
  .replace('<div class="buttons"><button data-download="p">','<div class="buttons"><button data-download="amountCSV">金额榜五盘对照 CSV</button><button data-download="reviewCSV">套数榜五盘对照 CSV</button><button data-download="p">')
  .replace("const data=D[k].map","const data=typeof D[k]==='string'?D[k]:D[k].map")
  .replace("simCSV:'试算逐点对照'","simCSV:'试算逐点对照',reviewCSV:'五盘复核前后逐户对照',amountCSV:'金额榜五盘复核前后逐户对照'")
  .replace("data+'\\r\\n'","data+(typeof D[k]==='string'?'':'\\r\\n')")
  .replace('另有日照坐标系混用问题。','日照与地图坐标已另行统一。')
  .replace('三个坐标试算均不移动建筑轮廓。','三个坐标试算均不移动建筑轮廓。十八盘版已采用璟序和海晏的坐标修正，其余情景保留为历史试算。')
  .replace('住宅层指模型模拟的住宅楼层数。','模型层数含局部架空、商业等楼层，实际采样范围见逐楼说明。')
  .replace('日照原始值','日照经纬度')
  .replace('<div class="summary">',()=>latest+changes+'<h3>原有 8 盘 · 历史对照试算</h3><div class="summary">')
  .replace('</style>', '.review{margin:18px 0 26px}.compare5{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px}.compare5 button{display:grid;align-content:start;text-align:left;padding:15px;gap:7px;line-height:1.5;white-space:normal}.compare5 strong{color:#243b3b;font-size:15px}.compare5 b{color:#186553;font-size:16px}.compare5 span{font-size:13px;color:#97531c}.compare5 small{font-size:13px;font-weight:400;color:#536267}</style>')
  .replace(/(?<!十)八盘/g,'四十八盘').replace('8 个项目',D.order.length+' 个项目').replace('2026.12.18','2026.12.19').replace("'周边楼层'];","'周边楼层','住宅外立面'];")
  .replace('住宅主层数和主屋面高度大体符合所用规划图。影响低层日照较大的偏差集中在周边建筑的高度和轮廓。以下试算单独保存，正式沙盘沿用原参数。','点击楼盘可查看总图、模型参数和待核项目。新增项目按公开资料建模，实际窗位、部分楼高、抬板及周边遮挡仍需复核。下列偏差试算沿用原八盘核查记录。')
  .replace('冬至日照对照试算','冬至日照对照试算 · 原八盘记录')
  .replace('168 个住宅楼段 · 116 个周边体块 · 75 个区内配套',stat)
  .replace('7,108 个住宅采样点',sum(s=>s.count).toLocaleString('en-US')+' 个住宅采样点')
  .replace('新五盘的路面沿地界统一绘制','有道路资料的项目按规划走廊近似绘制，其余路面为示意')
  .replace('/* PLAN_LINK */',includePlans?`(${JSON.stringify([...all.map(it=>it.id),'haiyan'])}.includes(id)?'<a data-nav="plan" data-id="'+id+'" class="btn" href="'+base+'plan/'+id+'">楼位校核</a>':'')+`:'')
  .replace('</style>','@media(min-width:900px){nav#tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}}nav#tabs{flex-wrap:wrap}nav#tabs button{white-space:normal;line-height:1.4}</style>')
  .replace("location.hash.slice(1):'park'", "location.hash.slice(1):'hejing'");
 return template.replace('__DATASET__',()=>JSON.stringify(D).replaceAll('<','\\u003c'))
};
function getCount(b,S){
 let count=0;
 for(let f=1;f<=b.n;f++)for(let u=0;u<b.spans.length;u++)count+=Number(S.valid(b,f,u));
 return count
}
