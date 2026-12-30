import {validateInputAppearance,applyInputAppearance,fieldOptionsSnapshot,mergeFieldOptions,updateFieldConfig,type InputFieldOptions,type InputFieldPatch,type FieldConfigurable,type ValidatedValueWidget,type WidgetValueChangeEvent} from './input-contract.js';
import {button,el,resolveHost,uid,type Host} from './dom.js';
/** Original native affix; text is escaped, a supplied Node is cloned. */
export interface NumericAdornment {text?:string;template?:string|Node|(()=>string|Node);separator?:boolean}
/** Standard numeric specifier or a validated, bounded custom display pattern. */
export type NumericFormat = 'n'|'f'|'c'|'p'|'e'|'E'|`n${number}`|`f${number}`|`c${number}`|`p${number}`|`e${number}`|`E${number}`|(string&{});
export interface NumericDisplayOptions{format?:NumericFormat;decimals?:number;culture?:string;currency?:string;useGrouping?:boolean}
type NumericFormatter={format(value:number):string;readonly extended:boolean};
export interface NumericChangeEvent extends WidgetValueChangeEvent<NumericTextBox,number|null,'input'|'spin-button'|'spin-keyboard'|'programmatic'> {
 readonly sender:NumericTextBox;
 readonly previous:number|null;
 readonly value:number|null;
 readonly source:'input'|'spin-button'|'spin-keyboard'|'programmatic';
}
export interface NumericSpinEvent {previous:number|null;value:number;direction:1|-1;source:'button'|'keyboard'}
/** A finite numeric value; null represents an intentionally empty field. */
export interface NumericTextBoxOptions extends InputFieldOptions {
 value?:number|null; min?:number; max?:number; step?:number; decimals?:number;
 culture?:string; useGrouping?:boolean;
 allowEmpty?:boolean; spinner?:boolean;spinners?:boolean;
 format?:NumericFormat;currency?:string;/** Positive finite decimal edit scale; raw and scaled values must be safely representable. */factor?:number;round?:boolean;restrictDecimals?:boolean;autoAdjust?:boolean;/** Reject a raw value or scaled edit that would require rounding/truncation. */rejectRoundedInput?:boolean;
 upArrowText?:string;downArrowText?:string;selectOnFocus?:boolean;prefixOptions?:NumericAdornment;suffixOptions?:NumericAdornment;
 onChange?:(this:NumericTextBox,value:number|null,event:NumericChangeEvent)=>void;onSpin?:(event:NumericSpinEvent)=>void;onKeyDown?:(event:KeyboardEvent)=>boolean|void;
}
/** Explicit live numeric settings. No value, callback, provider or affix injection.
 * null restores a component default; omitted and undefined leave unchanged. */
export type NumericOptionsPatch=InputFieldPatch&{[K in keyof Pick<NumericTextBoxOptions,'min'|'max'|'step'|'decimals'|'factor'|'format'|'culture'|'useGrouping'|'currency'|'round'|'restrictDecimals'|'autoAdjust'>]?:NumericTextBoxOptions[K]|null};
const numericPatchKeys=['min','max','step','decimals','factor','format','culture','useGrouping','currency','round','restrictDecimals','autoAdjust'] as const;
const numericFieldKeys=['size','rounded','fillMode','inputMode','label','placeholder','disabled','readonly'] as const;
const esc=(s:string)=>s.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
// Canonical shortest decimal spelling, including a finite exponent expansion.
function expand(value:string){const [mantissa,rawExponent]=value.toLowerCase().split('e'),exponent=Number(rawExponent??0),negative=mantissa.startsWith('-');const [whole,fraction='']=mantissa.replace(/^[+-]/,'').split('.'),digits=whole+fraction,offset=whole.length+exponent;
 const raw=offset<=0?'0.'+'0'.repeat(-offset)+digits:offset>=digits.length?digits+'0'.repeat(offset-digits.length):digits.slice(0,offset)+'.'+digits.slice(offset);
 const [a,b='']=raw.split('.'),left=a.replace(/^0+(?=\d)/,'')||'0',right=b.replace(/0+$/,'');return (negative&&(left!=='0'||right)?'-':'')+left+(right?'.'+right:'')
}
type DecimalParts={coefficient:bigint;scale:number};
/** Work on the finite Number's shortest decimal representation, never binary
 * multiply/divide. Remove decimal trailing zeroes even from integer factors. */
