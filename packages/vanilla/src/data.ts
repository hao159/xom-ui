/** Shared query types independent of any widget or transport. */
export type Path<T> = Extract<keyof T,string> | (string & {});
export type Primitive = string | number | boolean | Date | null | undefined;
export type FilterOperator = 'eq'|'neq'|'lt'|'lte'|'gt'|'gte'|'contains'|'doesnotcontain'|'startswith'|'endswith'|'isnull'|'isnotnull'|'isempty'|'isnotempty';
export interface FilterLeaf<T> {field:Path<T>;operator:FilterOperator;value?:Primitive;ignoreCase?:boolean}
export interface FilterGroup<T>{logic:'and'|'or';filters:Filter<T>[]}
export type Filter<T> = FilterLeaf<T>|FilterGroup<T>;
export interface Sort<T>{field:Path<T>;dir:'asc'|'desc'}
export interface Aggregate<T>{field:Path<T>;aggregate:'count'|'sum'|'average'|'min'|'max'}
export interface Group<T> extends Sort<T>{aggregates?:Aggregate<T>[]}
export type AggregateValues = Record<string, Partial<Record<Aggregate<unknown>['aggregate'], Primitive>>>;
export interface GroupResult<T>{field:Path<T>;value:Primitive;count:number;aggregates?:AggregateValues;items:T[]|GroupResult<T>[];hasSubgroups:boolean}
export interface Query<T>{offset:number;take:number;sort:Sort<T>[];filter:Filter<T>|null;group:Group<T>[];aggregate:Aggregate<T>[]}
export interface ReadResult<T>{data:T[];total:number;aggregates?:AggregateValues;groups?:GroupResult<T>[]}
export type RowId=string|number;
export interface DataSourceOptions<T extends object>{data?:readonly T[];read?:(query:Query<T>,signal:AbortSignal)=>Promise<ReadResult<T>>;pageSize?:number;idField?:Path<T>;sort?:Sort<T>[];filter?:Filter<T>|null;group?:Group<T>[];aggregate?:Aggregate<T>[];}
export interface DataSnapshot<T>{data:readonly T[];total:number;groups?:readonly GroupResult<T>[];aggregates?:AggregateValues;query:Query<T>;loading:boolean;settled:boolean;error:Error|null;}
const forbidden=new Set(['__proto__','constructor','prototype']);
const clone=<V>(x:V):V=>structuredClone(x);
/** Reads own properties only; no expressions or prototype traversal. */
export function getField(row:unknown,path:string):unknown {
 let x=row; for(const part of path.split('.')){if(forbidden.has(part)||x===null||typeof x!=='object'||!Object.prototype.hasOwnProperty.call(x,part))return undefined;x=(x as Record<string,unknown>)[part]};return x;
}
const comparable=(x:unknown,ic=false):unknown=>x instanceof Date?x.getTime():ic&&typeof x==='string'?x.toLocaleLowerCase():x;
export function compare(a:unknown,b:unknown):number {
 const x=comparable(a),y=comparable(b); if(Object.is(x,y))return 0;if(x==null&&y==null)return 0;if(x==null)return -1;if(y==null)return 1;
 if(typeof x==='number'&&typeof y==='number'){if(Number.isNaN(x))return Number.isNaN(y)?0:1;if(Number.isNaN(y))return -1;return x<y?-1:x>y?1:0;}
 if(typeof x==='boolean'&&typeof y==='boolean')return Number(x)-Number(y);
 return String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:'variant'});
}
export function matches<T>(row:T,f:Filter<T>|null):boolean {
 if(!f)return true;if('filters' in f)return f.logic==='and'?f.filters.every(a=>matches(row,a)):f.filters.some(a=>matches(row,a));
 const x=comparable(getField(row,f.field),f.ignoreCase!==false),y=comparable(f.value,f.ignoreCase!==false);const c=compare(x,y);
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
/** Local grouping describes the full filtered/sorted dataset, not only the current page. */
export function queryLocal<T>(input:readonly T[],q:Query<T>):ReadResult<T> {
 const rows=input.filter(r=>matches(r,q.filter));const sort=[...q.group,...q.sort.filter(s=>!q.group.some(g=>g.field===s.field))];if(sort.length)rows.sort((a,b)=>{for(const s of sort){const c=compare(getField(a,s.field),getField(b,s.field))*(s.dir==='desc'?-1:1);if(c)return c}return 0});
 return {data:rows.slice(q.offset,q.offset+q.take),total:rows.length,aggregates:summarize(rows,q.aggregate),groups:q.group.length?makeGroups(rows,q.group):undefined};
}
const int=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,Number.isFinite(x)?Math.floor(x):min));
export class DataSource<T extends object>{
 readonly remote:boolean;readonly idField:Path<T>;private source:T[];private provider?:DataSourceOptions<T>['read'];private q:Query<T>;private state:DataSnapshot<T>;private listeners=new Set<(state:DataSnapshot<T>)=>void>();private request?:AbortController;private revision=0;private disposed=false;
 constructor(opts:DataSourceOptions<T>={}){if(opts.read&&opts.data)throw new Error('Provide data or read, not both');this.source=clone([...opts.data??[]]);this.provider=opts.read;this.remote=!!opts.read;this.idField=opts.idField??'id';this.q={offset:0,take:int(opts.pageSize??25,1,10000),sort:clone(opts.sort??[]),filter:clone(opts.filter??null),group:clone(opts.group??[]),aggregate:clone(opts.aggregate??[])};const init=this.remote?{data:[],total:0}:queryLocal(this.source,this.q);this.state={...init,query:clone(this.q),loading:false,settled:!this.remote,error:null};}
 get snapshot():DataSnapshot<T>{return clone(this.state)}
 get query():Query<T>{return clone(this.q)}
 get rows():T[]{if(this.remote)throw new Error('All rows are unavailable for a remote data source');return clone(this.source)}
 subscribe(fn:(state:DataSnapshot<T>)=>void){this.check();this.listeners.add(fn);fn(this.snapshot);return()=>{this.listeners.delete(fn)}}
 private check(){if(this.disposed)throw new Error('DataSource has been disposed')}
 private emit(){for(const fn of [...this.listeners])fn(this.snapshot)}
 private set(next:Partial<DataSnapshot<T>>){this.state={...this.state,...next,query:clone(this.q)};this.emit()}
 async read():Promise<DataSnapshot<T>>{this.check();this.request?.abort();const id=++this.revision;const ctl=new AbortController();this.request=ctl;const q=this.query;if(!this.remote){let result=queryLocal(this.source,q);if(q.offset>0&&q.offset>=result.total){this.q.offset=result.total?Math.floor((result.total-1)/q.take)*q.take:0;result=queryLocal(this.source,this.q)}this.set({...result,loading:false,settled:true,error:null});return this.snapshot}this.set({loading:true,settled:false,error:null});try{const response=await this.readWindow(q.offset,q.take,ctl.signal);if(id===this.revision&&!this.disposed&&!ctl.signal.aborted)this.set({data:response.data,total:response.total,aggregates:response.aggregates,groups:response.groups,loading:false,settled:true,error:null});}catch(e){if(id===this.revision&&!ctl.signal.aborted&&!this.disposed)this.set({loading:false,settled:false,error:e instanceof Error?e:new Error(String(e))})}return this.snapshot;}
 async readWindow(offset:number,take:number,signal:AbortSignal=new AbortController().signal):Promise<ReadResult<T>>{this.check();const q={...this.query,offset:int(offset,0,Number.MAX_SAFE_INTEGER),take:int(take,1,10000)};signal.throwIfAborted();const result=this.provider?await this.provider(q,signal):queryLocal(this.source,q);signal.throwIfAborted();if(!result||!Array.isArray(result.data)||!Number.isSafeInteger(result.total)||result.total<0||result.data.length!==Math.min(q.take,Math.max(0,result.total-q.offset))||result.data.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw new Error('Invalid data source response');return clone({data:result.data,total:result.total,aggregates:result.aggregates,groups:result.groups})}
 async setQuery(patch:Partial<Query<T>>,options:{read?:boolean}={}):Promise<DataSnapshot<T>>{this.check();const changedShape=['filter','sort','group','take'].some(k=>Object.prototype.hasOwnProperty.call(patch,k));this.q={...this.q,...clone(patch),offset:int(patch.offset??(changedShape?0:this.q.offset),0,Number.MAX_SAFE_INTEGER),take:int(patch.take??this.q.take,1,10000)};this.request?.abort();this.revision++;if(options.read===false){this.set({data:[],total:0,groups:undefined,aggregates:undefined,loading:false,settled:false,error:null});return this.snapshot}return this.read()}
 filter(f:Filter<T>|null){return this.setQuery({filter:f})}
 sort(sort:Sort<T>[]){return this.setQuery({sort})}
 group(group:Group<T>[]){return this.setQuery({group})}
 aggregate(aggregate:Aggregate<T>[]){return this.setQuery({aggregate})}
 page(page:number){return this.setQuery({offset:(int(page,1,Number.MAX_SAFE_INTEGER)-1)*this.q.take})}
 pageSize(take:number){return this.setQuery({take})}
 replace(rows:readonly T[]){this.check();if(this.remote)throw new Error('replace is local-only');this.source=clone([...rows]);return this.read()}
 id(row:T):RowId|undefined{const value=getField(row,this.idField);return typeof value==='string'||typeof value==='number'&&Number.isFinite(value)?value:undefined}
 insert(row:T){this.check();if(this.remote)throw new Error('insert is local-only');const id=this.id(row);if(id===undefined)throw new Error('Missing row identity');if(this.source.some(r=>this.id(r)===id))throw new Error('Duplicate row identity');this.source.push(clone(row));return this.read()}
 update(id:RowId,patch:Partial<T>){this.check();if(this.remote)throw new Error('update is local-only');const i=this.uniqueIndex(id);const next={...this.source[i],...clone(patch)};if(this.id(next)!==id)throw new Error('Row identity cannot change');this.source[i]=next;return this.read()}
 private uniqueIndex(id:RowId){const matches=this.source.flatMap((row,index)=>this.id(row)===id?[index]:[]);if(matches.length!==1)throw new Error(matches.length?'Duplicate row identity':'Row not found');return matches[0]}
 remove(id:RowId){this.check();if(this.remote)throw new Error('remove is local-only');const index=this.uniqueIndex(id);this.source.splice(index,1);return this.read()}
 dispose(){if(this.disposed)return;this.disposed=true;this.revision++;this.request?.abort();this.listeners.clear()}
}
export function createDataSource<T extends object>(opts:DataSourceOptions<T>={}):DataSource<T>{return new DataSource(opts)}
/** Stable, bounded page cache for scroll windows. Epoch cancellation rejects old query responses. */
export class WindowStore<T extends object>{
 readonly pageSize:number;readonly maxPages:number;private pages=new Map<number,T[]>();private pending=new Map<number,AbortController>();private epoch=0;private totalValue=0;private loadedValue=false;private aggregateValue:AggregateValues|undefined;private errorValue:Error|null=null;private wanted=new Set<number>();private disposed=false;private maxInFlight:number;
 constructor(private source:DataSource<T>,private notify:()=>void,opts:{pageSize?:number;maxPages?:number;maxInFlight?:number}={}){this.pageSize=int(opts.pageSize??100,10,1000);this.maxPages=int(opts.maxPages??5,3,30);this.maxInFlight=int(opts.maxInFlight??2,1,8)}
 get total(){return this.totalValue}get loaded(){return this.loadedValue}get aggregates(){return this.aggregateValue?clone(this.aggregateValue):undefined}get error(){return this.errorValue}get cacheSize(){return this.pages.size}get loading(){return this.pending.size>0}
 get(i:number):T|undefined{return this.pages.get(Math.floor(i/this.pageSize))?.[i%this.pageSize]}
 reset(){this.epoch++;for(const c of this.pending.values())c.abort();this.pending.clear();this.pages.clear();this.wanted.clear();this.totalValue=0;this.loadedValue=false;this.aggregateValue=undefined;this.errorValue=null}
 request(start:number,end:number){if(this.disposed)return;const from=Math.max(0,Math.floor(start/this.pageSize));const to=Math.min(from+this.maxPages-1,Math.max(from,Math.floor(Math.max(start,end-1)/this.pageSize)));this.wanted=new Set(Array.from({length:to-from+1},(_,i)=>from+i));for(const [p,c] of this.pending)if(!this.wanted.has(p)){c.abort();this.pending.delete(p)};for(const p of this.wanted){const cached=this.pages.get(p);if(cached){this.pages.delete(p);this.pages.set(p,cached)}}this.pump();}
 private pump(){if(this.disposed||this.errorValue)return;for(const p of this.wanted){if(this.pending.size>=this.maxInFlight)break;if(this.pages.has(p)||this.pending.has(p))continue;const ctl=new AbortController();const seq=this.epoch;this.pending.set(p,ctl);void this.source.readWindow(p*this.pageSize,this.pageSize,ctl.signal).then(r=>{if(this.disposed||seq!==this.epoch||ctl.signal.aborted)return;this.totalValue=r.total;this.loadedValue=true;this.aggregateValue=r.aggregates;this.pages.set(p,r.data);while(this.pages.size>this.maxPages){let victim=[...this.pages.keys()].find(k=>!this.wanted.has(k));if(victim===undefined)victim=this.pages.keys().next().value!;this.pages.delete(victim)}}).catch(e=>{if(seq===this.epoch&&!ctl.signal.aborted&&!this.disposed)this.errorValue=e instanceof Error?e:new Error(String(e))}).finally(()=>{if(seq===this.epoch&&!this.disposed){if(this.pending.get(p)===ctl)this.pending.delete(p);this.notify();this.pump()}})}}
 retry(){this.errorValue=null;this.pump()}
 dispose(){this.reset();this.disposed=true}
}
