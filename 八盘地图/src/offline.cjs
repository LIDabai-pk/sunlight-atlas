'use strict';
// 单文件仍保留全部原图及模型。仅把索引、主路网放在启动脚本之前。
const z=require('node:zlib'),assert=require('node:assert/strict');
const {packRoads,restoreRoads}=require('./road-pack.cjs');
const zip=value=>z.gzipSync(value,{level:9}).toString('base64');
const unzip=value=>z.gunzipSync(Buffer.from(value,'base64')).toString('utf8');
function restoreScene(parts,lines){
 return parts.map(p=>typeof p==='string'?p:lines.slice(p[0],p[1]).join('\n')).join('\n');
}
// 共享逐字相同的脚本和样式行。保留原始换行符，每个项目都反向校验。
function shareScenes(pack,types){
 const pages=new Map(),freq=new Map(),dictionary=[],ids=new Map();
 for(const key of Object.keys(pack).filter(k=>k.startsWith('site-'))){
   const html=unzip(pack[key]);
   if(!html.includes('const PROJECT='))continue;
   const lines=html.split('\n');pages.set(key,lines);
   for(const s of new Set(lines))freq.set(s,(freq.get(s)||0)+1);
 }
 for(const [line,n] of freq)if(n>1){ids.set(line,dictionary.length);dictionary.push(line)}
 for(const [key,lines] of pages){
   const parts=[];
   for(const s of lines){
     const i=ids.get(s),last=parts.at(-1);
     if(i===undefined)parts.push(s);
     else if(Array.isArray(last)&&last[1]===i)last[1]++;
     else parts.push([i,i+1]);
   }
   assert.equal(restoreScene(parts,dictionary)===lines.join('\n'),true,'楼盘还原失败 '+key);
   pack[key]=zip(JSON.stringify(parts));types[key]='scene';
 }
 if(pages.size){pack.dictionary=zip(JSON.stringify(dictionary));types.dictionary='gzip'}
}

function shareImages(pack,types){
 const images=new Map();
 for(const key of ['audit','ranking','amount','hot']){
   if(!pack[key])continue;
   const raw=unzip(pack[key]);
   let html=raw.replace(/data:image\/(?:jpeg|webp|png);base64,[\w+/=]{120,}/g,uri=>{
     if(!images.has(uri)){
       const id='media-'+images.size;images.set(uri,id);pack[id]=uri;types[id]='image';
     }
     return images.get(uri);
   });
   assert.equal(html.replace(/media-\d+/g,m=>pack[m]||m)===raw,true,'图片还原失败 '+key);
   if(key==='audit'){
     html=html.replace('(previewByImage[v[0]]||v[0])','parent.atlasMedia(v[0])')
       .replace("q('big').src=v[0]","q('big').src=parent.atlasMedia(v[0])");
   }else if(key==='hot')html=html.replace('if(value)img.src=value','if(value)img.src=parent.atlasMedia(value)');
   else html=html.replace('src=d.images[Number(winter)]','src=parent.atlasMedia(d.images[Number(winter)])');
   assert.ok(html.includes('parent.atlasMedia('),'缺少媒体入口 '+key);
   pack[key]=zip(html);
 }
}
function renderOffline(input,render,read){
 const pack={...input},types=Object.fromEntries(Object.keys(pack).map(k=>[k,k.startsWith('thumb-')?'thumb':'gzip']));
 for(const key of ['map','minor']){
   pack[key]=zip(packRoads(JSON.parse(unzip(pack[key]))));types[key]='roads';
 }
 shareScenes(pack,types);shareImages(pack,types);
 // 观宸独立引擎中的水院也使用同一套解压回退。网站和独立 V10 不受影响。
 const original=unzip(pack['site-guanchen']);
 const court=original.replace('  if(!globalThis.DecompressionStream)return null;\n  try {',
  "  try {\n    if(typeof parent.atlasInflate==='function')return readCourtGLB((await parent.atlasInflate(payload)).buffer);\n    if(!globalThis.DecompressionStream)return null;");
 assert.ok(court!==original,'水院加载模板不匹配');
 pack['site-guanchen']=zip(court);
 const node=key=>{
   assert.match(key,/^[\w-]+$/);
   assert.ok(!pack[key].includes('<'),'内嵌资源错误 '+key);
   return '<script type="application/octet-stream" id="payload-'+key+'">'+pack[key]+'</script>\n';
 };
 const remaining=Object.keys(pack).filter(k=>k!=='map').map(node).join('');
 return render(types)
   .replace('<script id="packed"',()=>node('map')+'<script id="packed"')
   .replace('/* OFFLINE_HELPERS */',()=>[read('src/vendor/atlas-inflate.js'),read('src/web-codec.js'),restoreScene.toString()].join('\n'))
   .replace('</body></html>',()=>remaining+'</body></html>');
}

// 让已有的模型、场景验收工具可以同时读取历史版和按需版。
function readPack(html){
 const types=JSON.parse(html.match(/id="packed"[^>]*>([^<]+)/)[1]);
 if(types.map!=='roads')return types;
 const pack=Object.fromEntries([...html.matchAll(/id="payload-([\w-]+)">([^<]*)<\/script>/g)].map(m=>[m[1],m[2]]));
 const lines=pack.dictionary?JSON.parse(unzip(pack.dictionary)):[];
 for(const [key,kind] of Object.entries(types)){
   assert.ok(pack[key],'缺少 '+key);
   if(kind==='scene')pack[key]=zip(restoreScene(JSON.parse(unzip(pack[key])),lines));
   if(kind==='roads')pack[key]=zip(JSON.stringify(restoreRoads(z.gunzipSync(Buffer.from(pack[key],'base64')))));
 }
 return pack;
}
module.exports={readPack,renderOffline};