function decimalParts(value:number):DecimalParts{const full=expand(String(value)),negative=full.startsWith('-'),[whole,fraction='']=full.replace(/^-/,'').split('.');let coefficient=BigInt(whole+fraction),scale=fraction.length;if(coefficient===0n)return {coefficient:0n,scale:0};while(coefficient%10n===0n){coefficient/=10n;scale--}return {coefficient:negative?-coefficient:coefficient,scale}}
function pow10(places:number){return 10n**BigInt(places)}
function rationalAtScale(coefficient:bigint,denominator:bigint,exponent:number){return exponent>=0?{n:coefficient*pow10(exponent),d:denominator}:{n:coefficient,d:denominator*pow10(-exponent)}}
function quantize(n:bigint,d:bigint,round:boolean){let q=n/d;const r=n%d;if(round&&(r<0n?-r:r)*2n>=d)q+=n<0n?-1n:1n;return q}
function units(value:number,places:number,round:boolean){const v=decimalParts(value),r=rationalAtScale(v.coefficient,1n,places-v.scale);return quantize(r.n,r.d,round)}
function unitsText(value:bigint,places:number){const sign=value<0n?'-':'',digits=(value<0n?-value:value).toString();if(places<=0)return sign+digits+'0'.repeat(-places);const padded=digits.padStart(places+1,'0');return sign+padded.slice(0,-places)+'.'+padded.slice(-places)}
function exactNumber(raw:string){const n=Number(raw);if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER||expand(raw)!==expand(String(n)))throw new RangeError('Numeric precision outside safe Number range');return Object.is(n,-0)?0:n}
function boundUnits(value:number,places:number,lower:boolean){const v=decimalParts(value),{n,d}=rationalAtScale(v.coefficient,1n,places-v.scale),q=n/d,r=n%d;return lower&&r>0n?q+1n:!lower&&r<0n?q-1n:q}
function checkedFactor(value:unknown):DecimalParts{if(typeof value!=='number'||!Number.isFinite(value)||value<=0)throw RangeError('Numeric factor must be positive and finite');return decimalParts(value)}
function scaledValue(value:number,factor:DecimalParts){const v=decimalParts(value);return exactNumber(unitsText(v.coefficient*factor.coefficient,v.scale+factor.scale))}
function dividedUnits(editValue:number,factor:DecimalParts,precision:number,round:boolean,exact=false){const v=decimalParts(editValue),r=rationalAtScale(v.coefficient,factor.coefficient,precision+factor.scale-v.scale);if(exact&&r.n%r.d!==0n)throw Error('Giá trị không biểu diễn chính xác với cấu hình số.');return quantize(r.n,r.d,round)}
function validBound(value:unknown):value is number{return typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER}
function checkNumericBounds(min:number|undefined,max:number|undefined,precision:number){if(min!==undefined&&!validBound(min)||max!==undefined&&!validBound(max)||min!==undefined&&max!==undefined&&min>max)throw RangeError('Invalid numeric bounds');if(min!==undefined&&max!==undefined&&boundUnits(min,precision,true)>boundUnits(max,precision,false))throw RangeError('No representable number within bounds')}
/** Compile bounded presentation grammar. No eval/template execution, HTML,
 * numeric parsing, or conversion of scaled display text back into a Number. */
