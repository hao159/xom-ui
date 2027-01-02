/** Internal per-source registry for independently rendered remote virtual windows.
 * Tokens are opaque and scoped to a live Grid lease; never fetch or expose
 * other cached pages. DataSource's ordinary record/handle index is separate.
 */
const registries=new WeakMap<object,Map<string,()=>object|undefined>>();
export function lookupVirtualRecordUid<T extends object>(source:object,uid:string):T|undefined{
 const row=registries.get(source)?.get(uid)?.();
 return row===undefined?undefined:structuredClone(row) as T
}
export class VirtualRecordUidLease<T extends object>{
 private prefix?:string;private sequence=0;private scope?:string;
 private rows=new Map<string,string>();
 constructor(private source:object){}
 private registry(){let r=registries.get(this.source);if(!r){r=new Map();registries.set(this.source,r)}return r}
 private next(){if(!this.prefix){const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);this.prefix='xvv-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}return this.prefix+'-'+(++this.sequence).toString(36)}
 replace(scope:string,entries:readonly {key:string;resolve:()=>T|undefined;assign:(uid:string)=>void}[]){
  if(scope!==this.scope){this.clear();this.scope=scope}
  const registry=this.registry(),next=new Map<string,string>();
  for(const entry of entries){const uid=this.rows.get(entry.key)??this.next();next.set(entry.key,uid);registry.set(uid,entry.resolve);entry.assign(uid)}
  for(const [key,uid] of this.rows)if(!next.has(key))registry.delete(uid);
  this.rows=next;
 }
 clear(){const registry=registries.get(this.source);for(const uid of this.rows.values())registry?.delete(uid);this.rows.clear();this.scope=undefined;if(registry&&!registry.size)registries.delete(this.source)}
}
