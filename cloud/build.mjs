import fs from "node:fs";
import {index} from "./search.mjs";
process.chdir(new URL(".",import.meta.url).pathname);
const mime={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",mjs:"text/javascript",woff:"font/woff",woff2:"font/woff2"};
const assets={};
for(const name of ["index.html",...fs.readdirSync("client/assets").map(f=>"assets/"+f)]){
 assets["/"+name]=[mime[name.split(".").pop()],fs.readFileSync("client/"+name,"base64")];
}
const records=JSON.parse(fs.readFileSync("policies.json")).map(index);
fs.mkdirSync("dist/server",{recursive:true});
fs.cpSync("drizzle","dist/drizzle",{recursive:true});
if(fs.existsSync(".openai"))fs.cpSync(".openai","dist/.openai",{recursive:true});
fs.writeFileSync("dist/server/index.js",[
 fs.readFileSync("search.mjs","utf8").replaceAll("export function","function"),
 "const bundled="+JSON.stringify(records)+";",
 "const assets="+JSON.stringify(assets)+";",
 fs.readFileSync("handler.mjs","utf8")].join("\n"));
