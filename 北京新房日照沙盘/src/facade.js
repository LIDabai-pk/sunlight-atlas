 function enclose(id,children){
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
   for(const p of children){
     x0=Math.min(x0,p.x-p.w/2);x1=Math.max(x1,p.x+p.w/2);
     y0=Math.min(y0,p.y-p.d/2);y1=Math.max(y1,p.y+p.d/2);
     z0=Math.min(z0,p.base);z1=Math.max(z1,p.base+p.h);
   }
   return {id,children,x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0+.0002,d:y1-y0+.0002,base:z0-.0001,h:z1-z0+.0002};
 }
 // A rounded metal roof band. The visual mesh and the ray tracer share each quad.
 function cornice(b,z,south,side){
   const id=b.name+'挑檐',sections=[],W=b.w/2,D=b.main/2;
   const profile=[
     [0,-.285,'#343b42'],[.8,-.285,'#78716a'],[.98,-.247,'#d5cbc0'],[1,-.19,'#c3b395'],
     [1,-.155,'#464950'],[.97,-.155,'#53585e'],[.97,-.075,'#d4c6ae'],[1,-.061,'#ece5d6'],
     [1,0,'#b4b3ae'],[0,0,'#999b9a']
   ];
   const path=[];
   for(let corner=0;corner<4;corner++){
     const sx=[1,1,-1,-1][corner],sy=[-1,1,1,-1][corner];
     for(let k=0;k<=7;k++){
       const a=(corner-1+k/7)*Math.PI/2;
       path.push(profile.map(([t,h])=>{
         const radius=.34+.56*t;
         return [b.x+sx*(W-.12+(.12+side)*t-radius)+radius*Math.cos(a),
           b.front+D+sy*(D-.12+(.12+(sy===-1?south:side*.75))*t-radius)+radius*Math.sin(a),z+h];
       }));
     }
   }
   for(let i=0;i<path.length;i++){
     const faces=[],A=path[i],B=path[(i+1)%path.length];
     for(let j=0;j<profile.length-1;j++)faces.push([A[j],B[j],B[j+1],A[j+1],profile[j][2]]);
     const pts=A.concat(B),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
     sections.push({id,faces,x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,
       w:Math.max(...xs)-Math.min(...xs)+.001,d:Math.max(...ys)-Math.min(...ys)+.001,base:z-.29,h:.295});
   }
   const cap=enclose(id,sections);cap.owner=b.uid;return cap;
 }
 for(const b of renders){
   const {w,x,front:y,n,homeH:h,pitch}=b,ah=b.level(n);
   b.crown=false;
   b.bays=[];b.samples=[];b.trim=[];b.fins=[];
   const parts=[];
   function feature(tag,px,py,z,width,d,ht,color){
     const a={id:b.name+tag,x:px,y:py,base:b.base+z,w:width,d,h:ht,color};
     parts.push(a);b.trim.push(a);
   }
   for(let i=0;i<b.units.length;i++){
     const dir=(i%2)?-1:1,center=x+b.spans[i].ofs,uw=b.spans[i].width;
     // End glazing, recessed living-room bay and narrower inner opening.
     const cuts=uw>12.7?[0,.27,.65,.82,1]:[0,.322,.722,1];
     const depths=uw>12.7?[.47,.074,.315,.095]:[.47,.074,.26];
     for(let j=0;j<depths.length;j++){
       const width=uw*(cuts[j+1]-cuts[j]),px=center+dir*uw*((cuts[j]+cuts[j+1])*.5-.5);
       const depth=depths[j],end=(i===0||i===b.units.length-1)&&j===0;
       b.bays.push({i,j,dir,px,width,depth,end});
       if(cuts[j]<=.5&&cuts[j+1]>.5)b.samples.push(depth);
       feature('窗间墙',px,y-depth/2,0,width-.004,depth,ah,'#384246');
       for(let f=0;f<n;f++){
         const over=depth+(j===0?.32:j===1?.20:.24);
         feature('层间腰线',px,y-over/2,b.level(f)-.105+(f?0:.105),width-.003,over,f?.46:.355,f?'#b28264':'#775441');
       }
       if(j>0){
         const tx=center+dir*uw*(cuts[j]-.5);
         const main=j===1,dd=main?.708:.414,ww=main?.42:.24;
         b.fins.push({tx,dd,ww,main});
         feature('竖框',tx,y-dd/2,0,ww,dd,ah,main?'#ab7350':'#cabfb0');
       }
     }
     if(i){
       const px=center-uw/2;
       feature('窗间墙',px,y-.207,0,.38,.414,ah,'#e0dcd2');
     }
   }
   for(const sign of [-1,1]){
     if(sign<0?b.joinW:b.joinE)continue;
     const sx=x+sign*w/2;
     feature('转角窗',sx+sign*.09,y+1.125,0,.18,3.19,ah,'#435462');
     for(let f=0;f<n;f++)feature('侧面腰线',sx+sign*.18,y+1.005,b.level(f),.36,3.59,.355,'#b28264');
   }
   if(b.upper){
     b.trim=b.trim.flatMap(a=>b.clip(a));
     relief.groups.push(world(b,enclose(b.id,b.trim)));
   }else relief.groups.push(world(b,enclose(b.id,parts)));
   if(!b.under)for(const q of [.6,1.2,1.8]){
     const list=eaves.sets[q];
     
     const cap=b.upper?{...b,x:b.roofX,w:b.roofWidth}:b;
     list.push(world(b,cornice(cap,b.top,q,q*.74)));
   }
 }
