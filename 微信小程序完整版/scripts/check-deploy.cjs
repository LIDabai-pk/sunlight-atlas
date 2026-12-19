'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const {start} = require('./serve.cjs');
const executablePath = [process.env.BROWSER_EXE, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
async function run(){
  const server = await start(0,'/sun/');
  const base = 'http://127.0.0.1:'+server.address().port+'/sun/';
  const url = base+'index.html';
  let browser;
  try {
    const response=await fetch(url);
    assert.equal(response.headers.get('content-encoding'),'gzip');
    const index=await response.text();
    const assets=JSON.parse(index.match(/id="packed"[^>]*>([^<]+)/)[1]);
    assert.equal((await fetch(base+'release.json')).status,404);
    assert.equal((await fetch(base+'miniprogram/config.js')).status,404);
    browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
    const page=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});
    await page.addInitScript(()=>{Object.defineProperty(window,'DecompressionStream',{value:undefined});});
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>requests.push(r.url()));
    const q=selector=>page.frameLocator('#viewer').locator(selector);
    const failOnce=key=>page.route(base+assets[key]+'*',route=>route.fulfill({status:503,contentType:'text/html',body:'<p>503</p>'}),{times:1});
    const retry=async()=>{
      await page.locator('#wait button').first().waitFor();
      await page.locator('#wait button').first().click();
    };
    await failOnce('map');
    await page.goto(url+'#map');
    await retry();
    await page.locator('#pin-lijin').waitFor();
    assert.ok(requests.every(u=>u===url||u===base+assets.map),'地图加载了多余资源 '+requests.join(' '));
    const road=await fetch(base+assets.map,{method:'HEAD'});
    assert.equal(road.headers.get('content-encoding'),'gzip');
    const size=Number(response.headers.get('content-length'))+Number(road.headers.get('content-length'));
    assert.ok(size > 350000 && size < 450000);
    console.log('PASS 子目录及地图断网重试，入口和主路网 gzip 响应正文合计约',Math.round(size/1024),'KiB');
    await failOnce('site-lijin');
    await page.goto(url+'#site/lijin?building=1&floor=1&unit=1');
    await retry();
    await q('#building').waitFor();
    assert.equal(await q('#building').inputValue(),'1');
    assert.equal(await q('#floor').inputValue(),'1');
    assert.equal(await q('#units button').first().getAttribute('aria-pressed'),'true');
    assert.ok(!requests.some(u=>/\/(?:audit-|plan-|court-|qcity-|qblocks-)/.test(u)));
    await page.goto(url+'#site/guanchen?view=garden&term=summer&stop=xing');
    await q('#clubNote').waitFor();
    assert.equal(await q('#date').inputValue(),'2026-06-21');
    assert.equal(await q('#walk').evaluate(el=>el.ownerDocument.defaultView.eval('!!courtV10')),true);
    assert.ok(requests.some(u=>/court-.*\.glb$/.test(u)));
    assert.ok(requests.every(u=>u.startsWith(base)));
    console.log('PASS 故障页重试、定位具体楼层和户位、观宸完整 GLB 与夏季漫游');
    await page.goto(url+'#winter/lijin');
    await q('#rows a').first().waitFor();
    const download=page.waitForEvent('download');
    await q('#download').click();
    const file=await download;
    assert.match(file.suggestedFilename(),/1060户位\.csv$/);
    assert.equal(await file.failure(),null);
    await file.delete();
    assert.deepEqual(errors,[]);
    console.log('PASS 普通浏览器仍可下载 CSV');
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
