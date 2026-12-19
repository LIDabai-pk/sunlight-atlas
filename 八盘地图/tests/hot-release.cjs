'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),sharp=require('sharp');
const {hotItems}=require('../src/hot.cjs'),{getWinter}=require('../src/expansion.cjs');
const notice=require('../src/notice.cjs');
const web=process.argv.includes('--web');
fs.mkdirSync('work/hot48',{recursive:true});
(async()=>{
 const app=web?await require('../serve-web.cjs')():{url:pathToFileURL(path.resolve('00-北京四十八盘日照地图.html')).href};
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await browser.newPage({viewport:{width:1350,height:850},offline:!web,reducedMotion:'reduce'});
 let errors=[];p.setDefaultTimeout(23000);p.on('pageerror',e=>{console.log('JSERR',e.stack?.slice(0,450));errors.push(e.message)});p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
 const f=p.frameLocator('#viewer'),ln=k=>f.locator(k);
 const go=async route=>{
  await p.evaluate(r=>{if(location.hash==='#'+r)return;document.querySelector('#wait').hidden=false;location.hash=r},route);
  await p.locator('#wait').waitFor({state:'hidden'});
 };
 const shot=async name=>sharp(await p.screenshot()).resize({width:Math.min(1040,p.viewportSize().width)}).jpeg({quality:87}).toFile('work/hot48/'+name+'.jpg');
 try{
 await p.goto(app.url+'#map?batch=new');await p.locator('#wait').waitFor({state:'hidden'});
 assert.equal(new URL(p.url()).hash,'#map');
 assert.equal(await p.locator('#newPins,#allPins,.layerSwitch').count(),0);
 assert.equal(await p.locator('.scale .project-notice').innerText(),notice.text);
 const fresh=hotItems.filter(it=>it.addition);
 assert.equal(fresh.length,15);
 assert.equal(await p.locator('.pin:visible').count(),48);
 assert.equal(await p.locator('#listBtn small').textContent(),'48');
 await p.locator('#listBtn').click();
 for(const [term,total] of [['',48],['西红门',5],['丽泽',4],['丽泽三号院',1],['青云国樾',1],['朝阳one',1],['不存在',0]]){
   await p.locator('#findSite').fill(term);assert.equal(await p.locator('.pick:visible').count(),total,term);
 }
 await p.keyboard.press('Escape');await p.locator('#hot').click();await ln('article#lijin').waitFor();
 assert.equal(await ln('article:visible').count(),30);
 for(const [batch,total] of [['first',15],['all',30],['new',15]]){
   await ln('[data-batch='+batch+']').click();assert.equal(await ln('article:visible').count(),total);
 }
 await ln('input').fill('西红门');assert.equal(await ln('article:visible').count(),5);await ln('input').fill('');
 for(const view of ['summer','facade','outlook','garden']){
   await ln('[data-kind='+view+']').click();
   await ln('article[data-group=new] img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
    img.loading='eager';await img.decode();if(!img.dataset[img.parentElement.classList[1]]||img.naturalWidth<250)throw Error('缺失 '+img.dataset.preview)
   })));
 }
 await ln('#lijin [data-query*="garden"]').click();await ln('#walkBar').waitFor();
 await ln('#switchSite').click();await ln('#siteLookup').fill('青云国樾');await ln('#siteLookup').press('Enter');
 await ln('[data-site="qingyun"][aria-current]').waitFor({state:'attached'});
 await ln('#atlasMap').click();await p.locator('#city').waitFor();await p.locator('#wait').waitFor({state:'hidden'});
 assert.equal(await p.locator('.pin:visible').count(),48);
 await p.locator('#listBtn').click();await p.locator('#findSite').fill('丽泽');assert((await p.locator('.pick:visible').count())>=4);
 await p.keyboard.press('Escape');console.log('legacy map link, aliases, 60 project previews, walk and menu passed');
 await p.locator('#pin-haichen').hover();assert.equal(await p.locator('#pin-haichen .dot').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 120, 25)');
 await p.locator('#pin-haichen').click();await ln('[data-site="haichen"][aria-current]').waitFor({state:'attached'});
 assert.equal(await ln('#siteMenu [data-site]').count(),48);
 await ln('#info').click();assert.equal(await ln('#modalbody .project-notice').innerText(),notice.text);await ln('#close').click();
 await ln('#switchSite').click();await ln('#atlasHot').click();await ln('article#haichen.chosen').waitFor();
 assert.equal(await ln('article').count(),30);
 await ln('input').fill('海宸');assert.equal(await ln('article:visible').count(),1);await ln('input').fill('');
 await ln('#haichen [data-nav="winter"]').click();await ln('#rows a').first().waitFor();
 assert.equal(await ln('#site').inputValue(),'haichen');assert.equal(await ln('#site option').count(),46);
 for(const it of hotItems){
  await ln('#site').selectOption(it.id);const details=await ln('#count').textContent();
  assert(details.replaceAll(',','').includes(String(getWinter(it).rows.length)),it.id+' '+details)
 }
 await ln('#site').selectOption('haichen');const first=ln('#rows a').first(),href=await first.getAttribute('href'),args=new URLSearchParams(href.split('#')[1]);
 await first.click();await ln('[data-site="haichen"][aria-current]').waitFor({state:'attached'});
 for(const param of ['building','floor'])assert.equal(await ln('#'+param).inputValue(),args.get(param));
 await ln('#switchSite').click();await ln('[data-site="guanchen"]').click();
 await ln('[data-site="guanchen"][aria-current]').waitFor({state:'attached'});
 await ln('#info').click();assert.equal(await ln('#modalbody .project-notice').innerText(),notice.text);await ln('#close').click();
 await ln('#walk').click();for(const name of ['xing','jun','xingUp','junUp','south']){await ln('[data-stop="'+name+'"]').click();assert.equal(await ln('#clubNote').isVisible(),name!=='south')}
 await go('site/guanchen?view=garden&stop=jun&term=summer');await ln('#clubNote').waitFor();assert((await ln('#clubNote').textContent()).includes('6.0'));
 console.log('map, menu, 30 winter series, household link and sunken courts passed');
 await go('hot');await ln('article .cover img').first().evaluate(e=>e.decode());await shot('release-hot');for(const key of ['summer','facade','outlook','garden']){await ln('[data-kind='+key+']').click();await ln('article .cover img').first().evaluate(el=>el.decode())}
 await ln('#jiahua a[data-query="view=outlook"]').click();await ln('#eyeCaption').waitFor();
 await go('audit/haichen');assert.equal(await ln('#tabs button').count(),48);assert((await ln('#detail h2').first().textContent()).includes('海宸元境'));await shot('audit-hot');
 assert.equal(await ln('main > .project-notice').innerText(),notice.text);
 for(const it of fresh){
  await ln('[data-switch="'+it.id+'"]').click();
  const detail=await ln('#detail').textContent();assert(detail.includes(it.name),it.name);
  assert(!detail.includes('undefined')&&!detail.includes('NaN'),it.name);
 }
 for(const m of ['ranking','amount']){await go(m);assert.equal(await ln('#ranks > *').count(),10)}
 await go('quick');await ln('#atlasMap').waitFor();await ln('#atlasMap').click();await p.locator('#city').waitFor();console.log('audit, two top tens, quick passed');
 if(web){
  for(const it of hotItems){
   await go('plan/'+it.id);await ln('#pick').waitFor();assert((await ln('h1').textContent()).includes(it.name));assert.equal(await ln('#atlasBoard').textContent(),'← 热门楼盘');
   const n=await ln('#pick option').count();assert(n>0);
   await ln('#sheet').evaluate(cv=>{if(cv.width===0)throw Error('blank plan')});
   if(it.reference){await ln('#seePhoto img').evaluate(e=>e.decode());await shot('haichen-check');await ln('#seePhoto').click();await ln('#bigPhoto img').waitFor()}
  }
  console.log('all 30 plans passed');
 }
 await go('map');await p.setViewportSize({width:390,height:844});await p.locator('#hot').click();await ln('article#jiahua').waitFor();await shot('release-mobile');
 await ln('article#haichen a[data-query*="garden"]').click();await ln('#walkBar').waitFor();await shot('mobile-haichen');await ln('#switchSite').click();await shot('mobile-menu');await ln('#siteLookup').fill('观宸');assert.equal(await ln('[data-site]:visible').count(),1);assert.equal(await ln('#siteLookup').evaluate(el=>el.ownerDocument.defaultView.scrollY),0);
 assert.equal(await ln('[data-site]').count(),48);
 await go('site/guanchen?view=garden&stop=xing&term=summer');await ln('#clubNote').waitFor();await shot('mobile-guanchen');
 assert.deepEqual(errors,[]);console.log('PASS',web?'web':'offline');
 }finally{if(errors.length)console.log(errors.slice(0,5));await browser.close();app.server?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
