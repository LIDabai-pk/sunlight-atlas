// Project-specific visible finishes. Keep the analytic building, eave and window data unchanged.
const paint={
 haixu: {skin:['#cec6ba','#d4cdc0','#3a3530','#f1dec0','#e3ded5'], frame:'#b9a27d',trim:'#f0e2cb',post:'#c3ac8a',dark:'#5a4937',glass:['#617587','#697d88','#4a6678','#556d7e','#5e7888','#7390a0','#53697c']},
 guanxi:{skin:['#9d958e','#c9c6c0','#2a2526','#ebca9f','#827a73'], frame:'#ae7949',trim:'#e6bf8b',post:'#c69b6d',dark:'#4b372d',glass:['#3f4856','#465361','#343944','#384456','#424651','#5b6773','#4b505b']},
 park:{skin:['#b9babc','#cdced0','#212630','#e3ddd1','#aeb3bb'], frame:'#b8bcc0',trim:'#e5e5e1',post:'#d6d6d4',dark:'#34363c',glass:['#3a4f64','#415066','#2e3a4e','#435061','#394359','#536372','#475668']},
 jingxu:{skin:['#817b76','#bda988','#2d2928','#d7bd96','#756f6a'], frame:'#a2855f',trim:'#dfc69c',post:'#a78a65',dark:'#514842',glass:['#46505a','#5c6168','#323c43','#49494d','#444951','#68666b','#565b60']},
 jiushu:{skin:['#bebfc0','#dfdedb','#303337','#e8e4dd','#b6b7b7'], frame:'#967d62',trim:'#d7d2c9',post:'#deded8',dark:'#534b43',glass:['#5d7084','#6e7986','#475a70','#54677b','#55677d','#70849c','#526177']}
};
const details={
 runyuan:['#725b48','#d9cbb1','#ad9476','#382f2a',['#4a555b','#526474','#3e4a54','#596774','#465156','#788991','#394855']],
 zijing:['#977552','#f3e3ca','#d1b699','#3b332d',['#46535e','#5c6673','#454d54','#39485b','#47535d','#657784','#3c4854']],
 jinghua:['#83654c','#cfb291','#937459','#38322f',['#46515c','#495464','#394552','#535f6d','#46535b','#647582','#3d4449']],
 yuhai:['#a68e72','#f0e3d3','#cbbaa3','#443932',['#556674','#647581','#3b5265','#435668','#485866','#718691','#3b5262']],
 zhenyun:['#947b65','#e0cdb8','#b8ad9e','#433d3a',['#647283','#687483','#45546b','#47596a','#506271','#7a8896','#465362']],
 hejing:['#ad8560','#eadac0','#dcc8a7','#503d34',['#61737f','#66747e','#4f616d','#576a7a','#536372','#738796','#495b6a']],
 jiuyuan:['#9b654e','#f0d7b5','#c6926d','#553e37',['#555f68','#697885','#434e59','#596976','#52606a','#788490','#48545e']],
 jiatang:['#aa825c','#efddbf','#dfd6c6','#49403b',['#536774','#637884','#405563','#495e70','#4f6477','#6d869a','#465e72']],
 xinghuan:['#b4b8ba','#e8e6df','#d7d8d9','#3b4651',['#4b637b','#5a6f81','#384f65','#465870','#50617a','#6f8394','#3d5165']],
 fangcheng:['#a77a55','#efdfca','#d8d0c3','#403b38',['#52626e','#647683','#41515f','#4d6474','#4d5f71','#718291','#425564']]
};
for(const it of require('./expansion.cjs').items.slice(5)){
 const [frame,trim,post,dark,glass]=details[it.id];
 paint[it.id]={skin:it.paint,frame,trim,post,dark,glass};
}
for(const it of require('./hot.cjs').hotItems)paint[it.id]=require('./hot-facades.cjs')(it);
const body=fn=>fn.toString().slice(fn.toString().indexOf('{')+1,-1);
function railings(){
 const centre=Math.abs(px-x)<w*.246;
 const highlight=isGX&&centre, balcony=(skin.hot?.id==='runfu'&&[1,3,4,6,7,9,12,13,18,19].includes(+b.id)||skin.hot?.id==='jiahua'&&String(b.id).startsWith('2-'))&&j===1||skin.hot?.rail==='corners'&&end||skin.hot?.rail==='all'||isPark&&(j===0||j===1)||isGX&&(j===0||j===2)||isJX&&(j===1||j===0)||isHX&&j===1||isBT||isYH&&(end||j===1)||isJT&&(centre||j===1)||isFC&&(end||j===0)||isRun&&(n>3?Math.abs(px-x)>w*.095:f>0&&j===1)||isZi&&(end||j===1)||isYu&&j===1;
 const faceColor=skin.hot?skin.hot.accent:isXH||isFC||isBT||isJT?stone:isYH?skin.post:highlight?skin.post:isJX?skin.frame:isHX&&j===1?'#b19976':bronze;
 const white=isJS||isPark||isHX&&j!==1||isGX&&!centre;
 // Turn the metal sill onto the reveal. A shadow recess separates it from the window.
 box(metal,px,lip-.012,z+.005,sw-.012,.073,isJS?.255:.271,faceColor);
 box(metal,px,lip-.048,z+.274,sw-.009,.047,.052,white?'#ebeae5':skin.trim);
 if(f>0)box(detail,px,lip-.047,z-.068,sw-.018,.059,.065,skin.dark);
 if(isHX||isJX){
   box(detail,px,lip-.059,z+.061,sw-.02,.018,.024,skin.trim);
   if(j===1||isJX)box(detail,px,lip-.062,z+.195,sw-.03,.026,.031,skin.dark);
 }
 if(isJS){
   // Tall glazing, thin subframes and an operable side light.
   box(metal,gx,face-.065,z+pitch-.84,gw,.067,.048,ink);
   if(gw>2.5)box(metal,gx-sign*gw*.142,face-.054,z+.39,.042,.066,gh,ink);
   box(detail,gx-sign*gw*.142,face-.093,z+.39,.014,.028,gh,skin.trim);
   if(f===n-1||f===0)box(metal,px,lip-.077,z+.025,sw,.096,.235,skin.frame);
 }
 if(isXH&&end){
   box(panes,px,lip-.056,z+.35,sw-.08,.034,.93,'#718999');
   box(metal,px,lip-.058,z+1.28,sw-.055,.065,.055,skin.dark);
   for(const s of [-1,1])box(metal,px+s*(sw/2-.073),lip-.056,z+.35,.055,.055,.93,skin.frame);
 }
 if(balcony){
   const rw=sw-(isJX?.37:.19), ry=isYu?face-.50:lip+(skin.hot?-.5:isRun&&n>3?(end?-1.14:-.67):isBT?-.53:isYH&&end?-(f%2?.98:.42):isFC?-.22:isPark?.052:.079), floorZ=z+.353;
   if(ry<lip){
     box(masonry,px,(lip+ry)*.5,z+.02,sw+.015,lip-ry+.18,.269,stone);
     box(metal,px,ry-.087,z+.196,sw+.02,.066,.105,skin.frame);
     box(metal,px,ry-.092,z+.305,sw+.025,.068,.042,skin.trim);
   }
   const glassRail=!!skin.hot||isRun&&n>3;
   const railTint=glassRail?'#d7cabb':isYH?'#80543e':isBT?'#544036':isGX&&centre?'#76533b':isPark?'#45403a':'#363737';
   // Deep soffit with a metal perimeter, individual uprights and handrail.
   box(metal,px,ry,floorZ+1.02,rw,.062,.059,railTint);
   box(detail,px,ry,floorZ+.07,rw,.048,.044,railTint);
   if(glassRail){
     box(guards,px,ry,floorZ+.1,rw,.026,.89,'#bad2d8');
     box(metal,px,ry-.096,z+.159,sw+.012,.095,.244,'#ece5d9');
     if(end)for(const sign of [-1,1])box(guards,px+sign*rw/2,(face+ry)*.5,floorZ+.1,.022,face-ry,.89,'#c1d9de');
   }
   const amount=glassRail?Math.max(2,Math.ceil(rw/2.35)):Math.max(5,Math.ceil(rw/(isPark?.119:.145)));
   for(let k=0;k<=amount;k++){
     const thick=k===0||k===amount||k%9===0;
     box(detail,px+rw*(k/amount-.5),ry,floorZ+.024,thick?.037:.019,.035,1.01,railTint)
   }
   for(const s of [-1,1])box(detail,px+s*rw/2,(face+ry)*.5,floorZ+1.02,.033,Math.max(.064,face-ry),.056,railTint);
   if(isPark||isGX)box(metal,px,lip-.071,z+.245,sw+.036,.152,.077,skin.trim);
   if(isHX){
     box(metal,px,lip-.09,z+pitch-.26,sw+.15,.296,.16,skin.dark);
     box(detail,px,lip-.235,z+pitch-.12,sw+.2,.045,.051,skin.post);
   }
 }
}
function frames(){
 // Keep the sashes clear of the viewing point at the centre of the chosen window.

 const vertical=(px,fw,clr,z0=0,height=ah,py=y-.815)=>{
  box(metal,px,py,z0,fw,.21,height,clr);
  for(const s of [-1,1])box(detail,px+s*(fw/2-.037),py-.118,z0,.042,.06,height,skin.trim);
 };
 const mainFins=b.fins.filter(a=>a.main);
 if(skin.hot){
   const q=skin.hot;
   for(const a of mainFins){
     const clr=q.id==='jiahua'&&String(b.id).startsWith('1-')||q.id==='beiqing'||q.id==='chenyuan'?pale:q.id==='wangyun'||q.id==='yihai'?stone:skin.post;
     vertical(a.tx,q.fin,clr,0,ah,y-a.dd-.141);
     if(q.fin>.4)vertical(a.tx-q.fin*.25,.046,ink,0,ah,y-a.dd-.244);
   }
   for(const s of [-1,1]){
     const side=x+s*(w/2-.11);
     vertical(side,q.turn,stone,0,ah,y-.815);
     box(masonry,side,y+d*.62,0,.27,d*(q.id==='yihai'?.78:.43),ah,pale);
     box(metal,side+s*.16,y+.13,0,.084,1.65,ah,skin.post);
   }
   for(let i=1;i<n;i++){
     const z=b.level(i);
     if(q.band&&i%q.band===0){
      box(metal,x,y-1.008,z-.041,w+.19,.138,q.lane,q.accent);
      box(detail,x,y-1.086,z+q.lane-.049,w+.25,.064,.034,skin.trim);
      for(const s of [-1,1])box(metal,x+s*(w/2+.06),y+.05,z-.041,.142,2.16,q.lane,q.accent);
     }
   }
   if(q.art){
     const a=q.art,clad=({stone:pale,brick:stone,bronze:skin.post,silver:'#e4e4e1'})[a.finish];
     const plinth=b.level(Math.min(n-1,a.plinth||0));
     for(const ratio of a.columns){
       const tx=x+w*ratio;
       const nearest=b.fins.reduce((best,k)=>Math.abs(k.tx-tx)<Math.abs(best-tx)?k.tx:best,x+Math.sign(ratio||1)*w*.5);
       const xx=Math.abs(nearest-tx)<Math.min(2.7,w*.057)?nearest:tx;
       if(b.spans.some(u=>Math.abs(xx-x-u.ofs)<1.12))continue;
       const tint=q.id==='oak'&&n<=6?skin.post:clad;
       box(masonry,xx,y-1.076,plinth,a.trimWidth,.24,ah-plinth,tint);
       box(detail,xx-a.trimWidth*.41,y-1.207,plinth,.047,.026,ah-plinth,skin.trim);
       if(q.id==='lijin'||q.id==='lizesan'||q.id==='cyone'){
         for(const s of [-1,1])box(metal,xx+s*a.trimWidth*.32,y-1.216,plinth,.057,.038,ah-plinth,skin.frame);
       }
     }
     if(a.plinth){
       box(masonry,x,y-1.17,plinth-.29,w+.52,.49,.32,pale);
       for(const f of b.fins.filter(v=>v.main))box(masonry,f.tx,y-1.02,0,.475,.46,plinth,pale);
     }
     if(q.id==='oak'){
       for(const sign of [-1,1]){
         box(masonry,x+sign*(w/2+.174),y+rd*.55,plinth,.22,rd*.68,ah-plinth,stone);
         for(let k=plinth+.26;k<ah;k+=.32)box(detail,x+sign*(w/2+.291),y+rd*.55,k,.022,rd*.68,.018,skin.frame);
       }
     }
     if(q.id==='jiuyue'||q.id==='qingyun'){
       for(const sign of [-1,1])for(let f=1;f<=n;f++){
         const depth=rd*.21,span=w*(q.id==='jiuyue'?.424:.376),xx=x+sign*(w*.51-span/2);
         box(masonry,xx,y-.44,b.level(f)-.188,span,1.59,.207,q.accent);
         box(detail,xx,y-1.248,b.level(f)-.074,span,.055,.066,skin.trim);
         box(metal,x+sign*(w*.51-.05),y-.75+depth*.5,b.level(f)-.188,.39,depth,.207,q.accent)
       }
     }
   }
   if(q.id==='yunxi'||q.id==='haichen'||q.art?.round)for(const s of [-1,1])for(let i=0;i<n;i++){
     const z=b.level(i),r=q.art?.round||(q.id==='yunxi'?.94:.71),cx=x+s*(w/2-.26),cy=y-.51;
     for(let k=0;k<12;k++){
      const t=(k+.5)*Math.PI/24,X=cx+s*r*Math.sin(t),Y=cy-r*Math.cos(t);
      box(metal,X,Y,z+.022,r*.15,.105,.24,q.accent,s*t);
      box(detail,X,Y,z+.26,r*.15,.103,.056,skin.trim,s*t);
      box(panes,X-s*.084*Math.sin(t),Y+.084*Math.cos(t),z+.32,r*.139,.034,(i?b.pitch:b.first)-.41,skin.glass[2],s*t);
     }
   }
   for(const core of b.cores)for(const s of [-1,1]){
     box(metal,x+core.ofs+s*1.36,y+d+.15,0,.173,.29,ah,skin.frame)
   }
 }
 if(isHua||isZi||isYu||isZhen||isRun){
  const fw=isHua?.32:isZi?.51:isZhen?.42:isYu?.38:n===3?.58:.33;
  if(isRun&&n>3){
   const width=Math.min(5.5,w*.16);
   for(const sign of [-1,1])vertical(x+sign*(width/2+.1),.28,skin.dark,0,ah,y-.87);
   for(let i=0;i<n;i++){
    const z=b.level(i);
    box(panes,x,y-.81,z+.27,width,.032,b.pitch-.31,'#738690');
    box(metal,x,y-.85,z+.18,width+.11,.082,.15,skin.trim);
    box(metal,x,y-.86,z+.28,.067,.066,b.pitch-.28,skin.dark);
   }
  }
  for(const a of mainFins){
    vertical(a.tx,fw,isHua?skin.dark:isRun&&n===3?stone:skin.post,0,ah,y-a.dd-.105);
    if(isHua||isZhen||isZi)vertical(a.tx+.13,.044,skin.frame,0,ah,y-a.dd-.245);
  }
  for(const s of [-1,1]){
    vertical(x+s*(w*.5-.17),isZi?.54:.34,isHua?skin.frame:pale,0,ah,y-.775);
    if(isYu||isZhen||isZi)box(masonry,x+s*(w/2-.11),y+d*.64,0,.26,d*.46,ah,stone);
  }
  for(let i=1;i<n;i++){
    const z=b.level(i);
    if(isHua||isRun||isZhen||isZi)box(metal,x,y-.945,z-.066,w+.25,.092,isHua?.177:.096,isHua?skin.dark:skin.trim);
    if(isZi){
      box(metal,x,y-.946,z-.078,w+.09,.134,.363,'#5d5045');
      for(const dz of [.005,.112,.234])box(detail,x,y-1.019,z+dz,w+.08,.014,.018,'#a38c72');
     }
     if(isYu||isZi)for(const s of [-1,1]){
      box(metal,x+s*w*.374,y-.946,z-.1,w*.26,.42,.174,skin.frame);
      box(detail,x+s*w*.374,y-1.161,z+.065,w*.26,.064,.036,skin.trim);
    }
  }
 }
 if(isHX){
   for(const a of mainFins){
     vertical(a.tx,.41,skin.post,0,ah,y-a.dd-.035);
     box(metal,a.tx,y-a.dd-.15,0,.115,.078,ah,'#efe8d9')
   }
   for(const s of [-1,1]){
     const side=x+s*(w/2-.128);
     box(metal,side,y-.52,0,.272,.23,ah,skin.trim);
     for(let level=1;level<n;level++)box(metal,x+s*(w/2+.18),y+1.055,level*pitch-.083,.41,3.86,.134,skin.dark)
   }
 }else if(isGX){
   for(const s of [-1,1]){
     const a=mainFins.filter(a=>(a.tx-x)*s>0).sort((a,c)=>Math.abs(a.tx-x-s*w*.24)-Math.abs(c.tx-x-s*w*.24))[0];
     // Use the nearest structural joint for the tall brass surround.
     const fx=a?a.tx:x+s*w*.236;
     vertical(fx,.61,skin.frame,0,h);
     box(metal,fx,y-.961,0,.27,.112,h,skin.post);
     box(detail,fx,y-1.029,0,.044,.037,h,skin.trim);
     box(masonry,x+s*(w*.5-.19),y-.354,0,.37,.436,ah,'#a8a39d')
   }
   box(metal,x,y-.854,.045,w*.52,.33,.415,skin.frame);
   box(metal,x,y-.57,h-.45,w+.94,1.22,.31,skin.post);
   box(metal,x,y-1.194,h-.4,w+.96,.039,.059,skin.trim);
 }else if(isPark){
   for(const a of mainFins){
     vertical(a.tx,.44,'#c4c6ca',0,ah,y-a.dd-.026);
     box(metal,a.tx,y-a.dd-.14,0,.14,.043,ah,'#727478')
   }
   for(const s of [-1,1]){
     box(metal,x+s*(w/2+.225),y+2.86,0,.274,.49,ah,skin.trim);
     for(let level=1;level<n;level++){
       const z=level*pitch;
       box(metal,x+s*(w/2+.212),y+1.07,z+.15,.518,3.86,.168,bronze);
       box(metal,x+s*(w/2+.459),y+1.07,z+.028,.052,3.86,.115,skin.dark)
     }
   }
 }else if(isJX){
   // Ribbed cross-shaped frame with a four-way radius over the podium.
   const row=Math.min(2,n-1)*pitch;
   box(metal,x,y-.834,row-.107,w+.65,.216,.416,skin.frame);
   for(const a of mainFins){
     const px=a.tx;
     vertical(px,.485,skin.post,0,h,y-.846);
     for(const s of [-1,1]){
       box(metal,px+s*.111,y-.989,0,.071,.091,h,skin.trim);
       box(detail,px+s*.066,y-1.014,0,.026,.062,h,skin.dark);
       box(metal,x,y-.982,row+.107+s*.125,w+.66,.088,.065,skin.trim);
       for(const sy of [-1,1])for(let i=0;i<14;i++){
         const t=(i+.5)*Math.PI/28,r=.41;
         box(detail,px+s*(.151+r*(1-Math.cos(t))),y-1.026,row+.086+sy*(.133+r*(1-Math.sin(t)))-.047,.083,.066,.092,skin.trim)
       }
     }
     box(detail,px,y-1.04,row-.028,.212,.072,.26,skin.post);
   }
   for(const core of b.cores)for(const s of [-1,1]){
     const px=x+core.ofs+s*core.width*.14;
     box(masonry,px,y+d+.133,0,.64,.38,h,pale);
     box(metal,px+s*.205,y+d+.346,0,.123,.077,h,skin.trim)
   }
 }else if(isJS){
   const xs=[x-w/2,...b.spans.slice(1).map(a=>x+a.ofs-a.width/2),x+w/2];
   for(const p of xs){
     vertical(p,.586,'#d9d9d4',0,h,y-.802);
     box(metal,p+.142,y-.936,0,.104,.094,h,skin.frame)
   }
   for(const core of b.cores){
     const px=x+core.ofs,tw=Math.min(3.36,core.width*.148);
     box(masonry,px,y+d+.119,3,tw,.296,h-3,'#535658');
     for(let i=0;i<tw/.112;i++)box(detail,px-tw/2+i*.112,y+d+.305,3,.048,.121,h-3,'#90908a');
     for(const s of [-1,1]){
       box(masonry,px+s*(tw/2+.22),y+d+.144,0,.46,.473,h,'#e0dfdc');
       box(metal,px+s*(tw/2+.055),y+d+.399,0,.085,.068,h,skin.frame)
     }
   }
 }
 if(isBT||isYH||isJT||isXH||isFC){
   const width=isBT?.43:isJT?.66:isXH?.51:isYH?.33:.58;
   for(const a of mainFins){
     vertical(a.tx,width,isYH?skin.frame:skin.post,0,ah,y-a.dd-.106);
     box(metal,a.tx+width*.23,y-a.dd-.24,0,.072,.08,ah,isXH?skin.dark:skin.frame)
   }
   for(const s of [-1,1]){
     const edgeX=x+s*(w*.5-.135);
     vertical(edgeX,isFC?.46:.29,isYH?skin.frame:pale,0,ah,y-.67);
     if(isFC||isXH)box(masonry,edgeX,y+d*.62,0,.32,d*.41,ah,stone);
     if(isYH)for(let level=0;level<n;level++){
       const r=level%2?1.17:.62,cx=x+s*(w/2-.095),cy=y-.93;
       for(let k=0;k<10;k++){
         const t=(k+.5)*Math.PI/20;
         const px=cx+s*r*Math.sin(t),py=cy-r*Math.cos(t),z=level*pitch;
         box(metal,px,py,z+.032,r*.17,.114,.24,skin.post,s*t);
         box(metal,px,py,z+1.36,r*.17,.068,.052,skin.frame,s*t);
         box(detail,px,py,z+.23,.033,.033,1.14,skin.dark);
         box(masonry,cx+s*r*.5*Math.sin(t),cy-r*.5*Math.cos(t),z+.064,r*.18,r,.123,stone,s*t)
       }
       box(metal,cx+s*r,cy+.82,level*pitch+.032,.115,1.64,.24,skin.post);
       box(metal,cx+s*r,cy+.82,level*pitch+1.36,.067,1.64,.052,skin.frame)
     }
   }
   if(isXH||isJT)for(const core of b.cores)for(const s of [-1,1])
     box(masonry,x+core.ofs+s*core.width*.147,y+d+.15,0,.53,.38,h,pale);
   const step=isBT?3:isJT?4:isYH?2:isXH?1:5;
   for(let i=step;i<n;i+=step){
     const z=i*pitch;
     box(metal,x,y-(isBT?1.08:.862),z-.091,w+.36,isBT?1.05:.51,isXH?.142:.231,isJT||isYH?skin.frame:skin.post);
     box(detail,x,y-(isBT?1.588:1.119),z+.07,w+.42,.068,.057,skin.trim)
   }
   if(isBT&&!b.isTop)box(metal,x,y-.91,.015,w+.52,1.19,.342,skin.dark);
 }
 if(!b.isTop)for(const core of b.cores){
   const px=x+core.ofs,pw=Math.min(6.2,core.width*.26),py=y+d+2.64;
   const accent=isGX||isHX?skin.post:isJS?'#a28b71':skin.trim;
   // Layered door head and paired fluted stone piers.
   for(const s of [-1,1]){
     const px1=px+s*(pw*.5-.14);
     box(masonry,px1,py-1.34,.11,.536,.486,2.82,pale);
     for(let k=-3;k<=3;k++)box(detail,px1+k*.067,py-1.072,.15,.026,.068,2.68,k===0?accent:stone);
     box(detail,px1+s*.232,py-1.036,.12,.033,.048,2.73,'#f3dab1')
   }
   box(metal,px,py+.022,2.986,pw+1.33,.124,.138,accent);
   box(detail,px,py+.099,2.971,pw+1.33,.048,.033,skin.dark);
   if(isPark)for(let k=0;k<(pw+.86)/.074;k++)box(detail,px-(pw+.86)/2+k*.074,py+.106,2.853,.022,.03,.264,'#bfbeb8')
 }

}
function crowns(){
 if(!b.under){
   const screen=(mid,width,height,fg,back,depth=.58,pitch=.26)=>{
     box(masonry,mid,y+depth,h+.038,width,.34,height,back);
     const count=Math.ceil(width/pitch);
     for(let i=0;i<=count;i++)box(metal,mid-width/2+i*width/count,y+depth-.298,h+.04,.083,.37,height,fg);
     box(metal,mid,y+depth-.074,h+height+.018,width+.34,1.032,.154,fg);
     box(detail,mid,y+depth-.59,h+height+.108,width+.37,.089,.056,skin.trim);
   };
   if(skin.hot){
     const q=skin.hot;
     const t=q.id==='wangyun'?1.29:.77;
     if(q.id==='haichen')for(const s of [-1,1])for(let j=0;j<18;j++){
       const span=w*.19/18,lift=.57*((j+.5)/18)**2;
       for(const [dz,clr] of [[0,skin.dark],[.14,skin.post],[.25,skin.trim]])box(metal,x+s*(w*.315+(j+.5)*span),y-.27,h+lift+dz,span+.02,1.21,.14,clr)
     }
     if(q.crest===1)screen(x,w*q.cap,q.rise,skin.frame,skin.dark,t,.254);
     if(q.crest===2)for(const s of [-1,1])screen(x+s*w*.269,w*q.cap*.485,q.rise,skin.post,skin.dark,t,.238);
       if(q.art){
         const a=q.art,kind=a.cap;
         const roofCap=(cx,width,z,depth,clr)=>{
           box(metal,cx,y-.24,z,width,depth,.21,clr);
           box(detail,cx,y-.248-depth*.5,z+.142,width,.056,.08,skin.trim);
           box(detail,cx,y-.22-depth*.5,z-.094,width-.06,.17,.095,skin.dark)
         };
         if(kind==='pair'||kind==='split'||kind==='brick'){
           const ratio=q.id==='yujing'?.31:kind==='brick'?.369:.463;
           for(const sign of [-1,1]){
             const xx=x+sign*w*(q.id==='yujing'?.252:.26);
             roofCap(xx,w*ratio+.18,h+q.rise,2.06,kind==='brick'?stone:pale);
             for(const side of [-1,1])box(masonry,xx+side*(w*ratio*.5-.199),y-1.053,h-.12,.408,.45,q.rise+.164,kind==='brick'?stone:pale);
           }
         }
         if(kind==='lightbox'||kind==='stepped'||kind==='bays'){
           const centers=kind==='bays'?[-.347,0,.347]:[-.23,.23];
           for(const frac of centers){
             const xx=x+w*frac,span=w*(kind==='bays'?.148:kind==='stepped'?.284:.32);
             const rise=q.rise*(frac===0?1.33:1);
             box(panes,xx,y+.21,h,span,.66,rise,kind==='lightbox'?'#f4ddb0':skin.glass[1]);
             for(let j=0;j<=8;j++)box(metal,xx+span*(j/8-.5),y-.19,h,.095,.24,rise,skin.frame);
             roofCap(xx,span+.32,h+rise,1.33,q.accent)
           }
         }
         if(kind==='slab'||kind==='flush')roofCap(x,w+.69,h+.341,kind==='slab'?2.55:1.31,kind==='slab'?skin.post:pale);
       }
     for(let j=0;j<3;j++){
       const inset=.055+j*.128;
       box(metal,x,y+d*.5,h+.02+j*.13,w-2*inset,d-2*inset,.134,[skin.dark,q.accent,skin.trim][j]);
     }
   }
   if(isHX){
     screen(x-w*.341,w*.306,1.13,'#ac8860','#4b3e32',.265,.404);
     screen(x+w*.233,w*.478,1.48,'#b79065','#4b3e32',.277,.424);
     box(metal,x+w*.233,y+.29,h+1.649,w*.478+.68,1.63,.132,skin.post);
     box(metal,x-w*.341,y+.29,h+1.295,w*.306+.67,1.61,.128,skin.post);
   }
   if(isRun&&n===3){
     // A shallow hipped cap above the simplified low-rise volume.
     for(let j=0;j<16;j++){
       const t=j/16;
       box(metal,x,y+d*.5,h+j*.073,w-d*t*.62,d-d*t*.93,.083,j%3===0?'#514942':'#433d38');
     }
     box(metal,x,y+d*.5,h+1.17,w-d*.63,.33,.12,skin.frame);
   }else if(isRun||isYu||isZi||isHua||isZhen){
     // The projection is supplied by Site.eaves. Keep decorative bands on the roof itself.
     for(let j=0;j<(isZi?3:2);j++){
       const inset=.04+.075*j;
       box(metal,x,y+d/2,h+.06+j*.155,w-inset*2,d-inset*2,.14,j===0?skin.dark:skin.frame);
       box(detail,x,y+inset,h+.174+j*.155,w-inset*2,.07,.043,skin.trim);
     }
     box(masonry,x,y+d/2,h+(isZi?.517:.362),w-.21,d-.24,.038,isHua?'#b6afa5':isZhen?'#b8b8b6':'#d1cec7');
     if(isYu||isZhen)screen(x,w*(isYu?.74:.36),.82,skin.post,skin.dark,1.03,.23);
   }
   if(isBT)screen(x,w*.78,1.05,skin.frame,skin.dark,.47,.238);
   if(isXH)screen(x,w*.61,.77,edge,skin.dark,.82,.254);
   if(isYH||isJT||isFC||isBT||isXH){
     const levels=isYH?4:isJT?3:2;
     for(let i=0;i<levels;i++){
       const over=(isXH?.78:isFC?.41:.57)+i*.22;
       box(metal,x,y-.14,h+.038+i*.184,w+over*2,1.7+over,.125,i===levels-1?(isXH?edge:skin.trim):skin.frame);
       box(detail,x,y-.995-over/2,h+.017+i*.184,w+over*2,.066,.033,skin.dark);
     }
   }
   if(isGX)screen(x,w*.611,.88,skin.post,skin.dark,1.06,.217);
   if(isJX){
     for(let k=0;k<4;k++)box(metal,x,y+.15,h+.081+k*.207,w*(.81+.009*k),.89+k*.146,.146,k===3?skin.trim:skin.frame);
     for(const s of [-1,1])box(metal,x+s*w*.405,y+.39,h,.158,2.46,.87,skin.post);
   }
   if(isPark)screen(x,w*.655,.637,skin.trim,'#6e747b',.67,.176);
   if(isJS){
     const span=w*.677,count=Math.max(2,Math.round(span/7));
     box(panes,x,y+.047,h+.041,span,.127,1.38,'#445567');
     for(let j=0;j<=count*4;j++){
       const p=x-span/2+span*j/(count*4);
       box(metal,p,y-.062,h,.05,.093,1.451,ink);
       if(j%4===0)box(metal,p,y-.075,h,.23,.29,1.547,skin.frame)
     }
     box(metal,x,y-.026,h+1.41,span+.27,.45,.168,skin.frame)
   }
 }
}
function swept(){
 if(isGX){
   // Second cornice sweeps up towards both ends. Surface built from four folded profiles.
   const b=house.b,hw=b.w*.352,origin=b.top+.984;
   const profiles=[[-.17,.01,'#6e5036'],[-.83,.11,'#a17449'],[-.92,.23,'#edc58f'],[-.92,.34,'#d1a478'],[3.84,.34,'#a68966'],[3.84,0,'#68523d'],[-.17,.01,'#68523d']];
   const point=(i,j)=>{
     const s=i/32-1,[dy,dz]=profiles[j],lift=.744*s*s+.28*Math.pow(s,8);
     const [px,py]=Site.xy(b,b.x+s*hw,b.front+dy);
     return [px,origin+dz+lift,-py]
   };
   for(let i=0;i<64;i++)for(let j=0;j<profiles.length-1;j++){
     const k=pos.length/3;c.set(profiles[j][2]);
     for(const p of [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]){
      pos.push(...p);colors.push(c.r,c.g,c.b)
     }
     indices.push(k,k+1,k+2,k,k+2,k+3)
   }
 }
}
module.exports=function refine(html,id){
 if(!paint[id])throw Error('unknown skin');
 const swap=(before,after)=>{if(!html.includes(before))throw Error(id+' missing '+before.slice(0,50));html=html.replace(before,()=>after)};
 swap('const [stone,bronze,ink,edge,pale]=PROJECT.paint;',
  'const skin='+JSON.stringify(paint[id])+';const [stone,bronze,ink,edge,pale]=skin.skin;'+
  'const [isHX,isGX,isPark,isJX,isJS,isBT,isYH,isJT,isXH,isFC,isRun,isZi,isHua,isYu,isZhen]=' +JSON.stringify(['haixu','guanxi','park','jingxu','jiushu','hejing','jiuyuan','jiatang','xinghuan','fangcheng','runyuan','zijing','jinghua','yuhai','zhenyun'].map(k=>k===id))+';');
 swap("'#ab7350':edge","'#ab7350':skin.post");
 swap("'#cabfb0':'#979996'","'#cabfb0':isJX?pale:stone");
 swap(html.match(/const paneColors=\[[^\]]+\];/)[0],'const paneColors=skin.glass;');
 swap('const ledge=b.isTop?[0]:[n-Math.min(n,2),n];','const ledge=(isJX||isPark)&&!b.isTop?[n]:[];');
 swap('const casing=Math.min(.83,sw*(j===1?.16:.13));','const casing=Math.min(isJX?.96:isJS?.44:.78,sw*(isJX?.209:isJS?.104:j===1?.16:.13));');
 const row=html.includes('const z=b.level(f),pitch=')?'const z=b.level(f),pitch=f?b.pitch:b.first,gh=pitch-.56;':'const z=f*pitch,gh=pitch-.56;';
 swap(row,row+body(railings));
 swap('const topY=b.crown?ah:ah-pitch;',(html.includes('b.level(f)')?body(frames).replaceAll('level*pitch','b.level(level)').replaceAll('i*pitch','b.level(i)'):body(frames))+'\n   const topY=b.crown?ah:ah-pitch;');
 const old=html.match(/if\(!b\.under\)\{\s*\/\/ Fine open screen[\s\S]*?\n   \}/)[0];
 swap(old,body(crowns));
 swap('const pos=[],colors=[],indices=[];\n     for(const cap of Site.eaves.sets[q]){','const pos=[],colors=[],indices=[];'+body(swept)+'\n     for(const cap of Site.eaves.sets[q]){');
 swap('c.set(col);\n         for(const p of [a,b,d,e])','c.set(col==="#d4c6ae"||col==="#c3b395"?skin.post:col==="#ece5d6"?skin.trim:col);\n         for(const p of [a,b,d,e])');
 return html;
};

