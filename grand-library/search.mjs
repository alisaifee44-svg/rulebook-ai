import {review} from './review.mjs';
const cache=new WeakMap();
function findings(record){
 if(!cache.has(record))cache.set(record,review([record.doc]).issues);
 return cache.get(record);
}
function issueAnswer(issue,all=false){
 const evidence=issue.sources.map(r=>({...r,chunk_id:r.id,similarity:1}));
 const [a,b]=evidence;
 const conflict=issue.type==='Conflict';
 return {response_type:conflict?'CONFLICTING':'SUPPORTED',evidence,
  answer:issue.title+' '+issue.why+' Suggested fix: '+issue.suggestion,
  conflicts:conflict?[{text_a:a.text,text_b:b.text,section_a:a.section,section_b:b.section,explanation:issue.suggestion}]:[],
  retrieval_mode:'Document checks',llm_provider:'Rule review',suggestions:[],expanded_terms:[],
  explanation:'This is a possible issue. Check the original wording and any exceptions before changing a rule.'+(all?' Open Review rules to see the full list.':'')};
}
const stop = new Set("a an am is are was were be been how much many do does did must should would could can if who where when what which why the that this in at on into of for and or to by my i me you it its there from with get have has about as per tell please may need".split(" "));
const alias = new Map(Object.entries({examination:"exam",examinations:"exam",eligibility:"requirement",requirements:"requirement",required:"requirement",borrowing:"borrow",absent:"absence",absences:"absence",cost:"fee",fees:"fee",price:"fee",opening:"open",closing:"close",exemptions:"exemption",exceptions:"exemption",minimum:"min",supplemental:"supplementary",retest:"supplementary",arrears:"supplementary"}));
function tokens(text='') {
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
    let parts=s.content.replaceAll("**","").split(/\n\s*\n|\n(?=\d+\.\d+\s)/);
    // Combine short paragraphs within long imported pages without losing source locations.
    if(doc.uploaded&&parts.length>40)parts=[s.content.replaceAll("**","")];
    for(let part of parts) {
      part=part.trim();
      if(!/[\p{L}\p{N}]/u.test(part))continue;
      const words=part.split(/\s+/);
      for(let i=0;i<words.length;i+=100) {
        const text=words.slice(i,i+120).join(" ");
        chunks.push({section:s.section_number||String(s.page_number),section_title:s.section_title||'',text,
          ...(s.page_number?{page_number:s.page_number}:{}),tf:vector(text)});
        if(i+120>=words.length) break;
      }
    }
  }
  return {doc,chunks};
}
export function answer(records,question,context=[]) {
  // Only inherit a verified conflict for a short, topic-free priority question.
  const previous=context.at(-1);
  const priority=/^(?:(?:so|then)\s+)?(?:(?:which|what)(?:\s+(?:of these|of the two|one|rule|policy|clause|amount|fee|section|provision))?\s+(?:(?:should|do|must|can) i (?:follow|pay|use|trust|choose)|applies|is (?:right|correct|valid)|takes (?:priority|precedence))|what should i pay|why)(?:\s+(?:and )?why)?$/;
  if(previous?.response_type==='CONFLICTING'&&priority.test(question.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())){
    const original=context.slice(-4).reverse().find(c=>c.response_type==='CONFLICTING'&&typeof c.question==='string'&&!priority.test(c.question.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()));
    if(original){
      const prior=answer(records,original.question,[]);
      if(prior.response_type==='CONFLICTING'){
        prior.answer='Neither cited clause says it overrides the other. Check who each clause applies to and ask the document owner which rule is current.';
        return prior;
      }
    }
  }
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
  const check=question.toLowerCase().match(/\b(conflicts?|contradictions?|contradictory|inconsistencies|gaps?|anomal(?:y|ies)|issues?|loopholes?|review|audit)\b/);
  if(check){
    const type=/^gap|loophole/.test(check[0])?'Gap':/^anom/.test(check[0])?'Anomaly':/conflict|contra|inconsist/.test(check[0])?'Conflict':'';
    const matches=records.flatMap(findings).filter(i=>!type||i.type===type);
    const topics=[...q].filter(t=>! /^(?:find|show|check|list|identify|any|all|document|review|rule|policy|policie|conflict|contradict.*|gap|issue|loophole|anomal.*|inconsist.*|audit|possible|out|some|detect|give)$/.test(t));
    const match=matches.find(i=>topics.every(t=>i.sources.some(r=>tokens(r.text+' '+r.document_title).includes(t))));
    if(match)return issueAnswer(match,true);
    if(!topics.length)return {response_type:'INSUFFICIENT',answer:'No matching issue was flagged. These checks can miss problems. Open Review rules to inspect a specific document.',conflicts:[],evidence:[],llm_provider:'Rule review',retrieval_mode:'Document checks',suggestions:[],expanded_terms:[],explanation:'No match in the automated checks.'};
  }
  if(ok){
    const record=records.find(r=>r.doc.document_id===first.document);
    const related=findings(record).find(i=>i.type==='Conflict'&&i.sources.every(r=>{
      const terms=new Set(tokens(r.text));
      return [...q].filter(t=>terms.has(t)).length>=Math.max(1,Math.ceil(q.size*.65));
    })&&i.sources.some(r=>r.section===first.section&&first.text.includes(r.text)));
    if(related)return issueAnswer(related);
  }
  const results=ranked;
  const evidence=results.slice(0,4).map(({tf,score,n,...e})=>e);
  const [a]=evidence;
  return {response_type:ok?"SUPPORTED":"INSUFFICIENT",evidence,
    answer:ok?a.text+" (§"+a.section+")":"I couldn't find enough evidence in the selected policies. Try a more specific question or check the library.",
    conflicts:[],
    retrieval_mode:"BM25 + TF-IDF cosine",llm_provider:"Extractive",suggestions:[],expanded_terms:[],
    explanation:"Ranked passages using keyword frequency, sparse vector similarity and query coverage. Answers quote the source. Open Review rules to check for possible conflicts, missing details and unusual values."};
}
