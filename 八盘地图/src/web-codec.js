// 地图使用原始整米坐标。逐线记录点数，按相邻点的坐标差解码。
function restoreRoads(bytes){
 let pos=0;
 const read=()=>{
  let bits=0,shift=0;
  while(pos<bytes.length&&shift<32){
   const val=bytes[pos++];bits|=(val&127)<<shift;
   if(!(val&128))return bits>>>0;
   shift+=7;
  }
  throw Error('路网数据不完整');
 };
 const len=read(),info=JSON.parse(new TextDecoder().decode(bytes.subarray(pos,pos+len)));
 pos+=len;
 const groups={};
 for(const [key,n] of info.keys){
  const lines=groups[key]=[];
  for(let j=0;j<n;j++){
   const coords=[],count=read();
   for(let i=0;i<count;i++){
    const a=read();coords.push(((a>>>1)^-(a&1))+(i<2?0:coords[i-2]));
   }
   lines.push(coords);
  }
 }
 if(pos!==bytes.length)throw Error('路网尺寸不匹配');
 return info.labels?{groups,labels:info.labels}:groups;
}
