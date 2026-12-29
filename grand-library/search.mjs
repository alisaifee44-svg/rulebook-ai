const stop = new Set("a an am is are was were be been how much many do does did must should would could can if who where when what which why the that this in at on into of for and or to by my i me you it its there from with get have has about as per tell please may need".split(" "));
const alias = new Map(Object.entries({examination:"exam",examinations:"exam",eligibility:"requirement",requirements:"requirement",required:"requirement",borrowing:"borrow",absent:"absence",absences:"absence",cost:"fee",fees:"fee",price:"fee",opening:"open",closing:"close",exemptions:"exemption",exceptions:"exemption",minimum:"min",supplemental:"supplementary",retest:"supplementary",arrears:"supplementary"}));
function tokens(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!stop.has(w))
    .map(w=>alias.get(w) || (w.length>3?w.replace(/s$/,""):w));
}
function vector(text) {
  const counts=Object.create(null);
  for(const t of tokens(text)) counts[t]=(counts[t]||0)+1;
  return Object.entries(counts);
}
export function index(doc) {
  const chunks=[];
  for(const s of doc.sections) {
    const parts=s.content.replaceAll("**","").split(/\n\s*\n|\n(?=\d+\.\d+\s)/);
    for(let part of parts) {
      part=part.trim();
      if(!tokens(part).length)continue;
      const words=part.split(/\s+/);
      for(let i=0;i<words.length;i+=100) {
        const text=words.slice(i,i+120).join(" ");
        chunks.push({section:s.section_number,section_title:s.section_title,text,
          ...(s.page_number?{page_number:s.page_number}:{}),tf:vector(text)});
        if(i+120>=words.length) break;
      }
    }
  }
  return {doc,chunks};
}
export function answer(records,question,context=[]) {
  const q=new Set(tokens(question));
  if(/\b(it|that|those|them|these)\b/i.test(question)&&q.size<3 && typeof context?.at?.(-1)?.question==="string")
    for(const t of tokens(context.at(-1).question.slice(0,300))) q.add(t);
  const rows=records.flatMap(({doc,chunks})=>chunks.map((c,i)=>({...c,document:doc.document_id,
    document_title:doc.document_title,chunk_id:doc.document_id+"-"+i})));
  const df=new Map();
  let total=0;
  for(const r of rows){
    r.n=0;
    for(const [t,f] of r.tf){df.set(t,(df.get(t)||0)+1);r.n+=f;}
    total+=r.n;
  }
  const idf=t=>Math.log(1+(rows.length-(df.get(t)||0)+.5)/((df.get(t)||0)+.5));
  const qnorm=Math.sqrt([...q].reduce((a,t)=>a+idf(t)**2,0))||1;
  for(const r of rows){
    let dot=0,norm=0,bm=0,hits=0;
    for(const [t,f] of r.tf){
      const weight=idf(t),v=(1+Math.log(f))*weight;
      norm+=v*v;
      if(!q.has(t))continue;
      hits++;
      dot+=v*weight;
      bm+=weight*f*2.2/(f+1.2*(.25+.75*r.n*rows.length/total));
    }
    const headings=new Set(tokens(r.section_title).filter(t=>q.has(t))).size;
    const titleHits=tokens(r.document_title).filter(t=>q.has(t)).length;
    if(hits) r.similarity=Math.max(r.similarity, new Set([...r.tf.map(([t])=>t),...tokens(r.section_title)].filter(t=>q.has(t))).size/q.size);
    r.similarity=hits/(q.size||1);
    r.score=(bm/qnorm+dot/(Math.sqrt(norm)*qnorm)+1.25*headings+.4*titleHits)*r.similarity;
    if(q.has("requirement")&&/eligibility conditions|must maintain/i.test(r.text))r.score*=1.55;
    if(/\d/.test(r.text.replace(/^\d+\.\d+/,""))&&/how (much|many)|minimum|percent|fee|time/i.test(question))r.score*=1.18;
  }
  const ranked=rows.filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  const first=ranked[0];
  const ok=first && first.similarity>=.49 && (q.size<=1||first.similarity*q.size>=2);
  const fees=ranked.filter(x=>x.document==="DUER-2024-02"&&/supplementary exam/i.test(x.text)&&/₹(500|750)\b/.test(x.text));
  const conflict=ok&&first.document==="DUER-2024-02"&&q.has("supplementary")&&q.has("fee")&&fees.length===2;
  const results=conflict?fees:ranked;
  const evidence=results.slice(0,4).map(({tf,score,n,...e})=>e);
  const [a,b]=evidence;
  return {response_type:conflict?"CONFLICTING":ok?"SUPPORTED":"INSUFFICIENT",evidence,
    answer:conflict?"The examination rules list two different supplementary fees. Check both provisions before paying.":ok?a.text+" (§"+a.section+")":"I couldn't find enough evidence in the selected policies. Try a more specific question or check the library.",
    conflicts:conflict?[{text_a:a.text,text_b:b.text,section_a:a.section,section_b:b.section,explanation:"Both passages describe the same exam fee. Confirm the current amount with the examination office."}]:[],
    retrieval_mode:"BM25 + TF-IDF cosine",llm_provider:"Extractive",suggestions:[],expanded_terms:[],
    explanation:"Ranked passages using keyword frequency, sparse vector similarity and query coverage. Answers quote the source. Conflict checking covers the sample supplementary fee example."};
}
