// Orthographic plan for devices without WebGL. The geometry stays in metres.
globalThis.makePlanFallback = function (canvas) {
  const g = canvas.getContext('2d', {alpha:false});
  const back = document.createElement('canvas'), map = back.getContext('2d', {alpha:false});
  const tau = Math.PI*2, orange = '#EF801C';
  let view = {cx:0,cy:0,w:1,h:1,scale:1}, lastMap = '', geometry, activeSite;
  function project(x,y,z) {
    const u=x-view.cx,v=y-view.cy,c=Math.cos(view.az),s=Math.sin(view.az);
    return [view.w/2+(u*c+v*s)*view.scale,view.h/2+(u*s-v*c)*view.scale];
  }
  function polygon(path,points) {
    path.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) path.lineTo(...points[i]);
    path.closePath();
    return path;
  }
  function fill(c,p,color) { c.fillStyle=color; c.fill(p); }
  function line(c,p,color,width) { c.strokeStyle=color; c.lineWidth=width; c.stroke(p); }
  function box(b) {
    const a = (b.angle||0) * Math.PI/180, c=Math.cos(a), s=Math.sin(a);
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      [b.x+(c*i*b.w-s*j*b.d)/2, b.y+(s*i*b.w+c*j*b.d)/2]);
    return {...b,h:(b.base||0)+b.h,a,c,s,corners,roof:polygon(new Path2D(),corners),
      rx:(Math.abs(c*b.w)+Math.abs(s*b.d))/2, ry:(Math.abs(s*b.w)+Math.abs(c*b.d))/2};
  }
  function pick(px,py) {
    if (!geometry) return null;
    const {w,h,cx,cy,scale}=view;
    const dx=(px-w/2)/scale,dy=(py-h/2)/scale,c=Math.cos(view.az),s=Math.sin(view.az);
    const x=cx+c*dx+s*dy,y=cy+s*dx-c*dy;
    let score=Infinity, id=null;
    for (const b of geometry.pickable) {
      const dx=x-b.x, dy=y-b.y;
      const ex=Math.max(0,Math.abs(dx*b.c + dy*b.s)-b.w/2);
      const ey=Math.max(0,Math.abs(dy*b.c - dx*b.s)-b.d/2);
      const gap=Math.hypot(ex,ey)*scale;
      const d=gap+Math.hypot(dx,dy)*1e-5;
      if (gap<=5 && d<score) {score=d; id=b.id;}
    }
    return id;
  }

  let land;
  function baseMap() {
    if(!land) {
      let seed=437;
      land=makeLandscape(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
    }
    const c=map, L=land.L;
    c.fillStyle='#e5ebe7'; c.fillRect(0,0,back.width,back.height);
    c.save(); c.setTransform(g.getTransform()); c.scale(1,-1);
    c.drawImage(land.canvas,-L/2,-L/2,L,L);
    c.restore();
  }
  // Sweep the footprint along the direction of the shadow at receiver height.
  // Consistent winding allows a single nonzero-rule fill for all occluders.
  function shadow(path,b,dx,dy) {
    const sx=dx*b.c+dy*b.s,sy=dy*b.c-dx*b.s;
    const i=sx>=0?(sy>=0?0:3):(sy>=0?1:2);
    const q=b.corners;
    path.moveTo(...q[i]); path.lineTo(...q[(i+1)%4]);
    for(let k=1;k<=3;k++) {
      const v=q[(i+k)%4]; path.lineTo(v[0]+dx,v[1]+dy);
    }
    path.lineTo(...q[(i+3)%4]); path.closePath();
  }
  function roof(b,selected) {
    if(b.slab){fill(g,b.roof,'#d2dfc5');return}
    const chosen=b.id===selected && !b.external;
    const detail=geometry.ids.has(b.id) && b.d>=7 && b.w>=11 && !b.external;
    const outline=chosen?'#c76411':b.external?'#aab5b6':'#9f9a8e';
    fill(g,b.roof,chosen?orange:b.external?'#dbe1e1':detail?'#fffaf0':'#eee9de');
    line(g,b.roof,outline,Math.max(.36,.85/view.scale));
    if(!detail) return;
    g.save();g.translate(b.x,b.y);g.rotate(b.a);
    const x=-b.w/2,y=-b.d/2;
    g.lineWidth=Math.max(.25,.56/view.scale);
    g.strokeStyle=chosen?'#ffdbb0':'#d5d0c4';
    g.strokeRect(x+.85,y+.85,b.w-1.7,b.d-1.7);
    g.fillStyle=chosen?'#ffb669':'#e4dfd1';
    g.fillRect(x+1.3,y+1.2,b.w-2.6,.7);
    const n=Site.get(b.id).cores.length;
    for(let i=0;i<n;i++) {
      const p=x+b.w*(i+.5)/n;
      g.fillRect(p-2,y+b.d-4.5,4.0,2.8);
      g.strokeRect(p-2,y+b.d-4.5,4.0,2.8);
    }
    g.restore();
  }
  function draw({w,h,cx,cy,scale,sun,selected,context,south,az=0}) {
    if (!(w>0 && h>0 && scale>0)) return;
    view={w,h,cx,cy,scale,az};
    const site=globalThis.Site;
    if (site!==activeSite) {
      const ids=new Set(site.buildings.map(b=>b.id));
      const own=site.blocks.map(box), other=site.neighbors.map(b=>({...box(b),external:true}));
      geometry={ids,site:own,all:other.concat(own),pickable:own.filter(b=>ids.has(b.id)).concat(site.buildings.map(box))};
      activeSite=site; lastMap='';
    }
    const dpr=Math.min(2,globalThis.devicePixelRatio||1), W=Math.round(w*dpr), H=Math.round(h*dpr);
    if(canvas.width!==W) canvas.width=W;
    if(canvas.height!==H) canvas.height=H;
    const [ox,oy]=project(0,0);
    const k=scale*dpr,co=Math.cos(az),si=Math.sin(az);
    g.setTransform(k*co,k*si,k*si,-k*co,ox*dpr,oy*dpr);
    g.lineJoin='round';
    const key=[W,H,cx,cy,scale,dpr,az].join('/');
    if (lastMap!==key) {
      if(back.width!==W)back.width=W;
      if(back.height!==H)back.height=H;
      baseMap(site);lastMap=key;
    }
    g.save();g.resetTransform();g.drawImage(back,0,0);g.restore();
    const blocks=context?(south?geometry.all:geometry.all.filter(v=>!v.south)):geometry.site;
    const day=sun.z>0, dx=-sun.x/Math.max(.0001,sun.z), dy=-sun.y/Math.max(.0001,sun.z);
    if(day) {
      const ground=new Path2D();
      for(const b of blocks) shadow(ground,b,b.h*dx,b.h*dy);
      fill(g,ground,'rgba(49,72,99,.34)');
    }
    // Draw from low to high. Each upper roof replaces the ground shadow beneath.
    for(const b of blocks.slice().sort((a,b)=>a.h-b.h)) {
      roof(b,selected);
      if(!day) continue;
      let mask=null;
      for(const a of blocks) {
        if (a.h<=b.h) continue;
        const sx=(a.h-b.h)*dx, sy=(a.h-b.h)*dy;
        if(Math.abs(a.x+sx*.5-b.x)>a.rx+b.rx+Math.abs(sx)*.5 ||
           Math.abs(a.y+sy*.5-b.y)>a.ry+b.ry+Math.abs(sy)*.5) continue;
        if(!mask) mask=new Path2D();
        shadow(mask,a,sx,sy);
      }
      if(mask) {
        g.save();g.clip(b.roof);fill(g,mask,'rgba(49,72,99,.34)');g.restore();
      }
    }
    if(!day) {
      g.save();g.resetTransform();g.fillStyle='rgba(40,61,89,.31)';g.fillRect(0,0,W,H);g.restore();
    }
  }
  return {draw,project,pick};
};
