'use strict';
// 通用和独立沙盘共用。仅包装 WebGL 的输出及交互调度，二维兼容层仍按自己的比例绘制。
// 这些函数以源码注入子页面，不依赖 Node 或外部资源。
function atlasSceneDraw(renderer,canvas,land,draw) {
  const nativeRatio=renderer.getPixelRatio();
  let previous='',released=false;
  canvas.addEventListener('webglcontextrestored',()=>{
    previous='';
    shadowKeyV9='';
  });
  canvas.releaseAtlasGL=()=>{
    if(released)return;
    released=true;
    renderer.dispose();
    renderer.forceContextLoss?.();
    land.canvas.width=land.canvas.height=1;
    canvas.width=canvas.height=1;
  };
  return (state,moving)=>{
    if(released)return;
    // CSS 尺寸、投影、拾取、日照及阴影分辨率均保持原值。
    const ratio=moving?Math.min(1.25,nativeRatio):nativeRatio;
    // preserveDrawingBuffer 保留上一帧。标签显隐是独立 DOM，无需再次绘制三维场景。
    // 将可就地修改的眼位及太阳向量按值比较，额外计入引擎读取的外部参数。
    const bar=state.eye||state.solo?document.getElementById('player').offsetHeight:0;
    const key=JSON.stringify([{...state,labels:undefined},Site.relief.enabled,Site.eaves.depth,bar,ratio]);
    if(key===previous)return;
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    draw(state);
    previous=key;
  };
}

function atlasMotion(canvas,render) {
  let timer=0;
  function finish(){
    if(!timer)return;
    clearTimeout(timer);
    timer=0;
    render();
  }
  // 停住手指、取消手势和切出页面都恢复原始像素比。
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,finish);
  window.addEventListener('blur',finish);
  document.addEventListener('visibilitychange',finish);
  canvas.addEventListener('webglcontextrestored',render);
  return {
    touch(){
      if(!canvas.releaseAtlasGL||Math.min(innerWidth,innerHeight)>765)return;
      clearTimeout(timer);
      timer=setTimeout(finish,240);
    },
    active:()=>!!timer,
    cancel:()=>{clearTimeout(timer);timer=0}
  };
}

module.exports=function scenePerformance(html,id){
  function replace(anchor,value){
    const i=html.indexOf(anchor);
    if(i<0||html.indexOf(anchor,i+anchor.length)!==-1)throw Error(id+' 三维优化模板不匹配 '+anchor);
    html=html.replace(anchor,()=>value);
  }
  // 辅助函数定义在 makeScene 内以访问该实例自己的阴影缓存。
  replace(' return {draw,pick,project,',
    '\n '+atlasSceneDraw.toString()+'\n return {draw:atlasSceneDraw(renderer,canvas,land,draw),pick,project,');
  replace('function draw(){\n pending=0;if(!sun||!view.w)return;',
    'function draw(frameTime){\n pending=0;if(!sun||!view.w||atlasReleased)return;');
  replace('engine.draw({...view,...model,sun,lit:status.lit,eye,season:seasonNow()});',
    'engine.draw({...view,...model,sun,lit:status.lit,eye,season:seasonNow()},frameTime!==undefined&&atlasGesture.active());');
  replace('function render(){if(!pending)pending=requestAnimationFrame(draw)}',
    atlasMotion.toString()+'\n'+`
let atlasReleased=false;
const atlasGesture=atlasMotion(canvas,render);
function render(){if(!pending&&!atlasReleased)pending=requestAnimationFrame(draw)}`);
  replace("dragged=true;canvas.style.cursor='grabbing';",
    "dragged=true;if(e.pointerType==='touch')atlasGesture.touch();canvas.style.cursor='grabbing';");
  // 不重复创建比例尺节点，也不在每次环视时重新排序相同的楼号。
  replace('let labels=[],legend=[],curMarker,solarTerms=new Map();',
    'let labels=[],legend=[],curMarker,solarTerms=new Map(),atlasOrder,atlasParent,atlasMeters;');
  replace('const order=labels.slice().sort((a,b)=>(b.b.id===current().parent)-(a.b.id===current().parent));',`
 const parentId=current().parent;
 if(!atlasOrder||atlasParent!==parentId){
   atlasParent=parentId;
   atlasOrder=labels.slice().sort((a,b)=>(b.b.id===parentId)-(a.b.id===parentId));
 }
 const order=atlasOrder;`);
  replace("$('scale').innerHTML='<span>'+m+' m</span>';",
    "if(m!==atlasMeters){atlasMeters=m;$('scale').innerHTML='<span>'+m+' m</span>'}");
  // 同一站点可由原版、静态网站或微信网站构建，兼容两个卸载入口。
  replace('new ResizeObserver(resize).observe(stage);',`
const atlasResize=new ResizeObserver(resize);
atlasResize.observe(stage);
window.releaseAtlasView=window.releaseAtlasScene=()=>{
  if(atlasReleased)return;
  atlasReleased=true;
  atlasResize.disconnect();
  atlasGesture.cancel();
  cancelAnimationFrame(pending);
  cancelMove();
  stop();
  endWalkV9();
  clearTimeout(toastId);
  canvas.releaseAtlasGL?.();
};`);
  return html;
};
