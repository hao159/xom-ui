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
function compile(format:string,culture:string):Pattern{
 if(typeof format!=='string'||!format||format.length>80||!literalSafe(format)||typeof culture!=='string'||!culture||culture.length>128) return invalid();
 const key=JSON.stringify([culture,format]),cached=cache.get(key);if(cached){cache.delete(key);cache.set(key,cached);return cached}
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
 if(!fields.has('year')&&!fields.has('month')&&!fields.has('day'))return invalid();
 // Reject unknown names rather than silently parse in a fallback language.
 const wordTokens=parts.flatMap(p=>'token'in p&&['MMM','MMMM','ddd','dddd'].includes(p.token)?[p.token]:[]);
 if(wordTokens.length&&!Intl.DateTimeFormat.supportedLocalesOf([locale]).length)return invalid();
 for(const token of wordTokens){const names=namesFor(locale,token,fields.has('day'));if(tokenField[token]==='month'&&new Set(names.map(name=>folded(name,locale))).size!==names.length)return invalid();labels[token]=names}
 const result={parts,fields,labels,locale};cache.set(key,result);if(cache.size>MAX_PATTERNS)cache.delete(cache.keys().next().value!);return result
}
export function validateDatePattern(format:string,culture:string):void{compile(format,culture)}
/** Shared validated civil-date token/literal structure for the input mask.
 * Detached arrays prevent a consumer from mutating the cached parser. */
export function dateMaskParts(format:string,culture:string):readonly ({token:DateToken;names?:Names}|{literal:string})[]{
 const p=compile(format,culture);return p.parts.map(part=>'literal'in part?{literal:part.literal}:{token:part.token,names:p.labels[part.token]?[...p.labels[part.token]!]:undefined})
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
export function formatCivilDate(value:Date,format:string,culture:string):string{
 const p=compile(format,culture),year=value.getFullYear(),month=value.getMonth(),day=value.getDate(),weekday=value.getDay();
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
export function parseCivilDate(raw:string,format:string,culture:string,twoDigitYearMax=DEFAULT_TWO_DIGIT_YEAR_MAX,yearHint?:number,anchor?:CivilDateParts):CivilDateParts|null{
 if(typeof raw!=='string'||!raw||raw.length>256||!literalSafe(raw))return null;
 let p:Pattern;try{p=compile(format,culture);validateTwoDigitYearMax(twoDigitYearMax)}catch{return null}
 const normalizedSpace=localeDateText;
 const text=normalizedSpace(raw),matches=new Map<string,CivilDateParts>();
 type Values=Partial<Record<Field,number>>;
 const visit=(index:number,pos:number,fields:Values,digitKind?:DateDigitKind)=>{
  if(matches.size>1)return;
  if(index===p.parts.length){
   if(pos!==text.length)return;const year=fields.year??anchor?.year,month=fields.month??(fields.day!==undefined?anchor?.month:1),day=fields.day??1,weekday=fields.weekday;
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
