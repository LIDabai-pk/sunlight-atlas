// 621 公示图按 2100 像素宽缩览描绘消防车道与街廓，花园、小径和植物为示意。
// 竖向场地在漫游中统一铺平，西门水院保留图注 47.5 → 41.0 的相对高差。
function yunjingGardenLayout(){
  return {cx:-63.96,cy:2.1,hw:13.2,hd:10.08,bottom:-6.50,deck:-6.31};
}
function yunjingGardenPoses(){
  const {cx:x,cy:y,deck}=yunjingGardenLayout();
  return {
    south:[[x-11.83,y-.59,deck+1.64],[x+7.5,y-.93,-5.58],61],
    lounge:[[x+6.55,y-6.29,deck*2/3+1.64],[x-5,y+3.3,-4.91],67],
    east:[[-10.35,-17.65,1.80],[4.4,-8.2,2.79],64],
    aerial:[[x+23,y-13,27],[x+2,y-1.8,-1.07],65]
  };
}
function makeLandscape(rand){
  const canvas=document.createElement('canvas'),L=620,size=4096,k=size/L;
  canvas.width=canvas.height=size;
  const m=canvas.getContext('2d',{willReadFrequently:true}),TAU=Math.PI*2;
  m.translate(size/2,size/2);m.scale(k,-k);m.lineJoin='round';m.lineCap='round';
  const trees=[],walls=[],cars=[],plot=Site.plots[0],pit=yunjingGardenLayout();
  const pavilions=[[4.4,-8.2],[-41,31.8],[55,-57.3]],lamps=[],rocks=[],ponds=[];
  const choose=a=>a[Math.floor(rand()*a.length)],blocks=Site.sections.concat(Site.amenities);
  function trace(q,closed=false){
    if(typeof q==='string')return new Path2D(q);
    if(q instanceof Path2D)return q;
    const p=new Path2D();q.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
    if(closed)p.closePath();return p;
  }
  function paint(p,color){m.fillStyle=color;m.fill(trace(p,true))}
  function line(q,color,w,dash=[]){m.lineWidth=w;m.strokeStyle=color;m.setLineDash(dash);m.stroke(trace(q));m.setLineDash([])}
  function clip(p,fn){m.save();m.clip(trace(p,true));fn();m.restore()}
  function box(x,y,w,d,c,r=0){
    m.fillStyle=c;
    if(!r){m.fillRect(x-w/2,y-d/2,w,d);return}
    m.beginPath();m.roundRect(x-w/2,y-d/2,w,d,r);m.fill();
  }
  function dot(x,y,r,c,ry=r,a=0){
    m.fillStyle=c;m.beginPath();m.ellipse(x,y,r,ry,a,0,TAU);m.fill();
  }
  function shade(x,y,r,alpha=.3){
    const c=m.createRadialGradient(x,y,0,x,y,r);
    c.addColorStop(0,'rgba(28,49,37,'+alpha+')');c.addColorStop(1,'rgba(41,51,26,0)');
    box(x,y,r*2,r*2,c);
  }
  function street(x,y,s,a=0,r=3.5){
    m.save();m.translate(x,y);m.rotate(a);m.scale(.05,-.05);
    m.textAlign='center';m.textBaseline='middle';m.font='500 '+Math.round(r*20)+'px "Microsoft YaHei",sans-serif';
    m.lineWidth=20;m.strokeStyle='#cbd2d2';m.strokeText(s,0,0);m.fillStyle='#687a7b';m.fillText(s,0,0);m.restore();
  }
  function tree(x,y,r,ext=false,species='',z=0){
    const seed=rand();trees.push({x,y,r,ext,seed,species,z});
    shade(x+.22,y-.33,r*1.53,ext?.21:.31);
    dot(x,y,r*.68,ext?'#a3b99d':'#76945f',r*.61,seed*TAU);
    const c=ext?'#b2c7a9':species==='cherry'?'#d9bba4':species==='maple'?'#c29d68':choiceGreen();
    for(let j=0;j<6;j++){
      const a=j*1.047+seed*TAU;
      dot(x+r*.32*Math.cos(a),y+r*.32*Math.sin(a),r*(.31+.13*rand()),c);
    }
    dot(x-.21*r,y+.24*r,.46*r,'#f0f9be39');
  }
  function choiceGreen(){return choose(['#88a467','#759458','#a3ab66','#72925f','#66875c','#699055'])}
  const pt=(u,v)=>[(u*9933/2100-4915)*.06,(2815-v*9933/2100)*.06];
  const fromPlan=s=>s.replace(/(-?[\d.]+)\s+(-?[\d.]+)/g,(_,u,v)=>pt(+u,+v).join(' '));
  box(0,0,L,L,'#e9ede8');
  for(let a=-300;a<=300;a+=20){
    line([[a,-310],[a,310]],'#dfe6e2',.11);
    line([[-310,a],[310,a]],'#dfe6e2',.11);
  }
  // Four boundary streets, north-side skew, southern connection and school grounds.
  const north=x=>114.59-.106*x;
  const roads=[
    [[-317,north(-317)],[317,north(317)],19], [[-317,-233],[317,-233],18.4],
    [[-122.2,-310],[-122.2,310],18.6],[[122,-310],[122,310],18.6],
    [[-107,-117],[107,-117],8.9], [[-310,7],[-122.2,7],12]
  ];
  box(165,58,53,97,'#cbdcb9',5);
  box(165,55,43,80,'#d0b6a5',21);
  for(let j=0;j<5;j++) {
    m.beginPath();m.roundRect(144+j,16+j,42-2*j,78-2*j,21-j);
    m.strokeStyle='#eee1d7';m.lineWidth=.135;m.stroke();
  }
  box(165,55,31,66,'#b8d4ad',15);
  box(165,55,25,41,'#edf3dd');box(165,55,24.54,40.54,'#abcf9d');
  line([[152.7,55],[177.3,55]],'#e4efd0',.18);
  for(const [a,b,w] of roads){line([a,b],'#cdd3cb',w+9);line([a,b],'#e0e2d7',w+8)}
  for(const [a,b,w] of roads)line([a,b],'#b1bcba',w+.65);
  for(const [a,b,w] of roads)line([a,b],'#cbd2d2',w);
  for(const [a,b,w] of roads){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const place=(u,v)=>[a[0]+Math.cos(angle)*u-Math.sin(angle)*v,a[1]+Math.sin(angle)*u+Math.cos(angle)*v];
    const clear=(x,y,g)=>angle>1?[north(x),-233,-117,...(x<0?[7]:[])].every(t=>Math.abs(y-t)>g):Math.abs(Math.abs(x)-122)>g;
    for(const s of [-1,1]){
      line([place(0,w*.44*s),place(len,w*.44*s)],'#f5f4eb',.17);
      line([place(0,w*.464*s),place(len,w*.464*s)],'#b0b9b6',.47);
      if(w>16)line([place(0,w*.225*s),place(len,w*.225*s)],'#f6f5eb',.19,[3.5,5]);
      if(w>16)line([place(0,.19*s),place(len,.19*s)],'#e6d7a5',.16);
      for(let j=7;j<len;j+=8.6){
        const [x,y]=place(j,s*(w/2+1.9));
        if(!clear(x,y,15)||Math.abs(x)>168||y>155||y<-145)continue;
        if((Math.abs(x)<12&&y<0)||(x<-98&&[45,0,-78,-50].some(z=>Math.abs(y-z)<9))||
           (x>91&&[49,-34].some(z=>Math.abs(y-z)<7)))continue;
        tree(x,y,1.27+rand()*.69,true);
      }
    }
    if(w<16)line([a,b],'#f6f5eb',.20,[3,4]);
    for(let t=8+rand()*14;t<len;t+=26+rand()*13){
      const dir=rand()>.5?1:-1,[x,y]=place(t,w*(w>16?.33:.22)*dir);
      if(!clear(x,y,18)||Math.abs(x)>194||y<-192||y>158||(angle<1&&Math.abs(x)<36)||(angle>1&&Math.abs(y)<27))continue;
      cars.push([x,y,angle+(dir>0?Math.PI:0)]);
    }
  }
  function cross(x,y,a,w){
    m.save();m.translate(x,y);m.rotate(a);
    for(let i=.6-w/2;i<w/2;i+=1.22)box(0,i,3.8,.55,'#f2f2e9');m.restore();
  }
  for(const x of [-122.2,122])for(const y of [north(x),-117,-233]){
    const w=y===-117?8.9:18.6;
    if(y!==-117)box(x,y,18.9,20.4,'#cbd2d2');
    for(const s of [-1,1]){
      if(y!==-117)cross(x+15*s,y+(y>0?-1.59*s:0),y>0?-.105:0,w);
      cross(x,y+s*(w/2+4.5),1.57,17);
    }
  }
  street(0,north(0),'郭 公 庄 北 街',-.105,3.85);
  street(-122.2,-15,'幸 福 家 园 西 路',1.57,3.8);street(122,0,'幸 福 家 园 东 路',1.57,3.8);
  street(0,-233,'郭 公 庄 中 街',0,4.02);
  function lane(s){
    const p=trace(fromPlan(s));
    for(const [w,c] of [[6.58,'#839970'],[6.08,'#f1eddb'],[5.6,'#c6c0b1'],[5.2,'#ded9cc']])line(p,c,w);
    line(p,'#f2efe352',4.85,[.75,.20]);
  }
  function path(s,w=2.32){
    const p=trace(s);
    line(p,'#89996a',w+.62);line(p,'#f2e9d7',w+.39);line(p,'#c1b294',w+.11);
    line(p,'#f1e7ce',w-.09,[.65,.086]);
  }
  function plaza(x,y,w,d,r=1,tile=1.24){
    box(x,y,w+.42,d+.42,'#a79e85',r);box(x,y,w,d,'#ede9da',r);
    box(x,y,w-.58,d-.58,'#d7cfbc',r*.94);
    for(let j=1;j<w/tile;j++)box(x-w/2+j*tile,y,.048,d-.52-r,'#c4bca9');
    for(let j=1;j<d/tile;j++)box(x,y-d/2+j*tile,w-.52-r,.05,'#c6bda9');
  }
  function pond(d,x,y,w,h){
    const p=trace(d);
    ponds.push(p);line(p,'#788d61',3.16);line(p,'#b4b584',2.3);line(p,'#c9b796',1.26);line(p,'#f5ebda',.84);
    const g=m.createLinearGradient(x,y,x+w,y+h);
    ['#497677','#79a99f','#679fa0','#53827c'].forEach((s,i)=>g.addColorStop(i/3,s));
    paint(p,g);
    clip(p,()=>{
      line(p,'#334e5188',.94);line(p,'#c4e1ce',.39);
      for(let i=0;i<w*h*.61;i++){
        dot(x+rand()*w,y+rand()*h,.2+rand()*.86,choose(['#d5f7cc40','#386c6628','#def6ef35']),.052+rand()*.057,-.12);
      }
    });
  }
  const inPath=(p,x,y)=>m.isPointInPath(p,size/2+k*x,size/2-k*y);
  function isWater(x,y){return ponds.some(p=>inPath(p,x,y))}
  const fence=trace(plot,true);
  for(let i=0;i<plot.length;i++){
    const a=plot[i],b=plot[(i+1)%plot.length],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)*2);
    const at=t=>[a[0]+dx*t,a[1]+dy*t];let start=null;
    for(let j=0;j<n;j++){
      const [x,y]=at((j+.5)/n);
      const opening=(y<-102&&Math.abs(x)<12.8)||(x>100&&[53,-34].some(q=>Math.abs(y-q)<4.8))||
        (x<-100&&(Math.abs(y)<15||[45,-37,-79].some(q=>Math.abs(y-q)<4.5)));
      if(!opening&&start===null)start=at(j/n);
      if((opening||j===n-1)&&start){walls.push([start,at((opening?j:j+1)/n)]);start=null}
    }
  }
  paint(fence,'#abc28b');line(fence,'#ececdf',1.92);
  clip(fence,()=>{
    for(let i=0;i<5200;i++){
      const x=rand()*216-108,y=rand()*226-113;
      dot(x,y,.3+rand()*4,choose(['#e9f3ab30','#779f7229','#d3d98824','#79974323']),rand()*2.8+.45,rand()*TAU);
    }
    line(fence,'#739460',4.15);line(fence,'#a1b875',1.55);
    lane('M660 437 L704 437 Q726 437 737 407 L768 331 Q783 289 763 265 Q742 228 695 250');
    lane('M760 349 Q772 320 797 320 L922 320 Q953 320 963 341 Q980 342 1002 342 L1096 342 C1128 342 1133 309 1161 309 L1302 309 Q1343 309 1343 359 Q1343 412 1406 412');
    lane('M1008 342 Q970 342 970 393 L970 455 Q970 501 1020 501 L1129 501 L1129 468 L1091 468');
    lane('M1343 364 Q1343 409 1320 425 Q1297 443 1297 477 L1297 569 Q1297 609 1256 609 L1158 609');
    lane('M1255 609 Q1348 609 1348 654 L1348 681 Q1348 717 1317 734 Q1308 740 1308 769 L1308 845 Q1308 889 1263 889 L1228 889 Q1179 889 1179 837 L1179 815 Q1179 768 1136 768 L963 768 Q906 768 906 812 L906 849 Q906 890 858 890 L704 890 Q675 890 657 872');
    lane('M1348 673 Q1348 707 1407 707');
    lane('M1308 837 Q1308 888 1353 888 L1407 888');
    lane('M668 724 L722 724 Q757 724 779 737 L847 737 Q906 737 906 797');
    lane('M840 890 L894 890 C936 890 929 943 985 943 L1012 943 Q1039 943 1039 969');
    for(const [x,y,w,d] of [[-94,-.3,27,19.2],[0,-104,27,13],[-55,89,19,5.1],[26,28,20,5.4],[49,-4.2,32,5.2],[-45,-40,34,5.8],[2,-49,56,5.6],[-37,-84,32,5.6],[53,-83.3,38,5.6]])plaza(x,y,w,d);
    // Loop of fine-grained footpaths connecting all four gardens.
    for(const s of [
      'M-94 70 Q-87 63 -78 59 Q-72 54 -72 42 Q-72 30 -59 24 L-44 20 Q-37 18 -36 12 Q-34 4 -20 2',
      'M-76 15 C-78 24 -63 32 -52 34 Q-30 38 -28 54',
      'M-75 45 Q-66 38 -52 44 C-38 48 -43 29 -27 24 Q-11 20 -11 3',
      'M-74 16 L-45 16 Q-39 16 -39 7 L-39 -6 Q-39 -12 -45 -12 L-74 -12',
      'M-51 4 Q-42 4 -41 2 C-33 -6 -26 -2 -18 -4 Q-14 -4 -12 -9 Q-10 -13 -10 -18',
      'M-46 -13 Q-33 -13 -31 -10 Q-24 -3 -14 -8 C-6 -12 -3 -24 -10 -30 Q-16 -35 -29 -34 L-36 -39',
      'M-34 2 Q-20 -3 -7 -3 C6 -4 8 -2 20 -3 Q27 -4 32 -3',
      'M-15 -10 Q-11 -19 1 -19 C22 -19 24 -28 36 -28 L42 -32',
      'M-10 -49 Q-12 -31 8 -30 C29 -28 36 -49 53 -45 Q67 -44 69 -32',
      'M-28 -47 Q-27 -60 -37 -64 C-46 -68 -44 -75 -42 -79',
      'M-54 -39 Q-62 -60 -71 -59 L-84 -53 Q-91 -48 -91 -42',
      'M-66 -43 Q-74 -68 -68 -79',
      'M-25 65 C-10 63 1 57 13 61 Q31 68 47 64 Q65 60 71 51',
      'M-18 32 C0 35 -11 48 11 48 Q38 48 39 33 C40 21 28 17 31 5',
      'M30 78 Q33 67 25 61 C12 52 23 42 34 42 C53 43 51 59 64 53 Q74 49 72 37',
      'M31 11 C42 16 55 8 63 12 C82 21 76 37 83 42',
      'M45 -35 Q47 -50 60 -49 Q83 -46 74 -34',
      'M40 -70 Q51 -72 61 -65 C73 -55 81 -63 79 -78',
      'M-24 -83 Q-21 -77 -7 -80 L15 -80 Q24 -80 32 -90',
      'M0 -105 L0 -87 Q0 -82 7 -82 L21 -82 Q30 -82 33 -77'
    ])path(s);
    // Reflecting garden and central timber lounge.
    pond('M-7 -12 C-8 -7 -1 -7 3 -7 C11 -7 13 -2 18 -6 Q23 -9 17 -11 C11 -15 8 -10 0 -12 Q-5 -15 -7 -12 Z',-8,-16,31,15);
    path('M-10.5 -17.8 L0 -13.1 L4.4 -8.2 L7 -4',2.9);
    pond('M-66 27 Q-66 35 -59 36 C-54 37 -51 43 -46 39 Q-40 35 -46 32 C-52 32 -56 32 -56 27 Q-63 21 -66 27Z',-68,20,26,24);
    pond('M-22 -87 Q-16 -82 -7 -86 Q-4 -88 -6 -93 C-9 -98 -16 -92 -21 -94 Q-27 -94 -22 -87Z',-27,-99,23,17);
    for(const [x,y] of pavilions){
      dot(x,y,5.62,'#b8ac93');dot(x,y,5.35,'#f1e6d0');dot(x,y,4.94,'#ae906b');
      for(let i=-9;i<=9;i++)box(x+i*.50,y,.052,2*Math.sqrt(24-i*i*.25),'#71634d');
    }
    // Play and exercise courts.
    for(const [x,y,r,c] of [[49,29,13.2,'#d9bd88'],[59,34,8,'#afd0cd'],[42,21,6.5,'#c8d5a4'],[-55,-63,8.1,'#9fbfbe'],[-47,-59,5.4,'#d9c798'],[13,-92,6.5,'#b3c29b']]){
      dot(x,y,r+.81,'#8b9f75');dot(x,y,r+.46,'#f5ecdb');dot(x,y,r,c);
      for(let j=0;j<16;j++){const a=TAU*j/16;dot(x+Math.cos(a)*r*.75,y+Math.sin(a)*r*.75,.19,'#fff4e0')}
      dot(x,y,r*.54,'#f3e4cb');dot(x,y,r*.49,c);
    }
    for(const b of blocks){
      if(b.canopy)continue;
      const {x,y,w,d}=b;
      for(let j=4;j>0;j--)box(x,y,w+j*1.25,d+j*1.25,'#39493412',j*.39);
      box(x,y,w+2.41,d+2.36,'#dcd6c4',.65);box(x,y,w+1.25,d+1.14,'#bdb59e',.29);
      if(!b.cores)continue;
      for(const a of b.cores)plaza(x+a.ofs,y+d/2+1.86,3.8,4.98,.48,.78);
      for(let j=1;j<w-1;j+=1.25)if(rand()>.29)dot(x-w/2+j,y-d/2-1.88,.49+rand()*.43,choiceGreen());
    }
    const {cx:x,cy:y,hw,hd}=pit;
    plaza(x,y,hw*2+4.6,hd*2+4.6,2.5);
    box(x,y,hw*2+.7,hd*2+.7,'#5c5d57',1.43);
    box(x,y,hw*2,hd*2,'#345c60',1.1);
    for(let j=0;j<185;j++)dot(x+(rand()-.5)*23,y+(rand()-.5)*18,rand()*.93+.13,'#8dc6bd64',.061);
    for(const s of [-1,1])box(x,y+8.46*s,25.6,2.23,'#9b8c78',1.1);
    box(x-11.1,y,3.6,18.6,'#b7a58a',.75);box(x+8.95,y,7.9,16,'#8b8676',1);
    for(let j=0;j<3;j++)for(let t=-6;t<=6;t++)box(x+6.27+j*2.42,y+t*.68,2.04,.32,'#d6ccb2');
    dot(x-5,y+4,3.41,'#d6c6ad');dot(x-5,y+4,3.08,'#a39178');
  });
  for(const [x,y] of [[-64,29],[-58,36],[-48,39],[-57,25],[-7,-10],[1,-7],[14,-5],[18,-10.3],[-19,-85],[-11,-93]]){
    rocks.push([x,y]);
    for(let i=0;i<6;i++)dot(x+rand()*2-1,y+rand()*2-1,.29+rand()*.54,choose(['#939784','#b6b19d','#777c6d']),.47,rand()*TAU);
  }
  const half=Math.ceil(120*k);
  const pixels=m.getImageData(size/2-half,size/2-half,half*2,half*2).data;
  function grass(x,y){
    const i=4*(Math.round(half+k*x)+Math.round(half-k*y)*half*2);
    return pixels[i+1]>pixels[i]+5&&pixels[i+1]>pixels[i+2]+20;
  }
  function plant(x,y,r,species){
    if(!inPath(fence,x,y)||!grass(x,y)||!grass(x+r*.47,y)||!grass(x-r*.47,y)||isWater(x,y))return;
    if(blocks.some(b=>Math.abs(x-b.x)<b.w/2+r+.7&&Math.abs(y-b.y)<b.d/2+r+.7)||
       pavilions.some(([a,b])=>Math.hypot(a-x,b-y)<6.3+r)||
       trees.some(t=>(t.x-x)**2+(t.y-y)**2<(t.r+r+.4)**2)||
       Math.hypot(x+10.35,y+17.65)<3.2||Math.abs(x)<12&&y<-97||
       Math.abs(x-pit.cx)<pit.hw+1.8&&Math.abs(y-pit.cy)<pit.hd+2.2)return;
    tree(x,y,r,false,species);
  }
  for(const [x,y,a,b,kind] of [[-54,31,40,23,'cherry'],[55,-58,32,24,'maple'],[5,-9,47,22,'redwood'],[46,31,41,29,'pine']])
    for(let i=0;i<92;i++)plant(x+(rand()-.5)*a,y+(rand()-.5)*b,1.13+rand()*1.45,kind);
  for(let i=0;i<3600&&trees.length<612;i++)plant(rand()*211-105.5,rand()*214-107,.96+rand()*1.48,'');
  for(const [x,y] of [[-80,15],[-66,15.31],[-51,15.25],[-48,6],[-47,-4],[-64,-11.2],[-75,-11.2],[-41,4],[-37,-.8],[-31,4.8],[-24,4.8],[-17,-1],[-13,-4.1],[-7,-6.5],[0,-7.5],[13,-5],[21,6],[29,-6.6],[35,14],[43,14],[61,9.8],[69,17],[34,38],[50,47],[-29,27],[-67,37],[-51,42],[-41,39.6],[-47,30],[-37,26],[-25,-7.6],[35,-57],[48,-61],[61,-54],[51,-70],[22,-86],[-2,-86],[2,-95],[-19,-97],[-25,-83]]){
    if(!isWater(x,y)&&!blocks.some(b=>Math.abs(x-b.x)<b.w/2+.9&&Math.abs(y-b.y)<b.d/2+.9))lamps.push([x,y]);
  }
  const {cx,cy,deck}=pit;
  for(const [u,v,r,kind] of [[-6.6,2.23,1.28,'pine'],[-3.7,6.54,1.64,'redwood'],[1.9,6.41,1.75,'cherry'],[.19,-5.67,2,'redwood'],[-5.9,-5.8,1.43,'pine'],[3.21,-6.4,1.05,'maple']])
    tree(cx+u,cy+v,r,false,kind,deck+.26);
  return {canvas,trees,pavilions,walls,cars,L,isWater,lamps,rocks,pit};
}
