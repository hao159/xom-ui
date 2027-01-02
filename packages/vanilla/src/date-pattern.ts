import {dateLocale,localeDateDigits,localeDateText,readDateDigits,type DateDigitKind} from './date-locale.js';
/** Original bounded Gregorian date-format grammar. No generated/evaluated code or
 * Date.parse(). Numeric fields use an explicit native locale repertoire or Latin keypad; month/weekday names come only
 * from the explicitly requested browser Intl locale. */
type DateToken='yyyy'|'yy'|'M'|'MM'|'MMM'|'MMMM'|'d'|'dd'|'ddd'|'dddd';
type Field='year'|'month'|'day'|'weekday';
type Part={token:DateToken}|{literal:string};
type Names=readonly string[];
type Pattern={parts:readonly Part[];fields:ReadonlySet<Field>;labels:Partial<Record<DateToken,Names>>;locale:string};
export interface CivilDateParts{year:number;month:number;day:number;digitKind?:DateDigitKind}
const cache=new Map<string,Pattern>();
const MAX_PATTERNS=64;
const tokenField:Record<DateToken,Field>={yyyy:'year',yy:'year',M:'month',MM:'month',MMM:'month',MMMM:'month',d:'day',dd:'day',ddd:'weekday',dddd:'weekday'};
function invalid():never{throw new RangeError('Invalid date format')}
function literalSafe(value:string){return !/[\u0000-\u001f\u007f-\u009f]/.test(value)}
function utcDate(y:number,m:number,d:number){const result=new Date(0);result.setUTCFullYear(y,m-1,d);return result}
const folded=(v:string,locale:string)=>v.normalize('NFC').toLocaleLowerCase(locale);
function namesFor(locale:string,token:DateToken,withDay=true):Names{
 const month=token==='MMM'||token==='MMMM',width=token==='MMM'||token==='ddd'?'short':'long';
 // Include a day in month formatToParts to obtain the grammatical form used
 // inside full dates (e.g. Russian genitive); never use locale default calendar.
 const options:Intl.DateTimeFormatOptions=month?{...(withDay?{day:'numeric' as const}:{}),month:width}:{weekday:width};
 const f=new Intl.DateTimeFormat(locale,{...options,calendar:'gregory',timeZone:'UTC'});
 return Array.from({length:month?12:7},(_,i)=>{
  const date=month?utcDate(2024,i+1,15):utcDate(2024,1,7+i);
  const name=f.formatToParts(date).find(p=>p.type===(month?'month':'weekday'))?.value.normalize('NFC');
  if(!name||name.length>64||!literalSafe(name))return invalid();return name
 })
}
function compile(format:string,culture:string,allowWeekdayOnly=false):Pattern{
 if(typeof format!=='string'||!format||format.length>80||!literalSafe(format)||typeof culture!=='string'||!culture||culture.length>128) return invalid();
 const key=JSON.stringify([culture,format,allowWeekdayOnly]),cached=cache.get(key);if(cached){cache.delete(key);cache.set(key,cached);return cached}
 const locale=dateLocale(culture).locale;
 const parts:Part[]=[],fields=new Set<Field>(),labels:Pattern['labels']={};let i=0;
 function literal(value:string){if(!value||!literalSafe(value))return invalid();const last=parts[parts.length-1];if(last&&'literal'in last)last.literal+=value;else parts.push({literal:value})}
 while(i<format.length){
  const c=format[i];if(c==='"'||c==="'"){let value='',closed=false;i++;while(i<format.length){const ch=format[i++];if(ch===c){if(format[i]===c){value+=c;i++;continue}closed=true;break}if(ch==='\\'){if(i>=format.length)return invalid();value+=format[i++]}else value+=ch}if(!closed||!value)return invalid();literal(value);continue}
  if(c==='\\'){if(++i>=format.length)return invalid();literal(format[i++]);continue}
  const match=/^(yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d)/.exec(format.slice(i));
  if(match){const token=match[0] as DateToken,field=tokenField[token];if(fields.has(field))return invalid();fields.add(field);parts.push({token});i+=token.length;continue}
  if(!' /-.,:'.includes(c))return invalid();literal(c);i++
 }
 if(!fields.has('year')&&!fields.has('month')&&!fields.has('day')&&!(allowWeekdayOnly&&fields.has('weekday')))return invalid();
 // Reject unknown names rather than silently parse in a fallback language.
 const wordTokens=parts.flatMap(p=>'token'in p&&['MMM','MMMM','ddd','dddd'].includes(p.token)?[p.token]:[]);
 if(wordTokens.length&&!Intl.DateTimeFormat.supportedLocalesOf([locale]).length)return invalid();
 for(const token of wordTokens){const names=namesFor(locale,token,fields.has('day'));if(tokenField[token]==='month'&&new Set(names.map(name=>folded(name,locale))).size!==names.length)return invalid();labels[token]=names}
 const result={parts,fields,labels,locale};cache.set(key,result);if(cache.size>MAX_PATTERNS)cache.delete(cache.keys().next().value!);return result
}
export function validateDatePattern(format:string,culture:string,allowWeekdayOnly=false):void{compile(format,culture,allowWeekdayOnly)}
/** Shared validated civil-date token/literal structure for the input mask.
 * Detached arrays prevent a consumer from mutating the cached parser. */
