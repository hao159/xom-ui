import {lookupVirtualRecordUid} from './virtual-record-uid.js';
import {GroupedPageVerifier,groupPathKey,type GroupedRead,type GroupedReadRequest,type GroupPath} from './grouped-window.js';
/** Shared query types independent of any widget or transport. */
export type Path<T> = Extract<keyof T,string> | (string & {});
export type Primitive = string | number | boolean | Date | null | undefined;
export type FilterOperator = 'eq'|'neq'|'lt'|'lte'|'gt'|'gte'|'contains'|'doesnotcontain'|'startswith'|'endswith'|'isnull'|'isnotnull'|'isempty'|'isnotempty';
export interface FilterLeaf<T> {field:Path<T>;operator:FilterOperator;value?:Primitive;ignoreCase?:boolean;strictType?:boolean}
export interface FilterGroup<T>{logic:'and'|'or';filters:Filter<T>[]}
export type Filter<T> = FilterLeaf<T>|FilterGroup<T>;
export interface Sort<T>{field:Path<T>;dir:'asc'|'desc'}
export interface Aggregate<T>{field:Path<T>;aggregate:'count'|'sum'|'average'|'min'|'max'}
export interface Group<T> extends Sort<T>{aggregates?:Aggregate<T>[]}
export type AggregateValues = Record<string, Partial<Record<Aggregate<unknown>['aggregate'], Primitive>>>;
export interface GroupResult<T>{field:Path<T>;value:Primitive;count:number;aggregates?:AggregateValues;items:T[]|GroupResult<T>[];hasSubgroups:boolean}
/** Detached bounded child projection for a Grid group-row event. Never reads a provider or walks an unbounded group tree. */
export interface BoundedGroupEventItems<T>{items?:T[]|GroupResult<T>[];itemsComplete:boolean}
export function boundedGroupEventItems<T>(group:GroupResult<T>):BoundedGroupEventItems<T>{
 let budget=256;
 const visit=(node:GroupResult<T>):{records:number;complete:boolean}|undefined=>{
  let records=0,complete=true;
  if(node.items.length>budget)return undefined;
  for(const item of node.items){if(--budget<0)return undefined;if(node.hasSubgroups){const child=visit(item as GroupResult<T>);if(!child)return undefined;records+=child.records;complete&&=child.complete}else records++}
  return {records,complete:complete&&records===node.count}
 };
 const checked=visit(group);return checked?{items:clone(group.items),itemsComplete:checked.complete}:{itemsComplete:false}
}
export interface LocalGroupPath<T>{field:Path<T>;value:Primitive}
export type GroupPageEntry<T>={kind:'group';path:LocalGroupPath<T>[];count:number;aggregates:AggregateValues;expanded:boolean}|{kind:'record';path:LocalGroupPath<T>[];data:T};
export interface Query<T>{offset:number;take:number;sort:Sort<T>[];filter:Filter<T>|null;group:Group<T>[];aggregate:Aggregate<T>[]}
/** Object/array descriptor forms for an explicit complete query. */
export interface DataQuerySort<T>{field:Path<T>;dir?:Sort<T>['dir']}
export interface DataQueryGroup<T>{field:Path<T>;dir?:Sort<T>['dir'];aggregates?:readonly Aggregate<T>[]}
/** Replaces all descriptors, unlike the partial setQuery API. Omitted paging restores the configured bounded default. */
export interface DataQueryOptions<T>{page?:number;pageSize?:number;sort?:DataQuerySort<T>|readonly DataQuerySort<T>[]|null;filter?:Filter<T>|readonly Filter<T>[]|null;group?:DataQueryGroup<T>|readonly DataQueryGroup<T>[]|null;aggregate?:Aggregate<T>|readonly Aggregate<T>[]|null}

export interface ReadResult<T>{data:T[];total:number;aggregates?:AggregateValues;groups?:GroupResult<T>[];revision?:string}
export type RowId=string|number;
export type BatchOperation<T extends object> = {kind:'create';row:T}|{kind:'update';id:RowId;patch:Partial<T>}|{kind:'delete';id:RowId};
export interface RemoteBatchRequest<T extends object>{requestId:string;baseRevision:string;operations:BatchOperation<T>[]}
export type RemoteBatchResult={requestId:string;status:'committed'|'conflict'|'rejected';revision:string;message?:string};
export interface RemoteBatchState{phase:'idle'|'staged'|'syncing'|'uncertain'|'conflict'|'rejected';baseRevision?:string;requestId?:string;message?:string}
export interface BatchDraft<T extends object>{kind:'create'|'update'|'delete';row:T|null}
export type DataSourceChangeAction='read'|'query'|'replace'|'mutation'|'stage'|'recover'|'sync'|'cancel'|'push'|'loading'|'error';
export type DataSourceRequestKind='read'|'window'|'sync';
export type DataSourceRequestOutcome='success'|'error'|'aborted'|'canceled'|'conflict'|'rejected'|'uncertain';
export interface DataSourceRequestStart<T>{requestId:number;kind:DataSourceRequestKind;query:Query<T>;preventDefault:()=>void}
export interface DataSourceRequestEnd<T>{requestId:number;kind:DataSourceRequestKind;query:Query<T>;outcome:DataSourceRequestOutcome;error?:Error}
export interface DataSourcePushEvent<T extends object>{sender:DataSource<T>;kind:'create'|'update'|'destroy'|'insert'|'move';type:'create'|'update'|'destroy'|'move';ids:RowId[];items:T[];/** Present only for a committed complete remote delta. */revision?:PushRevision}
export type DataSourceEventHandler<T extends object,K extends keyof DataSourceEventMap<T>>=(this:K extends 'push'?DataSource<T>:void,event:DataSourceEventMap<T>[K])=>void|boolean;
/** Caller-attested authoritative delta of one fully loaded, all-client remote collection. Revisions are opaque, nonempty, nonrepeating provider tokens. */
export interface PushRevision{baseRevision:string;revision:string}
export interface PushUpdateOptions{/** Explicitly append unknown stable IDs. Default rejects them. */upsert?:boolean;/** Required for a complete remote push; omitted for local data. */revision?:PushRevision}
export interface DataSourceEventMap<T extends object>{change:{action:DataSourceChangeAction;snapshot:DataSnapshot<T>};error:{kind:DataSourceRequestKind;requestId:number;error:Error};requestStart:DataSourceRequestStart<T>;requestEnd:DataSourceRequestEnd<T>;sync:{remote:boolean;operations:number;requestId?:string};push:DataSourcePushEvent<T>}
type SourceEventType=keyof DataSourceEventMap<object>;
type RequestToken<T>={requestId:number;kind:DataSourceRequestKind;query:Query<T>;signal:AbortSignal;abort:()=>void;ended:boolean;outcome?:DataSourceRequestOutcome;sent?:boolean;cancelTransport?:()=>void};
type QueryRun<T>={revision?:number;signal?:AbortSignal;token?:RequestToken<T>;capture?:()=>void};
export type OfflineDataState='create'|'update'|'destroy';
export type OfflineDataRecord<T extends object>=T&{__state__?:OfflineDataState};
export interface OfflineStorageAdapter{getItem():string|null;setItem(value:string):void;removeItem?():void}
export type DataSourceType='odata'|'odata-v4';
export interface DataSourceOptions<T extends object>{serverPaging?:boolean;serverSorting?:boolean;serverFiltering?:boolean;serverGrouping?:boolean;serverAggregates?:boolean;clientReadLimit?:number;type?:DataSourceType;accentFoldingFiltering?:string;inPlaceSort?:boolean;autoSync?:boolean;groupPaging?:boolean;/** Explicit bounded logical group page provider (read-only, server paging). */groupedPageRead?:GroupedRead<T>;offlineStorage?:string|OfflineStorageAdapter;offlineEdits?:boolean;offlineJournal?:string|OfflineStorageAdapter;schema?:DataSchema<T>;transport?:DataTransport<T>;page?:number;events?:{[K in keyof DataSourceEventMap<T>]?: DataSourceEventHandler<T,K>};onListenerError?:(error:Error)=>void;batch?:boolean;commitBatch?:(request:RemoteBatchRequest<T>,signal:AbortSignal)=>Promise<RemoteBatchResult>;data?:readonly T[];read?:(query:Query<T>,signal:AbortSignal)=>Promise<ReadResult<T>|Record<string,unknown>|readonly unknown[]>;pageSize?:number;idField?:Path<T>;sort?:Sort<T>[];filter?:Filter<T>|null;group?:Group<T>[];aggregate?:Aggregate<T>[];}

// Inline source configuration is a plain own-property record. Copy top-level
// options without invoking accessors; callback identities and in-place data
// arrays remain caller-owned by their explicitly documented contracts.
const sourceOptionNames=new Set(['serverPaging','serverSorting','serverFiltering','serverGrouping','serverAggregates','clientReadLimit','type','accentFoldingFiltering','inPlaceSort','autoSync','groupPaging','groupedPageRead','offlineStorage','offlineEdits','offlineJournal','schema','transport','page','events','onListenerError','batch','commitBatch','data','read','pageSize','idField','sort','filter','group','aggregate']);
export function snapshotDataSourceOptions<T extends object>(input:unknown):DataSourceOptions<T>{
 if(Array.isArray(input))input={data:input};
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype&&Object.getPrototypeOf(input)!==null)throw TypeError('Invalid native DataSource configuration');
 const result:Record<string,unknown>={};
 for(const key of Reflect.ownKeys(input)){
  const d=Object.getOwnPropertyDescriptor(input,key)!;
  if(typeof key!=='string'||!sourceOptionNames.has(key)||!d.enumerable||!('value' in d))throw TypeError('Invalid native DataSource option');
  result[key]=d.value
 }
 if(result.data!==undefined){if(!Array.isArray(result.data))throw TypeError('DataSource data must be an array');for(let i=0;i<result.data.length;i++){const d=Object.getOwnPropertyDescriptor(result.data,String(i));if(!d||!('value' in d))throw TypeError('DataSource data requires dense own items')}}
 for(const key of ['read','commitBatch','groupedPageRead','onListenerError'])if(result[key]!==undefined&&typeof result[key]!=='function')throw TypeError('Invalid DataSource '+key);
 if(result.batch!==undefined&&typeof result.batch!=='boolean')throw TypeError('Invalid DataSource batch');
 return result as DataSourceOptions<T>
}
export interface DataSnapshot<T>{data:readonly T[];total:number;groupPage?:readonly GroupPageEntry<T>[];recordTotal?:number;offline?:boolean;cachedAt?:number;offlineStorageError?:string;groups?:readonly GroupResult<T>[];aggregates?:AggregateValues;query:Query<T>;loading:boolean;settled:boolean;error:Error|null;revision?:string;}
export interface RecordHandleState<T extends object>{id:RowId;uid:string;available:boolean;row:T|null;dirty:boolean;isNew:boolean;touchedFields:string[];pendingCount:number}
export interface RecordHandle<T extends object>{
 readonly id:RowId;readonly uid:string;readonly available:boolean;readonly dirty:boolean;readonly touchedFields:readonly string[];
 snapshot():RecordHandleState<T>;isNew():boolean;
 get<K extends Extract<keyof T,string>>(field:K):T[K];get(field:Path<T>):unknown;
 toJSON():T;set(field:Path<T>,value:unknown):Promise<DataSnapshot<T>>;
 patch(values:Partial<T>):Promise<DataSnapshot<T>>;cancel():Promise<DataSnapshot<T>>;
 subscribe(listener:(state:RecordHandleState<T>,action:DataSourceChangeAction|'initial')=>void):()=>void;
}
/** Native reference inputs accept a typed ID, a plain record, or a live source-owned record handle. */
export type DataRecordRef<T extends object>=RowId|T|RecordHandle<T>;
/** Explicit typed native model lookup; the legacy default remains a detached snapshot. */
export interface DataRecordLookupOptions {model:true}
/** Explicit index model mode includes unique records with no business ID. */
export interface DataModelAtOptions extends DataRecordLookupOptions {unidentified:true}
export interface UnidentifiedRecordState<T extends object>{id:undefined;uid:string;available:boolean;row:T|null;writable:boolean}
/** Opaque source-owned index record, never usable for ID-based mutation or persistence. */
export interface UnidentifiedRecordHandle<T extends object>{
 readonly id:undefined;readonly uid:string;readonly available:boolean;readonly writable:boolean;
 snapshot():UnidentifiedRecordState<T>;get<K extends Extract<keyof T,string>>(field:K):T[K];get(field:Path<T>):unknown;
 toJSON():T;set(field:Path<T>,value:unknown):Promise<DataSnapshot<T>>;patch(values:Partial<T>):Promise<DataSnapshot<T>>;
 subscribe(listener:(state:UnidentifiedRecordState<T>,action:DataSourceChangeAction|'initial')=>void):()=>void;
}
export type NativeModelHandle<T extends object>=RecordHandle<T>|UnidentifiedRecordHandle<T>;
export interface NativeModelGroup<T extends object>{field:Path<T>;value:Primitive;count:number;aggregates?:AggregateValues;items:NativeModelHandle<T>[]|NativeModelGroup<T>[];hasSubgroups:boolean}
export interface DataSourceModelAccess<T extends object>{
 get(id:RowId):RecordHandle<T>|undefined;at(index:number):NativeModelHandle<T>|undefined;
 getByUid(uid:string):NativeModelHandle<T>|undefined;indexOf(record:NativeModelHandle<T>):number;
 data():NativeModelHandle<T>[]|NativeModelGroup<T>[];view():NativeModelHandle<T>[]|NativeModelGroup<T>[];
 add(row:Partial<T>):Promise<NativeModelHandle<T>|undefined>;insert(index:number,row:Partial<T>):Promise<NativeModelHandle<T>|undefined>;
 remove(record:NativeModelHandle<T>):Promise<DataSnapshot<T>>;retryCreate():Promise<RecordHandle<T>|undefined>;
}

export function recordModelRequested(options:DataRecordLookupOptions|undefined):boolean{
 if(options===undefined)return false;
 if(!options||typeof options!=='object'||Array.isArray(options)||![Object.prototype,null].includes(Object.getPrototypeOf(options))||Reflect.ownKeys(options).length!==1)throw TypeError('Invalid record lookup options');
 const d=Object.getOwnPropertyDescriptor(options,'model');if(!d||!('value'in d)||d.value!==true)throw TypeError('Record lookup requires model:true');return true
}

/** Group metadata is detached; only the verified page's actual record leaves are live handles. */
export interface RecordHandleGroup<T extends object>{
 field:Path<T>;value:Primitive;count:number;aggregates?:AggregateValues;
 items:RecordHandle<T>[]|RecordHandleGroup<T>[];hasSubgroups:boolean
}

export interface ProjectedRecordProof{readonly revision?:string;readonly index?:number}
/** Verify bounded plain structured record equality without invoking accessors. */
function sameProjection(left:unknown,right:unknown):boolean{
 let budget=4096;const seen=new WeakSet<object>();
 const visit=(a:unknown,b:unknown,depth:number):boolean=>{
  if(--budget<0||depth>16)return false;if(Object.is(a,b))return true;
  if(a instanceof Date||b instanceof Date)return a instanceof Date&&b instanceof Date&&a.getTime()===b.getTime();
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||seen.has(a))return false;
  const arr=Array.isArray(a);if(arr!==Array.isArray(b)||!arr&&(!recordObject(a)||!recordObject(b)))return false;
  seen.add(a);try{const ka=Reflect.ownKeys(a),kb=Reflect.ownKeys(b);if(ka.length!==kb.length||ka.length>budget)return false;
   for(const key of ka){if(typeof key!=='string'||['__proto__','constructor','prototype'].includes(key))return false;const ad=Object.getOwnPropertyDescriptor(a,key),bd=Object.getOwnPropertyDescriptor(b,key);if(!ad||!bd||!('value'in ad)||!('value'in bd)||ad.enumerable!==bd.enumerable||!visit(ad.value,bd.value,depth+1))return false}
   return true
  }finally{seen.delete(a)}
 };return visit(left,right,0)
}
type LookupEntry<T extends object>={row:T;index:number;stamp:number};
const recordHandleOwners=new WeakMap<object,{owner:object;id:RowId;uid:string}>();
const indexSnapshots=new WeakMap<object,{owner:object;record:object;id:RowId|undefined;stamp:number|undefined}>();
const forbidden=new Set(['__proto__','constructor','prototype']);
const clone=<V>(x:V):V=>structuredClone(x);
/** Reads own properties only; no expressions or prototype traversal. */
export function getField(row:unknown,path:string):unknown {
 let x=row; for(const part of path.split('.')){if(forbidden.has(part)||x===null||typeof x!=='object'||!Object.prototype.hasOwnProperty.call(x,part))return undefined;x=(x as Record<string,unknown>)[part]};return x;
}
/** Optional schema for native records. Field definitions describe top-level own fields. */
export interface DataField<T extends object=object>{/** Exact own server field path mapped into this canonical top-level model field. */from?:string;type?:'string'|'number'|'boolean'|'date';required?:boolean;nullable?:boolean;readOnly?:boolean;defaultValue?:unknown;parse?:(value:unknown)=>unknown;validate?:(value:unknown,row:Readonly<T>)=>boolean|string}
export interface DataModel<T extends object>{id?:Path<T>;fields?:Record<string,DataField<T>>}
export type SchemaSelector=(string|((response:unknown)=>unknown));
export interface DataSchema<T extends object>{parse?:(response:unknown)=>unknown;data?:SchemaSelector;total?:SchemaSelector;aggregates?:SchemaSelector;groups?:SchemaSelector;revision?:SchemaSelector;errors?:SchemaSelector;model?:DataModel<T>}
export interface HttpReadOptions<T>{url:string|((query:Readonly<Query<T>>)=>string);method?:'GET'|'POST';headers?:HeadersInit;credentials?:RequestCredentials;parameterMap?:(query:Query<T>)=>Record<string,unknown>}
export type TransportMutationKind='create'|'update'|'destroy';
export interface TransportMutationRequest<T>{requestId:string;kind:TransportMutationKind;id:RowId|null;row:Partial<T>|null;previous:T|null}
export interface TransportMutationReceipt{requestId:string;status:'committed'|'rejected'|'conflict';id:RowId|null;message?:string}
export interface HttpMutationOptions<T>{serverGeneratedId?:boolean;url:string|((request:Readonly<TransportMutationRequest<T>>,kind:TransportMutationKind)=>string);method?:'POST'|'PUT'|'PATCH'|'DELETE';headers?:HeadersInit;credentials?:RequestCredentials;parameterMap?:(request:TransportMutationRequest<T>,kind:TransportMutationKind)=>Record<string,unknown>}
export interface TransportMutationState{phase:'idle'|'sending'|'uncertain'|'rejected'|'conflict';requestId?:string;kind?:TransportMutationKind;id?:RowId|null;message?:string}
export type VerifiedMutationReceipt=TransportMutationReceipt&{kind:TransportMutationKind};
export type TransportParameterMap<T>=(...args:[query:Query<T>,operation:'read']|[request:TransportMutationRequest<T>,operation:TransportMutationKind])=>Record<string,unknown>;
export interface TransportCallbackContext<D,R>{data:D;signal:AbortSignal;success:(response:R)=>void;error:(error?:unknown)=>void}
export type TransportCallback<D,R>=(context:TransportCallbackContext<D,R>)=>void|PromiseLike<unknown>;
export type TransportReadCallback<T>=TransportCallback<Query<T>,unknown>;
export type TransportMutationCallback<T>=TransportCallback<TransportMutationRequest<T>,TransportMutationReceipt>;
export interface CallbackReadOptions<T>{handler:TransportReadCallback<T>;timeoutMs?:number}
export interface CallbackMutationOptions<T>{handler:TransportMutationCallback<T>;timeoutMs?:number;serverGeneratedId?:boolean}
export type ReadTransport<T>=HttpReadOptions<T>|string|TransportReadCallback<T>|CallbackReadOptions<T>;
export type MutationTransport<T>=HttpMutationOptions<T>|string|TransportMutationCallback<T>|CallbackMutationOptions<T>;
/** App owns the authenticated connection; an invalidation carries no record or URL. */
/** Authenticated already-committed provider delta; only a complete revision-mode source applies it directly. */
export type DataPushDelta<T extends object=object> = {kind:'create';rows:T|readonly T[];revision:PushRevision}|{kind:'update';rows:Partial<T>|readonly Partial<T>[];upsert?:boolean;revision:PushRevision}|{kind:'destroy';refs:RowId|T|readonly (RowId|T)[];revision:PushRevision}|{kind:'insert';index:number;rows:T|readonly T[];revision:PushRevision}|{kind:'move';index:number;refs:RowId|T|readonly (RowId|T)[];revision:PushRevision};
export interface DataPushSubscription<T extends object=object>{signal:AbortSignal;invalidate():void;error(error?:unknown):void;/** True only when the exact authoritative delta commits; otherwise coalesced invalidation, except disposed. */apply(delta:DataPushDelta<T>):Promise<boolean>}
export type DataPushSubscribe<T extends object=object>=(context:DataPushSubscription<T>)=>void|(()=>void);
export interface DataPushOptions<T extends object=object>{subscribe:DataPushSubscribe<T>;/** Default invalidation-only; revision opts into complete all-client authoritative deltas. */mode?:'invalidate'|'revision';/** Quiet time and minimum spacing between push refresh starts, 100–5000 ms. */debounceMs?:number;/** Maximum coalescing delay while otherwise eligible, up to 30 s. */maxWaitMs?:number;onStateChange?:(state:DataPushState)=>void}
export interface DataPushState{phase:'disabled'|'waiting'|'idle'|'pending'|'paused'|'refreshing'|'error'|'disposed';pending:boolean;refreshes:number;error?:string}
export interface DataTransport<T extends object>{parameterMap?:TransportParameterMap<T>;read:ReadTransport<T>;push?:DataPushSubscribe<T>|DataPushOptions<T>;create?:MutationTransport<T>;update?:MutationTransport<T>;destroy?:MutationTransport<T>}
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const recordObject=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const validObject=(v:unknown):boolean=>recordObject(v);
function safeKey(path:string){if(typeof path!=='string'||!path||path.split('.').some(p=>!p||forbidden.has(p)))throw Error('Unsafe schema path');return path}
type FieldAlias={field:string;path:string;parts:readonly string[]};
type OwnPathValue={present:false}|{present:true;value:unknown};
function safeAliasPath(path:unknown):string{
 if(typeof path!=='string'||path.length>256||path.split('.').length>8||/[\x00-\x1f\x7f]/.test(path))throw Error('Invalid schema field alias');
 return safeKey(path)
}
function ownPathValue(root:unknown,parts:readonly string[]):OwnPathValue{
 let node=root;
 for(let i=0;i<parts.length;i++){
  if(node==null)return {present:false};
  if(!recordObject(node))throw Error('Schema field alias requires a plain own object path');
  const d=Object.getOwnPropertyDescriptor(node,parts[i]);
  if(!d)return {present:false};if(!('value' in d)||!d.enumerable)throw Error('Schema field alias requires enumerable own data properties');
  node=d.value;
 }
 return {present:true,value:node}
}
function eraseAliasPath(root:Record<string,unknown>,parts:readonly string[]){
 let node=root;const parents:Array<{node:Record<string,unknown>;key:string}>=[];
 for(const part of parts.slice(0,-1)){const child=node[part];if(!recordObject(child))return;parents.push({node,key:part});node=child}
 delete node[parts[parts.length-1]];
 for(let i=parents.length-1;i>=0;i--){const parent=parents[i],child=parent.node[parent.key];if(recordObject(child)&&Reflect.ownKeys(child).length===0)delete parent.node[parent.key];else break}
}
function writeAliasPath(root:Record<string,unknown>,parts:readonly string[],value:unknown){
 let node=root;
 for(const part of parts.slice(0,-1)){
  if(!own(node,part))Object.defineProperty(node,part,{value:{},enumerable:true,writable:true,configurable:true});
  const child=node[part];if(!recordObject(child))throw Error('Schema field alias destination is not a plain object');node=child
 }
 const leaf=parts[parts.length-1];if(own(node,leaf))throw Error('Schema field alias conflicts with supplied wire property');
 Object.defineProperty(node,leaf,{value:clone(value),enumerable:true,writable:true,configurable:true})
}
/** Bounded JSON-like own-data snapshot for explicit field mapping; Date stays Date.
 * No accessor, function, inherited object, prototype key or cyclic wire value is evaluated. */
function snapshotWireValue<V>(input:V):V{
 let count=0;const active=new WeakSet<object>();
 const visit=(value:unknown,depth:number):unknown=>{
  if(++count>65536||depth>32)throw RangeError('Mapped schema record exceeds structural bounds');
  if(value===null||value===undefined||typeof value==='string'||typeof value==='boolean')return value;
  if(typeof value==='number'){if(!Number.isFinite(value))throw Error('Invalid mapped numeric value');return value}
  if(typeof value!=='object')throw Error('Mapped schema requires JSON-like own data');
  if(value instanceof Date){const time=Date.prototype.getTime.call(value);if(!Number.isFinite(time))throw Error('Invalid mapped Date');return new Date(time)}
  if(active.has(value))throw Error('Cyclic mapped schema record');active.add(value);
  try{
   if(Array.isArray(value)){
    if(!Number.isSafeInteger(value.length)||value.length>65536||Reflect.ownKeys(value).length!==value.length+1)throw Error('Invalid mapped array');
    return Array.from({length:value.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!('value'in d))throw Error('Mapped array requires own data elements');return visit(d.value,depth+1)})
   }
   if(!recordObject(value))throw Error('Mapped schema requires plain own records');
   const out:Record<string,unknown>={};
   for(const key of Reflect.ownKeys(value)){
    const desc=Object.getOwnPropertyDescriptor(value,key);
    if(typeof key!=='string'||forbidden.has(key)||!desc||!desc.enumerable||!('value'in desc))throw Error('Mapped schema requires safe enumerable own data');
    Object.defineProperty(out,key,{value:visit(desc.value,depth+1),enumerable:true,writable:true,configurable:true})
   }
   return out
  }finally{active.delete(value)}
 };
 return visit(input,0) as V
}
function assertMappedRecord(row:unknown):asserts row is Record<string,unknown>{if(!recordObject(row))throw Error('Invalid schema record');for(const d of Object.values(Object.getOwnPropertyDescriptors(row)))if(!('value'in d))throw Error('Schema record accessors are unsupported')}
function selectSchema(response:unknown,selector:SchemaSelector|undefined,fallback:string){return typeof selector==='function'?selector(response):getField(response,safeKey(selector??fallback))}
function normalizeDecimal(value:string){const [head,tail='']=value.replace(/^\+/,'').split('.'),negative=head.startsWith('-'),whole=head.replace(/^-/, '').replace(/^0+(?=\d)/,''),fraction=tail.replace(/0+$/,'');return (negative&&(whole!=='0'||fraction)?'-':'')+whole+(fraction?'.'+fraction:'')}
function numberFromSchema(value:unknown){if(typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER)return value;
 if(typeof value!=='string'||value.length>128||!/^[-+]?\d+(?:\.\d+)?$/.test(value))throw Error('Expected finite decimal');const n=Number(value);if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)throw Error('Number outside safe range');
 const [m,e]=String(n).split('e');let plain=m;if(e!==undefined){const negative=m.startsWith('-'),[w,f='']=m.replace(/^-/, '').split('.'),d=w+f,p=w.length+Number(e);plain=(negative?'-':'')+(p<=0?'0.'+'0'.repeat(-p)+d:p>=d.length?d+'0'.repeat(p-d.length):d.slice(0,p)+'.'+d.slice(p))}
 if(normalizeDecimal(value)!==normalizeDecimal(plain))throw Error('Decimal precision would be lost');return n}
function dateFromSchema(value:unknown){if(value instanceof Date&&Number.isFinite(value.getTime()))return new Date(value.getTime());
 // ISO date-only and UTC timestamps, no permissive Date.parse rollover or local-zone ambiguity.
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value))throw Error('Expected ISO date or UTC timestamp');
 const date=new Date(value);if(!Number.isFinite(date.getTime()))throw Error('Invalid date');const expected=value.length===10?value+'T00:00:00.000Z':value.includes('.')?value.replace(/\.(\d{1,3})Z$/,(_,s)=>'.'+s.padEnd(3,'0')+'Z'):value.replace(/Z$/,'.000Z');
 if(date.toISOString()!==expected)throw Error('Invalid calendar date');return date}
