export type Host = HTMLElement | string;
export type Theme = 'default' | 'xom' | 'heroui' | 'antd' | 'daisyui' | 'shadcn' | 'fluent' | 'material' | 'bootstrap' | 'daisy' | 'carbon' | 'ant' | 'mantine';
export interface ThemeOptions {preset?:Theme;mode?:'light'|'dark'|'system';density?:'compact'|'normal';tokens?:Record<`--xv-${string}`,string>}
export interface ThemeState {preset:Theme;mode:'light'|'dark'|'system';resolvedMode:'light'|'dark';density:'compact'|'normal';tokens:Record<`--xv-${string}`,string>}
export function resolveHost(host:Host):HTMLElement{const target=typeof host==='string'?document.querySelector(host):host;if(!(target instanceof HTMLElement))throw new Error('Widget host not found');return target;}
const themeListeners=new WeakMap<HTMLElement,()=>void>();
const effectiveMode=()=>typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark' as const:'light' as const;
export function setTheme(host:Host,options:ThemeOptions):void{
 const node=resolveHost(host);
 if(options.preset)node.dataset.xvTheme=options.preset;
 if(options.mode){
  themeListeners.get(node)?.();themeListeners.delete(node);
  node.dataset.xvModePreference=options.mode;
  if(options.mode==='system'){
   const media=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):undefined;
   node.dataset.xvMode=media?.matches?'dark':'light';
   if(media){const ref=new WeakRef(node);const listener=()=>{const target=ref.deref();if(target)target.dataset.xvMode=media.matches?'dark':'light';else media.removeEventListener('change',listener)};media.addEventListener('change',listener);themeListeners.set(node,()=>media.removeEventListener('change',listener))}
  }else node.dataset.xvMode=options.mode;
 }
 if(options.density)node.dataset.xvDensity=options.density;
 if(options.tokens)for(const [key,value] of Object.entries(options.tokens))if(key.startsWith('--xv-'))node.style.setProperty(key,value)
}
export function getTheme(host:Host):ThemeState{
 const node=resolveHost(host),tokens:ThemeState['tokens']={};
 for(let i=0;i<node.style.length;i++){const k=node.style.item(i);if(k.startsWith('--xv-'))tokens[k as `--xv-${string}`]=node.style.getPropertyValue(k)}
 const mode=node.dataset.xvModePreference==='system'?'system':node.dataset.xvMode==='dark'?'dark':'light';
 return {preset:(node.dataset.xvTheme??'xom') as Theme,mode,resolvedMode:mode==='system'?effectiveMode():mode,density:node.dataset.xvDensity==='compact'?'compact':'normal',tokens}
}
/** Reset only Xóm UI theme settings; unrelated inline styles are preserved. */
export function resetTheme(host:Host):void{
 const node=resolveHost(host);themeListeners.get(node)?.();themeListeners.delete(node);
 delete node.dataset.xvTheme;delete node.dataset.xvMode;delete node.dataset.xvModePreference;delete node.dataset.xvDensity;
 for(const key of Object.keys(getTheme(node).tokens))node.style.removeProperty(key)
}
export function el<K extends keyof HTMLElementTagNameMap>(tag:K,classes='',text?:string):HTMLElementTagNameMap[K]{const n=document.createElement(tag);if(classes)n.className=classes;if(text!==undefined)n.textContent=text;return n}
export function button(text:string,fn?:()=>void,classes='xv-btn'):HTMLButtonElement{const b=el('button',classes,text);b.type='button';if(fn)b.addEventListener('click',fn);return b}
export function icon(name:string):SVGSVGElement{const paths:Record<string,string>={grip:'M8 5h1M8 12h1M8 19h1M15 5h1M15 12h1M15 19h1',pin:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7',pinTop:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7M3 2h18',pinBottom:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7M3 22h18',chevron:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',first:'M5 6v12M18 6l-6 6 6 6',last:'M19 6v12M6 6l6 6-6 6',calendar:'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zm2-2v4m10-4v4M3 9h18m-14 5h2m4 0h2m-8 3h2m4 0h2',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3v6l4 2',more:'M5 12h.1m6.9 0h.1m6.9 0h.1',filter:'M3 4h18l-7 8v6l-4 2v-8z',sortAsc:'M8 20V4m-4 4l4-4 4 4m4 3h4m-4 4h3m-3 4h2',sortDesc:'M8 4v16m-4-4l4 4 4-4m4-12h4m-4 4h3m-3 4h2',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',trash:'M4 6h16m-13 0 1 14h8l1-14m-8 0V3h6v3',edit:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4',check:'M5 12l5 5L20 7',refresh:'M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5m-4 4a8 8 0 0 0 14 5l3-3m0 5v-5h-5',file:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',empty:'M5 4h14l3 8v8H2v-8zm-3 8h6l2 3h4l2-3h6',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 6 6'};const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('width','18');s.setAttribute('height','18');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linejoin','round');s.setAttribute('stroke-linecap','round');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI!,'path');p.setAttribute('d',paths[name]??paths.more);if(name==='more'){for(const cx of [5,12,19]){const dot=document.createElementNS(s.namespaceURI!,'circle');dot.setAttribute('cx',String(cx));dot.setAttribute('cy','12');dot.setAttribute('r','1.35');dot.setAttribute('fill','currentColor');dot.setAttribute('stroke','none');s.append(dot)}}else s.append(p);return s}
export function iconButton(name:string,label:string,fn:()=>void){const b=button('',fn,'xv-btn xv-icon-btn');b.title=label;b.setAttribute('aria-label',label);b.append(icon(name));return b}
let seq=0;export const uid=(prefix='xv')=>`${prefix}-${++seq}`;
/** Overlay lives beside its anchor, is fixed to viewport, and closes on ancestor scroll. */
export class Popup{
 node:HTMLDivElement;private ctl?:AbortController;private onDismiss?:()=>void;
 constructor(private anchor:HTMLElement,role?:string,private dismissExempt?:HTMLElement,private positionAnchor?:HTMLElement){this.node=el('div','xv-popup');this.node.hidden=true;if(role)this.node.setAttribute('role',role);this.node.id=uid('xv-popup');this.anchor.parentElement!.append(this.node)}
 get open(){return !this.node.hidden}
 show(onDismiss?:()=>void){this.onDismiss=onDismiss;if(this.open){this.position();return}this.node.hidden=false;this.position();this.ctl=new AbortController();const signal=this.ctl.signal;document.addEventListener('pointerdown',e=>{if(!(e.target instanceof Node)||this.node.contains(e.target)||this.anchor.contains(e.target)||this.dismissExempt?.contains(e.target))return;this.hide()},{capture:true,signal});document.addEventListener('scroll',e=>{if(e.target instanceof Node&&this.node.contains(e.target))return;if(e.target instanceof Element&&!e.target.contains(this.anchor))return;this.hide()},{capture:true,signal});window.addEventListener('resize',()=>this.hide(),{signal});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.open){e.stopPropagation();this.hide();this.anchor.focus()}},{signal});}
 position(){const r=(this.positionAnchor??this.anchor).getBoundingClientRect();this.node.style.minWidth=`${Math.min(r.width,window.innerWidth-16)}px`;this.node.style.maxWidth=`${window.innerWidth-16}px`;this.node.style.maxHeight=`${Math.max(100,Math.max(r.top-8,window.innerHeight-r.bottom-8))}px`; const rect=this.node.getBoundingClientRect();const above=r.top-8,below=window.innerHeight-r.bottom-8;const top=below>=Math.min(rect.height,260)||below>=above?r.bottom+4:Math.max(8,r.top-rect.height-4);this.node.style.top=`${Math.max(8,top)}px`;this.node.style.left=`${Math.max(8,Math.min(r.left,window.innerWidth-8-rect.width))}px`;}
 hide(){if(!this.open)return;this.node.hidden=true;this.ctl?.abort();this.ctl=undefined;this.onDismiss?.()}
 destroy(){this.hide();this.node.remove()}
}
export function debounce<T extends unknown[]>(fn:(...args:T)=>void,ms:number){let timer:ReturnType<typeof setTimeout>|undefined;const call=(...args:T)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),ms)};call.cancel=()=>clearTimeout(timer);return call}
export function emptyState(label='Không có dữ liệu',description='Thử đổi điều kiện lọc hoặc thêm dữ liệu mới.'):HTMLElement{const n=el('div','xv-empty');const sym=icon('empty');sym.setAttribute('width','48');sym.setAttribute('height','48');n.append(sym,el('strong','',label),el('small','',description));return n}
