/**
 * Independent grouped logical-row protocol for bounded server virtualization.
 * This is an explicit Hao UI adapter, not Kendo's native groupPaging protocol.
 * No vendor Grid implementation is used. Shared scheduling/geometry comes from
 * the ordinary Hao UI remote row window.
 */
import {GroupedPrimaryPendingGuard} from './grid-remote-pending.js';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const descriptors=x=>Array.isArray(x)?x:x?[x]:[];
const safeField=x=>typeof x==='string'&&x.length>0&&x.length<=200&&x.split('.').every(k=>/^[\w$-]+$/.test(k)&&!['__proto__','constructor','prototype'].includes(k));
const fieldValue=(row,field)=>safeField(field)?typeof row?.get==='function'?row.get(field):field.split('.').reduce((o,k)=>o?.[k],row):undefined;
const operations=new Set(['sum','count','average','min','max']);
const filterOps=new Set(['eq','neq','lt','lte','gt','gte','contains','doesnotcontain','startswith','endswith','isempty','isnotempty','isnull','isnotnull']);
const signature=x=>JSON.stringify(x,(_,value)=>object(value)&&!(value instanceof Date)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
const fail=message=>{throw new Error('Grouped virtual: '+message)};
const scalar=x=>x instanceof Date&&Number.isFinite(+x)?x.toISOString():x;
const validScalar=x=>x===null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=2048;
const pathKey=path=>JSON.stringify(path.map(p=>[p.field,p.value]));
const prefix=(a,b)=>a.length<=b.length&&a.every((p,i)=>p.field===b[i].field&&Object.is(p.value,b[i].value));
const samePath=(a,b)=>a.length===b.length&&prefix(a,b);
const copy=x=>JSON.parse(JSON.stringify(x));

function positive(value,fallback,min,max,label){
  const n=value==null?fallback:Number(value);
  if(!Number.isSafeInteger(n)||n<min||n>max)fail(label+' must be '+min+'–'+max+'.');
  return n;
}
function aggregateDescriptors(value){
  const result=[],seen=new Set();
  for(const a of descriptors(value)){
    if(!safeField(a?.field)||!operations.has(a.aggregate))fail('invalid aggregate descriptor.');
    const key=JSON.stringify([a.field,a.aggregate]);
    if(!seen.has(key)){result.push({field:a.field,aggregate:a.aggregate});seen.add(key)}
  }
  if(result.length>100)fail('too many aggregates.');
  return result;
}
function sortDescriptors(value){
  const result=[],seen=new Set();
  for(const s of descriptors(value)){
    if(!safeField(s?.field)||s.compare!=null||!['asc','desc',undefined].includes(s.dir)||seen.has(s.field))fail('invalid or unsupported sort descriptor.');
    seen.add(s.field);result.push({field:s.field,dir:s.dir??'asc'});
  }
  if(result.length>32)fail('too many sorting fields.');
  return result;
}
function filterDescriptor(input){
  let count=0;
  const walk=(f,depth)=>{
    if(depth>12||++count>256)fail('filter is too complex.');
    if(!object(f))fail('invalid filter descriptor.');
    if(Array.isArray(f.filters)){
      if(!['and','or'].includes(f.logic??'and'))fail('invalid filter logic.');
      return {logic:f.logic??'and',filters:f.filters.map(x=>walk(x,depth+1))};
    }
    if(!safeField(f.field)||!filterOps.has(f.operator))fail('invalid or unsupported filter expression.');
    const out={field:f.field,operator:f.operator};
    if(own(f,'value')&&f.value!==undefined){const value=scalar(f.value);if(!validScalar(value))fail('filter value must be a JSON scalar.');out.value=value}
    if(f.ignoreCase!==undefined){if(typeof f.ignoreCase!=='boolean')fail('invalid filter ignoreCase.');out.ignoreCase=f.ignoreCase}
    return out;
  };
  return input==null?null:walk(Array.isArray(input)?{logic:'and',filters:input}:input,0);
}
function groupPath(value,group,{leaf=false}={}){
  if(!Array.isArray(value)||value.length>group.length||leaf&&value.length!==group.length||!leaf&&!value.length)fail('invalid group path depth.');
  return value.map((p,i)=>{
    if(!object(p)||p.field!==group[i].field||!validScalar(p.value)||Object.is(p.value,-0))fail('invalid group path field/value.');
    return {field:p.field,value:p.value};
  });
}
function verifyRecordShape(raw,depth=0){
  if(depth>32)fail('record nesting exceeds the safe limit.');
  if(raw==null||typeof raw!=='object')return;
  for(const [key,value] of Object.entries(raw)){
    if(['__proto__','constructor','prototype'].includes(key))fail('unsafe record property.');verifyRecordShape(value,depth+1);
  }
}
function validateAggregates(value,required,count,grid){
  if(!object(value))fail('aggregate results must be an object.');
  const result={};
  if(Object.keys(value).length>100)fail('too many aggregate fields.');
  for(const [field,ops] of Object.entries(value)){
    if(!safeField(field)||!object(ops))fail('invalid aggregate result field.');
    const clean={};
    for(const [op,number] of Object.entries(ops)){
      if(!operations.has(op))fail('unsupported aggregate result.');
      if(op==='count'){
        if(!Number.isSafeInteger(number)||number<0||number>count)fail('aggregate count is outside the record count.');
        clean[op]=number;continue;
      }
      if(number===null&&op!=='sum'){clean[op]=null;continue}
      if(typeof number==='number'&&Number.isFinite(number)){clean[op]=number;continue}
      if((op==='min'||op==='max')&&grid._fieldType(field)==='date'&&typeof number==='string'&&Number.isFinite(Date.parse(number))){
        clean[op]=new Date(number);continue;
      }
      fail('aggregate '+field+'.'+op+' must contain a finite value.');
    }
    result[field]=clean;
  }
  for(const {field,aggregate} of required)if(!own(result,field)||!own(result[field],aggregate))fail('missing requested aggregate '+field+'.'+aggregate+'.');
  return result;
}

// Each logical entry includes a complete ancestor path, so a range may start
// inside a huge group without fetching its ancestors or the entire prefix.
function visiblePath(path,expanded){
  for(let i=1;i<path.length;i++)if(!expanded.has(pathKey(path.slice(0,i))))fail('row is inside a collapsed ancestor.');
}
function validateTransition(a,b,query,expanded){
  const failTransition=()=>fail('invalid adjacent logical rows (group tree ordering).');
  const aPath=a.path,bPath=b.path,depth=query.group.length,footers=query.includeFooters;
  const isExpanded=expanded.has(pathKey(aPath));
  const sibling=(left,right)=>left.length===right.length&&left.length>0&&samePath(left.slice(0,-1),right.slice(0,-1))&&!samePath(left,right);
  const siblingOrAncestorSibling=(left,right)=>right.length<=left.length&&sibling(left.slice(0,right.length),right);
  if(!depth){if(a.kind!=='record'||b.kind!=='record')failTransition();return}
  if(a.kind==='group'&&isExpanded){
    if(aPath.length===depth){if(b.kind!=='record'||!samePath(aPath,bPath))failTransition()}
    else if(b.kind!=='group'||bPath.length!==aPath.length+1||!prefix(aPath,bPath))failTransition();
    return;
  }
  if(a.kind==='record'){
    if(b.kind==='record'&&samePath(aPath,bPath))return;
    if(footers){if(b.kind==='footer'&&samePath(aPath,bPath))return}
    else if(b.kind==='group'&&siblingOrAncestorSibling(aPath,bPath))return;
    failTransition();return;
  }
  // Closed group or end of an expanded group.
  if(footers){
    if(b.kind==='group'&&sibling(aPath,bPath))return;
    if(b.kind==='footer'&&aPath.length===bPath.length+1&&prefix(bPath,aPath))return;
  }else if(b.kind==='group'&&siblingOrAncestorSibling(aPath,bPath))return;
  failTransition();
}

export function createGroupedWindowClass(Base){
  return class GroupedRemoteWindow extends Base {
    _configure(){
      this.grouped=true;this.expandedPaths=new Map();this.recordTotal=null;this.globalAggregates=null;this.revisionLock=null;
      this.pendingGroupFocus=null;this.queryKey=null;
      this._configureLimits();
      const g=this.grid,v=this.config,ds=g.dataSource,o=ds.options??{};
      if(['offsetField','takeField','totalField','snapshotField'].some(k=>v[k]!=null))fail('groupedRead uses fixed protocol metadata names.');
      if(g.options.editable||g.options.detailInit||g.options.detailTemplate)fail('read-only mode does not support editing or details.');
      if(!g.options.height)fail('a bounded Grid height is required.');
      if(!g.options.groupable)fail('groupable must be enabled.');
      if(['serverPaging','serverSorting','serverFiltering','serverGrouping','serverAggregates'].some(k=>o[k]!==true)||o.groupPaging||o.endless||o.offlineStorage)
        fail('requires all five server flags, without native groupPaging, endless or offline storage.');
      if(!o.transport?.read||!o.schema?.total||!o.schema?.groups||!o.schema?.aggregates)
        fail('primary DataSource requires read transport, schema.total, schema.groups and schema.aggregates.');
      this.idField=ds.reader?.model?.idField??o.schema?.model?.id;
      if(!safeField(this.idField))fail('explicit unique schema.model.id required.');
      // Keep recognized group-container identities across setOptions on the
      // same DataSource, including while a group descriptor change is pending.
      const guard=g._groupedPrimaryPendingGuard;
      this.primaryPendingGuard=guard?.source===ds?guard:new GroupedPrimaryPendingGuard(ds);
      g._groupedPrimaryPendingGuard=this.primaryPendingGuard;
      // A primary DataSource may use schema.parse, but grouped payload data must
      // already be model-shaped. Field mapping is intentionally not inferred.
      for(const f of Object.values(ds.reader?.model?.fields??o.schema?.model?.fields??{}))
        if(f&&typeof f==='object'&&(f.from!=null||f.field!=null))fail('grouped records must use model field names, without field mapping.');
      this.size=positive(ds.pageSize?.(),100,20,500,'pageSize');
      if(ds.pageSize?.()==null)fail('configured DataSource pageSize required.');
      this.maxExpanded=positive(v.maxExpandedGroups,256,1,1024,'maxExpandedGroups');
      this.read=v.groupedRead;
      if(typeof this.read!=='function'){
        const config=typeof this.read==='string'?{url:this.read}:this.read;
        if(!object(config)||typeof config.url!=='string'||!config.url.trim())fail('groupedRead must be a URL, endpoint settings or a request function.');
        this.read={url:config.url,headers:config.headers,beforeSend:config.beforeSend,xhrFields:config.xhrFields};
      }
    }
    notePrimaryReadStart(){this.primaryPendingGuard?.onReadStart()}
    notePrimaryReadEnd(){this.primaryPendingGuard?.onReadEnd()}
    notePrimaryReadError(){this.primaryPendingGuard?.onReadError()}
    notePrimaryChange(e){if(!e?.action||e.action==='read')this.primaryPendingGuard?.rememberLoaded()}
    hasPendingChanges(){return this.primaryPendingGuard?.hasChanges()??true}
    _capture(){
      const g=this.grid,ds=g.dataSource;
      const size=positive(ds.pageSize?.(),100,20,500,'pageSize');
      const global=aggregateDescriptors(ds.aggregate?.());
      const columnAgg=g.columns.flatMap(c=>safeField(c.field)?descriptors(c.aggregates).map(aggregate=>({field:c.field,aggregate})):[]);
      const raw=descriptors(ds.group?.()), groupSort=sortDescriptors(raw);
      if(raw.length>8)fail('at most 8 grouping levels are supported.');
      const group=raw.map((x,i)=>({...groupSort[i],aggregates:aggregateDescriptors([...descriptors(x.aggregates),...columnAgg])}));
      return {size,sort:sortDescriptors(ds.sort?.()),filter:filterDescriptor(ds.filter?.()),group,aggregate:global,includeFooters:g.columns.some(c=>typeof c.groupFooterTemplate==='function'||typeof c.groupFooterTemplate==='string'&&!!c.groupFooterTemplate)};
    }
    _resetWindow(index,keepRevision=false){
      this.generation++;this.cache.clear();this.total=null;this.snapshot=null;this.error=null;this.errorKind=null;this.recordTotal=null;this.globalAggregates=null;
      this.range=null;this.firstVisible=0;this.desiredIndex=Math.max(0,index);this.pendingFocus=null;this.pendingGroupFocus=null;
      if(!keepRevision)this.revisionLock=null;
      if(!this.grid.options.persistSelection)this.grid.selected.clear();
      this.grid._current=null;
    }
    observe({activate=false,force=false,externalPage=false,preferredIndex=null}={}){
      if(this.disposed)return;
      if(activate)this.active=true;
      if(this.invalid)return;
      const g=this.grid,ds=g.dataSource;
      let q;
      try{if(this.hasPendingChanges())fail('pending external changes are incompatible with read-only virtualization.');q=this._capture()}catch(err){if(this.error!==err.message)this._invalidate(err.message);return}
      // Recover on a changed valid query. Other errors require explicit retry.
      const sig=signature(q),{size,...semanticQuery}=q,queryKey=signature(semanticQuery);
      const page=Math.max(1,Math.trunc(Number(ds.page?.()??1)||1)),first=this.signature==null;
      const changed=sig!==this.signature,meaningful=queryKey!==this.queryKey;
      if(changed||force){
        if(meaningful)this.expandedPaths.clear();
        let restoredState=false;
        if(first&&this.initialExpanded?.queryKey===queryKey&&Array.isArray(this.initialExpanded.paths)&&this.initialExpanded.paths.length<=this.maxExpanded){
          try{
            for(const raw of this.initialExpanded.paths){const p=groupPath(raw,q.group);visiblePath(p,this.expandedPaths);this.expandedPaths.set(pathKey(p),p)}
            restoredState=true;
          }catch{this.expandedPaths.clear()}
        }
        this.initialExpanded=null;
        const savedIndex=preferredIndex??(first?this.initialIndex:null);
        if(first)this.initialIndex=null;
        const wanted=savedIndex!=null&&(!first||restoredState)?savedIndex:
          force&&!changed?(this.desiredIndex??this.firstVisible):meaningful&&!first?0:(page-1)*q.size;
        this._resetWindow(wanted);
        this.query=q;this.queryKey=queryKey;this.signature=sig;this.size=q.size;
      }else if(externalPage&&this.primaryPage!==undefined&&page!==this.primaryPage){
        this.desiredIndex=(page-1)*q.size;this.pendingFocus=null;this.pendingGroupFocus=null;
      }
      this.primaryPage=page;
    }
    _invalidate(message,kind='error'){
      const wanted=this.desiredIndex??this.firstVisible;
      super._invalidate(message,kind);
      this.desiredIndex=wanted;this.recordTotal=null;this.globalAggregates=null;this.pendingGroupFocus=null;
    }
    expandedGroupPaths(){return [...this.expandedPaths.values()].map(path=>path.map(p=>({...p})))}
    expansionState(){return {queryKey:this.queryKey,paths:this.expandedGroupPaths()}}
    isExpanded(path){return this.expandedPaths.has(pathKey(path))}
    entry(index){return this.cache.get(Math.floor(index/this.size))?.slots[index%this.size]}
    row(index){const e=this.entry(index);return e?.kind==='record'?e.model:undefined}
    findItemIndex(id){
      for(const [page,cache] of this.cache)for(let i=0;i<cache.slots.length;i++){
        const row=cache.slots[i].model,value=fieldValue(row,this.idField);
        if(row&&(row===id||Object.is(value,id)))return page*this.size+i;
      }
      return -1;
    }
    toggle(key,expanded){
      if(this.invalid||this.error||this.total===null)return false;
      let item,index;
      for(const [page,entry] of this.cache){
        const offset=entry.slots.findIndex(x=>x.kind==='group'&&pathKey(x.path)===key);
        if(offset>=0){item=entry.slots[offset];index=page*this.size+offset;break}
      }
      if(!item)return false;
      const show=expanded??!this.isExpanded(item.path);
      if(show===this.isExpanded(item.path))return false;
      if(show&&this.expandedPaths.size>=this.maxExpanded){
        this.grid._error='Grouped virtual expansion limit reached. Collapse another group first.';this.grid._failedOperation=null;this.grid._status();return false;
      }
      if(this.grid._emit(show?'groupExpand':'groupCollapse',{group:key,path:copy(item.path),count:item.count,aggregates:copy(item.aggregates)}))return false;
      if(show)this.expandedPaths.set(key,item.path);
      else for(const [id,path] of this.expandedPaths)if(prefix(item.path,path))this.expandedPaths.delete(id);
      this._resetWindow(Math.min(index,this.firstVisible),true);
      this.pendingGroupFocus={key,index};
      this.grid._remoteUpdated();return true;
    }
    // Header and sticky global footer consume part of the visible body. The
    // base geometry accepts an effective body viewport; grouped tail scrolling
    // uses this measured height so the final rows are not behind the footer.
    layout(scrollTop,viewportHeight){
      const g=this.grid,head=g.theadNode.getBoundingClientRect().height,foot=g.tfootNode.getBoundingClientRect().height;
      const effective=Math.max(this.limits.rowHeight,viewportHeight-head-foot);
      const desired=this.desiredIndex,layout=super.layout(scrollTop,effective);
      // At the last partially visible slot, scroll to the exact pixel extent,
      // not the start of the maximum whole-row index; the sticky footer would
      // otherwise obscure the bottom of the last logical row.
      if(layout&&desired!=null&&desired>=this.total-Math.ceil(effective/this.limits.rowHeight))
        layout.scrollTop=Math.max(0,this.total*this.limits.rowHeight-effective);
      return layout;
    }
    _request(request,controller){
      if(typeof this.read==='function')return Promise.resolve(this.read(copy(request),controller.signal));
      const settings={...this.read,method:'POST',contentType:'application/json; charset=utf-8',dataType:'json',processData:false,data:JSON.stringify(request),timeout:this.limits.requestTimeout};
      const xhr=this.grid.$.ajax(settings);
      controller.signal.addEventListener('abort',()=>xhr.abort(),{once:true});
      return new Promise((resolve,reject)=>xhr.done(resolve).fail((x,status,error)=>reject(Object.assign(new Error(status==='timeout'?'grouped virtual read timed out':x?.responseJSON?.message??error??status??'grouped virtual request failed'),{status:x?.status}))));
    }
    _model(raw){
      if(!object(raw))fail('record data must be an object.');verifyRecordShape(raw);
      const value=fieldValue(raw,this.idField);
      if(value==null||!['string','number'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))fail('record is missing its persistent ID.');
      const ds=this.grid.dataSource,Model=ds.reader?.model;
      // Core's model parser handles schema dates/numbers in a detached
      // DataReader. No network nor primary DataSource records are changed.
      const reader=new this.grid.kendo.data.DataReader({model:Model??ds.options.schema.model});
      const parsed=reader.data([copy(raw)]);
      const model=Model?new Model(parsed[0]):parsed[0];
      const id=fieldValue(model,this.idField);
      if(id==null||!['number','string'].includes(typeof id)||typeof id==='number'&&!Number.isFinite(id)||model?.isNew?.())fail('record has an invalid persistent ID after model parsing.');
      return {model,id};
    }
    _validate(raw,page,request,expanded){
      const q=this.query;
      if(!object(raw)||raw.requestId!==request.requestId||raw.skip!==request.skip||raw.take!==request.take)
        fail('request ID/offset/take echo does not match.');
      const {total,recordTotal,revision}=raw;
      if(!Number.isSafeInteger(total)||total<0||total>this.limits.maxRows||!Number.isSafeInteger(recordTotal)||recordTotal<0||
        (total===0)!==(recordTotal===0)||(!q.group.length&&total!==recordTotal)||
        total>recordTotal*(1+2*q.group.length))fail('invalid record/logical totals or safe scroll limit exceeded.');
      if(typeof revision!=='string'||!revision.length||revision.length>256)fail('stable nonempty revision required.');
      const aggregates=validateAggregates(raw.aggregates,q.aggregate,recordTotal,this.grid),aggregateSig=signature(aggregates);
      if(this.revisionLock&&(revision!==this.revisionLock.revision||recordTotal!==this.revisionLock.recordTotal||aggregateSig!==this.revisionLock.aggregateSig))
        fail('dataset revision, record total or global aggregate changed; refresh the window.');
      if(this.total!==null&&total!==this.total)fail('logical total changed during the same expansion snapshot.');
      const expected=Math.max(0,Math.min(request.take,total-request.skip));
      if(!Array.isArray(raw.rows)||raw.rows.length!==expected)fail('partial or extra logical range.');
      const slots=[],rows=[],ids=new Set(),groupInfo=new Map();
      const addId=id=>{if(ids.has(id))fail('duplicate logical row or record ID.');ids.add(id)};
      for(const value of raw.rows){
        if(!object(value)||!['group','record','footer'].includes(value.kind))fail('unknown logical row kind.');
        const kind=value.kind,path=groupPath(value.path,q.group,{leaf:kind==='record'}),key=pathKey(path);
        visiblePath(path,expanded);
        if(kind==='record'){
          if(path.length&&!expanded.has(key))fail('record in a collapsed group.');
          const {model,id}=this._model(value.data);
          for(const p of path)if(!Object.is(scalar(fieldValue(model,p.field)),p.value))fail('record does not match its group path.');
          addId('record:'+typeof id+':'+String(id));rows.push(model);slots.push({kind,path,model});continue;
        }
        if(kind==='footer'&&(!q.includeFooters||!expanded.has(key)))fail('unexpected group footer.');
        const count=value.count;
        if(!Number.isSafeInteger(count)||count<1||count>recordTotal)fail('invalid full-group record count.');
        const result=validateAggregates(value.aggregates,q.group[path.length-1].aggregates,count,this.grid);
        const info={count,aggregateSig:signature(result)};
        const old=groupInfo.get(key);
        if(old&&(old.count!==info.count||old.aggregateSig!==info.aggregateSig))fail('group header/footer aggregate mismatch.');
        groupInfo.set(key,info);
        addId(kind+':'+key);
        slots.push({kind,path,count,aggregates:result});
      }
      for(const [other,entry] of this.cache)if(other!==page){
        for(const id of ids)if(entry.ids.has(id))fail('logical pages overlap by group or record ID.');
        for(const [key,info] of groupInfo){
          const old=entry.groupInfo.get(key);
          if(old&&(old.count!==info.count||old.aggregateSig!==info.aggregateSig))fail('group aggregates changed between pages.');
        }
      }
      for(let i=1;i<slots.length;i++)validateTransition(slots[i-1],slots[i],q,expanded);
      if(slots.length){
        const prior=this.cache.get(page-1)?.slots.at(-1),next=this.cache.get(page+1)?.slots[0];
        if(prior)validateTransition(prior,slots[0],q,expanded);
        if(next)validateTransition(slots.at(-1),next,q,expanded);
        if(request.skip===0&&q.group.length&&(slots[0].kind!=='group'||slots[0].path.length!==1))fail('first logical row must be a root group.');
        if(request.skip+slots.length===total&&q.group.length&&q.includeFooters){
          const last=slots.at(-1);
          if(last.path.length!==1||last.kind==='record'||last.kind==='group'&&expanded.has(pathKey(last.path)))fail('last logical row is not a closed root or root footer.');
        }
      }
      // For leaf group header/footer pairs both present in the bounded cache,
      // their positions must delimit exactly the authoritative record count.
      const closed=new Map(),all=[...[...this.cache].filter(([p])=>p!==page),[page,{slots}]];
      for(const [p,entry] of all)entry.slots.forEach((slot,i)=>{
        if(slot.path.length!==q.group.length||slot.kind==='record')return;
        const key=pathKey(slot.path),pair=closed.get(key)??{};
        pair[slot.kind]={index:p*this.size+i,count:slot.count};closed.set(key,pair);
      });
      for(const pair of closed.values())if(pair.group&&pair.footer&&pair.footer.index-pair.group.index-1!==pair.group.count)fail('leaf footer offset disagrees with its full-group count.');
      const knownGroups=new Map([...all.flatMap(([,entry])=>entry.slots.filter(x=>x.kind!=='record').map(slot=>[pathKey(slot.path),slot.count]))]);
      for(const [key,count] of knownGroups){
        const path=JSON.parse(key).map(([field,value])=>({field,value}));
        for(let i=1;i<path.length;i++){
          const parent=knownGroups.get(pathKey(path.slice(0,i)));
          if(parent!==undefined&&count>parent)fail('subgroup count exceeds its parent record count.');
        }
      }
      return {slots,rows,ids,groupInfo,total,recordTotal,revision,aggregates,aggregateSig};
    }
    _fetch(page,generation,key){
      const g=this.grid,q=this.query,expanded=new Map(this.expandedPaths),controller=new AbortController();
      const request={skip:page*this.size,take:this.size,page:page+1,pageSize:this.size,
        sort:q.sort,filter:q.filter,group:q.group,aggregate:q.aggregate,includeFooters:q.includeFooters,
        expandedGroups:[...expanded.values()],requestId:key,...(this.revisionLock?{revision:this.revisionLock.revision}:{})};
      const stillCurrent=()=>{
        if(this.disposed||generation!==this.generation||g._remoteVirtual!==this)return false;
        try{return signature(this._capture())===this.signature}catch{return false}
      };
      this.running.set(key,{page,generation,controller});
      const timer=g.win.setTimeout(()=>{
        if(stillCurrent()){this._invalidate('Grouped virtual read timed out. Retry when the request settles.');g._remoteUpdated()}
        controller.abort();
      },this.limits.requestTimeout);
      let promise;
      try{promise=this._request(request,controller)}catch(e){promise=Promise.reject(e)}
      Promise.resolve(promise).then(raw=>{
        if(!stillCurrent())return;
        const result=this._validate(raw,page,request,expanded);
        this.total=result.total;this.recordTotal=result.recordTotal;this.snapshot=result.revision;this.globalAggregates=result.aggregates;
        this.revisionLock={revision:result.revision,recordTotal:result.recordTotal,aggregateSig:result.aggregateSig};
        this.cache.set(page,result);
        const keep=new Set(this._wanted());
        while(this.cache.size>this.limits.cachePages){
          const victim=[...this.cache.keys()].find(p=>!keep.has(p))??this.cache.keys().next().value;
          this.cache.delete(victim);
        }
      }).catch(error=>{if(stillCurrent())this._invalidate(error?.message??String(error),[401,403].includes(Number(error?.xhr?.status??error?.status))?'no-permission':'error')}).finally(()=>{
        g.win.clearTimeout(timer);this.running.delete(key);
        if(!g._destroyed&&g._remoteVirtual){g._remoteUpdated();g._remoteVirtual._schedule()}
      });
    }
    state(){
      return {...super.state(),grouped:true,recordTotal:this.recordTotal,expandedGroups:this.expandedPaths.size,
        cachedRows:[...this.cache.values()].reduce((sum,entry)=>sum+entry.slots.length,0),
        cachedRecords:[...this.cache.values()].reduce((sum,entry)=>sum+entry.rows.length,0)};
    }
    aggregates(){return this.globalAggregates==null?null:Object.fromEntries(Object.entries(this.globalAggregates).map(([field,ops])=>[field,Object.fromEntries(Object.entries(ops).map(([op,value])=>[op,value instanceof Date?new Date(+value):value]))]))}
  };
}
