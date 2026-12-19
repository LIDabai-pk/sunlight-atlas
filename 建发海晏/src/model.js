// Draw and trace in the same local coordinates. Projection to/from true north is handled in solar.js and ui.js.
globalThis.Site = (() => {
 const C=HAIYAN, {datum,lat,lon,axis}=C, [u0,v0]=C.origin, k=C.pxPerMeter;
 const px=u=>(u-u0)/k, py=v=>(v0-v)/k;
 const plots=[C.boundary.map(([u,v])=>[px(u),py(v)])];
 const sections=[],renders=[],blocks=[],platforms=[],neighbors=[],amenities=[];
 const relief={enabled:true,groups:[]}, eaves={depth:C.default.eaves,sets:{0:[],1.2:[],1.8:[],2.4:[]}};
 const get=id=>sections.find(a=>a.id===String(id));
 const wings=b=>[b];
 function rect(l,r,t,b){
   const front=py(b),d=(b-t)/k;
   return {x:px((l+r)/2),y:front+d/2,front,d,w:(r-l)/k};
 }
 for (const [no,l,r,t,bottom,n,h,zero,pitch,units,lower,recess] of C.homes) {
   const id=String(no),name=no+' 号楼',grade=zero-datum;
   const b={id,no,parent:id,phase:Math.ceil(no/4),title:name,name,n,h,zero,homeH:h,base:grade,grade,deck:0,
     pitch,units,lower,recess,wing:'',top:grade+h,open:false,...rect(l,r,t,bottom)};
   // No. 5 comprises a wide west apartment and a separate 2-home east core.
   const split=no===5?(1249-l)/(r-l):0;
   const edges=no===5?[0,split,(1+split)*.5,1]:Array.from({length:units.length+1},(_,i)=>i/units.length);
   b.spans=units.map((_,i)=>({width:b.w*(edges[i+1]-edges[i]),ofs:b.w*((edges[i]+edges[i+1])/2-.5)}));
   b.cores=no===5?[{ofs:b.w*(split/2-.5),width:b.w*split},{ofs:b.w*split/2,width:b.w*(1-split)}]:
     no===2?[{ofs:-b.w/4,width:b.w/2},{ofs:b.w/4,width:b.w/2}]:[{ofs:0,width:b.w}];
   b.main=b.d-1.8;
   // Keep the height of the lower roof independent from the nominal residential pitch.
   function component(isTop){
     const step=isTop?recess:0,base=grade+(isTop?lower:0),ht=isTop?h-lower:(lower||h);
     const layers=isTop?1:n-(lower?1:0),depth=b.d-step;
     const a={...b,uid:id+(isTop?'-pent':'-body'),isTop,under:!!lower&&!isTop,front:b.front+step,
         d:depth,y:b.y+step/2,main:depth-1.8,shoulder:depth-1.8,base,top:base+ht,h:ht,homeH:ht,
         grade:isTop?0:grade,n:layers,pitch:isTop?ht:pitch,rear:0,pieces:[],joinW:false,joinE:false};
     a.pieces.push({id,x:a.x,y:a.front+a.main/2,w:a.w,d:a.main,base,h:ht});
     for(const core of a.cores){
       const cx=a.x+core.ofs,cy=a.front+a.main;
       a.pieces.push({id,x:cx,y:cy+.46,w:core.width*.61,d:.92,base,h:ht},
         {id,x:cx,y:cy+1.36,w:core.width*.31,d:.88,base,h:ht});
     }
     blocks.push(...a.pieces);renders.push(a);
     return a;
   }
   b.body=component(false);b.pent=lower?component(true):null;
   sections.push(b);
 }
 for(const [id,l,r,t,b,h,zero] of C.facilities)amenities.push({id,...rect(l,r,t,b),h,base:zero-datum});
 blocks.push(...amenities);
 for(const [no,x,y,w,d,h,zero] of C.west)neighbors.push({id:'臻澐 '+no+' 号楼',x,y,w,d,h,base:zero-datum,angle:0});
 for(const [id,x,y,w,d,h,angle] of C.near)neighbors.push({id,x,y,w,d,h,angle,base:0});
 const sectionAt=(b,f)=>f===b.n && b.pent ? b.pent : b.body;
 function point(b,f,u){
   if (!b || !Number.isInteger(f)||f<1||f>b.n||!b.spans[u])throw Error('楼层或户位不存在');
   const a=sectionAt(b,f), z=a.base+((a.isTop?1:f)-.5)*a.pitch;
   const p=Solar.windowPoint(a,z,a.spans[u].ofs);
   if(relief.enabled)p.y-=a.samples[u];
   return p;
 }
 // SHARED_FACADE_GEOMETRY
 return {datum,sections,buildings:sections,renders,platforms,wings,eaves,relief,plots,blocks,neighbors,
   amenities,get,point,sectionAt,lat,lon,axis};
})();
