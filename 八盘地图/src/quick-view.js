// 局部坐标按地图的东、南、高排列。Three.js 场景对应 X、Z、Y。
function createQuickView(container,onPick){
 'use strict';
 const PI=Math.PI,rad=PI/180,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const wrap=document.createElement('div'),canvas=document.createElement('canvas'),overlay=document.createElement('canvas');
 wrap.style.cssText='position:relative;width:100%;height:100%;overflow:hidden;touch-action:none;user-select:none;cursor:grab';
 for(const c of [canvas,overlay])c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 wrap.append(canvas,overlay);container.append(wrap);
 const ctx=overlay.getContext('2d'),pointers=new Map();
 let model,frame=0,width=0,height=0,px=1,yaw=0,pitch=0,zoom=1,focus=0,view,hover;
 let east,south,up,flat,eye;
 try{
  if(typeof THREE!=='undefined'){
   const attr={alpha:false,antialias:true},gl=canvas.getContext('webgl2',attr)||canvas.getContext('webgl',attr);
   if(gl)view=make3D(THREE,gl);
  }
 }catch(e){console.warn('白模使用平面视图',e)}
 if(!view)canvas.hidden=true;
 container.dataset.view=view?'3d':'2d';

 function schedule(){if(!frame&&model)frame=requestAnimationFrame(draw)}
 function update(data){const first=!model;model=data;if(first)reset();else schedule()}
 function reset(){
  const p=model?.point;
  yaw=view&&p?Math.atan2(p.nx,p.ny)+.46:0;
  pitch=view?39*rad:PI/2;zoom=1;hover=null;schedule();
 }
 function plan(){yaw=0;pitch=PI/2;zoom=1;hover=null;schedule()}
 function project(x,y,z=0){
  return [width/2+(x*east-y*south)*px,height/2+((x*south+y*east)*up-(z-focus)*flat)*px];
 }
 // 返回射线首次进入长方体的距离，同时用于点选、遮挡楼上的光线端点和前景透视。
 function entry(b,p,v){
  const c=Math.cos(b.a*rad),s=Math.sin(b.a*rad),x=p.x-b.x,y=p.y-b.y;
  let lo=0,hi=Infinity;
  function axis(o,u,half){
   if(Math.abs(u)<1e-9)return Math.abs(o)<=half;
   const t1=(-half-o)/u,t2=(half-o)/u;
   lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
   return hi>=lo;
  }
  return axis(p.z-b.h/2,v.z,b.h/2)&&axis(x*c+y*s,v.x*c+v.y*s,b.w/2)&&
   axis(y*c-x*s,v.y*c-v.x*s,b.d/2)?lo:Infinity;
 }
 function draw(){
  frame=0;
  width=wrap.clientWidth;height=wrap.clientHeight;
  if(!width||!height)return;
  const ratio=clamp(devicePixelRatio,1,2);
  if(overlay.width!==Math.round(width*ratio)||overlay.height!==Math.round(height*ratio)){
   overlay.width=Math.round(width*ratio);overlay.height=Math.round(height*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
  const {target:t,boxes}=model;
  east=Math.cos(yaw);south=Math.sin(yaw);up=Math.sin(pitch);flat=Math.cos(pitch);
  eye={x:south*flat,y:east*flat,z:up};
  focus=t.h*.47;
  const span=Math.hypot(t.w,t.d);
  let near=96;
  for(const b of boxes)near=Math.min(near,Math.hypot(b.x,b.y));
  const context=boxes.length ? clamp(near*2.65,100,190) : Math.max(52,span*2.3,t.h*1.7);
  const field=Math.max(context,span*1.65,t.h*.95);
  px=Math.min(Math.min(width,height)/field,width/(span*1.35),height/((span*up+t.h*flat)*1.35))*zoom;
  if(view)view.render(ratio);
  else drawFlat();
  drawHints();
 }
 function make3D(T,context){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);
  const sky=new T.HemisphereLight(0xf8fbff,0xb3c4da,2.05);
  const sunLight=new T.DirectionalLight(0xfff4df,2),fill=new T.DirectionalLight(0xf1f7ff,.55);
  fill.position.set(-.35,.5,.8);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sunLight.castShadow=true;
  const res=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?1024:2048);
  sunLight.shadow.mapSize.set(res,res);sunLight.shadow.normalBias=.11;sunLight.shadow.bias=-.00005;
  scene.add(sky,sunLight,sunLight.target,fill);
  scene.background=new T.Color(0xe2e9ee);
  const plane=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshLambertMaterial({color:0xd9e2e8}));
  plane.rotation.x=-PI/2;plane.receiveShadow=true;
  const grid=new T.GridHelper(4000,400,0x8293a3,0x8293a3);
  grid.material.transparent=true;grid.material.opacity=.21;grid.material.depthWrite=false;grid.position.y=.02;
  scene.add(plane,grid);
  const cube=new T.BoxGeometry(),edge=new T.EdgesGeometry(cube);
  const solid=new T.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const faded=new T.MeshLambertMaterial({transparent:true,opacity:.25,depthWrite:false});
  const edgeLines=[0xd77320,0x405e77,0x008f83].map(color=>{
   const m=new T.LineSegments(edge,new T.LineBasicMaterial({color}));scene.add(m);return m;
  });
  // 小范围接触阴影让楼座在阴面也能从网格上辨认。
  const base=new T.PlaneGeometry();
  base.rotateX(-PI/2);
  const shade=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st;void main(){vec2 r=abs(st-.5)*2.;float f=(1.-smoothstep(.45,1.,r.x))*(1.-smoothstep(.42,1.,r.y));gl_FragColor=vec4(.12,.20,.27,.27*f);}'
  });
  const tmp=new T.Object3D(),color=new T.Color();
  let capacity=0,walls,ghosts,feet;
  function reserve(n){
   if(n<=capacity)return;
   capacity=Math.max(n,capacity*2,32);
   for(const m of [walls,ghosts,feet])if(m){scene.remove(m);m.dispose()}
   walls=new T.InstancedMesh(cube,solid,capacity);
   ghosts=new T.InstancedMesh(cube,faded,capacity);
   feet=new T.InstancedMesh(base,shade,capacity);feet.renderOrder=-1;
   for(const m of [walls,ghosts,feet]){
    m.frustumCulled=false;m.castShadow=m.receiveShadow=m!==feet;scene.add(m);
   }
  }
  function render(ratio){
   const {target:t,boxes,point,sun,blocker,selected}=model;
   if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
    renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
   }
   const w=width/(2*px),h=height/(2*px);
   Object.assign(camera,{left:-w,right:w,bottom:-h,top:h});
   camera.position.set(eye.x*2300,focus+eye.z*2300,eye.y*2300);
   camera.up.set(-south*up,flat,-east*up);camera.lookAt(0,focus,0);camera.updateProjectionMatrix();
   grid.material.opacity=clamp(px*.09,.025,.18);
   const day=sun.z>0;
   sky.intensity=day?2.13:1.44;fill.intensity=day ? .55 : .4;
   sunLight.visible=day;
   if(day){
    sunLight.position.set(sun.x*1200,focus+sun.z*1200,sun.y*1200);
    sunLight.target.position.set(0,focus,0);
    sunLight.intensity=2.2-.85*sun.z;
    const r=clamp(1.1*Math.hypot(w,h)+focus,90,700);
    Object.assign(sunLight.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:1,far:2400});
    sunLight.shadow.camera.updateProjectionMatrix();
   }
   reserve(boxes.length+1);
   walls.count=ghosts.count=feet.count=0;
   const center={x:0,y:0,z:focus};
   function place(b){
    tmp.position.set(b.x,b.h/2,b.y);tmp.rotation.y=-b.a*rad;
    tmp.scale.set(b.w,b.h,b.d);tmp.updateMatrix();
    const ghost=b!==t&&(entry(b,point,eye)<Infinity||entry(b,center,eye)<Infinity);
    const mesh=ghost?ghosts:walls;
    mesh.setMatrixAt(mesh.count,tmp.matrix);
    const tint=b===t?0xffce85:b===blocker?0x8ca6bf:b===hover||b===selected?0xafdad7:0xf7f9fa;
    mesh.setColorAt(mesh.count++,color.set(tint));
    tmp.position.y=.035;tmp.scale.set(b.w*1.17+5,1,b.d*1.2+5);tmp.updateMatrix();
    feet.setMatrixAt(feet.count++,tmp.matrix);
   }
   place(t);for(const b of boxes)place(b);
   [t,blocker,selected||hover].forEach((b,i)=>{
    const m=edgeLines[i];m.visible=!!b;
    if(b){m.position.set(b.x,b.h/2,b.y);m.rotation.y=-b.a*rad;m.scale.set(b.w,b.h,b.d)}
   });
   for(const m of [walls,ghosts,feet]){
    m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true;
   }
   renderer.render(scene,camera);
  }
  function destroy(){
   for(const object of [cube,edge,base,solid,faded,shade,plane.geometry,plane.material,grid.geometry,grid.material,
     ...edgeLines.map(m=>m.material),walls,ghosts,feet,sunLight.shadow,renderer])object?.dispose();
  }
  return {render,destroy};
 }

 function drawFlat(){
  const {target,boxes,blocker,sun,selected}=model;
  const blocks=[...boxes,target];
  ctx.fillStyle=sun.z>0?'#e6ecf0':'#b8c6d3';ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(width/2,height/2);ctx.rotate(yaw);ctx.scale(px,px);
  if(sun.z>0){
   ctx.beginPath();
   for(const b of blocks){
    const c=Math.cos(b.a*rad),s=Math.sin(b.a*rad);
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[b.x+(i*b.w*c-j*b.d*s)/2,b.y+(i*b.w*s+j*b.d*c)/2]);
    const k=-Math.min(b.h/sun.z,10000),dx=sun.x*k,dy=sun.y*k;
    corners.forEach(([x,y],i)=>{
     const [u,v]=corners[(i+1)%4];
     if((u-x)*dy-(v-y)*dx>0)return;
     ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(u+dx,v+dy);ctx.lineTo(x+dx,y+dy);ctx.closePath();
    });
   }
   ctx.fillStyle='#687f985c';ctx.fill();
  }
  for(const b of blocks){
   ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.a*rad);
   ctx.fillStyle=b===target?'#ffda9f':b===blocker?'#97adc2':'#fff';
   ctx.strokeStyle=b===target?'#d77320':b===hover||b===selected?'#008f83':b===blocker?'#405e77':'#9baab7';
   ctx.lineWidth=(b===target||b===hover||b===selected?2:1)/px;
   ctx.fillRect(-b.w/2,-b.d/2,b.w,b.d);ctx.strokeRect(-b.w/2,-b.d/2,b.w,b.d);ctx.restore();
  }
  ctx.restore();
 }
 function dot(x,y,r,fill){
  ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fillStyle=fill;ctx.fill();
 }
 function drawHints(){
  const {point:p,sun,blocker,state}=model;
  const [x,y]=project(p.x,p.y,p.z);
  if(sun.z>0&&state!=='back'){
   const [dx,dy]=project(p.x+sun.x,p.y+sun.y,p.z+sun.z);
   const k=Math.hypot(dx-x,dy-y);
   if(k>.0001){
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy-y,dx-x));
    const cut=blocker?entry(blocker,p,sun)*k:0;
    const end=Math.max(Math.min(width,height)*.26,Number.isFinite(cut)?cut+28:0);
    function segment(a,b,stroke,dashed){
     ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(b,0);ctx.setLineDash(dashed?[5,5]:[]);
     ctx.strokeStyle='#ffffffe6';ctx.lineWidth=4;ctx.stroke();
     ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
    }
    const start=Math.min(end,cut);
    if(start)segment(0,start,'#435e79',true);
    if(start<end){
     segment(start,end,'#ef8b12',false);
     ctx.translate(start+(end-start)*.34,0);ctx.beginPath();
     ctx.moveTo(0,0);ctx.lineTo(10,-5);ctx.lineTo(10,5);ctx.closePath();ctx.fillStyle='#e57908';ctx.fill();
     ctx.translate((end-start)*.66,0);dot(0,0,14,'#ffc13148');dot(0,0,9,'#fff');dot(0,0,7,'#ffb324');
    }
    ctx.restore();
   }
  }
  dot(x,y,13,'#ff821544');dot(x,y,8,'#fff');dot(x,y,5.5,'#f36b0c');
  ctx.save();ctx.translate(47,47);
  ctx.shadowColor='#1a334025';ctx.shadowBlur=8;ctx.shadowOffsetY=2;
  dot(0,0,25,'#fffffff2');ctx.shadowColor='transparent';
  ctx.rotate(Math.atan2(south,east*up));
  ctx.fillStyle='#304254';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('N',0,-9);
  ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(7,14);ctx.lineTo(0,10);ctx.lineTo(-7,14);ctx.fill();
  ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(7,14);ctx.lineTo(0,10);ctx.fillStyle='#96a7b5';ctx.fill();
  ctx.restore();
  if(sun.z>0){
   const angle=Math.atan2((sun.x*south+sun.y*east)*up,sun.x*east-sun.y*south);
   dot(47+25*Math.cos(angle),47+25*Math.sin(angle),4.5,'#ffa320');
  }
  if(!view){ctx.fillStyle='#405467';ctx.font='12px sans-serif';ctx.fillText('平面模式',22,92)}
 }

 function pick(e){
  if(!eye||!model||!width)return;
  const r=wrap.getBoundingClientRect(),u=(e.clientX-r.left-width/2)/px,v=(e.clientY-r.top-height/2)/px;
  const origin={x:2300*eye.x+u*east+v*south*up,y:2300*eye.y-u*south+v*east*up,z:focus+2300*up-v*flat};
  const ray={x:-eye.x,y:-eye.y,z:-eye.z};
  let nearest=entry(model.target,origin,ray),hit=null;
  for(const b of model.boxes){
   const distance=entry(b,origin,ray);
   if(distance<nearest){hit=b;nearest=distance}
  }
  return hit;
 }
 let moved=false;
 const pinch=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 wrap.onpointerdown=e=>{
  if(e.button!==0)return;
  moved=pointers.size>0;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});
  wrap.setPointerCapture(e.pointerId);wrap.style.cursor='grabbing';
 };
 wrap.onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p){
   if(!pointers.size&&e.pointerType==='mouse'){
    const next=pick(e);
    if(next!==hover){hover=next;wrap.style.cursor=hover?'pointer':'grab';schedule()}
   }
   return;
  }
  if(!moved&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<5)return;
  moved=true;hover=null;
  const old=pointers.size===2?pinch():0;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(old)zoom=clamp(zoom*pinch()/old,.24,5);
  else if(pointers.size===1){
   yaw-=dx*.009;
   if(view)pitch=clamp(pitch+dy*.007,12*rad,PI/2);
  }
  schedule();
 };
 wrap.onpointerup=wrap.onlostpointercapture=wrap.onpointercancel=e=>{
  if(!pointers.delete(e.pointerId)||pointers.size)return;
  wrap.style.cursor='grab';
  if(!moved&&e.type==='pointerup'){const b=pick(e);if(b)onPick?.(b)}
 };
 wrap.onpointerleave=()=>{if(hover){hover=null;wrap.style.cursor='grab';schedule()}};
 wrap.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*(e.deltaMode ? .05 : .0015)),.24,5);schedule()};
 const resize=new ResizeObserver(schedule);resize.observe(wrap);
 return {update,reset,plan,destroy(){cancelAnimationFrame(frame);resize.disconnect();view?.destroy();wrap.remove();delete container.dataset.view;model=null}};
}
