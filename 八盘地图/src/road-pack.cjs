'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const codec=fs.readFileSync(path.join(__dirname,'web-codec.js'),'utf8');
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
module.exports={packRoads,restoreRoads};