function schemaValue(value:unknown,field:DataField<any>){
 if(value===undefined){if(field.required)throw Error('Required value missing');return value}
 if(field.parse)value=field.parse(clone(value));
 if(value===undefined){if(field.required)throw Error('Required value missing');return value}
 if(value===null){if(field.nullable!==true)throw Error('Null not allowed');return value}
 switch(field.type){case 'number':return numberFromSchema(value);case 'date':return dateFromSchema(value);case 'boolean':if(value===true||value===false)return value;if(value==='true')return true;if(value==='false')return false;throw Error('Expected boolean');case 'string':if(typeof value!=='string')throw Error('Expected string');return value;case undefined:return clone(value);default:throw Error('Unknown schema field type')}
}
function equalField(a:unknown,b:unknown){if(a instanceof Date&&b instanceof Date)return a.getTime()===b.getTime();return Object.is(a,b)}
/** Validated schema adapter, independent of widget instances and untrusted response paths. */
export class RecordSchema<T extends object>{
 private readonly definition:DataSchema<T>;readonly idField:Path<T>;readonly hasModel:boolean;private readonly aliases:FieldAlias[]=[];private readonly canonicalAliases=new Map<string,FieldAlias>();private readonly wireAliases=new Map<string,FieldAlias>();
 constructor(schema:DataSchema<T>={},idField?:Path<T>){if(!validObject(schema))throw Error('Invalid schema');this.hasModel=!!schema.model;if(schema.model&&!validObject(schema.model))throw Error('Invalid model');const id=schema.model?.id;if(id&&idField&&id!==idField)throw Error('Conflicting model ID');this.idField=safeKey(id??idField??'id') as Path<T>;const fields=Object.create(null) as Record<string,DataField<T>>;if(schema.model?.fields!==undefined&&!validObject(schema.model.fields))throw Error('Invalid model fields');
 for(const [name,d] of Object.entries(Object.getOwnPropertyDescriptors(schema.model?.fields??{}))){if(!('value'in d)||!d.enumerable)throw Error('Schema fields require enumerable own options');const f=d.value as DataField<T>;safeKey(name);if(name.includes('.')||!validObject(f)||Object.values(Object.getOwnPropertyDescriptors(f)).some(x=>!('value'in x)))throw Error('Schema fields must be top-level own records');if(f.type!==undefined&&!['string','number','boolean','date'].includes(f.type))throw Error('Invalid field type');for(const flag of ['required','nullable','readOnly'] as const)if(f[flag]!==undefined&&typeof f[flag]!=='boolean')throw Error('Invalid field flag');for(const fn of ['parse','validate'] as const)if(f[fn]!==undefined&&typeof f[fn]!=='function')throw Error('Invalid field callback');if(f.readOnly&&f.type===undefined)throw Error('Read-only field requires scalar type');if(f.from!==undefined){const path=safeAliasPath(f.from);if(path!==name){const alias={field:name,path,parts:path.split('.')};this.aliases.push(alias);this.canonicalAliases.set(name,alias)}}fields[name]={...f,...(own(f,'defaultValue')?{defaultValue:clone(f.defaultValue)}:{})}}
 for(const alias of this.aliases){const {path,parts}=alias;if(own(fields,parts[0])||parts[0]===this.idField.split('.')[0])throw Error('Schema field alias conflicts with canonical field: '+path);for(const prior of this.wireAliases.keys())if(prior===path||prior.startsWith(path+'.')||path.startsWith(prior+'.'))throw Error('Conflicting schema field aliases: '+path);this.wireAliases.set(path,alias)}
 for(const key of ['data','total','aggregates','groups','revision','errors'] as const){const selector=schema[key];if(selector!==undefined&&typeof selector!=='function')safeKey(selector)}
 if(schema.parse!==undefined&&typeof schema.parse!=='function')throw Error('Invalid schema parser');this.definition={...schema,model:schema.model?{id:this.idField,fields}:undefined}
 }
 private fields():Record<string,DataField<T>>{return this.definition.model?.fields??Object.create(null)}
 private canonicalName(field:string):string{return this.wireAliases.get(safeKey(field))?.field??field}
 private wireName(field:string):string{safeKey(field);if(this.wireAliases.has(field))throw Error('Wire alias already used; supply canonical model field');return this.canonicalAliases.get(field)?.path??field}
 /** Normalize only explicitly mapped own properties; never mutate the provider record. */
 private canonicalRecord(input:unknown):Record<string,unknown>{
  if(!recordObject(input))throw Error('Invalid schema record');
  if(!this.aliases.length)return clone(input);
  assertMappedRecord(input);
  const mapped=this.aliases.map(alias=>({alias,wire:ownPathValue(input,alias.parts),model:ownPathValue(input,[alias.field])}));
  const row=snapshotWireValue(input);
  for(const {alias,wire,model} of mapped)if(wire.present){
   if(model.present&&!equalField(model.value,wire.value))throw Error('Conflicting model and wire field: '+alias.field);
   if(!model.present)Object.defineProperty(row,alias.field,{value:clone(wire.value),enumerable:true,writable:true,configurable:true});
   eraseAliasPath(row,alias.parts)
  }
  return row
 }
 /** Explicit detached outgoing DTO. Only fields supplied by the caller are mapped;
  * no defaults, hidden data, network request or transport mutation is introduced. */
 toWireRecord(row:Readonly<Partial<T>>):Record<string,unknown>{
  assertMappedRecord(row);
  const plan=this.aliases.map(alias=>({alias,model:ownPathValue(row,[alias.field]),wire:ownPathValue(row,alias.parts)}));
  if(plan.some(p=>p.wire.present))throw Error('Conflicting outbound schema field; supply canonical model fields');
  const out=snapshotWireValue(row) as Record<string,unknown>;
  for(const {alias,model} of plan)if(model.present){
   delete out[alias.field];writeAliasPath(out,alias.parts,model.value)
  }
  return out
 }
 /** Explicit detached server query; descriptor values and scope are unchanged. */
 toWireQuery(query:Query<T>):Query<Record<string,unknown>>{
  const q=snapshotWireValue(query);validateIndependentQuery(q);
  const field=(name:string)=>this.wireName(name);
  const leaf=<K extends {field:Path<T>}>(d:K)=>({...d,field:field(d.field)});
  const filter=(input:Filter<T>):Filter<Record<string,unknown>>=>'filters' in input?{...input,filters:input.filters.map(filter)}:leaf(input);
  return {offset:q.offset,take:q.take,sort:q.sort.map(leaf),filter:q.filter?filter(q.filter):null,group:q.group.map(g=>({...leaf(g),...(g.aggregates?{aggregates:g.aggregates.map(leaf)}:{})})),aggregate:q.aggregate.map(leaf)}
 }

 /** Create validates defaults and all declared fields without mutating input. */
 create(input:Partial<T>):T{return this.normalize(input,true)}
 load(input:unknown):T{return this.normalize(input,false)}
 /** Validate non-ID fields while omitting a server-assigned identity. */
 createDraft(input:Partial<T>):Partial<T>{return this.normalize(input,true,true)}
 private normalize(input:unknown,defaults:boolean,generated=false):T{
 const row=this.canonicalRecord(input);
 if(generated){if(this.idField.includes('.')||getField(row,this.idField)!=null)throw Error('Generated identity requires absent or null top-level ID');delete row[this.idField]}
 for(const [key,f] of Object.entries(this.fields())){if(generated&&key===this.idField)continue;const value=own(row,key)?row[key]:undefined;try{const raw=value===undefined&&defaults&&own(f,'defaultValue')?clone(f.defaultValue):value;const normalized=schemaValue(raw,f);if(normalized!==undefined||own(row,key))row[key]=normalized}catch(e){throw Error('Field '+key+': '+(e instanceof Error?e.message:String(e)))}}
 for(const [key,f] of Object.entries(this.fields()))if(f.validate&&(!generated||key!==this.idField)){const valid=f.validate(clone(row[key]),clone(row) as T);if(valid!==true)throw Error('Field '+key+': '+(typeof valid==='string'?valid:'Validation failed'))}
 if(this.hasModel&&!generated){const id=getField(row,this.idField);if(!(typeof id==='string'&&id.length>0||typeof id==='number'&&Number.isSafeInteger(id)))throw Error('Invalid model identity')}
 return row as T
 }
 /** Normalize only changed fields; preserve already parsed existing values. */
 update(previous:T,patch:Partial<T>,external=false):{row:T;patch:Partial<T>}{
 if(!recordObject(patch))throw Error('Invalid schema patch');const normalized=this.canonicalRecord(patch),fields=this.fields();
 for(const [key,f] of Object.entries(fields))if(own(normalized,key)){try{const value=schemaValue(normalized[key],f);if(f.readOnly&&!external&&!equalField(getField(previous,key),value))throw Error('Read-only field');normalized[key]=value}catch(e){throw Error('Field '+key+': '+(e instanceof Error?e.message:String(e)))}}
 const row={...previous,...normalized} as T;
 for(const [key,f] of Object.entries(fields)){const value=getField(row,key);if(value===undefined&&f.required)throw Error('Field '+key+': Required value missing');if(f.validate){const valid=f.validate(clone(value),clone(row));if(valid!==true)throw Error('Field '+key+': '+(typeof valid==='string'?valid:'Validation failed'))}}
 if(this.hasModel&&!equalField(getField(previous,this.idField),getField(row,this.idField)))throw Error('Row identity cannot change');return {row,patch:normalized as Partial<T>}
 }
 rows(input:unknown,create=false):T[]{if(!Array.isArray(input))throw Error('Invalid schema rows');const rows=input.map(r=>create?this.create(r):this.load(r));if(this.hasModel){const ids=rows.map(r=>getField(r,this.idField));if(new Set(ids).size!==ids.length)throw Error('Duplicate model identity')}return rows}
 response(raw:unknown,q:Query<T>):ReadResult<T>{const s=this.definition,response=s.parse?s.parse(raw):raw;
 const errors=s.errors===undefined?undefined:selectSchema(response,s.errors,'errors');if(errors!==undefined&&errors!==null&&errors!==false&&errors!==''&&!(Array.isArray(errors)&&errors.length===0)&&!(recordObject(errors)&&Object.keys(errors).length===0))throw Error('Server reported schema errors');
 const data=this.rows(selectSchema(response,s.data,'data')),total=selectSchema(response,s.total,'total'),aggregates=selectSchema(response,s.aggregates,'aggregates'),groups=selectSchema(response,s.groups,'groups'),revision=selectSchema(response,s.revision,'revision');
 if(typeof total!=='number'||!Number.isSafeInteger(total)||total<0)throw Error('Invalid schema total');if(revision!==undefined&&(typeof revision!=='string'||!revision||revision.length>256))throw Error('Invalid schema revision');
 const parseAggregates=(input:unknown):AggregateValues|undefined=>{if(input===undefined)return undefined;if(!recordObject(input))throw Error('Invalid schema aggregates');const out=Object.create(null) as AggregateValues;for(const [wireField,values] of Object.entries(input)){const field=this.canonicalName(wireField);if(own(out,field))throw Error('Conflicting aggregate field aliases: '+field);if(!recordObject(values))throw Error('Invalid aggregate values');const v:Record<string,Primitive>=Object.create(null);for(const [key,value] of Object.entries(values)){if(!['count','sum','average','min','max'].includes(key))throw Error('Invalid aggregate operation');let normalized:unknown=value;if(value!==null){if(key==='count'){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw Error('Invalid aggregate count')}else if(key==='sum'||key==='average')normalized=numberFromSchema(value);else if(own(this.fields(),field))normalized=schemaValue(value,this.fields()[field]);}if(normalized!==null&&!(normalized instanceof Date&&Number.isFinite(normalized.getTime()))&&!(typeof normalized==='number'&&Number.isFinite(normalized))&&typeof normalized!=='string'&&typeof normalized!=='boolean')throw Error('Invalid aggregate scalar');v[key]=normalized as Primitive}out[field]=v}return out};
 const visit=(input:unknown,depth:number):GroupResult<T>[]=>{if(!Array.isArray(input)||depth>=q.group.length||input.length>q.take)throw Error('Invalid schema groups');return input.map(g=>{if(!recordObject(g)||typeof g.field!=='string'||this.canonicalName(g.field)!==q.group[depth].field||g.hasSubgroups!==(depth<q.group.length-1)||typeof g.count!=='number'||!Number.isSafeInteger(g.count)||g.count<0||!Array.isArray(g.items))throw Error('Invalid schema group');const field=this.canonicalName(g.field as string);const f=this.fields()[field];const value=f&&g.value!=null?schemaValue(g.value,f):g.value;if(value!=null&&!(value instanceof Date&&Number.isFinite(value.getTime()))&&!(typeof value==='number'&&Number.isFinite(value))&&typeof value!=='string'&&typeof value!=='boolean')throw Error('Invalid group value');return{field:field as Path<T>,value:value as Primitive,count:g.count,hasSubgroups:g.hasSubgroups as boolean,aggregates:parseAggregates(g.aggregates),items:g.hasSubgroups?visit(g.items,depth+1):this.rows(g.items)}})};
 const parsedGroups=groups===undefined?undefined:q.group.length===0&&Array.isArray(groups)&&groups.length===0?undefined:visit(groups,0);
 if(q.group.length&&parsedGroups===undefined)throw Error('Schema group response required');
 if(q.aggregate.length&&aggregates===undefined)throw Error('Schema aggregates required');
 if(parsedGroups){let leaves=0;const byId=new Map(data.map(row=>[getField(row,this.idField),row])),seen=new Set<unknown>();const verify=(nodes:GroupResult<T>[],parents:GroupResult<T>[]=[])=>{for(const g of nodes){const path=[...parents,g],before=leaves;if(g.hasSubgroups)verify(g.items as GroupResult<T>[],path);else{g.items=(g.items as T[]).map(item=>{leaves++;if(leaves>data.length)throw Error('Schema groups exceed verified page');let row=item;if(this.hasModel){const id=getField(item,this.idField),canonical=byId.get(id);if(!canonical||seen.has(id))throw Error('Group rows must match verified page');seen.add(id);row=canonical}for(const part of path){const v=getField(row,part.field);if(!(v==null&&part.value==null)&&!equalField(v,part.value))throw Error('Group row does not match group value')}return row})}if(g.count<leaves-before)throw Error('Invalid schema group count')}};verify(parsedGroups);if(leaves!==data.length||this.hasModel&&seen.size!==byId.size)throw Error('Group rows must match verified page')}

 return {data,total,aggregates:parseAggregates(aggregates),groups:parsedGroups,revision:revision as string|undefined}
 }
}
function httpRead<T extends object>(input:HttpReadOptions<T>|string,rootMap?:TransportParameterMap<T>){const opts=typeof input==='string'?{url:input}:input;if(!recordObject(opts)||!['string','function'].includes(typeof opts.url)||!opts.url||!['GET','POST'].includes(opts.method??'GET')||!['omit','same-origin','include'].includes(opts.credentials??'same-origin')||opts.parameterMap!==undefined&&typeof opts.parameterMap!=='function')throw Error('Invalid HTTP read config');const method=opts.method??'GET',headers=new Headers(opts.headers),credentials=opts.credentials??'same-origin',url=opts.url,mapper=opts.parameterMap??(rootMap?((q:Query<T>)=>rootMap(q,'read')):undefined);
 return async(q:Query<T>,signal:AbortSignal):Promise<unknown>=>{const address=typeof url==='function'?url(clone(q)):url;if(typeof address!=='string'||!address)throw Error('Invalid HTTP read URL');const target=new URL(address,typeof document==='undefined'?undefined:document.baseURI);if(!['http:','https:'].includes(target.protocol)||target.username||target.password||target.hash)throw Error('Invalid HTTP read URL');const params=mapper?mapper(clone(q)):{...q};if(!recordObject(params))throw Error('Invalid HTTP parameter map');const h=new Headers(headers);let body:string|undefined;if(method==='GET'){for(const [k,v] of Object.entries(params)){safeKey(k);if(v!==undefined)target.searchParams.set(k,typeof v==='string'?v:JSON.stringify(v))}}else{if(!h.has('content-type'))h.set('content-type','application/json');body=JSON.stringify(params)}const response=await fetch(target,{method,headers:h,credentials,redirect:'error',body,signal});if(!response.ok)throw Error('HTTP '+response.status);return response.json()}
}

function isCallback(input:unknown):boolean{return typeof input==='function'||recordObject(input)&&own(input,'handler')}
function callbackConfig<D,R>(input:unknown,kind:'read'|TransportMutationKind):{handler:TransportCallback<D,R>;timeout:number;generated:boolean}{
 const opts=typeof input==='function'?{handler:input}:input;
 if(!recordObject(opts)||typeof opts.handler!=='function'||Object.keys(opts).some(k=>!['handler','timeoutMs',...(kind==='create'?['serverGeneratedId']:[])].includes(k))||opts.serverGeneratedId!==undefined&&typeof opts.serverGeneratedId!=='boolean')throw Error('Invalid callback transport: '+kind);
 const timeout=opts.timeoutMs??30000;if(typeof timeout!=='number'||!Number.isInteger(timeout)||timeout<1||timeout>120000)throw Error('Invalid callback transport timeout');
 return {handler:opts.handler as TransportCallback<D,R>,timeout,generated:opts.serverGeneratedId===true};
}
function invokeTransport<D,R>(handler:TransportCallback<D,R>,data:D,parent:AbortSignal,timeout:number):Promise<R>{
 return new Promise((resolve,reject)=>{
  const ctl=new AbortController();let settled=false;let timer:ReturnType<typeof setTimeout>|undefined;
  const cleanup=()=>{if(timer!==undefined)clearTimeout(timer);parent.removeEventListener('abort',abort)};
  const fail=(e:unknown)=>{if(settled)return;settled=true;cleanup();ctl.abort(e);reject(e instanceof Error?e:new Error(typeof e==='string'?e:'Transport callback failed'))};
  const abort=()=>fail(parent.reason??new Error('Transport callback aborted'));
  const success=(response:R)=>{if(settled)return;let result:R;try{result=clone(response)}catch(e){fail(e);return}settled=true;cleanup();resolve(result)};
  if(parent.aborted){abort();return}parent.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>fail(new Error('Transport callback timeout')),timeout);
  try{const returned=handler({data:clone(data),signal:ctl.signal,success,error:fail});if(returned!==undefined)Promise.resolve(returned).catch(fail)}catch(e){fail(e)}
 });
}
function transportRead<T extends object>(input:ReadTransport<T>,rootMap?:TransportParameterMap<T>){
 if(!isCallback(input))return httpRead(input as HttpReadOptions<T>|string,rootMap);
 const cfg=callbackConfig<Query<T>,unknown>(input,'read');
 return (q:Query<T>,signal:AbortSignal)=>invokeTransport(cfg.handler,q,signal,cfg.timeout);
}

const mutationKinds=['create','update','destroy'] as const;
function stableMutationId(id:unknown):id is RowId{return typeof id==='string'&&id.length>0&&id.length<=512||typeof id==='number'&&Number.isSafeInteger(id)}
type PreparedMutation<T>={request:TransportMutationRequest<T>;knownIds?:Set<RowId>;send:(signal:AbortSignal)=>Promise<TransportMutationReceipt>};
function httpMutation<T>(kind:TransportMutationKind,input:HttpMutationOptions<T>|string,rootMap?:TransportParameterMap<T>):(request:TransportMutationRequest<T>)=>PreparedMutation<T>{
 const opts=typeof input==='string'?{url:input}:input,method=opts?.method??(kind==='create'?'POST':kind==='update'?'PATCH':'DELETE'),allowed=kind==='create'?['POST']:kind==='update'?['POST','PUT','PATCH']:['POST','DELETE'];
 if(!recordObject(opts)||opts.serverGeneratedId!==undefined&&(typeof opts.serverGeneratedId!=='boolean'||kind!=='create')||!['string','function'].includes(typeof opts.url)||!opts.url||!allowed.includes(method)||!['omit','same-origin','include'].includes(opts.credentials??'same-origin')||opts.parameterMap!==undefined&&typeof opts.parameterMap!=='function')throw Error('Invalid HTTP mutation config: '+kind);
 const headers=new Headers(opts.headers),mapper=opts.parameterMap??rootMap,credentials=opts.credentials??'same-origin',url=opts.url,generated=opts.serverGeneratedId===true;
 return request=>{
  if(generated!==(request.id===null))throw Error('Invalid generated identity request');
  const address=typeof url==='function'?url(clone(request),kind):url;if(typeof address!=='string'||!address)throw Error('Invalid HTTP mutation URL');const target=new URL(address,typeof document==='undefined'?undefined:document.baseURI);
  if(!['http:','https:'].includes(target.protocol)||target.username||target.password||target.hash)throw Error('Invalid HTTP mutation URL');
  const params=mapper?mapper(clone(request),kind):clone(request);
  if(!recordObject(params))throw Error('Invalid HTTP mutation parameter map');
  for(const k of Object.keys(params))safeKey(k);
  const body=JSON.stringify(params);if(!body||body.length>2_000_000)throw Error('Invalid or excessive HTTP mutation body');
  const h=new Headers(headers);h.set('content-type','application/json');h.set('idempotency-key',request.requestId);
  return {request:clone(request),send:async signal=>{
    signal.throwIfAborted();const response=await fetch(target,{method,headers:h,credentials,redirect:'error',body,signal});
    // An HTTP status alone is NOT evidence that a mutation was or was not applied.
    const reader=response.body?.getReader();if(!reader)throw Error('Missing mutation receipt');const chunks:Uint8Array[]=[];let size=0;try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>65536){await reader.cancel();throw Error('Mutation receipt exceeds limit')}chunks.push(part.value)}}finally{reader.releaseLock()}const encoded=new Uint8Array(size);let offset=0;for(const part of chunks){encoded.set(part,offset);offset+=part.byteLength}const raw=JSON.parse(new TextDecoder().decode(encoded)) as TransportMutationReceipt;
    return verifyMutationReceipt(raw,request,generated,response.ok);
  }};
 };
}
function verifyMutationReceipt<T>(raw:TransportMutationReceipt,request:TransportMutationRequest<T>,generated:boolean,responseOK=true):TransportMutationReceipt{
 if(!recordObject(raw)||raw.requestId!==request.requestId||!['committed','rejected','conflict'].includes(raw.status)||(generated?(raw.status==='committed'?!stableMutationId(raw.id):raw.id!==null):raw.id!==request.id)||raw.message!==undefined&&(typeof raw.message!=='string'||raw.message.length>1024)||raw.status==='committed'&&!responseOK)throw Error('Unverified HTTP mutation receipt');
 return {requestId:raw.requestId,id:raw.id,status:raw.status,...(raw.message===undefined?{}:{message:raw.message})};
}
function transportMutation<T>(kind:TransportMutationKind,input:MutationTransport<T>,rootMap?:TransportParameterMap<T>):(request:TransportMutationRequest<T>)=>PreparedMutation<T>{
 if(!isCallback(input))return httpMutation(kind,input as HttpMutationOptions<T>|string,rootMap);
 const cfg=callbackConfig<TransportMutationRequest<T>,TransportMutationReceipt>(input,kind);
 return request=>{if(cfg.generated!==(request.id===null))throw Error('Invalid generated identity request');const original=clone(request);return {request:clone(original),send:async signal=>verifyMutationReceipt(await invokeTransport(cfg.handler,original,signal,cfg.timeout),original,cfg.generated)}};
}
/** Native read-only OData collection transport. No server-provided URL is followed. */
function odataRead<T extends object>(type:DataSourceType,input:ReadTransport<T>){
 if(isCallback(input))throw Error('OData requires HTTP read transport');
 const v4=type==='odata-v4',opts=typeof input==='string'?{url:input}:input as HttpReadOptions<T>;
 if(!recordObject(opts)||typeof opts.url!=='string'||!opts.url||opts.method!==undefined&&opts.method!=='GET'||opts.parameterMap!==undefined||!['omit','same-origin','include'].includes(opts.credentials??'same-origin'))throw Error('Invalid OData read config');
 const url=opts.url,headers=new Headers(opts.headers),credentials=opts.credentials??'same-origin';
 if(!headers.has('accept'))headers.set('accept','application/json');
 const path=(f:string)=>{const parts=f.split('.');if(parts.some(p=>!/^[_A-Za-z][_A-Za-z0-9]*$/.test(p)||forbidden.has(p)))throw Error('Invalid OData field path');return parts.join('/')};
 const literal=(v:Primitive):string=>{
  if(v===null)return 'null';
  if(typeof v==='string')return "'"+v.replace(/'/g,"''")+"'";
  if(typeof v==='boolean')return String(v);
  if(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER){
   // V2 uses type suffixes for Decimal/Int64; an untyped descriptor cannot infer the EDM type safely.
   if(!v4&&(!Number.isInteger(v)||v>2147483647||v< -2147483648))throw Error('OData v2 numeric filter requires an Int32 value');
   return String(v);
  }
  if(v instanceof Date&&Number.isFinite(v.getTime())){const iso=v.toISOString();if(!/^\d{4}-/.test(iso))throw Error('Unsupported OData date');return v4?iso:"datetimeoffset'"+iso+"'"}
  throw Error('Unsupported OData literal');
 };
 const filter=(f:Filter<T>):string=>{
  if('filters' in f){if(!f.filters.length)throw Error('Empty OData filter group');if(f.filters.length===1)return filter(f.filters[0]);return '('+f.filters.map(filter).join(' '+f.logic+' ')+')'}
  if(f.strictType)throw Error('OData strictType is unsupported; EDM type is server-defined');
  const field=path(f.field),op=f.operator;
  if(op==='isnull'||op==='isnotnull')return field+(op==='isnull'?' eq null':' ne null');
  if(op==='isempty'||op==='isnotempty')return op==='isempty'?field+" eq ''":"("+field+" ne null and "+field+" ne '')";
  const textOp=['contains','doesnotcontain','startswith','endswith'].includes(op);
  if(textOp&&typeof f.value!=='string')throw Error('OData string function requires a string');
  const ic=typeof f.value==='string'&&f.ignoreCase!==false;
  const a=ic?'tolower('+field+')':field,b=literal(ic?(f.value as string).toLowerCase():f.value);
  if(textOp){
   const call=op==='contains'||op==='doesnotcontain'?(v4?'contains('+a+','+b+')':'substringof('+b+','+a+')'):op+'('+a+','+b+')';
   return '('+field+' ne null and '+call+' eq '+(op==='doesnotcontain'?'false':'true')+')';
  }
  const operators={eq:'eq',neq:'ne',lt:'lt',lte:'le',gt:'gt',gte:'ge'} as const;
  const comparison=a+' '+operators[op as keyof typeof operators]+' '+b;
  if(['lt','lte','gt','gte'].includes(op)){if(f.value===null)throw Error('OData ordered comparison requires a non-null value');return '('+field+' ne null and '+comparison+')'}
  return comparison;
 };
 return async(q:Query<T>,signal:AbortSignal):Promise<ReadResult<T>>=>{
  validateIndependentQuery(q);if(q.group.length||q.aggregate.length)throw Error('OData grouping and aggregates require a separate provider');
  const target=new URL(url,typeof document==='undefined'?undefined:document.baseURI);
  if(!['http:','https:'].includes(target.protocol)||target.username||target.password||target.hash)throw Error('Invalid OData URL');
  // Prevent preconfigured query options from silently overriding count/filter/page semantics.
  for(const key of target.searchParams.keys())if(key.startsWith('$')||['skip','top','count','inlinecount','orderby','filter','apply','search','skiptoken'].includes(key.toLowerCase()))throw Error('OData collection URL must not predefine system query options');
  target.searchParams.set('$skip',String(q.offset));target.searchParams.set('$top',String(q.take));target.searchParams.set(v4?'$count':'$inlinecount',v4?'true':'allpages');
  if(q.sort.length)target.searchParams.set('$orderby',q.sort.map(s=>path(s.field)+' '+s.dir).join(','));
  if(q.filter)target.searchParams.set('$filter',filter(q.filter));
  // OData percent encoding uses %20, not form-url-encoded spaces.
  target.search=target.searchParams.toString().replace(/\+/g,'%20');
  if(target.href.length>32000)throw Error('OData query exceeds URL limit');
  const response=await fetch(target,{method:'GET',headers:new Headers(headers),credentials,redirect:'error',signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  const raw:unknown=await response.json();if(!recordObject(raw)||own(raw,'error'))throw Error('Invalid OData envelope');
  const envelope=v4?raw:raw.d;if(!recordObject(envelope))throw Error('Invalid OData envelope');
  const data=v4?envelope.value:envelope.results;
  if(v4&&own(envelope,'@odata.count')&&own(envelope,'@count'))throw Error('Ambiguous OData count');
  const count=v4?(own(envelope,'@odata.count')?envelope['@odata.count']:envelope['@count']):envelope.__count;
  const total=typeof count==='string'&&/^(0|[1-9]\d*)$/.test(count)&&count.length<=16?Number(count):count;
  if(!Array.isArray(data)||typeof total!=='number'||!Number.isSafeInteger(total)||total<0||data.length!==Math.min(q.take,Math.max(0,total-q.offset))||data.some(row=>!recordObject(row)))throw Error('Invalid OData page or count');
  return {data:data as T[],total};
 };
}

const comparable=(x:unknown,ic=false):unknown=>x instanceof Date?x.getTime():ic&&typeof x==='string'?x.toLocaleLowerCase():x;
// Reuse one collator for the realm's default locale and the exact legacy
// numeric/variant comparison. Repeated localeCompare with an options object
// constructs ICU state during each comparison in a large sort.
let naturalCollator:Intl.Collator|undefined;
function compareNatural(x:string,y:string):number{return (naturalCollator??=new Intl.Collator(undefined,{numeric:true,sensitivity:'variant'})).compare(x,y)}
export function compare(a:unknown,b:unknown):number {
 const x=comparable(a),y=comparable(b); if(Object.is(x,y))return 0;if(x==null&&y==null)return 0;if(x==null)return -1;if(y==null)return 1;
 if(typeof x==='number'&&typeof y==='number'){if(Number.isNaN(x))return Number.isNaN(y)?0:1;if(Number.isNaN(y))return -1;return x<y?-1:x>y?1:0;}
 if(typeof x==='boolean'&&typeof y==='boolean')return Number(x)-Number(y);
 return compareNatural(String(x),String(y));
}
const accentCollators=new Map<string,{base:Intl.Collator;caseSensitive:Intl.Collator}>();
function accentLocale(locale:string):string{if(typeof locale!=='string'||!locale.trim()||locale.length>100)throw Error('Invalid accentFoldingFiltering locale');try{const canonical=Intl.getCanonicalLocales(locale);if(canonical.length!==1||!Intl.Collator.supportedLocalesOf(canonical).length)throw Error('Unsupported locale');return canonical[0]}catch{throw Error('Invalid or unsupported accentFoldingFiltering locale')}}
function accentCollator(locale:string,ignoreCase:boolean):Intl.Collator{let pair=accentCollators.get(locale);if(!pair){const canonical=accentLocale(locale);pair={base:new Intl.Collator(canonical,{usage:'search',sensitivity:'base'}),caseSensitive:new Intl.Collator(canonical,{usage:'search',sensitivity:'case'})};if(accentCollators.size>=32)accentCollators.delete(accentCollators.keys().next().value!);accentCollators.set(locale,pair)}return ignoreCase?pair.base:pair.caseSensitive}
/** Locale-aware accent matching over canonical base-letter + combining-mark units.
 * Equality is collation-based; substring matches do not expand ligatures into multiple units.
 */
export function matchText(value:string,term:string,operator:'eq'|'neq'|'contains'|'doesnotcontain'|'startswith'|'endswith'='contains',ignoreCase=true,locale?:string):boolean{
 if(locale===undefined){const a=ignoreCase?value.toLocaleLowerCase():value,b=ignoreCase?term.toLocaleLowerCase():term;switch(operator){case 'eq':return a===b;case 'neq':return a!==b;case 'contains':return a.includes(b);case 'doesnotcontain':return !a.includes(b);case 'startswith':return a.startsWith(b);case 'endswith':return a.endsWith(b)}}
 const collator=accentCollator(locale!,ignoreCase);if(operator==='eq'||operator==='neq'){const same=collator.compare(value,term)===0;return operator==='eq'?same:!same}
 const a=value.normalize('NFC'),b=term.normalize('NFC');let found=false;
 if(!b.length)found=true;else {
  const units=(text:string)=>text.match(/\P{M}\p{M}*|\p{M}+/gu)??[];
  const needle=units(b),source=units(a),length=needle.length;
  if(length&&length<=source.length){const max=source.length-length,first=operator==='endswith'?max:0,last=operator==='startswith'?0:max;
   for(let i=first;i<=last;i++){let equal=true;for(let j=0;j<length;j++)if(collator.compare(source[i+j],needle[j])!==0){equal=false;break}if(equal){found=true;break}}}
 }
 return operator==='doesnotcontain'?!found:found
}
export function matches<T>(row:T,f:Filter<T>|null,accentFoldingFiltering?:string):boolean {
 if(!f)return true;if('filters' in f)return f.logic==='and'?f.filters.every(a=>matches(row,a,accentFoldingFiltering)):f.filters.some(a=>matches(row,a,accentFoldingFiltering));
 const raw=getField(row,f.field);if(f.strictType&&(f.operator==='eq'||f.operator==='neq')){const type=(v:unknown)=>v instanceof Date?'date':v===null?'null':typeof v;if(type(raw)!==type(f.value))return f.operator==='neq'}if(accentFoldingFiltering!==undefined&&typeof raw==='string'&&typeof f.value==='string'&&['eq','neq','contains','doesnotcontain','startswith','endswith'].includes(f.operator)&&!((f.operator==='eq'||f.operator==='neq')&&f.strictType&&f.ignoreCase===false))return matchText(raw,f.value,f.operator as 'eq'|'neq'|'contains'|'doesnotcontain'|'startswith'|'endswith',f.ignoreCase!==false,accentFoldingFiltering);
 const x=comparable(raw,f.ignoreCase!==false),y=comparable(f.value,f.ignoreCase!==false);const c=compare(x,y);
 switch(f.operator){case 'eq':return x===y;case 'neq':return x!==y;case 'lt':return x!=null&&y!=null&&c<0;case 'lte':return x!=null&&y!=null&&c<=0;case 'gt':return x!=null&&y!=null&&c>0;case 'gte':return x!=null&&y!=null&&c>=0;case 'contains':return x!=null&&String(x).includes(String(y??''));case 'doesnotcontain':return x!=null&&!String(x).includes(String(y??''));case 'startswith':return x!=null&&String(x).startsWith(String(y??''));case 'endswith':return x!=null&&String(x).endsWith(String(y??''));case 'isnull':return x==null;case 'isnotnull':return x!=null;case 'isempty':return x==='';case 'isnotempty':return x!=null&&x!=='';}
}
export function summarize<T>(rows:readonly T[],specs:readonly Aggregate<T>[]):AggregateValues {
 const out:AggregateValues=Object.create(null); for(const s of specs){if(forbidden.has(s.field))continue;const vs=rows.map(r=>getField(r,s.field)).filter(v=>v!=null);const nums=vs.filter((v):v is number=>typeof v==='number'&&Number.isFinite(v));let value:Primitive=null;
 switch(s.aggregate){case 'count':value=vs.length;break;case 'sum':value=nums.reduce((a,b)=>a+b,0);break;case 'average':value=nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:null;break;case 'min':case 'max':{const usable=vs.filter((v):v is Exclude<Primitive,null|undefined>=>typeof v==='number'&&Number.isFinite(v)||typeof v==='string'||typeof v==='boolean'||v instanceof Date);for(const v of usable)if(value===null||(s.aggregate==='min'?compare(v,value)<0:compare(v,value)>0))value=v;break;}}
 (out[s.field]??=Object.create(null))[s.aggregate]=value;
 }return out;
}
export function makeGroups<T>(rows:readonly T[],groups:readonly Group<T>[]):GroupResult<T>[] {
 if(!groups.length)return [];const [g,...rest]=groups; const bins=new Map<string,{value:Primitive;rows:T[]}>(); for(const row of rows){const raw=getField(row,g.field);const value=(raw instanceof Date||raw==null||['string','number','boolean'].includes(typeof raw)?raw:String(raw)) as Primitive;const key=JSON.stringify([value instanceof Date?'date':typeof value,value??null]);let bin=bins.get(key);if(!bin){bin={value,rows:[]};bins.set(key,bin)}bin.rows.push(row)}
 return [...bins.values()].sort((a,b)=>compare(a.value,b.value)*(g.dir==='desc'?-1:1)).map(({value,rows:items})=>({field:g.field,value,count:items.length,aggregates:summarize(items,g.aggregates??[]),hasSubgroups:rest.length>0,items:rest.length?makeGroups(items,rest):items}));
}
function effectiveSort<T>(q:Query<T>):Sort<T>[]{return [...q.group,...q.sort.filter(s=>!q.group.some(g=>g.field===s.field))]}
function rowComparator<T>(sort:readonly Sort<T>[]):(a:T,b:T)=>number{return (a,b)=>{for(const s of sort){const c=compare(getField(a,s.field),getField(b,s.field))*(s.dir==='desc'?-1:1);if(c)return c}return 0}}
/** A sort-only writeback target; no accessors, sparse arrays, frozen arrays or subclasses. */
function writableSortArray<T extends object>(rows:readonly T[]|undefined):T[]{
 if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype||!Object.getOwnPropertyDescriptor(rows,'length')?.writable||!Object.isExtensible(rows))throw Error('inPlaceSort requires a mutable ordinary dense local array');
 for(let i=0;i<rows.length;i++){const d=Object.getOwnPropertyDescriptor(rows,String(i));if(!d||!('value' in d)||!d.writable||!recordObject(d.value))throw Error('inPlaceSort requires a mutable ordinary dense local array')}
 return rows as T[]
}
type SortProjection<T extends object>={raw:T;normalized:T}[];
/** Preserve original references by occurrence, including repeated identical references. */
function schemaSortProjection<T extends object>(target:T[],references:readonly T[],normalized:readonly T[]):SortProjection<T>{
 const current=writableSortArray(target);if(current.length!==references.length||normalized.length!==references.length||references.some((row,i)=>current[i]!==row))throw Error('inPlaceSort array changed during schema binding; replace to rebind');
 const copies=clone([...normalized]);return references.map((raw,i)=>({raw,normalized:copies[i]}))
}
/** Reassociate already normalized occurrences without running any customer parser again. */
function resolveSortProjection<T extends object>(references:readonly T[],projection:SortProjection<T>):SortProjection<T>{
 if(references.length!==projection.length)throw Error('inPlaceSort schema array membership changed; replace to rebind');
 const buckets=new Map<T,{items:SortProjection<T>;used:number}>();
 for(const item of projection){let bucket=buckets.get(item.raw);if(!bucket){bucket={items:[],used:0};buckets.set(item.raw,bucket)}bucket.items.push(item)}
 return references.map(raw=>{const bucket=buckets.get(raw);if(!bucket||bucket.used>=bucket.items.length)throw Error('inPlaceSort schema array membership changed; replace to rebind');return bucket.items[bucket.used++]})
}
/** Local grouping describes the full filtered/sorted dataset, not only the current page. */
export function queryLocal<T>(input:readonly T[],q:Query<T>,accentFoldingFiltering?:string):ReadResult<T> {
 if(accentFoldingFiltering!==undefined)accentCollator(accentFoldingFiltering,true);
 const rows=input.filter(r=>matches(r,q.filter,accentFoldingFiltering));const sort=effectiveSort(q);if(sort.length)rows.sort(rowComparator(sort));
 return {data:rows.slice(q.offset,q.offset+q.take),total:rows.length,aggregates:summarize(rows,q.aggregate),groups:q.group.length?makeGroups(rows,q.group):undefined};
}
/** Server-side reference projection. Full filtered counts/aggregates, only page leaves. */
export function queryServerPage<T>(input:readonly T[],q:Query<T>,locale?:string):ReadResult<T>{
 const result=queryLocal(input,q,locale);if(!result.groups)return result;
 const flatten=(groups:GroupResult<T>[]):T[]=>groups.flatMap(g=>g.hasSubgroups?flatten(g.items as GroupResult<T>[]):g.items as T[]);
 const data=flatten(result.groups).slice(q.offset,q.offset+q.take),included=new Set(data);
 const prune=(groups:GroupResult<T>[]):GroupResult<T>[]=>groups.flatMap(g=>{const items=g.hasSubgroups?prune(g.items as GroupResult<T>[]):(g.items as T[]).filter(row=>included.has(row));return items.length?[{...g,items}]:[]});
 return {...result,data,groups:prune(result.groups)}
}
const int=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,Number.isFinite(x)?Math.floor(x):min));
/** Validate independent descriptors before invoking a provider. */
export function validateIndependentQuery<T>(q:Query<T>):void{
 const path=(value:unknown)=>typeof value==='string'&&value.length>0&&value.split('.').every(segment=>segment&&!forbidden.has(segment));
 const primitive=(v:unknown)=>v===null||v===undefined||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime());
 const aggregate=(v:unknown)=>Array.isArray(v)&&v.every(x=>recordObject(x)&&path(x.field)&&typeof x.aggregate==='string'&&['count','sum','average','min','max'].includes(x.aggregate));
 let nodes=0;
 const filter=(v:unknown,depth=0):boolean=>{
  if(v===null&&depth===0)return true;if(depth>32||++nodes>10000||!recordObject(v))return false;
  if('filters' in v)return typeof v.logic==='string'&&['and','or'].includes(v.logic)&&Array.isArray(v.filters)&&v.filters.every(x=>filter(x,depth+1));
  return path(v.field)&&typeof v.operator==='string'&&['eq','neq','lt','lte','gt','gte','contains','doesnotcontain','startswith','endswith','isnull','isnotnull','isempty','isnotempty'].includes(v.operator)&&primitive(v.value)&&(v.ignoreCase===undefined||typeof v.ignoreCase==='boolean')&&(v.strictType===undefined||typeof v.strictType==='boolean');
 };
 const sort=(v:unknown)=>recordObject(v)&&path(v.field)&&typeof v.dir==='string'&&['asc','desc'].includes(v.dir);
 if(!q||!Number.isSafeInteger(q.offset)||q.offset<0||!Number.isSafeInteger(q.take)||q.take<1||q.take>10000||!Array.isArray(q.sort)||!q.sort.every(sort)||!Array.isArray(q.group)||!q.group.every(v=>sort(v)&&(v.aggregates===undefined||aggregate(v.aggregates)))||!aggregate(q.aggregate)||!filter(q.filter))throw Error('Invalid independent query');
}
/** Build an entirely detached, bounded query without reading accessors or unknown keys.
 * Kendo-style descriptors are migrated through this explicit API rather than changing query getter.
 */
