/**
 * Pending change guard for the grouped server window's primary Kendo Core
 * DataSource. Core hasChanges() flattens loaded data based on the *current*
 * group descriptors. During a remote group/ungroup read the descriptors have
 * already changed, but the old data tree is still loaded. Remember actual
 * server group containers on completed reads and inspect their leaf models
 * independently of query descriptors. Unknown shapes fail closed.
 */
const arrayLike=x=>x!=null&&typeof x==='object'&&Number.isSafeInteger(x.length)&&x.length>=0&&(Array.isArray(x)||typeof x.at==='function');
const item=(a,i)=>Array.isArray(a)?a[i]:a.at(i);
const MAX_NODES=10000;
const descriptors=x=>Array.isArray(x)?x:x?[x]:[];

export class GroupedPrimaryPendingGuard {
  constructor(source){this.source=source;this.headers=new WeakMap();this.requestShape=null;this.acceptedShape=null;this.rememberLoaded()}
  _shape(){return descriptors(this.source.group?.()).map(g=>typeof g==='string'?g:g?.field)}
  onReadStart(){this.requestShape=this._shape();this.acceptedShape=null}
  onReadEnd(){this.acceptedShape=this.requestShape;this.requestShape=null}
  onReadError(){this.requestShape=null;this.acceptedShape=null}
  /** Only invoke on initial attach or a source change representing accepted
   *  data, never on add/remove/itemchange/sync. Membership is by actual object
   *  identity, so a new unsaved record that resembles a header is not skipped. */
  rememberLoaded(){
    const ds=this.source;
    try{
      const roots=ds.data(),accepted=this.acceptedShape;this.acceptedShape=null;
      if(!arrayLike(roots))return;
      // Core serializes reads, but a newer group query may be queued (and
      // update descriptors) before the earlier read completes. Its actual
      // response shape belongs to the group configuration captured at the
      // requestStart event. Try that first, then current descriptor shape.
      for(const groups of [accepted,this._shape()]){
        if(!groups?.length||groups.length>8||groups.some(field=>typeof field!=='string'))continue;
        let count=0;const discovered=[];
        const visit=(rows,level)=>{
          if(!arrayLike(rows))return false;
          const expected=groups[level],nested=level+1<groups.length;
          for(let i=0;i<rows.length;i++){
            if(++count>MAX_NODES)return false;
            const row=item(rows,i);
            if(!row||typeof row!=='object'||row.field!==expected||row.hasSubgroups!==nested||
              !arrayLike(row.items)||row.aggregates==null||typeof row.aggregates!=='object')return false;
            discovered.push([row,{field:expected,nested}]);
            if(nested&&!visit(row.items,level+1))return false;
          }
          return true;
        };
        if(visit(roots,0)){for(const [header,meta] of discovered)this.headers.set(header,meta);return}
      }
      // Do not recognize a partial/malformed tree; existing known identities
      // remain valid for the old page until the primary DataSource replaces it.
    }catch{/* Pending check below treats unknown/uninspectable data as dirty. */}
  }
  hasChanges(){
    const ds=this.source;
    try{
      // Core's destroyed() accessor exists in the pinned open-source version.
      // Not a private field. If an alternative runtime omits it, do not infer
      // that deleted records are absent while hasChanges() may be ambiguous.
      if(typeof ds.destroyed!=='function')return true;
      const removed=ds.destroyed();if(!arrayLike(removed)||removed.length)return true;
      let count=0;const seen=new WeakSet();
      const visit=(rows,depth=0)=>{
        if(depth>8||!arrayLike(rows))return true;
        for(let i=0;i<rows.length;i++){
          if(++count>MAX_NODES)return true;
          const row=item(rows,i);
          if(!row||typeof row!=='object'||seen.has(row))return true;
          seen.add(row);
          if(row.dirty)return true;
          const header=this.headers.get(row);
          if(header){
            if(row.field!==header.field||row.hasSubgroups!==header.nested||!arrayLike(row.items)||visit(row.items,depth+1))return true;
          }else{
            // Real leaf/newly added models and all unknown shapes must pass
            // the same isNew/dirty checks. Never exempt by matching property
            // names alone, even if an object looks like a server group.
            if(typeof row.isNew!=='function'||row.isNew())return true;
          }
        }
        return false;
      };
      return visit(ds.data());
    }catch{return true}
  }
}
