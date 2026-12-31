import assert from 'node:assert/strict';
import {once} from 'node:events';
import {review} from './review.mjs';
import {server} from './review-server.mjs';
import {index,answer} from './search.mjs';
const doc=(id,...pages)=>({document_title:id,document_id:id,uploaded:true,sections:pages.map((content,i)=>({page_number:i+1,content}))});
const issues=(...pages)=>review([doc('handbook',...pages)]).issues;
for(const [a,b] of [
 ['Anyone may enter.','Anyone must not enter.'],
 ['Books are allowed.','Books are prohibited.'],
 ['The submission deadline is 2027-01-02.','The submission deadline is 2027-01-08.'],
 ['The maximum stay is 5 days.','The maximum stay is 9 days.'],
 ['Minimum attendance is 70%.','Minimum attendance is 85%.'],
 ['The deposit is INR 900.','The deposit is ₹850.'],
 ['Applicants must submit within 5 days.','Applicants must submit within 30 days.']
]){
 for(const report of [issues(a,b),review([doc('one',a),doc('two',b)]).issues]){
  assert.equal(report[0]?.type,'Conflict',a);assert.deepEqual(report[0].sources.map(r=>r.text),[a,b]);
  assert.ok(report[0].suggestion);
 }
}
for(const line of [
 'The deposit is INR 200. The late fee is INR 500.',
 'Staff may borrow 8 books. Students may borrow 3 books.',
 'Attendance must be 85%. Attendance must be 65% if exempt.',
 'The minimum stay is 1 day. The maximum stay is 7 days.',
 'The deposit is INR 900. The deposit is ₹900.',
 'Teams may borrow 7 books. Teams may borrow 12 books unless restricted.',
 'See section 5.\n**5. Returns**\nReturn books to the desk.'
])assert.equal(issues(line).length,0,line);
for(const line of ['Applicants may appeal.','Decisions are made promptly.','See section 99.','Deposit TBD.','Students must obtain prior permission.','The club may take appropriate action.'])assert.equal(issues(line)[0]?.type,'Gap',line);
for(const line of ['Minimum attendance is 140%.','Return by 2027-02-29.','Members must sign the register. Members must sign the register.'])assert.equal(issues(line)[0]?.type,'Anomaly',line);
const data=[index(doc('terms','The return period is 5 days.','The return period is 10 days.','Notify the desk promptly.'))];
for(const q of ['What is the return period?','Find conflicts in this document'])assert.equal(answer(data,q).response_type,'CONFLICTING');
assert.match(answer(data,'Find gaps').answer,/deadline/);
assert.equal(answer(data,'What is the weather?').response_type,'INSUFFICIENT');
const api=server().listen(0,'127.0.0.1');
await once(api,'listening');
try{
 const post=documents=>fetch('http://127.0.0.1:'+api.address().port+'/api/review',{method:'POST',body:JSON.stringify({documents}),headers:{'Content-Type':'application/json'}});
 for(const bad of [[],[{name:'bad',pages:['']}],[{name:'bad',pages:['x'.repeat(3000001)]}]])assert.equal((await post(bad)).status,400);
 const res=await post([{name:'Manual',pages:['Guests can swim.']},{name:'Notice',pages:['Guests cannot swim.']}]);
 assert.equal(res.status,200);
 assert.equal((await res.json()).issues[0].type,'Conflict');
}finally{api.close()}
console.log('Review rules, document comparison, question routing and local API tests passed.');

import fs from 'node:fs';
const built='./dist/'+fs.readFileSync('dist/edition.txt','utf8')+'/';
const {request}=await import(built+'reader.mjs');
const {review:runBuilt}=await import(built+'review.mjs');
const file={name:'Independent-QA.txt',pages:['The checkout period is 17 days.\nThe checkout period is 23 days.\nVisitors may appeal.\nThe next update is due 2027-02-29.']};
const imported=await (await request('/api/uploads',{method:'POST',body:JSON.stringify(file)})).json();
const report=runBuilt([imported]);
assert.deepEqual(report.issues.map(i=>i.type),['Conflict','Gap','Anomaly']);
const qa=await (await request('/api/ask',{body:JSON.stringify({document_id:imported.document_id,question:'Find conflicts in this document'})})).json();
assert.equal(qa.response_type,'CONFLICTING');
assert.match(qa.answer,/17 days or 23 days/);
console.log('Built import, review and scoped Q&A passed');
const repeated=issues('Members may borrow a camera for 7 days.',...Array(299).fill('Reference notes for the camera club.'),'Members may borrow a camera for 14 days.');
assert.equal(repeated[0].type,'Conflict');
assert.equal(repeated[0].sources[1].location,'Page 301');
assert.equal(repeated.filter(i=>i.title==='Repeated wording').length,1);
