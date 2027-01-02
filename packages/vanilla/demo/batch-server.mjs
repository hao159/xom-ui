import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import {queryLocal,queryServerPage,makeGroups} from '../dist/index.js';
const fields=new Set(['id','name','amount','city']),cities=['Hà Nội','Đà Nẵng','TP. HCM'];
const initial=()=>Array.from({length:60},(_,i)=>({id:i+1,name:'Đơn '+(i+1),amount:100*(i+1),city:cities[i%3]}));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const json=(res,status,data)=>{if(!res.destroyed&&!res.writableEnded){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data))}};
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>262144)throw Error('Payload too large')}return JSON.parse(raw)}
function validRow(row){return !!row&&Object.keys(row).every(k=>fields.has(k))&&Number.isSafeInteger(row.id)&&row.id>0&&typeof row.name==='string'&&row.name.trim().length>0&&row.name.length<=100&&Number.isFinite(row.amount)&&row.amount>=0&&typeof row.city==='string'&&row.city.length<=100}
export function startBatchServer(port=0){
 let rows=initial(),revision=1,commits=0,attempts=0;const receipts=new Map(),requests=[];
 const root=fileURLToPath(new URL('../',import.meta.url));
 const allowed=new Set(['/demo/batch.html','/demo/batch.js','/dist/index.js','/dist/data.js','/dist/dom.js','/dist/grid.js','/dist/grid-csv.js','/dist/grid-grouping.js','/dist/grid-sticky-groups.js','/dist/virtual-record-uid.js','/dist/input-contract.js','/dist/safe-template.js','/dist/grid-ai.js','/dist/grid-column-menu.js','/dist/grid-toolbar.js','/dist/choice-messages.js','/dist/date-messages.js','/dist/date-pattern.js','/dist/date-locale.js','/dist/clock-pattern.js','/dist/grouped-window.js','/dist/widgets.js','/dist/clipboard.js','/dist/distinct.js','/dist/numeric.js','/dist/xom-ui.css']);
 const token=()=>String(revision);
 // Fixture only: one-process synchronous commit is all-or-nothing for this in-memory dataset.
 // Production adapter must lock/transactionally update data, revision and receipt in one DB transaction.
 function commit(request){
  attempts++;requests.push(structuredClone(request));
  if(!request||typeof request.requestId!=='string'||!/^[a-f0-9]{32}$/.test(request.requestId)||typeof request.baseRevision!=='string'||!Array.isArray(request.operations)||!request.operations.length||request.operations.length>1000)throw Error('Invalid request');
  const fingerprint=hash(request),prior=receipts.get(request.requestId);
  if(prior){if(prior.fingerprint!==fingerprint)return {requestId:request.requestId,status:'rejected',revision:token(),message:'Request ID reused with changed payload'};return structuredClone(prior.result)}
  let result={requestId:request.requestId,status:'rejected',revision:token(),message:''};
  if(request.baseRevision!==token())result={...result,status:'conflict',message:'Dữ liệu máy chủ đã thay đổi. Hủy bản nháp, tải lại và sửa lại.'};
  else{
   const next=new Map(rows.map(row=>[row.id,{...row}]));
   try{
    for(const op of request.operations){
     if(op.kind==='create'){if(!validRow(op.row)||next.has(op.row.id))throw Error('Invalid or duplicate create');next.set(op.row.id,{...op.row})}
     else if(op.kind==='update'){if(!next.has(op.id)||!op.patch||typeof op.patch!=='object'||Array.isArray(op.patch)||Object.keys(op.patch).some(k=>!fields.has(k)))throw Error('Invalid update');const row={...next.get(op.id),...op.patch};if(row.id!==op.id||!validRow(row))throw Error('Invalid update values');next.set(op.id,row)}
     else if(op.kind==='delete'){if(!next.delete(op.id))throw Error('Missing delete row')}
     else throw Error('Invalid operation');
    }
    rows=[...next.values()];revision++;commits++;result={requestId:request.requestId,status:'committed',revision:token()};
   }catch(e){result={...result,message:e.message}}
  }
  receipts.set(request.requestId,{fingerprint,result:structuredClone(result)});return result;
 }
 const server=createServer(async(req,res)=>{try{
   const url=new URL(req.url,'http://localhost');
   if(req.method==='POST'&&url.pathname==='/api/batch/rows'){
     const q=await body(req);if(!Number.isSafeInteger(q.offset)||q.offset<0||!Number.isSafeInteger(q.take)||q.take<1||q.take>1000||!Array.isArray(q.sort)||!Array.isArray(q.group)||!Array.isArray(q.aggregate))throw Error('Invalid query');
     const result=queryServerPage(rows,q);return json(res,200,{...result,revision:token()});
   }
   if(req.method==='POST'&&url.pathname==='/api/batch/commit'){
     const r=await body(req);if(url.searchParams.has('delay'))await new Promise(r=>setTimeout(r,120));
     const outcome=commit(r);
     // Simulate an ambiguous response after commit, not a second transaction.
     if(url.searchParams.has('lose')&&outcome.status==='committed')return json(res,503,{error:'Reply lost after commit'});
     if(url.searchParams.has('badreceipt')&&outcome.status==='committed')return json(res,200,{...outcome,requestId:'bad'});
     return json(res,200,outcome);
   }
   const path=url.pathname==='/'?'/demo/batch.html':url.pathname;if(!allowed.has(path)){res.writeHead(404).end();return}
   res.setHeader('content-type',path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8');res.end(await readFile(resolve(root,'.'+path)));
 }catch(e){json(res,400,{error:e.message})}});
 return new Promise(r=>server.listen(port,'127.0.0.1',()=>r({server,url:'http://127.0.0.1:'+server.address().port,diagnostics:()=>({rows:structuredClone(rows),revision:token(),commits,attempts,receipts:receipts.size,requests:structuredClone(requests)})})));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const {url}=await startBatchServer(Number(process.env.PORT??4181));console.log('Remote batch fixture (no production data): '+url)}
