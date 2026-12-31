import fs from 'node:fs';
import assert from 'node:assert/strict';
export function sundial(js){
 let app=fs.readFileSync(js,'utf8');
 function swap(a,b,t){
  const start=app.indexOf(a), end=app.indexOf(b,start+1);
  assert.ok(start>=0&&end>start,a);
  app=app.slice(0,start)+t+app.slice(end);
 }
 swap('zd=["Mulberry"','function Md()', 'zd=periods;');
 app=app.replace('Ri("theme","Mulberry")','()=>{const mode=Ri("lightMode","Auto");return mode==="Day"?"Morning":periods.includes(mode)?mode:"Auto"}');
 swap('G.useEffect(()=>{const v=matchMedia("(prefers-color-scheme:dark)','G.useEffect(()=>{try{localStorage.setItem($a', ';const clock=useLight(G,y,p),roomName=useRoom(G,ae,oe);');
 app=app.replace(',;const clock',';const clock');
 swap('f.jsx("div",{className:"options",children:zd.map','f.jsxs("label",{children:["Reading size','choices(f,zd,y,E,clock),');
 app=app.replace('className:R?"focus":""','"data-room":roomName,className:R?"focus":""')
 .replace('className:W==="Explore"?"selected":""','"aria-current":W===roomName?"page":undefined,className:W===roomName?"selected":""')
 .replace('children:[f.jsx("b",{}),y,f.jsx(Da,{})]', 'title:y==="Auto"?"Auto · "+clock.time+" · "+clock.active:clock.active,children:[f.jsx("b",{"aria-hidden":true}),clock.active,f.jsx(Da,{})]')
 .replace('f.jsx("dialog",{ref:ae,','f.jsx("dialog",{ref:ae,"aria-label":oe,"data-view":roomName,');
 // Only UI separators, never uploaded texts, search queries or exports.
 for(const label of ['PDF, TXT or MD ·',' sections · ','How this answer was produced · ','Retrieval · ','Query expansion · ','Closest passages · ',' · p. ',' · § ','· About','Reading size · ','Focus mode · ','Search · ','Provider · ','Library unavailable · '])app=app.replaceAll(label,label.replaceAll('·','✦'));
 app=app.replace('j.section_number+" · "','j.section_number+"  —  "');
 app=app.replace('onClick:()=>W==="Explore"?X(null):Z(W==="Library"?"Document library":W==="Saved"?"Saved answers":W)', 'onClick:()=>W==="Explore"?X(null):Z(W==="Library"?"Document library":W==="Saved"?"Saved answers":W)');
 assert.ok(app.includes('W==="Library"?"Document library"'));
 app=app.replace('!$&&f.jsx("div",{className:"prompts"', ()=>'f.jsx(Control,{f,G,onReview:()=>openReview(U,N,L)}),!$&&f.jsx("div",{className:"prompts"');
 assert.ok(app.includes('f.jsx(Control,{f,G,onReview:()=>openReview(U,N,L)})'));
 // Preserve answer state while showing the hall behind each chapter.
 app=app.replace('!$&&scene(f)',()=> 'scene(f)');
 const listStart=app.indexOf('!ne.length&&f.jsx("p"');
 const listEnd=app.indexOf('},v.id))',listStart)+'},v.id))'.length;
 assert.ok(listStart>0&&listEnd>listStart);
 app=app.slice(0,listStart)+'f.jsxs("div",{className:"journal",children:['+
   app.slice(listStart,listEnd).replace('"No matching questions."', 'Te?"No matching questions.":oe==="Saved answers"?"Use Save on an answer to keep it here.":"Questions you ask will appear here."')+']})'+app.slice(listEnd);
 app=app.replace('f.jsx("h2",{children:oe})','f.jsx("h2",{children:oe==="Document library"?"Library":oe})');
 const start=app.indexOf('f.jsxs(f.Fragment,{children:[f.jsx("h3",{children:"All documents"})');
 const end=app.indexOf(']})})]})}function Pd',start);
 assert.ok(start>0&&end>start);
 app=app.slice(0,start)+`f.jsxs("section",{className:"collection-plate",children:[
   f.jsx("h3",{children:R.trim()?K.length?"Search results":"No matching documents":K.some(j=>j.document_id===_)?"Last opened":"From the collection"}),
   K.length?f.jsx("button",{onClick:()=>{const j=K.find(j=>j.document_id===_)||K[0];U(j.document_id);y(j.document_id)},children:(K.find(j=>j.document_id===_)||K[0]).document_title}):null,
   f.jsx("p",{children:K.length?"Choose a title to read its sections or ask a question about it.":"Try a different title or phrase."})
 `+app.slice(end);
 for(const file of ['deep-review.mjs','review.mjs','review-worker.mjs','review-ui.mjs'])fs.copyFileSync(file,'dist/assets/'+file);
 app=app.replace('children:"Ask this document"}),V.sections.map','children:"Ask this document"}),f.jsx("button",{className:"review-doc",onClick:()=>openReview(E,D,refreshLibrary),children:"Review rules"}),V.sections.map');
 app=app.replace('function Nd({onSelect:y,','function Nd({refreshLibrary,onSelect:y,').replace('f.jsx(Nd,{onSelect:','f.jsx(Nd,{refreshLibrary:L,onSelect:');
 assert.ok(app.includes("openReview(E,D,refreshLibrary)")&&app.includes("Nd,{refreshLibrary:L"));
 fs.copyFileSync('assistant.mjs','dist/assets/assistant.mjs');
 for(const k of ['useRoom(G','clock.active','"data-room":roomName','W===roomName'])assert.ok(app.includes(k),k);
 fs.writeFileSync(js,'import {openReview} from "./review-ui.mjs";\nimport {Control} from "./assistant.mjs";\nimport {useLight,useRoom,periods,choices} from "./light.mjs";\n'+app);
 fs.copyFileSync('light.mjs','dist/assets/light.mjs');
 fs.appendFileSync('dist/assets/shelf.css','\n'+fs.readFileSync('sky.css','utf8'));
 for(const phase of ['morning','afternoon','evening','night']){fs.copyFileSync(phase+'.mp4','dist/solstice-'+phase+'.mp4');fs.copyFileSync(phase==='night'?'library.webp':phase+'.webp','dist/atrium-'+phase+'.webp');}
}
