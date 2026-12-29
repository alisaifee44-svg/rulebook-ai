const json=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const fail=(detail,status=400)=>json({detail},status);
async function readJSON(req,max) {
  if(Number(req.headers.get("content-length"))>max||!req.body) return null;
  const reader=req.body.getReader(),dec=new TextDecoder();
  let text="",bytes=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    bytes+=value.length;
    if(bytes>max){await reader.cancel();return null;}
    text+=dec.decode(value,{stream:true});
  }
  try{return JSON.parse(text+dec.decode())}catch{return null}
}
export default {
 async fetch(req,env) {
  const url=new URL(req.url),path=url.pathname;
  if(!path.startsWith("/api/")){
    if(env.ASSETS)return env.ASSETS.fetch(req);
    const item=assets[path==="/" ? "/index.html":path];
    if(!Array.isArray(item))return new Response("Missing asset",{status:404});
    return new Response(Uint8Array.from(atob(item[1]),c=>c.charCodeAt(0)),{headers:{
      "Content-Type":item[0],"X-Content-Type-Options":"nosniff",
      "Cache-Control":path.startsWith("/assets/")?"private, max-age=31536000, immutable":"no-cache"}});
  }
  const owner=req.headers.get("oai-authenticated-user-id");
  if(!owner)return fail("Sign in to open your library.",401);
  const db=env.DB;
  const sql=(s,...args)=>db.prepare(s).bind(owner,...args);
  try {
    if(path==="/api/health" && req.method==="GET"){
      const r=await sql("SELECT count(*) AS n FROM policy_documents WHERE owner=?").first();
      return json({status:"ok",search:"BM25 + TF-IDF cosine",read_only:false,generator:configured(env)?.provider||null,llm_provider:configured(env)?"Extractive + optional "+configured(env).provider:"Extractive",reranker:false,document_count:bundled.length+r.n});
    }
    if(path.startsWith("/api/uploads")){
      if(req.headers.get("X-Rulebook-Action")!=="manage"||(req.headers.get("Origin")&&req.headers.get("Origin")!==url.origin))return fail("Request denied",403);
      if(req.method==="DELETE"&&/^\/api\/uploads\/[0-9a-f-]{36}$/.test(path)){
        const result=await sql("DELETE FROM policy_documents WHERE owner=? AND id=?",path.split("/").pop()).run();
        return result.meta.changes?json({removed:true}):fail("Document unavailable",404);
      }
      if(req.method!=="POST"||path!=="/api/uploads")return fail("Invalid request",405);
      const {name,pages}=await readJSON(req,600000)||{};
      if(typeof name!=="string"||name.length>255||!name.match(/\.(pdf|md|txt)$/i)||!Array.isArray(pages)||pages.length>80||pages.some(p=>typeof p!=="string"||p.includes("\0"))||pages.join("").length>120000)return fail("Choose a text PDF, TXT or MD with up to 80 pages and 120,000 characters.");
      const sections=pages.flatMap((p,i)=>p.trim()?[{section_title:"Page "+(i+1),section_number:String(i+1),page_number:i+1,content:p.trim()}]:[]);
      const doc={document_id:crypto.randomUUID(),uploaded:true,document_title:name,sections};
      const record=index(doc);
      if(!record.chunks.length)return fail("No readable text found.");
      const payload=JSON.stringify(record),size=new TextEncoder().encode(payload).length;
      if(size>800000||record.chunks.length>1200)return fail("This index is too large. Split the document into shorter files.",413);
      const saved=await db.prepare("INSERT INTO policy_documents(owner,id,payload,size_bytes) SELECT ?,?,?,? WHERE (SELECT coalesce(sum(size_bytes),0) FROM policy_documents WHERE owner=?)+?<=3000000 AND (SELECT count(*) FROM policy_documents WHERE owner=?)<30").bind(owner,doc.document_id,payload,size,owner,size,owner).run();
      return saved.meta.changes?json(doc,201):fail("Cloud library full. Remove an import and try again.",413);
    }
    if(!((path==="/api/library"&&req.method==="GET")||(path==="/api/ask"&&req.method==="POST")))return fail("Unknown endpoint",404);
    const {results}=await sql("SELECT payload FROM policy_documents WHERE owner=? ORDER BY rowid DESC").all();
    const all=[...results.map(r=>JSON.parse(r.payload)),...bundled];
    if(path==="/api/library")return json(all.map(r=>r.doc));
    const {question,context,document_id,explain_with}=await readJSON(req,65536)||{};
    if(typeof question!=="string"||!question.trim()||question.length>2000)return fail("Use a question between 1 and 2000 characters.");
    const selected=document_id?all.filter(r=>r.doc.document_id===document_id):all;
    if(!selected.length)return fail("Document unavailable",404);
    const result=answer(selected,question,Array.isArray(context)?context:[]);
    if(explain_with&&explain_with===configured(env)?.provider){
      if(req.headers.get('Origin')!==url.origin||!req.headers.get('Content-Type')?.startsWith('application/json'))return fail("Request denied",403);
      return json(await explain(result,question,env));
    }
    return json(result);
  }catch{return fail("Cloud library unavailable. Please retry.",503)}
 }
};

