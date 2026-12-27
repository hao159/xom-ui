/**
 * Xóm UI Grid — original, independently implemented jQuery data grid.
 * Public API compatibility targets are documented Kendo UI operations.
 * Data operations use the Apache-2.0 Kendo UI Core DataSource API.
 */
import {reportScope,reportQuery,reportSignature,reportReaderGuard,unguardReportSchema,validateReportPayload,validateReportView,reportGroupCount,columnGroupAggregates} from './grid-server-report.js';
import {createGroupedWindowClass} from './grid-remote-group-window.js';
import { GridSizer } from './grid-resize.js';
import { RowFilterDebounce } from './grid-live-filter.js';
import { createIcon, decorateIconButton } from './icons.js';
import { createEmptyState, hasActiveFilter, errorEmptyKind } from './empty-state.js';
import { createDefaultEditor,mountDefaultEditor,readDefaultEditor,getEditorWidget,editorFocus,editorPopupOpen,editorValidationMessage,markEditorInvalid } from './grid-editors.js';

import { mountFilterControl, readFilterControl, setFilterControlEnabled, queueFilterControlCommit, destroyFilterControls, ownsFilterPopup, mountFilterSelect } from './grid-filter-suggestions.js';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const list=v=>v==null?[]:Array.from(Array.isArray(v)||(typeof v!=='string'&&typeof v.length==='number')?v:[v]);
const safeField=field=>typeof field==='string'&&field.length>0&&field.split('.').every(x=>/^[\w$-]+$/.test(x)&&!['__proto__','constructor','prototype'].includes(x));
const fieldValue=(row,field)=>!safeField(field)?undefined:typeof row?.get==='function'?row.get(field):String(field).split('.').reduce((o,k)=>o?.[k],row);
const setField=(row,field,value)=>{if(!safeField(field))throw new Error('Invalid data field.');if(typeof row.set==='function')return row.set(field,value);if(String(field).includes('.'))throw new Error('Nested editing requires a DataSource model.');row[field]=value};
const cloneDate=v=>v instanceof Date?new Date(v):v;
const same=(a,b)=>a instanceof Date&&b instanceof Date?a.getTime()===b.getTime():Object.is(a,b);
let idSequence=0;
const uid=()=>`xom-grid-${++idSequence}`;
const actionIcons=Object.freeze({
  retry:'refresh',dismissError:'x',cancelAll:'undo',editSave:'check',editCancel:'x',
  clearFilter:{name:'x',only:true},ungroup:{name:'x',only:true},refresh:{name:'refresh',only:true},
  'toolbar:create':'plus','toolbar:save':'save','toolbar:cancel':'undo',
  'toolbar:excel':'file-excel','toolbar:pdf':'file-pdf','toolbar:csv':'file-csv',
  'command:edit':'edit','command:destroy':'trash'
});
function buttonIconFor(action,attrs){
  if(action==='toggleGroup'||action==='toggleDetail')return {name:attrs['aria-expanded']==='true'?'chevron-down':'chevron-right',directional:true,only:true};
  return own(actionIcons,action)?actionIcons[action]:null;
}
function commandIcon(command){
  if(command.icon===false)return false;
  if(typeof command.icon==='string')return {name:command.icon,only:command.iconOnly===true};
  if(command.iconClass)return false;
  return undefined;
}
function searchAdornment(doc,wrap,input){
  wrap.classList.add('xom-grid-search-field');
  wrap.append(createIcon('search',{document:doc,size:17,className:'xom-grid-search-icon'}),input);
  return wrap;
}
const defaultMessages={
  empty:'No records',loading:'Loading…',error:'Data operation failed.',retry:'Retry',cancel:'Cancel',apply:'Apply',clear:'Clear',Filter:'Filter',
  first:'First page',previous:'Previous page',next:'Next page',last:'Last page',page:'Page',of:'of',items:'items',pageSize:'Items per page',
  create:'Add record',save:'Save changes',cancelChanges:'Cancel changes',excel:'Export Excel',pdf:'Export PDF',csv:'Export CSV',search:'Search…',edit:'Edit',destroy:'Delete',
  update:'Save',confirmDelete:'Delete this record?',groupHint:'Drag a column here to group',ungroup:'Remove grouping',
  columns:'Columns',sortAsc:'Sort ascending',sortDesc:'Sort descending',unsort:'Clear sort',group:'Group by',lock:'Freeze column',unlock:'Unfreeze column',
  moveLeft:'Move left',moveRight:'Move right',required:'Required',invalid:'Invalid value',expand:'Expand',collapse:'Collapse',selectAll:'Select all rows on this page',
  all:'All',and:'And',or:'Or',dismiss:'Dismiss',noSelection:'No rows selected',details:'Details',uniqueSearch:'Find values…',uniqueAll:'Select all matching values',uniquePage:'Available values on the current page',uniqueLimit:'Too many values. Search or provide a dedicated filter DataSource.',uniqueNone:'No matching values',uniqueLoading:'Loading values…',groupLoaded:'loaded',reportUnavailable:'Report data unavailable',reportTotalsStale:'Server totals pending refresh',reportPageTotals:'Loaded records only'
};
const operators={
  string:[['contains','Contains'],['doesnotcontain','Does not contain'],['startswith','Starts with'],['endswith','Ends with'],['eq','Is equal to'],['neq','Is not equal to'],['isempty','Is empty'],['isnotempty','Is not empty'],['isnull','Is null'],['isnotnull','Is not null']],
  number:[['eq','Is equal to'],['neq','Is not equal to'],['gt','Greater than'],['gte','Greater than or equal'],['lt','Less than'],['lte','Less than or equal'],['isnull','Is null'],['isnotnull','Is not null']],
  date:[['eq','Is equal to'],['neq','Is not equal to'],['gt','After'],['gte','On or after'],['lt','Before'],['lte','On or before'],['isnull','Is null'],['isnotnull','Is not null']],
  boolean:[['eq','Is equal to'],['neq','Is not equal to'],['isnull','Is null'],['isnotnull','Is not null']]
};
const viOperators={contains:'Chứa',doesnotcontain:'Không chứa',startswith:'Bắt đầu bằng',endswith:'Kết thúc bằng',eq:'Bằng',neq:'Không bằng',gt:'Lớn hơn',gte:'Lớn hơn hoặc bằng',lt:'Nhỏ hơn',lte:'Nhỏ hơn hoặc bằng',isempty:'Rỗng',isnotempty:'Không rỗng',isnull:'Không có giá trị',isnotnull:'Có giá trị'};
const viDateOperators={gt:'Sau ngày',gte:'Từ ngày',lt:'Trước ngày',lte:'Đến ngày'};
const noValueOperators=new Set(['isnull','isnotnull','isempty','isnotempty']);
const asFilter=f=>Array.isArray(f)?{logic:'and',filters:f}:f;
export function withoutField(filter, field){
  const f=asFilter(filter);
  if(!f)return null;
  if(Array.isArray(f.filters)){
    const filters=f.filters.map(x=>withoutField(x,field)).filter(Boolean);
    return filters.length?{logic:f.logic==='or'?'or':'and',filters}:null;
  }
  return f.field===field?null:{...f};
}
function fieldFilters(filter,field,out=[]){
  const f=asFilter(filter);if(!f)return out;
  if(f.filters){for(const x of f.filters)fieldFilters(x,field,out)}else if(f.field===field)out.push(f);
  return out;
}
function containsField(filter,field){return fieldFilters(filter,field).length>0}
function compoundFilter(a,b){if(!a)return b;if(!b)return a;return {logic:'and',filters:[a,b]}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// No eval/new Function or proprietary template code. Basic field interpolation only.
function interpolate(template, data, allowRaw=false){
  return String(template).replace(/#([:=])\s*(?:data\.)?([\w.$]+)\s*#/g,(_,op,path)=>op==='='&&allowRaw?String(fieldValue(data,path)??''):esc(fieldValue(data,path)));
}
function safeMarkup(doc,html,allowUnsafe=false){
  const t=doc.createElement('template');t.innerHTML=String(html??'');
  if(!allowUnsafe){
    for(const n of t.content.querySelectorAll('script,iframe,object,embed,base,meta,link,style,svg,math,form,template,audio,video,source,track'))n.remove();
    for(const n of t.content.querySelectorAll('*'))for(const a of Array.from(n.attributes)){
      if(/^on/i.test(a.name)||/^(?:style|srcdoc|srcset|ping|action|formaction|autofocus)$/i.test(a.name)){n.removeAttribute(a.name);continue}
      if(/^(?:href|src|xlink:href|poster)$/i.test(a.name)){
        const raw=a.value.trim().replace(/[\x00-\x20]/g,'');
        if(/^(?:javascript|vbscript|data|file|blob):/i.test(raw)||raw.startsWith('//'))n.removeAttribute(a.name);
      }
    }
  }
  return t.content;
}
function putTemplate(doc,node,template,data,allowUnsafe){
  const output=typeof template==='function'?template(data):interpolate(template,data,allowUnsafe);
  if(output?.nodeType){node.append(output);return}
  if(output?.jquery){for(const n of output.toArray())node.append(n);return}
  node.append(safeMarkup(doc,output,allowUnsafe));
}
function assignAttrs(node,attrs,data){
  if(typeof attrs==='function')attrs=attrs(data);
  for(const [name,value] of Object.entries(attrs??{})){
    if(value==null||!(/^(?:class|title|role|align|tabindex|aria-[\w-]+|data-[\w-]+)$/i.test(name)))continue;
    if(name==='class')node.classList.add(...String(value).split(/\s+/).filter(Boolean));else node.setAttribute(name,String(value));
  }
}
function el(doc,tag,cls,text,attrs={}){
  const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);for(const [k,v] of Object.entries(attrs)){if(v!=null)n.setAttribute(k,String(v))}
  return n;
}
function nodeOf(value,$){if(typeof value==='string')return $(value)[0];return value?.jquery?value[0]:value}
function widthPx(value){if(typeof value==='number')return value>0?value:null;if(typeof value==='string'&&/^\d+(?:\.\d+)?(?:px)?$/.test(value.trim()))return +value.replace('px','');return null}
function configObject(x){return x&&typeof x==='object'?x:{}}
function parseNumeric(v){if(v===null||v==='')return null;const n=Number(v);return Number.isFinite(n)?n:NaN}
function dateInputValue(v){if(!(v instanceof Date)||Number.isNaN(+v))return '';const pad=v=>String(v).padStart(2,'0');return `${v.getFullYear()}-${pad(v.getMonth()+1)}-${pad(v.getDate())}`}
function parseDateInput(v){if(!v)return null;let m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v);if(!m)return null;let d=new Date(+m[1],+m[2]-1,+m[3]);return dateInputValue(d)===v?d:null}
function descriptorArray(x){return Array.isArray(x)?x:x?[x]:[]}
function flattenColumns(columns, path=[],groups=[]){
  const result=[];
  for(let i=0;i<columns.length;i++){
    const c=typeof columns[i]==='string'?{field:columns[i]}:{...columns[i]};
    if(Array.isArray(c.columns)){const {columns,...info}=c;result.push(...flattenColumns(columns,[...path,c.title??''],[...groups,{...info,_groupKey:uid()}]));continue}
    result.push({...c,_key:c._key??uid(),_groupPath:path,_groupNodes:groups,_originalIndex:i});
  }
  return result;
}
function restoreColumns(columns){
  const roots=[];let prev=[],containers=[roots];
  for(const c of columns){
    const groups=c._groupNodes??[];
    let common=0;while(common<groups.length&&common<prev.length&&groups[common]._groupKey===prev[common]._groupKey)common++;
    containers=containers.slice(0,common+1);
    for(let i=common;i<groups.length;i++){const {_groupKey,...info}=groups[i];const parent={...info,columns:[]};containers[i].push(parent);containers.push(parent.columns)}
    const {_key,_groupPath,_groupNodes,_originalIndex,...info}=c;containers[groups.length].push({...info});prev=groups;
  }
  return roots;
}
function filterSignature(f){return JSON.stringify(f??null,(_,v)=>typeof v==='function'?String(v):v)}
function fieldLogic(f,field){
  if(f?.filters){
    if(f.filters.length>=2&&f.filters.every(x=>!x.filters&&x.field===field))return f.logic==='or'?'or':'and';
    for(const child of f.filters){const result=fieldLogic(child,field);if(result)return result}
  }
  return null;
}
function isDataSource(x){return !!x&&typeof x.view==='function'&&typeof x.bind==='function'&&typeof x.read==='function'}
function flattenView(view,grouped){const out=[];for(const x of list(view)){if(grouped&&x&&x.field&&x.items)out.push(...flattenView(x.items,!!x.hasSubgroups));else out.push(x)}return out}
function fitAttr(n,k,v){if(v===undefined||v===null)n.removeAttribute(k);else n.setAttribute(k,String(v))}
function safeClass(c){return String(c??'').split(/\s+/).filter(x=>/^[\w-]+$/.test(x))}
function statusError(e){return e?.errors?.xomReportError??e?.responseJSON?.message??e?.xhr?.responseJSON?.message??e?.xhr?.responseJSON?.error??e?.errorThrown??e?.statusText??e?.message??'Data operation failed.'}

// Explicit server-row virtualization. A regular Core DataSource retains the
// application's query/identity; isolated read-only Core DataSources fetch the
// visible window. Never accept the main source's potentially stale view.
class RemoteRowWindow {
  constructor(grid,config){
    this.grid=grid;this.config=config;this.generation=0;this.cache=new Map();this.running=grid._remoteTransportSlots??(grid._remoteTransportSlots=new Map());this.token=uid();
    this.total=null;this.snapshot=null;this.active=false;this.disposed=false;this.error=null;this.errorKind=null;this.invalid=null;
    this.query=null;this.signature=null;this.desiredIndex=null;this.firstVisible=0;this.range=null;this.pendingFocus=null;
    this.limits={rowHeight:36,overscan:8,cachePages:8,maxConcurrent:2,maxRows:500000,requestTimeout:15000};
    try{this._configure()}catch(e){this.invalid=e.message}
  }
  _configureLimits(){
    const v=this.config;
    const positive=(value,fallback,min,max,label)=>{const n=value==null?fallback:Number(value);if(!Number.isSafeInteger(n)||n<min||n>max)throw new Error('Remote row virtualization: '+label+' must be '+min+'–'+max+'.');return n};
    this.limits.rowHeight=positive(v.rowHeight,36,24,100,'rowHeight');
    this.limits.overscan=positive(v.overscan,8,0,50,'overscan');
    this.limits.cachePages=positive(v.cachePages,8,2,32,'cachePages');
    this.limits.maxConcurrent=positive(v.maxConcurrent,2,1,4,'maxConcurrent');
    this.limits.maxRows=positive(v.maxRows,Math.min(500000,Math.floor(12000000/this.limits.rowHeight)),1,Math.floor(12000000/this.limits.rowHeight),'maxRows');
    this.limits.requestTimeout=positive(v.requestTimeout,15000,1000,60000,'requestTimeout');
  }
  _configure(){
    this._configureLimits();
    const g=this.grid,v=this.config,ds=g.dataSource,o=ds.options??{};
    const positive=(value,fallback,min,max,label)=>{const n=value==null?fallback:Number(value);if(!Number.isSafeInteger(n)||n<min||n>max)throw new Error('Remote row virtualization: '+label+' must be '+min+'–'+max+'.');return n};
    if(!g.options.height)throw new Error('Remote row virtualization requires a bounded Grid height.');
    if(g.options.editable||g.options.groupable||g.options.detailTemplate||g.options.detailInit||g._groups().length||descriptorArray(ds.aggregate?.()).length)
      throw new Error('Remote row virtualization is read-only; editing, grouping, details and aggregate rows are not supported together.');
    if(o.serverPaging!==true||o.serverSorting!==true||o.serverFiltering!==true||o.endless||o.serverGrouping||o.offlineStorage)
      throw new Error('Remote row virtualization requires serverPaging, serverSorting and serverFiltering, with a regular online paging transport.');
    this.idField=ds.reader?.model?.idField??o.schema?.model?.id;
    if(!safeField(this.idField))throw new Error('Remote row virtualization requires an explicit unique schema.model.id.');
    if(!o.transport?.read)throw new Error('Remote row virtualization requires a cloneable DataSource transport.read.');
    if(!o.schema?.total)throw new Error('Remote row virtualization requires an explicit schema.total.');
    this.offsetField=v.offsetField??'skip';this.takeField=v.takeField??'take';this.totalField=v.totalField??o.schema.total;
    this.snapshotField=v.snapshotField??null;
    for(const field of [this.offsetField,this.takeField,this.totalField,...(this.snapshotField?[this.snapshotField]:[])])
      if(!safeField(field))throw new Error('Remote row virtualization requires safe response metadata field names (offset/take/total).');
    this.size=positive(ds.pageSize?.(),100,20,500,'pageSize');
    if(ds.pageSize?.()==null)throw new Error('Remote row virtualization requires a configured DataSource pageSize.');
  }
  hasPendingChanges(){return !!this.grid.dataSource.hasChanges?.()}
  _capture(){
    const ds=this.grid.dataSource;
    // DataSource normalizes descriptors. Preserve current descriptors as passed
    // to its public API; snapshot them to prevent mutable caller objects from
    // changing an already-issued page request.
    const snapshot=value=>{
      if(value instanceof Date)return new Date(+value);
      if(Array.isArray(value))return value.map(snapshot);
      if(value&&typeof value==='object'){const out={};for(const [k,v] of Object.entries(value))if(!['__proto__','prototype','constructor'].includes(k))out[k]=snapshot(v);return out}
      return value;
    };
    return {sort:snapshot(ds.sort?.()??[]),filter:snapshot(ds.filter?.()??null),size:Number(ds.pageSize?.())};
  }
  observe({activate=false,force=false,externalPage=false,preferredIndex=null}={}){
    if(this.disposed)return;
    if(activate)this.active=true;
    if(this.invalid)return;
    const g=this.grid,ds=g.dataSource,q=this._capture(),sig=filterSignature(q);
    if(!Number.isSafeInteger(q.size)||q.size<20||q.size>500){this._invalidate('Remote virtual pageSize must be between 20 and 500.');return}
    if(g._groups().length||descriptorArray(ds.aggregate?.()).length||ds.hasChanges?.()){this._invalidate('Remote virtual rows cannot be queried with groups, aggregates or pending changes.');return}
    const primaryPage=Math.max(1,Number(ds.page?.()??1)||1);
    const changed=sig!==this.signature;
    if(changed||force){
      const wanted=preferredIndex??(force&&!changed?this.firstVisible:(primaryPage-1)*q.size);
      this.generation++;this.cache.clear();this.total=null;this.snapshot=null;this.error=null;this.errorKind=null;
      this.query=q;this.signature=sig;this.size=q.size;this.range=null;this.firstVisible=0;this.desiredIndex=Math.max(0,wanted);this.pendingFocus=null;
      if(!g.options.persistSelection)g.selected.clear();
      g._current=null;
    }else if(externalPage&&this.primaryPage!==undefined&&primaryPage!==this.primaryPage){
      this.desiredIndex=(primaryPage-1)*q.size;this.pendingFocus=null;
    }
    this.primaryPage=primaryPage;
  }
  _invalidate(message,kind='error'){
    if(this.disposed)return;
    this.errorKind=kind;
    // A page from another data revision cannot coexist with previously cached
    // rows. Invalidate the whole generation instead of presenting a mixed list.
    this.generation++;this.cache.clear();this.total=null;this.snapshot=null;this.range=null;this.pendingFocus=null;
    this.error=String(message);this.desiredIndex=this.firstVisible;
    this.grid._current=null;
  }
  _wanted(){
    if(!this.active||this.invalid||this.error)return [];
    if(this.total===null)return [0];
    if(!this.total)return [];
    const r=this.range;if(!r)return [];
    const pages=[];
    for(let page=Math.floor(r.start/this.size);page<=Math.floor((r.end-1)/this.size);page++)pages.push(page);
    // Prioritize the page at the top of the viewport over overscan.
    const current=Math.floor(this.firstVisible/this.size);pages.sort((a,b)=>Math.abs(a-current)-Math.abs(b-current));
    return pages;
  }
  layout(scrollTop,viewportHeight){
    if(this.total===null||this.total===0||this.invalid||this.error){this.range=null;return null}
    const {rowHeight,overscan,cachePages}=this.limits;
    const visible=Math.max(1,Math.ceil(viewportHeight/rowHeight));
    if(visible+overscan*2>400){this._invalidate('Remote virtual Grid height is too large for the bounded row window.');return null}
    const maxTop=Math.max(0,this.total-visible);
    const requested=this.desiredIndex==null?Math.floor(Math.max(0,scrollTop)/rowHeight):Math.floor(this.desiredIndex);
    const top=Math.max(0,Math.min(maxTop,requested));
    const start=Math.max(0,top-overscan),end=Math.min(this.total,top+visible+overscan);
    if(Math.floor((end-1)/this.size)-Math.floor(start/this.size)+1>cachePages){this._invalidate('Remote virtual cachePages is too small for this viewport/page size.');return null}
    this.firstVisible=top;this.range={start,end};return {start,end,top,scrollTop:top===requested&&this.desiredIndex===null?scrollTop:top*rowHeight};
  }
  afterLayout(){
    if(this.total!==null&&!this.error)this.desiredIndex=null;
    this._schedule();
  }
  row(index){
    const page=Math.floor(index/this.size),entry=this.cache.get(page);
    return entry?.rows[index%this.size];
  }
  _schedule(){
    if(!this.active||this.invalid||this.error||this.disposed||!this.query)return;
    const wanted=this._wanted(),g=this.generation;
    for(const page of wanted){const entry=this.cache.get(page);if(entry){this.cache.delete(page);this.cache.set(page,entry)}}
    // Old generations occupy actual network slots until their callback settles.
    // Rapid scroll/query changes never spawn an unbounded number of requests.
    for(const page of wanted){
      if(this.running.size>=this.limits.maxConcurrent)break;
      const key=this.token+':'+g+':'+page;
      if(this.cache.has(page)||this.running.has(key))continue;
      this._fetch(page,g,key);
    }
  }
  _fetch(page,generation,key){
    const g=this.grid,ds=g.dataSource,size=this.size,query=this.query,expectedOffset=page*size;
    const transportConfig=ds.options.transport,read=transportConfig.read;
    const readConfig=typeof read==='string'?{url:read,timeout:this.limits.requestTimeout}:typeof read==='object'&&read!==null?{...read,timeout:Math.max(1000,Math.min(Number(read.timeout)||this.limits.requestTimeout,this.limits.requestTimeout))}:read;
    const config={transport:{read:readConfig,...(transportConfig.parameterMap?{parameterMap:transportConfig.parameterMap}:{})},schema:unguardReportSchema(ds.options.schema),
      serverPaging:true,serverSorting:true,serverFiltering:true,page:page+1,pageSize:size,sort:query.sort,filter:query.filter};
    if(ds.options.type)config.type=ds.options.type;
    let source,raw,failed=null,timeoutId,seenEnd=false;
    this.running.set(key,{page,generation,source:null});
    const stillCurrent=()=>!this.disposed&&generation===this.generation&&this.grid._remoteVirtual===this&&filterSignature(this._capture())===this.signature;
    // Custom transport functions are not guaranteed abortable. Mark a timeout
    // but keep its slot occupied until it actually settles.
    timeoutId=g.win.setTimeout(()=>{if(stillCurrent()){this._invalidate('Remote virtual page read timed out. Retry after the transport has settled.');g._remoteUpdated()}},this.limits.requestTimeout+100);
    try{
      source=new g.kendo.data.DataSource(config);this.running.get(key).source=source;
      source.bind('requestEnd',e=>{if(e.type==='read'){raw=e.response;seenEnd=true}});
      source.bind('error',e=>{failed=new Error(String(statusError(e)));failed.kind=errorEmptyKind(e)});
      const result=source.read();
      Promise.resolve(result).then(()=>{
        if(!stillCurrent())return;
        if(failed)throw failed;
        if(!seenEnd)throw new Error('Remote virtual page did not receive a response.');
        const offset=fieldValue(raw,this.offsetField),take=fieldValue(raw,this.takeField),total=fieldValue(raw,this.totalField);
        if(!Number.isSafeInteger(offset)||offset!==expectedOffset||!Number.isSafeInteger(take)||take!==size)
          throw new Error('Remote virtual page offset/take echo does not match the requested range.');
        if(!Number.isSafeInteger(total)||total<0||total>this.limits.maxRows||Number(source.total())!==total)
          throw new Error('Remote virtual total is invalid or exceeds the configured safe scroll limit.');
        const rows=list(source.view()),expected=Math.max(0,Math.min(size,total-offset));
        if(rows.length!==expected)throw new Error('Remote virtual page returned a partial or extra row range.');
        const snapshot=this.snapshotField?fieldValue(raw,this.snapshotField):null;
        if(this.snapshotField&&(snapshot===null||snapshot===undefined||!['string','number'].includes(typeof snapshot)))throw new Error('Remote virtual response is missing its snapshot token.');
        if(this.total!==null&&(total!==this.total||!same(snapshot,this.snapshot)))throw new Error('Remote virtual dataset changed between pages; refresh to load a consistent window.');
        const ids=new Set();
        for(const row of rows){
          const id=fieldValue(row,this.idField);
          if(id==null||!['string','number'].includes(typeof id)||typeof id==='number'&&!Number.isFinite(id)||row?.isNew?.())
            throw new Error('Remote virtual row has no valid persistent ID.');
          const idKey=typeof id+':'+String(id);
          if(ids.has(idKey))throw new Error('Remote virtual page contains duplicate IDs.');
          ids.add(idKey);
        }
        for(const [other,entry] of this.cache)if(other!==page)for(const id of ids)if(entry.ids.has(id))throw new Error('Remote virtual pages overlap by ID; verify stable server ordering and offsets.');
        this.total=total;this.snapshot=snapshot;
        this.cache.set(page,{rows,ids});
        const keep=new Set(this._wanted());
        while(this.cache.size>this.limits.cachePages){let victim=[...this.cache.keys()].find(p=>!keep.has(p));if(victim===undefined)victim=this.cache.keys().next().value;this.cache.delete(victim)}
      }).catch(error=>{if(stillCurrent())this._invalidate(statusError(failed??error),failed?.kind??errorEmptyKind(error))}).finally(()=>{
        g.win.clearTimeout(timeoutId);source?.unbind();this.running.delete(key);
        if(!g._destroyed&&g._remoteVirtual){g._remoteUpdated();g._remoteVirtual._schedule()}
      });
    }catch(error){
      g.win.clearTimeout(timeoutId);source?.unbind();this.running.delete(key);
      if(stillCurrent())this._invalidate(statusError(error),errorEmptyKind(error));
      if(!this.disposed)g.win.setTimeout(()=>{if(this.grid._remoteVirtual===this)g._remoteUpdated()},0);
    }
  }
  jump(index){
    if(this.disposed||this.invalid||this.error||this.total===null||!Number.isSafeInteger(index)||index<0||index>=this.total)return false;
    this.desiredIndex=index;this.grid._remoteUpdated();return true;
  }
  state(){
    return {enabled:true,active:this.active,total:this.total,pageSize:this.size,page:Math.floor(this.firstVisible/(this.size||1))+1,
      firstIndex:this.firstVisible,start:this.range?.start??null,end:this.range?.end??null,
      cachedPages:this.cache.size,cachedRows:[...this.cache.values()].reduce((n,p)=>n+p.rows.length,0),inFlight:this.running.size,
      generation:this.generation,error:this.invalid??this.error};
  }
  dispose(){this.disposed=true;this.generation++;this.cache.clear();this.pendingFocus=null;}
}

