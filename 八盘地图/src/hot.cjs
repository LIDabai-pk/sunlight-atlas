'use strict';
const fs=require('node:fs'),path=require('node:path');
const districts=require('./districts.cjs');
const catalog=[
 ['jiahua','保利建工·嘉华天珺'],['wangyun','和樾望雲'],['yuming','和樾玉鸣'],['beiqing','北清润府'],['runfu','北京润府'],
 ['yizhuang','亦庄国贤府'],['yihai','颐海澐颂'],['chenyuan','北京宸园'],['wanji','中海·萬吉玖序'],['yunxi','北京澐玺'],
 ['jinghuayao','保利·京华曜'],['ruiwen','中海·瑞文里'],['jingtang','嘉棠璟樾'],['jingrui','首钢·璟瑞长安'],['haichen','中建壹品·海宸元境']
];
catalog.push(...districts.entries.map(({id,name})=>[id,name]));
const root=path.resolve(__dirname,'../../北京新房日照沙盘/data');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const files=id=>[path.join(root,id,'metadata.json'),path.join(root,id,'site.json'),path.join(__dirname,'../gardens/data',id+'.json')];
function profile([id,name],i){
 const [file,site]=files(id);
 const m=read(file),c=read(site);
 const reference=c.overlay?.file?null:(m.reference||'reference-aerial.jpg');
 if(!m.links?.length||m.paint?.length!==5||!c.homes?.length||!fs.existsSync(path.join(root,id,c.overlay?.file||reference||'no-image')))throw Error('资料缺失 '+id);
 if(Math.abs(m.lon-c.lon)+Math.abs(m.lat-c.lat)>.00001)throw Error('地图与日照坐标不一致 '+id);
 const entry=districts.byId.get(id);
 return {...m,id,name,reference,stem:name.replace(/[ ·]/g,''),hotRank:i+1,aliases:entry?.aliases,addition:entry?.seq,preferred:String(({weilai:'1',shiguang:'3'})[id]||m.preferred)};
}
const ready=([id])=>files(id).every(p=>fs.existsSync(p));
const hotItems=catalog.map((v,i)=>process.env.ATLAS_HOT==='preview'&&!ready(v)?null:profile(v,i)).filter(Boolean);
module.exports={catalog,hotItems,root};
