function advanceV9(forward,right){
  const c=Math.cos(eye.yaw),s=Math.sin(eye.yaw);
  const dx=s*forward+c*right,dy=c*forward-s*right;
  const move=(x,y)=>{
    const h=engine.surface(x,y);
    if(h===null||Math.abs(h+1.64-eye.z)>.58)return false;
    eye.x=x;eye.y=y;eye.z=h+1.64;
    return true;
  };
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.094));
  for(let k=0;k<steps;k++){
    if(!move(eye.x+dx/steps,eye.y+dy/steps)){
      if(dx)move(eye.x+dx/steps,eye.y);
      if(dy)move(eye.x,eye.y+dy/steps);
    }
  }
  render();
}
function stepV9(now){
  moveFrame=0;
  if(!heldV9.size||eye?.kind!=='walk'||eye.stop==='aerial')return;
  const f=Number(heldV9.has('KeyW'))-Number(heldV9.has('KeyS'));
  const r=Number(heldV9.has('KeyD'))-Number(heldV9.has('KeyA'));
  const travel=clamp(now-lastMove,0,135)*.00355/Math.max(1,Math.hypot(f,r));
  lastMove=now;
  if(f||r)advanceV9(f*travel,r*travel);
  moveFrame=requestAnimationFrame(stepV9);
}
function holdV9(code,down){
  if(down){
    if(heldV9.has(code))return;
    heldV9.add(code);
    if(!moveFrame){
      lastMove=performance.now();
      advanceV9(code==='KeyW'?.31:code==='KeyS'?-.31:0,code==='KeyD'?.31:code==='KeyA'?-.31:0);
      moveFrame=requestAnimationFrame(stepV9);
    }
  }else heldV9.delete(code);
  padV9.forEach(el=>el.classList.toggle('active',heldV9.has(el.dataset.move)));
}
function endWalkV9(){
  cancelAnimationFrame(moveFrame);moveFrame=0;heldV9.clear();
  padV9.forEach(el=>el.classList.remove('active'));
}
for(const el of padV9){
  const code=el.dataset.move;
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);holdV9(code,true)};
  el.onpointercancel=el.onlostpointercapture=el.onpointerup=()=>holdV9(code,false);
  el.onclick=e=>{if(!e.detail){holdV9(code,true);holdV9(code,false)}};
}
window.addEventListener('blur',endWalkV9);
document.addEventListener('visibilitychange',endWalkV9);
document.addEventListener('keydown',e=>{
  if(eye?.kind!=='walk'||eye.stop==='aerial'||$('modal').open||e.target.matches('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!['KeyW','KeyS','KeyA','KeyD'].includes(e.code))return;
  e.preventDefault();holdV9(e.code,true);
});
document.addEventListener('keyup',e=>{if(heldV9.has(e.code))holdV9(e.code,false)});
$('walk').onclick=()=>enterEye('walk',lastGarden);
$('outlook').onclick=()=>enterEye('window');
$('walkBar').querySelectorAll('button').forEach(el=>el.onclick=()=>enterEye('walk',el.dataset.stop));
if(fallback){
  stage.classList.add('compat');
  $('walk').hidden=$('outlook').hidden=true;
}
