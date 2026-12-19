'use strict';
const {chromium}=require('playwright'),start=require('../serve-web.cjs'),fs=require('fs'),assert=require('assert/strict');
const stats=require('../work/runtime/size.json');
(async()=>{
 const {server,url}=await start();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const log=[],errors=[],requests=[];
  for(const [width,height] of [[1440,920],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),q=s=>p.frameLocator('#viewer').locator(s);
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.on('response',r=>{if(!r.url().startsWith('data:')&&r.url().startsWith(url)){requests.push(r.url().slice(url.length));if(!r.ok())errors.push(r.url())}});
   p.setDefaultTimeout(40000);
   const stage=async label=>{
    await p.locator('#wait').waitFor({state:'hidden'});
    const assets=requests.splice(0),bytes=assets.reduce((n,f)=>n+(f?stats.files[f]:stats.index),0);
    log.push({width,label,assets,bytes});console.log(width,label,bytes,assets.length);
    assert(bytes>0&&bytes<5000000,label);return assets
   };
   const hash=async h=>{await p.waitForFunction(t=>location.hash===t,h);await p.locator('#wait').waitFor({state:'hidden'})}
   const navigate=async h=>{await p.evaluate(h=>{location.hash=h},h);await hash(h)};
   const checkImage=async s=>await q(s).first().evaluate(async im=>{await im.decode();if(!im.naturalWidth)throw Error('空图')});
   await p.goto(url);await p.locator('#pin-runyuan .dot').waitFor();await p.waitForTimeout(220);
   assert.equal(await p.locator('.pin:visible').count(),48);
   const first=await stage('地图');assert(first.length===2&&first[1].startsWith('assets/map-'));assert(stats.first<550000);
   await p.screenshot({path:'work/runtime/map-'+width+'.jpg',quality:90});
   await p.locator('#amount').click();await hash('#amount/runyuan');await checkImage('#photo');
   assert.equal(await q('#align').count(),1);
   const board=await stage('金额榜');assert.equal(board.filter(f=>f.endsWith('.webp')).length,1);
   await q('#winter').click();await checkImage('#photo');await stage('冬至预览');
   await q('#enter').click();await hash('#site/runyuan');await q('#walk').waitFor();await q('#loading').waitFor({state:'hidden'});
   const one=await stage('润园沙盘');assert.equal(one.filter(f=>f.startsWith('assets/three-')).length,1);
   await q('#switchSite').click();await q('[data-site="zijing"]').click();await hash('#site/zijing');await q('#loading').waitFor({state:'hidden'});await q('#facade').waitFor();
   const two=await stage('紫京宸园沙盘');assert.equal(two.length,1);
   await q('#walk').click();await q('#walkKeys').waitFor();await q('#outlook').click();await q('#eyeCaption').waitFor();
   await navigate('#plan/zijing');await q('#sheet').waitFor();await p.frames()[1].evaluate(async()=>{await pic.decode();if(pic.naturalWidth<600)throw Error('底图错误')});await stage('楼位校核');
   await navigate('#audit');await q('[data-switch="zhenyun"]').click();
   assert.equal(await q('[data-nav=plan]').count(),1);
   const thumb=q('.pics img').first();
   await thumb.scrollIntoViewIfNeeded();await checkImage('.pics img');
   const audit=await stage('数据核查');
   assert(audit.some(a=>a.startsWith('assets/audit-thumb-'))&&!audit.some(a=>a.startsWith('assets/audit-img-')));
   const smallWidth=await thumb.evaluate(img=>img.naturalWidth);
   assert(smallWidth>0&&smallWidth<=480);
   await q('[data-pic]').first().click();await q('#light[open]').waitFor();await checkImage('#big');
   assert(await q('#big').evaluate(img=>img.naturalWidth)>smallWidth);
   assert((await stage('核查放大图')).some(a=>a.startsWith('assets/audit-img-')));
   await p.keyboard.press('Escape');
   await navigate('#winter/zhenyun');await q('#rows tr').first().waitFor();await stage('冬至逐户');
   await q('#rows a').first().click();await q('[data-site="zhenyun"][aria-current]').waitFor({state:'attached'});await q('#loading').waitFor({state:'hidden'});await stage('逐户定位');
   await q('#atlasMap').click();await hash('#map');await p.locator('#plus').click();for(let n=0;n<4;n++)await p.locator('#plus').click();
   await p.waitForFunction(()=>!!tiles?.residential);await stage('次级道路');
   await p.close()
  }
  const p=await browser.newPage({viewport:{width:390,height:844}});
  const paths=[];p.on('request',r=>paths.push(r.url().slice(url.length)));p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/assets/amount-*.bin',route=>route.fulfill({status:503,body:'test'}),{times:1});
  await p.goto(url+'#amount/runyuan');
  await p.getByRole('button',{name:'重试'}).click();
  await p.frameLocator('#viewer').locator('#photo').evaluate(im=>im.decode());
  assert(!paths.some(s=>s.startsWith('assets/map-')||s.startsWith('assets/three-')||s.startsWith('assets/site-')));
  assert.equal(paths.filter(s=>s.startsWith('assets/amount-')).length,2);
  await p.close();console.log('PASS deep link cold start and one 503 retry');
  assert.deepEqual(errors,[]);
  fs.writeFileSync('work/runtime/test-web.json',JSON.stringify(log,null,2));console.log('PASS');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