const GroupedRemoteWindow=createGroupedWindowClass(RemoteRowWindow);

export class Grid {
  constructor(element, options={}, runtime={}){
    this.$=runtime.$??globalThis.jQuery;
    this.kendo=runtime.kendo??globalThis.kendo;
    if(!this.$||!this.kendo?.data?.DataSource)throw new Error('Load jQuery and Kendo UI Core DataSource before creating Xóm Grid.');
    this.node=nodeOf(element,this.$);
    if(!this.node?.ownerDocument)throw new TypeError('A valid grid element is required.');
    this.doc=this.node.ownerDocument;this.win=this.doc.defaultView??globalThis;
    this.element=this.$(this.node);this.wrapper=this.element;
    this.id=uid();this.events=new Map();this.listeners=[];
    this.selected=new Map();this.expanded=new Set();this.collapsedGroups=new Set();this.models=new Map();
    this.options={autoBind:true,scrollable:true,sortable:false,filterable:false,pageable:false,groupable:false,resizable:false,reorderable:false,selectable:false,editable:false,navigatable:false,...options};
    this.msg={...defaultMessages,...this.options.messages};
    this._initial={className:this.node.className,style:this.node.getAttribute('style'),role:this.node.getAttribute('role'),label:this.node.getAttribute('aria-label'),busy:this.node.getAttribute('aria-busy'),html:Array.from(this.node.childNodes)};
    this._sourceInput=this.options.dataSource??[];this._remoteTransportSlots=new Map();
    this._columnsSpecified=Array.isArray(this.options.columns)&&this.options.columns.length>0;
    this.columns=flattenColumns(this.options.columns??[]);
    this._sizing=new GridSizer(this,this.options.gridState);
    this._hold=0;this._pendingRefresh=false;this._destroyed=false;this._busyCount=0;this._edit=null;this._error=null;this._searchTimer=null;this._rowFilterDebounce=new RowFilterDebounce(this);
    this._setStyle();this._mount();this._attachSource(this._sourceInput,this.options.gridState);
    if(this.options.autoBind!==false)this._readInitial();else this.refresh();
  }
  _setStyle(){
    this.node.classList.add('xom-grid');this.node.setAttribute('role','region');this.node.setAttribute('aria-label',this.options.ariaLabel??'Data grid');
    if(this.options.height!=null)this.node.style.height=typeof this.options.height==='number'?`${this.options.height}px`:String(this.options.height);
    if(this.options.width!=null)this.node.style.width=typeof this.options.width==='number'?`${this.options.width}px`:String(this.options.width);
    this.node.classList.toggle('xom-grid-compact',this.options.size==='small');
  }
  _listen(n,name,handler,options){n.addEventListener(name,handler,options);this.listeners.push(()=>n.removeEventListener(name,handler,options))}
  bind(name,fn){if(typeof fn==='function'){const f=this.events.get(name)??[];f.push(fn);this.events.set(name,f)}return this}
  one(name,fn){const wrapper=e=>{this.unbind(name,wrapper);return fn.call(this,e)};return this.bind(name,wrapper)}
  unbind(name,fn){if(name==null)this.events.clear();else if(fn)this.events.set(name,(this.events.get(name)??[]).filter(x=>x!==fn));else this.events.delete(name);return this}
  trigger(name,data={}){return this._emit(name,data)}
  _emit(name,detail={}){
    let prevented=false;
    const event={...detail,sender:this,preventDefault(){prevented=true},isDefaultPrevented(){return prevented}};
    if(typeof this.options[name]==='function')this.options[name].call(this,event);
    for(const fn of [...(this.events.get(name)??[])])fn.call(this,event);
    return prevented;
  }
  _mount(){
    const d=this.doc;
    this.node.replaceChildren();
    this.toolbarNode=el(d,'div','xom-grid-toolbar',undefined,{role:'toolbar','aria-label':'Grid actions'});
    this.groupNode=el(d,'div','xom-grid-groupbar',undefined,{'aria-label':'Grouping'});
    this.statusNode=el(d,'div','xom-grid-status',undefined,{role:'status','aria-live':'polite'});
    this.statusNode.hidden=true;
    this.contentNode=el(d,'div','xom-grid-content',undefined,{tabindex:this.options.navigatable?'0':'-1'});
    this.tableNode=el(d,'table','xom-grid-table',undefined,{role:'grid','aria-label':this.options.ariaLabel??'Data grid'});
    this.colgroup=el(d,'colgroup');this.theadNode=el(d,'thead');this.tbodyNode=el(d,'tbody');this.tfootNode=el(d,'tfoot');
    this.tableNode.append(this.colgroup,this.theadNode,this.tbodyNode,this.tfootNode);this.contentNode.append(this.tableNode);
    this.pagerNode=el(d,'nav','xom-grid-pager',undefined,{'aria-label':'Pagination'});
    this.node.append(this.toolbarNode,this.groupNode,this.statusNode,this.contentNode,this.pagerNode);
    this.table=this.$(this.tableNode);this.thead=this.$(this.theadNode);this.tbody=this.$(this.tbodyNode);this.content=this.$(this.contentNode);this.pager=this.$(this.pagerNode);this.toolbar=this.$(this.toolbarNode);
    this.toolbarNode.hidden=!this.options.toolbar;this.groupNode.hidden=!this.options.groupable;this.pagerNode.hidden=!this.options.pageable;
    this.contentNode.classList.toggle('xom-grid-scroll-off',this.options.scrollable===false);
    this._listen(this.node,'click',e=>this._onClick(e));
    this._listen(this.node,'dblclick',e=>this._onDoubleClick(e));
    this._listen(this.node,'keydown',e=>this._onKey(e));
    this._listen(this.node,'change',e=>this._onChange(e));
    this._listen(this.node,'input',e=>this._onInput(e));
    this._listen(this.node,'compositionstart',e=>this._onCompositionStart(e));
    this._listen(this.node,'compositionend',e=>this._onCompositionEnd(e));
    this._listen(this.node,'dragstart',e=>this._dragStart(e));
    this._listen(this.node,'dragover',e=>this._dragOver(e));
    this._listen(this.node,'drop',e=>this._drop(e));
    this._listen(this.node,'dragend',()=>this._dragCleanup());
    this._listen(this.node,'pointerdown',e=>this._resizeStart(e));
    this._listen(this.contentNode,'scroll',()=>this._onScroll(),{passive:true});
    this._listen(this.doc,'pointerdown',e=>{if(this._remoteVirtual&&!this.node.contains(e.target)){this._remoteVirtual.pendingFocus=null;this._remoteVirtual.pendingGroupFocus=null}if(this.popup&&!this.popup.contains(e.target)&&!this.popupAnchor?.contains(e.target)&&!ownsFilterPopup(this,e.target,'menu'))this._closePopup()});
    this._listen(this.doc,'focusin',e=>{if(this._remoteVirtual&&!this.node.contains(e.target)){this._remoteVirtual.pendingFocus=null;this._remoteVirtual.pendingGroupFocus=null}if(this.popup&&!this.popup.contains(e.target)&&!this.popupAnchor?.contains(e.target)&&!ownsFilterPopup(this,e.target,'menu'))this._closePopup()});
    this._listen(this.doc,'keydown',e=>{if(this.popup&&e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();if(this._popupChild)this._backColumnMenu();else this._closePopup(true)}});
    const closeOnAnchorScroll=e=>{if(!this.popup)return;const t=e.target;if(t===this.win||t===this.doc||t===this.doc.scrollingElement||t?.contains?.(this.popupAnchor))this._closePopup()};
    this._listen(this.doc,'scroll',closeOnAnchorScroll,{capture:true,passive:true});
    this._listen(this.win,'scroll',closeOnAnchorScroll,{passive:true});
    this._listen(this.win,'resize',()=>{if(this.popup)this._layoutColumnMenu();this.resize()});
    if(this.win.visualViewport){this._listen(this.win.visualViewport,'resize',()=>this._layoutColumnMenu(),{passive:true});this._listen(this.win.visualViewport,'scroll',()=>this._layoutColumnMenu(),{passive:true})}
    if(this.win.ResizeObserver){this.resizeObserver=new this.win.ResizeObserver(()=>{this.resize()});this.resizeObserver.observe(this.contentNode)}
  }
  _attachSource(input,state=null){
    this._rowFilterDebounce.cancelAll();this._cancelSearchTimer();this._searchComposition=null;
    this._remoteVirtual?.dispose();this._remoteVirtual=null;
    if(this.dataSource&&this._dsHandlers)for(const [name,handler] of Object.entries(this._dsHandlers))this.dataSource.unbind(name,handler);
    this._ownedSource=!isDataSource(input);
    this._reportGuard=null;this._reportReadPending=false;this._reportTotalsStale=false;this._reportInvalid=null;this._reportRequest=null;this._reportQueryScope=null;
    if(isDataSource(input))this.dataSource=input;
    else{
      let cfg=Array.isArray(input)?{data:input}:{...(input??{})};
      const p=configObject(this.options.pageable);
      const v=configObject(configObject(this.options.scrollable).virtual);
      if(v.remote===true&&cfg.pageSize==null)cfg.pageSize=v.pageSize??p.pageSize??100;
      else if(this.options.pageable&&cfg.pageSize==null)cfg.pageSize=p.pageSize??20;
      if(cfg.group&&!cfg.groupPaging&&v.remote!==true)cfg.group=descriptorArray(cfg.group).map(g=>typeof g==='string'?{field:g,aggregates:columnGroupAggregates(this.columns,[],[])}:{...g,aggregates:columnGroupAggregates(this.columns,[],g.aggregates)});
      if(v.remote!==true)this._reportGuard=reportReaderGuard(cfg);
      this.dataSource=new this.kendo.data.DataSource(cfg);
      if(this._reportGuard)this._reportGuard.source=this.dataSource;
    }
    this._emptyReadPending=false;this._emptyReadFailure=null;
    this._emptyReadResolved=!(this.dataSource.options?.transport?.read||this.dataSource.isRemoteTransport?.())||!!this.dataSource.view?.()?.length;
    this._filterBase=this.dataSource.filter?.()??null;this._searchDescriptor=null;this._searchValue='';this._filterSnapshot=filterSignature(this._filterBase);
    if(state?.searchDescriptor&&typeof state.searchValue==='string'){this._filterBase=state.baseFilter??null;this._searchValue=state.searchValue;this._searchDescriptor=state.searchDescriptor}
    this._configureRemoteVirtual(state);
    this._dsHandlers={
      change:e=>{if(this._remoteVirtual){this._remoteVirtual.notePrimaryChange?.(e);if(e?.action&&['add','remove','itemchange','sync'].includes(e.action))this._remoteVirtual._invalidate('Remote virtual rows changed outside the read-only window. Refresh after external writes.');this._remoteVirtual.observe({activate:true,externalPage:true});this.refresh();return}if(!this._emptyReadPending||!e?.action){this._emptyReadPending=false;this._emptyReadResolved=true;this._emptyReadFailure=null}this._reportOnChange(e);this._busyCount=0;this._status();if(this._hold){this._pendingRefresh=true;return}if(this._edit&&e?.action==='itemchange'){this._pendingRefresh=true;return}this.refresh()},
      requestStart:e=>{if(this._remoteVirtual){if(e.type==='read'){const rv=this._remoteVirtual;if(rv.grouped&&!rv.invalid&&rv.hasPendingChanges()){e.preventDefault?.();rv._invalidate('Grouped virtual: pending external changes are incompatible with read-only virtualization. Save or cancel them before querying.')}else{rv.notePrimaryReadStart?.();rv.observe({activate:true,externalPage:true})}this.refresh()}this._emit('requestStart',e);return}if(e?.isDefaultPrevented?.())return;this._busyCount++;this._requestType=e.type;this._failedOperation=null;this._error=null;if(e.type==='read'){this._emptyReadPending=true;this._emptyReadFailure=null;this._refreshEmptyWhenNoRows()}this._reportOnStart(e);this._status();this._emit('requestStart',e)},
      requestEnd:e=>{if(this._remoteVirtual){if(e.type==='read')this._remoteVirtual.notePrimaryReadEnd?.();this._emit('requestEnd',e);return}this._reportOnEnd(e);this._busyCount=Math.max(0,this._busyCount-1);this._status();this._emit('requestEnd',e)},
      error:e=>{if(this._remoteVirtual){this._remoteVirtual.notePrimaryReadError?.();this._emit('error',{...e,primarySource:true});return}this._busyCount=0;this._failedOperation=this._requestType==='read'?'read':'sync';this._error=String(statusError(e));if(this._emptyReadPending||this._requestType==='read'){this._emptyReadPending=false;this._emptyReadFailure=errorEmptyKind(e);this._refreshEmptyWhenNoRows()}this._reportOnError(e);this._status();this._emit('error',e)},
      sync:e=>{if(this._remoteVirtual){this._remoteVirtual._invalidate('Remote virtual rows are read-only. Refresh after external writes.');this._remoteUpdated();return}this._error=null;this._failedOperation=null;this._status();this._emit('sync',e)}
    };
    for(const [name,handler] of Object.entries(this._dsHandlers))this.dataSource.bind(name,handler);
  }
  _configureRemoteVirtual(state=null){
    const cfg=configObject(configObject(this.options.scrollable).virtual);
    this._remoteVirtual?.dispose();this._remoteVirtual=null;
    if(this._failedOperation==='virtual'){this._failedOperation=null;this._error=null}
    this._busyCount=0;
    if(cfg.remote!==true)return;
    this._remoteVirtual=cfg.grouped===true?new GroupedRemoteWindow(this,cfg):new RemoteRowWindow(this,cfg);
    this._remoteVirtual.initialIndex=Number.isSafeInteger(state?.virtualIndex)?Math.max(0,state.virtualIndex):null;
    if(this._remoteVirtual.grouped)this._remoteVirtual.initialExpanded=state?.virtualExpansion;
  }
  _nativeGroupPagingUnsupported(){
    if(this._remoteVirtual||!this.dataSource?.options?.groupPaging)return false;
    this._reportInvalid='Native DataSource groupPaging is not supported by ordinary Xóm Grid. Use server record paging or the separate grouped virtual mode.';
    this._error=this._reportInvalid;this._failedOperation=null;this._clearReportView();this._status();return true;
  }
  _reportOnStart(e){
    if(e.type!=='read')return;
    if(this._nativeGroupPagingUnsupported()){e.preventDefault?.();this._busyCount=0;this._emptyReadPending=false;return}
    const scope=reportScope(this.dataSource);
    if(!scope.configured)return;
    const query=reportQuery(this.dataSource),{page,size,...descriptors}=query,signature=filterSignature(descriptors);
    if(this._reportQueryScope!==null&&this._reportQueryScope!==signature)this.collapsedGroups.clear();
    this._reportQueryScope=signature;
    this._reportInvalid=null;this._reportReadPending=true;this._reportRequest={query,signature:reportSignature(this.dataSource)};
    // The old page/traditional total is no longer current as query state changes.
    this._clearReportView();
  }
  _reportOnEnd(e){
    if(e.type!=='read'||!this._reportReadPending||!this._reportRequest)return;
    const ds=this.dataSource,{query,signature}=this._reportRequest;
    const stale=signature!==reportSignature(ds)?'Server report response belongs to a superseded query.':null;
    if(this._reportGuard){this._reportGuard.mark(e.response,query,stale);return}
    // Shared DataSources retain their identity and reader callbacks. For simple
    // schemas validate raw payload now, without calling user parsers twice.
    const schema=ds.options?.schema??{};
    if(stale)this._reportInvalid=stale;
    else if(!['parse','errors','data','groups','total','aggregates'].some(k=>typeof schema[k]==='function'))try{
      if(e.response!=null)validateReportPayload(e.response,ds,query);
    }catch(err){this._reportInvalid=String(err.message??err)}
    if(this._reportInvalid){this._error=this._reportInvalid;this._failedOperation='read';this._clearReportView()}
  }
  _reportOnChange(e){
    if(this._nativeGroupPagingUnsupported())return;
    if(!this._reportReadPending){
      if(reportScope(this.dataSource).active&&['add','remove','itemchange','sync'].includes(e?.action))this._reportTotalsStale=true;
      return;
    }
    this._reportReadPending=false;this._reportRequest=null;
    // Most malformed responses are rejected by the owned reader before Core
    // creates models. Validate the processed report as a defense in depth.
    if(!this._reportInvalid)try{validateReportView(this.dataSource)}catch(error){this._reportInvalid=String(error.message??error)}
    if(this._reportInvalid){this._error=this._reportInvalid;this._failedOperation='read';this._clearReportView();this._emit('error',{errorThrown:this._reportInvalid})}
    else this._reportTotalsStale=false;
  }
  _reportOnError(e){
    if(!this._reportReadPending)return;
    this._reportReadPending=false;this._reportRequest=null;this._reportInvalid=String(statusError(e));this._clearReportView();
  }
  _clearReportView(){
    for(const n of this.tbodyNode.querySelectorAll('.xom-grid-detail-content'))try{this.kendo.destroy?.(n)}catch{}
    this.tbodyNode.replaceChildren();this.tfootNode.replaceChildren();this.pagerNode.replaceChildren();
    this.models.clear();this._allRows=[];this._virtualRange=null;
    this.tableNode.setAttribute('aria-rowcount','-1');
    this._appendEmptyRow(this._reportInvalid?(this._emptyReadFailure??'error'):'loading');
    this._updateSelection();
  }
  _readInitial(){
    const rv=this._remoteVirtual;
    if(!rv&&this._nativeGroupPagingUnsupported())return;
    if(rv){
      rv.observe({activate:true,force:true,preferredIndex:rv.initialIndex});rv.initialIndex=null;
      this.refresh();if(rv.invalid||rv.error)return;
    }
    let p;
    try{p=this.dataSource.fetch()}catch(e){this._error=statusError(e);this._failedOperation='read';if(!rv){this._emptyReadPending=false;this._emptyReadFailure=errorEmptyKind(e);this._refreshEmptyWhenNoRows()}this._status();return}
    // Kendo Deferred may reject; avoid unhandled rejection.
    if(p?.fail)p.fail(()=>{});else if(p?.catch)p.catch(()=>{});
    // Existing preloaded source may not emit change on fetch with empty view.
    if(!this.tableNode.childElementCount||!this.theadNode.childElementCount)this.refresh();
  }
  _status(){
    if(this._destroyed)return;
    this.node.setAttribute('aria-busy',(this._busyCount||this._reportReadPending||this._emptyReadPending)?'true':'false');
    this.statusNode.replaceChildren();this.statusNode.hidden=!this._error&&(!(this._busyCount||this._reportReadPending||this._emptyReadPending)||this._remoteVirtual?.total!=null);
    this.statusNode.classList.toggle('xom-grid-error',!!this._error);
    this.statusNode.append(createIcon(this._error?'alert-circle':'loader',{document:this.doc,size:15,className:this._error?'xom-grid-status-icon':'xom-grid-status-icon xom-grid-spinner'}),this.doc.createTextNode(this._error||this.msg.loading));
    if(this._error){
      if(this._failedOperation==='read'||this._failedOperation==='sync'||this._failedOperation==='virtual'&&!this._remoteVirtual?.invalid)this.statusNode.append(this._button(this.msg.retry,'retry'));
      if(this._failedOperation==='sync'&&this.dataSource.hasChanges?.())this.statusNode.append(this._button(this.msg.cancelChanges,'cancelAll'));
      this.statusNode.append(this._button(this.msg.dismiss,'dismissError'));
    }
  }
  _button(label,action,attrs={},iconSpec){
    const button=el(this.doc,'button','xom-grid-btn',label,{type:'button','data-action':action,...attrs});
    return decorateIconButton(button,iconSpec===undefined?buttonIconFor(action,attrs):iconSpec);
  }
  _visible(){const columns=this.columns.filter(c=>!c.hidden);return [...columns.filter(c=>c.locked||c.sticky),...columns.filter(c=>!c.locked&&!c.sticky)]}
  _column(ref){
    if(typeof ref==='number')return this.columns[ref];
    if(typeof ref==='string')return this.columns.find(c=>c.field===ref||c._key===ref);
    if(ref?._key)return this.columns.find(c=>c._key===ref._key);
    return this.columns.includes(ref)?ref:undefined;
  }
  _fieldType(field){
    const fields=this.dataSource.options?.schema?.model?.fields??this.dataSource.reader?.model?.fields??{};
    let f=fields[field];if(typeof f==='string')f={type:f};
    if(f?.type&&operators[f.type])return f.type;
    const c=this.columns.find(x=>x.field===field);if(c?.type&&operators[c.type])return c.type;
    const sample=flattenView(this.dataSource.view(),this._groups().length>0).map(r=>fieldValue(r,field)).find(v=>v!=null);
    return sample instanceof Date?'date':typeof sample==='number'?'number':typeof sample==='boolean'?'boolean':'string';
  }
  _fieldConfig(field){const fields=this.dataSource.options?.schema?.model?.fields??this.dataSource.reader?.model?.fields??{};let f=fields[field];return typeof f==='string'?{type:f}:f??{}}
  _groups(){return descriptorArray(this.dataSource.group?.())}
  _sorts(){return descriptorArray(this.dataSource.sort?.())}
  _rowId(model){
    const idField=this.dataSource.reader?.model?.idField??this.dataSource.options?.schema?.model?.id??'id';
    const id=fieldValue(model,idField);
    const isNew=typeof model?.isNew==='function'&&model.isNew();
    if(this.options.persistSelection&&id!==null&&id!==undefined&&!isNew)return `id:${typeof id}:${String(id)}`;
    if(model?.uid!=null)return `uid:${model.uid}`;
    if(!this._modelKeys)this._modelKeys=new WeakMap();
    if(model&&typeof model==='object'){if(!this._modelKeys.has(model))this._modelKeys.set(model,uid());return this._modelKeys.get(model)}
    return `value:${typeof model}:${String(model)}`;
  }
  _keyValue(model){const idField=this.dataSource.reader?.model?.idField??this.dataSource.options?.schema?.model?.id??'id';return fieldValue(model,idField)??model?.uid??null}
  _selectionMode(){
    const s=this.options.selectable;
    const check=this.columns.some(c=>c.selectable);
    const v=typeof s==='string'?s.toLowerCase():typeof s==='object'?String(s.mode??'row').toLowerCase():s===true?'row':'';
    return {enabled:!!s||check,cell:v.includes('cell'),multiple:v.includes('multiple')||check};
  }
  _inferColumns(){
    if(this._columnsSpecified||this.columns.length)return;
    const rows=this._remoteVirtual?[...this._remoteVirtual.cache.values()].flatMap(x=>x.rows):flattenView(this.dataSource.view(),this._groups().length>0);
    const fields=this.dataSource.options?.schema?.model?.fields;
    const keys=fields?Object.keys(fields):Object.keys(rows[0]?.toJSON?.()??rows[0]??{});
    this.columns=flattenColumns(keys.filter(k=>!['uid','dirty','dirtyFields','_events'].includes(k)&&!k.startsWith('_')).map(field=>({field})));
  }
  _virtual(){
    if(this._remoteVirtual)return null;
    const v=configObject(this.options.scrollable).virtual;
    // Windowing only homogeneous loaded rows; group/detail/edit modes have variable height.
    if(!v||v==='columns'||this._groups().length||this.options.detailTemplate||this.options.detailInit||this.options.editable||!this.options.height)return null;
    const c=configObject(v);const rowHeight=Math.max(24,Number(c.rowHeight??configObject(this.options.scrollable).rowHeight??36)||36);
    return {rowHeight,overscan:Math.max(3,Math.min(100,Number(c.overscan??8)||8))};
  }
  refresh(){
    if(this._destroyed)return;
    if(this._hold||this._rowFilterDebounce.busyComposition()||this._searchComposition?.isConnected){this._pendingRefresh=true;return}
    if(this._emit('dataBinding',{}))return;
    if(this._edit){this._pendingRefresh=true;return}
    this._pendingRefresh=false;
    if(!this._remoteVirtual){
      if(this._nativeGroupPagingUnsupported())return;
      if(this._reportReadPending||this._reportInvalid){this._clearReportView();this._status();return}
    }
    const focused=this.doc.activeElement;const focusKey=focused?.closest?.('[data-row-key]')?.dataset.rowKey;
    const focusCol=focused?.closest?.('[data-col-key]')?.dataset.colKey;
    const filterFocus=this.theadNode.contains(focused)&&focused?.dataset?.filterRow;
    const caret=filterFocus&&typeof focused.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd,focused.selectionDirection]:null;
    this._rowFilterDebounce.pauseRender();
    this._baseFilter();this._inferColumns();this._closePopup();
    this._renderToolbar();this._renderGroupBar();this._renderHead();this._renderBody();this._renderFoot();this._renderPager();this._status();this._applySticky();
    if(focusKey&&focusCol&&this.options.navigatable)this._focusCell(focusKey,focusCol,false);
    if(filterFocus){const inp=Array.from(this.theadNode.querySelectorAll('[data-filter-row]')).find(n=>n.dataset.filterRow===filterFocus);if(inp){inp.focus({preventScroll:true});if(caret!==null&&inp.setSelectionRange)try{inp.setSelectionRange(...caret)}catch{}}}
    this._emit('dataBound',{});
  }
  _renderToolbar(){
    const toolbar=this.options.toolbar;if(!toolbar){this.toolbarNode.hidden=true;return}
    this.toolbarNode.hidden=false;
    const d=this.doc;const searchValue=this._searchValue??'';
    const active=this.doc.activeElement,focus=this.toolbarNode.contains(active)&&active?.dataset?.role==='grid-search', oldCaret=focus?[active.selectionStart,active.selectionEnd,active.selectionDirection]:null;
    this.toolbarNode.replaceChildren();
    if(typeof toolbar==='function'){putTemplate(d,this.toolbarNode,toolbar,this,this.options.allowUnsafeHtml);return}
    if(typeof toolbar==='string'&&toolbar.includes('<')){putTemplate(d,this.toolbarNode,toolbar,this,this.options.allowUnsafeHtml);return}
    for(const item of list(toolbar)){
      const t=typeof item==='string'?{name:item}:item;if(!t)continue;
      if(t.template){const n=el(d,'span','xom-grid-toolbar-custom');putTemplate(d,n,t.template,this,this.options.allowUnsafeHtml);this.toolbarNode.append(n);continue}
      const name=t.name??'custom';
      if(this._remoteVirtual&&['create','save','cancel'].includes(name))continue;
      if(name==='search'){
        const wrap=el(d,'label','xom-grid-search');const input=el(d,'input','xom-grid-input',undefined,{type:'search',placeholder:t.text??this.msg.search,'aria-label':t.text??this.msg.search,'data-role':'grid-search'});input.value=searchValue;searchAdornment(d,wrap,input);this.toolbarNode.append(wrap);
        if(focus){input.focus({preventScroll:true});if(oldCaret!=null)try{input.setSelectionRange(...oldCaret)}catch{}}
        continue;
      }
      const labels={create:this.msg.create,save:this.msg.save,cancel:this.msg.cancelChanges,excel:this.msg.excel,pdf:this.msg.pdf,csv:this.msg.csv};
      const customIcon=commandIcon(t),baseIcon=buttonIconFor('toolbar:'+name,{});
      const b=this._button(t.text??labels[name]??name,'toolbar:'+name,{},customIcon===undefined&&t.iconOnly===true&&typeof baseIcon==='string'?{name:baseIcon,only:true}:customIcon);
      if(name==='create'||name==='save')b.classList.add('xom-grid-primary');
      b._xomCommand=t;
      if(t.iconClass)b.classList.add(...safeClass(t.iconClass));
      this.toolbarNode.append(b);
    }
  }
  _renderGroupBar(){
    this.groupNode.hidden=!this.options.groupable||!!this._remoteVirtual&&!this._remoteVirtual.grouped;if(!this.options.groupable)return;
    this.groupNode.replaceChildren();
    const groups=this._groups();
    if(!groups.length){const hint=el(this.doc,'span','xom-grid-group-hint',this.msg.groupHint);hint.prepend(createIcon('group',{document:this.doc,size:16}));this.groupNode.append(hint)}
    else for(const [i,g] of groups.entries()){
      const c=this.columns.find(x=>x.field===g.field);
      const chip=el(this.doc,'span','xom-grid-group-chip');chip.append(this._button(c?.title??g.field,'groupSort',{'data-group-index':i,'aria-label':(c?.title??g.field)+': '+(g.dir==='desc'?this.msg.sortDesc:this.msg.sortAsc)},{name:g.dir==='desc'?'arrow-down':'arrow-up',trailing:true}),this._button('','ungroup',{'data-group-index':i,'aria-label':this.msg.ungroup+': '+g.field}));this.groupNode.append(chip);
    }
  }
  _renderHead(){
    this._sizing.cancel();
    this._rowFilterDebounce.pauseRender();
    const d=this.doc, cols=this._visible(), sorts=this._sorts(), filter=this._baseFilter();
    destroyFilterControls(this,'row');this.theadNode.replaceChildren();this.colgroup.replaceChildren();
    const details=!!(this.options.detailTemplate||this.options.detailInit);
    if(details){const col=el(d,'col');col.style.width='44px';this.colgroup.append(col)}
    for(const c of cols){const col=el(d,'col',undefined,undefined,{'data-col-key':c._key});const w=widthPx(c.width);if(w)col.style.width=w+'px';else if(typeof c.width==='string'&&/^\d+(?:\.\d+)?%$/.test(c.width))col.style.width=c.width;this.colgroup.append(col)}
    const header=el(d,'tr','xom-grid-header-row',undefined,{role:'row'});
    if(details)header.append(el(d,'th','xom-grid-detail-col',this.msg.details,{scope:'col','aria-label':this.msg.details}));
    for(const [i,c] of cols.entries()){
      const th=el(d,'th','xom-grid-header-cell',undefined,{scope:'col',role:'columnheader','data-col-key':c._key,'aria-colindex':i+1+(details?1:0)});
      const dir=sorts.find(s=>s.field===c.field)?.dir;const sortIndex=sorts.findIndex(s=>s.field===c.field);
      if(c.field&&this.options.sortable&&c.sortable!==false)fitAttr(th,'aria-sort',dir==='asc'?'ascending':dir==='desc'?'descending':'none');
      if(this.options.reorderable&&c.reorderable!==false||this.options.groupable&&c.field&&c.groupable!==false)th.draggable=true;
      assignAttrs(th,c.headerAttributes,c);
      const top=el(d,'div','xom-grid-header-inner');
      if(c.selectable){
        const check=el(d,'input','xom-grid-check',undefined,{type:'checkbox','data-action':'selectAll','aria-label':this._remoteVirtual?'Select loaded visible rows':this.msg.selectAll});top.append(check)
      }else{
        const label=this.options.sortable&&c.field&&c.sortable!==false?this._button('', 'sort',{'data-col-key':c._key}):el(d,'span','xom-grid-header-label');
        label.classList.add('xom-grid-heading');
        const labelText=el(d,'span','xom-grid-heading-label');
        if(c.headerTemplate)putTemplate(d,labelText,c.headerTemplate,c,this.options.allowUnsafeHtml);else labelText.textContent=c.title??c.field??'';
        label.append(labelText);
        if(dir){label.append(createIcon(dir==='asc'?'arrow-up':'arrow-down',{document:d,size:14,className:'xom-grid-sort-indicator'}));if(sorts.length>1)label.append(el(d,'sup','xom-grid-sort-order',sortIndex+1))}
        top.append(label);
        const mode=configObject(this.options.filterable).mode??'menu';
        const canFilter=this.options.filterable&&c.field&&c.filterable!==false&&mode.includes('menu');
        if(canFilter||this.options.columnMenu){
          const activeFilter=containsField(filter,c.field);
          const b=this._button('','columnMenu',{'data-col-key':c._key,'aria-label':(canFilter?this.msg.Filter:this.msg.columns)+': '+(c.title??c.field??''),'aria-haspopup':'dialog','aria-expanded':'false'},{name:activeFilter||!this.options.columnMenu?'filter':'more-vertical',only:true});
          b.classList.add('xom-grid-menu-button');if(activeFilter)b.classList.add('xom-grid-filter-active');top.append(b);
        }
      }
      th.append(top);
      if(this._sizing.columnHandles()&&c.resizable!==false)th.append(this._sizing.makeColumnHandle(c));
      header.append(th);
    }
    const depth=Math.max(0,...cols.map(c=>c._groupPath?.length??0));
    if(!depth)this.theadNode.append(header);
    else {
      const leaves=Array.from(header.children),offset=details?1:0;
      const samePrefix=(a,b,l)=>a?._groupNodes?.slice(0,l+1).map(x=>x._groupKey).join('\0')===b?._groupNodes?.slice(0,l+1).map(x=>x._groupKey).join('\0')&&!!(a.locked||a.sticky)===!!(b.locked||b.sticky);
      for(let level=0;level<=depth;level++){
        const row=el(d,'tr','xom-grid-header-row xom-grid-multi-header',undefined,{role:'row'});
        if(level===0&&details){leaves[0].rowSpan=depth+1;row.append(leaves[0])}
        for(let i=0;i<cols.length;){
          const c=cols[i],path=c._groupPath??[];
          if(path.length<level){i++;continue}
          if(path.length===level){const th=leaves[i+offset];th.rowSpan=depth-level+1;row.append(th);i++;continue}
          let end=i+1;while(end<cols.length&&(cols[end]._groupPath?.length??0)>level&&samePrefix(c,cols[end],level))end++;
          row.append(el(d,'th','xom-grid-group-heading',path[level],{scope:'colgroup',colspan:end-i}));i=end;
        }
        this.theadNode.append(row);
      }
    }
    if(this.options.filterable&&String(configObject(this.options.filterable).mode??'menu').includes('row')){
      const row=el(d,'tr','xom-grid-filter-row'),pending=[];
      if(details)row.append(el(d,'td'));
      for(const c of cols){
        const td=el(d,'td','xom-grid-filter-cell',undefined,{'data-col-key':c._key});
        if(c.field&&c.filterable!==false&&configObject(c.filterable).cell?.enabled!==false){
          const type=this._fieldType(c.field), input=this._filterInput(type);
          const existing=fieldFilters(filter,c.field)[0];
          input.dataset.filterRow=c._key;input.setAttribute('aria-label',this.msg.Filter+': '+(c.title??c.field));input.value=this._inputFilterValue(existing?.value,type);if(type==='date')input._xomDateValue=existing?.value;
          const wrap=el(d,'div','xom-grid-filter-row-input');
          let op;const cellCfg=configObject(c.filterable).cell??{}, opCfg=configObject(configObject(this.options.filterable).operators)[type]??configObject(configObject(c.filterable).operators)[type];
          if(cellCfg.showOperators!==false&&(cellCfg.showOperators||opCfg)){
            op=el(d,'select','xom-grid-input xom-grid-row-operator',undefined,{'data-filter-operator':c._key,'aria-label':'Operator: '+(c.title??c.field)});
            for(const [value,label] of this._filterOperators(type,c))op.append(el(d,'option',undefined,label,{value}));
            op.value=existing?.operator??cellCfg.operator??(type==='string'?'contains':'eq');if(!op.value)op.value=op.options[0]?.value;wrap.append(op);
            input.disabled=noValueOperators.has(op.value);
          }
          wrap.append(input,this._button('','clearFilter',{'data-col-key':c._key,'aria-label':this.msg.clear+' '+(c.title??c.field)}));td.append(wrap);pending.push({input,c,type,op});
        }
        row.append(td);
      }
      this.theadNode.append(row);
      for(const {input,c,type,op} of pending){
        mountFilterControl(this,input,c,type,'row');
        if(op){const mounted=mountFilterSelect(this,op,c,'row',()=>this._onRowOperator(op));mounted?.widget.wrapper?.addClass('xom-grid-filter-operator')}
      }
    }
    this._rowFilterDebounce.resumeRender();
    this._sizing.applyColumnLayout(cols,details);
    this.tableNode.setAttribute('aria-colcount',String(cols.length+(details?1:0)));
  }
  _filterLabel(key,viText){return this.options.messages?.[key]??configObject(configObject(this.options.filterable).messages)[key]??(/^vi(?:-|$)/i.test(this.kendo.culture?.().name??'')?viText:this.msg[key]??key)}
  _filterOperators(type,c){
    const cfg=configObject(configObject(this.options.filterable).operators)[type]??configObject(configObject(c.filterable).operators)[type];
    if(cfg)return Object.entries(cfg);
    const items=operators[type]??operators.string;
    if(!/^vi(?:-|$)/i.test(this.kendo.culture?.().name??''))return items;
    return items.map(([id,label])=>[id,type==='date'?viDateOperators[id]??viOperators[id]??label:viOperators[id]??label]);
  }
  _filterInput(type){
    const d=this.doc;
    if(type==='boolean'){const s=el(d,'select','xom-grid-input');for(const [v,t] of [['',this._filterLabel('all','Tất cả')],['true',this._filterLabel('True','Có')],['false',this._filterLabel('False','Không')]])s.append(el(d,'option',undefined,t,{value:v}));return s}
    return el(d,'input','xom-grid-input',undefined,{type:type==='number'?'number':type==='date'?'date':'text',autocomplete:'off'});
  }
  _inputFilterValue(value,type){
    if(value==null)return '';
    if(type==='date')return dateInputValue(value instanceof Date?value:new Date(value));
    return String(value);
  }
  _parseFilterValue(value,type){
    if(type==='number')return parseNumeric(value);
    if(type==='date')return value instanceof Date?(Number.isNaN(+value)?null:new Date(value)):parseDateInput(value);
    if(type==='boolean')return value===true||value==='true';
    return value;
  }
  _format(value,c){
    if(value==null)return '';
    if(c?.values){const v=list(c.values).find(x=>same(x.value,value)||String(x.value)===String(value));if(v)return String(v.text??v.value)}
    if(c?.format){
      try{
        if(c.format.includes('{0'))return this.kendo.format(c.format,value);
        return this.kendo.toString(value,c.format);
      }catch{}
    }
    if(value instanceof Date){try{return this.kendo.toString(value,'d')}catch{return dateInputValue(value)}}
    if(typeof value==='object')return String(value.toJSON?.()??value);
    return String(value);
  }
  _groupTemplateData(g,field,countInfo){
    const aggs=g.aggregates??{},data={};
    for(const [name,value] of Object.entries(aggs))if(safeField(name)){
      data[name]=value&&typeof value==='object'?{...value,group:g}:value;
    }
    const values=safeField(field)?aggs[field]:undefined;
    return {...data,...values,field:g.field,value:g.value,hasSubgroups:!!g.hasSubgroups,items:g.items,group:g,aggregates:aggs,data,
      count:values?.count??(!countInfo.partial?countInfo.count:undefined),loadedCount:flattenView(g.items,!!g.hasSubgroups).length,countIsPartial:countInfo.partial};
  }
  _ordinaryEmptyKind(){
    if(this._reportInvalid||this._emptyReadFailure)return this._emptyReadFailure??'error';
    if(this._reportReadPending||this._emptyReadPending)return 'loading';
    if(!this._emptyReadResolved)return 'idle';
    if(Number(this.dataSource.total?.())>0)return 'unavailable';
    return hasActiveFilter(this.dataSource.filter?.())?'no-results':'empty';
  }
  _appendEmptyRow(kind,count=Math.max(1,this._visible().length+(this.options.detailTemplate||this.options.detailInit?1:0))){
    const noRecords=configObject(this.options.noRecords),empty=kind==='empty'||kind==='no-results';
    // noRecords:false only hides a confirmed empty result, never a failure
    // or pending/unknown response.
    if(empty&&this.options.noRecords===false)return;
    const row=el(this.doc,'tr','xom-grid-empty',undefined,{'data-xom-grid-empty-kind':kind});
    const cell=el(this.doc,'td',undefined,undefined,{colspan:count});
    const state=configObject(noRecords.states?.[kind]);
    const base=empty?noRecords:{};
    const template=state.template??base.template;
    if(empty&&template!==undefined){
      const value=typeof template==='function'?template({sender:this,kind}):template;
      // Legacy string noRecords was always plain text. A caller-authored
      // function may explicitly return a DOM node; strings are still text.
      if(typeof template==='function'&&value?.nodeType)cell.append(value);
      else cell.textContent=String(value??'');
    }else{
      const title=kind==='empty'?this.options.messages?.empty:kind==='no-results'?this.options.messages?.noResults:kind==='loading'?this.options.messages?.loading:undefined;
      cell.append(createEmptyState({locale:this.kendo.culture?.()?.name,...(typeof title==='string'?{title}:{}),...base,...state,kind,announce:!['error','loading','no-permission'].includes(kind)},this.doc));
    }
    row.append(cell);this.tbodyNode.append(row);
  }
  _refreshEmptyWhenNoRows(){
    if(this._remoteVirtual||this._edit||this._allRows?.length||!this.tbodyNode)return;
    for(const n of this.tbodyNode.querySelectorAll('.xom-grid-detail-content'))try{this.kendo.destroy?.(n)}catch{}
    this.tbodyNode.replaceChildren();this.tableNode.setAttribute('aria-rowcount','-1');
    this._appendEmptyRow(this._ordinaryEmptyKind());
  }
  _groupKey(path,g){let v=g.value instanceof Date?g.value.toISOString():g.value;return JSON.stringify([...path,[g.field,v]])}
  _renderBody(virtualOnly=false){
    this._sizing.cancel('row');
    if(this._remoteVirtual){this._renderRemoteBody();return}
    if(this._reportReadPending||this._reportInvalid){this._clearReportView();return}
    const d=this.doc, cols=this._visible(), groups=this._groups(), view=list(this.dataSource.view());
    const scrollTop=this.contentNode.scrollTop;
    for(const n of this.tbodyNode.querySelectorAll('.xom-grid-detail-content'))try{this.kendo.destroy?.(n)}catch{}
    this.tbodyNode.replaceChildren();this.models.clear();
    const all=flattenView(view,groups.length>0);this._allRows=all;
    // A selection without persistence is scoped to the loaded page/view.
    if(!this.options.persistSelection){
      const ids=new Set(all.map(m=>this._rowId(m)));
      for(const [id,s] of this.selected)if(!ids.has(s.rowKey??id))this.selected.delete(id);
    }
    const details=!!(this.options.detailTemplate||this.options.detailInit);
    const count=Math.max(1,cols.length+(details?1:0));
    if(!all.length){
      const kind=this._ordinaryEmptyKind();this._appendEmptyRow(kind,count);
      this.tableNode.setAttribute('aria-rowcount',kind==='empty'||kind==='no-results'?'0':'-1');this._updateSelection();return;
    }
    const virt=this._virtual();this.tableNode.classList.remove('xom-grid-remote-virtual','xom-grid-grouped-virtual');this.tableNode.classList.toggle('xom-grid-virtual',!!virt);this._virtualRange=null;
    let rowIndex=0;
    const renderRows=(rows,level,path)=>{
      for(const model of rows){this._renderRow(model,rowIndex++,level,cols,details)}
    };
    const recurse=(items,level,path)=>{
      for(const g of items){
        const key=this._groupKey(path,g), collapsed=this.collapsedGroups.has(key);
        const row=el(d,'tr','xom-grid-group-row',undefined,{'data-group-key':key});
        const td=el(d,'td',undefined,undefined,{colspan:count});
        const c=this.columns.find(x=>x.field===g.field);
        const loaded=flattenView(g.items,!!g.hasSubgroups).length,serverPaged=!!this.dataSource.options?.serverPaging,serverGrouped=!!this.dataSource.options?.serverGrouping,stale=!!this._reportTotalsStale;
        const partialLocal=serverPaged&&!serverGrouped;
        const countInfo=stale||partialLocal?{count:loaded,partial:true}:reportGroupCount(g,loaded,serverPaged);
        const b=this._button('','toggleGroup',{'data-group-key':key,'aria-expanded':String(!collapsed),'aria-label':(collapsed?this.msg.expand:this.msg.collapse)+' '+g.field});
        const wrap=el(d,'div','xom-grid-group-title');wrap.style.paddingInlineStart=(level*18)+'px';wrap.append(b);
        const summary=this._groupTemplateData(g,g.field,countInfo);
        if(c?.groupHeaderTemplate&&!stale)putTemplate(d,wrap,c.groupHeaderTemplate,summary,this.options.allowUnsafeHtml);
        else wrap.append(d.createTextNode((c?.title??g.field)+': '+this._format(g.value,c)+' ('+countInfo.count+(countInfo.partial?' '+this.msg.groupLoaded:'')+')'));
        if(!stale&&!c?.groupHeaderTemplate&&cols.some(col=>col.groupHeaderColumnTemplate)){
          // Column-aligned aggregate cells. Keep the group toggle and caption in
          // the first displayed column; a whole-row groupHeaderTemplate wins.
          if(details)row.append(el(d,'td'));
          for(const [index,col] of cols.entries()){
            const cell=el(d,'td',undefined,undefined,{'data-col-key':col._key});
            if(index===0)cell.append(wrap);
            if(col.groupHeaderColumnTemplate)putTemplate(d,cell,col.groupHeaderColumnTemplate,this._groupTemplateData(g,col.field,countInfo),this.options.allowUnsafeHtml);
            row.append(cell);
          }
        }else{td.append(wrap);row.append(td)}
        this.tbodyNode.append(row);
        if(!collapsed){
          if(g.hasSubgroups)recurse(list(g.items),level+1,[...path,[g.field,g.value]]);
          else renderRows(list(g.items),level+1,path);
          if(!stale&&cols.some(x=>x.groupFooterTemplate)){
            const foot=el(d,'tr','xom-grid-group-footer');
            if(details)foot.append(el(d,'td'));
            for(const c of cols){const td=el(d,'td',undefined,undefined,{'data-col-key':c._key});if(c.groupFooterTemplate)putTemplate(d,td,c.groupFooterTemplate,this._groupTemplateData(g,c.field,countInfo),this.options.allowUnsafeHtml);foot.append(td)}
            this.tbodyNode.append(foot);
          }
        }else rowIndex+=flattenView(g.items,!!g.hasSubgroups).length;
      }
    };
    if(groups.length)recurse(view,0,[]);
    else if(virt){
      const visible=Math.max(1,Math.ceil((this.contentNode.clientHeight||300)/virt.rowHeight));
      const start=Math.max(0,Math.min(all.length-1,Math.floor(scrollTop/virt.rowHeight)-virt.overscan));
      const end=Math.min(all.length,start+visible+2*virt.overscan);
      this._virtualRange=[start,end];this.tableNode.style.setProperty('--xom-row-height',virt.rowHeight+'px');
      const spacer=(n,where)=>{if(n>0){const tr=el(d,'tr','xom-grid-spacer',undefined,{'aria-hidden':'true','data-position':where});const td=el(d,'td',undefined,undefined,{colspan:count});td.style.height=(n*virt.rowHeight)+'px';tr.append(td);this.tbodyNode.append(tr)}};
      spacer(start,'top');rowIndex=start;renderRows(all.slice(start,end),0,[]);spacer(all.length-end,'bottom');this.contentNode.scrollTop=scrollTop;
    } else renderRows(all,0,[]);
    this.tableNode.setAttribute('aria-rowcount',String(this.dataSource.total?.()??all.length));
    this._updateSelection();this._applySticky();
    if(this.options.navigatable){const first=this.tbodyNode.querySelector('tr[data-row-key] td[data-col-key]');if(first)first.tabIndex=0}
  }

  _renderRemoteBody(){
    const rv=this._remoteVirtual,d=this.doc,cols=this._visible(),count=Math.max(1,cols.length),scrollTop=this.contentNode.scrollTop;
    rv.observe();
    const focused=this.doc.activeElement,oldFocus=focused?.closest?.('tr[data-row-key]')?.dataset.rowKey,oldCol=focused?.closest?.('td[data-col-key]')?.dataset.colKey;
    const oldGroupFocus=focused?.matches?.('[data-action=toggleGroup]')?focused.dataset.groupKey:null;
    const layout=rv.layout(scrollTop,this.contentNode.clientHeight||300);
    this.tbodyNode.replaceChildren();this.models.clear();this._allRows=[];this._current=null;
    this.tableNode.classList.add('xom-grid-virtual','xom-grid-remote-virtual');this.tableNode.classList.toggle('xom-grid-grouped-virtual',!!rv.grouped);this.tableNode.style.setProperty('--xom-row-height',rv.limits.rowHeight+'px');
    this.tableNode.setAttribute('aria-rowcount',rv.total==null?'-1':String(rv.total));
    if(!layout){
      const kind=rv.invalid||rv.error?(rv.errorKind??'error'):rv.total===0?(hasActiveFilter(rv.query?.filter)?'no-results':'empty'):rv.active?'loading':'idle';
      this._appendEmptyRow(kind,count);
      this.contentNode.scrollTop=0;this._updateSelection();rv.afterLayout();this._syncRemoteStatus();return;
    }
    const spacer=(n,where)=>{
      if(!n)return;
      const tr=el(d,'tr','xom-grid-spacer',undefined,{'aria-hidden':'true','data-position':where});
      const td=el(d,'td',undefined,undefined,{colspan:count});td.style.height=n*rv.limits.rowHeight+'px';tr.append(td);this.tbodyNode.append(tr);
    };
    spacer(layout.start,'top');
    for(let i=layout.start;i<layout.end;i++){
      const entry=rv.grouped?rv.entry(i):null,model=rv.row(i);
      if(model!==undefined){this._allRows.push(model);this._renderRow(model,i,entry?.path.length??0,cols,false)}
      else if(entry)this._renderRemoteGroup(entry,i,cols,count);
      else{
        const tr=el(d,'tr','xom-grid-placeholder',undefined,{'aria-hidden':'true','data-virtual-index':i});
        const td=el(d,'td','xom-grid-placeholder-cell',i===layout.start||i%rv.size===0?this.msg.loading:'',{colspan:count});tr.append(td);this.tbodyNode.append(tr);
      }
    }
    spacer(rv.total-layout.end,'bottom');this.contentNode.scrollTop=layout.scrollTop;
    if(!this.options.persistSelection){const keys=new Set(this._allRows.map(m=>this._rowId(m)));for(const [key,s] of this.selected)if(!keys.has(s.rowKey))this.selected.delete(key)}
    this._virtualRange=[layout.start,layout.end];
    this._updateSelection();this._applySticky();
    if(this.options.navigatable){
      let restored=false;
      if(rv.pendingFocus){const pending=rv.pendingFocus;let row=this.tbodyNode.querySelector('tr[data-virtual-index="'+pending.index+'"]');
        if(rv.grouped&&rv.entry(pending.index)?.kind==='footer'){
          const candidates=Array.from(this.tbodyNode.querySelectorAll('tr[data-row-key],tr[data-group-key][data-virtual-index]'));
          row=candidates.find(n=>Number(n.dataset.virtualIndex)>pending.index)??candidates.at(-1);
        }
        const toggle=rv.grouped?row?.querySelector('[data-action=toggleGroup]'):null;
        const cell=row?.hasAttribute('data-row-key')?Array.from(row.querySelectorAll('td[data-col-key]')).find(n=>n.dataset.colKey===pending.colKey):null;
        if(toggle){toggle.focus({preventScroll:true});rv.pendingFocus=null;restored=true}
        else if(cell){this._setCurrent(cell,true);rv.pendingFocus=null;restored=true}}
      if(rv.grouped&&(rv.pendingGroupFocus||oldGroupFocus)){
        const key=rv.pendingGroupFocus?.key??oldGroupFocus;
        const toggle=Array.from(this.tbodyNode.querySelectorAll('[data-action=toggleGroup]')).find(n=>n.dataset.groupKey===key);
        if(toggle){toggle.focus({preventScroll:true});rv.pendingGroupFocus=null;restored=true}
      }
      if(!restored&&oldFocus&&oldCol)restored=this._focusCell(oldFocus,oldCol,true);
      if(!restored){const first=this.tbodyNode.querySelector('tr[data-row-key] td[data-col-key]');if(first)first.tabIndex=0}
    }
    rv.afterLayout();this._syncRemoteStatus();
  }
  _renderRemoteGroup(entry,index,cols,count){
    const d=this.doc,rv=this._remoteVirtual,path=entry.path,last=path.at(-1),field=last.field,value=last.value;
    const groupKey=JSON.stringify(path.map(p=>[p.field,p.value])),isHeader=entry.kind==='group';
    const expanded=rv.isExpanded(path),col=this.columns.find(c=>c.field===field);
    const typedValue=this._fieldType(field)==='date'&&typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value):value;
    const group={field,value:typedValue,count:entry.count,hasSubgroups:path.length<rv.query.group.length,aggregates:entry.aggregates,path:path.map(p=>({...p}))};
    const context={...entry.aggregates,...entry.aggregates[field],field,value:typedValue,count:entry.count,hasSubgroups:group.hasSubgroups,aggregates:entry.aggregates,data:entry.aggregates,group};
    const row=el(d,'tr',isHeader?'xom-grid-group-row':'xom-grid-group-footer',undefined,{role:'row','aria-rowindex':index+1,'data-virtual-index':index,'data-virtual-kind':entry.kind,...(isHeader?{'data-group-key':groupKey,'aria-expanded':String(expanded)}:{})});
    const inner=(td,template,data)=>{const n=el(d,'div','xom-grid-remote-cell-content');if(template)putTemplate(d,n,template,data,this.options.allowUnsafeHtml);td.append(n);row.append(td);return n};
    if(isHeader){
      const aligned=!col?.groupHeaderTemplate&&cols.some(c=>c.groupHeaderColumnTemplate);
      const td=el(d,'td',undefined,undefined,aligned?{'data-col-key':cols[0]?._key}:{colspan:count});
      const wrap=inner(td,null,null);wrap.classList.add('xom-grid-group-title');wrap.style.paddingInlineStart=(Math.min(path.length-1,7)*14)+'px';
      const b=this._button('','toggleGroup',{'data-group-key':groupKey,'aria-expanded':String(expanded),'aria-label':(expanded?this.msg.collapse:this.msg.expand)+' '+field+': '+this._format(typedValue,col)});
      wrap.append(b);
      const label=el(d,'span','xom-grid-group-label');wrap.append(label);
      if(col?.groupHeaderTemplate)putTemplate(d,label,col.groupHeaderTemplate,context,this.options.allowUnsafeHtml);
      else label.textContent=(col?.title??field)+': '+this._format(typedValue,col)+' ('+entry.count+')';
      if(aligned&&cols[0]?.groupHeaderColumnTemplate){const extra=el(d,'span','xom-grid-group-label');putTemplate(d,extra,cols[0].groupHeaderColumnTemplate,{...context,...entry.aggregates[cols[0].field]},this.options.allowUnsafeHtml);wrap.append(extra)}
      if(aligned)for(const c of cols.slice(1))inner(el(d,'td',undefined,undefined,{'data-col-key':c._key}),c.groupHeaderColumnTemplate,{...context,...entry.aggregates[c.field]});
    }else for(const c of cols){
      const td=el(d,'td',undefined,undefined,{'data-col-key':c._key});
      inner(td,c.groupFooterTemplate,{...entry.aggregates,...entry.aggregates[c.field],aggregates:entry.aggregates,data:entry.aggregates,group,field,value:typedValue,count:entry.count});
    }
    this.tbodyNode.append(row);
  }
  _renderRemoteGroupFoot(){
    const rv=this._remoteVirtual,aggs=rv?.globalAggregates;
    if(!aggs||rv.error||rv.invalid)return;
    const cols=this._visible();if(!cols.some(c=>c.footerTemplate))return;
    const row=el(this.doc,'tr','xom-grid-footer-row');
    for(const c of cols){
      const td=el(this.doc,'td',undefined,undefined,{'data-col-key':c._key});
      const n=el(this.doc,'div','xom-grid-remote-cell-content');
      if(c.footerTemplate)putTemplate(this.doc,n,c.footerTemplate,{...aggs,...aggs[c.field],aggregates:aggs,data:aggs,recordTotal:rv.recordTotal},this.options.allowUnsafeHtml);
      td.append(n);row.append(td);
    }
    this.tfootNode.append(row);
  }
  _syncRemoteStatus(){
    const rv=this._remoteVirtual;if(!rv)return;
    const error=rv.invalid??rv.error;
    if(error){this._error=String(error);this._failedOperation='virtual';this._busyCount=0}
    else{
      if(this._failedOperation==='virtual'){this._failedOperation=null;this._error=null}
      this._busyCount=rv.active&&(rv.total===null||rv._wanted().some(p=>!rv.cache.has(p)))?1:0;
    }
    this._status();
  }
  _remoteUpdated(){
    const rv=this._remoteVirtual;if(!rv||this._destroyed)return;
    rv.observe();
    if(!this.columns.length&&rv.cache.size){this._inferColumns();this._renderHead()}
    if(rv.grouped)this._renderFoot();
    this._renderRemoteBody();this._renderPager();this._emit('dataBound',{virtual:rv.state()});
  }
  virtualState(){return this._remoteVirtual?.state()??{enabled:false}}
  virtualAggregates(){return this._remoteVirtual?.grouped?this._remoteVirtual.aggregates():null}
  scrollToIndex(index){
    if(this._remoteVirtual)return this._remoteVirtual.jump(Number(index));
    if(!Number.isSafeInteger(index)||index<0||index>=(this._allRows?.length??0))return false;
    const v=this._virtual();if(v){this.contentNode.scrollTop=index*v.rowHeight;this._renderBody(true)}
    const model=this._allRows[index],key=this._rowId(model),row=Array.from(this.items()).find(n=>n.dataset.rowKey===key);
    if(!row)return false;row.scrollIntoView({block:'nearest',inline:'nearest'});return true;
  }
  _renderRow(model,index,level,cols,details){
    const d=this.doc,key=this._rowId(model);this.models.set(key,model);
    const row=el(d,'tr','xom-grid-data-row',undefined,{role:'row','data-row-key':key,'data-uid':model?.uid??key,'aria-rowindex':index+1});
    if(this._remoteVirtual)row.dataset.virtualIndex=String(index);
    if(index%2)row.classList.add('xom-grid-alt-row');
    if(model?.dirty)row.classList.add('xom-grid-dirty-row');
    if(details){const td=el(d,'td','xom-grid-detail-cell');const expanded=this.expanded.has(key);td.append(this._button('','toggleDetail',{'data-row-key':key,'aria-expanded':String(expanded),'aria-label':(expanded?this.msg.collapse:this.msg.expand)+' '+this.msg.details}));row.append(td)}
    for(const [i,c] of cols.entries()){
      const td=el(d,'td','xom-grid-cell',undefined,{role:'gridcell','data-col-key':c._key,'aria-colindex':i+1+(details?1:0),tabindex:this.options.navigatable?'-1':undefined});
      assignAttrs(td,c.attributes,model);
      if(c.selectable){const chk=el(d,'input','xom-grid-check',undefined,{type:'checkbox','data-action':'checkRow','aria-label':'Select row '+(index+1)});td.append(chk)}
      else if(c.command){this._renderCommands(td,c.command,model)}
      else if(c.template)putTemplate(d,td,c.template,model,this.options.allowUnsafeHtml);
      else td.textContent=this._format(fieldValue(model,c.field),c);
      if(level>0&&i===0&&!c.selectable)td.style.paddingInlineStart=(10+Math.min(level,5)*14)+'px';
      if(this._remoteVirtual){const inner=el(d,'div','xom-grid-remote-cell-content');inner.append(...Array.from(td.childNodes));td.append(inner)}
      if(c.field)td.dataset.field=c.field;row.append(td);
    }
    if(typeof this.options.rowClass==='function')row.classList.add(...safeClass(this.options.rowClass(model)));
    this._sizing.decorateRow(row,model);
    this.tbodyNode.append(row);
    if(details&&this.expanded.has(key))this._renderDetail(row,model,key);
  }
  _renderCommands(td,commands,model){
    const wrap=el(this.doc,'div','xom-grid-commands');
    for(const spec of list(commands)){
      const cmd=typeof spec==='string'?{name:spec}:spec;if(!cmd)continue;
      if(typeof cmd.visible==='function'&&!cmd.visible(model))continue;
      const name=cmd.name??'custom';if(this._remoteVirtual&&['edit','destroy'].includes(name))continue;const label=typeof cmd.text==='object'?cmd.text.edit??cmd.text.text??name:cmd.text??this.msg[name]??name;
      if(cmd.template){const temp=el(this.doc,'span','xom-grid-command-custom');putTemplate(this.doc,temp,cmd.template,model,this.options.allowUnsafeHtml);wrap.append(temp);continue}
      const customIcon=commandIcon(cmd),baseIcon=buttonIconFor('command:'+name,{});
      const btn=this._button(label,'command:'+name,{},customIcon===undefined&&cmd.iconOnly===true&&typeof baseIcon==='string'?{name:baseIcon,only:true}:customIcon);btn._xomCommand=cmd;
      if(name==='destroy')btn.classList.add('xom-grid-danger');
      if(cmd.className)btn.classList.add(...safeClass(cmd.className));wrap.append(btn);
    }
    td.append(wrap)
  }
  _renderDetail(row,model,key){
    const cols=this._visible().length+1;
    const detail=el(this.doc,'tr','xom-grid-detail-row',undefined,{'data-detail-for':key});
    const td=el(this.doc,'td','xom-grid-detail-content',undefined,{colspan:Math.max(cols,1)});
    if(this.options.detailTemplate)putTemplate(this.doc,td,this.options.detailTemplate,model,this.options.allowUnsafeHtml);
    detail.append(td);row.after(detail);
    this._emit('detailInit',{data:model,masterRow:this.$(row),detailRow:this.$(detail),detailCell:this.$(td)});
  }
  _renderFoot(){
    this.tfootNode.replaceChildren();if(this._remoteVirtual){if(this._remoteVirtual.grouped)this._renderRemoteGroupFoot();return}const cols=this._visible();if(!cols.some(c=>c.footerTemplate))return;
    const aggs=this.dataSource.aggregates?.()??{};
    if(this._reportReadPending||this._reportInvalid)return;
    if(this._reportTotalsStale){
      const notice=el(this.doc,'tr','xom-grid-footer-row',undefined,{'data-aggregate-scope':'stale'});
      notice.append(el(this.doc,'td',undefined,this.msg.reportTotalsStale,{colspan:Math.max(1,cols.length+(this.options.detailTemplate||this.options.detailInit?1:0))}));
      this.tfootNode.append(notice);return;
    }
    const row=el(this.doc,'tr','xom-grid-footer-row');
    const partial=this.dataSource.options?.serverPaging&&!this.dataSource.options?.serverAggregates;
    if(partial){row.dataset.aggregateScope='loaded';row.title=this.msg.reportPageTotals}
    if(this.options.detailTemplate||this.options.detailInit)row.append(el(this.doc,'td'));
    for(const c of cols){const td=el(this.doc,'td',undefined,undefined,{'data-col-key':c._key});if(c.footerTemplate)putTemplate(this.doc,td,c.footerTemplate,{...aggs,...aggs[c.field],aggregates:aggs,data:aggs},this.options.allowUnsafeHtml);row.append(td)}
    this.tfootNode.append(row);
    if(partial&&descriptorArray(this.dataSource.aggregate?.()).length){
      const notice=el(this.doc,'tr','xom-grid-footer-row',undefined,{'data-aggregate-scope':'loaded'});
      notice.append(el(this.doc,'td',undefined,this.msg.reportPageTotals,{colspan:Math.max(1,cols.length+(this.options.detailTemplate||this.options.detailInit?1:0))}));
      this.tfootNode.append(notice);
    }
  }
  _renderPager(){
    const p=configObject(this.options.pageable);this.pagerNode.hidden=!this.options.pageable;if(!this.options.pageable)return;
    const remote=this._remoteVirtual?.state();
    const total=remote?remote.total??0:Number(this.dataSource.total?.()??0), size=remote?remote.pageSize??100:Number(this.dataSource.pageSize?.()??p.pageSize??20)||20, page=remote?remote.page:Number(this.dataSource.page?.()??1)||1;
    const max=Math.max(1,Math.ceil(total/size));
    if(p.alwaysVisible===false&&max<=1){this.pagerNode.hidden=true;return}
    const d=this.doc;this.pagerNode.replaceChildren();
    const nav=el(d,'div','xom-grid-page-buttons');
    const button=(t,num,label,icon)=>{const b=this._button(t,'page',{'data-page':num,'aria-label':label},icon?{name:icon,only:true,directional:true}:false);if(num===page||num<1||num>max)b.disabled=true;return b};
    if(p.previousNext!==false)nav.append(button('',1,this.msg.first,'first-page'),button('',page-1,this.msg.previous,'chevron-left'));
    if(p.numeric!==false){
      const count=Math.max(1,Math.min(20,Number(p.buttonCount??5)||5));let start=Math.max(1,page-Math.floor(count/2));start=Math.max(1,Math.min(start,max-count+1));
      for(let i=start;i<=Math.min(max,start+count-1);i++){const b=button(i,i,this.msg.page+' '+i);if(i===page){b.classList.add('xom-grid-page-active');b.setAttribute('aria-current','page')}nav.append(b)}
    }
    if(p.previousNext!==false)nav.append(button('',page+1,this.msg.next,'chevron-right'),button('',max,this.msg.last,'last-page'));
    this.pagerNode.append(nav);
    if(p.input){const label=el(d,'label','xom-grid-page-input',this.msg.page+' ');const input=el(d,'input','xom-grid-input',undefined,{type:'number',min:1,max,'data-role':'page-input','aria-label':this.msg.page});input.value=String(page);label.append(input,d.createTextNode(' '+this.msg.of+' '+max));this.pagerNode.append(label)}
    if(p.pageSizes){
      const sizes=Array.isArray(p.pageSizes)?p.pageSizes:[10,20,50,100];
      const select=el(d,'select','xom-grid-input',undefined,{'data-role':'page-size','aria-label':this.msg.pageSize});
      const values=[...new Set([...sizes,size])];for(const n of values){let v=n==='all'?'all':Number(n);if(v!=='all'&&!(v>0)||remote&&(v==='all'||!Number.isSafeInteger(v)||v<20||v>500))continue;const opt=el(d,'option',undefined,v==='all'?this.msg.all:v,{value:v});if(v===size)opt.selected=true;select.append(opt)}
      const wrap=el(d,'label','xom-grid-page-size',this.msg.pageSize+' ');wrap.append(select);this.pagerNode.append(wrap)
    }
    if(p.refresh)this.pagerNode.append(this._button('','refresh',{'aria-label':this.msg.refresh??'Refresh'}));
    if(p.info!==false){const from=total?(page-1)*size+1:0,to=Math.min(total,page*size);const info=remote?.grouped?`${from}–${to} ${this.msg.of} ${total} ${this.msg.logicalRows??'visible rows'} · ${remote.recordTotal??'—'} ${this.msg.records??'records'}`:`${from}–${to} ${this.msg.of} ${total} ${this.msg.items}`;this.pagerNode.append(el(d,'span','xom-grid-page-info',info))}
  }
  _applySticky(){
    if(!this.tableNode)return;let left=0;
    const detail=this.theadNode.querySelector('.xom-grid-detail-col');if(detail&&this._visible().some(c=>c.locked||c.sticky)){left=detail.getBoundingClientRect().width||44;for(const n of this.tableNode.querySelectorAll('.xom-grid-detail-col,.xom-grid-detail-cell')){n.classList.add('xom-grid-locked');n.style.left='0px'}}
    else for(const n of this.tableNode.querySelectorAll('.xom-grid-detail-col,.xom-grid-detail-cell')){n.classList.remove('xom-grid-locked');n.style.removeProperty('left')}
    for(const c of this._visible()){
      const nodes=Array.from(this.tableNode.querySelectorAll('[data-col-key]')).filter(n=>n.dataset.colKey===c._key&&(n.tagName==='TH'||n.tagName==='TD'));
      const head=nodes.find(n=>n.tagName==='TH');
      const isLocked=!!(c.locked||c.sticky);
      if(isLocked){for(const n of nodes){n.classList.add('xom-grid-locked');n.style.left=left+'px'}left+=head?.getBoundingClientRect().width||widthPx(c.width)||120}
      else for(const n of nodes){n.classList.remove('xom-grid-locked');n.style.removeProperty('left')}
    }
  }
  _onScroll(){
    if(this._remoteVirtual){
      if(this._destroyed||this._scrollRAF)return;
      this._scrollRAF=this.win.requestAnimationFrame(()=>{this._scrollRAF=null;const rv=this._remoteVirtual;if(!rv)return;rv.observe();const old=rv.range;const next=rv.layout(this.contentNode.scrollTop,this.contentNode.clientHeight||300);
        if(next&&(old?.start!==next.start||old?.end!==next.end)||!next&&old)this._remoteUpdated();});
      return;
    }
    if(this._destroyed||!this._virtual()||this._scrollRAF)return;
    this._scrollRAF=this.win.requestAnimationFrame(()=>{this._scrollRAF=null;const v=this._virtual();if(!v)return;const start=Math.max(0,Math.min((this._allRows?.length??1)-1,Math.floor(this.contentNode.scrollTop/v.rowHeight)-v.overscan));const expected=Math.min(this._allRows?.length??0,start+Math.ceil((this.contentNode.clientHeight||300)/v.rowHeight)+v.overscan*2);if(this._virtualRange?.[0]!==start||this._virtualRange?.[1]!==expected)this._renderBody(true)});
  }
  _updateSelection(){
    const mode=this._selectionMode();this.tableNode.setAttribute('aria-multiselectable',mode.multiple?'true':'false');
    const rendered=[...this.tbodyNode.querySelectorAll('tr[data-row-key]')];
    let count=0;
    for(const row of rendered){
      const key=row.dataset.rowKey;const rowSelected=this.selected.has(key);let any=rowSelected;
      for(const td of row.querySelectorAll('td[data-col-key]')){
        const selected=mode.cell?this.selected.has(key+'|'+td.dataset.colKey):rowSelected;
        td.classList.toggle('xom-grid-selected-cell',mode.cell&&selected);if(mode.cell)td.setAttribute('aria-selected',String(selected));else td.removeAttribute('aria-selected');
        any||=selected;
      }
      row.classList.toggle('xom-grid-selected-row',!mode.cell&&rowSelected);
      row.setAttribute('aria-selected',String(any));if(any)count++;
      const check=row.querySelector('[data-action="checkRow"]');if(check)check.checked=rowSelected;
    }
    const head=this.theadNode.querySelector('[data-action="selectAll"]');
    if(head){const all=this._allRows??[];const selected=all.filter(m=>this.selected.has(this._rowId(m))).length;head.checked=all.length>0&&selected===all.length;head.indeterminate=selected>0&&selected<all.length}
  }
  _selectionTarget(target,event,force=false){
    const mode=this._selectionMode();if(!mode.enabled&&!force)return;
    const row=target.closest('tr[data-row-key]');if(!row)return;
    const key=row.dataset.rowKey,model=this.models.get(key);if(!model)return;
    const cell=target.closest('td[data-col-key]');const colKey=mode.cell?cell?.dataset.colKey:null;if(mode.cell&&!colKey)return;
    const selectedKey=colKey?key+'|'+colKey:key,entry={rowKey:key,colKey,value:this._keyValue(model)};
    if(this._emit('changing',{target:this.$(target),model,row:this.$(row)}))return;
    const multiple=mode.multiple, additive=event?.ctrlKey||event?.metaKey,range=multiple&&event?.shiftKey&&this._anchor;
    if(this._remoteVirtual&&range){
      const rows=[...this.items()],a=rows.find(r=>r.dataset.rowKey===this._anchor.rowKey);
      const start=Number(a?.dataset.virtualIndex),end=Number(row.dataset.virtualIndex);
      const need=Math.abs(end-start)+1;
      const available=this._remoteVirtual.grouped?Array.from(this.tbodyNode.querySelectorAll('tr[data-virtual-index]:not(.xom-grid-placeholder)')):rows;
      if(!a||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||available.filter(r=>Number(r.dataset.virtualIndex)>=Math.min(start,end)&&Number(r.dataset.virtualIndex)<=Math.max(start,end)).length!==need){
        this._error='Virtual range selection requires every row in the range to be loaded and visible.';this._failedOperation=null;this._status();return
      }
    }
    if(!multiple||(!additive&&!range&&!force))this.selected.clear();
    if(range){
      const currentRows=this._allRows??[],a=currentRows.findIndex(x=>this._rowId(x)===this._anchor.rowKey),b=currentRows.findIndex(x=>this._rowId(x)===key);
      if(a>=0&&b>=0){
        if(!additive)this.selected.clear();
        const chosenCols=mode.cell?this._visible().filter(c=>!c.command&&!c.selectable):[];
        const ca=chosenCols.findIndex(c=>c._key===this._anchor.colKey),cb=chosenCols.findIndex(c=>c._key===colKey);
        for(let i=Math.min(a,b);i<=Math.max(a,b);i++){
          const m=currentRows[i],k=this._rowId(m);
          if(mode.cell&&ca>=0&&cb>=0)for(let j=Math.min(ca,cb);j<=Math.max(ca,cb);j++){const c=chosenCols[j]._key;this.selected.set(k+'|'+c,{rowKey:k,colKey:c,value:this._keyValue(m)})}
          else if(!mode.cell)this.selected.set(k,{rowKey:k,colKey:null,value:this._keyValue(m)});
        }
      }else this.selected.set(selectedKey,entry);
    }else if(multiple&&additive&&this.selected.has(selectedKey))this.selected.delete(selectedKey);
    else this.selected.set(selectedKey,entry);
    this._anchor=entry;this._updateSelection();this._emit('change',{});
  }
  select(value){
    const mode=this._selectionMode();
    if(arguments.length===0)return this.$(mode.cell?this.tbodyNode.querySelectorAll('.xom-grid-selected-cell'):this.tbodyNode.querySelectorAll('.xom-grid-selected-row'));
    const nodes=typeof value==='string'?Array.from(this.tbodyNode.querySelectorAll(value)):value?.jquery?value.toArray():value?.nodeType?[value]:list(value);
    if(!mode.multiple)this.selected.clear();
    for(const n of nodes){
      if(!n?.closest||!this.tbodyNode.contains(n))continue;
      const row=n.closest('tr[data-row-key]'),key=row?.dataset.rowKey,model=this.models.get(key);if(!model)continue;
      const col=mode.cell?n.closest('td[data-col-key]')?.dataset.colKey:null;if(mode.cell&&!col)continue;
      this.selected.set(col?key+'|'+col:key,{rowKey:key,colKey:col,value:this._keyValue(model)});
      if(!mode.multiple)break;
    }
    this._updateSelection();return this.select()
  }
  clearSelection(){this.selected.clear();this._anchor=null;this._updateSelection()}
  selectedKeyNames(){return [...new Set([...this.selected.values()].map(x=>x.value).filter(x=>x!=null))]}
  items(){return this.$(this.tbodyNode.querySelectorAll('tr[data-row-key]'))}
  getSelectedData(){
    const keys=new Set([...this.selected.values()].map(x=>x.rowKey));
    const ds=this.dataSource,remote=ds.options?.serverPaging||ds.options?.serverFiltering||ds.options?.serverGrouping;
    const candidates=this._remoteVirtual?[...this._remoteVirtual.cache.values()].flatMap(page=>page.rows):remote?this._allRows??[]:list(ds.data());
    return candidates.filter(m=>keys.has(this._rowId(m)));
  }
  cellIndex(cell){const n=nodeOf(cell,this.$);const c=this._column(n?.closest?.('td[data-col-key],th[data-col-key]')?.dataset.colKey);return this._visible().indexOf(c)}
  scrollToItem(id){
    if(this._remoteVirtual){const rv=this._remoteVirtual;if(rv.grouped){const index=rv.findItemIndex(id);return index>=0&&rv.jump(index)}for(const [page,entry] of rv.cache){const index=entry.rows.findIndex(m=>m===id||same(this._keyValue(m),id)||(id!=null&&String(this._keyValue(m))===String(id)));if(index>=0)return rv.jump(page*rv.size+index)}return false}
    const found=(this._allRows??[]).findIndex(m=>m===id||same(this._keyValue(m),id)||(id!=null&&String(this._keyValue(m))===String(id)));
    if(found<0)return false;
    const v=this._virtual();if(v){this.contentNode.scrollTop=found*v.rowHeight;this._renderBody(true)}
    const model=this._allRows[found],key=this._rowId(model),row=Array.from(this.items()).find(n=>n.dataset.rowKey===key);
    if(!row)return false;row.scrollIntoView({block:'nearest',inline:'nearest'});return true;
  }
  dataItem(row){if(typeof row==='number')row=this.items()[row];let n=typeof row==='string'?this.tbodyNode.querySelector(row):nodeOf(row,this.$);return this.models.get(n?.closest?.('tr[data-row-key]')?.dataset.rowKey)}
  current(cell){
    if(arguments.length===0)return this.$(this._current??[]);
    const n=nodeOf(cell,this.$);if(n&&this.tbodyNode.contains(n)&&n.matches('td[data-col-key]')&&n.closest('tr[data-row-key]'))this._setCurrent(n,false);
  }
  _setCurrent(td,focus=true){
    if(this._current&&this._current!==td){this._current.tabIndex=-1;this._current.classList.remove('xom-grid-current')}
    this._current=td;td.tabIndex=0;td.classList.add('xom-grid-current');if(focus)td.focus({preventScroll:true});
  }
  _focusCell(rowKey,colKey,focus=true){
    const row=Array.from(this.tbodyNode.querySelectorAll('tr[data-row-key]')).find(n=>n.dataset.rowKey===rowKey);
    const td=Array.from(row?.querySelectorAll('td[data-col-key]')??[]).find(n=>n.dataset.colKey===colKey);
    if(td){this._setCurrent(td,focus);return true}return false;
  }
  _onKey(e){
    if(this._sizing.keydown(e))return;
    if(e.target.matches('[data-filter-row]')&&e.key==='Enter'){if(e.isComposing||e.keyCode===229||this._rowFilterDebounce.composing===e.target)return;e.preventDefault();this._rowFilterDebounce.cancelInput(e.target);if(!queueFilterControlCommit(this,e.target))this._applyRowFilter(e.target);return}
    if(e.target.dataset.role==='grid-search'&&e.key==='Enter'){if(e.isComposing||e.keyCode===229||this._searchComposition===e.target)return;e.preventDefault();this._cancelSearchTimer();this._applySearch(e.target.value);return}
    if(e.target.matches('[data-role="page-input"]')&&e.key==='Enter'){e.preventDefault();this._page(+e.target.value);return}
    if(this._remoteVirtual?.grouped&&this.options.navigatable&&e.target.matches('[data-action=toggleGroup]')&&['ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key)){this._remoteKey(e);return}
    if(this._edit){
      if(e._xomEditorPopupKey){e.preventDefault();return}
      if(e.defaultPrevented)return;
      if(e.key==='Escape'){e.preventDefault();this.cancelRow();return}
      if(e.key==='Enter'&&this._edit.mode==='incell'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();this.saveRow();return}
      return
    }
    if(!this.options.navigatable||e.target.matches('input,select,button,textarea,a,[contenteditable]'))return;
    if(this._remoteVirtual&&this._remoteKey(e))return;
    let td=e.target.closest('td[data-col-key]')??this.tbodyNode.querySelector('td[data-col-key]');
    if(!td)return;const rows=Array.from(this.tbodyNode.querySelectorAll('tr[data-row-key]')),row=td.closest('tr'),r=rows.indexOf(row),cells=Array.from(row.querySelectorAll('td[data-col-key]')),c=cells.indexOf(td);
    let nr=r,nc=c;
    switch(e.key){
      case 'ArrowLeft':nc--;break;case 'ArrowRight':nc++;break;case 'ArrowUp':nr--;break;case 'ArrowDown':nr++;break;
      case 'Home':if(e.ctrlKey)nr=0;nc=0;break;case 'End':if(e.ctrlKey)nr=rows.length-1;nc=cells.length-1;break;
      case 'PageDown':nr+=Math.max(1,Math.floor(this.contentNode.clientHeight/(td.offsetHeight||36)));break;
      case 'PageUp':nr-=Math.max(1,Math.floor(this.contentNode.clientHeight/(td.offsetHeight||36)));break;
      case ' ':e.preventDefault();this._selectionTarget(td,e);return;
      case 'Enter':case 'F2':if(this._mode()==='incell'){e.preventDefault();this.editCell(td)}else if(this.options.editable){e.preventDefault();this.editRow(row)}return;
      default:return;
    }
    e.preventDefault();const v=this._virtual();
    if(v&&(nr<0||nr>=rows.length)){
      const all=this._allRows??[],ri=all.findIndex(m=>this._rowId(m)===row.dataset.rowKey),target=Math.max(0,Math.min(all.length-1,ri+(nr-r)));
      this.contentNode.scrollTop=target*v.rowHeight;this._renderBody(true);
      const col=this._visible()[Math.max(0,Math.min(this._visible().length-1,nc))];
      this._focusCell(this._rowId(all[target]),col?._key);return
    }
    nr=Math.max(0,Math.min(rows.length-1,nr));const targets=Array.from(rows[nr]?.querySelectorAll('td[data-col-key]')??[]);
    const next=targets[Math.max(0,Math.min(targets.length-1,nc))];if(next){this._setCurrent(next);next.scrollIntoView?.({block:'nearest',inline:'nearest'});if(e.shiftKey)this._selectionTarget(next,e)}
  }

  _remoteKey(e){
    const rv=this._remoteVirtual;
    let cell=e.target.closest('td[data-col-key]')??this.tbodyNode.querySelector('tr[data-row-key] td[data-col-key]');
    const groupToggle=rv.grouped&&e.target.matches('[data-action=toggleGroup]')?e.target:null;
    if(!cell&&!groupToggle||rv.total===null)return false;
    let index=Number((groupToggle??cell).closest('tr')?.dataset.virtualIndex),cols=this._visible(),col=groupToggle?0:cols.findIndex(c=>c._key===cell?.dataset.colKey);
    if(!Number.isSafeInteger(index)||col<0)return false;
    const origin=index;
    switch(e.key){
      case 'ArrowLeft':col--;break;case 'ArrowRight':col++;break;case 'ArrowUp':index--;break;case 'ArrowDown':index++;break;
      case 'Home':col=0;if(e.ctrlKey)index=0;break;case 'End':col=cols.length-1;if(e.ctrlKey)index=rv.total-1;break;
      case 'PageUp':index-=Math.max(1,Math.floor(this.contentNode.clientHeight/rv.limits.rowHeight));break;
      case 'PageDown':index+=Math.max(1,Math.floor(this.contentNode.clientHeight/rv.limits.rowHeight));break;
      case ' ':e.preventDefault();this._selectionTarget(cell,e);return true;
      default:return false;
    }
    e.preventDefault();index=Math.max(0,Math.min(rv.total-1,index));col=Math.max(0,Math.min(cols.length-1,col));
    if(rv.grouped&&rv.entry(index)?.kind==='footer'){
      let direction=index<origin?-1:1;
      for(let tries=0;tries<rv.query.group.length+1&&rv.entry(index)?.kind==='footer';tries++){
        if(index+direction>=rv.total||index+direction<0)direction=-direction;index+=direction;
      }
    }
    const row=this.tbodyNode.querySelector('tr[data-virtual-index="'+index+'"]');
    const toggle=rv.grouped?row?.querySelector('[data-action=toggleGroup]'):null;
    if(toggle){toggle.focus({preventScroll:true});toggle.scrollIntoView({block:'nearest',inline:'nearest'});return true}
    const target=row?.hasAttribute('data-row-key')?Array.from(row.querySelectorAll('td[data-col-key]')).find(n=>n.dataset.colKey===cols[col]._key):null;
    if(target){this._setCurrent(target);target.scrollIntoView({block:'nearest',inline:'nearest'});if(e.shiftKey)this._selectionTarget(target,e)}
    else{rv.pendingFocus={index,colKey:cols[col]._key};rv.jump(index)}
    return true;
  }
  _onClick(e){
    if(this._destroyed||this._sizing.isHandle(e.target))return;
    const btn=e.target.closest('[data-action]');
    if(btn&&this.node.contains(btn)){
      const action=btn.dataset.action,c=this._column(btn.dataset.colKey),row=btn.closest('tr[data-row-key]'),model=row?this.dataItem(row):null;
      if(action==='checkRow'||action==='selectAll')return; // native change event handles checkboxes
      e.preventDefault();
      if(action.startsWith('toolbar:')){this._toolbarAction(action.slice(8),btn,e);return}
      if(action.startsWith('command:')){this._command(action.slice(8),btn,e,row,model);return}
      switch(action){
        case 'sort':this._sort(c,e);return;
        case 'columnMenu':this._openColumnMenu(c,btn);return;
        case 'clearFilter':{const input=btn.closest('.xom-grid-filter-row-input')?.querySelector('[data-filter-row]'),plain=this._rowFilterDebounce.info(input);this._rowFilterDebounce.cancelField(c.field);if(plain)input.value='';this._setFieldFilter(c.field,null,!!plain);return}
        case 'page':this._page(Number(btn.dataset.page));return;
        case 'refresh':this._readInitial();return;
        case 'retry':{
          const op=this._failedOperation;
          if(op==='virtual'){this._readInitial();return}
          if(op==='read'&&(this._edit||this.dataSource.hasChanges?.())){this._error='Save or cancel pending edits before refreshing data.';this._status();return}
          this._error=null;this._status();if(op==='sync')this.saveChanges();else if(op==='read')this._readInitial();return;
        }
        case 'dismissError':this._error=null;this._failedOperation=null;this._status();return;
        case 'cancelAll':this.cancelChanges();return;
        case 'toggleGroup':this._toggleGroup(btn.dataset.groupKey);return;
        case 'ungroup':this._group(this._groups().filter((_,i)=>i!==+btn.dataset.groupIndex));return;
        case 'groupSort':{const i=+btn.dataset.groupIndex;this._group(this._groups().map((g,j)=>j===i?{...g,dir:g.dir==='desc'?'asc':'desc'}:g));return}
        case 'toggleDetail':if(this.expanded.has(row?.dataset.rowKey))this.collapseRow(row);else this.expandRow(row);return;
        case 'editSave':this.saveRow();return;case 'editCancel':this.cancelRow();return;
      }
    }
    if(e.target.closest('button,input,select,textarea,a,label,[contenteditable]'))return;
    const cell=e.target.closest('td[data-col-key]');if(cell&&this.tbodyNode.contains(cell)&&(!this._remoteVirtual?.grouped||cell.closest('tr[data-row-key]'))){
      if(this.options.navigatable)this._setCurrent(cell);
      if(!this._edit){this._selectionTarget(cell,e);if(this._mode()==='incell'&&!this._selectionMode().enabled&&configObject(this.options.editable).editOn!=='dblclick')this.editCell(cell)}
    }
  }
  _onDoubleClick(e){
    if(this._sizing.doubleClick(e))return;
    if(this._mode()!=='incell'||e.target.closest('button,input,select,textarea,a'))return;
    const cell=e.target.closest('td[data-col-key]');if(cell&&this.tbodyNode.contains(cell))this.editCell(cell);
  }
  _onChange(e){
    const t=e.target;
    if(t.dataset.action==='selectAll'){
      const checked=t.checked;if(this._emit('changing',{target:this.$(t)})){this._updateSelection();return;}
      for(const model of this._allRows??[]){
        const key=this._rowId(model);if(checked)this.selected.set(key,{rowKey:key,colKey:null,value:this._keyValue(model)});else this.selected.delete(key);
      }
      this._updateSelection();this._emit('change',{});return;
    }
    if(t.dataset.action==='checkRow'){
      const key=t.closest('tr[data-row-key]')?.dataset.rowKey,model=this.models.get(key);
      if(model){if(this._emit('changing',{target:this.$(t),model,row:this.$(t.closest('tr'))})){this._updateSelection();return}if(t.checked)this.selected.set(key,{rowKey:key,colKey:null,value:this._keyValue(model)});else this.selected.delete(key);this._updateSelection();this._emit('change',{})}return;
    }
    if(t.dataset.role==='page-size'){const size=t.value==='all'?Math.max(1,this.dataSource.total()):+t.value;if(this._remoteVirtual&&(!Number.isSafeInteger(size)||size<20||size>500))return;if(size>0&&Number.isFinite(size)&&!this._emit('page',{page:1,pageSize:size})){this.contentNode.scrollTop=0;this._dsCall('pageSize',size)}return}
    if(t.dataset.role==='page-input'){this._page(+t.value);return}
    if(t.dataset.filterOperator){if(!this._filterControls?.has(t))this._onRowOperator(t);return}
    if(t.dataset.filterRow){if(this._rowFilterDebounce.rendering||this._rowFilterDebounce.composing===t||this._rowFilterDebounce.pendingFor(t)||t.validity?.badInput)return;if(!queueFilterControlCommit(this,t))this._applyRowFilter(t);return}
  }
  _cancelSearchTimer(){if(this._searchTimer!=null)this.win.clearTimeout(this._searchTimer);this._searchTimer=null}
  _onCompositionStart(e){
    if(e.target.dataset.role==='grid-search'){this._cancelSearchTimer();this._searchComposition=e.target}
    else this._rowFilterDebounce.compositionStart(e.target);
  }
  _onCompositionEnd(e){
    let resumed=this._rowFilterDebounce.compositionEnd(e.target);
    if(this._searchComposition===e.target){this._searchComposition=null;this._onInput({target:e.target});resumed=true}
    if(resumed&&this._pendingRefresh)this.refresh();
  }
  _onInput(e){
    const target=e.target;
    if(e.isComposing)return;
    if(target.dataset.filterRow){this._rowFilterDebounce.schedule(target);return}
    if(target.dataset.role!=='grid-search'||this._searchComposition===target)return;
    this._searchValue=target.value;
    this._cancelSearchTimer();
    this._searchTimer=this.win.setTimeout(()=>{this._searchTimer=null;if(!this._destroyed)this._applySearch(this._searchValue)},Math.max(0,configObject(this.options.search).delay??220));
  }
  _dsCall(method,...args){
    // Pending editors must be resolved explicitly before pagination/sort/filter.
    if(this._remoteVirtual&&(this._remoteVirtual.invalid||this._remoteVirtual.hasPendingChanges())){this._error=this._remoteVirtual.invalid??'Remote virtual data has pending external edits. Save or cancel them before querying.';this._failedOperation='virtual';this._status();return}
    if(!this._remoteVirtual&&this._nativeGroupPagingUnsupported())return;
    if(this._edit){this._failedOperation=null;this._error='Save or cancel the active edit first.';this._status();return}
    try{const result=this.dataSource[method](...args);if(this._remoteVirtual){this._remoteVirtual.observe({activate:true,externalPage:true});this.refresh()}if(result?.fail)result.fail(()=>{});else result?.catch?.(()=>{});return result}catch(e){this._error=statusError(e);this._status();this._emit('error',{errorThrown:e});return}
  }
  _queryFromFirst(changes){
    const ds=this.dataSource;
    return this._dsCall('query',{page:1,pageSize:ds.pageSize(),sort:ds.sort(),filter:ds.filter(),group:ds.group(),aggregate:ds.aggregate?.(),...changes});
  }
  _sort(c,e,forceDir){
    if(!c?.field||!this.options.sortable||c.sortable===false)return;
    const cfg=configObject(this.options.sortable),old=this._sorts(),prev=old.find(x=>x.field===c.field);
    const next=forceDir!==undefined?forceDir:!prev?'asc':prev.dir==='asc'?'desc':cfg.allowUnsort===false?'asc':null;
    const multi=cfg.mode==='multiple'||(cfg.mode==='mixed'&&(e?.ctrlKey||e?.metaKey));
    const remaining=multi?old.filter(x=>x.field!==c.field):[];
    if(next){const entry={field:c.field,dir:next,...(typeof c.sortable?.compare==='function'?{compare:c.sortable.compare}:{})};const index=multi?old.findIndex(x=>x.field===c.field):-1;if(index>=0)remaining.splice(index,0,entry);else remaining.push(entry)}
    if(this._emit('sort',{sort:{field:c.field,dir:next},sorts:remaining}))return;
    this.contentNode.scrollTop=0;this._queryFromFirst({sort:remaining});
  }
  _page(n){
    if(this._remoteVirtual){
      const rv=this._remoteVirtual;if(rv.total==null||rv.total===0||!Number.isFinite(n))return;
      const max=Math.max(1,Math.ceil(rv.total/rv.size));n=Math.max(1,Math.min(max,Math.floor(n)));
      if(this._emit('page',{page:n}))return;rv.jump(Math.min(rv.total-1,(n-1)*rv.size));return;
    }
    const max=Math.max(1,Number(this.dataSource.totalPages?.()??1));
    if(!Number.isFinite(n))return;n=Math.max(1,Math.min(max,Math.floor(n)));
    if(n===this.dataSource.page())return;
    if(this._emit('page',{page:n}))return;this.contentNode.scrollTop=0;this._dsCall('page',n);
  }
  _group(descriptors){
    if(!this.options.groupable)return;
    const next=descriptors.map(g=>({...g,aggregates:columnGroupAggregates(this.columns,[],g.aggregates)}));
    if(this._emit('group',{groups:next}))return;
    this.collapsedGroups.clear();this.contentNode.scrollTop=0;this._queryFromFirst({group:next});
  }
  _groupColumn(c){
    if(!c?.field||c.groupable===false||!this.options.groupable)return;
    const groups=this._groups();if(groups.some(g=>g.field===c.field))return;
    const agg=columnGroupAggregates(this.columns,this.dataSource.aggregate?.(),[]);
    this._group([...groups,{field:c.field,dir:configObject(c.groupable).sort?.dir??'asc',aggregates:agg}]);
  }
  _toggleGroup(key,expanded){
    if(this._remoteVirtual?.grouped)return this._remoteVirtual.toggle(key,expanded);
    const show=expanded??this.collapsedGroups.has(key);
    if(this._emit(show?'groupExpand':'groupCollapse',{group:key}))return;
    if(show)this.collapsedGroups.delete(key);else this.collapsedGroups.add(key);this._renderBody();
  }
  collapseGroup(row){const n=nodeOf(row,this.$);if(n?.dataset.groupKey)this._toggleGroup(n.dataset.groupKey,false)}
  expandGroup(row){const n=nodeOf(row,this.$);if(n?.dataset.groupKey)this._toggleGroup(n.dataset.groupKey,true)}
  _baseFilter(){
    if(this._applyingFilters)return this._filterBase;
    const current=this.dataSource.filter?.()??null;
    const signature=filterSignature(current);
    // Direct external DataSource.filter calls supersede grid-generated filters.
    if(signature!==this._filterSnapshot){this._rowFilterDebounce.cancelAll();this._cancelSearchTimer();this._filterBase=current;this._searchDescriptor=null;this._searchValue='';this._filterSnapshot=signature}
    return this._filterBase;
  }
  _commitFilters(base,search){
    if(this._edit){this._failedOperation=null;this._error='Save or cancel the active edit first.';this._status();return}
    this._filterBase=base;this._searchDescriptor=search;
    this._applyingFilters=true;this.contentNode.scrollTop=0;
    try{this._dsCall('filter',compoundFilter(base,search)??{logic:'and',filters:[]});this._filterSnapshot=filterSignature(this.dataSource.filter?.())}finally{this._applyingFilters=false}
  }
  _setFieldFilter(field,descriptor,dedupe=false){
    this._rowFilterDebounce.cancelField(field);
    const base=this._baseFilter(), next=compoundFilter(withoutField(base,field),descriptor);
    if(dedupe){const current=fieldFilters(base,field);if(descriptor===null&&!current.length)return;
      if(descriptor&&current.length===1&&current[0].operator===descriptor.operator&&same(current[0].value,descriptor.value)&&(current[0].ignoreCase!==false)===(descriptor.ignoreCase!==false))return}
    if(this._emit('filter',{field,filter:descriptor}))return;
    this._commitFilters(next,this._searchDescriptor);
  }
  _onRowOperator(op){
    const input=op.closest('.xom-grid-filter-row-input')?.querySelector('[data-filter-row]');
    if(input){setFilterControlEnabled(this,input,!noValueOperators.has(readFilterControl(this,op)));this._applyRowFilter(input)}
  }
  _applyRowFilter(input){
    const c=this._column(input.dataset.filterRow);if(!c?.field||input.validity?.badInput)return;
    const type=this._fieldType(c.field),v=readFilterControl(this,input),control=input.closest('.xom-grid-filter-row-input')?.querySelector('[data-filter-operator]'),op=(control?readFilterControl(this,control):null)??configObject(c.filterable).cell?.operator??(type==='string'?'contains':'eq');
    if(noValueOperators.has(op)){this._setFieldFilter(c.field,{field:c.field,operator:op},true);return}
    if(v===''||v==null){this._setFieldFilter(c.field,null,true);return}
    const val=this._parseFilterValue(v,type);if(Number.isNaN(val)||val===null||Array.isArray(val))return;
    const ignoreCase=configObject(c.filterable).cell?.ignoreCase??configObject(c.filterable).ignoreCase??configObject(this.options.filterable).ignoreCase;
    this._setFieldFilter(c.field,{field:c.field,operator:op,value:val,...(type==='string'&&ignoreCase===false?{ignoreCase:false}:{})},true);
  }
  _applySearch(value){
    const fields=this.options.search?.fields??this.columns.filter(c=>c.field&&!c.hidden&&this._fieldType(c.field)==='string').map(c=>c.field);
    const descriptors=fields.map(f=>typeof f==='string'?{name:f,operator:'contains'}:f).filter(f=>f.name);
    const base=this._baseFilter();
    const search=value&&descriptors.length?{logic:'or',filters:descriptors.map(f=>({field:f.name,operator:f.operator??'contains',value,ignoreCase:true}))}:null;
    this._searchValue=value;if(filterSignature(this._searchDescriptor)===filterSignature(search))return;this._commitFilters(base,search);
  }
  // The column menu lives in body (outside clipping scroll containers), but
  // its lifetime is bound to the header anchor. Only the active submenu is
  // constructed; lazy filter widgets never outlive their view.
  _openColumnMenu(c,anchor){
    if(!c)return;if(this.popupAnchor===anchor){this._closePopup(true);return}this._closePopup();
    const d=this.doc,menu=configObject(this.options.columnMenu),fMode=configObject(this.options.filterable).mode??'menu';
    const canFilter=!!this.options.filterable&&c.field&&c.filterable!==false&&fMode.includes('menu');
    const labels=this.options.messages??{},vi=/^vi(?:-|$)/i.test(this.kendo.culture?.().name??'');
    const sortLabel=labels.sort??(vi?'Sắp xếp':'Sort'),groupLabel=labels.groupMenu??(vi?'Nhóm':'Group'),backLabel=labels.back??(vi?'Quay lại':'Back');
    const filterLabel=labels.Filter??(vi?'Lọc':'Filter'),columnsLabel=labels.columns??(vi?'Cột':'Columns');
    const title=c.title??c.field??columnsLabel;
    const popup=el(d,'div','xom-grid-popover',undefined,{role:'dialog','aria-label':title+' — '+(labels.columnMenu??(vi?'Tùy chọn cột':'Column options')),id:uid(),tabindex:'-1'});
    this.popup=popup;this.popupAnchor=anchor;anchor.setAttribute('aria-expanded','true');anchor.setAttribute('aria-controls',popup.id);
    const root=this._popupRoot=el(d,'div','xom-grid-menu-root');
    const heading=el(d,'div','xom-grid-popover-title',title);root.append(heading);popup.append(root);
    popup.dir=this.win.getComputedStyle(anchor).direction;
    d.body.append(popup);
    const items=el(d,'div','xom-grid-menu-items',undefined,{role:'group','aria-label':title});root.append(items);
    const act=(panel,label,fn,icon,disabled=false)=>{
      const b=this._button(label,'popupAction',{},icon);b.classList.add('xom-grid-menu-action');b.disabled=disabled;
      b.addEventListener('click',()=>this._columnMenuAction(c,fn));panel.append(b);return b;
    };
    const submenu=(key,label,icon,build)=>{
      const b=this._button(label,'popupSection',{'data-menu-section':key,'aria-expanded':'false'},icon);
      b.classList.add('xom-grid-menu-action','xom-grid-menu-category');
      b.append(createIcon('chevron-right',{document:d,size:16,directional:true,className:'xom-grid-menu-chevron'}));
      const open=()=>this._openColumnSubmenu(b,key,label,backLabel,build);
      b.addEventListener('click',open);items.append(b);return b;
    };
    if(this.options.columnMenu){
      if(this.options.sortable&&c.field&&c.sortable!==false&&menu.sortable!==false)submenu('sort',sortLabel,'sort-asc',panel=>{
        for(const [label,dir,icon] of [[this._filterLabel('sortAsc','Tăng dần'),'asc','sort-asc'],[this._filterLabel('sortDesc','Giảm dần'),'desc','sort-desc'],[this._filterLabel('unsort','Bỏ sắp xếp'),null,'sort-clear']]){
          const b=act(panel,label,()=>this._sort(c,null,dir),icon);
          const current=this._sorts().find(x=>x.field===c.field)?.dir??null;
          if(current===dir){b.classList.add('xom-grid-menu-current');b.setAttribute('aria-current','true')}
        }
      });
      if(this.options.groupable&&c.field&&c.groupable!==false)submenu('group',groupLabel,'group',panel=>{
        const grouped=this._groups().some(g=>g.field===c.field);
        act(panel,this._filterLabel('group','Nhóm theo cột này'),()=>this._groupColumn(c),'group',grouped);
        if(grouped)act(panel,this._filterLabel('ungroup','Bỏ nhóm'),()=>this._group(this._groups().filter(g=>g.field!==c.field)),'x');
      });
      const canMove=this.options.reorderable&&c.reorderable!==false,canLock=c.lockable!==false,canHide=menu.columns!==false;
      if(canMove||canLock||canHide)submenu('columns',columnsLabel,'columns',panel=>{
        if(canMove||canLock){
          const section=el(d,'div','xom-grid-menu-section');
          if(canMove){const i=this.columns.indexOf(c);act(section,this._filterLabel('moveLeft','Dời sang trái'),()=>this.reorderColumn(i-1,c),'arrow-left',i===0);act(section,this._filterLabel('moveRight','Dời sang phải'),()=>this.reorderColumn(i+1,c),'arrow-right',i===this.columns.length-1)}
          if(canLock)act(section,c.locked?this._filterLabel('unlock','Bỏ cố định cột'):this._filterLabel('lock','Cố định cột'),()=>c.locked?this.unlockColumn(c):this.lockColumn(c),c.locked?'unlock':'lock');
          panel.append(section);
        }
        if(canHide){
          const fieldset=el(d,'fieldset','xom-grid-menu-columns');const legend=el(d,'legend',undefined,columnsLabel);legend.prepend(createIcon('columns',{document:d,size:15}));fieldset.append(legend);
          for(const col of this.columns.filter(x=>x.menu!==false)){
            const label=el(d,'label','xom-grid-option');const cb=el(d,'input','xom-grid-check',undefined,{type:'checkbox'});cb.checked=!col.hidden;
            cb.disabled=!col.hidden&&this._visible().length===1;
            cb.addEventListener('change',()=>this._columnMenuAction(c,()=>cb.checked?this.showColumn(col):this.hideColumn(col)));
            label.append(cb,d.createTextNode(col.title??col.field??'Column'));fieldset.append(label);
          }
          panel.append(fieldset);
        }
      });
      if(canFilter){
        const b=submenu('filter',filterLabel,'filter',panel=>this._renderColumnFilter(panel,c));
        if(containsField(this._baseFilter(),c.field)){b.classList.add('xom-grid-menu-current');b.setAttribute('aria-label',filterLabel+' ('+(vi?'đang áp dụng':'active')+')')}
      }
    }else if(canFilter){
      // A dedicated filter button is already a single operation; keep the
      // direct filter experience rather than requiring an unnecessary click.
      popup.classList.add('xom-grid-direct-filter');this._renderColumnFilter(items,c);
    }
    if(!items.children.length){this._closePopup(true);return}
    popup.addEventListener('keydown',e=>this._columnMenuKey(e));
    this._layoutColumnMenu();
    this._focusMenu(root);
  }
  _focusMenu(view,selector='button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]'){
    [...view.querySelectorAll(selector)].find(n=>n.getClientRects().length&&this.win.getComputedStyle(n).visibility!=='hidden')?.focus({preventScroll:true});
  }
  _columnMenuAction(c,fn){
    const key=c._key,old=this.popupAnchor;
    this._closePopup();
    fn();
    // Operations may synchronously rebuild the header (sort/hide/lock).
    const next=[...this.theadNode.querySelectorAll('[data-action=columnMenu]')].find(b=>b.dataset.colKey===key);
    (next??(old?.isConnected?old:null)??this.theadNode.querySelector('[data-action=columnMenu]')??this.contentNode)?.focus({preventScroll:true});
  }
  _openColumnSubmenu(invoker,key,label,backLabel,build){
    if(!this.popup||!this._popupRoot.contains(invoker))return;
    if(this._popupInvoker===invoker){this._backColumnMenu();return}
    this._removeColumnSubmenu();
    const d=this.doc,panel=el(d,'div','xom-grid-menu-submenu',undefined,{id:uid(),role:'group','aria-label':label,'data-menu-view':key});
    const head=el(d,'div','xom-grid-submenu-heading');
    const back=this._button(backLabel,'popupBack',{'aria-label':backLabel},{name:'chevron-left',only:true,directional:true});
    back.classList.add('xom-grid-menu-back');back.addEventListener('click',()=>this._backColumnMenu());
    head.append(back,el(d,'strong',undefined,label));panel.append(head);
    this._popupChild=panel;this._popupInvoker=invoker;invoker.setAttribute('aria-expanded','true');invoker.setAttribute('aria-controls',panel.id);
    this.popup.append(panel);this._layoutColumnMenu();if(!this.popup?.contains(panel))return;build(panel);this._layoutColumnMenu();
    this._focusMenu(panel);
  }
  _removeColumnSubmenu(){
    if(!this._popupChild)return;
    destroyFilterControls(this,'menu');
    this._popupChild.remove();this._popupChild=null;
    this._popupInvoker?.setAttribute('aria-expanded','false');this._popupInvoker?.removeAttribute('aria-controls');this._popupInvoker=null;
    this._popupRoot.hidden=false;this.popup.classList.remove('xom-grid-menu-drilldown');
  }
  _backColumnMenu(){
    const invoker=this._popupInvoker;if(!invoker)return;
    this._removeColumnSubmenu();this._layoutColumnMenu();invoker.focus({preventScroll:true});
  }
  _columnMenuKey(e){
    if(e.defaultPrevented)return;
    const target=e.target,rtl=this.popup.dir==='rtl',nextKey=rtl?'ArrowLeft':'ArrowRight',backKey=rtl?'ArrowRight':'ArrowLeft';
    if(target.matches?.('[data-menu-section]')&&e.key===nextKey){e.preventDefault();target.click();return}
    if(target.matches?.('[data-action=popupAction],[data-action=popupBack]')&&e.key===backKey&&this._popupChild){e.preventDefault();this._backColumnMenu();return}
    // Native select/input arrow keys remain untouched; menu navigation applies
    // only to buttons. Tab naturally reaches the interactive filter controls.
    if(!target.matches?.('[data-menu-section],[data-action=popupAction],[data-action=popupBack]')||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    const panel=target.closest('.xom-grid-menu-submenu')??this._popupRoot;
    const buttons=[...panel.querySelectorAll('[data-menu-section],[data-action=popupAction],[data-action=popupBack]')].filter(b=>!b.disabled&&b.getClientRects().length);
    if(!buttons.length)return;e.preventDefault();const i=buttons.indexOf(target),next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
    buttons[next].focus({preventScroll:true});
  }
  _layoutColumnMenu(){
    const popup=this.popup,anchor=this.popupAnchor;if(!popup||!anchor)return;
    if(!anchor.isConnected){this._closePopup();return}
    const win=this.win,v=win.visualViewport,edge=8,ox=v?.offsetLeft??0,oy=v?.offsetTop??0,w=v?.width??win.innerWidth,h=v?.height??win.innerHeight;
    const left=ox+edge,right=ox+w-edge,top=oy+edge,bottom=oy+h-edge,rect=anchor.getBoundingClientRect();
    if(rect.bottom<=top-edge||rect.top>=bottom+edge||rect.right<=left-edge||rect.left>=right+edge){this._closePopup();return}
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
    // Reset former drilldown so we can measure the root on orientation or
    // viewport changes; keep all dimensions within the visual viewport.
    popup.classList.remove('xom-grid-menu-drilldown');this._popupRoot.hidden=false;
    popup.style.maxWidth=Math.max(1,right-left)+'px';popup.style.maxHeight=Math.max(1,bottom-top)+'px';
    let child=this._popupChild,invoker=this._popupInvoker;
    if(child){child.style.maxHeight=Math.max(1,bottom-top)+'px';child.style.maxWidth=Math.max(1,right-left)+'px'}
    let pr=popup.getBoundingClientRect(),pw=pr.width,ph=pr.height;
    let x=clamp(popup.dir==='rtl'?rect.right-pw:rect.left,left,right-pw),y=rect.bottom+4;
    if(y+ph>bottom&&rect.top-ph-4>=top)y=rect.top-ph-4;
    y=clamp(y,top,bottom-ph);
    popup.style.left=x+'px';popup.style.top=y+'px';
    if(!child)return;
    const cw=child.getBoundingClientRect().width,ch=child.getBoundingClientRect().height,tryRight=x+pw+6,tryLeft=x-cw-6;
    const rightFits=tryRight+cw<=right,leftFits=tryLeft>=left;
    // Mobile and narrow edge cases drill into the same card. Wider screens
    // open on the available side (respect RTL preference).
    if(w<600||(!rightFits&&!leftFits)){
      popup.classList.add('xom-grid-menu-drilldown');this._popupRoot.hidden=true;
      child.style.removeProperty('left');child.style.removeProperty('top');child.style.removeProperty('maxHeight');
      pr=popup.getBoundingClientRect();pw=pr.width;ph=pr.height;x=clamp(popup.dir==='rtl'?rect.right-pw:rect.left,left,right-pw);y=rect.bottom+4;
      if(y+ph>bottom&&rect.top-ph-4>=top)y=rect.top-ph-4;
      popup.style.left=x+'px';popup.style.top=clamp(y,top,bottom-ph)+'px';
    }else{
      child.style.left=((popup.dir==='rtl'?leftFits:!rightFits)?tryLeft:tryRight)+'px';
      child.style.top=clamp(invoker.getBoundingClientRect().top,top,bottom-ch)+'px';
    }
  }
  _renderColumnFilter(panel,c){
    const d=this.doc,pending=[];
    if(configObject(c.filterable).multi===true)this._renderMultiFilter(panel,c);
    else{
      const type=this._fieldType(c.field),fieldCfg=configObject(c.filterable),existing=fieldFilters(this._baseFilter(),c.field);
      const f=el(d,'form','xom-grid-filter-form');const opOpts=this._filterOperators(type,c);
      const makeCondition=(descriptor,second=false)=>{
        const wrap=el(d,'div','xom-grid-filter-condition');
        const op=el(d,'select','xom-grid-input',undefined,{'aria-label':second?'Second filter operator':'Filter operator'});
        if(second)op.append(el(d,'option',undefined,'—',{value:''}));
        for(const [value,label] of opOpts)op.append(el(d,'option',undefined,label,{value}));
        op.value=descriptor?.operator??(second?'':opOpts[0]?.[0]);
        const input=this._filterInput(type);input.setAttribute('aria-label',second?'Second filter value':'Filter value');input.value=this._inputFilterValue(descriptor?.value,type);if(type==='date')input._xomDateValue=descriptor?.value;
        const toggle=()=>{const v=readFilterControl(this,op);setFilterControlEnabled(this,input,!!v&&!noValueOperators.has(v),true);if(this.popup)this._layoutColumnMenu()};
        op.addEventListener('change',()=>{if(!this._filterControls?.has(op))toggle()});toggle();
        wrap.append(op,input);f.append(wrap);pending.push(()=>{mountFilterSelect(this,op,c,'menu',toggle);mountFilterControl(this,input,c,type,'menu');toggle()});
        return {read:()=>{const operator=readFilterControl(this,op);if(!operator)return null;if(noValueOperators.has(operator))return {field:c.field,operator};const raw=readFilterControl(this,input);if(Number.isNaN(raw))return {invalid:true,input};if(raw==null||raw===''&&type!=='string')return null;let value=this._parseFilterValue(raw,type);if(value===null||Number.isNaN(value)||Array.isArray(value))return null;const ignoreCase=fieldCfg.autocomplete?.ignoreCase??fieldCfg.ignoreCase??configObject(this.options.filterable).ignoreCase;return {field:c.field,operator,value,...(type==='string'&&ignoreCase===false?{ignoreCase:false}:{})}}};
      };
      const first=makeCondition(existing[0]);
      let second,logic;
      if(fieldCfg.extra!==false&&configObject(this.options.filterable).extra!==false){
        logic=el(d,'select','xom-grid-input',undefined,{'aria-label':'Filter conjunction'});logic.append(el(d,'option',undefined,this._filterLabel('and','Và'),{value:'and'}),el(d,'option',undefined,this._filterLabel('or','Hoặc'),{value:'or'}));logic.value=fieldLogic(this._baseFilter(),c.field)??'and';f.append(logic);pending.push(()=>mountFilterSelect(this,logic,c,'menu'));second=makeCondition(existing[1],true)
      }
      const buttons=el(d,'div','xom-grid-filter-actions');const apply=decorateIconButton(el(d,'button','xom-grid-btn xom-grid-primary',this._filterLabel('apply','Áp dụng'),{type:'submit'}),'check');const clear=decorateIconButton(el(d,'button','xom-grid-btn',this._filterLabel('clear','Xóa lọc'),{type:'button'}),'filter-clear');clear.addEventListener('click',()=>{this._columnMenuAction(c,()=>this._setFieldFilter(c.field,null))});buttons.append(apply,clear);f.append(buttons);
      f.addEventListener('submit',e=>{e.preventDefault();const a=first.read(),b=second?.read();const invalid=[a,b].find(x=>x?.invalid);if(invalid){invalid.input.setAttribute('aria-invalid','true');invalid.input.focus({preventScroll:true});invalid.input.reportValidity?.();return}const filter=a&&b?{logic:readFilterControl(this,logic),filters:[a,b]}:a??b;this._columnMenuAction(c,()=>this._setFieldFilter(c.field,filter))});
      panel.append(f);
    }
    for(const mount of pending)mount();
  }
  _renderMultiFilter(popup,c){
    const owner=this.popup,live=()=>this.popup===owner&&owner?.contains(popup);
    const d=this.doc,cfg=configObject(c.filterable),type=this._fieldType(c.field);
    const form=el(d,'form','xom-grid-filter-form xom-grid-multi-filter');
    const status=el(d,'div','xom-grid-multi-note',this.msg.uniqueLoading,{role:'status'});form.append(status);
    const search=el(d,'input','xom-grid-input',undefined,{type:'search',placeholder:this.msg.uniqueSearch,'aria-label':this.msg.uniqueSearch});const searchWrap=searchAdornment(d,el(d,'div','xom-grid-distinct-search'),search);form.append(searchWrap);searchWrap.hidden=search.hidden=cfg.search===false;
    const allWrap=el(d,'label','xom-grid-multi-option xom-grid-multi-all');const all=el(d,'input','xom-grid-check',undefined,{type:'checkbox'});allWrap.append(all,d.createTextNode(this.msg.uniqueAll));allWrap.hidden=cfg.checkAll===false;form.append(allWrap);
    const valuesNode=el(d,'div','xom-grid-multi-values',undefined,{role:'group','aria-label':'Filter values'});form.append(valuesNode);
    const buttons=el(d,'div','xom-grid-filter-actions'), apply=decorateIconButton(el(d,'button','xom-grid-btn xom-grid-primary',this._filterLabel('apply','Áp dụng'),{type:'submit'}),'check'), clear=decorateIconButton(el(d,'button','xom-grid-btn',this._filterLabel('clear','Xóa lọc'),{type:'button'}),'filter-clear');
    apply.disabled=true;all.disabled=true;search.disabled=true;buttons.append(apply,clear);form.append(buttons);popup.append(form);
    const remote=!!(this.dataSource.options?.serverPaging||this.dataSource.options?.serverFiltering||this.dataSource.options?.serverGrouping), dedicated=cfg.dataSource!=null||Array.isArray(cfg.values)||Array.isArray(c.values);
    const data=cfg.values??c.values??cfg.dataSource;
    const existing=fieldFilters(this._baseFilter(),c.field).filter(f=>f.operator==='eq'||f.operator==='isnull');
    let choices=[],checked=new Set(),shown=[];
    const key=v=>v==null?'null':v instanceof Date?'date:'+v.toISOString():typeof v+':'+String(v);
    const sync=()=>{const total=shown.length, num=shown.filter(x=>checked.has(x.key)).length;all.checked=total>0&&num===total;all.indeterminate=num>0&&num<total;all.disabled=!total;apply.disabled=!checked.size};
    const render=()=>{
      const q=search.value.trim().toLocaleLowerCase();shown=choices.filter(x=>!q||x.label.toLocaleLowerCase().includes(q));valuesNode.replaceChildren();
      if(!shown.length){valuesNode.append(el(d,'p','xom-grid-multi-note',this.msg.uniqueNone));sync();return}
      // Each menu is capped by filterMaxValues rather than creating an unbounded DOM.
      for(const item of shown.slice(0,2000)){
        const label=el(d,'label','xom-grid-multi-option'),cb=el(d,'input','xom-grid-check',undefined,{type:'checkbox'});cb.checked=checked.has(item.key);
        cb.addEventListener('change',()=>{if(cb.checked)checked.add(item.key);else checked.delete(item.key);sync()});label.append(cb,d.createTextNode(item.label));valuesNode.append(label);
      }
      sync();
    };
    search.addEventListener('input',render);
    all.addEventListener('change',()=>{for(const item of shown)if(all.checked)checked.add(item.key);else checked.delete(item.key);render()});
    clear.addEventListener('click',()=>{this._columnMenuAction(c,()=>this._setFieldFilter(c.field,null))});
    form.addEventListener('submit',e=>{
      e.preventDefault();if(!checked.size)return;
      const chosen=choices.filter(x=>checked.has(x.key));
      // On a complete local list, selecting every value means no column restriction.
      const unrestricted=!remote&&!dedicated&&chosen.length===choices.length;
      const filters=chosen.map(x=>x.value==null?{field:c.field,operator:'isnull'}:{field:c.field,operator:'eq',value:x.value});
      this._columnMenuAction(c,()=>this._setFieldFilter(c.field,unrestricted?null:filters.length===1?filters[0]:{logic:'or',filters}));
    });
    const populate=(rows,paired=false)=>{
      if(!live())return;
      const seen=new Map(),max=Math.max(1,Math.min(2000,Number(this.options.filterMaxValues??2000)||2000));
      let overLimit=false;
      const add=(value,label)=>{
        if(value!==null&&value!==undefined&&type==='date'&&!(value instanceof Date)){const parsed=this.kendo.parseDate?.(value);if(parsed)value=parsed}
        if(type==='number'&&typeof value==='string')value=parseNumeric(value);
        if(value instanceof Date&&Number.isNaN(+value)||Number.isNaN(value))return;
        if(type==='boolean'&&typeof value==='string')value=value==='true';
        const k=key(value);if(seen.has(k))return;
        if(seen.size>=max){overLimit=true;return}
        seen.set(k,{key:k,value:value??null,label:String(label??(value==null?'(Empty)':this._format(value,c)))});
      };
      for(const item of list(rows)){
        const pairedValue=paired&&item&&typeof item==='object'&&('value' in item);
        const value=pairedValue?item.value:item&&typeof item==='object'&&!(item instanceof Date)?fieldValue(item,cfg.dataValueField??c.field):item;
        const label=pairedValue?item.text:cfg.dataTextField&&item&&typeof item==='object'?fieldValue(item,cfg.dataTextField):undefined;
        add(value,label);
      }
      for(const f of existing)add(f.operator==='isnull'?null:f.value); // preserve selected values absent from loaded response
      choices=[...seen.values()].sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true,sensitivity:'base'}));
      if(existing.length)checked=new Set(existing.map(f=>key(f.operator==='isnull'?null:f.value)));else checked=new Set(choices.map(x=>x.key));
      status.textContent=overLimit?this.msg.uniqueLimit:remote&&!dedicated?(this._remoteVirtual?'Available values in the loaded visible window':this.msg.uniquePage):'';
      status.hidden=!status.textContent;
      search.disabled=false;render();this._layoutColumnMenu();
      // Never apply incomplete distinct lists: filtering by truncated values could drop data.
      if(overLimit){apply.disabled=true;search.disabled=true;all.disabled=true;valuesNode.querySelectorAll('input').forEach(x=>x.disabled=true)}
    };
    if(Array.isArray(data))populate(data,true);
    else if(data!=null){
      let source;
      try{source=isDataSource(data)?data:new this.kendo.data.DataSource(data);const loading=source.fetch();Promise.resolve(loading).then(()=>populate(source.data(),true)).catch(e=>{if(live())status.textContent=statusError(e)});}catch(e){status.textContent=statusError(e)}
    }else populate(remote?this._allRows??[]:this.dataSource.data(),false);
  }
  _closePopup(focus=false){if(!this.popup)return;const a=this.popupAnchor;destroyFilterControls(this,'menu');this.popup.remove();this.popup=null;this.popupAnchor=null;this._popupRoot=null;this._popupChild=null;this._popupInvoker=null;a?.setAttribute('aria-expanded','false');a?.removeAttribute('aria-controls');if(focus&&a?.isConnected)a.focus({preventScroll:true})}
  _dragStart(e){
    const th=e.target.closest('th[data-col-key]');if(!th||!th.draggable)return;
    const c=this._column(th.dataset.colKey);if(!c)return;this._dragColumn=c;th.classList.add('xom-grid-dragging');e.dataTransfer?.setData('text/plain',c._key);if(e.dataTransfer)e.dataTransfer.effectAllowed='move';
  }
  _dragOver(e){
    if(!this._dragColumn)return;const th=e.target.closest('th[data-col-key]'),group=e.target.closest('.xom-grid-groupbar');
    if(group&&this.options.groupable||th&&this.options.reorderable){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';this.node.querySelectorAll('.xom-grid-drop-target').forEach(n=>n.classList.remove('xom-grid-drop-target'));(group??th).classList.add('xom-grid-drop-target')}
  }
  _drop(e){
    if(!this._dragColumn)return;const c=this._dragColumn,group=e.target.closest('.xom-grid-groupbar'),th=e.target.closest('th[data-col-key]');
    if(group&&this.options.groupable){e.preventDefault();this._groupColumn(c)}
    else if(th&&this.options.reorderable){e.preventDefault();const to=this.columns.indexOf(this._column(th.dataset.colKey));this.reorderColumn(to,c)}
    this._dragCleanup();
  }
  _dragCleanup(){this._dragColumn=null;this.node.querySelectorAll('.xom-grid-drop-target,.xom-grid-dragging').forEach(n=>n.classList.remove('xom-grid-drop-target','xom-grid-dragging'))}
  _resizeStart(e){this._sizing.start(e)}
  resizeColumn(ref,width){return this._sizing.resizeColumn(ref,width)}
  autoFitColumns(refs){return this._sizing.autoFitColumns(refs==null?undefined:list(refs))}
  _headerWidth(c){return this._sizing.columnWidth(c)}
  autoFitColumn(ref){return this._sizing.autoFitColumns(ref==null?undefined:[ref])}
  resizeRow(row,height){return this._sizing.resizeRows([row],height)}
  resizeRows(rows,height){return this._sizing.resizeRows(rows,height)}
  autoFitRow(row){return this._sizing.autoFitRows(row==null?undefined:[row])}
  autoFitRows(rows){return this._sizing.autoFitRows(rows)}
  resetRowHeight(row){return this._sizing.resetRows(row==null?undefined:[row])}
  reorderColumn(dest,ref){
    const c=this._column(ref),old=this.columns.indexOf(c);if(!c||this._edit||!Number.isInteger(dest)||dest<0||dest>=this.columns.length||old===dest)return;
    if(this._emit('columnReorder',{column:c,oldIndex:old,newIndex:dest}))return;
    this.columns.splice(old,1);this.columns.splice(dest,0,c);this.refresh();
  }
  hideColumn(ref){for(const r of Array.isArray(ref)?ref:[ref]){const c=this._column(r);if(c&&!c.hidden&&this._visible().length>1&&!this._edit&&!this._emit('columnHide',{column:c})){c.hidden=true;this.refresh()}}}
  showColumn(ref){for(const r of Array.isArray(ref)?ref:[ref]){const c=this._column(r);if(c&&c.hidden&&!this._edit&&!this._emit('columnShow',{column:c})){c.hidden=false;this.refresh()}}}
  lockColumn(ref){const c=this._column(ref);if(c&&!c.locked&&!this._edit&&!this._emit('columnLock',{column:c})){c.locked=true;this.refresh()}}
  unlockColumn(ref){const c=this._column(ref);if(c&&c.locked&&!this._edit&&!this._emit('columnUnlock',{column:c})){c.locked=false;this.refresh()}}
  expandRow(row){
    const n=nodeOf(row,this.$),model=this.dataItem(n),key=n?.dataset.rowKey;
    if(!model||!key||this.expanded.has(key)||!(this.options.detailTemplate||this.options.detailInit))return;
    this.expanded.add(key);this._renderDetail(n,model,key);
    const detail=n.nextElementSibling;const b=n.querySelector('[data-action="toggleDetail"]');if(b){b.setAttribute('aria-expanded','true');b.setAttribute('aria-label',this.msg.collapse+' '+this.msg.details);b.title=b.getAttribute('aria-label');decorateIconButton(b,{name:'chevron-down',only:true})}
    this._emit('detailExpand',{masterRow:this.$(n),detailRow:this.$(detail)});
  }
  collapseRow(row){
    const n=nodeOf(row,this.$),key=n?.dataset.rowKey;if(!key||!this.expanded.has(key))return;
    const detail=n.nextElementSibling;this._emit('detailCollapse',{masterRow:this.$(n),detailRow:this.$(detail)});
    if(detail?.dataset.detailFor===key){this.kendo.destroy?.(detail);detail.remove()}this.expanded.delete(key);
    const b=n.querySelector('[data-action="toggleDetail"]');if(b){b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',this.msg.expand+' '+this.msg.details);b.title=b.getAttribute('aria-label');decorateIconButton(b,{name:'chevron-right',directional:true,only:true})}
  }
  _mode(){
    if(!this.options.editable)return null;
    return typeof this.options.editable==='string'?this.options.editable:configObject(this.options.editable).mode??'incell';
  }
  _editable(c,model){
    if(!c?.field||c.command||c.selectable||c.editable===false)return false;
    if(typeof c.editable==='function'&&!c.editable(model))return false;
    const f=this._fieldConfig(c.field);return f.editable!==false&&(!model?.editable||model.editable(c.field));
  }
  _toolbarAction(name,btn,event){
    const command=btn._xomCommand;
    if(typeof command?.click==='function'){command.click.call(this,{sender:this,preventDefault:()=>event.preventDefault(),originalEvent:event});return}
    switch(name){case 'create':this.addRow();break;case 'save':this.saveChanges();break;case 'cancel':this.cancelChanges();break;case 'excel':this.saveAsExcel().catch(e=>this._exportError(e));break;case 'pdf':this.saveAsPDF().catch(e=>this._exportError(e));break;case 'csv':this.saveAsCSV().catch(e=>this._exportError(e));break;default:this._emit(name,{originalEvent:event})}
  }
  _command(name,btn,event,row,model){
    const cmd=btn._xomCommand;
    if(typeof cmd?.click==='function'){const e=this.$.Event(event);e.sender=this;e.dataItem=model;e.currentTarget=btn;cmd.click.call(this,e);return}
    if(name==='edit')this.editRow(row);
    else if(name==='destroy')this.removeRow(row,{confirm:true});
    else this._emit(name,{model,row:this.$(row),originalEvent:event});
  }
  _holdChanges(fn){
    // Core autoSync is synchronous at model-change time. Suppress it only
    // around our atomic mutations; restore shared-source options immediately.
    // Commit via an awaited sync after validation (never send blank creates).
    const cfg=this.dataSource.options, autoSync=cfg?.autoSync;
    this._hold++;if(autoSync)cfg.autoSync=false;
    try{return fn()}finally{if(autoSync)cfg.autoSync=autoSync;this._hold--}
  }
  _editor(container,c,model){
    const field=c.field,f=this._fieldConfig(field),type=this._fieldType(field),original=cloneDate(fieldValue(model,field));let input,entry;
    if(typeof c.editor==='function'){
      c.editor(this.$(container),{field,model,format:c.format,values:c.values,popupContainer:container.closest('.xom-grid-editor-dialog')??null});
      input=Array.from(container.querySelectorAll('input,select,textarea')).find(n=>n.name===field)??container.querySelector('input,select,textarea');
      if(!input)throw new Error('Custom editor must create an input, select or textarea.');
      if(!input.name)input.name=field;
      const widget=getEditorWidget(this,input);
      if(!input.value&&!widget&&input.type!=='checkbox'&&!input.matches('select'))input.value=this._inputFilterValue(original,type);
      entry={input,widget,original};
    }else{
      entry=createDefaultEditor(this,c,type,original);input=entry.input;
      input.name=field;container.append(input);
    }
    const validation=f.validation??c.validation??{};
    if(validation.required===true)input.required=true;
    for(const attr of ['min','max','step','maxlength','minlength','pattern'])if(validation[attr]!=null&&typeof validation[attr]!=='function')input.setAttribute(attr,String(validation[attr]));
    input.setAttribute('aria-label',c.title??field);
    return {...entry,container,c,type,validation};
  }
  _widgetValue(input,field,onlyFind=false){
    const widget=getEditorWidget(this,input);
    return widget?{found:true,value:onlyFind?undefined:widget.value()}:{found:false};
  }
  _readEditor(entry){
    if(entry.kind)return readDefaultEditor(this,entry);
    const {input,c,type}=entry;const widget=this._widgetValue(input,c.field);
    if(widget.found){
      if(input.validity?.customError)return NaN;
      const v=widget.value;
      if(type==='number'&&typeof v==='string')return parseNumeric(v);
      if(type==='boolean'&&typeof v==='string')return v==='true';
      return cloneDate(v);
    }
    if(c.values){const v=list(c.values).find(x=>String(x.value)===input.value);return v?v.value:input.value}
    if(input.type==='checkbox')return input.checked;
    if(input.type==='number'||type==='number')return parseNumeric(input.value);
    if(input.type==='date'||type==='date')return parseDateInput(input.value);
    if(input.multiple)return Array.from(input.selectedOptions).map(o=>o.value);
    return input.value;
  }
  _editorError(entry,msg){
    const old=entry.container.querySelector('.xom-grid-validation');old?.remove();
    entry.input.setAttribute('aria-invalid',String(!!msg));markEditorInvalid(entry,!!msg);
    if(msg)entry.container.append(el(this.doc,'div','xom-grid-validation',msg,{role:'alert'}));
  }
  _validate(entry,value){
    let msg='';
    if(Number.isNaN(value)||value instanceof Date&&Number.isNaN(+value))msg=this.msg.invalid;
    if(entry.input.required&&(value==null||value===''||Array.isArray(value)&&!value.length))msg=this.msg.required;
    if(!msg&&!entry.input.checkValidity())msg=entry.input.validationMessage||this.msg.invalid;
    if(!msg)msg=editorValidationMessage(this,entry,value);
    if(!msg)for(const [key,rule] of Object.entries(entry.validation??{}))if(typeof rule==='function'){
      try{const result=rule(this.$(entry.input));if(result===false){msg=entry.input.getAttribute('data-'+key+'-msg')??this.msg.invalid;break}if(typeof result==='string'&&result){msg=result;break}}catch(e){msg=statusError(e);break}
    }
    this._editorError(entry,msg);return !msg;
  }
  _editButtons(container){
    const wrap=el(this.doc,'div','xom-grid-edit-actions');const save=this._button(this.msg.update,'editSave');save.classList.add('xom-grid-primary');wrap.append(save,this._button(this.msg.cancel,'editCancel'));container.append(wrap)
  }
  _startEdit(model,row,mode,cell=null,isNew=false){
    if(this._edit||!model||(!isNew&&configObject(this.options.editable).update===false))return false;
    if(this._emit('beforeEdit',{model}))return false;
    this._sizing.cancel();
    const d=this.doc,entries=[];let popup=null,container=row,footer=null;
    try{
      if(mode==='popup'){
        popup=el(d,typeof d.createElement('dialog').showModal==='function'?'dialog':'div','xom-grid-editor-dialog',undefined,{role:'dialog','aria-label':isNew?this.msg.create:this.msg.edit,'aria-modal':'true'});
        const panel=el(d,'div','xom-grid-editor-panel');panel.append(el(d,'h2','xom-grid-editor-title',isNew?this.msg.create:this.msg.edit));
        const fields=el(d,'div','xom-grid-editor-fields');panel.append(fields);popup.append(panel);
        for(const c of this.columns.filter(x=>!x.hidden&&this._editable(x,model))){
          const label=el(d,'label','xom-grid-editor-field');label.append(el(d,'span','xom-grid-editor-label',c.title??c.field));
          const inputWrap=el(d,'div','xom-grid-editor-control');label.append(inputWrap);fields.append(label);entries.push(this._editor(inputWrap,c,model));
        }
        footer=el(d,'div','xom-grid-popup-footer');this._editButtons(footer);panel.append(footer);this.node.append(popup);
        popup.addEventListener('cancel',e=>{e.preventDefault();if(!entries.some(editorPopupOpen))this.cancelRow()});
        if(popup.showModal)popup.showModal();else popup.classList.add('xom-grid-editor-fallback');
        container=popup;
      }else if(mode==='incell'){
        const c=this._column(cell?.dataset.colKey);if(!this._editable(c,model))return false;
        cell.replaceChildren();cell.classList.add('xom-grid-editing-cell');entries.push(this._editor(cell,c,model));this._editButtons(cell);container=cell;
      }else{
        if(!row)return false;
        for(const td of row.querySelectorAll('td[data-col-key]')){
          const c=this._column(td.dataset.colKey);
          if(this._editable(c,model)){td.replaceChildren();entries.push(this._editor(td,c,model))}
          else if(c?.command){td.replaceChildren();this._editButtons(td);footer=td}
        }
        if(!footer){const last=row.lastElementChild;if(last)this._editButtons(last)}
      }
      if(!entries.length){if(popup){popup.close?.();popup.remove()}this.refresh();return false}
      for(const entry of entries)if(entry.kind)mountDefaultEditor(this,entry,popup);
      // Capture before Core closes its sub-popup on Enter/Escape: these
      // keystrokes belong to the calendar/list, not to save/cancel the row.
      const captureKey=e=>{
        if((e.key==='Enter'||e.key==='Escape')&&entries.some(editorPopupOpen))e._xomEditorPopupKey=true;
      };
      container.addEventListener('keydown',captureKey,true);
      this._edit={model,row,mode,entries,container,popup,captureKey,isNew,saving:false,dirtyBefore:model.dirty,dirtyFieldsBefore:model.dirtyFields?{...model.dirtyFields}:null};
      if(row)row.classList.add('xom-grid-editing-row');
      if(this._emit('edit',{model,container:this.$(container),row:this.$(row??[])})){this.cancelRow({silent:true});return false}
      editorFocus(entries[0]);return true;
    }catch(e){for(const entry of entries)try{entry.cleanup?.()}catch{}try{this.kendo.destroy?.(popup??row)}catch{}if(popup){try{popup.close?.()}catch{}popup.remove()}this._edit=null;this._error=statusError(e);this._status();this.refresh();return false}
  }
  editCell(cell){
    const n=nodeOf(cell,this.$);if(!n||this._mode()!=='incell'||!this.tbodyNode.contains(n))return;
    const row=n.closest('tr[data-row-key]');return this._startEdit(this.dataItem(row),row,'incell',n)
  }
  editRow(row){
    if(!this._mode())return;
    const n=nodeOf(row,this.$);if(!n||!this.tbodyNode.contains(n))return;
    if(this._mode()==='incell'){const td=Array.from(n.querySelectorAll('td[data-col-key]')).find(x=>this._editable(this._column(x.dataset.colKey),this.dataItem(n)));if(td)return this.editCell(td);return}
    return this._startEdit(this.dataItem(n),n,this._mode()==='popup'?'popup':'inline')
  }
  addRow(){
    if(!this._mode()||this._edit||configObject(this.options.editable).create===false)return;
    let model;
    this._holdChanges(()=>{model=this.dataSource.insert(0,{})});
    this.refresh();
    const row=Array.from(this.tbodyNode.querySelectorAll('tr[data-row-key]')).find(n=>this.models.get(n.dataset.rowKey)===model);
    // A new model filtered out by the current view remains editable in a popup.
    let started=false;
    if(this._mode()==='popup'||!row)started=this._startEdit(model,row??null,'popup',null,true);
    else if(this._mode()==='incell'){
      const c=Array.from(row.querySelectorAll('td[data-col-key]')).find(n=>this._editable(this._column(n.dataset.colKey),model));
      if(c)started=this._startEdit(model,row,'incell',c,true);
      else started=this._startEdit(model,row,'inline',null,true);
    }else started=this._startEdit(model,row,'inline',null,true);
    if(!started&&list(this.dataSource.data()).includes(model)){
      this._holdChanges(()=>this.dataSource.cancelChanges(model));this.refresh();
    }
    return started;
  }
  _finishEditor({refresh=true}={}){
    const edit=this._edit;if(!edit)return;
    // Kendo Core widgets created by custom editors must not leak body popups.
    edit.container?.removeEventListener('keydown',edit.captureKey,true);
    for(const entry of edit.entries)try{entry.cleanup?.();this.kendo.destroy?.(entry.container)}catch{}
    if(edit.popup){try{edit.popup.close?.()}catch{}edit.popup.remove()}
    this._edit=null;if(refresh)this.refresh();
  }
  async saveRow(){
    const edit=this._edit;if(!edit||edit.saving)return false;
    const ds=this.dataSource,loaded=flattenView(ds.data(),!!ds.options?.serverGrouping&&this._groups().length>0);
    if(!loaded.includes(edit.model)&&(!edit.model?.uid||ds.getByUid?.(edit.model.uid)!==edit.model)){
      this._failedOperation=null;this._error='This record was replaced by a data refresh. Cancel the edit and reopen the record.';this._status();return false;
    }
    const values={};let valid=true;
    for(const entry of edit.entries){const v=this._readEditor(entry);if(!this._validate(entry,v))valid=false;if(!same(fieldValue(edit.model,entry.c.field),v))values[entry.c.field]=v}
    if(!valid){const invalid=edit.entries.find(x=>x.input.getAttribute('aria-invalid')==='true');if(invalid)editorFocus(invalid);return false}
    if(this._emit('save',{model:edit.model,container:this.$(edit.container),values}))return false;
    edit.saving=true;this._error=null;
    try{
      // Core model.set tracks dirty fields and creates change notifications.
      this._holdChanges(()=>{for(const [f,v] of Object.entries(values))setField(edit.model,f,v)});
      const batch=!!this.dataSource.options?.batch;
      const syncNow=!!this.dataSource.options?.autoSync||(edit.mode!=='incell'&&!batch);
      if(syncNow&&this.dataSource.hasChanges?.())await Promise.resolve(this.dataSource.sync());
      if(edit.mode==='incell')this._emit('cellClose',{model:edit.model,container:this.$(edit.container),type:'save'});
      this._finishEditor();return true;
    }catch(e){
      this._error=statusError(e);this._failedOperation='sync';this._status();edit.saving=false;
      // Keep editor and DataSource dirty state intact; explicit retry/cancel.
      return false;
    }
  }
  cancelRow({silent=false}={}){
    const edit=this._edit;if(!edit||edit.saving)return false;
    if(!silent&&this._emit('cancel',{model:edit.model,container:this.$(edit.container)}))return false;
    this._holdChanges(()=>{
      // Only revert this model. Other pending batch edits remain untouched.
      if(edit.isNew){if(edit.model.isNew?.())this.dataSource.cancelChanges?.(edit.model);else this.dataSource.remove(edit.model)}
      else {for(const entry of edit.entries)if(!same(fieldValue(edit.model,entry.c.field),entry.original))setField(edit.model,entry.c.field,entry.original);if(typeof edit.dirtyBefore==='boolean')edit.model.dirty=edit.dirtyBefore;if(edit.dirtyFieldsBefore)edit.model.dirtyFields={...edit.dirtyFieldsBefore}}
    });
    if(edit.mode==='incell')this._emit('cellClose',{model:edit.model,container:this.$(edit.container),type:'cancel'});
    this._error=null;this._finishEditor();return true
  }
  closeCell(isCancel=false){return isCancel?this.cancelRow():this.saveRow()}
  async removeRow(row,{confirm=false}={}){
    if(this._remoteVirtual)return false;
    if(this._edit||configObject(this.options.editable).destroy===false)return false;
    const n=nodeOf(row,this.$),model=this.dataItem(n);if(!model)return false;
    const cfg=configObject(this.options.editable);
    if(confirm&&cfg.confirmation!==false&&!this.win.confirm(typeof cfg.confirmation==='string'?cfg.confirmation:this.msg.confirmDelete))return false;
    if(this._emit('remove',{model,row:this.$(n)}))return false;
    this.selected.delete(this._rowId(model));this._holdChanges(()=>this.dataSource.remove(model));
    try{
      if((!this.dataSource.options?.batch||this.dataSource.options?.autoSync)&&this.dataSource.hasChanges?.())await Promise.resolve(this.dataSource.sync());
      this.refresh();return true
    }catch(e){this._error=statusError(e);this._failedOperation='sync';this.refresh();return false}
  }
  async saveChanges(){
    if(this._remoteVirtual)return false;
    if(this._emit('saveChanges',{}))return false;
    if(this._edit&&!await this.saveRow())return false;
    try{await Promise.resolve(this.dataSource.sync());this._error=null;this.refresh();return true}
    catch(e){this._error=statusError(e);this._failedOperation='sync';this._status();return false}
  }
  cancelChanges(){
    if(this._remoteVirtual)return false;
    if(this._edit){if(this._edit.saving)return;this._finishEditor({refresh:false})}
    this._holdChanges(()=>this.dataSource.cancelChanges?.());this._error=null;this.refresh()
  }
  setDataSource(source,state=null){
    if(this._edit)throw new Error('Save or cancel the active edit before replacing the DataSource.');
    this._sizing.replaceSource(state);
    this._sourceInput=source;this.options.dataSource=source;this.clearSelection();this.expanded.clear();this.collapsedGroups.clear();
    this._attachSource(source,state);if(!this._columnsSpecified)this.columns=[];this.contentNode.scrollTop=0;
    if(this.options.autoBind!==false)this._readInitial();else this.refresh();
  }
  getOptions(){
    const ds=this.dataSource, dataSource={...ds.options,schema:unguardReportSchema(ds.options?.schema),page:ds.page(),pageSize:ds.pageSize(),sort:ds.sort(),filter:ds.filter(),group:ds.group(),aggregate:ds.aggregate?.()};
    if(!ds.options?.serverPaging&&!ds.options?.serverFiltering&&!ds.options?.serverGrouping&&!ds.options?.transport?.read)dataSource.data=ds.data()?.toJSON?.()??list(ds.data());
    return {...this.options,columns:restoreColumns(this.columns),dataSource,gridState:{...this._sizing.state(),searchValue:this._searchValue,baseFilter:this._baseFilter(),searchDescriptor:this._searchDescriptor,...(this._remoteVirtual?{virtualIndex:this._remoteVirtual.firstVisible,...(this._remoteVirtual.grouped?{virtualExpansion:this._remoteVirtual.expansionState()}:{})}:{})}};
  }
  setOptions(options={}){
    if(this._edit)throw new Error('Save or cancel the active edit before reconfiguring the grid.');
    this._rowFilterDebounce.cancelAll();this._cancelSearchTimer();this._searchComposition=null;
    this.options={...this.options,...options};this._sizing.reconfigure(options);this.msg={...defaultMessages,...this.options.messages};
    if(own(options,'columns')){this._columnsSpecified=!!options.columns?.length;this.columns=flattenColumns(options.columns??[])}
    if(own(options,'selectable')||own(options,'persistSelection'))this.clearSelection();
    this._setStyle();this.contentNode.classList.toggle('xom-grid-scroll-off',this.options.scrollable===false);
    this.contentNode.tabIndex=this.options.navigatable?0:-1;
    if(own(options,'dataSource'))this.setDataSource(options.dataSource,options.gridState);else if(this._remoteVirtual||configObject(configObject(this.options.scrollable).virtual).remote===true){const state=options.gridState??(this._remoteVirtual?{virtualIndex:this._remoteVirtual.firstVisible,...(this._remoteVirtual.grouped?{virtualExpansion:this._remoteVirtual.expansionState()}:{})}:null);this._configureRemoteVirtual(state);if(this.options.autoBind!==false)this._readInitial();else this.refresh()}else this.refresh();
  }
  resize(){if(this._destroyed)return;this._applySticky();this._sizing.updateColumnHandles();this._sizing.queueRowHandles();this._onScroll()}
  async _exportSelection(options){
    if(!options.selectedOnly)return this._exportRows(!!options.allPages);
    if(!this.selected.size)throw new Error(this.msg.noSelection);
    const ds=this.dataSource, remote=ds.options?.serverPaging||ds.options?.serverFiltering||ds.options?.serverSorting||ds.options?.serverGrouping;
    const selectedKeys=new Set([...this.selected.values()].map(x=>x.rowKey));
    if(this._remoteVirtual){const rv=this._remoteVirtual;if(rv.invalid||rv.error)throw new Error('Remote virtual data is unavailable.');const loaded=[...rv.cache.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([,p])=>p.rows).filter(m=>selectedKeys.has(this._rowId(m)));if(loaded.length!==selectedKeys.size)throw new Error('Some selected virtual rows are no longer cached. Use a server export endpoint.');return loaded}
    // Current filtered/sorted set only. Remote cross-page selections require
    // stable IDs; never silently export a subset when selected rows went missing.
    const candidates=await this._exportRows(remote&&!this.options.persistSelection?false:true);
    const selected=candidates.filter(model=>selectedKeys.has(this._rowId(model)));
    if(selected.length!==selectedKeys.size)throw new Error('One or more selected rows are outside the current data query. Clear the selection or change the filter.');
    return selected;
  }
  async _exportRows(allPages){
    if(this._remoteVirtual){const rv=this._remoteVirtual;if(allPages)throw new Error('Remote virtual all-pages export requires a dedicated server export endpoint.');if(rv.invalid||rv.error||rv.total===null)throw new Error('Remote virtual page is unavailable.');if(rv.total===0)return [];const page=rv.cache.get(Math.floor(rv.firstVisible/rv.size));if(!page)throw new Error('Wait for the current virtual page to load.');if(rv.grouped&&!page.rows.length)throw new Error('This logical page has no records. Expand groups or use a dedicated server export endpoint.');return page.rows.slice()}
    if(this._reportReadPending||this._reportInvalid||this._reportTotalsStale||this.dataSource.options?.groupPaging)throw new Error('Server report data unavailable; refresh a valid query before exporting.');
    const groups=this._groups();
    if(!allPages)return flattenView(this.dataSource.view(),groups.length>0);
    const ds=this.dataSource;
    if(ds.options?.serverPaging||ds.options?.serverFiltering||ds.options?.serverSorting||ds.options?.serverGrouping||ds.options?.serverAggregates){
      // A separate DataSource keeps the user on the same page and never
      // mutates the original view or dirty batch. Limit the export payload.
      if(ds.hasChanges?.())throw new Error('Save or cancel changes before exporting remote data.');
      const total=Number(ds.total()??0),limit=Number(this.options.exportMaxRows??100000);
      if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(limit)||limit<0||total>limit)throw new Error('Export exceeds the configured row limit or has an invalid total.');
      const cfg={...ds.options,schema:unguardReportSchema(ds.options?.schema),page:1,pageSize:Math.max(1,total),sort:ds.sort(),filter:ds.filter(),group:ds.group(),aggregate:ds.aggregate?.()};
      // Core DataSource.options.transport may omit dynamic transport object;
      // custom function transport is passed explicitly when supplied.
      if(!cfg.transport?.read)throw new Error('Remote all-pages export requires a readable transport.');
      // Do not export callbacks with side effects registered on the live source.
      for(const event of ['change','error','requestStart','requestEnd','progress','sync','push'])delete cfg[event];
      const guard=reportReaderGuard(cfg),copy=new this.kendo.data.DataSource(cfg);
      let failure=null;
      copy.bind('error',e=>{failure=String(statusError(e))});
      if(guard){guard.source=copy;copy.bind('requestEnd',e=>{if(e.type==='read')guard.mark(e.response,reportQuery(copy),null)})}
      try{
        await Promise.resolve(copy.read());
        if(failure)throw new Error(failure);
        validateReportView(copy);
        const data=flattenView(copy.view(),groups.length>0),reported=Number(copy.total()??0);
        if(!Number.isSafeInteger(reported)||reported!==total||reported>limit||data.length!==reported)throw new Error('Server returned a partial export or changed its total; retry or use a server export endpoint.');
        return data;
      }finally{copy.unbind()}
    }
    const data=list(ds.data());
    if(this.kendo.data.Query?.process){const result=this.kendo.data.Query.process(data,{sort:ds.sort(),filter:ds.filter(),group:ds.group(),aggregate:ds.aggregate?.()});return flattenView(result.data,groups.length>0)}
    if(ds.filter?.()||ds.sort?.()?.length||groups.length)throw new Error('All-pages filtering requires the Core Query API.');
    return data;
  }
  async saveAsExcel(){
    const options=configObject(this.options.excel);
    const rows=await this._exportSelection(options);
    const columns=this.columns;
    if(this._emit('excelExport',{data:rows,columns,workbook:null}))return null;
    const {saveExcel}=await import('./grid-export.js');
    return saveExcel({...options,columns,rows,fileName:options.fileName??'Grid.xlsx',excel:options,culture:this.kendo.culture?.()?.name});
  }
  async saveAsPDF(){
    const options=configObject(this.options.pdf);
    const rows=await this._exportSelection(options);
    const columns=this.columns;
    if(this._emit('pdfExport',{data:rows,columns}))return null;
    const {savePdf}=await import('./grid-export.js');
    return savePdf({...options,columns,rows,fileName:options.fileName??'Grid.pdf',pdf:options,culture:this.kendo.culture?.()?.name});
  }
  async saveAsCSV(){
    const options=configObject(this.options.csv), rows=await this._exportSelection(options), columns=this.columns;
    if(this._emit('csvExport',{data:rows,columns}))return null;
    const {saveCsv}=await import('./grid-export.js');return saveCsv({...options,columns,rows,fileName:options.fileName??'Grid.csv',csv:options,culture:this.kendo.culture?.()?.name});
  }
  _exportError(e){this._error=statusError(e);this._failedOperation='export';this._status();this._emit('error',{errorThrown:e});}
  destroy(){
    if(this._destroyed)return;
    this._destroyed=true;this._remoteVirtual?.dispose();
    if(this._edit){if(this._edit.saving)this._finishEditor({refresh:false});else this.cancelRow({silent:true})}
    this._closePopup();destroyFilterControls(this);this._sizing.destroy();this.resizeObserver?.disconnect();
    if(this._scrollRAF)this.win.cancelAnimationFrame(this._scrollRAF);
    this._cancelSearchTimer();this._rowFilterDebounce.cancelAll();this._searchComposition=null;
    for(const f of this.listeners.splice(0))f();
    if(this._dsHandlers)for(const [name,handler] of Object.entries(this._dsHandlers))this.dataSource.unbind(name,handler);
    this.events.clear();
    // Destroy child widgets before restoring original element, excluding
    // this grid instance itself (xomGrid is not registered under Core.ui).
    for(const row of this.tbodyNode.querySelectorAll('.xom-grid-detail-content'))try{this.kendo.destroy?.(row)}catch{}
    if(this.element.data('xomGrid')===this)this.element.removeData('xomGrid');
    if(this.element.data('kendoGrid')===this)this.element.removeData('kendoGrid');
    this.node.replaceChildren(...this._initial.html);this.node.className=this._initial.className;
    fitAttr(this.node,'style',this._initial.style);fitAttr(this.node,'role',this._initial.role);fitAttr(this.node,'aria-busy',this._initial.busy);fitAttr(this.node,'aria-label',this._initial.label);
    this.selected.clear();this.models.clear();
  }
}

