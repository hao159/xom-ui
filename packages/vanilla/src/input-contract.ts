import {safeHtmlTemplate} from './safe-template.js';
/** Shared vocabulary for independently composed native inputs. */
export type InputSize='small'|'medium'|'large';
export type InputRounded='none'|'small'|'medium'|'large'|'full';
export type InputFillMode='solid'|'outline'|'flat';
export type InputMode='none'|'text'|'decimal'|'numeric'|'tel'|'search'|'email'|'url';
export interface InputAppearanceOptions{
 size?:InputSize;rounded?:InputRounded;fillMode?:InputFillMode;inputMode?:InputMode;
}
/** Shared field options, not a prescription for component-specific validation. */
export interface InputFieldOptions extends InputAppearanceOptions{
 label?:string;placeholder?:string;disabled?:boolean;readonly?:boolean;
}
/** Live field-only patch. Omitted/undefined leaves unchanged, null restores component default. */
export type InputFieldPatch={ [K in keyof InputFieldOptions]?:InputFieldOptions[K]|null };
/** Structural lifecycle: consumers can manage different native controls together. */
export interface WidgetLifecycle{
 readonly element:HTMLElement;
 focus():void;
 enable(value?:boolean):void;
 setReadonly(value?:boolean):void;
 readonly(value?:boolean):void;
 destroy():void;
}
/** Programmatic setValue is silent unless emit is explicitly true. */
export interface ValueWidget<V> extends WidgetLifecycle{
 readonly input:HTMLInputElement;
 value():V;
 setValue(value:V,emit?:boolean):void;
}
export interface ValidatedValueWidget<V> extends ValueWidget<V>{valid():boolean}
/** Opt-in live field configuration capability; existing ValueWidget implementers stay compatible. */
export interface FieldConfigurable{getFieldOptions():InputFieldOptions;setFieldOptions(patch:InputFieldPatch):void}
export interface ConfigurableValueWidget<V> extends ValueWidget<V>,FieldConfigurable{}
/** Typed committed change context shared without weakening value identity. */
export interface WidgetValueChangeEvent<S,V,Source extends string>{
 readonly sender:S;readonly previous:V;readonly value:V;readonly source:Source;
}
const appearanceValues={
 size:['small','medium','large'],
 rounded:['none','small','medium','large','full'],
 fillMode:['solid','outline','flat'],
 inputMode:['none','text','decimal','numeric','tel','search','email','url']
} as const;
type AppearanceKey=keyof typeof appearanceValues;
const appearanceKeys=Object.keys(appearanceValues) as AppearanceKey[];
export function validateInputAppearance(opts:InputAppearanceOptions,context='input'){
 for(const key of appearanceKeys){const v=opts[key];if(v!==undefined&&!(appearanceValues[key] as readonly unknown[]).includes(v))throw RangeError('Invalid '+context+' appearance: '+key)}
}
/** Strict detached projection for a nested shared preset, never arbitrary widget configuration. */
export function snapshotInputAppearance(value:InputAppearanceOptions|undefined):InputAppearanceOptions{
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw TypeError('Invalid inputAppearance object');
 const result:InputAppearanceOptions={};
 for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!appearanceKeys.includes(key as AppearanceKey)||!d||!('value' in d))throw TypeError('Invalid inputAppearance option');if(d.value!==undefined)Object.defineProperty(result,key,{value:d.value,enumerable:true,writable:true,configurable:true})}
 validateInputAppearance(result,'shared input');return result
}
const fieldKeys=[...appearanceKeys,'label','placeholder','disabled','readonly'] as const;
type FieldKey=typeof fieldKeys[number];
/** Requested field state only, not an arbitrary clone of component/source options. */
export function fieldOptionsSnapshot(opts:InputFieldOptions,disabled:boolean,readonly:boolean):InputFieldOptions{
 const result:InputFieldOptions={disabled,readonly};for(const key of [...appearanceKeys,'label','placeholder'] as const){const value=opts[key];if(value!==undefined)Object.defineProperty(result,key,{value,enumerable:true,writable:true,configurable:true})}return result
}
/** Validate every own data property before publishing any changes. */
export function mergeFieldOptions(current:InputFieldOptions,patch:InputFieldPatch):InputFieldOptions{
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.getPrototypeOf(patch)!==Object.prototype&&Object.getPrototypeOf(patch)!==null)throw TypeError('Invalid field options patch');
 const next:InputFieldOptions={...current};
 for(const key of Reflect.ownKeys(patch)){
  const d=Object.getOwnPropertyDescriptor(patch,key);if(typeof key!=='string'||!fieldKeys.includes(key as FieldKey)||!d||!('value' in d))throw TypeError('Invalid field option');
  const v=d.value;if(v===undefined)continue;
  if(v===null){if(key==='disabled'||key==='readonly')Object.defineProperty(next,key,{value:false,enumerable:true,writable:true,configurable:true});else delete next[key as FieldKey];continue}
  if(key==='disabled'||key==='readonly'){if(typeof v!=='boolean')throw TypeError('Invalid field interaction option')}
  else if(key==='label'||key==='placeholder'){if(typeof v!=='string'||v.length>1024)throw TypeError('Invalid field text option')}
  else if(!(appearanceValues[key as AppearanceKey] as readonly unknown[]).includes(v))throw RangeError('Invalid field appearance: '+key);
  Object.defineProperty(next,key,{value:v,enumerable:true,writable:true,configurable:true})
 }
 validateInputAppearance(next,'field');return next
}
/** Replace only the shared field keys on the widget-owned config; other options stay intact. */
export function updateFieldConfig(opts:InputFieldOptions,next:InputFieldOptions){
 for(const key of fieldKeys){if(next[key]===undefined)delete opts[key];else Object.defineProperty(opts,key,{value:next[key],enumerable:true,writable:true,configurable:true})}
}
export function applyInputAppearance(element:HTMLElement,input:HTMLInputElement,opts:InputAppearanceOptions,defaultMode?:InputMode,replace=false){
 for(const [property,key] of [['xvSize','size'],['xvRounded','rounded'],['xvFill','fillMode']] as const){
  if(opts[key]!==undefined)element.dataset[property]=opts[key];else if(replace)delete element.dataset[property]
 }
 if(opts.inputMode!==undefined||defaultMode!==undefined)input.inputMode=opts.inputMode??defaultMode!;else if(replace)input.removeAttribute('inputmode');
 if(element===input&&(opts.size!==undefined||opts.rounded!==undefined||opts.fillMode!==undefined))element.classList.add('xv-input-appearance')
}

