'use strict';
// Run after scripts/build.cjs. Loopback only, no live statistics are written.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {start}=require('../scripts/serve.cjs');
const executablePath=[process.env.BROWSER_EXE,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>f&&fs.existsSync(f));

(async()=>{
  const browser=await chromium.launch({executablePath,args:['--disable-webgl']});
  const server=await start(0), base='http://127.0.0.1:'+server.address().port+'/';
  try{
    const events=[],errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https?:/,async route=>{
      const req=route.request();
      if(!req.url().startsWith(base)){errors.push('external request');return route.abort();}
      if(req.url()===base+'api/atlas-event'){
        if(req.method()!=='POST'||req.headers().referer)errors.push('unexpected request headers');
        events.push(req.postDataJSON());
        return route.fulfill({status:204});
      }
      if(req.url()===base+'index.html'){
        const html=fs.readFileSync(path.resolve(__dirname,'../web/index.html'),'utf8')
          .replace('</head>','<script defer src="/client.js"></script></head>')
          .replace('attachFrame(frame.contentWindow,mode,id);',
            'attachFrame(frame.contentWindow,mode,id);window.atlasStats?.attach(frame.contentWindow,mode,id);');
        return route.fulfill({contentType:'text/html',body:html});
      }
      if(req.url()===base+'client.js')return route.fulfill({contentType:'text/javascript',path:path.join(__dirname,'client.js')});
      return route.continue();
    });
    const q=s=>page.frameLocator('#viewer').locator(s);
    const tap=s=>page.locator(s).tap();
    const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('atlas.stats.v1')));
    const settle=()=>page.locator('#wait').waitFor({state:'hidden'});
    const go=async hash=>{
      await page.evaluate(h=>{document.getElementById('wait').hidden=false;location.hash=h;},hash);
      await settle();
      if(hash.startsWith('#site/')){
        await q('#loading').waitFor({state:'hidden'});
        await q('#duration b').first().waitFor();
      }
    };
    const check=async types=>{
      await page.waitForTimeout(500);
      assert.deepEqual(events.map(e=>e.type),types.split(' ').filter(Boolean));
      for(const e of events){
        assert.deepEqual(Object.keys(e).sort(),['event','page','site','type','v','visitor']);
        for(const k of ['event','page','visitor'])assert.match(e[k],/^[a-f0-9]{32}$/);
      }
      assert.deepEqual(errors,[]);
    };
    const url=base+'index.html';
    await page.goto(url);await settle();
    for(const [width,height] of [[320,640],[390,844],[860,390],[1280,800]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>Math.abs(document.querySelector('#city').getBoundingClientRect().bottom-
        document.querySelector('#atlasConsent').getBoundingClientRect().top)<=1);
      await page.waitForFunction(()=>document.querySelectorAll('.pin:not([hidden])').length===48);
    }
    assert.equal(await stored(),null);
    await tap('#atlasDecline');assert.equal((await stored()).id,null);
    await go('#site/guanchen');await q('#units button:enabled:not(.active)').first().tap();
    await check('');
    await go('#map');await tap('#atlasPrivacy');await tap('#atlasAgree');
    await check('open');
    await go('#site/guanchen?view=garden&term=summer');
    await q('#units button.active').tap();
    await check('open site');
    await q('#units button:enabled:not(.active)').first().tap();
    await check('open site query');
    await q('#floor').focus();await page.keyboard.press('ArrowDown');
    await check('open site query query');
    await q('#next').tap();await check('open site query query query');
    await go('#winter/jiuyue');await q('tbody a').first().tap();
    await q('#map').waitFor({state:'attached'});
    await check('open site query query query site query');
    assert.equal(events.at(-1).site,'jiuyue');
    await go('#site/guanchen');await check('open site query query query site query');
    assert.equal(new Set(events.map(e=>e.event)).size,events.length);
    assert.equal(new Set(events.map(e=>e.page)).size,1);
    await page.reload();await settle();await q('#duration b').first().waitFor();
    const beforeQuick='open site query query query site query open site';
    await check(beforeQuick);
    assert.equal(new Set(events.map(e=>e.page)).size,2);
    assert.equal(new Set(events.map(e=>e.visitor)).size,1);
    await go('#quick');await q('#samples button').first().waitFor();
    await q('#query').fill('龙跃苑一区');await q('#hits button').first().tap();
    await q('#building').fill('1号楼');await q('#match').tap();
    await q('#room').fill('302');await q('#unit').fill('2');await q('#unit').blur();
    assert.equal(events.length,beforeQuick.split(' ').length);
    await q('#simulate').tap();await q('#scene[data-view]').waitFor();
    assert.equal(await q('#duration').innerText(),'7 小时 10 分');
    await q('#summer').tap();
    const expected=beforeQuick+' site query';
    await check(expected);
    assert.deepEqual(events.slice(-2).map(e=>e.site),['quick','quick']);
    await go('#map');await tap('#atlasPrivacy');await tap('#atlasDecline');
    assert.equal((await stored()).id,null);
    await go('#site/runyuan');await check(expected);
    await page.evaluate(()=>localStorage.clear());
    await page.reload();await settle();await page.locator('#atlasConsent').waitFor();
    assert.equal(await stored(),null);
    await tap('#atlasAgree');await check(expected+' open site');
    assert.notEqual(events.at(-1).visitor,events[0].visitor);
    await page.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
    await page.reload();await settle();
    assert.equal(await stored(),null);
    await check(expected+' open site');
    console.log('PASS 统计同意、拒绝、撤回、GPC、直达链接、浏览器与页面标识、主动查询、选点计算、同页楼盘去重及冬至跳转');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
