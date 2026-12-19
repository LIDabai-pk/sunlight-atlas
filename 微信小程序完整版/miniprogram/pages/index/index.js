const config = require('../../config')
const { siteAddress, routeFromOption, sharePage, preview } = require('../../routes')

Page({
  data: { src: '', title: '', message: '' },

  onLoad(options) {
    this.routeHash = routeFromOption(options && options.route)
    this.openSite()
  },

  openSite() {
    this.base = siteAddress(config.siteUrl, wx)
    if (!this.base) {
      this.setData({
        src: '',
        title: config.siteUrl ? '沙盘地址有误' : '尚未配置沙盘网址',
        message: '请联系管理员配置已通过微信业务域名校验的 HTTPS 网址，地址需以 /index.html 结尾。'
      })
      return
    }
    this.setData({ src: this.base + '#' + this.routeHash, title: '', message: '' })
  },

  onWebError() {
    if (!this.data.src) return
    // 先通过 wx:if 移除覆盖整个页面的 web-view，才能点击重试。
    this.setData({
      src: '',
      title: '暂时无法打开沙盘',
      message: this.base === preview
        ? '请确认本机预览服务已启动，并在开发者工具的本地设置中临时关闭域名校验。'
        : '请检查网络连接后重试。若仍无法打开，请联系管理员检查网站和业务域名配置。'
    })
  },

  onShareAppMessage(options) {
    return sharePage(this.data.src && this.base, options && options.webViewUrl)
  }
})
