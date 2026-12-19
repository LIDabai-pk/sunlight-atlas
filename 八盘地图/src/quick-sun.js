// 分钟使用北京时间，角度为度。地图坐标为东、南、上，原沙盘的太阳引擎为东、北、上。
const QuickSun = (() => {
  'use strict';
  const PROJECT = {axis: 0, utc: 8};
  const engine = {};
  // 注入共享引擎时让它注册在私有对象，避免覆盖页面上的其他沙盘。
  ((globalThis) => {
    /* QUICK_SOLAR_SOURCE */
  })(engine);
  if (!engine.Solar && typeof module !== 'undefined' && module.exports) {
    const file = require.resolve('../../北京新房日照沙盘/src/solar.js');
    require('node:vm').runInNewContext(require('node:fs').readFileSync(file, 'utf8'),
      {PROJECT, Math, globalThis: engine}, {filename: file});
  }
  const {Solar} = engine;

  function sun(lon, lat, date, minutes) {
    const s = Solar.position(date, minutes / 60, lat, lon);
    return {x: s.east, y: -s.north, z: s.z, alt: s.altitude, az: s.azimuth};
  }

  // 南北两面的比例从局部西到东，东西两面从局部北到南。
  function windowPoint(box, side, ratio, height) {
    const a = (box.a ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const nx = side === 'E' ? 1 : side === 'W' ? -1 : 0;
    const ny = side === 'S' ? 1 : side === 'N' ? -1 : 0;
    if (!nx && !ny) throw new RangeError('窗面应为 S、N、E 或 W');
    const u = box.w * (nx ? nx / 2 : ratio - 0.5);
    const v = box.d * (ny ? ny / 2 : ratio - 0.5);
    return {x: box.x + c*u - s*v, y: box.y + s*u + c*v, z: height,
      nx: c*nx - s*ny, ny: s*nx + c*ny};
  }

  const toPoint = p => ({x: p.x, y: -p.y, z: p.z, nx: p.nx, ny: -p.ny});
  // 只传入邻楼。用原对象作标识，重名、未编号的楼也能在白模中准确高亮。
  const prepare = boxes => Solar.prepare(boxes.map(b => ({
    id: b, x: b.x, y: -b.y, w: b.w, d: b.d, h: b.h, angle: -(b.a ?? 0)
  })));

  function trace(point, direction, boxes = []) {
    const ray = {x: direction.x, y: -direction.y, z: direction.z};
    const result = Solar.check(toPoint(point), ray, prepare(boxes));
    return {state: result.reason, blocker: result.blocker};
  }

  function day(lon, lat, date, point, boxes = []) {
    // 日出、日落含折射与太阳半径。直射按太阳几何中心高于地平线计算。
    const d = Solar.analyze(toPoint(point), date, prepare(boxes), 1, lat, lon);
    return {minutes: d.hours * 60, rise: d.sunrise * 60, set: d.sunset * 60,
      intervals: Array.from(d.intervals, ([a, b]) => [a * 60, b * 60])};
  }
  return Object.freeze({sun, window: windowPoint, trace, day});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = QuickSun;
