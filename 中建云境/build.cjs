'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'src',f),'utf8').replace(/\r\n/g,'\n').trimEnd();
function inject(source,mark,value){
 if(source.split(mark).length!==2)throw Error('需要唯一标记 '+mark);
 return source.replace(mark,()=>value);
}
function core(){
 const config=JSON.stringify(JSON.parse(read('site.json')),null,1);
 return ['const YUNJING='+config+';',read('solar.js'),inject(read('model.js'),'// SHARED_FACADE_GEOMETRY',read('facade.js'))].join('\n');
}
function build(){
 const body=[core(),...['landscape','plan','view-api','planting','environment','garden','scene'].map(f=>read(f+'.js')),inject(read('ui.js'),'// MODEL_DETAILS',read('details.js'))].join('\n\n');
 const bundle=[read('three.r160.min.js'),body].map((js,i)=>{
  if(/<\/script/i.test(js))throw Error('内联脚本包含未转义的结束标签');
  new vm.Script(js,{filename:i?'yunjing.js':'three.js'});
  return '<script>\n'+js+'\n</script>';
 });
 const html=[read('shell.html'),...bundle,'</body>','</html>',''].join('\n');
 const file=path.join(__dirname,'中建云境-日照模拟.html');
 const ctx={Math};
 vm.runInNewContext(core()+'\nglobalThis.config=YUNJING;',ctx,{timeout:10000});
 const {Site:S,config}=ctx;
 const {boundary,pxPerMeter,origin,axis,controls}=config;
 const homes=S.sections.map(({no,planNo,n,d,widthRef,x,y,w,front,body,spans})=>({
   no,planNo,n,d,widthRef,x,y,w,front,faces:body.pieces,samples:spans.map(a=>x+a.ofs)
 }));
 const overlay=inject(read('alignment.html'),'/* CALIBRATION_DATA */',JSON.stringify({site:{boundary,pxPerMeter,origin,axis,controls},homes,facilities:S.amenities}));
 fs.writeFileSync(path.join(__dirname,'中建云境-楼位校核.html'),inject(overlay,'@@PLAN@@',fs.readFileSync(path.join(__dirname,'src','plan-621.jpg')).toString('base64')),'utf8');
 fs.writeFileSync(file,html,'utf8');
 return file;
}
module.exports={core,build};
if(require.main===module)console.log(build());
