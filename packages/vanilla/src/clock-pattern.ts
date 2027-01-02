import {dateDayPeriods,localeDateDigits,localeDateText,readDateDigits,type DateDigitKind} from './date-locale.js';
/** Native bounded local wall-clock grammar. Literal strings never execute.
 * The public standard aliases are resolved by the date widget before compiling. */
type Token='H'|'HH'|'h'|'hh'|'m'|'mm'|'s'|'ss'|'t'|'tt'|'f'|'ff'|'fff';
type Field='hour'|'minute'|'second'|'period'|'fraction';
type Part={token:Token}|{literal:string};
const fields:Record<Token,Field>={H:'hour',HH:'hour',h:'hour',hh:'hour',m:'minute',mm:'minute',s:'second',ss:'second',t:'period',tt:'period',f:'fraction',ff:'fraction',fff:'fraction'};
interface Clock {parts:Part[];is24:boolean;seconds:boolean;fraction:boolean}
const cache=new Map<string,Clock>();
const invalid=():never=>{throw RangeError('Invalid time format')};
function compile(format:string):Clock{
 if(typeof format!=='string'||!format||format.length>80||/[\x00-\x1f\x7f-\x9f]/.test(format))return invalid();
 const old=cache.get(format);if(old){cache.delete(format);cache.set(format,old);return old}
 const parts:Part[]=[],seen=new Set<Field>();let hour:Token|undefined,i=0;
 const literal=(value:string)=>{if(!value)return invalid();const previous=parts.at(-1);if(previous&&'literal'in previous)previous.literal+=value;else parts.push({literal:value})};
 while(i<format.length){const c=format[i];if(c==='"'||c==="'"){let value='',closed=false;i++;while(i<format.length){const ch=format[i++];if(ch===c){if(format[i]===c){value+=c;i++;continue}closed=true;break}if(ch==='\\'){if(i>=format.length)return invalid();value+=format[i++]}else value+=ch}if(!closed)return invalid();literal(value);continue}
  if(c==='\\'){if(++i>=format.length)return invalid();literal(format[i++]);continue}
  const match=/^(fff|ff|HH|hh|mm|ss|tt|H|h|m|s|t|f)/.exec(format.slice(i));if(match){const token=match[0] as Token,field=fields[token],previous=parts.at(-1);if(seen.has(field)||previous&&'token'in previous&&fields[previous.token]!=='period'&&field!=='period'||previous&&'literal'in previous&&/^[0-9]+$/.test(previous.literal))return invalid();seen.add(field);if(field==='hour')hour=token;parts.push({token});i+=token.length;continue}
  if(!' /-.,:'.includes(c))return invalid();literal(c);i++
 }
 if(!hour||!seen.has('minute')||seen.has('fraction')&&!seen.has('second'))return invalid();const is24=hour.startsWith('H');if(is24===seen.has('period'))return invalid();
 const result={parts,is24,seconds:seen.has('second'),fraction:seen.has('fraction')};cache.set(format,result);if(cache.size>64)cache.delete(cache.keys().next().value!);return result
}
export function clockParts(format:string):readonly Part[]{return compile(format).parts.map(part=>({...part}))}
export const clockIs24=(format:string)=>compile(format).is24;
export const clockHasSeconds=(format:string)=>compile(format).seconds;
export const clockHasFraction=(format:string)=>compile(format).fraction;
export function validateClockPattern(format:string):void{compile(format)}
const quote=(s:string)=>/^[ /.,:-]+$/.test(s)?s:"'"+s.replaceAll('\\','\\\\').replaceAll("'","''")+"'";
function serialize(parts:readonly Part[]){return parts.map(part=>'literal'in part?quote(part.literal):part.token).join('')}
export function fixedClockPattern(format:string):string{return serialize(clockParts(format).map(part=>'literal'in part?part:{token:part.token.length===1&&fields[part.token]!=='fraction'?(part.token+part.token) as Token:part.token}))}
export function secondClockPattern(format:string):string{const p=compile(format);if(p.seconds)return format;const result:Part[]=[];for(const part of p.parts){result.push(part);if('token'in part&&fields[part.token]==='minute')result.push({literal:':'},{token:'ss'})}return serialize(result)}
export function formatWallClock(n:number,format:string,culture='vi-VN',milliseconds=0):string{
 const p=compile(format),hour=Math.floor(n/3600),minute=Math.floor(n/60)%60,second=n%60;
 return p.parts.map(part=>{if('literal'in part)return part.literal;const token=part.token,field=fields[token];if(field==='period')return dateDayPeriods(culture,token==='t')[hour<12?0:1];if(field==='fraction')return localeDateDigits(String(milliseconds).padStart(3,'0').slice(0,token.length),culture);const num=field==='hour'?p.is24?hour:hour%12||12:field==='minute'?minute:second;return localeDateDigits(String(num).padStart(token.length,'0'),culture)}).join('')
}
export function parseWallClockDetailed(raw:string,format:string,culture='vi-VN'):{seconds:number;milliseconds:number;digitKind?:DateDigitKind}|null{
 if(typeof raw!=='string'||raw.length>256||/[\x00-\x1f\x7f-\x9f]/.test(raw))return null;let p:Clock;try{p=compile(format);dateDayPeriods(culture)}catch{return null}raw=localeDateText(raw);
 type Values=Partial<Record<Field,number>>;const results=new Map<number,{seconds:number;milliseconds:number;digitKind?:DateDigitKind}>();
 const fold=(v:string)=>localeDateText(v).toLocaleLowerCase(culture);
 const visit=(i:number,pos:number,values:Values,digitKind?:DateDigitKind)=>{if(results.size>1)return;if(i===p.parts.length){if(pos!==raw.length||values.hour===undefined||values.minute===undefined)return;const h=values.hour,m=values.minute,s=values.second??0;if(h<(p.is24?0:1)||h>(p.is24?23:12)||m>59||s>59)return;const seconds=(p.is24?h:h%12+(values.period??0)*12)*3600+m*60+s;const milliseconds=values.fraction??0;results.set(seconds*1000+milliseconds,{seconds,milliseconds,digitKind});return}
  const part=p.parts[i];if('literal'in part){const value=localeDateText(part.literal);if(raw.startsWith(value,pos))visit(i+1,pos+value.length,values,digitKind);return}
  const token=part.token,field=fields[token];if(field==='period'){const names=dateDayPeriods(culture,token==='t'),fallback=token==='t'?['A','P']:['AM','PM'];for(let n=0;n<2;n++)for(const label of new Set([names[n],fallback[n]])){const value=localeDateText(label);if(fold(raw.slice(pos,pos+value.length))===fold(value))visit(i+1,pos+value.length,{...values,period:n},digitKind)}return}
  for(const width of field==='fraction'?[token.length]:token.length===2?[2]:[1,2]){const match=readDateDigits(raw,pos,width,culture);if(match&&(!digitKind||digitKind===match.kind)&&!(field!=='fraction'&&token.length===1&&width===2&&match.digits[0]==='0'))visit(i+1,pos+match.length,{...values,[field]:field==='fraction'?Number(match.digits)*10**(3-width):Number(match.digits)},match.kind)}
 };visit(0,0,{});return results.size===1?results.values().next().value!:null
}
export function parseWallClock(raw:string,format:string,culture='vi-VN'):number|null{return parseWallClockDetailed(raw,format,culture)?.seconds??null}
