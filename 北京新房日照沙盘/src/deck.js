// Sun rays from the lower parcels rise through the outer edge of the raised plot.
// Points on the deck itself are above the capped prisms. No opaque bounding rectangle.
for(const index of C.deck.plots){
 const ring=plots[index],h=C.deck.height;
 if(!(h>0&&ring?.length>=3))throw Error('上盖几何缺失');
 for(let i=0;i<ring.length;i++){
   const [x,y]=ring[i],[a,b]=ring[(i+1)%ring.length],w=Math.hypot(a-x,b-y);
   if(w<.01)continue;
   blocks.push({id:'车辆段上盖',x:(x+a)/2,y:(y+b)/2,w:w+.04,d:.2,base:0,h,
    angle:Math.atan2(b-y,a-x)*180/Math.PI,slab:true,deck:true});
 }
}
