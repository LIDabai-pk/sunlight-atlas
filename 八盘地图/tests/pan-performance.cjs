'use strict';
// 在地图目录运行 node tests/pan-performance.cjs。ATLAS_FILE、BASELINE_FILE 和 BROWSER_EXE 可选。
// 测量一次绘制调用消耗的主线程时间，不等同于真机帧率。
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const pageURL=file=>pathToFileURL(file).href;
const url=pageURL(process.env.ATLAS_FILE||path.resolve(__dirname,'../00-北京四十八盘日照地图.html'));
const baseline=process.env.BASELINE_FILE? pageURL(process.env.BASELINE_FILE):null;
const rate=Number(process.env.CPU_RATE||4);
const median=xs=>Number(xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)].toFixed(1));
function layout(view){
  if(view){[cx,cy,z]=view;draw()}
  return pins.filter(p=>p.visible).map(({btn,x,y,tx,ty})=>[
    btn.id,x,y,tx,ty,btn.className,btn.lastElementChild.style.translate,btn.lastElementChild.style.visibility
  ]);
}
// 测量一段连续小幅平移。各次绘制沿同一路径走，手势过程不插入完整排版。
async function sample(page,moving){
  return page.evaluate(async fast=>{
    const [x,y]=[cx,cy],samples=[];
    draw();
    for(let i=0;i<24;i++){
      const d=3*((i%12)<6?1:-1);
      cx-=d/z;cy-=d/z;
      const t=performance.now();
      draw(fast);
      if(i>=4)samples.push(performance.now()-t);
      await new Promise(ok=>requestAnimationFrame(ok));
    }
    cx=x;cy=y;draw();
    return samples;
  },moving);
}
async function exercise(br,width,height){
  const mobile=width<=765,errors=[];
  const settings={offline:true,viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,reducedMotion:'reduce'};
  const open=async src=>{
    const page=await br.newPage(settings);
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(src);await page.locator('#wait').waitFor({state:'hidden'});
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>!minorLoading||!!tiles.residential);
    return page;
  };
  const ref=baseline?await open(baseline):null,p=await open(url);
  const session=await p.context().newCDPSession(p);
  const settle=async label=>{
    await p.waitForFunction(()=>!touches.size&&!dragging&&!paintId);
    const view=await p.evaluate(()=>[cx,cy,z]),actual=await p.evaluate(layout);
    const expected=await (ref||p).evaluate(layout,view);
    assert.deepEqual(actual,expected,label+' 静止位置与完整排版不同');
    assert.equal(await p.locator('.pin:visible').count(),actual.length);
    assert.equal(await p.evaluate(()=>!!flight||!!location.hash),false);
    return actual.length;
  };
  if(ref){
    // 两端都在字体、支路数据完成后按相同顺序清空画布，消除首帧边界抗锯齿差异。
    await Promise.all([ref,p].map(page=>page.evaluate(()=>{sizeMap();return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))})));
    const shots=await Promise.all([ref,p].map(page=>page.locator('#city').screenshot({animations:'disabled'})));
    assert(shots[0].equals(shots[1]),'初始静态地图截图发生变化');
  }
  assert.equal(await settle('初始'),48);
  const ledge=await p.evaluate(()=>city.offsetTop);
  const step=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>ok())));
  const touch=(type,points=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))});
  await p.evaluate(()=>{
    window.costs=[];
    const run=draw;
    draw=function(moving){
      const t=performance.now();run(moving);window.costs.push([!!moving,performance.now()-t]);
    };
  });
  if(mobile){
    const start=await p.locator('#pin-runyuan .dot').boundingBox();
    const x=Math.round(start.x+start.width/2),y=Math.round(start.y+start.height/2);
    await touch('touchStart',[[x,y]]);
    await touch('touchMove',[[x+7,y+7]]);await step();
    await touch('touchMove',[[x+15,y+15]]);await step();
    assert.equal(await p.evaluate(()=>touches.size),1,'从标记起拖时丢失指针');
    await touch('touchEnd');await settle('标记起拖');
    await p.locator('#fit').tap();await settle('复位');
    let before;
    if(ref){
      const oldSession=await ref.context().newCDPSession(ref);
      await oldSession.send('Emulation.setCPUThrottlingRate',{rate});
      before=median(await sample(ref,false));
      await oldSession.send('Emulation.setCPUThrottlingRate',{rate:1});
    }
    await session.send('Emulation.setCPUThrottlingRate',{rate});
    const full=median(await sample(p,false)),fast=median(await sample(p,true));
    console.log(width+'×'+height,{cpuSlowdown:rate,baselineMedianMs:before,fullMedianMs:full,movingMedianMs:fast});
    assert(fast<full,'移动绘制耗时未下降');
    await session.send('Emulation.setCPUThrottlingRate',{rate:1});
    await p.evaluate(()=>window.costs=[]);
    const y0=Math.round((height+ledge)/2);
    await touch('touchStart',[[40,y0]]);
    for(let i=1;i<=12;i++){await touch('touchMove',[[40+i*15,y0+i*3]]);await step()}
    assert(await p.locator('.pin:visible').count()<48,'拖动时应有标记离开视口');
    await touch('touchEnd');await settle('越过边界');
    await p.locator('#fit').tap();await settle('复位');
    const z0=await p.evaluate(()=>z),x0=Math.round(width/2);
    const pair=d=>[[x0-d,y0-20],[x0+d,y0+20]];
    await touch('touchStart',pair(40));
    for(let d=50;d<=130;d+=10){await touch('touchMove',pair(d));await step()}
    assert((await p.evaluate(()=>z))>z0*2);
    assert(await p.evaluate(()=>pins.every(p=>{
      const [x,y]=fitPoint(p.pos);
      return x===p.tx&&y===p.ty&&p.btn.hidden===!(x>=0&&x<=W&&y>=0&&y<=H);
    })),'双指缩放中的地理坐标与可见性异常');
    await touch('touchCancel');await settle('取消双指缩放');
    assert(await p.evaluate(()=>window.costs.filter(([moving])=>moving).length>=10));
  }else{
    await p.mouse.move(144,ledge+60);await p.mouse.down();await p.mouse.move(310,ledge+180,{steps:6});await p.mouse.up();
    await settle('鼠标平移');
    await p.mouse.wheel(0,-80);await p.waitForFunction(()=>z>base);await settle('滚轮缩放');
  }
  await p.locator('#fit').click();assert.equal(await settle('复位'),48);
  await p.locator('#plus').click();await settle('放大');
  await p.locator('#minus').click();await settle('缩小');
  const pin=p.locator('#pin-runyuan .dot');
  if(mobile)await pin.tap();else await pin.click();
  await p.waitForFunction(()=>location.hash==='#site/runyuan');
  await p.frameLocator('#viewer').locator('#atlasMap').click();
  await p.waitForFunction(()=>location.hash==='#map'&&!paintId&&!q('home').hidden&&q('wait').hidden);
  assert.equal(await p.locator('.pin:visible').count(),48);
  assert.deepEqual(errors,[]);console.log('PASS',width,height,baseline?'已与旧版对照':'已与静止绘制对照');
  await p.close();await ref?.close();
}
(async()=>{
  const br=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-webgl']});
  try{await exercise(br,390,844);await exercise(br,1440,900)}finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
