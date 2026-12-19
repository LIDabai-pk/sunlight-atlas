'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out='00-北京新房日照沙盘.html';
const read=(...a)=>fs.readFileSync(path.join(root,...a),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const photo=(id,suffix)=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'previews',id+suffix+'.jpg')).toString('base64');
function make(list,load){
 const snapshot=read('资料','房天下-年度榜网页.txt'),details=read('资料','分盘网签摘录.txt');
 const rank=JSON.parse(snapshot.match(/<script[^>]+data-testid="seo-itemlist-schema">([^<]+)<\/script>/)[1]);
 assert(rank.additionalProperty.some(p=>p.name==='榜单周期'&&p.value==='2026年'));
 assert(snapshot.includes('全年榜'));assert.equal(rank.about.name,'北京');
 const metadata=list.map(i=>{
  const {C,Site:S}=load(i),r=rank.itemListElement[i.rank-1];
  assert.equal(r.position,i.rank);
  assert.equal(r.item.name.replace(/\s/g,''),i.name.replace(/\s/g,''));
  assert.equal(r.item.description,i.sales+'套');
  const code=r.item.url.match(/(\d+)\.html/)[1],detail=details.split(/\n\s*\n/).find(s=>s.includes(code));
  assert(detail.includes('2026-12-17')&&detail.includes('已网签套数 '+i.sales+' 套'));
  const permits=Number(detail.match(/取证套数 (\d+)/)[1]);
  let points=0;
  for(const b of S.sections)for(let f=1;f<=b.n;f++)points+=b.spans.filter((_,u)=>S.valid(b,f,u)).length;
  const floors=S.sections.map(b=>b.n);
  return {...Object.fromEntries(['id','name','sales','rank','area','stem'].map(k=>[k,i[k]])),permits,points,
    buildings:new Set(S.sections.map(b=>b.id.replace(/[东西中]$/,''))).size,segments:S.sections.length,
    min:Math.min(...floors),max:Math.max(...floors),notes:C.notes,src:detail.trim().split('\n')[0].trim(),
    images:[photo(i.id,''),photo(i.id,'-winter')]};
 });
 const logo=read('src','shell.html').match(/<div class="brand">\s*(<svg[\s\S]*?<\/svg>)/)[1];
 const html=read('src','index.html').replace('<!-- LOGO -->',()=>logo).replace('/* DATA */',()=>JSON.stringify(metadata).replaceAll('<','\\u003c'));
 fs.writeFileSync(path.join(root,out),html,'utf8');
 console.log(out+'　已核对年度榜、分盘网签套数与日期。');
}
make.out=out;
module.exports=make;
