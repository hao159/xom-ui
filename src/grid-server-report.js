/**
 * Validation for ordinary server record paging with Kendo Core DataSource.
 * A malformed reporting result must not display a plausible partial total.
 * No commercial Grid source or transport is used.
 */
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const arr=v=>v==null?[]:Array.isArray(v)?v:[v];
const pathOK=f=>typeof f==='string'&&f.split('.').every(k=>k&&/^[\w$-]+$/.test(k)&&!['__proto__','constructor','prototype'].includes(k));
const get=(obj,path)=>pathOK(path)?obj!=null&&own(obj,path)?obj[path]:path.split('.').reduce((o,k)=>o?.[k],obj):undefined;
const present=(obj,path)=>pathOK(path)&&(!!obj&&own(obj,path)||path.split('.').every((_,i,parts)=>{
  const parent=parts.slice(0,i).reduce((o,k)=>o?.[k],obj);return !!parent&&own(parent,parts[i]);
}));
const aggregateNames=new Set(['count','sum','average','min','max']);
const fail=reason=>{throw new Error('Invalid server report: '+reason)};
const countValue=v=>typeof v==='number'?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):NaN;
const isCount=v=>Number.isSafeInteger(countValue(v))&&countValue(v)>=0;
const arrayLike=v=>Array.isArray(v)||!!v&&typeof v==='object'&&typeof v.length==='number'&&Number.isSafeInteger(v.length)&&v.length>=0&&typeof v.at==='function';
const object=v=>v!=null&&typeof v==='object'&&!arrayLike(v);
const scopeToken=value=>JSON.stringify(value??null,(_,v)=>typeof v==='function'?String(v):v);

// A per-page aggregate and a full logical-query aggregate are different things.
export function reportScope(ds){
  const o=ds?.options??{}, groups=arr(ds?.group?.()), aggregates=arr(ds?.aggregate?.());
  const configured=!!o.transport?.read&&(o.serverGrouping||o.serverAggregates);
  return {configured,active:configured&&((o.serverGrouping&&groups.length>0)||(o.serverAggregates&&aggregates.length>0)),options:o,groups,aggregates};
}
export function reportQuery(ds){
  const {options,groups,aggregates}=reportScope(ds);
  const page=Number(ds.page?.()??1)||1, size=Number(ds.pageSize?.()??options.pageSize??0)||0;
  return {page,size,groups,aggregates,filter:ds.filter?.()??null,sort:arr(ds.sort?.())};
}
export function reportSignature(ds){return scopeToken(reportQuery(ds))}

