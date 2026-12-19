// Landscape instances use the original site coordinates. The canopy, branch
// structure and species are illustrative and stay outside the sun-ray solver.
function makePlantingV9(T,scene,land,map,plane,podiumMat){
  const grove=new T.Group();
  grove.name='四季乔灌木（景观示意）';
  scene.add(grove);
  const TAU=Math.PI*2,up=new T.Vector3(0,1,0),axis=new T.Vector3();
  const obj=new T.Object3D(),color=new T.Color(),V=(x,z,y)=>new T.Vector3(x,z,y);
  let seed=346341;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const between=(a,b)=>a+random()*(b-a);
  const palettes={
    spring:[0x92b95c,0x84a45c,0x709259,0xb7c66d,0x95ad66,0xb0c573,0xf8c1c0,0xf9e9e1,0xa7bd7c,0x84a462],
    summer:[0x65914e,0x496f45,0x729c58,0x8fa952,0x638854,0x659553,0x557947,0x769856,0x748c4b,0x88a966],
    autumn:[0xd89534,0xb46e35,0x9a9b45,0xf3bd45,0xb45c28,0xe4a432,0xb53d28,0xd56b34,0xe4a43e,0x9a7e3e]
  };
  const allSeason=[0x3a634a,0x446947,0x476c55,0x668247,0x627540,0x80984a,0x739051,0x517344];
  const batches={wood:[],green:[],canopy:[],snow:[]},spurs=[],tips=[],records=[];
  const ground=land.canvas?.getContext('2d');
  function onGrass(x,y){
    if(!ground)return true;
    const px=Math.floor((.5+x/land.L)*land.canvas.width),py=Math.floor((.5-y/land.L)*land.canvas.height);
    const [red,g,b]=ground.getImageData(px,py,1,1).data;
    return g>red+4 && g>b+13;
  }
  function place(list,tint,value=1){
    obj.updateMatrix();
    list.push({matrix:obj.matrix.clone(),tint,value});
  }
  function limb(a,b,r,shade){
    axis.subVectors(b,a);
    obj.position.addVectors(a,b).multiplyScalar(.5);
    obj.scale.set(r,axis.length()+.024,r);
    obj.quaternion.setFromUnitVectors(up,axis.normalize());
    place(batches.wood,shade);
  }
  function step(p,a,reach,height){
    return V(p.x+Math.cos(a)*reach,p.y+height,p.z+Math.sin(a)*reach);
  }
  // A few broad, flattened pads form the pines. Smaller offsets and overlapping
  // ellipsoids form deciduous crowns. A single set of matrices is used year-round.
  function cluster(parts,p,w,h,d,az,tint,ever,light){
    obj.position.copy(p);
    obj.rotation.set(between(-.14,.14),az,between(-.14,.14),'YXZ');
    obj.scale.set(w,h,d);
    place(ever?batches.green:batches.canopy,tint,light);
    parts.push({p,w,h,d,az,tint,ever,light,key:random()});
    if(ever){
      obj.position.y+=h*.43;
      obj.scale.set(w*.97,h*.70+.033,d*.99);
      place(batches.snow,0xe6eef3,between(.9,1.08));
    }
  }
  for(const t of land.trees){
    const {x,y,r,z=0,ext}=t;
    seed=(Math.floor((t.seed||.01)*4294967295)^17800677)>>>0;
    const foot=V(x,z-.05,-y),a0=random()*TAU;
    const redwood=t.species==='redwood',pine=t.species==='pine'||(!t.species&&!ext&&random()<.232);
    const sp=pine?Math.floor(random()*3):t.species==='cherry'?6+(random()>.56?1:0):t.species==='maple'?6:redwood?4:Math.floor(random()*10);
    const tint=pine?allSeason[sp]:sp,bark=pine?0x57463a:random()<.4?0x70594a:0x5b4d43;
    const spread=r*(redwood?.76:ext?.92:between(.88,1.10));
    const h=r*(redwood?4.05:ext?2.60:pine?between(1.75,2.35):between(2.1,2.7))+.65;
    const base=step(foot,a0,r*(pine?.16:.066),h*(pine?.28:.36));
    const fork=step(base,a0+1.65,r*(pine?.16:.098),h*.235);
    const top=step(fork,a0+3.45,r*.17,h*.235);
    const parts=[];
    const wr=Math.max(.064,r*(pine?.068:.052));
    limb(foot,base,wr*1.22,bark);
    limb(base,fork,wr*.90,bark);
    limb(fork,top,wr*.57,bark);
    const n=pine?6:ext?4:5;
    const dark=ext?.88:1;
    for(let j=0;j<n;j++){
      const az=a0+j*2.39996+between(-.24,.24),f=j/n;
      const at=(f<.5?base.clone().lerp(fork,f*2):fork.clone().lerp(top,(f-.5)*1.88));
      const reach=spread*(pine?.80-.42*f:.67-.20*f)*between(.83,1.18);
      const mid=step(at,az+.28,reach*.59,h*(pine?.019:.086));
      const end=step(mid,az-.18,reach*.45,h*(pine?.057:.08));
      limb(at,mid,wr*(.55-.21*f),bark);
      limb(mid,end,wr*(.36-.125*f),bark);
      if(pine || Math.abs(mid.y-at.y)<reach*.44){
        const lift=wr*.37;
        tips.push(at.x,at.y+lift,at.z,mid.x,mid.y+lift,mid.z);
      }
      const size=spread*(pine?.48-.18*f:between(.46,.61));
      const foliage=step(end,az,.005,size*(pine?.10:.15));
      cluster(parts,foliage,size*1.2,size*(pine?.49:1.01),size*.98,-az,tint,pine,
        dark*(.72+.35*f)*between(.85,1.12));
      if(pine)continue;
      // Fine branches are inexpensive line segments, exposed in winter.
      for(const dir of [-1,1]){
        const angle=az+dir*between(.42,1.25);
        const twig=step(end,angle,size*between(.38,.78),size*between(.28,.76));
        const side=step(mid,angle+.45,size*.58,size*between(.54,.90));
        spurs.push(end.x,end.y,end.z,twig.x,twig.y,twig.z,mid.x,mid.y,mid.z,side.x,side.y,side.z);
        for(let k=0;k<5;k++){
          const q=k%2?side:twig;
          const tip=step(q,angle+k*2.1,size*between(.12,.40),size*between(.10,.41));
          spurs.push(q.x,q.y,q.z,tip.x,tip.y,tip.z);
          const bud=step(tip,angle+k*2.1+between(-1.2,1.2),size*between(.09,.32),size*between(.09,.32));
          spurs.push(tip.x,tip.y,tip.z,bud.x,bud.y,bud.z);
        }
      }
    }
    cluster(parts,top,spread*.58,spread*(pine?.26:.62),spread*.55,-a0,tint,pine,dark*1.10);
    // A loose crescent of low boxwood and smaller ground-cover domes. Keep the
    // podium level and reject positions on paving, ponds and building aprons.
    if(!ext&&z>=0){
      const n=3+Math.floor(random()*4),size=between(.50,.86),a=random()*TAU;
      for(let i=0;i<n;i++){
        const k=i/n,az=a+2.8*k,dist=.60+k*.65+random()*.56;
        const cx=x+Math.cos(az)*dist,cy=y-Math.sin(az)*dist;
        if(!onGrass(cx,cy))continue;
        const width=size*between(.76,1.14),height=width*(i<2?.82:.49);
        const cc=allSeason[3+(i+sp)%5];
        cluster(parts,V(cx,z+height*.49,-cy),width*1.09,height,width,az,cc,true,between(.78,1.10));
      }
    }
    records.push({foot,parts});
  }
  // A smoothly shaded, uneven crown with dark undersides. Sharing the vertices
  // reduces vertex processing in the plan and shadow passes.
  function makeCrown(){
    const ico=new T.IcosahedronGeometry(1,0),p=ico.attributes.position;
    const geo=new T.BufferGeometry(),positions=[],normals=[],indices=[],colors=[],uvs=[],lookup=new Map();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=ico.attributes.uv.getX(i),v=ico.attributes.uv.getY(i);
      const key=x+','+y+','+z+','+u;
      if(!lookup.has(key)){
        lookup.set(key,positions.length/3);
        const k=.93+.07*Math.sin(7.8*x+11.9*y+2.72*z),shade=between(.90,1.09)*(.99+.28*y);
        positions.push(x*k,y*k,z*k);
        uvs.push(u,v);
        const nn=V(x,y+.33,z).normalize();
        normals.push(nn.x,nn.y,nn.z);
        colors.push(shade,shade,shade);
      }
      indices.push(lookup.get(key));
    }
    ico.dispose();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);
    return geo;
  }
  function canopyTexture(){
    const c=document.createElement('canvas');
    c.width=512;c.height=256;
    const g=c.getContext('2d');
    seed=4873;
    g.fillStyle='#969696';g.fillRect(0,0,512,256);
    for(let i=0;i<1050;i++){
      const x=random()*512,y=random()*256;
      const bright=between(172,249),size=between(5,12);
      for(let j=0;j<13;j++){
        const value=Math.min(255,Math.floor(bright+between(-20,28)+j*1.4));
        g.fillStyle='rgb('+value+','+value+','+value+')';
        g.beginPath();
        g.ellipse(x+between(-size,size),y+between(-size,size),between(1.5,4.8),between(1.35,3),random()*TAU,0,TAU);
        g.fill();
      }
    }
    const tex=new T.CanvasTexture(c);
    tex.wrapS=T.RepeatWrapping;
    return tex;
  }
  const crown=makeCrown(),foliageMat=new T.MeshLambertMaterial({vertexColors:true,map:canopyTexture()});
  function batch(name,geo,material,cast){
    const records=batches[name];
    const mesh=new T.InstancedMesh(geo,material,records.length);
    mesh.name='园林 '+name;
    records.forEach(({matrix,tint,value},i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color.setHex(tint).multiplyScalar(value));
    });
    mesh.receiveShadow=true;
    mesh.castShadow=cast;
    mesh.computeBoundingSphere();
    grove.add(mesh);
    if(name!=='canopy')records.length=0;
    return mesh;
  }
  batch('wood',new T.CylinderGeometry(.60,1,1,5,1,true),new T.MeshLambertMaterial(),true);
  batch('green',crown,foliageMat,true);
  const canopy=batch('canopy',crown,foliageMat,true);
  const snow=batch('snow',crown,new T.MeshLambertMaterial({vertexColors:true}),false);
  function twigs(vertices,shade){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:shade}));
    grove.add(lines);
    return lines;
  }
  const branches=twigs(spurs,0x59493d),frost=twigs(tips,0xdee8f2);
  // Leaf fans break up the edge of nearby crowns. Their transparent cutouts
  // are drawn locally, without images, requests or per-frame canvas work.
  function sprigTexture(){
    const c=document.createElement('canvas');
    c.width=c.height=256;
    const g=c.getContext('2d');
    seed=1901;
    function leaf(x,y,a,l,w){
      g.save();g.translate(x,y);g.rotate(a);
      const value=Math.floor(between(163,255));
      g.fillStyle='rgb('+value+','+value+','+value+')';
      g.beginPath();g.moveTo(0,0);
      g.quadraticCurveTo(-w,-l*.49,0,-l);
      g.quadraticCurveTo(w,-l*.51,0,0);g.fill();g.restore();
    }
    for(let j=0;j<26;j++){
      const a=between(-1.35,1.35),l=between(52,121);
      const x0=between(113,143),y0=between(121,152);
      const dx=Math.sin(a)*l*.80,dy=-Math.cos(a)*l;
      g.strokeStyle='#a7a7a7';g.lineWidth=1.8;g.beginPath();
      g.moveTo(x0,y0);g.lineTo(x0+dx,y0+dy);g.stroke();
      for(let i=1;i<=8;i++){
        const f=i/8;
        leaf(x0+dx*f,y0+dy*f,a+(i%2?.68:-.68),between(13,25),between(6,13));
      }
    }
    const texture=new T.CanvasTexture(c);
    texture.premultiplyAlpha=false;
    return texture;
  }
  const fans=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshLambertMaterial({map:sprigTexture(),alphaTest:.46,side:T.DoubleSide}),7400);
  fans.count=0;fans.name='近景细枝叶';fans.frustumCulled=false;
  fans.receiveShadow=true;grove.add(fans);
  const viewDir=new T.Vector3(),center=new T.Vector3(),lastCenter=new T.Vector3(1e5,1e5,1e5);
  let selected='';
  function details(camera,season,changed){
    center.copy(camera.position);
    if(camera.isOrthographicCamera){
      camera.getWorldDirection(viewDir);
      center.addScaledVector(viewDir,Math.abs(viewDir.y)>.08?Math.max(0,(3-center.y)/viewDir.y):800);
    }
    center.y=0;
    if(!changed&&lastCenter.distanceToSquared(center)<15)return;
    lastCenter.copy(center);
    const nearest=records.map(t=>({t,d:(t.foot.x-center.x)**2+(t.foot.z-center.z)**2}))
      .filter(o=>o.d<1600).sort((a,b)=>a.d-b.d);
    let n=0;
    for(const {t,d} of nearest){
      for(const {p,w,h,d:depth,az,tint,ever,light,key} of t.parts){
        if(season==='winter'&&!ever)continue;
        const col=ever?tint:palettes[season][tint];
        const amount=d<130?43:d<400?24:10;
        for(let j=0;j<amount&&n<fans.instanceMatrix.count;j++){
          const a=j*2.39996+key*TAU;
          const yy=Math.sin(j*2.27+key*16)*.88;
          const side=Math.sqrt(1-yy*yy);
          const xx=Math.cos(a)*w*side*.88,zz=Math.sin(a)*depth*side*.88;
          obj.position.set(p.x+xx*Math.cos(az)+zz*Math.sin(az),p.y+h*yy,p.z-xx*Math.sin(az)+zz*Math.cos(az));
          const extent=w*(.94+.21*Math.sin(key*7+j));
          obj.scale.set(extent*1.14,Math.min(h*1.46,extent*1.19),1);
          obj.rotation.set(-yy*1.27,az-a+1.57,Math.sin(j*3.8+key)*1.32,'YXZ');
          obj.updateMatrix();
          fans.setMatrixAt(n,obj.matrix);
          const snowed=season==='winter'&&yy>.18;
          fans.setColorAt(n++,color.setHex(snowed?0xe8f1f6:col).multiplyScalar(light*(1.23+yy*.48)));
        }
      }
      if(n>=fans.instanceMatrix.count)break;
    }
    fans.count=n;fans.instanceMatrix.needsUpdate=true;
    if(fans.instanceColor)fans.instanceColor.needsUpdate=true;
  }
  return {update({visible,season,green,daylight,camera,near}){
    grove.visible=Boolean(visible&&green);
    if(!grove.visible)return;
    if(!palettes[season]&&season!=='winter')season='summer';
    const change=season!==selected,winter=season==='winter';
    if(change){
      selected=season;
      snow.visible=frost.visible=branches.visible=winter;
      canopy.visible=!winter;
      if(!winter){
        batches.canopy.forEach(({tint,value},i)=>canopy.setColorAt(i,color.setHex(palettes[season][tint]).multiplyScalar(value)));
        if(canopy.instanceColor)canopy.instanceColor.needsUpdate=true;
      }
      lastCenter.set(1e5,1e5,1e5);
    }
    branches.material.color.setHex(0x59493d).multiplyScalar(.48+.52*daylight);
    frost.material.color.setHex(0xdee8f2).multiplyScalar(.42+.58*daylight);
    fans.visible=Boolean(camera&&near);
    if(fans.visible)details(camera,season,change);
  }};
}