/** One reusable adornment convention for native field widgets. The legacy
 * template is decorative; render is an explicit, trusted app-owned DOM factory. */
import {el,icon,uid} from './dom.js';
export type InputAdornmentIconName='search'|'check'|'calendar'|'clock'|'filter'|'plus'|'file'|'refresh'|'close'|'chevron'|'edit'|'gear';
export type InputAdornmentIcon=InputAdornmentIconName|{name:InputAdornmentIconName;variant?:'outline'|'solid'|'duotone'}|SVGSVGElement|`<svg${string}`;
export interface InputAdornmentState{readonly disabled:boolean;readonly readonly:boolean}
type OwnedAdornmentWidget=WidgetLifecycle&FieldConfigurable;
export interface InputAdornmentContext{
 readonly side:'prefix'|'suffix';
 /** Aborted once when the owner is disposed or construction fails. */
 readonly signal:AbortSignal;
 readonly getState:()=>Readonly<InputAdornmentState>;
 /** Transfer a newly created detached native widget to the adornment. The
  * returned DOM must contain its element. Do not independently destroy it. */
 readonly own:<W extends WidgetLifecycle&FieldConfigurable>(widget:W)=>W;
}
/** Explicit bounded structural HTML, not a legacy executable template. */
export interface InputAdornmentHtml{readonly html:string}
export interface InputAdornment{
 text?:string;
 icon?:InputAdornmentIcon;
 template?:string|Node|InputAdornmentHtml|(()=>string|Node|InputAdornmentHtml);
 /** Explicit migration of a literal string or callback string to bounded structural HTML. */
 templateMode?:'text'|'html';
 /** Explicit bounded presentation markup; cannot be combined with template/text/render. */
 htmlTemplate?:string;
 separator?:boolean;
 /** Explicit native DOM factory. Strings remain literal text. Cannot be
  * combined with template/text. Interactive controls have no form owner. */
 render?:(context:InputAdornmentContext)=>string|Node;
}
const adornmentNames:readonly InputAdornmentIconName[]=['search','check','calendar','clock','filter','plus','file','refresh','close','chevron','edit','gear'];
const filledAdornmentPaths:Record<InputAdornmentIconName,string>={
 search:'M10 2a8 8 0 1 0 4.9 14.3l5.3 5.3 1.5-1.5-5.3-5.3A8 8 0 0 0 10 2zm0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10',check:'M3 11l2-2 5 5 9-10 2 2-11 12z',
 calendar:'M4 5h3V2h2v3h6V2h2v3h3v17H4zm3 5v9h10v-9zM9 12h2v2H9zm4 0h2v2h-2zm-4 4h2v2H9z',
 clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 5h2v5l4 2-1 2-5-3z',filter:'M2 3h20L14 13v6l-4 2v-8z',
 plus:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',file:'M5 2h9l5 5v15H5zm10 2v5h3zm-7 9v2h8v-2zm0 4v2h8v-2z',
 refresh:'M20 4v7h-7l2.7-2.7A6 6 0 0 0 5 10H2a9 9 0 0 1 15.8-3.6zM4 20v-7h7l-2.7 2.7A6 6 0 0 0 19 14h3a9 9 0 0 1-15.8 3.6z',
 close:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',chevron:'M3 8l2-2 7 7 7-7 2 2-9 9z',
 edit:'M3 16 16 3l5 5L8 21H3zm12-10-1 1 3 3 1-1z',gear:'M10 2h4l.7 3 1.9 1 2.8-1 2 3.5-2.3 2v3l2.3 2-2 3.5-2.8-1-1.9 1-.7 3h-4l-.7-3-1.9-1-2.8 1-2-3.5 2.3-2v-3l-2.3-2 2-3.5 2.8 1 1.9-1zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'
};
const admittedIconElements=new Set(['svg','g','path','rect','circle','ellipse','line','polyline','polygon','title','desc']);
const admittedIconAttrs=new Set(['viewBox','width','height','fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-opacity','stroke-dasharray','opacity','transform','d','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','points','xmlns','aria-hidden','role','focusable']);
export function iconSnapshot(value:InputAdornmentIcon):InputAdornmentIcon{
 if(typeof value==='string'&&value.startsWith('<svg')){
  if(value.length>16384||/<!|<\?/.test(value))throw TypeError('Invalid SVG adornment markup');
  const parsed=new DOMParser().parseFromString(value,'image/svg+xml');
  const root=parsed.documentElement;
  // An SVG snippet without xmlns is a common authoring form. Parse only
  // in a detached XML document; reparse with the SVG namespace explicitly.
  let element=root;
  if(root.localName==='svg'&&root.namespaceURI===null){
   element=new DOMParser().parseFromString(value.replace(/^<svg(?=[\s>])/, '<svg xmlns="http://www.w3.org/2000/svg"'),'image/svg+xml').documentElement;
  }
  if(element.localName!=='svg'||element.namespaceURI!=='http://www.w3.org/2000/svg'||element.querySelector('parsererror'))throw TypeError('Invalid SVG adornment markup');
  value=document.importNode(element,true) as unknown as SVGSVGElement;
 }
 if(value instanceof SVGSVGElement){
  const all=[value,...value.querySelectorAll('*')];
  if(all.length>128||value.textContent!.length>4096||all.some(node=>node.namespaceURI!=='http://www.w3.org/2000/svg'||!admittedIconElements.has(node.localName)||Array.from(node.attributes).some(a=>!admittedIconAttrs.has(a.name)||a.value.length>8192||/url\s*\(|javascript:|expression\s*\(|[\\\x00-\x1f]/i.test(a.value))))throw TypeError('Invalid decorative SVG adornment');
  return value.cloneNode(true) as SVGSVGElement
 }
 if(typeof value==='string'){if(!adornmentNames.includes(value as InputAdornmentIconName))throw TypeError('Unknown input adornment icon');return value}
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Invalid input adornment icon');
 const copy:{name?:InputAdornmentIconName;variant?:'outline'|'solid'|'duotone'}={};
 for(const k of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,k);if(typeof k!=='string'||!['name','variant'].includes(k)||!d||!('value'in d))throw TypeError('Invalid icon option');Object.defineProperty(copy,k,{value:d.value,enumerable:true})}
 if(!copy.name||!adornmentNames.includes(copy.name)||copy.variant!==undefined&&!['outline','solid','duotone'].includes(copy.variant))throw TypeError('Invalid input adornment icon');
 return {name:copy.name,variant:copy.variant}
}
export function drawAdornmentIcon(value:InputAdornmentIcon){
 const svg=value instanceof SVGSVGElement?value.cloneNode(true) as SVGSVGElement:icon(typeof value==='string'?value as InputAdornmentIconName:value.name);
 if(!(value instanceof SVGSVGElement)&&typeof value==='object'&&value.variant&&value.variant!=='outline'){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',filledAdornmentPaths[value.name]);p.setAttribute('fill','currentColor');p.setAttribute('fill-rule','evenodd');p.setAttribute('stroke','none');
  if(value.variant==='solid')svg.replaceChildren(p);else{p.setAttribute('opacity','.28');svg.prepend(p)}
  svg.dataset.xvIconVariant=value.variant
 }
 svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('xv-input-adornment-icon');return svg
}
const adornmentForbidden='script,form,iframe,frame,object,embed,link,meta,base,style,foreignObject';
const adornmentControls='input,button,textarea,select,fieldset,output';
function nativeAdornmentNode(value:Node,interactive:boolean){
 if(!([Node.ELEMENT_NODE,Node.TEXT_NODE,Node.DOCUMENT_FRAGMENT_NODE] as number[]).includes(value.nodeType)||value.ownerDocument!==document||interactive&&(value.isConnected||value.parentNode!==null))throw TypeError('Adornment must return a new detached same-document Node');
 const nodes=value instanceof Element?[value,...value.querySelectorAll('*')]:value instanceof DocumentFragment?[...value.querySelectorAll('*')]:[];
 if(nodes.length>1024||nodes.some(node=>node.matches(adornmentForbidden)||node.getAttributeNames().some(k=>/^on/i.test(k))))throw TypeError('Adornment cannot contain embedded forms, executable markup or external frames')
}
function htmlAdornment(value:unknown):((data?:unknown,context?:unknown)=>DocumentFragment)|undefined{
 if(!value||typeof value!=='object'||value instanceof Node)return undefined;
 if(Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Invalid adornment HTML descriptor');
 const keys=Reflect.ownKeys(value),d=Object.getOwnPropertyDescriptor(value,'html');
 if(keys.length!==1||keys[0]!=='html'||!d||!('value'in d)||typeof d.value!=='string')throw TypeError('Invalid adornment HTML descriptor');
 return safeHtmlTemplate(d.value)
}
export function snapshotAdornment(value:InputAdornment|undefined):InputAdornment|undefined{
 if(value===undefined)return undefined;
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Invalid input adornment');
 const copy:InputAdornment={};
 for(const k of Reflect.ownKeys(value)){
  const d=Object.getOwnPropertyDescriptor(value,k);if(typeof k!=='string'||!['text','icon','template','templateMode','htmlTemplate','separator','render'].includes(k)||!d||!('value'in d))throw TypeError('Invalid adornment option');
  Object.defineProperty(copy,k,{value:d.value,enumerable:true,writable:true,configurable:true})
 }
 if(copy.text!==undefined&&typeof copy.text!=='string'||copy.separator!==undefined&&typeof copy.separator!=='boolean'||copy.template!==undefined&&typeof copy.template!=='function'&&typeof copy.template!=='string'&&!(copy.template instanceof Node)&&typeof copy.template!=='object'||copy.render!==undefined&&(typeof copy.render!=='function'||copy.template!==undefined||copy.text!==undefined))throw TypeError('Invalid input adornment');
 if(copy.htmlTemplate!==undefined){if(typeof copy.htmlTemplate!=='string'||copy.templateMode!==undefined||copy.template!==undefined||copy.text!==undefined||copy.render!==undefined)throw TypeError('Invalid or conflicting adornment HTML template');copy.template=safeHtmlTemplate(copy.htmlTemplate);delete copy.htmlTemplate}
 if(copy.templateMode!==undefined){
  if(!['text','html'].includes(copy.templateMode)||copy.template===undefined||copy.render!==undefined||copy.htmlTemplate!==undefined||copy.text!==undefined)throw TypeError('Invalid adornment templateMode');
  if(copy.templateMode==='html'){
   const source=copy.template;
   if(typeof source==='string')copy.template=safeHtmlTemplate(source);
   else if(typeof source==='function')copy.template=()=>{const returned=source();return typeof returned==='string'?safeHtmlTemplate(returned)():returned};
   else throw TypeError('HTML templateMode requires string or callback');
  }
  delete copy.templateMode;
 }
 const html=htmlAdornment(copy.template);if(html)copy.template=html;
 if(copy.template===null)throw TypeError('Invalid adornment template');
 if(copy.template instanceof Node){nativeAdornmentNode(copy.template,false);copy.template=copy.template.cloneNode(true)}
 if(copy.icon!==undefined)copy.icon=iconSnapshot(copy.icon);
 return copy
}
const ownedAdornmentWidgets=new WeakSet<object>(),usedAdornmentNodes=new WeakSet<Node>();
type OwnedAdornmentRecord={widget:OwnedAdornmentWidget;disabled:boolean;readonly:boolean};
class MountedInputAdornment{
 readonly node:HTMLElement;
 private content:HTMLElement;private ctl=new AbortController();private observer?:MutationObserver;private owned:OwnedAdornmentRecord[]=[];private scope=uid('xv-no-form-owner');private state:InputAdornmentState;private dead=false;private building=true;
 constructor(options:InputAdornment,side:'prefix'|'suffix',kind:'number'|'choice',state:InputAdornmentState){
  this.state={...state};
  const interactive=options.render!==undefined,prefix=kind==='number'?'xv-number':'xv-choice';
  this.node=el(interactive?'div':'span',prefix+'-adornment '+prefix+'-'+side+' xv-input-adornment');
  if(options.separator!==false)this.node.classList.add(kind==='number'?'xv-number-separator':'xv-choice-adornment-separator');
  if(interactive)this.node.dataset.xvInteractiveAdornment='true';
  if(options.icon!==undefined)this.node.append(drawAdornmentIcon(options.icon));
  this.content=el(interactive?'div':'span',prefix+'-adornment-content xv-input-adornment-content');
  try{
   const context:InputAdornmentContext=Object.freeze({side,signal:this.ctl.signal,getState:()=>Object.freeze({...this.state}),own:<W extends OwnedAdornmentWidget>(widget:W):W=>{
    if(this.dead||!this.building||!interactive||!widget||typeof widget!=='object'||!(widget.element instanceof HTMLElement)||widget.element.ownerDocument!==document||widget.element.isConnected||typeof widget.getFieldOptions!=='function'||typeof widget.setFieldOptions!=='function'||typeof widget.destroy!=='function'||ownedAdornmentWidgets.has(widget))throw TypeError('Adornment can only own a newly created detached widget');
    const local=widget.getFieldOptions();ownedAdornmentWidgets.add(widget);this.owned.push({widget,disabled:local.disabled===true,readonly:local.readonly===true});return widget
   }});
   let value=options.render?options.render(context):typeof options.template==='function'?options.template():options.template??options.text??'';this.building=false;
   const html=interactive?undefined:htmlAdornment(value);if(html)value=html();
   if(typeof value==='string'){this.content.textContent=value;if(value&&!interactive)this.node.title=value}
   else if(value instanceof Node){
    nativeAdornmentNode(value,interactive);
    if(interactive){
     const members:Node[]=[value],walk=document.createTreeWalker(value,NodeFilter.SHOW_ALL);for(let child=walk.nextNode();child;child=walk.nextNode()){members.push(child);if(members.length>4096)throw RangeError('Adornment DOM exceeds limit')}
     if(members.some(member=>usedAdornmentNodes.has(member)))throw TypeError('Adornment cannot reuse an earlier rendered Node');
     for(const member of members)usedAdornmentNodes.add(member);this.content.append(value)
    }else{this.content.append(value.cloneNode(true));this.content.inert=true}
   }else throw TypeError('Adornment requires a string or Node');
   if(this.owned.some(v=>!this.content.contains(v.widget.element)))throw TypeError('Owned widget must belong to the returned adornment');
   if(this.content.childNodes.length)this.node.append(this.content);
   this.normalizeControls(!interactive);
   if(interactive){
    const signal=this.ctl.signal;
    for(const event of ['pointerdown','click','keydown','beforeinput','input','change','submit'])this.content.addEventListener(event,e=>{
     this.normalizeControls(false);
     if(this.state.disabled||this.state.readonly||e.type==='submit'){e.preventDefault();e.stopImmediatePropagation()}
    },{capture:true,signal});
    this.content.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.defaultPrevented&&e.target instanceof HTMLInputElement&&!['button','reset','checkbox','radio'].includes(e.target.type))e.preventDefault()},{signal});
    this.observer=new MutationObserver(()=>this.normalizeControls(false));
    this.observer.observe(this.content,{subtree:true,childList:true,attributes:true,attributeFilter:['form','name','type']});
    this.applyState()
   }
  }catch(error){this.destroy();throw error}
 }
 private normalizeControls(decorative:boolean){
  if(decorative)for(const node of this.content.querySelectorAll('a,[tabindex],[contenteditable]')){node.removeAttribute('href');node.removeAttribute('xlink:href');node.setAttribute('tabindex','-1');node.removeAttribute('contenteditable')}
  for(const control of this.content.querySelectorAll<HTMLElement>(adornmentControls)){
   if(control.hasAttribute('name'))control.removeAttribute('name');
   // An unresolved explicit form owner isolates nested fields from enclosing
   // Grid/dialog forms, including required and Enter-to-submit behavior.
   if(control.getAttribute('form')!==this.scope)control.setAttribute('form',this.scope);
   if(control instanceof HTMLButtonElement&&control.type!=='button')control.type='button';
   if(control instanceof HTMLInputElement&&['submit','reset','image'].includes(control.type))control.type='button';
   if(decorative&&'disabled'in control)(control as HTMLInputElement).disabled=true
  }
 }
 private applyState(){
  if(this.node.dataset.xvInteractiveAdornment!=='true')return;
  const locked=this.state.disabled||this.state.readonly;this.content.inert=locked;this.node.setAttribute('aria-disabled',String(locked));
  for(const v of this.owned){if(this.dead)break;v.widget.setFieldOptions({disabled:v.disabled||this.state.disabled,readonly:v.readonly||this.state.readonly})}
 }
 setState(state:InputAdornmentState){if(this.dead||state.disabled===this.state.disabled&&state.readonly===this.state.readonly)return;this.state={...state};try{this.applyState()}catch(error){this.destroy();throw error}}
 destroy(){
  if(this.dead)return;this.dead=true;this.observer?.disconnect();this.ctl.abort();
  for(const v of this.owned)try{v.widget.destroy()}catch{}

  this.owned=[];this.node.remove()
 }
}
/** Internal lifetime of both adornments. Factories run before host publication. */
export class InputAdornmentPair{
 private prefix?:MountedInputAdornment;private suffix?:MountedInputAdornment;
 constructor(options:{prefixOptions?:InputAdornment;suffixOptions?:InputAdornment},kind:'number'|'choice',state:InputAdornmentState){
  const before=snapshotAdornment(options.prefixOptions),after=snapshotAdornment(options.suffixOptions);
  try{if(before)this.prefix=new MountedInputAdornment(before,'prefix',kind,state);if(after)this.suffix=new MountedInputAdornment(after,'suffix',kind,state)}catch(error){this.destroy();throw error}
 }
 get before(){return this.prefix?.node}
 get after(){return this.suffix?.node}
 setState(state:InputAdornmentState){try{this.prefix?.setState(state);this.suffix?.setState(state)}catch(error){this.destroy();throw error}}
 destroy(){this.prefix?.destroy();this.suffix?.destroy();this.prefix=undefined;this.suffix=undefined}
}

