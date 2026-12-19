// 海晏场地坐标 (x, y, z) 为平面横纵轴与离地高度，单位米。沿用原沙盘的屋面曲线。
// 木桥与景亭仅参与漫游碰撞和画面渲染，不参与窗点日照计算。
function makeHaiyanGarden(T,scene,land,renderer){
  const root=new T.Group()
  root.name='海晏 · 北溪、中央水院和南园（示意）'
  scene.add(root)
  const PI=Math.PI, tau=2*PI, P=(x,y,z)=>new T.Vector3(x,z,-y)
  let seed=8030030
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const coal=0x373332, brown=0x513b2e, edge=0xb68d5a, gold=0xb69968, stone=0x64625e
  const color=new T.Color(), temp=new T.Object3D(), axis=new T.Vector3(0,1,0)
  const batches={}, buffers={}, winterOnly=[], greenOnly=[], fineOnly=[]
  const block=new T.BoxGeometry(1,1,1), stick=new T.CylinderGeometry(.76,1,1,7), ball=new T.IcosahedronGeometry(1,1), pebble=new T.DodecahedronGeometry(1,0)
  const flat=new T.MeshLambertMaterial({color:0xffffff}), glow=new T.MeshBasicMaterial({color:0xffd78b})
  const shell=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  function put(key,geo,col,scale=1){
    const b=batches[key]||(batches[key]={geo,items:[]})
    temp.updateMatrix()
    b.items.push({m:temp.matrix.clone(),col,scale})
  }
  function box(x,y,z,w,d,h,c=coal,key='frame',a=0){
    temp.position.set(x,z+h*.5,-y)
    temp.scale.set(w,h,d)
    temp.rotation.set(0,a,0)
    put(key,block,c)
  }
  // For rails and rafters. The local Y axis follows the segment.
  function beam(a,b,r,col,key='fine',depth=r,round=false){
    const u=P(...a),v=P(...b)
    temp.position.addVectors(u,v).multiplyScalar(.5)
    temp.scale.set(r,u.distanceTo(v),depth)
    temp.quaternion.setFromUnitVectors(axis,v.sub(u).normalize())
    put(key,round?stick:block,col)
  }
  function puff(x,y,z,w,d,h,c,key='leaf',angle=0,tilt=0,shade=1,geo=ball){
    temp.position.set(x,z,-y)
    temp.scale.set(w,h,d)
    temp.rotation.set(tilt,angle,0)
    put(key,geo,c,shade)
  }
  function panel(a,b,c,d,tint,key='roof'){
    const buf=buffers[key]||(buffers[key]={verts:[],colors:[]})
    color.set(tint)
    for(const p of d?[a,b,c,a,c,d]:[a,b,c]){
      buf.verts.push(p[0],p[2],-p[1])
      buf.colors.push(color.r,color.g,color.b)
    }
  }
  function register(obj,key){
    obj.name='水院 · '+key
    obj.castShadow=!/lamp|fine|snow|trim|cap|ripple|chip|blossom/i.test(key)
    obj.receiveShadow=!/lamp/i.test(key)
    if(/snow|cap/i.test(key))winterOnly.push(obj)
    if(/leaf|blossom|moss/i.test(key))greenOnly.push(obj)
    if(/fine|blossom|chip|ripple/i.test(key))fineOnly.push(obj)
    root.add(obj)
  }
  const winterWhite=0xf5f6f4
  // Broken roof slopes with upturned corners, a short ridge and folded eaves.
  // Local u follows the long (north-south) side. v runs east-west.
  function roof(x,y,z,W,D,h,rich){
    const w=W*.5,d=D*.5,rk='roof',sk='snowRoof',fk='fine',bk='frame'
    const lift=Math.min(.54,w*.14),N=rich?16:10
    const ring=(u,v,t)=>{
      const rise=lift*(.87*Math.pow(u*v,6)+.13*Math.pow(u,6))*(1-t*.84)
      return [x+v*d*(1-.54*t),y+u*w*(1-.29*t),z+h*.38*t*t+rise]
    }
    const up=(p,a)=>[p[0],p[1],p[2]+a]
    for(let side=0;side<4;side++){
      const s=side<2?1:-1
      const edgeAt=(a,t)=>side%2?ring(s,a,t):ring(a,s,t)
      for(let i=0;i<N;i++){
        const a=i*2/N-1,b=(i+1)*2/N-1
        const n=rich?3:2
        for(let j=0;j<n;j++){
          const p=edgeAt(a,j/n),q=edgeAt(b,j/n),r=edgeAt(b,(j+1)/n),m=edgeAt(a,(j+1)/n)
          panel(p,q,r,m,j===0?0x393d3c:0x454948,rk)
          panel(up(p,.045),up(q,.045),up(r,.045),up(m,.045),winterWhite,sk)
          if(j===0){
            panel(up(p,-.125),up(q,-.125),q,p,brown,rk)
            beam(up(p,-.04),up(q,-.04),.038,gold,fk,.05)
          }
          if(rich&&i%2===0)beam(p,m,.033,0x59605e,fk)
        }
      }
    }
    const top=(u,v)=>[x+d*v*.46,y+w*u*.71,z+h*(.38+.62*Math.pow(1-Math.abs(v),1.45))+.07*Math.pow(u,6)]
    for(const s of [-1,1]){
      for(let i=0;i<N;i++){
        const a=i*2/N-1,b=(i+1)*2/N-1
        for(let j=0;j<4;j++){
          const p=top(a,s*j/4),q=top(b,s*j/4),r=top(b,s*(j+1)/4),m=top(a,s*(j+1)/4)
          panel(p,q,r,m,0x414745,rk)
          panel(up(p,.048),up(q,.048),up(r,.048),up(m,.048),winterWhite,sk)
          if(rich)beam(p,m,.032,0x565e5d,fk)
        }
      }
      for(let j=0;j<12;j++){
        const a=j/6-1,b=(j+1)/6-1,p=top(s,a),q=top(s,b)
        panel(p,q,up(ring(s,b,1),-.035),up(ring(s,a,1),-.035),brown,rk)
        beam(p,q,.076,gold,fk)
      }
      for(const sign of [-1,1]){
        for(let j=0;j<5;j++)beam(ring(s,sign,j/5),ring(s,sign,(j+1)/5),.085,edge,fk)
      }
    }
    box(x,y,z+h-.04,.16,w*1.5,.13,brown,bk)
    box(x,y,z+h+.085,.125,w*1.48,.048,winterWhite,'snowRidge')
    box(x,y,z-.175,d*1.4,w*1.51,.16,0x5c4434,bk)
    box(x,y,z-.23,d*1.36,w*1.46,.085,gold,fk)
    // The soffit darkens into the room.
    box(x,y,z-.25,d*1.31,w*1.4,.055,brown,bk)
  }
  // The same oriented footprints drive the timber models and walkable heights.
  const floors=[],solid=[],isWater=(x,y)=>land.isWater?.(x,y)===true
  function footprint(list,x,y,w,d,angle=0,z=0){
    list.push({x,y,u:Math.cos(angle),v:Math.sin(angle),w:w/2,d:d/2,z})
  }
  function contains(s,x,y,pad=0){
    const a=x-s.x,b=y-s.y
    return Math.abs(a*s.u+b*s.v)<=s.w+pad && Math.abs(b*s.u-a*s.v)<=s.d+pad
  }
  function level(x,y){
    let height=0
    for(const f of floors)if(f.z>height&&contains(f,x,y))height=f.z
    return height
  }
  function blocked(x,y){
    return solid.some(s=>contains(s,x,y,.17))||(!level(x,y)&&isWater(x,y))
  }
  function lantern(x,y,z,h=.59){
    const w=h*.41
    box(x,y,z,w,w,h*.46,coal)
    box(x,y,z+h*.46,w*1.17,w*1.17,.04,edge,'fine')
    box(x,y,z+h*.46+.035,w*.94,w*.94,h*.42,0xffe1ac,'lamp')
    for(const i of [-1,1])for(const j of [-1,1])
      box(x+i*w*.47,y+j*w*.47,z+h*.46,.027,.027,h*.47,brown,'fine')
    box(x,y,z+h*.91,w*1.28,w*1.28,h*.085,coal)
    box(x,y,z+h,w*.98,w*.98,.02,gold,'fine')
    footprint(solid,x,y,w,w)
  }
  function pavilion(x,y,index){
    const wide=index===1||index===2
    const a=wide?2.16:1.94,b=wide?1.94:1.84,z=wide?3.8:3.58
    footprint(floors,x,y,6.06,6.06,0,.30)
    box(x,y,0,6,6,.205,stone)
    box(x,y,.205,6.12,6.12,.06,0xb4aa96)
    box(x,y,.265,6.06,6.06,.035,0x97765a)
    for(let i=-9;i<=9;i++)box(x+i*.31,y,.30,.011,6,.004,0x584536,'fine')
    for(const i of [-1,1]){
      const X=x+i*a,Y=y+i*b
      box(x,Y,z-.59,a*2+.64,.25,.39,brown)
      box(X,y,z-.59,.25,b*2+.64,.39,brown)
      box(x,Y+i*.132,z-.55,a*2+.64,.022,.032,gold,'fine')
      box(X+i*.132,y,z-.55,.022,b*2+.64,.032,gold,'fine')
      for(const j of [-1,1]){
        const q=y+j*b
        footprint(solid,X,q,.44,.44)
        box(X,q,.3,.46,.46,.18,stone)
        box(X,q,.48,.335,.335,z-.72,0x3e312a)
        for(const H of [.48,z-.82,z-.68])box(X,q,H,.365,.365,.055,edge,'fine')
        box(X,q,z-.66,.57,.57,.19,brown)
        for(const side of [-1,1]){
          box(X+side*.147,q+j*.17,.58,.018,.018,z-1.4,gold,'fine')
          box(X+i*.17,q+side*.147,.58,.018,.018,z-1.4,gold,'fine')
        }
        // Short fretwork corners leave the main openings fully walkable.
        for(let n=1;n<=3;n++){
          const drop=.62-.115*n
          box(X-i*(.15+n*.14),q,z-.6-drop,.045,.09,drop,edge,'fine')
          box(X,q-j*(.15+n*.14),z-.6-drop,.09,.045,drop,edge,'fine')
        }
        beam([X-i*.17,q,z-1.22],[X-i*.68,q,z-.79],.07,brown)
        beam([X,q-j*.17,z-1.22],[X,q-j*.68,z-.79],.07,brown)
      }
    }
    // Bench positions alternate with the bridge approaches.
    const alongX=index!==2
    for(const s of [-1,1]){
      if(index===1&&s===1)continue
      const X=x+(alongX?0:s*a),Y=y+(alongX?s*b:0)
      footprint(solid,X,Y,alongX?2.58:.42,alongX?.42:2.58)
      box(X,Y,.64,alongX?2.58:.42,alongX?.42:2.58,.095,0x825a3d)
      for(const j of [-.93,.93])box(X+(alongX?j:0),Y+(alongX?0:j),.30,.23,.23,.34,brown)
      box(X,Y,.733,alongX?2.59:.42,alongX?.42:2.59,.019,0xb78d61,'fine')
    }
    roof(x,y,z,wide?7.32:6.7,wide?7.86:6.86,wide?1.48:1.26,true)
    // Recessed coffer, bronzed perimeter and a suspended silk lantern.
    for(let n=0;n<3;n++){
      const r=1.52-.23*n,h=z-.34-.032*n
      for(const s of [-1,1]){
        box(x+s*r,y,h,.08,2*r+.08,.065,n===1?gold:brown,'fine')
        box(x,y+s*r,h,2*r+.08,.08,.065,n===1?gold:brown,'fine')
      }
    }
    box(x,y,z-.86,.52,.52,.43,0xffdfa1,'lamp')
    for(const H of [z-.91,z-.45])box(x,y,H,.62,.62,.06,brown)
    for(const i of [-1,1])for(const j of [-1,1])box(x+.26*i,y+.26*j,z-.86,.031,.031,.44,edge,'fine')
    box(x,y,z-.99,.12,.12,.09,gold,'fine')
  }
  land.pavilions.forEach(([x,y],i)=>pavilion(x,y,i))

  const spans=[]
  function bridge(path,width,z=.24,railed=false){
    for(let k=1;k<path.length;k++){
      const [u,v]=path[k-1],[s,t]=path[k],a=Math.atan2(t-v,s-u),l=Math.hypot(t-v,s-u)
      const x=(u+s)/2,y=(v+t)/2,h=z+(k%2)*.003,L=l+.48
      const along=(m,n)=>[x+m*Math.cos(a)-n*Math.sin(a),y+m*Math.sin(a)+n*Math.cos(a)]
      footprint(floors,x,y,L,width,a,z)
      box(x,y,.006,L,width,h-.045,0x57483b,'timber',a)
      const n=Math.ceil(L/.31)
      for(let j=0;j<n;j++){
        const pt=along((j+.5)*L/n-L/2,0)
        box(...pt,h-.039,L/n-.014,width-.075,.039,[0xb39472,0xb69b79,0xac8c6b,0xc2a683][Math.floor(rand()*4)],'timber',a)
      }
      for(const sign of [-1,1]){
        box(...along(0,sign*(width/2-.055)),h-.048,L,.11,.067,0x6a503a,'timber',a)
        if(railed&&l>3)spans.push({along,sign,l,width,h,a,floor:floors[floors.length-1]})
      }
    }
  }
  function deck(x,y,length,width,angle,z=.16){
    const u=Math.cos(angle)*length/2,v=Math.sin(angle)*length/2
    bridge([[x-u,y-v],[x+u,y+v]],width,z)
  }
  bridge([[-35,-2],[-21,-5],[-14,-2],[-4,0],[7,3],[16,11]],2.39,.24,true)
  bridge([[16,11],[17.7,14.5],[19,20]],1.84,.214)
  bridge([[-37,-7.5],[-38,-13],[-36,-17]],1.84,.20)
  bridge([[-39,-5],[-43,-4],[-48,-6]],1.80,.193)
  deck(-25,-2,10,2.3,1.5,.197)
  bridge([[8.42,-10.75],[11.63,-1.24],[10,5.66]],2,.192)
  deck(-3,-13.95,7.24,2.26,0,.206)
  deck(-33,65.9,5.9,1.65,1.42,.24)
  bridge([[-14,66],[-11.76,61.65],[-8.24,62.35],[-4,63]],2.1,.188)
  bridge([[-17,-63.8],[-23,-64.59]],1.88,.211,true)
  for(const x of [11.4,32.6])deck(x,-61,12,2.7,PI/2,.12)
  // Break the low parapets at side paths, intersections and pavilion doors.
  for(const {along,sign,l,width,h,a,floor} of spans){
    const n=Math.max(1,Math.floor(l/1.66)),step=(l-1.4)/n
    for(let j=0;j<n;j++){
      const u=-l/2+.7+step*(j+.5),v=sign*(width/2-.079)
      if(floors.some(f=>f!==floor&&contains(f,...along(u,v),.83)))continue
      const [x,y]=along(u,v)
      for(const dy of [-.5,.5]){
        const pt=along(u+step*dy,v)
        box(...pt,h,.115,.115,.55,brown,'frame',a)
        box(...pt,h+.55,.148,.148,.036,edge,'fine',a)
      }
      box(x,y,h+.46,step+.02,.096,.087,brown,'frame',a)
      box(x,y,h+.214,step+.02,.054,.04,gold,'fine',a)
      box(x,y,h+.423,step,.068,.026,0xffcb73,'lamp',a)
      footprint(solid,x,y,step,.10,a)
    }
  }
  const rocks=[[-55,59],[-46,62],[-27,65],[-17,47],[-7,59],[-24,51],[-46,-2],[-33,3],
    [-11,10],[2,14],[7,-12],[23,-9],[16,12],[-36,-13],[-8,-69],[-20,-70],[-16,-55],
    [1,-59],[37,5],[37,-7],[24,14.5],[-7,-7],[-19,57]]
  for(const [x,y] of rocks){
    const rot=rand()*tau
    for(let i=0;i<8;i++){
      const a=rot+i*2.4,r=i?.46*Math.sqrt(i):0
      const X=x+r*Math.cos(a),Y=y+r*Math.sin(a)
      const size=i?(.26+rand()*.36):.82,h=size*(i?.38+rand()*.4:1.17)
      if(floors.some(f=>contains(f,X,Y,size+.18)))continue
      const tint=[0x777874,0x93938a,0x747978,0xaaa592][Math.floor(rand()*4)]
      puff(X,Y,h*.31,size,size*.7,h,tint,'rocks',a,.21,1,pebble)
      puff(X,Y,h*.99,size*.72,size*.52,h*.33,winterWhite,'snowRocks',a,.11,1,pebble)
      if(h>.30)footprint(solid,X,Y,size*1.64,size*1.22,a)
      for(let j=0;j<3;j++){
        const u=X+(rand()-.5)*size*2.5,v=Y+(rand()-.5)*size*2
        puff(u,v,.04,.15,.111,.085,tint,'chip',a,.06,1,pebble)
      }
    }
  }
  for(const [x,y] of [[-54,55],[-42,65],[-17,61],[-19,50],[-9,59],[-31,2.4],[-12,5],
    [-5,9],[2,6],[12,13],[24,6],[22,-5],[14,-9],[-7,-11],[-25,-13],
    [-15,-71],[-10,-64],[-4,-58],[-12,-56]]){
    for(let j=0;j<26;j++){
      const a=j*2.4,r=Math.sqrt(rand())*2.49,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r*.67
      if(level(X,Y)||!isWater(X,Y))continue
      const s=.145+rand()*.163,z=.044+rand()*.035
      puff(X,Y,z,s,s*.85,.018,[0x668548,0x90a753,0x50794f,0x699461][j%4],'leaf',a,.056)
      if(rand()>.126)continue
      for(let i=0;i<7;i++){
        const b=i*tau/7
        puff(X+.06*Math.sin(b),Y+.06*Math.cos(b),z+.07,.044,.083,.053,i%2?0xffe3dd:0xffb8bf,'blossom',-b,.23,1,pebble)
      }
      puff(X,Y,z+.116,.046,.046,.04,0xffcf62,'blossom',0,0,1,pebble)
    }
  }
  for(const [x,y] of [[-56,67],[-43,69],[-32,71],[-19,70.9],[-11,70.6],[-6,74],[3.4,67],[18,66.6],[37,78],
    [-56,9],[-44,8.6],[-26,8.59],[-13,12.7],[4,20.96],[20.7,18.6],[29,14.8],
    [-50,-17.7],[-33,-18.6],[-20,-18.7],[-7,-19.15],[1,-18.8],[15,-16.3],[27,-15.6],
    [33,4.62],[33,-.83],[44.1,4.62],[44.1,-.83],[63.5,4.62],[63.5,-.83],[77.5,4.62],[77.5,-.83],
    [-27,-56.7],[-22.9,-62.8],[-22.9,-65.9],[-7.4,-76.1],[5.4,-60],[9.32,-54],[9.32,-68],[34.6,-54],[34.6,-68]]){
    if(!level(x,y)&&!isWater(x,y))lantern(x,y,0,.74)
  }
  for(const [key,b] of Object.entries(batches)){
    const obj=new T.InstancedMesh(b.geo,key==='lamp'?glow:flat,b.items.length)
    b.items.forEach(({m,col,scale},i)=>{
      obj.setMatrixAt(i,m)
      obj.setColorAt(i,color.set(col).multiplyScalar(scale))
    })
    obj.computeBoundingSphere()
    register(obj,key)
  }
  for(const [key,b] of Object.entries(buffers)){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(b.verts,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    register(new T.Mesh(geo,shell),key)
  }
  function update({visible=true,season='summer',green=true,daylight=1,near=true}={}){
    root.visible=visible
    if(!visible)return
    glow.color.setHex(0xffdd99).multiplyScalar(2.05-1.26*daylight)
    for(const obj of root.children){
      obj.visible=(!winterOnly.includes(obj)||season==='winter')&&
        (!greenOnly.includes(obj)||(green&&season!=='winter'))&&
        (!fineOnly.includes(obj)||near)&&
        (!obj.name.includes('blossom')||season==='summer')
    }
  }
  update()
  return {update,blocked,level}
}
