import {clockParts,clockIs24,clockHasSeconds,clockHasFraction,validateClockPattern,fixedClockPattern,secondClockPattern,formatWallClock,parseWallClock,parseWallClockDetailed} from './clock-pattern.js';
import {safeHtmlTemplate} from './safe-template.js';
import {dateLocale,localeDateDigits,canonicalDateDigits,dateDayPeriods,localeDateText} from './date-locale.js';
import {formatCivilDate,parseCivilDate,validateDatePattern,dateMaskParts,resolveStandardDatePattern,validateTwoDigitYearMax,expandTwoDigitYear,DEFAULT_TWO_DIGIT_YEAR_MAX,compileTimestampPattern,formatTimestamp,parseTimestamp,timestampFromCivil,timestampClockDefaults,type TimestampPattern,type TimestampAnchor} from './date-pattern.js';
import {snapshotDateMessages,type DateMessages,type DateInputMessages} from './date-messages.js';
export type {DateMessages,DateInputMessages} from './date-messages.js';
import {snapshotChoiceMessages,type ChoiceMessages} from './choice-messages.js';
export type {ChoiceMessages} from './choice-messages.js';
import {InputAdornmentPair,snapshotAdornment,snapshotChoiceOptionLabel,snapshotChoicePresentationTemplate,cloneChoicePresentation,type InputAdornment,type InputAdornmentIconName,validateInputAppearance,applyInputAppearance,fieldOptionsSnapshot,mergeFieldOptions,updateFieldConfig,type InputFieldOptions,type InputFieldPatch,type ConfigurableValueWidget,type ValidatedValueWidget,type FieldConfigurable,type WidgetValueChangeEvent} from './input-contract.js';
import {DataSource,getField,matches,matchText,type Filter,type Query,type NativeModelHandle,type DataSourceOptions} from './data.js';
import {button,debounce,el,icon,iconButton,Popup,resolveHost,uid,validatePopupOptions,type Host,type PopupWidgetOptions,type PopupCloseReason} from './dom.js';
/** Gregorian full or explicitly anchored period projections; runtime validates the bounded token/literal grammar. */
export type DateFormat='d'|'D'|'dd'|'ddd'|'dddd'|'MM'|'MMM'|'MMMM'|'m'|'M'|'y'|'Y'|'s'|'u'|'t'|'T'|'g'|'G'|'f'|'F'|`${string}H${string}`|`${string}h${string}`|`${string}mm${string}`|`${string}ss${string}`|`${string}tt${string}`|`${string}ff${string}`|'dd/MM/yyyy'|'yyyy-MM-dd'|'MM/dd/yyyy'|'yyyy/MM/dd'|'dd-MM-yyyy'|'MM-dd-yyyy'|`${string}yy${string}`|`${'M'|'MM'|'MMM'|'MMMM'}${''|'/'|'-'|' '|'.'|', '}${'d'|'dd'}`|`${'d'|'dd'}${''|'/'|'-'|' '|'.'|', '}${'M'|'MM'|'MMM'|'MMMM'}`|`${'dd'|'MM'|'MMM'|'MMMM'}${' '|', '}${'ddd'|'dddd'}`|`${'ddd'|'dddd'}${' '|', '}${'dd'|'MM'|'MMM'|'MMMM'}`;
export type DateTimeFormatMode='legacy'|'projection';
export type DateTimeFormat='t'|'T'|`${string}H${string}`|`${string}h${string}`;
export type DateComponentType='classic'|'modern';
export interface DateInterval {hour?:number;minute?:number;second?:number}
export type CalendarView='month'|'year'|'decade'|'century';
export interface CalendarCell {date:Date;value:number;inMonth:boolean;special:boolean;disabled:boolean;selected:boolean;/** Calendar day intersects absolute min/max, independently of disabled dates. */inRange:boolean;/** Detached supplied special dates; cloned only when the callback reads them. */readonly dates:readonly Date[];readonly datesCount:number;readonly iso:string;readonly year:number;readonly month:number;readonly weekday:number}
export interface CalendarWeek {date:Date;/** First displayed date of this calendar week, detached. */currentDate:Date;weekNumber:number;readonly currentDateIso:string}
export interface CalendarStaticTemplates {cellMode?:'month'|'range';templateMode?:'text'|'html';content?:string;empty?:string;weekNumber?:string;html?:{content?:string;empty?:string;weekNumber?:string}}
export interface CalendarTemplates extends Omit<CalendarStaticTemplates,'content'|'empty'|'weekNumber'>{/** Legacy callbacks keep adjacent-month policy; explicit templateMode defaults to absolute bounds. */content?:string|((cell:CalendarCell)=>string|Node);empty?:string|((cell:CalendarCell)=>string|Node);weekNumber?:string|((week:CalendarWeek)=>string|Node)}
type ResolvedCalendarTemplates={cellMode?:'month'|'range';content?:(cell:CalendarCell)=>string|Node;empty?:(cell:CalendarCell)=>string|Node;weekNumber?:(week:CalendarWeek)=>string|Node};
function snapshotCalendarTemplates(input:CalendarTemplates|undefined):ResolvedCalendarTemplates{
 if(input===undefined)return {};
 const plain=(v:unknown)=>!!v&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
 if(!plain(input))throw TypeError('Invalid calendar templates');
 const own=(value:unknown,allowed:readonly string[])=>{if(!plain(value))throw TypeError('Invalid calendar templates');const result:Record<string,unknown>={};for(const key of Reflect.ownKeys(value as object)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!allowed.includes(key)||!d||!('value'in d))throw TypeError('Invalid calendar template member');if(d.value!==undefined)Object.defineProperty(result,key,{value:d.value,enumerable:true})}return result};
 const slots=['content','empty','weekNumber'],raw=own(input,['cellMode','templateMode','html',...slots]),out:ResolvedCalendarTemplates={};
 const mode=raw.templateMode;if(mode!==undefined&&!['text','html'].includes(mode as string))throw TypeError('Invalid calendar template mode');if(raw.cellMode!==undefined&&!['month','range'].includes(raw.cellMode as string))throw TypeError('Invalid calendar cell mode');
 const explicit=mode!==undefined||slots.some(key=>typeof raw[key]==='string');out.cellMode=(raw.cellMode as CalendarStaticTemplates['cellMode'])??(explicit?'range':undefined);
 if(mode!==undefined&&raw.html!==undefined)throw TypeError('Conflicting calendar template modes');
 for(const key of slots){const value=raw[key];if(value===undefined)continue;if(typeof value!=='string'&&typeof value!=='function')throw TypeError('Invalid calendar callback or string');
  let render:(data:any)=>string|Node;
  if(mode==='html'){if(typeof value==='string')render=safeHtmlTemplate(value);else render=data=>{const result=value(data);if(typeof result!=='string')throw TypeError('Calendar HTML callback must return a string');return safeHtmlTemplate(result)(data)}}
  else if(typeof value==='string')render=()=>value;
  else if(mode==='text')render=data=>{const result=value(data);return typeof result==='string'?result:cloneChoicePresentation(result)};
  else render=value as (data:any)=>string|Node;
  Object.assign(out,{[key]:render});
 }
 if(raw.html!==undefined){const html=own(raw.html,slots);for(const [key,value] of Object.entries(html)){if(typeof value!=='string'||Object.hasOwn(out,key))throw TypeError('Invalid or conflicting calendar HTML template');Object.assign(out,{[key]:safeHtmlTemplate(value)})}}
 if(explicit&&out.cellMode==='range'&&!out.empty)out.empty=()=>'';
 return out
}
function snapshotCalendarDates(input:readonly Date[]|undefined):Date[]{if(input===undefined)return [];if(!Array.isArray(input)||Object.getPrototypeOf(input)!==Array.prototype||input.length>10000||Reflect.ownKeys(input).length!==input.length+1)throw TypeError('Calendar dates require a bounded dense array');const result:Date[]=[];for(let i=0;i<input.length;i++){const d=Object.getOwnPropertyDescriptor(input,String(i));if(!d||!('value'in d)||!(d.value instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(d.value)))throw TypeError('Invalid calendar date');result.push(new Date(Date.prototype.getTime.call(d.value)))}return result}
const DATE_FORMATS:readonly DateFormat[]=['dd/MM/yyyy','yyyy-MM-dd','MM/dd/yyyy','yyyy/MM/dd','dd-MM-yyyy','MM-dd-yyyy'];
const TIME_FORMATS:readonly DateTimeFormat[]=['HH:mm','hh:mm tt','h:mm tt','HH:mm:ss','hh:mm:ss tt','h:mm:ss tt'];
const COMBINED_CLOCKS=[...TIME_FORMATS].sort((a,b)=>b.length-a.length);
/** Native locale clock convention; AM/PM remains the existing strict Latin marker. */
export function resolveStandardTimeFormat(format:DateTimeFormat,culture:string):DateTimeFormat{
 if(format!=='t'&&format!=='T')return format;
 const locale=dateLocale(culture).locale,cycle=new Intl.DateTimeFormat(locale,{calendar:'gregory',numberingSystem:'latn',hour:'numeric',minute:'2-digit'}).resolvedOptions().hourCycle,is12=cycle==='h11'||cycle==='h12';
 const f=new Intl.DateTimeFormat(locale,{calendar:'gregory',numberingSystem:'latn',timeZone:'UTC',hour:'numeric',minute:'2-digit',...(format==='T'?{second:'2-digit' as const}:{}),hourCycle:is12?'h12':'h23'});
 const quote=(raw:string)=>{const v=localeDateText(raw);return !v?'':/^[ /.,:-]+$/.test(v)?v:"'"+v.replaceAll('\\','\\\\').replaceAll("'","''")+"'"};
 const pattern=f.formatToParts(new Date(Date.UTC(2024,0,2,4,5,6))).map(part=>part.type==='hour'?(is12?'h':'H').repeat(part.value.length===2?2:1):part.type==='minute'?'mm':part.type==='second'?'ss':part.type==='dayPeriod'?'tt':part.type==='literal'?quote(part.value):'').join('');
 validateClockPattern(pattern);return pattern as DateTimeFormat
}

function combinedDateClock(format:DateFormat,culture='vi-VN'):DateTimeFormat|undefined{
 if(format==='s')return 'HH:mm:ss';if(['g','G','f','F'].includes(format))return format==='G'||format==='F'?'T':'t';
 const legacy=COMBINED_CLOCKS.find(clock=>format.endsWith(' '+clock));if(legacy)return legacy;
 const matches:string[]=[];for(let i=0;i<format.length;i++)if(format[i]===' '){const date=format.slice(0,i),clock=format.slice(i+1);try{validateClockPattern(clock);validateDatePattern(resolveStandardDatePattern(date,culture),culture);matches.push(clock)}catch{}}
 return matches.length===1?matches[0] as DateTimeFormat:undefined
}
function resolveDatePreset(format:DateFormat,withTime:boolean,timeFormat:DateTimeFormat,culture:string,fixed=false):{date:DateFormat;clock:DateTimeFormat}{
 let date=format,clock=timeFormat;const combined=combinedDateClock(format,culture);
 if(combined!==undefined){
  if(!withTime)throw RangeError('Combined date/time format requires DateTimePicker');
  date=format==='s'?'yyyy-MM-dd':['g','G','f','F'].includes(format)?format==='g'||format==='G'?'d':'D':format.slice(0,-combined.length-1) as DateFormat;clock=combined
 }
 return {date:resolveStandardDatePattern(date,culture,fixed) as DateFormat,clock:resolveStandardTimeFormat(clock,culture)}
}
/** Use extended grammar only when the original date + clock contract does
 * not apply. Existing date-only and separated formats keep their exact rules. */
function advancedTimestamp(format:DateFormat,culture:string,projection=false):TimestampPattern|undefined{
 if(format==='u'||format==='t'||format==='T')return compileTimestampPattern(format==='u'?'u':resolveStandardTimeFormat(format,culture),culture,projection);
 if(projection){
  if(format==='s')format='yyyy-MM-dd HH:mm:ss';
  else if(['g','G','f','F'].includes(format)){const preset=resolveDatePreset(format,true,'HH:mm',culture);format=(preset.date+' '+preset.clock) as DateFormat}
  else format=resolveStandardDatePattern(format,culture) as DateFormat;
  return compileTimestampPattern(format,culture,true)
 }
 if(combinedDateClock(format,culture)!==undefined)return undefined;
 try{validateDatePattern(resolveStandardDatePattern(format,culture),culture);return undefined}catch{}
 return compileTimestampPattern(format,culture)
}
function timestampPopupClock(pattern:TimestampPattern):DateTimeFormat{
 return clockIs24(pattern.clock)?clockHasSeconds(pattern.clock)?'HH:mm:ss':'HH:mm':clockHasSeconds(pattern.clock)?'hh:mm:ss tt':'hh:mm tt'
}
const VIEWS:readonly CalendarView[]=['month','year','decade','century'];
export interface WidgetOpeningEvent<T> {
 readonly sender:T;
 readonly view:T extends ChoiceWidget<any>?'date'|'suggestions':'date'|'time'|'suggestions';
 readonly defaultPrevented:boolean;
 preventDefault():void;
}
export interface WidgetClosingEvent<T> {
 readonly sender:T;
 readonly view:T extends ChoiceWidget<any>?'date'|'suggestions':'date'|'time'|'suggestions';
 readonly reason:PopupCloseReason;
 readonly defaultPrevented:boolean;
 preventDefault():void;
}
function permitClosing<T>(sender:T,view:WidgetClosingEvent<T>['view'],reason:PopupCloseReason,callback?:((event:WidgetClosingEvent<T>)=>boolean|void)){
 if(!callback)return true;let prevented=false;
 const event:WidgetClosingEvent<T>={sender,view,reason,get defaultPrevented(){return prevented},preventDefault(){prevented=true}};
 return callback.call(sender,event)!==false&&!prevented;
}
function permitOpening<T>(sender:T,view:WidgetOpeningEvent<T>['view'],callback?:((event:WidgetOpeningEvent<T>)=>boolean|void)){
 if(!callback)return true;let prevented=false;
 const event:WidgetOpeningEvent<T>={sender,view,get defaultPrevented(){return prevented},preventDefault(){prevented=true}};
 return callback.call(sender,event)!==false&&!prevented;
}
/** A committed date change. Date accessors return fresh snapshots, not mutable widget state. */
export interface DateChangeEvent extends WidgetValueChangeEvent<DatePicker,Date|null,'input'|'calendar'|'today'|'time'|'programmatic'> {
 readonly sender:DatePicker;
 readonly previous:Date|null;
 readonly value:Date|null;
 readonly source:'input'|'calendar'|'today'|'time'|'programmatic';
}
export type DatePopupView='date'|'time';
export interface DatePopupEvent {readonly sender:DatePicker;readonly view:DatePopupView}
export interface DateKeydownEvent {
 readonly sender:DatePicker;
 readonly originalEvent:KeyboardEvent;
 readonly view:'input'|DatePopupView;
 readonly key:string;
 readonly keyCode:number;
 readonly altKey:boolean;
 readonly ctrlKey:boolean;
 readonly metaKey:boolean;
 readonly shiftKey:boolean;
 preventKendoKeydown:boolean;
 readonly defaultPrevented:boolean;
 preventDefault():void;
}
/** Calendar footer actions are safe native buttons, not interpreted HTML. */
export type DateFooterAction={label:string;days:number;date?:never;clear?:never}|{label:string;date:Date;days?:never;clear?:never}|{label:string;clear:true;days?:never;date?:never};
export interface DateFooterActions{actions:readonly DateFooterAction[]}
/** Detached scalar calendar footer context. Callback receives a fresh local today Date separately. */
export interface DateFooterContext{readonly year:number;readonly month:number;readonly day:number;readonly weekday:number;readonly iso:string;readonly formatted:string;readonly available:boolean}
export type DateFooterStaticTemplate={htmlTemplate:string;template?:never;templateMode?:never}|{templateMode:'text'|'html';template:string;htmlTemplate?:never};
export type DateFooterTemplate=DateFooterStaticTemplate|{templateMode:'text'|'html';template:(today:Date,context:DateFooterContext)=>string|Node;htmlTemplate?:never};

/** Optional reconfiguration of native constructor options. Null clears an optional member. */
export type DateOptionsPatch=InputFieldPatch & {[K in Exclude<keyof DateTimeOptions,keyof InputFieldOptions>]?:DateTimeOptions[K]|null};
/** Explicit migration for the documented reset-to-construction-value behavior. */
export interface DateSetOptionsConfig {valueMode?:'preserve'|'initial'}
export interface DateOptions extends PopupWidgetOptions,InputFieldOptions {componentType?:DateComponentType;dateInput?:boolean;autoCorrectParts?:boolean;autoAdjust?:boolean;autoFill?:boolean;value?:Date|null;min?:Date;max?:Date;format?:DateFormat;/** Explicit Gregorian anchor for omitted year/month in a partial date pattern; committed value takes precedence. */referenceDate?:Date;/** Inclusive end of the 100-year yy input window; default 2029. */twoDigitYearMax?:number;onOpening?:(this:DatePicker,event:WidgetOpeningEvent<DatePicker>)=>boolean|void;onClosing?:(this:DatePicker,event:WidgetClosingEvent<DatePicker>)=>boolean|void;onOpen?:(this:DatePicker,event:DatePopupEvent)=>void;onClose?:(this:DatePicker,event:DatePopupEvent)=>void;onChange?:(this:DatePicker,value:Date|null,event:DateChangeEvent)=>void;allowEmpty?:boolean;culture?:string;firstDayOfWeek?:number;disableDates?:((date:Date)=>boolean)|readonly Date[];parseFormats?:readonly DateFormat[];messages?:DateMessages;weekNumber?:boolean;dates?:readonly Date[];month?:CalendarTemplates;footer?:boolean|string|((today:Date,context:DateFooterContext)=>string|Node)|DateFooterActions|DateFooterTemplate;start?:CalendarView;depth?:CalendarView;ARIATemplate?:(date:Date)=>string;onKeyDown?:(this:DatePicker,event:KeyboardEvent,context:DateKeydownEvent)=>boolean|void;onKendoKeydown?:(this:DatePicker,event:DateKeydownEvent)=>boolean|void}
export interface DateTimeOptions extends DateOptions {/** Exact primary projection, including date-only or partial clocks; legacy date + timeFormat remains the default. */formatMode?:DateTimeFormatMode;interval?:number|DateInterval;timeInterval?:number;timeFormat?:DateTimeFormat;startTime?:Date;endTime?:Date}
const pad=(n:number)=>String(n).padStart(2,'0');
function calendarDate(y:number,m:number,d:number,h=0,min=0,sec=0,ms=0){const result=new Date(0);result.setFullYear(y,m,d);result.setHours(h,min,sec,ms);return result}
function day(d:Date){return calendarDate(d.getFullYear(),d.getMonth(),d.getDate());}
/** Machine-only Gregorian key includes adjacent disabled year 0/10000 cells at the supported calendar boundary. */
function calendarId(d:Date){return String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function timeMinute(d:Date){return d.getHours()*60+d.getMinutes()}
function secondFormat(format:DateTimeFormat){return clockHasSeconds(format)}
function clock24(format:DateTimeFormat){return clockIs24(format)}
function maskClock(format:DateTimeFormat):DateTimeFormat{return fixedClockPattern(format) as DateTimeFormat}
function timeSecond(d:Date){return timeMinute(d)*60+d.getSeconds()}
const formatClock=formatWallClock,parseClock=parseWallClock;
export function formatDate(value:Date,format:DateFormat='dd/MM/yyyy',withTime=false,timeFormat:DateTimeFormat='HH:mm',culture='vi-VN',formatMode:DateTimeFormatMode='legacy'):string{if(!['legacy','projection'].includes(formatMode)||!withTime&&formatMode==='projection')throw RangeError('Invalid DateTime formatMode');culture=dateLocale(culture).locale;const advanced=withTime?advancedTimestamp(format,culture,formatMode==='projection'):undefined;if(advanced)return formatTimestamp(value,advanced);const preset=resolveDatePreset(format,withTime,timeFormat,culture);return formatCivilDate(value,preset.date,culture)+(withTime?' '+formatClock(timeSecond(value),preset.clock,culture,value.getMilliseconds()):'')}

 /** Strict local calendar parsing: rollover and nonexistent local wall times are rejected.
  * A date-only day with a midnight DST gap is still a valid calendar day. */
export function parseDate(raw:string,format:DateFormat='dd/MM/yyyy',withTime=false,timeFormat:DateTimeFormat='HH:mm',culture='vi-VN',twoDigitYearMax=DEFAULT_TWO_DIGIT_YEAR_MAX,referenceDate?:Date,formatMode:DateTimeFormatMode='legacy'):Date|null{if(!['legacy','projection'].includes(formatMode)||!withTime&&formatMode==='projection')return null;if(referenceDate!==undefined){if(!(referenceDate instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(referenceDate)))return null;referenceDate=new Date(Date.prototype.getTime.call(referenceDate))}return parseDateCore(raw,format,withTime,timeFormat,culture,twoDigitYearMax,undefined,civilAnchor(referenceDate),formatMode==='projection')}
function parseDateCore(raw:string,format:DateFormat,withTime:boolean,timeFormat:DateTimeFormat,culture:string,twoDigitYearMax:number,yearHint?:number,anchor?:TimestampAnchor,projection=false):Date|null{
 try{culture=dateLocale(culture).locale;validateTwoDigitYearMax(twoDigitYearMax);const advanced=withTime?advancedTimestamp(format,culture,projection):undefined;if(advanced)return parseTimestamp(raw,advanced,twoDigitYearMax,yearHint,anchor);const preset=resolveDatePreset(format,withTime,timeFormat,culture);format=preset.date;timeFormat=preset.clock;validateClockPattern(timeFormat)}catch{return null}
 if(typeof raw!=='string'||raw.length>256)return null;
 const candidates=new Map<number,Date>(),splits=withTime?Array.from(raw.matchAll(/ /g),m=>m.index!):[raw.length];
 for(const split of splits){const fields=parseCivilDate(raw.slice(0,split),format,culture,twoDigitYearMax,yearHint,anchor),clock=withTime?parseWallClockDetailed(raw.slice(split+1),timeFormat,culture):{seconds:0,milliseconds:0};if(!fields||!clock||fields.digitKind&&'digitKind'in clock&&clock.digitKind&&fields.digitKind!==clock.digitKind)continue;
 const n=clock.seconds,{year,month,day}=fields,h=Math.floor(n/3600),m=Math.floor(n/60)%60,sec=n%60,ms=clock.milliseconds,dt=calendarDate(year,month-1,day,h,m,sec,ms);if(dt.getFullYear()===year&&dt.getMonth()===month-1&&dt.getDate()===day&&(!withTime||dt.getHours()===h&&dt.getMinutes()===m&&dt.getSeconds()===sec&&dt.getMilliseconds()===ms))candidates.set(+dt,dt);if(candidates.size>1)return null}
 return candidates.size===1?candidates.values().next().value!:null
}

const civilAnchor=(date:Date|null|undefined)=>date?{year:date.getFullYear(),month:date.getMonth()+1,day:date.getDate(),hour:date.getHours(),minute:date.getMinutes(),second:date.getSeconds(),milliseconds:date.getMilliseconds()}:undefined;
type DateSegmentKey='yyyy'|'yy'|'MM'|'dd'|'ddd'|'dddd'|'HH'|'hh'|'mm'|'ss'|'tt'|'f'|'ff'|'fff'|'offsetSign'|'offsetHour'|'offsetMinute';
const weekdaySegment=(key:DateSegmentKey)=>key==='ddd'||key==='dddd';
interface DateSegment{key:DateSegmentKey;start:number;end:number; names?:readonly string[];variable?:boolean;shortPeriod?:boolean}
const messagePart:Partial<Record<DateSegmentKey,keyof DateInputMessages>>={yyyy:'year',yy:'year',MM:'month',dd:'day',ddd:'weekday',dddd:'weekday',HH:'hour',hh:'hour',mm:'minute',ss:'second',tt:'dayperiod',f:'second',ff:'second',fff:'second'};
interface DateMaskPresentation{canonical:string;display:string;parts:DateSegment[]}
/** Empty localized segments are display-only labels. Canonical numeric positions
 * and underscore state never depend on message text or its UTF-16 length. */
function presentDateMask(raw:string,segments:readonly DateSegment[],messages:DateInputMessages,weekday?:number,locale='vi-VN'):DateMaskPresentation{
 const parts:DateSegment[]=[];let display='',previous=0;
 for(const seg of segments){display+=raw.slice(previous,seg.start);const start=display.length,part=raw.slice(seg.start,seg.end),derived=weekdaySegment(seg.key)&&weekday!==undefined?new Intl.DateTimeFormat(locale,{calendar:'gregory',numberingSystem:'latn',timeZone:'UTC',weekday:seg.key==='ddd'?'short':'long'}).formatToParts(new Date(Date.UTC(2024,0,7+weekday))).find(part=>part.type==='weekday')?.value.normalize('NFC'):undefined,messageKey=messagePart[seg.key],label=/^_+$/.test(part)&&messageKey?messages[messageKey]:undefined;const named=seg.names&&/^\d{2}$/.test(part)?seg.names[Number(part)-1]:undefined;const localized=seg.key==='tt'&&(part==='AM'||part==='PM')?dateDayPeriods(locale,seg.shortPeriod)[part==='AM'?0:1]:localeDateDigits(seg.variable&&/^\d{2}$/.test(part)?String(Number(part)):part,locale);display+=derived??label??named??localized;parts.push({key:seg.key,start,end:display.length});previous=seg.end}
 display+=raw.slice(previous);return {canonical:raw,display,parts}
}
function dateMask(format:DateFormat,datetime:boolean,timeFormat:DateTimeFormat,culture:string,advanced?:TimestampPattern){
 const segments:DateSegment[]=[];let blank='';
 const literal=(text:string)=>blank+=text;
 const append=(key:DateSegmentKey,names?:readonly string[],variable=false,shortPeriod=false,width=key.length)=>{const start=blank.length;blank+='_'.repeat(width);segments.push({key,start,end:blank.length,names,variable,shortPeriod})};
 if(advanced){
  const names=new Map<string,readonly string[]>();if(advanced.date)for(const part of dateMaskParts(advanced.date,culture,true))if('token'in part&&part.names)names.set(part.token,part.names);
  for(const part of advanced.parts){if('literal'in part){literal(part.literal);continue}const token=part.token;
   if(token==='zzz'){append('offsetSign',undefined,false,false,1);append('offsetHour',undefined,false,false,2);literal(':');append('offsetMinute',undefined,false,false,2);continue}
   const key=({'M':'MM','MMM':'MM','MMMM':'MM','d':'dd','H':'HH','h':'hh','m':'mm','s':'ss','t':'tt'} as Partial<Record<string,DateSegmentKey>>)[token]??token as DateSegmentKey;
   append(key,names.get(token),['M','d','H','h','m','s'].includes(token),token==='t')
  }return {blank,segments}
 }
 for(const part of dateMaskParts(format,culture)){if('literal'in part){literal(part.literal);continue}
  const token=part.token,key=token==='M'||token==='MMM'||token==='MMMM'?'MM':token==='d'?'dd':token;
  append(key,token==='MMM'||token==='MMMM'?part.names:undefined)
 }
 if(datetime){literal(' ');for(const part of clockParts(maskClock(timeFormat))){if('literal'in part)literal(part.literal);else append(part.token as DateSegmentKey)}}
 return {blank,segments};
}
function maskValues(raw:string,mask:ReturnType<typeof dateMask>):Partial<Record<DateSegmentKey,string>>|null{
 if(raw.length!==mask.blank.length)return null;
 const fields:Partial<Record<DateSegmentKey,string>>={};let literal=raw;
 for(const seg of mask.segments){const v=raw.slice(seg.start,seg.end);if(!(weekdaySegment(seg.key)?/^_+$/:seg.key==='tt'?/^(?:AM|PM|__|A_|P_)$/i:seg.key==='offsetSign'?/^[+_-]$/:/^[0-9_]+$/).test(v))return null;fields[seg.key]=v;literal=literal.slice(0,seg.start)+'_'.repeat(seg.end-seg.start)+literal.slice(seg.end)}
 return literal===mask.blank?fields:null;
}
function replaceSegment(raw:string,seg:DateSegment,value:string){return raw.slice(0,seg.start)+value+raw.slice(seg.end)}
function clampDatePart(n:number,min:number,max:number){return Math.max(min,Math.min(max,n))}
function monthDays(y:number,m:number){return m===2?(y%4===0&&(y%100!==0||y%400===0)?29:28):[4,6,9,11].includes(m)?30:31}
function isoWeek(date:Date){const d=new Date(0);d.setUTCFullYear(date.getFullYear(),date.getMonth(),date.getDate());d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const jan=new Date(0);jan.setUTCFullYear(d.getUTCFullYear(),0,1);jan.setUTCHours(0,0,0,0);return Math.ceil(((+d-+jan)/86400000+1)/7)}
function dateFooter(value:DateOptions['footer']):DateOptions['footer']{
 if(value===undefined||typeof value==='boolean'||typeof value==='string'||typeof value==='function')return value;
 const own=(record:unknown,keys:readonly string[])=>{if(!record||typeof record!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(record)))throw TypeError('Invalid calendar footer');const descriptors=Object.getOwnPropertyDescriptors(record);if(Object.keys(descriptors).some(k=>!keys.includes(k)||!('value' in descriptors[k]))||Object.getOwnPropertySymbols(record).length)throw TypeError('Invalid calendar footer');return Object.fromEntries(Object.entries(descriptors).map(([k,d])=>[k,d.value]))};
 const config=own(value,['actions','htmlTemplate','templateMode','template']);
 if(!Object.hasOwn(config,'actions')){
  const {htmlTemplate,templateMode,template}=config;if(Object.hasOwn(config,'htmlTemplate')){if(Object.keys(config).length!==1||typeof htmlTemplate!=='string')throw TypeError('Invalid or conflicting calendar footer HTML template');const render=safeHtmlTemplate(htmlTemplate);return (_today,context)=>render(context,context)}
  if(Object.keys(config).length!==2||!['text','html'].includes(templateMode as string)||typeof template!=='string'&&typeof template!=='function')throw TypeError('Invalid calendar footer template');
  if(templateMode==='html'){if(typeof template==='string'){const render=safeHtmlTemplate(template);return (_today,context)=>render(context,context)}return (today,context)=>{const text=template(today,context);if(typeof text!=='string')throw TypeError('Calendar HTML footer callback must return a string');return safeHtmlTemplate(text)(context,context)}}
  if(typeof template==='string')return template;return (today,context)=>{const content=template(today,context);return typeof content==='string'?content:cloneChoicePresentation(content)}
 }
 if(Object.keys(config).length!==1)throw TypeError('Conflicting calendar footer actions/template');const {actions}=config;if(!Array.isArray(actions)||actions.length<1||actions.length>8)throw RangeError('Calendar footer supports 1–8 actions');
 if(Object.getPrototypeOf(actions)!==Array.prototype||Reflect.ownKeys(actions).length!==actions.length+1)throw TypeError('Invalid calendar footer actions');
 const items:unknown[]=[];for(let i=0;i<actions.length;i++){const d=Object.getOwnPropertyDescriptor(actions,String(i));if(!d||!('value' in d))throw TypeError('Invalid calendar footer action');items.push(d.value)}
 return {actions:items.map(raw=>{
  const action=own(raw,['label','days','date','clear']),label=action.label;
  if(typeof label!=='string'||!label.trim()||label.length>80||/[\x00-\x1f\x7f]/.test(label))throw TypeError('Invalid footer action label');
  if(['days','date','clear'].filter(k=>Object.hasOwn(action,k)).length!==1)throw TypeError('Choose one footer action');
  if(Object.hasOwn(action,'days')){if(!Number.isSafeInteger(action.days)||Math.abs(action.days)>3660)throw RangeError('Invalid footer days');return {label,days:action.days as number}}
  if(Object.hasOwn(action,'date')){if(!(action.date instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(action.date)))throw RangeError('Invalid footer date');return {label,date:new Date(Date.prototype.getTime.call(action.date))}}
  if(action.clear!==true)throw TypeError('Invalid footer clear action');return {label,clear:true as const}
 })}
}
function calendarContent(host:HTMLElement,content:string|Node){if(typeof content==='string')host.textContent=content;else if(content instanceof Node)host.replaceChildren(content.cloneNode(true));else throw TypeError('Calendar template must return text or Node')}
export class DatePicker implements ValidatedValueWidget<Date|null>,FieldConfigurable{
 readonly element:HTMLElement;readonly input:HTMLInputElement;private sourceAccentLocale?:string;private pop:Popup;private status:HTMLSpanElement;private toggleButton:HTMLButtonElement;private timeButton?:HTMLButtonElement;private current:Date|null=null;private cursor:Date=new Date();private opts:Omit<DateTimeOptions,'month'> & {month?:ResolvedCalendarTemplates};private disabled=false;private readOnly=false;private events=new AbortController();private format:DateFormat;private view:CalendarView='month';private firstDay:number;private locale:string;private interval:number;private timeFormat:DateTimeFormat;private listTimeFormat:DateTimeFormat;private start:CalendarView;private depth:CalendarView;private minMinute:number;private maxMinute:number;private special=new Set<number>();private excluded=new Set<number>();private segments?:ReturnType<typeof dateMask>;private segmentPresentation?:DateMaskPresentation;private composingDate=false;private suppressedDateKeys=new WeakSet<KeyboardEvent>();private dispatchedDateKeys=new WeakSet<KeyboardEvent>();private opening=false;private switching=false;private closingView=false;private componentType:DateComponentType;private timePanel=false;private slotInterval?:{hour:number;minute:number;second:number};private primaryTimestamp?:TimestampPattern;private primaryFormat?:DateFormat;private requestedFormat?:DateFormat;private requestedClock?:DateTimeFormat;private requestedParseFormats:DateFormat[]=[];private initialValueProvided=false;private initialValue:Date|null=null;private configuring=false;private validatingOptions=false;private replacingPopup=false;
 constructor(host:Host,opts:DateTimeOptions={},private datetime=false){
  // Resolve aliases before interval/segmented validation; existing concrete
  // options and their defaults are unchanged.
  if(opts.formatMode!==undefined&&(!datetime||!['legacy','projection'].includes(opts.formatMode)))throw RangeError('Invalid DateTime formatMode');
  const culture=dateLocale(opts.culture??'vi-VN').locale,localeDefault=culture!=='vi-VN'&&opts.culture!==undefined,projection=opts.formatMode==='projection',requested=opts.format??(projection?((localeDefault?resolveStandardDatePattern('d',culture):'dd/MM/yyyy')+' '+resolveStandardTimeFormat(opts.timeFormat??(localeDefault?'t':'HH:mm'),culture)) as DateFormat:localeDefault?datetime&&opts.timeFormat===undefined?'g':'d':'dd/MM/yyyy'),advanced=datetime?advancedTimestamp(requested,culture,projection):undefined,combined=!!advanced||combinedDateClock(requested,culture)!==undefined;this.primaryTimestamp=advanced;this.primaryFormat=advanced?requested:undefined;
  this.requestedFormat=opts.format;this.requestedClock=opts.timeFormat;this.initialValueProvided=Object.hasOwn(opts,'value')&&opts.value!==undefined;
  const listClock=combined&&opts.timeFormat!==undefined?resolveStandardTimeFormat(opts.timeFormat,culture):undefined;if(listClock!==undefined)validateClockPattern(listClock);
  const preset=advanced?{date:resolveStandardDatePattern('d',culture) as DateFormat,clock:timestampPopupClock(advanced)}:resolveDatePreset(requested,datetime,opts.timeFormat??'HH:mm',culture,opts.dateInput===true);
  opts={...opts,...(opts.culture!==undefined?{culture}:{}),format:preset.date,...(combined||opts.timeFormat!==undefined?{timeFormat:preset.clock}:{})};
  validatePopupOptions(opts);this.componentType=opts.componentType??'classic';if(!['classic','modern'].includes(this.componentType))throw RangeError('Invalid date componentType');if(opts.interval!==undefined&&(!datetime||opts.timeInterval!==undefined))throw TypeError('interval requires DateTimePicker and cannot be combined with timeInterval');if(typeof opts.interval==='object'){const v=opts.interval;if(!v||Array.isArray(v)||Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null||this.componentType!=='modern'||Object.keys(v).some(k=>!['hour','minute','second'].includes(k))||[v.hour,v.minute,v.second].some(n=>n!==undefined&&(!Number.isSafeInteger(n)||n<0))||(v.hour??0)>23||(v.minute??0)>59||(v.second??0)>59)throw RangeError('Invalid date interval cadence');this.slotInterval={hour:v.hour||1,minute:v.minute||1,second:v.second||(typeof opts.timeFormat==='string'&&secondFormat(listClock??opts.timeFormat)?1:0)}}else if(opts.interval!==undefined&&typeof opts.interval!=='number')throw TypeError('Invalid date interval');for(const flag of [opts.dateInput,opts.autoCorrectParts,opts.autoAdjust,opts.autoFill])if(flag!==undefined&&typeof flag!=='boolean')throw TypeError('Invalid dateInput option');if(datetime&&opts.autoFill===true)throw TypeError('autoFill is DatePicker only');if(opts.dateInput!==true&&(opts.autoCorrectParts!==undefined||opts.autoAdjust!==undefined||opts.autoFill!==undefined))throw TypeError('Date correction requires dateInput:true');this.format=opts.format??'dd/MM/yyyy';const referenceDate=opts.referenceDate===undefined?undefined:opts.referenceDate instanceof Date?new Date(Date.prototype.getTime.call(opts.referenceDate)):null;if(referenceDate!==undefined&&(!referenceDate||!Number.isFinite(+referenceDate)||referenceDate.getFullYear()<1||referenceDate.getFullYear()>9999))throw RangeError('Invalid referenceDate');this.opts={...opts,referenceDate:referenceDate??undefined,month:undefined,min:opts.min&&new Date(opts.min),max:opts.max&&new Date(opts.max),dates:snapshotCalendarDates(opts.dates)};this.firstDay=opts.firstDayOfWeek??dateLocale(culture).firstDay;this.locale=culture;if(datetime&&this.componentType==='modern'&&opts.timeInterval===undefined&&(opts.interval===undefined||opts.interval===0)&&typeof opts.timeFormat==='string'&&secondFormat(listClock??opts.timeFormat))this.slotInterval={hour:1,minute:1,second:1};this.interval=opts.timeInterval??(typeof opts.interval==='number'?(opts.interval===0&&this.componentType==='modern'?1:opts.interval):this.slotInterval?.minute??(this.componentType==='modern'?1:30));this.timeFormat=opts.timeFormat??(this.slotInterval?.second?'HH:mm:ss':'HH:mm');this.listTimeFormat=listClock??this.timeFormat;if(clockHasFraction(this.listTimeFormat))this.listTimeFormat=clock24(this.listTimeFormat)?'HH:mm:ss':'hh:mm:ss tt';this.start=opts.start??'month';this.depth=opts.depth??'month';
  validateClockPattern(this.timeFormat);if(opts.parseFormats!==undefined&&(!Array.isArray(opts.parseFormats)||opts.parseFormats.length>32))throw new RangeError('Invalid date format');
  this.opts.twoDigitYearMax=validateTwoDigitYearMax(opts.twoDigitYearMax===undefined?DEFAULT_TWO_DIGIT_YEAR_MAX:opts.twoDigitYearMax);
  this.requestedParseFormats=[...(opts.parseFormats??[])];const formats=[...new Set([advanced?requested:this.format,...this.requestedParseFormats])];if(formats.length>32)throw new RangeError('Too many date parse formats');
  for(const format of formats){if(datetime&&advancedTimestamp(format,this.locale,projection))continue;const parsed=resolveDatePreset(format,datetime,this.timeFormat,this.locale);if(!DATE_FORMATS.includes(parsed.date))validateDatePattern(parsed.date,this.locale)}
  if(!VIEWS.includes(this.start)||!VIEWS.includes(this.depth)||VIEWS.indexOf(this.start)<VIEWS.indexOf(this.depth))throw new RangeError('Invalid calendar start/depth');
  for(const value of [opts.startTime,opts.endTime,...(Array.isArray(opts.disableDates)?opts.disableDates:[])])if(!(value===undefined||value instanceof Date&&Number.isFinite(+value)))throw new RangeError('Invalid calendar date');
  this.minMinute=opts.startTime?timeMinute(opts.startTime):0;this.maxMinute=opts.endTime?timeMinute(opts.endTime):1439;if(this.minMinute>this.maxMinute)throw new RangeError('startTime must not exceed endTime');
  this.special=new Set((this.opts.dates??[]).map(d=>+day(d)));this.excluded=new Set(Array.isArray(opts.disableDates)?opts.disableDates.map(d=>+day(d)):[]);
  const animationSnapshot=(raw:DateOptions['animation']):DateOptions['animation']=>raw&&{open:raw.open&&{...raw.open},close:raw.close&&{...raw.close}};
  this.opts.animation=animationSnapshot(opts.animation);this.opts.popup=opts.popup&&{...opts.popup,adjustSize:opts.popup.adjustSize&&{...opts.popup.adjustSize},animation:animationSnapshot(opts.popup.animation)};
  this.opts.startTime=opts.startTime&&new Date(opts.startTime);this.opts.endTime=opts.endTime&&new Date(opts.endTime);this.opts.interval=typeof opts.interval==='object'?{...opts.interval}:opts.interval;this.opts.disableDates=Array.isArray(opts.disableDates)?snapshotCalendarDates(opts.disableDates):opts.disableDates;
  this.opts.parseFormats=formats;this.opts.footer=dateFooter(opts.footer);this.opts.messages=snapshotDateMessages(opts.messages);this.opts.month=snapshotCalendarTemplates(opts.month);if(opts.dateInput)this.segments=dateMask(this.format,datetime,this.timeFormat,this.locale,this.primaryTimestamp);
  validateInputAppearance(opts,'date');
  for(const fn of [opts.ARIATemplate,opts.onKeyDown,opts.onKendoKeydown,opts.onOpening,opts.onClosing,opts.onOpen,opts.onClose,opts.onChange])if(fn!==undefined&&typeof fn!=='function')throw new TypeError('Invalid calendar callback');
  if(!Number.isInteger(this.firstDay)||this.firstDay<0||this.firstDay>6)throw new RangeError('firstDayOfWeek must be 0–6');
  if(!Number.isInteger(this.interval)||this.interval<1||this.interval>1440)throw new RangeError('timeInterval must be 1–1440 minutes');
  if((opts.min!=null&&(!(opts.min instanceof Date)||!Number.isFinite(opts.min.getTime())))||(opts.max!=null&&(!(opts.max instanceof Date)||!Number.isFinite(opts.max.getTime())))||(opts.min&&opts.max&&(datetime?opts.min>opts.max:day(opts.min)>day(opts.max))))throw new RangeError('Invalid date bounds');
  // Validate locale before attaching any DOM or listeners.
  new Intl.DateTimeFormat(this.locale);const initial=opts.value==null?null:this.normalized(opts.value);if(initial!==null&&!this.inRange(initial))throw new RangeError('Date outside allowed range');this.opts.value=initial===null?null:new Date(initial);this.initialValue=initial===null?null:new Date(initial);const initialDisplay=initial?this.inputText(initial):'';
  const root=resolveHost(host);this.element=el('div','xv-widget xv-date');this.element.lang=this.locale;this.input=el('input','xv-input');this.input.type='text';applyInputAppearance(this.element,this.input,opts,this.segments&&!this.namedMonthMask()&&!this.primaryTimestamp?.offset&&(!datetime||clock24(this.timeFormat))?'numeric':'text');if(this.segments)this.element.dataset.xvDateInput='true';this.input.autocomplete='off';this.input.placeholder=opts.placeholder??this.datePlaceholder();this.input.setAttribute('aria-label',opts.label??(datetime?'Ngày giờ':'Ngày'));this.input.setAttribute('aria-haspopup','dialog');this.input.setAttribute('aria-expanded','false');this.input.required=opts.allowEmpty===false;
  this.toggleButton=iconButton('calendar',datetime?'Chọn ngày giờ':'Chọn ngày',()=>this.toggleDateView('date'));
  const wrap=el('div','xv-control');wrap.append(this.input,this.toggleButton);if(datetime){this.timeButton=iconButton('clock','Chọn giờ',()=>this.toggleDateView('time'));wrap.append(this.timeButton);this.element.dataset.xvDateTime='true'}this.status=el('span','xv-validation');this.status.id=uid('xv-error');this.status.hidden=true;this.status.setAttribute('role','status');this.input.setAttribute('aria-describedby',this.status.id);this.element.append(wrap,this.status);this.pop=new Popup(this.input,'dialog',wrap,undefined,opts);this.pop.node.classList.add('xv-calendar');this.pop.node.lang=this.locale;if(this.componentType==='modern'){this.element.dataset.xvDateComponent='modern';this.pop.node.classList.add('xv-calendar-modern')}this.pop.node.setAttribute('aria-label',this.msg('calendar','Lịch'));this.input.setAttribute('aria-controls',this.pop.node.id);for(const trigger of [this.toggleButton,this.timeButton])if(trigger){trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',this.pop.node.id);trigger.setAttribute('aria-expanded','false')}
  this.current=initial;this.input.value=initialDisplay;this.error();root.append(this.element);const signal=this.events.signal;this.element.addEventListener('keydown',e=>this.dispatchDateKey(e),{capture:true,signal});this.pop.node.addEventListener('keydown',e=>this.dispatchDateKey(e),{capture:true,signal});this.pop.node.addEventListener('keydown',e=>this.calendarKeyboard(e),{signal});this.input.addEventListener('focus',()=>{if(this.pop.relocating||this.replacingPopup)return;if(this.segments&&!this.disabled&&!this.readOnly)this.prepareSegments();if(this.pop.adaptiveAvailable)this.open()},{signal});this.input.addEventListener('click',()=>{if(this.pop.relocating)return;if(this.segments&&!this.disabled&&!this.readOnly&&this.prepareSegments())this.selectDateSegment(this.dateSegmentAt());if(this.pop.adaptiveAvailable)this.open()},{signal});this.input.addEventListener('change',()=>{if(!this.pop.relocating&&!this.composingDate)this.commit()},{signal});this.input.addEventListener('blur',()=>{if(!this.pop.relocating&&!this.composingDate)this.commit(true)},{signal});this.input.addEventListener('compositionstart',()=>this.composingDate=true,{signal});this.input.addEventListener('compositionend',()=>{this.composingDate=false},{signal});this.input.addEventListener('paste',e=>{if(!this.segments||this.disabled||this.readOnly||this.composingDate)return;const raw=e.clipboardData?.getData('text');if(raw&&this.fullDateText(raw)){e.preventDefault();this.segmentPresentation=undefined;this.input.value=raw;this.input.setSelectionRange(raw.length,raw.length)}},{signal});this.input.addEventListener('beforeinput',e=>this.dateBeforeInput(e as InputEvent),{signal});this.input.addEventListener('keydown',e=>{if(this.ignoreDateKey(e))return;if(e.key==='Enter'){e.preventDefault();this.commit();if(this.valid())this.pop.hide(false,'keyboard')}else if(e.key==='ArrowDown'&&e.altKey){e.preventDefault();this.open(this.datetime&&e.shiftKey?'time':'date');if(this.popupView()==='date')this.focusCalendarCell()}else if(this.segments&&!this.disabled&&!this.readOnly)this.dateKey(e)},{signal});this.enable(!(opts.disabled??false));this.setReadonly(opts.readonly??false)
 }
 value():Date|null;
 value(value:Date|string|null):void;
 value(value?:Date|string|null):Date|null|void{
  if(arguments.length===0)return this.current===null?null:new Date(this.current);
  if(typeof value==='string'){const parsed=value===''?null:this.parseInput(value);if(value!==''&&parsed===null)throw RangeError('Invalid date value format');this.setValue(parsed);return}
  if(value!==null&&!(value instanceof Date))throw TypeError('Invalid date value');this.setValue(value);
 }
 private msg(k:Exclude<keyof DateMessages,'dateInput'>,fallback:string){return this.opts.messages?.[k]??fallback}
 private unavailable(v:Date){return this.excluded.has(+day(v))||typeof this.opts.disableDates==='function'&&this.opts.disableDates(day(v))}
 private inRange(v:Date){const val=this.datetime?v:day(v);const min=this.opts.min&&(this.datetime?this.opts.min:day(this.opts.min));const max=this.opts.max&&(this.datetime?this.opts.max:day(this.opts.max));return Number.isFinite(v.getTime())&&v.getFullYear()>=1&&v.getFullYear()<=9999&&(!min||val>=min)&&(!max||val<=max)&&!this.unavailable(v)&&(!this.datetime||timeMinute(v)>=this.minMinute&&timeMinute(v)<=this.maxMinute)}
 private normalized(value:Date){if(!(value instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(value)))throw new TypeError('Invalid date value');const detached=new Date(Date.prototype.getTime.call(value));return this.datetime?detached:day(detached)}
 private error(message=''){
  // Grid-owned configured date fields retain space already occupied by an
  // error. A blur commit may clear the error between pointerdown/click on
  // the next control; do not move that control out from under the pointer.
  if(!message&&this.element.dataset.xvRetainDateValidation==='true'&&!this.status.hidden&&this.status.textContent){const height=this.status.getBoundingClientRect().height;if(height>0){this.status.style.minHeight=Math.ceil(height)+'px';this.status.dataset.xvRetainedDateError='true'}}
  this.status.textContent=message;this.status.hidden=!message;this.input.setAttribute('aria-invalid',message?'true':'false');this.input.setCustomValidity(message)
 }
 private inputText(value:Date){return this.primaryTimestamp?formatTimestamp(value,this.primaryTimestamp):formatDate(value,this.format,this.datetime,this.timeFormat,this.locale)}
 private parseInput(raw:string,retainYear=false){const parse=(f:DateFormat,clock:DateTimeFormat=this.timeFormat)=>parseDateCore(raw,f,this.datetime,clock,this.locale,this.opts.twoDigitYearMax!,retainYear?this.current?.getFullYear():undefined,civilAnchor(this.current??this.opts.referenceDate),this.opts.formatMode==='projection');const primary=parse(this.primaryFormat??this.format);if(primary)return primary;const candidates=this.opts.parseFormats!.map(f=>parse(f)).filter((v):v is Date=>v!==null);return candidates.length&&!candidates.some(v=>+v!==+candidates[0])?candidates[0]:null}
 private explicitInstant(raw:string,parsed:Date){
  if(!this.datetime)return false;if(this.currentPresentation()&&(this.primaryTimestamp?.utc||this.primaryTimestamp?.offset))return true;for(const format of [this.primaryFormat??this.format,...this.requestedParseFormats]){const p=advancedTimestamp(format,this.locale,this.opts.formatMode==='projection');if(p&&(p.utc||p.offset)&&+ (parseTimestamp(raw,p,this.opts.twoDigitYearMax!,this.current?.getFullYear(),civilAnchor(this.current??this.opts.referenceDate))??NaN)===+parsed)return true}return false
 }
 private weekdayMask(){return this.segments?.segments.some(seg=>weekdaySegment(seg.key))??false}
 private maskDisplay(value:Date,offsetOverride?:number){
  const offset=offsetOverride??-value.getTimezoneOffset(),absolute=this.primaryTimestamp?.utc||offsetOverride!==undefined,d=offsetOverride===undefined?value:new Date(+value+offsetOverride*60000),y=absolute?d.getUTCFullYear():d.getFullYear(),m=absolute?d.getUTCMonth():d.getMonth(),day=absolute?d.getUTCDate():d.getDate(),h=absolute?d.getUTCHours():d.getHours();
  const parts:Record<DateSegmentKey,string>={yyyy:String(y).padStart(4,'0'),yy:pad(y%100),MM:pad(m+1),dd:pad(day),ddd:'___',dddd:'____',HH:pad(h),hh:pad(h%12||12),mm:pad(absolute?d.getUTCMinutes():d.getMinutes()),ss:pad(absolute?d.getUTCSeconds():d.getSeconds()),tt:h<12?'AM':'PM',f:String(d.getMilliseconds()).padStart(3,'0').slice(0,1),ff:String(d.getMilliseconds()).padStart(3,'0').slice(0,2),fff:String(d.getMilliseconds()).padStart(3,'0'),offsetSign:offset<0?'-':'+',offsetHour:pad(Math.floor(Math.abs(offset)/60)),offsetMinute:pad(Math.abs(offset)%60)};
  let raw=this.segments!.blank;for(const seg of this.segments!.segments)raw=replaceSegment(raw,seg,parts[seg.key]);return raw
 }
 private draftOffset(raw:string):number|null{
  const parts=this.segments&&maskValues(raw,this.segments);if(!parts||!['+','-'].includes(parts.offsetSign??'')||!/^\d{2}$/.test(parts.offsetHour??'')||!/^\d{2}$/.test(parts.offsetMinute??''))return null;
  const h=Number(parts.offsetHour),m=Number(parts.offsetMinute);return h>14||m>59||h===14&&m!==0?null:(parts.offsetSign==='-'?-1:1)*(h*60+m)
 }
 private localizedMask(){const data=dateLocale(this.locale);return data.digits.some((digit,i)=>digit!==String(i))||this.datetime&&!clock24(this.timeFormat)&&data.periods.some((label,i)=>label!==['AM','PM'][i])}
 private namedMonthMask(){return this.segments?.segments.some(seg=>seg.names)??false}
 private anchorOnlyDate(){return !!this.primaryTimestamp&&!this.primaryTimestamp.parts.some(p=>'token'in p&&['yyyy','yy','M','MM','MMM','MMMM','d','dd'].includes(p.token))}
 private draftWeekday(raw:string):number|undefined{const mask=this.segments,parts=mask&&maskValues(raw,mask);if(!parts)return undefined;const anchor=civilAnchor(this.current??this.opts.referenceDate),year=parts.yyyy??parts.yy,m=parts.MM,d=parts.dd;let y:number|undefined;if(year!==undefined){if(!/^\d+$/.test(year)||year.length!==(parts.yyyy?4:2))return undefined;y=parts.yy!==undefined?expandTwoDigitYear(+year,this.opts.twoDigitYearMax!,this.current?.getFullYear()):+year}else y=anchor?.year;const month=m===undefined?(d===undefined&&!this.anchorOnlyDate()?1:anchor?.month):/^\d{2}$/.test(m)?+m:undefined,day=d===undefined?(this.anchorOnlyDate()?anchor?.day:1):/^\d{2}$/.test(d)?+d:undefined;if(y===undefined||month===undefined||day===undefined||y<1||y>9999||month<1||month>12||day<1||day>monthDays(y,month))return undefined;const date=new Date(0);date.setUTCFullYear(y,month-1,day);return date.getUTCFullYear()===y&&date.getUTCMonth()===month-1&&date.getUTCDate()===day?date.getUTCDay():undefined}


 private datePlaceholder(){const mask=this.segments,messages=this.opts.messages?.dateInput;return mask&&messages?presentDateMask(mask.blank,mask.segments,messages).display:this.primaryTimestamp?this.primaryFormat!:this.format+(this.datetime?' '+this.timeFormat:'')}
 private currentPresentation(){const cached=this.segmentPresentation;return cached?.display===this.input.value?cached:undefined}
 private canonicalDraft(){return this.currentPresentation()?.canonical??this.input.value}
 private emptyDateDraft(raw:string){return !raw||raw===this.segments?.blank&&!(this.current&&this.primaryTimestamp&&this.currentPresentation()&&this.segments.segments.every(seg=>weekdaySegment(seg.key)))}
 private displaySegments(){return this.currentPresentation()?.parts??this.segments!.segments}
 private writeMask(raw:string){const mask=this.segments!,messages=this.opts.messages?.dateInput;this.segmentPresentation=messages||this.primaryTimestamp||this.weekdayMask()||this.namedMonthMask()||this.localizedMask()?presentDateMask(raw,mask.segments,messages??{},this.weekdayMask()?this.draftWeekday(raw):undefined,this.locale):undefined;this.input.value=this.segmentPresentation?.display??raw}
 private prepareSegments(){const mask=this.segments;if(!mask)return false;const raw=this.canonicalDraft();if(maskValues(raw,mask)&&(!this.namedMonthMask()||this.currentPresentation()||raw===mask.blank)){if((this.primaryTimestamp||raw.includes('_')&&this.opts.messages?.dateInput||this.weekdayMask()||this.namedMonthMask()||this.localizedMask())&&!this.currentPresentation()){const a=this.input.selectionStart??0,b=this.input.selectionEnd??a;const i=mask.segments.findIndex(seg=>a<seg.end);this.writeMask(raw);if(a===0&&b===raw.length)this.input.setSelectionRange(0,this.input.value.length);else if(i>=0)this.selectDateSegment(i)}return true}const v=this.current&&raw===this.inputText(this.current)?this.current:this.parseInput(raw,true);if(v){this.writeMask(this.maskDisplay(v));return true}if(!raw){this.writeMask(mask.blank);this.selectDateSegment(0);return true}return false}
 private dateSegmentAt(){const parts=this.displaySegments(),caret=this.input.selectionStart??0,index=parts.findIndex(seg=>caret<seg.end);return index===-1?parts.length-1:index}
 private selectDateSegment(index:number){const parts=this.displaySegments(),part=parts[clampDatePart(index,0,parts.length-1)];this.input.setSelectionRange(part.start,part.end)}
 private segmentNumber(raw:string|undefined){return raw&&/^\d+_*$/.test(raw)?Number(raw.replace(/_+$/,'')):null}
 private segmentDate(raw:string,fill:boolean):Date|null{
  const mask=this.segments,parts=mask&&maskValues(raw,mask);if(!parts)return null;
  const today=new Date(),correct=this.opts.autoCorrectParts!==false;
  const part=(key:DateSegmentKey,def:number)=>{const v=parts[key];return v&&/^_+$/.test(v)&&fill?def:this.segmentNumber(v)};
  const yearPart=parts.yyyy??parts.yy;if(yearPart?.includes('_')&&!/^_+$/.test(yearPart))return null;const anchor=civilAnchor(this.current??this.opts.referenceDate);let y=parts.yy!==undefined?(/^_+$/.test(parts.yy)&&fill?today.getFullYear():this.segmentNumber(parts.yy)):parts.yyyy!==undefined?part('yyyy',today.getFullYear()):anchor?.year??null,m=parts.MM===undefined?(parts.dd!==undefined||this.anchorOnlyDate()?anchor?.month??null:1):part('MM',today.getMonth()+1),d=parts.dd===undefined?(this.anchorOnlyDate()?anchor?.day??null:1):part('dd',today.getDate());if(parts.yy!==undefined&&y!==null&&!/^_+$/.test(parts.yy))y=expandTwoDigitYear(y,this.opts.twoDigitYearMax!,this.current?.getFullYear());if(y===null||m===null||d===null)return null;
  if(correct){y=clampDatePart(y,1,9999);m=clampDatePart(m,1,12);d=clampDatePart(d,1,monthDays(y,m))}
  if(y<1||y>9999||m<1||m>12||d<1||d>monthDays(y,m))return null;
  let h=0,min=0,sec=0,ms=0;if(this.datetime){
   const stamp=this.primaryTimestamp,defaults=stamp?timestampClockDefaults(stamp,anchor):undefined;if(stamp&&!defaults)return null;
   if(stamp&&!stamp.shownClock.length){h=defaults!.hour;min=defaults!.minute;sec=defaults!.second;ms=defaults!.milliseconds}
   else{
    const is12=!clock24(this.timeFormat),hour=this.segmentNumber(parts.HH??parts.hh)??(stamp&&(stamp.defaults.includes('HH')||stamp.defaults.includes('hh'))?(is12?defaults!.hour%12||12:defaults!.hour):null),minute=this.segmentNumber(parts.mm)??(stamp?.defaults.includes('mm')?defaults!.minute:null);
    if(hour===null||minute===null)return null;const period=parts.tt?.toUpperCase()??(stamp?.defaults.includes('tt')?defaults?.period:undefined);if(is12&&period!=='AM'&&period!=='PM')return null;
    h=correct?clampDatePart(hour,is12?1:0,is12?12:23):hour;min=correct?clampDatePart(minute,0,59):minute;if(h<(is12?1:0)||h>(is12?12:23)||min<0||min>59)return null;
    if(is12)h=h%12+(period==='PM'?12:0);if(secondFormat(this.timeFormat)){const v=this.segmentNumber(parts.ss)??(stamp?.defaults.includes('ss')?defaults!.second:null);if(v===null)return null;sec=correct?clampDatePart(v,0,59):v;if(sec<0||sec>59)return null}
    const fraction=parts.fff??parts.ff??parts.f;if(fraction!==undefined){if(!/^\d+$/.test(fraction))return null;ms=Number(fraction)*10**(3-fraction.length)}
   }
  }
  if(this.primaryTimestamp){const offset=this.primaryTimestamp.offset?this.draftOffset(raw):this.primaryTimestamp.utc?0:undefined;if(offset===null)return null;return timestampFromCivil({year:y,month:m,day:d},h*3600+min*60+sec,ms,offset)}
  const dt=calendarDate(y,m-1,d,h,min,sec,ms);return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d&&(!this.datetime||dt.getHours()===h&&dt.getMinutes()===min&&dt.getSeconds()===sec&&dt.getMilliseconds()===ms)?dt:null
 }
 private correctDraft(index:number){const raw=this.canonicalDraft();if(this.opts.autoCorrectParts===false||this.segments?.segments.some(seg=>!weekdaySegment(seg.key)&&raw.slice(seg.start,seg.end).includes('_')))return;const candidate=this.segmentDate(raw,false);if(candidate){this.writeMask(this.maskDisplay(candidate,this.primaryTimestamp?.offset?this.draftOffset(raw)??undefined:undefined));this.selectDateSegment(index)}}
 private dateKey(e:KeyboardEvent){if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Backspace','Delete'].includes(e.key)||!this.prepareSegments())return;const mask=this.segments!,index=this.dateSegmentAt(),seg=mask.segments[index];
  if(e.key==='Backspace'||e.key==='Delete')return; // beforeinput handles touch and physical deletion.
  e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End'){this.selectDateSegment(e.key==='Home'?0:e.key==='End'?mask.segments.length-1:index+(e.key==='ArrowLeft'?-1:1));return}
  const raw=this.canonicalDraft(),v=raw.slice(seg.start,seg.end),delta=e.key==='ArrowUp'?1:-1;if(weekdaySegment(seg.key)){const date=mask.segments.some(s=>s.key==='dd')?this.segmentDate(raw,false):null;if(date){const offset=this.primaryTimestamp?.offset?this.draftOffset(raw):this.primaryTimestamp?.utc?0:undefined;if(offset!==undefined&&offset!==null){const next=new Date(+date+delta*86400000),wall=new Date(+next+offset*60000);if(wall.getUTCFullYear()>=1&&wall.getUTCFullYear()<=9999&&next.getFullYear()>=1&&next.getFullYear()<=9999)this.writeMask(this.maskDisplay(next,this.primaryTimestamp?.offset?offset:undefined))}else{const next=calendarDate(date.getFullYear(),date.getMonth(),date.getDate()+delta,date.getHours(),date.getMinutes(),date.getSeconds(),date.getMilliseconds());if(next.getFullYear()>=1&&next.getFullYear()<=9999&&next.getHours()===date.getHours()&&next.getMinutes()===date.getMinutes()&&next.getSeconds()===date.getSeconds())this.writeMask(this.maskDisplay(next))}}this.selectDateSegment(index);return}else if(seg.key==='offsetSign'){this.writeMask(replaceSegment(raw,seg,v==='-'?'+':'-'))}else if(seg.key==='tt'){this.writeMask(replaceSegment(raw,seg,v==='AM'?'PM':'AM'))}else if(seg.key==='yy'){const max=this.opts.twoDigitYearMax!,min=max-99,part=this.segmentNumber(v),year=part===null?(delta>0?min-1:max+1):expandTwoDigitYear(part,max,this.current?.getFullYear());if(part!==null&&(year<min||year>max)){this.selectDateSegment(index);return}const next=clampDatePart(year+delta,min,max);this.writeMask(replaceSegment(raw,seg,String(next%100).padStart(2,'0')))}else{const bounds=seg.key==='offsetHour'?[0,14]:seg.key==='offsetMinute'?[0,59]:seg.key==='yyyy'?[1,9999]:seg.key==='MM'?[1,12]:seg.key==='dd'?[1,31]:seg.key==='hh'?[1,12]:seg.key==='HH'?[0,23]:seg.key==='f'||seg.key==='ff'||seg.key==='fff'?[0,10**seg.key.length-1]:[0,59];const n=clampDatePart((this.segmentNumber(v)??(delta>0?bounds[0]-1:bounds[1]+1))+delta,bounds[0],bounds[1]);this.writeMask(replaceSegment(raw,seg,String(n).padStart(seg.end-seg.start,'0')))}this.selectDateSegment(index);this.correctDraft(index)
 }
 private fullDateText(raw:string){return raw.length<=256&&(this.parseInput(raw,true)!==null||raw.length>=(DATE_FORMATS.includes(this.format)?10:8)&&raw.length<=64&&/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}(?: .*)?$/.test(raw))}
 private dateBeforeInput(e:InputEvent){if(!this.segments||this.disabled||this.readOnly||this.composingDate||e.isComposing||!e.cancelable)return;const kind=e.inputType;let data=e.data;if((kind==='insertText'||kind==='insertFromPaste')&&data&&data.length>1&&this.fullDateText(data)){e.preventDefault();this.segmentPresentation=undefined;this.input.value=data;this.input.setSelectionRange(data.length,data.length);return}if(!['insertText','deleteContentBackward','deleteContentForward'].includes(kind)||kind==='insertText'&&(!data||Array.from(data).length!==1))return;if(data)data=canonicalDateDigits(data,this.locale)??data;if(!this.prepareSegments())return;
  const mask=this.segments;let index=this.dateSegmentAt(),seg=mask.segments[index],view=this.displaySegments()[index],start=this.input.selectionStart??0,end=this.input.selectionEnd??0,raw=this.canonicalDraft();
  if(mask.segments.every(s=>weekdaySegment(s.key))){e.preventDefault();if(kind!=='insertText'&&start===0&&end===this.input.value.length){this.segmentPresentation=undefined;this.input.value=''}return}
  if(start===0&&end===this.input.value.length){raw=mask.blank;index=0;seg=mask.segments[0];view=seg;start=seg.start;end=seg.end}
  if(weekdaySegment(seg.key)){if(kind!=='insertText'){index=mask.segments.findIndex(part=>part.key==='dd');if(index<0)index=mask.segments.findIndex(part=>!weekdaySegment(part.key));seg=mask.segments[index];view=this.displaySegments()[index];start=view.start;end=view.end}else if(data&&/^\d$/.test(data)){index=mask.segments.findIndex((part,i)=>i>index&&!weekdaySegment(part.key));if(index<0)index=mask.segments.findIndex(part=>part.key==='dd');if(index<0)index=mask.segments.findIndex(part=>!weekdaySegment(part.key));seg=mask.segments[index];view=this.displaySegments()[index];start=view.start;end=view.end}else{e.preventDefault();if(data&&['/','-',':',' ','.',','].includes(data))this.selectDateSegment(index+1);return}}
  if(kind!=='insertText'){e.preventDefault();this.writeMask(replaceSegment(raw,seg,'_'.repeat(seg.end-seg.start)));this.selectDateSegment(index);return}
  if(seg.key==='offsetSign'&&data&&['+','-'].includes(data)){e.preventDefault();this.writeMask(replaceSegment(raw,seg,data));this.selectDateSegment(index+1);this.correctDraft(index+1);return}
  if(data&&['/','-',':',' '].includes(data)){e.preventDefault();const v=raw.slice(seg.start,seg.end),n=this.segmentNumber(v);if(n!==null)this.writeMask(replaceSegment(raw,seg,String(n).padStart(seg.end-seg.start,'0')));this.selectDateSegment(index+1);this.correctDraft(index+1);return}
  if(seg.key==='tt'){e.preventDefault();const periods=dateDayPeriods(this.locale,seg.shortPeriod),folded=data?.toLocaleLowerCase(this.locale),matches=periods.map((label,i)=>({label:label.toLocaleLowerCase(this.locale),i})).filter(v=>folded&&v.label.startsWith(folded)),period=data&&/^[ap]$/i.test(data)?data.toUpperCase()+'M':matches.length===1?matches[0].i?'PM':'AM':undefined;if(period){this.writeMask(replaceSegment(raw,seg,period));this.selectDateSegment(index);this.correctDraft(index)}return}
  e.preventDefault();if(seg.names&&data&&/^\p{L}$/u.test(data)){const folded=data.normalize('NFC').toLocaleLowerCase(this.locale),choices=seg.names.map((name,i)=>({name:name.toLocaleLowerCase(this.locale),i})).filter(item=>item.name.startsWith(folded));if(choices.length){const before=Number(raw.slice(seg.start,seg.end))-1,position=choices.findIndex(item=>item.i===before),next=choices[(position+1)%choices.length].i+1;this.writeMask(replaceSegment(raw,seg,pad(next)));this.selectDateSegment(index);this.correctDraft(index)}return}
  if(seg.key==='offsetSign'||!data||!/^\d$/.test(data))return;
  const width=seg.end-seg.start,prior=raw.slice(seg.start,seg.end),shown=this.currentPresentation(),position=end>start||!!shown&&/^_+$/.test(prior)&&shown.display.slice(view.start,view.end)!==prior?0:Math.max(0,Math.min(width-1,Array.from(this.input.value.slice(view.start,start)).length));let next=position===0?'_'.repeat(width):prior;next=next.slice(0,position)+data+next.slice(position+1);this.writeMask(replaceSegment(raw,seg,next));
  if(position+1===width){if(index<mask.segments.length-1)this.selectDateSegment(index+1);else this.selectDateSegment(index);this.correctDraft(Math.min(index+1,mask.segments.length-1))}else {const shown=this.displaySegments()[index],caret=shown.start+Array.from(this.input.value.slice(shown.start,shown.end)).slice(0,position+1).join('').length;this.input.setSelectionRange(caret,caret)}
 }
 private preserveDisplayedDate(parsed:Date){if(this.current&&parsed.getFullYear()===this.current.getFullYear()&&this.inputText(parsed)===this.inputText(this.current))return new Date(this.current);return parsed}
 private adjustDateBound(parsed:Date){if(!this.segments||this.opts.autoAdjust===false)return parsed;const min=this.opts.min&&(this.datetime?this.opts.min:day(this.opts.min)),max=this.opts.max&&(this.datetime?this.opts.max:day(this.opts.max));if(min&&parsed<min)return new Date(min);if(max&&parsed>max)return new Date(max);return parsed}
 private commit(blur=false){if(this.disabled||this.readOnly)return;const raw=this.canonicalDraft();if(this.emptyDateDraft(raw)&&this.opts.allowEmpty!==false){this.applyDateValue(null,true,'input');return}if(this.current&&(!this.currentPresentation()&&raw===this.inputText(this.current)||!!this.currentPresentation()&&!!this.primaryTimestamp&&raw===this.maskDisplay(this.current))&&this.inRange(this.current)){this.applyDateValue(this.current,true,'input');return}let parsed=this.currentPresentation()&&(this.namedMonthMask()||this.primaryTimestamp)?null:this.parseInput(raw,true);if(!parsed&&this.segments&&raw!==this.segments.blank&&(!this.namedMonthMask()||this.currentPresentation()))parsed=this.segmentDate(raw,blur&&!this.datetime&&this.opts.autoFill===true);if(!parsed){this.error(this.msg('invalid',`Nhập đúng định dạng ${this.primaryTimestamp?this.primaryFormat:this.format+(this.datetime?' '+this.timeFormat:'')}.`));return}const absolute=this.explicitInstant(raw,parsed);if(!absolute)parsed=this.preserveDisplayedDate(parsed);if(this.datetime&&!absolute&&!this.inRange(parsed)){const alternate=this.minuteCandidate(parsed,timeMinute(parsed),null,parsed.getSeconds(),parsed.getMilliseconds(),true);if(alternate&&alternate.getSeconds()===parsed.getSeconds()&&alternate.getMilliseconds()===parsed.getMilliseconds())parsed=alternate}parsed=this.adjustDateBound(parsed);if(!this.inRange(parsed)){this.error(this.msg('unavailable','Ngày giờ không khả dụng hoặc nằm ngoài giới hạn.'));return}try{this.inputText(parsed)}catch{this.error(this.msg('invalid','Ngày giờ không thể biểu diễn theo định dạng.'));return}this.applyDateValue(parsed,true,'input')}
 setValue(value:Date|null,emit=false){this.applyDateValue(value,emit,'programmatic')}
 private applyDateValue(value:Date|null,emit:boolean,source:DateChangeEvent['source']){if(this.validatingOptions)throw Error('Date options validation is active');const normalized=value===null?null:this.normalized(value);if(normalized!==null&&!this.inRange(normalized))throw new RangeError('Date outside allowed range');const previous=this.current?.getTime()??null,next=normalized?.getTime()??null,changed=previous!==next;const display=normalized?this.inputText(normalized):'';this.current=normalized;this.segmentPresentation=undefined;this.input.value=display;this.error();if(!emit&&this.pop?.open){this.cursor=normalized?new Date(normalized):new Date();if(this.opts.min&&this.cursor<this.opts.min)this.cursor=new Date(this.opts.min);if(this.opts.max&&this.cursor>this.opts.max)this.cursor=new Date(this.opts.max);this.render()}if(emit&&changed&&this.opts.onChange){const event:DateChangeEvent=Object.freeze({sender:this,source,get previous(){return previous===null?null:new Date(previous)},get value(){return next===null?null:new Date(next)}});this.opts.onChange.call(this,this.value(),event)}}
 valid(){const raw=this.canonicalDraft();if(this.emptyDateDraft(raw))return this.opts.allowEmpty!==false&&this.current===null&&this.input.validity.valid;if(this.current&&(!this.currentPresentation()&&raw===this.inputText(this.current)||!!this.currentPresentation()&&!!this.primaryTimestamp&&raw===this.maskDisplay(this.current)))return this.inRange(this.current)&&this.input.validity.valid;const parsed=(this.currentPresentation()&&(this.namedMonthMask()||this.primaryTimestamp)?null:this.parseInput(raw,true))??(this.segments&&!this.primaryTimestamp&&maskClock(this.timeFormat)!==this.timeFormat?parseDateCore(raw,this.format,this.datetime,maskClock(this.timeFormat),this.locale,this.opts.twoDigitYearMax!,this.current?.getFullYear(),civilAnchor(this.current??this.opts.referenceDate)):null);const candidate=parsed??((this.weekdayMask()||this.namedMonthMask()||this.primaryTimestamp)&&this.currentPresentation()&&this.segments?.segments.every(seg=>weekdaySegment(seg.key)||!raw.slice(seg.start,seg.end).includes('_'))?this.segmentDate(raw,false):null),exact=candidate&&(this.explicitInstant(raw,candidate)?candidate:this.preserveDisplayedDate(candidate));return !!exact&&this.inRange(exact)&&this.input.validity.valid&&this.current!==null&&+exact===+this.current}
 private ignoreDateKey(event:KeyboardEvent){return event.defaultPrevented||event.isComposing||this.composingDate||event.keyCode===229||this.suppressedDateKeys.has(event)||!this.allowedDateView()}
 private dispatchDateKey(event:KeyboardEvent){
  const target=event.target;if(!(target instanceof HTMLElement)||!this.element.contains(target)&&!this.pop.node.contains(target)||this.dispatchedDateKeys.has(event))return;this.dispatchedDateKeys.add(event);
  const ownedButton=target.closest('button');const suppress=(browser=false)=>{this.suppressedDateKeys.add(event);this.pop.suppressKeydown(event);if(browser)event.preventDefault()};
  if(event.isComposing||this.composingDate||event.keyCode===229){suppress(event.key==='Escape'&&this.pop.isAdaptive);return}
  const view:DateKeydownEvent['view']=target===this.input?'input':target===this.timeButton||target.closest('.xv-time,.xv-date-time-list')?'time':target===this.toggleButton?'date':this.popupView()??'input';
  const context:DateKeydownEvent={sender:this,originalEvent:event,view,key:event.key,keyCode:event.keyCode,altKey:event.altKey,ctrlKey:event.ctrlKey,metaKey:event.metaKey,shiftKey:event.shiftKey,preventKendoKeydown:false,get defaultPrevented(){return event.defaultPrevented},preventDefault(){event.preventDefault()}};
  try{if(this.opts.onKeyDown?.call(this,event,context)===false)event.preventDefault();
  if(this.opts.onKendoKeydown?.call(this,context)===false)event.preventDefault()}catch(error){suppress(true);throw error}
  if(event.defaultPrevented||context.preventKendoKeydown||!this.allowedDateView()){
   // Native button activation/dialog cancellation would otherwise run a widget command.
   // Ordinary input typing and other browser defaults remain intact unless explicitly prevented.
   suppress(event.defaultPrevented||!!ownedButton&&['Enter',' '].includes(event.key)||event.key==='Escape'&&this.pop.isAdaptive);return
  }
  if(event.altKey&&event.key==='ArrowUp'&&this.pop.open){event.preventDefault();this.pop.hide(false,'keyboard');if(!this.pop.isAdaptive&&!this.pop.adaptiveAvailable&&this.allowedDateView())this.input.focus({preventScroll:true})}
 }
 private calendarOrdinal(date:Date,level=VIEWS.indexOf(this.view)){return level===0?+day(date):level===1?date.getFullYear()*12+date.getMonth():level===2?date.getFullYear():Math.floor(date.getFullYear()/10)}
 private calendarAnchor(node:HTMLElement){return parseDate(node.dataset.calendarAnchor??'','yyyy-MM-dd')}
 private calendarButtons(){return [...this.pop.node.querySelectorAll<HTMLButtonElement>('button[data-calendar-anchor]')]}
 private setCalendarRoving(preferred?:HTMLButtonElement){const buttons=this.calendarButtons(),wanted=this.calendarOrdinal(this.cursor);let active=preferred&&!preferred.disabled&&buttons.includes(preferred)?preferred:undefined;let distance=Infinity;
  if(!active)for(const b of buttons){const anchor=this.calendarAnchor(b);if(b.disabled||!anchor)continue;const diff=Math.abs(this.calendarOrdinal(anchor)-wanted);if(diff<distance){distance=diff;active=b}}
  for(const b of buttons)b.tabIndex=b===active?0:-1;return active
 }
 private focusCalendarCell(){const active=this.setCalendarRoving();(active??this.pop.node.querySelector<HTMLElement>('.xv-cal-title:not(:disabled),.xv-date-tabs button'))?.focus({preventScroll:true})}
 private shiftCalendarMonth(date:Date,delta:number){const first=calendarDate(date.getFullYear(),date.getMonth()+delta,1),last=calendarDate(first.getFullYear(),first.getMonth()+1,0);return calendarDate(first.getFullYear(),first.getMonth(),Math.min(date.getDate(),last.getDate()))}
 private periodAnchor(ordinal:number,level:number){if(level===1)return calendarDate(Math.floor(ordinal/12),ordinal%12,1);return calendarDate(level===2?ordinal:Math.max(1,ordinal*10),0,1)}
 private periodAvailable(date:Date,level:number){const y=date.getFullYear(),m=date.getMonth();if(y<1||y>9999)return false;if(level===1&&!this.intersects(y,m)||level===2&&!this.intersects(y))return false;if(level===3){const end=Math.min(9999,Math.floor(y/10)*10+9);if(this.opts.min&&end<this.opts.min.getFullYear()||this.opts.max&&y>this.opts.max.getFullYear())return false}
  if(this.view!==this.depth)return true;return !!this.periodCandidate(y,m,level===1?1:level===2?12:y===1?108:120)
 }
 private moveCalendarFocus(date:Date){if(date.getFullYear()<1||date.getFullYear()>9999)return;const old=this.cursor,level=VIEWS.indexOf(this.view),currentPage=level===0?old.getFullYear()===date.getFullYear()&&old.getMonth()===date.getMonth():level===1?old.getFullYear()===date.getFullYear():level===2?Math.floor(old.getFullYear()/10)===Math.floor(date.getFullYear()/10):Math.floor(old.getFullYear()/100)===Math.floor(date.getFullYear()/100);this.cursor=date;
  if(currentPage){const key=this.calendarOrdinal(date),button=this.calendarButtons().find(b=>{const anchor=this.calendarAnchor(b);return !b.disabled&&!!anchor&&this.calendarOrdinal(anchor)===key});if(button){this.setCalendarRoving(button)?.focus({preventScroll:true});return}}
  this.render();this.focusCalendarCell()
 }
 private calendarKeyboard(event:KeyboardEvent){
  if(this.ignoreDateKey(event)||this.popupView()!=='date'||event.altKey||event.metaKey)return;
  const button=event.target instanceof HTMLElement?event.target.closest<HTMLButtonElement>('button'):null;if(!button||button.disabled||!this.pop.node.contains(button))return;const target=button.matches('[data-calendar-anchor]')?button:null;
  if(['Enter',' '].includes(event.key)&&(target||button.closest('.xv-cal-header'))){event.preventDefault();button.click();if(this.allowedDateView()&&this.popupView()==='date')this.focusCalendarCell();return}
  if(!target)return;const anchor=this.calendarAnchor(target);if(!anchor)return;
  const level=VIEWS.indexOf(this.view),depth=VIEWS.indexOf(this.depth),key=event.key;
  if(event.ctrlKey){if(key!=='ArrowUp'&&key!=='ArrowDown')return;event.preventDefault();const next=level+(key==='ArrowUp'?1:-1);if(next<depth||next>=VIEWS.length)return;this.cursor=anchor;this.view=VIEWS[next];this.render();this.focusCalendarCell();return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(key))return;event.preventDefault();
  const horizontal=key==='ArrowLeft'?-1:key==='ArrowRight'?1:0,vertical=key==='ArrowUp'?-1:key==='ArrowDown'?1:0,page=key==='PageUp'?-1:key==='PageDown'?1:0,edge=key==='Home'?-1:key==='End'?1:0;
  if(level===0){let date:Date,step:number,limit=42;
   if(edge){const offset=(anchor.getDay()-this.firstDay+7)%7;date=calendarDate(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()+(edge<0?-offset:6-offset));step=-edge;limit=7}
   else if(page){date=this.shiftCalendarMonth(anchor,page*(event.shiftKey?12:1));step=page;limit=31}
   else{step=horizontal||vertical*7;date=calendarDate(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()+step)}
   for(let attempt=0;attempt<limit;attempt++){if(date.getFullYear()<1||date.getFullYear()>9999||this.opts.min&&day(date)<day(this.opts.min)&&step<0||this.opts.max&&day(date)>day(this.opts.max)&&step>0)return;if(this.chooseDay(date)){this.moveCalendarFocus(date);return}date=calendarDate(date.getFullYear(),date.getMonth(),date.getDate()+step)}return
  }
  const current=this.calendarOrdinal(anchor),span=level===1?12:10,base=Math.floor(current/span)*span;let ordinal:number,step:number,limit=span;
  if(edge){ordinal=edge<0?base:base+span-1;step=-edge}
  else if(page){step=page;ordinal=current+page*span}
  else{step=horizontal||vertical*3;ordinal=current+step}
  for(let attempt=0;attempt<limit;attempt++){if(ordinal<0)return;const date=this.periodAnchor(ordinal,level);if(date.getFullYear()>9999)return;if(this.periodAvailable(date,level)){this.moveCalendarFocus(date);return}ordinal+=step}
 }
 private assertDateView(view:DatePopupView){if(view!=='date'&&view!=='time'||view==='time'&&!this.datetime)throw RangeError('Unsupported date popup view')}
 /** The real visible view, or null when closed. */
 popupView():DatePopupView|null{return this.pop.open?(this.timePanel?'time':'date'):null}
 private datePopupEvent(view:DatePopupView):DatePopupEvent{return Object.freeze({sender:this,view})}
 private reflectDatePopup(){const current=this.popupView();this.input.setAttribute('aria-expanded',String(current!==null));this.toggleButton.setAttribute('aria-expanded',String(current==='date'));this.timeButton?.setAttribute('aria-expanded',String(current==='time'));this.pop.node.setAttribute('aria-label',current==='time'?this.msg('time','Giờ phút'):this.msg('calendar','Lịch'))}
 private allowedDateView(){return !this.disabled&&!this.readOnly&&!this.events.signal.aborted}
 private beforeDateClose(reason:PopupCloseReason){if(this.switching||this.closingView)return false;this.closingView=true;try{return permitClosing<DatePicker>(this,this.timePanel?'time':'date',reason,this.opts.onClosing)}finally{this.closingView=false}}
 private focusDateView(view:DatePopupView){const target=this.pop.node.querySelector<HTMLElement>(view==='time'?'[data-time-panel=time],.xv-date-time-list [tabindex="0"],.xv-time input':'[data-time-panel=date],.xv-cal-title');target?.focus({preventScroll:true})}
 private toggleDateView(view:DatePopupView){if(this.popupView()===view){if(!this.switching&&!this.opening&&!this.closingView)this.pop.hide(false,'toggle')}else this.open(view)}
 open(view?:DatePopupView){if(this.validatingOptions)throw Error('Date options validation is active');const explicit=view!==undefined;view??='date';this.assertDateView(view);if(!this.allowedDateView()||this.opening||this.switching||this.closingView)return;if(this.pop.open){if(explicit&&this.popupView()!==view)this.switchTimePanel(view==='time');return}this.opening=true;
  try{if(!permitOpening<DatePicker>(this,view,this.opts.onOpening)||!this.allowedDateView())return;this.cursor=this.current?new Date(this.current):new Date();if(this.opts.min&&this.cursor<this.opts.min)this.cursor=new Date(this.opts.min);if(this.opts.max&&this.cursor>this.opts.max)this.cursor=new Date(this.opts.max);this.view=this.start;this.timePanel=view==='time';this.render();if(!this.allowedDateView())return;
  this.pop.show(()=>{const closed=this.timePanel?'time':'date';this.reflectDatePopup();if(!this.replacingPopup)this.opts.onClose?.call(this,this.datePopupEvent(closed))},reason=>this.beforeDateClose(reason));this.reflectDatePopup();if(view==='time'&&this.pop.open)this.focusDateView(view);
  }finally{this.opening=false}if(this.popupView()===view)this.opts.onOpen?.call(this,this.datePopupEvent(view))
 }
 close(view?:DatePopupView){if(this.validatingOptions)throw Error('Date options validation is active');if(view!==undefined)this.assertDateView(view);if(this.opening||this.switching||this.closingView||view!==undefined&&this.popupView()!==view)return;this.pop.hide()}

 private intersects(y:number,m?:number){if(y<1||y>9999)return false;const start=calendarDate(y,m??0,1),end=calendarDate(y,(m??11)+1,0,23,59);return (!this.opts.min||end>=day(this.opts.min))&&(!this.opts.max||start<=day(this.opts.max))}
 /** Construct a real local wall minute with optional second/ms; exact current fold
  * and explicitly bounded instants are preserved, even in a sub-minute window. */
 private minuteCandidate(date:Date,n:number,preferred?:Date|null,seconds=0,milliseconds=0,exactClock=false):Date|null{
  if(n<this.minMinute||n>this.maxMinute)return null;const y=date.getFullYear(),m=date.getMonth(),d=date.getDate(),sameMinute=(v:Date)=>v.getFullYear()===y&&v.getMonth()===m&&v.getDate()===d&&timeMinute(v)===n;
  const sameClock=(v:Date)=>sameMinute(v)&&(!exactClock||v.getSeconds()===seconds);
  if(preferred&&sameClock(preferred)&&this.inRange(preferred))return new Date(preferred);
  const candidate=calendarDate(y,m,d,Math.floor(n/60),n%60,seconds,milliseconds);
  if(sameMinute(candidate)&&candidate.getSeconds()===seconds&&candidate.getMilliseconds()===milliseconds&&this.inRange(candidate))return candidate;
  const offsets=new Set([calendarDate(y,m,d).getTimezoneOffset(),calendarDate(y,m,d,23,59,59,999).getTimezoneOffset()]);
  for(const offset of offsets){const delta=offset-candidate.getTimezoneOffset();if(!delta)continue;const alternate=new Date(+candidate+delta*60000);if(sameMinute(alternate)&&alternate.getSeconds()===seconds&&alternate.getMilliseconds()===milliseconds&&this.inRange(alternate))return alternate}

  // The selected day/minute may be valid only at a precise min or max (including
  // the later occurrence in a DST fold). Explicit bounds are never rounded away.
  const boundaries=[this.opts.min,this.opts.max].filter((v):v is Date=>!!v&&sameClock(v)&&this.inRange(v));
  if(boundaries.length){boundaries.sort((a,b)=>Math.abs(+a-+candidate)-Math.abs(+b-+candidate));return new Date(boundaries[0])}
  return null
 }
 private chooseDay(v:Date):Date|null{
  if(!this.datetime)return this.inRange(v)?v:null;if(this.unavailable(v))return null;
  const y=v.getFullYear(),m=v.getMonth(),d=v.getDate(),wanted=Math.max(this.minMinute,Math.min(this.maxMinute,this.current?timeMinute(this.current):0)),first=calendarDate(y,m,d),last=calendarDate(y,m,d,23,59,59,999);
  if((this.opts.min&&last<this.opts.min)||(this.opts.max&&first>this.opts.max))return null;
  if(this.current&&+day(this.current)===+day(v)&&this.inRange(this.current))return new Date(this.current);
  for(let gap=0;gap<1440;gap++)for(const n of gap===0?[wanted]:[wanted+gap,wanted-gap]){
   const preferred=gap===0?this.current:null,withTime=this.minuteCandidate(v,n,null,preferred?.getSeconds()??0,preferred?.getMilliseconds()??0);
   if(withTime)return withTime;const plain=preferred&&this.minuteCandidate(v,n);if(plain)return plain
  }
  return null
 }
 private periodCandidate(y:number,m:number,months:number):Date|null{const begin=calendarDate(y,m,1),end=calendarDate(y,m+months,0);if(y<1||y>9999||!this.intersects(y,m)&&months===1)return null;let d=begin;if(this.opts.min&&day(this.opts.min)>d)d=day(this.opts.min);const stop=this.opts.max&&day(this.opts.max)<end?day(this.opts.max):end;while(d<=stop&&d.getFullYear()<=9999){const candidate=this.chooseDay(d);if(candidate)return candidate;d=calendarDate(d.getFullYear(),d.getMonth(),d.getDate()+1)}return null}
 private selectCandidate(value:Date){this.applyDateValue(value,true,'calendar');if(this.events.signal.aborted)return;if(!this.datetime||this.depth!=='month'){this.pop.hide(false,'selection');if(this.pop.open){this.cursor=new Date(value);this.render()}}else{this.cursor=new Date(value);if(this.componentType==='modern'&&this.switchTimePanel(true))return;this.render()}if(this.datetime&&this.componentType==='modern'&&this.timePanel&&this.pop.open)this.focusDateView('time');else if(this.pop.open||!this.pop.adaptiveAvailable)this.input.focus({preventScroll:true})}
 private render(){
  const node=this.pop.node;node.replaceChildren();if(this.componentType==='modern')this.renderDateBanner(node);if(this.datetime&&this.timePanel){if(this.componentType==='classic'){const back=button('‹ Chọn ngày',()=>this.switchTimePanel(false),'xv-btn xv-date-back');back.dataset.timePanel='date';node.append(back)}this.renderTimeControls(node,true);if(this.pop.open)this.pop.position();return}const y=this.cursor.getFullYear(),m=this.cursor.getMonth(),level=VIEWS.indexOf(this.view),base=Math.floor(y/10)*10,century=Math.floor(y/100)*100;const header=el('div','xv-cal-header');
  const display=(date:Date,opt:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(this.locale,{...opt,calendar:'gregory'}).format(date);
  const title=level===0?display(this.cursor,{month:'long',year:'numeric'}):level===1?localeDateDigits(String(y),this.locale):level===2?localeDateDigits(`${Math.max(1,base)} – ${Math.min(9999,base+9)}`,this.locale):localeDateDigits(`${Math.max(1,century)} – ${Math.min(9999,century+99)}`,this.locale);
  const shift=(delta:number)=>calendarDate(y+delta*(level===1?1:level===2?10:level===3?100:0),m+delta*(level===0?1:0),1);
  const canGo=(d:Date)=>{const ty=d.getFullYear();if(ty<1||ty>9999)return false;if(level<2)return this.intersects(ty,level===0?d.getMonth():undefined);const span=level===2?10:100,first=Math.max(1,Math.floor(ty/span)*span),last=Math.min(9999,Math.floor(ty/span)*span+span-1);return (!this.opts.min||last>=this.opts.min.getFullYear())&&(!this.opts.max||first<=this.opts.max.getFullYear())};
  const navigate=(delta:number)=>{const t=shift(delta);if(canGo(t)){this.cursor=t;this.render()}};
  const prev=iconButton('left',this.msg('previous',level===0?'Tháng trước':'Giai đoạn trước'),()=>navigate(-1));const next=iconButton('right',this.msg('next',level===0?'Tháng sau':'Giai đoạn sau'),()=>navigate(1));prev.disabled=!canGo(shift(-1));next.disabled=!canGo(shift(1));
  const titleBtn=button(title,()=>{this.view=VIEWS[Math.min(3,level+1)];this.render()},'xv-btn xv-cal-title');titleBtn.disabled=level===3;titleBtn.setAttribute('aria-label',level===0?this.msg('selectMonth','Chọn tháng'):level===1?this.msg('selectYear','Chọn năm'):this.msg('selectDecade','Chọn thập kỷ'));header.append(prev,titleBtn,next);node.append(header);
  if(level>0){
   const cells=el('div','xv-cal-choices');cells.setAttribute('role','group');cells.setAttribute('aria-label',title);const total=level===1?12:10;
   for(let i=0;i<total;i++){const ty=level===1?y:level===2?base+i:century+i*10,tm=level===1?i:0,span=level===1?1:level===2?12:120;const firstY=Math.max(1,ty),lastY=Math.min(9999,ty+(level===3?9:0));const name=level===1?display(calendarDate(y,i,1),{month:'short'}):level===2?localeDateDigits(String(ty),this.locale):localeDateDigits(`${firstY}–${lastY}`,this.locale);const active=level===1?tm===m:level===2?ty===y:y>=firstY&&y<=lastY;
    const candidate=this.view===this.depth&&(ty>0||level===3)?this.periodCandidate(firstY,tm,level===3&&ty===0?108:span):null;const available=level===1?this.intersects(ty,tm):level===2?this.intersects(ty):lastY>=firstY&&(!this.opts.min||lastY>=this.opts.min.getFullYear())&&(!this.opts.max||firstY<=this.opts.max.getFullYear());
    const b=button(name,()=>{if(this.view===this.depth){if(candidate)this.selectCandidate(candidate);return}this.cursor=calendarDate(firstY,tm,1);this.view=VIEWS[level-1];this.render()},'xv-day xv-cal-choice');b.dataset.calendarAnchor=calendarId(calendarDate(firstY,tm,1));b.disabled=!available||this.view===this.depth&&!candidate;if(active){b.classList.add('xv-selected');b.setAttribute('aria-pressed','true')}cells.append(b)}
   node.append(cells);this.setCalendarRoving();if(this.pop.open)this.pop.position();return
  }
  const days=el('div','xv-days');days.setAttribute('role','group');days.setAttribute('aria-label',title);if(this.opts.weekNumber){days.classList.add('xv-week-numbers');const weekHeader=el('span','xv-weekday',this.msg('week','Tuần')),accessible=this.opts.messages?.weekColumnHeader;if(accessible){const text=el('span','xv-sr-only',accessible);text.id=uid('xv-week-label');weekHeader.replaceChildren();const visible=el('span','',this.msg('week','Tuần'));visible.setAttribute('aria-hidden','true');weekHeader.title=accessible;weekHeader.append(visible,text);days.setAttribute('aria-describedby',text.id)}days.append(weekHeader)}for(let i=0;i<7;i++){const date=calendarDate(2024,0,7+(i+this.firstDay)%7);days.append(el('span','xv-weekday',display(date,{weekday:'short'})))}
  const first=calendarDate(y,m,1),offset=(first.getDay()-this.firstDay+7)%7;
  for(let i=0;i<42;i++){const d=calendarDate(y,m,i-offset+1),candidate=this.chooseDay(d),inMonth=d.getMonth()===m,special=this.special.has(+day(d)),selected=!!this.current&&+day(d)===+day(this.current);
   if(this.opts.weekNumber&&i%7===0){const week=isoWeek(calendarDate(d.getFullYear(),d.getMonth(),d.getDate()+(1-d.getDay()+7)%7));const cell=el('span','xv-week-number',localeDateDigits(String(week),this.locale));if(this.opts.month?.weekNumber)calendarContent(cell,this.opts.month.weekNumber({date:new Date(d),currentDate:new Date(d),currentDateIso:calendarId(d),weekNumber:week}));days.append(cell)}
   const b=button(localeDateDigits(String(d.getDate()),this.locale),()=>{if(candidate&&this.pop.open&&node.contains(b)&&this.inRange(candidate))this.selectCandidate(candidate)},'xv-day');b.dataset.date=calendarId(d);b.dataset.calendarAnchor=b.dataset.date;b.setAttribute('aria-label',this.opts.ARIATemplate?.(new Date(d))??(d.getFullYear()>=1&&d.getFullYear()<=9999?formatDate(d,this.format,false,'HH:mm',this.locale):calendarId(d)));b.disabled=!candidate;if(!inMonth)b.classList.add('xv-muted');if(special)b.classList.add('xv-special-day');if(selected){b.classList.add('xv-selected');b.setAttribute('aria-pressed','true')}if(+day(d)===+day(new Date()))b.classList.add('xv-today');const inRange=d.getFullYear()>=1&&d.getFullYear()<=9999&&(!this.opts.min||day(d)>=day(this.opts.min))&&(!this.opts.max||day(d)<=day(this.opts.max));const template=(this.opts.month?.cellMode==='range'?inRange:inMonth)?this.opts.month?.content:this.opts.month?.empty;if(template){const dates=this.opts.dates??[];calendarContent(b,template({date:new Date(d),value:d.getDate(),inMonth,special,disabled:!candidate,selected,inRange,year:d.getFullYear(),month:d.getMonth()+1,weekday:d.getDay(),iso:calendarId(d),datesCount:dates.length,get dates(){return Object.freeze(dates.map(date=>new Date(date)))}}))}days.append(b)}node.append(days);this.setCalendarRoving();
  if(this.datetime&&this.componentType==='classic')this.renderTimeControls(node,false);
  if(typeof this.opts.footer==='object'&&this.opts.footer&&'actions' in this.opts.footer){this.renderFooterActions(node,this.opts.footer)}else if(this.opts.footer!==false){
   const today=new Date(),todayCandidate=this.chooseDay(today),context:DateFooterContext=Object.freeze({year:today.getFullYear(),month:today.getMonth()+1,day:today.getDate(),weekday:today.getDay(),iso:calendarId(today),formatted:formatDate(today,this.format,false,'HH:mm',this.locale),available:!!todayCandidate});
   const action=button(this.msg('today','Hôm nay'),()=>{if(this.events.signal.aborted||!this.pop.open||this.popupView()!=='date'||this.disabled||this.readOnly||!node.contains(action)||!action.isConnected)return;const candidate=this.chooseDay(new Date());if(!candidate)return;this.applyDateValue(candidate,true,'today');if(this.events.signal.aborted||!this.pop.open||this.popupView()!=='date'||!node.contains(action))return;this.pop.hide(false,'selection');if(this.pop.open&&this.popupView()==='date'){this.cursor=new Date(candidate);this.render();this.input.focus()}},'xv-btn xv-today-action');
   action.disabled=!todayCandidate;if(typeof this.opts.footer==='string')calendarContent(action,this.opts.footer);else if(typeof this.opts.footer==='function')calendarContent(action,this.opts.footer(new Date(today),context));node.append(action)
  }if(this.pop.open)this.pop.position()
 }
 private renderFooterActions(node:HTMLElement,config:DateFooterActions){
  const wrap=el('div','xv-date-footer-actions');wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Chọn ngày nhanh');
  const today=new Date(),candidate=(action:DateFooterAction)=>action.clear?null:this.chooseDay(action.date??calendarDate(today.getFullYear(),today.getMonth(),today.getDate()+action.days!));
  for(const action of config.actions){
   const initial=candidate(action);
   const control=button(action.label,()=>{
    if(this.events.signal.aborted||!this.pop.open||this.popupView()!=='date'||this.disabled||this.readOnly||!node.contains(control)||!control.isConnected)return;
    const selected=candidate(action);if(action.clear?this.opts.allowEmpty===false:!selected)return;
    this.applyDateValue(selected,true,'calendar');
    if(this.events.signal.aborted||!this.pop.open||this.popupView()!=='date'||!node.contains(control))return;
    this.pop.hide(false,'selection');
    if(this.pop.open&&this.popupView()==='date'){if(selected)this.cursor=new Date(selected);this.render();this.input.focus()}
   },'xv-btn');
   control.disabled=action.clear?this.opts.allowEmpty===false:!initial;wrap.append(control)
  }node.append(wrap)
 }
 private switchTimePanel(show:boolean){const from=this.popupView(),to:DatePopupView=show?'time':'date';if(!this.datetime||!from||from===to||!this.allowedDateView()||this.switching||this.opening||this.closingView)return false;
  this.switching=true;try{
   // Preflight both ordinary events before changing visibility, focus or the committed value.
   if(!permitClosing<DatePicker>(this,from,'toggle',this.opts.onClosing)||this.popupView()!==from||!this.allowedDateView())return false;
   if(!permitOpening<DatePicker>(this,to,this.opts.onOpening)||this.popupView()!==from||!this.allowedDateView())return false;
   this.timePanel=show;this.render();if(this.popupView()!==to||!this.allowedDateView())return false;this.reflectDatePopup();this.focusDateView(to);
   this.opts.onClose?.call(this,this.datePopupEvent(from));if(this.popupView()===to)this.opts.onOpen?.call(this,this.datePopupEvent(to));return this.popupView()===to
  }finally{this.switching=false}
 }
 private renderDateBanner(node:HTMLElement){
  const banner=el('div','xv-date-banner');const description=el('small','',this.current?'Đã chọn':'Chưa chọn ngày'),selected=el('strong','',this.current?new Intl.DateTimeFormat(this.locale,{weekday:'short',day:'numeric',month:'long',year:'numeric',calendar:'gregory'}).format(this.current):'Chọn một ngày');banner.append(description,selected);
  if(this.datetime){const group=el('div','xv-date-tabs');group.setAttribute('role','group');group.setAttribute('aria-label','Chọn ngày hoặc giờ');const date=button('Ngày',()=>this.switchTimePanel(false),'xv-btn'),time=button('Giờ'+(this.current?' · '+formatClock(timeSecond(this.current),this.slotInterval?.second?this.secondClockFormat():this.listTimeFormat,this.locale):''),()=>this.switchTimePanel(true),'xv-btn');date.dataset.timePanel='date';time.dataset.timePanel='time';date.setAttribute('aria-pressed',String(!this.timePanel));time.setAttribute('aria-pressed',String(this.timePanel));group.append(date,time);banner.append(group)}node.append(banner)
 }
 private slotAtMinute(n:number){return this.slotInterval?Math.floor(n/60)%this.slotInterval.hour===0&&(n%60)%this.slotInterval.minute===0:n%this.interval===0}
 private secondClockFormat():DateTimeFormat{return secondClockPattern(this.listTimeFormat) as DateTimeFormat}
 /** Explicit positive seconds cadence uses three bounded, dependent lanes.
  * Draft selection never commits until Done; actual dates (not clock strings)
  * carry fold identity and sub-second precision through an unchanged choice. */
 private renderSecondTimeControls(node:HTMLElement,date:Date,nearest:Date|null){
  const step=this.slotInterval!,fmt=this.secondClockFormat(),controls=el('div','xv-time xv-time-seconds'),time=el('input','xv-input');time.type='text';time.inputMode=clock24(fmt)?'numeric':'text';time.setAttribute('aria-label',this.msg('time','Giờ phút giây'));time.placeholder=fmt;
  let draft=nearest?new Date(nearest):null;
  time.value=formatClock(draft?timeSecond(draft):this.minMinute*60,fmt,this.locale);
  const live=()=>this.allowedDateView()&&this.popupView()==='time'&&time.isConnected&&this.pop.node.contains(time);
  const candidate=(h:number,m:number,sec:number,prefer=draft)=>this.minuteCandidate(date,h*60+m,prefer,sec,0,true);
  const secs=Array.from({length:Math.ceil(60/step.second)},(_,i)=>i*step.second),hours=Array.from({length:Math.ceil(24/step.hour)},(_,i)=>i*step.hour),minutes=Array.from({length:Math.ceil(60/step.minute)},(_,i)=>i*step.minute);
  // The coarse candidate proves an allowed wall minute first; scan seconds
  // only within minutes that may contain a legal instant, including DST folds.
  const minuteFirst=(h:number,m:number,preferred?:number):Date|null=>{
   if(!this.slotAtMinute(h*60+m)||!this.minuteCandidate(date,h*60+m,null))return null;
   if(preferred!==undefined&&secs.includes(preferred)){const match=candidate(h,m,preferred);if(match)return match}
   for(const sec of secs){const match=candidate(h,m,sec);if(match)return match}return null
  };
  const hourFirst=(h:number,preferredMinute?:number,preferredSecond?:number):Date|null=>{
   if(preferredMinute!==undefined&&minutes.includes(preferredMinute)){const match=minuteFirst(h,preferredMinute,preferredSecond);if(match)return match}
   for(const m of minutes){const match=minuteFirst(h,m,preferredSecond);if(match)return match}return null
  };
  const title=el('div','xv-date-time-title','Giờ khả dụng · '+formatDate(date,this.format,false,'HH:mm',this.locale)),lanes=el('div','xv-time-lanes');const names=['Giờ','Phút','Giây'] as const;const lists=names.map(name=>{const lane=el('div','xv-time-lane'),label=el('strong','xv-time-lane-label',name),list=el('div','xv-time-lane-list');list.setAttribute('role','listbox');list.setAttribute('aria-label',name);lane.append(label,list);lanes.append(lane);return list});
  const note=el('div','xv-date-time-empty');note.setAttribute('role','status');note.hidden=true;
  const setDraft=(value:Date,focus?:{lane:number;part:number})=>{draft=new Date(value);time.value=formatClock(timeSecond(draft),fmt,this.locale);time.setCustomValidity('');paint(focus)};
  const apply=()=>{if(!live())return;const n=parseClock(time.value,fmt,this.locale),value=n===null?null:candidate(Math.floor(n/3600),Math.floor(n/60)%60,n%60);if(!value){time.setCustomValidity(this.msg('unavailable','Giờ không hợp lệ'));time.reportValidity();return}this.applyDateValue(value,true,'time');if(this.events.signal.aborted)return;this.pop.hide(false,'selection');if(this.pop.open){this.render();this.input.focus()}};
  const done=button(this.msg('done','Xong'),apply,'xv-btn xv-primary');controls.append(time,done);node.append(controls,title,lanes,note);
  const paint=(focus?:{lane:number;part:number})=>{
   const h=draft?.getHours(),m=draft?.getMinutes(),sec=draft?.getSeconds();
   const hs=hours.map(h=>({part:h,value:hourFirst(h,m,sec)})).filter(x=>x.value!==null),ms=h!==undefined&&hours.includes(h)?minutes.map(m=>({part:m,value:minuteFirst(h,m,sec)})).filter(x=>x.value!==null):[],ss=h!==undefined&&m!==undefined&&hours.includes(h)&&minutes.includes(m)?secs.map(sec=>({part:sec,value:candidate(h,m,sec)})).filter(x=>x.value!==null):[];
   note.hidden=hs.length>0;note.textContent=hs.length?'':'Không có giờ theo bước đã chọn. Có thể nhập tay giờ hợp lệ.';
   const current=[h,m,sec];
   [hs,ms,ss].forEach((entries,lane)=>{
    const list=lists[lane];list.replaceChildren();const rows:HTMLButtonElement[]=[];let selected=-1;
    for(const {part,value} of entries){const label=lane===0&&!clock24(fmt)?localeDateDigits(pad(part%12||12),this.locale)+' '+dateDayPeriods(this.locale)[part<12?0:1]:localeDateDigits(pad(part),this.locale),row=button(label,()=>{
     if(!live())return;
     // Selecting an already displayed component must not round an off-grid
     // minute or replace an exact current instant. Other lanes are draft only.
     if(current[lane]===part){row.focus({preventScroll:true});return}
     setDraft(value!,{lane,part})
    },'xv-date-time-slot');row.dataset.clockPart=String(part);row.setAttribute('role','option');row.setAttribute('aria-selected',String(current[lane]===part));row.tabIndex=-1;if(current[lane]===part)selected=rows.length;rows.push(row);list.append(row)}
    if(!rows.length){list.append(el('small','xv-muted','—'));return}
    let active=Math.max(0,selected);if(focus?.lane===lane){const i=entries.findIndex(x=>x.part===focus.part);if(i>=0)active=i}
    rows[active].tabIndex=0;
    if(focus?.lane===lane){rows[active].focus({preventScroll:true});rows[active].scrollIntoView({block:'nearest'})}
    else if(selected>=0)requestAnimationFrame(()=>{if(rows[selected].isConnected&&this.pop.open)list.scrollTop=Math.max(0,rows[selected].offsetTop-list.offsetTop-list.clientHeight/2)})
   })
  };
  for(const list of lists)list.addEventListener('keydown',e=>{if(this.ignoreDateKey(e)||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const options=[...list.querySelectorAll<HTMLButtonElement>('[role=option]')],i=options.indexOf(e.target as HTMLButtonElement);if(i<0)return;e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?options.length-1:clampDatePart(i+(e.key==='ArrowDown'?1:-1),0,options.length-1);options[i].tabIndex=-1;options[j].tabIndex=0;options[j].focus({preventScroll:true});options[j].scrollIntoView({block:'nearest'})});
  time.addEventListener('input',()=>{time.setCustomValidity('');const n=parseClock(time.value,fmt,this.locale),value=n===null?null:candidate(Math.floor(n/3600),Math.floor(n/60)%60,n%60);if(value){draft=value;paint()}});
  time.addEventListener('keydown',e=>{if(this.ignoreDateKey(e))return;if(e.key==='Enter'){e.preventDefault();apply()}});
  paint()
 }
 private renderTimeControls(node:HTMLElement,listMode:boolean){
  const date=this.current??this.cursor,nearest=this.chooseDay(date);if(listMode&&this.slotInterval?.second){this.renderSecondTimeControls(node,date,nearest);return}const controls=el('div','xv-time'),time=el('input','xv-input');time.type='text';time.inputMode=clock24(this.listTimeFormat)?'numeric':'text';time.setAttribute('aria-label',this.msg('time','Giờ phút'));time.placeholder=this.listTimeFormat;time.value=formatClock(nearest?timeSecond(nearest):this.minMinute*60,this.listTimeFormat,this.locale);
  const live=()=>this.allowedDateView()&&this.pop.open&&time.isConnected&&this.pop.node.contains(time);
  const fromMinute=(n:number)=>this.minuteCandidate(date,n,this.current);
  const fromClock=(n:number)=>this.minuteCandidate(date,Math.floor(n/60),this.current,n%60,0,secondFormat(this.listTimeFormat));
  const apply=(v?:Date)=>{if(!live())return;const n=parseClock(time.value,this.listTimeFormat,this.locale),value=v??(n===null?null:fromClock(n));if(!value){time.setCustomValidity(this.msg('unavailable','Giờ không hợp lệ'));time.reportValidity();return}this.applyDateValue(value,true,'time');if(this.events.signal.aborted)return;this.pop.hide(false,'selection');if(this.pop.open){this.render();this.input.focus()}};
  const adjust=(delta:number)=>{if(!live())return;const parsed=parseClock(time.value,this.listTimeFormat,this.locale);if(parsed===null)return;const n=Math.floor(parsed/60);if(this.slotInterval){for(let target=n+delta;target>=this.minMinute&&target<=this.maxMinute;target+=delta){const value=this.slotAtMinute(target)&&fromMinute(target);if(value){time.value=formatClock(timeSecond(value),this.listTimeFormat,this.locale);time.setCustomValidity('');break}}return}for(let target=Math.max(this.minMinute,Math.min(this.maxMinute,n+delta*this.interval));target>=this.minMinute&&target<=this.maxMinute;target+=delta){const value=fromMinute(target);if(value){time.value=formatClock(timeSecond(value),this.listTimeFormat,this.locale);time.setCustomValidity('');break}}};
  time.addEventListener('input',()=>time.setCustomValidity(''));time.addEventListener('keydown',e=>{if(this.ignoreDateKey(e))return;if(e.key==='Enter'){e.preventDefault();apply()}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();adjust(e.key==='ArrowUp'?1:-1)}});
  controls.append(button('−',()=>adjust(-1)),time,button('+',()=>adjust(1)),button(this.msg('done','Xong'),()=>apply()));node.append(controls);
  if(!listMode){const open=button('Danh sách giờ',()=>this.switchTimePanel(true),'xv-btn xv-date-time-open');open.dataset.timePanel='time';node.append(open);return}
  const title=el('div','xv-date-time-title','Giờ khả dụng · '+formatDate(date,this.format,false,'HH:mm',this.locale));node.append(title);const list=el('div','xv-date-time-list');list.setAttribute('role','listbox');list.setAttribute('aria-label','Giờ khả dụng');const rows:HTMLButtonElement[]=[];let selected=-1;
  for(let n=this.minMinute;n<=this.maxMinute;n++){if(!this.slotAtMinute(n))continue;const value=fromMinute(n);if(!value)continue;const row=button(formatClock(timeSecond(value),this.listTimeFormat,this.locale),()=>apply(value),'xv-date-time-slot');row.dataset.minute=String(n);row.setAttribute('role','option');row.setAttribute('aria-selected',String(!!this.current&&+this.current===+value));row.tabIndex=-1;if(this.current&&+this.current===+value)selected=rows.length;rows.push(row);list.append(row)}
  if(!rows.length){node.append(el('div','xv-date-time-empty','Không có giờ theo bước đã chọn. Có thể nhập tay giờ hợp lệ.'));return}
  let active=selected>=0?selected:0;const activate=(i:number,focus=false)=>{rows[active].tabIndex=-1;active=clampDatePart(i,0,rows.length-1);rows[active].tabIndex=0;if(focus){rows[active].focus({preventScroll:true});rows[active].scrollIntoView({block:'nearest'})}};activate(active);list.addEventListener('keydown',e=>{if(this.ignoreDateKey(e))return;const i=rows.indexOf(e.target as HTMLButtonElement);if(i<0||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();activate(e.key==='Home'?0:e.key==='End'?rows.length-1:i+(e.key==='ArrowDown'?1:-1),true)});node.append(list);
  // Keep the actual selected slot visible only after the popup has been laid out.
  if(selected>=0)requestAnimationFrame(()=>{if(list.isConnected&&this.pop.open){list.scrollTop=Math.max(0,rows[selected].offsetTop-list.offsetTop-list.clientHeight/2)}})
 }
 getFieldOptions():InputFieldOptions{return fieldOptionsSnapshot(this.opts,this.disabled,this.readOnly)}
 /** Live field configuration only; Date format/range/calendar changes use the dedicated methods or a new instance. */
 setFieldOptions(patch:InputFieldPatch):void{if(this.validatingOptions)throw Error('Date options validation is active');
  if(this.events.signal.aborted)throw Error('DatePicker disposed');
  const next=mergeFieldOptions(this.getFieldOptions(),patch),disabled=next.disabled??false,readOnly=next.readonly??false;
  this.disabled=disabled;this.readOnly=readOnly;updateFieldConfig(this.opts,next);
  applyInputAppearance(this.element,this.input,next,this.segments&&!this.namedMonthMask()&&!this.primaryTimestamp?.offset&&(!this.datetime||clock24(this.timeFormat))?'numeric':'text',true);
  this.input.setAttribute('aria-label',next.label??(this.datetime?'Ngày giờ':'Ngày'));this.input.placeholder=next.placeholder??this.datePlaceholder();
  this.input.disabled=disabled;this.input.readOnly=readOnly;this.toggleButton.disabled=disabled||readOnly;if(this.timeButton)this.timeButton.disabled=disabled||readOnly;
  if(disabled||readOnly)this.pop.hide(true);if(!this.events.signal.aborted)this.pop.refreshFieldPresentation(this.element)
 }
 /**
  * Validate a detached prospective widget before publishing any native option.
  * Preserve the current value by default; explicit initial mode is the migration reset.
  * Changing overlay placement retires the old popup and closes it exactly once.
  */
 setOptions(patch:DateOptionsPatch,config:DateSetOptionsConfig={}):void{
  if(this.events.signal.aborted||this.configuring)throw Error('DatePicker disposed or reconfiguring');
  const own=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value))&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&'value'in Object.getOwnPropertyDescriptor(value,key)!);
  if(!own(patch)||!own(config)||Reflect.ownKeys(config).some(key=>key!=='valueMode')||config.valueMode!==undefined&&!['preserve','initial'].includes(config.valueMode))throw TypeError('Invalid date options patch');
  const fields:InputFieldPatch={},next:DateTimeOptions={...this.opts,format:this.requestedFormat,timeFormat:this.requestedClock,parseFormats:[...this.requestedParseFormats],month:this.opts.month};
  let changed=false,formatsChanged=false,popupChanged=false,messagesChanged=false,explicitValue=false;
  const copyDate=(v:unknown)=>{if(v===null)return undefined;if(!(v instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(v)))throw RangeError('Invalid date value');return new Date(Date.prototype.getTime.call(v))};
  const dense=(v:unknown)=>{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length>32||Reflect.ownKeys(v).length!==v.length+1)throw TypeError('Invalid parseFormats');return Array.from({length:v.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value'in d)||typeof d.value!=='string')throw TypeError('Invalid parseFormat');return d.value as DateFormat})};
  for(const key of Reflect.ownKeys(patch) as string[]){
   const v=Object.getOwnPropertyDescriptor(patch,key)!.value;if(v===undefined)continue;
   switch(key){
    case 'value':explicitValue=true;next.value=v===null?null:copyDate(v);changed=true;break;
    case 'referenceDate':next.referenceDate=copyDate(v);formatsChanged=changed=true;break;
    case 'min':case 'max':case 'startTime':case 'endTime':if(!this.datetime&&(key==='startTime'||key==='endTime'))throw TypeError('DateTime-only option');next[key]=copyDate(v);changed=true;break;
    case 'formatMode':if(!this.datetime||v!==null&&!['legacy','projection'].includes(v))throw TypeError('Invalid DateTime formatMode');next.formatMode=v??undefined;formatsChanged=changed=true;break;
    case 'format':case 'culture':case 'timeFormat':if(key==='timeFormat'&&!this.datetime)throw TypeError('DateTime-only option');if(v!==null&&typeof v!=='string')throw TypeError('Invalid date format/culture');Object.assign(next,{[key]:v??undefined});formatsChanged=changed=true;break;
    case 'parseFormats':next.parseFormats=v===null?undefined:dense(v);formatsChanged=changed=true;break;
    case 'twoDigitYearMax':next.twoDigitYearMax=v===null?undefined:validateTwoDigitYearMax(v);formatsChanged=changed=true;break;
    case 'dateInput':case 'autoCorrectParts':case 'autoAdjust':case 'autoFill':case 'allowEmpty':case 'weekNumber':
     if(v!==null&&typeof v!=='boolean')throw TypeError('Invalid date flag');next[key]=v??undefined;changed=true;if(key==='dateInput'||key==='autoCorrectParts'||key==='autoAdjust'||key==='autoFill')formatsChanged=true;break;
    case 'firstDayOfWeek':if(v!==null&&(!Number.isInteger(v)||v<0||v>6))throw RangeError('Invalid firstDayOfWeek');next.firstDayOfWeek=v??undefined;changed=true;break;
    case 'start':case 'depth':case 'componentType':if(v!==null&&typeof v!=='string')throw TypeError('Invalid date view');Object.assign(next,{[key]:v??undefined});changed=true;break;
    case 'interval':case 'timeInterval':
     if(!this.datetime)throw TypeError('DateTime-only option');if(v!==null&&typeof v!=='number'&&(key!=='interval'||!own(v)))throw TypeError('Invalid date interval');
     if(v&&typeof v==='object'){if(Reflect.ownKeys(v).some(k=>!['hour','minute','second'].includes(String(k))))throw TypeError('Invalid interval member');next.interval={...v}}else Object.assign(next,{[key]:v??undefined});changed=true;break;
    case 'month':snapshotCalendarTemplates(v??undefined);next.month=v??undefined;changed=true;break;
    case 'messages':next.messages=snapshotDateMessages(v??undefined);messagesChanged=changed=true;break;
    case 'footer':dateFooter(v??undefined);next.footer=v??undefined;changed=true;break;
    case 'dates':next.dates=snapshotCalendarDates(v??undefined);changed=true;break;
    case 'disableDates':next.disableDates=typeof v==='function'?v:snapshotCalendarDates(v??undefined);changed=true;break;
    case 'ARIATemplate':case 'onKeyDown':case 'onKendoKeydown':case 'onOpening':case 'onClosing':case 'onOpen':case 'onClose':case 'onChange':
     if(v!==null&&typeof v!=='function')throw TypeError('Invalid date callback');Object.assign(next,{[key]:v??undefined});changed=true;break;
    case 'popup':case 'animation':case 'adaptiveMode':case 'adaptiveTitle':case 'adaptiveSubtitle':Object.assign(next,{[key]:v??undefined});popupChanged=changed=true;break;
    default:Object.defineProperty(fields,key,{value:v,enumerable:true});
   }
  }
  const field=mergeFieldOptions(this.getFieldOptions(),fields);updateFieldConfig(next,field);
  let replaceValue=explicitValue||config.valueMode==='initial'&&this.initialValueProvided;
  if(!explicitValue)next.value=replaceValue?this.initialValue:this.current;
  if(!changed&&!replaceValue){this.setFieldOptions(fields);return}
  const current=this.current,raw=this.canonicalDraft(),clean=current?raw===this.inputText(current)||!!this.segments&&raw===this.maskDisplay(current):!raw||raw===this.segments?.blank;
  if(formatsChanged&&!replaceValue&&(!clean||this.composingDate))throw Error('Finish the current date draft before changing its format');
  const active=document.activeElement===this.input,oldStart=this.input.selectionStart??0,oldEnd=this.input.selectionEnd??oldStart,oldDirection=this.input.selectionDirection??'none',oldKey=active&&this.segments?this.displaySegments().find(v=>oldStart<v.end)?.key:undefined;
  const keepPresentation=this.segmentPresentation,previousView=this.popupView(),previousClose=this.opts.onClose,focusWasPopup=this.pop.node.contains(document.activeElement)||!!this.input.closest('dialog.xv-adaptive')?.contains(document.activeElement);
  this.configuring=true;let probe:DatePicker|undefined,newPopup:Popup|undefined,closedForReplacement=false;
  try{
   // Reuse the full construction validation without mounting, firing events, or
   // replacing the real input. Caller presentation callbacks remain caller-owned.
   this.validatingOptions=true;try{probe=new DatePicker(el('div'),next,this.datetime)}finally{this.validatingOptions=false}
   if(probe.current===null&&explicitValue&&next.allowEmpty===false)throw RangeError('Date value is required');
   if(popupChanged){
    // The old overlay may be relocated into an adaptive dialog. Do not keep
    // references to containers or anchors that this very replacement retires.
    const oldAdaptive=this.input.closest('dialog.xv-adaptive');
    if(probe.opts.popup){const detached={...probe.opts.popup};for(const key of ['appendTo','viewport','anchor'] as const){const value=detached[key],target=typeof value==='string'?document.querySelector(value):value;
     if(target&&(this.pop.node.contains(target)||oldAdaptive?.contains(target)&&!this.input.parentElement!.contains(target)))throw RangeError('Popup target belongs to the retiring overlay');
     if(target instanceof HTMLElement)detached[key]=target;
    }probe.opts.popup=detached}
    this.replacingPopup=true;this.pop.destroy();closedForReplacement=previousView!==null;
    newPopup=new Popup(this.input,'dialog',this.input.parentElement!,undefined,probe.opts)
   }
   const oldStartView=this.start,oldDepth=this.depth;
   this.opts=probe.opts;this.element.lang=probe.locale;this.pop.node.lang=probe.locale;this.format=probe.format;this.primaryTimestamp=probe.primaryTimestamp;this.primaryFormat=probe.primaryFormat;this.timeFormat=probe.timeFormat;this.listTimeFormat=probe.listTimeFormat;this.locale=probe.locale;this.firstDay=probe.firstDay;this.start=probe.start;this.depth=probe.depth;this.interval=probe.interval;this.slotInterval=probe.slotInterval;this.minMinute=probe.minMinute;this.maxMinute=probe.maxMinute;this.componentType=probe.componentType;this.special=probe.special;this.excluded=probe.excluded;this.segments=probe.segments;this.requestedFormat=probe.requestedFormat;this.requestedClock=probe.requestedClock;this.requestedParseFormats=probe.requestedParseFormats;
   if(newPopup){this.pop=newPopup;newPopup=undefined;const signal=this.events.signal;this.pop.node.classList.add('xv-calendar');this.pop.node.lang=this.locale;this.pop.node.addEventListener('keydown',e=>this.dispatchDateKey(e),{capture:true,signal});this.pop.node.addEventListener('keydown',e=>this.calendarKeyboard(e),{signal});this.input.setAttribute('aria-controls',this.pop.node.id);this.toggleButton.setAttribute('aria-controls',this.pop.node.id);this.timeButton?.setAttribute('aria-controls',this.pop.node.id)}
   this.pop.node.classList.toggle('xv-calendar-modern',this.componentType==='modern');if(this.componentType==='modern')this.element.dataset.xvDateComponent='modern';else delete this.element.dataset.xvDateComponent;
   if(this.segments)this.element.dataset.xvDateInput='true';else delete this.element.dataset.xvDateInput;
   this.input.required=this.opts.allowEmpty===false;this.current=probe.current===null?null:new Date(probe.current);
   if(replaceValue||formatsChanged){this.segmentPresentation=undefined;this.input.value=this.current?this.inputText(this.current):'';this.error();if(active&&this.segments&&this.prepareSegments()){const at=this.displaySegments().findIndex(part=>part.key===oldKey);if(at>=0)this.selectDateSegment(at)}else if(active)this.input.setSelectionRange(Math.min(oldStart,this.input.value.length),Math.min(oldEnd,this.input.value.length),oldDirection)}
   else if(messagesChanged&&this.segments&&keepPresentation&&keepPresentation.display===this.input.value){const oldParts=keepPresentation.parts,index=oldParts.findIndex(part=>oldStart<part.end),part=oldParts[index];this.writeMask(keepPresentation.canonical);if(active&&part){const updated=this.displaySegments()[index];if(oldStart===part.start&&oldEnd===part.end)this.selectDateSegment(index);else this.input.setSelectionRange(updated.start+Math.min(oldStart-part.start,updated.end-updated.start),updated.start+Math.min(oldEnd-part.start,updated.end-updated.start),oldDirection)}}
   if(replaceValue)this.cursor=this.current?new Date(this.current):new Date();
   if(this.opts.min&&this.cursor<this.opts.min)this.cursor=new Date(this.opts.min);if(this.opts.max&&this.cursor>this.opts.max)this.cursor=new Date(this.opts.max);
   if(oldStartView!==this.start||oldDepth!==this.depth)this.view=this.start;
   this.setFieldOptions(fields);if(!this.events.signal.aborted&&this.pop.open)this.render();this.reflectDatePopup();
   if(closedForReplacement&&(active||focusWasPopup)&&!this.disabled){this.input.focus({preventScroll:true});if(!formatsChanged&&!replaceValue)this.input.setSelectionRange(Math.min(oldStart,this.input.value.length),Math.min(oldEnd,this.input.value.length),oldDirection)}
   this.replacingPopup=false;if(closedForReplacement&&previousView)previousClose?.call(this,this.datePopupEvent(previousView))
  }finally{probe?.destroy();newPopup?.destroy();this.replacingPopup=false;this.configuring=false}
 }
 enable(value=true){if(this.validatingOptions)throw Error('Date options validation is active');this.disabled=!value;this.input.disabled=!value;this.toggleButton.disabled=this.disabled||this.readOnly;if(this.timeButton)this.timeButton.disabled=this.toggleButton.disabled;if(!value)this.pop.hide(true)}
 setReadonly(value=true){if(this.validatingOptions)throw Error('Date options validation is active');this.readOnly=value;this.input.readOnly=value;this.toggleButton.disabled=this.disabled||value;if(this.timeButton)this.timeButton.disabled=this.toggleButton.disabled;if(value)this.pop.hide(true)}
 readonly(value=true){this.setReadonly(value)}
 focus(){this.input.focus()}
 isOpen(view?:DatePopupView):boolean{if(view!==undefined)this.assertDateView(view);return view===undefined?this.pop.open:this.popupView()===view}
 toggle(open:boolean|DatePopupView=!this.pop.open){if(this.validatingOptions)throw Error('Date options validation is active');if(typeof open==='string'){this.assertDateView(open);this.toggleDateView(open);return}if(open)this.open();else if(!this.opening&&!this.switching&&!this.closingView)this.pop.hide(false,'toggle')}
 min():Date|undefined;
 min(value:Date|null):void;
 min(value?:Date|null){if(arguments.length===0)return this.opts.min&&new Date(this.opts.min);this.setBounds(value??undefined,this.opts.max)}
 max():Date|undefined;
 max(value:Date|null):void;
 max(value?:Date|null){if(arguments.length===0)return this.opts.max&&new Date(this.opts.max);this.setBounds(this.opts.min,value??undefined)}
 /** Apply bounds atomically; reject when the current selection would become invalid. */
 setBounds(min?:Date,max?:Date){if(this.validatingOptions)throw Error('Date options validation is active');if(min&&(!(min instanceof Date)||!Number.isFinite(min.getTime()))||max&&(!(max instanceof Date)||!Number.isFinite(max.getTime()))||min&&max&&(this.datetime?min>max:day(min)>day(max)))throw RangeError('Invalid date bounds');const oldMin=this.opts.min,oldMax=this.opts.max;this.opts.min=min&&new Date(min);this.opts.max=max&&new Date(max);if(this.current&&!this.inRange(this.current)){this.opts.min=oldMin;this.opts.max=oldMax;throw RangeError('Current date outside new bounds')}if(this.pop.open){const active=this.popupView()!;this.pop.hide(true);this.open(active)}}

 destroy(){if(this.validatingOptions)throw Error('Date options validation is active');this.events.abort();this.pop.destroy();this.element.remove()}
}
export class DateTimePicker extends DatePicker{constructor(host:Host,opts:DateTimeOptions={}){super(host,opts,true)}}
export function createDatePicker(host:Host,opts:DateOptions={}){return new DatePicker(host,opts)}
export function createDateTimePicker(host:Host,opts:DateTimeOptions={}){return new DateTimePicker(host,opts)}
export type ChoiceValue=string|number;
export type ChoiceGroupValue=string|number|null;
export interface Choice {value:ChoiceValue;label:string;disabled?:boolean;group?:ChoiceGroupValue}
export interface ChoiceVirtualOptions {itemHeight?:number;maxHeight?:number;overscan?:number}
/** Explicit logical remote virtualization using the same bounded, revisioned range store. */
export interface ChoiceVirtualDataItemResult {item:ChoiceRawRecord|null;revision:string}
export type ChoiceVirtualValueMapper=(value:ChoiceValue,query:Readonly<ChoiceQuery>,signal:AbortSignal)=>Promise<ChoiceLocateResult|ChoiceVirtualDataItemResult>;
export interface ChoiceVirtualConfiguration extends ChoiceRangeOptions {range?:boolean;mapValueTo?:'index'|'dataItem';valueMapper?:ChoiceVirtualValueMapper}
export type ChoiceFilter='contains'|'startswith'|'endswith'|'eq'|'none';
export interface ChoiceCascadeFilter{field:string;value:ChoiceValue}
export interface ChoiceCascadeEvent{field:string;parentValue:ChoiceValue|null;reason:'bind'|'change'|'destroy'|'source'}
export interface ChoiceQuery{cascade?:ChoiceCascadeFilter;term:string;offset:number;take:number;filter:Exclude<ChoiceFilter,'none'>;ignoreCase:boolean;revision?:string}
export interface ChoicePageResult{items:Choice[];total:number;revision?:string}
export interface ChoiceLocateResult{index:number|null;revision:string}
/** Explicit bounded label resolution; each provider request remains at most 200 typed IDs. */
export interface ChoiceResolveSelectionOptions{maxBatches?:number}
export interface ChoicePageOptions{/** First enabled prefix in the exact unfiltered revision/order; client verifies the returned row. */locatePrefix?:(prefix:string,query:ChoiceQuery,signal:AbortSignal)=>Promise<ChoiceLocateResult>;locateValue?:(value:ChoiceValue,query:ChoiceQuery,signal:AbortSignal)=>Promise<ChoiceLocateResult>;autoLocate?:boolean;read:(query:ChoiceQuery,signal:AbortSignal)=>Promise<ChoicePageResult>;pageSize?:number;scroll?:boolean|ChoiceRangeOptions;resolveValues?:(values:readonly ChoiceValue[],signal:AbortSignal,cascade?:ChoiceCascadeFilter)=>Promise<Choice[]>}
export interface ChoicePageState{term:string;offset:number;take:number;total:number|null;loading:boolean;settled:boolean;error:string|null}
export interface ChoiceDataSourcePaging{pageSize?:number;scroll?:boolean|ChoiceRangeOptions;locateValue?:ChoicePageOptions['locateValue'];locatePrefix?:ChoicePageOptions['locatePrefix'];autoLocate?:boolean}
export interface ChoiceSourceOptions{retainRecords?:boolean;items?:readonly Choice[];dataSource?:readonly object[]|readonly ChoiceValue[]|DataSource<any>|DataSourceOptions<any>;dataSourcePaging?:ChoiceDataSourcePaging;dataTextField?:string;dataValueField?:string;dataDisabledField?:string;dataGroupField?:string;read?:(term:string,signal:AbortSignal,cascade?:ChoiceCascadeFilter)=>Promise<Choice[]>;paged?:ChoicePageOptions}
export type ChoiceContent=string|Node;
/** Explicit native raw-record read; requires retainRecords. Never triggers transport. */
export interface ChoiceRecordReadOptions{readonly record:true}
/** Source-owned model only if the retained projection still has verified membership. */
export interface ChoiceModelReadOptions{readonly model:true}
/** Explicit raw migration: object, primitive source item, or native Choice record. */
export type ChoiceRawRecord=object|ChoiceValue;
export interface ChoiceRawReadOptions{readonly raw:true}
function choiceRecordReadMode(options:ChoiceRecordReadOptions|ChoiceModelReadOptions|ChoiceRawReadOptions):'model'|'record'|'raw'{
 if(!options||typeof options!=='object'||Array.isArray(options)||![Object.prototype,null].includes(Object.getPrototypeOf(options))||Reflect.ownKeys(options).length!==1)throw TypeError('Invalid record read options');
 const key=['model','record','raw'].find(k=>Object.prototype.hasOwnProperty.call(options,k)) as 'model'|'record'|'raw'|undefined,d=key&&Object.getOwnPropertyDescriptor(options,key);if(!key||!d||!('value'in d)||d.value!==true)throw TypeError('Invalid record read options');return key
}

/** Detached original record for explicitly retained native DataSource choices. */
export interface ChoiceItemTemplateContext{
 readonly sender:ChoiceWidget<any>;readonly kind:'option'|'tag';readonly record:object|undefined;
 /** Exact detached raw object, primitive or native projected item when available; never fabricate unresolved records. */readonly data:ChoiceRawRecord|undefined;
 /** Option index in current result (remote global offset); tag index in selected IDs. */
 readonly index:number;readonly selected:boolean;readonly disabled:boolean;
}
export type ChoiceItemTemplate=(item:Choice,context:ChoiceItemTemplateContext)=>ChoiceContent;
/** Explicit raw data item presentation; owns detached record retention, never fabricates an unresolved row. */
export type ChoiceRecordPresentation={readonly record:true;readonly html:string;readonly render?:never}|{readonly record:true;readonly render:(data:ChoiceRawRecord,context:ChoiceItemTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation;readonly html?:never};
export type ChoiceItemPresentationTemplate=ChoiceContent|ChoiceHtmlPresentation|ChoiceRecordPresentation|((item:Choice,context:ChoiceItemTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation);
export interface ChoiceTagSummaryContext{readonly values:readonly ChoiceValue[];/** Lazy detached selected data in value order; unresolved positions are undefined. */readonly dataItems:readonly (ChoiceRawRecord|undefined)[];readonly currentTotal:number|null;readonly maxTotal:number|null;readonly resolvedCount:number;readonly selectionCount:number}
export type ChoiceTagSummaryTemplate=ChoiceContent|ChoiceHtmlPresentation|((data:ChoiceTagSummaryContext)=>ChoiceContent|ChoiceHtmlPresentation);
/** Explicit single-tag context; multiple retains the per-item expanded presentation. */
export interface ChoiceTagPresentation{readonly single:ChoiceTagSummaryTemplate;readonly multiple?:ChoiceItemPresentationTemplate}
export type ChoiceTagPresentationTemplate=ChoiceItemPresentationTemplate|ChoiceTagPresentation;
export type ChoiceTemplate=ChoiceContent|(()=>ChoiceContent);
/** Static header content or a fresh DOM factory (no item/model argument). */
export type ChoiceHeaderTemplate=ChoiceContent|{readonly html:string}|((this:ChoiceWidget<any>)=>ChoiceContent);
/** Verified popup footer state. A legacy lookup counts its returned collection, not an unknown server database. */
export interface ChoiceFooterContext {
 readonly instance:ChoiceWidget<any>;
 readonly source:'local'|'lookup'|'page'|'range';
 readonly term:string;
 readonly status:'unbound'|'loading'|'ready'|'gated'|'error';
 /** null until a complete local/lookup result or verified provider total is accepted. */
 readonly total:number|null;
 /** Verified loaded result/page or bounded cached range item count; zero without a ready result. */
 readonly loaded:number;
}
export type ChoiceFooterTemplate=ChoiceContent|((this:ChoiceWidget<any>,context:ChoiceFooterContext)=>ChoiceContent);
/** Explicit bounded presentation-only HTML; legacy string values remain literal. */
export interface ChoiceHtmlPresentation{readonly html:string}
export interface ChoiceGroupTemplateContext{readonly group:ChoiceGroupValue;readonly label:string;readonly kind:'group'|'fixed'}
export type ChoiceGroupTemplate=ChoiceContent|ChoiceHtmlPresentation|((group:ChoiceGroupValue,context:ChoiceGroupTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation);
function choiceHtmlMarkup(value:unknown):string{
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Reflect.ownKeys(value).length!==1)throw TypeError('Invalid explicit choice HTML presentation');
 const d=Object.getOwnPropertyDescriptor(value,'html');if(!d||!d.enumerable||!('value' in d)||typeof d.value!=='string')throw TypeError('Invalid explicit choice HTML presentation');return d.value
}
function choicePresentationContent(value:ChoiceContent|ChoiceHtmlPresentation,data:unknown,context:unknown):ChoiceContent{return typeof value==='string'||value instanceof Node?value:safeHtmlTemplate(choiceHtmlMarkup(value))(data,context)}
export type ChoiceAdornmentIcon=InputAdornmentIconName;
export interface ChoiceAdornment extends InputAdornment {text?:InputAdornment['text'];icon?:InputAdornment['icon'];template?:InputAdornment['template'];separator?:InputAdornment['separator'];render?:InputAdornment['render']}
function decorativeChoiceClone(value:Node):Node{const clone=value.cloneNode(true);const selector='input,select,textarea,button,fieldset,object,output';const controls:Element[]=[];if(clone instanceof Element&&clone.matches(selector))controls.push(clone);if(clone instanceof Element||clone instanceof DocumentFragment)controls.push(...clone.querySelectorAll(selector));for(const control of controls){control.removeAttribute('name');control.removeAttribute('form');if('disabled'in control)(control as HTMLInputElement).disabled=true}return clone}
export type ChoiceOptionLabel=string|object;
export interface ChoiceOptionLabelContext {
 readonly label:string;
 /** Real empty selection is always null. */
 readonly value:null;
 /** Configured mapped value, display only; may equal a business ID. */
 readonly modelValue:ChoiceValue|null;
 readonly model:Readonly<Record<string,unknown>>|null;
}
export interface ChoiceOptionLabelTemplateContext extends ChoiceOptionLabelContext {readonly view:'option'|'value';readonly data:string|Readonly<Record<string,unknown>>}
export type ChoiceDataPresentation<C,D=ChoiceRawRecord>={readonly record:true;readonly html:string;readonly render?:never}|{readonly record:true;readonly render:(data:D,context:C)=>ChoiceContent|ChoiceHtmlPresentation;readonly html?:never};
export type ChoiceOptionLabelTemplate=ChoiceContent|ChoiceHtmlPresentation|ChoiceDataPresentation<ChoiceOptionLabelTemplateContext,string|Readonly<Record<string,unknown>>>|((context:ChoiceOptionLabelTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation);
export interface ChoiceValueTemplateContext {
 readonly kind:'item'|'optionLabel'|'unresolved';
 /** Real committed ID; null for the empty option. */
 readonly value:ChoiceValue|null;
 readonly model:object|null;
 /** Actual detached data item or primitive when available, not unresolved. */readonly data:ChoiceRawRecord|undefined;
}
export type ChoiceValueTemplate=ChoiceContent|ChoiceHtmlPresentation|ChoiceDataPresentation<ChoiceValueTemplateContext>|((item:Choice,context:ChoiceValueTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation);
export interface ChoicePresentationOptions {
 dataTextField?:string;dataValueField?:string;
 optionLabel?:ChoiceOptionLabel;optionLabelTemplate?:ChoiceOptionLabelTemplate;valueTemplate?:ChoiceValueTemplate;
}
export type ChoiceBindingValue=ChoiceValue|ChoiceValue[]|Choice|Choice[]|null|undefined;
/** Explicit native record projection. Raw objects require retained, verified source records. */
export type ChoiceRecordBindingValue=ChoiceValue|ChoiceValue[]|object|object[]|null|undefined;
// Structural comparison of detached structured-clone records; typed primitives, Dates,
// arrays and own properties remain distinct, including cyclic graphs. Unusual
// non-plain structured-clone objects conservatively report a refresh.
function equalChoiceBinding(a:unknown,b:unknown,seen=new WeakMap<object,object>(),reverse=new WeakMap<object,object>()):boolean{
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
 if(a instanceof Date&&b instanceof Date)return Object.is(a.getTime(),b.getTime());
 if(a instanceof RegExp&&b instanceof RegExp)return a.source===b.source&&a.flags===b.flags;
 const prior=seen.get(a),other=reverse.get(b);if(prior||other)return prior===b&&other===a;
 seen.set(a,b);reverse.set(b,a);
 if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length)return false}
 else if(Object.getPrototypeOf(a)!==Object.prototype&&Object.getPrototypeOf(a)!==null)return false;
 const keys=Object.keys(a),right=Object.keys(b);if(keys.length!==right.length)return false;
 return keys.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&equalChoiceBinding((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k],seen,reverse))
}
export interface ChoiceSelectingEvent {
 /** Actual current DOM option; synthetic null label is also a native option. */
 readonly item:HTMLElement;
 /** Detached projected data, or null when activating the DropDownList option label. */
 readonly dataItem:Choice|null;
 readonly sender:ChoiceWidget<any>;
 readonly defaultPrevented:boolean;
 preventDefault():void;
}
/** Completed binding of the verified native list, not a selection or loading notification. */
export interface ChoiceDataBoundEvent {
 readonly sender:ChoiceWidget<any>;
 readonly items:readonly Readonly<Choice>[];
 readonly source:'local'|'lookup'|'page'|'range';
 readonly term:string;
 readonly offset:number;
 readonly total:number;
 readonly range:Readonly<ChoiceRangeState>|null;
}
/** Preserve legacy reload by default; opt in to Kendo-style visual refresh. */
export type ChoiceRefreshMode='reload'|'repaint';
/** Override the instance refresh mode for this invocation. No implicit read when false. */
export interface ChoiceRefreshOptions{read?:boolean}
/** Explicit safe markup for native choice presentation slots; existing template strings stay literal. */
export interface ChoiceHtmlTemplates {
 template?:string;itemTemplate?:string;tagTemplate?:string;headerTemplate?:string;
 footerTemplate?:string;groupTemplate?:string;fixedGroupTemplate?:string;noDataTemplate?:string;
 optionLabelTemplate?:string;valueTemplate?:string;
}
const choiceRecordRenderers=new WeakSet<Function>();
function hasChoiceRecordPresentation(value:unknown){return !!value&&typeof value==='object'&&Object.hasOwn(value,'record')}
function compileChoiceSummary(value:ChoiceTagSummaryTemplate):(data:ChoiceTagSummaryContext)=>ChoiceContent{
 if(typeof value==='function')return data=>choicePresentationContent(value(data),data,data);
 if(typeof value==='string'){if(value.length>32768)throw RangeError('Choice summary text exceeds bounds');return()=>value}
 if(value instanceof Node){const copy=cloneChoicePresentation(value);return()=>copy.cloneNode(true)}
 const compiled=safeHtmlTemplate(choiceHtmlMarkup(value));cloneChoicePresentation(compiled());return data=>compiled(data,data)
}
function renderChoiceDataPresentation<C,D>(value:ChoiceContent|ChoiceHtmlPresentation|ChoiceDataPresentation<C,D>,data:D|undefined,context:C,fallback:string):ChoiceContent{
 if(typeof value==='string'||value instanceof Node)return value;
 if(hasChoiceRecordPresentation(value)){const raw=value as ChoiceDataPresentation<C,D>;if(data===undefined)return fallback;return raw.render?choicePresentationContent(raw.render(data,context),data,context):safeHtmlTemplate(raw.html!)(data,context)}
 return choicePresentationContent(value as ChoiceHtmlPresentation,data,context)
}
function compileChoiceItemPresentation(value:ChoiceItemPresentationTemplate):{render:(item:Choice,context:ChoiceItemTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation;record:boolean}{
 if(typeof value==='function')return {render:value,record:false};
 if(typeof value==='string'){if(value.length>32768)throw RangeError('Choice presentation text exceeds bounds');return {render:()=>value,record:false}}
 if(value instanceof Node){const snapshot=cloneChoicePresentation(value);return {render:()=>snapshot.cloneNode(true),record:false}}
 if(value&&typeof value==='object'&&Object.hasOwn(value,'record')){
  if(Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Reflect.ownKeys(value).length!==2)throw TypeError('Invalid raw choice presentation');
  const mode=Object.getOwnPropertyDescriptor(value,'record'),html=Object.getOwnPropertyDescriptor(value,'html'),render=Object.getOwnPropertyDescriptor(value,'render');
  if(!mode||!mode.enumerable||!('value' in mode)||mode.value!==true||!!html===!!render)throw TypeError('Invalid raw choice presentation');
  let factory:(data:ChoiceRawRecord,context:ChoiceItemTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation;
  if(html){if(!html.enumerable||!('value' in html)||typeof html.value!=='string')throw TypeError('Invalid raw choice HTML');const compiled=safeHtmlTemplate(html.value);factory=(data,context)=>compiled(data,context)}
  else{if(!render?.enumerable||!('value' in render)||typeof render.value!=='function')throw TypeError('Invalid raw choice renderer');const callback=render.value as (data:ChoiceRawRecord,context:ChoiceItemTemplateContext)=>ChoiceContent|ChoiceHtmlPresentation;factory=(data,context)=>{const result=callback(data,context);return result instanceof Node?cloneChoicePresentation(result):choicePresentationContent(result,data,context)}}
  const callback=(item:Choice,context:ChoiceItemTemplateContext)=>context.data===undefined?item.label:factory(context.data,context);choiceRecordRenderers.add(callback);return {render:callback,record:true}
 }
 const compiled=safeHtmlTemplate(choiceHtmlMarkup(value));return {render:(item,context)=>compiled(item,context),record:false}
}
function compileChoiceHtmlTemplates<T extends {htmlTemplates?:ChoiceHtmlTemplates;headerTemplate?:ChoiceHeaderTemplate;groupTemplate?:ChoiceGroupTemplate;fixedGroupTemplate?:ChoiceGroupTemplate;template?:ChoiceItemPresentationTemplate;itemTemplate?:ChoiceItemPresentationTemplate;tagTemplate?:ChoiceTagPresentationTemplate;retainRecords?:boolean}>(opts:T,mode:ChoiceMode):T{
 for(const key of ['template','itemTemplate','tagTemplate'] as const){const value=opts[key];if(value===undefined)continue;if(key==='tagTemplate'&&mode!=='multi')throw TypeError('Tag template is MultiSelect only');const compiled=compileChoiceItemPresentation(value as ChoiceItemPresentationTemplate);if(compiled.record&&opts.retainRecords===false)throw TypeError('Raw choice presentation requires retainRecords');opts={...opts,[key]:compiled.render,...(compiled.record?{retainRecords:true}:{})}}
 for(const key of ['groupTemplate','fixedGroupTemplate'] as const){const value=opts[key];if(value!==undefined&&typeof value==='object'&&!(value instanceof Node)){const render=safeHtmlTemplate(choiceHtmlMarkup(value));if(opts.htmlTemplates&&Object.hasOwn(opts.htmlTemplates,key))throw TypeError('Conflicting choice template slot');opts={...opts,[key]:(group:ChoiceGroupValue,context:ChoiceGroupTemplateContext)=>render(group,context)}}}
 const header=opts.headerTemplate;
 if(header!==undefined&&typeof header==='object'&&!(header instanceof Node)){
  if(!header||![Object.prototype,null].includes(Object.getPrototypeOf(header))||Reflect.ownKeys(header).length!==1)throw TypeError('Invalid static choice header');
  const d=Object.getOwnPropertyDescriptor(header,'html');if(!d||!('value' in d)||typeof d.value!=='string')throw TypeError('Invalid static choice header HTML');
  if(opts.htmlTemplates&&Object.hasOwn(opts.htmlTemplates,'headerTemplate'))throw TypeError('Conflicting choice template slot');
  const render=safeHtmlTemplate(d.value);opts={...opts,headerTemplate:()=>render()}
 }
 if(opts.htmlTemplates===undefined)return opts;
 const value=opts.htmlTemplates;
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Invalid choice HTML templates');
 const keys=['template','itemTemplate','tagTemplate','headerTemplate','footerTemplate','groupTemplate','fixedGroupTemplate','noDataTemplate','optionLabelTemplate','valueTemplate'];
 const next={...opts} as T & Record<string,unknown>;
 for(const key of Reflect.ownKeys(value)){
  const d=Object.getOwnPropertyDescriptor(value,key);
  if(typeof key!=='string'||!keys.includes(key)||!d||!('value' in d)||d.value!==undefined&&typeof d.value!=='string')throw TypeError('Invalid choice HTML template slot');
  if(d.value===undefined)continue;
  if(key==='tagTemplate'&&mode!=='multi'||(key==='optionLabelTemplate'||key==='valueTemplate')&&mode!=='dropdown')throw TypeError('Choice HTML template slot does not belong to this widget');
  if(next[key]!==undefined)throw TypeError('Conflicting choice template slot');
  Object.defineProperty(next,key,{value:safeHtmlTemplate(d.value),enumerable:true,writable:true,configurable:true})
 }
 delete next.htmlTemplates;return next
}
export interface ChoiceOptions extends ChoiceSourceOptions,PopupWidgetOptions,InputFieldOptions{htmlTemplates?:ChoiceHtmlTemplates;/** Opt-in reuse of verified first unfiltered binding when opening. */openMode?:'refresh'|'reuse';refreshMode?:ChoiceRefreshMode;autoWidth?:boolean;valuePrimitive?:boolean;groupTemplate?:ChoiceGroupTemplate;fixedGroupTemplate?:ChoiceGroupTemplate;prefixOptions?:ChoiceAdornment;suffixOptions?:ChoiceAdornment;enforceMinLength?:boolean;filterTitle?:string;highlightFirst?:boolean;suggest?:boolean;/** Historical preview or immediate committed native prefix suggestion. */suggestMode?:'preview'|'commit';onKeyDown?:(event:KeyboardEvent)=>boolean|void;cascadeFrom?:ChoiceWidget<any>;cascadeFromField?:string;cascadeFromParentField?:string;cascadeOnCustomValue?:boolean;onCascade?:(event:ChoiceCascadeEvent)=>void;autoBind?:boolean;clearButton?:boolean;downArrow?:boolean;messages?:ChoiceMessages;headerTemplate?:ChoiceHeaderTemplate;footerTemplate?:ChoiceFooterTemplate;noDataTemplate?:ChoiceTemplate;template?:ChoiceItemPresentationTemplate;itemTemplate?:ChoiceItemPresentationTemplate;virtual?:boolean|ChoiceVirtualConfiguration;/** Maximum suggestion list height in pixels, 80–640, viewport capped. */height?:number;/** Alias for debounceMs; explicit values must agree. */delay?:number;debounceMs?:number;/** Enabled by default; inverse of disabled. */enable?:boolean;minLength?:number;filter?:ChoiceFilter;/** Opt in to prefix navigation without filtering or replacing the list. */unfilteredSearch?:'loaded'|'prefix';ignoreCase?:boolean;onFiltering?:(query:ChoiceQuery)=>boolean|void;onOpening?:(event:WidgetOpeningEvent<ChoiceWidget<any>>)=>boolean|void;onClosing?:(event:WidgetClosingEvent<ChoiceWidget<any>>)=>boolean|void;onOpen?:()=>void;onClose?:()=>void;onSelect?:(item:Choice)=>boolean|void;/** Before a user activates a native data option or the null label. */onSelecting?:(event:ChoiceSelectingEvent)=>boolean|void;onDataBound?:(this:ChoiceWidget<any>,items:readonly Choice[],event:ChoiceDataBoundEvent)=>void;onError?:(error:Error)=>void;}
export type ChoiceChangeSource='selection'|'deselection'|'clear'|'bulk'|'input'|'programmatic'|'cascade';
/** A committed change, distinct from filtering, suggestion, data binding and cascade metadata. */
export interface ChoiceChangeEvent<V extends ChoiceState=ChoiceState> extends WidgetValueChangeEvent<ChoiceWidget<V>,Readonly<V>,ChoiceChangeSource>{
 readonly sender:ChoiceWidget<V>;
 readonly source:ChoiceChangeSource;
 readonly previous:Readonly<V>;
 readonly value:Readonly<V>;
 /** Selected typed data identity for ComboBox, distinct from displayed text. */
 readonly previousDataValue?:ChoiceValue;
 readonly dataValue?:ChoiceValue;
 readonly previousText?:string;
 readonly text?:string;
}
export type ChoiceFilterPlacement='inline'|'popup';
export interface DropDownListOptions extends ChoiceOptions{/** Empty placeholder is selectable only in a verified nonempty view. */optionLabelMode?:'always'|'whenData';/** Opt in to zero-based dropdown positions including option label and default first item. */indexMode?:'data'|'dropdown';/** Verify an explicit initial ID before committing; await whenInitialSelection(). */verifyInitialValue?:boolean;filterPlacement?:ChoiceFilterPlacement;/** Kendo-style committed event; includes dependent reset caused by parent update. */change?:(this:ChoiceWidget<ChoiceValue|null>,event:ChoiceChangeEvent<ChoiceValue|null>)=>void;index?:number;text?:string;optionLabel?:ChoiceOptionLabel;optionLabelTemplate?:ChoiceOptionLabelTemplate;valueTemplate?:ChoiceValueTemplate;value?:ChoiceValue|null;onChange?:(this:ChoiceWidget<ChoiceValue|null>,value:ChoiceValue|null,event:ChoiceChangeEvent<ChoiceValue|null>)=>void}
/** Post-commit legacy callback; affected IDs are detached. */
export interface ChoiceBulkEvent{selected:boolean;ids:ChoiceValue[];loadedCount:number}
/** Cancellable user activation of the MultiSelect bulk header, before default selection. */
export interface ChoiceSelectAllChangeEvent{
 readonly sender:ChoiceWidget<ChoiceValue[]>;
 readonly checked:boolean;
 readonly defaultPrevented:boolean;
 readonly scope:'loaded'|'source';
 readonly loadedCount:number;
 readonly selectedCount:number;
 readonly defaultAvailable:boolean;
 preventDefault():void
}
export interface MultiSelectOptions extends ChoiceOptions{summarizeAfter?:number|null;tagMode?:'single'|'multiple';checkboxes?:boolean;selectAll?:boolean;/** Complete local source scope includes filtered-out items. */selectAllScope?:'loaded'|'source';selectAllChange?:(this:ChoiceWidget<ChoiceValue[]>,event:ChoiceSelectAllChangeEvent)=>boolean|void;onSelectAllChange?:(event:ChoiceBulkEvent)=>void;autoClose?:boolean;tagTemplate?:ChoiceTagPresentationTemplate;onDeselect?:(item:Choice)=>boolean|void;value?:readonly (ChoiceValue|object)[];onChange?:(this:ChoiceWidget<ChoiceValue[]>,value:ChoiceValue[],event:ChoiceChangeEvent<ChoiceValue[]>)=>void;maxSelected?:number;maxSelectedItems?:number|null}
export interface TextChoiceOptions extends ChoiceOptions{value?:string;onChange?:(this:ChoiceWidget<string>,value:string,event:ChoiceChangeEvent<string>)=>void}
export interface AutoCompleteOptions extends TextChoiceOptions{separator?:string|readonly string[]}
export interface ComboBoxOptions extends TextChoiceOptions{valueMode?:'text';/** Kendo-style committed event; includes dependent reset caused by parent update. */change?:(this:ChoiceWidget<string>,event:ChoiceChangeEvent<string>)=>void;index?:number;text?:string;syncValueAndText?:boolean}
/** Opt-in ComboBox whose value is a verified typed field ID, or explicit custom value. */
export interface ComboBoxFieldOptions extends ChoiceOptions{
 valueMode:'field';value?:ChoiceValue|null;index?:number;text?:string;syncValueAndText?:boolean;verifyInitialValue?:boolean;
 /** Hidden native form field; omit null/pending or an uncommitted draft. */
 name?:string;
 change?:(this:ChoiceWidget<ChoiceValue|null>,event:ChoiceChangeEvent<ChoiceValue|null>)=>void;
 onChange?:(this:ChoiceWidget<ChoiceValue|null>,value:ChoiceValue|null,event:ChoiceChangeEvent<ChoiceValue|null>)=>void;
}
export interface ComboBoxFieldState{
 readonly kind:'empty'|'selected'|'custom'|'pending';
 readonly value:ChoiceValue|null;
 readonly text:string;
 readonly dataValue?:ChoiceValue;
 readonly pendingValue?:ChoiceValue;
}

export type ChoiceMode='dropdown'|'multi'|'autocomplete'|'combo';
const verifiedChoiceRecords=new WeakMap<Choice,object>();
const verifiedChoiceProof=new WeakMap<Choice,{source:DataSource<any>;revision?:string}>();
const choiceMapperProjection=new WeakMap<ChoicePageOptions['read'],(raw:object,query:ChoiceQuery)=>Choice>();
function validatedChoices(items:readonly Choice[]):Choice[]{
 if(!Array.isArray(items))throw new TypeError('Expected choice array');
 const seen=new Set<ChoiceValue>(),result:Choice[]=[];
 for(const item of items){if(!item||typeof item.label!=='string'||!(typeof item.value==='string'||typeof item.value==='number'&&Number.isFinite(item.value))||seen.has(item.value)||item.disabled!==undefined&&typeof item.disabled!=='boolean'||item.group!==undefined&&item.group!==null&&typeof item.group!=='string'&&!(typeof item.group==='number'&&Number.isFinite(item.group)))throw new TypeError('Invalid or duplicate choice');seen.add(item.value);const copy:Choice={value:item.value,label:item.label,...(item.disabled!==undefined?{disabled:item.disabled}:{}),...(item.group!==undefined?{group:item.group}:{})};const record=verifiedChoiceRecords.get(item);if(record!==undefined)verifiedChoiceRecords.set(copy,record);const proof=verifiedChoiceProof.get(item);if(proof)verifiedChoiceProof.set(copy,proof);result.push(copy)}
 return result
}
/** Stable first-seen group buckets; metadata remains associated with the original typed ID. */
function groupedChoices(items:Choice[]):Choice[]{if(!items.some(x=>x.group!==undefined))return items;const groups=new Map<ChoiceGroupValue|undefined,Choice[]>();for(const item of items){let group=groups.get(item.group);if(!group){group=[];groups.set(item.group,group)}group.push(item)}return [...groups.values()].flat()}
/** Map arbitrary native records to bounded choice values; paths are own properties only. */
export function mapChoices(records:readonly object[],textField:string,valueField:string,disabledField?:string,groupField?:string):Choice[]{
 if(!Array.isArray(records))throw Error('Expected choice records');
 for(const f of [textField,valueField,...(disabledField===undefined?[]:[disabledField]),...(groupField===undefined?[]:[groupField])])if(typeof f!=='string'||!f||f.split('.').some(p=>!p||['__proto__','constructor','prototype'].includes(p)))throw Error('Unsafe choice field');
 return validatedChoices(records.map(r=>({value:getField(r,valueField) as ChoiceValue,label:getField(r,textField) as string,disabled:disabledField===undefined?undefined:getField(r,disabledField) as boolean|undefined,group:groupField===undefined?undefined:getField(r,groupField) as ChoiceGroupValue|undefined})));
}
/**
 * Materialize local rows, or build an independent bounded remote projection.
 * The remote filter/sort scope is captured at binding, never changes the shared Grid.
 */
/** Snapshot explicit direct virtual configuration without invoking accessors. */
function snapshotVirtualConfiguration(raw:boolean|ChoiceVirtualConfiguration|undefined):boolean|Readonly<ChoiceVirtualConfiguration>|undefined{
 if(raw===undefined||typeof raw==='boolean')return raw;
 if(!raw||typeof raw!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(raw)))throw TypeError('Invalid choice virtual configuration');
 const out:ChoiceVirtualConfiguration={};for(const key of Reflect.ownKeys(raw)){const d=Object.getOwnPropertyDescriptor(raw,key)!;
  if(typeof key!=='string'||!['range','itemHeight','maxHeight','overscan','maxPages','maxInFlight','maxRows','requestTimeout','mapValueTo','valueMapper'].includes(key)||!d.enumerable||!('value'in d))throw TypeError('Invalid choice virtual member');Object.defineProperty(out,key,{value:d.value,enumerable:true})
 }
 if(out.range!==undefined&&typeof out.range!=='boolean')throw TypeError('Invalid choice virtual range');
 if(out.valueMapper!==undefined&&typeof out.valueMapper!=='function'||out.mapValueTo!==undefined&&!['index','dataItem'].includes(out.mapValueTo)||(out.valueMapper||out.mapValueTo!==undefined)&&out.range===false)throw TypeError('Invalid direct virtual mapper');
 if(out.valueMapper||out.mapValueTo!==undefined){const descriptor=Object.getOwnPropertyDescriptor(out,'range');if(descriptor&&descriptor.value===undefined)throw TypeError('Invalid explicit range');return Object.freeze({...out,range:true})}

 if(!out.range&&['maxPages','maxInFlight','maxRows','requestTimeout'].some(k=>Object.hasOwn(out,k)))throw TypeError('Remote range limits require virtual.range:true');
 return Object.freeze(out)
}
/** App-owned mapper data is detached, bounded, and never a live source model. */
function snapshotVirtualItem(raw:unknown):ChoiceRawRecord{
 let nodes=0,units=0;const seen=new Set<object>();const clone=(value:unknown,depth:number):unknown=>{
  if(++nodes>4096||depth>16)throw RangeError('Mapped dataItem exceeds bounds');
  if(value===null||value===undefined||typeof value==='boolean')return value;
  if(typeof value==='string'){units+=value.length;if(units>65536)throw RangeError('Mapped dataItem exceeds text bound');return value}
  if(typeof value==='number'&&Number.isFinite(value))return value;
  if(value instanceof Date&&Object.getPrototypeOf(value)===Date.prototype&&Reflect.ownKeys(value).length===0&&Number.isFinite(Date.prototype.getTime.call(value)))return new Date(Date.prototype.getTime.call(value));
  if(!value||typeof value!=='object'||seen.has(value))throw TypeError('Invalid mapped dataItem value');seen.add(value);
  if(Array.isArray(value)){if(Object.getPrototypeOf(value)!==Array.prototype||value.length>2048||Reflect.ownKeys(value).length!==value.length+1)throw TypeError('Invalid mapped dataItem array');const out=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!('value'in d)||!d.enumerable)throw TypeError('Invalid mapped dataItem array member');out.push(clone(d.value,depth+1))}seen.delete(value);return out}
  if(![Object.prototype,null].includes(Object.getPrototypeOf(value))||Reflect.ownKeys(value).length>256)throw TypeError('Invalid mapped dataItem record');
  const out:Record<string,unknown>={};for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key)!;if(typeof key!=='string'||!key||['__proto__','constructor','prototype'].includes(key)||!('value'in d)||!d.enumerable)throw TypeError('Invalid mapped dataItem member');units+=key.length;if(units>65536)throw RangeError('Mapped dataItem exceeds text bound');Object.defineProperty(out,key,{value:clone(d.value,depth+1),enumerable:true,writable:true,configurable:true})}
  seen.delete(value);return out
 };
 const value=clone(raw,0);if(typeof value!=='string'&&typeof value!=='number'&&(!value||typeof value!=='object'||Array.isArray(value)||value instanceof Date))throw TypeError('Invalid mapped dataItem');return value as ChoiceRawRecord
}
function directDataItemResult(raw:unknown,revision:string):ChoiceRawRecord|null{
 if(!raw||typeof raw!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(raw))||Reflect.ownKeys(raw).length!==2)throw Error('Invalid direct virtual dataItem result');
 const i=Object.getOwnPropertyDescriptor(raw,'item'),r=Object.getOwnPropertyDescriptor(raw,'revision');if(!i||!r||!('value'in i)||!('value'in r)||r.value!==revision)throw Error('Invalid direct virtual dataItem revision or result');
 return i.value===null?null:snapshotVirtualItem(i.value)
}
function directIndexResult(raw:unknown,revision:string,total:number):ChoiceLocateResult{
 if(!raw||typeof raw!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(raw))||Reflect.ownKeys(raw).length!==2)throw Error('Invalid direct virtual mapper result');
 const i=Object.getOwnPropertyDescriptor(raw,'index'),r=Object.getOwnPropertyDescriptor(raw,'revision');if(!i||!r||!('value'in i)||!('value'in r)||r.value!==revision||i.value!==null&&(!Number.isSafeInteger(i.value)||i.value<0||i.value>=total))throw Error('Invalid direct virtual mapper index or revision');
 return {index:i.value,revision}
}
function applyVirtualRange(opts:ChoiceSourceOptions,virtual:boolean|Readonly<ChoiceVirtualConfiguration>|undefined):ChoiceSourceOptions{
 if(!virtual||typeof virtual==='boolean'||!virtual.range)return opts;
 if(opts.read)throw TypeError('Logical virtual range requires a paged provider or remote DataSource');
 const {range,mapValueTo,valueMapper,...geometry}=virtual;
 const merge=(scroll:boolean|ChoiceRangeOptions|undefined)=>{if(scroll===false)throw TypeError('Conflicting virtual range configuration');const existing:ChoiceRangeOptions={};if(typeof scroll==='object'){if(!scroll||![Object.prototype,null].includes(Object.getPrototypeOf(scroll)))throw TypeError('Invalid remote range configuration');for(const key of Reflect.ownKeys(scroll)){const d=Object.getOwnPropertyDescriptor(scroll,key)!;if(typeof key!=='string'||!['itemHeight','maxHeight','overscan','maxPages','maxInFlight','maxRows','requestTimeout'].includes(key)||!d.enumerable||!('value'in d))throw TypeError('Invalid remote range member');Object.defineProperty(existing,key,{value:d.value,enumerable:true})}}
 for(const [key,value] of Object.entries(geometry))if(value!==undefined&&Object.hasOwn(existing,key)&&existing[key as keyof ChoiceRangeOptions]!==undefined&&existing[key as keyof ChoiceRangeOptions]!==value)throw TypeError('Conflicting virtual range option '+key);return {...geometry,...existing}};
 if(opts.paged){if(valueMapper&&opts.paged.locateValue)throw TypeError('Conflicting direct and paged value mapper');return {...opts,paged:{...opts.paged,scroll:merge(opts.paged.scroll)}}};
 if(opts.dataSource instanceof DataSource&&opts.dataSource.remote){if(valueMapper&&opts.dataSourcePaging?.locateValue)throw TypeError('Conflicting direct and DataSource value mapper');return {...opts,dataSourcePaging:{...opts.dataSourcePaging,scroll:merge(opts.dataSourcePaging?.scroll)}}};
 return opts
}
function normalizeChoiceSource(opts:ChoiceSourceOptions):ChoiceSourceOptions{
 const ds=opts.dataSource;
 if(!(ds instanceof DataSource)){if(opts.dataSourcePaging!==undefined)throw Error('dataSourcePaging requires a remote DataSource');return opts}
 if(opts.items!==undefined||opts.read!==undefined||opts.paged!==undefined)throw Error('Native DataSource cannot be combined with items/read/paged');
 const probe=ds.subscribe(()=>{});probe();
 const base=ds.query,groupField=opts.dataGroupField??(base.group.length===1?base.group[0].field:undefined);if(!ds.remote){if(opts.dataSourcePaging!==undefined)throw Error('Local DataSource uses local options');return {...opts,dataGroupField:groupField,dataSource:ds.rows}}
 const textField=opts.dataTextField??'label',valueField=opts.dataValueField??'value',disabledField=opts.dataDisabledField;
 mapChoices([],textField,valueField,disabledField,groupField);
 const paging=opts.dataSourcePaging??{}, baseSort=groupField?[{field:groupField,dir:base.group.find(g=>g.field===groupField)?.dir??'asc' as const},...base.sort.filter(s=>s.field!==groupField)]:base.sort,sort=baseSort.some(s=>s.field===valueField)?baseSort:[...baseSort,{field:valueField,dir:'asc' as const}];
 const eq=(field:string,value:ChoiceValue):Filter<any>=>({field,operator:'eq',value,ignoreCase:false,strictType:true});
 const scoped=(filters:Filter<any>[],cascade?:ChoiceCascadeFilter):Filter<any>|null=>{const all=[...(base.filter?[base.filter]:[]),...(cascade?[eq(cascade.field,cascade.value)]:[]),...filters];return all.length?{logic:'and',filters:all}:null};
 const query=(filter:Filter<any>|null,offset:number,take:number):Query<any>=>({offset,take,filter,sort,group:[],aggregate:[]});
 const project=(rows:object[],filter:Filter<any>|null,revision?:string)=>{if(rows.some(row=>!matches(row,filter,ds.accentFoldingFiltering)))throw Error('DataSource returned choices outside requested scope');const items=mapChoices(rows,textField,valueField,disabledField,groupField);if(opts.retainRecords===true)for(let i=0;i<items.length;i++){verifiedChoiceRecords.set(items[i],structuredClone(rows[i]));verifiedChoiceProof.set(items[i],{source:ds,revision})}return items};
 const paged:ChoicePageOptions={...paging,read:async(q,signal)=>{
  const filter=scoped(q.term?[{field:textField,operator:q.filter,value:q.term,ignoreCase:q.ignoreCase,strictType:true}]:[],q.cascade);
  const r=await ds.readQuery(query(filter,q.offset,q.take),signal);return {items:project(r.data,filter,r.revision),total:r.total,revision:r.revision};
 },resolveValues:async(ids,signal,cascade)=>{
  if(!ids.length)return [];if(ids.length>200)throw Error('Choice resolution max 200');
  const filter=scoped([{logic:'or',filters:ids.map(id=>eq(valueField,id))}],cascade);
  const r=await ds.readQuery(query(filter,0,ids.length),signal);if(r.total>ids.length)throw Error('Non-unique choice identities');return project(r.data,filter,r.revision);
 }};
 choiceMapperProjection.set(paged.read,(raw,q)=>{const filter=scoped([],q.cascade);if(!matches(raw,filter,ds.accentFoldingFiltering))throw Error('Mapped dataItem outside native DataSource scope');return mapChoices([raw],textField,valueField,disabledField,groupField)[0]});
 return {...opts,dataGroupField:groupField,dataSource:undefined,dataSourcePaging:undefined,paged};
}
function primitiveChoiceSource(value:unknown):value is readonly ChoiceValue[]{if(!Array.isArray(value)||!value.length)return false;for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!('value'in d)||!(typeof d.value==='string'||typeof d.value==='number'&&Number.isFinite(d.value)))return false}return true}
function sourceChoices(opts:ChoiceSourceOptions){if(!opts||typeof opts!=='object'||Array.isArray(opts))throw Error('Invalid choice source');if(opts.items!==undefined&&opts.dataSource!==undefined)throw Error('Provide items or dataSource, not both');if(opts.read&&opts.paged)throw Error('Provide read or paged, not both');if(opts.read!==undefined&&typeof opts.read!=='function')throw Error('Invalid choice read');if(opts.paged&&(typeof opts.paged.read!=='function'||opts.paged.resolveValues!==undefined&&typeof opts.paged.resolveValues!=='function'||!Number.isSafeInteger(opts.paged.pageSize??50)||(opts.paged.pageSize??50)<1||(opts.paged.pageSize??50)>200))throw Error('Invalid paged choice provider');
 if(opts.dataGroupField!==undefined&&!safeChoicePath(opts.dataGroupField))throw Error('Unsafe choice group field');if(Array.isArray(opts.dataSource))for(let i=0;i<opts.dataSource.length;i++){const d=Object.getOwnPropertyDescriptor(opts.dataSource,String(i));if(!d||!('value'in d))throw Error('Choice source requires dense own data items')}const primitive=primitiveChoiceSource(opts.dataSource);if(primitive&&(opts.dataTextField!==undefined||opts.dataValueField!==undefined||opts.dataDisabledField!==undefined||opts.dataGroupField!==undefined))throw Error('Primitive Choice source does not accept record field mapping');const base=primitive?validatedChoices((opts.dataSource as readonly ChoiceValue[]).map(value=>({value,label:String(value)}))):opts.dataSource!==undefined?mapChoices(opts.dataSource as readonly object[],opts.dataTextField??'label',opts.dataValueField??'value',opts.dataDisabledField,opts.dataGroupField):validatedChoices(opts.items??[]);if(opts.paged){if(opts.paged.locatePrefix!==undefined&&typeof opts.paged.locatePrefix!=='function')throw Error('Invalid choice prefix locator');if(opts.paged.locateValue!==undefined&&(typeof opts.paged.locateValue!=='function'||!opts.paged.scroll)||opts.paged.autoLocate!==undefined&&typeof opts.paged.autoLocate!=='boolean')throw Error('Invalid choice value mapper config');if(base.length>200)throw Error('Paged choices seed max 200');rangeConfig(opts.paged)}return base}
const choiceScalar=(value:unknown):value is ChoiceValue=>typeof value==='string'&&value.length>0||typeof value==='number'&&Number.isFinite(value);
function safeChoicePath(path:unknown):path is string{return typeof path==='string'&&!!path&&!path.split('.').some(p=>!p||['__proto__','constructor','prototype'].includes(p))}
function choiceMetadata(opts:ChoiceSourceOptions,base:Choice[],cascadeField?:string){const records=new Map<ChoiceValue,object>(),positions=new Map<ChoiceValue,number>(),primitives=new Map<ChoiceValue,ChoiceValue>(),relations=new Map<ChoiceValue,ChoiceValue>();if(opts.retainRecords!==undefined&&typeof opts.retainRecords!=='boolean')throw Error('retainRecords must be boolean');if(cascadeField&&(!opts.read&&!opts.paged||base.length>0)&&!opts.dataSource)throw Error('Cascading local/seed choices require mapped dataSource records');if(primitiveChoiceSource(opts.dataSource)){if(cascadeField)throw Error('Primitive Choice source has no cascade record field');for(const value of opts.dataSource)primitives.set(value,value)}else if(opts.dataSource)for(let i=0;i<base.length;i++){const row=(opts.dataSource as readonly object[])[i],id=base[i].value;if(opts.retainRecords){records.set(id,structuredClone(row));positions.set(id,i)}if(cascadeField){const value=getField(row,cascadeField);if(typeof value==='string'||choiceScalar(value))relations.set(id,value)}}return {records,positions,primitives,relations}}
export function validateChoicePage(result:ChoicePageResult,query:ChoiceQuery):ChoicePageResult{if(!query||!Number.isSafeInteger(query.offset)||query.offset<0||!Number.isSafeInteger(query.take)||query.take<1||query.take>200||!result||!Number.isSafeInteger(result.total)||result.total<0||!Array.isArray(result.items)||result.items.length!==Math.min(query.take,Math.max(0,result.total-query.offset)))throw Error('Invalid choice page count');if(result.revision!==undefined&&(typeof result.revision!=='string'||!result.revision||result.revision.length>256))throw Error('Invalid choice revision');return {items:validatedChoices(result.items),total:result.total,...(result.revision!==undefined?{revision:result.revision}:{})}}
function matchesChoice(label:string,term:string,filter:ChoiceFilter,ignoreCase:boolean,locale?:string){return !term||filter==='none'||matchText(label,term,filter,ignoreCase,locale)}
export interface ChoiceRangeOptions extends ChoiceVirtualOptions{maxPages?:number;maxInFlight?:number;maxRows?:number;requestTimeout?:number}
export interface ChoiceRangeState{term:string;total:number|null;revision:string|null;first:number;end:number;cachedPages:number;inFlight:number;loading:boolean;settled:boolean;error:string|null;locating:boolean}
type RangeConfig=Required<ChoiceRangeOptions>;
function rangeConfig(options:ChoicePageOptions,height?:number):RangeConfig|undefined{if(!options.scroll)return undefined;const s=options.scroll===true?{}:options.scroll;const int=(value:number|undefined,fallback:number,min:number,max:number)=>{const n=value??fallback;if(!Number.isSafeInteger(n)||n<min||n>max)throw RangeError('Invalid remote choice scroll config');return n};const itemHeight=int(s.itemHeight,40,24,120),maxHeight=Math.min(int(s.maxHeight,height??280,80,640),height??Infinity),overscan=int(s.overscan,4,0,20),maxPages=int(s.maxPages,6,2,12),maxInFlight=int(s.maxInFlight,2,1,4),maxRows=int(s.maxRows,Math.floor(16000000/itemHeight),1,Math.floor(16000000/itemHeight)),requestTimeout=int(s.requestTimeout,15000,100,120000);
 if(Math.ceil((Math.ceil(maxHeight/itemHeight)+2*overscan+1)/(options.pageSize??50))+1>maxPages)throw Error('Remote choice page/cache too small for viewport');return {itemHeight,maxHeight,overscan,maxPages,maxInFlight,maxRows,requestTimeout}}
/** Range cache is keyed by an immutable search and a server revision. Never mixes revisions. */
class ChoiceRangeStore{
 total:number|null=null;revision:string|null=null;error:string|null=null;private pages=new Map<number,Choice[]>();private pending=new Map<number,AbortController>();private wanted=new Set<number>();private dead=false;private epoch=0;
 constructor(readonly query:ChoiceQuery,private provider:ChoicePageOptions['read'],readonly config:RangeConfig,private notify:()=>void){}
 get cachedPages(){return this.pages.size}
 get inFlight(){return this.pending.size}
 itemAt(index:number){return this.pages.get(Math.floor(index/this.query.take))?.[index%this.query.take]}
 choices(){return [...this.pages.values()].flat()}
 findIndex(predicate:(item:Choice)=>boolean){let found=-1;for(const [page,items] of this.pages)for(let i=0;i<items.length;i++)if(predicate(items[i])){if(found>=0)return -1;found=page*this.query.take+i}return found}
 /** Insert only an independently verified page from this exact revision. The widget moves its viewport afterwards; no arbitrary scroll/cache mutation on failed proof. */
 primePrefixPage(offset:number,result:ChoicePageResult){
  if(this.dead||this.error||this.total===null||!this.revision||result.revision!==this.revision||result.total!==this.total||offset%this.query.take!==0)throw Error('Unfiltered prefix range revision changed');
  const page=offset/this.query.take;if(this.pages.has(page))return false;
  const ids=new Set<ChoiceValue>();for(const [p,items] of this.pages)if(p!==page)for(const item of items)ids.add(item.value);if(result.items.some(item=>ids.has(item.value)))throw Error('Duplicate choice across prefix range pages');
  const pending=this.pending.get(page);if(pending){this.pending.delete(page);pending.abort()}this.pages.set(page,result.items);
  while(this.pages.size>this.config.maxPages){const victim=[...this.pages.keys()].find(k=>k!==page&&!this.wanted.has(k))??[...this.pages.keys()].find(k=>k!==page)!;this.pages.delete(victim)}return true
 }
 async start(){this.wanted=new Set([0]);await this.load(0)}
 ensure(first:number,end:number){if(this.dead||this.error||this.total===null||end<=first)return;const wanted=new Set<number>();for(let page=Math.floor(first/this.query.take);page<=Math.floor((end-1)/this.query.take);page++)wanted.add(page);if(wanted.size>this.config.maxPages){this.fail(Error('Remote choice viewport exceeds cache bound'));return}this.wanted=wanted;for(const [page,c] of this.pending)if(!wanted.has(page)){this.pending.delete(page);c.abort()}for(const page of wanted){const v=this.pages.get(page);if(v){this.pages.delete(page);this.pages.set(page,v)}}this.pump()}
 private pump(){if(this.dead||this.error||this.total===null)return;for(const page of this.wanted){if(this.pending.size>=this.config.maxInFlight)break;if(!this.pages.has(page)&&!this.pending.has(page))void this.load(page)}}
 private fail(error:unknown){if(this.dead)return;this.error=error instanceof Error?error.message:String(error);this.epoch++;for(const c of this.pending.values())c.abort();this.pending.clear();this.pages.clear();this.total=null;this.revision=null;this.wanted.clear();this.notify()}
 private async load(page:number){if(this.dead||this.error||this.pending.has(page))return;const ctl=new AbortController(),epoch=this.epoch;this.pending.set(page,ctl);const q:ChoiceQuery={...this.query,offset:page*this.query.take,...(this.revision?{revision:this.revision}:{})};const timer=setTimeout(()=>{if(!this.dead&&!ctl.signal.aborted&&this.epoch===epoch)this.fail(Error('Remote choice request timed out'))},this.config.requestTimeout);ctl.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});try{const raw=await new Promise<ChoicePageResult>((resolve,reject)=>{ctl.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});Promise.resolve().then(()=>{ctl.signal.throwIfAborted();return this.provider({...q,...(q.cascade?{cascade:{...q.cascade}}:{})},ctl.signal)}).then(resolve,reject)});const result=validateChoicePage(raw,q);if(this.dead||ctl.signal.aborted||epoch!==this.epoch)return;if(typeof result.revision!=='string'||!result.revision||result.revision.length>256)throw Error('Remote choice scroll requires revision');if(result.total>this.config.maxRows)throw Error('Remote choice logical height exceeds limit');if(this.revision!==null&&(result.revision!==this.revision||result.total!==this.total))throw Error('Remote choice revision or total changed; reload');const ids=new Set<ChoiceValue>();for(const [p,items] of this.pages)if(p!==page)for(const item of items)ids.add(item.value);if(result.items.some(item=>ids.has(item.value)))throw Error('Duplicate choice across cached pages');this.total=result.total;this.revision=result.revision;this.pages.set(page,result.items);while(this.pages.size>this.config.maxPages){const victim=[...this.pages.keys()].find(k=>!this.wanted.has(k))??this.pages.keys().next().value!;this.pages.delete(victim)}}catch(e){if(!this.dead&&!ctl.signal.aborted&&epoch===this.epoch)this.fail(e)}finally{clearTimeout(timer);if(!this.dead&&epoch===this.epoch&&!ctl.signal.aborted){if(this.pending.get(page)===ctl)this.pending.delete(page);this.notify();this.pump()}}}
 dispose(){this.dead=true;this.epoch++;for(const c of this.pending.values())c.abort();this.pending.clear();this.pages.clear();this.wanted.clear()}
}

type ChoiceState=ChoiceValue|null|ChoiceValue[];
interface InitialChoiceIndex {index:number;ctl:AbortController;selected:boolean;attempted?:boolean}
const INITIAL_LOOKUP_LIMIT=10000;
const INITIAL_LOOKUP_TIMEOUT=15000;
export class ChoiceWidget<V extends ChoiceState> implements ConfigurableValueWidget<V>{
 readonly element:HTMLElement;readonly input:HTMLInputElement;private initialVerifiedPending=false;private adornments?:InputAdornmentPair;private popupFilter?:HTMLInputElement;private popupFilterHost?:HTMLDivElement;private sourceAccentLocale?:string;private pop:Popup;private list:HTMLDivElement;private chips:HTMLDivElement;private trigger:HTMLButtonElement;private clearTrigger?:HTMLButtonElement;private bulk?:HTMLDivElement;private bulkButton?:HTMLButtonElement;private bulkSelecting=false;private completeBulkPage?:{items:Choice[];provider:ChoicePageOptions;revision?:string;scope:string};private base:Choice[];private visible:Choice[]=[];private known=new Map<ChoiceValue,Choice>();private initialMultiLabels=new Map<ChoiceValue,string>();private state:V;private index=-1;private disabled=false;private readOnly=false;private searched=false;private boundOnce=false;private header?:HTMLDivElement;private headerMounted=false;private footer?:HTMLDivElement;private footerContextKey='';private footerEpoch=0;private footerStatus:ChoiceFooterContext['status']='unbound';private readyOpenTerm?:string;private readyOpenOffset?:number;private ctl?:AbortController;private requestId=0;private delay:ReturnType<typeof debounce<[string]>>;private events=new AbortController();private composing=false;private loading=false;private failure=false;private virtual:Required<ChoiceVirtualOptions>|null=null;private virtualConfig?:boolean|Readonly<ChoiceVirtualConfiguration>;private directMapProof?:{source:ChoicePageOptions;value:ChoiceValue;revision:string;index:number};private directMappedPrimitive?:{source:ChoicePageOptions;id:ChoiceValue;raw:ChoiceValue;revision:string};private directItemProof?:{source:ChoicePageOptions;value:ChoiceValue;id:ChoiceValue;revision:string};private painting=false;private choicePaintEpoch=0;private repainting=false;private paintedScroll=-1;private pager:HTMLDivElement;private acceptedTerm='';private pageOffset=0;private pageTotal:number|null=null;private pageError:string|null=null;private resolver?:AbortController;private resolveEpoch=0;private resolutionTask?:Promise<void>;private resolutionAnchor?:ChoiceValue;private resolutionPending=false;private selectedArray?:readonly ChoiceValue[];private selectedIds?:Set<ChoiceValue>;private chipPage=0;private destroyed=false;private selecting=false;private opening=false;private prefixText='';private prefixAt=0;private prefixCtl?:AbortController;private prefixDelay?:ReturnType<typeof debounce<[string]>>;private bindingTask?:Promise<void>;private pageRevision?:string;private editingTerm=false;private range?:ChoiceRangeStore;private rangeFirst=0;private rangeEnd=0;private locateEpoch=0;private locateCtl?:AbortController;private locating=false;private userDisabled=false;private cascadeBlocked=false;private cascadeInitialized=false;private cascadeEpoch=0;private parentValue:ChoiceValue|null=null;private allBase:Choice[]=[];private records=new Map<ChoiceValue,object>();private recordPositions=new Map<ChoiceValue,number>();private recordPresentationRequired=false;private rawPrimitives=new Map<ChoiceValue,ChoiceValue>();private relations=new Map<ChoiceValue,ChoiceValue>();private valueListeners=new Set<(value:V,parentCommit:boolean)=>void>();private cascadeValueListeners=new Set<(value:V,parentCommit:boolean)=>void>();private valueCommitEpoch=0;private destroyListeners=new Set<()=>void>();private sourceUnsubscribe?:()=>void;private boundDataSource?:DataSource<any>;private ownedDataSource?:DataSource<any>;private parentUnsubscribe?:()=>void;private parentDestroyUnsubscribe?:()=>void;private initialIndexCtl?:AbortController;private initialIndexResult?:{index:number;id:ChoiceValue};private initialIndexTask:Promise<boolean>=Promise.resolve(false);private initialLabel?:{id:ChoiceValue;text:string};private selectedTextId?:ChoiceValue;private fieldText='';private fieldKind:ComboBoxFieldState['kind']='empty';private pendingFieldId?:ChoiceValue;private fieldInput?:HTMLInputElement;private bindingListeners=new Set<(value:ChoiceBindingValue)=>void>();private recordBindingListeners=new Map<(value:ChoiceRecordBindingValue)=>void,ChoiceRecordBindingValue>();private recordBindingEpoch=0;private bindingSignature:string|undefined;private fixedGroupHeader!:HTMLDivElement;private fixedGroupKey:ChoiceGroupValue|undefined;private renderedOptions:HTMLElement[]=[];private groupedRendering=false;private skipAdaptiveFocus=false;private summaryExpanded=false;private summaryTagRenderer?:((data:ChoiceTagSummaryContext)=>ChoiceContent);private renderingSummaryTag=false;private summaryMaxTotal:number|null=null;private valuePaintEpoch=0;private initialFieldPlaceholder?:string;private updatingFields=false;private optionLabelText?:string;private optionLabelContext?:ChoiceOptionLabelContext;private valueTemplateEpoch=0;private renderingValueTemplate=false;private optionLabelActive=false;private optionLabelRow?:HTMLElement;private valueDisplay?:HTMLElement;private control!:HTMLDivElement;private highlightPending=false;private separators:readonly string[]=[];private acceptedInput='';private acceptedCaret=0;private suggestPending?:string;private suggestion?:{term:string;text:string;start:number;end:number;caret:number};private locateTarget?:{store:ChoiceRangeStore;index:number;value:ChoiceValue;origin:number;finish:(success:boolean)=>void};
 constructor(host:Host,private mode:ChoiceMode,private opts:ChoiceOptions & {value?:V;change?:(this:ChoiceWidget<V>,event:ChoiceChangeEvent<V>)=>void;onChange?:(this:ChoiceWidget<V>,value:V,event:ChoiceChangeEvent<V>)=>void;maxSelected?:number;maxSelectedItems?:number|null;checkboxes?:boolean;selectAll?:boolean;/** Complete local source scope includes filtered-out items. */selectAllScope?:'loaded'|'source';selectAllChange?:(this:ChoiceWidget<ChoiceValue[]>,event:ChoiceSelectAllChangeEvent)=>boolean|void;onSelectAllChange?:(event:ChoiceBulkEvent)=>void;autoClose?:boolean;tagTemplate?:ChoiceTagPresentationTemplate;onDeselect?:(item:Choice)=>boolean|void;summarizeAfter?:number|null;tagMode?:'single'|'multiple';optionLabel?:ChoiceOptionLabel;optionLabelTemplate?:ChoiceOptionLabelTemplate;valueTemplate?:ChoiceValueTemplate;index?:number;text?:string;syncValueAndText?:boolean;valueMode?:'text'|'field';name?:string;separator?:string|readonly string[];filterPlacement?:ChoiceFilterPlacement;verifyInitialValue?:boolean;indexMode?:'data'|'dropdown';optionLabelMode?:'always'|'whenData'},initial:V,initialMultiLabels?:ReadonlyMap<ChoiceValue,string>){
  let created:DataSource<any>|undefined;
  try{if(opts.dataSource!==undefined&&!(opts.dataSource instanceof DataSource)&&!Array.isArray(opts.dataSource)){created=DataSource.create(opts.dataSource as DataSourceOptions<any>);this.ownedDataSource=created;opts={...opts,dataSource:created,...(created.remote?{dataSourcePaging:{...opts.dataSourcePaging,pageSize:opts.dataSourcePaging?.pageSize??Math.min(created.query.take,200)}}:{})}}
  const tag=opts.tagTemplate;
  if(tag&&typeof tag==='object'&&Object.hasOwn(tag,'single')){
   if(mode!=='multi'||opts.tagMode!=='single'||opts.retainRecords===false||opts.htmlTemplates&&Object.hasOwn(opts.htmlTemplates,'tagTemplate')||Array.isArray(tag)||![Object.prototype,null].includes(Object.getPrototypeOf(tag))||Reflect.ownKeys(tag).some(k=>k!=='single'&&k!=='multiple'))throw TypeError('Invalid single tag presentation');
   const single=Object.getOwnPropertyDescriptor(tag,'single'),multiple=Object.getOwnPropertyDescriptor(tag,'multiple');if(!single||!single.enumerable||!('value'in single)||single.value===undefined||multiple&&(!multiple.enumerable||!('value'in multiple)))throw TypeError('Invalid single tag presentation');
   this.summaryTagRenderer=compileChoiceSummary(single.value);opts={...opts,tagTemplate:multiple?.value,retainRecords:true}
  }
  const valueRaw=hasChoiceRecordPresentation(opts.valueTemplate);if(valueRaw){if(opts.retainRecords===false)throw TypeError('Raw choice presentation requires retainRecords');opts={...opts,retainRecords:true}}
  opts=compileChoiceHtmlTemplates(opts,mode);this.recordPresentationRequired=!!this.summaryTagRenderer||valueRaw||[opts.template,opts.itemTemplate,opts.tagTemplate].some(t=>typeof t==='function'&&choiceRecordRenderers.has(t));validatePopupOptions(opts);if(opts.selectAllScope!==undefined&&(mode!=='multi'||!['loaded','source'].includes(opts.selectAllScope)||opts.selectAll!==true))throw TypeError('Invalid selectAll scope');if(opts.openMode!==undefined&&opts.openMode!=='refresh'&&opts.openMode!=='reuse')throw TypeError('Invalid choice open mode');if(opts.refreshMode!==undefined&&!(['reload','repaint'] as const).includes(opts.refreshMode))throw TypeError('Invalid choice refresh mode');if(opts.filterPlacement!==undefined&&(mode!=='dropdown'||!['inline','popup'].includes(opts.filterPlacement)||opts.filterPlacement==='popup'&&opts.filter==='none'))throw TypeError('Popup filter requires a filterable DropDownList');if(opts.maxSelectedItems!==undefined){
   if(mode!=='multi')throw TypeError('maxSelectedItems is MultiSelect only');
   const limit=opts.maxSelectedItems;
   if(limit!==null&&(!Number.isSafeInteger(limit)||limit<0))throw RangeError('Invalid maxSelectedItems');
   if(opts.maxSelected!==undefined&&opts.maxSelected!==limit)throw RangeError('Conflicting MultiSelect selection limits');
   opts={...opts,maxSelected:limit??undefined};
  }if(opts.height!==undefined&&(!Number.isSafeInteger(opts.height)||opts.height<80||opts.height>640))throw RangeError('Invalid choice height');if(opts.delay!==undefined&&(!Number.isFinite(opts.delay)||opts.delay<0||opts.delay>10000)||opts.delay!==undefined&&opts.debounceMs!==undefined&&opts.delay!==opts.debounceMs)throw RangeError('Invalid or conflicting choice delay');if(opts.enable!==undefined&&typeof opts.enable!=='boolean'||opts.disabled!==undefined&&typeof opts.disabled!=='boolean'||opts.enable!==undefined&&opts.disabled!==undefined&&opts.enable===opts.disabled)throw TypeError('Invalid or conflicting choice enable');opts={...opts,debounceMs:opts.delay??opts.debounceMs,disabled:opts.enable===undefined?opts.disabled:!opts.enable};this.virtualConfig=snapshotVirtualConfiguration(opts.virtual);opts={...opts,virtual:this.virtualConfig};if(typeof this.virtualConfig==='object'&&this.virtualConfig.valueMapper&&mode!=='autocomplete'&&mode!=='combo')throw TypeError('Direct virtual valueMapper requires AutoComplete or ComboBox');if(typeof this.virtualConfig==='object'&&this.virtualConfig.mapValueTo==='dataItem'&&this.virtualConfig.valueMapper&&opts.retainRecords===undefined)opts={...opts,retainRecords:true};if(opts.separator!==undefined){if(mode!=='autocomplete')throw TypeError('separator is AutoComplete only');const list=typeof opts.separator==='string'?(opts.separator?[opts.separator]:[]):opts.separator;if(!Array.isArray(list)||list.length>32||list.some(x=>typeof x!=='string'||!x.length||x.length>64||/[\r\n]/.test(x)))throw RangeError('Invalid AutoComplete separators');this.separators=[...new Set(list)] as string[]}this.opts={...opts,messages:snapshotChoiceMessages(opts.messages),paged:opts.paged?{...opts.paged,scroll:typeof opts.paged.scroll==='object'?{...opts.paged.scroll}:opts.paged.scroll}:undefined};const external=opts.dataSource instanceof DataSource?opts.dataSource:undefined;this.sourceAccentLocale=external?.accentFoldingFiltering;this.opts={...this.opts,...normalizeChoiceSource(applyVirtualRange(this.opts,this.virtualConfig))};this.base=sourceChoices(this.opts);this.allBase=this.base;if(opts.cascadeOnCustomValue!==undefined&&typeof opts.cascadeOnCustomValue!=='boolean')throw Error('Invalid custom cascade option');if(opts.cascadeFrom){if(!(opts.cascadeFrom instanceof ChoiceWidget)||opts.cascadeFrom.destroyed||opts.cascadeFrom.mode==='multi')throw Error('Invalid cascade parent');this.opts.cascadeFromField=opts.cascadeFromField??opts.cascadeFrom.opts.dataValueField??'value';if(!safeChoicePath(this.opts.cascadeFromField)||opts.cascadeFromParentField!==undefined&&!safeChoicePath(opts.cascadeFromParentField))throw Error('Invalid cascade field')}else if(opts.cascadeFromField!==undefined||opts.cascadeFromParentField!==undefined)throw Error('cascadeFrom is required');const meta=choiceMetadata(this.opts,this.base,this.opts.cascadeFromField);this.records=meta.records;this.recordPositions=meta.positions;this.rawPrimitives=meta.primitives;this.relations=meta.relations;this.base=groupedChoices(this.base);for(const template of [opts.groupTemplate,opts.fixedGroupTemplate])if(template!==undefined&&typeof template!=='string'&&typeof template!=='function'&&!(template instanceof Node))throw TypeError('Invalid choice group template');for(const flag of [opts.autoBind,opts.clearButton,opts.downArrow,opts.autoClose,opts.checkboxes,opts.selectAll,opts.enforceMinLength,opts.highlightFirst,opts.suggest,opts.valuePrimitive,opts.syncValueAndText])if(flag!==undefined&&typeof flag!=='boolean')throw Error('Invalid choice UI option');validateInputAppearance(opts,'choice');if(opts.index!==undefined&&(!Number.isSafeInteger(opts.index)||opts.index< -1))throw RangeError('Invalid initial index');if(opts.text!==undefined&&typeof opts.text!=='string')throw TypeError('Invalid initial text');if(opts.valueMode!==undefined&&(mode!=='combo'||!['text','field'].includes(opts.valueMode)))throw TypeError('Invalid ComboBox valueMode');if(opts.name!==undefined&&(mode!=='combo'||opts.valueMode!=='field'||typeof opts.name!=='string'||!opts.name.length||opts.name.length>256||/[\x00-\x1f\x7f]/.test(opts.name)))throw TypeError('Invalid mapped ComboBox form name');if(opts.valueMode==='field'&&opts.text!==undefined&&opts.text.length>1000)throw RangeError('Invalid mapped ComboBox text');if(mode!=='dropdown'&&mode!=='combo'&&(opts.index!==undefined||opts.text!==undefined)||mode!=='combo'&&opts.syncValueAndText!==undefined)throw TypeError('Initial index/text or sync option not supported on this choice');if(opts.summarizeAfter!==undefined&&opts.summarizeAfter!==null&&(!Number.isSafeInteger(opts.summarizeAfter)||opts.summarizeAfter<0||opts.summarizeAfter>10000)||opts.tagMode!==undefined&&!['single','multiple'].includes(opts.tagMode))throw RangeError('Invalid MultiSelect tag options');if(mode!=='multi'&&(opts.summarizeAfter!==undefined||opts.tagMode!==undefined))throw TypeError('Tag options are MultiSelect only');if(mode!=='dropdown'&&(opts.optionLabel!==undefined||opts.optionLabelTemplate!==undefined||opts.valueTemplate!==undefined))throw TypeError('Option label and value template are DropDownList only');this.optionLabelContext=snapshotChoiceOptionLabel(opts.optionLabel,this.opts.dataTextField,this.opts.dataValueField);this.optionLabelText=this.optionLabelContext?.label;
 if(this.optionLabelContext)this.opts.optionLabel=this.optionLabelContext.model??this.optionLabelContext.label;
 if(opts.optionLabelTemplate!==undefined&&!this.optionLabelContext)throw TypeError('Option label template requires optionLabel');
 opts={...opts,optionLabelTemplate:snapshotChoicePresentationTemplate(opts.optionLabelTemplate),valueTemplate:snapshotChoicePresentationTemplate(opts.valueTemplate)};
 this.opts.optionLabelTemplate=opts.optionLabelTemplate;this.opts.valueTemplate=opts.valueTemplate;if(opts.filterTitle!==undefined&&typeof opts.filterTitle!=='string')throw TypeError('Invalid filter title');if(opts.suggest===true&&mode!=='combo'&&mode!=='autocomplete')throw TypeError('suggest is only available on text choices');if(opts.suggestMode!==undefined&&(mode!=='combo'&&mode!=='autocomplete'||!['preview','commit'].includes(opts.suggestMode)))throw TypeError('Invalid suggestion mode');if(opts.template&&opts.itemTemplate)throw Error('Provide template or itemTemplate, not both');for(const fn of [opts.template,opts.itemTemplate,opts.tagTemplate,opts.onDeselect,opts.onSelectAllChange,opts.selectAllChange,opts.onCascade,opts.onKeyDown,opts.onSelecting,opts.onOpening,opts.onClosing,opts.onDataBound,opts.onChange,opts.change])if(fn!==undefined&&typeof fn!=='function')throw Error('Invalid choice template/event');if(opts.change!==undefined&&mode!=='dropdown'&&mode!=='combo')throw TypeError('change event is DropDownList or ComboBox only');if(opts.selectAllChange!==undefined&&mode!=='multi')throw TypeError('selectAllChange is MultiSelect only');if(opts.unfilteredSearch!==undefined&&(!['loaded','prefix'].includes(opts.unfilteredSearch)||opts.filter!=='none'||mode!=='dropdown'&&mode!=='combo'))throw TypeError('Invalid unfiltered search mode');if(!['contains','startswith','endswith','eq','none'].includes(opts.filter??'contains')||opts.ignoreCase!==undefined&&typeof opts.ignoreCase!=='boolean'||!Number.isSafeInteger(opts.minLength??0)||(opts.minLength??0)<0||(opts.minLength??0)>1000||!Number.isFinite(opts.debounceMs??300)||(opts.debounceMs??300)<0||(opts.debounceMs??300)>10000)throw Error('Invalid choice search config');if(opts.virtual){const cfg=opts.virtual===true?{}:opts.virtual;if(cfg.maxHeight!==undefined&&(!Number.isInteger(cfg.maxHeight)||cfg.maxHeight<80||cfg.maxHeight>640))throw new RangeError('Invalid choice virtual options');this.virtual={itemHeight:cfg.itemHeight??40,maxHeight:Math.min(cfg.maxHeight??opts.height??280,opts.height??Infinity),overscan:cfg.overscan??4};if(!Number.isInteger(this.virtual.itemHeight)||this.virtual.itemHeight<24||this.virtual.itemHeight>120||!Number.isInteger(this.virtual.maxHeight)||this.virtual.maxHeight<80||this.virtual.maxHeight>640||!Number.isInteger(this.virtual.overscan)||this.virtual.overscan<0||this.virtual.overscan>20)throw new RangeError('Invalid choice virtual options')}for(const c of this.base)this.known.set(c.value,c);if(initialMultiLabels?.size){if(opts.cascadeFrom)throw TypeError("Initial record labels cannot bypass cascade verification");for(const [id,label] of initialMultiLabels)if(!this.known.has(id)){if(!this.opts.read&&!this.opts.paged)throw RangeError("Initial record not found in local source");this.initialMultiLabels.set(id,label)}}if(opts.maxSelected!==undefined&&(!Number.isSafeInteger(opts.maxSelected)||opts.maxSelected<0))throw new RangeError('Invalid maxSelected');const prefixOptions=snapshotAdornment(opts.prefixOptions),suffixOptions=snapshotAdornment(opts.suffixOptions);this.opts.prefixOptions=prefixOptions;this.opts.suffixOptions=suffixOptions;if(this.fieldMode()){
   this.validateState(initial);const requested=opts.value as ChoiceValue|null|undefined;
   if(requested!==null&&requested!==undefined&&opts.verifyInitialValue===true){initial=null as V}
   else if(requested!==null&&requested!==undefined){const found=this.known.get(requested);if(found&&!found.disabled){this.selectedTextId=found.value;this.fieldText=found.label;this.fieldKind='selected';initial=found.value as V}else if(!this.opts.read&&!this.opts.paged)throw RangeError('Mapped ComboBox field value unavailable');else{initial=null as V;this.pendingFieldId=requested;this.fieldKind='pending';this.fieldText=opts.text??''}}
   else if(requested===undefined&&opts.text){this.fieldText=opts.text;this.fieldKind='custom';initial=(opts.syncValueAndText===false?null:opts.text) as V}else initial=null as V;
  }else if(mode==='combo'&&opts.value===undefined&&opts.text!==undefined&&!Array.isArray(initial))initial=opts.text as V;
  if(this.separators.length&&typeof initial==='string')initial=this.normalizeTokens(initial).text as V;this.validateState(initial);if(opts.verifyInitialValue!==undefined&&(mode!=='dropdown'&&!this.fieldMode()||typeof opts.verifyInitialValue!=='boolean'))throw TypeError('Invalid verified initial dropdown value policy');const verifiedInitial=(mode==='dropdown'||this.fieldMode())&&opts.verifyInitialValue===true&&opts.value!==undefined&&opts.value!==null;if(verifiedInitial){initial=null as V;this.initialVerifiedPending=true}this.state=Array.isArray(initial)?[...initial] as V:initial;if(mode==='dropdown'&&this.state!==null&&opts.text!==undefined)this.initialLabel={id:this.state as ChoiceValue,text:opts.text};if(external&&!external.remote){if(mode==='dropdown'&&initial!==null&&!this.known.has(initial as ChoiceValue))this.state=null as V;else if(mode==='multi')this.state=(this.state as ChoiceValue[]).filter(v=>this.known.has(v)) as V}const root=resolveHost(host);this.userDisabled=opts.disabled??false;this.disabled=this.userDisabled;this.readOnly=opts.readonly??false;
  this.adornments=new InputAdornmentPair({prefixOptions,suffixOptions},'choice',{disabled:this.disabled,readonly:this.readOnly});const prefix=this.adornments.before,suffix=this.adornments.after;
  let mounted:HTMLElement|undefined,ownedPopup:Popup|undefined;
  try{this.element=mounted=el('div','xv-widget xv-choice');this.element.dataset.xvChoiceMode=mode;root.append(this.element);const control=this.control=el('div','xv-control');if(prefix||suffix)control.dataset.xvAdorned='true';this.chips=el('div','xv-chips');this.input=el('input','xv-input');this.input.autocomplete='off';applyInputAppearance(this.element,this.input,opts.filterPlacement==='popup'?{...opts,inputMode:'none'}:opts);if(opts.filterPlacement==='popup')this.element.dataset.xvFilterPlacement='popup';this.initialFieldPlaceholder=this.optionLabelText??(mode==='dropdown'&&opts.value===undefined?opts.text:undefined)??(mode==='dropdown'||mode==='multi'?'Chọn…':'Nhập hoặc tìm…');this.input.placeholder=opts.placeholder??this.initialFieldPlaceholder;this.input.setAttribute('role','combobox');this.input.setAttribute('aria-label',opts.label??(opts.filterPlacement==='popup'?undefined:opts.filterTitle)??'Lựa chọn');if(opts.filterTitle!==undefined&&opts.filterPlacement!=='popup')this.input.title=opts.filterTitle;this.input.setAttribute('aria-autocomplete',opts.filter==='none'||opts.filterPlacement==='popup'?'none':opts.suggest===true?'both':'list');this.input.setAttribute('aria-expanded','false');const triggerText=this.mode==='multi'?this.message('downArrow',this.message('open','Mở danh sách')):this.message('open','Mở danh sách');this.trigger=iconButton('chevron',triggerText,()=>this.pop.open?this.pop.hide(false,'toggle'):this.open());if(!triggerText)this.trigger.setAttribute('aria-label','Mở danh sách');this.trigger.hidden=opts.downArrow===false;if(prefix)control.append(prefix);control.append(this.chips);if(opts.valueTemplate||opts.optionLabelTemplate){this.valueDisplay=el('span','xv-choice-value');this.valueDisplay.inert=true;this.valueDisplay.setAttribute('aria-hidden','true');control.append(this.valueDisplay);control.addEventListener('click',e=>{if(e.target===control&&!this.disabled&&!this.readOnly){this.input.focus();this.open()}},{signal:this.events.signal})}control.append(this.input);if(suffix)control.append(suffix);if(opts.clearButton){const clearText=this.message('clear','Xóa lựa chọn');this.clearTrigger=iconButton('close',clearText,()=>{this.clear(true);this.focusWithoutOpen()});if(!clearText)this.clearTrigger.setAttribute('aria-label','Xóa lựa chọn');this.clearTrigger.classList.add('xv-choice-clear');control.append(this.clearTrigger)}control.append(this.trigger);this.element.append(control);if(this.fieldMode()&&opts.name!==undefined){this.fieldInput=el('input');this.fieldInput.type='hidden';this.fieldInput.name=opts.name;this.fieldInput.disabled=true;this.element.append(this.fieldInput)}this.pop=ownedPopup=new Popup(this.input,undefined,control,control,{...opts,adaptiveContentOnly:opts.filterPlacement==='popup',autoWidth:opts.autoWidth&&!opts.virtual&&!opts.paged?.scroll});if(opts.filterPlacement==='popup'){const field=this.popupFilterHost=el('div','xv-widget xv-choice-popup-search'),input=this.popupFilter=el('input','xv-input');input.type='text';input.autocomplete='off';input.setAttribute('role','searchbox');input.setAttribute('aria-label',opts.filterTitle??'Tìm kiếm '+(opts.label??'lựa chọn'));input.placeholder=this.message('filterInputPlaceholder','Tìm kiếm…');if(opts.filterTitle!==undefined)input.title=opts.filterTitle;applyInputAppearance(field,input,opts,'search');field.append(input);this.pop.node.prepend(field);this.pop.node.dataset.xvChoicePopupFilter='true'}this.list=el('div','xv-options');if(opts.height!==undefined){this.list.dataset.xvChoiceHeight='true';this.list.style.setProperty('--xv-choice-height',(this.virtual?.maxHeight??opts.height)+'px')}this.list.setAttribute('role','listbox');if(mode==='multi')this.list.setAttribute('aria-multiselectable','true');this.list.id=uid('xv-listbox');this.fixedGroupHeader=el('div','xv-choice-fixed-group');this.fixedGroupHeader.hidden=true;this.fixedGroupHeader.setAttribute('aria-hidden','true');if(this.virtual){this.list.classList.add('xv-choice-virtual');this.list.style.maxHeight=this.virtual.maxHeight+'px';}this.list.addEventListener('scroll',()=>{if(!this.painting&&(this.range||this.virtual)&&this.list.scrollTop!==this.paintedScroll){this.cancelPrefix();this.highlightPending=false;this.cancelSuggestion(true);if(this.range)this.cancelLocate();this.renderOptions()}else if(!this.painting&&!this.range&&!this.virtual)this.updateFixedGroup(true)},{signal:this.events.signal});this.input.setAttribute('aria-controls',this.list.id);this.pager=el('div','xv-choice-pager');this.pager.hidden=true;if(opts.headerTemplate!==undefined){const h=this.header=el('div','xv-choice-decor xv-choice-header');this.pop.node.append(h);if(typeof opts.headerTemplate!=='function'){this.appendTemplate(h,opts.headerTemplate as ChoiceContent);this.headerMounted=true}h.addEventListener('keydown',e=>this.headerKeyboard(e),{signal:this.events.signal})}if(mode==='multi'&&opts.selectAll){this.bulk=el('div','xv-choice-bulk');this.bulk.hidden=true;this.pop.node.append(this.bulk)}if(this.optionLabelText!==undefined){const listbox=el('div','xv-choice-listbox');listbox.id=uid('xv-listbox');listbox.setAttribute('role','listbox');this.list.removeAttribute('role');this.input.setAttribute('aria-controls',listbox.id);const row=this.optionLabelRow=el('div','xv-option xv-choice-null');row.id=uid('xv-option-label');row.setAttribute('role','option');row.setAttribute('aria-label',this.optionLabelText);if(opts.optionLabelTemplate!==undefined){const display=el('span','xv-choice-null-content');display.inert=true;this.renderChoicePresentation(display,()=>this.optionLabelPresentation('option'),this.optionLabelText);row.append(display)}else row.textContent=this.optionLabelText;row.addEventListener('click',()=>this.chooseEmpty(),{signal:this.events.signal});listbox.append(row,this.fixedGroupHeader,this.list);this.pop.node.append(listbox,this.pager)}else this.pop.node.append(this.fixedGroupHeader,this.list,this.pager);if(opts.footerTemplate!==undefined){const f=this.footer=el('div','xv-choice-decor xv-choice-footer');if(typeof opts.footerTemplate!=='function')this.appendTemplate(f,opts.footerTemplate);this.pop.node.append(f)}this.delay=debounce(term=>{if(!this.disabled&&!this.readOnly&&this.pop.open)void this.requestChoices(term,0)},Math.max(0,opts.debounceMs??300));this.prefixDelay=debounce(term=>void this.navigatePrefix(term,'highlight'),Math.max(0,opts.debounceMs??300));const signal=this.events.signal;if(this.popupFilter){const search=this.popupFilter;search.setAttribute('aria-controls',this.input.getAttribute('aria-controls')!);search.setAttribute('aria-autocomplete','list');search.addEventListener('compositionstart',()=>{this.composing=true;this.delay.cancel();this.ctl?.abort();this.requestId++;this.dropRange();this.visible=[];this.loading=false;this.failure=false;this.pageTotal=null;this.pageOffset=0;this.pageError=null;this.index=-1;this.optionLabelActive=false;this.highlightPending=false;this.renderOptions();this.updateFooter('unbound','')},{signal});search.addEventListener('compositionend',()=>{this.composing=false;if(this.pop.open)this.handleInput(false)},{signal});search.addEventListener('input',e=>{if(!this.composing&&!(e instanceof InputEvent&&e.isComposing)&&this.pop.open&&!(this.editingTerm&&search.value===this.acceptedTerm))this.handleInput(false)},{signal});search.addEventListener('keydown',e=>this.keyboard(e),{signal})}
this.input.addEventListener('focus',()=>{if(this.pop.adaptiveAvailable&&!this.pop.relocating&&!this.skipAdaptiveFocus)this.open()},{signal});this.input.addEventListener('click',()=>{if((this.popupFilter||this.pop.adaptiveAvailable||this.opts.filter==='none'&&!this.textChoice())&&!this.pop.relocating)this.open()},{signal});this.input.addEventListener('compositionstart',()=>{this.cancelPrefix();if(!this.popupFilter)this.composing=true;this.syncFieldInput()},{signal});this.input.addEventListener('compositionend',()=>{if(!this.popupFilter){this.composing=false;this.handleInput(false);this.syncFieldInput()}},{signal});this.input.addEventListener('input',e=>{if(!this.composing&&!this.popupFilter)this.handleInput(e instanceof InputEvent&&!e.isComposing&&e.inputType.startsWith('insert')&&e.inputType!=='insertCompositionText');this.syncFieldInput()},{signal});if(opts.downArrow===false)this.input.addEventListener('click',()=>this.open(),{signal});this.input.addEventListener('keydown',e=>this.keyboard(e),{signal});this.input.addEventListener('blur',()=>{if(!this.pop.open&&!this.pop.relocating&&!this.updatingFields&&(!this.textChoice()||!this.disabled&&!this.readOnly))this.restoreInput()},{signal});this.input.addEventListener('change',()=>{if(!this.pop.relocating&&(this.mode==='autocomplete'||this.mode==='combo'))this.commitText()},{signal});this.pop.node.addEventListener('pointerdown',e=>{this.cancelLocate();if((e.target as HTMLElement).closest('[role=option],.xv-choice-pager button,.xv-choice-bulk button,.xv-options button'))e.preventDefault()},{signal});if(this.textChoice()&&!this.fieldMode())this.selectedTextId=this.inferTextId(this.state);this.renderValue();this.enable(!(opts.disabled??false));this.setReadonly(opts.readonly??false);this.bindDataSource(external);this.bindingSignature=this.bindingKey();const initialRequest=this.requestId;this.updateFooter('unbound','');if(this.destroyed||this.requestId!==initialRequest)return;if(opts.cascadeFrom)this.bindCascade();else{void this.resolveSelection();if(opts.autoBind&&!verifiedInitial&&!this.deferInitialBinding()&&!this.hasDirectTextInitial())void this.requestChoices('',0)}if(!this.destroyed&&verifiedInitial){this.initialIndexTask=(this as unknown as ChoiceWidget<ChoiceValue|null>).setVerifiedValue(opts.value as ChoiceValue).finally(()=>{this.initialVerifiedPending=false})}if(!this.destroyed&&this.fieldMode()&&this.pendingFieldId!==undefined){
   const pending=this.pendingFieldId,startupRequest=this.requestId,startupDisabled=this.disabled,startupReadonly=this.readOnly;
   this.initialIndexTask=this.resolveFieldValue(pending,false,true);
   if(opts.autoBind)void this.initialIndexTask.then(()=>{if(!this.destroyed&&!this.cascadeBlocked&&this.requestId===startupRequest&&!this.searched&&this.disabled===startupDisabled&&this.readOnly===startupReadonly)void this.requestChoices('',0)});
  }else if(!this.destroyed&&this.fieldMode()&&this.fieldKind==='selected'&&!this.hasInitialIndex())this.initialIndexTask=Promise.resolve(true);
  if(!this.destroyed&&this.hasDirectTextInitial()){
   const startupRequest=this.requestId;this.initialIndexTask=this.resolveVirtualValue();
   if(opts.autoBind)void this.initialIndexTask.then(()=>{if(!this.destroyed&&!this.cascadeBlocked&&this.requestId===startupRequest&&!this.searched)void this.requestChoices('',0)})
  }
  if(!this.destroyed&&this.hasInitialIndex()){this.initialIndexTask=this.initializeIndex(opts.index!);if(opts.autoBind&&(!opts.cascadeFrom||!this.disabled&&!this.readOnly)&&!this.destroyed&&!this.cascadeBlocked){
   if(!this.opts.read&&!this.opts.paged)void this.requestChoices('',0);
   else if(this.opts.paged?.scroll&&opts.index!>=this.take()){
    const startupRequest=this.requestId,startupDisabled=this.disabled,startupReadonly=this.readOnly;
    void this.initialIndexTask.then(()=>{if(!this.destroyed&&!this.cascadeBlocked&&this.requestId===startupRequest&&!this.searched&&this.disabled===startupDisabled&&this.readOnly===startupReadonly)void this.requestChoices('',0)})
   }
  }}}catch(error){this.adornments?.destroy();this.events.abort();this.sourceUnsubscribe?.();ownedPopup?.destroy();mounted?.remove();throw error}
  }catch(error){created?.dispose();throw error}
 }
 value():V;
 value(value:V):void;
 value(this:ChoiceWidget<ChoiceValue[]>,value:string):void;
 value(value?:V|string):V|void{
  if(arguments.length===0)return Array.isArray(this.state)?[...this.state] as V:this.state;
  if(this.destroyed)throw Error('Choice disposed');
  if(this.mode!=='multi'){this.setValue(value as V);return}
  // MultiSelect's value setter accepts a scalar string as one ID, never a
  // delimiter-separated list. Reset only this widget's own query and prefetch
  // a bounded initial page when unbound. The underlying DataSource is untouched.
  const values=(typeof value==='string'?[value]:value) as V;this.validateState(values);
  const request=this.requestId,needsRead=this.acceptedTerm!==''||this.pageOffset!==0||!this.boundOnce&&!this.loading;
  this.setValue(values);if(this.destroyed||this.requestId!==request||JSON.stringify(this.value())!==JSON.stringify(values))return;
  if(needsRead){this.delay.cancel();this.input.value='';this.acceptedInput='';this.acceptedCaret=0;void this.requestChoices('',0)}
 }
 private fieldMode(){return this.mode==='combo'&&this.opts.valueMode==='field'}
 /** Set mapped ComboBox custom-text policy without changing a verified item. */
 setSyncValueAndText(this:ChoiceWidget<ChoiceValue|null>,sync:boolean):void{
  if(!this.fieldMode())throw TypeError('syncValueAndText requires ComboBox valueMode:field');
  if(typeof sync!=='boolean')throw TypeError('Invalid syncValueAndText');
  if(this.destroyed)throw Error('Choice disposed');
  if(this.opts.syncValueAndText===sync)return;
  this.opts={...this.opts,syncValueAndText:sync};
  if(this.fieldKind==='custom')this.commitMappedText(this.fieldText,false,'programmatic')
 }
 /** Actual committed typed view; a provisional label never becomes a value. */
 getFieldValueState():ComboBoxFieldState{
  if(!this.fieldMode())throw TypeError('Mapped value state requires ComboBox valueMode:field');
  return {kind:this.fieldKind,value:this.state as ChoiceValue|null,text:this.fieldText,...(this.selectedTextId!==undefined?{dataValue:this.selectedTextId}:{}),...(this.pendingFieldId!==undefined?{pendingValue:this.pendingFieldId}:{})}
 }
 private syncFieldInput(){const input=this.fieldInput;if(!input)return;const value=this.state as ChoiceValue|null;input.value=value===null?'':String(value);input.disabled=this.disabled||value===null||this.fieldKind==='pending'||this.composing||this.input.value!==this.fieldText}
 private validateState(value:V){const valid=(x:unknown)=>typeof x==='string'||typeof x==='number'&&Number.isFinite(x);if(this.mode==='multi'){if(!Array.isArray(value)||!value.every(valid)||new Set(value).size!==value.length||value.length>this.selectionLimit())throw new RangeError('Invalid multi-select value')}else if(this.mode==='dropdown'||this.fieldMode()){if(value!==null&&!valid(value))throw new TypeError(this.fieldMode()?'Invalid mapped choice value':'Invalid dropdown value')}else if(typeof value!=='string')throw new TypeError('Invalid text choice value')}
 setValue(value:V,emit=false){
  if(this.fieldMode()){
   this.validateState(value);if(this.destroyed)throw Error('Choice disposed');
   if(value===null){this.applyValue(null as V,emit,null,'programmatic',true,'');return}
   if(this.cascadeBlocked)throw Error('Choice does not belong to the active cascade');
   const item=this.known.get(value as ChoiceValue);if(!item||item.disabled)throw RangeError('Mapped field value unavailable; use await setFieldValue for an unloaded remote ID');
   this.applyValue(item.value as V,emit,item,'programmatic',true);return
  }
  this.setChoiceValue(value,emit,'programmatic')
 }
 private setChoiceValue(value:V,emit:boolean,source:ChoiceChangeSource,cascadeCommit=true){if(this.separators.length){this.validateState(value);this.pop.hide(true);this.delay.cancel();this.ctl?.abort();this.requestId++;this.dropRange();const canceled=this.requestId;if(this.footerStatus==='loading'||this.opts.paged?.scroll)this.updateFooter('unbound','');if(this.destroyed||this.requestId!==canceled)return}this.applyValue(value,emit,undefined,source,cascadeCommit);if(source==='programmatic'&&this.textChoice()&&!this.fieldMode()&&this.directVirtualMapper()&&this.value()===value)this.initialIndexTask=this.resolveVirtualValue()}
 private inferTextId(value:V):ChoiceValue|undefined{if(!this.textChoice()||this.fieldMode()||this.separators.length||this.opts.read||this.opts.paged||typeof value!=='string')return undefined;let result:ChoiceValue|undefined;for(const row of this.base)if(!row.disabled&&row.label===value){if(result!==undefined)return undefined;result=row.value}return result}
 private applyValue(value:V,emit=false,chosen?:Choice|null,source:ChoiceChangeSource='programmatic',cascadeCommit=false,fieldText?:string,preserveDraft=false){if(this.separators.length&&typeof value==='string'){value=this.normalizeTokens(value).text as V;chosen=undefined}this.validateState(value);if(!this.cascadeValueAllowed(value))throw Error('Choice does not belong to the active cascade');this.cancelInitialIndex();this.cancelLocate();this.cancelSuggestion(true);this.highlightPending=false;this.optionLabelActive=false;
  const draft=preserveDraft?{text:this.input.value,start:this.input.selectionStart,end:this.input.selectionEnd,direction:this.input.selectionDirection}:undefined;
  const previous=this.value(),changed=JSON.stringify(value)!==JSON.stringify(previous),oldId=this.selectedTextId,previousText=this.fieldText;if(this.directMappedPrimitive&&(!chosen||chosen.value!==this.directMappedPrimitive.id))this.directMappedPrimitive=undefined;if(this.directItemProof&&(!chosen||chosen.value!==this.directItemProof.id))this.directItemProof=undefined;
  if(this.fieldMode()){
   this.pendingFieldId=undefined;this.editingTerm=false;
   if(chosen){if(value!==chosen.value||chosen.disabled)throw Error('Invalid mapped ComboBox choice');this.selectedTextId=chosen.value;this.known.set(chosen.value,chosen);this.fieldText=chosen.label;this.fieldKind='selected'}
   else{this.selectedTextId=undefined;this.fieldText=fieldText??'';this.fieldKind=this.fieldText?'custom':'empty'}
  }else if(this.textChoice()){if(chosen===null)this.selectedTextId=undefined;else if(chosen){this.selectedTextId=chosen.value;this.known.set(chosen.value,chosen)}else if(changed||oldId===undefined||this.known.get(oldId)?.label!==value)this.selectedTextId=this.inferTextId(value)}
  if(changed&&this.initialLabel?.id!==value)this.initialLabel=undefined;if(Array.isArray(value))for(const id of this.initialMultiLabels.keys())if(!value.includes(id))this.initialMultiLabels.delete(id);this.state=Array.isArray(value)?[...value] as V:value;this.selectedArray=undefined;this.selectedIds=undefined;const next=this.value(),newId=this.selectedTextId,textChanged=this.fieldMode()&&previousText!==this.fieldText,committed=changed||oldId!==newId||textChanged,epoch=committed?++this.valueCommitEpoch:this.valueCommitEpoch;
  if(committed&&this.opts.paged)this.remember((this.range?.choices()??this.visible).map(row=>this.fieldMode()&&chosen&&row.value===chosen.value?chosen:row));this.renderValue(preserveDraft||(!!this.opts.paged||this.sourceBulk())&&this.pop.open&&this.editingTerm);if(draft&&this.input.value===draft.text&&draft.start!==null&&draft.end!==null)this.input.setSelectionRange(draft.start,draft.end,draft.direction??'none');if(this.pop.open)this.renderOptions();if(committed&&!this.destroyed&&this.valueCommitEpoch===epoch&&JSON.stringify(this.value())===JSON.stringify(next)&&this.selectedTextId===newId){
   const parentCommit=cascadeCommit||emit&&source!=='programmatic'||source==='cascade';
   void this.resolveSelection();this.notifyValue(parentCommit);
   const legacy=emit&&(changed||textChanged||this.fieldMode()&&oldId!==newId)?this.opts.onChange:undefined;
   const event=this.choiceChangeEvent(previous,next,source,oldId,newId,previousText);
   // Preserve the first-value callback; canonical event is fenced against
   // reentrant mutations and duplicate callback registration.
   if(legacy)legacy.call(this,Array.isArray(next)?[...next] as V:next,event);
   if(emit&&source!=='programmatic'&&this.valueCommitEpoch===epoch&&!this.destroyed&&JSON.stringify(this.value())===JSON.stringify(next)&&this.selectedTextId===newId&&this.opts.change!==undefined&&this.opts.change!==(legacy as unknown))this.emitCanonicalChange(event)
  }
 }
 private choiceChangeEvent(previous:V,next:V,source:ChoiceChangeSource,previousId?:ChoiceValue,nextId?:ChoiceValue,previousText?:string):ChoiceChangeEvent<V>{
  const snapshot=(v:V)=>(Array.isArray(v)?Object.freeze([...v]):v) as Readonly<V>;
  return Object.freeze({sender:this,source,previous:snapshot(previous),value:snapshot(next),...(this.mode==='combo'?{...(previousId!==undefined?{previousDataValue:previousId}:{}),...(nextId!==undefined?{dataValue:nextId}:{})}:{}),...(this.fieldMode()?{previousText:previousText??'',text:this.fieldText}:{})})
 }
 private emitCanonicalChange(event:ChoiceChangeEvent<V>){try{this.opts.change?.call(this,event)}catch(error){this.reportChoice(error)}}
 private label(v:ChoiceValue|null){return v===null?'':this.known.get(v)?.label??(this.initialLabel?.id===v?this.initialLabel.text:this.initialMultiLabels.get(v)??String(v))}
 private cancelInitialIndex(){this.cancelPrefix();this.initialIndexCtl?.abort();this.initialIndexCtl=undefined;this.initialIndexResult=undefined;if(this.fieldMode()&&this.fieldKind==='pending'){this.pendingFieldId=undefined;this.fieldKind='empty';if(this.input.value===this.fieldText)this.input.value='';this.fieldText='';this.syncFieldInput()}}
 private hasInitialIndex(){return this.opts.value===undefined&&this.opts.index!==undefined&&this.opts.index>=0}
 private deferInitialBinding(){return this.hasInitialIndex()||this.initialVerifiedPending||this.fieldMode()&&this.fieldKind==='pending'}
 /** Resolve a single explicit blank callback result. The underlying provider may
  * ignore abort; its late success/error can never publish into this widget. */
 private async readInitialBounded<R>(signal:AbortSignal,load:(signal:AbortSignal)=>Promise<R>,operation='Initial choice index',timeout=INITIAL_LOOKUP_TIMEOUT):Promise<R>{
  const ctl=new AbortController();
  if(signal.aborted)throw new DOMException('Aborted','AbortError');
  let timer:ReturnType<typeof setTimeout>|undefined,abort:()=>void=()=>{};
  try{
   const raw=await new Promise<R>((resolve,reject)=>{
    abort=()=>{reject(new DOMException('Aborted','AbortError'));ctl.abort()};signal.addEventListener('abort',abort,{once:true});
    timer=setTimeout(()=>{reject(Error(operation+' timed out'));ctl.abort()},timeout);
    Promise.resolve().then(()=>{ctl.signal.throwIfAborted();return load(ctl.signal)}).then(resolve,reject)
   });
   signal.throwIfAborted();return raw
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
 }
 /** Strict DropDownList or mapped ComboBox value setter for migrations that require a real item.
  * Prefetch the unfiltered first page if needed; resolve an off-page ID only
  * through the bounded exact-value provider. No fabricated value or change event.
  */
 async setVerifiedValue(this:ChoiceWidget<ChoiceValue|null>,value:ChoiceValue|null):Promise<boolean>{
  if(this.mode!=='dropdown'&&!this.fieldMode())throw TypeError('Verified value requires DropDownList or mapped ComboBox');
  this.validateState(value);if(this.destroyed)throw Error('Choice disposed');
  if(this.cascadeBlocked)return false;
  this.cancelInitialIndex();this.delay.cancel();
  const epoch=this.valueCommitEpoch,old=this.state,disabled=this.disabled,readonly=this.readOnly;
  const unchanged=()=>!this.destroyed&&!this.cascadeBlocked&&this.valueCommitEpoch===epoch&&this.state===old&&this.disabled===disabled&&this.readOnly===readonly;
  if(value===null){this.setValue(null);return true}
  if(this.fieldMode()&&this.directVirtualMapper())return this.resolveFieldValue(value,false,false);
  if(!this.boundOnce||this.footerStatus!=='ready'||this.acceptedTerm!==''||this.pageOffset!==0||this.loading){
   this.input.value=this.fieldMode()?this.fieldText:this.label(this.state);if(this.popupFilter)this.popupFilter.value='';
   const pending=this.requestChoices('',0,undefined,true),request=this.requestId;await pending;
   if(!unchanged()||this.requestId!==request||this.failure)return false;
  }
  // A known entry from a prior filtered result is still subject to cascade
  // validation. On unloaded remote selection, require an exact typed proof.
  let item=this.known.get(value);
  if(!item&&this.opts.paged?.resolveValues){
   const ctl=new AbortController();this.initialIndexCtl=ctl;const request=this.requestId,provider=this.opts.paged.resolveValues,cascade=this.getCascadeFilter();
   try{
    const raw=await this.readInitialBounded(ctl.signal,signal=>provider([value],signal,cascade?{...cascade}:undefined),'Verified choice value');
    if(!unchanged()||request!==this.requestId||this.initialIndexCtl!==ctl)return false;
    const rows=validatedChoices(raw);if(rows.length>1||rows.some(row=>row.value!==value))throw Error('Invalid verified choice response');
    item=rows[0];
   }catch(error){if(unchanged()&&request===this.requestId&&this.initialIndexCtl===ctl&&!ctl.signal.aborted)this.reportChoice(error);return false}
   finally{if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
  }
  if(!unchanged()||!item||item.disabled||!this.cascadeValueAllowed(value))return false;
  this.known.set(value,item);this.setValue(value);return !this.destroyed&&this.state===value;
 }
 /** Resolve exactly one typed ID through a caller-owned bounded provider. */
 async setFieldValue(value:ChoiceValue|null):Promise<boolean>{
  if(!this.fieldMode())throw TypeError('setFieldValue requires ComboBox valueMode:field');
  this.validateState(value as V);if(this.destroyed)throw Error('Choice disposed');
  if(value===null){this.setValue(null as V);return true}
  return this.resolveFieldValue(value,false,false)
 }
 private async resolveFieldValue(id:ChoiceValue,emit:boolean,initial:boolean):Promise<boolean>{
  if(this.destroyed||this.cascadeBlocked)return false;
  if(!initial)this.cancelInitialIndex();
  const item=this.known.get(id);
  if(this.directVirtualMapper()&&(!item||!this.range?.revision||this.range.error||!this.range.choices().includes(item)))return this.resolveDirectVirtual(id,true,initial,emit);
  if(item&&!item.disabled){this.applyValue(item.value as V,emit,item,'programmatic',true);return true}
  if(item?.disabled||!this.opts.paged?.resolveValues){if(initial){this.cancelInitialIndex();this.renderValue()}return false}
  const provider=this.opts.paged.resolveValues,ctl=new AbortController();this.initialIndexCtl=ctl;
  const request=this.requestId,epoch=this.valueCommitEpoch,old=this.state,text=this.fieldText,selected=this.selectedTextId,disabled=this.disabled,readonly=this.readOnly,cascade=this.getCascadeFilter()??undefined;
  const current=()=>!this.destroyed&&!this.cascadeBlocked&&this.initialIndexCtl===ctl&&!ctl.signal.aborted&&this.requestId===request&&this.valueCommitEpoch===epoch&&this.state===old&&this.fieldText===text&&this.selectedTextId===selected&&this.disabled===disabled&&this.readOnly===readonly&&this.opts.paged?.resolveValues===provider;
  let settled=false;
  try{
   const raw=await this.readInitialBounded(ctl.signal,signal=>provider([id],signal,cascade&&{...cascade}),'Mapped ComboBox field value');
   if(!current())return false;
   if(!Array.isArray(raw)||raw.length>1)throw Error('Invalid mapped ComboBox field resolution');
   const rows=validatedChoices(raw);if(rows.some(row=>row.value!==id))throw Error('Mapped ComboBox returned a different typed ID');
   const chosen=rows[0];if(!chosen||chosen.disabled)return false;
   this.initialIndexCtl=undefined;this.known.set(chosen.value,chosen);this.applyValue(chosen.value as V,emit,chosen,'programmatic',true);settled=true;
   return !this.destroyed&&this.selectedTextId===id&&this.state===id
  }catch(error){if(current())this.reportChoice(error);return false}
  finally{if(this.initialIndexCtl===ctl){this.initialIndexCtl=undefined;if(initial&&!settled&&this.fieldKind==='pending'){this.pendingFieldId=undefined;this.fieldKind='empty';this.fieldText='';this.renderValue();this.notifyBinding()}}}
 }
 private async readInitialLookup(signal:AbortSignal):Promise<Choice[]>{
  const reader=this.opts.read!,cascade=this.getCascadeFilter();
  const raw=await this.readInitialBounded(signal,signal=>reader('',signal,cascade?{...cascade}:undefined));
  if(!Array.isArray(raw)||raw.length>INITIAL_LOOKUP_LIMIT)throw RangeError('Initial choice index requires a bounded callback result (max 10000)');
  return groupedChoices(validatedChoices(raw))
 }
 private commitInitialIndex(index:number,item:Choice|undefined,token?:AbortController):boolean{
  if(this.destroyed||this.cascadeBlocked||!item||item.disabled||token&&(this.initialIndexCtl!==token||token.signal.aborted))return false;
  if(token)this.initialIndexCtl=undefined; // applyValue cancels other pending initial intents, not this completed token.
  const request=this.requestId;
  this.known.set(item.value,item);
  this.applyValue((this.mode==='dropdown'||this.fieldMode()?item.value:item.label) as V,false,item);
  const known=this.known.get(item.value);
  if(this.destroyed||request!==this.requestId||!this.selected(item)||!known||known.label!==item.label||!!known.disabled!==!!item.disabled||known.group!==item.group)return false;
  if(!this.searched)this.initialIndexResult={index,id:item.value};
  return true
 }
 /** Eager callback/page shares the first authoritative read with binding. */
 private async initializeBoundIndex(index:number,offset:number):Promise<boolean>{
  const ctl=new AbortController(),initial:InitialChoiceIndex={index,ctl,selected:false};this.initialIndexCtl=ctl;
  let abort:()=>void=()=>{};
  try{
   const canceled=new Promise<boolean>(resolve=>{abort=()=>resolve(false);ctl.signal.addEventListener('abort',abort,{once:true})});
   return await Promise.race([this.requestChoices('',offset,initial).then(()=>initial.selected),canceled])
  }catch(error){if(!this.destroyed&&this.initialIndexCtl===ctl&&!ctl.signal.aborted)this.reportChoice(error);return false}
  finally{ctl.signal.removeEventListener('abort',abort);if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
 }
 /** Deferred callback verifies only the selected item; no popup binding event. */
 private async initializeLookupIndex(index:number):Promise<boolean>{
  if(this.opts.autoBind)return this.initializeBoundIndex(index,0);
  const ctl=new AbortController();this.initialIndexCtl=ctl;
  try{const choices=await this.readInitialLookup(ctl.signal);return this.commitInitialIndex(index,choices[index],ctl)}
  catch(error){if(!this.destroyed&&this.initialIndexCtl===ctl&&!ctl.signal.aborted)this.reportChoice(error);return false}
  finally{if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
 }
 /** Explicit initial index resolution, independent of the currently displayed remote page. */
 whenInitialSelection():Promise<boolean>{return this.initialIndexTask}
 private async initializeIndex(index:number):Promise<boolean>{
  if(this.destroyed||this.cascadeBlocked)return false;
  if(!this.opts.paged){if(this.opts.read)return this.initializeLookupIndex(index);return this.commitInitialIndex(index,this.base[index])}
  const provider=this.opts.paged,take=this.take(),offset=Math.floor(index/take)*take;if(this.opts.autoBind&&(!provider.scroll||offset===0))return this.initializeBoundIndex(index,offset);const ctl=new AbortController();this.initialIndexCtl=ctl;const q=this.query('',offset);let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;ctl.abort()},typeof provider.scroll==='object'?provider.scroll.requestTimeout??15000:15000);
  try{const raw=await new Promise<ChoicePageResult>((resolve,reject)=>{ctl.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});Promise.resolve().then(()=>{ctl.signal.throwIfAborted();return provider.read({...q,...(q.cascade?{cascade:{...q.cascade}}:{})},ctl.signal)}).then(resolve,reject)});if(this.destroyed||this.initialIndexCtl!==ctl||ctl.signal.aborted)return false;const page=validateChoicePage(raw,q);if(provider.scroll&&!page.revision)throw Error('Remote initial choice index requires revision');const item=index<page.total?page.items[index-offset]:undefined;return this.commitInitialIndex(index,item,ctl)
  }catch(error){if(!this.destroyed&&this.initialIndexCtl===ctl&&(!ctl.signal.aborted||timedOut))this.reportChoice(timedOut?Error('Initial choice index timed out'):error);return false}finally{clearTimeout(timer);if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
 }
 /** Explicit native binding projection; value() continues to use the original typed/text contract. */
 bindingValue():ChoiceBindingValue;
 bindingValue(options:ChoiceRecordReadOptions):ChoiceRecordBindingValue;
 bindingValue(options?:ChoiceRecordReadOptions):ChoiceBindingValue|ChoiceRecordBindingValue{
  if(options!==undefined){
   if(options?.record!==true)throw TypeError('Invalid choice binding options');
   if(this.opts.valuePrimitive!==false&&this.mode==='autocomplete')return String(this.state??'');
   if(this.opts.valuePrimitive!==false||this.separators.length)return this.bindingValue();
   if(this.mode==='multi'){const ids=this.state as ChoiceValue[],records=ids.map(id=>this.getRecord(id));return records.every(r=>r!==undefined)?records as object[]:undefined}
   if(this.mode==='dropdown'){const id=this.state as ChoiceValue|null;return id===null?null:this.getRecord(id)}
   const selected=this.dataItem();if(selected)return this.getRecord(selected.value);
   return this.fieldMode()&&this.fieldKind==='pending'?undefined:null
  }
  const primitive=this.opts.valuePrimitive!==false;
  if(this.separators.length)return String(this.state??'');
  if(this.mode==='multi'){const ids=this.state as ChoiceValue[];if(primitive)return [...ids];const objects=ids.map(id=>this.known.get(id));return objects.every(Boolean)?objects.map(item=>({...item!})):undefined}
  if(this.mode==='dropdown'){const id=this.state as ChoiceValue|null;if(primitive||id===null)return id;const item=this.known.get(id);return item?{...item}:undefined}
  if(this.fieldMode()){if(primitive)return this.state as ChoiceValue|null;const item=this.selectedTextId===undefined?undefined:this.known.get(this.selectedTextId);return item?{...item}:null}
  const item=this.selectedTextId===undefined?undefined:this.known.get(this.selectedTextId);if(item&&item.label===this.state)return primitive?item.value:{...item};
  return primitive&&(this.mode!=='combo'||this.opts.syncValueAndText!==false)?String(this.state??''):null
 }
 subscribeBinding(listener:(value:ChoiceBindingValue)=>void):()=>void;
 subscribeBinding(listener:(value:ChoiceRecordBindingValue)=>void,options:ChoiceRecordReadOptions):()=>void;
 subscribeBinding(listener:((value:ChoiceBindingValue)=>void)|((value:ChoiceRecordBindingValue)=>void),options?:ChoiceRecordReadOptions):()=>void{
  if(this.destroyed||typeof listener!=='function')throw Error('Invalid choice binding subscription');
  if(options!==undefined){if(options?.record!==true)throw TypeError('Invalid choice binding options');const callback=listener as (value:ChoiceRecordBindingValue)=>void;this.recordBindingListeners.set(callback,this.bindingValue(options));return()=>this.recordBindingListeners.delete(callback)}
  const callback=listener as (value:ChoiceBindingValue)=>void;this.bindingListeners.add(callback);return()=>this.bindingListeners.delete(callback)
 }
 private bindingKey(){return JSON.stringify(this.bindingValue())}
 private notifyRecordBinding(){
  if(this.destroyed||!this.recordBindingListeners.size)return;
  const epoch=++this.recordBindingEpoch,snapshot=this.bindingValue({record:true});
  for(const [listener,previous] of [...this.recordBindingListeners]){
   if(this.destroyed||this.recordBindingEpoch!==epoch)break;
   if(!this.recordBindingListeners.has(listener))continue;let equal=false;try{equal=equalChoiceBinding(previous,snapshot)}catch{}if(equal)continue;
   this.recordBindingListeners.set(listener,structuredClone(snapshot));try{listener(structuredClone(snapshot))}catch(e){this.reportChoice(e)}
  }
 }
 private notifyBinding():boolean{
  const signature=this.bindingKey(),changed=signature!==this.bindingSignature;
  if(changed){this.bindingSignature=signature;for(const listener of [...this.bindingListeners]){try{listener(this.bindingValue())}catch(e){this.reportChoice(e)}}}
  this.notifyRecordBinding();return changed
 }
 private restoreInput(){this.cancelSuggestion(false);this.optionLabelActive=false;if(this.mode==='multi')this.input.value='';else if(this.mode==='dropdown')this.input.value=this.label(this.state as ChoiceValue|null);else this.input.value=this.fieldMode()?this.fieldText:String(this.state??'');this.syncFieldInput()}
 /** The actual editable filter field; undefined when filtering is disabled or not a DropDownList. */
 get filterInput():HTMLInputElement|undefined{return !this.destroyed&&this.mode==='dropdown'&&this.opts.filter!=='none'?this.popupFilter??this.input:undefined}
 private activeSearchInput(){return this.popupFilter??this.input}
 private focusCurrentChoice(){if(this.popupFilter){if(this.pop.open)this.popupFilter.focus({preventScroll:true});else this.focusWithoutOpen()}else this.input.focus({preventScroll:true})}
 private focusWithoutOpen(){this.skipAdaptiveFocus=true;try{this.input.focus()}finally{this.skipAdaptiveFocus=false}}
 private renderValue(preserveInput=false){
  const paint=++this.valuePaintEpoch,request=this.requestId,state=this.state,currentPaint=()=>!this.destroyed&&paint===this.valuePaintEpoch&&request===this.requestId&&state===this.state;
  const current=this.input.value,selectionStart=this.input.selectionStart,selectionEnd=this.input.selectionEnd,selectedAll=this.pop.open&&this.input.selectionStart===0&&this.input.selectionEnd===current.length,focused=document.activeElement instanceof HTMLElement&&this.chips.contains(document.activeElement)?document.activeElement:undefined,summaryFocused=focused?.classList.contains('xv-choice-summary'),focusedAction=focused?.dataset.xvChipAction;
  this.chips.replaceChildren();if(this.mode==='multi'){
   const values=this.state as ChoiceValue[],summaryTotals=this.summaryTagRenderer?this.summaryTagTotals():undefined,large=(this.largePagedSelection()||this.sourceBulk())&&values.length>200,configured=this.opts.tagMode==='single'?0:this.opts.summarizeAfter??Infinity,threshold=large?Math.min(configured,8):configured,overflow=Math.max(0,values.length-threshold);
   if(!overflow){this.summaryExpanded=false;this.chipPage=0}
   const pageSize=40,pages=Math.ceil(values.length/pageSize);this.chipPage=Math.max(0,Math.min(this.chipPage,pages-1));
   this.chips.dataset.xvLarge=String(large);this.chips.dataset.xvExpanded=String(this.summaryExpanded&&overflow>0);const pageStart=this.chipPage*pageSize,visible=this.summaryExpanded?(large?values.slice(pageStart,pageStart+pageSize):values):values.slice(0,threshold);
   let largeNav:HTMLDivElement|undefined;
   if(large&&this.summaryExpanded){
    const nav=largeNav=el('div','xv-selection-nav');nav.setAttribute('role','group');nav.setAttribute('aria-label','Trang lựa chọn');
    const previous=iconButton('left','Trang mục đã chọn trước',()=>{this.chipPage--;this.renderValue(true)}),next=iconButton('right','Trang mục đã chọn sau',()=>{this.chipPage++;this.renderValue(true)});
    previous.disabled=this.disabled||this.chipPage===0;next.disabled=this.disabled||this.chipPage>=pages-1;previous.dataset.xvChipAction='prev';next.dataset.xvChipAction='next';
    const range=el('span','xv-selection-range',(pageStart+1)+'–'+Math.min(pageStart+pageSize,values.length)+' / '+values.length);range.setAttribute('role','status');nav.append(previous,range,next);this.chips.append(nav)
   }
   for(const val of visible){const item=this.known.get(val)??{value:val,label:this.label(val)},chip=el('span','xv-chip'),label=el('span','xv-chip-label');if(this.opts.tagTemplate!==undefined)this.appendTemplate(label,()=>{const template=this.opts.tagTemplate;if(typeof template!=='function')throw Error('Invalid compiled choice tag presentation');const context=this.itemTemplateContext(item,values.indexOf(val),'tag');return choicePresentationContent(template({...item},context),item,context)},item.label);else label.textContent=item.label;if(!currentPaint())return;label.title=item.label;const removeText=this.message('deleteTag',this.message('remove','Bỏ'));const remove=iconButton('close',(removeText||'Bỏ')+' '+this.label(val),()=>{if(!this.deselect(val,true))return;if(this.pop.open){if(this.opts.paged)this.renderOptions();else void this.requestChoices(this.input.value)}this.focusWithoutOpen()});if(this.opts.messages?.deleteTag!==undefined)remove.title=this.opts.messages.deleteTag;remove.disabled=this.disabled||this.readOnly;chip.append(label,remove);this.chips.append(chip)}
   if(overflow){const title=this.summaryExpanded?'Thu gọn':this.opts.tagMode==='single'?(values.length+' '+this.message('singleTag','mục đã chọn')).trim():'+'+overflow+' mục';const toggle=button(title,()=>{this.summaryExpanded=!this.summaryExpanded;this.chipPage=0;this.renderValue(true)},'xv-btn xv-chip xv-choice-summary');toggle.setAttribute('aria-expanded',String(this.summaryExpanded));toggle.setAttribute('aria-label',this.summaryExpanded?'Thu gọn lựa chọn':this.opts.tagMode==='single'&&this.opts.messages?.singleTag!==undefined?'Xem '+title:'Xem '+(this.opts.tagMode==='single'?values.length:overflow)+' lựa chọn');toggle.disabled=this.disabled;if(!this.summaryExpanded&&this.summaryTagRenderer&&summaryTotals&&!this.renderingSummaryTag){const context=this.summaryTagContext(values,summaryTotals),staged=el('span','xv-choice-summary-content');this.renderingSummaryTag=true;try{this.renderChoicePresentation(staged,()=>this.summaryTagRenderer!(context),title)}finally{this.renderingSummaryTag=false}if(!currentPaint())return;toggle.replaceChildren(staged)}(largeNav??this.chips).append(toggle);if(summaryFocused)toggle.focus({preventScroll:true})}
   if(large&&this.opts.paged?.resolveValues){
    const missing=values.reduce<number>((count,id)=>count+(this.known.has(id)?0:1),0);if(missing){const load=button('Tải tên '+missing+' mục',()=>void this.resolveSelection(),'xv-btn xv-choice-summary xv-selection-resolve');load.dataset.xvResolveLabels='true';load.dataset.xvChipAction='resolve';load.disabled=this.disabled||this.resolutionPending;this.chips.append(load)}
   }
   if(focusedAction){const target=this.chips.querySelector<HTMLButtonElement>('[data-xv-chip-action="'+focusedAction+'"]');if(target&&!target.disabled)target.focus({preventScroll:true});else this.chips.querySelector<HTMLButtonElement>('.xv-selection-nav button:not(:disabled),.xv-choice-summary:not(:disabled)')?.focus({preventScroll:true})}
  }
  if(!currentPaint())return;if(preserveInput&&!this.popupFilter){this.input.value=current;if(selectionStart!==null&&selectionEnd!==null)this.input.setSelectionRange(selectionStart,selectionEnd)}else{this.restoreInput();if(selectedAll&&!this.popupFilter)this.input.select()}
  if(this.clearTrigger){this.clearTrigger.hidden=this.fieldMode()?this.selectedTextId===undefined&&!this.fieldText:Array.isArray(this.state)?!this.state.length:this.state===null||this.state==='';this.clearTrigger.disabled=this.disabled||this.readOnly}
  this.control.dataset.xvDisabled=String(this.disabled);this.renderValueTemplate();this.renderNullOption();this.syncFieldInput();
 }
 private summaryTagTotals():{currentTotal:number|null;maxTotal:number|null}{
  let currentTotal:number|null=null,verifiedTotal:number|null=null;const remote=!!(this.opts.read||this.opts.paged);
  if(!this.cascadeBlocked){if(!remote){verifiedTotal=this.base.length;currentTotal=this.searched?this.visible.length:this.base.length}
   else if(!this.loading&&!this.failure&&this.footerStatus==='ready'){verifiedTotal=this.range?.total??this.pageTotal??(this.opts.read?this.visible.length:null);currentTotal=verifiedTotal===null?null:this.acceptedTerm?this.range?.choices().length??this.visible.length:verifiedTotal}}
  if(verifiedTotal!==null)this.summaryMaxTotal=Math.max(this.summaryMaxTotal??0,verifiedTotal);return {currentTotal,maxTotal:this.summaryMaxTotal}
 }
 private summaryTagContext(values:readonly ChoiceValue[],totals:ReturnType<ChoiceWidget<V>['summaryTagTotals']>):ChoiceTagSummaryContext{
  const scope=this.opts.cascadeFrom&&!this.opts.paged?new Set(this.base.map(c=>c.value)):undefined,refs=values.map(id=>this.rawChoiceReference(id,scope)),copy=Object.freeze([...values]);let items:readonly (ChoiceRawRecord|undefined)[]|undefined;
  return Object.freeze({values:copy,...totals,selectionCount:copy.length,resolvedCount:refs.reduce<number>((n,ref)=>n+(ref===undefined?0:1),0),get dataItems(){return items??=Object.freeze(refs.map(ref=>ref!==undefined&&typeof ref==='object'?structuredClone(ref):ref))}})
 }
 /** Detached configured label metadata; never a dataItem or resolved business ID. */
 getOptionLabel():ChoiceOptionLabelContext|undefined{return this.destroyed||!this.optionLabelContext?undefined:structuredClone(this.optionLabelContext)}
 private optionLabelPresentation(view:ChoiceOptionLabelTemplateContext['view']):ChoiceContent{
  const context=this.getOptionLabel(),template=this.opts.optionLabelTemplate;
  if(!context||template===undefined)return this.optionLabelText??'';
  const data=context.model??context.label,ctx:ChoiceOptionLabelTemplateContext={...context,view,data};return typeof template==='function'?choicePresentationContent(template(ctx),data,ctx):renderChoiceDataPresentation(template,data,ctx,context.label)
 }
 private renderChoicePresentation(host:HTMLElement,render:()=>ChoiceContent,fallback:string){
  try{const node=render();if(typeof node==='string'){if(node.length>32768)throw RangeError('Choice presentation text exceeds bounds');host.textContent=node}else if(node instanceof Node)host.append(cloneChoicePresentation(node));else throw TypeError('Choice presentation must return text or Node')}
  catch(error){host.textContent=fallback;this.reportChoice(error)}
 }
 private renderValueTemplate(){
  const host=this.valueDisplay;if(!host||this.destroyed)return;const val=this.state as ChoiceValue|null,epoch=++this.valueTemplateEpoch,staged=el('span');
  if(this.renderingValueTemplate){this.control.dataset.xvValueTemplate='false';host.replaceChildren();return}
  const label=this.getOptionLabel(),mappedLabel=val===null&&label?.modelValue!==null&&label?.modelValue!==undefined;
  // The mapped object may be rendered by valueTemplate while the committed
  // empty value remains null. Legacy string/{label} keeps its old closed view.
  const valueTemplate=val!==null||mappedLabel?this.opts.valueTemplate:undefined;
  const template=valueTemplate??(val===null?this.opts.optionLabelTemplate:undefined);
  this.renderingValueTemplate=true;try{if(template!==undefined){
   if(valueTemplate!==undefined){
    const known=val===null?undefined:this.known.get(val),item:Choice=val===null?{value:label!.modelValue!,label:label!.label}:known??{value:val,label:this.label(val)};
    const model=val===null?label!.model:known?this.getRecord(val)??null:null,data=val===null?label!.model??label!.label:known?model??this.rawChoiceRecord(val):undefined;
    const context:ChoiceValueTemplateContext=val===null?{kind:'optionLabel',value:null,model,data}:{kind:known?'item':'unresolved',value:val,model,data};
    this.renderChoicePresentation(staged,()=>typeof valueTemplate==='function'?choicePresentationContent(valueTemplate({...item},context),item,context):hasChoiceRecordPresentation(valueTemplate)?renderChoiceDataPresentation(valueTemplate,data,context,item.label):renderChoiceDataPresentation(valueTemplate,item,context,item.label),item.label)
   }else this.renderChoicePresentation(staged,()=>this.optionLabelPresentation('value'),this.optionLabelText??'')
  }}finally{this.renderingValueTemplate=false}
  // User renderer may synchronously change value/source or dispose the widget.
  if(this.destroyed||epoch!==this.valueTemplateEpoch||this.state!==val||host!==this.valueDisplay)return;
  this.control.dataset.xvValueTemplate=String(template!==undefined);host.replaceChildren(...staged.childNodes)
 }
 private optionLabelAvailable():boolean{if(!this.optionLabelRow)return false;if(this.opts.optionLabelMode!=='whenData')return true;if(this.loading||this.failure||this.cascadeBlocked)return false;if(this.opts.paged)return this.pageTotal!==null&&this.pageTotal>0;return this.opts.read?(this.searched&&this.visible.length>0):(this.searched?this.visible:this.base).length>0}
 private renderNullOption(){const row=this.optionLabelRow;if(!row)return;const available=this.optionLabelAvailable();row.hidden=!available;row.style.display=available?'':'none';if(!available){this.optionLabelActive=false;if(this.activeSearchInput().getAttribute('aria-activedescendant')===row.id)this.activeSearchInput().removeAttribute('aria-activedescendant')}row.setAttribute('aria-selected',String(this.state===null));row.setAttribute('aria-disabled',String(this.disabled||this.readOnly));row.dataset.active=String(this.optionLabelActive);if(this.optionLabelActive)this.activeSearchInput().setAttribute('aria-activedescendant',row.id)}
 private chooseEmpty(){if(!this.optionLabelRow||!this.optionLabelAvailable()||this.disabled||this.readOnly||!this.pop.open||!this.allowUserChoice(null,this.optionLabelRow))return;this.clear(true);if(this.popupFilter)this.focusCurrentChoice();else this.input.focus()}
 /** A cancellable synchronous event, fenced against callback-driven state/source/popup mutations. */
 private allowUserChoice(data:Choice|null,node?:HTMLElement):boolean{
  if(this.selecting||this.bulkSelecting||this.destroyed||this.disabled||this.readOnly||!this.pop.open)return false;
  const selected=this.state,selectedId=this.selectedTextId,epoch=this.requestId;
  const item=node??(data?this.renderedOptions.find(n=>this.renderedOptionItems.get(n)?.item===data):this.optionLabelRow);
  const current=()=>!this.destroyed&&!this.disabled&&!this.readOnly&&this.pop.open&&this.requestId===epoch&&this.state===selected&&this.selectedTextId===selectedId&&(!item||(data===null?item===this.optionLabelRow&&item.isConnected:this.optionReference(item)?.item===data));
  // Older callbacks receive detached Choice, unchanged. The native event requires an owned rendered node.
  if(this.opts.onSelecting&&(!item||!current()))return false;
  this.selecting=true;let prevented=false;
  try{
   if(this.opts.onSelecting&&item){const event:ChoiceSelectingEvent={sender:this,item,dataItem:data&&{...data},get defaultPrevented(){return prevented},preventDefault(){prevented=true}};if(this.opts.onSelecting(event)===false||prevented)return false}
   if(item&&!current())return false;
   if(data&&this.opts.onSelect?.({...data})===false)return false;
   return item?current():!this.destroyed&&!this.disabled&&!this.readOnly&&this.pop.open&&this.requestId===epoch&&this.state===selected&&this.selectedTextId===selectedId;
  }catch(error){this.reportChoice(error);return false}finally{this.selecting=false}
 }
 private activateEmpty(){if(!this.optionLabelAvailable())return;this.cancelLocate();this.optionLabelActive=true;this.index=-1;this.highlightPending=false;this.renderOptions()}
 private optionLabelKeyboard(e:KeyboardEvent):boolean{
  if(!this.optionLabelAvailable())return false;
  if(e.key==='ArrowUp'&&e.altKey){e.preventDefault();if(!this.pop.open)this.open();if(this.pop.open)this.activateEmpty();return true}
  if(e.key==='Enter'&&this.pop.open&&this.optionLabelActive){e.preventDefault();this.chooseEmpty();return true}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return false;
  if(!this.pop.open){if(e.key==='ArrowDown'){e.preventDefault();this.open();if(this.pop.open)this.activateEmpty();return true}return false}
  if(this.optionLabelActive){if(!this.visible.some(x=>!x.disabled)){e.preventDefault();return true}this.optionLabelActive=false;this.index=-1;return false}
  if(e.key==='ArrowDown'&&this.index===-1&&(!this.range||this.rangeFirst===0)){e.preventDefault();this.activateEmpty();return true}
  if(e.key==='ArrowUp'&&this.index>=0&&(!this.range||this.rangeFirst===0)){let prior=false;if(this.range){for(let i=0;i<this.index;i++){const row=this.range.itemAt(i);if(!row||!row.disabled){prior=true;break}}}else prior=this.visible.slice(0,this.index).some(x=>!x.disabled);if(!prior){e.preventDefault();this.activateEmpty();return true}}
  return false
 }
 /** Literal separators, longest match first, canonical first configured delimiter. */
 private normalizeTokens(raw:string,start=raw.length,end=start){
  if(!this.separators.length)return {text:raw,start,end};
  const canonical=this.separators[0],order=[...this.separators].sort((a,b)=>b.length-a.length);let text='',i=0;const positions=[0];
  while(i<raw.length){const match=order.find(separator=>raw.startsWith(separator,i));if(match){text+=canonical;for(let j=0;j<match.length;j++)positions[++i]=text.length}else {text+=raw[i];positions[++i]=text.length}}
  return {text,start:positions[Math.max(0,Math.min(raw.length,start))],end:positions[Math.max(0,Math.min(raw.length,end))]};
 }
 private tokenParts(raw:string,caret=raw.length){
  const d=this.separators[0];if(!d)return {before:'',token:raw,after:''};
  let start=0,next=raw.indexOf(d);while(next>=0&&next+d.length<=caret){start=next+d.length;next=raw.indexOf(d,start)}
  // A caret inside a delimiter belongs to the preceding token.
  const end=next<0?raw.length:next;return {before:raw.slice(0,start),token:raw.slice(start,end),after:raw.slice(end)};
 }
 private selectedText(item:Choice){
  if(!this.separators.length)return item.label;
  const raw=this.suggestion?.term??this.input.value,part=this.tokenParts(raw,this.suggestion?.caret??(this.pop.open&&raw===this.acceptedInput?this.acceptedCaret:raw.length));
  return part.before+item.label+(part.after||this.separators[0]);
 }
 private allowedSearch(term:string){return this.opts.filter==='none'||term.length>=(this.opts.minLength??0)||term===''&&this.opts.enforceMinLength===false}
 private cancelSuggestion(restore:boolean){this.suggestPending=undefined;const preview=this.suggestion;this.suggestion=undefined;if(restore&&preview&&this.input.value===preview.text){this.input.value=preview.term;this.input.setSelectionRange(preview.caret,preview.caret);this.syncFieldInput()}}
 private textChoice(){return this.mode==='autocomplete'||this.mode==='combo'}
 /** Explicit committed suggestion: set the text value silently and select the entire text.
  * The historical one-argument preview remains uncommitted; use {commit:true}
  * for the documented migration behavior. No provider reads are implied.
  */
 suggest(text:string,options?:{commit:boolean}):boolean{if(!this.textChoice())throw TypeError('suggest is only available on text choices');if(this.disabled||this.readOnly||this.destroyed)return false;if(typeof text!=='string'||text.length>1000)throw RangeError('Invalid suggestion');if(options!==undefined&&(!options||typeof options!=='object'||typeof options.commit!=='boolean'))throw TypeError('Invalid suggestion mode');
 if(options?.commit){
  this.cancelSuggestion(true);this.delay.cancel();this.ctl?.abort();const canceled=++this.requestId;const wasPending=this.loading||!!this.range;this.dropRange();this.editingTerm=false;
  if(wasPending){this.loading=false;this.failure=false;this.visible=[];this.pageTotal=null;this.pageError=null;this.updateFooter('unbound','');if(this.destroyed||this.requestId!==canceled)return false}
  if(this.fieldMode()){const matches=[...this.known.values()].filter(item=>item.label===text&&!item.disabled);if(matches.length===1&&!this.cascadeBlocked)this.applyValue(matches[0].value as V,false,matches[0],'programmatic',true);else this.commitMappedText(text,false,'programmatic')}
  else this.setChoiceValue(text as V,false,'programmatic');
  if(!this.destroyed&&!this.disabled&&!this.readOnly)this.input.setSelectionRange(0,this.input.value.length);return !this.destroyed
 }
 this.cancelSuggestion(true);const term=this.input.value,caret=this.input.selectionStart??term.length,part=this.tokenParts(term,caret);const start=part.before.length+(matchesChoice(text,part.token,'startswith',this.opts.ignoreCase!==false,this.sourceAccentLocale)?Math.min(part.token.length,text.length):0),end=part.before.length+text.length;text=part.before+text+part.after;this.input.value=text;this.input.setSelectionRange(start,end);this.suggestion={term,text,start,end,caret};this.syncFieldInput();return true}
 private applySearchPresentation(){
  if(!this.pop.open||this.failure||this.loading||this.destroyed||!this.highlightPending&&this.suggestPending===undefined)return;
  const store=this.range;if(store&&store.total===null)return;if(store&&this.rangeFirst!==0){this.highlightPending=false;this.suggestPending=undefined;return}
  const total=store?Math.min(store.total!,this.take()):this.visible.length;
  const itemAt=(i:number)=>store?store.itemAt(i):this.visible[i];
  if(store&&total>0&&!itemAt(0))return;
  const find=(predicate:(item:Choice)=>boolean)=>{for(let i=0;i<total;i++){const item=itemAt(i);if(!item)break;if(!this.optionUnavailable(item)&&predicate(item))return {item,index:i}}};
  const highlight=(index:number)=>{this.optionLabelActive=false;this.index=index;const h=store?.config.itemHeight??this.virtual?.itemHeight;if(h&&this.index*h>=this.list.scrollTop+this.list.clientHeight)this.list.scrollTop=this.index*h;this.renderOptions();this.list.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'})};
  if(this.highlightPending){this.highlightPending=false;const first=find(()=>true);if(first)highlight(first.index)}
  const term=this.suggestPending;if(term===undefined)return;this.suggestPending=undefined;
  const caret=this.input.selectionStart??this.input.value.length,part=this.tokenParts(this.input.value,caret);if(!this.opts.suggest||!this.textChoice()||!term||!this.editingTerm||this.acceptedTerm!==term||document.activeElement!==this.input||this.input.value!==this.acceptedInput||caret!==this.acceptedCaret||part.token!==term||caret!==part.before.length+part.token.length||this.input.selectionEnd!==caret)return;
  const commit=this.opts.suggestMode==='commit';
  const next=find(item=>(commit?item.label.length>=term.length:item.label.length>term.length)&&matchesChoice(item.label,term,'startswith',this.opts.ignoreCase!==false,this.sourceAccentLocale));
  if(next&&next.item.label.length<=1000){
   if(!commit){this.suggest(next.item.label);if(this.opts.highlightFirst&&this.index!==next.index)highlight(next.index);return}
   // The accepted search owns the exact candidate. Commit silently without
   // running the imperative suggest() path, which would abort this very read.
   const request=this.requestId,text=part.before+next.item.label+part.after;
   this.editingTerm=false;
   this.applyValue((this.fieldMode()?next.item.value:text) as V,false,next.item,'programmatic',true);
   if(this.destroyed||this.disabled||this.readOnly||request!==this.requestId||!this.pop.open||this.input.value!==text||(!this.separators.length&&!this.selected(next.item)))return;
   const start=part.before.length+term.length,end=part.before.length+next.item.label.length;
   this.input.setSelectionRange(start,end);this.syncFieldInput();
   if(this.opts.highlightFirst&&this.index!==next.index)highlight(next.index)
  }
 }
 private allowOpening():boolean{
  if(this.destroyed||this.disabled||this.readOnly||this.opening)return false;
  if(this.pop.open)return true;
  if(!this.opts.onOpening)return true;
  const epoch=this.requestId,state=this.state;this.opening=true;
  try{return permitOpening<ChoiceWidget<any>>(this,'suggestions',this.opts.onOpening)&&!this.destroyed&&!this.disabled&&!this.readOnly&&this.requestId===epoch&&this.state===state&&!this.pop.open}catch(error){this.reportChoice(error);return false}finally{this.opening=false}
 }
 private handleInput(allowSuggestion=false){if(this.disabled||this.readOnly||this.destroyed)return;const input=this.activeSearchInput();if(this.opts.filter==='none'){if(!this.textChoice()){this.restoreInput();return}this.cancelInitialIndex();this.cancelSuggestion(false);this.editingTerm=true;this.index=-1;this.highlightPending=false;this.suggestPending=undefined;this.optionLabelActive=false;const raw=this.normalizeTokens(input.value,input.selectionStart??input.value.length,input.selectionEnd??input.value.length);if(raw.text!==input.value){input.value=raw.text;input.setSelectionRange(raw.start,raw.end)}this.acceptedInput=raw.text;this.acceptedCaret=raw.start;if(this.opts.unfilteredSearch==='prefix'&&this.mode==='combo'){if(!this.pop.open&&raw.text)this.open();if(this.pop.open){if((this.opts.paged||this.opts.read)&&raw.text&&(this.opts.debounceMs??300)>0)this.prefixDelay?.(raw.text);else void this.navigatePrefix(raw.text,'highlight')}}else if(this.pop.open)this.renderOptions();return}if(!this.allowOpening()){if(!this.textChoice()&&!this.destroyed)this.restoreInput();return}this.cancelInitialIndex();this.cancelSuggestion(false);const normalized=this.normalizeTokens(input.value,input.selectionStart??input.value.length,input.selectionEnd??input.value.length);if(normalized.text!==input.value){input.value=normalized.text;input.setSelectionRange(normalized.start,normalized.end)}const term=this.tokenParts(normalized.text,normalized.start).token;if(!this.acceptSearch(term)){input.value=this.pop.open?(this.separators.length?this.acceptedInput:this.acceptedTerm):this.mode==='multi'?'':this.text();return}this.acceptedInput=normalized.text;this.acceptedCaret=normalized.start;this.suggestPending=allowSuggestion&&this.opts.suggest&&term&&normalized.start===normalized.end&&normalized.start===this.tokenParts(normalized.text,normalized.start).before.length+term.length?term:undefined;this.editingTerm=true;this.dropRange();this.ctl?.abort();this.requestId++;this.index=-1;this.highlightPending=false;this.searched=true;this.visible=[];this.loading=true;this.failure=false;this.pageTotal=null;this.pageOffset=0;this.pageError=null;this.list.scrollTop=0;if(!this.show())return;this.renderOptions();const pendingRequest=this.requestId;this.updateFooter(this.allowedSearch(term)?'loading':'gated',term);if(this.destroyed||this.requestId!==pendingRequest)return;if(this.allowedSearch(term))this.delay(term);else{this.delay.cancel();void this.requestChoices(term,0)}}
 private commitText(confirm=false){if(this.destroyed||this.disabled||this.readOnly||this.composing||!this.textChoice())return;const p=this.suggestion,raw=!confirm&&p&&this.input.value===p.text&&this.input.selectionStart===p.start&&this.input.selectionEnd===p.end?p.term:this.input.value;this.cancelSuggestion(false);if(this.fieldMode()){
  if(raw===this.fieldText&&this.fieldKind!=='pending'){this.input.value=raw;this.syncFieldInput();return}
  const matches=!this.opts.paged&&!this.opts.read&&raw?this.base.filter(row=>row.label===raw):[],item=matches.length===1&&!matches[0].disabled?matches[0]:undefined;
  if(item)this.applyValue(item.value as V,true,item,'input',true);else this.commitMappedText(raw,true,'input');return
 }this.setChoiceValue(raw as V,true,'input')}
 private commitMappedText(text:string,emit:boolean,source:ChoiceChangeSource){
  if(text.length>1000){this.restoreInput();this.reportChoice(RangeError('Mapped ComboBox text exceeds bounds'));return}
  this.applyValue((text&&this.opts.syncValueAndText!==false?text:null) as V,emit,null,source,true,text)
 }
 private nonePrefix(term:string,retrySingle=true){
  if(!term||!this.pop.open||this.loading||this.failure)return;
  const store=this.range,first=store?this.rangeFirst:0,end=store?this.rangeEnd:this.visible.length;
  const find=(prefix:string)=>{for(let i=first;i<end;i++){const candidate=store?store.itemAt(i):this.visible[i];if(candidate&&!this.optionUnavailable(candidate)&&matchesChoice(candidate.label,prefix,'startswith',this.opts.ignoreCase!==false,this.sourceAccentLocale))return i}return -1};
  let next=find(term);if(next<0&&retrySingle&&term.length>1){this.prefixText=Array.from(term).at(-1)??'';next=find(this.prefixText)}
  if(next<0){if(this.opts.unfilteredSearch==='prefix'){this.index=-1;this.optionLabelActive=false;this.highlightPending=false;this.renderOptions()}return}this.optionLabelActive=false;this.index=next;this.highlightPending=false;const height=store?.config.itemHeight??this.virtual?.itemHeight;if(height){const top=next*height,view=this.list.clientHeight||this.virtual?.maxHeight||280;if(top<this.list.scrollTop)this.list.scrollTop=top;else if(top+height>this.list.scrollTop+view)this.list.scrollTop=top+height-view}this.renderOptions();this.list.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'});return store?store.itemAt(next):this.visible[next];
 }
 private cancelPrefix(){this.prefixDelay?.cancel();this.prefixCtl?.abort();this.prefixCtl=undefined}
 private async navigatePrefix(term:string,intent:'highlight'|'silent'|'user',retrySingle=false):Promise<void>{
  this.cancelPrefix();this.cancelLocate();if(!this.pop.open||this.destroyed||this.disabled||this.readOnly||this.cascadeBlocked)return;
  if(!term||term.length>1000){this.index=-1;this.highlightPending=false;this.renderOptions();return}
  const ctl=new AbortController(),source=this.opts.paged,reader=this.opts.read;this.prefixCtl=ctl;let request=this.requestId;
  const current=()=>!ctl.signal.aborted&&this.prefixCtl===ctl&&!this.destroyed&&!this.disabled&&!this.readOnly&&!this.cascadeBlocked&&this.pop.open&&this.requestId===request&&this.opts.paged===source&&this.opts.read===reader;
  const matchesPrefix=(row:Choice,prefix=term)=>!this.optionUnavailable(row)&&matchesChoice(row.label,prefix,'startswith',this.opts.ignoreCase!==false,this.sourceAccentLocale);
  try{
   if(this.loading&&this.bindingTask)await this.readInitialBounded(ctl.signal,()=>this.bindingTask!,'Unfiltered choice binding');if(!current()||this.loading||this.failure)return;
   if(reader&&this.visible.length>INITIAL_LOOKUP_LIMIT)throw RangeError('Unfiltered prefix requires complete callback result (max 10000)');
   let item:Choice|undefined;
   if(source?.scroll){
    const store=this.range,revision=store?.revision,total=store?.total;if(!store||!revision||total===null||total===undefined||store.error)return;
    const validRange=()=>current()&&this.range===store&&store.revision===revision&&store.total===total&&!store.error;
    const first=()=>{let complete=true;for(let i=0;i<Math.min(total,store.query.take);i++){const row=store.itemAt(i);if(!row){complete=false;break}if(matchesPrefix(row))return {index:i,complete:true}}return {index:null,complete:complete&&total<=store.query.take}};
    let found=first(),index=found.index;
    if(index===null&&!found.complete){
     const locate=source.locatePrefix;if(!locate)throw Error('Unloaded prefix requires an explicit locator');const query={...store.query,revision,offset:0};
     const lookup=()=>this.readInitialBounded(ctl.signal,signal=>locate(term,{...query,...(query.cascade?{cascade:{...query.cascade}}:{})},signal),'Unfiltered choice prefix');
     let result=await lookup();if(!validRange())return;
     const checked=()=>{if(!result||result.revision!==revision||result.index!==null&&(!Number.isSafeInteger(result.index)||result.index<0||result.index>=total))throw Error('Invalid unfiltered prefix location')};checked();
     if(result.index===null&&retrySingle&&term.length>1){this.prefixText=term=Array.from(term).at(-1)??'';result=await lookup();if(!validRange())return;checked()}
     index=result.index;
    }else if(index===null&&retrySingle&&term.length>1){this.prefixText=term=Array.from(term).at(-1)??'';found=first();index=found.index}
    if(index===null){this.index=-1;this.highlightPending=false;this.renderOptions();return}
    item=store.itemAt(index);let primed=false;
    if(!item){const offset=Math.floor(index/store.query.take)*store.query.take,target={...store.query,offset,revision};const page=validateChoicePage(await this.readInitialBounded(ctl.signal,signal=>source.read({...target,...(target.cascade?{cascade:{...target.cascade}}:{})},signal),'Unfiltered prefix range'),target);if(!validRange())return;if(page.revision!==revision||page.total!==total)throw Error('Unfiltered prefix range revision changed');const candidate=page.items[index-offset];if(!candidate||!matchesPrefix(candidate))throw Error('Unfiltered prefix locator does not match verified row');primed=store.primePrefixPage(offset,page);item=store.itemAt(index)}
    if(!item||!matchesPrefix(item)||!validRange())throw Error('Unfiltered prefix locator does not match verified row');
    this.index=index;this.optionLabelActive=false;this.highlightPending=false;this.list.scrollTop=index*store.config.itemHeight;if(primed)this.acceptRange(store);else this.renderOptions();if(!validRange()||this.index!==index||store.itemAt(index)!==item)return;
   }else if(!source||this.pageOffset===0&&(this.visible.some(row=>matchesPrefix(row))||this.pageTotal===this.visible.length)){item=this.nonePrefix(term,retrySingle)}
   else{
    const revision=this.pageRevision,total=this.pageTotal;if(!revision||total===null)throw Error('Unfiltered prefix locator requires verified page revision');
    const locate=source.locatePrefix;if(!locate)throw Error('Unloaded prefix requires an explicit locator');const query={...this.query('',0),revision};
    const lookup=()=>this.readInitialBounded(ctl.signal,signal=>locate(term,{...query,...(query.cascade?{cascade:{...query.cascade}}:{})},signal),'Unfiltered choice prefix');let result=await lookup();if(!current())return;const checked=()=>{if(!result||result.revision!==revision||result.index!==null&&(!Number.isSafeInteger(result.index)||result.index<0||result.index>=total))throw Error('Invalid unfiltered prefix location')};checked();if(result.index===null&&retrySingle&&term.length>1){this.prefixText=term=Array.from(term).at(-1)??'';result=await lookup();if(!current())return;checked()}
    if(result.index===null){this.index=-1;this.highlightPending=false;this.renderOptions();return}
    const offset=Math.floor(result.index/this.take())*this.take();
    if(offset!==this.pageOffset){
     const target={...query,offset};const page=validateChoicePage(await this.readInitialBounded(ctl.signal,signal=>source.read({...target,...(target.cascade?{cascade:{...target.cascade}}:{})},signal),'Unfiltered prefix page'),target);if(!current())return;
     if(page.revision!==revision||page.total!==total)throw Error('Unfiltered prefix page revision changed');
     const candidate=page.items[result.index-offset];if(!candidate||!matchesPrefix(candidate))throw Error('Unfiltered prefix locator does not match verified row');
     this.ctl?.abort();request=++this.requestId;this.visible=page.items;this.pageOffset=offset;this.pageTotal=page.total;this.pageRevision=page.revision;this.pageError=null;this.loading=false;this.failure=false;this.list.scrollTop=0;this.remember(page.items);this.renderValue(this.editingTerm);if(this.notifyBinding()&&this.textChoice())this.notifyValue();if(!current())return;
     this.index=result.index-offset;this.optionLabelActive=false;this.highlightPending=false;if(this.virtual)this.list.scrollTop=this.index*this.virtual.itemHeight;this.renderOptions();if(!current())return;this.updateFooter('ready','',true);if(!current())return;this.emitChoiceBinding();if(!current())return;
    }
    item=this.visible[result.index-offset];if(!item||!matchesPrefix(item))throw Error('Unfiltered prefix locator does not match verified row');
    this.index=result.index-offset;this.optionLabelActive=false;this.highlightPending=false;if(this.virtual)this.list.scrollTop=this.index*this.virtual.itemHeight;this.renderOptions();this.list.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'});
   }
   if(!current()||!item)return;
   if(intent==='user'){this.prefixCtl=undefined;this.choose(item)}else if(intent==='silent'){this.prefixCtl=undefined;this.applyValue(item.value as V,false,item);if(!this.destroyed&&this.requestId===request)this.pop.hide(false,'selection')}
  }catch(error){if(current()){this.index=-1;this.highlightPending=false;this.renderOptions();this.reportChoice(error)}}finally{if(this.prefixCtl===ctl)this.prefixCtl=undefined}
 }
 private noneKeyboard(e:KeyboardEvent){
  if(this.opts.filter!=='none'||this.textChoice()||e.ctrlKey||e.metaKey||e.altKey||Array.from(e.key).length!==1)return false;
  if(e.key===' '){e.preventDefault();if(!this.pop.open)this.open();return true}
  e.preventDefault();const wasOpen=this.pop.open;if(!wasOpen)this.open();if(!this.pop.open)return true;const now=Date.now();this.prefixText=now-this.prefixAt<800?(this.prefixText+e.key).slice(-32):e.key;this.prefixAt=now;if(this.opts.unfilteredSearch==='prefix')void this.navigatePrefix(this.prefixText,!wasOpen&&this.mode==='dropdown'?'user':'highlight',true);else this.nonePrefix(this.prefixText);return true;
 }
 private keyboard(e:KeyboardEvent){if(this.composing||e.isComposing||e.keyCode===229||this.disabled||this.readOnly)return;try{if(this.opts.onKeyDown?.(e)===false||e.defaultPrevented){e.preventDefault();return}}catch(error){e.preventDefault();this.reportChoice(error);return}this.cancelPrefix();this.cancelLocate();if(this.popupFilter&&e.target===this.input&&!this.pop.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
 if(e.key==='Enter'||e.key===' '){e.preventDefault();this.open();return}
 if(Array.from(e.key).length===1){e.preventDefault();void this.search(e.key);return}
 }if(this.noneKeyboard(e))return;if(this.optionLabelKeyboard(e))return;if(this.suggestion&&(e.key==='ArrowRight'||e.key==='End'||e.key==='Tab'&&this.pop.isAdaptive)){this.suggestion=undefined;}if(['ArrowDown','ArrowUp','PageUp','PageDown'].includes(e.key))this.highlightPending=false;if(this.opts.paged?.scroll&&this.rangeKeyboard(e))return;if(this.opts.paged&&this.pop.open&&['PageUp','PageDown'].includes(e.key)){e.preventDefault();if(this.pageTotal!==null&&!this.loading&&!this.failure){const next=this.pageOffset+(e.key==='PageDown'?1:-1)*this.take();if(next>=0&&next<this.pageTotal)void this.requestChoices(this.acceptedTerm,next)}return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const wasOpen=this.pop.open;if(!wasOpen)this.open();if(!this.pop.open)return;if(!wasOpen&&e.key==='ArrowDown'&&this.index>=0&&this.opts.highlightFirst)return;if(this.visible.length){const dir=e.key==='ArrowDown'?1:-1;let i=this.index<0&&dir<0?0:this.index;this.index=-1;for(let n=0;n<this.visible.length;n++){i=(i+dir+this.visible.length)%this.visible.length;if(!this.optionUnavailable(this.visible[i])){this.index=i;break}}if(this.virtual&&this.index>=0){const rowTop=this.index*this.virtual.itemHeight,view=this.list.clientHeight||this.virtual.maxHeight;if(rowTop<this.list.scrollTop)this.list.scrollTop=rowTop;else if(rowTop+this.virtual.itemHeight>this.list.scrollTop+view)this.list.scrollTop=rowTop+this.virtual.itemHeight-view}this.renderOptions();this.list.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'})}}else if(e.key==='Enter'){e.preventDefault();if(this.pop.open&&this.visible[this.index]&&!this.optionUnavailable(this.visible[this.index]))this.choose(this.visible[this.index]);else{this.commitText(true);this.pop.hide(false,'keyboard')}}else if(e.key==='Escape'){if(this.pop.open){e.preventDefault();e.stopPropagation()}if(!this.pop.open&&this.suggestion)this.restoreInput();this.pop.hide(false,'keyboard')}else if(e.key==='Tab'){if(!this.pop.isAdaptive){const first=!e.shiftKey&&this.pop.open?this.headerFocusable()[0]:undefined;if(first){e.preventDefault();first.focus();return}this.commitText(true);this.pop.hide(false,'keyboard')}}else if(e.key==='Backspace'&&this.mode==='multi'&&!this.input.value){const values=this.state as ChoiceValue[];if(values.length)this.deselect(values.at(-1)!,true)}}
 private show(){if(!this.pop.open){this.pop.show((reason,focusWasInside)=>{this.input.setAttribute('aria-expanded','false');this.activeSearchInput().removeAttribute('aria-activedescendant');this.cancelPrefix();this.ctl?.abort();this.delay.cancel();this.requestId++;const keepRange=this.reusableFirstRange();const keepBulk=this.opts.openMode==='reuse'&&!!this.completeBulkPage&&this.acceptedTerm===''&&this.pageOffset===0&&!this.loading&&!this.failure&&this.footerStatus==='ready'&&(!this.opts.paged?.scroll||keepRange);if(this.opts.paged?.scroll&&!keepRange){this.dropRange();this.visible=[];this.pageTotal=null;this.pageError=null;this.failure=false;this.remember([])}this.loading=false;this.editingTerm=false;this.highlightPending=false;this.prefixText='';this.prefixAt=0;if(!keepBulk)this.completeBulkPage=undefined;if(this.popupFilter){this.popupFilter.value='';this.acceptedTerm='';this.acceptedInput='';this.acceptedCaret=0;this.pageOffset=0;this.composing=false;if(focusWasInside&&reason!=='outside'&&reason!=='backdrop'&&!this.disabled&&!this.readOnly&&!this.destroyed)this.focusWithoutOpen()}if(!this.updatingFields||!this.textChoice())this.restoreInput();this.reflectChoicePlaceholder();if(this.footerStatus==='loading'||this.opts.paged?.scroll&&!keepRange)this.updateFooter('unbound','');this.opts.onClose?.()},reason=>{try{return permitClosing<ChoiceWidget<any>>(this,'suggestions',reason,this.opts.onClosing)}catch(error){this.reportChoice(error);return false}});this.input.setAttribute('aria-expanded','true');this.reflectChoicePlaceholder();this.mountHeader();if(!this.destroyed&&this.pop.open){this.pop.position();this.opts.onOpen?.()}}return !this.destroyed&&this.pop.open}
 open(){
  if(this.pop.open||!this.allowOpening())return;
  const term=this.separators.length?this.tokenParts(this.input.value,this.input.selectionStart??this.input.value.length).token:'';
  const previousTerm=this.acceptedTerm,request=this.requestId,deferred=this.deferInitialBinding();
  if(!this.acceptSearch(term))return;
  this.acceptedInput=this.input.value;this.acceptedCaret=this.input.selectionStart??this.input.value.length;
  this.cancelInitialIndex();this.editingTerm=this.opts.filter==='none'&&this.textChoice()&&this.input.value!==this.text();this.cancelSuggestion(true);
  if(!this.show())return;
  // A bounded, verified first-page binding can be painted without repeating
  // the read. In-flight eager binding also continues instead of abort/restart.
  // Never reuse a filtered/other-page result, an invalidated source, error,
  // unresolved initial selection. For revisioned ranges, only the settled
  // first viewport (or its eager first read) is reusable.
  const eligible=this.opts.openMode==='reuse'&&!deferred&&!this.cascadeBlocked&&term===''&&this.pageOffset===0&&request===this.requestId;
  const ready=eligible&&(!this.opts.paged?.scroll||this.reusableFirstRange())&&this.readyOpenTerm===''&&this.readyOpenOffset===0&&this.footerStatus==='ready'&&!this.loading&&!this.failure;
  const pendingEager=eligible&&(!this.opts.paged?.scroll||!!this.range&&this.range.query.term===''&&!this.opts.paged.locateValue&&!this.directIndexMapper())&&this.opts.autoBind===true&&previousTerm===''&&this.footerStatus==='loading'&&this.loading;
  if(ready){this.index=-1;this.optionLabelActive=false;this.highlightPending=this.opts.highlightFirst===true;this.list.scrollTop=0;this.renderOptions();this.applySearchPresentation();if((this.opts.paged?.locateValue||this.directIndexMapper())&&this.opts.paged?.autoLocate!==false)void this.locateSelected();else this.refreshDirectDataItemOnOpen()}
  else if(pendingEager){this.highlightPending=this.opts.highlightFirst===true}
  else{const pending=this.requestChoices(term,0),epoch=this.locateEpoch;if((this.opts.paged?.locateValue||this.directIndexMapper())&&this.opts.paged?.autoLocate!==false)void pending.then(()=>{if(this.locateEpoch===epoch&&!this.destroyed)void this.locateSelected()});else if(this.directDataItemMode())void pending.then(()=>{if(this.locateEpoch===epoch&&!this.destroyed)this.refreshDirectDataItemOnOpen()})}
  this.focusCurrentChoice();if(!this.popupFilter&&!this.separators.length&&this.opts.filter!=='none')this.input.select()
 }
 close(){this.pop.hide()}
 private take(){return this.opts.paged?.pageSize??50}
 private query(term:string,offset=0):ChoiceQuery{return {term:this.opts.filter==='none'?'':term,offset,take:this.take(),filter:this.opts.filter==='none'?'contains':this.opts.filter??'contains',ignoreCase:this.opts.ignoreCase!==false,...(this.getCascadeFilter()?{cascade:this.getCascadeFilter()!}:{})}}
 private acceptSearch(term:string){if(this.opts.filter==='none'){this.acceptedTerm='';return true}if(typeof term!=='string'||term.length>1000)return false;const query=this.query(term);try{if(this.opts.onFiltering?.({...query})===false)return false}catch(error){this.reportChoice(error);return false}this.acceptedTerm=term;return true}
 private remember(items:readonly Choice[]){const selected=this.textChoice()&&this.selectedTextId!==undefined?[this.selectedTextId]:Array.isArray(this.state)?this.state:[this.state];const keep=new Map<ChoiceValue,Choice>();for(const c of this.base)keep.set(c.value,c);for(const v of selected)if(v!==null&&this.known.has(v))keep.set(v,this.known.get(v)!);for(const c of items)keep.set(c.value,c);this.known=keep;if(this.fieldMode()&&this.selectedTextId!==undefined){const item=keep.get(this.selectedTextId);if(item)this.fieldText=item.label}}
 private reportChoice(error:unknown){this.opts.onError?.(error instanceof Error?error:new Error(String(error)))}
 private updateFooter(status:ChoiceFooterContext['status'],term:string,force=false){
  this.footerStatus=status;if(status!=='ready'){this.readyOpenTerm=undefined;this.readyOpenOffset=undefined}
  if(this.summaryTagRenderer&&!this.destroyed){const request=this.requestId;this.renderValue(true);if(this.destroyed||request!==this.requestId)return}
  const host=this.footer,template=this.opts.footerTemplate;if(!host||typeof template!=='function'||this.destroyed)return;
  const source=this.opts.paged?.scroll?'range':this.opts.paged?'page':this.opts.read?'lookup':'local';
  const loaded=status==='ready'?(this.range?.choices().length??this.visible.length):0,total=status==='ready'?(this.range?.total??this.pageTotal??(source==='local'||source==='lookup'?loaded:null)):null;
  const key=JSON.stringify([status,term,source,total,loaded]);if(!force&&key===this.footerContextKey)return;this.footerContextKey=key;
  const epoch=++this.footerEpoch,context:ChoiceFooterContext=Object.freeze({instance:this,source,term,status,total,loaded});
  // Render to a detached staging element: a callback may replace the source,
  // begin a new request or dispose the widget. Never append its obsolete output.
  const staged=el('div');this.appendTemplate(staged,()=>template.call(this,context));
  if(this.destroyed||epoch!==this.footerEpoch)return;host.replaceChildren(...staged.childNodes);if(this.pop.open)this.pop.position();
 }
 private emitChoiceBinding(){
  if(this.destroyed||this.loading||this.failure)return;this.boundOnce=true;this.readyOpenTerm=this.acceptedTerm;this.readyOpenOffset=this.pageOffset;
  if(!this.opts.onDataBound)return;
  const items=this.getItems(),range=this.range?Object.freeze(this.getRangeState()):null;
  const event:ChoiceDataBoundEvent=Object.freeze({sender:this,items:Object.freeze(items.map(i=>Object.freeze({...i}))),source:range?'range':this.opts.paged?'page':this.opts.read?'lookup':'local',term:this.acceptedTerm,offset:range?.first??this.pageOffset,total:range?.total??this.pageTotal??items.length,range});
  try{this.opts.onDataBound.call(this,items,event)}catch(error){this.reportChoice(error)}
 }
 private requestChoices(term:string,offset=0,initial?:InitialChoiceIndex,force=false){this.cancelPrefix();const before=this.requestId,task=this.performChoiceRead(term,offset,initial,force);if(this.requestId===before+1)this.bindingTask=task;return task}
 private async performChoiceRead(term:string,offset=0,initial?:InitialChoiceIndex,force=false){if(this.destroyed||this.cascadeBlocked)return;if(this.opts.filter==='none')term='';this.dropRange();this.searched=true;this.acceptedTerm=term;this.ctl?.abort();const id=++this.requestId,ctl=new AbortController();this.ctl=ctl;this.pageOffset=offset;this.pageTotal=null;this.pageRevision=undefined;this.pageError=null;this.loading=!!(this.opts.read||this.opts.paged)&&(force||!!initial||this.allowedSearch(term));this.failure=false;this.index=-1;this.optionLabelActive=false;this.highlightPending=this.opts.highlightFirst===true&&this.pop.open;this.list.scrollTop=0;if(!force&&!initial&&!this.allowedSearch(term)){this.completeBulkPage=undefined;this.visible=[];this.loading=false;this.renderOptions();this.updateFooter('gated',term);return}if(this.opts.paged?.scroll){this.visible=[];this.renderOptions();this.updateFooter('loading',term);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;const config=rangeConfig(this.opts.paged,this.opts.height)!;const store=new ChoiceRangeStore(this.query(term),this.opts.paged.read,config,()=>this.acceptRange(store,initial));this.range=store;await store.start();return}if(this.opts.read||this.opts.paged){this.visible=[];this.renderOptions();this.updateFooter('loading',term);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;try{if(this.opts.paged){const reader=this.opts.paged.read,q=this.query(term,offset);const readPage=(signal:AbortSignal)=>reader({...q,...(q.cascade?{cascade:{...q.cascade}}:{})},signal);let result=validateChoicePage(initial||force?await this.readInitialBounded(ctl.signal,readPage):await readPage(ctl.signal),q);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;if(initial&&offset>0&&offset>=result.total){this.searched=false;this.visible=[];this.pageOffset=0;this.pageTotal=null;this.loading=false;this.renderOptions();this.updateFooter('unbound',term);return}if(offset>0&&offset>=result.total){const corrected=result.total?Math.floor((result.total-1)/q.take)*q.take:0;this.pageOffset=corrected;const next=this.query(term,corrected);result=validateChoicePage(await reader({...next,...(next.cascade?{cascade:{...next.cascade}}:{})},ctl.signal),next);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;if(corrected>0&&corrected>=result.total)throw Error('Choice page changed; reload search')}this.visible=result.items;this.pageTotal=result.total;this.pageRevision=result.revision;this.captureBulkPage(result,term)}else{const result=initial||force?await this.readInitialLookup(ctl.signal):await this.opts.read!(term,ctl.signal,this.getCascadeFilter()??undefined);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;if(this.opts.unfilteredSearch==='prefix'&&(!Array.isArray(result)||result.length>INITIAL_LOOKUP_LIMIT))throw RangeError('Unfiltered prefix requires complete callback result (max 10000)');this.visible=initial?result:groupedChoices(validatedChoices(result))}this.remember(this.visible);if(initial){initial.selected=this.commitInitialIndex(initial.index,this.visible[initial.index-offset],initial.ctl);if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return}this.renderValue(this.pop.open&&this.editingTerm);if(this.notifyBinding()&&this.textChoice())this.notifyValue()}catch(error){if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;this.visible=[];this.failure=true;this.completeBulkPage=undefined;this.pageTotal=null;this.pageError=error instanceof Error?error.message:String(error);this.reportChoice(error);if(id===this.requestId&&!this.destroyed)this.notifyRecordBinding()}}else{const q=this.query(term);this.visible=this.base.filter(c=>matchesChoice(c.label,term,q.filter,q.ignoreCase,this.sourceAccentLocale))}if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;this.loading=false;this.renderOptions();this.applySearchPresentation();if(id!==this.requestId||ctl.signal.aborted||this.destroyed)return;this.updateFooter(this.failure?'error':'ready',term,true);if(id===this.requestId&&!ctl.signal.aborted&&!this.failure)this.emitChoiceBinding()}
 /** Verified page metadata; total is null until a remote page is settled. */
 getPageState():ChoicePageState{if(!this.opts.paged)throw Error('Paged choices not configured');if(this.opts.paged.scroll)throw Error('Use getRangeState for remote scroll');return {term:this.acceptedTerm,offset:this.pageOffset,take:this.take(),total:this.pageTotal,loading:this.loading,settled:this.pageTotal!==null&&!this.loading&&!this.failure,error:this.pageError}}
 async goToPage(page:number){this.cancelSuggestion(true);if(!this.opts.paged)throw Error('Paged choices not configured');if(this.opts.paged.scroll)throw Error('Use scrollToIndex for remote scroll');if(this.disabled||this.readOnly||!this.pop.open||this.loading||this.failure||this.pageTotal===null)throw Error('Choice page not ready');if(!Number.isSafeInteger(page)||page<1||page>Math.max(1,Math.ceil(this.pageTotal/this.take())))throw RangeError('Invalid choice page');const offset=(page-1)*this.take();if(offset!==this.pageOffset)await this.requestChoices(this.acceptedTerm,offset)}
 /** Resolve selected IDs not in the loaded page in one bounded request. It never changes selection. */
 async resolveSelection(options?:ChoiceResolveSelectionOptions):Promise<void>{
  let maxBatches=4;
  if(options!==undefined){
   if(!options||typeof options!=='object'||Array.isArray(options)||![Object.prototype,null].includes(Object.getPrototypeOf(options))||Reflect.ownKeys(options).some(k=>k!=='maxBatches'))throw TypeError('Invalid selection resolution options');
   const d=Object.getOwnPropertyDescriptor(options,'maxBatches');if(d){if(!('value'in d))throw RangeError('Invalid selection resolution batch limit');if(d.value!==undefined){if(!Number.isSafeInteger(d.value)||d.value<1||d.value>20)throw RangeError('Invalid selection resolution batch limit');maxBatches=d.value}}
  }
  this.resolver?.abort();const epoch=++this.resolveEpoch,reader=this.opts.paged?.resolveValues;
  this.resolutionPending=false;this.updateResolutionButton();
  if(this.destroyed||this.cascadeBlocked||!reader||this.mode==='combo'||this.mode==='autocomplete')return;
  const selected=Array.isArray(this.state)?this.state:this.state===null?[]:[this.state];if(!selected.some(v=>!this.known.has(v)))return;
  const ctl=new AbortController();this.resolver=ctl;
  const current=()=>!this.destroyed&&!this.cascadeBlocked&&epoch===this.resolveEpoch&&!ctl.signal.aborted&&this.opts.paged?.resolveValues===reader;
  const large=this.largePagedSelection();
  const run=async()=>{
   if(!current())return;
   const picked:ChoiceValue[]=[],values=Array.isArray(this.state)?this.state:this.state===null?[]:[this.state];
   // Rotate past the last completed bounded window so unresolved IDs cannot
   // starve later IDs. Never request an already verified selected label.
   const start=large&&this.resolutionAnchor!==undefined?(values.findIndex(v=>v===this.resolutionAnchor)+1)%values.length:0;
   const cap=(large?maxBatches:1)*200;
   for(let i=0;i<values.length&&picked.length<cap;i++){const id=values[(start+i)%values.length];if(!this.known.has(id))picked.push(id)}
   if(!picked.length)return;
   const staged=new Map<ChoiceValue,Choice>(),cascade=this.getCascadeFilter()??undefined;
   try{
    for(let start=0;start<picked.length;start+=200){
     if(!current())return;
     const ids=picked.slice(start,start+200),raw=await reader([...ids],ctl.signal,cascade);
     if(!current())return;
     // Reject oversized packets before walking/copying any returned choices.
     if(!Array.isArray(raw)||raw.length>ids.length)throw Error('Invalid choice resolution');
     const rows=validatedChoices(raw),requested=new Set(ids);if(rows.some(x=>!requested.has(x.value)))throw Error('Invalid choice resolution');
     for(const row of rows)staged.set(row.value,row)
    }
    if(!current())return;
    let added=0;for(const row of staged.values())if(!this.known.has(row.value)){this.known.set(row.value,row);added++}
    if(large)this.resolutionAnchor=picked[picked.length-1];
    this.renderValue(this.pop.open&&this.editingTerm);
    // A primitive binding has the same IDs after label verification, but
    // subscribers to actual selected values also need fresh metadata. This
    // is not a user change event and must never replay selection callbacks.
    if(current()){if(large&&added)this.notifyValue(false);else this.notifyBinding()}
   }catch(error){if(current())this.reportChoice(error)}
  };
  // Large explicit mode queues behind the physical predecessor, even if an
  // app-owned provider ignores AbortSignal; superseded jobs never send again.
  // Unchanged legacy sources retain their prior independent cancellation path.
  if(!large){await run();return}
  this.resolutionPending=true;this.updateResolutionButton();
  const task=Promise.resolve(this.resolutionTask).catch(()=>{}).then(run);this.resolutionTask=task;
  try{await task}finally{if(this.resolutionTask===task)this.resolutionTask=undefined;if(current()){this.resolutionPending=false;this.updateResolutionButton()}}
 }
 private updateResolutionButton(){const b=this.chips?.querySelector<HTMLButtonElement>('[data-xv-resolve-labels]');if(b)b.disabled=this.disabled||this.resolutionPending}
 private cancelLocate(){this.locateEpoch++;this.locateCtl?.abort();this.locateCtl=undefined;const target=this.locateTarget;this.locateTarget=undefined;target?.finish(false);this.locating=false}
 private directVirtualMapper(){const cfg=this.virtualConfig;return typeof cfg==='object'&&this.opts.paged?.scroll?cfg.valueMapper:undefined}
 private directDataItemMode(){return typeof this.virtualConfig==='object'&&this.virtualConfig.mapValueTo==='dataItem'&&!!this.virtualConfig.valueMapper}
 private directIndexMapper():ChoicePageOptions['locateValue']|undefined{const mapper=this.directVirtualMapper();return mapper&&!this.directDataItemMode()?async(value,q,signal)=>await mapper(value,q,signal) as ChoiceLocateResult:undefined}
 private projectDirectDataItem(raw:ChoiceRawRecord,source:ChoicePageOptions,query:ChoiceQuery):Choice{
  let item:Choice;const projection=choiceMapperProjection.get(source.read);
  if(typeof raw==='string'||typeof raw==='number'){
   if(projection||this.opts.dataTextField!==undefined||this.opts.dataValueField!==undefined||query.cascade)throw TypeError('Primitive mapper dataItem cannot satisfy record scope');item=validatedChoices([{value:raw,label:String(raw)}])[0];
  }else{
   if(projection)item=projection(raw,query);
   else{if(query.cascade&&getField(raw,query.cascade.field)!==query.cascade.value)throw Error('Mapped dataItem outside cascade scope');
    if(this.opts.dataTextField!==undefined||this.opts.dataValueField!==undefined||this.opts.dataDisabledField!==undefined||this.opts.dataGroupField!==undefined)item=mapChoices([raw],this.opts.dataTextField??'label',this.opts.dataValueField??'value',this.opts.dataDisabledField,this.opts.dataGroupField)[0];
    else item=validatedChoices([raw as Choice])[0]
   }
   if(this.opts.retainRecords===true)verifiedChoiceRecords.set(item,raw);
  }
  return item
 }
 private refreshDirectDataItemOnOpen(){
  if(!this.directDataItemMode()||!this.pop.open||this.editingTerm||this.acceptedTerm!==''||!this.range?.revision)return;
  const value=this.fieldMode()?this.selectedTextId:this.directTextKey();if(value===undefined)return;
  const loaded=this.range.findIndex(row=>this.directMatches(row,value)),proof=this.directItemProof;
  if(loaded>=0&&this.dataItem()||proof&&proof.source===this.opts.paged&&proof.value===value&&proof.revision===this.range.revision&&this.dataItem())return;
  this.initialIndexTask=this.resolveVirtualValue()
 }
 private directTextKey():string|undefined{if(!this.textChoice()||this.fieldMode()||typeof this.state!=='string'||!this.state||this.separators.some(separator=>(this.state as string).includes(separator)))return undefined;return this.state}
 private hasDirectTextInitial(){return !!this.directVirtualMapper()&&this.opts.value!==undefined&&this.directTextKey()!==undefined}
 private directMatches(item:Choice,value:ChoiceValue){return this.fieldMode()?item.value===value:item.label===value}
 /** Verify one committed text against the same revision, without changing free text. */
 async resolveVirtualValue():Promise<boolean>{
  if(this.destroyed||this.cascadeBlocked||!this.directVirtualMapper())return false;
  if(this.fieldMode()){const value=this.state;if(value===null||Array.isArray(value))return false;return this.resolveDirectVirtual(value,true,false,false)}
  const value=this.directTextKey();if(value===undefined)return false;return this.resolveDirectVirtual(value,false,false,false)
 }
 private async resolveDirectVirtual(value:ChoiceValue,field:boolean,initial:boolean,emit:boolean):Promise<boolean>{
  const source=this.opts.paged,mapper=this.directVirtualMapper();if(!source||!mapper||this.destroyed||this.cascadeBlocked)return false;
  if(!initial)this.cancelInitialIndex();
  const ctl=new AbortController();this.initialIndexCtl=ctl;const request=this.requestId,epoch=this.valueCommitEpoch,state=this.state,input=this.input.value,disabled=this.disabled,readonly=this.readOnly;
  const current=()=>!this.destroyed&&!this.cascadeBlocked&&this.initialIndexCtl===ctl&&!ctl.signal.aborted&&this.requestId===request&&this.valueCommitEpoch===epoch&&this.state===state&&this.input.value===input&&this.disabled===disabled&&this.readOnly===readonly&&this.opts.paged===source&&this.directVirtualMapper()===mapper;
  const cfg=rangeConfig(source,this.opts.height)!;let settled=false;
  try{
   const query=this.query('',0),copy=(q:ChoiceQuery)=>({...q,...(q.cascade?{cascade:{...q.cascade}}:{})});
   const read=async(q:ChoiceQuery)=>validateChoicePage(await this.readInitialBounded(ctl.signal,signal=>source.read(copy(q),signal),'Direct virtual value page',cfg.requestTimeout),q);
   const live=this.range,usable=!!live&&!live.error&&live.query.term===''&&live.total!==null&&!!live.revision&&JSON.stringify(live.query.cascade??null)===JSON.stringify(query.cascade??null);
   let baseline:ChoicePageResult|undefined,revision:string,total:number,index:number;
   if(usable&&live){revision=live.revision!;total=live.total!;index=live.findIndex(item=>this.directMatches(item,value))}
   else{baseline=await read(query);if(!current())return false;if(!baseline.revision||baseline.total>cfg.maxRows)throw Error('Direct virtual mapper requires a bounded revisioned baseline');revision=baseline.revision;total=baseline.total;const matches=baseline.items.map((item,i)=>this.directMatches(item,value)?i:-1).filter(i=>i>=0);index=matches.length===1?matches[0]:-1}
   if(!current())return false;
   let mappedRaw:ChoiceRawRecord|undefined,item:Choice|undefined;
   if(index<0){const q={...query,revision},proof=this.directMapProof;
    if(!this.directDataItemMode()&&proof?.source===source&&proof.revision===revision&&proof.value===value)index=proof.index;
    else{
     const raw=await this.readInitialBounded(ctl.signal,signal=>mapper(value,copy(q),signal),'Direct virtual value mapper',cfg.requestTimeout);if(!current())return false;
     if(this.directDataItemMode()){
      const record=directDataItemResult(raw,revision);if(record===null)return false;if(total===0)throw Error('Mapped dataItem cannot belong to empty revision');
      mappedRaw=record;item=this.projectDirectDataItem(record,source,q);
      const loadedIndex=usable&&live?live.findIndex(row=>row.value===item!.value):baseline?.items.findIndex(row=>row.value===item!.value)??-1;
      if(loadedIndex>=0){const loaded=usable?live!.itemAt(loadedIndex)!:baseline!.items[loadedIndex];if(loaded.label!==item.label||!!loaded.disabled!==!!item.disabled||loaded.group!==item.group)throw Error('Mapped dataItem conflicts with verified loaded row');item=loaded;index=loadedIndex;mappedRaw=undefined}
     }else{const result=directIndexResult(raw,revision,total);if(result.index===null)return false;index=result.index}
    }
   }
   if(!item){if(index<0||index>=total)throw Error('Invalid direct virtual mapper index');item=usable?live?.itemAt(index):baseline?.items[index];
    if(!item){const offset=Math.floor(index/query.take)*query.take,q={...query,offset,revision};const target=await read(q);if(!current())return false;if(target.total!==total||target.revision!==revision)throw Error('Direct virtual mapped page revision changed');item=target.items[index-offset]}
   }
   if(!item||!this.directMatches(item,value)||item.disabled)throw Error('Direct virtual mapped page does not contain an enabled exact value');
   if(!current())return false;this.initialIndexCtl=undefined;this.directMappedPrimitive=typeof mappedRaw==='string'||typeof mappedRaw==='number'?{source,id:item.value,raw:mappedRaw,revision}:undefined;this.directItemProof=this.directDataItemMode()?{source,value,id:item.value,revision}:undefined;this.applyValue((field?item.value:value) as V,emit,item,'programmatic',true);if(this.destroyed||this.opts.paged!==source||this.selectedTextId!==item.value)return false;
   if(index>=0){this.directMapProof={source,value,revision,index};this.initialIndexResult={index,id:item.value}}else{this.directMapProof=undefined;this.initialIndexResult=undefined}
   if(this.directDataItemMode()){this.notifyBinding();if(this.destroyed||this.opts.paged!==source||this.selectedTextId!==item.value)return false}settled=true;return true
  }catch(error){if(current())this.reportChoice(error);return false}
  finally{if(this.initialIndexCtl===ctl){this.initialIndexCtl=undefined;if(initial&&!settled&&this.fieldKind==='pending'){this.pendingFieldId=undefined;this.fieldKind='empty';this.fieldText='';this.renderValue();this.notifyBinding()}}}
 }
 private mappedValue():ChoiceValue|undefined{return this.directVirtualMapper()&&!this.fieldMode()?this.directTextKey():this.fieldMode()?this.selectedTextId:this.mode==='dropdown'?this.state===null?undefined:this.state as ChoiceValue:this.mode==='multi'?(this.state as ChoiceValue[])[0]:undefined}
 /** Locate selected ID against the same logical snapshot; never change selection. */
 async locateSelected():Promise<boolean>{
  const store=this.range,direct=this.directIndexMapper(),provider=direct??this.opts.paged?.locateValue,value=this.mappedValue();
  if(!provider||!store||store.total===null||!store.revision||!this.pop.open||this.acceptedTerm!==''||this.editingTerm||value===undefined||this.disabled||this.readOnly)return false;
  this.cancelLocate();const epoch=this.locateEpoch,ctl=new AbortController();this.locateCtl=ctl;this.locating=true;const origin=this.list.scrollTop,revision=store.revision,total=store.total;
  const guard=()=>!this.destroyed&&this.range===store&&this.locateEpoch===epoch&&!ctl.signal.aborted&&this.pop.open&&this.mappedValue()===value&&store.revision===revision;
  const timer=setTimeout(()=>{if(guard()){this.reportChoice(Error('Choice value mapper timed out'));this.cancelLocate()}},store.config.requestTimeout);
  try{const query={...store.query,revision},proof=this.directMapProof,known=direct?store.findIndex(item=>this.directMatches(item,value)):-1;const raw=known>=0?{index:known,revision}:direct&&proof&&proof.source===this.opts.paged&&proof.revision===revision&&proof.value===value?{index:proof.index,revision}:await new Promise<ChoiceLocateResult>((resolve,reject)=>{ctl.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});Promise.resolve().then(()=>{ctl.signal.throwIfAborted();return provider(value,{...query,...(query.cascade?{cascade:{...query.cascade}}:{})},ctl.signal)}).then(resolve,reject)});if(!guard())return false;const result=direct?directIndexResult(raw,revision,total):raw;
   if(!result||result.revision!==revision||result.index!==null&&(!Number.isSafeInteger(result.index)||result.index<0||result.index>=total))throw Error('Invalid choice value mapper result');
   if(result.index===null)return false;const index=result.index;const cached=store.itemAt(index);if(cached&&(direct?!this.directMatches(cached,value):cached.value!==value))throw Error('Mapped index does not contain selected choice');
   const outcome=new Promise<boolean>(finish=>{this.locateTarget={store,index,value,origin,finish}});
   this.list.scrollTop=index*store.config.itemHeight;this.renderOptions();this.finishLocate(store);
   return await outcome;
  }catch(error){if(guard())this.reportChoice(error);return false}finally{clearTimeout(timer);if(this.locateEpoch===epoch){this.locateCtl=undefined;this.locating=false;this.locateTarget=undefined}}
 }
 private finishLocate(store:ChoiceRangeStore){const target=this.locateTarget;if(!target||target.store!==store)return;if(store.error||!this.pop.open||this.mappedValue()!==target.value){this.cancelLocate();return}const item=store.itemAt(target.index);if(!item)return;this.locateTarget=undefined;this.locating=false;if(this.directVirtualMapper()?!this.directMatches(item,target.value):item.value!==target.value){this.index=-1;this.list.scrollTop=target.origin;this.renderOptions();target.finish(false);this.reportChoice(Error('Mapped index does not contain selected choice'));return}if(this.directVirtualMapper()&&item.disabled){this.index=-1;this.renderOptions();target.finish(false);return}if(this.directVirtualMapper()&&!this.fieldMode()){this.selectedTextId=item.value;this.known.set(item.value,item);this.directMapProof={source:this.opts.paged!,value:target.value,revision:store.revision!,index:target.index};const changed=this.notifyBinding();if(!this.destroyed&&this.range===store&&this.mappedValue()===target.value&&changed)this.notifyValue(false);if(this.destroyed||this.range!==store||this.mappedValue()!==target.value){target.finish(false);return}}this.index=item.disabled?-1:target.index;this.renderOptions();target.finish(true)}
 /** Keep a closed revisioned cache only when its first window is fully verified.
  * A filtered/far/pending/error/locating view is disposed as before. */
 private reusableFirstRange():boolean{const store=this.range;if(this.opts.openMode!=='reuse'||!this.opts.paged?.scroll||!store||store.query.term!==''||store.total===null||!store.revision||store.error||store.inFlight||this.loading||this.failure||this.locating||this.rangeFirst!==0||this.list.scrollTop!==0||this.footerStatus!=='ready')return false;for(let i=0;i<this.rangeEnd;i++)if(!store.itemAt(i))return false;return true}
 private dropRange(){this.cancelLocate();this.range?.dispose();this.range=undefined;this.rangeFirst=0;this.rangeEnd=0;this.list.style.height='';this.list.style.removeProperty('--xv-choice-range-height');this.list.classList.remove('xv-choice-range');this.list.classList.toggle('xv-choice-virtual',!!this.virtual);this.list.style.maxHeight=this.virtual?this.virtual.maxHeight+'px':''}
 private acceptRange(store:ChoiceRangeStore,initial?:InitialChoiceIndex){if(this.destroyed||this.range!==store)return;this.captureBulkRange(store);this.loading=false;this.pageTotal=store.total;this.failure=store.error!==null;this.pageError=store.error;if(this.failure){this.cancelLocate();this.visible=[];this.rangeFirst=this.rangeEnd=0;this.remember([]);this.list.style.height='';this.reportChoice(Error(store.error!));if(this.destroyed||this.range!==store)return;this.notifyRecordBinding()}else{this.remember(store.choices());if(initial&&!initial.attempted&&store.total!==null){initial.attempted=true;initial.selected=this.commitInitialIndex(initial.index,store.itemAt(initial.index),initial.ctl);if(this.destroyed||this.range!==store)return}this.renderValue(this.pop.open&&this.editingTerm);if(this.notifyBinding()&&this.textChoice())this.notifyValue()}if(this.destroyed||this.range!==store)return;this.renderOptions();this.applySearchPresentation();this.finishLocate(store);if(this.range!==store||this.destroyed)return;this.updateFooter(this.failure?'error':'ready',this.acceptedTerm,true);if(!this.failure&&this.range===store&&!this.destroyed)this.emitChoiceBinding()}
 /** Logical remote scroll metadata. No total until the revision baseline is verified. */
 getRangeState():ChoiceRangeState{if(!this.opts.paged?.scroll)throw Error('Remote choice scroll not configured');const store=this.range,total=store?.total??null;let missing=false;if(store&&total!==null)for(let i=this.rangeFirst;i<this.rangeEnd;i++)if(!store.itemAt(i)){missing=true;break}return {term:this.acceptedTerm,total,revision:store?.revision??null,first:this.rangeFirst,end:this.rangeEnd,cachedPages:store?.cachedPages??0,inFlight:store?.inFlight??0,loading:!!(this.loading||store?.inFlight||missing),settled:total!==null&&!missing&&!store?.error,error:store?.error??this.pageError,locating:this.locating}}
 /** Request a logical index, without fetching preceding pages. */
 scrollToIndex(index:number){this.cancelPrefix();this.cancelLocate();this.highlightPending=false;this.cancelSuggestion(true);const store=this.range;if(!this.pop.open||this.disabled||this.readOnly||!store||store.total===null||store.error)throw Error('Remote range not ready');if(!Number.isSafeInteger(index)||index<0||index>=store.total)throw RangeError('Invalid logical choice index');this.list.scrollTop=index*store.config.itemHeight;this.renderOptions()}
 private rangeKeyboard(e:KeyboardEvent){if(!['ArrowDown','ArrowUp','PageDown','PageUp','Enter'].includes(e.key))return false;if(!this.pop.open){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();this.open();return true}return false}const store=this.range;if(e.key==='Enter'){if(this.index<0)return false;e.preventDefault();const row=this.index>=this.rangeFirst&&this.index<this.rangeEnd?store?.itemAt(this.index):undefined;if(row&&!this.optionUnavailable(row))this.choose(row);return true}e.preventDefault();if(!store||store.total===null||!store.total)return true;const h=store.config.itemHeight,start=Math.floor(this.list.scrollTop/h),rows=Math.max(1,Math.floor(this.list.clientHeight/h)),step=e.key==='PageDown'?rows:e.key==='PageUp'?-rows:e.key==='ArrowDown'?1:-1;let index=this.index<start||this.index>=start+rows?start+(e.key==='PageDown'||e.key==='PageUp'?step:0):this.index+step;index=Math.max(0,Math.min(store.total-1,index));for(let n=0;n<200&&store.itemAt(index)&&this.optionUnavailable(store.itemAt(index)!);n++){const next=index+(step>0?1:-1);if(next<0||next>=store.total)break;index=next}this.index=index;const top=index*h;if(top<this.list.scrollTop)this.list.scrollTop=top;else if(top+h>this.list.scrollTop+this.list.clientHeight)this.list.scrollTop=top+h-this.list.clientHeight;this.renderOptions();return true}
 private groupLabel(value:ChoiceGroupValue){return value===null?'Chưa phân nhóm':String(value)||'(Rỗng)'}
 private renderGroupContent(host:HTMLElement,value:ChoiceGroupValue,template?:ChoiceGroupTemplate,kind:ChoiceGroupTemplateContext['kind']='group'){
  const fallback=this.groupLabel(value),context:ChoiceGroupTemplateContext=Object.freeze({group:value,label:fallback,kind});
  if(template!==undefined)this.appendTemplate(host,()=>choicePresentationContent(typeof template==='function'?template(value,context):template,value,context),fallback,true);else host.textContent=fallback
 }
 private groupContainer(value:ChoiceGroupValue){const group=el('div','xv-choice-group');group.setAttribute('role','group');group.setAttribute('aria-label',this.groupLabel(value));const title=el('div','xv-choice-group-heading');title.setAttribute('aria-hidden','true');title.inert=true;this.renderGroupContent(title,value,this.opts.groupTemplate);group.append(title);return group}
 private readonly renderedOptionItems=new WeakMap<HTMLElement,{item:Choice;index:number}>();
 private decorateChoiceGroup(option:HTMLElement,item:Choice,index:number,previous:Choice|undefined,virtual:boolean,boundaryKnown:boolean){
  option.dataset.xvIndex=String(index);this.renderedOptions.push(option);this.renderedOptionItems.set(option,{item,index});
  if(item.group===undefined)return;this.groupedRendering=true;option.setAttribute('aria-description','Nhóm '+this.groupLabel(item.group));
  if(virtual&&boundaryKnown&&(!previous||previous.group!==item.group)){const marker=el('span','xv-choice-group-marker');marker.setAttribute('aria-hidden','true');marker.inert=true;this.renderGroupContent(marker,item.group,this.opts.groupTemplate);option.classList.add('xv-choice-group-boundary');option.append(marker)}
 }
 private updateFixedGroup(reposition=false){
  if(!this.fixedGroupHeader)return;let item:Choice|undefined;
  if(this.pop.open&&!this.loading&&!this.failure&&this.groupedRendering){
   if(this.range&&this.range.total!==null)item=this.range.itemAt(Math.floor(this.list.scrollTop/this.range.config.itemHeight));
   else if(this.virtual)item=this.visible[Math.floor(this.list.scrollTop/this.virtual.itemHeight)];
   else if(this.renderedOptions.length){const top=this.list.getBoundingClientRect().top;let left=0,right=this.renderedOptions.length;while(left<right){const mid=(left+right)>>1;if(this.renderedOptions[mid].getBoundingClientRect().bottom>top+.1)right=mid;else left=mid+1}const row=this.renderedOptions[left];if(row)item=this.visible[Number(row.dataset.xvIndex)]}
  }
  const key=item?.group;if(key===undefined){if(!this.fixedGroupHeader.hidden){this.fixedGroupHeader.hidden=true;this.fixedGroupHeader.replaceChildren();this.fixedGroupKey=undefined;if(reposition&&this.pop.open)this.pop.position()}return}
  if(this.fixedGroupHeader.hidden||key!==this.fixedGroupKey){const epoch=this.choicePaintEpoch,request=this.requestId,staged=el('div');this.renderGroupContent(staged,key,this.opts.fixedGroupTemplate,'fixed');if(this.destroyed||epoch!==this.choicePaintEpoch||request!==this.requestId)return;this.fixedGroupHeader.replaceChildren(...staged.childNodes);this.fixedGroupHeader.hidden=false;this.fixedGroupKey=key;if(reposition&&this.pop.open)this.pop.position()}
 }
 private renderRange(previousScroll:number,readMissing:boolean,current:()=>boolean){const store=this.range!,total=store.total!,cfg=store.config,h=cfg.itemHeight;this.list.classList.add('xv-choice-virtual','xv-choice-range');this.list.style.setProperty('--xv-choice-range-height',cfg.maxHeight+'px');this.list.style.maxHeight=cfg.maxHeight+'px';this.list.style.height=total?Math.min(cfg.maxHeight,total*h)+'px':'';const viewport=this.list.clientHeight||cfg.maxHeight;const scroll=Math.max(0,Math.min(previousScroll,Math.max(0,total*h-viewport)));const first=Math.max(0,Math.floor(scroll/h)-cfg.overscan),end=Math.min(total,Math.ceil((scroll+viewport)/h)+cfg.overscan);this.rangeFirst=first;this.rangeEnd=end;if(this.index>=0&&(this.index<Math.floor(scroll/h)||this.index>=Math.ceil((scroll+viewport)/h)))this.index=-1;this.visible=[];if(!total){this.list.append(this.noData());return}if(readMissing)store.ensure(first,end);if(store.error||!current())return;const top=el('div','xv-choice-spacer');top.setAttribute('aria-hidden','true');top.style.height=first*h+'px';this.list.append(top);const fragment=document.createDocumentFragment();for(let i=first;i<end;i++){const item=store.itemAt(i);if(!item){const placeholder=el('div','xv-choice-placeholder');placeholder.style.height=h+'px';placeholder.setAttribute('aria-hidden','true');placeholder.append(el('span','xv-skeleton'));fragment.append(placeholder);continue}this.visible.push(item);const option=this.optionElement(item,i);if(!current())return;const previous=i>0?store.itemAt(i-1):undefined;this.decorateChoiceGroup(option,item,i,previous,true,i===0||previous!==undefined);if(!current())return;option.id=this.list.id+'-'+i;option.style.height=h+'px';option.style.minHeight=h+'px';option.setAttribute('role','option');option.setAttribute('aria-posinset',String(i+1));option.setAttribute('aria-setsize',String(total));option.setAttribute('aria-selected',String(this.selected(item)));this.reflectOptionAvailability(option,item);const active=this.index===i&&!this.optionUnavailable(item);option.dataset.active=String(active);if(active)this.activeSearchInput().setAttribute('aria-activedescendant',option.id);option.addEventListener('click',()=>{const current=this.range?.itemAt(i);if(current===item&&this.optionReference(option)?.item===item&&!this.optionUnavailable(item))this.choose(item)});fragment.append(option)}this.list.append(fragment);const bottom=el('div','xv-choice-spacer');bottom.setAttribute('aria-hidden','true');bottom.style.height=(total-end)*h+'px';this.list.append(bottom);this.list.scrollTop=scroll;this.pager.hidden=false;const visibleFirst=Math.floor(scroll/h)+1,visibleEnd=Math.min(total,Math.ceil((scroll+viewport)/h));const status=el('span','xv-choice-page-status',visibleFirst+'–'+visibleEnd+' / '+total.toLocaleString('vi-VN')+(this.visible.length<end-first?' · Đang tải…':''));status.setAttribute('role','status');this.pager.replaceChildren(status)}
 private renderPager(){this.pager.replaceChildren();this.pager.hidden=!this.opts.paged;this.list.classList.toggle('xv-paged-options',!!this.opts.paged);if(!this.opts.paged)return;if(this.opts.paged.scroll){this.pager.hidden=true;return}const total=this.pageTotal,valid=total!==null&&!this.loading&&!this.failure,page=Math.floor(this.pageOffset/this.take())+1;const prev=iconButton('chevron',this.message('pagePrev','Trang trước'),()=>void this.goToPage(page-1).catch(e=>this.reportChoice(e)));prev.classList.add('xv-choice-prev');prev.disabled=!valid||page===1;const next=iconButton('chevron',this.message('pageNext','Trang sau'),()=>void this.goToPage(page+1).catch(e=>this.reportChoice(e)));next.classList.add('xv-choice-next');next.disabled=!valid||this.pageOffset+this.take()>=total!;const status=el('span','xv-choice-page-status',valid?total===0?'0 lựa chọn':`${this.pageOffset+1}–${this.pageOffset+this.visible.length} / ${total.toLocaleString('vi-VN')}`:this.loading?'Đang tải…':this.failure?'Chưa xác minh':'Nhập từ khóa');status.setAttribute('role','status');this.pager.append(prev,status,next)}
 /** The canonical explicit limit is independent of the per-request transport bound.
  * Preserve the historical 200-selection default/legacy alias for paged sources. */
 private selectionLimit(paged=!!this.opts.paged){return this.opts.maxSelectedItems!==undefined?this.opts.maxSelectedItems??Infinity:Math.min(this.opts.maxSelected??Infinity,paged?200:Infinity)}
 private largePagedSelection(){return this.mode==='multi'&&!!this.opts.paged&&this.opts.maxSelectedItems!==undefined&&(this.opts.maxSelectedItems===null||this.opts.maxSelectedItems>200)}
 private selectedSet(values:readonly ChoiceValue[]){if(this.selectedArray!==values){this.selectedArray=values;this.selectedIds=new Set(values)}return this.selectedIds!}
 private capBlocks(item:Choice){return this.mode==='multi'&&(this.state as ChoiceValue[]).length>=this.selectionLimit()&&!this.selected(item)}
 private optionUnavailable(item:Choice){return !!item.disabled||this.capBlocks(item)}
 private reflectOptionAvailability(option:HTMLElement,item:Choice){
  option.setAttribute('aria-disabled',String(this.optionUnavailable(item)));
  if(!item.disabled&&this.capBlocks(item)){const reason='Đã đạt giới hạn '+this.selectionLimit()+' lựa chọn';option.dataset.xvSelectionLimit='true';option.title=reason;const prior=option.getAttribute('aria-description');option.setAttribute('aria-description',prior?prior+' · '+reason:reason)}
 }
 private selected(item:Choice){return Array.isArray(this.state)?this.selectedSet(this.state).has(item.value):this.fieldMode()?this.selectedTextId===item.value&&item.value===this.state:this.textChoice()?this.selectedTextId===item.value&&item.label===this.state:this.state===item.value}
 private renderOptions(readMissing=true){
  const previousScroll=this.list.scrollTop,epoch=++this.choicePaintEpoch,request=this.requestId,current=()=>!this.destroyed&&epoch===this.choicePaintEpoch&&request===this.requestId;this.painting=true;
  try{
   this.list.replaceChildren();this.renderedOptions=[];this.groupedRendering=false;this.activeSearchInput().removeAttribute('aria-activedescendant');this.renderNullOption();this.renderPager();
   if(this.range&&this.range.total!==null&&!this.failure){this.renderRange(previousScroll,readMissing,current);return}
   if(this.loading){this.list.append(el('div','xv-list-message',this.message('loading','Đang tìm…')));return}
   if(this.failure){this.list.append(button(this.message('retry','Tải lại'),()=>void this.requestChoices(this.acceptedTerm,this.opts.paged?.scroll?0:this.pageOffset),'xv-btn xv-choice-retry'));return}
   if(!this.visible.length){if(this.searched&&!this.allowedSearch(this.acceptedTerm))this.list.append(el('div','xv-list-message',this.message('minLength',`Nhập ít nhất ${this.opts.minLength??0} ký tự.`)));else this.list.append(this.noData());return}
   let first=0,end=this.visible.length;
   if(this.virtual){first=Math.max(0,Math.floor(previousScroll/this.virtual.itemHeight)-this.virtual.overscan);end=Math.min(this.visible.length,Math.ceil((previousScroll+this.virtual.maxHeight)/this.virtual.itemHeight)+this.virtual.overscan);const top=el('div','xv-choice-spacer');top.setAttribute('aria-hidden','true');top.style.height=first*this.virtual.itemHeight+'px';this.list.append(top)}
   const fragment=document.createDocumentFragment();let activeGroup:HTMLElement|undefined,previousGroup:ChoiceGroupValue|undefined;
   for(let i=first;i<end;i++){const item=this.visible[i];const option=this.optionElement(item,(this.opts.paged?this.pageOffset:0)+i);if(!current())return;this.decorateChoiceGroup(option,item,i,i>0?this.visible[i-1]:undefined,!!this.virtual,true);if(!current())return;option.id=`${this.list.id}-${i}`;option.setAttribute('role','option');option.setAttribute('aria-selected',String(this.selected(item)));this.reflectOptionAvailability(option,item);if(this.virtual){option.style.height=this.virtual.itemHeight+'px';option.style.minHeight=this.virtual.itemHeight+'px';option.setAttribute('aria-posinset',String((this.opts.paged&&!this.opts.paged.scroll?this.pageOffset:0)+i+1));option.setAttribute('aria-setsize',String(this.opts.paged?this.pageTotal??this.visible.length:this.visible.length))}if(this.opts.paged&&!this.virtual){option.setAttribute('aria-posinset',String(this.pageOffset+i+1));option.setAttribute('aria-setsize',String(this.pageTotal??this.visible.length))}const active=this.index===i&&!this.optionUnavailable(item);option.dataset.active=String(active);if(active)this.activeSearchInput().setAttribute('aria-activedescendant',option.id);option.addEventListener('click',()=>{if(this.optionReference(option)?.item===item&&!this.optionUnavailable(item))this.choose(item,option)});if(!this.virtual&&item.group!==undefined){if(!activeGroup||item.group!==previousGroup){activeGroup=this.groupContainer(item.group);if(!current())return;fragment.append(activeGroup)}activeGroup.append(option);previousGroup=item.group}else{activeGroup=undefined;previousGroup=undefined;fragment.append(option)}}
   this.list.append(fragment);if(this.virtual){const bottom=el('div','xv-choice-spacer');bottom.setAttribute('aria-hidden','true');bottom.style.height=(this.visible.length-end)*this.virtual.itemHeight+'px';this.list.append(bottom);this.list.scrollTop=previousScroll}else this.list.scrollTop=previousScroll
  }finally{if(epoch===this.choicePaintEpoch){this.painting=false;if(current()){this.paintedScroll=this.list.scrollTop;this.updateFixedGroup();if(current()){this.renderBulk();if(this.pop.open)this.pop.position()}}}}
 }
 private choose(item:Choice,node?:HTMLElement){this.cancelPrefix();this.cancelLocate();if(this.disabled||this.readOnly||this.optionUnavailable(item)||this.selecting||this.bulkSelecting)return;if(this.mode==='multi'){const values=this.state as ChoiceValue[],exists=values.includes(item.value);if(exists){if(!this.deselect(item.value,true))return}else{if(values.length>=this.selectionLimit()||!this.allowUserChoice(item,node))return;this.setChoiceValue([...values,item.value] as V,true,'selection')}if(this.opts.autoClose)this.pop.hide(false,'selection');else this.renderOptions();this.input.focus()}else{if(!this.allowUserChoice(item,node))return;const chosen=this.mode==='dropdown'||this.fieldMode()?item.value:this.selectedText(item);this.applyValue(chosen as V,true,item,'selection');this.pop.hide(false,'selection');if(this.separators.length){this.focusWithoutOpen();this.input.setSelectionRange(this.input.value.length,this.input.value.length)}else if(this.popupFilter)this.focusCurrentChoice();else this.input.focus()}}
 /** Subscribe to actual value changes (including silent setters); source metadata changes also notify. */
 subscribeValue(listener:(value:V)=>void):()=>void{if(this.destroyed||typeof listener!=='function')throw Error('Invalid choice subscription');this.valueListeners.add(listener);return()=>{this.valueListeners.delete(listener)}}
 private subscribeCascadeValue(listener:(value:V,parentCommit:boolean)=>void):()=>void{this.valueListeners.add(listener);this.cascadeValueListeners.add(listener);return()=>{this.valueListeners.delete(listener);this.cascadeValueListeners.delete(listener)}}
 private notifyValue(parentCommit=false){const epoch=this.valueCommitEpoch;this.notifyBinding();if(this.destroyed||this.valueCommitEpoch!==epoch)return;const value=this.value();for(const listener of [...this.valueListeners]){if(this.destroyed||this.valueCommitEpoch!==epoch)break;try{const copy=Array.isArray(value)?[...value] as V:value;if(this.cascadeValueListeners.has(listener))listener(copy,parentCommit);else (listener as (value:V)=>void)(copy)}catch(e){this.reportChoice(e)}}}
 /** Raw local records are retained only when explicitly requested; no implicit fetch. */
 getRecord(value?:ChoiceValue):object|undefined{const id=value??(this.mode==='dropdown'&&this.state!==null?this.state as ChoiceValue:this.dataItem()?.value),record=id===undefined?undefined:this.recordReference(id);return record===undefined?undefined:structuredClone(record)}
 private recordReference(id:ChoiceValue,scope?:ReadonlySet<ChoiceValue>):object|undefined{if(this.destroyed||this.cascadeBlocked||this.opts.retainRecords!==true)return undefined;
  if(this.opts.paged){const item=this.known.get(id);if(!item||this.failure||!this.selected(item)&&(this.loading||(this.opts.paged.scroll?!this.range||this.range.total===null||!this.range.choices().includes(item):!this.visible.includes(item))))return undefined;const proof=this.directItemProof;if(proof&&proof.source===this.opts.paged&&proof.id===id&&this.range?.revision&&this.range.revision!==proof.revision&&!verifiedChoiceProof.get(item))return undefined;const record=verifiedChoiceRecords.get(item);if(record!==undefined)return record}
  if(this.opts.cascadeFrom&&!(scope?scope.has(id):this.base.some(c=>c.value===id)))return undefined;return this.records.get(id)}
 /** Native model from the owning source, never a model fabricated from an independent Choice result. */
 getRecordModel(value?:ChoiceValue):NativeModelHandle<any>|undefined{
  const id=value??(this.mode==='dropdown'&&this.state!==null?this.state as ChoiceValue:this.dataItem()?.value),source=this.boundDataSource;
  if(id===undefined||!source||this.destroyed)return undefined;
  const raw=this.getRecord(id);if(!raw)return undefined;
  try{if(source.remote){const item=this.known.get(id),proof=item&&verifiedChoiceProof.get(item);if(!proof||proof.source!==source||!proof.revision)return undefined;return source.projectionModel(raw,{revision:proof.revision})}
   return source.projectionModel(raw,{index:this.recordPositions.get(id)})
  }catch{return undefined}
 }
 /** Raw record mode does not silently construct a source model or retain opted-out object data. */
 private rawChoiceRecord(id:ChoiceValue):ChoiceRawRecord|undefined{const ref=this.rawChoiceReference(id);return ref!==undefined&&typeof ref==='object'?structuredClone(ref):ref}
 private rawChoiceReference(id:ChoiceValue,scope?:ReadonlySet<ChoiceValue>):ChoiceRawRecord|undefined{
  if(this.destroyed||this.cascadeBlocked)return undefined;
  const raw=this.recordReference(id,scope);if(raw!==undefined)return raw;
  if(this.rawPrimitives.has(id))return this.rawPrimitives.get(id);const mapped=this.directMappedPrimitive,selected=this.known.get(id);if(mapped&&mapped.source===this.opts.paged&&mapped.id===id&&selected&&this.selected(selected)&&(!this.range?.revision||this.range.revision===mapped.revision))return mapped.raw;
  if(this.boundDataSource||this.opts.dataSource!==undefined)return undefined;
  const item=this.known.get(id);if(!item||this.failure||this.opts.paged&&!this.selected(item)&&(this.loading||(this.opts.paged.scroll?!this.range||this.range.total===null||!this.range.choices().includes(item):!this.visible.includes(item))))return undefined;
  return item
 }
 private itemTemplateContext(item:Choice,index:number,kind:'option'|'tag'):ChoiceItemTemplateContext{
  const record=this.getRecord(item.value),data=record??this.rawChoiceRecord(item.value);return Object.freeze({sender:this,kind,record,data,index,selected:this.selected(item),disabled:this.optionUnavailable(item)})
 }
 private parentScalar():ChoiceValue|null{const parent=this.opts.cascadeFrom;if(!parent||parent.destroyed)return null;const selected=parent.value();if(parent.fieldMode()){if(this.opts.cascadeFromParentField&&this.opts.cascadeFromParentField!==(parent.opts.dataValueField??'value')){const value=getField(parent.getRecord(),this.opts.cascadeFromParentField);return typeof value==='string'||choiceScalar(value)?value:null}const item=parent.dataItem();if(item)return item.value;const allowed=this.opts.cascadeOnCustomValue??parent.opts.cascadeOnCustomValue??false;return allowed&&parent.fieldKind==='custom'&&parent.fieldText?parent.fieldText:null}if(!choiceScalar(selected))return null;const textMode=parent.mode==='autocomplete'||parent.mode==='combo',matches=textMode?[...parent.known.values()].filter(item=>item.label===selected):[],customAllowed=this.opts.cascadeOnCustomValue??parent.opts.cascadeOnCustomValue??false;if(this.opts.cascadeFromParentField&&this.opts.cascadeFromParentField!==(parent.opts.dataValueField??'value')){const item=parent.getRecord();const value=getField(item,this.opts.cascadeFromParentField);return choiceScalar(value)?value:null}if(textMode){const chosen=parent.dataItem();if(chosen)return chosen.value;if(matches.length>1||!customAllowed)return null}return selected}
 private emptyValue():V{return (this.mode==='multi'?[]:this.mode==='dropdown'||this.fieldMode()?null:'') as V}
 private cascadeValueAllowed(value:V){if(!this.opts.cascadeFrom)return true;const ids=Array.isArray(value)?value:value===null||value===''?[]:[value];if(!ids.length)return true;if(this.cascadeBlocked)return false;if(this.mode==='combo'||this.mode==='autocomplete')return true;return ids.every(id=>this.known.has(id))}
 private refreshCascadeBase(resetSummary=true){if(resetSummary)this.summaryMaxTotal=null;this.base=groupedChoices(this.opts.cascadeFrom?this.allBase.filter(item=>!this.cascadeBlocked&&this.relations.get(item.value)===this.parentValue):this.allBase);this.known=new Map(this.base.map(item=>[item.value,item]))}
 private stopChoiceReads(){this.directMapProof=undefined;this.directMappedPrimitive=undefined;this.directItemProof=undefined;this.cancelInitialIndex();this.cancelSuggestion(true);this.highlightPending=false;this.dropRange();this.ctl?.abort();this.resolver?.abort();this.delay.cancel();this.requestId++;this.resolveEpoch++;this.resolutionAnchor=undefined;this.resolutionPending=false;this.visible=[];this.searched=false;this.loading=false;this.failure=false;this.pageOffset=0;this.pageTotal=null;this.pageError=null;this.acceptedTerm='';this.index=-1}
 private updateCascade(value:ChoiceValue|null,reason:ChoiceCascadeEvent['reason'],parentCommit=false){
  if(this.destroyed||this.cascadeInitialized&&value===this.parentValue&&reason==='change')return;
  const initialPending=reason==='bind'&&!this.cascadeInitialized&&this.fieldMode()&&this.fieldKind==='pending'&&value!==null?{id:this.pendingFieldId!,text:this.fieldText}:undefined;
  this.pop.hide(true);this.stopChoiceReads();if(initialPending){this.pendingFieldId=initialPending.id;this.fieldText=initialPending.text;this.fieldKind='pending'}const updateRequest=this.requestId,cascadeEpoch=++this.cascadeEpoch;this.parentValue=value;this.cascadeBlocked=value===null;this.refreshCascadeBase();this.applyEnabled();if(this.destroyed||this.requestId!==updateRequest)return;
  const initial=reason==='bind'&&!this.cascadeInitialized;this.cascadeInitialized=true;
  const previous=this.value(),oldId=this.selectedTextId,previousText=this.fieldText,emit=reason==='change'&&!initial&&parentCommit;
  if(!initial||!this.cascadeValueAllowed(previous)||this.fieldMode()&&this.selectedTextId!==undefined&&!this.known.has(this.selectedTextId))this.applyValue(this.emptyValue(),false,undefined,emit?'cascade':'programmatic');else this.renderValue();
  const next=this.value(),newId=this.selectedTextId,epoch=this.valueCommitEpoch;if(this.destroyed||this.requestId!==updateRequest)return;
  this.renderOptions();this.updateFooter(this.cascadeBlocked?'gated':'unbound','',true);
  const current=()=>!this.destroyed&&this.cascadeEpoch===cascadeEpoch&&this.parentValue===value&&this.valueCommitEpoch===epoch&&JSON.stringify(this.value())===JSON.stringify(next)&&this.selectedTextId===newId;
  if(!current()||this.requestId!==updateRequest)return;
  this.opts.onCascade?.({field:this.opts.cascadeFromField!,parentValue:value,reason});
  if(!current())return;
  if(emit&&(JSON.stringify(previous)!==JSON.stringify(next)||oldId!==newId||this.fieldMode()&&previousText!==this.fieldText))this.emitCanonicalChange(this.choiceChangeEvent(previous,next,'cascade',oldId,newId,previousText));
  if(current()&&this.requestId===updateRequest&&this.opts.autoBind&&!this.disabled&&!this.readOnly&&!(initial&&this.deferInitialBinding()))void this.requestChoices('',0)
 }
 private bindCascade(){const parent=this.opts.cascadeFrom;if(!parent)return;this.parentUnsubscribe=parent.subscribeCascadeValue((_,parentCommit)=>this.updateCascade(this.parentScalar(),'change',parentCommit));const onDestroy=()=>{this.parentUnsubscribe?.();this.parentUnsubscribe=undefined;this.updateCascade(null,'destroy')};parent.destroyListeners.add(onDestroy);this.parentDestroyUnsubscribe=()=>parent.destroyListeners.delete(onDestroy);this.updateCascade(this.parentScalar(),'bind')}
 /** Current typed parent descriptor, or null for an empty/unavailable parent. */
 getCascadeFilter():ChoiceCascadeFilter|null{return this.opts.cascadeFrom&&this.parentValue!==null?{field:this.opts.cascadeFromField!,value:this.parentValue}:null}
 private applyEnabled(){this.disabled=this.userDisabled||this.cascadeBlocked;this.input.disabled=this.disabled;if(this.popupFilter)this.popupFilter.disabled=this.disabled;this.trigger.disabled=this.disabled||this.readOnly;this.renderValue();if(this.disabled)this.pop.hide(true);this.adornments?.setState({disabled:this.disabled,readonly:this.readOnly})}
 private message<K extends keyof ChoiceMessages>(key:K,fallback:string){return this.opts.messages?.[key]??fallback}
 /** The inline DropDownList input has separate closed and filtering presentation. */
 private reflectChoicePlaceholder(){
  this.input.placeholder=this.mode==='dropdown'&&!this.popupFilter&&this.opts.filter!=='none'&&this.pop.open&&this.opts.messages?.filterInputPlaceholder!==undefined?this.opts.messages.filterInputPlaceholder:this.opts.placeholder??this.initialFieldPlaceholder??'';
 }
 /** Mount a factory result once on the first accepted open, retaining authored listeners.
  * The callback has no record context and cannot move another mounted control.
  */
 private mountHeader(){const host=this.header,template=this.opts.headerTemplate;if(!host||this.headerMounted||typeof template!=='function')return;this.headerMounted=true;
  try{const value=template.call(this);if(this.destroyed)return;if(typeof value==='string')host.append(document.createTextNode(value));else{
   if(!(value instanceof Node)||value.ownerDocument!==host.ownerDocument||value.parentNode||value.isConnected||![Node.ELEMENT_NODE,Node.TEXT_NODE,Node.DOCUMENT_FRAGMENT_NODE].includes(value.nodeType as 1|3|11))throw TypeError('Choice header factory must return fresh detached same-document Node or text');
   const tree=document.createTreeWalker(value,NodeFilter.SHOW_ELEMENT);let node:Node|null=value,count=0;while(node){if(node instanceof Element){if(++count>1000||!['http://www.w3.org/1999/xhtml','http://www.w3.org/2000/svg'].includes(node.namespaceURI??'')||/^(script|style|link|meta|base|iframe|frame|object|embed|form|dialog|template)$/i.test(node.localName)||node.localName.includes('-')||Array.from(node.attributes).some(a=>/^on/i.test(a.name)||/^(srcdoc|form|formaction)$/i.test(a.name)||/^(href|src|xlink:href)$/i.test(a.name)&&/^javascript:/i.test(a.value.replace(/[\x00-\x20]/g,''))))throw TypeError('Unsafe choice header factory content');if(node instanceof HTMLButtonElement){if(node.hasAttribute('type')&&node.type!=='button')throw TypeError('Choice header button must be type button');node.type='button'}if(node instanceof HTMLInputElement&&['submit','reset','image','file'].includes(node.type))throw TypeError('Unsupported choice header input')}node=tree.nextNode()}
   host.append(value)
  }}catch(error){host.replaceChildren();this.reportChoice(error)}
 }
 private headerFocusable():HTMLElement[]{return [...(this.header?.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex]')??[]),...(this.bulkButton?[this.bulkButton]:[])].filter(item=>item.tabIndex>=0&&!item.matches(':disabled,[aria-disabled="true"]')&&!item.closest('[inert],[hidden]')&&item.getClientRects().length>0&&getComputedStyle(item).visibility==='visible')}
 private headerKeyboard(e:KeyboardEvent){if(e.defaultPrevented||e.key!=='Tab'||this.pop.isAdaptive)return;const items=this.headerFocusable(),target=e.target;if(e.shiftKey&&target===items[0]){e.preventDefault();this.activeSearchInput().focus({preventScroll:true})}else if(!e.shiftKey&&target===items.at(-1)){this.pop.hide(false,'keyboard');if(!this.pop.open&&!this.destroyed){e.preventDefault();const target=this.clearTrigger&&!this.clearTrigger.hidden&&!this.clearTrigger.disabled?this.clearTrigger:!this.trigger.hidden&&!this.trigger.disabled?this.trigger:this.input;target.focus({preventScroll:true})}}}
 private appendTemplate(host:HTMLElement,template:ChoiceTemplate,fallback='',decorative=false){try{const value=typeof template==='function'?template():template;if(typeof value==='string')host.append(document.createTextNode(value));else if(value instanceof Node)host.append(decorative?decorativeChoiceClone(value):value.cloneNode(true));else throw Error('Choice template must return Node or text')}catch(e){host.textContent=fallback;this.reportChoice(e)}}
 private optionElement(item:Choice,index:number){const option=el('div','xv-option');if(this.mode==='multi'&&this.opts.checkboxes){option.classList.add('xv-choice-checked-option');const mark=el('span','xv-choice-check');mark.setAttribute('aria-hidden','true');if(this.selected(item))mark.append(icon('check'));option.append(mark)}const label=el('span','xv-choice-option-label'),template=this.opts.itemTemplate??this.opts.template;if(template!==undefined){this.appendTemplate(label,()=>{if(typeof template!=='function')throw Error('Invalid compiled choice item presentation');const context=this.itemTemplateContext(item,index,'option');return choicePresentationContent(template({...item},context),item,context)},item.label);option.setAttribute('aria-label',item.label)}else label.textContent=item.label;option.append(label);return option}
 private bulkItems(sourceScope=false){
  if(!sourceScope)return this.visible.filter(item=>!item.disabled);
  if(!this.opts.read&&!this.opts.paged)return this.base.filter(item=>!item.disabled);
  if(this.range&&(this.range.inFlight||!this.range.revision||this.range.error))return [];
  const proof=this.completeBulkPage;
  return proof&&proof.provider===this.opts.paged&&proof.scope===JSON.stringify(this.getCascadeFilter())?proof.items.filter(item=>!item.disabled):[]
 }
 private captureBulkPage(result:ChoicePageResult,term:string){
  const provider=this.opts.paged;if(!this.sourceBulk()||!provider)return;
  const scope=JSON.stringify(this.getCascadeFilter());
  if(!term&&this.pageOffset===0&&result.items.length===result.total){this.completeBulkPage={items:result.items,provider,revision:result.revision,scope};return}
  const old=this.completeBulkPage;
  if(!term||!old||old.provider!==provider||old.scope!==scope||!result.revision||old.revision!==result.revision||result.total>old.items.length||result.items.some(item=>!old.items.some(previous=>previous.value===item.value&&previous.label===item.label&&previous.disabled===item.disabled&&previous.group===item.group)))this.completeBulkPage=undefined
 }
 private captureBulkRange(store:ChoiceRangeStore){
  if(!this.sourceBulk())return;
  if(store.error){this.completeBulkPage=undefined;return}
  if(store.total===null||!store.revision||store.inFlight)return;
  const provider=this.opts.paged!,scope=JSON.stringify(this.getCascadeFilter()),total=store.total;
  if(!store.query.term){
   if(total>2000){this.completeBulkPage=undefined;return}
   const items:Choice[]=[];for(let i=0;i<total;i++){const item=store.itemAt(i);if(!item){this.completeBulkPage=undefined;return}items.push(item)}
   this.completeBulkPage={items,provider,scope,revision:store.revision};return
  }
  const old=this.completeBulkPage,items=store.choices();
  if(!old||old.provider!==provider||old.scope!==scope||old.revision!==store.revision||total>old.items.length||items.some(item=>!old.items.some(previous=>previous.value===item.value&&previous.label===item.label&&previous.disabled===item.disabled&&previous.group===item.group)))this.completeBulkPage=undefined
 }
 private sourceBulk(){return this.opts.selectAllScope==='source'}
 private bulkReady(){return this.mode==='multi'&&!this.destroyed&&!this.disabled&&!this.readOnly&&this.pop.open&&!this.loading&&!this.failure&&!this.range?.error}
 private bulkState(items:readonly Choice[],values:readonly ChoiceValue[]){const selected=new Set(values),selectedCount=items.reduce((n,item)=>n+Number(selected.has(item.value)),0);return {selectedCount,all:items.length>0&&selectedCount===items.length}}
 private bulkAvailable(checked:boolean,items:readonly Choice[],values:readonly ChoiceValue[],selectedCount:number,sourceScope=false){const limit=sourceScope&&this.sourceBulk()&&!this.opts.read&&!this.opts.paged?100000:2000;return items.length>0&&items.length<=limit&&(!checked||values.length+items.length-selectedCount<=this.selectionLimit())}
 private renderBulk(){
  if(!this.bulk)return;const sourceScope=this.sourceBulk(),items=this.bulkItems(sourceScope),values=this.state as ChoiceValue[],focused=this.bulkButton!==undefined&&document.activeElement===this.bulkButton;
  const unresolved=sourceScope&&!!(this.opts.read||this.opts.paged)&&!items.length&&(!this.completeBulkPage||this.completeBulkPage.provider!==this.opts.paged);
  this.bulk.hidden=!this.pop.open||this.loading||this.failure||!items.length&&!unresolved||!!this.range?.error;
  if(this.bulk.hidden){this.bulk.replaceChildren();this.bulkButton=undefined;if(focused&&this.pop.open&&!this.disabled&&!this.readOnly)this.input.focus({preventScroll:true});return}
  const {selectedCount,all}=this.bulkState(items,values),available=this.bulkAvailable(!all,items,values,selectedCount,sourceScope);
  let next=this.bulkButton;
  if(!next){next=this.bulkButton=button('',undefined,'xv-btn xv-choice-bulk-action');this.bulk.append(next);const target=next;
   target.addEventListener('click',event=>{
    if(this.bulkButton!==target||target.disabled||!target.isConnected||!this.bulkReady())return;
    const keyboard=event.detail===0&&document.activeElement===target;
    const items=this.bulkItems(this.sourceBulk()),{all}=this.bulkState(items,this.state as ChoiceValue[]);
    this.commitBulk(!all,true,target);
    if(!this.destroyed&&this.pop.open&&!this.disabled&&!this.readOnly){
     if(keyboard&&this.bulkButton&&!this.bulkButton.disabled&&!this.bulk?.hidden)this.bulkButton.focus({preventScroll:true});
     else this.input.focus({preventScroll:true})
    }
   },{signal:this.events.signal});
   target.addEventListener('keydown',e=>this.headerKeyboard(e),{signal:this.events.signal})
  }
  const mixed=selectedCount>0&&!all,nextState=all?'true':mixed?'mixed':'false';
  next.disabled=this.disabled||this.readOnly||!available&&!this.opts.selectAllChange;next.dataset.xvBulkDefault=String(available);
  const scopeText=sourceScope?unresolved?'Chưa xác minh toàn bộ nguồn; cần ứng dụng cung cấp danh sách hoàn chỉnh.':'Tất cả mục trong nguồn dữ liệu đã xác minh.':'Chỉ mục đã tải, không tự tải toàn bộ dữ liệu.';
  const limitation=!available&&!all?' Không thể chọn mặc định trong giới hạn số mục.':!available?' Không thể bỏ chọn mặc định trong giới hạn số mục.':'';
  next.setAttribute('aria-description',scopeText+limitation);next.title=scopeText+limitation;next.replaceChildren();
  if(this.opts.checkboxes){next.removeAttribute('aria-pressed');next.setAttribute('role','checkbox');next.setAttribute('aria-checked',nextState);const mark=el('span','xv-choice-bulk-check');mark.setAttribute('aria-hidden','true');if(all)mark.append(icon('check'));if(mixed)mark.append(el('span','xv-bulk-mixed-mark'));next.append(mark)}
  else{next.removeAttribute('role');next.removeAttribute('aria-checked');next.setAttribute('aria-pressed',nextState)}
  const title=sourceScope&&unresolved?(this.opts.messages?.selectAll??'Chọn tất cả')+' (chưa xác minh)':sourceScope?(this.opts.messages?.selectAll??(all?'Bỏ chọn tất cả':'Chọn tất cả'))+' ('+items.length+')':this.opts.messages?.selectAll!==undefined?this.opts.messages.selectAll+' ('+items.length+' đã tải)':all?'Bỏ chọn mục đã tải ('+items.length+')':'Chọn mục đã tải ('+items.length+')';
  next.append(el('span','xv-choice-bulk-label',title));if(focused&&next.disabled&&!this.disabled&&!this.readOnly)this.input.focus({preventScroll:true})
 }
 /** The canonical event is only for actual header activation. Direct API use
  * retains previous post-commit behavior. Never implicitly load a remote item. */
 selectAllLoaded(selected=true):boolean{return this.commitBulk(selected,false)}
 /** Select or deselect all eligible items in the complete current source. */
 selectAllSource(selected=true):boolean{return this.commitBulk(selected,false,undefined,true)}
 private commitBulk(checked:boolean,user:boolean,button?:HTMLButtonElement,sourceScope=user&&this.sourceBulk()):boolean{
  if(typeof checked!=='boolean'||this.selecting||this.bulkSelecting||!this.bulkReady())return false;
  const items=this.bulkItems(sourceScope);if(!items.length&&!(user&&sourceScope&&this.opts.selectAllChange))return false;
  const values=this.state as ChoiceValue[],selected=new Set(values),{selectedCount}=this.bulkState(items,values),available=this.bulkAvailable(checked,items,values,selectedCount,sourceScope);
  const epoch=this.requestId,valueEpoch=this.valueCommitEpoch,range=this.range,first=this.rangeFirst,end=this.rangeEnd,visible=this.visible,term=this.acceptedTerm,offset=this.pageOffset,base=this.base,proof=this.completeBulkPage;
  const current=()=>{if(!this.bulkReady()||this.requestId!==epoch||this.valueCommitEpoch!==valueEpoch||this.state!==values||this.range!==range||this.rangeFirst!==first||this.rangeEnd!==end||this.acceptedTerm!==term||this.pageOffset!==offset||button&&(!button.isConnected||this.bulkButton!==button||this.bulk?.hidden))return false;if(sourceScope)return this.base===base&&this.completeBulkPage===proof;if(this.visible===visible)return true;const now=this.bulkItems();return now.length===items.length&&now.every((item,i)=>item===items[i])};
  this.bulkSelecting=true;try{
   if(user&&this.opts.selectAllChange){let prevented=false;const sender=this as unknown as ChoiceWidget<ChoiceValue[]>;const event:ChoiceSelectAllChangeEvent=Object.freeze({sender,checked,scope:sourceScope?'source':'loaded',loadedCount:items.length,selectedCount,defaultAvailable:available,get defaultPrevented(){return prevented},preventDefault(){prevented=true}});
    if(this.opts.selectAllChange.call(sender,event)===false||prevented)return false;
   }
   if(!available||!current())return false;
   const changed=items.filter(item=>checked?!selected.has(item.value):selected.has(item.value));if(!changed.length)return true;
   const ids=changed.map(item=>item.value),affected=new Set(ids),next=checked?[...values,...ids]:values.filter(id=>!affected.has(id));if(next.length>this.selectionLimit())return false;
   for(const item of changed){if((checked?this.opts.onSelect?.({...item}):this.opts.onDeselect?.({...item}))===false||!current())return false}
   if(sourceScope&&this.opts.paged)this.remember([...this.visible,...items]);
   this.setChoiceValue(next as V,true,'bulk');
   if(!this.destroyed&&this.valueCommitEpoch===valueEpoch+1&&JSON.stringify(this.value())===JSON.stringify(next)){try{this.opts.onSelectAllChange?.({selected:checked,ids:[...ids],loadedCount:items.length})}catch(error){this.reportChoice(error)}}
   return true
  }catch(error){this.reportChoice(error);return false}finally{this.bulkSelecting=false}
 }
 private noData(){const node=el('div','xv-list-message xv-choice-empty');if(this.opts.noDataTemplate!==undefined)this.appendTemplate(node,this.opts.noDataTemplate,this.message('noData','Không có dữ liệu'));else{const sym=icon('empty');sym.setAttribute('width','24');sym.setAttribute('height','24');sym.setAttribute('aria-hidden','true');node.append(sym,el('span','',this.message('noData','Không có dữ liệu')))}return node}
 /** Remove a selected multi ID with cancellable deselect event. Programmatic setValue still bypasses user events. */
 deselect(value:ChoiceValue,emit=true):boolean{if(this.mode!=='multi'||this.disabled||this.readOnly)return false;const values=this.state as ChoiceValue[];if(!values.includes(value))return false;const item=this.known.get(value)??{value,label:String(value)};if(this.opts.onDeselect?.({...item})===false||this.destroyed||this.disabled||this.readOnly||this.state!==values)return false;this.setChoiceValue(values.filter(v=>v!==value) as V,emit,'deselection');if(this.pop.open)this.renderOptions();return true}
 /** Clear explicitly, preserving a vetoed multi selection atomically. */
 clear(emit=true):boolean{if(this.disabled||this.readOnly)return false;if(this.mode==='multi'){const values=this.state as ChoiceValue[];for(const value of values){const item=this.known.get(value)??{value,label:String(value)};if(this.opts.onDeselect?.({...item})===false||this.destroyed||this.disabled||this.readOnly||this.state!==values)return false}this.setChoiceValue([] as unknown as V,emit,'clear')}else if(this.fieldMode())this.applyValue(null as V,emit,null,'clear',true,'');else this.setChoiceValue((this.mode==='dropdown'?null:'') as V,emit,'clear');this.pop.hide(false,'selection');return true}
 setItems(items:readonly Choice[]){const formerFieldId=this.fieldMode()?this.selectedTextId:undefined;if(this.boundDataSource)throw Error('Use setDataSource to replace a bound DataSource');if(this.opts.cascadeFrom)throw Error('Use setDataSource for cascading sources');const base=validatedChoices(items);if(this.opts.paged&&base.length>200)throw Error('Paged choices seed max 200');this.completeBulkPage=undefined;this.cancelInitialIndex();this.initialLabel=undefined;this.initialMultiLabels.clear();this.selectedTextId=undefined;this.cancelSuggestion(true);this.highlightPending=false;this.dropRange();this.ctl?.abort();this.delay.cancel();this.requestId++;this.summaryMaxTotal=null;this.base=groupedChoices(base);this.allBase=base;this.opts={...this.opts,dataSource:undefined,items:base};this.records.clear();this.recordPositions.clear();this.rawPrimitives.clear();this.relations.clear();this.resolver?.abort();this.resolveEpoch++;this.resolutionAnchor=undefined;this.resolutionPending=false;this.searched=false;this.visible=[];this.pageTotal=null;this.loading=false;this.failure=false;this.remember([]);if(this.fieldMode()&&formerFieldId!==undefined){const found=this.known.get(formerFieldId);if(found&&!found.disabled)this.applyValue(found.value as V,false,found);else this.applyValue(null as V,false,null,'programmatic',false,'')}else if(this.textChoice()&&!this.fieldMode())this.selectedTextId=this.inferTextId(this.state);this.renderValue(this.pop.open&&this.editingTerm);const updateRequest=this.requestId;this.updateFooter('unbound','',true);if(this.destroyed||this.requestId!==updateRequest)return;if(this.pop.open||this.opts.autoBind||this.boundOnce&&!this.opts.read&&!this.opts.paged)void this.requestChoices(this.pop.open?this.acceptedTerm:'',0);void this.resolveSelection();this.notifyValue()}
 /** Replace the source atomically, cancel pending reads/resolution, keep values but not labels from previous source. */
 setDataSource(source:readonly Choice[]|readonly ChoiceValue[]|ChoiceSourceOptions|DataSource<any>):void;
 setDataSource(source:DataSourceOptions<any>&({data:readonly object[]}|{transport:NonNullable<DataSourceOptions<any>['transport']>})):void;
 setDataSource(source:readonly Choice[]|readonly ChoiceValue[]|ChoiceSourceOptions|DataSourceOptions<any>|DataSource<any>){
  if(this.destroyed)throw Error('Choice disposed');
  const initialSource=this.boundDataSource,initialEpoch=this.requestId,initialValueEpoch=this.valueCommitEpoch,initialOpts=this.opts;
  const fields={dataTextField:this.opts.dataTextField,dataValueField:this.opts.dataValueField,dataDisabledField:this.opts.dataDisabledField,dataGroupField:this.opts.dataGroupField,retainRecords:this.opts.retainRecords};
  let raw:ChoiceSourceOptions,created:DataSource<any>|undefined,committed=false;
  try{
   if(source instanceof DataSource)raw={...fields,dataSource:source};
   else if(Array.isArray(source))raw=primitiveChoiceSource(source)?{dataSource:source}:{items:source as readonly Choice[]};
   else{
    if(!source||typeof source!=='object'||Object.getPrototypeOf(source)!==Object.prototype&&Object.getPrototypeOf(source)!==null)throw TypeError('Invalid Choice source configuration');
    const values:Record<string,unknown>={};
    for(const key of Reflect.ownKeys(source)){const d=Object.getOwnPropertyDescriptor(source,key)!;if(typeof key!=='string'||!d.enumerable||!('value'in d)||['__proto__','constructor','prototype'].includes(key))throw TypeError('Invalid Choice source option');values[key]=d.value}
    // A bare legacy read callback remains a Choice reader; native remote
    // callback-only configurations are unambiguous inside dataSource:{read}.
    const choiceKeys=new Set(['retainRecords','items','dataSource','dataSourcePaging','dataTextField','dataValueField','dataDisabledField','dataGroupField','read','paged']);
    const nativeKeys=['data','transport','pageSize','page','schema','serverPaging','serverSorting','serverFiltering','serverGrouping','serverAggregates','clientReadLimit','type','idField','sort','filter','group','aggregate','batch','commitBatch','autoSync','groupPaging','groupedPageRead','offlineStorage','offlineEdits','offlineJournal','events','onListenerError','accentFoldingFiltering','inPlaceSort'];
    if(Object.keys(values).some(k=>nativeKeys.includes(k)))raw={...fields,dataSource:values as DataSourceOptions<any>};
    else{if(Object.keys(values).some(k=>!choiceKeys.has(k)))throw TypeError('Unknown Choice source option');raw=values as ChoiceSourceOptions}
   }
   if(raw.dataSource!==undefined&&!(raw.dataSource instanceof DataSource)&&!Array.isArray(raw.dataSource)){
    created=DataSource.create(raw.dataSource as DataSourceOptions<any>);
    raw={...fields,...raw,dataSource:created,...(created.remote?{dataSourcePaging:{...raw.dataSourcePaging,pageSize:raw.dataSourcePaging?.pageSize??Math.min(created.query.take,200)}}:{})};
   }
   if(this.recordPresentationRequired){if(raw.retainRecords===false)throw TypeError('Raw choice presentation requires retainRecords');raw={...raw,retainRecords:true}}else if(this.directDataItemMode()&&raw.retainRecords===undefined&&this.opts.retainRecords===true)raw={...raw,retainRecords:true};
   const config=normalizeChoiceSource(applyVirtualRange(raw,this.virtualConfig)),base=sourceChoices(config),meta=choiceMetadata(config,base,this.opts.cascadeFromField);
   if(Array.isArray(this.state)&&this.state.length>this.selectionLimit(!!config.paged))throw RangeError('Selection exceeds source limit');
   if(this.destroyed||this.boundDataSource!==initialSource||this.requestId!==initialEpoch||this.valueCommitEpoch!==initialValueEpoch||this.opts!==initialOpts)throw Error('Choice source changed during preflight');
   const formerOwned=this.ownedDataSource,ds=raw.dataSource instanceof DataSource?raw.dataSource:undefined;
   this.sourceUnsubscribe?.();this.sourceUnsubscribe=undefined;this.boundDataSource=undefined;
   this.ownedDataSource=created??(formerOwned===ds?formerOwned:undefined);this.sourceAccentLocale=ds?.accentFoldingFiltering;this.bindDataSource(ds);committed=true;
   try{this.replaceSource(config,base,meta,!!ds&&!ds.remote)}finally{if(formerOwned&&formerOwned!==ds)formerOwned.dispose()}
  }finally{if(!committed)created?.dispose()}
 }
 /** Actual native source: inline configuration is widget-owned; supplied instance remains caller-owned. */
 get dataSource():DataSource<any>|undefined{return this.boundDataSource}
 getDataSource(){return this.boundDataSource}
 private bindDataSource(ds?:DataSource<any>){
 this.boundDataSource=ds;if(!ds||ds.remote||this.destroyed)return;
 const sync=()=>{if(this.destroyed||this.boundDataSource!==ds)return;
 let config:ChoiceSourceOptions,base:Choice[],meta:ReturnType<typeof choiceMetadata>;
 try{
 config=normalizeChoiceSource({dataSource:ds,dataTextField:this.opts.dataTextField,dataValueField:this.opts.dataValueField,dataDisabledField:this.opts.dataDisabledField,dataGroupField:this.opts.dataGroupField,retainRecords:this.opts.retainRecords});
 base=sourceChoices(config);meta=choiceMetadata(config,base,this.opts.cascadeFromField);
 }catch(error){const empty={dataSource:[] as object[],dataTextField:this.opts.dataTextField,dataValueField:this.opts.dataValueField,dataDisabledField:this.opts.dataDisabledField,dataGroupField:this.opts.dataGroupField,retainRecords:this.opts.retainRecords};this.replaceSource(empty,[],choiceMetadata(empty,[],this.opts.cascadeFromField),true,true);this.reportChoice(error);return}
 this.replaceSource(config,base,meta,true,false,true);
 };
 this.sourceUnsubscribe=ds.on('change',event=>{if(['replace','mutation','stage','recover','sync','cancel','push'].includes(event.action))sync()});
 }
 private replaceSource(config:ChoiceSourceOptions,base:Choice[],meta:ReturnType<typeof choiceMetadata>,localBound=false,invalid=false,preserveRecordIdentity=false){this.directMapProof=undefined;this.directMappedPrimitive=undefined;this.directItemProof=undefined;this.completeBulkPage=undefined;const formerFieldId=this.fieldMode()?this.selectedTextId:undefined,formerTextId=preserveRecordIdentity&&this.opts.retainRecords===true&&this.textChoice()&&!this.fieldMode()?this.selectedTextId:undefined;this.cancelInitialIndex();this.initialLabel=undefined;this.initialMultiLabels.clear();this.selectedTextId=undefined;this.cancelSuggestion(true);this.highlightPending=false;this.dropRange();this.ctl?.abort();this.resolver?.abort();this.delay.cancel();this.requestId++;this.resolveEpoch++;this.resolutionAnchor=undefined;this.resolutionPending=false;this.opts={...this.opts,retainRecords:config.retainRecords,items:config.items,dataSource:config.dataSource,dataTextField:config.dataTextField,dataValueField:config.dataValueField,dataDisabledField:config.dataDisabledField,dataGroupField:config.dataGroupField,read:config.read,paged:config.paged?{...config.paged,scroll:typeof config.paged.scroll==='object'?{...config.paged.scroll}:config.paged.scroll}:undefined};this.allBase=base;this.records=meta.records;this.recordPositions=meta.positions;this.rawPrimitives=meta.primitives;this.relations=meta.relations;this.refreshCascadeBase(!preserveRecordIdentity);this.visible=[];this.searched=false;this.loading=false;this.failure=false;this.pageOffset=0;this.pageTotal=null;this.pageError=null;this.index=-1;let next=this.value();if(localBound&&this.mode==='dropdown'&&next!==null&&!this.known.has(next as ChoiceValue))next=null as V;else if(localBound&&this.mode==='multi')next=(next as ChoiceValue[]).filter(v=>this.known.has(v)) as V;else if(this.opts.cascadeFrom&&!this.cascadeValueAllowed(next))next=this.emptyValue();let clearing=JSON.stringify(next)!==JSON.stringify(this.state);if(this.fieldMode()&&formerFieldId!==undefined){const found=this.known.get(formerFieldId);clearing=true;if(found&&!found.disabled&&!this.cascadeBlocked)this.applyValue(found.value as V,false,found);else this.applyValue(null as V,false,null,'programmatic',false,'')}
 else if(formerTextId!==undefined){clearing=true;const found=this.known.get(formerTextId),draft=this.pop.open&&this.editingTerm;if(found&&!found.disabled&&!this.cascadeBlocked)this.applyValue(found.label as V,false,found,'programmatic',false,undefined,draft);else{this.applyValue(next,false,null,'programmatic',false,undefined,draft);this.notifyValue(false)}}else if(clearing)this.setChoiceValue(next,false,'programmatic',false);else{if(this.textChoice()&&!this.fieldMode())this.selectedTextId=this.inferTextId(this.state);this.renderValue(this.pop.open&&this.editingTerm)}const updateRequest=this.requestId;this.updateFooter(invalid?'error':'unbound','',true);if(this.destroyed||this.requestId!==updateRequest)return;if(!invalid&&(this.pop.open||this.opts.autoBind||this.boundOnce&&!this.opts.read&&!this.opts.paged))void this.requestChoices(this.pop.open?this.acceptedTerm:'',0);else this.renderOptions();void this.resolveSelection();if(!clearing)this.notifyValue();if(this.opts.cascadeFrom)this.opts.onCascade?.({field:this.opts.cascadeFromField!,parentValue:this.parentValue,reason:'source'})}
 /** Re-render the present loaded popup projection and footer. Do not cancel/debounce,
  * query, resolve, change selection, emit dataBound or advance a remote range. */
 repaint():void{
  if(this.destroyed||this.painting||this.repainting)return;
  const request=this.requestId,range=this.range,open=this.pop.open,active=document.activeElement;
  // Options use active-descendant focus; native pager and retry actions are real
  // buttons and lose their node during repaint. Restore only the same live action.
  const action=active instanceof HTMLElement&&this.pop.node.contains(active)?['.xv-choice-prev','.xv-choice-next','.xv-choice-retry'].find(sel=>active.matches(sel)):undefined;
  this.repainting=true;
  try{
   this.fixedGroupKey=undefined;
   this.renderOptions(false);
   if(this.destroyed||this.requestId!==request||this.range!==range||this.pop.open!==open)return;
   this.updateFooter(this.footerStatus,this.acceptedTerm,true);
   if(action&&!this.destroyed&&this.requestId===request&&this.range===range&&this.pop.open&&open&&!this.disabled&&!this.readOnly&&(document.activeElement===document.body||document.activeElement===active)){
    const target=this.pop.node.querySelector<HTMLButtonElement>(action);
    if(target&&!target.disabled&&target.isConnected)target.focus({preventScroll:true})
   }
  }finally{this.repainting=false}
 }
 /** Default remains the previous reload contract. Explicit read:false or
  * refreshMode:'repaint' performs the Kendo-style no-read refresh. */
 async refresh(options:ChoiceRefreshOptions={}):Promise<void>{
  if(!options||typeof options!=='object'||Array.isArray(options)||(Object.getPrototypeOf(options)!==Object.prototype&&Object.getPrototypeOf(options)!==null))throw TypeError('Invalid choice refresh options');
  for(const key of Reflect.ownKeys(options)){
   const d=Object.getOwnPropertyDescriptor(options,key);
   if(key!=='read'||!d||!('value' in d)||(d.value!==undefined&&typeof d.value!=='boolean'))throw TypeError('Invalid choice refresh option');
  }
  if(this.destroyed)return;
  const read=Object.getOwnPropertyDescriptor(options,'read')?.value??(this.opts.refreshMode!=='repaint');
  if(!read){this.repaint();return}
  this.cancelSuggestion(true);this.delay.cancel();await this.requestChoices(this.acceptedTerm,this.opts.paged&&!this.opts.paged.scroll?this.pageOffset:0);await this.resolveSelection()
 }
 /** Read the current loaded/filter result, not all server records. */
 getItems():Choice[]{return (this.searched?this.visible:this.base).map(item=>({...item}))}
 /** Current rendered, verified data options only. No groups, placeholders, or synthetic optionLabel. */
 items():HTMLElement[]{if(this.destroyed||!this.pop.open||this.loading||this.failure)return [];return this.renderedOptions.filter(node=>node.isConnected&&this.list.contains(node)&&this.renderedOptionItems.has(node))}
 private optionReference(node:HTMLElement):{item:Choice;index:number}|undefined{if(!(node instanceof HTMLElement)||!this.items().includes(node))return undefined;const bound=this.renderedOptionItems.get(node);if(!bound)return undefined;const current=this.opts.paged?.scroll?this.range?.itemAt(bound.index):(this.searched?this.visible:this.base)[bound.index];return current===bound.item?bound:undefined}
 dataItems():Choice[];
 dataItems(options:ChoiceRecordReadOptions):object[];
 dataItems(options:ChoiceModelReadOptions):NativeModelHandle<any>[];
 dataItems(options:ChoiceRawReadOptions):ChoiceRawRecord[];
 dataItems(options?:ChoiceRecordReadOptions|ChoiceModelReadOptions|ChoiceRawReadOptions):Choice[]|object[]|NativeModelHandle<any>[]|ChoiceRawRecord[]{
  if(options!==undefined){
   const mode=choiceRecordReadMode(options);
   const ids=this.mode==='multi'?[...this.state as ChoiceValue[]]:this.dataItems().map(item=>item.value);
   return ids.flatMap(id=>{const record=mode==='model'?this.getRecordModel(id):mode==='raw'?this.rawChoiceRecord(id):this.getRecord(id);return record===undefined?[]:[record]})
  }
  if(this.mode==='multi')return (this.state as ChoiceValue[]).flatMap(v=>this.known.has(v)?[{...this.known.get(v)!}]:[]);const item=this.dataItem();return item?[item]:[]
 }
 dataItem(index?:number|HTMLElement):Choice|undefined;
 dataItem(index:number|HTMLElement|undefined,options:ChoiceRecordReadOptions):object|undefined;
 dataItem(index:number|HTMLElement|undefined,options:ChoiceModelReadOptions):NativeModelHandle<any>|undefined;
 dataItem(index:number|HTMLElement|undefined,options:ChoiceRawReadOptions):ChoiceRawRecord|undefined;
 dataItem(index?:number|HTMLElement,options?:ChoiceRecordReadOptions|ChoiceModelReadOptions|ChoiceRawReadOptions):Choice|object|NativeModelHandle<any>|ChoiceRawRecord|undefined{
  if(options!==undefined){const mode=choiceRecordReadMode(options),labelIndex=mode==='raw'&&this.mode==='dropdown'&&this.opts.indexMode==='dropdown'&&this.optionLabelAvailable();
   if(this.opts.optionLabelMode==='whenData'&&this.optionLabelAvailable()&&(index===this.optionLabelRow||index===undefined&&this.state===null||labelIndex&&index===0))return mode==='model'?undefined:this.getOptionLabel()?.model??undefined;
   if(labelIndex&&typeof index==='number'){if(index===0)return undefined;index--}
   const item=this.dataItem(index);return item===undefined?undefined:mode==='model'?this.getRecordModel(item.value):mode==='raw'?this.rawChoiceRecord(item.value):this.getRecord(item.value)}
  if(index!==undefined){const item=typeof index==='number'?(this.opts.paged?.scroll?this.range?.itemAt(index):(this.searched?this.visible:this.base)[index]):this.optionReference(index)?.item;return item&&{...item}}if(this.mode==='multi')return this.dataItems()[0];const item=this.mode==='dropdown'?this.known.get(this.state as ChoiceValue):this.selectedTextId===undefined?undefined:this.known.get(this.selectedTextId);return item&&(!this.textChoice()||this.fieldMode()&&item.value===this.state||item.label===this.state)?{...item}:undefined
 }
 select():number;
 select(target:number|HTMLElement|((item:Choice)=>boolean),emit?:boolean):void;
 select(target?:number|HTMLElement|((item:Choice)=>boolean),emit=false):number|void{
  if(this.destroyed)throw Error('Choice disposed');const listIndex=this.mode==='dropdown'&&this.opts.indexMode==='dropdown',labelOffset=listIndex&&this.optionLabelAvailable()?1:0;if(target===undefined){if(labelOffset&&this.state===null)return 0;if(!this.searched&&this.initialIndexResult){const item=this.known.get(this.initialIndexResult.id);if(item&&this.selected(item))return this.initialIndexResult.index+labelOffset}if(this.opts.paged?.scroll){const i=this.items().find(node=>{const b=this.optionReference(node);return !!b&&this.selected(b.item)});return i?this.optionReference(i)!.index+labelOffset:-1}const index=(this.searched?this.visible:this.base).findIndex(item=>this.selected(item));return index<0?index:index+labelOffset}
  if(listIndex&&this.opts.autoBind===false&&!this.boundOnce)return;
  if(labelOffset&&(target===0||target===this.optionLabelRow)){this.applyValue(null as V,emit,null,'programmatic',true);return}
  let item:Choice|undefined;
  if(typeof target==='number'){if(!Number.isSafeInteger(target)||target<0)throw RangeError('Invalid item index');item=this.dataItem(target-labelOffset)}
  else if(typeof target==='function'){if(this.virtual||this.opts.paged?.scroll||(!listIndex&&(this.opts.paged||this.opts.read)))throw Error('Predicate selection requires a nonvirtual choice view');if(listIndex&&(this.opts.paged||this.opts.read)&&(!this.searched||!this.boundOnce||this.loading||this.failure))return;const source=this.searched?this.visible:this.base,request=this.requestId,epoch=this.valueCommitEpoch;const found=source.find(c=>target({...c})===true);if(this.destroyed||request!==this.requestId||source!==(this.searched?this.visible:this.base)||listIndex&&epoch!==this.valueCommitEpoch)throw Error('Choice source changed during predicate');item=found&&{...found}}
  else item=this.dataItem(target);
  if(!item||item.disabled)throw RangeError('Choice not available');if(this.mode==='multi'){const selected=this.state as ChoiceValue[];if(!selected.includes(item.value))this.setValue([...selected,item.value] as V,emit)}else this.applyValue((this.mode==='dropdown'||this.fieldMode()?item.value:this.selectedText(item)) as V,emit,item,'programmatic',true)
 }
 /** Get committed display text, or set exact loaded/local text silently on DropDownList/ComboBox. */
 text():string;
 text(value:string):string;
 text(value?:string):string{
  if(value===undefined)return Array.isArray(this.state)?this.state.map(v=>this.label(v)).join(', '):this.mode==='dropdown'?this.label(this.state as ChoiceValue|null):this.fieldMode()?this.fieldText:String(this.state??'');
  this.validateTextSetter(value);this.cancelInitialIndex();
  const result=this.textCandidate(value);
  if(result===undefined)throw RangeError('Choice text unavailable or ambiguous; use setText for a paged source');
  this.commitTextSetter(value,result);return this.text();
 }
 private validateTextSetter(value:string){
  if(this.destroyed)throw Error('Choice disposed');
  if(this.mode!=='dropdown'&&this.mode!=='combo')throw TypeError('Text setter requires DropDownList or ComboBox');
  if(typeof value!=='string'||value.length>1000)throw RangeError('Invalid choice text');
  if(this.cascadeBlocked&&value!=='')throw Error('Choice does not belong to the active cascade');
 }
 /** Undefined means unresolved or ambiguous, null means an intentional empty/custom label. */
 private textCandidate(value:string):Choice|null|undefined{
  if(value==='')return null;
  if(this.mode==='dropdown'&&this.optionLabelText===value)return (this.opts.paged||this.opts.read?[...this.known.values()]:this.base).some(r=>r.label===value)?undefined:null;
  if(this.mode==='combo'&&this.opts.autoBind===false&&!this.boundOnce)return null;
  const source=this.opts.paged||this.opts.read?[...this.known.values()]:this.base;
  const available=source.filter(row=>row.label===value);
  if(available.length>1||available[0]?.disabled)return undefined;
  if(available.length===1)return available[0];
  return this.mode==='combo'&&!this.opts.paged&&!this.opts.read?null:undefined;
 }
 private commitTextSetter(value:string,item:Choice|null){
  // Use explicit binding identity. The null path must not infer a local ID
  // for an explicitly unbound ComboBox or unknown custom text.
  this.editingTerm=false;this.initialLabel=undefined;
  if(item)this.known.set(item.value,item);
  if(this.fieldMode()){if(item)this.applyValue(item.value as V,false,item,'programmatic',true);else this.commitMappedText(value,false,'programmatic')}else this.applyValue((this.mode==='dropdown'?item?.value??null:value) as V,false,item,'programmatic',true);
  if(!this.destroyed)this.notifyBinding();
 }
 /** Resolve an exact text through one bounded paged query; never fetch-all or change displayed search/page. */
 async setText(value:string):Promise<boolean>{
  this.validateTextSetter(value);this.cancelInitialIndex();
  const candidate=this.textCandidate(value),provider=this.opts.paged;
  if(candidate!==undefined&&(!provider||value===''||this.mode==='dropdown'&&this.optionLabelText===value||this.mode==='combo'&&this.opts.autoBind===false&&!this.boundOnce)){this.commitTextSetter(value,candidate);return true}
  if(!provider){
   const reader=this.opts.read;if(!reader)return false;
   const ctl=new AbortController();this.initialIndexCtl=ctl;
   const epoch=this.requestId,commit=this.valueCommitEpoch,state=this.state,selected=this.selectedTextId,disabled=this.disabled,readOnly=this.readOnly,cascade=this.getCascadeFilter();
   const current=()=>!this.destroyed&&!this.cascadeBlocked&&this.initialIndexCtl===ctl&&!ctl.signal.aborted&&this.requestId===epoch&&this.valueCommitEpoch===commit&&this.state===state&&this.selectedTextId===selected&&this.disabled===disabled&&this.readOnly===readOnly&&this.opts.read===reader;
   try{
    const raw=await this.readInitialBounded(ctl.signal,signal=>reader(value,signal,cascade?{...cascade}:undefined),'Exact choice text');
    if(!current())return false;
    if(!Array.isArray(raw)||raw.length>INITIAL_LOOKUP_LIMIT)throw RangeError('Exact choice text requires a bounded callback result (max 10000)');
    const matches=validatedChoices(raw).filter(item=>item.label===value);
    if(matches.length>1||matches[0]?.disabled||this.mode==='dropdown'&&!matches.length)return false;
    this.initialIndexCtl=undefined;this.commitTextSetter(value,matches[0]??null);return true
   }catch(error){if(current())this.reportChoice(error);return false}
   finally{if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
  }
  const ctl=new AbortController();this.initialIndexCtl=ctl;
  const epoch=this.requestId,state=this.state,selected=this.selectedTextId,disabled=this.disabled,readOnly=this.readOnly;
  const q:ChoiceQuery={...this.query(value,0),term:value,filter:'eq',ignoreCase:false};
  const guard=()=>!this.destroyed&&this.initialIndexCtl===ctl&&!ctl.signal.aborted&&this.requestId===epoch&&this.state===state&&this.selectedTextId===selected&&this.disabled===disabled&&this.readOnly===readOnly;
  let timedOut=false;const timer=setTimeout(()=>{timedOut=true;ctl.abort()},typeof provider.scroll==='object'?provider.scroll.requestTimeout??15000:15000);
  try{
   const raw=await new Promise<ChoicePageResult>((resolve,reject)=>{ctl.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true});Promise.resolve().then(()=>{ctl.signal.throwIfAborted();return provider.read({...q,...(q.cascade?{cascade:{...q.cascade}}:{})},ctl.signal)}).then(resolve,reject)});
   if(!guard())return false;
   const page=validateChoicePage(raw,q);
   if(provider.scroll&&!page.revision)throw Error('Remote text resolution requires revision');
   if(page.items.some(row=>row.label!==value))throw Error('Choice text resolution returned a nonmatching label');
   if(page.total>1||page.items[0]?.disabled||this.mode==='dropdown'&&this.optionLabelText===value)return false;
   const item=page.items[0]??null;if(!item&&this.mode==='dropdown')return false;
   this.initialIndexCtl=undefined;this.commitTextSetter(value,item);return true;
  }catch(error){if(!this.destroyed&&this.initialIndexCtl===ctl&&(!ctl.signal.aborted||timedOut))this.reportChoice(timedOut?Error('Choice text resolution timed out'):error);return false}
  finally{clearTimeout(timer);if(this.initialIndexCtl===ctl)this.initialIndexCtl=undefined}
 }
 /** Immediate programmatic lookup; keyboard typing continues to use debounce. */
 async search(term:string):Promise<void>{if(this.disabled||this.readOnly||this.destroyed)return;if(typeof term!=='string'||term.length>10000)throw Error('Invalid search term');if(this.opts.filter==='none'){if(term.length>1000)throw Error('Invalid search term');if(!this.pop.open)this.open();if(this.pop.open&&this.opts.unfilteredSearch==='prefix')await this.navigatePrefix(term,this.mode==='dropdown'?'silent':'highlight');else if(this.pop.open&&!this.textChoice())this.nonePrefix(term,false);return}const raw=this.normalizeTokens(term).text;term=this.tokenParts(raw).token;if(term.length>1000)throw Error('Invalid search term');if(!this.allowOpening()||!this.acceptSearch(term))return;this.cancelInitialIndex();this.cancelSuggestion(true);this.editingTerm=true;this.delay.cancel();this.activeSearchInput().value=raw;this.syncFieldInput();this.acceptedInput=raw;this.acceptedCaret=raw.length;if(!this.show())return;if(this.popupFilter)this.focusCurrentChoice();await this.requestChoices(term,0)}
 focus(){this.input.focus()}
 isOpen():boolean{return this.pop.open}
 toggle(open=!this.pop.open){if(open)this.open();else this.pop.hide(false,'toggle')}
 getFieldOptions():InputFieldOptions{return fieldOptionsSnapshot(this.opts,this.userDisabled,this.readOnly)}
 setFieldOptions(patch:InputFieldPatch):void{
  if(this.destroyed)throw Error('Choice disposed');
  if(this.updatingFields)throw Error('Field configuration already changing');
  const next=mergeFieldOptions(this.getFieldOptions(),patch),disabled=next.disabled??false,readOnly=next.readonly??false,stateChanged=disabled!==this.userDisabled||readOnly!==this.readOnly;
  updateFieldConfig(this.opts,next);
  const noFilter=this.opts.filter==='none'&&!this.textChoice()||!!this.popupFilter;
  applyInputAppearance(this.element,this.input,noFilter?{...next,inputMode:'none'}:next,undefined,true);
  this.input.setAttribute('aria-label',next.label??(this.popupFilter?undefined:this.opts.filterTitle)??'Lựa chọn');if(this.popupFilter&&this.popupFilterHost){applyInputAppearance(this.popupFilterHost,this.popupFilter,next,'search',true);this.popupFilter.setAttribute('aria-label',this.opts.filterTitle??'Tìm kiếm '+(next.label??'lựa chọn'))}this.reflectChoicePlaceholder();
  if(stateChanged){
   const epoch=this.valueCommitEpoch,draft=this.input.value,start=this.input.selectionStart,end=this.input.selectionEnd,direction=this.input.selectionDirection,suggested=this.suggestion&&this.input.value===this.suggestion.text?this.suggestion.term:undefined;
   this.updatingFields=true;
   try{
    this.cancelInitialIndex();this.userDisabled=disabled;this.readOnly=readOnly;this.disabled=disabled||this.cascadeBlocked;
    this.input.disabled=this.disabled;this.input.readOnly=readOnly||noFilter;if(this.popupFilter){this.popupFilter.disabled=this.disabled;this.popupFilter.readOnly=readOnly}this.trigger.disabled=this.disabled||readOnly;
    if(this.disabled||readOnly){this.delay.cancel();if(this.pop.open)this.pop.hide(true);else{this.ctl?.abort();this.requestId++;this.loading=false;if(this.range)this.dropRange()}this.cancelSuggestion(false)}
    this.adornments?.setState({disabled:this.disabled,readonly:this.readOnly});
    if(!this.destroyed){
     this.renderValue(this.textChoice());
     if(this.textChoice()&&epoch===this.valueCommitEpoch){
      const text=suggested??draft;if(this.input.value!==text)this.input.value=text;
      if(start!==null&&end!==null)this.input.setSelectionRange(Math.min(start,text.length),Math.min(end,text.length),direction??'none');
      this.acceptedInput=text;this.acceptedCaret=Math.min(start??text.length,text.length);this.syncFieldInput()
     }
    }
   }finally{this.updatingFields=false}
  }
  if(!this.destroyed)this.pop.refreshFieldPresentation(this.element)
 }
 enable(value=true){if(this.userDisabled===value)this.cancelInitialIndex();this.userDisabled=!value;this.applyEnabled()}
 setReadonly(value=true){if(this.readOnly!==value)this.cancelInitialIndex();this.readOnly=value;this.input.readOnly=value||!!this.popupFilter||this.opts.filter==='none'&&!this.textChoice();if(this.popupFilter)this.popupFilter.readOnly=value;if(this.popupFilter||this.opts.filter==='none'&&!this.textChoice())this.input.inputMode='none';this.trigger.disabled=this.disabled||value;this.renderValue();if(value)this.pop.hide(true);this.adornments?.setState({disabled:this.disabled,readonly:this.readOnly})}
 readonly(value=true){this.setReadonly(value)}

 destroy(){if(this.destroyed)return;this.destroyed=true;this.selectedArray=undefined;this.selectedIds=undefined;this.adornments?.destroy();this.cancelInitialIndex();this.bindingListeners.clear();this.recordBindingListeners.clear();this.sourceUnsubscribe?.();this.sourceUnsubscribe=undefined;this.boundDataSource=undefined;this.parentUnsubscribe?.();this.parentDestroyUnsubscribe?.();for(const listener of [...this.destroyListeners]){try{listener()}catch(e){this.reportChoice(e)}}this.destroyListeners.clear();this.valueListeners.clear();this.cascadeValueListeners.clear();this.dropRange();this.events.abort();this.delay.cancel();this.ctl?.abort();this.resolver?.abort();this.resolveEpoch++;this.requestId++;this.pop.destroy();this.ownedDataSource?.dispose();this.ownedDataSource=undefined;this.element.remove()}
}
export function createDropDownList(host:Host,opts:DropDownListOptions={}):ChoiceWidget<ChoiceValue|null>{if(opts.optionLabelMode!==undefined&&(!['always','whenData'].includes(opts.optionLabelMode)||opts.optionLabel===undefined))throw TypeError('Invalid option label mode');if(opts.indexMode!==undefined&&!['data','dropdown'].includes(opts.indexMode))throw TypeError('Invalid dropdown index mode');if(opts.indexMode==='dropdown'){const index=opts.index??0;if(!Number.isSafeInteger(index)||index< -1)throw RangeError('Invalid initial index');opts={...opts,index:opts.optionLabel!==undefined?Math.max(-1,index-1):index}}return new ChoiceWidget(host,'dropdown',opts,opts.value??null)}
/** Initial record values are presentation hints only, never trusted records. */
export function createMultiSelect(host:Host,opts:MultiSelectOptions={}):ChoiceWidget<ChoiceValue[]>{
 const raw=opts.value??[];if(!Array.isArray(raw))throw TypeError('Expected initial multi-select array');
 const ids:ChoiceValue[]=[],labels=new Map<ChoiceValue,string>();
 const field=(row:unknown,path:string):unknown=>{if(!safeChoicePath(path))throw TypeError('Unsafe initial choice field');for(const key of path.split('.')){if(!row||typeof row!=='object')return undefined;const descriptor=Object.getOwnPropertyDescriptor(row,key);if(!descriptor||!('value' in descriptor))return undefined;row=descriptor.value}return row};
 for(const entry of raw){if(typeof entry==='string'||typeof entry==='number'&&Number.isFinite(entry)){ids.push(entry);continue}if(!entry||typeof entry!=='object'||Array.isArray(entry))throw TypeError('Invalid initial choice record');const id=field(entry,opts.dataValueField??'value'),label=field(entry,opts.dataTextField??'label');if(!(typeof id==='string'||typeof id==='number'&&Number.isFinite(id))||typeof label!=='string'||label.length>4096)throw TypeError('Invalid initial choice record fields');ids.push(id);labels.set(id,label)}
 return new ChoiceWidget(host,'multi',{...opts,value:ids},ids,labels)
}
export function createAutoComplete(host:Host,opts:AutoCompleteOptions={}):ChoiceWidget<string>{if(opts.value!==undefined&&typeof opts.value!=='string')throw TypeError('Invalid initial AutoComplete value');return new ChoiceWidget(host,'autocomplete',opts,opts.value??'')}
export function createComboBox(host:Host,opts:ComboBoxFieldOptions):ChoiceWidget<ChoiceValue|null>;
export function createComboBox(host:Host,opts?:ComboBoxOptions):ChoiceWidget<string>;
export function createComboBox(host:Host,opts:ComboBoxOptions|ComboBoxFieldOptions={}):ChoiceWidget<any>{return opts.valueMode==='field'?new ChoiceWidget<ChoiceValue|null>(host,'combo',opts,opts.value??null):new ChoiceWidget<string>(host,'combo',opts,opts.value??(opts.autoBind===true?'':opts.text??''))}
