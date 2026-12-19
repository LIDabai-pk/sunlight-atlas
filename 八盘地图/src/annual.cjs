'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'../refs/annual'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'');
const keys=['haixu','guanxi','park','jingxu','jiushu','hejing','jiuyuan','jiatang','xinghuan','fangcheng'];
const districts='东城 西城 朝阳 海淀 丰台 石景山 门头沟 房山 通州 顺义 昌平 大兴 怀柔 平谷 密云 延庆'.split(' ');
const year='https://m.fang.com/xf/bj_top/hotsale.html?year=2026&istext=1&datetype=year';
// 只分发榜单字段，原网页及其第三方脚本留在本地。
const snapshot=require('../refs/annual/ranking.json');
function extract(name){
 const obj=snapshot[name];
 assert.equal(obj.city,'北京');assert.equal(obj.period,'2026年');
 const rows=obj.rows.map(({position,name:n,sales,code},i)=>{
  assert.equal(position,i+1);assert(Number.isInteger(sales)&&sales>=0&&/^\d+$/.test(code));
  return {code,name:n,district:name,sales,position}
 });
 assert.equal(rows.length,Math.min(obj.count,7));assert(rows.every((v,i)=>!i||rows[i-1].sales>=v.sales));
 return {name,count:obj.count,rows}
}
const city=extract('全部区域'),parts=districts.map(extract);
assert.equal(parts.reduce((s,v)=>s+v.count,0),city.count);
const ranks=parts.flatMap(d=>d.rows).sort((a,b)=>b.sales-a.sales);
assert.equal(new Set(ranks.map(r=>r.code)).size,ranks.length);
assert(city.rows.every((d,i)=>ranks[i].code===d.code&&ranks[i].sales===d.sales));
assert(parts.every(d=>d.count<=d.rows.length||d.rows.at(-1).sales<ranks[9].sales));
assert(ranks[9].sales>ranks[10].sales);
const records=ranks.slice(0,10).map((r,i)=>{
 const detail=read(r.code+'.txt').trim(),m=detail.match(/更新时间：(\S+) 取证套数 (\d+) 套 已网签套数 (\d+) 套/);
 assert(m&&detail.includes('/'+r.code+'.htm'));
 const name=r.name.replace('国贤府PARK','国贤府 PARK'),src=detail.split(/\r?\n/)[0];
 return {...r,id:keys[i],name,stem:name.replace(/[ ·]/g,''),rank:i+1,permits:+m[2],permitDate:m[1],src,
  rankUrl:year.replace('?year=', '?district='+encodeURIComponent(r.district)+'&year=')}
});
assert.deepEqual(records.map(a=>a.code),['1010203853','1010204861','1010203855','1010204685','1010204017','1010204439','1010203563','1010204089','1010203981','1010204069']);
const summary='房天下 2026 年年内网签套数，12 月 18 日查阅，年末数据仍会变化。全市公开页列出前七名，按北京 16 区同周期榜单合并去重后排序，前七名逐项吻合。各区标示项目数合计 '+city.count+'，与全市一致。未列全的各区中，末位公开项目最高为 '+Math.max(...parts.filter(d=>d.count>d.rows.length).map(d=>d.rows.at(-1).sales))+' 套，低于第十名的 '+records[9].sales+' 套。';
module.exports={records,year,summary,parts,cutoff:ranks[10]};
