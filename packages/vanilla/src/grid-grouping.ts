// Native grouping settings. Only serializable direction and aggregate descriptors
// may cross a provider boundary; no executable comparison or HTML templates.
import type {Aggregate,AggregateValues,GroupResult,Path,Primitive} from './data.js';
export type GridGroupAggregateName=Aggregate<unknown>['aggregate'];
export interface GridGroupSortOptions{dir?:'asc'|'desc'}
export interface GridGroupMessages{
 /** Hint in the empty grouping panel. */empty?:string;
 caption?:string;add?:string;remove?:string;footer?:string;
}
export interface GridGroupableOptions{
 /** Grouping actions are enabled by default in object form. */enabled?:boolean;
 /** Object form shows the panel unless groupPanel:false was explicit. */messages?:GridGroupMessages;
 sort?:GridGroupSortOptions;
 /** Native default aggregate footer; opt-in, conventional record pages only. */footer?:boolean;
 /** Keep configured footers visible when their own group collapses. */showFooter?:boolean;
 /** Keep actual owned conventional group headers in view until their rendered group ends. */stickyHeaders?:boolean;
 /** Keep verified existing group footer rows in view within their rendered group. */stickyFooters?:boolean;
}
export interface GridColumnGroupableOptions{enabled?:boolean;sort?:GridGroupSortOptions}
export interface GridGroupFooterContext<T>{
 /** Full filtered group identity and verified count, not the current page segment. */
 readonly path:readonly {field:Path<T>;value:Primitive}[];
 readonly count:number;
 readonly field:Path<T>;
 /** Only aggregate descriptors requested on this group level. */
 readonly aggregates:AggregateValues;
 /** Values requested for this column, empty if no descriptor. */
 readonly values:Readonly<Partial<Record<GridGroupAggregateName,Primitive>>>;
 readonly collapsed:boolean;
}
export type GridGroupFooterTemplate<T>=string|((context:GridGroupFooterContext<T>)=>Node|string);
/** Only authoritative group metadata, without an unbounded or partial record projection. */
export interface GridGroupHeaderContext<T>{
 readonly kind:'group'|'column';
 readonly path:readonly {field:Path<T>;value:Primitive}[];
 /** The active grouping descriptor (even if its column is hidden). */
 readonly field:Path<T>;
 readonly value:Primitive;
 /** The column on which this template was declared. */
 readonly columnField:Path<T>;
 readonly depth:number;
 readonly count:number;
 readonly aggregates:AggregateValues;
 readonly values:Readonly<Partial<Record<GridGroupAggregateName,Primitive>>>;
 readonly collapsed:boolean;
}
export type GridGroupHeaderTemplate<T>=string|((context:GridGroupHeaderContext<T>)=>Node|string);
export function snapshotGroupHeader<T>(value:GridGroupHeaderTemplate<T>|undefined,option:string):GridGroupHeaderTemplate<T>|undefined{
 if(value!==undefined&&(typeof value!=='function'&&(typeof value!=='string'||value.length>2000)))throw Error('Invalid '+option);return value
}

