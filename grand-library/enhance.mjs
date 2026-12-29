import fs from 'node:fs';
import assert from 'node:assert/strict';
export function enhance(js){
 const code=fs.readFileSync(js,'utf8')
 .replace('children:[f.jsxs("header"', 'children:[!$$&&scene(f),f.jsxs("header"')
 .replace('f.jsxs("h1",{children:["Ask the ",f.jsx("em",{children:"rulebook."})]})','heading(f)')
 .replace('f.jsx("textarea",{maxLength:', '!$$&&f.jsx(pd,{className:"magnify"}),f.jsx($?"textarea":"input",{maxLength:')
 .replace('"Your question"','"Search the library"')
 .replace('"Ask about a rule, policy or agreement…"','matchMedia("(max-width:420px)").matches?"Find a rule…":"Find a rule or ask a question…"')
 .replace('children:["Ask ",f.jsx(ud,{})]', 'children:[$?"Ask":"Search"]')
 .replace('className:"prompts",children:prompts(ue).map','className:"prompts",children:prompts(ue).slice(0,1).map')
 .replace('className:"importnow",','className:"importnow",')
 .replace('f.jsx(vd,{}),"Import"','f.jsx(vd,{}),"Import document"')
 .replace('[ld,"Ask"]','[ld,"Explore"]').replaceAll('W==="Ask"','W==="Explore"')
 .replace('About Rulebook AI"),children:', 'About Rulebook AI"),children:');
 for(const word of ['scene(f)','heading(f)','magnify','Search the library'])assert.ok(code.includes(word),word);
 fs.writeFileSync(js,'import {heading,scene} from "./hall.js";\n'+code);
 fs.copyFileSync('hall.js','dist/assets/hall.js');
 fs.appendFileSync('dist/assets/shelf.css','\n'+fs.readFileSync('hall.css','utf8'));
 fs.copyFileSync('library.webp','dist/library.webp');
}
