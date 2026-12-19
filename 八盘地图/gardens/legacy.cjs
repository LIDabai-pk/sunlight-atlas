'use strict';
// Patches live only in the combined map. Retain the original geometry, views and solar calculations.
const updates={
 guanchen:['// Garden lamps, capstones',function addCascade(){
  // Stepped rock lip and narrow sheets of water at the pine-covered bank.
  for(const [x,y,w,d,h] of [[84.48,-35.37,.73,.84,1.13],[86.79,-35.69,1.12,.69,.8],[85.7,-36.28,.76,.52,.54],[85,-36.62,.65,.43,.37]])rock(x,y,w,d,h,-.13);
  for(const [x,y,z,w,fall] of [[85.86,-35.98,1.24,.66,.52],[85.59,-36.48,.74,.9,.39],[85.63,-36.91,.377,1.22,.288]]){
    box(x,y+.123,z-.105,w+.12,.42,.095,0x676358,'rocksLip',-.065);
    for(let i=0;i<21;i++){
      const dx=w*((i+.5)/21-.5),s=rand();
      box(x+dx,y-.083-dx*.064,z-fall,w*.048,.044+s*.055,fall+.018,[0x8ca5aa,0xb3c9ca,0x719598,0xe1e6dc][i%4],'cascade');
      puff(x+dx,y-.18-rand()*.2,z-fall+.034,.089,.17,.063,0xc1d4ce,'foam',s,0,1);
    }
  }
  for(let j=0;j<14;j++)shrub(87.42+Math.cos(j*1.8)*.52,-34.76+Math.sin(j*1.8)*.55,.28+rand()*.39,0x4f703a);
  for(const [x,a] of [[77.56,.48],[94.37,-.48]]){
    for(let i=0;i<12;i++)box(x,-46.9+i*.82,.228,.049,.802,.041,0xfee0a2,'lamp');
  }
 }],
 yunjing:['// Flowing dark water',function addRills(){
  // Concentric weirs and a low planting skirt on the water side of each island.
  for(const t of land.trees.filter(t=>t.z<0)){
    const r=t.species==='pine'?1.26:1.38;
    disc(t.x,t.y,water+.082,r+.138,.063,0x383d3c,r+.138,'island');
    for(let i=0;i<34;i++){
      const a=i*tau/34,u=t.x+Math.cos(a)*r*.94,v=t.y+Math.sin(a)*r*.94;
      ball(u,v,water+.54,.24,.221,.13+rand()*.14,[0x3d623f,0x679446,0x547531][i%3],'shrub');
    }
  }
  for(const [dx,dy,r] of [[-6.6,2.23,2.17],[-5.9,-5.8,2.43],[.19,-5.67,2.37]]){
    for(let i=0;i<36;i++){
      const a=tau*i/36;
      const x=X+dx+r*Math.cos(a),y=Y+dy+r*Math.sin(a);
      box(x,y,water+.021,.386,.083,.036,0x86a4a5,'ripple',a+pi/2);
    }
  }
  for(const sign of [-1,1])for(let i=0;i<28;i++){
    const dx=X+4.39,dy=Y+sign*(.15+i*.124);
    box(dx,dy,water,.128,.126,.13,0x474d4a,'island');
    box(dx-.094,dy,water,.076,.123,.134,[0x8aa4a4,0xabc2bb,0xa3bdc1][i%3],'ripple');
  }
 }],
 haiyan:['const rocks=[[-55,59]',function islandPlanting(){
  // Trace the round planted island already drawn on the site plan.
  const X=18,Y=11;
  for(let k=0;k<76;k++){
    const a=k*tau/76,u=Math.cos(a),v=Math.sin(a);
    if(floors.some(f=>contains(f,X+4.12*u,Y+4.12*v,.19)))continue;
    box(X+4.12*u,Y+4.12*v,.014,.36,.226,.29,0x464641,'islandRim',a+PI/2);
    box(X+4.12*u,Y+4.12*v,.304,.36,.252,.045,edge,'islandRim',a+PI/2);
    for(let j=0;j<2;j++){
      const r=3.68-j*.44+rand()*.19,h=.24+rand()*.24;
      puff(X+r*u,Y+r*v,.29,.418,.402,h,[0x536d36,0x77964f,0x4f7244][k%3],'moss',a);
      if(k%3===1)puff(X+r*u,Y+r*v,.26+h,.28,.224,.139,0xc47772,'blossom',a)
    }
  }
  for(const [x,y] of [[-51,55],[-40,64.5],[-27,64],[-12,54],[-31,0],[21,-7],[6,-12],[-13,-57],[-9,-71]]){
    for(let j=0;j<22;j++){
      const a=j*2.4,r=.47+rand()*1.41,i=x+r*Math.cos(a),v=y+r*Math.sin(a);
      if(isWater(i,v)||floors.some(f=>contains(f,i,v,.36)))continue;
      puff(i,v,.19,.56,.53,.26+rand()*.32,j%2?0x526f3a:0x638745,'moss',a);
      if(j%4===0)puff(i,v,.59,.295,.29,.126,0xc15747,'blossom',a)
    }
  }
 }]
};
module.exports=(html,id)=>{
 const [hook,fn]=updates[id],body=fn.toString();
 if(html.indexOf(hook)<0||html.indexOf(hook)!==html.lastIndexOf(hook))throw Error('旧园林入口 '+id);
 const out=html.replace(hook,()=>'{\n'+body.slice(body.indexOf('{')+1,-1)+'\n}\n  '+hook);
 return id==='guanchen'?require('./guanchen-clubs.cjs')(out):out;
};