function normalizeDataQuery<T>(input:DataQueryOptions<T>,defaultTake:number,maxTake:number):Query<T>{
 const read=(v:unknown,allowed:readonly string[]):Record<string,unknown>=>{
  if(!recordObject(v))throw TypeError('Invalid query descriptor object');
  const result:Record<string,unknown>=Object.create(null);
  for(const key of Reflect.ownKeys(v)){
   const d=Object.getOwnPropertyDescriptor(v,key);if(typeof key!=='string'||!allowed.includes(key)||!d||!('value' in d))throw TypeError('Invalid query descriptor key');
   result[key]=d.value;
  }return result;
 };
 const arr=(v:unknown,limit:number):unknown[]=>{
  if(!Array.isArray(v)||v.length>limit)throw RangeError('Invalid query descriptor array');
  const keys=Reflect.ownKeys(v);if(keys.length!==v.length+1)throw TypeError('Sparse or extended query descriptor array');
  const result:unknown[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value' in d))throw TypeError('Invalid query descriptor item');result.push(d.value)}return result;
 };
 const list=(v:unknown,max:number)=>v==null?[]:Array.isArray(v)?arr(v,max):[v];
 const field=(v:unknown):Path<T>=>{if(typeof v!=='string'||v.length>512)return invalid('field');return safeKey(v) as Path<T>};
 const invalid=(what:string):never=>{throw TypeError('Invalid query '+what)};
 const dir=(v:unknown):Sort<T>['dir']=>v===undefined?'asc':v==='asc'||v==='desc'?v:invalid('direction');
 const aggregates=(v:unknown):Aggregate<T>[]=>list(v,128).map(entry=>{
  const a=read(entry,['field','aggregate']);return {field:field(a.field),aggregate:a.aggregate as Aggregate<T>['aggregate']}
 });
 let filterNodes=0;
 const predicate=(v:unknown,depth=0):Filter<T>=>{
  if(depth>32||++filterNodes>10000)throw RangeError('Query filter complexity limit');
  const f=read(v,['logic','filters','field','operator','value','ignoreCase','strictType']);
  if(own(f,'filters')){
   if(Object.keys(f).some(k=>k!=='logic'&&k!=='filters')||f.logic!=='and'&&f.logic!=='or')return invalid('filter group');
   return {logic:f.logic,filters:arr(f.filters,10000).map(child=>predicate(child,depth+1))};
  }
  if(own(f,'logic'))return invalid('filter leaf');
  const raw=f.value;let value:Primitive;
  if(raw instanceof Date&&Object.getPrototypeOf(raw)===Date.prototype){const time=Date.prototype.getTime.call(raw);if(!Number.isFinite(time))return invalid('date value');value=new Date(time)}
  else if(raw===undefined||raw===null||typeof raw==='string'||typeof raw==='boolean'||typeof raw==='number'&&Number.isFinite(raw))value=raw;
  else return invalid('filter value');
  return {field:field(f.field),operator:f.operator as FilterOperator,...(own(f,'value')?{value}:{}),...(f.ignoreCase!==undefined?{ignoreCase:f.ignoreCase as boolean}:{}),...(f.strictType!==undefined?{strictType:f.strictType as boolean}:{})};
 };
 const o=read(input,['page','pageSize','sort','filter','group','aggregate']);
 const number=(v:unknown,fallback:number,max:number):number=>v===undefined?fallback:typeof v==='number'&&Number.isSafeInteger(v)&&v>=1&&v<=max?v:invalid('paging');
 const take=number(o.pageSize,defaultTake,maxTake),page=number(o.page,1,Math.floor(Number.MAX_SAFE_INTEGER/take));
 const sort:Sort<T>[]=list(o.sort,32).map(entry=>{const v=read(entry,['field','dir']);return {field:field(v.field),dir:dir(v.dir)}});
 const group:Group<T>[]=list(o.group,32).map(entry=>{const v=read(entry,['field','dir','aggregates']);return {field:field(v.field),dir:dir(v.dir),...(v.aggregates!==undefined?{aggregates:aggregates(v.aggregates)}:{})}});
 const filters=list(o.filter,10000);
 const filter:Filter<T>|null=Array.isArray(o.filter)?filters.length?{logic:'and',filters:filters.map(f=>predicate(f,1))}:null:filters.length?predicate(filters[0]):null;
 const query:Query<T>={offset:(page-1)*take,take,sort,filter,group,aggregate:aggregates(o.aggregate)};
 validateIndependentQuery(query);return query;
}
/** Group path keys preserve scalar type, including dates, null and undefined. */
function localGroupPathKey<T>(path:readonly LocalGroupPath<T>[]):string{return JSON.stringify(path.map(p=>[p.field,p.value instanceof Date?'date':p.value===null?'null':typeof p.value,p.value??null]))}
type OfflinePage<T>={version:1;cachedAt:number;query:Query<T>;data:T[];total:number;revision?:string};
type OfflineJournal<T extends object>={version:1;page:OfflinePage<T>;operations:BatchOperation<T>[];phase:'staged'|'uncertain'|'conflict'|'rejected';attempt?:RemoteBatchRequest<T>;message?:string};
const offlineMaxBytes=2_000_000,offlineMaxAge=24*60*60*1000;
function offlineEncode(value:unknown):string{
 let nodes=0;const visit=(v:unknown,depth:number):unknown=>{if(depth>32||++nodes>200000)throw Error('Offline data exceeds complexity limit');
  if(v===undefined)return ['u'];if(v===null)return ['z'];if(typeof v==='boolean'||typeof v==='string'||typeof v==='number'&&Number.isFinite(v))return ['p',v];
  if(v instanceof Date&&Number.isFinite(v.getTime()))return ['d',v.toISOString()];
  if(Array.isArray(v))return ['a',Array.from(v,x=>visit(x,depth+1))];
  if(recordObject(v))return ['o',Object.keys(v).sort().map(key=>{if(forbidden.has(key))throw Error('Unsafe offline data field');return [key,visit(v[key],depth+1)]})];
  throw Error('Unsupported offline data value')
 };const raw=JSON.stringify(visit(value,0));if(raw.length>offlineMaxBytes)throw Error('Offline data exceeds size limit');return raw
}
function offlineDecode(raw:string):unknown{
 if(typeof raw!=='string'||raw.length>offlineMaxBytes)throw Error('Invalid offline cache size');let nodes=0;
 const visit=(v:unknown,depth:number):unknown=>{if(depth>32||++nodes>200000||!Array.isArray(v))throw Error('Invalid offline data');const [kind,x]=v;
  if(v.length===1&&kind==='u')return undefined;if(v.length===1&&kind==='z')return null;if(v.length!==2)throw Error('Invalid offline data');
  if(kind==='p'&&(typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)))return x;
  if(kind==='d'&&typeof x==='string'){const date=new Date(x);if(Number.isFinite(date.getTime())&&date.toISOString()===x)return date}
  if(kind==='a'&&Array.isArray(x))return x.map(y=>visit(y,depth+1));
  if(kind==='o'&&Array.isArray(x)){const out:Record<string,unknown>=Object.create(null);for(const item of x){if(!Array.isArray(item)||item.length!==2||typeof item[0]!=='string'||forbidden.has(item[0])||own(out,item[0]))throw Error('Invalid offline object');out[item[0]]=visit(item[1],depth+1)}return out}
  throw Error('Invalid offline data');
 };return visit(JSON.parse(raw),0)
}
function offlineAdapter(value:string|OfflineStorageAdapter,prefix='xom-ui:offline:v1:'):OfflineStorageAdapter{
 if(typeof value==='string'){if(!value.trim()||value.length>160)throw Error('Invalid offline storage key');const key=prefix+value;return {getItem:()=>globalThis.localStorage.getItem(key),setItem:raw=>globalThis.localStorage.setItem(key,raw),removeItem:()=>globalThis.localStorage.removeItem(key)}}
 if(!value||typeof value.getItem!=='function'||typeof value.setItem!=='function'||value.removeItem!==undefined&&typeof value.removeItem!=='function')throw Error('Invalid offline storage adapter');return value
}
/** Native execution modes preserve the existing all-server default for remote reads.
 * A nonpaged remote collection requires an explicit bounded full-read contract. */
export interface DataSourceServerOperations{serverPaging:boolean;serverSorting:boolean;serverFiltering:boolean;serverGrouping:boolean;serverAggregates:boolean}
const serverOperationKeys=['serverPaging','serverSorting','serverFiltering','serverGrouping','serverAggregates'] as const;
function serverOperations<T extends object>(opts:DataSourceOptions<T>,remote:boolean):{operations:DataSourceServerOperations;limit?:number}{
 const paging=opts.serverPaging??remote,operations={} as DataSourceServerOperations;
 for(const key of serverOperationKeys){if(opts[key]!==undefined&&typeof opts[key]!=='boolean')throw Error('Invalid '+key);operations[key]=opts[key]??paging}
 if(!remote&&serverOperationKeys.some(k=>operations[k]))throw Error('Server operations require a remote provider');
 if(paging&&serverOperationKeys.some(k=>!operations[k]))throw Error('Server paging requires all server operations: a loaded page cannot represent the full dataset');
 if(remote&&!paging&&operations.serverGrouping&&(!operations.serverFiltering||!operations.serverSorting))throw Error('Complete server groups require server filtering and sorting');
 if(remote&&!paging&&operations.serverAggregates&&!operations.serverFiltering)throw Error('Server aggregates require server filtering to cover the entire filtered set');
 if(!remote||paging){if(opts.clientReadLimit!==undefined)throw Error('clientReadLimit requires a nonpaged remote collection');return {operations}}
 if(opts.type||opts.batch||opts.commitBatch||opts.autoSync||opts.offlineStorage!==undefined||opts.offlineEdits||opts.offlineJournal!==undefined||opts.inPlaceSort)throw Error('Complete remote collection is read-only, without OData, batch, offline or in-place sort');
 if(!Number.isSafeInteger(opts.clientReadLimit)||opts.clientReadLimit!<1||opts.clientReadLimit!>9999)throw Error('serverPaging:false requires clientReadLimit between 1 and 9999');
 return {operations,limit:opts.clientReadLimit};
}
/** Canonical server query key, preserving Date versus ISO string and omitted vs undefined. */
function completeDescriptorKey(value:unknown):string {
 const encode=(v:unknown):unknown=>v instanceof Date?['date',v.toISOString()]:v===undefined?['undefined']:v===null?['null']:Array.isArray(v)?['array',v.map(encode)]:typeof v==='object'?['object',Object.keys(v as object).sort().map(k=>[k,encode((v as Record<string,unknown>)[k])])]:[typeof v,v];
 return JSON.stringify(encode(value));
}
function verifyServerAggregates<T>(input:AggregateValues|undefined,specs:readonly Aggregate<T>[],total:number):AggregateValues|undefined{
 if(input===undefined&&!specs.length)return undefined;
 if(!recordObject(input))throw Error('Missing or invalid server aggregate metadata');
 const verified:AggregateValues=Object.create(null);
 // Validate all supplied values, including backwards-compatible extra metadata.
 for(const [field,values] of Object.entries(input)){safeKey(field);if(!recordObject(values))throw Error('Invalid server aggregate field');for(const [op,v] of Object.entries(values)){
  const valid=op==='count'?typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=total:op==='sum'?typeof v==='number'&&Number.isFinite(v):op==='average'?v===null||typeof v==='number'&&Number.isFinite(v):op==='min'||op==='max'?v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime()):false;
  if(!valid)throw Error('Invalid server aggregate value');(verified[field]??=Object.create(null))[op as Aggregate<T>['aggregate']]=v as Primitive;
 }}
 for(const spec of specs)if(!own(verified,spec.field)||!own(verified[spec.field],spec.aggregate))throw Error('Missing requested server aggregate');
 return verified
}
function verifyPagedGroups<T extends object>(result:ReadResult<T>,q:Query<T>,idOf:(row:T)=>RowId|undefined):GroupResult<T>[]|undefined{
 if(!q.group.length){if(result.groups!==undefined&&(!Array.isArray(result.groups)||result.groups.length))throw Error('Unexpected server groups');return undefined}
 if(q.group.length>32||!Array.isArray(result.groups))throw Error('Missing or invalid server page groups');
 const data=result.data,ids=data.map(idOf),byId=new Map(ids.map((id,i)=>[id,data[i]])),seen=new Set<RowId>(),ordered:RowId[]=[];
 if(ids.some(id=>id===undefined)||byId.size!==data.length)throw Error('Server groups require unique stable page identity');
 const scalar=(v:unknown):v is Primitive=>v===null||v===undefined||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime());
 let nodes=0;
 const visit=(groups:GroupResult<T>[],depth:number,path:LocalGroupPath<T>[],parentCount:number):GroupResult<T>[]=>{
  if(!Array.isArray(groups)||depth>=q.group.length||groups.length>data.length)throw Error('Invalid server page group tree');
  const siblings=new Set<string>();let counts=0;
  const out=groups.map(g=>{
   if(!recordObject(g)||++nodes>data.length*q.group.length||g.field!==q.group[depth].field||!scalar(g.value)||g.hasSubgroups!==(depth<q.group.length-1)||!Array.isArray(g.items)||!g.items.length||!Number.isSafeInteger(g.count)||g.count<1||g.count>parentCount)throw Error('Invalid server page group node');
   const branch=[...path,{field:g.field,value:g.value}],key=localGroupPathKey(branch);if(siblings.has(key))throw Error('Duplicate server page group');siblings.add(key);const before=ordered.length;
   const items=g.hasSubgroups?visit(g.items as GroupResult<T>[],depth+1,branch,g.count):(g.items as T[]).map(item=>{
    const id=idOf(item),row=byId.get(id);if(id===undefined||!row||seen.has(id)||completeDescriptorKey(item)!==completeDescriptorKey(row))throw Error('Group rows must match verified server page');
    for(const part of branch)if(!equalField(getField(row,part.field),part.value))throw Error('Server page group path mismatch');
    seen.add(id);ordered.push(id);return row
   });
   if(g.count<ordered.length-before||result.total===data.length&&g.count!==ordered.length-before)throw Error('Server page group count mismatch');
   counts+=g.count;if(counts>parentCount)throw Error('Server page group sibling counts exceed parent');
   return {field:g.field,value:g.value,count:g.count,hasSubgroups:g.hasSubgroups,aggregates:verifyServerAggregates(g.aggregates,q.group[depth].aggregates??[],g.count),items}
  });
  return out
 };
 const verified=visit(result.groups,0,[],result.total);
 if(ordered.length!==data.length||ordered.some((id,i)=>id!==ids[i]))throw Error('Server page group order or identity does not match verified page');
 return verified
}
/** Full counts and subtotals, but only current page leaves are returned to Grid. */
function projectComplete<T>(rows:readonly T[],q:Query<T>,ops:Readonly<DataSourceServerOperations>,locale?:string,revision?:string,aggregates?:AggregateValues,serverGroups?:GroupResult<T>[]):ReadResult<T>{
 if(ops.serverGrouping&&q.group.length){const data=rows.slice(q.offset,q.offset+q.take),included=new Set(data);const prune=(groups:GroupResult<T>[]):GroupResult<T>[]=>groups.flatMap(g=>{const items=g.hasSubgroups?prune(g.items as GroupResult<T>[]):(g.items as T[]).filter(row=>included.has(row));return items.length?[{...g,items}]:[]});return {data,total:rows.length,groups:prune(serverGroups??[]),aggregates:ops.serverAggregates?clone(aggregates??{}):summarize(rows,q.aggregate),...(revision===undefined?{}:{revision})}}
 const local={...q,sort:ops.serverSorting?[]:q.sort,filter:ops.serverFiltering?null:q.filter};
 const result=queryLocal(rows,local,locale),included=new Set(result.data);
 const prune=(groups:GroupResult<T>[]):GroupResult<T>[]=>groups.flatMap(g=>{const items=g.hasSubgroups?prune(g.items as GroupResult<T>[]):(g.items as T[]).filter(row=>included.has(row));return items.length?[{...g,items}]:[]});
 return {...result,aggregates:ops.serverAggregates?clone(aggregates??{}):result.aggregates,groups:result.groups?prune(result.groups):undefined,...(revision===undefined?{}:{revision})};
}
/** A notification invalidates the page, never supplies data or changes the query.
 * One timer, one pending generation, one refresh in flight. Connection/reconnect
 * and authentication belong to the caller; no autonomous retry or fetch-all. */
