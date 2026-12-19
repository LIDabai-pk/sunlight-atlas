'use strict';
// Instantiate the shipped paths, planting, staircases and colliders without a WebGL pass.
const fs=require('fs'),path=require('path'),z=require('zlib'),assert=require('assert/strict'),{chromium}=require('playwright');
const {engine,items:original,prev}=require('../src/expansion.cjs');
const hot=process.argv.includes('--hot'),items=hot?require('../src/hot.cjs').hotItems:original;
const html=fs.readFileSync(process.env.ATLAS_FILE||'00-北京十八盘日照地图.html','utf8');
const pack=JSON.parse(html.match(/id="packed"[^>]*>([\s\S]*?)<\/script>/)[1]);
const exe=[process.env.BROWSER_EXE,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
(async()=>{
 const browser=await chromium.launch({executablePath:exe,headless:true});
 try{
   const page=await browser.newPage();
   await page.addScriptTag({path:path.join(prev,'src/three.r160.min.js')});
   const results={};
   for(const it of items.filter(s=>s.id!=='haiyan')){
     const input=z.gunzipSync(Buffer.from(pack['site-'+it.id],'base64')).toString('utf8');
     const code=input.slice(input.indexOf('const GARDEN='),input.indexOf('return {L,canvas,trees,walls,cars,beds'))+'return {L,canvas,trees,walls,cars,beds,pits,platforms,waterBodies,lamps,walkBlocks,levelAt,raised,gradeAt};}';
     const scene=fs.readFileSync('gardens/scene.js','utf8');
     const walk=fs.readFileSync('walk/navigation.js','utf8');
     const d=require('../gardens/integrate.cjs').data(it.id);
     const r=await page.evaluate(({body,scene,stops})=>new Function('stops',body+
       '\nreturn ('+function run(stops){
          let seed=437; const land=makeLandscape(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
          const T=THREE,plane={geometry:new T.PlaneGeometry()},infPlane={geometry:new T.PlaneGeometry()},boxGeom=new T.BoxGeometry(),landDetails=new T.Group(),c=new T.Color();
          const mesh=(list,geo,mat)=>new T.InstancedMesh(geo,mat,list.length),box=(list,...args)=>list.push(args),gardenMirror=()=>()=>{};
          installGarden();
          const walk=makeGroundWalk(Site,land,stops);
          const warnings=[],problems=[];
          if(PROJECT.deck){
            if(!Site.blocks.some(b=>b.deck))problems.push('上盖侧壁缺失');
            for(const b of Site.sections)if(Math.abs(land.gradeAt(b.x,b.y)-b.base)>.1)problems.push(b.id+' 上盖楼底');
            if(!Object.values(walk.poses).some(p=>p?.[0][2]>PROJECT.deck.height))problems.push('缺上盖定点');
            if(PROJECT.deck.plots.length<Site.plots.length&&!Object.values(walk.poses).some(p=>p?.[0][2]<PROJECT.deck.height))problems.push('缺落地区定点');
          }
          for(const [key,pose] of Object.entries(walk.poses)){
            if(!pose){problems.push(key+' 视点不存在');continue}
            const [x,y,h]=pose[0];
            if(Math.abs(walk.surface(x,y)+1.64-h)>.001)problems.push(key+' 视点高度');
          }
          const stairs=land.pits.map(f=>{
            const height=[];
            for(let i=0;i<=f.n;i++){
              const v=f.d/2-(i===0?-.05:(i-.5)*f.run/f.n);
              const h=walk.surface(...f.pt(-f.w/2+f.stair/2,v));
              if(h==null||Math.abs(h-(height.at(-1)||0))>.58)warnings.push([f.name,i,h]);
              height.push(h)
            }
            if(Math.abs(height.at(-1)-f.z)>.001)problems.push(f.name+' 高程');
            return [f.name,f.z,height.length-1]
          });
          return {stairs,trees:land.trees.length,warnings,problems}
       }.toString().replace('installGarden();',scene+'\ninstallGarden();')+')(stops)')(stops),{body:[engine.core(it),code,walk].join('\n'),scene,stops:d.stops});
     results[it.id]=r;console.log(it.id,r.stairs.length,r.trees,r.problems,r.warnings.slice(0,5))
   }
   fs.writeFileSync(hot?'work/hot48/surfaces.json':'work/garden/surfaces.json',JSON.stringify(results,null,2));
   assert.equal(Object.keys(results).length,items.filter(it=>it.id!=='haiyan').length);assert.deepEqual(Object.values(results).flatMap(r=>r.problems.concat(r.warnings)),[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
