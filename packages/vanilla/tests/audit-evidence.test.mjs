import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const repo=fileURLToPath(new URL('../../../',import.meta.url)),prefix='packages/vanilla/';
test('frozen evidence baseline and named promotion gate fail closed',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'xom-audit-'));
 try{const files=[prefix+'scripts/kendo-audit.mjs',prefix+'package.json',prefix+'docs/KENDO-API-INVENTORY.json',prefix+'docs/KENDO-API-EVIDENCE-BASELINE.json',prefix+'docs/KENDO-API-EVIDENCE.json',prefix+'docs/KENDO-API-AUDIT.json',prefix+'docs/KENDO-API-AUDIT.md','.github/workflows/vanilla-ci.yml'];const ledgerPath=prefix+'docs/KENDO-API-EVIDENCE.json',ledger=JSON.parse(await readFile(join(repo,ledgerPath),'utf8'));for(const entry of Object.values(ledger.rows))files.push(prefix+entry.file);for(const file of new Set(files)){const dest=join(dir,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(repo,file),dest)}const run=(...args)=>spawnSync(process.execPath,[join(dir,prefix+'scripts/kendo-audit.mjs'),...args],{encoding:'utf8'});assert.equal(run('--check').status,0);
 const promoted='dropdownlist.configuration.index',without=structuredClone(ledger);delete without.rows[promoted];await writeFile(join(dir,ledgerPath),JSON.stringify(without));const missing=run();assert.notEqual(missing.status,0);assert.match(missing.stderr,/New promotion lacks named evidence: dropdownlist.configuration.index/);
 const bad=structuredClone(ledger);bad.rows[promoted].test='not a real test';await writeFile(join(dir,ledgerPath),JSON.stringify(bad));const missingTest=run();assert.notEqual(missingTest.status,0);assert.match(missingTest.stderr,/Named test missing/);
 await writeFile(join(dir,ledgerPath),JSON.stringify(ledger));const bp=join(dir,prefix+'docs/KENDO-API-EVIDENCE-BASELINE.json');await writeFile(bp,(await readFile(bp,'utf8'))+' ');const tampered=run();assert.notEqual(tampered.status,0);assert.match(tampered.stderr,/Frozen evidence baseline changed/)
 }finally{await rm(dir,{recursive:true,force:true})}
});
