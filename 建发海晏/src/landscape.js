// 朱房 0030 地块。坐标按楼群局部轴线，以米为单位。路网取自总图，园林参照楼盘示意图绘制。
// 景观仅用于显示。窗点计算不把树木、铺装、水面或装饰亭廊计为实体遮挡。
function makeLandscape(rand){
  const canvas=document.createElement('canvas'), L=620, size=4096, k=size/L;
  canvas.width=canvas.height=size;
  const m=canvas.getContext('2d',{willReadFrequently:true}), TAU=Math.PI*2;
  m.translate(size/2,size/2);m.scale(k,-k);m.lineJoin='round';m.lineCap='round';
  const trees=[],pavilions=[],walls=[],cars=[], plot=Site.plots[0];
  const choice=a=>a[Math.floor(rand()*a.length)];
  function trace(points,closed=false){
    if(typeof points==='string')return new Path2D(points);
    if(points instanceof Path2D)return points;
    const p=new Path2D();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
    if(closed)p.closePath();return p;
  }
  function paint(p,color){m.fillStyle=color;m.fill(trace(p,true))}
  function line(p,color,w,dash=[]){m.lineWidth=w;m.strokeStyle=color;m.setLineDash(dash);m.stroke(trace(p));m.setLineDash([])}
  function clip(p,fn){m.save();m.clip(trace(p,true));fn();m.restore()}
  function box(x,y,w,d,c,r=0){
    m.fillStyle=c;
    if(!r){m.fillRect(x-w/2,y-d/2,w,d);return}
    m.beginPath();m.roundRect(x-w/2,y-d/2,w,d,r);m.fill();
  }
  function dot(x,y,r,c,ry=r,angle=0){
    m.fillStyle=c;m.beginPath();m.ellipse(x,y,r,ry,angle,0,TAU);m.fill();
  }
  function shade(x,y,r,alpha=.3){
    const c=m.createRadialGradient(x,y,0,x,y,r);
    c.addColorStop(0,'rgba(28,49,37,'+alpha+')');c.addColorStop(1,'rgba(41,51,26,0)');
    box(x,y,r*2,r*2,c);
  }
  function gradient(x1,y1,x2,y2,...colors){
    const g=m.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
  }
  function street(x,y,s,angle=0,r=3.25){
    m.save();m.translate(x,y);m.rotate(angle);m.scale(.05,-.05);
    m.textAlign='center';m.textBaseline='middle';m.font='500 '+Math.round(r*20)+'px "Microsoft YaHei",sans-serif';
    m.lineWidth=20;m.strokeStyle='#c5cccb';m.strokeText(s,0,0);m.fillStyle='#677778';m.fillText(s,0,0);m.restore();
  }
  function tree(x,y,r,ext=false){
    const seed=rand();trees.push({x,y,r,ext,seed});
    shade(x+.2,y-.28,r*1.67,ext?.23:.36);
    // Flattened shrub rosettes also read in the compatible plan view.
    dot(x,y,r*.7,ext?'#a3b99d':'#76945f',r*.61,seed*TAU);
    for(let j=0;j<5;j++){
      const a=j*1.2566+seed*TAU;
      dot(x+r*.34*Math.cos(a),y+r*.34*Math.sin(a),r*(.29+.1*rand()),ext?'#b2c7a9':choice(['#88a467','#759458','#9dab66','#6e8a53']));
    }
  }
  // Street centres follow the slight lateral drift of the east and west boundaries.
  const west=y=>-92.55+y*.0405, east=y=>108.4+y*.0405;
  box(0,0,L,L,'#edefeb');
  for(let a=-300;a<=300;a+=20){
    line([[a,-310],[a,310]],'#e6eae5',.12);
    line([[-310,a],[310,a]],'#e6eae5',.12);
  }
  // Riverside belt, towpaths and Qinghe are schematic outside the surveyed site.
  const river='M-335 -229 C-230 -224 -130 -204 -45 -209 S100 -220 179 -206 S310 -202 342 -199';
  line(river,'#cddbbe',134);line(river,'#b7c99f',113);
  line(river,'#e3dcc2',95);line(river,'#a7c197',90);
  line(river,'#94af86',80);line(river,'#ded8bd',75);
  line(river,'#92bab7',72);line(river,'#83b0b0',64);line(river,'#7eacae',46);
  line(river,'#a8d3c852',21,[37,15,4,9]);
  for(let i=0;i<620;i++){
    const x=rand()*480-240,y=-210+(rand()-.5)*44;
    line([[x,y],[x+rand()*6,y+.06]],'#d0eee936',.09+rand()*.1);
  }
  const greenway='M-300 -158 Q-220 -156 -165 -162 T-58 -159 T36 -162 T124 -158 T214 -159 L320 -151';
  line(greenway,'#aa987b',3.2);line(greenway,'#ead9b4',2.65);
  for(let j=0;j<94;j++){
    const x=-203+rand()*406,y=-152-rand()*15;
    if(y<-157&&y>-164)continue;
    tree(x,y,1.4+rand()*1.65,true);
  }
  const roads=[
    [[-310,128.4],[310,128.4],12,1], [[-310,-133.6],[310,-133.6],20.5,2],
    [[west(-134),-134],[west(310),310],12,1],[[east(-134),-134],[east(310),310],20.5,2]
  ];
  for(const [a,b,w] of roads){line([a,b],'#d1d6cf',w+8.4);line([a,b],'#e8e8df',w+7.8)}
  for(const [a,b,w] of roads)line([a,b],'#aeb8b8',w+.65);
  for(const [a,b,w] of roads)line([a,b],'#c5cccb',w);
  for(const [a,b,w,n] of roads){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const pt=(u,v)=>[a[0]+Math.cos(angle)*u-Math.sin(angle)*v,a[1]+Math.sin(angle)*u+Math.cos(angle)*v];
    const clear=(x,y,dist)=>angle>1?[128.4,-133.6].every(q=>Math.abs(y-q)>dist):Math.min(Math.abs(x-east(y)),Math.abs(x-west(y)))>dist;
    for(const sign of [-1,1]){
      line([pt(0,w*.44*sign),pt(len,w*.44*sign)],'#f5f4eb',.2);
      line([pt(0,w*.468*sign),pt(len,w*.468*sign)],'#b0b9b6',.5);
      if(n===2)line([pt(0,w*.225*sign),pt(len,w*.225*sign)],'#f6f5eb',.23,[3.5,5]);
      if(n===2)line([pt(0,.19*sign),pt(len,.19*sign)],'#e7d7a2',.18);
      for(let j=7;j<len;j+=7.8){
        const [x,y]=pt(j,sign*(w/2+1.9));
        if(!clear(x,y,17)||Math.abs(x)>171||y>176||y<-152)continue;
        if((angle>1&&x>0&&Math.abs(y)<23)||(angle<1&&y<0&&Math.abs(x+4)<12)||
          (angle>1&&x<0&&[42,-26,-63].some(u=>Math.abs(y-u)<6))||(angle<1&&y>0&&Math.abs(x+45)<7))continue;
        tree(x,y,1.33+rand()*.65,true);
      }
    }
    if(n===1)line([a,b],'#f6f5eb',.2,[3,4]);
    for(let t=8+rand()*14;t<len;t+=25+rand()*17){
      const dir=rand()>.5?1:-1,[x,y]=pt(t,w*(n===2?.33:.22)*dir);
      if(!clear(x,y,23)||Math.abs(x)>205||y<-144||y>182)continue;
      if(angle<1&&(y>0?Math.abs(x+7)<21:Math.abs(x+46)<16||Math.abs(x-50)<16))continue;
      if(angle>1&&Math.abs(y)<22)continue;
      cars.push([x,y,angle+(dir>0?Math.PI:0)]);
    }
  }
  function cross(x,y,angle,w){
    m.save();m.translate(x,y);m.rotate(angle);
    for(let a=.6-w/2;a<w/2;a+=1.22)box(0,a,3.8,.57,'#f2f2e9');m.restore();
  }
  for(const [y,w] of [[128.4,11],[-133.6,18.8]]){
    for(const [fn,span,width] of [[west,10,11],[east,14.3,18.8]]){
      box(fn(y),y,width+.58,w+.52,'#c5cccb');
      for(const sign of [-1,1])cross(fn(y)+sign*span,y,0,w);
      for(const sign of y<0?[1]:[-1,1]){const yy=y+sign*(w/2+4);cross(fn(yy),yy,1.53,width)}
    }
  }
  street(-7,128.4,'清 河 镇 南 一 路',0,3.55);
  street(-46,-133.6,'清 河 路',0,4.25);street(50,-133.6,'清 河 路',0,4.25);
  street(west(0),0,'朱 房 村 路',1.53,3.7);street(east(0),0,'清 河 镇 西 路',1.53,4);
  // Eastern ten-metre planted verge and two curved drop-off approaches.
  paint([[78.3,-116],[88.5,-105],[97.4,114],[87.6,116]],'#b3cba5');
  const drive='M100 23 C90 23 85 17 82 12 L81 -9 Q83 -15 98 -19';
  line(drive,'#f4eee2',7.1);line(drive,'#b4b5ad',6.4);line(drive,'#cfd0c6',5.8);
  for(let i=-102;i<114;i+=6.4)if(Math.abs(i)>24)tree(88.4+i*.0405,i,1.2+rand()*.8,true);
  box(88.7,1.6,6.5,28,'#ded2b8',3.2);box(88.7,1.6,5.2,26.5,'#82b3ad',2.5);
  box(88.7,1.6,4.1,25.2,'#649796',2);
  for(let y=-9;y<=12;y+=1.4)dot(88.7,y,.23,'#d7f0da');
  // Warm limestone, edged fire lanes and pedestrian walks.
  function lane(points,w=4.1){
    const p=trace(points);
    line(p,'#819772',w+1.15);line(p,'#e9e4d6',w+.79);line(p,'#b4b2a4',w+.15);
    line(p,'#d4d0c0',w-.32);line(p,'#e1dccc',w-.75,[.69,.085]);
  }
  function walk(path,w=1.8){
    const p=trace(path);
    line(p,'#8b936f',w+.37);line(p,'#d2c4a7',w+.2);line(p,'#f0e7cf',w-.05,[.62,.12]);
  }
  function plaza(x,y,w,d,tile=1.32){
    box(x,y,w+.52,d+.52,'#ab9e86');box(x,y,w,d,'#e7dfcd');box(x,y,w-.68,d-.68,'#d8d0bc');
    for(let j=1;j<w/tile;j++)box(x-w/2+j*tile,y,.062,d-.7,'#c6bda9');
    for(let j=1;j<d/tile;j++)box(x,y-d/2+j*tile,w-.7,.062,'#c6bda9');
  }
  function deck(x,y,w,d,angle=0){
    m.save();m.translate(x,y);m.rotate(angle);
    box(0,0,w+.4,d+.38,'#817360');box(0,0,w,d,'#b09a77');
    for(let i=-w/2+.25;i<w/2;i+=.35)box(i,0,.095,d,'#cab28b');
    for(const s of [-1,1])box(0,s*d*.46,w,.13,'#675542');m.restore();
  }
  function rock(x,y,r=1){
    const a=rand()*TAU;dot(x+.2*r,y-.24*r,r,'#526e5c82',r*.73,a);
    dot(x,y,r,'#838776',r*.69,a);dot(x-.12*r,y+.19*r,r*.77,'#c1beab',r*.47,a);
  }
  function shrub(x,y,r=1.3){
    const c=choice(['#6a875a','#708f59','#91a35d','#809556','#698452','#708d6a']);
    dot(x,y,r,'#60764b',r*.8);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      dot(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.45,r*.51,c);
    }
    dot(x-r*.19,y+r*.19,r*.67,'#deeb8e37',r*.46);
  }
  const pools=[], island=trace('M-11 -6 Q-11 -3 -6 -2 C-4 -2 -4 4 1 3 C6 2 10 -1 10 -4 Q10 -7 7 -9 Q1 -11 -8 -9 Q-10 -8 -11 -6Z');
  function isWater(x,y){
    // Canvas expects test positions in device pixels even when the path uses metres.
    if(m.isPointInPath(island,size/2+k*x,size/2-k*y)||Math.hypot(x-18,y-11)<4.3)return false;
    if(Math.abs(x-54.3)<5.25&&Math.abs(Math.abs(y-1.9)-8.1)<3.95)return true;
    return pools.some(p=>m.isPointInPath(p,size/2+k*x,size/2-k*y));
  }
  function pond(d,bounds){
    const p=trace(d),[l,b,w,h]=bounds;
    pools.push(p);
    line(p,'#75925f',4.4);line(p,'#a4b773',3.3);line(p,'#b3ab8e',1.85);line(p,'#eadfc2',1.24);
    paint(p,gradient(l,b,l+w,b+h,'#659394','#94c8be','#659d9c','#a6cfc0'));
    clip(p,()=>{
      line(p,'#476e6c88',1.45);line(p,'#cbdcc5',.52);
      for(let i=0;i<w*h*.55;i++){
        const x=l+rand()*w,y=b+rand()*h;
        dot(x,y,.26+rand()*1.22,choice(['#ddf7dc44','#356d682a','#d4f6ee33']),.05+rand()*.067,-.11);
      }
      for(let i=0;i<16;i++){
        const x=l+rand()*w,y=b+rand()*h;
        for(let j=0;j<4;j++)dot(x+rand()*.8,y+rand()*.8,.2+rand()*.13,'#739858aa');
      }
    });
  }
  function pavilion(x,y){
    pavilions.push([x,y]);shade(x,y,6,.4);deck(x,y,6,6);
    box(x,y,4.5,4.5,'#998366');box(x,y,4.05,4.05,'#d8c3a0');
  }
  // Leave the actual entrances open in the low perimeter wall.
  const fence=trace(plot,true);
  for(let i=0;i<plot.length;i++){
    const a=plot[i],b=plot[(i+1)%plot.length],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)*2);
    const at=t=>[a[0]+dx*t,a[1]+dy*t];let start=null;
    for(let j=0;j<n;j++){
      const [x,y]=at((j+.5)/n);
      const opening=(y>116&&Math.abs(x+42)<9)||(y<-116&&Math.abs(x+3.6)<9)||
        (x>78&&Math.abs(y-1.8)<20)||(x<-77&&[42,-27,-62].some(q=>Math.abs(y-q)<4.5));
      if(!opening&&start===null)start=at(j/n);
      if((opening||j===n-1)&&start){walls.push([start,at((opening?j:j+1)/n)]);start=null}
    }
  }
  paint(fence,'#b0c78e');line(fence,'#efede2',1.8);
  clip(fence,()=>{
    for(let i=0;i<5200;i++){
      const x=rand()*184-92,y=rand()*240-120;
      dot(x,y,.3+rand()*4,choice(['#e0e9a82e','#809f7229','#d3d98820','#7f974319']),rand()*2.8+.45,rand()*TAU);
    }
    line(fence,'#769460',4.1);line(fence,'#a1b670',1.65);
    // Access routes traced around the three gardens, in local coordinates.
    lane('M-42 121 L-42 104 Q-42 91 -25 91 L66 91 Q77 91 77 78 L77 71 Q77 57 64 57 L10 57 C-3 57 -7 42 -23 42 L-83 42');
    lane('M-63 42 Q-64 48 -63 65 Q-63 78 -49 78 L-28 78 Q-17 78 -16 90');
    lane('M-84 -27 L-17 -27 C-4 -27 -6 -48 6 -48 L51 -48 C69 -48 68 -78 52 -78 L11 -78 Q3 -78 -3 -84 L-66 -84 Q-78 -84 -78 -70 L-89 -62');
    lane([[-3.6,-120],[-3.6,-84]],3.4);
    for(const [x,y,w,d] of [[18,90,54,6.8],[62,90,39,6.8],[-41,78,38,5.1],[-37,42,42,6],[27,57,24,6.1],[59,57,39,6.1],[-38,-27,51,5.8],[27,-48,41,6],[63,-48,27,6],[-34,-84,57,6.4],[24,-78,34,6],[61,-78,31,6]])plaza(x,y,w,d);
    // Garages, northern entrances and paths.
    for(const [x,y,w,d] of [[-43.5,104,8.5,27],[-68,-74,28,7]]){
      plaza(x,y,w,d);box(x,y,w-.9,d-1,'#b0b5ab');
      if(w<d){for(let j=-10;j<11;j+=.72)box(x,y+j,w-1,.12,'#96998f')}
      else for(let j=-12;j<12;j+=.7)box(x+j,y,.12,d-.9,'#96998f');
    }
    for(const [x,y,v] of [[-59,91,78],[-35,89,78],[7,100,90],[34,100,90],[68,99,90],[-62,32,42],[-29,33,42],[19,48,57],[41,48,57],[69,48,57],[-67,-38,-27],[-34,-34,-27],[-23,-34,-27],[28,-38,-48],[62,-38,-48],[-62,-93,-84],[-28,-93,-84],[19,-86,-78],[28,-86,-78],[63,-87,-78]]){
      plaza(x,(y+v)/2,3.6,Math.abs(v-y),.84)
    }
    for(const d of [
      'M-61 74 Q-63 68 -53 65 T-39 69 Q-33 74 -25 72 T-7 73 Q1 77 4 87',
      'M-50 44 Q-41 52 -34 50 Q-25 46 -19 49 L-10 54',
      'M-10 88 L-10 80 Q-10 77 -4 75 Q3 71 3 61',
      'M1 71 C11 72 10 64 20 65 Q31 66 34 74 Q36 82 49 80 L57 74',
      'M45 85 L45 70 Q45 63 51 61 L66 59',
      'M-61 9 Q-50 5 -56 -8 Q-59 -16 -48 -20 L-8 -20 Q5 -21 16 -18 L31 -17',
      'M-61 10 Q-52 8 -40 10 L-16 10 Q-9 11 0 19 L19 20 L30 16',
      'M-59 14 L-62 1 L-62 -11 Q-62 -18 -70 -23',
      'M-52 -39 C-49 -56 -58 -65 -54 -74 L-51 -81',
      'M-54 -72 Q-46 -53 -36 -57 T-18 -55 Q-10 -50 -10 -38 Q-10 -27 -17 -27',
      'M-46 -80 Q-24 -72 -20 -79 L-18 -84',
      'M2 -48 L3 -70 Q3 -73 -3 -76 L-4 -82',
      'M9 -51 L9 -65 Q9 -71 16 -71 L38 -71 C52 -72 50 -55 59 -54 L73 -54',
      'M70 -78 L74 -53 Q76 -45 76 -35 L77 -21',
      'M-3 -115 L17 -115 Q51 -115 68 -112 Q76 -110 76 -100'
    ])walk(d);
    // Northern stream with a waterside pavilion, east lawn and circular stone court.
    pond('M-58 51 C-63 56 -59 61 -54 60 Q-50 60 -47 64 C-42 70 -34 66 -30 67 C-22 69 -19 66 -16 67 Q-8 70 -5 64 C-2 59 -8 56 -10 54 C-15 49 -11 46 -18 46 Q-24 45 -24 51 C-25 57 -21 59 -25 63 Q-31 66 -39 64 Q-47 63 -47 59 C-48 53 -53 50 -58 51Z',[-63,44,63,27]);
    deck(-33,65.9,5.9,1.65,1.42);deck(-10,62,3.6,2.1,.2);pavilion(-15,68);
    line('M21 80 L38 80 L38 72','#9a927b',5.15);line('M21 80 L38 80 L38 72','#cfbe9c',4.5);
    line('M21 80 L38 80 L38 72','#8d816c',3.9,[.24,.24]);
    for(const [x,y,r] of [[59,73,10.5],[62,66,5.2],[53.5,79,4.5],[68,77,4.8]]){
      dot(x,y,r,'#9ca583');dot(x,y,r-.33,'#ddd7c4');dot(x,y,r*.75,'#bcb9a8');
      for(let j=0;j<20;j++){const a=TAU*j/20;line([[x,y],[x+Math.cos(a)*(r-.42),y+Math.sin(a)*(r-.42)]],'#efe5cd',.15)}
      dot(x,y,r*.54,'#eee0be');dot(x,y,r*.48,'#8ea675');shrub(x,y,r*.24);
    }
    // Main sunken garden and staggered crossing bridges.
    pond('M-49 -7 Q-52 -2 -46 0 C-36 2 -35 5 -27 5 Q-16 6 -13 10 C-8 16 -2 10 2 15 Q8 20 20 18 Q27 17 31 11 L31 -6 Q29 -12 22 -11 C17 -10 15 -16 8 -14 Q3 -12 -5 -14 C-23 -19 -34 -12 -42 -15 Q-45 -16 -45 -13 C-41 -9 -33 -14 -29 -10 C-23 -6 -15 -10 -12 -6 Q-9 -3 -15 0 Q-22 3 -30 1 Q-37 -1 -42 -7 Q-46 -12 -49 -7Z',[-53,-20,88,42]);
    paint(island,'#c4cd92');
    line('M-35 -2 L-21 -5 L-14 -2 L-4 0 L7 3 L16 11','#716147',2.8);
    line('M-35 -2 L-21 -5 L-14 -2 L-4 0 L7 3 L16 11','#d4b994',2.27,[.29,.07]);
    walk('M-35 -4 L-38 -13 L-36 -18',1.7);
    walk('M-43 -4 L-48 -6 L-54 -2',1.7);
    walk('M18 11 L19 20',1.6);
    deck(-25,-2,10,2.3,1.5);deck(10,-6,10,2,1.24);pavilion(-37,-5);pavilion(-3,-17);
    dot(18,11,4.3,'#e5d6b3');dot(18,11,3.8,'#86a669');shrub(18.5,10.4,1.9);
    // Entry sequence facing east: reflecting forecourt, planted courts and terraces.
    plaza(48.9,1.9,38,34.3,1.55);plaza(74.5,1.9,16.5,24,1.7);
    for(const side of [-1,1]){
      const y=1.9+side*8.1;
      plaza(54.3,y,15,11.7,1.36);
      box(54.3,y,12.8,10.2,'#bca883');box(54.3,y,11.7,9.1,'#85977a');
      box(54.3,y,10.5,7.9,'#719795');box(54.3,y,8.8,6.2,'#a6c5b5');
      for(let j=0;j<8;j++){const a=TAU*j/8;dot(54.3+1.45*Math.cos(a),y+1.45*Math.sin(a),1.42,'#f4ede0',.56,a)}
      dot(54.3,y,.8,'#b78f5d');
      box(38.5,y,9.6,10.6,'#8b9b74',.3);box(38.5,y,8.5,9.1,'#bac593',.3);
      for(let j=0;j<3;j++)shrub(38.2+rand()*3-1.5,y+rand()*4-2,1.5);
      for(let j=0;j<3;j++)box(75.25+j*.49,y,.22,8.6,'#b5aa91');
      for(let j=0;j<9;j++)box(33+j*.31,y,.15,7,'#bfaf91');
    }
    for(const x of [31.8,45,64.5,78.5]) {
      const d=x>70?16:31;
      box(x,1.9,2.5,d,'#b5a48a');box(x,1.9,1.8,d,'#887461');
      for(let j=1;j<d;j+=1.12)box(x,1.9-d/2+j,2.25,.24,'#cab38f');
    }
    plaza(56,1.85,52,4.9,.93);
    for(let j=0;j<7;j++)box(30.7+j*.42,1.85,.15,5.35,'#8d8269');
    // Southern garden stream, a small timber pavilion, terrace walk and a moon gate.
    pond('M-20 -74 C-23 -67 -19 -60 -15 -56 Q-11 -52 -6 -52 C2 -51 7 -56 3 -61 C1 -65 -5 -63 -7 -69 Q-8 -74 -13 -76 Q-18 -78 -20 -74Z',[-24,-80,33,30]);
    pavilion(-15.4,-64.3);deck(-18.5,-64,5,1.8,.13);
    box(22,-61,24,15,'#e6d8bc',1.2);box(22,-61,22.5,13.7,'#8f9c71',1.2);
    box(22,-61,20,11.8,'#b6c997',1.2);
    for(let x of [11.4,32.6])deck(x,-61,12,2.7,Math.PI/2);
    for(let x of [14,30])for(let y of [-57,-65])shrub(x,y,2);
    for(let i=0;i<4;i++){
      const x=54+(i%2)*7,y=-60-Math.floor(i/2)*7;
      dot(x,y,6.2,'#9fa581');dot(x,y,5.8,'#d9cdb2');dot(x,y,5,'#c5c4a6');dot(x,y,3.45,'#9eb77d');
    }
    plaza(-3.7,-112,11.8,14.4,1.35);
    for(const x of [-8.1,.7]){box(x,-111,1.9,10.2,'#b2a084');box(x,-111,1.25,9.1,'#88997b')}
    // Small stone clusters, multi-layered hedges and facade aprons.
    for(const [x,y] of [[-55,59],[-46,62],[-27,65],[-17,47],[-7,59],[-24,51],[-46,-2],[-33,3],[-11,10],[2,14],[7,-12],[23,-9],[16,12],[-36,-13],[-8,-69],[-20,-70],[-16,-55],[1,-59],[37,5],[37,-7]]){
      for(let j=0;j<5;j++)rock(x+(rand()-.5)*3,y+(rand()-.5)*2,.42+rand()*.87);
    }
    for(const b of Site.sections.concat(Site.amenities)){
      if(b.canopy)continue;
      const {x,y,w,d}=b;
      for(let j=5;j>0;j--)box(x,y,w+j*1.17,d+j*1.17,'#39493412',j*.45);
      box(x,y,w+3.1,d+2.45,'#dcd6c4',.65);box(x,y,w+1.35,d+1.18,'#bdb59e',.28);
      for(let j=1;j<w-1;j+=1.25){
        if(rand()>.24)shrub(x-w/2+j,y-d/2-1.88,.48+rand()*.43);
      }
    }
  });
  // Plant only green pixels and maintain crown clearance at building walls and walks.
  const buildings=Site.sections.concat(Site.amenities);
  const halfW=Math.ceil(92*k),halfH=Math.ceil(121*k);
  const pixels=m.getImageData(size/2-halfW,size/2-halfH,2*halfW,2*halfH).data;
  const grass=(x,y)=>{
    const i=4*(Math.round(halfW+k*x)+Math.round(halfH-k*y)*halfW*2);
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    return g>r+5&&g>b+20;
  };
  for(let i=0;i<2500&&trees.length<585;i++){
    const x=rand()*176-88,y=rand()*236-118,r=.87+rand()*1.34;
    if(buildings.some(b=>Math.abs(x-b.x)<b.w/2+r+.65&&Math.abs(y-b.y)<b.d/2+r+.6)||
       pavilions.some(([a,b])=>Math.abs(a-x)<4.8&&Math.abs(b-y)<4.8)||
       trees.some(t=>(t.x-x)**2+(t.y-y)**2<(t.r+r+.54)**2))continue;
    if(x>82+y*.04||x<-81.2+y*.04||!grass(x,y))continue;
    if(!grass(x+r*.48,y)||!grass(x-r*.48,y))continue;
    tree(x,y,r);
  }
  return {canvas,trees,pavilions,walls,cars,L,isWater};
}
