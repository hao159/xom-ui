import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {runtimeFiles} from './native-stage.mjs';
// Reuse the candidate's deterministic demo logic, not a made-up backend.
// Remove Node-specific HTTP/hash functions; browser-only mutation receipts are
// per-tab ephemeral and explicitly labeled. Core/Reports runtime bytes remain
// unchanged and actual dependency notices are copied with the preview.
export async function buildNativePreview(nativeBuild,out){
 const source=nativeBuild.root,dest=join(out,'native-preview');
 await mkdir(join(dest,'dist'),{recursive:true});
 for(const f of runtimeFiles)await cp(join(source,'dist',f),join(dest,'dist',f));
 await cp(join(source,'dist','report-licenses'),join(dest,'dist','report-licenses'),{recursive:true});
 for(const f of ['LICENSE','NOTICE'])await cp(join(source,f),join(dest,f));
 await writeFile(join(dest,'MANIFEST.sha256'),nativeBuild.manifest);
 await writeFile(join(dest,'SOURCE.md'),`# Xóm UI Vanilla ${nativeBuild.version} preview\nRuntime copied from built packages/vanilla/dist. Manifest hashes input runtime, declarations, original demo and guides; generated static adapter fixture-only. Browser mutations are ephemeral, no HTTP API/production DB. Optional report licenses accompany module.\n`);
 const nav='<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;padding:9px 16px;background:#e5f5f0;color:#17594e;font:13px/1.5 system-ui"><a href="../api/native-alpha/index.html" style="color:inherit;font-weight:700">← API Vanilla 0.2 alpha</a><span>Static preview · 100.000 fixture records · browser only · thay đổi chỉ trong tab này</span></div>';
 for(const f of ['index.html','classic.html']){
  let html=await readFile(join(source,'demo',f),'utf8');
  html=html.replaceAll('href="/dist/','href="dist/').replaceAll('src="/dist/','src="dist/').replaceAll('src="/demo/app.js"','src="app.js"').replace('<body>','<body>'+nav);
  html=html.replace('Server mock chạy loopback, không gửi dữ liệu ra ngoài. CSV phía máy chủ chỉ xuất cửa sổ hiện tại.','Provider mock chạy trong bộ nhớ của tab; không gọi HTTP API, không lưu dữ liệu thật. Bản local npm run demo chạy HTTP loopback. CSV/XLSX/PDF từ Grid remote chỉ xuất trang/view đang có.');
  html=html.replaceAll('Server 100.000','Fixture 100.000').replaceAll('Server · nhóm cuộn ảo','Fixture · nhóm cuộn ảo');
  await writeFile(join(dest,f),html);
 }
 const server=await readFile(join(source,'demo','server.mjs'),'utf8');
 const fieldStart=server.indexOf('const fields='),fieldEnd=server.indexOf('\nconst hash=',fieldStart);
 const validStart=server.indexOf('function validateQuery('),validEnd=server.indexOf('\nexport function startServer',validStart);
 if(fieldStart<0||fieldEnd<0||validStart<0||validEnd<0)throw Error('Frozen demo server shape changed; revalidate fixture adapter');
 const pure=server.slice(fieldStart,fieldEnd)+'\n'+server.slice(validStart,validEnd);
 const providers=`import {queryLocal,makeGroups,groupPathKey,groupScalar} from './dist/index.js';
 import {orders,statuses} from './fixture.mjs';
 ${pure}
 let all;const rows=()=>all??=orders(100000);let version=1;const receipts=new Map();
 const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))).map(v=>v.toString(16).padStart(2,'0')).join('');
 function delay(signal,ms=20){return new Promise((resolve,reject)=>{if(signal?.aborted){reject(new DOMException('Aborted','AbortError'));return}let timer;const cancel=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);reject(new DOMException('Aborted','AbortError'))};timer=setTimeout(()=>{signal?.removeEventListener('abort',cancel);resolve()},ms);signal?.addEventListener('abort',cancel,{once:true})})}
 export async function recordRead(input,signal){await delay(signal);const q=validateQuery(structuredClone(input));const group=q.group??[];const result=queryLocal(rows(),{...q,group:[],sort:[...group,...q.sort.filter(s=>!group.some(g=>g.field===s.field))]});if(group.length)result.groups=makeGroups(result.data,group);if(signal?.aborted)throw new DOMException('Aborted','AbortError');return result}
 export async function logicalRead(input,signal){await delay(signal);const q=validateQuery(structuredClone(input));if(!q.group.length||typeof q.requestId!=='string'||q.requestId.length>120||typeof q.includeFooters!=='boolean'||!Array.isArray(q.expandedGroups)||q.expandedGroups.length>256)throw Error('Bad grouped request');for(const path of q.expandedGroups){if(!Array.isArray(path)||!path.length||path.length>q.group.length||path.some((part,i)=>part.field!==q.group[i].field||!['string','number','boolean'].includes(typeof part.value)&&part.value!==null))throw Error('Bad expansion')};const revision=String(version)+'-'+(await hash([q.group,q.filter,q.sort,q.aggregate])).slice(0,20);if(signal?.aborted)throw new DOMException('Aborted','AbortError');const result=queryLocal(rows(),q),window=groupedRows(q,result.groups??[]);return {offset:q.offset,take:q.take,requestId:q.requestId,revision,recordTotal:result.total,aggregates:result.aggregates??{},...window}}
 export async function lookup(term,signal){await delay(signal);return statuses.filter(s=>s.toLowerCase().includes(term.toLowerCase())).map(value=>({value,label:value}))}
 export async function mutate(row,previous,signal,ctx,fault=''){const raw=structuredClone({...ctx,row,previous});if(typeof raw.requestId!=='string'||!/^[0-9a-f-]{36}$/i.test(raw.requestId)||!['create','update','delete'].includes(raw.kind))throw Error('Invalid mutation');const fingerprint=await hash(raw),prior=receipts.get(raw.requestId);if(prior){if(prior!==fingerprint)throw Error('Idempotency key reused with changed payload');return}const validated=validateOrder(raw.row),old=raw.kind==='create'?null:validateOrder(raw.previous);const params=new URLSearchParams(fault.replace(/^\\?/,''));await delay(signal,Math.min(1500,Math.max(20,Number(params.get('delay'))||20)));if(signal?.aborted)throw new DOMException('Aborted','AbortError');const data=rows(),index=data.findIndex(r=>r.id===validated.id);
  if(raw.kind==='create'){if(index>=0)throw Error('Mã đơn đã tồn tại');data.push(validated)}else{if(validated.id!==old.id||index<0||(await hash(data[index]))!==(await hash(old)))throw Error('Dữ liệu đã thay đổi. Tải lại trước khi sửa.');if(signal?.aborted)throw new DOMException('Aborted','AbortError');if(raw.kind==='update')data[index]=validated;else data.splice(index,1)}
  receipts.set(raw.requestId,fingerprint);version++;if(params.has('lose'))throw Error('Phản hồi fixture bị gián đoạn sau commit; thử lại cùng nội dung.');}
 `;
 await writeFile(join(dest,'providers.mjs'),providers);
 let app=await readFile(join(source,'demo','app.js'),'utf8');
 const oldImport="from '/dist/index.js';";if(!app.includes(oldImport))throw Error('Native preview import changed');
 app=app.replace(oldImport,"from './dist/index.js';import {recordRead,logicalRead,lookup,mutate} from './providers.mjs';");
 const oldLookup='const r=await fetch(`/api/suggestions?term=${encodeURIComponent(term)}`,{signal});return r.json()';
 if(!app.includes(oldLookup))throw Error('Native preview suggestion provider changed');
 app=app.replace(oldLookup,"return lookup(term,signal)");
 const i=app.indexOf('async function read(q,signal)'),j=app.indexOf('\nfunction start(which)',i);
 if(i<0||j<0)throw Error('Native preview providers changed');
 app=app.slice(0,i)+`async function read(q,signal){reads++;return recordRead(q,signal)}
 async function groupedRead(q,signal){reads++;return logicalRead(q,signal)}
 async function mutation(row,previous,signal,ctx){return mutate(row,previous,signal,ctx,mutationFault)}
 `+app.slice(j);
 app=app.replaceAll('API HTTP thực','Fixture browser (không HTTP)').replaceAll("import('/dist/reports.js')","import('./dist/reports.js')");
 if(app.includes('fetch(')||app.includes("'/dist/"))throw Error('Unresolved network provider or root-relative runtime import');
 await writeFile(join(dest,'app.js'),app);await cp(join(source,'demo','fixture.mjs'),join(dest,'fixture.mjs'));
 console.log('Native phase2 static preview: frozen modules and optional reports; fixture-only providers, mutations, grouped rows and receipts in browser memory.');
}