type FormatToken={kind:'digit'|'decimal'|'group'|'percent'|'currency'|'letter'|'text';text:string;literal?:boolean};
type NumericSection={prefix:FormatToken[];suffix:FormatToken[];integer:string;fraction:string;group:boolean;percent:number;exponent?:{marker:'e'|'E';sign:'always'|'negative';digits:number};literal:boolean};
const displayLimit=100;
function patternTokens(pattern:string):FormatToken[][]{
 if(!pattern||pattern.length>128||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(pattern))throw RangeError('Invalid numeric format length or control character');
 const sections:FormatToken[][]=[[]];let quote:string|undefined;let quoteStart=0;
 for(let i=0;i<pattern.length;i++){
  const ch=pattern[i],tokens=sections[sections.length-1];
  if(ch==='\\'){if(++i>=pattern.length)throw RangeError('Unterminated numeric format escape');tokens.push({kind:'text',text:pattern[i],literal:true});continue}
  if(quote){if(ch===quote){if(quoteStart===tokens.length)tokens.push({kind:'text',text:'',literal:true});quote=undefined}else tokens.push({kind:'text',text:ch,literal:true});continue}
  if(ch==='"'||ch==="'"){quote=ch;quoteStart=tokens.length;continue}
  if(ch===';'){if(sections.length===3)throw RangeError('Too many numeric format sections');sections.push([]);continue}
  const kind:FormatToken['kind']=ch==='0'||ch==='#'?'digit':ch==='.'?'decimal':ch===','?'group':ch==='%'?'percent':ch==='$'?'currency':ch==='e'||ch==='E'?'letter':'text';
  tokens.push({kind,text:ch});
 }
 if(quote)throw RangeError('Unterminated numeric format quote');
 return sections
}
function parseNumericSection(tokens:FormatToken[]):NumericSection{
 const first=tokens.findIndex(t=>t.kind==='digit'||t.kind==='decimal'||t.kind==='group');
 if(first<0){
  // Explicit quoted/escaped literals are useful for exact zero (or deliberate
  // display-only labels); a mistyped bare format like "bad" must keep rejecting.
  if(!tokens.some(t=>t.literal)||tokens.some(t=>!t.literal&&t.text.trim()!==''))throw RangeError('Numeric format section requires a number or explicit literal');
  return {prefix:tokens,suffix:[],integer:'',fraction:'',group:false,percent:0,literal:true}
 }
 let i=first,integer='',fraction='',fractional=false,group=false;
 for(;i<tokens.length;i++){
  const t=tokens[i];if(t.kind==='digit'){if(fractional)fraction+=t.text;else integer+=t.text;continue}
  if(t.kind==='decimal'){if(fractional)throw RangeError('Multiple numeric decimal separators');fractional=true;continue}
  if(t.kind==='group'){
   if(fractional||tokens[i-1]?.kind!=='digit'||tokens[i+1]?.kind!=='digit')throw RangeError('Numeric grouping separator must sit between integer placeholders');
   group=true;continue
  }
  break;
 }
 if(!integer.length&&!fraction.length)throw RangeError('Missing numeric placeholders');
 if(integer.length>displayLimit||fraction.length>displayLimit)throw RangeError('Numeric display precision exceeds limit');
 let exponent:NumericSection['exponent'];
 if(tokens[i]?.kind==='letter'){
  const marker=tokens[i].text as 'e'|'E';let j=i+1,sign: 'always'|'negative'='always';
  if(tokens[j]?.kind==='text'&&!tokens[j].literal&&['+','-'].includes(tokens[j].text)){sign=tokens[j].text==='-'?'negative':'always';j++}
  let digits=0;while(tokens[j]?.kind==='digit'&&tokens[j].text==='0'){digits++;j++}
  if(digits){if(digits>6||group||!integer.length)throw RangeError('Invalid numeric exponent');exponent={marker,sign,digits};i=j}
  else throw RangeError('Invalid numeric exponent; quote or escape literal e/E');
 }
 const prefix=tokens.slice(0,first),suffix=tokens.slice(i),affixes=[...prefix,...suffix];
 // No interleaved placeholder masks, trailing comma scaling, or hidden secondary
 // numeric runs. Punctuation/literals have to be escaped or quoted when ambiguous.
 if(affixes.some(t=>t.kind==='digit'||t.kind==='decimal'||t.kind==='group'))throw RangeError('Unsupported interleaved numeric format');
 const percent=affixes.filter(t=>t.kind==='percent').length;
 return {prefix,suffix,integer,fraction,group,percent,exponent,literal:false}
}
function positiveDecimal(value:number):DecimalParts{const p=decimalParts(value);return {coefficient:p.coefficient<0n?-p.coefficient:p.coefficient,scale:p.scale}}
function scaledUnits(value:DecimalParts,places:number){const r=rationalAtScale(value.coefficient,1n,places-value.scale);return quantize(r.n,r.d,true)}
function decimalScientific(value:DecimalParts,places:number|undefined,leading=1){
 const length=value.coefficient.toString().length;let exponent=value.coefficient===0n?0:length-value.scale-leading;
 const digits=places??Math.max(0,length-leading),scaled={coefficient:value.coefficient,scale:value.scale+exponent};
 let n=scaledUnits(scaled,digits);
 if(n>=pow10(leading+digits)){n/=10n;exponent++}
 return {n,digits,exponent}
}
function localeDisplay(culture:string){
 const parts=new Intl.NumberFormat(culture,{useGrouping:false,maximumFractionDigits:1}),signed=new Intl.NumberFormat(culture,{useGrouping:false,signDisplay:'always'});
 const glyphs=Array.from({length:10},(_,i)=>parts.formatToParts(i).find(p=>p.type==='integer')?.value??String(i)),local=(value:string)=>value.replace(/\d/g,d=>glyphs[Number(d)]);
 const decimal=parts.formatToParts(1.1).find(p=>p.type==='decimal')?.value??'.',negative=parts.formatToParts(-1),index=negative.findIndex(p=>p.type==='integer');
 const grouping=new Intl.NumberFormat(culture,{useGrouping:true,maximumFractionDigits:0}).formatToParts(1234567890123456789n),sizes=grouping.filter(p=>p.type==='integer').map(p=>Array.from(p.value).length),primary=sizes.at(-1)??3,secondary=sizes.at(-2)??primary,group=grouping.find(p=>p.type==='group')?.value??',';
 const minus=negative.find(p=>p.type==='minusSign')?.value??'-',plus=signed.formatToParts(1).find(p=>p.type==='plusSign')?.value??'+';
 const negativePrefix=negative.slice(0,index).map(p=>p.value).join(''),negativeSuffix=negative.slice(index+1).map(p=>p.value).join('');
 const percent=new Intl.NumberFormat(culture,{style:'percent'}).formatToParts(1).find(p=>p.type==='percentSign')?.value??'%';
 const integer=(digits:string,grouped:boolean)=>{if(!grouped)return local(digits);const chunks:string[]=[];for(let end=digits.length,len=primary;end>0;len=secondary){const start=Math.max(0,end-len);chunks.unshift(local(digits.slice(start,end)));end=start}return chunks.join(group)};
 const exponent=(x:number,pad:number,always:boolean)=> (x<0?minus:always?plus:'')+local(String(Math.abs(x)).padStart(pad,'0'));
 return {local,decimal,integer,exponent,negativePrefix,negativeSuffix,percent}
}
function validateDisplayOptions(options:NumericDisplayOptions){
 if(options===null||typeof options!=='object'||options.culture!=null&&typeof options.culture!=='string'||options.currency!=null&&typeof options.currency!=='string'||options.format!==undefined&&typeof options.format!=='string'||options.useGrouping!=null&&typeof options.useGrouping!=='boolean')throw TypeError('Invalid numeric formatting option');
 const decimals=options.decimals??2;if(!Number.isInteger(decimals)||decimals<0||decimals>12)throw RangeError('Invalid numeric decimals');
 if(options.format!==undefined&&(!options.format.length||options.format.length>128||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(options.format)))throw RangeError('Invalid numeric format');
 return decimals
}
function currencySymbol(culture:string,code:string|undefined){if(!code||!/^[A-Z]{3}$/.test(code))throw RangeError('Currency code required');return new Intl.NumberFormat(culture,{style:'currency',currency:code}).formatToParts(1).find(p=>p.type==='currency')?.value??code}
function compileNumericDisplay(options:NumericDisplayOptions):NumericFormatter{
 const precision=validateDisplayOptions(options),culture=options.culture??'vi-VN',pattern=options.format,standard=pattern===undefined?null:/^([nfcpe])(0|[1-9][0-9]{0,2})?$/i.exec(pattern);
 if(pattern===undefined||standard){
  const mode=standard?.[1]?.toLowerCase(),digits=standard?.[2]===undefined?precision:Number(standard[2]);if(digits>displayLimit)throw RangeError('Invalid format precision');
  if(mode==='e'){
   const locale=localeDisplay(culture),places=standard![2]===undefined?undefined:digits,marker=standard![1];
   return {extended:true,format:value=>{const x=decimalScientific(positiveDecimal(value),places),[whole,fraction='']=unitsText(x.n,x.digits).split('.');const body=locale.local(whole)+(fraction?locale.decimal+locale.local(fraction):'')+marker+locale.exponent(x.exponent,1,true);return value<0?locale.negativePrefix+body+locale.negativeSuffix:body}}
  }
  const nf:Intl.NumberFormatOptions={useGrouping:options.useGrouping??mode!=='f',maximumFractionDigits:digits};if(standard){nf.minimumFractionDigits=digits;if(mode==='c'){currencySymbol(culture,options.currency);nf.style='currency';nf.currency=options.currency}else if(mode==='p')nf.style='percent'}
  const formatter=new Intl.NumberFormat(culture,nf);return {extended:false,format:value=>formatter.format(value)}
 }
 const tokenSections=patternTokens(pattern);if(!tokenSections[0].length)throw RangeError('Missing positive numeric format');const sections=tokenSections.map(tokens=>tokens.length?parseNumericSection(tokens):undefined),locale=localeDisplay(culture),usesCurrency=sections.some(s=>s&&[...s.prefix,...s.suffix].some(t=>t.kind==='currency')),currency=usesCurrency?currencySymbol(culture,options.currency):'',groupingAllowed=options.useGrouping!==false;
 const affix=(tokens:FormatToken[])=>tokens.map(t=>t.kind==='currency'?currency:t.kind==='percent'?locale.percent:t.text).join('');
 return {extended:true,format:value=>{
  // Choose sections from the exact committed raw sign, not rounded display.
  const section=(value<0?sections[1]:value===0?sections[2]:undefined)??sections[0]!,negative=value<0&&!sections[1];
  let body:string;
  if(section.literal)body=affix(section.prefix);
  else{
   const raw=positiveDecimal(value);raw.scale-=2*section.percent;const places=section.fraction.length,
    scientific=section.exponent?decimalScientific(raw,places,section.integer.length):undefined,
    n=scientific?.n??scaledUnits(raw,places),[whole,fraction='']=unitsText(n,places).split('.');
   // Right-aligned placeholders: optional leading/trailing zeros disappear,
   // required zeros are retained. Grouping happens after padding.
   const significant=whole==='0'?'':whole,missing=Math.max(0,section.integer.length-significant.length),padded='0'.repeat(Array.from(section.integer.slice(0,missing)).filter(c=>c==='0').length)+significant;
   const minFraction=section.fraction.lastIndexOf('0')+1;let decimals=fraction;while(decimals.length>minFraction&&decimals.endsWith('0'))decimals=decimals.slice(0,-1);
   const digits=locale.integer(padded||((scientific&&!decimals)?'0':''),section.group&&groupingAllowed)+(decimals?locale.decimal+locale.local(decimals):'');
   const exp=scientific&&section.exponent?section.exponent.marker+locale.exponent(scientific.exponent,section.exponent.digits,section.exponent.sign==='always'):'';
   body=affix(section.prefix)+digits+exp+affix(section.suffix)
  }
  return negative?locale.negativePrefix+body+locale.negativeSuffix:body
 }}
}
/** Pure, reusable formatter for Grid columns and other consumers. Compile once;
 * strict Number storage/editing remains the caller's responsibility. */
