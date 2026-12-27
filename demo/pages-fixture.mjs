/** Pages-only adapter, included only in the static build. Simulates the same
 * demo request/response contracts without sending requests to any backend.
 * Nothing persists outside the current page. Never import in a real app. */
import {fixtureRequest} from './fixture-api.mjs';
const $=window.jQuery;
const routes=new Set(['/api/read','/api/create','/api/update','/api/destroy','/api/virtual-read','/api/grouped-report','/api/grouped-logical','/api/demo-empty-state']);
$.ajaxTransport('+*',options=>{
  const url=new URL(options.url,location.href);
  if(url.origin!==location.origin||!routes.has(url.pathname))return;
  let aborted=false,timer;
  return {
    send(_headers,complete){
      timer=setTimeout(async()=>{
        try{
          const payload=typeof options.data==='string'?JSON.parse(options.data||'{}'):options.data??{};
          const {status,body}=await fixtureRequest(url.pathname,payload,options.type||'POST');
          if(!aborted) complete(status,status<400?'OK':'Synthetic fixture error',{text:JSON.stringify(body)},'Content-Type: application/json; charset=utf-8\r\n');
        }catch(e){if(!aborted)complete(400,'Synthetic fixture error',{text:JSON.stringify({error:'Invalid demo request'})},'Content-Type: application/json; charset=utf-8\r\n')}
      },55);
    },
    abort(){aborted=true;clearTimeout(timer)}
  };
});
