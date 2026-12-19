'use strict';

// This patch runs on the two bundled scene builders, after the geometric
// model and sunlight engine. Keep the original footprints and pane sampling.
module.exports=function oldskin(html,id){
  if(id==='yunjing'&&html.includes('YJ south:'))return html;
  if(!['haiyan','yunjing'].includes(id)||html.includes('function claddingRibbon('))return html;
  const hai=id==='haiyan';
  const start=html.indexOf('function makeScene(canvas) {');
  const stop=html.indexOf(' for(const a of Site.amenities){',start);
  if(start<0||stop<=start)throw Error(id+' 无法定位场景');
  let source=html.slice(start,stop);
  const patch=(from,to)=>{
    const index=source.indexOf(from);
    if(index<0||index!==source.lastIndexOf(from))throw Error(id+' 立面插入点异常 '+from.slice(0,64));
    source=source.slice(0,index)+to+source.slice(index+from.length);
  };
  const range=(first,last,next)=>{
    const i=source.indexOf(first),j=source.indexOf(last,i);
    if(i<0||j<=i)throw Error(id+' 立面区间异常 '+first);
    patch(source.slice(i,j),next+'\n');
  };

  range(' const stone=',hai?' // Only the display colours':' const picks=',hai?
  " const stone='#898889',bronze='#65504a',ink='#302729',edge='#ebbb8b',pale='#85848a';\n"+
  " const facadePaint={'#b28264':'#676874','#775441':'#504343','#ab7350':'#535157','#cabfb0':'#787477','#e0dcd2':'#686468','#435462':'#38475a'};":
  " const stone='#888e97',bronze='#878d98',ink='#19202c',edge='#d4d5d6',pale='#979da7';\n"+
  " const facadePaint={'#b28264':'#9ba0ab','#775441':'#484c55','#ab7350':'#bcae9a','#cabfb0':'#858995','#e0dcd2':'#8f95a0','#435462':'#1c2839'};");
  range(' const paneColors=',' const glass=()=>',hai?
  " const paneColors=['#8aa8c4','#93aec7','#748dba','#819fbe','#6a839e','#a3bbd0','#87a4bd'];":
  " const paneColors=['#16283b','#173453','#0a1525','#152334','#12253d','#1d3853','#172333'];");
  patch('outgoingLight+=vec3(.029,.042,.056)*smoothstep(.18,.85,level);',
    hai?'outgoingLight+=vec3(.045,.061,.087)*smoothstep(.18,.85,level);':
    'outgoingLight*=vec3(.64,.68,.74);outgoingLight+=vec3(.003,.012,.024)*smoothstep(.18,.85,level);');
  if(!hai){
    patch('if(drapeStyle.x<.68){','if(drapeStyle.x<.48){');
    patch('panels*(.41+.25*band)','panels*(.28+.15*band)');
    patch('reflStrength*(.255+.48*grazing)','reflStrength*(.136+.38*grazing)');
    patch('vec3(.40,.53,.62),vec3(.085,.24,.46)','vec3(.15,.24,.37),vec3(.031,.17,.46)');
  }
  patch(' const condenserPlane=new T.PlaneGeometry(1,1);',
        ' const condenserPlane=new T.PlaneGeometry(1,1);\n '+claddingRibbon.toString()+'\n '+(hai?haiyanEntrance.toString():''));
  range('   for(const {tx,dd,ww,main} of b.fins){','   for(const bay of b.bays){',
    '   const ribbon={p:[],c:[]};\n   ('+(hai?haiyanPiers:yunjingPiers).toString()+')();');
  patch('   houses.push({b,body,trim,finish,windows,fine});',
    '   if(ribbon.p.length){\n'+
    '     const g=new T.BufferGeometry();\n'+
    "     g.setAttribute('position',new T.Float32BufferAttribute(ribbon.p,3));\n"+
    "     g.setAttribute('color',new T.Float32BufferAttribute(ribbon.c,3));\n"+
    '     g.computeVertexNormals();const curved=new T.Mesh(g,capM);curved.receiveShadow=true;\n'+
    '     curved.position.y=b.base;finish.add(curved);\n'+
    '   }\n   houses.push({b,body,trim,finish,windows,fine});');

  const bandAt='       box(metal,px,lip+.025,z+.31,sw,.124,.058,edge);';
  patch(bandAt,hai?
    "       box(metal,px,lip+.019,z+.293,sw,.145,.079,edge);\n"+
    "       box(detail,px,lip-.039,z+.277,sw,.037,.017,'#784c38');\n"+
    "       if(f)box(metal,px,lip+.08,z-.132,sw,.23,.061,'#875838');\n"+
    "       if(f&&sw>3.85)for(const s of [-1,1])box(detail,px+s*sw*.25,lip-.005,z+.015,.011,.016,.258,'#44434a');":
    "       box(metal,px,lip+.012,z+.295,sw,.171,.066,edge);\n"+
    "       box(detail,px,lip-.042,z+.249,sw,.033,.046,'#626773');\n"+
    "       if(f)box(detail,px,lip-.011,z+.042,sw,.037,.038,'#747984');");
  if(hai){
    range("     box(metal,px,threshold+capLength/2,soffit,pw+1.19","   }\n   // Top storey",
      '     haiyanEntrance(ribbon,metal,masonry,detail,px,threshold,entry,capLength,pw,soffit);');
    patch("box(masonry,pierX,entry+.04,.15,.47,.29,soffit-.15,'#66655c')",
          "box(masonry,pierX,entry+.04,.15,.47,.29,soffit-.15,'#b3a89e')");
    patch("box(detail,pierX,entry+.22,.90,.15,.14,1.21,'#302e2b')",
          "box(detail,pierX,entry+.22,1.65,.123,.14,.91,'#432c26')");
    patch("box(detail,pierX,entry+.304,.99,.085,.055,1.02,'#ffdfa4')",
          "box(detail,pierX,entry+.304,1.72,.076,.055,.79,'#f4c288')");
  }else{
    patch("h,.068,.11,.78,'#8e8d89'","h,.091,.162,.78,'#edeff5'");
    patch('h+.735,w*.28+.08,.165,.067,edge','h+.735,w*.28+.08,.165,.067,"#f4f5f7"');
    patch("h,w*.568,.46,.52,'#646c75'","h,w*.568,.46,.52,'#52627b'");
  }
  const palette=hai?
    {'#282d32':'#302327','#383c3e':'#463331','#41464a':'#423332','#574735':'#724630','#e5cda5':'#ce8e5d',
     '#b59c78':'#696971','#b29a78':'#63636d','#a18a6d':'#64646c','#c5c7c6':'#929194','#a48a66':'#82563b',
     '#bfa88c':'#93735a','#c7ab83':'#b18b67','#b69c7b':'#c49a73','#816f57':'#44434a'}:
    {'#d7bd95':'#bec2cd','#c7ab83':'#a6a9b1','#b7b5ac':'#b4b9c4','#c5c7c6':'#9096a0','#b3aeaa':'#9ba0ab',
     '#a18a6d':'#989fa8','#bfa88c':'#98a0aa','#816f57':'#646b77','#463b39':'#273140','#ddd6c8':'#babfca',
     '#614f3b':'#373d4a','#897861':'#757883','#977d60':'#797f8d','#948065':'#838790','#a5a29e':'#9da2ad'};
  source=source.replace(/#[\da-f]{6}/gi,color=>palette[color]||color);
  return html.slice(0,start)+source+html.slice(stop);
};

// Sweep the two edges of a curved front profile between two setbacks.
// One vertex-colour mesh per house, parented to its normal visibility group.
function claddingRibbon(out,rows,y0,y1,front,side){
  const face=(a,b,c,d,color)=>{
    const tint=new T.Color(color);
    for(const v of [a,b,c,c,d,a]){
      out.p.push(...v);out.c.push(tint.r,tint.g,tint.b);
    }
  };
  const closed=Math.hypot(rows.at(-1)[0]-rows[0][0],rows.at(-1)[1]-rows[0][1])<1e-6;
  let prev;
  for(const row of rows){
    const [u,z,v,w]=row;
    const next=[[u,z,-y0],[v,w,-y0],[v,w,-y1],[u,z,-y1]];
    if(prev){
      // Keep face normals pointing outwards for the directional snow mask.
      const flip=((u-prev[0][0])*(w-z)-(z-prev[0][1])*(v-u))*(y1-y0)<0;
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        const shade=j===0?front:side;
        if(flip)face(prev[j],prev[k],next[k],next[j],shade);
        else face(prev[j],next[j],next[k],prev[k],shade);
      }
    }else if(!closed)face(...next,side);
    prev=next;
  }
  if(!closed)face(...prev,side);
}

