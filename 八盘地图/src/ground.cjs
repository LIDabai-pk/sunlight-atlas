// Visual detail on existing plinths, north-side service bays and low public blocks.
const body=fn=>fn.toString().slice(fn.toString().indexOf('{')+1,-1);
function base(){
 const H=b.grade;
 for(const s of [-1,1]){
   const py=b.y+s*d*.5;
   box(masonry,x,py+s*.03,.01,w+.032,.076,H-.01,stone);
   box(metal,x,py+s*.076,Math.max(.01,H-.245),w+.31,.17,.182,skin.frame);
   box(metal,x,py+s*.098,.022,w+.19,.207,.195,skin.dark);
   const cnt=Math.ceil(w/1.16);
   for(let i=1;i<cnt;i++)
     box(detail,x-w/2+w*i/cnt,py+s*.079,.16,.019,.03,H-.21,skin.dark);
   for(let z=.58;z<H-.25;z+=.54)
     box(detail,x,py+s*.079,z,w,.024,.012,skin.dark);
   for(const span of b.spans){
     const mx=x+span.ofs;
     for(const a of [-1,1]){
       box(masonry,mx+a*(span.width*.5-.257),py+s*.161,.08,.5,.342,H-.17,pale);
       box(metal,mx+a*(span.width*.5-.464),py+s*.347,.113,.069,.057,H-.222,skin.frame)
     }
     if(H>1.6){
       const sw=Math.min(span.width*.48,5.28),zh=Math.min(.77,H*.258);
       const z=H-zh-.55;
       box(masonry,mx,py+s*.11,z,sw,.139,zh,skin.dark);
       for(let k=0;k<sw/.107;k++)
         box(detail,mx-sw/2+k*.107,py+s*.202,z,.035,.089,zh,skin.post);
       box(metal,mx,py+s*.187,z-.074,sw+.21,.224,.077,skin.trim)
     }
   }
   const px=x+s*w/2;
   box(masonry,px+s*.032,b.y,0,.075,d,H,stone);
   box(metal,px+s*.071,b.y,H-.243,.166,d+.16,.178,skin.frame);
   for(let z=.58;z<H-.25;z+=.54)
    box(detail,px+s*.079,b.y,z,.024,d,.012,skin.dark)
 }
}
function publicBlocks(){
 if(h>2.36&&w>2.7&&d>2.7){
  const piece=(dx,dy,dz,sw,sd,sh,color,side=false)=>{
    if(side)[dx,dy,sw,sd]=[dy,dx,sd,sw];
    box(decor,x+Math.cos(r)*dx-Math.sin(r)*dy,y+Math.sin(r)*dx+Math.cos(r)*dy,z+dz,sw,sd,sh,color,r)
  };
  const floors=Math.max(1,Math.round(h/3.75)),ph=h/floors;
  for(const side of [false,true]){
   const width=side?d:w,depth=side?w:d,ncols=Math.max(2,Math.round((width-.62)/2.11)),cw=(width-.62)/ncols;
   for(const s of [-1,1]){
    for(let f=0;f<floors;f++){
     const base=f*ph,gy=s*(depth/2+.047);
     for(let k=0;k<ncols;k++){
       const px=(k+.5-ncols/2)*cw,special=(k%5===0&&ncols>4);
       piece(px,gy,base+.27,cw-.042,.086,ph-.68,special?skin.dark:['#536570','#3f535c','#53626c'][k%3],side);
       piece(px-cw*.5,gy+s*.036,base+.184,.083,.178,ph-.51,skin.frame,side);
       if(special){
         for(let j=0;j<cw/.13;j++)piece(px+cw/2-.041-j*.13,gy+s*.087,base+.31,.042,.088,ph-.82,skin.post,side)
       }else{
         piece(px,gy+s*.064,base+ph-.99,cw,.058,.046,ink,side);
         piece(px,gy+s*.058,base+.27,.043,.051,ph-.68,ink,side);
       }
     }
     for(const e of [-1,1])piece(e*(width*.5-.19),gy+s*.077,base,.451,.25,ph,pale,side);
     piece(0,gy+s*.065,base,width+.23,.26,.268,stone,side);
     piece(0,gy+s*.125,base+ph-.348,width+.51,.474,.23,skin.frame,side);
     piece(0,gy+s*.156,base+ph-.135,width+.56,.538,.067,skin.trim,side)
    }
   }
  }
  if(w>6&&d>5){
    piece(0,0,h+.021,w-.15,d-.15,.112,'#aba9a0');
    for(let k=0;k<3;k++){
      piece((k-1)*1.23,d*.21,h+.115,.99,.67,.445,'#a39f92');
      piece((k-1)*1.23,d*.21,h+.561,1.04,.69,.066,'#d0cdc3')
    }
  }
 }
}
function service(){
 // Frame casements separately on the north face, keeping the service grilles visible.
 const frameX=px+sign*.087*ww,active=ww*.106;
 for(const ss of [-1,1]){
   box(metal,tx+ss*ww*.07,back+.128,z+.531,.075,.09,pitch-.76,ink);
   box(detail,frameX+ss*(active*.5-.053),y+d+.123,z+.605,.068,.068,pitch-.937,ink)
 }
 box(detail,tx,back+.135,z+pitch-.83,ww*.136,.055,.044,ink);
 box(metal,frameX,y+d+.113,z+.60,.053,.088,pitch-.931,ink);
 box(detail,frameX,y+d+.124,z+pitch-.84,active,.062,.042,ink);
 box(detail,tx,back+.358,z+.372,ww*.212,.064,.044,skin.trim);
 box(detail,tx,back+.38,z+.057,ww*.212,.064,.054,skin.dark);
 if(isPark||isGX){
   const span=ww*.194;
   box(metal,tx,back+.367,z+1.328,span,.067,.047,ink);
   const count=Math.ceil(span/.161);
   for(let i=0;i<=count;i++)box(detail,tx-span/2+span*i/count,back+.37,z+.377,.024,.036,.968,ink);
 }
}
module.exports=html=>{
 const put=(a,b)=>{if(!html.includes(a))throw Error('No matching geometry for '+a);html=html.replace(a,()=>b)};
 put("box(shell,x,b.y,0,w,d,b.grade,'#aaa397');","box(shell,x,b.y,0,w,d,b.grade,'#aaa397');if(b.grade>.32){"+body(base)+"}");
 put("const ac=px+sign*.23*ww;",body(service)+"const ac=px+sign*.23*ww;");
 const old=html.match(/if\(h>2\.5\)for\(let f=0;f<Math\.max\(1,Math\.floor\(h\/3\.6\)\);f\+\+\)\{[^}]*\}/)[0];
 put(old,body(publicBlocks));
 return html
}
