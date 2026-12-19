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

 const [stone,bronze,ink,edge,pale]=PROJECT.paint;
 const facadePaint={
   '#b28264':bronze, '#775441':'#4a4b4f', '#ab7350':edge,
   '#cabfb0':'#979996', '#e0dcd2':stone, '#435462':'#304251'
 };
 const picks=[], pickMat=new T.MeshBasicMaterial(), houses=[];
 const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});
 const bronzeM=new T.MeshPhongMaterial({color:0xffffff,specular:0x4c4438,shininess:43});
 const nearWalls=Array.from({length:12},()=>new T.Vector4());
 const wallInfo=Array.from({length:12},()=>new T.Vector2());
 const reflection={value:0};
 let lastReflection='';
 const guardM=new T.MeshPhongMaterial({color:0xffffff,shininess:72,transparent:true,opacity:.31,depthWrite:false});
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
    if(drapeStyle.x<.68){
      float widthL=.065+.32*drapeStyle.y;
      float widthR=.05+.29*drapeStyle.z;
      if(drapeStyle.x<.13)widthR+=.55;
      float panels=1.-smoothstep(widthL-pixel,widthL+pixel,xGlass)
        *smoothstep(widthR-pixel,widthR+pixel,1.-xGlass);
      float pleats=sin(edgeX*135.+drapeStyle.z*5.)*(1.-smoothstep(.008,.043,pixel));
      float shade=clamp(.20+pleats*.047+.05*level-.13*reveal,.04,.3);
      vec3 cloth=mix(vec3(.85,.91,.96),vec3(1.,.87,.72),drapeStyle.y)*shade;
      outgoingLight=mix(outgoingLight,cloth,panels*(.41+.25*band)*(.49+.51*border));
    }
    outgoingLight*=.90+.10*border;
    outgoingLight+=vec3(.029,.042,.056)*smoothstep(.18,.85,level);
    if(reflStrength>0.001){
      // Approximate first reflection in neighbouring rectangular envelopes.
      vec3 V=normalize(worldPane-cameraPosition);
      vec3 R=reflect(V,inverseTransformDirection(normal,viewMatrix));
      vec2 inv=1./(sign(R.xz+vec2(1.e-6))*max(abs(R.xz),vec2(.0001)));
      float nearestHit=280.;
      vec3 reflected=mix(vec3(.40,.53,.62),vec3(.085,.24,.46),smoothstep(.02,.68,R.y));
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
      outgoingLight=mix(outgoingLight,reflected,reflStrength*(.255+.48*grazing));
    }
    #include <opaque_fragment>`);
 };
 const capM=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:34,specular:0x39322d});
 const paneColors=['#3c576a','#455c72','#273b4d','#3e5267','#314458','#537082','#455766'];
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
 for(const b of Site.renders){
   const {x,front:y,n,w,d,homeH:h,pitch,rear,main:rd}=b;
   const ah=b.level(n),back=y+b.shoulder,wing=b.cores.length;
   const shell=[],guards=[],metal=[],panes=[],detail=[],masonry=[],condensers=[];
   for(const a of b.pieces){
     box(shell,a.x,a.y,a.base,a.w,a.d,a.h,stone);
     const obj=new T.Mesh(boxGeom,pickMat);
     const [ax,ay]=Site.xy(b,a.x,a.y);obj.position.set(ax,a.base+a.h/2,-ay);obj.rotation.y=b.r;obj.scale.set(a.w,a.h,a.d);
     obj.updateMatrixWorld();obj.userData.b=b;picks.push(obj);
   }
   for(const a of b.trim)box(metal,a.x,a.y,a.base-b.base,a.w,a.d,a.h,facadePaint[a.color]||a.color);
   for(const {tx,dd,ww,main} of b.fins){
     const face=y-dd;
     for(const sign of [-1,1]){
       box(detail,tx+sign*(ww*.5-.036),face-.019,.05,.052,.06,ah-.05,main?edge:'#cac7bf');
     }
     if(main)box(detail,tx,face-.015,0,.18,.048,ah,'#656460');
     // Separate cover plates keep the horizontal fold legible across a fin.
     for(let f=1;f<n;f++)box(detail,tx,face-.057,b.level(f)-.083,ww+.008,.036,.399,'#c9c2b4');
   }
   // Curved metal reveals meet the horizontal bands at alternating levels.
   for(const {tx,dd,main} of b.fins){
     if(!main)continue;
     const ledge=b.isTop?[0]:[n-Math.min(n,2),n];
     for(const level of ledge){
       if(level<=0)continue;
       const z=b.level(level)-.19;
       for(const side of [-1,1]){
         for(let j=0;j<11;j++){
           const t=(j+.5)*Math.PI/22,r=.78;
           box(detail,tx+side*(.196+r*(1-Math.cos(t))),y-dd-.064,z-r+r*Math.sin(t),.102+.115*Math.sin(t),.089,.105+.11*Math.cos(t),edge);
         }
         box(metal,tx+side*1.285,y-dd-.037,z-.09,2.22,.131,.155,'#cfc4b4');
       }
     }
   }
   for(const bay of b.bays){
     const {px,width:sw,depth,j,dir:sign,end}=bay;
     const face=y-depth,lip=face-(j===0?.32:j===1?.20:.24);
     const casing=Math.min(.83,sw*(j===1?.16:.13));
     const gw=sw-casing-.19, gx=px+(end?-sign*(casing+.07)/2:0);
     // Paired champagne cladding panels between the projecting and recessed glass.
     if(end){
       box(masonry,px+sign*(sw-casing)/2,face-.06,0,casing,.132,ah,pale);
     }else for(const side of [-1,1]){
       box(masonry,px+side*(sw*.5-casing*.25),face-.043,0,casing*.5-.016,.108,ah,pale);
     }
     for(let f=0;f<n;f++){
       const z=b.level(f),pitch=f?b.pitch:b.first,gh=pitch-.56;
       box(panes,gx,face-.009,z+.39,gw,.025,gh,glass());
       for(const side of [-1,1]){
         box(detail,gx+gw*.49*side,face-.035,z+.35,.053,.072,gh+.09,ink);
       }
       const hinge=gx+sign*gw*.283;
       box(metal,hinge,face-.048,z+.36,.047,.079,gh+.07,ink);
       if(gw>3.5)box(detail,gx-sign*gw*.29,face-.048,z+.36,.047,.079,gh+.07,ink);
       // Fine opening-stile seals, slim handle, and the shadow under the sill.
       if(gw>2.25){
         box(detail,hinge+sign*.039,face-.075,z+.40,.015,.045,gh-.035,'#42494a');
         box(detail,hinge+sign*.034,face-.119,z+1.25,.018,.054,.152,'#827e74');
       }
       box(detail,gx,face-.045,z+pitch-.235,gw,.11,.084,'#282d32');
       box(detail,gx,face-.05,z+.365,gw,.128,.068,'#383c3e');
       box(detail,gx+sign*gw*.391,face-.045,z+1.02,gw*.21,.066,.049,'#41464a');
       // A folded metal drip, shadow joint and warm bevel follow each depth change.
       box(metal,px,lip+.025,z+.31,sw,.124,.058,edge);
       if(f){
         box(detail,px,lip+.08,z-.129,sw,.226,.034,'#424749');
         box(detail,px,lip+.134,z-.157,sw,.102,.026,'#a5a5a2');
       }
       if(f){
         box(detail,px,lip+.034,z-.074,sw,.105,.048,'#313537');
         box(detail,px,lip+.018,z-.018,sw,.094,.036,'#ddd6c8');
       }
       if(f===n-1&&!b.crown)box(metal,px,face-.045,ah-.22,sw,.15,.21,bronze);
       if(sw>2.95&&f>0)box(detail,px,lip-.008,z+.034,.013,.021,.275,'#816f57');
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
     flank(metal,.17,3.08,0,.35,.42,ah,bronze);
     flank(detail,.359,3.03,0,.04,.085,ah,edge);
     const bw=Math.min(3.18,rd*.31),mid=3.46+bw/2;
     // Rear setback carries the smaller window stack and service screen.
     if(b.shoulder>rd+.5){
       const span=b.shoulder-rd,rh=rear||h;
       flank(masonry,.045,rd+span*.5,0,.096,span,rh,'#b8b9b8');
       flank(metal,.12,rd+span-.21,0,.255,.42,rh,'#948065');
       const ext=span*.62;
       for(let f=0;f<Math.floor((rh+.16)/pitch);f++){
          const z=b.level(f),py=rd+span*.43;
          flank(panes,.111,py,z+.63,.055,ext,pitch-.98,glass());
          flank(metal,.155,py+.19,z+.56,.083,.061,pitch-.89,ink);
          flank(metal,.145,rd+span/2,z,.312,span,.348,'#a18a6d');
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
     for(let l=0;l<10;l++)flank(detail,.194,air-.53+l*.118,0,.14,.037,ah,'#897861');
     for(let f=0;f<n;f++){
       const z=b.level(f);
       flank(panes,.189,1.098,z+.39,.028,3.064,pitch-.55,glass());
       flank(metal,.217,.32,z+.365,.06,.066,pitch-.51,ink);
       flank(masonry,.204,1.84,z+.35,.09,1.16,pitch-.452,'#c5c7c6');
       flank(detail,.255,1.84,z+.35,.015,.028,pitch-.452,'#938e88');
       flank(metal,.16,1.092,z-.10,.33,3.726,.13,'#999b9a');
       flank(detail,.194,1.066,z+.31,.42,3.778,.06,edge);
       flank(metal,.126,(rd+2.8)/2,z-.09,.259,rd-2.8,.445,bronze);
       flank(panes,.351,mid,z+.46,.028,bw-.24,pitch-.69,glass());
       flank(metal,.395,mid+.68,z+.4,.092,.072,pitch-.59,ink);
       flank(metal,.253,mid,z-.10,.514,bw+.12,.461,'#b3aeaa');
       flank(detail,.445,mid,z+.323,.19,bw+.15,.065,edge);
       flank(detail,.401,mid,z+.38,.138,bw-.09,.076,'#463b39');
       flank(detail,.269,(rd+2.8)/2,z+.31,.068,rd-2.8,.061,edge);
       flank(detail,.28,1.062,z-.09,.218,3.78,.051,'#614f3b');
       flank(detail,.384,1.062,z-.03,.04,3.78,.035,'#d7bd95');
       flank(metal,.157,air,z+.01,.34,1.28,.35,'#977d60');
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
         const z=b.level(f);
         box(panes,tx,back+.05,z+.65,ww*.138,.117,pitch-.99,glass());
         box(detail,tx+.29,back+.125,z+.63,.067,.07,pitch-.95,ink);
         box(metal,tx,back+.18,z+.04,ww*.21,.42,.36,'#a5a29e');
         box(panes,px+sign*.087*ww,y+d+.04,z+.65,ww*.106,.091,pitch-1.02,glass());
         box(metal,px+sign*.087*ww,y+d+.084,z+.36,ww*.132,.205,.19,'#bfa88c');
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
   // Top storey and ventilation screen. Cladding is kept inside the planning envelope.
   const topY=b.crown?ah:ah-pitch;
   const screenH=b.crown?Math.min(.87,Math.max(.22,(h-topY)*.32)):Math.min(.71,Math.max(.12,h-ah+.16)),soffit=h-.255;
   const screenD=b.crown?.296:.55;
   // Turn the louver screen and its toe rail around the end wall.
   for(const sign of [-1,1]){
     const edgeX=x+sign*w*.5;
     box(metal,edgeX+sign*.105,y+rd/2-.12,soffit-screenH,.265,rd+.29,screenH,'#423c34');
     for(let k=0;k<rd/.165;k++)box(detail,edgeX+sign*.27,y-.18+k*.165,soffit-screenH,.122,.046,screenH,'#c7ab83');
     box(metal,edgeX+sign*.164,y+rd/2-.12,soffit-screenH-.087,.357,rd+.46,.09,'#80694b');
     const vh=soffit-screenH-ah;
     if(vh>.12){
       const count=Math.ceil(rd/1.5);
       for(let k=0;k<count;k++){
         box(k<=2?panes:masonry,edgeX+sign*.042,y+(k+.5)*rd/count,ah,.105,rd/count-.036,vh,k<=2?'#526876':'#bdbfbc');
         box(detail,edgeX+sign*.107,y+k*rd/count,ah,.04,.045,vh,'#766453');
       }
       box(metal,edgeX+sign*.132,y+3.09,ah,.281,.413,vh,bronze);
     }
   }
   box(metal,x,y-screenD/2,soffit-screenH,w+.49,screenD,screenH,'#403b35');
   const bars=Math.ceil(w/.161);
   for(let j=0;j<bars;j++)
     box(detail,x-w/2+(j+.5)*w/bars,y-screenD-.047,soffit-screenH,.052,.12,screenH,'#b7b5ac');
   box(metal,x,y-screenD/2-.05,soffit-screenH-.087,w,screenD+.146,.09,'#9c9998');
   for(const sign of [-1,1]){
     box(metal,x+sign*(w*.5+.07),y-.28,soffit-screenH-.095,.31,.48,screenH+.095,'#848486');
     box(detail,x+sign*(w*.5+.14),y-.509,soffit-screenH-.095,.055,.06,screenH+.095,edge);
   }
   if(b.crown){
     const vh=h-ah-screenH-.43;
     if(vh>.08){
       box(masonry,x,y-.08,ah,w,.173,vh+.08,pale);
       const panels=Math.round(w/1.31);
       for(let i=0;i<panels;i++){
         const px=x-w/2+(i+.5)*w/panels;
         if(vh>1&&i%5<3)box(panes,px,y-.18,ah+.13,w/panels-.054,.048,vh-.14,glass());
         box(detail,px-w/(panels*2),y-.206,ah,.033,.059,vh+.08,'#65594e');
       }
     }
     for(const a of b.fins.filter(p=>p.main))box(metal,a.tx,y-.214,ah,.41,.449,h-ah,bronze);
     for(const sign of [-1,1])box(metal,x+sign*(w/2-.155),y-.14,ah,.32,.38,h-ah,'#a79780');
   }else if(!b.isTop&&!b.under){
     // Slightly extended eyebrow at the base of the upper storey.
     box(metal,x,y-.335,topY-.134,w+.48,.91,.26,'#9f9b96');
     for(const sign of [-1,1]){
       box(metal,x+sign*(w/2+.267),y+rd/2-.41,topY-.134,.653,rd+.79,.32,'#a3a4a5');
       box(metal,x+sign*(w/2+.275),y+rd/2-.41,topY+.186,.697,rd+.86,.061,edge);
     }
     box(metal,x,y-.33,topY+.126,w+1.21,1.02,.073,edge);
   }
   box(masonry,x,y+rd/2,h,w-.21,rd-.21,.038,'#a4a7a8');
   for(const sign of [-1,1]){
     box(metal,x+sign*(w*.5-.48),y+rd/2,h,.16,rd-.8,.165,'#bdbebc');
     box(metal,x,y+rd/2+sign*(rd/2-.48),h,w-.92,.16,.165,'#bdbebc');
   }
   if(!b.under){
     // Fine open screen and staggered parapet, as seen from the south.
     const sx=x+w*.285;
     for(let j=0;j<=Math.floor(w*.28/.31);j++)box(detail,sx-w*.14+j*.31,y+.49,h,.068,.11,.78,'#8e8d89');
     box(metal,sx,y+.49,h+.735,w*.28+.08,.165,.067,edge);
     box(metal,x-w*.215,y+.34,h,w*.568,.46,.52,'#646c75');
     box(metal,x-w*.215,y+.29,h+.52,w*.568+.19,.68,.13,edge);
   }
   if(!b.under)for(let j=0;j<wing;j++){
     const px=x+b.cores[j].ofs;
     box(masonry,px,y+rd*.62,h+.044,4.32,2.55,.52,'#877e73');
     box(masonry,px,y+rd*.62,h+.56,4.52,2.68,.106,'#d0cabe');
     for(let a=0;a<5;a++)box(detail,px+3.2+a*.49,y+rd*.55,h+.055,.34,1.92,.21,'#766f68');
   }
   if(rear)box(masonry,x,y+rd+(b.shoulder-rd)*.5,rear,w+.11,b.shoulder-rd+.16,.13,'#b5ab9e');
   for(const list of [metal,masonry,panes,detail,condensers,guards])for(const item of list)item[2]+=b.base;
   if(b.grade>0){
     box(shell,x,b.y,0,w,d,b.grade,'#aaa397');
     for(const core of b.cores){
        const stairCount=Math.min(8,Math.ceil(b.grade/.16));
        for(let i=0;i<=stairCount;i++)box(shell,x+core.ofs,y+d+1.1+i*.177,0,Math.min(7.5,core.width*.32),2.4+.354*i,b.grade*(stairCount+1-i)/(stairCount+1),'#a8a18e');
     }
   }
   if(b.upper){
     // Clip instanced trim before the building rotation. The shell already uses the ray boxes.
     for(const list of [metal,masonry,panes,detail,condensers,guards]){
       const old=list.splice(0);
       for(const item of old){
         const [x,y,base,w,d,h,color,rot]=item;
         for(const p of b.clip({x,base,w,h}))list.push([p.x,y,p.base,p.w,d,p.h,color,rot]);
       }
     }
     for(const side of [-1,1]){
       const cx=b.roofX+side*(b.roofWidth/2-.055);
       box(masonry,cx,b.y,b.base+b.upper.height,.11,b.main,h-b.upper.height,pale);
       box(metal,cx,b.front-.27,b.base+b.upper.height,.22,.72,h-b.upper.height,bronze);
       const len=side===-1?b.upper.left:b.upper.right;
       if(len>0)box(metal,b.x+side*(w-len)/2,b.y,b.base+b.upper.height-.09,len,d,.09,bronze);
     }
   }
   if(b.r)for(const list of [shell,metal,masonry,panes,detail,condensers,guards])for(const item of list){
      [item[0],item[1]]=Site.xy(b,item[0],item[1]);item[7]+=b.r;
   }
   const body=mesh(shell,boxGeom,mainM,true,true);
   const trim=mesh(metal,boxGeom,bronzeM,true,true);
   const finish=mesh(masonry,boxGeom,mainM,false,true);
   const windows=mesh(panes,boxGeom,paneM,false,true);
   const fine=mesh(detail,boxGeom,bronzeM,false,true);
   if(condensers.length)fine.add(mesh(condensers,condenserPlane,condenserSkin,false,true));
   if(guards.length)windows.add(mesh(guards,boxGeom,guardM,false,true));
   houses.push({b,body,trim,finish,windows,fine});
 }

 // Simplified planning envelopes for facilities and neighboring plots.
 for(const a of Site.amenities){
   const {x,y,w,d,h,base:z}=a,r=a.angle*Math.PI/180;
   if(a.id.includes('四合院')){
     // Roof ridge controls the conservative analytic envelope. The central court stays open visually.
     const wing=Math.min(5,w*.28),hall=d*.31;
     const house=(dx,dy,width,depth,height,turn)=>{
       const X=x+dx*Math.cos(r)-dy*Math.sin(r),Y=y+dx*Math.sin(r)+dy*Math.cos(r);
       const roof=Math.min(1.42,height*.28),wall=height-roof;
       box(blocks,X,Y,z,width,depth,wall,'#a39e92',r);
       box(decor,X,Y,z+.17,width+.08,depth+.08,.21,'#676b68',r);
       for(let k=0;k<12;k++){
         const span=1-k/12;
         box(decor,X,Y,z+wall+roof*k/12,(turn?width*span:width)+.22,(turn?depth:depth*span)+.22,roof/12+.008,k%3?'#494d50':'#5c6062',r)
       }
     };
     house(0,(d-hall)/2,w,hall,h,false);
     house(0,-(d-hall)/2,w,hall,Math.min(h,4.6),false);
     for(const sign of [-1,1])house(sign*(w-wing)/2,0,wing,d-2*hall,Math.min(h,4.5),true);
     continue;
   }
   box(blocks,x,y,z,w,d,h,'#aaa69c',r);
   box(decor,x,y,z+h-.16,w+.2,d+.2,.18,'#dbd4c6',r);
   if(h<1&&z>1){
     for(const sx of [-1,1])for(const sy of [-1,1]){
       const dx=sx*(w/2-.34),dy=sy*(d/2-.34);
       box(decor,x+Math.cos(r)*dx-Math.sin(r)*dy,y+Math.sin(r)*dx+Math.cos(r)*dy,0,.26,.26,z,'#63594d',r);
     }
   }
   if(h>2.5)for(let f=0;f<Math.max(1,Math.floor(h/3.6));f++){
     box(decor,x,y,z+f*3.6+.87,w+.03,d+.03,1.35,'#536775',r)
   }
 }
 for(const b of Site.neighbors){
   const r=b.angle*Math.PI/180,top=b.base+b.h;
   box(outside,b.x,b.y,b.base,b.w,b.d,b.h,'#d6dfe0',r);
   box(adjDecor,b.x,b.y,top,b.w+.12,b.d+.12,.17,'#eff2f2',r);
   box(adjDecor,b.x,b.y,top+.17,Math.max(.1,b.w-.7),Math.max(.1,b.d-.7),.13,'#c8d1d1',r);
   const tiers=Number(String(b.id).match(/(\d+)\s*(?:层|F\b)/i)?.[1])||Math.max(1,Math.round(b.h/3.15));
   for(let f=1;f<tiers;f++)box(adjDecor,b.x,b.y,b.base+f*b.h/tiers,b.w+.06,b.d+.06,.13,'#e9eeee',r)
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
         c.set(col);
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
       const a=near[i]||{x:5000,y:5000,w:1,d:1,h:1};nearWalls[i].set(a.x,-a.y,a.w/2,a.d/2);wallInfo[i].set(a.top??(a.h+(a.base||0)),a.pitch||3);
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

   const env={visible:!solo,season,green,daylight,camera,near:!!eye||scale>4.7,eye,solo,sun};
   weather(env);
   planting.update(env);

   // A tighter shadow frustum resolves thin returns without losing off-camera casters.
   const radius=eye?(eye.kind==="window"?145:87):solo?Math.max(14,Math.hypot(w,h)/scale*.57):Math.max(135,Site.extent+29);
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
    const lower=b.upper?.height??b.homeH,dx=(b.roofX??b.x)-b.x;
   tint.scale.set(b.w+.68,lower+.25,b.d+.94);tint.position.set(b.x+.3*b.s,b.base+lower/2,-b.y+.3*b.c);
   roofHi.scale.set((b.roofWidth??b.w)+.85,.29,upper.main+1.8);roofHi.position.set(b.x+dx*b.c+1.23*b.s,b.top+.31,-b.y-dx*b.s+1.23*b.c);
   for(const o of [tint,band,outline,roofHi])o.rotation.y=b.r;
   const p=v9Point(b,floor,unit,sample);
   band.material.color.set(lit?'#ff8700':'#465e7b');band.position.set(p.x+.87*b.s,p.z,-p.y+.87*b.c);band.scale.set(sample<0?b.spans[unit].width-.22:Math.max(.32,v9Bays(b,unit,floor)[sample].width-.77),Site.sectionAt(b,floor).pitch-.13,.25);
   outline.position.copy(tint.position);outline.scale.copy(tint.scale);
   renderer.render(scene,camera);
 }
 return {draw,pick,project};
}
