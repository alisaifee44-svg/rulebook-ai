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

const feeQuestion='How much is the supplementary examination fee?';
const comparison=await ask(feeQuestion);
assert.equal(comparison.response_type,'CONFLICTING');
const follow=async(document_id)=>await (await request('/api/ask',{body:JSON.stringify({question:'Which rule should I follow, and why?',document_id,context:[{question:feeQuestion,response_type:comparison.response_type,answer:comparison.answer}]})})).json();
const priority=await follow();
assert.equal(priority.response_type,'CONFLICTING');
assert.match(priority.answer,/overrides/);
assert.deepEqual(priority.evidence.map(e=>e.section).sort(),['12','9']);
const importFees=async pages=>await (await request('/api/uploads',{method:'POST',body:JSON.stringify({name:'Fees.txt',pages})})).json();
const clause=n=>'The supplementary examination fee is INR '+n+' per subject.';
for(const [second,expected] of [[clause(960),'CONFLICTING'],[clause(650),'SUPPORTED'],['The late supplementary examination fee is INR 300 per subject.','SUPPORTED']]){
 const file=await importFees([clause(650),second]);
 assert.equal((await ask(feeQuestion,file.document_id)).response_type,expected);
 if(expected==='CONFLICTING')assert.match(JSON.stringify((await follow(file.document_id)).conflicts),/960/);
 else assert.notEqual((await follow(file.document_id)).response_type,'CONFLICTING');
 await request('/api/uploads/'+file.document_id,{method:'DELETE'});
}
console.log('Fee comparison, priority follow-up, different amounts, identical fees and late fee checks passed.');