export function installGrid($, kendo){
  if(!$?.fn||!kendo?.data?.DataSource)throw new Error('Xóm Grid requires jQuery and Kendo UI Core DataSource.');
  if($.fn.xomGrid?._xomGrid)return Grid;
  if($.fn.xomGrid)throw new Error('xomGrid is already registered by another library.');
  const plugin=function(options,...args){
    if(typeof options==='string'){
      if(!options||options.startsWith('_')||['constructor','__proto__','prototype'].includes(options))throw new Error('Invalid grid method.');
      let result, hasResult=false;
      this.each(function(){const instance=$(this).data('xomGrid');if(!instance)throw new Error('xomGrid has not been initialized.');const method=instance[options];if(typeof method!=='function')throw new Error('Unknown grid method: '+options);const r=method.apply(instance,args);if(!hasResult&&r!==undefined&&r!==instance){result=r;hasResult=true}});
      return hasResult?result:this;
    }
    this.each(function(){
      const old=$(this).data('xomGrid');
      if(old){old.setOptions(options??{});return}
      const instance=new Grid(this,options??{},{ $,kendo });$(this).data('xomGrid',instance);
      if(!$(this).data('kendoGrid')&&$.fn.kendoGrid===plugin)$(this).data('kendoGrid',instance);
    });
    return this;
  };
  Object.defineProperty(plugin,'_xomGrid',{value:true});
  $.fn.xomGrid=plugin;
  if(!$.fn.kendoGrid)$.fn.kendoGrid=plugin;
  return Grid;
}
