/* Beijing civil time (UTC+8), east / north / up in metres.
   Solar data follow the NOAA Solar Calculator spreadsheet (Meeus).
   https://gml.noaa.gov/grad/solcalc/calcdetails.html */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, LAT = YUNJING.lat, LON = YUNJING.lon, TZ = YUNJING.utc;
  const { sin, cos, tan, asin, atan2, max, min, abs } = Math;
  const phiSite = YUNJING.axis * RAD, ca = cos(phiSite), sa = sin(phiSite);
  const wrap = a => (a % 360 + 360) % 360;
  const dayCache = new Map(), samples = new Map(), dates = new Map();
  function remember(map, key, val, limit) {
    if (map.size >= limit) map.delete(map.keys().next().value);
    map.set(key, val);
    return val;
  }
  // Days since J2000.0 at local midnight, independent of the device time zone.
  function midnight(date) {
    if (dates.has(date)) return dates.get(date);
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new RangeError('日期格式应为 YYYY-MM-DD');
    const t = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0,10) !== date)
      throw new RangeError('无效日期');
    return remember(dates, date, t / 86400000 - 10957.5 - TZ/24, 128);
  }
  function ephemeris(date, hour) {
    const T = (midnight(date) + hour/24) / 36525;
    const L = wrap(280.46646 + T * (36000.76983 + 0.0003032 * T)) * RAD;
    const M = wrap(357.52911 + T * (35999.05029 - 0.0001537 * T)) * RAD;
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + sin(2*M) * (0.019993 - 0.000101 * T) + 0.000289 * sin(3*M);
    const node = (125.04 - 1934.136 * T) * RAD;
    const lambda = L + (C - 0.00569 - 0.00478 * sin(node)) * RAD;
    const eps = (23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60
      + 0.00256 * cos(node)) * RAD;
    const v = tan(eps/2) ** 2;
    const eq = 4 / RAD * (v * sin(2*L) - 2 * e * sin(M) + 4 * e * v * sin(M) * cos(2*L)
      - 0.5 * v * v * sin(4*L) - 1.25 * e * e * sin(2*M));
    return { eq, longitude:wrap(lambda/RAD), dec: asin(sin(eps) * sin(lambda)) };
  }
  // Unit vector from the site towards the geometric centre of the sun.
  function position(date, hour, lat = LAT, lon = LON) {
    const { eq, dec } = ephemeris(date, hour);
    const phi = lat * RAD, H = ((hour - TZ - 12) * 15 + lon + eq/4) * RAD;
    const a = cos(dec) * cos(H);
    const x = -cos(dec) * sin(H);
    const y = cos(phi) * sin(dec) - sin(phi) * a;
    const z = sin(phi) * sin(dec) + cos(phi) * a;
    return { altitude: asin(min(1, max(-1, z))) / RAD, azimuth: wrap(atan2(x,y)/RAD), east:x, north:y, x:ca*x+sa*y, y:-sa*x+ca*y, z };
  }
  function day(date, lat = LAT, lon = LON) {
    const k = [date, lat, lon].join('/');
    if (dayCache.has(k)) return dayCache.get(k);
    let noon = 12 + TZ - lon/15;
    for (let i = 0; i < 4; i++) noon = 12 + TZ - lon/15 - ephemeris(date, noon).eq/60;
    // Standard apparent sunrise and sunset include refraction and solar radius.
    function crossing(a,b,rising) {
      for (let i = 0; i < 20; i++) {
        const t = (a+b)/2;
        if ((position(date,t,lat,lon).altitude > -0.833) === rising) b = t;
        else a = t;
      }
      return (a+b)/2;
    }
    return remember(dayCache,k,Object.freeze({
      sunrise: crossing(noon-12,noon,true), sunset: crossing(noon,noon+12,false), noon
    }),128);
  }
  // Local X runs along the frontage. Positive angle is counterclockwise from east.
  function windowPoint(b,z,offset = 0) {
    const a = (b.angle || 0)*RAD, c = cos(a), s = sin(a);
    const gap = b.d/2 + 0.001;
    return { x: b.x + offset*c + s*gap, y: b.y + offset*s - c*gap, z, nx: s, ny: -c, id: b.id };
  }
  function prepare(buildings) {
    return buildings.map(b => {
      const a = (b.angle || 0) * RAD, base = b.base || 0;
      return { id:b.id, x:b.x, y:b.y, hw:b.w/2, hd:b.d/2, base, top:base+b.h, c:cos(a), s:sin(a), children:b.children?prepare(b.children):null, faces:b.faces };
    });
  }
  // Clip a ray against each prism in its own coordinate frame. Track the
  // nearest obstruction. Other wings with the same building id still cast shade.
  // Double-sided triangle test for the actual cornice surfaces in local ENU metres.
  function rayTri(p,u,a,b,c) {
    const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=c[0]-a[0],fy=c[1]-a[1],fz=c[2]-a[2];
    const hx=u.y*fz-u.z*fy,hy=u.z*fx-u.x*fz,hz=u.x*fy-u.y*fx;
    const det=ex*hx+ey*hy+ez*hz;
    if(abs(det)<1e-11)return Infinity;
    const x=p.x-a[0],y=p.y-a[1],z=p.z-a[2],r=(x*hx+y*hy+z*hz)/det;
    if(r< -1e-9||r>1.000000001)return Infinity;
    const qx=y*ez-z*ey,qy=z*ex-x*ez,qz=x*ey-y*ex;
    const s=(u.x*qx+u.y*qy+u.z*qz)/det;
    if(s< -1e-9||r+s>1.000000001)return Infinity;
    const t=(fx*qx+fy*qy+fz*qz)/det;
    return t>1e-6?t:Infinity;
  }
  function nearest(p, u, boxes, firstOnly) {
    let best = Infinity, hit = null;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.top <= p.z) continue;
      let lo = max(1e-6, (b.base - p.z) / u.z);
      let hi = min(best, (b.top - p.z) / u.z);
      if (lo >= hi) continue;
      const dx = p.x-b.x, dy = p.y-b.y;
      const x = dx*b.c + dy*b.s, vx = u.x*b.c + u.y*b.s;
      if (abs(vx) < 1e-12) {
        if (abs(x) >= b.hw) continue;
      } else {
        const t1 = (-b.hw-x)/vx, t2 = (b.hw-x)/vx;
        lo = max(lo, min(t1,t2)); hi = min(hi, max(t1,t2));
        if (lo >= hi) continue;
      }
      const y = -dx*b.s + dy*b.c, vy = -u.x*b.s + u.y*b.c;
      if (abs(vy) < 1e-12) {
        if (abs(y) >= b.hd) continue;
      } else {
        const t1 = (-b.hd-y)/vy, t2 = (b.hd-y)/vy;
        lo = max(lo, min(t1,t2)); hi = min(hi, max(t1,t2));
        if (lo >= hi) continue;
      }
      if(b.children){
        const child=nearest(p,u,b.children,firstOnly);
        if(!child)continue;
        if(firstOnly)return child;
        if(child.distance<best){best=child.distance;hit=child}
        continue;
      }
      if(b.faces){
        let t=Infinity;
        for(const [a,c,d,e] of b.faces){
          t=min(t,rayTri(p,u,a,c,d),rayTri(p,u,a,d,e));
          if(firstOnly&&t<Infinity)return b;
        }
        if(t>=best)continue;
        lo=t;
      }
      if (firstOnly) return b;
      best = lo; hit = b;
    }
    return hit?{id:hit.id,distance:best}:null;
  }
  function front(p,u) {
    return (p.nx ?? 0)*u.x + (p.ny ?? -1)*u.y + (p.nz ?? 0)*u.z > 1e-10;
  }
  function check(point,sun,boxes) {
    if (!(sun.z > 0)) return {lit:false,blocker:null,reason:'night'};
    if (!front(point,sun)) return {lit:false,blocker:null,reason:'back'};
    const b = nearest(point,sun,boxes,false);
    return b ? {lit:false,blocker:b.id,reason:'blocked'} : {lit:true,blocker:null,reason:'lit'};
  }
  function analyze(point,date,boxes,step = 5,lat = LAT,lon = LON) {
    if (!Number.isFinite(step) || step <= 0) throw new RangeError('采样间隔必须为正数');
    const info = day(date,lat,lon);
    const key = [date,step,lat,lon].join('/');
    let path = samples.get(key);
    if (!path) {
      path = [];
      // Include each selectable whole minute in the sampling grid, even for very brief gaps.
      path.push({t:info.sunrise,sun:position(date,info.sunrise,lat,lon)});
      for(let i=Math.floor(info.sunrise*60/step)+1;i*step<info.sunset*60;i++){
        const t=i*step/60;
        path.push({t,sun:position(date,t,lat,lon)});
      }
      path.push({t:info.sunset,sun:position(date,info.sunset,lat,lon)});
      remember(samples,key,path,16);
    }
    const lit = u => u.z>0 && front(point,u) && nearest(point,u,boxes,true) === null;
    const intervals = [];
    let start = null, prev = false, hours = 0;
    for (let i = 0; i < path.length; i++) {
      const curr = lit(path[i].sun);
      if (curr === prev) continue;
      // Refine sampled transitions to within a second. A whole sun/shade
      // interval shorter than the sampling step may still be skipped.
      let a = i ? path[i-1].t : path[i].t, b = path[i].t;
      while (b - a > 1/3600) {
        const m = (a+b)/2;
        if (lit(position(date,m,lat,lon)) === prev) a = m;
        else b = m;
      }
      const edge = (a+b)/2;
      if (curr) start = edge;
      else { intervals.push([start, edge]); hours += edge-start; start = null; }
      prev = curr;
    }
    if (start !== null) { intervals.push([start,info.sunset]); hours += info.sunset-start; }
    return { ...info, hours, intervals };
  }
  root.Solar = Object.freeze({ longitude:(d,h)=>ephemeris(d,h).longitude, position, day, windowPoint, prepare, check, analyze });
})(globalThis);
