import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker from "./dist/server/index.js";
const db=new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_library.sql","utf8"));
const DB={prepare(sql){
 const stmt=db.prepare(sql);
 return {bind(...args){return {
   first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})
 }}};
}};
async function call(path,body,user="one",method=body?"POST":"GET",origin="https://demo.test"){
 const headers={origin,"X-Rulebook-Action":"manage"};
 if(user)headers["oai-authenticated-user-id"]=user;
 return worker.fetch(new Request("https://demo.test"+path,{method,headers,body:JSON.stringify(body)}),{DB});
}
test("React entry, assets and health",async()=>{
 const html=await (await call("/")).text();
 for(const [,name] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.equal((await call(name)).status,200);
 assert.equal((await (await call("/api/health")).json()).document_count,8);
});
test("retrieval, conflicts and abstention",async()=>{
 for(const [question,pattern] of [["What is the minimum attendance requirement?",/75%/],["How many books can I borrow?",/4 books/],["Scholarship requirements",/8.5/]]){
 const a=await (await call("/api/ask",{question})).json();
 assert.match(a.answer,pattern);assert.ok(a.evidence[0].section);
 }
 const a=await (await call("/api/ask",{question:"How much is the supplementary exam fee?"})).json();
 assert.equal(a.response_type,"CONFLICTING");
 assert.match(JSON.stringify(a.conflicts),/₹500/);assert.match(JSON.stringify(a.conflicts),/₹750/);
 assert.equal((await (await call("/api/ask",{question:"Mars rocket launch?"})).json()).response_type,"INSUFFICIENT");
});
test("owner isolation, page citations and removal",async()=>{
 const data={name:"Studio.pdf",pages:["","The ceramics studio opens at 09:45 on Mondays."]};
 assert.equal((await call("/api/library",undefined,"")).status,401);
 assert.equal((await call("/api/uploads",data,"one","POST","https://other.test")).status,403);
 const {document_id}=await (await call("/api/uploads",data)).json();assert.ok(document_id);
 const q={document_id,question:"When does the ceramics studio open?"};
 assert.equal((await call("/api/ask",q,"two")).status,404);
 assert.ok(!(await (await call("/api/library",undefined,"two")).text()).includes(document_id));
 const a=await (await call("/api/ask",q)).json();assert.match(a.answer,/09:45/);
 assert.equal(a.evidence[0].page_number,2);
 const path="/api/uploads/"+document_id;
 assert.equal((await call(path,undefined,"two","DELETE")).status,404);
 assert.equal((await call(path,undefined,"one","DELETE")).status,200);
 assert.equal((await call("/api/ask",q)).status,404);
});
test("bad files and questions",async()=>{
 for(const pages of [[],[" "],["a".repeat(120001)],Array(81).fill("abc")])assert.equal((await call("/api/uploads",{name:"test.txt",pages})).status,400);
 assert.equal((await call("/api/ask",{question:" "})).status,400);
});
