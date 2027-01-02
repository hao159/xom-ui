import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, rm, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import { resolve, join, sep } from 'node:path';
await rm(new URL('../dist', import.meta.url),{force:true,recursive:true});
await mkdir(new URL('../dist', import.meta.url),{recursive:true});
execFileSync('node_modules/.bin/tsc',['-p','tsconfig.json'],{stdio:'inherit'});
for(const entry of [{format:'iife',globalName:'XomUIVanilla',outfile:'dist/xom-ui.iife.js'},{format:'esm',outfile:'dist/xom-ui.esm.js'}]){
 const built=await build({entryPoints:['src/index.ts'],bundle:true,target:'es2022',platform:'browser',...entry,minify:true,legalComments:'eof',metafile:true});
 if(Object.keys(built.metafile.inputs).some(p=>!p.startsWith('src/'))||Object.values(built.metafile.outputs).some(o=>o.imports.length))throw Error('Core CDN must be self-contained, using first-party code only');
}
await copyFile('src/style.css','dist/xom-ui.css');
// Reports are opt-in split distribution; they never inflate the core IIFE.
const reports = await build({entryPoints:['src/reports.ts'],bundle:true,target:'es2022',format:'esm',platform:'browser',minify:true,outfile:'dist/reports.js',legalComments:'eof',metafile:true});
const reportsIife = await build({entryPoints:['src/reports.ts'],bundle:true,target:'es2022',format:'iife',platform:'browser',globalName:'XomUIVanillaReports',minify:true,outfile:'dist/xom-ui.reports.iife.js',legalComments:'eof',metafile:true});

// Record only dependencies actually bundled into the report entrypoints.
const packageRoots = new Set();
for (const meta of [reports.metafile,reportsIife.metafile]) for(const input of Object.keys(meta.inputs)){
  const parts=resolve(input).split(sep), i=parts.lastIndexOf('node_modules');
  if(i<0||!parts[i+1])continue;
  packageRoots.add(parts.slice(0,i+(parts[i+1].startsWith('@')?3:2)).join(sep));
}
await mkdir('dist/report-licenses',{recursive:true});
let notices='Xóm UI Vanilla optional reporting module: bundled third-party notices\n';
for(const root of [...packageRoots].sort()){
 const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
 notices+=`\n=== ${pkg.name}@${pkg.version} (${pkg.license||'see notice'}) ===\n`;
 for(const name of await readdir(root)){
   if(!/^(license|licence|copying|notice)([._-]|$)/i.test(name))continue;
   const path=join(root,name),info=await stat(path);
   if(!info.isFile()||info.size>2_000_000)continue;
   const text=await readFile(path,'utf8');
   notices+=`\n--- ${name} ---\n${text}\n`;
   await writeFile(join('dist/report-licenses',`${pkg.name.replaceAll('/','_')}@${pkg.version}-${name}`),text);
 }
}
const fontLicense=await readFile('docs/export-font-OFL.txt','utf8');
await writeFile('dist/report-licenses/export-font-OFL.txt',fontLicense);
await writeFile('dist/REPORT_LICENSES.txt',notices+'\n=== Original embedded font subset (SIL OFL 1.1) ===\n'+fontLicense);
console.log('Optional report bundles built with',packageRoots.size,'dependency notices.');

await execFileSync(process.execPath,['scripts/cdn.mjs'],{stdio:'inherit'});
