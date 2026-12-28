// Native preview sources are built at CI time from packages/vanilla. No
// generated declarations/dist/demo snapshot is committed to the legacy repo.
import {stat,readFile,readdir} from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
export const nativeDocFiles={'native-api':'API.md','native-cdn':'CDN.md','native-kendo-audit':'KENDO-API-AUDIT.md','native-remote':'REMOTE.md','native-remote-batch':'REMOTE-BATCH.md','native-cells':'CELL-SELECTION.md','native-detail':'DETAIL-ROWS.md','native-layout':'GRID-LAYOUT.md','native-distinct':'DISTINCT-FILTER.md','native-datasource':'DATASOURCE-LIFECYCLE.md','native-schema':'DATA-SCHEMA.md','native-choice-paging':'CHOICE-PAGING.md','native-choice-range':'CHOICE-RANGE.md','native-choice-custom':'CHOICE-CUSTOM.md','native-choice-cascade':'CHOICE-CASCADE.md','native-choice-adapter':'CHOICE-DATASOURCE.md','native-grid-state':'GRID-STATE.md','native-edit-events':'EDIT-EVENTS.md','native-grid-events':'GRID-EVENTS.md','native-date-options':'DATE-OPTIONS.md','native-date-segments':'DATE-SEGMENTS.md','native-date-modern':'DATE-MODERN.md','native-grid-numeric':'GRID-NUMERIC.md','native-grid-source':'GRID-SOURCE.md','native-grid-highlights':'GRID-HIGHLIGHTS.md','native-grid-context':'GRID-CONTEXT.md','native-accent-filter':'ACCENT-FILTER.md','native-grid-uid':'GRID-UID.md','native-numeric-options':'NUMERIC-OPTIONS.md','native-popup-options':'POPUP-OPTIONS.md','native-adaptive':'ADAPTIVE.md','native-choice-search':'CHOICE-SEARCH.md','native-choice-adornments':'CHOICE-ADORNMENTS.md','native-choice-group':'CHOICE-GROUPING.md','native-choice-binding':'CHOICE-BINDING.md','native-choice-separator':'CHOICE-SEPARATOR.md','native-approval-migration':'APPROVAL-MIGRATION.md','native-kendo-evidence':'KENDO-EVIDENCE.md','native-feature-matrix':'FEATURE-MATRIX.md','native-reports':'REPORTS.md','native-widgets':'WIDGETS-ADVANCED.md'};
export const declarationFiles=['data','grid','widgets','dom','grouped-window','numeric','distinct','reports'];
export const runtimeFiles=['index.js','data.js','grid.js','dom.js','widgets.js','grouped-window.js','numeric.js','clipboard.js','distinct.js','reports.js','xom-ui.css','xom-ui.iife.js','xom-ui.esm.js','cdn-manifest.json','xom-ui.reports.iife.js','REPORT_LICENSES.txt'];
export async function loadNativeBuild(root){
 const override=process.env.XOM_NATIVE_BUILD_ROOT;
 const nativeRoot=resolve(override||join(root,'packages','vanilla'));
 try{await stat(join(nativeRoot,'package.json'))}catch(error){if(!override&&error.code==='ENOENT')return null;throw error}
 const pkg=JSON.parse(await readFile(join(nativeRoot,'package.json'),'utf8'));
 if(pkg.name!=='@hao159/xom-ui-vanilla'||pkg.version!=='0.3.0-alpha.39')throw Error('Unexpected native preview version; update and verify API catalogue before publishing');
 const required=[...runtimeFiles.map(f=>'dist/'+f),...declarationFiles.map(f=>'dist/'+f+'.d.ts'),'dist/index.d.ts','demo/index.html','demo/app.js','demo/fixture.mjs','demo/classic.html','demo/parity.html','demo/parity.js','demo/cells.html','demo/detail.html','demo/layout.html','demo/distinct.html','demo/datasource.html','demo/schema.html','demo/choices.html','demo/cascade.html','demo/choice-adapter.html','demo/grid-state.html','demo/edit-events.html','demo/grid-events.html','demo/date-options.html','demo/date-segments.html','demo/date-modern.html','demo/grid-numeric.html','demo/grid-source.html','demo/grid-highlights.html','demo/grid-context.html','demo/accent-filter.html','demo/grid-uid.html','demo/numeric-options.html','demo/popup-options.html','demo/adaptive.html','demo/choice-search.html','demo/choice-adornments.html','demo/choice-group.html','demo/choice-binding.html','demo/choice-separator.html','demo/approval.html','demo/server.mjs','LICENSE','NOTICE',...Object.values(nativeDocFiles).map(f=>'docs/'+f)];
 async function gather(dir){const result=[];for(const ent of await readdir(join(nativeRoot,dir),{withFileTypes:true}))ent.isDirectory()?result.push(...await gather(dir+'/'+ent.name)):result.push(dir+'/'+ent.name);return result}
 required.push(...await gather('dist/report-licenses'));
 const manifest=[];
 for(const file of required.sort()){
  let bytes;try{bytes=await readFile(join(nativeRoot,file))}catch(error){throw Error('Native preview build artifact missing: '+file+'; run npm ci --prefix packages/vanilla && npm run build --prefix packages/vanilla',{cause:error})}
  manifest.push(createHash('sha256').update(bytes).digest('hex')+'  '+file);
 }
 return {root:nativeRoot,version:pkg.version,manifest:manifest.join('\n')+'\n',docs:Object.fromEntries(Object.entries(nativeDocFiles).map(([slug,file])=>[slug,{input:join(nativeRoot,'docs',file),source:'packages/vanilla/docs/'+file}]))};
}