export function dateMaskParts(format:string,culture:string,allowWeekdayOnly=false):readonly ({token:DateToken;names?:Names}|{literal:string})[]{
 const p=compile(format,culture,allowWeekdayOnly);return p.parts.map(part=>'literal'in part?{literal:part.literal}:{token:part.token,names:p.labels[part.token]?[...p.labels[part.token]!]:undefined})
}

export const DEFAULT_TWO_DIGIT_YEAR_MAX=2029;
/** Inclusive upper bound of a complete 100-year Gregorian window. */
export function validateTwoDigitYearMax(value:unknown):number{
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<100||value>9999)throw RangeError('Invalid twoDigitYearMax (100–9999)');
 return value
}
/** A widget may retain an existing full year while its visible yy stays equal.
 * The public parser does not supply a hint: every new yy uses the configured pivot. */
export function expandTwoDigitYear(value:number,max:number,yearHint?:number):number{
 if(!Number.isInteger(value)||value<0||value>99)throw RangeError('Invalid two-digit year');
 if(yearHint!==undefined&&Number.isInteger(yearHint)&&yearHint>=1&&yearHint<=9999&&yearHint%100===value)return yearHint;
 const pivot=validateTwoDigitYearMax(max),year=Math.floor(pivot/100)*100+value;
 return year>pivot?year-100:year
}
export function formatCivilDate(value:Date,format:string,culture:string,utc=false,allowWeekdayOnly=false):string{
 const p=compile(format,culture,allowWeekdayOnly),year=utc?value.getUTCFullYear():value.getFullYear(),month=utc?value.getUTCMonth():value.getMonth(),day=utc?value.getUTCDate():value.getDate(),weekday=utc?value.getUTCDay():value.getDay();
 if(!Number.isInteger(year)||year<1||year>9999)return invalid();
 const n=(v:number,width=1)=>localeDateDigits(String(v).padStart(width,'0'),p.locale);
 return p.parts.map(part=>{
  if('literal'in part)return part.literal;const token=part.token;
  if(token==='yyyy')return n(year,4);
  if(token==='yy')return n(year%100,2);
  if(token==='M'||token==='MM')return n(month+1,token.length);
  if(token==='d'||token==='dd')return n(day,token.length);
  return p.labels[token]![tokenField[token]==='month'?month:weekday]
 }).join('')
}
/** Explore only exact small token alternatives; reject multiple different dates
 * even where locale abbreviations or variable-width digits are ambiguous. */
