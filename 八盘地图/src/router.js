const packed=JSON.parse(q('packed').textContent);q('packed').remove();
/* OFFLINE_HELPERS */
// 只读取本次使用的脚本节点。首屏地图不必等剩下的图片和楼盘读完。
const payloadReady=document.readyState==='loading'?new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true})):Promise.resolve();
function atlasMedia(key){
 if(packed[key]!=='image'&&packed[key]!=='thumb')return key;
 return q('payload-'+key).textContent;
}
async function atlasInflate(raw){
 let bytes;
 if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(raw);
 else{
   const chars=atob(raw);
   bytes=new Uint8Array(chars.length);
   for(let i=0;i<chars.length;i++)bytes[i]=chars.charCodeAt(i);
 }
 if(typeof DecompressionStream==='function'&&Blob.prototype.stream){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   return new Uint8Array(await new Response(stream).arrayBuffer());
 }
 const out=atlasGunzip(bytes);
 return out.byteOffset===0&&out.byteLength===out.buffer.byteLength?out:out.slice();
}
async function decodePayload(key){
 if(key!=='map')await payloadReady;
 const el=q('payload-'+key);
 if(!el)throw Error('离线文件缺少资源 '+key);
 const bytes=await atlasInflate(el.textContent);
 if(packed[key]==='roads')return restoreRoads(bytes);
 return new TextDecoder().decode(bytes);
}
let shared,dictionary;
async function unpack(key){
 if(!key.startsWith('site-')&&key!=='quick')return decodePayload(key);
 if(!shared)shared=decodePayload('three').catch(e=>{shared=null;throw e});
 const scene=packed[key]==='scene';
 if(scene&&!dictionary)dictionary=decodePayload('dictionary').then(JSON.parse).catch(e=>{dictionary=null;throw e});
 const [code,library,lines]=await Promise.all([decodePayload(key),shared,scene?dictionary:null]);
 const html=scene?restoreScene(JSON.parse(code),lines):code;
 return html.replace('/* THREE_RUNTIME */',()=>library);
}
const byId=id=>sites.find(s=>s.id===id);
const listMemory=new Map();let lastSeason='summer';
let lastRank='haixu',lastAmount='runyuan',lastBoard='ranking',lastTable='haixu',serial=0,viewer;
function board(id,prefer=lastBoard){
 const s=byId(id);
 if(s?.hotRank)return ['hot',id];
 if(s?.amountRank&&(!s.rank||prefer==='amount'))return ['amount',id];
 if(s?.rank)return ['ranking',id];
 return prefer==='amount'?['amount',lastAmount]:['ranking',lastRank]
}
function remember(mode,id){
 if(mode==='ranking'||mode==='amount')lastBoard=mode;
 const s=byId(id);
 if(s?.rank&&mode!=='amount')lastRank=id;
 if(s?.amountRank&&mode!=='ranking')lastAmount=id;
 if(s?.stem)lastTable=id;
}
function go(mode,id='',query=''){
 const dest='#'+mode+(id?'/'+id:'')+(query?'?'+query:'');
 if(location.hash!==dest)location.hash=dest;else route()
}
function choose(mode,id){
 if(!byId(id)?.stem)return;
 remember(mode,id);history.replaceState(null,'','#'+mode+'/'+id)
}
function follow(link){
 let href;try{href=decodeURI(link)}catch{return false}
 const [path,tail='']=href.split('#'),name=path.split('/').pop();
 if(name==='00-北京新房日照沙盘.html'){go(...board(tail||lastTable));return true}
 if(name==='01-冬至逐户对照.html'){go('winter',byId(tail)?.stem?tail:lastTable);return true}
 for(const item of sites.filter(s=>s.stem))for(const [part,key] of [['日照模拟','site']/* PLANS */,['楼位校核','plan']/* END */])if(name===item.stem+'-'+part+'.html'){
    go(key,item.id,tail);return true
 }
 return false
}
let gardensData;
const refText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function gardenRefs(id){
 const d=gardensData?.[id];
 if(!d)return '<p>园林资料加载失败，请关闭后重试。</p>';
 return '<div class="gardens"><h4>'+refText(d.title)+'<button data-garden="'+id+'">进入园林 ↗</button></h4><p>'+refText(d.note)+'</p>'+(id==='guanchen'?'<p><button data-club="xing">一期星宸 ↗</button> <button data-club="jun">二期骏宸 ↗</button></p>':'')+'<details><summary>查看园林图纸和图像来源（'+d.sources.length+'）</summary>'+d.sources.map(([label,url])=>'<a href="'+refText(url)+'" target="_blank" rel="noreferrer">'+refText(label)+' ↗</a>').join(' ')+'</details></div>';
}
async function openRefs(id){
 cleanMap();
 const order=[...sites].sort((a,b)=>(b.id===id)-(a.id===id));
 q('read').textContent='正在读取资料…';q('refs').showModal();
 if(!gardensData)try{gardensData=JSON.parse(await unpack('gardens'))}catch(e){console.warn('园林资料读取失败',e)}
 if(!q('refs').open)return;
 q('read').innerHTML='<p class="intro">园林按各盘规划与公开图像重建。销售图、效果图和展示区照片只能作为空间参考。植物、景观小品和外立面装饰不计入日照时长。外部资料需联网。</p>'+order.map(s=>'<section><h3>'+s.name+'<small>'+s.kind+'</small></h3><div class="refBody"><button class="example" data-open="'+s.id+'" aria-label="进入'+s.short+'的三维立面"><img width="640" height="453" src="data:image/webp;base64,'+atlasMedia("thumb-"+s.id)+'" alt="'+s.name+' 模型立面"><span>查看三维立面 ↗</span></button><div><p>'+s.note+'</p>'+s.links.map(([t,url])=>'<a href="'+url+'" target="_blank" rel="noreferrer">'+t+' ↗</a>').join('')+'</div></div>'+gardenRefs(s.id)+'</section>').join('');
 q('refs').scrollTop=0
}
q('read').onclick=e=>{
 const club=e.target.closest('[data-club]');if(club){q('refs').close();go('site','guanchen','view=garden&term=summer&stop='+club.dataset.club);return}
 const garden=e.target.closest('[data-garden]');
 if(garden){
  const id=garden.dataset.garden;q('refs').close();
  if(viewer?.contentDocument.querySelector('[data-site="'+id+'"][aria-current]')){
   const btn=viewer.contentDocument.querySelector('#walk');
   if(!btn.classList.contains('active'))btn.click();
   viewer.focus()
  }else go('site',id,'view=garden');
  return;
 }
 const btn=e.target.closest('[data-open]');if(!btn)return;const id=btn.dataset.open;q('refs').close();if(viewer?.contentDocument.querySelector('[data-site="'+id+'"][aria-current]')){viewer.contentDocument.querySelector('#facade').click();viewer.focus()}else go('site',id,'view=facade')};
