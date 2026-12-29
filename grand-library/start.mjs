// One local origin for the reader, search, persistence and optional generation.
import {library} from '../cloud/sqlite.mjs';
import {existsSync,mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const home=process.env.RULEBOOK_HOME||join(homedir(),'.rulebook-ai');
mkdirSync(home,{recursive:true,mode:0o700});
const settings=join(home,'assistant.env');
if(existsSync(settings))process.loadEnvFile(settings);
await import('../cloud/build.mjs');
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const {default:worker}=await import('../cloud/dist/server/index.js');
const DB=library(join(home,'library.sqlite'));
console.log('Saved library folder',home);
await import('./check.mjs');
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',woff:'font/woff',woff2:'font/woff2',webp:'image/webp',mp4:'video/mp4'};
const assets=new Map();
for(const entry of readdirSync('../cloud/dist/public',{recursive:true})){
 const type=mime[entry.split('.').pop()];
 if(type)assets.set('/'+entry.replaceAll('\\','/'),{type,bytes:readFileSync('../cloud/dist/public/'+entry)});
}
const server=createServer(async(req,res)=>{
 const host='127.0.0.1:'+server.address().port;
 const origin='http://'+host;
 if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin)||
    (req.headers['sec-fetch-site']==='cross-site'&&req.url.startsWith('/api/')))return res.writeHead(403).end();
 res.setHeader('X-Frame-Options','DENY');
 if(req.url.startsWith('/api/')){
  try{
   const headers={'oai-authenticated-user-id':'local',Origin:origin,'Content-Type':req.headers['content-type']||'','X-Rulebook-Action':req.headers['x-rulebook-action']||''};
   if(req.method!=='GET'&&req.headers.origin!==origin)return res.writeHead(403).end();
   const body=[];let size=0;
   for await(const chunk of req){size+=chunk.length;if(size>600000)return res.writeHead(413).end();body.push(chunk)}
   const request=new Request(origin+req.url,{headers,method:req.method,body:size?Buffer.concat(body):undefined});
   const reply=await worker.fetch(request,{...process.env,DB,ASSETS:undefined});
   return res.writeHead(reply.status,Object.fromEntries(reply.headers)).end(Buffer.from(await reply.arrayBuffer()));
  }catch{return res.writeHead(500).end()}
 }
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
server.listen(Number(process.env.RULEBOOK_PORT??8731),'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port;
 console.log('Open '+url+'   |   Press Ctrl+C to stop.');
 if(process.argv.includes('--open')&&process.platform==='win32')
  spawn('explorer.exe',[url],{stdio:'ignore'}).on('error',()=>console.log('Open the address above in your browser.'));
});
