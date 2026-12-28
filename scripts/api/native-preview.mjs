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
 const nav='<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;padding:9px 16px;background:#e5f5f0;color:#17594e;font:13px/1.5 system-ui"><a href="../api/native-alpha/index.html" style="color:inherit;font-weight:700">← API Vanilla 0.3 alpha</a><a href="cells.html" style="color:inherit;font-weight:700">Chọn ô + clipboard</a><a href="detail.html" style="color:inherit;font-weight:700">Grid chi tiết</a><a href="layout.html" style="color:inherit;font-weight:700">Ghim và sắp xếp</a><a href="distinct.html" style="color:inherit;font-weight:700">Lọc checkbox</a><a href="datasource.html" style="color:inherit;font-weight:700">DataSource</a><a href="schema.html" style="color:inherit;font-weight:700">Schema và HTTP</a><a href="choices.html" style="color:inherit;font-weight:700">Remote choices</a><a href="cascade.html" style="color:inherit;font-weight:700">Cascade</a><a href="choice-adapter.html" style="color:inherit;font-weight:700">DataSource choices</a><a href="grid-state.html" style="color:inherit;font-weight:700">Lưu trạng thái Grid</a><a href="edit-events.html" style="color:inherit;font-weight:700">Editor events</a><a href="grid-events.html" style="color:inherit;font-weight:700">Điều khiển Grid</a><a href="offline.html" style="color:inherit;font-weight:700">Ngoại tuyến</a><a href="group-paging.html" style="color:inherit;font-weight:700">Phân trang nhóm</a><a href="grid-row-templates.html" style="color:inherit;font-weight:700">Mẫu hàng Grid</a><a href="grid-loaders.html" style="color:inherit;font-weight:700">Loading và nhãn Grid</a><a href="grid-uid.html" style="color:inherit;font-weight:700">Tra UID bản ghi</a><a href="accent-filter.html" style="color:inherit;font-weight:700">Lọc theo locale</a><a href="grid-context.html" style="color:inherit;font-weight:700">Menu ngữ cảnh Grid</a><a href="grid-highlights.html" style="color:inherit;font-weight:700">Highlight và tổng vùng chọn</a><a href="grid-source.html" style="color:inherit;font-weight:700">Đổi nguồn Grid</a><a href="grid-numeric.html" style="color:inherit;font-weight:700">Ô số Grid</a><a href="date-modern.html" style="color:inherit;font-weight:700">Lịch hiện đại</a><a href="date-segments.html" style="color:inherit;font-weight:700">Nhập ngày theo phần</a><a href="date-options.html" style="color:inherit;font-weight:700">Lịch &amp; ngày giờ</a><a href="approval.html" style="color:inherit;font-weight:700">Duyệt đề nghị</a><a href="choice-separator.html" style="color:inherit;font-weight:700">Gợi ý nhiều từ</a><a href="choice-binding.html" style="color:inherit;font-weight:700">Binding lựa chọn</a><a href="choice-group.html" style="color:inherit;font-weight:700">Nhóm lựa chọn</a><a href="choice-adornments.html" style="color:inherit;font-weight:700">Chip và adornment</a><a href="choice-search.html" style="color:inherit;font-weight:700">Tìm kiếm và gợi ý</a><a href="adaptive.html" style="color:inherit;font-weight:700">Adaptive</a><a href="popup-options.html" style="color:inherit;font-weight:700">Popup</a><a href="numeric-options.html" style="color:inherit;font-weight:700">Ô nhập số</a><span>Static preview · 100.000 fixture records · browser only · thay đổi chỉ trong tab này</span></div>';
 for(const f of ['index.html','classic.html','parity.html','cells.html','detail.html','layout.html','distinct.html','datasource.html','schema.html','choices.html','cascade.html','choice-adapter.html','grid-state.html','edit-events.html','grid-events.html','date-options.html','date-segments.html','date-modern.html','grid-numeric.html','grid-source.html','grid-highlights.html','grid-context.html','accent-filter.html','grid-uid.html','grid-loaders.html','grid-row-templates.html','group-paging.html','offline.html','numeric-options.html','popup-options.html','adaptive.html','choice-search.html','choice-adornments.html','choice-group.html','choice-binding.html','choice-separator.html','approval.html']){
  let html=await readFile(join(source,'demo',f),'utf8');
  html=html.replaceAll('../dist/','./dist/').replaceAll('href="/dist/','href="dist/').replaceAll('src="/dist/','src="dist/').replaceAll('src="/demo/app.js"','src="app.js"').replaceAll('src="/demo/parity.js"','src="parity.js"').replace('<body>','<body>'+nav);
  html=html.replace('Server mock chạy loopback, không gửi dữ liệu ra ngoài. CSV phía máy chủ chỉ xuất cửa sổ hiện tại.','Provider mock chạy trong bộ nhớ của tab; không gọi HTTP API, không lưu dữ liệu thật. Bản local npm run demo chạy HTTP loopback. CSV/XLSX/PDF từ Grid remote chỉ xuất trang/view đang có.');
  html=html.replaceAll('Server 100.000','Fixture 100.000').replaceAll('Server · nhóm cuộn ảo','Fixture · nhóm cuộn ảo');
  if(f==='grid-highlights.html'||f==='grid-context.html'||f==='grid-uid.html'){const start=html.indexOf('const read=async(q,s)=>'),end=html.indexOf(f==='grid-context.html'?'\nconst log=[];':f==='grid-uid.html'?'\nlet grid,ds,chosen,':'\nlet grid,mode=',start);if(start<0||end<0)throw Error('Grid highlights fixture adapter changed');html=html.slice(0,start)+"import {recordRead} from './providers.mjs';const read=recordRead;"+html.slice(end);html=html.replace('<main id=\"app\">',nav+'<main id=\"app\">')}
  if(f==='grid-row-templates.html'){const start=html.indexOf('const remoteRead=async'),end=html.indexOf('\nfunction row(',start);if(start<0||end<0)throw Error('Row template fixture changed');html=html.slice(0,start)+"const remoteRead=async(q,signal)=>{await new Promise((resolve,reject)=>{if(signal.aborted)return reject(new DOMException('Aborted','AbortError'));const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve()},180);const cancel=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'))};signal.addEventListener('abort',cancel,{once:true})});signal.throwIfAborted();return queryLocal(original,q)};"+html.slice(end);html=html.replaceAll('HTTP phân trang','Fixture phân trang').replaceAll('HTTP cuộn ảo','Fixture cuộn ảo')}
  if(f==='grid-loaders.html'){const start=html.indexOf('const remoteRead=async'),end=html.indexOf('\nconst messages=',start);if(start<0||end<0)throw Error('Loader fixture changed');html=html.slice(0,start)+"const remoteRead=async(q,signal)=>{const requested=mode;await new Promise((resolve,reject)=>{if(signal.aborted)return reject(new DOMException('Aborted','AbortError'));const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve()},800);const cancel=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'))};signal.addEventListener('abort',cancel,{once:true})});signal.throwIfAborted();if(requested==='error')throw Error('Fixture unavailable');return queryLocal(requested==='empty'?[]:rows,q)};"+html.slice(end);html=html.replace('HTTP fixture chậm','Fixture trong tab chậm').replace('mô phỏng HTTP chậm','mô phỏng provider chậm')}
  if(f==='offline.html'){const start=html.indexOf('let calls=0;const read='),end=html.indexOf('\nconst ds=',start);if(start<0||end<0)throw Error('Offline demo fixture shape changed');html=html.slice(0,start)+"import {recordRead} from './providers.mjs';let calls=0;const read=(q,s)=>{calls++;return recordRead(q,s)};"+html.slice(end);html=html.replaceAll('HTTP request','fixture request (không HTTP)')}
  if(f==='accent-filter.html')html=html.replace('<main id=\"app\">',nav+'<main id=\"app\">');
  if(f==='cells.html')html=html.replace('<main id="app">',nav+'<main id="app">');
  if(f==='index.html'&&!html.includes('id="numeric"')){
   html=html.replace('<p class="footnote">','<section class="panel" id="preview-advanced"><div class="caption"><h2>Native 0.3 · nhập liệu và layout nâng cao</h2><small>Fixture browser</small></div><div class="fields"><div><label>Số tiền (vi-VN)</label><div id="preview-numeric"></div></div><div><label>100.000 lựa chọn</label><div id="preview-choice"></div></div><div><label>Ngày khóa Chủ nhật</label><div id="preview-date"></div></div><div><label>Giờ bước 15 phút</label><div id="preview-datetime"></div></div></div><div class="nav"><button id="preview-system">Theo hệ thống</button><button id="preview-reset">Reset theme</button><button id="preview-pin">Pin khách hàng</button><button id="preview-unpin">Bỏ pin</button><button id="preview-row-size">Tăng cao hàng đầu</button><button id="preview-autofit">Auto-fit hàng đầu</button></div><p class="footnote" id="preview-feedback">Row resize chỉ áp dụng chế độ dữ liệu thường. Virtual list chỉ windowing những mục đã tải.</p></section><p class="footnote">');
  }
  await writeFile(join(dest,f),html);
 }
 await writeFile(join(dest,'parity.js'),(await readFile(join(source,'demo','parity.js'),'utf8')).replaceAll("'/dist/","'./dist/"));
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
 // Additional previews are view-only integrations against the new public API.
 // If built-in demo includes equivalent numeric control, leave it untouched.
 if(!(await readFile(join(source,'demo','index.html'),'utf8')).includes('id="numeric"')){
   app="import {createNumericTextBox, getTheme, resetTheme} from './dist/index.js';\n"+app;
   app=app.replace("filterMode:'both',debounceMs:300","filterMode:'both',debounceMs:300,resizable:{columns:true,rows:true},");
   app=app.replace(',resizable:{columns:true,rows:true},,',',resizable:{columns:true,rows:true},');
   app+=`\nconst numberBox=createNumericTextBox('#preview-numeric',{value:12345.67,min:0,max:1000000,culture:'vi-VN',decimals:2,step:1000,label:'Số tiền'});
   const manyChoices=Array.from({length:100000},(_,i)=>({value:i+1,label:'Mục '+(i+1)}));
   const largeChoice=createDropDownList('#preview-choice',{items:manyChoices,virtual:{itemHeight:40,maxHeight:280,overscan:4},label:'100.000 lựa chọn'});
   createDatePicker('#preview-date',{disableDates:d=>d.getDay()===0,label:'Không chọn Chủ nhật'});
   createDateTimePicker('#preview-datetime',{timeInterval:15,label:'Giờ bước 15 phút'});
   const message=text=>document.querySelector('#preview-feedback').textContent=text;
   document.querySelector('#preview-system').onclick=()=>{setTheme(app,{mode:'system'});message('System: '+getTheme(app).resolvedMode)};
   document.querySelector('#preview-reset').onclick=()=>{resetTheme(app);message('Đã reset theme host')};
   document.querySelector('#preview-pin').onclick=()=>{grid.pinColumn('customer','left');message(JSON.stringify(grid.getPinnedColumns()))};
   document.querySelector('#preview-unpin').onclick=()=>{grid.pinColumn('customer',false);message('Đã bỏ pin')};
   const firstId=()=>grid.dataSource.id(grid.dataSource.snapshot.data[0]);
   document.querySelector('#preview-row-size').onclick=()=>{try{const id=firstId();grid.resizeRow(id,68);message('Chiều cao '+grid.getRowHeight(id)+' px')}catch(e){message(e.message)}};
   document.querySelector('#preview-autofit').onclick=()=>{try{grid.autoFitRow(firstId());message('Đã auto-fit hàng đầu')}catch(e){message(e.message)}};
   window.demo.advanced={numberBox,largeChoice};
   `;
 }
 if(app.includes('fetch(')||app.includes("'/dist/"))throw Error('Unresolved network provider or root-relative runtime import');
 await writeFile(join(dest,'app.js'),app);await cp(join(source,'demo','fixture.mjs'),join(dest,'fixture.mjs'));
 console.log('Native '+nativeBuild.version+' static preview: frozen modules and optional reports; fixture-only providers, mutations, grouped rows and receipts in browser memory.');
}
