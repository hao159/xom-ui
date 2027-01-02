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
export function icon(name:string):SVGSVGElement{const paths:Record<string,string>={columns:'M4 5h16v14H4zm5 0v14m6-14v14',gear:'M10 3h4l.7 3 1.9 1 2.8-1 2 3.5-2.3 2v2l2.3 2-2 3.5-2.8-1-1.9 1-.7 3h-4l-.7-3-1.9-1-2.8 1-2-3.5 2.3-2v-2l-2.3-2 2-3.5 2.8 1 1.9-1zm2 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6',lock:'M6 11h12v9H6zm2 0V7a4 4 0 0 1 8 0v4m-4 3v3',unlock:'M6 11h12v9H6zm2 0V7a4 4 0 0 1 8 0m-4 7v3',grip:'M8 5h1M8 12h1M8 19h1M15 5h1M15 12h1M15 19h1',pin:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7',pinTop:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7M3 2h18',pinBottom:'M9 4h6l-1 7 4 3H6l4-3-1-7zm3 10v7M3 22h18',chevron:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',first:'M5 6v12M18 6l-6 6 6 6',last:'M19 6v12M6 6l6 6-6 6',calendar:'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zm2-2v4m10-4v4M3 9h18m-14 5h2m4 0h2m-8 3h2m4 0h2',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3v6l4 2',more:'M5 12h.1m6.9 0h.1m6.9 0h.1',filter:'M3 4h18l-7 8v6l-4 2v-8z',sortAsc:'M8 20V4m-4 4l4-4 4 4m4 3h4m-4 4h3m-3 4h2',sortDesc:'M8 4v16m-4-4l4 4 4-4m4-12h4m-4 4h3m-3 4h2',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',trash:'M4 6h16m-13 0 1 14h8l1-14m-8 0V3h6v3',edit:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4',check:'M5 12l5 5L20 7',refresh:'M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5m-4 4a8 8 0 0 0 14 5l3-3m0 5v-5h-5',file:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',empty:'M5 4h14l3 8v8H2v-8zm-3 8h6l2 3h4l2-3h6',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 6 6'};const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('width','18');s.setAttribute('height','18');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linejoin','round');s.setAttribute('stroke-linecap','round');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI!,'path');p.setAttribute('d',paths[name]??paths.more);if(name==='more'){for(const cx of [5,12,19]){const dot=document.createElementNS(s.namespaceURI!,'circle');dot.setAttribute('cx',String(cx));dot.setAttribute('cy','12');dot.setAttribute('r','1.35');dot.setAttribute('fill','currentColor');dot.setAttribute('stroke','none');s.append(dot)}}else s.append(p);return s}
export function iconButton(name:string,label:string,fn:()=>void){const b=button('',fn,'xv-btn xv-icon-btn');b.title=label;b.setAttribute('aria-label',label);b.append(icon(name));return b}
let seq=0;export const uid=(prefix='xv')=>`${prefix}-${++seq}`;
export type PopupPoint = `${'top'|'center'|'bottom'} ${'left'|'center'|'right'}`;
export type PopupCollision='fit'|'flip'|'fit fit'|'fit flip'|'flip fit'|'flip flip';
export interface PopupAdjustSize{width?:number;height?:number}
export interface PopupOptions {width?:number;maxHeight?:number;origin?:PopupPoint;position?:PopupPoint;appendTo?:string|HTMLElement;/** Alternate same-document placement anchor; the widget still owns focus and events. */anchor?:string|HTMLElement;/** Native optional clipping/fit boundary; intersects the window. */viewport?:string|HTMLElement;/** Trailing edge margin on each explicit fit axis. */adjustSize?:PopupAdjustSize;/** Native nested animation alias; do not combine with top-level animation. */animation?:false|PopupAnimation;collision?:PopupCollision}
export type PopupSlideDirection='up'|'down'|'left'|'right';
type PopupEffectList<E extends string>=E|`${E} ${E}`|`${E} ${E} ${E}`;
export type PopupOpenEffects=PopupEffectList<'fadeIn'|'zoom:in'|`slideIn:${PopupSlideDirection}`>;
export type PopupCloseEffects=PopupEffectList<'fadeOut'|'zoom:out'|`slideOut:${PopupSlideDirection}`>;
export interface PopupAnimation {open?:false|{duration?:number;effects?:PopupOpenEffects};close?:false|{duration?:number;effects?:PopupCloseEffects}}
function popupEffects(raw:unknown,phase:'open'|'close'){
 const opening=phase==='open',fallback=opening?'fadeIn':'fadeOut';
 if(raw===undefined)raw=fallback;
 if(typeof raw!=='string'||raw.length>80||!raw.trim())throw new RangeError('Invalid popup animation effect');
 let fade=false,zoom=false,slide:PopupSlideDirection|undefined;
 for(const token of raw.trim().split(/ +/)){if(token===fallback&&!fade){fade=true;continue}if(token===(opening?'zoom:in':'zoom:out')&&!zoom){zoom=true;continue}const match=token.match(opening?/^slideIn:(up|down|left|right)$/:/^slideOut:(up|down|left|right)$/);if(match&&!slide){slide=match[1] as PopupSlideDirection;continue}throw new RangeError('Invalid popup animation effect')}
 return {fade,zoom,slide}
}

export type AdaptiveMode='none'|'auto'|'always';
export interface PopupWidgetOptions {popup?:PopupOptions;animation?:false|PopupAnimation;adaptiveMode?:AdaptiveMode;adaptiveTitle?:string;adaptiveSubtitle?:string}
const pointPattern=/^(top|center|bottom) (left|center|right)$/;
const collisionPattern=/^(fit|flip)( (fit|flip))?$/;
function resolvePopupTarget(value:string|HTMLElement):HTMLElement {
 let target:Element|undefined;
 if(typeof value==='string'){
  if(!value.trim()||value.length>256)throw new RangeError('Invalid popup appendTo selector');
  const matches=document.querySelectorAll(value);if(matches.length!==1)throw new RangeError('Popup appendTo must identify exactly one existing element');target=matches[0]
 }else target=value;
 if(!(target instanceof HTMLElement)||target.ownerDocument!==document||!target.isConnected||target!==document.body&&(!document.body.contains(target)||target.matches('input,textarea,select,option,img,br,hr,meta,link,script,style,iframe,canvas,video,audio,object,embed,template')))throw new RangeError('Popup appendTo must be a connected container in this document');
 return target
}
function resolvePopupAnchor(value:string|HTMLElement):HTMLElement{
 let target:Element|undefined;
 if(typeof value==='string'){if(!value.trim()||value.length>256)throw RangeError('Invalid popup anchor selector');const matches=document.querySelectorAll(value);if(matches.length!==1)throw RangeError('Popup anchor must identify exactly one element');target=matches[0]}else target=value;
 if(!(target instanceof HTMLElement)||target.ownerDocument!==document||!target.isConnected||!document.body.contains(target)||target.matches('script,style,meta,link,template,iframe,object,embed'))throw RangeError('Popup anchor must be a connected element in this document');
 return target
}
function popupPlainOptions(value:unknown,keys:readonly string[]):boolean{
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)return false;
 return Reflect.ownKeys(value).every(key=>{const d=Object.getOwnPropertyDescriptor(value,key)!;return typeof key==='string'&&keys.includes(key)&&d.enumerable&&'value'in d})
}
export function validatePopupOptions(opts:PopupWidgetOptions & {autoWidth?:boolean}){
 const p=opts.popup;
 if(opts.adaptiveMode!==undefined&&!['none','auto','always'].includes(opts.adaptiveMode)||[opts.adaptiveTitle,opts.adaptiveSubtitle].some(v=>v!==undefined&&typeof v!=='string'))throw new TypeError('Invalid adaptive popup options');
 if(p!==undefined&&(!popupPlainOptions(p,['width','maxHeight','origin','position','appendTo','anchor','viewport','adjustSize','animation','collision'])||[p.width,p.maxHeight].some(v=>v!==undefined&&(!Number.isFinite(v)||v<32||v>10000))||[p.origin,p.position].some(v=>v!==undefined&&(typeof v!=='string'||!pointPattern.test(v)))))throw new RangeError('Invalid popup options');
 if(p?.collision!==undefined&&(typeof p.collision!=='string'||!collisionPattern.test(p.collision)))throw new RangeError('Invalid popup collision');
 if(p?.appendTo!==undefined)resolvePopupTarget(p.appendTo);
 if(p?.anchor!==undefined)resolvePopupAnchor(p.anchor);
 if(p?.viewport!==undefined)resolvePopupTarget(p.viewport);
 if(p?.adjustSize!==undefined&&(!popupPlainOptions(p.adjustSize,['width','height'])||[p.adjustSize.width,p.adjustSize.height].some(v=>v!==undefined&&(!Number.isFinite(v)||v<0||v>10000))))throw RangeError('Invalid popup adjustSize');
 if(p?.animation!==undefined&&opts.animation!==undefined)throw TypeError('Provide popup.animation or animation, not both');
 const a=p?.animation!==undefined?p.animation:opts.animation;
 if(a!==undefined&&a!==false){if(!popupPlainOptions(a,['open','close']))throw new RangeError('Invalid popup animation');for(const [name,v] of Object.entries(a)){if(v===false||v===undefined)continue;if(!popupPlainOptions(v,['duration','effects'])||v.duration!==undefined&&(!Number.isFinite(v.duration)||v.duration<0||v.duration>1000))throw new RangeError('Invalid popup animation effect');popupEffects(v.effects,name==='open'?'open':'close')}}
 if(opts.autoWidth!==undefined&&typeof opts.autoWidth!=='boolean')throw new RangeError('Invalid autoWidth');
}
/** Default overlays keep their existing placement. Opt-in point positioning fits within the viewport. */
export type PopupCloseReason='api'|'selection'|'keyboard'|'toggle'|'outside'|'backdrop'|'dismiss-button';
// Only currently open overlays; removed synchronously on hide/dispose. A
// nested adornment's portal remains logically inside its owner's control.
const activePopupAnchors=new Map<HTMLElement,HTMLElement>();
let adaptiveRelocationDepth=0;
export class Popup{
 node:HTMLDivElement;private ctl?:AbortController;private onDismiss?:(reason:PopupCloseReason,focusWasInside:boolean)=>void;private beforeDismiss?:(reason:PopupCloseReason)=>boolean;private decidingClose=false;private config?:PopupOptions;private animation?:false|PopupAnimation;private autoWidth=false;private motion?:Animation;private closing=false;private adaptiveMode:AdaptiveMode;private adaptiveContentOnly=false;private adaptiveTitle?:string;private adaptiveSubtitle?:string;private adaptive?:{dialog:HTMLDialogElement;placeholder:HTMLElement;control:HTMLElement;children:Element[];role:string|null;previousFocus:HTMLElement|null};private localRelocating=false;get relocating(){return this.localRelocating||adaptiveRelocationDepth>0}private disposed=false;private suppressedKeydowns=new WeakSet<KeyboardEvent>();private portalHome:HTMLElement;private portalTarget?:HTMLElement;private portalDialog?:Element|null;private portalObserver?:MutationObserver;private portalRaf?:number;private placementAnchor?:HTMLElement;private activePlacementAnchor?:HTMLElement;private placementViewport?:HTMLElement;private activePlacementViewport?:HTMLElement;private placementObserver?:MutationObserver;private placementResize?:ResizeObserver;private placementRaf?:number;private portalStyle=new Map<string,{value:string;priority:string}>();
 /** The owning widget has handled this keystroke. */
 suppressKeydown(event:KeyboardEvent){this.suppressedKeydowns.add(event)}
 get isAdaptive(){return !!this.adaptive}
 /** Keep the actual relocated control and title synchronized without closing or recreating Popup. */
 refreshFieldPresentation(host:HTMLElement){
  const state=this.adaptive;
  if(state&&(!this.adaptiveContentOnly||this.node.dataset.xvChoicePopupFilter==='true')){
   for(const key of ['xvSize','xvRounded','xvFill'] as const){if(host.dataset[key]===undefined)delete state.dialog.dataset[key];else state.dialog.dataset[key]=host.dataset[key]}
   const title=state.dialog.querySelector<HTMLElement>('.xv-adaptive-title');if(title)title.textContent=this.adaptiveTitle??this.anchor.getAttribute('aria-label')??'Chọn giá trị';
   if(this.anchor instanceof HTMLInputElement)state.placeholder.textContent=this.anchor.value||this.anchor.placeholder;
  }
  if(this.open){if(this.portalTarget)this.syncPortalStyles();this.position()}
 }

