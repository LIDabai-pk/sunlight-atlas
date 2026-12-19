'use strict';
// 仅写本机配置，不访问微信后台，不上传任何文件。
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const {siteAddress} = require('../miniprogram/routes');
const project = require('../project.config.json');
const [, , address, appid] = process.argv;
const value = address && siteAddress(address);
if (!value || !/^wx[0-9a-f]{16}$/i.test(appid||'')) {
  console.error('请填写以 /index.html 结尾的 HTTPS 地址和真实小程序 AppID。\n示例  node scripts/configure.cjs https://sun.example.cn/atlas/index.html wx0123456789abcdef');
  process.exitCode=1;
} else {
  project.appid=appid;
  project.setting.urlCheck=true;
  fs.writeFileSync(path.join(root,'miniprogram','config.js'),
    '// 正式入口。请同步核对微信后台的业务域名设置。\nmodule.exports = { siteUrl: '+JSON.stringify(value)+' }\n');
  fs.writeFileSync(path.join(root,'project.config.json'),JSON.stringify(project,null,2)+'\n');
  console.log('已更新本机工程的 AppID 和访问地址。请在微信开发者工具中验证 '+value);
}
