'use strict';
const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const data=id=>JSON.parse(read('data/'+id+'.json'));
const original=read('../../北京新房日照沙盘/src/landscape.js').trim();
const prefix=original.slice(original.indexOf('function makeLandscape'),original.indexOf('   for(const p of [-1,1])'));
const land=read('land.js'),scene=read('scene.js'),mirror=read('water.js');
exports.data=data;
exports.apply=(html,id)=>{
 const d=data(id),{paths,features,trees,stops,palette,style}=d;
 if(!paths?.length||!features?.length||!trees||stops?.length!==3||!palette||!d.sources.length)throw Error('园林数据缺失 '+id);
 function put(a,b){
  if(!html.includes(a)||html.indexOf(a)!==html.lastIndexOf(a))throw Error('园林插入点 '+id+' '+a.slice(0,48));
  html=html.replace(a,()=>b)
 }
 const code='const GARDEN='+JSON.stringify({id,style,palette,paths,features,trees}).replaceAll('<','\\u003c')+';\n';
 put(original.slice(original.indexOf('function makeLandscape')),code+prefix+land);
 put('for(const [a,b] of land.walls){','for(const [a,b,grade] of land.walls){');
 put('a[1]+(dy*s+dx*side)/l,z,w,depth,h,colour,r);','a[1]+(dy*s+dx*side)/l,z+grade,w,depth,h,colour,r);');
 const marker='  // A smoothly shaded, uneven crown';
 put(marker,`  // Shade bank planting with the same evergreen canopy, snow and close-up foliage as the trees.
  for(const [x,y,z,w,d,h,color,a] of land.understory||[]){
    const parts=[],foot=V(x,z,-y),tint=parseInt(color.slice(1),16);
    cluster(parts,V(x,z+.49*h,-y),w*.54,h*.59,d*.52,a,tint,true,between(.92,1.16));
    records.push({foot,parts})
  }
`+marker);
 put('7400);','9600);');
 put("const amount=d<130?43:d<400?24:10;","const amount=t.parts.length===1?(d<81?16:d<300?7:2):d<130?43:d<400?24:10;");
 const cars=html.match(/ for\(const \[x,y,r\] of land.cars\)\{[\s\S]*?\n \}/)?.[0];
 if(!cars)throw Error('缺少停车模型');
 put(cars,'');
 const start='const landDetails=mesh(decor,boxGeom,mainM,false,true);';
 put(start,start+'\n'+mirror+'\n'+scene+'\n const gardenFrame=installGarden();');
 put('planting.update(env);','planting.update(env);gardenFrame(env);');
 return html;
};
