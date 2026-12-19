// Walking uses the same metric coordinates as the daylight calculations.
// Keep the geometric daylight solver independent of rendered planting and furniture.
function makeGroundWalk(site,land,stops) {
 const barriers=[],trees=land.trees;
 function rect(x,y,w,d,r=0,pad=.24) {
  barriers.push({x,y,u:w*.5+pad,v:d*.5+pad,c:Math.cos(r),s:Math.sin(r)});
 }
 for(const b of site.sections)rect(b.x,b.y,b.w,b.d,b.r,1.04);
 for(const {x,y,w,d,angle,base,h} of site.amenities){
  const r=angle*Math.PI/180;
  if(base-(land.gradeAt?.(x,y)||0)<2)rect(x,y,w,d,r,.37);
  else if(h<1)for(const sx of [-1,1])for(const sy of [-1,1]){
    const dx=sx*(w*.5-.34),dy=sy*(d*.5-.34);
    rect(x+Math.cos(r)*dx-Math.sin(r)*dy,y+Math.sin(r)*dx+Math.cos(r)*dy,.26,.26,r);
  }
 }
 for(const [x,y,r] of land.cars)rect(x,y,4.26,1.84,r);
 for(const [[x,y],[u,v]] of land.walls)rect((x+u)/2,(y+v)/2,Math.hypot(u-x,v-y),.5,Math.atan2(v-y,u-x),.32);
 for(const b of land.walkBlocks||[])rect(b.x,b.y,b.w,b.d,(b.angle||0)*Math.PI/180);
 function inside(points,x,y){
   let yes=false;
   for(let i=0,j=points.length-1;i<points.length;j=i++){
     const [u,v]=points[i],[a,b]=points[j];
     if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)yes=!yes;
   }
   return yes;
 }
 function surface(x,y,margin=0) {
   if(!site.plots.some(p=>inside(p,x,y)))return null;
   for(const b of barriers){
     const dx=x-b.x,dy=y-b.y;
     if(Math.abs(dx*b.c+dy*b.s)<b.u+margin&&Math.abs(dy*b.c-dx*b.s)<b.v+margin)return null;
   }
   for(const tree of trees)if((x-tree.x)**2+(y-tree.y)**2<(.38+tree.r*.035+margin)**2)return null;
   return land.levelAt(x,y,margin);
 }
 function groundPose(index){
   const [,u,v,dx,dy,z]=stops[index];
   const tx=u,ty=v;
   // Check space for the first few steps, even when set dressing has changed.
   for(const margin of (z<0?[.22,0]:[.34,.1,0])){
    for(const delta of [0,-.085,.085,-.19,.19,-.35,.35,-.57,.57,-1.57,1.57,3.14]){
     const a=Math.atan2(dy,dx)+delta;
     for(const adjustment of [0,.65,-.65,1.5,2.5,4]){
       const r=Math.hypot(dx,dy)+adjustment,x=tx+r*Math.cos(a),y=ty+r*Math.sin(a);
       const base=surface(x,y,margin);
       if(base===null||base<-.6&&z>0&&margin>.1||z<0&&base>-.6)continue;
       if(margin>0&&trees.some(t=>{
         const u=t.x-x,v=t.y-y,d=((tx-x)*u+(ty-y)*v)/r;
         return d>0&&d<r&&Math.abs((ty-y)*u-(tx-x)*v)/r<.75+margin*.44;
       }))continue;
       const local=land.gradeAt?.(tx,ty)||0;
       if(Math.abs((land.gradeAt?.(x,y)||0)-local)>.58)continue;
       return [[x,y,1.64+base],[tx,ty,z+local],r>30?45:r>19?56:66];
     }
    }
   }
 }
 function homePose(b,p){
  const targetX=p.x,targetY=p.y;
  let best=null,score=Infinity;
  // In local facade coordinates, search on both sides of the selected bay.
  for(const d of [15,12,18,9,7,5,3.5,2,1.25])for(const l of [0,-1.6,1.6,-3.2,3.2,-5,5,-8,8,-12,12,-16,16,-22,22,-30,30]){
   const x=targetX+p.nx*d+b.c*l,y=targetY+p.ny*d+b.s*l;
   if(surface(x,y)===null||Math.abs((land.gradeAt?.(x,y)||0)-(land.gradeAt?.(b.x,b.y)||0))>.58)continue;
   const distance=Math.hypot(d,l);
   let s=Math.abs(d-15)+Math.abs(l)*1.3+(surface(x,y,.65)===null?6:0);
   if(s>=score)continue;
   // Prefer clear views between trunks and avoid looking along a wall.
   for(const tree of trees){
    const a=tree.x-x,c=tree.y-y,t=(a*(targetX-x)+c*(targetY-y))/distance;
    const side=Math.abs(a*(targetY-y)-c*(targetX-x))/distance;
    if(t>0&&t<distance&&side<1.1)s+=8;
    if(t<7&&t>-1&&side<tree.r+.4)s+=Math.max(0,7-Math.abs(t))*(1-side/(tree.r+.4))*4;
   }
   if(s>=score)continue;
   score=s;
   best=[[x,y,1.64+surface(x,y)],[targetX,targetY,1.64+distance*.395+(land.gradeAt?.(x,y)||0)],68];
  }
  return best;
 }
 const pts=site.plots.flat(),X=pts.map(v=>v[0]),Y=pts.map(v=>v[1]);
 const cx=(Math.min(...X)+Math.max(...X))/2,cy=(Math.min(...Y)+Math.max(...Y))/2;
 // Frame both plots in the tall north/south development, even on a narrow phone.
 function aerialPose(w,h){
   const aspect=w/h,vertical=Math.max(...Y)-Math.min(...Y)>(Math.max(...X)-Math.min(...X))*1.6;
   const yaw=vertical&&aspect>1?-1.01:-.20,pitch=-1.02;
   const sy=Math.sin(yaw),cyaw=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
   const z=Math.max(...site.sections.map(b=>b.top))*.38;
   const fov=52,tan=Math.tan(fov*Math.min(1.37,Math.max(1,Math.pow(1/aspect,.61)))*Math.PI/360);
   let distance=0;
   function include(x,y,height){
     const dx=x-cx,dy=y-cy,dh=height-z;
     const forward=sy*dx+cyaw*dy,depth=cp*forward+sp*dh;
     const sx=Math.abs(cyaw*dx-sy*dy),sz=Math.abs(-sp*forward+cp*dh);
     distance=Math.max(distance,Math.max(sx/(.92*aspect),sz/(w<610?.57:.64))/tan-depth);
   }
   for(const [x,y] of pts)include(x,y,0);
   for(const b of site.sections)for(const i of [-1,1])for(const j of [-1,1]){
     include(b.x+(b.w*b.c*i-b.d*b.s*j)*.5,b.y+(b.w*b.s*i+b.d*b.c*j)*.5,b.top);
   }
   return [[cx-distance*sy*cp,cy-distance*cyaw*cp,z-distance*sp],[cx,cy,z],fov];
 }
 const poses={south:groundPose(0),lounge:groundPose(1),east:groundPose(2)};
 return {surface,homePose,poses,aerialPose};
}
