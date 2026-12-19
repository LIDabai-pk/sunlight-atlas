'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const project = path.resolve(__dirname, '..')
const cfg = require('../project.config.json')
const root = path.resolve(project, cfg.miniprogramRoot)
const app = require(path.join(root, 'app.json'))
const entry = '/' + app.pages[0]
const source = file => fs.readFileSync(path.join(root, file), 'utf8')
assert.equal(cfg.setting.urlCheck, true)
assert.equal(entry, '/pages/index/index')
assert.match(source(entry + '.wxml'), /<web-view wx:if="\{\{src\}\}"[^>]*bind:error="onWebError"/)
assert.match(source(entry + '.wxml'), /bindtap="openSite"/)

// 模拟无浏览器全局变量的小程序环境，重复使用真实的页面代码和路由代码。
const config = { siteUrl: '' }
let page
const sandbox = vm.createContext({ Page: value => { page = value }, wx: {} })
function load(file) {
  const code = '(function(module, require){\n' + source(file) + '\n})'
  const mod = { exports: {} }
  vm.runInContext(code, sandbox, { filename: file })(mod, key => {
    if (key === '../../config') return config
    return load(path.join(path.dirname(file), key + '.js'))
  })
  return mod.exports
}
const { siteAddress, routeFromOption, sharePage } = load('routes.js')
const sites = load('sites.js')
const ids = Object.keys(sites)
assert.equal(ids.length, 48)
const siteUrl = 'https://atlas.example.cn/beijing/index.html'
const local = 'http://127.0.0.1:8179/index.html'
const api = (platform, envVersion) => ({
  getDeviceInfo: () => ({ platform }),
  getAccountInfoSync: () => ({ miniProgram: { envVersion } })
})
const dev = api('devtools', 'develop')
for (const platform of ['devtools', 'ios', 'android', 'windows']) {
  for (const env of ['develop', 'trial', 'release']) {
    const runtime = api(platform, env)
    assert.equal(siteAddress('', runtime), platform === 'devtools' && env === 'develop' ? local : '')
    assert.equal(siteAddress(siteUrl, runtime), siteUrl)
  }
}
assert.equal(siteAddress('', { getSystemInfoSync: dev.getDeviceInfo, getAccountInfoSync: dev.getAccountInfoSync }), local)
assert.equal(siteAddress('', {}), '')
assert.equal(siteAddress('', { getDeviceInfo() { throw Error('unknown platform') } }), '')
assert.equal(siteAddress('https://ATLAS.example.cn/北京/index.html'), 'https://atlas.example.cn/%E5%8C%97%E4%BA%AC/index.html')
assert.equal(siteAddress('https://atlas.example.cn/index.html'), 'https://atlas.example.cn/index.html')
for (const wrong of [
  local, undefined, null, {}, ' ', 'https://localhost/index.html', 'https://127.0.0.1/index.html',
  'https://example.cn', 'https://example.cn/', 'http://example.cn/index.html',
  'https://user@example.cn/index.html', 'https://a..cn/index.html', 'https://example.cn/%2e%2e/index.html',
  'https://example.cn/%2Findex.html', 'https://example.cn/INDEX.HTML', siteUrl + '#quick', siteUrl + '?x=1'
]) assert.equal(siteAddress(wrong, dev), '')

const cases = ids.map(id => 'site/' + id).concat([
  'quick', 'hot', 'hot/senyu?batch=new', 'hot?batch=new', 'ranking', 'ranking/haixu',
  'amount/runyuan', 'winter/haixu', 'plan/zijing', 'audit', 'audit/runyuan',
  'site/guanchen?view=garden&term=summer&stop=junUp', 'site/yunjing?view=outlook', 'site/runyuan?view=facade'
])
for (const building of ['1-7', '03-5-2', '0705-1', '5西', '一期2', '18中']) {
  cases.push('site/haixu?building=' + encodeURIComponent(building) + '&floor=11&unit=1')
}
for (const route of cases) {
  const share = sharePage(siteUrl, siteUrl + '#' + route)
  const encoded = encodeURIComponent(route)
  assert.equal(share.path, entry + '?route=' + encoded)
  assert.equal(routeFromOption(encoded), route)
  assert.equal(routeFromOption(route), route)
}
assert.equal(routeFromOption('site/haixu?building=5西&floor=2&unit=2'), 'site/haixu?building=5%E8%A5%BF&floor=2&unit=2')
assert.equal(routeFromOption('site/runyuan?url=https://other.example&floor=12&floor=15&unit=-1'), 'site/runyuan?floor=12')
assert.equal(routeFromOption('site/runyuan?building=%26url%3Dabc&view=other&stop=unknown&batch=new'), 'site/runyuan')
assert.equal(routeFromOption('quick?building=1&address=private'), 'quick')
assert.equal(routeFromOption('map?batch=new'), 'map')
assert.equal(routeFromOption(encodeURIComponent('map?batch=new')), 'map')
assert.equal(sharePage(siteUrl, siteUrl + '#map?batch=new').path, entry)
for (const invalid of [undefined, {}, '', 'constructor', '__proto__', 'plan', 'site/nope', 'site/constructor',
  'site/haixu/other', 'site/haixu?building=%ZZ', 'site/haixu#other', 'map/haixu', 'https://example.cn',
  '%2F%2Fexample.cn', 'site%252Fhaixu', 'foo'.repeat(600)]) assert.equal(routeFromOption(invalid), 'map')
for (const other of [undefined, local + '#quick', 'https://atlas.example.cn.evil.com/beijing/index.html#quick',
  siteUrl + '/index.html#quick', siteUrl + '?url=example#quick', siteUrl + '#site/nope', '#quick']) {
  assert.equal(sharePage(siteUrl, other).path, entry)
}

load(entry.slice(1) + '.js')
page.setData = state => Object.assign(page.data, state)
sandbox.wx = api('ios', 'develop')
page.onLoad({ url: siteUrl, route: 'site%2Fhaixu' })
assert.equal(page.data.src, '')
assert.match(page.data.title, /未配置/)
assert.equal(page.onShareAppMessage({ webViewUrl: siteUrl + '#quick' }).path, entry)
sandbox.wx = dev
page.openSite()
assert.equal(page.data.src, local + '#site/haixu')
page.onWebError()
assert.equal(page.data.src, '')
assert.match(page.data.message, /本机预览/)
page.openSite()
assert.equal(page.data.src, local + '#site/haixu')
config.siteUrl = siteUrl
sandbox.wx = api('android', 'release')
page.onLoad()
assert.equal(page.data.src, siteUrl + '#map')
const share = page.onShareAppMessage({ webViewUrl: siteUrl + '#site/guanchen?view=garden' })
assert.ok(share.title.includes(sites.guanchen))
assert.equal(share.path, entry + '?route=site%2Fguanchen%3Fview%3Dgarden')
page.onWebError()
assert.equal(page.data.src, '')
assert.match(page.data.message, /网络/)
assert.equal(page.onShareAppMessage({ webViewUrl: siteUrl + '#site/guanchen' }).path, entry)
page.openSite()
assert.equal(page.data.src, siteUrl + '#map')
assert.equal(page.data.message, '')
assert.equal(page.onShareAppMessage().path, entry)
console.log('PASS', { sites: ids.length, shareRoundTrips: cases.length, environments: 12, errorRetry: true })
