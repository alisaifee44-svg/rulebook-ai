// Keep the old cloud test fixture isolated from the user-facing build.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(process.env.VITE_CLOUD==='1'){
 const child=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build',...process.argv.slice(2)],{stdio:'inherit'});
 process.exit(child.status??1);
}
process.chdir(fileURLToPath(new URL('../grand-library/',import.meta.url)));
await import('../grand-library/build.mjs');
for(const test of ['check','check-review','check-assistant','check-deep','check-ocr','check-limits']){
 const check=spawnSync(process.execPath,[test+'.mjs'],{stdio:'inherit'});
 if(check.status!==0)process.exit(check.status??1);
}
