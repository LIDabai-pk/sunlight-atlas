// Illustrative paving and planting. Site footprints and property lines are model data.
function makeLandscape(rand){
 const L=Math.max(500,Math.ceil(Site.extent*2+170)),canvas=document.createElement('canvas');
 canvas.width=canvas.height=3072;
 const g=canvas.getContext('2d',{willReadFrequently:true}),s=canvas.width/L,trees=[],walls=[],cars=[];
 g.setTransform(s,0,0,-s,canvas.width/2,canvas.height/2);
 g.fillStyle='#e5e9e6';g.fillRect(-L/2,-L/2,L,L);
 const path=pts=>{g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath()};
 const line=(w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke()};
 const fill=c=>{g.fillStyle=c;g.fill()};
 const inside=(x,y,pts)=>{
   let flag=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [u,v]=pts[i],[a,b]=pts[j];if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)flag=!flag;
   }return flag
 };
 const occupied=[...Site.sections,...Site.amenities].map(b=>({...b,c:Math.cos(b.angle*Math.PI/180),s:Math.sin(b.angle*Math.PI/180)}));
 const free=(x,y,pad)=>!occupied.some(b=>{
   const u=x-b.x,v=y-b.y;
   return Math.abs(u*b.c+v*b.s)<b.w/2+pad&&Math.abs(v*b.c-u*b.s)<b.d/2+pad
 });
 g.lineJoin='round';g.lineCap='round';
 if(PROJECT.roads?.length){
   // The measured corridor includes sidewalks. Lane markings are illustrative.
   g.save();g.lineCap='butt';
   for(const [x,y,x2,y2,w] of PROJECT.roads){
     if(!(w>0))continue;
     g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);
     line(w,'#d5d9d6');line(w*.72+.45,'#eceded');line(w*.72,'#adb6b6');
     g.setLineDash([2.7,3.7]);line(.16,'#f3f2e8');g.setLineDash([]);
   }
   g.restore();
 }else for(const pts of Site.plots){
   path(pts);line(32,'#d6d9d4');line(28,'#adb5b6');line(17.5,'#dee3e3');line(17,'#b1b9b8');
   g.setLineDash([2.7,3.7]);line(16.8,'#d6dad8');g.setLineDash([]);line(16.25,'#b1b9b8');line(7,'#dbd7ca');
 }
 for(const pts of Site.plots){
   const X=pts.map(v=>v[0]),Y=pts.map(v=>v[1]),l=Math.min(...X),r=Math.max(...X),t=Math.max(...Y),bot=Math.min(...Y);
   const w=r-l,h=t-bot;
   g.save();path(pts);g.clip();fill('#a9bc88');line(7,'#e0ded3');
   for(let i=0;i<w*h*.135;i++){
     const x=l+rand()*w,y=bot+rand()*h;
     g.beginPath();g.ellipse(x,y,.6+4*rand(),.4+3*rand(),rand()*3,0,Math.PI*2);
     fill(rand()<.5?'rgba(77,117,71,0.09)':'rgba(227,222,170,.13)');
   }
   const walkway=(width=2)=>{line(width+.75,'#9a9f84');line(width,'#efe6d3')};
   for(const b of Site.sections.filter(a=>inside(a.x,a.y,pts))){
     g.save();g.translate(b.x,b.y);g.rotate(b.r);
     g.beginPath();g.roundRect(-b.w/2-1.2,-b.d/2-1.7,b.w+2.4,b.d+4.3,1.9);fill('#ded9c9');
     const y=b.d/2+4.1;
     g.beginPath();g.moveTo(-b.w/2-2,y);g.lineTo(b.w/2+2,y);walkway(3.7);
     for(const a of b.cores){g.fillStyle='#d7cbbc';g.fillRect(a.ofs-2,b.d/2,4,4.2)}
     g.restore()
   }
   for(const p of [-1,1]){
     const x=(l+r)/2+p*(w*.5-6);
     g.beginPath();g.moveTo(x,bot+6);g.lineTo(x,t-6);walkway(3.5)
   }
   for(let i=0;i<pts.length;i++)walls.push([pts[i],pts[(i+1)%pts.length]]);
   // Place gardens in clearings, away from the corners of the rotated buildings.
   const gardens=[];
   // The central at-grade car park and east court appear in the 6017 drawing.
   const isJiu=PROJECT.plot.includes('6017');
   if(isJiu){
     g.fillStyle='#aaaead';g.fillRect(-73,-19,91,31);
     for(let i=0;i<30;i++)for(let j=0;j<3;j++){
       const x=-67+i*2.59,y=[-15,-5,5.4][j];
       g.lineWidth=.09;g.strokeStyle='#f8f4e2';g.strokeRect(x-1.29,y-2.55,2.58,5.1);
       if(rand()<.49)cars.push([x,y,Math.PI/2]);
     }
     g.fillStyle='#e3d5c2';g.fillRect(54,-11,24,18);g.fillStyle='#69969c';g.fillRect(56,-9,13,13);
   }
   for(let i=0;i<650;i++){
     const x=l+rand()*w,y=bot+rand()*h;
     if((isJiu&&x>-84&&x<89)||!inside(x,y,pts)||!free(x,y,11)||gardens.some(a=>Math.hypot(a.x-x,a.y-y)<33)||x<l+16||x>r-16||y>t-16||y<bot+16)continue;
     gardens.push({x,y});
     g.save();g.translate(x,y);g.beginPath();g.roundRect(-10,-8,20,16,5.8);walkway(1.8);
     if(gardens.length%3===1){
       g.beginPath();g.roundRect(-6.2,-3.8,12.4,7.6,1.2);fill('#6b9f9a');line(.85,'#eae3d0');
       for(let j=0;j<32;j++){g.fillStyle='rgba(222,248,242,.53)';g.fillRect(rand()*9.6-5.5,rand()*6-3,rand()*1.3+.2,.12)}
     }else{g.beginPath();g.ellipse(0,0,6.3,4,0,0,7);fill('#b4c886')}
     g.restore();
   }
   for(const a of gardens){
     const nearest=gardens.filter(b=>a!==b).sort((b,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(a.x-c.x,a.y-c.y))[0];
     if(!nearest)continue;
     const x=nearest.x-a.x,y=nearest.y-a.y,k=Math.hypot(x,y);
     if(k>69||!Array.from({length:10},(_,j)=>free(a.x+x*j/10,a.y+y*j/10,2)).every(Boolean))continue;
     g.beginPath();g.moveTo(a.x+9*x/k,a.y+8*y/k);g.bezierCurveTo(a.x+x*.6,a.y+y*.2,a.x+x*.4,a.y+y*.8,a.x+x*(1-9/k),a.y+y*(1-8/k));walkway(1.9)
   }
   g.restore();
   for(let i=0;i<w*h*.16&&trees.length<550;i++){
     const x=l+rand()*w,y=bot+rand()*h,rad=1.5+rand()*1.62;
     if((isJiu&&((x>-75&&x<20&&y>-20&&y<13)||(x>52&&x<80&&y>-12&&y<9)))||!inside(x,y,pts)||!free(x,y,rad+1)||gardens.some(a=>Math.abs(a.x-x)<9&&Math.abs(a.y-y)<7)||trees.some(a=>Math.hypot(x-a.x,y-a.y)<rad+a.r+1.2))continue;
     const [red,green,blue]=g.getImageData(Math.floor((x+L/2)*s),Math.floor((L/2-y)*s),1,1).data;
     if(green<red+4||green<blue+12)continue;
     trees.push({x,y,r:rad,seed:rand()});
     g.beginPath();g.arc(x,y,rad*.9,0,Math.PI*2);fill('rgba(73,103,51,.21)');
     if(trees.length>=Math.min(540,Site.sections.length*19))break;
   }
 }
 return {L,canvas,trees,walls,cars}
}
