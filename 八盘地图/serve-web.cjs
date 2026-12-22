'use strict';
// 本机服务只监听回环地址。完整工程优先使用分包站点，单文件发布包自带全部模型。
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { parseEnv } = require('node:util');
const page = '00-北京四十八盘日照地图.html';
const website = path.join(__dirname, '网站版-腾讯地图');
const configPath = path.resolve(__dirname, '../.env.local');

function readConfig() {
  const key = process.env.TENCENT_MAP_KEY ||
    (fs.existsSync(configPath) && parseEnv(fs.readFileSync(configPath, 'utf8')).TENCENT_MAP_KEY) || '';
  if (key && !/^[a-z\d]{5}(?:-[a-z\d]{5}){5}$/i.test(key)) {
    throw Error('请检查 TENCENT_MAP_KEY 格式');
  }
  return Buffer.from('window.ATLAS_MAP_CONFIG = ' + JSON.stringify({ key, style: 'LIGHT' }) + ';');
}

async function start(port = 0, {single = false} = {}) {
  if (!single && fs.existsSync(path.join(website, 'index.html')) &&
      fs.existsSync(path.join(__dirname, 'serve-tencent.cjs'))) {
    return { ...await require('./serve-tencent.cjs')(port), edition: '腾讯地图分包版' };
  }
  const html = path.join(__dirname, page);
  const extra = fs.existsSync(path.join(__dirname, 'local-buildings.cjs')) ? require('./local-buildings.cjs')() : null;
  fs.accessSync(html, fs.constants.R_OK);
  const server = http.createServer((req, res) => {
    const here = ':' + server.address().port;
    const file = req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if (!['127.0.0.1'+here, 'localhost'+here].includes(req.headers.host) ||
        !['GET','HEAD'].includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    if (extra?.serve(req,res,file)) return;
    if (!['/', '/index.html', '/'+encodeURIComponent(page), '/tencent-config.js'].includes(file)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const js = file === '/tencent-config.js';
      const config = js ? Buffer.concat([readConfig(),extra?.config||Buffer.alloc(0)]) : null;
      res.writeHead(200, {
        'Content-Type': (js ? 'text/javascript' : 'text/html') + '; charset=utf-8',
        'Content-Length': js ? config.length : fs.statSync(html).size
      });
      if (req.method === 'HEAD') res.end();
      else if (js) res.end(config);
      else fs.createReadStream(html).on('error', () => res.destroy()).pipe(res);
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject).listen(port, '127.0.0.1', () => {
      resolve({server, url:'http://127.0.0.1:'+server.address().port+'/', edition:'腾讯地图单文件版'});
    });
  });
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const port = Number(args.find(a => /^\d+$/.test(a)) || 8178);
  start(port, {single: args.includes('--single')}).then(({url, edition}) => {
    console.log(edition + '  ' + url);
    console.log('左上角显示“腾讯地图”即为在线底图，显示“本地底图”时可点击配置。按 Ctrl+C 停止服务。');
    if (args.includes('--open') && process.platform === 'win32') {
      const child = require('node:child_process').spawn('explorer.exe', [url], {windowsHide:true, stdio:'ignore'});
      child.on('error', () => console.log('请在浏览器中打开 ' + url));
      child.unref();
    }
  }).catch(err => {
    console.error(err.code === 'EADDRINUSE' ? '端口已占用，请先检查正在运行的服务或指定其他端口。' : err.message);
    process.exitCode = 1;
  });
}
module.exports = start;
