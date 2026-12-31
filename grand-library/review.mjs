// Pure, bounded document review shared by the HTTP service and browser worker.
const clean=s=>s.replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
const stop=new Set('a an the be is are was were will shall must should may can cannot not do does no have has to of for on in within by at from per each every and or only than more less up minimum maximum least most exceed allowed permitted prohibited forbidden required never with without as set amount total standard register pay paid paying'.split(' '));
const words=s=>s.toLowerCase().replace(/\bexaminations?\b/g,'exam').replace(/\b(?:cost|price|charge)s?\b/g,'fee').replace(/\b(?:workdays?|working days?)\b/g,'business days').match(/[\p{L}\p{N}]+/gu)||[];
function key(s){
 return [...new Set(words(s).filter(w=>!stop.has(w)).map(w=>w.length>3?w.replace(/s$/,''):w))].sort().join(' ');
}
function norm(s){return s.toLowerCase().replace(/^(?:section\s+|§\s*)?\d+(?:\.\d+)*[.)]?\s+/i,'').replace(/[.!?]+$/,'').trim()}
const amount=/(?:₹|INR\b|USD\b|\$|EUR\b|€|£|GBP\b)\s*\d[\d,]*(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:%|percent\b|(?:business |calendar |working )?(?:days?|months?|years?|hours?|weeks?|minutes?|books?|items?|attempts?|credits?|points?|visits?|times?)\b)/gi;
function quantity(raw){
 const value=Number(raw.match(/[\d,.]+/)[0].replaceAll(',',''));
 const unit=raw.replace(/[\d,.]/g,'').trim().toLowerCase().replace('₹','inr').replace('$','usd').replace('€','eur').replace('£','gbp').replace('percent','%').replace('working','business').replace(/s$/,'');
 return {value,unit};
}
function bound(s){
 if(/\b(at least|minimum|no less than|not less than)\b/.test(s))return 'min';
 if(/\b(at most|maximum|no more than|up to|within|not exceed|cannot exceed)\b/.test(s))return 'max';
 return 'exact';
}
function dateInvalid(s){
 for(const m of s.matchAll(/\b(\d{4})-(\d\d)-(\d\d)\b/g)){
  const [,y,mo,d]=m.map(Number);
  if(mo<1||mo>12||d<1||d>new Date(Date.UTC(y,mo,0)).getUTCDate())return m[0];
 }
}
const missingMethod='Name the person or office responsible, specify the submission channel and give a deadline.';
export function review(docs){
 const counts={Conflict:0,Gap:0,Anomaly:0},issues=[],seen=new Set(),groups=new Map(),duplicates=new Map();
 let truncated=false,scanned=0,skipped=0;
 function add(type,title,why,suggestion,...sources){
  if(counts[type]>=500){truncated=true;return}
  const id=type+title+sources.map(r=>r.document+'|'+r.text).join('|');
  if(seen.has(id))return;
  seen.add(id);counts[type]++;issues.push({type,title,why,suggestion,sources});
 }
 function compare(k,f){
  if(!k)return;
  const old=groups.get(k);
  if(!old){groups.set(k,[f]);return}
  for(const a of old){
   if(a.value===f.value)continue;
   if(a.bound!==f.bound){
    const low=a.bound==='min'?a:f.bound==='min'?f:null;
    const high=a.bound==='max'?a:f.bound==='max'?f:null;
    if(low&&high&&low.value<=high.value)continue;
    if(!high&&low&&Math.max(a.value,f.value)!==low.value)continue;
    if(!low&&high&&Math.min(a.value,f.value)!==high.value)continue;
   }
   const title=f.mode?'Allowed or forbidden?':a.label+' or '+f.label+'?';
   const why=f.mode?'One clause allows an action that the other forbids.':
    'One clause says '+a.label+' and the other says '+f.label+'. A reader may not know which limit applies.';
   add('Conflict',title,why+' Check whether they apply to different groups or dates.',
    f.mode?'State who may perform the action and list any exceptions in both clauses.':
    'Confirm which value applies ('+a.label+' or '+f.label+'). Use it consistently, or name the conditions for each value.',a.r,f.r);
   break;
  }
  if(old.length<6)old.push(f);
 }
 for(const doc of docs){
  const refs=new Set(),rows=[];
  for(const [i,s] of doc.sections.entries()){
   const content=clean(s.content);
   if(!content){skipped++;continue}
   if(!doc.uploaded&&s.section_number)refs.add(String(s.section_number));
   for(const m of s.content.replaceAll("**","").matchAll(/(?:^|\n)\s*(?:(?:section|clause|§)\s*)?(\d+(?:\.\d+)*)(?:[.):]|\s)/gim))refs.add(m[1]);
   for(const part of s.content.split(/(?<=[.!?])\s+|\n\s*\n|\n(?=\s*(?:section |clause |§|\d+\.|[-•]|[^\n]{1,60}\b(?:is|are|must|may|shall|can|cannot)\b))/i)){
    const text=clean(part);
    if(!text)continue;
    const location=s.page_number?'Page '+s.page_number:'Section '+(s.section_number||i+1);
    rows.push({text,document:doc.document_id,document_title:doc.document_title,section:String(s.section_number||i+1),section_title:s.section_title||location,page_number:s.page_number,location,id:doc.document_id+'-'+rows.length});
   }
  }
  const hasAppealMethod=rows.some(x=>/appeal/i.test(x.text)&&/\b(?:within|via|submit|email|portal|contact|days?|hours?)\b/i.test(x.text));
  for(const r of rows){
   scanned++;
   const s=norm(r.text);
   if(!s)continue;
   if(s.length>2500){skipped++;continue}
   if(/\b(tbd|tba|todo|to be (?:decided|determined|confirmed)|insert (?:date|name|amount))\b|_{3,}|\[\s*\]/i.test(s))
    add('Gap','An unfinished rule','A placeholder leaves part of this rule undecided.','Replace the placeholder with a confirmed value or name the person who will decide it and when.',r);
   if(/\b(promptly|as soon as possible|in due course|within a reasonable (?:time|period)|in a timely manner|shortly|periodically)\b/.test(s)&&!amount.test(s))
    add('Gap','No clear deadline','Readers cannot tell when this action is overdue.','Replace the vague timing with “within [number] business days of [event]”. Specify who must act.',r);
   amount.lastIndex=0;
   if(/\b(?:may|can|right to) (?:file an )?appeal\b/.test(s)&&!hasAppealMethod)
    add('Gap','Appeal process unclear','The document mentions an appeal but I found no clear filing instructions.',missingMethod,r);
   for(const m of s.matchAll(/\b(?:see|under|refer to|according to|as per|in) (?:section|clause) (\d+(?:\.\d+)*)\b/g)){
    if(!refs.has(m[1]))add('Gap','Check reference to section '+m[1],'I could not find this section heading in the extracted text.','Check the section number and add the missing text or name the external document.',r);
   }
   if(/\b(?:must|shall|requires?|subject to)\b/.test(s)&&/\b(?:prior approval|prior permission|subject to approval|must be approved)\b/.test(s)&&!(/\b(?:from|by|of) (?:the |a )?[a-z]+/i.test(s)))
    add('Gap','Who approves this?','This clause requires approval without naming an approver.','Specify the role that approves requests, how to contact them and how long a decision takes.',r);
   if(/\b(?:may|must|shall|will)\b/.test(s)&&/\b(?:appropriate action|reasonable fee|reasonable amount|substantial penalty|as necessary|as deemed fit)\b/.test(s))
    add('Gap','Unclear decision criteria','Different readers could apply this wording differently.','List the conditions that trigger the action, who decides and what limits apply.',r);
   const bad=dateInvalid(s);
   if(bad)add('Anomaly','Invalid date '+bad,'This calendar date does not exist.','Confirm the intended date and correct the deadline.',r);
   if(s.length>24&&words(s).length>=5){
    const id=doc.document_id+'|'+s;
    if(duplicates.has(id))add('Anomaly','Repeated wording','The same sentence appears more than once.','Keep intentional reminders. Otherwise, use a reference to the original clause.',duplicates.get(id),r);
    else duplicates.set(id,r);
   }
   const matches=[...s.matchAll(amount)];
   for(const [raw] of matches){
    const q=quantity(raw);
    if(q.unit==='%'&&q.value>100&&/\b(attendance|probability|completion rate|occupancy rate)\b/.test(s))
     add('Anomaly','Check '+raw,'This percentage exceeds 100% for a measure normally capped at 100%.','Verify the original figure and how the percentage is calculated.',r);
   }
   if(matches.length===2&&/\b(?:between|from)\b/.test(s)){
    const [x,y]=matches.map(m=>quantity(m[0]));
    if(x.unit===y.unit&&x.value>y.value)add('Anomaly','Reversed range','The first value exceeds the second.','Verify both endpoints and write the lower limit first.',r);
   }
   if(/\b(unless|except|waiver|replaces|instead|formerly|previously|supersedes|revised|notwithstanding)\b/.test(s))continue;
   const dates=[...s.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)];
   if(dates.length===1&&!bad&&/\b(?:due|deadline|closes?|expires?|starts?|ends?)\b/.test(s))
    compare('date|'+key(s.replace(dates[0][0],'')),{value:dates[0][0],label:dates[0][0],bound:'exact',r});
   if(matches.length===1){
    const [raw]=matches[0],{unit,value}=quantity(raw);
    let topic=key(s.replace(raw,''));
    // Match the fee subject across a heading and its registration sentence.
    const fee=s.match(/^students registering for (?:a )?([\p{L} -]+?) (?:must pay|are required to pay)/u)||s.match(/^(?:standard )?([\p{L} -]{2,60}?) (?:registration )?fee(?: students registering for | is | of |:)/u);
    if(fee&&/fee/.test(s)&&/per[- ]subject/.test(s)&&!/\b(late|refund|penalty|international|domestic|if|only|for students from)\b/.test(s))
      topic=key(fee[1]+' fee per subject');
    const label=raw.replace(/inr|usd|eur|gbp/gi,m=>m.toUpperCase());
    if(topic)compare('number|'+unit+'|'+topic,{value,label,bound:bound(s),r});
   }
   const m=s.match(/^(.+?)\s+(must not|may not|shall not|cannot|can not|are not allowed to|is not allowed to|are prohibited from|is prohibited from|is forbidden|are forbidden|is prohibited|are prohibited|is not permitted|are not permitted|is not allowed|are not allowed|is allowed|are allowed|is permitted|are permitted|may|can|must|shall)\b(.*)$/);
   if(m){
    const neg=/not|prohibited|forbidden/.test(m[2]);
    const topic=key(m[1])+'|'+key(m[3]);
    if(topic!=='|')compare('action|'+topic,{value:Number(neg),label:neg?'Forbidden':'Allowed',bound:'exact',mode:true,r});
   }
  }
 }
 issues.sort((a,b)=>['Conflict','Gap','Anomaly'].indexOf(a.type)-['Conflict','Gap','Anomaly'].indexOf(b.type));
 return {issues,scanned,skipped,truncated};
}
