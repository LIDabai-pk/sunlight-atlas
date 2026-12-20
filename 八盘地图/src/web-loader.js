const packed=JSON.parse(q('packed').textContent);q('packed').remove();
function atlasMedia(key){return packed[key]}
let shared;
async function getAsset(key){
 const url=packed[key];if(!url)throw Error('缺少资料 '+key);
 const r=await fetch(url,{credentials:'same-origin'});
 if(!r.ok||!r.body)throw Error(key+' '+r.status);
 const decoded=new Response(r.body.pipeThrough(new DecompressionStream('gzip')));
 if(key==='map'||key==='minor')return restoreRoads(new Uint8Array(await decoded.arrayBuffer()));
 return decoded.text();
}
async function unpack(key){
 if(!key.startsWith('site-')&&key!=='quick')return getAsset(key);
 if(!shared)shared=getAsset('three').catch(e=>{shared=null;throw e});
 const [html,library]=await Promise.all([getAsset(key),shared]);
 return html.replace('/* THREE_RUNTIME */',()=>library);
}
