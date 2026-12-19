'use strict';

const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd();
const controls=read('controls.js'),eyes=read('eyes.js'),navigation=read('navigation.js'),bar=read('stops.html'),css=read('walk.css');

module.exports=function enable(html,id){
 if(html.includes('function makeGroundWalk('))return html;
 const stops=require('../gardens/integrate.cjs').data(id).stops;
 const patch=(a,b)=>{
  const p=html.indexOf(a);
  if(p===-1||html.lastIndexOf(a)!==p)throw Error(id+' 找不到唯一漫游插入点 '+a.slice(0,70));
  html=html.slice(0,p)+b+html.slice(p+a.length);
 };
 const replaceRange=(from,to,next)=>{
  const start=html.indexOf(from),end=html.indexOf(to,start);
  if(start<0||end<=start)throw Error(id+' 找不到漫游控制代码 '+from);
  patch(html.slice(start,end),next+'\n');
 };
 patch('</head>','<style>\n'+css+'\n</style></head>');
 patch('<button id="outlook"','<button id="walk" title="园林漫游，也可前往所选楼栋的楼下"><i data-icon="walkV9"></i><span>园林<span class="v9long">漫游</span></span></button><button id="outlook"');
 patch('<div id="eyeCaption" class="float" hidden></div>',bar.replace('云瀑庭院',stops[0][0]).replace('三层云梯',stops[1][0]).replace('林下花园',stops[2][0]).replace('前往所选楼栋南侧','前往所选楼栋的主立面下方'));
 patch(" outV9:'"," walkV9:'<path d=\"M2 9q10-1 10-7 1 6 10 7l-2 2H4ZM6 11v9m12-9v9M3 21h18M8 16h8M12 3V1\"/>',\n outV9:'");
 patch('<h3>日照怎样计算</h3>','<h3>园林与窗外</h3><p>选“园林漫游”可切换地点，拖动环视，按 W、A、S、D 或屏幕上的方向键移动。选“楼下”可跟随当前户位，选“窗外”可从所选楼层和窗带向外看。点“三维沙盘”或按 Esc 返回。</p><p>各盘园林参考规划和公开图像重建。详见楼盘切换菜单里的园林与立面资料，未披露的植物、铺装及设施为示意。窗景依赖楼位、层高、窗位和周边建模范围，仅供空间关系参考。</p><h3>日照怎样计算</h3>');
 patch(' return {draw,pick,project};',navigation+'\n return {draw,pick,project,...makeGroundWalk(Site,land,'+JSON.stringify(stops)+')};');
 patch('scene.fog=eye?skyFog:null;', "scene.fog=eye?skyFog:null; skyFog.density=eye?.stop==='aerial'?.00041:.0039;");
 // Give the aerial view enough depth precision to separate the two ground planes.
 patch('camera=firstPerson; configureEyeV9(', "camera=firstPerson; camera.near=eye.stop==='aerial'?1.5:.065; configureEyeV9(");
 patch('const radius=eye?', "const radius=eye&&eye.stop!=='aerial'?");
 patch('const focus=eye?', "const focus=eye&&eye.stop!=='aerial'?");
 patch('let eye=null,returnView=null;', "let eye=null,returnView=null,lastGarden='south',moveFrame=0,lastMove=0;\nconst heldV9=new Set(),padV9=Array.from(document.querySelectorAll('[data-move]'));");
 replaceRange('function setEyeButtons(){','function enterEye(',eyes+'\n'+enterGarden.toString());
 patch("function enterEye(kind='window',stop='window',keep=false){","function enterEye(kind='window',stop='window',keep=false){\n  if(kind==='walk')return enterGarden(stop);\n  endWalkV9();");
 patch("function refreshEye(){if(eye)enterEye('window','window',true)}","function refreshEye(){if(eye?.kind==='window')enterEye('window','window',true);else if(eye?.stop==='home')enterGarden('home')}");
 // Keep the sill and guardrail in the lower field of view. Solar samples stay at the window midpoint.
 if(id==='hejing')patch("y:p.y+p.ny*dist,z:p.z,fov:keep?", "y:p.y+p.ny*dist,z:p.z+1.64-b.pitch/2,fov:keep?");
 patch('  eye=null;setEyeButtons();','  endWalkV9();eye=null;setEyeButtons();');
 patch('eye.yaw=Math.PI-current().r;render()', "eye.yaw=eye.kind==='window'?Math.PI-current().r:S.axis*DEG;render()");
 patch("'窗外示意':'日照模拟'", "'窗外示意':eye?'漫游示意':'日照模拟'");
 replaceRange("$('outlook').onclick=()=>enterEye('window');",'makeSelectors();fields();resize();dateChange(model.date);',controls);
 patch("if(!fallback&&location.hash==='#window')","if(!fallback&&location.hash==='#garden')enterEye('walk','south');\nif(!fallback&&location.hash==='#window')");
 return html;
};

function enterGarden(stop){
  if(fallback)return;
  const position=stop==='home'?engine.homePose(current(),pt()):stop==='aerial'?engine.aerialPose(view.w,view.h):engine.poses[stop];
  if(!position){
    notify('此处没有足够的站立空间，已切换到窗外视角');
    return enterEye('window');
  }
  cancelMove();closeMenus();endWalkV9();
  if(!eye)returnView=view.solo?saved:view.plan?null:{...view};
  view.solo=false;view.plan=false;
  lastGarden=stop;
  const [[x,y,z],[tx,ty,tz],fov]=position;
  eye={kind:'walk',stop,x,y,z,fov,yaw:Math.atan2(tx-x,ty-y),pitch:Math.atan2(tz-z,Math.hypot(tx-x,ty-y))};
  setEyeButtons();render();
}
