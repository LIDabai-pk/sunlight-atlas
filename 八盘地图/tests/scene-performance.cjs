'use strict';
// node tests/scene-performance.cjs [runyuan guanchen haiyan yunjing]
// 可选 ATLAS_BEFORE 指定优化前的离线版，以同一浏览器逐像素比较默认视角及旋转后视角。
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readPack}=require('../src/offline.cjs');
const file=process.env.ATLAS_FILE||path.join(__dirname,'../00-北京四十八盘日照地图.html');
function source(file){
  const pack=readPack(fs.readFileSync(file,'utf8'));
  const read=k=>zlib.gunzipSync(Buffer.from(pack[k],'base64')).toString('utf8');
  const three=read('three');
  return id=>read('site-'+id).replace('/* THREE_RUNTIME */',()=>three).replaceAll('__ATLAS_QUERY__','')
    .replace('renderer.render(scene,camera);','window.drawWidths.push(canvas.width);renderer.render(scene,camera);');
}
async function test(browser,html,optimized,touch=true){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  try{
    await page.addInitScript(()=>window.drawWidths=[]);
    await page.route('https://atlas.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
    await page.goto('https://atlas.test/');
    await page.locator('#loading').waitFor({state:'hidden',timeout:50000});
    const result=await page.evaluate(async ({touch,optimized})=>{
      const canvas=document.querySelector('#map'),next=()=>new Promise(requestAnimationFrame);
      async function capture(){
        await next();await next();
        const pixels=document.createElement('canvas');
        pixels.width=canvas.width;pixels.height=canvas.height;
        const ctx=pixels.getContext('2d');ctx.drawImage(canvas,0,0);
        const rgba=ctx.getImageData(0,0,pixels.width,pixels.height);
        const hash=await crypto.subtle.digest('SHA-256',rgba.data);
        return {width:canvas.width,height:canvas.height,hash:[...new Uint8Array(hash)].join('-'),sun:document.querySelector('#duration').textContent};
      }
      const start=await capture(),count=drawWidths.length;
      const labels=document.getElementById('showLabels');
      labels.click();await next();labels.click();await next();
      const labelDraws=drawWidths.length-count;
      // 合成事件没有操作系统分配的指针号。覆盖捕获函数，保留页面原有的选择、转动和结束逻辑。
      canvas.setPointerCapture=()=>{};
      const emit=(type,x)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:9,pointerType:touch?'touch':'mouse',clientX:x,clientY:180,button:0,bubbles:true}));
      const before=drawWidths.length;
      emit('pointerdown',150);emit('pointermove',171);await next();
      emit('pointermove',183);await next();emit('pointerup',183);
      const end=await capture(),widths=drawWidths.slice(before);
      let released=false;
      if(optimized){
        window.releaseAtlasScene();
        window.releaseAtlasView();
        released=canvas.width===1&&canvas.height===1;
      }
      return {start,end,widths,labelDraws,released};
    },{touch,optimized});
    assert.deepEqual(errors,[]);
    assert.ok(result.start.width>=600&&result.start.height>100,'三维画布尺寸异常');
    assert.notEqual(result.start.hash,result.end.hash,'旋转未生效');
    assert.equal(result.start.width,result.end.width,'停止后分辨率未恢复');
    assert.equal(result.start.sun,result.end.sun,'交互影响了日照');
    if(optimized){
      assert.equal(result.labelDraws,0,'显隐楼号不需要重绘三维');
      assert.equal(result.widths.some(v=>v<result.start.width),touch,'仅触控可暂降分辨率');
      assert.ok(result.released,'离场未释放画布');
    }
    return result;
  }finally{await page.close()}
}
(async()=>{
  const ids=process.argv.length>2?process.argv.slice(2):['runyuan','guanchen','haiyan','yunjing'];
  const current=source(file),before=process.env.ATLAS_BEFORE&&source(process.env.ATLAS_BEFORE);
  const browser=await chromium.launch({executablePath:process.env.BROWSER_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    for(const id of ids){
      const result=await test(browser,current(id),true);
      if(before){
        const original=await test(browser,before(id),false);
        assert.deepEqual(result.start,original.start,id+' 默认画面或日照发生变化');
        assert.deepEqual(result.end,original.end,id+' 结束手势后画面发生变化');
      }
      console.log(id,{native:result.start.width,dragAndRelease:result.widths,labelDraws:result.labelDraws,released:result.released,pixelMatch:before?true:'未对比'});
    }
    await test(browser,current(ids[0]),true,false);
    console.log('鼠标拖动保持原分辨率');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
