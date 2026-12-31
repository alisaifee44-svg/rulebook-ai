import {maxBytes,fileHint,sizeError} from './limits.mjs';
import {additions} from './collection.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const samples=JSON.parse(fs.readFileSync('policies.json'));
assert.equal(samples.length,8);
assert.ok(samples.every(d=>d.is_synthetic && !d.uploaded));
samples[7].document_title='Demo University Academic Standing';
samples.push(...additions);
fs.cpSync('client','dist',{recursive:true});
for(const file of ['reader.mjs','search.mjs','limits.mjs'])fs.copyFileSync(file,'dist/assets/'+file);
fs.writeFileSync('dist/assets/samples.mjs','export default '+JSON.stringify(samples));
const js='dist/assets/index-D9R1MVEL.js';
let code=fs.readFileSync(js,'utf8');
assert.equal(code.split('fetch(zr+').length,5);
assert.ok(code.includes('M.size>5242880')&&code.includes('.extract(M):K'));
code=code.replace('M.size>5242880','M.size>'+maxBytes)
 .replace('Choose a file under 5 MB.',sizeError)
 .replace('PDF, TXT or MD · 5 MB max',fileHint)
 .replace('"Indexed "+ee.sections.length+" sections."','"Indexed "+ee.sections.length+" sections. "+ee.coverage')
 .replace('.extract(M):K' ,'.extract(M,_):K')
 .replaceAll('fetch(zr+','rulebookRequest(')
 .replace(' from the server?', ' from this tab?')
 .replace('The server could not read this file.', 'Could not read this file.')
 .replace('Only extracted text and its index are saved to your cloud library','Imports clear on refresh. Answer history stays in this browser.')
 .replace('Private cloud library','This tab’s library')
 .replace('Your cloud library stores extracted passages and their search vectors. Questions are matched against your documents and the sample policies.', 'Search runs in this tab. Imported files clear on refresh. Clear saved answers separately in History on shared devices.')
 .replace('check the selected document and server','check the selected document');
fs.writeFileSync(js,'import {request as rulebookRequest} from "./reader.mjs";\n'+code);
const original=fs.readFileSync(js,'utf8');
const parts='f.jsx("span",{className:"desk-volume","aria-hidden":true,dangerouslySetInnerHTML:{__html:volume}})';
const modified=original.replace('f.jsx("i",{}),"Rulebook AI"',parts+',f.jsxs("span",{className:"wordmark",children:["Rulebook ",f.jsx("em",{children:"AI"})]})')
 .replace('f.jsx("div",{className:"pages"}),f.jsx("div",{className:"cover",children:f.jsxs("div",{className:"foil",children:[f.jsx(md,{}),f.jsxs("div",{children:["University",f.jsx("br",{}),"Rulebook"]}),f.jsx(jd,{})]})})',parts);
