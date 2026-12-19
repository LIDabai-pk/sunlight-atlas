'use strict';
// Coordinates from NY-030 south lots 01 and 02, in V10 metres east/north/up.
// h=-7.83 appears on 01. No section was found for the sports club on 02.
// The stairs, facade bays, water edges and bridge are interpretive, not surveyed.
const clubs=[
 {name:'星宸',x:-110.36,y:38.7,w:17.6,d:23.8,depth:7.83,n:46,start:11.9,run:17.2},
 {name:'骏宸',x:46.8,y:-24.5,w:16.2,d:22.2,depth:6,n:36,start:7.15,run:13.5,bridge:true}
];
function clubGrade(c,x,y){
 const W=c.w/2,D=c.d/2,u=x-c.x,v=y-c.y;
 if(Math.abs(u)>W+.19||Math.abs(v)>D+.19)return;
 const sx=W-1.65;
 if(c.bridge&&v>=c.start+.05&&v<c.start+2.25)return 0;
 if(v>=c.start-.08&&Math.abs(u-sx)<1.08)return 0;

 if(v>=c.start-c.run&&v<=c.start){
   if(Math.abs(u-sx)<1.08)return -clubStep(c,c.start-v)*c.depth/c.n;
   if(Math.abs(u-sx)<1.41)return null;
 }
 if(Math.abs(u)>W-.34||Math.abs(v)>D-.34)return null;
 if(c.bridge&&v>c.start-.2&&v<c.start+2.45)return null;
 if(u<-W+2.85||v>D-1.15||v< -D+1.1)return null;
 if(c.bridge){
   if(((u+1.65)/2.25)**2+((v+.85)/2.22)**2<1||u<-W+4.2&&v>-6&&v<4)return null;
 }else if(Math.abs(u-1.1)<2.04&&Math.abs(v+.35)<2.12)return null;
 return -c.depth
}
function clubStep(c,dist){
 const r=c.n/2,step=(c.run-1.35)/c.n;
 if(dist<=0)return 0;
 if(dist>=c.run)return c.n;
 if(dist<=r*step+1.35)return Math.min(r,Math.ceil(dist/step));
 return Math.min(c.n,Math.ceil((dist-1.35)/step))
}
function clubGround(T,L){
 const a=L*.5,s=new T.Shape();
 s.moveTo(-a,-a);s.lineTo(-a,a);s.lineTo(a,a);s.lineTo(a,-a);s.closePath();
 for(const {x,y,w,d} of GC_CLUBS){
   const p=new T.Path(),r=w/2,t=d/2;
   p.moveTo(x-r,y-t);p.lineTo(x+r,y-t);p.lineTo(x+r,y+t);p.lineTo(x-r,y+t);p.closePath();s.holes.push(p);
 }
 const g=new T.ShapeGeometry(s),pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/L,.5+pos.getY(i)/L);
 return g
}
function buildClubs(){
 const clear=new T.MeshPhongMaterial({color:0x8dada9,transparent:true,opacity:.235,shininess:65,depthWrite:false,side:T.DoubleSide});
 const glass=new T.InstancedMesh(block,clear,260);let gi=0;
 for(const c of GC_CLUBS){
  const {x,y,w,d,depth:H,n,start,run,bridge}=c,W=w/2,D=d/2,h=-H,sx=W-1.65;
  const brass=0xb89157,wood=bridge?0x845337:0x704938,ink=0x302e30,light=0xffdfa1;
  function B(a,b,z,dx,dy,dz,col,k='club'){box(x+a,y+b,z,dx,dy,dz,col,k)}
  function pane(a,b,z,dx,dy,dz){
   temp.position.set(x+a,z+dz*.5,-y-b);temp.scale.set(dx,dz,dy);temp.rotation.set(0,0,0);
   temp.updateMatrix();glass.setMatrixAt(gi++,temp.matrix)
  }
  function line(a,b,r,t,key='clubRod'){beam([x+a[0],y+a[1],a[2]],[x+b[0],y+b[1],b[2]],r,t,key)}
  function bal(a,b,X,Y,z=0){
   const len=Math.hypot(a-X,b-Y);if(len<.15)return;
   const cnt=Math.ceil(len/1.85),dx=(X-a)/cnt,dy=(Y-b)/cnt;
   for(let i=0;i<=cnt;i++){
    B(a+dx*i,b+dy*i,z,.06,.06,1.13,ink);
    if(i<cnt)pane(a+dx*(i+.5),b+dy*(i+.5),z+.12,Math.abs(dx)||.027,Math.abs(dy)||.027,.94)
   }
   for(const [el,r,col] of [[.115,.072,ink],[1.08,.085,wood],[1.136,.026,brass]])line([a,b,z+el],[X,Y,z+el],r,col)
  }
  // Paving continues to the stone coping at grade. The lower floor is fully modelled.
  B(0,0,h-.22,w+.08,d+.08,.205,0x615e58);
  for(let i=0;i<22;i++)for(let j=0;j<32;j++){
   const ax=w/22,by=d/32;
   B(-W+(i+.5)*ax,-D+(j+.5)*by,h-.02,ax-.012,by-.012,.022,bridge?[0xc6bca9,0xcfc5ae,0xc4baa9][(j+Math.floor(i/3))%3]:[0xc0b8ad,0xbab1a5,0xb5ada3,0xbcb4ab][(i+Math.round(Math.cos(j*.8)*1.45)+6)%4])
  }
  for(const k of [-1,1]){
   B(k*(W+.69),0,-.09,1.38,d+2.76,.1,0xc2b6a3);
   B(0,k*(D+.69),-.09,w,1.38,.1,0xc2b6a3);
   B(k*(W+.1),0,-.18,.23,d,.23,ink);B(0,k*(D+.1),-.18,w,.23,.23,ink);
   if(bridge){bal(k*W,-D,k*W,start);bal(k*W,start+2.32,k*W,D)}else bal(k*W,-D,k*W,D);
  }
  bal(-W,-D,W,-D);bal(-W,D,bridge?W:sx-1.19,D);
  if(bridge){
    B(0,start+1.16,-.33,w+.6,2.32,.33,wood);
    for(let j=0;j<78;j++)B((j+.5)*w/78-W,start+1.16,-.025,w/78-.012,2.3,.046,j%2?0xaf8055:0x966a4a);
    bal(-W,start+2.32,W,start+2.32);bal(-W,start,sx-1.2,start)
  }
  // Glazing and lintels on three sides, with a shallow lit interior behind the glass.
  for(const side of [-1,1,0]){
   const span=side?w:d,inside=side?D:W;
   const sideBox=(u,v,z,l,m,r,col,key)=>side?B(u,side*(inside+v),z,l,m,r,col,key):B(inside+v,u,z,m,l,r,col,key);
   const bays=side?8:10,m=span/bays;
   sideBox(0,1.09,h-.03,span+.55,2.23,.11,0xa08462);
   sideBox(0,2.18,h,span+4.6,.26,H+.03,0x594736);
   sideBox(0,1.05,-.48,span+.4,2.55,.5,wood);
   for(let j=0;j<bays;j++){
    const u=-span/2+(j+.5)*m;
    sideBox(u,1.99,h+.27,m-.1,.13,H-.74,j%3?0xc9ae8a:0x927053);
    sideBox(u,1.865,h+.7,m*.78,.08,Math.min(3.35,H*.6),j%2?0xf0c987:0xffe5ae,'lamp');
    for(let k=-1;k<2;k++)sideBox(u+k*.4,1.78,h+.55,.027,.08,H-1.09,wood);
    sideBox(u-m/2,0,h,.126,.21,H,ink);
    sideBox(u-m/2,-.11,h,.039,.045,H,brass);
    sideBox(u,1.27,h+.17,m*.75,.66,.64,j%3?0x846249:0x59514a);
    if(side)pane(u,side*D,h,m,.045,H-.45);else pane(W,u,h,.045,m,H-.45);
   }
   for(const [z,r,v,col] of [[h+.16,.14,0,ink],[h+3.4,.095,0,ink],[-1.1,.41,-.32,wood],[-.72,.13,-.38,brass],[-.59,.53,-.31,0x51483f],[-1.14,.041,-.61,light]]){
    sideBox(0,v,z,span,.67,r,col,col===light?'lamp':'club')
   }
   for(let i=0;i<3;i++)sideBox(0,-.668,-.55+i*.16,span,.055,.042,ink)
  }
  // Two flights separated by a full landing. Walking and rendered heights use the same schedule.
  const half=n/2,t=(run-1.35)/n,tall=H/n;
  for(let i=0;i<n;i++){
   const b=start-t*(i+.5)-(i>=half?1.35:0),z=-(i+1)*tall;
   B(sx,b,h,2.42,t+.003,Math.max(.005,z-h),0x988979);
   B(sx,b,z-.055,2.4,t+.018,.06,i%2?0xd1c3b1:0xd9cdbc);
   B(sx,b+t/2,z-.075,2.43,.028,.026,brass,i%4?'club':'lamp');
   for(const k of [-1,1]){
    const a=sx+k*1.22;
    if(i%3===0||i===half-1||i===half||i===n-1)B(a,b,z,.07,.07,1.14,ink);
    if(i%3)B(a,b,z,.034,.034,1.03,wood);
    line([a,b+t/2,z+1.07+tall],[a,b-t/2,z+1.07],.078,brass)
   }
  }
  B(sx,start-t*half-.675,h,2.44,1.353,H*.5,0xc6bcad);
  for(const k of [-1,1])bal(sx+k*1.22,start-half*t,sx+k*1.22,start-half*t-1.35,-H/2);
  // Dark split-stone wall, stepped water, stone basin and a pine in the western rockery.
  B(-W-.16,0,h,.4,d,H+.01,0x393837);
  const pool=bridge?4.06:2.65;
  B(-W+pool/2,0,h+.014,pool,d-1.8,.19,0x406d67);
  B(-W+pool,0,h,.16,d-1.7,.24,0x827867);
  for(let j=0;j<30;j++){
   const b=-D+(j+.5)*d/30;
   for(let u=0;u<6;u++){
    const r=.12+rand()*.29;
    B(-W+r*.5,b,h+u*H/6,r,d/30-.018,H/6-.016,[0x524f49,0x494944,0x565451,0x5d5852][(j+u)%4])
   }
   if(j%6!==0&&j>2&&j<26){
     const z=h+.22+rand()*.14,top=bridge?-2.25:-2.85;
     B(-W+.5,b,top-.14,.78,d/30,.22,0x45504e);
     for(let f=0;f<10;f++){const off=rand()*.05;B(-W+.89+off,b+(f-4.5)*d/300,z,.04,d/300,top-z,[0x9dbdba,0x8ca8a8,0xaacecb,0x91b7b8][(f+j)%4]);if(f%3===1)B(-W+.92+off,b+(f-4.5)*d/300,z+.2,.028,.012,rand()*(top-z-.2),0xd6e4dd)}
     for(let f=0;f<5;f++)puff(x-W+.99+rand()*.26,y+b+rand()*.4,h+.239,.23,.18,.12,0xd5e9dc,'clubFoam',rand())
   }
   if(j%3===0){
    for(let i=0;i<4;i++)puff(x-W+.46+rand()*.55,y+b+rand(),h+.27,.55+rand()*.41,.66,.22+rand()*.9,0x5e5a51,'clubStone',rand(),.21,1,pebble);
    for(let i=0;i<5;i++)puff(x-W+.34,y+b+rand(),.16+rand()*.44,.48,.69,.47,i%2?0x657949:0x435832,'clubPine',rand())
   }
  }
  // West court has a square seat around the tree. East court has a planter in the pond.
  const ax=bridge?-1.65:1.1,ay=bridge?-.85:-.35;
  if(bridge){
    for(let i=0;i<24;i++){
     const a=i*tau/24;
     box(x+ax+1.68*Math.cos(a),y+ay+1.68*Math.sin(a),h,.48,.28,.46,0x756958,'club',a+PI/2);
    }
    B(-W+2.08,0,h+.06,4.18,d-2.1,.16,0x537f79);
  }else{
   B(ax,ay,h,3.52,3.52,.39,0x39352f);
   for(let j=0;j<4;j++)for(let k of [-1,1]){
    B(ax+k*(1.34+j*.114),ay,h+.4,.101,3.52,.08,wood);
    B(ax,ay+k*(1.34+j*.114),h+.4,2.67,.101,.08,wood)
   }
  }
  const base=h+.35;
  line([ax,ay,base],[ax-.19,ay+.11,base+2.52],.229,0x524236);
  for(let j=0;j<15;j++){
   const a=j*2.4,r=1.45-.047*j,bx=ax+r*Math.cos(a),by=ay+r*Math.sin(a),z=base+2.39+j*.177;
   line([ax-.17,ay+.1,base+1.5+j*.065],[bx,by,z],.072,0x574235);
   for(let f=0;f<9;f++)puff(x+bx+rand()-.5,y+by+rand()-.5,z+rand()*.54,.59,.52,.36,bridge?[0xba4b28,0xd37637,0x8a3123][f%3]:[0x698146,0x466038,0x859c56][f%3],'clubPine',rand(),.12);
   puff(x+ax+Math.cos(a)*1.09,y+ay+Math.sin(a)*1.09,base+.31,.52,.49,.39,0x53723b,'clubPine',a)
  }
 }
 glass.count=gi;glass.computeBoundingSphere();register(glass,'clubGlass');glass.castShadow=false;
}
module.exports=function patch(html){
 function sub(a,b){if(!html.includes(a))throw Error('观宸缺失插入点 '+a);html=html.replace(a,()=>b)}
 const defs='const GC_CLUBS='+JSON.stringify(clubs)+';\n'+[clubStep,clubGrade,clubGround].join('\n')+'\n';
 sub('function makeLandscape(',defs+'function makeLandscape(');
 sub('new T.PlaneGeometry(land.L,land.L)','clubGround(T,land.L)');
 sub('new T.PlaneGeometry(4500,4500)','clubGround(T,4500)');
 sub('court(-112,31,24,24);court(45,-13,17,17);','for(const c of GC_CLUBS)court(c.x,c.y,c.w,c.d);');
 sub('pond(42,-21,15,10);','');sub(',[42,-21,15,10]','');
 sub('[55,-22],[96,-44],[41,-29]','[96,-44]');
 sub('return {canvas:g,trees,pavilions,walls,cars,L};','return {canvas:g,trees:trees.filter(t=>!GC_CLUBS.some(c=>Math.abs(t.x-c.x)<c.w/2+2&&Math.abs(t.y-c.y)<c.d/2+2)),pavilions,walls,cars,L};');
 sub('if(garden.blocked(x,y))return null;','for(const c of GC_CLUBS){const z=clubGrade(c,x,y);if(z!==undefined)return z}if(garden.blocked(x,y))return null;');
 sub('// Garden lamps, capstones',buildClubs.toString()+'\n buildClubs();\n // Garden lamps, capstones');
 sub('const presetsV9={', 'const presetsV9={\n xing:[[-107.2,30.18,-6.19],[-114,43,-3.84],70],jun:[[50.1,-33.0,-4.36],[42,-21,-2.5],72],xingUp:[[-103.21,51.65,1.64],[-103.21,32,-6.4],68],junUp:[[53.25,-15.91,1.64],[53.25,-30,-4.45],69],');
 sub('<button data-stop="south">','<button data-stop="xing">一期星宸</button><button data-stop="jun">二期骏宸</button><button data-stop="xingUp">一期梯口</button><button data-stop="junUp">二期梯口</button><button data-stop="south">');
 sub('<span>水院<span class="v9long">','<span>园林<span class="v9long">');
 sub('水院漫游，也可前往所选楼栋的楼下','园林漫游 · 两期下沉会所、水院及楼下');
 sub('</head>','<style>#walkBar{max-width:calc(100% - 180px)}#walkBar .modes{display:flex;flex-wrap:wrap}#walkBar button{white-space:nowrap}#stage #walkBar button[data-stop*="Up"]{color:#836133}#stage #walkBar button.active{color:white}@media(max-width:790px){#walkBar{max-width:calc(100% - 135px)}#stage #walkBar button{padding:0 6px}} #clubNote{font-size:12px;line-height:1.5;color:#5d492e;background:#fff9efed;position:absolute;z-index:3;right:72px;bottom:var(--bf);padding:6px 9px;border-radius:6px;max-width:55%;pointer-events:none}@media(max-width:960px){#clubNote{bottom:calc(var(--bf) + 48px);left:var(--g);right:auto;max-width:85%;font-size:11px;padding:3px 7px}}#stage:has(#clubNote:not([hidden])) .mapnote{display:none}</style></head>');
 sub('<div id="walkBar" hidden>','<div id="clubNote" hidden></div><div id="walkBar" hidden>');
 sub('if(!eye)return;\n  for(const key',"$('clubNote').hidden=!walk||!['xing','jun','xingUp','junUp'].includes(eye.stop); if(!$('clubNote').hidden)$('clubNote').textContent=(eye.stop.startsWith('xing')?'一期星宸 · 图注 −7.83 m':'二期骏宸 · 暂按 −6.0 m 示意')+(eye.stop.endsWith('Up')?' · 向前下楼':' · 会所外庭示意'); if(!eye)return;\n  for(const key");
 sub('“水院漫游”可切换','“园林漫游”可进入一期星宸与二期骏宸会所外庭。选梯口后向前行走下楼。两处庭院按公示图定位，一期图注 h=−7.83 米，二期暂按 −6 米示意。楼梯、水景、会所门窗和灯光均为参考表现，未测绘室内。水院可切换');
 return html
};
module.exports.clubs=clubs;module.exports.grade=clubGrade;