 get adaptiveAvailable(){return this.shouldAdapt()}
 private shouldAdapt(){return (this.adaptiveMode==='always'||this.adaptiveMode==='auto'&&window.innerWidth<=768)&&typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'}
 private enterAdaptive(){
  const control=this.anchor.parentElement!,host=this.adaptiveContentOnly?control:control.parentElement!;const children=this.adaptiveContentOnly?[]:[...host.children],previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null,placeholder=el('div','xv-adaptive-placeholder');
  if(this.adaptiveContentOnly)placeholder.hidden=true;else placeholder.style.height=host.getBoundingClientRect().height+'px';placeholder.setAttribute('aria-hidden','true');const current=this.anchor instanceof HTMLInputElement?(this.anchor.value||this.anchor.placeholder):'';placeholder.textContent=current;const dialog=el('dialog',this.adaptiveContentOnly?'xv-adaptive xv-adaptive-content-only':'xv-adaptive '+host.className);if(!this.adaptiveContentOnly)for(const [k,v] of Object.entries(host.dataset))if(v!==undefined)dialog.dataset[k]=v;
  dialog.dataset.xvAdaptiveMode=this.adaptiveMode;const header=el('header','xv-adaptive-header'),words=el('div','xv-adaptive-words'),title=el('strong','xv-adaptive-title',this.adaptiveTitle??this.anchor.getAttribute('aria-label')??'Chọn giá trị');title.id=uid('xv-adaptive-title');dialog.setAttribute('aria-labelledby',title.id);words.append(title);if(this.adaptiveSubtitle!==undefined){const sub=el('small','xv-adaptive-subtitle',this.adaptiveSubtitle);sub.id=uid('xv-adaptive-subtitle');words.append(sub);dialog.setAttribute('aria-describedby',sub.id)}const close=iconButton('close','Đóng',()=>this.hide(false,'dismiss-button'));header.append(words,close);dialog.append(header);
  const role=this.node.getAttribute('role');this.adaptive={dialog,placeholder,control,children,role,previousFocus};this.localRelocating=true;adaptiveRelocationDepth++;
  const input=this.anchor instanceof HTMLInputElement?this.anchor:null,selection=input&&previousFocus===input?[input.selectionStart,input.selectionEnd,input.selectionDirection] as const:null;
  try{host.insertBefore(placeholder,this.adaptiveContentOnly?this.node:control);host.append(dialog);dialog.append(...children);dialog.append(this.node);if(role==='dialog')this.node.setAttribute('role','group');dialog.showModal();if(!this.adaptiveContentOnly&&previousFocus===this.anchor){this.anchor.focus({preventScroll:true});if(input&&selection&&selection[0]!==null&&selection[1]!==null)input.setSelectionRange(selection[0],selection[1],selection[2]??'none')}else close.focus({preventScroll:true})}catch(error){this.leaveAdaptive(false);throw error}finally{this.localRelocating=false;adaptiveRelocationDepth--}
 }
 private leaveAdaptive(restoreFocus=true){
  const state=this.adaptive;if(!state)return;this.adaptive=undefined;const {dialog,placeholder,control,children,role,previousFocus}=state;this.localRelocating=true;adaptiveRelocationDepth++;try{const parent=placeholder.parentElement;if(parent){for(const child of children)parent.insertBefore(child,placeholder);control.append(this.node)}if(role===null)this.node.removeAttribute('role');else this.node.setAttribute('role',role);if(dialog.open)dialog.close();dialog.remove();placeholder.remove();if(restoreFocus){const target=role==='dialog'&&previousFocus&&control.contains(previousFocus)?previousFocus:this.anchor;if(target.isConnected)target.focus({preventScroll:true})}}finally{this.localRelocating=false;adaptiveRelocationDepth--}
 }
 constructor(private anchor:HTMLElement,role?:string,private dismissExempt?:HTMLElement,private positionAnchor?:HTMLElement,opts:PopupWidgetOptions & {autoWidth?:boolean;adaptiveContentOnly?:boolean}={}){validatePopupOptions(opts);if(opts.adaptiveContentOnly!==undefined&&typeof opts.adaptiveContentOnly!=='boolean')throw Error('Invalid adaptiveContentOnly');this.adaptiveContentOnly=opts.adaptiveContentOnly===true;this.adaptiveMode=opts.adaptiveMode??'none';this.adaptiveTitle=opts.adaptiveTitle;this.adaptiveSubtitle=opts.adaptiveSubtitle;this.config=opts.popup&&{...opts.popup,adjustSize:opts.popup.adjustSize&&{...opts.popup.adjustSize}};this.placementViewport=opts.popup?.viewport===undefined?undefined:resolvePopupTarget(opts.popup.viewport);this.placementAnchor=opts.popup?.anchor===undefined?undefined:resolvePopupAnchor(opts.popup.anchor);const animation=opts.popup?.animation!==undefined?opts.popup.animation:opts.animation;this.animation=animation&&{open:animation.open&&{...animation.open},close:animation.close&&{...animation.close}};this.autoWidth=opts.autoWidth===true;this.node=el('div','xv-popup');this.node.hidden=true;if(role)this.node.setAttribute('role',role);this.node.id=uid('xv-popup');this.portalHome=this.anchor.parentElement!;this.portalHome.append(this.node);if(this.autoWidth)this.node.dataset.xvAutoWidth='true'}
 private usablePlacementAnchor(target:HTMLElement):boolean{
  if(!target.isConnected||target.ownerDocument!==document||target.closest('[inert],[hidden]')||target.closest('dialog[open]')!==this.anchor.closest('dialog[open]')||this.node.contains(target))return false;
  const r=target.getBoundingClientRect();return r.width>0&&r.height>0&&Number.isFinite(r.left)&&Number.isFinite(r.top)
 }
 private viewportBounds(target:HTMLElement){
  if(!this.usablePlacementAnchor(target))return undefined;
  const r=target.getBoundingClientRect(),sx=target.offsetWidth?r.width/target.offsetWidth:1,sy=target.offsetHeight?r.height/target.offsetHeight:1;
  const x=r.left+target.clientLeft*sx,y=r.top+target.clientTop*sy,left=Math.max(0,x),top=Math.max(0,y),right=Math.min(window.innerWidth,x+target.clientWidth*sx),bottom=Math.min(window.innerHeight,y+target.clientHeight*sy);
  return right-left>16&&bottom-top>16?{left,top,right,bottom}:undefined
 }
 private enterPlacement(){
  const target=this.placementAnchor,viewport=this.placementViewport;
  if(target&&this.usablePlacementAnchor(target))this.activePlacementAnchor=target;
  if(viewport&&this.viewportBounds(viewport))this.activePlacementViewport=viewport;
  if(!this.activePlacementAnchor&&!this.activePlacementViewport)return;
  const changed=()=>{const active=this.activePlacementAnchor,boundary=this.activePlacementViewport;if(!active&&!boundary)return;if(!this.anchor.isConnected||active&&!this.usablePlacementAnchor(active)||boundary&&!this.viewportBounds(boundary)){this.hide(true);return}if(this.placementRaf===undefined)this.placementRaf=requestAnimationFrame(()=>{this.placementRaf=undefined;if(this.open&&(this.activePlacementAnchor||this.activePlacementViewport))this.position()})};
  this.placementObserver=new MutationObserver(changed);const visited=new Set<Node>();
  for(const first of [this.activePlacementAnchor,this.activePlacementViewport,this.anchor])for(let current:HTMLElement|null=first??null;current&&!visited.has(current)&&visited.size<128;current=current.parentElement){visited.add(current);this.placementObserver.observe(current,{childList:true,attributes:true,attributeFilter:['style','class','hidden','open','inert']})}
  this.placementResize=new ResizeObserver(changed);if(this.activePlacementAnchor)this.placementResize.observe(this.activePlacementAnchor);if(this.activePlacementViewport&&this.activePlacementViewport!==this.activePlacementAnchor)this.placementResize.observe(this.activePlacementViewport)
 }
 private leavePlacement(){this.activePlacementAnchor=undefined;this.activePlacementViewport=undefined;this.placementObserver?.disconnect();this.placementObserver=undefined;this.placementResize?.disconnect();this.placementResize=undefined;if(this.placementRaf!==undefined)cancelAnimationFrame(this.placementRaf);this.placementRaf=undefined}
 private enterPortal(){
  if(this.config?.appendTo===undefined)return;
  let target:HTMLElement;try{target=resolvePopupTarget(this.config.appendTo)}catch{return}
  // A portal must remain in the same top-layer modal scope as its control.
  // React/consumer remounts and unsafe targets fall back to the original host.
  if(target===this.portalHome||target===this.anchor||this.anchor.contains(target)||this.node.contains(target)||target.closest('[inert]')||target.closest('dialog[open]')!==this.anchor.closest('dialog[open]'))return;
  this.portalTarget=target;this.portalDialog=target.closest('dialog[open]');this.syncPortalStyles();this.node.dataset.xvPortaled='true';target.append(this.node);
  this.portalObserver=new MutationObserver(()=>{if(!this.portalTarget)return;if(!this.anchor.isConnected||!this.portalTarget.isConnected||!this.portalTarget.contains(this.node)||this.portalTarget.closest('[inert]')||this.portalTarget.closest('dialog[open]')!==this.portalDialog||this.anchor.closest('dialog[open]')!==this.portalDialog){this.hide(true);return}if(this.portalRaf===undefined)this.portalRaf=requestAnimationFrame(()=>{this.portalRaf=undefined;if(this.portalTarget&&this.open){this.syncPortalStyles();this.position()}})});
  const visited=new Set<Node>();for(const first of [this.anchor,target])for(let current:HTMLElement|null=first;current&&!visited.has(current)&&visited.size<128;current=current.parentElement){visited.add(current);this.portalObserver.observe(current,{childList:true,attributes:true,attributeFilter:['data-xv-theme','data-xv-mode','data-xv-density','class','style','open','inert']})}
 }
 private syncPortalStyles(){
  if(!this.portalTarget)return;
  const style=getComputedStyle(this.anchor),keys=new Set(['font-family','font-size','font-weight','line-height','color-scheme','direction']);
  for(let i=0;i<style.length;i++)if(style[i].startsWith('--xv-'))keys.add(style[i]);for(const key of this.portalStyle.keys())keys.add(key);
  for(const key of keys){if(!this.portalStyle.has(key))this.portalStyle.set(key,{value:this.node.style.getPropertyValue(key),priority:this.node.style.getPropertyPriority(key)});const value=style.getPropertyValue(key);if(value){if(this.node.style.getPropertyValue(key)!==value)this.node.style.setProperty(key,value)}else if(this.node.style.getPropertyValue(key))this.node.style.removeProperty(key)}
 }
 private restorePortal(){
  if(!this.portalTarget)return;
  this.portalObserver?.disconnect();this.portalObserver=undefined;if(this.portalRaf!==undefined)cancelAnimationFrame(this.portalRaf);this.portalRaf=undefined;
  this.portalTarget=undefined;this.portalDialog=undefined;
  for(const [key,old] of this.portalStyle){if(old.value)this.node.style.setProperty(key,old.value,old.priority);else this.node.style.removeProperty(key)}this.portalStyle.clear();
  delete this.node.dataset.xvPortaled;
  this.portalHome.append(this.node)
 }
 /** Convert fixed-position CSS coordinates to viewport pixels in a translated/scaled containing block. */
 private portalFrame(){
  if(!this.portalTarget)return null;
  const node=this.node,oldTransform=node.style.getPropertyValue('transform'),priority=node.style.getPropertyPriority('transform'),moving=this.motion?.playState==='running'||this.motion?.playState==='paused';
  // Measure the portal coordinate frame, not its animated translation/zoom.
  // An important local override only lasts for synchronous geometry reads.
  if(moving)node.style.setProperty('transform','none','important');
  let origin:DOMRect,x:DOMRect,y:DOMRect;
  try{node.style.left='0px';node.style.top='0px';origin=node.getBoundingClientRect();node.style.left='64px';x=node.getBoundingClientRect();node.style.left='0px';node.style.top='64px';y=node.getBoundingClientRect();node.style.top='0px'}
  finally{if(moving){if(oldTransform)node.style.setProperty('transform',oldTransform,priority);else node.style.removeProperty('transform')}}
  const sx=(x.left-origin.left)/64,sy=(y.top-origin.top)/64;
  if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<=.01||sy<=.01||Math.abs(x.top-origin.top)>.1||Math.abs(y.left-origin.left)>.1){this.restorePortal();return null}
  return {left:origin.left,top:origin.top,sx,sy}
 }
 get open(){return !this.node.hidden&&!this.closing}
 private animate(which:'open'|'close'){
  const cfg=this.animation&&this.animation[which];if(!cfg||matchMedia('(prefers-reduced-motion: reduce)').matches||!this.node.animate)return;const duration=cfg.duration??120;if(!duration)return;
  const {fade,zoom,slide}=popupEffects(cfg.effects,which),opening=which==='open',rest:Keyframe={},edge:Keyframe={};
  if(fade){rest.opacity=1;edge.opacity=0}
  if(zoom||slide){
   const distance=Math.min(32,Math.max(8,(slide==='left'||slide==='right'?this.node.offsetWidth:this.node.offsetHeight)*.12));
   const sign=opening?-1:1,dx=slide==='left'?-distance*sign:slide==='right'?distance*sign:0,dy=slide==='up'?-distance*sign:slide==='down'?distance*sign:0;
   rest.transform='translate(0px, 0px) scale(1)';edge.transform=`translate(${dx}px, ${dy}px) scale(${zoom ? .94 : 1})`;rest.transformOrigin=edge.transformOrigin='center center';
  }
  return this.node.animate(opening?[edge,rest]:[rest,edge],{duration,easing:'ease-out'})
 }
 private ownsAdornedTarget(target:EventTarget|null,anchorToo=false){
  if(!(target instanceof Node)||!this.dismissExempt)return false;
  for(const [node,anchor] of activePopupAnchors){
   const slot=anchor.closest('[data-xv-interactive-adornment=true]');
   if(node===this.node||!slot||!this.dismissExempt.contains(slot))continue;
   if(node.contains(target)||anchorToo&&anchor.parentElement?.contains(target))return true
  }
  return false
 }
 show(onDismiss?:(reason:PopupCloseReason,focusWasInside:boolean)=>void,beforeDismiss?:(reason:PopupCloseReason)=>boolean){
  if(this.disposed)return;this.onDismiss=onDismiss;this.beforeDismiss=beforeDismiss;if(this.open){this.position();return}
  this.motion?.cancel();this.closing=false;this.restorePortal();this.node.inert=false;this.node.hidden=false;
  // An owned nested native widget can open while its outer choice popup is
  // open. Explicitly layer child above the parent, including local/portaled
  // popup DOM, without raising unrelated overlays.
  let depth=0;for(let node=this.anchor.parentElement;node;node=node.parentElement)if(node.matches('[data-xv-interactive-adornment=true]'))depth++;
  if(depth)this.node.style.zIndex=String(5000+Math.min(depth,8));else this.node.style.removeProperty('z-index');
  if(this.shouldAdapt()){try{this.enterAdaptive()}catch(error){this.node.hidden=true;throw error}}else{this.enterPortal();this.enterPlacement()}
  this.position();this.motion=this.animate('open');this.ctl=new AbortController();const signal=this.ctl.signal;activePopupAnchors.set(this.node,this.anchor);
  const dialog=this.adaptive?.dialog;
  if(dialog){
   dialog.addEventListener('cancel',e=>{e.preventDefault();this.hide(false,'keyboard')},{signal});
   dialog.addEventListener('close',()=>{if(this.adaptive?.dialog===dialog)this.hide(true)},{signal});
   dialog.addEventListener('pointerdown',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.hide(false,'backdrop')},{signal});
   window.addEventListener('resize',()=>{if(!this.shouldAdapt())this.hide(true);else this.position()},{signal});window.visualViewport?.addEventListener('resize',()=>this.position(),{signal});window.visualViewport?.addEventListener('scroll',()=>this.position(),{signal});
  }else{
   document.addEventListener('pointerdown',e=>{if(!(e.target instanceof Node)||this.node.contains(e.target)||this.anchor.contains(e.target)||this.dismissExempt?.contains(e.target)||this.activePlacementAnchor!==document.body&&this.activePlacementAnchor?.contains(e.target)||this.ownsAdornedTarget(e.target))return;this.hide(false,'outside');if(this.open&&this.beforeDismiss)e.preventDefault()},{capture:true,signal});
   document.addEventListener('scroll',e=>{if(e.target instanceof Node&&this.node.contains(e.target))return;if(e.target instanceof Element&&!e.target.contains(this.anchor)&&!(this.portalTarget&&e.target.contains(this.portalTarget))&&!(this.activePlacementAnchor&&e.target.contains(this.activePlacementAnchor))&&!(this.activePlacementViewport&&e.target.contains(this.activePlacementViewport)))return;this.hide(true)},{capture:true,signal});
   window.addEventListener('resize',()=>this.hide(true),{signal});
  }
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&this.open&&!e.isComposing&&e.keyCode!==229&&!e.defaultPrevented&&!this.suppressedKeydowns.has(e)&&!this.ownsAdornedTarget(e.target,true)){e.preventDefault();e.stopPropagation();this.hide(false,'keyboard');if(!dialog)this.anchor.focus()}};if(dialog)dialog.addEventListener('keydown',escape,{signal});else document.addEventListener('keydown',escape,{signal});
 }
 private collisionAxis(anchorStart:number,anchorSize:number,size:number,origin:number,point:number,mode:'fit'|'flip',low:number,high:number,adjustment=0){
  const start=anchorStart+anchorSize*origin-size*point;
  if(mode==='fit')return Math.max(low,Math.min(start,high-size-adjustment));
  const overflow=(n:number)=>Math.max(0,low-n)+Math.max(0,n+size-high);
  const flipped=anchorStart+anchorSize*(1-origin)-size*(1-point);
  return overflow(flipped)<overflow(start)?flipped:start
 }
 position(){if(this.adaptive){const viewport=window.visualViewport,dialog=this.adaptive.dialog;if(viewport){dialog.style.setProperty('--xv-adaptive-height',Math.max(1,viewport.height)+'px');dialog.style.setProperty('--xv-adaptive-bottom',Math.max(0,window.innerHeight-viewport.offsetTop-viewport.height)+'px')}return}
  const r=(this.activePlacementAnchor??this.positionAnchor??this.anchor).getBoundingClientRect(),p=this.config,frame=this.portalFrame(),sx=frame?.sx??1,sy=frame?.sy??1;
  const bounds=(this.activePlacementViewport&&this.viewportBounds(this.activePlacementViewport))||{left:0,top:0,right:window.innerWidth,bottom:window.innerHeight};
  const lowX=bounds.left+8,highX=bounds.right-8,lowY=bounds.top+8,highY=bounds.bottom-8;
  const axes=p?.collision?.split(' ') as ['fit'|'flip',('fit'|'flip')?]|undefined,vertical=axes?.[0],horizontal=axes?.[1]??vertical;
  // Adjustment is a trailing-edge margin, only on explicitly fitted axes.
  const adjustX=horizontal==='fit'?Math.min(p?.adjustSize?.width??0,Math.max(0,highX-lowX-1)):0,adjustY=vertical==='fit'?Math.min(p?.adjustSize?.height??0,Math.max(0,highY-lowY-1)):0;
  const limit=Math.max(1,highX-lowX-adjustX);this.node.style.minWidth=`${Math.min(p?.width??r.width,limit)/sx}px`;this.node.style.maxWidth=`${limit/sx}px`;
  const gap=4,above=r.top-lowY,below=highY-r.bottom,fitAbove=above-gap,fitBelow=below-gap;
  const heightLimit=p?.collision?Math.max(1,highY-lowY-adjustY):Math.min(Math.max(1,highY-lowY),Math.max(100,Math.max(p?.origin||p?.position?above:fitAbove,p?.origin||p?.position?below:fitBelow)));
  this.node.style.maxHeight=`${Math.min(p?.maxHeight??Infinity,heightLimit)/sy}px`;
  if(p||this.autoWidth){this.node.style.boxSizing='border-box';this.node.style.width=p?.width!==undefined?`${Math.min(p.width,limit)/sx}px`:this.autoWidth?'max-content':''}
  const measured=this.node.getBoundingClientRect();let rect={width:measured.width,height:measured.height};if(this.motion?.playState==='running'||this.motion?.playState==='paused'){const transform=getComputedStyle(this.node).transform;if(transform!=='none')rect={width:this.node.offsetWidth*sx,height:this.node.offsetHeight*sy}}let top=fitBelow>=rect.height||fitAbove<rect.height&&fitBelow>=fitAbove?r.bottom+gap:r.top-rect.height-gap,left=r.left;
  const [oy,ox]=(p?.origin??'bottom left').split(' '),[py,px]=(p?.position??'top left').split(' '),v=(x:string)=>x==='top'?0:x==='bottom'?1:.5,h=(x:string)=>x==='left'?0:x==='right'?1:.5;
  if(vertical&&horizontal){
   top=this.collisionAxis(r.top,r.height,rect.height,v(oy),v(py),vertical,lowY,highY,adjustY);
   left=this.collisionAxis(r.left,r.width,rect.width,h(ox),h(px),horizontal,lowX,highX,adjustX)
  }else{
   if(p?.origin||p?.position){top=r.top+r.height*v(oy)-rect.height*v(py);left=r.left+r.width*h(ox)-rect.width*h(px);if(oy==='bottom'&&py==='top'&&top+rect.height>highY&&above>=rect.height)top=r.top-rect.height;else if(oy==='top'&&py==='bottom'&&top<lowY&&below>=rect.height)top=r.bottom;top=Math.min(top,highY-rect.height)}else{top=Math.min(top,highY-rect.height)}
   top=Math.max(lowY,top);left=Math.max(lowX,Math.min(left,highX-rect.width))
  }
  this.node.style.top=`${(top-(frame?.top??0))/sy}px`;this.node.style.left=`${(left-(frame?.left??0))/sx}px`
 }
 hide(immediate=false,reason:PopupCloseReason='api'){if(!immediate&&this.open&&this.beforeDismiss){if(this.decidingClose)return;this.decidingClose=true;try{if(!this.beforeDismiss(reason))return}finally{this.decidingClose=false}}activePopupAnchors.delete(this.node);this.leavePlacement();if(!this.open){if(immediate&&this.closing){this.motion?.cancel();this.closing=false;this.node.hidden=true;this.restorePortal()}return}const focusWasInside=this.node.contains(document.activeElement),focusPortal=!!this.portalTarget&&reason!=='outside'&&focusWasInside;this.ctl?.abort();this.ctl=undefined;this.motion?.cancel();this.node.inert=true;this.closing=true;
  if(this.adaptive){this.node.hidden=true;this.leaveAdaptive(!this.disposed);this.closing=false;this.onDismiss?.(reason,focusWasInside);return}
  const motion=immediate?undefined:this.animate('close');this.motion=motion;if(motion){motion.finished.then(()=>{if(this.motion===motion&&this.closing){this.node.hidden=true;this.closing=false;this.restorePortal()}},()=>{})}else{this.node.hidden=true;this.closing=false;this.restorePortal()}if(focusPortal&&!this.disposed&&this.anchor.isConnected&&!(this.anchor instanceof HTMLInputElement&&this.anchor.disabled))this.anchor.focus({preventScroll:true});this.onDismiss?.(reason,focusWasInside)
 }
 destroy(){this.disposed=true;activePopupAnchors.delete(this.node);this.hide(true);this.motion?.cancel();this.node.remove()}
}
export function debounce<T extends unknown[]>(fn:(...args:T)=>void,ms:number){let timer:ReturnType<typeof setTimeout>|undefined;const call=(...args:T)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),ms)};call.cancel=()=>clearTimeout(timer);return call}
export function emptyState(label='Không có dữ liệu',description='Thử đổi điều kiện lọc hoặc thêm dữ liệu mới.'):HTMLElement{const n=el('div','xv-empty');const sym=icon('empty');sym.setAttribute('width','48');sym.setAttribute('height','48');n.append(sym,el('strong','',label),el('small','',description));return n}
