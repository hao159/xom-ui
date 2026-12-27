(()=> {
 const input=document.querySelector('#api-search'), list=document.querySelector('#api-results'), status=document.querySelector('.api-search-status');
 const base=new URL(document.documentElement.dataset.apiBase||'./',location.href);
 let indexPromise, seq=0;
 const load=()=>indexPromise??=fetch(new URL('search-index.json',base)).then(r=>{if(!r.ok)throw Error('Không tải được mục lục');return r.json()});
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
 async function search(){
  const q=normalize(input.value).trim(),generation=++seq;list.hidden=true;list.replaceChildren();status.textContent='';
  if(!q)return;
  status.textContent='Đang tìm…';
  try{
   const all=await load();if(generation!==seq)return;
   const tokens=q.split(/[.\s\/]+/).filter(Boolean);
   const ranked=all.map(row=>{
    const title=normalize(row.title),comp=normalize(row.component),category=normalize(row.category),hay=normalize([row.title,row.component,row.category,row.description,row.signature,row.edition].join(' '));
    if(!tokens.every(t=>hay.includes(t)))return null;
    const score=(title===q?1000:0)+(title.startsWith(q)?80:0)+(normalize(comp+'.'+title)===q?500:0)+tokens.reduce((n,t)=>n+(title===t?90:title.startsWith(t)?45:title.includes(t)?20:0)+(comp===t?40:0)+(category.includes(t)?5:0),0);
    return {row,score};
   }).filter(Boolean).sort((a,b)=>b.score-a.score||a.row.title.localeCompare(b.row.title));
   for(const {row} of ranked.slice(0,18)){
    const li=document.createElement('li'),a=document.createElement('a'),label=document.createElement('strong'),meta=document.createElement('small');
    a.href=new URL(row.url,base);label.textContent=row.component+' · '+row.title;meta.textContent=row.edition+' · '+row.category;a.append(label,meta);li.append(a);list.append(li);
   }
   list.hidden=!ranked.length;
   status.textContent=ranked.length?(ranked.length+' kết quả'+(ranked.length>18?' · hiển thị 18 đầu tiên':'')):'Không tìm thấy API.';
  }catch(error){if(generation===seq)status.textContent='Chưa tải được danh sách. Hãy dùng mục lục bên dưới hoặc thử lại.';indexPromise=undefined}
 }
 input?.addEventListener('input',search);
 input?.addEventListener('keydown',e=>{
   if(e.key==='Escape'){input.value='';search();input.blur()}
   if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('a')?.focus()}
   if(e.key==='Enter'&&!list.hidden){e.preventDefault();list.querySelector('a')?.click()}
 });
 list?.addEventListener('keydown',e=>{
   const links=[...list.querySelectorAll('a')],i=links.indexOf(document.activeElement);
   if(e.key==='ArrowDown'){e.preventDefault();links[Math.min(links.length-1,i+1)]?.focus()}
   if(e.key==='ArrowUp'){e.preventDefault();(links[i-1]||input).focus()}
   if(e.key==='Escape'){input.focus();input.value='';search()}
 });
 document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();input?.focus()}});
 if(innerWidth<=720)document.querySelector('.api-components')?.removeAttribute('open');
 for(const button of document.querySelectorAll('[data-copy]'))button.addEventListener('click',async()=>{
   const value=button.closest('.api-code').querySelector('pre').innerText;
   try{await navigator.clipboard.writeText(value);button.textContent='Đã sao chép'}
   catch{const range=document.createRange();range.selectNodeContents(button.closest('.api-code').querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(range);button.textContent='Đã chọn mã'}
   setTimeout(()=>button.textContent='Sao chép',1800)
 });
})();
