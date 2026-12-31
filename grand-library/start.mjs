// Local Rulebook launcher. Serve only generated files on loopback.
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await import('./build.mjs');
await import('./check.mjs');
const mime={gz:'application/gzip',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',woff:'font/woff',woff2:'font/woff2',webp:'image/webp',mp4:'video/mp4'};
const assets=new Map();
for(const entry of readdirSync('dist',{recursive:true})){
 const type=mime[entry.split('.').pop()];
 if(type)assets.set('/'+entry.replaceAll('\\','/'),{type,bytes:readFileSync('dist/'+entry)});
}
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0];
 const asset=assets.get(path==='/'?'/index.html':path);
 if(!asset||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end();
 const {type,bytes}=asset;
 const headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-cache'};
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 if(range){
  const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+bytes.length}).end();
  return res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length,'Content-Length':end-start+1}).end(bytes.subarray(start,end+1));
 }
 res.writeHead(200,{...headers,'Content-Length':bytes.length}).end(bytes);
});
const container=process.argv.includes('--container');
server.listen(container?8000:0,container?'0.0.0.0':'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port;
 console.log('Open '+url+'   |   Press Ctrl+C to stop.');
 if(process.argv.includes('--open')&&process.platform==='win32')
  spawn('explorer.exe',[url],{stdio:'ignore'}).on('error',()=>console.log('Open the address above in your browser.'));
});
