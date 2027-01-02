/** Native locale data comes from browser Intl, not a vendored culture script.
 * Widgets retain Gregorian civil-day identity; locale affects presentation only. */
const cache=new Map<string,{locale:string;digits:readonly string[];firstDay:number;weekSource:'intl'|'fallback'}>();
export function dateLocale(culture:string){
 if(typeof culture!=='string'||!culture||culture.length>128)throw RangeError('Invalid date culture');
 const canonical=Intl.getCanonicalLocales(culture)[0];if(!canonical||!Intl.DateTimeFormat.supportedLocalesOf([canonical]).length)throw RangeError('Invalid date culture');
 const old=cache.get(canonical);if(old){cache.delete(canonical);cache.set(canonical,old);return old}
 const locale=new Intl.Locale(canonical),week=locale as Intl.Locale&{getWeekInfo?:()=>{firstDay:number};weekInfo?:{firstDay:number}},info=typeof week.getWeekInfo==='function'?week.getWeekInfo():week.weekInfo;
 const firstDay=info&&Number.isInteger(info.firstDay)&&info.firstDay>=1&&info.firstDay<=7?info.firstDay%7:1;
 const number=new Intl.NumberFormat(canonical,{useGrouping:false,maximumFractionDigits:0}),digits=Array.from({length:10},(_,n)=>number.format(n));
 // Only one-to-one digit repertoires can be used by a strict segmented input.
 if(digits.some(d=>Array.from(d).length!==1)||new Set(digits).size!==10)throw RangeError('Unsupported date numbering system');
 const result=Object.freeze({locale:canonical,digits:Object.freeze(digits),firstDay,weekSource:info?'intl' as const:'fallback' as const});cache.set(canonical,result);if(cache.size>64)cache.delete(cache.keys().next().value!);return result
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
