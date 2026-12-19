'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname, get=(...a)=>fs.readFileSync(path.join(root,...a),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd(),src=f=>get('src',f);
const list=[
 ['haixu','北京城建·龙樾海序',881,'昌平 · 东小口','5西',['#b7aea1','#cab899','#332f2a','#efdfc2','#e4dbcd']],
 ['guanxi','建发越秀·观玺',790,'昌平 · 东小口','7',['#a59e93','#ae957e','#352f2c','#e1c6a0','#c9c3b9']],
 ['park','国贤府 PARK',741,'昌平 · 北七家','38-4',['#a4aaa8','#b8bdbc','#273342','#e9ddc9','#d0d4ce']],
 ['jingxu','北京城建·龙樾璟序',736,'石景山 · 黄庄村','12',['#c1b7a8','#b6aa9e','#372f29','#d5bd96','#e3d6c3']],
 ['jiushu','中海·九树满和',577,'通州 · 九棵树','3',['#969899','#9b9da0','#202e3b','#d9cbb5','#bababa']]
].map(([id,name,sales,area,preferred,paint],i)=>({id,name,sales,area,preferred,paint,rank:i+1,stem:name.replace(/[ ·]/g,'')}));
function json(o){return JSON.stringify(o).replaceAll('<','\\u003c')}
function config(item){
 const p=JSON.parse(get('data',item.id,'site.json'));
 p.project=item.name;p.utc=8;p.paint=item.paint;
 p.near??=[];p.facilities??=[];p.axis??=0;
 const start=p.homes.find(b=>String(b[0])===item.preferred)??p.homes[0];
 p.default={date:'2026-12-22',minutes:630,selected:String(start[0]),floor:Math.min(9,Math.ceil(start[5]*.5)),unit:Math.floor((start[7]-1)/2),eaves:.6,...p.default};
 if(item.id==='guanxi')p.default.floor=8;
 return p;
}
function core(item){
 const p=config(item);
 const geometry=src('model.js').replace('// SHARED_FACADE_GEOMETRY',()=>src('facade.js'));
 const model=p.deck?geometry.replace('blocks.push(...amenities);',m=>m+'\n'+src('deck.js')):geometry;
 return ['const PROJECT='+json(p)+';',src('solar.js'),src('view-api.js'),model].join('\n');
}
function load(item){
 const box={Math};vm.runInNewContext(core(item)+'\nglobalThis.C=PROJECT',box,{timeout:12000});return box;
}
function build(item){
 const o=config(item),body=[core(item),...['landscape','plan','planting','environment','scene'].map(n=>src(n+'.js')),src('ui.js').replace('// MODEL_DETAILS',()=>src('details.js'))].join('\n\n');
 new vm.Script(body,{filename:'app.js'});
 const html=src('shell.html').replaceAll('@@PROJECT@@',o.project).replaceAll('@@PLOT@@',item.area)+'\n<script>\n'+src('three.r160.min.js')+'\n</script>\n<script>\n'+body+'\n</script>\n</body></html>\n';
 const save=(name,s)=>fs.writeFileSync(path.join(root,'成品',item.stem+'-'+name+'.html'),s,'utf8');
 save('日照模拟',html);
 const a=o.overlay;if(a&&fs.existsSync(path.join(root,'src','alignment.html'))){
   const img=fs.readFileSync(path.join(root,'data',item.id,a.file));
   const url='data:image/'+(a.file.endsWith('.png')?'png':'jpeg')+';base64,'+img.toString('base64');
   save('楼位校核',src('alignment.html').replace('/* SITE */',()=>json(o)).replace('@@IMG@@',()=>url).replaceAll('@@PROJECT@@',item.name).replaceAll('@@STEM@@',item.stem));
 }
 return item.stem;
}
function main(){
 fs.mkdirSync(path.join(root,'成品'),{recursive:true});
 const ids=process.argv.slice(2);
 for(const item of list.filter(i=>!ids.length||ids.includes(i.id)))console.log(build(item));
 if(!ids.length){
   require('./src/index.cjs')(list,load);
   require('./src/winter.cjs')(list,load);
 }
}
module.exports={core,load,list,config,build};
if(require.main===module)main();

