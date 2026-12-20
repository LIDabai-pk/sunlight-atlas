const city=q('city'),canvas=q('street'),ctx=canvas.getContext('2d',{alpha:false}),tip=q('tip');
const project=(lon,lat)=>[(lon-116.39135)*85.35,(39.90735-lat)*111.2];
let W,H,D,z,base,cx,cy,drawn=false,tiles,minorLoading=false,labels,paintId,saved=false;
const at=(x,y)=>[W/2+(x-cx)*z,H/2+(y-cy)*z], fitPoint=([x,y])=>at(x,y);
function cleanMap(){
  hideTip();q('listing').hidden=true;q('listBtn').setAttribute('aria-expanded','false');
}
const pins=sites.map(site=>{
 const btn=document.createElement('button');
 btn.className='pin';btn.id='pin-'+site.id;btn.setAttribute('aria-label',site.name+'，'+site.area);
 btn.innerHTML='<span class="dot"></span><span class="tag">'+site.short+'</span>';q('spots').append(btn);
 const p={btn,site,pos:project(site.lon,site.lat)};
 btn.onpointerenter=e=>{if(e.pointerType==='mouse'&&!dragging)showTip(p)};
 btn.onpointerleave=hideTip;btn.onfocus=()=>{if(btn.matches(':focus-visible'))showTip(p)};btn.onblur=hideTip;
 btn.onclick=()=>{if(!dragging&&!flight)openSite(p)};
 const li=document.createElement('button');li.className='pick';
 li.innerHTML='<b>'+site.name+'</b><small>'+site.area+'</small>';
 li.onclick=()=>{cleanMap();if(!p.visible)fit();openSite(p)};
 p.li=li;
 return p;
});
// 只调整菜单的阅读顺序，地图标记与原项目保持一一对应。
const rankedPins=[...pins].sort((a,b)=>(a.site.rank||99)-(b.site.rank||99));
q('listing').append(...rankedPins.map(p=>p.li));
const markerById=new Map(pins.map(p=>[p.site.id,p]));
// 先排密集区，再排外围。每个名字从首选的东、西、南、北方向依次试放。
const directions={
 haixu:'wnse',guanxi:'ensw',park:'enws',haiyan:'enws',zhenyun:'wnes',yuhai:'nswe',jiatang:'enws',jingxu:'wesn',
 guanchen:'esnw',hejing:'news',jiuyuan:'ewns',jiushu:'wsne',yunjing:'wsen',xinghuan:'enws',fangcheng:'wens',jinghua:'wsen',zijing:'esnw',runyuan:'enws'
};
Object.assign(directions,{jiahua:'nwes',wangyun:'wnes',yuming:'esnw',beiqing:'nwes',runfu:'eswn',yizhuang:'eswn',yihai:'enws',chenyuan:'enws',wanji:'wsne',yunxi:'eswn',jinghuayao:'wens',ruiwen:'news',jingtang:'wnes',jingrui:'wsne',haichen:'wnse'});
Object.assign(directions,{lijin:'wnes',lizesan:'eswn',yuanzhu:'esnw',oak:'wsne',yuanqi:'swne',jiuyue:'enws',yujing:'wnes',weilai:'wnes',shiguang:'eswn',manyu:'esnw',wenhua:'enws',beixi:'wnse',qingyun:'esnw',cyone:'sens',senyu:'nwse'});
const pinOrder=Object.keys(directions);
const mapPins=[...pins].sort((a,b)=>pinOrder.indexOf(a.site.id)-pinOrder.indexOf(b.site.id));
const searchAxes=Array.from({length:24},(_,j)=>[Math.cos(j*Math.PI/12),Math.sin(j*Math.PI/12)]);
const nameOffsets=[0,-1,1];
let flight,dragging=false;
const normName=s=>s.toLowerCase().replace(/[ ·]/g,'').replace(/[云雲]/g,'澐').replaceAll('万','萬').replaceAll('號','号').replaceAll('叁','三');
const matchSite=(s,v)=>normName(s.name+s.short+s.area+(s.aliases||'')).includes(normName(v));
function updateListing(){
 const key=q('findSite').value;
 let found=0;
 for(const p of rankedPins){
   p.li.hidden=!matchSite(p.site,key);
   if(!p.li.hidden)found++;
 }
 q('listHeading').textContent=(key?'搜索结果':'全部楼盘')+' · '+found;
 q('notFound').hidden=!!found;q('listing').scrollTop=0;
}
q('findSite').oninput=updateListing;
q('findSite').onkeydown=e=>{if(e.key==='Enter')rankedPins.find(p=>!p.li.hidden)?.li.click()};
function showTip(p){
 if(flight||!p.visible)return;
 const distance=Math.hypot(p.x-p.tx,p.y-p.ty);
 if(distance>10){
  const leader=q('leader');leader.hidden=false;
  Object.assign(leader.style,{left:p.tx+'px',top:p.ty+'px',width:distance+'px',transform:'rotate('+Math.atan2(p.y-p.ty,p.x-p.tx)+'rad)'});
 }
 tip.innerHTML='<b>'+p.site.name+'</b><p>'+p.site.area+'　·　进入日照沙盘 ↗</p>';
 tip.hidden=false;
 const w=tip.offsetWidth,h=tip.offsetHeight,tag=p.btn.lastElementChild.getBoundingClientRect(),mapTop=city.getBoundingClientRect().top;
 const left=Math.max(6,Math.min(W-w-6,p.x-w/2));
 const above=Math.min(p.y-25,tag.top-mapTop)-h-10,below=Math.max(p.y+25,tag.bottom-mapTop)+10;
 tip.style.left=left+'px';tip.style.top=Math.max(4,Math.min(H-h-4,above>=6?above:below))+'px';
}
function hideTip(){tip.hidden=true;q('leader').hidden=true}
function openSite(p){
 if(flight)return;
 cleanMap();p.btn.classList.add('going');
 flight=setTimeout(()=>{p.btn.classList.remove('going');flight=0;go('site',p.site.id)},matchMedia('(prefers-reduced-motion:reduce)').matches?90:475);
}
function fit(redraw=true){
 const xs=pins.map(p=>p.pos[0]),ys=pins.map(p=>p.pos[1]);
 cx=(Math.min(...xs)+Math.max(...xs))/2; cy=(Math.min(...ys)+Math.max(...ys))/2;
 base=Math.min((W-2*Math.min(124,W*.115))/(Math.max(...xs)-Math.min(...xs)),(H-2*Math.min(110,H*.145))/(Math.max(...ys)-Math.min(...ys)));
 base=Math.min(620,Math.max(3,base));z=base;saved=false;
 hideTip();if(tiles&&redraw)draw();
}
function sizeMap(){
 const ratio=saved?z/base:1,prior=[cx,cy],was=saved;
 W=city.clientWidth;H=city.clientHeight;if(!W||!H)return;
 D=Math.min(2.5,Math.max(1.25,devicePixelRatio));canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 fit(false);if(was){z=Math.min(620,ratio*base);[cx,cy]=prior;saved=true}
 if(tiles)draw()
}
function repaint(){if(!paintId)paintId=requestAnimationFrame(()=>{paintId=0;if(tiles&&!q('home').hidden)draw(dragging&&touches.size>0)})}
function compile(groups){
 const out={};
 for(const [key,lines] of Object.entries(groups)){
  const region=new Map;
  for(const l of lines){
   const key1=Math.floor(l[0]/2800)*512+Math.floor(l[1]/2800);
   if(!region.has(key1))region.set(key1,{path:new Path2D,x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity});
   const a=region.get(key1);
   for(let i=0;i<l.length;i+=2){
    let x=l[i]*.001,y=l[i+1]*.001;
    if(!i)a.path.moveTo(x,y);else a.path.lineTo(x,y);
    a.x0=Math.min(a.x0,x);a.x1=Math.max(a.x1,x);a.y0=Math.min(a.y0,y);a.y1=Math.max(a.y1,y)
   }
  }
  out[key]=[...region.values()];
 }
 return out;
}
function draw(moving=false){
 ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(W/2-cx*z,H/2-cy*z);ctx.scale(z,z);
 ctx.lineCap='round';ctx.lineJoin='round';
 const rx=W*.5/z,ry=H*.5/z;
 function line(key,width,opacity,color='#090a0b'){
  if(!tiles[key])return;
  ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=width/z;
  for(const a of tiles[key])if(a.x1>=cx-rx&&a.x0<=cx+rx&&a.y1>=cy-ry&&a.y0<=cy+ry){
    if(key==='water')ctx.fill(a.path,'evenodd');else ctx.stroke(a.path);
  }
 }
 line('water',0,1,'#e1e7ea');line('river',Math.max(1.15,.056*z),1,'#dae1e4');line('canal',Math.max(.9,.032*z),1,'#dce2e5');
 const s=Math.min(3.9,Math.pow(z/21,.47)),detail=Math.min(1,Math.max(0,(z-13)/22));
 if(z>13){
   if(!tiles.residential&&!minorLoading){
     minorLoading=true;
     unpack('minor').then(data=>{Object.assign(tiles,compile(data));repaint()})
       .catch(e=>{minorLoading=false;console.warn('支路暂未载入',e)})
   }
   for(const k of ['residential','unclassified'])line(k,.45*s,.06+.16*detail)
 }
 line('tertiary',.56*s,.27+.13*detail);
 line('secondary',.68*s,.46+.07*detail);
 for(const [k,w,a] of [['tertiary',.44,.26],['secondary',.48,.36],['primary',.54,.41],['trunk',.55,.47],['motorway',.64,.54]])line(k+'_link',w*s,a);
 line('primary',.87*s,.64);line('trunk',.98*s,.79);line('motorway',1.15*s,.86);
 for(let i=2;i<=6;i++)line('ring'+i,1.34*s,.83);
 ctx.restore();
 let km=[20,10,5,2,1,.5,.2,.1,.05].find(n=>z*n<Math.min(104,W*.23))||.05;
 const scale=q('scale'),caption=km>=1?km+' 公里':Math.round(km*1000)+' 米';
 scale.firstElementChild.style.width=km*z+'px';
 if(scale.lastElementChild.textContent!==caption)scale.lastElementChild.textContent=caption;
 // 按水平带索引已放置的矩形。候选只检查它覆盖的带，仍按精确边界判断碰撞。
 const band=40,rows=Array.from({length:Math.ceil(H/band)+1},()=>[]);
 function occupy(b){
   const end=Math.min(rows.length-1,Math.floor(b[3]/band));
   for(let i=Math.max(0,Math.floor(b[1]/band));i<=end;i++)rows[i].push(b);
 }
 function rect(x,y,w,h,m=2){return [x-w/2-m,y-h/2-m,x+w/2+m,y+h/2+m]}
 function blocked(a,self){
   if(a[0]<2||a[1]<2||a[2]>W-2||a[3]>H-2)return true;
   const last=Math.floor(a[3]/band);
   for(let i=Math.floor(a[1]/band);i<=last;i++)for(const b of rows[i]){
     if(a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]&&b!==self)return true;
   }
   return false;
 }
 const bounds=city.getBoundingClientRect();
 const controls=[city.querySelector('.mapTools'),city.querySelector('.scale'),q('north')].map(node=>{
   const a=node.getBoundingClientRect();
   return [a.left-bounds.left,a.top-bounds.top,a.right-bounds.left,a.bottom-bounds.top];
 });
 function resetBlocks(){
   for(const row of rows)row.length=0;
   for(const b of controls)occupy(b)
 }
 const small=W<=765,gap=parseFloat(getComputedStyle(q('spots')).getPropertyValue('--gap'));
 const target=pins[0].btn.offsetWidth||parseFloat(getComputedStyle(pins[0].btn).width)||34;
 const edge=target/2+3,spacing=small?target+8:48;
 const clamp=(v,l,r)=>Math.min(r,Math.max(l,v));
 // tx、ty 记录地图上的原始投影位置，仅在屏幕上错开圆点，并用引线标明原址。
 for(const p of pins){
   [p.tx,p.ty]=fitPoint(p.pos);
   p.visible=p.tx>=0&&p.tx<=W&&p.ty>=0&&p.ty<=H;
   if(p.btn.hidden===p.visible)p.btn.hidden=!p.visible;
   if(!moving)p.layout=null;
   if(!p.visible)continue;
   p.x=clamp(p.tx,edge,W-edge);p.y=clamp(p.ty,edge,H-edge);
 }
 // 先批量切换可见性再读取尺寸。手势过程中仅新进入视野的楼盘需要测量。
 const active=mapPins.filter(p=>p.visible);
 for(const p of active)if(!moving||!p.layout){
   p.w=p.btn.lastElementChild.offsetWidth;p.h=p.btn.lastElementChild.offsetHeight;
 }
 // 东小口两项目相邻，缩小时向东西两边各让一半。
 const a=markerById.get('haixu'),b=markerById.get('guanxi');
 if(a?.visible&&b?.visible&&b.x-a.x<spacing){
   a.x=clamp((a.x+b.x-spacing)/2,edge,W-edge-spacing);b.x=a.x+spacing
 }
 // 拖动和双指缩放时始终重投影真实坐标，只复用静止布局的屏幕偏移。
 // 边缘或缩放导致冲突时，先保留圆点，松手后由完整算法重新安排所有名称。
 function movingLayout(){
   resetBlocks();
   const placed=[];
   for(const p of active){
     const old=p.layout;
     let x=old?clamp(p.tx+old.ox,edge,W-edge):p.x;
     let y=old?clamp(p.ty+old.oy,edge,H-edge):p.y;
     let hit=rect(x,y,target,target,1);
     if(blocked(hit)){
       // 少量相邻位置即可应对边界和工具栏，无须对每个候选位置搜索标签。
       outer:for(let d=0;d<=target*6;d+=target+2)for(let j=0;j<(d?12:1);j++){
         const axis=searchAxes[2*j],u=p.x+d*axis[0],v=p.y+d*axis[1],r=rect(u,v,target,target,1);
         if(!blocked(r)){x=u;y=v;hit=r;break outer}
       }
     }
     occupy(hit);placed.push({p,x,y,hit});
   }
   for(const m of placed){
     const {p,x,y,hit}=m,old=p.layout,dirs=directions[p.site.id]||'ewns';
     const k=old?.k||dirs[0];
     m.c={box:hit,k,dx:0,dy:0,compact:true};
     if(old?.compact)continue;
     for(const side of k+dirs.replace(k,'')){
       const dx=old?.k===side?old.dx:0,dy=old?.k===side?old.dy:0;
       const u=x+(side==='w'?-1:side==='e'?1:0)*(gap+p.w/2)+dx;
       const v=y+(side==='n'?-1:side==='s'?1:0)*(gap+p.h/2)+dy;
       const box=rect(u,v,p.w,p.h);
       // 标签本来就贴着自己的圆点，碰撞检测只排除这个圆点。
       if(blocked(box,hit))continue;
       occupy(box);m.c={box,k:side,dx,dy};break;
     }
   }
   return placed;
 }
 // 圆点和名字按一组试放。优先留在原址，其次改变标签朝向，最后才挪动圆点。
 function placement(p,index){
   const {w,h}=p,dirs=directions[p.site.id]||'ewns';
   let score=Infinity,move;
   const limit=W<570?Math.min(59,W*.136):H<430?48:Math.min(108,W*.096,H*.126);
   for(let d=0;d<=limit&&d<score;d+=4)for(let j=0;j<(d?24:1);j++){
     const x=p.x+d*searchAxes[j][0],y=p.y+d*searchAxes[j][1];
     const hit=rect(x,y,target,target,1);
     if(blocked(hit))continue;
     for(let side=0;side<4;side++){
       const k=dirs[side],horiz=k==='e'||k==='w';
       const u=x+(k==='w'?-1:k==='e'?1:0)*(gap+w/2);
       const v=y+(k==='n'?-1:k==='s'?1:0)*(gap+h/2);
       for(const offset of nameOffsets){
         const delta=offset*(horiz?9:Math.min(22,w/2-7));
         const dx=horiz?0:clamp(u+delta,w/2+5,W-w/2-5)-u;
         const dy=horiz?clamp(v+delta,h/2+5,H-h/2-5)-v:0;
         // 水平标签只会上下偏移，竖直标签只会左右偏移。
         let value=d+side*1.1+Math.abs(horiz?dy:dx)*.4;
         if(value>=score)continue;
         const box=rect(u+dx,v+dy,w,h);
         if(blocked(box))continue;
         // 尽可能留出后续标记的原址。
         for(let i=index+1;i<active.length;i++){
           const a=active[i];
           if(a.x>box[0]-13&&a.x<box[2]+13&&a.y>box[1]-13&&a.y<box[3]+13)value+=15;
           if(a.x>hit[0]-8&&a.x<hit[2]+8&&a.y>hit[1]-8&&a.y<hit[3]+8)value+=5;
         }
         if(value<score){score=value;move={p,x,y,hit,c:{box,k,dx,dy},score}}
       }
     }
   }
   // On narrow screens keep each marker local. Reveal crowded names on focus or zoom.

   if(move&&move.score<=limit+7)return move;
   for(let d=0;d<=Math.min(260,move?.score||260);d+=4)for(let j=0;j<(d?24:1);j++){
     const x=p.x+d*searchAxes[j][0],y=p.y+d*searchAxes[j][1],hit=rect(x,y,target,target,1);
     if(!blocked(hit))return {p,x,y,hit,c:{box:hit,k:x<W/2?'e':'w',dx:0,dy:0,compact:true},score:d+limit};
   }
   if(move)return move;
   // 极小的分屏无法容纳所有名称时，仍保留圆点和可点击的楼盘列表。
   const {x,y}=p,k=x<W/2?'e':'w';
   const box=rect(x+(k==='e'?1:-1)*(gap+w/2),y,w,h);
   return {p,x,y,hit:rect(x,y,target,target,1),c:{box,k,dx:0,dy:0},score:1000};
 }
 let best=moving?movingLayout():null,loss=Infinity;
 // 最远的引线过长时，优先安排这个项目，保留总位移及最长引线都较小的一版。
 for(let pass=0;!moving&&pass<(W<600||H<430?4:6);pass++){
   resetBlocks();
   let max=0,total=0,worst;
   const out=[];
   for(const [index,p] of active.entries()){
     const move=placement(p,index);
     occupy(move.hit);occupy(move.c.box);out.push(move);total+=move.score;
     if(move.score>max){max=move.score;worst=p}
   }
   if(total+max*3<loss){best=out;loss=total+max*3}
   if(max<32)break;
   active.unshift(...active.splice(active.indexOf(worst),1));
 }
 if(!moving)resetBlocks();
 for(const {p,x,y,hit,c} of best){
   if(!moving){occupy(hit);occupy(c.box)}
   const {tx,ty}=p;p.x=x;p.y=y;
   if(!moving)p.layout={ox:x-tx,oy:y-ty,k:c.k,dx:c.dx,dy:c.dy,compact:c.compact};
   if(Math.hypot(x-tx,y-ty)>1){
     ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#515962';ctx.lineWidth=1.5;ctx.stroke();
     ctx.beginPath();ctx.arc(tx,ty,2,0,Math.PI*2);ctx.fillStyle='#515962';ctx.fill();
   }
   p.btn.style.left=x+'px';p.btn.style.top=y+'px';
   if(!p.btn.classList.contains(c.k))p.btn.className='pin '+c.k+(p.btn.classList.contains('going')?' going':'');
   p.btn.lastElementChild.style.visibility=c.compact?'hidden':'';
   p.btn.lastElementChild.style.translate=c.dx+'px '+c.dy+'px';
 }

 ctx.lineJoin='round';ctx.textBaseline='middle';ctx.textAlign='center';
 function label(t,lon,lat,f,color,weight,shield=false){
   const [x,y]=fitPoint(project(lon,lat));if(x<0||y<0||x>W||y>H)return;
   ctx.font=weight+' '+f+'px "Microsoft YaHei",sans-serif';
   const w=ctx.measureText(t).width,box=rect(x,y,w+10,f+8,6);if(blocked(box))return;occupy(box);
   if(shield){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-w/2-5,y-f/2-3,w+10,f+6,3);else ctx.rect(x-w/2-5,y-f/2-3,w+10,f+6);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=.9;ctx.strokeStyle='#788289';ctx.stroke()}
   ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y);
 }
 const places=[['天安门',116.39135,39.90735],['海 淀',116.285,39.967],['朝 阳',116.513,39.935],['丰 台',116.286,39.858],['通 州',116.675,39.916],['昌 平',116.29,40.096],['石 景 山',116.18,39.929],['大 兴',116.36,39.735],['西 城',116.351,39.927],['东 城',116.428,39.934],['顺 义',116.646,40.131],['门 头 沟',116.083,39.948],['房 山',116.133,39.745]];
 for(const [i,[name,lon,lat]] of places.entries()){
   if(z<16&&(i===8||i===9))continue;label(name,lon,lat,i===0?13:W<530?12:15,i===0?'#333b43':'#6a7178',i===0?650:600);
 }
 for(const r of labels){
   if(z<27&&((r.ring===3||r.ring===5)&&['西','东'].includes(r.direction)||r.ring===2&&r.direction==='西'))continue;
   if(z>12||r.direction==='北'||r.direction==='东')label(r.name,r.lon,r.lat,10,'#545e64',500,true);
 }
 if(z>22)for(const a of [['奥林匹克公园',116.386,40.008],['颐和园',116.268,39.995],['望京',116.47,39.993],['国贸',116.455,39.908],['北京西站',116.313,39.895],['北京南站',116.372,39.865],['西直门',116.347,39.942],['北七家',116.413,40.107],['天通苑',116.409,40.064],['中关村',116.31,39.981],['亦庄',116.506,39.801],['八通线',116.574,39.907],['九棵树',116.651,39.889],['新宫',116.36,39.813],['清河',116.333,40.032],['东小口',116.372,40.047],['郭公庄',116.296,39.813],['黄庄',116.227,39.901]])label(...a,12,'#646e77',500);
 q('minus').disabled=z<=base*.68+.001;q('plus').disabled=z>=619;drawn=true;
}
function transform(mul,fromX=W/2,fromY=H/2,toX=fromX,toY=fromY){
 hideTip();const prev=z;z=Math.max(.68*base,Math.min(620,z*mul));
 cx=Math.max(-44,Math.min(46,cx+(fromX-W/2)/prev-(toX-W/2)/z));
 cy=Math.max(-38,Math.min(33,cy+(fromY-H/2)/prev-(toY-H/2)/z));
 saved=true;repaint();
}
q('plus').onclick=()=>transform(1.5);q('minus').onclick=()=>transform(1/1.5);
q('homeBtn').onclick=q('fit').onclick=()=>{cleanMap();fit()};
city.addEventListener('wheel',e=>{e.preventDefault();if(!flight)transform(Math.exp(-Math.sign(e.deltaY)*Math.min(.37,Math.abs(e.deltaY)*.0028)),e.clientX,e.clientY-city.offsetTop)},{passive:false});
canvas.ondblclick=e=>transform(1.8,e.offsetX,e.offsetY);
const touches=new Map();
function centroid(){
 const a=[...touches.values()];if(a.length===1)return [...a[0],0];
 return [(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])]
}
city.onpointerdown=e=>{
 if(e.button!==0||flight||e.target.closest('.mapTools,.scale'))return;
 cleanMap();touches.set(e.pointerId,[e.clientX,e.clientY-city.offsetTop]);
 if(!e.target.closest('.pin'))city.setPointerCapture(e.pointerId);
};
city.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 const [x,y,d]=centroid(),px=e.clientX,py=e.clientY-city.offsetTop;
 if(!dragging&&touches.size===1&&Math.hypot(px-x,py-y)<4)return;
 dragging=true;city.classList.add('drag');city.setPointerCapture(e.pointerId);touches.set(e.pointerId,[px,py]);
 const [a,b,m]=centroid();transform(d>0&&m>0?m/d:1,x,y,a,b);
};
city.onpointerup=city.onpointercancel=city.onlostpointercapture=e=>{
 // 在楼盘按钮上起拖时，指针捕获会从子元素转移给地图，此时手势仍在进行。
 if(e.type==='lostpointercapture'&&e.target!==city&&city.hasPointerCapture(e.pointerId))return;
 if(!touches.delete(e.pointerId)||touches.size)return;
 city.classList.remove('drag');
 if(dragging){repaint();setTimeout(()=>{if(!touches.size)dragging=false},0)}
};
q('listBtn').onclick=()=>{
 q('listing').hidden=!q('listing').hidden;
 q('listBtn').setAttribute('aria-expanded',!q('listing').hidden);
 if(!q('listing').hidden){q('findSite').value='';updateListing();if(matchMedia('(pointer:fine)').matches)q('findSite').focus()}
};
q('listing').querySelector('.x').onclick=cleanMap;
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#listing,#listBtn'))cleanMap()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cleanMap()});
window.addEventListener('resize',()=>{if(!q('home').hidden)sizeMap()});
let mapReady;
async function bootMap(){
 if(!mapReady)mapReady=unpack('map').then(data=>{labels=data.labels;tiles=compile(data.groups)});
 await mapReady;sizeMap();
}

