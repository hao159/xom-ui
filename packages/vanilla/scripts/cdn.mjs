import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const files = {
  core: 'xom-ui.iife.js',
  module: 'xom-ui.esm.js',
  styles: 'xom-ui.css',
  reports: 'xom-ui.reports.iife.js',
  reportsModule: 'reports.js',
};
const integrity = bytes => 'sha384-' + createHash('sha384').update(bytes).digest('base64');
export async function buildCdnManifest() {
  const assets = {};
  for (const [key, file] of Object.entries(files)) {
    const bytes = await readFile(join(root, 'dist', file));
    assets[key] = { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length, integrity: integrity(bytes) };
  }
  const result = { name: pkg.name, version: pkg.version, global: 'XomUIVanilla', reportsGlobal: 'XomUIVanillaReports',
    coreDependencies: [], reportsBundledThirdParty: true, assets };
  await writeFile(join(root, 'dist/cdn-manifest.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Copy exact verified npm build bytes rather than rebuilding for Pages.
export async function stageCdn(out, sourceRoot = root) {
  const manifest = JSON.parse(await readFile(join(sourceRoot,'dist/cdn-manifest.json'),'utf8'));
  const version = JSON.parse(await readFile(join(sourceRoot,'package.json'),'utf8')).version;
  if (manifest.version !== version || !/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i.test(version)) throw Error('CDN version mismatch');
  const dest = join(out,'cdn','vanilla',version);
  await mkdir(dest,{recursive:true});
  for (const [key, file] of Object.entries(files)) {
    const bytes = await readFile(join(sourceRoot,'dist',file));
    const entry = manifest.assets[key];
    if(entry?.file !== file || entry.bytes !== bytes.length || entry.integrity !== integrity(bytes)) throw Error('CDN asset integrity mismatch: '+file);
    await writeFile(join(dest,file),bytes);
  }
  for (const name of ['LICENSE','NOTICE']) await cp(join(sourceRoot,name),join(dest,name));
  await cp(join(sourceRoot,'dist','REPORT_LICENSES.txt'),join(dest,'REPORT_LICENSES.txt'));
  await cp(join(sourceRoot,'dist','report-licenses'),join(dest,'report-licenses'),{recursive:true});
  await cp(join(sourceRoot,'dist','cdn-manifest.json'),join(dest,'manifest.json'));
  const pagesBase = 'https://hao159.github.io/xom-ui/cdn/vanilla/'+version+'/';
  let verifiedPublic = null;
  try {
    const config = JSON.parse(await readFile(join(sourceRoot,'docs/CDN-PUBLIC.json'),'utf8'));
    if(config.version===version && /^https:\/\/cdn\.jsdelivr\.net\/gh\/hao159\/xom-ui@[a-f0-9]{40}\/$/.test(config.base)
      && ['core','module','styles'].every(k=>config.assets?.[k]===manifest.assets[k].integrity)) verifiedPublic=config.base;
  } catch(error) { if(error.code!=='ENOENT')throw error; }
  const publicBase = verifiedPublic??pagesBase;
  const urlStatus = verifiedPublic?'Core preview đã công khai, URL được pin theo commit bất biến.':'URL GitHub Pages dưới đây chỉ sẵn sàng sau khi triển khai phiên bản này.';
  const script = (key, base='') => '<script src="'+base+files[key]+'" integrity="'+manifest.assets[key].integrity+'" crossorigin="anonymous"></script>';
  const styles = base => '<link rel="stylesheet" href="'+base+files.styles+'" integrity="'+manifest.assets.styles.integrity+'" crossorigin="anonymous">';
  const init = "XomUIVanilla.createGrid('#orders', { dataSource: [{ id: 1, name: 'Sông Mây' }], columns: ['id', 'name'], filterMode: 'menu' });";
  const snippet = styles(publicBase)+'\n<div id="orders"></div>\n'+script('core',publicBase)+'\n<script>\n  '+init+'\n</script>';
  const esmSnippet = styles(publicBase)+'\n<div id="orders"></div>\n<script type="module">\n  import { createGrid } from "'+publicBase+files.module+'";\n  createGrid("#orders", { dataSource: [{ id: 1, name: "Sông Mây" }], columns: ["id", "name"] });\n</script>';
  const page = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Xóm UI Vanilla CDN '+esc(version)+'</title>'+styles('')+'<style>body{font:15px/1.6 system-ui;margin:0 auto;max-width:980px;padding:20px;color:#172033;background:#f2f6fa}h1{font-size:28px}section{padding:16px;border:1px solid #dbe3ed;border-radius:12px;background:white;margin:16px 0}pre{overflow:auto;padding:14px;border-radius:8px;background:#102038;color:#e7f3ff;white-space:pre-wrap;overflow-wrap:anywhere}button{cursor:pointer}a{color:#065baf}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}</style></head><body><a href="../../../index.html">← Xóm UI</a><h1>Vanilla · CDN '+esc(version)+'</h1><p>Core độc lập: chỉ cần CSS và JavaScript. Không npm, jQuery, Kendo hoặc bundler. '+esc(urlStatus)+'</p><section><h2>Classic script</h2><p>Chép đoạn này vào HTML, sau phần tử cần khởi tạo. Có mã SRI SHA-384 để trình duyệt từ chối file bị thay đổi.</p><button id="copyClassic" type="button">Sao chép</button><pre id="classicSnippet">'+esc(snippet)+'</pre><div id="orders"></div></section><section><h2>ES Module</h2><p>Import bằng URL duy nhất. Không cần import map hoặc tải theo chuỗi module.</p><button id="copyEsm" type="button">Sao chép</button><pre id="esmSnippet">'+esc(esmSnippet)+'</pre></section><section><h2>Bộ nhập liệu native</h2><div class="fields"><label>Ngày<div id="date"></div></label><label>Số tiền<div id="number"></div></label><label>Trạng thái<div id="status"></div></label></div><p><a href="manifest.json">Manifest, kích thước và SRI</a> · <a href="LICENSE">License</a> · <a href="NOTICE">Notice</a> · <a href="REPORT_LICENSES.txt">Optional Reports notices</a></p><small>Reports là module riêng có thư viện MIT đóng gói sẵn; core không tải Reports. Tải từ manifest để tự host lâu dài. Pages alpha hiện hành có thể thay đổi; CDN theo commit được pin.</small></section>'+script('core')+'<script>'+init+"\nXomUIVanilla.createDatePicker('#date',{format:'dd/MM/yyyy'});XomUIVanilla.createNumericTextBox('#number',{value:150000,culture:'vi-VN'});XomUIVanilla.createDropDownList('#status',{items:[{value:'new',label:'Mới'},{value:'done',label:'Hoàn tất'}]});for(const [button,code] of [['copyClassic','classicSnippet'],['copyEsm','esmSnippet']])document.getElementById(button).onclick=async()=>{try{await navigator.clipboard.writeText(document.getElementById(code).textContent);document.getElementById(button).textContent='Đã sao chép'}catch{document.getElementById(button).textContent='Hãy chọn và sao chép đoạn code'}};</script></body></html>";
  await writeFile(join(dest,'index.html'),page);
  return {manifest, dest, publicBase};
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifest = await buildCdnManifest();
  console.log('CDN assets:', Object.fromEntries(Object.entries(manifest.assets).map(([k,v])=>[k,v.gzipBytes+' bytes gzip'])));
}