/** Detached empty-choice model and safe decorative presentation snapshots.
 * No accessor evaluation, arbitrary prototypes, model identity or executable
 * HTML is admitted. The empty option itself always remains null. */
import type {ChoiceOptionLabel,ChoiceOptionLabelContext,ChoicePresentationOptions,ChoiceOptionLabelTemplate,ChoiceValueTemplate} from './widgets.js';
const choiceModelReserved=new Set(['__proto__','prototype','constructor']);
function labelModelSnapshot(raw:object):Record<string,unknown>{
 let nodes=0,units=0;const stack=new Set<object>();
 function copy(value:unknown,depth:number):unknown{
  if(++nodes>512||depth>8)throw RangeError('Choice option label model exceeds bounds');
  if(value===null||value===undefined||typeof value==='boolean')return value;
  if(typeof value==='string'){units+=value.length;if(value.length>4096||units>32768)throw RangeError('Choice option label text exceeds bounds');return value}
  if(typeof value==='number'){if(!Number.isFinite(value))throw TypeError('Invalid choice option label number');return value}
  if(!value||typeof value!=='object'||stack.has(value))throw TypeError('Invalid choice option label value');
  if(Object.getPrototypeOf(value)===Date.prototype){const time=Date.prototype.getTime.call(value);if(!Number.isFinite(time)||Reflect.ownKeys(value).length)throw TypeError('Invalid choice option label date');return new Date(time)}
  stack.add(value);try{
   if(Array.isArray(value)){
    if(Object.getPrototypeOf(value)!==Array.prototype)throw TypeError('Invalid choice label array prototype');
    if(value.length>128)throw RangeError('Choice option label array exceeds bounds');
    const out:unknown[]=[];
    for(const key of Reflect.ownKeys(value))if(key!=='length'&&(typeof key!=='string'||!/^\d+$/.test(key)||Number(key)>=value.length||String(Number(key))!==key))throw TypeError('Invalid choice label array key');
    for(let i=0;i<value.length;i++){const item=Object.getOwnPropertyDescriptor(value,String(i));if(!item||!('value'in item))throw TypeError('Invalid choice label array item');out.push(copy(item.value,depth+1))}return out
   }
   if(![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Choice option label requires plain records');
   const out:Record<string,unknown>={};
   for(const key of Reflect.ownKeys(value)){const item=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!key||key.length>128||choiceModelReserved.has(key)||!item||!('value'in item)||!item.enumerable)throw TypeError('Invalid choice option label field');units+=key.length;if(units>32768)throw RangeError('Choice option label model exceeds bounds');Object.defineProperty(out,key,{value:copy(item.value,depth+1),enumerable:true,writable:true,configurable:true})}return out
  }finally{stack.delete(value)}
 }
 if(Array.isArray(raw)||![Object.prototype,null].includes(Object.getPrototypeOf(raw)))throw TypeError('Choice option label requires a plain record');
 return copy(raw,0) as Record<string,unknown>
}
function choiceModelPath(value:unknown,path:string):unknown{
 if(typeof path!=='string'||!path||path.length>256||path.split('.').some(k=>!k||choiceModelReserved.has(k)))throw TypeError('Invalid choice label field path');
 let current=value;
 for(const key of path.split('.')){if(!current||typeof current!=='object')return undefined;const d=Object.getOwnPropertyDescriptor(current,key);if(!d||!('value'in d))return undefined;current=d.value}
 return current
}
/** String / legacy {label}, or explicit mapped record. modelValue is display
 * metadata only and is never converted into a business choice. */
export function snapshotChoiceOptionLabel(raw:ChoiceOptionLabel|undefined,textField?:string,valueField?:string):ChoiceOptionLabelContext|undefined{
 if(raw===undefined)return undefined;
 let label:unknown,model:Record<string,unknown>|null=null,modelValue:unknown=null;
 if(typeof raw==='string')label=raw;
 else if(raw&&typeof raw==='object'){
  model=labelModelSnapshot(raw);
  if(Object.keys(model).length===1&&Object.hasOwn(model,'label'))label=model.label;
  else{
   if((textField===undefined)!==(valueField===undefined))throw TypeError('Mapped option label requires both dataTextField and dataValueField');
   label=choiceModelPath(model,textField??'label');modelValue=choiceModelPath(model,valueField??'value');
   if(typeof modelValue!=='string'&&!(typeof modelValue==='number'&&Number.isFinite(modelValue)))throw TypeError('Mapped option label requires a string or finite numeric model value')
  }
 }else throw TypeError('Invalid optionLabel');
 if(typeof label!=='string'||!label.length||label.length>4096)throw TypeError('Invalid optionLabel text');
 return {label,value:null,modelValue:modelValue as string|number|null,model}
}
const choicePresentationTags=new Set(['span','div','p','strong','b','em','i','small','sub','sup','abbr','mark','code','kbd','s','u','br']);
const choicePresentationStyles=['color','background-color','font-weight','font-style','font-size','font-family','text-decoration','text-decoration-color','letter-spacing','line-height','border-radius'] as const;
/** Rebuild only inert text/formatting nodes (and existing validated SVG icons).
 * Strings are never HTML; Node cannot smuggle controls, custom element
 * constructors, resource URLs, IDs or event listeners into a Grid form. */
export function cloneChoicePresentation(value:Node):Node{
 let nodes=0,units=0;
 const visit=(node:Node,depth:number):Node=>{
  if(node.ownerDocument!==document||++nodes>512||depth>12)throw TypeError('Invalid or oversized choice presentation');
  if(node.nodeType===Node.TEXT_NODE){const text=node.textContent??'';units+=text.length;if(units>32768)throw RangeError('Choice presentation exceeds bounds');return document.createTextNode(text)}
  if(node instanceof DocumentFragment){const out=document.createDocumentFragment();for(const child of node.childNodes)out.append(visit(child,depth+1));return out}
  if(node instanceof SVGSVGElement){
   const svg=iconSnapshot(node) as SVGSVGElement,svgNodes=[svg,...svg.querySelectorAll('*')];nodes+=svgNodes.length-1;
   for(const el of svgNodes){for(const attr of el.attributes)units+=attr.value.length;units+=el.localName.length}
   if(nodes>512||units>32768||svg.textContent!.length>4096)throw RangeError('Choice SVG presentation exceeds bounds');
   svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');return svg
  }
  if(!(node instanceof HTMLElement)||node.namespaceURI!=='http://www.w3.org/1999/xhtml'||!choicePresentationTags.has(node.localName)||node.getAttributeNames().some(k=>!['class','title','lang','dir','style','aria-hidden'].includes(k)))throw TypeError('Choice presentation must be inert formatting (no executable or resource markup)');
  const out=document.createElement(node.localName);
  for(const key of ['class','title','lang','dir','aria-hidden']){const v=node.getAttribute(key);if(v!==null){if(v.length>1024)throw RangeError('Choice presentation attribute exceeds bounds');units+=v.length;out.setAttribute(key,v)}}
  for(const prop of choicePresentationStyles){const v=node.style.getPropertyValue(prop);if(v){if(v.length>256||/url\s*\(|expression\s*\(|[\u0000-\u001f]/i.test(v))throw TypeError('Unsafe choice presentation style');out.style.setProperty(prop,v)}}
  if(units>32768)throw RangeError('Choice presentation exceeds bounds');
  for(const child of node.childNodes)out.append(visit(child,depth+1));return out
 };
 return visit(value,0)
}
export function snapshotChoicePresentationTemplate<T extends ChoiceOptionLabelTemplate|ChoiceValueTemplate>(value:T|undefined):T|undefined{
 if(value===undefined)return undefined;
 if(typeof value==='function')return value;
 if(typeof value==='string'){if(value.length>32768)throw RangeError('Choice presentation text exceeds bounds');return value}
 if(value instanceof Node)return cloneChoicePresentation(value) as T;
 if(value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value))){const keys=Reflect.ownKeys(value),html=Object.getOwnPropertyDescriptor(value,'html'),record=Object.getOwnPropertyDescriptor(value,'record'),render=Object.getOwnPropertyDescriptor(value,'render');
  if(record){if(keys.length!==2||!record.enumerable||!('value'in record)||record.value!==true||!!html===!!render)throw TypeError('Invalid raw choice presentation');if(render){if(!render.enumerable||!('value'in render)||typeof render.value!=='function')throw TypeError('Invalid raw choice renderer');return Object.freeze({record:true,render:render.value}) as T}}
  else if(keys.length!==1||!html)throw TypeError('Invalid explicit choice HTML presentation');
  if(!html?.enumerable||!('value'in html)||typeof html.value!=='string')throw TypeError('Invalid explicit choice HTML presentation');cloneChoicePresentation(safeHtmlTemplate(html.value)());return Object.freeze({...(record?{record:true}:{}),html:html.value}) as T
 }
 throw TypeError('Invalid choice presentation template')
}
/** Grid and standalone use the same projection and detached template contract. */
export function snapshotChoicePresentationOptions(raw:unknown,defaultLabel?:string):ChoicePresentationOptions{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||![Object.prototype,null].includes(Object.getPrototypeOf(raw)))throw TypeError('Invalid choice presentation options');
 const config:ChoicePresentationOptions={};
 for(const key of Reflect.ownKeys(raw)){
  const d=Object.getOwnPropertyDescriptor(raw,key);
  if(typeof key!=='string'||!['optionLabel','optionLabelTemplate','valueTemplate','dataTextField','dataValueField'].includes(key)||!d||!('value'in d))throw TypeError('Invalid choice presentation option');
  Object.defineProperty(config,key,{value:d.value,enumerable:true,writable:true,configurable:true})
 }
 for(const path of [config.dataTextField,config.dataValueField])if(path!==undefined)choiceModelPath({},path);
 if(config.optionLabel===undefined&&defaultLabel!==undefined)config.optionLabel=defaultLabel;
 const label=snapshotChoiceOptionLabel(config.optionLabel,config.dataTextField,config.dataValueField);
 if(label)config.optionLabel=label.model??label.label;
 if(config.optionLabelTemplate!==undefined&&!label)throw TypeError('Option label template requires optionLabel');
 config.optionLabelTemplate=snapshotChoicePresentationTemplate(config.optionLabelTemplate);
 config.valueTemplate=snapshotChoicePresentationTemplate(config.valueTemplate);
 return config
}
