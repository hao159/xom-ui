import type {ColumnType,GridStateFilter} from './grid.js';
import type {Filter,Path,Primitive,Query} from './data.js';
export interface GridAIColumn<T>{field:Path<T>;title:string;type:ColumnType;sortable:boolean;filterable:boolean;groupable:boolean}
export interface GridAIRequest<T>{role:'user';contents:readonly [{ $type:'text';text:string }];columns:GridAIColumn<T>[]}
export type GridAICommand<T> =
 | {kind:'filter';filter:GridStateFilter<T>}
 | {kind:'sort';sort:Query<T>['sort']}
 | {kind:'group';group:Query<T>['group']}
 | {kind:'aggregate';aggregate:Query<T>['aggregate']}
 | {kind:'page';page:number;pageSize?:number};
export interface GridAIResponse<T>{commands:GridAICommand<T>[];message?:string}
export interface GridAIPreview<T>{readonly message:string;readonly query:Query<T>;apply():Promise<boolean>}
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
function object(v:unknown,allowed:readonly string[]):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Reflect.ownKeys(v).some(k=>typeof k!=='string'||!allowed.includes(k)||!('value' in Object.getOwnPropertyDescriptor(v,k)!)))throw Error('Invalid AI response object');
 return v as Record<string,unknown>;
}
function array(v:unknown,max:number):unknown[]{if(!Array.isArray(v)||v.length>max||Array.from({length:v.length},(_,i)=>i).some(i=>!Object.getOwnPropertyDescriptor(v,String(i))||!('value' in Object.getOwnPropertyDescriptor(v,String(i))!)))throw Error('Invalid AI response array');return v}
const positive=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1&&v<=max;
function scalar(v:unknown,type:ColumnType):Primitive{
 if(type==='date'||type==='datetime'){const d=object(v,['date']);if(typeof d.date==='string'){const date=new Date(d.date);if(Number.isFinite(date.getTime())&&date.toISOString()===d.date)return date}}
 if(type==='number'&&typeof v==='number'&&Number.isFinite(v)||type==='string'&&typeof v==='string'&&v.length<=1000||type==='boolean'&&typeof v==='boolean')return v as Primitive;
 throw Error('Invalid AI filter value');
}
/** Closed native schema: no arbitrary actions, templates, code, URLs, or row mutations. */
export function planGridAI<T>(response:unknown,columns:readonly GridAIColumn<T>[],before:Query<T>,pageable:boolean,multipleSort:boolean):{query:Query<T>;patch:Partial<Query<T>>;fields:Path<T>[];message:string}{
 const root=object(response,['commands','message']);
 if(root.message!==undefined&&(typeof root.message!=='string'||root.message.length>2000))throw Error('Invalid AI message');
 const list=array(root.commands,5);if(!list.length)throw Error('No AI commands');
 const byField=new Map(columns.map(c=>[c.field,c]));
 const column=(v:unknown)=>{const c=typeof v==='string'?byField.get(v as Path<T>):undefined;if(!c)throw Error('Unavailable AI field');return c};
 const fields=new Set<Path<T>>();let nodes=0;
 const filter=(v:unknown,depth=0):Filter<T>=>{
  if(depth>8||++nodes>100)throw Error('Too many AI filters');
  const f=object(v,['logic','filters','field','operator','value','ignoreCase','strictType']);
  if(own(f,'filters')){object(f,['logic','filters']);const items=array(f.filters,20);if(!items.length||f.logic!=='and'&&f.logic!=='or')throw Error('Invalid AI filter group');return {logic:f.logic,filters:items.map(x=>filter(x,depth+1))}}
  object(f,['field','operator','value','ignoreCase','strictType']);
  const c=column(f.field);if(!c.filterable)throw Error('AI filtering disabled');
  const op=f.operator,empty=['isnull','isnotnull','isempty','isnotempty'],text=['contains','doesnotcontain','startswith','endswith','isempty','isnotempty'];
  if(typeof op!=='string'||!['eq','neq','lt','lte','gt','gte','isnull','isnotnull',...text].includes(op)||text.includes(op)&&c.type!=='string'||c.type==='boolean'&&['lt','lte','gt','gte'].includes(op)||f.ignoreCase!==undefined&&(typeof f.ignoreCase!=='boolean'||c.type!=='string')||f.strictType!==undefined&&typeof f.strictType!=='boolean')throw Error('Invalid AI filter operator');
  if(empty.includes(op)&&own(f,'value'))throw Error('Unexpected AI filter value');
  fields.add(c.field);return {field:c.field,operator:op as import('./data.js').FilterOperator,...(empty.includes(op)?{}:{value:scalar(f.value,c.type)}),...(f.ignoreCase===undefined?{}:{ignoreCase:f.ignoreCase as boolean}),strictType:true};
 };
 const aggregates=(v:unknown):Query<T>['aggregate']=>{const seen=new Set<string>();return array(v,20).map(x=>{const a=object(x,['field','aggregate']),c=column(a.field),k=a.aggregate;if(typeof k!=='string'||!['count','sum','average','min','max'].includes(k)||['sum','average'].includes(k)&&c.type!=='number'||seen.has(c.field+':'+k))throw Error('Invalid AI aggregate');seen.add(c.field+':'+k);return {field:c.field,aggregate:k as Query<T>['aggregate'][number]['aggregate']}})};
 const patch:Partial<Query<T>>={};const seen=new Set<string>();
 for(const raw of list){const cmd=object(raw,['kind','filter','sort','group','aggregate','page','pageSize']);if(typeof cmd.kind!=='string'||seen.has(cmd.kind))throw Error('Duplicate or invalid AI command');seen.add(cmd.kind);
  if(cmd.kind==='filter'){object(cmd,['kind','filter']);const added=filter(cmd.filter);patch.filter=before.filter?{logic:'and',filters:[structuredClone(before.filter),added]}:added}
  else if(cmd.kind==='sort'||cmd.kind==='group'){const kind=cmd.kind;object(cmd,['kind',kind]);if(!columns.some(c=>kind==='sort'?c.sortable:c.groupable))throw Error('AI sort/group disabled');const used=new Set<string>();const values=array(cmd[kind],kind==='sort'&&!multipleSort?1:8).map(v=>{const a=object(v,kind==='group'?['field','dir','aggregates']:['field','dir']),c=column(a.field);if(!(kind==='sort'?c.sortable:c.groupable)||used.has(c.field)||a.dir!=='asc'&&a.dir!=='desc')throw Error('Invalid AI sort/group');used.add(c.field);return {field:c.field,dir:a.dir,...(own(a,'aggregates')?{aggregates:aggregates(a.aggregates)}:{})} as Query<T>['group'][number]});patch[kind]=values}
  else if(cmd.kind==='aggregate'){object(cmd,['kind','aggregate']);patch.aggregate=aggregates(cmd.aggregate)}
  else if(cmd.kind==='page'){object(cmd,['kind','page','pageSize']);const take=cmd.pageSize??before.take;if(!pageable||!positive(cmd.page,1000000)||!positive(take,1000))throw Error('Invalid AI page');patch.take=take;patch.offset=(cmd.page-1)*take}
  else throw Error('Unsupported AI command');
 }
 if(patch.offset===undefined)patch.offset=0;
 return {query:{...structuredClone(before),...structuredClone(patch)},patch,fields:[...fields],message:typeof root.message==='string'?root.message:''};
}

