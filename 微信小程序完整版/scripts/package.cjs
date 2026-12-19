'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const JSZip = require('jszip');
const root = path.resolve(__dirname,'..');
const fromRoot = file=>path.join(root,file);
const release = require('../release.json');
require('./check-release.cjs');
const web = Object.keys(release.files);
const project = ['project.config.json','README.md','release.json','image-stats.json',
  'package.json','启动本地预览.cmd','nginx.example.conf'];
for (const folder of ['miniprogram','scripts','预览']) {
  for (const item of fs.readdirSync(fromRoot(folder),{recursive:true,withFileTypes:true})) {
    if (!item.isFile() || !/\.(?:js|cjs|wxml|wxss|json|jpg)$/.test(item.name)) continue;
    project.push(path.relative(root,path.join(item.parentPath,item.name)).replaceAll('\\','/'));
  }
}
async function save(name,list,subdir) {
  const dest=path.join(root,'..',name);
  const zip=new JSZip();
  const read=rel=>fs.readFileSync(path.join(root,subdir,rel));
  for (const rel of list) {
    assert.ok(!rel.includes('..')&&!path.isAbsolute(rel));
    zip.file(rel,read(rel),{createFolders:false,compression:/\.(webp|jpe?g|png)$/.test(rel)?'STORE':'DEFLATE'});
  }
  const buffer=await zip.generateAsync({type:'nodebuffer',compressionOptions:{level:8}});
  const check=await JSZip.loadAsync(buffer,{checkCRC32:true});
  assert.deepEqual(Object.keys(check.files).sort(),[...list].sort());
  for (const rel of list) {
    const data=await check.file(rel).async('nodebuffer');
    assert.ok(data.equals(read(rel)),rel);
  }
  fs.writeFileSync(dest,buffer);
  assert.ok(buffer.equals(fs.readFileSync(dest)));
  console.log('PASS',name,list.length+' 个文件',buffer.length+' 字节',(buffer.length/(1024*1024)).toFixed(2)+' MiB');
}
(async()=>{
  await save('北京48盘-微信网站部署包.zip',web,'web');
  await save('北京48盘-微信小程序完整版.zip',project.concat(web.map(f=>'web/'+f)),'');
})().catch(e=>{console.error(e);process.exitCode=1;});
