/** Synthetic fixtures shared by the loopback HTTP demo and static browser sandbox. Never use for production. */
import {makeOrders} from './data.mjs';
import {groupedReportRead,groupedLogicalRead} from './grouped-demo.mjs';
const rows=makeOrders();
let nextId=11001;
function get(row,field){return Object.hasOwn(row,field)?row[field]:undefined}
function matches(row,f){if(!f)return true;if(Array.isArray(f.filters))return f.logic==='or'?f.filters.some(x=>matches(row,x)):f.filters.every(x=>matches(row,x));let a=get(row,f.field),b=f.value;if(f.field==='date'&&b){a=Date.parse(a);b=Date.parse(b)}if(typeof a==='string'&&typeof b==='string'&&f.ignoreCase!==false){a=a.toLocaleLowerCase('vi');b=b.toLocaleLowerCase('vi')}switch(f.operator){case 'eq':return a===b;case 'neq':return a!==b;case 'contains':return String(a??'').includes(String(b??''));case 'doesnotcontain':return !String(a??'').includes(String(b??''));case 'startswith':return String(a??'').startsWith(String(b??''));case 'endswith':return String(a??'').endsWith(String(b??''));case 'gt':return a>b;case 'gte':return a>=b;case 'lt':return a<b;case 'lte':return a<=b;case 'isnull':return a==null;case 'isnotnull':return a!=null;case 'isempty':return a==='';case 'isnotempty':return a!=='';default:return true}}
// Read-only deterministic 100,000-row mock. Default ID order materializes
// only the requested rows; nontrivial filters/sorts run on an in-memory mock
// server dataset (not a production DB throughput benchmark).
const virtualCount=100000;let virtualSeed;
const virtualNames=['Nguyễn Minh Anh','Phạm Bảo Trâm','Trần Đức Huy','Lê Ngọc Mai','Đặng Gia Hân','Võ Quang Vinh'];
const virtualBranches=['TP. Hồ Chí Minh','Hà Nội','Đà Nẵng','Cần Thơ'],virtualStatuses=['Mới','Đang xử lý','Hoàn thành','Đã hủy'];
function virtualOrder(id){const i=id-1;return {id,customer:virtualNames[i%virtualNames.length]+' '+(Math.floor(i/virtualNames.length)+1),branch:virtualBranches[i%4],status:virtualStatuses[Math.floor(i/4)%4],amount:45000+(i*1379%850)*1000,quantity:i%8+1}}
function virtualRead(payload){
 const skip=Number(payload.skip??0),take=Number(payload.take??100);
 if(!Number.isSafeInteger(skip)||skip<0||!Number.isSafeInteger(take)||take<20||take>500)throw Error('Invalid virtual range');
 const sort=Array.isArray(payload.sort)?payload.sort:[],filter=payload.filter,filtered=!!filter&&(!Array.isArray(filter.filters)||filter.filters.length>0);
 if(!filtered&&(!sort.length||sort.length===1&&sort[0].field==='id')){const desc=sort[0]?.dir==='desc';return {skip,take,total:virtualCount,revision:'mock-1',data:Array.from({length:Math.max(0,Math.min(take,virtualCount-skip))},(_,i)=>virtualOrder(desc?virtualCount-skip-i:skip+i+1))}}
 virtualSeed??=Array.from({length:virtualCount},(_,i)=>virtualOrder(i+1));
 const v=filtered?virtualSeed.filter(r=>matches(r,filter)):virtualSeed.slice();
 if(sort.length)v.sort((a,b)=>{for(const f of sort){const x=get(a,f.field),y=get(b,f.field),cmp=x===y?0:x<y?-1:1;if(cmp)return f.dir==='desc'?-cmp:cmp}return a.id-b.id});
 return {skip,take,total:v.length,revision:'mock-1',data:v.slice(skip,skip+take)};
}

const response=(body,status=200)=>({status,body});
export async function fixtureRequest(path,payload={},method='POST'){
 if(method!=='POST')return response({error:'Method not allowed'},405);
  if(path==='/api/grouped-report'||path==='/api/grouped-logical'){return response(path==='/api/grouped-report'?groupedReportRead(payload):groupedLogicalRead(payload));}
  if(path==='/api/virtual-read'){if(method!=='POST')return response({error:'Method not allowed'},405);return response(virtualRead(payload));}
  // Empty-state showcase: synthetic responses, no real account or write.
  if(path==='/api/demo-empty-state'){
    if(method!=='POST')return response({error:'Method not allowed'},405);
    const mode=payload.mode??'empty';
    await new Promise(r=>setTimeout(r,mode==='loading'?3500:180));
    if(mode==='error'||mode==='denied')return response({message:mode==='denied'?'Synthetic access denied':'Synthetic server unavailable'},mode==='denied'?403:500);
    const v=mode==='rows'||mode==='filtered'?rows.slice(0,10).filter(row=>matches({...row,name:row.customer},payload.filter)).map(row=>({id:row.id,name:row.customer,amount:row.amount})):[];
    const skip=Math.max(0,Number(payload.skip)||0),take=Math.min(100,Math.max(1,Number(payload.take)||20));return response({data:v.slice(skip,skip+take),total:v.length});
  }
  if(path==='/api/read'){let v=rows.filter(row=>matches(row,payload.filter));const sort=Array.isArray(payload.sort)?payload.sort:[];v.sort((a,b)=>{for(const f of sort){let x=get(a,f.field),y=get(b,f.field);let cmp=x===y?0:x<y?-1:1;if(cmp)return f.dir==='desc'?-cmp:cmp}return a.id-b.id});let total=v.length,skip=Math.max(0,Number(payload.skip)||0),take=Math.min(1000,Math.max(1,Number(payload.take)||20));return response({data:v.slice(skip,skip+take),total});}
  if(path==='/api/create'){let row={...payload,id:nextId++};rows.push(row);return response(row);}
  if(path==='/api/update'){let index=rows.findIndex(x=>x.id===Number(payload.id));if(index<0)return response({error:'Not found'},404);rows[index]={...rows[index],...payload,id:rows[index].id};return response(rows[index]);}
  if(path==='/api/destroy'){let index=rows.findIndex(x=>x.id===Number(payload.id));if(index<0)return response({error:'Not found'},404);rows.splice(index,1);return response(payload);}
  return response({error:'Unknown demo endpoint'},404);

}
