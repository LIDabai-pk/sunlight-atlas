/* Optional samples use the centers of the modelled panes in west-to-east order.
   The default is the unchanged V8 dwelling midpoint. No room use is inferred. */
function v9Bays(b,u,f){
  const group=b.mergedGroup?.(f,u);
  return (b.bays||b.body.bays).filter(a=>group?group.includes(a.i):a.i===u).sort((a,z)=>a.px-z.px);
}
function v9Point(b,f,u,sample=-1){
  return Site.point(b,f,u,sample);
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
