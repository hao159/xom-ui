import {button,el,resolveHost,uid,type Host} from './dom.js';
/** A finite numeric value; null represents an intentionally empty field. */
export interface NumericTextBoxOptions {
 value?:number|null; min?:number; max?:number; step?:number; decimals?:number;
 culture?:string; useGrouping?:boolean; placeholder?:string; label?:string;
 disabled?:boolean; readonly?:boolean; allowEmpty?:boolean; spinner?:boolean;
 onChange?:(value:number|null)=>void;
}
const esc=(s:string)=>s.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
// Canonical shortest decimal spelling, including a finite exponent expansion.
function expand(value:string){const [mantissa,rawExponent]=value.toLowerCase().split('e'),exponent=Number(rawExponent??0),negative=mantissa.startsWith('-');const [whole,fraction='']=mantissa.replace(/^[+-]/,'').split('.'),digits=whole+fraction,offset=whole.length+exponent;
 const raw=offset<=0?'0.'+'0'.repeat(-offset)+digits:offset>=digits.length?digits+'0'.repeat(offset-digits.length):digits.slice(0,offset)+'.'+digits.slice(offset);
 const [a,b='']=raw.split('.'),left=a.replace(/^0+(?=\d)/,'')||'0',right=b.replace(/0+$/,'');return (negative&&(left!=='0'||right)?'-':'')+left+(right?'.'+right:'')
}
function roundDecimal(value:number,places:number){const full=expand(String(value)),negative=full.startsWith('-'),[whole,fraction='']=full.replace(/^-/,'').split('.');const kept=fraction.padEnd(places,'0').slice(0,places);let units=BigInt(whole+kept);if(Number(fraction[places]??0)>=5)units++;const digits=units.toString().padStart(places+1,'0');return Number((negative?'-':'')+(places?digits.slice(0,-places)+'.'+digits.slice(-places):digits))}
/** Parse a localized, non-exponential decimal. Grouped input must have valid group lengths. */
export function parseNumber(text:string,culture='vi-VN'):number|null{
 const formatter=new Intl.NumberFormat(culture,{useGrouping:true,maximumFractionDigits:12});
 const parts=formatter.formatToParts(123456789.1), decimal=parts.find(x=>x.type==='decimal')?.value??'.', group=parts.find(x=>x.type==='group')?.value??',';
 const minus=formatter.formatToParts(-1).find(x=>x.type==='minusSign')?.value??'-';
 const localeDigits=new Intl.NumberFormat(culture,{useGrouping:false});
 let s=text.trim().replace(/[\u061c\u200e\u200f]/g,'');
 for(let i=0;i<=9;i++)s=s.split(localeDigits.format(i)).join(String(i));
 if(minus!=='-')s=s.split(minus).join('-');
 const signed=s.startsWith('-')||s.startsWith('+');const sign=signed?s[0]:'';if(signed)s=s.slice(1);
 const segments=s.split(decimal);if(segments.length>2||segments.length===2&&!/^\d+$/.test(segments[1]))return null;
 let whole=segments[0];if(whole.includes(group)){
  const sizes=parts.filter(x=>x.type==='integer').map(x=>x.value.length),primary=sizes.at(-1)??3,secondary=sizes.at(-2)??primary;
  if(!new RegExp('^\\d{1,'+secondary+'}(?:'+esc(group)+'\\d{'+secondary+'})*'+esc(group)+'\\d{'+primary+'}$').test(whole))return null;
  whole=whole.split(group).join('');
 }
 if(!/^\d+$/.test(whole))return null;
 const raw=sign+whole+(segments.length===2?'.'+segments[1]:'');const result=Number(raw);
 return Number.isFinite(result)&&Math.abs(result)<=Number.MAX_SAFE_INTEGER&&expand(raw)===expand(String(result))?result:null;
}
export class NumericTextBox {
 readonly element:HTMLElement;readonly input:HTMLInputElement;
 private opts:NumericTextBoxOptions;private formatter:Intl.NumberFormat;private editFormatter:Intl.NumberFormat;
 private current:number|null=null;private status:HTMLSpanElement;private buttons:HTMLButtonElement[]=[];
 private events=new AbortController();private precision:number;private step:number;private disabled=false;private readOnly=false;
 constructor(host:Host,options:NumericTextBoxOptions={}){
  this.opts={...options};this.precision=options.decimals??2;this.step=options.step??1;
  if(!Number.isInteger(this.precision)||this.precision<0||this.precision>12||!Number.isFinite(this.step)||this.step<=0||[options.min,options.max].some(v=>v!==undefined&&(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER))||options.min!==undefined&&options.max!==undefined&&options.min>options.max)throw new RangeError('Invalid numeric bounds, precision or step');
  const culture=options.culture??'vi-VN';
  this.formatter=new Intl.NumberFormat(culture,{useGrouping:options.useGrouping!==false,maximumFractionDigits:this.precision});
  this.editFormatter=new Intl.NumberFormat(culture,{useGrouping:false,maximumFractionDigits:this.precision});
  const root=resolveHost(host);this.element=el('div','xv-widget xv-numeric');const control=el('div','xv-control');
  this.input=el('input','xv-input');this.input.type='text';this.input.inputMode=this.precision===0?'numeric':'decimal';this.input.autocomplete='off';this.input.required=options.allowEmpty===false;this.input.setAttribute('role','spinbutton');this.input.setAttribute('aria-label',options.label??'Số');if(options.min!==undefined)this.input.setAttribute('aria-valuemin',String(options.min));if(options.max!==undefined)this.input.setAttribute('aria-valuemax',String(options.max));this.input.placeholder=options.placeholder??'';
  control.append(this.input);if(options.spinner!==false){const group=el('div','xv-number-stepper');const up=button('+',()=>this.adjust(1),'xv-btn');up.setAttribute('aria-label','Tăng giá trị');const down=button('−',()=>this.adjust(-1),'xv-btn');down.setAttribute('aria-label','Giảm giá trị');this.buttons=[up,down];group.append(up,down);control.append(group)}
  this.status=el('span','xv-validation');this.status.id=uid('xv-numeric-error');this.status.hidden=true;this.status.setAttribute('role','status');this.input.setAttribute('aria-describedby',this.status.id);this.element.append(control,this.status);
  this.setValue(options.value??null);root.append(this.element);const signal=this.events.signal;
  this.input.addEventListener('focus',()=>{if(this.current!==null&&this.valid())this.input.value=this.editFormatter.format(this.current)},{signal});
  this.input.addEventListener('blur',()=>this.commit(),{signal});
  this.input.addEventListener('change',()=>this.commit(),{signal});
  this.input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();this.commit()}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.adjust(e.key==='ArrowUp'?1:-1)}},{signal});
  this.enable(!options.disabled);this.setReadonly(!!options.readonly)
 }
 private normalize(v:number):number{if(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER)throw new RangeError('Numeric value outside allowed range');const n=roundDecimal(v,this.precision);if(Math.abs(n)>Number.MAX_SAFE_INTEGER||this.opts.min!==undefined&&n<this.opts.min||this.opts.max!==undefined&&n>this.opts.max)throw new RangeError('Numeric value outside allowed range');return Object.is(n,-0)?0:n}
 private error(message=''){this.status.textContent=message;this.status.hidden=!message;this.input.setCustomValidity(message);this.input.setAttribute('aria-invalid',String(!!message))}
 private commit(){if(this.disabled||this.readOnly)return;const raw=this.input.value.trim();if(!raw&&this.opts.allowEmpty!==false){this.setValue(null,true);return}const value=parseNumber(raw,this.opts.culture??'vi-VN');if(value===null){this.error('Nhập đúng định dạng số.');return}try{this.setValue(value,true)}catch{this.error('Số nằm ngoài giới hạn.');}}
 private adjust(direction:1|-1){if(this.disabled||this.readOnly)return;const baseline=this.current??Math.min(this.opts.max??Infinity,Math.max(this.opts.min??-Infinity,0));const v=Math.min(this.opts.max??Infinity,Math.max(this.opts.min??-Infinity,baseline+direction*this.step));try{this.setValue(v,true)}catch{this.error('Số nằm ngoài giới hạn.')}}
 value(){return this.current}
 setValue(value:number|null,emit=false){const next=value===null?null:this.normalize(value),changed=next!==this.current;this.current=next;this.input.value=next===null?'':this.formatter.format(next);this.error();if(next===null)this.input.removeAttribute('aria-valuenow');else this.input.setAttribute('aria-valuenow',String(next));if(emit&&changed)this.opts.onChange?.(this.value())}
 valid(){return this.input.validity.valid&&(this.current!==null||this.opts.allowEmpty!==false)}
 private applyState(){this.input.disabled=this.disabled;this.input.readOnly=this.readOnly;for(const button of this.buttons)button.disabled=this.disabled||this.readOnly}
 enable(value=true){this.disabled=!value;this.applyState()}
 setReadonly(value=true){this.readOnly=value;this.applyState()}
 destroy(){this.events.abort();this.element.remove()}
}
export function createNumericTextBox(host:Host,options:NumericTextBoxOptions={}){return new NumericTextBox(host,options)}
