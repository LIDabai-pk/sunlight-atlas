# 北京新房日照沙盘 · 微信小程序完整版

本版对应 2026 年 12 月 19 日的北京 48 盘网站。小程序用微信 web-view 打开同一套沙盘，模型、日照算法与网页保持一致。正式 AppID 和业务域名留待配置，尚未上传或提交审核。

**从 GitHub 获取源码时**，请先在仓库根目录依次执行 `npm install` 和 `node build.cjs wechat`，再进入「微信小程序完整版」目录运行下方命令。已经下载完整微信部署包的用户可直接预览。

如需访客统计，生成微信版后在本目录运行 `node analytics/package.cjs`，再按[部署与查看访客](analytics/免费部署与查看访客.md)配置独立统计版。默认网站保持不变。

## 在电脑上看效果

1. 把完整工程解压到独立目录。Windows 双击 [启动本地预览.cmd](启动本地预览.cmd)，保持命令窗口打开。脚本使用系统 Node.js 或已安装的 Codex 运行环境。也可以在工程根目录用 Node.js 22.12 或更高版本运行下面的命令，无需安装依赖。
2. 打开 [地图](http://127.0.0.1:8179/index.html#map)，再试 [观宸夏季漫游](http://127.0.0.1:8179/index.html#site/guanchen?view=garden&term=summer&stop=xing)、[丽金府冬至逐户](http://127.0.0.1:8179/index.html#winter/lijin) 或 [北京选点测日照](http://127.0.0.1:8179/index.html#quick)。请通过本地网址看效果，直接双击 HTML 会受到本地文件读取限制。
3. 微信开发者工具导入含 *project.config.json* 的根目录。当前 touristappid 仅作占位，工具若限制游客模式的 web-view，请使用有该能力的小程序 AppID。仅本机开发调试时，在「详情 → 本地设置」临时勾选不校验合法域名及 web-view 业务域名。真机预览和上传前恢复校验。
4. 预览结束后在命令窗口按 Ctrl+C。服务只监听本机回环地址。手机、体验版和正式版遇到空配置会显示配置提示。

~~~powershell
node scripts/serve.cjs
~~~

没有开发环境时可先查看 [地图](预览/map-390.jpg)、[三维楼栋](预览/guanchen-winter.jpg)、[丽金府园林](预览/lijin-garden.jpg)、[观宸窗景](预览/guanchen-outlook.jpg) 和 [冬至逐户](预览/winter.jpg)。截图来自手机尺寸的 Chromium 网页，不含微信顶部导航条。

## 有域名后接入

1. 使用具备 web-view 和业务域名配置能力的非个人主体小程序，准备真实 AppID、完成所需备案的 HTTPS 站点和有效证书。以微信后台实际开放权限为准。
2. 将「北京48盘-微信网站部署包.zip」解压到同一网站目录。也可根据 release.json 中的 files 清单从 web/ 复制当前版本的文件。根目录的 index.html、其他 HTML 子页面和 assets/ 必须一起部署，保持相对位置。勿上传整份工程、原始资料或历史文件。该静态网站可同时作为手机网页和小程序使用。
3. 在微信公众平台配置对应的 **业务域名**，按后台提示在指定位置放置平台校验文件，完成域名校验。确认每个 HTML 子页面可由同源网页嵌入。站点需保留 URL 中的路径、查询参数和井号后的路由，避免跳转至其他域名。
4. 把 [project.config.json](project.config.json) 的 appid 改为小程序真实 AppID，把 [miniprogram/config.js](miniprogram/config.js) 的 siteUrl 设为正式入口完整 HTTPS 地址，末尾包含 /index.html。可手动修改，也可把下面示例中的两个值替换后运行。只需 AppID，切勿把 AppSecret 放入客户端。
5. 用微信开发者工具重新导入工程根目录，确认域名校验已开启。先用 iOS 和 Android 真机验收，再按微信后台要求提交。第二条命令仅检查本地配置、文件和数据，无法代替微信平台验证。

~~~powershell
node scripts/configure.cjs https://sun.example.cn/atlas/index.html wx0123456789abcdef
node scripts/check-release.cjs --production
~~~

### 部署与性能

- 小程序上传目录为 miniprogram/，10 个源文件合计约 8.4 KiB。网站独立托管，454 个文件解压后约 60.49 MiB。需要联网。入口和主路网在本地 gzip 测试中合计约 396 KiB，不含请求头与其他操作。
- 手机拖动地图时复用标签位置，松手后重新排版。在小屏设备上触摸旋转三维沙盘时，画面会暂时降低分辨率，松手或停顿约 240 毫秒后恢复原清晰度。日照计算、楼体尺寸与窗点保持不变。
- 网站的 HTML、CSS、JS、JSON、BIN、GLB 建议开启 gzip 或 Brotli。服务器需正确返回 JS、CSS 和 WebP 类型，支持二进制路网及 GLB，不要把不存在的文件重写成首页。子页面依赖同源 iframe，避免设置阻止同源嵌入的响应头。可参考 [Nginx 片段](nginx.example.conf) 并结合现有站点配置。
- index.html 建议每次访问时检查更新。更新资源时先传静态文件，最后替换入口，在旧会话结束前保留其依赖资源。入口域名稳定时，网页端和小程序可同步使用更新后的沙盘。涉及楼盘清单或入口变更时同步更新小程序并按平台要求提审。
- 334 张配图全部保留。压缩 46 张楼位底图及 39 张核查资料，保留像素宽高和标定关系，图片合计从 57.35 MiB 降至 36.50 MiB。底图及核查大图按用途加载。大图放大后可能略有压缩痕迹，原始资料保留在原项目中。
- 三维模型保留原精度。通用楼盘复用相同版本的渲染代码和样式。观宸水院改为直接加载原始 GLB。切换楼盘时释放前一个三维画布。设备缺少 WebGL 支持时按原站逻辑回退为平面日照模拟，弱网时观宸水院单独加载失败会沿用简化亭廊。

## 验收范围

| 功能 | 检查内容 |
|---|---|
| 地图和榜单 | 地图展示全部 48 盘，旧版地图分享链接也打开完整地图。热门楼盘页保留 30 盘的批次筛选，支持搜索和查看套数与金额榜 |
| 项目提示 | 地图下方、各楼盘的「模型说明」末尾及数据核查页面底部显示同一条购房风险提示 |
| 三维沙盘 | 所有 48 盘在移动端浏览器实际出图。原网页和本版逐盘对比默认楼栋、楼层、户位、日期、日照时长及直射区间，结果一致 |
| 日照及漫游 | 日期、时刻、立面、窗景、园林、观宸两处会所。观宸一期 7 号楼 9 层西中户在 2026 年 12 月 22 日的模拟直射为 4 小时 51 分 |
| 冬至逐户及图纸 | 与网站一致，46 盘共 35,265 个户位支持逐户对照，46 盘含楼位校核。观宸与中建云境使用各自的三维沙盘 |
| 专项工具 | 北京选点测日照、资料核查、筛选后反查楼层和户位 |
| 微信适配 | 截图在微信内显示可长按的图片，CSV 改为预览和复制内容，外部资料提供复制链接。普通浏览器保留下载与外链 |
| 分享 | 根据微信返回的本站网页路由恢复页面，支持路由已包含的户位或漫游参数。手动调整的视角、日期和播放进度未全部写入路由，无法保证恢复每个操作 |
| 失败恢复 | 已模拟网络出错后重试、未配置域名、外站分享拦截和子目录部署 |

本机已做 WXML/WXSS 编译、路由测试和 Chromium 移动端模拟。浏览器模拟使用软件 WebGL 与模拟剪贴板。正式上线前请用实际业务域名和真机再检查触控、切换楼盘后的帧率、分享返回、图片保存、复制权限及弱网恢复。日照结果为模型估算。发布前请核实素材授权、地图与署名、备案、类目及隐私披露。当前工程未接入广告。

## 复测和更新

一般使用只需要现有 web/ 与 miniprogram/。若需重新构建，请把本工程和上游「八盘地图」目录并排放置。构建脚本读取「八盘地图/网站版」和「八盘地图/work/runtime/size.json」，按本次 48 盘结构校验，并同步 miniprogram/sites.js。调整上游模板、数量或数据时，需要一并更新对应的校验与回归用例。请保持原始上游目录不变，避免直接修改自动生成的文件。

基础检查无需额外安装包。浏览器复测和打包、重建可按 package.json 安装依赖，使用本机 Chrome 或 Edge，其他路径可设置环境变量 BROWSER_EXE。重新打包将在上一级目录生成或替换同名 ZIP。打包仅收录 release.json 列出的网页资源。

~~~powershell
node scripts/check-mini.cjs
node scripts/check-release.cjs

npm install
node scripts/check-deploy.cjs
node scripts/check-web.cjs --shots=预览
node scripts/check-sites.cjs
~~~

有配套上游源码时可重新生成并与原站对比。

~~~powershell
node scripts/build.cjs
node scripts/check-sites.cjs --compare=../八盘地图/网站版
node scripts/package.cjs
~~~

微信配置可参考 [web-view 组件文档](https://developers.weixin.qq.com/miniprogram/dev/component/web-view.html) 和 [业务域名说明](https://developers.weixin.qq.com/miniprogram/dev/framework/ability/domain.html)。
