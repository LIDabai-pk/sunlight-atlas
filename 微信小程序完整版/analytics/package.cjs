'use strict';
// 在微信网站成品上生成可独立部署的统计包，不改默认网站和离线文件。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const JSZip = require('jszip');
const root=path.join(__dirname,'..');
const target=path.join(root,'..','北京48盘-微信网站部署包-含访客统计.zip');
const names={...require('../miniprogram/sites.js'),quick:'选点测日照'};
const release=require('../release.json');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const sha=txt=>createHash('sha256').update(txt).digest('hex').slice(0,16);
function once(text,anchor,replacement){
  assert.equal(text.split(anchor).length,2,'网站模板变更 '+anchor);
  return text.replace(anchor,()=>replacement);
}
function build(){
  require('../scripts/check-release.cjs');
  assert.ok(Object.keys(names).every(k=>/^[a-z0-9]+$/.test(k)));
  const files=new Map(Object.keys(release.files).map(f=>[f,fs.readFileSync(path.join(root,'web',f))]));
  const put=(p,text)=>files.set(p,Buffer.from(text,'utf8'));
  const client=read('client.js'),filename='assets/atlas-stats-'+sha(client)+'.js';
  new vm.Script(client);
  put(filename,client);
  let index=once(files.get('index.html').toString(),'</head>','<script defer src="'+filename+'"></script></head>');
  const call='attachFrame(frame.contentWindow,mode,id);';
  index=once(index,call,call+'\n     try{window.atlasStats?.attach(frame.contentWindow,mode,id)}catch{}');
  put('index.html',index);
  put('stats.html',read('stats.html'));
  for(const mode of ['event','stats']){
    const handler=read('edge.mjs')+'\nconst NAMES='+JSON.stringify(names)+';\n'+
      'export async function onRequest(context){return handle(context,"'+mode+'",NAMES);}\n';
    put('edge-functions/api/atlas-'+mode+'.js',handler);
  }
  const headers=(source,obj)=>({source,headers:Object.entries(obj).map(([key,value])=>({key,value}))});
  const noStore={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
  put('edgeone.json',JSON.stringify({headers:[
    ...['/stats.html','/stats'].map(p=>headers(p,{...noStore,'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"})),
    headers('/api/*',noStore),headers('/index.html',{'Cache-Control':'no-cache'})
  ]},null,2));
  return files;
}
async function save(){
  const files=build(),zip=new JSZip();
  for(const [name,data] of files){
    assert.ok(data.length<25000000&&!name.includes('..')&&!name.startsWith('/'));
    zip.file(name,data,{createFolders:false,compression:/\.(webp|jpg|png)$/.test(name)?'STORE':'DEFLATE'});
  }
  const bytes=await zip.generateAsync({type:'nodebuffer',compressionOptions:{level:8}});
  const check=await JSZip.loadAsync(bytes,{checkCRC32:true});
  assert.equal(Object.keys(check.files).length,files.size);
  for(const [file,data] of files)assert.ok((await check.file(file).async('nodebuffer')).equals(data),file);
  fs.writeFileSync(target+'.pending',bytes);
  assert.ok(fs.readFileSync(target+'.pending').equals(bytes));
  fs.renameSync(target+'.pending',target);
  console.log('PASS 统计包逐文件校验',target,files.size,bytes.length);
}
module.exports={build,target};
if(require.main===module)save().catch(e=>{console.error(e);process.exitCode=1});
