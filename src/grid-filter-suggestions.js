/** Independent bounded suggestion DataSource, using Apache-2.0 Core AutoComplete. */
const obj=v=>v&&typeof v==='object'?v:{};
const arr=v=>v==null?[]:Array.from(Array.isArray(v)||typeof v!=='string'&&typeof v.length==='number'?v:[v]);
const isSource=v=>!!v&&typeof v.data==='function'&&typeof v.filter==='function';
const fieldSafe=v=>typeof v==='string'&&v.length>0&&v.split('.').every(k=>/^[\w$-]+$/.test(k)&&!['__proto__','constructor','prototype'].includes(k));
const fieldValue=(item,field)=>!fieldSafe(field)?undefined:typeof item?.get==='function'?item.get(field):field.split('.').reduce((x,k)=>x?.[k],item);
const clamp=(v,d,min,max)=>v!=null&&Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.floor(Number(v)))):d;
const remoteSource=o=>!!(o?.transport?.read||o?.serverPaging||o?.serverFiltering||o?.serverGrouping||o?.serverSorting||o?.serverAggregates);
const validOperators=new Set(['contains','startswith','endswith']);
const controls=g=>g._filterControls??=new Map();

function filterLeaf(f){
  if(f?.filters){for(const item of f.filters){const found=filterLeaf(item);if(found)return found}return null}
  return f?.field==='text'?f:null;
}
function term(v,ignoreCase){return ignoreCase?String(v??'').toLowerCase():String(v??'')}
function boundedText(items,field,q,op,ignoreCase,max){
  const result=[],seen=new Set(),key=term(q,ignoreCase);
  for(const row of arr(items)){
    const text=row&&typeof row==='object'?fieldValue(row,field):row;
    if(typeof text!=='string'||text===''||seen.has(text))continue;
    const value=term(text,ignoreCase);
    if(!(op==='contains'?value.includes(key):op==='endswith'?value.endsWith(key):value.startsWith(key)))continue;
    seen.add(text);result.push({text});
    if(result.length>=max)break;
  }
  return result;
}
function planFor(g,col,scope){
  const fieldCfg=obj(col.filterable),cell=obj(fieldCfg.cell),global=obj(g.options.filterable);
  const menu=obj(fieldCfg.autocomplete);
  const cfg={...obj(global.autocomplete),...cell,...(scope==='menu'?menu:{})};
  if(global.autocomplete===false||scope==='row'&&cell.autocomplete===false||scope==='menu'&&fieldCfg.autocomplete===false)return null;
  const supplied=cfg.dataSource,field=cfg.dataTextField??col.field;
  // Never borrow the remote record transport or modify the Grid's DataSource.
  if(!fieldSafe(field)||supplied===g.dataSource||supplied==null&&(g._remoteVirtual||remoteSource(g.dataSource.options)))return null;
  const sourceOpts=isSource(supplied)?supplied.options:obj(supplied);
  const remote=supplied!=null&&!Array.isArray(supplied)&&remoteSource(sourceOpts);
  if(remote&&(!sourceOpts?.transport?.read||sourceOpts.serverFiltering!==true))return null;
  return {cfg,field,supplied,sourceOpts,remote,
    limit:clamp(cfg.maxSuggestions??g.options.filterMaxSuggestions,50,1,200),
    minLength:clamp(cfg.minLength,remote?2:1,1,100),delay:clamp(cfg.delay,200,0,5000),
    maxTermLength:clamp(cfg.maxTermLength,512,100,2048),timeout:clamp(cfg.requestTimeout,10000,1000,30000),
    operator:validOperators.has(cfg.suggestionOperator)?cfg.suggestionOperator:'startswith',
    ignoreCase:(cfg.ignoreCase??fieldCfg.ignoreCase??global.ignoreCase??true)!==false};
}
function localRows(g,plan){
  return plan.supplied==null?g.dataSource.data():Array.isArray(plan.supplied)?plan.supplied:isSource(plan.supplied)?plan.supplied.data():plan.sourceOpts.data??[];
}
function remoteRead(g,plan,q){
  const original=plan.sourceOpts,t=original.transport;
  // Copy only the explicitly supplied suggestion read. Never copy writes,
  // callbacks, grouping, aggregates or the runtime DataSource instance.
  const read=typeof t.read==='string'?{url:t.read,timeout:plan.timeout}:typeof t.read==='object'&&t.read!==null?{...t.read,timeout:Math.min(plan.timeout,clamp(t.read.timeout,plan.timeout,100,30000))}:t.read;
  const search={field:plan.field,operator:plan.operator,value:q,ignoreCase:plan.ignoreCase};
  const fixed=original.filter,filter=fixed?{logic:'and',filters:[Array.isArray(fixed)?{logic:'and',filters:fixed}:fixed,search]}:search;
  const source=new g.kendo.data.DataSource({
    transport:{read,...(typeof t.parameterMap==='function'?{parameterMap:t.parameterMap}:{})},...(original.type?{type:original.type}:{}),
    schema:original.schema,serverPaging:true,serverFiltering:true,page:1,pageSize:plan.limit
  });
  return Promise.resolve(source.query({page:1,pageSize:plan.limit,filter})).then(()=>boundedText(source.view(),plan.field,q,plan.operator,plan.ignoreCase,plan.limit));
}
function mark(c,state){
  if(c.disposed)return;
  c.input.dataset.suggestionState=state;
  c.input.title=state==='error'?'Suggestions unavailable; type your own filter value.':c.plan?.remote?'Server suggestions (limited); type any filter value.':'Suggestions (limited); type any filter value.';
}
function dispose(c){
  if(c.disposed)return;
  c.disposed=true;c.generation++;
  if(c.commitTimer!=null)c.grid.win.clearTimeout(c.commitTimer);
  c.cancelRead?.();
  if(c.onInput)c.input.removeEventListener('input',c.onInput);
  if(c.onEscape)c.input.removeEventListener('keydown',c.onEscape,true);
  if(c.widget)try{c.widget.destroy()}catch{}
  // Only remove a popup owned by this individual control.
  c.popupElement?.remove();c.popupParent?.remove();
}
function coreWidget(g,input){
  for(const name of ['AutoComplete','ComboBox','DropDownList','MultiSelect','DatePicker','DateTimePicker','NumericTextBox']){
    const w=g.$(input).data('kendo'+name);if(w)return w;
  }
  return null;
}
function queue(c){
  const g=c.grid;
  if(c.scope!=='row'||c.disposed||g._destroyed||!c.input.isConnected)return;
  if(c.commitTimer!=null)g.win.clearTimeout(c.commitTimer);
  c.commitTimer=g.win.setTimeout(()=>{
    c.commitTimer=null;
    if(!c.disposed&&!g._destroyed&&c.input.isConnected&&!c.input.disabled)g._applyRowFilter(c.input);
  },0);
}
function ownPopup(c){
  // Give the listbox a distinct accessible name from its input.
  c.widget?.ul?.attr('aria-label','Suggestions for '+(c.input.getAttribute('aria-label')??c.col.title??c.col.field));
  const popup=c.widget?.popup,element=popup?.element?.[0];
  if(!element)return;
  c.popupElement=element;
  const wrapper=popup.wrapper?.[0]??element.closest('.k-animation-container');
  if(c.scope==='menu'&&wrapper)wrapper.classList.add('hao-grid-filter-menu-list');
  if(wrapper&&wrapper!==element&&wrapper.classList.contains('k-animation-container'))c.popupParent=wrapper;
}
function bindControl(g,c){
  const w=c.widget;if(!w)return false;
  controls(g).set(c.input,c);ownPopup(c);
  w.wrapper?.addClass('hao-grid-filter-widget').removeClass('hao-grid-input');c.input.classList.remove('hao-grid-input');
  w.bind('change',()=>queue(c));
  w.bind('dataBound',()=>ownPopup(c));
  w.bind('open',()=>{ownPopup(c);g.win.setTimeout(()=>{if(!c.disposed)ownPopup(c)},0)});
  return true;
}
export function mountFilterControl(g,input,col,type,scope){
  const fieldCfg=obj(col.filterable),cellCfg=obj(fieldCfg.cell),cb=scope==='row'?cellCfg.template:fieldCfg.ui,disabled=input.disabled;
  const c={grid:g,input,col,type,scope,generation:0,disposed:false,commitTimer:null};
  const plan=planFor(g,col,scope);
  if(typeof cb==='function'){
    // A supported template initializes a widget on the original input.
    // The convenience source is bounded and local; custom remote UI may
    // provide its own endpoint, but never receives the Grid DataSource.
    try{
      if(scope==='row'){
        const values=plan&&!plan.remote?boundedText(localRows(g,plan),plan.field,'','contains',true,plan.limit).map(({text})=>({[col.field]:text,text})):[];
        cb({element:g.$(input),dataSource:new g.kendo.data.DataSource({data:values})});
      }else cb(g.$(input));
      c.widget=coreWidget(g,input);
      if(bindControl(g,c)){setFilterControlEnabled(g,input,!disabled);return c}
    }catch(error){c.widget=coreWidget(g,input);dispose(c);controls(g).delete(input);g._emit('filterSuggestionError',{field:col.field,scope,error})}
    return null;
  }
  if(type!=='string'||!g.$.fn.kendoAutoComplete||!plan||typeof cb==='string'&&cb.toLowerCase()!=='autocomplete')return null;
  c.plan=plan;c.latest=term(input.value,plan.ignoreCase);c.resultTerm=null;
  if(Number.isFinite(Number(plan.cfg.inputWidth))&&Number(plan.cfg.inputWidth)>0)input.style.width=Math.min(2000,Number(plan.cfg.inputWidth))+'px';
  const read=req=>{
    const f=filterLeaf(req.data?.filter),q=String(f?.value??''),normalized=term(q,plan.ignoreCase),generation=c.generation;
    if(c.disposed||q.length<plan.minLength||q.length>plan.maxTermLength||normalized!==c.latest){req.success([]);return}
    const live=()=>!c.disposed&&input.isConnected&&generation===c.generation&&normalized===c.latest;
    c.resultTerm=null;mark(c,'loading');
    if(!plan.remote){c.resultTerm=normalized;mark(c,'ready');req.success(boundedText(localRows(g,plan),plan.field,q,plan.operator,plan.ignoreCase,plan.limit));return}
    // A custom transport may keep running after timeout. Never start
    // unbounded overlapping physical requests for this widget.
    if(c.pendingTransport){mark(c,'error');req.success([]);return}
    let settled=false; c.pendingTransport=true;
    const finish=(items,error)=>{
      if(settled)return;settled=true;
      g.win.clearTimeout(timeout);c.cancelRead=null;
      const current=live();
      if(current){
        c.resultTerm=normalized;mark(c,error?'error':'ready');
        if(error)g._emit('filterSuggestionError',{field:col.field,scope,error});
      }
      // Finish even for stale/closed controls, so Core drains its request queue.
      req.success(current&&!error?items:[]);
      // A stale read may have consumed AutoComplete's internal pending-open
      // flag before its queued latest read completes. Re-open the public
      // Core popup only for the matching, still-focused result.
      if(current&&!error&&items.length)g.win.setTimeout(()=>{
        if(live()&&g.doc.activeElement===input&&c.resultTerm===normalized&&!c.widget.popup.visible())c.widget.popup.open();
      },0);
    };
    const timeout=g.win.setTimeout(()=>finish([],new Error('Suggestion request timed out.')),plan.timeout);
    c.cancelRead=()=>finish([],null);
    try{remoteRead(g,plan,q).then(items=>{c.pendingTransport=false;finish(items,null)},err=>{c.pendingTransport=false;finish([],err)})}catch(err){c.pendingTransport=false;finish([],err)}
  };
  try{
    const dataSource=new g.kendo.data.DataSource({serverFiltering:true,transport:{read}});
    g.$(input).kendoAutoComplete({
      dataSource,dataTextField:'text',autoBind:false,filter:plan.operator,
      minLength:plan.minLength,enforceMinLength:true,delay:plan.delay,ignoreCase:plan.ignoreCase,
      clearButton:false,autoWidth:plan.cfg.autoWidth===true,suggest:false,highlightFirst:false,
      template:data=>g.kendo.htmlEncode(data.text??''),noDataTemplate:false,footerTemplate:'Up to '+plan.limit+' suggestions',
      filtering:e=>{
        const next=term(e.filter?.value,plan.ignoreCase);
        if(next!==c.latest){c.latest=next;c.generation++;c.resultTerm=null}
        if(next.length<plan.minLength||next.length>plan.maxTermLength)e.preventDefault();
      },
      open:e=>{
        if(c.disposed||c.resultTerm!==c.latest||c.input.dataset.suggestionState!=='ready'||!c.widget?.dataSource.view().length){e.preventDefault();return}
        if(scope==='menu')ownPopup(c);
      }
    });
    c.widget=coreWidget(g,input);
    if(!bindControl(g,c))return null;
    mark(c,'ready');
    c.onInput=()=>{
      const next=term(input.value,plan.ignoreCase);
      if(next!==c.latest){c.generation++;c.latest=next;c.resultTerm=null;mark(c,'idle');c.widget.close()}
    };
    input.addEventListener('input',c.onInput);
    c.onEscape=e=>{if(e.key==='Escape'){c.generation++;c.resultTerm=null;mark(c,'idle')}};input.addEventListener('keydown',c.onEscape,true);
    setFilterControlEnabled(g,input,!disabled);
    return c;
  }catch(error){c.widget=coreWidget(g,input);dispose(c);controls(g).delete(input);g._emit('filterSuggestionError',{field:col.field,scope,error});return null}
}
export function readFilterControl(g,input){const w=g._filterControls?.get(input)?.widget;return w?.value?w.value():input.value}
export function setFilterControlEnabled(g,input,enabled,hide=false){
  const w=g._filterControls?.get(input)?.widget;
  input.disabled=!enabled;
  if(w){w.enable?.(enabled);if(!enabled)w.close?.();if(hide&&w.wrapper?.[0]){input.hidden=false;w.wrapper[0].hidden=!enabled}}
  else if(hide)input.hidden=!enabled;
}
export function queueFilterControlCommit(g,input){const c=g._filterControls?.get(input);if(!c)return false;queue(c);return true}
export function destroyFilterControls(g,scope){for(const [input,c] of [...g._filterControls??[]])if(!scope||c.scope===scope){g._filterControls.delete(input);dispose(c)}}
export function ownsFilterPopup(g,node,scope){
  for(const c of g._filterControls?.values()??[]){
    if(scope&&c.scope!==scope)continue;
    if(c.widget?.popup?.element?.[0]?.contains(node)||c.popupParent?.contains(node))return true;
    for(const view of [c.widget?.dateView,c.widget?.timeView])if(view?.popup?.element?.[0]?.contains(node))return true;
  }
  return false;
}
