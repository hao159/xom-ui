import {cp,mkdir,readFile,writeFile,readdir,rm,stat} from 'node:fs/promises';
import {resolve,join,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import {buildApiReference} from './api/build.mjs';
import {nativeCatalog} from './api/native.mjs';
import {reportsComponent} from './api/reports.mjs';
import {appendMethodOptionPages} from './api/method-options.mjs';
import {buildNativePreview} from './api/native-preview.mjs';
import {loadNativeBuild,declarationFiles} from './api/native-stage.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'_site');
const nativeBuild=await loadNativeBuild(root);
const version=JSON.parse(await readFile(join(root,'package.json'),'utf8')).version;
const repo='https://github.com/hao159/xom-ui', exec=promisify(execFile);
const groups=[
 ['Bắt đầu',[['getting-started','Cài đặt & API'],['migration-vi','Hướng dẫn chuyển đổi'],['compatibility-matrix','Ma trận hỗ trợ'],['grid-coverage','Tính năng Grid']]],
 ['Grid & dữ liệu',[['server-record-grouping','Server grouping & aggregates'],['remote-virtual-rows','Virtual scrolling'],['grouped-server-virtual','Grouped virtual'],['grid-resizing','Co giãn kiểu Excel'],['autocomplete','Autocomplete & filter'],['export','Xuất Excel / PDF / CSV']]],
 ['Giao diện',[['theme','Theme & custom tokens'],['theme-presets','8 theme presets'],['icons','52 icon SVG'],['empty-state','No data & empty states'],['core-integration','Core widgets & DataSource']]],
 ['Dự án',[['release-0.5.0','Phiên bản 0.5.0'],['release-0.4.1','Phiên bản 0.4.1'],['release-0.4.0','Phiên bản 0.4.0'],['release-0.3.0','Phiên bản 0.3.0'],['release-0.2.0','Phiên bản 0.2.0'],['security-notes','Lưu ý bảo mật'],['test-results','Kết quả kiểm thử'],['roadmap-vi','Roadmap & giới hạn']]]
];
if(nativeBuild)groups.push(['Vanilla · '+nativeBuild.version,[['native-api','API native'],['native-cdn','Dùng trực tiếp CDN'],['native-kendo-audit','Ma trận API Kendo'],['native-remote','Hợp đồng server native'],['native-remote-batch','Remote atomic batch'],['native-cells','Chọn ô và clipboard'],['native-detail','Grid chi tiết và nhóm'],['native-layout','Ghim và sắp xếp Grid'],['native-distinct','Lọc checkbox giá trị'],['native-datasource','DataSource lifecycle'],['native-datasource-query','Một truy vấn nhiều điều kiện'],['native-server-operations','Server / client operations'],['native-http-crud','HTTP CRUD và biên nhận'],['native-schema','Schema và HTTP'],['native-choice-paging','Lựa chọn phân trang'],['native-choice-range','Lựa chọn cuộn ảo'],['native-choice-custom','Tùy chỉnh lựa chọn'],['native-choice-cascade','Lựa chọn phụ thuộc'],['native-choice-adapter','DataSource dùng chung'],['native-grid-state','Lưu trạng thái Grid'],['native-edit-events','Vòng đời chỉnh sửa'],['native-numeric-options','Ô nhập số nâng cao'],['native-popup-options','Popup và animation'],['native-adaptive','Bộ chọn thích ứng'],['native-choice-search','Tìm kiếm và gợi ý'],['native-choice-messages','Bộ ngôn ngữ lựa chọn'],['native-choice-refresh','Vẽ lại lựa chọn không tải'],['native-choice-adornments','Chip và adornment'],['native-choice-group','Nhóm lựa chọn'],['native-choice-binding','Binding lựa chọn'],['native-choice-separator','Gợi ý nhiều từ'],['native-approval-migration','Duyệt đề nghị (classic HTML)'],['native-kendo-evidence','Gate bằng chứng API'],['native-date-options','Lịch và ngày giờ'],['native-date-segments','Nhập ngày theo phần'],['native-date-modern','Classic và modern'],['native-grid-numeric','Ô số Grid'],['native-grid-source','Đổi nguồn Grid'],['native-grid-highlights','Highlight và tổng hợp vùng chọn'],['native-grid-context','Menu ngữ cảnh Grid'],['native-accent-filter','Lọc theo locale'],['native-grid-uid','Tra UID bản ghi'],['native-grid-loaders','Loading, nhãn và tiêu đề'],['native-grid-row-templates','Mẫu hàng và hàng ghim'],['native-grid-adaptive','Grid thích ứng mobile'],['native-grid-column-menu','Menu cột theo nhóm'],['native-grid-toolbar','Thanh lệnh Grid'],['native-grid-csv','Xuất CSV có giới hạn'],['native-grid-group-totals','Tổng theo nhóm'],['native-grid-stacked','Grid dạng thẻ'],['native-grid-ai','Grid AI · Query preview'],['native-group-paging','Phân trang nhóm'],['native-offline','Dữ liệu ngoại tuyến'],['native-grid-events','Điều khiển và liên kết Grid'],['native-feature-matrix','Ma trận native'],['native-reports','Reports XLSX/PDF'],['native-widgets','Widget nâng cao']]]);
const demos=[
 ['index','Grid & biểu mẫu','Phân trang, CRUD, nhóm, bộ lọc và xuất báo cáo. Cả dữ liệu local và mô phỏng server.','table'],
 ['remote-virtual','Virtual 100.000 dòng','Cuộn và nhảy đến bản ghi bất kỳ; cache theo trang, không render cả dataset.','rows'],
 ['grouped-virtual','Grouped virtual & tổng hợp','Mở hai tầng nhóm, tổng theo bộ lọc, nhảy đến hàng logic.','layers'],
 ['resize','Co dãn như Excel','Kéo cạnh cột/hàng, chọn nhiều hàng và tự khớp nội dung.','resize'],
 ['autocomplete','Autocomplete & bộ chọn','Gợi ý văn bản, ComboBox, dropdown, MultiSelect và bộ lọc Grid.','search'],
 ['theme','Theme Studio','Tám phong cách sáng/tối, đổi mật độ, màu và bo góc.','palette'],
 ['icons','52 icon SVG','Bộ biểu tượng tự thiết kế, kích thước và màu có thể tùy chỉnh.','icons'],
 ['empty-state','No data & empty states','Bảy trạng thái: trống, không kết quả, lỗi, không quyền và hơn nữa.','empty'],
 ['offline','Classic browser','Demo Grid và các bộ chọn, không cần build frontend riêng.','code']
];
const svg={
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M10 9v11"/>',
 rows:'<path d="M5 5h14M5 10h14M5 15h14M5 20h14"/><path d="M2 4v17M2 4l1 2M2 21l1-2"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 resize:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18M10 3v18M12 15h7m-7 0 2-2m-2 2 2 2m5-2-2-2m2 2-2 2"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h5a4 4 0 0 0 4-4c0-3-4-6-9-6Z"/><circle cx="8" cy="8" r=".8"/><circle cx="13" cy="6" r=".8"/><circle cx="6" cy="12" r=".8"/>',
 icons:'<rect x="3" y="3" width="7" height="7" rx="1"/><circle cx="17.5" cy="6.5" r="3.5"/><path d="m3 20 3.5-7 3.5 7ZM14 14h7v7h-7z"/>',
 empty:'<path d="M3 8h18l-2 12H5L3 8Zm3 0 2-4h8l2 4M9 12h6"/>',
 code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${svg[k]||svg.table}</svg>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function head(prefix,title,active=''){
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Xóm UI — jQuery Grid, DataSource và sáu widget Core mã nguồn mở. Tài liệu và demo tương tác."><title>${esc(title)} · Xóm UI</title><link rel="icon" href="${prefix}logo.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}site.css">${active==='home'?'<link rel="stylesheet" href="dist/xom-ui.css">':''}</head><body><header class="page-head"><div class="inner"><a class="site-brand" href="${prefix}index.html"><img class="brand-logo" src="${prefix}logo.svg" alt=""><span>Xóm UI<span class="brand-sub">OPEN SOURCE TOOLKIT</span></span></a><nav class="nav-links" aria-label="Điều hướng"><a href="${prefix}docs/getting-started.html"${active==='docs'?' aria-current="page"':''}>Docs</a><a href="${prefix}api/index.html">API</a><a href="${prefix}index.html#demos">Demo</a><a class="site-github-link" href="${repo}">GitHub</a><span class="pill">v${version}</span><button class="theme-button" data-theme-toggle type="button">Tối</button></nav></div></header>`;
}
const footer=prefix=>`<footer class="site-footer"><div class="container inner"><span>Xóm UI · Apache-2.0 · v${version} preview</span><span><a href="${prefix}dist/LICENSE">License</a> · <a href="${prefix}dist/NOTICE">Notice</a> · <a href="${prefix}dist/THIRD_PARTY_LICENSES.txt">Third-party licenses</a></span></div></footer>`;
const cards=demos.map(([path,title,desc,ic])=>`<a class="feature-card demo-card" href="demo/${path}.html"><span class="feature-icon">${icon(ic)}</span><h3>${esc(title)}</h3><p>${esc(desc)}</p><span class="arrow">Mở demo trực tiếp →</span></a>`).join('');
const nav=(selected)=>`<aside class="docs-nav"><details open><summary>Tài liệu theo chủ đề</summary><div class="docs-group"><h3>API Reference</h3><a href="../api/index.html">Tra cứu từng API →</a></div>${groups.map(([section,items])=>`<div class="docs-group"><h3>${esc(section)}</h3>${items.map(([file,title])=>`<a href="${file}.html"${selected===file?' class="current" aria-current="page"':''}>${esc(title)}</a>`).join('')}</div>`).join('')}</details></aside>`;
const home=`${head('','Grid và widgets cho ứng dụng quản trị','home')}<main class="container">
<section class="hero"><div><span class="eyebrow">jQuery + npm • Apache-2.0</span><h1>UI cho những<br>ứng dụng <span>có dữ liệu.</span></h1><p>Grid nguyên bản cho ứng dụng nghiệp vụ, kết hợp sáu widget Kendo UI Core miễn phí. Từ biểu mẫu đến báo cáo lớn, với thiết kế sáng tối và API quen thuộc.</p><div class="actions"><a class="button primary" href="#demos">Thử ngay các demo →</a><a class="button" href="docs/getting-started.html">Bắt đầu với tài liệu</a></div><div class="meta"><span>${version} preview</span><span>8 theme presets</span><span>52 SVG icons</span><span>jQuery 3.6.4 đã kiểm thử</span></div></div><div class="hero-art"><div class="mock-title"><strong>Đơn hàng mẫu</strong><span class="tag">LIVE GRID</span></div><div class="preview-grid" id="hero-grid" aria-label="Grid tương tác mẫu"></div><div class="mock-foot"><span>Thử lọc, sắp xếp, kéo độ rộng cột.</span><a href="demo/index.html">Mở đầy đủ</a></div></div></section>
<section id="demos"><div class="subhead"><div><span class="eyebrow">Playground</span><h2>Chạy thử từng tính năng.</h2><p>Không cần tài khoản, cài đặt hay API key.</p></div></div><div class="card-grid">${cards}</div><p class="demo-caveat">GitHub Pages là host tĩnh. Các chế độ server trong demo sử dụng adapter dữ liệu tổng hợp trong bộ nhớ trình duyệt; không phải backend HTTP, không ghi dữ liệu thật. Để test HTTP thật, chạy <code>npm run demo</code> trên localhost.</p></section>
<section class="split"><article class="panel"><span class="eyebrow">Quickstart</span><h3>Thêm vào dự án hiện tại</h3><p>Chưa phát hành npm registry. Cài trực tiếp từ mã nguồn hoặc build tarball.</p><pre><code>npm install github:hao159/xom-ui</code></pre><pre><code>import { install } from '@hao159/xom-ui';
import $ from 'jquery';
import '@hao159/xom-ui/style.css';

await install($, { culture: 'vi-VN' });
$('#orders').xomGrid({ dataSource: orders });</code></pre><a href="docs/getting-started.html">Xem ví dụ hoàn chỉnh →</a></article><article class="panel"><span class="eyebrow">Developer docs</span><h3>Tài liệu kỹ thuật</h3><div class="docs-list"><a href="api/index.html"><strong>API Reference · từng cấu hình, method, event →</strong></a>${nativeBuild?'<a href="api/native-alpha/index.html">Vanilla alpha · API tách riêng →</a><a href="native-preview/index.html">Vanilla 0.3 alpha · bản chơi thử trên trình duyệt →</a><a href="docs/native-cdn.html">Vanilla · nhúng CDN không cần npm →</a><a href="native-preview/parity.html">Vanilla · Grid nâng cao &amp; batch edit →</a><a href="docs/native-kendo-audit.html">Vanilla · đối chiếu 616 API Kendo →</a>':''}<a href="docs/server-record-grouping.html">Server paging, group, filter & aggregate →</a><a href="docs/grouped-server-virtual.html">Contract grouped virtual scrolling →</a><a href="docs/grid-resizing.html">Điều khiển, co dãn và auto-fit →</a><a href="docs/theme-presets.html">Preset & tùy chỉnh giao diện →</a><a href="docs/core-integration.html">Kendo Core API integration →</a><a href="docs/compatibility-matrix.html">Tính năng hỗ trợ / chưa hỗ trợ →</a></div></article></section>
<div class="license-note"><strong>Minh bạch:</strong> Xóm UI sử dụng các widget Apache-2.0 chính thức từ Kendo UI Core. Grid được triển khai độc lập, không phải Telerik Grid thương mại, không có cơ chế bỏ qua bản quyền và chưa tuyên bố tương thích toàn bộ API.</div></main>
${footer('')}<script src="dist/jquery.min.js"></script><script src="dist/xom-ui.min.js"></script><script src="site.js"></script><script src="home.js"></script></body></html>`;

await stat(join(root,'dist','xom-ui.min.js')); // require a verified library build first
await rm(out,{force:true,recursive:true}); await mkdir(join(out,'docs'),{recursive:true});await mkdir(join(out,'demo'),{recursive:true});
for(const file of ['site.css','site.js','home.js','logo.svg'])await cp(join(root,'site',file),join(out,file));
await cp(join(root,'dist'),join(out,'dist'),{recursive:true});
await cp(join(root,'docs','assets'),join(out,'docs','assets'),{recursive:true});
await writeFile(join(out,'.nojekyll'),'');await writeFile(join(out,'index.html'),home);
const docFiles=await readdir(join(root,'docs'));
const docSet=new Set([...docFiles.filter(f=>f.endsWith('.md')).map(f=>f.slice(0,-3)),...Object.keys(nativeBuild?.docs||{})]);
function links(fragment,isNative=false){
 // GitHub README images use repository-relative paths; the Pages guide is under docs/.
 return fragment.replace(/src="docs\/assets\//g,'src="assets/').replace(/src="site\/logo\.svg"/g,'src="../logo.svg"').replace(/href="([^"]*)"/g,(m,h)=>{
  if(/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(h))return m;
  const [path,hash]=h.split('#'),suffix=hash?'#'+hash:'';
  if(path.endsWith('.md')){
    let file=basename(path,'.md');
    if(file.toLowerCase()==='readme')file='getting-started';
    if(nativeBuild){const nativeSlug=Object.keys(nativeBuild.docs).find(slug=>basename(nativeBuild.docs[slug].input,'.md')===file);if(nativeSlug)file=nativeSlug;}
    if(docSet.has(file)||file==='getting-started')return `href="${file}.html${suffix}"`;
  }
  if(isNative&&/^\/?(?:\.\.\/)?(?:demo|dist)\//.test(path)){const local=path.replace(/^(?:\.\.\/|\/)/,'');return 'href="../native-preview/'+local.replace(/^demo\//,'')+suffix+'"';}
  if(/^\/?(?:\.\.\/)?(?:demo|dist)\//.test(path))return `href="../${path.replace(/^(?:\.\.\/|\/)/,'')}${suffix}"`;
  if(['NOTICE','LICENSE','../NOTICE','../LICENSE'].includes(path))return `href="../dist/${basename(path)}${suffix}"`;
  return m;
 });
}
for(const file of [...docSet,'getting-started']){
 const input=nativeBuild?.docs[file]?.input||(file==='getting-started'?'README.md':'docs/'+file+'.md');
 const sourcePath=nativeBuild?.docs[file]?.source||input;
 const {stdout}=await exec('pandoc',['--from=gfm','--to=html5',input],{cwd:root,maxBuffer:5*1024*1024});
 const title=groups.flatMap(x=>x[1]).find(x=>x[0]===file)?.[1]||file;
 const html=`${head('../',title,'docs')}<main class="docs-layout">${nav(file)}<article class="docs-body"><a class="source-link" href="${repo}/blob/main/${sourcePath}">Xem markdown trên GitHub</a><span class="crumb">Docs / ${esc(title)}</span>${links(stdout,!!nativeBuild?.docs[file])}</article></main>${footer('../')}<script src="../site.js"></script></body></html>`;
 await writeFile(join(out,'docs',file+'.html'),html);
}
for(const file of docFiles.filter(f=>f.endsWith('.txt')))await cp(join(root,'docs',file),join(out,'docs',file));
// Site demo copies deliberately keep server endpoints in JavaScript examples;
// the Pages-only adapter handles the exact known synthetic routes before XHR.
await build({entryPoints:[join(root,'demo','pages-fixture.mjs')],bundle:true,format:'iife',platform:'browser',target:'es2020',outfile:join(out,'demo','pages-fixture.js'),minify:true});
const back='<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 18px;border-bottom:1px solid #cbd5e1;background:#e5f5f0;color:#17594e;font:12px/1.4 system-ui"><a style="color:inherit;font-weight:750" href="../index.html#demos">← Xóm UI · Danh sách demo</a><span>Pages · Dữ liệu mẫu trong trình duyệt · Không kết nối API</span></div>';
for(const file of await readdir(join(root,'demo'))){
 if(!/\.(html|css|js)$/.test(file))continue;
 const source=join(root,'demo',file),dest=join(out,'demo',file);
 if(!file.endsWith('.html')){let t=await readFile(source,'utf8');if(file==='demo.js')t=t.replaceAll('Server mock','Fixture browser');await writeFile(dest,t);continue}
 let t=await readFile(source,'utf8');
 t=t.replace(/(href|src)="\/(dist|demo)\//g,(_,attr,dir)=>`${attr}="../${dir}/`).replace(/href="\/"/g,'href="../index.html"').replace(/<body>/i,'<body>'+back);
 t=t.replace(/(<script src="\.\.\/dist\/xom-ui\.min\.js"><\/script>)/,'$1<script src="pages-fixture.js"></script>');
 t=t.replaceAll('Local HTTP','Browser fixture').replaceAll('Mock HTTP cục bộ','Fixture trong trình duyệt').replaceAll('Server mock','Fixture browser').replaceAll('Local server','Browser fixture').replaceAll('từ server…','từ fixture…').replaceAll('trình duyệt/server cục bộ','trình duyệt').replaceAll('>H</span>','>X</span>').replaceAll('>H</b>','>X</b>');
 if(file==='offline.html')t=t.replace('Để thử server-side data, dùng npm run demo.','Mở demo Virtual để thử fixture, hoặc chạy npm run demo để kiểm thử HTTP.');
 await writeFile(dest,t);
}
if(nativeBuild){
 await buildNativePreview(nativeBuild,out);
 const {stageCdn}=await import('../packages/vanilla/scripts/cdn.mjs');
 await stageCdn(out,nativeBuild.root);
 const native=nativeCatalog(await Promise.all(declarationFiles.filter(f=>f!=='reports').map(f=>readFile(join(nativeBuild.root,'dist',f+'.d.ts'),'utf8'))),nativeBuild.version);
 native.components.push(reportsComponent(await readFile(join(nativeBuild.root,'dist','reports.d.ts'),'utf8'),native));
 appendMethodOptionPages(native);
 await buildApiReference(root,out,[native]);
 await writeFile(join(out,'OPEN-PREVIEW.txt'),`Xóm UI — bản xem trước tài liệu + demo\nVanilla ${nativeBuild.version} · Legacy ${version}\n\nGiải nén toàn bộ artifact. Mở Terminal/PowerShell tại thư mục chứa index.html, chạy:\n  py -m http.server 8080 --bind 127.0.0.1   (Windows có Python Launcher)\n  python3 -m http.server 8080 --bind 127.0.0.1   (macOS/Linux)\n\nSau đó mở http://127.0.0.1:8080/api/ để tra API, hoặc http://127.0.0.1:8080/native-preview/ để thử Vanilla. Không mở file:// trực tiếp vì ESM/search index cần HTTP local. Không gửi dữ liệu thật, không truy cập backend. Native 100k fixture chỉ trong bộ nhớ tab; reload reset. Ctrl+C dừng server.\n`);
}else await buildApiReference(root,out);
console.log(`Pages built: ${demos.length} interactive demos and ${docSet.size+1} documentation pages.`);
