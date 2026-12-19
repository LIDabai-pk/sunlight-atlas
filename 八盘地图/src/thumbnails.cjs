'use strict';
// Keep source artwork untouched. Only the release copies use these settings.
const fs=require('node:fs'), path=require('node:path');
const {createHash}=require('node:crypto'), {execFileSync}=require('node:child_process');
const profiles={
  facade:  {width:640,quality:77},
  preview: {width:1024,quality:76},
  audit:   {width:480,height:400,quality:78}
};

// The checked-in cache keeps the synchronous, Node-only rebuild reproducible.
// A changed source or profile gets a fresh derivative, never a second lossy pass.
module.exports=function thumbnail(kind,source){
  const settings=profiles[kind];
  if(!settings)throw Error('未知缩略图类别 '+kind);
  const key=createHash('sha256').update(JSON.stringify(settings)).update(source).digest('hex').slice(0,24);
  const dir=path.join(__dirname,'thumbnail-cache'), output=path.join(dir,kind+'-'+key+'.webp');
  if(!fs.existsSync(output)){
    fs.mkdirSync(dir,{recursive:true});
    const bytes=execFileSync(process.execPath,[__filename,kind],{
      input:source,windowsHide:true,maxBuffer:8*1024*1024
    });
    if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('缩略图编码失败 '+kind);
    fs.writeFileSync(output,bytes);
  }
  return fs.readFileSync(output);
};

if(require.main===module){
  const {width,height,quality}=profiles[process.argv[2]];
  require('sharp')(fs.readFileSync(0))
    .resize({width,height,fit:'inside',withoutEnlargement:true})
    .webp({quality,effort:5}).toBuffer()
    .then(bytes=>process.stdout.write(bytes))
    .catch(err=>{console.error(err);process.exitCode=1});
}
