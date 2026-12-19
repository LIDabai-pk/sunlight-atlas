'use strict';
// 选点页与地图分包。两种发行形式共用同一份市界、建筑和太阳算法。
module.exports=({add,read,sites})=>{
  const code=name=>read('src/quick-'+name+'.js');
  const sun=code('sun').replace('/* QUICK_SOLAR_SOURCE */',()=>read('../北京新房日照沙盘/src/solar.js'));
  const local=sites.map(({id,name,short,lon,lat})=>({id,name,short,lon,lat}));
  const main=read('src/quick.html')
    .replace('/* QUICK_STYLE */',()=>read('src/quick.css'))
    .replace('/* QUICK_THREE */',()=>read('../北京新房日照沙盘/src/three.r160.min.js'))
    .replace('/* QUICK_APP */',()=>[
      'const atlasSites='+JSON.stringify(local).replaceAll('<','\\u003c')+';',
      sun,code('map'),code('view'),code('app')
    ].join('\n'));
  add('quick',main);
  for(const [key,name] of [['qcity','city'],['qblocks','buildings']]){
    const raw=read('roads/quick/'+name+'.json'), data=JSON.parse(raw);
    if(name==='city'?!data.boundary?.length||!data.communities?.length:!data.length)throw Error('缺少选点数据 '+name);
    add(key,raw);
  }
};

// 也能独立拷贝选点工具，不依赖十八盘图纸、预览或静态服务器。
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
  const root=path.resolve(__dirname,'..'),pack={};
  const read=name=>fs.readFileSync(path.resolve(root,name),'utf8').replace(/^\uFEFF/,'');
  let html;
  module.exports({read,sites:[],add(key,value){
    if(key==='quick')html=value;
    else pack[key]=z.gzipSync(value,{level:9}).toString('base64');
  }});
  const loader='<script type="application/octet-stream" id="offlineData">'+JSON.stringify(pack)+'</script><script>\n'+
    'const catalog=JSON.parse(document.getElementById("offlineData").textContent);document.getElementById("offlineData").remove();\n'+
    'window.readQuickData=key=>new Response(new Blob([Uint8Array.from(atob(catalog[key]),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text();\n'+
    'document.getElementById("atlasMap").onclick=()=>location.reload();</script>';
  html=html.replace('返回地图','重新开始').replace('<script>',()=>loader+'<script>');
  fs.writeFileSync(path.join(root,'北京选点测日照.html'),html);
  console.log('北京选点测日照.html',Buffer.byteLength(html),'bytes');
}
