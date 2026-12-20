'use strict';
// 在本机运行 ZIP 里的网页及两个函数。数据仅写入临时内存，禁止访问站外。
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const {chromium} = require('playwright');
const JSZip = require('jszip');
const {build,target} = require('./package.cjs');
const random = () => randomBytes(16).toString('hex');
const secret = random()+random();
const routes = new Map();
const root = 'https://atlas.example';
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png',
  '.webp':'image/webp','.svg':'image/svg+xml'};

class MemoryKV extends Map {
  async get(k){return super.get(k)??null;}
  async put(k,v){
    assert.match(k,/^[a-z0-9_]{1,512}$/);
    assert.equal(v,'1');
    super.set(k,v);
  }
  async list({prefix='',cursor='',limit=256}){
    assert.ok(limit>0 && limit<=256);
    const a=[...this.keys()].filter(k=>k.startsWith(prefix)&&k>=cursor).sort();
    return {keys:a.slice(0,limit).map(key=>({key})),complete:a.length<=limit,cursor:a[limit]||null};
  }
}

async function invoke(request,env){
  const pending=[];
  const res=await routes.get(new URL(request.url).pathname)({request,env,waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  assert.match(res.headers.get('cache-control'),/no-store/);
  return res;
}

async function testApi(){
  const db=new MemoryKV(), env={ATLAS_KV:db,ATLAS_ADMIN_TOKEN:secret};
  function call(name,body,headers={},config=env){
    return invoke(new Request(root+'/api/atlas-'+name,{method:'POST',
      headers:{'content-type':'application/json',origin:root,...headers},body:JSON.stringify(body)}),config);
  }
  const item=(type,visitor,site='')=>({type,visitor,v:1,site,page:random(),event:random()});
  const record=async body=>assert.equal((await call('event',body)).status,204);
  const auth={authorization:'Bearer '+secret};
  const report=async days=>{
    const response=await call('stats',{days},auth);
    assert.equal(response.status,200);
    return response.json();
  };
  const a=random(),b=random(),open=item('open',a),query=item('query',a,'guanchen');
  assert.equal((await invoke(new Request(root+'/api/atlas-stats'),env)).status,405);
  assert.equal((await call('stats',{days:7},{})).status,401);
  assert.equal((await call('stats',{days:7},{authorization:'Bearer '+random()})).status,401);
  assert.equal((await call('stats',{days:365},auth)).status,400);
  for(const config of [{},{ATLAS_KV:db},{ATLAS_ADMIN_TOKEN:secret},{ATLAS_KV:db,ATLAS_ADMIN_TOKEN:'short'}])
    assert.equal((await call('event',open,{},config)).status,503);
  assert.equal((await call('event',open,{origin:'https://other.example'})).status,403);
  assert.equal((await call('event',open,{'content-type':'text/plain'})).status,415);
  assert.equal((await call('event',{...open,room:'302'})).status,400);
  assert.equal((await call('event',{...query,site:'missing'})).status,400);
  assert.equal((await call('event',{...query,site:'toString'})).status,400);
  assert.equal((await call('event',{...query,event:'e'.repeat(700)})).status,413);
  assert.equal(db.size,0);
  const clock=Date.now;
  let now=Date.parse('2026-10-01T15:59:59Z');
  try{
    Date.now=()=>now;
    const blank=await report(90);
    assert.equal(blank.totals.uv,0);
    assert.equal(blank.daily.length,90);
    assert.deepEqual(blank.sites,[]);
    await Promise.all([open,open,{...open,event:random()},query,query,
      item('site',a,'guanchen'),item('site',a,'guanchen')].map(record));
    assert.equal(db.size,3);
    now+=2000;
    await record(item('open',a));
    await record(item('open',b));
    await record(item('query',b,'quick'));
    const today=await report(1),week=await report(7);
    assert.equal(today.to,'2026-10-02');
    assert.deepEqual(today.totals,{uv:2,pv:2,siteUv:0,queryUv:1,queries:1});
    assert.deepEqual(week.totals,{uv:2,pv:3,siteUv:1,queryUv:2,queries:2});
    assert.equal(week.daily.at(-2).uv,1);
    assert.equal(week.sites.length,2);
    assert.equal(week.sites.find(s=>s.id==='quick').name,'选点测日照');
    for(const raw of [secret,a,b,query.event,open.page]){
      assert.ok(!JSON.stringify(week).includes(raw));
      assert.ok(![...db.keys()].some(k=>k.includes(raw)));
    }
    now+=89*86400000;
    db.set('unrelated_key','test');
    db.set('atlas1_99999999_foreign','test');
    assert.equal((await report(90)).totals.pv,2);
    assert.equal(db.size,5);
    assert.equal(await db.get('unrelated_key'),'test');
    assert.equal(await db.get('atlas1_99999999_foreign'),'test');
    db.clear();
    // 验证官方示例中的全局 KV 绑定和单页 256 条上限。
    globalThis.ATLAS_KV=db;
    delete env.ATLAS_KV;
    await Promise.all(Array.from({length:270},()=>record(item('open',a))));
    const paged=await report(30);
    assert.equal(paged.truncated,false);
    assert.equal(paged.totals.pv,270);
    assert.equal(paged.totals.uv,1);
    const sample=db.keys().next().value;
    for(let i=0;i<12300;i++)db.set(sample.slice(0,-24)+i.toString(16).padStart(24,'0'),'1');
    const partial=await report(1);
    assert.equal(partial.truncated,true);
    assert.equal(partial.totals.pv,12288);
  }finally{Date.now=clock;delete globalThis.ATLAS_KV;}
  console.log('PASS 接口权限、白名单、重复写入、北京零点、跨日去重、过期清理、分页与上限提示');
}

async function testBrowser(files){
  const kv=new MemoryKV(),env={ATLAS_KV:kv,ATLAS_ADMIN_TOKEN:secret},errors=[],events=[];
  const config=JSON.parse(files.get('edgeone.json'));
  const headers=Object.fromEntries(config.headers.find(h=>h.source==='/stats.html').headers.map(h=>[h.key,h.value]));
  const browser=await chromium.launch({executablePath:[process.env.BROWSER_EXE,
    'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(f=>f&&fs.existsSync(f)),args:['--disable-webgl']});
  let base;
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,base),name=url.pathname.slice(1)||'index.html';
      if(routes.has(url.pathname)){
        const buf=[];
        for await(const chunk of req)buf.push(chunk);
        const body=Buffer.concat(buf);
        const reply=await invoke(new Request(url,{method:req.method,headers:req.headers,body}),env);
        if(name==='api/atlas-event'){
          assert.equal(reply.status,204);
          assert.equal(req.headers.referer,undefined);
          events.push(JSON.parse(body));
        }
        res.writeHead(reply.status,Object.fromEntries(reply.headers)).end(Buffer.from(await reply.arrayBuffer()));
      }else if(!files.has(name)||name==='edgeone.json'||name.startsWith('edge-functions/')){
        res.writeHead(404).end();
      }else{
        res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream',
          ...(name==='stats.html'?headers:{})}).end(files.get(name));
      }
    }catch(e){errors.push(e.message);res.writeHead(500).end();}
  });
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port+'/';
    const create=async width=>{
      const p=await browser.newPage({viewport:{width,height:820},serviceWorkers:'block',reducedMotion:'reduce'});
      p.setDefaultTimeout(14000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.route(/^https?:/,r=>{
        if(r.request().url().startsWith(base))return r.continue();
        errors.push('外部请求');return r.abort();
      });
      return p;
    };
    const p=await create(390),p2=await create(1200),admin=await create(360);
    const event=(page,type)=>page.waitForResponse(r=>r.url()===base+'api/atlas-event' &&
      r.request().postDataJSON()?.type===type && r.status()===204);
    await p.goto(base);
    await p.locator('#atlasDecline').click();
    await p.reload();
    await p.locator('#atlasPrivacy').click();
    assert.equal(events.length,0);
    await Promise.all([event(p,'open'),p.locator('#atlasAgree').click()]);
    await Promise.all([event(p,'site'),p.evaluate(()=>{location.hash='#site/guanchen';})]);
    await Promise.all([event(p,'query'),p.frameLocator('#viewer').locator('#units button:enabled:not(.active)').first().click()]);
    await p.evaluate(()=>{location.hash='#map';});
    await p.locator('#atlasPrivacy').waitFor();
    await Promise.all([event(p,'open'),p.reload()]);
    await p.locator('#atlasPrivacy').click();
    await p.locator('#atlasDecline').click();
    await p.reload();
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('atlas.stats.v1')).id),null);
    await p2.goto(base);
    await Promise.all([event(p2,'open'),p2.locator('#atlasAgree').click()]);
    assert.deepEqual(events.map(e=>e.type),['open','site','query','open','open']);
    assert.equal(events[0].visitor,events[3].visitor);
    assert.notEqual(events[0].visitor,events[4].visitor);
    await admin.goto(base+'stats.html');
    const login=async token=>{
      await admin.fill('#token',token);
      await admin.click('#submit');
    };
    await login(random());
    await admin.waitForFunction(()=>document.getElementById('loginError').textContent.includes('口令'));
    assert.ok(await admin.locator('#dashboard').isHidden());
    await login(secret);
    await admin.locator('#dashboard').waitFor();
    for(const [key,n] of Object.entries({uv:2,pv:3,siteUv:1,queryUv:1,queries:1})){
      assert.equal(await admin.textContent('#'+key),String(n));
    }
    assert.match(await admin.textContent('#ranking'),/观宸/);
    assert.equal(await admin.evaluate(()=>localStorage.length+sessionStorage.length),0);
    for(const days of [1,30,90,7]){
      await admin.locator('[data-days="'+days+'"]').click();
      await admin.locator('[data-days="'+days+'"][aria-pressed="true"]').waitFor();
    }
    const [download]=await Promise.all([admin.waitForEvent('download'),admin.click('#export')]);
    const csv=fs.readFileSync(await download.path(),'utf8');
    assert.match(csv,/"区间去重汇总","2","3","1","1","1"/);
    assert.ok(!csv.includes(secret)&&!csv.includes(events[0].visitor));
    await admin.click('#logout');
    assert.equal(await admin.inputValue('#token'),'');
    assert.equal(await admin.textContent('#uv'),'');
    assert.deepEqual(errors,[]);
    console.log('PASS ZIP 实际入口、拒绝与撤回、2 个模拟浏览器、3 次打开、1 位查询访客、统计口令、四个周期、CSV、退出');
  }finally{await browser.close();server.close();if(errors.length)console.error(errors);}
}

(async()=>{
  const files=build(),zip=await JSZip.loadAsync(fs.readFileSync(target),{checkCRC32:true});
  assert.equal(Object.keys(zip.files).length,files.size);
  for(const [name,expected] of files){
    const data=await zip.file(name).async('nodebuffer');
    assert.ok(data.equals(expected),'请重新生成部署包 '+name);
    if(name.startsWith('edge-functions/')){
      const mod=await import('data:text/javascript;base64,'+data.toString('base64'));
      routes.set(name.slice('edge-functions'.length,-3),mod.onRequest);
    }
  }
  assert.equal(routes.size,2);
  await testApi();
  await testBrowser(files);
})().catch(e=>{console.error(e);process.exitCode=1;});
