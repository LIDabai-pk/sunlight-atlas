'use strict';
// 从 48 盘网站当前的发布清单构建。绝不复制旧版本遗留文件。
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const source = path.resolve(root,'../八盘地图/网站版');
const target = path.join(root,'web');
const manifest = JSON.parse(fs.readFileSync(path.resolve(source,'../work/runtime/size.json'),'utf8'));
const files = Object.keys(manifest.files);
const index = fs.readFileSync(path.join(source,'index.html'),'utf8');
const table = index.match(/id="packed"[^>]*>([^<]+)/)[1];
const links = JSON.parse(table);
const sites = JSON.parse(index.match(/const sites=(.+?), q=id=>/)[1]);
const output = {};
const urls = {};
const engines = new Set();
const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0,16);
function write(name,data) {
  if (!Object.hasOwn(output,name)) fs.writeFileSync(path.join(target,name),data);
  output[name] = Buffer.byteLength(data);
  return name;
}
function asset(name,ext,data) {
  return write('assets/'+name+'-'+hash(data)+'.'+ext,data);
}
function read(key) {
  const rel = links[key];
  assert.ok(files.includes(rel), '发布清单无此文件 '+key);
  return zlib.gunzipSync(fs.readFileSync(path.join(source,rel)));
}
function patch(html, matcher, value) {
  const result = html.replace(matcher,()=>value);
  assert.ok(result!==html,'未找到待适配代码 '+String(matcher).slice(0,110));
  return result;
}
function externalScript(url) {
  return '<script src="'+url+'" onerror="window.atlasAssetFailed=true"></script>';
}

// 45 个通用楼盘只有项目、庭院、材质和路线参数不同。同内容的引擎和样式共用浏览器缓存。
// 对每一项都验证反向代入后和原脚本逐字相同，避免合并时漏掉特例。
function shareEngine(html) {
  return html.replace(/<script>\s*(const PROJECT=[^\n]+\n)([\s\S]+?)<\/script>/,(_,project,original)=>{
    const literals = [];
    let engine = original;
    for (const [name,pattern] of [
      ['garden',/const GARDEN=(\{[^\n]+\});\r?\n/],
      ['skin',/const skin=(\{[^\n]+?\});const \[stone/],
      ['flags',/isZhen\]=(\[(?:true|false|,)+\]);/],
      ['route',/makeGroundWalk\(Site,land,(\[\[.+?\]\])\)/]
    ]) {
      const match = engine.match(pattern);
      assert.ok(match,'未识别的模型参数 '+name);
      const literal = match[1];
      JSON.parse(literal);
      const token = 'atlasParams.'+name;
      engine = patch(engine,match[0],match[0].replace(literal,()=>token));
      literals.push({name,literal,token});
    }
    let rebuilt = engine;
    for (const v of literals) rebuilt = rebuilt.replace(v.token,()=>v.literal);
    assert.equal(rebuilt===original,true,'引擎参数未能无损还原');
    const url = asset('scene','js',engine);
    engines.add(url);
    return '<script>\n'+project+'const atlasParams={'+literals.map(v=>v.name+':'+v.literal).join(',')+'};\n</script>\n'+externalScript(url);
  });
}

function buildView(key) {
  let html = read(key).toString('utf8');
  html = patch(html,'<meta charset=', '<meta name="atlas-view" content="'+key+'"><meta name="robots" content="noindex"><meta charset=');
  html = html.replaceAll("'__ATLAS_ID__'","(new URLSearchParams(location.search).get('id')||'')")
    .replaceAll("'__ATLAS_QUERY__'",'location.search');
  if (key.startsWith('site-') || key==='quick') {
    html = patch(html,'<script>/* THREE_RUNTIME */</script>',externalScript(urls.three));
  }
  if (key==='site-guanchen') {
    const hit = html.match(/await loadCourtV10\('([^']+)'\)/);
    const glb = zlib.gunzipSync(Buffer.from(hit[1],'base64'));
    assert.equal(glb.readUInt32LE(8),glb.length);
    assert.equal(glb.toString('ascii',0,4),'glTF');
    const court = asset('court','glb',glb);
    html = patch(html,hit[0],"await loadCourtV10('"+court+"')");
    html = patch(html,/async function loadCourtV10\(payload\)[\s\S]*?(?=  \} catch\(error\))/,[
      'async function loadCourtV10(url){',
      '  try {',
      '    const result=await fetch(url);',
      "    if(!result.ok)throw Error('GLB '+result.status);",
      '    return readCourtGLB(await result.arrayBuffer());',''
    ].join('\n'));
  }
  if (key.startsWith('site-')) {
    const renderer = "const renderer = new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});";
    html = patch(html,renderer,renderer+'\n window.releaseAtlasView=()=>{renderer.dispose();renderer.forceContextLoss?.()};');
    html = patch(html,'const url=URL.createObjectURL(blob);link.href=url;',
      'if(parent.atlasExport?.(link.download,blob))return;\n  const url=URL.createObjectURL(blob);link.href=url;');
    html = shareEngine(html);
    html = html.replace(/<style>([\s\S]+?)<\/style>/g,(_,css)=>'<link rel="stylesheet" href="'+asset('layout','css',css)+'" onerror="window.atlasAssetFailed=true">');
  }
  if (key==='winter') {
    html = patch(html,"const a=document.createElement('a');a.href=URL.createObjectURL(",
      "if(parent.atlasExport?.(site.stem+' · 冬至直射 · '+items.length+' 户位',csv))return;\n const a=document.createElement('a');a.href=URL.createObjectURL(");
  }
  if (key==='audit') html = patch(html,"+'.csv';a.href=URL.createObjectURL(","+'.csv';if(parent.atlasExport?.(a.download,data))return;a.href=URL.createObjectURL(");
  assert.ok(!/__ATLAS_|THREE_RUNTIME|new DecompressionStream/.test(html),'模板未替换 '+key);
  return write(key+'-'+hash(html)+'.html',html);
}

