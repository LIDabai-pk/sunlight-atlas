'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const release = require('../release.json');
const stats = require('../image-stats.json');
const routes = require('../miniprogram/routes');
const config = require('../miniprogram/config');
const app = require('../project.config.json');
const names = require('../miniprogram/sites');
const root = path.join(__dirname,'..','web');
const read = f => fs.readFileSync(path.join(root,f));
const index = read('index.html').toString();
const links = JSON.parse(index.match(/id="packed"[^>]*>([^<]+)/)[1]);
const sites = JSON.parse(index.match(/const sites=(.+?), q=id=>/)[1]);
const keys = Object.keys(release.files);
const refs = new Set(['index.html',...Object.values(links)]);
let total = 0;
for (const f of keys) {
  assert.match(f,/^(?:assets\/)?[\w-]+\.\w+$/);
  const bytes = read(f);
  total+=bytes.length;
  assert.equal(bytes.length,release.files[f],f);
  if (/\.(html|css|js|bin|json|glb)$/.test(f) && f!=='index.html') {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0,16);
    assert.ok(f.includes('-'+hash+'.'),'校验未通过 '+f);
  }
  if (/\.(?:html|js|css)$/.test(f)) {
    const text = bytes.toString();
    for (const rel of text.match(/assets\/[\w-]+\.\w+/g)||[]) refs.add(rel);
    if (f.endsWith('.js')) new vm.Script(text,{filename:f});
    for (const match of text.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1],{filename:f});
    assert.ok(!/__ATLAS_|THREE_RUNTIME|\.srcdoc=|new DecompressionStream/.test(text),'残留网页占位符 '+f);
  }
}
assert.equal(total,release.bytes);
assert.deepEqual([...refs].sort(),keys.sort());
assert.equal(keys.filter(f=>/\.(?:webp|png|jpeg|jpg)$/.test(f)).length,stats.count);
assert.equal(sites.length,48);
assert.equal(sites.filter(s=>s.stem).length,46);
assert.equal(sites.filter(s=>s.hotRank).length,30);
assert.deepEqual(Object.fromEntries(sites.map(s=>[s.id,s.name])),names);
assert.doesNotMatch(index,/id="(?:newPins|allPins)"|class="layerSwitch"/);
const notice = index.match(/<footer class="project-notice">([\s\S]+?)<\/footer>/)?.[1].replace(/<[^>]*>/g,'');
assert.ok(notice && notice.includes('购房有风险'));
assert.equal(read(links.audit).toString().split(notice).length,2,'数据核查应有一条项目提示');
for (const {id,stem} of sites) {
  const page = read(links['site-'+id]).toString();
  // 通用沙盘的模型说明在共享脚本中，独立沙盘的说明在页面内。
  const script = page.match(/<script src="(assets\/scene-[\da-f]+\.js)"/)?.[1];
  const source = script ? page+read(script).toString() : page;
  assert.equal(source.split(notice).length,2,id+' 的项目提示缺失或重复');
  assert.ok(page.includes('content="site-'+id+'"') && page.includes(links.three));
  assert.ok(links['thumb-'+id]);
  if (stem) assert.ok(links['plan-'+id]);
}
const rows = JSON.parse(read(links.winter).toString().split('const data=')[1].split(',q=id=>')[0]);
assert.equal(rows.length,46);
const count = rows.reduce((n,s)=>n+s.rows.length,0);
assert.equal(count,35265);
assert.equal(app.miniprogramRoot,'miniprogram/');
if (config.siteUrl || process.argv.includes('--production')) {
  assert.ok(config.siteUrl && routes.siteAddress(config.siteUrl),'尚未配置正确的 HTTPS 网站地址');
  assert.match(app.appid,/^wx[0-9a-f]{16}$/i,'请配置真实 AppID');
}
console.log('PASS 发布文件、脚本和楼盘清单',{files:keys.length,sites:sites.length,winter:rows.length,rows:count,bytes:total});
