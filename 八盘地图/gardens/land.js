   g.restore();
   const height=PROJECT.deck?.plots.includes(Site.plots.indexOf(pts))?PROJECT.deck.height:0;
   for(let i=0;i<pts.length;i++)walls.push([pts[i],pts[(i+1)%pts.length],height]);
 }
 const raised=(PROJECT.deck?.plots||[]).map(i=>Site.plots[i]);
 const gradeAt=(x,y)=>raised.some(p=>inside(x,y,p))?PROJECT.deck.height:0;
 const {id,palette,style}=GARDEN,[stone,trim,paving,water]=palette;
 const TAU=Math.PI*2,rad=TAU/360,walkBlocks=[],beds=[],pits=[],waterBodies=[],platforms=[],lamps=[];
 const rows=GARDEN.features.map(f=>f.slice());
 if(id==='jiushu'){
   const strip=(x,y,n,r=0)=>rows.push(['parking',x,y,n*2.4,5.22,r,'地面停车']);
   strip(-14.9,5,23);strip(-28.2,-5.8,33);strip(-25.2,-16.2,32);
   strip(-64.7,-10.6,2,90);strip(10.1,-10.6,2,90);strip(-76.1,-5.5,6,90);
   strip(-79.4,4.2,2);strip(7.2,44.7,16);
 }
 const rotate=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 function shape(row){
   const [type,x,y,w,d,angle=0,name,depth,inner]=row;
   const a=angle*rad,pt=(u,v)=>{const [i,j]=rotate(u,v,a);return [x+i,y+j]};
   const local=(i,j)=>rotate(i-x,j-y,-a);
   const has=(i,j,p=0)=>{const [u,v]=local(i,j);return Math.abs(u)<w/2+p&&Math.abs(v)<d/2+p};
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(i*w/2,j*d/2));
   const f={type,x,y,w,d,a,angle,name,pt,local,has,corners,z:gradeAt(x,y)};
   if(type==='sunken'){
     f.z=-(depth||3.6);f.n=Math.ceil(-f.z/.162);f.run=Math.min(d-1.5,f.n*.32);
     f.stair=Math.min(2.25,w*.25);pits.push(f);
     if(inner==='water'){
       const span=w-f.stair-3.25,deep=d-3.6;
       rows.push(['pool',...pt(f.stair*.5,0),span,deep,angle,'下沉镜池',0,true],
         ['bridge',...pt(f.stair*.5,-deep*.16),span+.7,Math.min(2.1,d*.18),angle,'水庭平桥',0,true],
         ['rock',...pt(w*.5-2.2,deep*.31),2.4,2.7,angle,'庭中置石',0,true]);
     }
   }else if(inner===true)f.z=pits.find(p=>p.has(x,y))?.z||0;
   if(['pool','lake','fountain'].includes(type)){
     const ring=type==='pool'?corners:Array.from({length:60},(_,k)=>{
       const t=TAU*k/60,b=type==='lake'?.88+.071*Math.cos(t*3+x)+.042*Math.sin(t*5+y)+.026*Math.sin(t*7):1;
       return pt(w*.5*b*Math.cos(t),d*.5*b*Math.sin(t))
     });
     f.ring=ring;f.wet=(x,y)=>has(x,y)&&inside(x,y,ring);waterBodies.push(f);
   }
   if(['deck','bridge','pavilion','pergola','gate'].includes(type)){
     f.level=f.z+({bridge:.285,deck:.219,pavilion:.24,pergola:.164,gate:.128})[type];platforms.push(f)
   }
   beds.push(f)
 }
 for(const row of rows)shape(row);
 const inPlot=(x,y)=>Site.plots.some(p=>inside(x,y,p));
 const grasses=['lawn','grove','garden','rock'];
 const priority=['plaza','lawn','grove','sunken','parking','fitness','play','court','pool','lake','fountain','rock','garden','deck','bridge','pergola','gate','pavilion'];
 g.save();g.beginPath();
 for(const pts of Site.plots){g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath()}
 g.clip();
 for(const [width,pts] of GARDEN.paths){
   g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
   line(width+.52,'#a5a18c');line(width+.29,'#f1eee2');line(width,paving);
   if(width>2.8){g.setLineDash([.16,4.5]);line(width-.44,'#b9b2a4');g.setLineDash([])}
   for(let k=1;k<pts.length;k++){
     const [x,y]=pts[k-1],[u,v]=pts[k],a=Math.atan2(v-y,u-x),len=Math.hypot(v-y,u-x);
     for(let t=5;t<len-3;t+=11.5){
       const i=x+t*Math.cos(a)-(width*.5+.48)*Math.sin(a),j=y+t*Math.sin(a)+(width*.5+.48)*Math.cos(a);
       if(free(i,j,.8)&&inPlot(i,j)&&!beds.some(f=>f.has(i,j,.4)))lamps.push([i,j,a])
     }
   }
 }
 if(id==='jiushu'){g.fillStyle='#b6bab4';g.fillRect(-79,-19,94,27)}
 for(const f of beds.slice().sort((a,b)=>priority.indexOf(a.type)-priority.indexOf(b.type))){
   const {type,x,y,w,d,a,pt}=f;
   if(f.ring){
     path(f.ring);line(type==='lake'?1.24:.71,type==='lake'?'#88916b':stone);fill(water);continue
   }
   g.save();g.translate(x,y);g.rotate(a);
   g.beginPath();g.roundRect(-w/2,-d/2,w,d,Math.min(w,d)*({garden:.36,lawn:.29,grove:.39,play:.3,fitness:.16,rock:.36}[type]||.02));
   const tint={garden:'#879e64',grove:'#91a46c',lawn:'#b7cd86',rock:'#859360',play:'#dba076',court:'#5c9587',fitness:'#869b99',deck:'#aa896b',bridge:'#bea078',parking:'#a8afa9',sunken:'#878374'};
   line(.38,grasses.includes(type)?'#9caf74':stone);fill(tint[type]||paving);
   if(type==='parking'){
     const n=Math.max(1,Math.round(w/2.4));
     for(let j=0;j<n;j++){
       const u=-w/2+w/n*(j+.5);
       g.lineWidth=.1;g.strokeStyle='#f2f0e3';g.strokeRect(u-w/n*.5,-d/2,w/n,d);
       const q=pt(u,0);
       if(rand()<.49&&free(...q,1.6)&&inPlot(...q))cars.push([...q,a+Math.PI/2])
     }
   }
   if(type==='court'){
     g.strokeStyle='#f7f0d2';g.lineWidth=.12;g.strokeRect(-w*.45,-d*.44,w*.9,d*.88);
     g.beginPath();g.moveTo(0,-d*.44);g.lineTo(0,d*.44);line(.12,'#f7f0d2');
     g.beginPath();g.arc(0,0,Math.min(w,d)*.17,0,TAU);line(.12,'#f7f0d2')
   }
   if(type==='play')for(const k of [-1,1]){
     g.beginPath();g.arc(k*w*.21,-k*d*.13,Math.min(w,d)*.24,0,TAU);fill(k<0?'#9db7af':'#f1c885')
   }
   if(type==='sunken'){
     g.fillStyle='#cdc4b4';g.fillRect(-w*.5,-d*.5,w,d);
     for(let j=0;j<f.n;j++){g.fillStyle='#7e817c';g.fillRect(-w*.5,d*.5-j*f.run/f.n,f.stair,.08)}
   }
   g.restore()
 }
 g.restore();
 const levelAt=(x,y,margin=0)=>{
   for(const f of platforms)if(f.has(x,y,-.04))return f.level;
   if(waterBodies.some(f=>f.wet(x,y)))return null;
   for(const f of pits)if(f.has(x,y)){
     const [u,v]=f.local(x,y),dx=u+f.w/2,dy=f.d/2-v;
     if(dx<f.stair&&dy<f.run)return f.z*Math.ceil(dy/f.run*f.n)/f.n;
     return f.z;
   }
   return gradeAt(x,y);
 };
 function plant(x,y,r,species,z=0,explicit=false){
   if(!inPlot(x,y)||!free(x,y,explicit?.42:r*.69)||trees.some(t=>(t.x-x)**2+(t.y-y)**2<((r+t.r)*(explicit?.27:.85))**2))return;
   if(beds.some(f=>!grasses.includes(f.type)&&f.has(x,y,explicit?-.12:r*.52)&&(!f.ring||f.wet(x,y))&&!(f.type==='sunken'&&z<0)))return;
   trees.push({x,y,r,seed:rand(),z:z+gradeAt(x,y),species:species==='flower'?'cherry':species});
   g.beginPath();g.arc(x,y,r*.88,0,TAU);fill('rgba(58,91,52,.19)')
 }
 for(const t of GARDEN.trees)plant(...t.slice(0,4),0,true);
 for(const f of waterBodies){
   const {name,pt,w,d,z}=f;
   let planted=[];
   if(name==='瑶池境界')planted=[[0,-2,3.45,'broad']];
   if(z<0&&id==='jiatang')planted=[[-w*.39,1.2,2.65,'maple'],[w*.38,d*.32,2.19,'maple'],[w*.38,-d*.33,2.42,'broad']];
   if(z<0&&id==='jiushu')planted=[[-w*.21,d*.38,2.73,'broad'],[w*.11,-d*.38,2.47,'broad'],[w*.36,d*.37,2.25,'broad']];
   if(z<0&&id==='haixu')planted=w>15?[[-w*.21,d*.28,2.42,'broad'],[w*.25,d*.28,2.18,'flower']]:[];
   if(z<0&&id==='jingxu')planted=[[-w*.3,d*.34,2.44,'pine']];
   f.islands=planted.map(([u,v,r,species])=>{
     const [x,y]=pt(u,v);trees.push({x,y,z:z+.33,r,seed:rand(),species});return [u,v,Math.min(d*.142,r*.62)]
   });
 }
 for(const {type,w,d,pt,z} of beds){
   if(type==='rock'&&z>=0&&Math.min(w,d)>2.5)plant(...pt(-w*.15,d*.09),Math.min(2.42,w*.41),'pine',0,true);
   if(type==='grove')for(let u=-w*.34;u<=w*.4;u+=4.7)for(let v=-d*.29;v<=d*.36;v+=4.4)
     plant(...pt(u,v),1.7+rand()*.9,rand()<.22?'pine':'broad');
 }
 // Only infill trees use pseudo-random placement. Garden footprints, walks and framed views come from the site file.
 const quota=Math.min(540,Math.max(88,Site.sections.length*18)),weighted=Site.plots.map(p=>{
   const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),l=Math.min(...X),b=Math.min(...Y);
   return [l,b,Math.max(...X)-l,Math.max(...Y)-b]
 });
 for(let i=0;i<quota*20&&trees.length<quota;i++){
   const [l,b,w,h]=weighted[i%weighted.length],x=l+rand()*w,y=b+rand()*h,r=1.46+rand()*1.47;
   if(!inPlot(x,y)||!free(x,y,r+.85)||beds.some(f=>f.has(x,y,1)))continue;
   const [R,G,B]=g.getImageData(Math.floor((x+L*.5)*s),Math.floor((L*.5-y)*s),1,1).data;
   if(G>R+4&&G>B+12)plant(x,y,r)
 }
 return {L,canvas,trees,walls,cars,beds,pits,platforms,waterBodies,lamps,walkBlocks,levelAt,gradeAt,raised};
}
