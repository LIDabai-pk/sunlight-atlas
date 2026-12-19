function makeScene(canvas) {
 const T=THREE;
 const renderer = new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(2,Math.max(devicePixelRatio,1.35)));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),portrait=new T.PerspectiveCamera(29,1,.25,1800),survey=new T.OrthographicCamera(-200,200,150,-150,1,2600);
 let camera=survey;
 scene.background=new T.Color('#e8ecee');
 const dir=new T.DirectionalLight(0xffefd7,3);
 const sky=new T.HemisphereLight(0xf1f6ff,0xc8d6e8,2.2);
 const fillLight=new T.DirectionalLight(0xfff7ef,.42);
 fillLight.position.set(-260,450,210);
 scene.add(sky,dir,dir.target,fillLight);
 dir.castShadow=true;
 const resolution=Math.min(renderer.capabilities.maxTextureSize,innerWidth<680?2048:4096);
 dir.shadow.mapSize.set(resolution,resolution);
 Object.assign(dir.shadow.camera,{left:-226,right:226,top:185,bottom:-185,near:70,far:870});
 dir.shadow.normalBias=.078;dir.shadow.bias=-.000036;
 dir.shadow.camera.updateProjectionMatrix();
 let seed=437, rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const land=makeLandscape(rand);
 const map=new T.CanvasTexture(land.canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const plane = new T.Mesh(new T.PlaneGeometry(land.L,land.L,64,64),new T.MeshLambertMaterial({map}));
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;plane.position.y=-.035;scene.add(plane);
 const infPlane=new T.Mesh(new T.PlaneGeometry(4500,4500,32,32),new T.MeshLambertMaterial({color:0xeeefec}));
 infPlane.rotation.x=-Math.PI/2;infPlane.position.y=-.62;scene.add(infPlane);
 const boxGeom=new T.BoxGeometry(1,1,1), temp=new T.Object3D(), c=new T.Color();
 const mainM=new T.MeshLambertMaterial({color:0xffffff}),blocks=[],decor=[],outside=[],foliage=[],roofs=[],trunks=[],adjDecor=[];
 // x,y,base,width,depth,height,colour,rotation around vertical axis
 const box=(list,x,y,z,w,d,h,color,rot=0)=> list.push([x,y,z,w,d,h,color,rot]);
 function mesh(list,geometry,mat,cast,receive){
   const inst=new T.InstancedMesh(geometry,mat,list.length);
   list.forEach(([x,y,z,w,d,h,color,rot],i)=>{
     temp.position.set(x,z+h/2,-y);temp.scale.set(w,h,d);temp.rotation.set(0,rot,0);
     temp.updateMatrix();inst.setMatrixAt(i,temp.matrix);inst.setColorAt(i,c.set(color));
   });
   inst.castShadow=cast;inst.receiveShadow=receive;inst.computeBoundingSphere();scene.add(inst);
   return inst;
 }

 const stone='#888e97',bronze='#878d98',ink='#19202c',edge='#d4d5d6',pale='#979da7';
 const facadePaint={'#b28264':'#9ba0ab','#775441':'#484c55','#ab7350':'#bcae9a','#cabfb0':'#858995','#e0dcd2':'#8f95a0','#435462':'#1c2839'};
 const picks=[], pickMat=new T.MeshBasicMaterial(), houses=[];
 const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});
 const bronzeM=new T.MeshPhongMaterial({color:0xffffff,specular:0x4c4438,shininess:43});
 const nearWalls=Array.from({length:12},()=>new T.Vector4());
 const wallInfo=Array.from({length:12},()=>new T.Vector2());
 const reflection={value:0};
 let lastReflection='';
 const paneM=new T.MeshPhongMaterial({color:0xffffff,shininess:74,specular:0x3b4c56});
 // Subtle sky tint and an upper reveal shadow, evaluated per pane.
 paneM.onBeforeCompile=shader=>{

   shader.uniforms.nearWalls={value:nearWalls};shader.uniforms.wallInfo={value:wallInfo};
   shader.uniforms.reflStrength=reflection;
   const vary='varying vec3 paneCoord;varying vec3 worldPane;varying vec3 drapeStyle;\n';
   shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n paneCoord=position;worldPane=(instanceMatrix*vec4(position,1.)).xyz;vec3 cell=fract(instanceMatrix[3].xyz*vec3(.1031,.1030,.0973));cell+=dot(cell,cell.yzx+33.33);drapeStyle=fract((cell.xxy+cell.yxx)*cell.zyx);if(instanceMatrix[1].y<1.68)drapeStyle.x=1.;');
   shader.fragmentShader=vary+
    'uniform vec4 nearWalls[12];uniform vec2 wallInfo[12];uniform float reflStrength;\n'+
    shader.fragmentShader.replace('#include <opaque_fragment>', String.raw`
    float rim=pow(1.0-clamp(abs(normal.z),0.0,1.0),2.0);
    float level=paneCoord.y+.5;
    // Vertical glazing, a darker reveal under the head, and a cool sky gradient.
    float edgeX=abs(paneCoord.z)>.499?paneCoord.x:paneCoord.z;
    float pixel=max(.0001,fwidth(edgeX));
    float band=1.-smoothstep(.045,.22,pixel);
    float reveal=smoothstep(.83,1.,level);
    float border=1.-smoothstep(.43,.5,abs(edgeX));
    outgoingLight*=.74+.22*level-.28*reveal;
    outgoingLight+=vec3(.09,.16,.23)*(.07+rim*.50)*(.45+level);
    float xGlass=0.5+edgeX;
    if(drapeStyle.x<.29){
      float widthL=.065+.32*drapeStyle.y;
      float widthR=.05+.29*drapeStyle.z;
      if(drapeStyle.x<.13)widthR+=.55;
      float panels=1.-smoothstep(widthL-pixel,widthL+pixel,xGlass)
        *smoothstep(widthR-pixel,widthR+pixel,1.-xGlass);
      float pleats=sin(edgeX*135.+drapeStyle.z*5.)*(1.-smoothstep(.008,.043,pixel));
      float shade=clamp(.20+pleats*.047+.05*level-.13*reveal,.04,.3);
      vec3 cloth=mix(vec3(.85,.91,.96),vec3(1.,.87,.72),drapeStyle.y)*shade;
      outgoingLight=mix(outgoingLight,cloth,panels*(.21+.16*band)*(.49+.51*border));
    }
    outgoingLight*=.90+.10*border;
    outgoingLight*=vec3(.64,.68,.74);outgoingLight+=vec3(.003,.012,.024)*smoothstep(.18,.85,level);
    if(reflStrength>0.001){
      // Approximate first reflection in neighbouring rectangular envelopes.
      vec3 V=normalize(worldPane-cameraPosition);
      vec3 R=reflect(V,inverseTransformDirection(normal,viewMatrix));
      vec2 inv=1./(sign(R.xz+vec2(1.e-6))*max(abs(R.xz),vec2(.0001)));
      float nearestHit=280.;
      vec3 reflected=mix(vec3(.15,.24,.37),vec3(.031,.17,.46),smoothstep(.02,.68,R.y));
      reflected=mix(vec3(.11,.149,.117),reflected,smoothstep(-.22,.04,R.y));
      for(int i=0;i<12;i++){
        vec4 r=nearWalls[i];
        vec2 off=r.xy-worldPane.xz;
        vec2 d1=(off-r.zw)*inv,d2=(off+r.zw)*inv;
        vec2 lo=min(d1,d2),hi=max(d1,d2);
        float hitD=max(lo.x,lo.y);
        if(hitD<.2||hitD>nearestHit||hitD>min(hi.x,hi.y))continue;
        vec3 q=worldPane+hitD*R;
        if(q.y<0.||q.y>wallInfo[i].x)continue;
        nearestHit=hitD;
        float strip=fract((lo.x>lo.y?q.z:q.x)/3.52);
        float floorT=fract(q.y/wallInfo[i].y);
        float glass=smoothstep(.10,.17,floorT)*(1.-smoothstep(.92,1.,floorT))*smoothstep(.03,.11,strip)*(1.-smoothstep(.86,.94,strip));
        reflected=mix(vec3(.26,.22,.193),vec3(.062,.095,.124),glass);
        reflected=mix(reflected,vec3(.29,.35,.4),.12+.36*smoothstep(25.,180.,hitD));
      }
      float facing=abs(dot(V,inverseTransformDirection(normal,viewMatrix)));
      float grazing=pow(1.-facing,2.);
      float skyline=smoothstep(.04,.98,worldPane.y/54.0);
      float skyVisible=step(279.,nearestHit);
      float blue=skyVisible*smoothstep(.43,1.,skyline);
      vec3 tint=mix(reflected*.52,vec3(.033,.135,.364),blue);
      outgoingLight=mix(outgoingLight,tint,reflStrength*(.106+.21*grazing+.30*blue));
    }
    #include <opaque_fragment>`);
 };
 const capM=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:34,specular:0x39322d});
 const paneColors=['#16283b','#173453','#0a1525','#152334','#12253d','#1d3853','#172333'];
 const glass=()=>paneColors[Math.floor(rand()*paneColors.length)];
 const condenserSkin=(()=>{
   const atlas=document.createElement('canvas');atlas.width=160;atlas.height=96;
   const ctx=atlas.getContext('2d');
   ctx.fillStyle='#c2c7c5';ctx.fillRect(0,0,160,96);
   ctx.strokeStyle='#8a9495';ctx.strokeRect(4,4,152,88);
   ctx.fillStyle='#535e61';ctx.beginPath();ctx.arc(51,48,38,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#a4adae';ctx.lineWidth=1.5;
   for(let j=5;j<39;j+=4){ctx.beginPath();ctx.arc(51,48,j,0,Math.PI*2);ctx.stroke()}
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(51,48);
     ctx.lineTo(51+Math.cos(a)*38,48+Math.sin(a)*38);ctx.stroke();
   }
   ctx.fillStyle='#a2abad';ctx.fillRect(101,5,2,86);
   ctx.fillStyle='#859291';ctx.fillRect(115,18,29,7);
   for(let j=0;j<5;j++)ctx.fillRect(115,57+j*4,29,2);
   const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;
   return new T.MeshLambertMaterial({map:tex});
 })();
 const condenserPlane=new T.PlaneGeometry(1,1);
 function claddingRibbon(out,rows,y0,y1,front,side){
  const face=(a,b,c,d,color)=>{
    const tint=new T.Color(color);
    for(const v of [a,b,c,c,d,a]){
      out.p.push(...v);out.c.push(tint.r,tint.g,tint.b);
    }
  };
  const closed=Math.hypot(rows.at(-1)[0]-rows[0][0],rows.at(-1)[1]-rows[0][1])<1e-6;
  let prev;
  for(const row of rows){
    const [u,z,v,w]=row;
    const next=[[u,z,-y0],[v,w,-y0],[v,w,-y1],[u,z,-y1]];
    if(prev){
      // Keep face normals pointing outwards for the directional snow mask.
      const flip=((u-prev[0][0])*(w-z)-(z-prev[0][1])*(v-u))*(y1-y0)<0;
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        const shade=j===0?front:side;
        if(flip)face(prev[j],prev[k],next[k],next[j],shade);
        else face(prev[j],next[j],next[k],prev[k],shade);
      }
    }else if(!closed)face(...next,side);
    prev=next;
  }
  if(!closed)face(...prev,side);
}
 
 for(const b of Site.renders){
   const {x,front:y,n,w,d,homeH:h,pitch,rear,main:rd}=b;
   const ah=n*pitch,back=y+b.shoulder,wing=b.cores.length;
   const shell=[],metal=[],panes=[],detail=[],masonry=[],condensers=[];
   for(const a of b.pieces){
     box(shell,a.x,a.y,a.base,a.w,a.d,a.h,stone);
     const obj=new T.Mesh(boxGeom,pickMat);
     obj.position.set(a.x,a.base+a.h/2,-a.y);obj.scale.set(a.w,a.h,a.d);
     obj.updateMatrixWorld();obj.userData.b=b;picks.push(obj);
   }
   // YJ south: the open-day photo indicates grouped joints, split crowns and pale infill.
   const ribbon={p:[],c:[]},left=x-w/2,whole=Site.get(b.parent),shift=b.base-whole.base;
   const pearl='#d9dce0',silver='#b9bec7',slate='#515a69',shadow='#272e38',ivory='#ede0cd',champagne='#beae99';
   const openings=b.bays.slice().sort((a,c)=>a.px-c.px);
   const joints=openings.slice(1).map(a=>a.px-a.width*.5);
   const pattern=wing===1?[[.29,3],[.59,0],[.80,1]]:wing===2?[[.181,2],[.306,0],[.399,1],[.552,2],[.803,5]]:
    [[.122,2],[.245,0],[.355,1],[.472,2],[.596,3],[.743,1],[.876,4]];
   const piers=[];
   for(const [frac,lower] of pattern){
     const aim=left+w*frac;joints.sort((a,c)=>Math.abs(a-aim)-Math.abs(c-aim));
     if(joints.length)piers.push({tx:joints.shift(),lower})
   }
   const active=tx=>piers.some(p=>Math.abs(p.tx-tx)<.06);
   for(const a of b.trim){
     if(['#ab7350','#cabfb0','#e0dcd2'].includes(a.color))continue;
     box(metal,a.x,a.y,a.base-b.base,a.w,a.d,a.h,facadePaint[a.color]||a.color)
   }
   // Pale panels meet the stepped window reveals. Preserve every analytical sample.
   for(const [idx,bay] of openings.entries()){
     const {px,width:sw,depth,j,dir,end}=bay;
     const face=y-depth,west=px-sw/2,east=px+sw/2;
     const sample=px+(end?-dir*(Math.min(.83,sw*(j===1?.16:.13))+.07)/2:0);
     const mid=x+b.spans[bay.i].ofs;
     const safeMid=mid>west&&mid<east?mid:sample;
     const endW=idx===0,endE=idx===openings.length-1;
     let lw=active(west)?.285:.11,rw=active(east)?.285:.11;
     if(j!==1){
       if(endW||!endE&&(idx+bay.i)%2===0)rw=Math.min(sw*.385,1.43);
       else lw=Math.min(sw*.38,1.42)
     }
     if(endW)lw=.031;if(endE)rw=.031;
     lw=Math.max(.025,Math.min(lw,Math.min(sample,safeMid)-west-.32));
     rw=Math.max(.025,Math.min(rw,east-Math.max(sample,safeMid)-.32));
     const gw=sw-lw-rw,gx=west+lw+gw*.5,reveal=Math.max(.11,.556-depth);
     for(let f=0;f<n;f++){
       const z=f*pitch,z0=z+.401,gh=pitch-.64;
       for(const s of [-1,1]){
         const wid=s<0?lw:rw;if(wid<.06)continue;
         const wall=s<0?west+wid/2:east-wid/2;
         box(masonry,wall,face-reveal/2+.014,z+.292,wid-.012,reveal,pitch-.367,wid>.44?(idx%4===0?'#c5c9d1':'#b0b5bf'):'#858c98');
         box(detail,wall,face-reveal-.004,z+.286,wid-.012,.047,.048,shadow);
         if(wid>.54)box(detail,wall+s*wid*.335,face-reveal+.009,z+.344,.015,.028,gh+.12,'#787e89')
       }
       box(panes,gx,face-.016,z0,gw,.035,gh,glass());
       for(const xx of [west+lw,east-rw])box(metal,xx,face-.048,z0-.034,.068,.092,gh+.068,ink);
       box(metal,gx,face-.046,z+.342,gw+.038,.148,.079,ink);
       box(metal,gx,face-.082,z+pitch-.266,gw+.04,.193,.127,shadow);
       box(detail,gx,face-.088,z+pitch-.325,gw,.109,.058,'#111c2b');
       const sg=idx%2?1:-1,sashW=Math.min(.81,gw*.32),hinge=gx+sg*(gw*.5-sashW);
       box(metal,hinge,face-.069,z0,.052,.105,gh,ink);
       box(detail,hinge+sg*.044,face-.099,z0,.021,.067,gh,slate);
       box(detail,hinge+sg*sashW/2,face-.086,z+1.07,sashW,.095,.055,ink);
       box(detail,hinge+sg*.055,face-.138,z+1.28,.026,.052,.162,'#9a9c9f');
       if(gw>3.02)box(metal,gx-sg*(gw*.5-.695),face-.054,z0,.054,.088,gh,ink);
       box(detail,gx,face-.078,z+.968,gw,.046,.028,'#666f79');
       const special=Math.abs(z+shift-2*whole.pitch)<.14;
       const over=active(west)||active(east)||j===0?.84:.653;
       box(metal,px,y-over*.5,z-.083,sw-.004,over,.438,special?champagne:silver);
       box(metal,px,y-over-.013,z+.287,sw,.081,.09,special?ivory:pearl);
       box(metal,px,y-over+.006,z-.131,sw,.073,.078,special?'#816a51':'#464e5a');
       box(detail,px,y-over-.018,z+.107,sw,.041,.024,'#878f9d');
       box(detail,px,y-over-.028,z+.26,sw,.041,.022,'#f4f4f1');
       if(sw>2.8)box(detail,px,y-over-.034,z-.038,.014,.034,.301,'#68707e');
     }
   }
   // Rolls on each side of the mullion turn into the horizontal returns.
   for(const {tx,lower} of piers){
     const top=whole.h-shift+(lower===0?1.53:lower===1?-.09:-(lower-1)*whole.pitch+.155);
     if(top<=.05)continue;
     const high=lower===0,face=y-(high?1.175:1.029),r=high?1.08:.784;
     const endZ=top-r,hh=Math.min(b.under?ah:ah+1.64,endZ),beam=high?.678:.539;
     if(hh>0){
       box(metal,tx,face+.273,0,beam,.604,hh,champagne);
       box(metal,tx,face-.027,0,beam*.56,.084,hh,'#c8bcae');
       for(const s of [-1,1]){
         box(metal,tx+s*(beam/2-.044),face-.072,0,.104,.128,hh,ivory);
         box(detail,tx+s*(beam/2-.112),face-.067,0,.028,.055,hh,'#817569');
         for(let f=1;f<n&&f*pitch<hh;f++)box(detail,tx+s*beam*.23,face-.122,f*pitch+.047,beam*.465,.028,.016,'#786f68');
       }
     }
     if(top>ah+.01&&b.under)continue;
     const low=Math.max(0,endZ);
     if(top>low)box(metal,tx,face+.241,low,beam*.74,.55,top-low,'#b7ac9e');
     if(endZ<0&&b.isTop)continue;
     for(const s of [-1,1]){
       const reach=high?Math.min(4.42,w*.146):Math.min(2.38,w*.094);
       const rows=[],inner=[],cx=tx+s*(r+beam*.39);
       for(let step=0;step<=20;step++){
         const phi=step*Math.PI/40,cs=Math.cos(phi),sn=Math.sin(phi);
         const p=d=>[cx-s*(r+d)*cs,endZ+(r+d)*sn];
         rows.push([...p(-.105),...p(.105)]);inner.push([...p(-.172),...p(-.105)])
       }
       rows.push([tx+s*reach,top-.105,tx+s*reach,top+.105]);
       inner.push([tx+s*reach,top-.172,tx+s*reach,top-.105]);
       claddingRibbon(ribbon,rows,face-.129,face+.34,ivory,'#a99a87');
       claddingRibbon(ribbon,inner,face-.066,face+.23,'#827467','#655c51')
     }
   }
   // Rounded outer corners of the aluminium floor edges.
   for(let f=0;f<n;f++)for(const s of [-1,1]){
     const z=f*pitch-.084,tx=x+s*w*.5;
     for(let i=0;i<10;i++){
       const a=(i+.5)*Math.PI/20;
       box(metal,tx+s*.32*Math.sin(a),y-.501-.32*Math.cos(a),z,.069,.098,.441,silver,s*a);
       box(detail,tx+s*.339*Math.sin(a),y-.501-.339*Math.cos(a),z+.375,.071,.102,.079,pearl,s*a)
     }
   }

   for(const sign of [-1,1]){
     if(sign<0?b.joinW:b.joinE)continue;
     const side=x+sign*w/2;
     const flank=(list,off,along,z,width,length,height,color)=>box(list,side+sign*off,y+along,z,width,length,height,color);
     // Corner glazing folds round into a stone return, with a second projecting bay.
     flank(metal,.182,-.469,0,.06,.071,ah,ink);
     flank(metal,.04,-.485,0,.22,.08,ah,ink);
     flank(masonry,.048,(rd+2.73)/2,0,.11,rd-2.73,ah,pale);
     flank(metal,.17,3.08,0,.47,.497,ah,'#c5b9a9');
     flank(metal,.412,3.08,0,.104,.284,ah,'#e1d9ce');
     flank(detail,.359,3.03,0,.04,.085,ah,edge);
     const bw=Math.min(3.18,rd*.31),mid=3.46+bw/2;
     // Rear setback carries the smaller window stack and service screen.
     if(b.shoulder>rd+.5){
       const span=b.shoulder-rd,rh=rear||h;
       flank(masonry,.045,rd+span*.5,0,.096,span,rh,'#b8b9b8');
       flank(metal,.12,rd+span-.21,0,.255,.42,rh,'#838790');
       const ext=span*.62;
       for(let f=0;f<Math.floor((rh+.16)/pitch);f++){
          const z=f*pitch,py=rd+span*.43;
          flank(panes,.111,py,z+.63,.055,ext,pitch-.98,glass());
          flank(metal,.155,py+.19,z+.56,.083,.061,pitch-.89,ink);
          flank(metal,.145,rd+span/2,z,.312,span,.348,'#989fa8');
          flank(detail,.218,rd+span/2,z+.331,.202,span,.06,edge);
       }
     }
     flank(metal,.169,mid,0,.35,bw,ah,'#3f403e');
     const air=rd-1.06;
     // Thin age-neutral cladding joints on longer side panels.
     for(let seam=3.36+bw;seam<air-.66;seam+=1.32)
       flank(detail,.111,seam,0,.018,.022,ah,'#747776');
     flank(detail,.255,2.385,.04,.022,.023,ah-.04,'#686e70');
     flank(masonry,.085,air,0,.18,1.18,ah,'#3b3c3d');
     for(let l=0;l<10;l++)flank(detail,.194,air-.53+l*.118,0,.14,.037,ah,'#757883');
     for(let f=0;f<n;f++){
       const z=f*pitch;
       flank(panes,.189,1.098,z+.39,.028,3.064,pitch-.55,glass());
       flank(metal,.217,.32,z+.365,.06,.066,pitch-.51,ink);
       flank(masonry,.204,1.84,z+.35,.09,1.16,pitch-.452,'#9096a0');
       flank(detail,.255,1.84,z+.35,.015,.028,pitch-.452,'#938e88');
       flank(metal,.16,1.256,z-.084,.399,3.16,.446,silver);
       flank(metal,.194,1.302,z+.287,.432,3.188,.079,pearl);
       flank(metal,.126,(rd+2.8)/2,z-.09,.259,rd-2.8,.445,bronze);
       flank(panes,.351,mid,z+.46,.028,bw-.24,pitch-.69,glass());
       flank(metal,.395,mid+.68,z+.4,.092,.072,pitch-.59,ink);
       flank(metal,.253,mid,z-.10,.514,bw+.12,.461,'#9ba0ab');
       flank(detail,.445,mid,z+.323,.19,bw+.15,.065,edge);
       flank(detail,.401,mid,z+.38,.138,bw-.09,.076,'#273140');
       flank(detail,.269,(rd+2.8)/2,z+.31,.068,rd-2.8,.061,edge);
       flank(detail,.28,1.062,z-.09,.218,3.78,.051,'#373d4a');
       flank(detail,.384,1.062,z-.03,.04,3.78,.035,'#bec2cd');
       flank(metal,.157,air,z+.01,.34,1.28,.35,'#797f8d');
       if(air-mid-bw/2>1.36)flank(panes,.125,air-.99,z+.78,.063,.58,pitch-1.06,glass());
     }
   }
   // North stair cores, service windows and balcony returns.
   for(let j=0;j<wing;j++){
     const px=x+b.cores[j].ofs,ww=b.cores[j].width,nh=rear||h;
     const floors=Math.min(n,Math.floor((nh+.25)/pitch));
     for(const sign of [-1,1]){
       const tx=px+sign*.392*ww;
       box(metal,px+sign*.299*ww,back+.16,0,.28,.39,nh,bronze);
       for(let f=0;f<floors;f++){
         const z=f*pitch;
         box(panes,tx,back+.05,z+.65,ww*.138,.117,pitch-.99,glass());
         box(detail,tx+.29,back+.125,z+.63,.067,.07,pitch-.95,ink);
         box(metal,tx,back+.18,z+.04,ww*.21,.42,.36,'#9da2ad');
         box(panes,px+sign*.087*ww,y+d+.04,z+.65,ww*.106,.091,pitch-1.02,glass());
         box(metal,px+sign*.087*ww,y+d+.084,z+.36,ww*.132,.205,.19,'#98a0aa');
         const ac=px+sign*.23*ww;
         const rack=ww*.126, unitW=Math.min(1.16,rack*.62);
         const outer=y+d+.23, unitX=ac+sign*rack*.099;
         box(masonry,ac,y+d-.63,z+.37,rack,.15,pitch-.43,'#393c3b');
         box(metal,ac,y+d-.345,z-.025,rack+.16,1.23,.365,bronze);
         box(detail,ac,outer,z+.304,rack+.18,.136,.065,edge);
         box(detail,unitX,outer-.392,z+.428,unitW,.467,.76,'#b5bbb9');
         box(condensers,unitX,outer-.15,z+.445,unitW*.99,1,.733,'#ffffff',Math.PI);
         for(let k=0;k<4;k++)
           box(detail,ac,outer,z+.47+k*.174,rack,.085,.071,'#626062');
         for(const s of [-1,1]){
           const jamb=ac+s*(rack/2-.027);
           box(detail,jamb,outer,z+.356,.05,.083,.856,'#504e4a');
           box(detail,jamb,outer-.415,z+1.158,.06,.91,.056,'#474746');
         }
         box(metal,ac,outer,z+1.157,rack+.045,.101,.060,'#484745');
       }
     }
     // Estimated vestibule on the north core.
     if(b.isTop)continue;
     const threshold=y+d, pw=Math.min(6.2,ww*.26);
     const room=2.28;
     const depth=Math.min(.90,room*.50), entry=threshold+depth;
     const soffit=2.84, doorW=2.18, capLength=Math.min(2.64,room+.45);
     box(masonry,px,threshold+depth/2,0,pw,depth,soffit,'#454642');
     box(panes,px,entry+.02,.18,pw-.82,.058,soffit-.22,'#33484b');
     for(let k=0;k<3;k++){
       const run=room*(1-.114*k);
       box(masonry,px,threshold+run/2,k*.052,pw+1.06-.24*k,run,.052,k===2?'#b7b2a6':'#9f9d93');
     }
     for(const s of [-1,1]){
       const pierX=px+s*(pw/2-.23);
       box(masonry,pierX,entry+.04,.15,.47,.29,soffit-.15,'#66655c');
       box(detail,pierX+s*.173,entry+.19,.15,.041,.064,soffit-.15,edge);
       box(detail,pierX,entry+.22,.90,.15,.14,1.21,'#302e2b');
       box(detail,pierX,entry+.304,.99,.085,.055,1.02,'#ffdfa4');
       box(metal,px+s*doorW/2,entry+.088,.15,.081,.12,soffit-.15,bronze);
       box(detail,px+s*.114,entry+.157,.89,.027,.081,.85,edge);
       box(detail,px+s*(pw/2-.587),entry+.079,.17,.031,.073,soffit-.20,ink);
     }
     box(detail,px,entry+.084,.15,.06,.102,2.17,bronze);
     box(metal,px,entry+.082,2.321,pw-.92,.088,.082,bronze);
     box(metal,px,threshold+capLength/2,soffit,pw+1.19,capLength,.221,'#524b40');
     box(metal,px,threshold+capLength/2,soffit+.18,pw+1.28,capLength+.05,.096,bronze);
     box(detail,px,threshold+capLength-.068,soffit-.035,pw+.86,.055,.037,'#f4cf8f');
     box(detail,px,threshold+capLength+.02,soffit+.043,pw+1.19,.055,.024,edge);
   }
   if(!b.under){
     const span=(wing===1?.635:.608)*w,mid=left+span*.5,railW=w-span-.86;
     const fascia=y-.732;
     box(masonry,x,y+rd/2,h,w-.18,rd-.2,.054,'#a4a7ad');
     box(metal,x,y-.303,h-.318,w+.48,1.10,.264,silver);
     box(metal,x,y-.874,h-.346,w+.51,.061,.064,slate);
     box(metal,mid,fascia+.25,h,span,.523,1.42,'#303d4d');
     box(panes,mid,fascia-.038,h+.06,span-.094,.108,1.19,'#2c506e');
     const count=Math.ceil(span/2.27);
     for(let i=0;i<=count;i++)box(metal,left+i*span/count,fascia-.112,h,.052,.101,1.38,'#536373');
     box(metal,mid,fascia+.164,h+1.248,span+.339,1.102,.314,champagne);
     box(metal,mid,fascia-.401,h+1.513,span+.385,.131,.095,pearl);
     box(metal,mid,fascia-.289,h+1.218,span+.35,.171,.077,slate);
     const step=railW/Math.ceil(railW/.421);
     for(let k=0;k<=Math.round(railW/step);k++){
       const px=left+span+.162+k*step;
       box(metal,px,y-.285,h,.104,.432,1.078,'#edf0f4');
       box(detail,px+.045,y-.472,h,.024,.101,1.071,'#a2a7b1')
     }
     box(metal,left+span+.162+railW*.5,y-.304,h+1.061,railW+.147,.468,.086,'#f1f1ef');
     for(const s of [-1,1]){
       box(metal,x+s*(w*.5-.12),y+rd*.5,h,.191,rd-.185,.258,bronze);
       box(metal,x+s*(w*.5+.19),y+rd*.5,h-.335,.459,rd+.42,.249,silver);
     }
     box(metal,x,y+rd-.182,h,w-.16,.19,.217,bronze)
   }

   if(!b.under)for(let j=0;j<wing;j++){
     const px=x+b.cores[j].ofs;
     box(masonry,px,y+rd*.62,h+.044,4.32,2.55,.52,'#877e73');
     box(masonry,px,y+rd*.62,h+.56,4.52,2.68,.106,'#d0cabe');
     for(let a=0;a<5;a++)box(detail,px+3.2+a*.49,y+rd*.55,h+.055,.34,1.92,.21,'#766f68');
   }
   if(rear)box(masonry,x,y+rd+(b.shoulder-rd)*.5,rear,w+.11,b.shoulder-rd+.16,.13,'#b5ab9e');
   for(const list of [metal,masonry,panes,detail,condensers])for(const item of list)item[2]+=b.base;
   if(b.grade>0){
     box(shell,x,b.y,0,w,d,b.grade,'#aaa397');
     for(const core of b.cores){
        const stairCount=Math.ceil(b.grade/.16);
        for(let i=0;i<=stairCount;i++)box(shell,x+core.ofs,y+d+1.1+i*.177,0,Math.min(7.5,core.width*.32),2.4+.354*i,b.grade*(stairCount+1-i)/(stairCount+1),'#a8a18e');
     }
   }
   const body=mesh(shell,boxGeom,mainM,true,true);
   const trim=mesh(metal,boxGeom,bronzeM,true,true);
   const finish=mesh(masonry,boxGeom,mainM,false,true);
   const windows=mesh(panes,boxGeom,paneM,false,true);
   const fine=mesh(detail,boxGeom,bronzeM,false,true);
   if(condensers.length)fine.add(mesh(condensers,condenserPlane,condenserSkin,false,true));
   if(ribbon.p.length){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(ribbon.p,3));
     g.setAttribute('color',new T.Float32BufferAttribute(ribbon.c,3));
     g.computeVertexNormals();const curved=new T.Mesh(g,capM);curved.receiveShadow=true;
     curved.position.y=b.base;finish.add(curved);
   }
   houses.push({b,body,trim,finish,windows,fine});
 }

 // The west clubhouse is next to the sunken court. Only the roof slabs span the open gates.
 for(const a of Site.amenities){
   const {x,y,w,d,h,base:z}=a,top=z+h;
   if(a.canopy){
     box(blocks,x,y,z,w,d,h,'#8f806e');
     box(decor,x,y,z+.035,w+.24,d+.24,.082,'#423830');
     box(decor,x,y,top-.045,w+.25,d+.25,.074,'#ddcfb7');
     if(a.id.startsWith('南门')){
       // The asymmetric scoop is articulated with closely spaced roof ribs.
       const n=112;
       for(let j=0;j<n;j++){
         const u=(j+.5)/n,shift=w*(u-.5),lift=1.52*Math.exp(-Math.abs(u-.76)*17)+.16*Math.sin(u*2*Math.PI);
         box(decor,x+shift,y,top-.06,w/n+.018,d+.11,Math.max(.02,lift+.17),'#756251');
         box(decor,x+shift,y,top+lift+.10,w/n+.029,d+.38,.091,'#403932');
         box(decor,x+shift,y-d/2-.14,top+lift+.038,.053,.103,.083,'#d5c5a8');
       }
       for(const side of [-1,1]){
         const px=x+side*7.65;
         box(decor,px,y,0,1.47,d-.16,z,'#544335');
         for(let m=0;m<12;m++)box(decor,px+(m-5.5)*.125,y-d/2+.033,0,.056,.27,z,'#b2a591');
         for(let m=0;m<17;m++){
           const f=(m+.5)/17,flair=1.95*(1-Math.sqrt(1-f*f));
           box(decor,px,y,z-1.95+f*1.95,1.47+flair*2,d-.12,.132,'#7d604b');
         }
       }
     }else{
       for(const offset of [-1,1])box(decor,x+offset*(w/2-.44),y,0,.32,.39,z,'#564941');
     }
     continue;
   }
   const entry=a.kind==='west';
   if(z>0)box(blocks,x,y,0,w,d,z,'#aaa59f');
   box(blocks,x,y,z,w,d,h,entry?'#344953':'#b8b7b0');
   box(decor,x,y,top-.36,w+.72,d+.72,.34,'#7a6e5f');
   box(decor,x,y,top-.03,w+.78,d+.78,.084,'#e6ded1');
   if(entry){
     for(const s of [-1,1])for(let i=0;i<=16;i++){
       box(decor,x+s*(w/2+.042),y+d*(i/16-.5),z,.128,.084,h-.19,'#b9a688');
     }
     for(let i=0;i<14;i++)box(decor,x-w*.28+i*.41,y,top+.04,.09,d-.72,.095,'#544b3e');
   }else{
     const repeat=Math.floor(w/.34);
     for(let i=0;i<repeat;i++)box(decor,x-w/2+(i+.5)*w/repeat,y-d/2-.05,z+.6,.166,.155,h-1.53,'#908776');
   }
 }
 const retail=[],retailTrim=[];
 for(const b of Site.neighbors){
   const r=b.angle*Math.PI/180,body=b.south?retail:outside,trim=b.south?retailTrim:adjDecor;
   const top=b.base+b.h;
   box(body,b.x,b.y,Math.min(b.base,0),b.w,b.d,b.h+Math.max(0,b.base),b.south?'#bbc7cb':'#e3e8e8',r);
   box(trim,b.x,b.y,top,b.w+.13,b.d+.13,.17,'#ebefed',r);
   box(trim,b.x,b.y,top+.17,b.w-.46,b.d-.46,.07,b.south?'#bbc1c1':'#d3dada',r);
   if(b.south){
     const floors=b.h>55?13:b.h>45?11:b.h>38?10:b.h>30?9:b.h>15?4:2;
     for(let f=0;f<floors;f++)box(trim,b.x,b.y,b.base+f*b.h/floors,b.w+.09,b.d+.09,.66,'#dfe6e7',r);
     for(let j=0;j<b.w-1;j+=2.7)for(const side of [-1,1])
       box(trim,b.x-b.w*.5+j+.51,b.y+side*b.d*.5,b.base,.105,.21,b.h,'#d1d9d9');
   }
 }
 const postLights=[];
 for(const [a,b] of land.walls){
   const dx=b[0]-a[0],dy=b[1]-a[1],r=Math.atan2(dy,dx),l=Math.hypot(dx,dy);
   const fence=(list,s,z,w,depth,h,colour,side=0)=>
     box(list,a[0]+(dx*s-dy*side)/l,a[1]+(dy*s+dx*side)/l,z,w,depth,h,colour,r);
   const count=Math.max(1,Math.round(l/5.15)),interval=l/count;
   fence(decor,l/2,0,l,.33,.34,'#726f67');
   fence(decor,l/2,.34,l,.364,.085,'#ada99d');
   fence(decor,l/2,.49,l,.077,.074,'#444340');
   fence(decor,l/2,1.57,l,.077,.081,'#4c453a');
   fence(decor,l/2,1.70,l,.105,.063,'#ad9776');
   for(let k=0;k<count;k++){
     const offset=k*interval,bars=Math.max(2,Math.round((interval-.44)/.177));
     for(let j=0;j<bars;j++){
       const t=offset+.22+(j+.5)*(interval-.44)/bars;
       fence(decor,t,.419,.034,.047,1.296,j%7===3?'#8d795a':'#3f4140');
     }
     fence(decor,offset,0,.51,.54,.45,'#605c53');
     fence(decor,offset,.45,.447,.449,1.472,k%3===0?'#625d53':'#b1aea5');
     fence(decor,offset,1.89,.472,.477,.054,'#ad936c');
     fence(decor,offset,1.946,.517,.52,.065,'#46433e');
     if(k%3===0){
       for(const side of [-1,1]){
         fence(decor,offset,.747,.171,.078,.924,'#373733',side*.245);
         fence(postLights,offset,.831,.102,.025,.756,'#ffe1a3',side*.29);
       }
     }
   }
 }

 for(const [x,y,r] of land.cars){
   const color=['#f9fafb','#8495a4','#b6bbb7','#ebece6','#82919e'][Math.floor(rand()*5)];
   box(decor,x,y,0,4.26,1.84,.85,color,r);
   box(decor,x,y,.85,2.67,1.7,.49,'#84919b',r);
   box(decor,x,y,1.34,2.1,1.62,.14,color,r);
 }

 const amenityMesh=mesh(blocks,boxGeom,mainM,true,true);
 const landDetails=mesh(decor,boxGeom,mainM,false,true);
 if(postLights.length)landDetails.add(mesh(postLights,boxGeom,new T.MeshBasicMaterial({color:0xffe7c8}),false,false));

 // Build one indexed surface per building, sharing the ray test's ENU vertices.
 let activeQ=-1;
 function rebuildCaps(q){
   if(q===activeQ)return;
   activeQ=q;
   for(const house of houses){
     if(house.cap){scene.remove(house.cap);house.cap.geometry.dispose();house.cap=null}
     if(!q||house.b.under)continue;
     const pos=[],colors=[],indices=[];
     for(const cap of Site.eaves.sets[q]){
       if(cap.owner!==house.b.uid)continue;
       for(const section of cap.children)for(const [a,b,d,e,col] of section.faces){
         const k=pos.length/3;
         c.set(({'#d4c6ae':'#c9cbd2','#c3b395':'#a5aab3','#ece5d6':'#ebedf1'})[col]||col);
         for(const p of [a,b,d,e]){
           pos.push(p[0],p[2],-p[1]);colors.push(c.r,c.g,c.b);
         }
         indices.push(k,k+1,k+2,k,k+2,k+3);
       }
     }
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     g.setIndex(indices);g.computeVertexNormals();
     house.cap=new T.Mesh(g,capM);
     house.cap.castShadow=true;house.cap.receiveShadow=true;scene.add(house.cap);
   }
 }
 const backdrop=document.createElement('canvas');backdrop.width=4;backdrop.height=512;
 const bg=backdrop.getContext('2d'),wash=bg.createLinearGradient(0,0,0,512);
 wash.addColorStop(0,'#b7cfe3');wash.addColorStop(.63,'#e6edf0');wash.addColorStop(1,'#e8e5df');
 bg.fillStyle=wash;bg.fillRect(0,0,4,512);
 const paper=new T.CanvasTexture(backdrop);paper.colorSpace=T.SRGBColorSpace;
 const normalBG=scene.background;
 const ng=mesh(outside,boxGeom,mainM,true,true),ng2=mesh(adjDecor,boxGeom,mainM,false,true);
 const sg=mesh(retail,boxGeom,mainM,true,true),sg2=mesh(retailTrim,boxGeom,mainM,false,true);
 const garden=makeYunjingGarden(T,scene,land,renderer,plane,infPlane);
 const planting=makePlantingV9(T,scene,land,map,plane,null);
 const weather=makeEnvironmentV9(T,scene,plane,null,mainM,capM);
 const firstPerson=new T.PerspectiveCamera(61,1,.065,1500);
 let shadowKeyV9='';
 const high=new T.Group();scene.add(high);
 function hi(col,opacity,depth=true){
   const o=new T.Mesh(boxGeom,new T.MeshBasicMaterial({color:col,transparent:true,opacity,depthWrite:false,depthTest:depth}));
   high.add(o);o.renderOrder=4;return o;
 }
 const tint=hi('#ff9314',.19),band=hi('#ff7f00',.99),roofHi=hi('#ffa227',.55);
 const outline=new T.LineSegments(new T.EdgesGeometry(boxGeom),new T.LineBasicMaterial({color:0xf78111,transparent:true,opacity:.98}));
 outline.renderOrder=5;high.add(outline);
 let lastW,lastH;
 let soloId=null;
 const ray=new T.Raycaster(), vector=new T.Vector3();
 function project(x,y,z=0){
   vector.set(x,z,-y).project(camera);
   return [(vector.x+1)*lastW/2,(1-vector.y)*lastH/2];
 }
 function pick(x,y){
   if(soloId)return null;
   ray.setFromCamera({x:2*x/lastW-1,y:1-2*y/lastH},camera);
   return ray.intersectObjects(picks,false)[0]?.object.userData.b.id||null;
 }
 function draw({w,h,scale,cx,cy,az,el,sun,context,south,green,selected,floor,unit,plan,lit,solo,cz=0,eye,season,sample}){
   if(lastW!==w||lastH!==h){renderer.setSize(w,h,false);lastW=w;lastH=h;}
   const x=w/scale/2,y=h/scale/2;

   if(eye){
     camera=firstPerson; configureEyeV9(camera,eye,w,h,document.getElementById('player').offsetHeight);
   }else {
   camera=solo?portrait:survey;
   let orbit=800;
   if(solo){
     orbit=Math.max(14,h/(scale*(scale>18?.52:.31)));
     camera.aspect=w/h;camera.fov=360/Math.PI*Math.atan(y/orbit);
     const small=w<610,top=small?102:129,bottom=document.getElementById('player').offsetHeight+(small?71:88);
     camera.setViewOffset(w,h,0,(bottom-top)/2,w,h);
   }else Object.assign(camera,{left:-x,right:x,top:y,bottom:-y});
   camera.updateProjectionMatrix();
   camera.position.set(cx+orbit*Math.cos(el)*Math.sin(az),cz+orbit*Math.sin(el),-cy+orbit*Math.cos(el)*Math.cos(az));
   camera.lookAt(cx,cz,-cy);camera.updateMatrixWorld();
   }
   const daylight=Math.max(0,Math.min(1,sun.z*12));
   const glow=Math.max(0,Math.min(1,sun.z*2));
   if(sun.z>0)dir.position.set(430*sun.x,430*sun.z,-430*sun.y);
   else dir.position.set(0,380,250);
   dir.intensity=(3.43-1.52*sun.z)*daylight;
   dir.color.set('#ffe2bf').lerp(c.set('#fff6e5'),glow);
   sky.intensity=1.25+.68*daylight-.26*Math.max(0,(sun.z-.47)/.53);
   sky.color.set('#afc7e0').lerp(c.set('#f0f5ff'),daylight);
   fillLight.intensity=.25+.16*daylight;
   const shade=Math.max(0,(sun.z-.42)/.58);
   plane.material.color.setScalar(1-.17*shade);infPlane.material.color.copy(plane.material.color);

   const b=Site.get(selected);

   soloId=solo?b.id:null;
   reflection.value=daylight*(solo?1:eye?.61:0);
   if((solo||eye)&&lastReflection!==selected+context+south+(eye?eye.stop:"")){
     lastReflection=selected+context+south+(eye?eye.stop:"");
     const dist=o=>(o.x-(eye?eye.x:b.x))**2+(o.y-(eye?eye.y:b.y))**2;
     const near=Site.sections.concat(Site.surroundings(context,south)).filter(o=>o!==b).sort((a,c)=>dist(a)-dist(c));
     for(let i=0;i<nearWalls.length;i++){
       const a=near[i];nearWalls[i].set(a.x,-a.y,a.w/2,a.d/2);wallInfo[i].set(a.top??(a.h+(a.base||0)),a.pitch||3);
     }
   }
   rebuildCaps(Site.eaves.depth);
   for(const home of houses){
     const show=!solo||home.b.parent===b.parent;
     home.body.material=show?mainM:shadowOnly;
     home.trim.visible=true;home.trim.material=show?bronzeM:shadowOnly;home.windows.visible=home.finish.visible=show;
     home.fine.visible=show&&(solo||(eye?Math.hypot(home.b.x-eye.x,home.b.y-eye.y)<80:scale>4.7));
     if(home.cap)home.cap.material=show?capM:shadowOnly;
   }
   high.visible=!solo&&!eye;
   plane.visible=infPlane.visible=landDetails.visible=!solo;
   scene.background=solo?paper:normalBG;
   amenityMesh.material=solo?shadowOnly:mainM;
   ng.visible=context;ng.material=solo?shadowOnly:mainM;ng2.visible=context&&!solo;
   sg.visible=context&&south;sg.material=solo?shadowOnly:mainM;sg2.visible=context&&south&&!solo;
   const env={visible:!solo,season,green,daylight,camera,near:!!eye||scale>4.7,eye,solo,sun};
   weather(env);
   planting.update(env);
   garden.update(env);
   // A tighter shadow frustum resolves thin returns without losing off-camera casters.
   const radius=eye?(eye.kind==="window"?145:87):solo?Math.max(14,Math.hypot(w,h)/scale*.57):186;
   const focus=eye?new T.Vector3(Math.round(eye.x/20)*20,15,-Math.round(eye.y/20)*20):solo?new T.Vector3(cx,cz,-cy):new T.Vector3(0,21,0);
   dir.target.position.copy(focus);dir.position.add(focus);
   const sh=dir.shadow;
   sh.normalBias=solo?.016:eye?.029:.068;sh.bias=solo?-.000006:eye?-.000012:-.000036;
   const keyV9=[sun.x,sun.y,sun.z,context,south,green,season,!!eye,solo,solo?selected:'',radius,focus.x,focus.y,focus.z,Site.eaves.depth,env.near].join('/');
   renderer.shadowMap.autoUpdate=false;
   renderer.shadowMap.needsUpdate=keyV9!==shadowKeyV9;shadowKeyV9=keyV9;
   Object.assign(sh.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:12,far:930});
   sh.camera.updateProjectionMatrix();
   const upper=Site.sectionAt(b,b.n);
    tint.scale.set(b.w+.68,b.homeH+.25,b.d+.94);tint.position.set(b.x,b.base+b.homeH/2,-b.y+.3);
   roofHi.scale.set(b.w+.85,.29,upper.main+1.8);roofHi.position.set(b.x,b.top+.31,-upper.front-upper.main/2+.33);
   const p=v9Point(b,floor,unit,sample);
   band.material.color.set(lit?'#ff8700':'#465e7b');band.position.set(p.x,p.z,-p.y+.87);band.scale.set(sample<0?b.spans[unit].width-.22:Math.max(.32,v9Bays(b,unit)[sample].width-.77),Site.sectionAt(b,floor).pitch-.13,.25);
   outline.position.copy(tint.position);outline.scale.copy(tint.scale);
   renderer.render(scene,camera);
 }
 return {draw,pick,project,surface:(x,y)=>v9WalkSurface(garden,land,x,y)};
}
