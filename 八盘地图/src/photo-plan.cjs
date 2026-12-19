'use strict';
// For oblique views the image stays in a separate pane and is never assigned a metric scale.
const fs=require('fs'),path=require('path');
module.exports=(it,c,prev)=>{
 const image='data:image/jpeg;base64,'+fs.readFileSync(path.join(prev,'data',it.id,it.reference)).toString('base64');
 const markup='<h2>对照楼号鸟瞰图</h2><p class="key">图像带有透视变形，仅供辨认楼号和相邻关系。测距仅指估算模型的尺寸。</p><button id="seePhoto" title="放大查看楼号" style="border:0;padding:0"><img style="display:block;width:100%" alt="楼号鸟瞰参考" src="'+image+'"></button><dialog id="bigPhoto" style="padding:8px;border:0;max-width:96vw"><button style="display:block;margin:0 0 6px auto" onclick="this.parentNode.close()">关闭大图</button></dialog>';
 return fs.readFileSync(path.join(prev,'src/alignment.html'),'utf8')
  .replaceAll('@@PROJECT@@',it.name).replaceAll('@@STEM@@',it.stem).replace('/* SITE */',()=>JSON.stringify(c).replaceAll('<','\\u003c'))
  .replace('<label>底图<input type="range" min="0" max="100" value="67" id="opacity"></label>','<strong style="font-size:13px;color:#a34f1a">估算楼位 · 无正射底图</strong>')
  .replace('楼位叠图','楼位示意').replace('<h2>对照图纸</h2>',()=>markup).replace('测距</button>','估算距离</button>')
  .replace(",pic=new Image(),{origin:[u,v],pxPerMeter:k}=C.overlay;",";")
  .replace("if(!w||!pic.naturalWidth)return;","if(!w)return;")
  .replace(/const \[a,b\]=P\(0,0\),q=scale\/k;[^\n]*\n\s*g.globalAlpha=.*?g.globalAlpha=1;/,'')
  .replace("['marks','opacity','shape']","['marks','shape']")
  .replace(/\$\('origin'\).textContent=.*?;/,"$('origin').textContent='楼位据鸟瞰和沙盘估排。';")
  .replace("pic.onload=resize;pic.src='@@IMG@@';","resize();$('seePhoto').onclick=()=>{let im=$('bigPhoto').querySelector('img');if(!im){im=$('seePhoto').firstChild.cloneNode();im.style.cssText='max-width:90vw;max-height:82vh;display:block;object-fit:contain';$('bigPhoto').append(im)}$('bigPhoto').showModal()};");
};
