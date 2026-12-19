'use strict';
// 本地预览只向当前电脑提供 release.json 中的文件，支持在子目录部署的回归测试。
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const zlib = require('node:zlib');
const {promisify} = require('node:util');
const gzip = promisify(zlib.gzip);
const {files} = require('../release.json');
const root = path.join(__dirname,'..','web');
const types = {
  '.html':'text/html; charset=utf-8', '.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.bin':'application/octet-stream', '.glb':'model/gltf-binary',
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.jpeg':'image/jpeg'
};
async function start(port=8179, prefix='/') {
  const server = http.createServer(async (req,res)=>{
    const url = req.url.split('?')[0];
    const key = url.startsWith(prefix) ? url.slice(prefix.length) || 'index.html' : '';
    if (!['GET','HEAD'].includes(req.method) || !Object.hasOwn(files,key)
        || !/^(?:assets\/)?[\w-]+\.\w+$/.test(key)) return res.writeHead(404).end();
    try {
      const ext = path.extname(key);
      const headers = {
        'Content-Type':types[ext], 'X-Content-Type-Options':'nosniff', 'Vary':'Accept-Encoding',
        'Cache-Control':key==='index.html' ? 'no-cache' : 'public, max-age=3600',
        'Referrer-Policy':'no-referrer'
      };
      let data = await fs.promises.readFile(path.join(root,key));
      if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && !types[ext].startsWith('image/')) {
        data = await gzip(data);
        headers['Content-Encoding'] = 'gzip';
      }
      res.writeHead(200,{...headers,'Content-Length':data.length});
      res.end(req.method==='HEAD'?null:data);
    } catch (e) {
      console.error(key,e.message);
      res.writeHead(500).end();
    }
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',ok));
  return server;
}
module.exports = {start};
if (require.main===module) {
  start().then(server=>{
    const url='http://127.0.0.1:'+server.address().port+'/index.html#map';
    console.log('已启动北京新房日照沙盘。预览时请保留此窗口，退出请按 Ctrl+C。\n'+url);
    if (process.argv.includes('--open') && process.platform==='win32') {
      require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],
        {windowsHide:true},err=>{if(err) console.error('请用浏览器打开上方地址。');});
    }
  }).catch(e=>{
    console.error(e.code==='EADDRINUSE'?'本机 8179 端口已被使用，请检查之前启动的预览窗口。':e.message);
    process.exitCode=1;
  });
}