function mappedFields(options,field){
  const def=options.schema?.model?.fields?.[field],mapped=typeof def==='string'?def:typeof def?.from==='string'?def.from:typeof def?.field==='string'?def.field:field;
  return field!==mapped&&pathOK(mapped)?[field,mapped]:[field];
}
function fieldType(options,field){const f=options.schema?.model?.fields?.[field];return typeof f==='object'?f?.type:undefined}
function sourceValue(o,field,options){for(const name of mappedFields(options,field))if(present(o,name))return get(o,name);return undefined}
function hasValue(o,field,options){return mappedFields(options,field).some(name=>present(o,name))}
function schemaField(response,spec,defaultPath,context){
  if(typeof spec==='function')return spec.call(context,response);
  return get(response,typeof spec==='string'?spec:defaultPath);
}
function validateDescriptors(aggregates,options){
  for(const d of aggregates){if(!d||!pathOK(d.field)||!aggregateNames.has(String(d.aggregate).toLowerCase()))fail('invalid aggregate descriptor.')}
}
function validValue(value,name,options,field){
  if(name==='count')return isCount(value);
  if(value===null)return true;
  if(typeof value==='number')return Number.isFinite(value);
  if(name==='min'||name==='max'){
    if(value instanceof Date)return Number.isFinite(+value);
    if(fieldType(options,field)==='date'&&typeof value==='string')return !Number.isNaN(Date.parse(value));
  }
  // Numeric strings for amount/sum are rejected, rather than adding/formatting a string.
  return false;
}
function validateAggregates(result,descriptors,options,label){
  validateDescriptors(descriptors,options);if(!descriptors.length)return;
  if(!object(result))fail(label+' aggregates object is missing.');
  for(const d of descriptors){
    const name=String(d.aggregate).toLowerCase(), values=sourceValue(result,d.field,options);
    if(!object(values)||!own(values,name)||!validValue(values[name],name,options,d.field))fail(label+' '+d.field+'.'+name+' is missing or invalid.');
  }
}
function scalarKey(v){
  if(v instanceof Date&&Number.isFinite(+v))return 'date:'+v.toISOString();
  if(v===null)return 'null';
  if(['string','boolean'].includes(typeof v)||typeof v==='number'&&Number.isFinite(v))return typeof v+':'+String(v);
  fail('group value must be a number, string, boolean, date or null.');
}
function validateRecords(rows,options,ids,path=[]){
  if(!arrayLike(rows))fail('records must be an array.');
  const id=options.schema?.model?.id;
  let n=0;
  for(const row of Array.from(rows)){
    if(!object(row))fail('data item is not an object.');
    for(const p of path){
      const actual=sourceValue(row,p.descriptor.field,options);
      const expected=p.value;
      const normalize=v=>fieldType(options,p.descriptor.field)==='date'&&v!=null?new Date(v).toISOString():v;
      // Typed DataSource schemas may coerce raw JSON number/string values. Validate
      // only when both raw and normalized values can be compared with the declared type.
      let a=actual,b=expected;if(a===undefined)fail('record does not contain group field '+p.descriptor.field+'.');
      try{
        if(fieldType(options,p.descriptor.field)==='date'){a=normalize(a);b=normalize(b)}
        else if(fieldType(options,p.descriptor.field)==='number'&&a!=null&&b!=null){a=Number(a);b=Number(b)}
        else if(fieldType(options,p.descriptor.field)==='string'&&a!=null&&b!=null){a=String(a);b=String(b)}
      }catch{fail('invalid grouped value.')}
      if(scalarKey(a)!==scalarKey(b))fail('record does not belong to group '+p.descriptor.field+'.');
    }
    if(pathOK(id)){
      const value=sourceValue(row,id,options);
      if(value===undefined||value===null||!['string','number'].includes(typeof value)||typeof value==='number'&&!Number.isFinite(value))fail('record ID is missing or invalid.');
      let key=String(value);
      if(ids.has(key))fail('duplicate record ID in one response.');
      ids.add(key);
    }
    n++;
  }
  return n;
}
function validateGroups(rows,descriptors,options,ids,level=0,path=[]){
  if(!arrayLike(rows))fail('groups must be an array.');
  if(level>=descriptors.length)fail('unexpected subgroup.');
  let count=0;const seen=new Set(),descriptor=descriptors[level];
  if(!pathOK(descriptor?.field))fail('invalid group descriptor.');
  const nested=level+1<descriptors.length;
  for(const node of Array.from(rows)){
    if(!object(node)||!mappedFields(options,descriptor.field).includes(node.field)||!own(node,'value')||node.hasSubgroups!==nested||!arrayLike(node.items)||node.items.length===0)
      fail('malformed group at level '+(level+1)+' ('+descriptor.field+').');
    const key=scalarKey(node.value);
    if(seen.has(key))fail('duplicate sibling group key.');
    seen.add(key);
    const next=[...path,{descriptor,value:node.value}];
    const n=nested?validateGroups(node.items,descriptors,options,ids,level+1,next):validateRecords(node.items,options,ids,next);
    if(node.itemCount!=null&&(!isCount(node.itemCount)||countValue(node.itemCount)<n))fail('group itemCount is smaller than loaded records or invalid.');
    if(node.subgroupCount!=null&&(!isCount(node.subgroupCount)||nested&&countValue(node.subgroupCount)<node.items.length))fail('group subgroupCount is invalid.');
    validateAggregates(node.aggregates,arr(descriptor.aggregates),options,'group '+descriptor.field);
    count+=n;
  }
  return count;
}
function validatePageSize(count,total,query,options){
  if(options.serverPaging){
    if(!Number.isSafeInteger(query.page)||query.page<1||!Number.isSafeInteger(query.size)||query.size<1)fail('invalid page/query size.');
    const skip=(query.page-1)*query.size;
    if(!Number.isSafeInteger(skip))fail('invalid page offset.');
    const expected=Math.max(0,Math.min(query.size,total-skip));
    if(count!==expected)fail('page has '+count+' records; expected '+expected+' for total '+total+'.');
  }else if(count!==total)fail('unpaged report has '+count+' records; expected '+total+'.');
}

