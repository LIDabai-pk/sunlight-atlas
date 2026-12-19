const paths={
 leaf:'<path d="M20 4C15 7 4 3 4 13a7 7 0 0 0 7 7C22 20 20 8 20 4ZM3 21l12-11"/>',
 walkV9:'<path d="M2 9q10-1 10-7 1 6 10 7l-2 2H4ZM6 11v9m12-9v9M3 21h18M8 16h8M12 3V1"/>',
 outV9:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v18m0-5 5-5 4 4 4-4"/><circle cx="16" cy="7" r="1"/>',
 upV9:'<path d="m6 15 6-6 6 6"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.7"/>',
 book:'<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
 plan:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h9V3M8 21V10m6 11v-6h7"/>',
 layers:'<path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 fit:'<path d="M9 4H6Q4 4 4 6v3m11-5h3q2 0 2 2v3M4 15v3q0 2 2 2h3m11-5v3q0 2-2 2h-3"/><circle cx="12" cy="12" r="3.6"/>',
 expand:'<path d="M9 3H3v6M3 3l7 7m5-7h6v6m0-6-7 7M3 15v6h6m-6 0 7-7m11 1v6h-6m6 0-7-7"/>',
 collapse:'<path d="M3 9h6V3M3 3l6 6m6-6v6h6m0-6-6 6M3 15h6v6m-6 0 6-6m6 6v-6h6m0 6-6-6"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
 play:'<path d="M7 4.7Q7 3 8.6 4L20 11.1q1.4.9 0 1.8L8.6 20Q7 21 7 19.3Z" stroke="none"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1.2" stroke="none"/><rect x="14" y="4" width="5" height="16" rx="1.2" stroke="none"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7 2v6M17 2v6M3 11h18m-13 4h1m3 0h1m3 0h.5"/>',
 building:'<path d="M2 21h20M4 21V4l10-2v19m0-14 6 2v12M8 7h2m-2 4h2m-2 4h2m7-3h.25M17 16h.25"/>',
 target:'<circle cx="12" cy="12" r="7.7"/><circle cx="12" cy="12" r="2.7"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 chart:'<path d="M3 3v16q0 2 2 2h16M8 16V9m5 7V4m5 12v-5" stroke-width="2"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.1" stroke-width="2.3"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>'
};
paths.rise='<path d="M2 17h20M5 21h14M6.5 17a5.5 5.5 0 0 1 11 0M2 13h1M21 13h1M5 7l1.5 1.5M19 7l-1.5 1.5"/><path d="M12 8V2m-3 3 3-3 3 3"/>';
paths.set=paths.rise.replace('M12 8V2m-3 3 3-3 3 3','M12 2v6M9 5l3 3 3-3');
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[n]+'</svg>';
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));

