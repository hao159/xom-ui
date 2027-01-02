// Conventional grouped record pages: move the actual owned <tr> within its
// own rendered group segment. No cloned controls, synthetic records, provider
// reads or changes to paging/aggregate identities.
type Kind='header'|'footer';
interface GroupSpan{
 key:string;depth:number;parent?:GroupSpan;header:HTMLTableRowElement;last:HTMLTableRowElement;footer?:HTMLTableRowElement;
 start:number;end:number;headerHeight:number;footerTop:number;footerBottom:number;
}
interface Placement{kind:Kind;depth:number;shift:number;clipTop:number;clipBottom:number}
const maxGroups=4096,maxStickyDepth=4,epsilon=.5;
const clamp=(n:number,a:number,b:number)=>Math.min(Math.max(n,a),b);
export class StickyGroupLayout{
 private levels:GroupSpan[][]=[];
 private active=new Map<HTMLTableRowElement,Placement>();
 private frame=0;private dirty=true;private disposed=false;
 private events=new AbortController();private observer:ResizeObserver;
 private pendingAnchor?:{key:string;inset:number};
 constructor(private host:HTMLElement,private scroll:HTMLDivElement,private head:HTMLTableSectionElement,private body:HTMLTableSectionElement,private foot:HTMLTableSectionElement,private flags:{headers:boolean;footers:boolean},private rowHeight:number,private onLimit:()=>void){
  host.dataset.xvStickyGroups='true';
  scroll.addEventListener('scroll',()=>this.queue(),{passive:true,signal:this.events.signal});
  this.observer=new ResizeObserver(()=>{this.dirty=true;this.queue()});
  for(const node of [scroll,head,body,foot])this.observer.observe(node)
 }
 private queue(){if(!this.frame&&!this.disposed)this.frame=requestAnimationFrame(()=>{this.frame=0;this.update()})}
 private resetRow(row:HTMLTableRowElement){delete row.dataset.xvGroupSticky;row.style.removeProperty('--xv-group-shift');row.style.removeProperty('--xv-group-clip-top');row.style.removeProperty('--xv-group-clip-bottom');row.style.removeProperty('--xv-group-layer')}
 private resetPlacements(){for(const row of this.active.keys())this.resetRow(row);this.active.clear()}
 private cancelFrame(){if(this.frame)cancelAnimationFrame(this.frame);this.frame=0}
 clear(){this.cancelFrame();this.resetPlacements();this.scroll.style.removeProperty('--xv-group-inline-shift');this.levels=[];this.dirty=true;this.pendingAnchor=undefined;delete this.host.dataset.xvStickyGroupLimited}
 dispose(){if(this.disposed)return;this.disposed=true;this.events.abort();this.observer.disconnect();this.clear();delete this.host.dataset.xvStickyGroups}
 /** Record the visible position of the *actual active* header before a user expands/collapses it. */
 rememberHeader(key:string){
  this.pendingAnchor=undefined;for(const [row,p] of this.active)if(p.kind==='header'&&row.dataset.groupPath===key&&row.isConnected){
   this.pendingAnchor={key,inset:Math.max(this.head.getBoundingClientRect().height,row.getBoundingClientRect().top-this.scroll.getBoundingClientRect().top-this.scroll.clientTop+p.clipTop)};return
  }
 }
 /** Called after a committed conventional table render. One linear pass creates
  * complete current-page spans; on scroll only the active branch is searched.
  */
 rebuild(){
  if(this.disposed)return;this.cancelFrame();this.resetPlacements();this.levels=[];this.dirty=true;delete this.host.dataset.xvStickyGroupLimited;
  const stack:GroupSpan[]=[];let previous:HTMLTableRowElement|undefined,groups=0;
  const close=(last:HTMLTableRowElement)=>{const span=stack.pop();if(span)span.last=last};
  const reject=()=>{this.levels=[];this.pendingAnchor=undefined};
  for(const row of this.body.rows){
   if(row.classList.contains('xv-group-row')&&row.dataset.groupPath){
    if(++groups>maxGroups){reject();this.host.dataset.xvStickyGroupLimited='true';this.onLimit();return}
    let depth:number;
    try{const path:unknown=JSON.parse(row.dataset.groupPath);if(!Array.isArray(path)||!path.length){reject();return}depth=path.length-1}catch{reject();return}
    while(stack.length>depth&&previous)close(previous);
    if(stack.length!==depth){reject();return}
    const span:GroupSpan={key:row.dataset.groupPath,depth,parent:stack.at(-1),header:row,last:row,start:0,end:0,headerHeight:0,footerTop:0,footerBottom:0};
    (this.levels[depth]??=[]).push(span);stack.push(span)
   }else if(row.dataset.xvGroupFooter==='verified'&&row.dataset.groupPath){
    const match=stack.findIndex(g=>g.key===row.dataset.groupPath);
    if(match<0||!previous){reject();return}
    while(stack.length>match+1)close(previous);
    stack[match].footer=row;close(row)
   }
   previous=row
  }
  if(previous)while(stack.length)close(previous);
  if(!groups){this.pendingAnchor=undefined;return}
  this.measure();
  const anchor=this.pendingAnchor;this.pendingAnchor=undefined;
  if(anchor){const span=this.levels.flat().find(g=>g.key===anchor.key);if(span)this.scroll.scrollTop=clamp(span.start-anchor.inset,0,Math.max(0,this.scroll.scrollHeight-this.scroll.clientHeight))}
  this.update()
 }
 /** Measure natural geometry, not already translated positions. ResizeObserver
  * invalidates on real table/head/viewport geometry changes. No scans on stable scroll. */
 private measure(){
  this.resetPlacements();const origin=this.scroll.getBoundingClientRect().top+this.scroll.clientTop-this.scroll.scrollTop,rects=new Map<HTMLTableRowElement,DOMRect>();
  const rect=(r:HTMLTableRowElement)=>{let value=rects.get(r);if(!value){value=r.getBoundingClientRect();rects.set(r,value)}return value};
  for(const level of this.levels)for(const span of level){
   if(!span.header.isConnected||span.header.parentElement!==this.body||!span.last.isConnected){this.levels=[];this.dirty=false;return}
   const header=rect(span.header);span.start=header.top-origin;span.end=rect(span.last).bottom-origin;span.headerHeight=header.height;
   if(span.footer){const footer=rect(span.footer);span.footerTop=footer.top-origin;span.footerBottom=footer.bottom-origin}
  }
  this.dirty=false
 }
 private at(depth:number,point:number):GroupSpan|undefined{
  const level=this.levels[depth];if(!level?.length)return;
  let lo=0,hi=level.length;while(lo<hi){const mid=(lo+hi)>>>1;if(level[mid].start<=point)lo=mid+1;else hi=mid}
  const found=level[lo-1];return found&&point<found.end?found:undefined
 }
 private update(){
  if(this.disposed)return;
  if(this.dirty&&this.levels.length)this.measure();
  if(!this.levels.length||this.scroll.scrollHeight<=this.scroll.clientHeight+epsilon){this.resetPlacements();return}
  // A transformed table row is not a reliable horizontal sticky containing
  // block (Chromium clips its own sticky descendants). Compensate the real
  // header button against the actual scroll offset; no duplicate hit targets.
  this.scroll.style.setProperty('--xv-group-inline-shift',this.scroll.scrollLeft+'px');
  const top=this.scroll.scrollTop+this.head.getBoundingClientRect().height,bottom=this.scroll.scrollTop+this.scroll.clientHeight-this.foot.getBoundingClientRect().height;
  // Reserve the space for at least one data row; never cover every visible row
  // with deeply nested labels. Give one footer room whenever both root labels
  // fit; in a very small viewport the header is prioritized.
  const budget=Math.max(0,bottom-top-Math.max(32,this.rowHeight)),next=new Map<HTMLTableRowElement,Placement>();
  let used=0;
  const headerRoot=this.flags.headers?this.at(0,top+.01):undefined,footerRoot=this.flags.footers?this.at(0,bottom-.01):undefined;
  const rootH=headerRoot?.headerHeight??0,rootF=footerRoot?.footer?footerRoot.footerBottom-footerRoot.footerTop:0;
  const reserve=rootF>0&&rootH>0&&rootH+rootF<=budget&&footerRoot!.footerBottom>bottom?rootF:0;
  if(this.flags.headers){let slot=top,parent:GroupSpan|undefined;
   for(let depth=0;depth<maxStickyDepth;depth++){
    const span=this.at(depth,slot+.01);if(!span||depth>0&&span.parent!==parent||span.headerHeight<=0||span.headerHeight>budget-reserve-used+epsilon)break;
    const place=Math.min(slot,span.end-span.headerHeight),shift=Math.max(0,place-span.start),clip=Math.max(0,slot-place);
    if(clip>=span.headerHeight-epsilon)break;
    if(shift>epsilon)next.set(span.header,{kind:'header',depth,shift,clipTop:clip,clipBottom:0});
    const occupied=span.headerHeight-clip;used+=occupied;slot+=occupied;parent=span;
    // When an outgoing ancestor reaches its own end, let the next branch
    // move naturally underneath; never pin a child across that boundary.
    if(clip>epsilon)break;
   }
  }
  if(this.flags.footers){let slot=bottom,parent:GroupSpan|undefined;
   for(let depth=0;depth<maxStickyDepth;depth++){
    const span=this.at(depth,slot-.01);if(!span?.footer||depth>0&&span.parent!==parent)break;
    const h=span.footerBottom-span.footerTop;if(h<=0||h>budget-used+epsilon)break;
    const place=Math.max(slot,span.start+h),shift=Math.min(0,place-span.footerBottom),clip=Math.max(0,place-slot);
    if(clip>=h-epsilon)break;
    if(shift<-epsilon)next.set(span.footer,{kind:'footer',depth,shift,clipTop:0,clipBottom:clip});
    const occupied=h-clip;used+=occupied;slot-=occupied;parent=span;
    if(clip>epsilon)break
   }
  }
  for(const row of this.active.keys())if(!next.has(row))this.resetRow(row);
  for(const [row,p] of next){
   const old=this.active.get(row);if(!old||old.kind!==p.kind||old.depth!==p.depth||Math.abs(old.shift-p.shift)>.05||Math.abs(old.clipTop-p.clipTop)>.05||Math.abs(old.clipBottom-p.clipBottom)>.05){
    row.dataset.xvGroupSticky=p.kind;row.style.setProperty('--xv-group-shift',p.shift.toFixed(2)+'px');row.style.setProperty('--xv-group-clip-top',p.clipTop.toFixed(2)+'px');row.style.setProperty('--xv-group-clip-bottom',p.clipBottom.toFixed(2)+'px');row.style.setProperty('--xv-group-layer',String(6-p.depth))
   }
  }
  this.active=next
 }
}