type NormalizedPushOptions<T extends object>=Required<Pick<DataPushOptions<T>,'subscribe'|'debounceMs'|'maxWaitMs'|'mode'>>&Pick<DataPushOptions<T>,'onStateChange'>;
function normalizePushConfig<T extends object>(input:DataPushSubscribe<T>|DataPushOptions<T>):NormalizedPushOptions<T>{
 const value:DataPushOptions<T>=typeof input==='function'?{subscribe:input}:input;
 if(!recordObject(value)||Reflect.ownKeys(value).some(k=>typeof k!=='string'||!['subscribe','mode','debounceMs','maxWaitMs','onStateChange'].includes(k)||!('value' in Object.getOwnPropertyDescriptor(value,k)!))||typeof value.subscribe!=='function'||value.onStateChange!==undefined&&typeof value.onStateChange!=='function'||value.mode!==undefined&&value.mode!=='invalidate'&&value.mode!=='revision')throw Error('Invalid transport.push');
 const debounceMs=value.debounceMs??250,maxWaitMs=value.maxWaitMs??Math.max(1200,debounceMs);
 if(!Number.isSafeInteger(debounceMs)||debounceMs<100||debounceMs>5000||!Number.isSafeInteger(maxWaitMs)||maxWaitMs<debounceMs||maxWaitMs>30000)throw RangeError('Invalid push debounce/maxWait');
 return {...value,mode:value.mode??'invalidate',debounceMs,maxWaitMs};
}
class RemotePushController<T extends object>{
 private readonly connection=new AbortController();
 private cleanup?:()=>void;
 private started=false;private disposed=false;private queued=false;private running=false;private applying=false;
 private sequence=0;private covered=0;private blockedThrough=0;private first=0;private last=0;private lastStart=-Infinity;
 private timer?:ReturnType<typeof setTimeout>;private failure?:string;private connectionFailed=false;private readFailed=false;private refreshes=0;
 private reported='';private readonly holds=new Set<object>();
 constructor(private readonly options:NormalizedPushOptions<T>,private readonly ready:()=>boolean,private readonly read:()=>Promise<void>,private readonly listenerFailure:(e:unknown)=>void,private readonly applyDelta:(delta:DataPushDelta<T>)=>boolean){}
 get stamp(){return this.sequence}
 get refreshing(){return this.running}
 private get pending(){return this.sequence>this.covered}
 private get eligible(){return this.started&&!this.disposed&&!this.holds.size&&this.ready()}
 state():DataPushState{
  const phase=this.disposed?'disposed':!this.started?'waiting':this.running?'refreshing':this.failure?'error':!this.pending?'idle':!this.eligible?'paused':'pending';
  return {phase,pending:!this.disposed&&this.pending,refreshes:this.refreshes,...(this.failure&&!this.disposed?{error:this.failure}:{})};
 }
 private clearTimer(){if(this.timer!==undefined){clearTimeout(this.timer);this.timer=undefined}}
 private invalidate=()=>{if(this.disposed||this.connection.signal.aborted)return;const now=performance.now();if(!this.pending)this.first=now;this.last=now;this.sequence++;this.connectionFailed=false;if(!this.readFailed)this.failure=undefined;this.wake()};
 canApplyRevision(){return this.options.mode==='revision'&&this.eligible&&!this.running&&!this.pending&&!this.failure&&!this.connection.signal.aborted}
 private apply=(delta:DataPushDelta<T>):Promise<boolean>=>{
  if(this.disposed||this.connection.signal.aborted)return Promise.resolve(false);
  if(this.applying||!this.canApplyRevision()){this.invalidate();return Promise.resolve(false)}
  this.applying=true;try{const applied=this.applyDelta(delta);if(!applied)this.invalidate();return Promise.resolve(applied)}catch{this.invalidate();return Promise.resolve(false)}finally{this.applying=false}
 };
 private error=(e?:unknown)=>{if(this.disposed||this.connection.signal.aborted)return;this.connectionFailed=true;this.failure=(e instanceof Error?e.message:typeof e==='string'?e:'Push connection failed').slice(0,500);this.blockedThrough=this.sequence;this.wake()};
 /** Only a verified, still-current read started after a notice covers it. */
 verified(stamp:number){
  if(this.disposed)return;this.covered=Math.max(this.covered,stamp);this.readFailed=false;if(!this.connectionFailed)this.failure=undefined;if(!this.pending)this.first=this.last=0
  if(!this.started){
   this.started=true;
   try{
    const cleanup=this.options.subscribe(Object.freeze({signal:this.connection.signal,invalidate:this.invalidate,error:this.error,apply:this.apply}));
    if(cleanup!==undefined&&typeof cleanup!=='function'){if(typeof (cleanup as PromiseLike<unknown>).then==='function')void Promise.resolve(cleanup).catch(()=>{});throw Error('Push subscribe must return a synchronous cleanup function or void')}
    if(typeof cleanup==='function'){if(this.disposed){try{cleanup()}catch(e){this.listenerFailure(e)}}else this.cleanup=cleanup}
   }catch(e){this.error(e);this.connection.abort()}
  }
  this.wake()
 }
 hold():()=>void{if(this.disposed)return()=>{};if(this.running)throw Error('Wait for active push refresh before opening an editor');const token={};this.holds.add(token);this.wake();return()=>{if(this.holds.delete(token))this.wake()}}
 retry(){if(this.disposed)throw Error('Push subscription disposed');if(!this.started)throw Error('Read the source before retrying push');if(!this.pending)throw Error('No pending push refresh');this.connectionFailed=false;this.readFailed=false;this.failure=undefined;this.blockedThrough=this.covered;this.last=performance.now();this.wake()}
 wake(){if(this.disposed||this.queued)return;this.queued=true;queueMicrotask(()=>{this.queued=false;if(this.disposed)return;this.plan();this.report()})}
 private report(){const state=this.state(),key=JSON.stringify(state);if(key===this.reported)return;this.reported=key;try{this.options.onStateChange?.(state)}catch(e){this.listenerFailure(e)}}
 private plan(){
  this.clearTimer();if(this.running||this.readFailed||!this.pending||!this.eligible||this.sequence<=this.blockedThrough)return;
  const now=performance.now(),due=Math.max(this.lastStart+this.options.debounceMs,Math.min(this.last+this.options.debounceMs,this.first+this.options.maxWaitMs));
  this.timer=setTimeout(()=>{this.timer=undefined;void this.flush()},Math.max(0,Math.ceil(due-now)));
 }
 private async flush(){
  if(this.disposed||this.running||this.readFailed||!this.pending||!this.eligible||this.sequence<=this.blockedThrough){this.wake();return}
  this.running=true;const seq=this.sequence;this.lastStart=performance.now();this.refreshes++;this.wake();
  try{await this.read();if(!this.disposed&&this.covered<seq)throw Error('Push read did not commit')}
  catch(e){if(!this.disposed&&this.covered<seq){this.blockedThrough=Math.max(this.blockedThrough,seq);this.readFailed=true;if(!this.connectionFailed)this.failure=(e instanceof Error?e.message:String(e)).slice(0,500)}}
  finally{this.running=false;this.wake()}
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.clearTimer();this.holds.clear();this.connection.abort();const cleanup=this.cleanup;this.cleanup=undefined;try{cleanup?.()}catch(e){this.listenerFailure(e)}this.report()}
}
export class DataSource<T extends object>{
 private readonly recordRefOwner={};private readonly pushController?:RemotePushController<T>;
 private onlineState=true;private journalAdapter?:OfflineStorageAdapter;private journal?:OfflineJournal<T>;private journalRaw:string|null=null;private journalBusy=false;private editableOfflineBase=false;private offlineAdapter?:OfflineStorageAdapter;private offlineMemory?:OfflinePage<T>;private offlineIssue?:string;
 private groupTree:GroupResult<T>[]=[];private groupExpansion=new Map<string,LocalGroupPath<T>[]>();private readonly groupedPageRead?:GroupedRead<T>;private readonly groupedPageVerifier?:GroupedPageVerifier<T>;private pendingGroupExpansion?:Map<string,LocalGroupPath<T>[]>;private pendingGroupRestore=false;
 private automaticTask?:Promise<DataSnapshot<T>>;
 private sortTarget?:T[];private sortProjection?:SortProjection<T>;private sortWriting=false;private pendingSortWriteback=false;readonly serverOperations:Readonly<DataSourceServerOperations>;readonly clientReadLimit?:number;private completeRows?:T[];private completeRevision?:string;private completePushRevisions=new Set<string>();private completeWireKey?:string;private completeAggregates?:AggregateValues;private completeGroups?:GroupResult<T>[];
 private lookupEntries?:Map<RowId,LookupEntry<T>>;private lookupRows?:readonly T[];private lookupDuplicates=new Set<RowId>();private lookupNoId=new WeakMap<object,number>();private duplicateNoId=new WeakSet<object>();private unidentifiedHandles=new WeakMap<object,UnidentifiedRecordHandle<T>>();private unidentifiedByUid=new Map<string,T>();private unidentifiedUidByHandle=new WeakMap<object,string>();private modelAccessView?:DataSourceModelAccess<T>;private lookupSequence=0;
 private uidById=new Map<RowId,string>();private idByUid=new Map<string,RowId>();private recordHandles=new Map<string,RecordHandle<T>>();private uidPrefix?:string;private uidSequence=0;
 private transportMutators:Partial<Record<TransportMutationKind,(request:TransportMutationRequest<T>)=>PreparedMutation<T>>>={};
 private mutationState:TransportMutationState={phase:'idle'};private mutationAttempt?:PreparedMutation<T>;private mutationTask?:Promise<DataSnapshot<T>>;private mutationController?:AbortController;
 readonly transportMutationEnabled:boolean;readonly generatedIdentityCreate:boolean;private lastMutationReceipt?:VerifiedMutationReceipt;
 readonly model?:RecordSchema<T>;readonly offlineStorageEnabled:boolean;readonly offlineEdits:boolean;readonly groupPaging:boolean;readonly autoSync:boolean;readonly inPlaceSort:boolean;readonly accentFoldingFiltering?:string;readonly remote:boolean;readonly batchEnabled:boolean;readonly remoteBatchEnabled:boolean;private batchProvider?:DataSourceOptions<T>['commitBatch'];private batchState:RemoteBatchState={phase:'idle'};private remoteDrafts=new Map<RowId,BatchDraft<T>>();private remoteAttempt?:RemoteBatchRequest<T>;private syncing?:Promise<DataSnapshot<T>>;private syncController?:AbortController;readonly idField:Path<T>;private batchBaseline?:T[];private batchLog:BatchOperation<T>[]=[];private source:T[];private provider?:(query:Query<T>,signal:AbortSignal)=>Promise<unknown>;private q:Query<T>;private readonly initialPageSize:number;private state:DataSnapshot<T>;private listeners=new Set<(state:DataSnapshot<T>)=>void>();private request?:AbortController;private revision=0;private disposed=false;private eventListeners=new Map<SourceEventType,Set<(event:any)=>void|boolean>>();private eventSequence=0;private activeRequests=new Map<number,RequestToken<T>>();private listenerError?:DataSourceOptions<T>['onListenerError'];private pendingRead?:{revision:number;promise:Promise<DataSnapshot<T>>};private emitting=false;private queuedChanges:{action:DataSourceChangeAction;snapshot:DataSnapshot<T>}[]=[];
 constructor(opts:DataSourceOptions<T>={}){if(opts.groupPaging!==undefined&&typeof opts.groupPaging!=='boolean')throw Error('Invalid groupPaging');this.groupPaging=opts.groupPaging===true;if(opts.groupedPageRead!==undefined&&(typeof opts.groupedPageRead!=='function'||!this.groupPaging||!(opts.read||opts.transport)||opts.serverPaging===false||opts.serverSorting===false||opts.serverFiltering===false||opts.serverGrouping===false||opts.serverAggregates===false||opts.clientReadLimit!==undefined||opts.type!==undefined||opts.schema!==undefined||opts.batch||opts.commitBatch||opts.autoSync||opts.offlineStorage!==undefined||opts.offlineEdits||opts.offlineJournal!==undefined||opts.transport?.create!==undefined||opts.transport?.update!==undefined||opts.transport?.destroy!==undefined))throw Error('groupedPageRead requires read-only ordinary server paging with all server operations, without schema/offline/batch/CRUD');
 if(this.groupPaging&&(opts.read||opts.transport)&&opts.serverPaging!==false&&!opts.groupedPageRead)throw Error('groupPaging requires a local or bounded complete remote DataSource or groupedPageRead');
 this.groupedPageRead=opts.groupedPageRead;if(this.groupedPageRead&&opts.pageSize!==undefined&&(!Number.isSafeInteger(opts.pageSize)||opts.pageSize<1||opts.pageSize>1000))throw new RangeError('groupedPageRead pageSize must be 1–1000');if(this.groupedPageRead)this.groupedPageVerifier=new GroupedPageVerifier(this);if(opts.read&&opts.transport)throw Error('Provide read or transport, not both');if(opts.type!==undefined&&opts.type!=='odata'&&opts.type!=='odata-v4')throw Error('Unsupported DataSource type');if(opts.transport?.parameterMap!==undefined&&typeof opts.transport.parameterMap!=='function')throw Error('Invalid transport parameterMap');if(opts.type!==undefined){if(opts.transport?.parameterMap!==undefined)throw Error('OData transport parameterMap is unsupported');if(!opts.transport||opts.read||opts.data)throw Error('OData requires explicit transport.read');if(opts.batch||opts.commitBatch||opts.autoSync||opts.offlineEdits)throw Error('OData adapter is read-only');if(opts.schema&&Object.keys(opts.schema).some(k=>k!=='model'))throw Error('OData schema supports model only; response envelope is fixed')}const provider=opts.type?odataRead(opts.type,opts.transport!.read):opts.transport?transportRead(opts.transport.read,opts.transport.parameterMap):opts.read;const flags=serverOperations(opts,!!provider);this.serverOperations=Object.freeze(flags.operations);this.clientReadLimit=flags.limit;const configured=mutationKinds.filter(k=>opts.transport?.[k]!==undefined);this.transportMutationEnabled=configured.length>0;const createCfg=opts.transport?.create;this.generatedIdentityCreate=typeof createCfg==='object'&&createCfg?.serverGeneratedId===true;if(this.transportMutationEnabled){if(opts.type||opts.batch||opts.commitBatch||opts.autoSync||opts.offlineStorage!==undefined||opts.offlineEdits||this.clientReadLimit!==undefined)throw Error('HTTP CRUD requires ordinary server-paged transport, without batch, bounded client mode, OData or offline');for(const k of configured)this.transportMutators[k]=transportMutation(k,opts.transport![k]!,opts.transport!.parameterMap)}if(opts.accentFoldingFiltering!==undefined){if(provider&&(this.clientReadLimit===undefined||this.serverOperations.serverFiltering))throw Error('accentFoldingFiltering is local-only; configure locale matching in the server provider');this.accentFoldingFiltering=accentLocale(opts.accentFoldingFiltering)}if(opts.inPlaceSort!==undefined&&typeof opts.inPlaceSort!=='boolean')throw Error('Invalid inPlaceSort');this.inPlaceSort=opts.inPlaceSort===true;if(this.inPlaceSort){if(provider)throw Error('inPlaceSort is local-only');this.sortTarget=writableSortArray(opts.data)}this.offlineStorageEnabled=opts.offlineStorage!==undefined;if(this.offlineStorageEnabled){if(!provider)throw Error('offlineStorage currently requires a remote DataSource');this.offlineAdapter=offlineAdapter(opts.offlineStorage!)}if(provider&&opts.data)throw new Error('Provide data or read, not both');if(provider&&opts.batch&&!opts.commitBatch)throw Error('Remote batch requires commitBatch provider');if(opts.commitBatch&&(!provider||opts.batch!==true))throw Error('commitBatch requires remote read and batch:true');if(opts.autoSync!==undefined&&typeof opts.autoSync!=='boolean')throw Error('Invalid autoSync');this.autoSync=opts.autoSync===true;if(this.autoSync&&provider&&(opts.batch!==true||!opts.commitBatch))throw Error('Remote autoSync requires batch:true and commitBatch');this.batchEnabled=opts.batch===true||this.autoSync;this.remoteBatchEnabled=!!opts.commitBatch;this.batchProvider=opts.commitBatch;if(opts.offlineEdits!==undefined&&typeof opts.offlineEdits!=='boolean')throw Error('Invalid offlineEdits');this.offlineEdits=opts.offlineEdits===true;if(this.offlineEdits){if(!this.offlineStorageEnabled||!this.remoteBatchEnabled)throw Error('offlineEdits requires offlineStorage and remote atomic batch');const journal=opts.offlineJournal??(typeof opts.offlineStorage==='string'?opts.offlineStorage:undefined);if(journal===undefined)throw Error('Custom offline storage requires a separate offlineJournal adapter');if(typeof journal==='object'&&journal===opts.offlineStorage)throw Error('Offline journal must be separate storage');this.journalAdapter=offlineAdapter(journal,'xom-ui:offline-journal:v1:')}else if(opts.offlineJournal!==undefined)throw Error('offlineJournal requires offlineEdits');this.model=opts.schema?new RecordSchema(opts.schema,opts.idField):undefined;const initialSortRefs=this.sortTarget&&this.model?[...this.sortTarget]:undefined;this.source=this.model?this.model.rows(initialSortRefs?clone(initialSortRefs):opts.data??[]):clone([...opts.data??[]]);if(initialSortRefs)this.sortProjection=schemaSortProjection(this.sortTarget!,initialSortRefs,this.source);this.provider=provider;this.remote=!!provider;this.idField=this.model?.idField??opts.idField??'id';if(this.generatedIdentityCreate&&(typeof this.idField!=='string'||this.idField.includes('.')||forbidden.has(this.idField)))throw Error('Server-generated identity requires safe top-level ID field');const take=int(opts.pageSize??25,1,this.groupedPageRead?1000:10000);this.initialPageSize=take;this.q={offset:(int(opts.page??1,1,Math.floor(Number.MAX_SAFE_INTEGER/take))-1)*take,take,sort:clone(opts.sort??[]),filter:clone(opts.filter??null),group:clone(opts.group??[]),aggregate:clone(opts.aggregate??[])};if(this.groupPaging||this.clientReadLimit!==undefined)validateIndependentQuery(this.q);if(this.remote&&this.serverOperations.serverGrouping&&this.q.group.length>32)throw Error("Server group depth limit");if(this.inPlaceSort)this.commitSortWriteback(this.q);let init=this.remote?{data:[],total:0}:this.localResult(this.q);if(!this.remote&&this.q.offset>0&&this.q.offset>=init.total){this.q.offset=init.total?Math.floor((init.total-1)/this.q.take)*this.q.take:0;init=this.localResult(this.q)}this.listenerError=opts.onListenerError;for(const [kind,handler] of Object.entries(opts.events??{}))if(typeof handler==='function')this.eventListeners.set(kind as SourceEventType,new Set([handler]));this.state={...init,query:clone(this.q),loading:false,settled:!this.remote,error:null};if(this.offlineEdits)this.restoreOfflineJournal();if(opts.transport?.push!==undefined){const config=normalizePushConfig(opts.transport.push);if(!this.remote||(config.mode==='revision'?this.clientReadLimit===undefined||Object.values(this.serverOperations).some(Boolean):this.groupPaging||this.clientReadLimit!==undefined))throw Error('transport.push requires ordinary server-record paging or explicit complete all-client revision mode');this.pushController=new RemotePushController(config,()=>this.pushReady(),()=>this.readForPush(),e=>this.listenerFailure(e),delta=>this.applyRemoteDelta(delta))}}
 static create<T extends object>(input:DataSource<T>|DataSourceOptions<T>|readonly T[]={}):DataSource<T>{return input instanceof DataSource?input:new DataSource<T>(snapshotDataSourceOptions<T>(input))}
 get snapshot():DataSnapshot<T>{return clone(this.state)}
 get query():Query<T>{return clone(this.q)}
 /** Explicit partial DTO mapping; transport is application-owned and remains canonical by default. */
 toWireRecord(row:Readonly<Partial<T>>):Record<string,unknown>{this.check();if(this.model)return this.model.toWireRecord(row);assertMappedRecord(row);return snapshotWireValue(row) as Record<string,unknown>}
 /** Explicit query projection; never changes the DataSource's canonical descriptors. */
 toWireQuery(query:Query<T>=this.query):Query<Record<string,unknown>>{this.check();if(this.model)return this.model.toWireQuery(query);const snapshot=snapshotWireValue(query);validateIndependentQuery(snapshot);return snapshot as Query<Record<string,unknown>>}

