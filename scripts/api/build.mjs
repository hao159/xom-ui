// Static, versioned developer reference. A verified new edition may provide its
// own catalogue in the same structure; never alias legacy signatures to it.
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { join, dirname, posix } from 'node:path';
import { legacyCatalog } from './legacy.mjs';

const labels={options:'Cấu hình',methods:'Phương thức',events:'Sự kiện',properties:'Thuộc tính',functions:'Hàm khởi tạo / tiện ích',types:'Kiểu dữ liệu',configuration:'Member của kiểu dữ liệu'};
const order=Object.keys(labels);
const guideNames={'getting-started':'Cài đặt và bắt đầu','grid-coverage':'Phạm vi Grid & giới hạn','core-integration':'Core integration','server-record-grouping':'Server record paging / grouping / aggregate','grouped-server-virtual':'Grouped virtual protocol','remote-virtual-rows':'Remote ranges','grid-resizing':'Co giãn kiểu Excel','autocomplete':'Autocomplete & live filter','export':'Excel / PDF / CSV','compatibility-matrix':'Ma trận tương thích','theme':'Theme & token','theme-presets':'8 theme preset','icons':'SVG icon gallery','empty-state':'Empty states','migration-vi':'Chuyển đổi từ Kendo','release-0.5.0':'Release 0.5.0','native-api':'Vanilla · API tổng quan','native-remote':'Vanilla · hợp đồng HTTP','native-feature-matrix':'Vanilla · ma trận & chênh lệch legacy','native-reports':'Vanilla · optional Reports XLSX/PDF','native-widgets':'Vanilla · NumericTextBox, Date và Choice nâng cao'};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const code=(text,lang='TypeScript')=>`<div class="api-code"><div><span>${esc(lang)}</span><button data-copy type="button">Sao chép</button></div><pre><code>${esc(text)}</code></pre></div>`;
const rel=(file,target)=>posix.relative(posix.dirname(file),target)||posix.basename(target);
const link=(file,target,label,attrs='')=>`<a href="${esc(rel(file,target))}"${attrs}>${esc(label)}</a>`;
const compPath=(ed,c)=>`api/${ed.edition}/${c.id}/index.html`;
function groups(c){return order.map(category=>[category,c.members.filter(m=>m.category===category).sort((a,b)=>a.key.localeCompare(b.key))]).filter(x=>x[1].length)}
function docsLinks(file,c){return c.docs.map(g=>link(file,'docs/'+g+'.html',guideNames[g]||g)).join('')}
function shell(file,title,ed,c,content,toc,editions) {
 const base=rel(file,'api/index.html').replace(/index\.html$/,'')||'./';
 const active=c?.id;
 const sidebar=ed?ed.components.reduce((prev,x,i,arr)=>prev+
   ((i===0||x.family!==arr[i-1].family)?`<h3>${esc(x.family)}</h3>`:'')+
   link(file,compPath(ed,x),x.name,active===x.id?' class="current" aria-current="location"':'')+
   (active===x.id?`<div class="api-subnav">${groups(x).map(([name,list])=>`<a href="${esc(rel(file,compPath(ed,x)))}#${name}">${esc(labels[name])}<small>${list.length}</small></a>`).join('')}${x.id==='datasource'?link(file,ed.edition==='legacy'?'api/legacy/datasource/server.html':'docs/native-remote.html','Hợp đồng HTTP') : ''}</div>`:'')
 ,''):'';
 return `<!doctype html><html lang="vi" data-api-base="${esc(base)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(title)} — API reference Xóm UI"><title>${esc(title)} · Xóm UI API</title><link rel="icon" href="${rel(file,'logo.svg')}"><link rel="stylesheet" href="${rel(file,'site.css')}"><link rel="stylesheet" href="${rel(file,'api/reference.css')}"></head><body class="api-page"><a class="skip-link" href="#main">Chuyển đến nội dung</a><header class="page-head api-head"><div class="inner"><a class="site-brand" href="${rel(file,'index.html')}"><img class="brand-logo" src="${rel(file,'logo.svg')}" alt=""><span>Xóm UI<span class="brand-sub">DEVELOPER REFERENCE</span></span></a><nav class="nav-links" aria-label="Điều hướng chính">${link(file,'docs/getting-started.html','Docs')}${link(file,'api/index.html','API',' aria-current="page"')}${link(file,'index.html#demos','Demo')}<a class="git-link" href="https://github.com/hao159/xom-ui">GitHub</a><button class="theme-button" data-theme-toggle type="button">Tối</button></nav></div></header>
 <div class="api-layout"><aside class="api-nav"><div class="api-editions"><span class="eyebrow">API REFERENCE</span>${editions.map(x=>link(file,'api/'+x.edition+'/index.html',x.label,ed?.edition===x.edition?' class="current" aria-current="location"':'')).join('')}</div>
 <div class="api-search"><label for="api-search">Tìm toàn bộ API</label><div class="api-search-box"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.2 15.2 5.3 5.3"/></svg><input type="search" id="api-search" autocomplete="off" spellcheck="false" placeholder="grid.filterable, value..." aria-controls="api-results"><kbd>/</kbd></div><div role="status" class="api-search-status" aria-live="polite"></div><ul id="api-results" hidden></ul></div>
 <details class="api-components" open><summary>Thành phần & API</summary><nav aria-label="Thành phần API">${sidebar||editions.flatMap(x=>x.components.map(c=>link(file,compPath(x,c),x.name))).join('')}</nav></details></aside>
 <main id="main" class="api-main">${content}</main>
 ${toc?`<aside class="api-toc"><span class="eyebrow">TRÊN TRANG NÀY</span><nav aria-label="Trong trang">${toc}</nav></aside>`:''}</div>
 <footer class="site-footer"><div class="container inner"><span>Xóm UI · Tài liệu theo phiên bản · Apache-2.0</span><span><a href="https://github.com/hao159/xom-ui">Mã nguồn</a> · ${link(file,'dist/LICENSE','License')} · ${link(file,'dist/NOTICE','Notice')}</span></div></footer>
 <script src="${rel(file,'site.js')}"></script><script src="${rel(file,'api/reference.js')}"></script></body></html>`;
}
function editionIntro(ed){return ed.edition==='legacy'?'<div class="api-notice"><strong>Legacy v0.5.0 · cần jQuery.</strong> Grid là triển khai gốc của Xóm UI; DataSource cùng sáu bộ chọn/ngày giờ sử dụng Kendo UI Core Apache-2.0. Mọi API được ghi theo phạm vi công khai của bản này, không phải cam kết tương thích toàn bộ Grid thương mại. Các member Core có thể có API upstream bổ sung, chưa được Xóm UI kiểm chứng riêng.</div>':`<div class="api-notice"><strong>${esc(ed.label)}</strong> ${esc(ed.notice||'Tham khảo riêng theo phiên bản; không dùng chữ ký của edition khác.')}</div>`}
function componentCards(file,ed){
 return `<div class="api-cards">${ed.components.map(c=>`<a href="${rel(file,compPath(ed,c))}" class="api-card"><div><span class="api-tag">${esc(c.family)}</span><small>${c.members.length} mục</small></div><h3>${esc(c.name)}</h3><p>${esc(c.summary)}</p><strong>Xem API →</strong></a>`).join('')}</div>`;
}
function listTable(file,c,category,list){
 return `<section id="${category}" class="api-section"><h2>${esc(labels[category])}<span>${list.length}</span></h2><div class="api-table">${list.map(m=>`<a class="api-member-row" href="${rel(file,'api/'+m.url)}"><code>${esc(m.key)}</code><span>${esc(m.description)}</span><b aria-hidden="true">›</b></a>`).join('')}</div></section>`
}
function breadcrumbs(file,ed,c,m){return `<nav class="api-bread" aria-label="Breadcrumb">${link(file,'api/index.html','API')}<span>/</span>${link(file,'api/'+ed.edition+'/index.html',ed.label)}${c?`<span>/</span>${link(file,compPath(ed,c),c.name)}`:''}${m?`<span>/</span><span>${esc(labels[m.category])}</span>`:''}</nav>`}
function upstream(c){return c.upstream?`<a href="https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/${esc(c.upstream)}">Tài liệu API Core chính thức ↗</a>`:''}
function setup(file,ed,c){
 if(ed.edition!=='legacy'){
  const imports=[...new Set([...c.init.matchAll(/\b(create\w+|setTheme)\s*\(/g)].map(x=>x[1]))];
  const data=['grid','datasource','reports'].includes(c.id)?"const orders=[{id:1,name:'An',amount:200,city:'Huế'},{id:2,name:'Bình',amount:400,city:'HCM'}];\n":'';
  return `<p>Preview riêng: package local <code>@hao159/xom-ui-vanilla</code> alpha chưa publish npm. Dùng build/tarball đã xác minh. Tạo host <code>${c.id==='grid'?'&lt;div id="orders"&gt;':(c.id==='datasource'||c.id==='reports')?'(không cần host cho helper dữ liệu)':c.id==='theme'?'&lt;div id="app"&gt;':'&lt;div id="picker"&gt;'}</code>; factory chạy sau khi host tồn tại. Không import jQuery, không gọi install.</p>${code("import {"+imports.join(', ')+"} from '"+(c.importPath||'@hao159/xom-ui-vanilla')+"';\nimport '@hao159/xom-ui-vanilla/style.css';\n"+data+c.init,'JavaScript')}<p>Classic IIFE: <code>${c.id==='reports'?'window.XomUIVanillaReports':'window.XomUIVanilla'}</code>. ${link(file,'native-preview/classic.html','Demo classic →')}</p>`;
 } 
 const imports=c.init.match(/\b(create\w+|setTheme|renderEmptyState)\s*\(/g)?.map(x=>x.replace('(',''))||[];
 return `<p>Ví dụ npm dùng <code>@hao159/xom-ui</code> từ bản phát hành tương ứng. Tạo host <code>${c.id==='grid'?'&lt;div id="orders"&gt;':(c.id==='datasource'||c.id==='reports')?'(không cần host cho helper dữ liệu)':c.id==='icons'?'&lt;div id="icon"&gt;':c.id==='empty-state'?'&lt;div id="status"&gt;':'&lt;input id="picker"&gt;'}</code> khi cần.</p>${code(`import $ from 'jquery';\nimport {install${imports.length?', '+[...new Set(imports)].join(', '):''}} from '@hao159/xom-ui';\nimport '@hao159/xom-ui/style.css';\n\nawait install($, {culture:'vi-VN'});\n${['grid','datasource'].includes(c.id)?"const orders = [{id:1,name:'An',amount:200},{id:2,name:'Bình',amount:450}];\n":''}${c.id==='runtime'?'const runtime = await install($);':c.init}`,'JavaScript')}${c.id==='grid'?code("$('#orders').xomGrid({dataSource:orders,columns:['id','name','amount']});\nconst grid = $('#orders').data('xomGrid');",'jQuery'):c.owner==='Core'&&c.id!=='datasource'?code("$('#picker').kendo"+c.name+"("+c.init.slice(c.init.indexOf(', ')+2).replace(/\);$/,'')+");\nconst widget = $('#picker').data('kendo"+c.name+"');",'jQuery'):''}`;
}
async function emit(out,file,html){const dest=join(out,file);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,html)}
const apiServerExamples=`// Cấu hình DataSource thông thường với cả 5 server flags.
const ds = createDataSource({
  transport: {
    read:{url:'/api/orders/report',type:'POST',contentType:'application/json',dataType:'json'},
    parameterMap:(data,type)=>type==='read'?JSON.stringify(data):data
  },
  schema:{data:'rows',groups:'groups',total:'total',aggregates:'aggregates',model:{id:'id'}},
  pageSize:50, serverPaging:true,serverSorting:true,serverFiltering:true,
  serverGrouping:true,serverAggregates:true,
  aggregate:[{field:'amount',aggregate:'sum'}],
  group:[{field:'branch',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]
});`;
const request={skip:0,take:2,page:1,pageSize:2,sort:[{field:'id',dir:'asc'}],filter:{field:'branch',operator:'eq',value:'HCM'},group:[{field:'branch',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}],aggregate:[{field:'amount',aggregate:'sum'}]};
const response={total:3,aggregates:{amount:{sum:600}},groups:[{field:'branch',value:'HCM',hasSubgroups:false,itemCount:3,aggregates:{amount:{sum:600}},items:[{id:1,branch:'HCM',amount:100},{id:2,branch:'HCM',amount:200}]}]};
function serverContent(file,ed,c){
 return breadcrumbs(file,ed,c)+`<h1>Hợp đồng dữ liệu server</h1><p class="api-lead">Các phép paging, filtering, sorting, grouping và aggregate thông thường dùng đúng descriptor Core. Backend phải xử lý trên cùng dataset đã lọc, không lấy trang đang xem làm toàn bộ dữ liệu.</p><div class="api-notice"><strong>Không có server ORM adapter tích hợp.</strong> Ví dụ dưới đây là contract gốc minh họa, không phải endpoint đang chạy trên GitHub Pages.</div><h2 id="record">Record paging và group</h2>${code(apiServerExamples,'JavaScript')}<h3>Body request mẫu</h3>${code(JSON.stringify(request,null,2),'JSON')}<h3>Response mẫu</h3>${code(JSON.stringify(response,null,2),'JSON')}<p>Trang chứa 2 bản ghi, nhưng total là 3 và sum=600 từ cả 3 bản ghi hợp lệ. Nếu group rỗng, trả mảng theo schema.data. JSON grouped có cây groups theo đúng thứ tự descriptors.</p><h2 id="remote">Remote virtual flat</h2><p>Yêu cầu schema.model.id ổn định, total chính xác, skip/take echo đúng. Ví dụ response khi request skip:100, take:20:</p>${code(JSON.stringify({skip:100,take:20,total:102,revision:'v1',rows:[{id:101,amount:200},{id:102,amount:500}]},null,2),'JSON')}<p>Ảnh chụp dữ liệu nhất quán phụ thuộc backend; nếu snapshotField thay đổi cache cũ mất hiệu lực. ${link(file,'docs/remote-virtual-rows.html','Chi tiết flat range và giới hạn →')}</p><h2 id="grouped">Grouped remote virtual</h2><p>Đây là protocol logical rows độc lập với record paging: total tính cả group, record, footer; recordTotal đếm record thật; expandedGroups định nghĩa paths mở. Response phải echo requestId/skip/take, revision, aggregates, rows. ${link(file,'docs/grouped-server-virtual.html','Schema đầy đủ, ví dụ nested group, expand/collapse →')}</p><h2 id="suggestions">Lookup cho filter/autocomplete</h2><p>Gợi ý remote dùng endpoint riêng với serverFiltering:true; nhận filter, skip:0, take giới hạn, trả danh sách text distinct được phân quyền. Không tải toàn bộ record API. ${link(file,'docs/autocomplete.html','Hướng dẫn lọc live và debounce →')}</p><h2 id="security">Bảo mật và tính đúng</h2><ul><li>Allowlist field/operator, parameter hóa SQL, phân quyền với từng request.</li><li>Backend tính aggregates và total trên query thật. Client không xác minh được số đúng nếu server tính sai.</li><li>Giới hạn pageSize, cache/timeout, retry; snapshot hoặc version cho nhất quán dữ liệu khi có ghi đồng thời.</li><li>${link(file,'docs/server-record-grouping.html','Hợp đồng record grouping chi tiết')}, ${link(file,'docs/security-notes.html','Lưu ý bảo mật')}</li></ul>`;
}
export async function buildApiReference(root,out,additionalEditions=[]){
 const index=await readFile(join(root,'src','index.d.ts'),'utf8');
 const theme=await readFile(join(root,'src','theme.d.ts'),'utf8');
 const editions=[legacyCatalog(index,theme),...additionalEditions];
 const apiDir=join(out,'api');await mkdir(apiDir,{recursive:true});
 for(const f of ['reference.css','reference.js'])await cp(join(root,'site','api',f),join(apiDir,f));
 const manifest=[];
 const counts=editions.map(ed=>({edition:ed.edition,label:ed.label,version:ed.version,members:ed.components.reduce((a,c)=>a+c.members.length,0),components:ed.components.length}));
 let file='api/index.html';
 await emit(out,file,shell(file,'API Reference',editions[0],null,`<span class="eyebrow">DEVELOPER REFERENCE</span><h1>API Reference</h1><p class="api-lead">Tra cứu từng tham số, phương thức, sự kiện và kiểu dữ liệu của Xóm UI. Mỗi mục có URL riêng để mở trực tiếp hoặc chia sẻ, kèm chữ ký, mô tả, ví dụ và phạm vi.</p><div class="api-version-cards">${counts.map(n=>`<a class="api-version-card" href="${rel(file,'api/'+n.edition+'/index.html')}"><strong>${esc(n.label)}</strong><span>${n.components} nhóm API · ${n.members} mục</span>→</a>`).join('')}</div>${editionIntro(editions[0])}<h2>Thành phần của ${esc(editions[0].label)}</h2>${componentCards(file,editions[0])}`,null,editions));
 for(const ed of editions){
  file=`api/${ed.edition}/index.html`;
  await emit(out,file,shell(file,ed.label,ed,null,breadcrumbs(file,ed)+`<h1>${esc(ed.label)}</h1>${editionIntro(ed)}${componentCards(file,ed)}`,null,editions));
  for(const c of ed.components){
   file=compPath(ed,c);
   manifest.push({title:c.name,component:c.name,category:'Thành phần',edition:ed.label,url:file.replace(/^api\//,''),description:c.summary});
   const sectionLinks=groups(c).map(([cat])=>`<a href="#${cat}">${esc(labels[cat])}</a>`).join('');
   const content=breadcrumbs(file,ed,c)+`<div class="api-title-line"><span class="api-tag">${esc(c.owner==='Core'?'Kendo UI Core · Apache-2.0':ed.label)}</span></div><h1>${esc(c.name)}</h1><p class="api-lead">${esc(c.summary)}</p><div class="api-actions">${c.demoPath?link(file,c.demoPath,'Mở preview →',' class="button primary"'):c.demo?link(file,'demo/'+c.demo+'.html','Mở demo →',' class="button primary"'):''}${c.id==='datasource'&&ed.edition==='legacy'?link(file,'api/legacy/datasource/server.html','Hợp đồng server →',' class="button"'):''}${upstream(c)}</div><section id="setup"><h2>Khởi tạo</h2>${setup(file,ed,c)}</section>${groups(c).map(([cat,items])=>listTable(file,c,cat,items)).join('')}<section id="guides"><h2>Hướng dẫn liên quan</h2><div class="api-guide-links">${docsLinks(file,c)}</div></section>`;
   await emit(out,file,shell(file,c.name,ed,c,content,`<a href="#setup">Khởi tạo</a>${sectionLinks}<a href="#guides">Hướng dẫn liên quan</a>`,editions));
   if(c.id==='datasource'&&ed.edition==='legacy'){
    file='api/legacy/datasource/server.html';manifest.push({title:'Hợp đồng HTTP server',component:'DataSource',category:'Hướng dẫn',edition:ed.label,url:'legacy/datasource/server.html',description:'Server paging group aggregate filter sort range groupedRead'});
    await emit(out,file,shell(file,'Server query contracts',ed,c,serverContent(file,ed,c),['record','remote','grouped','suggestions','security'].map((x,i)=>`<a href="#${x}">${['Record paging','Flat range','Grouped range','Lookup','Bảo mật'][i]}</a>`).join(''),editions));
   }
   for(const [cat,items] of groups(c)){
    for(const [i,m] of items.entries()){
     file='api/'+m.url;
     manifest.push({title:m.key,component:c.name,category:labels[cat],edition:ed.label,url:m.url,description:m.description.slice(0,160),signature:m.signature.replace(/\s+/g,' ').slice(0,220)});
     const relatedTypes=(m.related||[]).map(url=>c.members.find(n=>n.url===url)).filter(Boolean);
     const more=c.members.filter(n=>n!==m&&(n.key.startsWith(m.key+'.')||m.key.startsWith(n.key+'.'))).slice(0,20);
     const siblings=[...new Set([...relatedTypes,...more])];
     const before=items[i-1],after=items[i+1];
     const example=m.example?code(m.example,'JavaScript'):`<p class="api-muted">${m.category==='types'?'Đây là kiểu dữ liệu, không phải phương thức. Xem các member và ví dụ trong hướng dẫn hoặc component.':m.source.includes('Response')||m.source.includes('Request')?'Xem ví dụ request/response đầy đủ trong hợp đồng server; không tự tạo payload theo một field đơn lẻ.':'Không có đoạn gọi độc lập đã công bố cho member này. Xem ngữ cảnh trong kiểu dữ liệu hoặc component.'}</p>`;
     const defaultValue=m.category==='options'||m.category==='configuration'? `<div class="api-facts"><div><small>Nguồn khai báo</small><code>${esc(m.source)}</code></div><div><small>Mặc định</small><strong>${esc(m.defaultValue??(m.optional?'Không quy định riêng trong reference; xem cấu hình/culture/Core':'Không áp dụng mặc định'))}</strong></div><div><small>Kiểu</small><strong>${m.optional?'Có thể bỏ qua':'Theo chữ ký / ngữ cảnh'}</strong></div></div>`:'';
     const content=breadcrumbs(file,ed,c,m)+`<div class="api-title-line"><span class="api-tag">${esc(labels[m.category])}</span><span class="api-status">${esc(m.status||ed.label)}</span></div><h1 class="api-member-title">${esc(m.key)}</h1><p class="api-lead">${esc(m.description)}</p><h2 id="signature">Chữ ký</h2>${code(m.signature)}${defaultValue}<section id="example"><h2>Ví dụ</h2>${m.example&&ed.edition==='legacy'?`<p class="api-muted">Đoạn mã sử dụng runtime đã <code>await install(...)</code> và dữ liệu/host của ${link(file,compPath(ed,c),'ví dụ khởi tạo '+c.name)}. Với tùy chọn nested hoặc remote, ghép vào cấu hình tương ứng.</p>`:''}${m.example&&ed.edition!=='legacy'?`<p class="api-muted">Đoạn mã sử dụng import native và host/dữ liệu của ${link(file,compPath(ed,c),'ví dụ khởi tạo '+c.name)}; không cần jQuery.</p>`:''}${example}</section>${m.remark?`<section id="notes"><h2>Lưu ý và giới hạn</h2><div class="api-notice">${esc(m.remark)}</div></section>`:''}${siblings.length?`<section id="related"><h2>Member liên quan</h2><div class="api-guide-links">${siblings.map(n=>link(file,'api/'+n.url,n.key)).join('')}</div></section>`:''}<section id="guides"><h2>Tài liệu & kiểm thử liên quan</h2><div class="api-guide-links">${docsLinks(file,c)}${upstream(c)}${c.id==='datasource'&&ed.edition==='legacy'?link(file,'api/legacy/datasource/server.html','Hợp đồng dữ liệu server'):''}</div><p class="api-muted">${ed.edition==='legacy'?'Chữ ký từ declaration hoặc hướng dẫn công khai của v0.5.0. Các API Core không phải tất cả đều được Xóm UI test riêng; xem compatibility matrix và test reports.':esc(ed.notice||'Xem giới hạn của edition này.')}</p></section><div class="api-pager"><div>${before?link(file,'api/'+before.url,'← '+before.key):''}</div><div>${after?link(file,'api/'+after.url,after.key+' →'):''}</div></div>`;
     const toc='<a href="#signature">Chữ ký</a><a href="#example">Ví dụ</a>'+(m.remark?'<a href="#notes">Lưu ý</a>':'')+(siblings.length?'<a href="#related">Member liên quan</a>':'')+'<a href="#guides">Tài liệu liên quan</a>';
     await emit(out,file,shell(file,c.name+' · '+m.key,ed,c,content,toc,editions));
    }
   }
  }
 }
 await writeFile(join(apiDir,'search-index.json'),JSON.stringify(manifest));
 await writeFile(join(apiDir,'catalog.json'),JSON.stringify(counts,null,2));
 console.log('API Reference built:',counts.map(n=>`${n.label}: ${n.components} components, ${n.members} member/type pages`).join('; '));
 return counts;
}
