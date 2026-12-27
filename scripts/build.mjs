import { build } from 'esbuild';
import { mkdir, rm, readFile, writeFile, readdir, copyFile, stat } from 'node:fs/promises';
import { resolve, relative, dirname, basename, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildThemeVariablesCSS } from '../src/theme-tokens.js';
import { buildCoreIconsCSS } from '../src/icons.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const pkg = JSON.parse(await readFile(join(root,'package.json'),'utf8'));
const modules = join(root,'node_modules');
const opts = {
  absWorkingDir: root, bundle:true, platform:'browser', target:['es2020'],
  // Core has some free global "$" references in addition to window.jQuery.
  // Bind only free identifiers at build time to the selected jQuery registry;
  // local variable names and window.$ belonging to other libraries are untouched.
  define:{'$':'window.jQuery'},
  minify:true, legalComments:'eof', logLevel:'warning', metafile:true
};
const metas = [];

// The browser bundle consists of the unmodified, licensed Core modules and
// independently authored Grid. A preflight prevents loading over an existing
// incomplete or different jQuery/Kendo installation.
await rm(dist,{recursive:true,force:true});
await mkdir(join(dist,'licenses'),{recursive:true});
const core = await build({...opts,entryPoints:['src/core-widgets.js'],format:'iife',write:false});
const culture = await build({...opts,entryPoints:['src/cultures-vi.js'],format:'iife',write:false});
const classic = await build({...opts,entryPoints:['src/classic.js'],format:'iife',write:false});
metas.push(core.metafile,culture.metafile,classic.metafile);
const code = x => x.outputFiles[0].text;
const banner = '/*! Xóm UI '+pkg.version+' | Apache-2.0 | Kendo Core bundled via esbuild, free $ bound to window.jQuery | See THIRD_PARTY_LICENSES.txt */\n';
const preflight = `
;(function () {
  if (typeof window === 'undefined' || !window.document) throw new Error('Xóm UI requires a browser.');
  if (window.XomUI) {
    if (window.XomUI.version === ${JSON.stringify(pkg.version)} && window.XomUI.$ === window.jQuery && window.XomUI.kendo === window.kendo) return;
    throw new Error('A different Xóm UI runtime is already loaded.');
  }
  var jq = window.jQuery;
  var version = String(jq && jq.fn && jq.fn.jquery || '').split('.').map(Number);
  if (typeof jq !== 'function' || !jq.fn || !((version[0] === 1 && version[1] >= 10) || version[0] === 2 || (version[0] === 3 && version[1] <= 6))) {
    throw new Error('Load jQuery 1.10–3.6.x (tested 3.6.4) before Xóm UI.');
  }
  var names = ['DatePicker','DateTimePicker','DropDownList','MultiSelect','AutoComplete','ComboBox'];
  var kd = window.kendo;
  var full = !!kd && kd.data && typeof kd.data.DataSource === 'function' && names.every(function (name) { return kd.ui && typeof kd.ui[name] === 'function' && typeof jq.fn['kendo'+name] === 'function'; });
  var partial = !!kd || names.some(function(name){return !!jq.fn['kendo'+name]});
  if (!full && partial) throw new Error('Incomplete Kendo runtime detected. Do not mix overlapping Core or paid widget script bundles.');
  if (full && kd.jQuery && kd.jQuery !== jq && !Object.prototype.isPrototypeOf.call(jq.fn,kd.jQuery.fn)) throw new Error('Kendo Core uses a different jQuery registry.');
  if (!full) {
    ${code(core)}
  }
  if (!window.kendo.cultures['vi-VN']) {
    ${code(culture)}
  }
  ${code(classic)}
  if (!full) { window.XomUI.applyCoreIcons(); window.XomUI.install(jq,{strictDateInput:true}); }
})();
`;
await writeFile(join(dist,'xom-ui.min.js'),banner+preflight);

// ESM exports are split so reports/download dependencies load only when
// invoked. jQuery is external and resolves to the consuming app's registry.
const esm = await build({...opts, entryPoints:{'xom-ui.esm':'src/index.js','xom-ui.jquery':'src/jquery.js'},
  outdir:dist,format:'esm',splitting:true, external:['jquery'],
  chunkNames:'chunks/[name]-[hash]', banner:{js:banner}});
