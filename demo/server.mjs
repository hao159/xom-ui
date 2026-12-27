import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixtureRequest} from './fixture-api.mjs';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const type={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml'};
function json(res,body,status=200){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body))}
async function body(req){let str='';for await(const chunk of req){str+=chunk;if(str.length>1e6)throw Error('Too large')}return str?JSON.parse(str):{}}
const server=http.createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){
  const payload=await body(req);
  const result=await fixtureRequest(u.pathname,payload,req.method);return json(res,result.body,result.status);
 }
 const path=decodeURIComponent(u.pathname==='/'?'/demo/index.html':u.pathname);
 const target=resolve(base,'.'+path);if(!target.startsWith(base+sep)||(!path.startsWith('/demo/')&&!path.startsWith('/dist/')))return json(res,{error:'Not found'},404);
 if(!(await stat(target)).isFile())return json(res,{error:'Not found'},404);
 res.writeHead(200,{'content-type':type[extname(target)]||'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(await readFile(target));
 }catch(e){json(res,{error:e.code==='ENOENT'?'Not found':'Bad request'},e.code==='ENOENT'?404:400)}
});
const port=Number(process.env.PORT)||4173;server.listen(port,'127.0.0.1',()=>console.log('Xóm UI demo: http://127.0.0.1:'+port));
