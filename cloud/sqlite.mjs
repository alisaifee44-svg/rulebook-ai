import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function library(file){
 const db=new DatabaseSync(file);
 db.exec(readFileSync(new URL('./drizzle/0000_library.sql',import.meta.url),'utf8').replace('CREATE TABLE ','CREATE TABLE IF NOT EXISTS '));
 return {close:()=>db.close(),prepare(sql){
  const stmt=db.prepare(sql);
  return {bind(...args){return {
   first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})
  }}};
 }};
}
