'use strict';
const fs=require('node:fs'),path=require('node:path');
const {hotItems}=require('./hot.cjs'),{engine}=require('./expansion.cjs');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/^\uFEFF/,'');
module.exports=function hotPage(includePlans){
 const report=read('../12-北京近三年热议楼盘候选.html');
 const original=[...report.matchAll(/<article data-g=[\s\S]*?<\/article>/g)].map(m=>m[0]);
 const link=(s,t,mode='site',query='',k='')=>'<a class="'+k+'" href="#'+mode+'/'+s.id+(query?'?'+query:'')+'" data-nav="'+mode+'" data-id="'+s.id+'" data-query="'+query+'">'+t+'</a>';
 const districts=require('./districts.cjs');
 const ordered=hotItems.slice().sort((a,b)=>Number(!!b.addition)-Number(!!a.addition));
 const cards=ordered.map(s=>{
  const C=engine.config(s),g=require('../gardens/integrate.cjs').data(s.id);
  const entry=districts.byId.get(s.id);
  const card=entry?'':original[s.hotRank-1];
  if(!entry&&!card.includes('<h2>'+s.name+'</h2>'))throw Error('候选页顺序不一致 '+s.id);
  const why=entry?esc(entry.why):card.match(/<p>(.*?)<\/p>/)?.[1]||'';
  const refs=entry?'<details><summary>相关讨论</summary><div class="sources"><a rel="noreferrer" target="_blank" href="https://www.bilibili.com/video/'+entry.bv+'/">'+esc(entry.label)+' ↗</a></div></details>':card.slice(card.lastIndexOf('<details>'),card.lastIndexOf('</article>'));
  const n=C.homes.map(b=>+b[5]),a=Math.min(...n),b=Math.max(...n);
  const stats=(s.buildings&&s.buildings!==C.homes.length?s.buildings+' 栋 / '+C.homes.length+' 段':(s.buildings?s.buildings+' 栋住宅':C.homes.length+' 个住宅楼段'))+'　·　'+(a===b?a:a+'–'+b)+' 层';
  const lead=({lijin:'lounge',yuanzhu:'south',oak:'lounge',jiuyue:'lounge',shiguang:'south',yuanqi:'east',manyu:'east',wenhua:'east',beixi:'east',qingyun:'lounge',cyone:'south',senyu:'east',jiahua:'east',yuming:'lounge',beiqing:'lounge',yizhuang:'lounge',yihai:'lounge',chenyuan:'east',wanji:'south',yunxi:'south',jinghuayao:'south',jingrui:'lounge'})[s.id]||'south';
  const pictures=['garden','summer','outlook'].map(k=>{
   const p=path.join(__dirname,'hot-views',s.id+'-'+(k==='garden'?lead:k)+'.webp');
   return fs.existsSync(p)?' data-'+k+'="data:image/webp;base64,'+fs.readFileSync(p).toString('base64')+'"':''
  }).join('');
  const preview='<img loading="lazy" '+pictures+' data-preview="'+s.id+'" alt="'+esc(s.short)+' 沙盘预览"><span>'+(entry?'新增 ':'首批 ')+String(s.addition||s.hotRank).padStart(2,'0')+'</span><b>进入沙盘 ↗</b>';
  return '<article id="'+s.id+'" data-group="'+(entry?'new':'first')+'" data-key="'+esc(s.name+s.short+s.area+(entry?.aliases||card.match(/data-key="([^"]+)/)?.[1]||'')+(['yunxi','jinghuayao'].includes(s.id)?'丽泽':''))+'">'+link(s,preview,'site','','cover')+
   '<div class="info"><small>'+esc(s.area)+'</small><h2>'+link(s,esc(s.name))+'</h2><div class="stats">'+stats+'</div><p>'+why+'</p>'+
   '<div class="actions">'+link(s,'三维沙盘')+link(s,'园林漫游','site','view=garden&term=summer&stop='+lead)+link(s,'窗外','site','view=outlook')+link(s,'冬至逐户','winter')+(includePlans?link(s,'楼位校核','plan'):'')+'</div>'+
   '<details><summary>模型依据和待核项</summary><p>'+esc(C.notes)+'</p><p>'+esc(g.title)+' · '+esc(g.note)+'</p><p>'+esc(s.note)+'</p><div class="sources">'+C.sources.filter(t=>/^https?:/.test(t.url)).map(t=>'<a target="_blank" rel="noreferrer" href="'+esc(t.url)+'">'+esc(t.title)+' ↗</a>').join('')+'</div>'+link(s,'查看基础数据 →','audit')+'</details>'+refs+'</div></article>';
 }).join('');
 const method=(report.match(/<details><summary>展开样本[\s\S]*?<\/details>/)?.[0]||'').replace('</summary>','</summary><p>本次新增项目按板块整理，参考下述视频样本中的选房提问和房天下项目页。每张卡片保留一条相关讨论。首批项目还参考了水木社区和房天下月榜。两批编号均为收录顺序，与成交排名无关。</p>');
 return read('hot.html').replaceAll('__TOTAL__',String(hotItems.length)).replaceAll('__NEW__',String(hotItems.filter(s=>s.addition).length)).replace('<!-- LIST -->',()=>cards).replace('<!-- METHOD -->',()=>method);
};