(()=>{
'use strict';
const $=id=>document.getElementById(id),S=Site,DEG=Math.PI/180,hh=n=>String(n).padStart(2,'0'),clock=h=>tm(Math.round(60*h)),tm=m=>hh(Math.floor(m/60))+':'+hh(m%60),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),beijing=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const dateCN=d=>Number(d.slice(0,4))+' 年 '+Number(d.slice(5,7))+' 月 '+Number(d.slice(8))+' 日';
const tagUnit=b=>({
 2:['西户','东户'],4:['西边户','西中户','东中户','东边户'],
 6:['西区西户','西区东户','中区西户','中区东户','东区西户','东区东户']
})[b.units.length];
const unitLabel=(b,u)=>tagUnit(b)[u];
const spanText=h=>{const m=Math.round(h*60);return h>0&&h<1/60?'不足1分钟':Math.floor(m/60)+'小时'+hh(m%60)+'分'};
const rangeText=([a,b])=>b-a<1/60?clock((a+b)/2)+' 附近约 '+Math.max(1,Math.round((b-a)*3600))+' 秒':clock(a)+' – '+clock(b);
const pct=f=>(f*100).toFixed(3)+'%';
const dirText=deg=>['北','东北','东','东南','南','西南','西','西北'][Math.round(deg/45)%8];
let toastId=0;
function notify(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,3400)}
let canvas=$('map'),engine,fallback=false;
try{engine=makeScene(canvas)}catch(e){
 console.warn('三维视图不可用，启用平面沙盘',e);
 const newCanvas=canvas.cloneNode(false);canvas.replaceWith(newCanvas);canvas=newCanvas;
 fallback=true;engine=makePlanFallback(canvas);
 $('facade').hidden=true;$('persp').disabled=true;$('greenLabel').hidden=true;
 $('persp').title='当前浏览器无法开启 WebGL';
 notify('当前浏览器无法启用三维渲染，已切换为平面日照模拟。');
}
const model={...YUNJING.default,green:true,context:true,south:true,labels:true,sample:-1};
const view={solo:false,cz:0,w:0,h:0,cx:3,cy:16,scale:2.8,az:-16*DEG,el:42*DEG,plan:fallback};
let bs,day,sun,result,status,low,high,playing=false,pauseFrame,tween=0,pending=0,baseScale=2,animStart=0;
let labels=[],legend=[],curMarker,solarTerms=new Map();
const current=()=>S.get(model.selected),pt=()=>v9Point(current(),model.floor,model.unit,model.sample);
const labelName=b=>b.name.replace(/ /g,'');
const stage=$('stage');
const position=(el,x,y)=>{el.style.left=x.toFixed(2)+'px';el.style.top=y.toFixed(2)+'px'};
function toggle(el,bool){el.classList.toggle('active',bool);el.setAttribute('aria-pressed',String(bool))}
function closeMenus(){$('layerMenu').hidden=true;$('layers').setAttribute('aria-expanded','false')}
function markPlay(flag){playing=flag;$('play').innerHTML='<i>'+icon(flag?'pause':'play')+'</i>';$('play').setAttribute('aria-label',flag?'暂停':'播放日照变化')}
function stop(){if(playing){cancelAnimationFrame(pauseFrame);markPlay(false)}}
function play(){
 if(playing)return stop();
 let start=model.minutes>=day.sunset*60-1||model.minutes<day.sunrise*60?Math.floor(day.sunrise*60):model.minutes;
 const t=performance.now();
 markPlay(true);
 function step(now){
    if(!playing)return;
    let next=Math.round(start+(now-t)*.033);
    if(next>=Math.ceil(day.sunset*60)){timeChange(Math.ceil(day.sunset*60));return stop()}
    if(next!==model.minutes)timeChange(next);
    pauseFrame=requestAnimationFrame(step)
 }
 pauseFrame=requestAnimationFrame(step)
}
// Term dates are obtained by solving the apparent solar longitude in Beijing time.
function termDate(year,term){
 let key=year+'-'+term;if(solarTerms.has(key))return solarTerms.get(key);
 const ref={300:[1,20],0:[3,20],90:[6,21],270:[12,22]}[term];
 let t=Date.UTC(year,ref[0]-1,ref[1],12);
 for(let i=0;i<5;i++){
   const d=new Date(t).toISOString().slice(0,10);
   const diff=(Solar.longitude(d,(t-Date.parse(d+'T00:00:00Z'))/3600000)-term+540)%360-180;
   t-=diff/.985647*86400000;
 }
 const d=new Date(t).toISOString().slice(0,10);solarTerms.set(key,d);return d
}
function makeSelectors(){
 for(let i of [1,2,3,4]){
    const group=document.createElement('optgroup');
    group.label=['北区 · 1–5 号','中庭 · 6–9 号','中南区 · 10–12 号','南排 · 13–16 号'][i-1];
    S.buildings.filter(b=>b.phase===i).forEach(b=>group.append(new Option(b.title,b.id)));
    $('building').append(group)
 }
 S.buildings.forEach(b=>{
    let label=document.createElement('button');
    label.className='blabel';label.innerHTML=b.no+'<sup>#</sup>';
    const summary=b.n+' 层 · 高 '+b.h+' m · '+(b.lower?'顶层退台 · ':'')+b.units.map(a=>Math.round(a)+'㎡').join(' / ');
    label.setAttribute('aria-label',b.title+'，'+summary);
    label.title=b.title+' · '+summary;
    label.onclick=()=>{if(b.id===current().parent)locate();else choose(b.id)};
    $('labels').append(label);labels.push({label,b})
 })
}
function fields(){
 renewSample();refreshEye();
 if(view.solo&&preset==='windowView')detail(preset);
 const b=current();
 const a=S.sectionAt(b,model.floor),top=a.isTop;
 $('building').value=b.id;$('floor').replaceChildren();
 for(let f=b.n;f>=1;f--)$('floor').add(new Option(f+' 层 / '+b.n+' 层',f));
 $('floor').value=model.floor;
 const note=$('levelNote');
 note.hidden=false;
 note.innerHTML='<span>南向窗</span><span>层高约 '+Number(a.pitch.toFixed(2))+' m</span><span>窗心高约 '+(pt().z-b.grade).toFixed(2)+' m</span>';
 note.title='窗心高度相对本楼 ±0.00 估算，本楼基准标高 '+b.zero.toFixed(2)+' m';
 $('metrics').textContent=(top?'顶层退台':'共 '+b.n+' 层')+' · 高 '+b.h+' m';
 $('units').replaceChildren();$('units').classList.toggle('six',b.units.length===6);
 b.spans.forEach((span,i)=>{
   const el=document.createElement('button'),lab=unitLabel(b,i,model.floor);
   const area=top?b.topUnits[i]:b.units[i];
   const text=b.units.length===6?lab[0]+'·'+lab.slice(2):lab;
   el.innerHTML='<span>'+text+'</span><small>'+(b.units.length===6?'':'约 ')+Math.round(area)+'㎡</small>';
   el.setAttribute('aria-label',lab+'，约'+Math.round(area)+'平方米');
   el.title=lab+' · 参考建面 '+area.toFixed(2)+' ㎡ · 估算面宽 '+span.width.toFixed(1)+' m';
   toggle(el,model.unit===i);el.onclick=()=>{model.unit=i;fields();analyze()};$('units').append(el)
 });
 for(const {label,b} of labels){
   label.classList.toggle('sel',b.id===model.selected);label.setAttribute('aria-pressed',b.id===model.selected?'true':'false')
 }
 $('openwarn').hidden=!top;
 if(top)$('openwarn').textContent='顶层北侧按退进 '+b.recess+' 米估算，南窗位置沿用标准层。';
}
function choose(id,fromList=false){
 const old=current();model.selected=id;const b=current();
 model.floor=Math.min(model.floor,b.n);
 model.unit=Math.floor((model.unit+.5)*b.units.length/old.units.length);
 fields();analyze();
 if(eye)return;
 if(view.solo){detail(preset);return}
 if(fromList){
   const [x,y]=engine.project(b.x,b.y,b.base+b.homeH*.65);
   if(x<view.w*.045||x>view.w*.955||y<63||y>view.h-$('player').offsetHeight-64)focusBuilding(Math.max(view.scale,baseScale*1.1))
 }
}
function dateChange(date){
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<'1901-01-01'||date>'2099-12-31'){notify('可选择 1901 至 2099 年的日期');$('date').value=model.date;return}
 stop();model.date=date;
 $('date').value=date;$('dateText').textContent=dateCN(date);
 $('seasons').querySelectorAll('button').forEach(el=>{
   const d=termDate(+date.slice(0,4),+el.dataset.term);el.title=dateCN(d);
   toggle(el,d===date);
 });
 day=Solar.day(date,S.lat,S.lon);
 $('rise').textContent=clock(day.sunrise);$('set').textContent=clock(day.sunset);
 timeRange();analyze();
}
function timeRange(){
 low=Math.min(Math.floor(day.sunrise/2)*120,360,Math.floor(model.minutes/120)*120);
 high=Math.max(Math.ceil(day.sunset/2)*120,1080,Math.ceil(model.minutes/120)*120);
 high=Math.min(1439,high);
 $('time').min=low;$('time').max=high;
 const sunrise=pct((day.sunrise*60-low)/(high-low)),sunset=pct((day.sunset*60-low)/(high-low));
 $('daytrack').style.background='linear-gradient(90deg,#e0e4e9 '+sunrise+',#ffe2aa '+sunrise+',#ffe2aa '+sunset+',#e0e4e9 '+sunset+')';
 const n=high-low>1000?6:high-low>780?8:6;
 const cnt=view.w<640||innerWidth<950?4:n;
 $('ticks').replaceChildren();
 for(let i=0;i<=cnt;i++){
    const val=Math.round(low+(high-low)*i/cnt),el=document.createElement('button');
    el.style.left=pct(i/cnt);el.textContent=tm(val);el.onclick=()=>{stop();timeChange(val)};$('ticks').append(el)
 }
}
function analyze(){
 bs=Solar.prepare([...S.blocks,...(S.relief.enabled?S.relief.groups:[]),...S.eaves.sets[S.eaves.depth],...(S.surroundings(model.context,model.south))]);
 result=Solar.analyze(pt(),model.date,bs,1,S.lat,S.lon);
 const t=Math.round(result.hours*60),list=result.intervals;
 $('duration').innerHTML=result.hours>0&&result.hours<1/60?'<b class="brief">不足 1 分钟</b>':'<b>'+Math.floor(t/60)+'</b>小时<b>'+hh(t%60)+'</b>分';
 $('intervalCount').textContent='共 '+list.length+' 段';
 $('sunbar').replaceChildren();$('intervals').replaceChildren();
 for(const [a,b] of list){
    const seg=document.createElement('span');
    seg.style.left=pct((a-day.sunrise)/(day.sunset-day.sunrise));seg.style.width=pct((b-a)/(day.sunset-day.sunrise));
    const btn=document.createElement('button');btn.textContent=rangeText([a,b]);btn.title='跳到这个时段的中点';
    btn.onclick=()=>{stop();timeChange(Math.round((a+b)*30))};
    $('sunbar').append(seg);$('intervals').append(btn);
 }
 $('sunbar').title='日出 '+clock(day.sunrise)+' 至日落 '+clock(day.sunset)+'，橙色为窗点直射，灰色为无直射';
 $('sunbar').append(document.createElement('b'));
 const tip=$('eaveTip');
 tip.hidden=true;tip.replaceChildren();
 if(S.eaves.depth>0 && model.floor>=current().n-1){
   const plain=Solar.prepare([...S.blocks,...(S.relief.enabled?S.relief.groups:[]),...(S.surroundings(model.context,model.south))]);
   const without=Solar.analyze(pt(),model.date,plain,1,S.lat,S.lon);
   if(Math.round(without.hours*60)-t>=15){
     tip.textContent='挑檐按 '+S.eaves.depth+' 米估算。关闭后，直射约 '+spanText(without.hours)+'。';
     const btn=document.createElement('button');btn.textContent='关闭挑檐';
     btn.onclick=()=>{$('eaves').value='0';$('eaves').dispatchEvent(new Event('change'))};
     tip.append(btn);tip.hidden=false;
   }
 }
 if(!list.length)$('intervals').textContent='此测点全天无直射阳光';
 timeChange(model.minutes)
}
function timeChange(m){
 model.minutes=clamp(Math.round(m),0,1439);
 if(model.minutes<low||model.minutes>high)timeRange();
 m=model.minutes;
 sun=Solar.position(model.date,m/60,S.lat,S.lon);
 status=Solar.check(pt(),sun,bs);
 const block=S.get(status.blocker);
 const desc=status.lit?'此刻有直射':status.reason==='night'?'太阳未升起或已落下':status.reason==='back'?'太阳在窗背面':(block?labelName(block):status.blocker)+'遮挡';
 $('status').textContent=status.reason==='night'?'无日光':desc;
 $('status').title=desc;$('status').classList.toggle('lit',status.lit);
 $('marker').classList.toggle('dark',!status.lit);
 $('mobileStatus').innerHTML='<b>'+current().name.replace(/ 号楼/,'#')+' · '+model.floor+'层 '+unitLabel(current(),model.unit,model.floor)+'</b><span>'+$('status').textContent+'　'+spanText(result.hours)+'</span>';
 $('mobileStatus').classList.toggle('lit',status.lit);
 $('time').value=m;$('clock').textContent=tm(m);$('timeInput').value=tm(m);
 $('time').setAttribute('aria-valuetext',tm(m)+' 北京时间');
 $('alt').textContent=sun.altitude.toFixed(1)+'°';$('azi').textContent=sun.azimuth.toFixed(1)+'°';
 $('azi').title='太阳位于'+dirText(sun.azimuth)+'方，北为 0°，顺时针计量';
 const f=(m-low)/(high-low);
 $('progress').style.width=pct(f);$('thumb').style.left=pct(f);
 const tick=$('sunbar').lastElementChild;
 tick.hidden=m<day.sunrise*60||m>day.sunset*60;tick.style.left=pct(clamp((m/60-day.sunrise)/(day.sunset-day.sunrise),0,1));
 render();
}
function draw(){
 pending=0;if(!sun||!view.w)return;
 updateSeason();
 engine.draw({...view,...model,sun,lit:status.lit,eye,season:seasonNow()});
 legend=[];
 const small=view.w<610;
 let placed=[];
 const order=labels.slice().sort((a,b)=>(b.b.id===current().parent)-(a.b.id===current().parent));
 for(const {label,b} of order){
   if(eye||view.solo||!model.labels){label.hidden=true;continue}
    const sel=b.id===current().parent;
    const lx=b.x;
    let [x,y]=engine.project(lx,b.front+b.main*.55,(sel?current().top:b.top)+1);
   y+=view.plan?10:(small?-3:-5);
   if(x<0||x>view.w||y<0||y>view.h-4){label.hidden=true;continue}
   const margin=small?23:(view.w<900?28:34),tall=small?20:25;
   let overlap=()=>placed.some(p=>Math.abs(p[0]-x)<margin&&Math.abs(p[1]-y)<tall);
   if(overlap()&&Math.abs(view.az)<.4&&view.scale>=baseScale*.92){
      const ox=x,oy=y,step=small?3:4;
      for(const [dx,dy] of [[-step,0],[step,0],[-step*2,0],[step*2,0],[0,-tall-1],[0,tall+1],[-step,-tall-3],[step,-tall-3]]){
        x=ox+dx;y=oy+dy;
        if(!overlap())break;
      }
   }
   if(overlap()&&!sel){label.hidden=true;continue}
   label.hidden=false;position(label,x,y);placed.push([x,y]);legend.push({x,y,sel,b})
 }
 const p=pt(),[mx,my]=engine.project(p.x,p.y-(view.solo?.04:.85),p.z);
 curMarker=[mx,my];
 $('marker').hidden=!!eye||view.plan||(view.solo&&preset==='cornice')||Math.cos(view.az)<.16||my>view.h||my<0||mx<0||mx>view.w;
 if(!$('marker').hidden){
    const target=engine.pick(mx,my);
    $('marker').hidden=Boolean(target&&target!==model.selected);
 }
 position($('marker'),mx,my);$('marker').title=current().name+' '+model.floor+' 层 '+unitLabel(current(),model.unit,model.floor)+'南窗';
 for(const [id,x,y] of [['northTag',4,-9],['westTag',-64.8,2.2],['eastTag',47,26]]){
   const [px,py]=engine.project(x,y,1),elem=$(id);
   elem.hidden=!!eye||!view.plan||!model.labels||py>view.h-$('player').offsetHeight-34||py<65||placed.some(v=>Math.abs(v[0]-px)<(small?31:44)&&Math.abs(v[1]-py)<(small?16:23));
   position(elem,px,py);
 }
 const bearingAngle=angle=>eye?angle+S.axis*DEG-eye.yaw:Math.atan2(Math.sin(angle+S.axis*DEG+view.az),Math.cos(angle+S.axis*DEG+view.az)*Math.sin(view.el));
 $('north').style.transform='rotate('+bearingAngle(0)+'rad)';
 $('bearing').style.transform='rotate('+bearingAngle(sun.azimuth*DEG)+'rad)';
 $('bearing').style.display=sun.z>0?'':'none';
 $('compass').title=(sun.z>0?'太阳位于'+dirText(sun.azimuth)+'方 · ':'')+(eye?.kind==='window'?'点按恢复窗景':'点按朝向正北');
 let m=[1,2,5,10,20,30,50,100,200].find(v=>v*view.scale>(small?28:47))||200;
 $('scale').innerHTML='<span>'+m+' m</span>';$('scale').style.width=m*view.scale+'px'
}
function render(){if(!pending)pending=requestAnimationFrame(draw)}
function cancelMove(){cancelAnimationFrame(tween);tween=0}
function fly(change,animate=true){
 cancelMove();const start={...view},t=performance.now(),duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?340:0;
 function go(now){
   const v=duration?clamp((now-t)/duration,0,1):1,k=v*v*(3-2*v);
   for(const key in change)view[key]=start[key]+(change[key]-start[key])*k;
   render();if(v<1)tween=requestAnimationFrame(go);else tween=0
 }
 go(t)
}
function defaultCam(plan,heading){
 const {w,h}=view,small=w<610;
 const az=heading??(plan?0:small?-.115:-.32);
 const el=plan?Math.PI/2-.000001:small?.86:.77;
 const top=small?(plan?88:110):(w<865?117:98),bot=$('player').offsetHeight+(small?65:42);
 const s=Math.sin(az),c=Math.cos(az),se=Math.sin(el),ce=Math.cos(el);
 const X=[],Y=[];
 function vertex(x,y,z){X.push(x*c+y*s);Y.push((-x*s+y*c)*se+z*ce)}
 for(const [x,y] of S.plots[0])vertex(x,y,0);
 for(const b of S.sections)for(const i of [-1,1])for(const j of [-1,1])vertex(b.x+i*b.w*.5,b.y+j*b.d*.5,b.top+1.2);
 const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const scale=Math.min((w-(small?45:90))/(x1-x0),Math.max(104,h-bot-top)/(y1-y0));
 const u=(x0+x1)*.5,v=((y0+y1)*.5-(bot-top)/(2*scale))/se;
 return {az,el,scale,cx:u*c-v*s,cy:u*s+v*c};
}
let preset='whole',saved=null;
function detail(mode){
 leaveEye();
 if(fallback)return;
 cancelMove();
 if(!view.solo)saved={...view};
 view.solo=true;view.plan=false;preset=mode;
 stage.classList.remove('flat');stage.classList.add('solo');
 toggle($('persp'),false);toggle($('plan'),false);toggle($('facade'),true);
 $('detailBar').hidden=false;
 for(const id of ['whole','cornice','windowView'])toggle($(id),id===mode);
 const b=current(),p=pt(),small=view.w<610;
 $('detailName').textContent=b.name+' · 示意';
 $('hint').innerHTML='<i>'+icon('mouse')+'</i>拖动旋转 · 右键平移 · 滚轮缩放';
 const top=small?102:129, bottom=$('player').offsetHeight+(small?71:88);
 const area=Math.max(125,view.h-top-bottom),wid=view.w-(small?64:122);
 const group=S.wings(b),gw=group.reduce((v,a)=>v+a.w,0),gt=Math.max(...group.map(a=>a.top));
  let cx=group[0].x-group[0].w/2+gw/2,cy=b.y,cz=gt*.5,az=-.197,el=.046;
 let scale=Math.min(wid/(gw*.993+b.d*.22+4.9),area/(gt+4.35+(.22*gw+.98*b.d)*.049));
 if(mode==='cornice'){
   const dir=model.unit>=b.units.length/2?1:-1;
   cx=b.x+dir*(b.w*.5-Math.min(b.w*.38,small?3.6:7.1));cy=b.front+1.85;cz=b.top-3.55;
   az=dir*.67;el=-.22;
   scale=Math.min(wid/(small?17:26),area/14.1);
 }else if(mode==='windowView'){
   cx=p.x;cy=p.y;cz=p.z;az=(model.unit>=b.units.length/2?1:-1)*.77;el=-.19;
   scale=Math.min(wid/(b.spans[model.unit].width+3.8),area/(b.pitch*3.4));
 }
 Object.assign(view,{az,el,cx,cy,cz,scale});
 render()
}
function reset(plan=view.plan,anim=true){
 if(eye){leaveEye();anim=false}
 const solo=view.solo;
 if(solo)anim=false;
 view.solo=false;view.cz=0;stage.classList.remove('solo');toggle($('facade'),false);$('detailBar').hidden=true;
 view.plan=plan||fallback;
 const next=defaultCam(view.plan);baseScale=next.scale;
 toggle($('persp'),!view.plan);toggle($('plan'),view.plan);stage.classList.toggle('flat',view.plan);
 $('hint').innerHTML='<i>'+icon('mouse')+'</i>'+(view.plan?'拖动平移 · 滚轮缩放':'左键旋转 · 右键平移 · 滚轮缩放');
 fly(next,anim);
}
function focusBuilding(scale){
 const b=current();
 let el=view.plan?Math.PI/2-.000001:.53,az=0;
 if(!view.plan){
    for (const p of model.context?[...S.blocks,...S.surroundings(true,model.south)]:S.blocks){
      if(p.id===b.id||Math.abs(p.x-b.x)>(p.w+b.w)*.5)continue;
      const gap=b.front-p.y-p.d/2;
      if(gap>.25)el=Math.max(el,Math.atan2((p.base||0)+p.h+1-b.base,gap));
    }
    el=Math.min(el,1.24)
 }
 const shift=(Math.cos(el)*(b.base+b.homeH*.5)-($('player').offsetHeight-10)*.5/scale)/Math.sin(el);
 fly({az,el,cx:b.x-Math.sin(az)*shift,cy:b.y+Math.cos(az)*shift,scale})
}
function locate(){if(eye){leaveEye();reset(false,false)}if(view.solo)return detail("windowView");focusBuilding(Math.min(view.w/(current().w+48),(view.h-$('player').offsetHeight-95)/(current().h+19),baseScale*4.7))}
function zoom(f,x=view.w/2,y=view.h/2){
 if(eye){eye.fov=clamp(eye.fov/f,25,85);render();return}
 cancelMove();
 const old=view.scale;
 view.scale=clamp(old*f,view.solo?.9:baseScale*.46,view.solo?210:baseScale*15);
 translate((view.w/2-x)*(view.scale/old-1),(view.h/2-y)*(view.scale/old-1));
 render()
}
function translate(dx,dy){
 if(view.solo){
   const r=dx/view.scale,v=dy/view.scale;
   view.cx-=r*Math.cos(view.az)+v*Math.sin(view.el)*Math.sin(view.az);
   view.cy+=v*Math.sin(view.el)*Math.cos(view.az)-r*Math.sin(view.az);
   view.cz+=v*Math.cos(view.el);return
 }
 const right=dx/view.scale,up=dy/view.scale/Math.sin(view.el);
 view.cx=clamp(view.cx-right*Math.cos(view.az)-up*Math.sin(view.az),-320,320);
 view.cy=clamp(view.cy-right*Math.sin(view.az)+up*Math.cos(view.az),-260,260)
}
function resize(){
 view.w=stage.clientWidth;view.h=stage.clientHeight;
 if(view.w<1||view.h<1)return;
 if(eye){baseScale=defaultCam(false).scale;if(day)timeRange();render();return}
 if(view.solo){baseScale=defaultCam(false).scale;detail(preset)}else reset(view.plan,false);if(day)timeRange()
}
const fingers=new Map();let dragged=false,dragStart,btn;
function touchState(){
 const arr=[...fingers.values()],a=arr[0],b=arr[1]||a;
 return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{
 e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-140,140)*.0017),e.offsetX,e.offsetY)
},{passive:false});
canvas.onpointerdown=e=>{
 stopMotion();closeMenus();canvas.setPointerCapture(e.pointerId);canvas.classList.add('drag');
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=fingers.size>1;btn=e.button;
 dragStart=touchState();
};
function stopMotion(){cancelMove()}
canvas.onpointermove=e=>{
 if(!fingers.has(e.pointerId)){
    canvas.style.cursor=!eye&&engine.pick(e.offsetX,e.offsetY)?'pointer':'grab';return
 }
 const old=touchState();fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});const next=touchState();
 if(!dragged&&Math.hypot(next[0]-dragStart[0],next[1]-dragStart[1])<3)return;
 dragged=true;canvas.style.cursor='grabbing';
 const dx=next[0]-old[0],dy=next[1]-old[1];
 if(fingers.size===2){
   const r=canvas.getBoundingClientRect();
   if(old[2]>3)zoom(next[2]/old[2],next[0]-r.left,next[1]-r.top);
   if(!eye)translate(dx,dy);
 }else if(eye){turnEye(dx,dy);return}
 else if(btn>0||view.plan||e.shiftKey) translate(dx,dy);
 else {
    view.az-=dx*.0065;view.az=Math.atan2(Math.sin(view.az),Math.cos(view.az));
    view.el=clamp(view.el+dy*.005,view.solo?-.76:.19,1.53);
 }
 render()
};
canvas.onpointerup=e=>{
 if(!eye&&!dragged&&btn===0&&fingers.size===1){
    const id=engine.pick(e.offsetX,e.offsetY);
    if(id)choose(id);
 }
 fingers.delete(e.pointerId);if(fingers.size===0){canvas.classList.remove('drag');canvas.style.cursor='grab'}
};
canvas.onpointercancel=e=>{fingers.delete(e.pointerId);dragged=true;canvas.classList.remove('drag')};
$('layers').onclick=()=>{
 const open=$('layerMenu').hidden;$('layerMenu').hidden=!open;$('layers').setAttribute('aria-expanded',String(open))
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.layers'))closeMenus()});
$('green').onchange=e=>{model.green=e.target.checked;render()};
$('showLabels').onchange=e=>{model.labels=e.target.checked;render()};
$('eaves').value=String(S.eaves.depth);
$('eaves').onchange=e=>{S.eaves.depth=+e.target.value;analyze();notify(S.eaves.depth?'出檐估算 '+S.eaves.depth+' 米':'已关闭挑檐遮挡')};
$('context').onchange=e=>{model.context=e.target.checked;$('south').disabled=!model.context;analyze();notify(model.context?(model.south?'已计入全部已建模的周边建筑':'已计入南侧商办区以外的周边建筑'):'当前仅计算小区内部建筑遮挡')};
$('south').onchange=e=>{model.south=e.target.checked;analyze();notify(model.south?'已计入南侧商办区规划体量':'已排除南侧商办区，其他周边建筑仍参与计算')};
$('zoomin').onclick=()=>zoom(1.24);$('zoomout').onclick=()=>zoom(1/1.24);
$('facade').onclick=()=>detail('whole');
for(const id of ['whole','cornice','windowView'])$(id).onclick=()=>detail(id);
$('relief').onchange=e=>{S.relief.enabled=e.target.checked;fields();analyze();notify(S.relief.enabled?'已计入立面细部估算遮挡':'窗点计算已忽略立面细部，外观保留')};
$('reset').onclick=()=>eye?enterEye(eye.kind,eye.stop):view.solo?detail(preset):reset();
$('compass').onclick=()=>{if(!eye){const az=-S.axis*DEG;return fly(!view.solo&&view.scale<baseScale*1.15?defaultCam(view.plan,az):{az})}eye.yaw=eye.kind==='window'?Math.PI:S.axis*DEG;render()};
$('plan').onclick=()=>reset(true);$('persp').onclick=()=>{
 if(eye){leaveEye();toggle($('persp'),true);stage.classList.remove('flat','solo');$('hint').innerHTML='<i>'+icon('mouse')+'</i>左键旋转 · 右键平移 · 滚轮缩放';render();return}
 const resume=view.solo&&saved&&!saved.plan&&saved.w===view.w&&saved.h===view.h;
 reset(false);
 if(resume){cancelMove();Object.assign(view,saved);render()}
};
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}
 catch{notify('浏览器不支持全屏，可使用浏览器的放大功能。')}
};
document.addEventListener('fullscreenchange',()=>{
 $('fullscreen').innerHTML='<i>'+icon(document.fullscreenElement?'collapse':'expand')+'</i>';
 $('fullscreen').title=document.fullscreenElement?'退出全屏':'全屏'
});
$('compare').onclick=compare;$('info').onclick=about;$('save').onclick=save;
$('locate').onclick=locate;$('play').onclick=play;
$('time').oninput=e=>{stop();timeChange(+e.target.value)};
$('timeInput').onchange=e=>{if(e.target.value){stop();const [h,m]=e.target.value.split(':').map(Number);timeChange(h*60+m)}};
function showPicker(el){
 try{if(el.showPicker){el.showPicker();return}}catch{}
 el.focus();el.style.pointerEvents='auto';el.style.opacity=1;el.style.background='white';
 el.onblur=()=>{el.style.pointerEvents='none';el.style.opacity=0}
}
$('timeLabel').onclick=e=>{if(e.target!==$('timeInput')){e.preventDefault();stop();showPicker($('timeInput'))}};
$('dateOpen').onclick=()=>showPicker($('date'));
$('date').onchange=e=>{if(e.target.value)dateChange(e.target.value)};
$('today').onclick=()=>dateChange(beijing());
function adjDate(s){dateChange(new Date(Date.parse(model.date+'T12:00:00Z')+s*86400000).toISOString().slice(0,10))}
$('prev').onclick=()=>adjDate(-1);$('next').onclick=()=>adjDate(1);
$('seasons').querySelectorAll('button').forEach(el=>el.onclick=()=>dateChange(termDate(+model.date.slice(0,4),+el.dataset.term)));
$('building').onchange=e=>choose(e.target.value,true);
$('floor').onchange=e=>{model.floor=+e.target.value;fields();analyze()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if((view.solo||eye)&&!$('modal').open&&$('layerMenu').hidden)$('persp').click();closeMenus()}
 if($('modal').open||e.target.matches('select,input,button,a'))return;
 if(e.code==='Space'){e.preventDefault();play()}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();stop();timeChange(model.minutes+(e.code==='ArrowLeft'?-5:5))}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function dialog(title,html){
 stop();$('dialogTitle').textContent=title;$('modalbody').innerHTML=html;
 $('modal').showModal();$('modal').scrollTop=0;
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')&&(e.clientX<$('modal').getBoundingClientRect().left||e.clientX>$('modal').getBoundingClientRect().right||e.clientY<$('modal').getBoundingClientRect().top||e.clientY>$('modal').getBoundingClientRect().bottom))$('modal').close()};
function compare(){
 const b=current();
 dialog('逐层日照对比','<div class="compTop"><b>'+b.name+' · '+model.date+' · '+sampleName()+'</b><select aria-label="对比户位" id="compUnit"></select></div><div class="compareList" id="compareList"></div><p class="muted">条形长度表示累计直射时长，满格为日出至日落。点选任意一层即可查看直射时段。'+(b.pent?'顶层南窗沿用标准层位置。':'')+'</p>');
 tagUnit(b).forEach((label,i)=>$('compUnit').add(new Option(label+' ▾',i)));
 $('compUnit').value=model.unit;
 const refresh=()=>{
   const u=+$('compUnit').value;
   const sample=model.sample>=v9Bays(b,u).length?-1:model.sample;
   document.querySelector('.compTop b').textContent=b.name+' · '+model.date+' · '+sampleName(sample);
   $('compareList').replaceChildren();
   for(let f=b.n;f>=1;f--){
     const stat=Solar.analyze(v9Point(b,f,u,sample),model.date,bs,1,S.lat,S.lon);
     const el=document.createElement('button');el.className='floorRow'+(model.floor===f?' current':'');
     el.innerHTML='<span>'+f+' 层</span><em><b style="width:'+pct(stat.hours/(day.sunset-day.sunrise))+'"></b></em><strong>'+spanText(stat.hours)+'</strong>';
     el.title='窗心高约 '+(S.point(b,f,u).z-b.base).toFixed(2)+' m · '+(stat.intervals.map(rangeText).join('、')||'全天无直射');
     el.onclick=()=>{model.floor=f;model.unit=u;model.sample=sample;fields();analyze();$('modal').close()};$('compareList').append(el)
   }
 };$('compUnit').onchange=refresh;refresh()
}
// MODEL_DETAILS
function save(){
 stop();draw();
 const out=document.createElement('canvas'),g=out.getContext('2d'),b=current();
 const ratio=Math.max(1.5,Math.min(3,2020/view.w));
  const w=view.w,h=view.h,space=(w<615?192:133)+22;
 out.width=Math.round(w*ratio);out.height=Math.round((h+space)*ratio);g.scale(ratio,ratio);
 g.fillStyle='#fff';g.fillRect(0,0,w,h+space);g.drawImage(canvas,0,0,w,h);
 function txt(text,x,y,size,color='#24303c',weight=500,align='left'){
    g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';g.fillStyle=color;g.textAlign=align;g.fillText(text,x,y,align==='left'?w-2*pad:w)
 }
 for(const {x,y,b,sel} of legend){
    const r=w<610?11:15;g.fillStyle=sel?'#f8901b':'#fffffff5';
    g.beginPath();g.roundRect(x-r,y-20,r*2,20,5);g.fill();
    txt(b.no+'#',x,y-6,w<610?10:12,sel?'#ffffff':'#26384a',700,'center')
 }
 if(!$('marker').hidden){
   g.beginPath();g.arc(curMarker[0],curMarker[1],5,0,Math.PI*2);g.fillStyle=status.lit?'#ff890c':'#445976';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()
 }
 g.save();g.translate(w-39,42);g.rotate(eye?S.axis*DEG-eye.yaw:Math.atan2(Math.sin(S.axis*DEG+view.az),Math.cos(S.axis*DEG+view.az)*Math.sin(view.el)));
 g.beginPath();g.arc(0,0,27,0,Math.PI*2);g.fillStyle='#ffffffeb';g.fill();
 txt('N',0,-11,11,'#435161',700,'center');g.fillStyle='#dd5535';g.beginPath();g.moveTo(0,-8);g.lineTo(6,11);g.lineTo(0,7);g.lineTo(-6,11);g.fill();g.restore();
 const small=w<615,pad=small?15:26,intervals=result.intervals.map(p=>rangeText(p).replace(' – ','–')).join('  ')||'无直射';
 const location=b.name+' '+model.floor+' 层 '+unitLabel(b,model.unit,model.floor)+(model.sample<0?'':' '+sampleName());
 txt('中建·云境  |  '+(view.solo?'立面示意':(eye?.kind==='window'?'窗外示意':eye?'漫游示意':'日照模拟')+(fallback?'':' · '+v9SeasonName[seasonNow()])),pad,h+31,small?15:19,'#263543',700);
 txt(model.date+'  '+tm(model.minutes)+' 北京时间',small?pad:w-pad,h+(small?56:32),14,'#54606c',550,small?'left':'right');
 txt(location+' · 直射 '+spanText(result.hours),pad,h+(small?84:64),small?13:16,'#9c580e',650);
 let line='直射时段  '+intervals;
 const max=small?42:Math.floor(w/7.5);
 txt(line.slice(0,max),pad,h+(small?109:89),small?12:13);
 if(line.length>max)txt(line.slice(max),pad,h+(small?129:106),12);
 txt('朝南 · 楼高 '+b.h+' m · 窗心距本楼地面约 '+(pt().z-b.grade).toFixed(2)+' m',pad,h+space-35,12,'#516779');
 txt((model.context?(model.south?'含周边和南侧商办':'含周边，去南侧商办'):'仅小区内部建筑')+' · 出檐 '+S.eaves.depth+'m · 细部'+(S.relief.enabled?'开':'关')+' · 窗点估算',pad,h+space-15,12,'#78838a');
 const link=document.createElement('a');link.download='中建云境_'+location.replace(/ /g,'')+'_'+model.date+'_'+tm(model.minutes).replace(':','')+'.png';
 out.toBlob(blob=>{
  if(!blob)return notify('当前浏览器无法保存图片');
  const url=URL.createObjectURL(blob);link.href=url;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)
 },'image/png')
}
// In the original UI closure, injected after the event helpers and before initial layout.
let eye=null,returnView=null,lastGarden='south',moveFrame=0,lastMove=0;
const heldV9=new Set(), padV9=Array.from(document.querySelectorAll('[data-move]'));
const presetsV9=yunjingGardenPoses();
const seasonControl=$('landscapeSeason');
const seasonNow=()=>seasonControl.value==='auto'?v9Seasons(model.date):seasonControl.value;
const sampleName=(s=model.sample)=>s<0?'户位中点':'窗带 '+(s+1);
function renewSample(){
  const choices=v9Bays(current(),model.unit);
  if(model.sample>=choices.length)model.sample=-1;
  const el=$('sampleV9');
  el.replaceChildren(new Option('户位中点 · 默认','-1'));
  choices.forEach((a,i)=>{
    const loc=i===0?' · 最西':i===choices.length-1?' · 最东':'';
    el.add(new Option(sampleName(i)+loc,String(i)));
  });
  el.value=String(model.sample);
  $('v9note').textContent=model.sample<0?'南窗位置、户序和面积为估算，仅供参考':'按模型窗带中心估算，实际窗位待核';
}
$('sampleV9').onchange=e=>{model.sample=Number(e.target.value);fields();analyze()};
seasonControl.onchange=()=>{render();notify(seasonControl.value==='auto'?'园林随模拟日期换季':'景观已切换为'+v9SeasonName[seasonNow()]+'，日照仍按所选日期计算')};
function updateSeason(){
  const label='随日期 · '+v9SeasonName[v9Seasons(model.date)];
  if(seasonControl.options[0].textContent!==label)seasonControl.options[0].textContent=label;
}
function setEyeButtons(){
  const walk=eye?.kind==='walk',win=eye?.kind==='window',moving=walk&&eye.stop!=='aerial';
  stage.classList.toggle('eye',!!eye);stage.classList.toggle('walking',moving);
  $('walkBar').hidden=!walk;$('walkKeys').hidden=!moving;$('eyeCaption').hidden=!win;
  toggle($('walk'),walk);toggle($('outlook'),win);
  $('compass').setAttribute('aria-label',win?'回到主立面窗景':'朝向正北');
  if(!eye)return;
  for(const key of ['persp','plan','facade'])toggle($(key),false);
  $('detailBar').hidden=true;
  stage.classList.remove('solo','flat');
  $('walkBar').querySelectorAll('button').forEach(el=>toggle(el,el.dataset.stop===eye.stop));
  const hint=moving?'拖动环视 · WASD 移动':win?'拖动环视 · 滚轮变焦':'拖动转向 · 滚轮变焦';
  $('hint').innerHTML='<i>'+icon('mouse')+'</i>'+hint;
  if(win)$('eyeCaption').textContent=current().name.replace(/ /g,'')+' · '+model.floor+'层 '+unitLabel(current(),model.unit,model.floor)+' · '+sampleName();
}
function homePose(){
  const b=current(),p=pt();
  let best=null;
  for(const front of [17,14,11,8,6,4,2.7,1.6])for(const lateral of [0,-1.4,1.4,-3,3,-5,5]){
    const x=p.x+lateral,y=b.front-front,h=engine.surface(x,y);
    if(y<Math.min(...S.plots[0].map(v=>v[1]))||S.blocks.some(v=>v.id!==b.id && Math.abs(v.x-x)<v.w/2+.4 && v.y+v.d/2>=y&&v.y-v.d/2<b.front))continue;
    if(h===null)continue;
    best=[[x,y,h+1.64],[p.x,b.front,h+Math.min(16,1.64+front*.72)],65];
    return best;
  }

  return null;
}
function enterEye(kind,stop='south',keepAngles=false){
  if(fallback)return;
  let pose;
  if(kind==='window'){
    const p=pt(),b=S.sectionAt(current(),model.floor);
    const local=b.bays.find(a=>a.i===model.unit&&Math.abs(a.px-p.x)<a.width/2+.0001);
    const face=Math.min(p.y,b.front-(local?.depth||0));
    const offset=clamp((p.z-b.base)*.014+.07,.075,.59);
    pose=[[p.x,face-.105,p.z],[p.x,face-15.105,p.z-15*offset],61];
  }else{
    pose=stop==='home'?homePose():presetsV9[stop];
    if(!pose){notify('这栋楼南侧可站立的位置有限，已切换到窗外视角');return enterEye('window')}
    lastGarden=stop;
  }
  cancelMove();closeMenus();endWalkV9();
  if(!eye){
    returnView=view.solo&&saved?{...saved}:{...view};
    if(returnView.solo||returnView.plan)returnView=null;
  }
  view.solo=false;view.plan=false;
  const [[x,y,z],[tx,ty,tz],fov]=pose;
  eye={kind,stop:kind==='window'?'window':stop,x,y,z,fov:keepAngles&&eye?eye.fov:fov,
    yaw:keepAngles&&eye?eye.yaw:Math.atan2(tx-x,ty-y),
    pitch:keepAngles&&eye?eye.pitch:Math.atan2(tz-z,Math.hypot(tx-x,ty-y))};
  setEyeButtons();render();
}
function refreshEye(){
  if(eye?.kind==='window')enterEye('window','south',true);
  else if(eye?.stop==='home')enterEye('walk','home');
}
function leaveEye(){
  if(!eye)return;
  endWalkV9();eye=null;setEyeButtons();
  if(returnView&&returnView.w===view.w&&returnView.h===view.h)Object.assign(view,returnView);
  else Object.assign(view,defaultCam(false),{cz:0,plan:false,solo:false});
  returnView=null;
}
function turnEye(dx,dy){
  const f=eye.fov*DEG/Math.max(260,view.h);
  eye.yaw-=dx*f*1.12;
  if(eye.kind==='window')eye.yaw=clamp(eye.yaw,Math.PI*.53,Math.PI*1.47);
  eye.pitch=clamp(eye.pitch+dy*f,-1.49,1.47);
  render();
}
function advanceV9(forward,right){
  const c=Math.cos(eye.yaw),s=Math.sin(eye.yaw);
  const dx=s*forward+c*right,dy=c*forward-s*right;
  const move=(x,y)=>{
    const h=engine.surface(x,y);
    if(h===null||Math.abs(h+1.64-eye.z)>.58)return false;
    eye.x=x;eye.y=y;eye.z=h+1.64;
    return true;
  };
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.094));
  for(let k=0;k<steps;k++){
    if(!move(eye.x+dx/steps,eye.y+dy/steps)){
      if(dx)move(eye.x+dx/steps,eye.y);
      if(dy)move(eye.x,eye.y+dy/steps);
    }
  }
  render();
}
function stepV9(now){
  moveFrame=0;
  if(!heldV9.size||eye?.kind!=='walk'||eye.stop==='aerial')return;
  const f=Number(heldV9.has('KeyW'))-Number(heldV9.has('KeyS'));
  const r=Number(heldV9.has('KeyD'))-Number(heldV9.has('KeyA'));
  const travel=clamp(now-lastMove,0,135)*.00355/Math.max(1,Math.hypot(f,r));
  lastMove=now;
  if(f||r)advanceV9(f*travel,r*travel);
  moveFrame=requestAnimationFrame(stepV9);
}
function holdV9(code,down){
  if(down){
    if(heldV9.has(code))return;
    heldV9.add(code);
    if(!moveFrame){
      lastMove=performance.now();
      advanceV9(code==='KeyW'?.31:code==='KeyS'?-.31:0,code==='KeyD'?.31:code==='KeyA'?-.31:0);
      moveFrame=requestAnimationFrame(stepV9);
    }
  }else heldV9.delete(code);
  padV9.forEach(el=>el.classList.toggle('active',heldV9.has(el.dataset.move)));
}
function endWalkV9(){
  cancelAnimationFrame(moveFrame);moveFrame=0;heldV9.clear();
  padV9.forEach(el=>el.classList.remove('active'));
}
for(const el of padV9){
  const code=el.dataset.move;
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);holdV9(code,true)};
  el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>holdV9(code,false);
  el.onclick=e=>{if(!e.detail){holdV9(code,true);holdV9(code,false)}};
}
window.addEventListener('blur',endWalkV9);
document.addEventListener('visibilitychange',endWalkV9);
document.addEventListener('keydown',e=>{
  if(eye?.kind!=='walk'||eye.stop==='aerial'||$('modal').open||e.target.matches('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!['KeyW','KeyS','KeyA','KeyD'].includes(e.code))return;
  e.preventDefault();holdV9(e.code,true);
});
document.addEventListener('keyup',e=>{if(heldV9.has(e.code))holdV9(e.code,false)});
$('walk').onclick=()=>enterEye('walk',lastGarden);
$('outlook').onclick=()=>enterEye('window');
$('walkBar').querySelectorAll('button').forEach(el=>el.onclick=()=>enterEye('walk',el.dataset.stop));
if(fallback){
  stage.classList.add('compat');
  $('walk').hidden=$('outlook').hidden=true;
}

makeSelectors();fields();resize();dateChange(model.date);
if(!fallback&&location.hash==='#garden')enterEye('walk','south');
if(!fallback&&location.hash==='#window')enterEye('window');
new ResizeObserver(resize).observe(stage);
requestAnimationFrame(()=>{$('loading').hidden=true});
})();
