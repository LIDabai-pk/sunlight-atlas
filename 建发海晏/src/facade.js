 function enclose(id,children){
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
   for(const p of children){
     x0=Math.min(x0,p.x-p.w/2);x1=Math.max(x1,p.x+p.w/2);
     y0=Math.min(y0,p.y-p.d/2);y1=Math.max(y1,p.y+p.d/2);
     z0=Math.min(z0,p.base);z1=Math.max(z1,p.base+p.h);
   }
   return {id,children,x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0+.0002,d:y1-y0+.0002,base:z0-.0001,h:z1-z0+.0002};
 }
 // Sweep a moulded profile around all four edges. Both WebGL and the sun
 // solver consume the same quad vertices and use the same diagonal.
 function cornice(b,z,south,side,primary){
   const id=b.name+'挑檐',sections=[],W=b.w/2,D=b.main/2;
   const lift=.19*Math.pow(south/1.5,.45);
   const k=primary?1:.76;
   // radial offset, elevation relative to roof, finish for the next strip
   const profile=[
    [0,-.42,'#392d2b'],[.43,-.42,'#d5a47d'],[.43,-.366,'#302322'],
    [.53,-.366,'#81573d'],[.56,-.355,'#ac7c5d'],[.93,-.19,'#644335'],[.93,-.155,'#ce9564'],
    [1,-.155,'#c18b66'],[1,-.104,'#433331'],[.981,-.104,'#4c3a34'],
    [.981,-.046,'#80634e'],[1,-.046,'#e0b085'],[1,0,'#ac7953'],
    [.89,0,'#7e695a'],[.89,-.038,'#998f80'],[0,-.038,'#9f9283']
   ];
   function edge(u,v){
     const rise=lift*(.69*Math.pow(u,6)+.31*Math.pow(v,4));
     return profile.map(([t,h])=>[
       b.x+u*(W-.16+t*(((u<0?b.joinW:b.joinE)?0:side)+.16)),
       b.front+D+v*(D-.16+t*((v<0?south:side*.72)+.16)),
       z+k*h+rise*t*t-.044*Math.sin(t*Math.PI)
     ]);
   }
   for(let a=0;a<4;a++){
     const count=a%2?12:Math.max(28,Math.ceil(b.w*.84));
     const row=[];
     for(let i=0;i<=count;i++){
       const u=i*2/count-1;
       row.push(a===0?edge(u,-1):a===1?edge(1,u):a===2?edge(-u,1):edge(-1,-u));
     }
     for(let i=0;i<count;i++){
       const faces=[],A=row[i],B=row[i+1];
       for(let j=0;j<profile.length-1;j++)faces.push([A[j],B[j],B[j+1],A[j+1],profile[j][2]]);
       const pts=A.concat(B),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
       sections.push({id,faces,x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,
         w:Math.max(...xs)-Math.min(...xs)+.001,d:Math.max(...ys)-Math.min(...ys)+.001,base:z-.49,h:.53+lift});
     }
   }
   const cap=enclose(id,sections);cap.owner=b.uid;return cap;
 }
 for(const b of renders){
   const {w,x,front:y,n,homeH:h,pitch}=b,ah=n*pitch;
   b.crown=false;
   b.bays=[];b.samples=[];b.trim=[];b.fins=[];
   const parts=[];
   function feature(tag,px,py,z,width,d,ht,color){
     const a={id:b.name+tag,x:px,y:py,base:b.base+z,w:width,d,h:ht,color};
     parts.push(a);b.trim.push(a);
   }
   for(let i=0;i<b.units.length;i++){
     const dir=(b.no===5?i===2:i%2)?-1:1,center=x+b.spans[i].ofs,uw=b.spans[i].width;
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
         feature('层间腰线',px,y-over/2,f*pitch-.105+(f?0:.105),width-.003,over,f?.46:.355,f?'#b28264':'#775441');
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
     for(let f=0;f<n;f++)feature('侧面腰线',sx+sign*.18,y+1.005,f*pitch,.36,3.59,.355,'#b28264');
   }
   relief.groups.push(enclose(b.id,parts));
   for(const q of [1.2,1.8,2.4]){
     const list=eaves.sets[q];
     
     list.push(cornice(b,b.top,b.under?q*.64:q,b.under?q*.54:q*.74,true));
   }
 }
