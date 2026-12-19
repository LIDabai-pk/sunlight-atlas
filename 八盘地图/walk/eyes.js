function setEyeButtons(){
  const walk=eye?.kind==='walk',win=eye?.kind==='window',moving=walk&&eye.stop!=='aerial';
  stage.classList.toggle('eye',!!eye);stage.classList.toggle('walking',moving);
  $('walkBar').hidden=!walk;$('walkKeys').hidden=!moving;$('eyeCaption').hidden=!win;
  toggle($('walk'),walk);toggle($('outlook'),win);
  $('compass').setAttribute('aria-label',win?'回到主立面窗景':'朝向正北');
  if(!eye)return;
  for(const key of ['persp','plan','facade'])toggle($(key),false);
  $('detailBar').hidden=true;
  stage.classList.remove('solo','flat');
  $('walkBar').querySelectorAll('button').forEach(el=>toggle(el,el.dataset.stop===eye.stop));
  const hint=moving?'拖动环视 · WASD 移动':win?'拖动环视 · 滚轮变焦':'拖动转向 · 滚轮变焦';
  $('hint').innerHTML='<i>'+icon('mouse')+'</i>'+hint;
  if(win)$('eyeCaption').textContent=current().name.replace(/ /g,'')+' · '+model.floor+'层 '+unitLabel(current(),model.unit,model.floor)+' · '+sampleName();
}
