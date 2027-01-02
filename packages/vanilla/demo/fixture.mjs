export const statuses=['Mới','Đang xử lý','Hoàn tất','Đã hủy'];
const names=['Nguyễn Hảo','Trần Mai','Lê Khánh','Phạm Lan','Võ An','Đỗ Thảo','Bùi Linh','Huỳnh Tâm','Trịnh Hương','Tạ Nam','Phan Ngọc','Đặng Hà'];
const regions=['Hồ Chí Minh','Đà Nẵng','Hà Nội','Cần Thơ','Huế','Đà Lạt'];
export function orders(count){return Array.from({length:count},(_,i)=>({id:i+1,customer:names[i%names.length],city:regions[Math.floor(i/3)%regions.length],status:statuses[Math.floor(i/7)%statuses.length],amount:(i%91+1)*12000,date:new Date(2026,11,1+(i%27),8+(i%10),i%60),paid:i%3!==0}))}

// Synthetic approval requests only; no production records or identifiers.
export function approvalRows(){return [
 ...Array.from({length:6},(_,i)=>({id:i+1,title:'Đề nghị mẫu '+(i+1),status:'Pending',amount:(i+1)*100000})),
 ...Array.from({length:4},(_,i)=>({id:i+7,title:'Đề nghị mẫu '+(i+7),status:'Approved',amount:(i+7)*100000})),
 ...Array.from({length:2},(_,i)=>({id:i+11,title:'Đề nghị mẫu '+(i+11),status:'Rejected',amount:(i+11)*100000}))
]}

// Deterministic typed IDs for the large MultiSelect demonstration. These are
// synthetic records; equal text ID 1 and numeric ID 1 remain distinct.
const selectionLimitItems=Array.from({length:1200},(_,i)=>{
 const n=(i>>1)+1;
 return {value:i%2?String(n):n,label:'Nhân sự '+String(n).padStart(4,'0')+' · '+(i%2?'Chữ':'Số'),...(i===399?{disabled:true}:{})}
});
const selectionLimitIndex=new Map(selectionLimitItems.map(item=>[item.value,item]));
export function selectionLimitChoices(){return selectionLimitItems.map(item=>({...item}))}
export function selectionLimitPage(q){
 if(!q||typeof q.term!=='string'||q.term.length>1000||!Number.isSafeInteger(q.offset)||q.offset<0||!Number.isSafeInteger(q.take)||q.take<1||q.take>200||!['contains','startswith','endswith','eq'].includes(q.filter)||typeof q.ignoreCase!=='boolean')throw Error('Invalid selection page');
 const term=q.ignoreCase?q.term.toLocaleLowerCase():q.term;
 const rows=selectionLimitItems.filter(item=>{const text=q.ignoreCase?item.label.toLocaleLowerCase():item.label;return !term||(q.filter==='startswith'?text.startsWith(term):q.filter==='endswith'?text.endsWith(term):q.filter==='eq'?text===term:text.includes(term))});
 return {items:rows.slice(q.offset,q.offset+q.take).map(item=>({...item})),total:rows.length,revision:'selection-limit-fixture-1'}
}
export function selectionLimitResolve(values){
 if(!Array.isArray(values)||values.length>200||values.some(v=>!(typeof v==='string'||typeof v==='number'&&Number.isFinite(v)))||new Set(values).size!==values.length)throw Error('Invalid selection resolution');
 return values.flatMap(v=>selectionLimitIndex.has(v)?[{...selectionLimitIndex.get(v)}]:[])
}

/** Small, intentionally interleaved synthetic groups; numeric/string IDs are
 * distinct. Used only by the standalone choice-initial demo and test server. */
export function initialChoiceLookup(term='',parent=null){
 const rows=parent===0?[{value:100,label:'Nhóm số 0'},{value:101,label:'Nhóm số 1'}]:parent==='0'?[{value:'100',label:'Nhóm chuỗi 0'},{value:'101',label:'Nhóm chuỗi 1'}]:[
  {value:0,label:'Trà sen',group:'Đồ uống'},{value:2,label:'Bánh mì',group:'Món ăn'},
  {value:'0',label:'Trà sen',group:'Đồ uống'},{value:3,label:'Cà phê',group:'Đồ uống',disabled:true},
  {value:4,label:'Bánh cuốn',group:'Món ăn'}
 ];
 return rows.filter(r=>r.label.toLocaleLowerCase('vi-VN').includes(term.toLocaleLowerCase('vi-VN')))
}
