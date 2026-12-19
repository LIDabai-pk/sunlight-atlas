const fs=require('fs'),path=require('path');
const prev=path.resolve(__dirname,'../../北京新房日照沙盘');
const five=require(path.join(prev,'build.cjs')).list;
const extra=[
 ['haixu','龙樾海序',116.3676,40.0564,'1010203853','实体沙盘实拍、住宅效果图','参考实体沙盘上的高低屋冠和分段竖框。楼栋效果图显示浅暖灰石材、金属挑边、蓝灰窗和深色凹槽，顶部采用分段的铜色竖格栅。',[2,4,16]],
 ['guanxi','观玺',116.3706,40.0567,'1010204861','住宅效果图、入口展示实拍','参考楼栋正立面和单元门设计。铜色屋檐中间微凹、两端上扬，浅色竖框分隔深色窗带，内侧加竖向栏杆。实拍仅用于对照入口的材质色调。',[9,8,27]],
 ['park','国贤府 PARK',116.4484,40.0673,'1010203855','住宅效果图、展示区实拍','参考单元门两侧的外挑楼板、密排栏杆与浅银灰竖向包边。实拍主要是展示区，只用于对照石材和金属的色调。',[7,11,15]],
 ['jingxu','龙樾璟序',116.23618,39.893585,'1010204685','住宅效果图','参考正背立面和转角细节。用深灰窗间墙、暖金竖框、圆角十字节点和水平叠檐还原设计特征，北侧楼梯间做浅色通高包边。',[8,14,11,13]],
 ['jiushu','九树满和',116.6499,39.8834,'1010204017','住宅效果图','南面大面积灰蓝玻璃配细直窗棂，浅石材竖框贯通多层。北侧以实体墙为主，突出通高深灰格栅和门厅方框，楼顶为平直的深色收边。',[3,1,2]]
];
const refs=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../refs/five/references.json'),'utf8'));
const sites=extra.map(([id,short,lon,lat,code,kind,note,images],i)=>{
 const {name,area,stem,rank,sales}=five.find(d=>d.id===id);
 return {id,name,area,short,lon,lat,stem,rank,sales,kind,note,links:images.map((p,j)=>[['楼栋正面','建筑细节','沙盘实拍'][j],refs[id][p][1]])}
});
sites[1].links[2][0]='入口实拍';sites[2].links[2][0]='展示区实拍';sites[2].links[0][0]='单元门设计';sites[3].links[2][0]='屋顶设计';sites[3].links[3][0]='楼栋北侧';sites[4].links[2][0]='单元门设计';sites[4].links[1][0]='北立面';
sites.push(
 {id:'guanchen',short:'观宸',name:'建发金茂·观宸',area:'丰台 · 新宫',lon:116.362,lat:39.808,kind:'项目实景照片 · 原版 V10',note:'保留原有水院和建筑。参照本地住宅实拍，折角窗配蓝绿色玻璃、每层的香槟金腰线与银灰侧板，屋顶有上扬的宋式檐口。',links:[]},
 {id:'haiyan',short:'海晏',name:'建发·海晏',area:'海淀 · 清河朱房',lon:116.325,lat:40.0234,kind:'住宅局部实拍、设计资料',note:'参考 3 号楼单元门实景。中深灰横板带暖金色顶边和古铜色底边，浅蓝玻璃配深色窗框。柱与横带交会处加小型朱红饰件。',links:[['房天下实景相册','https://newhouse.fang.com/loupan/1010202339/photo.htm']]},
 {id:'yunjing',short:'云境',name:'中建·云境',area:'丰台 · 郭公庄',lon:116.301566,lat:39.814369,kind:'业主开放日住宅实拍',note:'参考开放日住宅实拍，按窗组排列浅灰实墙和深蓝玻璃。竖框以弧形转角在不同高度收口，屋顶分成深色实板和浅色格栅。照片未标楼号，各楼按面宽适配。',links:[]}
);


const sources=[
['新京报 · 立面设计','https://www.bjnews.com.cn/detail/1779843106168679.html'],
['乐居财经 · 立面分解','https://www.lejucaijing.com/news-7520291389574935903.html'],
['克而瑞 · 工地实拍','https://www.haofangdp.com/fjdpbj/newslist/reviewconsultation?itemId=7519574018279273706'],
['北京城建 · 工程进度','https://www.bucg.com/xwxx/qydt/20261117/212205.shtml'],
['房天下 · 项目相册','https://newhouse.fang.com/loupan/1010204017/photo.htm'],
['房天下 · 园林实拍','https://newhouse.fang.com/loupan/1010196705/photo.htm'],
['3 号楼单元门实拍','https://loupanw.soufunimg.com/viewimage/housepic/20261027/cae0cc6d-4989-4774-a273-d6bb80f33c12/1400x1050.jpg?t=1'],
['人民政协网 · 开放日实拍','https://www.rmzxw.com.cn/c/2026-09-15/3975833.shtml?n2m=1']
];
sites.forEach((s,i)=>s.links.push(sources[i]));

for(const {id,name,rank,stem,sales,short,area,lon,lat,kind,note,links} of require('./expansion.cjs').items){
 const item=sites.find(s=>s.id===id);
 if(item)Object.assign(item,{rank,sales,stem});
 else sites.push({id,name,short,area,lon,lat,stem,rank,sales,kind,note,links});
}
for(const r of require('./amount.cjs').records){
 const s=sites.find(a=>a.id===r.id);
 if(!s)throw Error('金额榜缺少沙盘 '+r.id);
 Object.assign(s,{amountRank:r.amountRank,amount:r.amount});
 if(s.id==='haiyan')s.stem=r.stem;
}
if(sites.length!==18||new Set(sites.map(d=>d.id)).size!==sites.length||sites.some(d=>!d.links?.length||!d.short||!Number.isFinite(d.lat+d.lon)))throw Error('楼盘信息不完整');
for(const {id,name,short,area,lon,lat,stem,hotRank,kind,note,links,aliases,addition} of require('./hot.cjs').hotItems){
 if(sites.some(s=>s.id===id||s.stem===stem||s.short===short))throw Error('重名 '+name);
 sites.push({id,name,short,area,lon,lat,stem,hotRank,kind,note,links,aliases,addition})
}
for(const s of sites){
 const extra={yunxi:'丽泽 万泉寺B',jinghuayao:'丽泽 太平桥',runfu:'北神树',jiatang:'玉泉营'}[s.id];
 if(extra)s.aliases=extra;
}
module.exports={sites,prev};
