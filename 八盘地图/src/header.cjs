const notice=require('./notice.cjs');
const css='<style>'+require('fs').readFileSync(__dirname+'/header.css','utf8')+'</style>';
const back='<button id="atlasMap" aria-label="返回北京地图" title="返回北京地图"><svg viewBox="0 0 24 24"><path d="M10 5 3 12l7 7M3 12h18"/></svg><span class="backLabel"><span class="backExtra">返回</span>地图</span></button>';
const dropdown='<button id="switchSite" aria-expanded="false" aria-controls="siteMenu" aria-label="切换楼盘"><span class="full-switch">切换楼盘</span><span class="short-switch">切换</span></button>';
const menu='<div id="siteMenu" hidden><div class="lookup"><input id="siteLookup" type="search" aria-label="搜索楼盘或板块" placeholder="搜索楼盘或板块" autocomplete="off"></div><div id="atlasLinks"><button id="atlasHot">热门楼盘</button><button id="atlasRank">套数前十&nbsp; ↗</button><button id="atlasAmount">金额前十&nbsp; ↗</button><button id="atlasRefs">园林与立面&nbsp; ↗</button></div></div>';
module.exports=function adapt(html,mode){
 if(mode==='site'){
   // 「模型说明」和逐层对比复用同一弹窗，提示只放在说明末尾。
   const modal="$('modalbody').innerHTML=html;";
   if(!html.includes(modal))throw Error('缺少模型说明弹窗');
   return html.replace('</head>',notice.meta+css+'</head>')
     .replace(modal,()=>`$('modalbody').innerHTML=html+(title.includes('模型说明')?${JSON.stringify(notice.footer)}:'');`)
     .replace('<div class="brand">',()=>'<div class="brand">'+back).replace('</h1>','</h1>'+dropdown).replace('</header>',menu+'</header>').replace("['','#garden'].includes(location.hash)","location.hash==='#garden'").replace('const focusParams=new URLSearchParams(location.hash.slice(1))',"const focusParams=new URLSearchParams('__ATLAS_QUERY__')");
 }
 if(mode==='ranking'||mode==='amount')return html.replace('</head>',css+'</head>').replace('<div class="tools">','<div class="tools">'+back).replace('location.hash.slice(1)',"'__ATLAS_ID__'").replace("if(location.hash!=='#'+d.id)location.replace('#'+d.id)","parent.choose('"+mode+"',d.id)");
 if(mode==='winter')return html.replace('</script></body>',()=>require('fs').readFileSync(__dirname+'/winter-memory.js','utf8')+'\n</script></body>').replaceAll("location.hash.slice(1)","'__ATLAS_ID__'").replace("location.replace('#'+q('site').value)","parent.choose('winter',q('site').value)");
 if(mode==='plan')return html.replace('<header>','<header><button id="atlasBoard" style="background:transparent;color:inherit;border:none;cursor:pointer;white-space:nowrap">← 返回榜单</button>').replace('</head>','<style>header h1{flex:1}header{gap:12px}@media(max-width:620px){header{flex-wrap:wrap;height:auto!important;padding:9px!important;gap:6px!important}header h1{font-size:13px!important}header a,#atlasBoard{font-size:12px!important}}</style></head>');
 return html
}
