import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {index} from '../grand-library/search.mjs';
import {additions} from '../grand-library/collection.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const root='../grand-library';
execFileSync(process.execPath,['build.mjs','--connected'],{cwd:root,stdio:'inherit'});
const samples=JSON.parse(fs.readFileSync(root+'/policies.json'));
samples[7].document_title='Demo University Academic Standing';
const records=[...samples,...additions].map(index);
fs.mkdirSync('dist/server',{recursive:true});
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
if(fs.existsSync('.openai'))fs.cpSync('.openai','dist/.openai',{recursive:true});
const folder=fs.readFileSync(root+'/dist/edition.txt','utf8');
for(const item of ['index.html','assets',folder,...fs.readdirSync(root+'/dist').filter(x=>/\.(mp4|webp)$/.test(x))])
 fs.cpSync(root+'/dist/'+item,'dist/public/'+item,{recursive:true});
fs.writeFileSync('dist/server/index.js',[
 fs.readFileSync(root+'/search.mjs','utf8').replaceAll('export function','function'),
 fs.readFileSync('assistant.mjs','utf8').replaceAll('export ',''),
 'const bundled='+JSON.stringify(records)+';',
 'const assets={};',
 fs.readFileSync('handler.mjs','utf8')].join('\n'));
