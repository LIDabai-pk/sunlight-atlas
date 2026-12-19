'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const Q = require('../src/quick-sun.js');
const winter = [116.4, 39.9, '2026-12-22'], summer = [116.4, 39.9, '2026-06-21'];
const near = (x, y, eps = 1e-8) => assert(Math.abs(x - y) < eps, x + ' ≠ ' + y);
const at = m => Q.sun(...winter, m);
const home = {x: 10, y: 20, w: 40, d: 12, h: 54, a: 0};
const wall = (side, ratio = 0.5, z = 1.5) => Q.window(home, side, ratio, z);
const south = wall('S');
for (const [side, x, y, nx, ny] of [
  ['S', 0, 26, 0, 1], ['N', 0, 14, 0, -1], ['E', 30, 17, 1, 0], ['W', -10, 17, -1, 0]
]) {
  const p = wall(side, .25);
  for (const [k, v] of Object.entries({x, y, nx, ny, z: 1.5})) near(p[k], v);
  const r = Q.window({...home, a: 90}, side, .25, 1.5);
  near(r.x, home.x - (y - home.y)); near(r.y, home.y + (x - home.x));
  near(r.nx, -ny); near(r.ny, nx);
}
assert.throws(() => wall('other'), /窗面/);
assert.throws(() => Q.sun(116.4, 39.9, '2026-02-29', 720), /日期/);
const noon = at(732);
near(noon.alt, 26.66, .02); near(noon.az, 179.79, .02);
near(Math.hypot(noon.x, noon.y, noon.z), 1);
assert(noon.y > .89 && at(540).x > 0 && at(900).x < 0);
assert(Q.sun(117.1, 39.9, winter[2], 732).az > noon.az);
assert(Q.sun(116.4, 40.9, winter[2], 732).alt < noon.alt);
assert(Q.sun(...summer, 732).alt > 73);
assert.equal(Q.trace(south, at(0)).state, 'night');
assert.equal(Q.trace(wall('N'), noon).state, 'back');
assert.equal(Q.trace(wall('E'), at(540)).state, 'lit');
assert.equal(Q.trace(wall('W'), at(540)).state, 'back');

// 从窗到对面楼墙净距 40 m。向南的射线在墙面处恰好升高 20 m。
const front = {x: 10, y: 71, w: 30, d: 10, h: 30, a: 0};
const far = {...front, y: 105, h: 80};
const ray = {x: 0, y: 1, z: .5};
assert.equal(Q.trace(wall('S', .5, 10.001), ray, [front]).state, 'lit');
assert.equal(Q.trace(wall('S', .5, 9.999), ray, [front]).state, 'blocked');
assert.equal(Q.trace(south, ray, [far, front]).blocker, front);
assert.equal(Q.trace(south, ray, [{...front, y: 0}]).state, 'lit');
assert.equal(Q.trace(south, ray, [{...front, x: 20, a: 90}]).state, 'lit');
const rotate = (x, y) => [x*.8 - y*.6, x*.6 + y*.8];
const p = Q.window({...home, x: 60000, y: -32000, a: Math.atan2(.6, .8)*180/Math.PI}, 'S', .5, 1.5);
const [dx, dy] = rotate(0, 51);
const angled = {...front, x: 60000 + dx, y: -32000 + dy, a: Math.atan2(.6, .8)*180/Math.PI};
assert.equal(Q.trace(p, {x: -.6, y: .8, z: .5}, [angled]).blocker, angled);

const clear = Q.day(...winter, south), shaded = Q.day(...winter, south, [front]);
near(clear.rise, 453, 1); near(clear.set, 1013, 1); near(clear.minutes, 550, 1);
assert.equal(clear.intervals.length, 1); assert.equal(shaded.intervals.length, 2);
assert(shaded.minutes < clear.minutes);
assert.equal(Q.day(...winter, wall('S', .5, 31), [front]).minutes, clear.minutes);
assert.equal(Q.day(...winter, wall('N')).minutes, 0);
assert.equal(Q.day(...summer, wall('N')).intervals.length, 2);
for (const [date, point, boxes] of [
  [winter, south, [front]], [winter, wall('E'), []], [summer, wall('N'), []],
  [summer, p, [angled]], [winter, south, [{...front, a: 24}, far]]
]) {
  const {intervals, minutes, rise, set} = Q.day(...date, point, boxes);
  near(minutes, intervals.reduce((sum, [a,b]) => sum+b-a, 0));
  let last = rise;
  for (const [a,b] of intervals) {
    assert(last <= a && a < b && b <= set);
    for (const [edge, inside] of [[a, .02], [b, -.02]]) {
      assert.equal(Q.trace(point, Q.sun(...date, edge + inside), boxes).state, 'lit');
      assert.notEqual(Q.trace(point, Q.sun(...date, edge - inside), boxes).state, 'lit');
    }
    last = b;
  }
  for (let minute = 0; minute < 1440; minute++) {
    const lit = Q.trace(point, Q.sun(...date, minute), boxes).state === 'lit';
    assert.equal(lit, intervals.some(([a,b]) => a <= minute && minute < b));
  }
}

// 以浏览器的内联方式再运行一次，验证无需 require 且不会改动外层引擎。
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const browser = {Math, Solar: 'unchanged', PROJECT: 'unchanged'};
const src = read('../src/quick-sun.js').replace('/* QUICK_SOLAR_SOURCE */',
  () => read('../../北京新房日照沙盘/src/solar.js'));
vm.runInNewContext(src + '\nthis.Q = QuickSun;', browser);
assert.equal(browser.Solar, 'unchanged'); assert.equal(browser.PROJECT, 'unchanged');
assert.deepEqual(JSON.parse(JSON.stringify(browser.Q.day(...winter, south, [front]))), shaded);
console.log('快速白模通过窗面、太阳方向、旋转遮挡、全天直射时段和浏览器内联测试。');