export function parseCivilDate(raw:string,format:string,culture:string,twoDigitYearMax=DEFAULT_TWO_DIGIT_YEAR_MAX,yearHint?:number,anchor?:CivilDateParts,allowWeekdayOnly=false):CivilDateParts|null{
 if(typeof raw!=='string'||!raw||raw.length>256||!literalSafe(raw))return null;
 let p:Pattern;try{p=compile(format,culture,allowWeekdayOnly);validateTwoDigitYearMax(twoDigitYearMax)}catch{return null}
 const normalizedSpace=localeDateText;
 const text=normalizedSpace(raw),matches=new Map<string,CivilDateParts>();
 type Values=Partial<Record<Field,number>>;
 const visit=(index:number,pos:number,fields:Values,digitKind?:DateDigitKind)=>{
  if(matches.size>1)return;
  if(index===p.parts.length){
   if(pos!==text.length)return;const onlyWeekday=fields.weekday!==undefined&&fields.year===undefined&&fields.month===undefined&&fields.day===undefined,year=fields.year??anchor?.year,month=fields.month??(fields.day!==undefined||onlyWeekday?anchor?.month:1),day=fields.day??(onlyWeekday?anchor?.day:1),weekday=fields.weekday;
   if(year===undefined||month===undefined||day===undefined||year<1||year>9999||month<1||month>12||day<1||day>31)return;
   const probe=utcDate(year,month,day);if(probe.getUTCFullYear()!==year||probe.getUTCMonth()!==month-1||probe.getUTCDate()!==day||weekday!==undefined&&probe.getUTCDay()!==weekday)return;
   matches.set([year,month,day].join('/'),{year,month,day,digitKind});return
  }
  const part=p.parts[index];if('literal'in part){const value=normalizedSpace(part.literal);if(text.startsWith(value,pos))visit(index+1,pos+value.length,fields,digitKind);return}
  const {token}=part,field=tokenField[token],names=p.labels[token];
  if(names){for(let n=0;n<names.length;n++){const name=normalizedSpace(names[n]),candidate=text.slice(pos,pos+name.length);if(folded(candidate,p.locale)===folded(name,p.locale))visit(index+1,pos+name.length,{...fields,[field]:field==='month'?n+1:n},digitKind)}return}
  const widths=token==='yyyy'?[4]:token==='d'||token==='M'?[1,2]:[2];
  for(const width of widths){const match=readDateDigits(text,pos,width,p.locale);if(match&&(!digitKind||digitKind===match.kind))visit(index+1,pos+match.length,{...fields,[field]:token==='yy'?expandTwoDigitYear(Number(match.digits),twoDigitYearMax,yearHint):Number(match.digits)},match.kind)}
 };
 visit(0,0,{});return matches.size===1?matches.values().next().value!:null
}

const presetCache=new Map<string,string>();
/** Expand the native Gregorian short/long aliases using Intl date field order.
 * Fixed numeric mode is used only for the segmented mask. */
export function resolveStandardDatePattern(format:string,culture:string,fixed=false):string{
 if(!['d','D','m','M','y','Y'].includes(format))return format;
 const locale=Intl.getCanonicalLocales(culture)[0];if(!locale||!Intl.DateTimeFormat.supportedLocalesOf([locale]).length)return invalid();
 const key=JSON.stringify([format,locale,fixed]),cached=presetCache.get(key);if(cached)return cached;
 const long=format==='D',monthDay=format==='m'||format==='M',yearMonth=format==='y'||format==='Y',f=new Intl.DateTimeFormat(locale,{calendar:'gregory',numberingSystem:'latn',timeZone:'UTC',...(!monthDay?{year:'numeric' as const}:{}),month:long||monthDay||yearMonth?'long':fixed?'2-digit':'numeric',...(!yearMonth?{day:fixed?'2-digit' as const:'numeric' as const}:{}),...(long?{weekday:'long' as const}:{})});
 const literal=(v:string)=>/^[ /.,:-]+$/.test(v)?v:"'"+v.replaceAll('\\','\\\\').replaceAll("'","''")+"'";
 const pattern=f.formatToParts(utcDate(2024,1,2)).map(p=>{
  if(p.type==='year')return 'yyyy';if(p.type==='month')return long||monthDay||yearMonth?'MMMM':p.value.length===2?'MM':'M';
  if(p.type==='day')return p.value.length===2?'dd':'d';if(p.type==='weekday')return 'dddd';
  if(p.type==='literal')return literal(p.value);return invalid()
 }).join('');
 compile(pattern,locale);presetCache.set(key,pattern);if(presetCache.size>MAX_PATTERNS)presetCache.delete(presetCache.keys().next().value!);return pattern
}

