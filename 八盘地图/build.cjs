'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const {items,pages,engine,labelWholeFloor}=require('./src/expansion.cjs');
const {hotItems,catalog}=require('./src/hot.cjs');
const {sites,prev}=require('./src/sites.cjs');
const enable=require('./walk/enable.cjs'),landscape=require('./gardens/integrate.cjs'),oldskin=require('./courts/oldskin.cjs'),adapt=require('./src/header.cjs');
const skins=require('./src/facades.cjs');
const thumbnail=require('./src/thumbnails.cjs');
const notice=require('./src/notice.cjs');
const scenePerformance=require('./src/scene-performance.cjs');
const read=(...p)=>fs.readFileSync(path.resolve(__dirname,...p),'utf8').replace(/^\uFEFF/,'');
const obj=(o)=>JSON.stringify(o).replaceAll('<','\\u003c');
function roads(keys){
 const g={};
 for(const key of keys)for(const f of JSON.parse(read('roads',key+'.geojson')).features){
   const {highway,natural,ring,waterway}=f.properties;
   const coords=f.geometry.type==='MultiPolygon'?f.geometry.coordinates.flat():f.geometry.coordinates;
   g[highway||natural||waterway||'ring'+ring]=coords.map(line=>{
     const list=[];
     for(const [lon,lat] of line){list.push(Math.round((lon-116.39135)*85350),Math.round((39.90735-lat)*111200))}
     return list
   })
 }
 return g;
}
// 单文件和网站共用模型与模板。网站直接使用完整资源清单，不依赖离线版是否包含图纸。
function buildAtlas({draft=false,includePlans=false}={}){
 const selectSections=source=>source
  .replace(/<!-- PLANS -->([\s\S]*?)<!-- END PLANS -->/g,(_,part)=>includePlans?part:'')
  .replace(/\/\* (PLANS|NO_PLANS) \*\/([\s\S]*?)\/\* END \*\//g,(_,mode,part)=>(mode==='PLANS')===includePlans?part:'');
 const pack={},add=(k,v)=>pack[k]=zlib.gzipSync(Buffer.from(v),{level:6}).toString('base64');
 add('map',JSON.stringify({groups:roads(['roads','rings','water']),labels:JSON.parse(read('roads/ring-labels.json'))}));
 add('minor',JSON.stringify(roads(['minor'])));
 require('./src/quick.cjs')({add,read,sites});
 add('gardens',obj(Object.fromEntries(sites.map(({id})=>{
  const {note,title,sources,stops}=landscape.data(id);
  for(const [name,url] of sources)if(!name||!/^https?:/.test(url))throw Error(id+' 来源错误 '+url);
  return [id,{note,title,sources,stops:stops.map(a=>a[0])}];
 }))));
 const old={guanchen:'../v10/观宸 V10 水院漫游.html',haiyan:'../建发海晏/建发海晏-日照模拟.html',yunjing:'../中建云境/中建云境-日照模拟.html'};
 fs.mkdirSync(path.join(prev,'成品'),{recursive:true});
 for(const it of [...items,...hotItems]){
  engine.build(it)
 }
 let logo;
 for(const {id,stem} of sites){
  const thumb=path.resolve(__dirname,'src/thumbs/'+id+'.webp');
  if(fs.existsSync(thumb))pack['thumb-'+id]=thumbnail('facade',fs.readFileSync(thumb)).toString('base64');
  else if(!draft)throw Error('缺少立面预览 '+id);
  let html;
  if(stem&&id!=='haiyan'){
    html=read(prev,'成品',stem+'-日照模拟.html');
    html=require('./src/ground.cjs')(skins(landscape.apply(enable(html,id),id),id));
    if(id==='jiuyuan')html=labelWholeFloor(html);
    if(includePlans){
      const site=hotItems.find(s=>s.id===id);
      const plan=site?.reference?require('./src/photo-plan.cjs')(site,engine.config(site),prev):read(prev,'成品',stem+'-楼位校核.html');
      add('plan-'+id,adapt(plan,'plan'))
    }
  }else{
    html=require('./gardens/legacy.cjs')(oldskin(read(old[id]),id),id);
    if(id==='haiyan'){
      html=require('./src/expansion.cjs').alignSea(html);
      if(includePlans){
        const folder=path.resolve(__dirname,'../建发海晏');
        const chart='data:image/png;base64,'+fs.readFileSync(path.join(folder,'资料/总图/朱房规划图-进深.png')).toString('base64');
        const alignment=read(folder,'建发海晏-楼位校核.html').replace('资料/总图/朱房规划图-进深.png',()=>chart)
          .replace('<h1>', '<button id="atlasBoard" style="border:0;background:none;color:#175c52;cursor:pointer">← 金额前十</button><h1>');
        add('plan-haiyan',adapt(alignment,'plan'));
      }
      const hook='const model={...HAIYAN.default,green:true,context:true,labels:true,sample:-1};';
      if(!html.includes(hook))throw Error('海晏定位入口不匹配');
      html=html.replace(hook,hook+"{const p=new URLSearchParams('__ATLAS_QUERY__'),b=S.get(p.get('building')),f=Number(p.get('floor')),u=Number(p.get('unit'))-1;if(b&&Number.isInteger(f)&&f>0&&f<=b.n&&b.spans[u])Object.assign(model,{selected:b.id,floor:f,unit:u})}");
    }
  }
  if(!logo)logo=html.match(/<div class="brand">\s*(<svg[\s\S]+?<\/svg>)/)[1];
  if(!includePlans)html=html.replace('楼位校核页可叠加图纸。','');
  const out=scenePerformance(adapt(html,'site'),id);
  for(const token of ['switchSite','id="outlook"','id="walk"','id="siteMenu"','id="atlasMap"'])if(!out.includes(token))throw Error(id+' missing '+token);
  add('site-'+id,out)
 }
 const {ranking,revenue,table,data}=pages(draft,selectSections);
 const legacyAudit=read('06-八盘基础数据核查.html');
 const audit=draft?legacyAudit:require('./src/audit13.cjs')(legacyAudit,{includePlans});
 add('audit',audit);
 if(hotItems.length)add('hot',require('./src/hot-page.cjs')(includePlans));
 add('ranking',adapt(ranking,'ranking'));add('amount',adapt(revenue,'amount'));add('winter',adapt(table,'winter'));
 const render=payload=>read('src/home.html').replaceAll('__COUNT__',String(sites.length))
   .replace('<!-- AUTHOR -->',notice.meta).replace('<!-- NOTICE -->',notice.footer)
   .replace('<!-- LOGO -->',()=>logo).replace('__SITES__',()=>obj(sites)).replace('__SCRIPT__',()=>read('src/map.js')+'\n'+selectSections(read('src/router.js'))).replace('__PACK__',()=>obj(payload));
 return {pack,render,audit,data};
}
module.exports=buildAtlas;
if(require.main===module){
 const draft=process.argv.includes('--draft');
 const {pack,render,audit,data}=buildAtlas({draft,includePlans:process.argv.includes('--with-plans')});
 // 离线包也只保存一次渲染库。网页构建仍由 build-web.cjs 分离资源。
 const encode=text=>zlib.gzipSync(Buffer.from(text),{level:6}).toString('base64');
 let library;
 for(const key of Object.keys(pack).filter(k=>k==='quick'||k.startsWith('site-'))){
  const html=zlib.gunzipSync(Buffer.from(pack[key],'base64')).toString('utf8');
  const page=html.replace(/<script>([\s\S]*?)<\/script>/,(_,code)=>{
   const lib=code.trim();
   if(!lib.includes('three.js authors')||lib.length<500000||(library&&lib!==library))throw Error('渲染库不一致 '+key);
   if(!library){library=lib;pack.three=encode(lib)}
   return '<script>/* THREE_RUNTIME */</script>';
  });
  if(page===html)throw Error('未找到渲染库 '+key);
  pack[key]=encode(page);
 }
 const result=require('./src/offline.cjs').renderOffline(pack,render,read);
 const save=(file,value)=>fs.writeFileSync(path.join(__dirname,file),value);
 if(draft){fs.mkdirSync(path.join(__dirname,'work/topten'),{recursive:true});save('work/topten/draft.html',result)}
 else{
  save('06-四十八盘基础数据核查.html',audit);
  if(data.length!==16||data.some(d=>!d.points)||sites.length!==18+hotItems.length||hotItems.length!==catalog.length||sites.length!==48)throw Error('楼盘数据缺失');
  save('00-北京四十八盘日照地图.html',result);
  for(const name of ['00-北京三十三盘日照地图.html','00-北京十八盘日照地图.html','00-北京十三盘日照地图.html','00-北京八盘日照地图.html'])save(name,result);
  console.log(data.map(d=>d.name+' '+(d.sales?d.sales+'套 ':'金额榜 ' )+d.buildings+'栋 '+d.points+'户位').join('\n'));
 }
 console.log((Buffer.byteLength(result)/1048576).toFixed(2)+' MiB, '+sites.length+' sites, '+Object.keys(pack).length+' payloads');
}