export function createNumericFormatter(options:NumericDisplayOptions={}):(value:number)=>string{
 if(!options||typeof options!=='object'||Array.isArray(options)||![Object.prototype,null].includes(Object.getPrototypeOf(options)))throw TypeError('Invalid numeric display options');
 const snapshot:NumericDisplayOptions={};for(const key of Reflect.ownKeys(options)){const d=Object.getOwnPropertyDescriptor(options,key);if(typeof key!=='string'||!['format','decimals','culture','currency','useGrouping'].includes(key)||!d||!('value' in d))throw TypeError('Invalid numeric display option');Object.defineProperty(snapshot,key,{value:d.value,enumerable:true})}
 const formatter=compileNumericDisplay(snapshot);
 return value=>{if(!validBound(value))throw RangeError('Numeric value outside allowed range');return formatter.format(value)}
}
function effectiveNumericOptions(opts:NumericTextBoxOptions){return {
 min:opts.min,max:opts.max,step:opts.step??1,decimals:opts.decimals??2,factor:opts.factor??1,format:opts.format,culture:opts.culture??'vi-VN',useGrouping:opts.useGrouping??!/^f(?:\d+)?$/i.test(opts.format??''),currency:opts.currency,round:opts.round!==false,restrictDecimals:opts.restrictDecimals===true,autoAdjust:opts.autoAdjust===true
}}
function prepareNumericRuntime(options:NumericTextBoxOptions){
 const precision=options.decimals??2,stepValue=options.step??1,factor=checkedFactor(options.factor===undefined?1:options.factor);
 if(!Number.isInteger(precision)||precision<0||precision>12||!validBound(stepValue)||stepValue<=0)throw RangeError('Invalid numeric precision, step or factor');
 const editPrecision=Math.max(0,precision+factor.scale);checkNumericBounds(options.min,options.max,precision);
 if(units(stepValue,precision,options.round!==false)===0n)throw RangeError('Step smaller than precision');if(options.rejectRoundedInput===true&&exactNumber(unitsText(units(stepValue,precision,false),precision))!==stepValue)throw RangeError('Step would lose precision');
 for(const v of [options.spinner,options.spinners,options.round,options.restrictDecimals,options.autoAdjust,options.selectOnFocus,options.rejectRoundedInput])if(v!==undefined&&typeof v!=='boolean')throw TypeError('Invalid numeric option');
 if(options.spinners!==undefined&&options.spinner!==undefined&&options.spinners!==options.spinner)throw Error('Conflicting spinner options');
 if(options.culture!=null&&typeof options.culture!=='string'||options.currency!=null&&typeof options.currency!=='string'||options.format!==undefined&&typeof options.format!=='string'||options.useGrouping!=null&&typeof options.useGrouping!=='boolean')throw TypeError('Invalid numeric formatting option');
 const culture=options.culture??'vi-VN',formatter=compileNumericDisplay(options);
 // Exact localized edit decimal, independent of Intl rounded display.
 const digitFormatter=new Intl.NumberFormat(culture,{useGrouping:false,maximumFractionDigits:1});
 const digitGlyphs=Array.from({length:10},(_,i)=>digitFormatter.formatToParts(i).find(part=>part.type==='integer')?.value??String(i));
 const decimalGlyph=digitFormatter.formatToParts(1.1).find(part=>part.type==='decimal')?.value??'.';
 const affix=(value:number)=>{const parts=digitFormatter.formatToParts(value),index=parts.findIndex(part=>part.type==='integer');return {prefix:parts.slice(0,index).map(part=>part.value).join(''),suffix:parts.slice(index+1).map(part=>part.value).join('')}};
 return {precision,stepValue,factor,editPrecision,digitGlyphs,decimalGlyph,positiveAffix:affix(1),negativeAffix:affix(-1),formatter}
}
function exactRuntimeValue(value:number,options:NumericTextBoxOptions,runtime:ReturnType<typeof prepareNumericRuntime>){
 const n=units(value,runtime.precision,false);
 if(exactNumber(unitsText(n,runtime.precision))!==value)throw RangeError('Current numeric value would lose precision');
 const lo=options.min===undefined?undefined:boundUnits(options.min,runtime.precision,true),hi=options.max===undefined?undefined:boundUnits(options.max,runtime.precision,false);
 if(lo!==undefined&&n<lo||hi!==undefined&&n>hi)throw RangeError('Current value outside new bounds');
 scaledValue(value,runtime.factor)
}
function editRuntimeText(value:number,runtime:Pick<ReturnType<typeof prepareNumericRuntime>,'factor'|'digitGlyphs'|'decimalGlyph'|'positiveAffix'|'negativeAffix'>){
 const scaled=expand(String(scaledValue(value,runtime.factor))),negative=scaled.startsWith('-'),affix=negative?runtime.negativeAffix:runtime.positiveAffix;
 return affix.prefix+scaled.replace(/^-/,'').replace(/[0-9.]/g,ch=>ch==='.'?runtime.decimalGlyph:runtime.digitGlyphs[Number(ch)])+affix.suffix
}
function splitNumericPatch(raw:NumericOptionsPatch){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.getPrototypeOf(raw)!==Object.prototype&&Object.getPrototypeOf(raw)!==null)throw TypeError('Invalid numeric options patch');
 const numeric:Record<string,unknown>={},fields:Record<string,unknown>={};
 for(const key of Reflect.ownKeys(raw)){
  const d=Object.getOwnPropertyDescriptor(raw,key);if(typeof key!=='string'||!d||!('value' in d))throw TypeError('Invalid numeric option accessor');
  if((numericFieldKeys as readonly string[]).includes(key)){Object.defineProperty(fields,key,{value:d.value,enumerable:true});continue}
  if(!(numericPatchKeys as readonly string[]).includes(key))throw TypeError('Unsupported numeric option '+key);
  const v=d.value;if(v===undefined)continue;
  if(v!==null){
   if(['min','max','step','decimals','factor'].includes(key)){if(typeof v!=='number'||!Number.isFinite(v))throw TypeError('Invalid numeric option '+key)}
   else if(['round','restrictDecimals','autoAdjust','useGrouping'].includes(key)){if(typeof v!=='boolean')throw TypeError('Invalid numeric option '+key)}
   else if(typeof v!=='string'||!v.length||v.length>128||key==='currency'&&!/^[A-Z]{3}$/.test(v))throw TypeError('Invalid numeric option '+key)
  }
  Object.defineProperty(numeric,key,{value:v,enumerable:true});
 }
 return {numeric,fields:fields as InputFieldPatch}
}
function adornment(opts:NumericAdornment,side:'prefix'|'suffix'){if(opts.text!==undefined&&typeof opts.text!=='string'||opts.separator!==undefined&&typeof opts.separator!=='boolean')throw TypeError('Invalid numeric adornment');const node=el('span','xv-number-adornment xv-number-'+side);if(opts.separator!==false)node.classList.add('xv-number-separator');const content=typeof opts.template==='function'?opts.template():opts.template??opts.text??'';if(typeof content==='string')node.textContent=content;else if(content instanceof Node)node.append(content.cloneNode(true));else throw TypeError('Invalid numeric adornment content');return node}
/** Parse a localized, non-exponential decimal. Grouped input must have valid group lengths. */
function parseLocalized(text:string,culture='vi-VN'):{value:number;fractionDigits:number}|null{
 if(text.length>1024)return null;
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
 return Number.isFinite(result)&&Math.abs(result)<=Number.MAX_SAFE_INTEGER&&expand(raw)===expand(String(result))?{value:result,fractionDigits:segments[1]?.length??0}:null;
}
export function parseNumber(text:string,culture='vi-VN'):number|null{return parseLocalized(text,culture)?.value??null}
export class NumericTextBox implements ValidatedValueWidget<number|null>,FieldConfigurable {
 readonly element:HTMLElement;readonly input:HTMLInputElement;
 private opts:NumericTextBoxOptions;private formatter:NumericFormatter;
 private decimalGlyph='.';private digitGlyphs:string[]=[];private positiveAffix:{prefix:string;suffix:string};private negativeAffix:{prefix:string;suffix:string};private current:number|null=null;private status:HTMLSpanElement;private buttons:HTMLButtonElement[]=[];
 private events=new AbortController();private precision:number;private stepValue:number;private factor:DecimalParts;private editPrecision:number;private disabled=false;private readOnly=false;private lastPaint='';private composing=false;private selectMouse=false;private updatingFields=false;
 constructor(host:Host,options:NumericTextBoxOptions={}){
  this.opts={...options};for(const key of ['prefixOptions','suffixOptions'] as const){const a=options[key];if(a)this.opts[key]={...a,template:a.template instanceof Node?a.template.cloneNode(true):a.template}}const runtime=prepareNumericRuntime(options);validateInputAppearance(options,'numeric');
  this.precision=runtime.precision;this.stepValue=runtime.stepValue;this.factor=runtime.factor;this.editPrecision=runtime.editPrecision;this.digitGlyphs=runtime.digitGlyphs;this.decimalGlyph=runtime.decimalGlyph;this.positiveAffix=runtime.positiveAffix;this.negativeAffix=runtime.negativeAffix;this.formatter=runtime.formatter;
  const root=resolveHost(host);this.element=el('div','xv-widget xv-numeric');const control=el('div','xv-control');
  this.input=el('input','xv-input');this.input.type='text';applyInputAppearance(this.element,this.input,options,this.editPrecision===0?'numeric':'decimal');this.input.autocomplete='off';this.input.required=options.allowEmpty===false;this.input.setAttribute('aria-required',String(options.allowEmpty===false));this.input.setAttribute('role','spinbutton');this.input.setAttribute('aria-label',options.label??'Số');this.reflectBounds();this.input.placeholder=options.placeholder??'';
  if(this.opts.prefixOptions)control.append(adornment(this.opts.prefixOptions,'prefix'));control.append(this.input);if(this.opts.suffixOptions)control.append(adornment(this.opts.suffixOptions,'suffix'));
  if((options.spinners??options.spinner)!==false){const group=el('div','xv-number-stepper');const up=button('+',()=>this.adjust(1,'button'),'xv-btn');up.setAttribute('aria-label',options.upArrowText??'Tăng giá trị');const down=button('−',()=>this.adjust(-1,'button'),'xv-btn');down.setAttribute('aria-label',options.downArrowText??'Giảm giá trị');this.buttons=[up,down];for(const b of this.buttons)b.addEventListener('pointerdown',e=>e.preventDefault(),{signal:this.events.signal});group.append(up,down);control.append(group)}
  this.status=el('span','xv-validation');this.status.id=uid('xv-numeric-error');this.status.hidden=true;this.status.setAttribute('role','status');this.input.setAttribute('aria-describedby',this.status.id);this.element.append(control,this.status);
  this.setValue(options.value??null);root.append(this.element);const signal=this.events.signal;
  this.input.addEventListener('pointerdown',()=>{this.selectMouse=document.activeElement!==this.input&&!!options.selectOnFocus},{signal});
  this.input.addEventListener('pointerup',e=>{if(this.selectMouse){e.preventDefault();this.selectMouse=false;this.input.select()}},{signal});
  this.input.addEventListener('focus',()=>{if(this.valid()&&!this.readOnly&&!this.disabled)this.paint(true);if(options.selectOnFocus)this.input.select()},{signal});
  this.input.addEventListener('compositionstart',()=>this.composing=true,{signal});this.input.addEventListener('compositionend',()=>this.composing=false,{signal});
  this.input.addEventListener('blur',()=>{if(!this.updatingFields&&(this.commit()||this.readOnly&&this.valid()))this.paint(false);this.selectMouse=false},{signal});
  this.input.addEventListener('beforeinput',e=>this.restrictTypedDecimals(e as InputEvent),{signal});
  this.input.addEventListener('input',()=>{if(this.input.validity.customError&&!this.disabled&&!this.readOnly&&!this.composing){try{this.pending();this.error()}catch{}}},{signal});this.input.addEventListener('change',()=>this.commit(),{signal});
  this.input.addEventListener('keydown',e=>{if(this.composing||e.isComposing||e.keyCode===229)return;if(this.opts.onKeyDown?.(e)===false||e.defaultPrevented){e.preventDefault();return}if(e.key==='Enter'){e.preventDefault();this.commit()}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.adjust(e.key==='ArrowUp'?1:-1,'keyboard')}},{signal});
  this.enable(!options.disabled);this.setReadonly(!!options.readonly)
 }
 private checkBounds(min?:number,max?:number){checkNumericBounds(min,max,this.precision)}
 private reflectBounds(){for(const [attr,v] of [['aria-valuemin',this.opts.min],['aria-valuemax',this.opts.max]] as const){if(v===undefined)this.input.removeAttribute(attr);else this.input.setAttribute(attr,String(v))}}
 private normalize(v:number,clamp=false):number{if(!validBound(v))throw RangeError('Numeric value outside allowed range');if(this.opts.rejectRoundedInput&&exactNumber(unitsText(units(v,this.precision,false),this.precision))!==v)throw RangeError('Numeric value would lose precision');return this.normalizeUnits(units(v,this.precision,this.opts.round!==false),clamp)}
 private normalizeUnits(n:bigint,clamp=false):number{
  const safe=BigInt(Number.MAX_SAFE_INTEGER)*pow10(this.precision);
  if(n< -safe||n>safe)throw RangeError('Numeric precision outside safe Number range');
  const lo=this.opts.min!==undefined?boundUnits(this.opts.min,this.precision,true):undefined,hi=this.opts.max!==undefined?boundUnits(this.opts.max,this.precision,false):undefined;
  if(lo!==undefined&&n<lo){if(!clamp)throw RangeError('Numeric value outside allowed range');n=lo}if(hi!==undefined&&n>hi){if(!clamp)throw RangeError('Numeric value outside allowed range');n=hi}
  const value=exactNumber(unitsText(n,this.precision));scaledValue(value,this.factor);return value
 }
 private editText(value:number):string{return editRuntimeText(value,{factor:this.factor,digitGlyphs:this.digitGlyphs,decimalGlyph:this.decimalGlyph,positiveAffix:this.positiveAffix,negativeAffix:this.negativeAffix})}
 private error(message=''){if(!message&&this.element.dataset.xvRetainNumericValidation==='true'&&!this.status.hidden&&this.status.textContent){const height=this.status.getBoundingClientRect().height;if(height>0){this.status.style.minHeight=Math.ceil(height)+'px';this.status.dataset.xvRetainedNumericError='true'}}this.status.textContent=message;this.status.hidden=!message;this.input.setCustomValidity(message);this.input.setAttribute('aria-invalid',String(!!message))}
 private paintText(text:string,edit:boolean){this.lastPaint=text;this.input.value=text;this.input.required=this.opts.allowEmpty===false&&!(this.formatter.extended&&!edit&&text===''&&this.current!==null);if(!edit&&this.formatter.extended&&text!=='')this.input.setAttribute('aria-valuetext',text);else this.input.removeAttribute('aria-valuetext')}
 private paint(edit=document.activeElement===this.input&&!this.readOnly&&!this.disabled){this.paintText(this.current===null?'':edit?this.editText(this.current):this.formatter.format(this.current),edit)}
 /** Guard only cancellable non-IME text insertion. Other browser paths
  * still use exact commit validation, without truncation. */
 private restrictTypedDecimals(e:InputEvent){
  if(!this.opts.restrictDecimals||this.disabled||this.readOnly||this.composing||e.isComposing||!e.cancelable||e.defaultPrevented||!['insertText','insertReplacementText'].includes(e.inputType)||typeof e.data!=='string'||!e.data)return;
  const input=this.input,start=input.selectionStart,end=input.selectionEnd;
  if(start===null||end===null)return;
  const violations=(raw:string)=>{let localized=raw;
   for(let i=0;i<10;i++)if(this.digitGlyphs[i]!==String(i))localized=localized.split(this.digitGlyphs[i]).join(String(i));
   const parts=localized.split(this.decimalGlyph);if(parts.length===1)return 0;
   const digits=(parts.slice(1).join('').match(/\d/g)??[]).length;
   return Math.max(0,digits-this.editPrecision)+(this.editPrecision===0?1:0)+Math.max(0,parts.length-2);
  };
  // Allow selection replacement and repair of an existing invalid paste.
  // Only prevent a typed insertion that increases decimal violations.
  const old=input.value,next=old.slice(0,start)+e.data+old.slice(end);
  if(violations(next)>violations(old))e.preventDefault();
 }
 private pending():number|null{if(this.input.value===this.lastPaint){if(this.current===null&&this.opts.allowEmpty===false)throw Error('Số không được để trống.');return this.current}const raw=this.input.value.trim();if(!raw){if(this.opts.allowEmpty!==false)return null;throw Error('Số không được để trống.')}const p=parseLocalized(raw,this.opts.culture??'vi-VN');if(!p)throw Error('Nhập đúng định dạng số.');if(this.opts.restrictDecimals&&p.fractionDigits>this.editPrecision)throw Error('Quá số chữ số thập phân.');return this.normalizeUnits(dividedUnits(p.value,this.factor,this.precision,this.opts.round!==false,this.opts.rejectRoundedInput===true),this.opts.autoAdjust===true)}
 private commit():boolean{if(this.disabled||this.readOnly||this.composing)return false;const before=this.current;let next:number|null;try{next=this.pending();this.setValue(next)}catch(e){this.error(e instanceof RangeError?e.message==='Numeric precision outside safe Number range'?'Giá trị vượt độ chính xác an toàn.':'Số nằm ngoài giới hạn.':e instanceof Error?e.message:'Nhập đúng định dạng số.');return false}if(next!==before)this.emitChange(before,next,'input');return true}
 private adjust(direction:1|-1,source:NumericSpinEvent['source']){if(this.disabled||this.readOnly||this.composing)return;const before=this.current;let v:number;try{const baseline=(this.input.value===this.lastPaint&&this.current===null?null:this.pending())??this.normalize(0,true);let n=units(baseline,this.precision,false)+BigInt(direction)*units(this.stepValue,this.precision,this.opts.round!==false);const lo=this.opts.min!==undefined?boundUnits(this.opts.min,this.precision,true):undefined,hi=this.opts.max!==undefined?boundUnits(this.opts.max,this.precision,false):undefined;if(lo!==undefined&&n<lo)n=lo;if(hi!==undefined&&n>hi)n=hi;v=exactNumber(unitsText(n,this.precision));this.setValue(v)}catch(e){this.error(e instanceof RangeError?e.message==='Numeric precision outside safe Number range'?'Giá trị vượt độ chính xác an toàn.':'Số nằm ngoài giới hạn.':e instanceof Error?e.message:'Nhập đúng định dạng số.');return}if(v!==before){this.emitChange(before,v,source==='button'?'spin-button':'spin-keyboard');this.opts.onSpin?.({previous:before,value:v,direction,source})}}
 value():number|null;
 value(value:number|string|null):void;
 value(value?:number|string|null):number|null|void{
  if(arguments.length===0)return this.current;
  if(typeof value==='string'){if(!value.trim()){this.setValue(null);return}const parsed=parseLocalized(value,this.opts.culture??'vi-VN');if(!parsed)throw RangeError('Invalid numeric value format');this.setValue(parsed.value);return}
  if(value!==null&&typeof value!=='number')throw TypeError('Invalid numeric value');this.setValue(value);
 }
 private emitChange(previous:number|null,value:number|null,source:NumericChangeEvent['source']){if(previous!==value&&this.opts.onChange)this.opts.onChange.call(this,value,Object.freeze({sender:this,previous,value,source}))}
 setValue(value:number|null,emit=false){const next=value===null?null:this.normalize(value),previous=this.current;this.current=next;this.paint();this.error();if(next===null)this.input.removeAttribute('aria-valuenow');else this.input.setAttribute('aria-valuenow',String(next));if(emit)this.emitChange(previous,next,'programmatic')}
 valid(){if(!this.input.validity.valid||this.composing)return false;try{return this.pending()===this.current}catch{return false}}
 private bounds(min?:number,max?:number){this.checkBounds(min,max);if(this.current!==null&&(min!==undefined&&this.current<min||max!==undefined&&this.current>max))throw RangeError('Current value outside new bounds');this.opts.min=min;this.opts.max=max;this.reflectBounds()}
 min():number|undefined;min(value:number|null):void;min(value?:number|null){if(arguments.length===0)return this.opts.min;this.bounds(value??undefined,this.opts.max)}
 max():number|undefined;max(value:number|null):void;max(value?:number|null){if(arguments.length===0)return this.opts.max;this.bounds(this.opts.min,value??undefined)}
 step():number;step(value:number):void;step(value?:number){if(arguments.length===0)return this.stepValue;if(!validBound(value)||value<=0||units(value,this.precision,this.opts.round!==false)===0n||this.opts.rejectRoundedInput&&exactNumber(unitsText(units(value,this.precision,false),this.precision))!==value)throw RangeError('Invalid numeric step');this.stepValue=value;this.opts.step=value}
 getOptions():Readonly<NumericTextBoxOptions>{const copy={...this.opts};for(const key of ['prefixOptions','suffixOptions'] as const){const a=copy[key];if(a)copy[key]={...a,template:a.template instanceof Node?a.template.cloneNode(true):a.template}}return copy}
 /** Effective active configuration, including committed raw value, defaults and state. */
 get options():Readonly<NumericTextBoxOptions>{return {...this.getOptions(),...effectiveNumericOptions(this.opts),...this.getFieldOptions(),value:this.current,allowEmpty:this.opts.allowEmpty!==false,spinner:(this.opts.spinners??this.opts.spinner)!==false,spinners:(this.opts.spinners??this.opts.spinner)!==false,selectOnFocus:this.opts.selectOnFocus===true,rejectRoundedInput:this.opts.rejectRoundedInput===true,inputMode:this.opts.inputMode??(this.editPrecision===0?'numeric':'decimal'),label:this.opts.label??'Số',placeholder:this.opts.placeholder??''}}
 /** Validate the entire numeric+shared field patch before changing anything. */
 setOptions(patch:NumericOptionsPatch):void{
  if(this.events.signal.aborted)throw Error('NumericTextBox disposed');
  const {numeric,fields}=splitNumericPatch(patch),previousFields=this.getFieldOptions(),nextFields=mergeFieldOptions(previousFields,fields);
  const next={...this.opts};for(const [key,value] of Object.entries(numeric)){if(value===null)delete (next as Record<string,unknown>)[key];else Object.defineProperty(next,key,{value,enumerable:true,writable:true,configurable:true})}
  const planned=effectiveNumericOptions(next),active=effectiveNumericOptions(this.opts),changed=numericPatchKeys.some(key=>!Object.is(planned[key],active[key]));
  if(!changed){this.opts=next;if(numericFieldKeys.some(key=>!Object.is(nextFields[key],previousFields[key])))this.applyFieldSettings(nextFields);return}
  const runtime=prepareNumericRuntime(next);
  if(this.composing||this.input.value!==this.lastPaint)throw Error('Finish or cancel the numeric input draft before changing numeric settings');
  if(this.current!==null)exactRuntimeValue(this.current,next,runtime);
  if((runtime.precision!==this.precision||runtime.stepValue!==this.stepValue||(next.round!==false)!==(this.opts.round!==false))&&exactNumber(unitsText(units(runtime.stepValue,runtime.precision,false),runtime.precision))!==runtime.stepValue)throw RangeError('Step would lose precision');
  // Both text representations are preflighted before publishing state.
  const raw=this.current,displayText=raw===null?'':runtime.formatter.format(raw),editText=raw===null?'':editRuntimeText(raw,runtime);
  const before=this.input.value,start=this.input.selectionStart,end=this.input.selectionEnd,direction=this.input.selectionDirection,full=start===0&&end===before.length;
  this.opts=next;this.precision=runtime.precision;this.stepValue=runtime.stepValue;this.factor=runtime.factor;this.editPrecision=runtime.editPrecision;this.digitGlyphs=runtime.digitGlyphs;this.decimalGlyph=runtime.decimalGlyph;this.positiveAffix=runtime.positiveAffix;this.negativeAffix=runtime.negativeAffix;this.formatter=runtime.formatter;
  this.reflectBounds();this.applyFieldSettings(nextFields);
  const focused=document.activeElement===this.input&&!this.disabled&&!this.readOnly,text=focused?editText:displayText;this.paintText(text,focused);this.error();
  if(focused&&start!==null&&end!==null){const offset=(p:number)=>Math.max(0,Math.min(text.length,text.length-(before.length-p)));this.input.setSelectionRange(full?0:offset(start),full?text.length:offset(end),direction??'none')}
 }
 getFieldOptions():InputFieldOptions{return fieldOptionsSnapshot(this.opts,this.disabled,this.readOnly)}
 setFieldOptions(patch:InputFieldPatch):void{
  if(this.events.signal.aborted)throw Error('NumericTextBox disposed');
  this.applyFieldSettings(mergeFieldOptions(this.getFieldOptions(),patch))
 }
 private applyFieldSettings(next:InputFieldOptions){
  updateFieldConfig(this.opts,next);
  applyInputAppearance(this.element,this.input,next,this.editPrecision===0?'numeric':'decimal',true);
  this.input.setAttribute('aria-label',next.label??'Số');this.input.placeholder=next.placeholder??'';
  this.updatingFields=true;try{this.disabled=next.disabled??false;this.readOnly=next.readonly??false;this.applyState()}finally{this.updatingFields=false}
 }
 focus(){this.input.focus()}
 private applyState(){this.input.disabled=this.disabled;this.input.readOnly=this.readOnly;for(const button of this.buttons)button.disabled=this.disabled||this.readOnly}
 enable(value=true){if(!value&&this.valid())this.paint(false);this.disabled=!value;this.applyState()}
 setReadonly(value=true){if(value&&this.valid())this.paint(false);this.readOnly=value;this.applyState()}
 readonly(value=true){this.setReadonly(value)}
 destroy(){this.events.abort();this.element.remove()}
}
export function createNumericTextBox(host:Host,options:NumericTextBoxOptions={}){return new NumericTextBox(host,options)}