// Native full timestamp projection. Token order is independent of date/clock
// grouping. Reuse the strict Gregorian and clock compilers rather than invent
// a second calendar or accepting Date.parse coercions.
import {clockParts,formatWallClock,parseWallClockDetailed,validateClockPattern} from './clock-pattern.js';
import {dateDayPeriods} from './date-locale.js';
type ClockToken=Extract<ReturnType<typeof clockParts>[number],{token:string}>['token'];
type StampToken=DateToken|ClockToken|'zzz';
type StampPart={token:StampToken}|{literal:string};
export interface TimestampPattern {parts:readonly StampPart[];date:string|null;clock:string;shownClock:readonly ClockToken[];defaults:readonly ClockToken[];utc:boolean;offset:boolean;locale:string}
export interface TimestampAnchor extends CivilDateParts {hour?:number;minute?:number;second?:number;milliseconds?:number}
const stampCache=new Map<string,TimestampPattern>();
const dateTokens=new Set<string>(Object.keys(tokenField));
const stampQuote=(text:string)=>"'"+text.replaceAll('\\','\\\\').replaceAll("'","''")+"'";
const divider='|',joinTokens=(tokens:readonly string[])=>tokens.join(stampQuote(divider));
export function compileTimestampPattern(format:string,culture:string,projection=false):TimestampPattern{
 if(typeof format!=='string'||!format||format.length>120||!literalSafe(format))return invalid();
 const locale=dateLocale(culture).locale,key=JSON.stringify([format,locale,projection]),old=stampCache.get(key);if(old){stampCache.delete(key);stampCache.set(key,old);return old}
 let utc=format==='u';const source=utc?"yyyy-MM-dd HH:mm:ss'Z'":format,parts:StampPart[]=[],date:DateToken[]=[],clock:ClockToken[]=[];let i=0,offset=false;
 const literal=(v:string)=>{if(!v)return invalid();const last=parts.at(-1);if(last&&'literal'in last)last.literal+=v;else parts.push({literal:v})};
 while(i<source.length){
  const c=source[i];if(c==='"'||c==="'"){let v='',closed=false;i++;while(i<source.length){const ch=source[i++];if(ch===c){if(source[i]===c){v+=c;i++;continue}closed=true;break}if(ch==='\\'){if(i>=source.length)return invalid();v+=source[i++]}else v+=ch}if(!closed)return invalid();literal(v);continue}
  if(c==='\\'){if(++i>=source.length)return invalid();literal(source[i++]);continue}
  if(c==='T'){literal(c);i++;continue}if(c==='Z'){if(utc||offset)return invalid();utc=true;literal(c);i++;continue}
  const token=/^(yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|fff|ff|f|HH|H|hh|h|mm|m|ss|s|tt|t|zzz)/.exec(source.slice(i))?.[0] as StampToken|undefined;
  if(token){if(token==='zzz'){if(offset)return invalid();offset=true}else if(dateTokens.has(token))date.push(token as DateToken);else clock.push(token as ClockToken);parts.push({token});i+=token.length;continue}
  if(!' /-.,:'.includes(c))return invalid();literal(c);i++
 }
 const dateFormat=date.length?joinTokens(date):null;if(dateFormat)validateDatePattern(dateFormat,locale,projection);
 const defaults:ClockToken[]=[],hasHour=clock.some(t=>/[Hh]/.test(t)),hasMinute=clock.some(t=>/^m/.test(t)),hasSecond=clock.some(t=>/^s/.test(t)),hasPeriod=clock.some(t=>/^t/.test(t)),hasFraction=clock.some(t=>/^f/.test(t)),is12=clock.some(t=>/^h/.test(t))||!hasHour&&hasPeriod;
 if(projection){
  if(!dateFormat&&!clock.length)return invalid();
  if(!hasHour)defaults.push(is12?'hh':'HH');if(!hasMinute)defaults.push('mm');if(hasFraction&&!hasSecond)defaults.push('ss');if(is12&&!hasPeriod)defaults.push('tt')
 }
 const clockFormat=joinTokens([...clock,...defaults]);validateClockPattern(clockFormat);
 // Absolute offset interpretation cannot guess omitted local anchor fields.
 if(offset&&utc||(offset||utc)&&(!hasHour||!hasMinute||defaults.length||!date.some(t=>t==='yyyy'||t==='yy')||!date.some(t=>tokenField[t]==='month')||!date.some(t=>t==='d'||t==='dd')))return invalid();
 const result=Object.freeze({parts:Object.freeze(parts.map(p=>Object.freeze(p))),date:dateFormat,clock:clockFormat,shownClock:Object.freeze([...clock]),defaults:Object.freeze(defaults),utc,offset,locale});
 stampCache.set(key,result);if(stampCache.size>64)stampCache.delete(stampCache.keys().next().value!);return result
}
export function formatTimestamp(value:Date,p:TimestampPattern):string{
 if(!(value instanceof Date)||!Number.isFinite(+value)||value.getFullYear()<1||value.getFullYear()>9999)return invalid();
 const utc=p.utc,h=utc?value.getUTCHours():value.getHours(),m=utc?value.getUTCMinutes():value.getMinutes(),s=utc?value.getUTCSeconds():value.getSeconds(),ms=value.getMilliseconds();
 const date=p.date?formatCivilDate(value,p.date,p.locale,utc,true).split(divider):[],clock=formatWallClock(h*3600+m*60+s,p.clock,p.locale,ms).split(divider);
 const offset=-value.getTimezoneOffset();if(p.offset&&(!Number.isInteger(offset)||Math.abs(offset)>840||+(timestampFromCivil({year:value.getFullYear(),month:value.getMonth()+1,day:value.getDate()},h*3600+m*60+s,ms,offset)??NaN)!==+value))return invalid();
 const z=(offset<0?'-':'+')+localeDateDigits(String(Math.floor(Math.abs(offset)/60)).padStart(2,'0')+':'+String(Math.abs(offset)%60).padStart(2,'0'),p.locale);
 let di=0,ci=0;return p.parts.map(part=>'literal'in part?part.literal:part.token==='zzz'?z:dateTokens.has(part.token)?date[di++]:clock[ci++]).join('')
}
export function timestampFromCivil(fields:CivilDateParts,seconds:number,ms:number,offset?:number):Date|null{
 const {year,month,day}=fields,h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;
 const date=new Date(0);if(offset===undefined){date.setFullYear(year,month-1,day);date.setHours(h,m,s,ms);if(date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day||date.getHours()!==h||date.getMinutes()!==m||date.getSeconds()!==s||date.getMilliseconds()!==ms)return null}
 else {date.setUTCFullYear(year,month-1,day);date.setUTCHours(h,m,s,ms);if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null;date.setTime(+date-offset*60000)}
 return Number.isFinite(+date)&&date.getFullYear()>=1&&date.getFullYear()<=9999?date:null
}
/** Explicit projection defaults. A clock without a visible hour or AM/PM
 * needs an actual committed/reference clock; no implicit system-time guess.
 * A date-only projection retains the complete anchor clock, or midnight. */
