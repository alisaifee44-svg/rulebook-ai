import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
test('launcher serves live assets and persists user documents',{timeout:30000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'rulebook-'));
 let child,base;
 async function start(){
  child=spawn(process.execPath,[fileURLToPath(new URL('../grand-library/start.mjs',import.meta.url))],{env:{...process.env,RULEBOOK_HOME:dir,RULEBOOK_PORT:'0',LLM_PROVIDER:'mock'},stdio:['ignore','pipe','inherit']});
  for await(const chunk of child.stdout){
   const m=chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
   if(m){base=m[0];return}
  }
  throw Error('Startup failed');
 }
 async function stop(){
  if(child&&child.exitCode===null&&!child.killed){const done=once(child,'exit');child.kill();await done}
 }
 t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})});
 const send=async(path,body,method='POST')=>fetch(base+'/api/'+path,{method,body:JSON.stringify(body),headers:{origin:base,'Content-Type':'application/json','X-Rulebook-Action':'manage'}});
 await start();
 assert.match(await (await fetch(base)).text(),/Rulebook AI/);
 assert.equal((await fetch(base+'/atrium-night.mp4',{headers:{Range:'bytes=0-99'}})).status,206);
 assert.equal((await fetch(base+'/api/library',{headers:{Origin:'https://other.test'}})).status,403);
 const doc=await (await send('uploads',{name:'Studio.md',pages:['The ceramics studio opens at 09:45 on Mondays.']})).json();
 assert.ok(doc.document_id);
 await stop();await start();
 const question={question:'When does the ceramics studio open?',document_id:doc.document_id};
 const result=await (await send('ask',question)).json();
 assert.match(result.answer,/09:45/);
 assert.equal((await send('uploads/'+doc.document_id,undefined,'DELETE')).status,200);
 assert.equal((await send('ask',question)).status,404);
});
