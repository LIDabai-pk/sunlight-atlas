'use strict';
// 地图、数据核查及各盘「模型说明」共用同一份提示。
const author='泪光雨';
const text=`本项目因个人兴趣开发，数据与效果仅供参考；${author}建议您，购房有风险，入场需谨慎`;
const meta=`<meta name="author" content="${author}">`;
const footer=`<footer class="project-notice">${text}</footer>`;
module.exports={text,meta,footer};