export function timestampClockDefaults(p:TimestampPattern,anchor?:TimestampAnchor){
 const hasClock=p.shownClock.length>0,missingHour=p.defaults.includes('HH')||p.defaults.includes('hh'),missingPeriod=p.defaults.includes('tt');
 if(hasClock&&(missingHour||missingPeriod)&&anchor?.hour===undefined)return null;
 const h=anchor?.hour??0;return {hour:h,minute:anchor?.minute??0,second:anchor?.second??0,milliseconds:anchor?.milliseconds??0,period:h<12?'AM':'PM'}
}
export function parseTimestamp(raw:string,p:TimestampPattern,pivot:number,yearHint?:number,anchor?:TimestampAnchor):Date|null{
 if(typeof raw!=='string'||!raw||raw.length>256||!literalSafe(raw))return null;
 const text=localeDateText(raw),names=p.date?dateMaskParts(p.date,p.locale,true).filter(x=>'token'in x):[],labels=new Map<string,readonly string[]>();
 for(const part of names)if('token'in part&&part.names)labels.set(part.token,part.names);
 const results=new Map<number,Date>(),fold=(v:string)=>localeDateText(v).toLocaleLowerCase(p.locale);let visits=0,overflow=false;
 const next=(i:number,pos:number,d:readonly string[],c:readonly string[],offset:number|undefined,digitKind?:DateDigitKind)=>{
  if(++visits>4096){overflow=true;return}if(results.size>1||overflow)return;
  if(i===p.parts.length){if(pos!==text.length)return;const civil=p.date?parseCivilDate(d.join(divider),p.date,p.locale,pivot,yearHint,anchor,true):anchor,defaults=timestampClockDefaults(p,anchor);if(!civil||!defaults)return;
   const num=(v:number)=>digitKind==='locale'?localeDateDigits(String(v).padStart(2,'0'),p.locale):String(v).padStart(2,'0'),extra=p.defaults.map(token=>token==='tt'?defaults.period:token==='HH'?num(defaults.hour):token==='hh'?num(defaults.hour%12||12):token==='mm'?num(defaults.minute):num(defaults.second)),clock=p.shownClock.length?parseWallClockDetailed([...c,...extra].join(divider),p.clock,p.locale):{seconds:defaults.hour*3600+defaults.minute*60+defaults.second,milliseconds:defaults.milliseconds};if(!clock)return;const value=timestampFromCivil(civil,clock.seconds,clock.milliseconds,p.utc?0:offset);if(value)results.set(+value,value);return}
  const part=p.parts[i];if('literal'in part){const v=localeDateText(part.literal);if(text.startsWith(v,pos))next(i+1,pos+v.length,d,c,offset,digitKind);return}
  const token=part.token;if(token==='zzz'){
   const sign=text[pos];if(sign!=='+'&&sign!=='-')return;const a=readDateDigits(text,pos+1,2,p.locale);if(!a||text[pos+1+a.length]!==':')return;const b=readDateDigits(text,pos+2+a.length,2,p.locale);if(!b||a.kind!==b.kind||digitKind&&digitKind!==a.kind)return;const h=Number(a.digits),m=Number(b.digits);if(h>14||m>59||h===14&&m!==0)return;next(i+1,pos+2+a.length+b.length,d,c,(sign==='-'?-1:1)*(h*60+m),a.kind);return
  }
  const isDate=dateTokens.has(token),send=(v:string,len:number,kind=digitKind)=>next(i+1,pos+len,isDate?[...d,v]:d,isDate?c:[...c,v],offset,kind),words=labels.get(token)??(token==='tt'||token==='t'?[...dateDayPeriods(p.locale,token==='t'),...(token==='t'?['A','P']:['AM','PM'])]:undefined);
  if(words){for(const word of new Set(words)){const v=localeDateText(word);if(fold(text.slice(pos,pos+v.length))===fold(v))send(text.slice(pos,pos+v.length),v.length)}return}
  const widths=token==='yyyy'?[4]:token.startsWith('f')?[token.length]:token.length===2?[2]:[1,2];
  for(const width of widths){const v=readDateDigits(text,pos,width,p.locale);if(v&&(!digitKind||digitKind===v.kind))send(text.slice(pos,pos+v.length),v.length,v.kind)}
 };
 next(0,0,[],[],undefined);return !overflow&&results.size===1?results.values().next().value!:null
}