function haiyanPiers(){
  // Smoked-stone uprights with bronze reveals, fine ribs and enamel buckles.
  const support=b.trim.filter(a=>a.color==='#e0dcd2').map(a=>({tx:a.x,dd:a.d,ww:a.w,main:true,joint:true}));
  for(const {tx,dd,ww,main,joint} of b.fins.concat(support)){
    const face=y-dd,outer=y-(joint?.583:main?.857:.608);
    for(const s of [-1,1]){
      box(metal,tx+s*(ww*.5-.025),face-.026,.026,.056,.073,ah-.026,'#a16c4e');
      box(detail,tx+s*(ww*.5-.061),face-.058,.026,.016,.025,ah-.026,'#f2bf86');
      if(main)for(let j=0;j<3;j++)
        box(detail,tx+s*(.035+.038*j),face-.023,0,.014,.058,ah,'#76727a');
    }
    for(let f=1;f<n;f++){
      const z=f*pitch;
      box(detail,tx,outer+.095,z-.091,ww+.018,.185,.424,'#65656f');
      if(!main)continue;
      box(metal,tx,outer,z-.117,.199,.071,.489,'#d49b65');
      box(detail,tx,outer-.042,z-.072,.132,.024,.391,'#90372d');
      box(detail,tx,outer-.062,z-.156,.123,.047,.098,'#523225');
      box(detail,tx,outer-.041,z-.456,.087,.049,.296,'#a5714f');
      box(detail,tx,outer-.071,z-.416,.049,.024,.227,'#50332f');
    }
  }
}

