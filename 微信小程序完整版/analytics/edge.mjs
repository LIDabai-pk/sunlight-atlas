// EdgeOne Makers + KV. 打包时为每个路由生成独立模块，无需在线安装依赖。
// 每次打开/查询拥有独立键。计数时按标识去重，避免并发读改写丢失。
const NS = 'atlas1_';
const DAY = 86400000;
const encoder = new TextEncoder();
const stamp = t => new Date(t + 8*3600000).toISOString().slice(0,10);
const reverse = date => String(99999999 - Number(date.replace(/-/g,''))).padStart(8,'0');
const hex32 = /^[a-f0-9]{32}$/;
const owns = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const rollup = () => ({users:new Set(),visits:new Set(),active:new Set(),pv:0,queries:0});
const counts = b => ({uv:b.users.size,pv:b.pv,siteUv:b.visits.size,queryUv:b.active.size,queries:b.queries});

function reply(status,data) {
  return new Response(data == null ? null : JSON.stringify(data),{status,headers:{
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'private, no-store, max-age=0',
    'X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin',
    'X-Robots-Tag':'noindex, nofollow'
  }});
}
async function digest(value) {
  const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function authorized(request,token) {
  const header=request.headers.get('authorization')||'';
  if(!/^Bearer [A-Za-z0-9_-]{24,128}$/.test(header))return false;
  const [a,b]=await Promise.all([digest(token),digest(header.slice(7))]);
  let diff=0;
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function keyOf(item) {return typeof item==='string'?item:item.key;}

// KV 没有自动过期。从第 91 天起按字典序向历史记录扫描，清理不阻塞请求。
// 读取报表时若已经见到过期的键，可以直接处理，无需另发查询。
async function prune(kv,now,limit,observed){
  const cutoff=NS+reverse(stamp(now-90*DAY));
  const old=k=>typeof k==='string'&&k.startsWith(NS)&&k>=cutoff&&
    /^\d{8}_[a-f0-9]{32}_[osq]_[a-z0-9]+_(0|[a-f0-9]{24})$/.test(k.slice(NS.length));
  let expired=observed.map(keyOf).filter(old).slice(0,limit);
  if(!expired.length){
    const result=await kv.list({cursor:cutoff,limit});
    expired=result.keys.map(keyOf).filter(old).slice(0,limit);
  }
  for(let i=0;i<expired.length;i+=4)
    await Promise.all(expired.slice(i,i+4).map(k=>kv.delete(k)));
}
function schedule(ctx,kv,now,n,observed=[]) {
  if(typeof ctx.waitUntil==='function')ctx.waitUntil(prune(kv,now,n,observed).catch(()=>{}));
}

async function record(ctx,kv,names,body,now){
  const {v,type,visitor,page,event,site}=body;
  const fail=()=>reply(400,{error:'invalid_event'});
  if(v!==1||Object.keys(body).length!==6||!['open','site','query'].includes(type)||
     ![visitor,page,event].every(s=>typeof s==='string'&&hex32.test(s))||
     typeof site!=='string'||(type==='open'?site!=='':!owns(names,site)))return fail();
  const [who,action]=await Promise.all([digest('atlas:visitor:'+visitor),digest('atlas:action:'+(type==='query'?event:page))]);
  const prefix=NS+reverse(stamp(now))+'_'+who.slice(0,32)+'_'+type[0]+'_'+(site||'all')+'_';
  // 同一楼盘在一天内仅需一个访客标记。重复上报相同事件写回同一个键。
  const key=prefix+(type==='site'?'0':action.slice(0,24));
  if(type!=='site'||!(await kv.get(key)))await kv.put(key,'1');
  if(parseInt(action.slice(0,2),16)<32)schedule(ctx,kv,now,12);
  return reply(204);
}
function add(bucket,user,type,id){
  bucket.users.add(user);
  if(type==='o')bucket.pv++;
  else if(id!=='quick')bucket.visits.add(user);
  if(type==='q'){bucket.active.add(user);bucket.queries++;}
}
async function report(ctx,kv,names,days,now){
  const dates=Array.from({length:days},(_,i)=>stamp(now-(days-1-i)*DAY));
  const byDay=new Map(dates.map(d=>[reverse(d),rollup()]));
  const all=rollup(),projects=new Map(),seen=new Set();
  const oldest=reverse(dates[0]);
  let cursor='',truncated=true,lastKeys=[];
  // 每次最多处理 12,288 条。遇到上限或异常游标时明确标记统计不完整。
  for(let page=0;page<48;page++){
    // 在独立命名空间中按默认字典序读取，倒排日期确保新记录优先。
    const options={limit:256};
    if(cursor)options.cursor=cursor;
    const batch=await kv.list(options);
    lastKeys=batch.keys;
    let finished=false;
    for(const entry of batch.keys){
      const key=keyOf(entry);
      if(typeof key!=='string'||!key.startsWith(NS)||seen.has(key))continue;
      const [day,user,type,id,action]=key.slice(NS.length).split('_');
      if(!/^\d{8}$/.test(day))continue;
      if(day>oldest){finished=true;break;}
      if(!byDay.has(day)||!hex32.test(user)||!['o','s','q'].includes(type)||
         (type==='o'?id!=='all':!owns(names,id))||!action)continue;
      seen.add(key);
      add(all,user,type,id);add(byDay.get(day),user,type,id);
      if(type!=='o'){
        if(!projects.has(id))projects.set(id,rollup());
        add(projects.get(id),user,type,id);
      }
    }
    if(finished||batch.complete===true||(!batch.cursor&&batch.complete!==false&&batch.keys.length<256)){
      truncated=false;break;
    }
    if(!batch.cursor||cursor===batch.cursor)break;
    cursor=batch.cursor;
  }
  schedule(ctx,kv,now,12,lastKeys);
  return reply(200,{days,from:dates[0],to:dates[days-1],totals:counts(all),truncated,
    daily:dates.map(date=>({date,...counts(byDay.get(reverse(date)))})),
    sites:Array.from(projects,([id,b])=>({id,name:names[id],uv:b.users.size,queryUv:b.active.size,queries:b.queries}))
      .sort((a,b)=>b.uv-a.uv||b.queries-a.queries||a.id.localeCompare(b.id))
  });
}

async function handle(ctx,kind,names){
  try{
    const {request,env={}}=ctx;
    const kv=typeof ATLAS_KV!=='undefined'?ATLAS_KV:env.ATLAS_KV;
    const token=env.ATLAS_ADMIN_TOKEN;
    const h=request.headers;
    if(request.method!=='POST')return reply(405,{error:'post_required'});
    const origin=h.get('origin'),site=h.get('sec-fetch-site');
    if((site&&site!=='same-origin')||(origin&&origin!=='null'&&origin!==new URL(request.url).origin))
      return reply(403,{error:'same_origin_only'});
    if(!/^application\/json(?:;|$)/i.test(h.get('content-type')||''))return reply(415,{error:'json_required'});
    if(!kv||typeof kv.put!=='function'||typeof kv.list!=='function'||typeof token!=='string'||
       !/^[A-Za-z0-9_-]{24,128}$/.test(token))return reply(503,{error:'not_configured'});
    if(kind==='stats'&&!await authorized(request,token))return reply(401,{error:'unauthorized'});
    if(Number(h.get('content-length'))>512)return reply(413,{error:'too_large'});
    const raw=await request.text();
    if(encoder.encode(raw).length>512)return reply(413,{error:'too_large'});
    let data;
    try{data=JSON.parse(raw);}catch{return reply(400,{error:'invalid_json'});}
    if(!data||typeof data!=='object'||Array.isArray(data))return reply(400,{error:'invalid_data'});
    const now=Date.now();
    if(kind==='event')return await record(ctx,kv,names,data,now);
    if(![1,7,30,90].includes(data.days))return reply(400,{error:'invalid_range'});
    return await report(ctx,kv,names,data.days,now);
  }catch{return reply(503,{error:'storage_unavailable'});}
}
