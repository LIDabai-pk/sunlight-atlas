'use strict';
// node scripts/check-sites.cjs [--web=静态站目录] [--compare=原网站目录]
// 用移动端视口逐盘检查真实 WebGL 画面。只在本机回环地址提供临时服务。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright', {
  paths: [__dirname, path.dirname(process.execPath), process.cwd()]
}));
const sites = require('../miniprogram/sites.js');
const arg = name => process.argv.slice(2).find(s => s.startsWith('--' + name + '='))?.slice(name.length + 3);
const browserPath = [
  process.env.BROWSER_EXE,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(p => p && fs.existsSync(p));

async function serve(root) {
  assert.ok(fs.existsSync(path.join(root, 'index.html')), '缺少入口页 ' + root);
  const mime = {
    '.html': 'text/html;charset=utf-8', '.bin': 'application/octet-stream',
    '.glb': 'model/gltf-binary', '.json': 'application/json;charset=utf-8',
    '.js': 'text/javascript;charset=utf-8', '.css': 'text/css;charset=utf-8',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'
  };
  const server = http.createServer((req, res) => {
    const name = req.url.split('?')[0].slice(1) || 'index.html';
    if (name === 'favicon.ico') return res.writeHead(204).end();
    if (req.method !== 'GET' || !/^(?:assets\/)?[\w-]+\.\w+$/.test(name) || !mime[path.extname(name)]) {
      return res.writeHead(404).end();
    }
    fs.readFile(path.join(root, name), (err, data) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': mime[path.extname(name)], 'X-Content-Type-Options': 'nosniff' });
      res.end(data);
    });
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  return server;
}

// 在沙盘 iframe 内只读取画布像素和界面值，不读取模型内部状态。
function inspect(canvas) {
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl || gl.isContextLost()) throw Error('WebGL 上下文不可用');
  const sample = document.createElement('canvas');
  sample.width = 80;
  sample.height = 80;
  const ctx = sample.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 80, 80);
  const pixels = ctx.getImageData(0, 0, 80, 80).data;
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]) colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
  }
  const q = selector => document.querySelector(selector);
  const units = Array.from(document.querySelectorAll('#units button'));
  const active = units.filter(el => el.classList.contains('active') && !el.disabled);
  if (active.length !== 1) throw Error('缺少唯一已选的可用户位');
  const unit = active[0];
  return {
    colors: colors.size,
    values: {
      building: q('#building').value,
      buildingTitle: q('#building').selectedOptions[0].textContent.trim(),
      buildingCount: q('#building').options.length,
      floor: q('#floor').value,
      floorCount: q('#floor').options.length,
      unit: units.indexOf(unit) + 1,
      unitTitle: (unit.querySelector('span') || unit).textContent.trim(),
      unitCount: units.length,
      date: q('#date').value,
      duration: q('#duration').textContent.replace(/\s/g, ''),
      intervals: q('#intervals').textContent.trim()
    }
  };
}

async function scan(browser, root, reference) {
  const server = await serve(root);
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const results = {};
  const errors = [];
  let page;
  try {
    console.log('检查', root);
    page = await browser.newPage({
      viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
      serviceWorkers: 'block', reducedMotion: 'reduce',
      userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0 Mobile Safari/537.36 MicroMessenger/8.0.57'
    });
    page.setDefaultTimeout(45000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    await page.route(/^https?:/, route => {
      if (route.request().url().startsWith(base)) return route.continue();
      errors.push('外部请求 ' + route.request().url());
      return route.abort();
    });
    const q = s => page.frameLocator('#viewer').locator(s);
    for (const [id, name] of Object.entries(sites)) {
      try {
        await page.goto(base + '#site/' + id, { waitUntil: 'domcontentloaded' });
        await q('[data-site="' + id + '"][aria-current]').waitFor({ state: 'attached' });
        await page.locator('#wait').waitFor({ state: 'hidden' });
        await q('#map').waitFor();
        await q('#loading').waitFor({ state: 'hidden' });
        const { colors, values } = await q('#map').evaluate(inspect);
        assert.ok(colors > 35, '三维画面空白，采样颜色数 ' + colors);
        assert.ok(values.building && values.buildingTitle && values.unitTitle && values.date, '默认楼栋、户位或日期缺失');
        assert.ok(Number(values.floor) > 0, '默认楼层无效');
        assert.match(values.duration, /^(?:\d+小时[0-5]?\d分|不足1分钟)$/);
        assert.deepEqual(errors, []);
        if (reference) assert.deepEqual(values, reference[id]);
        results[id] = values;
        console.log('PASS', Object.keys(results).length, name, values.buildingTitle, values.floor + '层',
          values.unitTitle, values.date, values.duration, colors + '色');
      } catch (err) {
        throw new Error(id + ' ' + name + ' ' + errors.join(' '), { cause: err });
      }
    }
    return results;
  } finally {
    await page?.close();
    server.close();
  }
}

async function main() {
  assert.equal(Object.keys(sites).length, 48, '小程序清单应包含 48 个楼盘');
  const browser = await chromium.launch({
    executablePath: browserPath, headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
  });
  try {
    const compare = arg('compare');
    const reference = compare && await scan(browser, path.resolve(compare));
    const root = path.resolve(arg('web') || path.join(__dirname, '../web'));
    await scan(browser, root, reference);
    console.log('PASS 48 盘 WebGL 和默认户位日照检查', reference ? '已逐盘与原站比对一致' : '');
  } finally {
    await browser.close();
  }
}

main().catch(err => { console.error(err); process.exitCode = 1; });
