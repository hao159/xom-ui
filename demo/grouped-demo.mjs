/**
 * Deterministic local-only synthetic report fixture. Grouped ranges are
 * sliced from the logical tree by subtree lengths, not by enumerating all
 * logical row objects. No production DB, query language, or real payments.
 */
export const GROUPED_RECORDS=100000;
export const DEMO_REVISION='hao-grouped-demo-v1';
export const GROUPED_BRANCHES=['Cần Thơ','Đà Nẵng','Hà Nội','TP. Hồ Chí Minh'];
export const GROUPED_STATUSES=['Mới','Đang xử lý','Hoàn thành','Đã hủy'];
const names=['An','Bình','Châu','Dũng','Giang','Hà','Khánh','Linh'];
const fields=new Set(['id','customer','branch','status','amount','quantity']);
const numbers=new Set(['id','amount','quantity']);
const groupFields=new Set(['branch','status']);
const operators=new Set(['eq','neq','lt','lte','gt','gte','contains','doesnotcontain','startswith','endswith','isnull','isnotnull','isempty','isnotempty']);
const operations=new Set(['sum','count','average','min','max']);
const invalid=message=>{throw new Error(message)};
const list=x=>Array.isArray(x)?x:x==null?[]:[x];
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const scalar=x=>x===null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=2048;
const keyPath=path=>JSON.stringify(path.map(x=>[x.field,x.value]));
const cmp=(a,b)=>a===b?0:a<b?-1:1;
let seed;
const cache=new Map();
function records(){
  return seed??=Array.from({length:GROUPED_RECORDS},(_,i)=>({
    id:i+1,
    customer:'Khách '+names[i%names.length]+' '+(Math.floor(i/names.length)+1),
    branch:GROUPED_BRANCHES[Math.floor(i/25000)],
    status:GROUPED_STATUSES[Math.floor((i%25000)/6250)],
    amount:10000+(i%1000)*100,
    quantity:i%5+1
  }));
}
function aggregateDefs(value){
  const out=[],seen=new Set();
  for(const a of list(value)){
    if(!obj(a)||!fields.has(a.field)||!operations.has(a.aggregate)||a.aggregate!=='count'&&!numbers.has(a.field))invalid('Unsupported demo aggregate.');
    const key=a.field+':'+a.aggregate;if(!seen.has(key)){out.push({field:a.field,aggregate:a.aggregate});seen.add(key)}
  }
  if(out.length>30)invalid('Too many aggregate descriptors.');
  return out;
}
function sorting(value,group=false){
  const out=[],seen=new Set();
  for(const s of list(value)){
    if(!obj(s)||!(group?groupFields:fields).has(s.field)||!['asc','desc',undefined].includes(s.dir)||seen.has(s.field))invalid('Unsupported demo sort/group field or direction.');
    out.push({field:s.field,dir:s.dir??'asc',...(group?{aggregates:aggregateDefs(s.aggregates)}:{})});seen.add(s.field)
  }
  if(out.length>(group?2:6))invalid('Too many sort/group fields.');
  return out;
}
function normalizeFilter(value){
  let count=0;
  const walk=(x,depth)=>{
    if(!obj(x)||depth>12||++count>256)invalid('Filter is invalid or too complex.');
    if(Array.isArray(x.filters)){
      if(!['and','or',undefined].includes(x.logic))invalid('Invalid filter logic.');
      return {logic:x.logic??'and',filters:x.filters.map(f=>walk(f,depth+1))};
    }
    if(!fields.has(x.field)||!operators.has(x.operator))invalid('Unsupported filter field/operator.');
    if(x.ignoreCase!==undefined&&typeof x.ignoreCase!=='boolean')invalid('Invalid filter ignoreCase.');
    if(!['isnull','isnotnull','isempty','isnotempty'].includes(x.operator)&&!scalar(x.value))invalid('Invalid filter value.');
    if(numbers.has(x.field)&&x.value!=null&&!['number'].includes(typeof x.value))invalid('Numeric filter required.');
    return {field:x.field,operator:x.operator,value:x.value,ignoreCase:x.ignoreCase??true};
  };
  return value==null?null:walk(Array.isArray(value)?{logic:'and',filters:value}:value,0);
}
function matches(r,f){
  if(!f)return true;
  if(f.filters)return f.logic==='or'?f.filters.some(x=>matches(r,x)):f.filters.every(x=>matches(r,x));
  let a=r[f.field],b=f.value;if(typeof a==='string'&&typeof b==='string'&&f.ignoreCase){a=a.toLocaleLowerCase('vi');b=b.toLocaleLowerCase('vi')}
  switch(f.operator){case 'eq':return a===b;case 'neq':return a!==b;case 'lt':return a<b;case 'lte':return a<=b;case 'gt':return a>b;case 'gte':return a>=b;
    case 'contains':return String(a??'').includes(String(b??''));case 'doesnotcontain':return !String(a??'').includes(String(b??''));
    case 'startswith':return String(a??'').startsWith(String(b??''));case 'endswith':return String(a??'').endsWith(String(b??''));
    case 'isnull':return a==null;case 'isnotnull':return a!=null;case 'isempty':return a==='';case 'isnotempty':return a!=='';default:return false}
}
function stats(rows,defs){
  const result={};
  for(const {field,aggregate} of defs){
    const out=result[field]??={};
    if(aggregate==='count'){out.count=rows.length;continue}
    let sum=0,min=null,max=null;
    for(const row of rows){const value=row[field];sum+=value;min=min===null?value:Math.min(min,value);max=max===null?value:Math.max(max,value)}
    out[aggregate]=aggregate==='sum'?sum:aggregate==='average'?rows.length===0?null:sum/rows.length:aggregate==='min'?min:max;
  }
  return result;
}
function sortData(rows,sort){
  rows.sort((a,b)=>{for(const s of sort){const c=cmp(a[s.field],b[s.field]);if(c)return s.dir==='desc'?-c:c}return a.id-b.id});return rows;
}
function makeTree(rows,groups,level=0,parent=[]){
  if(level>=groups.length)return rows;
  const desc=groups[level],buckets=new Map();
  for(const r of rows){const key=r[desc.field],bucket=buckets.get(key);if(bucket)bucket.push(r);else buckets.set(key,[r])}
  const keys=[...buckets.keys()].sort((a,b)=>cmp(a,b)*(desc.dir==='desc'?-1:1));
  return keys.map(value=>{
    const subset=buckets.get(value),path=[...parent,{field:desc.field,value}],nested=level+1<groups.length;
    return {field:desc.field,value,path,count:subset.length,aggregates:stats(subset,desc.aggregates),nested,children:makeTree(subset,groups,level+1,path)};
  });
}
function prepare(payload){
  if(!obj(payload))invalid('Invalid request.');
  const {skip,take}=payload;if(!Number.isSafeInteger(skip)||skip<0||!Number.isSafeInteger(take)||take<20||take>500)invalid('Invalid page range (20–500 rows).');
  const sort=sorting(payload.sort),group=sorting(payload.group,true),aggregate=aggregateDefs(payload.aggregate),filter=normalizeFilter(payload.filter);
  const key=JSON.stringify({sort,group,aggregate,filter});
  let dataset=cache.get(key);
  if(dataset){cache.delete(key);cache.set(key,dataset)}
  else {
    const data=sortData(records().filter(r=>matches(r,filter)),sort);
    dataset={data,tree:makeTree(data,group),recordTotal:data.length,aggregates:stats(data,aggregate)};
    cache.set(key,dataset);while(cache.size>4)cache.delete(cache.keys().next().value);
  }
  return {skip,take,group,dataset};
}
function recordPage(tree,skip,take,nested){
  if(!nested)return tree.slice(skip,skip+take);
  const end=skip+take,out=[];let cursor=0;
  for(const node of tree){
    if(cursor>=end)break;
    const start=Math.max(0,skip-cursor),stop=Math.min(node.count,end-cursor);
    if(stop>start)out.push({field:node.field,value:node.value,hasSubgroups:node.nested,itemCount:node.count,aggregates:node.aggregates,items:recordPage(node.children,start,stop-start,node.nested)});
    cursor+=node.count;
  }
  return out;
}
export function groupedReportRead(payload){
  const {skip,take,group,dataset}=prepare(payload),grouped=group.length>0;
  const page=recordPage(dataset.tree,skip,take,grouped);
  return {data:grouped?[]:page,groups:grouped?page:[],total:dataset.recordTotal,aggregates:dataset.aggregates};
}
function validateExpanded(paths,group){
  if(!Array.isArray(paths)||paths.length>20)invalid('Invalid or excessive demo group paths.');
  const expanded=new Set();
  for(const path of paths){
    if(!Array.isArray(path)||!path.length||path.length>group.length)invalid('Invalid expanded group depth.');
    for(let i=0;i<path.length;i++){
      const p=path[i];if(!obj(p)||p.field!==group[i].field||typeof p.value!=='string'||!(p.field==='branch'?GROUPED_BRANCHES:GROUPED_STATUSES).includes(p.value))invalid('Invalid demo group path.');
    }
    if(path.length>1&&!expanded.has(keyPath(path.slice(0,-1))))invalid('Expanded ancestor is missing.');
    const key=keyPath(path);if(expanded.has(key))invalid('Duplicate expanded path.');expanded.add(key);
  }
  return expanded;
}
export function groupedLogicalRead(payload){
  const {skip,take,group,dataset}=prepare(payload);
  if(typeof payload.includeFooters!=='boolean'||typeof payload.requestId!=='string'||!payload.requestId||payload.requestId.length>256)invalid('Missing logical range metadata.');
  if(payload.revision!=null&&payload.revision!==DEMO_REVISION)invalid('This mock immutable snapshot has changed; retry.');
  const expanded=validateExpanded(payload.expandedGroups,group),footers=payload.includeFooters;
  const extent=node=>expanded.has(keyPath(node.path))?1+(node.nested?node.children.reduce((sum,x)=>sum+extent(x),0):node.count)+(footers?1:0):1;
  const total=group.length?dataset.tree.reduce((sum,x)=>sum+extent(x),0):dataset.recordTotal;
  const rows=[],end=Math.min(total,skip+take),wanted=(cursor,length)=>cursor<end&&cursor+length>skip;
  let cursor=0;
  const emit=row=>{if(cursor>=skip&&cursor<end)rows.push(row);cursor++};
  const visitRecords=(items,path)=>{const start=Math.max(0,skip-cursor),stop=Math.min(items.length,end-cursor);for(let i=start;i<stop;i++)rows.push({kind:'record',path,data:items[i]});cursor+=items.length};
  const visitNode=node=>{
    const length=extent(node);
    if(!wanted(cursor,length)){cursor+=length;return}
    const meta={path:node.path,count:node.count,aggregates:node.aggregates};
    emit({kind:'group',...meta});
    if(expanded.has(keyPath(node.path))){
      if(node.nested)for(const child of node.children){if(cursor>=end)break;visitNode(child)}
      else visitRecords(node.children,node.path);
      if(footers)emit({kind:'footer',...meta});
    }
  };
  if(end>skip){if(group.length){for(const node of dataset.tree){if(cursor>=end)break;visitNode(node)}}else visitRecords(dataset.tree,[])}
  if(rows.length!==Math.max(0,end-skip))invalid('Internal logical range mismatch.');
  return {skip,take,requestId:payload.requestId,total,recordTotal:dataset.recordTotal,revision:DEMO_REVISION,aggregates:dataset.aggregates,rows};
}
