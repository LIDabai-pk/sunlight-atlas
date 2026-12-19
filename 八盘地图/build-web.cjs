'use strict';
// 静态站点始终保留高清校核图，按需加载。
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),vm=require('node:vm');
const assert=require('node:assert/strict'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,18);
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8').replace(/^\uFEFF/,'');
const output=path.join(__dirname,'网站版'),assets=path.join(output,'assets');
fs.mkdirSync(assets,{recursive:true});
const {pack:files,render}=require('./build.cjs')({includePlans:true});
const links={},out=new Map(),groups={},old={};
const offline=path.join(__dirname,'00-北京四十八盘日照地图.html');
const gzip=b=>z.gzipSync(b,{level:9});
function store(category,prefix,ext,bytes){
 const file='assets/'+prefix+'-'+hash(bytes)+'.'+ext;
 if(!out.has(file)){
  out.set(file,bytes.length);
  const dst=path.join(output,file);
  fs.writeFileSync(dst,bytes);
  groups[category]=(groups[category]||0)+bytes.length;
 }
 return file;
}
const codec=read('src/web-codec.js');
const thumbnail=require('./src/thumbnails.cjs');
const restoreRoads=vm.runInNewContext(codec+'\nrestoreRoads',{TextDecoder});
function packRoads(m){
 const pairs=Object.entries(m.groups||m);
 const header=Buffer.from(JSON.stringify({keys:pairs.map(([k,l])=>[k,l.length]),labels:m.labels}));
 const out=[];
 function write(x){while(x>127){out.push(128|(x&127));x>>>=7}out.push(x)}
 write(header.length);out.push(...header);
 for(const [,lines] of pairs)for(const p of lines){
  write(p.length);
  for(let i=0;i<p.length;i++){
   const d=p[i]-(i<2?0:p[i-2]);write(((d<<1)^(d>>31))>>>0);
  }
 }
 const binary=Buffer.from(out);
 assert.equal(JSON.stringify(restoreRoads(binary)),JSON.stringify(m),'坐标无损往返不一致');
 return binary;
}
let shared;
for(const [key,raw] of Object.entries(files)){
 const category=key.split('-')[0];old[category]=(old[category]||0)+raw.length;
 const bytes=Buffer.from(raw,'base64');
 if(category==='thumb'){links[key]=store(category,'facade','webp',bytes);continue}
 let content=z.gunzipSync(bytes).toString('utf8');
 if(category==='site'||category==='quick'){
  content=content.replace(/<script>([\s\S]*?)<\/script>/,(_,code)=>{
   const lib=code.trim();
   assert(lib.includes('three.js authors')&&lib.length>500000);
   if(!shared){shared=lib;links.three=store('three','three','bin',gzip(lib))}
   assert.equal(hash(lib),hash(shared),'存在不同版本的 Three.js 运行库');
   return '<script>/* THREE_RUNTIME */</script>';
  });
  assert(content.includes('/* THREE_RUNTIME */'));
 }
 if(category==='map'||category==='minor')content=packRoads(JSON.parse(content));
 else {
  const cat=['ranking','amount'].includes(category)?'preview':category;
  const previewByImage={};
  content=content.replace(/data:image\/(jpeg|png|webp);base64,([a-zA-Z\d+/=]{120,})/g,(_,ext,base64)=>{
   const blob=Buffer.from(base64,'base64');
   const original=store(cat,cat+'-img',ext==='jpeg'?'jpg':ext,blob);
   if(category==='audit'){
    previewByImage[original]=store('auditThumb','audit-thumb','webp',thumbnail('audit',blob));
   }
   return original
  });
  if(category==='audit'){
   const marker='/* AUDIT_PREVIEWS */{}';
   assert(content.includes(marker),'请先执行 node build.cjs 同步核查页模板');
   content=content.replace(marker,()=>JSON.stringify(previewByImage))
     .replaceAll('<img alt="" src="','<img loading="lazy" alt="" src="');
  }
 }
 links[key]=store(category,key,'bin',gzip(content));
}
const swap=(src,a,b)=>{assert(src.includes(a),'缺少模板片段 '+a.slice(0,70));return src.replace(a,()=>b)};
let home=render(links);
home=swap(home,home.slice(home.indexOf("const packed=JSON.parse("),home.indexOf('const byId=')),codec+'\n'+read('src/web-loader.js')+'\n');
home=swap(home,'<img width="640" height="453" src="data:image/webp;base64,','<img loading="lazy" width="640" height="453" src="');
home=swap(home,'if(z>13){','if(z>13 && (z>base*1.02||tiles.residential)){');
home=swap(home,"Object.assign(tiles,compile(JSON.parse(t)));repaint()})","Object.assign(tiles,compile(JSON.parse(t)));repaint()}).catch(()=>{minorLoading=false})");
home=swap(home,"let html=await unpack(key);","let html;try{html=await unpack(key)}catch(e){if(turn!==serial)return;throw e}");
home=swap(home,"await bootMap();if(turn===serial)","try{await bootMap()}catch(e){mapReady=null;if(turn!==serial)return;throw e}if(turn===serial)");
home=swap(home,"请用支持文件解压的新版 Chrome 或 Edge 打开本地网页。","请检查网络连接，并使用支持解压的浏览器通过网站地址访问。离线请打开单文件版。");
home=swap(home,"<button>回到地图</button>","<button>重试</button><button>回到地图</button>");
home=swap(home,"q('wait').querySelector('button').onclick=()=>go('map')","q('wait').querySelector('button').onclick=()=>route().catch(report);q('wait').querySelector('button:last-child').onclick=()=>go('map')");
home=swap(home,'<head>','<head><link rel="icon" href="data:,">');
assert(home.length<150000);
fs.writeFileSync(path.join(output,'index.html'),home);
const map=out.get(links.map),index=Buffer.byteLength(home),total=[...out.values()].reduce((a,b)=>a+b,index);
const stats={single:fs.existsSync(offline)?fs.statSync(offline).size:null,index,map,first:index+map,total,groups,old,files:Object.fromEntries([...out].sort())};
fs.mkdirSync(path.join(__dirname,'work/runtime'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'work/runtime/size.json'),JSON.stringify(stats,null,2));
console.log({single:stats.single,index,map,first:stats.first,total,groups,files:out.size});

