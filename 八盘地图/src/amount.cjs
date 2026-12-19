'use strict';
const assert=require('node:assert/strict');
const url='https://m.fang.com/news/bj/03_55296101.html';
const image='https://fcqimg.soufunimg.com/open/2026_12/07/article/7fbfd753-4f60-4f67-9862-4adfdbe67683.png';
// 中指研究院 · 商品住宅项目表。金额存为千万元，避免以单价或套数反算。
const rows=[
 ['runyuan','北京润园','顺义',682,275,'1010202483'],
 ['zijing','紫京宸园','朝阳',575,372,'1010203671'],
 ['jiuyuan','中建·运河玖院','通州',516,546,'1010203563'],
 ['jinghua','中海·京华玖序','西城',485,134,'1010196009'],
 ['haixu','北京城建·龙樾海序','昌平',460,882,'1010203853'],
 ['yuhai','瑜海澐颂','海淀',458,352,'1010204083'],
 ['park','国贤府 PARK','昌平',437,725,'1010203855'],
 ['zhenyun','华润·臻澐','海淀',417,197,'1010202337'],
 ['haiyan','建发·海晏','海淀',396,134,'1010202339'],
 ['jingxu','北京城建·龙樾璟序','石景山',382,738,'1010204685']
];
const records=rows.map(([id,name,district,tenths,deals,code],i)=>({id,name,district,code,stem:name.replace(/[ ·]/g,''),amountRank:i+1,amount:(tenths/10).toFixed(1),deals,src:'https://newhouse.fang.com/loupan/'+code+'.htm'}));
const total=rows.reduce((s,r)=>s+r[3],0);
const report=require('../refs/amount/summary.json');
assert.equal(new Set(records.map(a=>a.id)).size,10);
assert(rows.every((a,i)=>!i||a[3]<rows[i-1][3]));
assert.equal(total,4808);assert.equal(report.total,total/10);
assert.equal(report.period,'2026年1月1日-11月30日');assert.equal(report.url,url);assert.equal(report.image,image);
const summary='中指研究院按 2026 年 1 月 1 日至 11 月 30 日在北京备案的商品住宅统计，不含保障房。前十合计 480.8 亿元。榜单于 12 月 7 日发布，尚未覆盖 12 月。各项目金额与同期套数均按原表录入。';
module.exports={records,summary,url,image};
