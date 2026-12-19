/* Visual weather only. Directions use the same east / up / south convention as makeScene. */
function makeEnvironmentV9(T,scene,plane,podiumMat,mainM,capM){
  const winter={value:0},months={value:1};
  const uniforms={
    lightV9:{value:new T.Vector3(0,1,0)}, glowV9:{value:1},snowV9:winter
  };
  const atmosphere=new T.Mesh(new T.SphereGeometry(900,36,20),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthTest:false,depthWrite:false,
    vertexShader:`varying vec3 line;
      void main(){line=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 line;
      uniform vec3 lightV9;
      uniform float glowV9,snowV9;
      float h(vec2 p){vec3 r=fract(vec3(p.xyx)*.1031);r+=dot(r,r.yzx+31.32);return fract((r.x+r.y)*r.z);}
      float haze(vec2 p){vec2 t=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(t),h(t+vec2(1.,0.)),f.x),mix(h(t+vec2(0.,1.)),h(t+1.),f.x),f.y);}
      void main(){
        vec3 v=normalize(line);
        float altitude=max(0.,v.y);
        float cosSun=clamp(dot(v,lightV9),0.,1.);
        float warm=1.-smoothstep(.01,.31,lightV9.y);
        vec3 horizon=mix(vec3(.80,.866,.90),vec3(1.0,.54,.26),warm*(.27+.72*pow(cosSun,4.)));
        vec3 sky=mix(vec3(.13,.36,.66),vec3(.27,.46,.67),snowV9);
        vec3 daylight=mix(horizon,sky,pow(smoothstep(-.03,.92,altitude),.40));
        vec2 p=v.xz*2.2/(altitude+.07);
        float f=.5*haze(p)+.26*haze(p*2.15)+.16*haze(p*4.39)+.08*haze(p*8.85);
        float thin=smoothstep(.48,.76,f)*smoothstep(.01,.23,altitude);
        daylight=mix(daylight,vec3(.94,.95,.975),thin*(.23+.17*snowV9));
        daylight+=vec3(.97,.74,.47)*(.28*pow(cosSun,36.)+.65*pow(cosSun,960.)+.75*smoothstep(.99984,.99997,cosSun));
        gl_FragColor=vec4(mix(vec3(.011,.022,.051),daylight,glowV9),1.);
        #include <colorspace_fragment>
      }`
  }));
  atmosphere.frustumCulled=false;
  atmosphere.renderOrder=-1000;
  scene.add(atmosphere);
  const skyFog=new T.FogExp2(0xd8e3e8,.0039);
  // Shade from the original map. Grass, stone and roads keep the same UVs on the raised podium.
  const ground=material=>{
    material.onBeforeCompile=s=>{
      s.uniforms.v9Season=months;
      s.fragmentShader='uniform float v9Season;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 gc=sampledDiffuseColor.rgb;
        float grass=smoothstep(.022,.091,gc.g-gc.r)*smoothstep(.024,.115,gc.g-gc.b);
        vec2 pts=(vMapUv-.5)*620.;
        float fine=1.-smoothstep(.016,.31,max(fwidth(pts.x),fwidth(pts.y)));
        vec2 tile=pts/vec2(.98,.49);
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 cell=fract(tile);
        vec2 edge=min(cell,1.-cell);
        float seam=(1.-smoothstep(.0,.033,min(edge.x,edge.y)))*fine;
        float wh=fract(dot(fract(floor(tile)*.1731),vec2(41.73,151.49)));
        float paved=smoothstep(.003,.062,gc.r-gc.b)*(1.-grass);
        float pattern=fine*(wh-.5)*.059-seam*.19;
        diffuseColor.rgb*=1.+pattern*paved;
        float sp=sin(pts.x*3.+sin(pts.y*2.3))*sin(pts.y*1.64+pts.x*2.23);
        if(v9Season>2.5){
          float road=smoothstep(.35,.52,gc.r)*smoothstep(.33,.53,gc.g);
          vec3 snow=vec3(.85,.90,.95)*(.977+.017*sp);
          diffuseColor.rgb=mix(diffuseColor.rgb,snow,.92*grass+.47*road*(1.-grass));
        }else{
          vec3 tint=v9Season<.5?vec3(.90,1.,.85):(v9Season>1.5?vec3(1.08,.83,.69):vec3(.69,.83,.66));
          diffuseColor.rgb*=mix(vec3(1.),tint*(.978+.031*sp),grass);
        }
      `);
    };
    material.customProgramCacheKey=()=>'v9ground';
  };
  ground(plane.material);
  // Roof frost is a display material. It cannot create a shadow caster in the solver.
  for(const mat of [mainM,capM]){
    const original=mat.onBeforeCompile;
    mat.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      shader.uniforms.v9Snow=winter;
      shader.vertexShader='varying float upV9;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nupV9=smoothstep(.80,.99,normal.y);');
      shader.fragmentShader='varying float upV9;uniform float v9Snow;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.855,.899,.94),.91*upV9*v9Snow);');
    };
    mat.customProgramCacheKey=()=>'v9frost';
  }
  return function weather({eye,season,daylight,camera,sun,solo}){
    winter.value=season==='winter'&&!solo?1:0;
    months.value=['spring','summer','autumn','winter'].indexOf(season);
    atmosphere.visible=!!eye;
    scene.fog=eye?skyFog:null;
    if(!eye)return;
    skyFog.color.setRGB(.019+.69*daylight,.028+.76*daylight,.052+.77*daylight);
    atmosphere.position.copy(camera.position);
    uniforms.glowV9.value=Math.max(daylight,Math.min(1,Math.max(0,(sun.z+.075)*6.5)));
    uniforms.lightV9.value.set(sun.x,sun.z,-sun.y);
  };
}
