import fs from 'node:fs';
export function connect(){
 const folder='dist/'+fs.readFileSync('dist/edition.txt','utf8');
 const js=folder+'/index-D9R1MVEL.js';
 const original=fs.readFileSync(js,'utf8');
 const app=original.replace('import {request as rulebookRequest} from "./reader.mjs"','import {request as rulebookRequest} from "./connected.mjs"')
 .replaceAll('from this tab?', 'from your saved library?')
 .replaceAll('Imports clear on refresh. Answer history stays in this browser.', 'Extracted text is saved on the server until removed.')
 .replaceAll('This tab’s library','Saved library')
 .replaceAll('Search runs in this tab. Imported files clear on refresh. Clear saved answers separately in History on shared devices.', 'The server stores extracted document text until you remove it. Clear answer history separately. AI explanations are optional in Appearance.')
 .replaceAll('Import the file again or choose a different document.','Choose a document in your library.');
 if(!app.includes('./connected.mjs')||app.includes('Imports clear on refresh'))throw Error('Reader bindings changed');
 fs.writeFileSync(js,app);
 fs.copyFileSync('connected.mjs',folder+'/connected.mjs');
 const light=folder+'/light.mjs';
 fs.writeFileSync(light,'import {assistance} from "./connected.mjs";\n'+fs.readFileSync(light,'utf8')
 .replace('return {...clock,active,still,toggle}', 'const assistant=assistance(facade,React);return {...clock,active,still,toggle,assistant}')
 .replace('useLight(React,mode,size)','useLight(React,mode,size,facade)')
 .replace('children:[...modes.map','children:[clock.assistant,...modes.map'));
 fs.writeFileSync(js,app.replace('useLight(G,y,p)','useLight(G,y,p,f)'));
 fs.appendFileSync(folder+'/shelf.css','\n.options .explain-option{grid-column:1/-1;display:block;color:var(--ink);font-size:16px}.explain-option input{width:auto;accent-color:var(--green)}.explain-option small{margin-top:6px}');
}
