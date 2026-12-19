'use strict';
// 本机预览仅服务网站版入口与当前清单中的静态资源。
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.join(__dirname,'网站版');
function start(port=0){
 const server=http.createServer((req,res)=>{
  let file=req.url.split('?')[0].slice(1)||'index.html';
  if(!['GET','HEAD'].includes(req.method)||!(file==='index.html'||/^assets\/[a-z\d-]+\.(bin|jpg|png|webp)$/.test(file))){
   res.writeHead(404);res.end();return
  }
  fs.readFile(path.join(root,file),(err,b)=>{
   if(err){res.writeHead(404);res.end();return}
   const type={'.bin':'application/octet-stream','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.html':'text/html;charset=utf-8'}[path.extname(file)];
   res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'X-Content-Type-Options':'nosniff','Cache-Control':file==='index.html'?'no-cache':'public,max-age=31536000,immutable'});
   res.end(req.method==='HEAD'?null:b);
  })
 });
 return new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',()=>ok({server,url:'http://127.0.0.1:'+server.address().port+'/'})))
}
if(require.main===module)start(+process.argv[2]||8178).then(({url})=>console.log(url));
module.exports=start;
