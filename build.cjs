'use strict';
// 从仓库根目录构建。两个独立沙盘要先生成，供总地图读取。
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const target=process.argv[2] || 'all';
if(!['all','web','offline','wechat'].includes(target)){
  throw Error('可用目标为 all、web、offline 或 wechat');
}
function run(directory,source){
  execFileSync(process.execPath,[source],{
    cwd:path.join(__dirname,directory),stdio:'inherit',windowsHide:true
  });
}
for(const name of ['中建云境','建发海晏'])run(name,'build.cjs');
if(target==='all'||target==='offline')run('八盘地图','build.cjs');
if(target!=='offline')run('八盘地图','build-web.cjs');
if(target==='wechat')run('微信小程序完整版','scripts/build.cjs');
