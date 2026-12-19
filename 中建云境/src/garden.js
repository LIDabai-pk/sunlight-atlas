// 西门水院。场景地坪取 0，图示 47.50 与 41.00 的差值用于庭院下沉。
// 梯段、岸线、景墙和三处会客廊仅用于绘制与漫游，不影响住宅窗点射线。
function makeYunjingGarden(T,scene,land,renderer,plane,infPlane){
  const root=new T.Group(),pi=Math.PI,tau=pi*2;
  root.name='云境 · 下沉水庭与林下花园';
  scene.add(root);
  const {cx:X,cy:Y,hw:W,hd:D,bottom:water,deck:low}=land.pit;
  const temp=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0);
  const block=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,36);
  const round=new T.IcosahedronGeometry(1,1),rock=new T.DodecahedronGeometry(1,0);
  const ink=0x383838,bronze=0x876a50,brass=0xbca078,pearl=0xe9dfcd,limestone=0xc5beb4;
  let seed=621;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const batches={},winter=[],green=[],fine=[],reflected=new T.Group(),colliders=[],floors=[];
  const light=new T.MeshBasicMaterial({color:0xffddad});
  const glass=new T.MeshPhongMaterial({color:0xbed8dc,transparent:true,opacity:.30,depthWrite:false,shininess:75,specular:0xa2b3be});
  const flat=new T.MeshLambertMaterial(),metal=new T.MeshPhongMaterial({shininess:63,specular:0x494842});
  const geoOf=(k,g)=>batches[k]||(batches[k]={g,items:[]});
  function emit(key,geo,tint){
    temp.updateMatrix();geoOf(key,geo).items.push([temp.matrix.clone(),tint]);
  }
  function box(x,y,z,w,d,h,c,key='frame',a=0){
    temp.position.set(x,z+h*.5,-y);temp.scale.set(w,h,d);temp.rotation.set(0,a,0);
    emit(key,block,c);
  }
  function disc(x,y,z,r,h,c,v=r,key='disc'){
    temp.position.set(x,z+h*.5,-y);temp.scale.set(r,h,v);temp.rotation.set(0,0,0);
    emit(key,cyl,c);
  }
  function ball(x,y,z,r,d,h,c,key='shrub',g=round){
    temp.position.set(x,z,-y);temp.scale.set(r,h,d);temp.rotation.set(0,rand()*tau,rand()*.19);
    emit(key,g,c);
  }
  function slope(x,y,z,l,d,h,a,c,key='frame'){
    temp.position.set(x,z,-y);temp.scale.set(d,h,l);temp.rotation.set(a,0,0);
    emit(key,block,c);
  }
  function footprint(list,x,y,w,d,a=0,z=0,r=0){
    list.push({x,y,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a),z,r});
  }
  function contains(f,x,y,pad=0){
    const u=x-f.x,v=y-f.y;
    return f.r?u*u+v*v<=(f.r+pad)**2:
      Math.abs(f.c*u+f.s*v)<=f.w+pad&&Math.abs(f.c*v-f.s*u)<=f.d+pad;
  }
  const solid=(...p)=>footprint(colliders,...p),floor=(...p)=>footprint(floors,...p);
  function height(x,y){
    let z=-Infinity;
    for(const f of floors)if(f.z>z&&contains(f,x,y))z=f.z;
    return z;
  }
  const inPit=(x,y)=>Math.abs(x-X)<W&&Math.abs(y-Y)<D;
  function level(x,y){
    const z=height(x,y);
    return z===-Infinity?0:z;
  }
  function blocked(x,y){
    if(colliders.some(b=>contains(b,x,y,.135)))return true;
    return (inPit(x,y)||land.isWater(x,y))&&height(x,y)===-Infinity;
  }
  // Cut a rectangular opening in both planes. UVs remain in world coordinates.
  function excavate(mesh){
    if(!mesh)return;
    const L=mesh.geometry.parameters.width,H=L/2;
    const p=[],uv=[],idx=[];
    const patch=(l,r,b,t)=>{
      const o=p.length/3;
      for(const [x,y] of [[l,b],[r,b],[r,t],[l,t]]){
        p.push(x,y,0);uv.push(.5+x/L,.5+y/L);
      }
      idx.push(o,o+1,o+2,o,o+2,o+3);
    };
    patch(-H,X-W,-H,H);patch(X+W,H,-H,H);patch(X-W,X+W,-H,Y-D);patch(X-W,X+W,Y+D,H);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    mesh.geometry.dispose();mesh.geometry=g;
  }
  excavate(plane);excavate(infPlane);
  // Dark curtain wall and narrow continuous bronze capping around the sunken courtyard.
  for(const a of [0,pi/2,pi,-pi/2]){
    const ew=Math.abs(Math.sin(a))>.5,l=ew?D:W,d=ew?W:D;
    const at=(u,v)=>[X+Math.cos(a)*u-Math.sin(a)*v,Y+Math.sin(a)*u+Math.cos(a)*v];
    const strip=(u,v,z,w,depth,h,c,key='court')=>box(...at(u,v),z,w,depth,h,c,key,a);
    strip(0,d+.05,water-.25,l*2+.32,.35,-water+.26,ink);
    const n=Math.round(l*2/1.8);
    for(let i=0;i<n;i++){
      const u=-l+(i+.5)*2*l/n,step=2*l/n;
      const val=rand();
      strip(u,d-.17,water,step-.03,.15,-water-.52,val<.3?0x3f515b:val<.73?0x485b63:0x384853,'cladding');
      strip(u,d-.256,water+3.55,step-.03,.039,2,val<.5?0x596d76:0x536772,'cladding');
      strip(u-step*.5,d-.27,water,.064,.075,-water-.05,bronze);
      strip(u-step*.5,d-.34,water+.5,.026,.024,-water-1.21,brass,'fine');
      if(a===-pi/2&&u>4.29&&u<8.53)continue;
      strip(u,d-.166,-.02,step-.043,.048,1.09,0xbbdde8,'glass');
      strip(u-step*.5,d-.154,0,.04,.07,1.085,ink);
    }
    strip(0,d-.189,-.44,l*2,.46,.48,ink);
    strip(0,d-.439,-.383,l*2,.033,.047,0xffdea5,'lamp');
    strip(0,d-.419,0,l*2,.19,.07,bronze);
    for(const [lo,hi] of a===-pi/2?[[-l,4.63],[8.22,l]]:[[-l,l]]){
      const middle=(lo+hi)/2,span=hi-lo;
      strip(middle,d-.174,1.04,span,.12,.068,ink);
      strip(middle,d-.174,1.11,span,.135,.019,brass);
      solid(...at(middle,d-.18),span,.18,a);
    }
  }
  // A walk from the western lobby around the north edge to the bottom landing.
  function terrace(u,v,w,d,h=low){
    box(X+u,Y+v,water-.17,w,d,h-water+.093,ink,'court');
    box(X+u,Y+v,h-.099,w+.018,d+.018,.10,0xb3a69a,'court');
    for(let i=1;i<w/.88;i++)box(X+u-w/2+i*.88,Y+v,h+.002,.009,d,.006,0x7d7368,'fine');
    for(let i=1;i<d/.67;i++)box(X+u,Y+v-d/2+i*.67,h+.003,w,.009,.006,0x7d7368,'fine');
    floor(X+u,Y+v,w+.07,d+.03,0,h);
  }
  terrace(-11.3,0,3.1,18.9);terrace(-1.45,8.32,16.6,2.1,low+.007);
  terrace(-7.55,4.68,4.85,2.5,low+.028);terrace(5.76,6.84,2.6,4.2,low+.017);
  disc(X-5.07,Y+4.6,water-.09,3.06,.229,ink,3.06,'island');
  disc(X-5.07,Y+4.6,low-.07,3.12,.083,0xb8b0a3,3.12,'island');
  floor(X-5.07,Y+4.6,0,0,0,low,3.12);
  for(const v of [3.75,5.49]){
    const x=X-5.99,y=Y+v;
    box(x,y,low+.33,.63,.72,.105,0xd5a46f,'court');
    box(x-.32,y,low+.26,.071,.69,.63,0xb18452,'court');
    for(const i of [-1,1])for(const j of [-1,1])box(x+.26*i,y+.285*j,low,.036,.036,.54,ink,'fine');
    for(const i of [-1,1])box(x,y+.285*i,low+.514,.66,.048,.036,ink,'fine');
    solid(x,y,.68,.66);
  }
  disc(X-4.63,Y+4.62,low,.06,.56,ink);disc(X-4.63,Y+4.62,low+.56,.46,.034,bronze);solid(X-4.63,Y+4.62,.8,.8);
  // Three switchback flights over the water. The walk surface follows every tread.
  const rise=-low/3,run=9.8,N=14,step=run/N,dz=rise/N;
  const xs=[5.86,8.36,10.86],width=2.32;
  for(let j=0;j<3;j++){
    const x=X+xs[j],sg=j%2?1:-1,base=low+rise*j;
    for(let i=0;i<N;i++){
      const y=Y+sg*(-run/2+(i+.5)*step),z=base+dz*(i+1);
      box(x,y,z-dz-.089,width,step+.022,dz+.07,ink,'stair');
      box(x,y,z-.05,width,step+.023,.05,0xb6a99c,'stair');
      box(x,y-sg*(step*.5-.03),z-.051,width,.031,.056,brass,'fine');
      floor(x,y,width,step+.006,0,z);
    }
    const a=sg*Math.atan2(rise,run),l=Math.hypot(rise,run);
    for(const s of [-1,1]){
      const xx=x+s*(width/2-.052);
      slope(xx,Y,base+rise*.5-.121,l+.06,.18,.32,a,0x534a46,'stair');
      slope(xx,Y,base+rise*.5+.026,l+.06,.19,.047,a,brass,'stair');
      slope(xx,Y,base+rise*.5+.537,l,.05,1.02,a,0xdeedf3,'glass');
      slope(xx,Y,base+rise*.5+1.062,l,.083,.075,a,ink,'stair');
      for(let i=0;i<=6;i++)box(xx,Y+sg*(i/6-.5)*run,base+rise*i/6,.035,.037,1.074,brass,'fine');
      solid(xx,Y,.11,run);
    }
    const xx=x+(j===2?1.012:1.25),yy=Y+sg*6.331,top=base+rise;
    const w=j===2?4.93:4.82,d=2.89;
    box(xx,yy,top-.31,w,d,.26,ink,'stair');box(xx,yy,top-.05,w,d,.05,limestone,'stair');
    floor(xx,yy,w,d+.04,0,top);
    for(const s of [-1,1]){
      const edge=xx+s*w*.5;
      if(!(j===2&&s===1)){
        box(edge,yy,top,.038,d,1.07,0xd3e2e6,'glass');box(edge,yy,top+1.04,.093,d,.064,ink,'stair');
        solid(edge,yy,.07,d);
      }
    }
    const end=yy+sg*(d/2-.04);
    box(xx,end,top,w,.04,1.07,0xcce6e7,'glass');box(xx,end,top+1.04,w,.077,.064,ink,'stair');
    solid(xx,end,w,.08);
    const column=X+xs[j]+.394;
    disc(column,yy,water,.31,top-water-.18,0x626564,.31,'support');
    for(let i=0;i<13;i++)disc(column,yy,top-1.55+i*.10,.31+.81*(i/12)**3,.105,0x777872,.31+.81*(i/12)**3,'support');
  }
  // Planting islands in the shallow pool. Site trees refer to these levels.
  for(const t of land.trees.filter(t=>t.z<0)){
    const r=t.species==='pine'?1.26:1.38;
    disc(t.x,t.y,water-.05,r,.39,ink,r,'island');
    disc(t.x,t.y,water+.335,r*.995,.048,bronze,r*.995,'island');
    disc(t.x,t.y,water+.38,r*.957,.081,0x575849,r*.957,'island');
    solid(t.x,t.y,0,0,0,0,r*.953);
    for(let i=0;i<29;i++){
      const a=tau*rand(),rho=r*Math.sqrt(rand())*.80;
      const u=t.x+Math.cos(a)*rho,v=t.y+Math.sin(a)*rho,h=.22+rand()*.34;
      ball(u,v,water+.57,.44,.42,h,[0x5b853f,0x557640,0x658a3f,0x476937][i%4]);
      for(let j=0;j<9;j++){
        const theta=j*2.4,rho=.14+rand()*.24;
        ball(u+rho*Math.cos(theta),v+rho*Math.sin(theta),water+.57+h*(.45+rand()*.5),.114,.094,.113,[0x95ac58,0x80a04a,0x678839,0x7ea553][j%4],'buds',rock);
      }
    }
  }
  for(let i=0;i<152;i++){
    const x=X-9+rand()*19,y=Y-8+rand()*14.7;
    if(height(x,y)>water)continue;
    box(x,y,water+.013,.013+rand()*.038,rand()*.37+.12,.009,0x74989c,'ripple',rand()*.4-.2);
  }
  // Flowing dark water with fine surface interference and a mirrored copy of
  // the real courtyard geometry. No second scene render or network texture.
  const surface=new T.Mesh(new T.PlaneGeometry(W*2,D*2),new T.MeshPhongMaterial({
    color:0x355863,shininess:96,specular:0x76939a,transparent:true,opacity:.61,depthWrite:false
  }));
  surface.rotation.x=-pi/2;surface.position.set(X,water,-Y);surface.receiveShadow=true;
  surface.name='云境 · 水镜';root.add(surface);
  surface.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 basinUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n basinUV=position.xy;');
    shader.fragmentShader='varying vec2 basinUV;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 p=basinUV;
        float a=sin(p.x*23.0+2.5*sin(p.y*5.33)+sin(p.y*17.6+p.x*1.5));
        float b=sin(p.y*11.1+p.x*13.2+2.6*sin(p.y*3.2+p.x*2.2));
        normal=normalize(normal+vec3(a*.052,b*.025,0.));
        diffuseColor.rgb*=.99+.095*a+.043*b;
        diffuseColor.a=.66+.077*a+.044*b;`);
  };
  const deep=new T.Mesh(new T.BoxGeometry(W*2+.1,13,D*2+.1),new T.MeshBasicMaterial({color:0x586f83,side:T.BackSide}));
  deep.position.set(X,water-6.52,-Y);root.add(deep);
  reflected.position.y=2*water;reflected.scale.y=-1;
  root.add(reflected);

  // Rounded champagne-bronze canopies, radiating soffit ribs and a low conversation ring.
  function lounge(x,y,i){
    const z=.172,h=i===0?4.1:3.69,R=i===0?5.15:4.52;
    disc(x,y,-.05,R,.21,0x62554a);disc(x,y,.16,R,.014,0xb79570);
    floor(x,y,0,0,0,z,R+.04);
    for(let n=-14;n<=14;n++){
      const shift=n*.301;
      box(x+shift,y,z+.003,.016,2*Math.sqrt(R**2-shift**2),.007,0x7a604d,'fine');
    }
    for(const a of [.16,1.73,3.30,4.87]){
      const u=x+Math.cos(a)*R*.72,v=y+Math.sin(a)*R*.72;
      disc(u,v,z,.157,h-z,ink);solid(u,v,.31,.31);
      disc(u,v,z,.192,.12,brass);
      for(let j=0;j<8;j++)disc(u,v,h-.59+j*.069,.157+.41*(j/7)**3,.075,bronze);
    }
    disc(x,y,h-.16,R*.98,.08,bronze);disc(x,y,h-.08,R*1.09,.15,ink);
    disc(x,y,h+.07,R*1.095,.049,brass);disc(x,y,h+.115,R*1.061,.09,0x5d5956);
    disc(x,y,h+.21,R*1.065,.049,0xefefeb,R*1.065,'snowDisc');
    for(let n=0;n<68;n++){
      const a=n*tau/68;
      box(x+Math.cos(a)*R*.56,y+Math.sin(a)*R*.56,h-.219,R*.84,.063,.057,n%3?0xb58d63:0x806149,'fine',a);
    }
    disc(x,y,h-.24,.79,.071,0xfbe6b4,.79,'ceiling');
    for(let j=0;j<9;j++){
      const a=.29+j*.143,u=x+Math.cos(a)*2.78,v=y+Math.sin(a)*2.78;
      box(u,v,z,.62,.43,.37,ink,'frame',a);box(u,v,z+.37,.74,.43,.095,0xb58a61,'frame',a);
      box(u,v,z+.465,.715,.43,.095,pearl,'frame',a);
      solid(u,v,.68,.43,a);
    }
    const tx=x+1.61,ty=y+1.52;
    disc(tx,ty,z,.114,.64,ink);disc(tx,ty,z+.61,.62,.06,limestone);solid(tx,ty,1,1);
    for(const s of [-1,1]){
      disc(tx+.32*s,ty,z+.68,.072,.087,pearl);
      disc(tx+.32*s,ty,z+.767,.057,.003,0x916436);
    }
  }
  land.pavilions.forEach(([x,y],i)=>lounge(x,y,i));
  function pathDeck(path,width){
    for(let i=1;i<path.length;i++){
      const [u,v]=path[i-1],[s,t]=path[i],x=(u+s)/2,y=(v+t)/2;
      const a=Math.atan2(t-v,s-u),l=Math.hypot(s-u,t-v)+.63;
      box(x,y,.008,l,width,.127,0x594636,'frame',a);floor(x,y,l,width,a,.16);
      const n=Math.ceil(l/.33);
      for(let j=0;j<n;j++){
        const offset=l*((j+.5)/n-.5);
        box(x+Math.cos(a)*offset,y+Math.sin(a)*offset,.135,l/n-.017,width-.058,.024,j%2?0xb09072:0xba956c,'frame',a);
      }
    }
  }
  pathDeck([[-10.75,-17.9],[0,-13.1],[4.4,-8.2],[7,-4]],2.91);
  for(const [x,y] of land.rocks){
    for(let j=0;j<7;j++){
      const a=j*2.4,d=j?.54*Math.sqrt(j):0,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
      if(height(u,v)>0)continue;
      const r=j?.26+rand()*.39:.73,h=r*(j?.44+rand()*.4:1.3);
      ball(u,v,h*.32,r,r*.68,h,[0x777874,0x90938b,0x747978][j%3],'rocks',rock);
      ball(u,v,h*1.01,r*.73,r*.55,h*.33,0xf0f4f5,'snowBoulder',rock);
      if(h>.35)solid(u,v,r*1.4,r*1.25);
    }
  }
  for(const [x,y] of land.lamps){
    if(height(x,y)>0)continue;
    box(x,y,0,.25,.25,.48,ink);box(x,y,.48,.23,.23,.26,0xffe1b3,'lamp');
    box(x,y,.74,.33,.33,.072,bronze);box(x,y,.812,.296,.296,.028,brass);
    for(const d of [-1,1])for(const s of [-1,1])box(x+.115*d,y+.115*s,.48,.018,.018,.26,ink,'fine');
    solid(x,y,.3,.3);
  }
  // Three low climbing arches on the eastern rubber-surfaced play court.
  for(let i=0;i<3;i++){
    const x=48.8+i*2.64,y=29,h=2.24+i*.29;
    for(const s of [-1,1]){
      disc(x,y+s*1.54,0,.115,h,i===1?0xbc8953:0x678d91);
      solid(x,y+s*1.54,.19,.19);
    }
    box(x,y,h, .15,3.28,.16,i===1?0xbc8953:0x678d91);
    for(let j=1;j<6;j++)box(x,y+1.54,j*.29,2.62,.128,.1,0xbc9855);
  }
  for(const [key,batch] of Object.entries(batches)){
    const mat=key==='lamp'||key==='ceiling'?light:key==='glass'?glass:
       /stair|support|cladding/.test(key)?metal:flat;
    const mesh=new T.InstancedMesh(batch.g,mat,batch.items.length);
    batch.items.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
    });
    mesh.computeBoundingSphere();mesh.name='云境 · '+key;
    mesh.castShadow=!/lamp|glass|ceiling|fine|snow|ripple/i.test(key);
    mesh.receiveShadow=mat!==light;
    if(key.startsWith('snow'))winter.push(mesh);
    if(key==='shrub'||key==='buds')green.push(mesh);
    if(/fine|ripple|buds/.test(key))fine.push(mesh);
    root.add(mesh);
    if(/^(court|cladding|stair|island|support|shrub)$/.test(key)){
      const copy=mesh.clone();copy.castShadow=copy.receiveShadow=false;
      if(key==='shrub')green.push(copy);
      reflected.add(copy);
    }
  }
  function update({visible=true,season='summer',green:showGreen=true,daylight=1,near=true,eye}={}){
    root.visible=visible;
    if(!visible)return;
    light.color.setHex(0xffe5bb).multiplyScalar(2.1-1.13*daylight);
    for(const mesh of winter)mesh.visible=season==='winter';
    for(const mesh of green)mesh.visible=showGreen;
    for(const mesh of fine)mesh.visible=near;
    reflected.visible=Boolean(eye&&Math.abs(eye.x-X)<29&&Math.abs(eye.y-Y)<28);
  }
  update();
  return {level,blocked,update};
}
