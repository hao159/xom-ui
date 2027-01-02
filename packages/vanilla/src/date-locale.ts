/** Native locale data comes from browser Intl, not a vendored culture script.
 * Widgets retain Gregorian civil-day identity; locale affects presentation only. */
// Compact non-Monday territory exceptions generated from the native ICU
// Intl.Locale week-info oracle. This avoids requiring a separate culture bundle
// on engines that support Intl.Locale but not its newer week-info accessor.
const sunday=new Set('AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' '));
const saturday=new Set('AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));
function fallbackFirstDay(locale:Intl.Locale){
 const unicode=locale.toString().match(/-u-((?:[a-z0-9]{2,8}-)*[a-z0-9]{2,8})(?:-|$)/i)?.[1]?.split('-')??[],fw=unicode[unicode.indexOf('fw')+1],rg=unicode[unicode.indexOf('rg')+1];
 const day=['sun','mon','tue','wed','thu','fri','sat'].indexOf(fw);if(unicode.includes('fw')&&day>=0)return day;
 const region=unicode.includes('rg')&&/^[a-z]{2}zzzz$/.test(rg)?rg.slice(0,2).toUpperCase():locale.maximize().region??'001';
 return region==='MV'?5:saturday.has(region)?6:sunday.has(region)?0:1
}
const cache=new Map<string,{locale:string;digits:readonly string[];firstDay:number;periods:readonly [string,string];weekSource:'intl'|'fallback'}>();
export function dateLocale(culture:string){
 if(typeof culture!=='string'||!culture||culture.length>128)throw RangeError('Invalid date culture');
 const canonical=Intl.getCanonicalLocales(culture)[0];if(!canonical||!Intl.DateTimeFormat.supportedLocalesOf([canonical]).length)throw RangeError('Invalid date culture');
 const old=cache.get(canonical);if(old){cache.delete(canonical);cache.set(canonical,old);return old}
 const locale=new Intl.Locale(canonical);if(locale.calendar!==undefined&&!['gregory','iso8601'].includes(locale.calendar))throw RangeError('Only Gregorian civil date calendars are supported');const week=locale as Intl.Locale&{getWeekInfo?:()=>{firstDay:number};weekInfo?:{firstDay:number}},info=typeof week.getWeekInfo==='function'?week.getWeekInfo():week.weekInfo;
 const firstDay=info&&Number.isInteger(info.firstDay)&&info.firstDay>=1&&info.firstDay<=7?info.firstDay%7:fallbackFirstDay(locale);
 const number=new Intl.NumberFormat(canonical,{useGrouping:false,maximumFractionDigits:0}),digits=Array.from({length:10},(_,n)=>number.format(n));
 // Only one-to-one digit repertoires can be used by a strict segmented input.
 if(digits.some(d=>Array.from(d).length!==1)||new Set(digits).size!==10)throw RangeError('Unsupported date numbering system');
 const periodFormat=new Intl.DateTimeFormat(canonical,{calendar:'gregory',hour:'numeric',hour12:true,timeZone:'UTC'}),periodAt=(h:number)=>periodFormat.formatToParts(new Date(Date.UTC(2024,0,1,h))).find(p=>p.type==='dayPeriod')?.value.normalize('NFC');
 const a=periodAt(1),b=periodAt(13),periods:readonly [string,string]=canonical==='vi-VN'||canonical==='vi'||!a||!b||a===b?['AM','PM']:[a,b];
 const result=Object.freeze({locale:canonical,digits:Object.freeze(digits),firstDay,periods:Object.freeze(periods),weekSource:info?'intl' as const:'fallback' as const});cache.set(canonical,result);if(cache.size>64)cache.delete(cache.keys().next().value!);return result
}
/** Format Latin canonical digits without turning surrounding literal text into numbers. */
export function localeDateDigits(text:string,culture:string){const digits=dateLocale(culture).digits;return text.replace(/[0-9]/g,d=>digits[Number(d)])}
/** A numeric segment accepts its exact locale repertoire or the physical ASCII keypad;
 * mixed non-ASCII and ASCII digits within one segment fail closed. */
export function canonicalDateDigits(text:string,culture:string):string|null{
 if(/^[0-9]+$/.test(text))return text;
 const digits=dateLocale(culture).digits,parts=Array.from(text),result=parts.map(d=>digits.indexOf(d));
 return result.length&&result.every(n=>n>=0)?result.join(''):null
}

/** Locale-generated spacing and directional date literals may be entered with a physical keypad. */
export const localeDateText=(text:string)=>text.normalize('NFC').replace(/[\u00a0\u202f]/g,' ').replace(/[\u061c\u200e\u200f]/g,'');
export type DateDigitKind='latin'|'locale';
export function readDateDigits(text:string,pos:number,width:number,culture:string):{digits:string;length:number;kind:DateDigitKind}|null{
 const raw=Array.from(text.slice(pos)).slice(0,width).join('');if(Array.from(raw).length!==width)return null;
 const digits=canonicalDateDigits(raw,culture);return digits===null?null:{digits,length:raw.length,kind:/^[0-9]+$/.test(raw)?'latin':'locale'}
}
export function dateDayPeriods(culture:string,short=false):readonly [string,string]{
 const periods=dateLocale(culture).periods;if(!short)return periods;const a=Array.from(periods[0])[0],b=Array.from(periods[1])[0];return a!==b?[a,b]:periods
}
