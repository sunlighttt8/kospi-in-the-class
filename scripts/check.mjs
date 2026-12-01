// Read-only checks. No rooms, students, orders, or database settings are changed.
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root=new URL('../',import.meta.url);
const html=await fs.readFile(new URL('index.html',root),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());
assert.ok(scripts.length,'Inline JavaScript found');
scripts.forEach((code,i)=>new vm.Script(code,{filename:'index.html:inline-'+(i+1)}));
assert.ok(html.includes('https://jfooezuqzskkjyfbthej.supabase.co'),'Expected Supabase project');
assert.ok(!/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]+|sb_secret_[A-Za-z0-9_-]+/.test(html),'No secret credential pattern in application');
const meta=JSON.parse(await fs.readFile(new URL('supabase/snapshots/2026-12-01-schema.json',root),'utf8'));
assert.equal(meta.project,'jfooezuqzskkjyfbthej');
assert.ok(meta.columns.some(c=>c.table==='invest_rooms'&&c.column==='deadline'));
assert.ok(meta.functions.some(f=>f.name==='claim_player'));
const result={syntax:'passed',projectConfiguration:'passed',schemaSnapshot:'parsed',scope:'Static validation only; no browser interaction, gameplay, load, or comprehensive security test'};
if(process.argv.includes('--live')){
 const response=await fetch('https://sunlighttt8.github.io/kospi-in-the-class/?handoff-check='+Date.now(),{cache:'no-store'});
 assert.ok(response.ok,'Published site HTTP status');
 const live=await response.text();
 const normalized=s=>s.replace(/\r\n/g,'\n').trimEnd();
 assert.equal(normalized(live),normalized(html),'Published app matches local main index.html');
 result.liveSite='matches';
 result.liveSha256=createHash('sha256').update(normalized(live)).digest('hex');
}
console.log(JSON.stringify(result,null,2));