export interface NormalizedGrouping{readonly enabled:boolean;readonly panel:boolean;readonly dir:'asc'|'desc';readonly footer:boolean;readonly showFooter:boolean;readonly stickyHeaders:boolean;readonly stickyFooters:boolean;readonly messages:Readonly<GridGroupMessages>}
const operations=['count','sum','average','min','max'] as const;
const object=(v:unknown,allowed:readonly string[]):Record<string,unknown>=>{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error('Invalid grouping options');
 const checked:Record<string,unknown>=Object.create(null);
 for(const key of Reflect.ownKeys(v)){const d=Object.getOwnPropertyDescriptor(v,key);if(typeof key!=='string'||!allowed.includes(key)||!d||!('value' in d))throw Error('Invalid grouping option '+String(key));if(d.value!==undefined)checked[key]=d.value}
 return checked
};
function flag(v:unknown,fallback:boolean){if(v===undefined)return fallback;if(typeof v!=='boolean')throw Error('Invalid grouping flag');return v}
function sort(v:unknown):GridGroupSortOptions|undefined{if(v===undefined)return;const o=object(v,['dir']);if(o.dir!==undefined&&o.dir!=='asc'&&o.dir!=='desc')throw Error('Invalid group sort direction');return Object.freeze(o.dir===undefined?{}:{dir:o.dir})}
function messages(v:unknown):GridGroupMessages{if(v===undefined)return {};const o=object(v,['empty','caption','add','remove','footer']);for(const value of Object.values(o))if(typeof value!=='string'||!value.trim()||value.length>200||/[\x00-\x1f\x7f]/.test(value))throw Error('Invalid grouping message');return o as GridGroupMessages}
export function normalizeGrouping(raw:boolean|GridGroupableOptions|undefined,panel:boolean|undefined):NormalizedGrouping{
 if(panel!==undefined&&typeof panel!=='boolean')throw Error('Invalid groupPanel');
 if(raw===undefined||typeof raw==='boolean')return Object.freeze({enabled:raw!==false,panel:raw!==false&&panel===true,dir:'asc',footer:false,showFooter:false,stickyHeaders:false,stickyFooters:false,messages:Object.freeze({})});
 const o=object(raw,['enabled','messages','sort','footer','showFooter','stickyHeaders','stickyFooters']),enabled=flag(o.enabled,true),showFooter=flag(o.showFooter,false);
 // Preserve historical boolean mode. Explicit object mode opts into the panel.
 return Object.freeze({enabled,panel:enabled&&panel!==false,dir:sort(o.sort)?.dir??'asc',footer:flag(o.footer,showFooter),showFooter,stickyHeaders:flag(o.stickyHeaders,false),stickyFooters:flag(o.stickyFooters,false),messages:Object.freeze({...messages(o.messages)})})
}
export function snapshotColumnGrouping(value:boolean|GridColumnGroupableOptions|undefined):boolean|GridColumnGroupableOptions|undefined{
 if(value===undefined||typeof value==='boolean')return value;const o=object(value,['enabled','sort']),enabled=flag(o.enabled,true),s=sort(o.sort);return Object.freeze({enabled,...(s?{sort:s}:{})})
}
export function columnGroupEnabled(value:boolean|GridColumnGroupableOptions|undefined):boolean{return value!==false&&(typeof value!=='object'||value.enabled!==false)}
export function columnGroupDirection(value:boolean|GridColumnGroupableOptions|undefined,fallback:'asc'|'desc'):'asc'|'desc'{return typeof value==='object'?value.sort?.dir??fallback:fallback}
export function snapshotGroupAggregates(value:readonly GridGroupAggregateName[]|undefined):readonly GridGroupAggregateName[]|undefined{
 if(value===undefined)return undefined;if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>operations.length)throw Error('Invalid column group aggregates');
 const result:GridGroupAggregateName[]=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!('value' in d)||!operations.includes(d.value)||result.includes(d.value))throw Error('Invalid or duplicate column group aggregate');result.push(d.value)}
 return Object.freeze(result)
}
export function snapshotGroupFooter<T>(value:GridGroupFooterTemplate<T>|undefined):GridGroupFooterTemplate<T>|undefined{
 if(value!==undefined&&(typeof value!=='function'&&(typeof value!=='string'||value.length>2000)))throw Error('Invalid groupFooterTemplate');return value
}
/** Only use explicitly requested verified values, never recompute from page rows. */
export function verifiedGroupFooter<T>(group:Pick<GroupResult<T>,'count'|'aggregates'>|undefined,specs:readonly Aggregate<T>[]):{count:number;aggregates:AggregateValues}|undefined{
 if(!group||!Number.isSafeInteger(group.count)||group.count<1)return undefined;
 const aggregates:AggregateValues=Object.create(null);
 for(const spec of specs){
  const supplied=group.aggregates;if(!supplied||!Object.hasOwn(supplied,spec.field)||!Object.hasOwn(supplied[spec.field],spec.aggregate))return undefined;
  const v=supplied[spec.field][spec.aggregate],valid=spec.aggregate==='count'?typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=group.count:spec.aggregate==='sum'?typeof v==='number'&&Number.isFinite(v):spec.aggregate==='average'?v===null||typeof v==='number'&&Number.isFinite(v):v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||v instanceof Date&&Number.isFinite(v.getTime());
  if(!valid)return undefined;(aggregates[spec.field]??=Object.create(null))[spec.aggregate]=v instanceof Date?new Date(v.getTime()):v
 }return {count:group.count,aggregates}
}