metas.push(esm.metafile);
const cjs = await build({...opts, entryPoints:['src/index.js'],outfile:join(dist,'xom-ui.cjs'),
  format:'cjs',external:['jquery'],banner:{js:banner}});
metas.push(cjs.metafile);

await copyFile(join(modules,'jquery/dist/jquery.min.js'),join(dist,'jquery.min.js'));
await copyFile(join(modules,'jquery/dist/jquery.min.map'),join(dist,'jquery.min.map'));
const theme = await readFile(join(modules,'@progress/kendo-theme-default/dist/default-main.css'),'utf8');
const gridCSS = await readFile(join(root,'src/grid.css'),'utf8')+'\n'+buildCoreIconsCSS();
const themeCSS = buildThemeVariablesCSS()+'\n'+await readFile(join(root,'src/theme.css'),'utf8');
const themeNotice = '/*! Official Default Theme 14.12.0; Copyright Progress Software Corporation. Apache-2.0; see licenses. */\n';
await writeFile(join(dist,'xom-ui.css'),themeNotice+theme+'\n'+gridCSS+'\n'+themeCSS);
await writeFile(join(dist,'xom-grid.css'),banner+gridCSS+'\n'+themeCSS);
await copyFile(join(root,'LICENSE'),join(dist,'LICENSE'));
await copyFile(join(root,'NOTICE'),join(dist,'NOTICE'));

// Preserve notices for actually bundled npm packages and their transitive
// dependencies. Bundle legal comments are also retained by esbuild.
const packageRoots = new Map();
async function addPackage(dir) {
  const resolved = resolve(dir);
  let p;
  try {p=JSON.parse(await readFile(join(resolved,'package.json'),'utf8'));} catch {return;}
  if (!p.name) return;
  packageRoots.set(resolved, p);
}
for (const meta of metas) {
  for(const input of Object.keys(meta.inputs)) {
    const absolute = resolve(root,input);
    const parts = absolute.split(sep);
    const index = parts.lastIndexOf('node_modules');
    if(index < 0 || !parts[index+1]) continue;
    const end = index + (parts[index+1].startsWith('@') ? 3 : 2);
    await addPackage(parts.slice(0,end).join(sep));
  }
}
for (const name of ['jquery','kendo-ui-core','@progress/kendo-theme-default','fflate','jspdf','jspdf-autotable']) {
  await addPackage(join(modules,name));
}
let licenses = 'Xóm UI bundled third-party license notices\n'+
  'The following notices refer to the actual packages used by the generated bundles.\n'+
  'Source packages retain their respective authors and licenses.\n';
const sorted = [...packageRoots].sort((a,b)=>a[1].name.localeCompare(b[1].name)||String(a[1].version).localeCompare(String(b[1].version)));
for(const [dir, info] of sorted) {
  const label = info.name+'@'+info.version;
  licenses += '\n\n'+ '='.repeat(65)+'\n'+label+'\nLicense metadata: '+JSON.stringify(info.license || info.licenses || 'See package notice')+'\n';
  const files = (await readdir(dir)).filter(name=>/^(license|licence|copying|notice)([._-]|$)/i.test(name));
  let count = 0;
  for(const file of files) {
    const loc=join(dir,file);
    const metadata=await stat(loc);
    if (!metadata.isFile() || metadata.size > 2_000_000) continue;
    const data = await readFile(loc,'utf8');
    licenses += '\n--- '+file+' ---\n'+data+'\n';
    count++;
    const dest = join(dist,'licenses',label.replaceAll('/','_')+'-'+file);
    await writeFile(dest,data);
  }
  if(!count) {
    licenses += '\nNo separate root license file shipped by this npm package. See registry metadata and legal comments in bundle.\n';
  }
}
const fontFiles=(await readdir(join(root,'docs'))).filter(n=>/(?:font.*ofl|ofl.*font)/i.test(n));
for(const filename of fontFiles) {
  const data=await readFile(join(root,'docs',filename),'utf8');
  await writeFile(join(dist,'licenses',filename),data);
  licenses += '\n\n--- '+filename+' ---\n'+data+'\n';
}
await writeFile(join(dist,'THIRD_PARTY_LICENSES.txt'),licenses);
console.log('Built Xóm UI classic JS, ESM, CommonJS and CSS; collected '+packageRoots.size+' bundled package notices.');