function entry() {
  let html = patch(index,table,JSON.stringify(urls));
  const helper = fs.readFileSync(path.join(__dirname,'wechat.js'),'utf8');
  html = patch(html,'</head>','<script>\n'+helper+'\n</script></head>');
  html = patch(html,/let shared;\s*async function getAsset\(key\)[\s\S]+?(?=const byId=)/,[
    'async function unpack(key){',
    " if(!['map','minor','qcity','qblocks','gardens'].includes(key))throw Error('资料类型无效');",
    " const r=await fetch(packed[key],{credentials:'same-origin'});",
    " if(!r.ok)throw Error(key+' '+r.status);",
    " if(key==='map'||key==='minor')return JSON.stringify(restoreRoads(new Uint8Array(await r.arrayBuffer())));",
    ' return r.text();','}',''
  ].join('\n'));
  html = patch(html,'请检查网络连接，并使用支持解压的浏览器通过网站地址访问。离线请打开单文件版。','请检查网络后重试。如果问题持续，请更新微信或浏览器。');
  html = patch(html,'viewer.contentWindow?.releaseQuickView?.();','viewer.contentWindow?.releaseQuickView?.();\n   viewer.contentWindow?.releaseAtlasView?.();');
  html = patch(html,"if(viewer.contentDocument.querySelector('#ranks'))","if(viewer.contentDocument?.querySelector('#ranks'))");
  html = patch(html,/ let html;try\{html=await unpack\(key\)[\s\S]+?(?= const params=new URLSearchParams\(query\);)/,
    " if(!packed[key])throw Error('没有此页面');\n");
  html = patch(html,/ html=html\.replaceAll\('__ATLAS_ID__'[^\n]+\n/,
    " if(['ranking','amount','winter'].includes(mode))deep.set('id',id);\n");
  html = patch(html,/   if\(turn!==serial\|\|!frame\.contentDocument\.body\?\.children\.length\)return;\s*attachFrame\(frame\.contentWindow,mode,id\);/,[
    '   if(turn!==serial||frame!==viewer)return;',
    '   try {',
    '     const doc=frame.contentDocument;',
    '     if(!doc||doc.querySelector(\'meta[name="atlas-view"]\')?.content!==key||frame.contentWindow.atlasAssetFailed)throw Error("无法加载 "+key);',
    '     window.atlasBindLinks(doc);',
    '     attachFrame(frame.contentWindow,mode,id);',
    '   } catch(e){frame.remove();viewer=null;report(e);return}'
  ].join('\n'));
  html = patch(html,'viewer=frame;frame.srcdoc=html;document.body.append(frame)',
    "viewer=frame;frame.src=packed[key]+(deep.toString()?'?'+deep.toString():'');document.body.append(frame)");
  assert.ok(!/\.srcdoc=|new DecompressionStream|__ATLAS_/.test(html));
  return html;
}

async function build() {
  assert.equal(Buffer.byteLength(index),manifest.index);
  assert.equal(sites.length,48);
  for (const f of files) {
    assert.match(f,/^assets\/[a-z0-9_.-]+$/i);
    assert.equal(fs.statSync(path.join(source,f)).size,manifest.files[f],f);
  }
  fs.mkdirSync(path.join(target,'assets'),{recursive:true});
  const imagePath = path.join(root,'image-stats.json');
  if (!process.argv.includes('--reuse-images')) {
    const stats = await require('./images.cjs').optimize(files,source,target);
    fs.writeFileSync(imagePath,JSON.stringify(stats,null,2));
  }
  const images = JSON.parse(fs.readFileSync(imagePath,'utf8'));
  for (const f of files.filter(n=>/\.(?:webp|jpe?g|png)$/i.test(n))) output[f]=fs.statSync(path.join(target,f)).size;
  assert.equal(Object.values(output).reduce((a,b)=>a+b,0),images.after);
  for (const [k,rel] of Object.entries(links)) {
    if (k.startsWith('thumb-')) { assert.ok(output[rel]); urls[k]=rel; }
    else if (['map','minor','three','qblocks','qcity','gardens'].includes(k))
      urls[k]=asset(k,k==='three'?'js':['map','minor'].includes(k)?'bin':'json',read(k));
  }
  for (const key of Object.keys(links)) if (!urls[key]) urls[key]=buildView(key);
  write('index.html',entry());
  fs.writeFileSync(path.join(root,'miniprogram','sites.js'),
    '// 仅用于校验分享链接和显示楼盘名称。\nmodule.exports = '+
    JSON.stringify(Object.fromEntries(sites.map(s=>[s.id,s.name])),null,2)+'\n');
  const stats = {sites:sites.length,plans:sites.filter(s=>s.stem).length,engines:engines.size,
    source:manifest.total,bytes:Object.values(output).reduce((a,b)=>a+b,0),count:Object.keys(output).length};
  fs.writeFileSync(path.join(root,'release.json'),JSON.stringify({...stats,files:output},null,2)+'\n');
  console.log(stats);
}
build().catch(e=>{ console.error(e); process.exitCode=1; });
