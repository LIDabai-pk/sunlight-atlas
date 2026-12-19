function installGarden(){
 const {style,palette,id}=GARDEN,[stone,trim,pave]=palette,classic=style==='classic'&&id!=='runyuan';
 const dark=classic?'#493b32':style==='natural'?'#554735':'#363a39',roof=classic?'#454847':'#675e53';
 const slabs=[],solid=[],sticks=[],pebbles=[],shrubs=[],blooms=[],cyls=[],jets=[],glow=[],reflect=[];
 const pi=Math.PI,tau=2*pi;
 let seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0),457);
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rng()*a.length)];
 const rocks=['#747471','#9d978b','#85827b','#665f57','#b2ab9b','#999995'];
 const greens=['#4f713c','#567447','#73914c','#55734e','#506940','#90a44f','#456541'];
 const petals=classic?['#f3dfd3','#f1ebe2','#df9e99']:style==='natural'?['#ddb46d','#f5efd6','#cbc1df']:['#d9b8cf','#f1e3dd','#b29fc5'];
 for(const polygon of land.raised||[]){
   const outline=new T.Shape(polygon.map(([x,y])=>new T.Vector2(x,y)));
   const geo=new T.ShapeGeometry(outline),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,.5+pos.getX(i)/land.L,.5+pos.getY(i)/land.L);
   const deck=new T.Mesh(geo,plane.material);
   deck.rotation.x=-pi/2;deck.position.y=PROJECT.deck.height-.035;
   deck.castShadow=deck.receiveShadow=true;landDetails.add(deck);
 }
 for(const b of Site.blocks)if(b.deck){
   const a=b.angle*pi/180;
   box(solid,b.x,b.y,-.08,b.w,.2,b.h,'#b5b3ae',a);
   box(slabs,b.x,b.y,b.h-.73,b.w,.42,.71,'#e2dace',a);
   box(slabs,b.x,b.y,.01,b.w,.36,.72,'#746d60',a);
   for(let d=0;d<b.w;d+=5.4){
     const x=b.x+Math.cos(a)*(d-b.w/2),y=b.y+Math.sin(a)*(d-b.w/2);
     box(solid,x,y,.45,.42,.32,b.h-1.12,'#d4cdc2',a)
   }
 }
 if(land.pits.length)for(const [surface,length] of [[plane,land.L],[infPlane,4500]]){
   const r=length/2,shape=new T.Shape([[-r,-r],[-r,r],[r,r],[r,-r]].map(p=>new T.Vector2(...p)));
   for(const f of land.pits)shape.holes.push(new T.Path(f.corners.map(p=>new T.Vector2(...p))));
   const geo=new T.ShapeGeometry(shape),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,.5+pos.getX(i)/length,.5+pos.getY(i)/length);
   surface.geometry.dispose();surface.geometry=geo
 }
 function beam(pt,u,v,z,i,j,h,width,col){
   const [x,y]=pt(u,v),[a,b]=pt(i,j);
   const axis=new T.Vector3(a-x,h-z,y-b),q=new T.Object3D();
   q.position.set((a+x)/2,(h+z)/2,-(b+y)/2);q.scale.set(width,axis.length()+.02,width);
   q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());q.updateMatrix();
   sticks.push([q.matrix,col]);
 }
 function lamp(x,y,a){
   const grade=land.gradeAt(x,y);
   box(slabs,x,y,grade-.04,.27,.27,.14,stone,a);
   box(solid,x,y,grade+.08,.16,.16,.45,dark,a);
   box(glow,x,y,grade+.51,.152,.152,.16,'#ffeecc',a);
   box(solid,x,y,grade+.67,.214,.214,.042,trim,a)
 }
 for(const lampData of land.lamps)lamp(...lampData);
 for(const [x,y,r] of land.cars){
   const paint=pick(['#e2e1dd','#94a6af','#4f5c63','#ddd9d0','#465769','#6f797d']);
   const part=(u,v,z,w,d,h,col)=>box(solid,x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r),z+land.gradeAt(x,y),w,d,h,col,r);
   part(0,0,.19,4.22,1.81,.61,paint);part(0,0,.75,3.87,1.77,.143,paint);
   for(let i=0;i<6;i++)part(-.12-i*.032,0,.887+i*.082,3.13-i*.208,1.69-i*.032,.086,'#394851');
   part(-.28,0,1.375,2.07,1.51,.081,paint);
   for(const s of [-1,1]){
     part(-.06,s*.826,.87,.079,.07,.51,paint);part(0,s*.91,.4,3.98,.022,.062,'#363937');
     part(2.105,s*.61,.615,.046,.41,.107,'#ecedda');part(-2.105,s*.61,.652,.053,.462,.108,'#ab3e36');
     part(2.11,0,.32,.037,.94,.218,'#343638');
     for(const side of [-1,1]){
       const u=side*1.35,v=s*.85;
       for(let k=0;k<12;k++){
         const t=k*pi/6;
         part(u+.212*Math.sin(t),v,.289+.21*Math.cos(t),.175,.209,.177,'#292c2b');
         part(u+.104*Math.sin(t),v*1.074,.291+.104*Math.cos(t),.113,.121,.124,'#abb1af')
       }
     }
   }
 }
 function group(f){
   const {x,y,z,w,d,a,pt,type,name}=f,A=w/2,B=d/2;
   const part=(list,u,v,h,l,b,k,col,r=0)=>box(list,...pt(u,v),z+h,l,b,k,col,a+r);
   const block=(...v)=>part(solid,...v),base=(...v)=>part(slabs,...v);
   const round=(u,v,h,l,b,k,col)=>part(cyls,u,v,h,l,b,k,col);
   const bar=(u,v,h,i,j,k,t,col)=>beam(pt,u,v,h+z,i,j,k+z,t,col);
   const stop=(u,v,l,b,r=0)=>{const [x,y]=pt(u,v);land.walkBlocks.push({x,y,w:l,d:b,angle:(a+r)*180/pi})};
   function tuft(u,v,h,r,flower){
     const scale=.68+rng()*.48;
     part(shrubs,u,v,h-.074,2*r,r*1.75,r*scale*1.65,pick(greens),rng()*pi);
     if(flower){
       const tint=pick(petals);
       for(let i=0;i<6;i++){
         const t=i*2.4,r0=r*.54*rng();
         part(blooms,u+r0*Math.cos(t),v+r0*Math.sin(t),h+r*scale*1.29,.16,.18,.077+rng()*.17,tint,t)
       }
     }
   }
   function stones(u,v,h,r){
     for(let i=0;i<5;i++){
       const t=i*2.4,dist=i?r*.48:r*.07,q=(i?.25:.52)*r*(.7+rng()*.65);
       part(pebbles,u+dist*Math.cos(t),v+dist*Math.sin(t),h-.12*q,1.61*q,q*1.33,q*(i?.79:1.67),pick(rocks),t)
     }
   }
   function seat(u,v,h,l){
     for(const s of [-1,1])block(u+s*l*.36,v,h,.12,.51,.418,dark);
     for(let j=0;j<5;j++)block(u,v+(j-2)*.114,h+.405,l,.104,.077,j%2?'#986c4a':'#ab805e');
     for(let j=0;j<3;j++)block(u,v+.26,h+.46+.126*j,l,.063,.104,trim);
     for(const s of [-1,1])block(u+s*l*.36,v+.306,h+.38,.05,.056,.47,dark);
     stop(u,v,l,.55)
   }
   if(type==='sunken'){
     const depth=-z,sw=f.stair,step=f.run/f.n,dh=depth/f.n;
     base(0,0,-.16,w,d,.16,pave);
     for(let i=0;i<f.n;i++){
       const h=depth-(i+1)*dh,v=B-(i+.5)*step;
       base(-A+sw/2,v,-.03,sw,step+.003,h+.03,stone);
       base(-A+sw/2,v-step*.4,h,sw,.043,.009,trim)
     }
     bar(-A+sw,B,depth+1.02,-A+sw,B-f.run,1.02,.065,trim);
     for(let i=0;i<f.n;i+=3)block(-A+sw,B-(i+.5)*step,depth-(i+1)*dh,.044,.044,1.055,trim);
     stop(-A+sw,B-f.run*.5,.076,f.run);
     for(let k=0;k<4;k++){
       const side=k%2,l=side?d:w,r=k*pi/2,c=Math.cos(r),s=Math.sin(r),off=side?A:B;
       const offset=(u,b=off)=>[c*u-s*b,s*u+c*b];
       const wall=(list,u,h,length,wide,t,tint,dx=0)=>part(list,...offset(u,off-dx),h,length,wide,t,tint,r);
       wall(slabs,0,-.04,l,.12,depth+.04,dark,-.06);
       const count=Math.ceil(l/1.58),span=l/count;
       for(let i=0;i<count;i++){
         const u=-l/2+span*(i+.5);
         if(!k&&u<-A+sw-.2)continue;
         wall(slabs,u,.12,span-.022,.065,depth-.39,k===3||k===2?'#415458':stone,.02);
         wall(solid,u-span/2,.08,.063,.09,depth-.16,trim,.092);
         if(k===3||k===2){
           wall(solid,u,depth*.68,span,.092,.074,trim,.08);
           wall(solid,u,depth-.44,span,.21,.14,dark,.11);
           wall(glow,u,depth-.51,span,.092,.027,'#ffdeab',.18);
           wall(slabs,u,depth*.54,span-.14,.104,.63,'#536367',.057);
         }else{
           for(let j=1;j<depth/.67;j++)wall(slabs,u,j*.67,span,.074,.016,'#978a77',.03);
           if(i%3===1)for(let j=0;j<7;j++)wall(solid,u+span*.087*(j-3),.13,.046,.135,depth-.34,trim,.11);
         }
       }
       const len=k?l:l-sw,center=k?0:sw/2;
       wall(solid,center,depth-.04,len,.22,.14,stone);
       wall(solid,center,depth+1.017,len,.081,.065,trim);
       wall(solid,center,depth+.22,len,.045,.045,dark);
       const n=Math.ceil(len/1.36);
       for(let i=0;i<=n;i++)wall(solid,center-len/2+i*len/n,depth+.06,.043,.066,.98,dark);
       stop(...offset(center),len,.085,r);
     }
     for(let i=0;i<Math.floor(d*1.34);i++)tuft(A-.56-rng()*.4,-B+.6+rng()*(d-1.2),0,.34+rng()*.46,i%4===1);
     if(!land.waterBodies.some(w=>w.z<0&&f.has(w.x,w.y))){
       for(let k=0;k<13;k++)tuft(sw*.5+(rng()-.5)*(w-sw-1),B*.49,0,.37+rng()*.42,k%3===1);
       stones(sw*.5,B*.49,0,Math.min(2.3,d*.26));seat(.47*sw,-B+.68,0,Math.min(3.3,w*.44))
     }
     return;
   }
   if(type==='pool'){
     for(const s of [-1,1]){
       base(0,B*s,-.04,w+.32,.33,.221,stone);base(A*s,0,-.04,.33,d,.22,stone);
       for(let k=-A+.95;k<A;k+=1.22)base(k,s*B,.181,.022,.329,.003,trim);
       base(0,s*(B-.16),.084,w,.045,.03,dark);
     }
     for(const [u,v,r] of f.islands){
       round(u,v,.01,2*r,2*r,.32,stone);round(u,v,.33,2*r+.08,2*r+.08,.052,trim);
       round(u,v,.382,2*r-.16,2*r-.16,.05,'#6b8251');
       for(let k=0;k<19;k++)tuft(u+.73*r*Math.cos(k*2.4),v+.73*r*Math.sin(k*2.4),.367,.28+rng()*.22,k%3===0)
     }
     if(z<0&&id==='jiushu'){
       const u=A-2.12;
       base(u,0,.04,2.91,3.34,.23,stone);
       block(u,0,.27,1.32,2.32,2.95,'#5c5a54');
       for(let k=0;k<26;k++)block(u-.63,-1.1+.088*k,.3,.13,.039,2.94,trim);
       part(jets,u-.73,0,.29,.047,2.1,2.97,'#8bafb8');
       for(const s of [-1,1]){
         base(-.56,s*B*.84,.035,w*.59,2,.32,stone);
         for(let j=0;j<39;j++)tuft(-.56+(rng()-.5)*w*.56,s*B*.84+rng()-.5,.32,.38+rng()*.51,false)
       }
       for(let i=0;i<3;i++)part(jets,-A+3.4,(i-1)*1.78,.1,.075,.08,.35,'#effffd')
     }
     if(id==='jinghua'){
       for(const s of [-1,1]){
         base(0,s*(B-1.13),.04,w*.76,2.04,.84,'#514d49');
         base(0,s*(B-2.14),.1,w*.76,.19,.27,trim);
         for(let j=0;j<62;j++)tuft((rng()-.5)*w*.73,s*(B-1.13)+rng()-.5,.85,.54,false)
       }
       for(let j=-3;j<=3;j++)stones(A-.36,j*1.46,.12,1.38);
       for(let k=0;k<3;k++){
         const u=A-.68-k*.38,h=3.08-k*.91;
         block(u,0,.092,1.26,4.21-k*.44,h,'#796e60');
         part(jets,u-.66,0,h-.85,.047,2.53-k*.28,k===2?1.01:.96,'#c3d2cf');
       }
     }
     if(z<0&&d>6&&id!=='jiushu'){
       for(let i=0;i<3;i++){
         const v=B-.36-i*.3;
         base(0,v,.06,w-.33,.32,.23*(3-i),dark);
         part(jets,0,v-.16,.11+.23*(2-i),w-.57,.026,.235,'#a8cacc')
       }
     }
     if(z<0&&id==='jiatang'){
       for(const s of [-1,1])for(let k=0;k<48;k++){
         const j=(rng()-.5)*(d-1.2),u=s*(A-.33-.64*Math.cos(j*.58));
         if(Math.abs(j+d*.16)<1.2)continue;
         part(pebbles,u,j,-.04,1.92,1.31,.46+rng()*.43,pick(rocks),j);
         tuft(u,j,.371,.39+rng()*.46,k%3===1)
       }
       for(let k=0;k<43;k++)round((k%2?.75:-.75)*A+rng(),(rng()-.5)*d,.098,.11+rng()*.37,.22,.022,'#8b9d53')
     }
     if(w>8&&d>3.8&&id!=='runyuan')for(let k=0;k<2;k++){
       const i=(k?1:-1)*(A-.94),j=(k?-1:1)*(B-.81);
       stones(i,j,.07,.87);tuft(i+.33,j,.12,.48,false);
     }
     return
   }
   if(type==='lake'||type==='fountain'){
     const ring=f.ring;
     for(let k=0;k<ring.length;k++){
       const [x,y]=ring[k],[i,j]=ring[(k+1)%ring.length],a=Math.atan2(j-y,i-x),l=Math.hypot(j-y,i-x);
       if(type==='lake'&&land.waterBodies.some(q=>q!==f&&q.wet(x,y)))continue;
       if(land.platforms.some(p=>p.has(x,y,.32)))continue;
       box(slabs,(x+i)*.5,(y+j)*.5,z-.043,l+.052,.32,type==='lake'?.189:.347,type==='lake'?'#796f60':stone,a);
       if(type==='lake'){
         box(pebbles,x,y,z-.16,.49+rng()*1.17,.62+rng()*.54,.45+rng()*.52,pick(rocks),a);
         if(k%3!==1)tuft(...f.local(x+.43*Math.sin(a),y-.43*Math.cos(a)),.056,.32+rng()*.49,k%3===0)
       }else box(solid,(x+i)*.5,(y+j)*.5,z+.255,l+.023,.35,.06,trim,a)
     }
     if(type==='fountain'){
       round(0,0,.02,w*.24,d*.24,.56,trim);round(0,0,.56,w*.33,d*.33,.102,stone);
       for(let i=0;i<20;i++){
         const t=tau*i/20;
         part(jets,w*.277*Math.cos(t),d*.277*Math.sin(t),.096,.047,.048,.48+.45*(1+Math.sin(4*t)),'#cce9ed')
       }
       part(jets,0,0,.62,.08,.08,1.32,'#dbedf5')
     }
     return
   }
   if(type==='garden'||type==='grove'||type==='rock'){
     if(type==='rock'){stones(0,0,.03,Math.min(A,B)*.91);stop(0,0,w*.46,d*.42)}
     const total=Math.min(125,Math.ceil(w*d*(type==='grove'?.24:.96)));
     for(let k=0;k<total;k++){
       const t=k*2.3999,l=Math.sqrt(rng());
       tuft(Math.cos(t)*l*A,Math.sin(t)*l*B,0,.28+rng()*(type==='grove'?.66:.47),type==='garden'&&k%3===0)
     }
     return
   }
   if(type==='plaza'||type==='lawn'){
     if(type==='plaza'&&w>6&&d>5){
       for(const s of [-1,1]){base(0,s*(B-.5),-.039,w-1,.112,.024,trim);base(s*(A-.5),0,-.039,.112,d-1,.024,trim)}
     }
     if(type==='lawn'&&w>9&&d>6){
       for(const s of [-1,1]){seat(s*(A-2.07),B-.75,0,2.34);lamp(...pt(s*(A-3.6),B-.75),a)}
     }
     return
   }
   if(type==='parking')return;
   if(f.level!=null){
     const h=f.level-z;
     base(0,0,-.06,w,d,h+.046,dark);
     const count=Math.ceil(d/.198);
     for(let i=0;i<count;i++)base(0,-B+(i+.5)*d/count,h-.015,w-.018,d/count-.011,.015,pick(['#a58260','#ab8564','#9e7859','#a68165']));
     if(type==='deck')return;
     if(type==='bridge'){
       if(name==='中央过水平台'){
         for(let k=0;k<19;k++)base((k-9)*w/19,0,h,w/19-.021,d,.025,stone);
         return
       }
       const across=d>w,l=across?d:w,b=across?w:d,r=across?pi*.5:0;
       if(z>=0&&b>=1.6&&l>=4.5)for(const s of [-1,1]){
         const loc=(u,v)=>across?[-v,u]:[u,v],v=(b/2-.083)*s;
         const times=Math.ceil(l/1.57);
         for(let i=0;i<=times;i++)block(...loc((i/times-.5)*(l-.135),v),h,.082,.082,.66,dark);
         for(const dz of [.24,.67])block(...loc(0,v),h+dz,l,.084,.064,trim,r);
         stop(...loc(0,v),l,.085,r)
       }
       return
     }
     const gate=type==='gate',porch=type==='pergola',H=gate?4.69:porch?3.16:3.56;
     const n=Math.max(1,Math.ceil((w-1.38)/(gate?7.8:porch?4.86:7.26))),e=Math.min(.63,d*.155,w*.105);
     const post=gate?.47:porch?.16:.225,ps=B-e;
     for(const s of [-1,1]){
       block(0,s*ps,H-.27,w-.14,.21,.24,dark);
       for(let j=0;j<=n;j++){
         const u=(w-2*e)*(j/n-.5),v=s*ps;
         if(gate&&Math.abs(u)<Math.min(3.1,A*.43))continue;
         block(u,v,h,post,post,H-h,gate?stone:dark);
         block(u,v,h,post+.14,post+.14,.23,trim);
         block(u,v,H-.46,post+.09,post+.09,.131,trim);
         block(u,v,H-.32,post+.25,post+.25,.16,dark);
         part(glow,u,v-s*post*.52,1.01,.063,.033,1.25,'#ffda94');
         stop(u,v,post+.08,post+.08)
       }
     }
     if(!porch&&['park','zijing'].includes(id)&&!gate){
       const ribs=Math.ceil(w/.193);
       for(let j=0;j<=ribs;j++){
         const u=w*(j/ribs-.5),h=H+.72*(1-(u/A)**2);
         block(u,0,h,w/ribs-.009,d,.21,trim);
         for(const s of [-1,1])block(u,s*ps,H-.25,w/ribs+.004,.174,h-H+.29,dark)
       }
       seat(0,d*.29,.26,w*.68);return
     }
     const beams=Math.ceil(w/(porch?.29:.226));
     for(let j=0;j<=beams;j++)block(w*(j/beams-.5),0,H-.085,.083,d,.139,j%2?trim:dark);
     block(0,0,H+.052,w+.12,d+.12,.115,dark);
     block(0,0,H+.165,w+.2,d+.2,.052,trim);
     for(const s of [-1,1])part(glow,0,s*(B-.27),H-.114,w-.39,.052,.052,'#ffe3b0');
     if(id==='runyuan'){
       for(const side of [-1,1]){
         const half=(w-2*e)/n*.5;
         for(let i=0;i<n;i++){
           const u=-A+e+half*(2*i+1);
           for(let k=0;k<23;k++){
             const t=(k+.5)*pi/23,hh=Math.min(H*.55,half*.9)*(1-Math.sin(t));
             block(u+Math.cos(t)*half,side*ps,H-.21-hh,half*.152,.325,.31+hh,stone);
           }
         }
         for(let j=0;j<=n;j++){
           const u=(w-2*e)*(j/n-.5);
           block(u,side*ps,h,.375,.34,H-h,stone);
           block(u,side*ps,h,.48,.47,.32,pave);
         }
       }
       block(0,0,H+.219,w+.18,d+.22,.26,stone)
     }else if(classic&&!porch){
       const rise=Math.min(d*.265,1.68);
       for(let k=0;k<17;k++){
         const t=k/17,dh=rise*((k+1)**1.65-k**1.65)/(17**1.65);
         block(0,0,H+.212+rise*t**1.65,w+.42-t*Math.min(w*.55,d*.84),d*(1-t)+.6,dh+.028,k%3?roof:'#555656')
       }
       block(0,0,H+.21+rise,w-Math.min(w*.55,d*.84)+.79,.29,.19,dark);
       for(const s of [-1,1])for(const t of [-1,1])for(let k=0;k<8;k++){
         const m=k/8;block(s*(A-.98+1.4*m),t*(B+.11),H+.2+m*m*.38,.23,.39,.09,trim);
       }
     }else block(0,0,H+.215,w,d,.132,roof);
     if(gate){
       for(const s of [-1,1]){
         const l=w*.197;
         block(s*A*.73,0,h,l,.32,H-h-.17,stone);
         for(let j=0;j<l/.142;j++)block(s*(A*.73-l/2+j*.142),0,h,.058,.43,H-h-.16,trim);
         stop(s*A*.73,0,l,.44)
       }
       block(0,0,H-.63,w*.35,.23,.57,dark);
       block(0,0,H-.64,w*.35,.24,.031,trim)
     }else if(w>3.4){
       const side=porch?.29:.32;
       for(let j=0;j<Math.min(4,n);j++){
         const u=(j+.5-Math.min(4,n)*.5)*w/Math.min(4,n);
         seat(u,d*side,h,Math.min(w/Math.min(4,n)*.63,3.2));
       }
       if(id==='fangcheng'&&!porch){
         block(0,ps-.142,h,w*.66,.17,H-h-.26,stone);
         for(let k=0;k<60;k++){
           const a=k*tau/60;
           for(const side of [-1,1])block(.97*Math.cos(a),ps-.142+side*.126,1.88+.97*Math.sin(a),.124,.13,.125,trim)
         }
         stop(0,ps-.16,w*.66,.22)
       }
       if(!porch&&d>=4.2){
         round(0,.3,h,.24,.24,.54,dark);round(0,.3,h+.54,1.34,1.34,.091,stone);stop(0,.3,1.23,1.23);
         for(let j=0;j<4;j++)round(.34*Math.cos(j*1.57),.3+.34*Math.sin(j*1.57),h+.634,.106,.106,.098,trim);
       }
     }
     return
   }
   if(type==='play'){
     const u=-w*.17,L=Math.min(w*.25,3.6),v=d*.12,r=Math.min(w,d)*.085;
     for(const s of [-1,1])for(const t of [-1,1])round(u+s*r,v+t*r,0,.13,.13,2.43,trim);
     block(u,v,1.12,2*r+.29,2*r+.29,.14,'#936347');round(u,v,2.45,3.29*r,3.29*r,.16,'#d88643');
     round(u,v,2.61,2.64*r,2.64*r,.096,'#e4ac5f');
     for(let k=0;k<13;k++)block(u+r+L*k/13,v,1.21-k*.088,L/13+.051,.93,.086,'#e0b168');
     for(const s of [-1,1])bar(u+r,v+s*.476,1.39,u+r+L,v+s*.476,.24,.101,'#c5743b');
     for(let k=0;k<6;k++)block(u,v-r-.21*k,.99-k*.18,1.07,.223,.109,'#b99067');
     stop(u+L/2,v,L+2*r,r*2+.6);
     for(let k=0;k<6;k++){
       const i=w*(k/12-.19),j=-B*.61+Math.sin(k)*.43;
       round(i,j,0,.54,.54,.23+k*.027,k%2?'#467875':'#d48656');
     }
   }else if(type==='fitness'){
     for(let i=-1;i<=1;i++){
       const u=i*w*.28;
       for(const k of [-1,1]){round(u+k*.55,0,0,.091,.091,1.71+i*.4,dark);round(u+k*.55,0,1.59+i*.4,.11,.11,.1,trim)}
       block(u,0,1.69+i*.4,1.17,.09,.072,trim);stop(u,0,1.2,.2)
     }
   }else if(type==='court'){
     for(const s of [-1,1]){
       const u=(A-.63)*s;
       round(u,0,0,.166,.166,3.3,dark);
       block(u-s*.27,0,2.93,.107,1.84,1.09,'#ecede1');block(u-s*.38,0,3.02,.13,.94,.087,'#ba5f3a');
       for(let j=0;j<16;j++)block(u-s*.58+.25*Math.cos(j*.3927),.25*Math.sin(j*.3927),3.06,.117,.059,.05,'#c85936',j*.3927+pi/2);
       stop(u,0,.36,.36)
     }
   }else throw Error('未知的园林元素 '+type);
 }
 for(const f of land.beds)group(f);
 function batch(list,geo,mat,shadow=true,mirror=true){
   if(!list.length)return;
   const o=mesh(list,geo,mat,shadow,true);landDetails.add(o);if(mirror)reflect.push(o);return o
 }
 const flat=new T.MeshLambertMaterial(),shiny=new T.MeshPhongMaterial({shininess:43,specular:0x49423a});
 batch(slabs,boxGeom,flat,false,false);batch(solid,boxGeom,shiny);
 batch(cyls,new T.CylinderGeometry(.5,.5,1,22),flat);
 batch(pebbles,new T.DodecahedronGeometry(.53,0),flat);
 batch(jets,boxGeom,new T.MeshPhongMaterial({opacity:.6,transparent:true,depthWrite:false}),false,false);
 batch(glow,boxGeom,new T.MeshBasicMaterial(),false,false);
 if(sticks.length){
   const beams=new T.InstancedMesh(boxGeom,flat,sticks.length);
   sticks.forEach(([m,c0],i)=>{beams.setMatrixAt(i,m);beams.setColorAt(i,c.set(c0))});
   beams.castShadow=beams.receiveShadow=true;landDetails.add(beams);reflect.push(beams)
 }
 const foliageGeo=new T.IcosahedronGeometry(.53,0);
 land.understory=shrubs;
 const flowers=batch(blooms,foliageGeo,flat,false,false);
 const updateWater=gardenMirror(reflect);
 return env=>{
   if(flowers)flowers.visible=env.green&&env.season!=='winter'&&env.near;
   updateWater(env)
 }
}
