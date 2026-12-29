import {fileURLToPath} from "node:url";process.chdir(fileURLToPath(new URL(".",import.meta.url)));
import fs from 'node:fs';const {request}=await import('./dist/'+fs.readFileSync('dist/edition.txt','utf8')+'/reader.mjs');
import assert from 'node:assert/strict';
const ask=async(question,document_id)=>await (await request('/api/ask',{body:JSON.stringify({question,document_id})})).json();
assert.equal((await (await request('/api/library')).json()).length,16);
assert.match((await ask("What is the minimum attendance requirement?")).answer,/75%/);
const resp=await ask("How much is the supplementary exam fee?");
assert.equal(resp.response_type,'CONFLICTING');
for(const fee of ['₹500','₹750']) assert.ok(JSON.stringify(resp.conflicts).includes(fee));
assert.equal((await ask("Mars rocket launch?")).response_type,"INSUFFICIENT");
const doc=await (await request('/api/uploads',{method:'POST',body:JSON.stringify({name:'test.txt',pages:['The ceramics studio opens at 09:45 on Mondays.']})})).json();
assert.ok(doc.document_id);
assert.match((await ask('When does the ceramics studio open?',doc.document_id)).answer,/09:45/);
assert.equal((await request('/api/uploads/'+doc.document_id,{method:'DELETE'})).status,200);
assert.equal((await (await request('/api/library')).json()).length,16);

for(const sample of (await (await request('/api/library')).json()).filter(d=>d.question)){
 const response=await ask(sample.question);
 assert.equal(response.response_type,'SUPPORTED');
 assert.equal(response.evidence[0].document,sample.document_id);
}
const {currentScene}=await import('./light.mjs');
for(const [hour,phase] of [[0,'Night'],[5.99,'Night'],[6,'Morning'],[11.99,'Morning'],[12,'Afternoon'],[16.99,'Afternoon'],[17,'Evening'],[19.99,'Evening'],[20,'Night'],[23.99,'Night']])assert.equal(currentScene(hour),phase);
const {localTime}=await import('./light.mjs');
for (const [h,m,scene] of [[5,59,'Night'],[6,0,'Morning'],[11,59,'Morning'],[12,0,'Afternoon'],[16,59,'Afternoon'],[17,0,'Evening'],[19,59,'Evening'],[20,0,'Night']]){
 assert.equal(localTime(new Date(2026,6,1,h,m)).scene,scene);
}
console.log('Passed retrieval, import, removal and lighting checks');
const assets=fs.readdirSync('dist');
for(const scene of ['morning','afternoon','evening','night']){
 for(const ext of ['mp4','webp']){
  const file='atrium-'+scene+'.'+ext;
  assert.ok(assets.includes(file)&&fs.statSync('dist/'+file).size>10000,file);
 }
}
const library=await (await request('/api/library')).json();
for(const id of ['sample-1','sample-3','sample-6'])assert.ok(library.find(doc=>doc.document_id===id)?.sections.length);
const folder='dist/'+fs.readFileSync('dist/edition.txt','utf8');
if(fs.existsSync(folder+'/connected.mjs')){
 const entry=fs.readFileSync(folder+'/index-D9R1MVEL.js','utf8');
 assert.ok(entry.includes('useLight(G,y,p,f)')&&entry.includes('from "./connected.mjs"'));
 assert.ok(!entry.includes('Imports clear on refresh'));
 const {request:remote,assistance}=await import('./'+folder+'/connected.mjs');
 const saved=globalThis.fetch;
 try{
  let sent;
  globalThis.fetch=async(url,opts)=>{sent=opts;return Response.json({generator:'gemini'})};
  const f={jsxs:(type,props)=>props,jsx:(type,props)=>props};
  const React={useState:value=>[value===null?'gemini':value,()=>{}],useEffect:()=>{}};
  const switcher=assistance(f,React).children[0];
  const askRemote=async()=>{await remote('/api/ask',{body:'{}'});return JSON.parse(sent.body).explain_with};
  assert.equal(await askRemote(),undefined);
  switcher.onChange({target:{checked:true}});
  assert.equal(await askRemote(),'gemini');
  switcher.onChange({target:{checked:false}});
  assert.equal(await askRemote(),undefined);
 }finally{globalThis.fetch=saved}
}
