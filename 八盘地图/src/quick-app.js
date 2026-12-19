(()=>{
  const $=id=>document.getElementById(id),val=id=>$(id).value.trim(),num=id=>Number(val(id));
  const put=(id,v)=>$(id).value=String(v),say=(id,s)=>$(id).textContent=s;
  const show=(id,flag)=>$(id).hidden=!flag;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const clean=s=>s.normalize('NFKC').replace(/[\s·•]/g,'').toLowerCase();
  const pretty=n=>Number(n.toFixed(2));
  const time=m=>[Math.floor(Math.round(m)/60),Math.round(m)%60].map(n=>String(n).padStart(2,'0')).join(':');
  const coordinate=(x,y)=>QuickGeo.degrees(x,y).map(v=>v.toFixed(5)).join(', ');
  let geo,map,p,view,target,point,boxes=[],day,chosenBox,exited=false,manual=false,dirtyHeight=false,customBoxes=false;
  let hintTimer,unitCount=2,roomCount=2;
  function hint(s,ms=3900){
    clearTimeout(hintTimer);say('hint',s);if(ms)hintTimer=setTimeout(()=>say('hint',''),ms);
  }
  function message(id,text,warn=false){say(id,text);$(id).classList.toggle('warn',warn)}
  $('help').onclick=()=>$('guide').showModal();
  for(const button of document.querySelectorAll('.close'))button.onclick=()=>button.closest('dialog').close();
  window.releaseQuickView=()=>{exited=true;map?.destroy();view?.destroy();clearTimeout(hintTimer)};

  // 索引仅供本页使用。门牌和选点坐标都不进入网址或网络请求。
  async function start(){
    show('reload',false);$('loading').firstElementChild.textContent='正在读取北京建筑和小区…';
    try{
      const read=window.readQuickData||parent.unpack;
      const [city,blocks]=await Promise.all(['qcity','qblocks'].map(async key=>JSON.parse(await read(key))));
      if(exited)return;
      geo=QuickGeo.index(city,blocks,atlasSites);
      map=createQuickMap($('plot'),geo,(x,y)=>select(x,y));
      setupSearch();
      show('loading',false);hint('在地图上点选位置，放大后可选楼顶',5500);
    }catch(e){
      if(exited)return;
      console.warn('北京建筑数据载入失败',e);$('loading').firstElementChild.textContent='建筑数据加载失败';show('reload',true);
    }
  }
  $('reload').onclick=start;
  function setupSearch(){
    const rows=[...geo.projects,...geo.entries,...geo.places];
    for(const entry of rows)entry.key=clean(entry.name);
    function choose(entry){
      show('hits',false);$('query').blur();put('query',entry.name);
      if(entry.type){
        map.focus(entry,true);hint('已定位到'+entry.name+'附近，请点击目标楼栋');return;
      }
      select(entry.x,entry.y,entry,true);
    }
    function item(e,description,fn){
      const btn=document.createElement('button'),label=document.createElement('b'),sub=document.createElement('small');
      label.textContent=e.name;sub.textContent=description;btn.append(label,sub);
      btn.onclick=()=>fn(e);return btn;
    }
    function search(submit){
      const raw=val('query').normalize('NFKC'),term=clean(raw),hits=$('hits');
      hits.replaceChildren();show('hits',!!term);
      if(!term)return;
      const pair=raw.match(/^([+-]?\d+(?:\.\d+)?)[,\s]+([+-]?\d+(?:\.\d+)?)$/);
      if(pair){
        const [x,y]=QuickGeo.project(+pair[1],+pair[2]);
        if(!geo.valid(x,y)){
          hits.append(Object.assign(document.createElement('p'),{textContent:'仅支持北京市内的点位，请确认经度在前、纬度在后。'}));return;
        }
        const e={name:coordinate(x,y),x,y};
        if(submit)choose(e);else hits.append(item(e,'WGS84',choose));
        return;
      }
      const matches=rows.filter(e=>e.key.includes(term)||e.short&&clean(e.short).includes(term))
        .sort((a,b)=>Number(b.key===term)-Number(a.key===term)||Number(b.key.startsWith(term))-Number(a.key.startsWith(term))||a.name.length-b.name.length)
        .slice(0,12);
      if(!matches.length){
        hits.append(Object.assign(document.createElement('p'),{textContent:'本地地图未找到匹配项。可换个地名、输入 WGS84 经纬度，或在图上选点后手填小区名。'}));return;
      }
      if(submit&&matches.length===1){choose(matches[0]);return}
      for(const e of matches){
        const repeated=matches.some(b=>b!==e&&e.key===b.key);
        hits.append(item(e,repeated?coordinate(e.x,e.y):e.kind,choose));
      }
    }
    $('query').oninput=()=>search(false);
    $('query').onfocus=()=>search(false);
    $('locate').onsubmit=e=>{e.preventDefault();search(true)};
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder'))show('hits',false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')show('hits',false)});
    $('samples').replaceChildren();
    for(const name of ['龙跃苑一区','望春园','花家地北里']){
      const e=geo.entries.find(e=>e.name===name);if(!e)continue;
      const b=geo.around(e.x,e.y,200).filter(b=>b[7]&&(!e.rect||geo.match({area:e},b[7]).includes(b)))
        .sort((a,b)=>Number(!a[6])-Number(!b[6])||a[7].localeCompare(b[7],'zh',{numeric:true}))[0];
      if(b)$('samples').append(item(e,b[7]+' 号楼',()=>{
        put('query',name);select(b[0],b[1],e,true,b);
      }));
    }
    show('examples',$('samples').childElementCount>0);
  }
  function selectionScreen(isModel){
    document.querySelector('main').classList.toggle('show',isModel);
    show('intro',false);show('address',!isModel);show('mapPane',!isModel);
    show('result',isModel);show('modelPane',isModel);
    $('panel').scrollTop=0;$(isModel?'result':'address').querySelector('.scroll').scrollTop=0;
  }
  function select(x,y,preferred,force=false,explicitRow=null,keep=false){
    if(!geo.valid(x,y)){hint('此处不在北京市内，请重新选点');return}
    const prev=p;p=geo.lookup(x,y,preferred?.kind?preferred:null,explicitRow);
    if(!keep){
      $('address').reset();$('geometry').open=false;unitCount=roomCount=2;
      put('unit',1);put('room','');put('units',2);put('rooms',2);put('side','S');
      put('estate',p.near?.name||'');
    }
    show('hits',false);selectionScreen(false);
    const b=p.row?QuickGeo.unpackBox(p.row):{w:42,d:15,a:0,h:18,n:0,num:'',source:'default'};
    p.model=b;
    const count=b.n||clamp(Math.round(b.h/3),1,160);
    const pitch=b.h/count,normalPitch=pitch>=1.5&&pitch<=12;
    put('levels',count);put('pitch',normalPitch?+pitch.toFixed(4):3);
    put('floor',Math.min(3,count));put('width',b.w);put('depth',b.d);put('rotation',b.a);put('building',b.num);
    dirtyHeight=!normalPitch;manual=false;customBoxes=false;
    say('coords',coordinate(p.x,p.y)+'　·　'+(p.row?'地图建筑':'手动楼位'));
    const name=p.near?.name;
    p.nameText=p.area?'已识别小区范围，可手动修改。':name?'附近名称，距标注点约 '+p.meters+' 米，请确认。':'未找到小区名称，可直接填写。';
    message('source',p.nameText,!p.area);
    const site=p.site;
    show('fullSite',!!site);
    if(site){
      say('fullSite','附近有已建沙盘 · '+site.short+' ↗');
      $('fullSite').onclick=()=>parent.go('site',site.id);
    }
    target=getTarget();
    map.choose(p,target,force);
    if(!p.row)hint('这里没有楼栋轮廓，可点附近楼顶或手动设置楼体');
    else hint(keep&&prev?'已定位到 '+b.num+' 号楼':'已选中楼栋，可再次点图更换',2200);
    updateNumber();if(keep)parseRoom();else estimate();
    updateGeometry();
  }
  function updateNumber(){
    const value=geo.number(val('building')),actual=geo.number(p.model.num);
    const matches=val('estate')===p.area?.name?geo.match(p,value):[];
    const found=value&&value===actual;
    show('match',!found&&matches.length===1);
    let msg=found?'楼号与所选建筑的地图标注一致。':!value?'可填写楼号，或直接使用地图选点。':
      matches.length===1?'小区内另有匹配楼号，当前仍使用选点。':
      matches.length>1?'有多个同号楼，请点图确认。':'楼号未匹配，作为备注，位置以选点为准。';
    if(!found&&matches.length===1){
      const b=matches[0];say('match','定位到 '+b[7]+' 号楼 →');
      $('match').onclick=()=>select(b[0],b[1],p.area,false,b,true);
    }
    message('numberInfo',msg,!!value&&!found);
  }
  $('estate').oninput=()=>{
    const changed=val('estate')!==p.near?.name;
    message('source',changed?'手动名称，楼位仍以地图为准。':p.nameText,!changed&&!p.area);
    updateNumber();
  };
  $('building').oninput=updateNumber;
  $('recenter').onclick=()=>map.focus(p);
  function roomParts(){
    const m=val('room').normalize('NFKC').match(/^(\d{1,3})(\d{2})$/);
    return m&&+m[1]>0&&+m[1]<=160&&+m[2]>0?m:null;
  }
  function parseRoom(){
    const parts=roomParts();
    if(parts){
      put('floor',+parts[1]);
    }else put('floor',Math.min(3,num('levels')));
    if(p.model.source==='default'&&!dirtyHeight){
      put('levels',Math.max(6,num('floor')));updateGeometry();
    }
    estimate();validate();
  }
  function estimatedOffset(side){
    const part=roomParts(),room=part?+part[2]:0;
    const single=room?(room-.5)/num('rooms'):.5;
    const ratio=['S','N'].includes(side)?(num('unit')-1+single)/num('units'):.5;
    return clamp(Math.round(ratio*1000)/10,0,100);
  }
  function estimate(){
    // 始终从用户设置的分户数重算，避免逐键输入 1202 时把中间态 120 的「20」保留下来。
    put('units',Math.max(unitCount,$('unit').validity.valid?num('unit'):1));
    put('rooms',Math.max(roomCount,Number(roomParts()?.[2]||0)));
    put('offset',estimatedOffset(val('side')));manual=false;windowNote();
  }
  function windowNote(){
    const broad=['S','N'].includes(val('side')),parts=roomParts();
    const msg=!val('room')?'':parts?'房号推算 '+Number(parts[1])+' 层，':'房号仅作备注，';
    const pos=broad?'由西向东':'由北向南';
    const desc=manual?'手动窗位':!broad?'侧窗默认居中':num('units')+' 个单元，每层每单元 '+num('rooms')+' 户等分';
    say('percent',num('offset')+'%');
    say('windowInfo',msg+'按所填楼层计算。'+desc+'，'+pos+'。图上橙点为窗心，可拖动滑块校正。');
    markWindow();
  }
  function markWindow(){
    map.update(target,QuickSun.window(target,val('side'),num('offset')/100,0));
  }
  function validate(){
    $('floor').setCustomValidity(num('floor')>num('levels')?'所在楼层超过总层数，请核对地图层数或修改楼层。':'');
    $('units').setCustomValidity(num('units')<num('unit')?'总单元数不能小于所填单元号。':'');
  }
  function getTarget(){
    return {x:0,y:0,w:num('width'),d:num('depth'),a:num('rotation'),h:num('levels')*num('pitch')};
  }
  function contextText(){
    if(!boxes.length)return '未找到可用邻楼，只能估算无遮挡上限。可在白模中添加遮挡楼。';
    const missing=boxes.filter(b=>b.source==='default').length,derived=boxes.filter(b=>b.source==='levels').length;
    return '计入 '+boxes.length+' 栋邻楼'+(missing?'，'+missing+' 栋暂按 18 米':'')+(derived?'，'+derived+' 栋按每层 3 米估高':'')+'。可点选白模校正。';
  }
  function updateGeometry(){
    validate();
    const b=p.model;
    const h=dirtyHeight?'已手动调整或按层数估算':b.source==='height'?'地图高 '+b.h+' 米'+(b.n?'，共 '+b.n+' 层':'，层数推算'):
      b.source==='levels'?'地图标注 '+b.n+' 层，暂按每层 3 米':'缺少楼高，暂按 '+num('levels')+' 层、每层 3 米';
    message('heightInfo',h+'。'+(!p.row?'虚线楼体尺寸为假设，请核对。':'请核对实际楼层。'),b.source==='default'&&!dirtyHeight);
    const a=num('rotation'),labels={S:['南',180],N:['北',0],E:['东',90],W:['西',270]};
    for(const opt of $('side').options){
      const [dir,base]=labels[opt.value],az=pretty((base+a+360)%360);
      opt.textContent=(Math.abs(a)>45?({S:'前',N:'后',E:'右',W:'左'}[opt.value])+'侧':dir)+' · '+az+'°';
    }
    if(['width','depth','rotation','levels','pitch'].some(id=>!$(id).validity.valid))return;
    target=getTarget();markWindow();
    if(!customBoxes)boxes=geo.neighbors(p,target);
    message('context',contextText(),!boxes.length);
  }
  $('room').oninput=parseRoom;
  for(const id of ['side','units','rooms'])$(id).onchange=()=>{
    if(!$(id).validity.valid)return;
    if(id==='units')unitCount=num(id);
    if(id==='rooms')roomCount=num(id);
    estimate();validate();
  };
  $('unit').oninput=()=>{estimate();validate()};
  $('floor').oninput=()=>{validate();windowNote()};
  $('offset').oninput=()=>{manual=true;windowNote()};
  for(const id of ['levels','pitch','rotation','width','depth'])$(id).oninput=()=>{
    if(['levels','pitch'].includes(id))dirtyHeight=true;
    updateGeometry();
  };
  $('address').onsubmit=e=>{
    e.preventDefault();validate();if(!$('address').reportValidity())return;
    updateGeometry();
    if(customBoxes&&boxes.some(b=>QuickGeo.overlaps(target,b,.5))){
      message('context','调整后的楼体与邻楼重叠。请缩小尺寸或重新选点。',true);
      $('context').scrollIntoView({block:'nearest'});return;
    }
    selectionScreen(true);
    $('showSide').replaceChildren(...Array.from($('side').options,o=>new Option(o.text,o.value)));
    $('showFloor').replaceChildren(...Array.from({length:num('levels')},(_,i)=>new Option((i+1)+' 层',i+1)));
    put('showFloor',num('floor'));put('showSide',val('side'));
    if(!view)view=createQuickView($('scene'),editBox);
    const flat=$('scene').dataset.view==='2d';
    show('angle',!flat);say('plan',flat?'二维俯视':'俯视');
    recalc();setView(flat);
  };
  $('change').onclick=()=>{selectionScreen(false);updateGeometry();map.focus(p)};
  function setView(plan){
    $('angle').setAttribute('aria-pressed',String(!plan));$('plan').setAttribute('aria-pressed',String(plan));
    if(plan)view.plan();else view.reset();
  }
  $('angle').onclick=()=>setView(false);$('plan').onclick=()=>setView(true);
  function recalc(){
    const [lon,lat]=QuickGeo.degrees(p.x,p.y),date=val('date'),floor=num('showFloor');
    const sameSide=val('showSide')===val('side');
    const offset=sameSide?num('offset'):estimatedOffset(val('showSide'));
    point=QuickSun.window(target,val('showSide'),offset/100,(floor-.5)*num('pitch'));
    day=QuickSun.day(lon,lat,date,point,boxes);
    say('resultName',val('estate')||'北京地图选点');
    const numLabel=val('building')?val('building').replace(/(?:号楼?|栋|#)$/,'')+' 号楼':'选定楼栋';
    const address=[numLabel,val('unit')+' 单元',val('room')&&floor===num('floor')&&(!roomParts()||+roomParts()[1]===floor)?val('room')+' 室':'',floor+' 层'].filter(Boolean).join(' · ');
    say('resultRoom',address+'　窗心约 '+pretty(point.z)+' 米');
    const m=Math.round(day.minutes);
    say('duration',Math.floor(m/60)+' 小时 '+m%60+' 分');
    say('tag',boxes.length?'晴天 · 北京时间':'无遮挡上限');
    const timeline=$('intervals');timeline.replaceChildren();
    const pct=t=>clamp((t-240)/9.6,0,100)+'%';
    const colors=['#c4cfd7 0% '+pct(day.rise),'#e7e9e9 '+pct(day.rise)+' '+pct(day.set),'#c4cfd7 '+pct(day.set)+' 100%'];
    for(const [a,b] of day.intervals){
      const btn=document.createElement('button');btn.textContent=time(a)+' – '+time(b);
      btn.onclick=()=>{put('minute',Math.round((a+b)/2));render()};
      timeline.append(btn);
    }
    if(!day.intervals.length)timeline.textContent='当天窗心无直射';
    const bands=day.intervals.map(([a,b])=>'linear-gradient(90deg,transparent '+pct(a)+',#f3983c '+pct(a)+' '+pct(b)+',transparent '+pct(b)+')');
    $('daylight').style.background=[...bands,'linear-gradient(90deg,'+colors.join(',')+')'].join(',');
    say('nearTitle','周边楼栋 · '+boxes.length);show('editBox',!!boxes.length);
    message('nearInfo',contextText(),!boxes.length);
    const source=p.row?'地图楼位':'手动楼位',estimated=p.model.source==='default'&&!dirtyHeight;
    const known=p.area?.name===val('estate')&&p.model.num&&geo.number(p.model.num)===geo.number(val('building'));
    const position=manual&&sameSide?'手调窗位':['E','W'].includes(val('showSide'))?'侧窗居中':'等分估算窗位';
    say('precision',source+'，楼高'+(estimated?'暂按 ':dirtyHeight?'已调整为 ':'约 ')+pretty(target.h)+' 米。'+(known?'':'门牌未核实，以选点为准。')+position+'（'+offset+'%）。缺失建筑可能使结果偏长，仅供比较。');
    $('winter').setAttribute('aria-pressed',String(date==='2026-12-22'));
    $('summer').setAttribute('aria-pressed',String(date==='2026-06-21'));
    render();
  }
  function labelBox(b){
    return b.num?b.num+' 号楼':'邻楼 '+(boxes.indexOf(b)+1);
  }
  function render(){
    const minute=num('minute'),[lon,lat]=QuickGeo.degrees(p.x,p.y);
    const sun=QuickSun.sun(lon,lat,val('date'),minute),{state,blocker}=QuickSun.trace(point,sun,boxes);
    const status=blocker?'被'+labelBox(blocker)+'遮挡':({night:'太阳未升起或已落下',back:'窗户背向太阳',lit:'窗心有直射'})[state];
    say('now',time(minute));say('state',status);$('state').className=state;
    $('minute').setAttribute('aria-valuetext',time(minute)+' '+status);
    say('altitude','太阳高度 '+sun.alt.toFixed(1)+'°');show('blockKey',!!blocker);
    $('daylight').style.setProperty('--now',(minute-240)/9.6+'%');
    view.update({target,boxes,point,sun,blocker,state,selected:chosenBox});
  }
  $('minute').oninput=render;
  $('showFloor').onchange=recalc;
  $('showSide').onchange=()=>{recalc();setView($('scene').dataset.view==='2d')};
  let lastDate=val('date');
  $('date').onchange=()=>{
    if(!$('date').validity.valid){put('date',lastDate);return}
    lastDate=val('date');recalc();
  };
  for(const [id,date] of [['winter','2026-12-22'],['summer','2026-06-21']])$(id).onclick=()=>{
    put('date',date);lastDate=date;recalc();
  };

  // 只修改这一处选点的邻楼副本，返回选房表单时保留，重新选点时清空。
  const attrs=['x','y','w','d','h','a'];
  function fillBox(){
    chosenBox=boxes[num('boxList')];
    const values=chosenBox||{x:0,y:Math.ceil(target.d/2+37.5),w:48,d:15,h:30,a:0};
    for(const key of attrs)put('box'+key.toUpperCase(),values[key]);
    say('boxInfo',chosenBox?({height:'地图标注总高',levels:'层数 × 3 米估高',default:'无楼高记录，暂按 18 米',custom:'手动设置'})[chosenBox.source]:'默认在正南，尺寸和高度均为示例，请按实际情况修改。');
    say('boxError','');show('removeBox',!!chosenBox);render();
  }
  function editBox(box){
    const options=boxes.map((b,i)=>new Option(labelBox(b)+' · 距中心 '+Math.round(Math.hypot(b.x,b.y))+' 米 · 高 '+b.h+' 米',i));
    $('boxList').replaceChildren(new Option('添加一栋邻楼',-1),...options);
    put('boxList',boxes.indexOf(box));fillBox();$('neighbor').showModal();
  }
  $('boxList').onchange=fillBox;
  $('addBox').onclick=()=>editBox(null);$('editBox').onclick=()=>editBox(boxes[0]);
  $('neighbor').onclose=()=>{chosenBox=null;render()};
  $('removeBox').onclick=()=>{
    boxes=boxes.filter(b=>b!==chosenBox);customBoxes=true;$('neighbor').close();recalc();
  };
  $('boxForm').onsubmit=e=>{
    e.preventDefault();
    const b={source:'custom',num:chosenBox?.num||''};
    for(const key of attrs)b[key]=num('box'+key.toUpperCase());
    if(QuickGeo.overlaps(target,b)){say('boxError','邻楼与所选楼栋重叠，请增加偏移或缩小尺寸。');return}
    if(chosenBox)boxes[boxes.indexOf(chosenBox)]=b;else boxes.push(b);
    customBoxes=true;$('neighbor').close();recalc();
  };
  start();
})();