q('sources').onclick=()=>openRefs();
q('audit').onclick=()=>go('audit');
q('hot').hidden=!sites.some(s=>s.hotRank);
q('hot').onclick=()=>go('hot');
q('quick').onclick=()=>go('quick');
q('refs').querySelector('.x').onclick=()=>q('refs').close();
q('refs').onclick=e=>{if(e.target===q('refs')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
q('rank').onclick=()=>go('ranking',lastRank);q('amount').onclick=()=>go('amount',lastAmount);
function attachFrame(win,mode,id){
 if(mode==='audit'||mode==='hot'){
   const d=win.document;
   if(mode==='hot'){
     for(const img of d.querySelectorAll('[data-preview]')){
       const src=atlasMedia('thumb-'+img.dataset.preview);
       if(src)img.dataset.facade=src.startsWith('assets/')?src:'data:image/webp;base64,'+src;
     }
     win.showViews?.('garden');
     if(new URLSearchParams(location.hash.split('?')[1]).get('batch')==='new')d.querySelector('[data-batch=new]')?.click();
     if(byId(id)?.hotRank){const focus=d.getElementById(id);focus?.classList.add('chosen');focus?.scrollIntoView({block:'center'})}
   }else if(byId(id)){win.render?.(id);d.querySelector('#detail')?.scrollIntoView()}
   win.document.addEventListener('click',e=>{
    const a=e.target.closest('[data-nav]');if(!a)return;
    e.preventDefault();go(a.dataset.nav,a.dataset.id||'',a.dataset.query||'');
   });
   return;
 }
 const doc=win.document,on=(sel,fn)=>{let b=doc.querySelector(sel);if(b)b.onclick=fn};
 doc.addEventListener('click',e=>{
   const a=e.target.closest('a');if(!a||a.hasAttribute('download'))return;
   const raw=a.getAttribute('href')||'';
   if(raw&&!/^(?:https?:|#|blob:|data:)/.test(raw)&&follow(raw))e.preventDefault()
 },true);
 on('#atlasMap',()=>go('map'));on('#atlasHot',()=>go('hot',byId(id)?.hotRank?id:''));on('#atlasRank',()=>go('ranking',lastRank));on('#atlasAmount',()=>go('amount',lastAmount));
 on('#atlasBoard',()=>go(...board(id)));on('#otherBoard',()=>go(...(mode==='amount'?['ranking',lastRank]:['amount',lastAmount])));
/* PLANS */ if(mode==='plan'){const btn=doc.querySelector('#atlasBoard');if(btn)btn.textContent=byId(id)?.hotRank?'← 热门楼盘':board(id)[0]==='amount'?'← 金额前十':'← 套数前十'}
/* END */ on('#atlasRefs',()=>openRefs(id));
 if(mode==='winter')win.restoreAtlasList?.(listMemory.get(id));
 if((mode==='ranking'||mode==='amount')&&lastSeason==='winter')doc.querySelector('#winter').click();
 if(mode!=='site')return;
 const toggle=doc.querySelector('#switchSite'),menu=doc.querySelector('#siteMenu');
 doc.getElementById('atlasHot').hidden=!sites.some(s=>s.hotRank);
 const close=()=>{menu.hidden=true;toggle.setAttribute('aria-expanded','false')};
 const lookup=doc.getElementById('siteLookup'),empty=doc.createElement('div');
 empty.className='emptyList';empty.textContent='没有找到匹配的楼盘';empty.hidden=true;menu.insertBefore(empty,doc.getElementById('atlasLinks'));
 lookup.oninput=()=>{let count=0;for(const item of menu.querySelectorAll('[data-site]')){
  item.hidden=!matchSite(byId(item.dataset.site),lookup.value);if(!item.hidden)count++
 }empty.hidden=!!count;menu.scrollTop=0};
 lookup.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();menu.querySelector('[data-site]:not([hidden])')?.click()}};
 toggle.onclick=()=>{
  menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',!menu.hidden);
  if(!menu.hidden){lookup.value='';lookup.oninput();const current=menu.querySelector('[aria-current]');if(current)menu.scrollTop=Math.max(0,current.offsetTop-menu.clientHeight*.45)}
 };
 for(const s of [...sites].sort((a,b)=>(a.rank||99)-(b.rank||99))){
   const btn=doc.createElement('button');btn.dataset.site=s.id;
   btn.innerHTML='<span>'+s.name+'</span><small>'+s.area+'</small>';
   if(s.id===id)btn.setAttribute('aria-current','true');
   btn.onclick=()=>{close();if(s.id!==id)go('site',s.id)};
   menu.insertBefore(btn,empty);
 }
 doc.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!toggle.contains(e.target))close()},true);
 doc.addEventListener('keydown',e=>{if(!menu.hidden&&e.key==='Escape'){close();toggle.focus();e.stopImmediatePropagation()}},true);
 doc.querySelector('#atlasLinks').addEventListener('click',close);
}
function report(err){
 console.error(err);q('wait').hidden=false;
 q('wait').innerHTML='<b>页面载入失败</b><p>请确认已保存完整的 HTML 文件，并用新版浏览器打开。</p><button>回到地图</button>';
 q('wait').style.pointerEvents='auto';q('wait').querySelector('button').onclick=()=>go('map')
}
async function route(){
 const turn=++serial;
 const [primary,query='']=location.hash.slice(1).split('?');let [mode,id]=primary.split('/');
 if(byId(mode)?.stem){id=mode;mode=board(id)[0]}/* NO_PLANS */
 // 旧版收藏的校核链接回到同一楼盘的预览。
 if(mode==='plan'){
   if(byId(id)?.stem)[mode,id]=board(id);
   else {mode='map';id=''}
   history.replaceState(null,'','#'+mode+(id?'/'+id:''));
 }/* END */
 if(mode==='plan'&&!byId(id)?.stem||!['site','ranking','amount','winter','plan','audit','hot','quick'].includes(mode)||((mode==='site'||mode==='plan')&&!byId(id)))mode='map';
 if(mode==='hot'&&!packed.hot)mode='map';
 if(mode==='ranking'&&!byId(id)?.rank)id=lastRank;
 if(mode==='amount'&&!byId(id)?.amountRank)id=lastAmount;
 if(mode==='winter'&&!byId(id)?.stem)id=lastTable;
 remember(mode,id);
 if(flight){clearTimeout(flight);flight=0;document.querySelector('.going')?.classList.remove('going')}
 if(q('refs').open)q('refs').close();
 cleanMap();
 if(viewer){
   viewer.contentWindow?.releaseQuickView?.();
   viewer.contentWindow?.releaseAtlasScene?.();
   const mem=viewer.contentWindow?.saveAtlasList?.();if(mem)listMemory.set(mem.id,mem);
   if(viewer.contentDocument.querySelector('#ranks'))lastSeason=viewer.contentDocument.querySelector('#winter')?.getAttribute('aria-pressed')==='true'?'winter':'summer';
   viewer.remove();viewer=null
 }
 q('wait').hidden=false;q('wait').style.pointerEvents='';
 q('wait').textContent=mode==='map'?'正在载入北京地图':mode==='site'?'正在载入'+byId(id).name:'正在载入页面';
 q('home').hidden=mode!=='map';
 if(mode==='map'){
   document.title='北京新房日照沙盘 · 地图选房';
   // 旧版的地图批次书签也打开完整地图。
   if(primary==='map'&&new URLSearchParams(query).has('batch')){
     history.replaceState(null,'','#map');saved=false;
   }
   await bootMap();if(turn===serial)q('wait').hidden=true;return
 }
 if(mode==='quick')id='';
 const key=['ranking','amount','winter','audit','hot','quick'].includes(mode)?mode:mode+'-'+id;
 let html=await unpack(key);
 if(turn!==serial)return;
 // srcdoc shares the containing file's base URI. Resolve navigation inside the atlas.
 const params=new URLSearchParams(query);
 const deep=new URLSearchParams();
 for(const k of ['building','floor','unit'])if(params.has(k))deep.set(k,params.get(k).slice(0,40));
 html=html.replaceAll('__ATLAS_ID__',id).replaceAll('__ATLAS_QUERY__',deep.toString());
 const frame=document.createElement('iframe');
 frame.id='viewer';frame.title={quick:'北京选点测日照',site:byId(id)?.name+'日照沙盘',ranking:'2026 年北京新房套数前十',amount:'2026 年 1–11 月北京商品住宅成交金额前十',winter:'冬至逐户对照'/* PLANS */,plan:'楼位校核'/* END */,audit:'楼盘基础数据核查',hot:'北京热门楼盘'}[mode];
 document.title=frame.title+' · 北京新房日照沙盘';
 frame.setAttribute('allow','fullscreen');frame.allowFullscreen=true;
 frame.onload=()=>{
   if(turn!==serial||!frame.contentDocument.body?.children.length)return;
   attachFrame(frame.contentWindow,mode,id);
   // 观宸会异步解压水院模型，iframe 的 load 可能早于漫游按钮的绑定。
   const loading=mode==='site'&&frame.contentDocument.getElementById('loading');
   const openView=()=>{
   if(turn!==serial||!frame.isConnected)return;
   if(mode==='site'&&params.get('view')==='outlook'){frame.contentDocument.querySelector('[data-term="90"]')?.click();frame.contentDocument.getElementById('outlook')?.click()}if(mode==='site'&&params.get('view')==='facade'){frame.contentDocument.getElementById('facade')?.click()}if(mode==='site'&&params.get('view')==='garden'){
     const d=frame.contentDocument;
     if(params.get('term')==='summer')d.querySelector('[data-term="90"]')?.click();
     d.getElementById('walk')?.click();
     const stop=params.get('stop');
     if(['south','lounge','east','aerial','home','xing','jun','xingUp','junUp'].includes(stop))d.querySelector('#walkBar [data-stop="'+stop+'"]')?.click()
   }
   q('wait').hidden=true;frame.focus()
   };
   if(loading&&!loading.hidden&&params.has('view')){
     const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();clearTimeout(timer);openView()}});
     observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
     const timer=setTimeout(()=>{observer.disconnect();openView()},12000)
   }else openView()
 };
 viewer=frame;frame.srcdoc=html;document.body.append(frame)
}
window.addEventListener('hashchange',()=>route().catch(report));route().catch(report);


