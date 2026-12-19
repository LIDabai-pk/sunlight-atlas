const sites = require('./sites')
const preview = 'http://127.0.0.1:8179/index.html'
const entry = '/pages/index/index'
const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

// 小程序逻辑层没有浏览器 URL 对象。站点只读本地配置，不接受启动参数传入地址。
function siteAddress(configured, api) {
  if (configured === '') {
    try {
      const device = api.getDeviceInfo ? api.getDeviceInfo() : api.getSystemInfoSync()
      if (device.platform === 'devtools' && api.getAccountInfoSync().miniProgram.envVersion === 'develop') {
        return preview
      }
    } catch (_) {
      // 无法确定运行环境时不连接本机。
    }
    return ''
  }
  if (typeof configured !== 'string') return ''
  const match = /^https:\/\/([a-zA-Z0-9.-]+)((?:\/[^/?#\s\\]+)*)\/index\.html$/.exec(configured)
  if (!match || match[1].length > 253) return ''
  const labels = match[1].toLowerCase().split('.')
  if (labels.length < 2 || !/^[a-z]/.test(labels[labels.length - 1])) return ''
  if (!labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return ''
  try {
    const parts = match[2].split('/').slice(1).map(part => decodeURIComponent(part))
    if (parts.some(part => !part || part === '.' || part === '..' || /[\\/?#\x00-\x1f]/.test(part))) return ''
    return 'https://' + labels.join('.') + '/' + parts.map(encodeURIComponent).concat('index.html').join('/')
  } catch (_) {
    return ''
  }
}

const titles = {
  map: '北京新房日照沙盘', quick: '北京选点测日照', hot: '北京热门楼盘',
  ranking: '套数前十', amount: '金额前十', winter: '冬至逐户日照对照',
  site: '日照沙盘', plan: '楼位校核', audit: '楼盘基础数据核查'
}
const siteFields = {
  view: /^(garden|outlook|facade)$/,
  term: /^(summer|winter)$/,
  stop: /^(south|lounge|east|aerial|home|xing|jun|xingUp|junUp)$/,
  building: /^[a-zA-Z0-9_\u4e00-\u9fff-]{1,40}$/,
  floor: /^[1-9]\d{0,2}$/,
  unit: /^[1-9]\d{0,2}$/
}
const batchFields = { batch: /^new$/ }

// 解开小程序分享参数的外层编码。楼栋名称的内层编码由查询参数单独处理。
function routeFromOption(value) {
  if (typeof value !== 'string' || value.length > 1536) return 'map'
  try {
    const route = /[/?]/.test(value) ? value : decodeURIComponent(value)
    const match = /^([a-z]+)(?:\/([a-z0-9]+))?(?:\?([^?#]*))?$/.exec(route)
    if (!match) return 'map'
    const [, mode, id, query] = match
    if (!owns(titles, mode) || (id && !owns(sites, id))) return 'map'
    if ((mode === 'site' || mode === 'plan') && !id) return 'map'
    if ((mode === 'map' || mode === 'quick') && id) return 'map'
    // 旧版地图分享链接统一打开完整地图，批次只用于热门楼盘页。
    const allowed = mode === 'site' ? siteFields : mode === 'hot' ? batchFields : {}
    const fields = {}
    for (const pair of (query || '').split('&')) {
      const key = pair.split('=')[0]
      if (!owns(allowed, key) || owns(fields, key)) continue
      const text = decodeURIComponent(pair.slice(key.length + 1))
      if (allowed[key].test(text)) fields[key] = encodeURIComponent(text)
    }
    const params = Object.keys(fields).map(key => key + '=' + fields[key])
    return mode + (id ? '/' + id : '') + (params.length ? '?' + params.join('&') : '')
  } catch (_) {
    return 'map'
  }
}

function sharePage(base, webViewUrl) {
  const prefix = base + '#'
  const route = base && typeof webViewUrl === 'string' && webViewUrl.indexOf(prefix) === 0
    ? routeFromOption(webViewUrl.slice(prefix.length)) : 'map'
  const [mode, id] = route.split('?')[0].split('/')
  return {
    title: (id ? sites[id] + ' · ' : '') + titles[mode],
    path: route === 'map' ? entry : entry + '?route=' + encodeURIComponent(route)
  }
}

module.exports = { siteAddress, routeFromOption, sharePage, preview }