/** The response is evaluated on its declared JSON schema, before Core can coerce missing aggregate fields to empty/default values. */
export function validateReportPayload(response,ds,query=reportQuery(ds),readerContext){
  const scope=reportScope(ds),o=scope.options,s=o.schema??{};
  if(!scope.configured||o.groupPaging||s.type&&s.type!=='json')return;
  const grouped=!!o.serverGrouping&&query.groups.length>0,global=!!o.serverAggregates&&query.aggregates.length>0;
  if(!grouped&&!global)return;
  let rawTotal=typeof s.total==='undefined'&&!o.serverPaging&&!grouped&&Array.isArray(response)?response.length:schemaField(response,s.total,'total',readerContext);
  if(!isCount(rawTotal))fail('total must be a non-negative safe integer.');
  const total=countValue(rawTotal),ids=new Set();
  const rows=grouped?schemaField(response,s.groups,'groups',readerContext):typeof s.data==='undefined'&&Array.isArray(response)?response:schemaField(response,s.data,'data',readerContext);
  const count=grouped?validateGroups(rows,query.groups,o,ids):validateRecords(rows,o,ids);
  validatePageSize(count,total,query,o);
  if(global)validateAggregates(schemaField(response,s.aggregates,'aggregates',readerContext),query.aggregates,o,'global');
}
/** Best-effort verification of an already constructed/shared Core DataSource, after its reader parsed the view. */
export function validateReportView(ds,query=reportQuery(ds)){
  const scope=reportScope(ds),o=scope.options;
  if(!scope.active||o.groupPaging)return;
  // Client-side paging/grouping/filtering are permitted Core features, but cannot
  // validate strict server page cardinality after client processing has run.
  const grouped=o.serverGrouping&&query.groups.length>0;
  let count;
  if(grouped)count=validateGroups(ds.view(),query.groups,o,new Set());
  else if(!query.groups.length)count=validateRecords(ds.view(),o,new Set());
  else return;
  const total=ds.total();
  if(!isCount(total))fail('total must be a non-negative safe integer.');
  if(o.serverFiltering&&o.serverPaging)validatePageSize(count,countValue(total),query,o);
  if(o.serverAggregates&&query.aggregates.length)validateAggregates(ds.aggregates(),query.aggregates,o,'global');
}

const guardSchemas=new WeakMap();
export function unguardReportSchema(schema){
  const original=guardSchemas.get(schema?.parse);
  if(!original)return schema;
  const result={...schema};
  if(own(original,'parse'))result.parse=original.parse;else delete result.parse;
  if(own(original,'errors'))result.errors=original.errors;else delete result.errors;
  return result;
}

/** Wrap only Grid-owned report readers. Shared caller-created DataSources are not mutated. */
export function reportReaderGuard(config){
  if(!config.transport?.read||!config.serverGrouping&&!config.serverAggregates||config.groupPaging)return null;
  const schema=unguardReportSchema(config.schema??{}),guard={source:null,raw:null,parsed:null},marker={};
  const parse=function(raw){
    const read=guard.raw&&guard.raw.response===raw?guard.raw:null;guard.raw=null;
    try{
      const parsed=typeof schema.parse==='function'?schema.parse.call(this,raw):raw;
      if(read)guard.parsed={response:parsed,error:read.error,query:read.query};
      return parsed;
    }catch(e){
      if(!read)throw e;
      guard.parsed={response:marker,error:'Invalid server report: schema.parse failed.',query:read.query};return marker;
    }
  };
  const errors=function(response){
    const read=guard.parsed&&guard.parsed.response===response?guard.parsed:null;guard.parsed=null;
    if(response===marker)return {xomReportError:read?.error??'Invalid server report: schema.parse failed.'};
    try{
      const applicationErrors=schemaField(response,schema.errors,'errors',this);
      if(applicationErrors)return applicationErrors;
      if(!read)return applicationErrors;
      if(read.error)return {xomReportError:read.error};
      validateReportPayload(response,guard.source,read.query,this);
      return applicationErrors;
    }catch(e){
      if(!read)throw e;
      return {xomReportError:e?.message??'Invalid server report.'};
    }
  };
  guardSchemas.set(parse,schema);
  config.schema={...schema,parse,errors};
  guard.mark=(response,query,error)=>{guard.raw={response,query,error}};
  return guard;
}

/** Count an incomplete server group honestly. Count of full records is known only
 *  when explicitly returned by the backend; never use visible page items as total. */
export function reportGroupCount(group,loaded,serverGrouped){
  if(isCount(group.itemCount)&&countValue(group.itemCount)>=loaded)return {count:countValue(group.itemCount),partial:false};
  const reported=get(group.aggregates,group.field)?.count;
  if(isCount(reported)&&countValue(reported)>=loaded)return {count:countValue(reported),partial:false};
  return {count:loaded,partial:!!serverGrouped};
}

export function columnGroupAggregates(columns,global,existing){
  const result=[],seen=new Set();
  for(const d of [...arr(existing),...arr(global),...columns.flatMap(c=>pathOK(c.field)?arr(c.aggregates).map(aggregate=>({field:c.field,aggregate})):[])]){
    if(!d||!pathOK(d.field)||!aggregateNames.has(String(d.aggregate).toLowerCase()))continue;
    const aggregate=String(d.aggregate).toLowerCase(),key=d.field+'\0'+aggregate;
    if(!seen.has(key)){seen.add(key);result.push({field:d.field,aggregate})}
  }
  return result;
}
