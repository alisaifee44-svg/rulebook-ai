import {index,answer} from "./search.mjs";
import policies from "./samples.mjs";
const docs=policies.map(index);
const fail=(detail,status=400)=>Response.json({detail},{status});
export async function request(path,{body,method='GET',signal}={}){
  signal?.throwIfAborted();
  const data=body?JSON.parse(body):{};
  if(path==='/api/library') return Response.json(docs.map(r=>r.doc));
  if(path==='/api/health') return Response.json({status:"ok",search:"BM25 + TF-IDF cosine",read_only:false,llm_provider:"Extractive · in browser",reranker:false,document_count:docs.length});
  if(path==='/api/uploads' && method==='POST'){
    const {name,pages}=data;
    if(!name||!Array.isArray(pages)||pages.length>80||pages.join('').length>120000)return fail('Choose a shorter file.');
    const sections=pages.flatMap((p,i)=>p.trim()?[{section_title:'Page '+(i+1),section_number:String(i+1),page_number:i+1,content:p.trim()}]:[]);
    const doc={document_id:crypto.randomUUID(),uploaded:true,document_title:name,sections};
    const record=index(doc);
    if(!record.chunks.length)return fail("No readable text found.");
    if(record.chunks.length>1200||docs.length>=policies.length+10)return fail("Try a smaller file or remove a previous import.");
    docs.unshift(record);
    return Response.json(doc,{status:201});
  }
  if(path.startsWith('/api/uploads/')&&method==='DELETE'){
    const pos=docs.findIndex(r=>r.doc.uploaded&&r.doc.document_id===path.split('/').pop());
    if(pos<0)return fail('Document unavailable',404);
    docs.splice(pos,1);
    return Response.json({removed:true});
  }
  if(path==='/api/ask'){
    const {question,context,document_id}=data;
    if(!question?.trim()||question.length>2000)return fail('Enter a question of up to 2,000 characters.');
    const selected=document_id?docs.filter(r=>r.doc.document_id===document_id):docs;
    if(!selected.length)return fail('Import this document again in this tab.',404);
    return Response.json(answer(selected,question,context||[]));
  }
  return fail('Unavailable',404);
}
