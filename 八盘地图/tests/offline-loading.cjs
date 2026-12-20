'use strict';
// 在真实的 file: 入口验证首屏、无原生解压、旧版图像、退台和转向楼段。
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const current=process.env.ATLAS_FILE||path.join(root,'00-北京四十八盘日照地图.html');
const before=process.env.BASELINE_FILE;
const settings={offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'};
const rate=4;
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
async function measure(br,file){
 const p=await br.newPage(settings);
 try{
   const session=await p.context().newCDPSession(p);
   await session.send('Emulation.setCPUThrottlingRate',{rate});
   await p.addInitScript(()=>{
     const observer=new MutationObserver(()=>{
       if(document.getElementById('wait')?.hidden){
         window.mapReadyAt=performance.now();
         observer.disconnect();
       }
     });
     observer.observe(document,{attributes:true,attributeFilter:['hidden'],subtree:true});
   });
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>!!window.mapReadyAt);
   assert.equal(await p.locator('.pin:visible').count(),48);
   return await p.evaluate(()=>Math.round(window.mapReadyAt));
 }finally{await p.close()}
}
async function compatibility(br){
 const url=pathToFileURL(current).href,errors=[];
 const off=await br.newPage({...settings,javaScriptEnabled:false});
 await off.goto(url);
 assert.ok(await off.locator('.scriptMessage').isVisible());
 assert.ok(await off.locator('#wait').isHidden());
 await off.close();
 const p=await br.newPage(settings);
 try{
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('联网 '+r.url())});
   await p.addInitScript(()=>{
     delete window.DecompressionStream;
     delete Uint8Array.fromBase64;
     window.loaded=[];
     const lookup=document.getElementById.bind(document);
     document.getElementById=id=>{
       if(id.startsWith('payload-'))window.loaded.push(id);
       return lookup(id);
     };
   });
   await p.goto(url);
   const frame=p.frameLocator('#viewer'),q=s=>frame.locator(s);
   async function go(hash){
     await p.evaluate(h=>{document.getElementById('wait').hidden=false;location.hash=h},hash);
     await p.locator('#wait').waitFor({state:'hidden'});
   }
   await p.locator('#wait').waitFor({state:'hidden'});
   assert.equal(await p.locator('.pin:visible').count(),48);
   assert.deepEqual(await p.evaluate(()=>window.loaded),['payload-map']);
   for(let i=0;i<4;i++)await p.locator('#plus').tap();
   await p.waitForFunction(()=>tiles.residential);
   const visiblePins=()=>p.locator('.pin:visible').evaluateAll(nodes=>nodes.map(n=>n.id).sort());
   await p.waitForFunction(()=>!paintId&&Math.abs(z/base-1.5**4)<1e-6);
   const zoomed=await visiblePins();
   assert.ok(zoomed.length>0&&zoomed.length<48);
   await go('#amount/runyuan');
   await q('#photo').evaluate(im=>im.decode());
   await q('#winter').click();await q('#photo').evaluate(im=>im.decode());
   await go('#audit/guanchen');
   await q('.pics img').first().evaluate(im=>im.decode());
   await q('[data-pic]').first().click();
   await q('#big').evaluate(im=>im.decode());
   await go('#site/yuanqi?building=18&floor=5&unit=3');
   assert.equal(await q('#unitOrder').textContent(),'户位 · 西至东');
   assert.equal(await q('#units button:enabled').count(),6);
   assert.deepEqual(await q('#units button:enabled span').allTextContents(),[3,4,5,6,7,8].map(x=>'户位 '+x));
   assert.match(await q('#openwarn').textContent(),/西侧退台.*6 个代表窗点/);
   await go('#site/jiuyue?building=1东&floor=4&unit=1');
   assert.deepEqual(await q('#units button span').allTextContents(),['南边户','南中户','北中户','北边户']);
   assert.equal(await q('#unitOrder').textContent(),'户位 · 南至北');
   assert.match(await q('#sampleV9').getAttribute('title'),/从南到北/);
   await go('#site/guanchen?view=garden&term=summer&stop=xing');
   await q('#clubNote').waitFor();
   await go('#map');
   assert.deepEqual(await visiblePins(),zoomed,'返回地图应保留缩放范围');
   await p.locator('#fit').tap();
   await p.waitForFunction(()=>document.querySelectorAll('.pin:not([hidden])').length===48);
   assert.equal((await visiblePins()).length,48);
   assert.deepEqual(errors,[]);
   console.log('PASS 禁用脚本提示、解压回退、仅取主路网、按需读图、户序、退台、观宸园林、返回地图');
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe',
   args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
   if(before){
     const samples={before:[],after:[]},files={before,after:current};
     for(let i=0;i<5;i++)for(const key of (i%2?['after','before']:['before','after'])){
       samples[key].push(await measure(browser,files[key]));
     }
     const info={viewport:settings.viewport,dpr:2,cpuSlowdown:rate,metric:'local file to hidden loading panel, ms',
       samples,medianMs:{before:median(samples.before),after:median(samples.after)},
       bytes:{before:fs.statSync(before).size,after:fs.statSync(current).size}};
     console.log(info);
     if(process.env.PERF_FILE)fs.writeFileSync(process.env.PERF_FILE,JSON.stringify(info,null,2)+'\n');
   }
   await compatibility(browser);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
