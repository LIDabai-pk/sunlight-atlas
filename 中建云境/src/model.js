// Plan coordinates use metres, east / north / elevation. The statutory drawings number some buildings differently from the sales plans.
globalThis.Site=(()=>{
 const C=YUNJING,{datum,lat,lon,axis,zero}=C,[u0,v0]=C.origin,k=C.pxPerMeter;
 const px=u=>(u-u0)/k,py=v=>(v0-v)/k;
 const plots=[C.boundary.map(([u,v])=>[px(u),py(v)])];
 const sections=[],renders=[],blocks=[],platforms=[],neighbors=[],amenities=[];
 const relief={enabled:true,groups:[]},eaves={depth:C.default.eaves,sets:{0:[],0.6:[],1.2:[],1.8:[]}};
 const get=id=>sections.find(a=>a.id===String(id));
 const wings=b=>[b];
 function rect(l,r,t,bottom){
   const front=py(bottom),d=(bottom-t)/k;
   return {x:px((l+r)/2),y:front+d/2,front,d,w:(r-l)/k};
 }
 for(const [no,planNo,l,r,t,bottom,n,h,lower,recess,widthRef,units,topUnits] of C.homes){
   const id=String(no),name=no+' 号楼',grade=zero-datum;
   const pitch=lower?lower/(n-1):h/n;
   const b={id,no,planNo,widthRef,parent:id,phase:no<=5?1:no<=9?2:no<=12?3:4,title:name,name,n,h,zero,homeH:h,
     base:grade,grade,deck:0,pitch,units,topUnits,lower,recess,wing:'',top:grade+h,open:false,...rect(l,r,t,bottom)};
   // The joining wall fixes the two core widths. Scale each pair to its share of the total width.
   const cw=C.coreWidths[no]||Array(units.length/2).fill(1),total=cw.reduce((v,a)=>v+a,0);
   let left=-b.w/2;b.cores=[];b.spans=[];
   for(let i=0;i<cw.length;i++){
     const width=b.w*cw[i]/total,first=width*units[2*i]/(units[2*i]+units[2*i+1]);
     b.cores.push({ofs:left+width/2,width});
     b.spans.push({width:first,ofs:left+first/2},{width:width-first,ofs:left+(width+first)/2});
     left+=width;
   }
   b.main=b.d-1.8;
   function component(isTop){
     const cut=isTop?recess:0,base=grade+(isTop?lower:0),ht=isTop?h-lower:(lower||h);
     const layers=isTop?1:n-Number(!!lower),depth=b.d-cut;
     const a={...b,uid:id+(isTop?'-pent':'-body'),isTop,under:!!lower&&!isTop,front:b.front,
       d:depth,y:b.y-cut/2,main:depth-1.8,shoulder:depth-1.8,base,top:base+ht,h:ht,homeH:ht,
       grade:isTop?0:grade,n:layers,pitch:ht/layers,rear:0,pieces:[],joinW:false,joinE:false};
     a.pieces.push({id,x:a.x,y:a.front+a.main/2,w:a.w,d:a.main,base,h:ht});
     for(const core of a.cores){
       const cx=a.x+core.ofs,cy=a.front+a.main;
       a.pieces.push({id,x:cx,y:cy+.46,w:core.width*.61,d:.92,base,h:ht},
         {id,x:cx,y:cy+1.36,w:core.width*.31,d:.88,base,h:ht});
     }
     blocks.push(...a.pieces);renders.push(a);return a;
   }
   b.body=component(false);b.pent=lower?component(true):null;
   sections.push(b);
 }
 for(const [id,l,r,t,b,h,z,kind] of C.facilities)amenities.push({id,...rect(l,r,t,b),h,base:z-datum,kind,canopy:kind==='canopy'});
 blocks.push(...amenities);
 for(const [id,x,y,w,d,h,angle,z] of C.near)neighbors.push({id,x,y,w,d,h,angle,base:z-datum,south:id.startsWith('南邻')});
 const surroundings=(context,south=true)=>context?neighbors.filter(b=>south||!b.south):[];
 const sectionAt=(b,f)=>f===b.n&&b.pent?b.pent:b.body;
 function point(b,f,u){
   if(!b||!Number.isInteger(f)||f<1||f>b.n||!b.spans[u])throw Error('楼层或户位不存在');
   const a=sectionAt(b,f),z=a.base+((a.isTop?1:f)-.5)*a.pitch;
   const p=Solar.windowPoint(a,z,a.spans[u].ofs);
   if(relief.enabled)p.y-=a.samples[u];
   return p;
 }
 // SHARED_FACADE_GEOMETRY
 return {datum,sections,buildings:sections,renders,platforms,wings,eaves,relief,plots,blocks,neighbors,surroundings,
   amenities,get,point,sectionAt,lat,lon,axis};
})();
