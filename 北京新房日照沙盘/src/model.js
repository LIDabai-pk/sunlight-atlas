// Local metres, x along the main frontage, y inland from its south face.
// All solids are authored unrotated about their own centre. Convert once for rays.
globalThis.Site=(()=>{
 const C=PROJECT,{plots,lat,lon,axis}=C;
 const sections=[],blocks=[],amenities=[],neighbors=[],renders=sections;
 const relief={enabled:true,groups:[]},eaves={depth:C.default.eaves,sets:{0:[],0.6:[],1.2:[],1.8:[]}};
 const get=id=>sections.find(b=>b.id===String(id));
 const valid=(b,f,u)=>Number.isInteger(f)&&f>0&&f<=b.n&&!!b.spans[u]&&!(C.disabled?.[b.id]?.[f]||[]).includes(u);
 const available=(b,f)=>b.spans.some((_,i)=>valid(b,f,i));
 const bearing=b=>(180-axis-b.angle+360)%360;
 function xy(b,x,y){
   return [b.x+(x-b.x)*b.c-(y-b.y)*b.s, b.y+(y-b.y)*b.c+(x-b.x)*b.s];
 }
 function world(b,a){
   const [x,y]=xy(b,a.x,a.y);
   const o={...a,x,y,angle:b.angle};
   if(a.children)o.children=a.children.map(child=>world(b,child));
   if(a.faces)o.faces=a.faces.map(q=>q.map((v,i)=>i===4?v:[...xy(b,v[0],v[1]),v[2]]));
   return o;
 }
 for(const row of C.homes){
   const [no,x,y,w,d,n,h,count,base=0,phase='住宅区',angle=0]=row;
   const id=String(no),name=id.replace(/^(\d+)([东西南北中].*)$/,'$1 号楼 · $2段')+( /^\d+[东西南北中]/.test(id)?'':' 号楼');
   const r=angle*Math.PI/180,front=y-d/2,main=d-1.8,cores=[],spans=[],pieces=[];
   const nc=C.coreCount?.[id]??Math.ceil(count/2);
   for(let i=0;i<nc;i++)cores.push({ofs:w*((i+.5)/nc-.5),width:w/nc});
   for(let i=0;i<count;i++)spans.push({ofs:w*((i+.5)/count-.5),width:w/count});
   const b={x,y,w,d,n,h,base,phase,angle,r,c:Math.cos(r),s:Math.sin(r),front,main,cores,spans,pieces,units:spans,
     id,uid:id,no:id,title:name,name,parent:id,top:base+h,homeH:h,zero:base,grade:base,shoulder:main,pitch:C.floorPitch?.[id]??h/n,rear:0};
   b.first=C.firstPitch?.[id]??b.pitch;
   // 户位和窗带沿楼栋局部 +x 排列，转角楼的 +x 可能指北。
   const dir=((axis+angle)%360+360)%360;
   b.order=['西东','南北','东西','北南'][Math.floor((dir+45)/90)%4];
   const [start,end]=b.order;
   b.unitLabels=({1:['整层'],2:[start+'户',end+'户'],3:[start+'户','中户',end+'户'],
     4:[start+'边户',start+'中户',end+'中户',end+'边户']})[count]||spans.map((_,i)=>'户位 '+(i+1));
   b.merged=C.mergedUnits?.[id]||{};
   b.mergedGroup=(f,u)=>b.merged[f]?.find(g=>g.includes(u));
   b.upper=C.setbacks?.[id];
   b.representative=(f,u)=>b.mergedGroup(f,u)||b.upper&&f>b.upper.after;
   b.specialLabel=(f,u)=>{
     const comb=b.mergedGroup(f,u);
     if(comb)return comb[0]===u?'合户':'已合并';
     if(b.upper&&f>b.upper.after){
       if(!valid(b,f,u))return '退台';
       // 仅两端均退台且各保留一个点时按两侧称呼，单侧退台保留原编号。
       if(b.upper.left&&b.upper.right&&spans.filter((_,i)=>valid(b,f,i)).length===2)
         return (spans.findIndex((_,i)=>valid(b,f,i))===u?start:end)+'侧户';
       return '户位 '+(u+1);
     }
   };
   for(const [f,groups] of Object.entries(b.merged)){
     for(const g of groups)if(!valid(b,+f,g[0])||g.slice(1).some(i=>!b.spans[i]||valid(b,+f,i)))throw Error('合户与采样表不符 '+id+' '+f);
   }
   if(b.upper){
     const {left,right,height,after}=b.upper;
     if(!(left>=0&&right>=0&&left+right<w&&height>0&&height<h&&after>0&&after<n))throw Error('退台参数错误 '+id);
     b.roofWidth=w-left-right;b.roofX=x+(left-right)/2;
     // 输入和输出均为楼栋旋转前的局部米坐标，z 为相对于项目基准面的高度。
     b.clip=(a,margin=0)=>{
       const z=base+height,top=a.base+a.h;
       if(top<=z)return [a];
       const pieces=[];
       if(a.base<z)pieces.push({...a,h:z-a.base});
       const lo=Math.max(a.x-a.w/2,b.roofX-b.roofWidth/2-margin);
       const hi=Math.min(a.x+a.w/2,b.roofX+b.roofWidth/2+margin);
       const floor=Math.max(z,a.base);
       if(hi-lo>.0001&&top>floor)pieces.push({...a,x:(lo+hi)/2,w:hi-lo,base:floor,h:top-floor});
       return pieces;
     };
   }
   b.level=f=>f===0?0:f*b.pitch+(b.first-b.pitch);
   if(!(b.pitch>0&&b.first>0)||b.level(n)>h+.015)throw Error(C.project+' '+id+' 层距超高');
   pieces.push({id,x,y:front+main/2,w,d:main,base,h});
   for(const a of cores){
     const cx=x+a.ofs,cy=front+main;
     pieces.push({id,x:cx,y:cy+.46,w:a.width*.6,d:.92,base,h},{id,x:cx,y:cy+1.36,w:a.width*.31,d:.88,base,h});
   }
   if(b.upper)b.pieces=pieces.flatMap(a=>b.clip(a));
   sections.push(b);blocks.push(...b.pieces.map(a=>world(b,a)));
   if(base>0)blocks.push({id:id+'号楼基座',x,y,w,d,h:base,angle,base:0,slab:true});
 }
 for(const [rows,dest] of [[C.facilities,amenities],[C.near,neighbors]])for(const [id,x,y,w,d,h,angle=0,base=0] of rows)dest.push({id,x,y,w,d,h,angle,base});
 blocks.push(...amenities);
 function point(b,f,u,sample=-1){
   if(!b||!valid(b,f,u))throw Error('楼层或户位不可选');
   const a=sample<0?null:v9Bays(b,u,f)[sample];
   const shift=a?a.px-b.x+(a.end?-a.dir*(Math.min(.83,a.width*(a.j===1?.16:.13))+.07)/2:0):b.spans[u].ofs;
   const z=b.base+(b.level(f-1)+b.level(f))*.5,dep=relief.enabled?(a?a.depth:b.samples[u]):0;
   const p=Solar.windowPoint(b,z,shift);
   p.x+=b.s*dep;p.y-=b.c*dep;
   return p;
 }
 // SHARED_FACADE_GEOMETRY
 const extent=Math.max(...plots.flat().map(([x,y])=>Math.hypot(x,y)),...sections.map(b=>Math.hypot(b.x,b.y)+b.w/2));
 return {sections,renders,buildings:sections,point,valid,available,bearing,xy,plots,get,wings:b=>[b],sectionAt:b=>b,blocks,amenities,
  neighbors,surroundings:context=>context?neighbors:[],relief,eaves,lat,lon,axis,extent};
})();

