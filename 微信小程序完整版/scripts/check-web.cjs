'use strict';
// node scripts/check-web.cjs [--web=静态站目录] [--shots=截图目录]
// 仅模拟移动端浏览器。微信业务域名、WebView 内核和真机手势需另行验收。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(require.resolve('playwright', {
  paths: [__dirname, path.dirname(process.execPath), process.cwd()]
}));
const arg = name => process.argv.slice(2).find(v => v.startsWith('--' + name + '='))?.slice(name.length + 3);
const root = path.resolve(arg('web') || path.join(__dirname, '../web'));
const shots = arg('shots');
const executablePath = [
  process.env.BROWSER_EXE,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(p => p && fs.existsSync(p));
const mime = {
  '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml'
};

async function start() {
  assert.ok(fs.existsSync(path.join(root, 'index.html')), '没有入口页 ' + root);
  const server = http.createServer((req, res) => {
    const name = req.url.split('?')[0].slice(1) || 'index.html';
    if (!['GET', 'HEAD'].includes(req.method) || !/^(?:[\w-]+\/)*[\w.-]+\.[\w-]+$/.test(name)) {
      return res.writeHead(404).end();
    }
    fs.readFile(path.join(root, name), (error, data) => {
      if (error) return res.writeHead(404).end();
      res.writeHead(200, {
        'Content-Type': mime[path.extname(name)] || 'application/octet-stream',
        'Content-Length': data.length,
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(req.method === 'HEAD' ? null : data);
    });
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  return server;
}

// 取样实际绘制的像素，防止只有工具栏出现而三维模型空白。
async function inspectScene(canvas) {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const sample = document.createElement('canvas');
  sample.width = 90;
  sample.height = 56;
  const ctx = sample.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 90, 56);
  const rgba = ctx.getImageData(0, 0, 90, 56).data;
  const colors = new Set();
  let hash = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const color = (rgba[i] << 16) + (rgba[i + 1] << 8) + rgba[i + 2];
    colors.add(color);
    hash = (Math.imul(hash, 31) + color) | 0;
  }
  return { colors: colors.size, hash };
}

async function run() {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  let browser;
  const server = await start();
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const errors = [];
  try {
    browser = await chromium.launch({
      executablePath, headless: true,
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
    });
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true,
      deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block',
      userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0 Mobile Safari/537.36 MicroMessenger/8.0.57'
    });
    page.setDefaultTimeout(35000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    await page.route(/^https?:/, route => {
      if (route.request().url().startsWith(url)) return route.continue();
      errors.push('外部请求 ' + route.request().url());
      return route.abort();
    });
    const q = s => page.frameLocator('#viewer').locator(s);
    const goto = async hash => {
      await page.evaluate(h => { location.hash = h; }, hash);
      await page.waitForURL(url + hash);
    };
    const check = async name => {
      await page.locator('#wait').waitFor({ state: 'hidden' });
      for (const frame of page.frames()) {
        const [width, total] = await frame.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
        assert.ok(total <= width + 1, name + ' 横向溢出 ' + total + ' > ' + width);
      }
      if (shots) {
        // 等触屏点击高亮淡出后再截图，避免高亮遮挡底图和核查资料。
        await page.waitForTimeout(380);
        await page.screenshot({ path: path.join(shots, name + '.jpg'), quality: 90 });
      }
      console.log('PASS', name);
    };
    const readySite = async id => {
      await q('[data-site="' + id + '"][aria-current]').waitFor({ state: 'attached' });
      await q('#map').waitFor();
      await q('#loading').waitFor({ state: 'hidden' });
      assert.equal(await q('#siteMenu [data-site]').count(), 48);
    };
    const sample = async () => {
      const result = await q('#map').evaluate(inspectScene);
      assert.ok(result.colors > 35, '三维模型空白或未完成渲染');
      return result.hash;
    };

    await page.goto(url + '#map?batch=new');
    await page.waitForURL(url + '#map');
    await page.locator('#pin-runyuan').waitFor();
    const wx = await page.evaluate(() => typeof window.atlasExport === 'function');
    if (!arg('web')) assert.ok(wx, '微信导出适配未加载');
    const sheet = page.locator('#wechatSheet[open]');
    const dismiss = async () => {
      await sheet.getByRole('button', { name: '关闭' }).tap();
      await sheet.waitFor({ state: 'hidden' });
    };
    const verifyCopy = async (label, value) => {
      // 保持系统剪贴板不变，只核对复制按钮提交到浏览器的文本。
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true, value: { writeText: async text => { window.testClipboard = text; } }
        });
      });
      await sheet.getByRole('button', { name: label }).tap();
      const copied = await page.evaluate(() => window.testClipboard);
      assert.ok(value && copied?.replace(/\r\n/g, '\n') === value, '复制内容与预览文本不一致');
      await dismiss();
    };
    assert.equal(await page.locator('#newPins,#allPins,.layerSwitch').count(), 0);
    const notice = page.locator('.scale .project-notice');
    const message = '本项目因个人兴趣开发，数据与效果仅供参考；泪光雨建议您，购房有风险，入场需谨慎';
    assert.equal(await notice.textContent(), message);
    const checkModelNote = async () => {
      await q('#info').tap();
      const note = q('#modal .project-notice');
      await note.waitFor();
      assert.equal(await note.textContent(), message);
      await note.scrollIntoViewIfNeeded();
      assert.ok(await note.evaluate(el => el.closest('dialog').scrollWidth <= el.closest('dialog').clientWidth + 1));
      await q('#modal #close').tap();
      await q('#modal').waitFor({ state: 'hidden' });
    };
    for (const [width, height] of [[320, 640], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await check('map-' + width);
      await notice.waitFor();
      const rect = await notice.boundingBox();
      assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width + 1 && rect.y + rect.height <= height + 1);
      assert.equal(await page.locator('.pin:visible').count(), 48);
    }
    await page.locator('#hot').tap();
    await q('article#lijin').waitFor();
    assert.equal(await q('article:visible').count(), 30);
    await q('[data-batch=new]').tap();
    assert.equal(await q('article:visible').count(), 15);
    await q('input').fill('西红门');
    assert.equal(await q('article:visible').count(), 5);
    await q('input').fill('');
    await q('input').blur();
    await q('article:visible img').first().evaluate(im => im.decode());
    await check('hot');
    await q('#lijin [data-query*="garden"]').tap();
    await readySite('lijin');
    await q('#walkBar').waitFor();
    await sample();
    await check('lijin-garden');
    await checkModelNote();

    await q('#switchSite').tap();
    await q('#siteLookup').fill('观宸');
    assert.equal(await q('#siteMenu [data-site]:visible').count(), 1);
    await q('[data-site="guanchen"]').tap();
    await readySite('guanchen');
    await checkModelNote();
    await q('#date').evaluate(el => {
      el.value = '2026-12-22';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.equal((await q('#duration').textContent()).replace(/\s/g, ''), '4小时51分');
    const winter = await sample();
    await q('#time').evaluate(el => {
      el.value = '810';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.equal(await q('#clock').textContent(), '13:30');
    await check('guanchen-winter');
    if (wx) {
      await q('#save').tap();
      const image = sheet.locator('img[src^="data:image/png"]');
      await image.waitFor();
      assert.ok(await image.evaluate(async im => { await im.decode(); return im.naturalWidth >= 300 && im.naturalHeight >= 300; }));
      await check('wechat-save');
      await dismiss();
    }
    await q('[data-term="90"]').tap();
    assert.equal(await q('#date').inputValue(), '2026-06-21');
    const frames = new Set([winter]);
    const compareFrame = async name => {
      const value = await sample();
      assert.ok(!frames.has(value), name + ' 画面未更新');
      frames.add(value);
      await check('guanchen-' + name);
    };
    await compareFrame('summer');
    const duration = await q('#duration').textContent();
    for (const [mode, indicator] of [['facade', '#detailBar'], ['walk', '#walkBar'], ['outlook', '#eyeCaption'], ['persp', '#map']]) {
      await q('#' + mode).tap();
      await q('#' + mode + '.active').waitFor();
      await q(indicator).waitFor();
      assert.equal(await q('#duration').textContent(), duration);
      if (mode === 'walk') {
        await q('[data-stop=xing]').tap();
        await q('#clubNote').waitFor();
        await q('[data-stop=jun]').tap();
        assert.match(await q('#clubNote').textContent(), /6\.0/);
      }
      if (mode !== 'persp') await compareFrame(mode);
    }
    const floor = q('#floor');
    const other = await floor.evaluate(el => Array.from(el.options).find(o => o.value !== el.value && !o.disabled).value);
    await floor.selectOption(other);
    assert.equal(await floor.inputValue(), other);
    await goto('#winter/lijin');
    const first = q('#rows a').first();
    await first.waitFor();
    assert.equal(await q('#site option').count(), 46);
    assert.match((await q('#count').textContent()).replace(/,/g, ''), /1060/);
    const args = new URLSearchParams((await first.getAttribute('href')).split('#')[1]);
    await check('winter');
    if (wx) {
      await q('#download').tap();
      const text = await sheet.locator('textarea').inputValue();
      assert.equal(text.trim().split('\n').length, 1061, '完整导出应包含标题行及 1060 户位');
      await check('wechat-winter-csv');
      await verifyCopy('复制表格内容', text);
    }
    await first.tap();
    await readySite('lijin');
    for (const field of ['building', 'floor']) assert.equal(await q('#' + field).inputValue(), args.get(field));
    await check('winter-to-site');

    await goto('#plan/lijin');
    await q('#sheet').waitFor();
    assert.equal(await q('#pick option').count(), 14);
    assert.ok(await q('#sheet').evaluate(async () => { await pic.decode(); return pic.naturalWidth > 500; }));
    await q('#pick').selectOption({ index: 1 });
    await q('#zoomIn').tap();
    await q('#fit').tap();
    await check('plan');
    await goto('#audit/lijin');
    await q('#tabs button').first().waitFor();
    assert.equal(await q('#tabs button').count(), 48);
    assert.equal(await q('.project-notice').textContent(), message);
    await check('audit');
    await q('[data-switch="zhenyun"]').tap();
    const thumb = q('.pics img').first();
    await thumb.scrollIntoViewIfNeeded();
    const small = await thumb.evaluate(async im => { await im.decode(); return im.naturalWidth; });
    await q('[data-pic]').first().tap();
    await q('#light[open]').waitFor();
    const big = await q('#big').evaluate(async im => { await im.decode(); return im.naturalWidth; });
    assert.ok(small > 0 && big > small, '核查页大图未加载');
    await check('audit-image');
    await page.keyboard.press('Escape');
    if (wx) {
      const link = q('.links a[href^="http"]').first();
      const href = await link.evaluate(a => a.href);
      await link.tap();
      const value = await sheet.locator('textarea').inputValue();
      assert.equal(value, href);
      assert.equal(page.context().pages().length, 1, '外部资料不应在微信内另开页面');
      await check('wechat-link');
      await verifyCopy('复制链接', value);
      await q('[data-download=h]').tap();
      const csv = await sheet.locator('textarea').inputValue();
      assert.ok(csv.split('\n').length > 48, '住宅校核资料未生成');
      await verifyCopy('复制表格内容', csv);
    }
    for (const [route, name] of [['ranking', '龙樾海序'], ['amount', '北京润园']]) {
      await goto('#' + route);
      await q('#name').filter({ hasText: name }).waitFor();
      await q('#ranks > *').first().waitFor();
      await q('#photo').evaluate(im => im.decode());
      assert.equal(await q('#ranks > *').count(), 10);
      await check(route);
    }

    await goto('#quick');
    await q('#samples button').first().waitFor();
    await q('#query').fill('龙跃苑一区');
    await q('#hits button').first().tap();
    await q('#building').fill('1号楼');
    await q('#match').tap();
    await q('#room').fill('302');
    await q('#unit').fill('2');
    await q('#unit').blur();
    await q('#simulate').tap();
    await q('#scene[data-view]').waitFor();
    assert.equal(await q('#duration').innerText(), '7 小时 10 分');
    await q('#showSide').selectOption('N');
    assert.equal(await q('#duration').innerText(), '0 小时 0 分');
    await q('#showSide').selectOption('S');
    await check('quick');
    await q('#atlasMap').tap();
    await notice.waitFor();
    assert.equal(await page.locator('.pin:visible').count(), 48);
    assert.equal(await page.locator('#viewer').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS 移动端网页回归完成', root);
  } finally {
    if (errors.length) console.error(errors.slice(0, 10));
    await browser?.close();
    server.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
