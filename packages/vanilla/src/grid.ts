import {safeHtmlTemplate,safeHtmlLiteralTemplate} from './safe-template.js';
import {snapshotDateMessages,mergeDateMessages,type DateMessages} from './date-messages.js';
import {StickyGroupLayout} from './grid-sticky-groups.js';
import {normalizeGrouping,snapshotColumnGrouping,columnGroupEnabled,columnGroupDirection,snapshotGroupAggregates,snapshotGroupFooter,snapshotGroupHeader,verifiedGroupFooter,type NormalizedGrouping,type GridGroupableOptions,type GridColumnGroupableOptions,type GridGroupAggregateName,type GridGroupFooterTemplate,type GridGroupHeaderContext,type GridGroupHeaderTemplate} from './grid-grouping.js';
export type {GridGroupableOptions,GridGroupSortOptions,GridGroupMessages,GridColumnGroupableOptions,GridGroupAggregateName,GridGroupFooterContext,GridGroupFooterTemplate,GridGroupHeaderContext,GridGroupHeaderTemplate} from './grid-grouping.js';
import {snapshotChoiceMessages,type ChoiceMessages} from './choice-messages.js';
import {snapshotGridCsvConfig,resolveGridCsv,encodeCsv,toCsvWithReport,validateCsvFileName,validateCsvBytes,type CsvFormatOptions,type CsvResult,type CsvLimitReport,type GridCsvConfig,type GridCsvOptions,type NormalizedGridCsv} from './grid-csv.js';
export {toCsvWithReport,type CsvFormatOptions,type CsvLineSeparator,type CsvLimitMode,type CsvLimitReport,type CsvResult,type CsvColumn,type GridCsvConfig,type GridCsvOptions} from './grid-csv.js';
import {normalizeToolbar,type GridToolbarCommand,type GridToolbarItem,type GridToolbarOptions,type NormalizedToolbarItem} from './grid-toolbar.js';
export type {GridToolbarCommand,GridToolbarCommandItem,ToolbarActionEvent,ToolbarActionItem,GridToolbarActionEvent,GridToolbarActionItem,GridToolbarSeparator,GridToolbarItem,GridToolbarOptions} from './grid-toolbar.js';
import {normalizeColumnMenu,columnMenuSections,type GridColumnMenuOptions} from './grid-column-menu.js';
export type {GridColumnMenuOptions,GridColumnMenuGroup,GridColumnMenuVisibilityOptions,GridColumnMenuMessages} from './grid-column-menu.js';
import {snapshotInputAppearance,applyInputAppearance,snapshotChoicePresentationOptions,cloneChoicePresentation,iconSnapshot,drawAdornmentIcon,type InputAdornmentIcon,type InputAppearanceOptions,type InputSize} from './input-contract.js';
import {VirtualRecordUidLease} from './virtual-record-uid.js';
import {planGridAI,normalizeGridAI,normalizeGridSmartBox,type GridAIColumn,type GridAIRequest,type GridAIPreview,type GridAIOptions,type GridSmartBoxOptions,type GridSmartBoxMode} from './grid-ai.js';
export type {GridAIColumn,GridAIRequest,GridAICommand,GridAIResponse,GridAIPreview,GridAIProvider,GridAIOptions,GridSmartBoxOptions,GridSmartBoxMode} from './grid-ai.js';
import type {ExcelOptions,PdfOptions,ReportExportPayload,GridReportConfig,GridExcelConfig,GridPdfConfig,GridExcelExportOptions,GridPdfExportOptions,GridReportProvider,GridReportReadOptions,GridReportData} from './reports.js';
import {collectDistinct,distinctFilter,distinctKey,distinctLabel,distinctType,validateDistinct,type DistinctValue,type DistinctRead,type DistinctResult,type DistinctQuery} from './distinct.js';
import {parseTsv,spreadsheetCell} from './clipboard.js';
import {parseNumber,createNumericTextBox,type NumericTextBoxOptions} from './numeric.js';
import {GroupedWindowStore,groupPathKey,groupScalar,type GroupPath,type GroupedRead,type GroupedWindowOptions} from "./grouped-window.js";
import {snapshotDataSourceOptions,boundedGroupEventItems,DataSource,WindowStore,getField,makeGroups,queryLocal,validateIndependentQuery,recordModelRequested,type DataSourceOptions,type DataSnapshot,type Filter,type FilterOperator,type Group,type GroupResult,type Aggregate,type Path,type Query,type RowId,type AggregateValues,type Primitive,type RecordHandle,type DataRecordLookupOptions} from './data.js';
import {button,debounce,el,emptyState,icon,iconButton,Popup,resolveHost,uid,type Host,type AdaptiveMode} from './dom.js';
import {createDatePicker,createDateTimePicker,createDropDownList,createAutoComplete,formatDate,parseDate,type Choice,type ChoicePresentationOptions,type DateTimeOptions,type DateFooterActions,type DateFooterStaticTemplate,type CalendarStaticTemplates,type DateChangeEvent} from './widgets.js';
export type ColumnPin='left'|'right'|false;
export interface GridColumnLayout<T extends object>{field:Path<T>;width:number;hidden:boolean;pinned:ColumnPin;sticky?:boolean}
export interface GridLayout<T extends object>{version:1;columns:GridColumnLayout<T>[]}
/** Serializable view state; never includes source data, transport or executable options. */
export type GridStateValue=string|number|boolean|null|{date:string};
export type GridStateFilter<T>={field:Path<T>;operator:FilterOperator;value?:GridStateValue;ignoreCase?:boolean;strictType?:boolean}|{logic:'and'|'or';filters:GridStateFilter<T>[]};
export type GridStateGroupPath<T> = {field:Path<T>;value?:GridStateValue}[];
export interface GridState<T extends object>{version:1;layout:GridLayout<T>;query:Omit<Query<T>,'filter'>;baseFilter:GridStateFilter<T>|null;columnFilters:{field:Path<T>;filter:GridStateFilter<T>;distinct?:GridStateValue[]}[];search:string;selection:RowId[];cells:GridCell<T>[];rowHeights:{id:RowId;height:number}[];rowPins:{id:RowId;side:RowPin}[];/** Current-page typed detail IDs, optional for old version-1 snapshots. */expandedDetails?:RowId[];/** Conventional group paths only; omitted for remote logical/group-paging modes. */collapsedGroups?:GridStateGroupPath<T>[];/** Verified nonvirtual logical group paging expansion paths, parent first. */expandedGroups?:GridStateGroupPath<T>[];scrollIndex:number;scrollLeft:number}
export type GridInteractionSource='pointer'|'keyboard'|'drag';
type GridCurrentTarget<T extends object>={area:'head';field:Path<T>}|{area:'body';cell:GridCell<T>};
type VirtualKeyIntent<T extends object>={grouped:boolean;index:number;field?:Path<T>;total:number;source:DataSource<T>;sourceEpoch:number;bindingEpoch:number;generation?:number;expectedY:number;timer?:ReturnType<typeof setTimeout>};
export interface GridCheckboxSelectionIntent {readonly control:HTMLInputElement;readonly scope:'row'|'page'|'window';readonly checked:boolean;readonly ids:readonly RowId[]}
export type GridChangingEvent<T extends object>={kind:'row';checkbox?:GridCheckboxSelectionIntent;previous:RowId[];selection:RowId[];source:GridInteractionSource;target:RowId;preventDefault:()=>void}|{kind:'cell';previous:GridCell<T>[];selection:GridCell<T>[];source:GridInteractionSource;target:GridCell<T>;preventDefault:()=>void};
/** Committed user selection; DOM nodes represent only currently rendered records/cells. */
export type GridSelectionChangeEvent<T extends object>=({kind:'row';checkbox?:GridCheckboxSelectionIntent;previous:RowId[];selection:RowId[];source:GridInteractionSource;target:RowId;sender:Grid<T>;elements:HTMLTableRowElement[]}|{kind:'cell';previous:GridCell<T>[];selection:GridCell<T>[];source:GridInteractionSource;target:GridCell<T>;sender:Grid<T>;elements:HTMLTableCellElement[]})&{cellAggregates?:GridSelectionAggregateValues;selectionSummary?:GridSelectionSummary};
export interface GridNavigateEvent<T extends object>{id:RowId;field:Path<T>|null;index:number;source:GridInteractionSource;element:HTMLElement}
export interface GridKeyEvent{key:string;code:string;shiftKey:boolean;ctrlKey:boolean;altKey:boolean;metaKey:boolean;repeat:boolean;originalEvent:KeyboardEvent;preventDefault:()=>void}
export type GridBindingWindowEntry<T extends object>={index:number;kind:'record';data:T;path?:GroupPath<T>}|{index:number;kind:'group'|'footer';path:GroupPath<T>;count:number;aggregates:AggregateValues};
/** Verified entries from the actual remote virtual render range; absent indices are placeholders, not records. */
export interface GridBindingWindow<T extends object>{mode:'remoteFlat'|'remoteGrouped';start:number;end:number;total:number;recordTotal:number;revision:string|null;complete:boolean;entries:GridBindingWindowEntry<T>[]}
export interface GridBindingEvent<T extends object>{snapshot:DataSnapshot<T>;window?:GridBindingWindow<T>;preventDefault:()=>void}
export interface GridBoundEvent<T extends object>{snapshot:DataSnapshot<T>;window?:GridBindingWindow<T>;renderedRows:number;empty:boolean}
export interface GridSortEvent<T extends object>{sort:Query<T>['sort'];previous:Query<T>['sort'];preventDefault:()=>void}
export type GridGroupExpansionSource='pointer'|'keyboard'|'programmatic';
/** Associated verified group row metadata, with an optional bounded projected child tree. */
export interface GridGroupExpansionGroup<T extends object>{field:Path<T>;value:Primitive;path:GridGroupPath<T>[];count:number;aggregates?:AggregateValues;hasSubgroups:boolean;items?:T[]|GroupResult<T>[];itemsComplete:boolean}
export interface GridGroupExpansionIntent<T extends object>{sender:Grid<T>;path:GridGroupPath<T>[];expanded:boolean;previousExpanded:boolean;source:GridGroupExpansionSource;mode:'conventional'|'groupPaging'|'remoteVirtual';group?:GridGroupExpansionGroup<T>;element?:HTMLTableRowElement;readonly defaultPrevented:boolean;preventDefault:()=>void}
export interface GridGroupEvent<T extends object>{group:Query<T>['group'];previous:Query<T>['group'];preventDefault:()=>void}
export interface GridPageEvent{page:number;pageSize:number;previousPage:number;previousPageSize:number;preventDefault:()=>void}
export interface GridRestoreOptions{/** Required when the app owns a shared DataSource. */allowSharedQuery?:boolean}
export interface GridStateResult<T extends object>{snapshot:DataSnapshot<T>;queryApplied:boolean;skippedPins:RowId[];skippedCells:number;skippedDetails:RowId[];skippedGroups:GridStateGroupPath<T>[]}
export type GridPageSize=number|'all';
export interface GridPagerMessages{first?:string;previous?:string;next?:string;last?:string;refresh?:string;itemsPerPage?:string;page?:string;of?:string;display?:string;empty?:string;all?:string;morePages?:string}
export interface GridPageOptions{/** Initial size only for a source owned by the Grid. */pageSize?:number;adaptiveMode?:AdaptiveMode;pageSizes?:readonly GridPageSize[]|boolean;buttonCount?:number;input?:boolean;info?:boolean;refresh?:boolean;numeric?:boolean;previousNext?:boolean;alwaysVisible?:boolean;responsive?:boolean;messages?:GridPagerMessages}
const allPageLimit=500;
const pagerMessageKeys=new Set(['first','previous','next','last','refresh','itemsPerPage','page','of','display','empty','all','morePages']);
function validatePagerMessages(raw:unknown):GridPagerMessages{
 if(raw===undefined)return {};if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid pager messages');
 const result:Record<string,string>={};for(const [key,value] of Object.entries(raw)){if(!pagerMessageKeys.has(key)||typeof value!=='string'||!value.trim()||value.length>200||[...value].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127))throw Error('Invalid pager message '+key);if((key==='display'||key==='of')&&/[{}]/.test(value.replace(key==='of'?/\{0\}/g:/\{[012]\}/g,'')))throw Error('Invalid pager message placeholder');result[key]=value}
 return result
}
function pagerText(template:string,values:readonly number[]):string{return template.replace(/\{([012])\}/g,(match,name)=>values[Number(name)]===undefined?match:String(values[Number(name)]))}

export interface GridSortOptions{mode?:'single'|'multiple';allowUnsort?:boolean}
export interface GridSearchOptions<T extends object>{fields?:readonly Path<T>[];debounceMs?:number;placeholder?:string}

export interface GridResizeOptions{columns?:boolean;rows?:boolean;minRowHeight?:number;maxRowHeight?:number;maxRowSizes?:number}
export type GridNumericEditorOptions=Pick<NumericTextBoxOptions,'min'|'max'|'step'|'decimals'|'culture'|'useGrouping'|'format'|'currency'|'factor'|'round'|'restrictDecimals'|'autoAdjust'|'spinner'|'spinners'|'selectOnFocus'|'inputMode'>;
/** Exact typed numeric filter, with independent display and edit scale. */
export type GridNumericFilterOptions=Omit<GridNumericEditorOptions,'round'|'restrictDecimals'|'autoAdjust'>;
/** The same bounded native label/value presentation, no value/source/event overrides. */
export type GridChoiceInputOptions=ChoicePresentationOptions;

/** Plain-data native DatePicker/DateTimePicker settings for Grid editors and filters. */
export interface GridDateInputOptions extends Pick<DateTimeOptions,'componentType'|'dateInput'|'autoCorrectParts'|'autoAdjust'|'autoFill'|'min'|'max'|'format'|'formatMode'|'referenceDate'|'twoDigitYearMax'|'culture'|'firstDayOfWeek'|'parseFormats'|'weekNumber'|'interval'|'timeInterval'|'timeFormat'|'startTime'|'endTime'|'inputMode'>{disableDates?:readonly Date[];messages?:DateMessages;month?:CalendarStaticTemplates;dates?:readonly Date[];footer?:boolean|string|DateFooterActions|DateFooterStaticTemplate}
export type ColumnType='string'|'number'|'boolean'|'date'|'datetime';
export type GridFilterMode='none'|'row'|'menu'|'both';
/** Ordered native condition operators and labels; existing single-condition default is retained. */
export interface GridDistinctSuggestionOptions{/** Defaults to menu for backwards compatibility. */mode?:'menu'|'row'|'both';minLength?:number;take?:number}
export interface GridFilterOptions{mode?:GridFilterMode;extra?:boolean;operators?:Partial<Record<ColumnType,Partial<Record<FilterOperator,string>>>>;/** Opt-in bounded menu/row suggestions for string columns with a distinct source. Explicit items/suggestions take precedence. */distinctSuggestions?:GridDistinctSuggestionOptions|false}

export interface GridColumn<T extends object>{columns?:never;columnMenu?:boolean;menu?:boolean;/** Shared field appearance override, not value or validation. */inputAppearance?:InputAppearanceOptions;choiceMessages?:ChoiceMessages;dateMessages?:DateMessages;choiceEditor?:GridChoiceInputOptions;/** Boolean row/menu filter only; null label clears its condition. */choiceFilter?:GridChoiceInputOptions;numericEditor?:GridNumericEditorOptions;numericFilter?:GridNumericFilterOptions;dateEditor?:GridDateInputOptions;dateFilter?:GridDateInputOptions;distinct?:boolean|DistinctRead<T>;field:Path<T>;title?:string;width?:number;minWidth?:number;maxWidth?:number;hidden?:boolean;pinned?:ColumnPin;locked?:boolean;lockable?:boolean;sticky?:boolean;stickable?:boolean;wrap?:boolean;sortable?:boolean;filterable?:boolean;groupable?:boolean|GridColumnGroupableOptions;aggregates?:readonly GridGroupAggregateName[];groupFooterTemplate?:GridGroupFooterTemplate<T>;/** Verified whole-group summary rendered next to the owned toggle. */groupHeaderTemplate?:GridGroupHeaderTemplate<T>;/** Verified column-aligned summary; conventional column layout only. */groupHeaderColumnTemplate?:GridGroupHeaderTemplate<T>;resizable?:boolean;editable?:boolean;required?:boolean;type?:ColumnType;items?:readonly Choice[];suggestions?:(term:string,signal:AbortSignal)=>Promise<Choice[]>;format?:(value:unknown,row:T)=>string;render?:(value:unknown,row:T)=>Node|string;}
export interface MutationContext{requestId:string;kind:'create'|'update'|'delete'}
export interface GridEditOptions<T extends object>{mode?:'popup'|'inline'|'incell';/** Initial native edit lock; affects UI and programmatic Grid mutations. */readonly?:boolean;update?:boolean;destroy?:boolean;/** User delete confirmation; safe text or detached row callback. */confirmation?:boolean|string|((row:T)=>string);confirmDelete?:string;cancelDelete?:string;create?:()=>T;save?:(row:T,previous:T|null,signal:AbortSignal,context:MutationContext)=>Promise<void>;remove?:(row:T,signal:AbortSignal,context:MutationContext)=>Promise<void>;validate?:(row:T)=>Record<string,string>|null;}
export type GridEditMode='popup'|'inline'|'incell';
export interface GridEditorEvent<T extends object>{mode:GridEditMode;isNew:boolean;row:T;previous:T|null;fields:Path<T>[];container?:HTMLElement}
export interface GridEditorIntent<T extends object> extends GridEditorEvent<T>{preventDefault:()=>void}
export interface GridCellCloseEvent<T extends object> extends GridEditorEvent<T>{type:'save'|'cancel';phase:'staged'|'committed'|'discarded'}
export interface GridRemoveEvent<T extends object>{row:T;id:RowId;preventDefault:()=>void}
export interface GridSaveChangesEvent{dirtyIds:RowId[];retry:boolean;preventDefault:()=>void}
export interface GridSourceOptions<T>{autoBind?:boolean;groupedRead?:GroupedRead<T>}
/** Resolve the zero-based row index in the current filtered/sorted logical view, never a raw database ID. */
export interface GridScrollToItemContext<T>{id:RowId;query:Query<T>;grouped:boolean;expandedGroups:GroupPath<T>[];includeFooters:boolean;revision:string|null;total:number;signal:AbortSignal}
export type GridItemIndexResolver<T>=(context:GridScrollToItemContext<T>)=>number|null|Promise<number|null>;
export interface GridScrollableOptions{/** Native row virtualization; column and endless modes are not supported. */virtual?:boolean|'rows'}
export interface GridVirtualOptions<T>{pageSize?:number;maxPages?:number;overscan?:number;maxInFlight?:number;groupedRead?:GroupedRead<T>;maxExpandedGroups?:number;includeFooters?:boolean;requestTimeout?:number;maxRows?:number}
export interface GridCell<T extends object>{id:RowId;field:Path<T>}
export interface GridCellRange<T extends object>{start:GridCell<T>;end:GridCell<T>}
export type GridDetailContent=Node|string|{content:Node|string;dispose?:()=>void};
export interface GridDetailContext{signal:AbortSignal;id:RowId}
export interface GridGroupPath<T>{field:Path<T>;value:Primitive}
export interface GridDetailEvent<T>{id:RowId;row:T;host?:HTMLElement}
interface DetailSession<T>{id:RowId;key:string;row:T;tr:HTMLTableRowElement;host:HTMLElement;controller:AbortController;dispose?:()=>void}
export type RowPin='top'|'bottom';
export interface GridPinnableOptions<T extends object>{
 /** Initial typed record identities; maximum 20 total. */top?:readonly RowId[];bottom?:readonly RowId[];
 /** Restrict new pins to one edge, or allow both (default). */pinRowLocation?:RowPin|'both';
 /** Return true to permit pinning the detached exact record. */isRowPinnable?:(context:{readonly dataItem:Readonly<T>})=>boolean;
 /** Explicit accessible top/bottom/unpin menu for both-edge pin controls; legacy cycle remains default. */menu?:boolean;
 /** Keep pins across flat paging, filtering and sort using the complete local source (default true for object). */persist?:boolean;
}
function normalizePinnable<T extends object>(input:boolean|GridPinnableOptions<T>|undefined){
 if(input===undefined||typeof input==='boolean')return {persist:false,menu:false,location:'both' as const,initial:new Map<RowId,RowPin>(),predicate:undefined as GridPinnableOptions<T>['isRowPinnable']};
 if(!stateObject(input)||Object.keys(input).some(k=>!['top','bottom','pinRowLocation','isRowPinnable','persist','menu'].includes(k))||input.menu!==undefined&&typeof input.menu!=='boolean'||input.persist!==undefined&&typeof input.persist!=='boolean'||input.pinRowLocation!==undefined&&input.pinRowLocation!=='top'&&input.pinRowLocation!=='bottom'&&input.pinRowLocation!=='both'||input.isRowPinnable!==undefined&&typeof input.isRowPinnable!=='function')throw Error('Invalid Grid pinnable options');
 const location=input.pinRowLocation??'both',initial=new Map<RowId,RowPin>();
 for(const side of ['top','bottom'] as const){const ids=input[side]??[];if(!Array.isArray(ids)||ids.length>20||ids.length&&location!=='both'&&location!==side)throw Error('Invalid initial row pins');for(const id of ids){if(!stateId(id)||initial.has(id)||initial.size>=20)throw Error('Invalid or duplicate initial row pin ID');initial.set(id,side)}}
 return {persist:input.persist!==false,menu:input.menu===true&&location==='both',location,initial,predicate:input.isRowPinnable}
}
/** A visual header band; leaf fields retain their own layout and operations. */
export interface GridColumnGroup<T extends object>{field?:never;title:string;columns:readonly GridColumnDefinition<T>[]}
/** Instance-local stable group identifiers describe the declared hierarchy, not DOM positions. */
export interface GridColumnGroupState<T extends object>{id:number;title:string;parentId:number|null;fields:Path<T>[];visibleFields:Path<T>[];width:number;segments:Path<T>[][]}
/** Native unbound leading control columns. They are not data fields or export columns. */
export interface GridDetailColumn {detail:true;field?:never;columns?:never;width?:number;title?:string}
export interface GridCheckboxColumn {selectable:true;field?:never;columns?:never;width?:number;title?:string}
export interface GridPinColumn {pinnable:true;field?:never;columns?:never;width?:number;title?:string}
export type GridColumnDefinition<T extends object>=GridColumn<T>|Path<T>|GridColumnGroup<T>|GridDetailColumn|GridCheckboxColumn|GridPinColumn;
interface GridControlColumn {kind:'detail'|'selectable'|'pinnable';width:number;title?:string}
function splitControlColumns<T extends object>(definitions:readonly GridColumnDefinition<T>[]){
 if(!Array.isArray(definitions)||!definitions.length||definitions.length>1000)throw Error('Invalid Grid columns');
 const controls:GridControlColumn[]=[],fields:GridColumnDefinition<T>[]=[];
 for(const d of definitions){const kind=d&&typeof d==='object'?(['detail','selectable','pinnable'] as const).find(k=>Object.hasOwn(d,k)):undefined;if(kind){
  const cfg=plainRowOptions(d,[kind,'width','title']);if(cfg[kind]!==true||fields.length||controls.some(c=>c.kind===kind)||cfg.width!==undefined&&(!Number.isSafeInteger(cfg.width)||Number(cfg.width)<40||Number(cfg.width)>240)||cfg.title!==undefined&&(typeof cfg.title!=='string'||cfg.title.length>200))throw Error('Invalid leading Grid control column');
  controls.push({kind,width:Number(cfg.width??(kind==='detail'?72:56)),title:cfg.title as string|undefined});
 }else fields.push(d)}
 return {controls,fields}
}
type HeaderBand={id:number;title:string};
export interface GridColumnChange<T>{field:Path<T>;oldIndex?:number;newIndex?:number;oldWidth?:number;width?:number;side?:ColumnPin}
export interface GridColumnStickyEvent<T extends object>{readonly sender:Grid<T>;readonly column:GridColumn<T>;readonly field:Path<T>;readonly sticky:boolean;readonly previousSticky:boolean;readonly source:'menu'}
export interface GridColumnLockEvent<T extends object>{readonly sender:Grid<T>;readonly column:GridColumn<T>;readonly field:Path<T>;readonly locked:boolean;readonly previousLocked:boolean;readonly source:'menu'}
export interface GridColumnResizeEvent<T extends object> extends GridColumnChange<T>{oldWidth:number;width:number;newWidth:number;column:GridColumn<T>;sender:Grid<T>}
export interface GridRowReorderOptions{
 /** Two single activations (click/tap; Enter on the handle for keyboard). Default true in canonical rows mode. */
 clickMoveClick?:boolean;
 /** Exact instance-local group for callback-only external drops. No group means same-grid only. */
 dropGroup?:string;
}
export interface GridReorderableOptions{columns?:boolean;rows?:boolean|GridRowReorderOptions}
export interface GridRowReorderEvent<T extends object>{
 readonly sender:Grid<T>;readonly row:HTMLTableRowElement;readonly rows:readonly HTMLTableRowElement[];readonly target:HTMLTableRowElement;readonly ids:readonly RowId[];
 /** Real source Grid (may have a different record schema on an external drop). */
 readonly sourceGrid:Grid<any>;readonly external:boolean;
 /** Detached source records in source order; live row elements remain the DOM references above. */
 readonly records:readonly object[];
 readonly oldIndex:number;readonly newIndex:number;readonly oldSourceIndex:number;readonly newSourceIndex:number;readonly insertIndex:number;readonly position:'before'|'after';readonly source:'pointer'|'keyboard';readonly defaultPrevented:boolean;preventDefault():void
}
interface RowGesture<T extends object>{localOnly?:boolean;id:RowId;ids:readonly RowId[];source:DataSource<T>;snapshot:DataSnapshot<T>;epoch:number;cellEpoch:number;selection:readonly RowId[];rows:readonly HTMLTableRowElement[];origin:HTMLTableRowElement}
interface RowDropGuard{grid:Grid<any>;id:RowId;row:HTMLTableRowElement;source:DataSource<any>;snapshot:DataSnapshot<any>;epoch:number;cellEpoch:number;viewportWidth:number;viewportHeight:number;after:boolean}
interface LayoutDrag<T extends object>{pointer:number;ids?:readonly RowId[];kind:'column'|'row';field?:Path<T>;id?:RowId;targetField?:Path<T>;targetId?:RowId;after?:boolean;epoch:number;startX:number;startY:number;moved:boolean;rowCapture?:RowGesture<T>;targetGuard?:RowDropGuard;secondClick?:boolean}
const rowDropGrids=new WeakMap<HTMLElement,Grid<any>>();
let armedRowGrid:Grid<any>|undefined;
function snapshotGridReportConfig<O extends GridReportConfig>(value:O|undefined):Readonly<O>|undefined{
 if(value===undefined)return;
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null||Object.values(Object.getOwnPropertyDescriptors(value)).some(d=>!('value' in d)))throw TypeError('Invalid Grid report configuration');
 const {scope,allPages,remoteAllLimit}=value;if(scope!==undefined&&!['page','all','selection'].includes(scope)||allPages!==undefined&&typeof allPages!=='boolean'||scope!==undefined&&allPages!==undefined&&(scope==='all')!==allPages||remoteAllLimit!==undefined&&(!Number.isSafeInteger(remoteAllLimit)||remoteAllLimit<1||remoteAllLimit>10000))throw RangeError('Invalid Grid report scope or remoteAllLimit');
 return Object.freeze(structuredClone(value))
}
function mergeGridReportConfig<O extends GridReportConfig>(base:Readonly<GridReportConfig>|undefined,overrides:O):O{
 if(!overrides||typeof overrides!=='object'||Array.isArray(overrides))throw TypeError('Invalid report options');
 const combined={...base,...overrides} as O;
 if(overrides.scope!==undefined&&overrides.allPages===undefined)delete combined.allPages;
 if(overrides.allPages!==undefined&&overrides.scope===undefined)delete combined.scope;
 return combined
}
function plainRowOptions(value:unknown,allowed:readonly string[]):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw Error('Invalid Grid reorderable options');
 const out:Record<string,unknown>={};for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!allowed.includes(key)||!d||!('value' in d))throw Error('Invalid Grid reorderable option');if(d.value!==undefined)out[key]=d.value}return out
}
function swallowRowClick(e:PointerEvent,row:HTMLTableRowElement,grid:HTMLElement){
 // A second pointer activation chooses a drop slot, not a row selection or
 // button action. Scope the one transient capture to this actual activation.
 const until=performance.now()+500,listener=(click:MouseEvent)=>{clearTimeout(timer);document.removeEventListener('click',listener,true);if(performance.now()<=until&&click.detail>0&&Math.abs(click.clientX-e.clientX)<=12&&Math.abs(click.clientY-e.clientY)<=12&&click.target instanceof Node&&(row.contains(click.target)||grid.contains(click.target))){click.preventDefault();click.stopImmediatePropagation()}};
 const timer=setTimeout(()=>document.removeEventListener('click',listener,true),500);document.addEventListener('click',listener,true)
}
export interface GridRowChange{ids:RowId[];side?:RowPin;oldIndex?:number;newIndex?:number;height?:number}
export type GridExportScope='page'|'all'|'selection';
export interface GridCsvExportEvent<T extends object>{readonly sender:Grid<T>;readonly scope:GridExportScope;readonly limits?:Readonly<CsvLimitReport>;csv:string;fileName:string;preventDefault:()=>void}
export type GridReportExportEvent<T extends object,O> = ReportExportPayload<T,O>&{readonly sender:Grid<T>;preventDefault:()=>void};
export type GridSelectionAggregateName='count'|'sum'|'average'|'min'|'max'|'earliest'|'latest'|'isTrue'|'isFalse';
export type GridSelectionAggregateValues=Partial<Record<GridSelectionAggregateName,number|Date|null>>;
export interface GridSelectionSummary{aggregates:GridSelectionAggregateValues;complete:boolean;unloadedRows:number}
const selectionAggregateNames:readonly GridSelectionAggregateName[]=['count','sum','average','min','max','earliest','latest','isTrue','isFalse'];
export type GridContextCommand='separator'|'sortAsc'|'sortDesc'|'clearSort'|'columnMenu'|'autoFit'|'create'|'edit'|'destroy'|'select'|'copySelection'|'copySelectionNoHeaders'|'copySelectionWithHeaders'|'reorderRow'|'highlight'|'clearHighlight'|'exportCSV'|'exportExcel'|'exportPDF'|'moveGroupPrevious'|'moveGroupNext'|'pinRowTop'|'pinRowBottom'|'unpinRow';
export interface GridContextTarget<T extends object>{area:'head'|'body'|'groups';field:Path<T>|null;id:RowId|null;row:T|null;target:HTMLElement;/** Present only for an owned group-panel chip. */group?:Readonly<{index:number;descriptor:Group<T>}>;/** Parent submenu names; omitted for the root panel. */menuPath?:readonly string[]}
export type GridContextCommandHandler<T extends object>=(this:Grid<T>,context:GridContextTarget<T>)=>void|Promise<void>;
export interface GridContextItemBase<T extends object>{name:string;text:string;icon?:InputAdornmentIcon;disabled?:boolean|((context:GridContextTarget<T>)=>boolean)}
export interface GridContextCustomItem<T extends object> extends GridContextItemBase<T>{action:(context:GridContextTarget<T>)=>void|Promise<void>;items?:never;command?:never}
/** Alias for a documented built-in or an explicitly registered per-Grid native callback. */
export interface GridContextNamedItem<T extends object> extends GridContextItemBase<T>{command:string;action?:never;items?:never}
export interface GridContextSubmenu<T extends object> extends GridContextItemBase<T>{items:readonly GridContextMenuItem<T>[];action?:never;command?:never}
export type GridContextMenuItem<T extends object>=GridContextCommand|GridContextCustomItem<T>|GridContextNamedItem<T>|GridContextSubmenu<T>;
interface ContextPanel{menu:HTMLElement;path:readonly string[];trigger?:HTMLButtonElement;drill:boolean;ctl:AbortController}
interface ContextSession<T extends object>{context:GridContextTarget<T>;panels:ContextPanel[];ctl:AbortController;epoch:number;source:number;query:string;focus:HTMLElement;anchorButton?:HTMLElement;invoking:boolean;rtl:boolean;viewportKey:string;sheet?:HTMLDialogElement}
export interface GridContextMenuEvent<T extends object> extends GridContextTarget<T>{preventDefault:()=>void}
export interface GridContextMenuSelectEvent<T extends object> extends GridContextMenuEvent<T>{name:string;/** Alias target; omitted for legacy direct items. */command?:string}
export interface GridContextMenuOptions<T extends object>{/** Touch hold opens owned context menus; false preserves explicit-only touch. */touch?:boolean;head?:false|readonly GridContextMenuItem<T>[];body?:false|readonly GridContextMenuItem<T>[];/** Opt in to actions on group-panel chips. true uses the default move commands. */groups?:boolean|readonly GridContextMenuItem<T>[];/** Scoped named handlers, no global registry or source-code strings. */commands?:Readonly<Record<string,GridContextCommandHandler<T>>>;/** Legacy default false; true makes copySelection include headers. */copySelectionHeaders?:boolean;open?:(event:GridContextMenuEvent<T>)=>boolean|void;close?:(event:GridContextMenuEvent<T>)=>boolean|void;select?:(event:GridContextMenuSelectEvent<T>)=>boolean|void;activate?:(context:GridContextTarget<T>)=>void;deactivate?:(context:GridContextTarget<T>)=>void}
const contextCommands:readonly GridContextCommand[]=['separator','sortAsc','sortDesc','clearSort','columnMenu','autoFit','create','edit','destroy','select','copySelection','copySelectionNoHeaders','copySelectionWithHeaders','reorderRow','highlight','clearHighlight','exportCSV','exportExcel','exportPDF','moveGroupPrevious','moveGroupNext','pinRowTop','pinRowBottom','unpinRow'];
export type GridLoaderType='loadingPanel'|'skeleton';
export interface GridMessages {
 noRecords?:string;filterCellTitle?:string;toolbarLabel?:string;loading?:string;loadError?:string;retry?:string;groupingHeaderLabel?:string;expandCollapseColumnHeader?:string;
 clearButtons?:{clearFiltering?:string;clearSorting?:string;clearGrouping?:string;columnChooserReset?:string};applyButtons?:{applySorting?:string;applyGrouping?:string;columnChooserApply?:string};ai?:{error?:string;outputPlaceholder?:string;promptPlaceholder?:string;success?:string};
 commands?:{add?:string;create?:string;edit?:string;destroy?:string;save?:string;cancel?:string;canceledit?:string;update?:string;search?:string;select?:string;sort?:string;group?:string;filter?:string;columnchooser?:string;excel?:string;pdf?:string;selectall?:string};
 details?:{expand?:string;collapse?:string};
}
const gridMessageKeys=['noRecords','filterCellTitle','toolbarLabel','loading','loadError','retry','groupingHeaderLabel','expandCollapseColumnHeader'] as const;
const gridCommandKeys=['add','create','edit','destroy','save','cancel','canceledit','update','search','select','sort','group','filter','columnchooser','excel','pdf','selectall'] as const;
const gridDetailKeys=['expand','collapse'] as const;
function validateGridMessages(value:unknown):GridMessages{
 if(value===undefined)return {};
 const verify=(v:unknown,keys:readonly string[],groups:Record<string,readonly string[]>={}):Record<string,unknown>=>{
  if(!stateObject(v))throw Error('Invalid Grid messages');
  const out:Record<string,unknown>=Object.create(null);
  for(const rawKey of Reflect.ownKeys(v)){if(typeof rawKey!=='string')throw Error('Invalid Grid message key');const key=rawKey,d=Object.getOwnPropertyDescriptor(v,key);if(!d||!('value' in d))throw Error('Grid messages must be data properties');const text=d.value;if(keys.includes(key)){if(typeof text!=='string'||text.length>1000)throw Error('Invalid Grid message: '+key);out[key]=text}else if(Object.prototype.hasOwnProperty.call(groups,key))out[key]=verify(text,groups[key]);else throw Error('Unsupported Grid message: '+key)}
  return out
 };
 return verify(value,gridMessageKeys,{commands:gridCommandKeys,details:gridDetailKeys,clearButtons:['clearFiltering','clearSorting','clearGrouping','columnChooserReset'],applyButtons:['applySorting','applyGrouping','columnChooserApply'],ai:['error','outputPlaceholder','promptPlaceholder','success']}) as GridMessages;
}
/** Strict attribute-free formatting subset, never parsed as HTML. Invalid markup remains literal. */
function headerFormatting(input:string):DocumentFragment|undefined{
 if(input.length>4000)return undefined;
 const root=document.createDocumentFragment(),stack:(DocumentFragment|HTMLElement)[]=[root],tags:string[]=[];
 const allowed=new Set(['b','strong','i','em','u','s','small','code','sub','sup','span','mark','kbd','del','ins']);
 let nodes=0;
 for(const token of input.match(/<[^>]*>|[^<]+|</g)??[]){
  if(++nodes>200)return undefined;
  if(token.startsWith('<')){
   if(/^<br\s*\/?>$/i.test(token)){stack.at(-1)!.append(el('br'));continue}
   const match=/^<(\/?)([A-Za-z]+)>$/.exec(token);if(!match)return undefined;const tag=match[2].toLowerCase();if(!allowed.has(tag))return undefined;
   if(match[1]){if(tags.pop()!==tag)return undefined;stack.pop()}else{if(tags.length>=12)return undefined;const node=document.createElement(tag);stack.at(-1)!.append(node);stack.push(node);tags.push(tag)}
  }else stack.at(-1)!.append(document.createTextNode(token.replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,name)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'} as Record<string,string>)[name])));
 }
 return tags.length?undefined:root;
}
export type GridRowTemplateContent=string|number|boolean|Node|null;
export interface GridRowTemplateContext<T extends object>{
 readonly dataItem:Readonly<T>;readonly id:RowId|null;readonly uid:string|null;readonly index:number;readonly alternate:boolean;readonly pinned:RowPin|false;
 readonly columns:readonly {field:Path<T>;title:string;type:ColumnType}[];readonly signal:AbortSignal;
}
export interface GridRowTemplateResult<T extends object>{
 cells?:Partial<Record<Path<T>,GridRowTemplateContent>>;className?:string;dispose?:()=>void;
}
export type GridRowTemplate<T extends object>=(context:GridRowTemplateContext<T>)=>GridRowTemplateResult<T>|string|undefined;
export interface GridPinnedRowTemplateContext<T extends object> extends GridRowTemplateContext<T>{readonly row:string}
export type GridPinnedRowTemplate<T extends object>=(context:GridPinnedRowTemplateContext<T>)=>GridRowTemplateResult<T>|string|undefined;
/** Explicit bounded presentation HTML keyed to canonical columns. */
export interface GridHtmlRowTemplate<T extends object>{readonly htmlCells:Readonly<Partial<Record<Path<T>,string>>>;readonly className?:string}
type RowStyle=readonly [string,string][];
type StructuralRowCell<T extends object>={field:Path<T>;fields:readonly Path<T>[];classes:string[];styles:RowStyle;title?:string;label?:string};
type StructuralRowLayout<T extends object>={cells:readonly StructuralRowCell<T>[];styles:RowStyle};
const structuralRowResults=new WeakMap<object,StructuralRowLayout<any>>();
function structuralClasses(value:string|null):string[]{
 const classes=(value??'').trim().split(/\s+/).filter(Boolean);if(classes.length>8||classes.some(name=>name.length>80||!/^[-_A-Za-z][-_A-Za-z0-9]*$/.test(name)||name.startsWith('xv-')))throw Error('Invalid or reserved structural row class');return classes
}
function structuralStyle(value:string|null):RowStyle{
 if(value===null||!value.trim())return [];if(value.length>512)throw Error('Structural row style exceeds limit');
 const styles:[string,string][]=[],seen=new Set<string>();
 for(const declaration of value.split(';')){if(!declaration.trim())continue;const parts=declaration.split(':');if(parts.length!==2)throw Error('Unsupported structural style');const field=parts[0].trim().toLowerCase(),v=parts[1].trim();let valid=false;
  if(field==='color'||field==='background-color')valid=/^(?:#[\da-f]{3,8}|[a-z]{1,24}|(?:rgb|rgba|hsl|hsla)\([0-9.,%+\-\s/]+\))$/i.test(v)&&!['inherit','initial','unset','revert','revert-layer'].includes(v.toLowerCase())&&CSS.supports('color',v);
  else if(field==='font-weight')valid=/^(?:normal|bold|[1-9]00)$/.test(v);
  else if(field==='font-style')valid=/^(?:normal|italic)$/.test(v);
  else if(field==='text-align')valid=/^(?:left|right|center|start|end)$/.test(v);
  else if(field==='text-decoration-line')valid=/^(?:none|underline|line-through)$/.test(v);
  if(!valid||seen.has(field))throw Error('Unsupported structural presentation style');seen.add(field);styles.push([field,v])
 }return styles
}
function applyStructuralStyle(node:HTMLElement,styles:RowStyle){for(const [field,value] of styles)node.style.setProperty(field,value)}
/** Parse an inert single TR and compile only its presentation. The Grid remains
 * the owner of actual row and cell DOM, listeners, UID and accessibility. */
function compileStructuralRow<T extends object>(markup:string,fields:readonly Path<T>[],staticMarkup:boolean,literal=false):GridRowTemplate<T>{
 if(typeof markup!=='string'||!markup.trim()||markup.length>16384)throw Error('Invalid structural row markup');
 const template=document.createElement('template');template.innerHTML=markup;const nodes=[...template.content.childNodes].filter(n=>n.nodeType!==Node.TEXT_NODE||!!n.textContent?.trim());
 if(nodes.length!==1||!(nodes[0] instanceof HTMLTableRowElement))throw Error('Structural row requires one TR');
 const row=nodes[0],className=structuralClasses(row.getAttribute('class')).join(' '),rowStyles=structuralStyle(row.getAttribute('style')),uid=row.getAttribute('data-uid');
 for(const attr of row.attributes)if(!['class','data-uid','style'].includes(attr.name))throw Error('Unsupported structural row attribute');
 const uidToken=uid!==null&&/^#[:=]\s*(?:context\.)?uid\s*#$/.test(uid);if(staticMarkup&&uid!==null&&!uidToken)throw Error('Static row UID must use context.uid token or be omitted');
 const visibleNodes=[...row.childNodes].filter(n=>n.nodeType!==Node.TEXT_NODE||!!n.textContent?.trim());if(!visibleNodes.length||visibleNodes.length>fields.length||visibleNodes.some(n=>!(n instanceof HTMLTableCellElement)||n.localName!=='td'))throw Error('Structural row requires TD cells covering the canonical columns');
 let offset=0;const cells=visibleNodes.map(node=>{
  const cell=node as HTMLTableCellElement,spanValue=cell.getAttribute('colspan')??'1',span=Number(spanValue);if(!/^[1-9][0-9]{0,2}$/.test(spanValue)||span>256||offset+span>fields.length)throw Error('Invalid structural colspan');const covered=fields.slice(offset,offset+span),field=covered[0],classes=structuralClasses(cell.getAttribute('class')),styles=structuralStyle(cell.getAttribute('style'));offset+=span;
  for(const attr of cell.attributes)if(!['class','title','aria-label','colspan','data-field','style'].includes(attr.name))throw Error('Unsupported structural cell attribute');
  if(cell.hasAttribute('data-field')&&cell.getAttribute('data-field')!==field)throw Error('Invalid structural cell association');
  const factory=literal?safeHtmlLiteralTemplate(cell.innerHTML):safeHtmlTemplate(cell.innerHTML),sample=factory();for(const n of sample.querySelectorAll('*'))if(n.matches('table,thead,tbody,tr,th,td')||[...n.classList].some(c=>c.startsWith('xv-')))throw Error('Structural cell cannot contain nested table or reserved class');
  const title=cell.getAttribute('title'),label=cell.getAttribute('aria-label');if(title!==null&&title.length>512||label!==null&&label.length>512)throw Error('Structural cell label too long');
  return {field,fields:covered,classes,styles,factory,title:title??undefined,label:label??undefined}
 });if(offset!==fields.length)throw Error('Structural row colspan must cover all canonical columns');
 return context=>{
  if(uid!==null&&!uidToken&&uid!==context.uid)throw Error('Structural row UID does not match current record');
  const values:Partial<Record<Path<T>,GridRowTemplateContent>>=Object.create(null);const metadata:StructuralRowCell<T>[]=[];
  for(const cell of cells){values[cell.field]=cell.factory(context.dataItem,context);metadata.push({field:cell.field,fields:cell.fields,classes:cell.classes,styles:cell.styles,title:cell.title,label:cell.label})}
  const result:GridRowTemplateResult<T>={className,cells:values};structuralRowResults.set(result,{cells:metadata,styles:rowStyles});return result
 }
}
function normalizeRowTemplate<T extends object,C extends GridRowTemplateContext<T>=GridRowTemplateContext<T>>(raw:((context:C)=>GridRowTemplateResult<T>|string|undefined)|GridHtmlRowTemplate<T>|string|undefined,fields:readonly Path<T>[]):((context:C)=>GridRowTemplateResult<T>|string|undefined)|undefined{
 if(raw===undefined||typeof raw==='function')return raw;if(typeof raw==='string')return compileStructuralRow(raw,fields,true);
 const config=plainRowOptions(raw,['htmlCells','className']);
 const className=config.className;
 if(className!==undefined&&(typeof className!=='string'||className.length>648||className.trim().split(/\s+/).filter(Boolean).some(n=>!/^[-_A-Za-z][-_A-Za-z0-9]*$/.test(n)||n.length>80||n.startsWith('xv-'))||className.trim().split(/\s+/).filter(Boolean).length>8))throw Error('Invalid HTML row template class');
 const cells=plainRowOptions(config.htmlCells,fields);
 const factories=new Map<Path<T>,ReturnType<typeof safeHtmlTemplate>>();
 for(const [field,markup] of Object.entries(cells)){
  if(typeof markup!=='string')throw Error('Invalid HTML row template cell');
  const factory=safeHtmlTemplate(markup),sample=factory();
  for(const node of sample.querySelectorAll('*'))if(node.matches('table,thead,tbody,tr,th,td')||[...node.classList].some(n=>n.startsWith('xv-')))throw Error('HTML row template cannot replace Grid structure');
  factories.set(field as Path<T>,factory);
 }
 return context=>{const result:Partial<Record<Path<T>,GridRowTemplateContent>>=Object.create(null);for(const [field,factory] of factories)result[field]=factory(context.dataItem,context);return {className:className as string|undefined,cells:result}};
}
interface RowTemplateSession{controller:AbortController;dispose?:()=>void;classes:string[];styles?:RowStyle}
export type GridDataLayoutMode='columns'|'stacked';
export type GridStackedColumnWidth=number|string|{width:number|string};
export interface GridStackedLayoutSettings{cols?:number|readonly GridStackedColumnWidth[]}
type StackedTrack={unit:'px'|'fr'|'%';value:number};
function normalizeStackedSettings(value:unknown):StackedTrack[]{
 const configured=value===undefined?undefined:plainRowOptions(value,['cols']).cols;const cols=configured===undefined?2:configured;
 if(typeof cols==='number'){if(!Number.isSafeInteger(cols)||cols<1||cols>8)throw Error('Invalid stacked column count');return Array.from({length:cols},()=>({unit:'fr',value:1}))}
 if(!Array.isArray(cols)||cols.length<1||cols.length>8)throw Error('Invalid stacked column widths');
 const keys=Reflect.ownKeys(cols);if(keys.length!==cols.length+1||keys.some(k=>k!=='length'&&(typeof k!=='string'||!/^\d+$/.test(k)||Number(k)>=cols.length)))throw Error('Invalid stacked width array');
 return Array.from({length:cols.length},(_,index)=>{
  const d=Object.getOwnPropertyDescriptor(cols,String(index));if(!d||!('value' in d))throw Error('Invalid stacked width array');let item:unknown=d.value;
  if(item&&typeof item==='object')item=plainRowOptions(item,['width']).width;
  if(typeof item==='number'){if(!Number.isFinite(item)||item<20||item>2000)throw Error('Invalid stacked pixel width');return {unit:'px',value:item}}
  if(typeof item!=='string')throw Error('Invalid stacked track');
  const match=/^(\d+(?:\.\d{1,3})?)(px|fr|%)$/.exec(item);if(!match)throw Error('Invalid stacked width unit');
  const n=Number(match[1]),unit=match[2] as StackedTrack['unit'];if(!Number.isFinite(n)||n<(unit==='px'?20:0.01)||n>(unit==='px'?2000:unit==='fr'?20:100))throw Error('Invalid stacked width value');return {unit,value:n}
 });
}
export interface GridNoRecordsContext<T extends object>{query:Query<T>;page:number|null;pageSize:number;virtual:boolean;filtered:boolean;total:0}
export type GridNoRecordsContent=Node|string|{content:Node|string;dispose?:()=>void};
export interface GridNoRecordsOptions<T extends object>{template?:string|((context:GridNoRecordsContext<T>)=>GridNoRecordsContent)}
interface NoRecordsSession{key:string;host:HTMLElement;dispose?:()=>void}
function normalizeGridWidth(value:unknown):string|undefined{
 if(value===undefined)return undefined;
 if(typeof value==='number'){if(!Number.isFinite(value)||value<0)throw Error('Invalid Grid width');return value+'px'}
 if(typeof value!=='string'||!value.trim()||value.length>256)throw Error('Invalid Grid width');
 const width=value.trim(),css=/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(width)?width+'px':width;
 if(!CSS.supports('width',css)||css.includes(';'))throw Error('Invalid Grid width');return css
}
function normalizeNoRecords<T extends object>(value:unknown):boolean|GridNoRecordsOptions<T>{
 if(value===undefined)return true;
 if(typeof value==='boolean')return value;
 if(!stateObject(value)||Object.keys(value).some(k=>k!=='template')||value.template!==undefined&&typeof value.template!=='string'&&typeof value.template!=='function')throw Error('Invalid Grid noRecords');
 return {template:value.template as GridNoRecordsOptions<T>['template']}
}
export type GridSize=InputSize;
const gridSizeRows:Record<GridSize,number>={small:32,medium:38,large:48};
function normalizeCopyDelimiter(value:boolean|GridCopyOptions|undefined):string|null{
 if(value===false||value===undefined)return null;if(value===true)return '\t';
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>k!=='delimiter'&&k!=='delimeter')||value.delimiter!==undefined&&value.delimeter!==undefined&&value.delimiter!==value.delimeter)throw Error('Invalid allowCopy options');
 const delimiter=value.delimiter??value.delimeter??'\t';if(typeof delimiter!=='string'||[...delimiter].length!==1||delimiter!=='\t'&&/[\u0000-\u001f\u007f"]/.test(delimiter))throw Error('Invalid clipboard delimiter');return delimiter
}
export type GridPasteMode='replace'|'insert';
export interface GridPasteCreateContext<T extends object>{index:number;fields:readonly Path<T>[];values:readonly string[]}
export interface GridPasteOptions<T extends object>{mode?:GridPasteMode;startField?:Path<T>}
export interface GridPastedEvent<T extends object>{type:GridPasteMode;items:T[];cells:GridCell<T>[];phase:'staged'|'committed'}
export interface GridCopyOptions{delimiter?:string;/** Migration alias for historical spelling. */delimeter?:string}
export interface GridMappedSelection<T extends object>{id:RowId;values:Partial<Record<Path<T>,unknown>>}
export type GridSelectableMode='single'|'multiple'|'row'|'cell'|'multiple, row'|'multiple, cell';
export interface GridSelectableOptions{mode?:GridSelectableMode;/** Requires an explicit unbound selectable column. */checkboxSelection?:boolean;/** Ignore visually covered/clipped native cells for actual drag selection. */ignoreOverlapped?:boolean;cellAggregates?:boolean|readonly GridSelectionAggregateName[];dragToSelect?:boolean}
export interface GridOptions<T extends object>{csv?:GridCsvConfig;excel?:GridExcelConfig;pdf?:GridPdfConfig;size?:GridSize;/** Shared default appearance for built-in field filter/editor controls. */inputAppearance?:InputAppearanceOptions;choiceMessages?:ChoiceMessages;dateMessages?:DateMessages;width?:number|string;noRecords?:boolean|GridNoRecordsOptions<T>;groupPanel?:boolean;ai?:GridAIOptions<T>|false;smartBox?:GridSmartBoxOptions<T>|false;dataLayoutMode?:GridDataLayoutMode;stackedLayoutSettings?:GridStackedLayoutSettings;mobile?:boolean|'phone';adaptiveMode?:AdaptiveMode;rowTemplate?:GridRowTemplate<T>|GridHtmlRowTemplate<T>|string;altRowTemplate?:GridRowTemplate<T>|GridHtmlRowTemplate<T>|string;pinnedRowTemplate?:GridPinnedRowTemplate<T>|GridHtmlRowTemplate<T>|string;loaderType?:GridLoaderType;messages?:GridMessages;encodeTitles?:boolean;contextMenu?:boolean|GridContextMenuOptions<T>;columnMenu?:boolean|GridColumnMenuOptions;cellAggregates?:boolean|readonly GridSelectionAggregateName[];statusBarTemplate?:(context:GridSelectionSummary)=>Node|string;onCsvExport?:(event:GridCsvExportEvent<T>)=>boolean|void;excelExport?:(this:Grid<T>,event:GridReportExportEvent<T,ExcelOptions>)=>boolean|void;pdfExport?:(this:Grid<T>,event:GridReportExportEvent<T,PdfOptions>)=>boolean|void;onExcelExport?:(event:GridReportExportEvent<T,ExcelOptions>)=>boolean|void;onPdfExport?:(event:GridReportExportEvent<T,PdfOptions>)=>boolean|void;columnResizeHandleWidth?:number;autoBind?:boolean;onChanging?:(event:GridChangingEvent<T>)=>boolean|void;onChange?:(event:GridSelectionChangeEvent<T>)=>void;onNavigate?:(event:GridNavigateEvent<T>)=>void;onKeyDown?:(event:GridKeyEvent)=>boolean|void;onDataBinding?:(event:GridBindingEvent<T>)=>boolean|void;onDataBound?:(event:GridBoundEvent<T>)=>void;onBeforeEdit?:(event:GridEditorIntent<T>)=>boolean|void;onEdit?:(event:GridEditorEvent<T>)=>void;onSave?:(event:GridEditorIntent<T>)=>boolean|void;onCancel?:(event:GridEditorIntent<T>)=>boolean|void;onCellClose?:(event:GridCellCloseEvent<T>)=>void;onRemove?:(event:GridRemoveEvent<T>)=>boolean|void;onSaveChanges?:(event:GridSaveChangesEvent)=>boolean|void;onSort?:(event:GridSortEvent<T>)=>boolean|void;onGroup?:(event:GridGroupEvent<T>)=>boolean|void;onPage?:(event:GridPageEvent)=>boolean|void;distinctFilters?:boolean;onFilter?:(event:{field:Path<T>;filter:Filter<T>|null})=>boolean|void;onColumnMenuInit?:(event:{field:Path<T>;host:HTMLElement})=>void;onFilterMenuInit?:(event:{field:Path<T>;host:HTMLElement;mode:'conditions'|'distinct'})=>void;onColumnMenuOpen?:(event:{field:Path<T>;host:HTMLElement})=>void;onFilterMenuOpen?:(event:{field:Path<T>;host:HTMLElement;mode:'conditions'|'distinct'})=>void;pinnable?:boolean|GridPinnableOptions<T>;rowReorderable?:boolean;rowReorder?:(this:Grid<T>,event:GridRowReorderEvent<T>)=>boolean|void;onRowPin?:(e:GridRowChange)=>void;onRowUnpin?:(e:GridRowChange)=>void;onRowReorder?:(e:GridRowChange)=>void;onRowResize?:(e:GridRowChange)=>void;onColumnReorder?:(e:GridColumnChange<T>)=>void;onColumnResize?:(e:GridColumnResizeEvent<T>)=>void;onColumnHide?:(e:GridColumnChange<T>)=>void;onColumnShow?:(e:GridColumnChange<T>)=>void;columnLock?:(this:Grid<T>,event:GridColumnLockEvent<T>)=>void;columnUnlock?:(this:Grid<T>,event:GridColumnLockEvent<T>)=>void;onColumnLock?:(e:GridColumnChange<T>)=>void;onColumnUnlock?:(e:GridColumnChange<T>)=>void;columnStick?:(this:Grid<T>,event:GridColumnStickyEvent<T>)=>void;columnUnstick?:(this:Grid<T>,event:GridColumnStickyEvent<T>)=>void;onColumnStick?:(e:GridColumnChange<T>)=>void;onColumnUnstick?:(e:GridColumnChange<T>)=>void;detailTemplate?:(row:T,context:GridDetailContext)=>GridDetailContent|Promise<GridDetailContent>;onDetailInit?:(event:GridDetailEvent<T>)=>void;onDetailExpand?:(event:GridDetailEvent<T>)=>void;onDetailCollapse?:(event:GridDetailEvent<T>)=>void;onBeforeGroupExpand?:(this:Grid<T>,event:GridGroupExpansionIntent<T>)=>boolean|void;onBeforeGroupCollapse?:(this:Grid<T>,event:GridGroupExpansionIntent<T>)=>boolean|void;onGroupExpand?:(path:readonly GridGroupPath<T>[])=>void;onGroupCollapse?:(path:readonly GridGroupPath<T>[])=>void;cellSelection?:'single'|'multiple';allowFill?:boolean;onPaste?:(cells:readonly GridCell<T>[])=>boolean|void;allowCopy?:boolean|GridCopyOptions;allowPaste?:boolean;pasteMode?:GridPasteMode;pasteCreate?:(context:GridPasteCreateContext<T>)=>T;onPasted?:(event:GridPastedEvent<T>)=>void;onCellSelectionChange?:(cells:GridCell<T>[])=>void;dataSource:DataSource<T>|DataSourceOptions<T>|readonly T[];columns:readonly GridColumnDefinition<T>[];height?:number;rowHeight?:number;scrollable?:boolean|GridScrollableOptions;virtual?:boolean|GridVirtualOptions<T>;filterable?:boolean|GridFilterOptions;filterMode?:GridFilterMode;debounceMs?:number;sortable?:boolean|GridSortOptions;groupable?:boolean|GridGroupableOptions;pageable?:boolean|GridPageOptions;search?:boolean|GridSearchOptions<T>;persistSelection?:boolean;resizable?:boolean|GridResizeOptions;reorderable?:boolean|GridReorderableOptions;selectable?:boolean|GridSelectableMode|GridSelectableOptions;editable?:boolean|GridEditMode|GridEditOptions<T>;toolbar?:boolean|readonly GridToolbarItem<T>[]|GridToolbarOptions<T>;emptyText?:string;onSelectionChange?:(ids:RowId[])=>void;onError?:(error:Error)=>void;}
interface Column<T extends object> extends GridColumn<T>{width:number;minWidth:number;maxWidth:number;type:ColumnType;title:string;hidden:boolean;pinned:ColumnPin}
type Line<T>= {kind:'row';row:T}|{kind:'group';key:string;label:string;count:number;depth:number;aggregates?:AggregateValues;path?:GroupPath<T>;localPath?:GridGroupPath<T>[];footerVisible?:boolean;footerUnavailable?:boolean;headerMeta?:{count:number;aggregates:AggregateValues}}|{kind:'footer';label:string;depth:number;count:number;aggregates:AggregateValues;path?:GroupPath<T>;localPath?:GridGroupPath<T>[];collapsed?:boolean}|{kind:'placeholder'};
interface Editor<T>{get:()=>unknown;valid:()=>boolean;destroy?:()=>void;field:Path<T>;}
interface InlineSession<T extends object>{previous:T|null;draft:T;field?:Path<T>;tr:HTMLTableRowElement;controls:Editor<T>[];controller:AbortController;save:HTMLButtonElement;cancel:HTMLButtonElement;attempt?:{fingerprint:string;context:MutationContext};pending:boolean}
const forbidden=new Set(['__proto__','constructor','prototype']);
const stateObject=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
/** Detach declared plain-data state before validation/JSON serialization. Never
 * invoke getters, toJSON or executable options from a saved view. */
function detachedStateInput(input:unknown):unknown{
 const active=new Set<object>();let nodes=0,cost=0;
 const budget=(n:number)=>{cost+=n;if(cost>200000)throw Error('Grid state too large')};
 const visit=(value:unknown,depth:number):unknown=>{
  if(depth>64||++nodes>100000)throw Error('Grid state complexity limit');
  if(value===undefined||value===null||typeof value==='boolean'){budget(1);return value}
  if(typeof value==='string'){budget(value.length+2);return value}
  if(typeof value==='number'&&Number.isFinite(value)){budget(1);return value}
  if(!value||typeof value!=='object'||active.has(value))throw Error('Invalid Grid state plain data');
  active.add(value);try{
   const keys=Reflect.ownKeys(value);if(keys.length>100001)throw Error('Grid state complexity limit');
   if(Array.isArray(value)){
    if(Object.getPrototypeOf(value)!==Array.prototype||value.length>100000||keys.length!==value.length+1)throw Error('Invalid Grid state array');
    const out:unknown[]=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!('value'in d)||d.value===undefined)throw Error('Invalid Grid state array item');out.push(visit(d.value,depth+1))}return out
   }
   if(!stateObject(value))throw Error('Invalid Grid state plain data');
   const out:Record<string,unknown>=Object.create(null);
   for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||['__proto__','prototype','constructor','toJSON'].includes(key)||!d||!d.enumerable||!('value'in d))throw Error('Invalid Grid state property');budget(key.length+2);out[key]=visit(d.value,depth+1)}
   return out
  }finally{active.delete(value)}
 };
 const result=visit(input,0);if(JSON.stringify(result)?.length>200000)throw Error('Grid state too large');return result
}
const stateId=(v:unknown):v is RowId=>typeof v==='string'&&v.length<=1000||typeof v==='number'&&Number.isFinite(v);
const statePath=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=500&&v.split('.').every(p=>p&&!forbidden.has(p));
function stateValue(value:Primitive):GridStateValue|undefined{
 if(value instanceof Date){if(!Number.isFinite(value.getTime()))throw Error('Invalid state date');return {date:value.toISOString()}}
 if(value===undefined||value===null||typeof value==='string'&&value.length<=10000||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return value;throw Error('Invalid state value');
}
function readStateValue(value:unknown):Primitive{
 if(stateObject(value)&&Object.keys(value).length===1&&typeof value.date==='string'){const d=new Date(value.date);if(!Number.isFinite(d.getTime())||d.toISOString()!==value.date)throw Error('Invalid state date');return d}
 if(value===undefined||value===null||typeof value==='string'&&value.length<=10000||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return value;throw Error('Invalid state value');
}
function writeStateFilter<T>(filter:Filter<T>):GridStateFilter<T>{return 'filters' in filter?{logic:filter.logic,filters:filter.filters.map(writeStateFilter)}:{field:filter.field,operator:filter.operator,...(filter.value!==undefined?{value:stateValue(filter.value)}:{}),...(filter.ignoreCase!==undefined?{ignoreCase:filter.ignoreCase}:{}),...(filter.strictType!==undefined?{strictType:filter.strictType}:{})}}
function readStateFilter<T>(value:unknown,depth=0,budget={nodes:0}):Filter<T>{
 if(depth>24||++budget.nodes>5000||!stateObject(value))throw Error('Invalid state filter');
 if('filters' in value){if(value.logic!=='and'&&value.logic!=='or'||!Array.isArray(value.filters)||Object.keys(value).some(k=>k!=='logic'&&k!=='filters'))throw Error('Invalid state filter group');return {logic:value.logic,filters:value.filters.map(v=>readStateFilter<T>(v,depth+1,budget))}}
 if(!statePath(value.field)||Object.keys(value).some(k=>!['field','operator','value','ignoreCase','strictType'].includes(k))||typeof value.operator!=='string'||!['eq','neq','lt','lte','gt','gte','contains','doesnotcontain','startswith','endswith','isnull','isnotnull','isempty','isnotempty'].includes(value.operator)||value.ignoreCase!==undefined&&typeof value.ignoreCase!=='boolean'||value.strictType!==undefined&&typeof value.strictType!=='boolean')throw Error('Invalid state filter leaf');
 return {field:value.field as Path<T>,operator:value.operator as FilterOperator,...(value.value!==undefined?{value:readStateValue(value.value)}:{}),...(value.ignoreCase!==undefined?{ignoreCase:value.ignoreCase}:{}),...(value.strictType!==undefined?{strictType:value.strictType}:{})};
}
function mutationContext(kind:MutationContext['kind']):MutationContext{const crypto=globalThis.crypto;let id:string;if(typeof crypto.randomUUID==='function')id=crypto.randomUUID();else{const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const hex=[...bytes].map(v=>v.toString(16).padStart(2,'0')).join('');id=`${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`};return {kind,requestId:id}}
function fingerprint(value:unknown):string{return JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)&&!(v instanceof Date)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)}
function setField<T extends object>(row:T,field:string,value:unknown){if(field.split('.').some(p=>forbidden.has(p)))throw new Error('Unsafe field path');const parts=field.split('.');let obj=row as Record<string,unknown>;for(const p of parts.slice(0,-1)){if(!obj[p]||typeof obj[p]!=='object')obj[p]={};obj=obj[p] as Record<string,unknown>}obj[parts.at(-1)!]=value;}
function clamp(n:number,a:number,b:number){return Math.min(b,Math.max(a,n))}
function flattenColumns<T extends object>(definitions:readonly GridColumnDefinition<T>[]){
 const leaves:Column<T>[]=[],bands=new Map<Path<T>,readonly HeaderBand[]>(),active=new Set<object>();let next=0;
 function visit(items:readonly GridColumnDefinition<T>[],path:readonly HeaderBand[]){
  if(!Array.isArray(items)||!items.length||items.length>1000||active.has(items))throw Error('Invalid grouped columns');
  active.add(items);
  try{for(const d of items){
   if(d&&typeof d==='object'&&Object.hasOwn(d,'columns')){
    const g=d as GridColumnGroup<T>;
    if(path.length>=5||!stateObject(g)||Object.keys(g).some(k=>k!=='title'&&k!=='columns')||typeof g.title!=='string'||!g.title.trim()||g.title.length>200)throw Error('Invalid column group');
    visit(g.columns,[...path,{id:++next,title:g.title}]);
   }else{if(d&&typeof d==='object'&&(Object.hasOwn(d,'detail')||Object.hasOwn(d,'selectable')||Object.hasOwn(d,'pinnable')))throw Error('Control columns must precede bound columns at the top level');if(leaves.length>=1000||typeof d!=='string'&&(!d||typeof d!=='object'||typeof (d as GridColumn<T>).field!=='string'))throw Error('Invalid column definition');const c=normalizeColumn(d as GridColumn<T>|Path<T>);leaves.push(c);bands.set(c.field,path)}
  }}finally{active.delete(items)}
 }
 visit(definitions,[]);return {leaves,bands};
}
const dateConfigKeys=new Set(['componentType','dateInput','autoCorrectParts','autoAdjust','autoFill','min','max','format','formatMode','referenceDate','twoDigitYearMax','culture','firstDayOfWeek','parseFormats','weekNumber','disableDates','interval','timeInterval','timeFormat','startTime','endTime','inputMode','messages','footer','month','dates']);
const dateTimeKeys=new Set(['formatMode','interval','timeInterval','timeFormat','startTime','endTime']);
const dateConfigFlags=new Set(['dateInput','autoCorrectParts','autoAdjust','autoFill','weekNumber']);
const dateConfigDates=new Set(['min','max','startTime','endTime','referenceDate']);
function dateOptionObject(raw:unknown,keys:ReadonlySet<string>):Record<string,unknown>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.getPrototypeOf(raw)!==Object.prototype&&Object.getPrototypeOf(raw)!==null)throw TypeError('Invalid Grid date input options');
 const result:Record<string,unknown>={};for(const k of Reflect.ownKeys(raw)){const d=Object.getOwnPropertyDescriptor(raw,k);if(typeof k!=='string'||!keys.has(k)||!d||!('value' in d))throw TypeError('Invalid Grid date input option');if(d.value!==undefined)Object.defineProperty(result,k,{value:d.value,enumerable:true,writable:true,configurable:true})}return result
}
function exactDateOption(raw:unknown){if(!(raw instanceof Date)||Object.getPrototypeOf(raw)!==Date.prototype||!Number.isFinite(Date.prototype.getTime.call(raw)))throw TypeError('Invalid Grid date input Date');return new Date(Date.prototype.getTime.call(raw))}
function dateOptionArray(raw:unknown,convert:(v:unknown)=>unknown,limit:number){
 if(!Array.isArray(raw)||Object.getPrototypeOf(raw)!==Array.prototype||raw.length>limit||Reflect.ownKeys(raw).length!==raw.length+1)throw TypeError('Invalid Grid date input array');
 const result:unknown[]=[];for(let i=0;i<raw.length;i++){const d=Object.getOwnPropertyDescriptor(raw,String(i));if(!d||!('value' in d))throw TypeError('Invalid Grid date input array item');result.push(convert(d.value))}return result
}
function dateInputOptions(raw:unknown,datetime:boolean):GridDateInputOptions{
 const result=dateOptionObject(raw,dateConfigKeys);
 for(const [k,v] of Object.entries(result)){
  if(!datetime&&dateTimeKeys.has(k))throw TypeError('DateTime options require a datetime column');
  if(dateConfigDates.has(k)){result[k]=exactDateOption(v);continue}
  if(dateConfigFlags.has(k)){if(typeof v!=='boolean')throw TypeError('Invalid Grid date input flag');continue}
  if(k==='messages'){result[k]=snapshotDateMessages(v as DateMessages);continue}
  if(k==='footer'){if(typeof v==='boolean'||typeof v==='string')continue;const footer=dateOptionObject(v,new Set(['actions','htmlTemplate','templateMode','template']));if(Object.hasOwn(footer,'actions')){if(Object.keys(footer).length!==1)throw TypeError('Conflicting Grid date footer actions/template');result[k]={actions:dateOptionArray(footer.actions,raw=>{const action=dateOptionObject(raw,new Set(['label','date','days','clear']));if(action.date!==undefined)action.date=exactDateOption(action.date);return action},8)}}else if(Object.hasOwn(footer,'htmlTemplate')){if(Object.keys(footer).length!==1||typeof footer.htmlTemplate!=='string')throw TypeError('Invalid Grid date footer HTML');safeHtmlTemplate(footer.htmlTemplate);result[k]=footer}else{if(Object.keys(footer).length!==2||!['text','html'].includes(footer.templateMode as string)||typeof footer.template!=='string')throw TypeError('Grid date footer requires a static template');if(footer.templateMode==='html')safeHtmlTemplate(footer.template);result[k]=footer}continue}
  if(k==='month'){const month=dateOptionObject(v,new Set(['cellMode','templateMode','content','empty','weekNumber','html']));if(month.cellMode!==undefined&&!['month','range'].includes(month.cellMode as string)||month.templateMode!==undefined&&!['text','html'].includes(month.templateMode as string)||month.templateMode!==undefined&&month.html!==undefined)throw TypeError('Invalid Grid month template mode');for(const slot of ['content','empty','weekNumber'])if(month[slot]!==undefined){if(typeof month[slot]!=='string')throw TypeError('Grid month template must be static');if(month.templateMode==='html')safeHtmlTemplate(month[slot] as string)}if(month.html!==undefined){const html=dateOptionObject(month.html,new Set(['content','empty','weekNumber']));for(const [slot,value] of Object.entries(html)){if(typeof value!=='string'||month[slot]!==undefined)throw TypeError('Invalid Grid month HTML template');safeHtmlTemplate(value)}month.html=html}result[k]=month;continue}
  if(k==='dates'){result[k]=dateOptionArray(v,exactDateOption,10000);continue}
  if(k==='disableDates'){result[k]=dateOptionArray(v,exactDateOption,3660);continue}
  if(k==='parseFormats'){result[k]=dateOptionArray(v,item=>{if(typeof item!=='string')throw TypeError('Invalid date format');return item},6);continue}
  if(k==='interval'&&typeof v==='object'){const cadence=dateOptionObject(v,new Set(['hour','minute','second']));if(Object.values(cadence).some(n=>typeof n!=='number'||!Number.isSafeInteger(n)))throw TypeError('Invalid interval cadence');result[k]=cadence;continue}
  if(k==='firstDayOfWeek'||k==='timeInterval'||k==='interval'||k==='twoDigitYearMax'){if(typeof v!=='number'||!Number.isSafeInteger(v))throw TypeError('Invalid Grid date input number');continue}
  if(typeof v!=='string'||!v.length||v.length>128)throw TypeError('Invalid Grid date input text')
 }return result as GridDateInputOptions
}
function columnDateOptions<T extends object>(column:GridColumn<T>,name:'dateEditor'|'dateFilter'){
 const d=Object.getOwnPropertyDescriptor(column,name);if(!d){if(name in column)throw TypeError('Invalid inherited Grid date input option');return undefined}if(!('value' in d))throw TypeError('Invalid Grid date input accessor');if(d.value===undefined)return undefined;
 if(column.type!=='date'&&column.type!=='datetime'||column.items!==undefined||column.suggestions!==undefined)throw TypeError('Grid date input options require a date/datetime column without choices');return dateInputOptions(d.value,column.type==='datetime')
}
function columnNumericOptions<T extends object>(column:GridColumn<T>,name:'numericEditor'|'numericFilter'){
 const d=Object.getOwnPropertyDescriptor(column,name);if(!d){if(name in column)throw TypeError('Invalid inherited numeric input option');return undefined}if(!('value' in d))throw TypeError('Invalid numeric input accessor');if(d.value===undefined)return undefined;
 const allowed=['min','max','step','decimals','culture','useGrouping','format','currency','factor','spinner','spinners','selectOnFocus','inputMode',...(name==='numericEditor'?['round','restrictDecimals','autoAdjust']:[])];
 if(column.type!=='number'||column.items!==undefined||column.suggestions!==undefined||!stateObject(d.value)||![Object.prototype,null].includes(Object.getPrototypeOf(d.value)))throw TypeError('Invalid '+name+' column options');
 const out:Record<string,unknown>={};for(const key of Reflect.ownKeys(d.value)){const item=Object.getOwnPropertyDescriptor(d.value,key);if(typeof key!=='string'||!allowed.includes(key)||!item||!('value' in item))throw TypeError('Invalid '+name+' option');Object.defineProperty(out,key,{value:item.value,enumerable:true})}return out as GridNumericEditorOptions
}
function columnChoiceOptions<T extends object>(column:GridColumn<T>,name:'choiceEditor'|'choiceFilter'){
 const d=Object.getOwnPropertyDescriptor(column,name);
 if(!d){if(name in column)throw TypeError('Invalid inherited choice input option');return undefined}
 if(!('value'in d))throw TypeError('Invalid choice input accessor');if(d.value===undefined)return undefined;
 if(name==='choiceFilter'?(column.type!=='boolean'||column.items!==undefined||column.suggestions!==undefined):(!column.items&&column.type!=='boolean'||column.type==='date'||column.type==='datetime'||column.numericEditor!==undefined))throw TypeError('Invalid '+name+' column options');
 return snapshotChoicePresentationOptions(d.value,name==='choiceFilter'?'Tất cả':undefined)
}
function normalizeColumn<T extends object>(c:GridColumn<T>|Path<T>):Column<T>{const x=typeof c==='string'?{field:c}:c;if(x.pinned!==undefined&&![false,'left','right'].includes(x.pinned))throw Error('Invalid column pin');for(const flag of [x.locked,x.lockable,x.sticky,x.stickable])if(flag!==undefined&&typeof flag!=='boolean')throw Error('Invalid column lock option');if(x.locked!==undefined&&x.pinned!==undefined&&x.locked!==(x.pinned==='left'))throw Error('Conflicting column lock and pin options');for(const n of [x.width,x.minWidth,x.maxWidth])if(n!==undefined&&!Number.isFinite(n))throw Error('Invalid column width');const min=Math.max(48,x.minWidth??72),max=Math.max(min,x.maxWidth??1200);const numericEditor=columnNumericOptions(x,'numericEditor'),numericFilter=columnNumericOptions(x,'numericFilter');const dateEditor=columnDateOptions(x,'dateEditor'),dateFilter=columnDateOptions(x,'dateFilter'),choiceEditor=columnChoiceOptions(x,'choiceEditor'),choiceFilter=columnChoiceOptions(x,'choiceFilter');const groupable=snapshotColumnGrouping(x.groupable),aggregates=snapshotGroupAggregates(x.aggregates),groupFooterTemplate=snapshotGroupFooter(x.groupFooterTemplate),groupHeaderTemplate=snapshotGroupHeader(x.groupHeaderTemplate,'groupHeaderTemplate'),groupHeaderColumnTemplate=snapshotGroupHeader(x.groupHeaderColumnTemplate,'groupHeaderColumnTemplate');if(aggregates?.length&&!statePath(x.field))throw Error('Invalid grouping aggregate field');
return {...x,...(groupable!==undefined?{groupable}:{}),...(aggregates?{aggregates}:{}),...(groupFooterTemplate!==undefined?{groupFooterTemplate}:{}),...(groupHeaderTemplate!==undefined?{groupHeaderTemplate}:{}),...(groupHeaderColumnTemplate!==undefined?{groupHeaderColumnTemplate}:{}),...(dateEditor?{dateEditor}:{}),...(dateFilter?{dateFilter}:{}),...(choiceEditor?{choiceEditor}:{}),...(choiceFilter?{choiceFilter}:{}),...(x.inputAppearance!==undefined?{inputAppearance:snapshotInputAppearance(x.inputAppearance)}:{}),...(x.choiceMessages!==undefined?{choiceMessages:snapshotChoiceMessages(x.choiceMessages)}:{}),...(x.dateMessages!==undefined?{dateMessages:snapshotDateMessages(x.dateMessages)}:{}),...(numericEditor?{numericEditor}:{}),...(numericFilter?{numericFilter}:{}),field:x.field,title:x.title??String(x.field),width:clamp(x.width??160,min,max),minWidth:min,maxWidth:max,type:x.type??'string',hidden:x.hidden??false,pinned:x.pinned??(x.locked?'left':false),sticky:x.sticky===undefined?undefined:!!x.sticky&&!(x.pinned||x.locked)}}
function textValue(value:unknown,type:ColumnType='string'):string{if(value==null)return '';if(value instanceof Date)return formatDate(value,'dd/MM/yyyy',type==='datetime');if(type==='boolean')return value?'Có':'Không';if(typeof value==='object')return JSON.stringify(value);return String(value)}
const columnsFilter:Record<ColumnType, [FilterOperator,string][]>= {string:[['contains','Chứa'],['eq','Bằng'],['neq','Khác'],['startswith','Bắt đầu bằng'],['endswith','Kết thúc bằng'],['doesnotcontain','Không chứa'],['isempty','Rỗng'],['isnotempty','Không rỗng']],number:[['eq','Bằng'],['neq','Khác'],['gt','Lớn hơn'],['gte','Lớn hơn hoặc bằng'],['lt','Nhỏ hơn'],['lte','Nhỏ hơn hoặc bằng']],boolean:[['eq','Bằng'],['neq','Khác']],date:[['eq','Bằng'],['gt','Sau'],['gte','Từ ngày'],['lt','Trước'],['lte','Đến ngày']],datetime:[['eq','Bằng'],['gt','Sau'],['gte','Từ'],['lt','Trước'],['lte','Đến']]};
const unaryFilterOps=new Set<FilterOperator>(['isnull','isnotnull','isempty','isnotempty']);
const filterColumnTypes=new Set<ColumnType>(['string','number','boolean','date','datetime']);
function normalizeGridFilter(value:boolean|GridFilterOptions|undefined,legacy?:GridFilterMode):{mode:GridFilterMode;extra:boolean;operators:Record<ColumnType,[FilterOperator,string][]>;distinctSuggestions?:{minLength:number;take:number;mode:'menu'|'row'|'both'}}{
 const modes=['none','row','menu','both'];if(legacy!==undefined&&!modes.includes(legacy))throw Error('Invalid Grid filterMode');
 if(value!==undefined&&typeof value!=='boolean'&&(!stateObject(value)||Object.keys(value).some(k=>!['mode','extra','operators','distinctSuggestions'].includes(k))))throw Error('Invalid Grid filterable');
 const opt:GridFilterOptions=typeof value==='object'?value:{};
 if(opt.mode!==undefined&&!modes.includes(opt.mode)||opt.extra!==undefined&&typeof opt.extra!=='boolean')throw Error('Invalid Grid filterable option');
 const mode=value===false?'none':opt.mode??legacy??'menu';if(legacy!==undefined&&(value===false||opt.mode!==undefined)&&legacy!==mode)throw Error('Conflicting Grid filter modes');
 if(opt.operators!==undefined&&(!stateObject(opt.operators)||Object.keys(opt.operators).some(k=>!filterColumnTypes.has(k as ColumnType))))throw Error('Invalid Grid filter operators');
 const operators={} as Record<ColumnType,[FilterOperator,string][]>;
 for(const type of filterColumnTypes){const raw=opt.operators?.[type];if(raw===undefined){operators[type]=columnsFilter[type].map(([op,label])=>[op,label]);continue}
  const allowed=new Set<FilterOperator>([...columnsFilter[type].map(([op])=>op),'isnull','isnotnull',...(type==='date'||type==='datetime'?['neq' as const]:[])]);
  if(!stateObject(raw)||!Object.keys(raw).length||Object.keys(raw).length>allowed.size)throw Error('Invalid Grid filter operators for '+type);
  operators[type]=Object.entries(raw).map(([op,label])=>{if(!allowed.has(op as FilterOperator)||typeof label!=='string'||!label.trim()||label.length>120||[...label].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127))throw Error('Invalid Grid filter operator '+type+' '+op);return [op as FilterOperator,label]});
 }
 let distinctSuggestions:{minLength:number;take:number;mode:'menu'|'row'|'both'}|undefined;
 if(opt.distinctSuggestions!==undefined&&opt.distinctSuggestions!==false){
  const config=opt.distinctSuggestions;if(!stateObject(config)||Object.keys(config).some(k=>!['minLength','take','mode'].includes(k)))throw Error('Invalid Grid distinct suggestions');
  const minLength=config.minLength===undefined?2:config.minLength,take=config.take===undefined?20:config.take,mode=config.mode===undefined?'menu':config.mode;
  if(mode!=='menu'&&mode!=='row'&&mode!=='both')throw Error('Invalid Grid distinct suggestions mode');
  if(typeof minLength!=='number'||!Number.isSafeInteger(minLength)||minLength<1||minLength>200||typeof take!=='number'||!Number.isSafeInteger(take)||take<1||take>50)throw Error('Invalid Grid distinct suggestions limits');
  distinctSuggestions={minLength,take,mode};
 }
 return {mode,extra:opt.extra===true,operators,distinctSuggestions}
}
export function toCsv<T extends object>(rows:readonly T[],columns:readonly (GridColumn<T>|Path<T>)[],options:CsvFormatOptions={}):string{return toCsvWithReport(rows,columns.map(normalizeColumn),options).csv}
/** Native pager controller. All actions use the same validated Grid query path as the UI. */
export interface GridPager<T extends object>{
 readonly element:HTMLElement;
 readonly dataSource:DataSource<T>;
 destroy():void;
 page():number;
 page(value:number):Promise<DataSnapshot<T>>;
 pageSize():number;
 pageSize(value:GridPageSize):Promise<DataSnapshot<T>>;
 totalPages():number;
 refresh():Promise<void>;
}
export class Grid<T extends object>{
 readonly element:HTMLElement;private _dataSource:DataSource<T>;get dataSource():DataSource<T>{return this._dataSource}private owned:boolean;private readonly editConfig:GridEditOptions<T>;private readonly deleteConfirmation:Pick<GridEditOptions<T>,'confirmation'|'confirmDelete'|'cancelDelete'>;private readonly inputAppearance:InputAppearanceOptions;private readonly choiceMessages?:ChoiceMessages;private readonly dateMessages?:DateMessages;private aiConfig?:GridAIOptions<T>;private smartConfig?:ReturnType<typeof normalizeGridSmartBox<T>>;private aiPanel?:{dialog:HTMLDialogElement;close:(restore?:boolean)=>void;invalidate:()=>void};private exportEventActive=false;private readonly csvConfig?:Readonly<GridCsvConfig>;private readonly grouping:NormalizedGrouping;private readonly groupFooterEnabled:boolean;private readonly groupHeaderTemplatesEnabled:boolean;private readonly alignedGroupHeaders:boolean;private readonly stickyGroupsEnabled:boolean;private stickyGroups?:StickyGroupLayout;private readonly groupAggregateDescriptors:readonly Aggregate<T>[];private csvController?:AbortController;private reportController?:AbortController;private reportProvider?:Readonly<GridReportProvider<T>>;private readonly excelConfig?:Readonly<GridExcelConfig>;private readonly pdfConfig?:Readonly<GridPdfConfig>;private sourceEpoch=0;private replacingSource=false;private sourceWait?:AbortController;private bindingDeferred=false;private bindingPaused=false;private bindingPending=false;private bindingEpoch=0;private remoteBoundKey?:string;private bindingResumeIndex?:number;private navigationKey?:string;private navigationCurrent?:GridCurrentTarget<T>;private navigationCurrentNode?:{element:HTMLTableCellElement;tabIndex:string|null};private restoreCurrentFocus=false;private editEventActive=false;private popupEdit?:GridEditorEvent<T>;private popupSubmit?:()=>Promise<boolean>;private queryEventActive=false;private restoringState=false;private initialRestorePending=false;private initialRestoreController?:AbortController;private failedInitialRestore?:{state:unknown;options:GridRestoreOptions;message:string};private opts:GridOptions<T>&{selectable?:false|'single'|'multiple';rowTemplate?:GridRowTemplate<T>;altRowTemplate?:GridRowTemplate<T>;pinnedRowTemplate?:GridPinnedRowTemplate<T>};private cellDragEnabled=true;private rowDragEnabled=false;private nativeRowRange=false;private nativeCellRange=false;private nativeScopedCells=false;private nativeScopedRows=false;private ignoreOverlappedCells=false;private touchSelection?:{kind:'row'|'cell';id:number;origin:HTMLElement;start:RowId|GridCell<T>;x:number;y:number;epoch:number;held:boolean;timer:ReturnType<typeof setTimeout>;end?:RowId|GridCell<T>;preview:HTMLElement[]};private checkboxOnly=false;private rowRangeAnchor?:{id:RowId;epoch:number};private rowRangeDrag?:{pointer:number;row:HTMLTableRowElement;start:RowId;x:number;y:number;epoch:number;moved:boolean;end?:RowId;preview:HTMLTableRowElement[]};private suppressRowClick=false;private copyDelimiter:string|null;private pasteMode:GridPasteMode;private pasteActive=false;private noRecords:boolean|GridNoRecordsOptions<T>;private noRecordsSession?:NoRecordsSession;private noRecordsRendering=false;private messages:GridMessages;private adaptiveMode:AdaptiveMode;private columnMenuConfig:ReturnType<typeof normalizeColumnMenu>;private dataLayoutMode:GridDataLayoutMode;private stackedTracks:StackedTrack[];private stackedHeaderIds=new Map<Path<T>,string>();private loaderType:GridLoaderType;private titleFormatting=new Map<Path<T>,DocumentFragment>();private bandFormatting=new Map<number,DocumentFragment>();private rowTemplateSessions=new Map<HTMLTableRowElement,RowTemplateSession>();private structuralRowCells=new WeakMap<HTMLTableRowElement,readonly StructuralRowCell<T>[]>();private rowTemplateIssue?:Error;private rowTemplateErrors=0;private columnModel:Column<T>[];private readonly controlColumns:readonly GridControlColumn[];private flatPaintViewport?:{epoch:number;width:number;height:number};private headerBands:Map<Path<T>,readonly HeaderBand[]>;private bandCells=new Map<HTMLTableCellElement,Path<T>[]>();private bandHeaderIds=new Map<Path<T>,string>();private scroll:HTMLDivElement;private table:HTMLTableElement;private body:HTMLTableSectionElement;private boundRows=new WeakMap<HTMLTableRowElement,{epoch:number;record:T;id:RowId|undefined}>();private virtualUids?:VirtualRecordUidLease<T>;private foot:HTMLTableSectionElement;private head:HTMLTableSectionElement;private colgroup:HTMLTableColElement;private toolbar:HTMLElement;private pagerElement:HTMLElement;private status:HTMLElement;private filterMode:NonNullable<GridOptions<T>['filterMode']>;private filterMap=new Map<Path<T>,Filter<T>>();private distinctSelections=new Map<Path<T>,DistinctValue[]>();private baseFilter:Filter<T>|null;private sub:()=>void;private snapshot:DataSnapshot<T>;private selected=new Set<RowId>();private contextConfig?:GridContextMenuOptions<T>;private contextSession?:ContextSession<T>;private contextGroupChips=new WeakMap<HTMLElement,{field:Path<T>;index:number}>();private contextLifecycle=false;private highlightedRows=new Set<string>();private highlightedCells=new Set<string>();private selectionBar?:HTMLElement;private selectionBarKey?:string;private selectionBarRendering=false;private selectionAggregateKeys:readonly GridSelectionAggregateName[]=[];private cellAnchor?:GridCell<T>;private activeCell?:GridCell<T>;private selectedCells=new Map<string,GridCell<T>>();private cellDrag?:{pointer:number;start:GridCell<T>;x:number;y:number;moved:boolean;accepted?:boolean};private suppressCellClick=false;private fillDrag?:{pointer:number;epoch:number;end?:GridCell<T>;direction?:'down'|'right'};private cellEpoch=0;private editDisabled=false;private rowPins=new Map<RowId,RowPin>();private pinConfig:ReturnType<typeof normalizePinnable<T>>;private initialPinsPending=false;private pinEvaluating=false;private effectiveRowPins=new Map<RowId,RowPin>();private columnLockMenu=false;private stickyMode=false;private effectiveSticky=new Set<Path<T>>();private rowReorderActive=false;private selectedRowsOnly=false;private rowClickMove=false;private rowDropGroup?:string;private rowClick?:RowGesture<T>;private layoutDrag?:LayoutDrag<T>;private layoutFocus?:{kind:'row';id:RowId;pin?:boolean};private expandedDetails=new Set<RowId>();private details=new Map<RowId,DetailSession<T>>();private detailFocus?:{id:RowId;origin:HTMLElement};private groupFocus?:string;private groupFocusAnchor=false;private initialLayout:GridLayout<T>;private pagerWidget?:ReturnType<typeof createDropDownList>;private dirtyIds=new Set<RowId>();private searchTerm='';private ownFilterKey:string|null=null;private searchInput?:HTMLInputElement;private searchDelay?:ReturnType<typeof debounce<[string]>>;private virtualOpts:NonNullable<Exclude<GridOptions<T>['virtual'],boolean>>;private isVirtual:boolean;private rowHeight:number;private rowHeights=new Map<RowId,number>();private effectivePins=new Map<Path<T>,ColumnPin>();private window?:WindowStore<T>;private groupWindow?:GroupedWindowStore<T>;private toolbarShowInactive=false;private toolbarItems?:readonly NormalizedToolbarItem<T>[];private toolbarColumnPopup?:Popup;private toolbarTasks=new Map<string,{epoch:number;controller:AbortController}>();private toolbarActions=new Map<number,{label:string;handler:()=>void|Promise<void>}>();private toolbarSequence=0;private localLines:Line<T>[]=[];private collapsed=new Set<string>();private allGroups:GroupResult<T>[]=[];private lastQueryKey='';private popups:Popup[]=[];private menuWidgets=new Map<Popup,{destroy:()=>void}[]>();private filterWidgets:{destroy:()=>void}[]=[];private cancels:(()=>void)[]=[];private raf=0;private events=new AbortController();private destroyed=false;private focusIndex=-1;private pendingIndex:number|null=null;private scrollIntent?:AbortController;private virtualKeyIntent?:VirtualKeyIntent<T>;private editor?:HTMLDialogElement;private editorCtl?:AbortController;private editing=false;private releasePushEdit?:()=>void;private mutationPending=false;private inline?:InlineSession<T>;private restoreEditFocus?:{id:RowId;field?:Path<T>};private draftDisabled=new Map<HTMLInputElement|HTMLButtonElement|HTMLSelectElement,boolean>();private ro:ResizeObserver;
 constructor(host:Host,options:GridOptions<T>){
 // Translate documented public selection modes before creating a source or mounting UI.
 const split=splitControlColumns<T>(options.columns);this.controlColumns=split.controls;const checkbox=this.hasControlColumn('selectable');
 const requested=options.selectable;
 let mode:unknown=requested??(checkbox?'multiple, row':undefined),aggregates=options.cellAggregates;
 if(requested!==undefined&&typeof requested==='object'){
  const config=plainRowOptions(requested,['mode','cellAggregates','dragToSelect','checkboxSelection','ignoreOverlapped']);
  if(config.checkboxSelection!==undefined&&(typeof config.checkboxSelection!=='boolean'||config.checkboxSelection!==checkbox))throw Error('checkboxSelection must agree with the unbound selectable column');
  mode=config.mode??(checkbox?'multiple, row':'row');
  if(config.dragToSelect!==undefined&&typeof config.dragToSelect!=='boolean')throw Error('Invalid Grid dragToSelect');
  if(config.dragToSelect===true&&!['multiple, cell','multiple, row','multiple'].includes(String(mode)))throw Error('Explicit drag selection requires a multiple mode');
  if(config.ignoreOverlapped!==undefined&&(typeof config.ignoreOverlapped!=='boolean'||config.ignoreOverlapped&&mode!=='multiple, cell'))throw Error('ignoreOverlapped requires multiple cell selection');this.ignoreOverlappedCells=config.ignoreOverlapped===true;
  if(config.checkboxSelection===true&&config.dragToSelect===true)throw Error('Checkbox-only selection does not enable row drag');
  this.checkboxOnly=config.checkboxSelection===true;this.cellDragEnabled=config.dragToSelect!==false;this.rowDragEnabled=mode==='multiple, row'&&config.dragToSelect!==false||mode==='multiple'&&config.dragToSelect===true;
  if(config.cellAggregates!==undefined){
   if(aggregates!==undefined)throw Error('Conflicting Grid cellAggregates options');
   aggregates=config.cellAggregates as GridSelectableOptions['cellAggregates'];
  }
 }
 let rowMode:false|'single'|'multiple'|undefined,cellMode=options.cellSelection;
 switch(mode){
  case undefined:case false:rowMode=mode;break;
  case true:case 'row':case 'single':rowMode='single';break;
  case 'multiple, row':case 'multiple':rowMode='multiple';break;
  case 'cell':case 'multiple, cell':
   if(cellMode!==undefined)throw Error('Conflicting Grid cell selection options');
   cellMode=mode==='cell'?'single':'multiple';rowMode=false;break;
  default:throw Error('Invalid Grid selectable mode');
 }
 this.nativeScopedCells=mode==='cell'||mode==='multiple, cell';this.nativeScopedRows=mode==='row'||mode==='multiple, row'||checkbox;this.nativeCellRange=mode==='multiple, cell';this.nativeRowRange=rowMode==='multiple'&&!checkbox&&(mode==='multiple, row'||this.rowDragEnabled);this.rowDragEnabled=this.nativeRowRange&&this.cellDragEnabled;
 if(rowMode&&cellMode)throw Error('Conflicting Grid row/cell selection options');if(checkbox&&rowMode!=='multiple')throw Error('Unbound selectable column requires multiple row selection');
 options={...options,selectable:rowMode,cellSelection:cellMode,cellAggregates:aggregates};
 const scrolling=options.scrollable;
 if(scrolling!==undefined&&typeof scrolling!=='boolean'){
  const cfg=plainRowOptions(scrolling,['virtual']);if(cfg.virtual!==undefined&&cfg.virtual!==true&&cfg.virtual!==false&&cfg.virtual!=='rows')throw Error('Grid scrollable only supports row virtualization');
  if(cfg.virtual!==undefined){const rows=cfg.virtual!==false;if(options.virtual!==undefined&&!!options.virtual!==rows)throw Error('Conflicting Grid virtual and scrollable.virtual');if(options.virtual===undefined)options={...options,virtual:rows}}
 }
 if(scrolling===false&&options.virtual)throw Error('Virtualization requires scrollable Grid');
 this.grouping=normalizeGrouping(options.groupable,options.groupPanel);this.csvConfig=snapshotGridCsvConfig(options.csv);this.toolbarItems=normalizeToolbar(options.toolbar);this.toolbarShowInactive=!!options.toolbar&&typeof options.toolbar==='object'&&Object.hasOwn(options.toolbar,'showInactiveTools')&&(options.toolbar as GridToolbarOptions<T>).showInactiveTools===true;
 if(this.toolbarItems?.some(item=>item.kind==='command'&&item.name==='search')){
  if(options.search===false)throw Error('Grid toolbar search conflicts with search:false');
  if(options.search===undefined)options={...options,search:true};
 }
 for(const fn of [options.columnLock,options.columnUnlock,options.columnStick,options.columnUnstick])if(fn!==undefined&&typeof fn!=='function')throw Error('Invalid Grid column lock event');
 this.excelConfig=snapshotGridReportConfig(options.excel);this.pdfConfig=snapshotGridReportConfig(options.pdf);
 for(const [name,canonical,legacy] of [['excelExport',options.excelExport,options.onExcelExport],['pdfExport',options.pdfExport,options.onPdfExport]] as const)if(canonical!==undefined&&typeof canonical!=='function'||legacy!==undefined&&typeof legacy!=='function'||canonical!==undefined&&legacy!==undefined)throw Error('Invalid or duplicate '+name);
 if(options.rowReorder!==undefined&&typeof options.rowReorder!=='function')throw Error('Invalid Grid rowReorder');
 if(options.rowReorderable!==undefined&&typeof options.rowReorderable!=='boolean')throw Error('Invalid Grid rowReorderable');
 if(typeof options.reorderable==='object'){
  const config=plainRowOptions(options.reorderable,['columns','rows']);if(config.columns!==undefined&&typeof config.columns!=='boolean')throw Error('Invalid Grid column reorder option');
  let rows:boolean|undefined;if(typeof config.rows==='object'){const row=plainRowOptions(config.rows,['clickMoveClick','dropGroup']);if(row.clickMoveClick!==undefined&&typeof row.clickMoveClick!=='boolean'||row.dropGroup!==undefined&&(typeof row.dropGroup!=='string'||!/^[a-zA-Z0-9_.:-]{1,64}$/.test(row.dropGroup)))throw Error('Invalid Grid row reorder option');rows=true;this.rowClickMove=row.clickMoveClick!==false;this.rowDropGroup=row.dropGroup as string|undefined}
  else {if(config.rows!==undefined&&typeof config.rows!=='boolean')throw Error('Invalid Grid row reorder option');rows=config.rows as boolean|undefined;this.rowClickMove=rows===true}
  if(rows!==undefined&&options.rowReorderable!==undefined&&rows!==options.rowReorderable)throw Error('Conflicting Grid row reorder options');
  this.selectedRowsOnly=rows===true;options={...options,reorderable:config.columns===true,rowReorderable:rows??options.rowReorderable};
 }else if(options.reorderable!==undefined&&typeof options.reorderable!=='boolean')throw Error('Invalid Grid reorderable');
 this.inputAppearance=snapshotInputAppearance(options.inputAppearance);this.choiceMessages=snapshotChoiceMessages(options.choiceMessages);this.dateMessages=snapshotDateMessages(options.dateMessages);if(options.size!==undefined&&!['small','medium','large'].includes(options.size))throw Error('Invalid Grid size');const width=normalizeGridWidth(options.width);this.noRecords=normalizeNoRecords<T>(options.noRecords);if(this.hasControlColumn('detail')&&typeof options.detailTemplate!=='function')throw Error('Detail control column requires detailTemplate');if(this.hasControlColumn('pinnable')&&(!options.pinnable||options.scrollable===false))throw Error('Pin control column requires pinnable and scrollable Grid');const flattened=flattenColumns<T>(split.fields),templateFields=flattened.leaves.map(c=>c.field);this.opts={...options,selectable:rowMode,rowTemplate:normalizeRowTemplate(options.rowTemplate,templateFields),altRowTemplate:normalizeRowTemplate(options.altRowTemplate,templateFields),pinnedRowTemplate:normalizeRowTemplate(options.pinnedRowTemplate,templateFields)};const rawEdit=options.editable;if(rawEdit!==undefined&&typeof rawEdit!=='boolean'&&typeof rawEdit!=='string'&&(!rawEdit||typeof rawEdit!=='object'||Array.isArray(rawEdit)))throw Error('Invalid editable options');const editConfig:GridEditOptions<T>=typeof rawEdit==='string'?{mode:rawEdit}:typeof rawEdit==='object'?{...rawEdit}:{};if(editConfig.mode!==undefined&&!['popup','inline','incell'].includes(editConfig.mode))throw Error('Invalid edit mode');for(const flag of ['readonly','update','destroy'] as const)if(editConfig[flag]!==undefined&&typeof editConfig[flag]!=='boolean')throw Error('Invalid editable '+flag);this.editConfig=editConfig;this.editDisabled=editConfig.readonly===true;const {confirmation,confirmDelete,cancelDelete}=editConfig;const safeDeleteText=(v:unknown)=>typeof v==='string'&&v.trim().length>0&&v.length<=1000&&!/[\x00-\x1f\x7f]/.test(v);if(confirmation!==undefined&&typeof confirmation!=='boolean'&&typeof confirmation!=='function'&&!safeDeleteText(confirmation)||confirmDelete!==undefined&&!safeDeleteText(confirmDelete)||cancelDelete!==undefined&&!safeDeleteText(cancelDelete))throw Error('Invalid delete confirmation');this.deleteConfirmation={confirmation,confirmDelete,cancelDelete};this.pinConfig=normalizePinnable(options.pinnable);if(this.hasControlColumn('pinnable')&&this.pinConfig.location==='both'&&(typeof options.pinnable!=='object'||options.pinnable.menu!==false))this.pinConfig.menu=true;this.initialPinsPending=this.pinConfig.initial.size>0;if(this.pinConfig.persist&&(options.cellSelection||options.rowReorderable))throw Error('Persistent row pins require row selection or no selection, without row reorder');this.copyDelimiter=normalizeCopyDelimiter(options.allowCopy);if(options.pasteMode!==undefined&&options.pasteMode!=='replace'&&options.pasteMode!=='insert')throw Error('Invalid paste mode');if(options.pasteCreate!==undefined&&typeof options.pasteCreate!=='function')throw Error('Invalid paste factory');this.pasteMode=options.pasteMode??'replace';if(this.pasteMode==='insert'&&!options.pasteCreate&&!(typeof options.editable==='object'&&options.editable.create))throw Error('Insert paste requires a row factory');for(const key of ['onBeforeGroupExpand','onBeforeGroupCollapse'] as const)if(options[key]!==undefined&&typeof options[key]!=='function')throw Error('Invalid '+key);this.aiConfig=normalizeGridAI<T>(options.ai);this.smartConfig=normalizeGridSmartBox<T>(options.smartBox,this.aiConfig);if(this.smartConfig?.search&&this.toolbarItems?.some(item=>item.kind==='command'&&item.name==='search'))throw Error('Grid toolbar search conflicts with SmartBox search');if(options.virtual&&(this.aiConfig||this.smartConfig?.ai))throw Error("AI query tools require a nonvirtual Grid");if(options.dataLayoutMode!==undefined&&options.dataLayoutMode!=='columns'&&options.dataLayoutMode!=='stacked')throw Error('Invalid dataLayoutMode');this.dataLayoutMode=options.dataLayoutMode??'columns';this.stackedTracks=normalizeStackedSettings(options.stackedLayoutSettings);if(this.dataLayoutMode==='stacked'&&(options.virtual||options.pinnable||options.rowReorderable||typeof options.resizable==='object'&&options.resizable.rows))throw Error('Stacked layout requires paged rows without row pin/reorder or manual row heights');if(options.mobile!==undefined&&options.mobile!==true&&options.mobile!==false&&options.mobile!=='phone')throw Error('Invalid Grid mobile');if(options.adaptiveMode!==undefined&&!['none','auto','always'].includes(options.adaptiveMode))throw Error('Invalid Grid adaptiveMode');this.adaptiveMode=options.adaptiveMode??(options.mobile==='phone'?'always':options.mobile===true?'auto':'none');for(const key of ['rowTemplate','altRowTemplate','pinnedRowTemplate'] as const)if(options[key]!==undefined&&typeof this.opts[key]!=='function')throw Error('Invalid Grid '+key);this.messages=validateGridMessages(options.messages);if(options.loaderType!==undefined&&options.loaderType!=='loadingPanel'&&options.loaderType!=='skeleton')throw Error('Invalid Grid loaderType');this.loaderType=options.loaderType??'loadingPanel';if(options.encodeTitles!==undefined&&typeof options.encodeTitles!=='boolean')throw Error('Invalid Grid encodeTitles');this.contextConfig=this.validateContextMenu(options.contextMenu)??(this.pinConfig.menu?{head:false,body:false}:undefined);if(options.autoBind!==undefined&&typeof options.autoBind!=='boolean')throw Error('Invalid autoBind');this.bindingDeferred=options.autoBind===false;this.groupAggregateDescriptors=Object.freeze(flattened.leaves.flatMap(c=>(c.aggregates??[]).map(aggregate=>({field:c.field,aggregate}))));
 if(this.groupAggregateDescriptors.length>256)throw Error('At most 256 group aggregate descriptors');
 this.groupFooterEnabled=this.grouping.footer||flattened.leaves.some(c=>c.groupFooterTemplate!==undefined);
 this.alignedGroupHeaders=flattened.leaves.some(c=>c.groupHeaderColumnTemplate!==undefined);
 this.groupHeaderTemplatesEnabled=this.alignedGroupHeaders||flattened.leaves.some(c=>c.groupHeaderTemplate!==undefined);
 if(this.alignedGroupHeaders&&(options.virtual||this.dataLayoutMode==='stacked'||this.grouping.stickyHeaders))throw Error('Column-aligned group headers require nonvirtual column layout without sticky group headers');
 this.stickyGroupsEnabled=this.grouping.stickyHeaders||this.grouping.stickyFooters;
 if(this.grouping.stickyFooters&&!this.groupFooterEnabled)throw Error('Sticky group footers require configured group footers or groupFooterTemplate');
 if(scrolling===false&&this.stickyGroupsEnabled)throw Error("Sticky groups require a fixed-height scrolling Grid");if(this.stickyGroupsEnabled&&(options.virtual||this.dataLayoutMode==='stacked'))throw Error('Sticky groups require conventional nonvirtual column layout');
 if(this.groupFooterEnabled&&(options.virtual||this.dataLayoutMode==='stacked'))throw Error('Group footers require a conventional nonvirtual column layout');
 const pagerConfig=typeof options.pageable==='object'?options.pageable:undefined;
 if(pagerConfig?.pageSize!==undefined&&(!Number.isSafeInteger(pagerConfig.pageSize)||pagerConfig.pageSize<1||pagerConfig.pageSize>10000))throw Error('Invalid pager pageSize');
 if(pagerConfig?.adaptiveMode!==undefined&&!['none','auto','always'].includes(pagerConfig.adaptiveMode))throw Error('Invalid pager adaptiveMode');
 const target=resolveHost(host);this.owned=!(options.dataSource instanceof DataSource);
 const ownedSource=this.owned?snapshotDataSourceOptions<T>(options.dataSource):undefined;
 const ownedConfig=ownedSource&&pagerConfig?.pageSize!==undefined?{...ownedSource,pageSize:ownedSource.pageSize??pagerConfig.pageSize}:ownedSource;
 if(ownedSource&&pagerConfig?.pageSize!==undefined&&ownedSource.pageSize===undefined&&ownedConfig?.groupedPageRead&&pagerConfig.pageSize>1000)throw Error('Invalid logical group pager pageSize');
 this._dataSource=options.dataSource instanceof DataSource?options.dataSource:DataSource.create<T>(ownedConfig!);
 let mounted:HTMLElement|undefined,observer:ResizeObserver|undefined,unsubscribe:(()=>void)|undefined;
 try{const probe=this.dataSource.subscribe(()=>{});probe();if(this.pinConfig.persist&&this.dataSource.remote){throw Error('Persistent row pins require a complete local source')}this.columnModel=flattened.leaves;if((this.groupFooterEnabled||this.stickyGroupsEnabled)&&this.dataSource.groupPaging){throw Error('Custom group footers or sticky groups are unavailable for logical group paging')}this.stickyMode=!!(options.columnStick||options.columnUnstick||this.columnModel.some(c=>c.sticky!==undefined||c.stickable!==undefined));if(this.stickyMode&&(options.dataLayoutMode==='stacked'||options.detailTemplate||options.rowTemplate||options.altRowTemplate||options.pinnedRowTemplate||[...flattened.bands.values()].some(path=>path.length)))throw Error('Sticky columns require ordinary flat column headers without row/detail templates');this.columnLockMenu=!!(options.columnLock||options.columnUnlock||this.columnModel.some(c=>c.locked!==undefined||c.lockable!==undefined));this.headerBands=flattened.bands;if(this.dataLayoutMode==='stacked'&&this.columnModel.some(c=>c.pinned))throw Error('Stacked layout does not support pinned columns');if(options.encodeTitles===false){const seen=new Set<number>();for(const c of this.columnModel){const format=headerFormatting(c.title);if(format){this.titleFormatting.set(c.field,format);c.title=format.textContent??c.title}for(const band of this.headerBands.get(c.field)??[]){if(seen.has(band.id))continue;seen.add(band.id);const formatted=headerFormatting(band.title);if(formatted){this.bandFormatting.set(band.id,formatted);band.title=formatted.textContent??band.title}}}}try{this.columnMenuConfig=normalizeColumnMenu(options.columnMenu,this.columnModel,this.adaptiveMode)}catch(error){throw error}if(options.columnResizeHandleWidth!==undefined&&(!Number.isSafeInteger(options.columnResizeHandleWidth)||options.columnResizeHandleWidth<2||options.columnResizeHandleWidth>32))throw RangeError('Invalid columnResizeHandleWidth');for(const c of this.columnModel){if(c.numericEditor){const probe=createNumericTextBox(el('div'),{...c.numericEditor,value:null});probe.destroy()}if(c.numericFilter){const probe=createNumericTextBox(el('div'),{...c.numericFilter,value:null,restrictDecimals:true,rejectRoundedInput:true,autoAdjust:false});probe.destroy()}
 // Reuse native widget semantic validation before UI binding, without a source/value.
 for(const config of [c.dateEditor,c.dateFilter])if(config){const probe=(c.type==='date'?createDatePicker:createDateTimePicker)(el('div'),config);probe.destroy()}}
if(!this.columnModel.length||!this.columnModel.some(c=>!c.hidden))throw new Error('At least one visible column is required');if(new Set(this.columnModel.map(c=>c.field)).size!==this.columnModel.length)throw new Error('Duplicate column field');this.initialLayout=this.getLayout();if(typeof options.pageable==='object'){const raw=options.pageable.pageSizes;const sizes=raw===true||raw===false||raw===undefined?[]:raw;if(!Array.isArray(sizes)||sizes.some(n=>n!=='all'&&(typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>10000))||new Set(sizes).size!==sizes.length||sizes.length>20)throw Error('Invalid page sizes');if(options.pageable.buttonCount!==undefined&&(!Number.isSafeInteger(options.pageable.buttonCount)||options.pageable.buttonCount<0||options.pageable.buttonCount>15))throw Error('Invalid pager button count');for(const name of ['numeric','previousNext','alwaysVisible','input','info','refresh','responsive'] as const)if(options.pageable[name]!==undefined&&typeof options.pageable[name]!=='boolean')throw Error('Invalid pager '+name);this.pagerMessages=validatePagerMessages(options.pageable.messages);}if(typeof options.search==='object'){const fields=options.search.fields??[];if(fields.some(f=>!this.columnModel.some(c=>c.field===f))||new Set(fields).size!==fields.length)throw Error('Unknown or duplicate search field');if(options.search.debounceMs!==undefined&&(!Number.isFinite(options.search.debounceMs)||options.search.debounceMs<0||options.search.debounceMs>10000))throw Error('Invalid search debounce');}if(typeof options.sortable==='object'&&options.sortable.mode&&!['single','multiple'].includes(options.sortable.mode))throw Error('Invalid sort mode');this.filterConfig=normalizeGridFilter(options.filterable,options.filterMode);this.filterMode=this.filterConfig.mode;if(this.filterMode==='row'&&this.columnModel.some(c=>c.filterable!==false&&!this.filterConfig.operators[c.type].some(([op])=>!unaryFilterOps.has(op))))throw Error('Row filter requires a value operator');this.baseFilter=this.dataSource.query.filter;this.isVirtual=!!options.virtual;if(this.isVirtual&&(options.pinnable||options.rowReorderable))throw Error('Row pin/reorder requires nonvirtual Grid');if(options.rowReorderable&&this.dataSource.remote)throw Error('Row reorder requires local data');if(options.detailTemplate&&(this.isVirtual||typeof options.detailTemplate!=='function'))throw Error('Detail rows require a nonvirtual Grid');if(options.cellSelection&&(!['single','multiple'].includes(options.cellSelection)||this.isVirtual&&!this.nativeScopedCells||options.selectable))throw Error('Cell selection requires native selectable mode in a virtual grid, without row selection');if(options.statusBarTemplate!==undefined&&typeof options.statusBarTemplate!=='function')throw Error('Invalid statusBarTemplate');
 if(options.cellAggregates!==undefined&&typeof options.cellAggregates!=='boolean'&&(!Array.isArray(options.cellAggregates)||!options.cellAggregates.length||new Set(options.cellAggregates).size!==options.cellAggregates.length||options.cellAggregates.some(n=>!selectionAggregateNames.includes(n))))throw Error('Invalid cellAggregates');
 if(options.cellAggregates!==false&&(options.cellAggregates||options.statusBarTemplate)){if(this.isVirtual&&!this.nativeScopedCells&&!this.nativeScopedRows||!options.cellSelection&&!options.selectable)throw Error('Selection aggregates require row or supported cell selection');this.selectionAggregateKeys=Array.isArray(options.cellAggregates)?[...options.cellAggregates]:selectionAggregateNames}
 if(this.isVirtual&&this.nativeScopedCells&&(options.allowFill||options.allowPaste))throw Error('Virtual cell selection is read-only');if(options.allowFill&&options.cellSelection!=='multiple')throw Error('Fill requires multiple cell selection');if(options.allowPaste&&!options.cellSelection)throw Error('Paste requires cell selection');if(this.copyDelimiter!==null&&!options.cellSelection&&!options.selectable)throw Error('Copy requires selection');if(this.isVirtual&&this.dataSource.remotePushEnabled){throw Error('Transport push requires nonvirtual Grid')}if(this.isVirtual&&(this.dataSource.clientReadLimit!==undefined||this.dataSource.transportMutationEnabled))throw Error('Complete remote collection or HTTP CRUD requires nonvirtual Grid');if(this.isVirtual&&this.dataSource.offlineStorageEnabled)throw Error('offlineStorage currently requires a nonvirtual Grid');if(this.isVirtual&&this.dataSource.groupPaging)throw Error('groupPaging currently requires a nonvirtual Grid');if(this.isVirtual&&this.dataSource.remoteBatchEnabled)throw Error('Remote batch editing requires a paged nonvirtual Grid');if(typeof options.editable==='object'&&options.editable.mode&&!['popup','inline','incell'].includes(options.editable.mode))throw Error('Invalid edit mode');if(this.isVirtual&&typeof options.editable==='object'&&options.editable.mode&&options.editable.mode!=='popup')throw Error('Inline/incell editors require a non-virtual Grid');if(this.isVirtual&&typeof options.resizable==='object'&&options.resizable.rows)throw Error('Manual row sizing requires a non-virtual Grid');if(typeof options.resizable==='object')for(const n of [options.resizable.minRowHeight,options.resizable.maxRowHeight,options.resizable.maxRowSizes])if(n!==undefined&&!Number.isFinite(n))throw Error('Invalid row resize option');this.virtualOpts=typeof options.virtual==='object'?options.virtual:{};this.rowHeight=clamp(options.rowHeight??(options.size?gridSizeRows[options.size]:38),28,80);this.snapshot=this.dataSource.snapshot;this.element=el('section','xv-grid');if(options.size)this.element.dataset.xvSize=options.size;if(width!==undefined){this.element.style.width=width;this.element.style.boxSizing='border-box'}if(this.dataLayoutMode==='stacked')this.element.dataset.xvLayout='stacked';if(this.isVirtual)this.element.classList.add('xv-fixed-virtual');this.element.setAttribute('aria-label','Bảng dữ liệu');this.element.style.setProperty('--xv-row-height',`${this.rowHeight}px`);target.append(mounted=this.element);this.toolbar=el('div','xv-toolbar');this.toolbar.setAttribute('role','group');this.toolbar.setAttribute('aria-label',this.messages.toolbarLabel??'Thanh công cụ bảng');this.scroll=el('div','xv-grid-scroll');this.scroll.tabIndex=0;if(scrolling===false){this.element.dataset.xvScrollFlow="true";this.scroll.style.height="auto"}else this.scroll.style.height=`${clamp(options.height??480,160,2400)}px`;this.table=el('table','xv-table');this.table.setAttribute('aria-label','Dữ liệu');if(options.cellSelection){this.table.setAttribute('role','grid');this.table.setAttribute('aria-multiselectable',String(options.cellSelection==='multiple'))}this.colgroup=el('colgroup');this.head=this.table.createTHead();this.body=this.table.createTBody();this.foot=this.table.createTFoot();this.table.prepend(this.colgroup);this.scroll.append(this.table);this.pagerElement=el('div','xv-pager');this.status=el('div','xv-grid-status');this.status.setAttribute('role','status');this.element.append(this.toolbar,this.scroll,this.pagerElement,this.status);if(this.selectionAggregateKeys.length){this.selectionBar=el('div','xv-selection-bar');this.selectionBar.setAttribute('role','status');this.selectionBar.setAttribute('aria-label','Tổng hợp vùng đã chọn');this.selectionBar.hidden=true;this.element.append(this.selectionBar)}if(this.contextConfig){const htmlTarget=(e:Event)=>{let node=e.target instanceof Element?e.target:null;while(node&&!(node instanceof HTMLElement))node=node.parentElement;return node instanceof HTMLElement?node:undefined};this.element.addEventListener('pointerdown',e=>{const target=htmlTarget(e);if(target&&this.ownEvent(e))this.startContextHold(e,target)},{signal:this.events.signal,passive:true});this.element.addEventListener('contextmenu',e=>{const target=htmlTarget(e);if(this.contextHold||this.contextHoldClick&&!this.contextHoldClick.signal.aborted||e instanceof PointerEvent&&e.pointerType==='touch'&&this.contextConfig?.touch!==false){e.preventDefault();e.stopPropagation();return}if(e.defaultPrevented||!this.ownEvent(e)||!target)return;if(this.openContextMenu(target,{x:e.clientX,y:e.clientY})){e.preventDefault();e.stopPropagation()}},{signal:this.events.signal});this.element.addEventListener('keydown',e=>{const target=htmlTarget(e);if(!e.defaultPrevented&&!e.isComposing&&this.ownEvent(e)&&(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey)&&target){if(this.openContextMenu(target)){e.preventDefault();e.stopPropagation()}}},{signal:this.events.signal})}for(const event of ['wheel','pointerdown'] as const)this.scroll.addEventListener(event,()=>this.cancelScrollIntent(),{signal:this.events.signal,passive:true});this.scroll.addEventListener('keydown',()=>this.cancelScrollIntent(false),{signal:this.events.signal,passive:true});document.addEventListener('focusin',e=>{if(this.virtualKeyIntent&&e.target!==this.scroll)this.cancelVirtualKeyIntent();if(this.groupFocusAnchor&&e.target!==this.scroll){this.groupFocusAnchor=false;this.groupFocus=undefined}},{signal:this.events.signal});this.scroll.addEventListener('scroll',()=>{if(this.virtualKeyIntent&&Math.abs(this.virtualKeyIntent.expectedY-this.scroll.scrollTop)>2)this.cancelVirtualKeyIntent();this.alignEmptyState();if(this.popups.some(p=>p.open&&p.isAdaptive))this.dismissContext(false,true);else this.closeMenus();if(this.isVirtual&&(!this.dataSource.remote||this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual()))this.schedule()},{signal:this.events.signal,passive:true});this.scroll.addEventListener('keydown',e=>{if(this.keyEvent(e)&&(!this.editIntent(this.opts.onKeyDown,{key:e.key,code:e.code,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,repeat:e.repeat,originalEvent:e})||e.defaultPrevented)){e.preventDefault();e.stopPropagation()}},{signal:this.events.signal,capture:true});this.scroll.addEventListener('keydown',e=>this.navigate(e),{signal:this.events.signal});this.scroll.addEventListener('pointerdown',e=>{this.suppressCellClick=false;this.beginRowRangeDrag(e);if(e.target instanceof Element&&e.target.closest('.xv-fill-handle'))return;if(!this.cellDragEnabled||e.pointerType!=='mouse'||e.button!==0||!this.cellEvent(e)||this.opts.cellSelection!=='multiple'||e.ctrlKey||e.metaKey||e.shiftKey)return;const cell=this.cellFromTarget(e.target);if(cell)this.cellDrag={pointer:e.pointerId,start:cell,x:e.clientX,y:e.clientY,moved:false}},{signal:this.events.signal});document.addEventListener('touchstart',e=>{if(this.touchSelection&&e.touches.length!==1)this.cancelTouchSelection()},{signal:this.events.signal,capture:true,passive:true});document.addEventListener('scroll',()=>{if(this.touchSelection)this.cancelTouchSelection()},{signal:this.events.signal,capture:true,passive:true});this.scroll.addEventListener('touchstart',e=>this.beginTouchSelection(e),{signal:this.events.signal,passive:true});document.addEventListener('touchmove',e=>this.moveTouchSelection(e),{signal:this.events.signal,passive:false});document.addEventListener('touchend',e=>this.endTouchSelection(e),{signal:this.events.signal,passive:false});document.addEventListener('touchcancel',()=>this.cancelTouchSelection(),{signal:this.events.signal});this.scroll.addEventListener('contextmenu',e=>{if(this.touchSelection)e.preventDefault()},{signal:this.events.signal});document.addEventListener('pointermove',e=>{if(this.layoutDrag?.pointer===e.pointerId){this.previewLayoutDrag(e);return}if(this.fillDrag?.pointer===e.pointerId){this.previewFill(e);return}if(this.rowRangeDrag?.pointer===e.pointerId){this.previewRowRangeDrag(e);return}const drag=this.cellDrag;if(!drag||drag.pointer!==e.pointerId||!(e.buttons&1))return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;const end=this.cellFromTarget(document.elementFromPoint(e.clientX,e.clientY));if(!end)return;try{drag.moved=true;this.suppressCellClick=true;drag.accepted=this.selectCellsCore([{start:drag.start,end}],false,'drag')||drag.accepted;e.preventDefault()}catch(error){this.report(error)}},{signal:this.events.signal});for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{if(this.layoutDrag?.pointer===(e as PointerEvent).pointerId){this.finishLayoutDrag(e as PointerEvent,type==='pointerup');return}if(this.rowRangeDrag?.pointer===(e as PointerEvent).pointerId){this.finishRowRangeDrag(e as PointerEvent,type==='pointerup');return}if(this.fillDrag?.pointer===(e as PointerEvent).pointerId){const drag=this.fillDrag;this.cancelFill();if(type==='pointerup'&&drag.end&&drag.direction&&drag.epoch===this.cellEpoch)void this.fillSelectionTo(drag.end,drag.direction).catch(error=>this.report(error));return}const drag=this.cellDrag;if(drag&&drag.pointer!==(e as PointerEvent).pointerId)return;this.cellDrag=undefined;if(drag?.moved&&drag.accepted&&this.activeCell){const cell=this.cellElement(this.activeCell);if(cell)this.focusNavigation(cell,'drag')}},{signal:this.events.signal});window.addEventListener('blur',()=>{this.cancelTouchSelection();this.cancelRowRangeDrag();if(this.rowClick||this.layoutDrag)this.cancelLayoutDrag()},{signal:this.events.signal});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.cancelTouchSelection();this.cancelRowRangeDrag();if(this.rowClick||this.layoutDrag)this.cancelLayoutDrag()}},{signal:this.events.signal});document.addEventListener('pointerdown',e=>this.beginArmedRowDrop(e),{signal:this.events.signal,capture:true});document.addEventListener('keydown',e=>this.armedRowKey(e),{signal:this.events.signal,capture:true});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.touchSelection){this.cancelTouchSelection();e.preventDefault();return}if(e.key==='Escape'&&this.rowRangeDrag){this.cancelRowRangeDrag();e.preventDefault();return}if(e.key==='Escape'&&(this.layoutDrag||this.rowClick)){this.cancelLayoutDrag();e.preventDefault();return}if(e.key==='Escape'&&this.fillDrag){this.cancelFill();e.preventDefault()}},{signal:this.events.signal});this.scroll.addEventListener('copy',e=>{if(this.copyDelimiter===null||!this.ownEvent(e)||this.bindingDeferred||this.bindingPaused||this.editing||e.target instanceof Element&&e.target.closest('input,button,textarea,select,a,[contenteditable]:not([contenteditable=false]),[role=combobox]')||!this.select().length)return;e.preventDefault();try{e.clipboardData?.setData('text/plain',this.selectionText(false,true))}catch(error){this.report(error)}},{signal:this.events.signal});this.scroll.addEventListener('paste',e=>{if(!this.opts.allowPaste||!this.cellEvent(e))return;e.preventDefault();const text=e.clipboardData?.getData('text/plain');if(text!==undefined)void this.pasteSelection(text).catch(error=>this.report(error))},{signal:this.events.signal});this.ro=observer=new ResizeObserver(()=>this.resizeViewport());this.ro.observe(this.scroll);if(this.stickyGroupsEnabled)this.stickyGroups=new StickyGroupLayout(this.element,this.scroll,this.head,this.body,this.foot,{headers:this.grouping.stickyHeaders,footers:this.grouping.stickyFooters},this.rowHeight,()=>{if(!this.status.textContent)this.status.textContent='Tạm tắt ghim nhóm: quá 4.096 nhóm trong trang.'});this.createSourceWindows();this.buildHeader();this.sub=unsubscribe=this.subscribeSource();if(this.rowDropGroup)rowDropGrids.set(this.element,this);void this.initialSourceRead();
 }catch(error){this.events.abort();unsubscribe?.();observer?.disconnect();this.window?.dispose();this.groupWindow?.dispose();this.stickyGroups?.dispose();this.searchDelay?.cancel();if(mounted){rowDropGrids.delete(mounted);mounted.remove()}if(this.owned)this.dataSource.dispose();throw error}
 }
 private createSourceWindows(){this.virtualUids?.clear();this.virtualUids=undefined;const source=this.dataSource,epoch=this.sourceEpoch,notify=()=>{if(!this.destroyed&&this.sourceEpoch===epoch&&this.dataSource===source)this.schedule()};this.window=undefined;this.groupWindow=undefined;if(this.isVirtual&&source.remote){this.window=new WindowStore(source,notify,this.virtualOpts);if(this.virtualOpts.groupedRead)this.groupWindow=new GroupedWindowStore(source,this.virtualOpts.groupedRead,notify,{...this.virtualOpts,maxRows:Math.min(this.virtualOpts.maxRows??500000,Math.floor(16000000/this.rowHeight))})}}
 private subscribeSource(){const source=this.dataSource,epoch=this.sourceEpoch;let initial=true;return source.subscribe(s=>{if(this.destroyed||epoch!==this.sourceEpoch||source!==this.dataSource)return;if(initial){initial=false;if(this.bindingDeferred){this.renderDeferred();return}}this.accept(s)})}
 private initialSourceRead(){if(this.bindingDeferred||!this.dataSource.remote||this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual())return undefined;return this.dataSource.fetch()}
 /** Replace the binding without mutating an external source, reusing the layout but not row identity state.
  * Resolves false if superseded, destroyed or the initial paged remote load fails. */
 async setDataSource(input:DataSource<T>|DataSourceOptions<T>|readonly T[],options:GridSourceOptions<T>={}):Promise<boolean>{
  if(this.destroyed||this.replacingSource||this.restoringState||this.queryEventActive||this.editEventActive)throw Error('Grid source change unavailable during active operation');
  if(!stateObject(options)||Object.keys(options).some(k=>!['autoBind','groupedRead'].includes(k))||options.autoBind!==undefined&&typeof options.autoBind!=='boolean'||options.groupedRead!==undefined&&typeof options.groupedRead!=='function')throw TypeError('Invalid Grid source options');
  if(input===this.dataSource)return true;
  if(this.editing||this.mutationPending||this.dataSource.hasChanges()||this.dataSource.getBatchState().phase!=='idle'||this.dataSource.transportMutationEnabled&&this.dataSource.getMutationState().phase!=='idle')throw Error('Save or cancel pending changes before replacing the data source');
  if(!(input instanceof DataSource)&&!Array.isArray(input)&&!stateObject(input))throw TypeError('Invalid Grid data source');
  const old=this.dataSource,oldOwned=this.owned,owned=!(input instanceof DataSource),source=DataSource.create(input);let subscribed=false;
  try{const probe=source.subscribe(()=>{});probe();subscribed=true;if(source.hasChanges()||source.getBatchState().phase!=='idle'||source.transportMutationEnabled&&source.getMutationState().phase!=='idle')throw Error('Incoming data source has pending changes');if((this.groupFooterEnabled||this.stickyGroupsEnabled)&&source.groupPaging)throw Error('Custom group footers or sticky groups are unavailable for logical group paging');if(this.opts.rowReorderable&&source.remote)throw Error('Row reorder requires local data');if(this.pinConfig.persist&&source.remote)throw Error('Persistent row pins require a complete local source');if(this.isVirtual&&source.remotePushEnabled)throw Error('Transport push requires nonvirtual Grid');if(this.isVirtual&&(source.clientReadLimit!==undefined||source.transportMutationEnabled))throw Error('Complete remote collection or HTTP CRUD requires nonvirtual Grid');if(this.isVirtual&&source.offlineStorageEnabled)throw Error('offlineStorage currently requires a nonvirtual Grid');if(this.isVirtual&&source.groupPaging)throw Error('groupPaging currently requires a nonvirtual Grid');if(this.isVirtual&&source.remoteBatchEnabled)throw Error('Remote batch editing requires a paged nonvirtual Grid');if(options.groupedRead&&(!this.isVirtual||!source.remote))throw Error('Grouped reader requires remote virtual Grid')}catch(error){if(owned&&subscribed)source.dispose();throw error}
  this.aiPanel?.close(false);this.stickyGroups?.clear();this.csvController?.abort();this.reportController?.abort();this.cancelToolbarTasks();this.replacingSource=true;this.sourceWait?.abort();const wait=new AbortController();this.sourceWait=wait;const epoch=++this.sourceEpoch,hadRows=this.selected.size>0,hadCells=this.selectedCells.size>0;let loading:Promise<DataSnapshot<T>>|undefined;
  try{this.cancelScrollIntent();this.bindingResumeIndex=undefined;this.remoteBoundKey=undefined;this.bindingEpoch++;this.cellEpoch++;this.sub();this.window?.dispose();this.groupWindow?.dispose();this.searchDelay?.cancel();this.closeMenus();this.cancelFill();this.cancelLayoutDrag();this.disposeDetails();this.releaseNoRecords();if(oldOwned)old.dispose();if(this.destroyed){if(owned)source.dispose();return false}
   this._dataSource=source;this.owned=owned;this.pagerAll=false;this.pagerSizeEpoch++;this.virtualOpts={...this.virtualOpts,groupedRead:options.groupedRead as GroupedRead<T>|undefined};
   this.failedInitialRestore=undefined;this.bindingDeferred=!(options.autoBind??this.opts.autoBind??true);this.bindingPaused=false;this.bindingPending=false;delete this.element.dataset.xvBindingDeferred;delete this.element.dataset.xvBindingPaused;this.toolbar.inert=false;this.head.inert=false;this.pagerElement.inert=false;
   this.selected.clear();this.selectedCells.clear();this.highlightedRows.clear();this.highlightedCells.clear();this.invalidateSelectionBar();this.activeCell=undefined;this.cellAnchor=undefined;this.cellDrag=undefined;this.suppressCellClick=false;this.rowPins.clear();this.initialPinsPending=false;this.effectiveRowPins.clear();this.rowHeights.clear();this.expandedDetails.clear();this.detailFocus=undefined;this.groupFocus=undefined;this.layoutFocus=undefined;this.restoreEditFocus=undefined;this.navigationKey=undefined;this.clearCurrent();this.focusIndex=-1;this.pendingIndex=null;this.dirtyIds.clear();this.collapsed.clear();this.allGroups=[];this.localLines=[];this.lastQueryKey='';this.baseFilter=source.query.filter;this.filterMap.clear();this.distinctSelections.clear();this.searchTerm='';this.ownFilterKey=null;if(this.searchInput)this.searchInput.value='';this.snapshot=source.snapshot;this.scroll.scrollTop=0;this.scroll.scrollLeft=0;
   this.clearRowTemplates();this.body.replaceChildren();this.foot.replaceChildren();this.status.textContent='';this.table.setAttribute('aria-rowcount','0');this.pagerWidget?.destroy();this.pagerWidget=undefined;this.pagerElement.replaceChildren();this.createSourceWindows();this.buildHeader();this.renderToolbar();this.sub=this.subscribeSource();
   if(hadRows)try{this.opts.onSelectionChange?.([])}catch(e){this.report(e)}if(hadCells)try{this.opts.onCellSelectionChange?.([])}catch(e){this.report(e)}if(!this.destroyed)loading=this.initialSourceRead();
  }finally{this.replacingSource=false}
  try{if(loading&&!wait.signal.aborted)await Promise.race([loading,new Promise<void>(resolve=>wait.signal.addEventListener('abort',()=>resolve(),{once:true}))]);return !this.destroyed&&!wait.signal.aborted&&this.sourceEpoch===epoch&&this.dataSource===source&&(!loading||source.snapshot.settled&&!source.snapshot.error)}finally{if(this.sourceWait===wait)this.sourceWait=undefined;wait.abort()}
 }
 /** Actual scroll container; remains stable for the lifetime of this grid. */
 get content():HTMLDivElement{return this.scroll}
 /** Actual native table footer for aggregate summaries, even when empty. */
 get footer():HTMLTableSectionElement{return this.foot}
 private nativePager?:GridPager<T>;private pagerDisposed=false;
 private pagerAll=false;private pagerSizeEpoch=0;private pagerMessages:GridPagerMessages={};
 private allPageConfigured():boolean{const cfg=this.opts.pageable;return typeof cfg==='object'&&Array.isArray(cfg.pageSizes)&&cfg.pageSizes.includes('all')}
 private allPageSource():boolean{return !this.isVirtual&&!this.dataSource.groupPaging&&!this.dataSource.query.group.length&&(!this.dataSource.remote||this.dataSource.clientReadLimit!==undefined)}
 private allPageAvailable():boolean{return this.allPageConfigured()&&this.allPageSource()&&!this.bindingPaused&&!this.bindingDeferred&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&!this.snapshot.offline&&this.snapshot.total<=allPageLimit}
 private async changePageSize(value:GridPageSize):Promise<DataSnapshot<T>>{
  const all=value==='all';if(all&&!this.allPageAvailable())throw Error('All page size requires a verified local or bounded complete remote result with at most '+allPageLimit+' records');
  const take=all?allPageLimit:value as number,source=this.dataSource,epoch=++this.pagerSizeEpoch;
  const result=await this.applyQuery({take,offset:0});
  if(!this.destroyed&&this.dataSource===source&&epoch===this.pagerSizeEpoch){if(this.snapshot.settled&&this.snapshot.query.take===take&&this.snapshot.query.offset===0)this.pagerAll=all&&this.allPageAvailable();this.renderPager()}
  return structuredClone(result)
 }

 /** A stable controller in paged mode; virtual and disabled paging have no page controller. */
 get pager():GridPager<T>|undefined{
  if(this.destroyed||this.pagerDisposed||this.opts.pageable===false||this.activeRemoteGroupedVirtual()||this.activeRemoteVirtual()||(this.isVirtual&&!this.dataSource.remote))return undefined;
  if(!this.nativePager){const grid=this;const permitted=()=>!grid.destroyed&&grid.pager!==undefined&&!grid.blockDraft()&&!grid.snapshot.loading&&grid.snapshot.settled;
   function page():number;
   function page(value:number):Promise<DataSnapshot<T>>;
   function page(value?:number){const {offset,take}=grid.snapshot.query;if(value===undefined)return Math.floor(offset/take)+1;if(!Number.isSafeInteger(value)||value<1)throw RangeError('Invalid page');if(!permitted())return Promise.resolve(structuredClone(grid.snapshot));const last=Math.max(1,Math.ceil(grid.snapshot.total/take));return grid.applyQuery({offset:(Math.min(value,last)-1)*take}).then(snapshot=>structuredClone(snapshot))}
   function pageSize():number;
   function pageSize(value:GridPageSize):Promise<DataSnapshot<T>>;
   function pageSize(value?:GridPageSize){if(value===undefined)return grid.snapshot.query.take;if(value!=='all'&&(typeof value!=='number'||!Number.isSafeInteger(value)||value<1||value>10000))throw RangeError('Invalid page size');if(value==='all'&&!grid.allPageAvailable())return Promise.reject(Error('All page size unavailable for this source or result'));if(!permitted())return Promise.resolve(structuredClone(grid.snapshot));return grid.changePageSize(value)}
   this.nativePager=Object.freeze({element:this.pagerElement,get dataSource(){return grid.dataSource},destroy:()=>{if(grid.destroyed||grid.pagerDisposed)return;grid.pagerDisposed=true;grid.pagerSizeEpoch++;grid.renderPager()},page,pageSize,totalPages:()=>Math.max(1,Math.ceil(grid.snapshot.total/grid.snapshot.query.take)),refresh:async()=>{if(permitted())await grid.refresh()}})
  }return this.nativePager
 }
 private visible(){const cols=this.columnModel.filter(c=>!c.hidden);return [...cols.filter(c=>c.pinned==='left'),...cols.filter(c=>!c.pinned),...cols.filter(c=>c.pinned==='right')]}
 private resizeOptions(){return typeof this.opts.resizable==='object'?this.opts.resizable:{}}
 private columnsResizable(){return this.dataLayoutMode!=='stacked'&&this.opts.resizable!==false&&this.resizeOptions().columns!==false}
 private rowsResizable(){return this.dataLayoutMode!=='stacked'&&!this.isVirtual&&this.resizeOptions().rows===true}
 private rowLimits(){const min=clamp(this.resizeOptions().minRowHeight??28,24,300),max=clamp(this.resizeOptions().maxRowHeight??320,min,1200);return {min,max}}
 private editEnabled(){return !!this.opts.editable&&!this.editDisabled}
 private canStageRemote(){if(this.initialRestorePending||this.bindingDeferred||this.bindingPaused||this.dataSource.remotePushEnabled&&this.snapshot.loading)return false;if(this.dataSource.transportMutationEnabled&&(!this.snapshot.settled||this.dataSource.getMutationState().phase!=='idle'))return false;if(!this.dataSource.online())return this.dataSource.canEditOffline();return !this.dataSource.hasOfflineChanges()&&(!this.dataSource.offlineStorageEnabled||this.snapshot.settled)&&(!this.dataSource.remoteBatchEnabled||(['idle','staged'].includes(this.dataSource.getBatchState().phase)&&this.snapshot.settled&&(!this.dataSource.autoSync||!this.dataSource.hasChanges())))}
 private editOptions(){return this.editConfig}
 private remoteWrite(kind:'create'|'update'|'destroy'):boolean{if(kind==='update'&&this.editConfig.update===false||kind==='destroy'&&this.editConfig.destroy===false)return false;const ds=this.dataSource;return !ds.remote||ds.remoteBatchEnabled||(ds.transportMutationEnabled?ds.hasTransportMutation(kind):kind==='destroy'?!!this.editOptions().remove:!!this.editOptions().save)}
 private editMode(){return this.editOptions().mode??'popup'}
 private blockDraft(){if(this.initialRestorePending||this.bindingDeferred||this.bindingPaused||this.queryEventActive||this.editEventActive)return true;if(this.inline){this.status.textContent='Lưu hoặc hủy bản ghi đang chỉnh sửa.';return true}return false}
 private disableChrome(disable:boolean){if(disable){for(const container of [this.toolbar,this.head,this.pagerElement])for(const control of container.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select')){if(!this.draftDisabled.has(control))this.draftDisabled.set(control,control.disabled);control.disabled=true}this.syncToolbarRecordTools()}else{for(const [control,wasDisabled] of this.draftDisabled)if(control.isConnected)control.disabled=wasDisabled;this.draftDisabled.clear()}}
 private activeRemoteVirtual(){return !!this.window&&!this.dataSource.query.group.length}
 private activeRemoteGroupedVirtual(){return !!this.groupWindow&&this.dataSource.query.group.length>0}
 private queryKey(q:Query<T>){return JSON.stringify({...q,offset:0})}
 private accept(s:DataSnapshot<T>){if(this.destroyed)return;this.cancelTouchSelection();this.cancelRowRangeDrag();this.rowRangeAnchor=undefined;if(this.initialRestorePending){/* Keep the last accepted query until initial restore commits or a newer shared query wins. */this.setLoading(s.loading);return}this.failedInitialRestore=undefined;if(this.rowClick||this.layoutDrag?.kind==='row')this.cancelLayoutDrag();this.stickyGroups?.clear();this.csvController?.abort();this.reportController?.abort();this.virtualUids?.clear();this.cancelScrollIntent();this.groupDrag=undefined;this.aiPanel?.invalidate();this.dismissContext(false,true);if(this.bindingDeferred){this.bindingDeferred=false;delete this.element.dataset.xvBindingDeferred;this.toolbar.inert=false;this.head.inert=false;this.pagerElement.inert=false}this.cellEpoch++;this.cellDrag=undefined;this.bindingEpoch++;this.bindingPending=!!(this.opts.onDataBinding||this.opts.onDataBound)&&s.settled&&!s.loading&&!s.error&&!this.activeRemoteVirtual()&&!this.activeRemoteGroupedVirtual();this.cancelFill();this.cancelLayoutDrag();if(this.popups.some(p=>p.open&&p.node.querySelector('.xv-distinct-panel')))this.closeMenus();if(this.opts.detailTemplate)this.disposeDetails();const former=this.snapshot.query;if(this.inline&&JSON.stringify(former)!==JSON.stringify(s.query)){this.finishInline(this.inline);this.status.textContent='Đã hủy bản nháp vì truy vấn nguồn dữ liệu thay đổi.'}if(JSON.stringify(former.filter)!==JSON.stringify(s.query.filter)&&JSON.stringify(s.query.filter)!==this.ownFilterKey){this.baseFilter=s.query.filter;this.filterMap.clear();this.distinctSelections.clear();this.searchTerm='';this.searchDelay?.cancel();if(this.searchInput)this.searchInput.value='';this.ownFilterKey=null;this.buildHeader()}
 if(this.opts.persistSelection===false&&JSON.stringify(former)!==JSON.stringify(s.query)&&this.selected.size){this.selected.clear();this.opts.onSelectionChange?.([])}
 if(this.opts.cellSelection&&JSON.stringify(former)!==JSON.stringify(s.query))this.clearCells();this.dirtyIds=new Set(this.dataSource.getDirtyIds());this.snapshot=s;if(this.pagerAll&&(s.query.take!==allPageLimit||s.query.offset!==0||!this.allPageSource()||!!s.error||!!s.offline||s.settled&&s.total>allPageLimit))this.pagerAll=false;if(this.dataSource.offlineStorageEnabled){const blocked=!!s.offline||this.dataSource.hasOfflineChanges()||this.bindingDeferred||this.bindingPaused;this.toolbar.inert=this.bindingDeferred||this.bindingPaused||!!s.offline&&!this.dataSource.offlineEdits;this.head.inert=blocked;this.pagerElement.inert=blocked;if(s.offline&&this.inline)this.status.textContent=this.dataSource.canEditOffline()?'Ngoại tuyến · thay đổi xếp hàng, chưa gửi':'Ngoại tuyến · chỉ đọc, chưa xác minh';}this.invalidateSelectionBar();if(s.settled&&!s.loading){if(s.query.group.length){this.rowPins.clear();this.initialPinsPending=false}else if(!s.error){
  const pinEpoch=this.bindingEpoch;for(const [id,side] of [...this.rowPins]){const row=this.rowPinRecord(id),allowed=!!row&&this.rowPinAllowed(row,side);if(pinEpoch!==this.bindingEpoch||this.destroyed)return;if(!allowed)this.rowPins.delete(id)}
  if(this.initialPinsPending){this.initialPinsPending=false;const initial=new Map<RowId,RowPin>();for(const [id,side] of this.pinConfig.initial){const row=this.rowPinRecord(id);if(!row||!this.rowPinAllowed(row,side)){initial.clear();this.report(Error('Initial row pin unavailable or denied'));break}if(pinEpoch!==this.bindingEpoch||this.destroyed)return;initial.set(id,side)}if(pinEpoch!==this.bindingEpoch||this.destroyed)return;this.rowPins=initial}
 }else this.rowPins.clear()}if(this.opts.detailTemplate&&s.settled&&!s.loading&&!s.error){const ids=new Set(s.data.map(r=>this.dataSource.id(r)));for(const id of this.expandedDetails)if(!ids.has(id)||this.dataSource.getDraft(id)?.kind==='delete'){this.expandedDetails.delete(id);this.disposeDetail(id)}}const key=this.queryKey(s.query);const shape=key!==this.lastQueryKey;if(shape){this.lastQueryKey=key;this.collapsed.clear();this.bindingResumeIndex=undefined;this.pendingIndex=null;this.scroll.scrollTop=0;this.window?.reset();this.groupWindow?.reset();this.syncHeader()}
 if(this.isVirtual&&!this.dataSource.remote){const all=queryLocal(this.dataSource.rows,{...s.query,offset:0,take:Number.MAX_SAFE_INTEGER},this.dataSource.accentFoldingFiltering);this.allGroups=all.groups??[];this.snapshot={...s,total:all.total,aggregates:all.aggregates};this.localLines=all.groups?this.flatten(all.groups):all.data.map(row=>({kind:'row',row}));}
 if(!this.inline){this.renderToolbar();this.renderPager()}else this.disableChrome(true);this.syncSelectionControls();this.schedule();if(s.error)this.opts.onError?.(s.error);}
 private schedule(){if(!this.raf&&!this.destroyed){this.raf=requestAnimationFrame(()=>{this.raf=0;this.renderRows();this.applyPinned();this.applyRowPins();this.stickyGroups?.rebuild();if(!this.destroyed&&!this.inline&&!this.isVirtual&&!this.bindingPaused&&!this.bindingDeferred&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&!this.snapshot.query.group.length&&!this.snapshot.groupPage&&this.body.querySelector(':scope > tr[data-row-key]'))this.flatPaintViewport={epoch:this.cellEpoch,width:this.scroll.clientWidth,height:this.scroll.clientHeight};else this.flatPaintViewport=undefined});if(this.isVirtual)this.syncSelectionControls()}}
 private validateContextMenu(value:GridOptions<T>['contextMenu']):GridContextMenuOptions<T>|undefined{
  if(value===undefined||value===false)return;if(value===true)return {groups:true};
  const data=(input:unknown,allowed:readonly string[])=>{
   if(!stateObject(input))throw Error('Invalid context menu object');const out:Record<string,unknown>=Object.create(null);
   for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key);if(typeof key!=='string'||!allowed.includes(key)||!d?.enumerable||!('value'in d))throw Error('Invalid context menu property');out[key]=d.value}return out
  };
  const result=data(value,['touch','head','body','groups','commands','copySelectionHeaders','open','close','select','activate','deactivate']) as unknown as GridContextMenuOptions<T>;
  if(result.touch!==undefined&&typeof result.touch!=='boolean')throw Error('Invalid touch context option');
  if(result.copySelectionHeaders!==undefined&&typeof result.copySelectionHeaders!=='boolean')throw Error('Invalid context copy header option');
  if(result.commands!==undefined){
   if(!stateObject(result.commands))throw Error('Invalid context menu registry');const keys=Reflect.ownKeys(result.commands);if(keys.length>100)throw Error('Too many named context commands');const commands:Record<string,GridContextCommandHandler<T>>=Object.create(null);
   for(const key of keys){const d=Object.getOwnPropertyDescriptor(result.commands,key);if(typeof key!=='string'||!/^[a-zA-Z][a-zA-Z0-9_.:-]{0,99}$/.test(key)||forbidden.has(key)||contextCommands.includes(key as GridContextCommand)||!d?.enumerable||!('value'in d)||typeof d.value!=='function')throw Error('Invalid named context command');commands[key]=d.value as GridContextCommandHandler<T>}result.commands=Object.freeze(commands)
  }
  for(const area of ['head','body','groups'] as const){
   const list=result[area];if(list===false||list===undefined||area==='groups'&&list===true)continue;
   const names=new Set<string>(),active=new Set<readonly unknown[]>();let count=0;
   const copy=(entries:unknown,depth:number):GridContextMenuItem<T>[]=>{
    if(!Array.isArray(entries)||!entries.length&&depth>0||entries.length>50||depth>4||active.has(entries)||Reflect.ownKeys(entries).length!==entries.length+1)throw Error('Invalid contextMenu items');
    const out:GridContextMenuItem<T>[]=[];active.add(entries);
    try{for(let i=0;i<entries.length;i++){
     const d=Object.getOwnPropertyDescriptor(entries,String(i));if(!d?.enumerable||!('value'in d)||++count>100)throw Error('Invalid contextMenu items');const item=d.value;
     if(typeof item==='string'){if(!contextCommands.includes(item as GridContextCommand))throw Error('Unknown context command');if(item!=='separator'&&names.has(item))throw Error('Duplicate context command');names.add(item);out.push(item as GridContextCommand);continue}
     const v=data(item,['name','text','action','items','command','icon','disabled']),{name,text,disabled,command}=v;
     if(typeof name!=='string'||!name.trim()||name.length>100||names.has(name)||contextCommands.includes(name as GridContextCommand)&&name!==command||typeof text!=='string'||!text.trim()||text.length>200||disabled!==undefined&&typeof disabled!=='boolean'&&typeof disabled!=='function')throw Error('Invalid custom context command');
     const itemIcon=v.icon===undefined?undefined:iconSnapshot(v.icon as InputAdornmentIcon),common={name,text,disabled:disabled as GridContextItemBase<T>['disabled'],...(itemIcon===undefined?{}:{icon:itemIcon})};
     names.add(name);
     if('items'in v){if('action'in v||'command'in v)throw Error('Submenu cannot execute a command');out.push({...common,items:copy(v.items,depth+1)})}
     else if('command'in v){if('action'in v||typeof command!=='string'||command==='separator'||!contextCommands.includes(command as GridContextCommand)&&!Object.hasOwn(result.commands??{},command))throw Error('Unknown or conflicting named context command');out.push({...common,command})}
     else{if(typeof v.action!=='function')throw Error('Invalid custom context command');out.push({...common,action:v.action as GridContextCustomItem<T>['action']})}
    }}finally{active.delete(entries)}return out
   };
   result[area]=copy(list,0);
  }
  for(const name of ['open','close','select','activate','deactivate'] as const)if(result[name]!==undefined&&typeof result[name]!=='function')throw Error('Invalid context menu callback');return result
 }
 private groupContextEnabled(){const groups=this.contextConfig?.groups;return groups===true||Array.isArray(groups)&&groups.length>0}
 private groupContextMoves(){const list=this.contextConfig?.groups;if(list===true)return true;if(!Array.isArray(list))return false;const find=(items:readonly GridContextMenuItem<T>[],command:GridContextCommand):boolean=>items.some(item=>item===command||typeof item==='object'&&!item.disabled&&(item.command===command||item.items!==undefined&&find(item.items,command)));return find(list,'moveGroupPrevious')&&find(list,'moveGroupNext')}
 private contextHold?:{id:number;target:HTMLElement;timer:ReturnType<typeof setTimeout>;ctl:AbortController;opened:boolean};
 private contextHoldClick?:AbortController;
 private cancelContextHold(){const hold=this.contextHold;if(!hold)return;this.contextHold=undefined;clearTimeout(hold.timer);hold.ctl.abort()}
 private suppressContextRelease(id:number,x:number,y:number){
  this.contextHoldClick?.abort();const ctl=new AbortController(),signal=ctl.signal;this.contextHoldClick=ctl;
  let timer:ReturnType<typeof setTimeout>;const done=()=>{clearTimeout(timer);ctl.abort();if(this.contextHoldClick===ctl)this.contextHoldClick=undefined},release=(e:PointerEvent)=>{if(e.pointerId===id){clearTimeout(timer);timer=setTimeout(done,700)}};timer=setTimeout(done,15000);signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  document.addEventListener('pointerdown',done,{signal,capture:true,once:true});document.addEventListener('pointerup',release,{signal,capture:true});document.addEventListener('pointercancel',release,{signal,capture:true});
  // A modal can retarget the release click to its backdrop, so match the exact
  // original contact within this gesture only, not a stale row DOM target.
  document.addEventListener('click',e=>{if(Math.abs(e.clientX-x)<=16&&Math.abs(e.clientY-y)<=16){e.preventDefault();e.stopImmediatePropagation();done()}},{signal,capture:true});
 }
 private startContextHold(e:PointerEvent,target:HTMLElement){
  if(e.pointerType!=='touch'||!e.isPrimary||e.button!==0||this.contextConfig?.touch===false||target.closest('button,input,select,textarea,a,[contenteditable]:not([contenteditable=false])')||this.contextSession)return;
  this.cancelContextHold();const context=this.contextTarget(target);if(!context||this.contextConfig?.[context.area]===false)return;
  const ctl=new AbortController(),signal=ctl.signal,x=e.clientX,y=e.clientY,id=e.pointerId,source=this.sourceEpoch,epoch=this.cellEpoch,key=fingerprint(this.dataSource.query),viewport=this.contextViewportKey();
  const hold={id,target:context.target,ctl,opened:false,timer:setTimeout(()=>{
   if(this.contextHold!==hold||source!==this.sourceEpoch||epoch!==this.cellEpoch||key!==fingerprint(this.dataSource.query)||viewport!==this.contextViewportKey()){this.cancelContextHold();return}
   const current=this.contextTarget(hold.target);if(!current||current.area!==context.area||current.id!==context.id||current.field!==context.field||current.target!==context.target){this.cancelContextHold();return}
   hold.opened=this.openContextMenu(hold.target,{x,y});if(hold.opened)this.suppressContextRelease(id,x,y);else this.cancelContextHold()
  },550)};this.contextHold=hold;
  const finish=(event:PointerEvent)=>{if(event.pointerId===id)this.cancelContextHold()};
  document.addEventListener('pointerdown',event=>{if(event.pointerId!==id)this.cancelContextHold()},{signal,capture:true});document.addEventListener('pointermove',event=>{if(event.pointerId===id&&!hold.opened&&Math.hypot(event.clientX-x,event.clientY-y)>12)this.cancelContextHold()},{signal,capture:true,passive:true});
  document.addEventListener('pointerup',finish,{signal,capture:true});document.addEventListener('pointercancel',finish,{signal,capture:true});document.addEventListener('scroll',()=>{if(!hold.opened)this.cancelContextHold()},{signal,capture:true,passive:true});window.addEventListener('blur',()=>this.cancelContextHold(),{signal});
 }
 private contextTarget(target:HTMLElement):GridContextTarget<T>|undefined{
  if(this.destroyed||!this.contextConfig||this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending||this.editEventActive||this.contextLifecycle||!this.isVirtual&&(!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)||!target.isConnected||target.closest('.xv-grid')!==this.element||target.closest('input,textarea,select,a,[contenteditable]:not([contenteditable=false]),.xv-resizer,.xv-row-resizer,.xv-column-drag,.xv-row-drag'))return;
  const chip=target.closest<HTMLElement>('.xv-group-chip[data-group-field]');
  if(chip&&this.toolbar.contains(chip)&&this.groupPanelEnabled()&&this.groupContextEnabled()){
   const query=this.dataSource.query,owned=this.contextGroupChips.get(chip),field=chip.dataset.groupField as Path<T>,index=query.group.findIndex(g=>g.field===field);
   if(index>=0&&owned?.field===field&&owned.index===index&&chip.parentElement?.classList.contains('xv-group-panel'))return {area:'groups',field,id:null,row:null,target:chip,group:{index,descriptor:structuredClone(query.group[index])}};return
  }
  if(target.closest('table')!==this.table)return;
  const head=target.closest<HTMLTableCellElement>('th[data-field]');if(head?.classList.contains('xv-th')&&this.head.contains(head)){const field=head.dataset.field as Path<T>;if(this.visible().some(c=>c.field===field))return {area:'head',field,id:null,row:null,target:head};return}
  if(target.closest('button'))return;const tr=target.closest<HTMLTableRowElement>('tr[data-row-key]');if(!tr||tr.parentElement!==this.body||tr.dataset.xvPendingDelete)return;
  const td=target.closest<HTMLTableCellElement>('td[data-field]');if(td&&td.parentElement!==tr)return;const bound=this.boundRows.get(tr),id=bound?.id;if(!bound||bound.epoch!==this.bindingEpoch||id===undefined||tr.dataset.rowKey!==JSON.stringify([typeof id,id]))return;const row=this.dataSource.getDraft(id)?.row??this.dataItem(id);if(!row)return;
  return {area:'body',field:td?.dataset.field as Path<T>??null,id,row:structuredClone(row),target:td??tr}
 }
 private cloneContext<E extends GridContextTarget<T>>(context:E):E{return {...context,row:context.row===null?null:structuredClone(context.row),...(context.group?{group:structuredClone(context.group)}:{}),...(context.menuPath?{menuPath:[...context.menuPath]}:{})}}
 private contextIntent<E extends GridContextTarget<T>>(callback:((e:E&{preventDefault:()=>void})=>boolean|void)|undefined,context:E):boolean{
  if(!callback)return true;let veto=false;const prior=this.contextLifecycle;this.contextLifecycle=true;try{const result:unknown=callback({...this.cloneContext(context),preventDefault:()=>{veto=true}});if(result===false)veto=true;if(result&&typeof (result as PromiseLike<unknown>).then==='function'){void Promise.resolve(result).catch(()=>{});throw Error('Context menu callback must return synchronously')}return !veto&&!this.destroyed}catch(error){this.report(error);return false}finally{this.contextLifecycle=prior}
 }
 private contextNotice(callback:((context:GridContextTarget<T>)=>void)|undefined,context:GridContextTarget<T>){if(!callback)return;const prior=this.contextLifecycle;this.contextLifecycle=true;try{const result:unknown=callback(this.cloneContext(context));if(result&&typeof (result as PromiseLike<unknown>).then==='function')void Promise.resolve(result).catch(e=>{if(!this.destroyed)this.report(e)})}catch(error){if(!this.destroyed)this.report(error)}finally{this.contextLifecycle=prior}}
 private contextForPanel(session:ContextSession<T>,panel:ContextPanel):GridContextTarget<T>{return panel.path.length?{...session.context,menuPath:panel.path}:session.context}
 private contextCurrent(session:ContextSession<T>,active=true):boolean{
  if(this.destroyed||active&&this.contextSession!==session||session.epoch!==this.cellEpoch||session.source!==this.sourceEpoch||session.query!==fingerprint(this.dataSource.query)||!session.context.target.isConnected)return false;
  const now=this.contextTarget(session.context.target),c=session.context;return !!now&&now.area===c.area&&now.field===c.field&&now.id===c.id&&now.target===c.target&&(c.area!=='groups'||now.group?.index===c.group?.index)
 }
 private contextVisibility(session:ContextSession<T>){let first=0;for(let i=1;i<session.panels.length;i++)if(session.panels[i].drill)first=i;for(const [i,p]of session.panels.entries())p.menu.hidden=i<first}
 private closeContextPanels(session:ContextSession<T>,from:number,restore:boolean,force=false):boolean{
  if(this.contextSession!==session)return false;const closing=session.panels.slice(from);if(!closing.length)return true;
  if(!force)for(const panel of [...closing].reverse()){if(!this.contextIntent(this.contextConfig?.close,this.contextForPanel(session,panel)))return false;if(this.contextSession!==session)return false}
  session.panels.splice(from);if(from===0){this.contextSession=undefined;session.ctl.abort();session.anchorButton?.setAttribute('aria-expanded','false');session.anchorButton?.removeAttribute('aria-controls')}
  for(const panel of [...closing].reverse()){panel.trigger?.setAttribute('aria-expanded','false');panel.trigger?.removeAttribute('aria-controls');panel.ctl.abort();panel.menu.remove()}if(from===0&&session.sheet){if(session.sheet.open)session.sheet.close();session.sheet.remove()}
  this.contextVisibility(session);const focus=from===0?session.focus:closing[0].trigger;
  if(restore&&focus?.isConnected)focus.focus({preventScroll:true});
  for(const panel of [...closing].reverse())this.contextNotice(this.contextConfig?.deactivate,this.contextForPanel(session,panel));
  return true
 }
 private dismissContext(restore:boolean,force=false):boolean{const session=this.contextSession;return !session||this.closeContextPanels(session,0,restore,force)}
 closeContextMenu():boolean{return !this.contextLifecycle&&this.dismissContext(true)}
 private contextAction(name:GridContextCommand,context:GridContextTarget<T>):{text:string;icon?:string;run:()=>unknown;disabled:boolean;current?:()=>boolean}|undefined{
  const field=context.field,c=this.columnModel.find(item=>item.field===field),id=context.id;const sort=!!c&&this.opts.sortable!==false&&c.sortable!==false;const edit=this.editEnabled()&&this.canStageRemote()&&!this.editing;const localOrBatch=!this.dataSource.remote||this.dataSource.remoteBatchEnabled;const loaded=id!==null&&(this.snapshot.data.some(row=>this.dataSource.id(row)===id)||this.pinConfig.persist&&this.rowPins.has(id)&&!!this.rowPinRecord(id));
  if(context.area==='groups'){
   if(name!=='moveGroupPrevious'&&name!=='moveGroupNext')return;
   const index=context.group?.index??-1,delta=name==='moveGroupPrevious'?-1:1,groups=this.dataSource.query.group;
   return {text:delta<0?'Đưa nhóm lên trước':'Đưa nhóm ra sau',icon:delta<0?'left':'right',disabled:index<0||index+delta<0||index+delta>=groups.length||this.blockDraft()||!this.dataSource.online()||this.dataSource.hasOfflineChanges(),run:()=>{const next=this.dataSource.query.group,at=next.findIndex(g=>g.field===field),to=at+delta;if(at<0||to<0||to>=next.length)return;[next[at],next[to]]=[next[to],next[at]];return this.moveContextGroup(next,context)}}
  }
  switch(name){
   case 'moveGroupPrevious':case 'moveGroupNext':return undefined;
   case 'sortAsc':case 'sortDesc':return c?{text:name==='sortAsc'?'Sắp xếp tăng':'Sắp xếp giảm',icon:name,disabled:!sort,run:()=>this.sortColumn(c.field,name==='sortAsc'?'asc':'desc')}:undefined;
   case 'clearSort':return c?{text:'Bỏ sắp xếp',disabled:!sort||!this.snapshot.query.sort.some(x=>x.field===field)||typeof this.opts.sortable==='object'&&this.opts.sortable.allowUnsort===false,run:()=>this.sortColumn(c.field,null)}:undefined;
   case 'columnMenu':return c&&this.menuEnabled(c)?{text:'Tùy chọn cột',icon:'more',disabled:false,run:()=>{const th=[...this.head.querySelectorAll<HTMLTableCellElement>('th.xv-th[data-field]')].find(x=>x.dataset.field===field);th?.querySelector<HTMLButtonElement>('[data-xv-column-menu]')?.click()}}:undefined;
   case 'autoFit':return c?{text:'Tự vừa độ rộng',disabled:!this.columnsResizable()||c.resizable===false,run:()=>this.autoFit(c.field)}:undefined;
   case 'create':return {text:this.messages.commands?.create??'Thêm bản ghi',icon:'plus',disabled:!edit||this.dataSource.remote&&((!this.editOptions().create&&!this.dataSource.generatedIdentityCreate)||!this.remoteWrite('create')),run:()=>this.addRow()};
   case 'edit':return id!==null?{text:this.messages.commands?.edit??'Sửa bản ghi',icon:'edit',disabled:!edit||!loaded||!this.remoteWrite('update')||this.editMode()==='incell'&&(!c||c.editable===false||c.field===this.dataSource.idField),run:()=>this.editMode()==='incell'?this.editCell(id,c!.field):this.editRow(id)}:undefined;
   case 'destroy':return id!==null?{text:this.messages.commands?.destroy??'Xóa bản ghi',icon:'trash',disabled:!edit||!loaded||!this.remoteWrite('destroy'),run:()=>this.removeRow(id)}:undefined;
   case 'select':return id!==null?{text:this.messages.commands?.select??'Chọn',disabled:!this.opts.selectable&&(!this.opts.cellSelection||!c||!!this.snapshot.query.group.length),run:()=>this.opts.cellSelection&&c?this.pickCell({id,field:c.field},false,false,'pointer'):this.selectRow(id,this.opts.selectable==='multiple','pointer')}:undefined;
   case 'copySelection':case 'copySelectionNoHeaders':case 'copySelectionWithHeaders':{
    const headers=name==='copySelectionWithHeaders'||name==='copySelection'&&this.contextConfig?.copySelectionHeaders===true;
    const nodes=this.select(),selection=fingerprint([this.getSelection(),this.getSelectedCells()]);
    const current=()=>{const actual=this.select();return this.copyDelimiter!==null&&!!nodes.length&&actual.length===nodes.length&&actual.every((node,i)=>node===nodes[i])&&fingerprint([this.getSelection(),this.getSelectedCells()])===selection};
    return {text:name==='copySelectionNoHeaders'?'Sao chép không tiêu đề':headers?'Sao chép cả tiêu đề':'Sao chép vùng chọn',disabled:!current(),current,run:()=>this.copySelectionToClipboard(headers)}
   }
   case 'pinRowTop':case 'pinRowBottom':case 'unpinRow':{
    if(id===null||context.area!=='body'||!this.opts.pinnable)return;
    const side=name==='pinRowTop'?'top':name==='pinRowBottom'?'bottom':undefined;
    const current=()=>{try{this.rowPinGuard();const row=this.rowPinRecord(id);return !!row&&(side===undefined?this.rowPins.has(id):!!this.dataSource.uidFor(id)&&!this.expandedDetails.has(id)&&this.rowPins.get(id)!==side&&(this.rowPins.has(id)||this.rowPins.size<20)&&this.rowPinAllowed(row,side));}catch{return false}};
    return {text:side==='top'?'Ghim lên trên':side==='bottom'?'Ghim xuống dưới':'Bỏ ghim',icon:side==='top'?'pinTop':side==='bottom'?'pinBottom':'pin',disabled:!current(),current,run:()=>{this.layoutFocus={kind:'row',id,pin:true};if(side)this.pinRows([id],side);else this.unpinRows([id])}};
   }
   case 'reorderRow':{if(id===null)return;const capture=this.captureRowGesture(id),current=()=>!!capture&&this.rowGestureCurrent(capture);return {text:'Đổi vị trí hàng',icon:'grip',disabled:!current(),current,run:()=>{if(capture)this.armRowClick({...capture,localOnly:true},true)}}}
   case 'exportExcel':case 'exportPDF':{
    const provider=this.reportProvider,current=()=>!!provider&&provider===this.reportProvider&&!this.reportController&&!this.csvController&&!this.exportEventActive&&!this.destroyed&&!this.bindingDeferred&&!this.bindingPaused&&!this.editing&&!this.mutationPending&&!this.dataSource.hasOfflineChanges()&&!(this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges());
    return {text:name==='exportExcel'?'Xuất Excel':'Xuất PDF',icon:'file',disabled:!current(),current,run:()=>name==='exportExcel'?this.saveAsExcel():this.saveAsPDF()}
   }
   case 'highlight':return id!==null?{text:'Đánh dấu',disabled:false,run:()=>this.highlight(context.target)}:undefined;
   case 'clearHighlight':return {text:'Bỏ đánh dấu',disabled:!this.highlightedCells.size&&!this.highlightedRows.size,run:()=>this.clearHighlight()};
   case 'exportCSV':return {text:'Xuất CSV',disabled:this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges(),run:()=>this.saveAsCSV()};
   default:return undefined;
  }
 }
 private moveContextGroup(groups:Group<T>[],context:GridContextTarget<T>){
  const source=this.dataSource,expected=fingerprint({...source.query,group:groups,offset:0}),focused=context.target.contains(document.activeElement),ctl=new AbortController(),cancel=()=>ctl.abort();
  if(focused){document.addEventListener('pointerdown',cancel,{signal:ctl.signal,capture:true,once:true});document.addEventListener('keydown',cancel,{signal:ctl.signal,capture:true,once:true});document.addEventListener('focusin',cancel,{signal:ctl.signal,capture:true,once:true});this.events.signal.addEventListener('abort',cancel,{once:true})}
  return this.applyQuery({group:groups}).then(result=>{
   if(focused&&!ctl.signal.aborted&&!this.destroyed&&source===this.dataSource&&result.settled&&!result.error&&fingerprint(source.query)===expected&&fingerprint(result.query)===expected&&(document.activeElement===document.body||context.target.contains(document.activeElement))){
    const chip=[...this.toolbar.querySelectorAll<HTMLElement>('.xv-group-chip[data-group-field]')].find(node=>this.contextGroupChips.get(node)?.field===context.field);
    chip?.querySelector<HTMLElement>('.xv-group-context')?.focus({preventScroll:true})
   }return result
  }).finally(()=>{this.events.signal.removeEventListener('abort',cancel);ctl.abort()})
 }
 /** Convert local fixed CSS coordinates to the actual viewport. Translated
  * positive scale is supported, rotated/sheared containers fail closed. */
 private positionContextPanel(panel:ContextPanel,preferred:{x:number;y:number},anchor?:HTMLElement,rtl=false,drillAlready=false):boolean{
  const menu=panel.menu,v=window.visualViewport,left=v?.offsetLeft??0,top=v?.offsetTop??0,width=v?.width??window.innerWidth,height=v?.height??window.innerHeight;
  menu.style.left='0px';menu.style.top='0px';const origin=menu.getBoundingClientRect();menu.style.left='64px';const rx=menu.getBoundingClientRect();menu.style.left='0px';menu.style.top='64px';const ry=menu.getBoundingClientRect();menu.style.top='0px';
  const sx=(rx.left-origin.left)/64,sy=(ry.top-origin.top)/64;if(sx<=.01||sy<=.01||!Number.isFinite(sx)||!Number.isFinite(sy)||Math.abs(rx.top-origin.top)>.1||Math.abs(ry.left-origin.left)>.1)return false;
  menu.style.minWidth=Math.min(178,Math.max(1,(width-16)/sx))+'px';menu.style.maxWidth=Math.max(1,(width-16)/sx)+'px';menu.style.maxHeight=Math.max(1,(height-16)/sy)+'px';
  const box=menu.getBoundingClientRect();let x=preferred.x,y=preferred.y;
  if(anchor){const r=anchor.getBoundingClientRect(),parent=anchor.closest<HTMLElement>('[role=menu]')!.getBoundingClientRect(),east=parent.right+4,west=parent.left-box.width-4,fitEast=east+box.width<=left+width-8,fitWest=west>=left+8;
   panel.drill=drillAlready||width<=600||!fitEast&&!fitWest;
   if(panel.drill){x=parent.left;y=parent.top}else{x=rtl?fitWest?west:east:fitEast?east:west;y=r.top}
  }
  const destX=clamp(x,left+8,Math.max(left+8,left+width-box.width-8)),destY=clamp(y,top+8,Math.max(top+8,top+height-box.height-8));menu.style.left=(destX-origin.left)/sx+'px';menu.style.top=(destY-origin.top)/sy+'px';return true
 }
 private focusContextItem(panel:ContextPanel,which?:HTMLButtonElement){const item=which??panel.menu.querySelector<HTMLButtonElement>('button:not(:disabled)');(item??panel.menu).focus({preventScroll:true});if(item&&this.contextSession?.sheet){item.scrollIntoView({block:'nearest'});return}if(item){const m=panel.menu,top=item.offsetTop,bottom=top+item.offsetHeight;if(top<m.scrollTop)m.scrollTop=top;else if(bottom>m.scrollTop+m.clientHeight)m.scrollTop=bottom-m.clientHeight}}
 private buildContextPanel(session:ContextSession<T>,entries:readonly GridContextMenuItem<T>[],path:readonly string[],explicit:boolean,trigger?:HTMLButtonElement):ContextPanel{
  const menu=el('div','xv-popup '+(trigger?'xv-context-submenu':'xv-context-menu'));menu.id=uid('xv-context');menu.setAttribute('role','menu');menu.setAttribute('aria-label',trigger?.textContent?.trim()|| (session.context.area==='head'?'Tùy chọn cột':session.context.area==='groups'?'Tùy chọn nhóm':'Tùy chọn bản ghi'));menu.tabIndex=-1;menu.style.zIndex=String(5100+path.length);
  const panel:ContextPanel={menu,path,trigger,drill:false,ctl:new AbortController()},opts=this.contextConfig!,context=this.contextForPanel(session,panel);
  const add=(name:string,text:string,disabled:boolean,run:()=>unknown,ico?:string,children?:readonly GridContextMenuItem<T>[],customIcon?:InputAdornmentIcon,current?:()=>boolean,command?:string)=>{
   const b=button(text,()=>{if(disabled||session.invoking||!this.contextCurrent(session)||!menu.isConnected||menu.hidden)return;session.invoking=true;
    try{if(current&&(!current()||!this.contextCurrent(session))){this.dismissContext(false,true);return}if(children){this.openContextBranch(session,panel,b,name,children);return}
     if(!this.contextIntent(opts.select,{...context,name,...(command===undefined?{}:{command})})||!this.contextCurrent(session))return;if(current&&(!current()||!this.contextCurrent(session))){this.dismissContext(false,true);return}if(!this.dismissContext(true))return;
     if(!this.contextCurrent(session,false)||current&&(!current()||!this.contextCurrent(session,false)))return;const result=run();if(result&&typeof (result as PromiseLike<unknown>).then==='function')void Promise.resolve(result).catch(e=>{if(!this.destroyed)this.report(e)})
    }catch(e){if(!this.destroyed)this.report(e)}finally{session.invoking=false}
   },'xv-menu-action xv-context-action');b.dataset.command=name;b.setAttribute('role','menuitem');b.setAttribute('aria-disabled',String(disabled));b.disabled=disabled;b.tabIndex=-1;if(customIcon!==undefined)b.prepend(drawAdornmentIcon(customIcon));else if(ico)b.prepend(icon(ico));if(command!==undefined)b.dataset.xvContextCommand=command;if(children){b.dataset.xvContextBranch='';b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');b.append(icon(session.rtl?'left':'right'));b.lastElementChild?.classList.add('xv-context-arrow')}menu.append(b)
  };
  for(const item of entries){if(item==='separator'){if(menu.lastElementChild&&menu.lastElementChild.getAttribute('role')!=='separator'){const hr=el('div','xv-context-separator');hr.setAttribute('role','separator');menu.append(hr)}continue}
   if(typeof item==='string'){const action=this.contextAction(item,context);if(!action||!explicit&&action.disabled)continue;add(item,action.text,action.disabled,action.run,action.icon,undefined,undefined,action.current)}
   else{const isDisabled=()=>{const value:unknown=typeof item.disabled==='function'?item.disabled(this.cloneContext(context)):item.disabled??false;if(value&&typeof (value as PromiseLike<unknown>).then==='function')void Promise.resolve(value).catch(()=>{});if(typeof value!=='boolean')throw Error('Context menu disabled callback must return a boolean synchronously');return value};const disabled=isDisabled();
    if(item.items!==undefined)add(item.name,item.text,disabled,()=>{},undefined,item.items,item.icon);
    else if(item.command!==undefined){
     if(contextCommands.includes(item.command as GridContextCommand)){const action=this.contextAction(item.command as GridContextCommand,context);if(action)add(item.name,item.text,disabled||action.disabled,action.run,action.icon,undefined,item.icon,()=>!isDisabled()&&(!action.current||action.current()),item.command)}
     else {const handler=opts.commands![item.command];add(item.name,item.text,disabled,()=>handler.call(this,this.cloneContext(context)),undefined,undefined,item.icon,()=>!isDisabled(),item.command)}
    }else add(item.name,item.text,disabled,()=>item.action(this.cloneContext(context)),undefined,undefined,item.icon)
   }
  }
  if(menu.lastElementChild?.getAttribute('role')==='separator')menu.lastElementChild.remove();
  const signal=panel.ctl.signal,buttons=()=>[...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  menu.addEventListener('keydown',e=>{if(e.isComposing||this.contextSession!==session||menu.hidden)return;const items=buttons(),active=document.activeElement as HTMLButtonElement,i=items.indexOf(active),forward=session.rtl?'ArrowLeft':'ArrowRight',back=session.rtl?'ArrowRight':'ArrowLeft';
   if(e.key==='Escape'||e.key===back&&panel.trigger){e.preventDefault();e.stopPropagation();this.closeContextPanels(session,session.panels.indexOf(panel),true)}
   else if(e.key===forward&&active?.dataset.xvContextBranch!==undefined){e.preventDefault();e.stopPropagation();active.click()}
   else if(e.key==='Tab'&&!session.sheet){this.dismissContext(true,true)}
   else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&items.length){e.preventDefault();e.stopPropagation();const idx=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:(i<0?items.length-1:(i+items.length-1)%items.length);this.focusContextItem(panel,items[idx])}
  },{signal});return panel
 }
 private openContextBranch(session:ContextSession<T>,parent:ContextPanel,trigger:HTMLButtonElement,name:string,entries:readonly GridContextMenuItem<T>[]){
  const from=session.panels.indexOf(parent)+1;if(from<1)return;
  const existing=session.panels[from];if(existing?.trigger===trigger){this.focusContextItem(existing);return}
  if(existing&&!this.closeContextPanels(session,from,false))return;
  const panel=this.buildContextPanel(session,entries,[...parent.path,name],true,trigger),context=this.contextForPanel(session,panel);
  if(!panel.menu.querySelector('button')||!this.contextCurrent(session)||!this.contextIntent(this.contextConfig?.open,context)||!this.contextCurrent(session)){panel.ctl.abort();return}
  (session.sheet??this.element).append(panel.menu);if(session.sheet)panel.drill=true;else if(!this.positionContextPanel(panel,{x:0,y:0},trigger,session.rtl,parent.drill)){panel.ctl.abort();panel.menu.remove();return}
  session.panels.push(panel);trigger.setAttribute('aria-controls',panel.menu.id);trigger.setAttribute('aria-expanded','true');
  if(panel.drill){const back=button('Quay lại',()=>{if(this.contextCurrent(session))this.closeContextPanels(session,from,true)},'xv-menu-action xv-context-action xv-context-back');back.setAttribute('role','menuitem');back.tabIndex=-1;back.prepend(icon(session.rtl?'right':'left'));panel.menu.prepend(back);if(!session.sheet){const rect=parent.menu.getBoundingClientRect();this.positionContextPanel(panel,{x:rect.left,y:rect.top},trigger,session.rtl,true)}}
  this.contextVisibility(session);this.focusContextItem(panel);this.contextNotice(this.contextConfig?.activate,context)
 }
 /** Viewport geometry when the context menu was positioned. An initial or
  * redundant ResizeObserver delivery with identical geometry cannot invalidate
  * an otherwise current record anchor. Real changes and source epochs still do. */
 private contextViewportKey(){const r=this.scroll.getBoundingClientRect();return [r.left,r.top,r.width,r.height,this.scroll.clientWidth,this.scroll.clientHeight,this.scroll.scrollLeft,this.scroll.scrollTop].join(':')}
 /** Open the native context menu for an owned rendered header, record or
  * opt-in group chip, optionally at a viewport point. */
 openContextMenu(target:HTMLElement,point?:{x:number;y:number}):boolean{return this.openContextMenuCore(target,point)}
 private openContextMenuCore(target:HTMLElement,point?:{x:number;y:number},pinButton?:HTMLButtonElement):boolean{
  const context=this.contextTarget(target);if(!context)return false;const opts=this.contextConfig!,own=opts[context.area];if(!pinButton&&own===false)return false;
  if(pinButton&&(!this.pinConfig.menu||context.area!=='body'||!pinButton.isConnected||!context.target.contains(pinButton)||!pinButton.classList.contains('xv-row-pin-button')))return false;
  if(point&&(!Number.isFinite(point.x)||!Number.isFinite(point.y)))throw Error('Invalid context menu point');
  const defaults:readonly GridContextCommand[]=context.area==='head'?['sortAsc','sortDesc','clearSort','separator','columnMenu','autoFit','separator','exportCSV','exportExcel','exportPDF']:context.area==='groups'?['moveGroupPrevious','moveGroupNext']:['select','edit','destroy','create','separator','copySelection',...(opts.copySelectionHeaders?['copySelectionNoHeaders' as const]:[]),'reorderRow','pinRowTop','pinRowBottom','unpinRow','highlight','clearHighlight','separator','exportCSV','exportExcel','exportPDF'];
  const focus=pinButton??(target.tabIndex>=0||target.hasAttribute('tabindex')?target:context.area==='head'?context.target.querySelector<HTMLElement>('.xv-column-label')??context.target:context.area==='groups'?context.target.querySelector<HTMLElement>('.xv-group-context,.xv-group-sort')??context.target:context.target.closest<HTMLElement>('tr[data-row-key]')??context.target);
  const session:ContextSession<T>={context,panels:[],ctl:new AbortController(),epoch:this.cellEpoch,source:this.sourceEpoch,query:fingerprint(this.dataSource.query),focus,anchorButton:pinButton??(target.classList.contains('xv-group-context')?target:undefined),invoking:false,rtl:getComputedStyle(this.element).direction==='rtl',viewportKey:this.contextViewportKey()};
  let root:ContextPanel;try{root=this.buildContextPanel(session,pinButton?['pinRowTop','pinRowBottom','unpinRow']:Array.isArray(own)?own:defaults,[],!pinButton&&(Array.isArray(own)||context.area==='groups'));session.panels.push(root)}
  catch(error){session.ctl.abort();this.report(error);return false}
  if(!root.menu.querySelector('button')||!this.contextIntent(opts.open,context)||!this.contextCurrent(session,false)||!this.dismissContext(false)||!this.contextCurrent(session,false)){session.ctl.abort();root.ctl.abort();return false}
  for(const p of this.popups)p.hide();
  if((this.adaptiveMode==='always'||this.adaptiveMode==='auto'&&innerWidth<=768)&&typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function'){
   const sheet=el('dialog','xv-context-sheet'),head=el('header','xv-context-sheet-head'),title=el('strong','',root.menu.getAttribute('aria-label')??'Tùy chọn'),close=iconButton('close','Đóng menu',()=>this.dismissContext(true));title.id=uid('xv-context-title');sheet.setAttribute('aria-labelledby',title.id);head.append(title,close);sheet.append(head,root.menu);this.element.append(sheet);session.sheet=sheet;root.drill=true;
   try{sheet.showModal()}catch(error){sheet.remove();session.ctl.abort();root.ctl.abort();this.report(error);return false}
   sheet.addEventListener('cancel',e=>{e.preventDefault();this.dismissContext(true)},{signal:session.ctl.signal});sheet.addEventListener('close',()=>{if(this.contextSession===session)this.dismissContext(true,true)},{signal:session.ctl.signal});sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.dismissContext(true)}},{signal:session.ctl.signal})
  }else{this.element.append(root.menu);const rect=context.target.getBoundingClientRect();if(!this.positionContextPanel(root,{x:point?.x??rect.left,y:point?.y??rect.bottom})){session.ctl.abort();root.ctl.abort();root.menu.remove();return false}}
  this.contextSession=session;
  session.anchorButton?.setAttribute('aria-expanded','true');session.anchorButton?.setAttribute('aria-controls',root.menu.id);
  const signal=session.ctl.signal,within=(target:EventTarget|null)=>target instanceof Node&&(session.sheet?.contains(target)||session.panels.some(p=>p.menu.contains(target)));this.focusContextItem(root);
  document.addEventListener('pointerdown',e=>{if(!within(e.target))this.dismissContext(false)},{signal,capture:true});
  document.addEventListener('scroll',e=>{if(!within(e.target)){this.dismissContext(false,true);return}const at=session.panels.findIndex(p=>p.menu===e.target);if(at<0)return;for(let i=at+1;i<session.panels.length;i++){const child=session.panels[i],parent=session.panels[i-1];if(child.drill||parent.menu.hidden)break;const r=child.trigger!.getBoundingClientRect(),p=parent.menu.getBoundingClientRect();if(r.bottom<=p.top||r.top>=p.bottom||!this.positionContextPanel(child,{x:0,y:0},child.trigger,session.rtl)){this.closeContextPanels(session,i,false,true);break}if(child.drill){this.closeContextPanels(session,i,false,true);break}}},{signal,capture:true});
  window.addEventListener('resize',()=>this.dismissContext(false,true),{signal});const v=window.visualViewport;v?.addEventListener('resize',()=>this.dismissContext(false,true),{signal});v?.addEventListener('scroll',()=>this.dismissContext(false,true),{signal});
  this.contextNotice(opts.activate,context);return this.contextSession===session;
 }
 private toolbarQueryPopups=new Map<GridToolbarCommand,Popup>();
 private clearToolbarQueryPopups(){for(const popup of this.toolbarQueryPopups.values()){this.clearMenuWidgets(popup);popup.destroy()}this.toolbarQueryPopups.clear()}
 private closeMenus(){this.cancelContextHold();this.dismissContext(false,true);this.toolbarColumnPopup?.hide();for(const p of this.toolbarQueryPopups.values()){this.clearMenuWidgets(p);p.hide()}for(const p of this.popups)p.hide()}
 private clearMenuWidgets(p:Popup){for(const w of this.menuWidgets.get(p)??[])w.destroy();this.menuWidgets.delete(p)}
 private clearHeader(){this.bandCells.clear();this.bandHeaderIds.clear();this.stackedHeaderIds.clear();this.dismissContext(false,true);for(const p of this.popups){this.clearMenuWidgets(p);p.destroy();}this.popups=[];for(const w of this.filterWidgets)w.destroy();this.filterWidgets=[];for(const f of this.cancels)f();this.cancels=[];this.head.replaceChildren();this.colgroup.replaceChildren()}
 private groupDrag?:{field:Path<T>;origin:"column"|"chip";source:DataSource<T>;query:string};
 private hasControlColumn(kind:GridControlColumn['kind']){return this.controlColumns.some(c=>c.kind===kind)}
 private controlWidth(c:GridControlColumn){return innerWidth<=600?Math.max(52,c.width):c.width}
 private tableColumnCount(){return this.visible().length+this.controlColumns.length+(this.editEnabled()?1:0)}
 private controlCell(row:HTMLTableRowElement,kind:GridControlColumn['kind'],header=false){const cell=el(header?'th':'td','xv-control-column');cell.dataset.xvControlColumn=kind;if(header)(cell as HTMLTableCellElement).scope='col';row.append(cell);return cell as HTMLTableCellElement}
 private emptyControlCells(row:HTMLTableRowElement,header=false){for(const c of this.controlColumns)this.controlCell(row,c.kind,header).setAttribute('aria-hidden','true')}
 private buildControlHeaders(row:HTMLTableRowElement){for(const c of this.controlColumns){const col=el('col');col.style.width=this.controlWidth(c)+'px';col.dataset.xvControlColumn=c.kind;this.colgroup.append(col);const th=this.controlCell(row,c.kind,true);if(c.kind==='selectable'){const label=c.title??this.bulkSelectionLabel();th.setAttribute('aria-label',label);th.append(this.selectionCheckbox(label,true));continue}const label=c.kind==='pinnable'?c.title??'Ghim':this.messages.expandCollapseColumnHeader??c.title??'Chi tiết';th.textContent=label;th.title=label;th.setAttribute('aria-label',label)}}
 private buildHeader(){this.cancelTouchSelection();this.cancelRowRangeDrag();this.toolbarQueryPopups.get('columnChooser')?.hide(true);this.reportController?.abort();this.cancelVirtualKeyIntent();this.cancelColumnResize?.();if(this.navigationCurrent?.area==='head'&&document.activeElement===this.navigationElement())this.restoreCurrentFocus=true;this.groupDrag=undefined;this.cellEpoch++;this.cancelFill();this.cancelLayoutDrag();this.clearHeader();const cols=this.visible();const row=this.head.insertRow();this.buildControlHeaders(row);for(const c of cols){const col=el('col');col.style.width=`${c.width}px`;col.dataset.field=c.field;this.colgroup.append(col);const th=el('th','xv-th');th.scope='col';th.dataset.field=c.field;if(c===cols[0]&&this.opts.detailTemplate&&!this.hasControlColumn('detail')&&this.messages.expandCollapseColumnHeader!==undefined)th.setAttribute('aria-description',this.messages.expandCollapseColumnHeader);if(this.dataLayoutMode==='stacked'){th.id=uid('xv-stacked-header');this.stackedHeaderIds.set(c.field,th.id);th.setAttribute('role','columnheader')}const inner=el('div','xv-th-inner');const title=button(c.title,()=>{if(this.opts.sortable!==false&&c.sortable!==false)void this.toggleSort(c.field)},'xv-column-label');const formatted=this.titleFormatting.get(c.field);if(formatted)title.replaceChildren(formatted.cloneNode(true));title.dataset.sortField=c.field;title.title=c.title;title.setAttribute('aria-label',c.title);if(this.groupPanelEnabled()&&columnGroupEnabled(c.groupable)){title.draggable=true;title.title=c.title+' · kéo vào vùng nhóm';this.bindGroupDrag(title,c.field,'column')}if(this.opts.reorderable&&this.dataLayoutMode!=='stacked')inner.append(this.dragHandle('column',c.field));inner.append(title);if(this.columnLockMenu&&c.pinned==='left'){th.dataset.xvColumnLocked='true';const mark=el('span','xv-column-lock-mark');mark.title='Cột đã khóa';mark.setAttribute('aria-label','Cột đã khóa');mark.append(icon('lock'));th.append(mark);title.setAttribute('aria-description','Cột đã khóa')}this.addColumnMenu(inner,c);th.append(inner);if(this.dataLayoutMode==='stacked'&&(this.filterMode==='row'||this.filterMode==='both')&&c.filterable!==false){const filter=el('div','xv-stacked-filter');filter.title=this.messages.filterCellTitle??'Ô lọc';this.buildInlineFilter(filter,c);th.append(filter)}row.append(th);if(this.columnsResizable()&&c.resizable!==false){const resize=el('span','xv-resizer');if(this.opts.columnResizeHandleWidth!==undefined){resize.style.width=this.opts.columnResizeHandleWidth+'px';resize.style.setProperty('--xv-resizer-mark',Math.max(0,Math.floor(this.opts.columnResizeHandleWidth/2))+'px')}resize.tabIndex=0;resize.setAttribute('role','separator');resize.setAttribute('aria-orientation','vertical');resize.setAttribute('aria-label',`Đổi độ rộng ${c.title}`);resize.setAttribute('aria-valuemin',String(c.minWidth));resize.setAttribute('aria-valuemax',String(c.maxWidth));resize.setAttribute('aria-valuenow',String(c.width));resize.addEventListener('pointerdown',e=>{if(e.button!==0||this.blockDraft())return;this.beginColumnResize(resize,[c],e,(delta,base)=>this.setWidth(c,base[0]+delta,false))});resize.addEventListener('dblclick',()=>this.autoFit(c.field));resize.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.cancelColumnResize?.();this.setWidth(c,c.width+(e.key==='ArrowRight'?10:-10))}});th.append(resize)}}if(this.editEnabled()&&this.dataLayoutMode!=='stacked'){const col=el('col');col.style.width='100px';this.colgroup.append(col);const th=el('th','xv-th','Thao tác');th.scope='col';row.append(th)}
 this.buildHeaderBands(row,cols);
 if(this.dataLayoutMode!=='stacked'&&(this.filterMode==='row'||this.filterMode==='both')){const filterRow=this.head.insertRow();filterRow.className='xv-filter-row';this.emptyControlCells(filterRow,true);for(const c of cols){const th=el('th','xv-filter-cell');th.dataset.field=c.field;th.title=this.messages.filterCellTitle??'Ô lọc';if(c.filterable!==false)this.buildInlineFilter(th,c);filterRow.append(th)}if(this.editEnabled())filterRow.append(el('th'))}this.resizeTable();this.syncHeader();this.schedule()}
 private menuEnabled(c:Column<T>){return this.columnMenuConfig.enabled&&c.columnMenu!==false}
 private filterMenuEnabled(c:Column<T>){return (this.filterMode==='menu'||this.filterMode==='both')&&c.filterable!==false}
 private addColumnMenu(inner:HTMLElement,c:Column<T>){
  const menu=this.menuEnabled(c),filter=!menu&&this.filterMenuEnabled(c);
  if(!menu&&!filter)return;
  const config=this.columnMenuConfig,m=config.messages;let menuInitialized=false;
  const label=menu?(m.buttonTitle??'Menu {0}').replace(/\{0\}/g,()=>c.title):'Lọc '+c.title;
  const menuButton=iconButton(menu?'more':'filter',label,()=>{
   if(popup.open){popup.hide();return}
   this.closeMenus();
   if(menu){this.renderMenu(popup,c);if(!menuInitialized){menuInitialized=true;this.opts.onColumnMenuInit?.({field:c.field,host:popup.node})}}
   popup.show(()=>{menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-haspopup',popup.adaptiveAvailable?'dialog':'true');this.clearMenuWidgets(popup)});
   if(!popup.open)return;
   menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-haspopup',popup.isAdaptive?'dialog':'true');
   if(menu)this.opts.onColumnMenuOpen?.({field:c.field,host:popup.node});else this.renderStandaloneFilter(popup,c);
  });
  if(menu)menuButton.dataset.xvColumnMenu='true';else menuButton.dataset.xvFilterMenu='true';
  menuButton.setAttribute('aria-haspopup','true');menuButton.setAttribute('aria-expanded','false');inner.append(menuButton);
  const popup=new Popup(menuButton,undefined,undefined,undefined,{adaptiveMode:config.adaptiveMode,adaptiveTitle:menu?(m.settings??c.title):label,adaptiveSubtitle:menu?(m.settings?c.title:'Sắp xếp, bộ lọc và cột'):undefined,adaptiveContentOnly:true});
  popup.node.classList.add('xv-column-menu');if(menu&&config.componentType!=='classic')popup.node.dataset.xvColumnMenuType=config.componentType;this.popups.push(popup);
 }
 private renderStandaloneFilter(p:Popup,c:Column<T>){
  const node=p.node,render=()=>{this.clearMenuWidgets(p);node.replaceChildren();
   if(!this.distinctEnabled(c)){this.renderConditionFilter(p,c);return}
   const block=el('div','xv-menu-list');
   block.append(button((this.columnMenuConfig.messages.filter??'Bộ lọc')+' ›',()=>{this.clearMenuWidgets(p);node.replaceChildren(button('‹ Lọc '+c.title,render,'xv-menu-action xv-menu-back'));this.renderConditionFilter(p,c)},'xv-menu-action'),button('Lọc theo giá trị ›',()=>this.renderDistinct(p,c,render),'xv-menu-action'));
   node.append(block);p.position();
  };render();
 }
 private buildHeaderBands(leafRow:HTMLTableRowElement,cols:Column<T>[]){
  const paths=cols.map(c=>this.headerBands.get(c.field)??[]),depth=Math.max(0,...paths.map(p=>p.length));if(!depth)return;
  const controls=[...leafRow.cells].slice(0,this.controlColumns.length),cells=[...leafRow.cells].slice(this.controlColumns.length);if(this.dataLayoutMode==='stacked'){for(let i=0;i<cols.length;i++){const path=paths[i];if(path.length){const label=el('small','xv-stacked-band');for(let j=0;j<path.length;j++){if(j)label.append(' / ');const formatted=this.bandFormatting.get(path[j].id);label.append(formatted?formatted.cloneNode(true):document.createTextNode(path[j].title))}cells[i].prepend(label)}}return}
  const rows=Array.from({length:depth},(_,i)=>this.head.insertRow(i));rows.push(leafRow);leafRow.replaceChildren();for(const cell of controls){cell.rowSpan=depth+1;rows[0].append(cell)}
  for(let i=0;i<cols.length;i++){
   const path=paths[i],ancestorIds:string[]=[];
   for(let d=0;d<path.length;d++){
    const band=path[d],prev=paths[i-1];const continued=i>0&&cols[i-1].pinned===cols[i].pinned&&prev.length>d&&prev[d].id===band.id;
    const row=rows[d];let cell:HTMLTableCellElement;
    if(continued){cell=row.cells[row.cells.length-1];cell.colSpan++;this.bandCells.get(cell)!.push(cols[i].field)}
    else{cell=el('th','xv-column-band');cell.scope='colgroup';cell.id=uid('xv-band');cell.dataset.xvGroupId=String(band.id);cell.colSpan=1;const label=el('span','',band.title);const formatted=this.bandFormatting.get(band.id);if(formatted)label.replaceChildren(formatted.cloneNode(true));label.title=band.title;cell.append(label);row.append(cell);this.bandCells.set(cell,[cols[i].field])}
    ancestorIds.push(cell.id);
   }
   const leaf=cells[i];leaf.id=uid('xv-leaf');leaf.rowSpan=depth+1-path.length;if(ancestorIds.length)leaf.setAttribute('headers',ancestorIds.join(' '));this.bandHeaderIds.set(cols[i].field,[...ancestorIds,leaf.id].join(' '));rows[path.length].append(leaf);
  }
  if(cells.length>cols.length){const action=cells.at(-1)!;action.rowSpan=depth+1;rows[0].append(action)}
  if(this.columnsResizable())for(const [cell,fields] of this.bandCells)this.addBandResizer(cell,fields);
 }
 private groupLeaves(id:number){if(!Number.isSafeInteger(id)||id<1)throw Error('Unknown column group');const cols=this.columnModel.filter(c=>this.headerBands.get(c.field)?.some(b=>b.id===id));if(!cols.length)throw Error('Unknown column group');return cols}
 /** Detached group hierarchy; IDs stay stable for the lifetime of this Grid instance. */
 getColumnGroups():GridColumnGroupState<T>[]{
  const groups=new Map<number,GridColumnGroupState<T>>();
  for(const c of this.columnModel){const path=this.headerBands.get(c.field)??[];path.forEach((b,i)=>{let g=groups.get(b.id);if(!g){g={id:b.id,title:b.title,parentId:path[i-1]?.id??null,fields:[],visibleFields:[],width:0,segments:[]};groups.set(b.id,g)}g.fields.push(c.field)})}
  for(const c of this.visible())for(const b of this.headerBands.get(c.field)??[]){const g=groups.get(b.id)!;g.visibleFields.push(c.field);g.width+=c.width}
  // Derive segments even in stacked mode; no dependence on a live DOM.
  const visible=this.visible();for(const g of groups.values()){let segment:Path<T>[]|undefined,last=-2,side:ColumnPin= false;for(let i=0;i<visible.length;i++){const c=visible[i];if(!g.visibleFields.includes(c.field))continue;if(!segment||last!==i-1||side!==c.pinned){segment=[];g.segments.push(segment)}segment.push(c.field);last=i;side=c.pinned}}
  return [...groups.values()].sort((a,b)=>a.id-b.id);
 }
 /** Show/hide a declared group in one layout update; at least one leaf must remain visible. */
 showColumnGroup(id:number,visible=true):boolean{
  if(typeof visible!=='boolean')throw Error('Invalid group visibility');if(this.destroyed||this.blockDraft())return false;const cols=this.groupLeaves(id),changed=cols.filter(c=>c.hidden===visible);if(!changed.length)return true;
  if(!visible&&this.visible().every(c=>cols.includes(c)))return false;
  for(const c of changed)c.hidden=!visible;this.buildHeader();for(const c of changed)this.columnEvent(visible?this.opts.onColumnShow:this.opts.onColumnHide,{field:c.field});return true;
 }
 private bandBounds(cols:Column<T>[],base=cols.map(c=>c.width)){const min=cols.map((c,i)=>c.resizable===false?base[i]:c.minWidth),max=cols.map((c,i)=>c.resizable===false?base[i]:c.maxWidth);return {min,max,lo:min.reduce((a,b)=>a+b,0),hi:max.reduce((a,b)=>a+b,0),width:base.reduce((a,b)=>a+b,0)}}
 private fitColumnWidths(cols:Column<T>[],width:number,base=cols.map(c=>c.width),notify=true):number{
  if(!Number.isFinite(width))throw Error('Invalid group width');const b=this.bandBounds(cols,base),target=clamp(Math.round(width),b.lo,b.hi),values=[...base];let diff=target-b.width;
  // Equal-pixel distribution among adjustable leaves, redistributing clamped shares.
  while(Math.abs(diff)>1e-7){const grow=diff>0,active=values.map((v,i)=>grow?b.max[i]-v:v-b.min[i]).map((room,i)=>({room,i})).filter(x=>x.room>1e-7);if(!active.length)break;const step=Math.max(1,Math.floor(Math.abs(diff)/active.length));for(const {i,room} of active){const delta=Math.min(Math.abs(diff),room,step);values[i]+=grow?delta:-delta;diff+=grow?-delta:delta;if(Math.abs(diff)<=1e-7)break}}
  this.commitColumnWidths(cols.map((c,i)=>({c,width:values[i]})),notify);return values.reduce((a,b)=>a+b,0);
 }
 /** Resize all currently visible leaves of a declared group; hidden and non-resizable leaves are unchanged. */
 resizeColumnGroup(id:number,width:number):number{
  this.cancelColumnResize?.();if(!Number.isFinite(width))throw Error('Invalid group width');const cols=this.groupLeaves(id).filter(c=>!c.hidden),current=cols.reduce((a,c)=>a+c.width,0);if(this.destroyed||this.blockDraft()||!this.columnsResizable())return current;return this.fitColumnWidths(cols,width);
 }
 private refreshBandResizers(){for(const [cell,fields] of this.bandCells){const handle=cell.querySelector<HTMLElement>('.xv-band-resizer');if(!handle)continue;const cols=fields.map(f=>this.columnModel.find(c=>c.field===f)!).filter(Boolean),b=this.bandBounds(cols);handle.setAttribute('aria-valuemin',String(b.lo));handle.setAttribute('aria-valuemax',String(b.hi));handle.setAttribute('aria-valuenow',String(b.width))}}
 private addBandResizer(cell:HTMLTableCellElement,fields:Path<T>[]){
  const cols=fields.map(f=>this.columnModel.find(c=>c.field===f)!).filter(Boolean);if(!cols.some(c=>c.resizable!==false&&c.maxWidth>c.minWidth))return;
  const handle=el('span','xv-band-resizer');handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-label','Đổi độ rộng nhóm '+(cell.querySelector('span')?.textContent??'')+' · '+cols.map(c=>c.title).join(', '));cell.append(handle);
  const valid=()=>!this.destroyed&&cell.isConnected&&!this.blockDraft()&&this.columnsResizable();
  const bounds=this.bandBounds(cols);handle.setAttribute('aria-valuemin',String(bounds.lo));handle.setAttribute('aria-valuemax',String(bounds.hi));handle.setAttribute('aria-valuenow',String(bounds.width));
  handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!valid())return;e.preventDefault();e.stopPropagation();this.cancelColumnResize?.();const b=this.bandBounds(cols);this.fitColumnWidths(cols,e.key==='Home'?b.lo:e.key==='End'?b.hi:b.width+(e.key==='ArrowRight'?10:-10))});
  handle.addEventListener('pointerdown',e=>{if(e.button!==0||!valid())return;this.beginColumnResize(handle,cols,e,(delta,base)=>this.fitColumnWidths(cols,base.reduce((a,b)=>a+b,0)+delta,base,false))});
 }
 private alignEmptyState(){const empty=this.body?.querySelector<HTMLElement>(':scope > tr > td > .xv-empty');if(empty)empty.style.setProperty('--xv-grid-empty-shift',Math.max(0,this.scroll.scrollLeft)+'px')}
 private applyViewportWidth(){if(this.scroll){this.element.style.setProperty('--xv-grid-empty-width',Math.max(1,this.scroll.clientWidth-24)+'px');this.alignEmptyState()}}
 private resizeViewport(){
  if(this.destroyed)return;
  this.applyViewportWidth();this.applyStackedTracks();
  if(this.controlColumns.length&&this.dataLayoutMode!=='stacked'){let moved=false;const nodes=[...this.colgroup.children];for(const [i,c] of this.controlColumns.entries()){const col=nodes[i] as HTMLElement|undefined,width=this.controlWidth(c)+'px';if(col&&col.style.width!==width){col.style.width=width;moved=true}}if(moved)this.resizeTable()}
  // Flat row resizing/reordering does not depend on a viewport row range.
  // Geometry-only observer ticks must not replace actual grips: a focused
  // grip or captured resize gesture otherwise silently loses its DOM node.
  // A real binding/layout change already queued by schedule() still draws;
  // active reorder pointer drops retain their conservative cancellation.
  const stableRowSizing=this.rowsResizable()&&!this.snapshot.query.group.length&&!this.snapshot.groupPage&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&!this.bindingDeferred&&!this.bindingPaused;
  const context=this.contextSession;
  const stableContext=!!context&&context.context.area==='body'&&!this.isVirtual&&!this.raf&&!this.snapshot.query.group.length&&!this.snapshot.groupPage&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&!this.bindingDeferred&&!this.bindingPaused&&context.viewportKey===this.contextViewportKey()&&this.contextCurrent(context);
  // A redundant native observer delivery may arrive between down and up.
  // The current flat body has already painted at these exact dimensions;
  // replacing its cells would lose the real click and subsequent clipboard focus.
  const flat=this.flatPaintViewport,stableFlat=!context&&!this.isVirtual&&!this.inline&&!this.raf&&!!flat&&flat.epoch===this.cellEpoch&&flat.width===this.scroll.clientWidth&&flat.height===this.scroll.clientHeight&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&!this.snapshot.query.group.length&&!this.snapshot.groupPage&&!this.bindingDeferred&&!this.bindingPaused;
  if(!(this.canReorderRows()||stableRowSizing||stableContext||stableFlat)||!this.body.querySelector(':scope > tr[data-row-key]')){this.schedule();return}
  const pointerDrop=this.layoutDrag?.kind==='row'||this.keyedItems().some(row=>row.hasAttribute('data-xv-drop'));
  if(pointerDrop){this.schedule();return}
  if(this.raf)return;
  for(const detail of this.details.values())detail.host.style.width=Math.max(120,this.scroll.clientWidth-30)+'px';
  this.applyPinned();this.applyRowPins();this.stickyGroups?.rebuild()
 }
 private resizeTable(){this.applyViewportWidth();if(this.dataLayoutMode==='stacked'){this.table.style.width='100%';this.table.style.minWidth='0';this.applyStackedTracks();this.applyStackedRoles();return}this.table.style.width=`${this.visible().reduce((sum,c)=>sum+c.width,0)+this.controlColumns.reduce((sum,c)=>sum+this.controlWidth(c),0)+(this.editEnabled()?100:0)}px`;this.table.style.minWidth='100%'}
 private applyStackedTracks(){
  if(this.dataLayoutMode!=='stacked'||!this.scroll)return;
  const width=Math.max(1,this.scroll.clientWidth-34),gap=8;
  const count=Math.max(1,Math.min(this.stackedTracks.length,Math.floor((width+gap)/128)));
  const tracks=this.stackedTracks.slice(0,count),space=Math.max(1,width-gap*(count-1));
  let css:string;
  if(count===1)css='minmax(0,1fr)';
  else{
   const fixed=tracks.map(t=>t.unit==='px'?t.value:t.unit==='%'?space*t.value/100:0),sum=fixed.reduce((a,b)=>a+b,0),weight=tracks.reduce((n,t)=>n+(t.unit==='fr'?t.value:0),0);
   const availableForFlex=Math.max(weight?Math.min(space*.24,weight*100):0,space-sum),scale=sum>0&&sum+availableForFlex>space?Math.max(0,(space-availableForFlex)/sum):1;
   css=tracks.map((t,i)=>t.unit==='fr'?'minmax(0,'+t.value+'fr)':Math.max(0,Math.round(fixed[i]*scale*100)/100)+'px').join(' ');
  }
  if(this.element.style.getPropertyValue('--xv-stacked-tracks')!==css)this.element.style.setProperty('--xv-stacked-tracks',css);
  this.element.dataset.xvStackedCols=String(count);
 }
 private labelStackedCell(td:HTMLTableCellElement,c:Column<T>){if(this.dataLayoutMode!=='stacked'){const ids=this.bandHeaderIds.get(c.field);if(ids)td.setAttribute('headers',ids);return;}td.dataset.xvFieldLabel=c.title;const header=this.stackedHeaderIds.get(c.field);if(header)td.setAttribute('headers',header);td.setAttribute('role',this.opts.cellSelection?'gridcell':'cell')}
 private applyStackedRoles(){
  if(this.dataLayoutMode!=='stacked')return;
  this.table.setAttribute('role',this.opts.cellSelection?'grid':'table');for(const section of [this.head,this.body,this.foot]){section.setAttribute('role','rowgroup');for(const row of section.rows){row.setAttribute('role','row');for(const cell of row.cells){cell.setAttribute('role',section===this.head?'columnheader':this.opts.cellSelection?'gridcell':'cell');if(cell.classList.contains('xv-row-actions')||cell.classList.contains('xv-inline-actions'))cell.setAttribute('aria-label','Thao tác')}}}
 }
 getDataLayoutMode():GridDataLayoutMode{return this.dataLayoutMode}
 /** Switch the existing Grid surface without replacing the DataSource or reissuing a read. */
 setDataLayoutMode(mode:GridDataLayoutMode,settings?:GridStackedLayoutSettings):void{
  if(mode!=='columns'&&mode!=='stacked')throw Error('Invalid dataLayoutMode');
  if(this.destroyed||this.editing||this.mutationPending||this.editEventActive||this.queryEventActive||this.bindingDeferred||this.bindingPaused||this.replacingSource||this.restoringState)throw Error('Finish the active Grid operation before changing layout');
  const next=settings===undefined?this.stackedTracks:normalizeStackedSettings(settings);
  if(mode==='stacked'&&this.alignedGroupHeaders)throw Error('Column-aligned group headers require ordinary columns');if(mode==='stacked'&&(this.groupFooterEnabled||this.stickyGroupsEnabled))throw Error('Group footers and sticky groups require a conventional nonvirtual column layout');if(mode==='stacked'&&(this.isVirtual||this.opts.pinnable||this.opts.rowReorderable||this.resizeOptions().rows||this.columnModel.some(c=>c.pinned||c.sticky)))throw Error('Stacked layout requires paged rows without pins, row reorder or manual row heights');
  const active=document.activeElement instanceof HTMLElement&&this.body.contains(document.activeElement)?document.activeElement.closest<HTMLTableRowElement>('tr[data-row-key]'):null;
  if(active?.dataset.rowKey){const cell=document.activeElement?.closest<HTMLTableCellElement>('td[data-field]');this.restoreEditFocus={id:JSON.parse(active.dataset.rowKey)[1],field:cell&&cell.hasAttribute('tabindex')?cell.dataset.field as Path<T>:undefined}}
  this.closeMenus();this.dataLayoutMode=mode;this.stackedTracks=next;this.scroll.scrollLeft=0;
  if(mode==='stacked')this.element.dataset.xvLayout='stacked';else{delete this.element.dataset.xvLayout;delete this.element.dataset.xvStackedCols;this.element.style.removeProperty('--xv-stacked-tracks');this.table.removeAttribute('role');if(this.opts.cellSelection)this.table.setAttribute('role','grid');for(const section of [this.head,this.body,this.foot])section.removeAttribute('role')}
  this.buildHeader();this.schedule();
 }
 private cancelColumnResize?:()=>void;
 /** Pointer previews are live, but public resize notifications describe only a committed gesture. */
 private beginColumnResize(handle:HTMLElement,cols:Column<T>[],event:PointerEvent,preview:(delta:number,base:number[])=>void){
  if(this.destroyed||!handle.isConnected)return;this.cancelColumnResize?.();event.preventDefault();event.stopPropagation();this.closeMenus();
  const pointer=event.pointerId,origin=event.clientX,base=cols.map(c=>c.width);
  const valid=()=>!this.destroyed&&handle.isConnected&&this.columnsResizable()&&cols.every(c=>this.columnModel.includes(c))&&!this.blockDraft();
  const cleanup=()=>{this.cancelColumnResize=undefined;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',up);handle.removeEventListener('pointercancel',cancelEvent);handle.removeEventListener('lostpointercapture',cancelEvent);document.removeEventListener('keydown',key,true);if(handle.hasPointerCapture(pointer))handle.releasePointerCapture(pointer)};
  const cancel=()=>{cleanup();if(!this.destroyed)this.commitColumnWidths(cols.flatMap((c,i)=>this.columnModel.includes(c)?[{c,width:base[i]}]:[]),false)};
  const cancelEvent=(e:PointerEvent)=>{if(e.pointerId===pointer)cancel()};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel()}};
  const move=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;if(!valid())return cancel();preview(e.clientX-origin,base)};
  const up=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;if(!valid())return cancel();preview(e.clientX-origin,base);cleanup();const changes=cols.flatMap((c,i)=>c.width===base[i]?[]:[{field:c.field,oldWidth:base[i],width:c.width}]);this.emitColumnResize(changes)};
  this.cancelColumnResize=cancel;handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',up);handle.addEventListener('pointercancel',cancelEvent);handle.addEventListener('lostpointercapture',cancelEvent);document.addEventListener('keydown',key,true);try{handle.setPointerCapture(pointer)}catch{cancel()}
 }
 private commitColumnWidths(changes:{c:Column<T>;width:number}[],notify=true){
  const events:{field:Path<T>;oldWidth:number;width:number}[]=[],byField=new Map<Path<T>,number>();for(const {c,width} of changes){const oldWidth=c.width;if(width!==oldWidth){c.width=width;byField.set(c.field,width);events.push({field:c.field,oldWidth,width})}}
  if(!events.length)return;for(const col of this.colgroup.querySelectorAll('col')){const w=byField.get(col.dataset.field as Path<T>);if(w!==undefined)col.style.width=w+'px'}this.resizeTable();for(const th of this.head.querySelectorAll<HTMLElement>('th[data-field]')){const w=byField.get(th.dataset.field as Path<T>);if(w!==undefined)th.querySelector('[role=separator]')?.setAttribute('aria-valuenow',String(w))}
  this.refreshBandResizers();this.applyPinned();this.applyRowPins();if(notify)this.emitColumnResize(events);
 }
 private setWidth(c:Column<T>,w:number,notify=true){if(this.dataLayoutMode==='stacked')throw Error('Column resizing is unavailable in stacked layout');if(!Number.isFinite(w))throw Error('Invalid column width');this.commitColumnWidths([{c,width:clamp(Math.round(w),c.minWidth,c.maxWidth)}],notify)}
 resizeColumn(field:Path<T>,width:number){this.cancelColumnResize?.();const c=this.columnModel.find(c=>c.field===field);if(!c)throw new Error('Unknown column');this.setWidth(c,width)}
 autoFit(field:Path<T>){this.cancelColumnResize?.();if(this.dataLayoutMode==='stacked')throw Error('Column auto-fit is unavailable in stacked layout');const c=this.columnModel.find(c=>c.field===field);if(!c)return;const ctx=document.createElement('canvas').getContext('2d');if(!ctx)return;ctx.font=getComputedStyle(this.table).font||'14px sans-serif';let max=ctx.measureText(c.title).width+60;for(const tr of this.body.rows){const td=[...tr.cells].find(td=>td.dataset.field===field);if(td)max=Math.max(max,ctx.measureText(td.textContent??'').width+25+td.querySelectorAll('.xv-detail-toggle,.xv-row-pin-button,.xv-row-drag').length*32)}this.setWidth(c,max)}
 autoFitColumn(field:Path<T>):void{if(!this.columnModel.some(c=>c.field===field))throw Error('Unknown column');this.autoFit(field)}
 autoFitColumns(fields:readonly Path<T>[]=this.visible().map(c=>c.field)):void{if(new Set(fields).size!==fields.length||fields.some(f=>!this.columnModel.some(c=>c.field===f)))throw Error('Invalid autofit columns');for(const field of fields)this.autoFit(field)}
 private columnEvent(fn:((e:GridColumnChange<T>)=>void)|undefined,e:GridColumnChange<T>){try{fn?.({...e})}catch(error){this.report(error)}}
 private rowEvent(fn:((e:GridRowChange)=>void)|undefined,e:GridRowChange){try{fn?.({...e,ids:[...e.ids]})}catch(error){this.report(error)}}
 /** Reorder a declared leaf, including hidden leaves in the canonical index. Pin regions stay independent. */
 reorderColumn(field:Path<T>,index:number):void;
 reorderColumn(index:number,column:Path<T>|Pick<GridColumn<T>,'field'>):void;
 reorderColumn(first:Path<T>|number,second:number|Path<T>|Pick<GridColumn<T>,'field'>):void{
  const index=typeof first==='number'?first:second,field=typeof first==='number'?(second&&typeof second==='object'?second.field:second):first;this.reorderColumnCore(field,index,false)
 }
 private reorderColumnCore(field:unknown,index:unknown,focusGrip:boolean){
  if(this.blockDraft())return;
  if(this.destroyed||typeof index!=='number'||!Number.isSafeInteger(index)||index<0||index>=this.columnModel.length)throw Error('Invalid column index');
  const i=this.columnModel.findIndex(c=>c.field===field);if(i<0)throw Error('Unknown column');if(i===index)return;
  const [c]=this.columnModel.splice(i,1);this.columnModel.splice(index,0,c);this.buildHeader();
  // The replacement header is already mounted; deferred body paint must not
  // reclaim keyboard focus after another control has been focused.
  if(focusGrip)[...this.head.querySelectorAll<HTMLTableCellElement>('th.xv-th[data-field]')].find(th=>th.dataset.field===c.field)?.querySelector<HTMLElement>('.xv-column-drag')?.focus({preventScroll:true});
  this.columnEvent(this.opts.onColumnReorder,{field:c.field,oldIndex:i,newIndex:index})
 }
 private moveColumnNear(field:Path<T>,target:Path<T>,after:boolean){if(field===target)return;const source=this.columnModel.find(c=>c.field===field),dest=this.columnModel.find(c=>c.field===target);if(!source||!dest||source.hidden||dest.hidden||source.pinned!==dest.pinned)throw Error('Move columns within the same pin region');const rest=this.columnModel.filter(c=>c!==source),index=rest.indexOf(dest)+(after?1:0);if(this.columnModel.indexOf(source)===index)return;this.reorderColumnCore(field,index,true)}
 showColumn(field:Path<T>,visible=true){if(this.blockDraft())return;const c=this.columnModel.find(c=>c.field===field);if(!c)throw Error('Unknown column');if(!visible&&!c.hidden&&this.visible().length===1||c.hidden===!visible)return;c.hidden=!visible;this.buildHeader();this.columnEvent(visible?this.opts.onColumnShow:this.opts.onColumnHide,{field})}
 /** Detached leaf metadata in canonical order, including hidden columns. */
 get columns(){return this.getColumns()}
 getColumns(){return this.columnModel.map(c=>this.copyColumn(c))}
 private copyColumn(c:Column<T>){return {...c,locked:c.pinned==='left',...(typeof c.groupable==='object'?{groupable:structuredClone(c.groupable)}:{}),...(c.aggregates?{aggregates:[...c.aggregates]}:{}),...(c.inputAppearance?{inputAppearance:{...c.inputAppearance}}:{}),...(c.choiceMessages?{choiceMessages:{...c.choiceMessages}}:{}),...(c.choiceEditor?{choiceEditor:snapshotChoicePresentationOptions(c.choiceEditor)}:{}),...(c.choiceFilter?{choiceFilter:snapshotChoicePresentationOptions(c.choiceFilter)}:{}),...(c.dateMessages?{dateMessages:snapshotDateMessages(c.dateMessages)}:{}),...(c.numericEditor?{numericEditor:{...c.numericEditor}}:{}),...(c.numericFilter?{numericFilter:{...c.numericFilter}}:{}),...(c.dateEditor?{dateEditor:structuredClone(c.dateEditor)}:{}),...(c.dateFilter?{dateFilter:structuredClone(c.dateFilter)}:{}),...(c.items?{items:structuredClone(c.items)}:{})}}
 private emitColumnResize(changes:{field:Path<T>;oldWidth:number;width:number}[]){if(!this.opts.onColumnResize||this.destroyed)return;const events=changes.flatMap(change=>{const c=this.columnModel.find(c=>c.field===change.field);return c?[{...change,newWidth:change.width,column:this.copyColumn(c),sender:this}]:[]});for(const event of events)if(!this.destroyed){try{this.opts.onColumnResize(event)}catch(error){this.report(error)}}}

 /** JSON-safe view layout only; never serializes data, callbacks, filters or credentials. */
 getLayout():GridLayout<T>{return {version:1,columns:this.columnModel.map(({field,width,hidden,pinned,sticky})=>({field,width,hidden,pinned,...(this.stickyMode?{sticky:!!sticky}:{})}))}}
 restoreLayout(value:unknown):void{
   if(this.initialRestorePending)throw Error('State restore in progress');if(this.destroyed)throw Error('Grid disposed');if(this.editing||this.mutationPending)throw Error('Finish editing before restoring layout');this.columnModel=this.validatedLayout(value);this.buildHeader();
 }
 private validatedLayout(value:unknown):Column<T>[]{
   if(!value||typeof value!=='object'||(value as GridLayout<T>).version!==1||!Array.isArray((value as GridLayout<T>).columns))throw Error('Invalid Grid layout');
   const saved=(value as GridLayout<T>).columns;if(saved.length>1000)throw Error('Grid layout too large');
   const current=new Map(this.columnModel.map(c=>[c.field,c])),seen=new Set<string>(),next:Column<T>[]=[];
   for(const item of saved){
     if(!item||typeof item.field!=='string'||seen.has(item.field)||typeof item.hidden!=='boolean'||!Number.isFinite(item.width)||item.width<=0||![false,'left','right'].includes(item.pinned)||item.sticky!==undefined&&typeof item.sticky!=='boolean'||item.sticky===true&&!this.stickyMode)throw Error('Invalid Grid layout column');
     seen.add(item.field);const c=current.get(item.field);if(!c)continue;next.push({...c,width:clamp(Math.round(item.width),c.minWidth,c.maxWidth),hidden:item.hidden,pinned:item.pinned,locked:item.pinned==='left',sticky:!item.pinned&&(item.sticky??c.sticky??false)});current.delete(item.field);
   }
   next.push(...current.values());if(this.dataLayoutMode==='stacked'&&next.some(c=>c.pinned||c.sticky))throw Error('Stacked layout does not support pinned columns');if(!next.some(c=>!c.hidden))throw Error('Grid layout must keep one visible column');return next;
 }
 resetLayout():void{this.restoreLayout(this.initialLayout)}
 saveLayout(key:string,storage:Pick<Storage,'setItem'>=localStorage):void{if(!key.trim())throw Error('Layout key is required');storage.setItem(key,JSON.stringify(this.getLayout()))}
 loadLayout(key:string,storage:Pick<Storage,'getItem'>=localStorage):boolean{if(!key.trim())throw Error('Layout key is required');const raw=storage.getItem(key);if(raw===null)return false;if(raw.length>200000)throw Error('Grid layout too large');this.restoreLayout(JSON.parse(raw));return true}
 private conventionalGroupPaths(wanted:ReadonlySet<string>):Map<string,GridGroupPath<T>[]>{
  const paths=new Map<string,GridGroupPath<T>[]>();
  if(!wanted.size||!this.snapshot.query.group.length||this.dataSource.groupPaging||this.activeRemoteGroupedVirtual())return paths;
  const groups=this.isVirtual&&!this.dataSource.remote?this.allGroups:this.dataSource.remote?this.snapshot.groups:makeGroups(this.snapshot.data,this.snapshot.query.group);
  const visit=(nodes:readonly GroupResult<T>[],prefix:GridGroupPath<T>[]=[])=>{for(const node of nodes){if(paths.size===wanted.size)return;const path=[...prefix,{field:node.field,value:node.value}],key=this.localGroupKey(path);if(wanted.has(key))paths.set(key,path);if(node.hasSubgroups)visit(node.items as GroupResult<T>[],path)}};
  visit(groups??[]);return paths;
 }
 private writeGroupState(path:readonly GridGroupPath<T>[]):GridStateGroupPath<T>{return path.map(({field,value})=>({field,...(value!==undefined?{value:stateValue(value)}:{})}))}
 /** Capture the view, not source data or function objects; callers choose whether to persist it. */
 getState():GridState<T>{
  this.stateGuard();const {filter:_,...query}=this.dataSource.query;if(this.dataSource.groupPaging&&query.group.length&&!this.snapshot.settled)throw Error('Cannot capture unverified group paging state');
  const state:GridState<T>={version:1,layout:this.getLayout(),query,baseFilter:this.baseFilter?writeStateFilter(this.baseFilter):null,columnFilters:[...this.filterMap].map(([field,filter])=>({field,filter:writeStateFilter(filter),...(this.distinctSelections.has(field)?{distinct:this.distinctSelections.get(field)!.map(v=>stateValue(v)!)}:{})})),search:this.searchTerm,selection:this.getSelection(),cells:this.getSelectedCells(),rowHeights:[...this.rowHeights].map(([id,height])=>({id,height})),rowPins:[...this.rowPins].map(([id,side])=>({id,side})),...(this.opts.detailTemplate?{expandedDetails:[...this.expandedDetails].filter(id=>!!this.detailRecord(id))}:{}),...(!this.dataSource.groupPaging&&!this.activeRemoteGroupedVirtual()?{collapsedGroups:[...this.conventionalGroupPaths(this.collapsed)].map(([,path])=>this.writeGroupState(path))}:{}),...(this.dataSource.groupPaging?{expandedGroups:this.dataSource.getGroupPagingExpanded().map(path=>this.writeGroupState(path))}:{}),scrollIndex:this.isVirtual?Math.floor(this.scroll.scrollTop/this.rowHeight):0,scrollLeft:this.scroll.scrollLeft};
  if((state.collapsedGroups?.length??0)>1000||(state.expandedGroups?.length??0)>256||JSON.stringify(state).length>200000)throw Error('Grid state too large');return structuredClone(state);
 }
 /** Migration aliases expose only safe view settings, not the full executable Grid configuration. */
 getOptions():GridState<T>{return this.getState()}
 setOptions(value:unknown,options:GridRestoreOptions={}){return this.restoreState(value,options)}
 private stateGuard(allowDeferred=false){if(this.bindingDeferred&&(!allowDeferred||this.isVirtual||this.dataSource.groupPaging)||this.bindingPaused||this.restoringState||this.replacingSource||this.destroyed||this.editing||this.mutationPending||this.dataSource.hasChanges()||this.snapshot.loading)throw Error('Finish loading and editing before managing Grid state')}
 async restoreState(value:unknown,options:GridRestoreOptions={}):Promise<GridStateResult<T>>{
  this.stateGuard(true);if(this.restoringState||this.queryEventActive||this.editEventActive)throw Error('State restore cannot run during an active query callback');
  const deferred=this.bindingDeferred,validationSource=this.dataSource,validationQuery=fingerprint(validationSource.query),validationEpoch=this.bindingEpoch;
  if(!stateObject(options)||Reflect.ownKeys(options).some(key=>key!=='allowSharedQuery'))throw Error('Invalid state restore options');
  const sharedOption=Object.getOwnPropertyDescriptor(options,'allowSharedQuery');
  if(sharedOption&&(!('value'in sharedOption)||sharedOption.value!==undefined&&typeof sharedOption.value!=='boolean'))throw Error('Invalid state restore options');
  options=Object.assign(Object.create(null),{allowSharedQuery:sharedOption?.value}) as GridRestoreOptions;
  if(!this.owned&&options.allowSharedQuery!==true)throw Error('Restoring a shared DataSource requires allowSharedQuery:true');
  if(deferred&&(!validationSource.online()||validationSource.hasOfflineChanges()))throw Error('Initial state restore requires an online source');
  value=detachedStateInput(value);
  if(!stateObject(value)||value.version!==1||Object.keys(value).some(k=>!['version','layout','query','baseFilter','columnFilters','search','selection','cells','rowHeights','rowPins','expandedDetails','collapsedGroups','expandedGroups','scrollIndex','scrollLeft'].includes(k)))throw Error('Invalid Grid state');
  if(JSON.stringify(value).length>200000)throw Error('Grid state too large');
  if(!stateObject(value.layout)||!Array.isArray(value.layout.columns)||value.layout.columns.length!==this.columnModel.length||value.layout.columns.some(c=>!stateObject(c)||!this.columnModel.some(current=>current.field===c.field)))throw Error('State layout does not match Grid columns');const columns=this.validatedLayout(value.layout);const fields=new Set(columns.map(c=>c.field));const col=(f:unknown)=>statePath(f)&&fields.has(f as Path<T>);
  if(!stateObject(value.query)||Object.keys(value.query).some(k=>!['offset','take','sort','group','aggregate'].includes(k))||!Array.isArray(value.columnFilters)||value.columnFilters.length>columns.length||typeof value.search!=='string'||value.search.length>1000||value.search!==''&&!this.opts.search)throw Error('Invalid state query');
  const base=value.baseFilter===null?null:readStateFilter<T>(value.baseFilter);
  const filterFields=(f:Filter<T>):boolean=>'filters' in f?f.filters.every(filterFields):col(f.field);
  const map=new Map<Path<T>,Filter<T>>(),distinct=new Map<Path<T>,DistinctValue[]>();
  for(const entry of value.columnFilters){if(!stateObject(entry)||!col(entry.field)||map.has(entry.field as Path<T>)||columns.find(c=>c.field===entry.field)?.filterable===false||Object.keys(entry).some(k=>!['field','filter','distinct'].includes(k)))throw Error('Invalid column filter state');const field=entry.field as Path<T>,filter=readStateFilter<T>(entry.filter);const sameField=(f:Filter<T>):boolean=>'filters' in f?f.filters.every(sameField):f.field===field;if(!sameField(filter))throw Error('Column state filter field mismatch');map.set(field,filter);if(entry.distinct!==undefined){if(!Array.isArray(entry.distinct)||!this.distinctEnabled(columns.find(c=>c.field===field)!))throw Error('Invalid distinct state');const values=entry.distinct.map(v=>readStateValue(v)) as DistinctValue[];if(values.some(v=>v===undefined)||fingerprint(distinctFilter<T>(field,values))!==fingerprint(filter))throw Error('Distinct filter state mismatch');distinct.set(field,values)}}
  if(base&&!filterFields(base))throw Error('Unknown base filter field');
  const inputQuery={...value.query,filter:null} as unknown as Query<T>;validateIndependentQuery(inputQuery);
  const q:Query<T>={offset:inputQuery.offset,take:inputQuery.take,sort:inputQuery.sort.map(({field,dir})=>({field,dir})),group:inputQuery.group.map(({field,dir,aggregates})=>({field,dir,...(aggregates?{aggregates:aggregates.map(({field,aggregate})=>({field,aggregate}))}:{})})),aggregate:inputQuery.aggregate.map(({field,aggregate})=>({field,aggregate})),filter:null};
  if(new Set(q.sort.map(d=>d.field)).size!==q.sort.length||new Set(q.group.map(d=>d.field)).size!==q.group.length||[...q.sort,...q.group,...q.aggregate,...q.group.flatMap(g=>g.aggregates??[])].some(d=>!col(d.field)))throw Error('Unknown state query field');
  if(q.group.length&&this.isVirtual&&this.dataSource.remote&&!this.groupWindow)throw Error('Grouped virtual provider not available');
  const filters:Filter<T>[]=[...(base?[base]:[]),...map.values()];const search=value.search;
  if(search){const cfg=typeof this.opts.search==='object'?this.opts.search:{},searchFields=cfg.fields??columns.filter(c=>c.type==='string'&&c.filterable!==false).map(c=>c.field);if(searchFields.length)filters.push({logic:'or',filters:searchFields.map(field=>({field,operator:'contains',value:search}))})}
  q.filter=filters.length?{logic:'and',filters}:null;validateIndependentQuery(q);
  const idList=(v:unknown,max:number)=>{if(!Array.isArray(v)||v.length>max||!v.every(stateId)||new Set(v).size!==v.length)throw Error('Invalid state IDs');return v as RowId[]};
  const selection=idList(value.selection,this.opts.selectable==='single'?1:this.opts.selectable?10000:0);
  if(!Array.isArray(value.cells)||q.group.length&&value.cells.length||value.cells.length>(this.opts.cellSelection==='single'?1:this.opts.cellSelection?10000:0))throw Error('Invalid cell state');
  const cellKeys=new Set<string>(),cells:GridCell<T>[]=[];for(const cell of value.cells){if(!stateObject(cell)||!stateId(cell.id)||!col(cell.field)||columns.find(c=>c.field===cell.field)?.hidden)throw Error('Invalid state cell');const key=JSON.stringify([cell.id,cell.field]);if(cellKeys.has(key))throw Error('Duplicate state cell');cellKeys.add(key);cells.push({id:cell.id,field:cell.field as Path<T>})}
  if(!Array.isArray(value.rowHeights)||value.rowHeights.length>(this.rowsResizable()?clamp(this.resizeOptions().maxRowSizes??5000,1,10000):0))throw Error('Invalid row height state');const heights=new Map<RowId,number>(),limits=this.rowLimits();
  for(const r of value.rowHeights){if(!stateObject(r)||!stateId(r.id)||heights.has(r.id)||typeof r.height!=='number'||!Number.isSafeInteger(r.height)||r.height<limits.min||r.height>limits.max)throw Error('Invalid state row height');heights.set(r.id,r.height)}
  if(!Array.isArray(value.rowPins)||value.rowPins.length>(this.opts.pinnable&&!q.group.length?20:0))throw Error('Invalid row pin state');const pins=new Map<RowId,RowPin>();
  for(const r of value.rowPins){if(!stateObject(r)||!stateId(r.id)||pins.has(r.id)||r.side!=='top'&&r.side!=='bottom')throw Error('Invalid state row pin');pins.set(r.id,r.side)}
  const details=value.expandedDetails===undefined?[]:idList(value.expandedDetails,this.opts.detailTemplate?100:0);
  if(details.some(id=>pins.has(id)))throw Error('Detail expansion conflicts with pinned row state');
  const collapsed=value.collapsedGroups===undefined?[]:value.collapsedGroups;
  if(!Array.isArray(collapsed)||collapsed.length>1000||collapsed.length&&(!q.group.length||this.dataSource.groupPaging||this.isVirtual&&this.dataSource.remote))throw Error('Invalid or unsupported collapsed group state');
  const collapsedPaths=new Map<string,GridGroupPath<T>[]>();
  for(const path of collapsed){if(!Array.isArray(path)||!path.length||path.length>q.group.length)throw Error('Invalid collapsed group path');
   const decoded=path.map((part,i)=>{if(!stateObject(part)||Object.keys(part).some(k=>k!=='field'&&k!=='value')||part.field!==q.group[i].field)throw Error('Invalid collapsed group path field');return {field:q.group[i].field,value:readStateValue(part.value)}});
   const key=this.localGroupKey(decoded);if(collapsedPaths.has(key))throw Error('Duplicate collapsed group path');collapsedPaths.set(key,decoded);
  }
  const rawExpanded=value.expandedGroups===undefined?[]:value.expandedGroups;
  if(!Array.isArray(rawExpanded)||rawExpanded.length>256||rawExpanded.length&&(!this.dataSource.groupPaging||!q.group.length||this.isVirtual||collapsedPaths.size))throw Error('Invalid or unsupported expanded group state');
  const expansionPaths:GridGroupPath<T>[][]=rawExpanded.map(path=>{
   if(!Array.isArray(path)||!path.length||path.length>q.group.length)throw Error('Invalid expanded group path');
   return path.map((part,i)=>{if(!stateObject(part)||Object.keys(part).some(k=>k!=='field'&&k!=='value')||part.field!==q.group[i].field)throw Error('Invalid expanded group path field');return {field:q.group[i].field,value:readStateValue(part.value)}})
  });
  const restoredGroups=this.dataSource.groupPaging?this.dataSource.validateGroupPagingRestore(expansionPaths,q.group):undefined;
  const allSkippedGroups=()=>[...collapsedPaths.values(),...expansionPaths].map(p=>this.writeGroupState(p));
  const restoreSource=this.dataSource;
  const index=value.scrollIndex,left=value.scrollLeft;if(typeof index!=='number'||!Number.isSafeInteger(index)||index<0||index>16_000_000||!this.isVirtual&&index!==0||typeof left!=='number'||!Number.isFinite(left)||left<0||left>16_000_000)throw Error('Invalid state scroll');
  // All schema validation finished before mutation, including reentrant source ownership.
  if(this.destroyed||this.dataSource!==validationSource||this.bindingEpoch!==validationEpoch||fingerprint(this.dataSource.query)!==validationQuery||this.dataSource.snapshot.loading||this.dataSource.hasChanges()||deferred!==this.bindingDeferred)throw Error('Grid source changed during state validation');
  const skipped=(snapshot:DataSnapshot<T>):GridStateResult<T>=>({snapshot,queryApplied:false,skippedPins:[...pins.keys()],skippedCells:cells.length,skippedDetails:[...details],skippedGroups:allSkippedGroups()});
  const applyView=()=>{this.searchDelay?.cancel();this.closeMenus();this.columnModel=columns;this.baseFilter=base;this.filterMap=map;this.distinctSelections=distinct;this.searchTerm=search;if(this.searchInput)this.searchInput.value=search;this.ownFilterKey=JSON.stringify(q.filter);this.rowHeights=heights;this.rowPins.clear();this.initialPinsPending=false;this.clearCells();this.buildHeader()};
  this.restoringState=true;try{
  let groupRestoreCommitted=false,result:DataSnapshot<T>;
  if(deferred){
   // Hold the initial view and all chrome until the saved query is verified.
   // The source remains app-owned when shared; destroying one Grid only cancels
   // this Grid's wait, not an authorized source operation used elsewhere.
   this.failedInitialRestore=undefined;this.initialRestorePending=true;const controller=new AbortController();this.initialRestoreController=controller;this.renderDeferred();
   let abort=()=>{};try{result=await Promise.race([restoreSource.setQuery(q,{requireVerified:true}),new Promise<never>((_,reject)=>{abort=()=>reject(new DOMException('Grid state restore canceled','AbortError'));controller.signal.addEventListener('abort',abort,{once:true});if(controller.signal.aborted)abort()})])}
   catch(error){const latest=restoreSource.snapshot;if(!this.destroyed&&this.dataSource===restoreSource){
      this.initialRestorePending=false;
      if(error instanceof DOMException&&error.name==='AbortError'&&fingerprint(restoreSource.query)!==fingerprint(q)){this.accept(latest)}
      else{this.failedInitialRestore={state:value,options:{...options},message:latest.error?.message??(error instanceof Error?error.message:String(error))};this.renderDeferred()}
    }return skipped(latest)}
   finally{controller.signal.removeEventListener('abort',abort);if(this.initialRestoreController===controller)this.initialRestoreController=undefined}
  }else{applyView();result=await this.applyQuery(q,false,restoredGroups?[...restoredGroups.values()]:undefined,restoredGroups?()=>{groupRestoreCommitted=true}:undefined)}
  if(this.destroyed||this.dataSource!==restoreSource)return skipped(result);
  const current=this.dataSource.query,clamped=result.total?Math.floor((result.total-1)/q.take)*q.take:0,offsetApplied=current.offset===q.offset||result.settled&&q.offset>=result.total&&current.offset===clamped,queryApplied=(!restoredGroups||groupRestoreCommitted)&&offsetApplied&&fingerprint(current)===fingerprint(result.query)&&fingerprint({...current,offset:0})===fingerprint({...q,offset:0})&&(result.settled||this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual())&&!result.error;
  if(!queryApplied){if(deferred){this.initialRestorePending=false;if(fingerprint(current)!==fingerprint(q))this.accept(restoreSource.snapshot);else{this.failedInitialRestore={state:value,options:{...options},message:'Chưa xác minh được truy vấn đã lưu.'};this.renderDeferred()}}return skipped(result)}
  if(deferred){this.initialRestorePending=false;applyView();this.accept(result)}
  this.selected=new Set(selection);if(this.opts.selectable)this.opts.onSelectionChange?.(this.getSelection());
  const ids=new Set(result.data.map(r=>this.dataSource.id(r))),skippedPins:RowId[]=[],skippedDetails:RowId[]=[],skippedGroups:GridStateGroupPath<T>[]=[];
  this.disposeDetails();this.expandedDetails.clear();
  for(const id of details){if(!ids.has(id)||!this.detailRecord(id))skippedDetails.push(id);else this.expandedDetails.add(id)}
  this.collapsed.clear();const loadedPaths=this.conventionalGroupPaths(new Set(collapsedPaths.keys()));
  for(const [key,path] of collapsedPaths){if(!loadedPaths.has(key))skippedGroups.push(this.writeGroupState(path));else this.collapsed.add(key)}
  if(restoredGroups){const actual=new Set(this.dataSource.getGroupPagingExpanded().map(p=>this.localGroupKey(p)));for(const [key,path] of restoredGroups)if(!actual.has(key))skippedGroups.push(this.writeGroupState(path))}
  if(this.isVirtual&&!this.dataSource.remote&&this.allGroups.length)this.localLines=this.flatten(this.allGroups);
  for(const [id,side] of pins){const row=this.rowPinRecord(id);if(!row||this.expandedDetails.has(id)||!this.rowPinAllowed(row,side))skippedPins.push(id);else this.rowPins.set(id,side)}
  const available=cells.filter(c=>ids.has(c.id));if(available.length)this.selectCells(available.map(c=>({start:c,end:c})));if(this.isVirtual)this.pendingIndex=index;this.scroll.scrollLeft=left;this.schedule();return {snapshot:result,queryApplied:true,skippedPins,skippedCells:cells.length-available.length,skippedDetails,skippedGroups};}finally{this.initialRestorePending=false;this.restoringState=false}
 }
 saveState(key:string,storage:Pick<Storage,'setItem'>=localStorage){if(typeof key!=='string'||!key.trim())throw Error('State key required');storage.setItem(key,JSON.stringify(this.getState()))}
 async loadState(key:string,storage:Pick<Storage,'getItem'>=localStorage,options:GridRestoreOptions={}):Promise<GridStateResult<T>|null>{if(typeof key!=='string'||!key.trim())throw Error('State key required');const raw=storage.getItem(key);if(raw===null)return null;if(raw.length>200000)throw Error('Grid state too large');return this.restoreState(JSON.parse(raw),options)}
 hideColumn(field:Path<T>):void{this.showColumn(field,false)}
 private lockTarget(fieldOrIndex:Path<T>|number):Column<T>{
  const c=typeof fieldOrIndex==='number'?(Number.isSafeInteger(fieldOrIndex)&&fieldOrIndex>=0?this.columnModel[fieldOrIndex]:undefined):this.columnModel.find(c=>c.field===fieldOrIndex);
  if(!c)throw Error('Unknown column');return c
 }
 /** Programmatic legacy post callbacks; numeric index is canonical leaf order. */
 lockColumn(fieldOrIndex:Path<T>|number):void{const c=this.lockTarget(fieldOrIndex);this.changeColumnLock(c,true)}
 unlockColumn(fieldOrIndex:Path<T>|number):void{const c=this.lockTarget(fieldOrIndex);this.changeColumnLock(c,false)}
 private changeColumnLock(c:Column<T>,locked:boolean,user?:Popup):void{
  if(this.destroyed||this.blockDraft()||!this.columnModel.includes(c))return;
  if(user&&(!user.open||!user.node.isConnected||!this.columnLockMenu||c.lockable===false||c.hidden||this.editing||this.mutationPending||this.dataLayoutMode==='stacked'||!locked&&c.pinned!=='left'))return;
  const field=c.field,prior=c.pinned,next=locked?'left':false;
  if(prior===next)return;
  this.pinColumn(field,next);
  if(this.destroyed||!this.columnModel.includes(c)||c.pinned!==next)return;
  const event:GridColumnLockEvent<T>=Object.freeze({sender:this,column:this.copyColumn(c),field,locked,previousLocked:prior==='left',source:'menu'});
  if(user){
   const header=[...this.head.querySelectorAll<HTMLElement>('th.xv-th[data-field]')].find(th=>th.dataset.field===field);
   header?.querySelector<HTMLElement>('[data-xv-column-menu=true]')?.focus({preventScroll:true});
   try{(locked?this.opts.columnLock:this.opts.columnUnlock)?.call(this,event)}catch(error){this.report(error)}
  }
  this.columnEvent(locked?this.opts.onColumnLock:this.opts.onColumnUnlock,{field,side:next})
 }
 stickColumn(field:Path<T>|number,side:'left'|'right'='left'):void{
  const c=this.lockTarget(field);
  if(this.stickyMode){this.changeSticky(c,true);return}
  const prior=c.pinned;this.pinColumn(c.field,side);if(prior!==side&&c.pinned===side)this.columnEvent(this.opts.onColumnStick,{field:c.field,side})
 }
 unstickColumn(field:Path<T>|number):void{
  const c=this.lockTarget(field);
  if(this.stickyMode){this.changeSticky(c,false);return}
  const prior=c.pinned;this.pinColumn(c.field,false);if(prior&&c.pinned===false)this.columnEvent(this.opts.onColumnUnstick,{field:c.field,side:false})
 }
 private changeSticky(c:Column<T>,sticky:boolean,user?:Popup){
  if(this.destroyed||this.blockDraft()||!this.columnModel.includes(c)||!!c.sticky===sticky)return;
  if(!this.stickyMode||c.pinned||c.stickable!==true||this.dataLayoutMode==='stacked')return;
  if(user&&(!user.open||!user.node.isConnected||c.hidden||this.editing||this.mutationPending))return;
  const prior=!!c.sticky;c.sticky=sticky;this.buildHeader();
  const event:GridColumnStickyEvent<T>=Object.freeze({sender:this,column:this.copyColumn(c),field:c.field,sticky,previousSticky:prior,source:'menu'});
  if(user){[...this.head.querySelectorAll<HTMLElement>('th.xv-th[data-field]')].find(th=>th.dataset.field===c.field)?.querySelector<HTMLElement>('[data-xv-column-menu=true]')?.focus({preventScroll:true});try{(sticky?this.opts.columnStick:this.opts.columnUnstick)?.call(this,event)}catch(error){this.report(error)}}
  this.columnEvent(sticky?this.opts.onColumnStick:this.opts.onColumnUnstick,{field:c.field})
 }
 getStickyColumns(){return this.visible().filter(c=>c.sticky&&!c.pinned).map(c=>({field:c.field,effective:this.effectiveSticky.has(c.field)}))}
 /** Get the highlighted rendered elements, or replace the highlight using this Grid's record rows/cells. */
 highlight():HTMLElement[];
 highlight(elements:HTMLElement|readonly HTMLElement[]):HTMLElement[];
 highlight(elements?:HTMLElement|readonly HTMLElement[]):HTMLElement[]{
  if(this.destroyed)throw Error('Grid disposed');
  if(elements!==undefined){const list=Array.isArray(elements)?elements:[elements];if(list.length>10000)throw Error('Highlight exceeds 10,000 elements');
   const rows=new Set<string>(),cells=new Set<string>();
   for(const node of list){if(!(node instanceof HTMLElement)||!node.isConnected||node.closest('table')!==this.table)throw Error('Highlight requires rendered Grid record row/cell');
    const tr=node instanceof HTMLTableRowElement?node:node instanceof HTMLTableCellElement?node.parentElement:null;
    if(!(tr instanceof HTMLTableRowElement)||tr.parentElement!==this.body||!tr.dataset.rowKey||tr.dataset.xvPendingDelete)throw Error('Highlight requires rendered Grid record row/cell');
    if(node===tr)rows.add(tr.dataset.rowKey);else{const field=(node as HTMLTableCellElement).dataset.field;if(!field||!this.visible().some(c=>c.field===field))throw Error('Highlight requires data cell');cells.add(JSON.stringify([tr.dataset.rowKey,field]))}
   }this.highlightedRows=rows;this.highlightedCells=cells;this.paintHighlights()
  }
  const result:HTMLElement[]=[];for(const row of this.keyedItems()){if(row.hasAttribute('data-xv-highlight'))result.push(row);for(const td of row.cells)if(td.hasAttribute('data-xv-highlight'))result.push(td)}return result
 }
 clearHighlight():void{if(this.destroyed)return;this.highlightedRows.clear();this.highlightedCells.clear();this.paintHighlights()}
 private paintHighlights(){for(const tr of this.keyedItems()){const key=tr.dataset.rowKey!;const valid=!tr.dataset.xvPendingDelete;tr.toggleAttribute('data-xv-highlight',valid&&this.highlightedRows.has(key));for(const td of tr.cells)td.toggleAttribute('data-xv-highlight',valid&&!!td.dataset.field&&this.highlightedCells.has(JSON.stringify([key,td.dataset.field])))}}
 /** Selection aggregation is bounded to the verified current page; never fetches off-page rows. */
 getSelectionAggregates():GridSelectionSummary{
  const keys=this.selectionAggregateKeys,aggregates:GridSelectionAggregateValues={};const ids=this.opts.cellSelection?new Set([...this.selectedCells.values()].map(c=>c.id)):this.selected;
  const scoped=(this.nativeScopedCells||this.nativeScopedRows)&&(this.isVirtual||this.snapshot.query.group.length>0);if(this.destroyed||!keys.length||this.bindingDeferred||this.bindingPaused||scoped&&this.snapshot.offline||(!scoped&&(this.snapshot.loading||!this.snapshot.settled||this.snapshot.error||this.isVirtual)))return {aggregates,complete:false,unloadedRows:ids.size};let sourceRows:readonly T[];try{sourceRows=scoped?this.scopedCellRows():this.snapshot.data}catch{return {aggregates,complete:false,unloadedRows:ids.size}}
  const loaded=new Map<RowId,T>(),dupes=new Set<RowId>();for(const row of sourceRows){const id=this.dataSource.id(row);if(id===undefined)continue;if(loaded.has(id))dupes.add(id);else{const draft=this.dataSource.getDraft(id);if(draft?.kind!=='delete')loaded.set(id,draft?.row??row)}}
  for(const id of dupes)loaded.delete(id);
  const visible=this.visible(),fields=new Set(visible.map(c=>c.field));let count=0,numeric=0,sum=0,correction=0,min=Infinity,max=-Infinity,earliest=Infinity,latest=-Infinity,yes=0,no=0;
  const add=(value:unknown)=>{count++;if(typeof value==='number'&&Number.isFinite(value)){numeric++;min=Math.min(min,value);max=Math.max(max,value);const next=sum+value;correction+=Math.abs(sum)>=Math.abs(value)?(sum-next)+value:(value-next)+sum;sum=next}else if(value instanceof Date&&Number.isFinite(value.getTime())){earliest=Math.min(earliest,value.getTime());latest=Math.max(latest,value.getTime())}else if(value===true)yes++;else if(value===false)no++};
  let unloadedRows=0;for(const id of ids)if(!loaded.has(id))unloadedRows++;
  if(this.opts.cellSelection){for(const cell of this.selectedCells.values()){const row=loaded.get(cell.id);if(row&&fields.has(cell.field))add(getField(row,cell.field))}}
  else for(const id of ids){const row=loaded.get(id);if(row)for(const c of visible)add(getField(row,c.field))}
  const total=sum+correction,finiteTotal=Number.isFinite(total)?total:null,all:Record<GridSelectionAggregateName,number|Date|null>={count,sum:numeric?finiteTotal:null,average:numeric&&finiteTotal!==null?finiteTotal/numeric:null,min:numeric?min:null,max:numeric?max:null,earliest:earliest===Infinity?null:new Date(earliest),latest:latest===-Infinity?null:new Date(latest),isTrue:yes,isFalse:no};
  for(const name of keys)aggregates[name]=all[name];return {aggregates,complete:unloadedRows===0,unloadedRows}
 }
 private invalidateSelectionBar(){if(this.selectionBar){this.selectionBar.hidden=true;this.selectionBar.replaceChildren();this.selectionBarKey=undefined}}
 private paintSelectionBar(){const bar=this.selectionBar;if(!bar||this.selectionBarRendering||this.destroyed)return;if(this.bindingDeferred||this.bindingPaused||((this.nativeScopedCells||this.nativeScopedRows)&&(this.isVirtual||this.snapshot.query.group.length)?!this.currentBodyVerified()||this.snapshot.offline:this.snapshot.loading||!this.snapshot.settled||this.snapshot.error)){this.invalidateSelectionBar();return}
  const summary=this.getSelectionAggregates(),key=fingerprint(summary);if(key===this.selectionBarKey&&!bar.hidden)return;this.selectionBarKey=key;this.selectionBarRendering=true;bar.replaceChildren();bar.hidden=false;
  try{const render=this.opts.statusBarTemplate;if(render){const result=render(structuredClone(summary));if(result instanceof Node){if(result===bar||result.contains(bar)||this.element.contains(result))throw Error('Status template must return detached content');bar.append(result)}else if(typeof result==='string')bar.textContent=result;else throw Error('Status template must return text or Node')}
   else{const labels:Record<GridSelectionAggregateName,string>={count:'Số ô',sum:'Tổng',average:'Trung bình',min:'Min',max:'Max',earliest:'Sớm nhất',latest:'Muộn nhất',isTrue:'Đúng',isFalse:'Sai'};const number=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:10});for(const name of this.selectionAggregateKeys){const value=summary.aggregates[name],item=el('span','xv-selection-metric');item.append(el('span','xv-muted',labels[name]+': '),el('strong','',value instanceof Date?value.toLocaleString('vi-VN'):typeof value==='number'?number.format(value):'—'));bar.append(item)}}
   if(!summary.complete)bar.append(el('span','xv-selection-incomplete','Chỉ tính trang đã tải · '+summary.unloadedRows+' bản ghi ngoài trang'))
  }catch(error){bar.textContent='Không hiển thị được tổng hợp vùng chọn';this.report(error)}finally{this.selectionBarRendering=false}
 }
 /** DOM elements are only the currently rendered records, never all remote rows. */
 private keyedItems():HTMLTableRowElement[]{return [...this.body.rows].filter(r=>r.dataset.rowKey!==undefined)}
 /** Actual owned and currently bound record rows, excluding synthetic group/detail/spacer/placeholder rows. */
 items():HTMLTableRowElement[]{return [...this.body.rows].filter(r=>this.boundRecord(r)!==undefined)}
 private virtualUidScope():string|undefined{
  if(this.destroyed||this.bindingDeferred||this.bindingPaused||this.snapshot.offline||!this.element.isConnected)return;
  const grouped=this.activeRemoteGroupedVirtual(),flat=this.activeRemoteVirtual();if(!grouped&&!flat)return;
  const window=grouped?this.groupWindow!:this.window!;if(!window.loaded||window.error)return;
  return fingerprint([this.sourceEpoch,this.bindingEpoch,grouped,window.generation,this.dataSource.query])
 }
 private syncVirtualUids(){
  const scope=this.virtualUidScope();if(scope===undefined){this.virtualUids?.clear();return}
  const source=this.dataSource,rows=this.items(),counts=new Map<string,number>();
  for(const row of rows){const key=row.dataset.rowKey;if(key!==undefined)counts.set(key,(counts.get(key)??0)+1)}
  this.virtualUids??=new VirtualRecordUidLease<T>(source);
  const entries=rows.flatMap(row=>{
   const key=row.dataset.rowKey,index=Number(row.dataset.index),record=this.boundRecord(row);
   if(key===undefined||counts.get(key)!==1||record===undefined||source.id(record)===undefined)return [];
   let token:string|undefined;
   return [{key,assign:(uid:string)=>{token=uid;row.dataset.uid=uid},resolve:()=>{
    if(this.dataSource!==source||this.virtualUidScope()!==scope||!row.isConnected||row.dataset.uid!==token||row.dataset.rowKey!==key||Number(row.dataset.index)!==index||!this.verifiedVirtualNode(row,index,this.snapshot.query.group.length>0))return;
    const bound=this.boundRecord(row);if(bound===undefined||JSON.stringify([typeof source.id(bound),source.id(bound)])!==key)return;return bound
   }}]
  });this.virtualUids.replace(scope,entries)
 }
 private boundRecord(row:HTMLTableRowElement):T|undefined{
  if(this.destroyed||this.bindingDeferred||this.bindingPaused||row.parentElement!==this.body)return;
  const bound=this.boundRows.get(row);if(!bound||bound.epoch!==this.bindingEpoch)return;
  if(this.activeRemoteGroupedVirtual()){const entry=this.groupWindow?.get(Number(row.dataset.index));if(entry?.kind!=='record'||fingerprint(entry.data)!==fingerprint(bound.record))return}
  else if(this.activeRemoteVirtual()){const record=this.window?.get(Number(row.dataset.index));if(!record||fingerprint(record)!==fingerprint(bound.record))return}
  return bound.record
 }
 /** A detached snapshot of a rendered row, or lookup by stable typed ID. */
 dataItem(target:RowId|HTMLTableRowElement):T|undefined;
 dataItem(target:RowId|HTMLTableRowElement,options:DataRecordLookupOptions):RecordHandle<T>|undefined;
 dataItem(target:RowId|HTMLTableRowElement,options?:DataRecordLookupOptions):T|RecordHandle<T>|undefined{
  if(options!==undefined){
   recordModelRequested(options);
   if(this.destroyed||this.bindingDeferred||this.bindingPaused||this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual())return undefined;
   if(target instanceof HTMLTableRowElement){const row=this.boundRecord(target),id=row&&this.dataSource.id(row),uid=target.dataset.uid;if(id===undefined||!uid)return undefined;const model=this.dataSource.getByUid(uid,options);return model?.id===id?model:undefined}
   return this.dataSource.get(target,options)
  }
  if(target instanceof HTMLTableRowElement){const record=this.boundRecord(target);return record===undefined?undefined:structuredClone(record)}
  const id=target;const rendered=this.keyedItems().find(r=>r.dataset.rowKey===JSON.stringify([typeof id,id]));if(rendered&&this.activeRemoteGroupedVirtual()){const entry=this.groupWindow?.get(Number(rendered.dataset.index));return entry?.kind==='record'?structuredClone(entry.data):undefined}if(rendered&&this.activeRemoteVirtual()){const row=this.window?.get(Number(rendered.dataset.index));return row?structuredClone(row):undefined}return this.dataSource.get(id)}
 /** Only verified selected source records; never fetch an unvisited remote page. */
 selectedDataItems():T[];
 selectedDataItems(options:DataRecordLookupOptions):RecordHandle<T>[];
 selectedDataItems(options?:DataRecordLookupOptions):T[]|RecordHandle<T>[]{
  if(options!==undefined){
   recordModelRequested(options);
   return this.selectedKeyNames().flatMap(id=>{const model=this.dataItem(id,options);return model?[model]:[]})
  }
  if(this.destroyed||this.bindingDeferred||this.bindingPaused)return [];
  return this.selectedKeyNames().flatMap(id=>{const row=this.dataItem(id);return row?[row]:[]})
 }
 setSelection(ids:readonly RowId[]):void{if(this.bindingDeferred||this.bindingPaused||this.editEventActive)throw Error('Grid selection is suspended');if(!this.opts.selectable)throw Error('Selection disabled');if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'&&!(typeof id==='number'&&Number.isFinite(id)))||new Set(ids).size!==ids.length||this.opts.selectable==='single'&&ids.length>1)throw Error('Invalid selection');this.rowRangeAnchor=undefined;this.selected=new Set(ids);this.syncToolbarRecordTools();this.syncSelectionControls();this.opts.onSelectionChange?.(this.getSelection());this.schedule()}

 pinColumn(field:Path<T>,side:ColumnPin='left'){if(this.dataLayoutMode==='stacked'&&side!==false)throw Error('Stacked layout does not support pinned columns');if(this.blockDraft())return;const c=this.columnModel.find(c=>c.field===field);if(!c)throw Error('Unknown column');if(![false,'left','right'].includes(side))throw Error('Invalid pin side');if(c.pinned===side)return;c.pinned=side;c.locked=side==='left';if(side)c.sticky=false;this.buildHeader()}
 getPinnedColumns(){return this.visible().filter(c=>!!c.pinned).map(c=>({field:c.field,requested:c.pinned,effective:this.effectivePins.get(c.field)??false}))}
 private applyBandPins(pins:Map<Path<T>,{side:'left'|'right';offset:number;edge:boolean}>){for(const [cell,fields] of this.bandCells){const all=fields.map(f=>pins.get(f));const first=all[0];if(!first||!all.every(p=>p?.side===first.side)){delete cell.dataset.xvPin;delete cell.dataset.xvPinEdge;cell.style.removeProperty('left');cell.style.removeProperty('right');continue}const edge=first.side==='left'?all[0]!:all.at(-1)!;cell.dataset.xvPin=edge.side;cell.dataset.xvPinEdge=String(all.some(p=>p?.edge));cell.style[edge.side]=edge.offset+'px';cell.style[edge.side==='left'?'right':'left']=''}}
 private applyPinned(){if(this.destroyed)return;const cells=[...this.head.querySelectorAll<HTMLTableCellElement>('th.xv-th[data-field]')];const widths=new Map(cells.map(th=>[th.dataset.field!,th.getBoundingClientRect().width]));const cols=this.visible();if(!cols.some(c=>c.pinned||c.sticky)&&this.effectivePins.size===0&&this.effectiveSticky.size===0){this.applyBandPins(new Map());this.element.dataset.xvPinsCollapsed='false';this.pagerElement.querySelector('.xv-pin-note')?.remove();return}const available=Math.max(0,this.scroll.clientWidth-96);let used=0;const pins=new Map<Path<T>,{side:'left'|'right';offset:number;edge:boolean}>();const left=cols.filter(c=>c.pinned==='left'),right=cols.filter(c=>c.pinned==='right').reverse();let offset=0;for(const c of left){const w=widths.get(c.field)??c.width;if(used+w>available)break;pins.set(c.field,{side:'left',offset,edge:false});used+=w;offset+=w}offset=0;for(const c of right){const w=widths.get(c.field)??c.width;if(used+w>available)break;pins.set(c.field,{side:'right',offset,edge:false});used+=w;offset+=w}for(const side of ['left','right'] as const){const entries=[...pins].filter(([,p])=>p.side===side);if(entries.length)entries.at(-1)![1].edge=true}this.effectivePins=new Map([...pins].map(([field,p])=>[field,p.side]));
 const sticky=new Map<Path<T>,{left:number;right:number}>();let leftOffset=0,rightOffset=0;
 for(const c of cols){const pin=pins.get(c.field);if(pin?.side==='left')leftOffset+=widths.get(c.field)??c.width;if(pin?.side==='right')rightOffset+=widths.get(c.field)??c.width}
 const effective=cols.filter(c=>c.sticky&&!c.pinned&&(!this.snapshot.query.group.length||c!==cols[0])).filter(c=>{const width=widths.get(c.field)??c.width;if(used+width>available)return false;used+=width;return true});
 let preceding=leftOffset,remaining=rightOffset+effective.reduce((n,c)=>n+(widths.get(c.field)??c.width),0);
 for(const c of effective){const w=widths.get(c.field)??c.width;remaining-=w;sticky.set(c.field,{left:preceding,right:remaining});preceding+=w}
 this.effectiveSticky=new Set(sticky.keys());const suspended=cols.some(c=>c.pinned&&!pins.has(c.field)||c.sticky&&!sticky.has(c.field));this.element.dataset.xvPinsCollapsed=String(suspended);this.pagerElement.querySelector('.xv-pin-note')?.remove();if(suspended){const note=el('small','xv-pin-note','Tạm giảm cột ghim trên màn hẹp');note.setAttribute('role','status');this.pagerElement.append(note)}for(const cell of this.table.querySelectorAll<HTMLTableCellElement>('th[data-field],td[data-field]')){if(cell.closest('table')!==this.table)continue;const pin=pins.get(cell.dataset.field!),stick=sticky.get(cell.dataset.field!);delete cell.dataset.xvSticky;if(!pin){delete cell.dataset.xvPin;delete cell.dataset.xvPinEdge;cell.style.removeProperty('left');cell.style.removeProperty('right');if(stick){cell.dataset.xvSticky='true';cell.style.left=stick.left+'px';cell.style.right=stick.right+'px'}continue}cell.dataset.xvPin=pin.side;cell.dataset.xvPinEdge=String(pin.edge);cell.style[pin.side]=`${pin.offset}px`;cell.style[pin.side==='left'?'right':'left']=''}this.applyBandPins(pins)}
 getRowHeight(id:RowId){return this.rowHeights.get(id)??this.rowHeight}
 private resizeRowSet(sizes:ReadonlyMap<RowId,number>){
  if(!this.rowsResizable())throw Error('Manual row sizing requires non-virtual grid and resizable.rows=true');
  const {min,max}=this.rowLimits(),cap=clamp(this.resizeOptions().maxRowSizes??5000,1,10000),next=new Map<RowId,number>();
  for(const [id,height] of sizes){if(!stateId(id)||!Number.isFinite(height))throw Error('Invalid row height or ID');next.set(id,clamp(Math.round(height),min,max))}
  if(this.rowHeights.size+[...next.keys()].filter(id=>!this.rowHeights.has(id)).length>cap)throw Error('Maximum saved row sizes reached');
  const changed=[...next].filter(([id,height])=>this.getRowHeight(id)!==height);
  for(const [id,height] of next)this.rowHeights.set(id,height);
  for(const tr of this.body.rows){if(!tr.dataset.rowKey)continue;const id=JSON.parse(tr.dataset.rowKey)[1] as RowId;if(next.has(id))this.applyRowHeight(tr,next.get(id)!)}
  this.applyRowPins();const groups=new Map<number,RowId[]>();for(const [id,height] of changed){const ids=groups.get(height)??[];ids.push(id);groups.set(height,ids)}
  for(const [height,ids] of groups)this.rowEvent(this.opts.onRowResize,{ids,height})
 }
 resizeRow(id:RowId,height:number){this.resizeRowSet(new Map([[id,height]]));return this.getRowHeight(id)}
 private resizeSelection(id:RowId):RowId[]{
  if(!this.opts.selectable||this.opts.cellSelection||!this.selected.has(id))return [id];
  const ids:RowId[]=[];for(const tr of this.items()){const row=this.boundRecord(tr),key=row&&this.dataSource.id(row);if(key!==undefined&&this.selected.has(key)&&this.dataSource.getDraft(key)?.kind!=='delete')ids.push(key)}
  return ids.includes(id)?[...new Set(ids)]:[id]
 }
 resetRowHeight(id?:RowId){if(id===undefined)this.rowHeights.clear();else this.rowHeights.delete(id);for(const tr of this.body.rows)if(tr.dataset.rowKey){const pair=JSON.parse(tr.dataset.rowKey);this.applyRowHeight(tr,this.getRowHeight(pair[1]))}}
 autoFitRow(id:RowId){if(!this.rowsResizable())throw Error('Auto-fit row requires non-virtual row sizing');const tr=[...this.body.rows].find(row=>row.dataset.rowKey===JSON.stringify([typeof id,id]));if(!tr)throw Error('Row not currently rendered');let height=this.rowHeight;for(const content of tr.querySelectorAll<HTMLElement>('.xv-cell-content'))height=Math.max(height,content.scrollHeight+5);return this.resizeRow(id,height)}
 autoFitRows(){if(!this.rowsResizable())throw Error('Auto-fit row requires non-virtual row sizing');const ids=[...this.body.rows].filter(r=>r.dataset.rowKey).slice(0,500).map(r=>JSON.parse(r.dataset.rowKey!)[1] as RowId);for(const id of ids)this.autoFitRow(id);return ids.length}
 private applyRowHeight(tr:HTMLTableRowElement,height:number){tr.style.height=`${height}px`;tr.style.setProperty('--xv-current-row-height',`${height}px`);tr.querySelector('.xv-row-resizer')?.setAttribute('aria-valuenow',String(height))}
 private rowResizer(td:HTMLTableCellElement,id:RowId){
  const resize=el('span','xv-row-resizer');resize.tabIndex=0;resize.setAttribute('role','separator');resize.setAttribute('aria-orientation','horizontal');resize.setAttribute('aria-label',`Đổi chiều cao dòng ${id}`);const limits=this.rowLimits();resize.setAttribute('aria-valuemin',String(limits.min));resize.setAttribute('aria-valuemax',String(limits.max));resize.setAttribute('aria-valuenow',String(this.getRowHeight(id)));
  const valid=()=>!this.destroyed&&!this.editing&&!this.mutationPending&&resize.isConnected&&this.body.contains(resize)&&!this.bindingPaused&&!this.bindingDeferred;
  const apply=(ids:RowId[],height:number)=>this.resizeRowSet(new Map(ids.map(key=>[key,height])));
  resize.addEventListener('click',e=>e.stopPropagation());
  resize.addEventListener('pointerdown',e=>{if(e.button!==0||!valid())return;e.preventDefault();e.stopPropagation();const origin=e.clientY,height=this.getRowHeight(id),ids=this.resizeSelection(id),source=this.dataSource,epoch=this.bindingEpoch;resize.setPointerCapture(e.pointerId);
   const move=(ev:PointerEvent)=>{if(ev.pointerId!==e.pointerId||!valid()||source!==this.dataSource||epoch!==this.bindingEpoch)return;try{apply(ids,height+ev.clientY-origin)}catch(error){this.report(error)}};
   const stop=()=>{resize.removeEventListener('pointermove',move);resize.removeEventListener('pointerup',stop);resize.removeEventListener('pointercancel',stop);resize.removeEventListener('lostpointercapture',stop)};
   resize.addEventListener('pointermove',move);resize.addEventListener('pointerup',stop);resize.addEventListener('pointercancel',stop);resize.addEventListener('lostpointercapture',stop)
  });
  resize.addEventListener('dblclick',e=>{e.stopPropagation();if(!valid())return;try{const ids=this.resizeSelection(id),sizes=new Map<RowId,number>();for(const key of ids){const tr=[...this.body.rows].find(row=>row.dataset.rowKey===JSON.stringify([typeof key,key]));if(!tr)continue;let height=this.rowHeight;for(const content of tr.querySelectorAll<HTMLElement>('.xv-cell-content'))height=Math.max(height,content.scrollHeight+5);sizes.set(key,height)}this.resizeRowSet(sizes)}catch(error){this.report(error)}});
  resize.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();if(!valid())return;try{apply(this.resizeSelection(id),this.getRowHeight(id)+(e.key==='ArrowDown'?8:-8))}catch(error){this.report(error)}}});td.append(resize)
 }
 private syncHeader(){for(const th of this.head.querySelectorAll<HTMLTableCellElement>('th[data-field]')){const field=th.dataset.field;const item=this.snapshot.query.sort.find(s=>s.field===field);th.setAttribute('aria-sort',item?item.dir==='asc'?'ascending':'descending':'none');const title=th.querySelector('.xv-column-label');title?.querySelector('svg')?.remove();if(item)title?.append(icon(item.dir==='asc'?'sortAsc':'sortDesc'));th.classList.toggle('xv-filtered',this.filterMap.has(field!))}}
 private readonly filterConfig:ReturnType<typeof normalizeGridFilter>;
 private primitiveFilter(c:Column<T>,raw:string):Primitive{if(c.type==='number')return raw.trim()&&Number.isFinite(+raw)?+raw:undefined;if(c.type==='boolean')return raw==='true'?true:raw==='false'?false:undefined;if(c.type==='date'||c.type==='datetime')return parseDate(raw,'dd/MM/yyyy',c.type==='datetime')??undefined;return raw;}
 private fieldAppearance(c:Column<T>):InputAppearanceOptions{return {...this.inputAppearance,...c.inputAppearance}}
 private fieldChoiceMessages(c:Column<T>):ChoiceMessages|undefined{return this.choiceMessages||c.choiceMessages?{...this.choiceMessages,...c.choiceMessages}:undefined}
 /** Grid owns label, requiredness, original typed value, and callback. */
 private dateControl(c:Column<T>,host:HTMLElement,value:unknown,label:string,kind:'editor'|'filter',onChange?:(value:Date|null,event:DateChangeEvent)=>void,adaptiveMode=this.adaptiveMode){
  const config=kind==='editor'?c.dateEditor:c.dateFilter,factory=c.type==='date'?createDatePicker:createDateTimePicker;
  const messages=mergeDateMessages(this.dateMessages,c.dateMessages,config?.messages);
  const w=factory(host,{...this.fieldAppearance(c),...config,messages,adaptiveMode,value:null,label,allowEmpty:kind==='filter'||!c.required,onChange});
  if(config)w.element.dataset.xvRetainDateValidation='true';
  let original:Date|null=null,normalized:Date|null=null,invalid=false;
  if(value!==null&&value!==undefined){try{if(!(value instanceof Date)||!Number.isFinite(Date.prototype.getTime.call(value)))throw TypeError('Invalid original date');original=new Date(Date.prototype.getTime.call(value));w.setValue(original);normalized=w.value()}catch{invalid=true;original=null;w.setValue(null);const message=el('span','xv-validation',kind==='editor'?'Giá trị ngày hiện tại không hợp lệ với cấu hình. Hủy chỉnh sửa để giữ nguyên.':'Điều kiện ngày hiện tại nằm ngoài cấu hình. Chọn giá trị mới hoặc xóa lọc.');message.setAttribute('role','alert');host.append(message);if(kind==='editor')w.setReadonly(true)}}
  const get=()=>{const current=w.value();return original&&normalized&&current&&+current===+normalized?new Date(original):current};
  return {w,get,invalid,valid:()=>{if(invalid&&kind==='editor')return false;w.input.dispatchEvent(new Event('change',{bubbles:true}));return w.valid()}}
 }
 /** Numeric filter shares the native widget but never silently rounds a query threshold. */
 private numericFilterControl(c:Column<T>,host:HTMLElement,value:unknown,label:string,onChange?:(value:number|null,event:import('./numeric.js').NumericChangeEvent)=>void){
  const config=c.numericFilter!,w=createNumericTextBox(host,{...this.fieldAppearance(c),...config,value:null,label,placeholder:label.startsWith('Lọc ')?'Lọc…':'Giá trị',allowEmpty:true,spinners:config.spinners??config.spinner??false,restrictDecimals:true,rejectRoundedInput:true,autoAdjust:false,onChange});
  w.element.dataset.xvRetainNumericValidation='true';let invalid=false;if(value!==undefined&&value!==null){try{if(typeof value!=='number')throw Error('Non-numeric threshold');w.setValue(value);if(w.value()!==value)throw Error('Inexact numeric threshold')}catch{invalid=true;w.setValue(null);const note=el('span','xv-validation','Điều kiện số hiện tại không biểu diễn chính xác. Nhập giá trị mới hoặc xóa lọc.');note.setAttribute('role','alert');host.append(note)}}
  return {w,invalid,read:()=>{w.input.dispatchEvent(new Event('change',{bubbles:true}));return w.valid()?w.value()??undefined:undefined}}
 }
 private buildInlineFilter(host:HTMLElement,c:Column<T>){const appearance=this.fieldAppearance(c);const f=this.filterMap.get(c.field);const current=f&&!('filters' in f)?f.value:undefined;const allowed=this.filterConfig.operators[c.type].filter(([op])=>!unaryFilterOps.has(op)),preferred=c.type==='string'?'contains':'eq',operator=allowed.find(([op])=>op===preferred)?.[0]??allowed[0]?.[0];if(!operator){host.append(el('span','xv-muted','Dùng bộ lọc menu'));return}const apply=(raw:string)=>{const value=this.primitiveFilter(c,raw);if(raw===''||value===undefined)this.commitColumnFilter(c.field,null);else this.commitColumnFilter(c.field,{field:c.field,operator,value});};const call=debounce(apply,this.opts.debounceMs??300);this.cancels.push(call.cancel);
 const rowSuggestion=this.distinctFilterSuggestions(c,'row');
 if(rowSuggestion){
  // Separate filter debouncing from the suggestion read. The value selecting and
  // native input paths may both fire; don't issue a second identical Grid read.
  let active=true,composing=false,draft=current==null?'':textValue(current,c.type);
  const submit=debounce((raw:string)=>{
   if(!active||this.destroyed)return;const value=this.primitiveFilter(c,raw),next:Filter<T>|null=raw===''||value===undefined?null:{field:c.field,operator,value};
   if(fingerprint(this.filterMap.get(c.field)??null)===fingerprint(next))return;
   this.commitColumnFilter(c.field,next);
  },this.opts.debounceMs??300);
  this.cancels.push(submit.cancel);
  const edit=(raw:string)=>{if(!active)return;draft=raw;submit(raw)};
  const widget=createAutoComplete(host,{...appearance,...rowSuggestion,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,value:draft,label:`Lọc ${c.title}`,placeholder:'Lọc…',debounceMs:this.opts.debounceMs,clearButton:true,onChange:edit,onSelecting:event=>{
   if(!rowSuggestion.onSelecting?.()){widget.close();this.report(Error('Bộ lọc đã thay đổi. Hãy tìm lại giá trị.'));return false}
   if(typeof event.dataItem?.value!=='string')return false;
   // Selecting a previously committed option may not emit onChange. Capture
   // its verified value before the widget closes, then coalesce normal change.
   edit(event.dataItem.value);return true
  },onClose:()=>{if(active&&widget.value()!==draft)widget.setValue(draft)}});
  widget.element.querySelector('.xv-choice-clear')?.addEventListener('click',()=>edit(''),{capture:true});
  widget.input.addEventListener('compositionstart',()=>{composing=true;submit.cancel()});
  widget.input.addEventListener('compositionend',()=>{composing=false;edit(widget.input.value)});
  widget.input.addEventListener('input',e=>{if(!composing&&!(e instanceof InputEvent&&e.isComposing))edit(widget.input.value)});
  this.filterWidgets.push({destroy:()=>{active=false;submit.cancel();widget.destroy()}});
  return
 }
 if(c.items||c.suggestions){const widget=createAutoComplete(host,{...appearance,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,items:c.items,read:c.suggestions,value:current==null?'':textValue(current,c.type),label:`Lọc ${c.title}`,placeholder:'Lọc…',debounceMs:this.opts.debounceMs,onChange:raw=>call(raw)});widget.input.addEventListener('input',()=>call(widget.input.value));this.filterWidgets.push(widget);return}if(c.type==='date'||c.type==='datetime'){const {w,invalid}=this.dateControl(c,host,current,`Lọc ${c.title}`,'filter',(v,event)=>{const accepted=this.commitColumnFilter(c.field,v?{field:c.field,operator,value:v}:null);if(!accepted&&c.dateFilter)w.setValue(event.previous);else if(accepted&&invalid)queueMicrotask(()=>{if(!this.destroyed&&host.isConnected)this.buildHeader()})});if(invalid)host.append(button('Xóa lọc',()=>{if(this.commitColumnFilter(c.field,null))this.buildHeader()}));this.filterWidgets.push(w);return}if(c.type==='number'&&c.numericFilter){const {w,invalid}=this.numericFilterControl(c,host,current,'Lọc '+c.title,(value,event)=>{const accepted=this.commitColumnFilter(c.field,value===null?null:{field:c.field,operator,value});if(!accepted)w.setValue(event.previous);else if(invalid)queueMicrotask(()=>{if(!this.destroyed&&host.isConnected)this.buildHeader()})});if(invalid)host.append(button('Xóa lọc',()=>{if(this.commitColumnFilter(c.field,null))this.buildHeader()}));this.filterWidgets.push(w);return}if(c.type==='boolean'){if(c.choiceFilter){
  const w=createDropDownList(host,{...appearance,...c.choiceFilter,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,items:[{label:'Có',value:'true'},{label:'Không',value:'false'}],value:current===true?'true':current===false?'false':null,label:`Lọc ${c.title}`,onChange:(v,event)=>{
   let accepted=false;try{accepted=this.commitColumnFilter(c.field,v===null?null:{field:c.field,operator,value:v==='true'})}catch(error){this.report(error)}finally{if(!accepted&&w.element.isConnected&&!this.destroyed)w.setValue(event.previous)}
  }});this.filterWidgets.push(w);return
 }const w=createDropDownList(host,{...appearance,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,items:[{label:'Tất cả',value:''},{label:'Có',value:'true'},{label:'Không',value:'false'}],value:current===undefined?'':String(current),label:`Lọc ${c.title}`,onChange:v=>call(String(v??''))});this.filterWidgets.push(w);return}const input=el('input','xv-input xv-filter-input');input.setAttribute('aria-label',`Lọc ${c.title}`);input.placeholder='Lọc…';input.value=current==null?'':textValue(current,c.type);applyInputAppearance(input,input,appearance,c.type==='number'?'decimal':undefined);let composing=false;input.addEventListener('compositionstart',()=>composing=true);input.addEventListener('compositionend',()=>{composing=false;call(input.value)});input.addEventListener('input',()=>{if(!composing)call(input.value)});host.append(input)}
 private applyQuery(patch:Partial<Query<T>>,userEvent=true,expandedGroups?:readonly GridGroupPath<T>[][],onGroupRestoreCommitted?:()=>void){
 if(!this.dataSource.online()||this.dataSource.hasOfflineChanges()){this.report(Error('Giải quyết dữ liệu ngoại tuyến trước khi đổi truy vấn'));return Promise.resolve(this.snapshot)}
 if(this.blockDraft()||this.destroyed||this.queryEventActive)return Promise.resolve(this.snapshot);
 const initialSource=this.dataSource,before=initialSource.query;
 if(userEvent){
  let veto=false;const preventDefault=()=>{veto=true};this.queryEventActive=true;
  try{
   if(patch.sort&&fingerprint(patch.sort)!==fingerprint(before.sort)&&this.opts.onSort?.({sort:structuredClone(patch.sort),previous:structuredClone(before.sort),preventDefault})===false)veto=true;
   if(!veto&&patch.group&&fingerprint(patch.group)!==fingerprint(before.group)&&this.opts.onGroup?.({group:structuredClone(patch.group),previous:structuredClone(before.group),preventDefault})===false)veto=true;
   if(!veto&&(patch.offset!==undefined||patch.take!==undefined)){const pageSize=patch.take??before.take,page=Math.floor((patch.offset??(patch.take!==undefined?0:before.offset))/pageSize)+1,previousPage=Math.floor(before.offset/before.take)+1;if((page!==previousPage||pageSize!==before.take)&&this.opts.onPage?.({page,pageSize,previousPage,previousPageSize:before.take,preventDefault})===false)veto=true}
  }catch(e){this.report(e);veto=true}finally{this.queryEventActive=false}
  if(veto||this.destroyed||this.editing||this.dataSource!==initialSource||fingerprint(this.dataSource.query)!==fingerprint(before))return Promise.resolve(this.snapshot);
 }
 const source=this.dataSource,futureGroup=patch.group??source.query.group,promise=source.setQuery(patch,{read:!(this.window&&!futureGroup.length||this.groupWindow&&futureGroup.length),...(expandedGroups!==undefined?{expandedGroups,onGroupRestoreCommitted}:{})});return source.inPlaceSort&&userEvent?promise.catch(error=>{if(!this.destroyed&&this.dataSource===source)this.report(error);return source.snapshot}):promise
}
 private composedFilter(exclude?:Path<T>):Filter<T>|null{
  const list:Filter<T>[]=[...(this.baseFilter?[this.baseFilter]:[]),...[...this.filterMap].filter(([field])=>field!==exclude).map(([,value])=>value)];
  if(this.searchTerm){const config=typeof this.opts.search==='object'?this.opts.search:{},fields=config.fields??this.columnModel.filter(c=>c.type==='string'&&c.filterable!==false).map(c=>c.field);if(fields.length)list.push({logic:'or',filters:fields.map(field=>({field,operator:'contains',value:this.searchTerm}))})}
  return list.length?{logic:'and',filters:list}:null;
 }
 private applyGridFilters(){const filter=this.composedFilter();this.ownFilterKey=JSON.stringify(filter);return this.applyQuery({filter})}
 setColumnFilter(field:Path<T>,f:Filter<T>|null):boolean{
  const accepted=this.commitColumnFilter(field,f);
  // Public API changes must synchronize the opted-in native date row input;
  // preserve existing live row draft/selection behavior for internal calls.
  if(accepted&&(this.filterMode==='row'||this.filterMode==='both')&&this.columnModel.some(c=>c.field===field&&(c.dateFilter||c.numericFilter)))this.buildHeader();
  return accepted
 }
 private commitColumnFilter(field:Path<T>,f:Filter<T>|null):boolean{if(this.blockDraft())return false;if(!this.columnModel.some(c=>c.field===field))throw new Error('Unknown column');if(this.opts.onFilter?.({field,filter:structuredClone(f)})===false)return false;this.distinctSelections.delete(field);if(f)this.filterMap.set(field,f);else this.filterMap.delete(field);void this.applyGridFilters();return true}
 private distinctEnabled(c:Column<T>){return c.distinct!==false&&c.filterable!==false&&(this.dataSource.remote?typeof c.distinct==='function':!!(c.distinct||this.opts.distinctFilters))}
 getDistinctSelection(field:Path<T>):DistinctValue[]{return structuredClone(this.distinctSelections.get(field)??[])}
 async getDistinctValues(field:Path<T>,options:{term?:string;offset?:number;take?:number}={},signal:AbortSignal=new AbortController().signal):Promise<DistinctResult>{if(this.destroyed)throw Error('Grid disposed');const c=this.columnModel.find(c=>c.field===field);if(!c||!this.distinctEnabled(c))throw Error('Distinct filter unavailable');const q:DistinctQuery<T>={field,filter:structuredClone(this.composedFilter(field)),term:options.term??'',offset:options.offset??0,take:options.take??50};if(typeof q.term!=='string'||q.term.length>200||!Number.isSafeInteger(q.offset)||q.offset<0||!Number.isSafeInteger(q.take)||q.take<1||q.take>100)throw Error('Invalid distinct query');signal.throwIfAborted();const result=this.dataSource.remote?await (c.distinct as DistinctRead<T>)(structuredClone(q),signal):collectDistinct(this.dataSource.rows,q,this.dataSource.accentFoldingFiltering);signal.throwIfAborted();return validateDistinct(result,q as DistinctQuery<unknown>)}
 setDistinctFilter(field:Path<T>,values:readonly DistinctValue[]):boolean{if(this.blockDraft())return false;const c=this.columnModel.find(c=>c.field===field);if(!c||!this.distinctEnabled(c))throw Error('Distinct filter unavailable');const f=distinctFilter<T>(field,values);if(this.opts.onFilter?.({field,filter:structuredClone(f)})===false)return false;if(f){this.filterMap.set(field,f);this.distinctSelections.set(field,structuredClone([...values]))}else{this.filterMap.delete(field);this.distinctSelections.delete(field)}void this.applyGridFilters();this.buildHeader();return true}
 private renderDistinct(p:Popup,c:Column<T>,back:()=>void,guard=()=>this.menuActionAllowed(p)){this.clearMenuWidgets(p);const node=p.node;node.classList.add('xv-distinct-open');node.replaceChildren(button('‹ Lọc '+c.title,back,'xv-menu-action xv-menu-back'));const panel=el('div','xv-distinct-panel'),input=el('input','xv-input');input.type='search';input.placeholder='Tìm giá trị…';input.maxLength=200;input.setAttribute('aria-label','Tìm giá trị '+c.title);panel.append(input);const selection=new Map(this.getDistinctSelection(c.field).map(v=>[distinctKey(v),v]));const list=el('div','xv-distinct-list'),status=el('div','xv-distinct-status xv-muted'),actions=el('div','xv-distinct-actions');list.setAttribute('role','group');list.setAttribute('aria-label','Giá trị lọc');status.setAttribute('role','status');const selectedText=el('div','xv-distinct-selected');let items:DistinctResult['items']=[],total=0,offset=0,active=true,generation=0,request:AbortController|undefined,loading=false,failed=false;const take=50;
 const all=el('input');all.type='checkbox';all.setAttribute('aria-label','Chọn tất cả trên trang này');const allLabel=el('label','xv-check-row xv-distinct-all');allLabel.append(all,document.createTextNode('Tất cả trang này'));panel.append(allLabel,list,status,selectedText,actions);const prev=button('‹ Trang trước',()=>{offset=Math.max(0,offset-take);void load()},'xv-btn'),next=button('Trang sau ›',()=>{offset+=take;void load()},'xv-btn'),apply=button('Lọc',()=>{if(!guard())return;try{if(this.setDistinctFilter(c.field,[...selection.values()]))p.hide()}catch(e){this.report(e)}},'xv-btn xv-primary'),clear=button('Xóa lọc',()=>{if(!guard())return;try{if(this.setDistinctFilter(c.field,[]))p.hide()}catch(e){this.report(e)}},'xv-btn'),clearSelection=button('Bỏ chọn',()=>{selection.clear();paintChecks()},'xv-btn'),retry=button('Thử lại',()=>void load(),'xv-btn');actions.append(prev,next,clearSelection,apply,clear,retry);node.append(panel);
 const paintChecks=()=>{for(const row of list.querySelectorAll<HTMLInputElement>('input[data-key]'))row.checked=selection.has(row.dataset.key!);const n=items.filter(item=>selection.has(distinctKey(item.value))).length;all.checked=!!items.length&&n===items.length;all.indeterminate=n>0&&n<items.length;all.disabled=loading||failed||!items.length;apply.disabled=!selection.size||loading||failed;clearSelection.disabled=!selection.size;selectedText.textContent='Đã chọn '+selection.size+' / 100 giá trị';prev.disabled=loading||offset===0;next.disabled=loading||failed||offset+take>=total;retry.hidden=!failed};
 all.addEventListener('change',()=>{const checked=all.checked;const additions=items.filter(x=>!selection.has(distinctKey(x.value)));if(checked&&selection.size+additions.length>100){status.textContent='Tối đa 100 giá trị được chọn.';paintChecks();return}for(const item of items){const key=distinctKey(item.value);if(checked)selection.set(key,item.value);else selection.delete(key)}paintChecks()});
 const render=()=>{list.replaceChildren();for(const item of items){const key=distinctKey(item.value),label=el('label','xv-check-row xv-distinct-item'),check=el('input');check.type='checkbox';check.dataset.key=key;check.setAttribute('aria-label',(item.label??distinctLabel(item.value))+' · '+distinctType(item.value));check.addEventListener('change',()=>{if(check.checked){if(selection.size>=100&&!selection.has(key)){status.textContent='Tối đa 100 giá trị được chọn.';check.checked=false;return}selection.set(key,item.value)}else selection.delete(key);paintChecks()});const text=el('span','xv-distinct-text'),value=el('span','xv-distinct-value',item.label??distinctLabel(item.value));value.title=distinctLabel(item.value)+' · '+distinctType(item.value);text.append(value);if(typeof item.value!=='string'||items.some(other=>other!==item&&(other.label??distinctLabel(other.value))===(item.label??distinctLabel(item.value))))text.append(el('small','xv-distinct-type',distinctType(item.value)));const count=el('small','xv-distinct-count',String(item.count));label.append(check,text,count);list.append(label)}if(!items.length&&!failed)list.append(el('p','xv-muted','Không có giá trị phù hợp'));paintChecks();p.position()};
 const load=async()=>{const id=++generation;request?.abort();request=new AbortController();const signal=request.signal;loading=true;failed=false;items=[];list.replaceChildren();status.textContent='Đang tải giá trị…';paintChecks();try{const result=await this.getDistinctValues(c.field,{term:input.value,offset,take},signal);if(!active||id!==generation||signal.aborted)return;items=result.items;total=result.total;status.textContent=total?`${offset+1}–${offset+items.length} / ${total} giá trị`:'0 giá trị';}catch(error){if(!active||id!==generation||signal.aborted)return;failed=true;status.textContent=error instanceof Error?error.message:'Không tải được giá trị';}finally{if(active&&id===generation&&!signal.aborted){loading=false;render()}}};
 const delayed=debounce(()=>{offset=0;void load()},this.opts.debounceMs??300);let composing=false;const changed=()=>{request?.abort();generation++;offset=0;items=[];loading=true;failed=false;list.replaceChildren();status.textContent='Đang tìm…';paintChecks();delayed()};input.addEventListener('compositionstart',()=>{composing=true;delayed.cancel()});input.addEventListener('compositionend',()=>{composing=false;changed()});input.addEventListener('input',()=>{if(!composing)changed()});this.menuWidgets.set(p,[{destroy:()=>{active=false;generation++;request?.abort();delayed.cancel();node.classList.remove('xv-distinct-open')}}]);this.opts.onFilterMenuInit?.({field:c.field,host:panel,mode:'distinct'});this.opts.onFilterMenuOpen?.({field:c.field,host:panel,mode:'distinct'});void load();input.focus({preventScroll:true})
 }
 clearFilters(){if(this.blockDraft())return;this.filterMap.clear();this.distinctSelections.clear();this.baseFilter=null;this.searchTerm='';if(this.searchInput)this.searchInput.value='';void this.applyGridFilters();this.buildHeader()}
 search(term:string):Promise<DataSnapshot<T>>{if(this.blockDraft())return Promise.resolve(this.snapshot);if(typeof term!=='string'||term.length>1000)throw Error('Invalid search term');this.searchTerm=term.trim();if(this.searchInput&&this.searchInput.value!==term)this.searchInput.value=term;return this.applyGridFilters()}
 getSearch():string{return this.searchTerm}
 private aiColumns():GridAIColumn<T>[]{return this.columnModel.filter(c=>!c.hidden&&statePath(c.field)).map(c=>({field:c.field,title:c.title,type:c.type,sortable:this.opts.sortable!==false&&c.sortable!==false,filterable:this.filterMode!=='none'&&c.filterable!==false,groupable:this.grouping.enabled&&columnGroupEnabled(c.groupable)}))}
 /** Metadata-only request. Never sends data or initiates a network request. */
 getAIRequest(prompt:string):GridAIRequest<T>{if(this.destroyed)throw Error('Grid disposed');if(typeof prompt!=='string'||!prompt.trim()||prompt.length>2000)throw Error('Invalid AI prompt');return {role:'user',contents:[{$type:'text',text:prompt.trim()}],columns:this.aiColumns()}}
 /** Validate all commands before an explicit, single-use apply. Existing filters are never removed by AI. */
 handleAIResponse(response:unknown):GridAIPreview<T>{
  if(this.destroyed||this.isVirtual||this.editing||this.mutationPending||this.blockDraft()||this.dataSource.hasChanges()||!this.dataSource.online()||!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)throw Error('AI query unavailable while Grid is busy or virtual');
  const source=this.dataSource,epoch=this.sourceEpoch,binding=this.bindingEpoch,before=source.query,columns=this.aiColumns(),key=fingerprint(before),columnKey=fingerprint(columns),plan=planGridAI(response,columns,before,this.opts.pageable!==false,typeof this.opts.sortable==='object'&&this.opts.sortable.mode==='multiple');
  validateIndependentQuery(plan.query);
  const same=()=>!this.destroyed&&this.sourceEpoch===epoch&&this.bindingEpoch===binding&&this.dataSource===source&&fingerprint(source.query)===key&&fingerprint(this.aiColumns())===columnKey&&!this.editing&&!this.mutationPending&&!this.blockDraft()&&!source.hasChanges()&&source.online()&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error;
  let used=false;
  return {message:plan.message,query:structuredClone(plan.query),apply:async()=>{
   if(used||!same())return false;used=true;
   for(const field of plan.fields){if(this.opts.onFilter?.({field,filter:structuredClone(plan.patch.filter??null)})===false||!same())return false}
   const result=await this.applyQuery(plan.patch);
   return !this.destroyed&&this.sourceEpoch===epoch&&this.dataSource===source&&result.settled&&!result.error&&fingerprint(result.query)===fingerprint(plan.query);
  }};
 }

 private aiAvailable(){return !this.destroyed&&!this.isVirtual&&!this.editing&&!this.mutationPending&&!this.bindingDeferred&&!this.bindingPaused&&!this.queryEventActive&&!this.editEventActive&&!this.dataSource.hasChanges()&&this.dataSource.online()&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error}
 private openSmartPanel(smart:boolean){
  if(this.aiPanel){this.aiPanel.dialog.querySelector<HTMLElement>('textarea')?.focus();return}
  const config=smart?this.smartConfig:undefined,provider=smart?config?.ai:this.aiConfig;if(smart&&!config||!smart&&!provider)return;
  if(this.destroyed||this.editing||this.mutationPending||this.blockDraft()||!this.dataSource.online()||this.dataSource.hasChanges())return;
  const dialog=el('dialog','xv-dialog xv-grid-ai-dialog');const head=el('div','xv-dialog-header'),label=el('h2','',smart?'SmartBox':provider?.title??'Trợ lý AI'),titleId=uid('xv-ai-title');label.id=titleId;dialog.setAttribute('aria-labelledby',titleId);head.append(label);
  const content=el('div','xv-ai-content'),modes=el('div','xv-ai-modes'),hint=el('p','xv-ai-hint'),prompt=el('textarea','xv-input xv-ai-prompt'),suggestions=el('div','xv-ai-suggestions'),status=el('p','xv-ai-status'),previewHost=el('div','xv-ai-preview'),actions=el('div','xv-dialog-actions xv-ai-actions');
  prompt.rows=3;status.setAttribute('role','status');status.setAttribute('aria-live','polite');previewHost.hidden=true;let mode:GridSmartBoxMode=config?.mode??'AIAssistant',request:AbortController|undefined,preview:GridAIPreview<T>|undefined,validPreview:()=>boolean=()=>false,applying=false,closed=false,generation=0;
  const focusAnchor=()=>{const b=this.toolbar.querySelector<HTMLElement>(smart?'[data-xv-smart-box]':'[data-xv-ai-assistant]');if(b?.isConnected&&!('disabled'in b&&b.disabled))b.focus({preventScroll:true});else this.scroll.focus({preventScroll:true})};
  const reset=(message='')=>{generation++;request?.abort();request=undefined;preview=undefined;validPreview=()=>false;previewHost.replaceChildren();previewHost.hidden=true;status.textContent=message||(mode==='AIAssistant'?this.messages.ai?.outputPlaceholder??'':'');submit.disabled=false;submit.textContent=mode==='Search'?'Tìm kiếm':'Gửi yêu cầu';confirm.disabled=true;confirm.hidden=true;dialog.removeAttribute('aria-busy')};
  const close=(restore=true)=>{if(closed)return;closed=true;generation++;request?.abort();request=undefined;viewport?.removeEventListener('resize',position);viewport?.removeEventListener('scroll',position);if(dialog.open)dialog.close();dialog.remove();if(this.aiPanel?.dialog===dialog)this.aiPanel=undefined;if(restore&&!this.destroyed)focusAnchor()};
  const invalidate=()=>{if(!applying&&(request||preview))reset('Dữ liệu đã đổi. Hãy gửi lại yêu cầu.')};
  const submit=button('Gửi yêu cầu',()=>void run(),'xv-btn xv-primary'),confirm=button('Áp dụng truy vấn',()=>void apply(),'xv-btn xv-primary');confirm.hidden=true;confirm.disabled=true;
  const cancel=button('Đóng',()=>close());head.append(iconButton('close','Đóng trợ lý',()=>close()));actions.append(cancel,submit,confirm);
  const modeButtons:HTMLButtonElement[]=[];const makeMode=(m:GridSmartBoxMode,name:string)=>{const b=button(name,()=>switchMode(m),'xv-btn xv-ai-mode');b.dataset.mode=m;b.setAttribute('aria-pressed','false');modeButtons.push(b);modes.append(b)};
  if(config?.search)makeMode('Search','Tìm kiếm');if(config?.ai)makeMode('AIAssistant','Trợ lý AI');modes.hidden=modeButtons.length<2;modes.setAttribute('role','group');modes.setAttribute('aria-label','Chế độ SmartBox');
  const switchMode=(m:GridSmartBoxMode)=>{if(applying)return;reset();mode=m;status.textContent=m==='AIAssistant'?this.messages.ai?.outputPlaceholder??'':'';for(const b of modeButtons)b.setAttribute('aria-pressed',String(b.dataset.mode===m));prompt.value=m==='Search'?this.getSearch():'';prompt.maxLength=m==='Search'?1000:2000;prompt.placeholder=m==='Search'?config?.placeholder??'Nhập từ khóa…':provider?.placeholder??config?.placeholder??this.messages.ai?.promptPlaceholder??'Bạn muốn xem dữ liệu nào?';prompt.setAttribute('aria-label',m==='Search'?'Từ khóa tìm kiếm':'Yêu cầu AI');hint.textContent=m==='Search'?'Tìm theo trường đã cấu hình trong bảng.':'Chỉ gửi nội dung yêu cầu và thông tin cột tới provider của ứng dụng. Xem trước truy vấn rồi xác nhận.';submit.textContent=m==='Search'?'Tìm kiếm':'Gửi yêu cầu';suggestions.replaceChildren();if(m==='AIAssistant')for(const text of provider?.promptSuggestions??[]){suggestions.append(button(text,()=>{reset();prompt.value=text;prompt.focus()},'xv-btn xv-ai-suggestion'))}suggestions.hidden=!suggestions.childElementCount;prompt.focus({preventScroll:true})};
  const run=async()=>{if(applying||closed)return;reset();if(mode==='Search'){if(!this.dataSource.online()||this.dataSource.hasChanges()||this.blockDraft()){status.textContent='Chưa thể tìm kiếm.';return}applying=true;submit.disabled=true;try{const term=prompt.value.trim(),result=await this.search(term);if(!closed){if(result.error){status.textContent='Tìm kiếm thất bại.';submit.disabled=false}else close()}}catch{if(!closed){status.textContent='Tìm kiếm thất bại.';submit.disabled=false}}finally{applying=false}return}
   if(!provider||!this.aiAvailable()){status.textContent='Chờ bảng sẵn sàng trước khi gửi yêu cầu.';return}
   let payload:GridAIRequest<T>;try{payload=this.getAIRequest(prompt.value)}catch{status.textContent='Nhập yêu cầu trước khi gửi.';return}
   const token=++generation,controller=new AbortController(),epoch=this.sourceEpoch,binding=this.bindingEpoch,source=this.dataSource,key=fingerprint(source.query),columns=fingerprint(this.aiColumns());request=controller;
   const current=()=>!closed&&!controller.signal.aborted&&generation===token&&this.sourceEpoch===epoch&&this.bindingEpoch===binding&&this.dataSource===source&&fingerprint(source.query)===key&&fingerprint(this.aiColumns())===columns&&this.aiAvailable();
   dialog.setAttribute('aria-busy','true');status.textContent='Đang chuẩn bị đề xuất…';submit.textContent='Gửi lại';
   try{const raw=await provider.provider(payload,controller.signal);if(!current()){if(!closed&&generation===token)reset('Dữ liệu đã đổi. Hãy gửi lại yêu cầu.');return}const candidate=this.handleAIResponse(raw);if(!current())return;preview=candidate;validPreview=current;previewHost.hidden=false;const before=source.query,after=candidate.query,summary=el('ul','xv-ai-summary'),changes:Record<string,unknown>={};const name=(field:Path<T>)=>this.columnModel.find(c=>c.field===field)?.title??String(field);const add=(text:string)=>summary.append(el('li','',text));for(const kind of ['sort','group','aggregate'] as const)if(fingerprint(before[kind])!==fingerprint(after[kind])){changes[kind]=after[kind];if(kind==='sort')add('Sắp xếp: '+(after.sort.map(x=>name(x.field)+(x.dir==='asc'?' tăng dần':' giảm dần')).join(', ')||'bỏ sắp xếp'));else if(kind==='group')add('Nhóm: '+(after.group.map(x=>name(x.field)).join(', ')||'bỏ nhóm'));else add('Tổng hợp: '+(after.aggregate.map(x=>name(x.field)+' · '+x.aggregate).join(', ')||'bỏ tổng hợp'))}if(fingerprint(before.filter)!==fingerprint(after.filter)){const added=before.filter&&after.filter&&'filters'in after.filter?after.filter.filters.at(-1):after.filter;changes.addedFilter=added;const describe=(f:Filter<T>):string=>'filters'in f?'('+f.filters.map(describe).join(f.logic==='and'?' và ':' hoặc ')+')':name(f.field)+' '+f.operator+(f.value===undefined?'':' '+String(f.value instanceof Date?f.value.toISOString():f.value));add('Thêm lọc: '+(added?describe(added):'không đổi'));}if(before.offset!==after.offset||before.take!==after.take){changes.page={offset:after.offset,take:after.take};add('Trang '+(Math.floor(after.offset/after.take)+1)+' · '+after.take+' dòng')}if(!summary.childElementCount)add('Không có thay đổi so với truy vấn hiện tại.');const details=el('details','xv-ai-details');details.append(el('summary','','Chi tiết thay đổi'),el('pre','xv-ai-query',JSON.stringify(changes,null,2)));previewHost.replaceChildren(el('strong','','Xem trước truy vấn'),el('p','xv-ai-message',candidate.message||'Kiểm tra trước khi áp dụng.'),summary,details);confirm.hidden=false;confirm.disabled=false;status.textContent='Chưa thay đổi dữ liệu. Chờ xác nhận.';confirm.focus({preventScroll:true})}
   catch{if(!closed&&generation===token&&!controller.signal.aborted){reset(this.messages.ai?.error??'Không tạo được đề xuất hợp lệ. Hãy thử lại.')}}finally{if(!closed&&generation===token){dialog.removeAttribute('aria-busy');request=undefined;submit.textContent='Gửi yêu cầu'}}
  };
  const apply=async()=>{if(!preview||applying||!validPreview()){reset('Đề xuất đã hết hiệu lực. Hãy gửi lại.');return}const candidate=preview;applying=true;submit.disabled=true;confirm.disabled=true;prompt.disabled=true;modeButtons.forEach(b=>b.disabled=true);status.textContent='Đang áp dụng…';try{const ok=await candidate.apply();if(!closed){if(ok){if(this.messages.ai?.success!==undefined)reset(this.messages.ai.success);else close()}else reset(this.messages.ai?.error??'Không áp dụng được truy vấn. Kiểm tra trạng thái bảng.')}}catch{if(!closed)reset(this.messages.ai?.error??'Không áp dụng được truy vấn. Hãy thử lại.')}finally{applying=false;if(!closed){prompt.disabled=false;modeButtons.forEach(b=>b.disabled=false)}}};
  const viewport=window.visualViewport,position=()=>{if(viewport){dialog.style.setProperty('--xv-ai-height',viewport.height+'px');dialog.style.setProperty('--xv-ai-bottom',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px')}};viewport?.addEventListener('resize',position);viewport?.addEventListener('scroll',position);
  prompt.addEventListener('input',()=>{if(!applying)reset()});prompt.addEventListener('keydown',e=>{if(e.key==='Enter'&&(mode==='Search'||e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();void run()}});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('close',()=>close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
  content.append(modes,hint,prompt,suggestions,status,previewHost);dialog.append(head,content,actions);this.element.append(dialog);this.aiPanel={dialog,close,invalidate};position();dialog.showModal();switchMode(mode);
 }
 private sortColumn(field:Path<T>,dir:'asc'|'desc'|null){const config=typeof this.opts.sortable==='object'?this.opts.sortable:{},current=this.snapshot.query.sort;
  const sort=config.mode==='multiple'?current.filter(s=>s.field!==field):[];if(dir){const old=current.findIndex(s=>s.field===field);sort.splice(config.mode==='multiple'&&old>=0?old:sort.length,0,{field,dir})}if(dir===null&&config.mode!=='multiple'&&current[0]?.field!==field)return Promise.resolve(this.snapshot);return this.applyQuery({sort})}
 private toggleSort(field:Path<T>){const existing=this.snapshot.query.sort.find(s=>s.field===field),allow=typeof this.opts.sortable!=='object'||this.opts.sortable.allowUnsort!==false;void this.sortColumn(field,existing?.dir==='asc'?'desc':existing?.dir==='desc'&&allow?null:'asc')}
 /** Actual visible, resizable layout columns only. Hidden or fixed-width columns are untouched. */
 private menuFitFields(){return this.columnsResizable()?this.visible().filter(c=>c.resizable!==false):[]}
 private menuActionAllowed(p:Popup){return !this.destroyed&&p.open&&p.node.isConnected&&!this.editing&&!this.mutationPending&&!this.bindingDeferred&&!this.bindingPaused&&!this.initialRestorePending&&!this.blockDraft()}
 private fitMenuColumns(p:Popup,fields:readonly Column<T>[]){
  if(!this.menuActionAllowed(p)||!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)return;
  const allowed=new Set(this.menuFitFields());const columns=fields.filter(c=>allowed.has(c));if(!columns.length)return;
  this.cancelColumnResize?.();const ctx=document.createElement('canvas').getContext('2d');if(!ctx)return;ctx.font=getComputedStyle(this.table).font||'14px sans-serif';
  const byField=new Map(columns.map(c=>[c.field,{c,max:ctx.measureText(c.title).width+60}]));
  for(const tr of this.body.rows)for(const td of tr.cells){const entry=byField.get(td.dataset.field as Path<T>);if(entry)entry.max=Math.max(entry.max,ctx.measureText(td.textContent??'').width+25+td.querySelectorAll('.xv-detail-toggle,.xv-row-pin-button,.xv-row-drag').length*32)}
  p.hide();this.commitColumnWidths([...byField.values()].map(({c,max})=>({c,width:clamp(Math.round(max),c.minWidth,c.maxWidth)})))
 }
 /** Keep application-owned DataSource base filter exact; clear only this Grid's user-created filters/search. */
 private hasOwnedMenuFilters(){return !!(this.filterMap.size||this.searchTerm||this.searchInput?.value)}
 private clearOwnedMenuFilters(p:Popup){
  if(!this.menuActionAllowed(p)||!this.dataSource.online()||this.dataSource.hasOfflineChanges()||!this.hasOwnedMenuFilters())return;
  const source=this.dataSource,before=source.query;let veto=false;this.queryEventActive=true;
  try{for(const field of this.filterMap.keys())if(this.opts.onFilter?.({field,filter:null})===false){veto=true;break}}catch(e){this.report(e);veto=true}finally{this.queryEventActive=false}
  if(veto||!this.menuActionAllowed(p)||this.dataSource!==source||fingerprint(source.query)!==fingerprint(before))return;
  const next=structuredClone(this.baseFilter);this.searchDelay?.cancel();this.filterMap.clear();this.distinctSelections.clear();this.searchTerm='';if(this.searchInput)this.searchInput.value='';
  this.ownFilterKey=JSON.stringify(next);p.hide();if(fingerprint(before.filter)!==fingerprint(next))void this.applyQuery({filter:next});this.buildHeader()
 }
 private appendMenuColumns(p:Popup,host:HTMLElement){
  const config=this.columnMenuConfig,update=()=>{for(const check of host.querySelectorAll<HTMLInputElement>('input[data-field]')){const c=this.columnModel.find(x=>x.field===check.dataset.field);if(c){check.checked=!c.hidden;check.disabled=!c.hidden&&this.visible().length===1}}};
  if(config.visibility)for(const section of columnMenuSections(this.columnModel,config)){const group=section.title?el('fieldset','xv-column-menu-group'):host;if(section.title){group.append(el('legend','xv-column-menu-group-title',section.title));host.append(group)}for(const c of section.columns){const label=el('label','xv-check-row'),check=el('input');check.type='checkbox';check.dataset.field=c.field;check.checked=!c.hidden;check.disabled=!c.hidden&&this.visible().length===1;check.addEventListener('change',()=>{if(this.menuActionAllowed(p)&&this.columnModel.includes(c))this.showColumn(c.field,check.checked);check.checked=!c.hidden;if(p.open&&host.isConnected){update();p.position()}});label.append(check,document.createTextNode(c.title));group.append(label)}}
 }
 private menuBulkActions(p:Popup,host:HTMLElement,includeClear:boolean){
  const cfg=this.columnMenuConfig,m=cfg.messages,actions=el('div','xv-menu-bulk-actions');
  if(cfg.autoSizeAll&&this.menuFitFields().length){const fit=button(m.autoSizeAllColumns??'Tự vừa tất cả cột',()=>this.fitMenuColumns(p,this.menuFitFields()),'xv-menu-action');fit.prepend(icon('columns'));fit.disabled=!(this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error);actions.append(fit)}
  if(includeClear&&cfg.clearAllFilters){const clear=button(m.clearAllFilters??this.messages.clearButtons?.clearFiltering??'Xóa bộ lọc bảng',()=>this.clearOwnedMenuFilters(p),'xv-menu-action');clear.prepend(icon('filter'));clear.disabled=!this.hasOwnedMenuFilters()||!this.dataSource.online()||this.dataSource.hasOfflineChanges();clear.title='Giữ nguyên bộ lọc gốc của nguồn dữ liệu';actions.append(clear)}
  if(actions.childElementCount)host.append(actions)
 }
 private globalMenuAvailable(){const c=this.columnMenuConfig;return c.enabled&&(c.visibility&&this.columnModel.some(x=>x.menu!==false)||c.autoSizeAll&&this.menuFitFields().length>0||c.clearAllFilters)}
 private toolbarQueryFields(kind:'sort'|'group'){return this.visible().filter(c=>kind==='sort'?this.opts.sortable!==false&&c.sortable!==false:this.grouping.enabled&&columnGroupEnabled(c.groupable))}
 private bindToolbarQueryMenu(anchor:HTMLButtonElement,kind:'sort'|'group'){
  const label=kind==='sort'?this.messages.commands?.sort??'Sắp xếp':this.messages.commands?.group??'Nhóm',popup=new Popup(anchor,'dialog',undefined,undefined,{adaptiveMode:this.adaptiveMode,adaptiveTitle:label,adaptiveContentOnly:true});
  this.toolbarQueryPopups.set(kind,popup);popup.node.classList.add('xv-column-menu','xv-toolbar-query-menu');popup.node.setAttribute('aria-label',label);anchor.setAttribute('aria-controls',popup.node.id);anchor.setAttribute('aria-haspopup','dialog');anchor.setAttribute('aria-expanded','false');
  anchor.addEventListener('click',()=>{
   if(this.destroyed||anchor.disabled||!anchor.isConnected||this.toolbarQueryPopups.get(kind)!==popup||this.blockDraft()||!this.dataSource.online()||this.dataSource.hasOfflineChanges())return;
   if(popup.open){popup.hide();return}this.closeMenus();const source=this.dataSource,epoch=this.sourceEpoch,before=source.query,key=fingerprint(before),fields=this.toolbarQueryFields(kind),multiple=kind==='group'||typeof this.opts.sortable==='object'&&this.opts.sortable.mode==='multiple',allowRemove=kind==='group'||typeof this.opts.sortable!=='object'||this.opts.sortable.allowUnsort!==false;
   let draft=structuredClone(before[kind]) as Group<T>[];
   const current=()=>this.menuActionAllowed(popup)&&source===this.dataSource&&epoch===this.sourceEpoch&&fingerprint(source.query)===key&&this.toolbarQueryPopups.get(kind)===popup&&source.online()&&!source.hasOfflineChanges();
   const render=()=>{
    const active=popup.node.contains(document.activeElement)?document.activeElement as HTMLElement:undefined,focusKey=active?.dataset.xvQueryAction;
    popup.node.replaceChildren(el('div','xv-column-menu-heading',label));
    const list=el('div','xv-toolbar-query-list');list.setAttribute('role','group');list.setAttribute('aria-label',label+' đã chọn');
    for(const [index,item] of draft.entries()){
     const title=this.columnModel.find(c=>c.field===item.field)?.title??item.field,row=el('div','xv-toolbar-query-row');row.dataset.field=item.field;row.append(el('span','xv-toolbar-query-field',title));
     const direction=button(item.dir==='asc'?'↑':'↓',()=>{if(!current())return;draft[index]={...item,dir:item.dir==='asc'?'desc':'asc'};render()},'xv-btn');direction.setAttribute('aria-label',title+': '+(item.dir==='asc'?'tăng':'giảm'));direction.dataset.xvQueryAction='direction:'+item.field;row.append(direction);
     if(multiple){for(const delta of [-1,1]){const move=button(delta<0?'↑':'↓',()=>{if(!current())return;const to=index+delta;if(to<0||to>=draft.length)return;[draft[index],draft[to]]=[draft[to],draft[index]];render()},'xv-btn');move.setAttribute('aria-label',(delta<0?'Đưa lên trước ':'Đưa ra sau ')+title);move.disabled=index+delta<0||index+delta>=draft.length;move.dataset.xvQueryAction='move:'+delta+':'+item.field;row.append(move)}}
     if(allowRemove){const remove=iconButton('close','Bỏ '+title,()=>{if(!current())return;draft.splice(index,1);render()});remove.dataset.xvQueryAction='remove:'+item.field;row.append(remove)}list.append(row)
    }
    if(!draft.length)list.append(el('small','xv-muted','Chưa chọn cột'));popup.node.append(list);
    const available=fields.filter(c=>!draft.some(item=>item.field===c.field));for(const c of available){const add=button('Thêm '+c.title,()=>{if(!current())return;const item=kind==='group'?this.newGroup(c.field):{field:c.field,dir:'asc' as const};draft=multiple?[...draft,item]:[item];render()},'xv-menu-action');add.dataset.field=c.field;add.dataset.xvQueryAction='add:'+c.field;popup.node.append(add)}
    const actions=el('div','xv-menu-actions'),clear=button((kind==='sort'?this.messages.clearButtons?.clearSorting:this.messages.clearButtons?.clearGrouping)??'Xóa tất cả',()=>{if(!current())return;draft=[];render()}),apply=button((kind==='sort'?this.messages.applyButtons?.applySorting:this.messages.applyButtons?.applyGrouping)??'Áp dụng',()=>{if(!current()||fingerprint(draft)===fingerprint(before[kind]))return;popup.hide();void this.applyQuery(kind==='sort'?{sort:draft}:{group:draft}).catch(e=>this.report(e))},'xv-btn xv-primary');clear.disabled=!allowRemove||!draft.length;apply.disabled=fingerprint(draft)===fingerprint(before[kind]);clear.dataset.xvQueryAction='clear';apply.dataset.xvQueryAction='apply';actions.append(clear,apply);popup.node.append(actions);if(popup.open){popup.position();if(active){const controls=[...popup.node.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],next=controls.find(b=>b.dataset.xvQueryAction===focusKey)??controls.find(b=>b.dataset.xvQueryAction==='direction:'+focusKey?.slice(4))??controls[0];next?.focus({preventScroll:true})}}
   };
   render();popup.show((reason,inside)=>{anchor.setAttribute('aria-expanded','false');if(inside&&reason!=='outside'&&anchor.isConnected&&!this.destroyed)anchor.focus({preventScroll:true})});if(popup.open){anchor.setAttribute('aria-expanded','true');if(!popup.isAdaptive)popup.node.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true})}
  })
 }
 private toolbarFilterFields(){return this.filterMode==='none'?[]:this.visible().filter(c=>c.filterable!==false)}
 private bindToolbarFilterMenu(anchor:HTMLButtonElement){
  const label=this.messages.commands?.filter??'Bộ lọc',popup=new Popup(anchor,'dialog',undefined,undefined,{adaptiveMode:this.adaptiveMode,adaptiveTitle:label,adaptiveContentOnly:true});
  this.toolbarQueryPopups.set('filter',popup);popup.node.classList.add('xv-column-menu','xv-toolbar-query-menu');popup.node.setAttribute('aria-label',label);anchor.setAttribute('aria-controls',popup.node.id);anchor.setAttribute('aria-haspopup','dialog');anchor.setAttribute('aria-expanded','false');
  anchor.addEventListener('click',()=>{if(this.destroyed||anchor.disabled||!anchor.isConnected||this.toolbarQueryPopups.get('filter')!==popup||this.blockDraft()||!this.dataSource.online()||this.dataSource.hasOfflineChanges())return;if(popup.open){popup.hide();return}this.closeMenus();const source=this.dataSource,epoch=this.sourceEpoch,key=fingerprint(source.query),current=()=>this.menuActionAllowed(popup)&&source===this.dataSource&&epoch===this.sourceEpoch&&fingerprint(source.query)===key&&this.toolbarQueryPopups.get('filter')===popup;
   const main=()=>{this.clearMenuWidgets(popup);popup.node.replaceChildren(el('div','xv-column-menu-heading',label));for(const c of this.toolbarFilterFields()){
     const group=el('div','xv-toolbar-filter-field');group.append(el('span','xv-toolbar-query-field',c.title));const selected=this.filterMap.has(c.field);if(selected){const mark=el('small','xv-chip','Đang lọc');group.append(mark)}
     const open=button('Lọc '+c.title,()=>{if(!current())return;this.clearMenuWidgets(popup);popup.node.replaceChildren(button('‹ '+label,main,'xv-menu-action xv-menu-back'));this.renderConditionFilter(popup,c,current)},'xv-menu-action');group.append(open);
     if(this.distinctEnabled(c)){const distinct=button('Giá trị '+c.title,()=>{if(current())this.renderDistinct(popup,c,main,current)},'xv-menu-action');group.append(distinct)}popup.node.append(group)
    }const clear=button(this.messages.clearButtons?.clearFiltering??'Xóa lọc',()=>{if(current())this.clearOwnedMenuFilters(popup)},'xv-menu-action');clear.disabled=!this.hasOwnedMenuFilters();popup.node.append(clear);if(popup.open)popup.position();
   };main();popup.show((reason,inside)=>{this.clearMenuWidgets(popup);anchor.setAttribute('aria-expanded','false');if(inside&&reason!=='outside'&&anchor.isConnected&&!this.destroyed)anchor.focus({preventScroll:true})});if(popup.open){anchor.setAttribute('aria-expanded','true');if(!popup.isAdaptive)popup.node.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true})}
  })
 }
 private bindColumnChooser(anchor:HTMLButtonElement){
  const title=this.messages.commands?.columnchooser??'Chọn cột',popup=new Popup(anchor,'dialog',undefined,undefined,{adaptiveMode:this.adaptiveMode,adaptiveTitle:title,adaptiveContentOnly:true});
  this.toolbarQueryPopups.set('columnChooser',popup);popup.node.classList.add('xv-column-menu','xv-toolbar-query-menu','xv-toolbar-column-chooser');popup.node.setAttribute('aria-label',title);anchor.setAttribute('aria-controls',popup.node.id);anchor.setAttribute('aria-haspopup','dialog');anchor.setAttribute('aria-expanded','false');
  anchor.addEventListener('click',()=>{
   if(this.destroyed||anchor.disabled||!anchor.isConnected||this.toolbarQueryPopups.get('columnChooser')!==popup||this.editing||this.mutationPending||this.blockDraft())return;
   if(popup.open){popup.hide();return}this.closeMenus();
   const epoch=this.sourceEpoch,source=this.dataSource,before=this.getLayout(),layoutKey=fingerprint(before),queryKey=fingerprint(source.query),sections=columnMenuSections(this.columnModel,this.columnMenuConfig),original=new Map(this.columnModel.map(c=>[c.field,c.hidden]));let draft=new Map(original);
   const current=()=>this.menuActionAllowed(popup)&&this.toolbarQueryPopups.get('columnChooser')===popup&&source===this.dataSource&&epoch===this.sourceEpoch&&fingerprint(source.query)===queryKey&&fingerprint(this.getLayout())===layoutKey;
   popup.node.replaceChildren(el('div','xv-column-menu-heading',title));const list=el('div','xv-column-visibility'),inputs=new Map<Path<T>,HTMLInputElement>();
   const changed=()=>[...draft].some(([field,hidden])=>original.get(field)!==hidden);
   const apply=button(this.messages.applyButtons?.columnChooserApply??'Áp dụng',()=>{
    if(!current()||!changed()||![...draft.values()].some(hidden=>!hidden))return;
    const changes=this.columnModel.filter(c=>c.menu!==false&&draft.get(c.field)!==c.hidden).map(c=>({field:c.field,visible:!draft.get(c.field)}));
    popup.hide();for(const c of this.columnModel)if(c.menu!==false)c.hidden=draft.get(c.field)!;
    this.buildHeader();this.renderToolbar();const next=this.toolbar.querySelector<HTMLElement>('[data-xv-toolbar-command=columnChooser]');next?.focus({preventScroll:true});
    for(const change of changes){if(this.destroyed)break;this.columnEvent(change.visible?this.opts.onColumnShow:this.opts.onColumnHide,{field:change.field})}
   },'xv-btn xv-primary'),reset=button(this.messages.clearButtons?.columnChooserReset??'Hoàn tác',()=>{if(!current())return;draft=new Map(original);paint()});
   const paint=()=>{const visible=[...draft.values()].filter(v=>!v).length;for(const [field,check] of inputs){check.checked=!draft.get(field);check.disabled=check.checked&&visible<=1}apply.disabled=!changed()||!visible;reset.disabled=!changed()};
   for(const section of sections){const group=section.title?el('fieldset','xv-column-menu-group'):list;if(section.title){group.append(el('legend','xv-column-menu-group-title',section.title));list.append(group)}
    for(const c of section.columns){const label=el('label','xv-check-row'),check=el('input');check.type='checkbox';check.dataset.field=c.field;inputs.set(c.field,check);check.addEventListener('change',()=>{if(current()&&(check.checked||[...draft.values()].filter(v=>!v).length>1))draft.set(c.field,!check.checked);paint()});label.append(check,document.createTextNode(c.title));group.append(label)}
   }const actions=el('div','xv-menu-actions');actions.append(reset,apply);popup.node.append(list,actions);paint();
   popup.show((reason,inside)=>{anchor.setAttribute('aria-expanded','false');if(inside&&reason!=='outside'&&anchor.isConnected&&!this.destroyed)anchor.focus({preventScroll:true})});if(popup.open){anchor.setAttribute('aria-expanded','true');if(!popup.isAdaptive)popup.node.querySelector<HTMLElement>('input:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true})}
  })
 }
 private pasteToolAvailable(mode:GridPasteMode='replace'){return !!this.opts.allowPaste&&this.editEnabled()&&!this.destroyed&&!this.editing&&!this.mutationPending&&!this.bindingDeferred&&!this.bindingPaused&&!this.pasteActive&&this.canStageRemote()&&(!this.dataSource.remote||this.dataSource.remoteBatchEnabled)&&this.remoteWrite(mode==='replace'?'update':'create')&&(mode==='replace'||!!(this.opts.pasteCreate||this.editOptions().create))}
 private syncPasteToolbarMode(){const anchor=this.toolbar?.querySelector<HTMLButtonElement>('[data-xv-toolbar-command=paste]');if(!anchor)return;anchor.dataset.xvPasteCurrent=this.pasteMode;anchor.setAttribute('aria-description',this.pasteMode==='replace'?'Dán đè':'Dán thêm');anchor.disabled=!this.pasteToolAvailable()&&!this.pasteToolAvailable('insert')}
 private bindPasteToolbarMenu(anchor:HTMLButtonElement){
  const label=anchor.textContent??'Dán',popup=new Popup(anchor,'dialog',undefined,undefined,{adaptiveMode:this.adaptiveMode,adaptiveTitle:label,adaptiveContentOnly:true});
  this.toolbarQueryPopups.set('paste',popup);popup.node.classList.add('xv-column-menu','xv-toolbar-query-menu');popup.node.setAttribute('aria-label',label);anchor.setAttribute('aria-controls',popup.node.id);anchor.setAttribute('aria-haspopup','dialog');anchor.setAttribute('aria-expanded','false');
  anchor.addEventListener('click',()=>{if(!anchor.isConnected||anchor.disabled||this.toolbarQueryPopups.get('paste')!==popup||!this.pasteToolAvailable()&&!this.pasteToolAvailable('insert'))return;if(popup.open){popup.hide();return}this.closeMenus();const source=this.dataSource,epoch=this.sourceEpoch,key=fingerprint(source.query);popup.node.replaceChildren(el('div','xv-column-menu-heading',label));
   for(const mode of ['replace','insert'] as const){const choice=button(mode==='replace'?'Dán đè':'Dán thêm',()=>{if(!popup.open||this.toolbarQueryPopups.get('paste')!==popup||source!==this.dataSource||epoch!==this.sourceEpoch||key!==fingerprint(source.query)||!this.pasteToolAvailable(mode))return;this.setPasteMode(mode);popup.hide()},'xv-menu-action');choice.dataset.xvPasteMode=mode;choice.setAttribute('aria-pressed',String(this.pasteMode===mode));choice.disabled=!this.pasteToolAvailable(mode);popup.node.append(choice)}
   popup.show((reason,inside)=>{anchor.setAttribute('aria-expanded','false');if(inside&&reason!=='outside'&&anchor.isConnected&&!this.destroyed)anchor.focus({preventScroll:true})});if(popup.open){anchor.setAttribute('aria-expanded','true');if(!popup.isAdaptive)popup.node.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true})}
  })
 }
 private toolbarReportTask?:{provider:Readonly<GridReportProvider<T>>;source:DataSource<T>;epoch:number;kind:'excel'|'pdf'};
 private toolbarReportAvailable(){return !!this.reportProvider&&!this.toolbarReportTask&&!this.reportController&&!this.csvController&&!this.exportEventActive&&!this.destroyed&&!this.initialRestorePending&&!this.bindingDeferred&&!this.bindingPaused&&!this.editing&&!this.mutationPending&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error&&this.dataSource.online()&&!this.dataSource.hasOfflineChanges()&&!(this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges())}
 private syncToolbarReportTools(){if(!this.toolbar||this.destroyed)return;for(const name of ['excel','pdf'] as const){const b=this.toolbar.querySelector<HTMLButtonElement>('[data-xv-toolbar-command='+name+']');if(!b)continue;b.disabled=!this.toolbarReportAvailable();if(this.toolbarReportTask?.kind===name)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy');if(!this.reportProvider)b.title='Đăng ký mô-đun Reports trước';else if(b.title==='Đăng ký mô-đun Reports trước')b.removeAttribute('title')}}
 private async executeToolbarReport(kind:'excel'|'pdf',control:HTMLButtonElement){
  if(control.disabled||!control.isConnected||!this.toolbar.contains(control)||!this.toolbarReportAvailable())return;const task={provider:this.reportProvider!,source:this.dataSource,epoch:this.sourceEpoch,kind};this.toolbarReportTask=task;this.syncToolbarReportTools();
  try{await(kind==='excel'?this.saveAsExcel():this.saveAsPDF())}catch(error){if(!this.destroyed&&this.toolbarReportTask===task&&task.provider===this.reportProvider&&task.source===this.dataSource&&task.epoch===this.sourceEpoch&&!(error instanceof DOMException&&error.name==='AbortError'))this.report(error)}finally{if(this.toolbarReportTask===task){this.toolbarReportTask=undefined;this.syncToolbarReportTools()}}
 }
 private bindGlobalColumnMenu(anchor:HTMLButtonElement){
  const cfg=this.columnMenuConfig,m=cfg.messages,source=this.dataSource,epoch=this.sourceEpoch;
  const popup=new Popup(anchor,'dialog',undefined,undefined,{adaptiveMode:cfg.adaptiveMode,adaptiveTitle:m.columns??'Cột hiển thị',adaptiveSubtitle:'Tùy chỉnh bảng',adaptiveContentOnly:true});
  this.toolbarColumnPopup=popup;popup.node.classList.add('xv-column-menu','xv-global-column-menu');popup.node.setAttribute('aria-label',m.columns??'Cột hiển thị');popup.node.dataset.xvColumnMenuType=cfg.componentType;anchor.setAttribute('aria-controls',popup.node.id);anchor.setAttribute('aria-haspopup','dialog');anchor.setAttribute('aria-expanded','false');
  anchor.addEventListener('click',()=>{if(this.destroyed||anchor.disabled||this.sourceEpoch!==epoch||this.dataSource!==source||this.toolbarColumnPopup!==popup||!anchor.isConnected||this.blockDraft())return;if(popup.open){popup.hide();return}this.closeMenus();popup.node.replaceChildren(el('div','xv-column-menu-heading',m.columns??'Cột hiển thị'));const list=el('div','xv-column-visibility');this.appendMenuColumns(popup,list);if(list.childElementCount)popup.node.append(list);this.menuBulkActions(popup,popup.node,true);
   popup.show((reason,inside)=>{anchor.setAttribute('aria-expanded','false');if(inside&&reason!=='outside'&&anchor.isConnected&&this.toolbarColumnPopup===popup&&!this.destroyed)anchor.focus({preventScroll:true})});
   if(popup.open){anchor.setAttribute('aria-expanded','true');if(!popup.isAdaptive)popup.node.querySelector<HTMLElement>('input:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true})}
  });
 }
 /** Native tab navigation; tabs are a view of existing validated column actions. */
 private renderColumnTabs(p:Popup,blocks:readonly {key:string;label:string;render:(host:HTMLElement)=>void}[],current:string,onTab:(key:string)=>void){
  const node=p.node;node.replaceChildren();if(!blocks.length){node.append(el('div','xv-column-menu-heading','Không có tùy chọn'));return}
  const bar=el('div','xv-column-tabs'),panel=el('div','xv-column-tab-panel');bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Tùy chọn cột');panel.id=uid('xv-column-panel');panel.setAttribute('role','tabpanel');
  let active=blocks.findIndex(x=>x.key===current);if(active<0)active=0;const tabs:HTMLButtonElement[]=[];
  const choose=(index:number,focus=false)=>{if(index<0||index>=blocks.length)return;active=index;onTab(blocks[index].key);this.clearMenuWidgets(p);for(const [i,b] of tabs.entries()){b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1}panel.setAttribute('aria-labelledby',tabs[index].id);panel.replaceChildren();blocks[index].render(panel);if(focus)tabs[index].focus({preventScroll:true});if(p.open)p.position()};
  for(const [i,b] of blocks.entries()){const tab=button(b.label,()=>choose(i),'xv-column-tab');tab.id=uid('xv-column-tab');tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);tabs.push(tab);bar.append(tab)}
  bar.addEventListener('keydown',e=>{const focused=tabs.indexOf(document.activeElement as HTMLButtonElement);if(focused<0)return;const rtl=getComputedStyle(bar).direction==='rtl';let next:number|undefined;if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else if(e.key==='ArrowRight')next=(focused+(rtl?-1:1)+tabs.length)%tabs.length;else if(e.key==='ArrowLeft')next=(focused+(rtl?1:-1)+tabs.length)%tabs.length;if(next!==undefined){e.preventDefault();choose(next,true)}});node.append(bar,panel);choose(active)
 }
 private renderMenu(p:Popup,c:Column<T>){const node=p.node,config=this.columnMenuConfig,m=config.messages;let tabKey='actions';node.replaceChildren();const main=()=>{this.clearMenuWidgets(p);node.replaceChildren();const block=el('div','xv-menu-list');const action=(label:string,fn:()=>void,ico?:string,section?:'sort'|'layout'|'filter'|'columns')=>{const b=button(label,fn,'xv-menu-action');if(ico)b.prepend(icon(ico));if(section)b.dataset.xvMenuSection=section;block.append(b)};if(config.sortable&&this.opts.sortable!==false&&c.sortable!==false){action(m.sortAscending??'Sắp xếp tăng',()=>{p.hide();void this.sortColumn(c.field,'asc')},'sortAsc','sort');action(m.sortDescending??'Sắp xếp giảm',()=>{p.hide();void this.sortColumn(c.field,'desc')},'sortDesc','sort');if(typeof this.opts.sortable!=='object'||this.opts.sortable.allowUnsort!==false)action('Bỏ sắp xếp',()=>{p.hide();void this.sortColumn(c.field,null)},undefined,'sort')}if(config.filterable&&this.filterMenuEnabled(c))action((m.filter??'Bộ lọc')+' ›',filter,'filter','filter');if(config.filterable&&this.filterMenuEnabled(c)&&this.distinctEnabled(c))action('Lọc theo giá trị ›',()=>this.renderDistinct(p,c,main),'filter','filter');if(config.visibility&&this.columnModel.some(x=>x.menu!==false)||config.autoSizeAll&&this.menuFitFields().length)action((m.columns??'Cột hiển thị')+' ›',chooseCols,undefined,'columns');if(this.dataLayoutMode!=='stacked'&&this.stickyMode&&c.stickable===true&&!c.pinned)action(c.sticky?(m.unstick??'Bỏ dính cột'):(m.stick??'Dính cột khi cuộn'),()=>this.changeSticky(c,!c.sticky,p),'pin','layout');if(this.dataLayoutMode!=='stacked'&&c.lockable!==false){if(this.columnLockMenu){if(c.pinned==='left')action(m.unlock??'Mở khóa cột',()=>this.changeColumnLock(c,false,p),'unlock','layout');else{action(m.lock??'Khóa cột bên trái',()=>this.changeColumnLock(c,true,p),'lock','layout');if(!this.stickyMode&&c.pinned!=='right')action('Ghim bên phải',()=>this.stickColumn(c.field,'right'),'pin','layout');if(c.pinned==='right')action('Bỏ ghim',()=>this.stickyMode?this.pinColumn(c.field,false):this.unstickColumn(c.field),undefined,'layout')}}else if(!this.stickyMode){if(c.pinned!=='left')action('Ghim bên trái',()=>this.stickColumn(c.field,'left'),undefined,'layout');if(c.pinned!=='right')action('Ghim bên phải',()=>this.stickColumn(c.field,'right'),undefined,'layout');if(c.pinned)action('Bỏ ghim',()=>this.unstickColumn(c.field),undefined,'layout')}}if(this.grouping.enabled&&columnGroupEnabled(c.groupable)){action(this.snapshot.query.group.some(g=>g.field===c.field)?(m.ungroupColumn??'Bỏ nhóm'):(m.groupColumn??'Nhóm theo cột'),()=>{p.hide();const group=this.snapshot.query.group;void this.applyQuery({group:group.some(g=>g.field===c.field)?group.filter(g=>g.field!==c.field):[...group,this.newGroup(c.field)]})});block.lastElementChild?.classList.add('xv-group-menu-action')}if(config.autoSizeColumn&&this.columnsResizable()&&c.resizable!==false)action(m.autoSizeColumn??'Tự vừa độ rộng',()=>{if(config.componentType==='tabbed')this.fitMenuColumns(p,[c]);else{p.hide();this.autoFit(c.field)}},undefined,'layout');if(this.opts.reorderable!==false){const siblings=this.columnModel.filter(x=>!x.hidden&&x.pinned===c.pinned),i=siblings.indexOf(c);if(i>0)action(m.movePrev??'Chuyển sang trái',()=>this.reorderColumn(c.field,this.columnModel.indexOf(siblings[i-1])),undefined,'layout');if(i<siblings.length-1)action(m.moveNext??'Chuyển sang phải',()=>this.reorderColumn(c.field,this.columnModel.indexOf(siblings[i+1])),undefined,'layout')}if(config.componentType==='tabbed'){const buttons=[...block.querySelectorAll<HTMLButtonElement>('.xv-menu-action')],actions=buttons.filter(b=>!['filter','columns'].includes(b.dataset.xvMenuSection??'')),filters=buttons.filter(b=>b.dataset.xvMenuSection==='filter'),tabs:Array<{key:string;label:string;render:(host:HTMLElement)=>void}>=[];if(actions.length)tabs.push({key:'actions',label:m.actions??'Thao tác',render:host=>{const list=el('div','xv-menu-list');list.append(...actions);host.append(list)}});if(filters.length)tabs.push({key:'filter',label:m.filter??'Bộ lọc',render:host=>{const list=el('div','xv-menu-list');list.append(...filters);host.append(list)}});if(config.visibility&&this.columnModel.some(x=>x.menu!==false)||config.autoSizeAll&&this.menuFitFields().length)tabs.push({key:'columns',label:m.columns??'Cột',render:host=>{this.appendMenuColumns(p,host);this.menuBulkActions(p,host,false)}});this.renderColumnTabs(p,tabs,tabKey,key=>{tabKey=key});return}if(p.adaptiveAvailable){for(const [section,label,ico] of [['sort','Sắp xếp','sortAsc'],['layout','Bố trí cột','more']] as const){const actions=[...block.querySelectorAll<HTMLButtonElement>('[data-xv-menu-section="'+section+'"]')];if(!actions.length)continue;const open=button(label+' ›',()=>{back(label);const list=el('div','xv-menu-list');list.append(...actions);node.append(list);p.position()},'xv-menu-action');open.prepend(icon(ico));block.insertBefore(open,actions[0]);actions.forEach(action=>action.remove())}}node.append(block);if(p.open)p.position()};const back=(title:string)=>{node.replaceChildren();node.append(button(`‹ ${title}`,main,'xv-menu-action xv-menu-back'))};const chooseCols=()=>{back(m.columns??'Cột hiển thị');this.appendMenuColumns(p,node);this.menuBulkActions(p,node,false);p.position()};const filter=()=>{back(`Lọc ${c.title}`);this.renderConditionFilter(p,c)};main()}
 private distinctFilterSuggestions(c:Column<T>,placement:'menu'|'row'){
  const config=this.filterConfig.distinctSuggestions;
  if(!config||config.mode!=='both'&&config.mode!==placement||c.type!=='string'||c.items||c.suggestions||!this.distinctEnabled(c))return undefined;
  let verifiedContext:string|undefined;
  const context=()=>fingerprint([this.sourceEpoch,this.composedFilter(c.field)]);
  return {minLength:config.minLength,enforceMinLength:true,autoBind:false,read:async(term:string,signal:AbortSignal):Promise<Choice[]>=>{
   if(term.length<config.minLength||term.length>200||!term.trim())return [];
   const epoch=this.sourceEpoch,source=this.dataSource,filter=fingerprint(this.composedFilter(c.field));verifiedContext=undefined;
   const result=await this.getDistinctValues(c.field,{term,offset:0,take:config.take},signal);
   signal.throwIfAborted();
   if(this.destroyed||this.sourceEpoch!==epoch||source!==this.dataSource||filter!==fingerprint(this.composedFilter(c.field)))throw Error('Bộ lọc đã thay đổi. Hãy tìm lại giá trị.');
   // Use exact raw strings; a provider label is only presentation, not the filter value.
   verifiedContext=context();
   return result.items.flatMap(item=>typeof item.value==='string'&&item.value!==''?[{value:item.value,label:item.value}]:[]);
  },...(placement==='row'?{onSelecting:()=>verifiedContext===context()&&!this.destroyed}: {})};
 }
 private renderConditionFilter(p:Popup,c:Column<T>,guard=()=>this.menuActionAllowed(p)){
  type Leaf=Extract<Filter<T>,{operator:FilterOperator}>;
  const node=p.node,options=this.filterConfig.operators[c.type],current=this.filterMap.get(c.field),allowed=new Set(options.map(([op])=>op));
  const representable=(f:Filter<T>|undefined):f is Leaf=>!!f&&!('filters' in f)&&f.field===c.field&&allowed.has(f.operator)&&!this.distinctSelections.has(c.field);
  const simple=representable(current)?current:undefined,paired=this.filterConfig.extra&&current&&'filters' in current&&current.filters.length===2&&current.filters.every(representable)?current:undefined;
  const host=el('div','xv-menu-filter');node.append(host);const distinctSuggestion=this.distinctFilterSuggestions(c,'menu');
  if(current&&!simple&&!paired)host.append(el('small','xv-muted','Bộ lọc hiện tại không biểu diễn được ở đây. Áp dụng điều kiện mới để thay thế, hoặc chọn Xóa lọc.'));
  const localWidgets:{destroy():void}[]=[];
  const condition=(parent:HTMLElement,previous:Leaf|undefined,second:boolean)=>{
   let op:FilterOperator=previous?.operator??options[0][0],raw=previous?textValue(previous.value,c.type):'';
   const selector=el('div','xv-condition-operator'),inputHost=el('div','xv-condition-value');parent.append(selector,inputHost);
   const setUnary=()=>{inputHost.hidden=unaryFilterOps.has(op);p.position()};
   const opWidget=createDropDownList(selector,{messages:this.fieldChoiceMessages(c),adaptiveMode:this.columnMenuConfig.adaptiveMode,items:options.map(([value,label])=>({value,label})),value:op,label:second?'Điều kiện thứ hai':'Điều kiện lọc',onChange:v=>{if(v&&allowed.has(v as FilterOperator)){op=v as FilterOperator;setUnary()}}});localWidgets.push(opWidget);
   const appearance=this.fieldAppearance(c),label=second?'Giá trị thứ hai':'Giá trị lọc';let read=()=>raw,readDate:(()=>Date|undefined)|undefined,readNumber:(()=>number|undefined)|undefined,readChoiceNull:(()=>boolean)|undefined;
   if(c.type==='date'||c.type==='datetime'){const {w,get,valid}=this.dateControl(c,inputHost,previous?.value,label,'filter',undefined,this.columnMenuConfig.adaptiveMode);read=()=>w.input.value;readDate=()=>valid()?get()??undefined:undefined;localWidgets.push(w)}
   else if(c.type==='number'&&c.numericFilter){const {w,read:exact}=this.numericFilterControl(c,inputHost,previous?.value,label);read=()=>w.input.value;readNumber=exact;localWidgets.push(w)}
   else if(c.type==='boolean'){const w=createDropDownList(inputHost,{...appearance,...c.choiceFilter,messages:this.fieldChoiceMessages(c),adaptiveMode:this.columnMenuConfig.adaptiveMode,items:[{value:'true',label:'Có'},{value:'false',label:'Không'}],value:raw==='Có'?'true':raw==='Không'?'false':c.choiceFilter&&raw!=='true'&&raw!=='false'?null:raw,label});read=()=>String(w.value()??'');if(c.choiceFilter)readChoiceNull=()=>w.value()===null;localWidgets.push(w)}
   else if(c.suggestions||c.items||distinctSuggestion){
    // The condition owns an uncommitted draft, not the popup selection. Closing
    // suggestions (e.g. clicking Apply) must not discard free text.
    let active=true,w:ReturnType<typeof createAutoComplete>;
    w=createAutoComplete(inputHost,{...appearance,messages:this.fieldChoiceMessages(c),adaptiveMode:this.columnMenuConfig.adaptiveMode,read:c.suggestions,items:c.items,...distinctSuggestion,value:raw,label,debounceMs:this.opts.debounceMs,onChange:v=>raw=v,onClose:()=>{if(active&&w.value()!==raw)w.setValue(raw)}});
    w.input.addEventListener('input',()=>{raw=w.input.value});read=()=>raw;localWidgets.push({destroy:()=>{active=false;w.destroy()}})
   }
   else {const input=el('input','xv-input');input.setAttribute('aria-label',label);input.value=raw;input.placeholder='Giá trị';applyInputAppearance(input,input,appearance,c.type==='number'?'decimal':undefined);read=()=>input.value;inputHost.append(input)}
   setUnary();return ():Filter<T>|null|undefined=>{const noValue=unaryFilterOps.has(op),text=read();if(!noValue&&readChoiceNull?.())return null;const value=noValue?undefined:readDate?readDate():readNumber?readNumber():this.primitiveFilter(c,text);if(!noValue&&((!readNumber&&text==='')||value===undefined))return undefined;return {field:c.field,operator:op,...(!noValue?{value}:{}),...(previous?.ignoreCase!==undefined?{ignoreCase:previous.ignoreCase}:{}),...(previous?.strictType!==undefined?{strictType:previous.strictType}:{})}}
  };
  const first=condition(host,simple??(paired?.filters[0] as Leaf|undefined),false);
  let enabled=!!paired,logic:'and'|'or'=paired?.logic??'and',second:(()=>Filter<T>|null|undefined)|undefined;
  if(this.filterConfig.extra){const label=el('label','xv-check-row'),toggle=el('input'),section=el('div','xv-grid-filter-extra');toggle.type='checkbox';toggle.checked=enabled;label.append(toggle,document.createTextNode('Thêm điều kiện'));host.append(label,section);const logicHost=el('div','xv-condition-logic');section.append(logicHost);const lw=createDropDownList(logicHost,{messages:this.fieldChoiceMessages(c),adaptiveMode:this.columnMenuConfig.adaptiveMode,items:[{value:'and',label:'Và'},{value:'or',label:'Hoặc'}],value:logic,label:'Kết hợp điều kiện',onChange:v=>{if(v==='and'||v==='or')logic=v}});localWidgets.push(lw);second=condition(section,paired?.filters[1] as Leaf|undefined,true);section.hidden=!enabled;toggle.addEventListener('change',()=>{enabled=toggle.checked;section.hidden=!enabled;p.position()})}
  const error=el('small','xv-validation');error.setAttribute('role','alert');const buttons=el('div','xv-menu-actions');buttons.append(button('Xóa lọc',()=>{if(!guard())return;if(this.commitColumnFilter(c.field,null)){this.clearMenuWidgets(p);p.hide();this.buildHeader()}}),button('Áp dụng',()=>{if(!guard())return;const f=first(),f2=enabled?second?.():undefined;if(f===null&&!enabled&&c.choiceFilter){if(this.commitColumnFilter(c.field,null)){this.clearMenuWidgets(p);p.hide();this.buildHeader()}return}if(!f||enabled&&!f2){error.textContent='Giá trị chưa hợp lệ';return}const filter:Filter<T>=f2?{logic,filters:[f,f2]}:f;if(this.commitColumnFilter(c.field,filter)){this.clearMenuWidgets(p);p.hide();this.buildHeader()}},'xv-btn xv-primary'));if(c.numericFilter)for(const action of buttons.querySelectorAll('button'))action.addEventListener('pointerdown',event=>event.preventDefault());host.append(error,buttons);this.menuWidgets.set(p,localWidgets);this.opts.onFilterMenuInit?.({field:c.field,host,mode:'conditions'});this.opts.onFilterMenuOpen?.({field:c.field,host,mode:'conditions'});p.position()
 }
 private localGroupKey(path:readonly GridGroupPath<T>[]):string{return JSON.stringify(path.map(g=>[g.field,g.value instanceof Date?'date':g.value===null?'null':typeof g.value,g.value??null]))}
 private flatten(groups:readonly GroupResult<T>[],depth=0,prefix:GridGroupPath<T>[]=[],fullGroups?:readonly GroupResult<T>[]):Line<T>[]{
  const out:Line<T>[]=[],full=fullGroups?new Map(fullGroups.map(group=>[this.localGroupKey([{field:group.field,value:group.value}]),group])):undefined;
  for(const group of groups){
   const localPath=[...prefix,{field:group.field,value:group.value}],key=this.localGroupKey(localPath),label=this.groupLabel(group.field,group.value),collapsed=this.collapsed.has(key);
   // Local conventional groups are page slices. Look up authoritative whole-query
   // metadata in the matching parent branch. Remote groups were already verified.
   const needsMeta=this.groupFooterEnabled||this.groupHeaderTemplatesEnabled;
   const fullGroup=needsMeta&&!this.dataSource.remote&&!this.isVirtual?full?.get(this.localGroupKey([{field:group.field,value:group.value}])):group;
   const meta=needsMeta?verifiedGroupFooter(fullGroup,this.snapshot.query.group[depth]?.aggregates??[]):undefined;
   const headerMeta=this.groupHeaderTemplatesEnabled&&!this.snapshot.offline&&this.snapshot.settled?meta:undefined;
   const footerVisible=this.groupFooterEnabled&&!!meta&&(!collapsed||this.grouping.showFooter);
   // Preserve legacy group labels when no header presentation was requested.
   const useMeta=this.groupFooterEnabled?meta:headerMeta;
   out.push({kind:'group',key,localPath,label,count:useMeta?.count??group.count,depth,aggregates:useMeta?.aggregates??group.aggregates,footerVisible,footerUnavailable:this.groupFooterEnabled&&!meta,headerMeta});
   if(!collapsed){if(group.hasSubgroups)out.push(...this.flatten(group.items as GroupResult<T>[],depth+1,localPath,needsMeta&&!this.dataSource.remote&&!this.isVirtual&&fullGroup?.hasSubgroups?fullGroup.items as GroupResult<T>[]:undefined));else out.push(...(group.items as T[]).map(row=>({kind:'row' as const,row})))}
   if(meta&&footerVisible)out.push({kind:'footer',localPath,label,count:meta.count,depth,aggregates:meta.aggregates,collapsed})
  }return out
 }
 private groupLabel(field:Path<T>,value:Primitive){return `${this.columnModel.find(c=>c.field===field)?.title??String(field)}: ${textValue(value)}`}
 private groupHeaderContent(template:GridGroupHeaderTemplate<T>,sourceColumn:Column<T>,kind:GridGroupHeaderContext<T>['kind'],line:Extract<Line<T>,{kind:'group'}>,collapsed:boolean):Node|undefined{
  const path=line.path??line.localPath,meta=line.headerMeta;if(!path?.length||!meta)return;
  const leaf=path.at(-1)!;const binding=this.bindingEpoch,source=this.sourceEpoch,ds=this.dataSource,query=fingerprint(ds.query),prior=this.editEventActive;this.editEventActive=true;
  try{
   const context:GridGroupHeaderContext<T>={kind,path:structuredClone(path),field:leaf.field,value:structuredClone(leaf.value),columnField:sourceColumn.field,depth:line.depth,count:meta.count,aggregates:structuredClone(meta.aggregates),values:structuredClone(meta.aggregates[sourceColumn.field]??{}),collapsed};
   const content=typeof template==='function'?template(context):template;
   if(this.destroyed||this.bindingEpoch!==binding||this.sourceEpoch!==source||this.dataSource!==ds||fingerprint(ds.query)!==query)return;
   if(typeof content==='string'){if(content.length>2000)throw Error('Group header text exceeds bounds');return document.createTextNode(content)}
   if(content instanceof Node&&!content.isConnected&&!content.contains(this.element))return cloneChoicePresentation(content);
   if(content&&typeof (content as unknown as PromiseLike<unknown>).then==='function')void Promise.resolve(content).catch(()=>{});
   throw Error('Group header template must return bounded detached formatting DOM or literal text synchronously')
  }finally{this.editEventActive=prior}
 }
 private drawGroupHeader(tr:HTMLTableRowElement,line:Extract<Line<T>,{kind:'group'}>,index:number,colspan:number){
  tr.className='xv-group-row';if(!this.isVirtual)tr.dataset.xvGroupControls='true';
  const collapsed=line.path?!this.groupWindow!.isExpanded(line.path):this.dataSource.groupPaging&&line.localPath?!this.dataSource.isGroupPagingExpanded(line.localPath):this.collapsed.has(line.key);
  if(line.path)tr.dataset.groupPath=groupPathKey(line.path);else if(line.localPath)tr.dataset.groupPath=line.key;
  const columns=this.visible(),first=columns[0],groupColumn=this.columnModel.find(c=>c.field===(line.path??line.localPath)?.at(-1)?.field);
  const aligned=columns.some(c=>c.groupHeaderColumnTemplate!==undefined),template=groupColumn?.groupHeaderTemplate??first?.groupHeaderColumnTemplate,templateColumn=groupColumn?.groupHeaderTemplate!==undefined?groupColumn:first,kind=groupColumn?.groupHeaderTemplate!==undefined?'group':'column';
  const custom=template!==undefined||aligned,defaultLabel=custom&&!line.headerMeta?line.label:line.label+' ('+line.count+')',arrow=collapsed?'▸':'▾';
  const toggle=button(arrow+' '+defaultLabel,undefined,'xv-group-toggle');
  toggle.addEventListener('click',event=>{try{const source=event.detail===0?'keyboard':'pointer';if(line.path||line.localPath)this.changeGroup(line.path??line.localPath!,collapsed,source,index)}catch(error){this.report(error)}});toggle.setAttribute('aria-expanded',String(!collapsed));
  if(aligned)this.emptyControlCells(tr);const td=tr.insertCell();
  let customLabel=false;
  const apply=(target:HTMLElement,owner:Column<T>,value:GridGroupHeaderTemplate<T>,role:GridGroupHeaderContext<T>['kind'])=>{
   try{const content=this.groupHeaderContent(value,owner,role,line,collapsed);if(!content)return false;target.replaceChildren(content);return true}
   catch(error){(target.closest('td')??target).setAttribute('data-xv-group-template-error','true');try{this.report(error)}catch{}return false}
  };
  if(aligned){
   tr.dataset.xvGroupAligned='true';td.dataset.field=first.field;td.style.setProperty('--xv-group-depth',String(Math.min(line.depth,8)));td.append(toggle);
  }else{td.colSpan=colspan;td.style.paddingInlineStart=`${10+line.depth*18}px`;td.append(toggle)}
  if(custom&&line.headerMeta){
   tr.dataset.xvGroupHeader='verified';tr.dataset.xvGroupCount=String(line.headerMeta.count);
   if(template!==undefined&&templateColumn){
    const label=el('span','xv-group-header-label');
    if(apply(label,templateColumn,template,kind)){const glyph=el('span','xv-group-header-arrow',arrow);glyph.setAttribute('aria-hidden','true');toggle.replaceChildren(glyph,label);toggle.setAttribute('aria-label',defaultLabel+(label.textContent?' · '+label.textContent:''));toggle.title=label.textContent??defaultLabel;customLabel=true}
    if(label.hasAttribute('data-xv-group-template-error'))td.dataset.xvGroupTemplateError='true'
   }
  }
  if(aligned){
   // Each real cell follows the current visible leaf order and normal pinned
   // column geometry. The grouping field label wins only for the first cell.
   for(const c of columns.slice(1)){const cell=tr.insertCell();cell.dataset.field=c.field;if(!line.headerMeta||c.groupHeaderColumnTemplate===undefined)continue;const label=el('span','xv-group-header-summary');cell.append(label);if(!apply(label,c,c.groupHeaderColumnTemplate,'column'))label.textContent=Object.entries(line.headerMeta.aggregates[c.field]??{}).map(([name,v])=>`${name}: ${v??'—'}`).join(' · ');cell.title=label.textContent??''}
   if(this.editEnabled())tr.insertCell();
   if(!line.headerMeta||line.footerUnavailable){const warning=el('small','xv-group-footer-unavailable',' · Chưa xác minh tổng nhóm');td.append(warning)}return
  }
  // Legacy full-row rendering remains unchanged unless the caller asks for
  // a template; never present unverified current-page aggregates as custom.
  if(custom&&!line.headerMeta||line.footerUnavailable)td.append(el('small','xv-group-footer-unavailable',' · Chưa xác minh tổng nhóm'));
  else if(!customLabel&&line.aggregates&&!line.footerVisible){const ag=Object.entries(line.aggregates).flatMap(([field,values])=>Object.entries(values).map(([name,v])=>`${field} ${name}: ${v??'—'}`));if(ag.length)td.append(el('small','',` · ${ag.join(' · ')}`))}
 }
 private drawConventionalGroupFooter(tr:HTMLTableRowElement,line:Extract<Line<T>,{kind:'footer'}>){
  const path=line.localPath!;tr.dataset.groupPath=this.localGroupKey(path);tr.dataset.xvGroupFooter='verified';tr.dataset.xvGroupCount=String(line.count);
  const columns=this.visible(),prior=this.editEventActive;this.editEventActive=true;
  const format=(values:AggregateValues[string]|undefined)=>Object.entries(values??{}).map(([name,v])=>`${({count:'SL',sum:'Tổng',average:'TB',min:'Min',max:'Max'} as Record<string,string>)[name]}: ${typeof v==='number'?new Intl.NumberFormat('vi-VN',{maximumSignificantDigits:21}).format(v):v instanceof Date?textValue(v):v??'—'}`).join(' · ');
  try{this.emptyControlCells(tr);for(const [i,c] of columns.entries()){
   const td=tr.insertCell();td.dataset.field=c.field;
   const summary=i===0?(this.grouping.messages.footer??'Tổng nhóm')+' '+line.label+' ('+line.count+')':'',value=format(line.aggregates[c.field]);
   const fallback=()=>{td.replaceChildren();if(summary){const title=el('strong','xv-group-footer-label',summary);td.append(title)}if(value)td.append(el('span','xv-group-footer-value',value));td.title=[summary,value].filter(Boolean).join(' · ')};
   fallback();const template=c.groupFooterTemplate;if(template===undefined)continue;
   try{const context={path:structuredClone(path),count:line.count,field:c.field,aggregates:structuredClone(line.aggregates),values:structuredClone(line.aggregates[c.field]??{}),collapsed:!!line.collapsed};const content=typeof template==='function'?template(context):template;
    if(typeof content==='string'){td.textContent=content;td.title=content}else if(content instanceof Node&&content.ownerDocument===document&&!(content instanceof Document)&&!content.isConnected&&!content.contains(this.element)){td.replaceChildren(content.cloneNode(true));td.title=td.textContent??''}else{if(content&&typeof (content as unknown as PromiseLike<unknown>).then==='function')void Promise.resolve(content).catch(()=>{});throw Error('groupFooterTemplate must return detached DOM or literal text synchronously')}
   }catch(error){fallback();td.dataset.xvGroupTemplateError='true';try{this.report(error)}catch{}}
  }if(this.editEnabled())tr.insertCell()}finally{this.editEventActive=prior}
 }
 private groupChanged(path:readonly GridGroupPath<T>[],expanded:boolean){try{(expanded?this.opts.onGroupExpand:this.opts.onGroupCollapse)?.(structuredClone([...path]))}catch(error){this.report(error)}}
 private groupExpansionAllowed(path:readonly GridGroupPath<T>[],expanded:boolean,mode:GridGroupExpansionIntent<T>['mode'],source:GridGroupExpansionSource,group?:{count:number;aggregates?:AggregateValues;items?:T[]|GroupResult<T>[];itemsComplete?:boolean}):boolean{
  const handler=expanded?this.opts.onBeforeGroupExpand:this.opts.onBeforeGroupCollapse;if(!handler)return true;
  const epoch=this.bindingEpoch,sourceEpoch=this.sourceEpoch,ds=this.dataSource,query=fingerprint(ds.query),key=mode==='remoteVirtual'?groupPathKey(path.map(g=>({field:g.field,value:groupScalar(g.value)}))):this.localGroupKey(path);
  const element=[...this.body.rows].find(r=>r.dataset.groupPath===key&&r.classList.contains('xv-group-row')&&r.isConnected);
  if(source!=='programmatic'&&(!element||!group))return false;
  const leaf=path.at(-1)!;
  let veto=false;
  const event:GridGroupExpansionIntent<T>={sender:this,path:structuredClone([...path]),expanded,previousExpanded:!expanded,source,mode,
   group:group?structuredClone({field:leaf.field,value:leaf.value,path:[...path],count:group.count,aggregates:group.aggregates,hasSubgroups:path.length<ds.query.group.length,...(group.items?{items:group.items}:{}),itemsComplete:group.itemsComplete===true}):undefined,
   element,get defaultPrevented(){return veto},preventDefault:()=>{veto=true}};
  this.queryEventActive=true;
  try{const result=handler.call(this,event);if(result===false)veto=true;else if(result!==undefined&&result!==true){void Promise.resolve(result).catch(()=>{});throw Error('Group expansion callback must return boolean or void synchronously')}}catch(error){veto=true;this.report(error)}finally{this.queryEventActive=false}
  return !veto&&!this.destroyed&&!this.editing&&!this.bindingPaused&&!this.bindingDeferred&&this.bindingEpoch===epoch&&this.sourceEpoch===sourceEpoch&&this.dataSource===ds&&fingerprint(ds.query)===query&&(!element||element.isConnected&&this.body.contains(element)&&element.dataset.groupPath===key)
 }
 private groupExpansionGuard(){if(this.destroyed||this.editing||this.editEventActive||this.queryEventActive||this.restoringState||this.bindingPaused||this.bindingDeferred||this.replacingSource)throw Error('Group expansion unavailable during active Grid operation')}
 /** Expand/collapse the typed path of a conventional group, or a remote logical group. */
 expandGroup(path:readonly GridGroupPath<T>[]):boolean{return this.changeGroup(path,true)}
 collapseGroup(path:readonly GridGroupPath<T>[]):boolean{return this.changeGroup(path,false)}
 private changeGroup(path:readonly GridGroupPath<T>[],expanded:boolean,source:GridGroupExpansionSource='programmatic',anchorIndex?:number):boolean{
  this.groupExpansionGuard();if(!Array.isArray(path)||!path.length||!this.snapshot.query.group.length)throw Error('Unknown group path');path=structuredClone([...path]);
  if(this.activeRemoteGroupedVirtual())return this.changeRemoteGroup(path.map(g=>({field:g.field,value:groupScalar(g.value)})),expanded,source,anchorIndex);
  if(!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)throw Error('Group page not settled');
  if(this.dataSource.groupPaging){
   const ds=this.dataSource,epoch=this.sourceEpoch,handler=expanded?this.opts.onBeforeGroupExpand:this.opts.onBeforeGroupCollapse;
   const info=ds.inspectGroupPagingExpansion(path,expanded,!!handler);if(!info.changed||!this.groupExpansionAllowed(path,expanded,'groupPaging',source,info))return false;
   this.groupFocus=this.localGroupKey(path);
   return ds.setGroupPagingExpanded(path,expanded,()=>{if(!this.destroyed&&this.dataSource===ds&&this.sourceEpoch===epoch){if(this.nativeScopedCells)this.clearCells();this.groupChanged(path,expanded)}})
  }
  const groups=this.isVirtual&&!this.dataSource.remote?this.allGroups:this.dataSource.remote?this.snapshot.groups:makeGroups(this.snapshot.data,this.snapshot.query.group);let nodes=groups??[],node:GroupResult<T>|undefined;for(let i=0;i<path.length;i++){const item=path[i];node=nodes.find(n=>this.localGroupKey([{field:n.field,value:n.value}])===this.localGroupKey([item]));if(!node)throw Error('Unknown group path');nodes=node.hasSubgroups?node.items as GroupResult<T>[]:[]}
  // Keep the visible-page membership requirement; use the same full local
  // group metadata as a verified header/footer for the event's count and child proof.
  if((this.groupFooterEnabled||this.groupHeaderTemplatesEnabled)&&!this.dataSource.remote&&!this.isVirtual){let whole=this.snapshot.groups??[];let verified:GroupResult<T>|undefined;for(const part of path){verified=whole.find(g=>this.localGroupKey([{field:g.field,value:g.value}])===this.localGroupKey([part]));if(!verified)break;whole=verified.hasSubgroups?verified.items as GroupResult<T>[]:[]}if(verified)node=verified}
  const key=this.localGroupKey(path);if(this.collapsed.has(key)===!expanded||!this.groupExpansionAllowed(path,expanded,'conventional',source,{count:node!.count,aggregates:node!.aggregates,...((expanded?this.opts.onBeforeGroupExpand:this.opts.onBeforeGroupCollapse)?boundedGroupEventItems(node!):{})}))return false;
  this.cancelScrollIntent();if(source!=='programmatic')this.stickyGroups?.rememberHeader(key);this.groupFocus=key;if(expanded)this.collapsed.delete(key);else this.collapsed.add(key);if(this.isVirtual&&!this.dataSource.remote)this.localLines=this.flatten(this.allGroups);if(this.nativeScopedCells)this.clearCells();this.groupChanged(path,expanded);this.schedule();return true
 }
 private changeRemoteGroup(path:GroupPath<T>,expanded:boolean,source:GridGroupExpansionSource,anchorIndex=Math.floor(this.scroll.scrollTop/this.rowHeight)):boolean{
  this.groupExpansionGuard();if(!this.activeRemoteGroupedVirtual())throw Error('Grouped remote virtual is not active');const window=this.groupWindow!,info=window.inspectExpansion(path,expanded);if(!info.changed||!this.groupExpansionAllowed(info.path,expanded,'remoteVirtual',source,info.group))return false;
  if(!window.setExpanded(info.path,expanded))return false;if(this.nativeScopedCells)this.clearCells();this.cancelScrollIntent();this.pendingIndex=Math.max(0,anchorIndex);this.groupFocus=groupPathKey(info.path);this.groupFocusAnchor=source==='keyboard'&&document.activeElement instanceof Element&&document.activeElement.closest('.xv-group-toggle')!==null&&this.body.contains(document.activeElement);if(this.groupFocusAnchor)this.scroll.focus({preventScroll:true});this.groupChanged(info.path,expanded);this.schedule();return true
 }
 private groupPanelEnabled(){return this.grouping.panel&&this.opts.toolbar!==false}
 private newGroup(field:Path<T>):Group<T>{const c=this.columnModel.find(col=>col.field===field);if(!c||!this.grouping.enabled||!columnGroupEnabled(c.groupable))throw Error('Grouping unavailable for column');return {field,dir:columnGroupDirection(c.groupable,this.grouping.dir),...(this.groupAggregateDescriptors.length?{aggregates:this.groupAggregateDescriptors.map(a=>({...a}))}:{})}}
 private groupChange(groups:Group<T>[]){void this.applyQuery({group:groups}).catch(e=>this.report(e))}
 private bindGroupDrag(node:HTMLElement,field:Path<T>,origin:'column'|'chip'){
  node.draggable=true;node.addEventListener('dragstart',e=>{
   if(!this.groupPanelEnabled()||this.destroyed||this.editing||this.mutationPending||this.bindingPaused||this.bindingDeferred||!e.dataTransfer){e.preventDefault();return}
   this.groupDrag={field,origin,source:this.dataSource,query:fingerprint(this.dataSource.query)};
   e.dataTransfer.setData('application/x-xom-ui-group',String(field));e.dataTransfer.effectAllowed='move';
  });node.addEventListener('dragend',()=>{this.groupDrag=undefined;this.toolbar.querySelector('.xv-group-panel')?.classList.remove('xv-group-drop-active')})
 }
 private validGroupDrag(e:DragEvent){const d=this.groupDrag;return !!d&&this.groupPanelEnabled()&&!this.destroyed&&d.source===this.dataSource&&d.query===fingerprint(this.dataSource.query)&&!!e.dataTransfer&&e.dataTransfer.types.includes('application/x-xom-ui-group')&&!this.editing&&!this.mutationPending}
 private renderGroupPanel(groups:readonly Group<T>[]):HTMLElement{
  const panel=el('div','xv-group-panel');panel.setAttribute('role','group');panel.setAttribute('aria-label',this.messages.groupingHeaderLabel??'Vùng nhóm cột');
  const caption=el('span','xv-group-caption',this.grouping.messages.caption??'Nhóm theo');panel.append(caption);
  const available=this.visible().filter(c=>columnGroupEnabled(c.groupable)&&!groups.some(g=>g.field===c.field));
  const canAdd=available.length>0;
  const add=(field:Path<T>)=>{const c=this.visible().find(x=>x.field===field&&columnGroupEnabled(x.groupable));if(!c||this.dataSource.query.group.some(g=>g.field===field))return;this.groupChange([...this.dataSource.query.group,this.newGroup(field)])};
  const dropAt=(event:DragEvent,before?:Path<T>)=>{if(!this.validGroupDrag(event))return;event.preventDefault();event.stopPropagation();panel.classList.remove('xv-group-drop-active');const drag=this.groupDrag!;this.groupDrag=undefined;
   if(event.dataTransfer?.getData('application/x-xom-ui-group')!==String(drag.field))return;
   const current=this.dataSource.query.group;if(before===drag.field)return;const old=current.find(g=>g.field===drag.field);if(!old&&!this.visible().some(c=>c.field===drag.field&&columnGroupEnabled(c.groupable)))return;
   const next=current.filter(g=>g.field!==drag.field),at=before===undefined?next.length:next.findIndex(g=>g.field===before);if(at<0)return;next.splice(at,0,old??this.newGroup(drag.field));if(fingerprint(next)!==fingerprint(current))this.groupChange(next)
  };
  panel.addEventListener('dragover',e=>{if(this.validGroupDrag(e)){e.preventDefault();e.dataTransfer!.dropEffect='move';panel.classList.add('xv-group-drop-active')}});
  panel.addEventListener('dragleave',e=>{if(!(e.relatedTarget instanceof Node)||!panel.contains(e.relatedTarget))panel.classList.remove('xv-group-drop-active')});
  panel.addEventListener('drop',e=>dropAt(e));
  if(!groups.length)panel.append(el('span','xv-group-empty',this.grouping.messages.empty??'Kéo tiêu đề cột vào đây hoặc chọn cột'));
  for(const [i,g] of groups.entries()){
   const title=this.columnModel.find(c=>c.field===g.field)?.title??String(g.field),chip=el('div','xv-group-chip');chip.dataset.groupField=String(g.field);this.contextGroupChips.set(chip,{field:g.field,index:i});this.bindGroupDrag(chip,g.field,'chip');chip.addEventListener('drop',e=>dropAt(e,g.field));
   const sort=button(title,()=>this.groupChange(this.dataSource.query.group.map(x=>x.field===g.field?{...x,dir:x.dir==='asc'?'desc':'asc'}:x)),'xv-group-sort');sort.setAttribute('aria-label','Đổi thứ tự nhóm '+title+' ('+(g.dir==='asc'?'tăng':'giảm')+')');sort.replaceChildren(icon(g.dir==='asc'?'sortAsc':'sortDesc'),el('span','xv-group-sort-label',title));sort.title=title;chip.append(sort);
   const move=(delta:number)=>{const next=this.dataSource.query.group,at=next.findIndex(x=>x.field===g.field),to=at+delta;if(at<0||to<0||to>=next.length)return;[next[at],next[to]]=[next[to],next[at]];this.groupChange(next)};
   const prev=button('‹',()=>move(-1),'xv-group-move xv-btn');prev.setAttribute('aria-label','Đưa nhóm '+title+' lên trước');prev.disabled=i===0;
   const next=button('›',()=>move(1),'xv-group-move xv-btn');next.setAttribute('aria-label','Đưa nhóm '+title+' ra sau');next.disabled=i===groups.length-1;
   if(!this.groupContextEnabled()||!this.groupContextMoves())chip.append(prev,next);
   if(this.groupContextEnabled()){const context=iconButton('more','Tùy chọn nhóm '+title,()=>this.openContextMenu(context));context.classList.add('xv-group-context');context.setAttribute('aria-haspopup','menu');context.setAttribute('aria-expanded','false');chip.append(context)}
   chip.append(iconButton('close',(this.grouping.messages.remove??'Bỏ nhóm')+' '+title,()=>this.groupChange(this.dataSource.query.group.filter(x=>x.field!==g.field))));panel.append(chip)
  }
  if(canAdd){const choices=el('details','xv-group-choices');choices.append(el('summary','xv-btn',this.grouping.messages.add??'Thêm nhóm'));const menu=el('div','xv-group-choice-list');for(const c of available)menu.append(button(c.title,()=>{choices.open=false;add(c.field)},'xv-group-choice xv-btn'));choices.append(menu);panel.append(choices)}
  return panel
 }
 private toolbarSelectedRecord():{id:RowId;row:HTMLTableRowElement;field?:Path<T>}|undefined{
  if(this.destroyed||this.bindingPaused||this.bindingDeferred||this.initialRestorePending||this.isVirtual||this.editing||this.mutationPending||this.editEventActive||this.queryEventActive||!this.editEnabled()||!this.canStageRemote()||(!this.snapshot.settled&&!this.dataSource.canEditOffline())||this.snapshot.loading||this.snapshot.error)return;
  const active=this.opts.cellSelection?this.activeCell:undefined,id=this.opts.cellSelection?active?.id:this.getSelection().at(-1);if(id===undefined||this.dataSource.getDraft(id)?.kind==='delete')return;
  const rows=this.keyedItems().filter(row=>row.dataset.rowKey===JSON.stringify([typeof id,id])&&this.boundRecord(row));if(rows.length!==1)return;
  const field=active?.field,c=this.visible().find(col=>col.field===field);return {id,row:rows[0],...(c&&c.editable!==false&&c.field!==this.dataSource.idField?{field:c.field}:{})}
 }
 private syncToolbarRecordTools(){
  if(!this.toolbar||this.destroyed)return;const controls=[...this.toolbar.querySelectorAll<HTMLButtonElement>('[data-xv-toolbar-command=edit],[data-xv-toolbar-command=destroy],[data-xv-toolbar-command=update],[data-xv-toolbar-command=canceledit]')];if(!controls.length)return;
  const target=this.toolbarSelectedRecord(),inline=!!this.inline&&!this.inline.pending&&!this.mutationPending&&!this.editEventActive;
  for(const node of controls){const name=node.dataset.xvToolbarCommand;
   const enabled=name==='edit'?!!target&&this.remoteWrite('update')&&(this.editMode()!=='incell'||target.field!==undefined):name==='destroy'?!!target&&this.remoteWrite('destroy'):inline;
   node.disabled=!enabled;node.hidden=!enabled&&!this.toolbarShowInactive
  }
 }
 private executeToolbarRecordTool(name:'edit'|'destroy'|'update'|'canceledit',button:HTMLButtonElement){
  if(this.destroyed||button.disabled||!button.isConnected||!this.toolbar.contains(button))return;
  try{if(name==='update'){if(this.inline&&!this.inline.pending)void this.saveRow();return}if(name==='canceledit'){if(this.inline&&!this.inline.pending)this.cancelRow();return}
   const target=this.toolbarSelectedRecord();if(!target)return;
   if(name==='destroy'){if(this.remoteWrite('destroy'))this.removeRow(target.id)}else if(this.remoteWrite('update')){if(this.editMode()==='incell'){if(target.field!==undefined)this.editCell(target.id,target.field)}else this.editRow(target.row)}
  }catch(error){this.report(error)}
 }
 private renderToolbar(){if(this.contextSession?.context.area==='groups')this.dismissContext(false,true);const items=this.toolbarItems,requested=items!==undefined,commands=new Map<GridToolbarCommand,HTMLElement>(),command=(name:GridToolbarCommand)=>items?.find(item=>item.kind==='command'&&item.name===name),trayOpen=this.toolbar.querySelector<HTMLDetailsElement>('details.xv-batch-tray')?.open??false,extras:HTMLElement[]=[];const oldColumnMenu=this.toolbarColumnPopup,active=document.activeElement,columnFocus=!!oldColumnMenu&&(oldColumnMenu.node.contains(active)||oldColumnMenu.node.closest('dialog[open]')?.contains(active)||this.toolbar.querySelector('[data-xv-toolbar-command=columns]')===active);this.toolbarColumnPopup=undefined;oldColumnMenu?.destroy();this.clearToolbarQueryPopups();const searchFocused=this.searchInput===document.activeElement,caret=searchFocused?this.searchInput?.selectionStart:null;this.toolbar.replaceChildren();this.toolbar.hidden=this.opts.toolbar===false;if(this.toolbar.hidden)return;
 const put=(name:GridToolbarCommand,control:HTMLElement,force=false,dynamic=false)=>{
  const configured=command(name);
  if(!requested){this.toolbar.append(control);return}
  if(!configured){if(force)this.toolbar.append(control);return}
  if(configured.kind!=='command')return;
  control.dataset.xvToolbarCommand=name;
  if(configured.text&&!dynamic){if(control instanceof HTMLInputElement){control.placeholder=configured.text;control.setAttribute('aria-label',configured.text)}else{control.textContent=configured.text;control.classList.remove('xv-icon-btn');control.setAttribute('aria-label',configured.text)}}
  if(configured.title&&(!(control instanceof HTMLButtonElement)||!control.disabled||!control.title))control.title=configured.title;
  commands.set(name,control);
 };
 const groups=this.snapshot.query.group;if(this.groupPanelEnabled())this.toolbar.append(this.renderGroupPanel(groups));else for(const g of groups){const chip=el('span','xv-chip xv-grid-group-chip',`${this.columnModel.find(c=>c.field===g.field)?.title??g.field}`);if(this.grouping.enabled)chip.append(iconButton('close',this.grouping.messages.remove??'Bỏ nhóm',()=>void this.applyQuery({group:groups.filter(x=>x.field!==g.field)})));this.toolbar.append(chip)}if(this.filterMap.size||this.searchTerm||command('clearFilters')){const clear=button(this.messages.clearButtons?.clearFiltering??'Xóa lọc',()=>this.clearFilters());clear.disabled=!this.filterMap.size&&!this.searchTerm;put('clearFilters',clear)}if(this.opts.allowPaste&&!command('paste')){const modes=el('div','xv-paste-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Chế độ dán');for(const mode of ['replace','insert'] as const){const control=button(mode==='replace'?'Dán đè':'Dán thêm',()=>{try{this.setPasteMode(mode)}catch(e){this.report(e)}});control.dataset.xvPasteMode=mode;control.setAttribute('aria-pressed',String(this.pasteMode===mode));control.disabled=!this.editEnabled()||this.dataSource.remote&&!this.dataSource.remoteBatchEnabled||mode==='insert'&&!this.opts.pasteCreate&&!this.editOptions().create;control.title=mode==='insert'?'Tạo bản ghi mới bằng dữ liệu đã dán (cần ID mới)':'Thay giá trị các ô đang chọn';modes.append(control)}this.toolbar.append(modes)}
 if(this.aiConfig||this.smartConfig){if(this.aiConfig){const ai=button("Trợ lý AI",()=>this.openSmartPanel(false),"xv-btn xv-ai-trigger");ai.dataset.xvAiAssistant="";ai.setAttribute("aria-haspopup","dialog");ai.disabled=!this.aiAvailable();if(command('aiAssistant'))put('aiAssistant',ai);else this.toolbar.append(ai)}if(this.smartConfig){const smart=button("SmartBox",()=>this.openSmartPanel(true),"xv-btn xv-ai-trigger");smart.dataset.xvSmartBox="";smart.setAttribute("aria-haspopup","dialog");smart.disabled=!this.dataSource.online()||this.dataSource.hasChanges();if(command('smartBox'))put('smartBox',smart);else this.toolbar.append(smart)}}
 if(this.opts.search&&!this.smartConfig?.search&&(!requested||command('search'))){if(!this.searchInput){const input=el('input','xv-input xv-grid-search');input.type='search';input.maxLength=1000;input.setAttribute('aria-label','Tìm kiếm bảng');input.placeholder=(typeof this.opts.search==='object'?this.opts.search.placeholder:undefined)??this.messages.commands?.search??'Tìm kiếm…';let composing=false;this.searchDelay=debounce((term:string)=>{void this.search(term)},typeof this.opts.search==='object'?this.opts.search.debounceMs??300:300);input.addEventListener('compositionstart',()=>{composing=true;this.searchDelay?.cancel()},{signal:this.events.signal});input.addEventListener('compositionend',()=>{composing=false;this.searchDelay?.(input.value)},{signal:this.events.signal});input.addEventListener('input',()=>{if(!composing)this.searchDelay?.(input.value)},{signal:this.events.signal});this.searchInput=input}this.searchInput.disabled=!this.dataSource.online()||this.dataSource.hasOfflineChanges();put('search',this.searchInput)}
 if(this.dataSource.batchEnabled&&(!this.dataSource.autoSync||this.dataSource.hasChanges()||command('save')||command('cancel'))){
  const ds=this.dataSource,pending=ds.hasChanges(),state=ds.getBatchState(),locked=state.phase==='syncing',uncertain=state.phase==='uncertain',rejected=state.phase==='conflict'||state.phase==='rejected';
  const run=(fn:()=>Promise<DataSnapshot<T>>)=>{void Promise.resolve().then(fn).catch(e=>this.report(e))};
  const save=button(!ds.online()&&ds.offlineEdits?'Chờ kết nối':uncertain?'Thử lưu lại':locked?'Đang lưu…':this.messages.commands?.save??'Lưu thay đổi',()=>run(()=>this.saveChanges()),'xv-btn xv-primary'),
    cancel=button(this.messages.commands?.cancel??'Hủy thay đổi',()=>run(()=>this.cancelChanges()));
  save.disabled=!pending||locked||rejected||!ds.online();cancel.disabled=!pending||locked||uncertain;put('save',save,pending,uncertain||locked||!ds.online()&&ds.offlineEdits);put('cancel',cancel,pending);
  if(pending){const badge=el('span','xv-chip',ds.pendingCount()+(!ds.online()&&ds.offlineEdits&&!uncertain&&!rejected?' thay đổi xếp hàng':uncertain?' thay đổi chờ xác minh':locked?' thay đổi đang gửi':rejected?' thay đổi bị từ chối':' thay đổi chưa lưu'));this.toolbar.append(badge)}
  if(pending){const details=el('details','xv-batch-tray');const summary=el('summary','',ds.remoteBatchEnabled?'Xem bản nháp · Tổng và phân trang theo dữ liệu đã lưu':'Xem bản nháp');details.append(summary);const list=el('ul');const ids=ds.getDirtyIds();for(const id of ids.slice(0,15)){const draft=ds.getDraft(id),label=ids.some(other=>other!==id&&String(other)===String(id))?String(id)+' ('+(typeof id==='string'?'chuỗi':'số')+')':String(id);const entry=el('li','xv-batch-row');entry.append(el('span','', (draft?({create:'Thêm',update:'Sửa',delete:'Xóa'} as const)[draft.kind]:'Sửa đổi')+' · '+label));const undo=button('Hủy bản ghi',()=>run(()=>this.cancelChanges(id)));undo.setAttribute('aria-label','Hủy bản ghi '+label);undo.disabled=locked||uncertain||rejected||ds.autoSync;entry.append(undo);list.append(entry)}if(ids.length>15)list.append(el('li','',`… và ${ids.length-15} bản ghi khác`));details.append(list);details.open=trayOpen;extras.push(details)}
  if(ds.remoteBatchEnabled&&(uncertain||rejected)){const msg=el('span','xv-batch-message',uncertain?'Chưa xác định kết quả lưu. Thử lưu lại cùng giao dịch; không được hủy.':state.message??'Máy chủ từ chối. Hủy bản nháp và tải lại rồi sửa lại.');msg.setAttribute('role','alert');extras.push(msg)}
 }

 if(this.dataSource.transportMutationEnabled){const ds=this.dataSource,state=ds.getMutationState();if(state.phase!=='idle'){const message=el('span','xv-batch-message',state.phase==='uncertain'?'Chưa xác minh giao dịch · thử lại cùng mã':state.phase==='sending'?'Đang gửi giao dịch…':state.message??'Giao dịch bị từ chối');message.setAttribute('role','status');extras.push(message);if(state.phase==='uncertain'){const retry=button('Thử lại giao dịch',()=>{void ds.retryMutation().catch(e=>this.report(e))},'xv-btn xv-primary');retry.disabled=!ds.online();this.toolbar.append(retry)}if(state.phase==='conflict'||state.phase==='rejected')this.toolbar.append(button('Bỏ giao dịch bị từ chối',()=>{ds.dismissMutation();void this.refresh()}))}}
 if(!requested)this.toolbar.append(el('span','xv-spacer'));
 const canCreate=this.editEnabled()&&(!this.dataSource.remote||(this.editOptions().create||this.dataSource.generatedIdentityCreate)&&this.remoteWrite('create'));
 if(canCreate||command('create')){const create=button(this.messages.commands?.create??'Thêm bản ghi',()=>this.openEditor(null),'xv-btn xv-primary');create.disabled=!canCreate||!this.canStageRemote();if(!canCreate)create.title='Thêm bản ghi không được hỗ trợ';put('create',create)}
 {const csv=button('CSV',()=>this.downloadCsv(),'xv-btn');csv.disabled=!!this.snapshot.offline||this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges();if(csv.disabled)csv.title=this.snapshot.offline?'Ngoại tuyến: chưa xác minh dữ liệu':'Lưu hoặc hủy bản nháp trước khi xuất';put('csv',csv)}
 for(const kind of ['sort','group'] as const)if(command(kind)){const control=button(kind==='sort'?this.messages.commands?.sort??'Sắp xếp':this.messages.commands?.group??'Nhóm',()=>{});control.disabled=!this.toolbarQueryFields(kind).length||!this.dataSource.online()||this.dataSource.hasOfflineChanges()||!this.snapshot.settled||this.snapshot.loading||!!this.snapshot.error;put(kind,control)}
 if(command('filter')){const control=button(this.messages.commands?.filter??'Bộ lọc',()=>{});control.disabled=!this.toolbarFilterFields().length||!this.dataSource.online()||this.dataSource.hasOfflineChanges()||!this.snapshot.settled||this.snapshot.loading||!!this.snapshot.error;put('filter',control)}
 if(command('selectAll')){const configured=command('selectAll'),label=configured?.kind==='command'?configured.text??this.bulkSelectionLabel():this.bulkSelectionLabel();put('selectAll',this.selectionCheckbox(label,true,undefined,undefined,true),false,true)}
 if(command('columnChooser')){const control=button(this.messages.commands?.columnchooser??'Chọn cột',()=>{});control.disabled=!this.columnModel.some(c=>c.menu!==false)||this.editing||this.mutationPending||this.bindingPaused||this.bindingDeferred;put('columnChooser',control)}
 if(command('columns')){const columns=button(this.columnMenuConfig.messages.columns??'Cột hiển thị',()=>{},'xv-btn xv-toolbar-columns');columns.prepend(icon('columns'));columns.disabled=!this.globalMenuAvailable();if(columns.disabled)columns.title='Không có tùy chọn cột được bật';put('columns',columns)}
 for(const name of ['edit','destroy','update','canceledit'] as const)if(command(name)){const defaults={edit:'Sửa bản ghi đã chọn',destroy:'Xóa bản ghi đã chọn',update:'Lưu bản ghi',canceledit:'Hủy chỉnh sửa'},control=button(this.messages.commands?.[name]??defaults[name],()=>this.executeToolbarRecordTool(name,control));if(name==='update')control.addEventListener('pointerdown',e=>e.preventDefault());put(name,control)}
 for(const name of ['excel','pdf'] as const)if(command(name)){const control=button(this.messages.commands?.[name]??(name==='excel'?'Excel':'PDF'),()=>void this.executeToolbarReport(name,control));put(name,control)}
 if(command('paste')){const control=button('Dán',()=>{});control.disabled=!this.pasteToolAvailable()&&!this.pasteToolAvailable('insert');put('paste',control)}
 for(const name of ['aiAssistant','smartBox'] as const)if(command(name)&&!commands.has(name)){const control=button(name==='aiAssistant'?'Trợ lý AI':'SmartBox',()=>{});control.disabled=true;put(name,control)}
 const refresh=iconButton('refresh','Làm mới',()=>void this.refresh());
 if(requested){
  put('refresh',refresh);
  for(const name of ['save','cancel'] as const)if(command(name)&&!commands.has(name)){const control=button(name==='save'?this.messages.commands?.save??'Lưu thay đổi':this.messages.commands?.cancel??'Hủy thay đổi',()=>{});control.disabled=true;control.title='Chỉ dùng với DataSource batch';put(name,control)}
  const ordered=el('div','xv-toolbar-items');ordered.setAttribute('role','group');ordered.setAttribute('aria-label','Lệnh bảng');
  for(const item of items){
   if(item.kind==='separator'||item.kind==='spacer'){const spacer=el('span',item.kind==='separator'?'xv-toolbar-separator':'xv-spacer');spacer.setAttribute('aria-hidden','true');ordered.append(spacer);continue}
   if(item.kind==='command'){const control=commands.get(item.name);if(control)ordered.append(control);continue}
   if(item.kind==='action'){const control=button(item.text,()=>this.runToolbarAction(item,control));control.dataset.xvToolbarCommand=item.name;if(item.title)control.title=item.title;control.disabled=item.disabled||this.toolbarTasks.has(item.name);if(this.toolbarTasks.has(item.name))control.setAttribute('aria-busy','true');ordered.append(control)}
  }
  this.toolbar.append(ordered);
 }
 for(const {label,handler} of this.toolbarActions.values())this.toolbar.append(button(label,()=>{void Promise.resolve().then(handler).catch(e=>this.report(e))}));
 if(!requested)this.toolbar.append(refresh);
 this.toolbar.append(...extras);
 for(const kind of ['sort','group'] as const){const anchor=commands.get(kind);if(anchor instanceof HTMLButtonElement&&!anchor.disabled)this.bindToolbarQueryMenu(anchor,kind)}
 const filterAnchor=commands.get('filter');if(filterAnchor instanceof HTMLButtonElement&&!filterAnchor.disabled)this.bindToolbarFilterMenu(filterAnchor);
 const pasteAnchor=commands.get('paste');if(pasteAnchor instanceof HTMLButtonElement)this.bindPasteToolbarMenu(pasteAnchor);
 const chooserAnchor=commands.get('columnChooser');if(chooserAnchor instanceof HTMLButtonElement&&!chooserAnchor.disabled)this.bindColumnChooser(chooserAnchor);
 const columnAnchor=commands.get('columns');if(columnAnchor instanceof HTMLButtonElement&&!columnAnchor.disabled){this.bindGlobalColumnMenu(columnAnchor);if(columnFocus)columnAnchor.focus({preventScroll:true})}
 this.syncToolbarRecordTools();this.syncToolbarReportTools();this.syncPasteToolbarMode();this.syncSelectionControls();
 if(searchFocused&&this.searchInput?.isConnected){this.searchInput.focus({preventScroll:true});if(typeof caret==='number')try{this.searchInput.setSelectionRange(caret,caret)}catch{}}
 }
 private cancelToolbarTasks(){for(const task of this.toolbarTasks.values())task.controller.abort();this.toolbarTasks.clear()}
 private runToolbarAction(item:Extract<NormalizedToolbarItem<T>,{kind:'action'}>,control:HTMLButtonElement){
  if(this.destroyed||control.disabled||item.disabled||this.toolbarTasks.has(item.name)||this.blockDraft())return;
  const task={epoch:this.sourceEpoch,controller:new AbortController()};this.toolbarTasks.set(item.name,task);control.disabled=true;control.setAttribute('aria-busy','true');
  const current=()=>!this.destroyed&&this.sourceEpoch===task.epoch&&this.toolbarTasks.get(item.name)===task&&!task.controller.signal.aborted;
  void Promise.resolve().then(()=>{if(current())return item.action.call(this,Object.freeze({sender:this,name:item.name,signal:task.controller.signal}))}).catch(error=>{if(current())this.report(error)}).finally(()=>{
   if(!current())return;this.toolbarTasks.delete(item.name);
   const live=[...this.toolbar.querySelectorAll<HTMLButtonElement>('button[data-xv-toolbar-command]')].find(b=>b.dataset.xvToolbarCommand===item.name);
   if(live){live.removeAttribute('aria-busy');live.disabled=item.disabled||!!this.inline}
  });
 }
 private renderPager(){
  this.pagerWidget?.destroy();this.pagerWidget=undefined;this.pagerElement.replaceChildren();this.pagerElement.hidden=this.pagerDisposed||this.opts.pageable===false;if(this.pagerDisposed)return;if(this.bindingPaused){this.pagerElement.textContent='Chưa hiển thị dữ liệu mới';return}
  if(this.pagerElement.hidden)return;
  if(this.activeRemoteGroupedVirtual()){this.pagerElement.textContent=`Cuộn ảo nhóm · ${this.groupWindow?.total??0} dòng / ${this.groupWindow?.recordTotal??0} bản ghi`;return}
  if(this.activeRemoteVirtual()||(this.isVirtual&&!this.dataSource.remote)){this.pagerElement.append(el('span','',`Cuộn ảo · ${this.activeRemoteVirtual()?(this.window?.total??0):this.snapshot.total} bản ghi`));return}
  const config=typeof this.opts.pageable==='object'?this.opts.pageable:{},configured=typeof this.opts.pageable==='object'||this.opts.pageable===true,messages=this.pagerMessages,pagerSource=this.dataSource,pagerSnapshot=this.snapshot;this.pagerElement.classList.toggle('xv-pager-responsive',config.responsive===true&&config.previousNext!==false);
  const {offset,take}=this.snapshot.query,total=this.snapshot.total,current=Math.floor(offset/take)+1,last=Math.max(1,Math.ceil(total/take)),busy=this.snapshot.loading||!this.snapshot.settled||!!this.snapshot.error||!!this.snapshot.offline||this.dataSource.hasOfflineChanges();
  if(config.alwaysVisible===false&&!this.pagerAll&&!busy&&total<take){this.pagerElement.hidden=true;return}
  const go=(page:number)=>{if(this.destroyed||this.pagerDisposed||this.dataSource!==pagerSource||this.snapshot!==pagerSnapshot||this.snapshot.query.offset!==offset||this.snapshot.query.take!==take||this.snapshot.loading||!this.snapshot.settled||this.blockDraft()||busy)return;void this.applyQuery({offset:(Math.max(1,Math.min(last,page))-1)*take})};
  const nav=(name:string,label:string,page:number,disabled:boolean)=>{const b=iconButton(name,label,()=>go(page));if(name==='first'||name==='last')b.classList.add('xv-page-edge');b.disabled=disabled||busy;return b};
  if(configured&&config.previousNext!==false)this.pagerElement.append(nav('first',messages.first??'Trang đầu',1,current<=1));
  if(config.previousNext!==false)this.pagerElement.append(nav('left',messages.previous??'Trang trước',current-1,current<=1));
  const count=config.numeric===false?0:config.buttonCount??(configured?5:0);
  if(count){const start=Math.max(1,Math.min(current-Math.floor(count/2),last-count+1)),end=Math.min(last,start+count-1);
   const more=(target:number,side:'previous'|'next')=>{const label=(messages.morePages??'Thêm trang')+' · '+(messages.page??'Trang')+' '+target;const b=button('…',()=>go(target),'xv-btn xv-page-more');b.dataset.direction=side;b.title=label;b.setAttribute('aria-label',label);b.disabled=busy;return b};
   if(start>1)this.pagerElement.append(more(start-1,'previous'));
   for(let page=start;page<=end;page++){const b=button(String(page),()=>go(page),'xv-btn xv-page-button');b.setAttribute('aria-label',(messages.page??'Trang')+' '+page);b.disabled=busy||page===current;if(page===current)b.setAttribute('aria-current','page');this.pagerElement.append(b)}if(end<last)this.pagerElement.append(more(end+1,'next'))}
  else if(config.numeric!==false&&!config.input)this.pagerElement.append(el('span','',`${messages.page??'Trang'} ${current} ${pagerText(messages.of??'/ {0}',[last])}`));
  if(config.previousNext!==false)this.pagerElement.append(nav('right',messages.next??'Trang sau',current+1,current>=last));
  if(configured&&config.previousNext!==false)this.pagerElement.append(nav('last',messages.last??'Trang cuối',last,current>=last));
  if(config.input){const input=el('input','xv-input xv-page-input');input.type='number';input.min='1';input.max=String(last);input.step='1';input.value=String(current);input.disabled=busy;input.setAttribute('aria-label','Đến trang');const apply=()=>{const n=Number(input.value);if(Number.isSafeInteger(n)&&n>=1&&n<=last)go(n);else input.value=String(current)};input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply()}});const jump=button('Đến',apply);jump.disabled=busy;this.pagerElement.append(input,jump)}
  const availableSizes=config.pageSizes===true?[5,10,20,50,100]:Array.isArray(config.pageSizes)?config.pageSizes:[];if(availableSizes.length){const host=el('div','xv-page-size');this.pagerElement.append(host);const sizes=[...new Set([...availableSizes.filter((v):v is number=>typeof v==='number'),take])].sort((a,b)=>a-b),items:{value:GridPageSize;label:string;disabled?:boolean}[]=sizes.map(value=>({value,label:value+' / trang'}));if(this.allPageConfigured())items.push({value:'all',label:(messages.all??'Tất cả')+' (≤ '+allPageLimit+')',disabled:!this.allPageAvailable()});this.pagerWidget=createDropDownList(host,{messages:this.choiceMessages,adaptiveMode:config.adaptiveMode??this.adaptiveMode,items,value:this.pagerAll?'all':take,label:messages.itemsPerPage??'Số dòng mỗi trang',disabled:busy,onChange:value=>{if((typeof value==='number'||value==='all')&&value!==(this.pagerAll?'all':take))queueMicrotask(()=>{if(!this.destroyed&&!this.pagerDisposed&&this.dataSource===pagerSource&&!this.blockDraft()&&this.dataSource.pageSize()===take)void this.changePageSize(value).catch(e=>{if(!this.destroyed){this.report(e);this.renderPager()}})})}})}
  if(config.refresh)this.pagerElement.append(iconButton('refresh',messages.refresh??'Tải lại trang',()=>{if(!this.pagerDisposed&&!this.destroyed)void this.refresh()}));
  if(config.info!==false)this.pagerElement.append(el('span','xv-spacer'),el('span','xv-page-info',this.snapshot.loading?this.messages.loading??'Đang tải…':total===0&&messages.empty?messages.empty:pagerText(messages.display??'{0}–{1} / {2}',[total?Math.min(offset+1,total):0,Math.min(offset+take,total),total])+(this.snapshot.groupPage?' dòng · '+this.snapshot.recordTotal+' bản ghi':'')));
  if(this.snapshot.offline)this.pagerElement.append(el('small','xv-muted','Ngoại tuyến · số dòng theo lần lưu cuối'));if(this.window&&this.snapshot.query.group.length)this.pagerElement.append(el('small','xv-muted','Nhóm máy chủ: phân trang'))
 }
 private orderedPage(includePersistent=true):readonly T[]{if(!this.rowPins.size||this.snapshot.query.group.length)return this.snapshot.data;const rows=this.snapshot.data;
  if(this.pinConfig.persist){if(!includePersistent||!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)return rows;
   const page=new Map(rows.map(r=>[this.dataSource.id(r),r])),top:T[]=[],bottom:T[]=[];for(const [id,side] of this.rowPins){const row=page.get(id)??this.rowPinRecord(id);if(row)(side==='top'?top:bottom).push(row)}
   return [...top,...rows.filter(r=>!this.rowPins.has(this.dataSource.id(r)!)),...bottom]
  }
  return [...rows.filter(r=>this.rowPins.get(this.dataSource.id(r)!)==='top'),...rows.filter(r=>!this.rowPins.has(this.dataSource.id(r)!)),...rows.filter(r=>this.rowPins.get(this.dataSource.id(r)!)==='bottom')]
 }
 private rowPinRecord(id:RowId):T|undefined{if(this.dataSource.getDraft(id)?.kind==='delete')return;try{if(this.pinConfig.persist&&!this.dataSource.remote)return this.dataSource.get(id);const rows=this.snapshot.data.filter(r=>this.dataSource.id(r)===id);return rows.length===1?rows[0]:undefined}catch{return undefined}}
 private rowPinAllowed(row:T,side?:RowPin){if(side&&this.pinConfig.location!=='both'&&this.pinConfig.location!==side)return false;const test=this.pinConfig.predicate;if(!test)return true;if(this.pinEvaluating)return false;const epoch=this.bindingEpoch,source=this.dataSource,prior=this.editEventActive;this.pinEvaluating=true;this.editEventActive=true;try{return test(Object.freeze({dataItem:structuredClone(row)}))===true&&!this.destroyed&&epoch===this.bindingEpoch&&source===this.dataSource}catch{return false}finally{this.editEventActive=prior;this.pinEvaluating=false}}
 private rowPinGuard(){if(this.bindingDeferred||this.bindingPaused||this.destroyed||!this.opts.pinnable||this.isVirtual||this.editing||this.editEventActive||!this.snapshot.settled||this.snapshot.loading||this.snapshot.error||this.snapshot.query.group.length)throw Error('Row pinning requires settled flat nonvirtual Grid')}
 pinRows(ids:readonly RowId[],side:RowPin=this.pinConfig.location==='bottom'?'bottom':'top'):void{this.rowPinGuard();if(!['top','bottom'].includes(side)||!Array.isArray(ids)||!ids.length||ids.some(id=>!stateId(id))||new Set(ids).size!==ids.length)throw Error('Invalid pinned IDs');const next=new Map(this.rowPins),epoch=this.bindingEpoch,source=this.dataSource;for(const id of ids){const row=this.rowPinRecord(id);if(!row||this.expandedDetails.has(id)||!this.rowPinAllowed(row,side)||epoch!==this.bindingEpoch||source!==this.dataSource)throw Error('Pin only an eligible unique row with detail closed (persistent local or loaded page)');next.set(id,side)}if(next.size>20)throw Error('Maximum 20 pinned rows');const changed=ids.filter(id=>this.rowPins.get(id)!==side);if(!changed.length)return;this.rowPins=next;this.cellEpoch++;this.cancelFill();this.cancelLayoutDrag();this.rowEvent(this.opts.onRowPin,{ids:changed,side});this.schedule()}
 unpinRows(ids:readonly RowId[]):void{this.rowPinGuard();const changed=[...new Set(ids)].filter(id=>this.rowPins.delete(id));if(!changed.length)return;this.cellEpoch++;this.cancelFill();this.cancelLayoutDrag();this.rowEvent(this.opts.onRowUnpin,{ids:changed});this.schedule()}
 getPinnedRows(){return [...this.rowPins].map(([id,side])=>({id,side,effective:this.effectiveRowPins.get(id)??false}))}
 private applyRowPins(){if(!this.opts.pinnable)return;const rows=this.keyedItems();this.effectiveRowPins.clear();for(const r of rows){r.removeAttribute('data-xv-row-pin');r.style.removeProperty('top');r.style.removeProperty('bottom')}this.pagerElement.querySelector('.xv-row-pin-note')?.remove();const top=rows.filter(r=>this.rowPins.get(JSON.parse(r.dataset.rowKey!)[1])==='top'),bottom=rows.filter(r=>this.rowPins.get(JSON.parse(r.dataset.rowKey!)[1])==='bottom');const head=this.head.getBoundingClientRect().height,foot=this.foot.getBoundingClientRect().height;const height=[...top,...bottom].reduce((n,r)=>n+r.getBoundingClientRect().height,0);const suspended=height>Math.max(0,this.scroll.clientHeight-head-foot-80);this.element.dataset.xvRowPinsSuspended=String(suspended);if(suspended){this.pagerElement.append(el('small','xv-row-pin-note xv-muted','Tạm giảm ghim hàng trên khung thấp'));return}let y=head;for(const r of top){r.dataset.xvRowPin='top';r.style.top=y+'px';y+=r.getBoundingClientRect().height;this.effectiveRowPins.set(JSON.parse(r.dataset.rowKey!)[1],'top')}y=foot;for(const r of bottom.reverse()){r.dataset.xvRowPin='bottom';r.style.bottom=y+'px';y+=r.getBoundingClientRect().height;this.effectiveRowPins.set(JSON.parse(r.dataset.rowKey!)[1],'bottom')}}
 private canReorderRows(){const q=this.snapshot.query;return !!this.opts.rowReorderable&&!this.destroyed&&!this.editing&&!this.bindingDeferred&&!this.bindingPaused&&!this.queryEventActive&&!this.editEventActive&&!this.isVirtual&&!this.dataSource.remote&&(!this.dataSource.batchEnabled||this.dataSource.autoSync&&!this.dataSource.hasChanges())&&!this.rowPins.size&&!q.group.length&&!q.sort.length&&!q.filter&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error}
 private dragRowIds(id:RowId):RowId[]{
  if(!this.canReorderRows())return [];
  if(this.selectedRowsOnly&&this.opts.selectable&&!this.selected.has(id))return [];
  if(!this.opts.selectable||!this.selected.has(id)||this.selected.size===1)return [id];
  const ids=this.snapshot.data.map(r=>this.dataSource.id(r)).filter((key):key is RowId=>key!==undefined&&this.selected.has(key));
  return ids.length===this.selected.size&&new Set(ids).size===ids.length?ids:[];
 }
 private updateRowDragHandles(){if(!this.opts.rowReorderable)return;if(this.rowClick&&!this.rowGestureCurrent(this.rowClick))this.clearRowClick();for(const tr of this.keyedItems()){const h=tr.querySelector<HTMLButtonElement>('.xv-row-drag');if(h)h.disabled=!this.dragRowIds(JSON.parse(tr.dataset.rowKey!)[1]).length}}
 /** Programmatic single-row reorder retains the historical post-commit callback. */
 reorderRow(id:RowId,target:RowId,position:'before'|'after'='before'):Promise<boolean>{return this.commitRowReorder(id,target,position)}
 private async commitRowReorder(id:RowId,target:RowId,position:'before'|'after',interaction?:'pointer'|'keyboard',requested?:readonly RowId[]):Promise<boolean>{
  if(this.rowReorderActive)return false;
  if(!this.canReorderRows())throw Error('Row reorder requires local flat unsorted/unfiltered nonbatch page without pins');
  if(!['before','after'].includes(position))throw Error('Invalid reorder position');
  const page=this.snapshot.data.map(r=>this.dataSource.id(r)),dragged=interaction?this.dragRowIds(id):[id];
  if(!dragged.length||requested&&(requested.length!==dragged.length||requested.some((key,i)=>key!==dragged[i])))return false;
  if(dragged.includes(target))return false;
  if(!dragged.every(key=>page.includes(key))||!page.includes(target))throw Error('Both rows must be on current page');
  const source=this.dataSource,snapshot=this.snapshot,epoch=this.bindingEpoch,cellEpoch=this.cellEpoch;
  const keys=source.rows.map(r=>source.id(r)),offset=snapshot.query.offset;
  if(keys.some(key=>!stateId(key))||new Set(keys).size!==keys.length||page.some((key,i)=>key!==keys[offset+i]))throw Error('Unique current row IDs required');
  const set=new Set(dragged),rest=keys.filter(key=>!set.has(key!)),insertIndex=rest.indexOf(target)+(position==='after'?1:0);
  const moved=keys.filter((key):key is RowId=>set.has(key!)),next=[...rest.slice(0,insertIndex),...moved,...rest.slice(insertIndex)];
  if(next.every((key,i)=>key===keys[i]))return false;
  const oldSourceIndex=keys.indexOf(id),newSourceIndex=next.indexOf(id);
  if(newSourceIndex<offset||newSourceIndex>=offset+page.length)throw Error('Move must stay on current page');
  const lookup=(key:RowId)=>this.keyedItems().find(tr=>tr.dataset.rowKey===JSON.stringify([typeof key,key])&&tr.isConnected&&this.boundRows.get(tr)?.epoch===epoch);
  const row=lookup(id),rows=moved.map(lookup),targetRow=lookup(target);
  if(interaction&&(!row||!targetRow||rows.some(tr=>!tr)))return false;
  const selection=this.getSelection();
  const current=()=>this.canReorderRows()&&this.dataSource===source&&this.snapshot===snapshot&&this.bindingEpoch===epoch&&this.cellEpoch===cellEpoch&&(!interaction||row===lookup(id)&&targetRow===lookup(target)&&moved.every((key,i)=>rows[i]===lookup(key))&&JSON.stringify(selection)===JSON.stringify(this.getSelection()));
  this.rowReorderActive=true;
  try{
   if(interaction&&this.opts.rowReorder){
    let prevented=false;const event:GridRowReorderEvent<T>=Object.freeze({sender:this,row:row!,rows:Object.freeze(rows as HTMLTableRowElement[]),target:targetRow!,ids:Object.freeze([...moved]),sourceGrid:this,external:false,records:Object.freeze(moved.map(key=>structuredClone(source.get(key)!))),oldIndex:oldSourceIndex-offset,newIndex:newSourceIndex-offset,oldSourceIndex,newSourceIndex,insertIndex,position,source:interaction,get defaultPrevented(){return prevented},preventDefault(){prevented=true}});
    try{if(this.opts.rowReorder.call(this,event)===false||prevented)return false}catch(error){this.report(error);return false}
   }
   if(!current())return false;
   this.layoutFocus={kind:'row',id};
   try{await source.pushMoveAt(insertIndex,moved)}catch(error){if(this.layoutFocus?.kind==='row'&&this.layoutFocus.id===id)this.layoutFocus=undefined;throw error}
   if(!this.destroyed&&this.dataSource===source){const committed=source.rows;if(committed.length===next.length&&committed.every((r,i)=>source.id(r)===next[i]))this.rowEvent(this.opts.onRowReorder,{ids:moved,oldIndex:oldSourceIndex,newIndex:newSourceIndex})}
   return true
  }finally{this.rowReorderActive=false}
 }
 private ownedReorderRow(id:RowId){return this.keyedItems().find(tr=>tr.dataset.rowKey===JSON.stringify([typeof id,id])&&tr.isConnected&&this.boundRows.get(tr)?.epoch===this.bindingEpoch)}
 private captureRowGesture(id:RowId):RowGesture<T>|undefined{
  const ids=this.dragRowIds(id);if(!ids.length||!ids.every(stateId)||new Set(ids).size!==ids.length)return;
  const rows=ids.map(key=>this.ownedReorderRow(key)),origin=this.ownedReorderRow(id);if(!origin||rows.some(row=>!row))return;
  return {id,ids:Object.freeze([...ids]),source:this.dataSource,snapshot:this.snapshot,epoch:this.bindingEpoch,cellEpoch:this.cellEpoch,selection:Object.freeze([...this.getSelection()]),rows:Object.freeze(rows as HTMLTableRowElement[]),origin}
 }
 private rowGestureCurrent(g:RowGesture<T>){
  if(!this.canReorderRows()||this.rowReorderActive||g.source!==this.dataSource||g.snapshot!==this.snapshot||g.epoch!==this.bindingEpoch||g.cellEpoch!==this.cellEpoch||g.origin!==this.ownedReorderRow(g.id))return false;
  const ids=this.dragRowIds(g.id),selection=this.getSelection();return ids.length===g.ids.length&&ids.every((id,i)=>id===g.ids[i]&&g.rows[i]===this.ownedReorderRow(id))&&selection.length===g.selection.length&&selection.every((id,i)=>id===g.selection[i])
 }
 private dropGuard(target:Element|null,clientY?:number,localOnly=false):RowDropGuard|undefined{
  const node=target?.closest<HTMLElement>('.xv-grid'),grid=node===this.element?this:node?rowDropGrids.get(node):undefined;
  if(!grid||!grid.canReorderRows()||grid.rowReorderActive||target!.closest('table')!==grid.table)return;
  if(grid!==this&&(localOnly||!this.rowDropGroup||grid.rowDropGroup!==this.rowDropGroup||!grid.opts.rowReorder))return;
  const row=target!.closest<HTMLTableRowElement>('tr[data-row-key]');if(!row||row.parentElement!==grid.body)return;
  let id:RowId;try{id=JSON.parse(row.dataset.rowKey!)[1]}catch{return}
  if(!stateId(id)||grid.ownedReorderRow(id)!==row)return;
  const rect=row.getBoundingClientRect();return {grid,id,row,source:grid.dataSource,snapshot:grid.snapshot,epoch:grid.bindingEpoch,cellEpoch:grid.cellEpoch,viewportWidth:grid.scroll.clientWidth,viewportHeight:grid.scroll.clientHeight,after:clientY!==undefined&&clientY>rect.top+rect.height/2}
 }
 private currentDropGuard(g:RowDropGuard){
  const grid=g.grid;return grid.canReorderRows()&&!grid.rowReorderActive&&grid.dataSource===g.source&&grid.snapshot===g.snapshot&&grid.bindingEpoch===g.epoch&&grid.cellEpoch===g.cellEpoch&&grid.scroll.clientWidth===g.viewportWidth&&grid.scroll.clientHeight===g.viewportHeight&&grid.ownedReorderRow(g.id)===g.row&&(grid===this||!!this.rowDropGroup&&grid.rowDropGroup===this.rowDropGroup&&rowDropGrids.get(grid.element)===grid&&!!grid.opts.rowReorder)
 }
 private async externalRowDrop(g:RowGesture<T>,target:RowDropGuard,interaction:'pointer'|'keyboard'){
  if(target.grid===this||!this.rowGestureCurrent(g)||!this.currentDropGuard(target))return false;
  const other=target.grid,fromKeys=g.source.rows.map(row=>g.source.id(row)),toKeys=target.source.rows.map(row=>target.source.id(row)),fromPage=g.snapshot.data.map(row=>g.source.id(row)),toPage=target.snapshot.data.map(row=>target.source.id(row)),fromOffset=g.snapshot.query.offset,toOffset=target.snapshot.query.offset;
  if(fromKeys.some(key=>!stateId(key))||toKeys.some(key=>!stateId(key))||new Set(fromKeys).size!==fromKeys.length||new Set(toKeys).size!==toKeys.length||fromPage.some((key,i)=>key!==fromKeys[fromOffset+i])||toPage.some((key,i)=>key!==toKeys[toOffset+i])||!g.ids.every(id=>fromPage.includes(id))||!toPage.includes(target.id))return false;
  const oldSourceIndex=fromKeys.indexOf(g.id),insertIndex=toKeys.indexOf(target.id)+(target.after?1:0),records=g.ids.map(id=>g.snapshot.data[fromPage.indexOf(id)]);
  // Reject out-of-band caller-owned changes as well as DataSource revision
  // changes; payload records describe the actual committed visible rows.
  try{if(records.some((record,i)=>!record||fingerprint(record)!==fingerprint(g.source.get(g.ids[i])))||fingerprint(target.snapshot.data[toPage.indexOf(target.id)])!==fingerprint(target.source.get(target.id)))return false}catch{return false}
  if(!this.rowGestureCurrent(g)||!this.currentDropGuard(target))return false;
  let prevented=false;
  const event:GridRowReorderEvent<any>=Object.freeze({sender:other,row:g.origin,rows:g.rows,target:target.row,ids:g.ids,sourceGrid:this,external:true,records:Object.freeze(records.map(record=>structuredClone(record!))),oldIndex:-1,newIndex:insertIndex-toOffset,oldSourceIndex,newSourceIndex:insertIndex,insertIndex,position:target.after?'after':'before',source:interaction,get defaultPrevented(){return prevented},preventDefault(){prevented=true}});
  this.rowReorderActive=true;other.rowReorderActive=true;
  try{
   // Cross-grid is notification only. A consumer owns transfer validation and
   // any transaction; never guess a copy/delete/insert across data sources.
   try{return other.opts.rowReorder!.call(other,event)!==false&&!prevented}catch(error){other.report(error);return false}
  }finally{this.rowReorderActive=false;other.rowReorderActive=false}
 }
 private async applyRowDrop(g:RowGesture<T>,target:RowDropGuard,interaction:'pointer'|'keyboard'){
  if(!this.rowGestureCurrent(g)||!this.currentDropGuard(target))return false;
  if(target.grid!==this)return g.localOnly?false:this.externalRowDrop(g,target,interaction);
  return this.commitRowReorder(g.id,target.id,target.after?'after':'before',interaction,g.ids)
 }
 private clearRowClick(){if(armedRowGrid===this)armedRowGrid=undefined;const g=this.rowClick;this.rowClick=undefined;if(g){delete g.origin.dataset.xvRowMoveArmed;const handle=g.origin.querySelector('.xv-row-drag');handle?.setAttribute('aria-pressed','false')}}
 private armRowClick(g:RowGesture<T>,explicit=false){
  if(!explicit&&!this.rowClickMove||!this.rowGestureCurrent(g))return;
  if(armedRowGrid&&armedRowGrid!==this)armedRowGrid.clearRowClick();
  this.clearRowClick();this.rowClick=g;armedRowGrid=this;g.origin.dataset.xvRowMoveArmed='true';g.origin.querySelector('.xv-row-drag')?.setAttribute('aria-pressed','true');
 }
 private beginArmedRowDrop(e:PointerEvent){
  const g=this.rowClick;if(armedRowGrid!==this||!g||e.button!==0)return;
  if(!this.rowGestureCurrent(g)){this.clearRowClick();return}
  const node=e.target instanceof Element?e.target:null,interactive=node?.closest('button,input,a,textarea,select,[contenteditable=true]');
  if(interactive&&!interactive.matches('.xv-row-drag')){this.clearRowClick();return}
  const target=this.dropGuard(node,e.clientY,!!g.localOnly);if(!target){this.clearRowClick();return}
  e.preventDefault();e.stopImmediatePropagation();
  this.clearRowClick();
  this.layoutDrag={pointer:e.pointerId,kind:'row',ids:g.ids,id:g.id,epoch:g.cellEpoch,startX:e.clientX,startY:e.clientY,moved:false,rowCapture:g,targetGuard:target,targetId:target.id,after:target.after,secondClick:true};
  if(target.grid!==this||!g.ids.includes(target.id))target.row.dataset.xvDrop=target.after?'bottom':'top'
 }
 private armedRowKey(e:KeyboardEvent){
  const g=this.rowClick;if(armedRowGrid!==this||!g)return;
  if(e.key==='Escape'){this.clearRowClick();e.preventDefault();e.stopImmediatePropagation();return}
  if(e.key!=='Enter'&&e.key!==' '||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  const node=e.target instanceof Element?e.target:null;if(!node?.matches('tr[data-row-key],.xv-row-drag'))return;
  if(!this.rowGestureCurrent(g)){this.clearRowClick();return}
  const target=this.dropGuard(node,undefined,!!g.localOnly);if(!target){if(g.localOnly)this.clearRowClick();return}
  e.preventDefault();e.stopImmediatePropagation();this.clearRowClick();
  if(target.grid===this&&g.ids.includes(target.id))return;
  void this.applyRowDrop(g,target,'keyboard').catch(error=>this.report(error))
 }
 private dragHandle(kind:'column'|'row',value:Path<T>|RowId){
  const h=iconButton('grip',kind==='column'?'Đổi vị trí cột '+String(value):'Đổi vị trí hàng '+String(value),()=>{});h.classList.add(kind==='column'?'xv-column-drag':'xv-row-drag');h.title+=' · kéo hoặc phím mũi tên';
  if(kind==='row'&&this.rowClickMove){h.setAttribute('aria-pressed','false');h.title+=' · bấm chọn rồi bấm hàng đích; Enter chọn, Escape hủy';h.addEventListener('click',e=>{if(e.detail===0){const capture=this.captureRowGesture(value as RowId);if(capture)this.armRowClick(capture)}})}
  h.addEventListener('pointerdown',e=>{
   const capture=kind==='row'?this.captureRowGesture(value as RowId):undefined;
   if(e.button!==0||this.editing||kind==='row'&&!capture)return;
   e.stopPropagation();e.preventDefault();this.closeMenus();this.cancelLayoutDrag();
   this.layoutDrag={pointer:e.pointerId,kind,ids:capture?.ids,field:kind==='column'?value as Path<T>:undefined,id:kind==='row'?value:undefined,epoch:this.cellEpoch,startX:e.clientX,startY:e.clientY,moved:false,rowCapture:capture}
  });
  h.addEventListener('keydown',e=>{const delta=kind==='column'?e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0:e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(!delta)return;e.preventDefault();e.stopPropagation();try{if(kind==='column'){const cols=this.visible(),i=cols.findIndex(c=>c.field===value),target=cols[i+delta];if(target&&target.pinned===cols[i].pinned)this.moveColumnNear(value as Path<T>,target.field,delta>0)}else{this.clearRowClick();const dragged=this.dragRowIds(value as RowId),ids=this.snapshot.data.map(r=>this.dataSource.id(r)!);if(!dragged.length)return;const active=new Set(dragged);let i=ids.indexOf(value as RowId)+delta;while(i>=0&&i<ids.length&&active.has(ids[i]))i+=delta;const target=ids[i];if(target!==undefined)void this.commitRowReorder(value,target,delta>0?'after':'before','keyboard',dragged).catch(e=>this.report(e))}}catch(e){this.report(e)}});return h
 }
 private cancelLayoutDrag(){const d=this.layoutDrag;if(d?.targetGuard)delete d.targetGuard.row.dataset.xvDrop;this.layoutDrag=undefined;this.clearRowClick();for(const n of this.table?.querySelectorAll('[data-xv-drop]')??[])if(n.closest('table')===this.table)n.removeAttribute('data-xv-drop')}
 private finishLayoutDrag(e:PointerEvent,up:boolean){
  const d=this.layoutDrag;if(!d)return;
  if(up&&d.kind==='row'&&!d.secondClick)this.previewLayoutDrag(e);
  if(this.layoutDrag!==d)return; // the source or destination became stale.
  const guard=d.targetGuard,g=d.rowCapture;
  const secondValid=!d.secondClick||!d.moved&&Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<=8&&guard?.row.contains(document.elementFromPoint(e.clientX,e.clientY));
  if(up&&d.secondClick&&guard)swallowRowClick(e,guard.row,guard.grid.element);
  this.cancelLayoutDrag();
  if(!up||d.epoch!==this.cellEpoch)return;
  try{if(d.kind==='column'&&d.field!==undefined&&d.targetField!==undefined)this.moveColumnNear(d.field,d.targetField,!!d.after);
  else if(g&&secondValid){if(guard)void this.applyRowDrop(g,guard,'pointer').catch(error=>this.report(error));else if(!d.moved&&!d.secondClick)this.armRowClick(g)}}catch(error){this.report(error)}
 }
 private previewLayoutDrag(e:PointerEvent){
  const d=this.layoutDrag;if(!d||d.epoch!==this.cellEpoch)return;
  if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>4)d.moved=true;
  if(d.secondClick){if(d.moved&&d.targetGuard)delete d.targetGuard.row.dataset.xvDrop;return}
  if(d.kind==='row'&&(!d.rowCapture||!this.rowGestureCurrent(d.rowCapture)||d.targetGuard&&!this.currentDropGuard(d.targetGuard))){this.cancelLayoutDrag();return}
  if(d.targetGuard)delete d.targetGuard.row.dataset.xvDrop;d.targetGuard=undefined;
  for(const n of this.table.querySelectorAll('[data-xv-drop]'))if(n.closest('table')===this.table)n.removeAttribute('data-xv-drop');
  d.targetField=undefined;d.targetId=undefined;const target=document.elementFromPoint(e.clientX,e.clientY);
  if(d.kind==='column'){if(!target||target.closest('table')!==this.table)return;const th=target.closest<HTMLElement>('th[data-field]');if(!th||!th.classList.contains('xv-th')||!this.head.contains(th))return;const c=this.columnModel.find(c=>c.field===th.dataset.field),source=this.columnModel.find(c=>c.field===d.field);if(!c||c===source||c.pinned!==source?.pinned)return;const rect=th.getBoundingClientRect();d.targetField=c.field;d.after=e.clientX>rect.left+rect.width/2;th.dataset.xvDrop=d.after?'right':'left'}
  else {if(!d.moved)return;const guard=this.dropGuard(target,e.clientY,!!d.rowCapture?.localOnly);if(!guard||guard.grid===this&&d.ids?.includes(guard.id))return;d.targetGuard=guard;d.targetId=guard.id;d.after=guard.after;guard.row.dataset.xvDrop=guard.after?'bottom':'top'}
  e.preventDefault()
 }
 private ownEvent(e:Event){return !(e.target instanceof Element)||e.target.closest('.xv-grid')===this.element&&(!e.target.closest('.xv-detail-host')||!this.element.contains(e.target.closest('.xv-detail-host')))}
 private detailRecord(id:RowId):T|undefined{const matches=this.snapshot.data.filter(r=>this.dataSource.id(r)===id);if(matches.length!==1||this.dataSource.getDraft(id)?.kind==='delete')return;return this.dataSource.getDraft(id)?.row??matches[0]}
 private rememberDetailFocus(id:RowId,host?:HTMLElement){const focus=document.activeElement;if(!(focus instanceof HTMLElement))return;const row=focus.closest<HTMLTableRowElement>('tr[data-row-key]');if(host?.contains(focus)||focus.matches('.xv-detail-toggle')&&row?.dataset.rowKey===JSON.stringify([typeof id,id])&&row.parentElement===this.body)this.detailFocus={id,origin:focus}}
 private detailEvent(fn:((event:GridDetailEvent<T>)=>void)|undefined,id:RowId,row:T,host?:HTMLElement){try{fn?.({id,row:structuredClone(row),host})}catch(e){this.report(e)}}
 getExpandedRows():RowId[]{return [...this.expandedDetails]}
 expandRow(id:RowId):boolean{if(this.destroyed||!this.opts.detailTemplate||this.editing||this.snapshot.loading||!this.snapshot.settled||this.snapshot.error)throw Error('Detail expansion unavailable');if(this.rowPins.has(id))throw Error('Unpin row before expanding detail');if(this.expandedDetails.has(id))return false;const row=this.detailRecord(id);if(!row||!this.keyedItems().some(tr=>tr.dataset.rowKey===JSON.stringify([typeof id,id])))throw Error('Detail row must be loaded and visible');if(this.expandedDetails.size>=100)throw Error('Maximum 100 expanded detail rows');this.expandedDetails.add(id);this.rememberDetailFocus(id);this.detailEvent(this.opts.onDetailExpand,id,row);this.schedule();return true}
 collapseRow(id:RowId):boolean{if(this.destroyed||!this.opts.detailTemplate||this.editing)throw Error('Detail collapse unavailable');if(!this.expandedDetails.delete(id))return false;const row=this.detailRecord(id);const host=this.details.get(id)?.host;this.rememberDetailFocus(id,host);this.disposeDetail(id);if(row)this.detailEvent(this.opts.onDetailCollapse,id,row,host);this.schedule();return true}
 private disposeDetail(id:RowId){const d=this.details.get(id);if(!d)return;this.details.delete(id);d.controller.abort();try{d.dispose?.()}catch(error){try{this.report(error)}catch{}}d.tr.remove()}
 private disposeDetails(){for(const id of [...this.details.keys()])this.disposeDetail(id)}
 private mountDetail(id:RowId,row:T,colspan:number){if(this.snapshot.loading||!this.snapshot.settled||this.snapshot.error||!this.opts.detailTemplate)return;const key=fingerprint([this.snapshot.revision,row]);let d=this.details.get(id);if(d&&d.key!==key){this.disposeDetail(id);d=undefined}if(!d){const tr=el('tr','xv-detail-row'),td=tr.insertCell();td.colSpan=colspan;const host=el('div','xv-detail-host');host.id=uid('xv-detail');host.setAttribute('role','region');host.setAttribute('aria-label','Chi tiết bản ghi '+String(id));td.append(host);d={id,key,row:structuredClone(row),tr,host,controller:new AbortController()};this.details.set(id,d);this.body.append(tr);this.loadDetail(d)}else{d.tr.cells[0].colSpan=colspan;this.body.append(d.tr)}d.host.style.width=Math.max(120,this.scroll.clientWidth-30)+'px';const toggle=this.keyedItems().find(r=>r.dataset.rowKey===JSON.stringify([typeof id,id]))?.querySelector('.xv-detail-toggle');toggle?.setAttribute('aria-controls',d.host.id)}
 private loadDetail(d:DetailSession<T>){const {id,host,controller}=d;host.replaceChildren(el('span','xv-muted','Đang tải chi tiết…'));const reject=(error:unknown)=>{if(controller.signal.aborted||this.details.get(id)!==d)return;host.replaceChildren(el('span','xv-detail-error','Không tải được chi tiết'),button('Thử lại',()=>{this.disposeDetail(id);this.schedule()},'xv-btn'));this.report(error)};
 void Promise.resolve().then(()=>{controller.signal.throwIfAborted();return this.opts.detailTemplate!(structuredClone(d.row),{id,signal:controller.signal})}).then(result=>{const wrapped=result&&typeof result==='object'&&!(result instanceof Node)&&'content' in result;const content=wrapped?result.content:result;const dispose=wrapped?result.dispose:undefined;if(controller.signal.aborted||this.details.get(id)!==d){try{dispose?.()}catch{}return}if(!(content instanceof Node)&&typeof content!=='string'){try{dispose?.()}catch{}throw Error('Detail template must return a Node or text')}d.dispose=dispose;host.replaceChildren();if(content instanceof Node)host.append(content);else host.textContent=content;this.detailEvent(this.opts.onDetailInit,id,d.row,host)},reject).catch(reject)}
 private sweepDetails(){for(const [id,d] of this.details)if(d.tr.parentElement!==this.body)this.disposeDetail(id)}
 private standardLines():Line<T>[]{if(this.snapshot.groupPage)return this.snapshot.groupPage.map(entry=>entry.kind==='record'?{kind:'row',row:entry.data}:{kind:'group',key:this.localGroupKey(entry.path),localPath:entry.path,label:`${this.columnModel.find(c=>c.field===entry.path.at(-1)!.field)?.title??entry.path.at(-1)!.field}: ${textValue(entry.path.at(-1)!.value)}`,count:entry.count,depth:entry.path.length-1,aggregates:entry.aggregates,headerMeta:this.groupHeaderTemplatesEnabled&&!this.snapshot.offline&&this.snapshot.settled?verifiedGroupFooter(entry,this.snapshot.query.group[entry.path.length-1]?.aggregates??[]):undefined});if(this.snapshot.query.group.length){const groups=this.dataSource.remote?this.snapshot.groups:makeGroups(this.snapshot.data,this.snapshot.query.group);if(groups)return this.flatten(groups,0,[],(this.groupFooterEnabled||this.groupHeaderTemplatesEnabled)&&!this.dataSource.remote?this.snapshot.groups:undefined);return this.snapshot.data.map(row=>({kind:'row',row}))}return this.orderedPage().map(row=>({kind:'row',row}))}
 private rowRange(total:number,virtual:boolean){const over=clamp(this.virtualOpts.overscan??12,2,40),requested=virtual&&total>0&&this.pendingIndex!==null?Math.min(this.pendingIndex,total-1):null,scrollY=requested===null?Math.max(0,this.scroll.scrollTop):requested*this.rowHeight,viewportIndex=Math.min(Math.max(0,total-1),Math.floor(scrollY/this.rowHeight)),length=Math.max(1,Math.ceil(this.scroll.clientHeight/this.rowHeight)),start=virtual?clamp(Math.floor(scrollY/this.rowHeight)-over,0,Math.max(0,total-1)):0,end=virtual?Math.min(total,start+length+over*2+4):total;return {over,requested,viewportIndex,length,start,end}}
 private remoteBindingCandidate():{key:string;window:GridBindingWindow<T>;viewportIndex:number}|undefined{
  if(!this.opts.onDataBinding&&!this.opts.onDataBound)return;const grouped=this.activeRemoteGroupedVirtual(),flat=this.activeRemoteVirtual();if(!grouped&&!flat)return;
  const store=grouped?this.groupWindow!:this.window!;if(!store.loaded||store.error||store.total*this.rowHeight>16_000_000||this.snapshot.offline)return;
  const {start,end,viewportIndex}=this.rowRange(store.total,true),entries:GridBindingWindowEntry<T>[]=[];
  for(let index=start;index<end;index++){if(grouped){const entry=this.groupWindow!.get(index);if(entry)entries.push({index,...entry})}else{const row=this.window!.get(index);if(row)entries.push({index,kind:'record',data:row})}}
  if(store.total&&!entries.length)return;
  const window:GridBindingWindow<T>={mode:grouped?'remoteGrouped':'remoteFlat',start,end,total:store.total,recordTotal:grouped?this.groupWindow!.recordTotal:store.total,revision:grouped?this.groupWindow!.revision:null,complete:entries.length===end-start,entries};
  const key=fingerprint([this.sourceEpoch,this.bindingEpoch,store.generation,window]);return {key,window,viewportIndex}
 }
 private renderRows(){
  if(this.inline||this.destroyed||this.bindingDeferred||this.bindingPaused)return;
  const remote=this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual(),candidate=remote?this.remoteBindingCandidate():undefined;
  if(remote&&!candidate)this.remoteBoundKey=undefined;
  const bind=remote?!!candidate&&candidate.key!==this.remoteBoundKey:this.bindingPending&&this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error;
  const epoch=this.bindingEpoch,source=this.sourceEpoch,currentFocus=this.restoreCurrentFocus||!!this.navigationCurrent&&document.activeElement===this.navigationElement();this.restoreCurrentFocus=false;
  const sameBinding=()=>!this.destroyed&&epoch===this.bindingEpoch&&source===this.sourceEpoch&&(!remote||this.remoteBindingCandidate()?.key===candidate?.key);
  if(bind){
   const allowed=this.editIntent(this.opts.onDataBinding,{snapshot:structuredClone(this.snapshot),...(candidate?{window:structuredClone(candidate.window)}:{})});
   if(!sameBinding()){if(!this.destroyed)this.schedule();return}
   if(!allowed){if(candidate)this.bindingResumeIndex=candidate.viewportIndex;this.pauseBinding();return}
   if(!remote)this.bindingPending=false;
  }
  this.rowTemplateErrors=0;this.rowTemplateIssue=undefined;delete this.element.dataset.xvRowTemplateErrors;this.drawRows();if(this.destroyed)return;this.syncVirtualUids();this.syncToolbarRecordTools();this.syncSelectionControls();this.applyStackedRoles();this.paintCurrent(currentFocus);const templateIssue=this.rowTemplateIssue as Error|undefined;if(templateIssue){this.element.dataset.xvRowTemplateErrors=String(this.rowTemplateErrors);this.status.textContent=[this.status.textContent,templateIssue.message].filter(Boolean).join(' · ');try{this.opts.onError?.(templateIssue)}catch{}}if(this.highlightedRows.size||this.highlightedCells.size)this.paintHighlights();this.paintSelectionBar();
  if(bind&&!this.destroyed&&epoch===this.bindingEpoch&&source===this.sourceEpoch&&!this.bindingPaused&&(remote||!this.snapshot.error)&&(this.body.rows.length||(candidate?candidate.window.total===0:this.snapshot.total===0))){
   if(candidate)this.remoteBoundKey=candidate.key;
   this.editNotice(this.opts.onDataBound,{snapshot:structuredClone(this.snapshot),renderedRows:this.items().length,empty:candidate?candidate.window.recordTotal===0:this.snapshot.total===0,...(candidate?{window:structuredClone(candidate.window)}:{})})
  }
  this.finishVirtualKeyNavigation();
 }
 private renderDeferred(){this.stickyGroups?.clear();this.clearCurrent();this.releaseNoRecords();this.setLoading(this.initialRestorePending);this.invalidateSelectionBar();this.toolbar.inert=true;this.head.inert=true;this.pagerElement.inert=true;this.clearRowTemplates();this.body.replaceChildren();this.foot.replaceChildren();const row=this.body.insertRow(),td=row.insertCell();td.colSpan=this.tableColumnCount();const pending=this.initialRestorePending,failed=this.failedInitialRestore,title=pending?'Đang khôi phục trạng thái':failed?'Chưa khôi phục được trạng thái':'Chưa tải dữ liệu';const content=emptyState(title,pending?'Đang xác minh truy vấn đã lưu.':failed?failed.message:'Tải dữ liệu khi ứng dụng sẵn sàng.');if(!pending)content.append(button(failed?'Thử lại trạng thái':'Tải dữ liệu',()=>void this.refresh(),'xv-btn xv-primary'));td.append(content);this.alignEmptyState();this.pagerElement.textContent=title;if(pending||failed)this.status.textContent=title;this.table.setAttribute('aria-rowcount','0');this.element.dataset.xvBindingDeferred='true';this.applyStackedRoles()}
 isBindingDeferred():boolean{return this.bindingDeferred}
 private pauseBinding(){this.cancelLayoutDrag();this.stickyGroups?.clear();this.virtualUids?.clear();this.cancelVirtualKeyIntent();this.clearCurrent();this.releaseNoRecords();this.setLoading(false);this.bindingPaused=true;this.invalidateSelectionBar();this.closeMenus();this.cancelFill();this.cellDrag=undefined;this.toolbar.inert=true;this.head.inert=true;this.pagerElement.inert=true;this.disposeDetails();this.clearRowTemplates();this.body.replaceChildren();this.foot.replaceChildren();const row=this.body.insertRow(),td=row.insertCell();td.colSpan=this.tableColumnCount();const content=emptyState('Đang tạm dừng hiển thị','Dữ liệu nguồn đã thay đổi. Tiếp tục để xem trạng thái mới.');content.append(button('Tiếp tục hiển thị',()=>this.resumeBinding(),'xv-btn xv-primary'));td.append(content);this.alignEmptyState();this.status.textContent='Tạm dừng liên kết dữ liệu';this.pagerElement.textContent='Chưa hiển thị dữ liệu mới';this.table.setAttribute('aria-rowcount','0');this.element.dataset.xvBindingPaused='true';this.applyStackedRoles()}
 isBindingPaused():boolean{return this.bindingPaused}
 /** Re-evaluate the suspended range; reuse verified cache, load a new query normally if changed. */
 resumeBinding():void{if(this.destroyed||!this.bindingPaused||this.editEventActive)return;this.bindingPaused=false;if(this.bindingResumeIndex!==undefined){this.pendingIndex=this.bindingResumeIndex;this.bindingResumeIndex=undefined}delete this.element.dataset.xvBindingPaused;this.toolbar.inert=false;this.head.inert=false;this.pagerElement.inert=false;this.renderToolbar();this.renderPager();this.schedule()}
 private setLoading(busy:boolean){this.table.setAttribute('aria-busy',String(busy));if(busy)this.element.dataset.xvLoading=this.loaderType;else delete this.element.dataset.xvLoading}
 private renderInitialLoader(colspan:number,length:number){
  this.setLoading(true);this.table.setAttribute('aria-rowcount','0');this.status.textContent=this.messages.loading??'Đang tải…';
  if(this.loaderType==='skeleton'){
   const count=Math.max(1,Math.min(45,length,this.snapshot.query.take));
   for(let i=0;i<count;i++){const tr=this.body.insertRow();tr.className='xv-placeholder xv-loading-placeholder';tr.setAttribute('aria-hidden','true');tr.style.height=this.rowHeight+'px';for(let j=0;j<colspan;j++){const td=tr.insertCell(),bar=el('span','xv-skeleton');bar.style.width=(42+((i*17+j*29)%42))+'%';td.append(bar)}}
  }else{const tr=this.body.insertRow(),td=tr.insertCell();tr.className='xv-loading-panel-row';tr.setAttribute('aria-hidden','true');td.colSpan=colspan;const host=el('div','xv-loading-panel');host.style.width=Math.max(1,this.scroll.clientWidth)+'px';host.style.minHeight=Math.max(56,this.scroll.clientHeight-this.head.getBoundingClientRect().height-2)+'px';host.append(el('span','xv-loading-spinner'),el('span','',this.messages.loading??'Đang tải…'));td.append(host)}
  this.disposeDetails();
 }
 private releaseNoRecords(){const session=this.noRecordsSession;if(!session)return;this.noRecordsSession=undefined;session.host.remove();try{session.dispose?.()}catch(error){try{this.report(error)}catch{}}}
 private renderNoRecords(colspan:number,virtual:boolean,focus?:HTMLElement){
  if(this.noRecords===false){this.releaseNoRecords();return}
  const row=this.body.insertRow(),td=row.insertCell();td.colSpan=colspan;const template=typeof this.noRecords==='object'?this.noRecords.template:undefined;
  if(template===undefined){this.releaseNoRecords();td.append(emptyState(this.opts.emptyText??this.messages.noRecords??'Không có dữ liệu'));this.alignEmptyState();return}
  const query=this.dataSource.query,key=fingerprint([this.sourceEpoch,this.bindingEpoch,query,virtual]);let session=this.noRecordsSession;
  if(session?.key!==key){this.releaseNoRecords();session=undefined}
  if(!session){
   const host=el('div','xv-empty xv-no-records-template');host.setAttribute('role','status');let dispose:(()=>void)|undefined;
   const context:GridNoRecordsContext<T>={query:structuredClone(query),page:virtual?null:Math.floor(query.offset/query.take)+1,pageSize:query.take,virtual,filtered:!!query.filter,total:0};
   try{if(this.noRecordsRendering)throw Error('No records renderer reentry');this.noRecordsRendering=true;const content=typeof template==='function'?template(context):template,wrapped=content&&typeof content==='object'&&!(content instanceof Node)&&'content'in content;
    const value=wrapped?content.content:content;dispose=wrapped?content.dispose:undefined;
    if(dispose!==undefined&&typeof dispose!=='function')throw Error('Invalid noRecords dispose');
    if(typeof value==='string')host.textContent=value;else if(value instanceof Node){if(value===this.element||value.contains(this.element)||this.element.contains(value))throw Error('Invalid noRecords content ownership');host.append(value)}else{void Promise.resolve(value).catch(()=>{});throw Error('No records template must return text or Node synchronously')}
   }catch(error){try{dispose?.()}catch{}dispose=undefined;host.replaceChildren(emptyState(this.opts.emptyText??this.messages.noRecords??'Không có dữ liệu'));try{this.report(error)}catch{}}finally{this.noRecordsRendering=false}
   if(this.destroyed||key!==fingerprint([this.sourceEpoch,this.bindingEpoch,this.dataSource.query,virtual])){try{dispose?.()}catch{}row.remove();return}
   session={key,host,dispose};this.noRecordsSession=session
  }
  td.append(session.host);this.alignEmptyState();if(focus?.isConnected&&session.host.contains(focus))focus.focus({preventScroll:true})
 }
 private drawRows(){if(this.inline)return;this.cancelTouchSelection();this.cancelRowRangeDrag();if(this.contextSession?.context.area==='body')this.dismissContext(false,true);if(this.rowClick||this.layoutDrag?.kind==='row')this.cancelLayoutDrag();const groupedVirtual=this.activeRemoteGroupedVirtual();const remoteVirtual=this.activeRemoteVirtual();const virtual=groupedVirtual||remoteVirtual||this.isVirtual&&!this.dataSource.remote;const standard=virtual?[]:this.standardLines();const total=groupedVirtual?this.groupWindow!.total:remoteVirtual?this.window!.total:virtual?this.localLines.length:standard.length;const {over,requested,length,start,end}=this.rowRange(total,virtual);if(virtual&&total*this.rowHeight>16_000_000){this.setLoading(false);this.status.textContent='Vượt giới hạn chiều cao cuộn; dùng phân trang hoặc bộ lọc.';this.releaseNoRecords();this.clearRowTemplates();this.body.replaceChildren();if(this.nativeScopedCells)this.clearCells();return}if(groupedVirtual){this.groupWindow!.request(start,Math.max(end,start+length+over*2));this.pagerElement.textContent=`Cuộn ảo nhóm · ${total} dòng / ${this.groupWindow!.recordTotal} bản ghi`;}else if(remoteVirtual){this.window!.request(start,Math.max(end,start+length+over*2));this.pagerElement.textContent=`Cuộn ảo · ${total} bản ghi`;}
 this.foot.replaceChildren();const noRecordsFocus=document.activeElement instanceof HTMLElement&&this.noRecordsSession?.host.contains(document.activeElement)?document.activeElement:undefined;const activeBeforeDraw=document.activeElement,detailRestore=this.detailFocus&&(activeBeforeDraw===this.detailFocus.origin||(!this.detailFocus.origin.isConnected&&activeBeforeDraw===document.body))?this.detailFocus:undefined;this.detailFocus=undefined;const nestedFocus=document.activeElement instanceof HTMLElement&&document.activeElement.closest('.xv-detail-host')&&this.body.contains(document.activeElement)?document.activeElement:undefined;const focusedCell=this.opts.cellSelection&&document.activeElement?.closest('.xv-grid')===this.element&&this.body.contains(document.activeElement)?this.activeCell:undefined;const focusedLogical=this.isVirtual&&activeBeforeDraw instanceof HTMLElement&&this.body.contains(activeBeforeDraw)?activeBeforeDraw.closest<HTMLTableRowElement>('tr.xv-group-row,tr.xv-group-footer'):null;const logicalFocus=focusedLogical?.dataset.groupPath!==undefined?{index:focusedLogical.dataset.index,path:focusedLogical.dataset.groupPath,footer:focusedLogical.classList.contains('xv-group-footer')}:undefined;const focused=document.activeElement instanceof HTMLElement&&this.body.contains(document.activeElement)?this.body.querySelector<HTMLTableRowElement>(':scope > tr[data-row-key]:focus'):null;const focusedKey=focused?.dataset.rowKey,focusedIndex=focused?.dataset.index;this.clearRowTemplates();this.body.replaceChildren();const colspan=this.tableColumnCount();const error=groupedVirtual?this.groupWindow!.error:remoteVirtual?this.window!.error:this.snapshot.error;const busy=!this.snapshot.offline&&(groupedVirtual?this.groupWindow!.loading:remoteVirtual?this.window!.loading:this.snapshot.loading);this.setLoading(busy&&!error);if(error){this.releaseNoRecords();this.table.setAttribute('aria-rowcount','0');const tr=this.body.insertRow(),td=tr.insertCell();td.colSpan=colspan;const failure=emptyState(this.messages.loadError??'Không tải được dữ liệu',error.message);failure.append(button(this.messages.retry??'Thử lại',()=>void this.refresh()));td.append(failure);this.alignEmptyState();this.status.textContent=this.messages.loadError??'Tải thất bại';this.disposeDetails();if(this.nativeScopedCells)this.clearCells();return}if(busy&&(!virtual||!total)){this.releaseNoRecords();this.renderInitialLoader(colspan,length);if(this.nativeScopedCells)this.clearCells();return}if(!total){this.table.setAttribute('aria-rowcount','0');const verified=groupedVirtual?this.groupWindow!.loaded:remoteVirtual?this.window!.loaded:this.snapshot.settled;
 if(this.snapshot.offline||!verified){this.releaseNoRecords();const tr=this.body.insertRow(),td=tr.insertCell();td.colSpan=colspan;td.append(emptyState(this.snapshot.offline?'Ngoại tuyến: chưa có trang đã lưu':'Chưa xác minh dữ liệu'));this.alignEmptyState();this.status.textContent=this.snapshot.offline?'Ngoại tuyến · '+(this.snapshot.offlineStorageError??'Chưa xác minh dữ liệu'):'Chưa xác minh dữ liệu'}else{this.status.textContent='';this.renderNoRecords(colspan,virtual,noRecordsFocus)}this.disposeDetails();if(this.nativeScopedCells)this.clearCells();return}this.releaseNoRecords();const spacer=(size:number)=>{if(size<=0)return;const tr=this.body.insertRow();tr.className='xv-spacer-row';tr.setAttribute('aria-hidden','true');const td=tr.insertCell();td.colSpan=colspan;td.style.height=`${size}px`};spacer(start*this.rowHeight);const drawBinding=this.bindingEpoch,drawSource=this.sourceEpoch;for(let i=start;i<end;i++){const row=remoteVirtual?this.window!.get(i):undefined;const entry=groupedVirtual?this.groupWindow!.get(i):undefined;let line:Line<T>;if(groupedVirtual){if(!entry)line={kind:'placeholder'};else if(entry.kind==='record')line={kind:'row',row:entry.data};else if(entry.kind==='footer')line={kind:'footer',path:entry.path,label:`Tổng nhóm ${textValue(entry.path.at(-1)?.value)}`,depth:entry.path.length-1,count:entry.count,aggregates:entry.aggregates};else line={kind:'group',key:groupPathKey(entry.path),path:entry.path,label:`${this.columnModel.find(c=>c.field===entry.path.at(-1)!.field)?.title??entry.path.at(-1)!.field}: ${textValue(entry.path.at(-1)!.value)}`,count:entry.count,depth:entry.path.length-1,aggregates:entry.aggregates,headerMeta:this.groupHeaderTemplatesEnabled&&!this.snapshot.offline&&!!this.groupWindow?.loaded?verifiedGroupFooter(entry,this.snapshot.query.group[entry.path.length-1]?.aggregates??[]):undefined}}else line=remoteVirtual?row?{kind:'row',row}:{kind:'placeholder'}:virtual?this.localLines[i]:standard[i];;this.drawLine(line,i,colspan);if(this.destroyed)return;if(this.groupHeaderTemplatesEnabled&&(this.bindingEpoch!==drawBinding||this.sourceEpoch!==drawSource)){this.body.replaceChildren();this.schedule();return}}spacer((total-end)*this.rowHeight);if(requested!==null){this.pendingIndex=null;this.scroll.scrollTop=requested*this.rowHeight;if(this.virtualKeyIntent&&requested===this.virtualKeyIntent.index)this.virtualKeyIntent.expectedY=this.scroll.scrollTop}this.table.setAttribute('aria-rowcount',String(total));if(focused){const row=focusedKey?[...this.body.rows].find(r=>r.dataset.rowKey===focusedKey):this.body.querySelector<HTMLTableRowElement>(`:scope > tr[data-index="${focusedIndex}"]`);if(row)this.focusIndex=Number(row.dataset.index);(row??this.scroll).focus({preventScroll:true})}if(this.restoreEditFocus){const target=this.restoreEditFocus;this.restoreEditFocus=undefined;const row=[...this.body.rows].find(r=>r.dataset.rowKey===JSON.stringify([typeof target.id,target.id]));const cell=target.field&&row?[...row.cells].find(td=>td.dataset.field===target.field):undefined;(cell??row??this.scroll).focus({preventScroll:true})}this.status.textContent=this.snapshot.offline?'Ngoại tuyến · bản lưu chưa xác minh'+(this.snapshot.cachedAt?' · '+new Date(this.snapshot.cachedAt).toLocaleString('vi-VN'):'')+(this.snapshot.offlineStorageError?' · '+this.snapshot.offlineStorageError:''):busy?this.messages.loading??'Đang tải…':this.pinConfig.persist&&this.rowPins.size&&!this.snapshot.total?'Không có bản ghi khớp bộ lọc · đang hiển thị hàng đã ghim':'';this.renderAggregate();if(this.opts.cellSelection){this.pruneCells();this.paintCells();if(focusedCell)this.cellElement(focusedCell)?.focus({preventScroll:true})}else if(this.nativeScopedRows)this.paintSelectionBar();this.sweepDetails();if(this.layoutFocus){const f=this.layoutFocus;this.layoutFocus=undefined;const target=this.keyedItems().find(r=>r.dataset.rowKey===JSON.stringify([typeof f.id,f.id]))?.querySelector<HTMLElement>(f.pin?'.xv-row-pin-button':'.xv-row-drag');(target??(f.pin&&this.pinConfig.persist?this.scroll:undefined))?.focus({preventScroll:true})}if(nestedFocus?.isConnected)nestedFocus.focus({preventScroll:true});if(logicalFocus&&!this.virtualKeyIntent&&!this.groupFocusAnchor&&document.activeElement===document.body){const row=[...this.body.rows].find(r=>r.dataset.index===logicalFocus.index&&r.dataset.groupPath===logicalFocus.path&&r.classList.contains(logicalFocus.footer?'xv-group-footer':'xv-group-row'));const node=logicalFocus.footer?row:row?.querySelector<HTMLElement>('.xv-group-toggle');(node??this.scroll).focus({preventScroll:true})}if(this.groupFocus!==undefined){const key=this.groupFocus,node=[...this.body.rows].find(r=>r.dataset.groupPath===key&&r.classList.contains('xv-group-row'))?.querySelector<HTMLElement>('.xv-group-toggle');if(node||!busy||!this.groupFocusAnchor){this.groupFocus=undefined;this.groupFocusAnchor=false;node?.focus({preventScroll:true})}}if(detailRestore){const id=detailRestore.id;this.keyedItems().find(r=>r.dataset.rowKey===JSON.stringify([typeof id,id]))?.querySelector<HTMLElement>('.xv-detail-toggle')?.focus({preventScroll:true})}}
 private renderAggregate(){this.foot.replaceChildren();const ag=this.activeRemoteGroupedVirtual()?this.groupWindow?.aggregates:this.activeRemoteVirtual()?this.window?.aggregates:this.snapshot.aggregates;if(!ag||!Object.keys(ag).length)return;const row=this.foot.insertRow();this.emptyControlCells(row);for(const c of this.visible()){const td=row.insertCell();td.dataset.field=c.field;this.labelStackedCell(td,c);const values=ag[c.field];td.textContent=values?Object.entries(values).map(([k,v])=>`${({count:'SL',sum:'Tổng',average:'TB',min:'Min',max:'Max'} as Record<string,string>)[k]??k}: ${typeof v==='number'?new Intl.NumberFormat('vi-VN').format(v):v??'—'}`).join(' · '):'';td.title=td.textContent??''}if(this.editEnabled())row.insertCell()}
 private noteRowTemplateError(error:unknown){this.rowTemplateErrors++;this.rowTemplateIssue??=new Error('Mẫu dòng không hợp lệ: '+(error instanceof Error?error.message:String(error)))}
 private releaseRowTemplate(tr:HTMLTableRowElement){const session=this.rowTemplateSessions.get(tr);if(!session)return;this.rowTemplateSessions.delete(tr);this.structuralRowCells.delete(tr);const prior=this.editEventActive;this.editEventActive=true;try{session.controller.abort();for(const name of session.classes)tr.classList.remove(name);for(const [name] of session.styles??[])tr.style.removeProperty(name);delete tr.dataset.xvRowTemplate;session.dispose?.()}catch(error){this.noteRowTemplateError(error)}finally{this.editEventActive=prior}}
 private clearRowTemplates(){if(!this.rowTemplateSessions.size)return;for(const tr of [...this.rowTemplateSessions.keys()])this.releaseRowTemplate(tr)}
 private rowTemplateCells(tr:HTMLTableRowElement,row:T,id:RowId|undefined,index:number,visible:Column<T>[],defaultRow=false):Map<Path<T>,GridRowTemplateContent>{
  const values=new Map<Path<T>,GridRowTemplateContent>();const logicalIndex=this.isVirtual?index:this.snapshot.query.offset+index,alternate=logicalIndex%2===1,pinned=id===undefined?false:this.rowPins.get(id)??false;
  const kind=!defaultRow&&pinned&&this.opts.pinnedRowTemplate?'pinned':alternate&&this.opts.altRowTemplate?'alternate':'row';
  const callback=kind==='pinned'?this.opts.pinnedRowTemplate:kind==='alternate'?this.opts.altRowTemplate:this.opts.rowTemplate;
  if(!callback)return values;
  const controller=new AbortController();let dispose:(()=>void)|undefined;const prior=this.editEventActive;this.editEventActive=true;
  try{
   const context:GridRowTemplateContext<T>={dataItem:structuredClone(row),id:id??null,uid:tr.dataset.uid??null,index:logicalIndex,alternate,pinned,columns:visible.map(c=>({field:c.field,title:c.title,type:c.type})),signal:controller.signal};let defaultHtml:string|undefined,usedDefault=false,activeContext=true;
   const pinnedContext=Object.defineProperty({...context},'row',{enumerable:true,get:()=>{if(defaultHtml!==undefined)return defaultHtml;if(!activeContext||controller.signal.aborted)throw Error('Pinned row template context retired');usedDefault=true;return defaultHtml=this.defaultPinnedRowHtml(tr,row,id,index,visible)}}) as GridPinnedRowTemplateContext<T>;
   let result:unknown;try{result=kind==='pinned'?(callback as GridPinnedRowTemplate<T>)(pinnedContext):(callback as GridRowTemplate<T>)(context)}finally{activeContext=false}
   if(typeof result==='string')result=compileStructuralRow(result,visible.map(c=>c.field),false,usedDefault)(context);
   if(result===undefined){controller.abort();return values}
   if(result&&typeof (result as PromiseLike<unknown>).then==='function'){void Promise.resolve(result).catch(()=>{});throw Error('Row template must return synchronously')}
   if(!stateObject(result))throw Error('Expected a row template result object');
   if(typeof result.dispose==='function')dispose=result.dispose as ()=>void;
   if(Object.keys(result).some(key=>!['cells','className','dispose'].includes(key))||result.dispose!==undefined&&!dispose||result.className!==undefined&&typeof result.className!=='string')throw Error('Invalid row template result');
   if(this.destroyed)throw Error('Grid disposed during row template');
   const classes=typeof result.className==='string'?result.className.trim().split(/\s+/).filter(Boolean):[];
   if(classes.length>8||classes.some(name=>name.length>80||!/^[-_A-Za-z][-_A-Za-z0-9]*$/.test(name)||name.startsWith('xv-')))throw Error('Invalid or reserved row template class');
   if(result.cells!==undefined){
    if(!stateObject(result.cells))throw Error('Expected keyed row template cells');
    const nodes=new Set<Node>();for(const [field,value] of Object.entries(result.cells)){
     if(forbidden.has(field)||!this.columnModel.some(c=>c.field===field))throw Error('Unknown row template column: '+field);
     if(value===undefined)continue;
     if(value instanceof Node){
      if(value.ownerDocument!==document||value.parentNode||value.isConnected||nodes.has(value)||![Node.ELEMENT_NODE,Node.TEXT_NODE,Node.DOCUMENT_FRAGMENT_NODE].includes(value.nodeType as 1|3|11))throw Error('Row template nodes must be fresh, detached and unique');
      const selector='tr,td,th,table,thead,tbody,tfoot,col,colgroup,caption,script,style,link,iframe,object,embed,.xv-grid,[data-row-key],[data-row-id],[data-uid]';
      if(value instanceof Element&&value.matches(selector)||(value instanceof Element||value instanceof DocumentFragment)&&value.querySelector(selector))throw Error('Row template cannot replace Grid structure or embed active documents');
      nodes.add(value);
     }else if(value!==null&&typeof value!=='string'&&typeof value!=='boolean'&&!(typeof value==='number'&&Number.isFinite(value)))throw Error('Invalid row template cell');
     if(visible.some(c=>c.field===field))values.set(field,value as GridRowTemplateContent);
    }
   }
   const structure=structuralRowResults.get(result) as StructuralRowLayout<T>|undefined;if(structure){
    const visibleFields=visible.map(c=>c.field),active:StructuralRowCell<T>[]=[];
    for(const cell of structure.cells){const present=cell.fields.filter(field=>visibleFields.includes(field));if(!present.length)continue;
     const at=visibleFields.indexOf(cell.field);if(present.length!==cell.fields.length||at<0||cell.fields.some((field,i)=>visibleFields[at+i]!==field))throw Error('Structural colspan fields must remain visible and contiguous in template order');
     if(cell.fields.length>1&&(this.dataLayoutMode==='stacked'||this.opts.cellSelection||this.opts.allowFill||this.editEnabled()&&this.editMode()!=='popup'||visible.some(c=>c.pinned)||this.stickyMode))throw Error('Structural colspan requires ordinary row layout without cell selection/inline editing or pinned columns');
     active.push(cell)
    }this.structuralRowCells.set(tr,active);applyStructuralStyle(tr,structure.styles)
   }tr.classList.add(...classes);tr.dataset.xvRowTemplate=kind;this.rowTemplateSessions.set(tr,{controller,dispose,classes,styles:structure?.styles});return values;
  }catch(error){this.structuralRowCells.delete(tr);controller.abort();try{dispose?.()}catch(cleanup){this.noteRowTemplateError(cleanup)}this.noteRowTemplateError(error);tr.dataset.xvRowTemplateError='true';return new Map()}finally{this.editEventActive=prior}
 }
 /** Lazy safe presentation of the exact normal/alternate row. Native controls and
  * event listeners are not serializable; a trusted custom Node outside the safe subset
  * is projected as literal text. All real controls are built once on the owned row. */
 private defaultPinnedRowHtml(tr:HTMLTableRowElement,row:T,id:RowId|undefined,index:number,visible:Column<T>[]):string{
  const draft=document.createElement('tr');if(tr.dataset.uid)draft.dataset.uid=tr.dataset.uid;
  try{
   const cells=this.rowTemplateCells(draft,row,id,index,visible,true),structure=this.structuralRowCells.get(draft),covered=new Set(structure?.flatMap(cell=>cell.fields.slice(1))??[]);
   delete draft.dataset.xvRowTemplate;delete draft.dataset.xvRowTemplateError;
   for(const column of visible){if(covered.has(column.field))continue;const td=draft.insertCell(),structural=structure?.find(c=>c.field===column.field);td.dataset.field=column.field;
    if(structural){if(structural.fields.length>1)td.colSpan=structural.fields.length;td.classList.add(...structural.classes);applyStructuralStyle(td,structural.styles);if(structural.title!==undefined)td.title=structural.title;if(structural.label!==undefined)td.setAttribute('aria-label',structural.label)}
    const value=getField(row,column.field),display=cells.has(column.field)?cells.get(column.field):column.render?.(value,row)??column.format?.(value,row)??textValue(value,column.type);
    if(display instanceof Node){const serialize=(node:Node):string=>{if(node instanceof Element)return node.outerHTML;if(node instanceof DocumentFragment)return [...node.childNodes].map(serialize).join('');const holder=document.createElement('div');holder.textContent=node.textContent??'';return holder.innerHTML};try{const factory=safeHtmlLiteralTemplate(serialize(display)),fragment=factory();if([...fragment.querySelectorAll('*')].some(n=>n.matches('table,thead,tbody,tr,th,td')||[...n.classList].some(c=>c.startsWith('xv-'))))throw Error('Unsafe default row presentation');td.append(fragment)}catch{td.textContent=display.textContent??''}}
    else td.textContent=display==null?'':String(display)
   }return draft.outerHTML
  }finally{this.releaseRowTemplate(draft)}
 }
 private bulkSelectionLabel(){return this.messages.commands?.selectall??(this.isVirtual?'Chọn tất cả hàng đã hiển thị':'Chọn tất cả hàng trong trang')}
 private selectionControlsReady(){
  if(this.destroyed||this.editing||this.editEventActive||this.queryEventActive||this.bindingDeferred||this.bindingPaused||this.initialRestorePending||this.mutationPending||this.opts.selectable!=='multiple'||this.snapshot.offline)return false;
  if(this.isVirtual&&(this.raf||this.pendingIndex!==null))return false;
  if(this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual())return this.virtualUidScope()!==undefined&&!((this.activeRemoteGroupedVirtual()?this.groupWindow:this.window)?.loading);
  return this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error
 }
 private checkboxRow(tr:HTMLTableRowElement,id:RowId){const record=this.boundRecord(tr);return this.selectionControlsReady()&&tr.isConnected&&record!==undefined&&this.dataSource.id(record)===id&&tr.dataset.rowKey===JSON.stringify([typeof id,id])&&this.dataSource.getDraft(id)?.kind!=='delete'&&(!this.isVirtual||this.verifiedVirtualNode(tr,Number(tr.dataset.index),this.snapshot.query.group.length>0))}
 private bulkSelectionRows(){
  if(!this.selectionControlsReady())return [];
  const counts=new Map<RowId,number>(),rows:{row:HTMLTableRowElement;id:RowId}[]=[];for(const row of this.items()){const record=this.boundRecord(row),id=record===undefined?undefined:this.dataSource.id(record);if(id===undefined||row.dataset.xvPinnedExtra==='true'||!this.checkboxRow(row,id))continue;counts.set(id,(counts.get(id)??0)+1);rows.push({row,id})}
  return rows.filter(r=>counts.get(r.id)===1)
 }
 private selectionCheckbox(label:string,bulk:boolean,tr?:HTMLTableRowElement,id?:RowId,toolbar=false){
  const wrap=el('label','xv-selection-check'),input=el('input');input.type='checkbox';input.dataset.xvSelectionCheck=bulk?'all':'row';input.setAttribute('aria-label',label);input.title=label;input.disabled=true;wrap.append(input);if(toolbar)wrap.append(el('span','',label));
  input.addEventListener('click',event=>{const source=event.detail===0?'keyboard':'pointer';if(!input.isConnected||input.closest('.xv-grid')!==this.element||bulk&&!(toolbar?this.toolbar:this.head).contains(input))return;
   try{if(bulk){const entries=this.bulkSelectionRows();if(!entries.length)return;const ids=entries.map(r=>r.id),checked=input.checked,next=new Set(this.selected);for(const id of ids)if(checked)next.add(id);else next.delete(id);const guard=()=>{const now=this.bulkSelectionRows();return input.isConnected&&now.length===entries.length&&now.every((r,i)=>r.id===entries[i].id&&r.row===entries[i].row)};this.commitRowSelection(next,ids.at(-1)!,source,{control:input,scope:this.isVirtual?'window':'page',checked,ids:[...ids]},guard)}
    else if(tr&&id!==undefined&&tr.contains(input)&&this.checkboxRow(tr,id)){const next=new Set(this.selected),checked=input.checked;if(checked)next.add(id);else next.delete(id);this.commitRowSelection(next,id,source,{control:input,scope:'row',checked,ids:[id]},()=>input.isConnected&&tr.contains(input)&&this.checkboxRow(tr,id))}
   }catch(error){this.report(error)}finally{this.syncSelectionControls()}
  });return wrap
 }
 private syncSelectionControls(){
  if(!this.hasControlColumn('selectable')&&!this.toolbarItems?.some(i=>i.kind==='command'&&i.name==='selectAll'))return;
  const rows=this.bulkSelectionRows(),ids=rows.map(r=>r.id),count=ids.filter(id=>this.selected.has(id)).length;
  for(const parent of [this.head,this.toolbar])for(const input of parent.querySelectorAll<HTMLInputElement>('input[data-xv-selection-check=all]')){input.disabled=!ids.length;input.checked=!!ids.length&&count===ids.length;input.indeterminate=count>0&&count<ids.length;input.setAttribute('aria-checked',input.indeterminate?'mixed':String(input.checked))}
  for(const tr of this.keyedItems()){const input=tr.querySelector<HTMLInputElement>(':scope > td[data-xv-control-column=selectable] input[data-xv-selection-check=row]');if(!input)continue;const record=this.boundRecord(tr),id=record!==undefined?this.dataSource.id(record):undefined;input.disabled=id===undefined||!this.checkboxRow(tr,id);input.checked=id!==undefined&&this.selected.has(id);input.setAttribute('aria-checked',String(input.checked))}
 }
 private detailToggle(tr:HTMLTableRowElement,id:RowId,expanded:boolean){
  const label=(expanded?this.messages.details?.collapse??'Thu gọn':this.messages.details?.expand??'Mở')+' chi tiết '+String(id),toggle=button(expanded?'−':'+',undefined,'xv-detail-toggle');
  toggle.setAttribute('aria-label',label);toggle.setAttribute('aria-expanded',String(expanded));toggle.disabled=this.rowPins.has(id);
  toggle.addEventListener('click',()=>{if(!toggle.isConnected||!tr.contains(toggle)||!this.currentControlRow(tr,id)||this.expandedDetails.has(id)!==expanded)return;try{expanded?this.collapseRow(id):this.expandRow(id)}catch(e){this.report(e)}});return toggle
 }
 private currentControlRow(tr:HTMLTableRowElement,id:RowId){const record=this.boundRecord(tr);return !this.destroyed&&!this.editing&&!this.editEventActive&&!this.queryEventActive&&!this.bindingDeferred&&!this.bindingPaused&&!this.snapshot.loading&&!this.snapshot.error&&this.snapshot.settled&&tr.isConnected&&record!==undefined&&this.dataSource.id(record)===id&&tr.dataset.rowKey===JSON.stringify([typeof id,id])&&this.dataSource.getDraft(id)?.kind!=='delete'}
 private pinButton(tr:HTMLTableRowElement,td:HTMLTableCellElement,row:T,id:RowId,expanded:boolean){
  if(!this.opts.pinnable||this.snapshot.query.group.length)return;
  const side=this.rowPins.get(id),location=this.pinConfig.location,eligible=!!this.dataSource.uidFor(id)&&this.rowPinAllowed(row);if(!side&&!eligible)return;
  const unpin=!!side&&(location!=='both'||side==='bottom'||!eligible),label=this.pinConfig.menu?'Tùy chọn ghim hàng '+id:unpin?'Bỏ ghim '+id:side==='top'?'Chuyển ghim xuống '+id:'Ghim hàng '+id;
  const pin=iconButton(side==='top'?'pinTop':side==='bottom'?'pinBottom':'pin',label,()=>{if(!pin.isConnected||!tr.contains(pin)||!this.currentControlRow(tr,id)||this.rowPins.get(id)!==side)return;try{const current=this.rowPinRecord(id);if(!current||!side&&!this.rowPinAllowed(current)||!this.currentControlRow(tr,id))return;if(this.pinConfig.menu){if(this.contextSession?.anchorButton===pin){this.dismissContext(true);return}const r=pin.getBoundingClientRect();this.openContextMenuCore(td,{x:r.left,y:r.bottom},pin);return}this.layoutFocus={kind:'row',id,pin:true};if(unpin)this.unpinRows([id]);else this.pinRows([id],side==='top'||location==='bottom'?'bottom':'top')}catch(e){this.report(e)}});
  pin.classList.add('xv-row-pin-button');pin.disabled=expanded;pin.setAttribute('aria-pressed',String(!!side));if(this.pinConfig.menu){pin.setAttribute('aria-haspopup','menu');pin.setAttribute('aria-expanded','false')}if(tr.dataset.xvPinnedExtra==='true'){pin.title+=' · Ngoài trang hiện tại';pin.setAttribute('aria-description','Ngoài trang hiện tại')}return pin
 }
 private drawControlCells(tr:HTMLTableRowElement,row:T,id:RowId|undefined,deleting:boolean){for(const c of this.controlColumns){const td=this.controlCell(tr,c.kind);if(c.kind==='pinnable'){const pin=id!==undefined&&!deleting?this.pinButton(tr,td,row,id,this.expandedDetails.has(id)):undefined;if(pin)td.append(pin);else td.setAttribute('aria-hidden','true');continue}if(c.kind==='selectable'){if(id!==undefined&&!deleting)td.append(this.selectionCheckbox('Chọn bản ghi '+String(id)+(typeof id==='string'&&Number.isFinite(Number(id))?' (chuỗi)':''),false,tr,id));else td.setAttribute('aria-hidden','true');continue}if(id!==undefined&&!deleting){const toggle=this.detailToggle(tr,id,this.expandedDetails.has(id));td.append(toggle);if(this.dataLayoutMode==='stacked')toggle.textContent=this.expandedDetails.has(id)?this.messages.details?.collapse??'Thu gọn':this.messages.details?.expand??'Mở'}else td.setAttribute('aria-hidden','true')}}
 private drawLine(line:Line<T>,index:number,colspan:number){const tr=this.body.insertRow();tr.dataset.index=String(index);tr.style.height=`${this.rowHeight}px`;if(line.kind==='placeholder'){tr.setAttribute('aria-hidden','true');tr.className='xv-placeholder';for(let i=0;i<colspan;i++){const td=tr.insertCell();td.append(el('span','xv-skeleton'))}return}if(line.kind==='footer'){tr.className='xv-group-footer';if(line.localPath){this.drawConventionalGroupFooter(tr,line);return}if(line.path){tr.dataset.groupPath=groupPathKey(line.path);tr.tabIndex=-1;tr.setAttribute('aria-rowindex',String(index+1))}const td=tr.insertCell();td.colSpan=colspan;td.style.paddingInlineStart=`${12+line.depth*18}px`;td.append(el('strong','',`${line.label} (${line.count})`));const ag=Object.entries(line.aggregates).flatMap(([field,values])=>Object.entries(values).map(([name,v])=>`${field} ${name}: ${v??'—'}`));if(ag.length)td.append(el('small','',' · '+ag.join(' · ')));return}if(line.kind==='group'){this.drawGroupHeader(tr,line,index,colspan);return}if(this.dataLayoutMode==='stacked')tr.dataset.xvDataRow='true';const committed=line.row;const id=this.dataSource.id(committed);const pending=id!==undefined?this.dataSource.getDraft(id):undefined;const row=pending?.row??committed;const deleting=pending?.kind==='delete';this.boundRows.set(tr,{epoch:this.bindingEpoch,record:structuredClone(row),id});if(deleting)tr.dataset.xvPendingDelete='true';tr.tabIndex=this.focusIndex===index?0:-1;tr.setAttribute('aria-rowindex',String(index+1));if(id!==undefined){if(this.dataLayoutMode!=='stacked'||!this.opts.cellSelection)tr.setAttribute('aria-selected',String(this.selected.has(id)));tr.dataset.rowId=String(id);if(this.dirtyIds.has(id)){tr.dataset.xvDirty='true';tr.setAttribute('aria-label','Bản ghi có thay đổi chưa lưu')}tr.dataset.rowKey=JSON.stringify([typeof id,id]);if(!this.isVirtual||!this.dataSource.remote){const uid=this.dataSource.uidFor(id);if(uid!==undefined)tr.dataset.uid=uid}if(!this.isVirtual)this.applyRowHeight(tr,this.getRowHeight(id));tr.addEventListener('click',e=>{if(!this.opts.cellSelection&&!this.checkboxOnly&&!this.suppressRowClick&&this.ownEvent(e)&&!this.bindingPaused&&!this.editing&&!(e.target as HTMLElement).closest('button,input,a,select,textarea,[contenteditable=true],.xv-selection-check,.xv-row-resizer')){if(this.nativeRowRange&&this.selectionRow(tr)?.id!==id)return;const extend=this.nativeRowRange&&e.shiftKey,add=e.ctrlKey||e.metaKey||this.nativeRowRange&&e instanceof PointerEvent&&e.pointerType==='touch';if(extend?this.selectRowRange(id,id,'pointer'):this.selectRow(id,add,'pointer')){this.focusIndex=index;this.focusNavigation(tr,'pointer')}}})}if(id!==undefined&&this.pinConfig.persist&&this.rowPins.has(id)&&!this.snapshot.data.some(r=>this.dataSource.id(r)===id))tr.dataset.xvPinnedExtra='true';this.drawControlCells(tr,row,id,!!deleting);const visibleCols=this.visible(),templateCells=this.rowTemplateCells(tr,row,id,index,visibleCols),structure=this.structuralRowCells.get(tr),covered=new Set(structure?.flatMap(cell=>cell.fields.slice(1))??[]);for(const c of visibleCols){if(covered.has(c.field))continue;const td=tr.insertCell();td.dataset.field=c.field;const structural=structure?.find(item=>item.field===c.field);if(structural){if(structural.fields.length>1){td.colSpan=structural.fields.length;td.setAttribute('aria-colspan',String(td.colSpan))}td.classList.add(...structural.classes);applyStructuralStyle(td,structural.styles);if(structural.label)td.setAttribute('aria-label',structural.label)}this.labelStackedCell(td,c);if(id!==undefined&&this.opts.cellSelection){td.tabIndex=-1;td.addEventListener('click',e=>{if(!this.cellEvent(e)||this.suppressCellClick)return;try{const cell={id,field:c.field};if(this.nativeCellRange&&e instanceof PointerEvent&&e.pointerType==='touch'?this.toggleTouchCell(cell,td):this.pickCell(cell,e.shiftKey,e.ctrlKey||e.metaKey,'pointer'))this.focusNavigation(td,'pointer')}catch(error){this.report(error)}})}const value=getField(row,c.field);const display=templateCells.has(c.field)?templateCells.get(c.field):c.render?.(value,row)??c.format?.(value,row)??textValue(value,c.type);const content=el('div','xv-cell-content');if(c.wrap&&!this.isVirtual)content.classList.add('xv-wrap-cell');if(display instanceof Node)content.append(display);else content.textContent=display==null?'':String(display);if(id!==undefined&&c===visibleCols[0]&&!deleting&&(this.opts.detailTemplate||this.opts.pinnable||this.opts.rowReorderable)){const expanded=this.expandedDetails.has(id),wrap=el('div','xv-detail-cell');if(this.opts.detailTemplate&&!this.hasControlColumn('detail'))wrap.append(this.detailToggle(tr,id,expanded));if(this.opts.pinnable&&!this.hasControlColumn('pinnable')){const pin=this.pinButton(tr,td,row,id,expanded);if(pin)wrap.append(pin)}if(this.opts.rowReorderable){const handle=this.dragHandle('row',id);handle.disabled=!this.dragRowIds(id).length;wrap.append(handle)}wrap.append(content);td.append(wrap)}else td.append(content);td.title=structural?.title??content.textContent??'';if(id!==undefined&&this.rowsResizable()&&c===visibleCols[0])this.rowResizer(td,id);if(this.editEnabled()&&this.editMode()==='incell'&&c.editable!==false&&c.field!==this.dataSource.idField&&this.remoteWrite('update')&&this.canStageRemote()&&!deleting){td.tabIndex=0;td.dataset.xvEditable='true';td.setAttribute('aria-keyshortcuts','F2 Enter');td.setAttribute('aria-label',`${c.title}: ${content.textContent??''} (F2 sửa)`);td.addEventListener('dblclick',e=>{if(e.target instanceof Element&&e.target.closest('button,input,a,textarea,select'))return;e.preventDefault();e.stopPropagation();this.openInlineEditor(row,c.field)});td.addEventListener('keydown',e=>{if(e.target instanceof Element&&e.target.closest('button,input,a,textarea,select'))return;if(e.key==='F2'||e.key==='Enter'){e.preventDefault();e.stopPropagation();this.openInlineEditor(row,c.field)}})}}
 if(this.editEnabled()){const td=tr.insertCell();td.className='xv-row-actions';if(this.remoteWrite('update')){const edit=iconButton('edit',this.messages.commands?.edit??'Sửa bản ghi',()=>this.openEditor(row));edit.disabled=!this.canStageRemote()||deleting;td.append(edit)}if(this.remoteWrite('destroy')){const remove=iconButton('trash',this.messages.commands?.destroy??'Xóa bản ghi',()=>this.confirmDelete(row));remove.disabled=!this.canStageRemote()||deleting;td.append(remove)}} if(id!==undefined&&this.opts.detailTemplate&&this.expandedDetails.has(id)&&!deleting)this.mountDetail(id,row,colspan) }
 private focusNavigation(target:HTMLElement,source:GridInteractionSource){
  if(!target.isConnected||this.bindingPaused||this.destroyed)return;
  target.focus({preventScroll:true});if(document.activeElement!==target)return;
  if(this.navigationCurrent){const current=target instanceof HTMLTableCellElement?this.currentTargetFromElement(target):undefined;if(current){this.navigationCurrent=current;this.paintCurrent()}else this.clearCurrent()}
  const tr=target.closest<HTMLTableRowElement>('tr[data-row-key]');if(!tr||tr.parentElement!==this.body)return;const key=JSON.stringify([tr.dataset.rowKey,target instanceof HTMLTableCellElement?target.dataset.field:null]);if(key===this.navigationKey)return;this.navigationKey=key;
  this.editNotice(this.opts.onNavigate,{id:JSON.parse(tr.dataset.rowKey!)[1],field:target instanceof HTMLTableCellElement?(target.dataset.field as Path<T>??null):null,index:Number(tr.dataset.index),source,element:target});
 }
 private selectionChangeAggregates(){if(!this.opts.cellAggregates)return {};const selectionSummary=this.getSelectionAggregates();return {selectionSummary,cellAggregates:structuredClone(selectionSummary.aggregates)}}
 private beginTouchSelection(e:TouchEvent){
  this.cancelTouchSelection();if(e.touches.length!==1||!this.ownEvent(e)||this.contextConfig&&this.contextConfig.touch!==false&&this.contextConfig.body!==false)return;
  const kind=this.nativeRowRange&&this.rowDragEnabled?'row':this.nativeCellRange&&this.cellDragEnabled?'cell':undefined;if(!kind)return;const row=this.selectionRow(e.target),cell=kind==='cell'?this.cellFromTarget(e.target):undefined,origin=kind==='row'?row?.row:cell&&this.cellElement(cell);if(!row||!origin||kind==='cell'&&!cell)return;
  const touch=e.touches[0],start=kind==='row'?row.id:cell!,epoch=this.cellEpoch,gesture:NonNullable<Grid<T>['touchSelection']>={kind,id:touch.identifier,origin,start,x:touch.clientX,y:touch.clientY,epoch,held:false,preview:[] as HTMLElement[],timer:setTimeout(()=>{
   if(this.touchSelection!==gesture||!this.touchSelectionCurrent(gesture)){this.cancelTouchSelection();return}gesture.held=true;this.suppressRowClick=true;this.suppressCellClick=true;this.updateTouchSelection(gesture,gesture.x,gesture.y);window.getSelection()?.removeAllRanges()
  },450)};this.touchSelection=gesture
 }
 private touchSelectionCurrent(g:NonNullable<Grid<T>['touchSelection']>){return this.touchSelection===g&&g.epoch===this.cellEpoch&&g.origin.isConnected&&this.rowSelectionReady()&&(g.kind==='row'?this.selectionRow(g.origin)?.id===g.start:this.cellElement(g.start as GridCell<T>)===g.origin)}
 private clearTouchSelectionPreview(g:NonNullable<Grid<T>['touchSelection']>){for(const node of g.preview){delete node.dataset.xvRowSelectPreview;delete node.dataset.xvCellSelectPreview}g.preview=[];delete this.element.dataset.xvSelectingRows;delete this.element.dataset.xvSelectingCells}
 private cancelTouchSelection(){const g=this.touchSelection;if(!g)return;clearTimeout(g.timer);this.clearTouchSelectionPreview(g);this.touchSelection=undefined}
 private updateTouchSelection(g:NonNullable<Grid<T>['touchSelection']>,x:number,y:number){
  this.clearTouchSelectionPreview(g);g.end=undefined;const actual=document.elementFromPoint(x,y),row=this.selectionRow(actual);if(!row)return;
  if(g.kind==='row'){const entries=this.rowRangeEntries(g.start as RowId,row.id);if(!entries.length)return;g.end=row.id;g.preview=entries.map(r=>r.row);for(const node of g.preview)node.dataset.xvRowSelectPreview='true';this.element.dataset.xvSelectingRows='true'}
  else{const cell=this.cellFromTarget(actual);if(!cell)return;try{const entries=this.gestureRectangle(g.start as GridCell<T>,cell);if(!entries.length)return;g.end=cell;g.preview=entries.map(c=>this.cellElement(c)).filter((node):node is HTMLTableCellElement=>!!node);for(const node of g.preview)node.dataset.xvCellSelectPreview='true';this.element.dataset.xvSelectingCells='true'}catch{}}
 }
 private moveTouchSelection(e:TouchEvent){const g=this.touchSelection;if(!g)return;if(e.touches.length!==1||!this.touchSelectionCurrent(g)){this.cancelTouchSelection();return}const touch=[...e.touches].find(t=>t.identifier===g.id);if(!touch){this.cancelTouchSelection();return}if(!g.held){if(Math.hypot(touch.clientX-g.x,touch.clientY-g.y)>12)this.cancelTouchSelection();return}if(!e.cancelable){this.cancelTouchSelection();return}e.preventDefault();this.updateTouchSelection(g,touch.clientX,touch.clientY)}
 private endTouchSelection(e:TouchEvent){const g=this.touchSelection;if(!g)return;const touch=[...e.changedTouches].find(t=>t.identifier===g.id);if(!touch||!g.held||!this.touchSelectionCurrent(g)){this.cancelTouchSelection();return}if(e.cancelable)e.preventDefault();this.updateTouchSelection(g,touch.clientX,touch.clientY);const end=g.end;this.cancelTouchSelection();if(end===undefined)return;
  if(g.kind==='row'){const entries=this.rowRangeEntries(g.start as RowId,end as RowId);if(!entries.length)return;const guard=()=>{const now=this.rowRangeEntries(g.start as RowId,end as RowId);return now.length===entries.length&&now.every((r,i)=>r.row===entries[i].row&&r.id===entries[i].id)};if(this.commitRowSelection(new Set(entries.map(r=>r.id)),end as RowId,'drag',undefined,guard)){this.rowRangeAnchor={id:g.start as RowId,epoch:this.cellEpoch};const row=entries.find(r=>r.id===end)?.row;if(row){this.focusIndex=Number(row.dataset.index);this.focusNavigation(row,'drag')}}}
  else try{const cell=end as GridCell<T>;if(this.selectCellsCore([{start:g.start as GridCell<T>,end:cell}],false,'drag')){const node=this.cellElement(cell);if(node)this.focusNavigation(node,'drag')}}catch(error){this.report(error)}
 }
 private rowSelectionReady(){return !this.destroyed&&!this.bindingDeferred&&!this.bindingPaused&&!this.initialRestorePending&&!this.editing&&!this.editEventActive&&!this.queryEventActive&&!this.mutationPending&&this.currentBodyVerified()&&!this.snapshot.offline&&(!this.isVirtual||!this.raf&&this.pendingIndex===null&&!this.virtualState().loading)}
 private selectionRow(target:EventTarget|null):{row:HTMLTableRowElement;id:RowId}|undefined{
  if(!(target instanceof Element)||target.closest('.xv-grid')!==this.element||target.closest('button,input,a,textarea,select,[contenteditable]:not([contenteditable=false]),[role=combobox],.xv-selection-check,.xv-resizer,.xv-row-resizer,.xv-fill-handle'))return;
  const row=target.closest<HTMLTableRowElement>('tr[data-row-key]'),record=row?this.boundRecord(row):undefined,id=record===undefined?undefined:this.dataSource.id(record);if(!row||id===undefined||!this.rowSelectionReady()||row.dataset.rowKey!==JSON.stringify([typeof id,id])||this.dataSource.getDraft(id)?.kind==='delete'||this.isVirtual&&!this.verifiedVirtualNode(row,Number(row.dataset.index),this.snapshot.query.group.length>0))return;return {row,id}
 }
 private rowRangeEntries(start:RowId,end:RowId){
  if(!this.rowSelectionReady())return [];const entries=this.items().flatMap(row=>{const entry=this.selectionRow(row);return entry?[entry]:[]});const ids=entries.map(r=>r.id);if(new Set(ids).size!==ids.length)return [];const a=ids.indexOf(start),b=ids.indexOf(end);if(a<0||b<0||Math.abs(a-b)+1>10000)return [];return entries.slice(Math.min(a,b),Math.max(a,b)+1)
 }
 private selectRowRange(end:RowId,fallback:RowId,source:GridInteractionSource){
  const anchor=this.rowRangeAnchor?.epoch===this.cellEpoch?this.rowRangeAnchor.id:fallback,entries=this.rowRangeEntries(anchor,end);if(!entries.length)return false;const guard=()=>{const now=this.rowRangeEntries(anchor,end);return now.length===entries.length&&now.every((r,i)=>r.row===entries[i].row&&r.id===entries[i].id)};const result=this.commitRowSelection(new Set(entries.map(r=>r.id)),end,source,undefined,guard);if(result)this.rowRangeAnchor={id:anchor,epoch:this.cellEpoch};return result
 }
 private beginRowRangeDrag(e:PointerEvent){
  this.cancelRowRangeDrag();this.suppressRowClick=false;if(!this.rowDragEnabled||e.pointerType!=='mouse'||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||!this.ownEvent(e))return;const entry=this.selectionRow(e.target);if(entry)this.rowRangeDrag={pointer:e.pointerId,row:entry.row,start:entry.id,x:e.clientX,y:e.clientY,epoch:this.cellEpoch,moved:false,preview:[]}
 }
 private clearRowRangePreview(){for(const row of this.rowRangeDrag?.preview??[])delete row.dataset.xvRowSelectPreview;delete this.element.dataset.xvSelectingRows}
 private cancelRowRangeDrag(){if(this.rowRangeDrag){this.clearRowRangePreview();this.rowRangeDrag=undefined}}
 private previewRowRangeDrag(e:PointerEvent){
  const drag=this.rowRangeDrag;if(!drag||drag.pointer!==e.pointerId)return;if(drag.epoch!==this.cellEpoch||!drag.row.isConnected||this.selectionRow(drag.row)?.id!==drag.start||!(e.buttons&1)){this.cancelRowRangeDrag();return}
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;drag.moved=true;this.suppressRowClick=true;this.clearRowRangePreview();drag.preview=[];drag.end=undefined;
  const entry=this.selectionRow(document.elementFromPoint(e.clientX,e.clientY));if(!entry)return;const entries=this.rowRangeEntries(drag.start,entry.id);if(!entries.length)return;drag.end=entry.id;drag.preview=entries.map(r=>r.row);for(const row of drag.preview)row.dataset.xvRowSelectPreview='true';this.element.dataset.xvSelectingRows='true';e.preventDefault();window.getSelection()?.removeAllRanges()
 }
 private finishRowRangeDrag(e:PointerEvent,up:boolean){
  const drag=this.rowRangeDrag;if(!drag)return;const end=up&&drag.moved&&drag.epoch===this.cellEpoch&&drag.row.isConnected?this.selectionRow(document.elementFromPoint(e.clientX,e.clientY)):undefined;this.cancelRowRangeDrag();if(!end)return;const entries=this.rowRangeEntries(drag.start,end.id);if(!entries.length)return;const guard=()=>{const now=this.rowRangeEntries(drag.start,end.id);return now.length===entries.length&&now.every((r,i)=>r.row===entries[i].row&&r.id===entries[i].id)};if(this.commitRowSelection(new Set(entries.map(r=>r.id)),end.id,'drag',undefined,guard)){this.rowRangeAnchor={id:drag.start,epoch:this.cellEpoch};this.focusIndex=Number(end.row.dataset.index);this.focusNavigation(end.row,'drag')}
 }
 private selectRow(id:RowId,add=false,source:GridInteractionSource='pointer'):boolean{
  if(this.bindingPaused||this.editEventActive)return false;if(!this.opts.selectable)return true;const next=this.opts.selectable==='single'||!add?new Set<RowId>():new Set(this.selected);if(add&&next.has(id))next.delete(id);else next.add(id);
  const result=this.commitRowSelection(next,id,source);if(result&&this.nativeRowRange)this.rowRangeAnchor={id,epoch:this.cellEpoch};return result
 }
 private commitRowSelection(next:Set<RowId>,id:RowId,source:GridInteractionSource,checkbox?:GridCheckboxSelectionIntent,guard?:()=>boolean){
  const previous=this.getSelection(),epoch=this.cellEpoch,selection=[...next],changed=fingerprint(previous)!==fingerprint(selection);if(changed&&(!this.editIntent(this.opts.onChanging,{kind:'row' as const,previous:[...previous],selection:[...selection],source,target:id,...(checkbox?{checkbox:{...checkbox,ids:[...checkbox.ids]}}:{})})||epoch!==this.cellEpoch||guard&&!guard()))return false;
  this.selected=next;this.syncToolbarRecordTools();this.paintSelectionBar();for(const tr of this.body.rows){const bound=this.boundRows.get(tr);if(bound?.id!==undefined)tr.setAttribute('aria-selected',String(this.selected.has(bound.id)))}this.syncSelectionControls();this.updateRowDragHandles();
  if(changed&&this.opts.onChange)this.editNotice(this.opts.onChange,{kind:'row',previous,selection:[...selection],source,target:id,...(checkbox?{checkbox:{...checkbox,ids:[...checkbox.ids]}}:{}),sender:this,elements:this.select() as HTMLTableRowElement[],...this.selectionChangeAggregates()});
  if(!this.destroyed)this.opts.onSelectionChange?.(this.getSelection());return true;
 }
 /** Commit a staged batch, not an open cell editor. */
 saveChanges():Promise<DataSnapshot<T>>{if(this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending||this.editEventActive)throw Error('Finish the active editor first');if(!this.dataSource.batchEnabled)throw Error('Batch editing is not enabled');if(this.dataSource.getBatchState().phase==='syncing')return this.dataSource.sync();if(this.dataSource.hasChanges()&&!this.editIntent(this.opts.onSaveChanges,{dirtyIds:this.dataSource.getDirtyIds(),retry:this.dataSource.getBatchState().phase==='uncertain'}))return Promise.resolve(this.dataSource.snapshot);return this.dataSource.sync()}
 cancelChanges(id?:RowId):Promise<DataSnapshot<T>>{if(this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending||this.editEventActive)throw Error('Finish the active editor first');if(!this.dataSource.batchEnabled)throw Error('Batch editing is not enabled');return this.dataSource.cancelChanges(id)}
 getSelection():RowId[]{return [...this.selected]}
 /** Get currently rendered selected native rows/cells, or replace selection using owned DOM nodes. */
 select():Array<HTMLTableRowElement|HTMLTableCellElement>;
 select(target:HTMLTableRowElement|HTMLTableCellElement|readonly (HTMLTableRowElement|HTMLTableCellElement)[]):Array<HTMLTableRowElement|HTMLTableCellElement>;
 select(target?:HTMLTableRowElement|HTMLTableCellElement|readonly (HTMLTableRowElement|HTMLTableCellElement)[]):Array<HTMLTableRowElement|HTMLTableCellElement>{
  if(target===undefined){const rows=this.items().filter(r=>{const record=this.boundRecord(r);const id=record?this.dataSource.id(record):undefined;return id!==undefined&&this.dataSource.getDraft(id)?.kind!=='delete'});if(this.opts.cellSelection)return rows.flatMap(row=>{const id=this.dataSource.id(this.boundRecord(row)!)!;return [...row.cells].filter(td=>td.dataset.field&&this.selectedCells.has(this.cellKey({id,field:td.dataset.field as Path<T>})))});return rows.filter(row=>this.selected.has(this.dataSource.id(this.boundRecord(row)!)!))}
  if(this.destroyed||this.bindingDeferred||this.bindingPaused||this.editing||this.editEventActive)throw Error('Grid selection unavailable');
  const nodes=Array.isArray(target)?target:[target];if(nodes.length>10000)throw Error('Selection exceeds 10,000 elements');
  const records:RowId[]=[],cells:GridCell<T>[]=[];for(const node of nodes){const tr=node instanceof HTMLTableRowElement?node:node instanceof HTMLTableCellElement?node.parentElement:null;const row=tr instanceof HTMLTableRowElement?this.boundRecord(tr):undefined,id=row?this.dataSource.id(row):undefined;if(id===undefined||!row||this.dataSource.getDraft(id)?.kind==='delete')throw Error('Selection targets must be owned bound record elements');
   if(this.opts.cellSelection){if(!(node instanceof HTMLTableCellElement)||node.tagName!=='TD'||!node.dataset.field||this.visible()[node.cellIndex-this.controlColumns.length]?.field!==node.dataset.field)throw Error('Cell selection requires owned data cells');cells.push({id,field:node.dataset.field as Path<T>})}
   else{if(!(node instanceof HTMLTableRowElement))throw Error('Row selection requires owned rows');records.push(id)}
  }
  if(this.opts.cellSelection)this.selectCells(cells.map(c=>({start:c,end:c})));else this.setSelection([...new Set(records)]);return this.select()
 }

 clearSelection(){if(this.bindingPaused||this.editEventActive)return;this.clearCells();this.rowRangeAnchor=undefined;this.selected.clear();this.syncToolbarRecordTools();this.syncSelectionControls();this.opts.onSelectionChange?.([]);this.schedule()}
 private keyEvent(e:KeyboardEvent){const logical=this.isVirtual&&this.snapshot.query.group.length>0&&e.target instanceof Element&&this.body.contains(e.target)&&e.target.closest('.xv-group-toggle')&&(['ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key)||(e.ctrlKey||e.metaKey)&&['Home','End'].includes(e.key));return this.ownEvent(e)&&!this.bindingDeferred&&!this.bindingPaused&&!this.editing&&!e.defaultPrevented&&!e.isComposing&&(!!logical||!(e.target instanceof Element&&e.target.closest('input,button,textarea,select,a,[contenteditable]:not([contenteditable=false]),[role=combobox],.xv-resizer,.xv-row-resizer')))}
 private navigate(e:KeyboardEvent){
  if(!this.keyEvent(e))return;if(this.nativeScopedCells&&this.isVirtual&&e.target instanceof HTMLTableCellElement&&this.cellFromTarget(e.target)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){if(this.cellEvent(e))this.navigateCell(e);return}if(this.navigateVirtualKey(e))return;if(this.virtualKeyIntent){this.cancelVirtualKeyIntent();if(e.key===' '||e.key==='Enter'){e.preventDefault();return}}if(e.target instanceof Element&&e.target.closest('.xv-group-row,.xv-group-footer'))return;if(this.navigateCurrent(e))return;if(this.opts.cellSelection){if(this.cellEvent(e))this.navigateCell(e);return}
  const rows=[...this.body.querySelectorAll<HTMLTableRowElement>(':scope > tr[data-row-id]')];if(!rows.length)return;
  const active=e.target instanceof Element?e.target.closest('tr[data-row-key]'):null,current=active&&rows.includes(active as HTMLTableRowElement)?rows.indexOf(active as HTMLTableRowElement):rows.findIndex(r=>r.dataset.index===String(this.focusIndex));
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const dir=e.key==='ArrowDown'?1:-1;let row=rows[clamp(current+dir,0,rows.length-1)];if(current===-1)row=rows[0];if(this.nativeRowRange&&e.shiftKey&&current>=0){const from=this.selectionRow(rows[current]),to=this.selectionRow(row);if(!from||!to||!this.selectRowRange(to.id,from.id,'keyboard'))return}this.focusIndex=+row.dataset.index!;this.focusNavigation(row,'keyboard');row.scrollIntoView({block:'nearest'})}
  else if(e.key===' '||e.key==='Enter'){const row=rows[current];if(row&&!this.checkboxOnly){e.preventDefault();const id=JSON.parse(row.dataset.rowKey!)[1];if(this.nativeRowRange&&e.shiftKey?this.selectRowRange(id,id,'keyboard'):this.selectRow(id,e.ctrlKey||e.metaKey,'keyboard')){this.focusIndex=+row.dataset.index!;this.focusNavigation(row,'keyboard')}}}
 }
 /** Cell selection is scoped to the current settled, flat data page. */
 private cellEvent(e:Event){return this.ownEvent(e)&&!!this.opts.cellSelection&&!this.bindingPaused&&!this.editing&&!(e.target instanceof Element&&e.target.closest('input,button,textarea,select,a,[contenteditable]:not([contenteditable=false]),[role=combobox],.xv-resizer,.xv-row-resizer'))}
 private cellFromTarget(target:EventTarget|null):GridCell<T>|undefined{if(!(target instanceof Element))return;const td=target.closest<HTMLTableCellElement>('td[data-field]'),tr=td?.closest<HTMLTableRowElement>('tr[data-row-key]');if(!td||!tr||tr.parentElement!==this.body)return;return {id:JSON.parse(tr.dataset.rowKey!)[1],field:td.dataset.field as Path<T>}}
 private cellKey(cell:GridCell<T>){return JSON.stringify([typeof cell.id,cell.id,cell.field])}
 private scopedCellRows(){if(!this.currentBodyVerified()||this.snapshot.offline)throw Error('Cell selection requires a verified rendered window');const rows:T[]=[],ids=new Set<RowId>();for(const row of this.items()){const record=this.boundRecord(row),id=record&&this.dataSource.id(record);if(id===undefined||!record||row.dataset.xvPendingDelete||row.dataset.xvPinnedExtra||this.isVirtual&&!this.verifiedVirtualNode(row,Number(row.dataset.index),this.snapshot.query.group.length>0))continue;if(ids.has(id))throw Error('Duplicate row identity');ids.add(id);rows.push(record)}return rows}
 private cellRows(){if(this.bindingDeferred||this.bindingPaused)throw Error('Grid binding not active');if(this.destroyed)throw Error('Grid disposed');if(this.nativeScopedCells&&this.opts.cellSelection&&(this.isVirtual||this.snapshot.query.group.length))return this.scopedCellRows();if(!this.opts.cellSelection||this.isVirtual||this.snapshot.query.group.length||this.snapshot.loading||!this.snapshot.settled||this.snapshot.error)throw Error('Cell selection requires a settled flat data page');if(this.snapshot.data.some(r=>this.dataSource.id(r)===undefined))throw Error('Stable row IDs required for cell selection');const rows=this.orderedPage().filter(r=>this.dataSource.getDraft(this.dataSource.id(r)!)?.kind!=='delete');const ids=rows.map(r=>this.dataSource.id(r)!);if(new Set(ids).size!==ids.length)throw Error('Duplicate row identity');return rows}
 private cellElement(cell:GridCell<T>){const row=this.keyedItems().find(r=>r.dataset.rowKey===JSON.stringify([typeof cell.id,cell.id]));return row?[...row.cells].find(c=>c.dataset.field===cell.field):undefined}
 private currentTargetFromElement(target:HTMLTableCellElement):GridCurrentTarget<T>|undefined{
  if(target.tagName==='TH'&&target.classList.contains('xv-th')&&target.dataset.field&&target.parentElement?.parentElement===this.head)return {area:'head',field:target.dataset.field as Path<T>};
  if(target.tagName==='TD'&&target.dataset.field&&target.parentElement?.parentElement===this.body){const cell=this.cellFromTarget(target);if(cell)return {area:'body',cell}}
 }
 private navigationElement(target=this.navigationCurrent):HTMLTableCellElement|undefined{
  if(!target)return;
  if(target.area==='body')return this.cellElement(target.cell);
  return [...this.head.querySelectorAll<HTMLTableCellElement>('th.xv-th[data-field]')].find(th=>th.parentElement?.parentElement===this.head&&th.dataset.field===target.field)
 }
 private detachCurrentMarker(){
  const former=this.navigationCurrentNode;if(!former)return;this.navigationCurrentNode=undefined;
  const node=former.element;node.removeAttribute('data-xv-navigation-current');
  if(node.isConnected){const cell=this.cellFromTarget(node);if(this.opts.cellSelection&&cell)node.tabIndex=this.activeCell&&this.cellKey(this.activeCell)===this.cellKey(cell)?0:-1;else if(former.tabIndex===null)node.removeAttribute('tabindex');else node.setAttribute('tabindex',former.tabIndex)}
 }
 private clearCurrent(){this.detachCurrentMarker();this.navigationCurrent=undefined;this.restoreCurrentFocus=false;delete this.element.dataset.xvCurrentMode;if(this.opts.cellSelection&&this.activeCell){const active=this.cellElement(this.activeCell);if(active)active.tabIndex=0}}
 private paintCurrent(focus=false){
  const target=this.navigationElement();if(!target){this.clearCurrent();return}
  if(this.navigationCurrentNode?.element!==target){this.detachCurrentMarker();this.navigationCurrentNode={element:target,tabIndex:target.getAttribute('tabindex')}}
  this.element.dataset.xvCurrentMode='true';if(this.opts.cellSelection&&this.activeCell){const selected=this.cellElement(this.activeCell);if(selected&&selected!==target)selected.tabIndex=-1}target.setAttribute('data-xv-navigation-current','true');target.tabIndex=0;if(focus)target.focus({preventScroll:true})
 }
 private currentBodyVerified(){return this.activeRemoteGroupedVirtual()?this.groupWindow!.loaded&&!this.groupWindow!.error:this.activeRemoteVirtual()?this.window!.loaded&&!this.window!.error:this.snapshot.settled&&!this.snapshot.loading&&!this.snapshot.error}
 /** Native current keyboard navigation cell; does not change the data selection. */
 current():HTMLTableCellElement|undefined;
 current(cell:GridCell<T>|HTMLTableCellElement|null):HTMLTableCellElement|undefined;
 current(cell?:GridCell<T>|HTMLTableCellElement|null):HTMLTableCellElement|undefined{
  if(this.destroyed||this.bindingDeferred||this.bindingPaused){if(arguments.length)throw Error('Grid binding not active');return}
  if(arguments.length===0){if(this.navigationCurrent)return this.navigationCurrent.area==='head'||this.currentBodyVerified()?this.navigationElement():undefined;const focus=document.activeElement,actual=focus instanceof HTMLTableCellElement?this.currentTargetFromElement(focus):undefined;if(actual&&(actual.area==='head'||this.currentBodyVerified()))return focus as HTMLTableCellElement;return this.activeCell&&this.currentBodyVerified()?this.cellElement(this.activeCell):undefined}
  if(this.editing||this.mutationPending||this.editEventActive||this.queryEventActive)throw Error('Finish active Grid operation before setting current cell');this.cancelVirtualKeyIntent();
  if(cell===null){const prior=this.navigationElement();this.clearCurrent();if(document.activeElement===prior)prior?.blur();return}
  const node=cell instanceof HTMLTableCellElement?cell:cell&&stateId(cell.id)&&statePath(cell.field)?this.cellElement(cell):undefined,target=node&&this.currentTargetFromElement(node);
  if(!node||!target||!node.isConnected||target.area==='body'&&!this.currentBodyVerified())throw Error('Current cell must be rendered in this Grid');
  this.navigationCurrent=target;this.paintCurrent(true);node.scrollIntoView({block:'nearest',inline:'nearest'});return node
 }
 /** Cross-window keyboard intents target verified logical virtual rows.
  * The viewport retains focus while the bounded target window is unresolved. */
 private navigateVirtualKey(e:KeyboardEvent):boolean{
  if(!this.isVirtual||e.altKey||e.shiftKey||this.bindingPaused||this.bindingDeferred||this.editing||this.mutationPending||this.editEventActive||this.queryEventActive)return false;
  const state=this.virtualState(),grouped=this.snapshot.query.group.length>0;if(!state.active||state.error||!state.total||state.total*this.rowHeight>16_000_000||!this.currentBodyVerified())return false;
  const ctrl=e.ctrlKey||e.metaKey,key=e.key,boundary=ctrl&&(key==='Home'||key==='End'),vertical=key==='ArrowUp'||key==='ArrowDown'||key==='PageUp'||key==='PageDown';
  if(!boundary&&!vertical)return false;
  const pending=this.virtualKeyIntent,current=this.navigationCurrent,active=e.target,bodyRow=active instanceof Element?active.closest<HTMLTableRowElement>(grouped?'tr[data-row-key],tr.xv-group-row,tr.xv-group-footer':'tr[data-row-key]'):null;
  const marker=current&&active===this.navigationElement()?current:undefined;
  if(marker?.area==='head'&&!boundary)return false;
  if(bodyRow&&bodyRow.parentElement!==this.body)return false;
  if(!pending&&active!==this.scroll&&!marker&&!bodyRow)return false;
  if(pending&&active!==this.scroll)return false;
  const viewport=Math.min(state.total-1,Math.max(0,Math.floor(this.scroll.scrollTop/this.rowHeight))),rows=Math.max(1,Math.floor((this.scroll.clientHeight-this.head.getBoundingClientRect().height-this.foot.getBoundingClientRect().height)/this.rowHeight));
  let index=pending?.index??(bodyRow?Number(bodyRow.dataset.index):viewport),field=pending?.field??(marker?.area==='body'?marker.cell.field:marker?.area==='head'?marker.field:undefined);
  if(!Number.isSafeInteger(index)||index<0||index>=state.total)return false;
  if(bodyRow&&!pending&&!this.verifiedVirtualNode(bodyRow,index,grouped))return false;
  if(key==='ArrowUp'&&index===0&&marker?.area==='body'&&!pending)return false; // retain data-to-header navigation
  const columns=this.visible();
  if(boundary){index=key==='Home'?0:state.total-1;if(field!==undefined)field=key==='Home'?columns[0]?.field:columns.at(-1)?.field}
  else if(key==='PageUp'||key==='PageDown')index+=key==='PageDown'?rows:-rows;
  else if(bodyRow||pending)index+=key==='ArrowDown'?1:-1;
  index=clamp(index,0,state.total-1);
  if(field!==undefined&&!columns.some(c=>c.field===field))return false;
  e.preventDefault();this.cancelScrollIntent(false);this.cancelVirtualKeyIntent();
  const intent:VirtualKeyIntent<T>={grouped,index,field,total:state.total,source:this.dataSource,sourceEpoch:this.sourceEpoch,bindingEpoch:this.bindingEpoch,generation:state.grouped?this.groupWindow?.generation:this.window?.generation,expectedY:this.scroll.scrollTop};
  this.clearCurrent();this.virtualKeyIntent=intent;this.scroll.dataset.xvKeyboardPending='true';this.scroll.setAttribute('aria-busy','true');this.scroll.focus({preventScroll:true});
  intent.timer=setTimeout(()=>{if(this.virtualKeyIntent!==intent)return;this.cancelVirtualKeyIntent();if(!this.destroyed)this.status.textContent='Không thể chuyển đến dòng yêu cầu; thử lại hoặc lọc dữ liệu.'},15000);
  if(!this.finishVirtualKeyNavigation()){this.pendingIndex=index;this.schedule()}
  return true
 }
 private cancelVirtualKeyIntent(){
  const intent=this.virtualKeyIntent;if(!intent)return;this.virtualKeyIntent=undefined;clearTimeout(intent.timer);
  if(this.pendingIndex===intent.index)this.pendingIndex=null;
  delete this.scroll.dataset.xvKeyboardPending;this.scroll.removeAttribute('aria-busy')
 }
 private finishVirtualKeyNavigation():boolean{
  const intent=this.virtualKeyIntent;if(!intent)return true;
  const state=this.virtualState();
  if(this.destroyed||this.bindingPaused||this.bindingDeferred||this.editing||(this.snapshot.query.group.length>0)!==intent.grouped||this.dataSource!==intent.source||this.sourceEpoch!==intent.sourceEpoch||this.bindingEpoch!==intent.bindingEpoch||(state.grouped?this.groupWindow?.generation:this.window?.generation)!==intent.generation||state.error||state.total!==intent.total||document.activeElement!==this.scroll||intent.field!==undefined&&!this.visible().some(c=>c.field===intent.field)){this.cancelVirtualKeyIntent();return true}
  const row=[...this.body.rows].find(r=>Number(r.dataset.index)===intent.index&&!r.classList.contains('xv-placeholder'));
  if(!row||!this.verifiedVirtualNode(row,intent.index,intent.grouped))return false;
  const entry=state.grouped?this.groupWindow?.get(intent.index):undefined,local=!this.dataSource.remote?this.localLines[intent.index]:undefined;
  const logical=entry??local;
  if(intent.grouped&&logical&&(logical.kind==='group'||logical.kind==='footer')){
   const node=logical.kind==='group'?row.querySelector<HTMLElement>('.xv-group-toggle'):row;if(!node)return false;
   this.cancelVirtualKeyIntent();this.focusIndex=intent.index;this.navigationKey=undefined;this.clearCurrent();this.revealVirtualRow(row);node.focus({preventScroll:true});return true;
  }
  const bound=this.boundRecord(row);if(!bound)return false;
  const record=entry?.kind==='record'?entry.data:this.activeRemoteVirtual()?this.window?.get(intent.index):local?.kind==='row'?local.row:undefined;
  const id=record?intent.source.id(record):undefined;
  try{
   if(!record||id===undefined||intent.source.id(bound)!==id||fingerprint(record)!==fingerprint(bound)||this.keyedItems().filter(r=>r.dataset.rowKey===row.dataset.rowKey).length!==1||this.activeRemoteVirtual()&&this.window!.indexOf(id)!==intent.index||state.grouped&&this.groupWindow!.indexOf(id)!==intent.index)throw Error('Virtual keyboard target not uniquely verified');
   const cell=intent.field!==undefined?[...row.cells].find(td=>td.dataset.field===intent.field):undefined;if(intent.field!==undefined&&!cell)throw Error('Virtual keyboard column unavailable');
   const node=cell??row;this.cancelVirtualKeyIntent();this.focusIndex=intent.index;
   const frame=this.scroll.getBoundingClientRect();this.revealVirtualRow(row);
   if(cell){const box=cell.getBoundingClientRect();if(box.left<frame.left)this.scroll.scrollLeft+=box.left-frame.left;else if(box.right>frame.right)this.scroll.scrollLeft+=box.right-frame.right;this.navigationCurrent={area:'body',cell:{id,field:intent.field!}};this.paintCurrent(true)}
   this.focusNavigation(node,'keyboard');return true
  }catch(error){this.cancelVirtualKeyIntent();if(!this.destroyed)this.report(error);return true}
 }
 private revealVirtualRow(row:HTMLTableRowElement){const frame=this.scroll.getBoundingClientRect(),rect=row.getBoundingClientRect(),top=frame.top+this.head.getBoundingClientRect().height,bottom=frame.bottom-this.foot.getBoundingClientRect().height;if(rect.top<top)this.scroll.scrollTop+=rect.top-top;else if(rect.bottom>bottom)this.scroll.scrollTop+=rect.bottom-bottom}
 private verifiedVirtualNode(row:HTMLTableRowElement,index:number,grouped:boolean):boolean{
  if(row.parentElement!==this.body||Number(row.dataset.index)!==index)return false;
  const remote=this.activeRemoteGroupedVirtual()?this.groupWindow?.get(index):undefined,local=!this.dataSource.remote?this.localLines[index]:undefined;
  if(grouped&&remote&&(remote.kind==='group'||remote.kind==='footer'))return row.dataset.groupPath===groupPathKey(remote.path)&&row.classList.contains(remote.kind==='group'?'xv-group-row':'xv-group-footer')&&(remote.kind!=='group'||row.querySelector('.xv-group-toggle')?.getAttribute('aria-expanded')===String(this.groupWindow!.isExpanded(remote.path)));
  if(grouped&&local?.kind==='group')return row.dataset.groupPath===local.key&&row.classList.contains('xv-group-row')&&row.querySelector('.xv-group-toggle')?.getAttribute('aria-expanded')===String(!this.collapsed.has(local.key));
  const bound=this.boundRecord(row),record=remote?.kind==='record'?remote.data:this.activeRemoteVirtual()?this.window?.get(index):local?.kind==='row'?local.row:undefined;
  return !!bound&&!!record&&this.dataSource.id(record)!==undefined&&this.dataSource.id(bound)===this.dataSource.id(record)&&fingerprint(bound)===fingerprint(record)
 }
 /** Move along measured card tracks rather than treating each record as one visual row. */
 private stackedArrow(i:number,j:number,rows:number,cols:number,key:string,header:boolean):[number,number]{
  const tracks=Math.max(1,Math.min(cols,Number(this.element.dataset.xvStackedCols)||1)),line=Math.floor(j/tracks),last=Math.floor((cols-1)/tracks),slot=j%tracks;
  if(key==='ArrowLeft'||key==='ArrowRight'){
   const rtl=getComputedStyle(this.table).direction==='rtl',step=(key==='ArrowRight'?1:-1)*(rtl?-1:1);
   return [i,clamp(j+step,line*tracks,Math.min(cols-1,(line+1)*tracks-1))];
  }
  if(key==='ArrowDown'){
   if(i<0)return rows?[0,Math.min(slot,cols-1)]:[i,j];
   if(line<last)return [i,Math.min(cols-1,j+tracks)];
   return i<rows-1?[i+1,slot]:[i,j];
  }
  if(line>0)return [i,j-tracks];
  if(i>0||i===0&&header)return [i-1,Math.min(cols-1,last*tracks+slot)];
  return [i,j];
 }
 private navigateCurrent(e:KeyboardEvent):boolean{
  if(!this.navigationCurrent)return false;
  const active=this.navigationElement();if(!active||e.target!==active)return false;if(this.navigationCurrent.area==='body'&&!this.currentBodyVerified()){e.preventDefault();return true}
  const rows=this.keyedItems(),cols=this.visible(),target=this.navigationCurrent,field=target.area==='head'?target.field:target.cell.field;let i=target.area==='head'?-1:rows.findIndex(r=>r.dataset.rowKey===JSON.stringify([typeof target.cell.id,target.cell.id])),j=cols.findIndex(c=>c.field===field);
  if(j<0)return false;
  if(e.key===' '&&target.area==='body'){e.preventDefault();if(this.opts.cellSelection)this.pickCell(target.cell,e.shiftKey,e.ctrlKey||e.metaKey,'keyboard');else if(this.opts.selectable&&!this.checkboxOnly)this.selectRow(target.cell.id,e.ctrlKey||e.metaKey,'keyboard');this.paintCurrent(true);return true}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return false;
  if(this.dataLayoutMode==='stacked'&&e.key.startsWith('Arrow'))[i,j]=this.stackedArrow(i,j,rows.length,cols.length,e.key,true);else if(e.key==='ArrowUp')i=Math.max(-1,i-1);else if(e.key==='ArrowDown')i=Math.min(rows.length-1,i+1);else if(e.key==='ArrowLeft')j=Math.max(0,j-1);else if(e.key==='ArrowRight')j=Math.min(cols.length-1,j+1);else if(e.key==='Home'){j=0;if(e.ctrlKey||e.metaKey)i=-1}else if(e.key==='End'){j=cols.length-1;if(e.ctrlKey||e.metaKey)i=rows.length-1}
  const next:GridCurrentTarget<T>=i<0?{area:'head',field:cols[j].field}:{area:'body',cell:{id:JSON.parse(rows[i].dataset.rowKey!)[1],field:cols[j].field}};const node=this.navigationElement(next);if(!node)return false;
  e.preventDefault();this.navigationCurrent=next;this.paintCurrent(true);if(next.area==='body')this.focusNavigation(node,'keyboard');node.scrollIntoView({block:'nearest',inline:'nearest'});return true
 }
 private paintCells(){this.body.querySelectorAll(':scope > tr[data-row-key] > td > .xv-fill-handle').forEach(n=>n.remove());for(const tr of this.keyedItems())for(const td of tr.cells){if(td.dataset.field===undefined)continue;const id=JSON.parse(tr.dataset.rowKey!)[1] as RowId;const key=this.cellKey({id,field:td.dataset.field as Path<T>});const active=!!this.activeCell&&key===this.cellKey(this.activeCell);td.toggleAttribute('data-xv-cell-current',active);td.toggleAttribute('data-xv-cell-selected',this.selectedCells.has(key));td.setAttribute('aria-selected',String(this.selectedCells.has(key)));td.tabIndex=active?0:-1}if(this.navigationCurrent)this.paintCurrent();this.renderFillHandle();this.paintSelectionBar();this.syncToolbarRecordTools()}
 private pruneCells(){let rows:readonly T[];try{rows=this.cellRows()}catch{this.clearCells();return}const ids=new Set(rows.map(r=>this.dataSource.id(r))),fields=new Set(this.visible().map(c=>c.field));const valid=(c:GridCell<T>)=>ids.has(c.id)&&fields.has(c.field);let changed=false;for(const [k,c] of this.selectedCells)if(!valid(c)){this.selectedCells.delete(k);changed=true}if(this.activeCell&&!valid(this.activeCell))this.activeCell=undefined;if(this.cellAnchor&&!valid(this.cellAnchor))this.cellAnchor=undefined;if(changed)this.opts.onCellSelectionChange?.(this.getSelectedCells())}
 private clearCells(){this.cancelFill();const changed=this.selectedCells.size>0;this.selectedCells.clear();this.cellAnchor=undefined;this.activeCell=undefined;if(changed)this.opts.onCellSelectionChange?.([]);if(this.opts.cellSelection)this.paintCells()}
 private rectangle(start:GridCell<T>,end:GridCell<T>):GridCell<T>[]{const ids=this.cellRows().map(r=>this.dataSource.id(r)!),cols=this.visible().map(c=>c.field);let a=ids.indexOf(start.id),b=ids.indexOf(end.id),x=cols.indexOf(start.field),y=cols.indexOf(end.field);if(Math.min(a,b,x,y)<0)throw Error('Cell outside the current page');if((Math.abs(a-b)+1)*(Math.abs(x-y)+1)>10000)throw Error('Selection exceeds 10,000 cells');const result:GridCell<T>[]=[];for(let i=Math.min(a,b);i<=Math.max(a,b);i++)for(let j=Math.min(x,y);j<=Math.max(x,y);j++)result.push({id:ids[i],field:cols[j]});return result}
 private gestureRectangle(start:GridCell<T>,end:GridCell<T>){const cells=this.rectangle(start,end);if(!this.ignoreOverlappedCells)return cells;const byKey=new Map<string,HTMLTableCellElement>(),rects=new WeakMap<Element,DOMRect>(),measure=(node:Element)=>{let rect=rects.get(node);if(!rect){rect=node.getBoundingClientRect();rects.set(node,rect)}return rect};for(const row of this.keyedItems()){const bound=this.boundRows.get(row);if(bound?.id===undefined)continue;for(const td of row.cells)if(td.dataset.field!==undefined)byKey.set(this.cellKey({id:bound.id,field:td.dataset.field as Path<T>}),td)}const pinned=[...this.body.querySelectorAll(':scope > tr[data-xv-row-pin] > td[data-field]')];return cells.filter(cell=>{const node=byKey.get(this.cellKey(cell));return !!node&&this.cellExposed(node,measure,pinned)})}
 private cellExposed(td:HTMLTableCellElement,measure:(node:Element)=>DOMRect,pinned:Element[]){
  if(!td.isConnected)return false;const rect=measure(td),scroll=measure(this.scroll),head=measure(this.head),foot=measure(this.foot),left=Math.max(rect.left,scroll.left+this.scroll.clientLeft,0),right=Math.min(rect.right,scroll.left+this.scroll.clientLeft+this.scroll.clientWidth,innerWidth),top=Math.max(rect.top,scroll.top+this.scroll.clientTop,head.bottom,0),bottom=Math.min(rect.bottom,scroll.top+this.scroll.clientTop+this.scroll.clientHeight,foot.height?foot.top:Infinity,innerHeight);if(right-left<=0||bottom-top<=0)return false;
  // Test one point in every geometric region where a sibling/pinned cell
  // could change the browser's actual hit order; never treat an offscreen or
  // fully covered data cell as exposed just because its logical index exists.
  const xs=new Set([left,right]),ys=new Set([top,bottom]),siblings=[...td.parentElement!.children,...pinned];
  for(const node of siblings){if(node===td||!(node instanceof HTMLTableCellElement)||node.dataset.field===undefined)continue;const r=measure(node);if(r.right<=left||r.left>=right||r.bottom<=top||r.top>=bottom)continue;xs.add(Math.max(left,r.left));xs.add(Math.min(right,r.right));ys.add(Math.max(top,r.top));ys.add(Math.min(bottom,r.bottom))}
  const x=[...xs].sort((a,b)=>a-b),y=[...ys].sort((a,b)=>a-b);for(let i=1;i<x.length;i++)for(let j=1;j<y.length;j++){if(x[i]-x[i-1]<0.01||y[j]-y[j-1]<0.01)continue;const hits=document.elementsFromPoint((x[i]+x[i-1])/2,(y[j]+y[j-1])/2);const exposed=hits.map(n=>n.closest<HTMLTableCellElement>('td[data-field]')).find(n=>n&&n.closest('.xv-grid')===this.element&&n.parentElement?.parentElement===this.body);if(exposed===td)return true}return false
 }
 getSelectedCells():GridCell<T>[]{return [...this.selectedCells.values()].map(c=>({...c}))}
 selectCells(ranges:readonly GridCellRange<T>[],append=false):void{this.selectCellsCore(ranges,append)}
 private selectCellsCore(ranges:readonly GridCellRange<T>[],append=false,source?:GridInteractionSource):boolean{if(this.initialRestorePending||this.bindingPaused||this.editEventActive)return false;if(this.destroyed)throw Error('Grid disposed');if(!this.opts.cellSelection)throw Error('Cell selection disabled');const scoped=this.nativeScopedCells&&(this.isVirtual||this.snapshot.query.group.length>0);if(scoped&&!this.rowSelectionReady())throw Error('Cell selection window not ready');const next=append?new Map(this.selectedCells):new Map<string,GridCell<T>>();for(const range of ranges)for(const c of source==='drag'?this.gestureRectangle(range.start,range.end):this.rectangle(range.start,range.end)){next.set(this.cellKey(c),c);if(next.size>10000)throw Error('Selection exceeds 10,000 cells')}if(this.opts.cellSelection==='single'&&next.size>1)throw Error('Only one cell may be selected');const target=ranges.at(-1)?.end;return this.commitCellSelection(next,target??(append?this.activeCell:undefined),ranges.at(-1)?.start??(append?this.cellAnchor:undefined),source,target)}
 private commitCellSelection(next:Map<string,GridCell<T>>,active:GridCell<T>|undefined,anchor:GridCell<T>|undefined,source?:GridInteractionSource,target?:GridCell<T>){const scoped=this.nativeScopedCells&&(this.isVirtual||this.snapshot.query.group.length>0),nodes=scoped?[...next.values()].map(c=>this.cellElement(c)):[],previous=this.getSelectedCells(),selection=[...next.values()].map(c=>({...c})),epoch=this.cellEpoch,changed=fingerprint(previous)!==fingerprint(selection);if(source&&target&&changed&&(!this.editIntent(this.opts.onChanging,{kind:'cell' as const,previous:previous.map(c=>({...c})),selection:selection.map(c=>({...c})),source,target:{...target}})||epoch!==this.cellEpoch))return false;if(scoped&&(!this.rowSelectionReady()||selection.some((c,i)=>!nodes[i]||nodes[i]!==this.cellElement(c))))return false;this.cancelFill();this.selectedCells=next;this.activeCell=active;this.cellAnchor=anchor;this.activeCell=this.activeCell&&{...this.activeCell};this.cellAnchor=this.cellAnchor&&{...this.cellAnchor};this.syncToolbarRecordTools();this.paintCells();if(changed&&source&&target&&this.opts.onChange)this.editNotice(this.opts.onChange,{kind:'cell',previous,selection,source,target:{...target},sender:this,elements:this.select() as HTMLTableCellElement[],...this.selectionChangeAggregates()});if(!this.destroyed)this.opts.onCellSelectionChange?.(this.getSelectedCells());return true}
 private toggleTouchCell(cell:GridCell<T>,node:HTMLTableCellElement){if(this.cellElement(cell)!==node||!this.rowSelectionReady())return false;this.rectangle(cell,cell);const next=new Map(this.selectedCells),key=this.cellKey(cell);if(next.has(key))next.delete(key);else{if(next.size>=10000)throw Error('Selection exceeds 10,000 cells');next.set(key,cell)}return this.commitCellSelection(next,cell,cell,'pointer',cell)}
 currentCell():GridCell<T>|undefined{return this.activeCell&&{...this.activeCell}}
 cellIndex(cell:GridCell<T>):number{this.rectangle(cell,cell);return this.visible().findIndex(c=>c.field===cell.field)}
 private pickCell(cell:GridCell<T>,extend=false,append=false,source:GridInteractionSource='pointer'){const multi=this.opts.cellSelection==='multiple';return this.selectCellsCore([{start:multi&&extend&&this.cellAnchor?this.cellAnchor:cell,end:cell}],multi&&append&&!extend,source)}
 private navigateCell(e:KeyboardEvent){if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;try{const rows=this.cellRows(),cols=this.visible();if(!rows.length)return;const active=this.cellFromTarget(e.target)??this.activeCell;let i=rows.findIndex(r=>this.dataSource.id(r)===active?.id),j=cols.findIndex(c=>c.field===active?.field);if(i<0||j<0){i=0;j=0}else if(this.dataLayoutMode==='stacked'){[i,j]=this.stackedArrow(i,j,rows.length,cols.length,e.key,false)}else{i=clamp(i+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0),0,rows.length-1);j=clamp(j+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),0,cols.length-1)}e.preventDefault();const c={id:this.dataSource.id(rows[i])!,field:cols[j].field};if(!this.pickCell(c,e.shiftKey,false,'keyboard'))return;const td=this.cellElement(c);if(td){this.focusNavigation(td,'keyboard');td.scrollIntoView({block:'nearest',inline:'nearest'})}}catch(error){this.report(error)}}
 private selectedRectangle(){const cells=this.getSelectedCells();if(!cells.length)throw Error('Select cells first');const ids=this.cellRows().map(r=>this.dataSource.id(r)!),cols=this.visible().map(c=>c.field);const i=cells.map(c=>ids.indexOf(c.id)),j=cells.map(c=>cols.indexOf(c.field));if(Math.min(...i,...j)<0)throw Error('Selection outside current page');const start={id:ids[Math.min(...i)],field:cols[Math.min(...j)]},end={id:ids[Math.max(...i)],field:cols[Math.max(...j)]};const rect=this.rectangle(start,end);if(rect.length!==cells.length)throw Error('Clipboard requires one contiguous rectangle');return {ids:ids.slice(Math.min(...i),Math.max(...i)+1),fields:cols.slice(Math.min(...j),Math.max(...j)+1)}}
 getSelectedCellData():{cell:GridCell<T>;value:unknown}[]{const rows=new Map(this.cellRows().map(r=>[this.dataSource.id(r)!,r]));return this.getSelectedCells().map(cell=>{const row=this.dataSource.getDraft(cell.id)?.row??rows.get(cell.id);if(!row)throw Error('Selected row no longer available');return {cell,value:structuredClone(getField(row,cell.field))}})}
 /** Selected values mapped from currently bound record rows; hidden/unselected fields never copied. */
 private mappedSelection():GridMappedSelection<T>[]{
  if(this.destroyed||this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending)throw Error('Selection data unavailable');
  const nodes=this.select(),records=new Map<RowId,GridMappedSelection<T>>(),visible=this.visible().map(c=>c.field);if(nodes.length*(this.opts.cellSelection?1:visible.length)>10000)throw Error('Selection exceeds 10,000 values');for(const node of nodes){const tr=node instanceof HTMLTableRowElement?node:node.parentElement as HTMLTableRowElement,row=this.boundRecord(tr);if(!row)continue;const id=this.dataSource.id(row)!;let entry=records.get(id);if(!entry){entry={id,values:Object.create(null)};records.set(id,entry)}const fields=node instanceof HTMLTableRowElement?visible:[node.dataset.field as Path<T>];for(const field of fields)entry.values[field]=structuredClone(getField(row,field))}
  return [...records.values()]
 }
 selectionText(includeHeaders=false,sparse=false):string{
  if(this.copyDelimiter===null)throw Error('Copy disabled');if(typeof includeHeaders!=='boolean'||typeof sparse!=='boolean')throw Error('Invalid clipboard options');
  if(this.opts.cellSelection&&!sparse)this.selectedRectangle();
  const records=this.mappedSelection();if(!records.length)throw Error('Select data first');
  const fields=this.visible().filter(c=>records.some(r=>Object.hasOwn(r.values,c.field)));const count=(records.length+(includeHeaders?1:0))*fields.length;if(count>10000||fields.length>200)throw Error('Clipboard exceeds 10,000 cells');
  const render=(values:unknown[])=>values.map(value=>spreadsheetCell(value,this.copyDelimiter!)).join(this.copyDelimiter!);const lines=records.map(r=>render(fields.map(c=>r.values[c.field])));if(includeHeaders)lines.unshift(render(fields.map(c=>c.title)));const text=lines.join('\r\n');if(text.length>1_000_000)throw Error('Clipboard exceeds 1 MB');return text
 }
 async copySelectionToClipboard(includeHeaders=false):Promise<void>{const text=this.selectionText(includeHeaders,true);if(!navigator.clipboard?.writeText)throw Error('Clipboard API unavailable; use Ctrl+C');await navigator.clipboard.writeText(text)}
 private writeGuard(action:string){if(this.isVirtual||this.snapshot.query.group.length)throw Error(action+' requires a flat nonvirtual page');if(this.destroyed||!this.editEnabled()||this.editing||this.mutationPending||!this.canStageRemote())throw Error(action+' disabled or editor busy');if(this.dataSource.remote&&!this.dataSource.remoteBatchEnabled)throw Error('Remote '+action.toLowerCase()+' requires atomic batch provider')}
 private parseCell(c:Column<T>,raw:string):unknown{let value:unknown=raw;if(!raw.trim()&&c.required)throw Error('Required: '+c.title);if(c.items){const matches=c.items.filter(item=>String(item.value)===raw);if(raw===''&&!c.required)value=null;else if(matches.length===1)value=matches[0].value;else throw Error('Invalid choice: '+c.title)}else if(c.type==='number'){value=raw===''?null:/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)?parseNumber(raw.replace(/^([+-]?)\./,'$10.'),'en-US'):null;if(raw!==''&&value===null)throw Error('Invalid number: '+c.title)}else if(c.type==='boolean'){if(raw==='')value=null;else if(/^(true|false)$/i.test(raw))value=raw.toLowerCase()==='true';else throw Error('Invalid boolean: '+c.title)}else if(c.type==='date'||c.type==='datetime'){value=raw===''?null:parseDate(raw,'dd/MM/yyyy',c.type==='datetime');if(raw!==''&&value===null&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(raw)){const d=new Date(raw);if(Number.isFinite(d.getTime())&&d.toISOString()===raw)value=d}if(raw!==''&&value===null)throw Error('Invalid date: '+c.title)}return value}
 private validateCell(c:Column<T>,value:unknown){const idField=String(this.dataSource.idField);if(c.editable===false||c.field===idField||String(c.field).startsWith(idField+'.')||idField.startsWith(c.field+'.'))throw Error('Read-only field: '+c.title);if(value==null||value===''){if(c.required)throw Error('Required: '+c.title);if(value==null)return}if(c.required&&typeof value==='string'&&!value.trim())throw Error('Required: '+c.title);if(c.items){if(!c.items.some(item=>Object.is(item.value,value)))throw Error('Invalid choice: '+c.title);return}if(c.type==='number'&&(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>Number.MAX_SAFE_INTEGER))throw Error('Invalid number: '+c.title);if(c.type==='boolean'&&typeof value!=='boolean')throw Error('Invalid boolean: '+c.title);if((c.type==='date'||c.type==='datetime')&&(!(value instanceof Date)||!Number.isFinite(value.getTime())))throw Error('Invalid date: '+c.title);if(c.type==='string'&&typeof value!=='string')throw Error('Invalid text: '+c.title)}
 private async writeCells(writes:readonly {cell:GridCell<T>;value:unknown}[],action:'Paste'|'Fill'):Promise<DataSnapshot<T>>{this.writeGuard(action);if(!this.remoteWrite('update'))throw Error('Update operation unavailable');if(writes.length>10000)throw Error('Too many cells');const rows=new Map(this.cellRows().map(r=>[this.dataSource.id(r)!,r]));const cols=new Map(this.visible().map(c=>[c.field,c]));const patches=new Map<RowId,{row:T;fields:Set<string>}>();const seen=new Set<string>();for(const {cell,value} of writes){const committed=rows.get(cell.id),c=cols.get(cell.field);if(!committed||!c||seen.has(this.cellKey(cell)))throw Error('Invalid or duplicate target cell');seen.add(this.cellKey(cell));this.validateCell(c,value);let p=patches.get(cell.id);if(!p){p={row:structuredClone(this.dataSource.getDraft(cell.id)?.row??committed),fields:new Set()};patches.set(cell.id,p)}setField(p.row,c.field,structuredClone(value));p.fields.add(String(c.field).split('.')[0])}const operations=[...patches].map(([id,p])=>{const errors=this.editOptions().validate?.(p.row);if(errors&&Object.keys(errors).length)throw Error(Object.values(errors).join('; '));const patch=Object.create(null) as Record<string,unknown>;for(const root of p.fields)patch[root]=getField(p.row,root as Path<T>);return {kind:'update' as const,id,patch:patch as Partial<T>}});if(action==='Paste')this.pasteIntent(writes.map(w=>({...w.cell})));const source=this.dataSource,result=await source.applyBatch(operations);if(action==='Paste')this.pasteNotice(source,'replace',[...patches.values()].map(p=>p.row),writes.map(w=>w.cell));return result}
 getPasteMode():GridPasteMode{return this.pasteMode}
 setPasteMode(mode:GridPasteMode):void{if(!this.opts.allowPaste||this.destroyed||this.editing||this.pasteActive)throw Error('Paste unavailable');if(mode!=='replace'&&mode!=='insert')throw Error('Invalid paste mode');if(mode==='insert'&&!this.opts.pasteCreate&&!this.editOptions().create)throw Error('Insert paste requires a row factory');this.pasteMode=mode;this.syncPasteToolbarMode();for(const b of this.toolbar.querySelectorAll<HTMLButtonElement>('[data-xv-paste-mode]'))b.setAttribute('aria-pressed',String(b.dataset.xvPasteMode===mode))}
 private pasteIntent(cells:GridCell<T>[]){if(this.opts.onPaste){const epoch=this.cellEpoch;if(this.opts.onPaste(cells.map(c=>({...c})))===false)throw Error('Paste canceled');if(epoch!==this.cellEpoch)throw Error('Data changed during paste');this.writeGuard('Paste')}}
 private pasteNotice(source:DataSource<T>,type:GridPasteMode,rows:T[],cells:GridCell<T>[]){if(this.destroyed||source!==this.dataSource)return;const items=rows.map(row=>{const id=source.id(row)!;return structuredClone(source.getDraft(id)?.row??source.get(id)??row)});this.editNotice(this.opts.onPasted,{type,items,cells:cells.map(c=>({...c})),phase:source.hasChanges()?'staged':'committed'})}
 async pasteSelection(text:string,options:GridPasteOptions<T>={}):Promise<DataSnapshot<T>>{
  if(!this.opts.allowPaste||this.pasteActive)throw Error('Paste disabled or already in progress');if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>k!=='mode'&&k!=='startField'))throw Error('Invalid paste options');
  const mode=options.mode??this.pasteMode;if(mode!=='replace'&&mode!=='insert')throw Error('Invalid paste mode');if(mode==='replace'&&options.startField!==undefined)throw Error('startField applies only to insert paste');this.writeGuard('Paste');this.pasteActive=true;this.syncPasteToolbarMode();
  try{const rows=this.cellRows(),cols=this.visible(),values=parseTsv(text),active=this.activeCell;
   if(mode==='replace'){
    if(!active)throw Error('Select target cell first');const selected=this.getSelectedCells();
    if(values.length===1&&values[0].length===1&&selected.length>1)return await this.writeCells(selected.map(cell=>({cell,value:this.parseCell(cols.find(c=>c.field===cell.field)!,values[0][0])})),'Paste');
    const anchor=selected.length>1?(()=>{const {ids,fields}=this.selectedRectangle();return {id:ids[0],field:fields[0]}})():active,i=rows.findIndex(r=>this.dataSource.id(r)===anchor.id),j=cols.findIndex(c=>c.field===anchor.field);
    if(i<0||j<0||i+values.length>rows.length||j+values[0].length>cols.length)throw Error('Paste extends beyond current page');
    return await this.writeCells(values.flatMap((line,k)=>line.map((raw,l)=>{const c=cols[j+l];return {cell:{id:this.dataSource.id(rows[i+k])!,field:c.field},value:this.parseCell(c,raw)}})),'Paste')
   }
   if(!this.opts.pasteCreate&&!this.editOptions().create)throw Error('Insert paste requires a row factory');if(!this.remoteWrite('create'))throw Error('Remote create unavailable');
   const field=options.startField??active?.field??cols.find(c=>c.field!==this.dataSource.idField&&c.editable!==false)?.field,j=cols.findIndex(c=>c.field===field);if(j<0||j+values[0].length>cols.length)throw Error('Paste extends beyond available columns');
   const target=cols.slice(j,j+values[0].length),source=this.dataSource,epoch=this.cellEpoch,created:T[]=[],cells:GridCell<T>[]=[],ids=new Set<RowId>();
   // Parse every value before invoking a caller-owned identity/default factory.
   const parsed=values.map(line=>line.map((raw,l)=>{const c=target[l],value=this.parseCell(c,raw);this.validateCell(c,value);return value}));
   for(let index=0;index<values.length;index++){const defaults=this.opts.pasteCreate?this.opts.pasteCreate({index,fields:target.map(c=>c.field),values:[...values[index]]}):this.editOptions().create!();if(!defaults||typeof defaults!=='object'||Array.isArray(defaults)||typeof (defaults as PromiseLike<unknown>).then==='function')throw Error('Paste row factory must return a synchronous record');if(epoch!==this.cellEpoch||source!==this.dataSource)throw Error('Data changed during paste');const row=structuredClone(defaults),id=source.id(row);if(id===undefined||typeof id==='number'&&!Number.isFinite(id)||ids.has(id)||source.get(id)||source.getDraft(id))throw Error('Duplicate or missing paste row identity');ids.add(id);
    for(let l=0;l<target.length;l++){const c=target[l];setField(row,c.field,structuredClone(parsed[index][l]));cells.push({id,field:c.field})}
    for(const c of this.columnModel){const value=getField(row,c.field);if(c.required&&(value==null||typeof value==='string'&&!value.trim()))throw Error('Required: '+c.title);if(c.editable!==false&&c.field!==source.idField&&value!==undefined)this.validateCell(c,value)}
    const errors=this.editOptions().validate?.(row);if(errors&&Object.keys(errors).length)throw Error(Object.values(errors).join('; '));created.push(row)
   }
   if(epoch!==this.cellEpoch||source!==this.dataSource)throw Error('Data changed during paste');this.pasteIntent(cells);this.writeGuard('Paste');const result=await source.applyBatch(created.map(row=>({kind:'create' as const,row})));this.pasteNotice(source,'insert',created,cells);return result
  }finally{this.pasteActive=false;this.syncPasteToolbarMode()}
 }
 private fillPlan(end:GridCell<T>,direction:'down'|'right'){if(!this.opts.allowFill)throw Error('Fill disabled');this.writeGuard('Fill');const {ids,fields}=this.selectedRectangle(),allIds=this.cellRows().map(r=>this.dataSource.id(r)!),allFields=this.visible().map(c=>c.field),i=allIds.indexOf(end.id),j=allFields.indexOf(end.field),bottom=allIds.indexOf(ids.at(-1)!),right=allFields.indexOf(fields.at(-1)!);if(i<0||j<0||!['down','right'].includes(direction))throw Error('Invalid fill target');const targetIds=direction==='down'?allIds.slice(bottom+1,i+1):ids,targetFields=direction==='right'?allFields.slice(right+1,j+1):fields;if((direction==='down'&&(i<=bottom||!fields.includes(end.field)))||(direction==='right'&&(j<=right||!ids.includes(end.id))))throw Error('Fill must extend down or right along one axis');if(targetIds.length*targetFields.length>10000)throw Error('Fill exceeds 10,000 cells');const data=new Map(this.getSelectedCellData().map(d=>[this.cellKey(d.cell),d.value]));const visible=new Map(this.visible().map(c=>[c.field,c]));return targetIds.flatMap((id,r)=>targetFields.map((field,c)=>{const value=data.get(this.cellKey({id:ids[r%ids.length],field:fields[c%fields.length]}));this.validateCell(visible.get(field)!,value);return {cell:{id,field},value}}))}
 /** Repeat typed values from a contiguous selection down or right, without clipboard string conversion. */
 async fillSelectionTo(end:GridCell<T>,direction:'down'|'right'):Promise<DataSnapshot<T>>{const writes=this.fillPlan(end,direction);const result=await this.writeCells(writes,'Fill');return result}
 private cancelFill(){this.fillDrag=undefined;for(const node of this.body?.querySelectorAll(':scope > tr[data-row-key] > td[data-xv-fill-preview]')??[])node.removeAttribute('data-xv-fill-preview')}
 private renderFillHandle(){if(this.isVirtual||this.snapshot.query.group.length||!this.opts.allowFill||!this.editEnabled()||!this.remoteWrite('update')||this.editing||!this.canStageRemote()||this.dataSource.remote&&!this.dataSource.remoteBatchEnabled)return;try{const {ids,fields}=this.selectedRectangle();const td=this.cellElement({id:ids.at(-1)!,field:fields.at(-1)!});if(!td)return;const h=el('span','xv-fill-handle');h.title='Kéo để lặp dữ liệu xuống hoặc sang phải';h.setAttribute('aria-hidden','true');td.append(h);h.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();this.fillDrag={pointer:e.pointerId,epoch:this.cellEpoch};this.suppressCellClick=true})}catch{}}
 private previewFill(e:PointerEvent){const drag=this.fillDrag;if(!drag||drag.epoch!==this.cellEpoch)return;const end=this.cellFromTarget(document.elementFromPoint(e.clientX,e.clientY));if(end&&drag.end&&this.cellKey(end)===this.cellKey(drag.end))return;for(const node of this.body.querySelectorAll(':scope > tr[data-row-key] > td[data-xv-fill-preview]'))node.removeAttribute('data-xv-fill-preview');drag.end=undefined;drag.direction=undefined;try{if(!end)return;const {ids,fields}=this.selectedRectangle();const direction=fields.includes(end.field)&&!ids.includes(end.id)?'down':ids.includes(end.id)&&!fields.includes(end.field)?'right':undefined;if(!direction)return;const writes=this.fillPlan(end,direction),keys=new Set(writes.map(w=>this.cellKey(w.cell)));for(const tr of this.keyedItems()){const id=JSON.parse(tr.dataset.rowKey!)[1] as RowId;for(const td of tr.cells)if(td.dataset.field&&keys.has(this.cellKey({id,field:td.dataset.field as Path<T>})))td.setAttribute('data-xv-fill-preview','true')}drag.end=end;drag.direction=direction;e.preventDefault()}catch{}}
 selectedKeyNames():RowId[]{return this.opts.cellSelection?[...new Set(this.getSelectedCells().map(c=>c.id))]:this.getSelection()}
 /** Loaded selected records and exactly the selected column metadata. Does not fetch forgotten remote pages. */
 getSelectedData():{rows:T[];columns:GridColumn<T>[]};
 getSelectedData(options:{mode:'mapped'}):GridMappedSelection<T>[];
 getSelectedData(options?:{mode:'mapped'}):{rows:T[];columns:GridColumn<T>[]} | GridMappedSelection<T>[] {if(options!==undefined){if(options.mode!=='mapped')throw Error('Invalid selection data mode');return this.mappedSelection()}if(this.bindingDeferred||this.bindingPaused)throw Error('Grid binding not active');if(this.destroyed||this.editing||this.mutationPending||this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges())throw Error('Save or cancel pending edit before export');if(!this.snapshot.settled||this.snapshot.loading||this.snapshot.error||this.isVirtual)throw Error('Selected export requires a settled nonvirtual page');const selected=this.selectedKeyNames();if(!selected.length)throw Error('Select data first');const fields=this.opts.cellSelection?this.selectedRectangle().fields:this.visible().map(c=>c.field);const selectedIds=this.opts.cellSelection?this.selectedRectangle().ids:selected;const rows=selectedIds.map(id=>{const row=this.dataSource.get(id);if(!row)throw Error('Selected row not available; load it first');return structuredClone(row)});return {rows,columns:this.visible().filter(c=>fields.includes(c.field)).map(c=>({...c}))}}
 exportSelectedToCSV(options:CsvFormatOptions={}):string{const config=resolveGridCsv(this.csvConfig,options,'selection','selection'),{rows,columns}=this.getSelectedData();return encodeCsv(rows,columns,config.format).csv}
 addToolbarAction(label:string,handler:()=>void|Promise<void>){if(this.destroyed)throw Error('Grid disposed');const id=++this.toolbarSequence;this.toolbarActions.set(id,{label,handler});this.renderToolbar();if(this.inline)this.disableChrome(true);return()=>{if(this.toolbarActions.delete(id)&&!this.destroyed){this.renderToolbar();if(this.inline)this.disableChrome(true)}}}
 virtualState(){const grouped=this.activeRemoteGroupedVirtual(),flat=this.activeRemoteVirtual();return {active:grouped||flat||this.isVirtual&&!this.dataSource.remote,grouped,total:grouped?this.groupWindow!.total:flat?(this.window?.total??0):this.isVirtual?this.localLines.length:this.snapshot.total,recordTotal:grouped?this.groupWindow!.recordTotal:flat?this.window?.total??0:this.snapshot.total,revision:grouped?this.groupWindow!.revision:null,expandedGroups:grouped?this.groupWindow!.expansionCount:0,cachedPages:grouped?this.groupWindow!.cacheSize:this.window?.cacheSize??0,cachedRows:grouped?this.groupWindow!.cachedRows:null,inFlight:grouped?this.groupWindow!.inFlight:null,loading:grouped?this.groupWindow!.loading:this.window?.loading??false,error:grouped?this.groupWindow!.error?.message??null:this.window?.error?.message??null,rowHeight:this.rowHeight}}
 setGroupExpanded(path:GroupPath<T>,expanded:boolean,anchorIndex=Math.floor(this.scroll.scrollTop/this.rowHeight)):boolean{try{return this.changeRemoteGroup(path,expanded,'programmatic',anchorIndex)}catch(e){this.report(e);throw e}}
 getExpandedGroups(){return this.groupWindow?.getExpanded()??[]}
 scrollToIndex(index:number){if(!Number.isSafeInteger(index)||index<0)throw new RangeError('Invalid row index');if(!this.virtualState().active)throw new Error('Grid is not virtual');this.cancelScrollIntent();this.pendingIndex=index;this.schedule()}
 private cancelScrollIntent(cancelKey=true){if(cancelKey){this.cancelVirtualKeyIntent();if(this.groupFocusAnchor){this.groupFocusAnchor=false;this.groupFocus=undefined}};const ctl=this.scrollIntent;this.scrollIntent=undefined;if(ctl){ctl.abort();this.pendingIndex=null}}
 /** Scroll the internal viewport to a typed stable ID. Off-window remote resolution is caller-owned and bounded. */
 async scrollToItem(id:RowId,resolveIndex?:GridItemIndexResolver<T>):Promise<boolean>{
  if(typeof id!=='string'&&(typeof id!=='number'||!Number.isFinite(id)))throw TypeError('Invalid row identity');
  if(resolveIndex!==undefined&&typeof resolveIndex!=='function')throw TypeError('Invalid index resolver');
  this.cancelScrollIntent();this.pendingIndex=null;
  if(this.destroyed||this.bindingDeferred||this.bindingPaused||this.editing||this.snapshot.offline)return false;
  const ctl=new AbortController();this.scrollIntent=ctl;const timer=setTimeout(()=>ctl.abort(),15000);const source=this.dataSource,epoch=this.bindingEpoch,query=fingerprint(source.query);
  const state=this.virtualState(),expansion=fingerprint(this.getExpandedGroups()),current=()=>!ctl.signal.aborted&&!this.destroyed&&!this.bindingPaused&&!this.bindingDeferred&&!this.editing&&this.dataSource===source&&this.bindingEpoch===epoch&&fingerprint(source.query)===query&&(!state.grouped||fingerprint(this.getExpandedGroups())===expansion&&this.groupWindow?.revision===state.revision);
  const find=()=>{const lines=!state.active?this.standardLines():!source.remote?this.localLines:undefined;const found=this.items().filter(tr=>{if(source.id(this.boundRecord(tr)!)!==id)return false;if(!lines)return true;const line=lines[Number(tr.dataset.index)];return line?.kind==='row'&&source.id(line.row)===id});return found.length===1?found[0]:undefined};
  const align=(row:HTMLTableRowElement)=>{const frame=this.scroll.getBoundingClientRect(),rect=row.getBoundingClientRect(),top=frame.top+this.head.getBoundingClientRect().height,bottom=frame.bottom-this.foot.getBoundingClientRect().height;if(rect.top<top)this.scroll.scrollTop+=rect.top-top;else if(rect.bottom>bottom)this.scroll.scrollTop+=rect.bottom-bottom;return true};
  const waitAbort=<V>(work:Promise<V>):Promise<V|undefined>=>new Promise((yes,no)=>{const abort=()=>yes(undefined);ctl.signal.addEventListener('abort',abort,{once:true});if(ctl.signal.aborted)abort();work.then(yes,no).finally(()=>ctl.signal.removeEventListener('abort',abort))});
  try{
   if(state.active&&state.total*this.rowHeight>16_000_000)return false;const existing=find();if(existing)return align(existing);
   let index:number|null|undefined;
   if(state.active&&!source.remote){const found=this.localLines.flatMap((line,i)=>line.kind==='row'&&source.id(line.row)===id?[i]:[]);index=found.length===1?found[0]:null}
   else if(state.active&&source.remote){if(!state.total||state.error||state.grouped&&!state.revision)return false;index=state.grouped?this.groupWindow!.indexOf(id):this.window!.indexOf(id);if(index===undefined&&resolveIndex)index=await waitAbort(Promise.resolve().then(()=>resolveIndex({id,query:structuredClone(source.query),grouped:state.grouped,expandedGroups:this.getExpandedGroups(),includeFooters:this.groupWindow?.includeFooters??false,revision:state.revision,total:state.total,signal:ctl.signal})))}
   else{if(!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)return false;const matches=this.standardLines().filter(line=>line.kind==='row'&&source.id(line.row)===id);if(matches.length!==1)return false}
   if(!current())return false;
   if(state.active){if(index==null)return false;if(!Number.isSafeInteger(index)||index<0||index>=state.total)throw RangeError('Resolved item index out of range');const at=state.grouped?this.groupWindow?.get(index):source.remote?this.window?.get(index):undefined;if(at&&(state.grouped?((at as import('./grouped-window.js').GroupedEntry<T>).kind!=='record'||source.id((at as Extract<import('./grouped-window.js').GroupedEntry<T>,{kind:'record'}>).data)!==id):source.id(at as T)!==id))return false;this.pendingIndex=index;this.schedule()}
   while(current()){
    const row=find();if(row)return align(row);
    if(state.active&&source.remote&&index!=null){if(this.virtualState().error)return false;const entry=state.grouped?this.groupWindow?.get(index):undefined,record=state.grouped?entry?.kind==='record'?entry.data:undefined:this.window?.get(index);if(entry&&entry.kind!=='record'||record&&source.id(record)!==id)return false}
    await waitAbort(new Promise<void>(yes=>setTimeout(yes,16)));
   }
   return false
  }finally{clearTimeout(timer);if(this.scrollIntent===ctl){this.scrollIntent=undefined;if(ctl.signal.aborted)this.pendingIndex=null}}
 }
 async refresh(){if(this.initialRestorePending)return;if(this.bindingDeferred&&this.failedInitialRestore){const retry=this.failedInitialRestore;await this.restoreState(retry.state,retry.options);return}this.reportController?.abort();this.cancelScrollIntent();if(this.dataSource.online()&&this.dataSource.hasOfflineChanges()){this.report(Error('Giải quyết bản nháp ngoại tuyến trước khi tải lại'));return}if(this.bindingDeferred){if(this.destroyed)return;this.bindingDeferred=false;delete this.element.dataset.xvBindingDeferred;this.toolbar.inert=false;this.head.inert=false;this.pagerElement.inert=false;if(this.activeRemoteVirtual()||this.activeRemoteGroupedVirtual()){this.renderToolbar();this.renderPager();this.schedule();return}await this.dataSource.read();return}if(this.blockDraft())return;if(this.activeRemoteGroupedVirtual()){this.groupWindow!.reset({keepExpansion:true});this.schedule();return}if(this.activeRemoteVirtual()){this.window!.reset();this.schedule();return}await this.dataSource.read()}
 async getExportData(options:{scope?:'page'|'all'|'selection'}={}):Promise<{rows:T[];columns:GridColumn<T>[]}>{if(this.exportEventActive)throw Error('Export event reentry');if(this.bindingDeferred||this.bindingPaused)throw Error('Grid binding not active');if(this.destroyed)throw Error('Grid disposed');if(this.editing||this.mutationPending||this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges())throw Error('Save or cancel pending edit before export');if(options.scope==='selection')return this.getSelectedData();const scope=options.scope??'page';if(!['page','all','selection'].includes(scope))throw Error('Invalid export scope');const columns=this.visible().map(c=>({...c,items:c.items?.map(item=>({...item}))}));if(scope==='all'&&this.dataSource.remote)throw new Error('Full remote exports must be implemented by the server');if(scope==='all')return {rows:structuredClone(queryLocal(this.dataSource.rows,{...this.dataSource.query,offset:0,take:Number.MAX_SAFE_INTEGER},this.dataSource.accentFoldingFiltering).data),columns};const grouped=this.activeRemoteGroupedVirtual(),flat=this.activeRemoteVirtual();if(grouped||flat){const store=grouped?this.groupWindow!:this.window!;if(store.error||store.loading||!store.loaded)throw Error('Virtual data not settled; retry after load');const first=Math.min(Math.max(0,Math.floor(this.scroll.scrollTop/this.rowHeight)),Math.max(0,store.total-1));const height=this.scroll.clientHeight-this.head.getBoundingClientRect().height-this.foot.getBoundingClientRect().height;const end=Math.min(store.total,first+Math.max(1,Math.ceil(height/this.rowHeight)));const rows:T[]=[];for(let i=first;i<end;i++){if(grouped){const entry=this.groupWindow!.get(i);if(!entry)throw Error('Virtual data incomplete');if(entry.kind==='record')rows.push(structuredClone(entry.data))}else{const row=this.window!.get(i);if(!row)throw Error('Virtual data incomplete');rows.push(structuredClone(row))}}return {rows,columns}}
 if(!this.snapshot.settled||this.snapshot.loading||this.snapshot.error)throw Error('Data page not settled');if(this.isVirtual&&!this.dataSource.remote){const first=Math.min(Math.max(0,Math.floor(this.scroll.scrollTop/this.rowHeight)),Math.max(0,this.localLines.length-1));const height=this.scroll.clientHeight-this.head.getBoundingClientRect().height-this.foot.getBoundingClientRect().height;const end=Math.min(this.localLines.length,first+Math.max(1,Math.ceil(height/this.rowHeight)));return {rows:structuredClone(this.localLines.slice(first,end).filter((line):line is Extract<Line<T>,{kind:'row'}>=>line.kind==='row').map(line=>line.row)),columns}}return {rows:structuredClone([...this.orderedPage(false)]),columns}}
 /** Read a complete, explicitly bounded, verified remote record projection.
  * No implicit fetch-all; virtual/logical group pages require a server report. */
 private async boundedRemoteReportRows(limit:number|undefined,kind:'CSV'|'report',controller:AbortController,preflight:(total:number,columns:GridColumn<T>[])=>void):Promise<GridReportData<T>>{
  const source=this.dataSource;
  if(limit===undefined)throw Error('Full remote exports must be implemented by the server, or explicitly configure '+kind+' remoteAllLimit');
  if(this.isVirtual||source.groupPaging)throw Error('Full remote '+kind+' requires a nonvirtual record-paged Grid');
  if(!source.online()||this.editing||this.mutationPending||source.hasChanges()||source.transportMutationEnabled&&source.getMutationState().phase!=='idle')throw Error('Save or cancel pending edit before export');
  const snap=source.snapshot,total=snap.total,columns=this.visible().map(c=>({...c,items:c.items?.map(item=>({...item}))}));
  if(!snap.settled||snap.loading||snap.error||snap.offline)throw Error('Data page not settled');
  if(!Number.isSafeInteger(total)||total<0||total>limit)throw Error('Remote '+kind+' row limit exceeded; export a smaller range on the server');
  preflight(total,columns);
  if(!total)return {rows:[],columns};
  const result=await source.readQuery({...source.query,offset:0,take:total},controller.signal);
  controller.signal.throwIfAborted();
  if(result.total!==total||result.data.length!==total||snap.revision!==undefined&&result.revision!==snap.revision)throw Error('Remote '+kind+' data changed; refresh the Grid before exporting');
  const ids=new Set<RowId>();for(const row of result.data){const id=source.id(row);if(id===undefined||ids.has(id))throw Error('Remote '+kind+' requires unique stable record identity');ids.add(id)}
  // Without a provider revision, still require the verified full projection
  // to agree with the currently committed page and authoritative totals.
  if(kind==='report'){
   const groupKey=(group:GroupResult<T>)=>fingerprint([group.field,group.value instanceof Date?'date':group.value===null?'null':typeof group.value,group.value??null]);
   const sameGroups=(page:readonly GroupResult<T>[]|undefined,full:readonly GroupResult<T>[]|undefined):boolean=>{
    if(page===undefined||full===undefined)return page===full;
    const byKey=new Map(full.map(group=>[groupKey(group),group]));
    return page.every(group=>{const verified=byKey.get(groupKey(group));return !!verified&&group.count===verified.count&&group.hasSubgroups===verified.hasSubgroups&&fingerprint(group.aggregates)===fingerprint(verified.aggregates)&&(!group.hasSubgroups||sameGroups(group.items as GroupResult<T>[],verified.items as GroupResult<T>[]))})
   };
   if(fingerprint(result.data.slice(snap.query.offset,snap.query.offset+snap.data.length))!==fingerprint(snap.data)||fingerprint(result.aggregates)!==fingerprint(snap.aggregates)||!sameGroups(snap.groups,result.groups))throw Error('Remote report data changed; refresh the Grid before exporting')
  }
  return {rows:result.data,columns}
 }
 private async csvRemoteRows(config:NormalizedGridCsv,controller:AbortController):Promise<GridReportData<T>>{
  return this.boundedRemoteReportRows(config.remoteAllLimit,'CSV',controller,(total,columns)=>{
   if(config.format.limitMode==='reject'&&((config.format.maxRows!==undefined&&total>config.format.maxRows)||(config.format.maxColumns!==undefined&&columns.length>config.format.maxColumns)))throw Error('CSV row or column limit exceeded; increase limit or explicitly set limitMode: truncate')
  })
 }
 private async withCsv<R>(config:NormalizedGridCsv,consume:(result:CsvResult,current:()=>void)=>R):Promise<R>{
  if(this.destroyed||this.exportEventActive||this.csvController||this.reportController)throw Error('CSV export already active or Grid disposed');
  if(this.bindingDeferred||this.bindingPaused)throw Error('Grid binding not active');
  if(this.editing||this.mutationPending||this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges())throw Error('Save or cancel pending edit before export');
  const source=this.dataSource,epoch=this.sourceEpoch,binding=this.bindingEpoch,query=fingerprint(source.query),columns=fingerprint(this.visible().map(c=>[c.field,c.title])),selection=config.scope==='selection'?fingerprint([this.getSelection(),this.getSelectedCells()]):null;
  const ctrl=new AbortController();this.csvController=ctrl;this.syncToolbarReportTools();
  const stale=()=>new DOMException('Grid data or columns changed during CSV export','AbortError');
  const current=()=>{if(ctrl.signal.aborted||this.destroyed||this.dataSource!==source||this.sourceEpoch!==epoch||this.bindingEpoch!==binding||this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending||source.remoteBatchEnabled&&source.hasChanges()||config.scope==='all'&&source.remote&&(!source.online()||source.hasChanges()||source.transportMutationEnabled&&source.getMutationState().phase!=='idle')||fingerprint(source.query)!==query||fingerprint(this.visible().map(c=>[c.field,c.title]))!==columns||selection!==null&&fingerprint([this.getSelection(),this.getSelectedCells()])!==selection)throw stale()};
  let abort=()=>{};
  try{
   current();
   const work=config.scope==='all'&&source.remote?this.csvRemoteRows(config,ctrl):this.getExportData({scope:config.scope});
   const data=await Promise.race([work,new Promise<never>((_,reject)=>{abort=()=>reject(stale());ctrl.signal.addEventListener('abort',abort,{once:true});if(ctrl.signal.aborted)abort()})]);
   current();const result=encodeCsv(data.rows,data.columns,config.format);current();return consume(result,current);
  }finally{ctrl.signal.removeEventListener('abort',abort);if(this.csvController===ctrl)this.csvController=undefined;ctrl.abort();this.syncToolbarReportTools()}
 }
 async exportCsv(options:GridCsvOptions={}):Promise<string>{const config=resolveGridCsv(this.csvConfig,options,'page');return this.withCsv(config,result=>result.csv)}

 private exportIntent<E extends object>(callback:((e:E&{preventDefault:()=>void})=>boolean|void)|undefined,event:E):boolean{
  if(this.destroyed||this.exportEventActive)throw Error('Export event reentry or disposed Grid');
  if(!callback)return true;let cancelled=false;this.exportEventActive=true;
  try{const result:unknown=callback.call(this,Object.assign(event,{preventDefault:()=>{cancelled=true}}));if(result===false)cancelled=true;
   if(result&&typeof (result as PromiseLike<unknown>).then==='function'){void Promise.resolve(result).catch(()=>{});throw Error('Export event must return synchronously')}
   return !cancelled&&!this.destroyed;
  }finally{this.exportEventActive=false}
 }
 /** Download CSV (or return the customized string when download:false); null on explicit cancellation. */
 async saveAsCSV(options:GridCsvOptions={}):Promise<string|null>{
  const config=resolveGridCsv(this.csvConfig,options,this.dataSource.remote?'page':'all');
  return this.withCsv(config,(result,current)=>{
   const event={sender:this,scope:config.scope,csv:result.csv,fileName:config.fileName,limits:result.limits};
   if(!this.exportIntent(this.opts.onCsvExport,event))return null;
   current();if(typeof event.csv!=='string')throw Error('Invalid CSV export event result');validateCsvBytes(event.csv);try{validateCsvFileName(event.fileName)}catch{throw Error('Invalid CSV export event result')}
   if(config.download){const url=URL.createObjectURL(new Blob([event.csv],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download=event.fileName.endsWith('.csv')?event.fileName:event.fileName+'.csv';a.style.display='none';document.body.append(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}}
   const limits=result.limits;if(limits.omittedRows||limits.omittedColumns||limits.truncatedCells)this.status.textContent='CSV giới hạn theo cấu hình: bỏ '+limits.omittedRows+' dòng, '+limits.omittedColumns+' cột; rút ngắn '+limits.truncatedCells+' ô.';
   return event.csv;
  })
 }
 /** Register the optional first-party report entry without eagerly importing it. */
 registerReportExports(provider:GridReportProvider<T>):()=>void{
  if(this.destroyed||this.reportProvider||!provider||typeof provider.excel!=='function'||typeof provider.pdf!=='function')throw Error('Report provider unavailable or already registered');
  const binding=Object.freeze({excel:provider.excel,pdf:provider.pdf});this.reportProvider=binding;this.syncToolbarReportTools();
  return()=>{if(this.reportProvider===binding){this.reportProvider=undefined;this.reportController?.abort();this.syncToolbarReportTools()}}
 }
 /** Export actual XLSX using the separately registered first-party Reports entry. */
 saveAsExcel(options:GridExcelExportOptions<T>={}):Promise<Uint8Array>{
  try{if(this.destroyed||!this.reportProvider)throw Error('Enable the optional Reports module first');return this.reportProvider.excel(mergeGridReportConfig(this.excelConfig,options))}catch(error){return Promise.reject(error)}
 }
 /** The same operation promise is exposed to the native PDF export callback. */
 saveAsPDF(options:GridPdfExportOptions<T>={}):Promise<Uint8Array>{
  try{if(this.destroyed||!this.reportProvider)throw Error('Enable the optional Reports module first');return this.reportProvider.pdf(mergeGridReportConfig(this.pdfConfig,options))}catch(error){return Promise.reject(error)}
 }
 /** Guard data acquisition, event customization, asynchronous binary creation
  * and final browser download together. No report engine import in core. */
 async withReportData<R>(request:GridReportReadOptions,consume:(data:GridReportData<T>,current:()=>void)=>Promise<R>):Promise<R>{
  const {scope,remoteAllLimit}=request;
  if(!['page','all','selection'].includes(scope)||remoteAllLimit!==undefined&&(!Number.isSafeInteger(remoteAllLimit)||remoteAllLimit<1||remoteAllLimit>10000))throw RangeError('Invalid report scope or remoteAllLimit');
  if(this.destroyed||this.exportEventActive||this.csvController||this.reportController)throw Error('Export already active or Grid disposed');
  if(this.bindingDeferred||this.bindingPaused)throw Error('Grid binding not active');
  if(this.editing||this.mutationPending||this.dataSource.remoteBatchEnabled&&this.dataSource.hasChanges())throw Error('Save or cancel pending edit before export');
  const source=this.dataSource,epoch=this.sourceEpoch,binding=this.bindingEpoch,query=fingerprint(source.query),layout=()=>fingerprint([this.visible().map(c=>[c.field,c.title,c.width]),this.getColumnGroups()]),columns=layout(),selection=scope==='selection'?fingerprint([this.getSelection(),this.getSelectedCells()]):null;
  const virtualKey=()=>{if(!this.isVirtual||scope!=='page')return null;const {total,recordTotal,revision,grouped,rowHeight,error}=this.virtualState();return fingerprint([this.scroll.scrollTop,this.scroll.clientHeight,[...this.collapsed],this.getExpandedGroups(),total,recordTotal,revision,grouped,rowHeight,error])},viewport=virtualKey();
  const ctrl=new AbortController();this.reportController=ctrl;this.syncToolbarReportTools();
  const stale=()=>new DOMException('Grid data or columns changed during report export','AbortError');
  const current=()=>{if(ctrl.signal.aborted||this.destroyed||this.dataSource!==source||this.sourceEpoch!==epoch||this.bindingEpoch!==binding||this.bindingDeferred||this.bindingPaused||this.editing||this.mutationPending||source.remoteBatchEnabled&&source.hasChanges()||scope==='all'&&source.remote&&(!source.online()||source.hasChanges()||source.transportMutationEnabled&&source.getMutationState().phase!=='idle')||fingerprint(source.query)!==query||layout()!==columns||selection!==null&&fingerprint([this.getSelection(),this.getSelectedCells()])!==selection||virtualKey()!==viewport)throw stale()};
  let abort=()=>{};
  try{
   current();
   const work=async()=>{const data=await(scope==='all'&&source.remote?this.boundedRemoteReportRows(remoteAllLimit,'report',ctrl,(total,cols)=>{if(total*cols.length>250000)throw Error('Remote report 250,000 cell limit exceeded')}):this.getExportData({scope}));current();return consume(data,current)};
   const result=await Promise.race([work(),new Promise<never>((_,reject)=>{abort=()=>reject(stale());ctrl.signal.addEventListener('abort',abort,{once:true});if(ctrl.signal.aborted)abort()})]);
   current();return result
  }finally{ctrl.signal.removeEventListener('abort',abort);if(this.reportController===ctrl)this.reportController=undefined;ctrl.abort();this.syncToolbarReportTools()}
 }
 /** Hook consumed by the optional Reports entry; core does not load that module. */
 prepareReportExport(kind:'excel',payload:ReportExportPayload<T,ExcelOptions>):boolean;
 prepareReportExport(kind:'pdf',payload:ReportExportPayload<T,PdfOptions>):boolean;
 prepareReportExport(kind:'excel'|'pdf',payload:ReportExportPayload<T,ExcelOptions>|ReportExportPayload<T,PdfOptions>):boolean{
  // Copy scalar event fields back after mutation; the original Grid data is never handed to the callback.
  const event={...payload,sender:this};
  const allowed=kind==='excel'?this.exportIntent(this.opts.excelExport??this.opts.onExcelExport,event as Omit<GridReportExportEvent<T,ExcelOptions>,'preventDefault'>):this.exportIntent(this.opts.pdfExport??this.opts.onPdfExport,event as Omit<GridReportExportEvent<T,PdfOptions>,'preventDefault'>);
  payload.rows=event.rows;payload.columns=event.columns;payload.options=event.options;return allowed;
 }
 private async downloadCsv(){try{await this.saveAsCSV()}catch(e){if(!this.destroyed)this.report(e)}}
 private report(e:unknown){const err=e instanceof Error?e:new Error(String(e));this.status.textContent=err.message;this.opts.onError?.(err)}
 private editDetail(row:T,previous:T|null,fields:readonly Path<T>[],container?:HTMLElement,mode=this.editMode()):GridEditorEvent<T>{return {mode,isNew:previous===null,row:structuredClone(row),previous:previous?structuredClone(previous):null,fields:[...fields],container}}
 private editNotice<E>(fn:((event:E)=>void)|undefined,event:E){if(!fn||this.destroyed)return;this.editEventActive=true;try{const result:unknown=fn(event);if(result&&typeof (result as PromiseLike<unknown>).then==='function')void Promise.resolve(result).catch(error=>{if(!this.destroyed)try{this.report(error)}catch{}})}catch(error){try{this.report(error)}catch{}}finally{this.editEventActive=false}}
 private editIntent<E extends object>(fn:((event:E&{preventDefault:()=>void})=>boolean|void)|undefined,event:E):boolean{
  if(this.destroyed||this.editEventActive)return false;if(!fn)return true;const before=fingerprint(this.dataSource.query);let veto=false;
  this.editEventActive=true;try{const result:unknown=fn({...event,preventDefault:()=>{veto=true}});if(result===false)veto=true;else if(result&&typeof (result as PromiseLike<unknown>).then==='function'){veto=true;void Promise.resolve(result).catch(()=>{});throw Error('Grid intent must return synchronously')}}catch(error){veto=true;try{this.report(error)}catch{}}finally{this.editEventActive=false}
  return !veto&&!this.destroyed&&fingerprint(this.dataSource.query)===before;
 }
 private editFields(previous:T|null,field?:Path<T>){return (this.editMode()==='popup'?this.columnModel:this.visible()).filter(c=>c.editable!==false&&(!previous&&!this.dataSource.generatedIdentityCreate||c.field!==this.dataSource.idField)&&(field===undefined||field===c.field)).map(c=>c.field)}
 /** Keep an unsaved Grid editor intact while the shared source receives notices. */
 private setEditing(value:boolean){if(this.editing===value)return;if(value&&this.dataSource.remotePushEnabled)this.releasePushEdit=this.dataSource.holdPush();this.editing=value;this.syncToolbarRecordTools();this.syncSelectionControls();this.syncToolbarReportTools();this.syncPasteToolbarMode();if(!value){const release=this.releasePushEdit;this.releasePushEdit=undefined;release?.()}}
 private openDialog(title:string,adaptiveTitle?:string){this.editorCtl?.abort();this.editor?.close();this.editor?.remove();const controller=new AbortController();this.editorCtl=controller;const dialog=el('dialog','xv-dialog');if(this.adaptiveMode!=='none'){dialog.classList.add('xv-grid-editor-adaptive');if(this.adaptiveMode==='always')dialog.classList.add('xv-grid-editor-forced');const position=()=>{const viewport=window.visualViewport;if(viewport){dialog.style.setProperty('--xv-adaptive-height',Math.max(1,viewport.height)+'px');dialog.style.setProperty('--xv-adaptive-bottom',Math.max(0,window.innerHeight-viewport.offsetTop-viewport.height)+'px')}};window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});position()}const header=el('div','xv-dialog-header'),heading=el('h3','',title);heading.id=uid('xv-grid-editor-title');if(adaptiveTitle!==undefined&&this.adaptiveMode!=='none'){const sheet=matchMedia('(max-width:768px)'),update=()=>heading.textContent=this.adaptiveMode==='always'||sheet.matches?adaptiveTitle:title;sheet.addEventListener('change',update,{signal:controller.signal});update()}dialog.setAttribute('aria-labelledby',heading.id);header.append(heading,iconButton('close','Đóng',()=>{this.cancelEdit()}));dialog.append(header);this.element.append(dialog);this.editor=dialog;dialog.addEventListener('cancel',e=>{e.preventDefault();this.cancelEdit()});dialog.addEventListener('close',()=>{controller.abort();dialog.remove();if(this.editor===dialog){this.editor=undefined;this.popupEdit=undefined;this.popupSubmit=undefined;this.setEditing(false);this.mutationPending=false;this.syncToolbarRecordTools()}},{once:true});return dialog}
 private openEditor(previous:T|null){if(!this.editEnabled()||!this.canStageRemote()||this.editEventActive||this.dataSource.isPushRefreshing())return false;if(!this.remoteWrite(previous?'update':'create'))throw Error('HTTP operation unavailable');return this.editMode()==='popup'?this.openPopupEditor(previous):this.openInlineEditor(previous)}
 private openPopupEditor(previous:T|null){
  if(this.editing||this.editEventActive||this.destroyed)return false;
  const row=previous?structuredClone(previous):this.editOptions().create?.()??{} as T,fieldsToEdit=this.editFields(previous);
  if(!this.editIntent(this.opts.onBeforeEdit,this.editDetail(row,previous,fieldsToEdit)))return false;
  this.setEditing(true);const dialog=this.openDialog(previous?this.messages.commands?.edit??'Sửa bản ghi':this.messages.commands?.create??'Thêm bản ghi',previous?undefined:this.messages.commands?.add),form=el('form','xv-edit-form'),controls:Editor<T>[]=[];
  // The popup keeps focus on the input while Save is pressed. Native submit
  // validation would reject a stale custom error before our date/numeric
  // draft can commit. All native and widget constraints still run below.
  form.noValidate=true;const message=el('p','xv-validation');message.setAttribute('role','alert');const fields=el('div','xv-edit-fields');
  for(const c of this.columnModel){if(!fieldsToEdit.includes(c.field))continue;const label=el('div','xv-field');label.append(el('label','',c.title+(c.required?' *':'')));const slot=el('div');label.append(slot);fields.append(label);controls.push(this.inlineControl(c,slot,getField(row,c.field)))}
  const actions=el('div','xv-dialog-actions'),cancel=button(this.messages.commands?.canceledit??'Hủy',()=>this.cancelEdit()),save=button(this.messages.commands?.update??'Lưu',undefined,'xv-btn xv-primary');save.type='submit';save.addEventListener('pointerdown',e=>e.preventDefault());actions.append(cancel,save);form.append(fields,message,actions);dialog.append(form);
  dialog.addEventListener('close',()=>controls.forEach(x=>x.destroy?.()),{once:true});
  let attempt:{fingerprint:string;context:MutationContext}|undefined;
  const submit=async():Promise<boolean>=>{
   if(!this.dataSource.online()&&!this.dataSource.canEditOffline()){message.textContent='Ngoại tuyến: không thể lưu';return false}if(this.editEventActive||save.disabled||this.mutationPending||this.editor!==dialog||!dialog.open||this.destroyed)return false;
   const valid=controls.map(x=>x.valid()).every(Boolean);if(this.editor!==dialog||!dialog.open||this.destroyed)return false;
   if(!form.checkValidity()){form.reportValidity();return false}if(!valid){message.textContent='Vui lòng kiểm tra lại giá trị.';return false}
   const next=structuredClone(row);for(const x of controls)setField(next,x.field,x.get());
   const error=this.editOptions().validate?.(next);if(error&&Object.keys(error).length){message.textContent=Object.values(error).join(' · ');return false}
   const id=this.dataSource.id(next);if(!this.dataSource.model&&!(previous===null&&this.dataSource.generatedIdentityCreate)&&(id===undefined||typeof id==='number'&&!Number.isFinite(id)||previous&&this.dataSource.id(previous)!==id)){message.textContent='Thiếu hoặc thay đổi mã bản ghi.';return false}
   if(!this.editIntent(this.opts.onSave,this.editDetail(next,previous,fieldsToEdit,dialog)))return false;
   const disabled=new Map<HTMLInputElement|HTMLButtonElement|HTMLSelectElement,boolean>();for(const control of form.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select')){disabled.set(control,control.disabled);control.disabled=true}
   this.mutationPending=true;const signal=this.editorCtl!.signal;
   try{
    if(this.dataSource.remoteBatchEnabled||this.dataSource.transportMutationEnabled){if(previous){const key=this.dataSource.id(previous)!;const draft=this.dataSource.getDraft(key);const latest=draft?draft.row:this.dataSource.online()?this.dataSource.get(key):this.snapshot.data.find(r=>this.dataSource.id(r)===key);if(!latest||fingerprint(latest)!==fingerprint(previous))throw Error('Bản ghi đã thay đổi; hủy và kiểm tra lại dữ liệu.');await this.dataSource.update(key,next)}else await this.dataSource.insert(next)}
    else if(this.dataSource.remote){if(!this.editOptions().save)throw Error('Remote save callback is required');const validated=this.dataSource.model?(previous?this.dataSource.model.update(previous,next).row:this.dataSource.model.create(next)):next;const validatedId=this.dataSource.id(validated);if(validatedId===undefined||typeof validatedId==='number'&&!Number.isFinite(validatedId)||previous&&this.dataSource.id(previous)!==validatedId)throw Error('Missing or changed stable row identity');const hash=fingerprint([validated,previous]);if(!attempt||attempt.fingerprint!==hash)attempt={fingerprint:hash,context:mutationContext(previous?'update':'create')};await this.editOptions().save!(structuredClone(validated),previous?structuredClone(previous):null,signal,attempt.context);signal.throwIfAborted();if(this.destroyed||this.editor!==dialog)return false;await this.refresh()}
    else if(previous){const previousId=this.dataSource.id(previous)!;const latest=this.dataSource.get(previousId);if(!latest||fingerprint(latest)!==fingerprint(previous))throw Error('Bản ghi đã thay đổi; hủy và kiểm tra lại dữ liệu.');await this.dataSource.update(previousId,next)}else await this.dataSource.insert(next);
    if(this.destroyed||this.editor!==dialog)return false;dialog.close();return true;
   }catch(e){if(!signal.aborted){const err=e instanceof Error?e:new Error(String(e));if(this.dataSource.autoSync&&this.dataSource.hasChanges()||this.dataSource.transportMutationEnabled&&this.dataSource.getMutationState().phase!=='idle'){dialog.close();this.report(err)}else{message.textContent=err.message;this.opts.onError?.(err)}}return false}
   finally{if(this.editor===dialog)this.mutationPending=false;for(const [control,wasDisabled] of disabled)control.disabled=wasDisabled}
  };
  this.popupEdit=this.editDetail(row,previous,fieldsToEdit,dialog);this.popupSubmit=submit;
  form.addEventListener('submit',e=>{e.preventDefault();void submit()});dialog.showModal();this.editNotice(this.opts.onEdit,this.editDetail(row,previous,fieldsToEdit,dialog));return true;
 }

 /** Open the configured editor on a rendered ordinary row. */
 /** Toggle previously configured editing without discarding drafts. */
 disableEditing():void{if(this.destroyed)throw Error('Grid disposed');if(this.editing||this.mutationPending)throw Error('Finish the active editor first');this.editDisabled=true;this.buildHeader();this.renderToolbar();this.schedule()}
 enableEditing():void{if(this.destroyed)throw Error('Grid disposed');if(!this.opts.editable)throw Error('Editing was not configured');if(this.editing||this.mutationPending)throw Error('Finish the active editor first');this.editDisabled=false;this.buildHeader();this.renderToolbar();this.schedule()}
 addRow():boolean{if(!this.editEnabled())throw Error('Editing disabled');if(this.editing||this.editEventActive)return false;if(!this.canStageRemote()||this.dataSource.remote&&((!this.editOptions().create&&!this.dataSource.generatedIdentityCreate)||!this.remoteWrite('create')))throw Error('Remote create unavailable');return this.openEditor(null)}
 removeRow(id:RowId):boolean{if(!this.editEnabled())throw Error('Editing disabled');if(this.editing||this.editEventActive)return false;if(!this.canStageRemote()||!this.remoteWrite('destroy'))throw Error('Remote remove unavailable');const row=this.dataSource.getDraft(id)?.row??this.snapshot.data.find(r=>this.dataSource.id(r)===id)??(this.pinConfig.persist&&this.rowPins.has(id)?this.rowPinRecord(id):undefined);if(!row||this.dataSource.getDraft(id)?.kind==='delete')throw Error('Row is not loaded or pending deletion');this.confirmDelete(row);return true}
 /** Resolve a real record, preserving typed identity; DOM targets must belong to the current binding. */
 private editRecord(target:RowId|HTMLTableRowElement):T{
  let id:RowId|undefined,record:T|undefined;
  if(target instanceof HTMLTableRowElement){record=this.boundRecord(target);if(!record)throw Error('Row is not currently bound to this Grid');id=this.dataSource.id(record)}
  else{id=target;if(this.isVirtual){const hits=this.items().filter(row=>this.dataSource.id(this.boundRecord(row)!)===id);if(hits.length===1)record=this.boundRecord(hits[0])}else if((this.snapshot.settled||this.snapshot.offline&&this.dataSource.canEditOffline())&&!this.snapshot.loading&&!this.snapshot.error){const matches=this.standardLines().filter((line):line is Extract<Line<T>,{kind:'row'}>=>line.kind==='row'&&this.dataSource.id(line.row)===id);if(matches.length===1)record=matches[0].row}}
  if(id===undefined||!record||typeof id==='number'&&!Number.isFinite(id)||this.dataSource.getDraft(id)?.kind==='delete')throw Error('Row is not loaded or pending deletion');
  // A DOM row is a binding identity, not a caller-supplied mutable model.
  const draft=this.dataSource.getDraft(id);return structuredClone(draft?.row??record)
 }
 /** Edit an owned rendered data row or stable ID using the configured editor. */
 editRow(target:RowId|HTMLTableRowElement):boolean{if(!this.editEnabled())throw Error('Editing is disabled');if(this.editing||this.editEventActive)return false;if(!this.canStageRemote())throw Error('Remote batch locked');return this.openEditor(this.editRecord(target))}
 /** Start single-field edit in incell mode by native TD or stable typed ID + field. */
 editCell(cell:HTMLTableCellElement):boolean;
 editCell(id:RowId,field:Path<T>):boolean;
 editCell(target:RowId|HTMLTableCellElement,field?:Path<T>):boolean{if(!this.editEnabled()||this.editMode()!=='incell')throw Error('Incell editing is not enabled');if(this.editing||this.editEventActive)return false;if(!this.canStageRemote())throw Error('Remote batch locked');let row:T;
  if(target instanceof HTMLTableCellElement){const tr=target.parentElement,cols=this.visible(),column=cols[target.cellIndex-this.controlColumns.length];if(target.tagName!=='TD'||!(tr instanceof HTMLTableRowElement)||tr.parentElement!==this.body||!column||target.dataset.field!==column.field||field!==undefined)throw Error('Cell must be an owned data cell');row=this.editRecord(tr);field=column.field}
  else row=this.editRecord(target);
  const column=this.visible().find(c=>c.field===field);if(!column||column.editable===false||column.field===this.dataSource.idField)throw Error('Cell is not editable');return this.openInlineEditor(row,column.field)
 }
 /** Close an active single-cell editor by validating and saving/staging its value. */
 async closeCell():Promise<boolean>{if(this.destroyed||this.editMode()!=='incell'||!this.inline||this.inline.field===undefined||this.inline.controls.length!==1||this.mutationPending||this.editEventActive)return false;return this.commitInline(this.inline)}
 /** Cancel the active record editor; does not cancel a delete confirmation or prior batch edits. */
 cancelRow():boolean{if(!this.inline&&!this.popupEdit)return false;return this.cancelEdit()}
 cancelEdit(){if(this.mutationPending||this.editEventActive||this.destroyed)return false;if(this.inline){const session=this.inline;if(!this.editIntent(this.opts.onCancel,this.editDetail(session.draft,session.previous,session.controls.map(c=>c.field),session.tr)))return false;this.finishInline(session,'cancel');return true}if(this.editor?.open){if(this.popupEdit&&!this.editIntent(this.opts.onCancel,this.editDetail(this.popupEdit.row,this.popupEdit.previous,this.popupEdit.fields,this.editor)))return false;this.editor.close();return true}return false}
 /** Save the active editor through the same validated mutation path as the Save button. */
 async saveRow():Promise<boolean>{if(this.destroyed||this.editEventActive||this.mutationPending)return false;if(this.inline)return this.commitInline(this.inline);if(this.editor?.open&&this.popupSubmit)return this.popupSubmit();return false}
 getEditingState(){return {active:this.editing,mode:this.editMode(),pending:this.mutationPending,fields:this.inline?.controls.map(c=>c.field)??[]}}
 private inlineControl(c:Column<T>,slot:HTMLElement,value:unknown):Editor<T>{const appearance=this.fieldAppearance(c);if(c.numericEditor){const config={...appearance,...c.numericEditor,value:null,label:c.title,allowEmpty:!c.required};const w=createNumericTextBox(slot,config);let invalid=false;if(value!==null&&value!==undefined){try{if(typeof value!=='number')throw Error('Invalid original numeric value');w.setValue(value);if(w.value()!==value)throw Error('Numeric precision would change original value')}catch{invalid=true;w.setValue(null);w.setReadonly(true);w.input.placeholder=String(value);const message=el('span','xv-validation','Giá trị hiện tại không biểu diễn chính xác với cấu hình số. Hủy chỉnh sửa để giữ nguyên.');message.setAttribute('role','alert');slot.append(message)}}const ctl=new AbortController();w.input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&this.editMode()!=='popup'&&!invalid&&w.valid())queueMicrotask(()=>{if(this.inline&&!this.mutationPending)void this.saveRow()})},{signal:ctl.signal});return {field:c.field,get:()=>w.value(),valid:()=>{if(invalid)return false;w.input.dispatchEvent(new Event('change',{bubbles:true}));return w.valid()},destroy:()=>{ctl.abort();w.destroy()}}}if(c.type==='date'||c.type==='datetime'){const {w,get,valid}=this.dateControl(c,slot,value,c.title,'editor');return {field:c.field,get,valid,destroy:()=>w.destroy()}}if(c.items||c.type==='boolean'){const items=c.items??[{label:'Có',value:'true'},{label:'Không',value:'false'}];const w=createDropDownList(slot,{...appearance,...c.choiceEditor,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,items,value:value==null?null:c.type==='boolean'?String(value):value as string|number,label:c.title});return {field:c.field,get:()=>c.type==='boolean'?(w.value()===null?null:w.value()==='true'):w.value(),valid:()=>!c.required||w.value()!==null,destroy:()=>w.destroy()}}if(c.suggestions){const w=createAutoComplete(slot,{...appearance,messages:this.fieldChoiceMessages(c),adaptiveMode:this.adaptiveMode,read:c.suggestions,value:textValue(value,c.type),label:c.title,debounceMs:this.opts.debounceMs});return {field:c.field,get:()=>w.input.value,valid:()=>!c.required||!!w.input.value.trim(),destroy:()=>w.destroy()}}const input=el('input','xv-input');input.setAttribute('aria-label',c.title);input.type=c.type==='number'?'number':'text';if(c.type==='number')input.step='any';input.value=textValue(value,c.type);input.required=!!c.required;applyInputAppearance(input,input,appearance);slot.append(input);return {field:c.field,get:()=>c.type==='number'?input.value===''?null:input.valueAsNumber:input.value,valid:()=>input.checkValidity()}}
 private displayInlineValue(td:HTMLTableCellElement,c:Column<T>,row:T){const value=getField(row,c.field),display=c.render?.(value,row)??c.format?.(value,row)??textValue(value,c.type);const content=el('div','xv-cell-content');if(c.wrap)content.classList.add('xv-wrap-cell');if(display instanceof Node)content.append(display);else content.textContent=display;td.append(content)}
 private openInlineEditor(previous:T|null,field?:Path<T>){if(!this.editEnabled()||!this.canStageRemote()||this.editEventActive||this.destroyed||this.dataSource.isPushRefreshing())return false;if(this.editing)return false;if(this.isVirtual)throw Error('Inline/incell editing requires non-virtual grid');if(!this.remoteWrite(previous?'update':'create'))throw Error('Edit operation unavailable');const draft=previous?structuredClone(previous):this.editOptions().create?.()??{} as T;const fieldsToEdit=this.editFields(previous,field);if(!this.editIntent(this.opts.onBeforeEdit,this.editDetail(draft,previous,fieldsToEdit)))return false;const id=previous?this.dataSource.id(previous):undefined;if(previous&&id===undefined)throw Error('Stable row ID required');let tr:HTMLTableRowElement;if(previous){const found=[...this.body.rows].find(r=>r.dataset.rowKey===JSON.stringify([typeof id,id]));if(!found)throw Error('Row must be visible');tr=found}else tr=this.body.insertRow(0);this.setEditing(true);const controller=new AbortController();const controls:Editor<T>[]=[];this.releaseRowTemplate(tr);delete tr.dataset.xvRowTemplateError;tr.replaceChildren();tr.classList.add('xv-inline-edit');tr.style.removeProperty('height');tr.style.removeProperty('--xv-current-row-height');const cols=this.visible();this.emptyControlCells(tr);for(const c of cols){const td=tr.insertCell();td.dataset.field=c.field;this.labelStackedCell(td,c);if(c.editable===false||(previous||this.dataSource.generatedIdentityCreate)&&c.field===this.dataSource.idField||field!==undefined&&field!==c.field){this.displayInlineValue(td,c,draft);continue}controls.push(this.inlineControl(c,td,getField(draft,c.field)))}const action=tr.insertCell();action.className='xv-inline-actions';this.applyStackedRoles();const save=iconButton('check',this.messages.commands?.update??'Lưu bản ghi',()=>{if(this.inline)void this.commitInline(this.inline)});save.classList.add('xv-inline-save');save.addEventListener('pointerdown',e=>e.preventDefault());const cancel=iconButton('close',this.messages.commands?.canceledit??'Hủy chỉnh sửa',()=>this.cancelEdit());action.append(save,cancel);const session:InlineSession<T>={previous:previous?structuredClone(previous):null,draft,field,tr,controls,controller,save,cancel,pending:false};this.inline=session;this.closeMenus();this.disableChrome(true);this.syncToolbarRecordTools();tr.addEventListener('keydown',e=>{if(e.defaultPrevented||session.pending)return;const target=e.target as HTMLElement;if(target.closest('[aria-expanded=true]'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.cancelEdit()}else if(e.key==='Enter'&&!(target instanceof HTMLButtonElement)){e.preventDefault();e.stopPropagation();void this.commitInline(session)}},{signal:controller.signal});this.status.textContent='';this.status.setAttribute('role','alert');this.applyPinned();tr.querySelector<HTMLElement>('input,.xv-inline-save')?.focus({preventScroll:true});tr.scrollIntoView({block:'nearest',inline:'nearest'});this.editNotice(this.opts.onEdit,this.editDetail(draft,previous,fieldsToEdit,tr));return true}
 private finishInline(session:InlineSession<T>,reason?:'save'|'cancel',saved?:T){if(this.inline!==session)return;if(reason&&this.editMode()==='incell'&&!this.destroyed)this.editNotice(this.opts.onCellClose,{...this.editDetail(saved??session.draft,session.previous,session.controls.map(c=>c.field),session.tr),type:reason,phase:reason==='cancel'?'discarded':this.dataSource.hasChanges()?'staged':'committed'});if(this.inline!==session)return;if(session.previous&&!this.destroyed){const id=this.dataSource.id(session.previous);if(id!==undefined)this.restoreEditFocus={id,field:session.controls.length===1?session.controls[0].field:undefined}}session.controller.abort();session.controls.forEach(c=>c.destroy?.());this.inline=undefined;this.setEditing(false);this.mutationPending=false;this.disableChrome(false);this.status.textContent='';this.status.setAttribute('role','status');if(this.destroyed)return;this.renderToolbar();this.renderPager();if(this.raf){cancelAnimationFrame(this.raf);this.raf=0}this.renderRows();this.applyPinned();this.applyRowPins()}
 private async commitInline(session:InlineSession<T>):Promise<boolean>{
  if(!this.dataSource.online()&&!this.dataSource.canEditOffline()){this.status.textContent='Ngoại tuyến: không thể lưu';return false}if(this.inline!==session||session.pending||this.destroyed||this.editEventActive)return false;
  const next=structuredClone(session.draft);for(const editor of session.controls){if(!editor.valid()){this.status.textContent='Vui lòng kiểm tra lại giá trị.';return false}setField(next,editor.field,editor.get())}
  const errors=this.editOptions().validate?.(next);if(errors&&Object.keys(errors).length){this.status.textContent=Object.values(errors).join(' · ');return false}
  const id=this.dataSource.id(next);if(!(session.previous===null&&this.dataSource.generatedIdentityCreate)&&(id===undefined||typeof id==='number'&&!Number.isFinite(id)||session.previous&&this.dataSource.id(session.previous)!==id)){this.status.textContent='Thiếu hoặc thay đổi mã bản ghi.';return false}
  if(!this.editIntent(this.opts.onSave,this.editDetail(next,session.previous,session.controls.map(c=>c.field),session.tr))||this.inline!==session)return false;
  session.pending=true;this.mutationPending=true;this.syncToolbarRecordTools();const disabled=new Map<HTMLInputElement|HTMLButtonElement|HTMLSelectElement,boolean>();for(const control of session.tr.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select')){disabled.set(control,control.disabled);control.disabled=true}
  const signal=session.controller.signal;
  try{
   if(this.dataSource.remoteBatchEnabled||this.dataSource.transportMutationEnabled){if(session.previous){const draft=this.dataSource.getDraft(id!);const latest=draft?draft.row:this.dataSource.online()?this.dataSource.get(id!):this.snapshot.data.find(r=>this.dataSource.id(r)===id);if(!latest||fingerprint(latest)!==fingerprint(session.previous))throw Error('Bản ghi đã thay đổi; hủy và kiểm tra lại dữ liệu.');await this.dataSource.update(id!,next)}else await this.dataSource.insert(next)}
   else if(this.dataSource.remote){const validated=this.dataSource.model?(session.previous?this.dataSource.model.update(session.previous,next).row:this.dataSource.model.create(next)):next;const key=fingerprint([validated,session.previous]);if(!session.attempt||session.attempt.fingerprint!==key)session.attempt={fingerprint:key,context:mutationContext(session.previous?'update':'create')};await this.editOptions().save!(structuredClone(validated),session.previous?structuredClone(session.previous):null,signal,session.attempt.context);signal.throwIfAborted();if(this.destroyed||this.inline!==session)return false;this.finishInline(session,'save',validated);await this.refresh();return !this.destroyed}
   else if(session.previous){const latest=this.dataSource.get(id!);if(!latest||fingerprint(latest)!==fingerprint(session.previous))throw Error('Bản ghi đã thay đổi; hủy và kiểm tra lại dữ liệu.');await this.dataSource.update(id!,next)}else await this.dataSource.insert(next);
   if(this.destroyed||this.inline!==session)return false;
   let committedRow=next;if(!session.previous&&this.dataSource.generatedIdentityCreate){const receipt=this.dataSource.getLastMutationReceipt();if(receipt?.status==='committed'&&receipt.id!==null){committedRow=(this.snapshot.settled?this.dataSource.get(receipt.id):undefined)??{...next,[this.dataSource.idField]:receipt.id}}}this.finishInline(session,'save',committedRow);return true;
  }catch(e){if(!signal.aborted&&this.inline===session){const err=e instanceof Error?e:new Error(String(e));if(this.dataSource.autoSync&&this.dataSource.hasChanges()){this.finishInline(session,'save',next);this.report(err)}else if(this.dataSource.transportMutationEnabled&&this.dataSource.getMutationState().phase!=='idle'){this.finishInline(session,'cancel');this.report(err)}else{this.status.textContent=err.message;this.opts.onError?.(err)}}return false}
  finally{if(this.inline===session){session.pending=false;this.mutationPending=false;for(const [control,wasDisabled] of disabled)control.disabled=wasDisabled;this.syncToolbarRecordTools()}}
 }
 private confirmDelete(row:T){if(!this.editEnabled()||!this.remoteWrite('destroy')||this.editing||this.editEventActive||!this.canStageRemote()||this.dataSource.isPushRefreshing())return;const config=this.deleteConfirmation,source=this.dataSource;let text='Thao tác này sẽ xóa bản ghi đã chọn.';if(typeof config.confirmation==='function'){this.editEventActive=true;try{text=config.confirmation(structuredClone(row));if(typeof text!=='string'||!text.trim()||text.length>1000||/[\x00-\x1f\x7f]/.test(text))throw Error('Invalid delete confirmation text')}catch(e){this.report(e);return}finally{this.editEventActive=false}}else if(typeof config.confirmation==='string')text=config.confirmation;if(this.destroyed||source!==this.dataSource)return;this.setEditing(true);const dialog=this.openDialog((this.messages.commands?.destroy??'Xóa bản ghi')+'?');const actions=el('div','xv-dialog-actions');const message=el('p','',text);let context:MutationContext|undefined;const finish=()=>{if(dialog.open)dialog.close();else if(this.editor===dialog){this.editorCtl?.abort();dialog.remove();this.editor=undefined;this.setEditing(false);this.mutationPending=false}};const fail=(error:Error)=>{if(dialog.open){message.textContent=error.message;this.opts.onError?.(error)}else{finish();this.report(error)}};const cancel=button(config.cancelDelete??this.messages.commands?.canceledit??'Hủy',()=>this.cancelEdit());const save=button(config.confirmDelete??this.messages.commands?.destroy??'Xóa',async()=>{if(!this.dataSource.online()&&!this.dataSource.canEditOffline()){fail(Error('Ngoại tuyến: không thể xóa'));return}if(save.disabled||this.mutationPending||this.editEventActive)return;const id=source.id(row);const current=()=>{if(id===undefined)return undefined;
 // Detached online lookups intentionally reject unsettled/offline pages. An editable
 // offline journal instead authorizes only its exact validated cached projection.
 if(!source.online()){if(!source.canEditOffline())return undefined;const matches=source.offlineView().filter(candidate=>source.id(candidate)===id);return matches.length===1?matches[0]:undefined}
 const draft=source.getDraft(id);return draft?.kind==='delete'?undefined:draft?.row??source.get(id)
 };const remainsCurrent=()=>!this.destroyed&&this.editor===dialog&&source===this.dataSource&&!!current()&&fingerprint(current())===fingerprint(row);if(!context&&!remainsCurrent()){fail(Error('Bản ghi đã thay đổi; hãy chọn lại'));return}if(id===undefined||!this.editIntent(this.opts.onRemove,{row:structuredClone(row),id})){if(!dialog.open)finish();return}if(this.destroyed||this.editor!==dialog||source!==this.dataSource)return;if(!context&&!remainsCurrent()){fail(Error('Bản ghi đã thay đổi; hãy chọn lại'));return}const disabled=new Map<HTMLInputElement|HTMLButtonElement|HTMLSelectElement,boolean>();for(const control of dialog.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select')){disabled.set(control,control.disabled);control.disabled=true}this.mutationPending=true;const signal=this.editorCtl!.signal;try{if(this.dataSource.remoteBatchEnabled||this.dataSource.transportMutationEnabled){await this.dataSource.remove(this.dataSource.id(row)!)}else if(this.dataSource.remote){if(!this.editOptions().remove)throw Error('Remote remove callback is required');if(this.dataSource.id(row)===undefined)throw Error('Missing stable row identity');context??=mutationContext('delete');await this.editOptions().remove!(structuredClone(row),signal,context);signal.throwIfAborted();if(this.destroyed||this.editor!==dialog)return;await this.refresh()}else await this.dataSource.remove(this.dataSource.id(row)!);finish()}catch(e){if(!signal.aborted){const err=e instanceof Error?e:new Error(String(e));if(this.dataSource.autoSync&&this.dataSource.hasChanges()||this.dataSource.transportMutationEnabled&&this.dataSource.getMutationState().phase!=='idle'){finish();this.report(err)}else if(dialog.open){message.textContent=err.message;this.opts.onError?.(err)}else if(this.dataSource.remote&&!this.dataSource.transportMutationEnabled&&!this.dataSource.remoteBatchEnabled){message.textContent=err.message;dialog.showModal();this.opts.onError?.(err)}else fail(err)}}finally{if(this.editor===dialog)this.mutationPending=false;for(const [control,wasDisabled] of disabled)control.disabled=wasDisabled}},'xv-btn xv-danger');actions.append(cancel,save);dialog.append(message,actions);if(config.confirmation===false)save.click();else dialog.showModal()}
 destroy(){this.cancelTouchSelection();this.cancelRowRangeDrag();this.cancelContextHold();this.contextHoldClick?.abort();this.initialRestoreController?.abort();this.failedInitialRestore=undefined;if(this.destroyed)return;rowDropGrids.delete(this.element);this.stickyGroups?.dispose();this.csvController?.abort();this.reportController?.abort();this.reportProvider=undefined;this.virtualUids?.clear();this.cancelColumnResize?.();this.cancelScrollIntent();this.aiPanel?.close(false);this.dismissContext(false,true);this.sourceWait?.abort();this.cancelFill();this.cancelLayoutDrag();this.rowPins.clear();this.clearCurrent();this.disposeDetails();this.releaseNoRecords();this.expandedDetails.clear();this.destroyed=true;this.clearRowTemplates();if(this.inline)this.finishInline(this.inline);this.setEditing(false);this.sub();this.window?.dispose();this.groupWindow?.dispose();this.cancelToolbarTasks();this.clearToolbarQueryPopups();this.toolbarColumnPopup?.destroy();this.toolbarColumnPopup=undefined;this.toolbarActions.clear();this.pagerWidget?.destroy();this.searchDelay?.cancel();if(this.owned)this.dataSource.dispose();this.events.abort();this.ro.disconnect();if(this.raf)cancelAnimationFrame(this.raf);this.editorCtl?.abort();this.editor?.close();this.clearHeader();this.element.remove()}
}
export function createGrid<T extends object>(host:Host,options:GridOptions<T>):Grid<T>{return new Grid(host,options)}