 get rows():T[]{this.check();if(this.remote){if(this.clientReadLimit===undefined||!this.state.settled||!this.completeRows)throw new Error('All rows are unavailable until a complete remote collection is verified');return clone(this.completeRows)}return clone(this.source)}
 subscribe(fn:(state:DataSnapshot<T>)=>void){this.check();this.listeners.add(fn);try{fn(this.snapshot)}catch(error){this.listenerFailure(error)}return()=>{this.listeners.delete(fn)}}
 on<K extends keyof DataSourceEventMap<T>>(kind:K,handler:DataSourceEventHandler<T,K>):()=>void{this.check();if(!['change','error','requestStart','requestEnd','sync','push'].includes(kind)||typeof handler!=='function')throw Error('Invalid event listener');const set=this.eventListeners.get(kind)??new Set();set.add(handler);this.eventListeners.set(kind,set);return()=>this.off(kind,handler)}
 off<K extends keyof DataSourceEventMap<T>>(kind:K,handler?:DataSourceEventHandler<T,K>):void{if(handler)this.eventListeners.get(kind)?.delete(handler);else this.eventListeners.delete(kind)}
 private check(){if(this.disposed)throw new Error('DataSource has been disposed')}
 private listenerFailure(error:unknown){try{this.listenerError?.(error instanceof Error?error:new Error(String(error)))}catch{}}
 private fire<K extends keyof DataSourceEventMap<T>>(kind:K,event:DataSourceEventMap<T>[K]){let veto=false;for(const fn of [...this.eventListeners.get(kind)??[]]){try{if(kind==='push'){const {sender:_,...payload}=event as DataSourcePushEvent<T>;if(fn.call(this,{...clone(payload),sender:this})===false)veto=true}else{const copy=kind==='requestStart'?{...(event as DataSourceRequestStart<T>),query:clone((event as DataSourceRequestStart<T>).query)}:clone(event);if(fn(copy)===false)veto=true}}catch(error){this.listenerFailure(error)}}return !veto}
 private emit(action:DataSourceChangeAction='stage'){this.reconcileLookup();this.pushController?.wake();if(!this.listeners.size&&!this.eventListeners.get('change')?.size)return;this.queuedChanges.push({action,snapshot:this.snapshot});if(this.emitting)return;this.emitting=true;try{while(this.queuedChanges.length&&!this.disposed){const event=this.queuedChanges.shift()!;for(const fn of [...this.listeners]){if(this.disposed)break;try{fn(clone(event.snapshot))}catch(error){this.listenerFailure(error)}}if(!this.disposed)this.fire('change',event)}}finally{this.emitting=false;if(this.disposed)this.queuedChanges=[]}}
 private set(next:Partial<DataSnapshot<T>>,action:DataSourceChangeAction='read'){this.state={...this.state,...next,query:clone(this.q)};this.emit(action)}
 private startRequest(kind:DataSourceRequestKind,q:Query<T>,signal:AbortSignal){const token:RequestToken<T>={requestId:++this.eventSequence,kind,query:clone(q),signal,ended:false,abort:()=>this.endRequest(token,kind==='sync'&&token.sent?'uncertain':'aborted',kind==='sync'&&token.sent?new Error('Commit outcome not confirmed'):undefined)};this.activeRequests.set(token.requestId,token);signal.addEventListener('abort',token.abort,{once:true});let canceled=false;const ok=this.fire('requestStart',{requestId:token.requestId,kind,query:clone(q),preventDefault:()=>{canceled=true}});if(signal.aborted)this.endRequest(token,'aborted');else if(canceled||!ok)this.endRequest(token,'canceled');return token}
 private endRequest(token:RequestToken<T>,outcome:DataSourceRequestOutcome,error?:Error){if(token.ended)return;token.ended=true;token.outcome=outcome;token.signal.removeEventListener('abort',token.abort);this.activeRequests.delete(token.requestId);this.fire('requestEnd',{requestId:token.requestId,kind:token.kind,query:clone(token.query),outcome,error});if(error&&['error','uncertain','conflict','rejected'].includes(outcome))this.fire('error',{requestId:token.requestId,kind:token.kind,error})}
 /** A durable journal is separate from the disposable cached page. */
 private readJournalRaw():string|null{const raw=this.journalAdapter!.getItem();if(raw==null||raw==='')return null;if(typeof raw!=='string')throw Error('Invalid offline journal storage');return raw}
 private persistJournal(next:OfflineJournal<T>|undefined){
  if(!this.journalAdapter)throw Error('No offline journal configured');if(this.journalBusy)throw Error('Offline journal write in progress');this.journalBusy=true;try{
  const raw=next?offlineEncode(next):null;
  if(this.readJournalRaw()!==this.journalRaw)throw Error('Offline journal changed in another source; reopen before editing');
  // Storage failure leaves memory unchanged. No write is sent without a durable attempt.
  if(raw===null){if(this.journalAdapter.removeItem)this.journalAdapter.removeItem();else this.journalAdapter.setItem('')}else this.journalAdapter.setItem(raw);
  this.journalRaw=raw;this.journal=next?clone(next):undefined
  }finally{this.journalBusy=false}
 }
 private validOfflineBase(page:OfflinePage<T>):boolean{
  if(!recordObject(page)||page.version!==1||!Number.isSafeInteger(page.cachedAt)||page.cachedAt>Date.now()+1000||!Array.isArray(page.data)||!Number.isSafeInteger(page.total)||page.total<0||typeof page.revision!=='string'||!page.revision||page.revision.length>256)return false;
  validateIndependentQuery(page.query);if(page.query.group.length||page.data.length!==Math.min(page.query.take,Math.max(0,page.total-page.query.offset))||page.data.some(row=>!recordObject(row)))return false;
  const ids=page.data.map(row=>this.id(row));return !ids.some(id=>id===undefined)&&new Set(ids).size===ids.length
 }
 private restoreOfflineJournal(){
  const raw=this.readJournalRaw();if(!raw)return;let journal:OfflineJournal<T>;
  try{journal=offlineDecode(raw) as OfflineJournal<T>;if(!recordObject(journal)||journal.version!==1||!this.validOfflineBase(journal.page)||!Array.isArray(journal.operations)||!journal.operations.length||journal.operations.length>10000||!['staged','uncertain','conflict','rejected'].includes(journal.phase)||journal.message!==undefined&&typeof journal.message!=='string')throw Error('Invalid journal');
   if(journal.attempt){const a=journal.attempt;if(!recordObject(a)||typeof a.requestId!=='string'||!/^[a-f0-9]{32}$/.test(a.requestId)||a.baseRevision!==journal.page.revision||offlineEncode(a.operations)!==offlineEncode(journal.operations)||journal.phase==='staged')throw Error('Invalid journal attempt')}
   else if(journal.phase!=='staged')throw Error('Missing journal attempt');
   const {drafts}=this.buildRemoteDrafts(journal.operations,journal.page.data,new Map(),false);
   this.journalRaw=raw;this.journal=clone(journal);this.offlineMemory=clone(journal.page);this.remoteDrafts=drafts;this.batchLog=clone(journal.operations);this.remoteAttempt=journal.attempt&&clone(journal.attempt);this.batchState={phase:journal.phase,baseRevision:journal.page.revision,requestId:journal.attempt?.requestId,message:journal.message};this.onlineState=false;this.editableOfflineBase=this.offlineMarkerSafe(journal.page.data,drafts);this.q=clone(journal.page.query);this.state={data:clone(journal.page.data),total:journal.page.total,query:clone(this.q),offline:true,cachedAt:journal.page.cachedAt,loading:false,settled:false,error:null}
  }catch{throw Error('Offline journal invalid; preserve storage for manual recovery')}
 }
 hasOfflineChanges():boolean{return !!this.journal}
 canEditOffline():boolean{
  if(this.disposed||this.onlineState||!this.offlineEdits||this.syncing||this.journalBusy||!['idle','staged'].includes(this.batchState.phase))return false;
  const page=this.journal?.page??this.offlineMemory;return !!page&&this.editableOfflineBase&&this.state.offline===true&&this.state.cachedAt===page.cachedAt&&Date.now()-page.cachedAt<=offlineMaxAge
 }
 /** __state__ is a compatibility marker, never a business field in editable offline records. */
 private offlineMarkerSafe(rows:readonly T[],drafts:Map<RowId,BatchDraft<T>>=new Map()):boolean{return !rows.some(row=>own(row,'__state__'))&&![...drafts.values()].some(d=>d.row&&own(d.row,'__state__'))}
 private guardOfflineOperations(ops:readonly BatchOperation<T>[],drafts:Map<RowId,BatchDraft<T>>){if(ops.some(op=>op.kind==='create'?own(op.row,'__state__'):op.kind==='update'?own(op.patch,'__state__'):false)||!this.offlineMarkerSafe([],drafts))throw Error('Reserved offline marker __state__ cannot be a business field')}
 private acceptOfflineDraft(page:OfflinePage<T>,ops:BatchOperation<T>[],drafts:Map<RowId,BatchDraft<T>>):Promise<DataSnapshot<T>>{
  if(!ops.length){if(this.journal)this.persistJournal(undefined);this.clearRemoteBatch();this.emit('cancel');return Promise.resolve(this.snapshot)}
  const next:OfflineJournal<T>={version:1,page:clone(page),operations:ops,phase:'staged'};this.persistJournal(next);this.remoteDrafts=drafts;this.batchLog=clone(next.operations);this.batchState={phase:'staged',baseRevision:page.revision};this.emit('stage');return Promise.resolve(this.snapshot)
 }
 private stageOffline(operations:readonly BatchOperation<T>[]):Promise<DataSnapshot<T>>{
  if(!this.canEditOffline())throw Error('No editable exact offline page or unresolved journal');if(!Array.isArray(operations)||operations.length>10000||this.batchLog.length+operations.length>10000)throw RangeError('Too many batch operations');if(!operations.length)return Promise.resolve(this.snapshot);
  const page=this.journal?.page??this.offlineMemory!;if(operations.some(op=>op?.kind==='create'&&recordObject(op.row)&&own(op.row,'__state__')||op?.kind==='update'&&recordObject(op.patch)&&own(op.patch,'__state__')))throw Error('Reserved offline marker __state__ cannot be a business field');const {ops,drafts}=this.buildRemoteDrafts(operations,page.data,this.remoteDrafts);
  this.guardOfflineOperations(ops,drafts);return this.acceptOfflineDraft(page,[...this.batchLog,...ops],drafts)
 }
 private journalOutcome(phase:OfflineJournal<T>['phase'],attempt?:RemoteBatchRequest<T>,message?:string){
  if(this.journal)this.persistJournal({...this.journal,phase,attempt,message})
 }
 /** Explicit offline mode, not a network-state heuristic. */
 online():boolean;
 online(value:boolean):boolean;
 online(value?:boolean):boolean{
  this.check();if(arguments.length===0)return this.onlineState;if(this.journalBusy)throw Error('Offline journal write in progress');if(typeof value!=='boolean')throw Error('Invalid online state');if(this.groupedPageRead&&!value)throw Error('Offline is unavailable for groupedPageRead');if(value===this.onlineState)return value;
  if(!this.offlineStorageEnabled)throw Error('Configure offlineStorage before changing online state');
  if(this.syncing||this.automaticTask||this.hasChanges()&&!this.journal)throw Error('Resolve pending changes before going offline');
  this.onlineState=value;const revision=++this.revision;const previous=this.request;this.request=undefined;previous?.abort();
  for(const token of [...this.activeRequests.values()])if(token.kind==='window'){token.cancelTransport?.();this.endRequest(token,'aborted')}
  if(revision!==this.revision||this.disposed)return this.onlineState;
  if(!value)this.showOffline('read');else if(this.journal){
    this.set({offline:false,settled:false,loading:false,error:null},'recover');
    if(this.onlineState&&!this.disposed&&revision===this.revision&&!['conflict','rejected'].includes(this.batchState.phase)){try{void this.sync().catch(()=>{})}catch(e){this.set({offlineStorageError:e instanceof Error?e.message:String(e)},'error')}}
  }else{this.set({data:[],total:0,groups:undefined,aggregates:undefined,revision:undefined,offline:false,cachedAt:undefined,offlineStorageError:undefined,settled:false,loading:false,error:null},'query');if(this.onlineState&&!this.disposed&&revision===this.revision)void this.read().catch(()=>{})}
  return this.onlineState
 }
 private cacheVerifiedPage(q:Query<T>,response:ReadResult<T>){
  if(!this.offlineAdapter||q.group.length)return;this.offlineIssue=undefined;
  const page:OfflinePage<T>={version:1,cachedAt:Date.now(),query:clone(q),data:clone(response.data),total:response.total,...(typeof response.revision==='string'?{revision:response.revision}:{})};
  // Never write unbounded or unsafe data to storage; retain an in-memory page only when serializable.
  try{const raw=offlineEncode(page);this.offlineMemory=page;try{this.offlineAdapter.setItem(raw)}catch{this.offlineIssue='Offline storage write failed; cached page is memory-only'}}catch{this.offlineMemory=undefined;this.offlineIssue='Offline page cannot be cached'}
 }
 private matchingOfflinePage():OfflinePage<T>|undefined{
  if(!this.offlineAdapter||this.q.group.length)return undefined;try{
   let page=this.offlineMemory;if(!page){const raw=this.offlineAdapter.getItem();if(raw==null||raw==='')return undefined;page=offlineDecode(raw) as OfflinePage<T>}
   if(!recordObject(page)||page.version!==1||typeof page.cachedAt!=='number'||!Number.isSafeInteger(page.cachedAt)||page.cachedAt>Date.now()+1000||Date.now()-page.cachedAt>offlineMaxAge||!Array.isArray(page.data)||!Number.isSafeInteger(page.total)||page.total<0)throw Error('Invalid or expired offline page');
   validateIndependentQuery(page.query);if(page.query.group.length||page.data.length!==Math.min(page.query.take,Math.max(0,page.total-page.query.offset))||page.data.some(row=>!recordObject(row)))throw Error('Invalid offline page rows');
   if(offlineEncode(page.query)!==offlineEncode(this.q))return undefined;this.offlineMemory=clone(page);return clone(page)
  }catch{this.offlineIssue='Offline storage unreadable or expired';return undefined}
 }
 private showOffline(action:DataSourceChangeAction){
  const page=this.journal?.page??this.matchingOfflinePage();this.editableOfflineBase=false;if(this.offlineEdits&&page)try{this.editableOfflineBase=this.validOfflineBase(page)&&this.offlineMarkerSafe(page.data,this.remoteDrafts)}catch{}this.set({data:page?.data??[],total:page?.total??0,groups:undefined,aggregates:undefined,revision:undefined,offline:true,cachedAt:page?.cachedAt,offlineStorageError:this.offlineIssue,settled:false,loading:false,error:null},action)
 }
 /** Detached view of the stale cached page with creations/updates applied and deletions omitted. */
 offlineView():T[]{this.check();if(this.journal){const rows=new Map(this.journal.page.data.map(row=>[this.id(row)!,row]));for(const [id,draft] of this.remoteDrafts){if(draft.kind==='delete')rows.delete(id);else if(draft.row)rows.set(id,draft.row)}return clone([...rows.values()])}return this.matchingOfflinePage()?.data??[]}
 /** Get or replace the complete marked offline record snapshot. No server write occurs offline. */
 offlineData():OfflineDataRecord<T>[];
 offlineData(rows:readonly OfflineDataRecord<T>[]):Promise<DataSnapshot<T>>;
 offlineData(rows?:readonly OfflineDataRecord<T>[]):OfflineDataRecord<T>[]|Promise<DataSnapshot<T>>{
  this.check();if(arguments.length!==0)return this.replaceOfflineData(rows!);
  if(!this.offlineEdits)return this.offlineView() as OfflineDataRecord<T>[];
  const base=this.journal?.page.data??this.matchingOfflinePage()?.data??[],drafts=this.journal?this.remoteDrafts:new Map<RowId,BatchDraft<T>>();
  if(!this.offlineMarkerSafe(base,drafts))throw Error('Reserved offline marker __state__ conflicts with business data; use offlineView');
  const result:OfflineDataRecord<T>[]=[],known=new Set<RowId>();
  for(const row of base){const id=this.id(row)!;known.add(id);const draft=drafts.get(id);if(draft?.kind==='delete')result.push({...row,__state__:'destroy'});else if(draft?.row)result.push({...draft.row,__state__:'update'});else result.push(row)}
  for(const [id,draft] of drafts)if(!known.has(id)&&draft.kind==='create'&&draft.row)result.push({...draft.row,__state__:'create'});
  return clone(result)
 }
 private replaceOfflineData(input:readonly OfflineDataRecord<T>[]):Promise<DataSnapshot<T>>{
  if(!this.canEditOffline()||this.remoteAttempt)throw Error('Offline data replacement requires an editable exact page and no attempted transaction');
  if(!Array.isArray(input)||input.length>20000)throw Error('Invalid offline data array');offlineEncode(input);
  const page=this.journal?.page??this.offlineMemory!,base=new Map(page.data.map(row=>[this.id(row)!,row])),seen=new Set<RowId>(),ops:BatchOperation<T>[]=[];
  for(const item of input){if(!recordObject(item))throw Error('Invalid offline record');const row=clone(item) as OfflineDataRecord<T>,hasMarker=own(row,'__state__'),marker=row.__state__;if(hasMarker&&marker!=='create'&&marker!=='update'&&marker!=='destroy')throw Error('Invalid offline __state__ marker');delete row.__state__;
   const id=this.id(row);if(id===undefined||seen.has(id))throw Error('Duplicate or missing offline row identity');seen.add(id);const original=base.get(id);
   if(marker==='create'){if(original)throw Error('Offline create identity already exists');ops.push({kind:'create',row});continue}
   if(!original)throw Error('Unknown offline row requires create marker');
   if(marker==='destroy'){if(offlineEncode(row)!==offlineEncode(original))throw Error('Offline destroy must retain baseline record');ops.push({kind:'delete',id});continue}
   if(!hasMarker){if(offlineEncode(row)!==offlineEncode(original))throw Error('Changed offline row requires update marker');continue}
   const patch=Object.create(null) as Record<string,unknown>;for(const key of Object.keys(original))if(!own(row,key))throw Error('Offline update omitted field '+key+'; use explicit undefined');
   for(const key of Object.keys(row)){const value=(row as Record<string,unknown>)[key];if(!own(original,key)||offlineEncode(value)!==offlineEncode((original as Record<string,unknown>)[key]))patch[key]=value}
   if(Object.keys(patch).length)ops.push({kind:'update',id,patch:patch as Partial<T>})
  }
  for(const id of base.keys())if(!seen.has(id))throw Error('Offline baseline row omitted; use destroy marker');
  if(ops.length>10000)throw Error('Too many batch operations');const built=this.buildRemoteDrafts(ops,page.data,new Map());this.guardOfflineOperations(built.ops,built.drafts);return this.acceptOfflineDraft(page,built.ops,built.drafts)
 }
 clearOfflineData():void{this.check();if(this.journalBusy)throw Error('Offline journal write in progress');if(this.journal)throw Error('Resolve offline changes before clearing cache');this.offlineMemory=undefined;this.offlineIssue=undefined;if(this.offlineAdapter){try{if(this.offlineAdapter.removeItem)this.offlineAdapter.removeItem();else this.offlineAdapter.setItem('')}catch{this.offlineIssue='Offline storage clear failed';throw Error(this.offlineIssue)}}if(!this.onlineState)this.showOffline('read')}
 /** Compute the logical stream without materializing off-page records. */
 private projectGroupPage(q:Query<T>,tree:readonly GroupResult<T>[],recordTotal:number,aggregates:AggregateValues|undefined){
  const entries:GroupPageEntry<T>[]=[],data:T[]=[],end=q.offset+q.take,visibleExpansions=new Set<string>();let total=0;
  const walk=(nodes:readonly GroupResult<T>[],prefix:LocalGroupPath<T>[])=>{for(const node of nodes){const path=[...prefix,{field:node.field,value:node.value}],key=localGroupPathKey(path),expanded=this.groupExpansion.has(key);if(total>=q.offset&&total<end)entries.push({kind:'group',path,count:node.count,aggregates:node.aggregates??{},expanded});total++;
   if(!expanded)continue;visibleExpansions.add(key);if(node.hasSubgroups)walk(node.items as GroupResult<T>[],path);else{const records=node.items as T[],start=Math.max(0,q.offset-total),stop=Math.min(records.length,end-total);for(let i=start;i<stop;i++){const row=records[i];data.push(row);entries.push({kind:'record',path,data:row})}total+=records.length}
  }};walk(tree,[]);for(const key of this.groupExpansion.keys())if(!visibleExpansions.has(key))this.groupExpansion.delete(key);
  return {data,total,groups:undefined,aggregates,recordTotal,groupPage:entries}
 }
 private localResult(q:Query<T>):ReadResult<T>&Pick<DataSnapshot<T>,'groupPage'|'recordTotal'>{
  if(!this.groupPaging||!q.group.length){this.groupTree=[];this.groupExpansion.clear();return {...queryLocal(this.source,q,this.accentFoldingFiltering),groupPage:undefined,recordTotal:undefined}}
  const full=queryLocal(this.source,{...q,offset:0,take:Number.MAX_SAFE_INTEGER},this.accentFoldingFiltering);this.groupTree=full.groups??[];return this.projectGroupPage(q,this.groupTree,full.total,full.aggregates)
 }
 /** Project logical headers/records only after the complete remote collection is verified
  * and the read revision is still current. Independent record windows retain ordinary semantics. */
 private completeResult(rows:readonly T[],q:Query<T>,revision?:string,aggregates?:AggregateValues,groups?:GroupResult<T>[],restored?:Map<string,LocalGroupPath<T>[]>):ReadResult<T>&Pick<DataSnapshot<T>,'groupPage'|'recordTotal'>{
  if(!this.groupPaging||!q.group.length){this.groupTree=[];this.groupExpansion.clear();return {...projectComplete(rows,q,this.serverOperations,this.accentFoldingFiltering,revision,aggregates,groups),groupPage:undefined,recordTotal:undefined}}
  const full=projectComplete(rows,{...q,offset:0,take:Math.max(1,rows.length)},this.serverOperations,this.accentFoldingFiltering,revision,aggregates,groups);
  this.groupTree=full.groups??[];if(restored)this.groupExpansion=restored;return {...this.projectGroupPage(q,this.groupTree,full.total,full.aggregates),revision}
 }
 /** Validate serializable expansion paths before any query, layout, or source mutation. */
 validateGroupPagingRestore(paths:readonly (readonly LocalGroupPath<T>[])[],groups:readonly Group<T>[]):Map<string,LocalGroupPath<T>[]>{
  this.check();if(!this.groupPaging||!Array.isArray(paths)||paths.length>256||paths.length&&!groups.length)throw Error('Invalid group paging restore');
  const expanded=new Map<string,LocalGroupPath<T>[]>();
  for(const path of paths){
   if(!Array.isArray(path)||!path.length||path.length>groups.length)throw Error('Invalid expanded group path');
   const copy=path.map((part,i)=>{
    if(!recordObject(part)||Object.keys(part).some(k=>k!=='field'&&k!=='value')||part.field!==groups[i].field)throw Error('Invalid expanded group path field');
    const v=part.value,scalar=v===undefined||v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&v.length<=10000||v instanceof Date&&Number.isFinite(v.getTime());
    if(!scalar||this.groupedPageRead&&(v===undefined||v instanceof Date||typeof v==='string'&&v.length>2048))throw Error('Invalid expanded group path value');
    return {field:groups[i].field,value:clone(v as Primitive)}
   });
   const key=localGroupPathKey(copy);if(expanded.has(key))throw Error('Duplicate expanded group path');
   for(let i=1;i<copy.length;i++)if(!expanded.has(localGroupPathKey(copy.slice(0,i))))throw Error('Expanded group parent must precede child');
   expanded.set(key,copy)
  }
  return expanded;
 }
 /** Gets only the current logical page (not all hidden groups). */
 getGroupPage():GroupPageEntry<T>[] {this.check();if(!this.state.settled)throw Error('Data page not settled');return clone([...(this.state.groupPage??[])])}
 getGroupPagingExpanded():LocalGroupPath<T>[][]{this.check();return clone([...this.groupExpansion.values()])}
 isGroupPagingExpanded(path:readonly LocalGroupPath<T>[]):boolean{this.check();return this.groupExpansion.has(localGroupPathKey(path))}
 /** Validate a logical expansion without changing the source; no records are returned. */
 inspectGroupPagingExpansion(path:readonly LocalGroupPath<T>[],expanded:boolean,includeItems=false):{changed:boolean;count:number;aggregates?:AggregateValues;items?:T[]|GroupResult<T>[];itemsComplete?:boolean}{
  this.check();if(!this.groupPaging||!this.q.group.length||!this.state.settled||this.state.recordTotal===undefined)throw Error('Group paging not settled');
  if(!Array.isArray(path)||!path.length||path.length>this.q.group.length||typeof expanded!=='boolean')throw Error('Invalid group paging path');
  if(this.groupedPageRead){
   const key=localGroupPathKey(path),entry=this.state.groupPage?.find(e=>e.kind==='group'&&localGroupPathKey(e.path)===key);if(!entry||entry.kind!=='group')throw Error('Group paging expansion requires a verified visible header');
   for(let i=1;i<path.length;i++)if(!this.groupExpansion.has(localGroupPathKey(path.slice(0,i))))throw Error('Expand parent group first');
   const changed=this.groupExpansion.has(key)!==expanded;if(changed&&expanded&&this.groupExpansion.size>=256)throw Error('Expanded groups limit reached');return {changed,count:entry.count,aggregates:clone(entry.aggregates)}
  }
  let nodes=this.groupTree,node:GroupResult<T>|undefined;for(let i=0;i<path.length;i++){const item=path[i];if(!item||item.field!==this.q.group[i].field)throw Error('Unknown group paging path');node=nodes.find(n=>localGroupPathKey([{field:n.field,value:n.value}])===localGroupPathKey([item]));if(!node)throw Error('Unknown group paging path');if(i<path.length-1&&!this.groupExpansion.has(localGroupPathKey(path.slice(0,i+1))))throw Error('Expand parent group first');nodes=node.hasSubgroups?node.items as GroupResult<T>[]:[]}
  const key=localGroupPathKey(path),changed=this.groupExpansion.has(key)!==expanded;if(changed&&expanded&&this.groupExpansion.size>=10000)throw Error('Too many expanded groups');return {changed,count:node!.count,aggregates:node!.aggregates?clone(node!.aggregates):undefined,...(includeItems?boundedGroupEventItems(node!):{})}
 }
 /** Returns accepted intent; optional callback runs only for a verified committed expansion. */
 setGroupPagingExpanded(path:readonly LocalGroupPath<T>[],expanded:boolean,onCommitted?:()=>void):boolean{
  if(!this.inspectGroupPagingExpansion(path,expanded).changed)return false;const key=localGroupPathKey(path);
  if(this.groupedPageRead){const pending=new Map(this.groupExpansion);if(expanded)pending.set(key,clone([...path]));else for(const [id,p] of pending)if(localGroupPathKey(p.slice(0,path.length))===key)pending.delete(id);this.pendingGroupRestore=false;this.pendingGroupExpansion=pending;void this.performRead('query',onCommitted);return true}
  if(expanded){this.groupExpansion.set(key,clone([...path]))}else for(const [id,p] of this.groupExpansion)if(localGroupPathKey(p.slice(0,path.length))===key)this.groupExpansion.delete(id);
  let result=this.projectGroupPage(this.q,this.groupTree,this.state.recordTotal!,this.state.aggregates);if(this.q.offset>=result.total&&this.q.offset>0){this.q.offset=result.total?Math.floor((result.total-1)/this.q.take)*this.q.take:0;result=this.projectGroupPage(this.q,this.groupTree,this.state.recordTotal!,this.state.aggregates)}const revision=this.revision;this.set({...result,loading:false,settled:true,error:null},'query');if(!this.disposed&&this.revision===revision&&this.isGroupPagingExpanded(path)===expanded)this.notifyGroupExpansionCommitted(onCommitted);return true
 }
 private notifyGroupExpansionCommitted(callback?:()=>void){try{callback?.()}catch(error){this.listenerFailure(error)}}
 private commitSortWriteback(q:Query<T>,target=this.sortTarget,source=this.source,projection=this.sortProjection){
  if(!target)return;if(this.sortWriting)throw Error('inPlaceSort reentry');validateIndependentQuery(q);const sort=effectiveSort(q);if(!sort.length){this.pendingSortWriteback=false;return}
  const priorSource=this.source,priorRevision=this.revision,priorQuery=this.q;this.sortWriting=true;
  try{
   const original=writableSortArray(target),references=[...original],projected=projection?resolveSortProjection(references,projection):undefined,copies=projected?projected.map(item=>item.normalized):clone(references),compareRows=rowComparator(sort),order=copies.map((_,i)=>i).sort((a,b)=>compareRows(copies[a],copies[b])),ordered=order.map(i=>references[i]),next=[...source].sort(compareRows);
   // All checks and comparison complete before modifying caller slots; preserve exact references.
   queryLocal(next,q,this.accentFoldingFiltering);writableSortArray(original);if(original.length!==references.length||references.some((row,i)=>original[i]!==row))throw Error('inPlaceSort array changed during sort; replace to rebind');
   if(this.disposed||this.source!==priorSource||this.revision!==priorRevision||this.q!==priorQuery)throw Error('DataSource changed during inPlaceSort');
   for(let i=0;i<ordered.length;i++)original[i]=ordered[i];this.source=next;if(projected)this.sortProjection=order.map(i=>projected[i]);this.pendingSortWriteback=false
  }finally{this.sortWriting=false}
 }
 read():Promise<DataSnapshot<T>>{return this.performRead('read')}
 /** Remote push configuration is opt-in; no implicit connection in other sources. */
 get remotePushEnabled():boolean{return !!this.pushController}
 getPushState():DataPushState{this.check();return this.pushController?.state()??{phase:'disabled',pending:false,refreshes:0}}
 retryPush():void{this.check();if(!this.pushController)throw Error('Configure transport.push');this.pushController.retry()}
 /** Defer only push refreshes while editing outside a DataSource, release exactly once. */
 holdPush():()=>void{this.check();return this.pushController?.hold()??(()=>{})}
 isPushRefreshing():boolean{return this.pushController?.refreshing??false}
 private pushReady(){return !this.disposed&&this.onlineState&&!this.pendingRead&&!this.state.loading&&(this.state.settled||!!this.state.error)&&!this.hasChanges()&&!this.syncing&&!this.automaticTask&&!this.mutationTask&&!this.journal&&this.batchState.phase==='idle'&&this.mutationState.phase==='idle'}
 private async readForPush(){
  const run:QueryRun<T>={},promise=this.performRead('push',undefined,run),signal=run.signal;let abort=()=>{};
  try{
   const result=signal?await Promise.race([promise,new Promise<never>((_,reject)=>{abort=()=>reject(Error('Push refresh superseded'));signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort()})]):await promise;
   if(this.disposed||run.revision!==this.revision||run.token?.outcome!=='success'||!result.settled||result.loading||result.offline||result.error)throw result.error??Error('Push refresh not verified');
  }finally{signal?.removeEventListener('abort',abort)}
 }
 private performRead(action:DataSourceChangeAction,onGroupExpansionCommitted?:()=>void,run?:QueryRun<T>):Promise<DataSnapshot<T>>{
  const push=this.pushController,stamp=push?.stamp??0,tracked=run??(push?{}:undefined),before=this.revision,promise=this.executeRead(action,onGroupExpansionCommitted,tracked);
  if(this.remote&&this.revision===before+1&&!this.disposed){
   this.pendingRead={revision:this.revision,promise};
   void promise.then(result=>{if(this.pendingRead?.promise===promise)this.pendingRead=undefined;if(push&&!this.disposed&&tracked?.revision===this.revision&&tracked?.token?.outcome==='success'&&result.settled&&!result.loading&&!result.offline&&!result.error)push.verified(stamp);push?.wake()},()=>{if(this.pendingRead?.promise===promise)this.pendingRead=undefined;push?.wake()});
  }return promise
 }
 private completeWire(q:Query<T>):Query<T>{if(this.serverOperations.serverGrouping&&q.group.length>32)throw Error("Complete server group depth limit");return {offset:0,take:this.clientReadLimit!+1,sort:this.serverOperations.serverSorting?clone(q.sort):[],filter:this.serverOperations.serverFiltering?clone(q.filter):null,group:this.serverOperations.serverGrouping?clone(q.group):[],aggregate:this.serverOperations.serverAggregates?clone(q.aggregate):[]}}
 private async readComplete(wire:Query<T>,signal:AbortSignal):Promise<ReadResult<T>>{
  const loaded=await this.readWindowQuery(wire,signal,true);
  if(loaded.total>this.clientReadLimit!||loaded.data.length!==loaded.total)throw Error('Complete collection exceeds clientReadLimit or is truncated');
  const verifyAggregates=(input:AggregateValues|undefined,specs:Aggregate<T>[],total:number):AggregateValues=>{const verified:AggregateValues=Object.create(null);for(const spec of specs){const field=input&&own(input,spec.field)?input[spec.field]:undefined;
    if(!recordObject(field)||!own(field,spec.aggregate))throw Error('Missing server aggregate for complete collection');
    const v=field[spec.aggregate],valid=spec.aggregate==='count'?typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=total:spec.aggregate==='sum'?typeof v==='number'&&Number.isFinite(v):spec.aggregate==='average'?v===null||typeof v==='number'&&Number.isFinite(v):v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime());
    if(!valid)throw Error('Invalid server aggregate for complete collection');(verified[spec.field]??=Object.create(null))[spec.aggregate]=v;
  }return verified};
  if(wire.group.length){
    if(wire.group.length>32||!Array.isArray(loaded.groups))throw Error('Complete server group tree required');
    const byId=new Map(loaded.data.map(row=>[this.id(row)!,row])),seen=new Set<RowId>(),ordered:T[]=[];let nodeCount=0;
    const scalar=(v:unknown):v is Primitive=>v===null||v===undefined||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime());
    const visit=(nodes:GroupResult<T>[],depth:number,path:LocalGroupPath<T>[]):GroupResult<T>[]=>{if(!Array.isArray(nodes)||depth>=wire.group.length||nodes.length>loaded.total)throw Error('Invalid complete server group tree');const siblings=new Set<string>();
      return nodes.map(g=>{if(!recordObject(g)||++nodeCount>loaded.total*wire.group.length||g.field!==wire.group[depth].field||!scalar(g.value)||g.hasSubgroups!==(depth<wire.group.length-1)||!Array.isArray(g.items)||!g.items.length||!Number.isSafeInteger(g.count)||g.count<1||g.count>loaded.total)throw Error('Invalid complete server group node');
        const branch=[...path,{field:g.field,value:g.value}],key=localGroupPathKey(branch);if(siblings.has(key))throw Error('Duplicate complete server group');siblings.add(key);const before=ordered.length;
        const items=g.hasSubgroups?visit(g.items as GroupResult<T>[],depth+1,branch):(g.items as T[]).map(item=>{const id=this.id(item),row=id===undefined?undefined:byId.get(id);if(!row||id===undefined||seen.has(id)||completeDescriptorKey(item)!==completeDescriptorKey(row))throw Error('Complete server group rows must match collection');for(const part of branch){const val=getField(row,part.field);if(!equalField(val,part.value))throw Error('Complete server group path mismatch')}seen.add(id);ordered.push(row);return row});
        if(g.count!==ordered.length-before)throw Error('Complete server group count mismatch');return {field:g.field,value:g.value,count:g.count,hasSubgroups:g.hasSubgroups,aggregates:verifyAggregates(g.aggregates,wire.group[depth].aggregates??[],g.count),items};
      });
    };
    loaded.groups=visit(loaded.groups,0,[]);
    if(seen.size!==byId.size||ordered.length!==loaded.total)throw Error('Complete server group tree omitted rows');loaded.data=ordered;
  }else if(loaded.groups!==undefined&&(!Array.isArray(loaded.groups)||loaded.groups.length))throw Error('Expected flat complete collection');
  if(this.serverOperations.serverAggregates)loaded.aggregates=verifyAggregates(loaded.aggregates,wire.aggregate,loaded.total);
  return loaded;
 }
 private async executeRead(action:DataSourceChangeAction,onGroupExpansionCommitted?:()=>void,run?:QueryRun<T>):Promise<DataSnapshot<T>>{this.check();if(this.onlineState&&this.journal)throw Error('Resolve offline changes before reading');const previous=this.request,id=++this.revision,ctl=new AbortController();this.request=ctl;if(run){run.revision=id;run.signal=ctl.signal}previous?.abort();if(id!==this.revision||this.disposed)return this.snapshot;const q=this.query;if(!this.onlineState){this.showOffline(action);return this.snapshot}if(!this.remote){if(this.pendingSortWriteback&&(action==='read'||action==='query')){try{this.commitSortWriteback(q)}catch(e){const error=e instanceof Error?e:new Error(String(e));this.set({data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,loading:false,settled:false,error},'error');throw error}}let result=this.localResult(q);if(q.offset>0&&q.offset>=result.total){this.q.offset=result.total?Math.floor((result.total-1)/q.take)*q.take:0;result=this.localResult(this.q)}this.set({...result,loading:false,settled:true,error:null},action);if(id===this.revision&&!this.disposed)this.notifyGroupExpansionCommitted(onGroupExpansionCommitted);return this.snapshot}
 if(this.groupedPageRead&&q.group.length)return this.executeGroupedPage(q,id,ctl,action,onGroupExpansionCommitted,run);
 const restoredComplete=action==='query'&&!this.groupedPageRead?this.pendingGroupExpansion:undefined;this.pendingGroupExpansion=undefined;this.pendingGroupRestore=false;
 const complete=this.clientReadLimit!==undefined,wire=complete?this.completeWire(q):q,wireKey=complete?completeDescriptorKey(wire):undefined;
 if(complete&&action==='query'&&this.completeRows&&this.completeWireKey===wireKey){
  const data=this.completeRows;try{let response=this.completeResult(data,q,this.completeRevision,this.completeAggregates,this.completeGroups,restoredComplete);
  if(q.offset>0&&q.offset>=response.total){this.q.offset=response.total?Math.floor((response.total-1)/q.take)*q.take:0;response=this.completeResult(data,this.q,this.completeRevision,this.completeAggregates,this.completeGroups)}
  this.set({...response,loading:false,settled:true,error:null},action);if(id===this.revision&&!this.disposed)this.notifyGroupExpansionCommitted(onGroupExpansionCommitted)}catch(e){this.groupTree=[];this.set({data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,loading:false,settled:false,error:e instanceof Error?e:new Error(String(e))},'error')}return this.snapshot;
 }
 const token=this.startRequest('read',wire,ctl.signal);if(run)run.token=token;if(token.ended||id!==this.revision||this.disposed){if(!token.ended)this.endRequest(token,'aborted');if(id===this.revision&&!this.disposed&&(!this.state.settled||(complete?completeDescriptorKey(this.state.query)!==completeDescriptorKey(q):JSON.stringify(this.state.query)!==JSON.stringify(q))))this.set({data:[],total:0,aggregates:undefined,groups:undefined,groupPage:undefined,recordTotal:undefined,revision:undefined,loading:false,settled:false,error:null},action);return this.snapshot}
 if(complete){this.completeRows=undefined;this.completeRevision=undefined;this.completeWireKey=undefined;this.completeAggregates=undefined;this.completeGroups=undefined;this.groupTree=[];}
 this.set(complete?{data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,loading:true,settled:false,error:null}:{loading:true,settled:false,error:null},'loading');try{
 let loaded:ReadResult<T>|undefined,response:ReadResult<T>&Pick<DataSnapshot<T>,'groupPage'|'recordTotal'>;
 if(complete){loaded=await this.readComplete(wire,ctl.signal);if(id!==this.revision||ctl.signal.aborted||this.disposed){this.endRequest(token,'aborted');return this.snapshot}response=this.completeResult(loaded.data,q,loaded.revision,loaded.aggregates,loaded.groups,restoredComplete);if(id===this.revision&&!ctl.signal.aborted&&!this.disposed&&q.offset>0&&q.offset>=response.total){this.q.offset=response.total?Math.floor((response.total-1)/q.take)*q.take:0;response=this.completeResult(loaded.data,this.q,loaded.revision,loaded.aggregates,loaded.groups)}}else response=await this.readWindowQuery(q,ctl.signal);if((this.remoteBatchEnabled||this.transportMutationEnabled||action==='push')&&id===this.revision&&!this.disposed&&!ctl.signal.aborted&&q.offset>0&&q.offset>=response.total){const offset=response.total?Math.floor((response.total-1)/q.take)*q.take:0;this.q.offset=offset;response=await this.readWindowQuery({...q,offset},ctl.signal)}if(id===this.revision&&!this.disposed&&!ctl.signal.aborted){if(loaded){this.completeRows=loaded.data;this.completeRevision=loaded.revision;this.completeWireKey=wireKey;this.completeAggregates=loaded.aggregates;this.completeGroups=loaded.groups}this.state={...this.state,data:response.data,total:response.total,aggregates:response.aggregates,groups:response.groups,groupPage:response.groupPage,recordTotal:response.recordTotal,revision:response.revision,loading:false,settled:true,error:null,query:clone(this.q)};this.reconcileLookup();if(run?.capture)run.capture();if(this.offlineStorageEnabled){this.cacheVerifiedPage(this.q,response);if(id===this.revision&&!this.disposed)this.state={...this.state,offline:false,cachedAt:undefined,offlineStorageError:this.offlineIssue}}this.endRequest(token,'success');if(id===this.revision&&!this.disposed){this.emit(action);if(id===this.revision&&!this.disposed)this.notifyGroupExpansionCommitted(onGroupExpansionCommitted)}}else this.endRequest(token,'aborted')}catch(e){if(id===this.revision&&!ctl.signal.aborted&&!this.disposed){const error=e instanceof Error?e:new Error(String(e));this.groupTree=[];this.state={...this.state,data:[],total:0,aggregates:undefined,groups:undefined,groupPage:undefined,recordTotal:undefined,revision:undefined,loading:false,settled:false,error,query:clone(this.q)};this.reconcileLookup();this.endRequest(token,'error',error);if(id===this.revision&&!this.disposed)this.emit('error')}else this.endRequest(token,'aborted')}return this.snapshot}
 private async executeGroupedPage(q:Query<T>,id:number,ctl:AbortController,action:DataSourceChangeAction,onGroupExpansionCommitted?:()=>void,run?:QueryRun<T>):Promise<DataSnapshot<T>>{
  const verifier=this.groupedPageVerifier!,token=this.startRequest('read',q,ctl.signal),current=()=>id===this.revision&&!this.disposed&&!ctl.signal.aborted;if(run)run.token=token;
  if(token.ended||!current()){if(!token.ended)this.endRequest(token,'aborted');if(id===this.revision&&!this.disposed){this.pendingGroupExpansion=undefined;this.pendingGroupRestore=false;if(!this.state.settled||JSON.stringify(this.state.query)!==JSON.stringify(q))this.set({data:[],total:0,aggregates:undefined,groups:undefined,groupPage:undefined,recordTotal:undefined,revision:undefined,loading:false,settled:false,error:null},action)}return this.snapshot}
  const expansion=action==='read'?new Map<string,LocalGroupPath<T>[]>():this.pendingGroupExpansion??new Map(this.groupExpansion),restore=action!=='read'&&this.pendingGroupRestore;this.pendingGroupRestore=false;
  if(action==='read')verifier.reset();
  this.set({data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,loading:true,settled:false,error:null},'loading');
  const request=async(offset:number,attempt:number)=>{
   const req:GroupedReadRequest<T>={...clone(q),offset,expandedGroups:clone([...expansion.values()]) as GroupPath<T>[],includeFooters:false,requestId:'xvgp-'+id+'-'+attempt,revision:verifier.revision,...(restore&&expansion.size?{verifyExpandedGroups:true}:{})};
   if(req.offset>Number.MAX_SAFE_INTEGER-req.take)throw Error('Invalid grouped page offset');
   const child=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;let cancel=()=>{};
   const guard=new Promise<never>((_,reject)=>{cancel=()=>{child.abort();reject(new DOMException('Grouped page canceled','AbortError'))};ctl.signal.addEventListener('abort',cancel,{once:true});if(ctl.signal.aborted)cancel();timer=setTimeout(()=>{child.abort();reject(Error('Grouped page request timeout'))},15000)});
   try{const raw=await Promise.race([Promise.resolve().then(()=>{child.signal.throwIfAborted();return this.groupedPageRead!(clone(req),child.signal)}),guard]);if(!current())throw new DOMException('Grouped page canceled','AbortError');const result=verifier.verify(raw,req);return {req,result}}finally{clearTimeout(timer);ctl.signal.removeEventListener('abort',cancel)}
  };
  try{
   let {req,result}=await request(q.offset,1);if(!current()){this.endRequest(token,'aborted');return this.snapshot}
   // Clamp only after receiving a validated logical total.
   if(q.offset>0&&q.offset>=result.total){verifier.accept(req,result);const offset=result.total?Math.floor((result.total-1)/q.take)*q.take:0;({req,result}=await request(offset,2));if(!current()){this.endRequest(token,'aborted');return this.snapshot}this.q.offset=offset}
   verifier.accept(req,result);const data:T[]=[],entries:GroupPageEntry<T>[]=[];
   const expandedKeys=new Set(req.expandedGroups.map(groupPathKey));
   for(const e of result.rows){if(e.kind==='record'){data.push(e.data);entries.push(e)}else if(e.kind==='group')entries.push({...e,kind:'group',expanded:expandedKeys.has(groupPathKey(e.path))})}
   this.groupExpansion=expansion;this.pendingGroupExpansion=undefined;
   this.state={...this.state,data,total:result.total,recordTotal:result.recordTotal,groupPage:entries,groups:undefined,aggregates:result.aggregates,revision:result.revision,loading:false,settled:true,error:null,query:clone(this.q)};this.reconcileLookup();
   this.endRequest(token,'success');if(current()){this.emit(action);if(current())this.notifyGroupExpansionCommitted(onGroupExpansionCommitted)}
  }catch(e){if(current()){const error=e instanceof Error?e:new Error(String(e));this.pendingGroupExpansion=undefined;this.state={...this.state,data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,loading:false,settled:false,error,query:clone(this.q)};this.reconcileLookup();this.endRequest(token,'error',error);if(current())this.emit('error')}else this.endRequest(token,'aborted')}
  return this.snapshot
 }
 async readWindow(offset:number,take:number,signal:AbortSignal=new AbortController().signal):Promise<ReadResult<T>>{return this.readQuery({...this.query,offset:int(offset,0,Number.MAX_SAFE_INTEGER),take:int(take,1,10000)},signal)}
 /** Independent bounded query; never commits data or descriptors to this source. */
 async readQuery(query:Query<T>,signal:AbortSignal=new AbortController().signal):Promise<ReadResult<T>>{this.check();if(!this.onlineState||this.journal)throw Error('Independent remote reads unavailable offline or while resolving offline changes');validateIndependentQuery(query);if(this.remote&&this.serverOperations.serverGrouping&&query.group.length>32)throw Error("Server group depth limit");const q=clone(query);signal.throwIfAborted();if(!this.remote)return this.readWindowQuery(q,signal);const complete=this.clientReadLimit!==undefined,wire=complete?this.completeWire(q):q;if(complete&&this.completeRows&&this.state.settled&&this.completeWireKey===completeDescriptorKey(wire))return clone(projectComplete(this.completeRows,q,this.serverOperations,this.accentFoldingFiltering,this.completeRevision,this.completeAggregates,this.completeGroups));const ctl=new AbortController(),link=()=>ctl.abort();signal.addEventListener('abort',link,{once:true});const token=this.startRequest('window',wire,ctl.signal);token.cancelTransport=link;try{if(token.ended||this.disposed||signal.aborted||!this.onlineState)throw new DOMException('Window request canceled','AbortError');const loaded=complete?await this.readComplete(wire,ctl.signal):undefined,response=loaded?clone(projectComplete(loaded.data,q,this.serverOperations,this.accentFoldingFiltering,loaded.revision,loaded.aggregates,loaded.groups)):await this.readWindowQuery(q,ctl.signal);if(this.disposed||ctl.signal.aborted)throw new DOMException('DataSource disposed or aborted','AbortError');this.endRequest(token,'success');return response}catch(e){this.endRequest(token,ctl.signal.aborted||this.disposed?'aborted':'error',ctl.signal.aborted||this.disposed?undefined:e instanceof Error?e:new Error(String(e)));throw e}finally{signal.removeEventListener('abort',link)}}
 private async readWindowQuery(q:Query<T>,signal:AbortSignal,completeLoad=false):Promise<ReadResult<T>>{signal.throwIfAborted();const raw=this.provider?await this.provider(q,signal):queryLocal(this.source,q,this.accentFoldingFiltering);signal.throwIfAborted();const result=this.provider&&this.model?this.model.response(raw,q):raw as ReadResult<T>;if(!result||!Array.isArray(result.data)||!Number.isSafeInteger(result.total)||result.total<0||result.data.length!==Math.min(q.take,Math.max(0,result.total-q.offset))||result.data.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw new Error('Invalid data source response');if(completeLoad){const ids=result.data.map(row=>this.id(row));if(ids.some(id=>id===undefined)||new Set(ids).size!==ids.length)throw Error('Complete collection requires unique stable record identity')}let groupsResult=result.groups,aggregatesResult=result.aggregates;
 if(this.remoteBatchEnabled){if(typeof result.revision!=='string'||!result.revision||result.revision.length>256)throw Error('Remote batch read requires a valid revision');const ids=result.data.map(row=>this.id(row));if(ids.some(id=>id===undefined)||new Set(ids).size!==ids.length)throw Error('Invalid remote batch row identity')}
 if(this.remote&&!completeLoad){groupsResult=verifyPagedGroups(result,q,row=>this.id(row));aggregatesResult=verifyServerAggregates(result.aggregates,q.aggregate,result.total)}
 return clone({data:result.data,total:result.total,aggregates:aggregatesResult,groups:groupsResult,...(result.revision!==undefined?{revision:result.revision}:{})})}
 setQuery(patch:Partial<Query<T>>,options:{read?:boolean;expandedGroups?:readonly (readonly LocalGroupPath<T>[])[];onGroupRestoreCommitted?:()=>void;/** Reject canceled, stale, failed or unverified read without issuing a second request. */requireVerified?:boolean}={}):Promise<DataSnapshot<T>>{
  if(options.requireVerified!==undefined&&typeof options.requireVerified!=='boolean')return Promise.reject(new TypeError('Invalid requireVerified option'));
  if(!options.requireVerified)return this.applyQuery(patch,options);
  if(options.read===false||!this.onlineState)return Promise.reject(new Error('Verified query requires an online read'));
  const run:QueryRun<T>={};return this.awaitVerifiedQuery(this.applyQuery(patch,options,run),run)
 }
 private async applyQuery(patch:Partial<Query<T>>,options:{read?:boolean;expandedGroups?:readonly (readonly LocalGroupPath<T>[])[];onGroupRestoreCommitted?:()=>void},run?:QueryRun<T>):Promise<DataSnapshot<T>>{this.check();if(this.journalBusy)throw Error('Offline journal write in progress');if(this.journal)throw Error('Resolve offline changes before changing query');if(this.groupedPageRead&&patch.take!==undefined&&(!Number.isSafeInteger(patch.take)||patch.take<1||patch.take>1000))throw new RangeError('groupedPageRead page size must be 1–1000');const changedShape=['filter','sort','group','take'].some(k=>Object.prototype.hasOwnProperty.call(patch,k));const next={...this.q,...clone(patch),offset:int(patch.offset??(changedShape?0:this.q.offset),0,Number.MAX_SAFE_INTEGER),take:int(patch.take??this.q.take,1,this.groupedPageRead?1000:10000)};if(this.groupPaging||this.clientReadLimit!==undefined)validateIndependentQuery(next);const restored=options.expandedGroups===undefined?undefined:this.validateGroupPagingRestore(options.expandedGroups,next.group);if(options.onGroupRestoreCommitted!==undefined&&(!restored||typeof options.onGroupRestoreCommitted!=='function'))throw Error('Invalid group restore callback');if(restored&&(options.read===false||!this.onlineState))throw Error('Group paging restore requires a verified online read');if(this.remote&&this.serverOperations.serverGrouping&&next.group.length>32)throw Error("Server group depth limit");if(this.inPlaceSort){validateIndependentQuery(next);const sortChanged=own(patch,'sort')||own(patch,'group')||this.pendingSortWriteback;if(sortChanged){if(options.read===false)this.pendingSortWriteback=effectiveSort(next).length>0;else this.commitSortWriteback(next)}}if(this.groupedPageRead){this.pendingGroupExpansion=undefined;this.pendingGroupRestore=false;if(['group','filter','sort','aggregate'].some(k=>own(patch,k)&&JSON.stringify(next[k as keyof Query<T>])!==JSON.stringify(this.q[k as keyof Query<T>]))){this.groupExpansion.clear();this.groupedPageVerifier!.reset()}}else if(this.groupPaging){this.pendingGroupExpansion=undefined;this.pendingGroupRestore=false;if(!restored&&(own(patch,'group')||own(patch,'filter')))this.groupExpansion.clear()}if(restored){if(this.remote){this.pendingGroupExpansion=restored;this.pendingGroupRestore=true}else this.groupExpansion=restored}this.q=next;if(options.read===false){const id=++this.revision,previous=this.request;this.request=undefined;previous?.abort();if(id===this.revision&&!this.disposed)this.set({data:[],total:0,groups:undefined,groupPage:undefined,recordTotal:undefined,aggregates:undefined,revision:undefined,...(!this.onlineState?{offline:true,cachedAt:undefined}:{}),loading:false,settled:false,error:null},'query');return this.snapshot}return this.performRead('query',options.onGroupRestoreCommitted,run)}
 /** Apply a complete, typed query in one source operation. This is the native migration
  * alternative to Kendo query(options); the existing query getter remains a snapshot. */
 async queryData(options:DataQueryOptions<T>={}):Promise<DataSnapshot<T>>{
  this.check();if(!this.onlineState)throw Error('queryData requires an online source');
  const before=this.revision,previous=this.q,source=this.source;
  const query=normalizeDataQuery(options,this.initialPageSize,this.groupedPageRead?1000:10000);
  // Validation occurs before any descriptor, query, group expansion, cache or request change.
  if(this.disposed||this.revision!==before||this.q!==previous||this.source!==source)throw new DOMException('DataSource changed during query validation','AbortError');
  const run:QueryRun<T>={};return this.awaitVerifiedQuery(this.applyQuery(query,{},run),run)
 }
 private async awaitVerifiedQuery(pending:Promise<DataSnapshot<T>>,run:QueryRun<T>):Promise<DataSnapshot<T>>{
  const signal=run.signal;
  const canceled=()=>new DOMException('DataSource query canceled or superseded','AbortError');
  let abort:()=>void=()=>{};
  try{
   // A provider that ignores abort must not leave the caller or a superseded query pending.
   const result=signal?await Promise.race([pending,new Promise<never>((_,reject)=>{abort=()=>reject(canceled());signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort()})]):await pending;
   if(this.disposed||this.revision!==run.revision||signal?.aborted||run.token?.outcome==='canceled'||run.token?.outcome==='aborted')throw canceled();
   if(result.error)throw result.error;
   if(!result.settled||result.loading||result.offline||run.token&&run.token.outcome!=='success')throw Error('DataSource query did not settle');
   return result;
  }finally{signal?.removeEventListener('abort',abort)}
 }
 filter():Filter<T>|null;
 filter(f:Filter<T>|null):Promise<DataSnapshot<T>>;
 filter(f?:Filter<T>|null){return arguments.length===0?this.query.filter:this.setQuery({filter:f??null})}
 sort():Sort<T>[];
 sort(sort:Sort<T>[]):Promise<DataSnapshot<T>>;
 sort(sort?:Sort<T>[]){return arguments.length===0?this.query.sort:this.setQuery({sort:sort??[]})}
 group():Group<T>[];
 group(group:Group<T>[]):Promise<DataSnapshot<T>>;
 group(group?:Group<T>[]){return arguments.length===0?this.query.group:this.setQuery({group:group??[]})}
 aggregate():Aggregate<T>[];
 aggregate(aggregate:Aggregate<T>[]):Promise<DataSnapshot<T>>;
 aggregate(aggregate?:Aggregate<T>[]){return arguments.length===0?this.query.aggregate:this.setQuery({aggregate:aggregate??[]})}
 page():number;
 page(page:number):Promise<DataSnapshot<T>>;
 page(page?:number){if(arguments.length===0)return Math.floor(this.q.offset/this.q.take)+1;return this.setQuery({offset:(int(page!,1,Math.floor(Number.MAX_SAFE_INTEGER/this.q.take))-1)*this.q.take})}
 pageSize():number;
 pageSize(take:number):Promise<DataSnapshot<T>>;
 pageSize(take?:number){return arguments.length===0?this.q.take:this.setQuery({take})}
 /** Return only a verified count. No stale or fabricated total while reading. */
 total():number{this.check();if(!this.state.settled)throw Error('Data page not settled');return this.state.total}
 totalPages():number{return Math.ceil(this.total()/this.q.take)}
 skip():number{this.check();return this.q.offset}
 aggregates():AggregateValues{this.check();if(!this.state.settled)throw Error('Data page not settled');return clone(this.state.aggregates??{})}
 data():T[];
 data(options:DataRecordLookupOptions):RecordHandle<T>[];
 data(rows:readonly T[]):Promise<DataSnapshot<T>>;
 data(rows?:readonly T[]|DataRecordLookupOptions){this.check();
  if(Array.isArray(rows))return this.replace(rows);
  if(arguments.length&&rows===undefined)throw TypeError('Invalid data replacement');
  const model=this.useModelLookup(rows as DataRecordLookupOptions|undefined);
  if(this.remote&&!this.state.settled)throw Error('Data page not settled');
  const source=this.remote?(this.completeRows??this.state.data):this.source;
  return model?this.modelRows(source):source.map(row=>this.indexSnapshot(row))
 }
 /** Do not silently omit an ambiguous/missing identity from a model collection. */
 private modelRows(rows:readonly T[]):RecordHandle<T>[]{
  const ids=rows.map(row=>{const id=this.id(row);if(id===undefined||!this.lookupEntry(id,true))throw Error('Model collection requires verified unique row identities');return id});
  if(new Set(ids).size!==ids.length)throw Error('Duplicate model collection identity');
  return ids.map(id=>this.record(id)!)
 }
 async fetch(callback?:(snapshot:DataSnapshot<T>)=>void):Promise<DataSnapshot<T>>{this.check();const result=this.state.settled?this.snapshot:await (this.pendingRead?.revision===this.revision?this.pendingRead.promise:this.read());if(result.settled&&!this.disposed)callback?.(clone(result));return result}

 /** Local/bounded complete: source index; remote server page: loaded record index.
  * The explicit model form returns a source-owned handle for a unique stable ID. */
 at(index:number):T|undefined;
 at(index:number,options:DataModelAtOptions):NativeModelHandle<T>|undefined;
 at(index:number,options:DataRecordLookupOptions):RecordHandle<T>|undefined;
 at(index:number,options?:DataRecordLookupOptions|DataModelAtOptions):T|NativeModelHandle<T>|undefined{
  this.check();let unidentified=false;
  if(options&&typeof options==='object'&&Object.prototype.hasOwnProperty.call(options,'unidentified')){
   const u=Object.getOwnPropertyDescriptor(options,'unidentified'),m=Object.getOwnPropertyDescriptor(options,'model');
   if(!u||!('value'in u)||u.value!==true||!m||!('value'in m)||m.value!==true||![Object.prototype,null].includes(Object.getPrototypeOf(options))||Reflect.ownKeys(options).length!==2)throw TypeError('Invalid record lookup options');
   unidentified=true;
  }
  const model=unidentified||this.useModelLookup(options);
  if(!Number.isSafeInteger(index)||index<0)return undefined;
  const row=this.currentLookupRows()?.[index];if(row===undefined)return undefined;
  const id=this.id(row);return model?id===undefined?unidentified?this.unidentifiedRecord(row):undefined:this.record(id):this.indexSnapshot(row)
 }
 /** Stable native model-mode view. Ordinary detached lookups are unchanged. */
 modelAccess():DataSourceModelAccess<T>{
  this.check();return this.modelAccessView??=Object.freeze({get:(id:RowId)=>this.get(id,{model:true}),at:(index:number)=>this.at(index,{model:true,unidentified:true}),getByUid:(uid:string)=>this.nativeModelByUid(uid),indexOf:(record:NativeModelHandle<T>)=>this.nativeModelIndex(record),data:()=>this.nativeModelCollection(false),view:()=>this.nativeModelCollection(true),add:(row:Partial<T>)=>this.insertNativeModel(undefined,row),insert:(index:number,row:Partial<T>)=>this.insertNativeModel(index,row),remove:(record:NativeModelHandle<T>)=>this.removeNativeModel(record),retryCreate:()=>this.retryNativeCreate()})
 }
 private unidentifiedRecord(initial:T):UnidentifiedRecordHandle<T>|undefined{
  this.refreshLookupIndex();if(this.duplicateNoId.has(initial)||this.lookupNoId.get(initial)===undefined)return undefined;
  const existing=this.unidentifiedHandles.get(initial);if(existing)return existing;
  let row=initial;
  const uid=this.allocateRecordUid(),available=()=>{if(this.disposed||!this.currentLookupRows())return false;this.refreshLookupIndex();return this.unidentifiedHandles.get(row)===handle&&!this.duplicateNoId.has(row)&&this.lookupNoId.get(row)!==undefined&&this.id(row)===undefined};
  const writable=()=>available()&&this.canWriteUnidentified();
  const state=():UnidentifiedRecordState<T>=>{const found=available();return {id:undefined,uid,available:found,row:found?clone(row):null,writable:found&&writable()}};
  const current=()=>{if(!available())throw Error('Unidentified record unavailable or retired');return row};
  const patch=(values:Partial<T>)=>{if(!writable())throw Error('Unidentified record is read-only or unavailable');if(!recordObject(values))throw Error('Invalid unidentified record patch');
   for(const k of Reflect.ownKeys(values)){if(typeof k!=='string'||k.includes('.')||k===String(this.idField).split('.')[0])throw Error('Unidentified record cannot change identity');safeKey(k);const d=Object.getOwnPropertyDescriptor(values,k);if(!d||!('value'in d)||!d.enumerable)throw Error('Invalid unidentified record field')}
   const clean=clone(values),source=this.source,revision=this.revision,index=this.lookupNoId.get(row)!;
   const changed=this.model?.update(current(),clean).row??{...current(),...clean};
   if(this.id(changed)!==undefined||this.disposed||this.source!==source||this.revision!==revision||source[index]!==row)throw Error('Unidentified record changed during validation');
   if(!Object.keys(clean).length)return Promise.resolve(this.snapshot);
   const next=[...source];next[index]=changed;this.unidentifiedHandles.delete(row);row=changed;this.unidentifiedHandles.set(row,handle);this.unidentifiedByUid.set(uid,row);this.source=next;return this.performRead('mutation')
  };
  const handle:UnidentifiedRecordHandle<T>=Object.freeze({id:undefined,uid,get available(){return available()},get writable(){return writable()},snapshot:state,get:(field:Path<T>)=>{safeKey(field);return clone(getField(current(),field)) as any},toJSON:()=>clone(current()),set:(field:Path<T>,value:unknown)=>patch({[field]:value} as Partial<T>),patch,subscribe:(listener:(state:UnidentifiedRecordState<T>,action:DataSourceChangeAction|'initial')=>void)=>{if(typeof listener!=='function')throw Error('Invalid record listener');this.check();const off=this.on('change',e=>listener(state(),e.action));try{listener(state(),'initial')}catch(e){this.listenerFailure(e)}return off}});
  this.unidentifiedHandles.set(initial,handle);this.unidentifiedByUid.set(uid,initial);this.unidentifiedUidByHandle.set(handle,uid);return handle
 }
 private canWriteUnidentified(){return !this.disposed&&this.onlineState&&!this.isPushRefreshing()&&!this.remote&&!this.batchEnabled&&!this.autoSync&&!this.inPlaceSort&&!this.model?.hasModel}
 /** Native local model mutation: ID-less records are exact opaque occurrences, not synthetic IDs. */
 private async insertNativeModel(index:number|undefined,input:Partial<T>):Promise<NativeModelHandle<T>|undefined>{
  this.check();if(this.remote&&(index!==undefined||!this.transportMutators.create))throw Error('Native model insert requires local source or configured HTTP append');if(!this.onlineState||this.journal||this.isPushRefreshing())throw Error('Native model insert requires online source');
  if(!recordObject(input))throw Error('Invalid native insert record');const source=this.source,revision=this.revision,query=this.q,copy=snapshotWireValue(input) as T;
  const position=index===undefined?source.length:index;if(!Number.isSafeInteger(position)||position<0||position>source.length)throw Error('Invalid indexed insert');
  if(this.disposed||this.source!==source||this.revision!==revision||this.q!==query)throw Error('DataSource changed during insert validation');
  if(this.remote)return this.captureNativeCreate(capture=>this.remoteMutation('create',copy,undefined,capture));
  const value=getField(copy,this.idField);if(this.id(copy)!==undefined||this.model?.hasModel)return this.insert(position,copy,{model:true});
  if(value!==undefined&&value!==null||!this.canWriteUnidentified())throw Error('Unidentified insert requires simple local source and absent or null identity');
  if(this.disposed||this.source!==source||this.revision!==revision||this.q!==query)throw Error('DataSource changed during insert validation');
  const next=[...source];next.splice(position,0,copy);this.source=next;const created=this.unidentifiedRecord(copy);
  const result=await this.performRead('mutation');return result.settled&&created?.available?created:undefined
 }
 /** The callback is internal and captures the authoritative row before external change/requestEnd events.
  * A committed receipt alone never constructs a model or changes page/query scope. */
 private async captureNativeCreate(start:(capture:(receipt:TransportMutationReceipt)=>void)=>Promise<DataSnapshot<T>>):Promise<RecordHandle<T>|undefined>{
  let created:RecordHandle<T>|undefined;
  const result=await start(receipt=>{if(receipt.status==='committed'&&stableMutationId(receipt.id))created=this.record(receipt.id)});
  return !this.disposed&&result.settled&&!result.error&&created?.available?created:undefined
 }
 private retryNativeCreate():Promise<RecordHandle<T>|undefined>{
  this.check();if(!this.onlineState||this.mutationState.phase!=='uncertain'||this.mutationState.kind!=='create'||!this.mutationAttempt||this.mutationTask)throw Error('No uncertain HTTP create available to retry');
  return this.captureNativeCreate(capture=>this.sendMutation(true,capture))
 }
 private removeNativeModel(record:NativeModelHandle<T>):Promise<DataSnapshot<T>>{
  this.check();const index=this.nativeModelIndex(record);if(index<0)throw Error('Invalid or unavailable record reference');
  const owner=recordHandleOwners.get(record);if(owner)return this.remove(record as RecordHandle<T>);
  if(!this.canWriteUnidentified())throw Error('Unidentified remove requires simple local source');
  const uid=this.unidentifiedUidByHandle.get(record)!,row=this.unidentifiedByUid.get(uid)!;if(this.source[index]!==row||this.unidentifiedHandles.get(row)!==record)throw Error('Unidentified record unavailable');
  const next=[...this.source];next.splice(index,1);this.source=next;this.unidentifiedHandles.delete(row);this.unidentifiedByUid.delete(uid);return this.performRead('mutation')
 }
 private nativeModelByUid(uid:string):NativeModelHandle<T>|undefined{
  this.check();if(typeof uid!=='string'||!this.currentLookupRows())return undefined;this.refreshLookupIndex();
  const row=this.unidentifiedByUid.get(uid);return row?this.unidentifiedHandles.get(row):this.getByUid(uid,{model:true})
 }
 private nativeModelIndex(record:NativeModelHandle<T>):number{
  this.check();if(!record||typeof record!=='object'||!this.currentLookupRows())return -1;
  const owner=recordHandleOwners.get(record);if(owner)return this.indexOf(record as RecordHandle<T>);
  // Do not read properties from an untrusted object: membership must be exact.
  this.refreshLookupIndex();const uid=this.unidentifiedUidByHandle.get(record),row=uid===undefined?undefined:this.unidentifiedByUid.get(uid);return row&&this.unidentifiedHandles.get(row)===record?this.lookupNoId.get(row)??-1:-1
 }
 private nativeModelCollection(view:boolean):NativeModelHandle<T>[]|NativeModelGroup<T>[]{
  this.check();if(this.remote&&!this.state.settled||view&&!this.state.settled)throw Error('Data page not settled');
  const source=this.currentLookupRows();if(!source)throw Error('Data page not settled');this.refreshLookupIndex();
  const rows=(records:readonly T[])=>records.map(row=>{const id=this.id(row),handle=id===undefined?this.unidentifiedRecord(row):this.lookupEntry(id,true)?this.record(id):undefined;if(!handle)throw Error('Model collection requires unique record membership');return handle});
  const groups=view?this.state.groups:this.remote&&this.serverOperations.serverGrouping&&this.q.group.length?(this.completeGroups??this.state.groups):undefined;
  if(groups){
   const visible=view?new Set(this.state.data):undefined;
   const visit=(nodes:readonly GroupResult<T>[]):NativeModelGroup<T>[]=>nodes.flatMap(g=>{
    const items=g.hasSubgroups?visit(g.items as GroupResult<T>[]):rows((g.items as T[]).filter(row=>!visible||visible.has(row)));
    return items.length?[{field:g.field,value:clone(g.value),count:g.count,hasSubgroups:g.hasSubgroups,items,...(g.aggregates!==undefined?{aggregates:clone(g.aggregates)}:{})}]:[]
   });return visit(groups)
  }
  return rows(view?this.state.data:source)
 }
 private useModelLookup(options:DataRecordLookupOptions|undefined){return recordModelRequested(options)}
 private currentLookupRows():readonly T[]|undefined{return this.remote?(this.state.settled?(this.completeRows??this.state.data):undefined):this.source}
 private lookupEntry(id:RowId,strict=false):LookupEntry<T>|undefined{
  if(!this.currentLookupRows()||typeof id!=='string'&&!(typeof id==='number'&&Number.isFinite(id)))return undefined;
  this.refreshLookupIndex();if(strict&&this.lookupDuplicates.has(id))throw Error('Duplicate row identity');return this.lookupEntries!.get(id)
 }
 private indexSnapshot(row:T):T{
  const id=this.id(row),stamp=id===undefined?undefined:this.lookupEntry(id)?.stamp,copy=clone(row);
  indexSnapshots.set(copy,{owner:this.recordRefOwner,record:row,id,stamp});return copy
 }
 private allocateRecordUid():string{if(!this.uidPrefix){const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);this.uidPrefix='xv-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}return this.uidPrefix+'-'+(++this.uidSequence).toString(36)}
 /** Opaque runtime identity associated with a unique typed record ID. */
 uidFor(id:RowId):string|undefined{
  this.check();if(!this.lookupEntry(id))return undefined;
  let uid=this.uidById.get(id);if(uid===undefined){uid=this.allocateRecordUid();this.uidById.set(id,uid);this.idByUid.set(uid,id)}return uid
 }
 private lookupUidRow(uid:string):T|undefined{
  if(!this.idByUid.has(uid)||!this.currentLookupRows())return undefined;
  this.refreshLookupIndex();const id=this.idByUid.get(uid);return id===undefined?undefined:this.lookupEntries!.get(id)?.row
 }
 /** Detached record for an issued UID; verified source page or currently rendered remote virtual row, never a server request. */
 getByUid(uid:string):T|undefined;
 getByUid(uid:string,options:DataRecordLookupOptions):RecordHandle<T>|undefined;
 getByUid(uid:string,options?:DataRecordLookupOptions):T|RecordHandle<T>|undefined{
  this.check();const model=this.useModelLookup(options);if(typeof uid!=='string')return undefined;
  if(this.remote&&uid.startsWith('xvv-'))return model?undefined:lookupVirtualRecordUid<T>(this,uid);
  const row=this.lookupUidRow(uid);if(row===undefined)return undefined;
  if(!model)return this.indexSnapshot(row);const id=this.id(row);return id===undefined?undefined:this.record(id)
 }
 /** Resolve a detached projection to a current source-owned model only with exact membership proof.
  * Remote independent projections require the same authoritative revision and committed page row. */
 projectionModel(record:T,proof:ProjectedRecordProof={}):NativeModelHandle<T>|undefined{
  this.check();if(!recordObject(record)||!recordObject(proof)||Reflect.ownKeys(proof).some(k=>typeof k!=='string'||!['revision','index'].includes(k)||!Object.getOwnPropertyDescriptor(proof,k)||!('value'in Object.getOwnPropertyDescriptor(proof,k)!)))return undefined;
  if(proof.revision!==undefined&&(typeof proof.revision!=='string'||!proof.revision)||proof.index!==undefined&&(typeof proof.index!=='number'||!Number.isSafeInteger(proof.index)||proof.index<0))return undefined;
  if(this.remote&&(!this.onlineState||!this.state.settled||this.state.loading||this.state.error||!proof.revision||proof.revision!==this.state.revision))return undefined;
  let id:RowId|undefined;try{const value=ownPathValue(record,String(this.idField).split('.'));id=value.present&&(typeof value.value==='string'||typeof value.value==='number'&&Number.isFinite(value.value))?value.value:undefined}catch{return undefined}
  if(id!==undefined){
   const entry=this.lookupEntry(id);if(!entry||this.remote&&this.remoteDrafts.has(id)||!sameProjection(record,entry.row))return undefined;
   const model=this.record(id);return model?.available?model:undefined
  }
  // No remote ID cannot prove identity from an independent projection.
  if(this.remote||typeof proof.index!=='number')return undefined;
  const row=this.currentLookupRows()?.[proof.index];if(!row||!sameProjection(record,row))return undefined;
  const handle=this.at(proof.index,{model:true,unidentified:true});return handle?.available?handle:undefined
 }
 /** Explicit native record handle; existing detached getters are unchanged.
  * The issued UID prevents a stale handle from targeting a replacement row.
  */
 record(id:RowId):RecordHandle<T>|undefined{
  this.check();const uid=this.uidFor(id);if(uid===undefined)return undefined;
  const existing=this.recordHandles.get(uid);if(existing)return existing;
  const state=():RecordHandleState<T>=>{
   const base=this.disposed?undefined:this.lookupUidRow(uid),draft=base&&this.remote?this.remoteDrafts.get(id):undefined;
   const row=base?(draft?draft.row:base):null;
   const ops=base?this.batchLog.filter(op=>this.operationId(op)===id):[];
   const touched=new Set<string>();
   for(const op of ops)if(op.kind!=='delete')for(const key of Object.keys(op.kind==='create'?op.row:op.patch))if(!forbidden.has(key))touched.add(key);
   return {id,uid,available:row!==null,row:row===null?null:clone(row),dirty:ops.length>0,isNew:ops.some(op=>op.kind==='create'),touchedFields:[...touched],pendingCount:ops.length}
  };
  const current=()=>{const row=state().row;if(row===null)throw Error('Record handle unavailable or retired');return row};
  const patch=(values:Partial<T>)=>{current();if(!recordObject(values))throw Error('Invalid record patch');const keys=Object.keys(values);for(const key of keys){safeKey(key);if(key.includes('.')||key===this.idField)throw Error('Record handle writes require non-identity top-level fields')}if(!keys.length)return Promise.resolve(this.snapshot);return this.update(id,values)};
  const handle:RecordHandle<T>={
   id,uid,get available(){return state().available},get dirty(){return state().dirty},get touchedFields(){return state().touchedFields},
   snapshot:state,isNew:()=>state().isNew,get:(field:Path<T>)=>{safeKey(field);return getField(current(),field) as any},
   toJSON:current,set:(field,value)=>{safeKey(field);if(field.includes('.')||field===this.idField)throw Error('Record handle writes require non-identity top-level fields');return patch({[field]:value} as Partial<T>)},
   patch,cancel:()=>{current();return this.cancelChanges(id)},
   subscribe:listener=>{if(typeof listener!=='function')throw Error('Invalid record listener');this.check();const off=this.on('change',event=>listener(state(),event.action));try{listener(state(),'initial')}catch(e){this.listenerFailure(e)}return off}
  };
  recordHandleOwners.set(handle,{owner:this.recordRefOwner,id,uid});const frozen=Object.freeze(handle);this.recordHandles.set(uid,frozen);return frozen
 }
 private retireUid(id:RowId){
  const uid=this.uidById.get(id);if(uid!==undefined){this.idByUid.delete(uid);this.recordHandles.delete(uid)}
  this.uidById.delete(id);this.lookupEntries?.delete(id)
 }
 private clearUidIndex(){this.lookupEntries=undefined;this.lookupRows=undefined;this.lookupDuplicates.clear();this.lookupNoId=new WeakMap();this.duplicateNoId=new WeakSet();this.unidentifiedHandles=new WeakMap();this.unidentifiedByUid.clear();this.unidentifiedUidByHandle=new WeakMap();this.uidById.clear();this.idByUid.clear();this.recordHandles.clear()}
 /** Index only currently authorized/verified loaded rows. Rebuild once per
  * array identity; unchanged client filter/sort/page and staged remote view
  * do not rescan a stable collection. Retire at every committed scope boundary
  * even if nothing calls a getter on intermediate pages. */
 private reconcileLookup(){
  if(!this.lookupEntries)return;
  if(this.currentLookupRows())this.refreshLookupIndex();
  else if(this.state.error||!this.state.loading)this.clearUidIndex()
 }
 private refreshLookupIndex(){
  const rows=this.currentLookupRows();if(!rows||this.lookupEntries&&this.lookupRows===rows)return;
  const previous=this.lookupEntries,entries=new Map<RowId,LookupEntry<T>>(),duplicates=new Set<RowId>(),noId=new WeakMap<object,number>(),duplicateNoId=new WeakSet<object>();
  for(let index=0;index<rows.length;index++){
   const row=rows[index],id=this.id(row);
   if(id===undefined){if(noId.has(row))duplicateNoId.add(row);else noId.set(row,index);continue}
   if(entries.has(id)||duplicates.has(id)){duplicates.add(id);entries.delete(id);continue}
   entries.set(id,{row,index,stamp:previous?.get(id)?.stamp??++this.lookupSequence})
  }
  for(const id of this.uidById.keys())if(!entries.has(id))this.retireUid(id);
  this.lookupRows=rows;this.lookupEntries=entries;this.lookupDuplicates=duplicates;this.lookupNoId=noId;this.duplicateNoId=duplicateNoId;for(const [uid,row] of this.unidentifiedByUid)if(noId.get(row)===undefined||duplicateNoId.has(row)){this.unidentifiedByUid.delete(uid);this.unidentifiedHandles.delete(row)}
 }
 get(id:RowId):T|undefined;
 get(id:RowId,options:DataRecordLookupOptions):RecordHandle<T>|undefined;
 get(id:RowId,options?:DataRecordLookupOptions):T|RecordHandle<T>|undefined{
  this.check();const model=this.useModelLookup(options),entry=this.lookupEntry(id,true);
  return entry?model?this.record(id):this.indexSnapshot(entry.row):undefined
 }
 private referenceId(ref:DataRecordRef<T>):RowId|undefined{
  if(typeof ref==='string'||typeof ref==='number'&&Number.isFinite(ref))return ref;
  if(!recordObject(ref))return undefined;
  const handle=recordHandleOwners.get(ref);if(handle)return handle.owner===this.recordRefOwner&&this.lookupUidRow(handle.uid)!==undefined?handle.id:undefined;
  const snapshot=indexSnapshots.get(ref),id=this.id(ref as T);if(snapshot){
   if(snapshot.owner!==this.recordRefOwner||snapshot.id!==id)return undefined;
   if(id!==undefined){const entry=this.lookupEntry(id);if(snapshot.stamp===undefined){return this.currentLookupRows()&&this.lookupDuplicates.has(id)?id:undefined}if(entry?.stamp!==snapshot.stamp)return undefined}
  }
  return id;
 }
 indexOf(ref:DataRecordRef<T>):number{
  this.check();if(!this.currentLookupRows())return -1;
  const id=this.referenceId(ref);if(id===undefined){const snapshot=typeof ref==='object'&&ref!==null?indexSnapshots.get(ref):undefined;if(snapshot?.owner!==this.recordRefOwner||snapshot.id!==undefined||this.id(ref as T)!==undefined)return -1;this.refreshLookupIndex();return this.lookupNoId.get(snapshot.record)??-1}
  return this.lookupEntry(id,true)?.index??-1
 }
 private mutationRefId(ref:DataRecordRef<T>):RowId{this.check();const id=this.referenceId(ref);if(id===undefined)throw Error('Invalid or unavailable record reference');return id}
 view():T[]|GroupResult<T>[];
 view(options:DataRecordLookupOptions):RecordHandle<T>[]|RecordHandleGroup<T>[];
 view(options?:DataRecordLookupOptions):T[]|GroupResult<T>[]|RecordHandle<T>[]|RecordHandleGroup<T>[]{
  this.check();const model=this.useModelLookup(options);if(!this.state.settled)throw Error('Data page not settled');
  const groups=this.state.groups;if(!model)return groups?clone([...groups]):this.state.data.map(row=>this.indexSnapshot(row));
  if(!groups)return this.modelRows(this.state.data);
  const visit=(nodes:readonly GroupResult<T>[]):RecordHandleGroup<T>[]=>nodes.map(g=>({field:g.field,value:clone(g.value),count:g.count,...(g.aggregates!==undefined?{aggregates:clone(g.aggregates)}:{}),hasSubgroups:g.hasSubgroups,items:g.hasSubgroups?visit(g.items as GroupResult<T>[]):this.modelRows(g.items as T[])}));
  return visit(groups)
 }
 replace(rows:readonly T[]){this.check();if(this.automaticTask)throw Error('Automatic sync in progress');if(this.remote)throw new Error('replace is local-only');if(this.hasChanges())throw Error('Sync or cancel pending changes before replacing rows');if(!Array.isArray(rows))throw Error('Invalid replacement rows');const target=this.inPlaceSort?writableSortArray(rows):undefined;if(!target&&rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Invalid replacement rows');const refs=target&&this.model?[...target]:undefined,priorSource=this.source,priorRevision=this.revision,priorQuery=this.q;const next=this.model?this.model.rows(refs?clone(refs):rows):clone([...rows]);if(target){const projected=refs?schemaSortProjection(target,refs,next):undefined;if(this.disposed||this.source!==priorSource||this.revision!==priorRevision||this.q!==priorQuery)throw Error('DataSource changed during schema binding');if(effectiveSort(this.q).length)this.commitSortWriteback(this.q,target,next,projected);else{this.source=next;this.pendingSortWriteback=false;this.sortProjection=projected}this.sortTarget=target}else this.source=next;this.clearUidIndex();this.groupExpansion.clear();return this.performRead('replace')}
 id(row:T):RowId|undefined{const value=getField(row,this.idField);return typeof value==='string'||typeof value==='number'&&Number.isFinite(value)?value:undefined}
 hasTransportMutation(kind:TransportMutationKind){return !!this.transportMutators[kind]}
 getMutationState():TransportMutationState{this.check();return {...this.mutationState}}
 getLastMutationReceipt():VerifiedMutationReceipt|undefined{this.check();return this.lastMutationReceipt?clone(this.lastMutationReceipt):undefined}
 private remoteMutation(kind:TransportMutationKind,input:Partial<T>|RowId,patch?:Partial<T>,capture?:(receipt:TransportMutationReceipt)=>void):Promise<DataSnapshot<T>>{
  this.check();if(this.isPushRefreshing())throw Error('Wait for active push refresh before mutating');if(!this.onlineState||!this.state.settled||this.state.loading||this.state.error)throw Error('HTTP CRUD requires a settled online page');
  if(this.mutationState.phase!=='idle'||this.mutationTask)throw Error('Resolve previous HTTP mutation first');
  const prepare=this.transportMutators[kind];if(!prepare)throw Error('HTTP '+kind+' is not configured');
  let row:Partial<T>|null=null,previous:T|null=null,id:unknown;
  if(kind==='create'){if(!recordObject(input))throw Error('Invalid new record');
   if(this.generatedIdentityCreate){if(getField(input,this.idField)!=null)throw Error('Server-generated identity requires absent or null ID');row=this.model?this.model.createDraft(input as Partial<T>):clone(input as Partial<T>);delete (row as Record<string,unknown>)[this.idField];id=null}
   else{row=this.model?this.model.create(input as T):clone(input as T);id=this.id(row as T);if(stableMutationId(id)&&this.get(id))throw Error('Duplicate row identity')}}
  else{if(!stableMutationId(input))throw Error('Invalid row identity');id=input;previous=this.get(input)??null;if(!previous)throw Error('HTTP mutation requires a loaded unique record');if(kind==='update'){if(!recordObject(patch))throw Error('Invalid patch');row=this.model?this.model.update(previous,patch).row:{...previous,...clone(patch)};if(this.id(row as T)!==id)throw Error('Row identity cannot change')}}
  if(id!==null&&!stableMutationId(id)||id===null&&(kind!=='create'||!this.generatedIdentityCreate))throw Error('Missing stable row identity');
  const requestId=Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  this.mutationAttempt=prepare({requestId,kind,id:id as RowId|null,row,previous});if(id===null)this.mutationAttempt.knownIds=new Set(this.state.data.flatMap(row=>{const id=this.id(row);return id===undefined?[]:[id]}));return this.sendMutation(false,capture)
 }
 private sendMutation(retry:boolean,capture?:(receipt:TransportMutationReceipt)=>void):Promise<DataSnapshot<T>>{
  const attempt=this.mutationAttempt!;const {requestId,kind,id}=attempt.request,ctl=new AbortController();this.mutationController=ctl;
  this.mutationState={phase:'sending',requestId,kind,id};const task=Promise.resolve().then(async()=>{
   const token=this.startRequest('sync',this.query,ctl.signal);if(token.ended){this.mutationState=retry?{phase:'uncertain',requestId,kind,id}:{phase:'idle'};if(!retry)this.mutationAttempt=undefined;this.emit('sync');throw Error('HTTP mutation canceled before sending')}
   let receipt:TransportMutationReceipt;try{token.sent=true;receipt=await attempt.send(ctl.signal);if(this.disposed||ctl.signal.aborted)throw Error('HTTP mutation outcome not confirmed');
    if(id===null&&receipt.status==='committed'){if(!stableMutationId(receipt.id)||attempt.knownIds?.has(receipt.id))throw Error('Invalid or duplicate generated identity');const assigned={...attempt.request.row,[this.idField]:receipt.id} as T;const validated=this.model?this.model.create(assigned):assigned;if(this.id(validated)!==receipt.id)throw Error('Generated ID type does not match schema')}}
   catch(error){this.mutationState={phase:'uncertain',requestId,kind,id,message:'Unverified receipt; retry exact request only'};if(!this.disposed){this.revision++;this.request?.abort();this.request=undefined;this.set({data:[],total:0,groups:undefined,aggregates:undefined,revision:undefined,settled:false,loading:false,error:Error('HTTP mutation outcome uncertain')},'sync')}this.endRequest(token,'uncertain',Error('HTTP mutation outcome uncertain'));throw Error('HTTP mutation outcome uncertain. Retry the same request.')}
   this.lastMutationReceipt={...receipt,kind};
   if(receipt.status!=='committed'){const err=Error(receipt.status==='conflict'?'Server reported a conflict':'Server rejected the mutation');this.mutationState={phase:receipt.status,requestId,kind,id,message:err.message};this.revision++;this.request?.abort();this.request=undefined;this.set({data:[],total:0,groups:undefined,aggregates:undefined,revision:undefined,settled:false,loading:false,error:err},'sync');this.endRequest(token,receipt.status,err);throw err}
   // Receipt is final, even if subsequent read fails. Never resend a confirmed mutation.
   this.mutationAttempt=undefined;this.mutationState={phase:'idle'};if(kind==='destroy'&&stableMutationId(id))this.retireUid(id);
   this.endRequest(token,'success');this.fire('sync',{remote:true,operations:1,requestId});if(this.disposed)throw Error('DataSource disposed after verified commit');return this.performRead('sync',undefined,capture?{capture:()=>capture(receipt)}:undefined);
  });this.mutationTask=task;this.emit('sync');void task.finally(()=>{if(this.mutationTask===task){this.mutationTask=undefined;this.mutationController=undefined;if(!this.disposed)this.emit('sync')}}).catch(()=>{});return task
 }
 retryMutation():Promise<DataSnapshot<T>>{this.check();if(!this.onlineState||this.mutationState.phase!=='uncertain'||!this.mutationAttempt||this.mutationTask)throw Error('No uncertain HTTP mutation available to retry');return this.sendMutation(true)}
 dismissMutation():void{this.check();if(this.mutationTask||!['conflict','rejected'].includes(this.mutationState.phase))throw Error('Only definitively rejected HTTP mutation can be dismissed');this.mutationState={phase:'idle'};this.mutationAttempt=undefined;this.emit('sync')}
 /** Apply all operations or none. Batch mode keeps an isolated rollback baseline. */
 applyBatch(operations:readonly BatchOperation<T>[]):Promise<DataSnapshot<T>>{
   this.check();if(this.isPushRefreshing())throw Error('Wait for active push refresh before mutating');if(!this.onlineState){if(this.offlineEdits)return this.stageOffline(operations);throw Error('Offline cache is read-only')}if(this.journal)throw Error('Resolve offline changes before editing');if(this.remote&&!this.remoteBatchEnabled)throw Error('applyBatch is local-only; remote writes require an atomic server contract');if(this.autoSync){if(!Array.isArray(operations)||operations.length>10000)throw RangeError('Too many batch operations');const copy=clone([...operations]);if(!copy.length)return Promise.resolve(this.snapshot);return this.autoMutation(()=>this.remote?this.stageRemote(copy):this.applyLocal(copy,true,'mutation'))}return this.remoteBatchEnabled?this.stageRemote(operations):this.applyLocal(operations,true,'mutation')
 }
 private applyLocal(operations:readonly BatchOperation<T>[],track:boolean,action:DataSourceChangeAction):Promise<DataSnapshot<T>>{
   if(!Array.isArray(operations)||operations.length>10000||this.batchLog.length+operations.length>10000)throw RangeError('Too many batch operations');
   if(!operations.length)return Promise.resolve(this.snapshot);
   const ops=clone([...operations]),next:(T|undefined)[]=[...this.source],indices=new Map<RowId,number[]>();
   next.forEach((row,i)=>{const id=row&&this.id(row);if(id!==undefined)(indices.get(id)??(indices.set(id,[]),indices.get(id)!)).push(i)});
   const unique=(id:RowId)=>{const positions=indices.get(id)??[];if(positions.length!==1)throw Error(positions.length?'Duplicate row identity':'Row not found');return positions[0]};
   const record=(row:unknown):row is T=>!!row&&typeof row==='object'&&!Array.isArray(row);
   for(const op of ops){
     if(!op||typeof op!=='object')throw Error('Invalid batch operation');
     if(op.kind==='create'){
       if(!record(op.row))throw Error('Invalid row');if(this.model){const originalId=this.id(op.row);op.row=this.model.create(op.row);if(!track&&this.id(op.row)!==originalId)throw Error('Push identity must already be normalized')}const id=this.id(op.row);if(id===undefined)throw Error('Missing row identity');if(indices.has(id))throw Error('Duplicate row identity');indices.set(id,[next.length]);next.push(op.row);
     }else if(op.kind==='update'){
       const index=unique(op.id);if(!record(op.patch))throw Error('Invalid patch');
       const normalized=this.model?.update(next[index]!,op.patch,!track);if(normalized)op.patch=normalized.patch;const row=normalized?.row??{...next[index]!,...op.patch};if(this.id(row)!==op.id)throw Error('Row identity cannot change');next[index]=row;
     }else if(op.kind==='delete'){
       const index=unique(op.id);next[index]=undefined;indices.delete(op.id);
     }else throw Error('Invalid batch operation');
   }
   if(track&&this.batchEnabled){this.batchBaseline??=[...this.source];this.batchLog.push(...ops)}
   for(const op of ops)if(op.kind==='delete')this.retireUid(op.id);this.source=next.filter((row):row is T=>row!==undefined);return this.performRead(action);
 }
 add(row:Partial<T>):Promise<DataSnapshot<T>>;
 add(row:Partial<T>,options:DataRecordLookupOptions):Promise<RecordHandle<T>|undefined>;
 add(row:Partial<T>,options?:DataRecordLookupOptions){return options===undefined?this.insert(row):this.insert(row,options)}
 insert(row:Partial<T>):Promise<DataSnapshot<T>>;
 insert(row:Partial<T>,options:DataRecordLookupOptions):Promise<RecordHandle<T>|undefined>;
 insert(index:number,row:T):Promise<DataSnapshot<T>>;
 insert(index:number,row:T,options:DataRecordLookupOptions):Promise<RecordHandle<T>|undefined>;
 insert(rowOrIndex:Partial<T>|number,rowOrOptions?:T|DataRecordLookupOptions,options?:DataRecordLookupOptions):Promise<DataSnapshot<T>|RecordHandle<T>|undefined>{
  const model=this.useModelLookup(typeof rowOrIndex==='number'?options:rowOrOptions as DataRecordLookupOptions|undefined);
  if(model){
   this.check();if(this.remote)throw Error('Model-returning insert requires local source');
   if(this.isPushRefreshing()||!this.onlineState||this.journal)throw Error('Model insert requires an online settled local source');
   // Capture the exact created UID before publishing change events. If a
   // subscriber removes/recreates the same ID, never return its replacement.
   let created:RecordHandle<T>|undefined;
   const input=clone((typeof rowOrIndex==='number'?rowOrOptions:rowOrIndex) as T);
   const stage=()=>this.insertLocal(typeof rowOrIndex==='number'?rowOrIndex:this.source.length,input,true,'mutation',id=>{created=this.record(id)});
   return (this.autoSync?this.autoMutation(stage):stage()).then(snapshot=>!this.disposed&&snapshot.settled&&created?.available?created:undefined)
  }
  if(typeof rowOrIndex!=='number')return this.transportMutationEnabled?this.remoteMutation('create',rowOrIndex):this.applyBatch([{kind:'create',row:rowOrIndex as T}]);
  this.check();if(this.remote)throw Error('Indexed insert is local-only');if(this.autoSync){const copy=clone(rowOrOptions as T);return this.autoMutation(()=>this.insertLocal(rowOrIndex,copy,true,'mutation'))}return this.insertLocal(rowOrIndex,rowOrOptions as T,true,'mutation')
 }
 private insertLocal(index:number,row:T,track:boolean,action:DataSourceChangeAction,onInserted?:(id:RowId)=>void){if(!Number.isSafeInteger(index)||index<0||index>this.source.length||!row||typeof row!=='object'||Array.isArray(row))throw Error('Invalid indexed insert');const copy=this.model?this.model.create(row):clone(row),id=this.id(copy);if(!track&&id!==this.id(row))throw Error('Push identity must already be normalized');if(id===undefined||this.source.some(r=>this.id(r)===id))throw Error('Duplicate or missing row identity');if(track&&this.batchEnabled){if(this.batchLog.length>=10000)throw Error('Too many batch operations');this.batchBaseline??=[...this.source];this.batchLog.push({kind:'create',row:copy})}const next=[...this.source];next.splice(index,0,copy);this.source=next;onInserted?.(id);return this.performRead(action)}

 update(id:RowId,patch:Partial<T>){return this.transportMutationEnabled?this.remoteMutation('update',id,patch):this.applyBatch([{kind:'update',id,patch}])}
 remove(ref:DataRecordRef<T>){const id=this.mutationRefId(ref);return this.transportMutationEnabled?this.remoteMutation('destroy',id):this.applyBatch([{kind:'delete',id}])}
 private planningPush=false;
 private pendingPushEvents:{event:DataSourcePushEvent<T>;phase:'pending'|'committed'|'failed'}[]=[];
 private deliveringPush=false;
 private pushGuard(proof?:PushRevision):PushRevision|undefined{
  this.check();if(this.planningPush)throw Error('Push validation already in progress');if(this.automaticTask)throw Error('Automatic sync in progress');if(this.hasChanges())throw Error('Cannot push while local batch has pending changes');
  if(!this.remote){if(proof!==undefined)throw Error('Push revision requires a complete remote source');return undefined}
  if(proof===undefined||this.clientReadLimit===undefined||Object.values(this.serverOperations).some(Boolean)||!this.completeRows||!this.completeWireKey||this.completeWireKey!==completeDescriptorKey(this.completeWire(this.q)))throw Error('Push changes require local source or complete all-client remote source with revision; otherwise remote must refresh authoritative data');
  if(!recordObject(proof)||Object.getPrototypeOf(proof)!==Object.prototype&&Object.getPrototypeOf(proof)!==null||Reflect.ownKeys(proof).length!==2)throw Error('Invalid push revision');
  const read=(key:string)=>{const d=Object.getOwnPropertyDescriptor(proof,key);if(!d||!d.enumerable||!('value' in d)||typeof d.value!=='string'||!d.value.length||d.value.length>256)throw Error('Invalid push revision');return d.value as string};
  const baseRevision=read('baseRevision'),revision=read('revision');
  if(this.pushController&&!this.pushController.canApplyRevision()||!this.onlineState||this.pendingRead||this.activeRequests.size||this.state.loading||!this.state.settled||this.state.error||this.state.offline||this.completeRevision!==baseRevision||this.state.revision!==baseRevision||revision===baseRevision||this.completePushRevisions.has(revision))throw Error('Push revision does not match a settled current complete collection; refresh authoritative data');
  return {baseRevision,revision}
 }
 private drainPushEvents(){if(this.deliveringPush)return;this.deliveringPush=true;try{while(this.pendingPushEvents.length&&this.pendingPushEvents[0].phase!=='pending'){const entry=this.pendingPushEvents.shift()!;if(entry.phase==='committed'&&!this.disposed)this.fire('push',entry.event)}}finally{this.deliveringPush=false}}
 /** Build and validate a complete local or revision-verified remote push before making it observable. */
 private commitPush(kind:DataSourcePushEvent<T>['kind'],plan:(source:readonly T[])=>{next:T[];items:T[];ids:RowId[]}|undefined,proof?:PushRevision):Promise<DataSnapshot<T>>{
  const verified=this.pushGuard(proof),source=verified?this.completeRows!:this.source,revision=this.revision,query=this.q,priorState=this.state;let change:ReturnType<typeof plan>,entry:typeof this.pendingPushEvents[number]|undefined;
  this.planningPush=true;try{
   change=plan(source);
   if(change){const payload=clone({kind,type:kind==='insert'?'create':kind,ids:change.ids,items:change.items,...(verified?{revision:verified}:{})});entry={event:{...payload,sender:this},phase:'pending'}}
   if(this.disposed||(verified?this.completeRows!==source||this.state!==priorState||this.completeRevision!==verified.baseRevision||!this.onlineState||!!this.pendingRead||!!this.activeRequests.size:this.source!==source)||this.revision!==revision||this.q!==query||this.hasChanges()||this.automaticTask)throw Error('DataSource changed during push validation');
  }finally{this.planningPush=false}
  if(!change||!entry)return Promise.resolve(this.snapshot);
  if(verified){
   if(change.next.length>this.clientReadLimit!)throw Error('Push exceeds clientReadLimit; refresh authoritative data');
   // All operations are local over the verified complete collection. Stage logical
   // group projection on a detached expansion map so failed projection is atomic.
   const tree=this.groupTree,expansion=this.groupExpansion;let nextQuery=query,result:ReturnType<DataSource<T>['completeResult']>;
   this.groupExpansion=new Map(expansion);
   try{result=this.completeResult(change.next,nextQuery,verified.revision);if(nextQuery.offset>0&&nextQuery.offset>=result.total){nextQuery={...nextQuery,offset:result.total?Math.floor((result.total-1)/nextQuery.take)*nextQuery.take:0};result=this.completeResult(change.next,nextQuery,verified.revision)}}catch(error){this.groupTree=tree;this.groupExpansion=expansion;throw error}
   if(kind==='destroy')for(const id of change.ids)this.retireUid(id);
   this.completeRows=change.next;this.completeRevision=verified.revision;this.completePushRevisions.add(verified.baseRevision);this.completePushRevisions.add(verified.revision);while(this.completePushRevisions.size>256)this.completePushRevisions.delete(this.completePushRevisions.values().next().value!);this.q=nextQuery;this.revision++;
   this.pendingPushEvents.push(entry);this.set({...result,loading:false,settled:true,error:null},'push');entry.phase='committed';this.drainPushEvents();return Promise.resolve(this.snapshot)
  }
  if(kind==='destroy')for(const id of change.ids)this.retireUid(id);
  this.source=change.next;this.pendingPushEvents.push(entry);
  // The read commits before observers receive the push. Queue order also survives a
  // synchronous nested push from a change listener, and event items are captured now.
  return this.performRead('push').then(result=>{entry.phase='committed';this.drainPushEvents();return result},error=>{entry.phase='failed';this.drainPushEvents();throw error});
 }
 private applyRemoteDelta(input:DataPushDelta<T>):boolean{
  if(!recordObject(input))throw Error('Invalid push delta');const data:Record<string,unknown>=Object.create(null);
  for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key)!;if(typeof key!=='string'||!d.enumerable||!('value' in d))throw Error('Invalid push delta');data[key]=d.value}
  const kind=data.kind,keys=kind==='create'?['rows']:kind==='update'?['rows','upsert']:kind==='destroy'?['refs']:kind==='insert'?['rows','index']:kind==='move'?['refs','index']:undefined;
  if(!keys||Object.keys(data).some(k=>!['kind','revision',...keys].includes(k))||!own(data,'revision')||keys.some(k=>k!=='upsert'&&!own(data,k)))throw Error('Invalid push delta');
  const proof=data.revision as PushRevision,rows=data.rows as T|readonly T[],refs=data.refs as DataRecordRef<T>|readonly DataRecordRef<T>[];
  // The caller-attested scope is checked by commitPush before inspecting the records.
  // Remote direct commits are synchronous; methods return an already-resolved snapshot.
  const verified=this.pushGuard(proof);if(!verified)throw Error('Remote delta requires revision');
  if(kind==='create')void this.pushCreate(rows,proof);else if(kind==='update')void this.pushUpdate(rows,{revision:proof,upsert:data.upsert===undefined?true:data.upsert as boolean});else if(kind==='destroy')void this.pushDestroy(refs,proof);else if(kind==='insert')void this.pushInsert(data.index as number,rows,proof);else void this.pushMoveAt(data.index as number,refs,proof);
  return !this.disposed&&this.state.settled&&this.state.revision===verified.revision
 }
 private pushIndex(source:readonly T[]){const indices=new Map<RowId,number[]>();source.forEach((row,i)=>{const id=this.id(row);if(id!==undefined)(indices.get(id)??(indices.set(id,[]),indices.get(id)!)).push(i)});return indices}
 private pushRecords(rows:T|readonly T[]):T[]{const list=Array.isArray(rows)?rows:[rows as T];if(list.length>10000)throw RangeError('Too many push records');const copy=clone([...list]);if(copy.some(r=>!recordObject(r)))throw Error('Invalid push row');return copy}
 private pushIds(rows:readonly T[]):RowId[]{const ids=rows.map(row=>this.id(row));if(ids.some(id=>id===undefined)||new Set(ids).size!==ids.length)throw Error('Invalid or duplicate push row identities');return ids as RowId[]}
 private createPushRow(row:T,id:RowId){const copy=this.model?this.model.create(row):row;if(this.id(copy)!==id)throw Error('Push identity must already be normalized');return copy}
 private pushRows(kind:'create'|'update',rows:T|readonly T[],options?:PushUpdateOptions,proof?:PushRevision){
  if(options!==undefined&&(!recordObject(options)||Object.getPrototypeOf(options)!==Object.prototype&&Object.getPrototypeOf(options)!==null||Reflect.ownKeys(options).some(k=>k!=='upsert'&&k!=='revision'||!('value' in Object.getOwnPropertyDescriptor(options,k)!))||options.upsert!==undefined&&typeof options.upsert!=='boolean'))throw Error('Invalid push update options');const upsert=options?.upsert===true;
  return this.commitPush(kind,source=>{
   const list=this.pushRecords(rows),ids=this.pushIds(list);if(!list.length)return;const indices=this.pushIndex(source),next=[...source],items:T[]=[];
   list.forEach((row,i)=>{const id=ids[i],positions=indices.get(id)??[];let normalized:T;
    if(kind==='create'||!positions.length&&upsert){if(positions.length)throw Error('Duplicate row identity');normalized=this.createPushRow(row,id);next.push(normalized)}
    else{if(positions.length!==1)throw Error(positions.length?'Duplicate row identity':'Row not found');const index=positions[0];normalized=this.model?.update(next[index],row,true).row??{...next[index],...row};if(this.id(normalized)!==id)throw Error('Row identity cannot change');next[index]=normalized}
    items.push(normalized)
   });return {next,ids,items}
  },options&&own(options,'revision')?(options as PushUpdateOptions).revision:proof)
 }
 pushCreate(rows:T|readonly T[],revision?:PushRevision){return this.pushRows('create',rows,undefined,revision)}
 pushUpdate(rows:Partial<T>|readonly Partial<T>[],options?:PushUpdateOptions){return this.pushRows('update',rows as T|readonly T[],options)}
 private pushRefs(refs:DataRecordRef<T>|readonly DataRecordRef<T>[],source:readonly T[]){const raw=Array.isArray(refs)?refs:[refs as DataRecordRef<T>];if(raw.length>10000)throw RangeError('Too many push records');const ids=[...raw].map(ref=>this.mutationRefId(ref));if(new Set(ids).size!==ids.length)throw Error('Duplicate push IDs');const indices=this.pushIndex(source),positions=ids.map(id=>{const found=indices.get(id)??[];if(found.length!==1)throw Error(found.length?'Duplicate row identity':'Row not found');return found[0]});return {ids,positions,items:positions.map(index=>source[index])}}
 pushDestroy(refs:DataRecordRef<T>|readonly DataRecordRef<T>[],revision?:PushRevision){return this.commitPush('destroy',source=>{const {ids,positions,items}=this.pushRefs(refs,source);if(!ids.length)return;const removed=new Set(positions);return {next:source.filter((_,i)=>!removed.has(i)),ids,items}},revision)}
 pushInsert(index:number,rows:T|readonly T[],revision?:PushRevision){return this.commitPush('insert',source=>{if(!Number.isSafeInteger(index)||index<0||index>source.length)throw Error('Invalid indexed insert');const list=this.pushRecords(rows),ids=this.pushIds(list);if(!ids.length)return;const indices=this.pushIndex(source),items=list.map((row,i)=>{const id=ids[i];if(indices.has(id))throw Error('Duplicate row identity');return this.createPushRow(row,id)});return {next:[...source.slice(0,index),...items,...source.slice(index)],ids,items}},revision)}
 /** Legacy numeric/numeric is (ID,index); use [ID] or pushMoveAt for index-first. */
 pushMove(ref:DataRecordRef<T>|readonly DataRecordRef<T>[],index:number,revision?:PushRevision):Promise<DataSnapshot<T>>;
 pushMove(index:number,refs:Exclude<DataRecordRef<T>,number>|readonly DataRecordRef<T>[],revision?:PushRevision):Promise<DataSnapshot<T>>;
 pushMove(first:DataRecordRef<T>|readonly DataRecordRef<T>[],second:DataRecordRef<T>|readonly DataRecordRef<T>[],revision?:PushRevision){return typeof second==='number'?this.pushMoveAt(second,first,revision):typeof first==='number'?this.pushMoveAt(first,second,revision):(()=>{throw Error('Invalid push move arguments')})()}
 /** Index is the final zero-based insertion position after removing the moved records. */
 pushMoveAt(index:number,refs:DataRecordRef<T>|readonly DataRecordRef<T>[],revision?:PushRevision){return this.commitPush('move',source=>{const {ids,positions,items}=this.pushRefs(refs,source);if(!Number.isSafeInteger(index)||index<0||index>source.length-positions.length)throw Error('Invalid push move');if(!ids.length)return;const removed=new Set(positions),rest=source.filter((_,i)=>!removed.has(i)),next=[...rest.slice(0,index),...items,...rest.slice(index)];if(next.every((row,i)=>row===source[i]))return;return {next,ids,items}},revision)}
 private operationId(op:BatchOperation<T>):RowId|undefined{return op.kind==='create'?this.id(op.row):op.id}
 hasChanges(id?:RowId):boolean{return id===undefined?this.batchLog.length>0:this.batchLog.some(op=>this.operationId(op)===id)}
 pendingCount(id?:RowId):number{return id===undefined?this.batchLog.length:this.batchLog.filter(op=>this.operationId(op)===id).length}
 getChanges():BatchOperation<T>[]{return clone(this.batchLog)}
 getDirtyIds():RowId[]{return [...new Set(this.batchLog.map(op=>this.operationId(op)!))]}
 /** Stage complete remote operations without altering committed pages, counts or aggregates. */
 private stageRemote(operations:readonly BatchOperation<T>[]):Promise<DataSnapshot<T>>{
   if(this.syncing||!['idle','staged'].includes(this.batchState.phase))throw Error('Pending batch is locked; retry or cancel a definitive rejection');
   if(!Array.isArray(operations)||operations.length>10000||this.batchLog.length+operations.length>10000)throw RangeError('Too many batch operations');
   if(!operations.length)return Promise.resolve(this.snapshot);
   const rev=this.state.revision;if(!this.state.settled||!rev)throw Error('Load a verified server page before staging');
   const base=this.batchState.baseRevision??rev;if(rev!==base)throw Error('Server changed after staging; sync or cancel the existing batch first');
   const {ops,drafts}=this.buildRemoteDrafts(operations,this.state.data,this.remoteDrafts);this.remoteDrafts=drafts;this.batchLog.push(...ops);this.batchState={phase:'staged',baseRevision:base};this.emit();return Promise.resolve(this.snapshot);
 }
 private buildRemoteDrafts(operations:readonly BatchOperation<T>[],rows:readonly T[],priorDrafts:Map<RowId,BatchDraft<T>>,normalize=true){
   const ops=clone([...operations]),drafts=new Map(priorDrafts),loaded=new Map(rows.map(r=>[this.id(r)!,r]));
   const record=(row:unknown):row is T=>!!row&&typeof row==='object'&&!Array.isArray(row);
   for(const op of ops){
     if(!op||typeof op!=='object')throw Error('Invalid batch operation');
     if(op.kind==='create'){
       if(!record(op.row))throw Error('Invalid row');if(normalize&&this.model)op.row=this.model.create(op.row);const id=this.id(op.row);if(id===undefined)throw Error('Missing row identity');
       if(drafts.has(id)||loaded.has(id))throw Error('Duplicate row identity');drafts.set(id,{kind:'create',row:op.row});
     }else if(op.kind==='update'||op.kind==='delete'){
       const prior=drafts.get(op.id),current=prior?prior.row:loaded.get(op.id);if(!current)throw Error('Row not loaded or already deleted');
       if(op.kind==='delete'){drafts.set(op.id,{kind:'delete',row:null});continue}
       if(!record(op.patch))throw Error('Invalid patch');const normalized=normalize?this.model?.update(current,op.patch):undefined;if(normalized)op.patch=normalized.patch;const row=normalized?.row??{...current,...op.patch};if(this.id(row)!==op.id)throw Error('Row identity cannot change');
       drafts.set(op.id,{kind:prior?.kind==='create'?'create':'update',row});
     }else throw Error('Invalid batch operation');
   }
   return {ops,drafts};
 }
 getBatchState():RemoteBatchState{return {...this.batchState}}
 getDraft(id:RowId):BatchDraft<T>|undefined{const value=this.remoteDrafts.get(id);return value&&clone(value)}
 /** Frozen payload retained across ambiguous failures. Caller can persist/recover it explicitly. */
 getPendingTransaction():RemoteBatchRequest<T>|undefined{return this.remoteAttempt&&clone(this.remoteAttempt)}
 /** Restore an explicitly persisted uncertain request; never send automatically or create new ID. */
 recoverRemoteTransaction(request:RemoteBatchRequest<T>):void{
   this.check();if(this.isPushRefreshing())throw Error('Wait for active push refresh before recovering transaction');if(!this.onlineState)throw Error('Offline cache is read-only');if(!this.remoteBatchEnabled||this.hasChanges()||this.syncing||this.automaticTask||this.batchState.phase!=='idle')throw Error('Recover only into an empty remote batch source');
   const attempt=clone(request);
   if(!attempt||typeof attempt.requestId!=='string'||!/^[a-f0-9]{32}$/.test(attempt.requestId)||typeof attempt.baseRevision!=='string'||!attempt.baseRevision||attempt.baseRevision.length>256||!Array.isArray(attempt.operations)||!attempt.operations.length||attempt.operations.length>10000)throw Error('Invalid pending transaction');
   const drafts=new Map<RowId,BatchDraft<T>>(),same=this.state.settled&&this.state.revision===attempt.baseRevision;
   const validId=(id:unknown):id is RowId=>typeof id==='string'||typeof id==='number'&&Number.isFinite(id);
   const record=(row:unknown):row is T=>!!row&&typeof row==='object'&&!Array.isArray(row);
   for(const op of attempt.operations){
     if(!op||typeof op!=='object')throw Error('Invalid pending operation');
     if(op.kind==='create'){
       if(!record(op.row))throw Error('Invalid pending create');const row=this.model?this.model.load(op.row):op.row;const id=this.id(row);if(id===undefined)throw Error('Missing row identity');drafts.set(id,{kind:'create',row:same?row:null});
     }else if(op.kind==='update'||op.kind==='delete'){
       if(!validId(op.id))throw Error('Invalid pending identity');const prior=drafts.get(op.id);
       if(op.kind==='delete'){drafts.set(op.id,{kind:'delete',row:null});continue}
       if(!record(op.patch))throw Error('Invalid pending patch');
       if(prior?.kind==='delete')throw Error('Invalid pending operation after deletion');const current=prior?.row??(same?this.get(op.id):undefined);const row=current?(this.model?.update(current,op.patch).row??{...current,...op.patch}):null;
       if(row&&this.id(row)!==op.id)throw Error('Row identity cannot change');
       drafts.set(op.id,{kind:prior?.kind==='create'?'create':'update',row});
     }else throw Error('Invalid pending operation');
   }
   this.remoteAttempt=attempt;this.remoteDrafts=drafts;this.batchLog=clone(attempt.operations);
   this.batchState={phase:'uncertain',baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:'Recovered transaction; retry to resolve its outcome'};this.emit('recover');
 }

 private clearRemoteBatch(){this.batchLog=[];this.remoteDrafts.clear();this.remoteAttempt=undefined;this.batchState={phase:'idle'}}
 /** Reserve one automatic transaction before staging, including reentrant change listeners.
  * No hidden retries, no new writes while an earlier draft remains unresolved.
  */
 private autoMutation(stage:()=>Promise<DataSnapshot<T>>):Promise<DataSnapshot<T>>{
  this.check();if(this.automaticTask||this.syncing)throw Error('Automatic sync in progress');
  if(this.hasChanges()||this.batchState.phase!=='idle')throw Error('Resolve pending changes before another automatic mutation');
  const task=Promise.resolve().then(async()=>{this.check();await stage();this.check();if(!this.hasChanges())throw Error('Automatic mutation was not staged');const result=await this.syncCore();if(this.hasChanges())throw Error('Automatic sync canceled; changes remain pending');return result}).finally(()=>{if(this.automaticTask===task){this.automaticTask=undefined;this.pushController?.wake()}});
  this.automaticTask=task;return task
 }
 /** One server call per atomic transaction; retries use the identical request ID and payload. */
 sync():Promise<DataSnapshot<T>>{this.check();if(this.journalBusy)throw Error('Offline journal write in progress');if(!this.onlineState){if(this.offlineEdits)return Promise.resolve(this.snapshot);throw Error('Offline cache is read-only')}return this.automaticTask??this.syncCore()}
 private syncCore():Promise<DataSnapshot<T>>{
   this.check();if(!this.remote){const operations=this.batchLog.length;this.batchBaseline=undefined;this.batchLog=[];return this.performRead('sync').then(result=>{if(operations)this.fire('sync',{remote:false,operations});return result})}
   if(!this.remoteBatchEnabled)throw Error('sync is local-only unless commitBatch is configured');
   if(this.syncing)return this.syncing;
   if(!this.hasChanges())return Promise.resolve(this.snapshot);
   if(['conflict','rejected'].includes(this.batchState.phase))throw Error('Batch definitively rejected; cancel, refresh and stage again');
   const priorState={...this.batchState},hadAttempt=!!this.remoteAttempt;if(!this.remoteAttempt){const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));const requestId=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');const candidate={requestId,baseRevision:this.batchState.baseRevision!,operations:clone(this.batchLog)};const next=this.journal?offlineDecode(offlineEncode(candidate)) as RemoteBatchRequest<T>:candidate;if(this.journal)this.journalOutcome('uncertain',next,'Attempt prepared for reconnect');this.remoteAttempt=next}else if(this.journal)this.journalOutcome('uncertain',this.remoteAttempt,'Retrying durable attempt')
   const attempt=this.remoteAttempt,ctl=new AbortController();this.syncController=ctl;
   this.batchState={phase:'syncing',baseRevision:attempt.baseRevision,requestId:attempt.requestId};
   // Defer provider invocation so concurrent sync() calls see the installed promise.
   const task=Promise.resolve().then(async()=>{
     const token=this.startRequest('sync',this.query,ctl.signal);if(token.ended){if(!ctl.signal.aborted&&!this.disposed){if(this.journal&&!hadAttempt){try{this.journalOutcome('staged');this.batchState=priorState;this.remoteAttempt=undefined}catch{this.batchState={phase:'uncertain',baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:'Journal could not reset; retry exact attempt'}}}else{this.batchState=priorState;if(!hadAttempt)this.remoteAttempt=undefined}this.emit('sync');return this.snapshot}throw Error('Commit outcome not confirmed')}
     let result:RemoteBatchResult;
     try{
       token.sent=true;result=await this.batchProvider!(clone(attempt),ctl.signal);
       if(!result||result.requestId!==attempt.requestId||!['committed','conflict','rejected'].includes(result.status)||typeof result.revision!=='string'||!result.revision||result.revision.length>256||result.message!==undefined&&typeof result.message!=='string'||result.status==='committed'&&result.revision===attempt.baseRevision)throw Error('Invalid batch receipt');
       if(ctl.signal.aborted||this.disposed)throw Error('Commit outcome not confirmed');
     }catch(error){
       this.batchState={phase:'uncertain',baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:error instanceof Error?error.message:String(error)};if(!this.disposed)this.emit('sync');this.endRequest(token,ctl.signal.aborted?'aborted':'uncertain',error instanceof Error?error:new Error(String(error)));throw Error('Batch outcome uncertain. Retry the same request; do not discard drafts.');
     }
     if(result.status!=='committed'){
       if(this.journal){try{this.journalOutcome(result.status,attempt,result.message)}catch(e){this.batchState={phase:'uncertain',baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:'Journal receipt persistence failed'};this.emit('sync');this.endRequest(token,'uncertain',e instanceof Error?e:Error(String(e)));throw Error('Journal receipt persistence failed. Retry exact request.')}}
       this.batchState={phase:result.status,baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:result.message??'Server rejected the batch'};this.emit('sync');const error=new Error(this.batchState.message);this.endRequest(token,result.status,error);throw error;
     }
     // Receipt confirmed before refreshing. A subsequent read failure does not restore committed drafts.
     if(this.journal){try{this.persistJournal(undefined)}catch(e){this.batchState={phase:'uncertain',baseRevision:attempt.baseRevision,requestId:attempt.requestId,message:'Receipt confirmed but journal clear failed; retry exact receipt'};this.emit('sync');this.endRequest(token,'uncertain',e instanceof Error?e:Error(String(e)));throw Error(this.batchState.message)}}this.clearRemoteBatch();this.endRequest(token,'success');this.fire('sync',{remote:true,operations:attempt.operations.length,requestId:attempt.requestId});return this.performRead('sync');
   }).finally(()=>{this.syncing=undefined;if(this.syncController===ctl)this.syncController=undefined;this.pushController?.wake()});
   this.syncing=task;this.emit('sync');return task;
 }
 /** Roll back all draft operations or only the operations for one typed stable ID.
  * Selective cancellation is available only before any remote submission.
  */
 cancelChanges(id?:RowId):Promise<DataSnapshot<T>>{
   this.check();if(this.journalBusy)throw Error('Offline journal write in progress');if(this.automaticTask)throw Error('Automatic sync in progress');
   if(id!==undefined)return this.cancelRecordChanges(id);
   if(this.remote){
     if(!this.remoteBatchEnabled)throw Error('cancelChanges is local-only unless commitBatch is configured');
     if(this.syncing||this.batchState.phase==='uncertain')throw Error('Cannot discard an unconfirmed transaction; retry first');
     if(this.journal)this.persistJournal(undefined);this.clearRemoteBatch();this.emit('cancel');return this.performRead('cancel');
   }
   if(this.batchBaseline){
     // A rolled-back creation cannot become a handle for the restored baseline row,
     // even if a delete followed by create reused the same typed identity.
     for(const op of this.batchLog)if(op.kind==='create'){const key=this.id(op.row);if(key!==undefined)this.retireUid(key)}
     this.source=this.batchBaseline;
   }
   this.batchBaseline=undefined;this.batchLog=[];return this.performRead('cancel');
 }
 private cancelRecordChanges(id:RowId):Promise<DataSnapshot<T>>{
   if(!(typeof id==='string'||typeof id==='number'&&Number.isFinite(id)))throw Error('Invalid row identity');
   if(!this.batchEnabled)throw Error('Selective cancellation requires batch editing');
   if(this.remote&&(this.syncing||this.remoteAttempt||!['idle','staged'].includes(this.batchState.phase)))throw Error('Cannot partially discard a submitted or unconfirmed transaction');
   if(!this.hasChanges(id))return Promise.resolve(this.snapshot);
   const remaining=this.batchLog.filter(op=>this.operationId(op)!==id);
   if(this.remote){
     const drafts=new Map(this.remoteDrafts);drafts.delete(id);
     if(this.journal){if(this.journal.phase!=='staged')throw Error('Cannot partially discard a submitted offline journal');return this.acceptOfflineDraft(this.journal.page,remaining,drafts)}
     if(!remaining.length)this.clearRemoteBatch();else{this.remoteDrafts=drafts;this.batchLog=remaining}
     this.emit('cancel');return Promise.resolve(this.snapshot)
   }
   const baseline=this.batchBaseline;if(!baseline)throw Error('Missing rollback baseline');
   const index=baseline.findIndex(row=>this.id(row)===id),currentIndex=this.source.findIndex(row=>this.id(row)===id);
   const deleted=this.batchLog.some(op=>op.kind==='delete'&&op.id===id);
   const next=[...this.source];
   if(index<0){if(currentIndex>=0)next.splice(currentIndex,1);this.retireUid(id)}
   else if(currentIndex>=0&&!deleted){next[currentIndex]=baseline[index]}
   else{
     if(currentIndex>=0)next.splice(currentIndex,1);
     // Restore a deleted baseline row between its nearest surviving baseline
     // neighbours, without reordering any unaffected (including inserted) rows.
     const positions=new Map<RowId,number>();next.forEach((row,i)=>{const key=this.id(row);if(key!==undefined&&!positions.has(key))positions.set(key,i)});
     let position=-1;
     for(let i=index+1;i<baseline.length;i++){const neighbour=this.id(baseline[i]);if(neighbour===undefined)continue;position=positions.get(neighbour)??-1;if(position>=0)break}
     if(position<0){for(let i=index-1;i>=0;i--){const neighbour=this.id(baseline[i]);if(neighbour===undefined)continue;const at=positions.get(neighbour)??-1;if(at>=0){position=at+1;break}}}
     next.splice(position<0?Math.min(index,next.length):position,0,baseline[index]);this.retireUid(id)
   }
   this.source=remaining.length?next:baseline;this.batchLog=remaining;
   if(!remaining.length)this.batchBaseline=undefined;
   return this.performRead('cancel')
 }
 dispose(){if(this.disposed)return;this.completeRows=undefined;this.completeRevision=undefined;this.completePushRevisions.clear();this.completeWireKey=undefined;this.completeAggregates=undefined;this.completeGroups=undefined;this.clearUidIndex();this.offlineMemory=undefined;this.groupTree=[];this.groupExpansion.clear();this.sortTarget=undefined;this.sortProjection=undefined;this.pendingSortWriteback=false;this.disposed=true;this.pushController?.dispose();this.revision++;this.request?.abort();this.syncController?.abort();this.mutationController?.abort();for(const token of [...this.activeRequests.values()]){token.cancelTransport?.();this.endRequest(token,'aborted')}this.listeners.clear();this.eventListeners.clear()}
}
export function createDataSource<T extends object>(opts:DataSourceOptions<T>={}):DataSource<T>{return new DataSource(opts)}
/** Stable, bounded page cache for scroll windows. Epoch cancellation rejects old query responses. */
export class WindowStore<T extends object>{
 readonly pageSize:number;readonly maxPages:number;private pages=new Map<number,T[]>();private pending=new Map<number,AbortController>();private epoch=0;private totalValue=0;private loadedValue=false;private aggregateValue:AggregateValues|undefined;private errorValue:Error|null=null;private wanted=new Set<number>();private disposed=false;private maxInFlight:number;
 constructor(private source:DataSource<T>,private notify:()=>void,opts:{pageSize?:number;maxPages?:number;maxInFlight?:number}={}){this.pageSize=int(opts.pageSize??100,10,1000);this.maxPages=int(opts.maxPages??5,3,30);this.maxInFlight=int(opts.maxInFlight??2,1,8)}
 get generation(){return this.epoch}get total(){return this.totalValue}get loaded(){return this.loadedValue}get aggregates(){return this.aggregateValue?clone(this.aggregateValue):undefined}get error(){return this.errorValue}get cacheSize(){return this.pages.size}get loading(){return this.pending.size>0}
 get(i:number):T|undefined{return this.pages.get(Math.floor(i/this.pageSize))?.[i%this.pageSize]}
 indexOf(id:RowId):number|undefined{let found:number|undefined;for(const [page,rows] of this.pages)for(let i=0;i<rows.length;i++)if(this.source.id(rows[i])===id){if(found!==undefined)throw Error('Duplicate row identity in window');found=page*this.pageSize+i}return found}
 reset(){this.epoch++;for(const c of this.pending.values())c.abort();this.pending.clear();this.pages.clear();this.wanted.clear();this.totalValue=0;this.loadedValue=false;this.aggregateValue=undefined;this.errorValue=null}
 request(start:number,end:number){if(this.disposed)return;const from=Math.max(0,Math.floor(start/this.pageSize));const to=Math.min(from+this.maxPages-1,Math.max(from,Math.floor(Math.max(start,end-1)/this.pageSize)));this.wanted=new Set(Array.from({length:to-from+1},(_,i)=>from+i));for(const [p,c] of this.pending)if(!this.wanted.has(p)){c.abort();this.pending.delete(p)};for(const p of this.wanted){const cached=this.pages.get(p);if(cached){this.pages.delete(p);this.pages.set(p,cached)}}this.pump();}
 private pump(){if(this.disposed||this.errorValue)return;for(const p of this.wanted){if(this.pending.size>=this.maxInFlight)break;if(this.pages.has(p)||this.pending.has(p))continue;const ctl=new AbortController();const seq=this.epoch;this.pending.set(p,ctl);void this.source.readWindow(p*this.pageSize,this.pageSize,ctl.signal).then(r=>{if(this.disposed||seq!==this.epoch||ctl.signal.aborted)return;this.totalValue=r.total;this.loadedValue=true;this.aggregateValue=r.aggregates;this.pages.set(p,r.data);while(this.pages.size>this.maxPages){let victim=[...this.pages.keys()].find(k=>!this.wanted.has(k));if(victim===undefined)victim=this.pages.keys().next().value!;this.pages.delete(victim)}}).catch(e=>{if(seq===this.epoch&&!ctl.signal.aborted&&!this.disposed)this.errorValue=e instanceof Error?e:new Error(String(e))}).finally(()=>{if(seq===this.epoch&&!this.disposed){if(this.pending.get(p)===ctl)this.pending.delete(p);this.notify();this.pump()}})}}
 retry(){this.errorValue=null;this.pump()}
 dispose(){this.reset();this.disposed=true}
}
