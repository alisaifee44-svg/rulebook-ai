import {maxText,textLimit} from './limits.mjs';
// Optional self-hosted review service. Same engine as the private in-tab reviewer.
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {review} from './review.mjs';
export function server(){
 return http.createServer(async(req,res)=>{
  const reply=(status,result)=>{
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(JSON.stringify(result));
  };
  if(req.method!=='POST'||req.url!=='/api/review')return reply(404,{error:'Use POST /api/review.'});
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return reply(415,{error:'Send JSON.'});
  try{
   let size=0;const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>10000000)return reply(413,{error:'Request too large.'});chunks.push(chunk)}
   const {documents}=JSON.parse(Buffer.concat(chunks).toString());
   if(!Array.isArray(documents)||!documents.length||documents.length>2)throw Error();
   const docs=documents.map(({name,pages},i)=>{
    if(typeof name!=='string'||!name.trim()||name.length>255||!Array.isArray(pages)||!pages.length||
     pages.some(p=>typeof p!=='string')||!pages.join('').trim()||pages.join('').length>maxText)throw Error();
    return {document_title:name,document_id:'doc-'+i,uploaded:true,sections:pages.map((content,j)=>({content,page_number:j+1}))};
   });
   reply(200,review(docs));
  }catch{reply(400,{error:'Send one or two documents with name and pages (up to '+textLimit+' characters each).'});}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 server().listen(Number(process.env.PORT||8090),'127.0.0.1');
