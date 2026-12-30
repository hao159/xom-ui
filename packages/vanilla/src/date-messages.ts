/** Literal labels for the shared native DatePicker/DateTimePicker mask segments. */
export interface DateInputMessages{
 day?:string;dayperiod?:string;hour?:string;minute?:string;month?:string;second?:string;
 /** Reserved for formats with an editable weekday part; current numeric date formats have none. */
 weekday?:string;
 year?:string;
}
export interface DateMessages{
 calendar?:string;previous?:string;next?:string;selectMonth?:string;selectYear?:string;selectDecade?:string;today?:string;time?:string;done?:string;invalid?:string;unavailable?:string;week?:string;
 dateInput?:DateInputMessages;
 /** Accessible name for the week-number column. Empty uses the visible week label. */
 weekColumnHeader?:string;
}
const segmentKeys=new Set(['day','dayperiod','hour','minute','month','second','weekday','year']);
const labelKeys=new Set(['calendar','previous','next','selectMonth','selectYear','selectDecade','today','time','done','invalid','unavailable','week','weekColumnHeader']);
function entries(value:unknown,keys:ReadonlySet<string>){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw TypeError('Invalid date messages');
 const result:Record<string,unknown>={};for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!keys.has(key)||!d||!('value' in d))throw TypeError('Invalid date message option '+String(key));if(d.value!==undefined)Object.defineProperty(result,key,{value:d.value,enumerable:true,writable:true,configurable:true})}return result
}
function textMessage(value:unknown,name:string,max:number,nonempty=false):string{
 if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(value)||nonempty&&!value.trim())throw TypeError('Invalid date message '+name);
 return value
}
/** Defensive detached snapshot; no property accessors, coercion, markup or callbacks. */
export function snapshotDateMessages(value:DateMessages|undefined):DateMessages|undefined{
 if(value===undefined)return undefined;
 const root=entries(value,new Set([...labelKeys,'dateInput'])),result:DateMessages={};
 for(const [key,text] of Object.entries(root)){
  if(key==='dateInput'){const input=entries(text,segmentKeys),segments:DateInputMessages={};for(const [part,label] of Object.entries(input))segments[part as keyof DateInputMessages]=textMessage(label,part,64,true);result.dateInput=segments}
  else result[key as Exclude<keyof DateMessages,'dateInput'>]=textMessage(text,key,256)
 }
 return result
}
/** Compose shared Grid, column and purpose-specific labels without replacing the whole nested map. */
export function mergeDateMessages(...values:(DateMessages|undefined)[]):DateMessages|undefined{
 let result:DateMessages|undefined;
 for(const value of values){if(!value)continue;result={...result,...value,...(result?.dateInput||value.dateInput?{dateInput:{...result?.dateInput,...value.dateInput}}:{})}}
 return result
}