function haiyanEntrance(out,metal,masonry,detail,px,threshold,entry,len,pw,h){
  const front=threshold+len;
  box(metal,px,threshold+len/2-.12,h,pw+.13,len-.26,.146,'#443531');
  const profile=(height,thickness,y0,y1,c1,c2)=>{
    const rows=[];
    for(let i=-18;i<=18;i++){
      const u=i/18,s=px+u*(pw/2+.655),z=h+height+.146*Math.pow(u,6);
      rows.push([s,z,s,z+thickness]);
    }
    claddingRibbon(out,rows,y0,y1,c1,c2);
  };
  profile(-.015,.185,front,threshold,'#46342e','#624334');
  profile(.004,.031,front+.029,threshold-.007,'#edbf84','#966b50');
  profile(.084,.097,front+.032,threshold-.016,'#d9a36a','#bb8761');
  profile(.181,.026,front+.055,threshold-.034,'#ffe0a7','#cc9469');
  box(detail,px,entry+.12,h-.23,pw-.85,.133,.194,'#49322a');
  box(detail,px,entry+.198,h-.095,pw-.87,.048,.028,'#d5a66c');
  box(masonry,px,entry+.084,2.35,pw-.97,.126,.267,'#3c302c');
  for(const s of [-1,1]){
    box(detail,px+s*(pw/2-.42),entry+.213,.15,.056,.045,h-.16,'#674635');
    box(detail,px+s*(pw/2-.42),entry+.239,.15,.023,.022,h-.16,'#d2a675');
    box(detail,px+s*(pw/2-.23),entry+.123,.15,.526,.31,.161,'#483932');
    box(detail,px+s*(pw/2-.23),entry+.123,h-.09,.542,.348,.09,'#9d7855');
  }
  const ring=[];
  for(let i=0;i<=8;i++){
    const a=(i+.5)*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
    ring.push([px+dx*.111,1.3+dz*.111,px+dx*.181,1.3+dz*.181]);
  }
  claddingRibbon(out,ring,entry+.236,entry+.185,'#bb5234','#bc8156');
}

function yunjingPiers(){
  // Alternate termination levels match the stepped framing seen from the south.
  let index=0;
  for(const {tx,dd,ww,main} of b.fins){
    if(!main){
      for(const s of [-1,1])box(detail,tx+s*.093,y-dd-.014,.04,.044,.047,ah-.04,'#aeb3be');
      continue;
    }
    const level=n>4?[n-2,n,n-1,n-2][index++%4]:n;
    const z=Math.min(ah-.29,level*pitch+.132),face=y-.916,r=.72;
    const height=z-r;
    box(metal,tx,face+.116,.015,.435,.236,height+.11,'#b9aa98');
    box(detail,tx,face-.012,.015,.181,.052,height+.07,'#958671');
    for(const s of [-1,1]){
      box(metal,tx+s*.168,face+.022,.02,.134,.111,height-.02,'#e7d7bb');
      box(detail,tx+s*.196,face-.044,.02,.041,.031,height-.02,'#fff2d5');
      const rows=[];
      for(let i=0;i<=16;i++){
        const a=i*Math.PI/32,c=Math.cos(a),k=Math.sin(a);
        const x=tx+s*(.168+r),lo=r-.073,hi=r+.073;
        rows.push([x-s*lo*c,height+lo*k,x-s*hi*c,height+hi*k]);
      }
      const ext=Math.min(2.14,Math.max(1.14,(w*.5-s*(tx-x))*.84));
      rows.push([tx+s*ext,z-.073,tx+s*ext,z+.073]);
      claddingRibbon(ribbon,rows,face-.0335,face+.152,'#e7d7bb','#a3917c');
    }
    box(metal,tx,face+.067,height,.197,.185,r+.052,'#baa993');
  }
}
