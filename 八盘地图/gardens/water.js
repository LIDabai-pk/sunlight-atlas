// Reuse the water optics from the V9 courtyard. Reflect the nearest visible water level.
function gardenMirror(reflectors){
  if(!land.waterBodies.length)return ()=>{};
  const mirrorScene=new T.Scene(),reflected=[],sight=new T.Vector3(),frustum=new T.Frustum(),projection=new T.Matrix4();
  mirrorScene.background=new T.Color(0xc3d7e3);
  const light=new T.DirectionalLight(0xffefd2,1.55); light.position.set(43,62,45);
  mirrorScene.add(new T.HemisphereLight(0xfff6e7,0xa5b0b1,2.47),light);
  const volumes=[];
  for(const b of Site.sections){
    box(volumes,b.x,b.y,0,b.w,b.d,b.top,'#62707a',b.r);
    for(let j=0;j<b.n;j++)box(volumes,b.x,b.y,b.base+.25+b.pitch*j,b.w+.6,b.d+.6,.46,'#b39f8a',b.r)
  }
  mirrorScene.add(mesh(volumes,boxGeom,mainM,false,false));
  let ready=false;
  function prepare(){
    if(ready)return;
    ready=true;
    const grove=scene.getObjectByName('四季乔灌木（景观示意）');
    for(const source of [...reflectors,...(grove?.children||[]).filter(m=>['园林 green','园林 wood','园林 canopy'].includes(m.name))]){
      if(!source.count)continue;
      const clone=new T.InstancedMesh(source.geometry,new T.MeshLambertMaterial(),source.count);
      clone.instanceMatrix=source.instanceMatrix;clone.instanceColor=source.instanceColor;
      reflected.push([source,clone]);mirrorScene.add(clone);
    }
  }
  const target=new T.WebGLRenderTarget(512,320,{depthBuffer:true,generateMipmaps:false}),virtual=new T.PerspectiveCamera();
  const waterMat=new T.ShaderMaterial({
    uniforms:{
      reflectedMap:{value:target.texture},vp:{value:new T.Matrix4()},
      surfaceHeight:{value:0},full:{value:0},sun:{value:1},hue:{value:new T.Color(GARDEN.palette[3])}
    },
    vertexShader:[
      'uniform mat4 vp; varying vec3 p; varying vec4 clip;',
      'void main(){p=position;clip=vp*vec4(position,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}'
    ].join('\n'),
    fragmentShader:[
      'uniform sampler2D reflectedMap; uniform vec3 hue; uniform float surfaceHeight;uniform float full; uniform float sun;',
      'varying vec3 p; varying vec4 clip;',
      'void main(){',
      'vec2 q=p.xz;vec3 v=normalize(cameraPosition-p);',
      'float a=sin(15.5*q.x+31.0*q.y+1.8*sin(q.x*3.53+q.y*.91));',
      'float b=sin(35.1*q.y-4.9*q.x+4.6*sin(2.3*q.x+1.65*q.y));',
      'float r=sin(5.8*q.x+11.9*q.y+sin(q.y*6.1));',
      'float rip=(.38*a+.27*b+.35*r)*(.42+.58*(1.0-smoothstep(.03,.18,length(fwidth(q)))));',
      'float fresnel=pow(1.0-clamp(abs(v.y),0.0,1.0),3.0);',
      'vec3 base=hue*(.7+.12*rip)+vec3(.035,.04,.041)*(.6+.4*cos(q.x*.51+sin(q.y*.99)));',
      'if(full>.5 && abs(p.y-surfaceHeight)<.03){',
      'vec2 uv=clip.xy/clip.w*.5+.5;',
      'uv+=vec2(.0026*(a+b),.009*rip+.003*b);',
      'vec3 m=texture2D(reflectedMap,clamp(uv,.001,.999)).rgb;',
      'base=mix(base,m*vec3(.83,.89,.91),.31+.45*fresnel);',
      '}',
      'float glint=smoothstep(.75,1.0,rip)*(.04+.091*fresnel);',
      'gl_FragColor=vec4((base+vec3(glint))*(.29+.71*sun),1.0);',
      '#include <tonemapping_fragment>',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  })

  const bodies=land.waterBodies.map(f=>{
    const shape=new T.Shape(f.ring.map(p=>new T.Vector2(...p)));
    const z=f.z+.088;
    const geo=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,z,0);
    geo.computeBoundingSphere();
    const surface=new T.Mesh(geo,waterMat);surface.name=f.name;landDetails.add(surface);
    return {z,bounds:geo.boundingSphere};
  });
  return ({camera,daylight,near,visible,green})=>{
    const u=waterMat.uniforms;
    u.sun.value=daylight;u.full.value=0;
    if(!visible||!near||!camera.isPerspectiveCamera)return;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let dist=90,waterZ;
    for(const {z,bounds} of bodies){
      const d=bounds.distanceToPoint(camera.position);
      if(camera.position.y>z+.05&&d<dist&&frustum.intersectsSphere(bounds)){waterZ=z;dist=d}
    }
    if(waterZ==null)return;
    prepare();u.surfaceHeight.value=waterZ;
    for(const [source,clone] of reflected)clone.visible=source.visible&&(!source.name.startsWith('园林 ')||green);
    virtual.position.copy(camera.position)
    virtual.position.y=2*waterZ-camera.position.y
    camera.getWorldDirection(sight);sight.y*=-1
    virtual.up.copy(camera.up);virtual.up.y*=-1
    virtual.lookAt(sight.add(virtual.position))
    virtual.projectionMatrix.copy(camera.projectionMatrix)
    virtual.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    virtual.updateMatrixWorld(true)
    u.vp.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const prev=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(target)
      renderer.render(mirrorScene,virtual)
      u.full.value=1
    }finally{
      renderer.setRenderTarget(prev)
    }
  }
}