assert.equal(modified.split('desk-volume').length,3);
fs.writeFileSync(js,'import {volume} from "./volume.js";\n'+modified);
fs.copyFileSync('volume.js','dist/assets/volume.js');
fs.copyFileSync('volume.css','dist/assets/volume.css');
fs.writeFileSync('dist/index.html',fs.readFileSync('client/index.html','utf8').replace('</head>','<link rel="stylesheet" href="/assets/volume.css"></head>'));
for(const file of ['dist/index.html','dist/assets/cloudImport-BgTZJZAY.js']){
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replaceAll('index-D9R1MVEL.js','index-D9R1MVEL.js?v=book').replaceAll('cloudImport-BgTZJZAY.js','cloudImport-BgTZJZAY.js?v=book'));
}
fs.writeFileSync(js,fs.readFileSync(js,'utf8').replaceAll('cloudImport-BgTZJZAY.js','cloudImport-BgTZJZAY.js?v=book'));
const home=fs.readFileSync(js,'utf8');
const next=home.replace('className:"workspace"','className:$?"workspace":"workspace reading-room"')
.replace('f.jsx("h1",{children:"Ask the rulebook"})','f.jsxs("h1",{children:["Ask the ",f.jsx("em",{children:"rulebook."})]})')
.replaceAll('"University policies"','"All documents"')
.replace('What would you like to know?','Ask about a rule, policy or agreement…')
.replace('Synthetic university policies','Fictional sample documents')
.replace('Browse policy library','Browse library')
.replace('Cannot reach FastAPI. Start the backend and try again.','Could not search this collection. Please try again.')
.replace('ve&&f.jsx("button",{type:"button",onClick:()=>{var v;', '!ve&&!$$&&f.jsxs("button",{type:"button",className:"importnow",onClick:()=>{Z("Policy library");setTimeout(()=>document.querySelector(".manage input")?.click(),0)},children:[f.jsx(vd,{}),"Import"]}),ve&&f.jsx("button",{type:"button",onClick:()=>{var v;')
.replace('f.jsx("div",{className:"suggest",children:', '!$$&&f.jsx("div",{className:"prompts",children:prompts(ue).map(t=>f.jsx("button",{onClick:()=>b(t),disabled:ve,children:t},t))}),f.jsx("div",{className:"suggest",children:')
.replace('f.jsxs("aside",{children:[(vn=', '!$?shelf(f,U,v=>Z("Policy library",v),()=>Z("Policy library"),v=>{X(null,v);requestAnimationFrame(()=>Ke.current?.focus())}):f.jsxs("aside",{children:[(vn=')
.replace('The included policies are fictional','The sample documents are fictional')
.replace('Check the selected document and server.', 'Import the file again or choose a different document.')
.replace('(ue==null?void 0:ue.document_title)||"All documents"', 'f.jsx("span",{children:(ue==null?void 0:ue.document_title)||"All documents"})')
.replace('Supported by policy','Supported by source')
.replace('Policy sources','Sources')
.replace('What would you like to know?', 'Ask about a rule, policy or agreement…')
.replaceAll('Import policy','Import document')
.replaceAll('Policy library','Document library')
.replace('[0,1,3,2,4,5].map(v=>Ld[v])','(ue?prompts(ue):[...prompts(),Ld[1],Ld[0],Ld[3]])')
.replace('className:"suggest",children:f.jsx','className:"suggest",hidden:!!ue&&!prompts(ue).length,children:f.jsx')
.replace('(!((en=', '(!ue&&(!((en=').replace('suggestions.length>4)&&','suggestions.length>4))&&');
for(const key of ['reading-room','importnow','prompts(ue)','?shelf(f'])assert.ok(next.includes(key));
fs.writeFileSync(js,'import {shelf,prompts} from "./shelf.js";\n'+next.replaceAll('?v=book','?v=shelf').replaceAll('./reader.mjs','./reader.mjs?v=shelf').replaceAll('./volume.js','./volume.js?v=shelf'));
for(const file of ['dist/index.html','dist/assets/cloudImport-BgTZJZAY.js','dist/assets/reader.mjs']){
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replaceAll('?v=book','?v=shelf').replace('./samples.mjs','./samples.mjs?v=shelf').replace('</head>','<link rel="stylesheet" href="/assets/shelf.css"></head>'));
}
for(const name of ['shelf.js','shelf.css'])fs.copyFileSync(name,'dist/assets/'+name);
import {enhance} from "./enhance.mjs";
enhance(js);
import {sundial} from "./sundial.mjs";
sundial(js);
// Give every changed module a fresh path even on hosts that ignore query strings.
import {createHash} from 'node:crypto';
const version=createHash('sha256');
const modules=fs.readdirSync('dist/assets').filter(n=>/\.(m?js|css)$/.test(n));
for(const name of modules)version.update(fs.readFileSync('dist/assets/'+name));
const dir='edition-'+version.digest('hex').slice(0,12);
fs.mkdirSync('dist/'+dir,{recursive:true});
for(const name of modules)fs.renameSync('dist/assets/'+name,'dist/'+dir+'/'+name);
for(const name of ['index.html',...modules.map(n=>dir+'/'+n)]){
 const file='dist/'+name;
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replaceAll('?v=shelf','').replaceAll(/\/assets\/(?=[a-zA-Z0-9_.-]+\.(?:m?js|css)\b)/g,'/'+dir+'/'));
}
fs.writeFileSync('dist/edition.txt',dir);
