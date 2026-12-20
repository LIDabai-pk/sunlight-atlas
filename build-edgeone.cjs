'use strict';
const fs = require('node:fs');
const path = require('node:path');
const key = (process.env.TENCENT_MAP_KEY || '').trim();
if (!/^[a-z0-9]{5}(-[a-z0-9]{5}){5}$/i.test(key)) {
  throw Error('请在 EdgeOne 生产环境设置 TENCENT_MAP_KEY（腾讯地图网页 Key）');
}
const out = path.join(__dirname, 'edgeone-site');
fs.mkdirSync(out, {recursive:true});
let html = fs.readFileSync(path.join(__dirname, '八盘地图/00-北京四十八盘日照地图.html'), 'utf8');
// Keep the original decoder and load compressed datasets on demand.
const marker = 'const bytes=await atlasInflate(el.textContent);';
if (!html.includes(marker) || !html.includes('./tencent-config.js')) throw Error('单文件模板已变化');
html = html.replace(marker, `
 let raw = el.textContent;
 if(el.dataset.src){
   const response = await fetch(el.dataset.src);
   if(!response.ok) throw Error('资源读取失败 '+key);
   raw = await response.text();
 }
 const bytes=await atlasInflate(raw);`);
let count = 0;
html = html.replace(/(<script type="application\/octet-stream" id="payload-([\w-]+)")>(H4sI[A-Za-z0-9+/=]+)<\/script>/g,
  (_, tag, id, data) => {
    const hash = require('node:crypto').createHash('sha256').update(data).digest('hex').slice(0,16);
    const file = id+'-'+hash+'.txt';
    fs.writeFileSync(path.join(out,file),data);
    count++;
    return tag+' data-src="./'+file+'"></script>';
  });
if (!count) throw Error('未识别地图数据');
const assets = path.join(out,'assets');
fs.mkdirSync(assets,{recursive:true});
html = html.replace(/(id="payload-media-\d+">)data:image\/(webp|jpeg|png);base64,([a-zA-Z0-9+/=]+)<\/script>/g,
  (_, tag, ext, raw) => {
    const bytes = Buffer.from(raw,'base64');
    const name = require('node:crypto').createHash('sha256').update(bytes).digest('hex')+'.'+ext;
    fs.writeFileSync(path.join(assets,name),bytes);
    return tag+'assets/'+name+'</script>';
  });
html = html.replace("return q('payload-'+key).textContent;",`
 const value=q('payload-'+key).textContent;
 return value.startsWith('assets/')?new URL(value,document.baseURI).href:value;`)
 .replace('setTimeout(()=>finish(false),10000)','setTimeout(()=>finish(false),25000)')
 .replace("'腾讯地图加载超时'),16000","'腾讯地图加载超时'),45000");
fs.writeFileSync(path.join(out,'index.html'),html);
fs.writeFileSync(path.join(out,'tencent-config.js'),'window.ATLAS_MAP_CONFIG = '+JSON.stringify({key, style:'LIGHT'})+';');
console.log('已生成腾讯地图网站，拆分资源数',count);

