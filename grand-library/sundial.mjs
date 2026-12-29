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
 for(const label of ['PDF, TXT or MD · 5 MB max ·',' sections · ','How this answer was produced · ','Retrieval · ','Query expansion · ','Closest passages · ',' · p. ',' · § ','· About','Reading size · ','Focus mode · ','Search · ','Provider · ','Library unavailable · '])app=app.replaceAll(label,label.replaceAll('·','✦'));
 app=app.replace('j.section_number+" · "','j.section_number+"  —  "');
 app=app.replace('onClick:()=>W==="Explore"?X(null):Z(W==="Library"?"Document library":W==="Saved"?"Saved answers":W)', 'onClick:()=>passage(roomName,W,()=>W==="Explore"?X(null):Z(W==="Library"?"Document library":W==="Saved"?"Saved answers":W))');
 assert.ok(app.includes('passage(roomName'));
 for(const k of ['useRoom(G','clock.active','"data-room":roomName','W===roomName'])assert.ok(app.includes(k),k);
 fs.writeFileSync(js,'import {passage,useLight,useRoom,periods,choices} from "./light.mjs";\n'+app);
 fs.copyFileSync('light.mjs','dist/assets/light.mjs');
 fs.appendFileSync('dist/assets/shelf.css','\n'+fs.readFileSync('sky.css','utf8'));
 for(const phase of ['morning','afternoon','evening','night']){fs.copyFileSync(phase+'.mp4','dist/atrium-'+phase+'.mp4');fs.copyFileSync(phase==='night'?'library.webp':phase+'.webp','dist/atrium-'+phase+'.webp');}
}
