/* Optional samples use the centers of the modelled panes in west-to-east order.
   The default is the unchanged V8 dwelling midpoint. No room use is inferred. */
function v9Bays(b,u){
  return (b.bays||b.body.bays).filter(a=>a.i===u).sort((a,z)=>a.px-z.px);
}
function v9Point(b,f,u,sample=-1){
  const p=Site.point(b,f,u);
  if(sample<0)return p;
  const segment=Site.sectionAt(b,f),a=v9Bays(segment,u)[sample];
  if(!a)return p;
  const casing=Math.min(.83,a.width*(a.j===1?.16:.13));
  p.x=a.px+(a.end?-a.dir*(casing+.07)/2:0);
  p.y=segment.front-.001-(Site.relief.enabled?a.depth:0);
  return p;
}
function v9Seasons(date){
  return ['winter','spring','summer','autumn'][Math.floor((Number(date.slice(5,7))%12)/3)];
}
const v9SeasonName={spring:'春花',summer:'夏荫',autumn:'秋色',winter:'冬雪'};
function configureEyeV9(camera,eye,w,h,bar){
  const compact=w<610;
  const top=compact?90:108,bottom=bar+(compact?54:39);
  const aspect=w/h;
  camera.aspect=aspect;
  camera.fov=Math.min(97,eye.fov*(aspect<1?Math.min(1.37,Math.pow(1/aspect,.61)):1));
  camera.setViewOffset(w,h,0,Math.min(h*.12,Math.max(0,(bottom-top)*.5)),w,h);
  camera.updateProjectionMatrix();
  camera.position.set(eye.x,eye.z,-eye.y);
  const co=Math.cos(eye.pitch);
  camera.lookAt(eye.x+co*Math.sin(eye.yaw),eye.z+Math.sin(eye.pitch),-eye.y-co*Math.cos(eye.yaw));
  camera.updateMatrixWorld();
}
function v9WalkSurface(garden,land,x,y){
  if(x < -112 || x > 112 || y < -115 || y > 104)return null;
  if(garden.blocked(x,y))return null;
  // A lower deck may share plan coordinates with a ground-level canopy.
  const z=garden.level(x,y);
  if(z<0) return z;
  for(const b of Site.sections){
    if(Math.abs(x-b.x)<b.w*.5+.65&&y>b.front-1.1&&y<b.front+b.d+1.85)return null;
  }
  for(const a of Site.amenities){
    if(!a.canopy&&Math.abs(x-a.x)<a.w*.5+.35&&Math.abs(y-a.y)<a.d*.5+.35)return null;
  }
  for(const [a,b] of land.walls){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
    if((x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2<.26)return null;
  }

  for(const t of land.trees)if((x-t.x)**2+(y-t.y)**2<.15)return null;

  return z||0;
}