/** The application owns the provider, transport and credentials. */
export type GridAIProvider<T>=(request:GridAIRequest<T>,signal:AbortSignal)=>Promise<unknown>;
export interface GridAIOptions<T>{provider:GridAIProvider<T>;title?:string;placeholder?:string;promptSuggestions?:readonly string[]}
export type GridSmartBoxMode='Search'|'AIAssistant';
export interface GridSmartBoxOptions<T>{activeMode?:GridSmartBoxMode;placeholder?:string;searchSettings?:{enabled?:boolean};aiAssistantSettings?:GridAIOptions<T>|false}
export function normalizeGridAI<T>(v:unknown):GridAIOptions<T>|undefined{
 if(v===undefined||v===false)return;
 const a=object(v,['provider','title','placeholder','promptSuggestions']);
 if(typeof a.provider!=='function')throw Error('AI requires an explicit provider');
 for(const k of ['title','placeholder'] as const)if(a[k]!==undefined&&(typeof a[k]!=='string'||!(a[k] as string).trim()||(a[k] as string).length>200))throw Error('Invalid AI label');
 const prompts=a.promptSuggestions===undefined?undefined:array(a.promptSuggestions,8).map(v=>{if(typeof v!=='string'||!v.trim()||v.length>2000)throw Error('Invalid AI suggestion');return v});
 return {provider:a.provider as GridAIProvider<T>,title:a.title as string|undefined,placeholder:a.placeholder as string|undefined,promptSuggestions:prompts};
}
export function normalizeGridSmartBox<T>(v:unknown,ai:GridAIOptions<T>|undefined):{mode:GridSmartBoxMode;search:boolean;ai?:GridAIOptions<T>;placeholder?:string}|undefined{
 if(v===undefined||v===false)return;
 const a=object(v,['activeMode','placeholder','searchSettings','aiAssistantSettings']);let search=true;
 if(a.searchSettings!==undefined){const s=object(a.searchSettings,['enabled']);if(s.enabled!==undefined&&typeof s.enabled!=='boolean')throw Error('Invalid SmartBox search mode');search=s.enabled!==false}
 const provider=a.aiAssistantSettings===undefined?ai:normalizeGridAI<T>(a.aiAssistantSettings);
 const mode=a.activeMode??(search?'Search':'AIAssistant');
 if(mode!=='Search'&&mode!=='AIAssistant'||mode==='Search'&&!search||mode==='AIAssistant'&&!provider)throw Error('SmartBox mode unavailable');
 if(a.placeholder!==undefined&&(typeof a.placeholder!=='string'||!a.placeholder.trim()||a.placeholder.length>200))throw Error('Invalid SmartBox placeholder');
 return {mode,search,ai:provider,placeholder:a.placeholder as string|undefined};
}
