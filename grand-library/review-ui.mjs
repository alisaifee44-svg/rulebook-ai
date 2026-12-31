import {fileHint} from './limits.mjs';
import {plan,analyze} from './deep-review.mjs';
import {prepareReview,reviewAccount,signInForReview,reviewChat} from './assistant.mjs';
const reports=new Map();
import {request} from './reader.mjs';
import {review} from './review.mjs';
const demo={document_id:'review-example',document_title:'Practice guide · Camera club (fictional)',sections:[
 {section_number:'1',content:'Members may borrow a camera for 7 days. Members can appeal.'},
 {section_number:'2',content:'Members may borrow a camera for 14 days. The desk must respond promptly.'},
 {section_number:'3',content:'The registration deadline is 2027-02-30. The deposit is TBD.'},
 {section_number:'4',content:'Any member may take a borrowed camera home overnight.'},
 {section_number:'5',content:'Every loaned camera must remain inside the clubhouse at all times, including after closing.'}
]};
const decisions=new Map(),drafts=new Map();
export function forgetReview(id){
 for(const k of decisions.keys())if(JSON.parse(k).includes(id)){decisions.delete(k);drafts.delete(k);reports.delete(k)}
}
function el(parent,tag,text,cls){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!=null)node.textContent=text;
 parent.append(node);
 return node;
}
function button(parent,title,fn,cls){
 const node=el(parent,'button',title,cls);
 node.type='button';node.onclick=fn;
 return node;
}
export function openReview(docs,selected,refreshLibrary){
 if(document.querySelector('dialog.review'))return;
 const dialog=el(document.body,'dialog',null,'review');
 dialog.setAttribute('aria-label','Review rules');
 const controller=new AbortController();
 const left=el(dialog,'div',null,'review-index');
 const leaf=el(dialog,'div',null,'review-leaf');
 const spread=matchMedia('(min-width:950px) and (min-height:680px)');
 leaf.setAttribute('aria-live','polite');
 const header=el(left,'div',null,'review-head');
 const top=el(header,'div',null,'review-top');
 el(top,'h2','Review rules');
 const upload=button(top,'Import file',()=>file.click(),'review-main');
 button(top,'×',()=>dialog.close(),'review-close').setAttribute('aria-label','Close review');
 const file=el(header,'input');
 file.type='file';file.hidden=true;file.accept='.pdf,.txt,.md';
 const hint=el(header,'div',fileHint+'. Imports clear on refresh.','file-hint');
 hint.setAttribute('role','status');
 file.onchange=async()=>{
  const selectedFile=file.files[0];file.value='';
  if(!selectedFile)return;
  dialog.classList.add("importing");
  upload.disabled=primary.disabled=secondary.disabled=true;
  hint.textContent='Reading '+selectedFile.name+'…';
  try{
   const {extract}=await import('./cloudImport-BgTZJZAY.js');
   const body=await extract(selectedFile,message=>{hint.textContent=message},controller.signal);
   if(!dialog.open)return;
   const response=await request('/api/uploads',{method:'POST',body});
   const doc=await response.json();
   if(!response.ok)throw Error(doc.detail);
   refreshLibrary();
   choices.unshift(doc);
   primary.add(new Option(doc.document_title,doc.document_id),0);
   primary.value=doc.document_id;secondary.value='';
   hint.textContent='Imported into this tab. Choose a second document to compare.';
   run();
  }catch(error){hint.textContent=error.message||'Could not read this file. Try a text PDF, TXT or Markdown.'}
  finally{dialog.classList.remove("importing");upload.disabled=primary.disabled=secondary.disabled=false}
 };
 const fields=el(header,'div',null,'review-fields');
 const choices=[...docs,demo];
 function select(label){
  const group=el(fields,'label',label);
  const box=el(group,'select');
  box.onchange=run;
  return box;
 }
 const primary=select('Document');
 const secondary=select('Compare with (optional)');
 for(const d of choices)primary.add(new Option(d.document_title,d.document_id));
 primary.value=docs.find(d=>d.document_id===selected)?.document_id||docs.find(d=>d.uploaded)?.document_id||demo.document_id;
 const summaryBar=el(left,'div',null,'summary-bar');
 const status=el(summaryBar,'p',null,'review-status');
 let activeKey,localCount=0,localNote='';
 function summarize(){
  const report=reports.get(activeKey);
  status.textContent=scope.map(d=>d.coverage).filter(Boolean).join(' ')+' '+localNote+(report?' '+report.issues.length+' AI suggestions. '+report.note:'')+(scope.some(d=>d.coverage?.includes('OCR'))?'':' Verify findings against the source.');
  deep.disabled=false;
  deep.textContent=report?'Repeat AI review':'AI review';
 }
 const deep=button(summaryBar,'AI review',()=>{
  if(upload.disabled)return;
  const key=activeKey;
  confirmAI(scope,(findings,note)=>{
   if(!dialog.open||key!==activeKey)return;
   const known=reports.get(key)?.issues||[];
   const signatures=new Set(known.map(signature));
   for(const item of findings){
    const id=signature(item);
    if(!signatures.has(id)){known.push(item);signatures.add(id)}
   }
   reports.set(key,{issues:known,note});
   items=items.slice(0,localCount).concat(known);
   filter=known.length?'AI':'All';limit=12;results.scrollTop=0;
   summarize();draw();
  });
 },'review-main');
 function signature(i){return JSON.stringify([i.type,i.sources.map(s=>[s.document,s.location,s.text]).sort()])}

 status.setAttribute('role','status');
 const tabs=el(left,'div',null,'review-tabs');
 const results=el(left,'div',null,'review-list');
 const footer=el(left,'div',null,'review-foot');
 const count=button(footer,'Kept',()=>{filter=filter==='Kept'?'All':'Kept';limit=12;draw();results.scrollTop=0},'kept-filter');
 const download=button(footer,'Download revision list',save,'review-main');
 let job,items=[],state,edits,filter='All',scope,limit=12;
 function cross(issue){return new Set(issue.sources.map(s=>s.document)).size>1}
 function run(){
  job?.terminate();
  results.scrollTop=0;
  const prev=secondary.value;
  secondary.replaceChildren(new Option('No comparison',''));
  for(const d of choices)if(d.document_id!==primary.value)secondary.add(new Option(d.document_title,d.document_id));
  if(prev&&prev!==primary.value)secondary.value=prev;
  scope=[primary.value,secondary.value].filter(Boolean).map(id=>choices.find(d=>d.document_id===id));
  const key=JSON.stringify(scope.map(d=>d.document_id));
  activeKey=key;deep.disabled=true;
  if(!decisions.has(key))decisions.set(key,new Map());
  state=decisions.get(key);
  if(!drafts.has(key))drafts.set(key,new Map());
  edits=drafts.get(key);
  items=[];filter='All';limit=12;results.replaceChildren();leaf.replaceChildren();tabs.replaceChildren();update();
  status.textContent='Checking the wording and comparing rules…';
  function show({issues,skipped,truncated}){
   if(!dialog.open||key!==activeKey)return;
   items=issues.sort((a,b)=>Number(cross(b))-Number(cross(a)));
   localCount=items.length;
   localNote=localCount+' local '+(localCount===1?'finding.':'findings.')+(scope.length===2?' '+items.filter(cross).length+' between documents.':'')+(truncated?' Showing up to 500 per category.':'')+(skipped?' Some text was skipped.':'');
   items=items.concat(reports.get(key)?.issues||[]);
   summarize();
   draw();
  }
  function fallback(){
   job?.terminate();
  results.scrollTop=0;
   try{show(review(scope))}catch{status.textContent='Review could not finish. Try a shorter document.'}
  }
  try{
   job=new Worker(new URL('./review-worker.mjs',import.meta.url),{type:'module'});
   job.onmessage=e=>{job.terminate();show(e.data)};
   job.onerror=fallback;
   job.postMessage(scope);
  }catch{fallback()}
 }
 function update(){
  const kept=items.filter((_,i)=>state.get(i)==='Keep').length;
  count.textContent=filter==='Kept'?'Show all':kept?'View kept ('+kept+')':'0 kept';
  count.disabled=!kept&&filter!=='Kept';
  count.setAttribute('aria-pressed',filter==='Kept');
  download.disabled=!kept;
 }
 function draw(){
  tabs.replaceChildren();results.replaceChildren();leaf.replaceChildren();update();
  const types=['All',...(items.some(i=>i.ai)?['AI']:[]),'Conflict','Gap','Anomaly','Dismissed'];
  const match=(i,type)=>type==='Kept'?state.get(i)==='Keep':type==='Dismissed'?state.get(i)==='Dismiss':state.get(i)!=='Dismiss'&&(type==='All'||items[i].type===type||(type==='AI'&&items[i].ai));
  for(const type of types){
   const n=items.filter((_,i)=>match(i,type)).length;
   if(!n&&type!=='All'&&filter!==type)continue;
   const b=button(tabs,({Conflict:'Conflicts',Gap:'Gaps',Anomaly:'Anomalies'}[type]||type)+' ('+n+')',()=>{filter=type;limit=12;draw();results.scrollTop=0});
   b.setAttribute('aria-pressed',filter===type);
  }
  let shown=0;
  items.forEach((item,i)=>{
   if(!match(i,filter)||++shown>limit)return;
   const entry=el(results,'details',null,'review-entry');
   entry.open=shown===1;
   const title=el(entry,'summary');
   el(title,'small',(item.ai?'AI suggestion · ':'Local check · ')+item.type+(cross(item)?' · Between documents':''));
   el(title,'span',item.title,'issue-title');
   const marker=el(title,'span',state.get(i)==='Keep'?'✓ Kept':'','kept-mark');
   const row=el(entry,'article');
   el(row,'small','Finding '+shown+' · '+item.type,'finding-heading');
   el(row,'h3',item.title,'finding-heading');
   function turn(){
    if(!spread.matches)return;
    for(const other of results.querySelectorAll('details[open]'))if(other!==entry)other.open=false;
    entry.open=true;
    leaf.replaceChildren(row);
    leaf.scrollTop=0;
   }
   title.onclick=e=>{if(spread.matches){e.preventDefault();turn()}};
   entry.reflow=()=>{if(spread.matches){if(entry.open)turn()}else entry.append(row)};
   if(shown===1)turn();
   el(row,'p',item.why);
   for(const src of item.sources){
    const quote=el(row,'blockquote');
    el(quote,'strong',src.document_title+' · '+src.location);
    el(quote,'div',src.text);
   }
   const suggestion=el(row,'p');
   el(suggestion,'strong','Suggested fix ');
   const wording=el(suggestion,'span',edits.get(i)||item.suggestion);
   const bar=el(row,'div',null,'review-actions');
   if(state.get(i)==='Dismiss')button(bar,'Restore',()=>{state.delete(i);draw()});
   else{
    const keep=button(bar,'Keep suggestion',()=>{
     if(state.has(i))state.delete(i);else state.set(i,'Keep');
     reflect();update();if(filter==='Kept'&&!state.has(i))draw();
    });
    function reflect(){marker.textContent=state.get(i)==='Keep'?'✓ Kept':'';keep.textContent=state.has(i)?'✓ Kept · Undo':'Keep suggestion';keep.setAttribute('aria-pressed',state.has(i))}
    reflect();
    const edit=button(bar,'Edit fix',()=>{
     const input=el(suggestion,'textarea');
     primary.disabled=secondary.disabled=keep.disabled=true;
     bar.lastElementChild.disabled=true;
     input.value=edits.get(i)||item.suggestion;
     input.setAttribute('aria-label','Edit suggested fix');
     input.rows=4;input.maxLength=2000;
     wording.hidden=true;edit.disabled=true;
     function done(){
      primary.disabled=secondary.disabled=keep.disabled=false;
      bar.lastElementChild.disabled=false;summarize();
      input.remove();wording.hidden=false;edit.disabled=false;edit.focus();
      apply.remove();cancel.remove();
     }
     const apply=button(suggestion,'Save and keep',()=>{
      if(!input.value.trim()){input.focus();return}
      edits.set(i,input.value.trim());state.set(i,'Keep');
      wording.textContent=edits.get(i);reflect();update();done();
     });
     const cancel=button(suggestion,'Cancel',done);
     input.focus();
    });
    button(bar,'Dismiss',()=>{state.set(i,'Dismiss');draw()});
   }
  });
  if(shown>limit)button(results,'Show more',()=>{const n=limit;limit+=12;draw();results.children[n]?.querySelector('summary')?.focus()});
  if(!shown)el(spread.matches?leaf:results,'p',filter==='Kept'?'No kept suggestions. Choose Show all to continue.':items.length?'Nothing left in this view. Choose another category to continue.':'No issues found by the local checks. These checks can miss exceptions or differences in wording. You can read the original or try AI review.');
 }
 function save(){
  const lines=['Rulebook AI — revision list',...scope.map(d=>d.document_title),items.filter((_,i)=>state.get(i)==='Keep').length+' suggestions kept. Check each against the original before editing.'];
  items.forEach((it,i)=>{
   if(state.get(i)!=='Keep')return;
   lines.push('',(it.ai?'AI suggestion · ':'Local check · ')+it.type+' — '+it.title,it.why,...it.sources.map(s=>s.document_title+' · '+s.location+'\n'+s.text),'Suggested fix — '+(edits.get(i)||it.suggestion));
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  a.download='Rulebook-revisions.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 }
 // Avoid discarding an in-progress suggestion when navigating the review.
 dialog.addEventListener('click',e=>{
  const input=dialog.querySelector('textarea');
  if(!input||input.closest('article').contains(e.target)||e.target===download)return;
  e.preventDefault();e.stopPropagation();input.focus();
  status.textContent='Save or cancel your edit first.';
 },true);
 dialog.oncancel=e=>{if(dialog.querySelector('textarea')){e.preventDefault();dialog.querySelector('textarea').focus()}};
 spread.onchange=()=>{
  const entries=results.querySelectorAll('details');
  if(!entries.length){if(items.length||!job)draw();return}
  if(spread.matches){
   const current=dialog.querySelector('textarea')?.closest('details')||results.querySelector('details[open]')||entries[0];
   current.open=true;current.reflow();
  }else entries.forEach(entry=>entry.reflow());
 };
 dialog.onclose=()=>{spread.onchange=null;controller.abort();job?.terminate();dialog.remove()};
 dialog.showModal();run();
}

// A separate action and consent step for every document set and every retry.
function confirmAI(docs,complete){
 const task=plan(docs),controller=new AbortController();
 const pane=el(document.body,'dialog',null,'deep-confirm');
 pane.setAttribute('aria-label','AI review');
 el(pane,'h2','AI review');
 el(pane,'p','Look for conflicts across sections, unclear responsibilities and missing steps. Check the quoted evidence before accepting any suggestion.');
 const names=el(pane,'ul');
 for(const doc of docs)el(names,'li',doc.document_title);
 const calls=task.maxCalls===1?'1 request':'Up to '+task.maxCalls+' requests';
 el(pane,'strong',calls+' on your Puter account');
 el(pane,'p','Starting sends all extracted text from the selected documents to Puter and its AI provider. Your usage limits and possible charges apply. Only share material you have permission to send.');
 if(task.batches.length>1)el(pane,'p','Long documents are checked in parts. A final pass compares selected excerpts and can miss connections.');
 if(task.blank)el(pane,'p',task.blank+' empty sections or pages could not be read.');
 const note=el(pane,'p',null,'deep-note');
 note.setAttribute('role','status');
 const actions=el(pane,'div',null,'review-actions');
 const close=button(actions,'Stay local',()=>{controller.abort();pane.close()});
 pane.oncancel=()=>controller.abort();
 const start=button(actions,'Continue',proceed,'review-main');
 let running=false,attempted=false;
 function sync(){
  if(!pane.open||running)return;
  const user=reviewAccount();
  start.disabled=!!(user.busy||user.loading||user.wait||!task.maxCalls);
  start.textContent=user.wait?'Retry in '+user.wait:user.loading?'Connecting…':user.busy?'Signing in…':!user.ready?'Connect to Puter':!user.signed?'Sign in with Puter':'Send text and review';
  note.textContent=user.wait?'Your Puter limit was reached. Local checks are still available.':
   !user.ready&&attempted&&!user.loading?'Puter could not load. Retry or stay local.':
   user.signed?'Signed in. Nothing is sent until you choose “Send text and review”.':'Sign in to enable AI review. Signing in does not send the document.';
 }
 async function proceed(){
  const user=reviewAccount();
  if(!user.ready){attempted=true;prepareReview();sync();return}
  if(!user.signed){await signInForReview();sync();return}
  if(running||user.wait||user.busy||!pane.open)return;
  running=true;start.hidden=true;start.style.display='none';close.textContent='Stop review';
  const report=await analyze(task,reviewChat,controller.signal,(n,total,phase)=>{
   note.textContent=(phase==='compare'?'Comparing sections':'Reading text')+' · Request '+n+' of '+total+'. Stopping prevents further requests. Requests already sent may still count.';
  }).catch(()=>null);
  if(!report||!pane.open||controller.signal.aborted)return;
  const msg=report.error==='limit'?'Puter limit reached.':report.error==='format'?'The AI response could not be read.':report.error==='timeout'?'Puter took too long to respond.':report.error?'Puter could not finish the review.':'';
  const summary=[msg,report.completed+' of '+task.batches.length+' parts checked.',
   task.batches.length>1?(report.compared?'Selected excerpts compared.':'Cross-section pass incomplete.'):'',
   report.dropped?report.dropped+' unsupported or malformed findings skipped.':'',
   report.issues.length?null:'No new AI findings with matching quotes.'].filter(Boolean).join(' ');
  pane.close();complete(report.issues,summary);
 }
 pane.onclose=()=>{controller.abort();clearInterval(poll);pane.remove()};
 pane.showModal();sync();
 const poll=setInterval(sync,800);
}
