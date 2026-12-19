// 与原沙盘地图共用的平面近似。只在建筑附近做米制计算，地图和搜索均用 WGS84。
const QuickGeo=(()=>{
  const project=(lon,lat)=>[(lon-116.39135)*85350,(39.90735-lat)*111200];
  const degrees=(x,y)=>[116.39135+x/85350,39.90735-y/111200];
  function inside(x,y,ring){
    let yes=false;
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const yi=ring[i+1],yj=ring[j+1];
      if((yi>y)!==(yj>y)&&x<(ring[j]-ring[i])*(y-yi)/(yj-yi)+ring[i])yes=!yes;
    }
    return yes;
  }
  const within=(x,y,rings)=>rings.length>0&&inside(x,y,rings[0])&&!rings.some((r,i)=>i&&inside(x,y,r));
  function bounds(line){
    let l=Infinity,t=l,r=-l,b=r;
    for(let i=0;i<line.length;i+=2){
      l=Math.min(l,line[i]);r=Math.max(r,line[i]);t=Math.min(t,line[i+1]);b=Math.max(b,line[i+1]);
    }
    return [l,t,r,b];
  }
  const hit=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
  function unpackBox([x,y,w,d,a,h,n,num]){
    // 统一局部坐标，让「南」恒为最靠近真南的一侧。
    if(Math.abs(a)>45){[w,d]=[d,w];a=Math.round((a-Math.sign(a)*90)*10)/10}
    return {x,y,w,d,a,h:h||n*3||18,n,num,source:h?'height':n?'levels':'default'};
  }
  function contains(x,y,[cx,cy,w,d,a]){
    const rad=a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),dx=x-cx,dy=y-cy;
    return Math.abs(dx*c+dy*s)<=w/2&&Math.abs(-dx*s+dy*c)<=d/2;
  }
  function overlaps(a,b,tolerance=0){
    const u=a.a*Math.PI/180,v=b.a*Math.PI/180,dx=b.x-a.x,dy=b.y-a.y;
    const radius=(box,r)=>.5*(box.w*Math.abs(Math.cos(r))+box.d*Math.abs(Math.sin(r)));
    for(const t of [u,u+Math.PI/2,v,v+Math.PI/2]){
      if(Math.abs(dx*Math.cos(t)+dy*Math.sin(t))>=radius(a,u-t)+radius(b,v-t)-tolerance)return false;
    }
    return true;
  }
  function index(city,buildings,sites){
    const grid=new Map(),key=(i,j)=>i*10000+j;
    for(const b of buildings){
      const k=key(Math.floor(b[0]/500),Math.floor(b[1]/500));
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(b);
    }
    function around(x,y,w,h=w){
      const result=[];
      for(let i=Math.floor((x-w)/500);i<=Math.floor((x+w)/500);i++){
        for(let j=Math.floor((y-h)/500);j<=Math.floor((y+h)/500);j++){
          const tile=grid.get(key(i,j));if(!tile)continue;
          for(const b of tile)if(Math.abs(b[0]-x)<=w&&Math.abs(b[1]-y)<=h)result.push(b);
        }
      }
      return result;
    }
    const valid=(x,y)=>city.boundary.some(p=>within(x,y,p));
    const entries=city.communities.map(([x,y,name,rings])=>({x,y,name,rings,rect:rings.length?bounds(rings[0]):null,kind:'小区'}));
    const projects=sites.map(({id,name,short,lon,lat})=>{const [x,y]=project(lon,lat);return {id,x,y,name,short,kind:'沙盘楼盘'}});
    const places=city.places.map(([x,y,name,type])=>({x,y,name,type,kind:({district:'市辖区',station:'车站',town:'乡镇',village:'村庄'})[type]||'地名'}));
    function lookup(x,y,preferred,explicitRow){
      // 楼号查找已经确定了记录，不能再让交叠建筑的较小外包矩形夺走选点。
      const row=explicitRow||around(x,y,730).filter(row=>contains(x,y,row))
        .sort((a,b)=>a[2]*a[3]-b[2]*b[3]).find(b=>valid(b[0],b[1]));
      if(row){x=row[0];y=row[1]}
      const inArea=e=>e?.rect&&hit(x,y,e.rect)&&within(x,y,e.rings);
      const area=preferred?(inArea(preferred)?preferred:null):entries.find(inArea);
      const distance=e=>Math.hypot(e.x-x,e.y-y);
      const site=preferred?.id?preferred:projects.filter(p=>distance(p)<200).sort((a,b)=>distance(a)-distance(b))[0];
      let near=area||preferred,best=200;
      if(!near)for(const e of [...projects,...entries]){
        const d=distance(e);if(d<best){near=e;best=d}
      }
      return {x,y,row,area,near,site,meters:near?Math.round(distance(near)):null};
    }
    function neighbors(p,target){
      const all=around(p.x,p.y,200).filter(b=>b!==p.row&&Math.hypot(b[0]-p.x,b[1]-p.y)<=200)
        .map(b=>({...unpackBox(b),x:+(b[0]-p.x).toFixed(1),y:+(b[1]-p.y).toFixed(1)}))
        .filter(b=>!overlaps(target,b,.5))
        .sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
      return all.slice(0,120);
    }
    const number=s=>String(s).normalize('NFKC').trim().toUpperCase().replace(/[\s#＃]|号楼?$|栋$/g,'').replace(/^0+(?=\d)/,'');
    function match(p,num){
      if(!p.area||!number(num))return [];
      const [x0,y0,x1,y1]=p.area.rect;
      return around((x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2)
        .filter(b=>number(b[7])===number(num)&&within(b[0],b[1],p.area.rings));
    }
    return {city,places,entries,projects,around,valid,lookup,neighbors,match,number};
  }
  return {project,degrees,bounds,unpackBox,overlaps,index};
})();

function createQuickMap(canvas,geo,onSelect){
  const ctx=canvas.getContext('2d',{alpha:false});
  let w,h,ratio,k=0,x=0,y=-4800,frame,chosen,preview,windowPoint;
  const byId=id=>document.getElementById(id);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  function path(rings){
    const p=new Path2D();
    for(const ring of rings){p.moveTo(ring[0],ring[1]);for(let i=2;i<ring.length;i+=2)p.lineTo(ring[i],ring[i+1])}
    return p;
  }
  // 合并邻近路段后按当前视口剔除，放到楼栋级别仍能顺畅拖动。
  function tiles(lines){
    const groups=new Map();
    for(const line of lines){
      const id=Math.floor(line[0]/2000)*1000+Math.floor(line[1]/2000);
      if(!groups.has(id))groups.set(id,{lines:[],rect:[Infinity,Infinity,-Infinity,-Infinity]});
      const g=groups.get(id),ext=QuickGeo.bounds(line);
      for(let i=0;i<4;i++)g.rect[i]=(i<2?Math.min:Math.max)(g.rect[i],ext[i]);
      g.lines.push(line);
    }
    return [...groups.values()].map(g=>({rect:g.rect,p:path(g.lines)}));
  }
  const roads=Object.fromEntries(Object.entries(geo.city.roads).map(([key,lines])=>[key,tiles(lines)]));
  const border=path(geo.city.boundary.flat()),extent=QuickGeo.bounds(geo.city.boundary.flatMap(p=>p[0]));
  const pixel=(a,b)=>[w/2+(a-x)*k,h/2+(b-y)*k];
  const world=(u,v)=>[x+(u-w/2)/k,y+(v-h/2)/k];
  function draw(){
    frame=0;if(!w||!h)return;
    const rx=w/(2*k),ry=h/(2*k);
    const visible=([l,t,r,b])=>l<=x+rx&&r>=x-rx&&t<=y+ry&&b>=y-ry;
    const inView=(a,b,p=0)=>Math.abs(a-x)<rx+p&&Math.abs(b-y)<ry+p;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#e4e9ed';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2-x*k,h/2-y*k);ctx.scale(k,k);
    ctx.fillStyle='#f8f8f5';ctx.fill(border,'evenodd');ctx.strokeStyle='#829cae';ctx.lineWidth=1.6/k;ctx.stroke(border);
    ctx.lineCap='round';ctx.lineJoin='round';
    const local=k>.12,entries=geo.entries;
    if(local)for(const e of entries)if(e.rect&&visible(e.rect)){
      e.path??=path(e.rings);
      ctx.fillStyle=chosen?.area===e?'#ffead1':'#e5eee8';ctx.fill(e.path,'evenodd');
      ctx.strokeStyle=chosen?.area===e?'#cf8248':'#b5cec3';ctx.lineWidth=1/k;ctx.stroke(e.path);
    }
    for(const [key,min,width,color] of [
      ['residential',.035,1,'#d6dadb'],['tertiary',.013,1.25,'#c0cbd0'],['secondary',.007,1.5,'#b2c0c7'],
      ['primary',.004,1.8,'#a1b1bb'],['trunk',.001,2.1,'#92a7b3'],['motorway',0,2.4,'#899ead']]){
      if(k<min)continue;
      ctx.lineWidth=width*clamp(Math.sqrt(k/.045),.38,4.2)/k;
      ctx.strokeStyle=color;
      for(const g of roads[key])if(visible(g.rect))ctx.stroke(g.p);
    }
    const blocks=local?geo.around(x,y,rx+730,ry+730).filter(a=>inView(a[0],a[1],(a[2]+a[3])/2)):[];
    function rect(cx,cy,b,hot){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(b.a*Math.PI/180);
      ctx.fillStyle=hot?'#f5b465':'#c9d2d7';ctx.strokeStyle=hot?'#b84606':'#99aab3';
      ctx.lineWidth=(hot?2:1)/k;
      if(hot&&!chosen.row)ctx.setLineDash([5/k,3/k]);
      ctx.fillRect(-b.w/2,-b.d/2,b.w,b.d);ctx.strokeRect(-b.w/2,-b.d/2,b.w,b.d);ctx.restore();
    }
    for(const row of blocks)if(row!==chosen?.row)rect(row[0],row[1],QuickGeo.unpackBox(row),false);
    if(chosen&&preview&&local)rect(chosen.x,chosen.y,preview,true);
    ctx.restore();
    const used=[];
    function label(a,b,name,size,color,bold=500){
      if(!inView(a,b))return;
      const [u,v]=pixel(a,b);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=bold+' '+size+'px "Microsoft YaHei",sans-serif';
      const len=ctx.measureText(name).width/2+5;
      if(u<len||u>w-len||v<10||v>h-15||used.some(r=>Math.abs(r[0]-u)<r[2]+len&&Math.abs(r[1]-v)<size+7))return;
      used.push([u,v,len]);ctx.lineWidth=3.5;ctx.strokeStyle='#ffffffed';ctx.strokeText(name,u,v);ctx.fillStyle=color;ctx.fillText(name,u,v);
    }
    if(k>.52)for(const row of blocks)if(row[7]&&row!==chosen?.row)label(row[0],row[1],row[7],11,'#405769',650);
    if(k>.065)for(const e of entries)if(e!==chosen?.near&&inView(e.x,e.y))label(e.x,e.y,e.name,k>.22?14:12,'#336b60',600);
    for(const e of geo.places){
      if(!inView(e.x,e.y)||k<({district:0,town:.009,suburb:.015,village:.032,station:.022,neighbourhood:.04}[e.type]||0))continue;
      if(e.type==='district'&&k>.13)continue;
      label(e.x,e.y,e.name,e.type==='district'?16:12,e.type==='district'?'#233d50':'#536b7b',e.type==='district'?700:500);
    }
    if(chosen){
      const [u,v]=pixel(chosen.x,chosen.y);
      ctx.save();ctx.translate(u,v);ctx.fillStyle='#c4510c';ctx.strokeStyle='#fff';ctx.lineWidth=2.5;
      if(local&&windowPoint){
        const p=windowPoint;
        ctx.translate(p.x*k,p.y*k);ctx.rotate(Math.atan2(p.ny,p.nx));
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,0);ctx.moveTo(13,-5);ctx.lineTo(19,0);ctx.lineTo(13,5);
        ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=5;ctx.stroke();
        ctx.lineWidth=2.5;ctx.strokeStyle='#c4510c';ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,5,0,2*Math.PI);ctx.fillStyle='#e9630d';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
      }else{
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-9,-12);ctx.arc(0,-18,11,Math.PI*.8,Math.PI*2.2);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.arc(0,-18,3.8,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill();
      }
      ctx.restore();
    }
    const meters=[50000,20000,10000,5000,2000,1000,500,200,100,50,20,10,5].find(n=>n*k<Math.min(110,w*.24))||5;
    const scale=byId('scale');scale.style.width=meters*k+'px';scale.textContent=meters>=1000?meters/1000+' km':meters+' m';
    byId('zoomIn').disabled=k>=5;byId('zoomOut').disabled=k<=minScale();
  }
  function paint(){if(!frame)frame=requestAnimationFrame(draw)}
  function minScale(){return Math.min(w/230000,h/230000)}
  function resize(){
    if(!canvas.clientWidth||!canvas.clientHeight)return;
    w=canvas.clientWidth;h=canvas.clientHeight;ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    if(!k)k=Math.min(w/50000,h/42700);
    paint();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  function center(a,b,zoom){
    x=clamp(a,extent[0]-5000,extent[2]+5000);y=clamp(b,extent[1]-5000,extent[3]+5000);k=clamp(zoom,minScale(),5);paint();
  }
  function zoom(f,u=w/2,v=h/2,dx=0,dy=0){
    const [a,b]=world(u,v),next=clamp(k*f,minScale(),5);
    center(a-(u+dx-w/2)/next,b-(v+dy-h/2)/next,next);
  }
  function showCity(){
    const [l,t,r,b]=extent;center((l+r)/2,(t+b)/2,Math.min((w-52)/(r-l),(h-60)/(b-t)));
  }
  function focus(p,force=false){
    const z=p.type?clamp(Math.min(w,h)/(p.type==='district'?15000:2600),.02,.45):clamp(Math.min(w,h)/430,.68,2.2);
    center(p.x,p.y,force?z:Math.max(k,z));
  }
  byId('fitCity').onclick=showCity;
  byId('near').disabled=true;byId('near').onclick=()=>focus(chosen);
  byId('zoomIn').onclick=()=>zoom(1.9);byId('zoomOut').onclick=()=>zoom(1/1.9);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*Math.min(.5,Math.abs(e.deltaY)*.0038)),e.offsetX,e.offsetY);
  },{passive:false});
  const touches=new Map();let moved=false;
  function centroid(){
    const [a,b]=touches.values();
    return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[a[0],a[1],0];
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    moved=touches.size>0;canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.offsetX,e.offsetY]);
  };
  canvas.onpointermove=e=>{
    const prev=touches.get(e.pointerId);if(!prev)return;
    if(!moved&&Math.hypot(e.offsetX-prev[0],e.offsetY-prev[1])<4)return;
    moved=true;canvas.classList.add('drag');const [u,v,d]=centroid();
    touches.set(e.pointerId,[e.offsetX,e.offsetY]);const [a,b,m]=centroid();
    zoom(d&&m?m/d:1,u,v,a-u,b-v);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!touches.delete(e.pointerId)||touches.size)return;
    canvas.classList.remove('drag');
    if(!moved&&e.type==='pointerup')onSelect(...world(e.offsetX,e.offsetY));
  };
  return {focus,choose(p,model,force){chosen=p;preview=model;byId('near').disabled=false;focus(p,force)},
    update(model,point){preview=model;windowPoint=point;paint()},destroy(){observer.disconnect();cancelAnimationFrame(frame)}};
}
