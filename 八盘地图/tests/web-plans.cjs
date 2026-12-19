'use strict';
// 核查页、榜单和图纸都通过网站入口访问。离线版默认没有这些图纸。
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const start=require('../serve-web.cjs'),{sites}=require('../src/sites.cjs');
const {items,engine}=require('../src/expansion.cjs');
const {hotItems}=require('../src/hot.cjs');
(async()=>{
 const {server,url}=await start();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const page=await browser.newPage({viewport:{width:1366,height:860},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(!r.ok())errors.push(r.url())});
  const q=selector=>page.frameLocator('#viewer').locator(selector);
  await page.goto(url+'#audit');
  await q('.house').waitFor();
  const projects=sites.filter(s=>s.stem);
  const plans=await page.evaluate(()=>Object.keys(packed).filter(k=>k.startsWith('plan-')).sort());
  assert.deepEqual(plans,projects.map(s=>'plan-'+s.id).sort());
  for(const s of sites){
   await q('[data-switch="'+s.id+'"]').click();
   assert.equal(await q('[data-nav=plan]').count(),s.stem?1:0,s.id);
  }
  await q('[data-switch=park]').click();
  await q('[data-nav=plan]').click();
  await page.waitForURL('**#plan/park');
  await q('#pick').selectOption({index:2});await q('#zoomIn').click();await q('#fit').click();
  assert((await q('#metrics').textContent()).trim());
  for(const s of projects){
   const hash='#'+(s.hotRank?'hot':s.rank?'ranking':'amount')+'/'+s.id;
   await page.evaluate(h=>{location.hash=h},hash);
   const align=s.hotRank?'article#'+s.id+' [data-nav=plan]':'#align';
   await q(align).waitFor();
   assert.equal(await q(s.hotRank?'article#'+s.id+' h2':'#name').textContent(),s.name);
   await q(align).click();
   await page.waitForURL('**#plan/'+s.id);
   if(s.id==='haiyan'){
    assert.match(await q('#paper').getAttribute('href'),/^assets\/plan-img-/);
    await q('#paper').evaluate(async a=>{const im=new Image();im.src=a.getAttribute('href');await im.decode()});
   }else{
    const item=[...items,...hotItems].find(it=>it.id===s.id),config=engine.config(item);
    await q('#sheet').waitFor();
    if(item.reference)await q('#seePhoto img').evaluate(im=>im.decode());
    else assert(await page.frames()[1].evaluate(async()=>{await pic.decode();return pic.naturalWidth>500}));
    assert.equal(await q('#pick option').count(),config.homes.length);
    assert.equal(await q('#pick').inputValue(),String(config.default.selected));
   }
   await q('#atlasBoard').click();await page.waitForURL('**'+hash);await q(align).waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS website',plans.length,'plan sheets, audit links, ranking links and return navigation');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
